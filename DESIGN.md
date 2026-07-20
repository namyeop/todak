# Design System — 토닥 · 잔상(Afterimage)

## Product Context
- **What this is:** 수면 전 감정 위로 음성 대화 서비스. "밤마다 같은 자리에서 나를 기다리는, 얼굴 없는 온기와의 짧은 대화."
- **Who it's for:** 20~30대 혼자 사는 직장인/프리랜서. 밤에 감정이 몰려오는 사람.
- **Space/industry:** 수면/위로. 인접 경쟁: 캐릭터챗(제타), Calm, ASMR, ChatGPT 음성 모드.
- **Project type:** PWA 웹앱 (모바일 퍼스트)

## Core Concept — 잔상
- **정체성 비주얼:** 오브가 아니라 **결(veil)** — 숨결이 서린 유리 같은 세로 발광체. 블러된 그라데이션만으로 존재하는 얼굴 없는 캐릭터.
- **핵심 차별점:** "내 말이 형태로 남는다" — 내 발화가 **입자**가 되어 떠오르고, 대화가 끝나면 **침전선**으로 가라앉아 '오늘의 한 줄'로 응축된다. 종료 의식과 보관 경험이 하나의 시각 언어.
- **턴테이킹 구조:** 화면 하단 = 나(입자·은빛), 중앙 상단 = 토닥(결).
- **위험 관리 원칙:**
  - 입자는 화면당 최대 6개, 장식이 아니라 '내 발화'에만 반응
  - 결은 화면의 1/3 이하 — 주인공은 사용자의 밤
  - 카피는 시적 명상체가 아닌 구어체 유지
  - 입자·블러는 CSS 전용, 셰이더 없음 (저사양 대응)

## Typography
- **토닥의 발화 / Display:** Gowun Dodum (고운돋움) — 붓 결이 남은 산세리프. 토닥이 말한 문장에만 사용해 인격을 고정. 20~21px / 1.65.
- **본문·설명:** Pretendard 14~15px / 1.6~1.7.
- **상태·시각 표시:** Pretendard 11~13px / letter-spacing 0.04~0.06em, tabular-nums.
- **Loading:**
  - Gowun Dodum: `https://fonts.googleapis.com/css2?family=Gowun+Dodum&display=swap`
  - Pretendard: `https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css`

## Color
- **Approach:** 플럼(웜)과 실버(쿨)의 중간 — 남색 수면 앱·네온 보라 모두 회피. 최대 휘도 면적 < 2%.
- **bg/0:** #100E15 (밤의 바닥 — 깊은 순간·연결 중)
- **bg/1:** #131118 (기본 배경)
- **card:** #17141F (카드) / **surface:** #1C1926 (인풋·영역)
- **line:** #262233 / **line-strong:** #3A3450
- **veil/100:** #ECE9F4 (결의 코어) / **veil/400:** #B9B0D6 (토닥의 몸)
- **text:** hi #DCD8E6 · mid #A49DBB · low #6F6A85
- **action/quiet:** #8D84AD — 종료도 조용한 색
- **CTA 필:** rgba(185,176,214,.1) 배경 + rgba(185,176,214,.38) 테두리, 텍스트 #D6CFEA
- **그림자 금지** — 깊이는 블러와 빛으로만.

## Motion · 광원
- 결 호흡(대기) — `veil-breathe` 7s ease-in-out 무한 (연결 중 3.4s, 생각 9s, 종료 직전 10s로 주기 변조)
- 입자 상승(경청) — `spark-rise` 4~6s, 내 음량(RMS)에 반응해 생성. 하단 은빛도 RMS로 차오름
- 결 또렷해짐(발화) — `veil-speak` blur 16→10px, 1.6s + 토닥 목소리 음량으로 미세 스케일
- 안쪽 소용돌이(생각) — `swirl-spin` 12s 저속 회전
- 침전(종료) — 입자 하강 1.2s → 침전선 → 응축 700ms('오늘의 한 줄')
- 오류 — `veil-flicker` 2.6s, 결이 옅게 흔들릴 뿐 경고색·아이콘 없음
- 화면 전환 — 700ms cubic-bezier(.4,0,.2,1)
- `prefers-reduced-motion`: 애니메이션 전체 중단

## Layout
- 단일 칼럼, max-width 720px, 화면 요소 3~4개 이하.
- 결: 중앙 상단(top 15~17%), 105×240px 내외, border-radius 68px.
- CTA: 하단 고정 필 버튼(높이 58px, radius 999px), 터치 타겟 44px 이상.
- 컨트롤(세션): 하단 원형 버튼 3개(56px) — 쉬어가기 / 음소거 / 마무리.

## Screens (디자인 소스: claude.ai/design 프로젝트 "토닥 리디자인.dc.html" 섹션 2a)
- H1 첫 진입 · H2 온보딩(호칭+목소리 결 3종: 안개/비단/숨) · H3 마이크 사전 안내 · H4 연결 중("결이 맺히는 중") · H5 듣는 중(입자+은빛) · H6 생각 중(소용돌이) · H7 말하는 중(결 또렷+맥동) · H8 일시정지 · H9 종료 직전(침전) · H10 대화 종료(오늘의 한 줄) · H11 재방문(어제의 침전선+기억 한 문장) · H12 오류·재연결

## Decisions Log
| Date | Decision | Rationale |
|------|----------|-----------|
| 2026-03-21 | Initial design system (앰버/오브) | /design-consultation 기반. 세리프+앰버+단일 오브. |
| 2026-07-20 | Audio-reactive orb | 오브가 실제 음량에 반응 — 보이스 퍼스트 정체성. 사용자 승인. |
| 2026-07-20 | Orb 가시성 — 램프 코어 발광 | 플랫 채움 → 라디얼 발광. 사용자 승인. |
| 2026-07-20 | **전면 리디자인 — 잔상(Afterimage) 시스템 채택** | 사용자가 claude.ai/design에서 확정한 "토닥 리디자인.dc.html" 섹션 2a(잔상 심화) 구현 지시. 오브→결(veil), 앰버→플럼-실버, Noto Serif KR→고운돋움. 이전 앰버/오브 시스템 전체 대체. |
| 2026-07-20 | H9 침전·H10 '오늘의 한 줄'·H11 기억 문장은 백엔드 이후 | 요약 파이프라인(P0 수리)과 메모리 데이터가 전제 — 가짜 데이터로 채우지 않고 해당 요소만 보류. |
