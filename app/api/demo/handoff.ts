// Local transport probe only. Never forward form fields or the n8n management key.
export async function checkHandoff(request:Request,id:string,transport=fetch) {
  const key=process.env.ALDERPATH_WEBHOOK_TEST_KEY;
  if(process.env.NODE_ENV!=='development'||!key) return true;
  const origin=request.headers.get('origin');
  if(!origin || !/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin) ||
    origin!=='http://'+request.headers.get('host') || key.length<32 || key===process.env.N8N_API_KEY) return false;
  try {
    const url=new URL('/webhook-test/alderpath-intake-check',process.env.N8N_BASE_URL);
    if(url.protocol!=='https:') return false;
    const response=await transport(url,{
      method:'POST',redirect:'error',signal:AbortSignal.timeout(6000),
      headers:{'Content-Type':'application/json','X-Alderpath-Test':key},
      body:JSON.stringify({id,simulated:true})
    });
    if(!response.ok) return false;
    const receipt=await response.json();
    return receipt?.id===id && receipt?.validated===true && receipt?.stored===false;
  } catch { return false; }
}

// The rehearsal has exactly one logical submission. Retrying reuses its ID.
export const rehearsalId='d114338f-6b8e-4339-a8b5-95ad0ee7d613';
export async function rehearse(request:Request,data:Record<string,unknown>,transport=fetch){
  const key=process.env.ALDERPATH_WEBHOOK_TEST_KEY;
  if(process.env.NODE_ENV!=='development'||process.env.ALDERPATH_INTAKE!=='fixture'||
    request.headers.get('host')!=='127.0.0.1:3273'||request.headers.get('origin')!=='http://127.0.0.1:3273'||
    !key||key.length<32||key===process.env.N8N_API_KEY||data.allowStore!==true||
    data.name!=='Test Person'||data.email!=='test@example.invalid'||data.company!=='Example Co')return false;
  try {
    const url=new URL('/webhook-test/alderpath-lead-lab',process.env.N8N_BASE_URL);
    if(url.protocol!=='https:')return false;
    const response=await transport(url,{method:'POST',redirect:'error',signal:AbortSignal.timeout(8500),
      headers:{'Content-Type':'application/json','X-Alderpath-Test':key},
      body:JSON.stringify({id:rehearsalId,allowStore:true,simulated:true,name:data.name,email:data.email,
        company:data.company,analytics:data.analytics===true,qaSource:data.analytics===true&&data.qaSource===true})});
    if(!response.ok)return false;
    const receipt=await response.json();
    return receipt?.id===rehearsalId&&receipt?.stored===true&&receipt?.synced===true;
  } catch { return false; }
}
