const {Duplex}=require('node:stream');
const upstream=require('tar-upstream');

// Expo CLI 54 pipes a Node stream into extract({cwd, onentry, strip}, files).
// tar 8 accepts an async iterable and returns a completion promise. Duplex.from
// preserves backpressure, propagates cancellation/errors, and waits for the
// actual extraction to finish before Node's pipeline reports success.
function extract(options={},files){
 const mapped={...options,onEntry:options.onEntry??options.onentry};
 delete mapped.onentry;
 if(mapped.file||mapped.input)return upstream.extract(mapped,files);
 return Duplex.from(async source=>{
  await upstream.extract({...mapped,input:source},files);
 });
}
module.exports={...upstream,extract,x:extract};
