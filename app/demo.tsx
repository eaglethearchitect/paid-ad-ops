'use client';
import {useState,useEffect,FormEvent} from 'react';
import {ArrowRight,CheckCircle2,FlaskConical} from 'lucide-react';
import {preferenceKey, readChoice, saveChoice, type Choice} from './attribution';

import {measurement} from './measurement';

export default function Demo(){
  const [tracker] = useState(measurement);
  const [state,setState]=useState('idle');
  const [consent,setConsent]=useState('loading');
  const [storageError,setStorageError]=useState(false);
  useEffect(()=>{
    function sync(){
      try {
        const choice = readChoice(localStorage);
        tracker.consent(choice === 'granted');
        setConsent(choice);
        setStorageError(false);
      } catch {
        tracker.consent(false);
        setConsent('');
        setStorageError(true);
      }
    }
    function changed(e:StorageEvent){
      if(e.key===preferenceKey || e.key===null) sync();
    }
    sync();
    const timer = window.setInterval(() => {
      try {
        if (readChoice(localStorage) !== 'granted') tracker.consent(false);
      } catch { tracker.consent(false); }
    }, 30000);
    window.addEventListener('storage',changed);
    return ()=>{clearInterval(timer);window.removeEventListener('storage',changed)};
  },[tracker]);
  function choose(value:Choice){
    try {
      saveChoice(localStorage,value,()=>[new URL(window.location.href),document.referrer]);
      setStorageError(false);
      tracker.consent(value === 'granted');
      setConsent(value);
    } catch {
      setStorageError(true);
      tracker.consent(false);
      setConsent('denied');
    }
  }
  async function submit(e:FormEvent<HTMLFormElement>){
    e.preventDefault();
    if(state==='sending') return;
    const data=Object.fromEntries(new FormData(e.currentTarget));
    const reportSuccess = tracker.submission();
    setState('sending');
    try{
      const response=await fetch('/api/demo',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(10000)});
      const result=await response.json();
      if (!response.ok || result.accepted !== true || result.simulated !== true ||
          typeof result.id !== 'string' || !result.id) {
        setState('error');
        return;
      }
      reportSuccess(result.id);
      setState('done');
    }catch{setState('error')}
  }
  return <><article id="demo" aria-live="polite">
    {state==='done'?<div className="grid gap-5"><CheckCircle2 size={44}/><h2>Test request accepted</h2><p>The server validated your details. This simulation didn’t store your request or schedule a call.</p><button className="primary" onClick={()=>{tracker.resetForm();setState('idle')}}>Try another request</button></div>:
    <form onInput={tracker.input} onSubmit={submit} method="post" action="/api/demo">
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
    {storageError && <p role="status">Couldn’t save preferences. Tracking is off for this page.</p>}
    {consent===''?<><p><strong>Privacy preferences</strong> Allow Google Analytics to measure page and form activity and save campaign details and click IDs locally for 30 days?</p><div className="flex gap-3"><button onClick={()=>choose('denied')}>Decline</button><button onClick={()=>choose('granted')}>Accept</button></div></>:<button onClick={()=>setConsent('')}>Privacy preferences</button>}
  </footer></>
}
