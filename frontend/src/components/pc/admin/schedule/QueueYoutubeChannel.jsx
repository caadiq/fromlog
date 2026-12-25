/**
 * 큐 등록용 유튜브 채널 선택 (PC·모바일 공용, 선택 항목)
 * 기존 채널은 이름으로 고르고, 처음 나오는 채널은 @핸들로 찾는다.
 */
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { X } from 'lucide-react';
import { getQueueChannels } from '@/api/admin/pending';
import { lookupChannel } from '@/api/admin/bots';

const MAX_SUGGESTIONS = 8;

/** '@핸들' 또는 채널 주소에서 핸들만 뽑는다. 핸들이 아니면 빈 문자열 */
function parseHandle(text) {
  const raw = /^(?:https?:\/\/)?(?:(?:www|m)\.)?(?:youtube\.com\/)?@([^/?#\s]+)/i.exec(text.trim())?.[1];
  if (!raw) return '';
  try { return decodeURIComponent(raw); } catch { return raw; }
}

export default function QueueYoutubeChannel({ value, onChange, labelClassName = 'block text-sm font-bold text-ink' }) {
  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState('');
  const { data, isError } = useQuery({ queryKey: ['queue-youtube-channels'], queryFn: getQueueChannels, staleTime: 5 * 60 * 1000 });

  const handle = parseHandle(query);
  const keyword = query.trim().toLowerCase();
  const suggestions = handle ? [] : (data?.channels || []).filter(channel => channel.name.toLowerCase().includes(keyword)).slice(0, MAX_SUGGESTIONS);

  const select = channel => { onChange(channel); setQuery(''); setError(''); };
  const search = async () => {
    if (!handle || searching) return;
    setSearching(true); setError('');
    try {
      const channel = await lookupChannel(handle);
      select({ id: channel.channelId, name: channel.title });
    } catch (err) {
      setError(err.message || '채널을 찾지 못했습니다.');
    } finally { setSearching(false); }
  };

  return (
    <div>
      <label htmlFor="queue-youtube-channel" className={labelClassName}>유튜브 채널 (선택)</label>
      {value ? (
        <div className="mt-2 flex items-center gap-3 border border-ink bg-white pl-4">
          <span className="min-w-0 flex-1 break-words py-2 text-sm font-bold text-ink">{value.name}</span>
          <button type="button" aria-label="채널 선택 해제" onClick={() => onChange(null)} className="flex h-11 w-11 shrink-0 items-center justify-center text-mute transition-colors hover:text-ink"><X size={16} /></button>
        </div>
      ) : (
        <>
          <div className="mt-2 flex gap-2">
            <input
              id="queue-youtube-channel"
              type="text"
              value={query}
              disabled={searching}
              onChange={event => { setQuery(event.target.value); setError(''); }}
              onKeyDown={event => { if (event.key === 'Enter' && !event.nativeEvent.isComposing) { event.preventDefault(); search(); } }}
              placeholder="채널 이름 또는 @핸들"
              className="min-w-0 flex-1 border border-hairline bg-white px-3 py-3 text-base outline-none focus:border-ink"
            />
            {handle && <button type="button" disabled={searching} onClick={search} className="min-h-11 shrink-0 bg-ink px-4 text-sm font-bold text-white disabled:opacity-40">{searching ? '찾는 중...' : '찾기'}</button>}
          </div>
          {suggestions.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {suggestions.map(channel => <button key={channel.id} type="button" onClick={() => select(channel)} className="min-h-11 max-w-full break-words border border-hairline bg-white px-3 text-[13px] font-bold text-esub transition-colors hover:border-ink">{channel.name}</button>)}
            </div>
          )}
          {isError && <p role="alert" className="mt-2 text-sm text-[#A93226]">채널 목록을 불러오지 못했습니다. @핸들로 찾아주세요.</p>}
          {data && keyword && !handle && suggestions.length === 0 && <p className="mt-2 text-sm text-mute">목록에 없는 채널입니다. @핸들이나 채널 주소를 입력해주세요.</p>}
          {error && <p role="alert" className="mt-2 text-sm text-[#A93226]">{error}</p>}
        </>
      )}
      <p className="mt-2 text-sm leading-relaxed text-mute">선택하면 이 채널에 올라온 영상만 일정에 연결됩니다.</p>
    </div>
  );
}
