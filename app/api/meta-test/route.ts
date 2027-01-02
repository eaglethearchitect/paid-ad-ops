import {liveEnabled,sendTest} from '../demo/meta';

export async function POST(request:Request){
  if(!liveEnabled(request) || request.headers.get('content-type')!=='application/json')
    return new Response(null,{status:403});
  const data=await request.json().catch(()=>null);
  if(data?.consent!==true || typeof data.id!=='string') return new Response(null,{status:400});
  const receipt=await sendTest(request,data.id);
  return Response.json(receipt ?? {received:false},{status:receipt?200:400});
}
