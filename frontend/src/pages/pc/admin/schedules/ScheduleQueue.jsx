import BroadcasterPresets from '@/components/pc/admin/schedule/BroadcasterPresets';
import QueueYoutubeChannel from '@/components/pc/admin/schedule/QueueYoutubeChannel';
import QueueVarietyThumbnail from '@/components/pc/admin/schedule/QueueVarietyThumbnail';
import useAdminModal from '@/hooks/common/useAdminModal';
import { useDialogBackClose } from '@/hooks/common';
import ConfirmDialog from '@/components/pc/admin/common/ConfirmDialog';
import AdminQueryState from '@/components/pc/admin/common/AdminQueryState';
/**
 * 관리자 수집 큐(검토 대기) — DC봇이 적재한 신규 일정 후보를 검토·등록·무시.
 */
import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { Inbox, X, MapPin, Image as ImageIcon } from 'lucide-react';

import { Toast } from '@/components/common';
import { AdminLayout, AdminPageHeader, DatePicker, TimePicker, CustomSelect, F } from '@/components/pc/admin';
import PosterPreviews from '@/components/pc/admin/schedule/PosterPreviews';
import InstagramTitleButton from '@/components/pc/admin/schedule/InstagramTitleButton';
import PosterAddButton from '@/components/pc/admin/schedule/PosterAddButton';
import LocationSearchDialog from '@/components/pc/admin/schedule/LocationSearchDialog';
import { useAdminAuth } from '@/hooks/pc/admin';
import { useToast, useDocumentTitle } from '@/hooks/common';
import { EASE } from '@/components/editorial';
import { invalidateSchedules, invalidatePending } from '@/utils';
import { getPending, registerPending, dismissPending } from '@/api/admin/pending';

// 큐에서 바로 등록 가능한 카테고리
// 유튜브는 영상이 아직 없으므로 '예정 일정'으로 들어가고, 영상이 올라오면 봇이 채운다
const REGISTERABLE = ['기타', '행사', '유튜브', '예능'];
const CATEGORY_OPTIONS = ['유튜브', '예능', '콘서트', '행사', '팬사인회', '티켓팅', '기타'].map((c) => ({ value: c, label: c }));

/**
 * 행사 제목에서 학교명을 뽑는다 — "가천대학교 무한전야 : UTOPIA" → "가천대학교".
 *
 * 큐로 들어오는 대학 축제는 제목이 늘 학교명으로 시작한다. 캠퍼스가 따로 있으면
 * 같이 담는다("명지대학교 자연캠퍼스"). 관리자가 화면에서 고칠 수 있으니 어림짐작이면 충분하다.
 * 대학 축제가 아니면 빈 문자열이라 유형 기본값도 이걸로 정한다.
 */
const SCHOOL_RE = /^(\S*(?:전문대학교|전문대학|대학교|대학))(?:\s+(\S*캠퍼스))?/;
function detectSchool(title) {
  const m = SCHOOL_RE.exec(String(title || '').trim());
  if (!m) return '';
  return m[2] ? `${m[1]} ${m[2]}` : m[1];
}

function ScheduleQueue() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user, isAuthenticated } = useAdminAuth();
  const { toast, setToast } = useToast();
  useDocumentTitle('수집 큐');

  const { data, isLoading, error: loadError, refetch: retryLoad } = useQuery({
    queryKey: ['pending-schedules'],
    queryFn: getPending,
    enabled: isAuthenticated,
  });
  const items = data?.items || [];

  const [editing, setEditing] = useState(null); // 등록 다이얼로그 대상
  const [saving, setSaving] = useState(false);
  const busy = useRef(false);
  const panelRef = useRef(null);
  const [dismissing, setDismissing] = useState(null);
  const [dismissBusy, setDismissBusy] = useState(false);
  const [dismissError, setDismissError] = useState('');
  const [venueDialogOpen, setVenueDialogOpen] = useState(false);
  const [posterFiles, setPosterFiles] = useState([]); // [{id, file, preview}]
  const [postUrls, setPostUrls] = useState([]);
  const [urlInput, setUrlInput] = useState('');

  const refresh = () => invalidatePending(queryClient);

  /** 다이얼로그 열기 — 큐 값으로 초기화 */
  const openEditor = (it) => {
    setPosterFiles([]);
    setPostUrls([]);
    setUrlInput('');
    setEditing({
      id: it.id,
      category: it.category,
      title: it.title,
      date: it.date,
      time: it.time,
      // 봇이 뽑은 장소명은 이름만 있으므로 name만 가진 임시 venue로 (등록 시 서버가 지오코딩)
      venue: it.venueName ? { name: it.venueName } : null,
      // 제목이 학교명으로 시작하면 대학 축제로 본다 (화면에서 바꿀 수 있다)
      schoolName: detectSchool(it.title),
      subtype: detectSchool(it.title) ? 'university' : 'general',
      description: it.description,
      members: it.members,
    });
  };

  const closeEditor = () => {
    if (busy.current) return false;
    setEditing(null);
    setPosterFiles([]);
    setPostUrls([]);
    setUrlInput('');
  };

  useDialogBackClose(Boolean(editing), () => venueDialogOpen ? false : closeEditor());
  useAdminModal(Boolean(editing) && !venueDialogOpen, panelRef, closeEditor);

  const addUrl = () => {
    const url = urlInput.trim();
    if (!url) return;
    if (!postUrls.includes(url)) setPostUrls([...postUrls, url]);
    setUrlInput('');
  };
  const removeUrl = (index) => setPostUrls(postUrls.filter((_, i) => i !== index));

  const handleDismiss = async (id) => {
    if (busy.current) return;
    busy.current = true; setDismissBusy(true); setDismissError('');
    try {
      await dismissPending(id);
      refresh();
      setToast({ type: 'success', message: '큐에서 무시했습니다.' });
      setDismissing(null);
    } catch (err) {
      setDismissError(err.message || '실패했습니다.');
    } finally { busy.current = false; setDismissBusy(false); }
  };

  const handleRegister = async () => {
    if (!editing || busy.current || !editing.title.trim()) return;
    busy.current = true;
    setSaving(true);
    try {
      const payload = {
        category: editing.category,
        title: editing.title.trim(),
        date: editing.date,
        time: editing.time || null,
        // 좌표가 있으면(장소 검색으로 고름) 그대로, 이름만이면 서버가 지오코딩
        venue: editing.venue?.lat ? editing.venue : null,
        venueName: editing.venue?.lat ? '' : editing.venue?.name || '',
        description: (editing.description || '').trim(),
        broadcaster: (editing.broadcaster || '').trim(),
        subtype: editing.subtype,
        schoolName: (editing.schoolName || '').trim(),
        channel: editing.category === '유튜브' ? editing.channel || null : null,
        postUrls,
      };
      const formData = new FormData();
      formData.append('payload', JSON.stringify(payload));
      (editing.category === '예능' ? posterFiles.slice(0, 1) : posterFiles).forEach((item) => formData.append('posters', item.file));

      await registerPending(editing.id, formData);
      busy.current = false;
      closeEditor();
      refresh();
      // 큐는 sessionStorage 토스트로 이동하지 않으므로 목록 무효화를 여기서 직접 한다
      invalidateSchedules(queryClient);
      setToast({ type: 'success', message: '일정으로 등록했습니다.' });
    } catch (err) {
      setToast({ type: 'error', message: err.message || '등록에 실패했습니다.' });
    } finally {
      busy.current = false; setSaving(false);
    }
  };

  const isRegisterable = editing && REGISTERABLE.includes(editing.category);
  // 장소·포스터·링크를 쓰는 건 기타·행사뿐.
  // 유튜브는 영상만 있는 예정 일정이고, 예능은 방송사·내용만 받는다 (서버도 그렇게 처리한다)
  const hasDetailFields = isRegisterable && (editing.category === '기타' || editing.category === '행사');

  if (loadError || isLoading) return <AdminLayout><AdminQueryState loading={isLoading} onRetry={retryLoad} /></AdminLayout>;

  return (
    <AdminLayout user={user}>
      <Toast toast={toast} onClose={() => setToast(null)} />
      <div className="mx-auto w-full max-w-[1000px] px-10 pb-[90px] pt-[52px]">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: EASE }}
        >
          <AdminPageHeader
            crumb="ADMIN / SCHEDULE / QUEUE"
            solid="수집 "
            outline="큐"
            right={
              <button
                onClick={() => navigate('/admin/schedule')}
                className="border border-hairline bg-white px-[18px] py-[11px] text-[13px] font-extrabold tracking-k15 text-esub transition-colors hover:border-ink hover:text-ink"
              >
                ← 일정 관리
              </button>
            }
          />
        </motion.div>

        {/* 헤더 다음에 본문이 따라 들어온다 (활동 로그 페이지와 같은 단계) */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: EASE, delay: 0.08 }}
        >
        <p className="mt-6 text-[14px] leading-[1.7] text-mute">
          DC 갤러리 "앞으로 일정"에서 자동 수집한 신규 일정 후보입니다. 검토 후 <b className="text-ink">등록</b>하거나{' '}
          <b className="text-ink">무시</b>하세요. (기타·행사·유튜브·예능은 바로 등록, 그 외 카테고리는 일정 추가 폼에서 직접 등록)
        </p>

        {isLoading ? (
          <div className="flex h-40 items-center justify-center text-[14px] text-mute">로딩 중...</div>
        ) : items.length === 0 ? (
          <div className="mt-10 flex flex-col items-center justify-center gap-3 border border-dashed border-hairline py-20 text-mute">
            <Inbox size={30} className="text-faint" />
            <p className="text-[14.5px] font-semibold">검토할 일정이 없습니다.</p>
          </div>
        ) : (
          <div className="mt-8 border-t-2 border-ink">
            {items.map((it) => (
              <div
                key={it.id}
                className="grid grid-cols-[110px_1fr_auto] items-center gap-4 border-b border-hairline py-[18px]"
              >
                {/* 날짜 */}
                <div className="text-[13.5px] font-bold text-ink">
                  {it.date ? (
                    <>
                      {it.date.slice(5).replace('-', '. ')}
                      <span className="ml-1.5 font-medium text-mute">{it.time || ''}</span>
                    </>
                  ) : (
                    <span className="text-[#C0392B]">날짜 미정</span>
                  )}
                </div>
                {/* 내용 */}
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      className={`shrink-0 px-2 py-0.5 text-[11.5px] font-extrabold tracking-k1 ${
                        REGISTERABLE.includes(it.category) ? 'bg-ink text-white' : 'border border-hairline text-mute'
                      }`}
                    >
                      {it.category}
                    </span>
                    <span className="truncate text-[15px] font-bold text-ink">{it.title}</span>
                    {it.dupHint && (
                      <span className="shrink-0 bg-[#FBF6E4] px-1.5 py-0.5 text-[11px] font-extrabold tracking-k1 text-[#8A6D1B]">
                        중복 의심
                      </span>
                    )}
                    {/* DC 글은 누적본이라, 아직 안 지난 일정이 사라졌다면 날짜가 바뀐 것이다 */}
                    {it.stale && (
                      <span className="shrink-0 bg-[#FBEDEB] px-1.5 py-0.5 text-[11px] font-extrabold tracking-k1 text-[#C0392B]">
                        원문에서 사라짐
                      </span>
                    )}
                  </div>
                  {/* 같은 날·같은 카테고리에 비슷한 일정이 이미 있을 때 무엇과 겹치는지 보여준다 */}
                  {it.dupHint && (
                    <div className="mt-1 truncate text-[12.5px] text-[#8A6D1B]">
                      이미 있음: {it.dupHint}
                    </div>
                  )}
                  {it.stale && (
                    <div className="mt-1 text-[12.5px] text-[#C0392B]">
                      최신 DC 글에 더 이상 없어요 — 날짜가 바뀌었거나 취소됐을 수 있어요.
                    </div>
                  )}
                  <div className="mt-1 flex flex-wrap gap-x-3 text-[12.5px] text-mute">
                    {it.members.length > 0 && <span>멤버: {it.members.join(', ')}</span>}
                    {it.venueName && <span>장소: {it.venueName}</span>}
                  </div>
                </div>
                {/* 액션 */}
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => openEditor(it)}
                    className="bg-ink px-4 py-2 text-[12.5px] font-extrabold tracking-k1 text-white transition-colors hover:bg-ebody"
                  >
                    등록
                  </button>
                  <button
                    disabled={Boolean(it.createdScheduleId)} onClick={() => { setDismissError(''); setDismissing(it); }}
                    className="border border-hairline px-4 py-2 text-[12.5px] font-extrabold tracking-k1 text-mute transition-colors hover:border-ink hover:text-ink"
                  >
                    무시
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
        </motion.div>
      </div>

      <ConfirmDialog isOpen={Boolean(dismissing)} loading={dismissBusy} title="일정 무시" confirmText="무시"
        onClose={() => !busy.current && setDismissing(null)} onConfirm={() => handleDismiss(dismissing.id)}
        message={<>{dismissing?.title} 일정을 무시할까요?{dismissError && <p role="alert" className="mt-2 text-red-700">{dismissError}</p>}</>} />
      {/* 등록 다이얼로그.
          뒷배경을 눌러 닫는 동작은 넣지 않는다 — 입력칸에서 글자를 드래그하다가
          손을 배경에서 떼면 그게 배경 클릭으로 잡혀, 적어둔 내용이 통째로 날아갔다.
          닫는 길은 X 버튼과 취소 버튼 둘로 충분하다. */}
      <AnimatePresence>
        {editing && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 px-4"
          >
            <motion.div
              ref={panelRef} role="dialog" aria-modal="true" aria-label="일정 등록" tabIndex={-1}
              initial={{ opacity: 0, y: 16, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 16, scale: 0.98 }}
              transition={{ duration: 0.28, ease: EASE }}
              className="max-h-[88vh] w-full max-w-[540px] overflow-y-auto bg-paper p-8 shadow-[0_40px_90px_rgba(20,22,19,0.3)]"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-[19px] font-extrabold tracking-[-0.3px] text-ink">일정 등록</h2>
                <button onClick={closeEditor} disabled={saving} aria-label="닫기" className="text-faint hover:text-ink">
                  <X size={19} />
                </button>
              </div>

              <div className="mt-6 space-y-5">
                {/* 카테고리 */}
                <div>
                  <label className={F.label}>카테고리</label>
                  <div className="mt-2">
                    <CustomSelect
                      value={editing.category}
                      onChange={(v) => setEditing((p) => ({ ...p, category: v }))}
                      options={CATEGORY_OPTIONS}
                    />
                  </div>
                  {!isRegisterable && (
                    <p className="mt-2 text-[12.5px] font-semibold text-[#C0392B]">
                      '{editing.category}'는 큐에서 바로 등록할 수 없어요. 기타·행사로 바꾸거나, 일정 추가 폼에서 직접 등록 후 무시하세요.
                    </p>
                  )}
                  {editing.category === '유튜브' && (
                    <p className="mt-2 text-[12.5px] font-semibold text-mute">
                      영상이 아직 없으므로 <b className="text-ink">예정 일정</b>으로 등록돼요. 영상이 올라오면 봇이 제목으로 찾아 실제 영상으로 바꿔줍니다.
                    </p>
                  )}
                </div>

                {/* 제목 */}
                <div>
                  <div className="flex items-center justify-between gap-3"><label htmlFor="queue-title" className={F.label}>제목 *</label>{editing.category === '행사' && <InstagramTitleButton sourceUrls={[...postUrls, urlInput]} disabled={saving || Boolean(editing.createdScheduleId)} onApply={title => setEditing(previous => ({ ...previous, title }))} />}</div>
                  <input
                    type="text"
                    id="queue-title"
                    value={editing.title}
                    onChange={(e) => setEditing((p) => ({ ...p, title: e.target.value }))}
                    className={`${F.underline} mt-1.5`}
                  />
                </div>

                {/* 날짜/시간 */}
                <div className="grid grid-cols-2 gap-5">
                  <div>
                    <label className={F.label}>날짜 *</label>
                    <div className="mt-2">
                      <DatePicker value={editing.date} onChange={(v) => setEditing((p) => ({ ...p, date: v }))} />
                    </div>
                    {!editing.date && (
                      <p className="mt-1.5 text-[12px] font-semibold text-mute">날짜 미정 — 정하면 등록할 수 있어요.</p>
                    )}
                  </div>
                  <div>
                    <label className={F.label}>시간</label>
                    <div className="mt-2">
                      <TimePicker value={editing.time} onChange={(v) => setEditing((p) => ({ ...p, time: v }))} />
                    </div>
                  </div>
                </div>

                {editing.category === '유튜브' && (
                  <QueueYoutubeChannel key={editing.id} labelClassName={F.label} value={editing.channel} onChange={(channel) => setEditing((p) => ({ ...p, channel }))} />
                )}

                {/* 방송사·내용 (예능) */}
                {editing.category === '예능' && (
                  <>
                    <div>
                      <label className={F.label}>방송사 / 플랫폼 *</label>
                      <input
                        type="text"
                        value={editing.broadcaster || ''}
                        onChange={(e) => setEditing((p) => ({ ...p, broadcaster: e.target.value }))}
                        className={`${F.underline} mt-1.5`}
                      />
                      <BroadcasterPresets value={editing.broadcaster} onChange={value => setEditing(previous => ({ ...previous, broadcaster: value }))} />
                    </div>
                    <div>
                      <label className={F.label}>내용 (선택)</label>
                      <textarea
                        value={editing.description}
                        onChange={(e) => setEditing((p) => ({ ...p, description: e.target.value }))}
                        rows={2}
                        className={`${F.underline} mt-1.5 resize-none leading-relaxed`}
                      />
                    </div>
                  </>
                )}

                {/* 행사 유형 — 대학 축제면 학교명을 받는다 (목록에서 제목 아래 부제로 쓰인다) */}
                {editing.category === '행사' && (
                  <div>
                    <label className={F.label}>행사 유형</label>
                    <div className="mt-2 flex gap-1.5">
                      {[
                        { v: 'university', label: '대학 축제' },
                        { v: 'general', label: '일반 행사' },
                      ].map((opt) => (
                        <button
                          key={opt.v}
                          type="button"
                          onClick={() => setEditing((p) => ({ ...p, subtype: opt.v }))}
                          className={`border px-[18px] py-[9px] text-[13px] font-extrabold tracking-k1 transition-colors ${
                            editing.subtype === opt.v
                              ? 'border-ink bg-ink text-white'
                              : 'border-hairline bg-white text-esub hover:border-ink'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                    {editing.subtype === 'university' && (
                      <input
                        type="text"
                        value={editing.schoolName || ''}
                        onChange={(e) => setEditing((p) => ({ ...p, schoolName: e.target.value }))}
                        className={`${F.underline} mt-3`}
                      />
                    )}
                  </div>
                )}

                {/* 내용 (기타·행사) — 행사는 멤버별 참여가 갈릴 때 적는다 */}
                {(editing.category === '기타' || editing.category === '행사') && (
                  <div>
                    <label className={F.label}>내용 (선택)</label>
                    <textarea
                      value={editing.description}
                      onChange={(e) => setEditing((p) => ({ ...p, description: e.target.value }))}
                      rows={2}
                      className={`${F.underline} mt-1.5 resize-none leading-relaxed`}
                    />
                  </div>
                )}

                {/* 장소 (기타·행사) — 검색으로 좌표까지 */}
                {hasDetailFields && (
                  <div>
                    <label className={F.label}>장소 (선택)</label>
                    {editing.venue ? (
                      <div className="mt-2 flex items-start gap-3 border border-hairline bg-white px-4 py-3">
                        <MapPin size={15} className="mt-0.5 flex-shrink-0 text-primary" />
                        <div className="min-w-0 flex-1">
                          <p className="text-[14px] font-extrabold text-ink">{editing.venue.name}</p>
                          {editing.venue.address ? (
                            <p className="mt-0.5 truncate text-[13px] text-mute">{editing.venue.address}</p>
                          ) : (
                            <p className="mt-0.5 text-[12.5px] text-mute">봇이 읽은 장소명 — 검색해서 고르면 지도가 표시돼요.</p>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => setVenueDialogOpen(true)}
                          className="text-[13px] font-bold text-esub transition-colors hover:text-ink"
                        >
                          {editing.venue.address ? '변경' : '검색'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditing((p) => ({ ...p, venue: null }))}
                          className="text-faint transition-colors hover:text-[#C0392B]"
                        >
                          <X size={15} />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setVenueDialogOpen(true)}
                        className={`${F.dropzone} mt-2 w-full py-3 text-[13.5px] font-bold`}
                      >
                        ◎ 장소 검색
                      </button>
                    )}
                  </div>
                )}

                {editing.category === '예능' && <QueueVarietyThumbnail title={editing.title} items={posterFiles} setItems={setPosterFiles} />}
                {/* 포스터 */}
                {hasDetailFields && (
                  <div>
                    <label className={F.label}>포스터 (선택 · 여러 장 가능)</label>
                    <div className="mt-2 flex flex-wrap gap-2">
                      <PosterPreviews items={posterFiles} setItems={setPosterFiles} sizeClass="h-24 w-24" />
                      <PosterAddButton disabled={posterFiles.length >= 20} maxCount={Math.max(1, 20 - posterFiles.length)} scheduleTitle={editing.title} className={`${F.dropzone} h-24 w-24`} sourceUrls={[...postUrls, urlInput]} onAdd={(items) => setPosterFiles((previous) => [...previous, ...items])}>
                        <ImageIcon size={17} className="text-faint" />
                        <span className="text-[12.5px]">추가</span>
                      </PosterAddButton>
                    </div>
                  </div>
                )}

                {/* 링크 */}
                {hasDetailFields && (
                  <div>
                    <label className={F.label}>링크 (선택 · 여러 개 가능)</label>
                    <div className="mt-2 flex items-end gap-2">
                      <input
                        type="url"
                        value={urlInput}
                        onChange={(e) => setUrlInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            addUrl();
                          }
                        }}
                        placeholder="https://... 공식 페이지·예매처 등"
                        className={F.underlineSm}
                      />
                      <button
                        type="button"
                        onClick={addUrl}
                        className="shrink-0 whitespace-nowrap border border-ink px-4 py-2.5 text-[12.5px] font-extrabold tracking-k15 text-ink transition-colors hover:bg-ink hover:text-white"
                      >
                        추가
                      </button>
                    </div>
                    {postUrls.length > 0 && (
                      <ul className="mt-2.5">
                        {postUrls.map((url, idx) => (
                          <li key={url} className="flex items-center justify-between gap-2 border-b border-hairline px-1 py-2">
                            <span className="flex-1 truncate text-[13px] font-semibold text-esub">{url}</span>
                            <button
                              type="button"
                              onClick={() => removeUrl(idx)}
                              className="text-faint transition-colors hover:text-[#C0392B]"
                            >
                              <X size={13} />
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}

                {editing.members?.length > 0 && (
                  <p className="text-[12.5px] text-mute">참여 멤버(참고): {editing.members.join(', ')}</p>
                )}
              </div>

              <div className="mt-8 flex justify-end gap-2.5">
                <button onClick={closeEditor} disabled={saving} className={F.btn}>
                  취소
                </button>
                <button onClick={handleRegister} disabled={saving || !editing.title.trim() || !isRegisterable || !editing.date || (editing.category === '예능' && !editing.broadcaster?.trim())} className={F.btnInk}>
                  {saving ? '등록 중...' : '등록'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 장소 검색 다이얼로그 */}
      <LocationSearchDialog
        isOpen={venueDialogOpen}
        onClose={() => setVenueDialogOpen(false)}
        onSelect={(place) => setEditing((p) => ({ ...p, venue: place }))}
      />
    </AdminLayout>
  );
}

export default ScheduleQueue;
