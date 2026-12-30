import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
test('real SDK stdio handshake, bounded discovery and tool calls on fake metrics',async()=>{
 const client=new Client({name:'fixture-client',version:'1.0.0'});
 const transport=new StdioClientTransport({command:process.execPath,args:[fileURLToPath(new URL('./fixture-server.mjs',import.meta.url))],stderr:'pipe'});
 try {
 await client.connect(transport);
 const {tools}=await client.listTools();
 assert.deepEqual(tools.map(t=>t.name).sort(),['host_status','service_status']);
 assert.ok(tools.every(t=>t.annotations.readOnlyHint && !t.annotations.destructiveHint));
 const result=await client.callTool({name:'host_status',arguments:{}});
 assert.equal(JSON.parse(result.content[0].text).memory.freeBytes,512);
 const state=await client.callTool({name:'service_status',arguments:{service:'example-web'}});
 assert.deepEqual(JSON.parse(state.content[0].text),{status:'active'});
 for(const payload of [{name:'service_status',arguments:{service:'../private'}},{name:'host_status',arguments:{path:'/untrusted'}},{name:'run_command',arguments:{command:'id'}}]){
  let rejected=false;try {const bad=await client.callTool(payload);rejected=bad.isError===true;} catch {rejected=true;} assert.ok(rejected);
 }
 }finally{await client.close()}
});
