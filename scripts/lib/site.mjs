// The finished web app on this computer, served as the host does it: the addresses and headers of vercel.json, with the API of this
// computer in the place of the published one. What the policy of the page forbids is forbidden here too; the dev server would not notice.
import { existsSync, readFileSync, statSync } from 'node:fs';
import { createServer, request as ask } from 'node:http';
import { extname, join, normalize } from 'node:path';

const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.ttf': 'font/ttf',
};

/** '/api/:path*' and '/(_expo|assets)/(.*)' as the host reads them. */
const pattern = (source) => new RegExp(`^${source.replace(/:\w+\*/g, '(.*)')}$`);

/** Where a server on this computer expects the app: the first of its WEB_ORIGINS. */
const known = 'http://localhost:3017';

/** Starts it and says where. `port: 0` takes any free one. */
export function startSite({ port = 0, api, folder = process.env.SITE ?? 'dist' }) {
  if (!existsSync(join(folder, 'index.html')))
    throw new Error(`There is nothing in ${folder} yet. First: npm run build`);
  const host = JSON.parse(readFileSync('vercel.json', 'utf8'));
  const [toApi, toPage] = host.rewrites.map((rule) => pattern(rule.source));
  const headers = host.headers.map((rule) => [
    pattern(rule.source),
    rule.headers.map(({ key, value }) => [key, value]),
  ]);
  const upstream = new URL(api);

  let dead = false;
  const server = createServer((request, response) => {
    if (dead) return request.socket.destroy();
    const { pathname } = new URL(request.url, 'http://localhost');
    for (const [matches, list] of headers)
      if (matches.test(pathname)) for (const [key, value] of list) response.setHeader(key, value);
    if (toApi.test(pathname)) return passOn(upstream, request, response);
    const file = normalize(join(folder, decodeURIComponent(pathname)));
    const there = file.startsWith(normalize(folder)) && existsSync(file) && statSync(file).isFile();
    if (there) return send(response, file);
    if (toPage.test(pathname)) return send(response, join(folder, 'index.html'));
    response.writeHead(404, { 'content-type': 'text/plain' }).end('Not found');
  });
  return new Promise((resolve, reject) => {
    server.on('error', reject);
    server.listen(port, () =>
      resolve({
        address: `http://localhost:${server.address().port}`,
        /** Nobody answers any more, as in a parking garage. The page finds out by itself. */
        cut: (off) => {
          dead = off;
        },
        stop: () => {
          server.close();
          server.closeAllConnections();
        },
      }),
    );
  });
}

function send(response, file) {
  response.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream' });
  response.end(readFileSync(file));
}

function passOn(upstream, request, response) {
  // The server answers only an app at an address that it was told, and here it may stand at any free port. Whatever comes from another
  // page than this app keeps its own address, and is refused.
  const { origin, host } = request.headers;
  const own = origin === `http://${host}` ? { origin: known } : {};
  const onward = ask(
    {
      host: upstream.hostname,
      port: upstream.port || 80,
      path: request.url,
      method: request.method,
      headers: { ...request.headers, ...own, host: upstream.host },
    },
    (answer) => {
      response.writeHead(answer.statusCode, answer.headers);
      answer.pipe(response);
    },
  );
  onward.on('error', () => {
    // As the host does it while the server is still starting: an answer that is not ours.
    if (response.headersSent) response.destroy();
    else response.writeHead(502, { 'content-type': 'text/plain' }).end('Bad gateway');
  });
  request.pipe(onward);
  response.on('close', () => onward.destroy());
}
