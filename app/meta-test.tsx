'use client';
import {useState} from 'react';
import {metaAllowed} from './attribution';

export function ManualTest({id}:{id:string}){
  const [status,setStatus]=useState('');
  async function send(){
    if(status) return;
    try {
      if(!metaAllowed(localStorage) || location.href!=='http://127.0.0.1:3271/'){
        setStatus('Open the clean local URL and grant Meta consent first.');
        return;
      }
      setStatus('Sending one test…');
      const response=await fetch('/api/meta-test',{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({id,consent:true})});
      const receipt=await response.json();
      if(!receipt.received){
        setStatus('CAPI receipt unconfirmed. Pixel skipped. Check Test Events before retrying.'+
          (receipt.code?' Meta error '+receipt.code:''));
        return;
      }
      setStatus('CAPI received one event. Pixel unconfirmed.');
      if(!metaAllowed(localStorage)) return;
      const w=window as any;
      if(w.fbq) return;
      const fbq=Object.assign(function(...args:unknown[]){
        if(fbq.callMethod) fbq.callMethod.apply(fbq,args);
        else fbq.queue.push(args);
      },{queue:[] as unknown[][],loaded:true,version:'2.0',callMethod:null as Function|null});
      w.fbq=w._fbq=fbq;
      const script=document.createElement('script');
      script.src='https://connect.facebook.net/en_US/fbevents.js';
      script.referrerPolicy='no-referrer';
      script.onload=()=>{
        if(!metaAllowed(localStorage)) return;
        fbq('set','autoConfig',false,receipt.pixel);
        fbq('init',receipt.pixel);
        fbq('trackSingle',receipt.pixel,'Lead',{}, {eventID:id});
        setStatus('CAPI received one event. Pixel requested. Check both in Test Events.');
      };
      document.head.appendChild(script);
    } catch { setStatus('Delivery unconfirmed. Check Test Events before retrying.'); }
  }
  return <section className="grid gap-3">
    <p>Manual Meta test · {id}</p>
    <p>Send one synthetic Lead via CAPI and Pixel. Meta receives browser and network identifiers. Form fields stay local.</p>
    {status?<p role="status">{status}</p>:<button type="button" className="primary" onClick={send}>Send live Meta test</button>}
  </section>;
}
