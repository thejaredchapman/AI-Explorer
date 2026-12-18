import { describe, expect, it } from 'vitest';
import { llmModels, capabilityLabels } from '../src/data/llmData.ts';
import { gradeOf, scoreOf } from '../src/data/useCaseData.ts';
import { lifecycleSummary, replacementFor, upcomingRetirements } from '../src/utils/modelLifecycle.ts';
import { buildMarkdown } from '../src/utils/llmMarkdown.ts';

describe('model data', () => {
  it('has unique ids and complete capability scores', () => {
    expect(new Set(llmModels.map((m) => m.id)).size).toBe(llmModels.length);
    const keys = Object.keys(capabilityLabels).sort();
    for (const m of llmModels) expect(Object.keys(m.capabilities).sort(), m.id).toEqual(keys);
  });
  it('only names replacements that exist', () => {
    for (const m of llmModels.filter((x) => x.lifecycle?.replacement)) expect(replacementFor(m), m.id).toBeDefined();
  });
});

describe('lifecycle', () => {
  const [base] = llmModels;
  it('summarises status and date', () => {
    expect(lifecycleSummary({ ...base, lifecycle: undefined })).toBeNull();
    expect(lifecycleSummary({ ...base, lifecycle: { status: 'deprecated', retiresOn: '2026-11-30', source: '' } })).toBe('Deprecated · retires Nov 30, 2026');
  });
  it('lists upcoming retirements soonest first', () => {
    const dates = upcomingRetirements('2026-01-01').map((m) => m.lifecycle!.retiresOn!);
    expect(dates).toEqual([...dates].sort());
  });
});

describe('use case grading', () => {
  it.each([['', 0, 'A'], ['P', 1, 'B'], ['H', 2, 'C'], ['HS', 4, 'D']])('%s scores %i, grade %s', (flags, score, grade) => {
    expect(scoreOf(flags)).toBe(score);
    expect(gradeOf(flags)).toBe(grade);
  });
});

describe('markdown export', () => {
  it('includes every model', () => {
    const md = buildMarkdown();
    for (const m of llmModels) expect(md).toContain(`### ${m.name}`);
  });
});

describe('deprecationNotices', () => {
  it('lists deprecated models first, then retired ones, newest retirement first', async () => {
    const { deprecationNotices } = await import('../src/utils/modelLifecycle');
    const all = deprecationNotices('2026-12-17');
    const statuses = all.map((n) => n.status);
    const firstRetired = statuses.indexOf('retired');
    expect(firstRetired).toBeGreaterThan(0);
    expect(statuses.slice(0, firstRetired).every((x) => x === 'deprecated')).toBe(true);
    expect(statuses.slice(firstRetired).every((x) => x === 'retired')).toBe(true);
    const dates = all.slice(firstRetired).map((n) => n.model.lifecycle!.retiresOn!);
    expect(dates).toEqual([...dates].sort().reverse());
  });

  it('treats a deprecated model past its retirement date as retired, and flags recent retirements', async () => {
    const { deprecationNotices } = await import('../src/utils/modelLifecycle');
    const target = llmModels.find((m) => m.lifecycle?.status === 'deprecated' && m.lifecycle.retiresOn)!;
    const day = target.lifecycle!.retiresOn!;
    const before = deprecationNotices(new Date(Date.parse(`${day}T00:00:00Z`) - 86400000).toISOString().slice(0, 10)).find((n) => n.model.id === target.id);
    expect(before?.status).toBe('deprecated');
    const after = deprecationNotices(new Date(Date.parse(`${day}T00:00:00Z`) + 86400000).toISOString().slice(0, 10)).find((n) => n.model.id === target.id);
    expect(after?.status).toBe('retired');
    expect(after?.recent).toBe(true);
    const old = deprecationNotices(new Date(Date.parse(`${day}T00:00:00Z`) + 30 * 86400000).toISOString().slice(0, 10)).find((n) => n.model.id === target.id);
    expect(old?.status).toBe('retired');
    expect(old?.recent).toBe(false);
  });
});
