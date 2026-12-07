import type {FastifyInstance,FastifyRequest} from 'fastify';
import {createHash} from 'node:crypto';
import {DateTime} from 'luxon';
import {z} from 'zod';
import {pool,queryOne,transaction,type Database} from './db.js';
import {managerOnly} from './auth.js';
import {requireManagerWrite} from './management.js';
const uuid=z.string().uuid(),cents=z.number().int().min(1).max(100000000);
const reference=z.string().trim().min(1).max(120).regex(/^[a-zA-Z0-9 ._:/-]+$/).nullable().default(null);
const instant=z.string().datetime({offset:true}).refine(v=>Date.parse(v)<=Date.now()+300000,'Receipt time cannot be in the future');
const fail=(message:string,statusCode=409)=>Object.assign(new Error(message),{statusCode});
const id=(req:FastifyRequest)=>z.object({id:uuid}).parse(req.params).id;
const hash=(value:unknown)=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
async function audit(db:Database,req:FastifyRequest,action:string,resource:string,details:unknown){await db.query('INSERT INTO audit_logs(actor_id,action,resource_id,details) VALUES($1,$2,$3,$4)',[req.identity!.userId,action,resource,JSON.stringify(details)])}
async function replay(db:Database,table:'salon_payments'|'salon_refunds',key:string,fingerprint:string){
 const prior=await queryOne(`SELECT * FROM ${table} WHERE idempotency_key=$1`,[key],db);
 if(prior&&prior.request_hash!==fingerprint)throw fail('This receipt key was already used for different details. Refresh and review.');return prior;
}
export async function financeRoutes(app:FastifyInstance){
 const manager={preHandler:managerOnly};
 app.post('/api/admin/finance/appointments/:id/payments',manager,async req=>{
  const appointmentId=id(req),v=z.object({idempotencyKey:uuid,method:z.enum(['cash','external_card']),externalReference:reference,expectedAmountCents:cents,receivedAt:instant,note:z.string().trim().max(500).default(''),paymentAlreadyReceived:z.literal(true)}).strict().parse(req.body);
  if(v.method==='external_card'&&!v.externalReference)throw fail('Enter the receipt reference from the salon card terminal.',400);
  const fingerprint=hash({appointmentId,...v,receivedAt:new Date(v.receivedAt).toISOString()});
  return transaction(async db=>{
   await requireManagerWrite(db,req);const prior=await replay(db,'salon_payments',v.idempotencyKey,fingerprint);if(prior)return {payment:prior,alreadyRecorded:true};
   const a=await queryOne('SELECT * FROM appointments WHERE id=$1 FOR UPDATE',[appointmentId],db);if(!a)throw fail('Appointment not found',404);
   const concurrent=await replay(db,'salon_payments',v.idempotencyKey,fingerprint);if(concurrent)return {payment:concurrent,alreadyRecorded:true};
   if(!['confirmed','in_progress','completed'].includes(a.status))throw fail('Confirm the appointment before recording a salon payment.');
   if(!a.quoted_price_cents||a.quoted_price_cents!==v.expectedAmountCents)throw fail('The recorded appointment quote must match this receipt. Other totals, tax, tips or deposits require a separately approved payment workflow.');
   if(await queryOne('SELECT id FROM salon_payments WHERE appointment_id=$1 AND voided_at IS NULL',[appointmentId],db))throw fail('This appointment already has a recorded payment.');
   const payment=await queryOne(`INSERT INTO salon_payments(appointment_id,customer_id,amount_cents,method,external_reference,received_at,recorded_by,idempotency_key,request_hash,note) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *`,[appointmentId,a.customer_id,a.quoted_price_cents,v.method,v.externalReference,v.receivedAt,req.identity!.userId,v.idempotencyKey,fingerprint,v.note],db);
   await audit(db,req,'finance.payment.recorded',payment.id,{appointmentId,amountCents:payment.amount_cents,method:v.method});return {payment,alreadyRecorded:false};
  });
 });
 app.post('/api/admin/finance/payments/:id/refunds',manager,async req=>{
  const paymentId=id(req),v=z.object({idempotencyKey:uuid,amountCents:cents,externalReference:reference,refundedAt:instant,reason:z.string().trim().min(10).max(500),refundAlreadyIssued:z.literal(true)}).strict().parse(req.body);
  const fingerprint=hash({paymentId,...v,refundedAt:new Date(v.refundedAt).toISOString()});
  return transaction(async db=>{
   await requireManagerWrite(db,req);const prior=await replay(db,'salon_refunds',v.idempotencyKey,fingerprint);if(prior)return {refund:prior,alreadyRecorded:true};
   const p=await queryOne('SELECT * FROM salon_payments WHERE id=$1 FOR UPDATE',[paymentId],db);if(!p)throw fail('Payment not found',404);
   const concurrent=await replay(db,'salon_refunds',v.idempotencyKey,fingerprint);if(concurrent)return {refund:concurrent,alreadyRecorded:true};
   if(p.voided_at)throw fail('A voided ledger entry cannot be refunded.');
   if(p.method==='external_card'&&!v.externalReference)throw fail('Enter the refund receipt reference from the original card processor.',400);
   if(Date.parse(v.refundedAt)<new Date(p.received_at).getTime())throw fail('Refund receipt time must follow payment receipt time.',400);
   const {refunded}=await queryOne('SELECT COALESCE(sum(amount_cents),0)::int AS refunded FROM salon_refunds WHERE payment_id=$1',[paymentId],db);
   if(v.amountCents>p.amount_cents-refunded)throw fail('Refund exceeds the remaining recorded payment.');
   const refund=await queryOne(`INSERT INTO salon_refunds(payment_id,amount_cents,external_reference,refunded_at,recorded_by,reason,idempotency_key,request_hash) VALUES($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,[paymentId,v.amountCents,v.externalReference,v.refundedAt,req.identity!.userId,v.reason,v.idempotencyKey,fingerprint],db);
   await audit(db,req,'finance.refund.recorded',refund.id,{paymentId,amountCents:v.amountCents,reason:v.reason});return {refund,alreadyRecorded:false};
  });
 });
 app.post('/api/admin/finance/payments/:id/void',manager,async req=>{
  const paymentId=id(req),{reason}=z.object({reason:z.string().trim().min(10).max(500)}).strict().parse(req.body);
  return transaction(async db=>{
   await requireManagerWrite(db,req);const p=await queryOne('SELECT * FROM salon_payments WHERE id=$1 FOR UPDATE',[paymentId],db);if(!p)throw fail('Payment not found',404);if(p.voided_at)return {payment:p};
   if(await queryOne('SELECT id FROM salon_refunds WHERE payment_id=$1 LIMIT 1',[paymentId],db))throw fail('A payment with refund records cannot be voided.');
   const payment=await queryOne('UPDATE salon_payments SET voided_at=now(),void_reason=$2 WHERE id=$1 RETURNING *',[paymentId,reason],db);await audit(db,req,'finance.payment.voided',paymentId,{reason});return {payment};
  });
 });
 app.get('/api/admin/finance/ledger',manager,async req=>{
  const salon=await queryOne('SELECT timezone FROM salons WHERE is_active=true ORDER BY name LIMIT 1');const timezone=salon?.timezone??'America/New_York',today=DateTime.now().setZone(timezone).startOf('day');
  const v=z.object({from:z.string().regex(/^\d{4}-\d{2}-\d{2}$/).default(today.minus({days:30}).toISODate()!),to:z.string().regex(/^\d{4}-\d{2}-\d{2}$/).default(today.toISODate()!)}).parse(req.query);
  const start=DateTime.fromISO(v.from,{zone:timezone}),end=DateTime.fromISO(v.to,{zone:timezone}).plus({days:1});
  if(!start.isValid||!end.isValid||end<=start||end.diff(start,'days').days>93)throw fail('Choose a valid range of at most 93 salon-local days.',400);
  const range=[start.toUTC().toISO(),end.toUTC().toISO()];const [payments,refunds,daily]=await Promise.all([
   pool.query(`SELECT p.*,u.display_name AS customer_name,s.name_en,a.start_at,(SELECT COALESCE(sum(r.amount_cents),0)::int FROM salon_refunds r WHERE r.payment_id=p.id) AS refunded_cents FROM salon_payments p JOIN appointments a ON a.id=p.appointment_id JOIN services s ON s.id=a.service_id JOIN users u ON u.id=p.customer_id WHERE p.received_at>=$1 AND p.received_at<$2 ORDER BY p.received_at DESC LIMIT 1001`,range),
   pool.query('SELECT * FROM salon_refunds WHERE refunded_at>=$1 AND refunded_at<$2 ORDER BY refunded_at DESC LIMIT 1001',range),
   pool.query(`SELECT day,method,sum(paid)::bigint AS paid_cents,sum(refunded)::bigint AS refunded_cents,sum(paid-refunded)::bigint AS net_cents FROM (
    SELECT (received_at AT TIME ZONE $3)::date::text AS day,method,amount_cents AS paid,0 AS refunded FROM salon_payments WHERE received_at>=$1 AND received_at<$2 AND voided_at IS NULL
    UNION ALL SELECT (r.refunded_at AT TIME ZONE $3)::date::text,p.method,0,r.amount_cents FROM salon_refunds r JOIN salon_payments p ON p.id=r.payment_id WHERE r.refunded_at>=$1 AND r.refunded_at<$2) x GROUP BY day,method ORDER BY day,method`,[...range,timezone])]);
  return {mode:'pay_at_salon',onlineChargingEnabled:false,timezone,from:v.from,to:v.to,payments:payments.rows.slice(0,1000),refunds:refunds.rows.slice(0,1000),rowsTruncated:payments.rows.length>1000||refunds.rows.length>1000,daily:daily.rows};
 });
 app.get('/api/me/receipts',async req=>({payments:(await pool.query(`SELECT p.id,p.appointment_id,p.amount_cents,p.currency,p.method,p.received_at,p.voided_at,s.name_en,s.name_es,
  COALESCE((SELECT jsonb_agg(jsonb_build_object('id',r.id,'amount_cents',r.amount_cents,'refunded_at',r.refunded_at) ORDER BY r.refunded_at) FROM salon_refunds r WHERE r.payment_id=p.id),'[]'::jsonb) AS refunds
  FROM salon_payments p JOIN appointments a ON a.id=p.appointment_id JOIN services s ON s.id=a.service_id WHERE p.customer_id=$1 ORDER BY p.received_at DESC LIMIT 100`,[req.identity!.userId])).rows}));
}
