import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';

export async function serve(readings) {
  const server = new McpServer({ name: 'bounded-host-mcp', version: '0.1.0-candidate.1' });
  const annotations = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };
  const result = value => ({ content: [{ type: 'text', text: JSON.stringify(value) }] });
  server.registerTool('host_status', { description: 'Read bounded CPU load, memory and root filesystem capacity. Each metric may be unknown.', inputSchema: z.strictObject({}), annotations }, async () => result(await readings.hostStatus()));
  if (readings.serviceIds.length) server.registerTool('service_status', { description: 'Read a configured service state from a local allowlisted snapshot. Stale and unknown are not healthy.', inputSchema: z.strictObject({ service: z.enum(readings.serviceIds) }), annotations }, async ({ service }) => result(await readings.serviceStatus(service)));
  await server.connect(new StdioServerTransport());
}
