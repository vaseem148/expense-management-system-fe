// Uses the finished web app as people do, in a real browser, and says in one line each what is not as it should be: a message in the
// console, a finding of axe, a text that is cut off, a word in the wrong language, a claim that does not get its money.
//
//   npm run build                       first: the drive looks at what is in dist, served with the headers of vercel.json
//   npm run drive                       everything; a server has to run (API_URL, else http://localhost:4017)
//   npm run drive -- states             one part, or several: doors, pages, states, keyboard, reload ...
//   npm run drive -- "pages finance"    only the parts that begin like this
//   FAKE=1 npm run drive -- pages       without a server, with the examples of the contract
import { launch } from './lib/browser.mjs';
import { startFakeServer } from './lib/fakeServer.mjs';
import { startSite } from './lib/site.mjs';
import { parts } from './parts/index.mjs';

const wanted = process.argv.slice(2);
const chosen = parts.filter(
  ({ name }) => !wanted.length || wanted.some((one) => name.startsWith(one)),
);
if (!chosen.length) {
  console.error(`There is no such part. There are: ${parts.map(({ name }) => name).join(', ')}`);
  process.exit(2);
}

const examples = Boolean(process.env.FAKE);
const api = process.env.API_URL ?? 'http://localhost:4017';
if (!examples && chosen.some((part) => part.server === 'real')) {
  const answer = await fetch(`${api}/api/health`).catch(() => null);
  if (!answer?.ok) {
    console.error(
      `No server answers at ${api}. Start one, say where it is with API_URL, or use FAKE=1.`,
    );
    process.exit(2);
  }
}

const browser = await launch();
const result = { good: 0, wrong: 0, left: 0 };

async function drive({ name, server, run }) {
  if (server === 'real' && examples && !run.examplesWillDo) {
    result.left += 1;
    console.log(`left   ${name}: the examples of the contract remember nothing`);
    return;
  }
  const begun = Date.now();
  const lines = [];
  let good = 0;
  // Every part has a site of its own, and its own server of examples: its mood changes only for this part.
  const fake = server === 'fake' || examples ? await startFakeServer({ delay: 6_000 }) : null;
  // A server lets nobody sign in from an address it does not know: PORT names the one that stands in its WEB_ORIGINS.
  const port = Number(process.env.PORT ?? 0);
  const site = await startSite({ port, api: fake ? `http://127.0.0.1:${fake.port}` : api });
  const people = [];
  const problems = [];
  /** One thing that has to be true. `work` throws, or gives back the lines that say what is wrong. */
  async function check(what, work) {
    problems.length = 0;
    let found = [];
    try {
      found = (await work()) ?? [];
    } catch (error) {
      found = [error.message.split('\n')[0]];
    }
    found.push(...[...new Set(problems)].map((text) => `in the console: ${text.slice(0, 300)}`));
    if (found.length) lines.push(...found.map((text) => `${what}: ${text}`));
    else good += 1;
    result[found.length ? 'wrong' : 'good'] += 1;
  }
  try {
    await run({ browser, site: site.address, network: site, fake, people, problems, check });
  } catch (error) {
    result.wrong += 1;
    lines.push(`it could not go on: ${error.message.split('\n')[0]}`);
  }
  for (const { context } of people) await context.close().catch(() => {});
  site.stop();
  fake?.stop();
  const time = `${Math.round((Date.now() - begun) / 1000)} s`;
  console.log(
    `${lines.length ? 'WRONG ' : 'ok    '} ${name}: ${good} things as they should be (${time})`,
  );
  for (const line of lines) console.log(`       ${line}`);
}

// A few beside each other: more would only wait for the processor.
const waiting = [...chosen];
const lanes = Array.from({ length: Number(process.env.LANES ?? 3) }, async () => {
  for (let part = waiting.shift(); part; part = waiting.shift()) await drive(part);
});
await Promise.all(lanes);
await browser.close();

console.log(
  `\n${result.good} good, ${result.wrong} wrong${result.left ? `, ${result.left} left out` : ''}`,
);
process.exit(result.wrong ? 1 : 0);
