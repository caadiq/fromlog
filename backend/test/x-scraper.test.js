import assert from 'node:assert/strict';
import { test } from 'node:test';
import { extractYoutubeVideoIds, fetchTweets, fetchAllTweets, fetchSingleTweet } from '../src/services/x/scraper.js';
import { isTransientBotError } from '../src/plugins/scheduler.js';
test('YouTube URLs support query order, live/embed/mobile, punctuation and deduplication', () => {
  assert.deepEqual(extractYoutubeVideoIds('https://youtu.be/abcdefghijk https://m.youtube.com/watch?feature=share&amp;v=abcdefghijk youtube.com/shorts/abcdefghij1 https://youtube.com/live/abcdefghij2 https://youtube.com/embed/abcdefghij3 (https://youtu.be/abcdefghij4).'), ['abcdefghijk', 'abcdefghij1', 'abcdefghij2', 'abcdefghij3', 'abcdefghij4']);
  assert.deepEqual(extractYoutubeVideoIds('https://notyoutube.com/watch?v=abcdefghijk https://evil.youtube.com/watch?v=abcdefghijk https://youtu.be/abcdefghijkmore'), []);
});

const author = { screen_name: 'Author', name: '작성자', avatar_url: 'https://example.org/avatar' };
const status = { type: 'status', id: '2123748198904889779', text: '첫 줄\n다음 줄…', author, created_timestamp: 1795176002 };

test('preserves author, source time, media and link cards; filters reposts, pinned and unrelated entries', async t => {
  const repost = { ...status, id: '102', author: { ...author, screen_name: 'Original' }, reposted_by: author };
  const rich = { ...status, media: { photos: [{ url: 'photo1' }, { url: 'photo2' }] },
    quote: { media: { videos: [{ thumbnail_url: 'gif-preview' }] } },
    card: { url: 'https://youtu.be/abcdefghijk', title: '영상', domain: 'youtu.be', image: { url: 'thumbnail' } } };
  t.mock.method(globalThis, 'fetch', async () => Response.json({ code: 200, results: [
    rich, repost, { ...status, is_pinned: true }, { ...status, author: repost.author },
  ] }));
  const { tweets, profile } = await fetchTweets('author');
  assert.equal(tweets.length, 1);
  assert.equal(profile.displayName, '작성자');
  assert.equal(tweets[0].text, status.text);
  assert.equal(tweets[0].time.toISOString(), '2026-11-20T12:00:02.000Z');
  assert.deepEqual(tweets[0].imageUrls, ['photo1', 'photo2']);
  assert.deepEqual(tweets[0].videoThumbnails, ['gif-preview']);
  assert.equal(tweets[0].card.image, 'thumbnail');
  const result = await fetchTweets('author', { includeRetweets: true });
  assert.equal(result.tweets[1].originalUsername, 'Original');
  assert.equal(result.tweets[1].url, 'https://x.com/Original/status/102');
});

test('manual lookup follows the canonical post ID returned for a historical repost', async t => {
  t.mock.method(globalThis, 'fetch', async url => {
    assert.equal(url.pathname, '/2/status/999');
    return Response.json({ code: 200, status });
  });
  assert.equal((await fetchSingleTweet('999')).id, status.id);
});

test('embedded upstream errors and malformed timelines are not recorded as successful empty polls', async t => {
  const payloads = [{ code: 429 }, { code: 200 }];
  t.mock.method(globalThis, 'fetch', async () => Response.json(payloads.shift()));
  await assert.rejects(fetchTweets('author'), err => err.status === 429 && err.request.service === 'fxtwitter');
  await assert.rejects(fetchTweets('author'), /타임라인/);
});

test('full sync follows cursors through filtered pages and deduplicates overlapping posts', async t => {
  const cursors = [];
  t.mock.method(globalThis, 'fetch', async url => {
    const cursor = url.searchParams.get('cursor');
    cursors.push(cursor);
    const results = cursor ? [status, status] : [{ ...status, reposted_by: author }];
    return Response.json({ code: 200, results, cursor: { bottom: cursor ? null : 'next' } });
  });
  assert.equal((await fetchAllTweets('author')).length, 1);
  assert.deepEqual(cursors, [null, 'next']);
});

test('full sync rejects repeated cursors', async t => {
  t.mock.method(globalThis, 'fetch', async () => Response.json({ code: 200, results: [status], cursor: { bottom: 'same' } }));
  await assert.rejects(fetchAllTweets('author'), /repeated.*cursor/);
});

test('falls back to the replies timeline on 404/5xx, dropping replies to others but keeping self-threads', async t => {
  for (const code of [404, 500]) {
    const requests = [];
    const other = { ...author, screen_name: 'Other' };
    const mock = t.mock.method(globalThis, 'fetch', async url => {
      requests.push(url.searchParams.get('with_replies'));
      if (!url.searchParams.has('with_replies')) return Response.json({ code, results: [] }, { status: code });
      return Response.json({ code: 200, results: [
        { ...status, id: '1', author: other },
        { ...status, id: '2', replying_to: { screen_name: 'Other', status: '1' } },
        { ...status, id: '3', replying_to: { screen_name: 'author', status: '4' } },
        { ...status, id: '4', replying_to: null },
        { ...status, id: '5', author: other, reposted_by: author, replying_to: { screen_name: 'Third' } },
      ] });
    });
    const messages = [];
    const log = { info: message => messages.push(message) };
    const { tweets } = await fetchTweets('Author', { log });
    assert.deepEqual(tweets.map(tweet => tweet.id), ['3', '4']);
    const all = await fetchTweets('Author', { includeRetweets: true });
    assert.deepEqual(all.tweets.map(tweet => tweet.id), ['3', '4', '5']);
    assert.deepEqual(requests, [null, '1', null, '1']);
    assert.equal(messages.length, 1);
    mock.mock.restore();
  }
});

test('keeps the primary error for the retry policy when both timelines fail', async t => {
  const codes = [404, 500];
  t.mock.method(globalThis, 'fetch', async () => {
    const code = codes.shift();
    return Response.json({ code }, { status: code });
  });
  await assert.rejects(fetchTweets('author'), err => err.status === 404
    && err.request.path === '/2/profile/author/statuses' && err.cause.status === 500 && isTransientBotError(err));
});

test('does not send a second request when rate limited or when the primary timeline works', async t => {
  let calls = 0;
  let code = 429;
  t.mock.method(globalThis, 'fetch', async () => { calls++; return Response.json({ code, results: [status] }, { status: code }); });
  await assert.rejects(fetchTweets('author'), err => err.status === 429);
  assert.equal(calls, 1);
  code = 200;
  assert.equal((await fetchTweets('author')).tweets.length, 1);
  assert.equal(calls, 2);
});
