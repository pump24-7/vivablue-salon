const {withAndroidManifest}=require('expo/config-plugins');
module.exports=(config,{development=false}={})=>withAndroidManifest(config,c=>{
 const app=c.modResults.manifest.application[0];
 app.$['android:usesCleartextTraffic']=development?'true':'false';
 // SecureStore excludes its encrypted records from backups; disable the rest too.
 app.$['android:allowBackup']='false';
 return c;
});
