# 길동무 (어르신 길 안내 + 수도권 환승 도우미)

> 병합 진행 중: 기존 길동무(빌드 없는 웹앱)는 `legacy/` 에 그대로 있고, 이 폴더의 새 앱(Vite+React+TS)으로 기능을 옮기는 중입니다.
> 지금까지 옮긴 것: 역할 선택(어르신/가족), Firebase로 두 휴대폰 연결(`?pair=` 연결 링크, 기존 `gd_` 저장 키 그대로 사용),
> 가족이 보낸 도착지를 어르신 폰에서 바로 길 찾기, 어르신 위치 보내기·도착 알림. 나침반(도보 구간)·가족이 보낸 로드뷰 안내, 버스 좌표 하차 알림(400m 다음에 내려요 · 60m 지금 내려요, 설정 키 gd_alightM), 역방향 탑승 예방(타기 전 방면·다음 역 확인, 버스 '지나친 것 같아요' 감지: 내릴 곳에서 가장 가까웠던 거리보다 여유 이상 멀어지면 알림. 여유 = 300m + 정류장 순서대로 본 노선의 계획된 멀어짐 최댓값(빙 돌아가는 노선 대비), 정류장 좌표가 없으면 600m), 가족 화면(장소 찾기로 도착지 보내기, 약도, 방향 안내 보내기). 홈 화면 설치(서비스 워커 등록), 카톡 안 브라우저 → 크롬으로 다시 열기, 카톡 공유(연결 링크·길 안내 ?go= 링크, 기존 링크와 호환), 말소리를 못 내면 알림음.
> 배포: GitHub Pages (`.github/workflows/pages.yml`, main 푸시 때 빌드해서 올림). 처음 한 번 Settings → Pages → Source 를 "GitHub Actions" 로 바꿔야 합니다. 서버가 없으므로 Pages에서는 설정에 ODsay 길 찾기 키를 넣기 전까지는 서울 지하철·가까운 걷기 길만 안내하고, 그 밖의 곳은 못 찾는다고 알립니다(VITE_STATIC_DEMO). 시연용 샘플 길은 설정의 시험 모드를 켠 폰에서만 나옵니다. 기존 앱은 /gildongmu/legacy/ 에 함께 올라갑니다. 넷리파이는 쓰지 않습니다.


65세 이상 어르신이 서울·수도권 전철·버스를 **거꾸로 타지 않고, 헤매지 않고** 갈아탈 수 있도록 돕는 웹 앱입니다.
복잡한 지도 대신 "지금 해야 할 단 하나의 행동"을 큰 글씨·큰 버튼·음성으로 안내합니다.

**뒤로 가기 규칙**: 첫 화면과 처음 역할 고르는 화면 말고, 한 단계 들어간 화면에는 왼쪽 위에 작은 [← 뒤로]가 있습니다(장소 고르기, 길 고르기, 가족의 방향 보내기, 설정, 나침반, 로드뷰). 큰 버튼 개수(어르신 화면 2개 이하)에는 넣지 않습니다. 길 안내(걷기·타기·방향 확인) 화면은 화살표 글자가 열차·버스 방향으로 읽힐 수 있어 화살표 없이 [뒤로]만 쓰고, 누르면 "길 안내를 그만할까요?" 확인창이 뜹니다(폰의 뒤로 버튼과 같은 동작). 내릴 곳·지나침 알림 화면은 결정을 해야 하는 화면이라 뒤로 버튼을 두지 않습니다.

- 프론트엔드: Vite + React + TypeScript
- 백엔드 프록시: Express + TypeScript (ODsay API 키를 서버에만 보관)
- 테스트: Vitest

> ODsay API 키가 없어도 **Mock 모드**로 바로 시연할 수 있습니다. 샘플 경로는 *청량리역 → 서울대병원* (전철 + 환승 + 버스)입니다.

---

## 1. 로컬 실행 가이드

### 준비물
- Node.js **20.19 이상** (22 LTS 권장) — `node -v` 로 확인
- Git

### 설치
```bash
git clone https://github.com/keumuek7-glitch/senior-transit-helper.git
cd senior-transit-helper
npm install          # 프론트 + backend-proxy(워크스페이스) 의존성을 한 번에 설치
```

### 환경 변수 (선택)
키 없이 Mock 모드로 쓸 거라면 이 단계는 건너뛰어도 됩니다(키가 없으면 자동으로 Mock 모드).

```bash
cp backend-proxy/.env.example backend-proxy/.env
```
Windows PowerShell: `Copy-Item backend-proxy/.env.example backend-proxy/.env`

| 변수 | 설명 | 기본값 |
|---|---|---|
| `ODSAY_API_KEY` | ODsay LAB에서 발급한 키. **절대 커밋하지 마세요** (`.env`는 `.gitignore`에 포함) | 비어 있음 |
| `USE_MOCK_ODSAY` | `true`면 샘플 응답 사용, `false`면 실제 ODsay 호출 | 키가 없으면 `true`처럼 동작 |
| `PORT` | 프록시 포트 | `8787` |

### 단위 테스트
```bash
npm test             # vitest run (tests/coreLogic.test.ts + backend-proxy/tests/server.test.ts)
npm run test:watch   # 파일 저장 시 자동 재실행
npm run typecheck    # 타입 검사
```

### 개발 서버 실행 (프론트 + 프록시 동시)
```bash
npm run dev
```
- 프론트: http://localhost:5173
- 프록시: http://localhost:8787 (`/api/health` 로 모드 확인)
- 프론트의 `/api/*` 요청은 `vite.config.ts`의 프록시 설정으로 8787번에 전달됩니다.

따로 띄우고 싶으면 터미널 두 개에서 `npm run dev:api`, `npm run dev:web`.

### 프로덕션 빌드
```bash
npm run build                          # 타입 검사 → dist/ (프론트) → backend-proxy/dist/ (서버)
npm start --workspace backend-proxy    # 빌드된 프록시 실행 (backend-proxy 폴더 기준으로 .env 를 읽음)
```

### 휴대폰에서 시연하기
`npm run dev:web -- --host` 로 띄우면 같은 Wi‑Fi의 휴대폰에서 `http://<PC IP>:5173` 으로 접속할 수 있습니다.
단, 위치(GPS)·음성 일부 기능은 브라우저 보안 정책상 **HTTPS 또는 localhost에서만** 동작할 수 있습니다.

---

## 2. 시연 순서 (Mock 모드)

1. 첫 화면에서 **🏥 서울대병원** 버튼을 누릅니다. (위치를 못 잡으면 길을 찾지 않고 위치를 켜라고 알립니다. 설정의 시험 모드에서는 청량리역 부근 시연 좌표를 씁니다)
2. 경로 선택 화면에 **🟢 편하게 걷기 / 🔵 빨리 가기** 두 개만 나옵니다.
3. **이 길로 안내 시작** → 단계별 카드가 나오고 음성으로 읽어 줍니다.
4. 화면 아래 **🛠 개발자 테스트 패널**을 열어 상황을 흉내 냅니다.

| 버튼 | 하는 일 |
|---|---|
| 탑승 처리 | "열차를 탔어요"와 같음 |
| 다음 역 도착 | 다음 정차역을 관측한 것으로 처리 (도보 단계에서는 "도착했어요") |
| 역방향 역 감지 | 탑승역 반대쪽 이웃 역(예: 청량리 → 회기)을 관측 → 반대 방향 경고 |
| 서행 테스트 | 현재 역을 관측한 뒤, 다음 역 예상 시간의 1.4배를 흘려보냄 → `TIMER_DRIFT_HOLD` |
| 시간 +1분 | 시뮬레이션 시계를 1분 앞당김 |
| 앱 재실행(10분 후) 흉내 | 세션 저장 → 10분 뒤 복원 → 하차 경과 경고 배너 |
| 처음으로 / 세션 삭제 | 진행 중 세션을 지우고 첫 화면으로 |

| 경로 선택 | 서행(TIMER_DRIFT_HOLD) | 역방향 의심 |
|---|---|---|
| ![경로 선택](docs/screenshots/route-choice.png) | ![서행](docs/screenshots/drift-hold.png) | ![역방향](docs/screenshots/wrong-direction.png) |

보호자 목적지 공유 링크 예시:
`http://localhost:5173/?dest=서울대병원&ex=126.999&ey=37.5797` (ex=경도, ey=위도, 수도권 범위 밖 좌표는 거절)

---

## 3. 구조

```
src/
  core/
    parser/odsayRouteParser.ts            ODsay 응답 → RouteCandidate[]
    classifier/seniorRouteClassifier.ts   편하게 걷기 / 빨리 가기 이분화
    stateMachine/
      transitStateMachine.ts              전철·버스 구간 상태 머신
      multiLegManager.ts                  SUBWAY_LEG ↔ TRANSFER_WALK_LEG ↔ BUS_LEG
      routeLegBuilder.ts                  RouteCandidate → RouteLeg[]
      subwayStationMapper.ts              노선 마스터 슬라이싱·역간 시간 보정
      sessionTimeReconciler.ts            앱 종료 동안 경과 시간 보정·하차 경과 경고
    metadata/                             노선색, 환승·출구 데이터 타입과 조회
    tts/guidanceSpeechBuilder.ts          카드 글 + TTS 문장 단일 소스, 발음 전처리
    guardian/                             SOS 문자, 보호자 목적지 링크
    types.ts
  hooks/                                  카드 자동 발화, 세션 저장/복원
  services/                               길 찾기(routeService: 가져오는 곳 교체·저장·하루 상한), 프록시/ODsay 클라이언트, Web Speech 어댑터
  utils/currentLocationHelper.ts          GPS + 폴백 좌표
  components/ screens/ App.tsx            화면
  data/                                   샘플 ODsay 응답, 변환된 환승·출구 JSON
scripts/convertStationFacilities.ts       CSV/JSON → src/data/*.json 변환 CLI
scripts/buildSubwayGraph.ts               서울교통공사 공개 자료 → src/data/subwayGraph.json (npm run build:subway)
data/raw/seoul-metro/                     위 변환의 원본 자료 3개(UTF-8로 바꿔 둔 사본)
backend-proxy/src/server.ts               Express 프록시 (캐시·병합·Mock)
backend-proxy/src/middleware/rateLimiter.ts
tests/coreLogic.test.ts                   핵심 로직 단위 테스트
backend-proxy/tests/server.test.ts        프록시 테스트
```

### 환승·출구 데이터 변환
```bash
npm run convert:facilities -- --transfers scripts/sample-input/rail_transfers.csv \
                              --exits scripts/sample-input/station_exits.csv --out src/data
```

---

## 4. 핵심 규칙 요약

- **보행 보정**: 도보 시간 × 1.45 (`SENIOR_WALK_FACTOR`)
- **편하게 걷기 점수** (낮을수록 좋음): 보정 도보 분 × 1.5 + 환승 × 8 + 막장 환승역(노원·고속터미널·종로3가·왕십리·신도림) × 10 − 승강기 확인 환승역 × 3 + 총 시간 × 0.3
  → 가중치는 **임의로 정한 초기값**이며 실사용으로 조정이 필요합니다.
- **빨리 가기**: 보정 반영 총 소요 시간이 가장 짧은 경로. 환승 도보가 2분 이하이면 "촉박" 경고
- 두 경로가 같으면 **가장 편하고 빠른 추천 길** 한 장으로 합침
- **TIMER_DRIFT_HOLD**: 역 관측이 들어오는 상황(관측 모드)에서 마지막 확인 역 이후 다음 역 예상 시간의 1.35배가 지나도 다음 역이 확인되지 않으면, 시간 추정으로 위치를 앞당기지 않고 하차 알림도 보류합니다.
  관측 모드에서는 위치를 관측으로만 앞당기고, 관측이 전혀 없을 때(시간 전용 모드)만 시간 추정으로 진행합니다.
- **WRONG_DIRECTION_SUSPECTED**: 예정 정차 목록에 없는 역 또는 이미 지난 역이 관측되면
- **중복 발화 방지**: `spokenKeys`(Set)를 세션 전체가 공유. 환승/출구 카드는 카드가 직접 1회 읽고, 상위 디스패처는 도보 구간에서 말하지 않음
- **TTS**: Web Speech API, `ko-KR`, rate 0.88. `4-2번 문` → `4 다시 2번 문`, `30m` → `30미터`. 화면이 백그라운드면 알림·진동 후 복귀 시 다시 읽음
- **세션 저장**: localStorage, TTL 3시간, Set ↔ Array 직렬화
- **길 찾기 한 군데로 묶기(1단계, C안)**: 앱은 `services/routeService.ts`의 `getRoutes` 하나만 부릅니다. 길을 가져오는 곳(`RouteProvider`: 시연용 샘플 · 프록시 · 폰에서 ODsay 직접)은 갈아 끼울 수 있어, 나중에 서울시 공공자료로 앱이 직접 계산하는 방식(A안)을 provider 하나로 추가하면 됩니다. 설정에 ODsay 키가 있으면 폰에서 바로, 없으면 Pages 빌드는 '못 찾음'(시험 모드만 샘플)·개발 환경은 프록시를 씁니다. 키는 그 폰의 `gd_odsayKey`에만 저장되고 가족 연결·공유 링크에는 들어가지 않습니다.
- **길 저장(캐시)**: 길 후보를 폰에 저장(출발·도착 좌표 소수점 4자리 키, 3일, 최근 20곳). 같은 길은 바깥 서비스를 다시 부르지 않습니다. 설정에서 "저장에서 꺼낸 횟수 대 새로 찾은 횟수"를 볼 수 있어 적중률을 직접 재 볼 수 있습니다.
- **하루 상한**: 이 폰에서 바깥 서비스를 새로 부르는 횟수를 하루 30번으로 제한(저장에서 꺼낸 것은 세지 않음, 실패한 호출은 센 것으로 둠). 다 쓰면 "오늘은 길 찾기를 모두 썼어요…" 안내가 나옵니다. 30번·3일·20곳은 처음 정한 값이라 실제 한도와 사용량을 본 뒤 조절합니다.
- **프록시**: 좌표 소수점 4자리 정규화 키로 5분 캐시, 동시 요청 병합, 외부 호출 7초 타임아웃, IP당 분당 30회(초과 시 429 + Retry-After). 클라이언트 타임아웃 8초

### 서울 지하철 길을 앱이 직접 계산 (A안 1단계)

서울 지하철(서울교통공사 1~8호선 구간)만 타는 길은 **바깥 길 찾기 서비스를 거치지 않고 앱 안에서** 계산합니다. 횟수 제한·키·비용이 없습니다.
- 자료: 역 사이 시간·거리, 환승역 걸음 거리·시간, 역 좌표 (`data/raw/seoul-metro/README.md`에 출처·받는 곳). 공공누리 1유형/제한 없음이라 출처만 밝히면 됩니다(설정 화면에 표시).
- 만들기: `npm run build:subway` → `src/data/subwayGraph.json`. 자료가 서로 어긋나면(새 역·이름 변경·지선 변경·틀린 좌표) 조용히 틀린 지도를 만들지 않고 이유를 적어 멈춥니다. 테스트가 올려 둔 지도와 원본으로 만든 지도가 같은지도 확인합니다.
- 계산: `src/services/subwayRouter.ts`. 출발·도착에서 800m 안 역(이름 기준 4곳까지)에서 시작해 빠른 길과 갈아타기 적은 길을 찾고, ODsay 응답과 같은 모양으로 만들어 같은 변환기를 지납니다. 못 찾으면(null) 지금까지처럼 ODsay로 넘어갑니다.
- 자동 갱신: `.github/workflows/update-subway-data.yml`이 한 달에 한 번(매월 1일 12:17) 서울시 자료 페이지에서 가장 최근 CSV를 받아(`scripts/updateSubwayData.ts`) 지도를 다시 만들고 검사한 뒤, **main이 아닌 새 브랜치로 올려 Draft PR**을 엽니다. 바뀐 것이 없으면 아무것도 하지 않고, 합치는 것은 사람이 승인해야 합니다. 받기·지도 만들기·검사가 실패하면(새 역, 자료 모양 변경 등) 이유를 적은 이슈를 엽니다. 역 좌표(공공데이터포털)는 사람 확인(CAPTCHA)이 나올 수 있어 자동으로 받지 않습니다.
- 연결: `routeService`의 `local` — 앱이 찾은 길이 있으면 저장·하루 상한·바깥 호출을 쓰지 않고(`source: 'subway-local'`), 없으면 기존 흐름입니다.

**이 방식이 못 하는 것(바깥 길 찾기로 넘어가는 경우)**
- 9호선·공항철도·신분당선·경의중앙선·수인분당선·코레일 1호선·경춘선 등 서울교통공사 1~8호선 밖의 노선, 버스, 가까운 거리(직선 1km 미만).
- 자료에는 서울교통공사가 운영하는 구간만 있습니다(1호선은 서울역~청량리, 3·4·7호선도 일부). 그래서 **9호선이나 코레일 구간이 더 빠른 길이어도, 이 지도 안에서 찾은 느린 길이 나올 수 있습니다.** 이런 길을 바깥 길 찾기와 비교해 고르는 일은 아직 하지 않았습니다.
- 출구 번호, 빠른 하차 문, 요금은 자료에 없어 넣지 않았습니다(요금은 비워 둠).

**자료에서 확인한 문제와 처리**
- 좌표 파일의 일부 역(잠실새내·종합운동장·용답·신답·발산)은 옆 역과의 거리가 선로 거리와 크게 어긋나 **좌표를 쓰지 않습니다**. 이 역들은 길 중간에는 지나가지만 출발·도착 근처 역으로는 고르지 않습니다. 공사에서 좌표를 고쳐 주면 지도를 다시 만들 때 자동으로 다시 쓰입니다(`meta.unusedCoords`).
- 8호선 암사역사공원은 좌표 파일에 없어 같은 방식으로 제외됩니다.
- 이름이 다른 역(서울/서울역, 신내/신내역, 이수/총신대입구, 자양/뚝섬유원지)은 `NAME_ALIASES`로 맞춥니다.
- 2호선 성수지선·신정지선, 5호선 마천·하남 갈래, 6호선 응암 순환은 파일 순서만으로는 연결을 알 수 없어 `SEGMENTS`·`ONE_WAY_LOOP_LINES`에 적어 두었고, 환승 파일의 같은 호선 환승 줄(성수·신도림·강동)과 정확히 같아야 지도가 만들어집니다.

---

## 5. 가정 및 확인이 필요한 부분 (중요)

이 저장소는 확인되지 않은 값을 사실처럼 쓰지 않기 위해, 아래 항목을 **가정**으로 두었습니다. 실서비스 전 반드시 확인하세요.

1. **ODsay 응답 형식**: `result.path[].info.totalTime/payment`, `subPath[].trafficType`(1=지하철, 2=버스, 3=도보), `sectionTime`, `distance`, `stationCount`, `startName/endName`, `way`, `door`, `lane[0].name/subwayCode/busNo`, `passStopList.stations[].stationName/x/y`, 오류 시 `error` 필드 — 기억에 의존한 구조이며 실제 응답으로 검증하지 않았습니다. 특히 **`door`(빠른 환승 문 번호) 필드가 실제로 오는지, 어떤 의미인지 확인되지 않았습니다.** 없으면 환승 데이터(`rail_to_rail_guides.json`)의 값으로 보충합니다.
2. **ODsay 요청 파라미터**: `SX/SY/EX/EY/apiKey` (x=경도, y=위도)로 가정. 서버용 키는 ODsay에서 **호출 서버 IP 등록**이 필요할 수 있습니다.
   - **폰에서 직접 호출은 아직 실제 키로 시험하지 않았습니다.** ODsay가 브라우저(GitHub Pages 주소)에서 온 요청을 받아 주는지(CORS), URI 키의 도메인 검사가 실제로 걸리는지, 한 번 검색이 몇 건으로 세어지는지는 확인되지 않았습니다. 막히면 프록시 방식으로 돌아갑니다.
3. **샘플 데이터(`src/data/sampleOdsayResponse.json`)는 가상**입니다. 역 순서(1호선 회기~서울역, 4호선 성신여대입구~충무로 일부)는 실제 순서를 따랐지만, 소요 시간·거리·좌표(대략값)·문 번호(4-2, 7-1)·버스 번호(`예시 100`)·버스 정류장 이름은 시연용으로 만든 값입니다.
4. **노선 마스터의 역간 시간**은 모두 120초 균등 가정입니다(실제 구간 시간에 비율로 맞춤). 실제 역간 소요시간 공공데이터로 교체해야 합니다.
5. **노선 색상**(`subwayLineVisuals.ts`)은 널리 쓰이는 대표색 값이며 공식 가이드와 대조하지 않았습니다. ODsay `subwayCode`는 1~9호선만 번호=호선으로 가정하고, 나머지는 노선 이름으로만 매칭합니다.
6. **공공데이터 CSV 컬럼명**은 기관·연도마다 달라, 변환 스크립트는 자체 표준 컬럼명을 쓰고 `COLUMN_ALIASES`로 맞추도록 했습니다. `scripts/sample-input/*.csv`의 안내 문구도 시연용입니다.
7. **역 관측(STATION_OBSERVED)의 출처**(GPS, 비콘, 사용자 확인 등)는 아직 연결되지 않았고, 지금은 개발자 패널로만 들어옵니다. 지하 구간에서는 GPS가 잘 안 잡히므로 실제 관측 방법은 별도 설계가 필요합니다.
8. **SOS 문자**는 `sms:` 링크로 문자 앱을 여는 방식입니다(자동 발송 아님). iOS/안드로이드의 `body` 구분자 차이는 userAgent로 처리했지만 기기별 확인이 필요합니다.
9. **앱이 직접 계산하는 지하철 길의 숫자들**(`SUBWAY_TUNING`)은 자료에 없어 정한 값입니다: 기다리는 시간 3분, 환승 걸음을 자료의 1.5배로 계산, 어르신 걸음 0.8m/s로 길 고르기, 직선거리의 1.3배를 걷는 거리로 봄, 역 후보 반경 800m. 실제 소요 시간·마음에 드는 길인지는 휴대폰과 실제 길로 비교해 조정해야 하며, 아직 ODsay 결과와 나란히 비교하지 않았습니다. 6호선 응암 순환이 한 방향이라는 것과 2호선·5호선 지선에서 갈아탄다는 것은 노선도를 근거로 한 판단이며 자료에 직접 적혀 있지는 않습니다.
