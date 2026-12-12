'use strict';
(() => {
const $=id=>document.getElementById(id), all=sel=>Array.from(document.querySelectorAll(sel));
const ed=$('editor'), pop=$('popup'), pb=$('popBody'), api=window.storyAPI;
const fields=['title','text','photoText','byline','contact'];
const imgRe=/\.(jpe?g|png|webp|heic|heif)$/i, docRe=/\.(hwp|hwpx|docx?|pdf|txt)$/i;
const isPhoto=f=>imgRe.test(f.name);
const uid=()=>crypto.randomUUID?.() || Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
let files=[], sources=[], currentID='',dirty=false, mode='text', sending=false, submissionID='',hasOCR=false;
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
function zoom(on){document.documentElement.classList.toggle('large',on);$('zoom').setAttribute('aria-pressed',on);$('zoom').setAttribute('aria-label',on?'기본 글자 크기':'글자 크게');$('zoom').querySelector('span').textContent=on?'기본 크기':'글자 크게';$('zoom').querySelector('sup').textContent=on?'−':'+'}
try{zoom(localStorage.getItem('dsZoom')==='yes')}catch{zoom(false)}
$('zoom').onclick=()=>{let on=!document.documentElement.classList.contains('large');zoom(on);try{localStorage.setItem('dsZoom',on?'yes':'no')}catch{}toast(on?'글자를 키웠습니다.':'기본 크기로 돌아왔습니다.')};
function menu(on){$('toggle').setAttribute('aria-expanded',on);$('toggle').setAttribute('aria-label',on?'메뉴 닫기':'메뉴 열기');$('nav').classList.toggle('open',on);$('toggle').querySelector('use').setAttribute('href',on?'#close':'#menu')}
$('toggle').onclick=()=>menu(!$('nav').classList.contains('open'));
document.addEventListener('click',e=>{if(!e.target.closest('#toggle'))menu(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape' && $('nav').classList.contains('open')){menu(false);$('toggle').focus()}});
if(api.canSend){all('.localOnly').forEach(e=>e.hidden=true);$('send').hidden=false;$('sendFields').hidden=false}
if(api.canRead) all('.localOcr').forEach(e=>e.hidden=true);
function privacy(){startPop('원고와 개인정보 안내');
 pb.append(el('h3','이 기기에서 임시 저장하기'),el('p','작성한 본문, 제목, 필명, 첨부파일은 ‘임시 저장’을 눌렀을 때만 이 브라우저에 보관됩니다. 공용 기기에서는 저장하지 마세요. ‘내 원고’에서 개별 삭제할 수 있습니다. 연락처와 동의 여부는 임시 저장에 포함하지 않습니다.'),
 el('h3','내려받은 사본'),el('p','글만 있으면 텍스트 파일로, 첨부가 있으면 원고와 첨부파일을 한 묶음으로 내려받습니다. 내려받은 파일은 암호화되지 않으며, 본인 기기에서 직접 지워야 합니다.'),
 el('h3','원고 전송과 사진 읽기'),el('p',api.canSend||api.canRead?api.policy:'현재는 원고를 접수하거나 사진의 글자를 자동으로 읽는 기능을 운영하지 않습니다. 원고와 사진이 편집진이나 외부 인식 서비스에 전송되지 않습니다.'))}
$('privacyBtn').onclick=$('policy').onclick=privacy;
$('seeSample').onclick=()=>{
 startPop('예시 원고');pb.append(el('div','이해를 돕기 위해 쓴 예시입니다.','hint'),el('h3','처음 혼자 떠난 바다','sample'),el('p','기차표를 끊는데 창구 직원이 물었다. “한 분이세요?” 나는 뒤를 한 번 돌아봤다. 누구랑 같이 온 것도 아닌데 그랬다.','sampleText'),el('p','가족 여행을 갈 때면 나는 늘 통로 쪽에 앉았다. 아이들이 창밖을 보다가 잠들면, 유리창에 비치는 바다를 어깨너머로 조금씩 얻어 봤다.','sampleText'),el('p','이번에는 창가에 앉았다. 바다가 처음 보이는 순간, 나도 모르게 옆을 보고 “저기 좀 봐” 했다. 빈자리였다. 웃음이 났다. 돌아오는 표도 창가로 끊었다.','sampleText'));
 actions(btn('내 이야기 쓰기',()=>{pop.close();openEditor('text')},'btn primary'),btn('닫기',()=>pop.close()))};
function inspire(){
 startPop('한 장면부터 떠올려 보세요');pb.append(el('p','마음에 드는 첫 문장을 고르면 원고에 넣어 드립니다. 내 말투로 바꾸고 뒷이야기를 이어 보세요.'));
 for(const prompt of ['첫 월급을 받던 날, 나는 제일 먼저','아직도 내 서랍 한쪽에는','그때 아버지가 내게 건넨 말은','내 나이에 처음 해 본 일이 있다.','그 골목에 들어서면 늘'])pb.append(btn(prompt+' …',()=>{pop.close();if(!ed.open)openEditor('text');setMode('text');$('text').value+=($('text').value.trim()?'\n\n':'')+prompt+' ';change();$('text').focus();$('text').scrollIntoView({block:'center'})},'topic'))
}
$('hint').onclick=$('inspire').onclick=inspire;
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
async function refresh(){try{$('hasDraft').hidden=!(await storage('count'))}catch{}}
refresh();
function data(){return {...Object.fromEntries(fields.map(f=>[f,$(f).value])),files:[...files]}}
function titleFor(d){return d.title.trim()||d.text.trim().split('\n')[0].slice(0,42)||d.files[0]?.name||'제목 없는 원고'}
function hasContent(){return $('text').value.trim()||$('photoText').value.trim()||files.length}
function change(){dirty=true;submissionID='';message('');$('count').textContent=Array.from($('text').value).length.toLocaleString('ko-KR')+'자'}
fields.forEach(k=>$(k).addEventListener('input',change));
window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}});
async function showMine(){
 startPop('내 원고');pb.append(el('p','이 기기와 브라우저에 임시 저장한 원고입니다.','hint'));
 const newBtn=btn('새 원고 쓰기',()=>{pop.close();openEditor('text')},'btn primary small');
 try{
 const rows=await storage('getAll');if(!pop.open||$('popTitle').textContent!=='내 원고')return;
 rows.sort((a,b)=>b.time-a.time);
 if(!rows.length)pb.append(el('p','아직 저장한 원고가 없습니다. 글을 쓰다가 ‘임시 저장’을 누르면 여기에서 이어 쓸 수 있습니다.'));
 for(const row of rows){
   const item=el('div',null,'draftCard'),ops=el('div',null,'popActions');
   item.append(el('h3',titleFor(row)),el('p',new Date(row.time).toLocaleString('ko-KR')+' · 첨부 '+row.files.length+'개','hint'));
   ops.append(btn('이어서 쓰기',()=>{pop.close();openEditor(row.mode,row)},'btn ivory small'),btn('삭제',()=>promptDialog('저장한 원고를 지울까요?',titleFor(row)+'\n원고와 첨부파일이 이 브라우저에서 삭제됩니다.','삭제하기',async()=>{try{await storage('delete',row.id);refresh();showMine()}catch{toast('삭제하지 못했습니다. 다시 확인해 주세요.')}},'취소',showMine,true),'link danger'));item.append(ops);pb.append(item)
 }
 }catch{pb.append(el('p','이 브라우저에서는 임시 저장소를 열 수 없습니다. 원고 작성 후 ‘내려받기’를 이용해 주세요.'))}
 actions(newBtn);
}
$('mine').onclick=showMine;
function setMode(value){
 mode=value;all('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mode===value));
 $('source').hidden=value==='text';$('fileSelect').hidden=value!=='file';$('photoSelect').hidden=value!=='photo';$('fileError').hidden=true;
 $('bodyLabel').textContent=value==='text'?'나의 이야기':'덧붙일 이야기 (선택)';
 $('text').rows=value==='text'?7:4;
}
function reset(d){
 dirty=false;hasOCR=!!d?.photoText;currentID=d?.id||uid();submissionID=d?.submissionID||'';files=d?.files||[];
 fields.forEach(f=>$(f).value=d?.[f]||'');$('consent').checked=false;$('transcription').hidden=!hasOCR;
 $('count').textContent=Array.from($('text').value).length.toLocaleString('ko-KR')+'자';
 $('fileError').hidden=true;message('');renderFiles()
}
function openEditor(m='text',row){reset(row);setMode(m);ed.showModal();ed.scrollTop=0}
all('[data-write]').forEach(b=>b.onclick=()=>openEditor(b.dataset.write));
all('[data-mode]').forEach(b=>b.onclick=()=>setMode(b.dataset.mode));
function closeEditor(){if(sending)return;
 if(!dirty){ed.close();return}
 promptDialog('원고를 저장할까요?','임시 저장하면 이 브라우저의 ‘내 원고’에서 이어 쓸 수 있습니다.','저장하고 닫기',async()=>{if(await save()){ed.close();toast('내 원고에 저장했습니다.')}},'저장하지 않고 닫기',()=>ed.close())
}
$('edClose').onclick=closeEditor;ed.addEventListener('cancel',e=>{e.preventDefault();closeEditor()});
ed.onclose=()=>reset();
$('clear').onclick=()=>promptDialog('작성 중인 내용을 비울까요?','현재 화면의 글과 첨부파일을 비웁니다. 이전에 임시 저장한 원고는 그대로 남습니다.','비우기',()=>{reset();setMode('text');ed.scrollTop=0},'취소',()=>{},true);
async function save(){
 let d=data();if(!hasContent()&&!d.title.trim()&&!d.byline.trim()){message('글을 쓰거나 파일을 첨부한 뒤 저장해 주세요.',true);return false}
 d.contact='';$('save').disabled=true;
 try{await storage('put',{...d,id:currentID,mode,time:Date.now(),submissionID});
 dirty=fields.filter(k=>k!=='contact').some(f=>d[f]!==$(f).value)||d.files.length!==files.length||files.some((f,i)=>f!==d.files[i]);
 if(dirty){message('저장하는 동안 원고가 바뀌었습니다. 다시 저장해 주세요.',true);return false}
 message('이 기기의 ‘내 원고’에 임시 저장했습니다.'+(api.canSend?' 연락처는 저장하지 않습니다.':' 편집진에게 전송되지 않았습니다.'));refresh();return true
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
 startPop('원고 미리보기');pb.append(el('h3',titleFor(d),'sample'));if(d.byline)pb.append(el('div',d.byline,'hint'));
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
$('ocrAction').onclick=()=>{
 if(!api.canRead)return;
 promptDialog('사진에서 글자를 읽을까요?',api.policy+'\n\n첨부한 사진을 인식 서버로 보냅니다. 결과를 직접 고칠 수 있습니다.'+(hasOCR?' 기존에 읽은 결과를 대체합니다.':''),'동의하고 읽기',async()=>{
   busy(true);message('사진에서 글자를 읽고 있습니다.');
   try{
    const words=await api.recognize(files.filter(isPhoto),true);
    $('photoText').value=words;$('transcription').hidden=false;hasOCR=true;change();message('읽은 글을 확인하고 수정해 주세요.');$('transcription').scrollIntoView({block:'center'})
   }catch{message('사진을 읽지 못했습니다. 파일은 그대로 남아 있습니다.',true)}finally{busy(false)}
 })
};
$('send').onclick=()=>{
 if(!api.canSend||sending)return;const d=data();
 if(!hasContent())return message('글이나 첨부파일을 추가해 주세요.',true);
 if(!d.title.trim()){$('title').focus();return message('제목을 입력해 주세요.',true)}
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.contact.trim())&&!/^\+?[\d -]{8,20}$/.test(d.contact.trim())){$('contact').focus();return message('연락받을 전화번호 또는 이메일을 입력해 주세요.',true)}
 if(!$('consent').checked)return message('개인정보 안내를 읽고 동의해 주세요.',true);
 promptDialog('편집진에게 원고를 보내시겠어요?',d.title+'\n첨부파일 '+d.files.length+'개와 작성한 내용을 전송합니다.','접수하기',async()=>{
   busy(true);message('원고를 전송하고 있습니다.');submissionID= submissionID || uid();
   try{const ref=await api.submit(d,submissionID,$('consent').checked);dirty=false;ed.close();startPop('원고를 접수했습니다');pb.append(el('p','접수번호 '+ref+'\n편집진이 보내 주신 원고를 확인합니다.'));actions(btn('확인',()=>pop.close()))}
   catch{message('접수 여부를 확인할 수 없습니다. 원고를 보관한 뒤 다시 시도해 주세요.',true)}finally{busy(false)}
 })
};
})();
