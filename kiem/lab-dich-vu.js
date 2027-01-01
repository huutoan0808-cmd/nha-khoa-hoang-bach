/* Ô LAB ở dịch vụ phục hình: giá theo đúng bảng của lab, trừ ra trước khi tính hoa hồng,
   không nhân số răng cho món lab tính theo cái/hàm, không đè số quản lý sửa tay. */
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
J(`App.save=()=>{};save=()=>{};`.replace('save=()=>{};','')+`App.toast=()=>{};App.closeModal=()=>{};App.render=()=>{};
  if(typeof Sync!=='undefined'){Sync.push=()=>{};}
  db.customers=[{id:'k1',name:'Thu',teeth:{},teethKH:{}}];db.treatments=[];db.giaLabRieng={};
  db.services=[{id:'s1',name:'Răng toàn sứ Zirconia',group:'Phục hình sứ',price:3000000},
   {id:'s2',name:'Hàm khung',group:'Phục hình tháo lắp',price:500000},{id:'s3',name:'Trám',group:'Trám răng',price:300000}];
  App.state.treatCust='k1';App.state.custSel='k1';`);
const them=d=>{J('db.treatments=[]');ctx.__d=d;J('Treat.khThemSave({preventDefault(){},target:__d})');return J('db.treatments');};
const coso={dichVu:'Răng toàn sứ Zirconia',donGia:'3.000.000',sl:'1',rang:'15,16',tinhTrangDT:'Báo giá'};
let ds=them({...coso,tenLab:'Tấn Dental Lab',monLab:'X',giaLab:'550.000',slLab:'2'});
kiem('2 rang: moi dong tru 1 don vi lab',ds.map(t=>t.tienLab),[550000,550000]);
kiem('ghi ten lab',ds[0].tenLab,'Tấn Dental Lab');
kiem('gia khach khong bi dung toi',ds.map(t=>t.price),[3000000,3000000]);
ds=them({...coso,dichVu:'Hàm khung',donGia:'500.000',rang:'14,15,16',tenLab:'L',monLab:'khung',giaLab:'1.000.000',slLab:'1'});
kiem('ham khung 3 rang: tong lab khong nhan 3',ds.reduce((s,t)=>s+t.tienLab,0),1000000);
ds=them({...coso});
kiem('khong chon lab: khong ghi truong lab','tienLab' in ds[0],false);
ds=them({...coso,dichVu:'Trám',tenLab:'L',giaLab:'100.000',slLab:'1'});
kiem('dich vu khac phuc hinh: khong dinh lab','tienLab' in ds[0],false);
/* Sua */
const sua=(t,d)=>{ctx.__t=t;ctx.__d=d;J('db.treatments=[__t]');J("Treat.itemSave({preventDefault(){},target:__d},'t1')");return J('db.treatments[0]');};
const t0={id:'t1',customerId:'k1',name:'Răng toàn sứ Zirconia',group:'Phục hình sứ',donGia:3000000,sl:3,slLab:3,tienLab:1000000,tenLab:'A',price:9000000,cd:[]};
const f={name:t0.name,group:t0.group,donGia:'3.000.000',sl:'3',tooth:'15,16,17',tenLab:'A',monLab:'',slLab:'3'};
kiem('sua ma khong doi lab: giu so sua tay',sua({...t0},{...f,giaLab:'333.333'}).tienLab,1000000);
kiem('doi gia lab: tinh lai',sua({...t0},{...f,giaLab:'500.000'}).tienLab,1500000);
const x=sua({...t0},{...f,name:'Trám',group:'Trám răng',giaLab:'500.000'});
kiem('doi sang dich vu khac: bo tien lab',[x.tienLab,x.tenLab],[0,'']);
kiem('khong luu truong tam giaLab','giaLab' in x,false);
/* Gia lay theo dung lab */
J("db.giaLabRieng={'Tâm Khôi':[{n:'Zirconia thử',d:'răng',p:777000}]}");
kiem('ban quan ly sua gia duoc uu tien',J("(Treat.doanMonLab('Tâm Khôi','Răng toàn sứ Zirconia')||{}).p"),777000);
kiem('nhieu loai Zirconia thi khong doan bua',J("Treat.doanMonLab('Tấn Dental Lab','Răng toàn sứ Zirconia')"),null);
kiem('so luong lab: rang theo so rang',J("Treat.slLabTuDong('Tâm Khôi','Zirconia thử',4)"),4);
const mon=J("BangLab.ten().flatMap(l=>BangLab.cua(l).filter(x=>x.d==='hàm').map(x=>[l,x.n]))[0]");ctx.__m=mon;
kiem('so luong lab: tinh theo ham thi 1',J('Treat.slLabTuDong(__m[0],__m[1],14)'),1);
/* Hoa hong */
const q=J("QT.cua({name:'Răng toàn sứ Zirconia',group:'Phục hình sứ'})");
kiem('quy trinh phuc hinh su co tru lab',!!(q&&q.truLab),true);
}catch(e){hong++;console.log('HONG '+e.stack.split('\n').slice(0,4).join('\n')+' | nap: '+loi);}
console.log(hong?'\nHONG '+hong:'\nTAT CA DAT');process.exit(hong?1:0);
