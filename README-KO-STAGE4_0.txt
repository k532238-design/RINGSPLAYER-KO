반딱(ringsplayer) 한국어 통합 패치 4.0단계 (1단계 + 1.5단계 + 2.0단계 + 3.0단계 + 3.5단계 + 4.0단계)
기준 커밋: 18dbf15e32d845df1088815ab0145bb71fde9678
적용: 저장소 루트에 이 zip을 풀어 덮어쓰세요. 이전 패치 없이 이 파일 하나만 원본에 덮어쓰면 4.0단계까지 됩니다.
설치·빌드 방법은 압축 파일 루트의 "설치법.txt", "PC_실행법.txt", "desktop_설명서.txt",
붙여넣을 PowerShell 명령은 "PowerShell명령어.txt"를 보세요.

■ 4.0단계에서 새로 한 것 — 규칙(Rules) 탭 용어집 507개 한글화
1) 규칙 탭에 실제로 노출되는 용어집 항목 507개 전체를 한국어로 번역
   - 데이터: src/ui/i18n/ko/rules-glossary.json (신규)
     · entries 507개: 각 항목의 한국어 제목(title), 한국어 검색어(terms), 본문 문단(paragraphs)
     · documents 23개: 문서 라벨 (예: 규칙 참조서, 플레이 방법 배우기, 자주 묻는 질문(FAQ),
       드림체이서 캠페인 규칙서, 에레드 미스린 캠페인 규칙서, 모래 아래 규칙 …)
     · seeAlso 8개: 용어집에 없는 "See also" 링크 이름의 한국어 표기 (능력, 부록 I, 부록 II,
       장착 불가, 카드 능력, 영향 영역, 능력 해결의 타이밍, ~하기 위해)
   - 범위: data/rules/entries.json 895개 중 용어집 화면에 노출되는 507개
     (규칙 참조서 rr, 플레이 방법 배우기, FAQ, 쉬움 모드, 반지 원정대·어둠숲의 어둠·드림체이서·
     에레드 미스린·앙그마르의 각성·두 개의 탑·왕의 귀환 캠페인 책자, 로스고벨로의 여정·에민 뮤일의 언덕·
     죽은 자의 늪·어둠숲으로 돌아가기·카자드둠·레드혼 관문·리벤델로 가는 길·물속의 감시자·기나긴 어둠·
     돌의 기초·그림자와 불꽃·모래 아래 규칙). 덱 목록·시나리오 준비·단계 문단은 원래처럼 제외.
   - 3.0단계까지 합의한 용어를 그대로 따랐습니다 (예: 소진, 준비, 교전, 진행도, 위협, 의지력, 체력,
     행동 기회, 스테이징, 조우 덱, 버린 더미, 준비 구역, 승점 전시, 반지 운반자, 원정대 영역,
     쇄도, 파멸, 경비, 강인함, 궁술, 매복, 위험, 파괴 불가, 은밀, 용맹, 전리품, 발견, 추적 …).
   - 카드·시나리오·캠페인 이름은 기존 카드 번역(card_names_en_ko.json)의 한국어 이름과 맞췄습니다.
   - 아이콘 토큰([attack] [defense] [threat] [willpower] [unique] 등)은 원문과 종류·개수를 그대로 유지.
   - PDF 추출 찌꺼기(ÍÌÊÏ 같은 깨진 문자, Illus. 줄, © FFG 줄, 단독 페이지 번호)는 번역문에서 뺐습니다.
     항해 방향 기호(드림체이서)는 문맥에 맞게 "항로 유지 / 항로 이탈 / 최악의 방향", 성공 기호는 "성공 표시"로 풀어 썼습니다.

2) 규칙 탭 화면이 한국어 설정을 따릅니다 — src/screens/rules/glossary.ts, view.tsx, detail.tsx
   - glossary.ts:
     · ruleTitle(): 한국어 설정이면 한국어 제목, 아니면 영문 제목
     · glossarySource(): "규칙 참조서 · 3페이지"처럼 한국어 문서 라벨 + 페이지, 영문 설정이면 기존 영문 source
     · ruleParagraphs(): 한국어 설정이면 한국어 본문 문단, 아니면 기존 영문 본문(See also 줄 제외)
     · glossaryIn(): 한국어 설정이면 한국어 제목 가나다순 정렬, 영문 설정이면 기존 영문 정렬
     · seeAlsoIn(): "함께 보기" 칩 이름을 연결된 항목의 한국어 제목(없으면 seeAlso 표)으로
     · searchGlossary(): 한글 검색어와 영문 검색어를 항상 함께 검색합니다.
       (한국어 제목·검색어·본문, 영문 제목·terms·본문 모두 대상. 한글은 두 글자부터 본문 검색,
        영문은 기존처럼 세 글자부터. 제목으로 시작하는 항목 → 제목/검색어 포함 → 본문 포함 순.)
     · 기존 영문 함수(glossary, glossaryEntry, paragraphs, seeAlso, ruleTip, bookPage 등)의 동작과
       영문 테스트 기대값은 그대로 유지했습니다.
   - view.tsx: useLanguage()로 목록을 한국어/영문으로 전환, 목록 행 제목·출처 라벨·화면 읽기 안내 제목 한국어화.
   - detail.tsx: 제목·본문·출처 라벨·See also 칩 이름을 현재 언어로 표시. (기존 UI 문구는 기존 번역 사용)

3) 검증 추가
   - scripts/check-i18n.mjs: rules-glossary.json 검사 추가
     · 용어집 507개 id 전체 존재, 제목·검색어·본문에 한글 포함, 빈 문단 없음,
       아이콘 토큰([attack] 등) 개수 일치, 문서 라벨 23개 한글, seeAlso 라벨 한글.
     · 결과: rules-glossary: 507 entries, 23 documents, 0 errors
   - src/screens/rules/glossary.test.ts: 4.0단계 테스트 6개 추가
     (507개 전체 커버, 한국어/영문 제목·본문·출처, 가나다 정렬, seeAlso 한국어 이름,
      한국어 제목·검색어·본문 검색과 영문 검색 유지)
   - src/ui/i18n/index.test.ts: 4.0단계 테스트 2개 추가
     (한국어 용어집의 모든 제목·검색어·본문·라벨이 translateText()/t()를 거쳐도 원문 그대로인지 확인)

■ 검증 결과
   - node scripts/check-i18n.mjs
     → i18n 7,869항목 errors 0, cards 4,813/4,813 errors 0, play 4,228항목 errors 0,
       rules-glossary 507항목 23문서 errors 0.
   - vitest: src/screens/rules/glossary.test.ts (21테스트), src/ui/i18n/index.test.ts (25테스트) → 2파일 46테스트 통과.
   - data/ 원본 JSON·MD 수정 없음. public/fonts/Pretendard-*.ttf, assets/fonts/Pretendard-*.ttf
     실제 TTF 바이너리 포함 확인.
   - 실기기(iPhone)·PC 데스크톱 실행 화면 확인은 이번 작업에서 하지 않았습니다.
     (화면 확인 없이 코드·데이터·자동 테스트·검사기 결과로만 확인)

■ 이 zip에 든 것
   - 1.0~3.5단계 전체 누적분 + 4.0단계 변경분(원본 스냅샷 대비 추가·변경된 모든 파일).
   - 루트 안내 파일: 설치법.txt, PowerShell명령어.txt, PC_실행법.txt(웹·PC 데스크톱 실행),
     desktop_설명서.txt(PC 데스크톱 앱 빌드 초보자용), README-KO-STAGE4_0.txt, CHANGED-FILES.txt.
