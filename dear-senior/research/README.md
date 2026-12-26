# 디어 시니어 오늘의 스토리 10
공개 페이지: https://hockeyto-collab.github.io/dear-senior/#research
날짜별: https://hockeyto-collab.github.io/dear-senior/?date=YYYYMMDD#research

- 날짜별 UTF-8 `YYYYMMDD.json`, 최신순 `issues.json`. 경로와 기존 구조를 유지하며 개인 원고 작성, 책장, 원고 접수 및 편집실과 완전히 별개로 게시한다.
- 국내외 실제 사람들의 공유할 만한 감동·지혜·삶의 이야기를 10편 골라 한국어로 요약한다. 정책·서비스 소개, 산업 브리핑, 사업 아이디어, 연구자 실천 제안이 아니라 당사자의 실제 삶을 중심으로 한다. 첫 3편은 TOP3. 반드시 실제 공개기사·인터뷰·당사자 기고 등의 원문과 날짜를 확인하고 결과나 말을 꾸며내지 않는다. 10편을 충족하지 못하면 coverage로 설명.
- JSON 필드: date (YYYY-MM-DD), question (오늘의 질문), lead (편집자의 짧은 소개), items [{regions[], category ("삶과 도전"|"가족과 관계"|"나눔과 유산"), status (원문 유형), title, brief (한 문장 요약), fact (검증된 삶의 이야기 한국어 요약), action (이야기에서 읽는 핵심 메시지, 사업/연구/실천 제안 아님), dateLabel, source, url, support?}], decision (오늘 마음에 남는 한마디), coverage?.
- 저장소 루트에서 `python3 dear-senior/research/publish.py dear-senior/research/YYYYMMDD.json`로 검증 및 날짜 목록 갱신. 최신 main 기반으로 날짜 JSON 및 manifest만 한 커밋으로 반영. 기존 날짜와 다른 프로젝트 보존.
- 날짜 고정 링크와 TOP3, 원문 링크, 처음 5개 날짜 및 나머지 날짜 목록을 공개 환경에서 확인.
- 공개 원문을 길게 복제하지 않으며 비공개 원고/개인정보/사적 대화 또는 동의 없는 사진·녹음은 포함하지 않는다.
