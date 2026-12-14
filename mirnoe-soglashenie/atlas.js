const Atlas=(()=>{
// Population in thousands, housing loss, trust, and three community shares.
const towns=[
 ["Кряж",158,115,64,52,22,47,19,66,15],
 ["Север",316,90,178,143,24,44,12,79,9],
 ["Верховье",464,135,90,66,33,39,25,57,18],
 ["Озерск",115,231,102,83,17,60,65,21,14],
 ["Лирен",285,217,310,264,16,56,54,24,22],
 ["Долина",484,250,124,76,42,31,34,30,36],
 ["Терны",167,342,83,59,32,41,46,19,35],
 ["Порт",320,375,148,121,20,53,58,14,28],
 ["Речное",451,357,72,48,38,34,18,24,58]
];
const polygons=[
 "97,162 77,129 112,107 119,80 167,66 184,43 244,61 224,115 241,157 170,184",
 "244,61 280,28 315,39 364,19 396,51 389,98 409,143 337,161 285,145 241,157 224,115",
 "396,51 452,76 471,104 516,91 546,141 529,180 462,196 409,143 389,98",
 "97,162 170,184 184,229 210,271 163,292 74,286 36,247 56,203 41,178",
 "170,184 241,157 285,145 337,161 365,228 345,289 280,309 210,271 184,229",
 "337,161 409,143 462,196 529,180 587,215 570,270 531,289 508,320 430,299 345,289 365,228",
 "74,286 163,292 210,271 280,309 251,363 227,410 171,384 124,395 104,346 62,332",
 "280,309 345,289 389,337 401,397 352,431 310,417 278,439 227,410 251,363",
 "345,289 430,299 508,320 527,363 478,373 458,407 401,397 389,337"
];
// Give common borders the same bends from either direction.
function outline(str){
 const pts=str.split(' ').map(p=>p.split(',').map(Number));
 return pts.flatMap(([x,y],j)=>{
  const [a,b]=pts[(j+1)%pts.length],dx=a-x,dy=b-y;
  return Array.from({length:10},(_,k)=>{
   const u=x+dx*k/10,v=y+dy*k/10;
   const d=Math.sin(Math.PI*k/10)*(.08*Math.sin(u*.21+v*.17)+.05*Math.cos(v*.52))*(dx>0?1:-1);
   return (u+d*dy).toFixed(1)+','+(v-d*dx).toFixed(1);
  })
 }).join(' ');
}
const borders=polygons.map(outline);
const layers=['Политика','Общины','Переселение','Экономика','Стабильность'];
const colors=['#9dc8ac','#eab776','#c3b4df','#ed9484'];
const community=['Центральная община','Северная община (автономия)','Третья община'];
const brief=['Центр','Автономия','Третья'];
let group=-1;
let layer=1,region=5,round=-1;
const base={stage:0,proposals:[],funds:[],result:{}};
function model(s,i){
 const [name,x,y,pre,pop,lost,trust,...shares]=towns[i];
 const final=s.stage>=6,active=!final||s.result.signed;
 const opt=a=>active&&s.proposals.find(p=>p.status==='adopted'&&p.article===a)?.option;
 const auto=opt('autonomy'),peace=opt('ceasefire'),rights=opt('return');
 const sites=s.funds.filter(j=>s.sites?.[j]===i);
 const paid=j=>active&&sites.includes(j);
 const home=paid(0),aid=paid(1),court=paid(3),cash=paid(6);
 const gap=pre-pop, need=lost>=30;
 const housing=final&&rights&&need&&!home&&!(rights==='choice'&&cash);
 const trouble=final&&(!active||housing||!rights&&need);
 const shock=s.stage>=3&&i===5;
 const protocol=j=>s.result.protocols?.[j].passed;
 const back=final&&rights?Math.floor(gap*Math.min(.9,(home ? .35 : .04)+(aid ? .2 : 0)+(court ? .1 : 0)+(paid(2) ? .08 : 0)+(protocol(1) ? .1 : 0))):0;
 const damage=Math.max(0,lost-(final&&home?18:0));
 const confidence=Math.min(100,Math.max(0,trust+(peace?6:0)+(s.report?4:0)-(shock?12:0)+(final?(paid(5)?9:0)+(paid(4)?4:0)+(court?6:0)+(protocol(0)?6:0)+(protocol(1)?5:0)-(trouble?14:0):0)));
 const zone=auto==='local'?0:i<3?1:[5,8].includes(i)?2:0;
 const status=auto==='local'?'Местное самоуправление':auto==='shared'?'Разделённые полномочия':zone===1?(auto==='broad'?'Широкая автономия':'Северная администрация'):zone===2?'Смешанное управление':'Центральная администрация';
 const displaced=gap-back,amount=sites.reduce((v,j)=>v+s.projects[j][1],0);
 const index=[auto==='shared'?2:zone,shares.indexOf(Math.max(...shares)),displaced/pre>.3?3:displaced/pre>.2?1:0,amount>=30?0:amount?1:2,trouble||confidence<35?3:confidence<55?1:0][layer];
 const incident=shock&&s.stage===3;
 return {name,x,y,pre,pop:pop+back,damage,confidence,shares,status,sites,amount,displaced,back,peace,color:layer===1&&group>=0?['#227a57','#ba621e','#8054ad'][group]:colors[index],incident,trouble,
  alert:incident?'Инцидент на дороге. Ответственность не установлена.':!active?'Договор не вступил в силу. Программы заморожены.':housing?'Жилищный кризис. Семьи возвращаются без достаточной поддержки.':trouble?'Нет гарантий для перемещённых семей.':final&&i===5?s.result.protocols?.[1].problem:''};
}

function draw(s,preview=false){
 const rows=towns.map((_,i)=>model(s,i)),peace=rows[0].peace;
 const marks=rows.map(({name,x,y,incident,trouble,sites,amount,confidence,displaced,shares},i)=>{
  const lead=shares.indexOf(Math.max(...shares));
  const stat=['',group<0?brief[lead]+' '+shares[lead]+'%':shares[group]+'%',displaced+' тыс.',amount+' ед.',confidence+'%'][layer];
  return `<g transform="translate(${x} ${y})"><circle r="${i===4?8:5}" fill="#173836" stroke="#fff9df" stroke-width="2"/>
   <text y="23">${name}</text><text y="41" font-size="15">${stat}</text>
   ${incident||trouble?'<circle cx="19" cy="-13" r="13" fill="#a02b26"/><text x="19" y="-7" style="fill:white;stroke:none">!</text>':''}
   ${sites.length?'<rect x="-45" y="-26" width="36" height="22" rx="6" fill="#115746"/><text x="-27" y="-10" style="fill:white;stroke:none" font-size="15">+'+sites.length+'</text>':''}</g>`
 }).join('');
 const ridges=Array.from({length:26},(_,j)=>`<path d="M${118+j*14} ${101-34*Math.sin(j/8)+j%3*9}l10 -18 13 18 -13 -9Z"/>`).join('');
 const p=rows.map(({name,color,shares},i)=>`<polygon fill-opacity="${layer===1&&group>=0 ? .12+shares[group]/95:1}" points="${borders[i]}" fill="${color}" ${preview?'':`data-town="${i}" role="button" aria-pressed="${region===i}" tabindex="0" aria-label="${name}"`}/>`).join('');
 return `<svg viewBox="0 0 624 464" aria-label="Муниципалитеты Орсены" xmlns="http://www.w3.org/2000/svg">
 <g stroke="#fff2ce" stroke-width="2" stroke-linejoin="round">${p}</g>
 <g pointer-events="none">
 <g fill="#705632" opacity=".38">${ridges}</g>
 <g fill="none" stroke="#457f94" stroke-linecap="round"><path stroke-width="6" d="M200 84Q255 103 244 175T304 240Q390 272 343 333T355 423"/><path stroke-width="3" d="M472 146Q427 218 402 213T337 259"/></g>
 <path fill="none" stroke="#fff6d8" stroke-width="4" stroke-dasharray="8 3" d="M158 115L316 90 464 135 484 250 451 357 320 375 167 342 115 231 158 115M115 231L285 217 484 250M316 90L285 217 320 375"/>
 ${peace?'<path d="M97 162L170 184 241 157 285 145 337 161 409 143 462 196 529 180" fill="none" stroke="#235393" opacity=".8" stroke-width="'+(peace==='buffer'?15:5)+'" stroke-dasharray="'+(peace==='joint'?'7 6':'none')+'"/>':''}
 ${preview?'':'<polygon points="'+borders[region]+'" fill="none" stroke="#113834" stroke-width="5"/>'}
 <g text-anchor="middle" fill="#112f2d" stroke="#fffae7" stroke-width="3" paint-order="stroke" font-family="Georgia,serif" font-size="18" font-weight="bold">${marks}</g>
 <path d="M561 42l-10 42 10 -10 10 10Z" fill="#edd09c"/><text x="561" y="34" fill="#edd09c" text-anchor="middle">С</text></g></svg>`;
}
function panel(s){
 const m=model(s,region),b=model(base,region),final=s.stage>=6;
 const metric=(title,val,old,unit)=>'<div>'+title+'<b>'+(final&&old!==val?old+' → ':'')+val+unit+'</b></div>';
 const labels=[['Центральное правительство','Северная автономия','Смешанное управление'],community,['До 20%','20–30%','','Свыше 30%'],['От 30 ед.','1–29 ед.','Без проектов'],['От 55%','35–54%','','Кризис или ниже 35%']][layer];
 const option=s.proposals.find(p=>p.status==='adopted'&&p.article==='autonomy')?.option;
 if(layer===0&&(!final||s.result.signed)){
  if(option==='local')labels.splice(0,3,'Местное самоуправление');
  if(option==='shared')labels.splice(0,3,'','','Общие полномочия');
  if(option==='broad')labels[1]='Широкая автономия';
 }
 const note=['Кто управляет территорией','Самая многочисленная община и её доля','Число перемещённых жителей. Цвет показывает их долю в довоенном населении','Распределение средств фонда','Доверие жителей и кризисы'][layer];
 const mission={international:'Международное наблюдение',joint:'Совместные патрули',buffer:'Буферная зона'}[m.peace];
 const prior=final&&layer===0?'<span>До конференции: зелёный — центр, охра — север, сиреневый — смешанное управление.</span>':'';
 const titles=final?['До конференции','Через шесть месяцев']: [s.stage===5?(s.result.signed?'Подписанный договор':'Пакет на подписи'):s.stage===0?'Орсена до переговоров':'Текущие договорённости'];
 const plot=titles.map((t,i)=>'<figure><figcaption>'+t+'</figcaption>'+draw(final&&!i?base:s)+'</figure>').join('');
 const list=m.sites.map(j=>s.projects[j].join(' · ')).join(', ');
 const filter=layer===1?'<div class="ethnic"><b>Расселение на начало переговоров</b><div class="geo-tabs">'+['Все общины',...community].map((v,i)=>'<button data-group="'+(i-1)+'" aria-pressed="'+(group===i-1)+'">'+v+'</button>').join('')+'</div><p>Северная община преобладает в Кряже, Севере и Верховье. У третьей общины большинство в Речном (58%). В Долине (36%) и Тернах (35%) ни у одной общины нет большинства.</p></div>':'';
 return `<div class="geo-tabs">${layers.map((l,i)=>'<button data-layer="'+i+'" aria-pressed="'+(layer===i)+'">'+l+'</button>').join('')}</div>
 ${filter}<div class="geo-layout ${final?'compare':''}"><div>
 <div class="plots">${plot}</div>
 <div class="key"><strong>${layer===1&&group>=0?community[group]+" · чем насыщеннее цвет, тем выше доля":note}</strong>${prior}${layer===1&&group>=0?"":labels.map((v,i)=>v?'<span><i style="background:'+colors[i]+'"></i>'+v+'</span>':'').join('')}
 ${mission?'<span><i style="background:#235393"></i>'+mission+'</span>':''}
 ${s.funds.length&&s.sites?'<span>+ число проектов</span>':''}${s.stage===3||final?'<span>! кризис</span>':''}</div></div>
 <aside><select aria-label="Муниципалитет" data-place>${towns.map(([name],i)=>'<option value="'+i+'" '+(region===i?'selected':'')+'>'+name+'</option>').join('')}</select>
 <p>${m.status} · до войны ${m.pre} тыс. жителей</p>
 ${m.alert?'<p class="warning">'+m.alert+'</p>':''}
 <div class="geo-stats">${metric('Население',m.pop,b.pop,' тыс.')+metric('Перемещены',m.displaced,b.displaced,' тыс.')+metric('Разрушено жилья',m.damage,b.damage,'%')+metric('Доверие',m.confidence,b.confidence,'%')}</div>
 <div class="shares">${m.shares.map((v,i)=>'<i style="width:'+v+'%;background:'+colors[i]+'"></i>').join('')}</div>
 <div class="population">${m.shares.map((v,i)=>'<div><i style="background:'+colors[i]+'"></i>'+community[i]+'<b>'+v+'%</b></div>').join('')}</div>
 <p><b>${m.amount} ед.</b> · ${list||'Нет адресных проектов'}</p>
 ${final?'<p>Вернулось '+m.back+' тыс. жителей.</p>':''}</aside></div>
 <details><summary>Как читать карту</summary>Выберите территорию или название в списке. Белые линии показывают дороги, голубые — реки. Границы муниципалитетов постоянны. Цвет политического слоя показывает, кто управляет территорией. До подписания это проект. Состав общин дан на начало переговоров. Все числа условны. При действующем договоре и статье о возвращении доля вернувшихся растёт за счёт жилья, помощи семьям, судов, дорог и второго протокола. Жильё уменьшает разрушения на 18 пунктов. Доверие зависит от перемирия, заключения миссии, инцидента, местных программ, кризисов и протоколов. Показатели карты дополняют общую оценку партии.</details>`;
}
function paint(){
 const el=$('geo');
 if(!el)return;
 el.innerHTML=panel(state);
 if($('fundTown'))$('fundTown').textContent=towns[region][0];
}
function choose(i){region=i;paint()}
function mount(s){
 if(round!==s.stage){
  round=s.stage;
  if(round===3)region=5;
  if(round===6||round===7)layer=4;
 }
 $('geo')?.remove();
 $(round===7?'results':'orsena').insertAdjacentHTML('afterbegin','<section id="geo" class="paper"></section>');
 paint();
}
document.addEventListener('click',e=>{
 const pick=e.target.closest('#geo [data-group]');
 if(pick){group=Number(pick.dataset.group);paint();return}
 const item=e.target.closest('#geo [data-town],#geo [data-layer]');
 if(!item)return;
 if(item.dataset.layer!==undefined){layer=+item.dataset.layer;paint()}
 else choose(+item.dataset.town);
});
document.addEventListener('keydown',e=>{
 if(e.target.matches('#geo [data-town]')&&['Enter',' '].includes(e.key)){
  e.preventDefault();choose(+e.target.dataset.town);$('geo').querySelector('[data-town="'+region+'"]').focus();
 }
});
document.addEventListener('change',e=>{if(e.target.matches('#geo [data-place]'))choose(+e.target.value)});
const cover=document.querySelector('#landing .atlas');
cover.innerHTML=draw(base,true).replaceAll('<polygon points=', '<polygon tabindex="0" role="button" points=')+'<p class="cover-note" aria-live="polite">ОРСЕНА · Самая многочисленная община в каждом районе<br>Охра — северная община автономии, сиреневый — третья, зелёный — центральная.</p>';
cover.querySelectorAll('polygon').forEach((el,i)=>{
 const m=model(base,i);
 el.setAttribute('aria-label',m.name);
 function preview(){
   cover.querySelector('.cover-note').textContent=m.name+' · '+m.shares.map((v,j)=>community[j]+' '+v+'%').join(' · ');
   cover.querySelectorAll('polygon').forEach(node=>node.setAttribute('aria-pressed',String(node===el)));
 }
 el.onclick=preview;
 el.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();preview()}};
});
return {mount,town:i=>towns[i]?.[0],site:()=>region};
})();
