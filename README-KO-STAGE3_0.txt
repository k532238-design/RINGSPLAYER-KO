반딱(ringsplayer) 한국어 통합 패치 3.0단계 (1단계 + 1.5단계 + 2.0단계 + 3.0단계)
기준 커밋: 18dbf15e32d845df1088815ab0145bb71fde9678
적용: 저장소 루트에 이 zip을 풀어 덮어쓰세요. 1·2단계 패치 없이 이 파일 하나만 원본에 덮어쓰면 3.0단계까지 됩니다.
설치 방법은 압축 파일 루트의 "설치법.txt", 붙여넣을 PowerShell 명령은 "PowerShell명령어.txt"를 보세요.

■ 3.0단계에서 새로 한 것
1) 나머지 카드 3,574장 전량 한국어화 (전체 4,813장 = 플레이어 1,239장 + 나머지 3,574장)
   - 대상: 퀘스트 486장과 조우/장소/적/배신/목표/악몽/캠페인/선박/지역/동굴 등 기타 카드 3,088장.
   - 번역 항목: 이름(name), 뒷면 이름(backName), 특성(traits), 본문(text), 그림자 텍스트(shadowText),
     뒷면 텍스트(backText).
   - 저장 위치: src/ui/i18n/ko/cards/other-cards.json (카드 코드 → 한국어 데이터)
     src/ui/i18n/ko/cards/other-cards-reverse.json (영문→한글 대응표 8,626항목)
   - 특성 표 확장: src/ui/i18n/ko/cards/traits.json (기존 82종 → 278종)
   - 원본 data/cards/*.json, data/scenarios/*.json, data/campaigns/*.json 은 한 글자도 수정하지 않았습니다.
     엔진(src/rules 등)은 계속 영어 원문으로 동작합니다.
   - 아이콘 토큰([willpower], [attack], …)과 <b>/<i>/<br> 태그는 원문과 개수·종류 100% 일치(검사기로 확인).
   - 기존 사전(용어집·names·rules·ui·플레이어 카드 역방향표)과 겹치는 영문 이름·문장 150건은
     기존(1~2단계) 한국어 표기를 기준으로 맞췄습니다(중복 충돌 0건).

2) 카드 표시 레이어 연결
   - src/ui/i18n/cards.ts: other-cards.json / other-cards-reverse.json 을 기존 플레이어 카드 데이터에 합쳐
     전체 4,813장의 이름·특성·본문·뒷면·그림자 텍스트가 한국어로 표시됩니다.
   - src/ui/i18n/index.ts: 합쳐진 역방향표(CARD_REVERSE)가 기존 사전에 들어가 모든 <Text> 에서
     조우·퀘스트 카드 이름과 본문이 한국어로 표시됩니다.

3) 플레이 문장 일부 한글화 (부분 적용)
   - src/ui/i18n/ko/play.json 신규: src/play 동적 문장 중 공통 템플릿 67개를 추가했습니다
     (예: "Key moments", "Next: {0}", "Damage on {0}:", "Tap again: {0} destroyed").
   - src/ui/i18n/index.ts: play.json 을 DICT 에 합침.
   - 1~2단계 ui.json 에 이미 있던 플레이 문장 700여 개와 합쳐집니다.
   - 한계: src/play 전체에서 추출된 미번역 영문 문장 리터럴은 8,157개(약 45만 자)이며,
     이 중 67개(약 0.8%)만 이번에 수동 번역했습니다. 나머지는 화면에서 영어로 표시됩니다.
     words/ 모듈은 문장을 조각내어 코드로 조합하므로 템플릿 하나로 덮이는 범위도 제한적입니다.

4) 검사기 확장
   - scripts/check-i18n.mjs: other-cards.json 3,574장(전체 4,813장) 아이콘·태그·특성·뒷면 이름 검사와
     play.json 키/플레이스홀더 검사 추가. 결과: 오류 0건.
   - src/ui/i18n/index.test.ts: 3.0 카드·플레이 템플릿 테스트 3개 추가.

■ 아직 안 된 것
   - src/play 동적 문장의 대부분(8,090여 개)은 아직 영어로 표시됩니다.
   - 실기기(iPhone) 빌드·화면 확인은 이번 작업에서 하지 않았습니다.
