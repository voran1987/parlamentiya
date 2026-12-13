import {handle} from "./room.mjs";
import postgres from "npm:postgres@3.4.7";
const sql = postgres(Deno.env.get("SUPABASE_DB_URL")!, {
  prepare: false, max: 1, idle_timeout: 15, connect_timeout: 8
});
const cors={
 "Access-Control-Allow-Origin":"*",
 "Access-Control-Allow-Methods":"POST, OPTIONS",
 "Access-Control-Allow-Headers":"content-type, authorization, x-client-info, apikey",
 "Content-Type":"application/json; charset=utf-8",
 "Cache-Control":"no-store"
};
const store = {
  async load(id) {
    const [row] = await sql`select * from public.peace_conference_rooms where id = ${id}`;
    return row ?? null;
  },
  async create(row) {
    await sql`insert into public.peace_conference_rooms (id, host, invite, teams, state)
      values (${row.id}, ${row.host}, ${row.invite}, ${sql.json(row.teams)}, ${sql.json(row.state)})
      on conflict (id) do nothing`;
  },
  async save(row, revision) {
    const result = await sql`update public.peace_conference_rooms
      set teams = ${sql.json(row.teams)}, state = ${sql.json(row.state)}, revision = ${row.revision}
      where id = ${row.id} and revision = ${revision} returning id`;
    return result.length === 1;
  }
};
Deno.serve(async req=>{
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers:cors});
 if(req.method!=="POST")return new Response(JSON.stringify({error:"Используйте POST."}),{status:405,headers:cors});
 try{
   const raw=await req.text();if(raw.length>16000)return new Response('{"error":"Слишком большой запрос."}',{status:413,headers:cors});
   let p;try{p=JSON.parse(raw)}catch{return new Response('{"error":"Некорректный JSON."}',{status:400,headers:cors})}
   const data=await handle(store,p);
   return new Response(JSON.stringify(data),{status:200,headers:cors});
 }catch(e){
   const error=e; if(!error.status)console.error("peace conference",String(error.message).slice(0,160));
   return new Response(JSON.stringify({error:error.status?error.message:"Сервер временно недоступен. Повторите действие."}),
    {status:error.status??503,headers:cors});
 }
});
