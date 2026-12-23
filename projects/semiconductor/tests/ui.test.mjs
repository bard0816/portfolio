import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {mount} from '../dist/app.js';
class Element{
 constructor(tag){this.tag=tag;this.children=[];this.events={};this.value='';this.checked=false;this.hidden=false;this.disabled=false;this.style={};this._text='';this.attrs={}}
 get textContent(){return this._text+this.children.map(c=>typeof c==='string'?c:c.textContent).join('')}
 set textContent(t){this._text=String(t);this.children=[]}
 append(...nodes){for(const n of nodes){if(typeof n==='object')n.parent=this;this.children.push(n)}}
 replaceChildren(...nodes){this._text='';this.children=[];this.append(...nodes)}
 remove(){this.parent.children=this.parent.children.filter(x=>x!==this)}
 addEventListener(k,f){this.events[k]=f}
 setAttribute(k,v){this.attrs[k]=v}
 click(){if(this.tag==='a')downloads.push({url:this.href,name:this.download});else this.events.click?.()}
 scrollIntoView(){this.scrolled=true}
}
let downloads=[];
function fixture(){
 const html=readFileSync('dist/index.html','utf8');const nodes=new Map();for(const m of html.matchAll(/<([a-z]+)[^>]*\bid="([^"]+)"[^>]*>/gi)){const n=new Element(m[1]);nodes.set(m[2],n)}
 const doc={getElementById:k=>{assert(nodes.has(k),'missing ID '+k);return nodes.get(k)},createElement:t=>new Element(t),createTextNode:t=>String(t),body:new Element('body')};
 const objects=new Map();const env={Blob,URL:{createObjectURL(b){const k='mock:'+objects.size;objects.set(k,b);return k},revokeObjectURL(){}},setTimeout(){}};
 const $=k=>nodes.get(k);$('region').value='world';const app=mount(doc,env);downloads=[];
 return {$,app,objects};
}
test('web handlers render actual record table and summary, query and source drilldown',()=>{const {$,app}=fixture();assert.equal($('rows').children.length,41);assert.equal($('record-count').textContent,'41');$('query').value='Singapore';$('query').events.input();assert.equal(app.filtered.length,3);assert.equal($('rows').children.length,3);$('rows').children[0].children[1].children[0].click();assert($('detail').textContent.includes('Singapore'));assert($('detail').scrolled);assert($('detail').children[1].children[3].href.startsWith('https://'))});
test('web company comparison, combined country/stage, plot and reset',()=>{const {$,app}=fixture();const choices=$('companies').children.map(c=>c.children[0]);for(const c of choices.filter(c=>['TSMC','Micron'].includes(c.value)))c.checked=true;choices[0].events.change();$('country').value='Taiwan';$('country').events.change();assert.equal(app.filtered.length,7);$('stage').value='fab';$('stage').events.change();assert.equal(app.filtered.length,4);$('region').value='asia';$('region').events.change();assert($('plot-status').textContent.startsWith('4 of 4'));const marker=$('plot').children.find(c=>c.className==='marker');marker.click();assert($('detail').textContent.includes('TSMC'));$('reset').click();assert.equal(app.filtered.length,41);assert.equal($('region').value,'world');assert(choices.every(c=>!c.checked))});
test('web no matches disables export; non-empty download uses filtered CSV',async()=>{const {$,objects}=fixture();$('query').value='never-match';$('query').events.input();assert($('export').disabled);assert(!$('empty').hidden);$('export').click();assert.equal(downloads.length,0);$('query').value='Singapore';$('query').events.input();$('export').click();assert.equal(downloads[0].name,'semiconductor-footprint.csv');const csv=await objects.get(downloads[0].url).text();assert.equal(csv.trim().split('\r\n').length,4);assert(csv.includes('https://'));assert(!csv.includes('Shanghai'))});
