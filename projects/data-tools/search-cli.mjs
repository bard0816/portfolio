import {parseArgs} from 'node:util';
import {readFile,stat,writeFile} from 'node:fs/promises';
import {basename} from 'node:path';
import {SearchWorkspace,LIMITS,resultsCSV} from './dist/search/engine.js';
try{
 const {values,positionals}=parseArgs({allowPositionals:true,options:{query:{type:'string',short:'q'},mode:{type:'string',default:'all'},out:{type:'string'},help:{type:'boolean',short:'h'}}});
 if(values.help){console.log('Usage: node search-cli.mjs --query "shipment delay" [--mode all|any|phrase] [--out results.csv] file1.txt file2.md');process.exit(0)}
 if(!values.query?.trim()||!positionals.length||positionals.length>LIMITS.documents)throw Error('Provide a query and 1–100 UTF-8 text documents. See --help.');
 const docs=[];let total=0;
 for(const f of positionals){if(!/\.(txt|md|csv|json|log)$/i.test(f))throw Error('Unsupported file: '+f);const s=await stat(f);if(!s.isFile()||s.size>LIMITS.documentBytes)throw Error('Not a regular file or exceeds 2MB: '+f);total+=s.size;if(total>LIMITS.totalBytes)throw Error('Workspace exceeds 10MB.');docs.push({name:basename(f),text:new TextDecoder('utf-8',{fatal:true}).decode(await readFile(f))})}
 const w=new SearchWorkspace(docs),rows=w.search(values.query,values.mode);
 if(values.out)await writeFile(values.out,resultsCSV(rows),{flag:'wx',mode:0o600,encoding:'utf8'});
 console.log(JSON.stringify({indexed:docs.length,results:rows},null,2));
}catch(e){console.error(e.message);process.exitCode=1}
