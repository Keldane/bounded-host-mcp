import { createReadings, defaultConfig, readBoundedJson, validateConfig } from './core.mjs';
import { serve } from './mcp.mjs';
try {
  if (process.platform !== 'linux' || process.getuid?.() === 0) throw new Error('unsupported platform or privilege');
  const args = process.argv.slice(2);
  if (args.length !== 0 && (args.length !== 2 || args[0] !== '--config')) throw new Error('invalid arguments');
  const config = args.length ? validateConfig(await readBoundedJson(args[1])) : defaultConfig();
  await serve(createReadings(config));
} catch {
  process.stderr.write('Startup refused: use Linux, an unprivileged user, valid configuration and pinned dependencies.\n');
  process.exitCode = 1;
}
