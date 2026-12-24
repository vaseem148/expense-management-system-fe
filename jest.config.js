const shared = {
  setupFiles: ['<rootDir>/jest.setup.ts'],
  moduleNameMapper: { '\\.css$': '<rootDir>/src/test/empty.ts', '^@/(.*)$': '<rootDir>/src/$1' },
  clearMocks: true,
};

/**
 * Two kinds of tests: `something.test.ts` runs as on a phone, `something.web.test.ts` as in a browser (with a document, and with the files
 * that end in .web.ts).
 * @type {import('jest').Config}
 */
module.exports = {
  projects: [
    {
      ...shared,
      displayName: 'phone',
      preset: 'jest-expo',
      testMatch: ['<rootDir>/src/**/*.test.{ts,tsx}'],
      testPathIgnorePatterns: ['\\.web\\.test\\.tsx?$'],
    },
    {
      ...shared,
      displayName: 'web',
      preset: 'jest-expo/web',
      testEnvironment: '<rootDir>/jest.browser.js',
      testMatch: ['<rootDir>/src/**/*.web.test.{ts,tsx}'],
    },
  ],
};
