import { create } from 'zustand';

/** How far above the lower edge of the window the black bar of a page begins, for every page that is shown. */
const useBars = create<{ tops: Readonly<Record<string, number>> }>(() => ({ tops: {} }));

/** A bar says where it begins; null when its page is gone or hidden. */
export const reportBar = (id: string, top: number | null): void =>
  useBars.setState(({ tops }) => {
    const { [id]: _, ...others } = tops;
    return { tops: top === null ? others : { ...others, [id]: top } };
  });

/** Messages stand above it, so that they never lie on the button that is pressed next. 0 without a bar. */
export const useBarTop = (): number => useBars(({ tops }) => Math.max(0, ...Object.values(tops)));
