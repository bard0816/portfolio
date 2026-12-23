export const SIZE=128;
export function normalizeMask(pixels,w,h,threshold=128,invert=false){
 if(!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||w*h>1048576||pixels.length!==w*h||!Number.isInteger(threshold)||threshold<1||threshold>254)throw Error('Invalid image or threshold');
 const binary=new Uint8Array(w*h);let minX=w,minY=h,maxX=-1,maxY=-1,count=0;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const v=pixels[y*w+x];if(!Number.isFinite(v)||v<0||v>255)throw Error('Invalid pixel');if(invert?v>=threshold:v<=threshold){binary[y*w+x]=1;minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);count++}}
 if(!count||count===w*h)throw Error('No distinct ink/background. Adjust threshold or crop a single glyph.');
 const bw=maxX-minX+1,bh=maxY-minY+1,s=Math.min((SIZE-12)/bw,(SIZE-12)/bh),nw=Math.max(1,Math.round(bw*s)),nh=Math.max(1,Math.round(bh*s)),ox=Math.floor((SIZE-nw)/2),oy=Math.floor((SIZE-nh)/2),mask=new Uint8Array(SIZE*SIZE);
 for(let y=0;y<nh;y++)for(let x=0;x<nw;x++){const sx=minX+Math.min(bw-1,Math.floor((x+.5)*bw/nw)),sy=minY+Math.min(bh-1,Math.floor((y+.5)*bh/nh));mask[(oy+y)*SIZE+ox+x]=binary[sy*w+sx]}
 if(!mask.some(Boolean))throw Error('Ink lost during resampling; crop closer or use clearer image');
 return {mask,sourceBounds:{x:minX,y:minY,width:bw,height:bh},sourceInk:count/(w*h)};
}
export function compare(a,b){if(a.length!==SIZE*SIZE||b.length!==a.length)throw Error('Invalid normalized masks');let ac=0,bc=0,inter=0;const overlay=new Uint8ClampedArray(a.length*4);for(let i=0;i<a.length;i++){if(![0,1].includes(a[i])||![0,1].includes(b[i]))throw Error('Non-binary mask');ac+=a[i];bc+=b[i];inter+=a[i]&b[i];const color=a[i]&&b[i]?[25,38,43]:a[i]?[20,130,138]:b[i]?[211,96,35]:[255,255,255];overlay.set([...color,255],i*4)}if(!ac||!bc)throw Error('Empty mask');return {dice:2*inter/(ac+bc),iou:inter/(ac+bc-inter),referenceInk:ac/a.length,practiceInk:bc/b.length,referenceOnly:ac-inter,practiceOnly:bc-inter,overlap:inter,overlay}}
export function grayscale(rgba){if(rgba.length%4)throw Error('Invalid RGBA');const out=new Uint8Array(rgba.length/4);for(let i=0;i<out.length;i++){const j=i*4,a=rgba[j+3]/255;out[i]=Math.round((.2126*rgba[j]+.7152*rgba[j+1]+.0722*rgba[j+2])*a+255*(1-a))}return out}
