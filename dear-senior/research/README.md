# 디어 시니어 데일리 리서치
공개 페이지: https://hockeyto-collab.github.io/dear-senior/#research
날짜별: https://hockeyto-collab.github.io/dear-senior/?date=YYYYMMDD#research

- 날짜별 UTF-8 `YYYYMMDD.json`, 최신순 `issues.json`. 기존 본문, 작성 도구, 개인 책장, 원고 접수 및 편집실과 완전히 별개.
- 매일 검증된 공개 사례 최대 10건, 첫 3건이 TOP3. 해외 원문은 한국어로 요약하고, 날짜·발표/운영/계획 상태·출처 및 연구 관점을 구분한다. 10건이 안 되면 coverage로 설명하며 만들지 않는다. 이미 소개된 자료는 중복 없이 고르고 출처/날짜를 명확히 기재.
- JSON 필드: date (YYYY-MM-DD), question, lead, items [{regions[], category ("글로벌"|"비즈니스"|"라이프스타일"), status, title, brief, fact, action, dateLabel, source, url, support?}], decision, coverage?.
- 저장소 루트에서 `python3 dear-senior/research/publish.py dear-senior/research/YYYYMMDD.json`로 검증 및 날짜 목록 갱신. 최신 main 기반으로 날짜 JSON 및 manifest만 한 커밋에 반영. 기존 날짜 파일 보존, 다른 프로젝트에 영향 금지.
- 공개 URL에서 최신호와 날짜 고정 링크, TOP3·원문 링크·처음 5개 날짜 및 나머지 날짜 목록 확인.
- 원고/필자/개인정보/사적 대화 또는 동의 없는 사진·녹음·원작 복제는 절대 포함하지 않는다. 외부 사례의 출처와 요약 및 공개 연구 관점만 발행한다.
