'use client';
import {useState,useEffect,useRef,FormEvent} from 'react';
import {ArrowRight,CheckCircle2,FlaskConical} from 'lucide-react';
import {metaAllowed, preferenceKey, readChoice, saveChoice, type Choice} from './attribution';

import cfg from '../config/alderpath.json';
import {ManualTest} from './meta-test';
import {measurement} from './measurement';

const scenarios={
 delay:'CRM delivery delay', mapping:'Attribution mismatch', missing:'Missing lead event',
 duplicate:'Duplicate lead event', click:'Missing click ID'
};

export default function Demo({rehearsal=false,connected=false}:{rehearsal?:boolean,connected?:boolean}){
  rehearsal=rehearsal||connected;
  const [state,setState]=useState('idle');
  const requestId=useRef('');
  const [platform,setPlatform]=useState(Object.keys(cfg.platforms)[0]);
  const [locked,setLocked]=useState(false);
  const [fault,setFault]=useState('delay');
  const [running,setRunning]=useState(false);
  const [feedback,setFeedback]=useState('');
  const [failed,setFailed]=useState(false);
  async function simulate(){
    if(running||!connected||state!=='done')return;
    setRunning(true);
    setFailed(false);
    setFeedback('Checking HubSpot and sending the alert and recovery…');
    try{
      const res=await fetch('/api/demo',{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({id:requestId.current,drill:fault}),signal:AbortSignal.timeout(75000)});
      if(res.status===409)throw Error('This demo session expired. Submit a new request to run a simulation.');
      if(res.status===429)throw Error('A simulation is already running for this lead.');
      const result=await res.json();
      if(!res.ok||result.recovery!=='RECOVERED'||!['OPEN','quiet'].includes(result.opening))throw Error();
      setFeedback(result.opening==='OPEN'?'Slack confirmed both OPEN and RECOVERED.':'Existing alert recovered. No duplicate opening sent.');
    }catch(error){
      setFailed(true);
      setFeedback(error instanceof Error&&/^(This demo|A simulation)/.test(error.message)?error.message:
        'Couldn’t confirm both messages. Check #ops-alerts and the n8n receipts before retrying.');
    }finally{setRunning(false)}
  }
  const [status,setStatus]=useState('');
  useEffect(()=>{
    if(!connected||state!=='done')return;
    const id=requestId.current;
    let stopped=false,open:string[]=[],timer:number;
    const check=async()=>{
      try{
        const count=readChoice(localStorage)==='granted'?(window.dataLayer??[]).filter((x:any)=>x.event==='generate_lead'&&x.event_id===id).length:null;
        const signal=count===null?null:count>1?'duplicate':count===1;
        const response=await fetch('/api/demo',{method:'POST',headers:{'Content-Type':'application/json'},
          body:JSON.stringify({id,check:true,signal,open})});
        const r=await response.json();
        if(!response.ok||r.id!==id)throw Error();
        open=r.open;
        if(!stopped)setStatus((r.stage===cfg.stage?'Marketing qualified lead':'HubSpot · '+r.stage)+
          (r.decision==='simulated'?' · Offline conversion simulated. No upload.':r.decision==='lead'?'':' · '+r.decision)+
          (r.issue==='clear'?'':' · Review '+r.issue));
      }catch{if(!stopped)setStatus('Status unavailable. Retrying automatically.')}
      if(!stopped)timer=window.setTimeout(check,cfg.pollSeconds*1000);
    };
    check();
    return ()=>{stopped=true;window.clearTimeout(timer)};
  },[connected,state]);
  const [manualId,setManualId]=useState('');
  const [tracker] = useState(()=>measurement(connected));
  const [consent,setConsent]=useState('loading');
  const [analytics,setAnalytics]=useState(false);
  const [meta,setMeta]=useState(false);
  const [storageError,setStorageError]=useState(false);
  useEffect(()=>{
    function sync(){
      try {
        const choice = readChoice(localStorage);
        tracker.consent(choice === 'granted');
        setAnalytics(choice === 'granted');
        setMeta(metaAllowed(localStorage));
        setConsent(choice);
        setStorageError(false);
      } catch {
        tracker.consent(false);
        setAnalytics(false);
        setMeta(false);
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
  function choose(value:Choice, allowMeta=false){
    try {
      saveChoice(localStorage,value,()=>[new URL(window.location.href),document.referrer],Date.now(),allowMeta);
      setAnalytics(value === 'granted');
      setMeta(allowMeta);
      setStorageError(false);
      tracker.consent(value === 'granted');
      setConsent(value);
    } catch {
      setStorageError(true);
      tracker.consent(false);
      setConsent('denied');
    }
  }
  function canPreview(){
    try {
      return !storageError && ['127.0.0.1','localhost'].includes(location.hostname)
        && metaAllowed(localStorage);
    } catch { return false; }
  }
  async function submit(e:FormEvent<HTMLFormElement>){
    e.preventDefault();
    if(state==='sending') return;
    const data=Object.fromEntries(new FormData(e.currentTarget));
    if(rehearsal){
      const payload:Record<string,unknown>=data;
      payload.allowStore=data.allowStore==='on';
      if(connected){payload.id=requestId.current ||= crypto.randomUUID();setLocked(true)}
      try {
        payload.analytics=!storageError && readChoice(localStorage)==='granted';
        if(connected&&payload.analytics){
          payload.source=platform;
          payload.click=true;
        }
        payload.qaSource=payload.analytics && JSON.parse(localStorage.getItem(preferenceKey)||'{}').first_touch?.utm_source==='qa';
      } catch { payload.analytics=false; payload.qaSource=false; }
    }
    const metaPreview=canPreview();
    const reportSuccess = tracker.submission();
    setState('sending');
    try{
      const response=await fetch('/api/demo',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...data,metaPreview}),signal:AbortSignal.timeout(connected?20000:10000)});
      const result=await response.json();
      if ((rehearsal && (result.stored!==true || result.synced!==true)) || !response.ok || result.accepted !== true || result.simulated !== true ||
          typeof result.id !== 'string' || !result.id) {
        setState('error');
        return;
      }
      reportSuccess(result.id);
      setState('done');
      if(metaPreview && canPreview() && result.preview?.mode==='offline'){
        if(result.manualTest===true) setManualId(result.id);
        // Local inspection only. No Pixel script, GTM push or network transport.
        const args=['trackSingle',result.preview.pixel,'Lead',{}, {eventID:result.id}];
        window.dispatchEvent(new CustomEvent('alderpath:pixel-preview',{detail:args}));
      }
    }catch{setState('error')}
  }
  return <><article id="demo" aria-live="polite">
    {state==='done'?<div className="grid gap-5"><div className="flex items-center gap-3"><CheckCircle2 size={32}/><h2>Test request accepted</h2></div><p className={connected?'!m-0':''}>{connected?'Synced to HubSpot · '+cfg.slug+'-'+requestId.current.slice(0,8)+' · '+(status||'Checking stage…'):rehearsal?'Synthetic lead stored and synced to HubSpot. Repeats use the same test ID.':'The server validated your details. This simulation didn’t store your request or schedule a call.'}</p>
      {connected&&<label className="!my-0">HubSpot search reference
        <input readOnly onClick={e=>e.currentTarget.select()} value={cfg.slug+'-'+requestId.current+'@example.com'}/>
      </label>}
      {connected&&<div className="drill">
        <label htmlFor="scenario">Simulate an error</label>
        <select id="scenario" disabled={running} value={fault}
          onChange={e=>{setFault(e.target.value);setFeedback('');setFailed(false)}}>
          {Object.entries(scenarios).map(([key,name])=><option value={key} key={key}>{name}</option>)}
        </select>
        <small>Posts a real alert and recovery to #ops-alerts. The error is simulated.</small>
        <button type="button" className="primary" disabled={running} onClick={simulate}>
          <FlaskConical size={18}/>{running?'Running simulation…':'Run simulation'}
        </button>
        {feedback&&<div role={failed?'alert':'status'}>{feedback}</div>}
      </div>}
      {manualId?<ManualTest id={manualId}/>:<button className={connected?'underline underline-offset-4':'primary'} disabled={running} onClick={()=>{setFeedback('');setFailed(false);requestId.current='';setLocked(false);setStatus('');tracker.resetForm();setState('idle')}}>Try another request</button>}</div>:
    <form onInput={tracker.input} onSubmit={submit} method="post" action="/api/demo">
      <h2>Request a demo</h2>
      <p>See how a laptop request becomes an approved purchase order in Alderpath.</p>
      {connected&&<div><label>Simulated ad platform
        <select aria-describedby="platform-hint" value={platform} disabled={locked} onChange={e=>setPlatform(e.target.value)}>
          {Object.entries(cfg.platforms).map(([id,p])=><option key={id} value={id}>{p.label}</option>)}
        </select></label>
        <small id="platform-hint" className="block mt-2 font-normal">Enable Google Analytics in Privacy preferences to save the source and simulated click.</small>
      </div>}
      {([['name','Full name','Alex Morgan'],['email','Work email','alex@example.com'],['company','Company','Example Co.']] as const).map(([name,label,hint])=>
        <label key={name}>{label}<input defaultValue={connected?({name:'Test Person',email:'test@example.invalid',company:'Example Co'} as Record<string,string>)[name]:undefined} readOnly={connected} name={name} type={name==='email'?'email':'text'} placeholder={hint} maxLength={120} required autoComplete="off" pattern={name==='email'?undefined:'.*\\S.*'}/></label>)}
      {rehearsal&&<label><input type="checkbox" name="allowStore" required style={{display:'inline',width:'auto'}}/> Store this test in Supabase and HubSpot.{!connected&&' Enter Test Person, test@example.invalid and Example Co only.'}</label>}
      {state==='error'&&<p role="alert">Request failed. Check your details and try again.</p>}
      <button className="primary" disabled={state==='sending'}>{state==='sending'?'Validating…':'Request a demo'}<ArrowRight size={19}/></button>
      <small className="flex justify-center items-center gap-2"><FlaskConical size={15}/>{rehearsal?'Live lab write with fictional details':'Simulation only. Use fictional details.'}</small>
    </form>}
  </article>
  <footer className="flex flex-wrap items-center justify-between gap-4">
    {storageError && <p role="status">Couldn’t save preferences. Tracking is off for this page.</p>}
    {consent==='' ? <>
      <fieldset>
        <legend className="font-bold">Privacy preferences · saved for up to 30 days</legend>
        <label><input type="checkbox" checked={analytics} onChange={e=>setAnalytics(e.target.checked)}/> Google Analytics · Measure page and form activity and store campaign details and click IDs locally.</label>
        <label><input type="checkbox" checked={meta} onChange={e=>setMeta(e.target.checked)}/> Meta advertising · Share demo requests with Meta to measure ad conversions. Live tests require a separate send button.</label>
      </fieldset>
      <div className="flex flex-wrap gap-3">
        <button onClick={()=>choose('denied')}>Decline all</button>
        <button onClick={()=>choose(analytics?'granted':'denied',meta)}>Save choices</button>
      </div>
    </> : <button onClick={()=>{
      try {
        setAnalytics(readChoice(localStorage)==='granted');
        setMeta(metaAllowed(localStorage));
      } catch { setAnalytics(false); setMeta(false); }
      setConsent('');
    }}>Privacy preferences</button>}
  </footer></>
}
