# 🌸 프롬로그 (fromlog) — fromis_9 팬 아카이브

프로미스나인(fromis_9) 팬사이트입니다. PC/모바일 분기, 멤버·디스코그래피·일정·영상 아카이브, YouTube/X·커뮤니티 일정 수집 봇, 모바일 관리자, 검색, Flutter 앱(푸시 알림)까지 포함한 풀스택 서비스입니다.

![React](https://img.shields.io/badge/React-18-61DAFB?logo=react)
![Vite](https://img.shields.io/badge/Vite-5-646CFF?logo=vite)
![TailwindCSS](https://img.shields.io/badge/TailwindCSS-3-06B6D4?logo=tailwindcss)
![Fastify](https://img.shields.io/badge/Fastify-5-000000?logo=fastify)
![Node.js](https://img.shields.io/badge/Node.js-20-339933?logo=nodedotjs)
![MySQL](https://img.shields.io/badge/MariaDB-MySQL2-003545?logo=mariadb)
![Meilisearch](https://img.shields.io/badge/Meilisearch-FF5CAA?logo=meilisearch)
![Redis](https://img.shields.io/badge/Redis-7-DC382D?logo=redis)
![Docker](https://img.shields.io/badge/Docker-2496ED?logo=docker)
![Flutter](https://img.shields.io/badge/Flutter-3-02569B?logo=flutter)
![Firebase](https://img.shields.io/badge/FCM-Firebase-FFCA28?logo=firebase)

---

## ✨ 주요 기능

- 👥 **멤버 소개** - 프로미스나인 멤버 프로필 및 상세 정보
- 💿 **디스코그래피** - 앨범, 트랙(가사/작사·작곡), 컨셉 포토, 티저 갤러리
- 🎤 **응원법** - 가사에 응원법을 얹어 영상과 함께 재생, 가사를 누르면 그 지점부터 듣기 (관리자 싱크 편집기 포함)
- 📅 **스케줄** - 일정 캘린더, 카테고리 필터, 콘서트·팬사인회·티켓팅·행사·기타 등 카테고리별 전용 상세
- 🎬 **영상 아카이브** - 본채널·스프·예능·직캠을 채널별로 모아보기, 직캠 멤버 필터·월별 구분
- 🎂 **기념일** - 멤버 생일 및 데뷔/주년 축하 효과(confetti)
- 🔎 **검색** - Meilisearch 기반 일정·설명·방송사 검색, 학교 약칭·관리자 별칭 연결, 프로그램명/회차 정렬 + 초성/형태소 추천 검색어, 검색/상세 왕복 상태 유지
- 🤖 **자동 수집 봇** - YouTube / X(FxTwitter 공개 API) 일정 자동 동기화 + 커뮤니티 글을 LLM으로 정형화하는 일정 수집 봇
- 📥 **수집 큐** - 커뮤니티 일정 수집 봇이 찾은 신규 일정을 검토 큐에 쌓고, 관리자 푸시 → 확인·보완 후 등록
- 🛠️ **관리자 페이지** - 멤버·앨범·일정·영상·봇·수집 큐·고정 링크·테마·검색 사전 관리, 활동 로그 조회
- 📱 **모바일 관리자** - 휴대폰 브라우저에서 큐 검토·일정 등록, 영상·봇 관리까지 지원
- 🗂️ **기존 일정 이미지 재사용** - 일정 추가·수정과 큐 검토에서 이전 일정의 포스터·썸네일을 검색해 복사·첨부
- 🖼️ **인스타그램 가져오기** - 게시글 링크로 포스터를 선택·첨부하고, 본문을 편집해 일정 제목에 반영
- 📱 **PC / 모바일 분기** - 화면 너비 1100px를 기준으로 전용 페이지·레이아웃 제공
- 📲 **Flutter 앱** - 공개 모바일 웹에 맞춘 화면 구성, 한국어 YouTube 플레이어·전체화면, Otto OTA 자가 업데이트
- 🔔 **푸시 알림(FCM)** - 봇 정지·세션 만료 등 운영 알림을 원인·조치와 함께 발송

---

## 🏗 시스템 구조

![시스템 구조도](docs/images/architecture.png)

| 구성 | 역할 |
| --- | --- |
| **Caddy** | 리버스 프록시 · 자동 HTTPS. prod/dev 도메인을 각 컨테이너로 분기 |
| **frontend-prod / frontend(dev)** | 같은 소스를 정적 빌드(nginx) / Vite watch 두 갈래로 서빙 |
| **backend (Fastify)** | REST API + 봇 스케줄러(node-cron)를 한 프로세스에서 운영 |
| **MariaDB** | 일정·멤버·앨범·영상 등 도메인 데이터 (다른 서비스와 공유하는 인스턴스) |
| **Meilisearch** | 일정 전문 검색 색인 (쓰기 시점마다 동기화) |
| **Redis** | 월별 일정 등 조회 캐시 |
| **RustFS (S3 호환)** | 이미지·포스터 원본/리사이즈본 저장 |
| **Flutter 앱** | 웹과 동일 화면 + FCM 수신, Otto로 인앱 자가 업데이트 |

### 일정 수집 파이프라인

봇은 **채널별 자동 등록**과 **검토 후 등록** 두 갈래로 나뉩니다.

```
YouTube/X 봇   ──▶ 채널·계정 단위 수집 ──▶ 일정 자동 생성
커뮤니티 수집 봇 ──▶ 게시글 본문 크롤 ──▶ Gemini로 정형화·분류·중복판단
                                        └─▶ 수집 큐(검토 대기) ──▶ 관리자 푸시(FCM)
                                                                 └─▶ 확인·보완 후 등록
```

- 게시글은 글 단위로 처리 이력을 남겨 **같은 글을 다시 분석하지 않습니다**(LLM 호출 절약).
- 이미 있는 일정과 대조해 중복을 걸러냅니다. 유튜브 항목은 **일정을 생성하는 전용 봇이 담당하는 시리즈만** 큐에서 제외하고, 비정기·일회성 출연은 검토 대상으로 남깁니다.
- 날짜가 아직 안 잡힌 일정도 큐에 담아 두고, 다음 수집 때 날짜가 정해지면 **기존 항목을 갱신**합니다.

---

## 🖥️ PC 일정 관리

- **일정 목록:** 달력에서 날짜를 선택하고 카테고리로 필터링합니다. 편집 모드 전환 없이 각 일정 오른쪽의 수정·삭제 아이콘을 사용하며, 제목을 누르면 공개 상세로 이동합니다.
- **목록 표시:** 제목은 최대 두 줄, 카테고리와 출처는 아래 줄에 표시합니다. 일반 목록·검색 결과·날짜 미정 목록에서 같은 구성을 사용합니다. X는 삭제만 제공하고 자동 생일은 수정·삭제할 수 없습니다.
- **사전 관리:** `/admin/schedule/dict`의 **단어 사전**은 형태소·초성 추천 검색어용이며, **검색 별칭**은 `건대 → 건국대학교`처럼 검색어를 연결하는 용도입니다. 직접 별칭을 추가·수정·삭제하거나 학교명에서 생성한 자동 약칭을 켜고 끌 수 있습니다.
- **예능 등록:** 일반 등록과 큐 검토 모두 기존 방송사·플랫폼을 선택하고 포스터·썸네일을 첨부할 수 있습니다.

## 📱 모바일 관리자

운영 사이트의 [`/admin`](https://fromlog.caadiq.co.kr/admin)에서 로그인합니다. 앱 설치 없이 모바일 브라우저에서 이용할 수 있으며, 사이드바로 관리 화면을 이동합니다.

| 화면 | 지원 기능 |
| --- | --- |
| 홈 | 검토 대기 건수, 전체 일정 수, 빠른 작업, 최근 활동 |
| 수집 큐 | 검색·등록순/날짜순/이름순 정렬, 무시, 내용 보완 후 일정 등록 |
| 일정 관리 | 날짜별 캘린더·검색·카테고리 필터, 일정 추가·수정·삭제 |
| 활동 로그 | 기간·분류·행위자·오류 필터, 상세 기록, 페이지 직접 입력 |
| 고정 링크 | 추가·수정·삭제, 공개 여부·표시 기간·순서 변경 |
| 테마 | 앨범 기반 자동 색상, 수동 색상, 재추출 |
| 영상 관리 | 검색·채널/카테고리/형식 필터, 등록·수정·삭제, 페이지 이동 |
| 봇 관리 | YouTube·X·일정 수집 봇 추가·수정, 시작/정지·동기화·삭제 |

- **일정 추가:** 유튜브·X·예능·행사·기타를 지원합니다.
- **일정 수정 및 큐에서 등록:** 유튜브·예능·행사·기타를 지원합니다. 콘서트·팬사인회·티켓팅처럼 복잡한 전용 폼은 PC 관리자에서 처리합니다.
- **포스터·제목:** 포스터 추가창에서 파일 첨부·인스타그램 링크·기존 일정 중 선택합니다. 기존 일정의 이미지는 검색·미리보기 후 복사해 첨부하며, 반복 예능도 파일을 다시 준비할 필요가 없습니다. 행사 제목 옆 인스타그램 버튼으로 본문을 가져와 원하는 제목으로 편집할 수 있습니다.
- **모바일 입력:** 전체화면 편집창, 날짜/시간 픽커 자동 스크롤, 키보드 높이 대응, 저장 중 중복 요청·닫기 방지를 적용했습니다.

모바일 관리자 최초 운영 반영은 2026-09-25입니다. 이후 전체 검증에서 발견한 수정 사항과 현재 배포 상태는 아래 기록을 참고하세요.

## 검증 및 최신 배포

문서 갱신 기준: **2026-11-09**. 구현·검증 완료와 운영 프론트 배포는 구분합니다.

- **마지막 운영 프론트 배포 기록: 2026-11-09.** 관리자 접속 시 로그인 폼 순간 노출을 수정했습니다. 11/05에는 PC 봇 관리의 아이콘 액션과 모바일 달력 전환·관리자 로그인 복구 수정을 반영했습니다.  PC 일정 관리자 목록 A안과 검색 별칭 사전 화면까지 운영 반영했습니다. 포스터 재사용은 10/15, 예능 큐의 방송사 선택·썸네일과 봇 알림 구분 개선은 10/14에 반영했습니다.
- **검색:** 운영 엔진은 Meilisearch입니다. 설명·방송사 검색, 별칭 확장, 프로그램명·회차 정렬을 개선했으며 공용 API를 사용하는 PC·모바일·앱에 적용됩니다. OpenSearch/Nori 비교 실험은 종료했고 테스트 컨테이너·색인 데이터는 10/16에 삭제했습니다. 비교 결과와 재현 도구는 보존합니다.
- **봇 자동 복구:** 일시적인 통신 장애는 비활성화 대신 복구 대기로 전환하여 최대 30분 간격으로 재시도합니다. 수동 정지는 유지하며 관리자 목록에서 다음 재시도 시각을 확인할 수 있습니다. [상세 정책](docs/operations.md#봇과-알림)
- **X 반복 알림 개선 (10/31):** 수집 요청 제한을 20초로 늘렸습니다(YouTube는 10초 유지). 첫 일시적 실패는 로그로 남기며, 5분 이상 실패가 이어진 뒤 재시도도 실패하거나 최근 10분 내 3회 실패할 때 장애 알림을 보냅니다. 이후 최소 3회 연속 성공하고 첫 연속 성공부터 5분 이상 지나야 안정화로 판단하며, 장애 알림을 보냈던 경우에만 복구 알림을 보냅니다. 안정화 전 실패는 같은 장애로 묶고 판단 상태를 Redis에 보관합니다.
- **봇 오류 진단 (10/19):** 요청 대상·경과 시간·제한 시간·HTTP 상태·실패 단계·원본 오류 코드를 기록합니다. 최초 실패는 활동 상세의 원본 기록, 후속 재시도 실패는 서버 로그에서 확인합니다. 인증 정보·요청 쿼리·응답 본문은 기록하지 않습니다. [진단·알림 검증 기록](docs/validation/bot-network-recovery.md)
- **프론트 후속 수정 (10/19 구현, 11/05 운영 반영):** 모바일 달력·년월 선택기의 펼침/상승 전환과 빠른 연속 입력, 순간 스크롤바 문제를 보완했습니다. PC·모바일 관리자 인증 확인은 브라우저 복귀·재연결 때 재확인하고 일시적 오류만 최대 2회 재시도합니다. 두 변경은 개발 환경과 운영 번들에서 검증했습니다. [달력 검증](docs/validation/09-mobile-public-media.md) · [인증 복구 검증](docs/validation/01-auth-access.md)
- **서버:** 개발/운영 공용 백엔드에 적용된 인증·수집·장애 복구 수정과 함께 준비 상태 검사, 종료 대기 및 로그 회전 설정을 반영했습니다.
- **앱:** Otto **2.0.0+139 / Android versionCode 2139**. 검색 C안과 공개 웹 변경을 반영했으며 전체 Flutter 테스트 125개를 통과했습니다. 관리자 기능은 모바일 웹에서 이용합니다.
- **확인 범위:** PC/모바일 웹의 단계별 검증은 완료했습니다. 앱은 자동 검사·Waydroid 탐색과 일부 사용자 실기기 확인을 진행했으며, 실기기 전체 흐름·푸시 수신·성능 등 남은 항목을 별도로 추적합니다.

[전체 검증 현황](docs/site-validation-plan.md) · [최신 운영 배포 기록](docs/deployments/2026-11-09.md) · [배포 이력](docs/deployments/) · [앱/웹 반영 기록](docs/validation/app-web-parity.md)

---

## 해외 콘서트 데이터

- 해외 콘서트의 날짜·시작 시간은 **공연장 현지 시간**으로 등록합니다. X 게시글의 게시 시각과 구분합니다.
- 2026 해외투어 큐 4건과 2025 해외투어 11회차를 등록했으며, 2025 공연은 회차별 세트리스트와 도쿄 공식 MD 이미지를 보완했습니다. 확인하지 못한 지역의 MD는 미등록 상태입니다.
- 출처·회차별 시간·검증 범위는 [2026 해외 콘서트 큐 등록](docs/data-updates/2026-10-19-concert-queue.md)과 [2025 해외투어 보완 기록](docs/data-updates/2026-10-19-overseas-tour-2025.md)에 정리했습니다.

## 📁 프로젝트 구조

```
fromlog/
├── frontend/                 # React 18 + Vite 프론트엔드
│   └── src/
│       ├── api/              # API 클라이언트 (public / admin)
│       ├── components/       # 공통 / pc / mobile 컴포넌트
│       ├── pages/            # pc(public·admin) / mobile(public·admin) 페이지
│       ├── routes/           # 라우트 정의 (pc·mobile 분기)
│       ├── hooks/            # 커스텀 훅
│       ├── stores/           # Zustand 스토어
│       ├── utils/            # 유틸리티
│       └── App.jsx           # PC/모바일 분기 진입
│
├── backend/                  # Fastify 5 백엔드
│   └── src/
│       ├── plugins/          # db / redis / auth / meilisearch / scheduler
│       ├── routes/           # auth, members, albums, schedules, videos, push, stats, admin
│       ├── services/         # youtube · x · festival(일정 수집 봇) · meilisearch · image · videos · push
│       ├── schemas/          # 요청/응답 스키마
│       ├── config/           # 환경변수 통합 관리
│       ├── utils/            # cache / log / transaction 등
│       ├── app.js            # Fastify 앱 설정
│       └── server.js         # 진입점
│
├── app/                      # Flutter 안드로이드 앱 (Otto OTA 배포)
│   └── lib/
│       ├── models/           # 데이터 모델
│       ├── views/            # 화면 (홈·멤버·앨범·일정)
│       ├── services/         # API 클라이언트 · 푸시(FCM) · 다운로드
│       ├── core/             # 라우터 · 상수 · 팔레트 · 포맷 유틸
│       └── update/           # 인앱 자가 업데이트(SplashGate)
│
├── tools/search-lab/         # 격리된 검색 엔진 비교·개선 검증 도구
├── docs/                     # 설계·API·개발 기록·배포 이력·검증 결과·시안
└── docker-compose.yml        # frontend(dev) / frontend-prod / backend / meilisearch / redis
```

---

## 🛠️ 기술 스택

### Frontend

| 기술                       | 설명                       |
| -------------------------- | -------------------------- |
| **React 18**               | UI 라이브러리              |
| **Vite 5**                 | 빌드 도구 / 개발 서버      |
| **TailwindCSS 3**          | CSS 프레임워크             |
| **Zustand 5**              | 전역 상태 관리             |
| **TanStack React Query 5** | 서버 상태 / 데이터 패칭    |
| **React Router 6**         | 라우팅                     |
| **framer-motion**          | 애니메이션                 |
| **@dnd-kit**               | 드래그 앤 드롭             |
| **Swiper**                 | 슬라이드 / 갤러리          |
| **matchMedia**             | 뷰포트 너비 기준 PC / 모바일 분기 |

### Backend

| 기술                  | 설명                                 |
| --------------------- | ------------------------------------ |
| **Node.js 20**        | 런타임 환경                          |
| **Fastify 5**         | 웹 프레임워크                        |
| **MySQL2**            | MariaDB 연동                         |
| **Meilisearch**       | 전문 검색 엔진                       |
| **ioredis (Redis 7)** | 캐싱                                 |
| **@fastify/jwt**      | JWT 인증                             |
| **AWS SDK S3**        | 이미지 스토리지 (RustFS S3 호환)     |
| **sharp**             | 이미지 리사이즈/변환                 |
| **node-cron**         | 봇 스케줄러                          |
| **bcrypt**            | 비밀번호 해시                        |
| **kiwi-nlp / inko**   | 형태소·초성 추천 검색어              |
| **firebase-admin**    | FCM 푸시 알림 발송                   |
| **@fastify/swagger + Scalar** | API 문서                     |

### App (Flutter)

| 기술                     | 설명                          |
| ------------------------ | ----------------------------- |
| **Flutter 3**            | 안드로이드 앱                 |
| **Riverpod**             | 상태 관리                     |
| **firebase_messaging**   | 푸시 알림 수신                |
| **kakao_map_sdk**        | 네이티브 지도                 |
| **ota_update**           | 인앱 자가 업데이트 (Otto)     |
| **webview_flutter**      | 유튜브 IFrame 플레이어 직접 구동 (응원법 싱크) |

---

## 🚀 개발 & 실행

### Docker (권장)

```bash
docker compose up -d --build fromlog-backend fromlog-frontend meilisearch redis
docker compose logs -f fromlog-frontend fromlog-backend
```

> 개발 프런트는 Vite, 백엔드는 `node --watch`로 수정 사항을 반영합니다. MariaDB·RustFS와 외부 Docker 네트워크 `app`·`db`는 별도로 준비해야 합니다.

**프로덕션 / 개발 병행 서빙**

| 도메인 | 컨테이너 | 내용 |
| --- | --- | --- |
| `fromlog.caadiq.co.kr` | `fromlog-frontend-prod` | `vite build` 결과물을 nginx로 정적 서빙 |
| `dev.fromlog.caadiq.co.kr` | `fromlog-frontend` | Vite watch — 수정 즉시 반영 |

프론트 수정은 dev 도메인에서 확인한 뒤, 아래 한 줄로 프로덕션에 반영합니다.

```bash
docker compose up -d --build --no-deps fromlog-frontend-prod
```

위 운영 프런트 배포 명령은 백엔드가 이미 실행 중인 환경 기준입니다. 백엔드는 dev/prod 공용이므로 소스 수정도 운영에 영향을 줍니다. 백엔드 실행 설정을 변경했다면 해당 서비스만 재생성하고 `/api/ready`가 200인지 확인합니다. 상세 절차와 롤백 주의사항은 [운영 안내](docs/operations.md)를 참고하세요.

Meilisearch·Redis를 포함한 Compose 서비스에는 `restart: unless-stopped`가 설정되어 있습니다. 프로세스 종료나 Docker 재시작 시 재기동하지만, 수동으로 정지한 컨테이너는 자동으로 시작하지 않으며 `unhealthy` 판정만으로 재시작하지도 않습니다.

### 앱 (Flutter)

```bash
cd app && otto-publish "변경사항"   # 빌드 + Otto 업로드 → 폰에서 자가 업데이트
```

### 로컬 개발 모드

```bash
# 프론트엔드
(cd frontend && npm ci && npm run dev)

# 백엔드
(cd backend && npm ci && npm run dev)
```

### 환경 변수

`.env` 파일에 설정합니다 (주요 항목):

```env
# DB (MariaDB)
DB_HOST=mariadb
DB_USER=fromlog
DB_PASSWORD=your_password
DB_NAME=fromlog

# 인증 / 검색 / 캐시
JWT_SECRET=...
MEILI_MASTER_KEY=...
REDIS_HOST=fromlog-redis

# S3 호환 스토리지 (RustFS)
RUSTFS_ENDPOINT=...
RUSTFS_ACCESS_KEY=...
RUSTFS_SECRET_KEY=...
RUSTFS_BUCKET=...
RUSTFS_PUBLIC_URL=...

# 외부 API
GOOGLE_API_KEY=...   # YouTube Data API
GEMINI_API_KEY=...   # 일정 수집 봇(게시글 정형화)
GOOGLE_OAUTH_CLIENT_ID=...  # 관리자 구글 로그인 (선택)
ADMIN_GOOGLE_EMAILS=...    # 로그인 허용 구글 계정, 쉼표로 구분
KAKAO_REST_KEY=...   # 카카오맵 장소 검색

# 푸시 알림 (FCM)
PUSH_ADMIN_KEY=...      # 앱이 운영 알림 수신 기기로 등록할 때 사용
PUSH_INTERNAL_KEY=...   # 내부 스크립트가 알림 발송 시 사용
```

> FCM 키 파일 2개는 **git에 포함되지 않습니다**.
> - `app/android/app/google-services.json` (앱)
> - `backend/firebase-service-account.json` (서버 발송용)

### 관련 문서
- [작업 인수인계서](docs/claude-handoff.md) — 최근 운영 상태와 이어서 확인할 일정 큐

- [사이트 전체 검증 계획 및 진행 현황](docs/site-validation-plan.md)
- [11/09 운영 배포](docs/deployments/2026-11-09.md) — 관리자 로그인 폼 순간 노출 수정
- [11/05 운영 배포](docs/deployments/2026-11-05.md) — PC 봇 아이콘·달력 전환·로그인 복구
- [10/16 운영 배포](docs/deployments/2026-10-16.md) — PC 일정 목록 A안·검색 별칭 관리
- [검색 개선·별칭 사전 검증](docs/validation/search-improvements-2026-10-15.md) — 검색 API·관리자 별칭 탭 운영 반영
- [Meilisearch / OpenSearch + Nori 비교 결과](docs/validation/search-comparison-2026-10-15.md) — 격리 실험, 운영 검색 유지
- [봇 오류 진단·X 반복 알림 개선](docs/validation/bot-network-recovery.md)
- [모바일 달력 전환 검증](docs/validation/09-mobile-public-media.md)
- [관리자 로그인·세션 복구 검증](docs/validation/01-auth-access.md)
- [운영·장애 복구 안내](docs/operations.md)
- [앱/웹 반영 기록](docs/validation/app-web-parity.md)
- [시스템 구조](docs/architecture.md)
- [API 명세](docs/api.md)
- [개발·배포 및 변경 기록](docs/development.md)
- [활동 로그](docs/logs.md)
- [모바일 관리자 점검 기록](docs/mobile-admin-audit-2026-09-25.md)

---

## 🌐 접속

- **서비스**: https://fromlog.caadiq.co.kr
- **개발 서버**: https://dev.fromlog.caadiq.co.kr
- **앱**: Otto(`otto.caadiq.co.kr`)를 통해 배포 — 인앱 자가 업데이트

---

## 📄 라이선스

[MIT License](LICENSE)
