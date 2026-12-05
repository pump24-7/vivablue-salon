const {isIP}=require('node:net');
const localHost=hostname=>{
 const host=hostname.replace(/^\[|\]$/g,'').toLowerCase();
 if(host==='localhost'||/\.(localhost|local|invalid|example|test)$/.test(host))return true;
 if(isIP(host)===4){const [a,b]=host.split('.').map(Number);return a===127||a===10||host==='0.0.0.0'||(a===192&&b===168)||(a===172&&b>=16&&b<=31)||(a===169&&b===254)}
 return isIP(host)===6&&(host==='::1'||/^f[cd]/.test(host)||/^fe[89ab]/.test(host));
};
function configurationErrors(env,approvals={}){
 const mode=env.APP_ENV??'development',errors=[];
 if(!['development','preview','production'].includes(mode))errors.push('APP_ENV must be development, preview or production.');
 for(const key of ['EXPO_PUBLIC_API_URL','EXPO_PUBLIC_AUTH_ISSUER']){
  const value=env[key];let url;try{url=new URL(value)}catch{errors.push(`${key} must be configured with a valid URL.`);continue}
  if(url.username||url.password||url.search||url.hash)errors.push(`${key} cannot contain credentials, query parameters or fragments.`);
  if(key==='EXPO_PUBLIC_API_URL'&&url.pathname!=='/')errors.push('EXPO_PUBLIC_API_URL must be an origin without a path.');
  if(url.protocol!=='https:'&&(key==='EXPO_PUBLIC_AUTH_ISSUER'||mode!=='development'||url.protocol!=='http:'||!localHost(url.hostname)))errors.push(`${key} requires HTTPS (development API may use a private/loopback HTTP address).`);
  if(mode!=='development'&&(localHost(url.hostname)||/example|YOUR_|placeholder/i.test(value)))errors.push(`${key} must identify a real, reachable ${mode} service.`);
 }
 for(const key of ['EXPO_PUBLIC_AUTH_CLIENT_ID','EXPO_PUBLIC_AUTH_AUDIENCE'])if(!env[key]?.trim()||(/YOUR_|PLACEHOLDER/i.test(env[key])||(mode!=='development'&&/\.example(?:$|\/)/i.test(env[key]))))errors.push(`${key} must be configured.`);
 if(mode!=='development'&&env.EXPO_PUBLIC_DEMO_GALLERY!=='false')errors.push('Demo gallery must be explicitly disabled outside development.');
 if(mode==='production'){
  for(const key of ['brandAssets','policiesAndPrivacy','servicePricingAndSchedules','dataSafetyAndAccountDeletion','deviceAcceptance','securityAndOperations'])if(approvals[key]!==true)errors.push(`Owner/release approval is pending: ${key}.`);
  if(!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(env.EAS_PROJECT_ID??''))errors.push('Production requires the salon-owned EAS_PROJECT_ID.');
 }
 return errors;
}
module.exports={configurationErrors};
