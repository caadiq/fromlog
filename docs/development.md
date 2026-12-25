# 개발/배포 가이드

## 운영 반영 (2026-09-28)

- 최근 전체 검증의 웹 수정 사항을 prod에 배포했다. 공용 백엔드 실행 설정도 재생성하여 적용했다.
- 아래 과거 검증 항목의 “개발만 반영”은 당시 상태이며, 현재 배포 상태는 [운영 배포 기록](deployments/2026-09-28.md)을 따른다.
- 앱 공개 화면 정합은 Otto 2.0.0+139에 포함된다. [앱/웹 반영 기록](validation/app-web-parity.md) 참조.

## 모바일 공개 영상·일정 검증 (2026-09-27)

- [9번 검증 결과](validation/09-mobile-public-media.md): 모바일 영상·일정·검색·상세, 달력 애니메이션·오류 복구·화면 회전 점검.
- 공개 일정 선택 날짜는 PC/모바일 모두 `YYYY-MM-DD` 문자열로 저장한다. 월말에 달을 바꿀 때는 대상 월 1일을 먼저 생성해 월 건너뛰기를 막는다.
- 모바일 펼친 달력은 방향별 월 전환과 동작 줄이기를 지원한다. 낮은 화면에서는 펼친 영역 내부를 스크롤한다.
- 모바일 일정/검색은 최근 30개 방문의 목록 위치와 가상 행 높이를 보관한다. `data-scroll-restoration="manual"` 컨테이너는 전역 ScrollToTop이 초기화하지 않는다.
- 영상 채널 선택과 썸네일은 공용 컴포넌트를 사용하며, 모바일도 URL 필터 복원 및 조회 실패 재시도를 제공한다.
- `frontend/test/mobile-public-media/`에 합성·실제 데이터 읽기 검사 및 PC/관리자 회귀를 기록했다. 실기기 키보드·앱 연결은 별도 후속이며 개발만 반영한다.

## PC 공개 영상·일정 검증 (2026-09-26)

- [8번 검증 결과](validation/08-pc-public-video-schedule.md): 영상·일정·검색·상세 이동과 오류 복구, 화면 높이별 스크롤 검증.
- 일반 달력은 관리자와 같은 방향별 좌우 전환을 적용한다. `AnimatePresence`의 종료 후 교체를 유지하고 동작 줄이기에서는 즉시 바꾼다.
- PC 영상 채널 필터는 URL `channel`로 복원한다. 다음 페이지 실패 중에는 자동 요청을 멈추고 명시적 재시도로 복구한다.
- PC 영상 썸네일은 기존 YouTube 대체 규격 조회 후에도 실패하면 영역을 유지하는 아이콘으로 표시한다.
- 일정 상세는 통신 오류와 404를 분리하며, 월만 확정된 일정을 특정 일자로 표시하지 않는다. 긴 URL도 상세 폭 안에서 줄바꿈한다.
- `frontend/test/pc-public-media/`에 합성 브라우저 회귀 및 실제 개발 데이터 읽기 검사를 기록했다. 실제 YouTube 재생 표본과 웹 빌드도 확인했다. 개발만 반영.

## 입력·외부 콘텐츠·비밀값 검증 (2026-09-26)

- [7번 검증 결과](validation/07-input-external-secrets.md): 외부 OG 요청의 내부 주소 접근·무제한 본문 대기와 앱 다운로드 인증서 우회를 수정했다.
- X OG/TikTok oEmbed는 `publicFetch.js`를 사용한다. DNS 공개성 검사와 연결 IP 고정, 매 리다이렉트 검사, 전체 8초·4회·본문 2MiB(oEmbed 256KiB) 제한을 유지한다. 오류 시 카드 보강만 생략한다.
- Kakao 장소명은 `textContent`, 앱 YouTube videoId는 JSON 문자열 및 `<` 이스케이프를 사용한다. 추천 검색어는 최대 255자·개수 1~20으로 검증한다.
- 백엔드 95개·격리 DB 12개·앱 8개 테스트, PC/모바일 지도 표시 검사와 웹/앱 빌드 통과. 앱 Otto 2.0.0+132(code 2132) 발행. 실제 Android TLS 검사는 10번 후속.
- 백엔드는 공유 watch로 반영되며, 웹 프론트엔드는 개발만 반영했다. APK는 소유자 개인용이고 공개 배포 전 관리자 푸시 등록 권한 분리가 필요하다.

## 모바일 관리자 일정 검증 (2026-09-26)

- [6번 검증 결과](validation/06-mobile-admin-schedule.md): 모바일 일정/큐·보조 팝업, 상태 복원, 키보드·애니메이션 점검.
- 생성 폼도 `useDialogBackClose`로 저장 중 Back을 막는다. 라우트를 소유한 폼은 훅이 반환하는 함수의 Promise로 이력 제거 완료를 기다린 후 이동한다.
- 공통 Back 훅은 StrictMode의 버려지는 effect에서 이력을 추가하지 않으며 기존 라우터 history state를 보존한다.
- `admin-schedule-filters` 세션 저장에 모바일 선택 날짜·검색·스크롤을 함께 보관한다. PC 카테고리 필터와 공유하되 모바일 위치 변경으로 목록 전체가 재렌더링되지 않도록 필요한 값만 구독한다.
- 장소 검색은 실패/빈 결과 구분과 요청 취소를 지원한다. 장소·포스터 팝업은 `usePopoverViewport`로 키보드 영역을 피한다.
- 합성 API 기반 모바일 39개 동작·30개 화면 조합, PC 영향 회귀 28개 및 빌드 통과. 운영 데이터/외부 API 변경·운영 배포 없음.

## PC 공개 헤더·홈·멤버 우선 검증 (2026-09-26)

- [14번 부분 검증 기록](validation/14-pc-public-content.md): 앨범 본 검증은 후속.
- 홈/멤버 조회 실패·빈 목록·0건 구분과 재시도, 없는 멤버 사진 URL의 무한 로딩을 보완했다.
- `ContentImage`는 이미지가 없거나 실패할 때 비율·영역을 유지한다. PC 홈/멤버와 공통 JustifiedGallery에서 사용한다.
- 홈 멤버 카드는 개인 상세로 연결하며, SNS/사진 버튼의 접근성 이름과 사진 필터 선택 상태를 제공한다.
- PC 공개 Layout에서 사용자 동작 줄이기 설정을 반영한다. 홈 슬라이드는 해당 설정에서 자동 전환을 멈춘다.
- 개발 사이트 브라우저·프론트 빌드 검증. 운영 재배포 없음.

## 관리자 인증·세션 검증

2026-09-26: [1번 검증 결과](validation/01-auth-access.md).

- 신규 환경은 인증 코드 실행 **전에** `backend/sql/revoked_admin_tokens.sql`을 DB에 적용한다. 기존 운영 DB에는 적용 완료했다.
- 인증 요청마다 관리자 계정 및 토큰 폐기 여부를 조회한다. 테이블 누락/DB 장애는 503으로 접근을 차단한다.
- 로그아웃은 `POST /api/auth/logout` 성공 후 로컬 세션을 지운다. 서버가 이미 401을 반환한 경우에도 로컬 세션을 해제한다. 네트워크/서버 오류 시 재시도를 제공한다.
- 토큰 원문은 DB에 저장하지 않으며, 만료된 폐기 기록은 로그아웃 후 정리한다. JWT 유효기간은 기존 설정을 따른다.
- 인증 경계에서 JWT 서명의 정규 base64url 표기를 확인한다. 토큰 원문 해시와 기존 정규 토큰의 폐기 기록은 유지하며 jti 없는 기존 토큰도 지원한다.
- 프론트 인증 검증 쿼리는 토큰별로 분리하고 세션 변경 시 쿼리를 취소·초기화한다. 401은 현재 토큰과 일치할 때만 로그아웃 처리한다.

```bash
docker exec fromlog-backend npm run test:auth
docker exec fromlog-frontend node --test test/proxy-forwarding.test.mjs
docker exec fromlog-frontend npm run build
```

인증 테스트는 DB/Google 대역·테스트 서명키를 사용하며 운영 계정·콘텐츠에 쓰지 않는다.
라우트 전수 검사는 입력 스키마를 테스트 내에서 제거해 인증 preHandler를 독립적으로 검사한다.

### 프록시 신뢰와 IP별 제한

- `TRUSTED_PROXY_HOSTS`는 백엔드가 신뢰할 프록시 호스트의 쉼표 구분 목록이다. 기본값은 현재 Docker 구성의 `fromlog-frontend,fromlog-frontend-prod,caddy`다. 직접 연결만 사용하는 환경은 빈 문자열로 설정한다.
- 시작 시 DNS로 확인한 **개별 IP만** 신뢰하고 15초마다 갱신한다. 갱신 시 사라지거나 조회에 실패한 호스트의 이전 주소를 제거한다. 컨테이너 재생성 직후 다음 DNS 갱신 전까지는 접속자별 제한이 일시적으로 합쳐질 수 있다.
- 전체 Docker 대역이나 임의 `X-Forwarded-For`를 신뢰하지 않는다. Caddy → nginx(운영)/Vite(개발) → 백엔드 경로를 사용한다. 외부 ingress를 바꾸면 신뢰 목록과 헤더 전달 정책을 함께 재검증한다.
- nginx의 기존 `$proxy_add_x_forwarded_for`와 Vite의 `xfwd: true`가 각 홉의 실제 연결 주소를 추가한다. 프론트엔드에 직접 접속하며 위조한 헤더도 실제 연결 주소에서 신뢰가 끊긴다.
- `request.ip`를 사용하는 비밀번호·Google 로그인 제한과 다른 IP 기준 제한에 공통 적용된다. 같은 공인 IP를 쓰는 사용자끼리는 기존 IP 기준 정책상 제한을 공유한다.
- 프록시 테스트는 격리 HTTP 서버로 실제 Vite 설정의 헤더 전달을 검사한다. 운영 로그인 제한을 소진하지 않는다.

## 앨범 수정 회귀 테스트

`backend/test/album-update.test.js`는 실제 MariaDB의 트랙 번호 UNIQUE 제약과
응원법 ON DELETE CASCADE를 사용해 앨범 수정의 데이터 보존을 검증한다.
설명/커버 수정, 트랙 편집·순서 교환·추가·삭제, 잘못된 요청, 저장 실패 롤백 등 13개를 검사한다.
이미지 업로드는 S3 대역으로 처리하며 운영 스토리지에는 쓰지 않는다.

운영 DB와 분리한 임시 컨테이너에서 실행한다. 아래 명령은 프로젝트 루트 기준이며,
기존 백엔드 이미지와 설치된 `backend/node_modules`를 사용한다.
테스트 DB는 외부 네트워크와 포트를 열지 않고 메모리에만 저장한다.

```bash
docker run -d --rm --name fromlog-album-test-db --network none \
  --tmpfs /var/lib/mysql \
  -e MARIADB_ALLOW_EMPTY_ROOT_PASSWORD=1 \
  -e MARIADB_DATABASE=fromlog_test_album mariadb:11

# 성공할 때까지 준비 상태를 확인한다.
docker exec fromlog-album-test-db healthcheck.sh --connect --innodb_initialized

docker run --rm --network container:fromlog-album-test-db \
  -v "$PWD/backend:/app:ro" -w /app \
  -e JWT_SECRET=album-tests-only -e ALBUM_TEST_HOST=127.0.0.1 \
  --entrypoint npm fromlog-fromlog-backend run test:album

docker stop fromlog-album-test-db
```

테스트는 애플리케이션의 `DB_*` 설정을 사용하지 않는다. 명시한 `ALBUM_TEST_HOST`의
`fromlog_test_album` DB에만 접속한다. 테스트 전용 DB의 fixture 데이터는 매 테스트마다 초기화된다.

## 앨범 미디어 UUID 이전

앨범 사진·티저의 저장 파일명은 표시 순서와 독립적인 UUID다. 기존 `album_photos`와
`album_teasers`의 URL 컬럼으로 관리하며 테이블/컬럼 추가는 없다.
앨범 커버, 멤버 프로필, 일정 포스터는 이 이전 대상에 포함하지 않는다.

회귀 테스트는 실제 업로드·삭제 라우트와 이미지 변환을 실행하고 DB/S3 입출력만 대역으로 처리한다.
삭제·순서 압축 후 재업로드, 동일 번호의 티저 이미지/영상, 티저 자동 순서,
기존 URL 이전 계획과 재실행/충돌 검사를 포함한 10개 테스트다.

```bash
docker compose exec -T fromlog-backend npm run test:media
```

이전 도구는 `backend/scripts/migrate-album-media-ids.mjs`다. 프로젝트 루트에서
별도의 비공개 백업 디렉터리를 사용한다. 아래는 2026-09-05 실행에 사용한 디렉터리이며,
새 이전 계획을 만들 때는 새 경로를 사용한다. 기존 snapshot/manifest는 덮어쓰지 않는다.

```bash
# plan → copy → apply → verify 순으로, 각 명령이 성공한 뒤 다음 단계 실행
docker compose run --rm --no-deps -T --user "$(id -u):$(id -g)" \
  --entrypoint node \
  -v /docker/fromlog/backups/album-media-uuid-20260905:/migration \
  fromlog-backend scripts/migrate-album-media-ids.mjs plan /migration
```

- `plan`: DB 행·멤버 태그를 `snapshot.json`에 백업하고, 이전 전후 URL과 S3 객체 정보(ETag·크기)를 `manifest.json`에 기록한다. 모든 원본의 존재와 대상 경로 미사용을 확인한다.
- `copy`: 새 UUID 경로로 복사하고 원본/복사본 SHA-256을 비교한다. `copied.json`에 검증 결과를 저장하여 중단 후 재개할 수 있다. 원본 파일은 삭제하지 않는다.
- `apply`: 모든 복사본을 확인하고 URL 컬럼만 한 트랜잭션에서 변경한다. 계획 이후 URL이나 앨범 폴더가 바뀌었으면 중단한다. 캐시 무효화와 활동 로그를 기록한다.
- `verify`: 새 파일 전체 SHA-256, 전환된 URL, ID·표시 순서·컨셉·크기 등 기존 메타데이터와 멤버 태그 보존을 검증한다.
- `rollback`: 위 명령의 `plan`을 `rollback`으로 바꾼다. 보존된 원본의 SHA-256을 확인한 뒤 DB URL만 복구한다. 이후 편집으로 URL이 달라진 행은 덮어쓰지 않고 중단한다. 파일 삭제는 수행하지 않는다.

동일 백업 디렉터리에 여러 실행을 동시에 시작하지 않는다. 이전 중에는 해당 앨범의 편집·삭제를 피한다.
`backups/`는 Git에서 제외되며 백업 파일은 비공개로 보관한다.
환경 변수는 Compose의 `env_file` 처리를 사용한다. `.env`를 `docker run --env-file`에 직접
넘기면 따옴표 처리 차이로 인증이 실패할 수 있다.

2026-09-05 운영 이전 완료: 컨셉 포토 **590건**, 티저 **13건**(영상 2개 포함),
스토리지 객체 **1,811개 / 3,184,814,792바이트**. 전환 후 전체 SHA-256과 DB 메타데이터·멤버 태그 검증 통과.
기존 파일은 모두 보존했으며 자동 정리하지 않는다. 백업은 위 경로의 snapshot/manifest/copied/apply/verified JSON에 있다.
백엔드와 DB 변경은 운영에 반영되었다. 관리자 표시 순서 안내 문구는 dev에서 확인하며 프론트 prod 배포는 별도다.

## 서빙 구조 (프로덕션/개발 병행)

| 도메인 | 컨테이너 | 내용 |
|--------|---------|------|
| `fromlog.caadiq.co.kr` | `fromlog-frontend-prod` | **프로덕션** — `vite build` 결과물을 nginx 정적 서빙 |
| `dev.fromlog.caadiq.co.kr` | `fromlog-frontend` | **개발** — Vite watch, 소스 수정 즉시 반영 (HMR) |

두 컨테이너는 같은 `frontend/` 소스를 사용한다. dev는 마운트된 소스를 실시간으로,
프로덕션은 **이미지 빌드 시점의 스냅샷**을 서빙한다.

### 프로덕션 배포 (프론트엔드)
dev에서 확인이 끝난 뒤 이 한 줄이면 반영된다:
```bash
cd /docker/fromlog && docker compose up -d --build fromlog-frontend-prod
```
- `frontend/Dockerfile.prod` — node 빌드 스테이지 → nginx 정적 서빙
- `frontend/nginx.conf` — SPA 폴백, `/api`·`/docs` → 백엔드 프록시, `/assets` 장기 캐시
- 백엔드는 볼륨 마운트 + watch라 프론트 배포와 무관하게 즉시 반영됨

## 개발 모드

### 실행
```bash
cd /docker/fromlog
docker compose up -d --build
```

### 컨테이너 구성
| 컨테이너 | 포트 | 설명 |
|---------|------|------|
| `fromlog-frontend` | 80 | Vite 개발 서버, HMR 지원 (dev.fromlog) |
| `fromlog-frontend-prod` | 80 | nginx 프로덕션 서빙 (fromlog) |
| `fromlog-backend` | 80 | Fastify API, --watch 모드 |
| `fromlog-meilisearch` | 7700 | 검색 엔진 |
| `fromlog-redis` | 6379 | 캐시 |

- dev는 Vite가, 프로덕션은 nginx가 `/api`, `/docs` 요청을 백엔드로 프록시

### 로그 확인
```bash
# 전체 로그
docker compose logs -f

# 백엔드만
docker compose logs -f fromlog-backend

# 프론트엔드만
docker compose logs -f fromlog-frontend
```

### 코드 수정
- `frontend/`, `backend/` 폴더가 컨테이너에 마운트됨
- `node_modules`도 호스트 폴더에 직접 설치됨
- 코드 수정 시 자동 반영 (HMR, watch)

### 재시작
```bash
# 백엔드만 재시작
docker compose restart fromlog-backend

# 프론트엔드만 재시작
docker compose restart fromlog-frontend

# 전체 재시작
docker compose restart
```

---

## 배포 모드 전환

### 1. Dockerfile 수정

**backend/Dockerfile:**
```dockerfile
# 개발 모드 주석처리
# FROM node:20-alpine
# ...

# 배포 모드 주석해제
FROM node:20-alpine
WORKDIR /app
RUN apk add --no-cache ffmpeg
COPY package*.json ./
RUN npm install --production
COPY . .
EXPOSE 3000
CMD ["npm", "start"]
```

**frontend/Dockerfile:**
```dockerfile
# 개발 모드 주석처리
# FROM node:20-alpine
# ...

# 배포 모드 주석해제
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build

FROM nginx:alpine
COPY --from=builder /app/dist /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
```

### 2. 빌드 및 실행
```bash
docker compose up -d --build
```

---

## 환경 변수 (.env)

```env
# 서버
PORT=80

# 데이터베이스
DB_HOST=mariadb
DB_PORT=3306
DB_USER=...
DB_PASSWORD=...
DB_NAME=fromlog

# Redis
REDIS_HOST=fromlog-redis
REDIS_PORT=6379

# Meilisearch
MEILI_HOST=http://fromlog-meilisearch:7700
MEILI_MASTER_KEY=...

# JWT
JWT_SECRET=...

# AWS S3
AWS_ACCESS_KEY_ID=...
AWS_SECRET_ACCESS_KEY=...
AWS_REGION=...
S3_BUCKET=...

# YouTube API
GOOGLE_API_KEY=...   # YouTube Data API v3, 해외 장소 검색(Places API New)
```

---

## Caddy 설정

위치: `/docker/caddy/Caddyfile`

### 프롬로그 사이트 설정
```caddyfile
fromlog.caadiq.co.kr {
    import custom_errors
    reverse_proxy fromlog-frontend-prod:80
}
```

> 구 주소 `fromis9.caadiq.co.kr`은 2026-08 제거됨. 앱도 `apiBaseUrl`을 새 주소로
> 바꿔 발행(code 2093)했으므로 더는 참조하지 않는다.

### 설정 설명
- `import custom_errors`: 공통 에러 페이지 (403, 404, 500, 502, 503)
- `reverse_proxy fromlog-frontend:80`: Docker 네트워크로 프론트엔드 컨테이너에 연결
- 업로드 크기 제한 없음 (Caddy 기본값)

### Caddy 재시작
```bash
docker exec caddy caddy reload --config /etc/caddy/Caddyfile
```

### 네트워크 구조
```
인터넷 → Caddy (:443) → fromlog-frontend-prod (:80) → fromlog-backend (:80)
                                               ↓
                         MariaDB, Redis, Meilisearch (내부 네트워크)
```

---

## 프론트엔드 개발 가이드

### API 클라이언트 구조

```
src/api/
├── index.js          # 전체 export
├── client.js         # api, authApi 헬퍼 (에러 처리, 토큰 주입)
├── public/           # 공개 API (인증 불필요)
│   ├── albums.js     # getAlbums, getAlbumByName, getTrack
│   ├── members.js    # getMembers
│   └── schedules.js  # getSchedules, getSchedule, getCategories
└── admin/            # 관리자 API (인증 필요)
    ├── auth.js       # login, verifyToken
    ├── albums.js     # createAlbum, updateAlbum, deleteAlbum, ...
    ├── bots.js       # getBots, startBot, stopBot, syncBot, getXBot, createXBot, updateXBot, deleteXBot, lookupXProfile
    ├── categories.js # getCategories, createCategory, updateCategory, ...
    ├── members.js    # updateMember
    ├── schedules.js  # getYoutubeInfo, saveYoutube, getXInfo, saveX, ...
    ├── stats.js      # getStats
    └── suggestions.js # getDict, saveDict
```

**client.js 헬퍼:**
```jsx
// 공개 API 헬퍼 (인증 불필요)
import { api } from '@/api/client';

api.get('/albums');
api.post('/schedules/suggestions/save', { query: '검색어' });

// 인증 API 헬퍼 (토큰 자동 주입)
import { authApi } from '@/api/client';

authApi.get('/admin/stats');
authApi.post('/admin/schedules', data);
authApi.put('/admin/albums/1', data);
authApi.del('/admin/schedules/1');
```

**사용 예시:**
```jsx
// 공개 API
import { getSchedules, getSchedule } from '@/api/public/schedules';

// 관리자 API
import * as botsApi from '@/api/admin/bots';
```

### React Query 사용 (데이터 페칭)

데이터 페칭 시 `useEffect` 대신 `useQuery`를 사용합니다.

**이유:**
- `useEffect`는 React StrictMode에서 2번 실행됨 (개발 모드)
- `useQuery`는 자동 캐싱, 중복 요청 방지, 에러/로딩 상태 관리 제공

**예시:**
```jsx
// ❌ Bad - useEffect 사용
const [data, setData] = useState(null);
const [loading, setLoading] = useState(true);

useEffect(() => {
  fetch('/api/data')
    .then(res => res.json())
    .then(data => setData(data))
    .finally(() => setLoading(false));
}, []);

// ✅ Good - useQuery 사용
import { useQuery } from '@tanstack/react-query';

const { data, isLoading } = useQuery({
  queryKey: ['data'],
  queryFn: () => fetch('/api/data').then(res => res.json()),
});
```

**캐시 무효화:**
```jsx
import { useQueryClient } from '@tanstack/react-query';

const queryClient = useQueryClient();

// 특정 쿼리 무효화
queryClient.invalidateQueries({ queryKey: ['schedules'] });

// 모든 쿼리 무효화
queryClient.invalidateQueries();
```

---

## Flutter 월별 일정 응답 순서 보장

2026-09-06 F05 수정. `ScheduleController`는 요청 시작 시 선택한 연·월과 요청 ID를 고정한다.
응답은 그 월의 캐시에만 저장하며, 현재 화면의 목록·로딩·오류는 최신 화면 요청만 갱신한다.
같은 월에서 새로고침을 여러 번 하거나 다른 달로 갔다 돌아와도 먼저 시작한 요청이 최신 데이터를 덮어쓰지 않는다.

달력 미리 불러오기도 월별 요청 ID를 공유한다. 해당 월을 이미 불러오는 중이면 중복 요청을 생략하고,
미리 불러오기 이후 시작한 화면 요청을 더 최신으로 취급한다. 배경 응답은 현재 화면의 오류를 지우지 않는다.
월 이동 직후에는 해당 월의 캐시 또는 빈 목록을 사용해 이전 월의 일정이 잠시 표시되지 않도록 한다.
Provider 초기화/종료 시 기존 요청을 무효화하고 늦은 응답의 상태 접근을 막는다.

```bash
cd /docker/fromlog/app
flutter test --no-pub test/schedule_controller_test.dart --reporter expanded
flutter analyze --no-pub
```

회귀 테스트 12개는 실제 Riverpod 컨트롤러와 Dio 응답 처리를 사용하며 HTTP 어댑터만 대역으로 바꾼다.
응답 역전, 오래된 오류, 같은 달 새로고침, 달력 미리 불러오기 경쟁/중복, 날짜 선택, 월 왕복,
캐시 없는 월 이동, Provider 재생성/종료를 확인한다. 실제 서버 요청은 보내지 않는다.
변경 파일 분석은 문제 0건이며, 전체 분석에는 기존 파일의 info 수준 지적 10건이 남아 있다.
기기에서의 수동 화면 조작은 이 검증에 포함하지 않는다.

2026-09-06 Android arm64 릴리스 빌드 및 Otto 발행 완료: `2.0.0+126` (versionCode `2126`).

## Flutter 검색 응답 순서 보장

2026-09-06 F06 수정. `ScheduleSearchController`는 검색 실행·빈 검색어·초기화·Provider 종료/초기화 시
요청 번호를 변경한다. 검색과 더 보기 응답은 자신이 시작된 검색 번호가 여전히 유효할 때만
목록·offset·hasMore·로딩·오류를 갱신한다. 같은 검색어를 연속 실행해도 최신 요청을 기준으로 한다.
첫 페이지 로딩 중에는 더 보기를 막고, 추가 페이지 실패 시 같은 offset으로 재시도할 수 있다.

`SuggestionController`도 독립적인 요청 번호로 추천 검색어를 보호한다. 입력 변경 즉시 기존 추천을
비우고 이전 응답을 무효화한다. 화면의 200ms 디바운스 타이머는 입력 지우기·검색 실행·추천 화면
닫기·검색 종료 시 취소한다. 네트워크 요청 자체를 취소하는 방식은 아니며 늦은 응답을 무시한다.

```bash
cd /docker/fromlog/app
flutter test --no-pub test/schedule_search_controller_test.dart \
  test/schedule_search_view_test.dart test/schedule_controller_test.dart --reporter expanded
flutter analyze --no-pub
```

검색 컨트롤러 16개 + 실제 `ScheduleView` 위젯 테스트 3개 + 월별 일정 회귀 12개 = **31개 통과**.
HTTP 어댑터만 대역으로 바꿔 성공/실패 응답 순서를 제어한다. 검색어 전환·같은 검색어 재검색·초기화,
이전 추가 페이지의 성공/실패·페이지 중복 방지·실패 재시도·추천 검색어 경쟁·Provider 재생성/종료와
실제 화면의 디바운스 중 입력 변경/지우기/검색 실행을 검증한다.
변경 파일의 분석은 문제 0건이며 앱 전체의 기존 info 수준 지적 10건은 별도다.
실제 휴대폰의 수동 조작 검증은 포함하지 않았다.

웹 `useSuggestions`의 유사한 응답 순서 문제는 소스 확인만 했으며, 이번 앱 수정 범위에 포함하지 않았다.

2026-09-06 Android arm64 릴리스 빌드 및 Otto 발행 완료: `2.0.0+127` (versionCode `2127`).
업데이트 조회 응답과 로컬 APK의 SHA-256 일치를 확인했다.

## Flutter 업데이트 확인 시간 제한

2026-09-06 F07 수정. `UpdateService.checkForUpdate()`의 HTTP 요청과 응답 본문 수신에
5초 제한(`checkTimeout`)을 적용한다. 완료/실패/시간 초과 모두 전용 HTTP 클라이언트를 닫는다.
시간 초과 예외는 기존 `SplashGate`의 실패 처리로 전달되어 네이티브 스플래시를 제거하고 홈으로 이동한다.
제한은 업데이트 확인 요청에만 적용하며, 정상 응답으로 받은 강제 업데이트 다이얼로그에는 적용하지 않는다.
타임아웃 후 늦게 온 응답도 다이얼로그를 다시 띄우지 않는다.

```bash
cd /docker/fromlog/app
flutter test --no-pub test/update_startup_test.dart --reporter expanded
flutter analyze --no-pub
```

실제 `SplashGate`·GoRouter·업데이트 다이얼로그와 HTTP 대역을 사용한 위젯 테스트 5개 통과:
무응답 서버의 5초 제한 및 늦은 응답 무시, HTTP 204/500 진입, 강제 업데이트 진입 차단 유지,
선택 업데이트 닫기 후 홈 진입. 실제 Otto 장애를 일으키거나 휴대폰에서 수동 검증한 것은 아니다.
변경 파일 분석 문제 0건이며, 전체 분석의 기존 info 지적 10건은 별도다.

2026-09-06 Android arm64 릴리스 `2.0.0+128` (versionCode `2128`) Otto 발행 완료.
업데이트 조회와 APK SHA-256 일치를 확인했다.

## 수집 큐 등록 재시도

2026-09-06 F04 수정. `bot_pending_schedules.created_schedule_id`를 등록 시작 시점부터 사용한다.
스키마 변경은 없다. 한 큐 항목에서 새 일정은 최대 한 번 생성한다.

1. 큐 행을 `SELECT ... FOR UPDATE`로 잠그고 일정 생성과 큐 ID 연결을 같은 트랜잭션으로 커밋한다.
2. 다음 트랜잭션에서 큐/일정 행을 다시 잠그고 포스터 업로드·`images` 저장·포스터 연결·등록 완료를 수행한다.
3. 2단계가 실패하면 일정과 큐 연결은 유지되고 이미지 DB 변경만 롤백된다. 다음 요청은 기존 일정 ID로 2단계부터 재개한다. 완료된 항목 재요청은 같은 ID만 반환한다.

재시도는 미완료 포스터 처리 및 검색 반영에 적용된다. 기존 일정 제목·날짜·분류 등은 일정 관리에서 수정한다.
포스터 없이 재시도해도 등록을 완료할 수 있다. 등록 시작 후에는 무시를 차단하며,
DC봇의 미정 날짜 갱신/중복 행 제거도 `created_schedule_id IS NULL`인 미등록 행만 대상으로 한다.
잠금은 해당 큐/일정에 한정되지만 포스터 S3 I/O 동안 유지되므로 같은 항목의 동시 요청은 대기할 수 있다.

큐 포스터는 변환 형식과 일치하는 UUID `.webp` 파일명을 사용한다.
실패한 시도의 S3 객체는 DB에서 참조되지 않은 채 남을 수 있으며 자동 삭제하지 않는다.
DB 커밋 응답 유실 시 실제 커밋 여부가 불확실하므로 오류만 보고 파일을 지우지 않는다.
기존 실패로 큐 연결이 남지 않았던 과거 일정의 추정 연결/중복 삭제나,
큐를 거치지 않는 직접 생성 요청의 중복 방지는 이번 범위에 포함하지 않는다.

### 수집 큐 통합 테스트

실제 MariaDB/InnoDB와 Fastify multipart 라우트, 이미지 변환을 사용한다.
S3·검색 인덱스 쓰기는 대역으로 처리하며 운영 DB와 네트워크는 사용하지 않는다.
포스터 손상·S3 장애·링크 저장/완료 갱신 DB 오류, 동시 등록 3개, 등록/무시 경쟁,
삭제된 일정, 4개 카테고리 생성, 기존 포스터/제목 보존과 공용 생성 함수, 유튜브 채널 저장·검증·목록 등 23개를 검증한다.

```bash
docker run -d --rm --name fromlog-pending-test-db --network none \
  --tmpfs /var/lib/mysql \
  -e MARIADB_ALLOW_EMPTY_ROOT_PASSWORD=1 \
  -e MARIADB_DATABASE=fromlog_test_pending mariadb:11

# 준비 완료 후 테스트 실행
docker exec fromlog-pending-test-db healthcheck.sh --connect --innodb_initialized
docker run --rm --network container:fromlog-pending-test-db \
  -v "$PWD/backend:/app:ro" -w /app \
  -e JWT_SECRET=pending-tests-only -e PENDING_TEST_HOST=127.0.0.1 \
  --entrypoint npm fromlog-fromlog-backend run test:pending

docker stop fromlog-pending-test-db
```

공유 일정 생성 서비스는 `insert*Schedule(conn, data)`에 DB 쓰기를 모았다.
이 함수는 호출자가 트랜잭션과 커밋 후 검색 동기화를 책임진다.
기존 `create*Schedule(db, meilisearch, data, redis)`는 이전처럼 자체 트랜잭션과 검색 동기화를 수행한다.

## YouTube 봇 동기화

### 동기화 흐름 (syncNewVideos)
1. `fetchRecentUploads()` — Activities API로 최근 업로드 조회 (1 unit).
   **snippet(제목·설명)이 함께 오므로 그대로 반환** — 제목 필터를 추가 API 호출 없이 적용
2. 일정에 등록된 것(`schedule_youtube`) + 이전에 거부된 것(`youtube_skipped_videos`) 제외.
   **일정 생성 봇은 `videos`에만 저장된 영상을 완료로 보지 않는다.** 상세 API/일정 DB 저장이
   실패하면 다음 수집에서 다시 처리한다. 아카이브 저장은 `INSERT IGNORE`로 기존 데이터를 유지한다.
   아카이브 전용 봇(`add_to_schedule=0`)은 이미 저장된 영상의 타입과 최근 업로드의 제목·날짜로
   예정 일정 승격을 다시 시도한다. 승격된 영상은 `schedule_youtube`로 완료를 판정하며,
   매칭되는 예정 일정이 없으면 새 일정을 만들지 않는다. 이 재시도에는 추가 YouTube API 호출이 없다.
3. **제목 필터** — 1의 snippet **title + description**으로 판별 (API 비용 0). 거부분은 스킵 캐시에 기록
   > 워크돌 쇼츠처럼 제목에는 키워드가 없고 설명란 해시태그(#프로미스나인)에만 출연자가
   > 표기되는 채널이 있어 설명란까지 본다. '지원' 같은 흔한 단어를 필터로 쓰면
   > 무관 영상(김지원, 지원 부탁 등)이 걸리므로 필터는 고유 명칭만 사용할 것.
   >
   > 제목·설명란이 **모두 빈 쇼츠**는 `fetchShortsLinkedVideo()`로 폴백 판별한다 —
   > 쇼츠 하단 "이 영상에서" 연결 본편은 Data API에 없어서 쇼츠 페이지 HTML의
   > watchEndpoint + accessibilityText에서 추출한다 (쿼터 소모 없음).
   > ⚠️ 한글 정규화: YouTube API는 제목을 **NFD**로 반환하는데 DB의 필터 문자열은 보통 **NFC**라
   > 그냥 `includes`하면 눈으로 같아 보여도 안 걸린다. 비교는 반드시 `normText()`(NFC + 소문자)를 거칠 것.
4. **쇼츠 판별** — `getVideoDurations()` 배치로 최대 50개를 **1 unit**에 판별.
   거부분은 스킵 캐시에 기록
   > ⚠️ 쇼츠는 **최대 3분**(2024-10 확대)이라 duration만으론 1~3분 쇼츠를 일반 영상으로
   > 오판한다 (2026-07-22 스프 66초·73초 쇼츠 오등록 사고). 3분 초과만 즉시 일반 영상으로
   > 확정하고, 3분 이하는 `youtube.com/shorts/{id}` HEAD 리다이렉트(쇼츠=200, 일반=3xx)로
   > 정확 판별한다 — API 쿼터 소모 없음. 리다이렉트 실패 시 60초 기준 폴백.
   > `{ isShorts, seconds }`를 함께 돌려주므로 `videos.duration`(영상 길이, 초) 저장에
   > 추가 API 호출이 들지 않는다. 쇼츠는 길이가 정보가 못 되어 웹에서 배지를 그리지 않는다.
   > 기존 영상 백필: `node scripts/backfill-duration.mjs --apply` (50개당 1 unit)
5. 필터를 통과한 영상만 `fetchVideoInfo()` (영상당 1 unit) → `saveVideo()` + Meilisearch 동기화

### 수집 실패 재시도 회귀 테스트

```bash
docker compose exec -T fromlog-backend npm run test:youtube
```

`backend/test/youtube-retry.test.js`는 실제 봇·API 응답 처리·트랜잭션 코드를 실행하며
외부 HTTP와 DB 입출력은 대역으로 처리한다. 운영 API/DB에는 쓰지 않는다.
상세 조회 예외/빈 결과, 일정 DB 실패 후 롤백·재시도, 여러 후보 일괄 아카이브 후 실패,
이미 등록/제외된 영상, 제목/쇼츠 필터, 아카이브 전용 봇의 예정 일정 승격 재시도와
매칭 없는 경우를 포함한 8개 테스트다. 실제 MariaDB/Meilisearch 통합 검증은 포함하지 않는다.

2026-09-06 F03 수정: 별도 스키마 변경 없이 위 완료 판정을 적용했다.
재시도 범위는 기존과 같이 Activities API가 반환하는 최근 업로드 **최대 50개**다.
이 범위에 남아 있는 기존 누락 후보도 다음 수집에서 재평가된다. 범위 밖의 과거 누락을
찾아 복구하는 전체 백필은 수행하지 않았다. 검색 인덱스 동기화 실패나 다음 주 예정 일정
생성 실패의 별도 복구는 이번 변경 범위에 포함하지 않는다.

### 스킵 캐시 (youtube_skipped_videos) — 할당량 누수 방지
쇼츠 제외/제목 필터로 **거부된 영상은 `schedule_youtube`에 저장되지 않아**, 캐시가 없으면
매 sync마다 "새 영상"으로 판단되어 `videos.list`(영상당 1 unit)로 **영원히 재조회**된다.
(2026-07 실측: 스프 채널 쇼츠 3개 × 1440회/일 = **4,320 units/일 낭비**, 전체의 60%)

- 거부된 video_id를 `youtube_skipped_videos`에 기록해 2단계에서 제외
- 봇의 `title_filters`/`exclude_shorts` 수정 시 해당 채널 레코드를 삭제해 재평가되게 함
  (`PUT /api/admin/youtube-bots/:id`)

### API 할당량
- 일일 할당량: 10,000 units
- 새 영상 없을 때: activities.list **1 unit**만 소비 (평상시 대부분)
- 새 영상 있을 때: 1 + (쇼츠 판별 배치 1) + 통과한 영상 수 units
- **1분 간격 상시 봇 2채널 기준: ~2,880 units/일 (29%)** — 최적화 전 ~7,200 (72%)
- weekly 모드 봇은 본편 시간대와 매일 23:30 확인 외에는 호출 없음

### 폴링 모드 (bot_youtube)

두 가지 모드 중 하나를 선택 — 봇 레코드에 `cron_interval`(분) 또는 `weekly_schedule_config`(JSON) 중 하나가 채워짐.

**상시 폴링 (기본)**
- `cron_interval`이 분 단위로 지정됨. cron: `*/N * * * *`
- 매주 여러 날 업로드하는 채널에 적합 (예: `studio_fromis_9`)

**주간 지정 시간 (weekly)**
- `weekly_schedule_config: { dayOfWeek, startTime, intervalSeconds, durationMinutes }` 
- 주 1회만 특정 요일·시각에 업로드되는 채널용 (예: 워크맨 매주 수 19:00)
- cron: `mm hh * * dayOfWeek` — 시작 시각 1회만 트리거
- 트리거 시 `startWeeklyBurst()`가 `setInterval`로 `intervalSeconds`마다 폴링
- **종료 조건** (둘 중 먼저):
  1. **당일(KST) 게시된 일반 영상** 저장 (stopOnFound) — 백로그(지난 날짜) 영상만
     추가된 경우에는 계속 폴링 (2026-07-08 워크돌 미등록 사고 재발 방지)
  2. `durationMinutes` 경과
- **일일 확인**: 매일 23:30 KST 별도 cron이 작동 중인 주간 봇을 한 번씩 동기화 —
  본편 시간 사이에 올라온 쇼츠와 늦게 올라온 본편을 거둔다. 집중 폴링 중인 봇은 건너뛴다
- 그 외에는 API 호출 없음 → 할당량 최소화
- **임시(예정) 일정 deadline 정리**: 매일 00:05 KST 별도 cron이 전체 유튜브 봇의
  `checkScheduledDeadline`을 실행 — deadline 요일에 전날 임시 일정이 남아 있으면
  삭제 후 다음 주 예정 일정 생성 (weekly 봇은 sync가 주 1회뿐이라 sync 내부
  체크만으로는 실행 기회가 없음)
- `burstTimers` Map에서 봇 ID별 내부 타이머 추적, `stopBot()`에서 같이 정리

두 모드 모두 `MAX_CONSECUTIVE_ERRORS` (기본 10회) 자동 정지 로직이 공통 적용됨.

### 주요 API 함수 (services/youtube/api.js)
| 함수 | YouTube API | 용도 |
|------|-----------|------|
| `fetchRecentVideoIds()` | activities.list (1 unit) | 최근 영상 ID 목록 조회 |
| `fetchVideoInfo()` | videos.list (1 unit) | 단일 영상 상세 정보 |
| `fetchAllVideos()` | playlistItems.list + videos.list | 전체 영상 초기 동기화 |
| `getChannelByHandle()` | channels.list (1 unit) | 핸들로 채널 조회 |
| `getChannelInfo()` | channels.list (1 unit) | 채널 정보 (배너 등) |

---

## 영상 아카이브 (videos)

**쇼츠 정책 두 가지** — 헷갈리기 쉬우니 구분할 것.
- `exclude_shorts`: 쇼츠를 **일정에만** 넣지 않는다. 영상 페이지에는 그대로 쌓인다
- `archive_shorts`(기본 켬): 끄면 쇼츠를 **영상 페이지에도** 담지 않는다.
  풀무원처럼 쇼츠 대부분이 게스트 단독 클립이라 제목·설명으로 가려낼 수 없는 채널용

일정과 분리된 영상 페이지의 데이터원. 봇 sync·백필·수동 등록이 `services/videos.js`의
`archiveVideo()`를 공통으로 사용한다. 봇의 `add_to_schedule = 0`이면 일정은 만들지 않고
영상만 적재한다 (음방 채널이 여기 해당).

**X봇 발견 영상** — 트윗에서 감지된 유튜브 영상 중 봇 미등록 채널 것은 일정과 함께
아카이브에도 적재된다. 채널 기반 분류가 불가능하므로 `classifyMusicTitle()` 제목 판별로
무대(`music`)/기타(`variety`)를 가른다 (관리자 수동 등록의 `inferCategory`도 동일 규칙).

**봇 미등록 채널 과거분 백필** — `backfill-channel.mjs`:
```bash
docker exec fromlog-backend node scripts/backfill-channel.mjs \
  --channel=@musinsatv --match=프로미스나인,이채영 --pages=10 --apply
```
제목+설명란 키워드 매칭, 5인 체제 컷·쇼츠 판별 자동 적용. (MUSINSA TV 성수기 134건이 이 방식)

**5인 체제 컷** — 아카이브는 5인 체제(2025-01-26) 이후 콘텐츠만 담는다.
`archiveVideo()`가 `ARCHIVE_MIN_DATE` 이전 업로드를 거부하므로 백필을 다시 돌려도
과거 영상이 재유입되지 않는다. 컷 이후 업로드됐지만 8인 무대인 2024 가요대제전 같은
예외는 `cleanup-5member-era.mjs`로 정리했다 (비공개 영상·쇼츠 오판 교정 포함).

### 카테고리 판별 (services/videoCategory.js)

카테고리는 기본적으로 봇의 `video_category`를 따르지만, **`music`(무대 · 퍼포먼스)일 때만** 제목으로
한 번 더 거른다. 음방·직캠 채널은 무대뿐 아니라 자체 예능·라디오·챌린지도 올리기 때문에
채널만 보고 넣으면 「더 시즌즈」 토크 같은 예능이 음방에 섞인다.

예능 키워드를 빼는 블랙리스트는 코너가 새로 생길 때마다 새므로, **무대로 볼 근거가 있을
때만 음방으로 인정**하는 방향으로 판별한다. `classifyMusicTitle()`의 순서:

1. **예능 확정 키워드** — 비하인드·챌린지·셀프캠·포토이즘, 그리고 노래는 부르지만 무대가
   아닌 라이브·라디오 코너(리무진서비스, 아이돌라디오, 잇츠라이브, 초대석) → `variety`
2. **곡명 사전 매칭** (`album_tracks`, 10분 캐시) → `music`
   무대·직캠·라이브는 예외 없이 제목에 곡명이 있고 예능은 없다.
3. **무대 표기 키워드** — 직캠·fancam·릴레이댄스·교차편집·안무 영상·1위·앵콜·모아보기(.zip) → `music`
   > `무대`는 단독으로 쓰지 않는다 — "무대 찢고" 같은 비유 표현이 걸린다(2026-08 풀무원 예능 오분류).
   > 실제 무대 영상은 곡명·직캠·제목 구조로 이미 잡히므로 `컴백 무대`·`무대 영상` 같은 복합어만 본다.
4. **제목 구조** — `fromis_9 - 곡명 [프로그램]` 또는 `곡명 - fromis_9` → `music`
   곡명 사전에 없는 커버곡·축제 무대(8282, 짧은 치마)를 여기서 건진다. 프로그램명
   (엠카운트다운 등)을 키워드로 쓰면 그 채널의 예능이 다시 딸려오므로 형식으로만 본다.
5. 아무것도 안 걸리면 `variety`

곡명 대조 시 주의점:
- **NFKC 정규화** — 전각 `＃menow`, 장식 유니코드(`𝑶𝑶𝑻𝑴`)를 일반 문자로 되돌린다
- **단어 경계 검사** — `fromis_9` 안의 곡 `from`, `HERE WE GO` 안의 곡 `WE GO` 같은
  우연한 부분 일치를 막는다. 앞쪽은 공백을 건너뛴 문자가 단어 문자면 탈락시키고,
  뒤쪽은 문자 종류가 바뀔 때만 허용한다(`Vitamin ME까지`는 통과)

앨범 수록곡을 추가·수정했다면 `clearSongCache()`로 캐시를 비운다.

### 재분류 스크립트

판별 규칙을 고친 뒤 기존 데이터에 반영할 때:

```bash
docker exec fromlog-backend node scripts/reclassify-music.mjs          # dry run
docker exec fromlog-backend node scripts/reclassify-music.mjs --apply  # 반영
```

---

## 행사 (Event)

`schedule_categories`의 "행사" 카테고리(id=11)로 일반 일정과 분리된 상세 테이블(`schedule_event`)을 가짐. 세부 타입(`subtype`)으로 폼/UI를 분기.

### 세부 타입
| slug | label | 현재 사용 필드 |
|------|-------|---------------|
| `university` | 학교 축제 | `school_name`, venue(카카오맵), 멤버, 포스터 다중, URL 다중 |

추가 세부 타입을 도입할 때는 1) `frontend/src/pages/pc/admin/schedules/form/event/index.jsx` 의 `SUBTYPES` 상수에 추가, 2) 필요 시 `schedule_event` 컬럼 확장 (또는 `details JSON`), 3) `routes/admin/events.js`의 `VALID_SUBTYPES`, 4) 상세 페이지 섹션(`EventSection`, `MobileEventSection`)에 분기 추가.

### 장소 관리
- `event_venues` 테이블에 `name`/`address`/`road_address`/`lat`/`lng`/`kakao_id` 저장
- 카카오맵 검색은 기존 `/api/admin/kakao/places` 엔드포인트 재사용 (콘서트와 동일)
- 해외 장소는 `/api/admin/google/places`가 Places API (New)를 호출하고 기존 `results` 형식으로 변환한다. 요청 필드에 따라 요금이 달라지므로 화면에 쓰는 필드만 받는다
- `kakao_id` 기준 upsert — 같은 장소가 여러 행사에서 쓰여도 row는 1개

### 포스터 업로드 경로
S3: `event/{scheduleId}/poster/{original|medium_800|thumb_400}/{파일명}`
`services/image.js` 의 `uploadEventPoster(scheduleId, filename, buffer)` 사용.

### Meilisearch 검색 지원
- `source_name`에 `school_name`이 들어가 Meilisearch 검색 가능
- 부분 입력 대응: `resolveSchoolNames(db, query)` 가 `schedule_event` 테이블에서 LIKE로 부분 일치 학교명을 찾아 검색 쿼리를 확장 (예: "인천대" → "인천대학교" 쿼리 추가). 멤버 별명 확장과 동일한 패턴.

---

## X 봇 / FxTwitter

X 봇은 인증 없이 FxTwitter 공개 JSON API v2를 조회합니다. 최근 글은 계정별 설정 주기에 맞춰 `/2/profile/{handle}/statuses`에서 조회하며, 초기 전체 동기화는 응답의 다음 페이지 커서를 따라갑니다. 프로필 조회는 `/2/profile/{handle}`, 수동 등록과 과거 재게시 복구는 `/2/status/{id}`를 사용합니다.

최근 글 조회가 404나 5xx로 실패하면 같은 주소에 `with_replies=1`을 붙인 답글 포함 타임라인을 즉시 한 번 더 조회합니다(`fetchTweets`). 이때 다른 계정에 남긴 답글은 제외하고 자기 글에 이어 쓴 스레드는 유지합니다. 429·타임아웃에는 추가 요청을 보내지 않습니다. 둘 다 실패하면 기본 타임라인 오류로 재시도 정책을 적용하고 우회 오류는 진단의 `causes`에 남깁니다. 초기 전체 동기화는 두 타임라인의 커서가 달라 우회를 사용하지 않습니다.

일정은 원문 ID를 기준으로 중복을 검사합니다. 재게시 포함 옵션과 본문 키워드 필터를 적용하고 게시글 시각을 한국 시간으로 저장합니다. 재게시를 포함할 때는 FxTwitter에서 제공하는 원글 작성 시각을 사용합니다. 고정 여부 표시가 제공되지 않는 글은 일반 글과 같은 기준으로 처리합니다. 장애 진단에는 서비스명 `fxtwitter`와 요청 경로가 기록됩니다.

---

## 활동 로그 시스템

관리자/봇의 모든 활동을 `logs` 테이블에 기록하고 관리자 페이지에서 조회.

### 로그 기록 방법

```js
import { logActivity } from '../utils/log.js';

// fire-and-forget: 로그 실패가 비즈니스 로직에 영향 주지 않음
logActivity(db, {
  actor: 'admin',              // "admin" 또는 봇 ID ("youtube-3", "x-1")
  action: 'create',            // create, update, delete, upload, start, stop, sync_complete, error
  category: 'album',           // album, schedule, member, bot, category, dict, concert, sync
  targetType: 'album',         // 대상 타입 (optional)
  targetId: 12,                // 대상 DB ID, 정수만 (optional). 유튜브 영상 ID 같은 문자열은 details에 넣는다
  summary: '앨범 생성: 제목',   // 한 줄 요약
  details: { key: 'value' },   // 추가 정보 JSON (optional)
});
```

### 새 기능 추가 시
로그는 자동 수집이 아니므로, 새로운 라우트나 기능을 추가할 때 `logActivity` 호출을 직접 넣어야 합니다.

### 로그 대상
- **관리자 라우트**: 앨범/일정/멤버/봇/카테고리/사전/콘서트 CRUD
- **봇 스케줄러**: 동기화 완료(addedCount > 0), 동기화 에러
- **봇 서비스**: YouTube 영상 추가, X 트윗 추가

---

## 유용한 명령어

```bash
# 컨테이너 상태 확인
docker compose ps

# 완전 재시작
docker compose down && docker compose up -d --build

# Meilisearch 동기화
curl -X POST https://fromlog.caadiq.co.kr/api/schedules/sync-search \
  -H "Authorization: Bearer <token>"

# Redis 확인 (SCAN 사용 권장)
docker exec fromlog-redis redis-cli SCAN 0 MATCH "*" COUNT 100
```

## 쓰기 후 캐시 무효화

React Query 기본값이 `staleTime: 5분` · `refetchOnWindowFocus: false`(`frontend/src/main.jsx`)라,
어느 화면에서 데이터를 바꾼 뒤 다른 화면으로 **이동만 하면 최대 5분간 낡은 캐시**를 본다.

종전에는 폼이 `sessionStorage`에 토스트를 넣고 목록으로 이동하면, 목록이 그 토스트를 보고
`['adminSchedules']`만 무효화했다(`Schedules.jsx`). 두 가지가 샜다.

1. 토스트를 안 쓰는 경로(수집 큐 등록 후 '← 일정 관리')는 **아무도 무효화하지 않았다**
2. 토스트를 쓰더라도 공개 달력·일정 상세·검색 결과는 낡은 채였다.
   특히 상세(`['schedule', id]`)는 **수정 폼의 초기값**이라, 고친 직후 다시 열면 수정 전 값이
   채워지고 그대로 저장하면 방금 수정이 되돌아갔다

그래서 무효화는 화면 이동이 아니라 **쓰기가 일어난 자리**에 붙인다.
일정을 건드렸으면 `frontend/src/utils/invalidate.js`의 헬퍼를 부르면 된다.

```js
import { invalidateSchedules } from '@/utils';

const queryClient = useQueryClient();
// ... 저장/삭제 성공 직후, navigate 전에
invalidateSchedules(queryClient);
```

접두사로 걸리므로 연·월이나 id를 몰라도 되고, 관리자 목록·공개 달력·상세·검색이 한 번에 갱신된다.

### 서버 캐시도 같이 봐야 한다

월별 일정은 Redis에도 캐시된다(`schedule:monthly:*`, TTL 60초). 무효화는
`syncScheduleById(meilisearch, db, id, redis)`의 **네 번째 인자 redis가 있을 때만** 동작한다
(`services/meilisearch/index.js`의 `invalidateMonthlyCache`). redis를 빼먹으면 프론트가 다시
요청해도 서버가 낡은 JSON을 그대로 돌려준다 — 실제로 수집 큐 등록 경로가 그랬다.
새 생성 경로를 만들 때 **redis를 반드시 넘길 것**.

### YouTube 필터·중복 처리 정책 (2026-09-18)

- 배포 전 `backend/sql/youtube-filter-policy.sql`을 MariaDB에 적용한다(재실행 가능). 새 필드는 `description_filters`, `filter_mode`, `min_duration_seconds`이며 `youtube_bot_processed`는 일정 존재 여부와 별도로 봇의 후속 처리 완료를 기록한다.
- 새 봇은 `split`: 제목 키워드는 제목만, 설명 키워드는 설명만 검사한다. 한 필드 안은 OR, 두 필드 사이는 AND. 기존 봇은 `legacy`로 제목+설명 OR 및 연결 본편 폴백을 유지한다. 관리자 화면에서 제목/설명 필터를 변경하거나 전환 버튼을 누르면 `split`으로 바뀐다.
- 최소 길이는 일반 영상에만 적용한다. 쇼츠 설정은 독립적이며, 길이 0/미조회는 제외 캐시에 넣지 않고 재시도한다. 필터/길이 미달 영상은 X 링크 경로에서 별도 수집될 수 있다.
- X는 관리 채널도 일정·아카이브를 수집한다. 구 `exclude_managed_channels`는 더 이상 수집을 막지 않는다. 이미 저장된 트윗도 미완료 YouTube 링크를 다시 확인한다.
- 채널별 MariaDB advisory lock으로 X/YouTube 동시 쓰기를 직렬화한다. 잠금 대기 작업은 프로세스 내 3개로 제한하여 DB 풀을 고갈시키지 않는다. 영상 ID UNIQUE와 예정 존재 확인을 함께 사용한다.
- 봇은 X가 먼저 등록한 영상도 아카이브 저장, 중복 예정 정리, 다음 예정 생성, 검색 갱신을 수행한 뒤 완료를 기록한다. 필터와 길이를 통과한 당일 일반 영상만 주간 수집 종료 조건이다. 설정 변경 시 제외·완료 기록을 비워 재평가한다.
- 회차는 저장된 본편 제목의 EP.1/EP1/Episode 1/1화/제1화/1회 등을 읽는다. `episodeMatch`와 제목 필터·최소 길이로 범위를 좁히고 명시된 시즌을 분리한다. 영상 수 및 `episodeOffset`은 사용하지 않는다. 최신 대상 회차가 모호하면 번호 없는 `(예정)` 제목을 만든다.
- 회귀 검증: `cd backend && npm run test:youtube`.
- 이번 방판소녀들 보정: `node scripts/repair-bangpan-20260917.mjs`로 미리보기, `--apply`로 적용. 변경 전 스냅샷은 `backend/backups/`에 보관한다. 제목 `방판소녀들 시즌2`, 최소 300초, 본편 `Am4EJN0uF3Q`(EP.02), 9/24 예정 EP.3. 예고편 일정은 별도 유지한다.

### 앱 YouTube 플레이어 외부 링크 처리 (2026-09-19)

공통 `YoutubeController`에서 HTML을 로드하기 전에 `NavigationDelegate`를 등록한다. 플레이어의 제목·YouTube에서 보기·채널 링크는 웹뷰 이동을 막고 `url_launcher`의 `externalNonBrowserApplication`으로 연다. 앱 실행 실패 시 `externalApplication`으로 외부 브라우저를 사용한다. 임베드(`/embed/`), IFrame API, 재생 리소스 및 초기 문서는 그대로 허용한다. 외부 이동 전 플레이어를 일시정지하며 중복 실행 요청을 방지한다.

- 적용 범위: 일정 상세, 앨범 트랙, 응원법 등 공통 플레이어 사용 화면.
- 검증: `flutter test --no-pub test/youtube_links_test.dart`(6개), `flutter analyze --no-pub lib/widgets/youtube test/youtube_links_test.dart`.
- Android 확인 항목: 제목/채널/YouTube 로고 탭 → 외부 앱, 앱 미설치 시 외부 브라우저, 복귀 후 플레이어 유지, 재생·탐색·전체화면 정상 동작. 실기기 탭 검증은 별도 필요하다.
- APK 빌드: `flutter build apk --release --no-pub --target-platform android-arm64 --build-name=2.0.0 --build-number=2131`. 앱 코드 변경이므로 기존 설치본에는 APK 업데이트가 필요하다.

2026-09-19 Otto 발행 완료: `2.0.0+131`(Android versionCode `2131`). `otto-publish`로 arm64 split APK를 빌드·등록했고, 이전 버전 조회 200/현재 버전 조회 204 및 다운로드 APK의 SHA-256 일치를 확인했다. 휴대폰에서 앱을 다시 실행하면 업데이트 안내가 표시된다.

### 모바일 관리자 로그인·홈 (2026-09-23)

- 1100px 미만에서 `/admin`과 `/admin/dashboard`만 모바일 전용 레이아웃으로 표시한다. PC와 나머지 관리자 URL은 기존 페이지를 유지한다. 앱 변경 없음.
- 로그인은 기존 비밀번호/Google 인증·세션 저장을 재사용한다. Google 버튼은 모바일 컨테이너 폭에 맞춘다.
- 홈: 실제 대기 건수(`/admin/pending/count`), 전체 등록 일정(`/stats`), 최근 활동 4건(`/admin/logs`)과 빈 상태·조회 오류 표시. 별도 새로고침 버튼은 두지 않는다.
- 하단 네비게이션 없이 상단 메뉴 버튼으로 사이드 메뉴를 연다. 왼쪽 슬라이드 애니메이션(열기 240ms/닫기 180ms)을 적용하고 동작 줄이기 설정에서는 생략한다. Escape·배경·브라우저 뒤로가기로 닫을 수 있고, 로그아웃 시 관리자 쿼리 캐시를 제거한다. 사이트로 이동은 홈 본문 대신 사이드 메뉴 하단에 배치한다.
- 일정·큐·고정 링크·로그·테마·영상·봇 메뉴는 현재 기존 PC 관리 화면으로 연결됨을 표시한다. 큐 목록 및 등록 폼 모바일화, 포스터 다이얼로그는 후속 범위다. 큐에 카테고리 탭/필터/배지를 넣지 않는 사용자 합의 유지.
- 검증: dev 브라우저의 모의 API 응답으로 로그인 성공/실패·비밀번호 표시·세션 만료·새로고침·로그아웃·320/390px 폭·빈 목록·조회 오류·긴 로그·메뉴 이동/뒤로가기 확인. 실제 Google 계정 로그인과 실제 관리자 비밀번호 제출은 수행하지 않는다.
- dev에서 먼저 검토하며 운영 프론트엔드 배포는 별도 반영 요청 후 진행한다.

#### 모바일 관리자 사이드 메뉴·스크롤 수정

- 네이티브 dialog 자체에 유지되는 Web Animations transform 대신, 전체 화면 dialog 내부 패널과 배경에 상태별 CSS 애니메이션을 적용한다. 배경도 같은 시간 동안 페이드하며 패널 퇴장 완료 후 dialog를 닫는다.
- 관리자 홈은 높이 고정 flex 레이아웃으로 헤더와 본문 스크롤을 분리한다. html/body·본문·메뉴 스크롤에 overscroll-behavior:none을 적용해 페이지 전체의 경계 바운스를 차단하고, 다른 페이지로 이동할 때 루트 클래스는 해제한다.
- dev Chromium에서 모의 인증/조회 응답으로 반복 열기·닫기 15회(진입 중 닫기 포함), 배경 중간 투명도, Escape·배경 클릭·뒤로가기, 동작 줄이기 3회, 320px 화면, 본문 스크롤/헤더 위치/경계 CSS와 사이트 이동 후 정리를 확인했다. 실제 휴대폰의 네이티브 바운스는 사용자 기기에서 최종 확인 필요.

### 모바일 수집 큐 목록 (2026-09-23)

- `/admin/schedule/queue`에 모바일 전용 조회 목록을 추가했다. 기존 `GET /admin/pending` 응답을 사용하며 등록·무시·수정 요청은 하지 않는다. 최초 목록 구현 단계의 범위이며, 이후 무시 기능은 아래 후속 변경에서 연결했다. 등록 폼은 후속 작업이다.
- 카테고리 탭·필터·배지 없이 시안의 왼쪽 날짜 박스(월.일/요일), 오른쪽 제목·시간, 하단 무시/검토 후 등록 버튼 배치를 유지한다. 목록 단계이므로 두 버튼은 비활성 상태다. 장소·멤버·설명은 목록에 펼치지 않고 검색 대상으로만 사용한다. 중복 의심, 최신 원문에서 사라짐, 등록 미완료 표시는 유지한다.
- 제목·장소·설명·날짜·멤버 검색, 검색 초기화, 날짜/시간 미정, 빈 큐·검색 결과 없음·조회 오류/재시도 상태를 제공한다.
- `pages/mobile/admin/Layout.jsx`로 홈의 인증 확인·사이드 메뉴·본문 스크롤을 공유한다. 홈/큐 사이드 메뉴의 현재 위치를 표시한다.
- dev Chromium 모의 API 응답으로 목록/검색/빈 상태/오류 복구/긴 제목/320px/메뉴를 확인하고, 변경 요청이 발생하지 않는 것을 검증했다. 프론트엔드 빌드 통과. 운영 배포는 별도 요청 후 진행한다.


#### 수집 큐 날짜·태그 및 무시 처리 후속

- 사용자 최신 요청에 따라 날짜 박스를 60×60px 정사각형으로 변경하고 시간 앞에 카테고리 태그를 복원했다. 카테고리 탭·필터는 추가하지 않는다. 제목과 태그/시간 간격은 4px이다.
- 무시 버튼 → 공통 ConfirmDialog → `POST /admin/pending/:id/dismiss`로 연결한다. 서버 성공 후 목록에서 제거하고 모바일 홈/사이드 메뉴 및 기존 큐 대기 건수·활동 로그 캐시를 갱신한다.
- 처리 중 중복 요청 방지, 실패 시 항목·다이얼로그 유지 및 재시도 지원. 이미 일정이 생성된 항목은 서버 정책과 동일하게 무시 불가. 검토 후 등록 버튼은 여전히 비활성이다.
- dev 브라우저의 모의 응답으로 확인/취소/뒤로가기, 오류·재시도, 성공 후 목록/건수 갱신, 320px과 날짜 박스 크기를 검증한다. 검증 목적으로 실제 대기 일정을 무시하지 않는다.

#### 모바일 큐 정렬 (2026-09-24)

- 검색창 오른쪽 48px 정렬 아이콘을 누르면 공통 CustomSelect의 등록순·날짜순·이름순 옵션을 선택한다. 별도 정렬 줄은 두지 않는다. 기본은 먼저 큐에 들어온 순서(자동 증가 id 오름차순)이며 새로 접속하면 기본값으로 시작한다.
- 날짜순은 날짜·시간 오름차순, 날짜/시간 미정은 같은 비교 범위의 마지막에 표시한다. 이름순은 한국어 자연 정렬을 사용하며 같은 값은 등록순으로 정렬한다.
- 검색 결과에도 선택한 정렬을 적용한다. 서버 응답 배열은 변경하지 않고 모바일 표시 순서만 변경한다. PC 목록 및 API의 정렬은 유지한다.
- dev 모의 API로 등록순·날짜/시간·미정·이름순·검색 조합·320px 드롭다운·새로고침 기본값 검증, 프론트 빌드 통과.

- 모바일 큐 무시 성공 안내는 목록 내 문구 대신 공통 Toast/useToast로 하단에 `일정을 무시했습니다.`를 표시한다. 3초 후 자동으로 사라지고 탭으로 닫을 수 있다. 실패 안내는 확인 다이얼로그에 유지한다. 모의 API로 성공 토스트 표시/자동 닫힘과 기존 무시 흐름을 확인했다.

### 인스타그램 포스터 추가 (2026-09-24)

- 공통 `PosterAddButton`/`PosterAddDialog`: `frontend/src/components/pc/admin/schedule/PosterAddButton.jsx`. 확정 B안은 `docs/design/poster-add-dialog.md` 참고.
- 행사·기타 일정 추가 및 PC 큐 등록에 다중 선택, 콘서트 추가에는 1장 선택으로 연결했다. 콘서트 수정에서 공유하는 `ConcertInfoSection`은 `usePosterDialog` opt-in으로 기존 수정 동작을 유지한다.
- 파일 첨부/인스타그램 링크 탭. 기존 링크 입력값이 있으면 링크 탭에 미리 채운다. 불러온 후보 선택 0장은 `불러오기`, 선택 후 `추가하기 · N장`, URL 수정 시 후보·선택 초기화.
- 파일은 미리보기 후 추가하며 드래그해서 놓기도 지원한다. 로컬 첨부는 JPEG/PNG/WebP/GIF, 파일당 10MB, 한 번에 최대 20장(콘서트 1장).
- 가져온 사진은 게시물 순서로 부모 폼에 첨부된다. 일정 저장 전까지 임시 상태이며, 기존 multipart 업로드 동작을 재사용한다. 공통 `PosterPreviews`의 삭제·좌우 이동 버튼으로 저장 전 포스터 목록을 정리할 수 있다.
- Native dialog로 포커스 및 큐 등록창 위 레이어를 처리한다. 브라우저 뒤로가기 훅은 항상 마운트된 버튼에서 `open` 상태로 호출해 StrictMode 최초 effect 재실행으로 생기는 이중 history 이동을 방지한다. 닫기 시 fetch를 취소하고 늦은 응답은 무시한다.
- 백엔드: `services/instagramPosters.js`, `routes/admin/instagram.js`. API 제한/응답은 `docs/api.md` 참고. 로그인 쿠키, Instagram API 키, Gemini 키가 필요하지 않다. 외부 응답 구조 변경이나 접근 차단 시 파일 첨부로 진행한다.
- 검증: `docker exec fromlog-backend node --test test/instagram-posters.test.js`. 주소/CDN 검증, 캐러셀 순서·중복·영상 제외, 실제 JPEG 변환, 용량/리다이렉트/취소/비이미지 처리, 인증·성공/실패 로그·동시 요청 제한을 검사한다.
- 실제 공개 게시물 읽기 테스트: 인하대 `DcxRlfukV-1` 6장, 건국대 `DdVjOk-k4bd` 4장 다운로드·이미지 변환 성공. 일정·큐 등록 데이터는 변경하지 않았다.
- 브라우저는 실제 다운로드 이미지와 모의 API를 사용해 행사·기타·콘서트·큐 연결, 다중 선택/전체 해제/주소 변경, 파일 fallback, 링크 미리 채우기, 닫기·Back 후 부모 상태 보존, 320px 다이얼로그를 확인했다. 모의 큐 등록 요청에서 선택한 JPEG 파일의 multipart 전달도 검증했다. 모바일 큐의 검토/등록 폼은 아직 후속 작업이다.

### 모바일 큐 검토 후 등록 (2026-09-24)

- `pages/mobile/admin/QueueReview.jsx`: 큐 카드의 검토 후 등록에서 전체 화면 native dialog를 연다. 헤더와 하단 등록 버튼을 고정하고 본문만 스크롤하며 바운스를 차단한다. 기존 날짜·시간·카테고리·장소 검색 컴포넌트를 재사용한다. 달력은 모바일에서 폼 안으로 펼쳐 고정 헤더 뒤로 가려지지 않도록 한다.
- 지원 카테고리는 PC 큐 API와 동일한 행사·기타·예능·유튜브 예정 일정. 콘서트·팬사인회·티켓팅에는 전용 폼 안내를 표시하고 등록을 비활성화한다. 잘못 수집된 카테고리는 변경 가능하다.
- 제목·날짜 필수, 예능 방송사/플랫폼 필수, 대학 축제 학교명 필수. 학교명은 PC와 같은 제목 패턴으로 미리 채운다. 장소·포스터·출처 링크는 행사·기타에 표시한다. 미확정 시간은 null로 저장한다.
- 포스터는 공통 B안 다이얼로그(파일/Instagram), 삭제·순서 변경을 재사용한다. 출처 입력칸에 남은 유효한 링크도 최종 등록에 포함하고, 카테고리를 바꾸면 해당하지 않는 상세 항목은 보내지 않는다.
- `POST /admin/pending/:id/register`의 기존 multipart·트랜잭션·활동 로그를 재사용한다. 성공 시 목록에서 제거하고 큐/홈/메뉴 건수, 일정과 활동 로그 캐시를 갱신하며 토스트를 표시한다.
- 실패 시 입력값·포스터를 유지한다. `createdScheduleId`를 받으면 저장된 일정의 기본값 수정을 잠그고 포스터 재처리·등록 마무리를 제공하며 무시를 차단한다. 등록 중 중복 제출 및 다른 큐 작업도 차단한다. 닫은 뒤에도 이미 시작한 요청 결과는 목록과 토스트에 반영한다.
- 백엔드 시간 처리: payload에서 time 생략 시 수집된 시간을 유지하고, 명시적 null/빈 문자열은 시간 미정으로 저장한다. 통합 테스트에 두 경우를 추가했으며 오래된 행사 테스트 테이블에 누락된 description 컬럼도 실제 구조에 맞췄다.
- 검증: 격리 MariaDB의 pending-register 테스트 17개 통과, 프론트 빌드 성공. 390px/320px 브라우저에서 자동 채움, 장소 선택, 중첩 포스터 창, multipart 파일/링크/시간, 실패 후 마무리, 예능 검증, 미지원 카테고리, Back, 캘린더와 장소 검색 레이아웃을 모의 API로 검증했다. 운영 일정/큐를 테스트 등록하지 않았다.

#### 모바일 검토 폼의 픽커·키보드 가림 방지

- 날짜/시간 공통 픽커에 선택적인 `onOpen(panel)` 콜백과 `data-picker-panel`을 추가했다. PC 등 콜백을 전달하지 않는 화면의 동작은 유지한다.
- 모바일 검토의 `useReviewViewport`는 픽커를 펼친 뒤 본문 스크롤 영역과 비교해 가려지는 만큼만 스크롤한다. 두 픽커를 본문 안에 배치하고, 남은 영역보다 큰 경우 높이를 제한해 픽커 내부에서도 스크롤할 수 있게 한다. ResizeObserver로 달력 크기 변화도 반영한다.
- `visualViewport.height/offsetTop`에 맞춰 전체 화면 다이얼로그의 높이·위치를 갱신하고, focusin/뷰포트 resize·scroll 시 활성 입력칸을 헤더와 고정 하단 버튼 사이로 이동한다. 확대 중에는 다이얼로그 크기를 재설정하지 않는다. 닫을 때 이벤트·observer·예약 프레임·스타일을 정리한다.
- 브라우저 검증: 날짜/시간 픽커 전체 노출, 키보드 영역을 가정한 visualViewport 844→410px 축소 및 offsetTop 이동에서 textarea 노출, 키보드 닫힘 시 높이 복구와 닫기 시 스타일 정리 확인. 실제 안드로이드 소프트 키보드는 자동 테스트에서 실행하지 않았으며 기기 확인이 필요하다.

- 시간 픽커 닫힘 개선: 모바일 검토에서만 `TimePicker inline`으로 높이·위 여백·테두리·투명도를 180ms 동안 함께 줄인다. 기존 투명도/이동만으로 닫을 때 생기던 마지막 레이아웃 점프를 없애고, 닫히는 패널은 자동 스크롤 대상에서 제외한다. 동작 줄이기 설정에서는 즉시 전환한다. 브라우저 프레임별 높이(약 208→196→166→…→0px), 반복 열기/닫기 및 reduced-motion 확인.
- 날짜 픽커도 모바일 검토에서 `inline` 모드를 사용해 시간 픽커와 같은 180ms ease-out 높이·여백·테두리 축소 효과를 적용한다. 달력의 상하 패딩도 함께 줄여 닫힘 끝에 공간이 남았다 사라지지 않도록 했다. 기존 PC 날짜 팝오버는 유지한다. 날짜 선택 후 프레임별 높이 약 334→299→257→…→0px, 반복 열기/닫기, 동작 줄이기 설정과 빌드를 확인했다.

### 인스타그램 본문으로 일정 제목 편집 (2026-09-24)

- 공통 `components/pc/admin/schedule/InstagramTitleButton.jsx`. PC 행사 추가 폼·PC 큐 등록의 행사 카테고리·모바일 큐 검토의 행사 카테고리에서 제목 라벨 오른쪽에 `인스타에서 가져오기`를 표시한다. 기존 일정 수정에는 적용하지 않는다.
- 다이얼로그 입력칸은 인스타그램 주소와 편집 가능한 본문 한 개다. 기존 출처 링크/입력 중인 주소가 있으면 미리 채운다. 본문이 비어 있으면 `가져오기`, 가져왔거나 직접 입력한 내용이 있으면 `입력하기`. URL 수정은 본문을 초기화한다.
- 가져온 본문에서 원하는 제목만 남긴 뒤 적용한다. 제목 줄바꿈/연속 공백은 한 칸으로 정리하고 500자를 초과하면 정리를 안내한다. 실제 일정 저장은 원래 등록 버튼으로 진행하며 학교명·내용·포스터·출처 링크는 이 기능으로 변경하지 않는다.
- 취소/닫기/브라우저 Back은 제목을 변경하지 않는다. 요청 중 중복 실행 차단, 닫을 때 fetch abort와 늦은 응답 무시. 모바일에서는 visualViewport 높이·위치에 맞춰 다이얼로그 크기를 제한한다.
- `POST /admin/instagram/caption`의 embed 본문을 사용하며 사진/AI 요청은 발생하지 않는다. 접근 제한 또는 본문 없는 게시물은 오류 안내 후 직접 작성할 수 있다.
- 검증: 실제 건국대 `DdVjOk-k4bd` 본문에서 일감연 확인. backend Instagram 테스트 9개 통과, 프론트 빌드 성공. 브라우저 모의 API로 PC 추가·PC 큐·320px 모바일의 제목만 적용/취소/URL 초기화/실패와 수동 입력/Back/요청 취소 후 재열기를 확인했다. 운영 일정·큐는 변경하지 않았다. PC 화면 캡처는 실제 dev UI에 예시 폼 값과 검증한 본문을 넣어 촬영했다.
- 모바일 제목 가져오기 버튼은 제목 라벨 줄에서 입력칸 오른쪽으로 이동했다. 공통 버튼의 `iconOnly` 옵션으로 50px 인스타 아이콘 버튼을 표시하고 aria-label/툴팁을 유지한다. PC는 기존 텍스트 버튼을 유지한다. 320px 브라우저에서 입력칸과 아이콘의 정렬·아이콘 전용 표시 및 제목 편집 흐름을 확인했다.
- ERICA `DdSzVfUzIdq` 가져오기 실패는 접근 차단이 아니라 `contextJSON:null`인 단일 사진 HTML embed 미지원이 원인이었다. 포스터는 단일 사진 플래그 확인 후 `EmbeddedMediaImage`를 읽고, 본문은 `/embed/captioned/`의 Caption HTML도 처리한다. 계정명·댓글 안내를 제거하고 줄바꿈·엔티티를 복원한다. 실제 링크에서 본문과 동일 포스터 1장 수신을 확인했으며 건국대·인하대 본문 조회와 기존 캐러셀 파싱(4장·6장)도 확인했다. 관련 백엔드 테스트 10개 통과. 일정·큐·스토리지에는 저장하지 않았다.

### 모바일 일정 목록·삭제 (2026-09-24)

- `/admin/schedule`은 모바일에서 `pages/mobile/admin/Schedules.jsx`로 연결한다. 기존 사이드 메뉴·B안 카드형을 사용하며 카드 본문은 공개 일정 상세(`/schedule/:id`), 하단은 삭제/수정으로 분리한다. 이번 범위는 목록·삭제까지이며 수정 버튼은 비활성, 직접 추가 버튼은 후속 추가 화면과 함께 제공한다. 콘서트·팬사인회·티켓팅의 모바일 등록/수정은 추후 검토한다.
- 월 이동·공통 년월 선택·오늘 월 복귀, 선택한 월 내 제목/출처/날짜 검색, 검색창 옆 아이콘으로 카테고리 필터. 날짜·시간 오름차순, 월만 정해진 일정은 목록 끝에 날짜 미정으로 표시한다. 자동 생일 일정은 상세/삭제 버튼을 제공하지 않는다.
- 기존 인증된 `DELETE /api/schedules/:id` 및 활동 로그를 재사용한다. 공통 ConfirmDialog에서 확인하고, 처리 중 중복 요청/취소를 막는다. 실패 시 목록과 확인창을 유지하며 오류 표시·재시도, 성공 시 캐시에서 제거하고 토스트를 표시한다. 관리자/공개 일정·검색·상세·관리자 통계·최근 로그 캐시를 갱신한다.
- 검증: 프론트 빌드 통과. 실제 dev 화면의 API를 가로채는 브라우저 검사로 검색/필터/월 이동/빈 목록/320px 긴 제목/생일/날짜 미정/삭제 취소·Back/실패 후 재시도/처리 중 잠금/성공·새로고침/비로그인 이동을 확인했다. 실제 일정 삭제는 실행하지 않았다. dev 적용, prod 프론트 배포는 하지 않았다.

- 모바일 일정 카드 하단은 수정(왼쪽, 남은 폭 전체) / 삭제(오른쪽, 72px) 순서로 배치한다. 삭제 버튼 높이는 44px을 유지한다.

### 모바일 관리자 일정의 날짜 탐색 통합 (2026-09-24)

- 월 전체 카드를 기본 표시하던 목록을 일반 모바일 일정 페이지와 같은 날짜 탐색 UI로 변경했다. 상단 월 이동/년월 선택/달력·검색 아이콘, 가로 스크롤 날짜·요일과 카테고리 색상 점, 월별 건수를 표시하는 카테고리 버튼을 제공한다. 기존 아이콘 카테고리 드롭다운은 가로 버튼으로 대체했다.
- 기본 선택은 KST 오늘이며 날짜 선택 시 해당 날짜 카드만 표시한다. 다른 달은 1일, 현재 월로 돌아오면 오늘을 선택한다. 날짜 미정(월 단위) 항목은 해당 월의 별도 구역에 유지한다. 검색 아이콘으로 입력칸을 열며 검색은 선택한 월 전체 대상이고 지우면 선택 날짜로 복귀한다.
- 카드 본문 상세 이동·하단 넓은 수정/72px 삭제 및 기존 삭제 확인/오류 재시도/토스트는 유지한다. 삭제하면 해당 날짜의 건수와 월별 카테고리 건수·점도 함께 갱신된다.
- 일반 일정의 CalendarPanel/YearMonthPanel을 `components/mobile/schedule/CalendarPanels.jsx`로 추출해 두 화면에서 재사용한다. 일반 페이지의 기능·스타일은 유지한다.
- 검증: dev 모바일 브라우저 모의 API로 날짜 변경, 월 경계·년월/달력 선택, 월 전체 검색/지우기, 카테고리, 날짜 미정, 삭제 실패·재시도와 건수 갱신, 320px 긴 제목, 일반 일정 달력 동작 확인. 실제 일정 쓰기 없이 검증했다. 프론트 빌드 통과, prod 배포 없음.

- 모바일 일정 관리 헤더는 관리자 메뉴와 연월 이동·달력·검색을 한 줄로 통합했다. Layout의 선택적 `headerContent`/`flush` 속성을 사용하며 일정 화면의 로고·중복 제목·페이지 바깥 패딩을 제거했다. 날짜 영역은 전체 폭, 카드 내용은 12px 여백을 사용한다. 다른 관리자 화면의 기본 헤더/여백은 유지한다. 320px/390px 화면, 메뉴 열닫, 날짜 탐색·삭제 회귀 및 빌드 확인.
- 스크롤/모션도 일반 일정과 맞췄다. 통합 헤더와 날짜·카테고리 툴바는 고정, 아래 날짜 제목·카드 목록만 독립 스크롤한다. 낮은 화면에서는 펼친 달력 툴바에 최대 높이와 내부 스크롤을 적용해 목록 공간을 남긴다. 날짜 변경 시 목록 스크롤을 초기화한다. 공통 EASE로 달력 높이/투명도 0.3초, 목록 y=8/투명도 0.35초, 최초 툴바/목록 등장 0.5초를 사용한다. 날짜 스트립은 선택 날짜로 부드럽게 이동하며 reduced-motion에서는 즉시 전환한다. 달력 반복 열닫·고정 툴바/목록 스크롤·날짜 전환·축소 모션 브라우저 검증.

- 모바일 관리자 일정 목록의 날짜 제목 옆 오늘 버튼과 선택한 날짜 N건 문구를 제거했다. 검색 결과 건수와 펼친 달력의 오늘 이동은 유지한다.

### 모바일 일정 수정 (2026-09-24)

- `pages/mobile/admin/ScheduleEdit.jsx`: 목록 카드 수정 버튼으로 여는 전체 화면 native dialog. 카테고리는 기존 값을 유지하며 행사(대학 축제/일반)·기타·예능·유튜브를 지원한다. 콘서트/팬사인회/티켓팅/X는 수정 버튼을 숨기고 오른쪽 72px 삭제만 표시, 생일·데뷔·기념일 자동 항목은 직접 수정/삭제하지 않는다.
- 행사/기타는 제목·날짜·시간·설명·장소·출처 링크·포스터를 수정한다. 행사 유형/학교와 인스타 본문을 제목으로 편집하는 공통 버튼도 지원한다. 기존 포스터 ID를 순서대로 보존/삭제/재정렬하며 새 파일은 뒤에 추가한다(기존 API 계약). 공통 포스터 추가 다이얼로그와 미리보기를 재사용하고 총20장 한도에서 추가 버튼을 비활성화한다.
- 예능은 방송사/플랫폼·다시보기 링크·썸네일을 포함한다. 시간·다시보기 링크를 비우면 삭제하며 썸네일 미변경/제거/새 파일 교체를 구분한다. 유튜브는 PC와 동일하게 영상 유형(video/shorts)만 수정하고 기존 영상 제목·날짜를 표시한다.
- 월 단위 날짜 미정 일정은 일자 픽커 대신 예정 월을 변경해 `date_precision`을 보존한다. 기존 API의 행사/기타/예능 GET/PUT 및 유튜브 GET `/schedules/:id`, PUT `/admin/youtube/schedule/:id`를 사용한다. 새로운 백엔드 라우트 없음, 기존 활동 로그 재사용.
- 매번 최신 상세를 불러오고 조회 실패 시 저장을 막으며 재시도를 제공한다. 조회 중 닫은 후 늦게 도착한 응답은 무시한다. 저장 실패 시 입력 유지, 처리 중 버튼과 닫기 잠금, 성공 시 상세/목록/검색/로그 캐시 갱신 및 토스트. 날짜를 변경하면 저장한 날짜 목록으로 이동한다. 키보드·날짜/시간 픽커 가림 방지 훅을 재사용한다.
- 수정창 뒤로가기 history는 상시 마운트된 목록이 관리해 StrictMode의 최초 effect 재실행이 저장 후 목록을 벗어나게 하지 않도록 한다. 포스터/인스타/장소 창은 기존 중첩 다이얼로그 흐름을 사용한다.
- 검증: 프론트 빌드, 모의 API 브라우저에서 네 카테고리 저장 요청(5 PUT: 오류1회 포함), 미지원 버튼 숨김, 상세 조회 오류/재시도, 필수값 검증, 포스터 기존 순서+새 파일·장소/링크/내용 보존, 시간/다시보기 비우기·썸네일 제거, 유튜브 JSON Content-Type/유형, 저장 실패 후 재시도/처리 중 잠금/목록 갱신, 취소·Back·늦은 응답 무시, 320px·월 날짜 미정 확인. 운영 일정 변경 없이 dev에서 검증했다. prod 배포 없음.

- 모바일 관리자 카테고리 필터를 공개 일정과 통일: ID 기반 복수 선택(선택 항목들의 합집합), 같은 항목 재클릭 해제, 마지막 항목 해제 또는 전체 클릭 시 전체 표시. 월별 건수 내림차순·기타 마지막이며 동률은 데이터 등장 순서를 유지한다. `utils/schedule.js`의 `getMonthCategories`를 공개/관리자 양쪽에서 공유한다. 선택 카테고리는 목록·월 전체 검색·날짜/달력 점에 함께 적용하며 선택된 칩 점은 흰색이다. 브라우저에서 순서·복수 선택·개별 해제·전체 복귀 및 빌드 검증.

### PC 수정 폼의 인스타그램 가져오기 (2026-09-24)

- PC 행사 수정(`EventEditForm`)의 제목 라벨 옆에 공통 InstagramTitleButton을 연결했다. 본문을 편집해 제목만 반영하며 기존 설명·학교·출처는 자동 변경하지 않는다.
- PC 행사/기타 수정(`EventEditForm`, `EtcEditForm`)의 포스터 추가를 공통 PosterAddButton으로 변경했다. 파일/인스타 링크 선택, 기존 출처 또는 입력 중 URL 미리 채우기, 후보 선택 후 추가하기 흐름을 사용한다. 신규 포스터 미리보기는 공통 삭제·순서 변경 컴포넌트를 사용하며 기존 포스터 유지 ID와 신규 파일은 기존 multipart PUT 계약으로 전송한다. 기존+신규 합계 20장 및 저장 중 추가 비활성화.
- 프론트 빌드와 dev PC 브라우저의 모의 API로 제목만 적용, 인스타 이미지 가져오기, 기존 포스터 유지/삭제, 신규 파일 전송, 오류 후 입력 보존, 기타 파일 첨부를 확인했다. 운영 일정 변경 및 prod 배포 없음.

### 관리자 일정 카테고리 선택 유지 (2026-09-24)

- PC/모바일 목록은 `useAdminScheduleFilterStore`를 공유하며 선택 카테고리 ID만 탭 단위 sessionStorage에 저장한다. 추가·수정 화면 이동, 저장/취소/뒤로가기, 새로고침 후에도 복수 선택을 유지한다. 공개 일정의 필터와 분리했으며 전체 버튼 또는 개별 선택 해제로 초기화한다. 날짜·검색 상태의 기존 동작은 변경하지 않는다.
- dev 모의 API 브라우저 검증: PC 추가 화면/뒤로가기, 수정 취소·저장, 새로고침; 모바일 수정 취소·저장, 추가 화면 복귀, 새로고침, 전체 선택 후 새로고침. 실제 데이터 변경 없이 검증했고 프론트 빌드 통과.

### PC 공개 일정 카테고리 정렬 (2026-09-24)

- PC 공개 일정의 카테고리 필터가 데이터 등장 순서로 표시되던 누락을 수정했다. 모바일/관리자와 동일하게 전체를 앞에 두고 표시 건수 내림차순, 기타는 마지막으로 정렬한다. 동률은 기존 등장 순서를 유지하며 검색 중에는 화면에 표시되는 검색 결과 건수를 기준으로 정렬한다.
- dev 모의 API 브라우저에서 데이터 순서와 무관한 건수순 정렬, 최다 건수인 기타의 마지막 배치, 필터 선택 후 순서 유지 확인. 프론트 빌드 통과. prod 배포 없음.

### 9·10월 대학 축제 데이터 정리 (2026-09-24)

- 사용자 승인으로 대학 축제 12건 점검 후 10건 수정(명지대 자연·안양대는 기존 값 유지). 제목은 학교/캠퍼스 + 공식 행사명 [테마]로 정리, 인하대 괄호·강남대 제목/학교명 오입력·한양대 캠퍼스 표기/공백을 교정했다. ERICA 동심·명지전문대 연화유수 테마와 숙명여대/서울대 공식 출처 링크를 추가했다.
- 한국공학대(3988) 설명만 박지원 불참으로 변경. 건국대 불참 표기 없음 유지, 9/17·10/1·10/2 기존 뮤지컬 불참 설명 유지. 날짜/시간/장소/포스터는 수정 전후 동일함을 검증했다. 한국공학대 19:40은 기존 값을 유지했으며 이번 검토에서 별도 시간 근거는 확보하지 못했다.
- 변경 전 자료는 로컬 임시 백업, 변경 10건은 트랜잭션과 before/after 활동 로그로 기록. 검색 색인 동기화·조회 확인, 월별 캐시 무효화 후 실제 공개 API에서 12건 제목 확인. 앱/프론트 배포 없는 데이터 수정.

- PC 일정관리 달력의 중앙 정렬을 일반 일정 달력과 맞춰 수정(2026-09-24): 날짜는 왼쪽 위 9px 패딩, 일정 점은 왼쪽 10px/아래 9px에 고정. 전후 월 날짜도 같은 왼쪽 위 정렬. 기존 셀 크기·필터·선택 동작 유지. 모의 API 브라우저에서 위치와 날짜 선택 검증, 빌드 통과. dev 반영.

### 상반기 대학 축제 데이터 보완 (2026-09-24)

- 기존 5월 일정 15건의 제목·출처·누락 포스터를 보완하고, 사용자 승인으로 신한대·한남대·고려대·중앙대 4건을 추가했다. 공식 불참 공지 5건, KAIST 캠퍼스 오류, 세종대 출입 안내도 반영했다.
- 상세 근거·이미지 대체 자료·홍익대/광운대 공연 시간 미확인 사항은 [점검 기록](university-festivals-2026-spring-audit.md) 참고. 변경 전 백업과 활동 로그 19건, 검색/공개 API 19건 및 이미지 51개 검증 완료. 데이터 수정으로 별도 앱/웹 배포 없음.

### 모바일 일정 직접 추가 (2026-09-24)

- `/admin/schedule/new`를 모바일 전용 `ScheduleCreate`로 연결했다. 홈의 일정 추가와 사이드 메뉴에서 진입한다. `ScheduleEdit`의 생성 모드를 재사용해 행사(대학 축제/일반)·기타·예능·유튜브를 지원한다. PC 추가 화면은 유지한다.
- 행사/기타는 제목·날짜·선택 시간·장소·설명·출처 링크·포스터, 예능은 방송사/플랫폼·다시보기·썸네일을 기존 생성 API로 전송한다. 행사 제목 오른쪽 인스타 아이콘, 파일/인스타 포스터 다이얼로그, 날짜/시간 inline 픽커와 키보드 가림 보정도 재사용한다. 포스터는 최대 20장, 시간 기본값은 미정이다.
- 유튜브는 PC와 동일하게 URL 또는 영상 ID로 정보를 조회하고 확인 후 등록한다. 큐의 영상 없는 예정 일정 등록과 구분되며, 조회 전 등록은 비활성화한다. 콘서트/팬사인회/티켓팅 등은 모바일 선택지에 포함하지 않는다.
- 성공하면 일정/홈/로그/통계 캐시를 갱신하고 등록 날짜의 목록으로 이동해 토스트를 표시한다. 기존 카테고리 필터 저장은 유지한다. 저장 중 버튼을 잠그고, 실패 시 입력·첨부를 유지한다. 기존 생성 API의 활동 로그를 사용하므로 새 서버 라우트는 없다.
- 검증: 프론트 빌드 성공. dev 390px/320px 모의 API 브라우저에서 홈 진입, 4개 카테고리 등록 요청, 필수값 검증, 인스타 본문→제목, 파일 첨부 multipart, 미정 시간/미추가 링크 전송, 저장 실패/재시도, 등록 날짜로 이동·토스트·취소 확인. 기존 수정의 4개 카테고리/포스터 보존·삭제/오류/뒤로가기/월 단위 날짜 회귀 확인. 실데이터 쓰기 없이 검증, 웹 prod 배포 없음.

- 모바일 일정 추가 진입 변경: 사이드 메뉴 항목을 제거하고 일정 목록 오른쪽 아래 56px 원형 `+` 플로팅 버튼으로 이동했다. 홈 바로가기는 유지한다. 선택 날짜를 추가 폼 기본값으로 전달하고 취소 시에도 해당 날짜로 돌아온다. safe area와 중앙 목록 너비에 맞춰 위치를 고정하고 목록 하단 여백을 확보해 마지막 카드 버튼이 가려지지 않게 했다. 사용자 추가 요청으로 두 겹의 더 진하고 넓은 그림자를 적용했다. 빌드 통과, dev 390/320px에서 고정 위치·마지막 카드 여백·날짜 전달/취소·사이드 메뉴 제거 검증(모의 API, 실제 쓰기 없음).

- 모바일 추가 카테고리는 PC와 동일한 `categories` 쿼리/API 반환 순서를 따르고 지원 카테고리만 표시한다(현재 유튜브 → X → 예능 → 행사 → 기타). X 추가도 지원: 게시글 URL/숫자 ID 조회 → 작성자·제목·본문·이미지·게시 날짜 확인 → 기존 `/admin/x/schedule`로 등록. URL의 작성자를 조회에 전달하고 응답의 실제 작성자를 저장한다. 조회 전/게시 날짜 미확인 시 등록 비활성, 조회 응답의 뒤늦은 반영 방지, 실패 후 정보 유지. 기존 X 중복 검사·활동 로그를 재사용한다. 빌드, 5개 카테고리 모의 생성(잘못된 X URL·작성자 보존·실패 후 재시도 포함), 320px X 화면 및 기존 수정 회귀 검증 완료. 실제 데이터 쓰기 없음, dev 반영.
- 모바일 일정 추가 기본 카테고리는 행사 고정값 대신 지원 목록의 첫 항목으로 선택한다(현재 유튜브). 사용자가 직접 선택한 뒤에는 그 선택을 유지한다. 서버 순서를 X 우선으로 바꾼 모의 응답에서도 첫 항목 선택 확인, 빌드 통과.

### 모바일 활동 로그 (2026-09-24)

- `/admin/logs`를 모바일 전용 카드 목록으로 분기. 오늘 기본, 최근 7일/30일 및 직접 기간, 검색(300ms 지연), 분류 복수 선택·관리자/봇·오류 필터 지원. PC 화면/기본 조회는 유지한다.
- 최신순 20건씩 서버 페이지 조회하고 날짜 구분선을 표시한다. 상단 조건과 하단 이전/현재/다음 고정, 목록만 스크롤. 현재 페이지 번호를 누르면 숫자 입력과 이동 버튼이 나타나며 Enter도 지원한다. 1~전체 페이지 범위를 검증하고 조건 변경은 1페이지, 페이지 변경은 목록 맨 위로 이동한다. 빈 결과는 0건/1페이지로 표시하며 이동은 비활성화한다.
- 필터·상세는 전체 화면 native dialog로 구현하고 기존 날짜 픽커/키보드 가림 보정/뒤로가기 처리를 재사용한다. 상세에는 요약·주체·분류·대상·실제 오류 내용, 관련 일정 링크(삭제 로그 제외), 접힌 원본 기록을 표시한다. 홈 최근 활동에서 해당 날짜/상세로 연결하며 오류 항목은 오류 필터도 적용한다.
- 로그 목록 영역도 visualViewport 높이에 맞춰 페이지 입력 키패드 위에 하단 이동 버튼을 유지한다. 실제 단말 키보드 동작은 사용자 확인이 필요하다.
- 기존 GET `/api/admin/logs`에 선택적 `action=error` 조건을 추가했다. COUNT와 목록의 필터가 같고 같은 시각의 기록은 ID 내림차순으로 정렬해 페이지 순서를 안정화했다. 읽기 요청 자체는 활동 로그를 다시 생성하지 않는다.
- 검증: 백엔드 Fastify 주입 테스트 2개(오류/날짜/주체/검색 조합, 페이지 offset/건수, 인증, 기존 조회 호환) 통과. 프론트 빌드 통과. dev 모의 API 390/320px에서 기간·20건·페이지 직접 입력/범위/Enter/스크롤, 필터 요청, 상세/Back, 빈 결과, 오류 재시도, 홈 연결, 가상 키보드 viewport 축소 확인. 테스트 실제 데이터 쓰기 없음. 프론트 prod 배포 없음.

- 활동 로그 상단 간소화: 기간 프리셋과 행위자/오류 버튼을 모두 상세 필터로 옮겼다. 목록 상단은 현재 조회 기간·건수·검색·필터 버튼만 표시한다. 필터 안에서 오늘/최근7일/최근30일 및 직접 날짜를 선택하며 적용 전까지 목록 조건은 유지한다. 명칭은 PC와 동일하게 행위자, 전체 행위자/관리자/봇으로 통일(상세 라벨 포함). 날짜·행위자·오류·분류 중 기본값과 다른 조건이 있으면 필터 버튼에 표시한다. 빌드 및 390/320px 모의 브라우저 적용·취소·초기화 검증 완료, dev 반영.

- 모바일 관리자 전체화면 다이얼로그 헤더에서 중복 동작인 왼쪽 뒤로가기 버튼을 제거했다. 큐 검토 등록·일정 추가/수정·로그 필터/상세에 적용하고 제목 중앙 정렬과 오른쪽 닫기 버튼을 유지한다. 기기/브라우저 뒤로가기 동작은 유지. 빌드 및 수정/로그 필터의 닫기·뒤로가기 회귀 확인, dev 반영.

### 모바일 고정 링크 관리 (2026-09-24)

- `/admin/schedule/links`를 모바일 목록으로 연결. 기존 홈·사이드바 진입점을 사용하며, 우측 하단 `+`로 추가한다.
- 카드에 제목·URL·표시 기간·상태(표시 중/예정/기간 지남/숨김), 공개 스위치, 위·아래 순서 버튼, 수정·삭제 버튼을 제공한다. 수정은 넓게 왼쪽, 삭제는 좁게 오른쪽.
- 추가/수정은 제목·URL·공개 여부·선택적 시작/종료일을 입력하는 전체 화면 다이얼로그. 헤더 오른쪽 닫기만 제공하며 기존 날짜/시간 선택기와 키보드 스크롤 보정을 재사용한다.
- 저장 오류는 입력을 유지하며 다이얼로그 안에 표시. 목록 작업 결과는 토스트. 삭제는 확인창을 거친다. 요청 중 중복 작업을 막고 성공 후 관련 목록/공개 링크/활동 로그 쿼리를 갱신한다.
- DB: `backend/sql/20260924_schedule_links_visibility.sql`을 API 코드 반영 전에 수동 적용한다. `is_enabled` 기본값 1로 기존 표시 상태를 유지한다. 이번 환경에서는 기존 2건을 백업하고 적용했으며 콘텐츠·기간·순서는 변경하지 않았다.
- PC 목록에도 숨김 배지를 표시하며 기존 PC 편집 요청은 공개 여부를 보존한다.
- 검증: 프런트 빌드, `node --test test/schedule-links.test.js`, Playwright 모의 API로 추가/수정/삭제/순서/공개 전환/저장 실패 복구/한국 시간 보존/뒤로가기 및 390px·320px 화면 확인. 테스트용 링크를 실제 DB에 등록하지 않는다.
- 고정 링크 위·아래 순서 변경 시 카드 위치를 280ms 동안 부드럽게 이동한다(`motion.li`, `layout="position"`). OS 동작 줄이기 설정이면 즉시 이동한다. 빌드 및 브라우저에서 이동 중간 좌표/최종 순서 확인 완료.

### 모바일 테마 컬러 (2026-09-25)

- `/admin/theme`는 모바일 관리자 레이아웃으로 연결한다. PC와 동일한 단일 사이트 색상 설정으로, 테마 목록·추가·삭제 기능은 없다.
- 현재 적용 팔레트와 버튼/멤버칩/링크 예시, 자동/수동 모드, 최신 앨범 자동 추출 소스, 수동 색상 코드 및 터치 색상 선택기를 제공한다. 기존 `react-colorful` 의존성을 사용한다.
- 저장 시 서버가 보정한 팔레트를 CSS와 로컬 캐시에 즉시 반영한다. 수동 색상은 6자리 HEX 검증 후 전송하며 실패 시 입력을 보존한다. 백그라운드 조회/재추출도 작성 중인 값은 덮어쓰지 않는다.
- 앨범 색 재추출은 PC와 동일하게 `all: true`. 저장·재추출은 상호 잠금하며 부분 실패는 경고 토스트로 표시한다. 재추출 후 실제 서버 적용 팔레트를 다시 읽어 반영한다.
- 저장/재추출 후 관리자 테마·활동 로그 관련 쿼리를 갱신한다. 조회 실패는 재시도 버튼을 제공한다.
- 검증: 프런트 빌드, 백엔드 문법 확인, Playwright 모의 API로 모드 저장/HEX 검증/실패 재시도/팔레트 반영/요청 중 잠금/재추출 부분 실패/초안 보존/앨범 없음/조회 실패 복구 및 390px·320px 스크린샷 확인. 실제 설정 변경이나 앨범 재추출은 실행하지 않았다.

### 모바일 영상 관리 (2026-09-25)

- `/admin/videos`를 모바일 관리자 화면에 연결. PC와 같은 제목 검색, 카테고리(본채널/스프/예능·기타/무대·퍼포먼스), 채널, 형식 필터를 사용한다.
- 목록은 20건씩 표시하며 썸네일·제목·채널·날짜·분류와 하단 수정/삭제 버튼으로 구성한다. 썸네일/제목은 PC처럼 YouTube 원본으로 연결한다. 수정 범위는 기존 PC와 동일한 카테고리다.
- 푸터는 활동 로그와 동일한 고정 이전/현재 페이지/다음 및 표시 범위·최신순 구성. 현재 페이지를 누르면 숫자 입력/Enter 이동 가능. 잘못된 범위는 안내하며 삭제로 마지막 페이지가 사라지면 유효한 마지막 페이지로 이동한다.
- 목록만 스크롤하고 추가 FAB는 푸터 바로 위에 배치한다. 화면 높이를 VisualViewport에 맞춰 키보드가 열린 상태에서도 페이지 입력을 사용할 수 있게 한다.
- 전체 화면 필터/등록/수정 다이얼로그는 오른쪽 닫기만 제공. 필터는 임시 선택 후 적용, 닫으면 취소. 채널은 다이얼로그 내부 검색 목록으로 선택한다.
- 등록은 URL 조회 → 미리보기 → 카테고리 확인 → 등록. 쇼츠는 PC처럼 추천 카테고리 전송/SHORTS 표시 안내. 중복 및 2025-01-26 이전 영상 차단, URL 변경 시 미리보기 무효화, 요청 중 중복 실행 방지, 실패 시 입력 보존.
- 삭제는 확인창과 실패 안내를 제공하고 성공 결과는 토스트. 변경 후 관리자/공개 영상 목록·공개 홈·활동 로그 쿼리를 갱신한다. 기존 인증·관리 API와 활동 로그 기록을 재사용하며 DB 변경 없음.
- 검증: 프런트 빌드, 모의 API Playwright로 고정 푸터/FAB 위치, 직접 페이지 이동·범위 검증, 마지막 페이지 삭제 및 실패 복구, 필터 취소/적용/초기화, 카테고리 수정, 중복/기준일 차단, URL 변경, 등록 실패 복구, 검색 빈 결과, 뒤로가기, 390px·320px 캡처 확인. 테스트로 실제 영상을 등록/수정/삭제하지 않았다.
- 모바일 영상 카드 밀도 조정: 윗줄은 동일한 112×63 썸네일 영역과 제목 2줄·채널명, 다음 줄은 날짜(왼쪽)·분류(오른쪽). 쇼츠는 같은 영역 안에 세로 이미지로 표시한다. 수정/삭제는 흰색 테두리 버튼으로 통일하고 44px 터치 높이를 유지한다. 390px/320px 화면 및 푸터/FAB 위치, 일반/쇼츠 카드 동일 높이(검증 데이터 기준 173px), 빌드 확인.
- 영상 카드 날짜도 연회색 배경의 태그로 표시하고 카테고리와 동일한 패딩·글자 크기·굵기를 사용한다. 카드 높이는 유지. 빌드 및 390px/320px 화면 확인.

### PC 영상 관리 목록 가독성 (2026-09-25)

- 목록 최대 폭을 1360px로 넓히고 썸네일/영상 정보/관리 작업의 열을 고정 정렬한다. 넓은 화면 썸네일은 224×126으로 확대, 쇼츠는 동일 영역 안에 세로 비율로 배치한다.
- 제목은 18px·최대 두 줄, 채널명은 14px. 날짜는 연회색 태그, 형식은 연녹색 태그로 구분한다. HTML 엔티티를 디코딩해 제목을 표시한다.
- 오른쪽 관리 영역에 카테고리 선택과 영상 보기/삭제 버튼을 묶는다. 기존 카테고리 즉시 수정·삭제 확인 기능 유지.
- 검증: 빌드, 모의 API 브라우저에서 1440px 열 정렬·썸네일 크기·카테고리 수정·삭제 확인창, 1024px 모바일 전환 시 가로 넘침 없음 확인.

### 모바일 봇 목록 (2026-09-25)

- `/admin/schedule/bots` 모바일 목록 구현. 현재 단계는 조회 전용: 상태 요약·이름 검색·종류/상태 필터·봇 카드 및 오류 활동 로그 진입.
- 카드에 종류/상태, 이름, 주간 실행 일정 또는 수집 간격, 총 추가/최근 건수, 한국 시간 마지막 확인 시각을 표시한다. 목록은 30초마다 조회하며 기존 할당량 경고도 표시한다.
- 시작/정지·동기화·수정·삭제 아이콘을 44px 이상 터치 영역의 한 줄로 배치했다. 사용자 요청 범위에 따라 모두 준비 중/비활성 상태이며 실제 제어 API는 호출하지 않는다. 검색 동기화 봇은 수정/삭제를 숨긴다. 추가 버튼·편집 폼·제어 기능 연결은 후속 범위.
- 필터는 전체 화면 다이얼로그에서 종류·상태 각각 선택 후 적용, 취소 시 유지, 초기화 지원. 오류 링크는 전체 봇 오류 로그로 연결(개별 봇 필터 아님).
- 검증: 프런트 빌드, 모의 API 브라우저에서 조회만 발생하는지, 검색·필터 취소/적용/초기화·상태/건수·빈 결과·시스템 봇 버튼 차이 및 390/320px 화면 확인.

### 모바일 봇 제어 연결 (2026-09-25)

- 목록의 시작/정지·전체 동기화·삭제 아이콘을 기존 인증 API에 연결했다. 수정은 준비 중 비활성으로 유지한다.
- 실행 제어·동기화는 봇 실행 ID를 사용하고 삭제는 타입별 YouTube/X/축제 API에 DB ID를 전달한다. 검색 동기화 봇에는 삭제를 제공하지 않는다.
- 삭제는 기존 확인창을 사용하며 취소 시 요청 없음, 실패 시 창과 오류 문구를 유지해 재시도 가능. 실행/동기화 결과는 토스트, 동기화 중 아이콘 회전. 처리 중 모든 관리 버튼 잠금으로 중복 및 충돌 요청을 방지한다.
- 작업 후 목록·할당량 경고·활동 로그·관련 목록 캐시를 갱신한다. 기존 서버 활동 로그를 재사용하며 서버 API 변경 없음.
- 검증: 빌드, 모의 API 브라우저에서 시작/정지, 중복 요청 잠금, 동기화 실패/재시도/건수 표시, 삭제 취소/실패/재시도와 세 타입별 URL, 수정 비활성/시스템 봇 삭제 없음 확인. 실제 봇을 제어하거나 삭제하지 않았다.

### YouTube 봇 배너 저장 누락 수정 (2026-09-25)

- PC 봇 폼의 채널 조회 결과에는 `bannerUrl`이 있으나 공용 저장 payload에 빠져 있었다. 폼에서 `bannerUrl`을 전달하고 `buildYouTubeBotPayload`가 `banner_url`로 보존하도록 수정. 값 미제공 시 필드를 생략해 기존 호출자가 저장값을 지우지 않도록 한다.
- 실제 13개 봇 조사 결과 스프만 저장 배너가 있었다. YouTube channels API 일괄 조회로 확인된 누락 11건의 `banner_url`만 보완, 기존 배너/다른 설정은 유지. 변경 전후 자료는 백엔드 컨테이너 `/tmp/fromlog-bot-banners-audit.json`(권한 600), 활동 로그에 보완 ID 기록.
- fromis_9 공식 채널은 API에서 채널은 조회되지만 `brandingSettings.image.bannerExternalUrl`이 없어 보완하지 않았다.
- 검증: 저장된 12개 배너 HEAD 모두 HTTP 200, 공용 payload의 URL/null/필드 생략 동작, 프런트 빌드 확인. DB 배너 보완은 공유 API에 즉시 반영되며 저장 폼 수정은 개발 프런트에 반영.
- YouTube 봇 수정창 전환 시 이전 채널 폼/배너가 잠깐 표시되는 문제 수정: 초기화 완료한 봇 ID가 현재 대상과 일치할 때만 폼 표시·저장 허용. 닫으면 채널 정보와 초기화 상태를 비우고, 조회 실패 시 재시도 표시. 배너 이미지도 URL별 키로 구분한다. 500ms 지연 모의 응답으로 채널1→채널2 전환의 렌더 프레임에 이전 배너가 없는지 및 캐시 재진입·빌드 확인.

### 모바일 봇 수정 화면 (2026-09-25)

- 모바일 목록의 수정 아이콘을 YouTube·X·축제 봇 편집에 연결. PC 폼에 `mobile` 옵션을 추가해 필드·저장 API·payload를 공용으로 유지한다. 검색 동기화 봇은 수정 미지원 유지. 봇 신규 추가 진입점은 이번 범위에 포함하지 않는다.
- 전체 화면 편집은 중앙 제목과 오른쪽 닫기, 스크롤 본문, 고정 취소/수정 푸터로 구성한다. VisualViewport 크기/위치 변경 시 높이를 조절하고 포커스 입력을 본문 안으로 스크롤한다. 모바일 입력 크기 16px, 주요 버튼 최소 44px.
- 모바일 폼의 PortalDropdown은 가용 공간에 따라 위/아래로 열리고 높이를 제한한다. 폼 스크롤/키보드 크기 변경 시 닫아 위치 어긋남을 방지하며 PC 기본 동작은 유지한다.
- X/축제에도 대상 ID별 폼 초기화 완료 가드를 적용했다. 조회 실패 시 재시도, 모바일 저장 실패는 입력 유지 및 인라인 오류, 저장 중 닫기 제한. 창 포커스 복귀로 초안을 덮어쓰지 않도록 상세 쿼리의 포커스 자동 재조회는 끈다.
- 검증: 프런트 빌드; 모의 API 브라우저로 3종 저장, YouTube 제목/설명/길이/배너 유지, X 옵션 유지, 축제 간격 수정, 저장 실패 후 재시도, 390/320px 전체 화면 및 450px 높이에서 포커스 입력 노출, 뒤로가기. PC 채널 배너 첫 로드 전환/캐시 재진입 회귀 확인. 실제 봇 설정 변경 없음.

### DC 일정 수집 봇 명칭 정리 (2026-09-25)

- 축제뿐 아니라 DC 일정 전체를 수집하는 역할에 맞춰 PC 봇 분류 제목을 `FESTIVAL` → `SCHEDULE`, 모바일 종류/필터를 `축제` → `일정 수집`으로 변경.
- 공용 추가/수정창 제목·이름 예시·URL 안내·아이콘과 새 관리 활동 로그/오류 문구는 일정 수집 봇으로 통일한다.
- 기존 스케줄러 ID, 타입 `festival`, API 경로 및 DB 테이블은 호환성을 위해 유지한다. 기존 봇 설정·수집 결과·과거 로그는 변경하지 않는다.
- 검증: 프런트 빌드, 백엔드 문법 검사, 모의 API에서 새 수정창 제목과 기존 저장 요청 호환 확인.

### 모바일 봇 확장 추가 버튼 (2026-09-25)

- 우측 하단 `+`를 누르면 위로 YouTube·X·일정 수집 선택 버튼이 펼쳐진다. 배경 페이드와 메뉴 이동/페이드, + 회전 적용. 동작 줄이기 설정을 존중하며 배경 클릭·Escape·재클릭으로 닫는다.
- 종류 선택 시 공용 모바일 폼을 추가 모드로 열고 새 봇은 기존 POST API로 저장한다. 목록 작업/다이얼로그 중 FAB를 비활성화하거나 숨기며 목록 하단 여백 확보.
- YouTube/X는 조회 성공 후 추가 가능. 핸들/계정 입력 변경 시 조회 정보를 비워 잘못된 계정으로 저장하지 않도록 한다. 조회 중 닫기/입력/저장 제한, 모바일 조회 오류는 인라인 표시. 생성 성공 토스트는 수정과 구분한다.
- 검증: 빌드, 모의 API에서 메뉴 열기/닫기·3종 생성·조회/저장 실패 재시도·배너 포함·계정 변경 시 재조회 필요·320px 화면 확인. 실제 봇 생성 없음.
- 모바일 확장 추가 메뉴에서 폼 전환 시 겹친 페이드로 배경 목록이 비치는 현상 수정. 모바일 봇 폼의 배경/본문은 진입·퇴장 모두 불투명 즉시 전환, 확장 메뉴 자체 효과와 PC 모달 애니메이션은 유지. 3종 전환의 프레임별 불투명도 및 빌드 확인.
- 사용자 피드백에 따라 모바일 봇 폼의 진입/퇴장 효과 복원: 불투명 흰 배경 위에서 본문이 28px·220ms 상하 이동. 페이드 중첩 없이 움직임을 유지하고 동작 줄이기 설정에서는 즉시 전환. 3종 폼 프레임별 불투명도·이동 발생 및 빌드 검증.
- 후속 피드백 반영: 모바일 봇 폼 전체가 화면 아래(100%)에서 올라오고 같은 거리로 내려가도록 진입/퇴장을 통일했다. 양쪽 모두 240ms이며 진입 감속·퇴장 가속을 대칭 적용하고 불투명도를 유지한다. 내부 본문의 별도 이동을 없애 짧게 움직인 뒤 사라지는 현상을 방지한다. 3종 폼의 진입 시작/완료 위치·퇴장 거리·불투명도를 모의 API 브라우저에서 확인했고 실제 데이터 쓰기는 없었다. 프런트 빌드 통과.

### 모바일 관리자 애니메이션 점검 (2026-09-25)

- 공용 `AnimatedDialog`로 큐 등록, 일정 추가/수정, 고정 링크 편집, 활동 로그 필터/상세, 영상 필터/편집, 봇 필터의 전체화면 진입·퇴장을 아래에서 100% 이동하는 240ms 슬라이드로 통일. 불투명 본문과 마지막 내용을 퇴장 완료까지 유지하고, 퇴장 중 입력은 inert로 차단한다.
- native dialog의 top layer/포커스 처리는 유지한다. 일정 편집은 부모의 기존 뒤로가기 훅을 유지한 채 presence로 퇴장을 기다린다. 조건부 마운트되는 편집창으로 history 훅을 옮기면 StrictMode 재실행 시 history가 중복 소비될 수 있으므로 옮기지 않는다. 일정 추가 라우트는 취소·저장 후 슬라이드가 끝나면 이동한다.
- 키보드/픽커 스크롤 훅은 닫는 순간 viewport 크기를 초기화하지 않아 퇴장 도중 높이가 튀지 않도록 한다.
- 포스터 추가·인스타 제목 가져오기는 native dialog를 유지한 짧은 확대/페이드, 모바일 배경 동시 전환 추가. 삭제 확인창은 180ms로 타이밍 지정. 모두 reduced-motion 설정을 존중한다.
- 영상 채널 목록과 테마 자동/수동 설정 영역에는 200ms 높이 전환 추가. 사이드바 링크 선택은 닫기 효과 완료 후 이동하여 효과가 중간에 잘리지 않게 한다.
- 검증: 프런트 빌드, 전체화면 프레임별 진입/퇴장 거리·불투명도·내용 유지·반복 열기/닫기·reduced-motion·Escape 확인. 모의 API로 큐 등록, 일정 4종 수정/실패 복구/뒤로가기, 일정 추가 취소/저장, 사이드바 이동, 고정 링크, 영상 필터/편집/삭제, 인스타 제목 PC/모바일 중첩 창과 재열기, 테마 전환/저장 검증. 320px 포함. 실제 데이터/API 쓰기 및 운영 프런트 배포 없음.

### 모바일 관리자 전체 점검 (2026-09-25)

- [전체 점검 기록](mobile-admin-audit-2026-09-25.md): 21개 모의 API 브라우저 시나리오 묶음과 빌드 통과.
- 큐 등록 중 닫기/취소/Escape 차단 보완. 공용 useDialogBackClose의 닫기 콜백은 저장 중 false를 반환해 history 소비를 거부할 수 있다. 일정·영상·고정 링크·봇·확인창에도 적용하여 반복 뒤로가기로 저장 화면을 벗어나는 문제를 방지한다.
- 운영 데이터 쓰기·운영 배포 없이 dev에서 검증했다.

### 모바일 관리자 운영 반영 (2026-09-25)

- 사용자 승인에 따라 검증된 6f7ec834 기준 프런트를 운영에 배포했다. 명령: docker compose up -d --build --no-deps fromlog-frontend-prod.
- 운영 컨테이너 실행 및 nginx 설정 검사 정상. 주요 SPA 경로·JS/CSS 자산·인증 설정 API HTTP 200 확인.
- 운영 모바일 브라우저에서 로그인 화면, 비로그인 봇 관리 접근 시 로그인 이동, 가로 넘침 없음, JS 오류 없음 확인. 인증/등록/삭제 등 쓰기 요청은 실행하지 않았다.
- 전체 모바일 관리자 작업을 여기서 마무리하고 추가 문제는 실사용 피드백으로 대응한다.

### README 현행화 (2026-09-25)

- 모바일 관리자 화면별 기능과 일정 추가/수정/큐 등록 지원 범위, 인스타그램 포스터·제목 가져오기, 운영 반영 상태를 README에 정리했다.
- 실제 matchMedia 분기, 담당 시리즈 기준 유튜브 큐 제외, 구글 로그인 환경 변수와 개발/운영 실행 명령을 현행 코드에 맞췄다. 문서 내부 링크와 diff 검사 통과.

### YouTube 공개 시각 보정 (2026-09-26)

- 공개 직후 X가 YouTube의 이전 업로드 시각으로 먼저 저장하면, 이후 유튜브 봇이 중복 영상/처리 완료로 인식해 잘못된 날짜가 남는 문제를 수정했다.
- 정기 수집에서 activities의 시각이 아카이브 저장값보다 늦으면 처리 완료 ID라도 videos.list로 재확인한다. 확인된 시각이 실제로 더 늦은 경우에만 아카이브·처리 이력과 기존 시각을 그대로 사용한 일정을 트랜잭션으로 보정한다. 별도 편집된 일정 시각은 유지한다. 전체 백필의 playlist 시각은 이 보정의 근거로 쓰지 않는다.
- 일정 검색 색인과 월별 캐시를 갱신하고 활동 로그에 보정 전후 시각을 기록한다. 정상/보정 완료 영상에는 추가 상세 조회가 발생하지 않는다.
- 실제 영상 sz4ap8yvTxw / 일정 3998은 수정된 정기 봇이 2026-09-14 16:57:27 → 2026-09-25 21:00:02(KST)로 자동 보정했다. 공개 일정 API와 검색 색인 갱신 로그를 확인했다.
- npm run test:youtube: 21개 통과. 처리 완료된 X 선등록, 수동 일정 보존, 트랜잭션 실패/재시도, 중복 방지와 보정 후 재조회 생략을 검증했다. 백엔드는 공용 node --watch 환경에서 반영되며 프런트 재배포는 필요 없다.

### 공개 일정 검색 탐색·스크롤 보정 (2026-09-26)

- PC·모바일 검색 상태를 `?search=`(빈 검색), `?search=검색어`(결과)로 관리한다. 검색을 다이얼로그용 임시 history로 처리하지 않는다.
- 검색 결과에서 상세로 이동해도 뒤로가기로 결과를 복원한다. 결과의 이전 단계는 빈 검색 화면이며, 새로고침·앞으로가기에서도 검색어가 유지된다.
- 첫 검색은 history에 추가하고 결과 내 검색어 변경은 교체한다. 지우기는 최초 검색 화면으로 돌아간다.
- PC 달력/목록 높이 계산에 상단 형제 요소의 margin을 포함한다. 고정 링크 비동기 로드와 요소 크기 변화도 재측정한다.
- 개발 사이트 브라우저 검증: PC 1646px·모바일 390px에서 상세 복귀/빈 검색/앞으로가기/새로고침/지우기/결과 없음 확인. PC 긴 일정 목록에서 높이 1269px·1000px는 전체 페이지 overflow 0px, 660px는 필요한 페이지 스크롤 유지(231px), 목록 내부 스크롤 별도 유지.
- 검색 결과는 사용자 선택 C안: 배경 없는 큰 날짜 + 세로 구분선, 제목 위에 카테고리·채널 표시. PC·모바일 공통 행 컴포넌트를 사용하며 긴 제목은 2줄로 제한한다.

### 유튜브·X 봇 검증 및 수집 보완 (2026-09-26)

- [3번 검증 기록](validation/03-youtube-x-bots.md): 수집 순서/동시성, 필터/길이, 회차/예정, X 미디어/카드, cron 검사 완료. 격리 MariaDB와 모의 외부 응답에서 기존 큐 검사 포함 68개 테스트 노드 통과.
- X 글별 DB 잠금, 예정 일정 승격 시 행 재확인, 회차/채널/쇼츠 보호를 추가했다. X가 먼저 영상을 등록해도 YouTube 후속 보관/예정 처리는 유지한다.
- API 실패/쇼츠 판별 불가 상태는 제외 이력으로 굳히지 않는다. 카드에만 있는 YouTube 링크도 처리하고, 공개 예정 영상의 일정 확정을 보류한다.
- 일요일 마감·비연속 마감 요일, 60분 폴링 cron, 겹치는 실행/남는 burst 타이머를 수정했다. 아카이브 실제 추가 건수와 Shorts 설정 변경 시 재평가를 보완했다.
- `npm run test:bots`는 일반 회귀, `test:bots:integration`은 별도 loopback MariaDB에서 `BOT_AUDIT_DB=1`로 실행한다. 운영 DB 자격증명을 테스트에 주입하지 않는다.
- 백엔드는 개발/운영 공용 watch 구조로 반영되었다. 프론트/앱 변경 없음. 장시간 장애/재시작/상태 표시 심화는 후속 검증 파트에서 진행한다.


## 2026-09-26 일정 수집·실패 복구 검증

- 결과/재현/한계: [4번 검증 기록](validation/04-collection-recovery.md).
- **코드 반영 전에** `backend/sql/20260926-collection-recovery.sql`을 적용한다. 추가 테이블 `bot_collection_runs`에 URL+본문 해시, 검증한 추출 결과, 큐 반영/알림 대기 상태를 저장한다.
- 재시작은 미반영 추출부터 재개한다. 큐 일괄 저장·원문 누락 표시·처리 로그·알림 대기는 하나의 트랜잭션이다. 실패한 알림은 다음 수집 실행에서 재시도한다.
- Gemini 오류/형식 오류는 성공 처리하지 않는다. AI 중복 판단만 있는 경우 검토 힌트로 남긴다. 날짜+정규화 제목의 큐 키 정책은 유지한다.
- 서버 시작은 연속 오류 수를 보존하고, 주간 집중 수집 시간대 안이면 남은 시간을 재개한다(자정 넘는 경우 포함). 수동 시작은 오류를 초기화한다. 정지 전 요청의 늦은 완료는 상태를 덮어쓰지 않는다.
- 큐 등록 후 검색 반영 실패는 503 `{ error, createdScheduleId }`. DB 등록/포스터는 유지하고 같은 항목 재시도는 재색인만 한다. 편집창을 닫았다면 기존 자정 검색 동기화/관리자 동기화로 복구한다.
- `npm run test:collection`은 별도 `fromlog_test_pending` DB와 `PENDING_TEST_HOST`가 필요하다. `test:collection:integration`은 `COLLECTION_AUDIT_DB=1`로 격리 DB에서만 실행한다.


## 2026-09-27 앱 검증 및 안정성 보완

- [10번 검증 기록](validation/10-app.md): Flutter 자동 검사·수정 완료, Android 실기기 확인은 대기. 전체 테스트 89개 통과, 분석 error/warning 없음(기존 info 10개).
- 달력은 PageView가 실제 연결될 때 표시 월에 동기화한다. 좁은 화면 제목 폭과 낮은 가로 화면에서 패널 전체 높이를 제한하여 개폐 중에도 날짜 선택/스크롤이 가능하다.
- 영상 목록은 요청 순서·위젯 종료를 확인하고, 다음 페이지 실패 시 기존 목록을 보존한 채 재시도한다. 채널 팝업은 화면 안에서 열리고 Back/회전으로 닫힌다.
- 일정 상세는 404와 통신 오류를 구분하고 재시도를 제공한다. ID가 바뀌면 해당 상세를 다시 구독한다.
- YouTube 전체화면은 해당 Route만 제거하고 Flutter Back에서는 네이티브 종료 콜백을 호출한다. 종료된 플레이어의 늦은 메시지·초기화 오류·JS 타이머도 처리한다. 실제 Android WebView 회귀는 기기 확인이 필요하다.
- 푸시는 앱 실행 후 비동기로 초기화한다. 큐/봇/ops 알림 클릭은 고정된 외부 브라우저 관리자 경로로 연결하며, 앱 시작 업데이트 게이트 통과까지 대기한다. 실제 FCM 발송은 이번 자동 검사에서 하지 않았다.
- 긴 업데이트 내역은 스크롤, 공용 등장 효과는 시스템 동작 줄이기에서 즉시 표시. **Otto 2.0.0+133 / Android versionCode 2133 발행 완료**. 설치 확인은 실기기에서 필요하며 웹 prod 배포·git push는 하지 않았다.


## 2026-09-27 모바일 관리자 기타 검증

- [11번 검증 기록](validation/11-mobile-admin-other.md): 영상·봇·고정 링크·테마·활동 로그 검사 완료. 모바일 35개, 공통 회귀 6개, 화면 50조합 및 빌드 통과.
- 봇 추가 메뉴는 Back 이력을 사용하고 메뉴 이력 제거 후 편집창을 연다. 모바일 공통 봇 폼도 키보드 포커스를 가두고 닫힐 때 원래 버튼에 돌려준다.
- YouTube 예정 일정 저장/삭제 중에는 창 닫기·봇 제출·관련 필드 변경을 막는다. PC 공통 편집창에도 적용된다.
- 영상/로그 목록 조건은 `admin-list:videos`, `admin-list:logs` 세션 저장소에 같은 KST 날짜 동안 보관한다. 편집 초안은 저장하지 않으며 로그 URL 조건이 우선한다.
- 모바일 영상 목록/편집창은 공통 썸네일 대체 표시를 사용한다. 실제 운영 데이터 변경·외부 API 호출·prod 배포·git push는 하지 않았다.


## 2026-09-27 서버·운영 안정성

- [12번 검증](validation/12-operations.md), [운영/백업/롤백 안내](operations.md). 새 코드 전에 `backend/sql/20260927-ops-alerts.sql`을 적용한다(공용 DB 적용 완료).
- Redis 장애 시 공개 DB 조회는 캐시를 우회하고 봇 상태는 메모리에 임시 보관한다. `/api/ready`는 DB/Redis/검색 준비 상태를 200/503으로 제공한다.
- 봇 자동 정지 알림은 DB 대기열로 재시도하며 수동 시작 시 과거 알림을 취소한다. YouTube/X/검색의 본문 수신도 시간 제한에 포함한다.
- 종료 시 cron/집중 폴링 정리, 수집 최대 8초 대기, 전체 종료 20초 제한. 다음 백엔드 재생성부터 init/25초 유예/healthcheck/로그 회전/npm ci 실행을 적용한다.
- 자동 검사 고유 129개 노드, 12.1.2 DB 백업 복원(45테이블/29외래키), 미디어 표본 복원 및 실제 SIGTERM 종료 확인. 운영 DB 복원·강제 장애·프론트 배포·push 없음.


## 2026-09-27 웹·앱 성능 검증

- [13번 결과와 한계](validation/13-performance.md), [재현 방법](../frontend/test/performance/README.md). 웹/Flutter 자동 검사·수정 완료, Android 실기기 성능은 대기.
- PC/모바일/관리자 라우트와 페이지는 React.lazy로 분리. 공통 Suspense 및 실패 경계에서 재시도 제공. 거부된 lazy import 캐시를 비우려면 페이지를 새로고침해야 한다.
- PC 홈 사진은 현재/이전/다음 프레임만 유지하며 동작 줄이기는 한 장만 요청. 앱 영상은 월 전체 대신 각 줄이 ListView 자식이 되어 화면 밖 카드 상태를 정리한다.
- 웹 최초 JS 약 393KB→160~193KB(gzip, 경로별), 앱 600개 일반 영상 마운트 600→4개. 합성 환경 수치이며 실제 Android 프레임 성능을 의미하지 않는다.
- Vite build, 공개 PC/모바일 회귀, 관리자 69+50 화면 조합, Flutter 고유 91개 테스트 확인(전체 90개 통과 후 성능 2개 재검사, 1개 추가). 분석 기존 info 10개 유지.
- Otto **2.0.0+134 / versionCode 2134** 발행. 웹 prod 및 push 없음.


## 2026-09-27 PC 앨범·공통 뷰어 심화 검증

- [14번 검증](validation/14-pc-public-content.md), [재현 스크립트](../frontend/test/pc-public-content/README.md). PC 앨범/곡/응원법/갤러리의 실패·404·빈 상태 구분과 재시도, 긴 콘텐츠 배치를 보완했다.
- 공통 Lightbox는 미디어 오류/재시도·20초 제한, 원본 파일명 다운로드/15초 제한/중복·취소, 최상위 모달 포커스·Escape·Back, 인디케이터 클릭 전파·동작 줄이기를 처리한다.
- YouTube API 실패는 다시 로드할 수 있고 15초 제한을 둔다. PC 응원법에 재시도 UI를 제공한다. 버튼/링크의 기본 키보드 동작은 플레이어 단축키가 가로채지 않는다.
- **공용 fromis-9 버킷 CORS 적용**: fromlog 및 dev.fromlog 두 Origin의 GET/HEAD만 허용. 기존 설정은 없었으며 백업 경로와 복구 방법은 14번 문서에 기록했다. 조회: `docker exec fromlog-backend node scripts/configure-media-cors.mjs`. 자동 서버 시작 시 설정을 변경하지 않는다.
- 실제 앨범 17개·원본 WebP 다운로드, 15개 배치 조합·브라우저 3종 한정 흐름, 기존 일정 포스터 회귀·최종 build 통과. UI는 개발만 반영, 공용 CORS는 적용 완료. 다음은 모바일 공개 콘텐츠.


## 2026-09-27 모바일 공개 콘텐츠 검증

- [15번 결과](validation/15-mobile-public-content.md), [재현 스크립트](../frontend/test/mobile-public-content/README.md). 홈·멤버·앨범·곡·응원법의 오류/빈 상태/404/재시도와 원본 사진 저장을 보완했다.
- MobileLightbox는 15초 다운로드 취소·20초 미디어 대기, 현재 슬라이드의 영상만 재생, 중첩 Back/포커스/정보 시트 스크롤, 클릭 가능한 위치 표시 영역을 제공한다. 앨범 소개창의 열기/닫기와 긴 제목도 정리했다.
- 응원법 영상은 모바일 가로에서 16:9를 유지하며 최대 40dvh 높이로 제한한다. YouTube API 실패 시 재시도하고 곡 조회 중 조기 404를 표시하지 않는다.
- 공통 X 주소 상수명 불일치로 생긴 링크 누락을 PC/모바일 헤더 모두 수정했다. 공유 ContentState 배치 변경은 기존 PC 앨범 테스트로 회귀 확인했다.
- 45개 화면 조합, 제한된 3개 브라우저 흐름, 600장 갤러리 회전/터치, 실제 앨범 17개·멤버 5명·원본 저장 및 일정 포스터 회귀 통과. 프론트 dev만 반영, 운영 데이터/스토리지 변경 없음.
- 15번까지 브라우저 검증 완료. 10·13번 Android 실기기와 기존 접근 제한 영상 확인은 계속 별도 대기한다.


## 2026-09-27 앱 YouTube 실사용 수정

- 플레이어 UI/자막 선호 언어 `ko`. 기존 임베드 식별/로드 방식 유지.
- 전체화면은 원래 WebView를 onstage에 유지하며 검은 route로 덮는다. 강제 재생 없이 기존 상태를 유지하도록 수정했다. 일반 화면은 세로 고정, 전체화면 가로 영상만 회전 허용, 종료 시 세로 복귀.
- 관련 Flutter 테스트 18개 통과, 분석 error/warning 없음(기존 info 10개). 실제 Android 전체화면 전환 후 재생 유지는 사용자 확인 대기. [10번 상세](validation/10-app.md#2026-09-27-실사용-피드백-youtube-언어전체화면방향).

- Otto **2.0.0+135 / Android versionCode 2135** 선택 업데이트 발행 완료. arm64 릴리스 빌드·업로드 및 2134 기준 업데이트 API의 2135 응답 확인. 웹 배포·push 없음.


## 2026-09-27 앱 YouTube 전체화면 일시정지 후속 수정

- +135에서 한국어는 실사용 확인됐으나 전체화면 진입 후 수동 재생이 필요하다는 피드백으로 후속 수정했다.
- 재생 중 진입한 경우에만 화면 전환 후 최대 2초간 플레이어 상태를 확인하여 paused이면 한 번 재생을 복구한다. 원래 일시정지/종료 상태 유지, 사용자 터치·백그라운드·종료·컨트롤러 교체 시 취소한다. seek/재로드는 없다.
- 관련 테스트 35개 통과, 분석 error/warning 없음(기존 info 10개). 실제 Android에서 자동 재생 복구 여부는 재확인 대기. [상세 및 재현](validation/10-app.md#2026-09-27-전체화면-일시정지-후속-수정).

- Otto **2.0.0+136 / Android versionCode 2136** 선택 업데이트 발행 완료. arm64 릴리스 빌드·업로드 성공 및 2135 기준 업데이트 API의 2136 응답 확인. 웹 배포·push 없음.


## 2026-09-27 앱 전체화면 전환/재생 위치 후속

- +136의 멈춤 상태 해소는 사용자 확인. 진입 후 450ms 고정 대기를 제거하고, 전환 중 시작점으로 초기화된 경우에만 기존 위치를 1회 복구한다.
- 종료는 세로 창 크기·레이아웃을 기다린 뒤 상세를 표시하고, 양방향 160ms 페이드/동작 줄이기 설정/반복 종료 입력 차단을 적용했다.
- Waydroid에 arm64 앱을 설치하여 실제 YouTube 1.1초→전체화면 시 0초 초기화 재현과 위치 복구·재생 지속·일시정지 왕복을 확인했다. 소스 표시 방식 비교에서도 내부 visibility 변화에 의한 재로드가 남아 완전 무중단 전환을 보장하지 않는다.
- 테스트 39개 및 실제 위치 복구 JS 180개 조합 통과. Android 실물 폰의 최종 체감/회전 확인은 계속 대기. [상세](validation/10-app.md#2026-09-27-전체화면-전환초기-재생-위치waydroid-검증).

- Otto **2.0.0+137 / Android versionCode 2137** 선택 업데이트 발행 완료. arm64 릴리스 빌드·업로드 성공 및 2136 기준 업데이트 API의 2137 응답 확인. 웹 배포·push 없음.

## 2026-09-27 앱 일정 헤더 화살표 간격 수정

- 사용자 실기기에서 년월 오른쪽 화살표가 오른쪽 기능 버튼 쪽으로 밀리는 현상 확인. 제목만 Expanded로 배치해 여유 너비를 모두 소비한 것이 원인.
- 이전 화살표·년월·다음 화살표를 하나의 행으로 묶고 제목에는 느슨한 너비 제한을 적용했다. 남는 공간은 월 이동 묶음과 고정 링크/달력/검색 사이에 두며 좁은 화면의 제목 축소 동작을 유지한다.
- 기존 일정 검색 화면 테스트 3개 통과. flutter analyze는 error/warning 없이 기존 info 10개.
- Otto **2.0.0+138 / versionCode 2138** 발행 및 2137 기준 업데이트 응답 확인. 추가 웹/앱 디자인 정합 요청은 다음 작업으로 이어간다.


## 2026-10-14 기존 일정 포스터·썸네일 재사용

- 공용 `PosterAddDialog`에 **기존 일정** 탭 추가. 입력 중인 제목에서 말미 `5회`/`제5화`/`EP.5` 등의 회차를 제외한 검색어를 제안하고, 직접 검색/검색어 지우기/최근 이미지/더 보기를 제공한다. 의미상 같은 프로그램을 자동 확정하거나 자동 첨부하지 않고 관리자가 선택한다.
- PC·모바일 큐 등록, 예능/행사/기타 일정 추가·수정, PC 콘서트 추가·수정에 연결했다. 예능/콘서트는 1장, 행사/기타는 기존 첨부와 합쳐 최대 20장. PC 예능·큐의 파일 전용 선택기도 공용 다이얼로그로 통일했다.
- 선택 후 **추가하기**에서 인증된 원본 가져오기 → `File` 변환 → 기존 폼에 미리보기 추가. 이미지 레코드 ID를 새 일정에서 공유하지 않는다. 여러 장 중 실패하면 선택 상태를 유지하고 전체 첨부를 보류하여 재시도 시 중복 첨부를 막는다. 닫기/뒤로가기 시 요청 중단, 제목 검색 변경 시 선택 초기화, 실패/빈 목록/최대 선택 수 처리.
- 서버: `routes/admin/schedule-posters.js`, `services/schedulePosters.js`. DB 변경 없음. 목록은 실제 연결된 이미지에 한해 조회하고 가져오기는 연결을 재검증한다. 저장소 주소·용량·이미지 형식 제한, 성공 활동 로그. 관리자 외 호출은 401.
- 검증: 격리 MariaDB의 신규 API 테스트 **10개**, 기존 큐 저장/실패 재시도 테스트 **19개** 통과. 실제 계약결혼 1~4회 이미지 목록과 원본 읽기 성공(일정·스토리지 변경 없음). PC 1440px/모바일 390px·320px의 큐 선택·1장 제한·검색 변경·빈 결과·오류 복구·multipart 확인, PC/모바일 예능 추가·수정 미리보기 및 저장 요청 확인. 행사 여러 장·가져오기 실패/재시도·파일/인스타 가져오기 회귀·중첩 다이얼로그 뒤로가기 확인. 프론트 빌드 통과.
- UI 검증은 모의 API를 사용하여 실제 일정을 등록/수정하지 않았다. 개발 프론트 반영, 공용 백엔드에는 새 읽기 API 추가. 운영 프론트 배포 및 push는 하지 않았다.
- 신규 API 테스트는 운영 DB가 아닌 빈 `fromlog_test_posters` DB에서 실행한다:

```bash
docker run -d --name fromlog-poster-test-db -e MARIADB_ALLOW_EMPTY_ROOT_PASSWORD=1 -e MARIADB_DATABASE=fromlog_test_posters mariadb:11
# MariaDB 준비 후 실행
docker run --rm --network container:fromlog-poster-test-db -e POSTER_TEST_HOST=127.0.0.1 -e RUSTFS_PUBLIC_URL=https://images.example.test -e JWT_SECRET=isolated-test-only -v /docker/fromlog/backend:/app -w /app node:20-alpine node --test test/schedule-posters.test.js
docker rm -f fromlog-poster-test-db
```


## 2026-10-15 기존 일정 포스터 운영 배포 및 검색 엔진 비교

- 기존 일정 포스터 재사용 기능을 운영 프론트에 배포했다. PC/모바일 운영 번들에서 모의 API로 선택·오류·저장 요청을 검증했고 운영 health/ready가 정상이다. [배포 기록](deployments/2026-10-15.md).
- 사용자 요청에 따라 운영 Meilisearch를 교체하지 않고 OpenSearch 3.9.0 + Nori와 동일 버전 Meilisearch 1.34.0을 별도 내부 네트워크에 설치했다. 실험 환경만 `tools/search-lab/compose.yml`로 관리하며 봇/운영 API/동기화 설정은 변경하지 않았다.
- 일정 2,423건, 62조건, 6후보를 비교했다. Nori 보완 후보의 키워드 관련도는 높았지만 오타·최신 일정 순서의 퇴보와 메모리 증가를 확인했다. 현행 Meili의 데이터/질의 개선을 우선 권장한다. 이는 비교 결과에 따른 제안이며 검색 개선을 운영 적용한 것은 아니다.
- 생성·수정·삭제/필터/페이지/강조/재시작 유지 통과. 성능은 실제 사이트 응답이 아닌 로컬 실험 수치다. [결과·한계·재현 방법](validation/search-comparison-2026-10-15.md).


## 2026-10-15 Meilisearch 개선·검색 별칭 관리

- 기존 사전 화면에 검색 별칭 탭 추가: 직접 관리, 학교명 자동 연결/해제, 동시 수정 revision 보호. Kiwi 단어 사전은 그대로 유지한다. 설정은 기존 app_settings에 보관하며 스키마 변경 없음.
- 설명·방송사/공백 없는 제목 색인, 복합 검색 조건 보존, 원문 제목 우선 및 프로그램 회차 최신순, 단일 검색어 오타 복구, 명시 회차 불일치 제외. 기존 일정 2,423건 재색인 완료.
- 상세 DB JOIN을 페이지당 요청 수로 제한하고 삭제된 색인 ID 제거·총개수·기존 응답 형태를 유지했다. 경량 검색 후보 상한 10,000건은 유지한다.
- 단위/API/검색 회귀 20개 + 격리 MariaDB 사전 저장 1개 + 큐/봇/수집 복구 45개 통과. 실제 검색 엔진으로 62조건 비교, PC 별칭 CRUD·충돌·학교 연결/해제·기존 탭 확인, 빌드 통과.
- 공용 백엔드는 운영에도 반영됨. 새 관리자 화면은 dev 프론트에 반영했으며 이번에는 운영 프론트 재배포·push 없음. [상세·한계](validation/search-improvements-2026-10-15.md).

### PC 관리자 일정 목록 A안 적용 (2026-10-16)

- 시안 `docs/design/admin-schedule-list-2026-10-16/`에서 사용자가 A안 선택. 편집/완료 토글을 제거하고 일정 우측에 36px 수정·삭제 아이콘을 상시 표시한다. 카테고리·출처를 제목 아래로 이동하고 제목은 두 줄까지 표시한다. 달력/목록 폭은 2:3으로 조정한다.
- 일반 목록·날짜 미정·검색 가상 목록 모두 동일한 `ScheduleItem` 사용. 상세 대상과 작업 버튼은 형제 요소로 분리해 작업 시 상세 이동이 발생하지 않으며 키보드 접근·이름·툴팁을 제공한다. X는 삭제만, 자동 생일 등 상세 없는 항목은 작업 버튼도 숨긴다. 검색 날짜는 연도/월일을 나누어 어색한 줄바꿈을 방지한다.
- 검증: Vite 빌드 및 API 대역을 사용한 Playwright에서 상세 Enter 이동, 수정 경로, 필터 유지(복귀/새로고침), 삭제 확인 및 Back 취소, DELETE 요청/목록 제거, X·생일 제한, 긴 제목/검색 가상 목록 확인. 1440·1920px PC와 1024px 모바일 분기에서 가로 넘침 없음. 실제 일정 데이터 변경 없음. 개발 적용, prod 미배포.

### 2026-10-16 운영 배포

- PC 관리자 일정 목록 A안 및 검색 별칭 사전 UI를 운영 프론트에 반영했다. 기존 개발 전용 상태 기록은 이 항목으로 갱신한다.
- 운영 번들 일정/별칭 브라우저 검증 및 health/ready/정적 자산 확인 완료. 실제 데이터 변경 없이 API 대역으로 저장·삭제 동작 확인. [배포·복구 기록](deployments/2026-10-16.md).

### 검색 비교 실험 환경 정리 (2026-10-16)

- 사용자 요청으로 `fromlog-search-lab`의 OpenSearch/Nori·Meilisearch 테스트 컨테이너, 전용 데이터 볼륨 2개, 내부 네트워크 및 `fromlog-search-lab-nori:3.9.0` 이미지를 삭제했다. 보고서·재현 코드·내보낸 결과는 보존한다.
- 운영 `fromlog-meilisearch`의 Compose/실제 restart policy는 모두 `unless-stopped`로 확인했다. 실험 컨테이너의 `restart=no`와 구분하며 운영 설정·색인은 변경하지 않았다.
- 삭제 후 테스트 리소스 부재와 운영 readiness(database/redis/search) 정상 확인.

### fromlog 임시 작업 파일 정리 (2026-10-16)

- 종료된 봇 알림 테스트용 백엔드 복사본(`/tmp/fromlog-bot-alert-labels`), 시안 캡처용 Chrome 프로필 4개(`/tmp/fromlog-mock-{a,b,c,comparison}`), 검색 테스트 Python 캐시, 재생성 가능한 `frontend/dist`를 제거했다.
- `/tmp`의 검색 결과·원시 지연·스냅샷·수명주기 JSON 4개는 `tools/search-lab/output/2026-10-15/` 보존본과 SHA-256이 같은 것을 확인한 뒤 중복본만 삭제했다. 합계 약 130MiB 규모.
- 시안 원본/이미지, 검증·배포 기록, 검색 실험 보존 데이터, 재사용하는 Playwright 도구와 최신 운영 복구 이미지는 유지했다. 운영·정지 컨테이너의 마운트 및 실행 프로세스를 확인했으며 다른 프로젝트 리소스는 삭제하지 않았다.
- Docker가 생성한 root 소유 `frontend/dist`는 개발 컨테이너 내부에서 해당 디렉터리만 제거했다. 운영 프론트는 이미지 내부 산출물을 사용하므로 영향 없음. 정리 후 `/api/ready`의 DB/Redis/search 정상, 운영 프론트·백엔드·Meilisearch 실행 상태 확인.

### PC 봇 관리 액션 아이콘 통일 (2026-11-05)

- `BotTableRow`의 텍스트 액션을 일정 관리와 같은 36px 사각형 아이콘 버튼으로 변경했다. 시작/정지는 Play/Pause, 동기화는 RefreshCw, 수정·삭제는 Pencil/Trash2를 사용하며 6px 간격으로 상시 표시한다.
- 실행·복구 대기 상태는 정지, 그 외는 시작으로 표시한다. 동기화 중 회전·`aria-busy`와 비활성 표시를 적용하고 기존 작업 잠금·확인창·API 동작을 유지한다. 동작 줄이기 설정에서는 회전과 툴팁 전환을 생략한다.
- 버튼의 접근 가능한 이름과 마우스/키보드 포커스 툴팁, 포커스 외곽선, 삭제 시 붉은 강조를 제공한다. Meilisearch는 기존대로 시작/정지·동기화만 노출한다. 모바일 화면은 변경하지 않았다.
- 개발 사이트 모의 API 브라우저 검사: 1100/1440/1920px 크기·가로 넘침·툴팁, 시작/정지, 동기화 중 버튼 잠금·회전, 수정창 열기, 삭제 확인 취소 통과. 실제 봇 설정·수집 데이터는 변경하지 않았다. 화면 캡처 확인 및 Vite 빌드·`git diff --check` 통과.
- 개발 환경 반영. 운영 프론트 배포는 별도이며 이번 작업에서 실행하지 않았다.

### 2026-11-05 운영 배포

- PC 봇 관리 아이콘 액션과 앞서 개발 환경에서 검증한 모바일 달력 전환·관리자 로그인 복구를 운영 프론트에 반영했다.
- 운영 번들에서 아이콘 액션, 세션 복구, 달력 중간 프레임 검사 및 공개 페이지·정적 자산·준비 상태 확인을 통과했다. [배포·복구 기록](deployments/2026-11-05.md).

### 관리자 로그인 폼 순간 노출 수정 (2026-11-09)

- `/admin` 세션 확인 성공 직후 리다이렉트 전에도 로그인 폼을 숨기고 공통 인증 확인 화면을 유지한다. 검증 오류/오프라인은 재시도·대기 화면, 401은 로그인 폼으로 구분한다. PC·모바일 공용 적용.
- [인증 검증 기록](validation/01-auth-access.md) 및 `session-recovery.cjs`의 DOM 순간 노출·인증 오류/기존 복구 회귀 검사를 추가했다. 개발 환경 반영이며 prod 배포는 별도.
- 같은 요청의 정오의 희망곡 큐는 [MBC 공식 주간 편성 대조](data-updates/2026-11-09-radio-queue-check.md)에서 9~15일 모두 이채영 스페셜 DJ임을 확인해 유지했다.

### 2026-11-09 운영 배포

- 사용자 요청으로 관리자 로그인 폼 순간 노출 수정(ec76748f)을 운영 프론트에 반영했다. 운영 번들의 PC·모바일 순간 노출/세션 복구 검사와 페이지·자산·준비 상태 확인 통과. [배포·복구 기록](deployments/2026-11-09.md).

### 반복 일정 봇과 수집 분류 (2026-11-18)

- PC·모바일에서 기존 크롤러를 수집 분류로 옮겼다. 신규 수집 봇은 크롤러 구현과 운영 설정을 통해 구성하며 관리자 화면에서 URL로 추가하던 기능을 제거했다.
- 일정 분류에서는 예능·기타의 매주·격주 반복 규칙을 추가·수정한다. 한국 시간 기준 7일 이내 회차를 매시간 확인하고 실제 일정에 등록한다. 종료일과 회차 자동 증가를 설정할 수 있다. DB 트랜잭션에서 규칙과 큐 항목을 잠가 자동·수동 실행 시 한 회차가 중복 등록되는 것을 방지한다.
- 배포할 때 대상 DB에 [반복 일정 봇 마이그레이션](../backend/sql/20261118-recurring-schedule-bots.sql)을 먼저 적용한 후 백엔드와 관리자 프론트를 반영한다. 승인 전 검증은 격리 MariaDB와 PC·모바일 브라우저의 API 대역에서 수행했다.
- 운영 적용 및 계약결혼 반복 규칙 설정은 [2026-11-18 배포 기록](deployments/2026-11-18.md)을 참고한다.

### 모바일 YouTube 봇 예정 일정 날짜 표시 (2026-11-21)

- 예정 일정 편집의 날짜를 모바일에서 `2026. 11. 26.`처럼 표시하고 날짜 칸에 더 넓은 공간을 배정했다. 날짜와 시간이 한 줄에서 높이를 맞추며, 열린 달력은 두 칸을 합친 영역을 사용한다.
- 320px 뷰포트에서 날짜·시간 버튼 배치, 달력 너비, 날짜 변경과 저장 요청을 검증했다. [운영 배포 기록](deployments/2026-11-21.md) · [방판소녀들 봇 운영 데이터 변경 기록](data-updates/2026-11-21-bangpan-season3.md)
