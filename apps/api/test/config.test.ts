import test from 'node:test';
import assert from 'node:assert/strict';
import {loadConfig} from '../src/config.js';
test('production rejects insecure provider origins, capture mail and database TLS overrides',()=>{
 const original={...process.env};try{
  Object.assign(process.env,{NODE_ENV:'production',DATABASE_URL:'postgres://app:placeholder@db.invalid/salon',CORS_ORIGINS:'https://admin.invalid',AUTH_ISSUER:'https://login.invalid',AUTH_AUDIENCE:'salon-api',AUTH_JWKS_URL:'https://login.invalid/keys',EMAIL_DELIVERY_MODE:'disabled'});
  assert.equal(loadConfig().NODE_ENV,'production');
  for(const [key,value] of Object.entries({AUTH_ISSUER:'http://login.invalid',AUTH_JWKS_URL:'http://login.invalid/keys',CORS_ORIGINS:'*',EMAIL_DELIVERY_MODE:'capture',DATABASE_URL:'postgres://app:placeholder@db.invalid/salon?sslmode=disable'})){
   const before=process.env[key];process.env[key]=value;assert.throws(loadConfig);process.env[key]=before;
  }
 }finally{for(const key of Object.keys(process.env))if(!(key in original))delete process.env[key];Object.assign(process.env,original)}
});
test('external email fails closed without explicit provider approval',()=>{
 const original={...process.env};try{Object.assign(process.env,{NODE_ENV:'test',DATABASE_URL:'postgres://app:placeholder@localhost/test',CORS_ORIGINS:'http://localhost',AUTH_ISSUER:'https://login.invalid',AUTH_AUDIENCE:'salon-api',AUTH_JWKS_URL:'https://login.invalid/keys',EMAIL_DELIVERY_MODE:'resend'});delete process.env.EMAIL_PROVIDER_APPROVED;assert.throws(loadConfig)}
 finally{for(const key of Object.keys(process.env))if(!(key in original))delete process.env[key];Object.assign(process.env,original)}
});
