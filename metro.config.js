const http = require('node:http');
const { getDefaultConfig } = require('expo/metro-config');
const { withNativeWind } = require('nativewind/metro');

const config = getDefaultConfig(__dirname);

// The browser always talks to its own address. In development this dev server hands /api on to the API,
// in production a rewrite in vercel.json does the same, so the sign-in cookie stays a first-party cookie.
const api = new URL(process.env.API_URL ?? 'http://localhost:4017');

function toApi(request, response) {
  const upstream = http.request(
    {
      host: api.hostname,
      port: api.port || 80,
      path: request.url,
      method: request.method,
      headers: { ...request.headers, host: api.host },
    },
    (answer) => {
      response.writeHead(answer.statusCode ?? 502, answer.headers);
      answer.pipe(response);
    },
  );
  upstream.on('error', () => {
    if (response.headersSent) return response.destroy();
    response.writeHead(502, { 'content-type': 'application/problem+json' });
    response.end(
      JSON.stringify({ status: 502, code: 'API_UNREACHABLE', title: 'The API does not answer' }),
    );
  });
  request.pipe(upstream);
}

config.server.enhanceMiddleware = (metro) => (request, response, next) =>
  request.url?.startsWith('/api/') ? toApi(request, response) : metro(request, response, next);

module.exports = withNativeWind(config, { input: './src/global.css', inlineRem: 16 });
