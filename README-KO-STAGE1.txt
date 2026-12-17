반딱(ringsplayer) 1단계 한국어 MVP 패치
기준 커밋: 18dbf15e32d845df1088815ab0145bb71fde9678
적용: 저장소 루트에 이 zip을 풀어 덮어쓰세요. 새 폴더를 만들지 마세요.
포함: i18n 표시 레이어(src/ui/i18n), Pretendard 폰트, 설정 언어 토글, 덱빌더 검색 구조, check:i18n, iOS IPA 워크플로(.github/workflows/ios-ko-ipa.yml)
주의: 개인용 번역입니다. 카드/퀘스트/조우 텍스트와 룰북은 아직 영어입니다. IPA 워크플로는 실제 Actions 실행 미검증이며 사운드/음악이 제외된 무음 IPA입니다.
검증: pnpm check:i18n / typecheck / lint 통과, 관련 테스트 통과. 웹 실화면·iPhone 실기기 확인은 보고서 참조.
