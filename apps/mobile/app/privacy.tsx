import React,{useState} from 'react';
import {Alert,Pressable,ScrollView,Share,Text,View} from 'react-native';
import {api,post} from '../src/api';
import {useSession} from '../src/session';
import {sessionGeneration} from '../src/auth-store';
import {useCustomerData} from '../src/customer-data';
import {dateTime,errorText,useLanguage} from '../src/language';
import {styles} from '../src/theme';
import {PrimaryButton,SignInCard,TitleBar} from '../src/widgets';
type Data={preferences:{appointment_email:boolean},consentVersion:string,emailVerified:boolean,emailAvailable:boolean,developmentCapture:boolean,
 requests:{id:string,status:string,response_note:string,created_at:string}[],uploads:{id:string,status:string,consent_confirmed:boolean,created_at:string}[]};
const load=async():Promise<Data>=>{
 const [preferences,requests,media]=await Promise.all([api<Omit<Data,'requests'|'uploads'>>('/api/me/preferences'),
  api<Pick<Data,'requests'>>('/api/me/privacy/requests'),api<Pick<Data,'uploads'>>('/api/me/media')]);
 return {...preferences,...requests,...media};
};
const requestStatus:Record<string,[string,string]>={submitted:['Submitted','Enviada'],reviewing:['Under review','En revisión'],awaiting_external:['Awaiting provider action','Esperando al proveedor'],declined:['Declined','Rechazada']};
export default function Privacy(){
 const {token}=useSession(),{lang}=useLanguage(),es=lang==='es';const {data,error,loading,refresh}=useCustomerData(load);
 const [busy,setBusy]=useState(false);
 async function run(action:()=>Promise<unknown>){setBusy(true);try{await action();await refresh()}catch(e){Alert.alert('Viva Blue',errorText(e,lang))}finally{setBusy(false)}}
 function confirm(message:string,action:()=>Promise<unknown>){const generation=sessionGeneration();Alert.alert('Viva Blue',message,[{text:es?'Cancelar':'Cancel',style:'cancel'},
  {text:es?'Continuar':'Continue',onPress:()=>{if(generation===sessionGeneration())void run(action)}}])}
 const disabled=busy||loading;
 return <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
  <TitleBar title={es?'Privacidad y avisos':'Privacy and updates'} subtitle={es?'Controla tus datos y preferencias.':'Manage your data and preferences.'}/>
  {!token?<SignInCard/>:<>
   {data&&<><View style={styles.card}><Text accessibilityRole="header" style={styles.subheading}>{es?'Avisos de citas por correo':'Appointment emails'}</Text>
    <Text style={styles.body}>{es?'Recibe cambios de tus citas, recordatorios y cancelaciones de eventos. Puedes desactivarlos en cualquier momento.':'Receive appointment changes, reminders and event cancellations. You can turn these off at any time.'}</Text>
    <Pressable accessibilityRole="checkbox" accessibilityState={{checked:data.preferences.appointment_email,disabled:disabled||(!data.preferences.appointment_email&&(!data.emailVerified||!data.emailAvailable))}}
     disabled={disabled||(!data.preferences.appointment_email&&(!data.emailVerified||!data.emailAvailable))} style={styles.chip}
     onPress={()=>void run(()=>api('/api/me/preferences',{method:'PATCH',body:JSON.stringify({appointmentEmail:!data.preferences.appointment_email,consentVersion:data.consentVersion})}))}>
     <Text style={styles.body}>{data.preferences.appointment_email?'☑':'☐'} {es?'Recibir avisos por correo':'Receive email updates'}</Text></Pressable>
    {!data.emailVerified&&<Text style={styles.muted}>{es?'Primero verifica tu correo con el proveedor de inicio de sesión.':'Verify your email with your sign-in provider first.'}</Text>}
    {!data.emailAvailable&&<Text style={styles.muted}>{es?'Los correos aún no están disponibles. Consulta las actualizaciones en Mi Viva.':'Email is not available yet. View updates in My Viva.'}</Text>}
    {data.developmentCapture&&<Text style={styles.muted}>{es?'Prueba de desarrollo: no se envían correos reales.':'Development test: no real email is sent.'}</Text>}
   </View>
   <PrimaryButton label={es?'Exportar mis datos':'Export my data'} disabled={disabled} onPress={()=>confirm(es?'La exportación contiene datos personales. Compártela solo en un lugar de confianza.':'Your export contains personal information. Share it only to a trusted destination.',async()=>{
    const generation=sessionGeneration();const result=await api('/api/me/privacy/export');
    if(generation===sessionGeneration())await Share.share({title:'Viva Blue Salon',message:JSON.stringify(result,null,2)});
   })}/>
   <View style={styles.card}><Text accessibilityRole="header" style={styles.subheading}>{es?'Permiso para mis fotos':'My photo consent'}</Text>
    <Text style={styles.body}>{es?'Al retirar el permiso se ocultan las fotos vinculadas del lookbook. El salón debe gestionar la eliminación de archivos y copias externas.':'Withdrawing consent hides linked lookbook images. The salon must handle removal of files and external copies.'}</Text>
    {data.uploads.length?data.uploads.map(photo=><View key={photo.id}><Text style={styles.body}>{dateTime(photo.created_at,lang)}</Text>
     <PrimaryButton label={photo.consent_confirmed?(es?'Retirar permiso de foto':'Withdraw photo consent'):(es?'Permiso retirado':'Consent withdrawn')} disabled={disabled||!photo.consent_confirmed}
      onPress={()=>confirm(es?'¿Retirar tu permiso para esta foto?':'Withdraw your consent for this photo?',()=>post('/api/me/media/'+photo.id+'/withdraw',{}))}/></View>):<Text style={styles.muted}>{es?'No hay fotos subidas.':'No uploaded photos.'}</Text>}
   </View>
   <View style={styles.card}><Text accessibilityRole="header" style={styles.subheading}>{es?'Eliminación de cuenta':'Account deletion'}</Text>
    <Text style={styles.body}>{es?'Envía una solicitud al salón. Se requiere revisión y gestión con los proveedores; algunos registros financieros deben conservarse. Tu cuenta no se elimina de inmediato.':'Send a request to the salon. Review and provider action are required; some financial records must be retained. Your account is not deleted immediately.'}</Text>
    <PrimaryButton label={es?'Solicitar eliminación de cuenta':'Request account deletion'} disabled={disabled||data.requests.some(r=>r.status!=='declined')}
     onPress={()=>confirm(es?'¿Enviar tu solicitud de eliminación al salón para revisión?':'Send your account deletion request to the salon for review?',()=>post('/api/me/privacy/requests',{}))}/>
    {data.requests.map(r=><View key={r.id}><Text style={styles.body}>{requestStatus[r.status]?.[es?1:0]??r.status} · {dateTime(r.created_at,lang)}</Text>{r.response_note?<Text style={styles.body}>{r.response_note}</Text>:null}</View>)}
   </View></>}
   {error?<Text accessibilityRole="alert" style={styles.muted}>{errorText(error,lang)}</Text>:null}
   <PrimaryButton label={es?'Actualizar':'Refresh'} disabled={disabled} onPress={()=>void refresh()}/>
  </>}
 </ScrollView>;
}
