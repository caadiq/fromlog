import { forwardRef, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { motion, AnimatePresence, useIsPresent, useReducedMotion } from 'framer-motion';
import { MIN_YEAR, WEEKDAYS } from '@/constants';
import { getCategoryInfo } from '@/utils';
import { EASE } from '@/components/editorial';

const GREEN = 'rgb(var(--c-primary))';

// Outgoing content must not accept stale date selections during its collapse.
const CalendarView = forwardRef(function CalendarView(props, ref) {
  const present = useIsPresent();
  return <motion.div {...props} ref={ref}
    aria-hidden={!present || undefined} inert={present ? undefined : ''} />;
});

/** Restore the original web panel flow from 07290508, with a separate scroll viewport. */
export function CalendarTransition({ viewKey, children }) {
  const reduced = useReducedMotion();
  const open = viewKey !== 'strip';
  const [transition, setTransition] = useState({ viewKey, sequence: 0 });
  if (transition.viewKey !== viewKey) {
    setTransition({ viewKey, sequence: transition.sequence + 1 });
  }

  return (
    <div data-calendar-viewport>
      <AnimatePresence initial={false}>
        {open && (
          <CalendarView
            // Each replacement enters after the outgoing panels. Reusing a key
            // would revive an earlier panel and reverse the in-flight movement.
            key={`${viewKey}-${transition.sequence}`}
            data-calendar-shell={viewKey}
            data-calendar-instance={transition.sequence}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: reduced ? 0 : 0.3, ease: EASE }}
            className="overflow-hidden"
          >
            <div data-calendar-view={viewKey}
              className="overflow-x-hidden overflow-y-auto overscroll-contain bg-paper"
              style={{ maxHeight: 'calc(100dvh - 140px)' }}>
              {children}
            </div>
          </CalendarView>
        )}
      </AnimatePresence>
      {!open && <div data-calendar-view="strip">{children}</div>}
    </div>
  );
}

/** 인라인 월 달력 (S_final_picker_mobile 시안) */
export function CalendarPanel({ viewDate, selectedDate, schedules, onSelectDate, onToday, animateMonth = false }) {
  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();
  const reduced = useReducedMotion();
  const index = year * 12 + month;
  const [movement, setMovement] = useState({ index, direction: 1 });
  if (movement.index !== index) setMovement({ index, direction: index > movement.index ? 1 : -1 });
  const variants = {
    enter: direction => ({ opacity: reduced ? 1 : 0, x: reduced ? 0 : direction * 20 }),
    center: { opacity: 1, x: 0 },
    exit: direction => ({ opacity: reduced ? 1 : 0, x: reduced ? 0 : direction * -20 }),
  };

  const cells = useMemo(() => {
    const first = new Date(year, month, 1);
    const startDow = first.getDay();
    const lastDay = new Date(year, month + 1, 0).getDate();
    const out = [];
    for (let i = 0; i < startDow; i++) {
      out.push({ date: new Date(year, month, i - startDow + 1), out: true });
    }
    for (let d = 1; d <= lastDay; d++) {
      out.push({ date: new Date(year, month, d), out: false });
    }
    while (out.length % 7 !== 0) {
      const last = out[out.length - 1].date;
      out.push({ date: new Date(last.getFullYear(), last.getMonth(), last.getDate() + 1), out: true });
    }
    return out;
  }, [year, month]);

  const today = new Date();
  const isSameDay = (a, b) =>
    a.getDate() === b.getDate() && a.getMonth() === b.getMonth() && a.getFullYear() === b.getFullYear();

  const dotsFor = (date) => {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    const dateStr = `${y}-${m}-${d}`;
    return schedules.filter((s) => s.date?.split('T')[0] === dateStr).slice(0, 3);
  };

  return (
    <div className="relative overflow-hidden bg-white px-5 pb-5 pt-4">
      <AnimatePresence mode="popLayout" initial={false} custom={movement.direction}>
      <CalendarView key={animateMonth ? index : 'calendar'} data-calendar-month={`${year}-${month + 1}`}
        custom={movement.direction} variants={variants} initial="enter" animate="center" exit="exit"
        transition={{ duration: reduced ? 0 : 0.22, ease: EASE }}>
      <div className="mb-1 grid grid-cols-7">
        {WEEKDAYS.map((d, i) => (
          <span
            key={d}
            className={`py-[7px] text-center text-[13px] font-extrabold tracking-[0.5px] ${
              i === 0 ? 'text-cal-sun' : i === 6 ? 'text-cal-sat' : 'text-mute'
            }`}
          >
            {d}
          </span>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-y-1">
        {cells.map(({ date, out }) => {
          const dow = date.getDay();
          const sel = !out && selectedDate && isSameDay(date, selectedDate);
          const isToday = !out && isSameDay(date, today);
          const dots = out ? [] : dotsFor(date);
          return (
            <button
              key={date.toISOString()}
              type="button"
              disabled={out}
              aria-label={`${date.getMonth() + 1}월 ${date.getDate()}일`} aria-pressed={Boolean(sel)}
              onClick={() => onSelectDate(date)}
              className={`relative flex aspect-square flex-col items-center justify-center gap-[3px] text-[14.5px] ${
                out
                  ? 'font-medium text-faint-light'
                  : sel
                    ? 'bg-ink font-bold text-white'
                    : dow === 0
                      ? 'font-bold text-cal-sun'
                      : dow === 6
                        ? 'font-bold text-cal-sat'
                        : 'font-bold text-ebody'
              }`}
              style={isToday && !sel ? { boxShadow: `inset 0 0 0 1.5px ${GREEN}` } : undefined}
            >
              {date.getDate()}
              <span className="flex h-[5px] gap-[3px]">
                {dots.map((s, i) => (
                  <i
                    key={i}
                    className="block h-[5px] w-[5px] rounded-full"
                    style={{
                      backgroundColor: getCategoryInfo(s).color,
                      boxShadow: sel ? '0 0 0 1.5px rgba(255,255,255,0.9)' : 'none',
                    }}
                  />
                ))}
              </span>
            </button>
          );
        })}
      </div>
      </CalendarView>
      </AnimatePresence>
      <div className="flex justify-center pb-0.5 pt-3.5">
        <button
          type="button"
          onClick={onToday}
          className="border px-[22px] py-2 text-[13px] font-extrabold tracking-k2"
          style={{ borderColor: GREEN, color: GREEN }}
        >
          오늘
        </button>
      </div>
    </div>
  );
}

/** 인라인 년월 픽커 (S_final_picker_ym_mobile 시안) */
export function YearMonthPanel({ year, month, onSelectYear, onSelectMonth }) {
  const now = new Date();
  const [rangeStart, setRangeStart] = useState(MIN_YEAR + Math.floor((year - MIN_YEAR) / 4) * 4);
  const years = Array.from({ length: 4 }, (_, i) => rangeStart + i);

  const cell = (selected, isNow) =>
    `border py-[13px] text-center text-[15px] font-bold transition-colors ${
      selected
        ? 'border-ink bg-ink text-white'
        : isNow
          ? 'border-primary text-primary'
          : 'border-hairline text-ebody'
    }`;

  return (
    <div className="border-b border-hairline bg-white px-[22px] pb-[26px] pt-[22px]">
      <div className="mb-[14px] flex items-center justify-between">
        <button
          type="button"
          aria-label="이전 연도 범위"
          onClick={() => setRangeStart((v) => Math.max(MIN_YEAR, v - 4))}
          disabled={rangeStart <= MIN_YEAR}
          className={`-m-1 p-1 ${rangeStart <= MIN_YEAR ? 'text-faint' : 'text-esub'}`}
        >
          <ChevronLeft size={18} strokeWidth={2.5} />
        </button>
        <b className="text-[15px] font-black tracking-k1" style={{ fontVariantNumeric: 'tabular-nums' }}>
          {years[0]} — {years[3]}
        </b>
        <button
          type="button"
          aria-label="다음 연도 범위"
          onClick={() => setRangeStart((v) => v + 4)}
          className="-m-1 p-1 text-esub"
        >
          <ChevronRight size={18} strokeWidth={2.5} />
        </button>
      </div>
      <div className="mb-2.5 text-[12px] font-extrabold tracking-k25 text-mute">YEAR</div>
      <div className="grid grid-cols-4 gap-2">
        {years.map((y) => (
          <button key={y} type="button" onClick={() => onSelectYear(y)} className={cell(y === year, y === now.getFullYear())}>
            {y}
          </button>
        ))}
      </div>
      <div className="mb-2.5 mt-3.5 text-[12px] font-extrabold tracking-k25 text-mute">MONTH</div>
      <div className="grid grid-cols-4 gap-2">
        {Array.from({ length: 12 }, (_, i) => (
          <button
            key={i}
            type="button"
            onClick={() => onSelectMonth(i)}
            className={cell(i === month, year === now.getFullYear() && i === now.getMonth())}
          >
            {i + 1}
          </button>
        ))}
      </div>
    </div>
  );
}

