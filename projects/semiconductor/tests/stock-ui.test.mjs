import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {mount} from '../dist/stocks-app.js';
class Element{
 constructor(tag){this.tag=tag;this.children=[];this.events={};this.value='';this.checked=false;this.hidden=false;this.disabled=false;this.style={};this._text='';this.width=1000;this.height=400;this.draws=0}
 get textContent(){return this._text+this.children.map(c=>typeof c==='string'?c:c.textContent).join('')}
 set textContent(t){this._text=String(t);this.children=[]}
 append(...nodes){for(const n of nodes){if(typeof n==='object')n.parent=this;this.children.push(n)}}
 replaceChildren(...nodes){this._text='';this.children=[];this.append(...nodes)}
 remove(){this.parent.children=this.parent.children.filter(x=>x!==this)}
 addEventListener(k,f){this.events[k]=f}
 click(){if(this.tag==='a')downloads.push({url:this.href,name:this.download});else return this.events.click?.()}
 getContext(){return new Proxy({}, {get:(_,k)=>()=>{if(k==='stroke')this.draws++},set:()=>true})}
}
let downloads=[];
function fixture(){
 const html=readFileSync('dist/stocks.html','utf8'),nodes=new Map();for(const m of html.matchAll(/<([a-z]+)[^>]*\bid="([^"]+)"[^>]*>/gi))nodes.set(m[2],new Element(m[1]));
 const $=k=>{assert(nodes.has(k),'missing '+k);return nodes.get(k)},doc={getElementById:$,createElement:t=>new Element(t),createTextNode:t=>String(t),body:new Element('body')};
 const blobs=new Map(),storage=new Map(),env={Blob,AbortSignal,URL:{createObjectURL(b){const k='mock:'+blobs.size;blobs.set(k,b);return k},revokeObjectURL(){}},localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},setTimeout(){},confirm:()=>true,fetch:async()=>new Response(JSON.stringify([{Code:'2330',Date:'1140105',ClosingPrice:'105'},{Code:'2303',Date:'1140105',ClosingPrice:'50'}]))};
 downloads=[];return {$,env,blobs,storage,app:mount(doc,env)};
}
const fake=(name,text)=>({name,size:text.length,arrayBuffer:async()=>new TextEncoder().encode(text).buffer,text:async()=>text});
test('stock UI import, date filter, chart, export, backup, clear, restore and error flow',async()=>{const {$,app,blobs}=fixture();assert($('export').disabled);$('files').files=[fake('history.csv','Date,Close\n2025-01-02,100\n2025-01-03,110\n2025-01-06,99')];await $('import').click();assert.equal(app.records.length,3);assert.equal($('price-rows').children.length,3);assert($('price-chart').draws>0);assert($('metrics').textContent.includes('-1.00%'));$('from').value='2025-01-03';$('from').events.change();assert.equal(app.current.count,2);$('export').click();assert(downloads[0].name.endsWith('.csv'));assert((await blobs.get(downloads[0].url).text()).includes('history.csv'));$('backup').click();const backup=await blobs.get(downloads[1].url).text();$('clear').click();assert.equal(app.records.length,0);$('restore').files=[fake('backup.json',backup)];await $('restore').events.change();assert.equal(app.records.length,3);$('files').files=[fake('bad.csv','date,Close\ninvalid,0')];await $('import').click();assert.equal(app.records.length,3);assert($('status').className.includes('error'));$('remove').click();assert.equal(app.records.length,0)});
test('stock UI multi-company comparison and mocked daily API success/failure',async()=>{const {$,app,env}=fixture();for(const [sym,prices] of [['2330.TW','100\n'],['2303.TW','50\n']]){$('import-symbol').value=sym;$('files').files=[fake('history.csv','Date,Close\n2025-01-02,'+prices+'2025-01-03,60')];await $('import').click()}const choices=$('compare-choices').children.map(l=>l.children[0]);for(const c of choices.filter(c=>['2330.TW','2303.TW'].includes(c.value)))c.checked=true;choices[0].events.change();assert($('compare-status').textContent.includes('2 common dates'));assert($('compare-chart').draws>0);await $('daily').click();assert.equal(app.records.length,6);assert($('status').textContent.includes('2025-01-05'));env.fetch=async()=>{throw new TypeError('network unavailable')};await $('daily').click();assert.equal(app.records.length,6);assert($('status').textContent.includes('CSV download'))});
