(() => {
  const el = id => document.getElementById(id);
  const bar = el('pp-daily');
  const day = document.body.dataset.day;
  const short = d => d.slice(5,7)+'월 '+d.slice(8)+'일';
  const address = d => 'news-'+d+'.html';
  async function editions() {
    const response = await fetch('news-list.json', {cache:'no-cache'});
    if (!response.ok) return;
    const rows = (await response.json()).filter(row => /^\d{4}-\d{2}-\d{2}$/.test(row.date) && typeof row.title === 'string');
    if (!rows.length) return;
    if (bar) {
      const first = rows[0];
      bar.querySelector('time').textContent = short(first.date);
      bar.querySelector('time').dateTime = first.date;
      bar.querySelector('strong').textContent = first.title;
      bar.href = address(first.date);
      return;
    }
    if (!day) return;
    const current = rows.findIndex(r=>r.date===day);
    if (current<0) return;
    const list=el('history');
    list.replaceChildren();
    let count=0;
    const more = document.createElement('button');
    more.textContent='지난 뉴스 더 보기';
    more.className='more-news';
    function append() {
      for (const r of rows.slice(count,count+10)) {
        const a = document.createElement('a');
        a.href=address(r.date);
        if (day===r.date) a.setAttribute('aria-current','page');
        const time=document.createElement('time');
        time.dateTime=r.date;
        time.textContent=r.date.replaceAll('-','. ');
        a.append(time,document.createTextNode(r.title));
        list.append(a);
      }
      count+=10;
      if (count>=rows.length) more.remove();
    }
    list.after(more);
    more.onclick=append;
    append();
  }
  editions().catch(()=>{ /* Static reader and latest links stay available. */ });
  if (!day) return;
  const big=el('enlarge');
  function size(large) {
    document.documentElement.dataset.scale=large?'1.29':'1';
    big.setAttribute('aria-pressed',String(large));
    big.textContent=large?'기본 글씨':'큰 글씨';
  }
  try {size((localStorage.ppNewsSize||localStorage.ppScale)==='1.29')} catch {}
  big.onclick=()=>{
    size(big.getAttribute('aria-pressed')!=='true');
    try {localStorage.ppNewsSize=document.documentElement.dataset.scale} catch {}
  };
  el('share').onclick=async()=>{
    const url=new URL(address(day),location.href).href;
    const title=document.querySelector('meta[property="og:title"]').content;
    if(navigator.share){
      try {await navigator.share({title,url});return} catch(e){if(e.name==='AbortError') return}
    }
    const status=el('copy-status');
    try {
      await navigator.clipboard.writeText(url);
      status.textContent='이 날짜의 뉴스 링크를 복사했습니다.';
      setTimeout(()=>status.textContent='',4000);
    } catch {
      window.prompt('뉴스 링크를 길게 눌러 복사해 주세요.',url);
    }
  };
})();
