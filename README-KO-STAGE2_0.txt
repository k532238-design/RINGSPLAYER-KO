반딱(ringsplayer) 한국어 통합 패치 2.0단계 (1단계 + 1.5단계 + 2.0단계)
기준 커밋: 18dbf15e32d845df1088815ab0145bb71fde9678
적용: 저장소 루트에 이 zip을 풀어 덮어쓰세요. 1단계 패치 없이 이 파일 하나만 원본에 덮어쓰면 2.0단계까지 됩니다.
설치 방법은 압축 파일 루트의 "설치법.txt", 붙여넣을 PowerShell 명령은 "PowerShell명령어.txt"를 보세요.

■ 2.0단계에서 새로 한 것
1) 플레이어 카드 1,239장 전량 한국어화
   - 대상: data/cards/*.json 의 플레이어 카드 계열(backType: player 인 카드 + treasure / contract /
     player-side-quest / player-objective) = 1,239장.
   - 번역 항목: 이름(name), 특성(traits), 본문(text), 뒷면 텍스트(back.text), 그림자 텍스트(shadowText).
   - 저장 위치: src/ui/i18n/ko/cards/player-cards.json (카드 코드 → 한국어 name / traits / text / shadowText / backText)
   - 원본 data/cards/*.json 은 한 글자도 수정하지 않았습니다. 엔진(src/rules 등)은 계속 영어 원문으로 동작합니다.
   - 화면 표시용 영문→한글 대응표(이름·특성 줄·본문·뒷면·그림자·계약 A/B면):
     src/ui/i18n/ko/cards/player-cards-reverse.json
   - 특성 82종 영문→한글 표: src/ui/i18n/ko/cards/traits.json
   - 용어: Quest 퀘스트, 리더십·전술·정신·지식, 원정대, 배긴스, Exhaust/Ready 소진/준비,
     Shadow 그림자, Surge 쇄도, Boon/Burden 축복/부담, 고유명사는 한국어 정식 명칭(아라곤, 간달프,
     레골라스, 김리, 에오윈, 데네소르, 글로르핀델, 엘론드 등).
   - HTML 태그(<b>, <i>, <br>)와 아이콘 토큰([willpower], [attack], [defense], [hit-points], [threat],
     [leadership], [tactics], [spirit], [lore], [fellowship], [baggins], [pp])은 원문과 개수·종류 100% 일치.

2) 카드 표시 레이어 연결 (한국어 모드일 때만 한국어, 번역 없는 카드는 영어 폴백)
   - src/ui/i18n/cards.ts: 카드 코드별 한국어 조회(koCard), 이름/특성 줄/카드 뒷면·계약 A·B면 텍스트,
     영문→한글 역방향 조회(cardReverseLookup) 제공.
   - src/ui/i18n/index.ts: 카드 역방향 대응표를 기존 사전(glossary/names/rules/ui)에 합쳐
     모든 <Text>가 카드 이름·특성 줄·본문을 자동으로 한국어로 표시. translateCardText 추가.
   - src/play/cards/card-text-view.tsx: 카드 본문을 스타일 문단으로 자르기 전에 한국어 본문으로 치환
     (카드 도감/상세, 플레이 테이블·미리보기, 핸드/선택창 카드 상세 모달이 모두 이 컴포넌트를 씀).
   - src/screens/pool/card-detail.tsx: 카드 상세의 특성 줄을 한국어 특성으로 표시.
   - src/screens/pool/card-side.tsx, list-preview.tsx: 카드 도감/미리보기의 A면·B면 텍스트를 카드 데이터의
     한국어 면 텍스트로 표시(계약·플레이어 목표물의 A/B면, 뒤집는 카드의 뒷면 포함).
   - src/screens/table/card-lookups.ts: 테이블에서 카드 이름을 읽는 곳에서 한국어 카드 이름 사용.
   - src/screens/pool/filter-sheet.tsx, src/screens/deck/filter-sheet.tsx: 필터의 특성 칩을 한국어 특성명으로
     표시하고, 특성 필터가 화면에 보이는 라벨이 아니라 영문 특성 키를 저장하도록 수정(한국어 라벨에서도 필터 동작).
   - 덱 빌더/카드 도감/캠페인/플레이 화면의 카드 이름·본문은 위 경로를 타므로 한국어 모드에서 한국어로 보이고,
     조우/퀘스트 등 플레이어 카드가 아닌 번역 없는 카드는 영어 원문이 그대로 표시됩니다.

3) 한/영 카드 검색
   - src/screens/pool/card-search.ts: 검색 인덱스에 한국어 이름, 한국어 특성, 한국어 본문/뒷면/그림자 텍스트,
     한국어 유형·영역을 추가. "아라곤"·"간달프" 같은 한국어 이름과 "Aragorn"·"Gandalf" 같은 영어 이름 모두 검색 가능.
     (덱 빌더와 카드 도감이 같은 검색을 쓰며, 히어로 선택 화면도 같은 인덱스를 씀)
   - 코드·영문 키 기반 기능(RingsDB 덱 가져오기/내보내기 등)은 그대로 영문/코드로 동작.

4) 검증과 테스트
   - scripts/check-i18n.mjs 확장: 플레이어 카드 1,239장에 대해 누락 0, 빈 번역 0,
     아이콘 토큰 개수·종류 불일치 0, <b>/<i> 태그 개수 불일치 0·짝 불일치 0 을 검사.
   - src/ui/i18n/index.test.ts: 카드 이름·특성 줄·본문 번역, 영어 폴백, 한국어 이름 매칭 테스트 추가.
   - src/screens/pool/card-search.test.ts: 한국어 이름/영어 이름/한국어 특성·본문 검색 테스트 추가.

■ 포함
- 1단계 파일 전체(한국어 표시 레이어, Pretendard 실제 TTF, 언어 설정, check:i18n, iOS IPA 워크플로 등)
- 1.5단계 파일(캠페인·시나리오 한글 이름, 조사 자동 선택, 업데이트 배너 끄기 등)
- 2.0단계 파일(위 카드 데이터·표시 레이어·검색·검사 스크립트)
- 압축 루트의 안내 파일: 설치법.txt, PowerShell명령어.txt, README-KO-STAGE2_0.txt, CHANGED-FILES.txt
- 변경 파일 전체 목록: CHANGED-FILES.txt

■ 검증 결과
- node scripts/check-i18n.mjs → 사전 3,641개 항목 오류 0, 플레이어 카드 1,239/1,239장 카드 오류 0
  (용어집 경고 60건은 1단계부터 있던 것으로 규칙 본문 속 영어 카드/시나리오 이름 때문이며 오류가 아님)
- vitest: src/ui/i18n/index.test.ts 16개, src/screens/pool/card-search.test.ts 13개,
  src/screens/pool(전체) 97개 테스트 통과
- 카드 1,239장 아이콘 토큰/태그 검사: 불일치 0

주의: 개인용 번역입니다. 조우/퀘스트 카드와 룰북 본문은 아직 영어입니다.
