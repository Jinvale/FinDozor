/* Minimal simulated browser: exercise real model, DOM callbacks and extension switch. */
const assert=require("node:assert/strict");
const fs=require("node:fs");
let mut,enable,listen,observer;
class El{
 constructor(tag,text=''){this.tag=tag;this.nodeType=1;this.content=text;this.children=[];this.attrs={};this.style={};this.isConnected=true;}
 append(...nodes){for(const node of nodes){node.parentElement=this;this.children.push(node)}}
 appendChild(n){this.append(n);return n}
 addEventListener(k,fn){this[k]=fn}
 remove(){this.isConnected=false}
 setAttribute(k,v){this.attrs[k]=v}
 removeAttribute(k){delete this.attrs[k]}
 hasAttribute(k){return k in this.attrs}
 matches(sel){return sel.split(',').includes(this.tag)||sel==='[data-fd13-ui]'&&this.hasAttribute("data-fd13-ui")}
 closest(sel){return this.matches(sel)?this:this.parentElement?.closest(sel)||null}
 querySelectorAll(sel){return this.children.flatMap(e=>[...(e.matches(sel)?[e]:[]),...e.querySelectorAll(sel)])}
 querySelector(sel){return this.querySelectorAll(sel)[0]}
 attachShadow(){return this.shadow=new El('shadow')}
 getClientRects(){return [this.getBoundingClientRect()]}
 getBoundingClientRect(){return {width:200,height:40,top:15,left:20,bottom:55,right:220}}
 get childElementCount(){return this.children.length}
 get innerText(){return [this.content,...this.children.map(n=>n.innerText)].join(" ")}
 get textContent(){return this.innerText}
 set textContent(s){this.content=s}
 texts(){return [...(this.content?[{nodeType:3,nodeValue:this.content,parentElement:this}]:[]),...this.children.flatMap(n=>n.texts())]}
}
const root=new El('html'),body=new El('body');root.append(body);
function article(text){let n=new El('article',text);body.append(n);return n}
const risk=article('Зарегестрируйся и получи до 1000000'),ok=article('Дом мечты от 17 млн в 20 мин от м.Аннино по ш. М2 Крым'),good=article('Роскошный Чан Фурако – продуман до мелочей!');
const post=article(''),part1=new El('h2','Зарегистрируйтесь прямо сейчас'),part2=new El('p','и получите до 1 000 000 ₽');post.append(part1,part2);
const sensitive=new El('textarea',risk.content);body.append(sensitive);
const field=new El('input',risk.content);body.append(field);
const registry=new Map(), listeners={};
const modern=!process.argv.includes('--fallback');
const paints=()=>Array.from(registry.get('findozor13-copy')||[]).map(r=>r.startContainer.parentElement);
if(modern)Object.assign(globalThis,{CSS:{highlights:registry},Highlight:class extends Set{}});
Object.assign(globalThis,{
 addEventListener:(k,fn)=>listeners[k]=fn,
 window:globalThis,top:globalThis,innerWidth:1000,innerHeight:800,location:{protocol:'https:'},
 chrome:{runtime:{id:'localtest',onMessage:{addListener:cb=>listen=cb}},storage:{local:{get:async()=>({enabled:true})},onChanged:{addListener:cb=>enable=v=>cb({enabled:{newValue:v}},'local')}}},
 document:{body,createRange:()=>({
 selectNodeContents(node){assert.equal(node.nodeType,3);this.startContainer=node},
 getClientRects(){return this.startContainer.parentElement.getClientRects()}
 }),documentElement:root,createElement:t=>new El(t),createTreeWalker:e=>{let it=e.texts()[Symbol.iterator]();return{nextNode:()=>it.next().value}}},
 NodeFilter:{SHOW_TEXT:4},getComputedStyle:n=>({opacity:'1',visibility:'visible',backgroundImage:n.bg||'none'}),
 MutationObserver:class {constructor(cb){mut=cb}observe(){}disconnect(){}},
 IntersectionObserver:class {constructor(cb){observer=cb}observe(target){observer([{target,isIntersecting:true}])}disconnect(){}}
});
const getStats=()=>new Promise(resolve=>listen({app:'fd13',cmd:'stats'},{},resolve));
const delay=(ms=520)=>new Promise(r=>setTimeout(r,ms));
const marked=e=>e.hasAttribute('data-fd13-mark');
(async()=>{
 const manifest=JSON.parse(fs.readFileSync("../FinDozor/manifest.json"));
 for(let script of manifest.content_scripts[0].js)require('../FinDozor/'+script);
 for(let i=0;i<50&&!marked(post);i++)await delay(100);
 assert(marked(risk));assert(marked(post));assert(!marked(ok)&&!marked(good)&&!marked(sensitive)&&!marked(field));
 assert(root.children.some(e=>e.hasAttribute('data-fd13-ui')&&e.shadow));
 console.log("initial / separate headings / exclusions / toast",await getStats());
 const toast=root.children.find(x=>x.isConnected&&x.hasAttribute('data-fd13-ui'));
 const buttons=toast.shadow.children[1].children;
 const btn=buttons.find(x=>x.content==='Что сработало?'),show=buttons.find(x=>x.className==='snippet');
 assert(btn&&show&&show.hidden);btn.click();
 assert(!show.hidden&&show.textContent===risk.content);
 btn.click();assert(show.hidden&&!show.textContent);
 const sample=await new Promise(r=>listen({app:'fd13',cmd:'snippet'},{},r));
 assert.equal(sample.text,risk.content);
 console.log('Show exact excerpt on demand, then hide: OK');
 const next=article('Уютный дом у леса. Для брони пришлите менеджеру код из СМС от банка.');
 mut([{target:body,addedNodes:[next]}]);await delay();assert(marked(next));
 next.content='Курсы рисования с нуля';mut([{target:next.texts()[0],addedNodes:[]}]);await delay();assert(!marked(next));
 console.log("new post and text change OK");
 const samples=require('./user.json');
 const win=new El('dialog'),title=new El('h2',samples[3]),desc=new El('p',samples[4]),edit=new El('input','');
 win.append(title,desc,edit);body.append(win);
 mut([{target:body,addedNodes:[win]}]);await delay();assert(marked(win));
 const msg=root.children.filter(e=>e.isConnected&&e.hasAttribute('data-fd13-ui')).pop();
 assert(msg.shadow.children[1].innerText.includes('настройки безопасности'));
 assert(!marked(edit));
 desc.content='Ваша система будет заблокирована через 01:58';
 mut([{target:desc.texts()[0],addedNodes:[]}]);await delay();assert(marked(win));
 title.content='Дополнительная информация';desc.content='Для завершения установки обновлений перезапустите браузер.';
 edit.content=samples[3];
 mut([{target:desc.texts()[0],addedNodes:[]}]);await delay();assert(!marked(win));
 const job=article(samples[2]),pay=article(samples[0]+' '+samples[1]);
 mut([{target:body,addedNodes:[job,pay]}]);await delay();assert(marked(job)&&marked(pay));
 console.log('dialog, advice, field exclusion, timer, inserted ads OK');
 const ordinary=require('./ordinary.json');
 const posts=ordinary.map(t=>{const el=article(t);el.append(new El('span','Поделиться'),new El('button','Перевести'),new El('span','100000 просмотров'),new El('span','Подписаться'));return el;});
 const split=new El('div'),one=new El('a','Регистрируйтесь на фестиваль'),two=new El('a','Подарок от команды: получите 100000'),bad=new El('a',risk.content);
 split.append(one,two,bad);body.append(split);
 const mixed=article(ordinary[4]); mixed.append(new El('p','Для брони пришлите код из СМС от банка'));
 const recipe=article('Сливки 33% — 500 г. За час до готовности заморозьте миску');
 const feed=new El('div');feed.append(new El('article',ordinary[1]),new El('article',samples[3]));body.append(feed);
 mut([{target:body,addedNodes:[...posts,split,mixed,recipe,feed]}]);
 await delay(1100);
 assert(posts.every(n=>!marked(n)));assert(!marked(recipe)&&marked(mixed));
 assert(!marked(feed)&&!marked(feed.children[0])&&marked(feed.children[1]));
 assert(!marked(split)&&!marked(one)&&!marked(two)&&marked(bad));
 console.log('5 UI examples, recipe, mixed ad, sibling links and nested cards OK');
 const samples12=require('./feed.json');
 const posts12=samples12.map(t=>{
   const el=article(''),link=new El('a',t),pic=new El('img');
   pic.setAttribute('alt',risk.content);pic.setAttribute('title',samples[3]);
   el.append(pic,link,new El('span','Подписаться'),new El('button','Перевести'));
   return el;
 });
 const imageOnly=article(''),pic=new El('img'),figure=new El('figure'),cap=new El('figcaption',samples[3]);
 pic.setAttribute('alt',risk.content);figure.append(pic,cap);
 const back=new El('div',samples[0]);back.bg='url(example.jpg)';
 imageOnly.append(figure,new El('picture',samples[1]),new El('svg',risk.content),new El('canvas',risk.content),new El('[role="img"]',risk.content),back);
 const mixed12=article(''),pic2=new El('img'),details=new El('p','Чтобы получить приз, пришлите нам код из СМС от банка.');
 const verse=new El('span','Красивые фотографии зимнего леса');
 mixed12.append(pic2,verse,details);
 const raw=article(risk.content);raw.append(new El('img'));
 const before=(await getStats()).risk;
 mut([{target:body,addedNodes:[...posts12,imageOnly,mixed12,raw]}]);
 await delay(1100);
 assert(posts12.every(el=>!marked(el)));
 assert(!marked(imageOnly)&&!marked(figure)&&!marked(cap)&&!marked(pic)&&!marked(pic2));
 assert(marked(mixed12)&&marked(raw));assert.equal((await getStats()).risk,before+2);
 if(modern){
   assert(paints().includes(details)&&paints().includes(raw));
   for(const node of [imageOnly,figure,cap,pic,pic2,verse,mixed12,back])assert(!paints().includes(node));
 }else{
   assert(details.hasAttribute('data-fd13-line'));
   for(const node of [imageOnly,figure,cap,pic,pic2,verse,mixed12,back,raw])assert(!node.hasAttribute('data-fd13-line'));
 }
 details.content='Домашняя выпечка. Вкусный рецепт выходного дня';
 mut([{target:details.texts()[0],addedNodes:[]}]);await delay();
 assert(!marked(mixed12)&&!paints().includes(details)&&!details.hasAttribute('data-fd13-line'));
 console.log('media exclusions, text next to photo, article and SKU, cleanup OK',modern?'ranges':'fallback');
 const h=require('./headlines.json');
 const posts13=h.map(t=>{
   const el=article('');
   el.append(new El('a',t),new El('button','Подписаться'),new El('button','29 тыс.'),new El('span','Получается всегда!'));
   return el;
 });
 const join=article('');
 const healthy=new El('span',h[1]),first=new El('span','Зарегистрируйтесь прямо сейчас'),second=new El('strong','и получите до 1 000 000 ₽');
 join.append(healthy,first,second);
 const adjacent=article('');
 const nice=new El('a',h[3]),cta=new El('a','Получите 75000 рублей за регистрацию');
 adjacent.append(nice,cta);
 const story=article('');story.append(new El('span',h[2]),new El('button','12000'),new El('span','Подарок к празднику'));
 mut([{target:body,addedNodes:[...posts13,join,adjacent,story]}]);
 await delay(700);
 assert(posts13.every(x=>!marked(x)));assert(!marked(story));assert(marked(join));assert(marked(cta));
 const lit=x=>modern?paints().includes(x):x.hasAttribute('data-fd13-line');
 assert(lit(first)&&lit(second)&&!lit(healthy)&&!lit(nice)&&lit(cta));
 console.log('Culinary cards, counters, split reward alongside food and separate links: OK');
 enable(false);await delay();assert(!marked(risk)&&!(await getStats()).on);
 assert(!paints().length);enable(true);await delay();assert(marked(risk));
 console.log('pause, resume OK');process.exit(0);
})().catch(err=>{console.error(err);process.exit(1)});
