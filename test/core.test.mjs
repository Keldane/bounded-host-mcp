import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, writeFile, chmod, symlink, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createReadings, validateConfig, readBoundedJson, defaultConfig } from '../src/core.mjs';
import { config,snapshot,providers,readings,now } from './fixtures.mjs';
test('observational host metrics, units and no labels',async()=>assert.deepEqual(await readings.hostStatus(),{schema:1,cpu:{status:'observed',logicalConcurrency:2,load1:0.2,load5:0.3,load15:0.4},memory:{status:'observed',totalBytes:1024,freeBytes:512},disk:{status:'observed',totalBytes:409600,availableBytes:204800}}));
test('host invalid or failed inputs become unknown independently',async()=>{
 const p={...providers,loadavg:()=>[NaN,0,0],freemem:()=>2048,statfs:async()=>{throw Error('sensitive detail')}};
 assert.deepEqual(await createReadings(config,p).hostStatus(),{schema:1,cpu:{status:'unknown'},memory:{status:'unknown'},disk:{status:'unknown'}});
});
test('allowlisted observed states',async()=>{assert.deepEqual(await readings.serviceStatus('example-web'),{status:'active'});assert.deepEqual(await readings.serviceStatus('example-worker'),{status:'failed'});});
test('arbitrary or injection service input refused before a read',async()=>{
 let reads=0;const r=createReadings(config,{...providers,readJson:async()=>{reads++;return snapshot}});
 for(const x of ['../file','example-web;id','__proto__','unlisted',''])assert.deepEqual(await r.serviceStatus(x),{status:'not_allowed'});
 assert.equal(reads,0);
});
test('stale is not active and missing service is unknown',async()=>{
 assert.deepEqual(await createReadings(config,{...providers,now:()=>now+200000}).serviceStatus('example-web'),{status:'stale'});
 assert.deepEqual(await createReadings(config,{...providers,readJson:async()=>({...snapshot,services:[]})}).serviceStatus('example-web'),{status:'unknown'});
});
test('invalid projections are unknown and never echoed',async()=>{
 for(const bad of [{...snapshot,secret:'ignored'},{...snapshot,observedAt:'2025-01-01T00:02:00.000Z'},{...snapshot,services:[{id:'unknown',status:'active'}]},{...snapshot,services:[{id:'example-web',status:'arbitrary'}]},{...snapshot,services:[snapshot.services[0],snapshot.services[0]]},{...snapshot,services:[{...snapshot.services[0],message:'private'}]},{...snapshot,observedAt:'2025-01-01'}]){
  assert.deepEqual(await createReadings(config,{...providers,readJson:async()=>bad}).serviceStatus('example-web'),{status:'unknown'});
 }
 assert.deepEqual(await createReadings(config,{...providers,readJson:async()=>{throw Error('do not expose')}}).serviceStatus('example-web'),{status:'unknown'});
});
test('strict config and bounded allowlist',()=>{
 for(const v of [{...config,services:['bad;cmd']},{...config,services:['a','a']},{...config,services:Array.from({length:17},(_,i)=>'id-'+i)},{...config,snapshotFile:'relative'},{...config,maxAgeSeconds:0},{...config,extra:1},{...config,services:[]}] )assert.throws(()=>validateConfig(v));
 assert.deepEqual(defaultConfig().services,[]);
});
test('file reader refuses symlink, directory, oversized, invalid UTF-8 and writable input',async()=>{
 const d=await mkdtemp(join(tmpdir(),'bounded-test-'));try{
 const file=join(d,'sample.json');await writeFile(file,JSON.stringify(snapshot),{mode:0o600});assert.deepEqual(await readBoundedJson(file),snapshot);
 await symlink(file,join(d,'link'));await assert.rejects(readBoundedJson(join(d,'link')));
 await assert.rejects(readBoundedJson(d));
 await chmod(file,0o666);await assert.rejects(readBoundedJson(file));
 await chmod(file,0o600);await writeFile(file,Buffer.alloc(8193));await assert.rejects(readBoundedJson(file));
 await writeFile(file,Buffer.from([0xff]));await assert.rejects(readBoundedJson(file));
 }finally{await rm(d,{recursive:true,force:true})}
});
