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
    return run(process.execPath, ['--import', './stub.mjs', script], { cwd: dir, env: { PATH: process.env.PATH, TAVILY_API_KEY: 'test' } });
  };

  it('keeps only AI headlines, sends the Tavily key, and merges with stories on file', async () => {
    const day = 86400000;
    const old = (title: string, url: string, ageDays: number) => ({ title, url, outlet: 'The Verge', domain: 'theverge.com', description: '', author: null, publishedAt: new Date(Date.now() - ageDays * day).toISOString() });
    const file = join(dir, 'src/data/aiNews.json');
    writeFileSync(file, JSON.stringify({ updatedAt: null, from: null, to: null, outlets: [], articles: [old('Kept AI story from last week', 'https://x.test/old1', 7), old('Expired AI story from long ago', 'https://x.test/old2', 45)] }));
    await fetchWith('scripts/fetch-ai-news.ts', `globalThis.fetch = async (url, init) => {
      if (url !== 'https://api.tavily.com/search' || init.headers.Authorization !== 'Bearer test') return new Response('{}', { status: 401 });
      const sent = JSON.parse(init.body);
      if (sent.topic !== 'news') return new Response('{}', { status: 400 });
      if (sent.include_answer) return new Response(JSON.stringify({ answer: 'Weekly AI summary text.', results: [{ title: 'Verge story', url: 'https://www.theverge.com/s', content: 'x' }] }));
      if (sent.include_domains.length !== 1) return new Response('{}', { status: 400 });
      return new Response(JSON.stringify({ results: [
        { title: 'OpenAI ships a thing', url: 'https://x.test/a', content: 'snippet', published_date: new Date().toUTCString() },
        { title: 'Local bake sale', url: 'https://x.test/b', content: 'cake', published_date: new Date().toUTCString() },
        { title: 'OpenAI story with no date', url: 'https://x.test/c', content: 'nodate' },
      ] }));
    };`);
    const news = read('src/data/aiNews.json');
    expect(news).toContain('OpenAI ships a thing');
    expect(news).not.toContain('bake sale');
    expect(news).not.toContain('no date');
    expect(news).toContain('Kept AI story from last week');
    expect(news).not.toContain('Expired AI story');
    const parsed = JSON.parse(news);
    // All three topic requests get the same fake answer, so duplicates collapse to one paragraph.
    expect(parsed.summary.text).toBe('Weekly AI summary text.');
    expect(parsed.summary.sources).toEqual([{ title: 'Verge story', url: 'https://www.theverge.com/s', outlet: 'The Verge' }]);
  });

  it('builds one paragraph per topic and skips a topic that fails', async () => {
    const file = join(dir, 'src/data/aiNews.json');
    writeFileSync(file, JSON.stringify({ updatedAt: null, from: null, to: null, outlets: [], articles: [] }));
    await fetchWith('scripts/fetch-ai-news.ts', `globalThis.fetch = async (url, init) => {
      const sent = JSON.parse(init.body);
      if (!sent.include_answer) return new Response(JSON.stringify({ results: [] }));
      if (sent.query.includes('regulation')) return new Response(JSON.stringify({ answer: 'Policy paragraph.', results: [{ title: 'P', url: 'https://apnews.com/p' }] }));
      if (sent.query.includes('models')) return new Response(JSON.stringify({ answer: 'Products paragraph.', results: [{ title: 'M', url: 'https://www.theverge.com/m' }] }));
      return new Response('{}', { status: 500 });
    };`);
    const { summary } = JSON.parse(read('src/data/aiNews.json'));
    expect(summary.text).toBe('Policy paragraph.\n\nProducts paragraph.');
    expect(summary.sources.map((x: { outlet: string }) => x.outlet)).toEqual(['AP News', 'The Verge']);
  });

  it('keeps the previous summary when the summary request fails', async () => {
    const file = join(dir, 'src/data/aiNews.json');
    writeFileSync(file, JSON.stringify({ updatedAt: null, from: null, to: null, outlets: [], summary: { text: 'Old summary', generatedAt: '2026-01-01T00:00:00Z', sources: [] }, articles: [] }));
    await fetchWith('scripts/fetch-ai-news.ts', `globalThis.fetch = async (url, init) => {
      const sent = JSON.parse(init.body);
      if (sent.include_answer) return new Response('{}', { status: 500 });
      return new Response(JSON.stringify({ results: [{ title: 'OpenAI ships a thing', url: 'https://x.test/a', published_date: new Date().toUTCString() }] }));
    };`);
    expect(JSON.parse(read('src/data/aiNews.json')).summary.text).toBe('Old summary');
  });

  it('rejects a "no coverage" summary and keeps the previous one', async () => {
    const file = join(dir, 'src/data/aiNews.json');
    writeFileSync(file, JSON.stringify({ updatedAt: null, from: null, to: null, outlets: [], summary: { text: 'Good summary', generatedAt: '2026-01-01T00:00:00Z', sources: [] }, articles: [] }));
    await fetchWith('scripts/fetch-ai-news.ts', `globalThis.fetch = async (url, init) => {
      const sent = JSON.parse(init.body);
      if (sent.include_answer) return new Response(JSON.stringify({ answer: 'The sources do not cover the past week.', results: [] }));
      return new Response(JSON.stringify({ results: [] }));
    };`);
    expect(JSON.parse(read('src/data/aiNews.json')).summary.text).toBe('Good summary');
  });

  it('parses upcoming calendar events', async () => {
    await fetchWith('scripts/fetch-community-events.ts', `const d = new Date(Date.now() + 86400000).toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
      globalThis.fetch = async () => new Response(['BEGIN:VCALENDAR', 'BEGIN:VEVENT', 'DTSTART:' + d, 'SUMMARY:Test meetup',
        'DESCRIPTION:https://luma.com/abc', 'LOCATION:Los Angeles', 'URL:https://luma.com/abc', 'END:VEVENT', 'END:VCALENDAR'].join('\\r\\n'));`);
    expect(read('src/data/communityEvents.json')).toContain('Test meetup');
  });
});
