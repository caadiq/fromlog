# 프롬로그 Claude Code 인수인계서

**2026-12-16 23:58 KST 점검 기준 · Ubuntu `/docker/fromlog` · Git `main`**

프롬로그는 프로미스나인의 일정·영상·앨범·멤버 자료를 제공하는 팬 아카이브다. 유지보수 대상은 PC·모바일 웹, 관리자, Android 앱, 수집 봇, 검색과 운영 데이터다. 설명과 작업 보고는 한국어로 한다. 아래 시각은 한국시간이며 해외 공연은 현지 시각으로 기록한다.

**2026-12-17 09:19 KST 갱신:** 아래 X 수집 공백과 일정 4312 항목은 처리했다.

- 누락 게시글 10건(일정 4330~4333, 4335, 4337, 4338, 4340~4342)과 링크 영상 3건(4334, 4336, 4339)을 등록했다. 두 계정 모두 12/8까지 대조했고 다른 누락은 없었다.
- 예정 일정 4312는 실제 영상 4334와 중복이라 삭제하고 큐 208을 4334에 연결했다. 예고 제목이 영상 제목에 포함되지 않아 자동 전환되지 않았다.
- FxTwitter 기본 타임라인 장애는 계속되고 있다([이슈 #2850](https://github.com/FxEmbed/FxEmbed/issues/2850)). 답글 포함 타임라인 우회를 운영에 반영했고 `x-1`은 09:08, `x-3`은 09:13에 수집을 재개했다. 우회도 가끔 실패한다(09:17·09:18 `x-1`).
- 장애 중 12/15 12:48 이후의 재시도는 모두 5분 주기의 같은 분에 실행됐다. 장애가 잦으면 재시도 간격 분산과 X 공식 API를 검토한다.

## 1. 다음 작업을 시작할 때

1. 사용자가 요청한 작업 범위와 현재 변경 파일을 먼저 확인한다. 이 문서에 적은 미결 항목은 조사 기록이다. 운영 데이터 등록·삭제, 배포와 푸시는 해당 작업 요청에 맞춰 진행한다.
2. **우선 점검할 문제는 X 수집 공백이다.** 12/16 23:53에 두 봇 모두 복구 대기였고, 23:54에 직접 조회한 게시글 10건이 DB에 없었다. 자동 재시도가 성공하면 이 숫자가 바뀐다. 아래 원문 ID를 먼저 대조한다.
3. 관리자 큐는 12/25 처리 후 대기 2건이다. 「스위치 룸」(233)은 OTT 공개 플랫폼·날짜, 「카드 한 장에…」 3회 1/1(235)는 이채영 출연 회차가 확인되면 등록한다. [12/25 처리 기록](data-updates/2026-12-25-queue-cleanup.md)
4. 12/16 18:00 송하영 ‘N의 망상’ 일정 4312는 점검 당시 `is_temp=1`이었다. X 게시글과 실제 영상의 연결을 확인한 뒤 기존 예정 일정이 실제 영상으로 전환됐는지 살핀다.

```bash
cd /docker/fromlog
git status --short --branch
git log -5 --oneline
git diff --stat
docker compose ps
curl -fsS https://fromlog.caadiq.co.kr/api/ready
```

이 서버에서는 루트 `CLAUDE.md`가 로컬 전용이며 이 문서로 연결된다. 새 체크아웃에서는 `docs/claude-handoff.md`를 직접 읽는다. Git에 올라간 소스만으로 운영 DB, 이미지 원본, 검색 색인, 개인용 APK가 복원되지는 않는다.

## 2. X 봇 장애와 누락 확인

### 관측한 사실

- `x-1`은 `@realfromis_9`, `x-3`은 `@fromm_store`다. 둘 다 활성화되어 정상 시 1분 간격으로 실행한다. 두 계정 모두 재게시를 제외한다. x-1은 YouTube 링크를 추출하며 x-3은 본문에 `fromis_9`가 있는 글만 수집한다.
- 12/15 12:41 KST부터 12/16 23:53까지 Redis의 두 봇 복구 시도 횟수가 각각 425회에 도달했다. 마지막 오류는 둘 다 `FxTwitter HTTP 404`였다. 당시 다음 재시도 예정 시각은 23:58이었다. 서버 준비 상태는 DB·Redis·검색 모두 정상이었다.
- 23:54 운영 백엔드와 같은 수집 모듈을 직접 호출했을 때 두 타임라인, 공식 계정 프로필, 기존 게시글 단건 조회가 성공했다. 그러나 23:58:02 정기 재시도에서 두 계정 모두 HTTP 500을 받아 각각 426회 연속 실패했다. 재시도 자체는 동작했고 404·500의 근본 원인은 미확정이다. 다음 진단에서는 동일한 요청을 정각과 분 중간에 걸쳐 비교하고, 두 계정의 요청이 겹친 시각과 응답 상태를 기록한다.
- 그때 조회한 첫 페이지에서 12/15 이후 `schedule_x.post_id`에 없던 공식 계정 게시글은 아래 10개였다. 스토어 첫 페이지에는 같은 기간 필터 일치 항목이 없었다. 전체 페이지를 검사한 수치는 아니다.

| 게시 시각 | 게시글 | X 원문 ID |
| --- | --- | --- |
| 12/15 14:08 | 팬미팅 공지 | [2132704331069788581](https://x.com/realfromis_9/status/2132704331069788581) |
| 12/15 14:32 | 팬미팅 공지 | [2132710287002501575](https://x.com/realfromis_9/status/2132710287002501575) |
| 12/15 21:00 | FM_1.24 시즌그리팅 | [2132807905086714186](https://x.com/realfromis_9/status/2132807905086714186) |
| 12/16 12:00 | 줄리스초이스 | [2133034389588058390](https://x.com/realfromis_9/status/2133034389588058390) |
| 12/16 14:00 | 팬미팅 공지 | [2133064596135260169](https://x.com/realfromis_9/status/2133064596135260169) |
| 12/16 17:01 | 방판소녀들3 | [2133110315533611242](https://x.com/realfromis_9/status/2133110315533611242) |
| 12/16 18:01 | N의 망상 영상 | [2133125288032964774](https://x.com/realfromis_9/status/2133125288032964774) |
| 12/16 19:01 | 워크돌 영상 | [2133140372901843304](https://x.com/realfromis_9/status/2133140372901843304) |
| 12/16 19:10 | N의 망상 후기 | [2133142591180861515](https://x.com/realfromis_9/status/2133142591180861515) |
| 12/16 19:30 | 워크돌 후기 | [2133147625037640116](https://x.com/realfromis_9/status/2133147625037640116) |

### 읽기 전용 진단

```bash
docker exec fromlog-redis redis-cli MGET bot:status:x-1 bot:status:x-3
docker logs --since 1h fromlog-backend 2>&1 | rg '\[x-(1|3)\]' | tail -30
docker exec -i fromlog-backend node --input-type=module <<'JS'
import { fetchTweets } from './src/services/x/scraper.js';
for (const handle of ['realfromis_9', 'fromm_store']) {
  try {
    const { tweets } = await fetchTweets(handle);
    console.log(handle, tweets.length, tweets[0]?.id, tweets[0]?.time);
  } catch (error) {
    console.log(handle, error.message, error.request?.status, error.request?.phase);
  }
}
JS
```

`lastCheckAt`은 KST로 저장된다. `nextRetryAt`·`recoveryStartedAt`은 ISO 문자열 끝의 Z가 UTC를 뜻한다. KST 표시에는 9시간을 더한다. `enabled=1`은 수집 허용 상태다. 정상 여부는 최근 동기화 완료 로그, `lastCheckAt`의 갱신, `consecutiveErrors`, 저장된 원문 ID를 함께 본다. `xAlertIncident.notified`는 내부 장애 판단에 쓰이므로 기기 수신 근거로 쓰지 않는다.

다음은 DB 연결 정보를 출력하지 않고 원문 ID별 저장 건수와 현재 큐를 확인하는 예시다. X ID는 JavaScript의 안전한 정수 범위를 넘으므로 문자열로 유지한다.

```bash
docker exec -i fromlog-backend node --input-type=module <<'JS'
import mysql from 'mysql2/promise';
import config from './src/config/index.js';
const db = await mysql.createConnection({ ...config.db, dateStrings: true });
try {
  const ids = [
    '2132704331069788581', '2132710287002501575', '2132807905086714186',
    '2133034389588058390', '2133064596135260169', '2133110315533611242',
    '2133125288032964774', '2133140372901843304', '2133142591180861515',
    '2133147625037640116',
  ];
  const [rows] = await db.query(
    'SELECT post_id, schedule_id FROM schedule_x WHERE post_id IN (?)', [ids]);
  console.table(ids.map(id => ({
    id, schedules: rows.filter(row => String(row.post_id) === id).map(row => row.schedule_id).join(', ')
  })));
  const [queue] = await db.query(
    "SELECT id, title, date, time, stale_at, created_schedule_id FROM bot_pending_schedules WHERE status='pending' ORDER BY id");
  console.table(queue);
} finally {
  await db.end();
}
JS
```

빈 schedules 칸은 누락 후보, 여러 ID가 있는 칸은 중복 후보다. 단건 조회는 `fetchSingleTweet`, 정기 수집은 `fetchTweets`, 전체 수집은 `fetchAllTweets`다. [수집기](../backend/src/services/x/scraper.js)는 타임라인 한 페이지에 20건을 요청하며 고정 글과 작성자가 다른 글을 걸러낸다. [저장 로직](../backend/src/services/x/index.js)에서 원문 중복, 첨부, 링크 카드, 영상 추출, 검색 동기화를 확인한다. 관리자 전체 동기화는 과거 페이지까지 쓰기 작업을 수행한다. 재시도와 겹칠 수 있으므로 복구 후에도 원문 ID로 재검사한다. Nitter 관련 파일과 마운트가 남아 있지만 현재 일반 수집은 FxTwitter를 사용한다.

## 3. 관리자 일정 큐

아래 표는 12/16 기준 과거 기록이며 현재 상태는 [12/25 처리 기록](data-updates/2026-12-25-queue-cleanup.md)을 본다. 12/16 조회 당시 9건 모두 `created_schedule_id`가 비어 있었다. `stale_at`은 최근 원문에서 사라진 시각이다. 기존 문서의 210번은 이번 조회에 없으며 같은 내용은 215번에 있다. 아래 기준은 이전 조사와 큐의 변경 내역을 합친 것으로, 새 방송 편성·공연 공지를 별도로 재검증해야 한다.

| 큐 ID | 수집된 내용 | 다음 확인 사항 |
| --- | --- | --- |
| 207 | 이채영, ENA·디즈니+ 「카드 한 장에 우정이 흔들리는 줄은 몰랐습니다만?」 EP.1, 12/18 20:30 | [프로그램 소개](https://ktena.co.kr/bbs/board.php?bo_table=variety&page=1&wr_id=160)와 회차 예고에서 실제 출연 회차 확인. 시즌 게스트와 첫 방송 날짜만으로 확정하지 않는다. |
| 209·215 | 송하영 「스위치 룸」. 209는 12/23로 추출됐고 원문에서 사라졌다. 215는 ‘12/23 수 이후 OTT’로 날짜 미정 | [LG전자 공지](https://www.lge.co.kr/story/newsroom/236260)의 LG채널 첫 공개와 후속 OTT 공개를 구분한다. 플랫폼과 공개일을 확인하고 동일 건이면 한 번만 등록한다. |
| 211·213·214 | 211의 날짜 없는 팬미팅 공지는 원문에서 사라졌다. 213은 2027/1/23 18시, 214는 1/24 16시, 경희대학교 평화의전당 | 공식 예매 공지에서 장소, 양일 시각과 회차를 확인한다. 큐가 ‘팬사인회’로 분류했으므로 기존 팬미팅 처리 사례를 먼저 확인한다. 4325는 X 공지다. |
| 212 | MBC 가요대제전 12/31 20:50 | 실제 출연진, 방송 시작 시각, 장소와 기존 연말 방송 일정의 분류 확인. 12/18 KBS 4311과 별개다. |
| 216·217 | 팬클럽 선예매 인증 14시, 팬클럽 선예매 20시 | 둘 다 날짜가 비어 있다. ‘오늘’, ‘다음주 월요일’은 원문 작성일과 예매처 절대 날짜를 대조한다. 인증 시작과 실제 예매는 서로 다른 절차다. |

- [검토 화면](https://fromlog.caadiq.co.kr/admin/schedule/queue)에서 기존 일정·원문·멤버·시각·포스터를 대조한다. 반복 일정 봇이 같은 회차를 이미 만들었는지도 확인한다.
- [큐 API](../backend/src/routes/admin/pending.js)의 `POST /api/admin/pending/:id/register`가 직접 지원하는 신규 유형은 기타·행사·유튜브·예능이다. 예능은 방송사 필수다. 팬사인회·티켓팅·콘서트는 [경로 등록부](../backend/src/routes/index.js)와 전용 관리자 폼을 먼저 확인한다. 유형을 억지로 바꾸면 회차·예매 정보가 빠질 수 있다.
- 처리 도중 끊겼을 때는 `status`와 `created_schedule_id`를 함께 읽는다. 이미 연결된 일정이 있으면 이어서 처리하는 경로를 사용한다. 등록 후 상세 API `/api/schedules/{id}`, 검색 결과, 관리자 활동 로그, 큐 상태를 검증한다. 앱과 웹에서 보이는 날짜·제목도 비교한다.

## 4. 12월 14일 복구 기록

- 12/11 05:55에 @realfromis_9와 @fromm_store가 FxTwitter 타임라인 404 연속 10회로 자동 정지됐다. 두 봇을 다시 켰고, 타임라인 404를 자동 재시도 대상으로 변경했다. 12/14 재가동 직후 500이 발생했으나 05:24에 두 봇 모두 재시도에 성공했다. 05:26 확인 시 두 봇 모두 1분 주기로 실행 중이며 연속 오류는 0회였다.
- 원문 ID로 누락된 X 게시글 4건을 복구하고 운영 상세 API에서 확인했다. 12/11 FM_1.24(4322), 12/13 복면가왕 예고와 후기(4323·4324), 12/14 팬미팅 공지(4325)다. 장기 장애 후에는 정기 조회 범위 밖의 누락도 확인한다.
- 12/14 운영 반영 후 X 봇은 최대 5분 간격으로 재시도한다. 봇 상태 푸시는 자동 정지 시에만 보낸다. 일시적 오류·재시도·정상화는 활동 로그와 서버 로그에서 확인한다. 새 일정 큐 알림은 별도다. [운영 가이드](operations.md)
- 격리한 MariaDB와 Redis에서 관련 테스트 50개가 통과했다. 재시작 후 기존 복구 알림 폐기와 자동 정지 알림 전달을 모의 발송으로 검증했다. [검사 방법](../backend/test/OPERATIONS.md)

### 12월 10일 큐 처리 내역

12/10에 큐 202~209를 검토했다. 신규 일정 세 건은 운영 상세 API에서 제목·날짜·시각을 다시 확인했다.

| 큐 | 결과 | 운영 일정 |
| --- | --- | --- |
| 202 | 12/4 야노 시호 채널 송하영 영상. 기존 일정 연결 | 4292 |
| 203 | 207과 같은 ENA 출연 정보여서 중복 처리 | — |
| 204 | 12/7 22:30 계약결혼 11회. 기존 일정 연결 | 4280 |
| 205 | 12/13 18:05 복면가왕: 황금마스크 2회. 박지원 판정단. 큐의 18:00을 편성 시각으로 수정 | [4310](https://fromlog.caadiq.co.kr/api/schedules/4310) |
| 206 | 12/18 19:00 KBS 가요대축제 글로벌 페스티벌. 프로미스나인 출연, KBS아레나, KBS2 생방송 | [4311](https://fromlog.caadiq.co.kr/api/schedules/4311) |
| 208 | 12/16 18:00 N의 망상 첫 공개. 송하영 출연, 유튜브 예정 일정 | [4312](https://fromlog.caadiq.co.kr/api/schedules/4312) |

큐를 처리할 때에는 프로그램 첫 방송일, 특정 멤버 출연일, 홍보 게시글의 게시일을 구분한다. 같은 프로그램·회차의 기존 방송 일정과 실제 업로드된 유튜브 영상도 먼저 조회한다. 등록 후에는 큐 상태, 연결된 일정 ID, 운영 상세 API를 확인한다. 관리자 처리 경로와 검색 동기화는 [큐 라우트](../backend/src/routes/admin/pending.js), 과거 처리 사례는 [11월 큐 기록](data-updates/2026-11-17-queue-registration.md) 참조.

## 5. 저장소와 운영 환경

- 우분투 작업 경로는 `/docker/fromlog`, 기본 브랜치는 `main`이다. 원격과의 차이는 `git fetch origin` 후 `git status -sb`로 확인한다. 대화 첨부물은 로컬 `.codex-attachments/`에 있다.
- 최근 변경은 관리자 로그인 화면 깜빡임 수정, 반복 일정 봇과 수집기 분리, 모바일 봇 수정 화면의 날짜 줄바꿈 수정, X 수집의 FxTwitter 전환이다. 점검 당시 fromlog-backend는 healthy였고 nitter와 nitter-redis는 중지 상태였다.
- 웹은 frontend(React/Vite), 공용 API와 봇은 backend(Fastify), Android 앱은 app(Flutter)에 있다. 개발 웹과 운영 웹이 백엔드를 공유하며 백엔드 소스는 bind mount된다. 코드·컨테이너·운영 데이터는 각각 반영 여부를 확인한다. [운영 가이드](operations.md) · [개발 가이드](development.md)
- 접속은 [개발 웹](https://dev.fromlog.caadiq.co.kr), [운영 웹](https://fromlog.caadiq.co.kr), [운영 관리자](https://fromlog.caadiq.co.kr/admin)를 사용한다. 전체 검수의 기기별 결과와 실기기 후속 항목은 [검증 진행표](site-validation-plan.md), 실제 배포 이력은 [배포 기록](deployments/)에 있다.

### 작업하면서 유지할 기준

- 대학 축제 제목은 학교와 필요한 캠퍼스, 주최 측 공식 행사 명칭, 개별 축제 이름 순서로 쓴다. 예시는 ‘호서대학교 아산캠퍼스 가을축제 [POLARIS]’다. 해외 콘서트는 공연장 현지 시각으로 입력한다.
- 일정 UI를 바꿀 때는 PC, 모바일 웹, 앱의 같은 화면을 비교한다. 달력 연속 전환과 펼침, 낮은 가로 화면에서의 스크롤, 상세에서 돌아왔을 때의 필터·검색 상태가 반복적으로 점검된 부분이다.
- 관리자 라우트나 봇 기능을 추가하면 활동 로그와 관련 문서도 갱신한다. [활동 로그 가이드](logs.md) · [프로젝트 개요](../README.md)

## 6. 기능별 코드 위치와 운영 규칙

경로는 저장소 루트에서 시작한다. 관리자 모바일 화면이 PC용 폼과 다이얼로그를 공유하는 부분이 있으므로 변경 전 두 화면의 import 관계를 확인한다.

| 작업 | 먼저 읽을 위치 | 확인할 동작 |
| --- | --- | --- |
| 서버 기동·인증 | `backend/src/server.js`, `app.js`, `routes/index.js`, [인증 검증](validation/01-auth-access.md) | 서버 listen 후 활성 봇을 복원한다. 로그인 직후 리다이렉트, 브라우저 재개, 만료된 세션의 401 처리와 로그인 폼 깜빡임을 점검한다. |
| 스케줄러 | [scheduler.js](../backend/src/plugins/scheduler.js), [봇 관리자 API](../backend/src/routes/admin/bots.js) | DB의 활성 여부, 프로세스 내 실행 작업, Redis의 상태와 재시도 시각을 모두 확인한다. 수동 중지 후 늦게 도착한 응답이 재활성화하지 않아야 한다. |
| YouTube | `backend/src/services/youtube/{api,index}.js`, `routes/admin/youtube-bots.js` | 예약 공개 시각, 채널별 필터, Shorts, 예정 회차 치환과 마감 처리를 점검한다. X 링크가 먼저 수집된 경우에도 영상 ID 중복과 실제 공개 일시를 확인한다. |
| CRAWLER | `backend/src/services/festival/index.js`, `routes/admin/festival-bots.js` | 과거 이름 festival이 남아 있다. DC 원문을 추출해 검토 큐에 올린다. 관리 채널 제외, 원문 변경, 중복 키, stale 표시, 푸시 재시도를 함께 본다. |
| SCHEDULE | [반복 일정 서비스](../backend/src/services/recurringSchedules.js), `routes/admin/schedule-bots.js` | `bot_schedule` 규칙과 다음 날짜·회차를 확인한다. 계약결혼처럼 매주 생성되는 일정은 같은 회차의 다른 날짜와 큐 연결을 먼저 검토한다. |
| 푸시 | [발송 대기열](../backend/src/services/opsAlerts.js), `backend/src/services/push.js`, `app/lib/services/push_navigation.dart` | 자동 정지만 봇 상태 푸시로 보낸다. 복구 대기·정상화는 로그에 남긴다. 신규 큐는 `schedule_queue`로 별도 발송한다. 알림을 탭한 뒤 관리자 목적지와 인증 복귀 경로를 확인한다. |
| 일정 검색 | `backend/src/services/meilisearch/`, `searchAliases.js`, `suggestions/`, [검색 개선 기록](validation/search-improvements-2026-10-15.md) | 운영 검색은 Meilisearch다. 사전 별칭, 한국어 띄어쓰기·초성·오타, 검색 결과 순서와 상세 후 복귀를 점검한다. |
| PC 관리자 | `frontend/src/pages/pc/admin/schedules/`, `frontend/src/components/pc/admin/{schedule,bot}/` | Schedules, ScheduleForm, ScheduleQueue, ScheduleBots가 진입점이다. 일정별 액션, 검색·카테고리 유지, 포스터 재사용과 방송사 선택을 확인한다. |
| 모바일 관리자 | `frontend/src/pages/mobile/admin/`, `frontend/src/stores/useAdminScheduleFilterStore.js` | Schedules, ScheduleCreate/Edit, Queue/QueueReview, Bots, BotAddMenu가 진입점이다. 키보드, 닫기·기기 뒤로가기, 스크롤 잠금, 추가 버튼 전환과 긴 날짜를 점검한다. |
| 공개 일정 | `frontend/src/pages/pc/public/schedule/`, `frontend/src/pages/mobile/schedule/`, `frontend/src/hooks/common/useScheduleSearchNavigation.js` | 검색 결과 → 상세 → 결과 → 빈 검색창 순서, 선택일·필터·목록 위치 복원을 확인한다. 긴 목록은 내부 스크롤, 저높이 화면은 실제 잘림 여부를 확인한다. |
| 미디어 | `backend/src/services/{schedulePosters,instagramPosters}.js`, `frontend/src/components/pc/admin/schedule/ExistingSchedulePosters.jsx` | 일반 추가·수정과 큐에서 모두 확인한다. 이전 회차의 포스터 재사용, Instagram 원문에서 제목 반영, 미리보기와 취소를 점검한다. |
| 개인용 앱 | `app/lib/main.dart`, `app/lib/views/{schedule,video}/`, `app/lib/update/`, [앱 검증](validation/10-app.md) | `pubspec.yaml` 기준 2.0.0+140. 설치본은 별도 확인한다. 플레이어 한국어, 일반 화면 세로 고정, 재생 직후 전체화면 전환과 복귀, Android 뒤로가기를 실기기에서 확인한다. |

### 봇 이상 징후를 해석하는 기준

- 최신 코드의 기준 커밋은 `e1171d79`다. 앞선 `654b5067`의 부팅 후 10분 대기·복구 묶음 푸시는 이후 정책으로 대체했다. 사용자는 직접 조치할 문제와 새 검토 항목에만 알림을 원한다.
- X 타임라인 404와 일시 통신 장애는 1→2→4→5분으로 재시도한다. 다른 봇은 최대 30분이다. 404 예외는 FxTwitter 타임라인에 한정한다. 권한·설정 등 자동 복구 대상에서 벗어난 오류는 연속 실패 횟수가 10에 이르면 자동 정지될 수 있다.
- 장기 복구 대기 중에는 푸시가 없어도 수집 공백이 생긴다. `logs`의 복구 진입과 성공 기록, 컨테이너의 요청 진단, Redis 최종 확인 시각, 원문과 DB 간 차이를 함께 본다. 타임아웃은 API 할당량 초과와 별도로 판단한다.
- `/api/health`는 프로세스 응답, `/api/ready`는 DB·Redis·검색 준비 상태를 확인한다. FxTwitter·YouTube 수집의 정상 여부는 개별 봇 상태와 게시글 저장 결과로 확인한다.

## 7. 개발·검증·배포

### 환경별 반영 범위

| 대상 | 변경 반영 방식 | 검증 방법 |
| --- | --- | --- |
| 개발 웹 | `fromlog-frontend`가 `./frontend`를 마운트해 Vite로 제공 | 개발 도메인에서 PC·모바일 폭과 브라우저 콘솔, 네트워크 오류 확인 |
| 운영 웹 | `fromlog-frontend-prod`가 Vite 빌드 결과를 nginx로 제공 | 운영 배포 요청 시 `docker compose up -d --build --no-deps fromlog-frontend-prod` 실행 후 운영 화면과 정적 파일 확인 |
| 공용 백엔드 | `./backend:/app` 마운트와 `node --watch` 사용. 실행 중인 소스 수정 시 운영 API와 봇이 재시작될 수 있다 | 먼저 별도 복사본에서 검증할 수 있다. 의존성·이미지·환경 변경으로 재생성이 필요하면 [운영 가이드](operations.md)의 대상 서비스만 적용하고 ready와 스케줄 재등록 확인 |
| DB·저장소 | MariaDB, RustFS, Redis, Meilisearch의 데이터는 Git과 독립적으로 관리 | 데이터 변경 전 대상 ID와 원본을 남기고 작업 후 조회·검색·첨부를 재검증한다. 복원 절차는 [운영 가이드](operations.md) 참조 |
| Android | Flutter 프로젝트와 APK 배포가 별도다. 웹 수정은 네이티브 화면에 자동 반영되지 않는다 | `app/`에서 `flutter analyze`, `flutter test` 후 실기기 검증. [웹·앱 반영 기록](validation/app-web-parity.md)에서 이전 점검 범위 확인 |

### 테스트를 고르는 방법

- 백엔드 스크립트는 [package.json](../backend/package.json)에 있다. 인증은 `npm run test:auth`, 봇은 `npm run test:bots`, 큐는 `npm run test:pending`, 추출·중복은 `npm run test:collection`, 검색은 `npm run test:data-search`를 `backend/` 기준으로 실행한다. 개별 테스트의 DB와 외부 요청 조건을 먼저 읽는다.
- 12/16 아래 5개 파일을 외부 네트워크가 차단된 별도 MariaDB 11·Redis 7 환경에서 실행해 **50개 통과, 실패·건너뜀 0개**를 확인했다. `OPS_AUDIT_DB=1`은 격리한 loopback의 `ops_test` 전용이다. 테스트가 알림 테이블을 비우고 Redis 지연도 발생시키므로 운영 컨테이너와 운영 DB에서 실행하지 않는다. [격리 환경 구성](../backend/test/OPERATIONS.md)
- 프론트엔드는 `docker exec fromlog-frontend npm run build`와 `frontend/test/` 하위의 해당 화면 검사를 선택한다. PC·모바일, 낮은 가로 화면, 빠른 연속 조작, 동작 줄이기 설정과 브라우저 뒤로가기를 포함한다. [전체 검증 진행표](site-validation-plan.md)에는 기존 검증 범위와 한계가 기록돼 있다.

격리 DB·Redis를 준비한 환경에서 이번 회귀 검사를 재현하는 명령은 다음과 같다.

```bash
cd backend
OPS_AUDIT_DB=1 JWT_SECRET=test node --test \
  test/operations.test.js test/bot-scheduler.test.js test/x-scraper.test.js \
  test/x-alert-policy.test.js test/request-diagnostics.test.js
```

### 커밋과 인계 마무리

- 작업 전 `git fetch origin`, `git status -sb`, `git log --oneline --left-right origin/main...HEAD`로 차이를 확인한다. 기존 작업을 보존하고 변경한 파일을 명시적으로 스테이징한다.
- `.codex-attachments/`에는 개인 화면 캡처가 있다. `.env`, Firebase 인증 파일, `app/lib/core/secrets.dart`, 백업, 세션과 토큰 값은 Git·로그·문서에서 제외한다. 이 서버의 `CLAUDE.md`는 `.gitignore`에 등록돼 있다.
- fromlog의 구글 기능(YouTube, 장소 검색, 관리자 로그인, 앱 푸시)은 GCP 프로젝트 `fromlog` 하나를 쓴다. 일정 봇의 Gemini 키만 `Gemini Free` 소속이므로 그 프로젝트를 지우지 않는다. [이전 기록](gcp-migration.md)
- `git diff --cached --check`와 스테이징한 목록을 확인하고, 푸시 후 `git rev-parse HEAD`와 `git ls-remote origin refs/heads/main`을 비교한다. 보고에는 구현·테스트·운영 반영·Git 반영·남은 확인 사항을 구분해 적는다.
- 검증 기록의 ‘완료’는 해당 날짜 기준이다. 운영 DB와 봇 상태가 달라졌다면 이 문서의 첫 부분에 확인 시각, 근거, 다음 작업을 갱신한다.
