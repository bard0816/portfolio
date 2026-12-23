import fs from 'node:fs';import path from 'node:path';import {spawnSync} from 'node:child_process';
const dirs=['.','projects/data-tools','projects/semiconductor','projects/bookstore','projects/text-analysis'];
for(const dir of dirs){const files=fs.readdirSync(path.join(dir,'tests')).filter(x=>x.endsWith('.test.mjs')).map(x=>path.join('tests',x));
 console.log('\n=== '+dir+' ===');const r=spawnSync(process.execPath,['--test',...files],{cwd:dir,stdio:'inherit'});if(r.status!==0)process.exit(r.status??1)}
const r=spawnSync(process.execPath,['build.mjs'],{stdio:'inherit'});process.exit(r.status??1)
