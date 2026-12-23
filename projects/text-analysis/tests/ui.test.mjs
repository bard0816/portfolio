import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {mount} from '../dist/app.js';
class Element{
 constructor(tag){this.tag=tag;this.children=[];this.events={};this.value='';this.checked=false;this.hidden=false;this.disabled=false;this.style={};this._text=''}
 set textContent(v){this._text=String(v);this.children=[]}get textContent(){return this._text+this.children.map(c=>typeof c==='string'?c:c.textContent).join('')}
 append(...nodes){for(const n of nodes){if(typeof n==='object')n.parent=this;this.children.push(n)}}
 replaceChildren(...nodes){this._text='';this.children=[];this.append(...nodes)}
 remove(){this.parent.children=this.parent.children.filter(x=>x!==this)}
 addEventListener(k,f){this.events[k]=f}
 click(){if(this.tag==='a')downloads.push({url:this.href,name:this.download});else if(!this.disabled)return this.events.click?.()}
 scrollIntoView(){this.scrolled=true}
}
let downloads=[];
function fixture(){
 const html=readFileSync('dist/index.html','utf8'),nodes=new Map();for(const m of html.matchAll(/<([a-z]+)[^>]*\bid="([^"]+)"[^>]*>/gi))nodes.set(m[2],new Element(m[1]));
 const $=id=>{assert(nodes.has(id),'Missing ID '+id);return nodes.get(id)},doc={getElementById:$,createElement:t=>new Element(t),createTextNode:t=>String(t),body:new Element('body')};
 const blobs=new Map(),env={Blob,URL:{createObjectURL(b){const u='mock:'+blobs.size;blobs.set(u,b);return u},revokeObjectURL(){}},setTimeout(){}};
 downloads=[];return {$,blobs,app:mount(doc,env)};
}
const fake=(name,data)=>({name,size:data.length,arrayBuffer:async()=>new TextEncoder().encode(data).buffer});
test('web flow: paste multilingual text, run analysis, filter frequency, drill down, export and invalidate stale results',async()=>{const {$,app,blobs}=fixture();assert($('output').hidden);$('text').value='我喜歡學習中文。我喜歡學習日文。';$('text').events.input();$('locale').value='zh-TW';$('locale').events.change();$('analyze').click();assert.equal(app.result.summary.words,8);assert(!$('output').hidden);$('filter').value='喜歡';$('filter').events.input();assert.equal($('freq-rows').children.length,1);$('freq-export').click();assert((await blobs.get(downloads[0].url).text()).includes('喜歡'));$('freq-rows').children[0].children[3].children[0].click();assert.equal(app.hits.length,2);assert($('hits').children[0].children.some(x=>x.tag==='mark'));$('hits-export').click();assert.equal(downloads[1].name,'text-concordance.csv');$('report').click();assert.equal(JSON.parse(await blobs.get(downloads[2].url).text()).summary.words,8);$('text').value='new';$('text').events.input();assert($('output').hidden&&$('report').disabled);assert.equal(app.result,null)});
test('web file import, invalid file preserves document, query and filter errors, clear',async()=>{const {$,app}=fixture();$('file').files=[fake('japanese.txt','猫が好きです。犬も好きです。')];await $('file').events.change();$('locale').value='ja';$('analyze').click();assert.equal(app.result.summary.words,8);$('file').files=[fake('bad.pdf','not text')];await $('file').events.change();assert($('status').className.includes('error'));assert.equal(app.result.summary.words,8);$('query').value='x';$('find').click();assert.equal(app.hits.length,0);assert($('hits-export').disabled);$('query').value='好き';$('find').click();assert.equal(app.hits.length,2);$('query').value='猫';$('query').events.input();assert($('hits-export').disabled);$('clear').click();assert.equal($('text').value,'');assert($('output').hidden)});
test('frequency and concordance pagination, case and stop-word changes invalidate analysis',()=>{const {$,app}=fixture();$('text').value=Array.from({length:60},(_,i)=>'word'+i).join(' ')+' '+('hello '.repeat(60));$('analyze').click();assert.equal($('freq-rows').children.length,50);$('freq-next').click();assert.equal($('freq-rows').children.length,11);$('query').value='hello';$('find').click();assert.equal($('hits').children.length,50);$('hits-next').click();assert.equal($('hits').children.length,10);$('stop').value='hello';$('stop').events.input();assert.equal(app.result,null);$('analyze').click();assert.equal(app.result.summary.filteredWords,60)});
