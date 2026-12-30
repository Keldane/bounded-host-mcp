import { createReadings, validateConfig } from '../src/core.mjs';
export const now = Date.parse('2025-01-01T00:01:00.000Z');
export const config = validateConfig({ services: ['example-web','example-worker'], snapshotFile: '/example-only/snapshot.json', maxAgeSeconds: 120 });
export const snapshot = {schema:1,observedAt:'2025-01-01T00:00:00.000Z',services:[{id:'example-web',status:'active'},{id:'example-worker',status:'failed'}]};
export const providers = {availableParallelism:()=>2,loadavg:()=>[0.2,0.3,0.4],totalmem:()=>1024,freemem:()=>512,statfs:async ()=>({bsize:4096,blocks:100,bavail:50}),readJson:async()=>snapshot,now:()=>now};
export const readings = createReadings(config,providers);
