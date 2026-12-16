/* Illustrations authored for this game and credited documentary photos. */
(function(){
"use strict";
const items={"r1a1":[null,["photo","03","Заснеженные Уральские горы с орбиты","Снимок Урала. NASA Earth Observatory","https://commons.wikimedia.org/wiki/File:Snow_in_the_Ural_Mountains_(MODIS_2016-05-03).jpg"]],"r1a3":[["photo","01","Побережье острова и лёд в проливе, вид из космоса","Снимок из космоса. NASA/JPL/UCSD/JSC"],["photo","01","Остров Сахалин","Остров Сахалин. NASA/JPL/UCSD/JSC","https://science.nasa.gov/photojournal/sakhalin-island-russia/"]],"r1a5":[null,["columns","Плотность = численность / площадь",["Число жителей","Площадь, км²","Жителей на 1 км²"],"Численность населения делят на площадь."]],"r1b2":[null,["bars","Урбанизация в условном примере",[["Раньше",40,"40%"],["Позже",65,"65%"]],"Доля городского населения выросла. Условные цифры."]],"r1b5":[null,["flow","Передача опыта",["Старшее поколение","Семья, школа","Новое поколение"],"Через рассказ, обучение и совместные практики."]],"r1c4":[null,["levels","Модель мировоззрения",["Человек","Семья","Общество","Государство","Страна"],"Пять уровней, от человека и семьи до страны."]],"r1d2":[null,["columns","Разделение власти",["Законодательная","Исполнительная","Судебная"],"Три ветви государственной власти."]],"r1d3":[null,["photo","02","Здание Государственной Думы в Москве","Государственная Дума, одна из двух палат. Фото: brostad, CC BY 2.0","https://commons.wikimedia.org/wiki/File:The_State_Duma_of_Russia.jpg"]],"r2a1":[["bars","Площадь регионов одинакова",[["Первый",46,"1 доля"],["Второй",92,"2 доли"]],"Численность населения. Условные данные."],["bars","Плотность населения",[["Первый",46,"1×"],["Второй",92,"2×"]],"При равной площади плотность во втором регионе вдвое выше."]],"r2a2":[["flow","Три территории",["Север: добыча","Юг: переработка","Города: сбыт"],"У каждой территории своя функция."],["flow","Территориальное разделение труда",["Сырьё","Переработка","Продажа"],"Разные территории выполняют разные функции в общей цепочке."]],"r2a3":[["bars","Баланс населения за год",[["Родилось",53,"8 тыс."],["Умерло",67,"10 тыс."],["Миграция",20,"+3 тыс."]],"Миграция показана как разница между прибывшими и выбывшими."],["flow","Итог за год",["8 − 10 = −2","Миграция: +3","Итого: +1"],"Численность выросла на 1 тысячу человек."]],"r2a5":[["network","Ежедневные поездки",["Город","Посёлок А","Посёлок Б"],"Стрелки показывают регулярные поездки."],["network","Городская агломерация",["Город-ядро","Посёлок А","Посёлок Б"],"Соседние населённые пункты образуют систему благодаря устойчивым связям."]],"r2b2":[["boundary","Что видно на карте?",["Территория А","Территория Б"],"Тёмная линия показывает границу. Бирюзовая зона обозначает общие язык и обычаи."],null],"r2c2":[["flow","Три способа работать с прошлым",["Семейный архив","Устные рассказы","Выставка"],"Одна тема проходит через семью, школу и музей."],null],"r2d3":[null,["flow","Закон без обязательного рассмотрения",["Принят Госдумой","14 дней без решения","Считается одобренным"],"Правило относится к законам, не подлежащим обязательному рассмотрению."]],"r2e1":[["columns","Транспорт после запуска",["Добавили 20 автобусов","Ожидание не сократилось"],"Сравните выполненную работу и эффект для пассажиров."],null],"r2e2":[["flow","Изменение способа получения услуги",["Был очный приём","Услуга ушла в сеть","Часть жителей ушла"],"По условию услугой стали пользоваться реже."],["columns","Два пути к одной услуге",["Онлайн","Очная помощь"],"Очный канал дополняет цифровой."]],"s1":[["network","Город и рабочие места",["Один завод","Жители","Жители"],"Большая часть занятости сосредоточена на одном предприятии."],["flow","От меры к результату",["Новые предприятия","Работа вне завода","Сравнить число занятых"],"Измеряем занятость в других отраслях."]]};
const esc=v=>String(v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const ink="#213849", teal="#24675f", rust="#a64630", pale="#e1eeea", sand="#f3e7d8", back="#f8f6f0";
const rect=(x,y,w,h,fill,r=0)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+fill+'"/>';
const text=(x,y,s,o={})=>'<text x="'+x+'" y="'+y+'" font-size="'+(o.size||21)+'" font-weight="'+(o.weight||600)+'" text-anchor="'+(o.anchor||"start")+'" fill="'+(o.color||ink)+'">'+esc(s)+'</text>';
const line=(x,y,X,Y,paint=teal)=>'<path d="M'+x+' '+y+' L'+X+' '+Y+'" fill="none" stroke="'+paint+'" stroke-width="3"/>';
const circle=(x,y,r,p)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+p+'"/>';
function diagram(a){
const [type,title,data,caption]=a;
const barsH=type==="bars"?60+data.length*47:0,levelsH=type==="levels"?65+data.length*33:0,H=barsH||levelsH||(type==="network"?215:165);
let body=rect(0,0,660,H,back)+rect(0,0,9,H,rust)+text(31,35,title,{size:25,weight:730});
if(type==="bars"){
 data.forEach((v,i)=>{const y=55+i*47;body+=text(31,y+20,v[0])+rect(178,y,330,24,"#e8e5db",4)+rect(178,y,3.3*v[1],24,i%2?rust:teal,4)+text(530,y+19,v[2],{size:20})});
}else if(type==="levels"){
 data.forEach((v,i)=>{const w=257+i*56;body+=rect((660-w)/2,52+i*33,w,28,i%2?pale:sand,3)+text(330,73+i*33,v,{anchor:"middle",size:18})});
}else if(type==="network"){
 body+=line(330,104,144,153)+line(330,104,516,153)+circle(330,99,36,teal)+circle(144,154,21,rust)+circle(516,154,21,rust);
 body+=text(330,104,data[0],{anchor:"middle",color:"#fff",size:12})+text(144,194,data[1],{anchor:"middle",size:18})+text(516,194,data[2],{anchor:"middle",size:18});
}else if(type==="boundary"){
 body+=rect(40,54,580,97,"#e9dfc9",5)+'<ellipse cx="330" cy="111" rx="209" ry="29" fill="#42978a" opacity=".7"/>'+line(335,54,313,151,ink)+text(148,77,data[0],{size:18})+text(454,77,data[1],{size:18});
}else{
 const w=data.length===3?185:270, gap=data.length===3?22:34;
 const start=(660-data.length*w-(data.length-1)*gap)/2;
 data.forEach((v,i)=>{const x=start+i*(w+gap);const words=v.split(" ");const lines=[""];for(const word of words){const k=lines.length-1;if(lines[k].length+word.length>19&&lines[k])lines.push(word);else lines[k]+=(lines[k]?" ":"")+word}body+=rect(x,59,w,77,i%2?sand:pale,6);lines.forEach((s,l)=>{body+=text(x+w/2,104+(l-(lines.length-1)/2)*21,s,{anchor:"middle",size:18})});if(type==="flow"&&i<data.length-1)body+=text(x+w+gap/2,104,"›",{anchor:"middle",color:teal,size:27})});
}
return '<svg viewBox="0 0 660 '+H+'" role="img" aria-label="'+esc(title+'. '+caption)+'" xmlns="http://www.w3.org/2000/svg" font-family="system-ui, sans-serif">'+body+'</svg>';
}
window.orgFigure=function(id,answer){
 const a=Object.hasOwn(items,id)?items[id][answer?1:0]:null;if(!a)return "";
 const photo=a[0]==="photo";const cap=photo?a[3]:a[3];const link=photo&&answer&&a[4];
 const credit=link?'<a href="'+esc(a[4])+'" target="_blank" rel="noopener noreferrer">'+esc(cap)+'</a>':esc(cap);
 const img=photo?'<img src="media/p'+esc(a[1])+'.webp" alt="'+esc(a[2])+'" decoding="async">':diagram(a);
 return '<figure class="org-visual'+(photo?' org-visual-photo':'')+'">'+img+'<figcaption>'+credit+'</figcaption></figure>';
};
})();