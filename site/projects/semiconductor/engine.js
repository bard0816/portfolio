import {catalog,sources,stages} from './catalog.js';
export function validate(rows=catalog){
 const ids=new Set(), sites=new Set();
 for(const r of rows){
  const key=[r.company,r.city,r.country].join('|');
  if(!r.id||ids.has(r.id)||sites.has(key)||!sources[r.source]||!stages[r.stage]||!r.company||!r.city||!r.country||!['city','region'].includes(r.precision)||!Number.isFinite(r.lat)||Math.abs(r.lat)>90||!Number.isFinite(r.lon)||Math.abs(r.lon)>180||!/^\d{4}-\d{2}-\d{2}$/.test(r.checked))throw Error("Invalid or duplicate record: "+r.id);
  ids.add(r.id);sites.add(key);
 }
 return true;
}
const norm=s=>String(s??'').normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase().trim();
export function filter(rows,{query='',companies=[],country='',stage=''}={}){
 const terms=norm(query).split(/\s+/).filter(Boolean);
 return rows.filter(r=>(!companies.length||companies.includes(r.company))&&(!country||r.country===country)&&(!stage||r.stage===stage)&&terms.every(t=>norm([r.company,r.city,r.country,stages[r.stage]].join(' ')).includes(t)));
}
export function counts(rows,key){
 const m=new Map();for(const r of rows){const k=r[key];m.set(k,(m.get(k)||0)+1)}
 return [...m].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));
}
export function summarize(rows){
 return {records:rows.length,companies:counts(rows,'company'),countries:counts(rows,'country'),stages:counts(rows,'stage'),locations:new Set(rows.map(r=>r.country+'|'+r.city)).size};
}
export function cluster(rows){
 const m=new Map();for(const r of rows){const k=r.lat+','+r.lon;if(!m.has(k))m.set(k,{lat:r.lat,lon:r.lon,records:[]});m.get(k).records.push(r)}return [...m.values()];
}
export const regions={world:[-180,180,-65,80],asia:[60,155,-8,60],taiwan:[119.5,122.3,21.8,25.5],europe:[-15,45,25,65],americas:[-135,-55,0,65],middleeast:[25,60,20,45]};
export function project(lat,lon,bounds){
 const [left,right,bottom,top]=bounds;
 if(lon<left||lon>right||lat<bottom||lat>top)return null;
 return [((lon-left)/(right-left))*100,((top-lat)/(top-bottom))*100];
}
function quote(v){
 let s=String(v??'');if(typeof v==='string'&&/^[\s\u0000-\u001f\u007f]*[=+\-@＝＋－＠]|^[\s]*[\u0000-\u001f\u007f]/.test(s))s="'"+s;
 return '"'+s.replaceAll('"','""')+'"';
}
export function csv(rows){
 const headers=['company','city_or_region','country_or_market','stage_as_listed','latitude_approx','longitude_approx','coordinate_precision','source_title','source_url','source_scope','source_checked'];
 return [headers,...rows.map(r=>[r.company,r.city,r.country,stages[r.stage],r.lat,r.lon,r.precision,sources[r.source].name,sources[r.source].url,sources[r.source].scope,r.checked])].map(row=>row.map(quote).join(',')).join('\r\n')+'\r\n';
}
