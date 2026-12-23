export function parseCSV(raw){
 const text=raw.replace(/^\uFEFF/,'');let rows=[],row=[],field='',quoted=false,closed=false;
 const push=()=>{if(row.length>=60)throw Error('Maximum 60 columns.');row.push(field);field='';closed=false};const newline=()=>{push();if(rows.length>=1001)throw Error('Maximum 1,000 rows.');rows.push(row);row=[]};
 for(let i=0;i<text.length;i++){const c=text[i];
  if(quoted){if(c==='"'){if(text[i+1]==='"'){field+='"';i++}else{quoted=false;closed=true}}else field+=c;continue}
  if(closed&&c!==','&&c!=='\n'&&c!=='\r')throw Error('Invalid character after closing quote.');
  if(c==='"'){if(field||closed)throw Error('Unexpected quote in unquoted field.');quoted=true}
  else if(c===',')push();else if(c==='\n'||c==='\r'){if(c==='\r'&&text[i+1]==='\n')i++;newline()}else field+=c;
 }
 if(quoted)throw Error('Unclosed CSV quote.');
 if(field||row.length||closed)newline();
 while(rows.length&&rows.at(-1).every(x=>!x.trim()))rows.pop();
 if(rows.length<2)throw Error('CSV requires a header and at least one data row.');
 const header=rows.shift().map(x=>x.trim());if(header.length>60||header.some(x=>!x)||new Set(header).size!==header.length)throw Error('Header must contain 1–60 unique, nonempty names.');
 if(rows.length>1000)throw Error('Maximum 1,000 rows. Use a smaller sample.');
 if(rows.some(r=>r.length!==header.length))throw Error('Rows have different column counts.');
 return {header,rows};
}
const decimal=/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/;
const number=s=>decimal.test(String(s).trim())&&Number.isFinite(Number(s))&&Math.abs(Number(s))<=1e100;
export function numericColumns(table){return table.header.filter((_,j)=>table.rows.every(r=>number(r[j])))}
const d2=(a,b)=>a.reduce((s,x,i)=>s+(x-b[i])**2,0);
export function cluster(table,features,k){
 if(!Number.isInteger(k)||k<2||k>8||k>=table.rows.length)throw Error('Choose 2–8 clusters, fewer than the number of rows.');
 if(!Array.isArray(features)||features.length<2||features.length>12||new Set(features).size!==features.length)throw Error('Select 2–12 distinct numeric features.');
 const idx=features.map(f=>table.header.indexOf(f));if(idx.some(j=>j<0)||table.rows.some(r=>idx.some(j=>!number(r[j]))))throw Error('Selected features contain missing or nonnumeric values.');
 const values=table.rows.map(r=>idx.map(j=>Number(r[j]))),n=values.length;
 const mean=features.map((_,i)=>values.reduce((s,r)=>s+r[i],0)/n);
 const sd=features.map((_,i)=>Math.sqrt(values.reduce((s,r)=>s+(r[i]-mean[i])**2,0)/n));
 if(sd.some(v=>v===0||!Number.isFinite(v)))throw Error('Selected features must vary and have finite variance.');
 const points=values.map(r=>r.map((v,i)=>(v-mean[i])/sd[i]));
 if(new Set(points.map(p=>JSON.stringify(p))).size<k)throw Error('Not enough distinct data rows for this cluster count.');
 let centers=[points[0].slice()];
 while(centers.length<k){let best=-1,dist=-1;for(let i=0;i<n;i++){let d=Math.min(...centers.map(c=>d2(points[i],c)));if(d>dist){best=i;dist=d}}centers.push(points[best].slice())}
 let labels=Array(n).fill(-1);let iterations=0,converged=false;
 for(;iterations<100;iterations++){const next=points.map(p=>{const ds=centers.map(c=>d2(p,c));return ds.indexOf(Math.min(...ds))});const groups=Array.from({length:k},()=>[]);next.forEach((label,i)=>groups[label].push(i));
  if(groups.some(g=>!g.length))throw Error('Empty cluster encountered. Try fewer clusters or different features.');
  const newCenters=groups.map(g=>features.map((_,j)=>g.reduce((s,i)=>s+points[i][j],0)/g.length));
  if(next.every((v,i)=>v===labels[i])){labels=next;centers=newCenters;converged=true;iterations++;break}labels=next;centers=newCenters;
 }
 if(!converged)throw Error('Clustering did not converge in 100 iterations.');
 const groups=Array.from({length:k},()=>[]);labels.forEach((g,i)=>groups[g].push(i));
 const silhouette=points.reduce((sum,p,i)=>{const g=labels[i],own=groups[g];if(own.length===1)return sum;
  const a=own.reduce((s,j)=>s+(j===i?0:Math.sqrt(d2(p,points[j]))),0)/(own.length-1);
  const b=Math.min(...groups.map((members,j)=>j===g?Infinity:members.reduce((s,q)=>s+Math.sqrt(d2(p,points[q])),0)/members.length));
  return sum+(Math.max(a,b)?(b-a)/Math.max(a,b):0);
 },0)/n;
 const profiles=groups.map((members,g)=>({cluster:g+1,size:members.length,means:features.map((_,j)=>members.reduce((s,i)=>s+values[i][j],0)/members.length)}));
 const inertia=points.reduce((s,p,i)=>s+d2(p,centers[labels[i]]),0);
 return {labels:labels.map(x=>x+1),profiles,features,values,silhouette,inertia,iterations};
}
export function exportCSV(table,result){
 let name='segment';while(table.header.includes(name))name+='_'+1;
 const q=s=>{let v=String(s); if(/^[\s\u0000-\u001f\u007f]*[=+\-@＝＋－＠]|^[\s]*[\u0000-\u001f\u007f]/.test(v) && !decimal.test(v))v="'"+v;return '"'+v.replace(/"/g,'""')+'"'};
 const cols=[...table.header,name];return [cols.map(q).join(','),...table.rows.map((r,i)=>[...r,result.labels[i]].map(q).join(','))].join('\r\n');
}
