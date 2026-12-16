// Pure helpers for the weekly refresh agent, kept apart so they can be tested.
import type { LlmModel } from '../src/types.ts';

export type ModelGroup = { models: LlmModel[]; addsFor: string[] };

export const isoDaysAgo = (days: number, now = Date.now()) =>
  new Date(now - days * 86_400_000).toISOString().slice(0, 10);

/** Rewrites `export const <name> = 'YYYY-MM-DD';` in a data file's source. */
export function replaceDate(text: string, name: string, value: string): string {
  const pattern = new RegExp(`^export const ${name} = '\\d{4}-\\d{2}-\\d{2}';`, 'm');
  if (!pattern.test(text)) throw new Error(`${name} not found`);
  return text.replace(pattern, `export const ${name} = '${value}';`);
}

/** Web access is limited to the skill's sources and each model's docs and lifecycle pages. */
export function sourceDomains(...texts: (string | undefined)[]): string[] {
  const hosts = texts.join('\n').match(/https:\/\/[a-z0-9.-]+\.[a-z]{2,}/gi) ?? [];
  return [...new Set(hosts.map((url) => new URL(url).hostname))];
}

/** Runs tasks one at a time; a failed task does not block the ones behind it. */
export function createQueue() {
  let tail: Promise<unknown> = Promise.resolve();
  return <T>(task: () => Promise<T>): Promise<T> => {
    const result = tail.then(task);
    tail = result.catch(() => {});
    return result;
  };
}

/** Split by provider, then pack small providers together. */
export function groupModels(models: LlmModel[], size = 18): ModelGroup[] {
  const providers = Map.groupBy(models, (m) => m.provider);
  const groups: ModelGroup[] = [];
  for (const list of providers.values()) {
    for (let i = 0; i < list.length; i += size) {
      const chunk = list.slice(i, i + size);
      const last = groups.at(-1);
      if (i === 0 && last && last.models.length + chunk.length <= size) {
        last.models.push(...chunk);
        last.addsFor.push(chunk[0].provider);
      } else {
        // Only a provider's first chunk adds its missing models, so none is added twice.
        groups.push({ models: chunk, addsFor: i === 0 ? [chunk[0].provider] : [] });
      }
    }
  }
  return groups;
}

/** The source text of one entry, so an agent can edit it without reading the whole file. */
export function entrySource(lines: string[], id: string): string {
  const at = lines.findIndex((line) => line.trim() === `id: '${id}',`);
  const start = lines.lastIndexOf('  {', at);
  const end = lines.indexOf('  },', at);
  if (at < 0 || start < 0 || end < 0) throw new Error(`Could not locate the entry for ${id}`);
  return lines.slice(start, end + 1).join('\n');
}

/** Integrity problems in an edited model list. Entries outside `group` must be unchanged. */
export function findProblems(before: LlmModel[], after: LlmModel[], group: LlmModel[]): string[] {
  const byId = new Map(after.map((m) => [m.id, m]));
  const problems: string[] = [];
  if (byId.size !== after.length) problems.push('duplicate model ids');
  for (const { id, lifecycle } of after) {
    if (lifecycle?.replacement && !byId.has(lifecycle.replacement)) {
      problems.push(`${id}: replacement ${lifecycle.replacement} is not in llmModels`);
    }
  }
  const own = new Set(group.map((m) => m.id));
  for (const model of before) {
    if (!own.has(model.id) && JSON.stringify(byId.get(model.id)) !== JSON.stringify(model)) {
      problems.push(`${model.id} is outside this group but was changed or removed`);
    }
  }
  return problems;
}
