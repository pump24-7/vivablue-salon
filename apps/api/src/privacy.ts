import type {FastifyInstance} from 'fastify';
import {z} from 'zod';
import {pool,queryOne,transaction,schedulingLock} from './db.js';
import {managerOnly} from './auth.js';
import {requireManagerWrite} from './management.js';
import {emailConsentVersion} from './delivery.js';
import type {Config} from './config.js';
const uuid=z.string().uuid(),fail=(message:string,statusCode=409)=>Object.assign(new Error(message),{statusCode});
export async function privacyRoutes(app:FastifyInstance,config:Config){
 app.get('/api/me/preferences',async req=>{
  const user=await queryOne('SELECT email_verified FROM users WHERE id=$1',[req.identity!.userId]),preferences=await queryOne('SELECT appointment_email,consent_version,updated_at FROM notification_preferences WHERE user_id=$1',[req.identity!.userId]);
  return {preferences:preferences??{appointment_email:false,consent_version:null,updated_at:null},consentVersion:emailConsentVersion,emailVerified:user.email_verified,emailAvailable:['capture','resend'].includes(config.EMAIL_DELIVERY_MODE??'disabled'),developmentCapture:config.EMAIL_DELIVERY_MODE==='capture'};
 });
 app.patch('/api/me/preferences',async req=>{
  const v=z.object({appointmentEmail:z.boolean(),consentVersion:z.literal(emailConsentVersion)}).strict().parse(req.body);
  return transaction(async db=>{
   const user=await queryOne('SELECT email,email_verified FROM users WHERE id=$1 FOR UPDATE',[req.identity!.userId],db);
   if(v.appointmentEmail&&(!user.email_verified||!user.email))throw fail('Verify your email with your sign-in provider first.');
   if(v.appointmentEmail&&!['capture','resend'].includes(config.EMAIL_DELIVERY_MODE??'disabled'))throw fail('Email delivery is not yet available. In-app updates remain available.');
   const preferences=await queryOne(`INSERT INTO notification_preferences(user_id,appointment_email,consent_version) VALUES($1,$2,$3) ON CONFLICT(user_id) DO UPDATE SET appointment_email=excluded.appointment_email,consent_version=excluded.consent_version,updated_at=now() RETURNING appointment_email,consent_version,updated_at`,[req.identity!.userId,v.appointmentEmail,v.consentVersion],db);
   await db.query("INSERT INTO consent_events(user_id,purpose,granted,version) VALUES($1,'appointment_email',$2,$3)",[req.identity!.userId,v.appointmentEmail,v.consentVersion]);
   if(!v.appointmentEmail)await db.query("UPDATE delivery_outbox SET status='skipped',completed_at=now(),last_error_code='consent_withdrawn' WHERE user_id=$1 AND status='pending'",[req.identity!.userId]);return {preferences};
  });
 });
 app.get('/api/me/privacy/requests',async req=>({requests:(await pool.query('SELECT id,status,customer_note,response_note,created_at,updated_at FROM privacy_requests WHERE user_id=$1 ORDER BY created_at DESC',[req.identity!.userId])).rows}));
 app.post('/api/me/privacy/requests',async req=>{
  const {note}=z.object({note:z.string().trim().max(1000).default('')}).strict().parse(req.body??{});
  return transaction(async db=>{
   await db.query('SELECT id FROM users WHERE id=$1 FOR UPDATE',[req.identity!.userId]);const prior=await queryOne("SELECT id,status FROM privacy_requests WHERE user_id=$1 AND status<>'declined'",[req.identity!.userId],db);if(prior)return {request:prior,alreadySubmitted:true};
   const request=await queryOne('INSERT INTO privacy_requests(user_id,customer_note) VALUES($1,$2) RETURNING id,status,created_at',[req.identity!.userId,note],db);
   await db.query("INSERT INTO audit_logs(actor_id,action,resource_id) VALUES($1,'privacy.deletion.requested',$2)",[req.identity!.userId,request.id]);return {request,alreadySubmitted:false};
  });
 });
 app.get('/api/me/privacy/export',{config:{rateLimit:{max:3,timeWindow:'1 hour',hook:'preHandler',keyGenerator:req=>req.identity?.userId??req.ip}}},async(req,reply)=>{
  const result=await transaction(async db=>{
   await db.query('SET TRANSACTION ISOLATION LEVEL REPEATABLE READ');const userId=req.identity!.userId;
   const profile=await queryOne('SELECT id,email,display_name,preferred_language,created_at FROM users WHERE id=$1',[userId],db);
   const datasets:Record<string,string>={
    appointments:'SELECT * FROM appointments WHERE customer_id=$1 ORDER BY start_at',
    favorites:'SELECT f.image_id,f.created_at,l.caption_en,l.caption_es FROM client_favorites f JOIN lookbook_images l ON l.id=f.image_id WHERE f.user_id=$1',
    events:'SELECT r.id,r.event_id,r.seats,r.status,r.created_at,e.title_en,e.title_es,e.starts_at FROM event_registrations r JOIN salon_events e ON e.id=r.event_id WHERE r.user_id=$1',
    notices:'SELECT id,appointment_id,status,created_at,read_at FROM customer_notifications WHERE user_id=$1',
    preferences:'SELECT appointment_email,consent_version,updated_at FROM notification_preferences WHERE user_id=$1',
    consents:'SELECT purpose,granted,version,created_at FROM consent_events WHERE user_id=$1',
    privacyRequests:'SELECT id,status,customer_note,response_note,created_at,updated_at FROM privacy_requests WHERE user_id=$1',
    media:'SELECT id,content_type,byte_size,status,consent_confirmed,consent_withdrawn_at,created_at FROM media_uploads WHERE user_id=$1',
    payments:'SELECT id,appointment_id,amount_cents,currency,method,received_at,voided_at FROM salon_payments WHERE customer_id=$1',
    refunds:'SELECT r.id,r.payment_id,r.amount_cents,r.refunded_at FROM salon_refunds r JOIN salon_payments p ON p.id=r.payment_id WHERE p.customer_id=$1',
    emailDeliveries:'SELECT id,kind,status,created_at,completed_at FROM delivery_outbox WHERE user_id=$1',
    archivedProgramRecords:'SELECT id,plan_id,status,period_end,created_at FROM member_subscriptions WHERE user_id=$1',
    archivedLedgerEntries:'SELECT id,points_delta,reason,created_at FROM reward_ledger WHERE user_id=$1'
   };const data:Record<string,unknown>={formatVersion:1,generatedAt:new Date().toISOString(),profile};for(const [key,sql] of Object.entries(datasets))data[key]=(await db.query(sql,[userId])).rows;
   await db.query("INSERT INTO audit_logs(actor_id,action,resource_id) VALUES($1,'privacy.exported',$1)",[userId]);return data;
  });reply.header('Cache-Control','no-store').header('Content-Disposition','attachment; filename="vivablue-personal-data.json"');return result;
 });
 app.get('/api/me/media',async req=>({uploads:(await pool.query('SELECT id,status,content_type,consent_confirmed,consent_withdrawn_at,created_at FROM media_uploads WHERE user_id=$1 ORDER BY created_at DESC',[req.identity!.userId])).rows}));
 app.post('/api/me/media/:id/withdraw',async req=>{
  const {id}=z.object({id:uuid}).parse(req.params);return transaction(async db=>{
   await schedulingLock(db);if(!await queryOne('SELECT id FROM media_uploads WHERE id=$1 AND user_id=$2 FOR UPDATE',[id,req.identity!.userId],db))throw fail('Image not found',404);
   await db.query(`UPDATE media_uploads SET consent_confirmed=false,consent_withdrawn_at=COALESCE(consent_withdrawn_at,now()),status=CASE WHEN status='deleted' THEN 'deleted' ELSE 'rejected' END,expires_at=LEAST(expires_at,now()+interval '6 minutes') WHERE id=$1`,[id]);
   await db.query('UPDATE lookbook_images SET is_published=false,rights_confirmed=false WHERE source_upload_id=$1',[id]);await db.query("INSERT INTO audit_logs(actor_id,action,resource_id) VALUES($1,'media.consent.withdrawn',$2)",[req.identity!.userId,id]);
   return {withdrawn:true,message:'Linked gallery images are hidden. Private object removal and any external copies require the salon retention workflow.'};
  });
 });
 app.get('/api/admin/privacy/requests',{preHandler:managerOnly},async()=>({requests:(await pool.query('SELECT r.*,u.display_name FROM privacy_requests r JOIN users u ON u.id=r.user_id ORDER BY r.created_at DESC LIMIT 200')).rows}));
 app.patch('/api/admin/privacy/requests/:id',{preHandler:managerOnly},async req=>{
  const {id}=z.object({id:uuid}).parse(req.params),v=z.object({status:z.enum(['reviewing','awaiting_external','declined']),responseNote:z.string().trim().min(10).max(2000)}).strict().parse(req.body);
  return transaction(async db=>{await requireManagerWrite(db,req);const request=await queryOne('UPDATE privacy_requests SET status=$2,response_note=$3,reviewed_by=$4,updated_at=now() WHERE id=$1 RETURNING *',[id,v.status,v.responseNote,req.identity!.userId],db);if(!request)throw fail('Request not found',404);await db.query("INSERT INTO audit_logs(actor_id,action,resource_id,details) VALUES($1,'privacy.request.reviewed',$2,$3)",[req.identity!.userId,id,JSON.stringify(v)]);return {request}});
 });
}
