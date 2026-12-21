반딱(ringsplayer) 한국어판 — 누락 문구 보완 패치 (5.0단계)
================================================================

PC에서 실제로 실행해 보며 확인된 '번역이 되다 만' 화면들을 고친 보완 패치입니다.
적용 전 4.0 통합본이 들어 있는 PC 작업 폴더에 이 ZIP을 그대로 덮어씌우면 됩니다.

■ 이번 패치에서 바뀐 것

1. 동적 문장 매칭 보완 (src/ui/i18n/index.ts)
   - "Stage 1 of 3" 같은 문장이 조각 패턴("Stage {0}{1}")에 걸려 "1 of 3단계"로 나오던 문제:
     "Stage {0} of {1}"을 비롯한 문장 단위 번역을 추가하고, 조각 패턴이 긴 문장을 삼키지
     못하도록 가드를 강화했습니다.
   - "8 quest points to complete it"이 "{0} to {1}" 조각 치환으로
     "8 퀘스트 포인트에서 complete it로"가 되던 문제: "{0} quest point(s) to complete it"
     문장 번역을 추가했습니다.
   - 퀘스트 진행 화면 버튼 Begin / Continue / Progress 번역 추가.
   - 기계적으로 앞글자를 대문자로 바꾼 문장("Stage ...", "Passed ...")이 소문자 사전 항목을
     찾도록 안전한 폴백 추가.

2. 누락 문구 대량 보완 (src/ui/i18n/ko/play.json, ui.json)
   - 화면·플레이 중 표시되는 누락 영문 문구와 템플릿 약 998개 항목을 한국어로 추가
     (play.json 4,228 → 4,856항목, ui.json 2,507 → 2,877항목).
   - 단계/진행/선택/버튼/페이즈 이름, 키워드 규칙 문단, 프리빌트 덱 이름·그룹명·상품명,
     스타터 덱 이름, 온라인/계정/업적 화면 문구 등을 포함합니다.
   - 원본 게임 데이터(data/cards/*.json, data/rules/entries.json 등)는 손대지 않았습니다.

3. 카드 상세 'In N decks' 및 덱 이름 (src/screens/pool/card-detail.tsx)
   - "In 3 decks · Leadership Deck, Stealth and Steadfastness, Wisdom and Wizardry"를
     "덱 3개에 포함 · 리더십 덱, 은밀함과 굳건함, 지혜와 마법"처럼 표시합니다.
   - 프리빌트 덱 35종 이름, 7개 그룹명, 상품명, 스타터 덱 2종 이름을 한국어로 연결했습니다.

4. 키워드 (i) 팝업 본문 한국어화 (src/screens/rules/glossary.ts)
   - "파수꾼 (i)" 팝업이 규칙 참조서 / 규칙서의 한국어 본문(rules-glossary.json 507개 항목)을
     그대로 보여 주도록 연결했습니다. 지금까지는 제목·출처만 번역되고 본문은 영문 원문을
     읽어 왔습니다.
   - 규칙서 목록 밖의 키워드 규칙(Heirs of Númenor, Against the Shadow, Children of Eorl,
     The Drúadan Forest, The Steward's Fear, Encounter at Amon Dîn 등)과 자체 정의 키워드
     (Burn/Pillage/Massive/Spectral)의 본문·출처도 한국어로 표시됩니다.

5. 카드 본문 인라인 아이콘 세로 정렬 (src/ui/game-icon.tsx, src/play/cards/card-text-view.tsx,
   src/screens/feats/printed-lists.tsx)
   - 데스크톱(웹)에서 카드 본문 안의 [의지력]·[정신] 등 아이콘이 글자 줄보다 아래로 처지던 문제를
     고쳤습니다. 웹에서 인라인 아이콘에 vertical-align: middle을 적용합니다.
     (네이티브/iOS 동작은 그대로)

■ ZIP에 들어 있는 파일 (변경 파일만, 폴더 구조 유지)

  src/ui/i18n/index.ts
  src/ui/i18n/index.test.ts
  src/ui/i18n/ko/play.json
  src/ui/i18n/ko/ui.json
  src/screens/rules/glossary.ts
  src/screens/rules/glossary.test.ts
  src/screens/pool/card-detail.tsx
  src/ui/game-icon.tsx
  src/play/cards/card-text-view.tsx
  src/screens/feats/printed-lists.tsx
  README-KO-STAGE5_0.txt

■ 적용 방법 (Windows PC)

  1. 4.0 통합본을 적용해 둔 작업 폴더(예: middle-earth-player-ko15)를 엽니다.
  2. 이 ZIP을 그 폴더 루트에 압축 해제(모두 덮어쓰기)합니다. ZIP 안에 src\... 구조가 그대로
     들어 있으므로 파일이 해당 위치에 덮어씌워집니다.
  3. 새 창으로 실행하거나 다시 빌드합니다.
       - 개발 실행: pnpm desktop dev  (또는 pnpm web)
       - 설치 파일 빌드: pnpm desktop build 후 pnpm desktop pack
  4. 앱을 이미 켜 두었다면 완전히 껐다가 다시 실행하세요. (Metro 개발 서버는 자동 반영)

■ 검증 결과

  - pnpm check:i18n (node scripts/check-i18n.mjs): 오류 0건
      i18n 8,867항목 · 카드 4,813/4,813장 · play 4,856항목 · rules-glossary 507항목/23문서
  - vitest: src/ui/i18n/index.test.ts (29개), src/screens/rules/glossary.test.ts (22개) 전부 통과
      (이번 패치의 회귀 테스트 4개 + 키워드 팝업 한국어 테스트 포함)
  - 변경 TS/TSX 파일 6개 구문 변환 검사 오류 0
  - ※ 실제 PC 화면 렌더링(아이콘 정렬 등)은 이 작업 환경에 웹 빌드가 없어 이미지로 확인하지
    못했습니다. RNW(react-native-web)의 인라인 View 스타일 처리로 경로를 확인했습니다.

■ 참고

  - public/fonts/Pretendard-*.ttf, assets/fonts/*, data/ 아래 원본 데이터는 수정하지 않았습니다.
  - 일부 시나리오 전용의 복잡한 조합 문장(조건별로 문장이 조립되는 확장팩 진행 멘트 일부)은
    이번에도 영문 원문으로 남아 있을 수 있습니다. 이 경우 조각 패턴이 문장을 망가뜨리지 않고
    원문 그대로 표시되도록 매칭 가드를 강화했습니다.
