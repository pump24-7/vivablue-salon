import React from 'react';
import {Alert,Share} from 'react-native';
import {act,fireEvent,render,screen,waitFor} from '@testing-library/react-native';
import {api,post} from '../src/api';
import {clearSession} from '../src/auth-store';
import Privacy from '../app/privacy';
import Receipts from '../app/receipts';
let mockLanguage:'en'|'es'='en';
let mockSession={token:'test-token' as string|null,identityVersion:0,login:jest.fn(),signingIn:false};
jest.mock('../src/session',()=>({useSession:()=>mockSession}));
jest.mock('../src/language',()=>({...jest.requireActual('../src/language'),useLanguage:()=>({lang:mockLanguage,setLanguage:jest.fn()})}));
jest.mock('../src/api',()=>({...jest.requireActual('../src/api'),api:jest.fn(),post:jest.fn()}));
beforeEach(()=>{
 mockLanguage='en';mockSession={...mockSession,token:'test-token',identityVersion:0};jest.spyOn(Alert,'alert').mockImplementation(()=>{});jest.spyOn(Share,'share').mockResolvedValue({action:Share.sharedAction});
 (post as jest.Mock).mockResolvedValue({});
 (api as jest.Mock).mockImplementation(async path=>{
  if(path==='/api/me/preferences')return {preferences:{appointment_email:false},consentVersion:'appointment-email-v1',emailVerified:true,emailAvailable:true};
  if(path==='/api/me/privacy/requests')return {requests:[]};if(path==='/api/me/media')return {uploads:[{id:'photo-1',consent_confirmed:true,created_at:'2030-01-01T12:00:00Z'}]};
  if(path==='/api/me/receipts')return {payments:[{id:'payment-1',name_en:'Haircut',name_es:'Corte',amount_cents:4200,received_at:'2030-01-01T12:00:00Z',method:'cash',voided_at:null,refunds:[{id:'refund-1',amount_cents:1000,refunded_at:'2030-01-02T12:00:00Z'}]}]};
  return {profile:{display_name:'Test customer'}};
 });
});
afterEach(()=>jest.restoreAllMocks());
async function confirm(){const buttons=(Alert.alert as jest.Mock).mock.calls.at(-1)[2];await act(async()=>buttons.find((b:any)=>b.text==='Continue').onPress());}
test('email consent carries its version and unverified customers cannot opt in',async()=>{
 const view=render(<Privacy/>);fireEvent.press(await screen.findByRole('checkbox',{name:/Receive email updates/}));await waitFor(()=>expect(api).toHaveBeenCalledWith('/api/me/preferences',{method:'PATCH',body:JSON.stringify({appointmentEmail:true,consentVersion:'appointment-email-v1'})}));view.unmount();
 const original=(api as jest.Mock).getMockImplementation()!;(api as jest.Mock).mockImplementation(async path=>path==='/api/me/preferences'?{...(await original(path)),emailVerified:false}:original(path));
 render(<Privacy/>);expect(await screen.findByRole('checkbox',{name:/Receive email updates/})).toBeDisabled();
});
test('personal export requires confirmation and is discarded when the session changes',async()=>{
 let resolve!:(v:unknown)=>void;const original=(api as jest.Mock).getMockImplementation()!;(api as jest.Mock).mockImplementation(path=>path==='/api/me/privacy/export'?new Promise(r=>{resolve=r}):original(path));
 render(<Privacy/>);fireEvent.press(await screen.findByRole('button',{name:'Export my data'}));expect(Share.share).not.toHaveBeenCalled();await confirm();
 await act(async()=>{await clearSession();resolve({profile:{display_name:'Private fixture'}})});expect(Share.share).not.toHaveBeenCalled();
});
test('photo withdrawal and account deletion each require explicit customer confirmation',async()=>{
 render(<Privacy/>);fireEvent.press(await screen.findByRole('button',{name:'Withdraw photo consent'}));expect(post).not.toHaveBeenCalled();await confirm();await waitFor(()=>expect(post).toHaveBeenCalledWith('/api/me/media/photo-1/withdraw',{}));
 fireEvent.press(screen.getByRole('button',{name:'Request account deletion'}));expect(post).not.toHaveBeenCalledWith('/api/me/privacy/requests',{});await confirm();await waitFor(()=>expect(post).toHaveBeenCalledWith('/api/me/privacy/requests',{}));
});
test('a pending deletion confirmation cannot act on a different signed-in account',async()=>{
 render(<Privacy/>);fireEvent.press(await screen.findByRole('button',{name:'Request account deletion'}));
 await act(async()=>clearSession());await confirm();expect(post).not.toHaveBeenCalled();
});
test('Spanish receipts show refunds and clear personal data on sign out',async()=>{
 mockLanguage='es';const view=render(<Receipts/>);await screen.findByText('Corte');expect(screen.getByText(/Reembolso:.*10/)).toBeTruthy();
 mockSession={...mockSession,token:null,identityVersion:1};view.rerender(<Receipts/>);expect(screen.queryByText('Corte')).toBeNull();expect(screen.getByRole('button',{name:'Entrar o crear cuenta'})).toBeTruthy();
});
test('privacy page exposes heading roles and the bundled logo without a network URI',async()=>{
 render(<Privacy/>);await screen.findByRole('header',{name:'Privacy and updates'});expect(screen.getByRole('image',{name:'Viva Blue Salon'})).toBeTruthy();
 const logo=require('../src/brand').VIVA_BLUE_LOGO;expect(logo?.uri??'').not.toMatch(/^https?:/);
});
