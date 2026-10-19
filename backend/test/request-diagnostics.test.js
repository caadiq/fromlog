import test from 'node:test';
import assert from 'node:assert/strict';
import { diagnosticFetch, annotateResponseError, buildErrorDetails } from '../src/utils/requestDiagnostics.js';

const url = 'https://user:password@example.com/youtube/v3/videos?key=secret-key&id=private-id';

test('network failures retain timing and nested DNS errors without URL credentials', async t => {
  t.mock.method(globalThis, 'fetch', async () => {
    throw new TypeError(`fetch failed ${url}`, { cause: new AggregateError([
      Object.assign(new Error('DNS lookup failed'), { code: 'EAI_AGAIN', syscall: 'getaddrinfo' }),
    ]) });
  });
  await assert.rejects(diagnosticFetch(url, {}, { service: 'youtube' }), error => {
    const d = buildErrorDetails(error);
    assert.equal(d.request.phase, 'connect-or-response-headers');
    assert.equal(d.request.host, 'example.com');
    assert.equal(d.request.timeoutMs, 10000);
    assert.ok(d.request.elapsedMs >= 0);
    assert.ok(d.causes.some(c => c.code === 'EAI_AGAIN'));
    assert.doesNotMatch(JSON.stringify(d), /secret-key|private-id|user:password/);
    return true;
  });
});

test('body timeout preserves phase and HTTP status', async t => {
  t.mock.method(globalThis, 'fetch', async () => ({ status: 200, json: async () => { throw new DOMException('timed out', 'TimeoutError'); } }));
  const response = await diagnosticFetch(url, {}, { service: 'youtube' });
  await assert.rejects(response.json(), error => {
    assert.equal(error.request.phase, 'response-body-json');
    assert.equal(error.request.status, 200);
    assert.equal(error.name, 'TimeoutError');
    return true;
  });
});

test('HTTP/API errors carry response metadata and successful bodies remain unchanged', async t => {
  t.mock.method(globalThis, 'fetch', async () => new Response('{"items":[]}', { status: 429 }));
  const response = await diagnosticFetch(url, {}, { service: 'youtube' });
  assert.deepEqual(await response.json(), { items: [] });
  const error = annotateResponseError(Object.assign(new Error('rate limit'), { status: 429, apiReason: 'rateLimitExceeded' }), response);
  const d = buildErrorDetails(error);
  assert.equal(d.request.phase, 'api-response');
  assert.equal(d.status, 429);
  assert.equal(d.apiReason, 'rateLimitExceeded');
});
