import {txt,optional,date,integer,unique,nextId,csv} from '../shared.js';
export const statuses=['todo','doing','done'],priorities=['low','normal','high'];
export const initial=()=>({schema:1,projects:[],tasks:[]});
export function validate(s){if(!s||s.schema!==1||!Array.isArray(s.projects)||!Array.isArray(s.tasks)||s.projects.length>200||s.tasks.length>5000)throw Error('Invalid planner workspace');unique(s.projects,'id');unique(s.tasks,'id');
 for(const p of s.projects){integer(p.id,'project ID',1,1e9);txt(p.name,'project name',80)}
 for(const t of s.tasks){integer(t.id,'task ID',1,1e9);if(!s.projects.some(p=>p.id===t.project))throw Error('Task project missing');txt(t.title,'task title');optional(t.notes,1000);date(t.due,true);if(!statuses.includes(t.status)||!priorities.includes(t.priority))throw Error('Invalid task status or priority')}
 return true}
export function change(s,action){validate(s);const n=structuredClone(s);switch(action.type){
 case 'project-add':n.projects.push({id:nextId(n.projects),name:txt(action.name,'project',80)});break;
 case 'project-delete':if(n.tasks.some(t=>t.project===action.id))throw Error('Remove or move tasks before deleting project');if(!n.projects.some(p=>p.id===action.id))throw Error('Project not found');n.projects=n.projects.filter(p=>p.id!==action.id);break;
 case 'task-add':case 'task-edit':{const t={id:action.type==='task-add'?nextId(n.tasks):action.id,project:action.project,title:txt(action.title,'task'),notes:optional(action.notes??'',1000),due:date(action.due??'',true),status:action.status,priority:action.priority};if(action.type==='task-add')n.tasks.push(t);else{const i=n.tasks.findIndex(x=>x.id===t.id);if(i<0)throw Error('Task not found');n.tasks[i]=t}break}
 case 'task-move':{const t=n.tasks.find(t=>t.id===action.id);if(!t)throw Error('Task not found');t.status=action.status;break}
 case 'task-delete':if(!n.tasks.some(t=>t.id===action.id))throw Error('Task not found');n.tasks=n.tasks.filter(t=>t.id!==action.id);break;
 default:throw Error('Unknown planner action')}
 validate(n);return n}
export function view(s,{project=0,query='',priority='',overdue=false,now=''}={}){date(now,true);const q=query.trim().toLowerCase();return s.tasks.filter(t=>(!project||t.project===project)&&(!priority||t.priority===priority)&&(!overdue||t.due&&t.due<now&&t.status!=='done')&&[t.title,t.notes].some(v=>v.toLowerCase().includes(q))).sort((a,b)=>(a.due||'9999').localeCompare(b.due||'9999')||a.id-b.id)}
export function stats(tasks){const done=tasks.filter(t=>t.status==='done').length;return {total:tasks.length,done,doing:tasks.filter(t=>t.status==='doing').length,percent:tasks.length?Math.round(done/tasks.length*100):0}}
export function exportTasks(s,tasks){return csv([['project','title','notes','priority','due','status'],...tasks.map(t=>[s.projects.find(p=>p.id===t.project).name,t.title,t.notes,t.priority,t.due,t.status])])}
