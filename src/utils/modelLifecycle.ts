import type { LifecycleStatus, LlmModel } from '../types';
import { llmModels } from '../data/llmData';

// Optional `lifecycle` field on a model in llmData.ts. Omit it for active models.
//   status:      'legacy'     still available, provider recommends a newer model
//                'deprecated' still callable, has an announced retirement date
//                'retired'    no longer callable through the provider's API
//   retiresOn:   'YYYY-MM-DD' scheduled retirement (deprecated) or the date it retired (retired)
//   replacement: id of the recommended model in llmModels
//   source:      URL of the provider page the status came from
export const LIFECYCLE_LABELS: Record<LifecycleStatus, string> = { legacy: 'Legacy', deprecated: 'Deprecated', retired: 'Retired' };

const byId = Object.fromEntries(llmModels.map((m) => [m.id, m]));

export const isRetired = (m: LlmModel) => m.lifecycle?.status === 'retired';

export const replacementFor = (m: LlmModel): LlmModel | undefined => (m.lifecycle?.replacement ? byId[m.lifecycle.replacement] : undefined);

export const fmtDate = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' });

// One-line human summary, e.g. "Deprecated · retires Nov 30, 2026"
export function lifecycleSummary(m: LlmModel) {
  const lc = m.lifecycle;
  if (!lc || !LIFECYCLE_LABELS[lc.status]) return null;
  const label = LIFECYCLE_LABELS[lc.status];
  if (!lc.retiresOn) return label;
  return `${label} · ${lc.status === 'retired' ? 'retired' : 'retires'} ${fmtDate(lc.retiresOn)}`;
}

// Deprecated models with a retirement date today or later, soonest first.
export function upcomingRetirements(today = new Date().toISOString().slice(0, 10)) {
  return llmModels
    .filter((m: LlmModel) => m.lifecycle?.status === 'deprecated' && m.lifecycle.retiresOn && m.lifecycle.retiresOn >= today)
    .sort((a, b) => a.lifecycle!.retiresOn!.localeCompare(b.lifecycle!.retiresOn!));
}

// Notices for the news section: deprecated models (soonest retirement first, undated last)
// followed by models retired within the last `recentDays` days (most recent first).
export function deprecationNotices(today = new Date().toISOString().slice(0, 10), recentDays = 45) {
  const cutoff = new Date(new Date(`${today}T00:00:00Z`).getTime() - recentDays * 86400000).toISOString().slice(0, 10);
  const deprecated = llmModels
    .filter((m: LlmModel) => m.lifecycle?.status === 'deprecated')
    .sort((a, b) => (a.lifecycle!.retiresOn ?? '9999').localeCompare(b.lifecycle!.retiresOn ?? '9999'));
  const retired = llmModels
    .filter((m: LlmModel) => m.lifecycle?.status === 'retired' && m.lifecycle.retiresOn && m.lifecycle.retiresOn >= cutoff && m.lifecycle.retiresOn <= today)
    .sort((a, b) => b.lifecycle!.retiresOn!.localeCompare(a.lifecycle!.retiresOn!));
  return [...deprecated, ...retired];
}
