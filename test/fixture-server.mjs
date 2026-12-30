import { serve } from '../src/mcp.mjs';
import { readings } from './fixtures.mjs';
await serve(readings);
