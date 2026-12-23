import {create,replay,transact,addBook,currencies,cents,filter,summarize,amount,catalogCSV,ledgerCSV,template,importCatalog} from './engine.js';
const key='bookstore-inventory-v2',pageSize=100;
export function mount(doc=document,env=globalThis){
 const $=id=>doc.getElementById(id),el=(tag,text,cls)=>{const n=doc.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n};
 let state=create(),stored=null,blocked=false,editing=null,catPage=0,logPage=0,visible=[],logs=[],busy=false;
 function status(message,error=false){$('status').textContent=message;$('status').className='status'+(error?' error':'')}
 try{stored=env.localStorage.getItem(key);if(stored!==null){state=JSON.parse(stored);replay(state);status('Saved workspace loaded.')}else status('Empty workspace. Add your first book or import a CSV.')}
 catch(e){state=create();blocked=true;status('Workspace unavailable or corrupt. Restore a verified JSON backup; changes are blocked. '+e.message,true)}
 function commit(next,{restore=false}={}){
  replay(next);
  if(blocked&&!restore)throw Error('Storage locked after load failure. Restore a verified backup.');
  if(env.localStorage.getItem(key)!==stored&&!restore)throw Error('Workspace changed in another tab; reload before editing.');
  const serialized=JSON.stringify(next);env.localStorage.setItem(key,serialized);stored=serialized;state=next;blocked=false;
 }
 function run(fn){try{fn()}catch(e){status(e.message,true)}}
 function download(name,data,type){const u=env.URL.createObjectURL(new env.Blob([data],{type}));const a=el('a');a.href=u;a.download=name;doc.body.append(a);a.click();a.remove();env.setTimeout(()=>env.URL.revokeObjectURL(u),1000)}
 for(const c of currencies){const option=el('option',c);option.value=c;$('currency').append(option)}
 function clearForm(){editing=null;$('form-title').textContent='Add a book';$('sku').disabled=false;$('opening-label').hidden=false;for(const id of ['sku','title','author','publisher'])$(id).value='';for(const id of ['year','pages','cost','reorder','opening'])$(id).value='0'}
 function edit(i){editing=i.sku;$('form-title').textContent='Edit '+i.sku;for(const id of ['sku','title','author','publisher','year','pages','reorder'])$(id).value=String(i[id]);$('cost').value=amount(i.costCents);$('sku').disabled=true;$('opening-label').hidden=true;$('opening').value='0';$('book-form').scrollIntoView({block:'nearest'})}
 function button(label,fn,disabled=false){const b=el('button',label,'row-action');b.type='button';b.disabled=disabled;b.addEventListener('click',()=>run(fn));return b}
 function archive(i){if(!env.confirm((i.archived?'Restore ':'Archive ')+i.sku+'?'))return;commit(transact(state,[{type:i.archived?'RESTORE':'ARCHIVE',sku:i.sku}]));if(editing===i.sku)clearForm();status('Updated '+i.sku);render()}
 function render(){
  const {items,ledger}=replay(state),sum=summarize(items);
  $('active').textContent=String(sum.active);$('units').textContent=String(sum.units);$('low').textContent=String(sum.low);$('value').textContent=state.currency+' '+amount(sum.valueCents);
  $('currency').value=state.currency;$('currency').disabled=!!state.events.length||blocked;$('set-currency').disabled=$('currency').disabled;
  const selected=$('move-sku').value;$('move-sku').replaceChildren();for(const i of filter(items)){const opt=el('option',i.sku+' — '+i.title+' ('+i.qty+')');opt.value=i.sku;$('move-sku').append(opt)}
  const active=filter(items);$('move-sku').value=active.some(i=>i.sku===selected)?selected:active[0]?.sku??'';$('move-save').disabled=!active.length||blocked;
  visible=filter(items,{query:$('search').value,status:$('filter').value||'active'});catPage=Math.min(catPage,Math.max(0,Math.ceil(visible.length/pageSize)-1));$('catalog').replaceChildren();
  for(const i of visible.slice(catPage*pageSize,(catPage+1)*pageSize)){const tr=el('tr'),desc=el('td');desc.append(el('strong',i.title),el('div',i.author,'meta'),el('div',[i.publisher,i.year||'',i.pages?i.pages+' pages':''].filter(Boolean).join(' · '),'meta'));
   const statusText=i.archived?'Archived':i.qty<=i.reorder?'Low stock':'In stock';const actions=el('td');
   if(!i.archived){actions.append(button('Edit',()=>edit(i),blocked),button('Movement',()=>{$('move-sku').value=i.sku;$('move-form').scrollIntoView({block:'nearest'})},blocked))}
   actions.append(button(i.archived?'Restore':'Archive',()=>archive(i),blocked||(!i.archived&&i.qty!==0)));
   tr.append(el('td',i.sku),desc,el('td',state.currency+' '+amount(i.costCents)),el('td',String(i.qty)),el('td',String(i.reorder)),el('td',statusText,!i.archived&&i.qty<=i.reorder?'stock-low':''),actions);$('catalog').append(tr)}
  $('catalog-count').textContent=visible.length+' matching SKUs · page '+(catPage+1)+' of '+Math.max(1,Math.ceil(visible.length/pageSize));$('catalog-prev').disabled=catPage===0;$('catalog-next').disabled=(catPage+1)*pageSize>=visible.length;
  const q=$('ledger-search').value.trim().toUpperCase();logs=ledger.filter(e=>e.sku.includes(q)).reverse();logPage=Math.min(logPage,Math.max(0,Math.ceil(logs.length/pageSize)-1));$('ledger').replaceChildren();
  for(const e of logs.slice(logPage*pageSize,(logPage+1)*pageSize)){const tr=el('tr');for(const v of [e.seq,e.at,e.sku,e.type,e.quantity,e.balance,e.note])tr.append(el('td',String(v)));$('ledger').append(tr)}
  $('ledger-count').textContent=logs.length+' events · page '+(logPage+1)+' of '+Math.max(1,Math.ceil(logs.length/pageSize));$('ledger-prev').disabled=logPage===0;$('ledger-next').disabled=(logPage+1)*pageSize>=logs.length;
  for(const id of ['save-book','import'])$(id).disabled=blocked||busy;$('backup').disabled=blocked;$('catalog-export').disabled=!visible.length||blocked;$('ledger-export').disabled=!logs.length||blocked;
 }
 $('set-currency').addEventListener('click',()=>run(()=>{if(state.events.length)throw Error('Currency is fixed after first event');commit(create($('currency').value));status('Currency set to '+state.currency);render()}));
 $('book-form').addEventListener('submit',e=>{e.preventDefault();run(()=>{const meta={title:$('title').value,author:$('author').value,publisher:$('publisher').value,year:Number($('year').value),pages:Number($('pages').value),costCents:cents($('cost').value),reorder:Number($('reorder').value)};if(['year','pages','reorder'].some(id=>!$(''+id).value.trim())||(!editing&&!$('opening').value.trim()))throw Error('Numeric fields must not be empty');
 const next=editing?transact(state,[{type:'EDIT',sku:editing,meta}]):addBook(state,$('sku').value,meta,Number($('opening').value));commit(next);status(editing?'Book details updated.':'Book added.');clearForm();render()})});
 $('cancel').addEventListener('click',clearForm);
 $('move-form').addEventListener('submit',e=>{e.preventDefault();run(()=>{commit(transact(state,[{type:$('move-type').value,sku:$('move-sku').value,qty:Number($('move-qty').value),note:$('move-note').value}]));$('move-note').value='';$('move-qty').value='1';status('Stock movement recorded.');render()})});
 $('search').addEventListener('input',()=>{catPage=0;render()});$('filter').addEventListener('change',()=>{catPage=0;render()});$('ledger-search').addEventListener('input',()=>{logPage=0;render()});
 for(const [id,fn] of [['catalog-prev',()=>catPage--],['catalog-next',()=>catPage++],['ledger-prev',()=>logPage--],['ledger-next',()=>logPage++]])$(id).addEventListener('click',()=>{fn();render()});
 $('backup').addEventListener('click',()=>download('bookstore-workspace.json',JSON.stringify(state,null,2),'application/json'));
 $('restore').addEventListener('change',async()=>{if(busy)return;busy=true;render();try{const f=$('restore').files?.[0];if(!f)return;if(f.size>20e6)throw Error('Backup too large');const next=JSON.parse(await f.text());replay(next);if(!env.confirm('Replace the entire workspace with this backup? Export existing data first.'))return;commit(next,{restore:true});clearForm();status('Workspace restored.')}catch(e){status(e.message,true)}finally{busy=false;$('restore').value='';render()}});
 $('template').addEventListener('click',()=>download('book-import-template.csv','\uFEFF'+template,'text/csv;charset=utf-8'));
 $('import').addEventListener('click',async()=>{if(busy)return;busy=true;render();try{const f=$('csv-file').files?.[0];if(!f)throw Error('Choose a CSV file');if(f.size>3e6)throw Error('CSV maximum 3 MB');const next=importCatalog(state,await f.text());commit(next);$('csv-file').value='';status('CSV import complete.')}catch(e){status(e.message,true)}finally{busy=false;render()}});
 $('catalog-export').addEventListener('click',()=>download('bookstore-catalog.csv','\uFEFF'+catalogCSV(visible,state.currency),'text/csv;charset=utf-8'));
 $('ledger-export').addEventListener('click',()=>download('bookstore-ledger.csv','\uFEFF'+ledgerCSV(logs),'text/csv;charset=utf-8'));
 clearForm();$('filter').value='active';render();return {get state(){return state}};
}
if(typeof document!=='undefined')mount();
