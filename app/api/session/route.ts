import cfg from '../../../config/alderpath.json';

export async function POST(request: Request) {
  const fail=()=>new Response('This browser could not connect to the demo.',{status:403});
  if(request.headers.get('host')!==cfg.publicHost||Number(request.headers.get('content-length'))>512||
     !request.headers.get('content-type')?.startsWith('application/x-www-form-urlencoded'))return fail();
  const pass=(await request.formData()).get('operator');
  if(typeof pass!=='string'||!/^[-_A-Za-z0-9]{32}$/.test(pass))return fail();
  const res=await fetch('https://n8n-0qc3.onrender.com/webhook/pmo-alderpath-operator-session',{
    method:'POST',redirect:'error',cache:'no-store',signal:AbortSignal.timeout(15000),
    headers:{Authorization:'Basic '+Buffer.from('operator:'+pass).toString('base64')}
  });
  if(!res.ok||(await res.json()).authorized!==true)return fail();
  return new Response(null,{status:303,headers:{
    'Cache-Control':'no-store',Location:'https://'+cfg.publicHost+'/#demo',
    'Set-Cookie':'__Host-alderpath='+pass+'; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=7776000'
  }});
}
