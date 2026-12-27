/* Each frame runs separately. The scanner never sends the text of a page anywhere. */
(() => {
"use strict";
const api=globalThis.browser?.runtime?.id ? globalThis.browser :
             globalThis.chrome?.runtime?.id ? globalThis.chrome : null;
const demo=!api || /^(chrome|moz)-extension:$/.test(location.protocol);
const scope=demo?document.querySelector('#fd-lab'):document.body;
if(!scope || !globalThis.FinLocal)return;
// Text only. Never read media content, filenames, alt, aria-label or title.
const media='img,picture,figure,figcaption,svg,video,audio,canvas,source,object,embed,[role="img"],[role="figure"],[itemprop="image"],[class~="photo-caption"],[class~="image-caption"]';
const skip=media+','+'script,style,noscript,svg,video,audio,canvas,textarea,input,select,option,button,form,pre,code,nav,header,footer,[contenteditable]:not([contenteditable="false"]),[role="textbox"],[role="search"],[hidden],[aria-hidden="true"],[data-fd13-ui]';
const dialogs='dialog,[role="dialog"],[role="alertdialog"],[role="alert"],[aria-modal="true"],[class~="modal"],[class~="popup"]';
const group=dialogs+',article,[role="article"],[data-ad],[data-ad-id],aside,[data-testid="tweet"],[data-testid="post"],[class~="post"],[class~="advert"],[class~="ad"],[class~="sponsored"]';
const unit='p,li,h1,h2,h3,h4,h5,h6,blockquote,figcaption,td,dd,dt,section,div,main,a,span,strong,label';
const mark='data-fd13-mark';
let on=false, checked=0, root=null, timer=0, snooze=0;
let watched=new WeakSet(), memo=new WeakMap(), pending=new Set(), marked=new Map(), cooldown=new Map();
const inFrame=window.top!==window;
const secretFields='input,textarea,select,[role="textbox"],[contenteditable]:not([contenteditable="false"])';
const rangeMode=typeof Highlight==='function'&&Boolean(globalThis.CSS?.highlights);
const tint=rangeMode?new Highlight():null;
const tintName='findozor13-copy';
if(tint)CSS.highlights.set(tintName,tint);
// Filter only whole UI labels. Keep buttons with real call-to-action text.
const chromeText=/^(?:перевести(?: (?:публикацию|пост|текст|на русский))?|показать (?:ещ[её]|полностью|перевод|оригинал)|читать (?:далее|полностью)|отправить|копировать ссылку|поделиться|сохранить|подписаться|отписаться|нравится|не нравится|ответить|репост|оставить комментарий|написать комментарий|комментировать|рекомендовать|в закладки|добавить в избранное|смотреть все|ещ[её]|[0-9.,\s]+\s*(?:тыс\.?|млн|[кk])?\s*(?:просмотр(?:а|ов)?|комментари(?:й|я|ев)|лайк(?:а|ов)?|репост(?:а|ов)?|подписчик(?:а|ов)?|реакци(?:я|й|и)))$/iu;
const omitted=media+','+secretFields+',script,style,noscript,nav,footer,pre,code,[role="toolbar"],[role="menu"],[hidden],[aria-hidden="true"],[data-fd13-ui]';
// Numbers in reaction widgets are not payments. Do not remove amounts
// in the body of an ad: split text can put the reward on a separate line.
const counter=/^[\s\d.,+♥♡❤🔥👍💬👁️🔖·]*(?:тыс\.?|млн\.?|[kк])?[\s\d.,+♥♡❤🔥👍💬👁️🔖·]*$/iu;
const controls='button,[role="button"],[role="tab"],[role="menuitem"],time,[class~="counter"],[class~="likes"],[class~="views"],[class~="reactions"],[data-testid="like"],[data-testid="share"],[data-testid="reply"]';
const labels=/^(?:подписаться|отписаться|подписки|вы подписаны|поделиться|в избранное|сохранить|отправить|просмотры?|друзьям|лайк|написать|комментарии|показать (?:все|ещё|еще)|читать (?:ещё|еще)|открыть|реклама|открыть профиль|нравится|репост|скопировать ссылку|перейти в профиль|подробнее|добавить комментарий|развернуть|перевести|оригинал)(?:[.!…\s]*|\s+[\d., ]+(?:тыс\.?|млн)?)$/iu;
function separateLinks(a,b){
 if(!a||!b)return false;
 const x=a.owner.closest('a'),y=b.owner.closest('a');
 if(x&&y&&x!==y&&a.t.length>=12&&b.t.length>=12)return true;
 const blocks='article,li,[role="article"],[data-post-id],[data-ad-id],[data-testid="post"],[class~="post"]';
 const m=a.owner.closest(blocks),n=b.owner.closest(blocks);
 return m!==n&&(m||n);
}
function copyParts(e){
 const dialog=e.matches(dialogs);
 const walk=document.createTreeWalker(e,NodeFilter.SHOW_TEXT),parts=[];
 let node,i=0,pos=0;
 while((node=walk.nextNode())&&++i<=1200){
   const t=node.nodeValue.trim().replace(/\s+/g,' '),owner=node.parentElement;
   if(!t||!owner||owner.closest(omitted)||chromeText.test(t)||(!dialog&&owner.closest('form')))continue;
   if(!dialog&&labels.test(t))continue;
   if(!dialog&&counter.test(t)&&owner.closest(controls))continue;
   if(!dialog&&/^\d{1,2}:\d\d(?:\s*\/\s*\d{1,2}:\d\d)?$/.test(t)&&owner.closest('time,[class~="duration"]'))continue;
   if(!owner.getClientRects().length)continue;
   const style=getComputedStyle(owner);
   if(style.visibility!=='visible'||style.opacity==='0'||style.fontSize==='0px')continue;
   // Ignore text placed directly on a decorative image surface.
   if(style.backgroundImage?.includes('url(')&&!dialog)continue;
   const part={node,owner,t,start:pos,end:pos+t.length};
   part.breakHere=!dialog&&Boolean(separateLinks(parts[parts.length-1],part));
   parts.push(part);
   pos+=t.length+1;
 }
 return parts;
}
const inside=r=>r.width>0&&r.height>0&&r.bottom>0&&r.right>0&&r.top<innerHeight&&r.left<innerWidth;
function visiblePart(ranges){
 return ranges.some(r=>Array.from(r.getClientRects()).some(inside));
}
function scrollToPart(e){
 const group=marked.get(e);
 const owner=group?.ranges[0]?.startContainer?.parentElement;
 if(owner?.isConnected)owner.scrollIntoView({block:'center',behavior:'smooth'});
 else if(e.isConnected)e.scrollIntoView({block:'center',behavior:'smooth'});
}
// Ranges always start and end inside the SAME text node. No ancestor box is painted.
function rangeFor(part){
 const range=document.createRange();
 range.selectNodeContents(part.node);
 return range;
}
function updatePaint(e,item){
 const canSee=visiblePart(item.ranges);
 if(!canSee){
   if(root?._source===e)dismiss();
   return;
 }
 if(!item.notified){
   show(e,item,item.key);
   item.notified=true;
 }
}
let viewportTimer=0;
function refreshVisible(){
 if(!on||!marked.size||viewportTimer)return;
 viewportTimer=setTimeout(()=>{
   viewportTimer=0;
   if(!on)return;
   for(const [e,item] of marked){
     if(!e.isConnected){clearMark(e);continue;}
     if(seen(e))updatePaint(e,item);
     else if(root?._source===e)dismiss();
   }
 },120);
}
window.addEventListener('scroll',refreshVisible,{passive:true,capture:true});
window.addEventListener('resize',refreshVisible,{passive:true});
// A list of posts is not a single offer. Leave title and body of one post together.
const entries='article,[role="article"],[data-ad],[data-ad-id],[data-testid="tweet"],[data-testid="post"],[class~="post"],[class~="advert"],[class~="sponsored"]';
function container(e){
 if(!e||!e.childElementCount||e.matches(dialogs))return false;
 if(e.matches('main,[role="feed"],[role="list"],ul,ol')||e.querySelector(entries))return true;
 if(e.matches(entries)){
   // Avoid joining separate posts containing complete headlines or multiple long links.
   if(e.querySelectorAll('h1,h2,h3,h4').length>1)return true;
   return Array.from(e.querySelectorAll('a')).filter(a=>a.textContent.trim().length>22&&!chromeText.test(a.textContent.trim())).length>1;
 }
 if(e.childElementCount>25||e.textContent.length>2400)return true;
 if(e.querySelectorAll('li').length>1)return true;
 const links=Array.from(e.querySelectorAll('a')).filter(a=>a.textContent.trim().length>20&&!chromeText.test(a.textContent.trim()));
 return links.length>=2 || e.querySelectorAll('h1,h2,h3,h4').length>=2;
}
const seen=e=>{
 const r=e.getBoundingClientRect();
 return r.width>0&&r.height>0&&r.bottom>0&&r.right>0&&r.top<innerHeight&&r.left<innerWidth;
};
function ignore(e){
 return !e||e.nodeType!==1||e.isContentEditable||e.closest(skip)!==null;
}
function choose(e){
 if(!e||e.closest(media))return null;
 const panel=e?.closest(dialogs);
 if(panel&&!panel.closest('[contenteditable],[role="textbox"],[data-fd13-ui]')&&panel.textContent.length<6000)return panel;
 if(ignore(e))return null;
 if(!demo&&e===scope&&e.childElementCount<6&&e.textContent.length<1200&&!container(e)&&!e.querySelector('div,p,li,section,main,aside,dialog'))return e;
 const card=e.closest(group);
 if(card&&card!==scope&&!ignore(card)&&card.childElementCount<45&&card.textContent.length<1800&&!container(card))return card;
 const link=e.closest('a');
 if(link&&link.textContent.trim().length>20&&link.parentElement&&container(link.parentElement))return link;
 const block=e.closest('p,li,h1,h2,h3,h4,h5,h6,blockquote,figcaption,td,dd,dt,div,section,article,aside,main');
 if(e.matches('span,a,strong')&&e.textContent.length>12&&block&&block.textContent.length>1300)return e;
 if(block&&block!==scope&&block.childElementCount<28&&block.textContent.length<=1300&&!container(block)){
   const parent=block.parentElement;
   if(parent&&parent!==scope&&parent.childElementCount<=4&&parent.textContent.length<330&&!parent.matches('main,body,ul,ol')&&!parent.querySelector('article,li,form,[contenteditable],textarea,input')&&block.textContent.length<90&&parent.querySelector('h1,h2,h3,h4,a,button')&&!container(parent))return parent;
   return block;
 }
 if(e!==scope && e.matches(unit+','+group) && e.childElementCount<25&&!container(e))return e;
 return null;
}
function clearMark(el){
 const rec=marked.get(el);
 if(!rec)return;
 if(root?._source===el)dismiss();
 for(const r of rec.ranges)tint?.delete(r);
 for(const owner of rec.fallback)owner.removeAttribute('data-fd13-line');
 el.removeAttribute(mark);memo.delete(el);marked.delete(el);
}
function dismiss(){root?.remove();root=null;}
function show(e,match,key){
 const {reason,advice}=match;
 const alertWindow=match.category===3;
 const now=Date.now();
 if(alertWindow&&root&&root._fdType!==3)dismiss();
 if((now<snooze&&!alertWindow)||root||(cooldown.get(key)||0)>now-120000)return;
 cooldown.set(key,now);
 if(cooldown.size>100)cooldown.delete(cooldown.keys().next().value);
 const host=document.createElement('div');
 host.setAttribute('data-fd13-ui','');host._fdType=match.category||0;host._source=e;
 host.style.cssText='all:initial!important;position:fixed!important;z-index:2147483647!important;bottom:14px!important;right:14px!important;max-width:calc(100vw - 28px)!important;width:348px!important;display:block!important;direction:ltr!important;';
 const shadow=host.attachShadow({mode:'closed'});
 const style=document.createElement('style');
 style.textContent='*{box-sizing:border-box}section{font:14px/1.45 system-ui,sans-serif;color:#142e38;background:#fff;border:1px solid #ead4ac;border-radius:16px;box-shadow:0 10px 40px #071d3633;padding:16px 18px;max-height:calc(100vh - 26px);overflow:auto;border-left:5px solid #e99128}small{font-size:11px;letter-spacing:1px;color:#86511b;font-weight:750}h2{font-size:17px;line-height:1.28;margin:10px 0 6px}p{margin:0 0 12px;color:#465b63}button{border:none;cursor:pointer;background:#10475a;color:white;font:600 13px system-ui;padding:9px 14px;border-radius:9px}button:hover{filter:brightness(1.13)}button.peek{display:block;color:#175567;background:transparent;padding:0 0 10px;text-decoration:underline;text-underline-offset:3px}.snippet{background:#fff5e3;color:#4c320c;border-radius:8px;padding:10px;font-size:13px;margin:0 0 12px;max-height:150px;overflow:auto;overflow-wrap:anywhere;user-select:text}button.close{float:right;color:#385866;background:#eef3f6;padding:2px 8px;font-size:17px}button.minor{background:#eef3f6;color:#214a58;margin-left:6px}@media(max-height:200px){section{padding:5px}p,small,button:not(.close){display:none}h2{font-size:13px}}';
 const box=document.createElement('section');box.setAttribute('role','alert');shadow.append(style,box);
 const part=(tag,text,fn,cls)=>{
  const item=document.createElement(tag);item.textContent=text;
  if(cls)item.className=cls;
  if(fn)item.addEventListener('click',fn);
  box.appendChild(item);return item;
 };
 part('button','×',()=>{snooze=Date.now()+15000;dismiss();},'close').setAttribute('aria-label','Закрыть');
 part('small','ФИНДОЗОР  /  ЕСТЬ РИСК');
 part('h2',reason);
 part('p',advice||'Проверьте условия и отправителя до перевода денег. Не сообщайте коды из банка.');
 const peek=part('button','Что сработало?',()=>{
   const state=sample.hidden;
   sample.hidden=!state;
   sample.textContent=state?match.excerpt:'';
   peek.textContent=state?'Скрыть текст':'Что сработало?';
   if(state)host._reading=true;
   else {host._reading=false;setTimeout(()=>{if(root===host&&!host._reading)dismiss();},13000);}
 },'peek');
 const sample=part('div','',null,'snippet');sample.hidden=true;
 part('button','Показать',()=>{scrollToPart(e);dismiss();});
 part('button','Скрыть',()=>{snooze=Date.now()+15000;dismiss();},'minor');
 root=host;document.documentElement.appendChild(host);
 // Display above page dialogs where the browser supports the top layer.
 if(typeof host.showPopover==='function'){
  host.style.cssText+='margin:0!important;left:auto!important;top:auto!important;padding:0!important;border:0!important;background:transparent!important;overflow:visible!important;';
  try{host.setAttribute('popover','manual');host.showPopover();}catch{host.removeAttribute('popover');}
 }
 setTimeout(()=>{if(root===host&&!host._reading)dismiss();},13000);
}
function evidence(parts,dialog){
 const groups=[];
 for(const p of parts){
   if(!groups.length||p.breakHere)groups.push([]);
   groups[groups.length-1].push(p);
 }
 for(const group of groups){
   const full=group.map(p=>p.t).join(' '),offset=group[0].start;
   for(let pos=0;pos<full.length;pos+=540){
     const sub=full.slice(pos,pos+720);
     let match=FinLocal.check(sub);
     if(match.risk){
       let selected=group.filter(p=>p.start<offset+pos+720&&p.end>offset+pos);
       let excerpt=sub;
       if(selected.length>1&&selected.length<=24&&!dialog){
         // Shorten the flagged text component by component. Keep the original
         // verdict category, and verify every shortened excerpt again.
         const same=r=>r.risk&&(r.category||0)===(match.category||0);
         const tryParts=xs=>{
           const s=xs.map(p=>p.t).join(' ');
           if(s.length<5||s.length>720)return false;
           const result=FinLocal.check(s);
           if(!same(result))return false;
           match=result;excerpt=s;selected=xs;return true;
         };
         for(const p of selected){if(tryParts([p]))break;}
         if(selected.length>1){
           while(selected.length>1&&tryParts(selected.slice(1))){}
           while(selected.length>1&&tryParts(selected.slice(0,-1))){}
         }
       }
       return {match,selected,excerpt};
     }
     if(pos+720>=full.length)break;
   }
 }
 return null;
}
function analyze(e){
 if(!e.isConnected||e.closest(media)||(ignore(e)&&!e.matches(dialogs))){clearMark(e);return;}
 if(e.childElementCount&&container(e)){memo.delete(e);clearMark(e);return;}
 if(!seen(e)){if(root?._source===e)dismiss();return;}
 if(getComputedStyle(e).visibility!=='visible'||getComputedStyle(e).opacity==='0'){clearMark(e);return;}
 if(!e.matches(dialogs)&&e.querySelector('form,input,textarea,select,[role="textbox"],[contenteditable]:not([contenteditable="false"])')){
   clearMark(e);
   // Do not aggregate editors and their values. Scan only separate text children.
   for(const p of e.querySelectorAll('p,h1,h2,h3,h4,li,blockquote,span,div')){
     if(!ignore(p)&&!p.querySelector('input,textarea,form,[contenteditable],[role="textbox"]')&&p.childElementCount<4&&p.textContent.length<1200)watch(p);
   }
   return;
 }
 const parts=copyParts(e),s=parts.map(p=>p.t).join(' ');
 const stable=parts.map(p=>(p.breakHere?'⏐':'')+p.t).join(' ').replace(/\b\d{1,2}:\d{2}\b/g,'<таймер>');
 const previous=marked.get(e);
 if(memo.get(e)===stable){
   if(!previous)return;
   // React can replace a node without changing its text or the countdown meaning.
   if(previous.nodes.length===parts.length&&parts.every((p,i)=>previous.nodes[i]===p.node)
     &&previous.ranges.every(r=>!r.collapsed)){updatePaint(e,previous);return;}
 }
 clearMark(e);memo.set(e,stable);
 if(s.length<5||s.length>12000||!/[а-яё]/i.test(s))return;
 checked++;
 const found=evidence(parts,e.matches(dialogs));
 if(!found)return;
 const {match,selected:active,excerpt}=found;
 const ranges=active.map(rangeFor).filter(r=>r.getClientRects().length);
 if(!ranges.length){memo.delete(e);return;}
 const fallback=new Set();
 if(tint){for(const r of ranges)tint.add(r);}
 else for(const {owner} of active){
   if(!owner.querySelector(media)&&!owner.closest(media)&&!owner.querySelector(secretFields)){
     owner.setAttribute('data-fd13-line','');fallback.add(owner);
   }
 }
 // The marker is for internal counting only, not for layout or painting.
 e.setAttribute(mark,'risk');
 const item={...match,excerpt,ranges,fallback,nodes:parts.map(p=>p.node),key:stable.slice(0,200),notified:false};
 marked.set(e,item);
 if(marked.size>180)clearMark(marked.keys().next().value);
 updatePaint(e,item);
}
function process(){
 timer=0;if(!on)return;
 const start=performance.now();let n=0;
 for(const el of pending){
   pending.delete(el);
   analyze(el);
   if(++n>=18||performance.now()-start>10)break;
 }
 for(const e of marked.keys())if(!e.isConnected){clearMark(e);memo.delete(e);}
 if(pending.size)timer=setTimeout(process,45);
}
function queue(el){if(!on||!el)return;pending.add(el);if(!timer)timer=setTimeout(process,42);}
const io=new IntersectionObserver(items=>{
 for(const x of items){if(x.isIntersecting)queue(x.target);else if(root?._source===x.target)dismiss();}
});
function watch(el){
 if(!el)return;
 if(!watched.has(el)){watched.add(el);io.observe(el);}
 else if(memo.has(el))queue(el);
}
function discover(parent){
 if(ignore(parent)&&!parent.closest(dialogs))return;
 if(parent===scope)for(const panel of parent.querySelectorAll(dialogs))watch(panel);
 if(parent!==scope)watch(choose(parent));
 const walk=document.createTreeWalker(parent,NodeFilter.SHOW_TEXT);
 let t;let size=0;
 while((t=walk.nextNode())){
   if(!/[а-яё0-9]/i.test(t.nodeValue))continue;
   if(++size>16000)break;
   watch(choose(t.parentElement));
 }
}
const mutation=new MutationObserver(changes=>{
 if(!on)return;
 const added=new Set(),changed=new Set();
 for(const x of changes){
   const owner=x.target.nodeType===3?x.target.parentElement:x.target;
   if(!owner)continue;
   if(x.type==='attributes'){
     for(let q=owner;q&&q!==scope;q=q.parentElement)if(marked.has(q))queue(q);
   }
   if(ignore(owner)&&!owner.closest(dialogs))continue;
   changed.add(owner);
   if(x.type==='attributes')added.add(owner);
   for(const n of x.addedNodes)if(n.nodeType===1)added.add(n);
 }
 for(const p of added)if(p.isConnected&&!added.has(p.parentElement))discover(p);
 for(const p of changed){
   if(!p.isConnected)continue;
   const e=choose(p);watch(e);
   if(e)queue(e);
   for(let q=p;q&&q!==scope;q=q.parentElement)if(watched.has(q)&&memo.has(q))queue(q);
 }
 if(marked.size)for(const e of marked.keys())if(!e.isConnected){clearMark(e);memo.delete(e);}
});
function reset(){
 mutation.disconnect();io.disconnect();clearTimeout(viewportTimer);viewportTimer=0;clearTimeout(timer);timer=0;pending.clear();
 for(const el of marked.keys())clearMark(el);
 watched=new WeakSet();memo=new WeakMap();dismiss();
 checked=0;cooldown.clear();snooze=0;
}
function enable(value){
 reset();on=value;
 if(on){discover(scope);mutation.observe(scope,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['hidden','aria-hidden','open','role','aria-modal']});}
}
if(api&&!demo){
 api.runtime.onMessage.addListener((req,from,reply)=>{
   if(inFrame||!req||req.app!=='fd13')return;
   if(req.cmd==='rescan'&&on)enable(true);
   const live=Array.from(marked.keys()).filter(e=>e.isConnected&&e.hasAttribute(mark));
   if(live.length>1)live.sort((a,b)=>Number(visiblePart(marked.get(b).ranges))-Number(visiblePart(marked.get(a).ranges)));
   if(req.cmd==='snippet'){
     const first=live.length?marked.get(live[0]):null;
     reply({text:first?.excerpt||'',reason:first?.reason||''});return;
   }
   if(req.cmd==='focus'&&live.length)scrollToPart(live[0]);
   reply({on,checked,risk:live.length,last:live.length?marked.get(live[0]).reason:'',tip:live.length?marked.get(live[0]).advice||'':''});
 });
 api.storage.onChanged.addListener((delta,area)=>{if(area==='local'&&delta.enabled)enable(delta.enabled.newValue!==false);});
 api.storage.local.get({enabled:true}).then(r=>enable(r.enabled!==false));
}else enable(true);
})();
