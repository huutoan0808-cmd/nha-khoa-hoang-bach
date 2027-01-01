/* TAB KPI: chọn được tháng cũ; doanh thu và thưởng/phạt đi theo tháng đã chọn. */
const fs=require('fs'), vm=require('vm'), path=require('path');
const G=path.join(__dirname,'..');
const ctx={console,Date,JSON,Math,Set,Map,String,Object,Array,parseInt,parseFloat,isNaN,RegExp,
  document:{addEventListener(){},querySelector(){return null;},querySelectorAll(){return [];},getElementById(){return null;}},
  navigator:{userAgent:'node'},localStorage:{getItem(){return null;},setItem(){},removeItem(){}},
  location:{href:'http://x/'},setTimeout:()=>0,clearTimeout,setInterval:()=>0,clearInterval};
ctx.window=ctx;ctx.globalThis=ctx;ctx.self=ctx;
vm.createContext(ctx);
const nap=f=>vm.runInContext(fs.readFileSync(path.join(G,f),'utf8'),ctx,{filename:f});
nap('config.js'); nap('banglab.js');
let loi=''; try{ nap('app.js'); }catch(e){ loi=e.message; }
const J=x=>vm.runInContext(x,ctx);
let hong=0;
const kiem=(t,ok)=>{if(!ok)hong++;console.log((ok?'DAT  ':'HONG ')+t);};
try{
const nay=J('monthOf(todayISO())');
const [y,m]=nay.split('-').map(Number);
const truoc=m===1?(y-1)+'-12':y+'-'+String(m-1).padStart(2,'0');
ctx.__n=nay;ctx.__t=truoc;
J(`Perm.can=()=>true;Perm.only=(q,x)=>x;
  db.staff=[{id:'s1',name:'BS Thu',kpiTarget:1000000,active:true},{id:'s2',name:'BS Nghi',kpiTarget:1000000,active:false}];
  db.customers=[];db.treatments=[];
  db.receipts=[{id:'r1',date:__n+'-01',doctorId:'s1',amount:200000},{id:'r2',date:__t+'-05',doctorId:'s1',amount:700000},{id:'r3',date:__t+'-06',doctorId:'s2',amount:300000}];
  db.bonuses=[{id:'b1',date:__n+'-01',staffId:'s1',amount:11000,reason:'LYDO-NAY'},{id:'b2',date:__t+'-05',staffId:'s1',amount:22000,reason:'LYDO-CU'}];
  App.state.hrTab='kpi';`);
const ve=th=>{ctx.__v=th;return J('App.state.kpiThang=__v;SCREENS.hr()');};
let x=ve(undefined);
kiem('mac dinh thang nay',x.includes('· 20%')&&x.includes('LYDO-NAY')&&!x.includes('LYDO-CU')&&!x.includes('BS Nghi'));
kiem('thang nay co nut Them',x.includes('HR.bonusForm()'));
kiem('co o chon thang',x.includes('type="month" value="'+nay+'" max="'+nay+'"'));
x=ve(truoc);
kiem('thang truoc: doanh thu, thuong phat dung thang',x.includes('· 70%')&&x.includes('LYDO-CU')&&!x.includes('LYDO-NAY'));
kiem('nguoi da nghi van hien o thang con doanh thu',x.includes('BS Nghi'));
kiem('thang truoc: giau nut Them',!x.includes('HR.bonusForm()'));
kiem('xoa trong thi ve thang nay',ve('').includes('LYDO-NAY'));
}catch(e){hong++;console.log('HONG '+e.stack.split('\n').slice(0,4).join('\n')+' | nap: '+loi);}
console.log(hong?'\nHONG '+hong:'\nTAT CA DAT');process.exit(hong?1:0);
