'use strict';
(()=>{
 const $=id=>document.getElementById(id), types=['삶과 도전','가족과 관계','나눔과 유산'];
 const el=(tag,cls,value)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(value!=null)n.textContent=value;return n};
 const anchor=(href,text,cls)=>{const a=el('a',cls,text);a.href=href;return a};
 const digits=iso=>iso.replace(/-/g,''), display=iso=>iso.replace(/-/g,'. ')+'.';
 const dateLink=iso=>'?date='+digits(iso)+'#research';
 const load=async key=>{const res=await fetch('research/'+key+'.json'+(key==='issues'?'?v='+Math.floor(Date.now()/60000):''),{cache:'no-store'});if(!res.ok)throw Error('Unavailable');return res.json()};
 const safeURL=value=>{const u=new URL(value);if(!['https:','http:'].includes(u.protocol)||u.username||u.password)throw Error('Invalid source');return u.href};
 function source(item,supp=false){const a=anchor(safeURL(supp?item.support:item.url),supp?'관련 자료':'원문 보기');a.target='_blank';a.rel='noopener noreferrer';a.setAttribute('aria-label',item.title+' '+a.textContent+' (새 창)');return a}
 function archive(rows,selected){
   let shown=0;const add=()=>{const chunk=rows.slice(shown,shown+(shown?12:5));for(const r of chunk){const li=el('li'),a=anchor(dateLink(r.date),'');const time=el('time','',display(r.date));time.dateTime=r.date;a.append(time,el('b','',r.question));if(r.date===selected)a.setAttribute('aria-current','page');li.append(a);$('dr-dates').append(li)}shown+=chunk.length;$('dr-more').hidden=shown>=rows.length};
   $('dr-more').addEventListener('click',add);add();$('dr-archive').hidden=false;
 }
 function list(items){
   const filter=type=>{let count=0;Array.from($('dr-items').children).forEach((n,i)=>{n.hidden=type!=='전체'&&items[i].category!==type;if(!n.hidden)count++});for(const b of $('dr-filter').children)b.setAttribute('aria-pressed',String(type===b.textContent));$('dr-count').textContent='('+count+'건)'};
   items.forEach((item,i)=>{
    const art=el('article','dr-item');art.id='dr-case-'+(i+1);
    const details=el('details'),summary=el('summary'),head=el('div','dr-story-head');
    const meta=el('div','dr-meta');meta.append(el('span','',String(i+1).padStart(2,'0')+' · '+item.category),el('span','',item.regions.join(' · ')),el('span','',item.status));head.append(meta,el('h4','',item.title));summary.append(head);
    const body=el('div','dr-story-body');const analysis=el('p','dr-analysis');analysis.append(el('b','','핵심 메시지'),document.createTextNode(item.action));
    const links=el('div','dr-links');links.append(el('span','',item.source+' · '+item.dateLabel),source(item));if(item.support)links.append(source(item,true));
    body.append(el('p','',item.fact),analysis,links);details.append(summary,body);art.append(details);$('dr-items').append(art);
    if(i<3){const a=anchor('#'+art.id,'','dr-pick');a.append(el('span','dr-badge','TOP '+(i+1)+' · '+item.regions.join(' · ')),el('h4','',item.title),el('p','',item.brief));a.addEventListener('click',()=>{filter('전체');details.open=true;requestAnimationFrame(()=>art.scrollIntoView({block:'start'}))});$('dr-top').append(a)}
   });
   for(const type of ['전체',...types]){if(type!=='전체'&&!items.some(i=>i.category===type))continue;const b=el('button','',type);b.type='button';b.setAttribute('aria-controls','dr-items');b.addEventListener('click',()=>filter(type));$('dr-filter').append(b)}
   filter('전체');
 }
 async function main(){
   const rows=await load('issues');if(!Array.isArray(rows)||!rows.length||!rows.every(v=>typeof v.question==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v.date)))throw Error('Archive');
   rows.sort((a,b)=>b.date.localeCompare(a.date));
   const req=new URLSearchParams(location.search).get('date'), row=req===null?rows[0]:rows.find(r=>digits(r.date)===req);
   archive(rows,row?.date);
   if(!row){$('dr-loading').replaceChildren('발행된 이야기를 찾지 못했습니다. ',anchor('?'+ '#research','최신호 보기','link'));return}
   const issue=await load(digits(row.date));
   if(issue.date!==row.date||!issue.question||!issue.lead||!issue.decision||!Array.isArray(issue.items)||!issue.items.length||issue.items.length>10||!issue.items.every(i=>types.includes(i.category)&&Array.isArray(i.regions)&&i.regions.length&&i.title&&i.brief&&i.fact&&i.action&&i.source&&i.dateLabel&&i.status&&i.url))throw Error('Invalid issue');
   $('dr-date').dateTime=issue.date;$('dr-date').textContent=display(issue.date)+' 발행';
   $('dr-question').textContent=issue.question;$('dr-lead').textContent=issue.lead;$('dr-decision').textContent=issue.decision;
   if(issue.coverage){$('dr-coverage').textContent=issue.coverage;$('dr-coverage').hidden=false}
   $('dr-share').href=dateLink(row.date);$('dr-share').textContent='이 날짜의 이야기 링크';$('dr-share').hidden=false;
   $('dr-latest').href='?'+ '#research';$('dr-latest').hidden=row.date===rows[0].date;
   list(issue.items);$('dr-content').hidden=false;$('dr-loading').hidden=true;
   if(/^#dr-case-\d+$/.test(location.hash)){const art=$(location.hash.slice(1));if(art){art.querySelector('details').open=true;requestAnimationFrame(()=>art.scrollIntoView({block:'start'}))}}
 }
 main().catch(()=>{$('dr-loading').replaceChildren('이야기를 불러오지 못했습니다. ',anchor(location.href,'다시 시도','link'))});
})();
