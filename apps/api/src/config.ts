import {z} from 'zod';
const schema=z.object({
 NODE_ENV:z.enum(['development','test','production']).default('development'),
 HOST:z.string().default('0.0.0.0'),PORT:z.coerce.number().int().min(1).max(65535).default(4000),
 DATABASE_URL:z.string().min(10),CORS_ORIGINS:z.string().min(1),
 AUTH_ISSUER:z.string().url(),AUTH_AUDIENCE:z.string().min(1),AUTH_JWKS_URL:z.string().url(),
 S3_BUCKET:z.string().optional(),MEDIA_UPLOADS_ENABLED:z.enum(['true','false']).default('false').transform(x=>x==='true'),AWS_REGION:z.string().default('us-east-1'),
 EMAIL_DELIVERY_MODE:z.enum(['disabled','capture','resend']).optional(),EMAIL_API_KEY:z.string().optional(),EMAIL_FROM:z.string().optional(),EMAIL_PROVIDER_APPROVED:z.enum(['true','false']).optional(),EMAIL_CAPTURE_DIR:z.string().optional()
}).superRefine((v,c)=>{
 if(v.NODE_ENV==='production'){
  for(const key of ['AUTH_ISSUER','AUTH_JWKS_URL'] as const)if(!v[key].startsWith('https://'))c.addIssue({code:'custom',path:[key],message:'Production authentication requires HTTPS'});
  if(v.EMAIL_DELIVERY_MODE==='capture')c.addIssue({code:'custom',path:['EMAIL_DELIVERY_MODE'],message:'Local capture is development/test only'});
  try{const u=new URL(v.DATABASE_URL);if(!['postgres:','postgresql:'].includes(u.protocol)||[...u.searchParams.keys()].some(k=>k.toLowerCase().startsWith('ssl')))c.addIssue({code:'custom',path:['DATABASE_URL'],message:'Use a PostgreSQL URL without SSL query overrides; production TLS verifies certificates.'})}catch{c.addIssue({code:'custom',path:['DATABASE_URL'],message:'A valid PostgreSQL URL is required'})}
  if(v.CORS_ORIGINS.split(',').some(origin=>{try{const u=new URL(origin.trim());return u.protocol!=='https:'||u.origin!==origin.trim()}catch{return true}}))c.addIssue({code:'custom',path:['CORS_ORIGINS'],message:'Production CORS requires explicit HTTPS origins'});
 }
 if(v.EMAIL_DELIVERY_MODE==='resend'&&(!v.EMAIL_API_KEY||!v.EMAIL_FROM||v.EMAIL_PROVIDER_APPROVED!=='true'))c.addIssue({code:'custom',path:['EMAIL_DELIVERY_MODE'],message:'Approved sender, provider key and explicit email-provider approval are required'});
});
export type Config=z.infer<typeof schema>;
export function loadConfig():Config{return schema.parse(process.env)}
