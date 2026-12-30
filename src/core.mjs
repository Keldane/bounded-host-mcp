import { availableParallelism, loadavg, totalmem, freemem } from 'node:os';
import { open, statfs } from 'node:fs/promises';
import { constants } from 'node:fs';

const MAX_FILE = 8192;
const MAX_SERVICES = 16;
const SERVICE_ID = /^[a-z][a-z0-9-]{0,31}$/;
const STATES = new Set(['active', 'inactive', 'failed', 'unknown']);
const unknown = () => ({ status: 'unknown' });
const strictKeys = (v, keys) => v !== null && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).length === keys.length && keys.every(k => Object.hasOwn(v, k));
const integer = n => Number.isSafeInteger(n) && n >= 0;
const number = n => typeof n === 'number' && Number.isFinite(n) && n >= 0;
const round = n => Math.round(n * 100) / 100;

// Startup configuration only; never use tool arguments as paths. Trusted
// parent directories are an operator precondition, not a process sandbox.
export async function readBoundedJson(path) {
  const fd = await open(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
  try {
    const before = await fd.stat();
    if (!before.isFile() || before.size > MAX_FILE || (before.mode & 0o022)) throw new Error('invalid input');
    const bytes = Buffer.alloc(MAX_FILE + 1);
    let n = 0;
    while (n < bytes.length) {
      const { bytesRead } = await fd.read(bytes, n, bytes.length - n, n);
      if (!bytesRead) break;
      n += bytesRead;
    }
    const after = await fd.stat();
    if (n > MAX_FILE || n !== before.size || n !== after.size || before.mtimeMs !== after.mtimeMs || before.ctimeMs !== after.ctimeMs) throw new Error('unstable input');
    return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes.subarray(0, n)));
  } finally { await fd.close(); }
}

export function validateConfig(v) {
  if (!strictKeys(v, ['services', 'snapshotFile', 'maxAgeSeconds'])) throw new Error('invalid configuration');
  const { services, snapshotFile, maxAgeSeconds } = v;
  if (!Array.isArray(services) || services.length > MAX_SERVICES || services.some(s => typeof s !== 'string' || !SERVICE_ID.test(s)) || new Set(services).size !== services.length) throw new Error('invalid configuration');
  if (snapshotFile !== null && (typeof snapshotFile !== 'string' || !snapshotFile.startsWith('/') || snapshotFile.length > 512 || snapshotFile.includes('\0'))) throw new Error('invalid configuration');
  if ((services.length === 0) !== (snapshotFile === null) || !integer(maxAgeSeconds) || maxAgeSeconds < 1 || maxAgeSeconds > 600) throw new Error('invalid configuration');
  return Object.freeze({ services: Object.freeze([...services]), snapshotFile, maxAgeSeconds });
}
export const defaultConfig = () => validateConfig({ services: [], snapshotFile: null, maxAgeSeconds: 120 });

function parseSnapshot(raw, config, now) {
  if (!strictKeys(raw, ['schema', 'observedAt', 'services']) || raw.schema !== 1 || typeof raw.observedAt !== 'string' || !Array.isArray(raw.services) || raw.services.length > MAX_SERVICES) return unknown();
  const t = Date.parse(raw.observedAt);
  if (!Number.isFinite(t) || new Date(t).toISOString() !== raw.observedAt || t > now) return unknown();
  const result = new Map();
  for (const item of raw.services) {
    if (!strictKeys(item, ['id', 'status']) || !config.services.includes(item.id) || !STATES.has(item.status) || result.has(item.id)) return unknown();
    result.set(item.id, item.status);
  }
  if (now - t > config.maxAgeSeconds * 1000) return { status: 'stale' };
  return { status: 'fresh', statuses: result };
}

export function createReadings(config = defaultConfig(), providers = {}) {
  const validated = validateConfig(config);
  const p = { availableParallelism, loadavg, totalmem, freemem, statfs, readJson: readBoundedJson, now: Date.now, ...providers };
  async function hostStatus() {
    let cpu = unknown(), memory = unknown(), disk = unknown();
    try {
      const logicalConcurrency = p.availableParallelism(), loads = p.loadavg();
      if (integer(logicalConcurrency) && logicalConcurrency > 0 && Array.isArray(loads) && loads.length === 3 && loads.every(n => number(n) && n <= 1e6)) cpu = { status: 'observed', logicalConcurrency, load1: round(loads[0]), load5: round(loads[1]), load15: round(loads[2]) };
    } catch { /* No exception details. */ }
    try {
      const total = p.totalmem(), free = p.freemem();
      if (integer(total) && total > 0 && integer(free) && free <= total) memory = { status: 'observed', totalBytes: total, freeBytes: free };
    } catch { /* unknown */ }
    try {
      const fs = await p.statfs('/');
      const total = fs.bsize * fs.blocks, available = fs.bsize * fs.bavail;
      if ([fs.bsize, fs.blocks, fs.bavail].every(integer) && integer(total) && total > 0 && integer(available) && available <= total) disk = { status: 'observed', totalBytes: total, availableBytes: available };
    } catch { /* unknown */ }
    return { schema: 1, cpu, memory, disk };
  }
  async function serviceStatus(id) {
    if (!validated.services.includes(id)) return { status: 'not_allowed' };
    let snapshot;
    try { snapshot = parseSnapshot(await p.readJson(validated.snapshotFile), validated, p.now()); }
    catch { return unknown(); }
    return snapshot.status !== 'fresh' ? { status: snapshot.status } : { status: snapshot.statuses.get(id) ?? 'unknown' };
  }
  return Object.freeze({ hostStatus, serviceStatus, serviceIds: validated.services });
}
