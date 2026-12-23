export const LIMITS={documents:100,documentBytes:2_000_000,totalBytes:10_000_000,query:300};
const bytes=s=>new TextEncoder().encode(s).length;
const norm=s=>s.normalize('NFKC').toLocaleLowerCase('en-US');
const segmenter=new Intl.Segmenter(undefined,{granularity:'word'});
export function tokens(s){const out=[];for(const x of segmenter.segment(norm(s)))if(x.isWordLike)out.push(x.segment);return out;}
function documentOf(d){
 if(!d||typeof d.name!=='string'||typeof d.text!=='string')throw Error('Invalid document. Each entry needs a file name and UTF-8 text.');
 const name=d.name.trim(), text=d.text;
 if(!name||name.length>240||!text.trim())throw Error('Empty document or invalid name.');
 if(bytes(text)>LIMITS.documentBytes)throw Error(name+': exceeds 2 MB.');
 return {name,text};
}
export class SearchWorkspace {
 constructor(documents=[]){this.set(documents)}
 set(documents){
  if(!Array.isArray(documents)||documents.length>LIMITS.documents)throw Error('Maximum 100 documents.');
  const next=documents.map(documentOf);const names=new Set();
  let total=0;for(const d of next){if(names.has(d.name))throw Error('Duplicate document name: '+d.name);names.add(d.name);total+=bytes(d.text);}
  if(total>LIMITS.totalBytes)throw Error('Workspace exceeds 10 MB.');
  const docs=next.map(d=>{const t=tokens(d.text), counts=new Map();for(const word of t)counts.set(word,(counts.get(word)||0)+1);return {...d,counts,length:t.length}});
  const df=new Map();for(const doc of docs)for(const term of doc.counts.keys())df.set(term,(df.get(term)||0)+1);
  this.documents=next;this.index=docs;this.df=df;this.avg=docs.length?docs.reduce((a,d)=>a+d.length,0)/docs.length||1:1;
 }
 add(docs){this.set([...this.documents,...docs])}
 remove(name){this.set(this.documents.filter(d=>d.name!==name))}
 clear(){this.set([])}
 dump(){return JSON.stringify({version:1,documents:this.documents},null,2)}
 load(raw){const x=JSON.parse(raw);if(x.version!==1)throw Error('Unsupported workspace version.');this.set(x.documents)}
 search(query,mode='all'){
  if(typeof query!=='string'||query.length>LIMITS.query)throw Error('Search query must be 300 characters or shorter.');
  if(!['all','any','phrase'].includes(mode))throw Error('Invalid search mode.');
  const terms=[...new Set(tokens(query))];const phrase=norm(query.trim());
  if(!terms.length)return [];
  const n=this.index.length, k=1.2,b=.75;
  return this.index.flatMap(d=>{
   const matched=terms.filter(t=>d.counts.has(t));
   if((mode==='all'&&matched.length!==terms.length)||(mode==='any'&&!matched.length)||(mode==='phrase'&&!norm(d.text).includes(phrase)))return [];
   let score=0;for(const t of matched){let tf=d.counts.get(t),df=this.df.get(t);let idf=Math.log(1+(n-df+.5)/(df+.5));score+=idf*tf*(k+1)/(tf+k*(1-b+b*d.length/this.avg));}
   const candidates=mode==='phrase'?[phrase]:matched;
   const line=d.text.split(/\r?\n/).find(l=>candidates.some(t=>norm(l).includes(t)))||d.text;
   const pos=Math.max(0,Math.min(...candidates.map(t=>norm(line).indexOf(t)).filter(p=>p>=0).concat([line.length])));
   const start=Math.max(0,pos-70),end=Math.min(line.length,start+240);
   return [{name:d.name,score,matched,excerpt:(start?'…':'')+line.slice(start,end)+(end<line.length?'…':'')}];
  }).sort((x,y)=>y.score-x.score||x.name.localeCompare(y.name));
 }
}
export function resultsCSV(rows){
 const quote=s=>'"'+String(s).replace(/"/g,'""').replace(/^[\s\u0000-\u001f\u007f]*[=+\-@＝＋－＠]|^[\s]*[\u0000-\u001f\u007f]/,"'$&")+'"';
 return ['file,score,matched,excerpt',...rows.map(r=>[r.name,r.score.toFixed(6),r.matched.join(' '),r.excerpt].map(quote).join(','))].join('\r\n');
}
