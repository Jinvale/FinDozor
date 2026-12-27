/* Local inference only. Generated functions below are translations of detector.py. */
(() => {
"use strict";
const map = Object.fromEntries(Array.from("acekopxymthb",(x,i)=>[x,"асекорхумтнв"[i]]));
function normalize(text){
 return String(text).normalize("NFKC").toLowerCase().replace(/ё/g,"е")
  .replace(/[\u200b-\u200f\ufeff\u00ad]/g,"")
  .replace(/(?<![\p{L}\p{N}_])(?:арт(?:икул)?\.?|sku|код товара|идентификатор товара|id товара|номер модели|wb|вб|ozon|озон)(?:\s+(?:на\s+)?(?:wb|вб|вайлдберриз|wildberries|ozon|озон|маркетплейсе))?[\s:№#–—-]{0,9}\d{5,14}(?!\d)(?!\s*(?:₽|руб|тыс|доллар|евро))/gu," товар ")
  .replace(/https?:\/\/[^\s<>]+/gu," ссылка ")
  .replace(/(?<![\p{L}\p{N}_])[а-яa-z0-9]+(?![\p{L}\p{N}_])/gu,w=>!/^\d+(?:к|тыс|млн|руб|рублей|кк|тысяч)$/.test(w)&&/[а-я]/.test(w)?w.replace(/[acekopxymthb]/g,x=>map[x]).replace(/(?<=[а-я])0|0(?=[а-я])/g,"о"):w)
  .replace(/(?<=\d)[оo](?=\s*%)/g,"0").replace(/(?<=\d)[,.](?=\d)/g,".")
  .replace(/(?<=\d)\s+(?=\d{3}(?![\p{L}\p{N}_]))/gu,"")
  .replace(/рег[ие]стр[аи]ц/g,"регистрац").replace(/рег[ие]стрир/g,"регистрир")
  .replace(/(?<=\d)[.,](?=\d{3}(?:[.,]\d{3})*(?!\d))/g,"")
  .trim().replace(/\s+/g," ");
}
let weights;
function getWeights(){
 if(weights)return weights;
 const q=globalThis.loadFinWeights();
 q.d=q.d.map(b=>new Float32Array(Uint8Array.from(atob(b),c=>c.charCodeAt(0)).buffer));
 weights=q;return q;
}
function vector(s,features,w){
 const entries=[];
 for(let kind=0;kind<2;kind++){
  const counts=new Map(), voc=w.v[kind], idf=w.d[kind];
  const add=token=>{const i=voc[token];if(typeof i==='number') counts.set(i,(counts.get(i)||0)+1);};
  if(!kind){
   const words=s.match(/[\p{L}\p{N}_]{2,}/gu)||[];
   words.forEach((v,i)=>{add(v);if(i)add(words[i-1]+' '+v);});
  }else{
   for(let raw of s.split(' ')){
    const tok=Array.from(' '+raw+' ');
    for(let n=3;n<=5;n++){
     for(let i=0;i<=Math.max(0,tok.length-n);i++) add(tok.slice(i,i+n).join(''));
     if(tok.length<=n)break;
    }
   }
  }
  let norm=0;
  for(let [i,num] of counts){let v=(1+Math.log(num))*idf[i];counts.set(i,v);norm+=v*v;}
  norm=Math.sqrt(norm)||1;
  for(let [i,num] of counts) entries.push([(kind?w.d[0].length:0)+i,.65*num/norm]);
 }
 const scale=[...Array(12).fill(.32),...Array(12).fill(.39),...Array(12).fill(.64),.75,.48,.48,.48,.48,.42,.34,.34,.34,.34,.95,.28,.28,.28,.4,.4];
 if(features.length!==scale.length) throw Error("Несовместимые признаки");
 features.forEach((v,i)=>{if(v)entries.push([w.d[0].length+w.d[1].length+i,scale[i]]);});
 return entries;
}
function score(s,f,w){
 const x=vector(s,f,w);let result=0;
 for(let a=2;a<20;a+=6){
  const [u,b,h,c,y,t]=w.d.slice(a,a+6);
  const mid=Array.from(b);
  for(const [i,v] of x)for(let j=0;j<24;j++)mid[j]+=v*u[i*24+j];
  let z=t[0];
  for(let k=0;k<8;k++){
   let l=c[k];
   for(let j=0;j<24;j++)l+=Math.max(0,mid[j])*h[j*8+k];
   z+=Math.max(0,l)*y[k];
  }
  result+=1/(1+Math.exp(-z));
 }
 return result/3;
}
const why=[
"Высокая доходность за короткий срок","Обещание быстро увеличить сумму","Обещание гарантированного заработка",
"Выплаты за привлечение участников","Признаки многоуровневых выплат","Доплата до получения денег",
"Перевод на частные реквизиты","Давление при переводе денег","Неясные условия вложений",
"Трудоустройство с вложением денег","Запрос кода или платёжных данных","Перевод на «защищённый» счёт"];
const scenarioTips=[
 null,
 {reason:'Сомнительная выплата',advice:'Не вводите СНИЛС или данные карты по ссылке из объявления. Откройте официальный сайт ведомства самостоятельно.'},
 {reason:'Подработка за простые задания',advice:'Не переводите деньги для получения заданий, выкупа товаров или вывода заработка.'},
 {reason:'Возможно, поддельное системное окно',advice:'Это текст сайта, а не результат проверки устройства. Не нажимайте кнопки в этом окне. Откройте настройки безопасности самостоятельно.'},
 {reason:'Просьба о переводе на «защищённый» счёт',advice:'Не переводите деньги по такому указанию. Свяжитесь с банком самостоятельно.'}
];
function extraDecision(s){
 const f=scenario(s);
 const [info,urgent,scarce,amount,receive,benefit,mass,born,official,sensitive,solicit,harvest,univ,rush,social,job,paid,tasks,gig,shop,role,easy,bug,computer,found,count,danger,timer,loss,update,support,clean,infection,forced,call,neutral]=f;
 const a=harvest||univ||rush||(benefit&&(born||mass||sensitive||(official&&solicit)))||(sensitive&&official&&scarce);
 const b=easy||(social&&!role&&(job||paid)&&(tasks||gig||shop||amount));
 const c=infection||forced||call||(!clean&&((bug&&(found||danger||urgent)&&(computer||count||update))||(computer&&urgent&&timer&&update)));
 if(!c&&transfer_request(s))return 4;
 if(!c&&unrelated(s))return 0;
 if(info&&(bug||support||social||benefit||born||sensitive)&&!context(s)[1])return 0;
 if(!(a||b||c)){
   if((neutral||(clean&&(bug||support||computer)))&&!context(s).slice(1,6).some(Boolean))return 0;
   return -1;
 }
 const [w,bias,v,y]=globalThis.fdAux;
 const z=y.slice();
 for(let j=0;j<bias.length;j++){
  let h=bias[j];
  for(let i=0;i<f.length;i++)if(f[i])h+=w[i][j];
  for(let i=0;i<4;i++)z[i]+=Math.max(0,h)*v[j][i];
 }
 const p=z.map(t=>Math.exp(t-Math.max(...z))), total=p.reduce((a,b)=>a+b,0);
 for(const [i,candidate,strong] of [[3,c,infection||forced||call],[1,a,harvest||univ||rush],[2,b,easy]]){
  if(candidate&&(strong||p[i]/total>=.5))return i;
 }
 return -1;
}

function check(text){
 const s=normalize(text);
 if((s.match(/[а-я]/g)||[]).length<5)return {risk:false,empty:true,score:0,reason:"Недостаточно текста на русском языке"};
 const cat=extraDecision(s);
 if(cat>0)return {risk:true,score:1,category:cat,...scenarioTips[cat]};
 if(cat===0)return {risk:false,score:0,reason:'Явных признаков риска в тексте нет'};
 if(windfall(s)[0])return {risk:true,score:1,reason:"Крупная сумма за простое действие"};
 const clear="Явных признаков риска в тексте нет";
 if(!context(s)[0]||!grounded(s))return {risk:false,score:0,reason:clear};
 const f=signals(s),w=getWeights(),p=score(s,f,w),risk=p>=w.cut;
 const key=[10,11,0,1,3,4,5,6,7,9,2,8].find(i=>f[i]);
 return {score:p,risk,reason:risk?(why[key]||"Текст похож на рискованное предложение"):clear};
}
globalThis.FinLocal={check,normalize};
