import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {csv} from '../apps/shared.js';
import {imageDimensions} from '../apps/glyph/image-header.js';
import {parseCSV as segmentCSV,exportCSV} from '../projects/data-tools/dist/segmentation/engine.js';
import {resultsCSV} from '../projects/data-tools/dist/search/engine.js';
import {importCatalog,create as bookstoreInitial} from '../projects/bookstore/dist/engine.js';
import {parseCSV as stockCSV,readDailyResponse,analysisCSV} from '../projects/semiconductor/dist/stocks-engine.js';
const png=(w,h)=>{const a=new Uint8Array(33);a.set([137,80,78,71,13,10,26,10,0,0,0,13,73,72,68,82]);const d=new DataView(a.buffer);d.setUint32(16,w);d.setUint32(20,h);return a.buffer};
test('image dimensions rejected before native decode; signatures must match MIME',()=>{
 assert.deepEqual(imageDimensions(png(100,200),'image/png'),{width:100,height:200});
 assert.throws(()=>imageDimensions(png(10000,10000),'image/png'),/safe limit/);
 assert.throws(()=>imageDimensions(png(4096,4096),'image/png'),/safe limit/);
 assert.throws(()=>imageDimensions(png(100,100),'image/jpeg'),/header/);
 assert.throws(()=>imageDimensions(new ArrayBuffer(3),'image/webp'),/header/);
});
test('JPEG and lossless WebP dimensions read with bounded headers',()=>{
 const jpg=Uint8Array.from([255,216,255,192,0,8,8,0,32,0,16,1,255,217]);
 assert.deepEqual(imageDimensions(jpg.buffer,'image/jpeg'),{width:16,height:32});
 const w=new Uint8Array(26);w.set(Buffer.from('RIFF'));new DataView(w.buffer).setUint32(4,18,true);w.set(Buffer.from('WEBPVP8L'),8);new DataView(w.buffer).setUint32(16,5,true);w[20]=47;new DataView(w.buffer).setUint32(21,15|(31<<14),true);
 assert.deepEqual(imageDimensions(w.buffer,'image/webp'),{width:16,height:32});
});
test('fullwidth formula prefixes and control-prefixed strings escaped; negative numbers preserved',()=>{
 const v='＝1+1',s=csv([[v,'\u0001=1+1',-10]]);
 assert(s.includes("'"+v));assert(s.includes("'\u0001=1+1"));assert(s.includes('"-10"'));
 assert(resultsCSV([{name:v,score:1,matched:[],excerpt:v}]).includes("'"+v));
 assert(exportCSV({header:['x',v],rows:[['-1',v]]},{labels:[1]}).includes("'"+v));
 assert(exportCSV({header:['x','y'],rows:[['-1','2']]},{labels:[1]}).includes('"-1"'));
});
test('CSV column and row limits enforced during parsing',()=>{
 assert.throws(()=>segmentCSV('a,'.repeat(61)+'b\n1'),/60 columns/);
 assert.throws(()=>segmentCSV('a,b\n'+'1,2\n'.repeat(1001)),/1,000 rows/);
 assert.throws(()=>stockCSV('a,'.repeat(101)+'b'),/Too many columns/);
 assert.throws(()=>importCatalog(bookstoreInitial(),'a,'.repeat(10)+'b'),/column count/);
});
test('TWSE response limit rejects actual body size and exaggerated Content-Length',async()=>{
 await assert.rejects(readDailyResponse(new Response('123456'),5),/too large/);
 await assert.rejects(readDailyResponse(new Response('[]',{headers:{'content-length':'100'}}),5),/too large/);
 await assert.rejects(readDailyResponse(new Response('invalid')),SyntaxError);
 const rows=await readDailyResponse(new Response(JSON.stringify([{Code:'2330',Date:'1140105',ClosingPrice:'105'},{Code:'2303',Date:'1140105',ClosingPrice:'50'}])));
 assert.equal(rows.length,2);
});
test('all source HTML pages have strict CSP, no inline scripts, external resources or event attributes',()=>{
 const walk=p=>fs.readdirSync(p,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(p+'/'+e.name):[p+'/'+e.name]);
 const pages=['apps','web','projects'].flatMap(walk).filter(f=>f.endsWith('.html'));assert.equal(pages.length,12);
 for(const file of pages){const s=fs.readFileSync(file,'utf8');assert(s.includes("script-src 'self'"),file);assert(s.includes("object-src 'none'; base-uri 'none'; form-action 'none'"),file);
 assert(s.includes(file.endsWith('stocks.html')?'connect-src https://openapi.twse.com.tw':"connect-src 'none'"),file);assert(!/<script\b(?![^>]*\bsrc=)[^>]*>/i.test(s),file);assert(!/\son[a-z]+\s*=/i.test(s),file);assert(!/<(?:script|link|img)\b[^>]*\b(?:src|href)="https?:/i.test(s),file);assert(s.includes('name="referrer" content="no-referrer"'),file);}
});
