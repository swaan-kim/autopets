# 모루 오픈캠퍼스 — 디자인 예시

새 시작 경험의 결과 미리보기용으로 직접 디자인한 가상 학과 행사 페이지입니다. AutoPets의 실제 실행 결과나 스킬 성능 비교 자료가 아닙니다. 기존 실행 증거 `../companion-v1/verified-web-result.webp`는 변경하지 않았습니다.

- `index.html`, `style.css`: 로컬 반응형 페이지. 외부 요청·스크립트·개인정보 수집 없음.
- `campus-day.webp`: 제작 시 이미지 생성 도구로 만든 가상 행사 이미지. 실제 인물·행사·학교를 표현하지 않음.
- `desktop.webp`: HTML의 1440×900 Chromium 렌더.
- `mobile.webp`: 동일 HTML의 390×844 Chromium 렌더.
- `program.webp`: 같은 페이지를 1160px 창에서 열고 프로그램 구역의 일정표를 캡처한 이미지. 상세의 ‘프로그램’ 미리보기에서 사용합니다.
- 글꼴: 로컬 Pretendard Variable v1.3.9. 라이선스는 `../fonts/pretendard/LICENSE`.

제작일: 2026-10-17. 내장 이미지 생성 도구 1회 사용(허용된 최대 2회 이내). 생성 원본을 WebP로 인코딩하고, HTML 렌더를 미리보기로 저장했습니다. 원본 이미지 파일은 제작 환경에 보존됩니다.

## 이미지 생성 프롬프트

Use case: photorealistic-natural. Asset type: local website hero photograph for a fictional university department open-campus festival. Create a polished editorial photograph, wide landscape 3:2. A sunny spring campus garden with a long communal table holding ceramic objects, sketchbooks, little sculptural student projects and flowers; a few young adult students in casual cream/blue clothing chatting and looking at projects in the middle distance. Lush soft green trees and a handsome pale university building in the background, beautiful afternoon sunlight, candid joyful mood, clear spacious composition, cinematic but natural premium lifestyle photography, subtle film grain, refined muted spring palette with warm sunlight. Main focus on the delightful communal campus atmosphere and table, students not looking into the camera. Avoid text, any typography, banners, logos, watermarks, fake UI, fake letterforms, oversaturated colors, clutter. High quality attractive photograph suitable for the large hero of a clean white event webpage. This is a fictional design example, no real identifiable people.

## 확인

데스크톱·모바일의 이미지와 로컬 글꼴 로딩, 가로 넘침 없음, 방문 안내 앵커 이동을 확인했습니다. 브라우저 예시는 실제 신청이나 실행을 제공하지 않으며, 실제 AI 시험 턴을 사용하지 않았습니다.

앱의 ‘크게 보기’는 실제 HTML 렌더에서 저장한 캡처를 표시합니다. 네이티브 앱은 CSP의 `frame-src 'none'`을 유지하므로 HTML iframe을 삽입하지 않았습니다. 독립 HTML 파일은 로컬 브라우저에서 열어볼 수 있고, 이 예시를 보기 위해 보안 정책을 변경하지 않습니다.

## 여행 계획 예시의 사진

`gwangalli.webp`는 Gregory Foster의 광안리 일출 사진을 WebP로 변환한 파일입니다. 화면 너비에 맞게 사진의 보이는 영역이 달라집니다. 사진은 [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/)으로 배포됩니다. [Wikimedia Commons 원본과 저작자 정보](https://commons.wikimedia.org/wiki/File:Sunrise_at_Gwangalli_Beach.jpg)

## 세 스킬의 카드 예시

딸기라테 제품 사진(`strawberry-latte.webp`)은 2026-11-29 승인된 제작용 이미지 생성 1회로 만들었어요. 가상의 카페 여울 커피를 위해 크림색 배경에서 딸기 과육과 우유의 층이 보이는 잔을 촬영한 구도예요. 포스터 문구와 팀 중간보고 네 장은 HTML과 CSS로 제작했어요. 웹페이지 만들기의 예시는 가상의 서비스 Planit의 소개 페이지를 HTML과 CSS로 그린 것이에요(브라우저 틀과 휴대폰 틀). 이 폴더의 오픈캠퍼스 페이지 렌더(`desktop.webp`, `mobile.webp`)는 사용자 조사 화면에서 계속 써요. 세 예시 모두 앱 안에서 로컬로 표시돼요.

제품 사진과 짧은 소개는 [스타벅스 계절 메뉴](https://about.starbucks.com/press/2024/starbucks-spring-menu-blooms-with-new-lavender-drinks/), 작품 중심 배치는 [Framer Velia](https://www.framer.com/marketplace/templates/velia/), 보고 흐름은 [Pitch 프로젝트 현황 보고](https://pitch.com/templates/Project-Status-Report-6KheW85tTXpr5BM81h7UZMTP)를 참고했어요. 상세 화면은 [Agensi](https://www.agensi.io/skills/markov-multi-touch-attribution-budget-reallocation)와 [Canva의 템플릿 화면](https://mobbin.com/screens/940ac109-4b27-4db0-a244-00321c0fc050)처럼 결과를 크게 보여 줘요.
