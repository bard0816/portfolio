import fs from 'node:fs';
import path from 'node:path';
import {create,replay,transact,addBook,filter,summarize,importCatalog,catalogCSV,ledgerCSV} from './dist/engine.js';
const [file,cmd,...args]=process.argv.slice(2);
const json=x=>JSON.parse(x);
const bounded=(file,max)=>{const s=fs.statSync(file);if(!s.isFile()||s.size>max)throw Error('Not a regular file or exceeds size limit');const b=fs.readFileSync(file);if(b.length>max)throw Error('File exceeds size limit');return b.toString('utf8')};
let lock,fd,tmpdir;
try{
 if(!file||file==='--help'||!cmd){console.log('node inventory-cli.mjs WORKSPACE.json init AUD\n... add SKU METADATA.json OPENING\n... edit SKU METADATA.json\n... receive|issue SKU QTY NOTE\n... archive|restore SKU\n... import catalog.csv\n... list [QUERY]\n... ledger [SKU]\n... export-catalog|export-ledger output.csv');process.exit(0)}
 const mutate=['init','add','edit','receive','issue','archive','restore','import'].includes(cmd);
 if(mutate){lock=file+'.lock';fd=fs.openSync(lock,'wx',0o600)}
 if(cmd==='init'){if(args.length!==1)throw Error('Specify currency');fs.writeFileSync(file,JSON.stringify(create(args[0]),null,2),{flag:'wx',mode:0o600});console.log('Workspace created.')}
 else {
  const state=json(bounded(file,20e6)), {items,ledger}=replay(state);let next;
  const meta=x=>json(bounded(x,65536));
  switch(cmd){
   case 'add':if(args.length!==3)throw Error('add SKU METADATA.json OPENING');next=addBook(state,args[0],meta(args[1]),Number(args[2]));break;
   case 'edit':if(args.length!==2)throw Error('edit SKU METADATA.json');next=transact(state,[{type:'EDIT',sku:args[0],meta:meta(args[1])}]);break;
   case 'receive':case 'issue':if(args.length!==3)throw Error('Specify SKU, QTY, NOTE');next=transact(state,[{type:cmd.toUpperCase(),sku:args[0],qty:Number(args[1]),note:args[2]}]);break;
   case 'archive':case 'restore':if(args.length!==1)throw Error('Specify SKU');next=transact(state,[{type:cmd.toUpperCase(),sku:args[0]}]);break;
   case 'import':if(args.length!==1)throw Error('Specify CSV');next=importCatalog(state,bounded(args[0],3e6));break;
   case 'list':console.log(JSON.stringify({currency:state.currency,summary:summarize(items),items:filter(items,{query:args[0],status:'all'})},null,2));break;
   case 'ledger':console.log(JSON.stringify(ledger.filter(e=>!args[0]||e.sku.includes(args[0].toUpperCase())),null,2));break;
   case 'export-catalog':case 'export-ledger':if(args.length!==1)throw Error('Specify output CSV');fs.writeFileSync(args[0],'\uFEFF'+(cmd==='export-catalog'?catalogCSV(items,state.currency):ledgerCSV(ledger)),{flag:'wx',mode:0o600});console.log('CSV exported.');break;
   default:throw Error('Unknown command');
  }
  if(next){tmpdir=fs.mkdtempSync(path.join(path.dirname(path.resolve(file)),'.inventory-tmp-'));const tmp=path.join(tmpdir,'workspace.json');fs.writeFileSync(tmp,JSON.stringify(next,null,2),{flag:'wx',mode:0o600});fs.renameSync(tmp,file);console.log('Transaction committed.')}
 }
}catch(e){console.error(e.message);process.exitCode=1}finally{if(tmpdir)fs.rmSync(tmpdir,{recursive:true,force:true});if(fd!==undefined){fs.closeSync(fd);fs.unlinkSync(lock)}}
