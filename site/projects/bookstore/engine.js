export const currencies=['TWD','AUD','USD','CAD','JPY','EUR','GBP'];
const maxEvents=20000, maxQty=10000000, maxCost=1000000000;
const text=(v,label,max=200,optional=false)=>{if(typeof v!=='string'||v.trim().length>max||(!optional&&!v.trim()))throw Error('Invalid '+label);return v.trim()};
const integer=(v,label,lo,hi)=>{if(typeof v!=='number'||!Number.isSafeInteger(v)||v<lo||v>hi)throw Error('Invalid '+label);return v};
export const sku=v=>{const s=text(v,'SKU',40).toUpperCase();if(!/^[A-Z0-9][A-Z0-9._-]*$/.test(s))throw Error('SKU: use letters, digits, dots, hyphens or underscores');return s};
export function cents(v,currency='AUD'){
 const s=String(v).trim();if(!/^\d+(?:\.\d{1,2})?$/.test(s))throw Error('Invalid unit cost');
 const [a,b='']=s.split('.'),n=Number(a)*100+Number(b.padEnd(2,'0'));if(currency==='JPY'||currency==='TWD'){/* fractional unit values are allowed for costs */}return integer(n,'unit cost',0,maxCost);
}
function metadata(v){
 return {title:text(v.title,'title'),author:text(v.author,'author'),publisher:text(v.publisher??'','publisher',160,true),year:integer(v.year,'publication year',0,2100),pages:integer(v.pages,'pages',0,100000),costCents:integer(v.costCents,'unit cost',0,maxCost),reorder:integer(v.reorder,'reorder level',0,maxQty)};
}
export function create(currency='AUD'){
 if(!currencies.includes(currency))throw Error('Unsupported currency');
 return {schema:1,currency,events:[]};
}
function eventTime(v){if(typeof v!=='string'||!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(v)||!Number.isFinite(Date.parse(v))||new Date(v).toISOString()!==v)throw Error('Invalid event timestamp');return v}
function apply(map,event){
 const id=sku(event.sku),old=map.get(id);
 switch(event.type){
 case 'ADD':{if(old)throw Error('SKU already exists: '+id);const info=metadata(event.meta);map.set(id,{sku:id,...info,qty:0,archived:false});break}
 case 'EDIT':{if(!old||old.archived)throw Error('Active SKU not found: '+id);map.set(id,{...old,...metadata(event.meta)});break}
 case 'RECEIVE':case 'ISSUE':{
  if(!old||old.archived)throw Error('Active SKU not found: '+id);
  const qty=integer(event.qty,'movement quantity',1,maxQty);text(event.note,'movement note',300);
  const next=old.qty+(event.type==='RECEIVE'?qty:-qty);
  if(next<0)throw Error('Insufficient stock: '+id);integer(next,'stock balance',0,maxQty);
  map.set(id,{...old,qty:next});break}
 case 'ARCHIVE':if(!old||old.archived||old.qty!==0)throw Error('Only active zero-stock items can be archived');map.set(id,{...old,archived:true});break;
 case 'RESTORE':if(!old||!old.archived)throw Error('Archived SKU not found');map.set(id,{...old,archived:false});break;
 default:throw Error('Unknown event type');
 }
 return map.get(id).qty;
}
export function replay(state){
 if(!state||state.schema!==1||!currencies.includes(state.currency)||!Array.isArray(state.events)||state.events.length>maxEvents)throw Error('Invalid inventory workspace');
 const map=new Map(),ledger=[];
 for(let i=0;i<state.events.length;i++){
  const e=state.events[i];if(!e||e.seq!==i+1)throw Error('Invalid event sequence');eventTime(e.at);
  const qty=apply(map,e);ledger.push({seq:e.seq,at:e.at,sku:sku(e.sku),type:e.type,quantity:['RECEIVE','ISSUE'].includes(e.type)?e.qty:0,balance:qty,note:e.note??''});
 }
 return {items:[...map.values()],ledger};
}
export function transact(state,actions,now=new Date().toISOString()){
 eventTime(now);if(!Array.isArray(actions)||!actions.length||state.events.length+actions.length>maxEvents)throw Error('Invalid batch or event limit exceeded');
 const {items}=replay(state),map=new Map(items.map(i=>[i.sku,i])),events=[];
 for(const a of actions){const e={seq:state.events.length+events.length+1,at:now,type:a.type,sku:sku(a.sku)};
  if(['ADD','EDIT'].includes(a.type))e.meta=metadata(a.meta);
  if(['RECEIVE','ISSUE'].includes(a.type)){e.qty=integer(a.qty,'movement quantity',1,maxQty);e.note=text(a.note,'movement note',300)}
  apply(map,e);events.push(e);
 }
 return {...state,events:[...state.events,...events]};
}
export function addBook(state,id,meta,opening=0,now){
 integer(opening,'opening stock',0,maxQty);
 return transact(state,[{type:'ADD',sku:id,meta},...(opening?[{type:'RECEIVE',sku:id,qty:opening,note:'Opening balance'}]:[])],now);
}
export function filter(items,{query='',status='active'}={}){
 const q=String(query).toLocaleLowerCase().trim();
 return items.filter(i=>(status==='all'||(status==='archived'?i.archived:!i.archived&&(status!=='low'||i.qty<=i.reorder)))&&[i.sku,i.title,i.author,i.publisher].some(x=>x.toLocaleLowerCase().includes(q))).sort((a,b)=>a.sku.localeCompare(b.sku));
}
export function summarize(items){
 const active=items.filter(i=>!i.archived),units=active.reduce((s,i)=>s+i.qty,0),valueCents=active.reduce((s,i)=>s+BigInt(i.costCents)*BigInt(i.qty),0n);
 return {active:active.length,units,low:active.filter(i=>i.qty<=i.reorder).length,valueCents:valueCents.toString()};
}
export function amount(c){const n=BigInt(c);return (n/100n).toString()+'.'+(n%100n).toString().padStart(2,'0')}
function quote(v){let s=String(v??'');if(typeof v==='string'&&/^[\s\u0000-\u001f\u007f]*[=+\-@＝＋－＠]|^[\s]*[\u0000-\u001f\u007f]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"'}
const csv=rows=>rows.map(r=>r.map(quote).join(',')).join('\r\n')+'\r\n';
export function catalogCSV(items,currency){return csv([['sku','title','author','publisher','publication_year','pages','currency','unit_cost','quantity','reorder_level','archived'],...items.map(i=>[i.sku,i.title,i.author,i.publisher,i.year,i.pages,currency,amount(i.costCents),i.qty,i.reorder,i.archived])])}
export function ledgerCSV(ledger){return csv([['sequence','timestamp_utc','sku','action','quantity','balance','note'],...ledger.map(e=>[e.seq,e.at,e.sku,e.type,e.quantity,e.balance,e.note])])}
export const template='sku,title,author,publisher,publication_year,pages,unit_cost,reorder_level,opening_quantity\r\n';
function csvRows(raw){
 let rows=[],line=[],v='',q=false,closed=false;const push=()=>{if(line.length>=9)throw Error('Invalid CSV column count');line.push(v.trim());v='';closed=false},end=()=>{push();if(line.some(Boolean)){if(rows.length>=1001)throw Error('Maximum 1,000 data rows');rows.push(line);}line=[]};
 const s=raw.replace(/^\uFEFF/,'');for(let i=0;i<s.length;i++){const c=s[i];if(q){if(c==='"'){if(s[i+1]==='"'){v+='"';i++}else{q=false;closed=true}}else v+=c;continue}if(closed&&!/[ ,\t\r\n]/.test(c))throw Error('Malformed CSV quote');if(c==='"'){if(v.trim()||closed)throw Error('Unexpected CSV quote');q=true}else if(c===',')push();else if(c==='\r'||c==='\n'){if(c==='\r'&&s[i+1]==='\n')i++;end()}else v+=c}
 if(q)throw Error('Unclosed CSV quote');if(line.length||v||closed)end();return rows;
}
const count=(s,label,lo,hi)=>{if(!/^\d+$/.test(String(s)))throw Error('Invalid '+label);return integer(Number(s),label,lo,hi)};
export function importCatalog(state,raw,now){
 const rows=csvRows(raw),header=template.trim().split(',');
 if(!rows.length||rows[0].join(',')!==header.join(',')||rows.length<2||rows.length>1001)throw Error('Use provided template; 1–1,000 data rows required');
 const actions=[];
 for(const r of rows.slice(1)){if(r.length!==header.length)throw Error('Invalid CSV column count');const [id,title,author,publisher,year,pages,cost,reorder,opening]=r;
 actions.push({type:'ADD',sku:id,meta:{title,author,publisher,year:count(year,'year',0,2100),pages:count(pages,'pages',0,100000),costCents:cents(cost),reorder:count(reorder,'reorder',0,maxQty)}});
 const qty=count(opening,'opening quantity',0,maxQty);if(qty)actions.push({type:'RECEIVE',sku:id,qty,note:'CSV opening balance'});
 }
 return transact(state,actions,now);
}
