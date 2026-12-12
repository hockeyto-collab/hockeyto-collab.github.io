'use strict';
window.storyAPI=(()=>{
 const base='https://dear-senior-life.hockeychoi.chatgpt.site';
 const policy='사단법인 시니어라이프는 실명, 연락처, 제목, 본문, 첨부파일과 선택한 필명을 원고 검토와 회신에 사용합니다. 검토가 끝나면 편집자가 접수본을 삭제합니다. 별도 동의 없이 외부에 게재하지 않습니다. 동의하지 않으면 접수는 할 수 없으며 내 책장에만 저장할 수 있습니다. 삭제 요청과 문의는 접수번호와 함께 hockeyto@gmail.com으로 보내 주세요.';
 const hosted=location.origin===base||location.origin==='https://hockeyto-collab.github.io';
 async function request(route,options={},ms=120000){
   const abort=new AbortController(),t=setTimeout(()=>abort.abort(),ms);
   try{const res=await fetch(base+route,{credentials:'omit',redirect:'error',cache:'no-store',signal:abort.signal,...options});
    if(!res.ok)throw new Error(String(res.status));return await res.json()
   }finally{clearTimeout(t)}
 }
 return {base,policy,canSend:hosted,canRead:false,
   async submit(d,id,consent){
    if(!hosted||!consent)throw Error('NO_CONSENT');
    const body=new FormData();for(const k of ['title','text','photoText','byline','realName','contact'])body.append(k,d[k]||'');
    body.append('memberInterest',d.memberInterest?'yes':'no');body.append('submissionId',id);body.append('policyVersion','DS-02');body.append('consent','true');
    d.files.forEach(f=>body.append('files',f,f.name));
    const out=await request('/api/manuscripts',{method:'POST',body});
    if(!/^DS-[0-9A-F]{12}$/.test(out?.receiptId))throw Error('NOT_CONFIRMED');
    return out.receiptId
   },
   ready:()=>request('/api/ready',{},10000),likes:()=>request('/api/likes',{},9500),
   heart:id=>request('/api/likes',{method:'POST',body:id},12000)
 }
})();
