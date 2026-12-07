const {test}=require('node:test');
const assert=require('node:assert/strict');
const {createRequire}=require('node:module');
const {mkdtempSync,mkdirSync,readFileSync,writeFileSync,symlinkSync,existsSync,rmSync}=require('node:fs');
const {join,dirname}=require('node:path');
const {tmpdir}=require('node:os');
const {spawnSync}=require('node:child_process');

const fromExpo=createRequire(require.resolve('@expo/cli/package.json'));

test('Metro reads the actual bundled salon logo through the patched image parser',()=>{
 const assets=require(join(dirname(require.resolve('metro/package.json')),'src/Assets.js'));
 assert.deepEqual(assets.getAssetSize('png',readFileSync(join(__dirname,'../assets/viva-blue-logo.png')),'viva-blue-logo.png'),{width:500,height:500});
});

test('Metro full asset loading preserves its synchronous filename contract',async()=>{
 const assets=require(join(dirname(require.resolve('metro/package.json')),'src/Assets.js'));
 const data=await assets.getAssetData(join(__dirname,'../assets/viva-blue-logo.png'),'assets/viva-blue-logo.png',[],'android','/assets');
 assert.equal(data.width,500);assert.equal(data.height,500);
 assert.equal(data.type,'png');assert.equal(data.__packager_asset,true);
});

test('React Native codegen discovers and parses a real TypeScript native module fixture',()=>{
 const root=mkdtempSync(join(tmpdir(),'viva-codegen-'));
 try{
  writeFileSync(join(root,'NativeVivaFixture.ts'),`import type {TurboModule} from 'react-native';
import {TurboModuleRegistry} from 'react-native';
export interface Spec extends TurboModule { getLabel(): string; }
export default TurboModuleRegistry.getEnforcing<Spec>('VivaFixture');`);
  const combine=require(join(dirname(require.resolve('@react-native/codegen/package.json')),'lib/cli/combine/combine-js-to-schema.js'));
  const schema=combine.combineSchemasInFileList([root],'android');
  assert.equal(schema.modules.NativeVivaFixture.type,'NativeModule');
  assert.equal(schema.modules.NativeVivaFixture.moduleName,'VivaFixture');
 }finally{rmSync(root,{recursive:true,force:true});}
});

test('malformed ICNS bytes cannot hang the Metro image parser',()=>{
 const child=spawnSync(process.execPath,['-e',`
  const {createRequire}=require('node:module');
  const r=createRequire(require.resolve('metro/package.json'));
  const data=Buffer.alloc(16);data.write('icns');data.writeUInt32BE(16,4);data.write('is32',8);
  try { r('image-size').default(data); process.exit(2); } catch { process.exit(0); }
 `],{cwd:join(__dirname,'..'),timeout:4000,encoding:'utf8'});
 assert.equal(child.error,undefined,'image parser exceeded the time limit');
 assert.equal(child.status,0,child.stderr);
});

test('actual query-string consumer handles adversarial percent runs within a bounded process',()=>{
 const child=spawnSync(process.execPath,['-e',`
  const assert=require('node:assert/strict');
  const q=require('query-string');
  const bad='%FF%41'.repeat(20000);
  const parsed=q.parse('name=Jos%C3%A9&bad='+bad+'&state=%252F');
  assert.equal(parsed.name,'José');assert.equal(parsed.state,'%2F');
  assert.equal(parsed.bad,'%FFA'.repeat(20000));
 `],{cwd:join(__dirname,'..'),timeout:4000,encoding:'utf8'});
 assert.equal(child.error,undefined,'URI decoding exceeded the time limit');
 assert.equal(child.status,0,child.stderr);
});

test('Expo tar API extracts templates while rejecting an escaping symlink',async()=>{
 const tar=fromExpo('tar'),root=mkdtempSync(join(tmpdir(),'viva-tar-'));
 try{
  const source=join(root,'source'),output=join(root,'output'),outside=join(root,'outside');
  mkdirSync(join(source,'package'),{recursive:true});mkdirSync(output);mkdirSync(outside);
  writeFileSync(join(source,'package','app.json'),'{}');
  writeFileSync(join(outside,'sentinel'),'unchanged');
  symlinkSync('../../outside',join(source,'package','escape'));
  const file=join(root,'template.tgz');
  await tar.create({file,cwd:source,gzip:true},['package']);
  const warnings=[];
  await tar.extract({file,cwd:output,strip:1,onwarn:(code,message)=>warnings.push({code,message})});
  assert.equal(readFileSync(join(output,'app.json'),'utf8'),'{}');
  assert.equal(existsSync(join(output,'escape')),false);
  assert.equal(readFileSync(join(outside,'sentinel'),'utf8'),'unchanged');
  assert.ok(warnings.length>0,'escaping entry must be reported');
 }finally{rmSync(root,{recursive:true,force:true});}
});

test('Expo glob honors an absolute ignore inside a path containing braces',async()=>{
 const glob=fromExpo('glob'),root=mkdtempSync(join(tmpdir(),'viva-glob-'));
 try{
  const cwd=join(root,'{salon}');mkdirSync(join(cwd,'private'),{recursive:true});
  writeFileSync(join(cwd,'public.txt'),'public');writeFileSync(join(cwd,'private','fixture.txt'),'private');
  const options={cwd,ignore:join(cwd,'private','**'),nodir:true};
  assert.deepEqual(glob.globSync('**/*.txt',options),['public.txt']);
  assert.deepEqual(await glob.glob('**/*.txt',options),['public.txt']);
 }finally{rmSync(root,{recursive:true,force:true});}
});

test('Expo template extraction preserves stream completion, filtering and entry renames',async()=>{
 const tar=fromExpo('tar'),root=mkdtempSync(join(tmpdir(),'viva-template-'));
 try{
  const source=join(root,'source'),cwd=join(root,'output');
  mkdirSync(join(source,'package','ios','HelloWorld'),{recursive:true});
  writeFileSync(join(source,'package','ios','HelloWorld','project.txt'),'complete');
  writeFileSync(join(source,'package','gitignore'),'node_modules');
  writeFileSync(join(source,'package','excluded.txt'),'exclude');
  const archive=join(root,'template.tgz');await tar.create({file:archive,cwd:source,gzip:true},['package']);
  const helper=fromExpo('./build/src/utils/npm.js');
  const checksum=await helper.extractLocalNpmTarballAsync(archive,{cwd,name:'VivaTest',filter:path=>!path.endsWith('excluded.txt')});
  assert.equal(readFileSync(join(cwd,'ios','VivaTest','project.txt'),'utf8'),'complete');
  assert.equal(readFileSync(join(cwd,'.gitignore'),'utf8'),'node_modules');
  assert.equal(existsSync(join(cwd,'excluded.txt')),false);
  assert.match(checksum,/^[a-f0-9]{32}$/);
 }finally{rmSync(root,{recursive:true,force:true});}
});

test('the Expo archive stream rejects invalid input without hanging',async()=>{
 const {Readable}=require('node:stream'),{pipeline}=require('node:stream/promises');
 const tar=fromExpo('tar'),cwd=mkdtempSync(join(tmpdir(),'viva-bad-tar-'));
 try{
  await assert.rejects(pipeline(Readable.from([Buffer.from('not an archive')]),tar.extract({cwd,strict:true})));
 }finally{rmSync(cwd,{recursive:true,force:true});}
});

test('Expo minimatch escapes literal wildcard characters',()=>{
 const {minimatch,escape}=fromExpo('minimatch');
 const name='Viva [Blue]*?.png',pattern=escape(name);
 assert.equal(minimatch(name,pattern),true);
 assert.equal(minimatch('Viva Blue123.png',pattern),false);
});
