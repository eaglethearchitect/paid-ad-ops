import cfg from '../../../config/alderpath.json';
import {connected} from './connected';
import {checkHandoff,rehearse,rehearsalId} from './handoff';
import {previewLead,liveEnabled} from './meta';
export const maxDuration=90;
export async function POST(request: Request) {
  const fail = (status:number) => Response.json({accepted:false},{status});
  if (!request.headers.get('content-type')?.startsWith('application/json')) return fail(415);
  if (Number(request.headers.get('content-length')) > 4096) return fail(413);
  const data = await request.json().catch(()=>null);
  if((process.env.ALDERPATH_INTAKE==='connected'||(request.headers.get('host')===cfg.publicHost&&request.headers.get('cookie')?.includes('__Host-alderpath=')))&&data)return connected(request,data);
  if(data?.drill!==undefined)return fail(403);
  if (!data || !['name','company','email'].every(key => typeof data[key] === 'string' &&
      data[key].trim().length > 0 && data[key].length <= 120) ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) return fail(400);
  if(process.env.NODE_ENV==='development' && process.env.ALDERPATH_INTAKE==='fixture'){
    if(!await rehearse(request,data)) return fail(502);
    return Response.json({accepted:true,simulated:true,id:rehearsalId,stored:true,synced:true});
  }
  // Validation only. Never record this response as a delivered lead.
  const id = crypto.randomUUID();
  if(!await checkHandoff(request,id)) return fail(502);
  const preview = data.metaPreview === true ? previewLead(request,id) : undefined;
  return Response.json({accepted:true, simulated:true, id, preview, manualTest:!!preview && liveEnabled(request)});
}
