/**
 * 봇 테이블 컴포넌트 — 에디토리얼 리뉴얼 (design-drafts/ADM_bots 시안)
 */
import { memo, useId } from 'react';
import { Pause, Play, RefreshCw, Pencil, Trash2 } from 'lucide-react';
import { motion } from 'framer-motion';
import { Tooltip } from '@/components/common';
import { WEEKDAYS } from '@/constants';

// Match the schedule list's always-visible 36px actions.
function BotActionButton({ label, danger = false, active = false, children, ...props }) {
  const tooltipId = useId();
  return (
    <span className="group relative inline-flex shrink-0">
      <button
        type="button"
        aria-label={label}
        aria-describedby={tooltipId}
        {...props}
        className={`flex h-9 w-9 items-center justify-center border border-hairline bg-white text-esub transition-colors hover:border-faint hover:bg-canvas hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-40 ${
          danger ? '!text-[#95655f] hover:!border-[#E3C2BC] hover:!bg-[#FFF1EF] hover:!text-[#B23930]' : active ? '!text-green-deep' : ''
        }`}
      >
        {children}
      </button>
      <span
        id={tooltipId}
        role="tooltip"
        className="pointer-events-none invisible absolute bottom-full left-1/2 z-20 mb-2 -translate-x-1/2 whitespace-nowrap bg-ink px-2.5 py-1.5 text-[13px] font-semibold text-white opacity-0 transition-opacity group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100 motion-reduce:transition-none"
      >
        {label}
      </span>
    </span>
  );
}

// 특정 요일 집중 폴링(weekly) 봇의 툴팁 문구
function weeklyTooltip(w) {
  const day = WEEKDAYS[w.dayOfWeek] ?? '?';
  return `매주 ${day}요일 ${w.startTime}부터 · 최대 ${w.durationMinutes || 10}분`;
}

// weekly면 폴링 간격(초)만 보여주고 요일/시각은 툴팁으로, 아니면 분 간격
function renderInterval(bot, formatInterval) {
  if (bot.type === 'schedule') return bot.interval_weeks === 2 ? '격주' : '매주';
  const w = bot.weekly_schedule_config;
  if (w && w.dayOfWeek !== undefined && w.startTime) {
    return (
      <Tooltip text={weeklyTooltip(w)}>
        <span className="border-b border-dotted border-faint">{`${w.intervalSeconds || 30}초`}</span>
      </Tooltip>
    );
  }
  return formatInterval(bot.check_interval);
}

// X 아이콘 컴포넌트
export const XIcon = ({ size = 20, fill = 'currentColor' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill={fill}>
    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
  </svg>
);

// Meilisearch 아이콘 컴포넌트
export const MeilisearchIcon = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 108.4 512 295.2">
    <defs>
      <linearGradient id="meili-a" x1="488.157" x2="-21.055" y1="469.917" y2="179.001" gradientTransform="matrix(1 0 0 -1 0 514)" gradientUnits="userSpaceOnUse">
        <stop offset="0" stopColor="#ff5caa" />
        <stop offset="1" stopColor="#ff4e62" />
      </linearGradient>
      <linearGradient id="meili-b" x1="522.305" x2="13.094" y1="410.144" y2="119.228" gradientTransform="matrix(1 0 0 -1 0 514)" gradientUnits="userSpaceOnUse">
        <stop offset="0" stopColor="#ff5caa" />
        <stop offset="1" stopColor="#ff4e62" />
      </linearGradient>
      <linearGradient id="meili-c" x1="556.456" x2="47.244" y1="350.368" y2="59.452" gradientTransform="matrix(1 0 0 -1 0 514)" gradientUnits="userSpaceOnUse">
        <stop offset="0" stopColor="#ff5caa" />
        <stop offset="1" stopColor="#ff4e62" />
      </linearGradient>
    </defs>
    <path d="m0 403.6 94.6-239.3c13.3-33.7 46.2-55.9 82.8-55.9h57l-94.6 239.3c-13.3 33.7-46.2 55.9-82.8 55.9z" fill="url(#meili-a)" />
    <path d="m138.8 403.6 94.6-239.3c13.3-33.7 46.2-55.9 82.8-55.9h57l-94.6 239.3c-13.3 33.7-46.2 55.9-82.8 55.9z" fill="url(#meili-b)" />
    <path d="m277.6 403.6 94.6-239.3c13.3-33.7 46.2-55.9 82.8-55.9h57l-94.6 239.3c-13.3 33.7-46.2 55.9-82.8 55.9z" fill="url(#meili-c)" />
  </svg>
);

// 상태 배지 스타일
const STATUS_PILL = {
  running: 'bg-green-soft text-green-deep',
  recovering: 'bg-[#FBF6E4] text-[#8A6D1B]',
  stopped: 'bg-canvas text-esub',
  error: 'bg-[#F9E9E7] text-[#C0392B]',
};

/**
 * 테이블 행 봇
 */
export const BotTableRow = memo(function BotTableRow({
  bot,
  index,
  isInitialLoad,
  syncing,
  busy = false,
  statusInfo,
  onSync,
  onToggle,
  onEdit,
  onDelete,
  onAnimationComplete,
  formatTime,
  formatInterval,
}) {
  const canManage = bot.type === 'youtube' || bot.type === 'x' || bot.type === 'festival' || bot.type === 'schedule';
  const isRunning = ['running', 'recovering'].includes(bot.status);
  const isSyncing = syncing === bot.id;
  const ToggleIcon = isRunning ? Pause : Play;

  return (
    <motion.tr
      initial={isInitialLoad ? { opacity: 0 } : false}
      animate={{ opacity: 1 }}
      transition={isInitialLoad ? { delay: index * 0.05, duration: 0.2 } : { duration: 0.15 }}
      onAnimationComplete={onAnimationComplete}
      className="border-b border-hairline transition-colors hover:bg-canvas"
    >
      <td className="px-2 py-[15px]">
        <span className="block truncate text-[15.5px] font-extrabold text-ink">{bot.name}</span>
        {bot.type === 'schedule' && <span className="mt-1 block text-[13px] text-mute">
          {bot.next_date ? `다음 일정 ${bot.next_date}` : '반복 종료'}
        </span>}
      </td>
      <td className="px-2 py-[15px]">
        <span
          className={`inline-flex items-center gap-1.5 whitespace-nowrap px-2 py-1.5 text-[13px] font-extrabold tracking-k1 ${
            STATUS_PILL[bot.status] || STATUS_PILL.stopped
          }`}
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              bot.status === 'running'
                ? 'animate-pulse bg-green-deep'
                : bot.status === 'error'
                  ? 'bg-[#C0392B]'
                  : 'bg-mute'
            }`}
          />
          {statusInfo.text}
        </span>
      </td>
      <td className="px-2 py-[15px] text-[15px] font-bold text-ink" style={{ fontVariantNumeric: 'tabular-nums' }}>
        {bot.schedules_added || 0}
      </td>
      <td className="px-2 py-[15px] text-[15px]" style={{ fontVariantNumeric: 'tabular-nums' }}>
        <span className={bot.last_added_count > 0 ? 'font-extrabold text-primary' : 'text-faint'}>
          +{bot.last_added_count || 0}
        </span>
      </td>
      <td className="px-2 py-[15px] text-[14.5px] font-semibold text-esub">
        {renderInterval(bot, formatInterval)}
      </td>
      <td className="px-2 py-[15px] text-[14px] text-mute" style={{ fontVariantNumeric: 'tabular-nums' }}>
        {bot.last_check_at ? formatTime(bot.last_check_at) : '-'}
        {bot.status === 'recovering' && <span className="mt-1 block text-[13px] text-[#8A6D1B]">자동 재시도 · {formatTime(bot.next_retry_at)}</span>}
      </td>
      <td className="px-2 py-[15px]">
        <div className="flex items-center justify-end gap-1.5" role="group" aria-label={`${bot.name} 액션`}>
          <BotActionButton
            label={isRunning ? '정지' : '시작'}
            active={!isRunning}
            disabled={busy || isSyncing}
            onClick={() => onToggle(bot.id, bot.status, bot.name)}
          >
            <ToggleIcon size={16} strokeWidth={1.7} aria-hidden="true" />
          </BotActionButton>
          <BotActionButton
            label={isSyncing ? '동기화 중' : '동기화'}
            disabled={busy || isSyncing}
            aria-busy={isSyncing}
            onClick={() => onSync(bot.id)}
          >
            <RefreshCw size={16} strokeWidth={1.7} aria-hidden="true" className={isSyncing ? 'animate-spin motion-reduce:animate-none' : ''} />
          </BotActionButton>
          {canManage && onEdit && (
            <BotActionButton label="수정" disabled={busy || isSyncing} onClick={() => onEdit(bot)}>
              <Pencil size={16} strokeWidth={1.7} aria-hidden="true" />
            </BotActionButton>
          )}
          {canManage && onDelete && (
            <BotActionButton label="삭제" danger disabled={busy || isSyncing} onClick={() => onDelete(bot)}>
              <Trash2 size={16} strokeWidth={1.7} aria-hidden="true" />
            </BotActionButton>
          )}
        </div>
      </td>
    </motion.tr>
  );
});

/**
 * 테이블 래퍼
 */
export const BotTable = ({ children }) => (
  <table className="w-full table-fixed border-collapse">
    <thead>
      <tr className="border-b border-hairline text-left">
        <th className="w-[26%] px-2 py-3 text-[12.5px] font-extrabold tracking-k2 text-mute">이름</th>
        <th className="w-[11%] px-2 py-3 text-[12.5px] font-extrabold tracking-k2 text-mute">상태</th>
        <th className="w-[8%] px-2 py-3 text-[12.5px] font-extrabold tracking-k2 text-mute">총 추가</th>
        <th className="w-[8%] px-2 py-3 text-[12.5px] font-extrabold tracking-k2 text-mute">최근</th>
        <th className="w-[9%] px-2 py-3 text-[12.5px] font-extrabold tracking-k2 text-mute">간격</th>
        <th className="w-[18%] px-2 py-3 text-[12.5px] font-extrabold tracking-k2 text-mute">마지막 업데이트</th>
        <th className="w-[20%] px-2 py-3 text-right text-[12.5px] font-extrabold tracking-k2 text-mute">액션</th>
      </tr>
    </thead>
    <tbody>{children}</tbody>
  </table>
);
