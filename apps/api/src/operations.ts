import type {FastifyInstance} from 'fastify';
import {z} from 'zod';
import {pool,queryOne,transaction} from './db.js';
import {managerOnly} from './auth.js';
import {requireManagerWrite} from './management.js';
import type {Config} from './config.js';
export const requiredSchema='006_operational_hardening.sql';
export type Counters={requests:number,serverErrors:number,rateLimited:number};
export async function readiness(){try{const row=await queryOne('SELECT EXISTS(SELECT 1 FROM schema_migrations WHERE version=$1) AS current',[requiredSchema]);return {ready:Boolean(row?.current),database:'reachable',schema:row?.current?'current':'migration_required'}}catch(error){return (error as any)?.code==='42P01'?{ready:false,database:'reachable',schema:'migration_required'}:{ready:false,database:'unavailable',schema:'unknown'}}}
export async function operationalRoutes(app:FastifyInstance,config:Config,counters:Counters){
 app.get('/api/admin/operations',{preHandler:managerOnly},async()=>{
  const [health,queue,privacy,retention]=await Promise.all([readiness(),pool.query('SELECT status,count(*)::int AS count,min(created_at) AS oldest FROM delivery_outbox GROUP BY status'),pool.query('SELECT status,count(*)::int AS count FROM privacy_requests GROUP BY status'),pool.query("SELECT count(*)::int AS count FROM media_uploads WHERE status IN ('pending_upload','rejected') AND expires_at<now()")]);
  return {health,counters:{...counters},uptimeSeconds:Math.floor(process.uptime()),emailMode:config.EMAIL_DELIVERY_MODE??'disabled',mediaEnabled:config.MEDIA_UPLOADS_ENABLED,paymentMode:'pay_at_salon',onlineChargingEnabled:false,outbox:queue.rows,privacy:privacy.rows,mediaCleanupEligible:retention.rows[0].count};
 });
 app.get('/api/admin/operations/outbox',{preHandler:managerOnly},async()=>({deliveries:(await pool.query('SELECT id,user_id,appointment_id,event_id,kind,status,attempts,available_at,created_at,completed_at,last_error_code FROM delivery_outbox ORDER BY created_at DESC LIMIT 200')).rows}));
 app.post('/api/admin/operations/outbox/:id/retry',{preHandler:managerOnly},async req=>{
  const {id}=z.object({id:z.string().uuid()}).parse(req.params);return transaction(async db=>{await requireManagerWrite(db,req);const row=await queryOne("UPDATE delivery_outbox SET status='pending',available_at=now(),last_error_code=NULL WHERE id=$1 AND status='failed' AND first_attempt_at>now()-interval '23 hours' RETURNING id,status",[id],db);
   if(!row)throw Object.assign(new Error('Only a definite provider failure within the idempotency window can be retried here. Review uncertain deliveries with the provider.'),{statusCode:409});await db.query("INSERT INTO audit_logs(actor_id,action,resource_id) VALUES($1,'delivery.retry.requested',$2)",[req.identity!.userId,id]);return {delivery:row};});
 });
}
