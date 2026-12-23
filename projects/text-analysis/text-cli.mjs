import {readFileSync,writeFileSync,statSync} from 'node:fs';
import {decodeText,analyze,concordance,frequencyCSV,concordanceCSV,reportJSON} from './dist/engine.js';
try{
 const args=process.argv.slice(2);
 if(!args.length||args.includes('--help')){console.log('node text-cli.mjs FILE.txt [--locale en|zh-TW|zh-CN|ja|ko|de] [--case-sensitive] [--stop WORDS] [--kind words|characters|bigrams|trigrams] [--query TERM] [--mode phrase|character] [--csv FILE.csv] [--json FILE.json]');process.exit(0)}
 const file=args.shift();let opts={},kind='words',mode='phrase',query,out,json;
 while(args.length){const key=args.shift();if(key==='--case-sensitive'){opts.caseSensitive=true;continue}const value=args.shift();if(!value||value.startsWith('--'))throw Error('Missing value for '+key);switch(key){case '--locale':opts.locale=value;break;case '--stop':opts.stopWords=value;break;case '--kind':kind=value;break;case '--mode':mode=value;break;case '--query':query=value;break;case '--csv':out=value;break;case '--json':json=value;break;default:throw Error('Unknown option '+key)}}
 if(!['words','characters','bigrams','trigrams'].includes(kind)||!['phrase','character'].includes(mode))throw Error('Invalid kind or search mode');
 if(out&&json&&out===json)throw Error('Output paths must differ');
 const st=statSync(file);if(!st.isFile()||st.size>400000)throw Error('Not a regular file or exceeds 400 KB');const bytes=readFileSync(file);if(bytes.length>400000)throw Error('File exceeds 400 KB');const result=analyze(decodeText(bytes),opts),hits=query?concordance(result,query,{mode}):null;
 if(out)writeFileSync(out,'\uFEFF'+(hits?concordanceCSV(hits):frequencyCSV(result.frequencies[kind],kind)),{flag:'wx',mode:0o600});
 if(json)writeFileSync(json,reportJSON(result),{flag:'wx',mode:0o600});
 console.log(JSON.stringify({locale:result.locale,summary:result.summary,topTerms:result.frequencies[kind].slice(0,10),...(hits?{matches:hits.length,firstMatches:hits.slice(0,10)}:{})},null,2));
}catch(e){console.error(e.message);process.exitCode=1}
