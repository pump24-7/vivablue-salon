import {randomUUID} from 'node:crypto';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {DateTime} from 'luxon';
import {pool,queryOne,transaction,type Database} from './db.js';
import type {Config} from './config.js';
export const emailConsentVersion='appointment-email-v1';
export type DeliveryMessage={id:string,to:string,subject:string,text:string};
export type EmailTransport={send:(message:DeliveryMessage)=>Promise<{id:string,captured?:boolean}>};
export class DeliveryError extends Error{constructor(public code:string,public retryable:boolean){super(code)}}
export async function queueAppointmentEmail(db:Database,a:{id:string,customer_id:string,status:string}){
 await db.query(`INSERT INTO delivery_outbox(user_id,appointment_id,kind,appointment_status,dedupe_key)
  SELECT u.id,$1,'appointment_status',$3,$4 FROM users u JOIN notification_preferences p ON p.user_id=u.id WHERE u.id=$2 AND p.appointment_email=true AND u.email_verified=true AND u.email IS NOT NULL AND u.disabled_at IS NULL ON CONFLICT(dedupe_key) DO NOTHING`,[a.id,a.customer_id,a.status,`appointment:${a.id}:${a.status}`]);
}
export async function queueEventCancellation(db:Database,eventId:string){
 await db.query(`INSERT INTO delivery_outbox(user_id,event_id,kind,dedupe_key)
  SELECT u.id,r.event_id,'event_cancelled','event-cancelled:'||r.event_id||':'||u.id FROM event_registrations r JOIN users u ON u.id=r.user_id JOIN notification_preferences p ON p.user_id=u.id
  WHERE r.event_id=$1 AND r.status='registered' AND p.appointment_email=true AND u.email_verified=true AND u.email IS NOT NULL AND u.disabled_at IS NULL ON CONFLICT(dedupe_key) DO NOTHING`,[eventId]);
}
export async function enqueueReminders(){return (await pool.query(`INSERT INTO delivery_outbox(user_id,appointment_id,kind,dedupe_key)
 SELECT u.id,a.id,'appointment_reminder','reminder:'||a.id||':'||a.start_at FROM appointments a JOIN users u ON u.id=a.customer_id JOIN notification_preferences p ON p.user_id=u.id
 WHERE a.status='confirmed' AND a.start_at>now() AND a.start_at<=now()+interval '24 hours' AND p.appointment_email=true AND u.email_verified=true AND u.email IS NOT NULL AND u.disabled_at IS NULL ON CONFLICT(dedupe_key) DO NOTHING`)).rowCount??0}
const statuses:Record<string,[string,string]>={requested:['Request received','Solicitud recibida'],confirmed:['Appointment confirmed','Cita confirmada'],declined:['Appointment request declined','Solicitud de cita rechazada'],cancel_requested:['Cancellation requested','Cancelación solicitada'],cancelled:['Appointment cancelled','Cita cancelada'],completed:['Visit completed','Visita completada']};
export async function renderDelivery(row:any):Promise<DeliveryMessage|null>{
 const user=await queryOne(`SELECT u.email,u.preferred_language FROM users u JOIN notification_preferences p ON p.user_id=u.id WHERE u.id=$1 AND p.appointment_email=true AND u.email_verified=true AND u.email IS NOT NULL AND u.disabled_at IS NULL`,[row.user_id]);if(!user)return null;
 const es=user.preferred_language==='es';let subject:string,detail:string;
 if(row.kind==='event_cancelled'){
  const event=await queryOne(`SELECT e.title_en,e.title_es,e.status FROM salon_events e JOIN event_registrations r ON r.event_id=e.id WHERE e.id=$1 AND r.user_id=$2 AND r.status='cancelled'`,[row.event_id,row.user_id]);if(!event||event.status!=='cancelled')return null;
  subject=es?'Evento cancelado':'Event cancelled';detail=es?event.title_es:event.title_en;
 }else{
  const a=await queryOne(`SELECT a.*,s.name_en,s.name_es,sa.timezone FROM appointments a JOIN services s ON s.id=a.service_id JOIN salons sa ON sa.id=a.salon_id WHERE a.id=$1 AND a.customer_id=$2`,[row.appointment_id,row.user_id]);if(!a)return null;
  if(row.kind==='appointment_reminder'){if(a.status!=='confirmed'||new Date(a.start_at).getTime()<=Date.now())return null;subject=es?'Recordatorio de tu cita':'Appointment reminder'}
  else {if(a.status!==row.appointment_status||!statuses[row.appointment_status])return null;subject=statuses[row.appointment_status][es?1:0]}
  detail=(es?a.name_es:a.name_en)+' — '+DateTime.fromJSDate(new Date(a.start_at)).setZone(a.timezone).setLocale(es?'es':'en').toLocaleString(DateTime.DATETIME_MED)+' ('+a.timezone+')';
 }
 return {id:row.id,to:user.email,subject:'Viva Blue Salon: '+subject,text:subject+'\n'+detail+'\n\n'+(es?'Consulta los detalles actualizados en Mi Viva. Puedes desactivar estos correos en Privacidad y avisos de la aplicación.':'Review current details in My Viva. You can turn off these emails in the app’s Privacy & updates screen.')};
}
export function emailTransport(config:Config):EmailTransport{
 if(config.EMAIL_DELIVERY_MODE==='capture'){
  if(config.NODE_ENV==='production'||!config.EMAIL_CAPTURE_DIR)throw Error('A development capture directory is required');const directory=resolve(config.EMAIL_CAPTURE_DIR);
  return {send:async message=>{await mkdir(directory,{recursive:true,mode:0o700});try{await writeFile(resolve(directory,message.id+'.json'),JSON.stringify(message,null,2)+'\n',{mode:0o600,flag:'wx'})}catch(e:any){if(e.code!=='EEXIST')throw e}return {id:'capture:'+message.id,captured:true}}};
 }
 if(config.EMAIL_DELIVERY_MODE!=='resend'||config.EMAIL_PROVIDER_APPROVED!=='true'||!config.EMAIL_API_KEY||!config.EMAIL_FROM)throw Error('External email delivery is not approved/configured');
 return {send:async message=>{
  let response:Response;try{response=await fetch('https://api.resend.com/emails',{method:'POST',redirect:'error',signal:AbortSignal.timeout(10000),headers:{Authorization:'Bearer '+config.EMAIL_API_KEY,'Content-Type':'application/json','Idempotency-Key':'vivablue/'+message.id},body:JSON.stringify({from:config.EMAIL_FROM,to:[message.to],subject:message.subject,text:message.text})})}catch{throw new DeliveryError('provider_network',true)}
  if(!response.ok)throw new DeliveryError('provider_http_'+response.status,response.status===429||response.status>=500);const data=await response.json().catch(()=>null);if(!data||typeof data.id!=='string')throw new DeliveryError('provider_response_uncertain',true);return {id:data.id};
 }};
}
export async function runDeliveryBatch(transport:EmailTransport,limit=20){
 const counts={sent:0,captured:0,skipped:0,retried:0,failed:0,needsReview:0};
 for(let n=0;n<Math.min(limit,100);n++){
  const lease=randomUUID(),row=await transaction(async db=>{
   const next=await queryOne(`SELECT * FROM delivery_outbox WHERE (status='pending' AND available_at<=now()) OR (status='processing' AND lease_until<now()) ORDER BY available_at,id FOR UPDATE SKIP LOCKED LIMIT 1`,[],db);if(!next)return null;
   if(next.first_attempt_at&&new Date(next.first_attempt_at).getTime()<Date.now()-23*3600000){await db.query("UPDATE delivery_outbox SET status='needs_review',last_error_code='idempotency_window_elapsed',lease_token=NULL,lease_until=NULL WHERE id=$1",[next.id]);counts.needsReview++;return {reviewOnly:true}}
   return queryOne(`UPDATE delivery_outbox SET status='processing',attempts=attempts+1,lease_token=$2,lease_until=now()+interval '2 minutes',first_attempt_at=COALESCE(first_attempt_at,now()) WHERE id=$1 RETURNING *`,[next.id,lease],db);
  });if(!row)break;if(row.reviewOnly)continue;
  let status:string,providerId:string|null=null,errorCode:string|null=null,nextDelay=0;
  try{const message=await renderDelivery(row);if(!message){status='skipped';counts.skipped++}else{const receipt=await transport.send(message);providerId=receipt.id;status=receipt.captured?'captured':'sent';if(receipt.captured)counts.captured++;else counts.sent++}}
  catch(error){const known=error instanceof DeliveryError;errorCode=known?error.code:'worker_error';if(known&&error.retryable&&row.attempts<8){status='pending';nextDelay=Math.min(3600,30*2**(row.attempts-1));counts.retried++}else{status=known&&!error.retryable?'failed':'needs_review';if(status==='failed')counts.failed++;else counts.needsReview++}}
  await pool.query(`UPDATE delivery_outbox SET status=$3,provider_id=$4,last_error_code=$5,lease_token=NULL,lease_until=NULL,available_at=now()+$6::int*interval '1 second',completed_at=CASE WHEN $3 IN ('sent','captured','skipped') THEN now() ELSE NULL END WHERE id=$1 AND lease_token=$2`,[row.id,lease,status,providerId,errorCode,nextDelay]);
 }return counts;
}
