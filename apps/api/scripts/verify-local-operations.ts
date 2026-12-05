import assert from 'node:assert/strict';
import pg from 'pg';
for(const key of ['DATABASE_URL','WORKER_DATABASE_URL'] as const){
 const value=process.env[key];if(!value||process.env.NODE_ENV!=='development')throw Error('Generated local development configuration required');
 const u=new URL(value);if(!['localhost','127.0.0.1','[::1]'].includes(u.hostname)||u.pathname!=='/vivablue_dev'||u.search)throw Error('Only the isolated loopback development database is allowed');
 const pool=new pg.Pool({connectionString:value});
 try{
  const role=(await pool.query('SELECT current_user AS name,rolsuper,rolcreatedb,rolcreaterole FROM pg_roles WHERE rolname=current_user')).rows[0];
  assert.equal(role.name,key==='DATABASE_URL'?'vivablue_app':'vivablue_worker');assert.equal(role.rolsuper,false);assert.equal(role.rolcreatedb,false);assert.equal(role.rolcreaterole,false);
  for(const table of ['member_subscriptions','reward_ledger','payment_webhook_events','schema_migrations'])for(const permission of ['INSERT','UPDATE','DELETE'])assert.equal((await pool.query('SELECT has_table_privilege(current_user,$1,$2) AS allowed',[table,permission])).rows[0].allowed,false);
  if(key==='DATABASE_URL'){
   assert.equal((await pool.query("SELECT has_column_privilege(current_user,'appointments','quoted_price_cents','UPDATE') AS allowed")).rows[0].allowed,false);
   assert.equal((await pool.query("SELECT has_column_privilege(current_user,'appointments','status','UPDATE') AS allowed")).rows[0].allowed,true);
  }else{
   assert.equal((await pool.query("SELECT has_table_privilege(current_user,'salon_payments','SELECT') AS allowed")).rows[0].allowed,false);
   assert.equal((await pool.query("SELECT has_column_privilege(current_user,'media_uploads','status','UPDATE') AS allowed")).rows[0].allowed,true);
  }
  console.log('PASS: '+role.name+' has the intended restricted operational grants.');
 }finally{await pool.end()}
}
