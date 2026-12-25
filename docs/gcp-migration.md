# GCP 프로젝트 통합 계획

작성: 2026-12-18. 갱신: 2026-12-19. 상태: **전체 완료.** 기존 프로젝트는 2027-01-18 이후 영구 삭제 예정

두 프로젝트에 나뉜 fromlog의 구글 기능을 새 프로젝트 하나로 옮기고 기존 두 개를 종료한다.
기존 프로젝트를 종료했으므로 아래의 되돌리기는 2027-01-18 전에 [삭제 대기 목록](https://console.cloud.google.com/cloud-resource-manager?pendingDeletion=true)에서 프로젝트를 복원한 뒤에만 가능하다.

> 이 저장소는 공개다. API 키, 서비스 계정 키, `.env` 값은 이 문서에 적지 않는다.

## 현재 구성 (2026-12-19, 이전 완료 시점)

| 표시 이름 | 프로젝트 ID | fromlog가 쓰는 기능 | 결제 |
|---|---|---|---|
| fromis-9 | `fromis-9-483413` | 없음. 12/19 종료 | 해당 없음 |
| fromlog-old (이전 이름 fromlog) | `fromis9-e3a0a` | 없음. 12/19 종료 | 해당 없음 |
| **fromlog (신규)** | `fromlog` (번호 386460043260) | YouTube 키, 해외 장소 검색(Places), 관리자 구글 로그인, 앱 푸시(Firebase) | 연결됨 |

- YouTube 호출은 하루 약 2,250회, 일일 할당량은 기본값 10,000.
- 푸시 등록 기기는 1대.
- 일정 봇의 `GEMINI_API_KEY`는 `Gemini Free`(`gen-lang-client-0835681380`) 소속이며 **이전 대상이 아니다**. 이 프로젝트와 `Translate` 키를 지우지 않는다. 결제가 연결된 새 프로젝트로 옮기면 무료 등급을 쓰지 못할 수 있다.

## 1단계: 새 프로젝트 준비

서비스 영향 없음.

- [x] 기존 `fromis9-e3a0a`의 표시 이름을 `fromlog-old`로 변경
- [x] 프로젝트 생성, ID와 표시 이름 모두 `fromlog`
- [x] 기존 결제 계정 연결. 결제 연결 한도(3개)에 걸려, 30일간 호출이 없던 `Gemini API`(`gen-lang-client-0580338633`)의 결제를 해제하고 연결. 이 프로젝트는 12/18 종료, 2027-01-17 이후 영구 삭제 예정
- [x] YouTube Data API v3, Places API (New) 사용 설정

완료 기준: 새 프로젝트에 결제와 API 2개가 활성 상태로 보인다.

## 2단계: YouTube와 해외 장소 검색

선행: 1단계. 두 기능이 `GOOGLE_API_KEY` 하나를 함께 쓰므로 같이 옮긴다.

- [x] `backend/src/routes/admin/places.js`를 Places API (New) Text Search로 변경. 화면이 쓰는 기존 응답 형식은 유지
- [x] Places를 켤 때 콘솔이 표시한 자동 생성 키가 목록에 없는지 확인
- [x] 새 API 키 `fromlog-backend` 발급, 위 API 2개만 허용
- [x] **사용자**: `.env`의 `GOOGLE_API_KEY` 교체
- [x] 백엔드 재생성 (12/18 22:26)

확인 완료: 재생성 직후 실행된 YouTube 봇 9개 정상 조회, 장소 검색 라우트의 실제 호출 성공. 관리자 화면에서의 검색은 아직 확인하지 않음.
되돌리기: 이전 키와 `places.js` 복원 후 백엔드 재생성.

## 3단계: 관리자 구글 로그인

선행: 1단계.

- [x] OAuth 동의 화면 구성 (앱 이름 `fromlog`, 외부). 기존 프로젝트와 같이 "테스트 중", 테스트 사용자 0명
- [x] 웹 클라이언트 `fromlog-web` 생성. 승인된 JavaScript 원본: `https://fromlog.caadiq.co.kr`, `https://dev.fromlog.caadiq.co.kr`
- [x] `.env`의 `GOOGLE_OAUTH_CLIENT_ID` 교체 (클라이언트 ID는 비밀값이 아님)
- [x] 백엔드 재생성 (12/19 05:19)
- [x] **사용자**: 개발·운영 주소에서 관리자 구글 로그인 (12/19 성공)

확인 완료: 두 주소의 `/api/auth/config`가 새 ID를 반환하고, 구글 로그인 버튼 요청이 두 주소에서 허용됨.
확인: 개발·운영 주소에서 각각 관리자 구글 로그인 성공. 새 설정이 적용되는 데 몇 시간이 걸릴 수 있다.
되돌리기: 이전 클라이언트 ID(`fromis-9-483413`의 클라이언트 목록에서 확인)로 복원 후 백엔드 재생성.

## 4단계: 앱 푸시

선행: 1단계. 새 앱을 설치하고 실행하기 전까지 그 기기로 푸시가 오지 않는다.

- [x] 새 프로젝트에 Firebase 추가(Blaze 요금제, 애널리틱스 끔), 안드로이드 앱 `com.caadiq.fromlog` 등록
- [x] 기존 파일 백업(서버 홈의 `~/.local/share/fromlog-gcp-backup/`) 후 `app/android/app/google-services.json` 교체 (git 미추적)
- [x] **사용자**: 새 서비스 계정 키를 내려받아 `backend/firebase-service-account.json`에 배치 (git 미추적)
- [x] `otto-publish`로 앱 발행(2.0.0+140), 백엔드 재시작 (12/19)
- [x] **사용자**: 사용 중인 기기 1대에서 앱 업데이트 후 실행. 나머지 1건은 9월 이후 기록이 없는 예전 등록(에뮬레이터로 추정)
- [x] `device_tokens`의 이전 토큰 2건 삭제
- [x] **사용자**: 시험 푸시가 기기 알림창에 표시되는 것 확인 (12/19). 앱이 열려 있으면 알림창 대신 앱 안에 잠깐 표시된다

확인: `POST /api/push/test`로 사용 중인 기기에서 수신.
되돌리기: 이전 JSON 2개를 복원하고 백엔드 재시작, 앱 재발행.

## 5단계: 기존 프로젝트 종료

사용자 요청으로 관찰 기간 대신 기능 시험을 통과한 뒤 바로 진행했다.

- [x] 기존 두 프로젝트의 API 사용량에 fromlog 호출이 없는지 확인. `/docker`의 설정·소스 파일에도 기존 프로젝트 참조 없음
- [x] 남길 데이터가 없는지 확인 (두 프로젝트 모두 Storage 버킷 없음, Firebase에 Firestore 없음)
- [x] YouTube 할당량은 두 프로젝트가 모두 기본값으로 동일. `fromis-9`의 95% 사용량 경보는 웹훅 주소가 잘못되었고 서버에 수신 기능도 없어, 사용자 결정으로 새 프로젝트에 만들지 않음
- [x] 종료 직전 사용자 확인
- [x] `fromis-9-483413`, `fromis9-e3a0a` 종료 (12/19)
- [x] 종료 후 YouTube·장소 검색·구글 로그인 버튼·푸시·Gemini 키 재확인
- [x] 관련 문서 갱신

## 백엔드 재생성

`.env`는 컨테이너 생성 시 읽으므로 `docker restart`로는 반영되지 않는다.

```bash
cd /docker/fromlog && docker compose up -d --force-recreate --no-deps fromlog-backend
```
