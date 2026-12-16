// Runs the real scripts with Node against a throwaway copy of the repo. The
// Anthropic API and the news/calendar hosts are faked, so no key or network is needed.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { execFile, execFileSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { promisify } from 'node:util';

const run = promisify(execFile);
const repo = resolve(import.meta.dirname, '..');
let dir: string;
let server: Server;
let baseURL: string;
let mode: 'ok' | 'refuse' = 'ok';

type Block = { type: 'tool_use'; id: string; name: string; input: unknown } | { type: 'text'; text: string };

function sse(blocks: Block[], stopReason: string) {
  const events: [string, object][] = [['message_start', { message: {
    id: 'msg', type: 'message', role: 'assistant', model: 'fake', content: [], stop_reason: null, stop_sequence: null,
    usage: { input_tokens: 10, output_tokens: 1 },
  } }]];
  blocks.forEach((b, index) => {
    const start = b.type === 'text' ? { type: 'text', text: '' } : { ...b, input: {} };
    const delta = b.type === 'text' ? { type: 'text_delta', text: b.text } : { type: 'input_json_delta', partial_json: JSON.stringify(b.input) };
    events.push(['content_block_start', { index, content_block: start }]);
    events.push(['content_block_delta', { index, delta }]);
    events.push(['content_block_stop', { index }]);
  });
  events.push(['message_delta', { delta: { stop_reason: stopReason, stop_sequence: null }, usage: { output_tokens: 5 } }]);
  events.push(['message_stop', {}]);
  return events.map(([type, data]) => `event: ${type}\ndata: ${JSON.stringify({ type, ...data })}\n\n`).join('');
}

const read = (file: string) => readFileSync(join(dir, file), 'utf8');
const git = (...args: string[]) => execFileSync('git', args, { cwd: dir, encoding: 'utf8' });

function refresh() {
  return run(process.execPath, ['scripts/refresh-agent.ts'], {
    cwd: dir,
    env: { PATH: process.env.PATH, HOME: dir, ANTHROPIC_API_KEY: 'test', ANTHROPIC_BASE_URL: baseURL, REFRESH_OUT_DIR: dir },
  });
}

beforeAll(async () => {
  dir = mkdtempSync(join(tmpdir(), 'refresh-e2e-'));
  for (const path of ['scripts', 'src/data', 'src/types.ts', '.claude/skills', 'package.json']) {
    cpSync(join(repo, path), join(dir, path), { recursive: true });
  }
  symlinkSync(join(repo, 'node_modules'), join(dir, 'node_modules'));
  git('init', '-q');
  git('add', 'src', 'scripts');
  git('-c', 'user.name=t', '-c', 'user.email=t@example.com', 'commit', '-qm', 'seed');

  server = createServer((req, res) => {
    let body = '';
    req.on('data', (chunk) => (body += chunk));
    req.on('end', () => {
      const { messages } = JSON.parse(body);
      const prompt = JSON.stringify(messages[0]);
      res.writeHead(200, { 'content-type': 'text/event-stream' });
      if (mode === 'refuse') return res.end(sse([{ type: 'text', text: 'no' }], 'refusal'));
      // The SDK uses message threads: a follow-up request carries only the new tool results.
      if (prompt.includes('"tool_result"')) return res.end(sse([{ type: 'text', text: 'done' }], 'end_turn'));
      const calls: Block[] = [{ type: 'tool_use', id: 't2', name: 'submit_report', input: { notes: 'checked' } }];
      if (prompt.includes("Carry out step 6")) {
        calls.unshift({ type: 'tool_use', id: 't1', name: 'edit_file', input: {
          old_string: 'export const whatsNew: WhatsNewEntry[] = [', new_string: "export const whatsNew: WhatsNewEntry[] = [\n  { date: '2026-01-01', area: 'Site', text: 'from the test' },",
        } });
      }
      res.end(sse(calls, 'tool_use'));
    });
  });
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
  baseURL = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

afterAll(() => {
  server.close();
  rmSync(dir, { recursive: true, force: true });
});

describe('refresh agent', () => {
  it('restores the data files when every group fails', async () => {
    mode = 'refuse';
    await expect(refresh()).rejects.toThrow('Every group failed');
    expect(git('status', '--porcelain', 'src')).toBe('');
  });

  it('stamps dates, applies edits and writes the PR title and body', async () => {
    mode = 'ok';
    const today = new Date().toISOString().slice(0, 10);
    const { stdout } = await refresh();
    expect(stdout).toContain('edited src/data/whatsNew.ts');
    expect(read('src/data/llmData.ts')).toContain(`export const dataAsOf = '${today}';`);
    expect(read('src/data/whatsNew.ts')).toContain('from the test');
    expect(read('pr-title.txt')).toBe(`weekly refresh: no model changes (${today})\n`);
    expect(read('pr-body.md')).toContain('checked');
    expect(read('pr-body.md')).not.toContain('Not completed');
  });
});

describe('fetch scripts', () => {
  const fetchWith = (script: string, stub: string) => {
    writeFileSync(join(dir, 'stub.mjs'), stub);
    return run(process.execPath, ['--import', './stub.mjs', script], { cwd: dir, env: { PATH: process.env.PATH, NEWS_API_KEY: 'test' } });
  };

  it('keeps only AI headlines', async () => {
    await fetchWith('scripts/fetch-ai-news.ts', `globalThis.fetch = async () => new Response(JSON.stringify({ status: 'ok', articles: [
      { title: 'OpenAI ships a thing', url: 'https://x.test/a', publishedAt: new Date().toISOString() },
      { title: 'Local bake sale', url: 'https://x.test/b', publishedAt: new Date().toISOString() },
    ] }));`);
    const news = read('src/data/aiNews.json');
    expect(news).toContain('OpenAI ships a thing');
    expect(news).not.toContain('bake sale');
  });

  it('parses upcoming calendar events', async () => {
    await fetchWith('scripts/fetch-community-events.ts', `const d = new Date(Date.now() + 86400000).toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
      globalThis.fetch = async () => new Response(['BEGIN:VCALENDAR', 'BEGIN:VEVENT', 'DTSTART:' + d, 'SUMMARY:Test meetup',
        'DESCRIPTION:https://luma.com/abc', 'LOCATION:Los Angeles', 'URL:https://luma.com/abc', 'END:VEVENT', 'END:VCALENDAR'].join('\\r\\n'));`);
    expect(read('src/data/communityEvents.json')).toContain('Test meetup');
  });
});
