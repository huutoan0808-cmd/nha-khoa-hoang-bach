/* Báo cáo khách hàng: tổng lượt, khách mới (tự đến / giới thiệu), khách cũ (có hẹn /
   không hẹn), em bé — phải khớp với cách lễ tân đang đếm tay trên sổ giấy. */
const fs=require('fs'), vm=require('vm'), path=require('path');
const G=path.join(__dirname,'..');
const pt=()=>({style:{},classList:{add(){},remove(){}},textContent:'',value:'',innerHTML:''});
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
/* khachTheoNgay() goi DanhGia.cachNgay -> phai nap danhgia.js, dung gia lap lai */
for (const f of ['config.js','danhgia.js'])
  vm.runInContext(fs.readFileSync(path.join(G,f),'utf8'),ctx,{filename:f});
try{ vm.runInContext(fs.readFileSync(path.join(G,'app.js'),'utf8')
  +';try{ globalThis.Rep=Rep; globalThis.datDb=v=>{db=v;}; }catch(e){}',ctx,{filename:'app.js'}); }
catch(e){ console.log('(app.js dung giua duong): '+e.message.split('\n')[0]); }
const Rep=ctx.Rep;
if(!Rep||!Rep.baoCaoKhach){console.log('THAT BAI: khong lay duoc Rep');process.exit(1);}

const bai=[];
const kiem=(t,ok,them)=>{bai.push(!!ok);console.log((ok?'DAT  ':'HONG ')+t+(them?'   — '+them:''));};

/* 5 khách:
   A mới, tự đến            B mới, có người giới thiệu
   C mới, nguồn "Người quen giới thiệu"   D cũ, có hẹn hôm đó
   E cũ, không hẹn, 8 tuổi  */
const dv=(d)=>({date:d, db:'kham', dichVu:[]});
ctx.datDb({
  clinic:{}, seq:{receipt:1},
  staff:[], services:[], treatments:[], receipts:[], invLog:[], inventory:[], rx:[],
  appointments:[{id:'h1', customerId:'D', date:'2026-11-10', time:'09:00'}],
  customers:[
    {id:'A', code:'KH-1', name:'A', dob:'1990-01-01', createdAt:'2026-11-10', source:'Facebook',
     record:{dienBien:[dv('2026-11-10')]}},
    {id:'B', code:'KH-2', name:'B', dob:'1985-01-01', createdAt:'2026-11-10', gtTen:'Chị Lan',
     record:{dienBien:[dv('2026-11-10')]}},
    {id:'C', code:'KH-3', name:'C', dob:'1992-01-01', createdAt:'2026-11-10', source:'Người quen giới thiệu',
     record:{dienBien:[dv('2026-11-10')]}},
    {id:'D', code:'KH-4', name:'D', dob:'1980-01-01', createdAt:'2026-01-01',
     record:{dienBien:[dv('2026-01-05'), dv('2026-11-10')]}},
    {id:'E', code:'KH-5', name:'E', dob:'2018-06-01', createdAt:'2026-01-01',
     record:{dienBien:[dv('2026-01-05'), dv('2026-11-10')]}},
  ],
});
const r=(Rep.baoCaoKhach('2026-11-01','2026-11-30')||[]).find(x=>x.d==='2026-11-10')||{};
console.log('--- ngay 10/11 ---');
kiem('tong 5 luot', r.tong===5, String(r.tong));
kiem('khach moi tu den = 1 (A)', r.moiTu===1, String(r.moiTu));
kiem('khach moi gioi thieu = 2 (B co nguoi GT, C nguon "nguoi quen gioi thieu")', r.moiGt===2, String(r.moiGt));
kiem('khach cu co hen = 1 (D)', r.cuHen===1, String(r.cuHen));
kiem('khach cu khong hen = 1 (E)', r.cuKhong===1, String(r.cuKhong));
kiem('em be = 1 (E sinh 2018, 8 tuoi)', r.be===1, String(r.be));
kiem('moi + cu = tong', r.moiTu+r.moiGt+r.cuHen+r.cuKhong===r.tong);

console.log('\n--- tuoi tinh tai NGAY KHAM, khong phai hom nay ---');
kiem('sinh 01/06/2018, kham 31/05/2026 -> 7 tuoi', Rep.tuoiLuc('2018-06-01','2026-05-31')===7,
     String(Rep.tuoiLuc('2018-06-01','2026-05-31')));
kiem('sinh 01/06/2018, kham 01/06/2026 -> 8 tuoi', Rep.tuoiLuc('2018-06-01','2026-06-01')===8);
kiem('tron 16 tuoi thi KHONG con la em be', Rep.tuoiLuc('2010-06-01','2026-06-01')===16);
kiem('khong co ngay sinh -> khong doan bua', Rep.tuoiLuc('','2026-06-01')===null);

console.log('\n--- nguon khach moi ---');
const ng=Object.fromEntries(Rep.nguonKhachMoi('2026-11-01','2026-11-30'));
kiem('Facebook 1', ng['Facebook']===1, JSON.stringify(ng));
kiem('Nguoi quen gioi thieu 1', ng['Người quen giới thiệu']===1);
kiem('khach khong ghi nguon van duoc dem', ng['Không ghi nguồn']===1, JSON.stringify(ng));
kiem('chi dem khach MOI, khong dem khach cu', Object.values(ng).reduce((a,b)=>a+b,0)===3);

console.log('\n--- ngoai ky thi khong dem ---');
const t2=Rep.baoCaoKhach('2026-12-01','2026-12-31');
kiem('thang 12 khong co ai', t2.length===0, t2.length+' dong');

console.log('\n'+bai.filter(Boolean).length+'/'+bai.length+' dat');
process.exit(bai.every(Boolean)?0:1);
