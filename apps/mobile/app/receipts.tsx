import React from 'react';
import {ScrollView,Text,View} from 'react-native';
import {api} from '../src/api';
import {useSession} from '../src/session';
import {useCustomerData} from '../src/customer-data';
import {dateTime,errorText,money,useLanguage} from '../src/language';
import {styles} from '../src/theme';
import {PrimaryButton,SignInCard,TitleBar} from '../src/widgets';
type Payment={id:string,name_en:string,name_es:string,amount_cents:number,method:string,received_at:string,voided_at:string|null,refunds:{id:string,amount_cents:number,refunded_at:string}[]};
const load=()=>api<{payments:Payment[]}>('/api/me/receipts');
export default function Receipts(){
 const {token}=useSession(),{lang}=useLanguage(),es=lang==='es';const {data,error,loading,refresh}=useCustomerData(load);
 return <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
  <TitleBar title={es?'Mis recibos':'My receipts'} subtitle={es?'Pagos y reembolsos registrados por el salón.':'Payments and refunds recorded by the salon.'}/>
  {!token?<SignInCard/>:<>
   <Text style={styles.muted}>{es?'Hasta 100 registros recientes. Contacta al salón para registros anteriores o correcciones.':'Up to 100 recent records. Contact the salon for older records or corrections.'}</Text>
   {data?.payments.map(p=><View style={styles.card} key={p.id}>
    <Text accessibilityRole="header" style={styles.subheading}>{es?p.name_es:p.name_en}</Text>
    <Text style={styles.body}>{money(p.amount_cents,lang)} · {p.method==='cash'?(es?'Efectivo':'Cash'):(es?'Tarjeta en el salón':'Card at salon')}</Text>
    <Text style={styles.muted}>{dateTime(p.received_at,lang)}</Text>
    {p.voided_at&&<Text style={styles.body}>{es?'Registro anulado; no es un reembolso.':'Ledger entry voided; this is not a refund.'}</Text>}
    {p.refunds.map(r=><Text key={r.id} style={styles.body}>{es?'Reembolso':'Refund'}: {money(r.amount_cents,lang)} · {dateTime(r.refunded_at,lang)}</Text>)}
   </View>)}
   {data&&!data.payments.length?<Text style={styles.body}>{es?'No hay recibos registrados.':'No recorded receipts.'}</Text>:null}
   {error?<Text accessibilityRole="alert" style={styles.muted}>{errorText(error,lang)}</Text>:null}
   <PrimaryButton label={es?'Actualizar':'Refresh'} disabled={loading} onPress={()=>void refresh()}/>
  </>}
 </ScrollView>;
}
