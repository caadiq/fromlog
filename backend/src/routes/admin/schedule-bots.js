import { badRequest, notFound } from '../../utils/error.js';
import { todayKST } from '../../utils/date.js';
import { logActivity } from '../../utils/log.js';
import { hash, normalizeTitle } from '../../services/festival/items.js';

const date = { type: 'string', pattern: '^20[0-9]{2}-[0-9]{2}-[0-9]{2}$' };
const body = {
  type: 'object',
  additionalProperties: false,
  required: ['title', 'category', 'interval_weeks', 'next_date'],
  properties: {
    title: { type: 'string', minLength: 1, maxLength: 200 },
    category: { type: 'string', enum: ['variety', 'etc'] },
    broadcaster: { type: ['string', 'null'], maxLength: 200 },
    description: { type: ['string', 'null'], maxLength: 2000 },
    interval_weeks: { type: 'integer', enum: [1, 2] },
    next_date: date,
    start_time: { anyOf: [{ type: 'null' }, { type: 'string', pattern: '^(?:[01][0-9]|2[0-3]):[0-5][0-9]$' }] },
    end_date: { anyOf: [date, { type: 'null' }] },
    next_episode: { type: ['integer', 'null'], minimum: 1, maximum: 999999 },
    expected_next_date: date,
  },
};
const params = { type: 'object', required: ['id'], properties: { id: { type: 'integer', minimum: 1 } } };
const validDate = value => {
  const d = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(+d) && d.toISOString().slice(0, 10) === value;
};

export default async function scheduleBotsRoutes(app) {
  const { db, scheduler } = app;
  const preHandler = [app.authenticate];
  const tags = ['admin/schedule-bots'];
  const security = [{ bearerAuth: [] }];
  app.setErrorHandler((error, request, reply) => {
    if (error.code === 'ER_NO_SUCH_TABLE' && error.message.includes('bot_schedule')) {
      return reply.code(503).send({ error: '반복 일정 기능이 아직 서버에 준비되지 않았습니다.' });
    }
    if (error.code === 'ER_DUP_ENTRY') return reply.code(409).send({ error: '같은 이름과 분류의 반복 일정 봇이 있습니다.' });
    return reply.send(error);
  });
  async function read(id) {
    const [[row]] = await db.query(`SELECT id, title, category, broadcaster, description, interval_weeks,
      DATE_FORMAT(next_date, '%Y-%m-%d') AS next_date, DATE_FORMAT(end_date, '%Y-%m-%d') AS end_date,
      LEFT(start_time, 5) AS start_time, next_episode, enabled FROM bot_schedule WHERE id = ?`, [id]);
    return row;
  }
  app.get('/:id', { preHandler, schema: { params, tags, security } }, async (request, reply) => {
    return await read(request.params.id) || notFound(reply, '반복 일정 봇을 찾을 수 없습니다.');
  });

  async function save(request, reply) {
    const id = request.params?.id;
    const data = request.body;
    const title = data.title.trim();
    const broadcaster = data.category === 'variety' ? data.broadcaster?.trim() : null;
    if (!title) return badRequest(reply, '일정 제목을 입력해주세요.');
    if (data.category === 'variety' && !broadcaster) return badRequest(reply, '방송사 또는 플랫폼을 입력해주세요.');
    const before = id ? await read(id) : null;
    if (id && !before) return notFound(reply, '반복 일정 봇을 찾을 수 없습니다.');
    if (!validDate(data.next_date) || (data.next_date < todayKST() && data.next_date !== before?.next_date)) {
      return badRequest(reply, '다음 날짜는 오늘 이후로 선택해주세요.');
    }
    if (data.end_date && (!validDate(data.end_date) || (data.end_date < data.next_date && data.end_date !== before?.end_date))) {
      return badRequest(reply, '종료일은 다음 일정과 같거나 이후여야 합니다.');
    }
    const fields = `series_key = ?, title = ?, category = ?, broadcaster = ?, description = ?,
      interval_weeks = ?, next_date = ?, start_time = ?, end_date = ?, next_episode = ?`;
    const values = [hash(`${data.category}|${normalizeTitle(title)}`), title, data.category, broadcaster,
      data.description?.trim() || null, data.interval_weeks, data.next_date, data.start_time || null,
      data.end_date || null, data.next_episode ?? null];
    if (before && data.expected_next_date !== before.next_date) {
      return reply.code(409).send({ error: '다음 일정이 바뀌었습니다. 설정을 다시 열어 확인해주세요.' });
    }
    const [result] = before
      ? await db.query(`UPDATE bot_schedule SET ${fields} WHERE id = ? AND next_date = ?`, [...values, id, before.next_date])
      : await db.query(`INSERT INTO bot_schedule SET ${fields}`, values);
    if (before && !result.affectedRows) return reply.code(409).send({ error: '다음 일정이 바뀌었습니다. 설정을 다시 열어 확인해주세요.' });
    const botId = id ?? result.insertId;
    const saved = await read(botId);
    scheduler.invalidateCache();
    await logActivity(db, { actor: 'admin', action: before ? 'update' : 'create', category: 'bot',
      targetType: 'schedule_bot', targetId: botId, summary: `반복 일정 봇 ${before ? '수정' : '추가'}: ${title}`,
      details: { before, saved } });
    if (!before) await scheduler.startBot(`schedule-${botId}`, { runImmediately: false });
    return reply.code(before ? 200 : 201).send(saved);
  }
  app.post('/', { preHandler, schema: { body, tags, security } }, save);
  app.put('/:id', { preHandler, schema: { body, params, tags, security } }, save);
  app.delete('/:id', { preHandler, schema: { params, tags, security } }, async (request, reply) => {
    const { id } = request.params;
    const before = await read(id);
    if (!before) return notFound(reply, '반복 일정 봇을 찾을 수 없습니다.');
    await scheduler.stopBot(`schedule-${id}`);
    await db.query('DELETE FROM bot_schedule WHERE id = ?', [id]);
    scheduler.invalidateCache();
    await logActivity(db, { actor: 'admin', action: 'delete', category: 'bot', targetType: 'schedule_bot', targetId: id,
      summary: `반복 일정 봇 삭제: ${before.title}`, details: { before } });
    return { success: true };
  });
}
