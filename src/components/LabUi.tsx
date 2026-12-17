import type { ReactNode } from 'react';
import { useState } from 'react';

// Shared UI pieces for the Anthropic Model Lab and the frontier provider labs.

export const Dot = ({ color }: { color?: string }) => <span className="ml-dot" style={{ background: color }} aria-hidden="true" />;
export const Tech = ({ children }: { children: ReactNode }) => <p className="ml-tech">{children}</p>;

export function CopyBlock({ text, label = 'Copy' }: { text: string; label?: string }) {
  const [state, setState] = useState(label);
  const copy = () => {
    const done = () => { setState('Copied'); setTimeout(() => setState(label), 1500); };
    try { navigator.clipboard.writeText(text).then(done, () => setState('Select and copy')); } catch { setState('Select and copy'); }
  };
  return (
    <div className="ml-code">
      <pre>{text}</pre>
      <button type="button" className="ml-copy" onClick={copy}>{state}</button>
    </div>
  );
}
