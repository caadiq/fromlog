import test from 'node:test';
import assert from 'node:assert/strict';
import Fastify from 'fastify';

process.env.JWT_SECRET = 'isolated-videos-test-secret';
process.env.GOOGLE_API_KEY = 'test-key';
const { default: videosRoutes } = await import('../src/routes/admin/videos.js');

const VIDEO_ID = 'giShkxJfKWo';

// logs.target_id는 INT라 유튜브 영상 ID(문자열)를 넣으면 INSERT가 실패한다
async function setup(t) {
  const logs = [];
  const query = async (sql, params) => {
    if (/INSERT INTO logs/.test(sql)) { logs.push(params); return [{}]; }
    if (/^\s*SELECT/i.test(sql)) return [[{ title: '테스트 영상', category: 'music' }]];
    return [{ affectedRows: 1 }];
  };
  const conn = { query, beginTransaction: async () => {}, commit: async () => {}, rollback: async () => {}, release() {} };
  const app = Fastify();
  app.decorate('authenticate', async () => {});
  app.decorate('db', { query, getConnection: async () => conn });
  t.after(() => app.close());
  await app.register(videosRoutes);
  return { app, logs };
}

function assertLog(logs, action) {
  assert.equal(logs.length, 1);
  const [, loggedAction, category, targetType, targetId, , details] = logs[0];
  assert.deepEqual([loggedAction, category, targetType, targetId], [action, 'video', 'video', null]);
  assert.deepEqual(JSON.parse(details), { videoId: VIDEO_ID });
}

test('영상 수동 등록 로그는 영상 ID를 details에 남긴다', async (t) => {
  const { app, logs } = await setup(t);
  t.mock.method(globalThis, 'fetch', async () => Response.json({ items: [{
    id: VIDEO_ID,
    snippet: { title: '테스트 영상', description: '', channelId: 'UC1', channelTitle: '채널', publishedAt: '2026-12-19T01:06:11Z', liveBroadcastContent: 'none', thumbnails: {} },
    contentDetails: { duration: 'PT4M46S' },
    statistics: {}, status: {},
  }] }));
  const res = await app.inject({ method: 'POST', url: '/', payload: { url: VIDEO_ID, category: 'music' } });
  assert.equal(res.statusCode, 200, res.body);
  assertLog(logs, 'create');
});

test('영상 수정 로그는 영상 ID를 details에 남긴다', async (t) => {
  const { app, logs } = await setup(t);
  const res = await app.inject({ method: 'PUT', url: `/${VIDEO_ID}`, payload: { category: 'music' } });
  assert.equal(res.statusCode, 200, res.body);
  assertLog(logs, 'update');
});

test('영상 삭제 로그는 영상 ID를 details에 남긴다', async (t) => {
  const { app, logs } = await setup(t);
  const res = await app.inject({ method: 'DELETE', url: `/${VIDEO_ID}` });
  assert.equal(res.statusCode, 200, res.body);
  assertLog(logs, 'delete');
});
