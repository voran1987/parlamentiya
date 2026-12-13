import {delegates,initial,visible,activity,fail,isTeam} from "./engine.mjs";
const uuid=x=>typeof x==="string"&&/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(x);
const keyFormat=x=>typeof x==="string"&&/^[a-f0-9]{64}$/i.test(x);
export const randomKey=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,"0")).join("");
const digest=async x=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(x))),c=>c.toString(16).padStart(2,"0")).join("");
const roleOf=(row,key)=>row.host===key?"host":row.teams.members[key]?.role;
function snapshot(row,role,now){
 return {...visible(row.state,role),revision:row.revision,
  connections:role==="host"?delegates.map((_,i)=>Object.values(row.teams.members).filter(m=>m.role===i&&now-m.seen<90000).length):undefined,
  pending:role==="host"?Object.entries(row.teams.pending).map(([id,v])=>({id,...v})):undefined,
  taken:role==="host"?Object.values(row.teams.members).map(m=>m.role):undefined,
  joinInvite:role==="host"?row.invite:undefined,
  teamInvite:isTeam(role)?row.teams.invites[role]:undefined,
 };
}
export async function handle(store,p,now=Date.now()){
 if(!p||!uuid(p.room))throw fail("Некорректная ссылка комнаты.");
 if(p.action==="lobby"||p.action==="board"){
   const row=await store.load(p.room);
   const teamLink=p.action==="lobby"&&isTeam(p.team)&&row?.teams.invites[p.team]===p.invite;
   if(!row||!keyFormat(p.invite)||!teamLink&&row.invite!==p.invite)throw fail("Неверная ссылка для подключения.",403);
   if(p.action==="board")return {...visible(row.state,"board"),revision:row.revision};
   return {delegates:delegates.map(d=>({name:d.name,public:d.public})),
     taken:[...new Set(Object.values(row.teams.members).map(m=>m.role))],
     phase:row.state.phase,stage:row.state.stage};
 }
 if(!keyFormat(p.token))throw fail("Для доступа требуется личная ссылка.",403);
 const key=await digest(p.token);
 if(p.action==="create"){
   const first={id:p.room,host:key,invite:randomKey(),teams:{members:{},pending:{},invites:{}},revision:0,state:initial()};
   await store.create(first);
   const row=await store.load(p.room);
   if(!row||row.host!==key)throw fail("Такая комната уже существует.",409);
   return snapshot(row,"host",now);
 }
 for(let attempt=0;attempt<10;attempt++){
   const row=await store.load(p.room);
   if(!row)throw fail("Комната не найдена. Проверьте ссылку.",404);
   const teams=row.teams;
   let role=roleOf(row,key);
   let dirty=false;
   if(p.action==="get"){
     if(role==="host")return snapshot(row,role,now);
     if(isTeam(role)){
       if(now-teams.members[key].seen<35000)return snapshot(row,role,now);
       teams.members[key].seen=now;dirty=true;
     }else if(teams.pending[key]){
       return {waiting:teams.pending[key],revision:row.revision};
     }else throw fail("Доступ к комнате не подтверждён.",403);
   }else{
     if(!uuid(p.request))throw fail("Неизвестный идентификатор запроса.");
     const receipt=key+"/"+p.request;
     if(row.state.receipts[receipt])return isTeam(role)||role==="host"?snapshot(row,role,now):
       {waiting:teams.pending[key]??null,revision:row.revision};
     if(p.action==="join"){
       if(isTeam(role)||role==="host")return snapshot(row,role,now);
       if(!isTeam(p.team)||!keyFormat(p.invite))throw fail("Выберите делегацию.");
       if(teams.invites[p.team]===p.invite) {
         if(Object.values(teams.members).filter(m=>m.role===p.team).length>=15)throw fail("Максимум 15 устройств делегации.",429);
         teams.members[key]={role:p.team,seen:now};role=p.team;
       }else{
         if(row.invite!==p.invite)throw fail("Неверная ссылка подключения.",403);
         if(Object.values(teams.members).some(m=>m.role===p.team))throw fail("Место делегации занято. Попросите командную ссылку.",409);
         if(Object.keys(teams.pending).length>=40)throw fail("Слишком много заявок.",429);
         if(typeof p.name!=="string"||!p.name.trim()||p.name.trim().length>48)throw fail("Введите имя участника (до 48 символов).");
         teams.pending[key]={role:p.team,name:p.name.trim()};
       }
     }else if(p.action==="approve"||p.action==="reject"){
       if(role!=="host")throw fail("Доступно только ведущему.",403);
       if(!keyFormat(p.member)||!teams.pending[p.member])throw fail("Заявка не найдена.",409);
       const {role:team}=teams.pending[p.member];
       if(p.action==="approve"){
         if(Object.values(teams.members).some(m=>m.role===team))throw fail("Делегация уже занята.",409);
         teams.members[p.member]={role:team,seen:now};
         teams.invites[team]=randomKey();
       }
       delete teams.pending[p.member];
     }else{
       if(!isTeam(role)&&role!=="host")throw fail("Нет доступа к действиям делегации.",403);
       activity(row.state,role,p,now);
     }
     row.state.receipts[receipt]=true;dirty=true;
   }
   if(!dirty)return snapshot(row,role,now);
   const previous=row.revision++;
   if(await store.save(row,previous))return isTeam(role)||role==="host"?snapshot(row,role,now):
      {waiting:teams.pending[key]??null,revision:row.revision};
   await new Promise(resolve=>setTimeout(resolve,12+Math.random()*65));
 }
 throw fail("Комната обновляется. Повторите действие.",503);
}
