import {SearchWorkspace,LIMITS,resultsCSV} from './engine.js';
const $=id=>document.getElementById(id), workspace=new SearchWorkspace();
let rows=[],busy=false,ran=false;
const el=(tag,text,cls)=>{let n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n};
function status(text,error=false){$('status').textContent=text;$('status').classList.toggle('error',error)}
function download(name,data,type){const url=URL.createObjectURL(new Blob([data],{type})),a=el('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)}
function invalidate(){rows=[];ran=false;$('results').replaceChildren();$('summary').textContent=workspace.documents.length?'Enter search terms to search this workspace.':'No documents indexed.';$('export').disabled=true}
function open(name){const d=workspace.documents.find(d=>d.name===name);if(!d)return;$('view-title').textContent=d.name;$('view-body').textContent=d.text;$('viewer').showModal()}
function render(){const docs=$('docs');docs.replaceChildren();$('count').textContent=workspace.documents.length+' indexed document(s)';
 for(const d of workspace.documents){let li=el('li',undefined,'row'),col=el('div'),name=el('strong',d.name);col.append(name,el('div',(new TextEncoder().encode(d.text).length/1024).toFixed(1)+' KB','meta'));let actions=el('div',undefined,'toolbar'),view=el('button','Open'),remove=el('button','Remove');view.onclick=()=>open(d.name);remove.onclick=()=>{workspace.remove(d.name);invalidate();render();status('Removed '+d.name)};actions.append(view,remove);li.append(col,actions);docs.append(li)}
 $('save').disabled=!workspace.documents.length;$('clear').disabled=!workspace.documents.length;$('query').disabled=!workspace.documents.length;
 $('form').querySelector('[type=submit]').disabled=!workspace.documents.length;
}
function search(){try{const q=$('query').value.trim();if(!q)throw Error('Enter search terms.');rows=workspace.search(q,$('mode').value);ran=true;$('results').replaceChildren();$('summary').textContent=rows.length+' matching document(s)';$('export').disabled=!rows.length;
 for(const r of rows){const item=el('article',undefined,'result'),title=el('button',r.name);title.onclick=()=>open(r.name);item.append(title,el('div','BM25 '+r.score.toFixed(3)+' · Matched: '+r.matched.join(', '),'meta'),el('p',r.excerpt));$('results').append(item)}status(rows.length?'Search complete.':'No documents match this query.')}
 catch(e){invalidate();status(e.message,true)}}
$('form').addEventListener('submit',e=>{e.preventDefault();search()});
$('mode').onchange=()=>{if(ran)search()};$('query').oninput=invalidate;
$('files').onchange=async e=>{if(busy)return;let files=[...e.target.files];e.target.value='';if(!files.length)return;busy=true;$('files').disabled=true;$('restore').disabled=true;try{
 if(files.length+workspace.documents.length>LIMITS.documents)throw Error('Maximum 100 documents.');
 const total=files.reduce((s,f)=>s+f.size,0)+workspace.documents.reduce((s,d)=>s+new TextEncoder().encode(d.text).length,0);
 if(total>LIMITS.totalBytes)throw Error('Workspace exceeds 10 MB.');
 const newDocs=[];for(const f of files){if(!/\.(txt|md|csv|json|log)$/i.test(f.name))throw Error('Unsupported file: '+f.name);if(f.size>LIMITS.documentBytes)throw Error('File exceeds 2 MB: '+f.name);newDocs.push({name:f.name,text:new TextDecoder('utf-8',{fatal:true}).decode(await f.arrayBuffer())})}
 workspace.add(newDocs);invalidate();render();status('Indexed '+newDocs.length+' document(s).');
 }catch(err){status('No documents added: '+err.message,true)}finally{busy=false;$('files').disabled=false;$('restore').disabled=false}};
$('clear').onclick=()=>{workspace.clear();invalidate();render();status('Workspace cleared.')};
$('sample').onclick=()=>{try{workspace.add([{name:'example-invoice.md',text:'Illustrative invoice workflow\nVerify supplier reference and amount before approval.'},{name:'example-shipment.txt',text:'Illustrative shipment procedure\nIf a shipment delay occurs, contact the carrier and update the estimated arrival.'},{name:'example-support.txt',text:'Illustrative support escalation\nReport a delay with a ticket number and a description.'}]);invalidate();render();status('Three explicitly fictional example documents added.')}catch(e){status(e.message,true)}};
$('save').onclick=()=>download('search-workspace.json',workspace.dump(),'application/json');
$('restore').onchange=async e=>{if(busy)return;const f=e.target.files[0];e.target.value='';if(!f)return;busy=true;$('files').disabled=true;$('restore').disabled=true;try{if(f.size>65_000_000)throw Error('Workspace file too large.');const raw=await f.text();if(workspace.documents.length&&!confirm('Replace the current workspace with this saved file?'))return;workspace.load(raw);invalidate();render();status('Workspace restored.')}catch(e){status('Restore failed: '+e.message,true)}finally{busy=false;$('files').disabled=false;$('restore').disabled=false}};
$('export').onclick=()=>{if(rows.length)download('search-results.csv',resultsCSV(rows),'text/csv;charset=utf-8')};
$('close').onclick=()=>$('viewer').close();invalidate();render();
