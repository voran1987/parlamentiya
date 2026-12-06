import { countries } from './scenario.mjs';
import { action, fail, index, initial, view } from './engine.mjs';

const uuid = value => typeof value==='string' && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(value);
const token = value => typeof value==='string' && /^[a-f0-9]{64}$/.test(value);
export const newToken = () => Array.from(crypto.getRandomValues(new Uint8Array(32)), b=>b.toString(16).padStart(2,'0')).join('');
const hash = async value => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))), b=>b.toString(16).padStart(2,'0')).join('');
const connections = (row,now) => countries.map((_,i)=>Object.values(row.teams.members).filter(m=>m.team===i && now-m.seen<=90000).length);
const roleFor = (row,key) => key===row.host?'host':row.teams.members[key]?.team;
function snapshot(row,role,now) {
  const state=view(row.state,role);
  return {...state, revision:row.revision,
    connections:role==='host'?connections(row,now):undefined,
    joinInvite:role==='host'?row.invite:undefined,
    teamInvite:index(role)?row.teams.invites[role]:undefined,
    pending:role==='host'?Object.entries(row.teams.pending).map(([id,{name,team}])=>({id,name,team})):undefined,
    taken:role==='host'?Object.values(row.teams.members).map(m=>m.team):undefined,
  };
}
export async function handle(store,p,now=Date.now()) {
  if(!p||!uuid(p.room)) throw fail('Некорректная ссылка комнаты.');
  if(p.action==='lobby'||p.action==='board') {
    const row=await store.load(p.room);
    if(!row||!token(p.invite)) throw fail('Ссылка подключения недействительна.',403);
    if(p.action==='board') {
      if(row.invite!==p.invite) throw fail('Ссылка результатов недействительна.',403);
      const state=view(row.state,'board');
      return {...state,revision:row.revision};
    }
    const teamLink=index(p.team)&&row.teams.invites[p.team]===p.invite;
    if(!teamLink&&row.invite!==p.invite) throw fail('Ссылка подключения недействительна.',403);
    return {countries:countries.map(({name,profile})=>({name,profile})),taken:Object.values(row.teams.members).map(m=>m.team)};
  }
  if(!token(p.token)) throw fail('Нужна ссылка или ключ доступа.',403);
  const key=await hash(p.token);
  if(p.action==='create') {
    const start={id:p.room,host:key,invite:newToken(),teams:{members:{},pending:{},invites:{}},revision:0,state:initial()};
    await store.create(start);
    const row=await store.load(p.room);
    if(!row||row.host!==key) throw fail('Эта комната уже существует.',409);
    return snapshot(row,'host',now);
  }
  for(let attempt=0;attempt<12;attempt++) {
    const row=await store.load(p.room);
    if(!row) throw fail('Комната не найдена.',404);
    let role=roleFor(row,key);
    const {state,teams}=row;
    if(p.action==='get') {
      if(role==='host') return snapshot(row,role,now);
      if(index(role)) {
        if(now-teams.members[key].seen<40000) return snapshot(row,role,now);
        teams.members[key].seen=now;
      } else if(teams.pending[key]) {
        return {waiting:teams.pending[key],revision:row.revision};
      } else {
        throw fail('Доступ к комнате не выдан.',403);
      }
    } else {
      if(!uuid(p.request)) throw fail('Некорректный идентификатор запроса.');
      const receipt=key+'/'+p.request;
      if(state.receipts[receipt]) {
        return role!==undefined?snapshot(row,role,now):{waiting:teams.pending[key],revision:row.revision};
      }
      if(p.action==='join') {
        if(role!==undefined) return snapshot(row,role,now);
        if(!index(p.team)||!token(p.invite)) throw fail('Выберите делегацию.');
        if(p.invite===teams.invites[p.team]) {
          if(Object.values(teams.members).filter(m=>m.team===p.team).length>=20) throw fail('Достигнут лимит устройств делегации.',429);
          role=p.team;
          teams.members[key]={team:role,seen:now};
        } else {
          if(p.invite!==row.invite) throw fail('Ссылка подключения недействительна.',403);
          if(Object.values(teams.members).some(m=>m.team===p.team)) throw fail('Делегация уже занята. Используйте её командную ссылку.',409);
          if(typeof p.name!=='string'||!p.name.trim()||p.name.trim().length>48) throw fail('Укажите имя до 48 знаков.');
          if(!teams.pending[key]&&Object.keys(teams.pending).length>=50) throw fail('Достигнут лимит заявок.',429);
          teams.pending[key]={team:p.team,name:p.name.trim()};
        }
      } else if(p.action==='approve'||p.action==='reject') {
        if(role!=='host') throw fail('Требуется доступ ведущего.',403);
        if(!token(p.id)||!Object.hasOwn(teams.pending,p.id)) throw fail('Заявка уже обработана.',409);
        const {team}=teams.pending[p.id];
        if(p.action==='approve') {
          if(Object.values(teams.members).some(m=>m.team===team)) throw fail('За этой страной уже закреплена делегация.',409);
          teams.members[p.id]={team,seen:now};
          teams.invites[team]=newToken();
        }
        delete teams.pending[p.id];
      } else {
        if(role===undefined) throw fail('Доступ к комнате не выдан.',403);
        action(state,role,p,now);
      }
      state.receipts[receipt]=true;
    }
    const previous=row.revision++;
    if(await store.save(row,previous)) return role!==undefined?snapshot(row,role,now):{waiting:teams.pending[key],revision:row.revision};
    await new Promise(resolve=>setTimeout(resolve,10+Math.random()*40));
  }
  throw fail('Комната сейчас обновляется. Повторите действие.',503);
}
