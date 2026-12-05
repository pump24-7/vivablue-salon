'use client';
import {useEffect,useId,useRef,useState} from 'react';
import {api,date,Field} from './management-panels';
type Props={run:(action:()=>Promise<unknown>,reload?:boolean)=>Promise<boolean>,busy:boolean,revision:number};
const money=(cents:number|string)=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(Number(cents)/100);
// A lost response must retry the original receipt key and timestamp.
function useReceipt(){const previous=useRef<{signature:string,key:string,at:string}|null>(null);return(body:unknown)=>{
 const signature=JSON.stringify(body);if(previous.current?.signature!==signature)previous.current={signature,key:crypto.randomUUID(),at:new Date().toISOString()};return previous.current;
}}
export function FinancePanel(p:Props){
 const id=useId(),[data,setData]=useState<any>(null),[appointments,setAppointments]=useState<any[]>([]),[error,setError]=useState('');
 const [from,setFrom]=useState(''),[to,setTo]=useState(''),[range,setRange]=useState('');
 const [appointment,setAppointment]=useState(''),[method,setMethod]=useState('cash'),[reference,setReference]=useState(''),[received,setReceived]=useState(false);
 const receipt=useReceipt();const selected=appointments.find(a=>a.id===appointment);
 useEffect(()=>{let active=true;Promise.all([api('admin/finance/ledger'+range),api('admin/bookings')]).then(([ledger,bookings])=>{
  if(active){setData(ledger);setAppointments(bookings.appointments);setError('')}}).catch(e=>{if(active)setError(String(e))});return()=>{active=false}},[p.revision,range]);
 async function record(){if(!selected)return;const body={method,externalReference:reference.trim()||null,expectedAmountCents:selected.quoted_price_cents,paymentAlreadyReceived:true};
  const {key,at}=receipt({appointment,...body});if(await p.run(()=>api('admin/finance/appointments/'+appointment+'/payments','POST',{...body,idempotencyKey:key,receivedAt:at}))){setAppointment('');setReceived(false);setReference('')}
 }
 return <><section className="card"><h3>Salon payment records</h3><p className="note">Record money already received at the salon. This does not charge a card. The receipt must match the appointment estimate; tax, tips, deposits and online checkout need a separately approved workflow.</p>
  {error&&<p role="alert" className="alert">{error}</p>}
  <form onSubmit={e=>{e.preventDefault();void record()}}><fieldset disabled={p.busy}><legend>Record a received payment</legend><div className="form">
   <div className="field"><label htmlFor={id+'appointment'}>Appointment</label><select id={id+'appointment'} value={appointment} onChange={e=>{setAppointment(e.target.value);setReceived(false)}}><option value="">Choose a confirmed visit</option>
    {appointments.filter(a=>['confirmed','in_progress','completed'].includes(a.status)&&a.quoted_price_cents>0).map(a=><option key={a.id} value={a.id}>{a.customer_name??a.customer_id} · {a.name_en} · {date(a.start_at)} · {money(a.quoted_price_cents)}</option>)}</select></div>
   <div className="field"><label htmlFor={id+'method'}>Payment method</label><select id={id+'method'} value={method} onChange={e=>setMethod(e.target.value)}><option value="cash">Cash</option><option value="external_card">Salon card terminal</option></select></div>
   <Field label="Terminal receipt reference (required for card)" value={reference} onChange={setReference}/>
  </div><label className="check"><input type="checkbox" checked={received} onChange={e=>setReceived(e.target.checked)}/>I verified that the salon already received this exact amount</label>
  <button className="primary" disabled={!selected||!received||(method==='external_card'&&!reference.trim())}>Record payment</button></fieldset></form>
 </section><section className="card"><h3>Reconciliation</h3><p className="note">Dates use {data?.timezone??'the salon timezone'}. Voids correct ledger mistakes and do not return money. Refunds must already have been issued.</p>
  <form onSubmit={e=>{e.preventDefault();setRange('?'+new URLSearchParams({...(from?{from}:{}),...(to?{to}:{})}))}}><div className="form"><Field label="From date" type="date" value={from} onChange={setFrom}/><Field label="Through date" type="date" value={to} onChange={setTo}/><button className="secondary" disabled={p.busy}>Apply dates</button></div></form>
  {data&&<><p>{data.from} through {data.to}</p>{data.rowsTruncated&&<p role="alert">The list is limited to 1,000 rows; choose a shorter range. Daily totals include all matching records.</p>}
  <div className="tablewrap"><table><thead><tr><th>Day</th><th>Method</th><th>Paid</th><th>Refunded</th><th>Net</th></tr></thead><tbody>{data.daily.map((r:any)=><tr key={r.day+r.method}><td>{r.day}</td><td>{r.method}</td><td>{money(r.paid_cents)}</td><td>{money(r.refunded_cents)}</td><td>{money(r.net_cents)}</td></tr>)}</tbody></table></div>
  {data.payments.map((payment:any)=><PaymentRow key={payment.id+payment.refunded_cents+payment.voided_at} payment={payment} {...p}/>)}
  <h4>Refunds in this date range</h4>{data.refunds.map((r:any)=><p key={r.id}>{date(r.refunded_at)} · {money(r.amount_cents)} · payment {r.payment_id} · {r.external_reference??'Cash'}</p>)}
  </>}
 </section></>;
}
function PaymentRow({payment:p,...props}:Props&{payment:any}){
 const [amount,setAmount]=useState(''),[reference,setReference]=useState(''),[reason,setReason]=useState(''),[issued,setIssued]=useState(false);const receipt=useReceipt();
 async function refund(){const body={amountCents:Math.round(Number(amount)*100),externalReference:reference.trim()||null,reason,refundAlreadyIssued:true};const {key,at}=receipt(body);
  await props.run(()=>api('admin/finance/payments/'+p.id+'/refunds','POST',{...body,idempotencyKey:key,refundedAt:at}));}
 return <details className="card"><summary>{p.customer_name??p.customer_id} · {money(p.amount_cents)} · {date(p.received_at)} · {p.voided_at?'Voided':`Refunded ${money(p.refunded_cents)}`}</summary>
  <p>{p.name_en} · {p.method} · {p.external_reference??'No terminal reference'}</p>
  {!p.voided_at&&<form onSubmit={e=>{e.preventDefault();void refund()}}><fieldset disabled={props.busy}><legend>Record a refund already issued</legend><div className="form"><Field label="Refund amount USD" type="number" value={amount} onChange={setAmount}/><Field label="Refund terminal reference" value={reference} onChange={setReference}/><Field label="Reason (at least 10 characters)" value={reason} onChange={setReason}/></div>
   <label className="check"><input type="checkbox" checked={issued} onChange={e=>setIssued(e.target.checked)}/>I verified the refund was already issued by the salon</label>
   <button className="primary" disabled={!issued||Number(amount)<=0||!Number.isFinite(Number(amount))||reason.trim().length<10||(p.method==='external_card'&&!reference.trim())}>Record refund</button>
   <button className="danger" type="button" disabled={p.refunded_cents>0||reason.trim().length<10} onClick={()=>{if(window.confirm('Void this incorrect ledger entry? This will not return money.'))void props.run(()=>api('admin/finance/payments/'+p.id+'/void','POST',{reason}))}}>Void incorrect record</button>
  </fieldset></form>}
 </details>;
}
export function OperationsPanel(p:Props){
 const [data,setData]=useState<any>(null),[requests,setRequests]=useState<any[]>([]),[deliveries,setDeliveries]=useState<any[]>([]),[error,setError]=useState('');
 useEffect(()=>{let active=true;Promise.all([api('admin/operations'),api('admin/privacy/requests'),api('admin/operations/outbox')]).then(([ops,privacy,outbox])=>{if(active){setData(ops);setRequests(privacy.requests);setDeliveries(outbox.deliveries);setError('')}}).catch(e=>{if(active)setError(String(e))});return()=>{active=false}},[p.revision]);
 return <><section className="card"><h3>Operational health</h3>{error&&<p role="alert" className="alert">{error}</p>}{data&&<><p>Database: {data.health.database} · Schema: {data.health.schema} · Email: {data.emailMode}</p><p>API requests: {data.counters.requests} · Server errors: {data.counters.serverErrors} · Rate limited: {data.counters.rateLimited}</p><p>Private images eligible for retention cleanup: {data.mediaCleanupEligible}. Run the reviewed worker procedure; this page never deletes objects.</p></>}</section>
  <section className="card"><h3>Privacy requests</h3><p className="note">Review legal retention and identity-provider, storage and backup obligations. A request is not proof of completed account deletion. Reply in the customer's language; responses are visible in My Viva.</p>
   {requests.length?requests.map(row=><PrivacyReview key={row.id+row.updated_at} row={row} {...p}/>):<p>No privacy requests.</p>}</section>
  <section className="card"><h3>Email delivery queue</h3><p className="note">Captured messages remain local. Uncertain deliveries require provider review before retrying. Consent and appointment state are checked again before delivery.</p>
   <div className="tablewrap"><table><thead><tr><th>Kind</th><th>Status</th><th>Attempts</th><th>Diagnostic</th><th>Action</th></tr></thead><tbody>{deliveries.map(row=><tr key={row.id}><td>{row.kind}</td><td>{row.status}</td><td>{row.attempts}</td><td>{row.last_error_code??'—'}</td><td>{row.status==='failed'&&<button className="secondary" disabled={p.busy} onClick={()=>void p.run(()=>api('admin/operations/outbox/'+row.id+'/retry','POST',{}))}>Retry definite failure</button>}</td></tr>)}</tbody></table></div>
  </section></>;
}
function PrivacyReview({row,...p}:Props&{row:any}){const id=useId(),[status,setStatus]=useState(row.status==='submitted'?'reviewing':row.status),[note,setNote]=useState(row.response_note);
 return <form className="card" onSubmit={e=>{e.preventDefault();void p.run(()=>api('admin/privacy/requests/'+row.id,'PATCH',{status,responseNote:note}))}}><fieldset disabled={p.busy}><legend>{row.display_name??row.user_id} · {row.status}</legend><p>{row.customer_note}</p><label htmlFor={id}>Review status</label><select id={id} value={status} onChange={e=>setStatus(e.target.value)}><option value="reviewing">Under review</option><option value="awaiting_external">Awaiting provider action</option><option value="declined">Declined with explanation</option></select><Field label="Response to customer" value={note} onChange={setNote}/><button className="primary" disabled={note.trim().length<10}>Save review response</button></fieldset></form>;
}
