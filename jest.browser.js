const { TestEnvironment } = require('jest-environment-jsdom');

/** The document of jsdom, and beside it what every browser has but jsdom does not: requests, answers, files and copies. */
module.exports = class Browser extends TestEnvironment {
  constructor(...given) {
    super(...given);
    const names = [
      ...['fetch', 'Request', 'Response', 'Headers', 'FormData', 'Blob', 'File'],
      ...['AbortController', 'AbortSignal', 'structuredClone', 'TextEncoder', 'TextDecoder'],
    ];
    for (const name of names) this.global[name] = globalThis[name];
  }
};
