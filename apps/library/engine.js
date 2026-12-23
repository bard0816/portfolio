import {txt,optional,date,integer,unique,nextId,csv} from '../shared.js';
export const initial=()=>({schema:1,items:[],loans:[]});
const types=['Book','DVD','Magazine'];
export function validate(s){if(!s||s.schema!==1||!Array.isArray(s.items)||!Array.isArray(s.loans)||s.items.length>5000||s.loans.length>15000)throw Error('Invalid catalog');unique(s.items,'code');unique(s.loans,'id');const active=new Set(),byCode=new Map();
 for(const i of s.items){if(!/^[A-Z0-9][A-Z0-9._-]{0,39}$/.test(i.code))throw Error('Invalid item code');txt(i.title,'title');txt(i.creator,'creator');optional(i.detail,120);if(!types.includes(i.type)||typeof i.archived!=='boolean')throw Error('Invalid item type/status');byCode.set(i.code,i)}
 const perItem=new Map();
 for(const l of s.loans){integer(l.id,'loan ID',1,1e9);const item=byCode.get(l.code);if(!item)throw Error('Loan item missing');txt(l.borrower,'borrower ID',80);date(l.borrowed);date(l.due);date(l.returned,true);if(l.due<l.borrowed||l.returned&&l.returned<l.borrowed)throw Error('Invalid loan dates');if(!l.returned){if(active.has(l.code)||item.archived)throw Error('Conflicting outstanding loan');active.add(l.code)}if(!perItem.has(l.code))perItem.set(l.code,[]);perItem.get(l.code).push(l)}
 for(const loans of perItem.values()){loans.sort((a,b)=>a.borrowed.localeCompare(b.borrowed)||a.id-b.id);for(let i=1;i<loans.length;i++)if(!loans[i-1].returned||loans[i-1].returned>loans[i].borrowed)throw Error('Overlapping loan history')}return true}
const code=v=>txt(v,'item code',40).toUpperCase();
export function change(s,a){validate(s);const n=structuredClone(s),id=a.code!==undefined?code(a.code):'',i=n.items.find(x=>x.code===id),active=n.loans.find(l=>l.code===id&&!l.returned);
 switch(a.type){
 case 'add':if(i)throw Error('Item code already exists');n.items.push({code:id,title:txt(a.title,'title'),creator:txt(a.creator,'creator'),type:a.itemType,detail:optional(a.detail??'',120),archived:false});break;
 case 'edit':if(!i||i.archived)throw Error('Active item not found');Object.assign(i,{title:txt(a.title,'title'),creator:txt(a.creator,'creator'),type:a.itemType,detail:optional(a.detail??'',120)});break;
 case 'checkout':if(!i||i.archived||active)throw Error('Item not available');n.loans.push({id:nextId(n.loans),code:id,borrower:txt(a.borrower,'borrower ID',80),borrowed:date(a.borrowed),due:date(a.due),returned:''});break;
 case 'return':if(!active)throw Error('No active loan');active.returned=date(a.returned);break;
 case 'renew':if(!active)throw Error('No active loan');if(date(a.due)<=active.due)throw Error('Renewal due date must be later');active.due=a.due;break;
 case 'archive':if(!i||i.archived||active)throw Error('Only available items can be archived');i.archived=true;break;
 case 'restore':if(!i||!i.archived)throw Error('Archived item not found');i.archived=false;break;
 default:throw Error('Unknown library action')}
 validate(n);return n}
export function view(s,{query='',status='active',now}={}){date(now);const q=query.trim().toLowerCase(),active=new Map(s.loans.filter(l=>!l.returned).map(l=>[l.code,l]));
 return s.items.map(i=>({...i,loan:active.get(i.code)||null,overdue:!!active.get(i.code)&&active.get(i.code).due<now})).filter(i=>(status==='all'||(status==='archived'?i.archived:!i.archived&&(status==='active'||status==='available'&&!i.loan||status==='loaned'&&i.loan||status==='overdue'&&i.overdue)))&&[i.code,i.title,i.creator,i.detail,i.loan?.borrower??''].some(v=>v.toLowerCase().includes(q))).sort((a,b)=>a.code.localeCompare(b.code))}
export function loanCSV(loans){return csv([['loan_id','item_code','borrower_id','checkout_date','due_date','returned_date'],...loans.map(l=>[l.id,l.code,l.borrower,l.borrowed,l.due,l.returned])])}
export function catalogCSV(items){return csv([['code','title','creator','type','detail','archived','active_borrower','due','overdue'],...items.map(i=>[i.code,i.title,i.creator,i.type,i.detail,i.archived,i.loan?.borrower,i.loan?.due,i.overdue])])}
