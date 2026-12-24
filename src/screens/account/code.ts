const account = 'https://github.com/vaseem148';

/** Where the code of both halves can be read. The page about the demo leads from what it claims to the lines that do it. */
export const code = {
  app: `${account}/expense-management-system-fe`,
  server: `${account}/expense-management-system-be`,
};

const inServer = (folder: string) => `${code.server}/tree/main/${folder}`;

export const proof = {
  reading: inServer('service/src/main/kotlin/masroof/service/reading'),
  rules: inServer('core/src/main/kotlin/masroof/core/rule'),
  matching: inServer('core/src/main/kotlin/masroof/core/match'),
  vat: inServer('core/src/main/kotlin/masroof/core/vat'),
};
