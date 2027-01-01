/* Ô KIỂU THÁO LẮP: có Sửa hàm tháo lắp, tự chọn theo tên, và lưu lại một ca cũ thì
   không được đổi bộ công đoạn (đổi là mất tick, mất tiền công). */
const fs=require('fs'), vm=require('vm'), path=require('path');
const G=path.join(__dirname,'..');
const ctx={console,Date,JSON,Math,Set,Map,String,Object,Array,parseInt,parseFloat,isNaN,RegExp,
  document:{addEventListener(){},querySelector(){return null;},querySelectorAll(){return [];},getElementById(){return null;}},
  navigator:{userAgent:'node'},localStorage:{getItem(){return null;},setItem(){},removeItem(){}},
  location:{href:'http://x/'},setTimeout:()=>0,clearTimeout,setInterval:()=>0,clearInterval,
  FormData:class{constructor(f){this.f=f;}entries(){return Object.entries(this.f);}}};
ctx.window=ctx;ctx.globalThis=ctx;ctx.self=ctx;
vm.createContext(ctx);
const nap=f=>vm.runInContext(fs.readFileSync(path.join(G,f),'utf8'),ctx,{filename:f});
nap('config.js'); nap('banglab.js');
let loi=''; try{ nap('app.js'); }catch(e){ loi=e.message; }
const J=x=>vm.runInContext(x,ctx);
let hong=0;
const kiem=(t,a,b)=>{const ok=JSON.stringify(a)===JSON.stringify(b);if(!ok)hong++;
  console.log((ok?'DAT  ':'HONG ')+t+(ok?'':'   — ra '+JSON.stringify(a)+', can '+JSON.stringify(b)));};
try{
J(`App.toast=()=>{};App.closeModal=()=>{};App.render=()=>{};
  if(typeof Sync!=='undefined'){Sync.push=()=>{};}
  db.customers=[{id:'k1',name:'Thu',teeth:{},teethKH:{}}];db.treatments=[];
  db.quyTrinh=[
   {id:'qt_tlban',ten:'Tháo lắp bán hàm',nhom:[],dv:['Hàm khung Titan'],buoc:[{b:'a'}]},
   {id:'qt_tltoan',ten:'Tháo lắp toàn hàm',nhom:['Phục hình tháo lắp'],dv:[],buoc:[{b:'t'}]},
   {id:'qt_suaham',ten:'Sửa hàm tháo lắp',nhom:[],dv:['Đệm hàm','Lưới'],buoc:[{b:'sh_giao'}]},
   {id:'qt_khac',ten:'Bộ khác',nhom:[],dv:['Hàm lạ'],buoc:[{b:'x'}]}];
  App.state.treatCust='k1';`);
const G1='Phục hình tháo lắp';
const html=t=>{ctx.__t=t;return J("QT.chonKieuHam(__t,'','kieuHam')");};
const chon=h=>{const m=h.match(/<option value="([^"]*)" selected/);return m?m[1]:(h.match(/<option value="([^"]*)"/)||[])[1];};
const nhan=h=>[...h.matchAll(/>([^<>]+)<\/option>/g)].map(x=>x[1]);
kiem('o chon du 3 kieu',nhan(html({})),['Tháo lắp bán hàm','Tháo lắp toàn hàm','Sửa hàm tháo lắp']);
const ten=n=>{ctx.__n=n;return J('QT.kieuHamTheoTen(__n)');};
for(const n of ['Gắn lại răng rơi','Sửa hàm','Vá hàm','Thêm móc','Móc dẻo','Lưới','Ron','Mắc cài bi','Chốt bi']) kiem('phu kien: '+n,ten(n),'qt_suaham');
for(const n of ['Gắn lại răng toàn sứ','Gắn lại răng sứ kim loại']) kiem('rang su khong lan: '+n,ten(n),'');
kiem('ham khung',ten('Hàm khung Titan'),'qt_tlban');
kiem('ham khung co moc van la ban ham',ten('Hàm khung móc đúc'),'qt_tlban');
kiem('toan ham',ten('Tháo lắp toàn hàm Mỹ'),'qt_tltoan');
kiem('khong ro thi rong',ten('Răng nhựa Crom'),'');
const sua=(t,doi)=>{ctx.__t=t;ctx.__d={name:t.name,group:t.group,donGia:'300000',sl:'1',tooth:'',kieuHam:chon(html(t)),...doi};
  J('db.treatments=[__t]');J("Treat.itemSave({preventDefault(){},target:__d},'t1')");return J('QT.cua(db.treatments[0]).id');};
const t=x=>({id:'t1',customerId:'k1',group:G1,price:300000,...x});
kiem('luu lai ca phu kien khong doi bo',sua(t({name:'Đệm hàm'})),'qt_suaham');
kiem('luu lai ca da ghim toan ham khong doi bo',sua(t({name:'Vá hàm',qtId:'qt_tltoan'})),'qt_tltoan');
kiem('luu lai ca thuoc bo khac khong doi bo',sua(t({name:'Hàm lạ'})),'qt_khac');
kiem('doi tay sang phu kien',sua(t({name:'Hàm X'}),{kieuHam:'qt_suaham'}),'qt_suaham');
/* Chon dich vu trong form: o tu nhay dung kieu */
const o={value:'qt_tlban'},kh={style:{},querySelector:()=>o};
ctx.document.getElementById=i=>i==='oKieuHam'?kh:null;
const pick=n=>{ctx.__n=n;J("db.services=[{id:'s',name:__n,group:'Phục hình tháo lắp',price:1}];Treat.labTheoDV=()=>{};Treat.tinhLai=()=>{};Treat.onServicePick(__n,{form:{querySelector(){return null;}}})");return o.value;};
kiem('chon Dem ham',pick('Đệm hàm'),'qt_suaham');
kiem('doi sang ham chua ro kieu',pick('Hàm nhựa'),'qt_tlban');
kiem('chon toan ham',pick('Toàn hàm nhựa'),'qt_tltoan');
J("QT.boId('qt_suaham').an=true");
kiem('bo da an thi khong tu chon',ten('Vá hàm'),'');
kiem('bo da an thi khong hien',nhan(html({})).length,2);
}catch(e){hong++;console.log('HONG '+e.stack.split('\n').slice(0,4).join('\n')+' | nap: '+loi);}
console.log(hong?'\nHONG '+hong:'\nTAT CA DAT');process.exit(hong?1:0);
