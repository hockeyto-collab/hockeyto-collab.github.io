'use strict';
const Q=(s,r=document)=>r.querySelector(s), A=(s,r=document)=>Array.from(r.querySelectorAll(s));
const $id=id=>document.getElementById(id);
let favs=[];
try{favs=JSON.parse(localStorage.getItem('ppFav')||'[]');if(!Array.isArray(favs))favs=[]}catch{}
let timer;
function toast(t){let e=$id('toast');e.textContent=t;e.classList.add('on');clearTimeout(timer);timer=setTimeout(()=>e.classList.remove('on'),3300)}
function openBox(id){
 const d=$id(id);if(!d)return;
 A('dialog[open]').forEach(x=>x.close()); d.showModal();d.scrollTop=0;
 if(id==='search'){Q('#query').value='';setMode('all');Q('#query').focus()}
 if(id==='size')setSize(document.documentElement.dataset.scale||'1');
}
A('[data-modal]').forEach(b=>b.onclick=()=>openBox(b.dataset.modal));
A('dialog').forEach(d=>{
 d.addEventListener('click',ev=>{if(ev.target.closest('[data-x], a'))d.close();else if(ev.target===d){let r=d.getBoundingClientRect();if(ev.clientX<r.left||ev.clientX>r.right||ev.clientY<r.top||ev.clientY>r.bottom)d.close()}});
});
function setSize(v){document.documentElement.dataset.scale=v;A('[data-scale]').filter(n=>n.tagName==='BUTTON').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.scale===v)));try{localStorage.ppScale=v}catch{}}
A('button[data-scale]').forEach(b=>b.onclick=()=>{setSize(b.dataset.scale);$id('size').close()});
let mode='all';
function setMode(m){mode=m;A('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(m===b.dataset.mode)));matches()}
function matches(){
 const f=Q('#found'),str=Q('#query').value.trim().toLowerCase().replace(/\s/g,'');f.replaceChildren();
 indexData.filter(e=>(mode==='all'||favs.includes(e[0]))&&(e[1]+e[2]+e[4]).replace(/\s/g,'').toLowerCase().includes(str)).forEach(e=>{
  const a=document.createElement('a'),img=document.createElement('img'),b=document.createElement('span'),sm=document.createElement('small');img.src='media/'+e[3]+'.webp';img.alt='';a.href=e[0];if(e[0].endsWith('.pdf')||e[0].includes('/desk?issue=')||e[0].includes('?project=golf')){a.target='_blank';a.rel='noopener noreferrer'}sm.textContent=e[2];b.append(sm,document.createTextNode(e[1]));a.append(img,b);f.append(a);
 });
 if(!f.childElementCount)f.textContent=(mode==='saved'&&!str)?'기사 제목 아래 ‘기사 보관’을 누르면 이곳에서 다시 읽을 수 있습니다.':'검색 결과가 없습니다. 다른 말로 찾아보세요.'
}
Q('#query').oninput=matches;A('[data-mode]').forEach(b=>b.onclick=()=>setMode(b.dataset.mode));
if(Q('.keep')){
 const key=document.body.dataset.story+'.html',b=Q('.keep');
 const draw=()=>{let on=favs.includes(key);b.setAttribute('aria-pressed',String(on));Q('span',b).textContent=on?'보관 중':'기사 보관'};
 b.onclick=()=>{let prev=favs;favs=favs.includes(key)?favs.filter(f=>f!==key):[...favs,key];
 try{localStorage.ppFav=JSON.stringify(favs);toast(favs.includes(key)?'이 기기의 검색 메뉴에서 보관한 기사를 볼 수 있습니다.':'보관을 해제했습니다.')}catch{favs=prev;toast('이 브라우저에서는 저장할 수 없습니다.')}draw()};draw();
}
async function clip(text,ok){
 try{await navigator.clipboard.writeText(text);toast(ok)}
 catch{const b=Q('#copyarea');b.value=text;Q('#ctext').textContent='';openBox('copylink');b.focus();b.select();}
}
Q('#manual').onclick=()=>{let b=Q('#copyarea');b.select();b.setSelectionRange(0,b.value.length);
 try{if(document.execCommand('copy')){Q('#copylink').close();toast('복사했습니다.');return}}catch{}Q('#ctext').textContent='선택한 문장을 길게 눌러 복사해 주세요.'};
A('[data-records]').forEach(b=>b.onclick=()=>clip(b.dataset.records,'두 대회의 기록과 출처를 복사했습니다.'));
A('[data-notice]').forEach(b=>b.onclick=()=>{
 let i=b.dataset.notice,e=eventsData[i];
 clip([e[3],e[4],e[1]+' · '+e[2],e[5],'자료　'+e[6][0][0]+' '+e[6][0][1],'출처　플레이파크 매거진 2026. 12. 16.',new URL('#event-'+i,issueURL).href].join('\n'),'대회 안내를 복사했습니다. 단체방에 붙여 넣으세요.')
});
const slides=A('[data-slide]');
if(slides.length){
 let ix=0;
 function show(i){
  ix=(i+slides.length)%slides.length;
  slides.forEach((el,n)=>el.hidden=n!==ix);
  const edition=slides[ix].getAttribute('href').split('?')[0]==='seosan.html'?'seosan':'national';
  A('.coverbar [data-edition]').forEach(el=>el.hidden=el.dataset.edition!==edition);
  $id('slideindex').textContent=String(ix+1).padStart(2,'0');
 }
 A('[data-shift]').forEach(b=>b.onclick=()=>show(ix+Number(b.dataset.shift)));
 const navLinks=A('nav [data-nav]'), sections=navLinks.map(a=>$id(a.dataset.nav)).filter(Boolean);
 let frame=0;
 function markSection(){
  frame=0;
  const edge=Q('.top').getBoundingClientRect().bottom+Math.min(125,innerHeight*.18);
  let active='stories';
  for(const part of sections) if(part.getBoundingClientRect().top<=edge)active=part.id;
  if(innerHeight+window.scrollY>=document.documentElement.scrollHeight-2)active='issue';
  navLinks.forEach(a=>{
   if(a.dataset.nav===active)a.setAttribute('aria-current','location');
   else a.removeAttribute('aria-current');
  });
 }
 function requestMark(){if(!frame)frame=requestAnimationFrame(markSection)}
 window.addEventListener('scroll',requestMark,{passive:true});
 window.addEventListener('resize',requestMark);
 window.addEventListener('load',requestMark);
 if('ResizeObserver' in window)new ResizeObserver(requestMark).observe(Q('main'));
 requestMark();
 const el=Q('.hero-inner');let start;
 el.addEventListener('touchstart',ev=>{if(ev.touches.length===1)start=ev.touches[0]},{passive:true});
 el.addEventListener('touchend',ev=>{if(!start)return;let end=ev.changedTouches[0],d=end.clientX-start.clientX;if(Math.abs(d)>65&&Math.abs(d)>Math.abs(end.clientY-start.clientY)*1.6)show(ix+(d<0?1:-1));start=null},{passive:true});
 let active='전체',expanded=false;
 function draw(){
  let n=0;A('.mainlist [data-category]').forEach(c=>{let ok=active==='전체'||active===c.dataset.category;if(ok)n++;c.hidden=!ok||(!expanded&&n>6)});
  Q('.expandline').hidden=n<=6;Q('#expand').setAttribute('aria-expanded',expanded);Q('#expand').lastChild.textContent=expanded?'기사 접기':'기사 더 보기';
  A('[data-filter]').forEach(b=>b.setAttribute('aria-pressed',String(active===b.dataset.filter)));
 }
 A('[data-filter]').forEach(b=>b.onclick=()=>{active=b.dataset.filter;expanded=false;draw()});
 Q('#expand').onclick=()=>{expanded=!expanded;draw();if(!expanded)Q('#stories').scrollIntoView()};draw();
 function reveal(){let id=location.hash.slice(1);if(/^event-\d+$/.test(id)&&$id(id)){let t=$id(id);t.open=true;t.scrollIntoView({block:'start'})}}
 window.addEventListener('hashchange',reveal);window.addEventListener('load',reveal);reveal();
}
const issueURL=document.body.dataset.home;
// National edition metadata comes from the published manifest via the share button.
const nationalButton=Q('[data-national-pdf][data-edition][data-date][data-share]');
const nationalMeta=nationalButton?.dataset;
const isNationalIssue=(path='')=>{
 if(!path)return false;
 if(nationalMeta && (path===nationalMeta.nationalPdf || path===nationalMeta.share))return true;
 return /(?:^|\/)PlayPark_Vol01_202612(?:18|2[3-9]|3[01])\.pdf$/.test(path);
};
A('.copyhome').forEach(b=>b.onclick=()=>{b.closest('dialog')?.close();clip(issueURL,'매거진 링크를 복사했습니다. 카톡이나 밴드에 붙여 넣으세요.')});
A('[data-share]').forEach(b=>b.onclick=async()=>{
 const clubArticle=b.dataset.share==='pine-results';
 const national=isNationalIssue(b.dataset.share);
 const edition=national && b.dataset.edition;
 const nationalTitle=edition?'플레이파크 '+edition:'플레이파크 전국판';
 const nationalText=edition && b.dataset.date?b.dataset.date.replaceAll('-', '.')+' 데일리 특집을 담은 '+nationalTitle+'을 무료로 읽어 보세요.':'플레이파크 전국판을 읽어 보세요.';
 const url=clubArticle?'https://hockeyto-collab.github.io/playpark/winter.html?v=20261223-pine-results':isNationalIssue(b.dataset.share)?b.dataset.share:b.dataset.share?issueURL:Q('meta[property="og:url"]').content;
 const title=clubArticle?'플레이파크 매거진 · 더파인 월요 파크골프클럽':national?nationalTitle:b.dataset.share?'플레이파크 매거진 12월 창간호 · 둘 다 61타, 왜 한 사람만 우승했을까?':document.title;
 const message=clubArticle?'아홉 팀의 동시 출발부터 58타 동점으로 이어진 서든데스까지, 더파인 월요 파크골프클럽의 리그 창립대회 소식입니다.':national?nationalText:b.dataset.share?'우리 모임이라면 같은 61타, 누가 우승일까요? 평창의 승부와 1m 퍼팅 연습, 월례회 조 편성표까지 함께 보세요.':document.body.dataset.story==='seosan'?'더파인 월요 파크골프클럽의 첫 리그와 동호회 이야기를 만나보세요.':document.body.dataset.story==='club'?'우리 동호회는 동타가 나오면 어떻게 하나요? 평창과 대구 수성의 월례대회 이야기입니다.':'';
 if(navigator.share)try{await navigator.share({title,url,...(message?{text:message}:{})});return}catch(er){if(er.name==='AbortError')return}
 await clip(url,'링크를 복사했습니다. 카톡이나 밴드에 붙여 넣으세요.');
});
const cached=new Map();
function getFile(path){
 if(!cached.has(path))cached.set(path,fetch(path).then(async r=>{
 if(!r.ok)throw new Error('file');
 const pdf=path.endsWith('.pdf');
 const payload=await r.arrayBuffer();
 const sig=Array.from(new Uint8Array(payload,0,4)).join('.');
 if(sig!==(pdf?'37.80.68.70':'137.80.78.71'))throw new Error('format');
 const file=new File([payload],isNationalIssue(path)?path.split('/').pop():path.endsWith('PlayPark_Vol01_20261219.pdf')?'PlayPark_Vol01_20261219.pdf':path.includes('toon-01.pdf')?'PlayPark-Toon-01.pdf':path.toLowerCase().includes('seosan')?'PlayPark-Seosan-2026-12.pdf':pdf?'PlayPark-2026-12.pdf':'PlayPark-Toon-01.png',{type:pdf?'application/pdf':'image/png'});
 return file;
 }).catch(()=>{cached.delete(path);return null}));
 return cached.get(path);
}
A('[data-sendfile]').forEach(b=>{
 const path=b.dataset.sendfile;
 const ready=()=>{if(navigator.share&&navigator.canShare)getFile(path)};
 b.addEventListener('pointerdown',ready);b.addEventListener('focus',ready);
 b.onclick=async()=>{
 const type=path.endsWith('.pdf')?'PDF':'웹툰 PNG';
 if(navigator.share&&navigator.canShare)try{
   const file=await getFile(path);
   if(file&&navigator.canShare({files:[file]})){await navigator.share({files:[file]});return}
 }catch(er){if(er.name==='AbortError')return}
 Q('#filelink').dataset.open=path;Q('#filelink').href=b.dataset.attachment;Q('#filelink').download=b.dataset.filename;Q('#filelink').textContent=type+' 받기';
 Q('#helpfile').textContent='이 브라우저에서는 파일을 바로 공유하기 어렵습니다. '+type+'를 받은 뒤 카카오톡이나 밴드에 첨부하거나, 아래 매거진 링크를 복사해 주세요.';
 openBox('fallback');
 };
});

// One link opens both the strip and the magazine article. No app key is needed.
const toonAddress=new URL('toon.html',issueURL).href;
A('[data-toon-share],body[data-story="toon"] [data-share]').forEach(button=>{
 button.onclick=async()=>{
  const title='플레이파크 매거진 12월 창간호 · 평창파크골프클럽 특집';
  if(navigator.share)try{await navigator.share({title,text:'둘 다 61타, 우승은 누구에게? 국밥은 공동 1등! 플레이파크 매거진 창간호 · 평창 특집 네 컷',url:toonAddress});return}catch(e){if(e.name==='AbortError')return}
  await clip(toonAddress,'웹툰 링크를 복사했습니다. 카톡이나 밴드에 붙여 넣으세요.');
 };
});

// A single native link initiates each download. This message offers independent
// recovery paths if a browser saves silently or the app blocks downloads.
const saveNotice=$id('downloadhelp'), chooseFile=$id('choosefile');
let noticeTimer;
function hideFile(){
 clearTimeout(noticeTimer);
 saveNotice.hidden=true;
}
$id('hidefile').onclick=hideFile;
function showSaveOptions(link){
 const source=link.dataset.open||link.href;
 const isPdf=link.download.toLowerCase().endsWith('.pdf');
 const apple=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
 const help=$id('filetip'),view=$id('viewfile');
 view.href=source;
 view.textContent=isPdf?'PDF 열기':'그림 열기';
 help.textContent=isPdf
  ? (apple?'PDF가 열리면 공유에서 ‘파일에 저장’을 선택하세요.':'다운로드 폴더를 확인해 주세요.')
  : '그림을 열어 길게 눌러도 저장할 수 있습니다.';
 clearTimeout(noticeTimer);
 chooseFile.hidden=!isPdf||window.top!==window||typeof window.showSaveFilePicker!=='function';
 chooseFile.disabled=false;
 saveNotice.hidden=false;
 noticeTimer=setTimeout(hideFile,22000);
 chooseFile.onclick=async()=>{
  const title=link.download;
  clearTimeout(noticeTimer);
  chooseFile.disabled=true;
  try{
   const handle=await window.showSaveFilePicker({
    suggestedName:title,types:[{description:'PDF',accept:{'application/pdf':['.pdf']}}]
   });
   if(handle.kind!=='file')return;
   help.textContent='PDF를 저장하고 있습니다.';
   const file=await getFile(source);
   if(!file||file.type!=='application/pdf'||!(await file.slice(-128).text()).includes('%%EOF'))throw new Error('Incomplete PDF');
   const writable=await handle.createWritable();
   try{await writable.write(file);await writable.close()}
   catch(e){try{await writable.abort()}catch{} throw e}
   help.textContent='선택한 위치에 PDF를 저장했습니다.';
   chooseFile.hidden=true;
  }catch(err){
   help.textContent=err.name==='AbortError'?'저장을 취소했습니다.':'PDF를 열어 뷰어의 저장 버튼을 눌러 주세요.';
  }finally{
   chooseFile.disabled=false;
   noticeTimer=setTimeout(hideFile,18000);
  }
 };
}
A('[data-save]').forEach(link=>link.addEventListener('click',e=>{
 if(!e.defaultPrevented&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey)showSaveOptions(link);
}));
window.addEventListener('pagehide',hideFile);
