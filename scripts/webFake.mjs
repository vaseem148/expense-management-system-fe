// npm run web:fake: the app in the browser with a server that answers with the examples of the contract.
// npm run web:fake -- empty        starts in another mood: normal, empty, slow, broken, refused, offline
// http://localhost:4417/empty      changes the mood while the app runs (open it in another tab, then reload the app)
import { spawn } from 'node:child_process';

import { startFakeServer } from './lib/fakeServer.mjs';

const fakePort = Number(process.env.FAKE_PORT ?? 4417);
const webPort = process.env.WEB_PORT ?? '3017';

await startFakeServer({ port: fakePort, mood: process.argv[2] ?? 'normal' });
console.log(`The fake server listens at http://localhost:${fakePort}`);

// The dev server hands /api on to this address, see metro.config.js.
const expo = spawn('npx', ['expo', 'start', '--web', '--port', webPort], {
  stdio: 'inherit',
  shell: process.platform === 'win32',
  env: { ...process.env, API_URL: `http://127.0.0.1:${fakePort}` },
});
expo.on('exit', (code) => process.exit(code ?? 0));
