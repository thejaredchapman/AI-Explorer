// "What's new" panel in the Hero. Newest first. The weekly refresh (refresh-content skill)
// rolls `whatsNewSince` forward and adds entries; manual edits are fine too.
// `area` is one of: 'Models', 'News & events', 'Guides & tools', 'Site'.
import type { WhatsNewEntry } from '../types.ts';

export const whatsNewSince = '2026-12-14';

export const whatsNew: WhatsNewEntry[] = [
  { date: '2026-12-21', area: 'Models', text: 'Claude Opus 5.6 ($4 / $20 per 1M tokens) and Claude Sonnet 5.6 ($2 / $10 per 1M tokens) added, both with 1M context.' },
  { date: '2026-12-21', area: 'Models', text: 'Gemini Helium added ($1.50 / $7.50 per 1M tokens, 1M context).' },
  { date: '2026-12-21', area: 'Models', text: 'Gemini 4 Argon is now marked retired; its December 15 shutdown has passed and Gemini 4 Carbon replaces it.' },
  { date: '2026-12-21', area: 'Models', text: 'Claude Opus 4.5 and Claude Sonnet 4.5 now point to Claude Opus 5.6 and Claude Sonnet 5.6 as their replacements.' },
  { date: '2026-12-17', area: 'News & events', text: 'AI news is now summarized by topic across more outlets, and the news panel has a new title.' },
  { date: '2026-12-17', area: 'News & events', text: 'The deprecation list is capped to the most relevant entries, and past-due deprecations show as retired.' },
  { date: '2026-12-17', area: 'News & events', text: 'A weekly news summary and model deprecation notices were added to the news section.' },
  { date: '2026-12-15', area: 'News & events', text: 'Headlines and community events refreshed every two days.' },
];
