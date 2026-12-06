import { handle } from './room.mjs';
const url = Deno.env.get('SUPABASE_URL') + '/rest/v1/na_grani_voiny_rooms';
const service = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const dbHeaders = { apikey: service, Authorization: 'Bearer '+service, 'Content-Type': 'application/json' };
const headers = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'content-type', 'Cache-Control':'no-store', 'Content-Type':'application/json; charset=utf-8' };
async function database(query: string, method='GET', value?: unknown, prefer?: string) {
  const response = await fetch(url+query, {method, headers:{...dbHeaders,...(prefer?{Prefer:prefer}:{})},
    body:value===undefined?undefined:JSON.stringify(value),signal:AbortSignal.timeout(9000)});
  if(!response.ok) {
    console.error('na-grani-voiny DB status',response.status,await response.text().then(text=>text.slice(0,200)));
    throw new Error('Database operation failed');
  }
  const body=await response.text();
  return body?JSON.parse(body):null;
}
const store = {
  async load(id: string) { return (await database('?id=eq.'+id))[0]; },
  async create(row: Record<string,unknown>) {
    await database('?on_conflict=id','POST',row,'resolution=ignore-duplicates,return=minimal');
  },
  async save(row: Record<string,unknown>, previous: number) {
    const {id,created_at,host,invite,...updates}=row;
    const result=await database('?id=eq.'+id+'&revision=eq.'+previous,'PATCH',updates,'return=representation');
    return result.length===1;
  },
};
Deno.serve(async (req: Request) => {
  if (req.method==='OPTIONS') return new Response(null,{status:204,headers});
  if (req.method!=='POST') return new Response('{"error":"Используйте POST."}',{status:405,headers});
  try {
    const raw=await req.text();
    if(raw.length>12000) return new Response('{"error":"Запрос слишком большой."}',{status:413,headers});
    let payload;
    try { payload=JSON.parse(raw); } catch { return new Response('{"error":"Некорректный JSON."}',{status:400,headers}); }
    const data=await handle(store,payload);
    return new Response(JSON.stringify(data),{headers});
  } catch (problem) {
    const error=problem as Error & {status?:number};
    if(!error.status) console.error(error.message);
    return new Response(JSON.stringify({error:error.status?error.message:'Сервер временно недоступен. Повторите запрос.'}),
      {status:error.status??503,headers});
  }
});
