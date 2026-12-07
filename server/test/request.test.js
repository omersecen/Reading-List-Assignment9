import assert from 'node:assert/strict';
import { once } from 'node:events';
import test from 'node:test';
import express from 'express';
import { mountCors } from '../middleware/cors.js';
import { logRequest } from '../middleware/request.js';

async function listen(app, t) {
  const server = app.listen(0, '127.0.0.1');
  t.after(() => new Promise((resolve) => server.close(resolve)));
  await once(server, 'listening');
  return 'http://127.0.0.1:' + server.address().port;
}

test('known browser preflights pass and unknown API paths return JSON 404', async (t) => {
  const app = express();
  const origin = 'http://localhost:5173';
  mountCors(app, origin);
  app.use('/api', (req, res) => res.sendStatus(401));
  const url = await listen(app, t);
  const preflight = {
    method: 'OPTIONS',
    headers: {
      Origin: origin,
      'Access-Control-Request-Method': 'GET',
      'Access-Control-Request-Headers': 'authorization',
    },
  };

  const known = await fetch(url + '/api/books', preflight);
  assert.equal(known.status, 204);
  assert.equal(known.headers.get('Access-Control-Allow-Origin'), origin);
  assert.equal(known.headers.get('Access-Control-Allow-Headers'), 'authorization');

  for (const path of ['/api/unknown', '/api/books/123/extra']) {
    const unknown = await fetch(url + path, preflight);
    assert.equal(unknown.status, 404);
    assert.deepEqual(await unknown.json(), { error: 'Not found' });
  }

  const unlistedOrigin = await fetch(url + '/api/books', {
    ...preflight,
    headers: { ...preflight.headers, Origin: 'http://other.example.test' },
  });
  assert.equal(unlistedOrigin.headers.get('Access-Control-Allow-Origin'), null);
});

test('the request log keeps filters and redacts credentials', async (t) => {
  const log = t.mock.method(console, 'log', () => {});
  const app = express();
  app.use(logRequest);
  app.use(express.json());
  app.post('/api/books', (req, res) => res.sendStatus(201));
  const url = await listen(app, t);

  const response = await fetch(url + '/api/books?limit=2&password=example-query-value', {
    method: 'POST',
    headers: { Authorization: 'Bearer example-header-value', 'Content-Type': 'application/json' },
    body: JSON.stringify({ password: 'example-body-value' }),
  });
  assert.equal(response.status, 201);
  await response.text();

  assert.equal(log.mock.callCount(), 1);
  const [line] = log.mock.calls[0].arguments;
  const [method, loggedUrl, status, duration] = line.split(' ');
  const query = new URL(loggedUrl, url).searchParams;
  assert.equal(method, 'POST');
  assert.equal(status, '201');
  assert.match(duration, /^\d+\.\dms$/);
  assert.equal(query.get('limit'), '2');
  assert.equal(query.get('password'), '[redacted]');
  assert.doesNotMatch(line, /example-(?:query|header|body)-value/);
});
