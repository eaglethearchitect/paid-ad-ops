import {createHash} from 'node:crypto';

// Offline only. Return a safe receipt, never credentials or matching data.
function prepareLead(request: Request, id: string) {
  const origin = request.headers.get('origin');
  if (!origin || !/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(origin) ||
      origin !== 'http://' + request.headers.get('host')) return;
  const code = process.env.META_TEST_EVENT_CODE;
  const pixel = process.env.META_PIXEL_ID;
  if (!/^TEST\d+$/.test(code ?? '') || !/^\d+$/.test(pixel ?? '')) return;
  const body = {
    test_event_code: code,
    data: [{
      event_name: 'Lead', event_id: id, event_time: Math.floor(Date.now()/1000),
      action_source: 'website', event_source_url: origin + '/',
      user_data: {
        em: [createHash('sha256').update('test@example.invalid').digest('hex')],
        client_user_agent: request.headers.get('user-agent')
      }
    }]
  };
  return {pixel,body};
}

export function previewLead(request:Request,id:string){
  const prepared=prepareLead(request,id);
  if(!prepared) return;
  const {pixel,body}=prepared;
  const {event_name, event_id, action_source} = body.data[0];
  return {mode:'offline', pixel, event_name, event_id, action_source};
}

export function liveEnabled(request:Request){
  return process.env.NODE_ENV==='development' && process.env.ALDERPATH_META_TEST==='manual'
    && request.headers.get('origin')==='http://127.0.0.1:3271'
    && request.headers.get('host')==='127.0.0.1:3271';
}

export async function sendTest(request:Request, id:string, transport=fetch){
  if(!liveEnabled(request) || !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(id)) return;
  const prepared=prepareLead(request,id);
  const token=process.env.META_CAPI_ACCESS_TOKEN?.trim();
  if(!prepared || !token) return;
  try {
    const response=await transport('https://graph.facebook.com/v25.0/'+prepared.pixel+'/events',{
      method:'POST',redirect:'error',signal:AbortSignal.timeout(8000),
      headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
      body:JSON.stringify(prepared.body)
    });
    const result=await response.json();
    if(response.ok && result.events_received===1) return {received:true,pixel:prepared.pixel};
    return {received:false,status:response.status,code:Number(result.error?.code)||undefined};
  } catch { return {received:false}; }
}
