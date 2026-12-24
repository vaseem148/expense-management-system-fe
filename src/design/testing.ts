/**
 * For tests in a browser (*.web.test.tsx): what the design system needs there and Jest does not have. Import it before everything else.
 * On a phone and in a real browser nothing of this is used.
 */
jest.mock('@react-native/assets-registry/registry', () => ({ getAssetByID: () => null }), {
  virtual: true,
});

window.matchMedia ??= ((query: string) => ({
  media: query,
  matches: false,
  addEventListener: () => undefined,
  removeEventListener: () => undefined,
  addListener: () => undefined,
  removeListener: () => undefined,
})) as unknown as typeof window.matchMedia;

window.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};

export {};
