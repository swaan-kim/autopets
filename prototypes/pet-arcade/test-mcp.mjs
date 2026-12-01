import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
const dir = mkdtempSync(join(tmpdir(), 'autopets-focus-'));
const messages = [
  ['initialize', { protocolVersion: '2025-06-18' }],
  ['tools/list', {}],
  ['tools/call', { name: 'set_focus_wait', arguments: { minutes: 5 } }],
  ['tools/call', { name: 'read_focus_wait', arguments: {} }],
  ['tools/call', { name: 'set_focus_wait', arguments: { minutes: 1, strict: true } }],
];
const input =
  messages.map(([method, params], id) => JSON.stringify({ jsonrpc: '2.0', id, method, params })).join('\n') +
  '\n';
const p = spawnSync(process.execPath, [fileURLToPath(new URL('focus-mcp.mjs', import.meta.url))], {
  env: { ...process.env, AUTOPETS_ARCADE_PREFS_DIR: dir },
  encoding: 'utf8',
  input,
});
assert.equal(p.status, 0, p.stderr);
const out = p.stdout
  .trim()
  .split('\n')
  .map((x) => JSON.parse(x));
assert.equal(out[0].result.serverInfo.name, 'autopets-focus');
assert.equal(out[1].result.tools.length, 2);
assert.equal(JSON.parse(out[3].result.content[0].text).minutes, 5);
assert.equal(out[4].error.code, -32602);
assert.equal(JSON.parse(readFileSync(join(dir, 'focus-preferences.json'), 'utf8')).minutes, 5);
console.log('Optional personal-AI tool passed: initialize, discovery, write, read, reject strict settings.');
