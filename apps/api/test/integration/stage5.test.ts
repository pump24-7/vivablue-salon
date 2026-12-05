import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {createServer} from 'node:http';
import {DateTime} from 'luxon';
import {generateKeyPair,exportJWK,SignJWT} from 'jose';
import pg from 'pg';
import {runMigrations} from '../../src/migrations.js';

test('Stage 5 operations with real isolated PostgreSQL and signed JWTs',{timeout:90000},async t=>{
 const bare=new URL(process.env.TEST_DATABASE_URL??'http://invalid');
 if(!['postgres:','postgresql:'].includes(bare.protocol)||!['localhost','127.0.0.1','[::1]'].includes(bare.hostname)
  ||!/^\/vivablue_test(?:_[a-z0-9_]+)?$/.test(bare.pathname)||bare.search||bare.hash)
  throw Error('TEST_DATABASE_URL must name a loopback vivablue_test database without query parameters; no operational databases.');
 const control=new pg.Pool({connectionString:bare.toString()});t.after(()=>control.end());
 await control.query('CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA public');
 await control.query('CREATE EXTENSION IF NOT EXISTS btree_gist WITH SCHEMA public');
 const schema='stage5_'+randomUUID().replaceAll('-','');await control.query(`CREATE SCHEMA ${schema}`);
 bare.searchParams.set('options','-csearch_path='+schema+',public');const url=bare.toString();
 await runMigrations(url);await runMigrations(url);
 const sql=new pg.Pool({connectionString:url});t.after(()=>sql.end());
 process.env.DATABASE_URL=url;process.env.NODE_ENV='test';
 const {pool}=await import('../../src/db.js');t.after(()=>pool.end());
 const {buildApp}=await import('../../src/app.js');
 const {publicKey,privateKey}=await generateKeyPair('RS256');
 const jwk={...await exportJWK(publicKey),kid:'stage5-local',alg:'RS256',use:'sig'};
 const keys=createServer((_req,res)=>{res.writeHead(200,{'content-type':'application/json'});res.end(JSON.stringify({keys:[jwk]}))});
 await new Promise<void>(resolve=>keys.listen(0,'127.0.0.1',resolve));
 t.after(()=>new Promise<void>(resolve=>{keys.closeAllConnections();keys.close(()=>resolve())}));
 const address=keys.address();assert.ok(address&&typeof address==='object');
 const issuer='https://stage5.invalid',audience='stage5-api';
 const app=await buildApp({NODE_ENV:'test',HOST:'127.0.0.1',PORT:4000,DATABASE_URL:url,CORS_ORIGINS:'http://localhost:3000',
  AUTH_ISSUER:issuer,AUTH_AUDIENCE:audience,AUTH_JWKS_URL:`http://127.0.0.1:${address.port}`,EMAIL_DELIVERY_MODE:'capture',MEDIA_UPLOADS_ENABLED:false,AWS_REGION:'us-east-1'});
 const apiAddress=await app.listen({host:'127.0.0.1',port:0});t.after(async()=>{app.server.closeAllConnections();await app.close()});
 const tokens:Record<string,string>={},users:Record<string,string>={};
 for(const role of ['customer','stylist','manager','admin']){
  users[role]=(await sql.query('INSERT INTO users(auth_subject,display_name,role) VALUES($1,$1,$1) RETURNING id',[role])).rows[0].id;
  tokens[role]=await new SignJWT({role:'admin'}).setProtectedHeader({alg:'RS256',kid:jwk.kid}).setSubject(role).setIssuer(issuer).setAudience(audience).setExpirationTime('10m').sign(privateKey);
 }
 async function request(path:string,body?:any,method=body===undefined?'GET':'POST',role='manager'){
  const response=await fetch(apiAddress+'/api/'+path,{method,signal:AbortSignal.timeout(5000),headers:{authorization:'Bearer '+tokens[role],...(body===undefined?{}:{'content-type':'application/json'})},body:body===undefined?undefined:JSON.stringify(body)});
  return {status:response.status,body:await response.json() as any};
 }
 async function ok(path:string,body?:any,method?:string,role?:string){const r=await request(path,body,method,role);assert.equal(r.status,200,JSON.stringify(r.body));return r.body}

 const salon=(await sql.query('SELECT id FROM salons LIMIT 1')).rows[0].id;
 const service=(await sql.query("SELECT id FROM services WHERE slug='haircut'")).rows[0].id;
 const stylist=(await sql.query("INSERT INTO stylists(salon_id,display_name) VALUES($1,'Stage5 test stylist') RETURNING id",[salon])).rows[0].id;
 await sql.query("UPDATE users SET email=auth_subject||'@example.invalid',email_verified=true,preferred_language='es'");
 const booking=(await sql.query(`INSERT INTO appointments(salon_id,customer_id,service_id,stylist_id,start_at,end_at,status,quoted_price_cents,idempotency_key)
  VALUES($1,$2,$3,$4,now()+interval '3 hours',now()+interval '4 hours','confirmed',4200,gen_random_uuid()) RETURNING id`,[salon,users.customer,service,stylist])).rows[0].id;
 const {enqueueReminders,runDeliveryBatch,DeliveryError}=await import('../../src/delivery.js');
 const {pruneMedia}=await import('../../src/media_retention.js');
 let payment:string,upload:string;
 await t.test('recording is manager-only, uses the server quote, and concurrent replay records one payment',async()=>{
  const body={idempotencyKey:randomUUID(),method:'cash',expectedAmountCents:4200,receivedAt:new Date(Date.now()-1000).toISOString(),paymentAlreadyReceived:true};
  assert.equal((await request('admin/finance/appointments/'+booking+'/payments',body,'POST','customer')).status,403);
  assert.equal((await request('admin/finance/appointments/'+booking+'/payments',{...body,expectedAmountCents:1})).status,409);
  const results=await Promise.all([request('admin/finance/appointments/'+booking+'/payments',body),request('admin/finance/appointments/'+booking+'/payments',body)]);
  assert.deepEqual(results.map(r=>r.status),[200,200]);assert.equal(results[0].body.payment.id,results[1].body.payment.id);payment=results[0].body.payment.id;
  assert.equal((await request('admin/finance/appointments/'+booking+'/payments',{...body,method:'external_card',externalReference:'different'})).status,409);
 });
 await t.test('refund concurrency cannot exceed payment, and receipts disclose only owned safe fields',async()=>{
  const body={idempotencyKey:randomUUID(),amountCents:3000,refundedAt:new Date().toISOString(),reason:'Synthetic partial refund',refundAlreadyIssued:true};
  const results=await Promise.all([request('admin/finance/payments/'+payment+'/refunds',body),request('admin/finance/payments/'+payment+'/refunds',{...body,idempotencyKey:randomUUID()})]);
  assert.deepEqual(results.map(r=>r.status).sort(),[200,409]);
  assert.equal((await request('admin/finance/payments/'+payment+'/void',{reason:'Synthetic correction'})).status,409);
  const mine=await ok('me/receipts',undefined,'GET','customer');assert.equal(mine.payments.length,1);assert.equal(mine.payments[0].refunds[0].amount_cents,3000);assert.equal(mine.payments[0].external_reference,undefined);
  assert.deepEqual((await ok('me/receipts',undefined,'GET','stylist')).payments,[]);
  const ledger=await ok('admin/finance/ledger');assert.equal(ledger.onlineChargingEnabled,false);assert.equal(Number(ledger.daily[0].net_cents),1200);
 });
 await t.test('verified, versioned consent is required and reminders deduplicate under concurrency',async()=>{
  const body={appointmentEmail:true,consentVersion:'appointment-email-v1'};
  await sql.query('UPDATE users SET email_verified=false WHERE id=$1',[users.customer]);
  assert.equal((await request('me/preferences',body,'PATCH','customer')).status,409);
  await sql.query('UPDATE users SET email_verified=true WHERE id=$1',[users.customer]);
  await ok('me/preferences',body,'PATCH','customer');await Promise.all([enqueueReminders(),enqueueReminders()]);
  assert.equal((await sql.query("SELECT count(*)::int AS n FROM delivery_outbox WHERE kind='appointment_reminder'")).rows[0].n,1);
  const messages:any[]=[];const transport={send:async(m:any)=>{messages.push(m);return {id:'test-capture',captured:true}}};
  // Either worker may win the lease; assert a single delivery, not worker order.
  const batches=await Promise.all([runDeliveryBatch(transport),runDeliveryBatch(transport)]);
  assert.equal(batches.reduce((n,b)=>n+b.captured,0),1);assert.equal(messages.length,1);assert.match(messages[0].subject,/Recordatorio/);assert.match(messages[0].text,/America\/New_York/);
 });
 await t.test('withdrawn consent prevents queued delivery, expired uncertainty requires review',async()=>{
  await sql.query("INSERT INTO delivery_outbox(user_id,appointment_id,kind,dedupe_key) VALUES($1,$2,'appointment_reminder','test-optout')",[users.customer,booking]);
  await ok('me/preferences',{appointmentEmail:false,consentVersion:'appointment-email-v1'},'PATCH','customer');
  assert.equal((await runDeliveryBatch({send:async()=>{throw Error('Must not send')}})).sent,0);
  await sql.query("INSERT INTO delivery_outbox(user_id,appointment_id,kind,dedupe_key,first_attempt_at) VALUES($1,$2,'appointment_reminder','old-attempt',now()-interval '24 hours')",[users.customer,booking]);
  assert.equal((await runDeliveryBatch({send:async()=>{throw Error('Must not retry')}})).needsReview,1);
 });
 await t.test('provider failure retries are bounded and never expose message contents in diagnostics',async()=>{
  await ok('me/preferences',{appointmentEmail:true,consentVersion:'appointment-email-v1'},'PATCH','customer');
  await sql.query("INSERT INTO delivery_outbox(user_id,appointment_id,kind,dedupe_key) VALUES($1,$2,'appointment_reminder','retry-attempt')",[users.customer,booking]);
  assert.equal((await runDeliveryBatch({send:async()=>{throw new DeliveryError('provider_http_503',true)}})).retried,1);
  const rows=(await ok('admin/operations/outbox')).deliveries;assert.ok(rows.some((r:any)=>r.last_error_code==='provider_http_503'));assert.ok(rows.every((r:any)=>r.email===undefined&&r.text===undefined));
 });
 await t.test('privacy export is owner-scoped, uncached and excludes internal authentication/storage fields',async()=>{
  const exported=await request('me/privacy/export',undefined,'GET','customer');assert.equal(exported.status,200);assert.equal(exported.body.profile.id,users.customer);assert.equal(exported.body.profile.auth_subject,undefined);assert.equal(exported.body.payments.length,1);
  assert.deepEqual((await ok('me/privacy/export',undefined,'GET','stylist')).payments,[]);
  const response=await fetch(apiAddress+'/api/me/privacy/export',{headers:{authorization:'Bearer '+tokens.customer}});assert.equal(response.headers.get('cache-control'),'no-store');await response.text();
  await ok('me/privacy/export',undefined,'GET','customer');assert.equal((await request('me/privacy/export',undefined,'GET','customer')).status,429);
 });
 await t.test('deletion requests are idempotent and review does not falsely mark data erased',async()=>{
  const a=await ok('me/privacy/requests',{},'POST','customer'),b=await ok('me/privacy/requests',{},'POST','customer');assert.equal(a.request.id,b.request.id);
  assert.equal((await request('admin/privacy/requests/'+a.request.id,{status:'completed',responseNote:'Pretend everything deleted'},'PATCH')).status,400);
  await ok('admin/privacy/requests/'+a.request.id,{status:'reviewing',responseNote:'Synthetic retention review pending'},'PATCH');
  assert.equal((await ok('me/privacy/requests',undefined,'GET','customer')).requests[0].status,'reviewing');
 });
 await t.test('photo withdrawal hides linked imagery, blocks republishing and limits retention to expired rejected objects',async()=>{
  upload=(await sql.query("INSERT INTO media_uploads(user_id,object_key,content_type,byte_size,status,consent_confirmed,expires_at) VALUES($1,'synthetic-test-object','image/png',10,'approved',true,now()+interval '1 day') RETURNING id",[users.customer])).rows[0].id;
  const look=(await sql.query("INSERT INTO lookbook_images(image_url,source_upload_id,rights_confirmed,is_published,salon_id) VALUES('https://example.invalid/test.png',$1,true,true,$2) RETURNING id",[upload,salon])).rows[0].id;
  assert.equal((await request('me/media/'+upload+'/withdraw',{},'POST','stylist')).status,404);
  await ok('me/media/'+upload+'/withdraw',{},'POST','customer');assert.equal((await sql.query('SELECT is_published FROM lookbook_images WHERE id=$1',[look])).rows[0].is_published,false);
  assert.equal((await request('admin/lookbook/'+look+'/review',{publish:true,rightsConfirmed:true,rightsNote:'Synthetic attempted republication'})).status,409);
  await sql.query("UPDATE media_uploads SET expires_at=now()-interval '1 minute' WHERE id=$1",[upload]);
  assert.equal((await pruneMedia({apply:false})).eligible,1);
  await assert.rejects(pruneMedia({apply:true,remover:{remove:async()=>{throw Error('Synthetic object store failure')}}}));
  assert.equal((await sql.query('SELECT status FROM media_uploads WHERE id=$1',[upload])).rows[0].status,'rejected');
  const removed:string[]=[];assert.equal((await pruneMedia({apply:true,remover:{remove:async key=>{removed.push(key)}}})).deleted,1);assert.deepEqual(removed,['synthetic-test-object']);
 });
 await t.test('account disable revokes existing JWT access and readiness requires the new migration',async()=>{
  await ok('admin/staff-accounts/'+users.customer,{disabled:true},'PATCH','admin');assert.equal((await request('me/receipts',undefined,'GET','customer')).status,403);
  await ok('admin/staff-accounts/'+users.customer,{disabled:false},'PATCH','admin');assert.equal((await request('me/receipts',undefined,'GET','customer')).status,200);
  const ready=await fetch(apiAddress+'/ready');assert.equal(ready.status,200);assert.equal((await ready.json() as any).ready,true);
  assert.equal((await request('admin/operations',undefined,'GET','customer')).status,403);
 });
});
