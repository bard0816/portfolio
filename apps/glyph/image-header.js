// Check compressed input dimensions before native decoding. The browser remains
// responsible for validating all image contents; this is a resource guard.
export function imageDimensions(buffer,mime){
 const a=new Uint8Array(buffer),d=new DataView(a.buffer,a.byteOffset,a.byteLength);
 const str=(i,n)=>String.fromCharCode(...a.subarray(i,i+n));
 const bad=()=>{throw Error('Invalid image header or unsupported format')};
 let w,h;
 if(mime==='image/png'){
  if(a.length<33||![137,80,78,71,13,10,26,10].every((v,i)=>a[i]===v)||d.getUint32(8)!==13||str(12,4)!=='IHDR')bad();
  w=d.getUint32(16);h=d.getUint32(20);
 }else if(mime==='image/jpeg'){
  if(a.length<4||a[0]!==255||a[1]!==216)bad();
  for(let i=2;i<a.length;){
   if(a[i++]!==255)bad();while(a[i]===255)i++;
   const m=a[i++];if(m===217||m===218)break;
   if(i+2>a.length)bad();const n=d.getUint16(i);if(n<2||i+n>a.length)bad();
   if([192,193,194,195,197,198,199,201,202,203,205,206,207].includes(m)){
    if(n<8)bad();h=d.getUint16(i+3);w=d.getUint16(i+5);break;
   }i+=n;
  }
 }else if(mime==='image/webp'){
  if(a.length<20||str(0,4)!=='RIFF'||str(8,4)!=='WEBP'||d.getUint32(4,true)+8!==a.length)bad();
  const type=str(12,4),n=d.getUint32(16,true);
  if(20+n>a.length)bad();
  if(type==='VP8X'){
   if(n!==10||a[20]&2)bad();
   w=1+a[24]+a[25]*256+a[26]*65536;h=1+a[27]+a[28]*256+a[29]*65536;
  }else if(type==='VP8L'){
   if(n<5||a[20]!==47)bad();const b=d.getUint32(21,true);w=1+(b&0x3fff);h=1+((b>>>14)&0x3fff);
  }else if(type==='VP8 '){
   if(n<10||a[23]!==157||a[24]!==1||a[25]!==42)bad();w=d.getUint16(26,true)&0x3fff;h=d.getUint16(28,true)&0x3fff;
  }else bad();
 }else bad();
 if(!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||w>8192||h>8192||w*h>16000000)throw Error('Image dimensions exceed safe limit (16 megapixels, 8192 per side)');
 return {width:w,height:h};
}
