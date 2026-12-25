import { getRecurringBots, syncRecurringSchedule } from '../services/recurringSchedules.js';
import { nextXBotAlert } from '../utils/xBotAlertPolicy.js';
import { buildErrorDetails } from '../utils/requestDiagnostics.js';
import fp from 'fastify-plugin';
import cron from 'node-cron';
import staticBots from '../config/bots.js';
import { syncAllSchedules } from '../services/meilisearch/index.js';
import { nowKST, toKST } from '../utils/date.js';
import { logActivity } from '../utils/log.js';
import { sendOpsAlert } from '../services/push.js';
import { parseJsonColumn as safeParse } from '../utils/json.js';
import { createOpsAlerts } from '../services/opsAlerts.js';

const REDIS_PREFIX = 'bot:status:';
const TIMEZONE = 'Asia/Seoul';
const MAX_CONSECUTIVE_ERRORS = 10;

// Identify the affected collector, including when a notification is truncated.
export function botAlertLabel(botId, bot) {
  const type = bot?.type || botId.split('-')[0];
  const service = { x: 'X 봇', youtube: 'YouTube 봇', festival: '일정 수집 봇', schedule: '반복 일정 봇', meilisearch: '검색 동기화 봇' }[type] || '봇';
  const name = type === 'x' && bot?.username
    ? `@${bot.username.replace(/^@/, '')}`
    : bot?.channelName || bot?.displayName || bot?.name || bot?.username || botId;
  return `${service} · ${name}`;
}

// FxTwitter can return 404 for working timelines during a service interruption.
function isTimelineNotFound(err) {
  return err?.status === 404 && err.request?.service === 'fxtwitter'
    && /^\/2\/profile\/\w+\/statuses$/.test(err.request.path);
}

export function isTransientBotError(err) {
  const text = `${err?.message || ''} ${err?.code || ''} ${err?.cause?.message || ''} ${err?.cause?.code || ''}`.toLowerCase();
  // Explicit credentials/configuration failures must not be hidden by retrying fetch wrappers.
  if (/quota|api.?key|keyinvalid|unauthori[sz]ed|forbidden|certificate|cert_|invalid url|session expired|세션 만료/.test(text)) return false;
  const status = Number(err?.status || err?.statusCode || err?.response?.status || text.match(/http\s*(\d{3})/)?.[1]);
  if (status) return isTimelineNotFound(err) || status === 408 || status === 429 || status >= 500 && status <= 599;
  return /eai_again|enotfound|econnrefused|econnreset|enetunreach|ehostunreach|etimedout|und_err_|fetch failed|getaddrinfo|timeout|timed out|타임아웃|abort/.test(text);
}

export function recoveryDelayMs(attempt, type) {
  const maxMinutes = type === 'x' ? 5 : 30;
  return Math.min(maxMinutes, 2 ** Math.min(Math.max(0, attempt - 1), 5)) * 60000;
}

function retryDeadline(type, attempt, failedAt) {
  // Match the minute sweep so a failure at :01 doesn't add a sixth minute.
  const base = type === 'x' ? Math.floor(failedAt / 60000) * 60000 : failedAt;
  return base + recoveryDelayMs(attempt, type);
}



/**
 * 봇 실패 원인을 사람이 읽을 수 있는 사유 + 조치로 분류 (푸시 알림용)
 * 원본 메시지("HTTP 404", "요청 타임아웃")만으로는 무엇을 해야 할지 알 수 없어서,
 * 흔한 실패 유형을 알아보기 쉬운 문장으로 바꾼다.
 * @returns {{reason: string, action: string}}
 */
export function describeBotError(bot, err) {
  const msg = String(err?.message || '');
  const cause = String(err?.cause?.message || '');
  const code = String(err?.code || err?.cause?.code || '');
  const all = `${msg} ${cause} ${code}`.toLowerCase();
  const isX = bot?.type === 'x';

  // YouTube API 할당량
  if (all.includes('quota') || all.includes('quotaexceeded')) {
    return {
      reason: bot?.type === 'festival' ? 'Gemini API 할당량 초과' : 'YouTube API 할당량 초과',
      action: '내일 할당량이 초기화될 때까지 기다리거나 봇 주기를 늘려주세요.',
    };
  }
  // API 키 문제
  if (all.includes('api key not valid') || all.includes('api_key_invalid') || all.includes('keyinvalid')) {
    return bot?.type === 'festival'
      ? { reason: 'Gemini API 키 오류', action: 'GEMINI_API_KEY 값을 확인해주세요.' }
      : { reason: 'YouTube API 키 오류', action: 'GOOGLE_API_KEY 값을 확인해주세요.' };
  }
  if (/http 5\d\d/i.test(msg)) {
    return { reason: '외부 서비스 일시 오류', action: '자동으로 재시도합니다. 계속되면 대상 서비스 상태를 확인해주세요.' };
  }
  // 레이트 리밋
  if (all.includes('http 429') || all.includes('rate limit')) {
    return { reason: '요청이 너무 잦아 차단됨 (레이트 리밋)', action: '봇 주기를 늘려주세요.' };
  }
  if (isTimelineNotFound(err)) {
    return {
      reason: 'FxTwitter 타임라인 조회 실패 (404)',
      action: '자동으로 재시도합니다. 장시간 지속되면 계정명과 FxTwitter 상태를 확인해주세요.',
    };
  }
  // 대상 없음
  if (all.includes('http 404')) {
    return {
      reason: '대상을 찾을 수 없음',
      action: isX ? '계정명이 바뀌었거나 삭제됐는지 확인해주세요.' : '채널 정보를 확인해주세요.',
    };
  }
  // 권한
  if (all.includes('http 403')) {
    return { reason: '접근 권한 없음 (403)', action: 'API 키 권한이나 대상 공개 여부를 확인해주세요.' };
  }
  // 네트워크·DNS
  if (
    all.includes('econnrefused') || all.includes('enotfound') ||
    all.includes('econnreset') || all.includes('fetch failed') || all.includes('getaddrinfo')
  ) {
    return {
      reason: '네트워크 연결 실패',
      action: isX ? 'FxTwitter 연결 상태를 확인해주세요.' : '연동 서비스 연결 상태를 확인해주세요.',
    };
  }
  // 일반 타임아웃
  if (all.includes('타임아웃') || all.includes('timeout') || all.includes('abort')) {
    return { reason: '응답 시간 초과', action: '대상 서비스 상태를 확인해주세요.' };
  }
  // DB
  if (code.startsWith('ER_') || all.includes('econnrefused 3306')) {
    return { reason: '데이터베이스 오류', action: 'DB 컨테이너 상태를 확인해주세요.' };
  }

  return { reason: msg || '알 수 없는 오류', action: '관리자 로그에서 상세 내용을 확인해주세요.' };
}

async function schedulerPlugin(fastify, opts) {
  const tasks = new Map();
  const recoveries = new Map();
  const activeSyncs = new Set();
  const generations = new Map();
  const alerts = opts?.sendOpsAlert ? null : createOpsAlerts(fastify.db, fastify.log, sendOpsAlert);
  const notify = opts?.sendOpsAlert || ((db, payload) => alerts.enqueue(payload));
  const localStatus = new Map();
  const dirtyStatus = new Set();
  const burstTimers = new Map();  // weekly 모드 내부 setInterval 핸들
  let cachedBots = null;

  /**
   * DB에서 YouTube 봇 목록 조회
   */
  async function getYouTubeBotsFromDB() {
    const [rows] = await fastify.db.query(
      'SELECT * FROM bot_youtube'
    );
    return rows.map(row => {
      const weekly = safeParse(row.weekly_schedule_config, null);

      // weekly 모드면 시작 시각에만 트리거, 아니면 cron_interval 분 주기
      let cronExpr;
      if (weekly && weekly.startTime && weekly.dayOfWeek !== undefined) {
        const [h, m] = weekly.startTime.split(':').map(Number);
        cronExpr = `${m} ${h} * * ${weekly.dayOfWeek}`;
      } else {
        cronExpr = intervalToCron(row.cron_interval);
      }

      return {
        id: `youtube-${row.id}`,  // DB ID를 문자열 형식으로 변환
        dbId: row.id,
        type: 'youtube',
        channelId: row.channel_id,
        channelHandle: row.channel_handle,
        channelName: row.channel_name,
        bannerUrl: row.banner_url,
        cron: cronExpr,
        enabled: row.enabled === 1,
        titleFilters: safeParse(row.title_filters, []),
        descriptionFilters: safeParse(row.description_filters, []),
        filterMode: row.filter_mode || 'legacy',
        minDurationSeconds: row.min_duration_seconds || 0,
        excludeShorts: row.exclude_shorts === 1,
        archiveShorts: row.archive_shorts !== 0,
        autoScheduleNext: safeParse(row.auto_schedule_config, null),
        weeklySchedule: weekly,
        videoCategory: row.video_category || 'variety',
        addToSchedule: row.add_to_schedule !== 0,
      };
    });
  }

  /**
   * DB에서 X 봇 목록 조회
   */
  async function getXBotsFromDB() {
    const [rows] = await fastify.db.query(
      'SELECT * FROM bot_x'
    );
    return rows.map(row => ({
      id: `x-${row.id}`,
      dbId: row.id,
      type: 'x',
      username: row.username,
      displayName: row.display_name,
      avatarUrl: row.avatar_url,
      cron: intervalToCron(row.cron_interval),
      enabled: row.enabled === 1,
      textFilters: safeParse(row.text_filters, []),
      includeRetweets: row.include_retweets === 1,
      extractYoutube: row.extract_youtube === 1,
      excludeManagedChannels: row.exclude_managed_channels === 1,
    }));
  }

  /**
   * 동기화 간격(분)을 cron 표현식으로 변환
   * - 60분 미만: 분 단위 (*\/N * * * *)
   * - 60분 이상: 시간 단위 (0 *\/H * * *)
   */
  function intervalToCron(minutes) {
    if (!minutes || minutes < 60) {
      return `*/${minutes || 2} * * * *`;
    }
    const hours = Math.floor(minutes / 60);
    if (hours >= 24) {
      return '0 0 * * *';
    }
    return `0 */${hours} * * *`;
  }

  /**
   * DB에서 축제 봇 목록 조회
   */
  async function getFestivalBotsFromDB() {
    const [rows] = await fastify.db.query('SELECT * FROM bot_festival');
    return rows.map(row => ({
      id: `festival-${row.id}`,
      dbId: row.id,
      type: 'festival',
      name: row.name,
      searchUrl: row.search_url,
      cron: intervalToCron(row.cron_interval),
      cronInterval: row.cron_interval,
      enabled: row.enabled === 1,
    }));
  }

  /**
   * 모든 봇 목록 가져오기 (정적 + DB)
   */
  async function getAllBots(forceRefresh = false) {
    if (cachedBots && !forceRefresh) {
      return cachedBots;
    }
    const youtubeBots = await getYouTubeBotsFromDB();
    const xBots = await getXBotsFromDB();
    const festivalBots = await getFestivalBotsFromDB();
    const recurringBots = await getRecurringBots(fastify.db);
    cachedBots = [...staticBots, ...youtubeBots, ...xBots, ...festivalBots, ...recurringBots];
    return cachedBots;
  }

  /**
   * 봇 ID로 봇 찾기
   */
  async function findBot(botId) {
    const allBots = await getAllBots();
    return allBots.find(b => b.id === botId);
  }

  /**
   * 봇 상태 Redis에 저장
   */
  async function updateStatus(botId, status, generation) {
    const current = await getStatus(botId);
    if (generation !== undefined && generations.get(botId) !== generation) return current;
    const updated = { ...current, ...status, updatedAt: nowKST() };
    localStatus.set(botId, updated);
    dirtyStatus.add(botId);
    try {
      await fastify.redis.set(`${REDIS_PREFIX}${botId}`, JSON.stringify(updated));
      dirtyStatus.delete(botId);
    } catch (err) { fastify.log.warn(`[${botId}] 상태 임시 보관: ${err.message}`); }
    return updated;
  }

  /**
   * 봇 상태 Redis에서 조회
   */
  async function getStatus(botId) {
    try {
      if (dirtyStatus.has(botId)) {
        await fastify.redis.set(`${REDIS_PREFIX}${botId}`, JSON.stringify(localStatus.get(botId)));
        dirtyStatus.delete(botId);
      }
      const data = await fastify.redis.get(`${REDIS_PREFIX}${botId}`);
      if (data) {
        const parsed = JSON.parse(data);
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('Invalid bot status');
        localStatus.set(botId, parsed);
        return parsed;
      }
    } catch (err) { fastify.log.warn(`[${botId}] 저장된 상태 조회 실패: ${err.message}`); }
    return localStatus.get(botId) || {
      status: 'stopped',
      lastCheckAt: null,
      lastAddedCount: 0,
      totalAdded: 0,
      lastSyncDuration: null,
      errorMessage: null,
      consecutiveErrors: 0,
    };
  }

  /**
   * 봇 동기화 함수 가져오기
   */
  function getSyncFunction(bot) {
    if (bot.type === 'youtube') {
      return fastify.youtubeBot.syncNewVideos;
    } else if (bot.type === 'x') {
      return fastify.xBot.syncNewTweets;
    } else if (bot.type === 'festival') {
      return fastify.festivalBot.syncNewFestivals;
    } else if (bot.type === 'schedule') {
      return () => syncRecurringSchedule(fastify, bot);
    } else if (bot.type === 'meilisearch') {
      return async () => {
        const count = await syncAllSchedules(fastify.meilisearch, fastify.db);
        return { addedCount: count, total: count };
      };
    }
    return null;
  }

  /**
   * 동기화 결과 처리
   */
  async function handleSyncResult(botId, result, options = {}) {
    const { setRunningStatus = false, generation } = options;
    const status = await getStatus(botId);
    const updateData = {
      lastCheckAt: nowKST(),
      totalAdded: (status.totalAdded || 0) + result.addedCount,
      consecutiveErrors: 0,
      errorMessage: null,
      nextRetryAt: null,
      recoveryStartedAt: null,
      recoveryAttempts: 0,
      lastAddedCount: result.addedCount,
    };
    if (setRunningStatus) {
      updateData.status = 'running';
    }
    await updateStatus(botId, updateData, generation);
    return result.addedCount;
  }

  /**
   * DB의 enabled 필드 업데이트 (정적 봇은 무시)
   */
  async function setEnabled(botId, enabled) {
    const match = botId.match(/^(youtube|x|festival|schedule)-(\d+)$/);
    if (!match) return; // 정적 봇 (meilisearch 등)
    const tableMap = { x: 'bot_x', youtube: 'bot_youtube', festival: 'bot_festival', schedule: 'bot_schedule' };
    const table = tableMap[match[1]];
    const dbId = match[2];
    await fastify.db.query(`UPDATE ${table} SET enabled = ? WHERE id = ?`, [enabled ? 1 : 0, dbId]);
    invalidateCache();
  }

  /**
   * 단일 동기화 실행 + 에러 처리 (consecutiveErrors, 자동 정지 포함)
   */
  async function runSync(botId, bot, syncFn, { setRunningStatus = false } = {}) {
    const recovery = recoveries.get(botId);
    if (!tasks.has(botId) || recovery && Date.now() < Date.parse(recovery.nextRetryAt) || activeSyncs.has(botId)) return { ok: true, addedCount: 0, foundTarget: false };
    activeSyncs.add(botId);
    const generation = generations.get(botId);
    const startedAt = Date.now();
    try {
      const result = await syncFn(bot);
      if (generations.get(botId) !== generation) return { ok: true, addedCount: 0, foundTarget: false };
      const addedCount = await handleSyncResult(botId, result, { setRunningStatus: setRunningStatus || Boolean(recovery), generation });
      if (generations.get(botId) !== generation) return { ok: true, addedCount: 0, foundTarget: false };
      recoveries.delete(botId);
      if (recovery && result?.foundTarget && burstTimers.has(botId)) {
        clearInterval(burstTimers.get(botId).timer);
        burstTimers.delete(botId);
      }
      if (bot.type === 'x') {
        const status = await getStatus(botId);
        if (generations.get(botId) !== generation) return { ok: true, addedCount: 0, foundTarget: false };
        const alert = nextXBotAlert(status.xAlertIncident, false);
        await updateStatus(botId, { xAlertIncident: alert.state }, generation);
        if (generations.get(botId) !== generation) return { ok: true, addedCount: 0, foundTarget: false };
        if (recovery || alert.notice === 'recovered') await logRecovery(botId, bot, false, null, alert.notice === 'recovered');
      } else if (recovery) await logRecovery(botId, bot, false);
      await updateStatus(botId, { lastSyncDuration: Date.now() - startedAt }, generation);
      fastify.log.info(`[${botId}] 동기화 완료: ${addedCount}개 추가`);
      if (addedCount > 0) {
        logActivity(fastify.db, {
          actor: botId,
          action: 'sync_complete',
          category: 'sync',
          summary: `${botId} 동기화 완료: ${addedCount}개 추가`,
          details: { addedCount },
        });
      }
      return { ok: true, addedCount, foundTarget: result?.foundTarget === true };
    } catch (err) {
      if (generations.get(botId) !== generation) return { ok: false, err };
      const prev = await getStatus(botId);
      if (generations.get(botId) !== generation) return { ok: false, err };
      const consecutiveErrors = (prev.consecutiveErrors || 0) + 1;
      if (isTransientBotError(err)) {
        const attempts = (recovery?.attempts || 0) + 1;
        const pending = {
          nextRetryAt: new Date(retryDeadline(bot.type, attempts, Date.now())).toISOString(),
          startedAt: recovery?.startedAt || new Date().toISOString(),
          attempts,
        };
        recoveries.set(botId, pending);
        await updateStatus(botId, {
          status: 'recovering', lastCheckAt: nowKST(), errorMessage: err.message,
          consecutiveErrors, nextRetryAt: pending.nextRetryAt,
          recoveryStartedAt: pending.startedAt, recoveryAttempts: attempts,
        }, generation);
        if (generations.get(botId) !== generation) return { ok: false, err };
        fastify.log.warn({ botId, attempt: attempts, diagnostics: buildErrorDetails(err) }, `[${botId}] 통신 오류: ${pending.nextRetryAt} 이후 자동 재시도`);
        if (bot.type === 'x') {
          const alert = nextXBotAlert(prev.xAlertIncident, true);
          await updateStatus(botId, { xAlertIncident: alert.state }, generation);
          if (generations.get(botId) !== generation) return { ok: false, err };
          if (!recovery || alert.notice === 'failure') await logRecovery(botId, bot, true, err);
        } else if (!recovery) await logRecovery(botId, bot, true, err);
        return { ok: false, err };
      }
      recoveries.delete(botId);
      await updateStatus(botId, {
        status: 'error',
        nextRetryAt: null, recoveryStartedAt: null, recoveryAttempts: 0,
        lastCheckAt: nowKST(),
        errorMessage: err.message,
        consecutiveErrors,
      }, generation);
      if (generations.get(botId) !== generation) return { ok: false, err };
      fastify.log.error({ botId, consecutiveErrors, diagnostics: buildErrorDetails(err) }, `[${botId}] 동기화 오류 (${consecutiveErrors}/${MAX_CONSECUTIVE_ERRORS})`);
      if (consecutiveErrors === 1) {
        logActivity(fastify.db, {
          actor: botId,
          action: 'error',
          category: 'sync',
          summary: `${botId} 동기화 오류: ${err.message}`,
          details: buildErrorDetails(err),
        });
      }
      if (consecutiveErrors >= MAX_CONSECUTIVE_ERRORS) {
        fastify.log.warn(`[${botId}] 연속 ${MAX_CONSECUTIVE_ERRORS}회 실패 - 자동 정지`);
        logActivity(fastify.db, {
          actor: botId,
          action: 'stop',
          category: 'bot',
          summary: `${botAlertLabel(botId, bot)} — 연속 ${MAX_CONSECUTIVE_ERRORS}회 실패로 자동 정지`,
          details: { ...buildErrorDetails(err), consecutiveErrors },
        });
        try {
          await stopBot(botId);
        } catch (stopErr) {
          fastify.log.error(`[${botId}] 자동 정지 실패: ${stopErr.message}`);
        }
        // Persist the alert before delivery; stopped bots no longer run to retry it.
        try {
          const name = botAlertLabel(botId, bot);
          const { reason, action } = describeBotError(bot, err);
          const pushResult = await notify(fastify.db, {
            title: `${name} — 자동 정지`,
            body: `${reason} — ${action}`,
            data: { botId, kind: 'bot_stopped', reason, rawError: err.message },
          });
          fastify.log.info(`[${botId}] 정지 알림 발송: ${JSON.stringify(pushResult)}`);
        } catch (pushErr) {
          fastify.log.error(`[${botId}] 정지 알림 실패: ${pushErr.message}`);
        }

      }
      return { ok: false, err };
    } finally {
      activeSyncs.delete(botId);
    }
  }

  async function logRecovery(botId, bot, waiting, err, stable = true) {
    const name = botAlertLabel(botId, bot);
    let message = '복구 완료 · 수집 재개';
    if (waiting) message = '수집 오류 · 자동 복구 대기';
    else if (!stable) message = '재시도 성공 · 연결 안정화 확인 중';
    await logActivity(fastify.db, {
      actor: botId, action: 'update', category: 'bot', summary: `${name} — ${message}`,
      details: waiting ? buildErrorDetails(err) : { recovered: true },
    });
  }

  // A separate sweep also recovers weekly and long-interval bots outside their cron window.
  async function retryRecovering() {
    await Promise.all([...recoveries].map(async ([botId, pending]) => {
      if (!tasks.has(botId) || Date.now() < Date.parse(pending.nextRetryAt)) return;
      const generation = generations.get(botId);
      try {
        const bot = await findBot(botId);
        if (!bot?.enabled || !tasks.has(botId) || generations.get(botId) !== generation) return;
        await runSync(botId, bot, getSyncFunction(bot), { setRunningStatus: true });
      } catch (err) { fastify.log.warn(`[${botId}] 복구 재시도 실패: ${err.message}`); }
    }));
  }

  /**
   * 주간 집중 폴링 세션 시작 (weekly 모드)
   * 당일 게시된 일반 영상(그날의 본편)을 저장하면 즉시 종료, durationMinutes 초과 시도 종료.
   * 백로그(지난 날짜) 영상만 추가된 경우에는 계속 폴링한다 — 본편이 몇 분 늦게
   * 올라오는 경우를 놓치지 않기 위함 (2026-07-08 워크돌 미등록 사고 원인).
   */
  async function startWeeklyBurst(botId, bot, syncFn, resumeEndAt = null) {
    if (burstTimers.has(botId)) return; // 이미 실행 중이면 무시

    const intervalSeconds = Math.max(5, bot.weeklySchedule?.intervalSeconds || 30);
    const durationMinutes = Math.max(1, bot.weeklySchedule?.durationMinutes || 30);
    const endAt = resumeEndAt ?? Date.now() + durationMinutes * 60 * 1000;
    const session = { timer: null, endAt };

    fastify.log.info(`[${botId}] 주간 폴링 시작 (간격 ${intervalSeconds}초, 최대 ${durationMinutes}분)`);

    const stopBurst = (reason) => {
      const handle = burstTimers.get(botId);
      if (handle !== session) return;
      clearInterval(handle.timer);
      burstTimers.delete(botId);
      fastify.log.info(`[${botId}] 주간 폴링 종료: ${reason}`);
    };

    const tick = async () => {
      if (burstTimers.get(botId) !== session) return;
      if (Date.now() >= endAt) { stopBurst('최대 지속시간 초과'); return; }
      const result = await runSync(botId, bot, syncFn, { setRunningStatus: true });
      if (burstTimers.get(botId) !== session) return; // Ignore completions from a replaced burst.
      if (result.ok && result.foundTarget) {
        stopBurst('당일 영상 발견 (stopOnFound)');
        return;
      }
      if (Date.now() >= endAt) {
        stopBurst('최대 지속시간 초과');
      }
    };

    // 타이머 먼저 등록 → tick에서 burstTimers.has 체크로 중복/중단 판별
    session.timer = setInterval(tick, intervalSeconds * 1000);
    burstTimers.set(botId, session);
    await tick();
  }

  /**
   * 봇 시작
   */
  async function startBot(botId, { runImmediately = true, resetErrors = true } = {}) {
    const bot = await findBot(botId);
    if (!bot) {
      throw new Error(`봇을 찾을 수 없습니다: ${botId}`);
    }

    const saved = resetErrors ? null : await getStatus(botId);
    recoveries.delete(botId);
    if (saved?.nextRetryAt && Number.isFinite(Date.parse(saved.nextRetryAt))) {
      const attempts = saved.recoveryAttempts || 1;
      let deadline = Date.parse(saved.nextRetryAt);
      if (bot.type === 'x') {
        const lastCheck = Date.parse(saved.lastCheckAt);
        deadline = Math.min(deadline, retryDeadline(bot.type, attempts, Number.isFinite(lastCheck) ? lastCheck : Date.now()));
      }
      recoveries.set(botId, { nextRetryAt: new Date(deadline).toISOString(), startedAt: saved.recoveryStartedAt, attempts });
    }
    if (resetErrors && alerts) await alerts.cancel(botId);
    generations.set(botId, (generations.get(botId) || 0) + 1);

    // 기존 태스크가 있으면 정지
    if (tasks.has(botId)) {
      tasks.get(botId).stop();
      tasks.delete(botId);
    }
    if (burstTimers.has(botId)) {
      clearInterval(burstTimers.get(botId).timer);
      burstTimers.delete(botId);
    }

    // DB enabled 활성화
    await setEnabled(botId, true);

    const syncFn = getSyncFunction(bot);
    if (!syncFn) {
      throw new Error(`지원하지 않는 봇 타입: ${bot.type}`);
    }

    // cron 태스크 등록 (한국 시간 기준)
    const task = cron.schedule(bot.cron, async () => {
      fastify.log.info(`[${botId}] 동기화 시작`);
      if (bot.weeklySchedule) {
        await startWeeklyBurst(botId, bot, syncFn);
      } else {
        await runSync(botId, bot, syncFn, { setRunningStatus: true });
      }
    }, { timezone: TIMEZONE });

    tasks.set(botId, task);
    // 수동 시작은 새 출발 — 자동 정지로 누적된 연속 실패 카운터/에러 초기화
    const pending = recoveries.get(botId);
    await updateStatus(botId, {
      status: pending ? 'recovering' : 'running',
      nextRetryAt: pending?.nextRetryAt ?? null,
      ...(resetErrors ? { xAlertIncident: null, consecutiveErrors: 0, errorMessage: null, recoveryStartedAt: null, recoveryAttempts: 0 } : {}),
    });
    fastify.log.info(`[${botId}] 스케줄 시작 (cron: ${bot.cron})`);

    // Resume the latest scheduled window, including one crossing midnight.
    // runImmediately=false면 생략 (설정 수정에 따른 재시작 등 — 응답 블로킹 방지)
    if (runImmediately && bot.weeklySchedule) {
      const now = toKST(new Date());
      const [h, m] = bot.weeklySchedule.startTime.split(':').map(Number);
      const daysSinceStart = (now.day() - Number(bot.weeklySchedule.dayOfWeek) + 7) % 7;
      let scheduled = now.subtract(daysSinceStart, 'day').hour(h).minute(m).second(0).millisecond(0);
      if (scheduled.valueOf() > Date.now()) scheduled = scheduled.subtract(7, 'day');
      const start = scheduled.valueOf();
      const end = start + Math.max(1, bot.weeklySchedule.durationMinutes || 30) * 60000;
      if (Date.now() >= start && Date.now() < end) {
        await startWeeklyBurst(botId, bot, syncFn, end);
      }
    }
    if (runImmediately && bot.type !== 'meilisearch' && !bot.weeklySchedule) {
      await runSync(botId, bot, syncFn, { setRunningStatus: false });
    }
  }

  /**
   * 봇 정지
   */
  async function stopBot(botId) {
    recoveries.delete(botId);
    generations.set(botId, (generations.get(botId) || 0) + 1);
    if (tasks.has(botId)) {
      tasks.get(botId).stop();
      tasks.delete(botId);
    }
    // weekly 모드 burst 타이머도 정리
    if (burstTimers.has(botId)) {
      clearInterval(burstTimers.get(botId).timer);
      burstTimers.delete(botId);
    }
    // DB enabled 비활성화
    await setEnabled(botId, false);
    await updateStatus(botId, { status: 'stopped', xAlertIncident: null, nextRetryAt: null, recoveryStartedAt: null, recoveryAttempts: 0 });
    if (alerts) await alerts.cancel(botId);
    fastify.log.info(`[${botId}] 스케줄 정지`);
  }

  /**
   * 모든 활성 봇 시작
   */
  async function startAll() {
    const allBots = await getAllBots(true); // DB에서 새로 로드
    for (const bot of allBots) {
      if (bot.enabled) {
        try {
          await startBot(bot.id, { resetErrors: false });
        } catch (err) {
          fastify.log.error(`[${bot.id}] 시작 실패: ${err.message}`);
        }
      } else {
        recoveries.delete(bot.id);
        await updateStatus(bot.id, { status: 'stopped', xAlertIncident: null, nextRetryAt: null, recoveryStartedAt: null, recoveryAttempts: 0 });
      }
    }

  }

  /**
   * 모든 봇 정지
   */
  async function stopAll() {
    for (const [botId, task] of tasks) {
      generations.set(botId, (generations.get(botId) || 0) + 1);
      task.stop();
    }
    const ids = [...tasks.keys()];
    tasks.clear();
    for (const { timer } of burstTimers.values()) clearInterval(timer);
    burstTimers.clear();
    await Promise.all(ids.map(botId => updateStatus(botId, { status: recoveries.has(botId) ? 'recovering' : 'stopped' })));
    recoveries.clear();
  }

  /**
   * 봇 캐시 갱신 (봇 추가/수정/삭제 시 호출)
   */
  function invalidateCache() {
    cachedBots = null;
  }

  // 예정(임시) 일정 deadline 체크 — 매일 00:05 KST
  // syncNewVideos 내부 체크는 weekly 봇에서 실행될 기회가 없으므로 별도 cron으로 보장
  const deadlineTask = cron.schedule('5 0 * * *', async () => {
    try {
      const youtubeBots = await getYouTubeBotsFromDB();
      for (const bot of youtubeBots) {
        if (bot.enabled && bot.autoScheduleNext) {
          await fastify.youtubeBot.checkScheduledDeadline(bot);
        }
      }
    } catch (err) {
      fastify.log.error(`예정 일정 deadline 체크 실패: ${err.message}`);
    }
  }, { timezone: TIMEZONE });

  // 주간 봇 일일 확인 — 매일 23:30 KST
  // 주간 봇은 본편 시간에만 폴링하므로, 그 사이 올라온 쇼츠·늦은 본편을 하루 한 번 거둔다.
  const dailyTask = cron.schedule('30 23 * * *', async () => {
    try {
      for (const bot of await getYouTubeBotsFromDB()) {
        if (!bot.enabled || !bot.weeklySchedule || !tasks.has(bot.id) || burstTimers.has(bot.id)) continue;
        fastify.log.info(`[${bot.id}] 일일 확인 시작`);
        await runSync(bot.id, bot, getSyncFunction(bot), { setRunningStatus: true });
      }
    } catch (err) {
      fastify.log.error(`주간 봇 일일 확인 실패: ${err.message}`);
    }
  }, { timezone: TIMEZONE });

  const recoveryTask = cron.schedule('* * * * *', retryRecovering, { timezone: TIMEZONE });
  const alertTask = alerts ? cron.schedule('* * * * *', () => alerts.flush(), { timezone: TIMEZONE }) : null;

  // 데코레이터 등록
  fastify.decorate('scheduler', {
    startBot,
    stopBot,
    startAll,
    stopAll,
    getStatus,
    getBots: (forceRefresh = false) => getAllBots(forceRefresh),
    invalidateCache,
  });

  // 앱 종료 시 모든 봇 정지
  fastify.addHook('onClose', async () => {
    deadlineTask.stop();
    dailyTask.stop();
    recoveryTask.stop();
    alertTask?.stop();
    await stopAll();
    const deadline = Date.now() + 8000;
    while (activeSyncs.size && Date.now() < deadline) await new Promise(resolve => setTimeout(resolve, 25));
    if (activeSyncs.size) fastify.log.warn('진행 중 수집 종료 대기 시간 초과; 다음 시작에서 복구');
    fastify.log.info('모든 봇 스케줄 정지');
  });
}

export default fp(schedulerPlugin, {
  name: 'scheduler',
  dependencies: ['db', 'redis', 'meilisearch', 'youtubeBot', 'xBot', 'festivalBot'],
});
