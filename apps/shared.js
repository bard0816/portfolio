export const txt=(v,name,max=200)=>{if(typeof v!=='string'||!v.trim()||v.trim().length>max)throw Error('Invalid '+name);return v.trim()};
export const optional=(v,max=200)=>v===''?'':txt(v,'optional text',max);
export function date(v,optional=false){if(optional&&v==='')return '';if(typeof v!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(v)||!Number.isFinite(Date.parse(v))||new Date(v).toISOString().slice(0,10)!==v)throw Error('Invalid calendar date');return v}
export function today(d=new Date()){return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
export function integer(v,name,min,max){if(!Number.isSafeInteger(v)||v<min||v>max)throw Error('Invalid '+name);return v}
export function unique(rows,key){const set=new Set();for(const r of rows){if(set.has(r[key]))throw Error('Duplicate '+key);set.add(r[key])}}
export const nextId=(rows)=>Math.max(0,...rows.map(r=>r.id))+1;
export function csv(rows){return '\uFEFF'+rows.map(r=>r.map(v=>{let s=String(v??'');if(typeof v==='string'&&/^[\s\u0000-\u001f\u007f]*[=+\-@＝＋－＠]|^[\s]*[\u0000-\u001f\u007f]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"'}).join(',')).join('\r\n')+'\r\n'}
export function storage(env,key,initial,validate){
 let raw,state,blocked=false,error='';
 try{raw=env.localStorage.getItem(key);state=raw===null?initial():JSON.parse(raw);validate(state)}catch(e){state=initial();blocked=true;error='Stored workspace unavailable: '+e.message}
 return {get state(){return state},get blocked(){return blocked},get error(){return error},commit(next,restore=false){validate(next);if(blocked&&!restore)throw Error('Restore a valid backup before editing');if(!restore&&env.localStorage.getItem(key)!==raw)throw Error('Workspace changed in another tab. Reload first.');const serialized=JSON.stringify(next);env.localStorage.setItem(key,serialized);raw=serialized;state=next;blocked=false;error='';}}
}
export function ui(doc,env){
 const $=id=>doc.getElementById(id),el=(tag,text,cls)=>{const n=doc.createElement(tag);if(text!==undefined)n.textContent=String(text);if(cls)n.className=cls;return n};
 const status=(s,error=false)=>{$('status').textContent=s;$('status').className='status'+(error?' error':'')};
 const download=(name,data,type)=>{const url=env.URL.createObjectURL(new env.Blob([data],{type}));const a=el('a');a.href=url;a.download=name;doc.body.append(a);a.click();a.remove();env.setTimeout(()=>env.URL.revokeObjectURL(url),1000)};
 const button=(label,f)=>{const n=el('button',label);n.type='button';n.addEventListener('click',()=>{try{f()}catch(e){status(e.message,true)}});return n};
 const opt=(target,value,label)=>{const n=el('option',label);n.value=String(value);target.append(n)};
 return {$,el,status,download,button,opt};
}
