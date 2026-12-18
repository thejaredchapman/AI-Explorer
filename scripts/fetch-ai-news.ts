#!/usr/bin/env node
// Fetch recent AI headlines from selected outlets via Tavily (topic "news") and
// merge them into src/data/aiNews.json for the "AI in the News" section.
// Tavily returns at most 20 results per request, so new stories are merged into
// the existing file and anything older than 30 days is dropped.
//
// Usage: TAVILY_API_KEY=... node scripts/fetch-ai-news.ts
// The key is sent in the Authorization header and is never written to disk.

import { readFile, writeFile } from 'node:fs/promises';

const OUTLETS = [
  { domain: 'apnews.com', name: 'AP News' },
  { domain: 'cnn.com', name: 'CNN' },
  { domain: 'foxnews.com', name: 'Fox News' },
  { domain: 'bloomberg.com', name: 'Bloomberg' },
  { domain: 'theverge.com', name: 'The Verge' },
  { domain: 'gizmodo.com', name: 'Gizmodo' },
];

// Tavily takes natural-language queries (max ~400 chars), not boolean operators.
// The headline filter below does the strict AI check.
const QUERY = 'artificial intelligence AI news OpenAI ChatGPT Anthropic Claude Gemini Copilot chatbot DeepSeek Grok xAI';
// Strict AI-only filter. A story is kept only if its HEADLINE is about AI;
// a passing mention in the summary or body is not enough.
// Case-sensitive acronyms, so "Ai Weiwei" or "agi" in other words don't match.
const AI_ACRONYM = /\b(AI|A\.I\.|AGI|LLMs?|xAI|GPT-?\d[\w.]*)\b/;
// Unambiguous AI terms, companies, products and people, any case.
const AI_TERMS = /\b(artificial intelligence|machine learning|deep learning|neural networks?|large language models?|language models?|superintelligence|agentic|chatbots?|deepfakes?|OpenAI|ChatGPT|Anthropic|DeepSeek|Midjourney|Hugging Face|Perplexity AI|Mistral AI|Character\.ai|Suno|Grok|Sora|Sam Altman|Dario Amodei|Demis Hassabis)\b/i;
// Names that are ambiguous on their own (zodiac Gemini, car copilots, people named Claude)
// only count with a clear AI or company signal in the same headline.
const AI_QUALIFIED = /\b(Google'?s? Gemini|Gemini (AI|chatbot|app|model|for|in|Live|Pro|Flash|Ultra)|(Microsoft|GitHub)'?s? Copilot|Claude (AI|chatbot|model|Code|Opus|Sonnet|Haiku)|Anthropic'?s? Claude)\b/i;
type TavilyResult = { title?: string; url?: string; content?: string; published_date?: string };
type Article = { title: string; description: string; url: string; outlet: string; domain: string; author: string | null; publishedAt: string };

const isAiHeadline = (title: string) => AI_ACRONYM.test(title) || AI_TERMS.test(title) || AI_QUALIFIED.test(title);

const DAYS = 30;
const SUMMARY_DAYS = 14;
const PER_OUTLET = 20; // Tavily's maximum max_results; 6 requests per run
const OUT_FILE = new URL('../src/data/aiNews.json', import.meta.url);

const key = process.env.TAVILY_API_KEY;
if (!key) {
  console.error('TAVILY_API_KEY is not set.');
  process.exit(1);
}

const now = new Date();
const cutoff = new Date(now.getTime() - DAYS * 24 * 60 * 60 * 1000);
const from = cutoff.toISOString().slice(0, 10);
const to = now.toISOString().slice(0, 10);

const clean = (s: unknown) => (typeof s === 'string' ? s.replace(/\s+/g, ' ').trim() : '');
const isHttps = (u: string) => {
  try { return new URL(u).protocol === 'https:'; } catch { return false; }
};

async function fetchOutlet({ domain, name }: (typeof OUTLETS)[number]): Promise<Article[]> {
  const res = await fetch('https://api.tavily.com/search', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', 'User-Agent': 'ai-explorer-news/1.0' },
    body: JSON.stringify({
      query: QUERY,
      topic: 'news',
      days: DAYS,
      include_domains: [domain],
      max_results: PER_OUTLET,
      search_depth: 'basic',
    }),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok || !Array.isArray(body.results)) {
    const detail = body?.detail?.error || body?.error || '';
    throw new Error(`${name}: ${res.status} ${detail}`.trim());
  }
  const out: Article[] = [];
  for (const r of body.results as TavilyResult[]) {
    const title = clean(r.title);
    const published = r.published_date ? new Date(r.published_date) : null;
    if (!title || !r.url || !isHttps(r.url) || !published || Number.isNaN(published.getTime())) continue;
    if (!isAiHeadline(title) || published < cutoff) continue;
    out.push({
      title,
      description: clean(r.content).slice(0, 300),
      url: r.url,
      outlet: name,
      domain,
      author: null,
      publishedAt: published.toISOString(),
    });
  }
  return out;
}

// Three extra requests ask Tavily for short written summaries of the last two weeks, one per
// topic, each limited to the outlets that cover it best. Together they give one paragraph on
// policy and safety, one on products and models, and one on business. Tavily writes each from
// its search results, so every claim traces back to the listed sources. A topic that fails or
// answers "no coverage" is skipped; if all three fail the previous summary is kept.
const NO_ANSWER = /^(the )?(provided )?(sources?|search results?|articles?|information)\b[^.]{0,80}\b(do(es)? not|don't|doesn't|no )\b|^(i )?(could not|couldn't|cannot|can't|unable to)\b/i;
type Summary = { text: string; generatedAt: string; sources: { title: string; url: string; outlet: string }[] };
const byDomains = (...d: string[]) => d;
const SUMMARY_TOPICS = [
  { query: 'AI regulation, policy, safety and politics news', domains: byDomains('apnews.com', 'cnn.com', 'foxnews.com', 'bloomberg.com') },
  { query: 'new AI models, products and launches', domains: byDomains('theverge.com', 'gizmodo.com', 'bloomberg.com', 'cnn.com') },
  { query: 'AI companies, funding, deals and business news', domains: byDomains('bloomberg.com', 'foxnews.com', 'cnn.com', 'theverge.com') },
];

async function fetchTopicSummary({ query, domains }: (typeof SUMMARY_TOPICS)[number]) {
  const res = await fetch('https://api.tavily.com/search', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', 'User-Agent': 'ai-explorer-news/1.0' },
    body: JSON.stringify({
      query,
      topic: 'news',
      days: SUMMARY_DAYS,
      include_domains: domains,
      max_results: PER_OUTLET,
      search_depth: 'advanced',
      include_answer: 'advanced',
    }),
  });
  const body = await res.json().catch(() => ({}));
  const text = typeof body.answer === 'string' ? body.answer.trim() : '';
  if (!res.ok || !text) throw new Error(`summary (${query}): ${res.status} ${body?.detail?.error || 'no answer returned'}`.trim());
  // Tavily sometimes answers with what it could not find. Skip that topic instead.
  if (NO_ANSWER.test(text)) throw new Error(`summary (${query}): Tavily returned a "no coverage" answer`);
  const sources: Summary['sources'] = [];
  for (const r of (body.results ?? []) as TavilyResult[]) {
    const o = OUTLETS.find((x) => r.url && new URL(r.url).hostname.replace(/^www\./, '').endsWith(x.domain));
    if (r.title && r.url && isHttps(r.url) && o && sources.length < 3) sources.push({ title: clean(r.title), url: r.url, outlet: o.name });
  }
  return { text, sources };
}

async function fetchSummary(): Promise<{ summary: Summary | null; errors: string[] }> {
  const settled = await Promise.allSettled(SUMMARY_TOPICS.map(fetchTopicSummary));
  const errors = settled.filter((r): r is PromiseRejectedResult => r.status === 'rejected').map((r) => r.reason.message);
  const parts = settled.filter((r): r is PromiseFulfilledResult<Awaited<ReturnType<typeof fetchTopicSummary>>> => r.status === 'fulfilled').map((r) => r.value);
  const seenText = new Set<string>();
  const seenUrl = new Set<string>();
  const paragraphs: string[] = [];
  const sources: Summary['sources'] = [];
  for (const p of parts) {
    if (seenText.has(p.text)) continue;
    seenText.add(p.text);
    paragraphs.push(p.text.replace(/\s*\n+\s*/g, ' '));
    for (const src of p.sources) if (!seenUrl.has(src.url)) { seenUrl.add(src.url); sources.push(src); }
  }
  if (!paragraphs.length) return { summary: null, errors };
  return { summary: { text: paragraphs.join('\n\n'), generatedAt: now.toISOString(), sources }, errors };
}

const [results, summaryResult] = await Promise.all([
  Promise.allSettled(OUTLETS.map(fetchOutlet)),
  fetchSummary(),
]);
summaryResult.errors.forEach((e) => console.error(`warning: ${e}`));
const errors = results.filter((r) => r.status === 'rejected').map((r) => r.reason.message);
errors.forEach((e) => console.error(`warning: ${e}`));

if (errors.length === OUTLETS.length) {
  console.error('Every request failed; keeping the existing news file.');
  process.exit(1);
}

// Stories already on file, kept while they are still inside the 30-day window.
let previous: Article[] = [];
let previousSummary: Summary | null = null;
try {
  const old = JSON.parse(await readFile(OUT_FILE, 'utf8'));
  previous = old.articles ?? [];
  previousSummary = old.summary ?? null;
} catch { /* first run or unreadable file: start fresh */ }
const known = new Set(OUTLETS.map((o) => o.domain));
const kept = previous.filter((a) => known.has(a.domain) && new Date(a.publishedAt) >= cutoff);

// Merge, drop duplicates (same URL or same headline), newest first.
const seen = new Set<string>();
const articles = [
  ...results.filter((r): r is PromiseFulfilledResult<Article[]> => r.status === 'fulfilled').flatMap((r) => r.value),
  ...kept,
]
  .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
  .filter((a) => {
    const k1 = a.url.split('?')[0];
    const k2 = a.title.toLowerCase();
    if (seen.has(k1) || seen.has(k2)) return false;
    seen.add(k1); seen.add(k2);
    return true;
  });

const data = {
  updatedAt: now.toISOString(),
  from,
  to,
  outlets: OUTLETS.map((o) => ({
    ...o,
    count: articles.filter((a) => a.domain === o.domain).length,
    error: errors.find((e) => e.startsWith(`${o.name}:`)) ? 'unavailable' : null,
  })),
  summary: summaryResult.summary ?? previousSummary,
  articles,
};

await writeFile(OUT_FILE, `${JSON.stringify(data, null, 2)}\n`);
console.log(`Wrote ${articles.length} articles (${from} to ${to}); ${errors.length} outlet(s) failed.`);
