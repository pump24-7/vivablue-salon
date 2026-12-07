const fs=require('node:fs');
const upstream=require('image-size-upstream');

// Metro 0.83 passes either bytes or a filename synchronously. image-size 2
// accepts bytes; its file helper is asynchronous. Preserve Metro's contract
// while using only the fixed upstream parsers and bounded header reads.
function imageSize(input){
 if(typeof input!=='string')return upstream.imageSize(input);
 const fd=fs.openSync(input,'r');
 try{
  const size=Math.min(fs.fstatSync(fd).size,512*1024);
  if(size<=0)throw new Error('Empty image file');
  const bytes=Buffer.alloc(size);let offset=0;
  while(offset<size){
   const count=fs.readSync(fd,bytes,offset,size-offset,offset);
   if(!count)break;
   offset+=count;
  }
  return upstream.imageSize(bytes.subarray(0,offset));
 }finally{fs.closeSync(fd);}
}
module.exports=imageSize;
module.exports.default=imageSize;
module.exports.imageSize=imageSize;
module.exports.disableTypes=upstream.disableTypes;
module.exports.types=upstream.types;
