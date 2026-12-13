import {handle} from "./room.mjs";
const url=(Deno.env.get("SUPABASE_URL")??"")+"/rest/v1/peace_conference_rooms";
const key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")??"";
const dbHeaders={apikey:key,Authorization:"Bearer "+key,"Content-Type":"application/json"};
const cors={
 "Access-Control-Allow-Origin":"*",
 "Access-Control-Allow-Methods":"POST, OPTIONS",
 "Access-Control-Allow-Headers":"content-type, authorization, x-client-info, apikey",
 "Content-Type":"application/json; charset=utf-8",
 "Cache-Control":"no-store"
};
async function db(query,method="GET",row,prefer){
 const response=await fetch(url+query,{method,headers:{...dbHeaders,...(prefer?{Prefer:prefer}:{})},
   body:row===undefined?undefined:JSON.stringify(row),signal:AbortSignal.timeout(10000)});
 if(!response.ok){console.error("peace db",response.status,(await response.text()).slice(0,200));throw new Error("Сохранение недоступно.");}
 const result=await response.text();return result?JSON.parse(result):null;
}
const store={
 async load(id){const rows=await db("?id=eq."+encodeURIComponent(id)+"&select=*");return rows[0]??null;},
 async create(row){await db("?on_conflict=id","POST",row,"resolution=ignore-duplicates,return=minimal");},
 async save(row,revision){
   const {id,created_at,host,invite,...updates}=row;
   const result=await db("?id=eq."+encodeURIComponent(id)+"&revision=eq."+revision,"PATCH",updates,"return=representation");
   return result.length===1;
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
