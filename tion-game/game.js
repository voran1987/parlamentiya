const teams=['Коза Ностра','Тионеры','Чистый воздух на 5+','Астра','Кони и пони']
const blocks=['Общие вопросы','О ТИОН','Вопросы экспертов']
const questions=[
["В итальянском городе Ивреа на карнавале устраивают апельсиновую битву: команды в средневековых костюмах перекидываются цитрусовыми, а зрителям на каждом углу продают красные колпаки. Казалось бы, если апельсины всё равно летят в толпу, колпак ни от чего не защищает. Объясните, зачем зрителям нужен красный колпак, если он не спасает от ударов.", "Колпак - не защита, а опознавательный знак: «я зритель, в меня бросать нельзя». Он помогает «воинам» отличать зрителей от участников."],
["Разноцветные склоны Радужной горы Виникунка (Vinicunca) в Перу стали известны и открылись для массового туризма в 2015–2016 годах. Почему?", "Таяние снега и ледников из-за изменения климата обнажило её разноцветные слои"],
["На фото изображен необычный мост, который построили в Китае. Внимание, вопрос: для кого построили этот мост, если обычный транспорт по нему не ездит, а пешеходы там редкие гости, но при этом он пользуется огромной популярностью?", "Для животных (эко-мост, чтобы звери могли безопасно пересекать трассу)"],
["Внимание, вопрос! В XIX веке в Европе существовала строгая мода: ёлку украшали только симметрично, игрушки вешали строго напротив друг друга. А в России в советское время появилась традиция вешать игрушки в хаотичном порядке (особенно в детских садах и школах). С чем была связана такая перемена, если учесть, что в СССР игрушки часто делали сами дети?", "Связано с тем, что самодельные игрушки были разного размера и веса, их вешали туда, где было свободное место (или где позволяла ветка)."],
["Что НЕ удаляется обычным проветриванием?", "Пыль, которая уже осела на мебели"],
["В медицине есть понятие «синдром больного здания». Это когда люди в новом, идеально отремонтированном здании начинают болеть и чувствовать усталость. Как вы думаете, что становится главной причиной этого синдрома, если окна в здании - самые лучшие, герметичные стеклопакеты?", "Отсутствие притока свежего воздуха (духота, высокий уровень CO2). Герметичные окна не пропускают воздух, люди дышат «спертым» воздухом."],
["В офисах часто жалуются на «сквозняк» от кондиционера. Но врачи говорят, что сам по себе сквозняк не вызывает простуду. Что тогда вызывает?", "Переохлаждение организма и снижение местного иммунитета из-за длительного воздействия холодного воздуха.", null],
["В чистых помещениях, где производят микросхемы и лекарства, часто запрещают обычные деревянные карандаши и бумажные блокноты. Почему?", "Они дают пыль, ворс и мелкие частицы, которые загрязняют воздух. Поэтому используют специальные ручки и безворсовую бумагу.", null],
["Учёные создали футбольные мячи, которые стали продавать жителям беднейших стран мира. В чём практическая особенность этих мячей?", "Они накапливают электричество: 15 минут игры - и можно зарядить телефон.", "Инна Валерьевна Яковчук"],
["В Южной Корее проводятся соревнования, во время которых ничего не нужно делать. Как определяют победителя?", "По пульсу: у кого он спокойнее и ровнее, тот и победил", "Инна Валерьевна Яковчук"],
["В пустыне Атакама (Чили) есть места, где не было дождя более 400 лет. При этом там живут люди. Как они получают воду? Помимо формирующихся оазисов и привозов воды.", "Собирают влагу из тумана с помощью специальных сетей (туманоуловители)"],
["За сколько дней работодатель обязан уведомить сотрудника о ежегодном оплачиваемом отпуске?", "Не позднее четырнадцати календарных дней.", "Светлана Моряхина"],
["Рядом со спальным местом космонавта на МКС всегда устанавливается определенный прибор. Если он будет отсутствовать или по каким-либо причинам выключится, космонавт рискует проснуться с головной болью - или не проснуться вовсе. Назовите этот прибор.", "Ответ: вентилятор.", "Анна Некрасова", null, "В условиях невесомости, воздух не перемешивается, поэтому вентилятор нужен для притока кислорода."],
['Зимой нам часто не хватает цветов и листьев. К счастью, названия некоторых приборов нашей компании напоминают о прекрасных растениях. Соотнесите растения с названными в их честь устройствами.','А — 4　 Б — 3　 В — 5　 Г — 2　 Д — 1','Николай Журавлев']
]
const $=id=>document.getElementById(id),stage=$('stage'),key='tion-v3'
const fresh=()=>({log:[],active:null,audience:0,queue:[],out:[],deadline:0,pausedMs:null,result:null})
let s,tick,spinTimer,chosen,pairs
try{s=JSON.parse(localStorage.getItem(key))}catch{}
s??=fresh()
const rosters=[["Новосибирск", "Николай Журавлев", ["Светлана Кайгородова", "Алексей Черепанов", "Анастасия Харченко", "Аметисса Вернер", "Елена Дегтярева"]], ["Бердск", "Алексей Лебедев", ["Сергей Чеботников", "Степан Годенов", "Евгения Карпова", "Юлия Казанцева", "Ирина Мануйлова", "Марина Нягу", "Ольга Беляева"]], ["Москва", "Анна Некрасова", ["Даша Кириенко", "Илья Верещагин", "Жанна Глазырина", "Юлия Воронцова", "Алина Уцерова", "Ольга Бирюкова", "Ровшан Нариманов"]], ["Москва", "Вера Мурашкина", ["Анастасия Питенко", "Елизавета Симонова", "Любовь Дементьева", "Ольга Архипова"]], ["Бердск", "Андрей Ерохин", ["Михаил Гридин", "Наталья Нежевлева", "Александр Токарев", "Маргарита Смолякова"]]]
const firstScreen=()=>s.active==null&&!s.log.length
if(firstScreen())s.intro??=0
function present(step){
 s.intro=step
 render()
}
function introduction(){
 const step=s.intro
 if(!step){
  $('status').textContent='Правила игры'
  stage.innerHTML=`<section class="intro"><h1>Что? Где? <em>ТИОН!</em></h1>
   <div class="ruleGrid">${$('playerRules').innerHTML}</div>
   <button class="gold" onclick="present(1)">Представление команд →</button></section>`
  return
 }
 const [city,captain,members]=rosters[step-1]
 $('status').textContent='Команда '+step+' из '+teams.length
 stage.innerHTML=`<section class="intro"><small>Представление команд</small>
 <h1>${teams[step-1]}</h1>
 <div class="lineup"><div class="captain"><small>Капитан</small><h2>${captain}</h2><span>${city} · ${members.length+1} знатоков</span></div>
 <div><small>Участники</small><ul>${members.map(name=>'<li>'+name+'</li>').join('')}</ul></div></div>
 <div class="introNav"><div class="steps">${teams.map((name,i)=>`<button aria-label="${name}" aria-current="${step===i+1?'step':'false'}" onclick="present(${i+1})">${i+1}</button>`).join('')}</div>
 <button class="gold" onclick="present(${step+1})">${step===teams.length?'Начать первый раунд':'Следующая команда'} →</button></div></section>`
}
function save(){try{localStorage.setItem(key,JSON.stringify(s))}catch{}}
function resetGame(){
 if(!confirm('Сбросить счёт и начать новую игру?'))return
 clearTimeout(spinTimer);s=fresh();present(0)
}
const fmt=x=>String(x).replace('.',',')
const blitzDuration=20000
// Ограничиваем оставшееся время в сохранённом минутном блице.
if(s.blitz?.deadline>Date.now()+blitzDuration)s.blitz.deadline=Date.now()+blitzDuration
if(s.blitz?.left>blitzDuration)s.blitz.left=blitzDuration
const blitzQuestions=[
 ['Как называется праздник в России в ночь с 13 на 14 января?', 'Старый Новый год'],
 ['Как называется офисная игра, где подарки распределяются по жребию и имя дарителя неизвестно?', 'Тайный Санта'],
 ['Кто перенёс празднование Нового года на 1 января?', 'Пётр I'],
 ['Сколько ударов бьют куранты?', '12'],
 ['Какой фрукт - главный символ Нового года?', 'Мандарины']
]
function standings(){
 return teams.map((name,i)=>({name,i,total:s.log.reduce((n,r)=>n+(r.team===i?r.points:0),0)})).sort((a,b)=>b.total-a.total)
}
function leaders(){
 const list=standings()
 return list.filter(row=>row.total===list[0].total)
}
function startBlitz(){
 if(s.log.length!==12||leaders().length<2||s.blitz)return
 s.blitz={answers:[],open:false}
 render()
}
function blitzBack(){
 const b=s.blitz
 if(b.winner!=null)delete b.winner
 else if(b.open)b.open=false
 else if(b.answers.length){b.answers.pop();delete b.left;delete b.deadline;b.open=true}
 else delete s.blitz
 render()
}
function award(i){
 const b=s.blitz
 if(!b.open||b.answers.length>=blitzQuestions.length)return
 if(i!==-1&&!leaders().some(t=>t.i===i))return
 b.answers.push(i)
 delete b.left
 delete b.deadline
 b.open=false
 render()
}
let audioContext
function enableSound(){
 try{
  const Audio=window.AudioContext||window.webkitAudioContext
  if(!Audio)return
  audioContext??=new Audio()
  if(audioContext.state!=='running')audioContext.resume().catch(()=>{})
 }catch{}
}
function minuteSignal(){
 const ctx=audioContext
 if(!ctx||ctx.state!=='running')return
 for(const [delay,hz] of [[0,880],[0.23,660]]){
  const tone=ctx.createOscillator(),gain=ctx.createGain(),start=ctx.currentTime+delay
  tone.frequency.value=hz
  gain.gain.setValueAtTime(0,start)
  gain.gain.linearRampToValueAtTime(0.26,start+0.015)
  gain.gain.exponentialRampToValueAtTime(0.001,start+0.65)
  tone.connect(gain).connect(ctx.destination)
  tone.start(start)
  tone.stop(start+0.7)
 }
}
function runClock(refresh,remaining){
 clearInterval(tick)
 if(!remaining())return
 enableSound()
 tick=setInterval(()=>{
  refresh()
  if(!remaining()){
   clearInterval(tick)
   minuteSignal()
  }
 },100)
}
function blitzRemaining(){
 const b=s.blitz
 return b.deadline?Math.max(0,b.deadline-Date.now()):(b.left??blitzDuration)
}
function updateBlitzTimer(){
 const b=s.blitz,sec=Math.ceil(blitzRemaining()/1000)
 $('clock').textContent=sec?'00:'+String(sec).padStart(2,'0'):'Время вышло'
 $('clock').classList.toggle('hot',sec<=10)
 $('blitzTimer').hidden=!sec
 $('blitzTimer').textContent=b.deadline?'Остановить таймер':b.left!=null?'Продолжить таймер':'Запустить таймер'
}
function toggleBlitzTimer(){
 const b=s.blitz,left=blitzRemaining()
 if(!left||b.open)return
 if(b.deadline){
  b.left=left
  b.deadline=0
  clearInterval(tick)
 }else{
  b.deadline=Date.now()+left
  runClock(updateBlitzTimer,blitzRemaining)
 }
 updateBlitzTimer()
 save()
}
function revealBlitz(){
 const b=s.blitz
 if(b.deadline)b.left=blitzRemaining()
 b.deadline=0
 b.open=true
 render()
}
function tournament(winner){
 const b=s.blitz,rows=standings(),high=rows[0].total
 for(const row of rows){
  row.rounds=[0,1,2].map(n=>s.log.reduce((sum,r)=>sum+(r.team===row.i&&Math.floor(r.i/4)===n?r.points:0),0))
  row.extra=b&&row.total===high?b.answers.filter(i=>i===row.i).length:null
  row.won=row.i===winner
 }
 rows.sort((a,b)=>b.total-a.total||b.extra-a.extra||b.won-a.won)
 let place=0
 return `<table class="results"><caption>Турнирная таблица</caption>
 <thead><tr><th>№</th><th>Команда</th><th>Р1</th><th>Р2</th><th>Р3</th><th>Итого</th>${b?'<th>Блиц</th>':''}</tr></thead>
 <tbody>${rows.map((row,k)=>{
  const prev=rows[k-1]
  if(!prev||prev.total!==row.total||prev.extra!==row.extra||prev.won!==row.won)place=k+1
  return `<tr class="${place===1?'first':''}"><td>${place}</td><th scope="row">${row.name}</th>${row.rounds.map(v=>'<td>'+fmt(v)+'</td>').join('')}<td>${fmt(row.total)}</td>${b?'<td>'+(row.extra??'—')+'</td>':''}</tr>`
 }).join('')}</tbody></table>`
}
function champion(i){
 return `<div class="champion"><img src="art/winner.jpg" alt="Золотой кубок"><h2>Победитель игры<br>«${teams[i]}»</h2></div>`
}
function renderFinal(){
 const top=leaders(),b=s.blitz
 const names=list=>list.map(t=>'«'+t.name+'»').join(', ')
 const replay='<button onclick="resetGame()">Сыграть снова</button>'
 if(!b){
  const tied=top.length>1
  stage.innerHTML=`<section><small>Итоги трёх раундов</small>
   ${tied?'<h2>Ничья за первое место</h2>':champion(top[0].i)}
   ${tied?'<p>В блице участвуют '+names(top)+'. На каждый из пяти вопросов даётся 20 секунд. За каждый вопрос первая команда с верным ответом получает 1 балл в отдельном зачёте.</p>':''}
   ${tournament(tied?null:top[0].i)}<div class="actions">${tied?'<button class="gold" onclick="startBlitz()">Провести блиц →</button>':''}${replay}</div></section>`
  return
 }
 const n=b.answers.length
 const ranking=top.map(t=>({...t,score:b.answers.filter(i=>i===t.i).length})).sort((a,b)=>b.score-a.score)
 const table=ranking.map(t=>`<div class="team"><span>${t.name}</span><strong>${t.score}</strong></div>`).join('')
 const best=ranking.filter(t=>t.score===ranking[0].score)
 if(n===blitzQuestions.length){
  const winner=b.winner??(best.length===1?best[0].i:null)
  $('status').textContent='Итоги блица'
  stage.innerHTML=`<section><small>Новогодний блиц · 5 из 5</small>
   ${winner==null?'<h2>Снова ничья</h2>':champion(winner)}${tournament(winner)}
   ${winner==null?`<details><summary>Дополнительный устный вопрос</summary><p>Задайте свой вопрос и выберите команду, которая первой ответила верно.</p><div class="actions">${best.map(t=>`<button onclick="s.blitz.winner=${t.i};render()">${t.name}</button>`).join('')}</div></details>`:b.winner!=null?'<p>Победитель определён по дополнительному вопросу.</p>':''}
   <div class="actions">${replay}</div></section>`
  return
 }
 $('status').textContent='Блиц · '+(n+1)+' из 5'
 const [q,a]=blitzQuestions[n]
 stage.innerHTML=`<div class="media"><img class="scene" src="art/blitz-${n+1}-${b.open?'a':'q'}.jpg" alt=""><section><small>Новогодний блиц · Вопрос ${n+1} из 5</small><h2>${q}</h2>
 ${b.open?`<div class="captain"><small>Правильный ответ</small><h2>${a}</h2></div>
 <p>Кто первым ответил верно?</p><div class="actions">${top.map(t=>`<button class="gold" onclick="award(${t.i})">${t.name} · +1</button>`).join('')}<button onclick="award(-1)">Никто не угадал</button></div>`:'<div class="actions"><span id="clock"></span><button id="blitzTimer" onclick="toggleBlitzTimer()"></button><button class="gold" onclick="revealBlitz()">Показать ответ</button></div>'}
 <small>Счёт блица</small>${table}</section></div>`
 if(!b.open){
  if(b.deadline)runClock(updateBlitzTimer,blitzRemaining)
  updateBlitzTimer()
 }
}
function board(){
 const list=standings()
 return list.map(({name,total},i)=>`<div class="team"><span>${i+1}　${name}</span><strong>${fmt(total)}</strong></div>`).join('')+`<p>Вопросов без верного ответа · ${s.log.filter(r=>r.team<0).length}</p>`
}
function render(){
 clearInterval(tick);save();
 $('back').hidden=!(s.result||s.log.length||s.audience)
 $('back').disabled=false
 window.scrollTo(0,0)
 const intro=firstScreen() && s.intro<=teams.length
 $('ruleButton').hidden=intro&&s.intro===0
 document.querySelector('footer button').hidden=intro
 if(firstScreen())$('back').hidden=s.intro===0
 if(intro)return introduction()
 if(s.active!=null)return round()
 const n=s.log.length,base=Math.floor(n/4)*4,end=n===12,bonus=n===8&&s.audience<2
 $('status').textContent=end?'Финал':bonus?'Перерыв':'Раунд '+(base/4+1)+' из 3'
 if(end)return renderFinal()
 if(bonus){
  if(s.audienceIntro){
   $('status').textContent='Для зрителей'
   stage.innerHTML=`<section class="audienceIntro"><small>Между вторым и третьим раундами</small>
    <h1>Вопросы для зрителей <em>от знатоков</em></h1>
    <p>Свои ответы пишите в нашем чате Телемоста</p>
    <button class="gold" onclick="openAudience()">Вопрос 1 →</button></section>`
  }else{
   stage.innerHTML=`<section><small>После двух раундов</small><h2>Турнирная таблица</h2>${board()}
    <div class="actions"><button class="gold" onclick="openAudience()">${s.audience?'Вопрос зрителям · 2/2':'Вопросы для зрителей →'}</button>
    <button onclick="skipAudience()">К третьему раунду</button></div></section>`
  }
  return
 }
 const sectors=Array.from({length:4},(_,i)=>{
 const used=s.log.some(r=>r.i===base+i)
 return `<g transform="rotate(${i*90})"><path d="M0 0 L-155.56 -155.56 A220 220 0 0 1 155.56 -155.56 Z" fill="${used?'#edf4f6':i%2?'url(#ice)':'url(#sea)'}" stroke="#fff" stroke-width="4"/>
 <g transform="translate(0 -140)"><text transform="rotate(${-i*90})"><tspan y="23" font-size="66" font-weight="650" fill="${used?'#7c9da4':i%2?'#003f4e':'#fff'}">${used?'✓':base+i+1}</tspan></text></g></g>`
 }).join('')
 stage.innerHTML=`<div class="home"><div class="wheel">
 <svg viewBox="-263 -263 526 526" text-anchor="middle" aria-label="Колесо вопросов">
 <defs>
 <linearGradient id="ice" x2="0" y2="1"><stop stop-color="#cdf6ff"/><stop offset="1" stop-color="#62ddfa"/></linearGradient>
 <linearGradient id="sea" x2="0" y2="1"><stop stop-color="#006079"/><stop offset="1" stop-color="#003544"/></linearGradient>
 <radialGradient id="hub"><stop stop-color="#fff"/><stop offset=".83" stop-color="#f8fcff"/><stop offset="1" stop-color="#c5e0e8"/></radialGradient>
 </defs>
 <circle r="246" fill="white"/><circle r="233" fill="none" stroke="#9fc6cf" stroke-width="8" stroke-dasharray="2 10.2"/>
 <g id="disc">${sectors}</g>
 <circle r="84" fill="#003f4e" opacity=".14" cy="5"/><circle r="79" fill="url(#hub)" stroke="white" stroke-width="3"/>
 ${Array.from({length:36},(_,i)=>`<path transform="rotate(${10*i})" d="M0 -63 Q-7 -50 0 -29" fill="none" stroke="#99b7c0" stroke-width="3" stroke-linecap="round"/>`).join('')}
 <circle r="21" fill="#00ccff"/><circle r="9" fill="#fff"/><path d="M-17 -252 Q0 -258 17 -252 L4 -206 Q0 -198 -4 -206Z" fill="#00ccff" stroke="#fff" stroke-width="4"/></svg></div>
 <section><small>${blocks[base/4]} · ${n%4+1} / 4</small><h1>Что? Где? <em>ТИОН!</em></h1>
 <div class="scores">${board()}</div><button class="gold" onclick="spin(this)">Крутить колесо　↻</button></section></div>`
}
function spin(btn){
 const base=Math.floor(s.log.length/4)*4
 const pool=[0,1,2,3].map(i=>base+i).filter(i=>!s.log.some(r=>r.i===i))
 s.active=pool[Math.floor(Math.random()*pool.length)];save()
 $('back').disabled=true;btn.disabled=true;btn.textContent='Выбираем вопрос…'
 $('disc').style.transform='rotate('+(1440-s.active%4*90)+'deg)'
 document.querySelectorAll("#disc text").forEach(el=>el.style.rotate=(s.active%4*90-1440)+"deg")
 spinTimer=setTimeout(render,2500)
}
const solution=[4,3,5,2,1]
const devices=['TION Sandal','TION Tulip','TION Edelweiss','TION Iris','TION Clever']
function showPairs(){
 const correct=pairs.filter((value,j)=>value===solution[j]).length
 $('grid').innerHTML='<div class="solutions">'+solution.map((num,j)=>{
  const ix=num+4
  return `<div class="match"><img src="${j}.jpeg" alt="Растение ${'АБВГД'[j]}"><strong>${'АБВГД'[j]} — ${num}</strong><figure><img src="${ix}.${ix===9?'jpg':'png'}" alt="Прибор ${num}"><figcaption>${devices[num-1]}</figcaption></figure>${pairs[j]?`<span class="${pairs[j]===num?'right':'wrong'}">${pairs[j]===num?'✓ Верно':'Ваш ответ · '+pairs[j]}</span>`:''}</div>`
 }).join('')+'</div>'+(pairs.some(Boolean)?'<p>Правильных пар · '+correct+' из 5</p>':'')
}
function tiles(answer){
 $('grid').innerHTML=[0,5].map(offset=>'<div class="tiles">'+Array.from({length:5},(_,j)=>{
 const n=offset+j,label=offset?j+1:'АБВГД'[j],p=offset?pairs.indexOf(j+1):j
 return `<button ${answer?'disabled':''} class="${!offset&&chosen===j?'selected':''}" onclick="pick(${n})"><img src="${n}.${n<5?'jpeg':n===9?'jpg':'png'}" alt="${label}">${label}${pairs[p]?' · '+(offset?'АБВГД'[p]:pairs[p]):''}</button>`
 }).join('')+'</div>').join('')
}
function pick(n){
 if(n<5)chosen=n
 else if(chosen!=null){const old=pairs.indexOf(n-4);if(old>=0)pairs[old]=null;pairs[chosen]=n-4;chosen=null}
 s.pairs=pairs;save();tiles(false)
}
function round(){
 const i=s.active,[q,a,author,criteria,comment]=questions[i],answer=!!s.result,bonus=i>=12,v=i===11
 $('status').textContent=bonus?'Для зрителей':blocks[Math.floor(i/4)]
 chosen=null;pairs=s.pairs||Array(5).fill(null)
 const photo=answer&&i===10?'art/fog-collectors.jpg':['art/ivrea.jpg?v=8','art/peru.jpg','bridge.png','tree.jpeg','art/window.jpg','art/building.png','art/ac.png','art/lab.jpg','art/ball.jpg','art/seoul.jpg','art/desert.jpg',null,'art/iss.jpg'][i]
 const alt=answer&&i===10?'Сбор воды из тумана':['Карнавал в Ивреа','Виникунка','Мост над трассой','Новогодние ёлки','Окно','Фасад здания с панорамными окнами','Кондиционер','Чистое помещение','Футбольный мяч','Сеул','Атакама','','МКС'][i]
 const result=s.result
 stage.innerHTML=`<div class="${v||photo?'media':''}">${v?`<video controls playsinline preload="auto" src="${answer?'answer':'question'}.mp4"></video>`:''}${photo?`<img class="scene" src="${photo}" alt="${alt}">`:''}<section><small>${answer?'Ответ':'Вопрос '+(bonus?i-11:i+1)}${author?' · '+author:''}</small>
 ${v?'<h2>Трудовое право</h2><details '+(answer?'open':'')+'><summary>Текст записи</summary><p>'+(answer?a:q)+'</p></details>':'<h2>'+(answer?(i===13?'Правильные пары':a):q)+'</h2>'}
 ${answer&&criteria?'<p class="criteria">'+criteria+'</p>':''}
 ${answer&&comment?'<p>'+comment+'</p>':''}
 ${i===13?'<div id="grid"></div>':''}
 ${answer?`<p>${bonus?'':result.team<0?'Очко автору вопроса':teams[result.team]+'　 +'+fmt(result.points)}</p><button class="gold" onclick="next()">${bonus?audienceNextLabel():'Далее →'}</button> ${bonus?'':'<button onclick="s.result=null;render()">Исправить решение</button>'}`:`<div class="actions"><span id="clock">01:00</span><button id="start" class="gold" onclick="beginMinute()">Запустить таймер</button></div><div id="panel"></div>`}
 </section></div>`
 if(i===13)answer?showPairs():tiles(false)
 if(!answer){syncTimer();panel()}
}
function audienceNextLabel(){
 return s.active===12?'Следующий вопрос →':'К третьему раунду →'
}
function toggleAudienceTimer(){
 if(s.active<12||s.result||!s.deadline||!remainingMs())return
 if(s.pausedMs==null)s.pausedMs=remainingMs()
 else{
  s.deadline=Date.now()+s.pausedMs
  s.pausedMs=null
 }
 syncTimer()
 panel()
}
function beginMinute(){
 if(s.deadline||s.result)return
 s.deadline=Date.now()+60000;syncTimer();panel()
}
function remainingMs(){
 return s.pausedMs ?? Math.max(0,s.deadline-Date.now())
}
function syncTimer(){
 clearInterval(tick)
 if(s.queue.length && s.pausedMs==null){
  s.pausedMs=remainingMs()
 }else if(s.active<12 && !s.queue.length && s.pausedMs!=null){
  s.deadline=Date.now()+s.pausedMs
  s.pausedMs=null
 }
 if(s.pausedMs==null && remainingMs()>0)runClock(update,remainingMs)
 save()
}
function update(){
 if(!s.deadline)return
 const sec=Math.ceil(remainingMs()/1000)
 $('clock').textContent=sec===60?'01:00':sec?'00:'+String(sec).padStart(2,'0'):s.active>=12?'Время вышло':'00:00 · За ответ 1 балл'
 $('clock').classList.toggle('hot',sec<=10)
 if(s.pausedMs>0)$('clock').textContent+=' · Пауза'
 if(!sec){
  if($('pauseAudience'))$('pauseAudience').hidden=true
 }
}
function panel(){
 const first=s.queue[0]
 $('start').hidden=!!s.deadline
 if(s.active>=12){
  $('panel').innerHTML=`<div class="actions">
   ${s.deadline&&remainingMs()>0?`<button id="pauseAudience" onclick="toggleAudienceTimer()">${s.pausedMs==null?'Остановить таймер':'Продолжить таймер'}</button>`:''}
   <button onclick="finish(-1)">${s.active===13?'Показать правильные пары':'Показать ответ'}</button>
   <button class="gold" onclick="next()">${audienceNextLabel()}</button>
  </div>`
  update()
  return
 }
 $('panel').innerHTML=!s.deadline?'':
 `${first!=null?'<p>Отвечает · '+teams[first]+'</p>':''}
 ${first!=null?'<div class="actions"><button class="gold" onclick="finish(s.queue[0])">Верно</button><button onclick="reject()">Неверно</button></div>':''}
 ${teams.map((name,i)=>`<div class="team">${name}${s.out.includes(i)?' <span>Ошибка</span>':s.queue.includes(i)?`<button onclick="cancelEntry(${i})">№ ${s.queue.indexOf(i)+1}　×</button>`:`<button class="join" aria-label="Добавить ${name}" onclick="join(${i})">＋</button>`}</div>`).join('')}
 <div class="actions">${first==null?'<button onclick="if(Date.now()>=s.deadline||confirm(\'Завершить вопрос досрочно?\'))finish(-1)">Никто не угадал · ответ</button>':''}${s.out.length?'<button onclick="s.queue.unshift(s.out.pop());syncTimer();panel()">Отменить ошибку</button>':''}</div>`
 update()
}
function join(i){
 if(!s.deadline||s.result||s.queue.includes(i)||s.out.includes(i))return
 s.queue.push(i)
 syncTimer()
 panel()
}
function cancelEntry(i){s.queue=s.queue.filter(n=>n!==i);syncTimer();panel()}
function reject(){s.out.push(s.queue.shift());syncTimer();panel()}
function finish(team){
 s.result={i:s.active,team,points:team<0?0:remainingMs()>0?1.5:1};render()
}
function remember(){
 const {history=[],...snapshot}=s
 s.history=[...history,JSON.parse(JSON.stringify(snapshot))]
}
function openAudience(){
 remember()
 if(!s.audienceIntro&&!s.audience)s.audienceIntro=true
 else{
  delete s.audienceIntro
  s.active=12+s.audience
 }
 render()
}
function skipAudience(){
 remember()
 s.audience=2
 render()
}
function goBack(){
 if(s.blitz)return blitzBack()
 if(firstScreen())return present(Math.max(0,(s.intro??teams.length+1)-1))
 clearTimeout(spinTimer)
 if(s.result){
  s.result=null
 }else{
  const history=s.history||[]
  const last=history.pop()
  if(last){
   s={...last,history}
  }else if(s.log.length===8&&s.audience){
   s={...fresh(),log:s.log,audience:s.audience-1,active:11+s.audience}
  }else if(s.log.length){
   s={...fresh(),active:s.log.pop().i,log:s.log,audience:s.audience}
  }else return
  s.result=null
  s.deadline=0
  s.pausedMs=null
  s.queue=[]
  s.out=[]
 }
 render()
}
function next(){
 remember()
 if(s.active>=12)s.audience++
 else s.log.push(s.result)
 s={...fresh(),active:s.active===12?13:null,log:s.log,audience:s.audience,history:s.history};render()
}
render()
