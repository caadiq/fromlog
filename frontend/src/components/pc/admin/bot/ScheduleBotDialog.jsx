import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarDays, X } from 'lucide-react';
import { getScheduleBot, saveScheduleBot } from '@/api/admin/bots';
import { useDialogBackClose } from '@/hooks/common';
import DatePicker from '../common/DatePicker';
import TimePicker from '../common/TimePicker';
import Dropdown from '../common/PortalDropdown';
import useMobileBotDialog from './useMobileBotDialog';

const defaults = {
  title: '', category: 'variety', broadcaster: '', description: '', interval_weeks: 1,
  next_date: '', start_time: null, end_date: null, next_episode: '',
};
const categories = [{ value: 'variety', label: '예능' }, { value: 'etc', label: '기타' }];
const cycles = [{ value: 1, label: '매주' }, { value: 2, label: '격주' }];
const inputStyle = 'w-full border border-hairline bg-white px-3 py-2.5 text-sm font-semibold text-ink focus:border-ink';
const labelStyle = 'mb-1.5 block text-[13px] font-bold text-esub';

export default function ScheduleBotDialog({ isOpen, onClose, botId, onSuccess, mobile = false }) {
  const formId = useId();
  const client = useQueryClient();
  const reduced = useReducedMotion();
  const [form, setForm] = useState(null);
  const [busy, setBusy] = useState(false);
  const submitting = useRef(false);
  const [error, setError] = useState('');
  const close = () => { if (submitting.current) return false; onClose(); };
  useDialogBackClose(isOpen, close);
  const ref = useMobileBotDialog(isOpen, mobile, close);
  const { data, isError, refetch } = useQuery({
    queryKey: ['admin', 'schedule-bot', botId], queryFn: () => getScheduleBot(botId),
    enabled: isOpen && Boolean(botId), refetchOnWindowFocus: false,
  });
  useEffect(() => {
    if (!isOpen) { setForm(null); setError(''); return; }
    if (botId && !data) return;
    const values = botId ? {
      ...defaults, ...Object.fromEntries(Object.keys(defaults).map(key => [key, data[key]])),
      broadcaster: data.broadcaster ?? '', description: data.description ?? '',
      next_episode: data.next_episode ?? '', expected_next_date: data.next_date,
    } : defaults;
    setForm(values);
  }, [isOpen, botId, data]);
  const heading = botId ? '반복 일정 수정' : '반복 일정 추가';
  const set = (key, value) => setForm(previous => ({ ...previous, [key]: value }));
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul' }).format(new Date());
  async function submit(event) {
    event.preventDefault();
    if (!form || submitting.current) return;
    if (!form.next_date) { setError('첫 일정 날짜를 선택해주세요.'); return; }
    submitting.current = true;
    setBusy(true);
    setError('');
    try {
      await saveScheduleBot(botId, {
        ...form, title: form.title.trim(), next_episode: form.next_episode === '' ? null : Number(form.next_episode),
      });
      client.invalidateQueries({ queryKey: ['admin', 'bots'] });
      client.invalidateQueries({ queryKey: ['admin', 'schedule-bot', botId] });
      onSuccess?.();
      onClose();
    } catch (err) {
      setError(err.message || '반복 일정을 저장하지 못했습니다.');
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }
  return createPortal(<AnimatePresence>{isOpen && (
    <motion.div
      className={`fixed inset-0 z-50 flex items-center justify-center ${mobile ? 'bg-white' : 'bg-black/50'}`}
      initial={mobile ? { y: reduced ? 0 : '100%' } : { opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      exit={mobile ? { y: reduced ? 0 : '100%' } : { opacity: 0 }}
      transition={{ duration: reduced ? 0 : 0.24 }}
    >
      <div ref={ref} role="dialog" aria-modal="true" aria-label={heading} tabIndex={-1}
        className={`mx-4 flex max-h-[90dvh] w-full max-w-lg flex-col overflow-hidden border border-ink bg-white ${mobile ? 'mobile-bot-editor' : ''}`}>
        <div className="flex shrink-0 items-center justify-between border-b border-hairline px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center bg-green-soft text-green-deep"><CalendarDays size={19} /></div>
            <h2 className="text-[17.5px] font-extrabold">{heading}</h2>
          </div>
          <button type="button" aria-label="반복 일정 닫기" disabled={busy} onClick={close} className="p-1.5 text-mute"><X size={20} /></button>
        </div>
        {isError ? (
          <div role="alert" className="p-6 text-sm">반복 일정 설정을 불러오지 못했습니다.
            <button type="button" onClick={() => refetch()} className="mt-3 block border border-hairline px-4 py-2">다시 시도</button>
          </div>
        ) : form ? (
          <form id={formId} onSubmit={submit} className={`min-h-0 flex-1 overflow-y-auto p-6 ${mobile ? '[&_[data-picker-panel]]:!relative [&_[data-picker-panel]]:!inset-auto [&_[data-picker-panel]]:!mb-0 [&_[data-picker-panel]]:!w-full' : ''}`}>
            <fieldset disabled={busy} className="min-w-0 space-y-4">
              <div><span className={labelStyle}>분류</span><Dropdown options={categories} value={form.category} onChange={value => set('category', value)} disabled={busy} /></div>
              <label className="block"><span className={labelStyle}>일정 제목</span><input className={inputStyle} required maxLength={200} value={form.title} onChange={e => set('title', e.target.value)} placeholder="계약결혼" /></label>
              {form.category === 'variety' && <label className="block"><span className={labelStyle}>방송사 / 플랫폼</span><input className={inputStyle} required maxLength={200} value={form.broadcaster} onChange={e => set('broadcaster', e.target.value)} placeholder="MBC every1" /></label>}
              <div className="grid grid-cols-2 gap-3">
                <div><span className={labelStyle}>반복 주기</span><Dropdown options={cycles} value={form.interval_weeks} onChange={value => set('interval_weeks', value)} disabled={busy} /></div>
                <label><span className={labelStyle}>다음 회차 (선택)</span><input type="number" min="1" max="999999" className={inputStyle} value={form.next_episode} onChange={e => set('next_episode', e.target.value)} placeholder="10" /></label>
              </div>
              <div className={mobile ? 'space-y-4' : 'grid grid-cols-2 gap-3'}>
                <div><span className={labelStyle}>{botId ? '다음 일정 날짜' : '첫 일정 날짜'}</span><DatePicker value={form.next_date} onChange={value => set('next_date', value)} min={today} inline={mobile} /></div>
                <div><span className={labelStyle}>시간 (KST)</span><TimePicker value={form.start_time} onChange={value => set('start_time', value || null)} placeholder="시간 미정" inline={mobile} />{form.start_time && <button type="button" className="text-[13px] text-mute" onClick={() => set('start_time', null)}>시간 지우기</button>}</div>
              </div>
              <div><span className={labelStyle}>종료일 (선택)</span><DatePicker value={form.end_date} onChange={value => set('end_date', value)} min={form.next_date || today} inline={mobile} />{form.end_date && <button type="button" className="text-[13px] text-mute" onClick={() => set('end_date', null)}>종료일 지우기</button>}</div>
              <label className="block"><span className={labelStyle}>내용 (선택)</span><textarea className={inputStyle} rows={2} maxLength={2000} value={form.description} onChange={e => set('description', e.target.value)} /></label>
              {form.title.trim() && <p className="break-words text-sm font-bold text-ink">{form.title.trim()}{form.next_episode ? ` ${form.next_episode}회` : ''}</p>}
              <p className="text-[13px] text-esub">각 일정은 시작일 최대 7일 전부터 자동 등록됩니다.</p>
            </fieldset>
          </form>
        ) : <p role="status" className="p-6 text-sm text-mute">설정 확인 중…</p>}
        {error && <p role="alert" className="px-6 py-2 text-sm text-[#A93226]">{error}</p>}
        <div className="flex shrink-0 justify-end gap-2 border-t border-hairline bg-paper px-6 py-4">
          <button type="button" disabled={busy} onClick={close} className="border border-hairline bg-white px-5 py-2.5 text-[13px] font-bold">취소</button>
          <button type="submit" form={formId} disabled={!form || isError || busy} className="bg-ink px-5 py-2.5 text-[13px] font-bold text-white disabled:opacity-50">{busy ? '저장 중…' : botId ? '수정' : '추가'}</button>
        </div>
      </div>
    </motion.div>
  )}</AnimatePresence>, document.body);
}
