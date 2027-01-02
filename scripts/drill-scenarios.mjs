// Only observations cross the webhook. Shared MOD-05 evaluates them in n8n.
const scenarios={
 delay:{synced:false},mapping:{mapped:false},missing:{missing:true},
 duplicate:{duplicate:true},click:{click:false}
};
export const names=Object.keys(scenarios);
export function sample(scenario,inject){
 if(!names.includes(scenario))throw Error('Choose '+names.join(', '));
 return {scenario,observations:{synced:true,analytics:true,mature:true,expectSource:true,
  mapped:true,expectClick:true,click:true,missing:false,duplicate:false,...(inject?scenarios[scenario]:{})}};
}

// Keep the opening and recovery together on the server, even if the tab closes.
export async function runDrill(id,scenario,call,wait=ms=>new Promise(resolve=>setTimeout(resolve,ms))){
 const fault=sample(scenario,true);
 async function verify(){
  const r=await call('status',{signal:null});
  if(r.id!==id||!r.stage||r.issue!=='clear'||r.upload_allowed!==false)
   throw Error('Check the connected submission and CRM mapping.');
 }
 await verify();
 const opening=await call('alert',fault);
 if(!['OPEN','quiet'].includes(opening.action))throw Error('Check opening receipt.');
 await wait(5000);
 await verify();
 const recovery=await call('alert',sample(scenario,false));
 if(recovery.action!=='RECOVERED')throw Error('Check both Slack receipts before retrying.');
 return {opening:opening.action,recovery:recovery.action};
}
