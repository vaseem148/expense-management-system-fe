// npm run serve: the build in dist at http://localhost:3017, with the addresses and headers of vercel.json.
// API_URL=http://127.0.0.1:4117 PORT=3117 npm run serve
import { startSite } from './lib/site.mjs';

const api = process.env.API_URL ?? 'http://localhost:4017';
const site = await startSite({ port: Number(process.env.PORT ?? 3017), api });
console.log(`${site.address}, the API at ${api}`);
