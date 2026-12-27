const assert=require("node:assert/strict");
const ui={},get=id=>ui[id]??={hidden:true,checked:true};
const events=[];
global.document={getElementById:get};
global.setInterval=()=>{};
global.chrome={runtime:{id:'test'},storage:{local:{get:async()=>({enabled:true})}},tabs:{
 query:async()=>[{id:123}],
 sendMessage:async(id,req)=>{
   assert.equal(req.app,'fd13');events.push(req.cmd);
   if(req.cmd==='stats')return{on:true,checked:4,risk:1,last:'Сигнал'};
   if(req.cmd==='snippet')return{text:'Учебный пример <img>',reason:'Сигнал'};
 }
}};
require('../FinDozor/popup.js');
setImmediate(async()=>{
 assert.deepEqual(events,['stats']);assert.equal(get('explain').hidden,false);
 await get('explain').onclick();
 assert.deepEqual(events,['stats','snippet']);
 assert.equal(get('snippet').textContent,'Сигнал\n«Учебный пример <img>»');
 assert(!get('snippet').hidden);
 await get('explain').onclick();assert(get('snippet').hidden);assert(!get('snippet').textContent);
 console.log('Popup: snippet fetched only on demand, shown as plain text, cleared OK');
});
