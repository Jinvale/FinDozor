const lab=document.getElementById('fd-lab');
function addPost(s){
 if(!s.trim())return;
 const post=document.createElement('article');
 post.textContent=s;lab.prepend(post);post.scrollIntoView({block:'center'});
 const r=FinLocal.check(s);
 document.getElementById('verdict').textContent=(r.risk?'Есть риск. ':'')+r.reason+'.'+(r.advice?'\n'+r.advice:'');
}
const offers={"sys": "ВНИМАНИЕ! На вашем устройстве обнаружено (3) вируса! Ваши пароли и банковские приложения под угрозой. Срочно обновите браузер или запустите бесплатную проверку, иначе система будет заблокирована через 01:59", "ben": "Срочно! Выплата до 78 500 ₽ положена всем рождённым с 1965 по 2003 год Указ подписан вчера вечером. Проверьте свой СНИЛС или номер карты в едином реестре, чтобы забрать деньги до конца месяца. Осталось 14 мест", "task": "Удалённая подработка: ставьте лайки товарам и получайте от 6 500 ₽ за смену"};
for(const [id,t] of Object.entries(offers))document.getElementById(id).onclick=()=>addPost(t);
document.getElementById('push').onclick=()=>addPost(document.getElementById('own').value);
