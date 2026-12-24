/** Metro turns a style sheet into CSS for the web and into style rules for native. */
declare module '*.css';

/** Only reads the contract for the fake server (src/test/fakeApi.ts). */
declare module 'js-yaml' {
  const yaml: { JSON_SCHEMA: object; load(text: string, options: { schema: object }): unknown };
  export default yaml;
}
