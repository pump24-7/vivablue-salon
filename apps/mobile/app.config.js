const {configurationErrors}=require('./config/release.cjs');
const approvals=require('./config/release-approvals.json');
module.exports=({config})=>{
 const mode=process.env.APP_ENV??'development';
 // Generation and builds fail before embedding incomplete or unsafe endpoints.
 const errors=configurationErrors(process.env,approvals);
 if(errors.length)throw Error('Mobile configuration:\n'+errors.join('\n'));
 return {...config,
  extra:{...config.extra,appEnvironment:mode,...(process.env.EAS_PROJECT_ID?{eas:{projectId:process.env.EAS_PROJECT_ID}}:{})},
  ios:{...config.ios,infoPlist:{...config.ios?.infoPlist,ITSAppUsesNonExemptEncryption:false,
   NSAppTransportSecurity:{NSAllowsArbitraryLoads:false,...(mode==='development'?{NSAllowsLocalNetworking:true}:{})}}},
  plugins:[...config.plugins,['./plugins/transport.cjs',{development:mode==='development'}]]
 };
};
