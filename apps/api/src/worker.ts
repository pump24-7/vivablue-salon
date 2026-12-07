import {loadConfig} from './config.js';
const action=process.argv[2];if(!['notifications','media'].includes(action??''))throw Error('Usage: worker.ts notifications|media [--apply]');
if(!process.env.WORKER_DATABASE_URL)throw Error('WORKER_DATABASE_URL is required; do not use the migration owner.');
process.env.DATABASE_URL=process.env.WORKER_DATABASE_URL;const config=loadConfig();const {pool}=await import('./db.js');
try{if(action==='notifications'){const {emailTransport,enqueueReminders,runDeliveryBatch}=await import('./delivery.js');const transport=emailTransport(config);await enqueueReminders();console.log(JSON.stringify(await runDeliveryBatch(transport)))}
else{const {pruneMedia,s3Remover}=await import('./media_retention.js');const apply=process.argv.includes('--apply');console.log(JSON.stringify(await pruneMedia({apply,remover:apply?s3Remover(config):undefined})))}}
catch{console.error('Worker failed; check configuration and queue diagnostics. No message content or credentials logged.');process.exitCode=1}finally{await pool.end()}
