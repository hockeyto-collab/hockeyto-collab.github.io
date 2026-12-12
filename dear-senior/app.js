'use strict';
(() => {
const $=id=>document.getElementById(id), all=sel=>Array.from(document.querySelectorAll(sel));
const ed=$('editor'), pop=$('popup'), pb=$('popBody'), api=window.storyAPI;
const fields=['title','text','photoText','byline','realName','contact'];
const imgRe=/\.(jpe?g|png|webp|heic|heif)$/i, docRe=/\.(hwp|hwpx|docx?|pdf|txt)$/i;
const isPhoto=f=>imgRe.test(f.name);
const uid=()=>crypto.randomUUID?.() || Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
let files=[], sources=[], currentID='',dirty=false, mode='text', sending=false, submissionID='',hasOCR=false, savedCopy=null, receipt='';
function el(name,txt,cls){const e=document.createElement(name);if(txt!=null)e.textContent=txt;if(cls)e.className=cls;return e}
function btn(txt,fn,style='btn ivory small'){const b=el('button',txt,style);b.type='button';b.onclick=fn;return b}
function message(msg,bad=false){$('feedback').hidden=!msg;$('feedback').textContent=msg;$('feedback').classList.toggle('bad',bad)}
let timer;function toast(msg){clearTimeout(timer);$('toast').textContent=msg;$('toast').hidden=false;timer=setTimeout(()=>$('toast').hidden=true,3200)}
function startPop(title){pb.replaceChildren();$('popTitle').textContent=title;if(!pop.open)pop.showModal();pop.scrollTop=0}
function actions(...buttons){const row=el('div',null,'popActions');row.append(...buttons);pb.append(row)}
function promptDialog(title,copy,confirmLabel,yes,otherLabel='취소',other=()=>{},danger=false){
 startPop(title); pb.append(el('p',copy));actions(btn(confirmLabel,()=>{pop.close();yes()},danger?'btn ivory danger':'btn primary'),btn(otherLabel,()=>{pop.close();other()},'btn ivory'));
}
document.querySelector('[data-close]').onclick=()=>pop.close();
pop.onclick=e=>{if(e.target===pop){const r=pop.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)pop.close()}};
function zoom(size){
 document.documentElement.classList.toggle('large',size==='large');
 document.documentElement.classList.toggle('small',size==='small');
 all('[data-size]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.size===size));
}
try{let z=localStorage.getItem('dsZoom');zoom(z==='yes'?'large':z==='small'||z==='large'?z:'normal')}catch{zoom('normal')}
all('[data-size]').forEach(b=>b.onclick=()=>{zoom(b.dataset.size);try{localStorage.setItem('dsZoom',b.dataset.size)}catch{}});
function menu(on){$('toggle').setAttribute('aria-expanded',on);$('toggle').setAttribute('aria-label',on?'메뉴 닫기':'메뉴 열기');$('nav').classList.toggle('open',on);$('toggle').querySelector('use').setAttribute('href',on?'#close':'#menu')}
$('toggle').onclick=()=>menu(!$('nav').classList.contains('open'));
document.addEventListener('click',e=>{if(!e.target.closest('#toggle'))menu(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape' && $('nav').classList.contains('open')){menu(false);$('toggle').focus()}});
$('useMail').onclick=()=>{if(validateDraft(true))window.prepareLetter(data())};
$('askMail').onclick=$('helpMail').onclick=()=>window.prepareLetter();
$('speakStart').onclick=()=>{openEditor('text');$('dictate').scrollIntoView({block:'center'});$('dictate').click()};
function privacy(){startPop('원고와 개인정보 안내');
 pb.append(el('h3','이 기기에서 임시 저장하기'),el('p','실명과 연락처, 본문, 제목, 필명, 첨부파일은 ‘임시 저장’을 눌렀을 때만 이 브라우저에 보관됩니다. 공용 기기에서는 저장하지 마세요. ‘내 책장’에서 개별 삭제할 수 있습니다. 임시 저장과 편집자 접수는 별개입니다. 책장에 저장한 내용은 같은 기기의 같은 브라우저를 쓰는 사람도 볼 수 있습니다.'),
 el('h3','내려받은 사본'),el('p','글만 있으면 텍스트 파일로, 첨부가 있으면 원고와 첨부파일을 한 묶음으로 내려받습니다. 내려받은 파일은 암호화되지 않으며, 본인 기기에서 직접 지워야 합니다.'),
 el('h3','편집자 접수와 회원 가입 안내'),el('p',api.policy),el('p','회원 가입 안내는 전송 단계에서 별도로 선택하며, 동의한 분에게만 실명과 연락처로 가입 절차를 안내합니다. 자동 가입되지 않습니다. 사진은 원본으로 보내며 자동 글자 인식은 준비 중입니다. 음성 입력은 브라우저의 인식 서비스를 사용합니다. 사이트에 녹음 파일을 보관하지 않습니다.'))}
$('privacyBtn').onclick=privacy;
$('seeSample').onclick=()=>{
 startPop('예시 원고');pb.append(el('div','이해를 돕기 위해 쓴 예시입니다.','hint'),el('h3','처음 혼자 떠난 바다','sample'),el('p','기차표를 끊는데 창구 직원이 물었다. “한 분이세요?” 나는 뒤를 한 번 돌아봤다. 누구랑 같이 온 것도 아닌데 그랬다.','sampleText'),el('p','가족 여행을 갈 때면 나는 늘 통로 쪽에 앉았다. 아이들이 창밖을 보다가 잠들면, 유리창에 비치는 바다를 어깨너머로 조금씩 얻어 봤다.','sampleText'),el('p','이번에는 창가에 앉았다. 바다가 처음 보이는 순간, 나도 모르게 옆을 보고 “저기 좀 봐” 했다. 빈자리였다. 웃음이 났다. 돌아오는 표도 창가로 끊었다.','sampleText'));
 actions(btn('내 이야기 쓰기',()=>{pop.close();openEditor('text')},'btn primary'),btn('닫기',()=>pop.close()))};
function inspire(){
 startPop('마중물 질문을 골라 보세요');pb.append(el('p','마음에 닿는 질문을 고르면 첫 문장을 넣어 드립니다. 편한 말투로 고쳐 보세요.'));
 for(const [q,prompt] of [['오늘 웃음이 났던 순간이 있나요?','오늘 나도 모르게 웃음이 난 건'],['요즘 어떤 일에 푹 빠져 계세요?','요즘 나는 시간만 나면'],['처음 번 돈으로 무엇을 하셨나요?','첫 월급을 받던 날, 나는 제일 먼저'],['오래도록 간직한 물건에 어떤 사연이 있나요?','아직도 내 서랍 한쪽에는'],['누구에게서 들은 말이 오래 기억에 남나요?','그날 내게 건넨 한마디는'],['나이 들어 새로 해 본 일은 무엇인가요?','내 나이에 처음 해 본 일이 있다.'],['어릴 적 우리 동네에선 어떤 냄새가 났나요?','그 골목에 들어서면 늘']]){
  const b=btn(q,()=>{pop.close();if(!ed.open)openEditor('text');setMode('text');$('text').value+=($('text').value.trim()?'\n\n':'')+prompt+' ';change();$('text').focus();$('text').scrollIntoView({block:'center'})},'topic');
  b.append(el('span',prompt+' …'));pb.append(b)
 }
}
$('pickTopic').onclick=$('hint').onclick=$('inspire').onclick=inspire;
const dbName='dearSeniorManuscripts';let dbPromise;
function db(){
 if(!dbPromise)dbPromise=new Promise((resolve,reject)=>{
   const q=indexedDB.open(dbName,1);
   q.onupgradeneeded=()=>q.result.createObjectStore('drafts',{keyPath:'id'});
   q.onerror=()=>reject(q.error);q.onblocked=()=>reject(new Error('blocked'));q.onsuccess=()=>resolve(q.result)
 }).catch(e=>{dbPromise=null;throw e});
 return dbPromise
}
async function storage(op,val){let d=await db();return new Promise((resolve,reject)=>{
 const tx=d.transaction('drafts',op==='getAll'||op==='count'?'readonly':'readwrite');
 const obj=tx.objectStore('drafts'),q=(op==='getAll'||op==='count')?obj[op]():obj[op](val);
 tx.oncomplete=()=>resolve(q.result);tx.onabort=tx.onerror=()=>reject(tx.error)
})}
async function refresh(){try{const n=await storage('count');$('hasDraft').hidden=!n;$('shelfHint').textContent=n?'이 기기에 저장된 원고 '+n+'편이 있습니다. 이어 쓰거나 편집자에게 보내세요.':'이 브라우저에 임시 저장한 글을 이어 쓸 수 있습니다.'}catch{}}
refresh();
function data(){return {...Object.fromEntries(fields.map(f=>[f,$(f).value])),files:[...files]}}
function titleFor(d){return d.title.trim()||d.text.trim().split('\n')[0].slice(0,42)||d.files[0]?.name||'제목 없는 원고'}
function hasContent(){return $('text').value.trim()||$('photoText').value.trim()||files.length}
const maxStory=4500;
function storySize(){return Array.from($('text').value).length+Array.from($('photoText').value).length}
function countLabel(n){return n.toLocaleString('ko-KR')+' / '+maxStory.toLocaleString('ko-KR')+'자'}
function shortenBy(n){return '보내기 전에 '+(n-maxStory).toLocaleString('ko-KR')+'자만 줄여 주세요. 지금 쓴 글은 그대로 임시 저장할 수 있습니다.'}
function updateCount(){
 const n=storySize(),over=n>maxStory;
 $('count').textContent=countLabel(n);$('count').classList.toggle('over',over);
 $('lengthNote').textContent=over?shortenBy(n):'';
}
function change(){dirty=true;receipt='';submissionID='';$('send').textContent='편집자에게 보내기';message('');updateCount()}
fields.forEach(k=>$(k).addEventListener('input',change));
window.addEventListener('beforeunload',e=>{if(dirty||sending){e.preventDefault();e.returnValue=''}});
async function showMine(){
 startPop('내 책장');pb.append(el('p','이 기기와 브라우저에 임시 저장한 원고입니다.','hint'));
 const newBtn=btn('새 원고 쓰기',()=>{pop.close();openEditor('text')},'btn primary small');
 try{
 const rows=await storage('getAll');if(!pop.open||$('popTitle').textContent!=='내 책장')return;
 rows.sort((a,b)=>b.time-a.time);
 if(!rows.length)pb.append(el('p','아직 저장한 원고가 없습니다. 글을 쓰다가 ‘임시 저장’을 누르면 여기에서 이어 쓸 수 있습니다.'));
 for(const row of rows){
   const item=el('div',null,'draftCard'),ops=el('div',null,'popActions');
   item.append(el('h3',titleFor(row)),el('p',new Date(row.time).toLocaleString('ko-KR')+' · 첨부 '+row.files.length+'개','hint'));
   if(row.receipt)item.append(el('p','접수 완료 · '+row.receipt,'receipt'));
   else ops.append(btn('편집자에게 보내기',()=>{pop.close();openEditor(row.mode,row);openDelivery()},'btn primary small'));
   ops.append(btn('이어서 쓰기',()=>{pop.close();openEditor(row.mode,row)},'btn ivory small'),btn('삭제',()=>promptDialog('저장한 원고를 지울까요?',titleFor(row)+'\n이 기기의 사본만 삭제합니다. 이미 접수된 원고는 편집실에 남습니다.','삭제하기',async()=>{try{await storage('delete',row.id);refresh();showMine()}catch{toast('삭제하지 못했습니다. 다시 확인해 주세요.')}},'취소',showMine,true),'link danger'));item.append(ops);pb.append(item)
 }
 }catch{pb.append(el('p','이 브라우저에서는 임시 저장소를 열 수 없습니다. 원고 작성 후 ‘내려받기’를 이용해 주세요.'))}
 actions(newBtn);
}
$('shelfOpen').onclick=$('mine').onclick=showMine;
function setMode(value){
 mode=value;all('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mode===value));
 $('source').hidden=value==='text';$('fileSelect').hidden=value!=='file';$('photoSelect').hidden=value!=='photo';$('fileError').hidden=true;
 $('bodyLabel').textContent=value==='text'?'나의 이야기':'덧붙일 이야기 (선택)';
 $('text').rows=value==='text'?7:4;
}
function reset(d){
 dirty=false;savedCopy=d||null;receipt=d?.receipt||'';$('send').textContent=receipt?'접수번호 확인':'편집자에게 보내기';hasOCR=!!d?.photoText;currentID=d?.id||uid();submissionID=d?.submissionID||'';files=d?.files||[];
 fields.forEach(f=>$(f).value=d?.[f]||'');$('transcription').hidden=!hasOCR;
 updateCount();
 $('fileError').hidden=true;message('');renderFiles()
}
function openEditor(m='text',row){reset(row);setMode(m);ed.showModal();ed.scrollTop=0}
all('[data-write]').forEach(b=>b.onclick=()=>openEditor(b.dataset.write));
all('[data-mode]').forEach(b=>b.onclick=()=>setMode(b.dataset.mode));
function closeEditor(){if(sending)return;
 if(!dirty){ed.close();return}
 promptDialog('원고를 저장할까요?','임시 저장하면 이 브라우저의 ‘내 책장’에서 이어 쓸 수 있습니다.','저장하고 닫기',async()=>{if(await save()){ed.close();toast('내 책장에 저장했습니다.')}},'저장하지 않고 닫기',()=>ed.close())
}
$('edClose').onclick=closeEditor;ed.addEventListener('cancel',e=>{e.preventDefault();closeEditor()});
ed.onclose=()=>reset();
$('clear').onclick=()=>promptDialog('작성 중인 내용을 비울까요?','현재 화면의 글과 첨부파일을 비웁니다. 이전에 임시 저장한 원고는 그대로 남습니다.','비우기',()=>{reset();setMode('text');ed.scrollTop=0},'취소',()=>{},true);
async function save(){
 if(!validateDraft())return false;let d=data();
 $('save').disabled=true;submissionID= submissionID || newSubmission();
 try{const row={...d,id:currentID,mode,time:Date.now(),submissionID,receipt};await storage('put',row);savedCopy=row;
 dirty=fields.some(f=>d[f]!==$(f).value)||d.files.length!==files.length||files.some((f,i)=>f!==d.files[i]);
 if(dirty){message('저장하는 동안 원고가 바뀌었습니다. 다시 저장해 주세요.',true);return false}
 message('내 책장에 저장했습니다.'+(receipt?' 접수번호 '+receipt:' 편집자에게 보내려면 아래 버튼을 누르세요.'));refresh();return true
 }catch{message('이 기기에 저장하지 못했습니다. ‘내려받기’로 사본을 보관해 주세요.',true);return false}
 finally{$('save').disabled=false}
}
$('save').onclick=save;
function source(f){const url=URL.createObjectURL(f);sources.push(url);return url}
function fileNotice(msg){$('fileError').textContent=msg;$('fileError').hidden=!msg}
function attach(input,images){
 const errs=[];let size=files.reduce((s,f)=>s+f.size,0),prev=files.length;
 for(const f of input.files){
  if(!f.size||!(images?isPhoto(f):docRe.test(f.name))){errs.push(f.name+' 파일의 종류와 크기를 확인해 주세요.');continue}
  if(files.length>=10||size+f.size>60*1024*1024){errs.push('최대 10개, 합계 60MB까지 첨부할 수 있습니다.');break}
  if(files.some(a=>a.name===f.name&&a.size===f.size&&a.lastModified===f.lastModified)){errs.push('이미 첨부된 파일입니다.');continue}
  files.push(f);size+=f.size
 }
 input.value='';if(files.length!==prev){change();renderFiles()}
 fileNotice(errs.join(' '))
}
for(const [target,input] of [['filePick','fileInput'],['take','camera'],['album','photos']]){
 $(target).onclick=()=>$(input).click();$(input).onchange=()=>attach($(input),input!=='fileInput')
}
function renderFiles(){
 sources.forEach(u=>URL.revokeObjectURL(u));sources=[];$('files').replaceChildren();$('attached').hidden=!files.length;
 $('fileCount').textContent='첨부 '+files.length+'개 · '+(files.reduce((s,f)=>s+f.size,0)/1048576).toFixed(1)+'MB';
 $('ocrAction').hidden=!(api.canRead&&files.some(isPhoto));
 for(const [i,f] of files.entries()){
  const row=el('li',null,'fileRow');
  if(isPhoto(f)){
    const imageUrl=source(f),preview=btn('',()=>{startPop('사진 확인');const big=el('img',null,'viewPhoto');big.alt=f.name;big.src=imageUrl;pb.append(big,el('p',f.name,'hint'))},'');
    preview.setAttribute('aria-label',f.name+' 크게 보기');const im=el('img');im.alt='';im.src=imageUrl;im.onerror=()=>{preview.textContent='사진';preview.disabled=true;preview.title='이 기기에서 미리 볼 수 없는 형식입니다.'};preview.append(im);row.append(preview)
  }else{const icon=el('span');icon.innerHTML='<svg class="i docicon"><use href="#page"/></svg>';row.append(icon)}
  row.append(el('span',(i+1)+'. '+f.name,'name'));
  if(i>0){const up=btn('앞으로',()=>{[files[i],files[i-1]]=[files[i-1],files[i]];change();renderFiles()},'');up.setAttribute('aria-label',f.name+' 한 칸 앞으로');row.append(up)}
  const rm=btn('빼기',()=>{files.splice(i,1);change();renderFiles();fileNotice('')},'danger');rm.setAttribute('aria-label',f.name+' 빼기');row.append(rm);$('files').append(row)
 }
}
$('inspect').onclick=()=>{
 const d=data();if(!hasContent())return message('미리 볼 글이나 첨부파일이 없습니다.',true);
 startPop('원고 미리보기');if(storySize())pb.append(el('p','입력한 본문 · 공백 포함 '+countLabel(storySize()),'hint'));pb.append(el('h3',titleFor(d),'sample'));if(d.byline)pb.append(el('div',d.byline,'hint'));
 if(d.text)pb.append(el('p',d.text,'sampleText'));if(d.photoText)pb.append(el('p',d.photoText));
 for(const f of files){if(isPhoto(f)){const img=el('img',null,'viewPhoto');img.src=source(f);img.alt=f.name;pb.append(img)}pb.append(el('p',f.name,'hint'))}
 actions(btn('수정하기',()=>pop.close()))
};
$('export').onclick=async()=>{
 const d=data();d.contact='';if(!hasContent())return message('내려받을 글을 쓰거나 파일을 첨부해 주세요.',true);
 $('export').disabled=true;
 try{
 const zip=files.length>0,blob=zip?await window.packStory(d):new Blob(['\uFEFF',[d.title,d.byline,d.text,d.photoText].filter(Boolean).join('\r\n\r\n')],{type:'text/plain;charset=utf-8'});
 const link=el('a'),url=URL.createObjectURL(blob);link.href=url;link.download='디어시니어_'+titleFor(d).replace(/[^가-힣a-zA-Z0-9 _-]/g,'').slice(0,42)+(zip?'.zip':'.txt');document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);message(zip?'원고와 첨부파일을 ZIP으로 묶었습니다. 기기의 다운로드 목록을 확인하세요.':'원고를 TXT로 만들었습니다. 기기의 다운로드 목록을 확인하세요.')
 }catch{message('파일을 만들지 못했습니다. 첨부 용량을 확인한 후 다시 시도해 주세요.',true)}
 finally{$('export').disabled=false}
};
function busy(on){sending=on;ed.querySelector('.editorBody').inert=on;all('#editor .bar button, #edClose').forEach(b=>b.disabled=on)}
function newSubmission(){return String(9999999999999-Date.now()).padStart(13,'0')+'-'+Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join('')}
function validateDraft(forSending=false){
 function issue(field,m){message(m,true);const target=$(field);target.focus();target.scrollIntoView({block:'center'});return false}
 if(!hasContent())return issue('text','글을 쓰거나 문서 또는 사진을 한 개 이상 넣어 주세요.');
 if(forSending&&storySize()>maxStory)return issue($('text').value?'text':'photoText',shortenBy(storySize()));
 const n=$('realName').value.trim(),c=$('contact').value.trim();
 if(!/^[\p{L}\p{M}][\p{L}\p{M} .‘’'·-]{0,59}$/u.test(n))return issue('realName','작성자 본인의 실명을 입력해 주세요.');
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c)&&!/^\+?\d{8,15}$/.test(c.replace(/[() .-]/g,'')))return issue('contact','전화번호나 이메일 중 한 가지를 정확히 입력해 주세요.');
 return true
}
function markReceived(ref,wasSaved,requestInfo){
 startPop('원고 접수 완료');pb.append(el('p','접수번호 '+ref,'receipt'),el('p','편집자 접수함에 전달됐습니다. 이메일로 다시 보내실 필요가 없습니다. 원고는 공개되지 않습니다.'));
 if(requestInfo)pb.append(el('p','회원 가입 안내도 요청하셨습니다. 가입은 별도 절차를 거쳐 진행합니다.'));
 pb.append(el('p',wasSaved?'내 책장에서도 접수번호를 볼 수 있습니다.':'나중에 문의하실 때 쓸 수 있도록 접수번호를 기록해 주세요.','hint'));actions(btn('확인',()=>pop.close(),'btn primary'))
}
function openDelivery(){
 if(sending)return;
 if(receipt){markReceived(receipt,!!savedCopy,savedCopy?.memberInterest);return}
 if(!validateDraft(true))return;
 const d=data();d.title=Array.from(titleFor(d)).slice(0,130).join('');
 if(!api.canSend){window.prepareLetter(d);return}
 startPop('편집자에게 보내기');const summary=el('div',null,'sendSummary');
 summary.append(el('strong',d.title),el('span',d.realName+' · '+d.contact),el('span',(storySize()?'본문 '+countLabel(storySize())+' · ':'')+'첨부파일 '+d.files.length+'개'));
 pb.append(summary);
 if(d.files.length){const ul=el('ol',null,'sendFiles');d.files.forEach(f=>ul.append(el('li',f.name)));pb.append(ul)}
 pb.append(el('p','실명과 연락처는 편집자만 확인합니다. 글과 파일은 전송 후에도 비공개입니다.','policySummary'));
 const info=el('details');info.append(el('summary','원고 접수 및 개인정보 안내'),el('p',api.policy,'policySummary'));pb.append(info);
 function check(title,note){
  const label=el('label',null,'check'),input=el('input'),txt=el('span',title);input.type='checkbox';txt.append(el('small',note));label.append(input,txt);pb.append(label);return input
 }
 const agree=check('필수 · 원고 검토와 연락을 위한 정보 수집에 동의합니다.','실명, 연락처, 본문과 첨부자료는 검토가 끝나면 편집자가 삭제합니다.');
 const member=check('선택 · 시니어라이프 회원 가입 안내를 받겠습니다.','안내를 위해 실명과 연락처를 사용합니다. 자동 가입되지 않으며 선택하지 않아도 원고를 보낼 수 있습니다.');
 const alert=el('p','','deliveryError');alert.setAttribute('role','alert');alert.hidden=true;pb.append(alert);
 const back=btn('돌아가기',()=>pop.close(),'btn ivory');
 const email=btn('이메일로 보내기',()=>window.prepareLetter(d),'link');
 const ok=btn('보내기',async()=>{
  if(sending)return;
  if(!agree.checked){alert.hidden=false;alert.textContent='필수 동의란을 확인해 주세요.';agree.focus();return}
  busy(true);for(const b of [ok,back,email,member,agree,pop.querySelector('[data-close]')])b.disabled=true;
  pop.oncancel=e=>e.preventDefault();const prev=pop.onclick;pop.onclick=null;
  ok.textContent='전송 중…';alert.hidden=true;d.memberInterest=member.checked;
  submissionID=submissionID||newSubmission();
  let ref;
  try{ref=await api.submit(d,submissionID,true)}
  catch(e){
    const notices={'422':'입력한 본문을 공백 포함 4,500자 이내로 줄여 주세요.','413':'첨부파일을 줄이거나 나눠서 보내 주세요.','429':'잠시 후 다시 시도해 주세요.','400':'원고와 연락처, 파일 이름을 확인해 주세요.'};
    alert.hidden=false;alert.textContent=notices[e.message]||'접수 결과를 확인하지 못했습니다. 원고는 그대로 있습니다. 같은 원고로 다시 시도하거나 이메일을 이용하세요.';ok.textContent='다시 보내기'
  }finally{
   busy(false);pop.oncancel=null;pop.onclick=prev;for(const b of [ok,back,email,member,agree,pop.querySelector('[data-close]')])b.disabled=false
  }
  if(!ref)return;
  let local=false;
  if(savedCopy&&!dirty){
    const row={...savedCopy,receipt:ref,submissionID,memberInterest:member.checked};
    try{await storage('put',row);local=true;refresh()}catch{}
  }
  const interest=member.checked;receipt=ref;dirty=false;pop.close();ed.close();markReceived(ref,local,interest)
 },'btn primary');
 actions(ok,back);const extra=el('div',null,'popActions');extra.append(email);pb.append(extra);
}
$('send').onclick=openDelivery;
const tales=[
 ['sea','여행','처음 혼자 떠난 바다','이번에는 창가에 앉았다. 바다가 처음 보이는 순간, 나도 모르게 옆을 보고 “저기 좀 봐” 했다.'],
 ['wallet','일과 가족','첫 월급의 행방','어머니가 새 지갑을 내밀었다. 돈을 넣어 드리려고 했더니 그게 아니란다. “이제 네 돈은 네가 간수해야지.”','첫 월급을 봉투째 어머니 손에 쥐여 드렸다. 고맙다는 말 대신 잠깐 기다리라며 방에 들어가신 어머니가 새 지갑을 내밀었다. 돈을 넣어 드리려고 했더니 그게 아니란다. “이제 네 돈은 네가 간수해야지.”\n\n그날 저녁, 어머니와 장을 봤다. 내 지갑에서 처음 꺼낸 돈으로 산 건 고등어 두 손이었다.'],
 ['sewing','우리 동네','골목 끝의 수선집','수선집 문을 닫는 날, 단추가 가득 든 유리병을 하나 얻었다. 하나씩 꺼내 놓으면 동네 사람들이 떠올랐다.','수선집 문을 닫는 날, 단추가 가득 든 유리병을 하나 얻었다. 하나씩 꺼내 놓으면 동네 사람들이 떠올랐다. 손톱만 한 뿔단추는 빵집 아저씨 코트에 달려 있었다.\n\n손녀가 그중 하나를 골라 제 가방에 달아 달라고 했다. 내일은 함께 바느질을 해 볼까 한다.']
];
const counts={},heartUI={};
function showCount(id,value){
 if(Number.isInteger(value)&&value>=0)counts[id]=value;
 const b=heartUI[id],sent=b.getAttribute('aria-pressed')==='true';
 b.textContent=(sent?'♥ 공감했어요':'♡ 공감해요')+(counts[id]?' '+counts[id]:'');
}
for(const [id,topic,title,copy,full] of tales){
 const card=el('article'),row=el('div',null,'taleControls'),key='ds-react-'+id;
 card.append(el('span',topic+' · 예시 글','hint'),el('h3',title),el('p',copy));
 const read=btn('글 읽기',()=>{
   if(!full){$('seeSample').click();return}
   startPop('이웃의 이야기 · 예시');pb.append(el('h3',title,'sample'),el('p',full,'sampleText'));actions(btn('내 이야기 쓰기',()=>{pop.close();openEditor('text')},'btn primary'),btn('닫기',()=>pop.close()))
 },'link');
 read.setAttribute('aria-label',title+' 읽기');
 const heart=btn('공감해요',async()=>{
    if(heart.getAttribute('aria-pressed')==='true'){toast('이 글에 이미 공감하셨습니다.');return}
    heart.disabled=true;
    try{
      let n=null;if(api.canSend)n=(await api.heart(id)).value;
      try{localStorage.setItem(key,'yes')}catch{}
      heart.setAttribute('aria-pressed','true');showCount(id,n);$('likeStatus').textContent=api.canSend?'‘'+title+'’에 공감을 남겼습니다.':'이 기기에 공감을 남겼습니다.'
    }catch{$('likeStatus').textContent='공감을 저장하지 못했습니다. 잠시 후 다시 눌러 주세요.'}
    finally{heart.disabled=false}
 },'heart');
 let on=false;try{on=localStorage.getItem(key)==='yes'}catch{}
 heart.setAttribute('aria-pressed',String(on));heartUI[id]=heart;showCount(id);row.append(read,heart);card.append(row);$('stories').append(card)
}
if(api.canSend)api.likes().then(values=>Object.keys(heartUI).forEach(k=>showCount(k,values[k]))).catch(()=>{});
})();
