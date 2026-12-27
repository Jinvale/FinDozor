require('../FinDozor/weights.js');require('../FinDozor/engine.js');
const tests=require('./test.json');let worst=0,err=0,n=0;
for(const [text,p] of tests){
 const res=FinLocal.check(text);
 worst=Math.max(worst,Math.abs(p-res.score));
 if(Math.abs(p-res.score)>0.0001){n++;if(n<5)console.log(text,p,res);}
 if(res.risk!==(p>=.5))err++;
}
console.log({worst,err,n,cases:tests.length});

if(err>0 || !Number.isFinite(worst)) process.exitCode=1;
