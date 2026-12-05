import React,{useState} from 'react';
import {Image,Text,View} from 'react-native';
import {VIVA_BLUE_LOGO} from './brand';
import {theme} from './theme';
export function BrandLogo({compact=false}:{compact?:boolean}){
 const [failed,setFailed]=useState(false);
 const width=compact?142:190,height=compact?67:95;
 return <View accessible accessibilityRole="image" accessibilityLabel="Viva Blue Salon" style={{width,height,justifyContent:'center'}}>
  {failed?<Text style={{color:theme.blue,fontSize:compact?22:28,fontWeight:'800',fontStyle:'italic'}}>Viva Blue Salon ✿</Text>:
   <Image source={VIVA_BLUE_LOGO} onError={()=>setFailed(true)}
    resizeMode="contain" accessible={false} style={{width,height}}/>}
 </View>;
}
