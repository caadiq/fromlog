import test from 'node:test';
import assert from 'node:assert/strict';
import Fastify from 'fastify';

process.env.JWT_SECRET = 'isolated-places-test-secret';
process.env.GOOGLE_API_KEY = 'test-key';
const { default: placesRoutes } = await import('../src/routes/admin/places.js');

async function search(t, query, respond) {
  const app = Fastify();
  app.decorate('authenticate', async () => {});
  await app.register(placesRoutes);
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    calls.push({ url: String(url), options });
    return respond();
  });
  const response = await app.inject({ url: '/google/places', query: { query } });
  await app.close();
  return { response, calls };
}

test('해외 장소 검색은 Places API (New) 결과를 화면용 형식으로 바꾼다', async (t) => {
  const { response, calls } = await search(t, ' Paramount Theatre ', () =>
    Response.json({
      places: [{
        id: 'abc',
        displayName: { text: 'Paramount Theatre', languageCode: 'en' },
        formattedAddress: '2025 Broadway, Oakland, CA 94612, USA',
        location: { latitude: 37.8, longitude: -122.2 },
        types: ['performing_arts_theater'],
      }],
    }));

  assert.equal(response.statusCode, 200);
  assert.deepEqual(response.json().results, [{
    place_id: 'abc',
    name: 'Paramount Theatre',
    formatted_address: '2025 Broadway, Oakland, CA 94612, USA',
    geometry: { location: { lat: 37.8, lng: -122.2 } },
    types: ['performing_arts_theater'],
  }]);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, 'https://places.googleapis.com/v1/places:searchText');
  assert.equal(calls[0].options.headers['X-Goog-Api-Key'], 'test-key');
  assert.doesNotMatch(calls[0].options.headers['X-Goog-FieldMask'], /\s|\*/);
  assert.deepEqual(JSON.parse(calls[0].options.body), { textQuery: 'Paramount Theatre' });
});

test('검색 결과가 없으면 빈 목록을 돌려준다', async (t) => {
  const { response } = await search(t, 'none', () => Response.json({}));
  assert.equal(response.statusCode, 200);
  assert.deepEqual(response.json().results, []);
});

test('Places API 오류는 500으로 알리고 빈 검색어는 호출하지 않는다', async (t) => {
  const failed = await search(t, 'x', () => new Response('denied', { status: 403 }));
  assert.equal(failed.response.statusCode, 500);
  t.mock.restoreAll();
  const empty = await search(t, '  ', () => Response.json({}));
  assert.equal(empty.response.statusCode, 400);
  assert.equal(empty.calls.length, 0);
});
