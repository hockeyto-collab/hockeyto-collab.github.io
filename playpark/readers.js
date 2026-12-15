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
      tee.hidden = kst >= '2026-12-25T23:55';
      tee.querySelector('span').textContent = kst < '2026-12-16T09:00'
        ? '12월 16일 오전 9시부터 잔여석 신청'
        : '남은 자리 확인하기';
    }
    clearTimeout(nextRefresh);
    const upcoming = matches.flatMap(m => m.phases.map(p => p[0] + 'T00:00'));
    upcoming.push('2026-12-16T09:00', '2026-12-25T23:55');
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
  const pine=document.querySelector('[data-pine]');
  if(pine) pine.onclick=async()=>{
    const url=new URL('seosan.html',issueURL).href;
    const title='플레이파크 매거진 · 서산 더파인 특별판';
    if(navigator.share)try{
      await navigator.share({title,text:'이 뒷모습, 누군지 아시겠어요? 우리 구장이 창간호 표지에 실렸습니다.',url});return;
    }catch(e){if(e.name==='AbortError')return}
    await clip(url,'서산판 링크를 복사했습니다.');
  };
  const reserve=document.querySelector('[data-reserve]');
  if(reserve){
    const update=()=>{
      const now=Date.now();
      reserve.textContent=now>=Date.parse("2026-12-25T23:55+09:00")?'이 예약은 마감됐습니다.':now>=Date.parse("2026-12-16T09:00+09:00")?'예약 기간 · 잔여석은 서울시에서 확인하세요.':'2026년 12월 16일 오전 9시부터 잔여석 신청';
    };update();window.addEventListener('pageshow',update);
  }
  const box=document.getElementById('voice');
  if(!box)return;
  const server='https://playpark-magazine.hockeychoi.chatgpt.site/api/voice';
  const buttons=Array.from(box.querySelectorAll('[data-vote]'));
  const status=document.getElementById('votestatus');
  const retry=document.getElementById('retryvote');
  const letter=document.getElementById('voteletter');
  const undo=document.getElementById('withdraw'),initialStatus=status.textContent,initialLetter=letter.href;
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
    letter.href=initialLetter;letter.textContent='사연 보내기';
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
    const label=choice==='withdraw'?'투표 취소':buttons.find(b=>b.dataset.vote===choice).querySelector('span').textContent;
    status.textContent='응답을 보내고 있습니다.';
    buttons.forEach(b=>b.disabled=true);
    try{
      const data=await call(choice);
      if(choice==='withdraw'){
        for(const b of buttons){b.setAttribute('aria-pressed','false');b.querySelector('small').hidden=true}
        prev='';undo.hidden=true;
        status.textContent=initialStatus;letter.href=initialLetter;letter.textContent='사연 보내기';
        try{localStorage.removeItem(key)}catch{}
        return;
      }
      summary(data,choice);
      prev=choice;
      try{localStorage.setItem(key,choice)}catch{}
    }catch{
      if(choice==='withdraw'){retry.hidden=false;status.textContent='취소 여부를 확인할 수 없습니다. 다시 시도해 주세요.';return}
      status.textContent='접수 여부를 확인할 수 없습니다. 다시 시도하거나 메일로 알려 주세요.';
      letter.textContent='메일로 보내기';
      letter.href='mailto:info@playpark.app?subject='+encodeURIComponent('[플레이파크 매거진] 12월 독자 투표')+'&body='+encodeURIComponent('우리 동호회의 동타 처리 방식은 ‘'+label+'’입니다.\n');
      retry.hidden=false;
    }finally{buttons.forEach(b=>b.disabled=false);busy=false}
  }
  buttons.forEach(b=>b.onclick=()=>vote(b.dataset.vote));
  undo.onclick=()=>vote('withdraw');
  retry.querySelector('button').onclick=()=>vote(attempt);
  document.querySelector('#mailcopy').onclick=()=>clip('info@playpark.app','플레이파크 대표 메일 주소를 복사했습니다.');
  if(token&&buttons.some(b=>b.dataset.vote===prev)){
    call().then(data=>{if(!attempt&&data.counts[prev])summary(data,prev)}).catch(()=>{});
  }
})();
document.querySelectorAll('[data-line]').forEach(button=>{
  button.onclick=()=>clip(button.dataset.line,'인사말을 복사했습니다.');
});
