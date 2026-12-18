반딱(ringsplayer) 한국어 통합 패치 1.5단계 (1단계 + 1.5단계 번역·UI 다듬기)
기준 커밋: 18dbf15e32d845df1088815ab0145bb71fde9678
적용: 저장소 루트에 이 zip을 풀어 덮어쓰세요. 1단계 패치 없이 이 파일 하나만 원본에 덮어쓰면 1.5단계가 됩니다.

■ 1.5단계에서 고친 것
1) 캠페인·시나리오 한글 이름
   - src/ui/i18n/ko/names.json 추가: 캠페인 18개 + 시나리오 133개(+ "(Campaign)"가 붙은 5개 변형) = 154개 이름.
     예) Fellowship of the Ring → 반지 원정대, The Two Towers → 두 개의 탑, The Return of the King → 왕의 귀환,
         Mirkwood Paths → 어둠숲의 길, Angmar Awakened → 앙그마르의 각성, Dream-chaser → 드림체이서,
         Ered Mithrin → 에레드 미스린, The Dark of Mirkwood → 어둠숲의 어둠
   - 'X of Y'를 'Y 중 X'로 바꾸던 범용 규칙('{0} of {1}')은 이제 숫자끼리("3 of 10")에만 적용됩니다.
2) 미번역·직역투 교정
   - "5 scenarios" / "1 scenario" → "5개 시나리오" / "1개 시나리오" ("8 campaigns" → "8개 캠페인", "3 cards" → "카드 3장" 포함)
   - 카드 그림 안내 시트: Wi-Fi 문구·크기("약 61 MB, Wi-Fi 환경 권장")까지 한 문장으로 자연스럽게 번역
   - "새 플레이 기록"(New playthrough) → "새 플레이 시작"
   - "설정, 저장소에서 시작할 수 있습니다." → "설정 > 저장 공간에서 언제든 시작할 수 있습니다." (앱의 Storage 명칭에 맞춤)
   - 규칙서 제목·고유명사 등 남아 있던 영어 조각 정리(앵그마르의 각성/드림체이서 캠페인 규칙서, 각 시나리오 규칙 등)
3) 기계적 조사 제거
   - ko/ui.json·ko/rules.json에서 '을(를)', '이(가)', '은(는)', '(으)로', '과(와)' 같은 병기 조사를 모두 제거.
   - src/ui/i18n/index.ts가 채워진 값(이름·숫자·카드명)의 받침을 보고 을/를·이/가·은/는·으로/로·과/와를 자동으로 고릅니다.
   - 용어집에 맞춰 Boon의 '은혜' → '축복', Fellowship → '원정대', Baggins → '배긴스' 등 일관성 정리.
4) 개인 포크의 업데이트 배너 끄기
   - src/ui/update/fork.ts의 RELEASE_UPDATES_DISABLED = true로 upstream(j-jmnz/middle-earth-player) GitHub 릴리스 확인을 끔.
   - 앱 시작 시 자동 확인(_layout.tsx), 상단 업데이트 배너(offer.ts/shown-offer.ts), 설정의 '업데이트 확인' 줄을 숨김.
   - 설정 > 업데이트에는 버전과 "개인 한국어 빌드에서는 자동 업데이트 확인을 꺼 두었습니다."만 표시.

■ 포함
- 1단계 파일 전체(한국어 표시 레이어, Pretendard 실제 TTF, 언어 설정, check:i18n, iOS IPA 워크플로 등)
- 1.5단계 수정 파일과 새 파일(src/ui/i18n/ko/names.json, src/ui/update/fork.ts)
- 변경 파일 전체 목록: CHANGED-FILES.txt

■ 검증
- node scripts/check-i18n.mjs → 3,641개 항목, 오류 0 (용어집 경고 60건은 규칙 본문 속 영어 카드/시나리오 이름 때문)
- src/ui/i18n/index.test.ts 13개 테스트 통과 (이름·조사·숫자 카운트·안내 시트 포함)
- 관련 업데이트 테스트(offer, updates-view, ribbon-place 등) 통과

주의: 개인용 번역입니다. 카드/퀘스트/조우 텍스트와 룰북은 아직 영어입니다.
