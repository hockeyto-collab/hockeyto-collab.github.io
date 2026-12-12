/*
 디어 시니어 연동 설정 — 반드시 HTTPS 서버 측에서 처리하세요.
 아랫부분의 DS_CONFIG만 바꾸면 접수와 OCR을 독립적으로 연결할 수 있습니다.
 1. 같은 출처의 경로(예: /api/manuscripts, /api/ocr)를 설정합니다.
 2. 실제 수집 항목·보관 기간·이용 목적·담당자 문의처·거부권·위탁 정보 등이 포함된
    기관의 최종 안내문을 policyText에 입력합니다. 정책 버전도 설정합니다.
 3. 사용하려는 기능만 true로 바꿉니다. file:에서 열 때는 전송 기능이 꺼집니다.
 POST multipart/form-data (Content-Type은 브라우저가 지정)
 접수: title, text, byline, contact, photoText, consent, policyVersion, submissionId,
       files (순서대로 반복). 성공 JSON {"receiptId":"DS-..."}.
 OCR: photos (순서대로 반복), consent, policyVersion. 성공 JSON {"text":"수정 가능한 인식 결과"}.
 접수 서버는 submissionId로 중복 저장을 차단하고, 실패 시 오류 상태코드를 반환합니다.
 서버에서 파일 유형, 크기, 악성 파일, 요청 출처, 입력값과 권한을 다시 확인하세요.
 저장소는 비공개로 두고, 인증된 편집진만 원고를 열 수 있도록 하세요.
 외부 AI 서비스의 비밀 키는 서버 환경변수에서만 사용합니다. 이 파일에 입력하지 마세요.
*/
const DS_CONFIG = Object.freeze({
  enableSubmission: false, enableOCR: false,
  submitPath: '/api/manuscripts', ocrPath: '/api/ocr',
  policyVersion: '', policyText: ''
});
window.storyAPI = (() => {
  const c = DS_CONFIG;
  const allowed = location.protocol === 'https:' && c.policyVersion.trim() && c.policyText.trim();
  const valid = path => typeof path === 'string' && /^\/[^/]/.test(path) && new URL(path,location.href).origin === location.origin;
  const canSend = !!(allowed && c.enableSubmission && valid(c.submitPath));
  const canRead = !!(allowed && c.enableOCR && valid(c.ocrPath));
  async function post(path, data, key) {
    data.append('policyVersion',c.policyVersion);
    data.append('consent','true');
    const controller = new AbortController();
    const timer = setTimeout(()=>controller.abort(),90000);
    try{
      const response = await fetch(path,{method:'POST',body:data,credentials:'same-origin',signal:controller.signal,redirect:'error',cache:'no-store'});
      if (!response.ok) throw new Error('REQUEST_FAILED');
      const result = await response.json();
      if(typeof result?.[key]!=='string' || !result[key].trim()) throw new Error('INVALID_RESULT');
      return result[key].trim();
    } finally {clearTimeout(timer)}
  }
  return { canSend, canRead, policy:c.policyText,
    async submit(draft,id,consent){
      if (!canSend || !consent) throw new Error('NOT_ENABLED');
      const body=new FormData();
      for(const field of ['title','text','byline','contact','photoText'])body.append(field,draft[field] || '');
      body.append('submissionId',id);
      draft.files.forEach(file=>body.append('files',file,file.name));
      return post(c.submitPath,body,'receiptId');
    },
    async recognize(photos,consent){
      if(!canRead || !consent || !photos.length) throw new Error('NOT_ENABLED');
      const body=new FormData();
      photos.forEach(file=>body.append('photos',file,file.name));
      return post(c.ocrPath,body,'text');
    }
  };
})();
