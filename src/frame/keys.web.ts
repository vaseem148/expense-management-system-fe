import { useEffect, useRef } from 'react';

/** The first half of "G then H", and until when it counts. */
let started: { key: string; until: number } | null = null;

const typing = (target: EventTarget | null): boolean =>
  target instanceof HTMLElement &&
  (target.isContentEditable || /^(input|textarea|select)$/i.test(target.tagName));

/** A sheet or a dialog lies over the page: its own keys count, not those of the page. */
const covered = (target: EventTarget | null): boolean => {
  const over = document.querySelector('[role="dialog"], [role="alertdialog"], [role="menu"]');
  return over !== null && !(target instanceof Node && over.contains(target));
};

/**
 * Shortcuts of a page: `useKeys({ j: next, k: previous, 'g h': home, ' ': enlarge })`. Never while somebody types, never with Ctrl, Alt
 * or Cmd, and not under an open sheet. A button that has the focus keeps Space and Enter for itself.
 */
export function useKeys(keys: Record<string, () => void>, active = true): void {
  const latest = useRef(keys);
  useEffect(() => {
    latest.current = keys;
  });
  useEffect(() => {
    if (!active) return;
    const pressed = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.isComposing) return;
      if (event.defaultPrevented || typing(event.target) || covered(event.target)) return;
      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
      if (key === ' ' || key === 'Enter') {
        const on = event.target instanceof HTMLElement ? event.target : null;
        if (on?.closest('button, a, [role="button"], [role="link"], [role="checkbox"]')) return;
      }
      const both = started && started.until > Date.now() ? `${started.key} ${key}` : null;
      const act = (both && latest.current[both]) || latest.current[key];
      if (act) {
        started = null;
        event.preventDefault();
        act();
        return;
      }
      if (Object.keys(latest.current).some((one) => one.startsWith(`${key} `)))
        started = { key, until: Date.now() + 1_200 };
    };
    window.addEventListener('keydown', pressed);
    return () => window.removeEventListener('keydown', pressed);
  }, [active]);
}
