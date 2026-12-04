// "What's new" panel in the Hero. Newest first. The weekly refresh (refresh-content skill)
// rolls `whatsNewSince` forward and adds entries; manual edits are fine too.
// `area` is one of: 'Models', 'News & events', 'Guides & tools', 'Site'.
export const whatsNewSince = '2026-11-27';

export const whatsNew = [
  { date: '2026-12-04', area: 'Models', text: 'GPT-5.6 Sol pricing raised to $5 / $30 per 1M tokens.' },
  { date: '2026-12-04', area: 'Models', text: 'Gemini 4 Carbon introductory pricing ended; it now costs $4 / $20 per 1M tokens.' },
  { date: '2026-12-04', area: 'Models', text: 'Gemini 4 Argon marked deprecated (retires December 15, 2026), replaced by Gemini 4 Carbon; its price is now $4 / $20 per 1M tokens.' },
  { date: '2026-12-04', area: 'Models', text: 'Claude Opus 4.5 marked deprecated (retires January 22, 2027), replaced by Claude Opus 5.5.' },
  { date: '2026-12-04', area: 'Models', text: 'Claude Sonnet 4.5, Gemini 2.5 Pro and Gemini 2.5 Flash are now retired.' },
  { date: '2026-12-04', area: 'Models', text: 'GPT-5, GPT-5.1, GPT-5.3 Codex, o3 and o3-pro now point to GPT-6.2 Sol as their replacement.' },
  { date: '2026-12-03', area: 'News & events', text: 'Headlines and community events refreshed every day.' },
];
