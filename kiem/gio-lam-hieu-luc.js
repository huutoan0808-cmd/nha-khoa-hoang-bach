/* Đổi giờ làm KHÔNG được làm sai giờ công của những ngày đã qua.
   Giờ công tính sống từ cấu hình, nên đè thẳng lên là lương tháng trước lệch. */
const fs=require('fs'), vm=require('vm'), path=require('path');
const G=path.join(__dirname,'..');
const pt=()=>({style:{},classList:{add(){},remove(){}},textContent:'',value:'',innerHTML:'',querySelector(){return null;}});
const ctx={
  console,setTimeout:()=>0,clearTimeout,setInterval:()=>0,clearInterval,
  Date,JSON,Math,Set,Map,String,Object,Array,parseInt,parseFloat,isNaN,RegExp,
  document:{addEventListener(){},querySelectorAll(){return [];},querySelector(){return null;},
    getElementById(){return null;},createElement(){return pt();},body:{},documentElement:{style:{setProperty(){}}}},
  navigator:{userAgent:'node',onLine:true},
  localStorage:{getItem(){return null;},setItem(){},removeItem(){}},
  location:{href:'http://x/',search:'',hash:''},requestAnimationFrame:()=>0,
  fetch(){return Promise.reject(new Error('x'));},
  crypto:{getRandomValues(a){for(let i=0;i<a.length;i++)a[i]=i;return a;}},
  Cloud:{configured(){return false;},loggedIn(){return false;},who(){return '';}},
  Sync:{status(){return{k:'ok',t:''};},snapshot(){}},
  confirm:()=>true,alert(){},
};
ctx.window=ctx;ctx.globalThis=ctx;ctx.self=ctx;
vm.createContext(ctx);
for(const f of ['config.js','danhgia.js'])
  vm.runInContext(fs.readFileSync(path.join(G,f),'utf8'),ctx,{filename:f});
try{ vm.runInContext(fs.readFileSync(path.join(G,'app.js'),'utf8')
  +';try{ globalThis.Att=Att; globalThis.datDb=v=>{db=v;}; }catch(e){}',ctx,{filename:'app.js'}); }
catch(e){ console.log('(app.js dung giua duong): '+e.message.split('\n')[0]); }
const Att=ctx.Att;
if(!Att||!Att.banCa){console.log('THAT BAI');process.exit(1);}
vm.runInContext('App.toast=function(){};App.render=function(){};save=function(){};',ctx);

const bai=[];
const kiem=(t,ok,them)=>{bai.push(!!ok);console.log((ok?'DAT  ':'HONG ')+t+(them?'   — '+them:''));};
/* Bang tung thu DE LEN gio chung, nen du lieu thu phai khai day du y nhu that */
const CU=(ra,sv)=>{const t={};for(let i=0;i<7;i++)t[String(i)]={sangVao:sv||'08:00',sangRa:'12:00',
  chieuVao:'13:30',chieuRa:(i===0||i===6)?ra:'19:00'};return t;};
const nen=()=>ctx.datDb({clinic:{caSangVao:'08:00',caSangRa:'12:00',caChieuVao:'13:30',
  caChieuRa:'19:00',caTuan:CU('17:00')},staff:[],customers:[],receipts:[],treatments:[],
  appointments:[],attLog:[]});
/* 05/12/2026 la thu Bay, 06/12 Chu nhat, 28/11 thu Bay truoc do */
const T7_CU='2026-11-28', T7_MOI='2026-12-05', CN_MOI='2026-12-06', T4='2026-12-02';

console.log('--- 1. Chua doi gio thi moi thu nhu cu ---');
nen();
kiem('T7 28/11 ket thuc 17:00', Att.gioCua(T7_CU).chieuRa==='17:00', Att.gioCua(T7_CU).chieuRa);
kiem('T4 ket thuc 19:00', Att.gioCua(T4).chieuRa==='19:00');
const chuanT7Cu=Att.phutChuan(T7_CU);
kiem('gio chuan T7 cu = 4h + 3h30 = 450 phut', chuanT7Cu===450, String(chuanT7Cu));

console.log('\n--- 2. Doi gio T7/CN thanh 19:00, ap dung tu 05/12 ---');
Att.datGio(T7_MOI, {sangVao:'08:00',sangRa:'12:00',chieuVao:'13:30',chieuRa:'19:00'}, CU('19:00'));
kiem('T7 05/12 ket thuc 19:00', Att.gioCua(T7_MOI).chieuRa==='19:00', Att.gioCua(T7_MOI).chieuRa);
kiem('CN 06/12 ket thuc 19:00', Att.gioCua(CN_MOI).chieuRa==='19:00');
kiem('>>> T7 28/11 (da qua) VAN 17:00', Att.gioCua(T7_CU).chieuRa==='17:00', Att.gioCua(T7_CU).chieuRa);
kiem('>>> gio chuan T7 da qua KHONG doi', Att.phutChuan(T7_CU)===chuanT7Cu, String(Att.phutChuan(T7_CU)));
kiem('gio chuan T7 moi = 4h + 5h30 = 570 phut', Att.phutChuan(T7_MOI)===570, String(Att.phutChuan(T7_MOI)));
kiem('ngay giua tuan khong bi anh huong', Att.gioCua(T4).chieuRa==='19:00');

console.log('\n--- 3. Lich su ghi dung ---');
const ls=vm.runInContext('db.clinic.caLS',ctx);
kiem('co 2 ban: mot "tu dau" va mot tu 05/12', ls.length===2, JSON.stringify(ls.map(x=>x.tu)));
kiem('ban dau khong co ngay (tu dau toi gio)', ls[0].tu==='');
kiem('cau hinh hien hanh = ban moi nhat', vm.runInContext("db.clinic.caTuan['6'].chieuRa",ctx)==='19:00');

console.log('\n--- 4. Doi lai cung mot ngay thi THAY, khong chong hai ban ---');
Att.datGio(T7_MOI, {sangVao:'08:00',sangRa:'12:00',chieuVao:'13:30',chieuRa:'20:00'}, CU('20:00'));
const ls2=vm.runInContext('db.clinic.caLS',ctx);
kiem('van 2 ban', ls2.length===2, JSON.stringify(ls2.map(x=>x.tu)));
kiem('ban 05/12 da doi thanh 20:00', Att.gioCua(T7_MOI).chieuRa==='20:00');
kiem('ngay cu van 17:00', Att.gioCua(T7_CU).chieuRa==='17:00');

console.log('\n--- 5. Doi them mot moc nua ---');
Att.datGio('2027-01-01', {sangVao:'07:00',sangRa:'11:00',chieuVao:'13:00',chieuRa:'17:00'}, CU('17:00','07:00'));
kiem('3 moc', vm.runInContext('db.clinic.caLS',ctx).length===3);
kiem('ngay 10/12 dung moc 05/12', Att.gioCua('2026-12-10').sangVao==='08:00', Att.gioCua('2026-12-10').sangVao);
kiem('ngay 02/01/2027 dung moc moi', Att.gioCua('2027-01-02').sangVao==='07:00');
kiem('ngay 28/11/2026 van dung ban dau', Att.gioCua(T7_CU).sangVao==='08:00' && Att.gioCua(T7_CU).chieuRa==='17:00');

console.log('\n--- 6. Tu 01/01/2027 Thoi Dai tan ca 19:00 ca bay ngay ---');
const VE=()=>vm.runInContext('veThoiDai()',ctx), LS=()=>vm.runInContext('db.clinic.caLS',ctx);
nen(); VE();
kiem('may moi chua co gio that: khong tu dung moc', !LS());
/* dung nhu tren may chu 28/12/2026: chi con Chu nhat ra 17:00 */
const CN17=CU('17:00'); CN17['6'].chieuRa='19:00';
Att.datGio('2026-12-04', {sangVao:'08:00',sangRa:'12:00',chieuVao:'13:30',chieuRa:'19:00'}, CN17);
kiem('them moc va bao co doi', VE()===true && LS().length===3 && LS()[2].tu==='2027-01-01');
kiem('chay lai khong doi them', VE()===false && LS().length===3);
kiem('Chu nhat 27/12/2026 van 17:00', Att.gioCua('2026-12-27').chieuRa==='17:00');
kiem('bay ngay dau 2027 deu 19:00', [1,2,3,4,5,6,7].every(n=>Att.gioCua('2027-01-0'+n).chieuRa==='19:00'));
kiem('gio vao va nghi trua giu nguyen', Att.gioCua('2027-01-03').sangVao==='08:00' && Att.gioCua('2027-01-03').chieuVao==='13:30');
LS().pop();
kiem('may chu de mat moc thi dung lai', VE()===true && LS()[2].tu==='2027-01-01');
Att.datGio('2027-01-01', {sangVao:'08:00',sangRa:'12:00',chieuVao:'13:30',chieuRa:'18:00'}, CU('18:00'));
kiem('quan ly tu dat gio 2027 thi khong de len', VE()===false && Att.gioCua('2027-01-03').chieuRa==='18:00');

kiem('bang cai dat lay ngay sap toi, dung thu', [0,1,2,3,4,5,6].every(i=>{ const d=Att.ngayCuaThu(i);
  return d>=vm.runInContext('todayISO()',ctx) && new Date(d+'T00:00').getDay()===i; }));

console.log('\n'+bai.filter(Boolean).length+'/'+bai.length+' dat');
process.exit(bai.every(Boolean)?0:1);
