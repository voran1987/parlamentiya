// Мирное соглашение. Сценарий и проверяемые правила; данные только в отдельной комнате.
export const delegates = [
 {name:"Центральное правительство",short:"Правительство",color:"#315a67",public:"Сохранить единое государство, восстановить общие институты.",private:"Широкая автономия допустима, если общие внешняя политика, валюта и международные договоры остаются у центра.",target:"Добиться соглашения о власти и международной проверке прекращения огня.",voice:"Мы не согласимся с разделом страны."},
 {name:"Автономное образование",short:"Автономия",color:"#bc7451",public:"Получить реальные гарантии самоуправления и безопасности.",private:"При наличии международных гарантий вы готовы признать общие внешние границы и единое государство.",target:"Добиться автономии и надёжных мер безопасности.",voice:"Мир без полномочий самоуправления будет недолгим."},
 {name:"Третья община",short:"Третья община",color:"#638268",public:"Обеспечить представительство в органах власти и равные права.",private:"Вы опасаетесь соглашения центра с автономией, исключающего третью общину. Право участия в управлении важнее символических уступок.",target:"Добиться представительства и защиты возвращающихся жителей.",voice:"Нельзя решать будущее страны без третьей общины."},
 {name:"Международные посредники",short:"Посредники",color:"#78689c",public:"Согласовать приемлемый для трёх политических сторон мирный договор.",private:"Ваша задача сохранить переговоры, не навязывая свою модель. Конференция может завершиться без договора, если гарантии неубедительны.",target:"Обеспечить согласование минимум четырёх статей.",voice:"Текст соглашения должен быть исполнимым, а не только красивым."},
 {name:"Миссия безопасности",short:"Миссия",color:"#758eab",public:"Предложить проверяемое прекращение огня и меры контроля.",private:"Ваши наблюдатели не подтверждают, кто виноват в пограничном инциденте. Не выдавайте предположения за проверенные факты.",target:"Включить механизм наблюдения и независимой проверки.",voice:"Без процедуры расследования следующая провокация разрушит мир."},
 {name:"Комиссия по восстановлению",short:"Восстановление",color:"#b69b54",public:"Обеспечить возвращение людей, восстановление инфраструктуры и экономических связей.",private:"Около половины основных транспортных связей нарушено. Выплаты без права возвращения не удовлетворят все группы.",target:"Добиться гарантии прав перемещённых лиц и контроля восстановления.",voice:"Подписание договора само по себе не возвращает людей домой."}
];
export const sections=[
 {id:"ceasefire",name:"Прекращение огня",desc:"Разведение сил, линии связи, наблюдение.",opens:1,
  options:[{id:"international",label:"Международное наблюдение",detail:"Независимые инспекции и доклады."},{id:"joint",label:"Совместные патрули",detail:"Проверка с участием сторон."},{id:"buffer",label:"Буферная зона",detail:"Разведение сил под контролем миссии."}]},
 {id:"power",name:"Органы общей власти",desc:"Представительство общин и общегосударственные решения.",opens:2,
  options:[{id:"proportional",label:"Пропорциональное представительство",detail:"Места для всех общин по согласованной квоте."},{id:"rotation",label:"Ротация руководства",detail:"Очередность председательства и совместные решения."},{id:"unitary",label:"Единый кабинет с гарантиями",detail:"Центральная власть и гарантированные места меньшинствам."}]},
 {id:"autonomy",name:"Территориальные полномочия",desc:"Разграничение функций центра и регионов.",opens:2,
  options:[{id:"broad",label:"Широкая автономия",detail:"Большая часть внутренних полномочий у образований."},{id:"shared",label:"Разделённые полномочия",detail:"Чёткий перечень полномочий центра и регионов."},{id:"local",label:"Местное самоуправление",detail:"Узкая автономия при сильном центре."}]},
 {id:"return",name:"Возвращение и права жителей",desc:"Права перемещённых лиц, жильё и помощь.",opens:4,
  options:[{id:"return",label:"Право вернуться",detail:"Защита возвращающихся и восстановление собственности."},{id:"choice",label:"Возврат или компенсация",detail:"Выбор возвращения или равноценной компенсации."},{id:"staged",label:"Поэтапное возвращение",detail:"Безопасные коридоры, наблюдение, этапы."}]},
 {id:"implementation",name:"Исполнение и гарантии",desc:"Контроль, урегулирование споров и сроки.",opens:4,
  options:[{id:"international",label:"Международный надзор",detail:"Наблюдатели и регулярная публичная отчётность."},{id:"mixed",label:"Совместная комиссия",detail:"Представители сторон и международные эксперты."},{id:"review",label:"Периодический пересмотр",detail:"Согласованные проверки каждые три месяца."}]}
];
export const stages=[
 {name:"Подключение",minutes:10,brief:"Прочитайте открытую позицию и закрытую инструкцию. Основной договор подписывают три политические делегации."},
 {name:"Прекращение огня",minutes:15,brief:"Согласуйте порядок разведения сил, наблюдения и реагирования на нарушения. Подайте проект первой статьи и соберите подписи."},
 {name:"Политическое устройство",minutes:20,brief:"Решите вопрос представительства общин и распределения полномочий. Для вступления статьи в силу требуется согласие правительства, автономии и третьей общины."},
 {name:"Кризис: инцидент на дороге",minutes:10,brief:"На дороге к спорному району произошёл взрыв. Стороны выдвигают взаимные обвинения. Миссия безопасности пока не установила исполнителя. Выберите ответ, затем сообщите свою позицию другим."},
 {name:"Мирная конференция",minutes:20,brief:"Закончите статьи о возвращении людей и контроле исполнения. Можно предлагать поправки, менять проект и добиваться трёх подписей. В финале будет проверяться не риторика, а согласованные процедуры."},
 {name:"Итоги и разбор",minutes:15,brief:"Сравните текст договора, политические цели сторон и расчёт устойчивости мира. Отдельно обсудите недостатки соглашения."}
];
export const crisisOptions=[
 {id:"verify",name:"Совместное расследование",note:"Сохранить переговоры и проверить факты до публичных обвинений."},
 {id:"accuse",name:"Публичное обвинение",note:"Потребовать немедленной ответственности другой стороны."},
 {id:"freeze",name:"Сохранить перемирие",note:"Временно остановить военные действия, но не договариваться о расследовании."}
];
export const fail=(message,status=400)=>Object.assign(new Error(message),{status});
export const isTeam=i=>Number.isInteger(i)&&i>=0&&i<6;
const clean=(value,min,max,label)=>{const s=typeof value==="string"?value.trim():"";if(s.length<min||s.length>max)throw fail(label+" ("+min+"–"+max+" знаков).");return s;};
const articleFor=id=>{const s=sections.find(x=>x.id===id);if(!s)throw fail("Неизвестная статья договора.");return s;};
const choices=[{id:"month",label:"В течение месяца"},{id:"quarter",label:"В течение трёх месяцев"},{id:"half",label:"В течение полугода"}];
export const deadlines=choices;
export function initial(){return {version:1,stage:0,openedAt:null,phase:"lobby",lastTransition:Date.now(),proposals:[],messages:[],crisis:{},events:[],receipts:{}};}
export function adopted(s,id){return s.proposals.find(p=>p.article===id&&p.status==="adopted")??null;}
export function draftList(s,id){return s.proposals.filter(p=>p.article===id);}
export function compute(s) {
 const selected=Object.fromEntries(sections.map(x=>[x.id,adopted(s,x.id)]));
 const complete=Object.values(selected).filter(Boolean).length;
 let security=selected.ceasefire?selected.ceasefire.option==="international"?78:selected.ceasefire.option==="joint"?68:72:20;
 let power=selected.power?selected.power.option==="proportional"?75:selected.power.option==="rotation"?70:52:15;
 let autonomy=selected.autonomy?selected.autonomy.option==="shared"?75:selected.autonomy.option==="broad"?68:50:15;
 let rights=selected.return?selected.return.option==="return"?78:selected.return.option==="choice"?72:62:22;
 let enforcement=selected.implementation?selected.implementation.option==="international"?77:selected.implementation.option==="mixed"?72:62:20;
 const responses=Object.values(s.crisis);
 const verifications=responses.filter(x=>x==="verify").length, accusations=responses.filter(x=>x==="accuse").length;
 const crisisDelta=(verifications>=3?14:verifications>=1?7:0)-(accusations>=3?23:accusations>=1?8:0);
 security=Math.max(0,Math.min(100,security+crisisDelta));
 const balance=Math.round((security+power+autonomy+rights+enforcement)/5);
 const peace=selected.ceasefire&&complete>=4&&balance>=68?"Устойчивое соглашение":selected.ceasefire&&complete>=3&&balance>=48?"Хрупкое урегулирование":"Провал мирного процесса";
 const vulnerabilities=[];
 if(!selected.ceasefire)vulnerabilities.push("Нет согласованного прекращения огня.");
 if(!selected.power)vulnerabilities.push("Не определено представительство в общей власти.");
 if(!selected.autonomy)vulnerabilities.push("Не разграничены полномочия центра и регионов.");
 if(!selected.return)vulnerabilities.push("Не закреплены права перемещённых лиц.");
 if(!selected.implementation)vulnerabilities.push("Нет механизма проверки исполнения.");
 if(accusations>=3)vulnerabilities.push("Обвинения без проверки ухудшили безопасность.");
 return {outcome:peace,score:balance,complete,security,power,autonomy,rights,enforcement,verifications,accusations,vulnerabilities};
}
export function activity(s,role,p,now=Date.now()){
 if(p.action==="next"){
   if(role!=="host")throw fail("Переход между раундами доступен ведущему.",403);
   if(s.stage>=5)throw fail("Игра уже завершена.");
   s.stage++;s.phase=s.stage===5?"finished":"open";s.openedAt=now;s.lastTransition=now;
   s.events.push({kind:"stage",stage:s.stage,at:now,description:stages[s.stage].name});return;
 }
 if(p.action==="propose"){
   if(!isTeam(role))throw fail("Создавать статьи могут только делегации.",403);
   if(![1,2,4].includes(s.stage))throw fail("Сейчас проекты статей не принимаются.");
   const article=articleFor(p.article);
   if(s.stage!==4&&article.opens!==s.stage)throw fail("Эта статья станет доступна в другом раунде.");
   if(s.proposals.filter(x=>x.article===article.id).length>=6)throw fail("По этой статье уже создано 6 проектов. Обсудите существующие.");
   const option=article.options.find(o=>o.id===p.option);
   if(!option)throw fail("Выберите вариант решения.");
   if(s.proposals.some(x=>x.id===p.request))throw fail("Этот проект уже существует.");
   const item={id:p.request,article:article.id,option:option.id,body:clean(p.body,60,650,"Условие статьи"),
     responsible:clean(p.responsible,3,100,"Ответственный"),deadline:choices.some(x=>x.id===p.deadline)?p.deadline:"",author:role,createdAt:now,revision:1,votes:{},status:"voting"};
   if(!item.deadline)throw fail("Выберите срок исполнения.");
   s.proposals.push(item);s.events.push({kind:"propose",article:item.article,at:now,by:role});return;
 }
 if(p.action==="revise"){
   if(!isTeam(role))throw fail("Недоступно.",403);
   const item=s.proposals.find(x=>x.id===p.id);
   if(!item||item.status!=="voting")throw fail("Этот проект уже закрыт.");
   if(item.author!==role)throw fail("Править проект может только его автор.",403);
   if(![1,2,4].includes(s.stage))throw fail("Поправки сейчас не принимаются.");
   const section=articleFor(item.article),option=section.options.find(o=>o.id===p.option);
   if(!option)throw fail("Выберите вариант.");
   item.body=clean(p.body,60,650,"Условие статьи");
   item.responsible=clean(p.responsible,3,100,"Ответственный");
   if(!choices.some(o=>o.id===p.deadline))throw fail("Выберите срок.");
   item.deadline=p.deadline;item.option=option.id;item.revision++;item.votes={};item.createdAt=now;
   s.events.push({kind:"revise",article:item.article,at:now,by:role});return;
 }
 if(p.action==="withdraw"){
   const item=s.proposals.find(x=>x.id===p.id);
   if(!item||item.status!=="voting")throw fail("Проект уже закрыт.");
   if(item.author!==role)throw fail("Отозвать проект может автор.",403);
   item.status="withdrawn";s.events.push({kind:"withdraw",article:item.article,at:now,by:role});return;
 }
 if(p.action==="vote"){
   if(!Number.isInteger(role)||role<0||role>2)throw fail("Подписывать статьи могут только три политические стороны.",403);
   if(![1,2,4].includes(s.stage))throw fail("Сейчас голосование закрыто.");
   const item=s.proposals.find(x=>x.id===p.id);
   if(!item||item.status!=="voting")throw fail("Этот проект уже не голосуется.");
   if(!["yes","no"].includes(p.vote))throw fail("Выберите решение.");
   item.votes[role]=p.vote;
   if([0,1,2].every(i=>item.votes[i]==="yes")){
     s.proposals.filter(x=>x.article===item.article&&x.status==="adopted").forEach(x=>x.status="superseded");
     s.proposals.filter(x=>x.article===item.article&&x.status==="voting"&&x.id!==item.id).forEach(x=>x.status="superseded");
     item.status="adopted";s.events.push({kind:"adopted",article:item.article,at:now});
   } return;
 }
 if(p.action==="crisis"){
   if(!isTeam(role))throw fail("Недоступно.",403);
   if(s.stage!==3)throw fail("Решения по кризису принимаются только в третьем раунде.");
   if(!crisisOptions.some(x=>x.id===p.choice))throw fail("Выберите ответ на кризис.");
   s.crisis[role]=p.choice;return;
 }
 if(p.action==="message"){
   if(!isTeam(role)||!isTeam(p.to)||role===p.to)throw fail("Укажите другую делегацию.");
   if(s.stage===0||s.stage===5)throw fail("Переговоры сейчас закрыты.");
   if(s.messages.filter(x=>x.from===role&&x.stage===s.stage).length>=12)throw fail("Лимит: 12 сообщений за раунд.");
   s.messages.push({id:p.request,from:role,to:p.to,text:clean(p.text,5,500,"Сообщение"),at:now,stage:s.stage,read:false});return;
 }
 if(p.action==="read"){
   if(!isTeam(role))throw fail("Нет доступа.",403);
   const ids=Array.isArray(p.ids)?p.ids:[];
   for(const m of s.messages){if(ids.includes(m.id)&&m.to===role)m.read=true;}return;
 }
 throw fail("Неизвестное действие.");
}
export function visible(s,role){
 const host=role==="host",team=isTeam(role),safe=s.proposals.map(p=>({...p}));
 const crisisPublic=s.stage>=4||s.phase==="finished";
 const result=compute(s);
 return {
  version:s.version,stage:s.stage,phase:s.phase,openedAt:s.openedAt,
  stages,delegates:delegates.map((d,i)=>({name:d.name,short:d.short,color:d.color,public:d.public,target:d.target,...((host||role===i)?{private:d.private,voice:d.voice}:{})})),
  sections,deadlines,crisisOptions,proposals:safe,
  messages:host?s.messages:team?s.messages.filter(m=>m.from===role||m.to===role):[],
  crisis:crisisPublic?s.crisis:team?{[role]:s.crisis[role]}:{},
  events:s.events.slice(-40),result:result,role,
  secrets:host?delegates.map(d=>d.private):undefined
 };
}
