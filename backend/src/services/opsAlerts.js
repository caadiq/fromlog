import { randomUUID } from 'node:crypto';
import { logActivity } from '../utils/log.js';
import { withDeadline } from '../utils/deadline.js';

const STARTUP_GRACE_MS = 10 * 60_000;
const recoveryKinds = new Set(['bot_recovering', 'bot_recovered']);

function notification(rows) {
  if (rows.length === 1) return rows[0].payload;
  const kind = rows[0].payload.data.kind;
  const names = rows.slice(0, 3).map(row => row.payload.title.split(' — ')[0]);
  const more = rows.length > 3 ? ` 외 ${rows.length - 3}개` : '';
  return {
    title: `봇 ${rows.length}개 · ${kind === 'bot_recovering' ? '수집 오류로 자동 재시도 중' : '복구 완료'}`,
    body: names.join(', ') + more + ' · 활동 로그에서 확인하세요.',
    data: { kind },
  };
}

// Persist one pending status alert per bot. Delivery is at least once, including after restart.
export function createOpsAlerts(db, log, send, { timeoutMs = 30000 } = {}) {
  const startupUntil = Date.now() + STARTUP_GRACE_MS;
  let flushing = null;
  const sending = new Set();

  async function deliver(rows) {
    for (const row of rows) sending.add(row.bot_id);
    try {
      const result = await withDeadline(() => send(db, notification(rows)), timeoutMs);
      if (result?.skipped || result?.failed > 0 || !(result?.sent > 0)) throw new Error('No confirmed delivery');
      await db.query('DELETE FROM bot_ops_alerts WHERE id IN (?)', [rows.map(row => row.id)]);
      for (const row of rows) {
        await logActivity(db, {
          actor: row.bot_id, action: 'update', category: 'bot',
          summary: rows.length > 1 ? '봇 상태 묶음 알림 발송 완료' : '봇 상태 알림 발송 완료',
          details: { attempts: row.attempts + 1, groupSize: rows.length },
        });
      }
    } catch (err) {
      for (const row of rows) {
        const delay = Math.min(3600, 60 * 2 ** Math.min(row.attempts, 6));
        await db.query('UPDATE bot_ops_alerts SET attempts = attempts + 1, next_attempt_at = DATE_ADD(NOW(), INTERVAL ? SECOND) WHERE id = ?', [delay, row.id]);
        log.warn({ botId: row.bot_id, message: err.message }, '봇 상태 알림 재시도 대기');
      }
    } finally {
      for (const row of rows) sending.delete(row.bot_id);
    }
  }

  async function flushBatch() {
    try {
      // Also hold recent connection alerts queued just before a reboot.
      const [rows] = await db.query(`SELECT * FROM bot_ops_alerts WHERE next_attempt_at <= NOW()
        AND (? OR created_at <= NOW() - INTERVAL 10 MINUTE
          OR COALESCE(JSON_VALUE(payload, '$.data.kind'), '') NOT IN ('bot_recovering', 'bot_recovered'))
        ORDER BY next_attempt_at LIMIT 100`, [Date.now() >= startupUntil]);
      const groups = new Map();
      for (const row of rows) {
        try {
          const payload = typeof row.payload === 'string' ? JSON.parse(row.payload) : row.payload;
          const kind = payload.data?.kind;
          const key = recoveryKinds.has(kind) ? kind : row.id;
          if (!groups.has(key)) groups.set(key, []);
          groups.get(key).push({ ...row, payload });
        } catch (err) {
          log.error({ botId: row.bot_id, message: err.message }, '봇 알림 데이터 파싱 실패');
        }
      }
      for (const group of groups.values()) {
        // Another alert can replace a queued row while an earlier group is in flight.
        const [current] = await db.query('SELECT id FROM bot_ops_alerts WHERE id IN (?)', [group.map(row => row.id)]);
        const ids = new Set(current.map(row => row.id));
        const pending = group.filter(row => ids.has(row.id));
        if (pending.length) await deliver(pending);
      }
    } catch (err) { log.error({ message: err.message }, '봇 상태 알림 대기열 처리 실패'); }
  }

  function flush() {
    if (!flushing) flushing = flushBatch().finally(() => { flushing = null; });
    return flushing;
  }

  async function enqueue(payload) {
    const { botId, kind } = payload.data;
    if (kind === 'bot_recovered' && !sending.has(botId)) {
      // A short outage that never reached a device needs no recovery push.
      const [result] = await db.query(`DELETE FROM bot_ops_alerts WHERE bot_id = ?
        AND attempts = 0 AND JSON_VALUE(payload, '$.data.kind') = 'bot_recovering'`, [botId]);
      if (result.affectedRows) return { queued: false, resolved: true };
    }
    await db.query(`INSERT INTO bot_ops_alerts (id, bot_id, payload) VALUES (?, ?, ?)
      ON DUPLICATE KEY UPDATE id = VALUES(id), payload = VALUES(payload), attempts = 0, next_attempt_at = NOW(), created_at = NOW()`,
    [randomUUID(), botId, JSON.stringify(payload)]);
    if (!recoveryKinds.has(kind) || Date.now() >= startupUntil) void flush();
    return { queued: true };
  }
  const cancel = botId => db.query('DELETE FROM bot_ops_alerts WHERE bot_id = ?', [botId]);
  return { enqueue, flush, cancel };
}
