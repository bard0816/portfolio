export const languages={'zh-TW':'Traditional Chinese (Taiwan)','zh-CN':'Simplified Chinese','ja':'Japanese','en':'English','ko':'Korean','de':'German'};
export const MAX_TEXT=100000;
function segmenter(locale,granularity){
 if(!Object.hasOwn(languages,locale))throw Error('Unsupported language setting');
 if(typeof Intl.Segmenter!=='function'||!Intl.Segmenter.supportedLocalesOf([locale]).length)throw Error('This runtime lacks Intl.Segmenter support for '+locale+'. Use a modern browser or Node.js with ICU.');
 return new Intl.Segmenter(locale,{granularity});
}
const whitespace=s=>/^\s+$/u.test(s);
export function normalize(s,locale,caseSensitive=false){const n=s.normalize('NFC');return (caseSensitive?n:n.toLocaleLowerCase(locale)).normalize('NFC')}
export function validateText(text){
 if(typeof text!=='string'||!text.trim())throw Error('Enter non-empty text');
 if(text.length>MAX_TEXT)throw Error('Maximum '+MAX_TEXT.toLocaleString('en-US')+' UTF-16 code units per document');
 if(/\u0000/.test(text))throw Error('Binary or NUL-containing files are not supported');
 return text;
}
export function decodeText(bytes){let text;try{text=new TextDecoder('utf-8',{fatal:true}).decode(bytes)}catch{throw Error('File is not valid UTF-8 text. Save it as UTF-8 and try again.')}return validateText(text.replace(/^\uFEFF/,''))}
function wordTokens(text,locale,caseSensitive){
 const result=[];
 for(const {segment,index,isWordLike} of segmenter(locale,'word').segment(text))if(isWordLike)result.push({surface:segment,key:normalize(segment,locale,caseSensitive),start:index,end:index+segment.length});
 return result;
}
export function parseStopWords(raw,locale,caseSensitive){
 if(typeof raw!=='string'||raw.length>5000)throw Error('Stop-word list limit: 5,000 code units');
 const out=new Set();
 for(const item of raw.split(/[,，\r\n]+/).map(s=>s.trim()).filter(Boolean)){
  const words=wordTokens(item,locale,caseSensitive);
  if(words.length!==1||words[0].start!==0||words[0].end!==item.length)throw Error('Each stop-word entry must be one segmented token: '+item);
  out.add(words[0].key);
 }
 return out;
}
function frequencies(keys){
 const counts=new Map();for(const key of keys)counts.set(key,(counts.get(key)||0)+1);
 const total=keys.length;
 return [...counts].map(([term,count])=>({term,count,percent:total?100*count/total:0})).sort((a,b)=>b.count-a.count||(a.term<b.term?-1:a.term>b.term?1:0));
}
export function analyze(text,{locale='en',caseSensitive=false,stopWords=''}={}){
 validateText(text);
 if(typeof caseSensitive!=='boolean')throw Error('Invalid case option');
 const stops=parseStopWords(stopWords,locale,caseSensitive);
 const sentences=[...segmenter(locale,'sentence').segment(text)].filter(s=>s.segment.trim()).map(s=>({start:s.index,end:s.index+s.segment.length}));
 const tokens=wordTokens(text,locale,caseSensitive);let sentence=0;
 for(const t of tokens){while(sentence+1<sentences.length&&t.start>=sentences[sentence].end)sentence++;t.sentence=sentence;}
 const graphemes=[...segmenter(locale,'grapheme').segment(text)].map(g=>({surface:g.segment,key:normalize(g.segment,locale,caseSensitive),start:g.index,end:g.index+g.segment.length}));
 const content=graphemes.filter(g=>!whitespace(g.surface));
 const filtered=tokens.filter(t=>!stops.has(t.key));
 const ngram=n=>{const keys=[];for(let i=0;i+n<=tokens.length;i++){const group=tokens.slice(i,i+n);if(group[0].sentence!==group.at(-1).sentence||group.some(t=>stops.has(t.key)))continue;keys.push(group.map(t=>t.key).join(' '))}return frequencies(keys)};
 const unique=new Set(tokens.map(t=>t.key)).size;
 const summary={graphemes:graphemes.length,nonWhitespace:content.length,codePoints:[...text].length,utf16Units:text.length,words:tokens.length,uniqueWords:unique,lexicalDiversity:tokens.length?unique/tokens.length:null,sentences:sentences.length,paragraphs:text.trim().split(/\r?\n[\t ]*\r?\n(?:[\t ]*\r?\n)*/).length,filteredWords:filtered.length,filteredUnique:new Set(filtered.map(t=>t.key)).size};
 return {text,locale,caseSensitive,stopWords:[...stops],summary,tokens,graphemes,frequencies:{words:frequencies(filtered.map(t=>t.key)),characters:frequencies(content.map(t=>t.key)),bigrams:ngram(2),trigrams:ngram(3)}};
}
function findIndex(graphemes,offset){
 let l=0,r=graphemes.length;
 while(l<r){const m=(l+r)>>1;if(graphemes[m].start<offset)l=m+1;else r=m}
 return l;
}
export function concordance(result,query,{mode='phrase',context=25}={}){
 if(typeof query!=='string'||!query.trim()||query.length>500)throw Error('Enter a non-empty query (up to 500 code units)');
 if(!['phrase','character'].includes(mode)||!Number.isInteger(context)||context<0||context>100)throw Error('Invalid search options');
 const {text,locale,caseSensitive,tokens,graphemes}=result;const hits=[];
 const add=(start,end)=>{const a=findIndex(graphemes,start),b=findIndex(graphemes,end);const left=graphemes[Math.max(0,a-context)]?.start??start;const right=end===text.length?end:(graphemes[Math.min(graphemes.length-1,b+context-1)]?.end??end);
 hits.push({start,end,left:text.slice(left,start),match:text.slice(start,end),right:context?text.slice(end,Math.max(end,right)):''})};
 if(mode==='character'){
  const q=[...segmenter(locale,'grapheme').segment(query)];
  if(q.length!==1||whitespace(q[0].segment))throw Error('Character search requires exactly one non-whitespace grapheme');
  const key=normalize(q[0].segment,locale,caseSensitive);
  for(const g of graphemes)if(g.key===key)add(g.start,g.end);
 }else{
  const words=wordTokens(query,locale,caseSensitive).map(t=>t.key);if(!words.length)throw Error('Query must contain a word-like token');
  for(let i=0;i+words.length<=tokens.length;i++){if(tokens[i].sentence!==tokens[i+words.length-1].sentence)continue;if(words.every((w,j)=>tokens[i+j].key===w))add(tokens[i].start,tokens[i+words.length-1].end)}
 }
 return hits;
}
function quote(x){let s=String(x??'');if(typeof x==='string'&&/^[\s\u0000-\u001f\u007f]*[=+\-@＝＋－＠]|^[\s]*[\u0000-\u001f\u007f]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"'}
const csv=rows=>rows.map(r=>r.map(quote).join(',')).join('\r\n')+'\r\n';
export function frequencyCSV(rows,kind){return csv([['kind','term','count','share_percent'],...rows.map(r=>[kind,r.term,r.count,r.percent])])}
export function concordanceCSV(hits){return csv([['start_utf16_zero_based','end_utf16_exclusive','left','match','right'],...hits.map(h=>[h.start,h.end,h.left,h.match,h.right])])}
export function reportJSON(result){return JSON.stringify({schema:1,locale:result.locale,caseSensitive:result.caseSensitive,stopWords:result.stopWords,summary:result.summary,frequencies:result.frequencies},null,2)}
