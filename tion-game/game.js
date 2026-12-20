const teams=['Коза Ностра','Тионеры','Чистый воздух на 5+','Астра','Кони и пони']
const blocks=['Общие вопросы','О ТИОН','Вопросы экспертов']
const questions=[
["В итальянском городе Ивреа на карнавале устраивают апельсиновую битву: команды в средневековых костюмах перекидываются цитрусовыми, а зрителям на каждом углу продают красные колпаки. Казалось бы, если апельсины всё равно летят в толпу, колпак ни от чего не защищает. Объясните, зачем зрителям нужен красный колпак, если он не спасает от ударов.", "Колпак - не защита, а опознавательный знак: «я зритель, в меня бросать нельзя». Он помогает «воинам» отличать зрителей от участников."],
["Разноцветные склоны Радужной горы Виникунка (Vinicunca) в Перу стали известны и открылись для массового туризма в 2015–2016 годах. Почему?", "Таяние снега и ледников из-за изменения климата обнажило её разноцветные слои,"],
["На фото изображен необычный мост, который построили в Китае. Внимание, вопрос: для кого построили этот мост, если обычный транспорт по нему не ездит, а пешеходы там редкие гости, но при этом он пользуется огромной популярностью?", "Для животных (эко-мост, чтобы звери могли безопасно пересекать трассу)"],
["Внимание, вопрос! В XIX веке в Европе существовала строгая мода: ёлку украшали только симметрично, игрушки вешали строго напротив друг друга. А в России в советское время появилась традиция вешать игрушки в хаотичном порядке (особенно в детских садах и школах). С чем была связана такая перемена, если учесть, что в СССР игрушки часто делали сами дети?", "Связано с тем, что самодельные игрушки были разного размера и веса, их вешали туда, где было свободное место (или где позволяла ветка). Плюс, массовость праздника не позволяла соблюдать европейский «аристократический» этикет."],
['Какое распространённое загрязнение в комнате остаётся на месте даже после полного обновления воздуха и требует влажной уборки?','Осевшую пыль. Обычное проветривание её не удаляет.'],
['После установки герметичных окон в офисе стало душно, сотрудники быстрее устают. Какое изменение воздухообмена стоит проверить первым?','Не уменьшился ли приток свежего воздуха. При недостаточной вентиляции в занятой комнате накапливается CO₂.'],
['В офисе сотрудник простудился и винит поток холодного воздуха от кондиционера. Что непосредственно вызывает инфекционную простуду?','Респираторные вирусы. Холодный воздух может вызвать дискомфорт и переохлаждение.'],
['Почему в чистых помещениях, где производят микросхемы и лекарства, часто запрещают обычные карандаши и бумажные блокноты?','Они выделяют пыль, ворс и другие частицы, которые загрязняют воздух.'],
['Футбольный мяч разработали для районов, где часто отключают электричество. Какую пользу он приносит после игры?','При движении мяч вырабатывает и накапливает электричество. После игры можно подключить светодиодную лампу.','Инна Яковчук'],
['В Южной Корее проводят соревнования по ничегонеделанию. Какой физиологический показатель измеряют у участников, чтобы оценить их спокойствие?','Пульс. Ценится ровный, спокойный сердечный ритм.','Инна Яковчук'],
['В некоторых районах чилийской пустыни Атакама почти не бывает дождей. Как там собирают воду из воздуха без электричества?','С помощью сетей, улавливающих туман. Капли оседают на сетке и стекают в ёмкость.'],
['За сколько дней работодатель обязан уведомить сотрудника о начале ежегодного оплачиваемого отпуска?','Не позднее чем за две недели до начала отпуска. Статья 123 ТК РФ.','Светлана Моряхина'],
['Какой прибор устанавливают рядом со спальным местом космонавта на МКС, чтобы рядом с лицом не скапливался выдыхаемый углекислый газ?','Вентилятор. В невесомости естественная конвекция почти отсутствует, поэтому нужна принудительная циркуляция воздуха.','Анна Некрасова'],
['Какие приборы ТИОН названы в честь этих растений?','А — 4　 Б — 3　 В — 5　 Г — 2　 Д — 1','Николай Журавлев']
]
const $=id=>document.getElementById(id),stage=$('stage'),key='tion-v3'
const fresh=()=>({log:[],active:null,audience:0,queue:[],out:[],deadline:0,result:null})
let s,tick,spinTimer,chosen,pairs
try{s=JSON.parse(localStorage.getItem(key))}catch{}
s??=fresh()
function save(){try{localStorage.setItem(key,JSON.stringify(s))}catch{}}
function resetGame(){
 if(!confirm('Сбросить счёт и начать новую игру?'))return
 clearTimeout(spinTimer);s=fresh();render()
}
const fmt=x=>String(x).replace('.',',')
function board(){
 const list=teams.map((name,i)=>({name,total:s.log.reduce((n,r)=>n+(r.team===i?r.points:0),0)})).sort((a,b)=>b.total-a.total)
 return list.map(({name,total},i)=>`<div class="team"><span>${i+1}　${name}</span><strong>${fmt(total)}</strong></div>`).join('')+`<p>Вопросов без верного ответа · ${s.log.filter(r=>r.team<0).length}</p>`
}
function render(){
 clearInterval(tick);save();window.scrollTo(0,0)
 if(s.active!=null)return round()
 const n=s.log.length,base=Math.floor(n/4)*4,end=n===12,bonus=n===8&&s.audience<2
 $('status').textContent=end?'Финал':bonus?'Перерыв':'Раунд '+(base/4+1)+' из 3'
 if(end||bonus){
 stage.innerHTML=`<section><small>${end?'Итоги игры':'После двух раундов'}</small><h2>Турнирная таблица</h2>${board()}<div class="actions">${end?'<button class="gold" onclick="resetGame()">Сыграть снова</button>':'<button class="gold" onclick="s.active=12+s.audience; render()">Вопрос зрителям · '+(s.audience+1)+'/2</button><button onclick="s.audience=2;render()">К третьему раунду</button>'}</div></section>`;return}
 const sectors=Array.from({length:4},(_,i)=>{
 const used=s.log.some(r=>r.i===base+i)
 return `<g transform="rotate(${i*90})"><path d="M0 0 L-155.56 -155.56 A220 220 0 0 1 155.56 -155.56 Z" fill="${used?'#122c30':i%2?'#0c4746':'#12615a'}" stroke="#dfbc76"/><text y="-118" font-size="66" fill="${used?'#759890':'#fff0c8'}">${used?'✓':base+i+1}</text><path d="M0 -207 l5 9 -5 9 -5 -9Z" fill="#edc078"/></g>`
 }).join('')
 stage.innerHTML=`<div class="home">
<svg viewBox="-260 -260 520 520" text-anchor="middle" font-family="Georgia" aria-label="Колесо вопросов"><defs><linearGradient id="metal" x2="1" y2="1"><stop stop-color="#b07638"/><stop offset=".35" stop-color="#ffebae"/><stop offset=".7" stop-color="#ba8138"/><stop offset="1" stop-color="#ffdf92"/></linearGradient></defs>
 <circle r="242" fill="#06282a" stroke="url(#metal)" stroke-width="9"/><circle r="230" fill="none" stroke="#f8d693" stroke-width="5" stroke-dasharray="2 10.04"/>
 <g id="disc">${sectors}</g><circle r="219" fill="none" stroke="url(#metal)" stroke-width="4"/>
 <circle r="79" fill="#05282b" stroke="url(#metal)" stroke-width="6"/><circle r="69" fill="none" stroke="#ac884c"/>
 ${Array.from({length:8},(_,i)=>`<path transform="rotate(${45*i})" d="M0 -${i%2?38:61} L10 0 H-10Z" fill="url(#metal)"/>`).join('')}<circle r="11" fill="#093737" stroke="#ffd889" stroke-width="4"/><path d="M-21 -250 H21 L0 -211Z" fill="url(#metal)" stroke="#624315" stroke-width="2"/></svg><section><small>${blocks[base/4]} · ${n%4+1} / 4</small><h1>Что? Где? <em>ТИОН!</em></h1>${board()}<button class="gold" onclick="spin(this)">Крутить колесо　↻</button></section></div>`
}
function spin(btn){
 const base=Math.floor(s.log.length/4)*4
 const pool=[0,1,2,3].map(i=>base+i).filter(i=>!s.log.some(r=>r.i===i))
 s.active=pool[Math.floor(Math.random()*pool.length)];save()
 btn.disabled=true;btn.textContent='Выбираем вопрос…'
 $('disc').style.transform='rotate('+(1440-s.active%4*90)+'deg)'
 spinTimer=setTimeout(render,2500)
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
 const i=s.active,[q,a,author]=questions[i],answer=!!s.result,bonus=i>=12,v=i===11
 $('status').textContent=bonus?'Для зрителей':blocks[Math.floor(i/4)]
 chosen=null;pairs=s.pairs||Array(5).fill(null)
 const photo=({2:'bridge.png',3:'tree.jpeg'})[i]
 const result=s.result
 stage.innerHTML=`<div class="${v||photo?'media':''}">${v?`<video controls playsinline preload="auto" ${answer?'':'onended="beginMinute()"'} src="${answer?'answer':'question'}.mp4"></video>`:''}${photo?`<img src="${photo}" alt="${i===2?'Мост над трассой':'Новогодние ёлки'}" style="width:100%;max-height:42vh;object-fit:contain">`:''}<section><small>${answer?'Ответ':bonus?'Бонус '+(i-11):'Вопрос '+(i+1)}${author?' · '+author:''}</small>
 ${v?'<h2>Трудовое право</h2><details '+(answer?'open':'')+'><summary>Текст записи</summary><p>'+(answer?a:q)+'</p></details>':'<h2>'+(answer?a:q)+'</h2>'}
 ${i===13?'<div id="grid"></div><p>'+(answer?'Ваши пары　'+pairs.map((n,j)=>'АБВГД'[j]+'–'+(n||'?')).join('　'):'Выберите растение, затем прибор. Для замены выберите пару заново.')+'</p>':''}
 ${answer?`<p>${bonus?'':result.team<0?'Очко автору вопроса':teams[result.team]+'　 +'+fmt(result.points)}</p><button class="gold" onclick="next()">Далее →</button> <button onclick="s.result=null;render()">Исправить решение</button>`:`<div class="actions"><span id="clock">01:00</span><button id="start" class="gold" onclick="beginMinute()">Запустить таймер</button></div><div id="panel"></div>`}
 </section></div>`
 if(i===13){if(answer)pairs=[4,3,5,2,1];tiles(answer)}
 if(!answer){panel();tick=setInterval(update,150)}
}
function beginMinute(){
 if(s.deadline||s.result)return
 s.deadline=Date.now()+60000;save();panel()
}
function update(){
 if(!s.deadline)return
 const sec=Math.max(0,Math.ceil((s.deadline-Date.now())/1000))
 $('clock').textContent=sec===60?'01:00':sec?'00:'+String(sec).padStart(2,'0'):'Время вышло'
 $('clock').classList.toggle('hot',sec<=10)
 if(!sec&&document.querySelector('.join'))panel()
}
function panel(){
 const live=s.deadline>Date.now(),first=s.queue[0]
 $('start').hidden=!!s.deadline
 $('panel').innerHTML=s.active>=12?'<button onclick="finish(-1)">Показать ответ</button>':!s.deadline?'<p>'+(s.active===11?'После видео таймер запустится автоматически.':'Прочитайте вопрос, затем запустите минуту обсуждения.')+'</p>':
 `<p>${first!=null?'Отвечает · '+teams[first]:live?'Отмечайте «+» в порядке сообщений в чате':'Приём заявок завершён'}</p>
 ${first!=null?'<div class="actions"><button class="gold" onclick="finish(s.queue[0])">Верно</button><button onclick="reject()">Неверно</button></div>':''}
 ${teams.map((name,i)=>`<div class="team">${name}${s.out.includes(i)?' <span>Ошибка</span>':s.queue.includes(i)?`<button onclick="cancelEntry(${i})">№ ${s.queue.indexOf(i)+1}　×</button>`:live?`<button class="join" aria-label="Добавить ${name}" onclick="join(${i})">＋</button>`:'—'}</div>`).join('')}
 <div class="actions">${first==null?'<button onclick="if(Date.now()>=s.deadline||confirm(\'Завершить вопрос досрочно?\'))finish(-1)">Никто не угадал · ответ</button>':''}${s.out.length?'<button onclick="s.queue.unshift(s.out.pop());save();panel()">Отменить ошибку</button>':''}</div>`
 update()
}
function join(i){if(Date.now()<s.deadline)s.queue.push(i);save();panel()}
function cancelEntry(i){s.queue=s.queue.filter(n=>n!==i);save();panel()}
function reject(){s.out.push(s.queue.shift());save();panel()}
function finish(team){
 s.result={i:s.active,team,points:team<0?0:Date.now()<s.deadline?1.5:1};render()
}
function next(){
 if(s.active>=12)s.audience++
 else s.log.push(s.result)
 s={...fresh(),log:s.log,audience:s.audience};render()
}
render()
