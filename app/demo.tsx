'use client';
import {useState,useEffect,FormEvent} from 'react';
import {ArrowRight,CheckCircle2,FlaskConical} from 'lucide-react';
export default function Demo(){
  const [state,setState]=useState('idle');
  const [consent,setConsent]=useState('loading');
  useEffect(()=>{try{setConsent(localStorage.getItem('labConsent')||'')}catch{setConsent('')}},[]);
  function choose(value:string){
    try{localStorage.setItem('labConsent',value)}catch{}
    setConsent(value);
  }
  async function submit(e:FormEvent<HTMLFormElement>){
    e.preventDefault();
    if(state==='sending') return;
    const data=Object.fromEntries(new FormData(e.currentTarget));
    setState('sending');
    try{
      const response=await fetch('/api/demo',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(10000)});
      const result=await response.json();
      setState(response.ok && result.accepted && result.simulated?'done':'error');
    }catch{setState('error')}
  }
  return <><article id="demo" aria-live="polite">
    {state==='done'?<div className="grid gap-5"><CheckCircle2 size={44}/><h2>Test request accepted</h2><p>The server validated your details. This simulation didn’t store your request or schedule a call.</p><button className="primary" onClick={()=>setState('idle')}>Try another request</button></div>:
    <form onSubmit={submit} method="post" action="/api/demo">
      <h2>Request a demo</h2>
      <p>See how a laptop request becomes an approved purchase order in Alderpath.</p>
      {([['name','Full name','Alex Morgan'],['email','Work email','alex@example.com'],['company','Company','Example Co.']] as const).map(([name,label,hint])=>
        <label key={name}>{label}<input name={name} type={name==='email'?'email':'text'} placeholder={hint} maxLength={120} required autoComplete="off" pattern={name==='email'?undefined:'.*\\S.*'}/></label>)}
      {state==='error'&&<p role="alert">Request failed. Check your details and try again.</p>}
      <button className="primary" disabled={state==='sending'}>{state==='sending'?'Validating…':'Request a demo'}<ArrowRight size={19}/></button>
      <small className="flex justify-center items-center gap-2"><FlaskConical size={15}/>Simulation only. Use fictional details.</small>
    </form>}
  </article>
  <footer className="flex flex-wrap items-center justify-between gap-4">
    {consent===''?<><p><strong>Privacy preferences</strong> Choose whether to allow analytics and advertising cookies for this demo.</p><div className="flex gap-3"><button onClick={()=>choose('denied')}>Decline</button><button onClick={()=>choose('granted')}>Accept</button></div></>:<button onClick={()=>setConsent('')}>Privacy preferences</button>}
  </footer></>
}
