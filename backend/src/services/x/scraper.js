import { diagnosticFetch, annotateResponseError } from '../../utils/requestDiagnostics.js';

function decodeEntities(str) {
  if (!str) return str;
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&#x27;/gi, "'")
    .replace(/&#x2F;/gi, '/')
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(parseInt(d, 10)))
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&nbsp;/g, ' ');
}

/**
 * 트윗 텍스트에서 첫 문단 추출 (title용)
 */
export function extractTitle(text) {
  if (!text) return '';
  const paragraphs = text.split(/\n\n+/);
  return paragraphs[0]?.trim() || '';
}

export function extractYoutubeVideoIds(text) {
  const ids = new Set();
  const links = String(text || '').match(/(?<![\w.-])(?:https?:\/\/)?(?:(?:www|m)\.)?(?:youtube\.com|youtu\.be)\/[^\s<>"']+/gi) || [];
  for (const link of links) {
    try {
      const url = new URL(/^https?:/i.test(link) ? decodeEntities(link) : `https://${decodeEntities(link)}`);
      let id;
      if (url.hostname.toLowerCase() === 'youtu.be') id = url.pathname.split('/')[1];
      else if (url.pathname === '/watch') id = url.searchParams.get('v');
      else if (/^\/(shorts|live|embed)\//.test(url.pathname)) id = url.pathname.split('/')[2];
      id = id?.replace(/[),.!]+$/, '');
      if (/^[a-zA-Z0-9_-]{11}$/.test(id || '')) ids.add(id);
    } catch { /* Ignore malformed URLs. */ }
  }
  return [...ids];
}

const API_ROOT = 'https://api.fxtwitter.com/2/';

async function request(path, params = {}) {
  const url = new URL(path, API_ROOT);
  url.search = new URLSearchParams(params);
  const response = await diagnosticFetch(url, {}, { service: 'fxtwitter', timeoutMs: 20000 });
  function fail(status) {
    const error = Object.assign(new Error(`FxTwitter HTTP ${status}`), { status });
    throw annotateResponseError(error, response);
  }
  if (!response.ok) fail(response.status);
  const data = await response.json();
  if (data?.code !== 200) fail(Number(data?.code) || 502);
  return data;
}

function profilePath(username) {
  const handle = String(username).replace(/^@/, '');
  if (!/^\w{1,15}$/.test(handle)) throw new Error('유효하지 않은 X 계정명입니다.');
  return 'profile/' + handle;
}

function profileFrom(user) {
  if (!user?.screen_name) throw new Error('FxTwitter 프로필 정보가 누락되었습니다.');
  return { username: user.screen_name, displayName: user.name, avatarUrl: user.avatar_url };
}

export async function fetchProfile(username) {
  const { user } = await request(profilePath(username));
  return profileFrom(user);
}

function tweetFrom(status) {
  if (!status?.id || typeof status.text !== 'string' || !Number.isFinite(status.created_timestamp)) {
    throw new Error('FxTwitter 게시글 응답이 올바르지 않습니다.');
  }
  const profile = profileFrom(status.author);
  // Nitter included attachments inside the quoted post as well as the post itself.
  const attachments = [status.media, status.quote?.media].filter(Boolean);
  const images = attachments.flatMap(media => (media.photos || []).map(photo => photo.url));
  const thumbnails = attachments.flatMap(media => (media.videos || []).map(video => video.thumbnail_url));
  const card = status.card || status.quote?.card;
  return {
    id: status.id,
    time: new Date(status.created_timestamp * 1000),
    text: status.text,
    imageUrls: [...new Set(images.filter(Boolean))],
    videoThumbnails: [...new Set(thumbnails.filter(Boolean))],
    card: card?.url ? {
      url: card.url, title: card.title || '', description: card.description || '',
      destination: card.domain || '', image: card.image?.url || null,
    } : null,
    isRetweet: Boolean(status.reposted_by),
    originalUsername: status.reposted_by ? profile.username : null,
    url: `https://x.com/${profile.username}/status/${status.id}`,
    profile,
  };
}

export async function fetchSingleTweet(postId) {
  if (!/^\d+$/.test(postId)) throw new Error('유효하지 않은 게시글 ID입니다.');
  const { status } = await request('status/' + postId);
  return tweetFrom(status);
}

async function fetchPage(username, includeRetweets, cursor, withReplies = false) {
  const params = { count: '20' };
  if (withReplies) params.with_replies = '1';
  if (cursor) params.cursor = cursor;
  const data = await request(profilePath(username) + '/statuses', params);
  if (!Array.isArray(data.results)) throw new Error('FxTwitter 타임라인 응답이 올바르지 않습니다.');
  const handle = username.replace(/^@/, '').toLowerCase();
  let profile = null;
  const tweets = [];
  for (const status of data.results) {
    // A timeline can contain other authors. Only ingest posts attributable to the monitored handle.
    const owner = status.reposted_by || status.author;
    if (!owner?.screen_name) throw new Error('FxTwitter 타임라인 작성자가 누락되었습니다.');
    if (owner.screen_name.toLowerCase() !== handle) continue;
    profile ??= profileFrom(owner);
    // The default timeline keeps self-threads but not replies to other accounts.
    const replyTo = withReplies && !status.reposted_by && status.replying_to?.screen_name;
    if (replyTo && replyTo.toLowerCase() !== handle) continue;
    if (status.pinned || status.is_pinned || (status.reposted_by && !includeRetweets)) continue;
    tweets.push(tweetFrom(status));
  }
  return { tweets, profile, next: data.results.length ? data.cursor?.bottom : null };
}

/**
 * 최근 게시글 조회. FxTwitter의 기본 타임라인만 404/5xx를 내는 장애가 있어
 * 실패하면 답글 포함 타임라인으로 한 번 더 조회한다.
 * 전체 동기화는 두 타임라인의 커서가 달라 이 우회를 쓰지 않는다.
 */
export async function fetchTweets(username, options = {}) {
  try {
    return await fetchPage(username, options.includeRetweets);
  } catch (err) {
    if (!(err.status === 404 || err.status >= 500)) throw err;
    let page;
    try {
      page = await fetchPage(username, options.includeRetweets, undefined, true);
    } catch (fallbackErr) {
      // 재시도 정책은 기본 타임라인 오류를 기준으로 하고, 우회 실패는 진단에 함께 남긴다.
      err.cause ??= fallbackErr;
      throw err;
    }
    options.log?.info?.(`[FxTwitter] @${username}: 기본 타임라인 ${err.status}, 답글 포함 조회로 대체`);
    return page;
  }
}

export async function fetchAllTweets(username, log, options = {}) {
  const tweets = new Map();
  const cursors = new Set();
  let cursor;
  let failures = 0;
  do {
    let page;
    try {
      page = await fetchPage(username, options.includeRetweets, cursor);
      failures = 0;
    } catch (err) {
      if (++failures >= 5 || (err.status && err.status < 500 && ![408, 429].includes(err.status))) throw err;
      log?.warn?.(`[FxTwitter] @${username}: retry page (${failures}): ${err.message}`);
      await new Promise(resolve => setTimeout(resolve, 3000 * failures));
      continue;
    }
    for (const tweet of page.tweets) tweets.set(tweet.id, tweet);
    cursor = page.next;
    if (cursor) {
      if (cursors.has(cursor)) throw new Error('FxTwitter repeated a pagination cursor; full sync is incomplete');
      cursors.add(cursor);
      log?.info?.(`[FxTwitter] @${username}: ${tweets.size} posts`);
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
  } while (cursor || failures);
  return [...tweets.values()];
}
