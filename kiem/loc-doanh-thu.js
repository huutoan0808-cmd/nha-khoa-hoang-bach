/* Tách riêng chụp phim · niềng răng · implant khỏi doanh thu.
   Hai điều phải đúng tuyệt đối: một phiếu chỉ đếm MỘT lần, và bốn phần cộng lại
   bằng đúng tổng thu — sai chỗ này là báo cáo nói dối mà không ai thấy. */
const fs=require('fs'), vm=require('vm'), path=require('path');
const G=path.join(__dirname,'..');
const ctx={console,Date,JSON,Math,Set,Map,String,Object,Array,parseInt,parseFloat,isNaN,RegExp,
  document:{addEventListener(){},querySelector(){return null;},querySelectorAll(){return [];},
    getElementById(){return null;},createElement(){return{style:{},classList:{add(){},remove(){}}};},
    body:{},documentElement:{style:{setProperty(){}}}},
  navigator:{userAgent:'node',onLine:true},
  localStorage:{getItem(){return null;},setItem(){},removeItem(){}},
  location:{href:'http://x/',search:'',hash:''},setTimeout:()=>0,clearTimeout,
  setInterval:()=>0,clearInterval,requestAnimationFrame:()=>0,
  fetch(){return Promise.reject(new Error('x'));},
  crypto:{getRandomValues(a){for(let i=0;i<a.length;i++)a[i]=i;return a;}},
  Cloud:{configured(){return false;},loggedIn(){return false;},who(){return '';}},
  Sync:{status(){return{k:'ok',t:''};},snapshot(){}},confirm:()=>true,alert(){}};
ctx.window=ctx;ctx.globalThis=ctx;ctx.self=ctx;
vm.createContext(ctx);
for(const f of ['config.js','danhgia.js'])
  vm.runInContext(fs.readFileSync(path.join(G,f),'utf8'),ctx,{filename:f});
try{ vm.runInContext(fs.readFileSync(path.join(G,'app.js'),'utf8')
  +';try{ globalThis.Rep=Rep; globalThis.datDb=v=>{db=v;}; }catch(e){}',ctx,{filename:'app.js'}); }
catch(e){ console.log('(app.js dung giua duong): '+e.message.split('\n')[0]); }
const Rep=ctx.Rep;
if(!Rep||!Rep.locDoanhThu){console.log('THAT BAI');process.exit(1);}

const bai=[];
const kiem=(t,ok,them)=>{bai.push(!!ok);console.log((ok?'DAT  ':'HONG ')+t+(them?'   — '+them:''));};
const p=(id,amount,group,desc)=>({id,amount,group:group||'',desc:desc||'',date:'2026-11-10'});

console.log('--- 1. Bat theo NHOM dich vu ---');
let L=Rep.locDoanhThu([
  p('a',10,'Implant','Cắm trụ'), p('b',20,'Chỉnh nha','Thu đợt 2'),
  p('c',30,'Chẩn đoán hình ảnh','Chụp'), p('d',40,'Trám răng','Trám R36')]);
kiem('implant bat duoc', L.implant.length===1 && L.implant[0].id==='a');
kiem('nieng bat duoc', L.nieng.length===1 && L.nieng[0].id==='b');
kiem('phim bat duoc', L.phim.length===1 && L.phim[0].id==='c');
kiem('tram rang khong bi bat', L.conLai.length===1 && L.conLai[0].id==='d');

console.log('\n--- 2. Bat theo CHU trong noi dung, du nhom la "Khac" ---');
/* Day moi la cho quan trong: phieu so cu hau het nam trong nhom "Khac" */
L=Rep.locDoanhThu([
  p('a',10,'Khác','21 Implant Kontact; ghép màng + xương'),
  p('b',20,'Khác','TV niềng răng lệch 2H, mắc cài kim loại'),
  p('c',30,'Khác','Chụp CBCT'),
  p('d',40,'Khác','Chụp CT + Cephalo'),
  p('e',50,'Khác','CVR; Kinni'),
  p('f',60,'Khác','Nhổ R38, Phim Conebeam CT')]);
kiem('implant trong nhom Khac', L.implant.length===1, L.implant.map(x=>x.id).join());
kiem('nieng trong nhom Khac', L.nieng.length===1, L.nieng.map(x=>x.id).join());
kiem('phim trong nhom Khac (CBCT, CT+Cephalo, Phim Conebeam)', L.phim.length===3, L.phim.map(x=>x.id).join());
kiem('cao voi khong bi bat nham', L.conLai.length===1 && L.conLai[0].id==='e');

console.log('\n--- 3. Mot phieu chi dem MOT lan ---');
L=Rep.locDoanhThu([p('a',100,'Khác','21 Implant + chụp phim CBCT + tư vấn niềng')]);
const dem=L.implant.length+L.nieng.length+L.phim.length+L.conLai.length;
kiem('khong bi dem o hai cho', dem===1, dem+' lan');
kiem('uu tien Implant', L.implant.length===1);

console.log('\n--- 4. Bon phan cong lai = tong thu ---');
const ds=[p('a',10,'Implant','x'),p('b',20,'Khác','niềng'),p('c',30,'Khác','chụp phim'),
          p('d',40,'Trám răng','y'),p('e',55,'Khác','cạo vôi'),p('f',5,'','')];
L=Rep.locDoanhThu(ds);
const tong=ds.reduce((a,r)=>a+r.amount,0);
const cong=Rep.tongTien(L.implant)+Rep.tongTien(L.nieng)+Rep.tongTien(L.phim)+Rep.tongTien(L.conLai);
kiem('tong tien khop tuyet doi', cong===tong, cong+' / '+tong);
const soP=L.implant.length+L.nieng.length+L.phim.length+L.conLai.length;
kiem('so phieu khop tuyet doi', soP===ds.length, soP+' / '+ds.length);
kiem('phieu rong khong noi dung van vao "con lai"', L.conLai.some(x=>x.id==='f'));

console.log('\n--- 5. Khong bat nham may chu gan giong ---');
L=Rep.locDoanhThu([
  p('a',10,'Khác','Nhổ răng khôn, khâu 2 mũi'),
  p('b',20,'Khác','Phục hình sứ 36'),
  p('c',30,'Khác','Tẩy trắng răng'),
  p('d',40,'Khác','Cắt phanh môi')]);
kiem('khong co phieu nao bi bat', L.conLai.length===4,
     'bat nham: '+[...L.implant,...L.nieng,...L.phim].map(x=>x.desc).join(' | '));

console.log('\n--- 6. Danh sach rong thi khong vo ---');
L=Rep.locDoanhThu([]);
kiem('tra ve du 4 nhom rong', L.implant.length===0 && L.nieng.length===0 && L.phim.length===0 && L.conLai.length===0);
kiem('tongTien cua mang rong = 0', Rep.tongTien([])===0 && Rep.tongTien(null)===0);

console.log('\n'+bai.filter(Boolean).length+'/'+bai.length+' dat');
process.exit(bai.every(Boolean)?0:1);
