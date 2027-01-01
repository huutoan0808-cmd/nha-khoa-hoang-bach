/* TAB HOA HỒNG: chọn được tháng cũ, mọi con số và bảng chi tiết đi theo tháng đã chọn. */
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
  db.staff=[{id:'s1',name:'BS Thu',role:'Bác sĩ điều trị',active:true}];
  db.customers=[];db.treatments=[];db.receipts=[];db.bonuses=[];
  QT.congThang=(th,id)=>th===__t?[{tien:123000},{tien:1000}]:[];
  QT.bangThang=th=>'CHITIET-'+th;
  App.state.hrTab='commission';`);
const ve=th=>{ctx.__v=th;return J('App.state.hhThang=__v;SCREENS.hr()');};
const ten=t=>t.slice(5)+'/'+t.slice(0,4);
let x=ve(undefined);
kiem('mac dinh la thang nay',x.includes('Tổng hoa hồng tháng '+ten(nay))&&x.includes('CHITIET-'+nay)&&!x.includes('124.000'));
kiem('co o chon thang',x.includes('type="month" value="'+nay+'" max="'+nay+'"'));
x=ve(truoc);
kiem('chon thang truoc: tieu de, chi tiet',x.includes('Tổng hoa hồng tháng '+ten(truoc))&&x.includes('CHITIET-'+truoc)&&!x.includes('CHITIET-'+nay));
kiem('chon thang truoc: tien ca hai cot',(x.match(/124\.000/g)||[]).length===2);
kiem('o thang giu dung thang da chon',x.includes('type="month" value="'+truoc+'"'));
kiem('xoa trong thi ve thang nay',ve('').includes('CHITIET-'+nay));
}catch(e){hong++;console.log('HONG '+e.stack.split('\n').slice(0,4).join('\n')+' | nap: '+loi);}
console.log(hong?'\nHONG '+hong:'\nTAT CA DAT');process.exit(hong?1:0);
