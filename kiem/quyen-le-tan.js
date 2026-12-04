/* Lễ tân xem được báo cáo doanh thu · công nợ · báo cáo cuối ngày như quản lý,
   NHƯNG không thấy lương và không duyệt được đơn nghỉ. */
const fs=require('fs'), vm=require('vm'), path=require('path');
const G=path.join(__dirname,'..');
const pt=()=>({style:{},classList:{add(){},remove(){}},textContent:'',value:'',innerHTML:''});
const ctx={console,Date,JSON,Math,Set,Map,String,Object,Array,parseInt,parseFloat,isNaN,RegExp,
  document:{addEventListener(){},querySelector(){return null;},querySelectorAll(){return [];},
    getElementById(){return null;},createElement(){return pt();},body:{},documentElement:{style:{setProperty(){}}}},
  navigator:{userAgent:'node',onLine:true},
  localStorage:{getItem(){return null;},setItem(){},removeItem(){}},
  location:{href:'http://x/',search:'',hash:''},setTimeout:()=>0,clearTimeout,
  setInterval:()=>0,clearInterval,requestAnimationFrame:()=>0,
  fetch(){return Promise.reject(new Error('x'));},
  crypto:{getRandomValues(a){for(let i=0;i<a.length;i++)a[i]=i;return a;}},
  Cloud:{configured(){return true;},loggedIn(){return true;},who(){return ctx.__AI;}},
  Sync:{status(){return{k:'ok',t:''};},snapshot(){}},confirm:()=>true,alert(){}};
ctx.window=ctx;ctx.globalThis=ctx;ctx.self=ctx;
vm.createContext(ctx);
for(const f of ['config.js','danhgia.js','congviec.js','luong.js'])
  vm.runInContext(fs.readFileSync(path.join(G,f),'utf8'),ctx,{filename:f});
try{ vm.runInContext(fs.readFileSync(path.join(G,'app.js'),'utf8')
  +';try{ globalThis.Perm=Perm; globalThis.CV=CV; globalThis.Nghi=Nghi; globalThis.SCREENS=SCREENS;'
  +' globalThis.App=App; globalThis.datDb=v=>{db=v;}; }catch(e){}',ctx,{filename:'app.js'}); }
catch(e){ console.log('(app.js dung giua duong): '+e.message.split('\n')[0]); }
const {Perm,CV,Nghi,SCREENS}=ctx;
if(!Perm||!SCREENS.reports){console.log('THAT BAI');process.exit(1);}
vm.runInContext('App.toast=function(m){globalThis.__TOAST=m;};App.render=function(){};save=function(){};',ctx);

const bai=[];
const kiem=(t,ok,them)=>{bai.push(!!ok);console.log((ok?'DAT  ':'HONG ')+t+(them?'   — '+them:''));};
const T=new Date().toISOString().slice(0,10);
ctx.datDb({
  clinic:{}, customers:[], treatments:[], appointments:[], services:[], inventory:[],
  congViec:[], baoCao:[], thongBao:[], nghiPhep:[], cskh:[], chi:[], chiVanHanh:[],
  bangLuong:[], bonuses:[], giaLab:[], quyTrinh:[], attLog:[],
  receipts:[{id:'r1',date:T,amount:1000000,method:'Tiền mặt',group:'Trám răng',desc:'Trám R36'}],
  staff:[{id:'q',name:'Quan Ly',role:'Quản lý',email:'ql@vi-du.test',perm:'quanly',active:true,base:10000000},
         {id:'lt',name:'Le Tan',role:'Lễ tân',email:'lt@vi-du.test',perm:'letan',active:true,base:7000000}],
});

console.log('--- 1. Le tan vao duoc trang Bao cao ---');
ctx.__AI='lt@vi-du.test';
kiem('co tab Bao cao', Perm.tabs().includes('reports'), Perm.tabs().join(','));
vm.runInContext("App.state.rp={type:'month',y:2026,m:12,q:4,d:'"+T+"',tu:'"+T+"',den:'"+T+"'};",ctx);
/* Từ v248 trang Báo cáo chia 5 tab con: gộp HTML cả 5 tab để kiểm */
const TAB5=['tongquan','doanhthu','khach','congno','phieu'];
const baoCaoDu=()=>TAB5.map(k=>{vm.runInContext("App.state.rpTab='"+k+"';",ctx);return SCREENS.reports();}).join('');
const rLT=baoCaoDu();
kiem('thay doanh thu', /Doanh thu theo nhóm dịch vụ/.test(rLT));
kiem('thay danh sach khach dang no', /Khách đang nợ/.test(rLT));
kiem('thay tach chup phim · nieng · implant', /Tách riêng chụp phim/.test(rLT));

console.log('\n--- 2. Nhung le tan KHONG duoc thay ---');
kiem('KHONG thay quy luong', !/Chi phí nhân sự \(ước tính kỳ\)/.test(rLT));
kiem('KHONG thay ty le chi phi nhan su', !/Chi phí nhân sự \/ doanh thu/.test(rLT));
kiem('van thay ty suat khac (HDDT)', /Phiếu thu đã có HĐĐT/.test(rLT));

console.log('\n--- 3. Bao cao cuoi ngay giong quan ly ---');
kiem('le tan xem duoc bao cao ca phong kham', CV.xemBCNgay()===true);
vm.runInContext("App.state.cvTab='bc';",ctx);
const cvLT=CV.man(true);
kiem('nut ghi "Bao cao cuoi ngay" chu khong phai "cua toi"',
     /Báo cáo cuối ngày/.test(cvLT) && !/Báo cáo của tôi/.test(cvLT));
kiem('thay bang "x/y nguoi da gui"', /người đã gửi/.test(cvLT), cvLT.slice(0,0));

console.log('\n--- 4. Nhung thu le tan VAN khong duoc lam ---');
kiem('KHONG giao viec duoc', !Perm.can('giaoviec'));
kiem('KHONG thay tab "Ca phong kham" (quan ly viec)', !/Cả phòng khám/.test(cvLT));
kiem('KHONG duyet don nghi duoc', Nghi.laQL()===false);
kiem('KHONG xem luong', !Perm.can('luong'));
kiem('KHONG vao Cai dat', !Perm.tabs().includes('settings'));
/* Từ v260 lễ tân vào Thu chi nhưng CHỈ ghi khoản chi hàng ngày */
const tcLT=SCREENS.thuchi();
kiem('Thu chi: le tan chi thay "Chi hang ngay"', /Chi hàng ngày/.test(tcLT));
kiem('Thu chi: KHONG thay doanh thu, chi van hanh, lai lo',
     !/Doanh thu \(A\)|Chi phí vận hành|Lãi lỗ năm/.test(tcLT));

console.log('\n--- 5. Quan ly van day du ---');
ctx.__AI='ql@vi-du.test';
const rQL=baoCaoDu();
kiem('quan ly VAN thay quy luong', /Chi phí nhân sự \(ước tính kỳ\)/.test(rQL));
kiem('quan ly duyet don nghi duoc', Nghi.laQL()===true);
kiem('quan ly xem bao cao ca phong kham', CV.xemBCNgay()===true);

console.log('\n'+bai.filter(Boolean).length+'/'+bai.length+' dat');
process.exit(bai.every(Boolean)?0:1);
