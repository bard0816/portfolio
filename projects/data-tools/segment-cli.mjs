import {parseArgs} from 'node:util';
import {readFile,stat,writeFile} from 'node:fs/promises';
import {parseCSV,cluster,exportCSV} from './dist/segmentation/engine.js';
try{
 const {values,positionals}=parseArgs({allowPositionals:true,options:{features:{type:'string',multiple:true},clusters:{type:'string',default:'2'},out:{type:'string'},help:{type:'boolean',short:'h'}}});
 if(values.help){console.log('Usage: node segment-cli.mjs customers.csv --features Age --features Spending --clusters 2 [--out segmented.csv]');process.exit(0)}
 if(positionals.length!==1||!values.features?.length)throw Error('Provide one CSV and 2–12 --features arguments. See --help.');
 const s=await stat(positionals[0]);if(!s.isFile()||s.size>2_000_000)throw Error('Not a regular file or exceeds 2MB.');
 const table=parseCSV(new TextDecoder('utf-8',{fatal:true}).decode(await readFile(positionals[0]))),r=cluster(table,values.features,Number(values.clusters));
 if(values.out)await writeFile(values.out,exportCSV(table,r),{flag:'wx',mode:0o600,encoding:'utf8'});
 console.log(JSON.stringify({rows:r.labels.length,features:r.features,clusters:r.profiles,silhouette:r.silhouette,inertia:r.inertia,iterations:r.iterations},null,2));
}catch(e){console.error(e.message);process.exitCode=1}
