import {S3Client,DeleteObjectCommand} from '@aws-sdk/client-s3';
import {queryOne,transaction} from './db.js';
import type {Config} from './config.js';
export type ObjectRemover={remove:(key:string)=>Promise<void>};
export function s3Remover(config:Config):ObjectRemover{
 if(!config.S3_BUCKET||!config.MEDIA_UPLOADS_ENABLED)throw Error('Approved private storage configuration required');const client=new S3Client({region:config.AWS_REGION});return {remove:async key=>{await client.send(new DeleteObjectCommand({Bucket:config.S3_BUCKET,Key:key}),{abortSignal:AbortSignal.timeout(10000)})}};
}
export async function pruneMedia(options:{apply:boolean,remover?:ObjectRemover,limit?:number}){
 const eligible="status IN ('pending_upload','rejected') AND expires_at<now()";
 if(!options.apply){const row=await queryOne(`SELECT count(*)::int AS eligible FROM media_uploads WHERE ${eligible}`);return {dryRun:true,eligible:row.eligible,deleted:0}}
 if(!options.remover)throw Error('Object remover required for explicit apply');let deleted=0;
 for(let i=0;i<Math.min(options.limit??100,100);i++){
  const result=await transaction(async db=>{const row=await queryOne(`SELECT id,object_key FROM media_uploads WHERE ${eligible} ORDER BY expires_at FOR UPDATE SKIP LOCKED LIMIT 1`,[],db);if(!row)return false;await options.remover!.remove(row.object_key);await db.query("UPDATE media_uploads SET status='deleted' WHERE id=$1",[row.id]);await db.query("INSERT INTO audit_logs(action,resource_id) VALUES('media.retention.deleted',$1)",[row.id]);return true});if(!result)break;deleted++;
 }return {dryRun:false,deleted};
}
