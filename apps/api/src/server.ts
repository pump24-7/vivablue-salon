import {loadConfig} from './config.js';
import {buildApp} from './app.js';
import {pool} from './db.js';
const config=loadConfig();
const app=await buildApp(config);
try{await app.listen({port:config.PORT,host:config.HOST})}
catch{app.log.error('API startup failed; check configuration and port availability.');await pool.end();process.exitCode=1}
let closing=false;
for(const signal of ['SIGTERM','SIGINT'])process.on(signal,async()=>{if(closing)return;closing=true;const deadline=setTimeout(()=>process.exit(1),15000);deadline.unref();try{await app.close();await pool.end()}finally{clearTimeout(deadline)}});
