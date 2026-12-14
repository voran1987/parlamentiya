/* Мирное соглашение. Single-page client; all game decisions are verified by the server. */
'use strict';
const API='https://logzbhhftwvqsrqvmnik.supabase.co/functions/v1/peace-conference';
const $=id=>document.getElementById(id);
const esc=value=>String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const qp=new URLSearchParams(location.search);
let room=qp.get('room')||'';
let mode=qp.get('role')||(room?'join':'landing');
let token=qp.get('token')||'';
let invite=qp.get('invite')||'';
let pick=qp.get('team');
let state=null, selectedTab='conference',busy=false,polling=false,deferred=false,toastTimer=null;
const keys=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),v=>v.toString(16).padStart(2,'0')).join('');
const randomId=()=>crypto.randomUUID();
const roleName=(s,i)=>s.delegates[i]?.short??'Делегация';
const team=()=>Number.isInteger(state?.role)&&state.role>=0&&state.role<6;
const host=()=>state?.role==='host';
const fmt=t=>t?new Date(t).toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'}):'—';
function urlFor(kind,secret,teamIndex){const p=new URLSearchParams({room,role:kind, ...(kind==='host'||kind==='team'?{token:secret}:{invite:secret})});if(teamIndex!==undefined)p.set('team',String(teamIndex));return location.origin+location.pathname+'?'+p.toString();}
function toast(text,error=false){const el=$('toast');el.textContent=text;el.classList.toggle('error',error);el.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>{el.hidden=true;},5800);}
async function request(payload){
 const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),12000);
 try{
  const response=await fetch(API,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({room,...payload}),signal:controller.signal});
  let result;try{result=await response.json();}catch{throw new Error('Сервер не вернул ответ.');}
  if(!response.ok)throw Object.assign(new Error(result.error||'Ошибка сервера.'),{http:response.status});
  return result;
 }catch(e){if(e.name==='AbortError')throw new Error('Нет ответа от сервера. Проверьте подключение.');throw e;}finally{clearTimeout(timeout);}
}
function busyEditor(){const a=document.activeElement;return a&&(/TEXTAREA|INPUT|SELECT/.test(a.tagName))&&a.closest('form');}
function updateAddress(newMode,newToken,newInvite,teamIndex){mode=newMode;token=newToken||'';invite=newInvite||'';const q=new URLSearchParams({room,role:mode});if(token)q.set('token',token);if(invite)q.set('invite',invite);if(teamIndex!==undefined)q.set('team',String(teamIndex));history.replaceState(null,'','?'+q.toString());}
function renderReceived(s,force=true){
 if(state&&s.revision<state.revision)return;
 $('network').textContent='Подключено';
 if(s.waiting){showWaiting(s.waiting);return;}
 const old=state?.revision;state=s;
 $('landing').hidden=true;$('lobby').hidden=true;$('game').hidden=false;$('invite').hidden=false;
 if(force||old!==s.revision&&!busyEditor()){render(s);deferred=false;}
 else if(old!==s.revision){deferred=true;updateBadges(s);}
}
async function mutate(action,extra={},success='Изменения сохранены.'){
 if(busy){toast('Предыдущее действие ещё выполняется. Повторите отправку.',true);return false;}busy=true;
 const editor=action==='propose'?$('proposalFormData'):action==='message'?$('messageForm'):null;
 const data=editor&&JSON.stringify(extra);
 const id=editor&&editor.lastData===data?editor.requestId:randomId();
 if(editor){
   editor.lastData=data;editor.requestId=id;
   saveEditor(editor);
   editor.querySelectorAll('input,textarea,select,button').forEach(el=>el.disabled=true);
   editor.querySelector('output').textContent='Отправляем…';
 }
 const payload={action,token,request:id,...extra};
 try{
  let res;
  for(let n=0;n<2;n++){
   try{res=await request(payload);break;}catch(e){if(n||e.http&&e.http!==503)throw e;}
  }
  if(editor){
    const records=action==='propose'?res.proposals:res.messages;
    if(!records?.some(item=>item.id===id))throw new Error('Сервер не подтвердил публикацию. Повторите отправку.');
    try{sessionStorage.removeItem(editor.dataset.key)}catch{}
    editor.parentElement.innerHTML='';
  }
  renderReceived(res,true);
  if(action==='propose'){
    selectedTab='agreement';displayTab();
    document.querySelector('[data-project="'+id+'"]')?.scrollIntoView({block:'center'});
  }
  toast(success);
  return true;
 }catch(e){
   if(editor)editor.querySelector('output').textContent='Отправка не подтверждена. '+e.message+' Текст сохранён в форме.';
   toast(e.message,true);return false;
 }finally{
   if(editor)editor.querySelectorAll('input,textarea,select,button').forEach(el=>el.disabled=false);
   busy=false;
 }
}
async function create(){
 if(busy)return;
 room=randomId();token=keys();
 try{const r=await request({action:'create',token});updateAddress('host',token,'');renderReceived(r,true);toast('Комната создана. Откройте QR-код подключения.');}
 catch(e){toast(e.message,true);}
}
function showWaiting(w){
 $('landing').hidden=true;$('game').hidden=true;$('lobby').hidden=false;
 $('lobby').innerHTML='<div class="eyebrow">Заявка на участие</div><h1>Ожидание ведущего</h1><p>Запрошена роль: <strong>'+esc(w?.name??'Делегация')+'</strong>. Ведущий увидит заявку и подтвердит подключение.</p><p class="muted section-gap">Страница проверяет статус автоматически. Закрывать её не нужно.</p><button id="retry">Проверить подключение</button>';
}
function showLobby(data){
 $('landing').hidden=true;$('game').hidden=true;$('lobby').hidden=false;
 const fixed=pick!==null&&Number.isInteger(Number(pick));
 const available=data.delegates.map((d,i)=>'<option value="'+i+'"'+(data.taken?.includes(i)?' disabled':'')+(fixed&&i===Number(pick)?' selected':'')+'>'+esc(d.name)+(data.taken?.includes(i)?' · занято':'')+'</option>').join('');
 $('lobby').innerHTML='<div class="eyebrow">Мирная конференция · подключение</div><h1>Выберите делегацию</h1><p class="muted">У каждой команды общая позиция. Преподаватель подтверждает первую заявку на участие.</p><form id="joinForm"><div class="field form-row"><label>Делегация</label><select name="team" required>'+available+'</select></div><div class="field form-row"><label>Имя участника или название команды</label><input name="name" maxlength="48" required placeholder="Например: команда 4"></div><button class="primary" type="submit">Отправить заявку</button></form>';
}
function chip(text,kind=''){return '<span class="tag '+kind+'">'+esc(text)+'</span>';}
function updateBadges(s){
 $('agreementCount').textContent=s.result.complete+'/5';
 const unread=s.messages.filter(m=>m.to===s.role&&!m.read).length,el=$('unread');
 el.hidden=!unread;el.textContent=String(unread);
}
function displayTab(){
 document.querySelectorAll('.tabs [data-tab]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.tab===selectedTab)));
 for(const t of ['conference','agreement','talks','outcome'])$('content-'+t).hidden=t!==selectedTab;
}
function stageTag(s){return s.stage===0?'Подготовка':s.phase==='finished'?'Завершено':'Этап '+s.stage+' из '+(s.stages.length-2);}
function clock(){
 if(!state||!state.openedAt){$('clock').textContent='—';return;}
 if(state.phase==='finished'){$('clock').textContent='Итог';return;}
 const duration=state.stages[state.stage].minutes*60000,remain=duration-(Date.now()-state.openedAt);
 const sec=Math.max(0,Math.ceil(remain/1000));
 $('clock').textContent=Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0');
}
function render(s){
 updateBadges(s);
 $('eyebrow').textContent=stageTag(s);
 $('gameTitle').textContent=s.stages[s.stage].name;
 $('gameSubtitle').textContent=s.stages[s.stage].brief;
 clock();
 renderTeacher(s);
 renderConference(s);
 renderAgreement(s);
 renderTalks(s);
 if(s.version!==2||s.stage===7)renderOutcome(s);
 if(s.version===2)renderOrsena(s);
 roundPanel(s);
 displayTab();
}
function renderTeacher(s){
 const el=$('hostTop');el.hidden=!host();if(!host())return;
 const pending=(s.pending||[]).map(p=>'<div class="application"><p><b>'+esc(p.name)+'</b> · '+esc(roleName(s,p.role))+'</p><div class="action-row"><button data-approval="approve" data-member="'+esc(p.id)+'">Принять</button><button data-approval="reject" data-member="'+esc(p.id)+'">Отклонить</button></div></div>').join('');
 const nextLabel=s.version===2&&s.stage<7?'Далее · '+s.stages[s.stage+1].name:s.stage===0?'Начать переговоры':s.stage===4?'Завершить конференцию':s.phase==='finished'?'Игра завершена':'Открыть следующий этап';
 el.innerHTML='<section class="paper"><div class="host-actions"><div><strong>Кабинет ведущего</strong><p class="muted">Подключено: '+s.connections.reduce((a,b)=>a+b,0)+' устройств. Команд: '+s.connections.filter(Boolean).length+' из 6.</p></div><div class="inline"><button data-links>QR и ссылки</button><button data-public class="quiet">Общий экран</button>'+(s.version===2&&s.stage===5?'<button class="danger" data-reopen>Вернуться к голосованию · этап 4</button>':'')+'<button class="primary" data-next '+(s.phase==='finished'?'disabled':'')+'>'+esc(nextLabel)+'</button></div></div>'+(pending?'<div class="applications"><p class="muted">Заявки ожидают подтверждения</p>'+pending+'</div>':'')+'</section>';
}
function renderConference(s){
 $('story').innerHTML='<div class="eyebrow">Переговорная повестка</div><h2>'+esc(s.stages[s.stage].name)+'</h2><p class="brief-p">'+esc(s.stages[s.stage].brief)+'</p>'+(s.stage===3?'<p class="warning section-gap"><b>Информация не подтверждена.</b> Взрыв на дороге вызвал взаимные обвинения. Миссия безопасности не установила исполнителя. Проверьте факты прежде, чем принимать меры.</p>':'')+
 '<div class="ruleline"></div><p class="muted">Цель конференции: подписать пять статей, но не путать прекращение боёв с устранением причин конфликта. Подписи правительства, автономии и третьей общины необходимы по каждой статье.</p>';
 if(team()){
  const d=s.delegates[s.role];
  $('teamProfile').innerHTML='<div class="eyebrow">Ваша делегация</div><h2>'+esc(d.name)+'</h2><p class="brief-p">'+esc(d.public)+'</p><p class="profile-voice">«'+esc(d.voice)+'»</p><div class="profile-private"><strong>Конфиденциальная инструкция</strong><p>'+esc(d.private)+'</p><p class="section-gap"><strong>Ваш приоритет.</strong> '+esc(d.target)+'</p></div><p class="muted section-gap">Закрытые сведения видны только вашей команде и преподавателю.</p><button data-links class="quiet section-gap">Ссылка участников команды</button>';
 }else{
  $('teamProfile').innerHTML='<div class="eyebrow">Состав конференции</div><h2>Шесть делегаций</h2><p class="muted section-gap">Подпись нужна от первых трёх. Остальные предлагают меры, участвуют в переговорах и могут готовить проекты статей.</p>'+(host()?'<button class="quiet section-gap" data-secrets>Закрытые инструкции</button>':'');
 }
 $('state').innerHTML='<div class="state-lead"><div><div class="eyebrow">Состояние переговоров</div><h2>Согласовано '+s.result.complete+' из 5 статей</h2></div>'+chip(s.phase==='finished'?s.result.outcome:'Переговоры продолжаются')+'</div><div class="meter" role="progressbar" aria-valuenow="'+s.result.complete+'" aria-valuemax="5"><div class="meter-fill" style="width:'+(s.result.complete*20)+'%"></div></div><div class="grid-six">'+s.delegates.map((d,i)=>'<div class="delegation" style="--color:'+esc(d.color)+'"><h3>'+esc(d.short)+'</h3><p>'+esc(d.public)+'</p>'+(host()?'<div class="profile-status">'+(s.connections[i]?'Подключено: '+s.connections[i]:'Не подключена')+'</div>':'')+'</div>').join('')+'</div>';
 const el=$('crisis');el.hidden=s.stage!==3;el.innerHTML=s.stage===3?crisisForm(s):'';
}
function crisisForm(s){
 const already=s.crisis[s.role];
 let out='<div class="eyebrow">Кризисное решение</div><h2>Что делать после взрыва?</h2><p class="muted section-gap">Каждая делегация принимает одну позицию. Пока раунд не завершён, её можно изменить.</p>';
 if(!team())return out+'<p class="section-gap"><b>Получено позиций:</b> '+Object.keys(s.crisis).length+' из 6</p>';
 return out+'<form id="crisisForm" class="section-gap"><fieldset class="fieldset"><legend>Позиция вашей делегации</legend>'+s.crisisOptions.map(o=>'<label class="radio-option"><input name="choice" type="radio" value="'+esc(o.id)+'" required '+(already===o.id?'checked':'')+'><b>'+esc(o.name)+'</b><br><span class="muted">'+esc(o.note)+'</span></label>').join('')+'</fieldset><button type="submit" class="primary">'+(already?'Изменить решение':'Передать решение')+'</button></form>';
}
function draftCard(s,p){
 const section=s.sections.find(x=>x.id===p.article),variant=section.options.find(x=>x.id===p.option);
 const stateText={voting:'Голосование',adopted:'Принято',superseded:'Заменено',withdrawn:'Отозвано'};
 const votes=[0,1,2].map(i=>'<span class="vote '+(p.votes[i]==='yes'?'yes':p.votes[i]==='no'?'no':'')+'">'+esc(s.delegates[i].short)+': '+(p.votes[i]==='yes'?'За':p.votes[i]==='no'?'Против':'Не голосовали')+'</span>').join('');
 const canVote=team()&&s.role<3&&p.status==='voting'&&[1,2,4].includes(s.stage);
 const canEdit=team()&&s.role===p.author&&p.status==='voting'&&[1,2,4].includes(s.stage);
 return '<div class="draft" data-project="'+esc(p.id)+'"><div>'+chip(stateText[p.status]||p.status,p.status==='adopted'?'':p.status==='voting'?'amber':'red')+'<span class="caption">Редакция '+p.revision+' · '+esc(roleName(s,p.author))+' · '+fmt(p.createdAt)+'</span></div><h4>'+esc(variant?.label??p.option)+'</h4><p class="body">'+esc(p.body)+'</p><p class="term-data"><b>Ответственный:</b> '+esc(p.responsible)+' · <b>Срок:</b> '+esc(s.deadlines.find(x=>x.id===p.deadline)?.label??p.deadline)+'</p><div class="votes">'+votes+'</div>'+(canVote||canEdit?'<div class="action-row">'+(canVote?'<button data-vote="yes" data-id="'+esc(p.id)+'" class="primary">Подписать</button><button data-vote="no" data-id="'+esc(p.id)+'">Возразить</button>':'')+(canEdit?'<button data-edit="'+esc(p.id)+'">Изменить проект</button><button data-withdraw="'+esc(p.id)+'" class="danger">Отозвать</button>':'')+'</div>':'')+'</div>';
}
function saveEditor(form){
 try{sessionStorage.setItem(form.dataset.key,JSON.stringify({values:Object.fromEntries(new FormData(form)),lastData:form.lastData,requestId:form.requestId}))}catch{}
}
function mountEditor(container,s,html){
 const target=$(container);
 const key=['peaceDraft',room,s.role,container,container==='compose'?'chat':s.stage].join(':');
 const current=target.querySelector('form');
 if(current?.dataset.key===key){
   if(container==='compose'&&!busy)current.querySelector('button').disabled=!s.stage||s.phase==='finished';
   return;
 }
 target.innerHTML=html();
 const form=target.querySelector('form');
 form.dataset.key=key;
 form.insertAdjacentHTML('beforeend','<output role="status" style="display:block;margin-top:8px;font-weight:600"></output>');
 const status=form.querySelector('output');
 let saved;
 try{saved=JSON.parse(sessionStorage.getItem(key))}catch{}
 if(saved?.values){
   const {values,lastData,requestId}=saved;
   if(requestId&&(container==='compose'?s.messages:s.proposals).some(p=>p.id===requestId)){
     try{sessionStorage.removeItem(key)}catch{}
     status.textContent='Сервер подтвердил отправку.';
   }else{
     for(const [name,value] of Object.entries(values)){
       const el=form.elements.namedItem(name);
       if(!el)continue;
       el.value=value;
       if(name==='article')el.dispatchEvent(new Event('change',{bubbles:true}));
     }
     form.lastData=lastData;form.requestId=requestId;
     status.textContent='Черновик восстановлен. Проверьте текст перед отправкой.';
   }
 }
 const remember=()=>{status.textContent='';saveEditor(form)};
 form.addEventListener('input',remember);
 form.addEventListener('change',()=>queueMicrotask(remember));
}
function renderAgreement(s){
 const actionable=team()&&[1,2,4].includes(s.stage);
 if(actionable)mountEditor('proposalForm',s,()=>proposalForm(s));
 else $('proposalForm').innerHTML='<p class="muted">Сейчас проекты статей не принимаются. Следующий этап открывает преподаватель.</p>';
 $('articles').innerHTML=s.sections.map(sec=>{
  const items=s.proposals.filter(p=>p.article===sec.id),adopted=items.find(p=>p.status==='adopted');
  const status=adopted?'<span class="article-status adopted">✓ Согласовано</span>':items.some(p=>p.status==='voting')?'<span class="article-status pending">Голосование</span>':'<span class="article-status">Не согласовано</span>';
  return '<section class="article"><div class="article-head"><div><span class="eyebrow">Статья '+(s.sections.indexOf(sec)+1)+'</span><h3>'+esc(sec.name)+'</h3></div>'+status+'</div><div class="article-body"><p>'+esc(sec.desc)+'</p>'+(items.length?items.slice().reverse().map(p=>draftCard(s,p)).join(''):'<p class="muted section-gap">Предложений пока нет.</p>')+'</div></section>';
 }).join('');
}
function formFields(s,proposal){
 const val=(k)=>esc(proposal?.[k]||'');
 const permitted=s.sections.filter(sec=>s.stage===4||sec.opens===s.stage);
 const sel=proposal?proposal.article:(permitted[0]?.id||s.sections[0].id);
 const section=s.sections.find(sec=>sec.id===sel)||s.sections[0];
 return '<div class="form-grid"><div class="field"><label>Статья</label>'+(proposal?'<input value="'+esc(section.name)+'" disabled>':'<select name="article" id="sectionSelect" required>'+permitted.map(sec=>'<option value="'+esc(sec.id)+'">'+esc(sec.name)+'</option>').join('')+'</select>')+'</div><div class="field"><label>Модель решения</label><select name="option" id="optionSelect" required>'+section.options.map(o=>'<option value="'+esc(o.id)+'" '+(proposal?.option===o.id?'selected':'')+'>'+esc(o.label)+'</option>').join('')+'</select></div></div><div class="field form-row"><label>Формулировка статьи, минимум 60 знаков</label><textarea name="body" minlength="60" maxlength="650" required placeholder="Стороны обязуются... Кто, как и с какими гарантиями выполнит решение?">'+val('body')+'</textarea></div><div class="form-grid"><div class="field"><label>Ответственный за исполнение</label><input name="responsible" required minlength="3" maxlength="100" value="'+val('responsible')+'" placeholder="Совместная комиссия, миссия..."></div><div class="field"><label>Срок исполнения</label><select name="deadline" required>'+s.deadlines.map(d=>'<option value="'+esc(d.id)+'" '+(proposal?.deadline===d.id?'selected':'')+'>'+esc(d.label)+'</option>').join('')+'</select></div></div>';
}
function proposalForm(s){return '<section class="paper"><div class="eyebrow">Предложение делегации</div><h2>Внести проект статьи</h2><p class="muted section-gap">Любая делегация может внести текст, но утвердить его должны правительство, автономия и третья община. Уточните и процедуру, и сроки.</p><form id="proposalFormData" class="section-gap">'+formFields(s,null)+'<p class="hint">Исполнение не оценивается по свободному тексту автоматически. В конце обсуждения преподаватель проверяет реалистичность условий.</p><button type="submit" class="primary section-gap">Передать проект на голосование</button></form></section>';}
function renderTalks(s){
 if(team()){
  mountEditor('compose',s,()=>'<section class="paper"><div class="eyebrow">Закрытая переписка</div><h2>Сообщение другой делегации</h2><form id="messageForm" class="section-gap"><div class="field"><label>Получатель</label><select name="to" required>'+s.delegates.map((d,i)=>i===s.role?'':'<option value="'+i+'">'+esc(d.short)+'</option>').join('')+'</select></div><div class="field form-row"><label>Позиция, предложение или уточнение</label><textarea name="text" minlength="5" maxlength="500" required placeholder="Наша делегация готова поддержать проект при условии..."></textarea></div><button type="submit" class="primary" '+((s.stage===0||s.phase==="finished")?'disabled':'')+'>Отправить сообщение</button></form></section>');
 }else $('compose').innerHTML='<p class="muted">Переписка делегаций. Общий экран не получает закрытые сообщения.</p>';
 $('messages').innerHTML=s.messages.length?[...s.messages].reverse().map(m=>'<div class="message '+(m.to===s.role&&!m.read?'unread':'')+'"><div class="message-head">'+esc(roleName(s,m.from))+' → '+esc(roleName(s,m.to))+' <small>Этап '+m.stage+' · '+fmt(m.at)+'</small></div><p>'+esc(m.text)+'</p>'+(m.to===s.role&&!m.read?'<div class="action-row"><button data-read="'+esc(m.id)+'">Отметить прочитанным</button></div>':'')+'</div>').join(''):'<p class="muted">Сообщений пока нет. Переговоры начинаются с первого обращения.</p>';
}
function renderOutcome(s){
 const x=s.result,isFinal=s.phase==='finished';
 $('results').innerHTML='<section class="paper"><div class="eyebrow">'+(isFinal?'Итог конференции':'Предварительный результат')+'</div><h2 class="outcome-title">'+esc(isFinal?x.outcome:'Соглашение формируется')+'</h2><div class="state-lead"><p>Согласовано '+x.complete+' из 5 статей</p><strong>Индекс устойчивости '+x.score+'/100</strong></div><div class="indicator-grid">'+[['Безопасность',x.security],['Общая власть',x.power],['Автономия',x.autonomy],['Права жителей',x.rights],['Исполнение',x.enforcement]].map(([label,v])=>'<div class="indicator"><strong>'+v+'</strong><span>'+esc(label)+'</span></div>').join('')+'</div><p class="muted">Условный индекс описывает сценарий игры. Свободный текст анализируют участники и преподаватель, не автоматический алгоритм.</p>'+(x.vulnerabilities.length?'<div class="warning section-gap"><strong>Нерешённые вопросы</strong><ul>'+x.vulnerabilities.map(v=>'<li>'+esc(v)+'</li>').join('')+'</ul></div>':'<p class="section-gap">Все пять основных вопросов отражены в согласованных статьях.</p>')+'<div class="ruleline"></div><h3>Позиции по кризису</h3><p class="muted section-gap">За независимую проверку: '+x.verifications+' из 6. Публичные обвинения: '+x.accusations+'.</p>'+(s.stage>=4?'<div class="results-grid section-gap">'+s.delegates.map((d,i)=>'<div class="result-line">'+esc(d.short)+' <strong>'+esc(s.crisisOptions.find(v=>v.id===s.crisis[i])?.name??'Не ответили')+'</strong></div>').join('')+'</div>':'<p class="muted section-gap">Ответы откроются после завершения кризисного раунда.</p>')+'</section><section class="paper"><h2>Обсуждение</h2><p class="brief-p">Кто получил политические гарантии, а кто отказался от части требований? Какие положения можно проверить? Что произойдёт при нарушении перемирия? Можно ли считать конфликт разрешённым, если насилие прекратилось?</p></section>';
}
function openModal(title,content){$('modalTitle').textContent=title;$('modalContent').innerHTML=content;if(!$('modal').open)$('modal').showModal();}
function inviteModal(){
 if(!state)return;
 const share=host()?urlFor('join',state.joinInvite):team()?urlFor('teamjoin',state.teamInvite,state.role):'';
 const board=host()?urlFor('board',state.joinInvite):'';
 const teacher=urlFor('host',token);
 openModal(host()?'Подключение делегаций':'Подключение участников команды','<p class="muted">'+(host()?'Покажите этот QR-код студентам. Первая заявка каждой делегации подтверждается преподавателем.':'Поделитесь ссылкой только с участниками своей делегации.')+'</p><div id="qr" class="qr"></div><p class="break">'+esc(share)+'</p><div class="action-row"><button data-copy="'+esc(share)+'">Копировать ссылку</button></div>'+(host()?'<div class="ruleline"></div><p class="muted"><strong>Секретная ссылка ведущего.</strong> Не показывайте её студентам.</p><div class="action-row"><button data-copy="'+esc(teacher)+'">Копировать ссылку ведущего</button><button data-copy="'+esc(board)+'">Копировать ссылку общего экрана</button></div>':''));
 if(window.QRCode){new QRCode($('qr'),{text:share,width:194,height:194,colorDark:'#1c3934',colorLight:'#ffffff'});}else $('qr').textContent='Скопируйте ссылку подключения.';
}
function secretModal(s){openModal('Конфиденциальные позиции',s.delegates.map(d=>'<div class="draft"><h3>'+esc(d.name)+'</h3><p class="body">'+esc(d.private)+'</p><p class="muted section-gap">Цель: '+esc(d.target)+'</p></div>').join(''));}
function editModal(p){
 const s=state;
 openModal('Поправка к статье · редакция '+p.revision,'<form id="reviseForm" data-id="'+esc(p.id)+'"><p class="muted">Новая редакция сбрасывает предыдущие подписи. Три политические делегации голосуют заново.</p>'+formFields(s,p)+'<button class="primary section-gap" type="submit">Отправить новую редакцию</button></form>');
}
async function autoTeamJoin(){
 try{
  const newToken=keys(),pTeam=Number(pick);
  const res=await request({action:'join',token:newToken,request:randomId(),invite,team:pTeam,name:''});
  updateAddress('team',newToken,'');
  renderReceived(res,true);toast('Вы подключились к команде.');
 }catch(e){toast(e.message,true);await beginJoin();}
}
async function beginJoin(){
 try{const info=await request({action:'lobby',invite,team:pick===null?null:Number(pick)});showLobby(info);$('network').textContent='Выбор делегации';}
 catch(e){$('landing').hidden=false;$('lobby').hidden=true;toast(e.message,true);}
}
async function initialize(){
 $('create').onclick=create;
 document.body.addEventListener('click',async e=>{
  const button=e.target.closest('button');
  if(!button)return;
  if(button.dataset.act){
    const action=button.dataset.act;
    const text=action==='publish'&&state.role===3?prompt('Сформулируйте единый компромисс (10–400 знаков)'):'';
    if(text===null||action==='sign'&&!confirm('Подписать пакет от имени делегации? Отозвать подпись нельзя.'))return;
    await mutate(action,{index:Number(button.dataset.i),site:Atlas.site(),text});return;
  }
  if(button.dataset.jump){goToAction(button.dataset.jump);return;}
  if(button.dataset.tab){selectedTab=button.dataset.tab;displayTab();return;}
  if(button.dataset.links!==undefined||button.id==='invite'){inviteModal();return;}
  if(button.dataset.secrets!==undefined){secretModal(state);return;}
  if(button.dataset.public!==undefined){window.open(urlFor('board',state.joinInvite),'_blank','noopener');return;}
  if(button.hasAttribute('data-reopen')){
   const fromTime=state.openedAt;
   if(confirm('Вернуться к этапу 4 «Пакет соглашений»? Все итоговые подписи будут сняты. Статьи, голоса по проектам, бюджет и решения по кризису сохранятся. Таймер начнётся заново.'))
     await mutate('reopenVoting',{fromTime},'Этап 4 открыт. Можно продолжить голосование.');
   return;
  }
  if(button.dataset.next!==undefined){if(confirm('Перейти к следующему этапу? Текущие решения будут сохранены.'))await mutate('next',{},'Следующий этап открыт.');return;}
  if(button.dataset.approval){await mutate(button.dataset.approval,{member:button.dataset.member},'Заявка обработана.');return;}
  if(button.dataset.vote){await mutate('vote',{id:button.dataset.id,vote:button.dataset.vote},button.dataset.vote==='yes'?'Голос учтён.':'Возражение записано.');return;}
  if(button.dataset.edit){const p=state.proposals.find(p=>p.id===button.dataset.edit);if(p)editModal(p);return;}
  if(button.dataset.withdraw){if(confirm('Отозвать эту редакцию статьи?'))await mutate('withdraw',{id:button.dataset.withdraw},'Проект отозван.');return;}
  if(button.dataset.read){await mutate('read',{ids:[button.dataset.read]},'Сообщение прочитано.');return;}
  if(button.dataset.copy){try{await navigator.clipboard.writeText(button.dataset.copy);toast('Ссылка скопирована.')}catch{toast('Не удалось скопировать ссылку. Выделите текст вручную.',true)}return;}
  if(button.id==='retry'){await poll(true);}
 });
 document.body.addEventListener('submit',async e=>{
  const f=e.target;if(!f.matches('#joinForm,#proposalFormData,#reviseForm,#messageForm,#crisisForm'))return;e.preventDefault();
  const d=new FormData(f);
  if(f.id==='joinForm'){
   const newToken=keys(),teamIndex=Number(d.get('team'));
   try{const res=await request({action:'join',token:newToken,invite,team:teamIndex,name:d.get('name'),request:randomId()});updateAddress('team',newToken,'');if(res.waiting)showWaiting(res.waiting);else renderReceived(res,true);toast('Заявка отправлена.');}
   catch(e){toast(e.message,true);}return;
  }
  if(f.id==='proposalFormData'){if(await mutate('propose',{article:d.get('article'),option:d.get('option'),body:d.get('body'),responsible:d.get('responsible'),deadline:d.get('deadline')},'Проект статьи отправлен на голосование.'))selectedTab='agreement';displayTab();return;}
  if(f.id==='reviseForm'){if(await mutate('revise',{id:f.dataset.id,option:d.get('option'),body:d.get('body'),responsible:d.get('responsible'),deadline:d.get('deadline')},'Поправка опубликована. Подписи сброшены.'))$('modal').close();return;}
  if(f.id==='messageForm'){await mutate('message',{to:Number(d.get('to')),text:d.get('text')},'Сообщение доставлено адресату.');return;}
  if(f.id==='crisisForm'){await mutate('crisis',{choice:d.get('choice')},'Решение по кризису сохранено.');return;}
 });
 document.body.addEventListener('change',e=>{
  if(e.target.id!=='sectionSelect')return;
  const section=state.sections.find(x=>x.id===e.target.value);
  const select=$('optionSelect');if(select&&section)select.innerHTML=section.options.map(o=>'<option value="'+esc(o.id)+'">'+esc(o.label)+'</option>').join('');
 });
 document.body.addEventListener('focusout',()=>{setTimeout(()=>{if(deferred&&!busyEditor()&&state){render(state);deferred=false;}},10)});
 setInterval(()=>{if(state)clock();},1000);
 setInterval(()=>poll(),4500);
 if(!room){$('network').textContent='Начать игру';return;}
 if(mode==='board'){await poll(true);return;}
 if(mode==='teamjoin'){await autoTeamJoin();return;}
 if(mode==='join'){await beginJoin();return;}
 if(token){await poll(true);return;}
 $('landing').hidden=false;toast('Отсутствует ключ доступа. Откройте ссылку из QR-кода.',true);
}
async function poll(force=false){
 if(!room||busy||polling||mode==='landing'||mode==='teamjoin')return;
 if(mode==='join'){return;}
 polling=true;
 try{
  const res=await request(mode==='board'?{action:'board',invite}:{action:'get',token});
  renderReceived(res,force);
 }catch(e){$('network').textContent='Нет связи';if(force)toast(e.message,true);}
 finally{polling=false;}
}
let lastRound=-1;
initialize();

function renderOrsena(s){
 const x=s.result,r=s.role,n=s.stage;
 if(lastRound!==n){
   if(n>=3)selectedTab=n===7?'outcome':'conference';
   lastRound=n;
 }
 if(!$('orsena'))$('content-conference').insertAdjacentHTML('afterbegin','<div id="orsena"></div>');
 const box=$('orsena');
 const action=(a,label,i=0,on=false)=>'<button data-act="'+a+'" data-i="'+i+'" class="'+(on?'chosen':'')+'">'+esc(label)+'</button>';
 const card=(title,body)=>'<section class="paper"><h2>'+esc(title)+'</h2>'+body+'</section>';
 const names=v=>s.delegates.filter((_,i)=>v[i]).map(d=>esc(d.short)).join(', ')||'пока никто';
 const spent=s.projects.reduce((a,p,i)=>a+(s.funds.includes(i)?p[1]:0),0);
 let html='';
 if(n>=5){
  const articles=s.proposals.filter(p=>p.status==='adopted').map(p=>'<h3>'+esc(s.sections.find(a=>a.id===p.article).name)+'</h3><p>'+esc(p.body)+'</p><small>'+esc(p.responsible)+' · '+esc(s.deadlines.find(d=>d.id===p.deadline)?.label)+'</small>').join('');
  html+=card(x.signed?'Лиренское соглашение подписано':n===5?'Лиренское соглашение · '+x.complete+' из 5 статей':'Пакет не вступил в силу',
   '<p>Подписали — '+names(s.signatures)+'</p>'+(n===5?articles||'Согласованных статей нет.':'')+
   (n===5&&team()&&r<3&&!s.signatures[r]&&x.complete?action('sign','Подписать весь пакет'):''));
 }
 (x.protocols||[]).forEach((p,i)=>{
  html+=card(p.problem,'<p>'+esc(p.solution)+'</p><p>Нужны три политические стороны и '+esc(s.delegates[p.lead].short)+'.</p><p>За — '+names(p.votes)+'</p><strong>'+(p.passed?'Протокол согласован':'Недостаточно голосов')+'</strong> '+(team()&&n===6&&(r<3||r===p.lead)?action('protocol',p.votes[r]?'Отозвать поддержку':'Поддержать протокол',i,p.votes[r]):''));
 });
 if(s.package||r===3&&n>0&&n<5)html+=card('Предложение посредников',s.package?esc(s.package):action('publish','Внести компромисс один раз'));
 if(s.report||r===4&&n===3)html+=card('Заключение миссии',s.report?'Данных для установления ответственности недостаточно. Требуется независимая проверка.':action('publish','Опубликовать заключение о нехватке данных'));
 const editable=r===5&&n>0&&n<5;
 const title=i=>s.projects[i].join(' · ')+(Atlas.town(s.sites?.[i])?' · '+Atlas.town(s.sites[i]):'');
 const fund=card('Фонд восстановления · '+spent+' из 100',editable?
   (s.sites?'<p>Новые проекты получит муниципалитет <b id="fundTown"></b>. Выберите его на карте. Чтобы перенести проект, снимите его и назначьте заново.</p>':'')+
   s.projects.map((p,i)=>action('fund',(s.funds.includes(i)?'Снять · ':'')+title(i),i,s.funds.includes(i))).join(''):
   s.funds.map(title).join(', ')||'Финансирование пока не выделено.');
 box.innerHTML=editable?fund+html:html+fund;
 if(n<7){
  $('results').innerHTML=card('Итоги откроются после проверки договора','Согласовано статей — '+x.complete+' из 5. Обсудите, как проверить исполнение каждой статьи.');
 }else{
  $('results').insertAdjacentHTML('afterbegin',card('Шесть месяцев спустя','<p>Работа институтов — '+x.institutions+'% · Доверие — '+x.trust+'% · Восстановление — '+x.recovery+'%</p><p>Общий индекс усредняет эти три оценки с безопасностью, правами жителей и исполнением. Отдельно проверяются подписи и протоколы.</p>')+
   card('Выполнение целей делегаций',x.goals.map((v,i)=>'<p>'+esc(s.delegates[i].name)+' — '+v+'%<br><small>'+['Подписи, общая власть, внешнее наблюдение, ограничение автономии','Широкая автономия, региональные полномочия, перемирие, подписи','Представительство, права жителей, суды, возвращение семей','Четыре статьи, подписи, компромисс, первый протокол','Перемирие, контроль, заключение, три голоса за проверку','Права жителей, жильё, дороги, возвращение семей'][i]+'</small></p>').join('')+'<p>Каждая выполненная из четырёх модельных целей даёт 25%. Чьи интересы удалось защитить ценой уступок других сторон?</p>')+
   card('Обсуждение',(!x.signed?'Какая уступка позволила бы собрать три подписи?':!s.funds.includes(3)?'Кто будет рассматривать имущественные споры без финансирования судов?':'Что произойдёт при прекращении внешнего надзора?')+' Сравните с Дейтонским соглашением 1995 года. Как связаны устройство власти (приложение 4) и право беженцев на возвращение (приложение 7)?'));
 }
 Atlas.mount(s);
}

function roundPanel(s){
 $('roundPanel')?.remove();
 if(!team()&&!host())return;
 const n=s.stage,r=s.role,modern=s.version===2,finished=s.phase==='finished';
 const active=s.proposals.filter(p=>p.status==='voting');
 const current=s.proposals.filter(p=>n===4||s.sections.some(a=>a.opens===n&&a.id===p.article));
 const negotiating=[1,2,4].includes(n);
 const jump=(id,label,primary=false)=>'<button data-jump="'+id+'" class="'+(primary?'primary':'')+'">'+label+'</button>';
 const add=html=>$('content-conference').insertAdjacentHTML('afterbegin','<section id="roundPanel" class="paper">'+html+'</section>');
 if(host()){
   const rows=s.delegates.map((d,i)=>{
     const projects=(negotiating?current:s.proposals).filter(p=>p.author===i&&p.status!=='withdrawn').length;
     const missing=active.filter(p=>!p.votes[i]).length;
     const voted=s.proposals.filter(p=>['voting','adopted'].includes(p.status)&&p.votes[i]);
     const yes=voted.filter(p=>p.votes[i]==='yes').length;
     let label=s.connections[i]?'На связи':'Нет связи',urgent=false;
     if(negotiating){
       if(i<3&&missing){label='Ждём голос · '+missing;urgent=true}
       else if(i<3&&active.length)label='Ответили на все';
       else if(i===5&&modern)label='Проектов фонда · '+s.funds.length;
       else if(i===3&&s.package)label='Компромисс внесён';
       else label=projects?'Внесли проект':i<3?'Нет открытых голосований':'Могут внести проект';
     }else if(n===3)label=(Object.hasOwn(s.crisis,i)?'Ответ получен':'Ждём ответ')+(i===4&&s.report?' · Заключение готово':'');
     else if(n===5&&modern)label=i>2?'Наблюдают':s.signatures[i]?'Подписали':s.result.complete?'Ждём подпись':'Нет статей';
     else if(n>=6&&modern)label='Поддержано протоколов · '+s.result.protocols.filter(p=>p.votes[i]).length;
     return '<tr><th scope="row">'+esc(d.short)+'</th><td>'+s.connections[i]+'</td><td>'+projects+'</td><td>'+(i<3?yes+' / '+(voted.length-yes):'—')+'</td><td class="'+(urgent?'attention':'')+'">'+label+'</td></tr>';
   }).join('');
   add('<h2>Активность делегаций</h2><div class="matrix"><table><thead><tr><th>Команда</th><th>Онлайн</th><th>Проекты</th><th>За / против</th><th>Сейчас</th></tr></thead><tbody>'+rows+'</tbody></table></div><p class="muted">Онлайн — устройства за последние 90 секунд. Проекты — '+(negotiating?'по статьям этого раунда':'за всю игру')+' без отозванных. Голоса — по открытым и принятым редакциям. Прочерк означает отсутствие права голоса.</p>'+jump('list','Открыть проекты'));
   return;
 }
 const buttons=[],steps=[];
 if(finished){
   steps.push('Сравните результаты своей делегации с последствиями для жителей.');
   buttons.push(jump('results','Открыть итоги',true));
 }else if(!n){
   steps.push('Прочитайте закрытую инструкцию. Обсудите, какие уступки допустимы и кто будет отвечать от команды.');
   buttons.push(jump('teamProfile','Мой мандат',true));
 }else if(negotiating){
   const tasks=[
    ['Определите, какие гарантии совместимы с полномочиями центра.','Предложите способ проверки соблюдения перемирия.','Обсудите гарантии для жителей смешанных районов.','Выясните, какие гарантии устроят все три стороны.','Предложите порядок независимой проверки нарушений.','Выберите районы, где помощь нужна в первую очередь.'],
    ['Согласуйте полномочия центра.','Уточните права регионов.','Добейтесь представительства в общих органах власти.','Свяжите уступки по двум статьям.','Проверьте, кто разрешает споры о полномочиях.','Оцените затраты на суды и выборы.'],
    ['Проверьте обязательства правительства.','Проверьте гарантии для регионов.','Уточните условия возвращения семей.','Сверьте пакет с требованиями сторон.','Согласуйте порядок контроля исполнения.','Завершите распределение средств до подписания.']
   ];
   steps.push(tasks[n===1?0:n===2?1:2][r]);
   steps.push('Обсудите проекты или внесите свою редакцию. Укажите модель, текст от 60 знаков, ответственного и срок.');
   const missing=active.filter(p=>!p.votes[r]).length;
   if(r<3){
    steps.push(!active.length?'Голосование откроется после публикации проекта.':(missing?'Ждут вашего голоса — '+missing+'. ':'Вы ответили на все открытые проекты. ')+'На карточке выберите «Подписать» или «Возразить». У команды один голос на проект.');
    if(active.length)buttons.push(jump('vote',missing?'Проголосовать · '+missing:'Проверить голоса',!!missing));
   }else steps.push('Ваша команда предлагает формулировки. Голосуют правительство, автономия и третья община.');
   buttons.push(jump('proposalForm','Внести предложение',r>=3||!missing),jump('list','Посмотреть проекты'));
   if(modern&&r===5)buttons.push(jump('geo','Распределить бюджет'));
   if(modern&&r===3&&!s.package)buttons.push(jump('publish','Предложить компромисс'));
 }else if(n===3){
   steps.push(s.crisis[r]?'Позиция команды сохранена. Обсудите её с другими делегациями.':'Согласуйте один ответ команды. Другие делегации увидят его после завершения раунда.');
   buttons.push(jump('crisis','Ответ на кризис',true));
   if(modern&&r===4&&!s.report)buttons.push(jump('publish','Заключение миссии'));
 }else if(n===5){
   steps.push(r>=3?'Проверьте согласованные условия и обсудите их со сторонами.':s.signatures[r]?'Ваша подпись сохранена.':s.result.complete?'Прочитайте весь текст перед подписанием. Отозвать подпись нельзя.':'Нет согласованных статей для подписания.');
   buttons.push(jump('package','Посмотреть пакет',true));
 }else if(n===6){
   steps.push('Разберите оба события. Для каждого протокола нужны три политические стороны и указанная в нём делегация.');
   buttons.push(jump('protocol','К протоколам',true));
 }
 if(n&&!finished)buttons.push(jump('compose','Начать переговоры'));
 add('<div class="eyebrow">'+esc(s.delegates[r].name)+'</div><h2>Ваши действия в этом раунде</h2><ol>'+steps.map(t=>'<li>'+t+'</li>').join('')+'</ol><div class="roundLinks">'+buttons.join('')+'</div>');
}
function goToAction(id){
 const agreement=['proposalForm','vote','list'].includes(id);
 selectedTab=agreement?'agreement':id==='compose'?'talks':id==='results'?'outcome':'conference';
 displayTab();
 let el=$(id);
 if(id==='list')el=document.querySelector('#articles .draft')?.closest('.article')||$('articles');
 if(id==='vote'){
  const votes=[...document.querySelectorAll('[data-vote="yes"]')];
  el=(votes.find(b=>state.proposals.some(p=>p.id===b.dataset.id&&!p.votes[state.role]))||votes[0])?.closest('.draft')||$('articles');
 }
 if(['publish','protocol'].includes(id))el=document.querySelector('[data-act="'+id+'"]')?.closest('section');
 if(id==='package')el=document.querySelector('#orsena > section:not(#geo)');
 if(!el)return;
 el.tabIndex=-1;
 el.focus({preventScroll:true});
 el.scrollIntoView({block:'start'});
}
