import { describe, expect, it } from 'vitest';
import { createQueue, entrySource, findProblems, groupModels, isoDaysAgo, replaceDate, sourceDomains } from '../scripts/refresh-lib.ts';
import { llmModels } from '../src/data/llmData.ts';

const [base] = llmModels;
const model = (id: string, provider = 'A') => ({ ...base, id, provider, lifecycle: undefined });

describe('dates', () => {
  it('counts days back in UTC', () => {
    expect(isoDaysAgo(7, Date.parse('2026-03-05T12:00:00Z'))).toBe('2026-02-26');
  });
  it('rewrites only the named export', () => {
    const src = "export const a = '2026-01-01';\nexport const b = '2026-01-01';";
    expect(replaceDate(src, 'b', '2026-02-02')).toBe("export const a = '2026-01-01';\nexport const b = '2026-02-02';");
    expect(() => replaceDate(src, 'c', '2026-02-02')).toThrow('c not found');
  });
});

describe('sourceDomains', () => {
  it('dedupes hosts and ignores missing values and plain http', () => {
    expect(sourceDomains('see https://a.com/x and https://a.com/y', undefined, 'http://no.com https://b.io')).toEqual(['a.com', 'b.io']);
  });
});

describe('createQueue', () => {
  it('runs tasks in order and survives a failure', async () => {
    const queued = createQueue();
    const log: number[] = [];
    const slow = queued(async () => { await new Promise((r) => setTimeout(r, 20)); log.push(1); });
    const bad = queued(async () => { throw new Error('boom'); });
    const after = queued(async () => { log.push(2); });
    await expect(bad).rejects.toThrow('boom');
    await Promise.all([slow, after]);
    expect(log).toEqual([1, 2]);
  });
});

describe('groupModels', () => {
  it('splits a big provider and lets only its first chunk add models', () => {
    const groups = groupModels(['1', '2', '3'].map((id) => model(id)), 2);
    expect(groups.map((g) => [g.models.length, g.addsFor])).toEqual([[2, ['A']], [1, []]]);
  });
  it('packs small providers together', () => {
    const groups = groupModels([model('1', 'A'), model('2', 'B')], 2);
    expect(groups).toHaveLength(1);
    expect(groups[0].addsFor).toEqual(['A', 'B']);
  });
  it('covers every real model exactly once', () => {
    const ids = groupModels(llmModels).flatMap((g) => g.models.map((m) => m.id));
    expect(ids.sort()).toEqual(llmModels.map((m) => m.id).sort());
  });
});

describe('entrySource', () => {
  it('returns one entry and rejects unknown ids', () => {
    const lines = ['[', '  {', "    id: 'x',", '  },', ']'];
    expect(entrySource(lines, 'x')).toBe("  {\n    id: 'x',\n  },");
    expect(() => entrySource(lines, 'y')).toThrow('Could not locate');
  });
});

describe('findProblems', () => {
  const before = [model('a'), model('b')];
  it('accepts edits inside the group', () => {
    expect(findProblems(before, [{ ...before[0], inputCost: 99 }, before[1]], [before[0]])).toEqual([]);
  });
  it('flags duplicates, bad replacements and out-of-group edits', () => {
    const after = [
      { ...before[0], lifecycle: { status: 'legacy' as const, replacement: 'zz', source: 'https://x.com' } },
      { ...before[1], name: 'changed' },
      before[1],
    ];
    const problems = findProblems(before, after, [before[0]]).join('; ');
    expect(problems).toContain('duplicate model ids');
    expect(problems).toContain('replacement zz');
  });
});
