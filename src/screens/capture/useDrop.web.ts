import { useEffect, useRef, useState } from 'react';

/**
 * Files may be dropped anywhere on the page, or pasted. Answers whether something is held over it. A file that misses its target would
 * otherwise be opened by the browser in the place of the app.
 */
export function useDrop(onFiles: (files: readonly unknown[]) => void): boolean {
  const [over, setOver] = useState(false);
  const latest = useRef(onFiles);
  useEffect(() => {
    latest.current = onFiles;
  });
  useEffect(() => {
    let leave: ReturnType<typeof setTimeout> | undefined;
    const holds = (event: DragEvent) => event.dataTransfer?.types.includes('Files') ?? false;
    const drag = (event: DragEvent) => {
      if (!holds(event)) return;
      event.preventDefault();
      setOver(true);
      // While it is held over the page this event comes again and again. When it stops, the file is gone.
      clearTimeout(leave);
      leave = setTimeout(() => setOver(false), 250);
    };
    const drop = (event: DragEvent) => {
      if (!holds(event)) return;
      event.preventDefault();
      clearTimeout(leave);
      setOver(false);
      latest.current([...(event.dataTransfer?.files ?? [])]);
    };
    const paste = (event: ClipboardEvent) => {
      const files = [...(event.clipboardData?.files ?? [])];
      if (files.length > 0) latest.current(files);
    };
    window.addEventListener('dragover', drag);
    window.addEventListener('drop', drop);
    window.addEventListener('paste', paste);
    return () => {
      clearTimeout(leave);
      window.removeEventListener('dragover', drag);
      window.removeEventListener('drop', drop);
      window.removeEventListener('paste', paste);
    };
  }, []);
  return over;
}
