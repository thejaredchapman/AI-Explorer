// "What's new" panel in the Hero. Newest first. The weekly refresh (refresh-content skill)
// rolls `whatsNewSince` forward and adds entries; manual edits are fine too.
// `area` is one of: 'Models', 'News & events', 'Guides & tools', 'Site'.
import type { WhatsNewEntry } from '../types.ts';

export const whatsNewSince = '2026-12-06';

export const whatsNew: WhatsNewEntry[] = [
  { date: '2026-12-13', area: 'Models', text: 'Grok 4.7 and Grok 4.6 added ($2 / $6 per 1M tokens, 500K context).' },
  { date: '2026-12-13', area: 'Models', text: 'Grok 4.5 price cut to $2 / $6 per 1M tokens, and its context window raised to 500K.' },
  { date: '2026-12-13', area: 'Models', text: 'DeepSeek-V4-Pro added ($1.32 / $3.96 per 1M tokens at peak rates, 1M context).' },
  { date: '2026-12-13', area: 'Models', text: 'Mistral Small 4 updated to the 119B mixture-of-experts model with 256K context, now $0.15 / $0.60 per 1M tokens.' },
  { date: '2026-12-13', area: 'Models', text: 'A retired Mistral coding model now points to Mistral Small 4 as its replacement.' },
  { date: '2026-12-13', area: 'News & events', text: 'Headlines and community events refreshed every day.' },
  { date: '2026-12-13', area: 'Models', text: 'GPT-5.5 ($5 / $30 per 1M tokens) and GPT-5.5 Pro ($30 / $180 per 1M tokens) added.' },
  { date: '2026-12-13', area: 'Models', text: 'GPT-5.4 ($2.50 / $15), GPT-5.4 Pro ($30 / $180) and GPT-5.4 mini ($0.75 / $4.50 per 1M tokens) added.' },
  { date: '2026-12-13', area: 'Models', text: 'GPT-5.2 Pro added ($21 / $168 per 1M tokens), listed as legacy with GPT-5.5 Pro as its replacement.' },
  { date: '2026-12-13', area: 'Models', text: 'GPT-5.2 marked legacy, with GPT-6.3 Astra as its replacement; its card no longer claims audio support.' },
  { date: '2026-12-13', area: 'Models', text: 'GPT-6.1 Sol cached input price corrected to $0.10 per 1M tokens.' },
  { date: '2026-12-11', area: 'Models', text: 'GPT-6.3 Astra added ($8 / $40 per 1M tokens), OpenAI\'s new flagship.' },
  { date: '2026-12-11', area: 'Models', text: 'Claude Opus 4.7 added ($5 / $25 per 1M tokens), listed as legacy with Claude Opus 5.5 as its replacement.' },
  { date: '2026-12-11', area: 'Models', text: 'GPT-5.6 Sol price corrected to $5 / $30 per 1M tokens.' },
  { date: '2026-12-11', area: 'Models', text: 'Gemini 4 Carbon and Gemini 4 Argon now show list price of $4 / $20 per 1M tokens after introductory pricing ended.' },
  { date: '2026-12-11', area: 'Models', text: 'Gemini 4 Argon marked deprecated; it retires December 15, 2026 and is replaced by Gemini 4 Carbon.' },
  { date: '2026-12-11', area: 'Models', text: 'Claude Opus 4.5 marked deprecated; it retires January 22, 2027 and is replaced by Claude Opus 5.5.' },
  { date: '2026-12-11', area: 'Models', text: 'GPT-5, GPT-5 mini, GPT-5 nano, o3 and o3-pro shut down on December 11, 2026 and are now marked retired.' },
  { date: '2026-12-11', area: 'Models', text: 'Claude Sonnet 4.5, Gemini 2.5 Pro and Gemini 2.5 Flash are now marked retired.' },
  { date: '2026-12-11', area: 'Models', text: 'GPT-5, GPT-5.1, GPT-5.3 Codex, o3 and o3-pro now point to GPT-6.2 Sol as their replacement.' },
];
