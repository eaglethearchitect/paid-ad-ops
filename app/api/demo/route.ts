export async function POST(request: Request) {
  const fail = (status:number) => Response.json({accepted:false},{status});
  if (!request.headers.get('content-type')?.startsWith('application/json')) return fail(415);
  if (Number(request.headers.get('content-length')) > 4096) return fail(413);
  const data = await request.json().catch(()=>null);
  if (!data || !['name','company','email'].every(key => typeof data[key] === 'string' &&
      data[key].trim().length > 0 && data[key].length <= 120) ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) return fail(400);
  // Validation only. Never record this response as a delivered lead.
  return Response.json({accepted:true, simulated:true, id:crypto.randomUUID()});
}
