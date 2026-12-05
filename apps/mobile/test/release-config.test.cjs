const test=require('node:test');
const assert=require('node:assert/strict');
const {configurationErrors}=require('../config/release.cjs');
const dev={APP_ENV:'development',EXPO_PUBLIC_API_URL:'http://localhost:4000',EXPO_PUBLIC_AUTH_ISSUER:'https://localhost:8443/realms/vivablue-dev',EXPO_PUBLIC_AUTH_CLIENT_ID:'vivablue-mobile-dev',EXPO_PUBLIC_AUTH_AUDIENCE:'https://api.vivabluesalon.example',EXPO_PUBLIC_DEMO_GALLERY:'false'};
const preview={...dev,APP_ENV:'preview',EXPO_PUBLIC_API_URL:'https://api.example-company.com',EXPO_PUBLIC_AUTH_ISSUER:'https://login.example-company.com',EXPO_PUBLIC_AUTH_CLIENT_ID:'mobile-staging',EXPO_PUBLIC_AUTH_AUDIENCE:'salon-api'};
test('isolated local development settings remain supported',()=>assert.deepEqual(configurationErrors(dev),[]));
test('public HTTP endpoints and HTTP identity providers fail even in development',()=>{
 assert.ok(configurationErrors({...dev,EXPO_PUBLIC_API_URL:'http://untrusted.com'}).length);
 for(const host of ['10.untrusted.com','127.untrusted.com','172.16.untrusted.com','localhost.untrusted.com'])assert.ok(configurationErrors({...dev,EXPO_PUBLIC_API_URL:'http://'+host}).length);
 assert.ok(configurationErrors({...dev,EXPO_PUBLIC_AUTH_ISSUER:'http://localhost:8443'}).length);
});
test('approved production-shaped configuration passes syntax checks without contacting a service',()=>{
 const approvals=Object.fromEntries(['brandAssets','policiesAndPrivacy','servicePricingAndSchedules','dataSafetyAndAccountDeletion','deviceAcceptance','securityAndOperations'].map(k=>[k,true]));
 assert.deepEqual(configurationErrors({...preview,APP_ENV:'production',EXPO_PUBLIC_API_URL:'https://api.salon-fixture.net',EXPO_PUBLIC_AUTH_ISSUER:'https://identity.salon-fixture.net',EAS_PROJECT_ID:'00000000-0000-4000-8000-000000000001'},approvals),[]);
});
test('secrets, query parameters and non-origin API addresses cannot be embedded',()=>{
 for(const value of ['https://user:secret@host.com','https://host.com?token=x','https://host.com/path'])assert.ok(configurationErrors({...dev,EXPO_PUBLIC_API_URL:value}).length);
});
test('preview rejects localhost, private endpoints and demonstration imagery',()=>{
 for(const value of ['https://localhost:4000','https://192.168.1.4','https://api.example','https://api.invalid'])assert.ok(configurationErrors({...preview,EXPO_PUBLIC_API_URL:value}).length);
 assert.ok(configurationErrors({...preview,EXPO_PUBLIC_DEMO_GALLERY:'true'}).length);
});
test('production blocks missing business, device and security approval',()=>{
 const errors=configurationErrors({...preview,APP_ENV:'production'});assert.equal(errors.filter(e=>e.includes('approval')).length,6);assert.ok(errors.some(e=>e.includes('EAS_PROJECT_ID')));
});
test('unknown environment and missing public client identifiers fail closed',()=>{
 assert.ok(configurationErrors({...dev,APP_ENV:'typo'}).length);assert.ok(configurationErrors({...dev,EXPO_PUBLIC_AUTH_CLIENT_ID:''}).length);
});
