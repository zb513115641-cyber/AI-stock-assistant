(()=> {
const $=id=>document.getElementById(id), storeKey='aiStockPwaV1';
const symbols=['SOXL','SOXS','NVDA','AMD','TSLA','QQQ','SPY'], periods=['5分钟','15分钟','30分钟','1小时','4小时','日线','周线'];
let symbol='SOXL', period='15分钟', tool='cursor', points=[], candles=[], drawings=load().drawings||[], alerts=load().alerts||[], trades=load().trades||[], sync=load().sync??true, indicators=new Set(['ema']), pending=null, selected=-1, drag=false;
function load(){try{return JSON.parse(localStorage.getItem(storeKey)||'{}')}catch(e){return {}}}
function save(){localStorage.setItem(storeKey,JSON.stringify({drawings,alerts,trades,sync}))}

function findPivots(data, span=3){
 const out=[];
 for(let i=span;i<data.length-span;i++){
  let isH=true,isL=true;
  for(let j=i-span;j<=i+span;j++){if(j===i)continue;if(data[j].h>=data[i].h)isH=false;if(data[j].l<=data[i].l)isL=false;}
  if(isH)out.push({index:i,type:'H',value:data[i].h});
  if(isL)out.push({index:i,type:'L',value:data[i].l});
 }
 return out.sort((a,b)=>a.index-b.index);
}
function calcEMA(values, period){
 const k=2/(period+1),out=[];let v=values[0]||0;
 values.forEach((x,i)=>{v=i===0?x:x*k+v*(1-k);out.push(v)});return out;
}
function calcRSI(values,period=14){
 let out=Array(values.length).fill(null),gain=0,loss=0;
 for(let i=1;i<values.length;i++){let d=values[i]-values[i-1];gain+=Math.max(d,0);loss+=Math.max(-d,0);if(i>=period){let ag=gain/period,al=loss/period;out[i]=al===0?100:100-100/(1+ag/al);let old=values[i-period+1]-values[i-period];gain-=Math.max(old,0);loss-=Math.max(-old,0)}}
 return out;
}
function calcMACD(values){let fast=calcEMA(values,12),slow=calcEMA(values,26),line=values.map((_,i)=>fast[i]-slow[i]),signal=calcEMA(line,9);return {line,signal,hist:line.map((v,i)=>v-signal[i])}}
function calcVWAP(data){let sumPV=0,sumV=0;return data.map(c=>{let typical=(c.h+c.l+c.c)/3,vol=c.v||1;sumPV+=typical*vol;sumV+=vol;return sumPV/sumV})}

function seed(){let base={SOXL:34,SOXS:22,NVDA:180,AMD:210,TSLA:430,QQQ:620,SPY:690}[symbol],p=base; candles=[];for(let i=0;i<65;i++){let o=p, c=o+(Math.random()-.48)*base*.025,h=Math.max(o,c)+Math.random()*base*.012,l=Math.min(o,c)-Math.random()*base*.012;candles.push({o,c,h,l});p=c} $('lastPrice').textContent=p.toFixed(2);$('change').textContent=((p-base)/base*100>=0?'+':'')+((p-base)/base*100).toFixed(2)+'%';$('change').className=(p>=base?'up':'down');$('symbolName').textContent=symbol+' · '+({SOXL:'半导体3倍做多',SOXS:'半导体3倍做空',NVDA:'英伟达',AMD:'超威半导体',TSLA:'特斯拉',QQQ:'纳斯达克100 ETF',SPY:'标普500 ETF'}[symbol]);let pivots=findPivots(candles,3);let highs=pivots.filter(p=>p.type==='H'),lows=pivots.filter(p=>p.type==='L');let hi=highs.length?highs.at(-1).value:Math.max(...candles.map(x=>x.h)),lo=lows.length?lows.at(-1).value:Math.min(...candles.map(x=>x.l));$('swingHigh').textContent=hi.toFixed(2);$('swingLow').textContent=lo.toFixed(2);let prevHigh=highs.length>1?highs.at(-2).value:hi,prevLow=lows.length>1?lows.at(-2).value:lo;let last=candles.at(-1).c;let bias=last>prevHigh?'BOS 向上':last<prevLow?'BOS 向下':(highs.length>1&&lows.length>1&&hi>prevHigh&&lo>prevLow)?'HH / HL 偏多':(highs.length>1&&lows.length>1&&hi<prevHigh&&lo<prevLow)?'LH / LL 偏空':'结构整理';$('structure').textContent=bias;draw()}
function key(){return symbol+'|'+period}
function getDraws(){return drawings.filter(d=>d.symbol===symbol&&(d.period===period||(sync&&d.type==='hline'&&d.sync)))}
function canvasPos(e){let r=chart.getBoundingClientRect();return {x:(e.clientX-r.left)*chart.width/r.width,y:(e.clientY-r.top)*chart.height/r.height}}
const chart=$('chart'),ctx=chart.getContext('2d');
function draw(){let w=chart.clientWidth,h=chart.clientHeight;if(!w)return;let dpr=devicePixelRatio||1;chart.width=w*dpr;chart.height=h*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);w=chart.width/dpr;h=chart.height/dpr;ctx.clearRect(0,0,w,h);ctx.fillStyle='#0c1524';ctx.fillRect(0,0,w,h);
let hi=Math.max(...candles.map(c=>c.h)),lo=Math.min(...candles.map(c=>c.l)),pad=(hi-lo)*.12;hi+=pad;lo-=pad;let y=v=>h-20-(v-lo)/(hi-lo)*(h-42),x=i=>12+i*(w-30)/candles.length;
ctx.strokeStyle='#1d2a3e';ctx.lineWidth=1;for(let i=0;i<5;i++){let yy=20+i*(h-42)/4;ctx.beginPath();ctx.moveTo(0,yy);ctx.lineTo(w,yy);ctx.stroke()}
ctx.font='10px system-ui';ctx.fillStyle='#8fa1bb';for(let i=0;i<5;i++){let v=hi-i*(hi-lo)/4;ctx.fillText(v.toFixed(2),w-45,20+i*(h-42)/4-3)}
candles.forEach((c,i)=>{let xx=x(i),up=c.c>=c.o;ctx.strokeStyle=up?'#21c58e':'#ff647c';ctx.fillStyle=ctx.strokeStyle;ctx.beginPath();ctx.moveTo(xx,y(c.h));ctx.lineTo(xx,y(c.l));ctx.stroke();let top=y(Math.max(c.o,c.c)),bot=y(Math.min(c.o,c.c));ctx.fillRect(xx-2.3,top,4.6,Math.max(1,bot-top))});
if(indicators.has('ema')){ctx.strokeStyle='#f3bd55';ctx.lineWidth=1.4;ctx.beginPath();let ema=candles[0].c; candles.forEach((c,i)=>{ema=ema*.88+c.c*.12;i?ctx.lineTo(x(i),y(ema)):ctx.moveTo(x(i),y(ema))});ctx.stroke()}
getDraws().forEach((d,i)=>{ctx.strokeStyle=d.color||'#65a9ff';ctx.fillStyle=d.color||'#65a9ff';ctx.lineWidth=2;if(d.type==='hline'){ctx.setLineDash([5,4]);ctx.beginPath();ctx.moveTo(0,y(d.a.v));ctx.lineTo(w,y(d.a.v));ctx.stroke();ctx.setLineDash([]);ctx.fillText(d.a.v.toFixed(2),5,y(d.a.v)-5)}else if(d.type==='trend'||d.type==='ray'){ctx.beginPath();ctx.moveTo(d.a.x*w,d.a.y*h);ctx.lineTo(d.b.x*w,d.b.y*h);if(d.type==='ray'){let dx=d.b.x-d.a.x,dy=d.b.y-d.a.y;if(dx!==0){let ex=dx>0?1:0;ctx.lineTo(ex*w,(d.a.y+dy*(ex-d.a.x)/dx)*h)}}ctx.stroke()}else if(d.type==='rect'){ctx.globalAlpha=.18;ctx.fillRect(d.a.x*w,d.a.y*h,(d.b.x-d.a.x)*w,(d.b.y-d.a.y)*h);ctx.globalAlpha=1;ctx.strokeRect(d.a.x*w,d.a.y*h,(d.b.x-d.a.x)*w,(d.b.y-d.a.y)*h)}else if(d.type==='fib'){let yy1=d.a.y*h,yy2=d.b.y*h;[0,.236,.382,.5,.618,.786,1].forEach(f=>{let yy=yy1+(yy2-yy1)*f;ctx.beginPath();ctx.moveTo(d.a.x*w,yy);ctx.lineTo(w,yy);ctx.stroke();ctx.fillText((f*100).toFixed(1)+'%',d.a.x*w+3,yy-3)})}else if(d.type==='note'){ctx.fillText(d.text||'备注',d.a.x*w,d.a.y*h)}})
if(pending){ctx.fillStyle='#f3bd55';ctx.beginPath();ctx.arc(pending.x*w,pending.y*h,4,0,Math.PI*2);ctx.fill()}
}
function renderLists(){ $('drawingList').innerHTML='';getDraws().forEach((d,i)=>{let el=document.createElement('div');el.className='item';el.innerHTML=`<span>${({hline:'水平线',trend:'趋势线',ray:'射线',rect:'矩形区域',fib:'斐波那契',note:'文字备注'})[d.type]||d.type} · ${d.period}</span><button data-del="${drawings.indexOf(d)}">删除</button>`;$('drawingList').append(el)});if(!$('drawingList').children.length)$('drawingList').innerHTML='<div class="muted small">当前没有保存的画线。</div>'; $('alertList').innerHTML=alerts.map((a,i)=>`<div class="item"><span>${a.symbol} ${a.condition==='above'?'≥':'≤'} $${a.price}</span><button data-alertdel="${i}">删除</button></div>`).join('')||'<div class="muted small">暂无提醒条件</div>'; $('tradeList').innerHTML=trades.map(t=>`<div class="item"><span><b>${t.symbol}</b><br><span class="muted small">${t.note||'无备注'}</span></span><b class="${t.pnl>=0?'up':'down'}">${t.pnl>=0?'+':''}$${t.pnl.toFixed(2)}</b></div>`).join('')||'<div class="muted small">暂无交易记录</div>'}
function renderSelectors(){ $('symbols').innerHTML=symbols.map(s=>`<button data-symbol="${s}" class="${s===symbol?'active':''}">${s}</button>`).join('');$('timeframes').innerHTML=periods.map(p=>`<button data-period="${p}" class="${p===period?'active':''}">${p}</button>`).join('')}
function setTool(t){tool=t;document.querySelectorAll('[data-tool]').forEach(b=>b.classList.toggle('active',b.dataset.tool===t));$('toolHint').textContent=({cursor:'点选画线可删除；选择工具状态',hline:'点击图表一次，放置水平线',trend:'依次点击两个位置，绘制趋势线',ray:'依次点击两个位置，绘制射线',rect:'依次点击两个角，绘制矩形区域',fib:'依次点击两个位置，绘制斐波那契回撤',note:'点击图表位置后输入备注'})[t];pending=null;draw()}
chart.addEventListener('pointerdown',e=>{let p=canvasPos(e),r={x:p.x/chart.clientWidth,y:p.y/chart.clientHeight};if(tool==='cursor'){let ds=getDraws(),best=null,bestDist=.055;for(let d of ds){for(let anchor of ['a','b']){let q=d[anchor];if(q&&q.x!==undefined){let dist=Math.hypot(q.x-r.x,q.y-r.y);if(dist<bestDist){bestDist=dist;best={d,anchor}}}}}if(best){activeDrag={index:drawings.indexOf(best.d),anchor:best.anchor};chart.setPointerCapture?.(e.pointerId);return}let hi=Math.max(...candles.map(c=>c.h)),lo=Math.min(...candles.map(c=>c.l)),price=hi-(p.y/chart.clientHeight)*(hi-lo);let h=ds.find(d=>d.type==='hline'&&Math.abs(d.a.v-price)<.25);if(h&&confirm('删除这条水平线？')){drawings.splice(drawings.indexOf(h),1);save();draw();renderLists()}return}if(tool==='hline'){let lo=Math.min(...candles.map(c=>c.l)),hi=Math.max(...candles.map(c=>c.h)),v=hi-(p.y/chart.clientHeight)*(hi-lo);drawings.push({type:'hline',symbol,period,a:{v},sync,color:'#65a9ff'});save();draw();renderLists();return}if(tool==='note'){let text=prompt('输入图表备注');if(text){drawings.push({type:'note',symbol,period,a:r,text});save();draw();renderLists()}return}if(!pending){pending=r;draw()}else{drawings.push({type:tool,symbol,period,a:pending,b:r,color:tool==='rect'?'#65a9ff':'#f3bd55'});pending=null;save();draw();renderLists()}});
document.querySelectorAll('[data-tool]').forEach(b=>b.onclick=()=>setTool(b.dataset.tool));
$('symbols').onclick=e=>{let s=e.target.dataset.symbol;if(s){symbol=s;renderSelectors();seed();renderLists();$('alertSymbol').value=s;$('tradeSymbol').value=s;$('aiSymbol').value=s}};
$('timeframes').onclick=e=>{let p=e.target.dataset.period;if(p){period=p;renderSelectors();draw();renderLists()}};

let activeDrag=null;
chart.addEventListener('pointermove',e=>{
 if(!activeDrag)return;
 let p=canvasPos(e),r={x:p.x/chart.clientWidth,y:p.y/chart.clientHeight};
 let d=drawings[activeDrag.index];if(!d)return;
 if(d.type==='hline'){let hi=Math.max(...candles.map(c=>c.h)),lo=Math.min(...candles.map(c=>c.l));d.a.v=hi-(p.y/chart.clientHeight)*(hi-lo)}
 else if(activeDrag.anchor==='a')d.a=r;else d.b=r;
 draw();
});
chart.addEventListener('pointerup',()=>{if(activeDrag){activeDrag=null;save();renderLists()}});
chart.addEventListener('pointercancel',()=>{if(activeDrag){activeDrag=null;save();renderLists()}});

$('undo').onclick=()=>{let i=drawings.map((d,i)=>[d,i]).filter(([d])=>d.symbol===symbol&&d.period===period).at(-1)?.[1];if(i!==undefined){drawings.splice(i,1);save();draw();renderLists()}};
$('syncLines').checked=sync;$('syncLines').onchange=e=>{sync=e.target.checked;save();draw();renderLists()};
$('drawingList').onclick=e=>{let i=e.target.dataset.del;if(i!==undefined){drawings.splice(+i,1);save();draw();renderLists()}};
$('clearDrawings').onclick=()=>{if(confirm('清空当前股票的全部画线？')){drawings=drawings.filter(d=>d.symbol!==symbol);save();draw();renderLists()}};
$('addAlert').onclick=()=>{let price=Number($('alertPrice').value);if(!price)return alert('请输入目标价格');alerts.push({symbol:$('alertSymbol').value.toUpperCase(),price,condition:$('alertCondition').value,buffer:Number($('alertBuffer').value)||0});save();renderLists();$('alertPrice').value=''};
$('alertList').onclick=e=>{let i=e.target.dataset.alertdel;if(i!==undefined){alerts.splice(+i,1);save();renderLists()}};
$('calcRisk').onclick=()=>{let cap=+$('capital').value,risk=+$('riskPct').value/100,entry=+$('entry').value,stop=+$('stop').value,dist=Math.abs(entry-stop),loss=cap*risk,n=dist>0?Math.floor(loss/dist):0;$('maxLoss').textContent='$'+loss.toFixed(2);$('shares').textContent=n;$('notional').textContent='$'+(n*entry).toFixed(2)};
$('saveTrade').onclick=()=>{let pnl=Number($('tradePnl').value);if(!Number.isFinite(pnl))return alert('请输入盈亏金额');trades.unshift({symbol:$('tradeSymbol').value.toUpperCase(),pnl,note:$('tradeNote').value});save();renderLists();$('tradePnl').value='';$('tradeNote').value=''};
$('makeBrief').onclick=()=>{$('brief').innerHTML=`<b>${$('aiSymbol').value.toUpperCase()} 分析提纲</b><br>1. 大盘方向与板块强弱<br>2. 日线趋势、关键支撑与压力<br>3. 1小时结构：高低点是否抬高/降低<br>4. 15分钟：BOS/CHOCH、供需区与假突破<br>5. 入场触发、止损位置、风险收益比<br><br><span class="muted">你的观察：${$('aiPrompt').value||'尚未填写'}</span>`};
$('scanList').innerHTML=['SOXL · 半导体高波动观察','SOXS · 反向对冲观察','NVDA · AI芯片龙头观察','AMD · 半导体动能观察'].map(x=>`<div class="item">${x}<span class="pill">待接实时扫描</span></div>`).join('');
document.querySelectorAll('.indicator').forEach(b=>b.onclick=()=>{let i=b.dataset.ind;if(indicators.has(i))indicators.delete(i);else indicators.add(i);b.classList.toggle('active');let closes=candles.map(c=>c.c);let msg='';if(i==='ema'){msg='EMA(12) 已计算并叠加在K线图上。'}else if(i==='rsi'){let v=calcRSI(closes,14).filter(x=>x!==null).at(-1);msg='RSI(14)：'+(v===undefined?'数据不足':v.toFixed(2))+'。'}else if(i==='macd'){let m=calcMACD(closes),n=m.hist.at(-1);msg='MACD(12,26,9) 柱值：'+n.toFixed(4)+'。'}else if(i==='vwap'){let v=calcVWAP(candles).at(-1);msg='VWAP（当前演示区间）：'+v.toFixed(2)+'。'}$('indicatorInfo').textContent=msg+' 指标基于当前图表数据计算；行情仍为模拟数据。';draw()});
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{document.querySelectorAll('.view').forEach(v=>v.classList.toggle('active',v.id===b.dataset.view));document.querySelectorAll('[data-view]').forEach(x=>x.classList.toggle('active',x===b));if(b.dataset.view==='drawings')renderLists()});
window.addEventListener('resize',draw);renderSelectors();seed();renderLists();$('calcRisk').click();
})();