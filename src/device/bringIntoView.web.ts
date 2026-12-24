/** Scrolls so far that this piece of the page begins at the top. */
export function bringIntoView(piece: unknown): void {
  if (piece instanceof HTMLElement) piece.scrollIntoView({ block: 'start' });
}
