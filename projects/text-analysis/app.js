import {languages,MAX_TEXT,decodeText,analyze,normalize,concordance,frequencyCSV,concordanceCSV,reportJSON} from './engine.js';
const PAGE=50;
export function mount(doc=document,env=globalThis){
 const $=id=>doc.getElementById(id),el=(tag,text,cls)=>{const n=doc.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n};
 let result=null,hits=[],filtered=[],freqPage=0,hitPage=0,source='Pasted text',fileVersion=0,found=false;
 const status=(s,error=false)=>{$('status').textContent=s;$('status').className='status'+(error?' error':'')};
 const download=(name,data,type)=>{const u=env.URL.createObjectURL(new env.Blob([data],{type}));const a=el('a');a.href=u;a.download=name;doc.body.append(a);a.click();a.remove();env.setTimeout(()=>env.URL.revokeObjectURL(u),1000)};
 for(const [key,value] of Object.entries(languages)){const opt=el('option',value);opt.value=key;$('locale').append(opt)}
 $('locale').value='en';$('kind').value='words';$('mode').value='phrase';
 function resetHits(message='Enter a query.'){
  hits=[];hitPage=0;found=false;$('hits-status').textContent=message;$('hits').replaceChildren();$('hits-export').disabled=true;$('hits-prev').disabled=true;$('hits-next').disabled=true;
 }
 function invalidate(message='Text or settings changed. Analyze again.'){result=null;filtered=[];freqPage=0;$('output').hidden=true;$('report').disabled=true;$('freq-export').disabled=true;resetHits();status(message)}
 function renderMetrics(){const s=result.summary;const groups=[['Visible characters (graphemes)',s.graphemes],['Non-whitespace characters',s.nonWhitespace],['Word-like tokens',s.words],['Unique tokens',s.uniqueWords],['Lexical diversity',s.lexicalDiversity===null?'N/A':(s.lexicalDiversity*100).toFixed(1)+'%'],['Sentence segments',s.sentences],['Paragraphs',s.paragraphs],['Tokens after stop words',s.filteredWords]];$('metrics').replaceChildren();for(const [label,value] of groups){const n=el('div',undefined,'metric');n.append(el('b',String(value)),el('span',label));$('metrics').append(n)}}
 function renderFreq(){
  if(!result)return;
  const kind=$('kind').value,q=normalize($('filter').value,result.locale,result.caseSensitive);
  filtered=(result.frequencies[kind]||[]).filter(r=>r.term.includes(q));freqPage=Math.min(freqPage,Math.max(0,Math.ceil(filtered.length/PAGE)-1));$('freq-rows').replaceChildren();
  for(const r of filtered.slice(freqPage*PAGE,(freqPage+1)*PAGE)){const tr=el('tr'),td=el('td'),b=el('button','Find contexts','term-btn');b.type='button';b.addEventListener('click',()=>{$('query').value=r.term;$('mode').value=kind==='characters'?'character':'phrase';find();$('hits-status').scrollIntoView({block:'nearest'})});td.append(b);tr.append(el('td',r.term),el('td',String(r.count)),el('td',r.percent.toFixed(2)+'%'),td);$('freq-rows').append(tr)}
  $('freq-count').textContent=filtered.length+' matching terms · page '+(freqPage+1)+' of '+Math.max(1,Math.ceil(filtered.length/PAGE));$('freq-prev').disabled=freqPage===0;$('freq-next').disabled=(freqPage+1)*PAGE>=filtered.length;$('freq-export').disabled=!filtered.length;
  $('chart').replaceChildren();const max=filtered[0]?.count||1;
  for(const r of filtered.slice(0,10)){const row=el('div',undefined,'chart-row'),track=el('div',undefined,'chart-track'),bar=el('div',undefined,'chart-bar');bar.style.width=(100*r.count/max)+'%';track.append(bar);row.append(el('div',r.term,'chart-term'),track,el('strong',String(r.count)));$('chart').append(row)}
  if(!filtered.length)$('chart').append(el('p','No matching terms.'));
 }
 function renderHits(){
  if(!result||!found)return;
  hitPage=Math.min(hitPage,Math.max(0,Math.ceil(hits.length/PAGE)-1));$('hits').replaceChildren();for(const h of hits.slice(hitPage*PAGE,(hitPage+1)*PAGE)){const row=el('div',undefined,'context');row.append(el('small','Offset '+h.start+' · '),doc.createTextNode(h.left),el('mark',h.match),doc.createTextNode(h.right));$('hits').append(row)}
  $('hits-status').textContent=hits.length+' matches · page '+(hitPage+1)+' of '+Math.max(1,Math.ceil(hits.length/PAGE));$('hits-prev').disabled=hitPage===0;$('hits-next').disabled=(hitPage+1)*PAGE>=hits.length;$('hits-export').disabled=!hits.length;
 }
 function find(){if(!result)return;try{hits=concordance(result,$('query').value,{mode:$('mode').value});found=true;hitPage=0;renderHits()}catch(e){resetHits(e.message)}}
 function doAnalyze(){
  try{result=analyze($('text').value,{locale:$('locale').value,caseSensitive:$('case').checked,stopWords:$('stop').value});$('output').hidden=false;$('report').disabled=false;freqPage=0;$('filter').value='';resetHits();renderMetrics();renderFreq();status('Analyzed '+source+' · '+result.summary.utf16Units.toLocaleString('en-US')+' UTF-16 code units.')}
  catch(e){invalidate(e.message);status(e.message,true)}
 }
 $('text').addEventListener('input',()=>{fileVersion++;source='Edited / pasted text';invalidate()});
 for(const id of ['locale','case'])$(id).addEventListener('change',()=>invalidate());
 $('stop').addEventListener('input',()=>invalidate());
 $('file').addEventListener('change',async()=>{
  const f=$('file').files?.[0];if(!f)return;const version=++fileVersion;
  try{if(!/\.(txt|md)$/i.test(f.name)||f.size>400000)throw Error('Choose a UTF-8 .txt or .md file (maximum 400 KB and '+MAX_TEXT+' code units).');const text=decodeText(await f.arrayBuffer());if(version!==fileVersion)return;$('text').value=text;source=f.name;invalidate('Loaded '+f.name+'. Click Analyze text.')}
  catch(e){if(version===fileVersion)status(e.message+' Existing text was not changed.',true)}
  finally{if(version===fileVersion)$('file').value=''}
 });
 $('clear').addEventListener('click',()=>{fileVersion++;$('text').value='';$('file').value='';$('stop').value='';$('query').value='';source='Pasted text';invalidate('Document cleared.')});
 $('analyze').addEventListener('click',doAnalyze);
 $('kind').addEventListener('change',()=>{freqPage=0;renderFreq()});$('filter').addEventListener('input',()=>{freqPage=0;renderFreq()});
 $('freq-prev').addEventListener('click',()=>{freqPage--;renderFreq()});$('freq-next').addEventListener('click',()=>{freqPage++;renderFreq()});
 $('freq-export').addEventListener('click',()=>{if(result&&filtered.length)download('text-frequency-'+$('kind').value+'.csv','\uFEFF'+frequencyCSV(filtered,$('kind').value),'text/csv;charset=utf-8')});
 $('report').addEventListener('click',()=>{if(result)download('text-analysis.json',reportJSON(result),'application/json')});
 $('find').addEventListener('click',find);$('query').addEventListener('input',()=>resetHits('Query changed. Click Find in context.'));$('mode').addEventListener('change',()=>resetHits('Search type changed. Click Find in context.'));
 $('hits-prev').addEventListener('click',()=>{hitPage--;renderHits()});$('hits-next').addEventListener('click',()=>{hitPage++;renderHits()});
 $('hits-export').addEventListener('click',()=>{if(result&&hits.length)download('text-concordance.csv','\uFEFF'+concordanceCSV(hits),'text/csv;charset=utf-8')});
 invalidate('Enter text or import a file.');return {get result(){return result},get hits(){return [...hits]}};
}
if(typeof document!=='undefined')mount();
