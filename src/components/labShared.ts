import { useState, useEffect } from 'react';

// Shared helpers for the Anthropic Model Lab and the frontier provider labs.

export function usePersisted<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(() => {
    try { const v = localStorage.getItem(`ai-explorer-lab-${key}`); return v == null ? initial : JSON.parse(v); }
    catch { return initial; }
  });
  useEffect(() => { try { localStorage.setItem(`ai-explorer-lab-${key}`, JSON.stringify(value)); } catch { /* storage unavailable */ } }, [key, value]);
  return [value, setValue] as const;
}

export const money = (n: number) => (Number.isFinite(n) ? `$${n.toLocaleString(undefined, { maximumFractionDigits: n < 1 ? 4 : 2, minimumFractionDigits: n < 10 ? 2 : 0 })}` : '—');
