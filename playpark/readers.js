// Reorder by announced stages in Korea, preserving incoming links and expanded cards.
;(() => {
  const list = document.querySelector('#events .ev-list');
  if (!list) return;
  const matches = Array.from(list.children).map(row => ({
    row, phases: JSON.parse(row.dataset.phases), id: Number(row.id.slice(6))
  }));
  const tee = document.querySelector('#events .ev-tee');
  let nextRefresh;
  function refresh() {
    const now = Date.now();
    const kst = new Date(now + 9 * 3600000).toISOString().slice(0, 16);
    for (const match of matches) {
      const { row, phases, id } = match;
      const [, rank, date, status] = phases.reduce((a, p) => p[0] <= kst ? p : a, phases[0]);
      match.rank = rank;
      row.dataset.rank = rank;
      row.querySelector('.dates b').textContent = date;
      row.querySelector('.einfo em').textContent = status;
      // Keep the copied notice consistent with what readers see.
      if (typeof eventsData !== 'undefined' && eventsData[id]) {
        eventsData[id][0] = date;
        eventsData[id][4] = status;
      }
    }
    matches.sort((a,b) => a.rank - b.rank || a.id - b.id);
    matches.forEach(({row}, i) => {
      if (list.children[i] !== row) list.insertBefore(row, list.children[i]);
    });
    if (tee) {
      tee.hidden = kst >= '2026-12-25T16:00';
      tee.querySelector('span').textContent = kst < '2026-12-16T09:00'
        ? '12월 16일 오전 9시부터 잔여석 신청'
        : '남은 자리 확인하기';
    }
    clearTimeout(nextRefresh);
    const upcoming = matches.flatMap(m => m.phases.map(p => p[0] + 'T00:00'));
    upcoming.push('2026-12-16T09:00', '2026-12-25T16:00');
    const next = upcoming.filter(d => d > kst).sort()[0];
    if (next) nextRefresh = setTimeout(refresh,
      Math.max(1000, Math.min(2147483000, Date.parse(next + ':00+09:00') - now + 100)));
  }
  refresh();
  window.addEventListener('pageshow', refresh);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
})();

'use strict';
(() => {
  for (const note of document.querySelectorAll('[data-groupnote]')) {
    note.onclick=()=>clip(note.dataset.groupnote,'문구와 링크를 복사했습니다. 단체방에 붙여 넣으세요.');
  }
  for(const pine of document.querySelectorAll('[data-pine]')) pine.onclick=async()=>{
    const url=new URL('winter.html',issueURL).href;
    const title='플레이파크 매거진 · 더 파인 월요 파크골퍼 클럽 이야기';
    if(navigator.share)try{
      await navigator.share({title,text:'아홉 팀의 동시 출발과 내리막 59m. 더 파인 월요 파크골퍼 클럽의 12월 월례회 후기를 만나보세요.',url});return;
    }catch(e){if(e.name==='AbortError')return}
    await clip(url,'동호회 공개 기사 링크를 복사했습니다.');
  };
  const reserve=document.querySelector('[data-reserve]');
  if(reserve){
    const update=()=>{
      const now=Date.now();
      reserve.textContent=now>=Date.parse("2026-12-25T16:00+09:00")?'이 예약은 마감됐습니다.':now>=Date.parse("2026-12-16T09:00+09:00")?'예약 기간 · 잔여석은 서울시에서 확인하세요.':'2026년 12월 16일 오전 9시부터 잔여석 신청';
    };update();window.addEventListener('pageshow',update);
  }
  const box=document.getElementById('voice');
  if(!box)return;
  const server='https://playpark-magazine.hockeychoi.chatgpt.site/api/voice';
  const buttons=Array.from(box.querySelectorAll('[data-vote]'));
  const status=document.getElementById('votestatus');
  const retry=document.getElementById('retryvote');
  const letter=document.getElementById('voteletter');
  const undo=document.getElementById('withdraw'),initialStatus=status.textContent;
  const apiKey='pp.vote.2612', key=apiKey+'.choice';
  let token='',prev='',attempt='',busy=false;
  try{token=localStorage.getItem(apiKey)||'';prev=localStorage.getItem(key)||''}catch{}
  function summary(data,choice){
    if(!data.counts||!Number.isInteger(data.total))throw Error('summary');
    for(const b of buttons){
      const count=data.counts[b.dataset.vote];
      if(!Number.isInteger(count)||count<0)throw Error('count');
      b.setAttribute('aria-pressed',String(b.dataset.vote===choice));
      const n=b.querySelector('small');n.hidden=false;n.textContent=count+'표';
    }
    undo.hidden=false;
    letter.textContent='사연 보내기';
    status.textContent='참여해 주셔서 감사합니다. 독자 응답 '+data.total+'건 · 다른 항목을 누르면 내 선택이 바뀝니다.';
    if(choice==='other') status.textContent+=' 다른 방법은 사연으로 알려 주세요.';
  }
  async function call(choice=''){
    const controller=new AbortController(), handle=setTimeout(()=>controller.abort(),9000);
    try{
      const options={signal:controller.signal,credentials:'omit',referrerPolicy:'strict-origin'};
      if(choice){
        if(!token){token=crypto.randomUUID();try{localStorage.setItem(apiKey,token)}catch{}}
        Object.assign(options,{method:'POST',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify({choice,token})});
      }
      const res=await fetch(server,options);
      if(!res.ok)throw Error('api');
      const data=await res.json();
      if(choice&&!data.saved)throw Error('not saved');
      return data;
    }finally{clearTimeout(handle)}
  }
  async function vote(choice){
    if(busy)return;
    attempt=choice;busy=true;retry.hidden=true;
    status.textContent='응답을 보내고 있습니다.';
    buttons.forEach(b=>b.disabled=true);
    try{
      const data=await call(choice);
      if(choice==='withdraw'){
        for(const b of buttons){b.setAttribute('aria-pressed','false');b.querySelector('small').hidden=true}
        prev='';undo.hidden=true;
        status.textContent=initialStatus;letter.textContent='사연 보내기';
        try{localStorage.removeItem(key)}catch{}
        return;
      }
      summary(data,choice);
      prev=choice;
      try{localStorage.setItem(key,choice)}catch{}
    }catch{
      if(choice==='withdraw'){retry.hidden=false;status.textContent='취소 여부를 확인할 수 없습니다. 다시 시도해 주세요.';return}
      status.textContent='투표 접수를 확인하지 못했습니다. 다시 시도해 주세요.';
      retry.hidden=false;
    }finally{buttons.forEach(b=>b.disabled=false);busy=false}
  }
  buttons.forEach(b=>b.onclick=()=>vote(b.dataset.vote));
  undo.onclick=()=>vote('withdraw');
  retry.querySelector('button').onclick=()=>vote(attempt);
  if(token&&buttons.some(b=>b.dataset.vote===prev)){
    call().then(data=>{if(!attempt&&data.counts[prev])summary(data,prev)}).catch(()=>{});
  }
})();
document.querySelectorAll('[data-line]').forEach(button=>{
  button.onclick=()=>clip(button.dataset.line,'인사말을 복사했습니다.');
});

;(()=>{
  'use strict';
  const sheet=document.getElementById('write');
  if(!sheet)return;
  const el=id=>document.getElementById(id);
  const kinds={
    person:['한 사람 소개하기','어떤 분을 소개하고 싶으세요?','동호회 이름과 그분이 떠오르는 장면을 들려주세요. 별명도 좋습니다.'],
    club:['동호회 소식 제보','우리 동호회에 어떤 일이 있었나요?','동호회 이름과 구장, 모인 날과 기억에 남는 장면을 적어 주세요.'],
    photo:['사진 보내기','어디서 찍은 사진인가요? (선택)','구장과 날짜, 사진 속 이야기를 알려 주세요.'],
    letter:['독자 사연 보내기','우리 동호회는 동점일 때 어떻게 하나요?','기억에 남는 승부나 우리 모임만의 방식을 적어 주세요.'],
    dinner:['우리 구장 단골집 제보','라운드가 끝나면 어디로 가세요?','구장과 식당 이름, 언제 몇 분이 어떤 메뉴를 드셨는지 알려 주세요.'],
    info:['편집부에 문의하기','무엇을 도와드릴까요?','문의나 제안, 전재 요청 등을 적어 주세요.'],
    rights:['출처 정정·게재 중단 요청','어느 부분을 확인할까요?','해당 문장이나 사진, 원출처와 요청하시는 내용을 적어 주세요.']
  };
  const api='https://playpark-magazine.hockeychoi.chatgpt.site/api/letters';
  const form=el('letter-form'), fields=form.querySelector('fieldset'), story=el('reader-story'),phone=el('reader-phone');
  const picker=el('reader-image'),image=el('write-image'),choose=el('pick-file'),send=el('write-submit');
  const sent=el('letter-received'),cancel=el('cancel-letter'),msg=el('write-message');
  const photoCheck=el('photo-check'),phoneCheck=el('phone-check');
  const close=sheet.querySelector('[data-x]');
  const drafts=new Map();
  let draft=null,key='',busy=false,preparing=0,ticket='',opener;
  function nonce(){
    if(crypto.randomUUID)return crypto.randomUUID();
    const b=crypto.getRandomValues(new Uint8Array(16));b[6]=(b[6]&15)|64;b[8]=(b[8]&63)|128;
    return Array.from(b,(v,i)=>([4,6,8,10].includes(i)?'-':'')+v.toString(16).padStart(2,'0')).join('');
  }
  function refresh(){
    el('write-length').textContent=story.value.length+' / '+story.maxLength.toLocaleString('ko-KR')+'자';
    el('phone-agree').hidden=!phone.value.trim();
    if(!phone.value.trim())phoneCheck.checked=false;
    const attached=!!draft.photo;
    el('pick-label').textContent=preparing?'사진 준비 중…':attached?'사진 바꾸기':draft.kind==='photo'?'사진 고르기':'사진 첨부';
    el('remove-file').hidden=!attached;
    el('file-hint').hidden=attached;
    el('file-hint').textContent=draft.kind==='photo'?'한 장':'한 장 · 선택';
    el('file-preview').hidden=el('photo-agree').hidden=!attached;
    if(attached)el('check-photo').src=draft.photo;
    else el('check-photo').removeAttribute('src');
    choose.disabled=send.disabled=!!preparing;
    el('remove-file').disabled=!!preparing;
  }
  function open(kind,edition='',button=null){
    if(!Object.hasOwn(kinds,kind)||busy)return;
    key=kind+edition;
    opener=button;
    draft=drafts.get(key)||{kind,edition,story:'',contact:'',photo:'',photoAgree:false,phoneAgree:false,id:''};
    drafts.set(key,draft);
    const [title,label,example]=kinds[kind];
    el('write-title').textContent=title;
    el('write-prompt').textContent=label;
    story.placeholder=example;
    story.value=draft.story;phone.value=draft.contact;
    photoCheck.checked=draft.photoAgree;phoneCheck.checked=draft.phoneAgree;
    story.required=kind!=='photo';
    if(kind==='photo')el('write-story').before(image);
    else el('write-story').after(image);
    sheet.dataset.kind=kind;
    const source=el('write-source');
    source.hidden=kind!=='rights';
    source.textContent=edition||document.title.split(' | ')[0];
    story.maxLength=edition?1200-edition.length-3:1200;
    el('write-privacy').open=false;
    sent.hidden=true;form.hidden=false;ticket='';
    msg.textContent='';el('cancel-message').textContent='';
    picker.value='';preparing=0;
    refresh();
    openBox('write');
  }
  function remember(){
    if(!draft||busy)return;
    if(draft.story!==story.value||draft.contact!==phone.value)draft.id='';
    Object.assign(draft,{story:story.value,contact:phone.value,phoneAgree:phoneCheck.checked,photoAgree:photoCheck.checked});
    msg.textContent='';
  }
  function error(message,target){
    msg.textContent=message;
    if(target){
      target.focus({preventScroll:true});
      target.setAttribute('aria-invalid','true');
      target.addEventListener('input',()=>target.removeAttribute('aria-invalid'),{once:true});
    }
    msg.scrollIntoView({block:'nearest'});
  }
  for(const trigger of document.querySelectorAll('[data-write]')){
    trigger.setAttribute('aria-haspopup','dialog');
    trigger.setAttribute('aria-controls','write');
    trigger.onclick=()=>open(trigger.dataset.write,'',trigger);
  }
  form.addEventListener('input',()=>{
    remember();
    el('write-length').textContent=story.value.length+' / '+story.maxLength.toLocaleString('ko-KR')+'자';
    el('phone-agree').hidden=!phone.value.trim();
    if(!phone.value.trim())phoneCheck.checked=draft.phoneAgree=false;
  });
  sheet.addEventListener('cancel',e=>{if(busy)e.preventDefault()});
  sheet.addEventListener('click',e=>{
    if(busy&&(e.target===sheet||e.target.closest('[data-x]')))e.stopImmediatePropagation();
  },true);
  sheet.addEventListener('close',()=>{
    preparing=0;
    if(!form.hidden)remember();
    else{form.reset();el('check-photo').removeAttribute('src');draft=null;}
    if(opener?.isConnected&&!opener.closest('dialog:not([open])'))opener.focus({preventScroll:true});
    if(/^#write-/.test(location.hash))history.replaceState(null,'',location.pathname+location.search);
  });
  choose.onclick=()=>picker.click();
  el('remove-file').onclick=()=>{
    draft.photo='';draft.id='';picker.value='';photoCheck.checked=draft.photoAgree=false;msg.textContent='';refresh();
  };
  // Re-encode in the browser so the original filename, location and camera EXIF are not transmitted.
  async function picture(file){
    if(!file.size||file.size>25*1024*1024)throw Error('25MB 이하의 사진 한 장을 골라 주세요.');
    if(!/^image\/(?:jpeg|png|webp|heic|heif|avif|gif|bmp)$/i.test(file.type)&&!(!file.type&&/\.(jpe?g|png|webp|heic|heif)$/i.test(file.name)))throw Error('휴대폰 사진이나 JPG, PNG 파일을 골라 주세요.');
    const uri=URL.createObjectURL(file),img=new Image();
    try{
      await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=()=>reject(Error('사진을 열 수 없습니다. JPG나 PNG 사진을 골라 주세요.'));img.src=uri});
      const w=img.naturalWidth,h=img.naturalHeight;
      if(!w||!h||w*h>64000000)throw Error('조금 더 작은 사진을 골라 주세요.');
      const canvas=document.createElement('canvas');
      for(const side of [1800,1350,960]){
        const ratio=Math.min(1,side/Math.max(w,h));
        canvas.width=Math.max(1,Math.round(w*ratio));canvas.height=Math.max(1,Math.round(h*ratio));
        const ctx=canvas.getContext('2d',{alpha:false});ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);
        ctx.drawImage(img,0,0,canvas.width,canvas.height);
        const jpg=canvas.toDataURL('image/jpeg',.84);
        if(jpg.startsWith('data:image/jpeg;base64,')&&jpg.length<=2000023)return jpg;
      }
      throw Error('조금 더 작은 사진을 골라 주세요.');
    }finally{URL.revokeObjectURL(uri)}
  }
  picker.onchange=async()=>{
    const file=picker.files[0];if(!file)return;
    const run=preparing={};
    picker.value='';msg.textContent='';refresh();
    try{
      const data=await picture(file);
      if(preparing!==run)return;
      draft.photo=data;draft.id='';photoCheck.checked=draft.photoAgree=false;
    }catch(e){if(preparing===run)error(/[가-힣]/.test(e.message)?e.message:'사진을 열 수 없습니다. 다른 사진을 선택해 주세요.')}
    finally{if(preparing===run){preparing=0;refresh()}}
  };
  function lock(b){
    busy=b;fields.disabled=close.disabled=cancel.disabled=sent.querySelector('[data-x]').disabled=b;
    sheet.setAttribute('aria-busy',String(b));
  }
  async function post(data){
    const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),35000);
    try{
      const res=await fetch(api,{method:'POST',credentials:'omit',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify(data),signal:controller.signal,referrerPolicy:'no-referrer',redirect:'error',cache:'no-store'});
      if(!res.ok)throw Error(String(res.status));
      return await res.json();
    }finally{clearTimeout(timeout)}
  }
  form.onsubmit=async event=>{
    event.preventDefault();
    if(busy||preparing)return;
    remember();
    if(draft.kind==='photo'&&!draft.photo)return error('보내실 사진 한 장을 골라 주세요.',choose);
    if(draft.kind!=='photo'&&!story.value.trim())return error('편집부에 전할 이야기를 한 줄 적어 주세요.',story);
    const number=phone.value.trim();
    if(number&&(!/^\+?[0-9 ()-]+$/.test(number)||!/^\d{7,15}$/.test(number.replace(/\D/g,''))))return error('전화번호를 확인하거나 빈칸으로 두세요.',phone);
    if(draft.photo&&!photoCheck.checked)return error('사진 전송에 동의했는지 확인해 주세요.',photoCheck);
    if(number&&!phoneCheck.checked)return error('전화번호 사용에 동의하거나 번호를 지워 주세요.',phoneCheck);
    msg.textContent='';lock(true);send.textContent='보내는 중…';
    try{
      if(!draft.id)draft.id=nonce();
      const page=(document.body.dataset.story||'index')+'.html';
      const contents=draft.edition?'['+draft.edition+']\n'+story.value.trim():story.value.trim();
      const result=await post({id:draft.id,kind:draft.kind,page,story:contents,contact:number,photo:draft.photo,consent:true});
      if(result.saved!==true||!/^[0-9A-F]{10}$/.test(result.receipt))throw Error('save');
      ticket=draft.id;drafts.delete(key);
      form.hidden=true;sent.hidden=false;
      el('write-title').textContent='접수 완료';
      el('write-outcome').textContent='편집부에 도착했습니다';
      el('write-number').textContent='접수번호 '+result.receipt;
      cancel.hidden=false;sheet.scrollTop=0;
      draft=null;form.reset();el('check-photo').removeAttribute('src');
    }catch(e){
      msg.textContent=({'400':'내용과 전화번호를 다시 확인해 주세요.','409':'이미 접수한 글입니다.','422':'사진을 다시 선택해 주세요.','429':'접수가 많습니다. 잠시 후 다시 보내 주세요.'})[e.message]||'접수를 확인하지 못했습니다. 작성한 내용은 그대로 두고 다시 보내 주세요.';
      msg.scrollIntoView({block:'nearest'});
    }finally{lock(false);send.textContent='편집부에 보내기';if(!sent.hidden)sent.querySelector('[data-x]').focus({preventScroll:true})}
  };
  cancel.onclick=async()=>{
    if(!ticket||busy||!confirm('방금 보낸 글과 사진을 접수함에서 삭제할까요?'))return;
    lock(true);el('cancel-message').textContent='';
    try{
      const result=await post({id:ticket,cancel:true});
      if(!result.cancelled)throw Error('cancel');
      ticket='';cancel.hidden=true;
      el('write-title').textContent='접수 취소';
      el('write-outcome').textContent='접수를 취소했습니다';
      el('write-number').textContent='편집부 접수함에서 삭제했습니다.';
    }catch{el('cancel-message').textContent='취소 여부를 확인할 수 없습니다. 다시 시도해 주세요.'}
    finally{lock(false)}
  };
  function deepLink(){
    const match=/^#write-(person|club|photo|info|letter|rights|dinner)(?:-(pdf|pine))?$/.exec(location.hash);
    if(!match)return;
    open(match[1],match[2]?'2026년 12월 '+(match[2]==='pine'?'더 파인 월요 파크골퍼 클럽':'전국판')+' PDF':'');
  }
  addEventListener('hashchange',deepLink);deepLink();
})();
