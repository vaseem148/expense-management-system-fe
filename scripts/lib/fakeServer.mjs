// The fake of src/test/fakeApi.ts behind a real port. Node takes the types out of that file by itself (from 22.18 on).
import { createServer } from 'node:http';
import { Readable } from 'node:stream';

import { fakeApi, moods } from '../../src/test/fakeApi.ts';

export function startFakeServer({ port = 0, mood = 'normal', role, delay } = {}) {
  if (!moods.includes(mood)) throw new Error(`Moods: ${moods.join(', ')}`);
  const api = fakeApi({ mood, role, delay });
  const server = createServer(async (request, response) => {
    const wish = request.url.slice(1);
    if (moods.includes(wish)) {
      api.be(wish);
      response.end(`From now on the server is ${wish}.\n`);
      return;
    }
    try {
      const body = ['GET', 'HEAD', 'DELETE'].includes(request.method)
        ? {}
        : { body: Readable.toWeb(request), duplex: 'half' };
      const answer = await api.answer(
        new Request(`http://localhost${request.url}`, { method: request.method, ...body }),
      );
      response.writeHead(answer.status, Object.fromEntries(answer.headers));
      response.end(Buffer.from(await answer.arrayBuffer()));
    } catch {
      // Offline: the line goes dead, as it would without a network.
      request.socket.destroy();
    }
  });
  return new Promise((resolve) =>
    server.listen(port, '127.0.0.1', () =>
      resolve({
        port: server.address().port,
        be: api.be,
        seen: api.seen,
        stop: () => server.close(),
      }),
    ),
  );
}
