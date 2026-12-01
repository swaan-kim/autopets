import { runStdio } from '../../integrations/mcp/server.mjs';
import { readFile, writeFile, rename, mkdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';

const folder =
  process.env.AUTOPETS_ARCADE_PREFS_DIR || fileURLToPath(new URL('../../.local/arcade/', import.meta.url));
const path = join(folder, 'focus-preferences.json');
const durations = [1, 5, 15, 30];
const tool = {
  name: 'set_focus_wait',
  description:
    '집중 강아지가 기다릴 시간을 정합니다. 열린 탭, 대화 및 사이트 차단 설정에는 접근하지 않습니다.',
  inputSchema: {
    type: 'object',
    properties: { minutes: { type: 'integer', enum: durations } },
    required: ['minutes'],
    additionalProperties: false,
  },
};
const readTool = {
  name: 'read_focus_wait',
  description: '저장한 대기 시간을 읽습니다.',
  inputSchema: { type: 'object', properties: {}, additionalProperties: false },
};
let initialized = false;
async function session(m) {
  if (!m || m.id == null) return;
  const base = { jsonrpc: '2.0', id: m.id };
  const ok = (result) => ({ ...base, result });
  const err = (code, message) => ({ ...base, error: { code, message } });
  if (m.method === 'initialize') {
    if (initialized || typeof m.params?.protocolVersion !== 'string')
      return err(-32602, 'Invalid initialization');
    initialized = true;
    return ok({
      protocolVersion: '2025-06-18',
      capabilities: { tools: {} },
      serverInfo: { name: 'autopets-focus', version: '0.1.0' },
    });
  }
  if (!initialized) return err(-32002, 'Initialize first');
  if (m.method === 'ping') return ok({});
  if (m.method === 'tools/list') return ok({ tools: [tool, readTool] });
  if (m.method !== 'tools/call') return err(-32601, 'Unknown method');
  const args = m.params?.arguments || {};
  let minutes = 15;
  try {
    if (m.params.name === tool.name && Object.keys(args).length === 1 && durations.includes(args.minutes)) {
      minutes = args.minutes;
      await mkdir(dirname(path), { recursive: true });
      const tmp = path + '.' + randomUUID();
      await writeFile(tmp, JSON.stringify({ minutes }));
      await rename(tmp, path);
    } else if (m.params.name === readTool.name && !Object.keys(args).length) {
      try {
        minutes = JSON.parse(await readFile(path, 'utf8')).minutes;
      } catch (e) {
        if (e.code !== 'ENOENT') throw e;
      }
    } else return err(-32602, 'Expected a supported wait time');
    return ok({ content: [{ type: 'text', text: JSON.stringify({ minutes }) }] });
  } catch {
    return err(-32603, 'Could not read or save the wait time');
  }
}
await runStdio({ session });
