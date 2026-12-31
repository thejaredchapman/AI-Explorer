// "What's new" panel in the Hero. Newest first. The weekly refresh (refresh-content skill)
// rolls `whatsNewSince` forward and adds entries; manual edits are fine too.
// `area` is one of: 'Models', 'News & events', 'Guides & tools', 'Site'.
import type { WhatsNewEntry } from '../types.ts';

export const whatsNewSince = '2026-12-24';

export const whatsNew: WhatsNewEntry[] = [
  { date: '2026-12-31', area: 'Models', text: 'Mercury 3 added ($0.20 / $0.70 per 1M tokens, 1M context).' },
  { date: '2026-12-31', area: 'Models', text: 'Grok 4.3 ($1.25 / $2.50 per 1M tokens, 1M context) and Grok Build 0.1 ($1 / $2 per 1M tokens, 256K context) added.' },
  { date: '2026-12-31', area: 'Models', text: 'Mercury 2 max output raised from 8K to 50K tokens.' },
  { date: '2026-12-31', area: 'Models', text: 'DeepSeek-V4.1-Flash is now served by version DeepSeek-V4.1-Flash-1214.' },
  { date: '2026-12-31', area: 'Models', text: 'A Jamba model is now marked retired.' },
  { date: '2026-12-31', area: 'News & events', text: 'Headlines and community events refreshed every two days.' },
];
