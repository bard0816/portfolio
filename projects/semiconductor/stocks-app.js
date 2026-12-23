import {instruments,importCSV,readDailyResponse,merge,select,calculate,compare,analysisCSV,dailyURL} from './stocks-engine.js';
const colors=['#086b77','#b04a18','#5441a0','#286d32','#ba2369','#4a5961','#a47c00'];
const pct=v=>v===null?'—':(v*100).toFixed(2)+'%';
const num=v=>v===null?'—':v.toLocaleString('en-US',{maximumFractionDigits:2});
export function decodeCSV(buffer){
 try{return new TextDecoder('utf-8',{fatal:true}).decode(buffer)}catch{return new TextDecoder('big5',{fatal:true}).decode(buffer)}
}
export function draw(canvas,dates,lines,yFormat){
 const ctx=canvas.getContext('2d');if(!ctx)return;
 const w=canvas.width,h=canvas.height,L=100,R=30,T=25,B=55;
 ctx.clearRect(0,0,w,h);ctx.fillStyle='#fff';ctx.fillRect(0,0,w,h);ctx.font='18px system-ui';ctx.textAlign='center';
 const values=lines.flatMap(l=>l.values.filter(v=>v!==null&&Number.isFinite(v)));
 if(!dates.length||!values.length){ctx.fillStyle='#4e646d';ctx.fillText('Import price data to display chart',w/2,h/2);return}
 let min=Math.min(...values),max=Math.max(...values);if(min===max){min-=Math.max(Math.abs(min)*.01,1);max+=Math.max(Math.abs(max)*.01,1)}
 const first=Date.parse(dates[0]),last=Date.parse(dates.at(-1));
 const x=i=>L+(last===first?.5:(Date.parse(dates[i])-first)/(last-first))*(w-L-R),y=v=>T+(max-v)/(max-min)*(h-T-B);
 ctx.strokeStyle='#d4dfe1';ctx.fillStyle='#475e66';ctx.textAlign='right';
 for(let i=0;i<=4;i++){const v=min+(max-min)*i/4,py=y(v);ctx.beginPath();ctx.moveTo(L,py);ctx.lineTo(w-R,py);ctx.stroke();ctx.fillText(yFormat(v),L-8,py+5)}
 ctx.textAlign='center';for(const i of [...new Set([0,Math.floor((dates.length-1)/2),dates.length-1])])ctx.fillText(dates[i],x(i),h-18);
 lines.forEach((line,j)=>{ctx.strokeStyle=colors[j%colors.length];ctx.fillStyle=ctx.strokeStyle;ctx.lineWidth=j===0?3:2;ctx.beginPath();let active=false;line.values.forEach((v,i)=>{if(v===null||!Number.isFinite(v)){active=false;return}if(!active){ctx.moveTo(x(i),y(v));active=true}else ctx.lineTo(x(i),y(v))});ctx.stroke();if(dates.length===1&&line.values[0]!==null){ctx.beginPath();ctx.arc(x(0),y(line.values[0]),5,0,2*Math.PI);ctx.fill()}});
}
export function mount(doc=document,env=globalThis){
 const $=id=>doc.getElementById(id),el=(tag,text,cls)=>{const n=doc.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n};
 const controls=[];let records=[],current=null,busy=false;
 for(const [symbol,v] of Object.entries(instruments)){const label=symbol+' — '+v.company+' ('+v.currency+', '+v.market+')';for(const id of ['symbol','import-symbol']){const opt=el('option',label);opt.value=symbol;$(id).append(opt)}const check=el('input');check.type='checkbox';check.value=symbol;const l=el('label');l.append(check,doc.createTextNode(' '+symbol));$('compare-choices').append(l);controls.push(check);check.addEventListener('change',renderComparison)}
 let initial='2330.TW';try{const s=new URLSearchParams(env.location.search).get('symbol');if(Object.hasOwn(instruments,s))initial=s}catch{}$('symbol').value=$('import-symbol').value=initial;$('basis').value=$('import-basis').value='close';
 function updateSource(){const sym=$('import-symbol').value;$('us-source').hidden=sym.endsWith('.TW');$('us-source').href='https://www.nasdaq.com/market-activity/stocks/'+(sym.endsWith('.TW')?(sym==='2330.TW'?'tsm':'umc'):sym.toLowerCase())+'/historical';$('us-source').textContent='US history page ('+(sym.endsWith('.TW')?(sym==='2330.TW'?'TSM ADR':'UMC ADR'):sym)+') — availability varies'}$('import-symbol').addEventListener('change',updateSource);updateSource();
 function status(s,error=false){$('status').textContent=s;$('status').className='status'+(error?' error':'')}
 function persist(){try{env.localStorage.setItem('semi-stocks-v4',JSON.stringify(records));return ''}catch{return ' Browser storage unavailable; save a JSON backup.'}}
 try{const raw=env.localStorage.getItem('semi-stocks-v4');if(raw){records=merge([],JSON.parse(raw));status('Restored '+records.length+' observations from local storage.')}}catch{status('Local storage unavailable or invalid; import files to begin.',true)}
 function download(name,content,type){const url=env.URL.createObjectURL(new env.Blob([content],{type}));const a=el('a');a.href=url;a.download=name;doc.body.append(a);a.click();a.remove();env.setTimeout(()=>env.URL.revokeObjectURL(url),1000)}
 function range(){return {basis:$('basis').value,from:$('from').value,to:$('to').value}}
 function legend(target,lines){target.replaceChildren();lines.forEach((l,i)=>{const n=el('span',l.label||l.symbol,'legend-item');n.style.borderColor=colors[i%colors.length];target.append(n)})}
 function renderComparison(){
  try{const symbols=controls.filter(c=>c.checked).map(c=>c.value);const all=Object.fromEntries(symbols.map(s=>[s,select(records,{symbol:s,...range()})]));const result=compare(all);
   const msg=symbols.length<2?'Select at least two instruments.':result.dates.length<2?'Fewer than two shared observation dates. Import overlapping histories.':result.dates.length+' common dates · '+result.dates[0]+' to '+result.dates.at(-1);
   $('compare-status').textContent=msg;const lines=symbols.length>=2?result.lines:[];legend($('compare-legend'),lines.map(l=>({...l,label:l.symbol+' '+l.values.at(-1).toFixed(2)+'%'})));draw($('compare-chart'),result.dates,lines,v=>v.toFixed(1)+'%');
  }catch(e){$('compare-status').textContent=e.message;legend($('compare-legend'),[]);draw($('compare-chart'),[],[],String)}
 }
 function render(){
  $('price-rows').replaceChildren();$('metrics').replaceChildren();$('legend').replaceChildren();current=null;
  try{const rows=select(records,{symbol:$('symbol').value,...range()});current=calculate(rows);
   $('coverage').textContent=rows.length?rows.length+' observations · '+rows[0].date+' to '+rows.at(-1).date+' · '+instruments[$('symbol').value].currency:'No observations for selected instrument, basis and date range.';
   if(current){const s=current;for(const [label,value] of [['Last close',num(s.last.close)],['Latest observed return',pct(s.last.ret)],['Period return',pct(s.total)],['5-observation return',pct(s.week)],['21-observation return',pct(s.month)],['Annualized volatility',pct(s.volatility)],['Maximum drawdown',pct(s.maxDrawdown)]]){const n=el('div',undefined,'metric');n.append(el('b',value),el('span',label));$('metrics').append(n)}
   const lines=[{label:'Close',values:s.rows.map(r=>r.close)},...['ma20','ma50','ma200'].map(k=>({label:k.toUpperCase(),values:s.rows.map(r=>r[k])}))];legend($('legend'),lines);draw($('price-chart'),rows.map(r=>r.date),lines,num);
   for(const r of [...s.rows].reverse()){const tr=el('tr');for(const v of [r.date,num(r.close),pct(r.ret),pct(r.drawdown),num(r.ma20),num(r.ma50),num(r.ma200),r.source])tr.append(el('td',v));$('price-rows').append(tr)}
   }else draw($('price-chart'),[],[],num);
  }catch(e){$('coverage').textContent=e.message;draw($('price-chart'),[],[],num)}
  $('export').disabled=!current;$('backup').disabled=!records.length;$('remove').disabled=!records.some(r=>r.symbol===$('symbol').value&&r.basis===$('basis').value);renderComparison();
 }
 function setBusy(v){busy=v;for(const id of ['import','daily','clear','remove','restore'])$(id).disabled=v;if(!v)render()}
 async function operate(fn){if(busy)return;setBusy(true);try{await fn()}catch(e){status(e.message+(e.name==='TypeError'||e.name==='TimeoutError'?' — if the network request failed, use the CSV download link.':''),true)}finally{setBusy(false)}}
 $('import').addEventListener('click',()=>operate(async()=>{const files=[...($('files').files||[])];if(!files.length)throw Error('Choose CSV files first');if(files.length>24||files.some(f=>f.size>5e6)||files.reduce((sum,f)=>sum+f.size,0)>20e6)throw Error('Maximum 24 files, 5 MB each, 20 MB total');const symbol=$('import-symbol').value,basis=$('import-basis').value;
  let incoming=[];for(const f of files)incoming=merge(incoming,importCSV(decodeCSV(await f.arrayBuffer()),{symbol,basis,source:'User CSV: '+f.name+($('source-note').value.trim()?' | '+$('source-note').value.trim():'')}));
  const next=merge(records,incoming);const added=next.length-records.length;records=next;$('symbol').value=symbol;$('basis').value=basis;$('from').value=$('to').value='';$('files').value='';status('Imported '+added+' new observations; '+records.length+' total.'+persist())}));
 $('daily').addEventListener('click',()=>operate(async()=>{const response=await env.fetch(dailyURL,{signal:env.AbortSignal.timeout(10000),credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',cache:'no-store'});const incoming=await readDailyResponse(response);const next=merge(records,incoming),added=next.length-records.length;records=next;$('symbol').value='2330.TW';$('basis').value='close';$('from').value=$('to').value='';status('TWSE response date '+incoming[0].date+'; '+added+' new observations. Not live prices.'+persist())}));
 $('restore').addEventListener('change',()=>operate(async()=>{const file=$('restore').files?.[0];if(!file)return;if(file.size>8e6)throw Error('Backup too large');const obj=JSON.parse(await file.text());if(obj.schema!==1||!Array.isArray(obj.records))throw Error('Invalid workspace schema');records=merge(records,obj.records);$('restore').value='';status('Merged backup: '+records.length+' observations.'+persist())}));
 $('backup').addEventListener('click',()=>download('semiconductor-stock-workspace.json',JSON.stringify({schema:1,records},null,2),'application/json'));
 $('export').addEventListener('click',()=>{if(current)download('stock-analysis-'+$('symbol').value+'.csv','\uFEFF'+analysisCSV(current),'text/csv;charset=utf-8')});
 $('remove').addEventListener('click',()=>{if(busy||!env.confirm('Remove all history for this instrument and price basis?'))return;records=records.filter(r=>r.symbol!==$('symbol').value||r.basis!==$('basis').value);status('Removed selected history.'+persist());render()});
 $('clear').addEventListener('click',()=>{if(busy||!env.confirm('Clear all stored price history? Export a workspace backup first.'))return;records=[];status('Workspace cleared.'+persist());render()});
 for(const id of ['symbol','basis','from','to'])$(id).addEventListener('change',render);render();
 return {get records(){return [...records]},get current(){return current}};
}
if(typeof document!=='undefined')mount();
