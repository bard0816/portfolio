export const instruments=Object.freeze({
 '2330.TW':{company:'TSMC',currency:'TWD',market:'TWSE'},'2303.TW':{company:'UMC',currency:'TWD',market:'TWSE'},
 TSM:{company:'TSMC',currency:'USD',market:'NYSE (ADR)'},UMC:{company:'UMC',currency:'USD',market:'NYSE (ADR)'},
 INTC:{company:'Intel',currency:'USD',market:'Nasdaq'},MU:{company:'Micron',currency:'USD',market:'Nasdaq'},GFS:{company:'GlobalFoundries',currency:'USD',market:'Nasdaq'}
});
export const dataPage='https://data.gov.tw/dataset/11549';
export const dailyURL='https://openapi.twse.com.tw/v1/exchangeReport/STOCK_DAY_ALL';
export const historicalPage='https://accessibility.twse.com.tw/zh/trading/historical/stock-day.html';
const MAX=20000;
export function parseCSV(text){
 text=text.replace(/^\uFEFF/,'');let rows=[],row=[],val='',quoted=false,closed=false;
 const field=()=>{if(row.length>=100)throw Error('Too many columns');row.push(val.trim());val='';closed=false};const line=()=>{field();if(row.some(Boolean)){if(rows.length>=MAX+100)throw Error('Too many rows');rows.push(row);}row=[]};
 for(let i=0;i<text.length;i++){const c=text[i];if(quoted){if(c==='"'){if(text[i+1]==='"'){val+='"';i++}else{quoted=false;closed=true}}else val+=c;continue}
 if(closed&&!/[\r\n, \t]/.test(c))throw Error('Malformed CSV quotation');
 if(c==='"'){if(val.trim()||closed)throw Error('Unexpected quote');quoted=true}else if(c===',')field();else if(c==='\n'||c==='\r'){if(c==='\r'&&text[i+1]==='\n')i++;line()}else val+=c}
 if(quoted)throw Error('Unclosed CSV quote');if(row.length||val||closed)line();if(rows.length>MAX+100)throw Error('Too many rows');return rows;
}
export function dateISO(raw){
 const s=String(raw).trim();let m=s.match(/^(\d{3,4})[-/](\d{1,2})[-/](\d{1,2})$/),y,mo,d;
 if(m){y=+m[1]+(m[1].length===3?1911:0);mo=+m[2];d=+m[3]}
 else if((m=s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/))){y=+m[3];mo=+m[1];d=+m[2]}
 else if(/^\d{7,8}$/.test(s)){y=+s.slice(0,-4)+(s.length===7?1911:0);mo=+s.slice(-4,-2);d=+s.slice(-2)}
 else throw Error('Unsupported date: '+s);
 const iso=[y,String(mo).padStart(2,'0'),String(d).padStart(2,'0')].join('-');
 if(y<1900||y>2100||Number.isNaN(Date.parse(iso))||new Date(iso).toISOString().slice(0,10)!==iso)throw Error('Invalid date: '+s);
 return iso;
}
function price(raw){const s=String(raw??'').trim().replace(/^\$\s*/,'').replaceAll(',','');if(!/^\d+(?:\.\d+)?$/.test(s)||!Number.isFinite(+s)||+s<=0||+s>1e9)throw Error('Invalid positive closing price: '+raw);return +s}
function row(symbol,basis,date,close,source){
 if(!Object.hasOwn(instruments,symbol)||!['close','adjusted'].includes(basis)||typeof source!=='string'||!source.trim()||source.length>500)throw Error('Invalid instrument, price basis, or source');
 return {symbol,basis,date:dateISO(date),close:price(close),source:source.trim()};
}
const canon=s=>s.toLowerCase().replace(/[\s_\-\/]/g,'');
export function importCSV(text,{symbol,basis,source}){
 if(!Object.hasOwn(instruments,symbol))throw Error('Select an instrument');
 const rows=parseCSV(text);const hi=rows.findIndex(r=>r.some(h=>['date','日期'].includes(canon(h)))&&r.some(h=>['close','closelast','adjclose','adjustedclose','收盤價'].includes(canon(h))));
 if(hi<0)throw Error('Missing Date and Close columns');
 const title=rows.slice(0,hi).flat().join(' '),titleCode=title.match(/\b(\d{4})\b/);
 if(/各日成交資訊/.test(title)&&titleCode&&symbol!==titleCode[1]+'.TW')throw Error('TWSE report symbol does not match selected instrument');
 const headers=rows[hi].map(canon),di=headers.findIndex(h=>h==='date'||h==='日期'),ci=headers.findIndex(h=>basis==='adjusted'?['adjclose','adjustedclose'].includes(h):['close','closelast','收盤價'].includes(h)),si=headers.findIndex(h=>['證券代號','股票代號','symbol','ticker'].includes(h));
 if(ci<0)throw Error('Selected price basis is unavailable in CSV');
 const found=[];
 for(const r of rows.slice(hi+1)){
  if(!r.some(Boolean))continue;
  if(/^說明|^備註|^符號說明|^註[:：]|^\d+\.\s*符號/.test(r[0]))break;
  if(si>=0&&r[si]!==symbol&&r[si]!==symbol.replace('.TW',''))continue;
  if(r.length!==headers.length)throw Error('Invalid CSV row length');
  found.push(row(symbol,basis,r[di],r[ci],source));
 }
 if(!found.length)throw Error('No data for selected symbol');
 return merge([],found);
}
export function importDailyJSON(payload){
 if(!Array.isArray(payload)||payload.length>10000)throw Error('Expected TWSE daily JSON array');
 const selected=payload.filter(r=>['2330','2303'].includes(String(r.Code)));
 if(selected.length!==2||new Set(selected.map(r=>r.Code)).size!==2)throw Error('TWSE response is missing or duplicates target symbols');
 const rows=selected.map(r=>row(r.Code+'.TW','close',r.Date,r.ClosingPrice,dailyURL));
 if(new Set(rows.map(r=>r.date)).size!==1)throw Error('TWSE daily response dates disagree');
 return rows;
}
export function merge(existing,incoming){
 if(!Array.isArray(existing)||!Array.isArray(incoming)||existing.length+incoming.length>MAX*2)throw Error('Too many observations');
 const map=new Map();
 for(const raw of [...existing,...incoming]){const r=row(raw.symbol,raw.basis,raw.date,raw.close,raw.source);const key=[r.symbol,r.basis,r.date].join('|');if(map.has(key)&&map.get(key).close!==r.close)throw Error('Conflicting price: '+key+'; remove the instrument/basis before replacing it');if(!map.has(key))map.set(key,r)}
 if(map.size>MAX)throw Error('Maximum 20,000 observations');
 return [...map.values()].sort((a,b)=>a.symbol.localeCompare(b.symbol)||a.basis.localeCompare(b.basis)||a.date.localeCompare(b.date));
}
export function select(rows,{symbol,basis,from='',to=''}){
 if(from){from=dateISO(from)}if(to){to=dateISO(to)}if(from&&to&&from>to)throw Error('Start date must not be after end date');
 return rows.filter(r=>r.symbol===symbol&&r.basis===basis&&(!from||r.date>=from)&&(!to||r.date<=to)).sort((a,b)=>a.date.localeCompare(b.date));
}
export function calculate(series){
 if(!series.length)return null;
 let peak=series[0].close,maxDrawdown=0,returns=[];
 const arr=series.map((r,i)=>{const ret=i?r.close/series[i-1].close-1:null;if(ret!==null)returns.push(ret);peak=Math.max(peak,r.close);const drawdown=r.close/peak-1;maxDrawdown=Math.min(maxDrawdown,drawdown);const ma=n=>i+1>=n?series.slice(i+1-n,i+1).reduce((s,p)=>s+p.close,0)/n:null;
 return {...r,ret,drawdown,ma20:ma(20),ma50:ma(50),ma200:ma(200)}});
 const mean=returns.length?returns.reduce((a,b)=>a+b,0)/returns.length:0;
 const volatility=returns.length>1?Math.sqrt(returns.reduce((s,r)=>s+(r-mean)**2,0)/(returns.length-1))*Math.sqrt(252):null;
 const total=arr.length>1?arr.at(-1).close/arr[0].close-1:null;
 const trailing=n=>arr.length>n?arr.at(-1).close/arr.at(-1-n).close-1:null;
 return {rows:arr,count:arr.length,total,volatility,maxDrawdown:arr.length>1?maxDrawdown:null,last:arr.at(-1),week:trailing(5),month:trailing(21)};
}
export function compare(seriesBySymbol){
 const entries=Object.entries(seriesBySymbol);if(!entries.length)return {dates:[],lines:[]};
 const maps=entries.map(([s,rows])=>[s,new Map(rows.map(r=>[r.date,r.close]))]);
 const dates=[...maps[0][1].keys()].filter(d=>maps.every(([,m])=>m.has(d))).sort();
 if(dates.length<2)return {dates,lines:[]};
 return {dates,lines:maps.map(([symbol,m])=>({symbol,values:dates.map(d=>100*(m.get(d)/m.get(dates[0])-1))}))};
}
const q=v=>'"'+String(v??'').replaceAll('"','""')+'"';
function safe(v){const s=String(v??'');return /^[\s\u0000-\u001f\u007f]*[=+\-@＝＋－＠]|^[\s]*[\u0000-\u001f\u007f]/.test(s)?"'"+s:s}
export function analysisCSV(result){
 const h=['symbol','currency','price_basis','date','close','daily_return_pct','drawdown_pct','ma20','ma50','ma200','source'];
 return [h,...result.rows.map(r=>[r.symbol,instruments[r.symbol].currency,r.basis,r.date,r.close,r.ret===null?'':r.ret*100,r.drawdown*100,r.ma20,r.ma50,r.ma200,safe(r.source)])].map(r=>r.map(q).join(',')).join('\r\n')+'\r\n';
}

// Limit the actual decompressed bytes, not just the advertised Content-Length.
export async function readDailyResponse(response,max=5_000_000){
 if(!response.ok)throw Error('TWSE HTTP '+response.status+'; use official CSV download instead.');
 const size=response.headers.get('content-length');
 if(size!==null&&Number(size)>max)throw Error('TWSE response too large');
 if(!response.body)throw Error('TWSE response has no body');
 const reader=response.body.getReader(),decoder=new TextDecoder('utf-8',{fatal:true});
 let text='',total=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>max)throw Error('TWSE response too large');text+=decoder.decode(value,{stream:true})}text+=decoder.decode();return importDailyJSON(JSON.parse(text));}
 catch(e){await reader.cancel().catch(()=>{});throw e;}finally{reader.releaseLock()}
}
