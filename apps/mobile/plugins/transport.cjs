const {withAndroidManifest,withDangerousMod}=require('expo/config-plugins');
const {mkdir,writeFile,rm}=require('node:fs/promises');
const path=require('node:path');
module.exports=(config,{development=false}={})=>{
 config=withAndroidManifest(config,c=>{
 const app=c.modResults.manifest.application[0];
 app.$['android:usesCleartextTraffic']=development?'true':'false';
 // SecureStore excludes its encrypted records from backups; disable the rest too.
 app.$['android:allowBackup']='false';
 if(development)app.$['android:networkSecurityConfig']='@xml/vivablue_network_security';
 else delete app.$['android:networkSecurityConfig'];
 return c;
 });
 return withDangerousMod(config,['android',async c=>{
  const file=path.join(c.modRequest.platformProjectRoot,'app/src/main/res/xml/vivablue_network_security.xml');
  if(development){await mkdir(path.dirname(file),{recursive:true});await writeFile(file,'<?xml version="1.0" encoding="utf-8"?>\n<network-security-config><base-config cleartextTrafficPermitted="true"><trust-anchors><certificates src="system"/></trust-anchors></base-config><debug-overrides><trust-anchors><certificates src="user"/></trust-anchors></debug-overrides></network-security-config>\n')}
  else await rm(file,{force:true});
  return c;
 }]);
};
