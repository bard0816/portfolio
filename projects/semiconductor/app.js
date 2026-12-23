import {catalog,sources,stages} from './catalog.js';
import {filter,summarize,cluster,project,regions,csv,validate} from './engine.js';
export function mount(doc=document,env=globalThis){
 validate();
 const $=id=>doc.getElementById(id);
 const el=(tag,text,cls)=>{const n=doc.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n};
 const option=(select,value,label)=>{const n=el('option',label);n.value=value;select.append(n)};
 const choices=[];
 for(const company of [...new Set(catalog.map(r=>r.company))].sort()){const label=el('label');const input=el('input');input.type='checkbox';input.value=company;label.append(input,doc.createTextNode(' '+company));$('companies').append(label);choices.push(input);input.addEventListener('change',render)}
 for(const country of [...new Set(catalog.map(r=>r.country))].sort())option($('country'),country,country);
 for(const [key,name] of Object.entries(stages))option($('stage'),key,name);
 let shown=[];
 function details(rows){
  const target=$('detail');target.replaceChildren(el('h3',rows.map(r=>r.city).filter((s,i,a)=>a.indexOf(s)===i).join(' / ')));
  for(const r of rows){
   const block=el('div',undefined,'result');block.append(el('strong',r.company+' — '+r.city+', '+r.country),el('p',stages[r.stage]+' · Approximate '+r.precision+' coordinates: '+r.lat.toFixed(1)+', '+r.lon.toFixed(1)),el('p',sources[r.source].scope));
   const a=el('a',sources[r.source].name);a.href=sources[r.source].url;a.target='_blank';a.rel='noopener noreferrer';block.append(a,el('p','Source checked: '+r.checked,'meta'));const sym={TSMC:'2330.TW',UMC:'2303.TW',Intel:'INTC',Micron:'MU',GlobalFoundries:'GFS'}[r.company];if(sym){const link=el('a','Analyze '+sym+' stock');link.href='stocks.html?symbol='+encodeURIComponent(sym);block.append(link)}target.append(block);
  }
 }
 function bars(target,data,labels={}){
  target.replaceChildren();if(!data.length){target.append(el('p','No matching records'));return}
  const max=Math.max(...data.map(x=>x[1]));for(const [name,count] of data){const row=el('div',undefined,'bar-row');const label=el('span');label.append(el('span',labels[name]||name),el('strong',String(count)));const track=el('div',undefined,'bar');const b=el('b');b.style.width=(100*count/max)+'%';track.append(b);row.append(label,track);target.append(row)}
 }
 function draw(){
  const plot=$('plot');plot.replaceChildren();const bounds=regions[$('region').value]||regions.world;
  const [l,r,b,t]=bounds;
  for(let i=0;i<=4;i++){const x=el('span',Math.round(l+(r-l)*i/4)+'°','axis x');x.style.left=(i*25)+'%';plot.append(x);const y=el('span',Math.round(t-(t-b)*i/4)+'°','axis y');y.style.top=(i*25)+'%';plot.append(y)}
  let count=0;for(const c of cluster(shown)){const p=project(c.lat,c.lon,bounds);if(!p)continue;count+=c.records.length;const mark=el('button',String(c.records.length),'marker');mark.type='button';mark.style.left=p[0]+'%';mark.style.top=p[1]+'%';mark.title=c.records.map(r=>r.company+' — '+r.city).join('; ');mark.setAttribute('aria-label',mark.title);mark.addEventListener('click',()=>details(c.records));plot.append(mark)}
  $('plot-status').textContent=count+' of '+shown.length+' filtered records in this view. Each marker shows its record count; closely spaced markers may overlap. Use the table for individual locations.';
 }
 function render(){
  shown=filter(catalog,{query:$('query').value,companies:choices.filter(c=>c.checked).map(c=>c.value),country:$('country').value,stage:$('stage').value});
  const s=summarize(shown);$('record-count').textContent=String(s.records);$('company-count').textContent=String(s.companies.length);$('location-count').textContent=String(s.locations);
  $('status').textContent=shown.length+' matching records of '+catalog.length;$('export').disabled=!shown.length;$('empty').hidden=!!shown.length;
  $('detail').textContent='Choose a plot marker or a table location to inspect its source.';
  bars($('by-company'),s.companies);bars($('by-country'),s.countries);bars($('by-stage'),s.stages,stages);
  $('rows').replaceChildren();for(const r of shown){const tr=el('tr');const loc=el('td');const button=el('button',r.city,'location-button');button.addEventListener('click',()=>{details([r]);$('detail').scrollIntoView({block:'nearest'})});loc.append(button);const src=el('td');const a=el('a','Official source');a.href=sources[r.source].url;a.target='_blank';a.rel='noopener noreferrer';src.append(a);tr.append(el('td',r.company),loc,el('td',r.country),el('td',stages[r.stage]),src);$('rows').append(tr)}
  draw();
 }
 for(const id of ['query','country','stage'])$(id).addEventListener(id==='query'?'input':'change',render);
 $('region').addEventListener('change',draw);
 $('reset').addEventListener('click',()=>{$('query').value='';$('country').value='';$('stage').value='';$('region').value='world';choices.forEach(c=>c.checked=false);render()});
 $('export').addEventListener('click',()=>{if(!shown.length)return;const url=env.URL.createObjectURL(new env.Blob(['\uFEFF'+csv(shown)],{type:'text/csv;charset=utf-8'}));const a=el('a');a.href=url;a.download='semiconductor-footprint.csv';doc.body.append(a);a.click();a.remove();env.setTimeout(()=>env.URL.revokeObjectURL(url),1000)});
 render();
 return {get filtered(){return [...shown]}};
}
if(typeof document!=='undefined')mount();
