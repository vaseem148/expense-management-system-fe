/** Nothing can be dropped on a phone. */
export const useDrop = (_onFiles: (files: readonly unknown[]) => void): boolean => false;
