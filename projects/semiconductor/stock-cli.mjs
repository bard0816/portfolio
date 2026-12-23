import {readFileSync,writeFileSync,statSync} from 'node:fs';
import {importCSV,merge,select,calculate,analysisCSV,instruments,readDailyResponse,dailyURL} from './dist/stocks-engine.js';
import {basename} from 'node:path';
import {decodeCSV} from './dist/stocks-app.js';
try{
 const args=process.argv.slice(2);
 if(args.includes('--help')||!args.length){console.log('Usage: node stock-cli.mjs --symbol 2330.TW --basis close --file prices.csv [--file next.csv] [--from YYYY-MM-DD] [--to YYYY-MM-DD] [--out analysis.csv]\n       node stock-cli.mjs --twse-daily --out daily.json\nOutput files must not already exist. Daily feed is experimental.');process.exit(0)}
 if(args[0]==='--twse-daily'){
  if(args.length!==3||args[1]!=='--out')throw Error('Use --twse-daily --out daily.json');
  const res=await fetch(dailyURL,{signal:AbortSignal.timeout(10000),redirect:'error',credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store'});if(!res.ok)throw Error('TWSE returned HTTP '+res.status);
  const records=await readDailyResponse(res);writeFileSync(args[2],JSON.stringify({schema:1,records},null,2),{flag:'wx',mode:0o600});console.log('Saved TWSE open data for '+records[0].date);process.exit(0)
 }
 let options={basis:'close'},files=[],out;
 while(args.length){const key=args.shift(),v=args.shift();if(!v||v.startsWith('--'))throw Error('Missing '+key);switch(key){case '--symbol':options.symbol=v;break;case '--basis':options.basis=v;break;case '--file':files.push(v);break;case '--from':options.from=v;break;case '--to':options.to=v;break;case '--out':out=v;break;default:throw Error('Unknown option: '+key)}}
 if(!Object.hasOwn(instruments,options.symbol)||!['close','adjusted'].includes(options.basis)||!files.length)throw Error('Select a valid symbol, basis and at least one CSV file');
 let records=[],total=0;if(files.length>24)throw Error('Maximum 24 CSV files');for(const f of files){const st=statSync(f);if(!st.isFile()||st.size>5e6||(total+=st.size)>20e6)throw Error('Not a regular file or CSV size limit exceeded');const data=readFileSync(f);if(data.length>5e6)throw Error('File too large');records=merge(records,importCSV(decodeCSV(data),{symbol:options.symbol,basis:options.basis,source:'User CSV: '+basename(f)}))}
 const result=calculate(select(records,options));if(!result)throw Error('No observations in date range');
 if(out)writeFileSync(out,'\uFEFF'+analysisCSV(result),{flag:'wx',mode:0o600});const {rows,...summary}=result;console.log(JSON.stringify(summary,null,2));
}catch(e){console.error(e.message);process.exitCode=1}
