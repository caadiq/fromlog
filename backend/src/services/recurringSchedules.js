import { CATEGORY_IDS } from '../config/index.js';
import { insertEtcSchedule, insertVarietySchedule } from './event.js';
import { normalizeTitle, queueKey } from './festival/items.js';
import { syncScheduleById } from './meilisearch/index.js';
import { todayKST } from '../utils/date.js';
import { logActivity } from '../utils/log.js';
import { withTransaction } from '../utils/transaction.js';

const DAY_MS = 86_400_000;
export const RECURRING_LEAD_DAYS = 7;
const day = date => Date.parse(`${date}T00:00:00Z`);
const addDays = (date, days) => new Date(day(date) + days * DAY_MS).toISOString().slice(0, 10);

export function nextRecurringOccurrence(rule, today) {
  const period = rule.interval_weeks * 7;
  const skipped = Math.max(0, Math.ceil((day(today) - day(rule.next_date)) / (period * DAY_MS)));
  const date = addDays(rule.next_date, skipped * period);
  const episode = rule.next_episode === null ? null : rule.next_episode + skipped;
  return {
    date, episode,
    nextDate: addDays(date, period),
    nextEpisode: episode === null ? null : episode + 1,
    due: (!rule.end_date || date <= rule.end_date) && date <= addDays(today, RECURRING_LEAD_DAYS),
  };
}

export async function getRecurringBots(db) {
  try {
    const [rows] = await db.query(`SELECT id, title, interval_weeks, enabled,
      DATE_FORMAT(next_date, '%Y-%m-%d') AS next_date,
      DATE_FORMAT(end_date, '%Y-%m-%d') AS end_date FROM bot_schedule`);
    return rows.map(row => {
      const { date } = nextRecurringOccurrence({ ...row, next_episode: null }, todayKST());
      return {
        id: `schedule-${row.id}`, dbId: row.id, type: 'schedule', name: row.title,
        cron: '0 * * * *', cronInterval: 60, enabled: Boolean(row.enabled), intervalWeeks: row.interval_weeks,
        nextDate: row.end_date && date > row.end_date ? null : date,
      };
    });
  } catch (error) {
    // The shared backend can start before the additive migration has been applied.
    if (error.code === 'ER_NO_SUCH_TABLE') return [];
    throw error;
  }
}

export async function syncRecurringSchedule(app, bot, { manual = false, today = todayKST() } = {}) {
  const { db, redis, meilisearch } = app;
  const result = await withTransaction(db, async conn => {
    const [[rule]] = await conn.query(`SELECT *, DATE_FORMAT(next_date, '%Y-%m-%d') AS next_date,
      DATE_FORMAT(end_date, '%Y-%m-%d') AS end_date FROM bot_schedule WHERE id = ? FOR UPDATE`, [bot.dbId]);
    if (!rule || (!rule.enabled && !manual)) return null;
    const occurrence = nextRecurringOccurrence(rule, today);
    if (!occurrence.due) return null;

    const { date, episode, nextDate, nextEpisode } = occurrence;
    const title = episode === null ? rule.title : `${rule.title} ${episode}회`;
    const isVariety = rule.category === 'variety';
    const category = isVariety ? '예능' : '기타';
    const categoryId = isVariety ? CATEGORY_IDS.VARIETY : CATEGORY_IDS.ETC;
    const [[queued]] = await conn.query(`SELECT id, status, category_name, time, created_schedule_id
      FROM bot_pending_schedules WHERE dedup_key = ? FOR UPDATE`, [queueKey({ title, date })]);
    const [schedules] = await conn.query(`SELECT id, title, time, DATE_FORMAT(date, '%Y-%m-%d') AS date FROM schedules
      WHERE category_id = ? AND (date = ? OR (? IS NOT NULL AND title = ?))
      FOR UPDATE`, [categoryId, date, episode, title]);
    const existing = schedules.find(schedule => normalizeTitle(schedule.title) === normalizeTitle(title));
    let scheduleId = existing?.id ?? null;
    let created = false;
    const matchesQueue = queued?.status === 'pending' && queued.category_name === category &&
      !queued.created_schedule_id && (!queued.time || queued.time === rule.start_time);
    const [otherDates] = episode === null ? [[]] : await conn.query(`SELECT id FROM bot_pending_schedules
      WHERE status = 'pending' AND category_name = ? AND title = ? AND date <> ? LIMIT 1`, [category, title, date]);
    if (!scheduleId && (!queued || matchesQueue) && !otherDates.length) {
      const insert = isVariety ? insertVarietySchedule : insertEtcSchedule;
      scheduleId = await insert(conn, { title, date, time: rule.start_time,
        description: rule.description, broadcaster: rule.broadcaster });
      created = true;
    }
    const linked = Boolean(scheduleId && matchesQueue && (!existing || (existing.date === date && (!queued.time || queued.time === existing.time))));
    if (linked) {
      await conn.query(`UPDATE bot_pending_schedules SET status = 'registered', created_schedule_id = ?, resolved_at = NOW()
        WHERE id = ?`, [scheduleId, queued.id]);
    }
    await conn.query('UPDATE bot_schedule SET next_date = ?, next_episode = ? WHERE id = ?', [nextDate, nextEpisode, rule.id]);
    return { scheduleId, created, title, date, queueId: queued?.id, linked, conflictingQueueId: otherDates[0]?.id };
  });
  if (!result) return { addedCount: 0, total: 0 };
  await logActivity(db, {
    actor: bot.id, action: result.created ? 'create' : 'sync_complete',
    category: result.created ? 'schedule' : 'bot', targetType: result.created ? 'recurring_schedule' : 'schedule_bot',
    targetId: result.created ? result.scheduleId : bot.dbId,
    summary: result.created ? `반복 일정 등록: ${result.title}` : `반복 일정 확인: ${result.title}`,
    details: result,
  });
  if (result.created && !await syncScheduleById(meilisearch, db, result.scheduleId, redis)) {
    await logActivity(db, { actor: bot.id, action: 'error', category: 'schedule', targetType: 'recurring_schedule',
      targetId: result.scheduleId, summary: `반복 일정 검색 반영 지연: ${result.title}` });
  }
  return { addedCount: Number(result.created), total: 1 };
}
