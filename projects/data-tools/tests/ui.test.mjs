import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
class Element{
 constructor(tag='div'){this.tagName=tag;this.children=[];this.events={};this.value='';this.checked=false;this.hidden=false;this.disabled=false;this.style={};this._text='';this.attrs={};this.classes=new Set();this.classList={toggle:(c,on)=>on?this.classes.add(c):this.classes.delete(c)};this.width=740;this.height=440;this.draws=0}
 set textContent(v){this._text=String(v);this.children=[]}get textContent(){return this._text+this.children.map(c=>typeof c==='string'?c:c.textContent).join('')}
 append(...nodes){for(let n of nodes){if(typeof n==='object')n.parent=this;this.children.push(n)}}replaceChildren(...nodes){this._text='';this.children=[];this.append(...nodes)}remove(){this.parent.children=this.parent.children.filter(x=>x!==this)}
 addEventListener(name,fn){this.events[name]=fn}setAttribute(k,v){this.attrs[k]=v}showModal(){this.open=true}close(){this.open=false}
 querySelectorAll(q){let a=[];for(let c of this.children){if(typeof c==='object'){if(q==='input:checked'&&c.tagName==='input'&&c.checked)a.push(c);if(q==='[type=submit]'&&c.type==='submit')a.push(c);a.push(...c.querySelectorAll(q))}}return a}querySelector(q){return this.querySelectorAll(q)[0]||null}
 click(){if(this.tagName==='a'){downloads.push({name:this.download,url:this.href});return}return this.onclick?.()}
 getContext(){return new Proxy({}, {get:(_,k)=>()=>{if(k==='arc')this.draws++},set:()=>true})}
}
let downloads=[],objects=new Map();
function makeDOM(htmlPath){
 const text=fs.readFileSync(htmlPath,'utf8'),nodes=new Map(),re=/<([a-z]+)[^>]*\bid="([^"]+)"[^>]*>/gi;let m;
 while(m=re.exec(text)){const n=new Element(m[1]);n.id=m[2];if(/\bhidden\b/.test(m[0]))n.hidden=true;nodes.set(m[2],n)}
 if(nodes.has('form')){const submit=new Element('button');submit.type='submit';nodes.get('form').append(submit)}
 if(nodes.has('mode'))nodes.get('mode').value='all';
 if(nodes.has('k'))nodes.get('k').value='2';
 globalThis.document={getElementById:k=>{if(!nodes.has(k))throw Error('Markup missing ID: '+k);return nodes.get(k)},createElement:t=>new Element(t),createTextNode:t=>String(t),body:new Element('body')};
 globalThis.confirm=()=>true;globalThis.URL.createObjectURL=b=>{const url='mock:'+objects.size;objects.set(url,b);return url};globalThis.URL.revokeObjectURL=()=>{};
 return nodes;
}
const file=(name,text)=>({name,size:new TextEncoder().encode(text).length,text:async()=>text,arrayBuffer:async()=>new TextEncoder().encode(text).buffer});
const event=(n,files)=>({target:Object.assign(n,{files})});
test('document search UI flow: import, query, view, export, restore, remove, bad file, empty result',async()=>{
 downloads=[];objects.clear();const n=makeDOM('dist/search/index.html');const $=k=>n.get(k);await import('../dist/search/app.js');
 assert($('query').disabled);assert($('export').disabled);
 await $('files').onchange(event($('files'),[file('notes.txt','shipment delay at port'),file('other.md','invoice validation')]));
 assert.equal($('count').textContent,'2 indexed document(s)');assert(!$('query').disabled);
 $('query').value='shipment delay';$('query').oninput();$('form').events.submit({preventDefault(){}});assert.equal($('summary').textContent,'1 matching document(s)');
 $('results').children[0].children[0].click();assert.equal($('view-body').textContent,'shipment delay at port');assert($('viewer').open);$('close').click();
 $('export').click();assert.equal(downloads.at(-1).name,'search-results.csv');assert((await objects.get(downloads.at(-1).url).text()).includes('notes.txt'));
 $('save').click();const name=downloads.at(-1).name,saved=await objects.get(downloads.at(-1).url).text();assert.equal(name,'search-workspace.json');
 await $('files').onchange(event($('files'),[file('bad.pdf','unaccepted')]));assert.equal($('count').textContent,'2 indexed document(s)');assert($('status').classes.has('error'));
 $('clear').click();assert.equal($('count').textContent,'0 indexed document(s)');await $('restore').onchange(event($('restore'),[file(name,saved)]));assert.equal($('count').textContent,'2 indexed document(s)');
 $('query').value='no-such-token';$('form').events.submit({preventDefault(){}});assert.equal($('summary').textContent,'0 matching document(s)');assert($('export').disabled);
 const row=$('docs').children[0];row.children[1].children[1].click();assert.equal($('count').textContent,'1 indexed document(s)');
});
test('segmentation UI flow: own CSV, choose features, run, chart, export, changed settings, clear',async()=>{
 downloads=[];objects.clear();const n=makeDOM('dist/segmentation/index.html');const $=k=>n.get(k);await import('../dist/segmentation/app.js');
 assert($('run').disabled);await $('file').onchange(event($('file'),[file('customers.csv','id,age,spend\nA,20,100\nB,21,105\nC,22,102\nD,60,800\nE,61,810\nF,62,815')]));
 assert(!$('run').disabled);assert($('dataset').textContent.includes('6 rows'));assert.equal($('features').querySelectorAll('input:checked').length,2);$('run').click();assert.equal($('metric-rows').textContent,'6');assert(+ $('metric-sil').textContent>.9);assert(!$('output').hidden);assert.equal($('chart').draws,6);
 $('export').click();assert.equal(downloads.at(-1).name,'customers-segmented.csv');const csv=await objects.get(downloads.at(-1).url).text();assert(csv.includes('"segment"'));assert.equal(csv.split('\r\n').length,7);
 $('k').value='8';$('k').onchange();assert($('output').hidden);$('run').click();assert($('status').classes.has('error'));assert($('export').disabled);
 $('k').value='2';$('k').onchange();$('run').click();assert(!$('output').hidden);
 await $('file').onchange(event($('file'),[file('wrong.csv','x,y\n1')]));assert($('status').classes.has('error'));assert($('dataset').textContent.includes('customers.csv'));
 $('reset').click();assert($('run').disabled&&$('output').hidden);assert.equal($('dataset').textContent,'No dataset loaded.');
});
