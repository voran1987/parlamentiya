import { countries, rounds, terms, borders, choicesFor } from './scenario.mjs';
import { dossiers } from './dossiers.mjs';

export const fail = (message, status = 400) => Object.assign(new Error(message), {status});
export const index = value => Number.isInteger(value) && value >= 0 && value < countries.length;
const clamp = (n, low = 0, high = 100) => Math.min(high, Math.max(low, n));
const pair = (a,b) => [a,b].sort((x,y)=>x-y).join('-');
export const risk = s => clamp(Math.round(s.tension + (s.round >= 4 ? 8 : 0) +
  3*(s.results.at(-1)?.choices.filter(x=>x.action==='ready').length ?? 0)));
export function initial() {
  const trust = {};
  countries.forEach((_,a)=>countries.slice(a+1).forEach((_,n)=>{
    const b = a+n+1;
    trust[pair(a,b)] = a===2 && b===3 ? 31 : a===0 && b===1 ? 39 :
      a===3 && b===5 ? 63 : borders.some(([x,y])=>x===a&&y===b) ? 48 : 54;
  }));
  return {
    version:1, round:0, phase:'lobby', deadline:null,
    tension:27, trust, decisions:{}, messages:[], agreements:[], results:[],
    countries:countries.map(({stats:[security,economy,military]})=>({security,economy,military,points:0})),
    notes:[], scores:[], private:dossiers(), receipts:{},
  };
}
function entry(s, team, metric, delta, reason, now) {
  const before = s.countries[team][metric];
  const total = clamp(before+delta, metric==='points'?-999:0, metric==='points'?999:100);
  if (total===before) return;
  s.countries[team][metric]=total;
  s.notes.push({round:s.round, team, metric, change:total-before, total, reason, at:now});
}
const goals = (s,i) => {
  const country=countries[i], own=s.countries[i], secret=s.private.goals[i];
  const value = {
    economy:own.economy, security:own.security, military:own.military, tension:s.tension, trust:s.trust[pair(i,country.focus)],
    agreement:s.agreements.filter(a=>a.members.includes(i)&&a.status==='fulfilled').length,
  }[secret.kind];
  return {open:own[country.metric]>=country.target, confidential:secret.kind==='tension'?value<=secret.target:value>=secret.target};
};
function score(s,i,now) {
  const own=s.countries[i], achieved=goals(s,i);
  const average = countries.reduce((sum,_,j)=>sum+(i===j?0:s.trust[pair(i,j)]),0)/5;
  const components = [
    ['Безопасность (30%)',Math.round(.3*own.security)], ['Экономика (30%)',Math.round(.3*own.economy)],
    ['Среднее доверие (20%)',Math.round(.2*average)], ['Стабильность региона (20%)',Math.round(.2*(100-risk(s)))],
    ['Открытая цель',achieved.open?6:0], ['Конфиденциальная цель',achieved.confidential?8:0],
  ];
  for (const [label, amount] of components) entry(s,i,'points',amount,label,now);
  return achieved;
}
function resolveRound(s, now) {
  const before = structuredClone(s.countries);
  const tensionBefore=s.tension;
  const trustBefore = {...s.trust};
  const fallback=s.round===3?'balance':'hold';
  const choices=countries.map((_,i)=>s.decisions[i]??{action:fallback,reason:'Решение не подано'});
  const effects=choices.map(({action},i)=>choicesFor(s.round,i)[action]);
  const category=i=>effects[i][5]??choices[i].action;
  let tensions=0;
  let cooperative=0;
  choices.forEach(({action},i)=>{
    const [label, security,economy,military,tension]=effects[i];
    entry(s,i,'security',security,label,now);
    entry(s,i,'economy',economy,label,now);
    entry(s,i,'military',military,label,now);
    if (s.round===2 && action==='probe' && [1,3].includes(i)) entry(s,i,'security',2,'Проверка локального источника',now);
    tensions+=tension;
    if (tension<0) cooperative++;
  });
  if(s.round===2 && s.private.events) {
    if(s.private.events.networkIntrusion && !['probe','disclose'].includes(category(1))) {
      entry(s,1,'economy',-3,'Неразрешённый сбой технологической сети',now);
    }
    if(s.private.events.stateFlight && !['probe','guard','disclose'].includes(category(3))) {
      entry(s,3,'security',-3,'Подтверждённый пролёт у стратегического узла',now);
    }
  }
  const threatening = i => effects[i][4]>=3;
  const calming = i => effects[i][4]<0;
  const trust = (a,b,delta)=>{const k=pair(a,b);s.trust[k]=clamp(s.trust[k]+delta);};
  for (const [a,b] of borders) {
    if (threatening(a)&&threatening(b)) { tensions+=2; trust(a,b,-6); }
    else if (calming(a)&&calming(b)) trust(a,b,4);
    else if (threatening(a)||threatening(b)) trust(a,b,-3);
  }
  countries.forEach(({focus},i)=>{
    if (threatening(focus)) entry(s,i,'security',threatening(i)?-2:-4,'Усиление ключевого соседа',now);
  });
  if (threatening(2)&&threatening(3)) {
    tensions+=4;
    for (const i of [2,3,5]) entry(s,i,'economy',-3,'Сбои транзита на плато Рейн',now);
  }
  if (s.round===4) {
    if (category(0)==='ready') tensions+=7;
    if (calming(0)&&cooperative>=3) tensions-=7;
    for (const a of s.agreements) {
      if (a.status!=='active') continue;
      const compliant=a.members.filter(i=>terms[a.term].actions.includes(category(i)));
      a.status=compliant.length===a.members.length?'fulfilled':'breached';
      a.breachedBy=a.members.filter(i=>!compliant.includes(i));
      const fulfilled=a.status==='fulfilled';
      tensions+=fulfilled?(a.term==='alliance'?1:-2):3;
      for (const i of a.members) {
        const breach=a.breachedBy.includes(i);
        entry(s,i,'security',fulfilled?2:breach?0:-2,terms[a.term].name,now);
        if (breach) entry(s,i,'points',-4,'Нарушение: '+terms[a.term].name,now);
        for (const j of a.members.filter(j=>j>i)) trust(i,j,fulfilled?5:-7);
      }
    }
  }
  const drift=[0,5,0,9][s.round-1];
  s.tension=clamp(s.tension + tensions + drift);
  s.results.push({round:s.round, choices:choices.map((choice,i)=>({...choice,category:category(i),tension:effects[i][4]})), before, after:null, tensionBefore, tension:s.tension,
    trustBefore, trust:{...s.trust}, risk:risk(s)});
  s.results.at(-1).risk=risk(s);
  for (const a of s.agreements) if (a.status==='pending' && a.round===s.round) a.status='expired';
  if(s.round===4) s.scores=countries.map((_,i)=>score(s,i,now));
  s.results.at(-1).after=structuredClone(s.countries);
  s.deadline=null;
  s.phase=s.round===4?'finished':'review';
}
const textField = (value,max,label,required=true) => {
  if(typeof value!=='string'||value.trim().length>max||(required&&!value.trim())) throw fail(label);
  return value.trim();
};
export function action(s, role, p, now = Date.now()) {
  const isHost=role==='host';
  if (['start','close','adjust'].includes(p.action) && !isHost) throw fail('Требуется доступ ведущего.',403);
  if (p.action==='start') {
    if (!['lobby','review'].includes(s.phase) || s.round>=4 || p.round!==s.round) throw fail('Раунд уже открыт или игра завершена.',409);
    s.round++;
    s.phase='open';
    s.deadline=now+rounds[s.round-1].minutes*60000;
    s.decisions={};
    return;
  }
  if (p.action==='close') {
    if(s.phase!=='open'||s.round!==p.round) throw fail('Этот раунд уже закрыт или ещё не открыт.',409);
    resolveRound(s,now);
    return;
  }
  if (p.action==='adjust') {
    if(!index(p.team)||!Number.isInteger(p.amount)||Math.abs(p.amount)>25||!p.amount) throw fail('Укажите делегацию и целое число от −25 до +25, кроме нуля.');
    entry(s,p.team,'points',p.amount,textField(p.reason,160,'Введите причину корректировки (до 160 знаков).'),now);
    return;
  }
  if (!index(role)) throw fail('Требуется доступ делегации.',403);
  if(p.action==='read') {
    if(!Array.isArray(p.ids)||p.ids.length>30) throw fail('Укажите сообщения для отметки.');
    for(const m of s.messages) if (m.to===role && p.ids.includes(m.id)) m.read=true;
    return;
  }
  if(s.phase!=='open'||s.round!==p.round) throw fail('Действие доступно только в текущем открытом раунде.',409);
  if(p.action==='decide') {
    if(s.decisions[role]) throw fail('Итоговое решение делегации уже принято.',409);
    if(!Object.hasOwn(choicesFor(s.round,role),p.choice)) throw fail('Выберите действие текущего раунда.');
    s.decisions[role]={action:p.choice,reason:textField(p.reason??'',240,'Обоснование должно быть короче 241 знака.',false)};
    return;
  }
  if(p.action==='message') {
    if(!index(p.to)||p.to===role) throw fail('Укажите другую делегацию.');
    if(s.messages.filter(m=>m.from===role&&m.round===s.round).length>=15) throw fail('Достигнут лимит: 15 сообщений за раунд.',429);
    if(!['note','request','intel'].includes(p.kind)) throw fail('Неизвестный тип сообщения.');
    const intel=s.private.intel[s.round]?.[role];
    if(p.kind==='intel'&&!intel) throw fail('В этом раунде у делегации нет разведсводки.');
    const body=p.kind==='intel'?intel.join(' · '):textField(p.body,500,'Введите сообщение от 1 до 500 знаков.');
    s.messages.push({id:p.request,round:s.round,from:role,to:p.to,kind:p.kind,body,at:now,read:false});
    return;
  }
  if(![1,3,4].includes(s.round)) throw fail('Проекты договоров доступны в раундах 1, 3 и 4.');
  if (p.action==='propose') {
    if(s.round===1&&p.term!=='confidence') throw fail('В первом раунде доступны только меры доверия.');
    if (!Object.hasOwn(terms,p.term) || !Array.isArray(p.members)||!p.members.every(index)) throw fail('Укажите тип договора и участников.');
    const members=[...new Set([role,...p.members])].sort((a,b)=>a-b);
    if(members.length<2) throw fail('В договоре должно быть минимум два участника.');
    if(s.agreements.filter(a=>a.from===role&&a.round===s.round).length>=5) throw fail('Достигнут лимит: 5 проектов за раунд.',429);
    if(s.agreements.some(a=>a.term===p.term&&a.members.join()===members.join()&&['pending','active'].includes(a.status))) throw fail('Такой проект или договор уже существует.',409);
    s.agreements.push({id:p.request,from:role,members,term:p.term,round:s.round,accepted:[role],status:'pending'});
    return;
  }
  if (p.action==='accept' || p.action==='decline') {
    const a=s.agreements.find(a=>a.id===p.id&&a.members.includes(role));
    if(!a||a.status!=='pending'||a.round!==s.round||a.accepted.includes(role)) throw fail('Этот проект больше не ожидает вашего решения.',409);
    if (p.action==='decline') { a.status='declined'; return; }
    a.accepted.push(role);
    if(a.accepted.length===a.members.length) {
      if(s.agreements.some(other=>other.id!==a.id&&other.status==='active'&&other.term===a.term&&other.members.some(i=>a.members.includes(i)))) {
        throw fail('У участника уже есть действующий договор этого типа.',409);
      }
      a.status='active';
    }
    return;
  }
  throw fail('Неизвестное действие.');
}

export function view(s, role) {
  const host=role==='host';
  const active=s.round>0 ? rounds[s.round-1] : null;
  const roundConfig=active?{...active,options:Object.fromEntries(Object.entries(choicesFor(s.round,role)).map(([k,[label,security,economy,military,tension,category]])=>[k,{label,security,economy,military,tension,category}]))}:null;
  return {
    round:s.round,phase:s.phase,deadline:s.deadline,risk:risk(s),tension:s.tension,trust:s.trust,role,
    countries:countries.map(({stats,metric,target,...country},i)=>({...country,...s.countries[i]})),
    rounds:rounds.map(({title,minutes})=>({title,minutes})), config:roundConfig,
    terms, borders, results:s.results.map(result=>({...result,choices:result.choices.map(({action,reason,tension},i)=>({action,tension,label:choicesFor(result.round,i)[action][0],...((host||i===role)?{reason}:{})}))})),
    notes:s.notes.filter(n=>host||n.team===role),
    decisions:host?Object.fromEntries(Object.entries(s.decisions).map(([i,d])=>[i,{...d,label:choicesFor(s.round,Number(i))[d.action][0]}])):index(role)?{[role]:s.decisions[role]??null}:{},
    submitted:Object.keys(s.decisions),
    messages:s.messages.filter(m=>host||m.from===role||m.to===role),
    agreements:s.agreements.filter(a=>host||a.members.includes(role)||['active','fulfilled','breached'].includes(a.status)),
    truth:host?(s.round>=4?s.private.truth:s.round>=2?s.private.truth.slice(0,3):[]):undefined,
    dossiers:host?countries.map((_,i)=>({goal:s.private.goals[i].label,intel:s.private.intel[s.round]?.[i]})):undefined,
    own:index(role)?{goal:s.private.goals[role].label,intel:s.private.intel[s.round]?.[role]}:undefined,
    outcomes:s.scores.map((g,i)=>({open:g.open,...((host||i===role)?{confidential:g.confidential}:{})})),
  };
}
