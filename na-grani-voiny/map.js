// Схематическая география дополняет отдельную атласную SVG-карту.
// Координаты сопоставлены с государственными границами на карте 1040 × 700.
const cities = [[221,301],[563,250],[851,297],[398,466],[477,633],[869,571]];
const borders = {
  '0-1':[449,287], '0-3':[365,359], '0-4':[220,386],
  '1-2':[743,224], '1-3':[577,343], '2-3':[726,378],
  '2-5':[898,386], '3-4':[467,492], '3-5':[707,470], '4-5':[700,592],
};
export function mapDraw(canvas, state, last, agreements, round) {
  const ctx=canvas.getContext('2d');
  if(!ctx)return [];
  ctx.setTransform(canvas.width/1040,0,0,canvas.height/700,0,0);
  ctx.clearRect(0,0,1040,700);
  const out=[];
  const disruption=Boolean(last?.choices?.[2]?.tension>=3 && last?.choices?.[3]?.tension>=3);
  if(round>=2){
    ctx.beginPath();ctx.ellipse(664,412,60,37,-.3,0,2*Math.PI);
    ctx.strokeStyle='#a55d3b';ctx.lineWidth=2;ctx.setLineDash([6,7]);ctx.stroke();ctx.setLineDash([]);
  }
  if(round>=4){
    ctx.beginPath();ctx.arc(245,254,45,0,2*Math.PI);
    ctx.fillStyle='#ab4a3522';ctx.fill();ctx.strokeStyle='#ab4a3570';ctx.stroke();
  }
  for(const a of agreements){
    if(!['active','fulfilled'].includes(a.status))continue;
    for(const i of a.members){
      if(i===a.from)continue;
      const [x,y]=cities[a.from], [x2,y2]=cities[i];
      ctx.beginPath();ctx.moveTo(x,y);
      const midx=(x+x2)/2,midy=(y+y2)/2-36;
      ctx.quadraticCurveTo(midx,midy,x2,y2);
      ctx.strokeStyle='#12674688';ctx.lineWidth=2.4;ctx.setLineDash([9,7]);ctx.stroke();ctx.setLineDash([]);
    }
  }
  for(const [a,b] of state.borders){
    const key=a+'-'+b,point=borders[key];
    if(!point||!last)continue;
    const movers=[a,b].filter(i=>last.choices[i]?.tension>=3);
    const delta=last.trust[key]-last.trustBefore[key];
    if(!movers.length&&delta>=0)continue;
    out.push({key,point,teams:[a,b],movers,delta,disruption:disruption&&key==='2-3'});
  }
  return out;
}
