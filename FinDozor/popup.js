'use strict';
const el=id=>document.getElementById(id);
const api=globalThis.browser?.runtime?.id?globalThis.browser:globalThis.chrome;
async function tab(cmd){
 const [active]=await api.tabs.query({currentWindow:true,active:true});
 if(!active?.id)throw Error('no tab');
 return api.tabs.sendMessage(active.id,{app:'fd13',cmd},{frameId:0});
}
function hide(){
 el('snippet').textContent='';el('snippet').hidden=true;el('explain').textContent='Что сработало?';
}
el('explain').onclick=async()=>{
 if(!el('snippet').hidden){hide();return;}
 try{
  const {text,reason}=await tab('snippet');
  if(!text){hide();return;}
  el('snippet').textContent=reason+'\n«'+text+'»';
  el('snippet').hidden=false;el('explain').textContent='Скрыть текст';
 }catch{hide();}
};
async function status(){
 const enabled=el('enabled').checked;
 el('focus').hidden=true;el('rescan').hidden=!enabled;el('status').className='';
 if(!enabled){el('explain').hidden=true;hide();el('status').textContent='Автопроверка приостановлена во всех вкладках.';return;}
 try{
  const res=await tab('stats');
  if(!res?.on)throw Error('inactive');
  el('explain').hidden=!res.risk;if(!res.risk)hide();el('focus').hidden=!res.risk;el('status').className=res.risk?'risk':'';
  el('status').textContent='Проверено блоков на странице: '+res.checked+'\n'+(res.risk?'Выделено: '+res.risk+'. '+res.last+(res.tip?'\n'+res.tip:''):res.checked?'Нет отмеченных блоков.':'Пока нет проверенных текстов.');
 }catch{
  el('status').textContent='Открой обычный сайт и обнови страницу. Если проверка не появилась, разреши расширению доступ к сайту.';
  el('rescan').hidden=true;el('explain').hidden=true;hide();
 }
}
el('enabled').onchange=async()=>{await api.storage.local.set({enabled:el('enabled').checked});setTimeout(status,200);};
el('rescan').onclick=async()=>{try{await tab('rescan');}catch{}setTimeout(status,400);};
el('focus').onclick=async()=>{try{await tab('focus');window.close();}catch{status();}};
el('run').onclick=()=>{
 const answer=el('answer'),s=el('text').value.trim(),r=FinLocal.check(s);
 answer.hidden=false;answer.className=r.risk?'risk':'';
 answer.textContent=r.risk?'Есть признаки риска\n'+r.reason+'.\n'+(r.advice||'Проверьте условия и не передавайте банковские коды.'):r.reason+'.';
};
el('text').oninput=()=>{el('answer').hidden=true;};
api.storage.local.get({enabled:true}).then(r=>{el('enabled').checked=r.enabled!==false;status();});
setInterval(status,2400);
