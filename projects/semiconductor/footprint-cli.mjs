import {writeFileSync} from 'node:fs';
import {catalog,stages} from './dist/catalog.js';
import {filter,summarize,csv,validate} from './dist/engine.js';
try{
 validate();
 const args=process.argv.slice(2),options={companies:[]};let out;
 if(args.includes('--help')){console.log('node footprint-cli.mjs [--query text] [--company name (repeatable)] [--country name] [--stage fab|assembly|unknown] [--out file.csv]\nCounts represent listed company-location records, not fabs.');process.exit(0)}
 while(args.length){const key=args.shift();const v=args.shift();if(!v||v.startsWith('--'))throw Error('Missing value for '+key);
 switch(key){case '--query':options.query=v;break;case '--company':if(!catalog.some(r=>r.company===v))throw Error('Unknown company: '+v);options.companies.push(v);break;case '--country':if(!catalog.some(r=>r.country===v))throw Error('Unknown country: '+v);options.country=v;break;case '--stage':if(!Object.hasOwn(stages,v))throw Error('Unknown stage: '+v);options.stage=v;break;case '--out':out=v;break;default:throw Error('Unknown option: '+key)}
 }
 const rows=filter(catalog,options);
 if(out)writeFileSync(out,'\uFEFF'+csv(rows),{flag:'wx',mode:0o600});
 console.log(JSON.stringify(summarize(rows),null,2));
}catch(e){console.error(e.message);process.exitCode=1}
