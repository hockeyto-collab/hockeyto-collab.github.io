'use strict';
(()=>{
  const $=id=>document.getElementById(id), panels=[...document.querySelectorAll('[data-panel]')], tabs=[...document.querySelectorAll('#ds-tabs [data-view]')], footer=document.querySelector('body>footer');
  const base={write:'join',stories:'research',about:'about'};
  const getHash=()=>{try{return decodeURIComponent(location.hash.slice(1))}catch{return ''}};
  let active=null, didInit=false, scheduled=false;
  function targetPanel(id){
    if(id==='top'||id==='main'||id==='join'||id==='write'||id==='choose'||id==='headline')return 'write';
    if(id==='research'||/^dr-case-\d+$/.test(id)||id.startsWith('dr-'))return 'stories';
    if(!id)return new URLSearchParams(location.search).has('date')?'stories':'write';
    const t=$(id), p=t?.closest('[data-panel]');
    return p?.dataset.panel||'write';
  }
  function show(view){
    for(const panel of panels)panel.hidden=panel.dataset.panel!==view;
    for(const tab of tabs){if(tab.dataset.view===view)tab.setAttribute('aria-current','page');else tab.removeAttribute('aria-current')}
    if(footer)footer.hidden=view!=='about';
    document.body.dataset.view=view;
    active=view;
  }
  function reveal(target){
    if(!target)return;
    let p=target.parentElement;
    while(p){if(p.tagName==='DETAILS')p.open=true;p=p.parentElement}
    if(target.matches('article.dr-item')){const details=target.querySelector('details');if(details)details.open=true}
  }
  function route({focus=false}={}){
    const id=getHash(), next=targetPanel(id), changed=next!==active;
    show(next);
    let t=$(id);
    const rootTarget=!id||id===base[next]||id==='top'||id==='main'||id==='headline';
    if(rootTarget){
      if(changed||focus||!didInit)window.scrollTo({top:0,left:0,behavior:'auto'});
      if(focus&&changed){
        const h=panels.find(p=>p.dataset.panel===next)?.querySelector('h1,h2');
        if(h){h.tabIndex=-1;h.focus({preventScroll:true})}
      }
    }else if(t){
      reveal(t);
      if(focus&&changed){t.tabIndex=-1;t.focus({preventScroll:true})}
      requestAnimationFrame(()=>t.scrollIntoView({block:'start',behavior:'auto'}));
    }
    didInit=true;
  }
  function queue(){
    if(scheduled)return;
    scheduled=true;requestAnimationFrame(()=>{scheduled=false;route({focus:true})});
  }
  window.addEventListener('hashchange',queue);
  window.addEventListener('popstate',queue);
  document.addEventListener('click',e=>{
    const privacy=e.target.closest('[data-app-privacy]');
    if(privacy){$('privacyBtn')?.click();return}
    const tab=e.target.closest('#ds-tabs [data-view]');
    if(!tab)return;
    if(document.querySelector('dialog[open]')){e.preventDefault();return}
    if(getHash()===base[tab.dataset.view]){
      e.preventDefault();route({focus:true});
    }
  });
  route();
})();
