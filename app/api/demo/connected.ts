import cfg from '../../../config/alderpath.json' with {type:'json'};
import {names,runDrill} from '../../../scripts/drill-scenarios.mjs';
import {createHmac,timingSafeEqual} from 'node:crypto';

// Vercel may route successive requests to different instances. Only a confirmed
// intake earns a short-lived, same-site receipt for this host and submission.
function receipt(host:string,id:string,expires:string,key:string){
 return createHmac('sha256',key).update(JSON.stringify(['demo-v1',host,id,expires])).digest('base64url');
}
function hasReceipt(request:Request,host:string,id:string,key:string){
 const cookie=request.headers.get('cookie')?.split(/;\s*/).find(s=>s.startsWith('demo_'+id+'='));
 if(!cookie)return false;
 const [expires,signature]=cookie.slice(cookie.indexOf('=')+1).split('.');
 if(!/^\d{13}$/.test(expires)||Number(expires)<=Date.now()||!/^[-_a-zA-Z0-9]{43}$/.test(signature??''))return false;
 return timingSafeEqual(Buffer.from(signature),Buffer.from(receipt(host,id,expires,key)));
}
const running=new Set<string>();
const hits=new Map<string,number>();
export async function connected(request:Request,b:Record<string,unknown>,transport=fetch){
 const fail=(status=403)=>Response.json({accepted:false},{status});
 const host=request.headers.get('host');
 const hosted=host===cfg.publicHost;
 const key=hosted?request.headers.get('cookie')?.match(/(?:^|; *)__Host-alderpath=([-_A-Za-z0-9]{32})(?:;|$)/)?.[1]:process.env.ALDERPATH_WEBHOOK_TEST_KEY;
 const local=process.env.NODE_ENV==='development'&&host==='127.0.0.1:3276';
 const preview=process.env.VERCEL==='1'&&process.env.VERCEL_ENV==='preview'&&!!host&&
  [process.env.VERCEL_URL,process.env.VERCEL_BRANCH_URL].includes(host);
 if((!hosted&&((!local&&!preview)||process.env.ALDERPATH_INTAKE!=='connected'))||
 request.headers.get('origin')!==(hosted||preview?'https://':'http://')+host||
 !key||key.length<32||key===process.env.N8N_API_KEY||(!hosted&&!process.env.N8N_BASE_URL))return fail();
 const base=new URL(hosted?'https://n8n-0qc3.onrender.com':process.env.N8N_BASE_URL);
 if(base.protocol!=='https:'||base.username||base.password)return fail();
 const id=b.id;
 if(typeof id!=='string'||!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(id))return fail(400);
 async function call(action:string,data:Record<string,unknown>){
   const res=await transport(new URL('/webhook/'+cfg.slug+(hosted?'-operator-':'-connected-')+action,base),{
    method:'POST',redirect:'error',signal:AbortSignal.timeout(14000),
    headers:{'Content-Type':'application/json',...(hosted?{Authorization:'Basic '+Buffer.from('operator:'+key).toString('base64')}:{'X-Alderpath-Test':key})},
    body:JSON.stringify({id,simulated:true,...data})});
   if(!res.ok)throw Error('Workflow unavailable');
   return res.json();
 }
 try{
  if((b.drill!==undefined||b.check===true)&&!hasReceipt(request,host,id,key))return fail(409);
  if(b.drill!==undefined){
   if(typeof b.drill!=='string'||!names.includes(b.drill))return fail(400);
   if(running.has(id))return fail(429);
   running.add(id);
   try{
    return Response.json(await runDrill(id,b.drill,call));
   }finally{running.delete(id)}
  }
  if(b.check===true){
   const r=await call('status',{signal:b.signal==='duplicate'||typeof b.signal==='boolean'?b.signal:null});
   const rules=['mapping','missing_signal','duplicate','click'];
   if(r.id!==id||r.upload_allowed!==false||!r.observations||!['clear',...rules].includes(r.issue))return fail(502);
   const open=Array.isArray(b.open)?rules.filter(x=>(b.open as unknown[]).includes(x)):[];
   if(r.issue!=='clear'){
    await call('alert',{rule:r.issue,observations:r.observations});
    if(!open.includes(r.issue))open.push(r.issue);
   }else{
    for(const rule of [...open]){
     if(['missing_signal','duplicate'].includes(rule)&&r.signal!=='matched')continue;
     await call('alert',{rule,observations:r.observations});
     open.splice(open.indexOf(rule),1);
    }
   }
   return Response.json({id,open,stage:r.stage,decision:r.decision,issue:r.issue,signal:r.signal,upload_allowed:false});
  }
  if(b.allowStore!==true||b.name!=='Test Person'||b.email!=='test@example.invalid'||b.company!=='Example Co')return fail(400);
  for(const [k,time] of hits)if(Date.now()-time>3600000)hits.delete(k);
  if(!hits.has(id)&&hits.size>=cfg.maxNewPerHour)return fail(429);
  hits.set(id,Date.now());
  const analytics=b.analytics===true;
  const r=await call('intake',{allowStore:true,analytics,source:analytics&&typeof b.source==="string"&&Object.hasOwn(cfg.platforms,b.source)?b.source:null,click:analytics&&b.click===true});
  if(r.id!==id||r.stored!==true||r.synced!==true)return fail(502);
  const expires=String(Date.now()+3600000);
  const cookie='demo_'+id+'='+expires+'.'+receipt(host,id,expires,key)+'; HttpOnly; SameSite=Strict; Path=/api/demo; Max-Age=3600'+(hosted||preview?'; Secure':'');
  return Response.json({accepted:true,simulated:true,id,stored:true,synced:true},{headers:{'Set-Cookie':cookie,'Cache-Control':'no-store'}});
 }catch{return fail(502)}
}
