/* Danh sách khách đang nợ + nút "Trả đủ" (v243).
   Hai điều phải đúng tuyệt đối: xoá nợ cho khách ĐÃ trả trước đây thì KHÔNG được sinh
   phiếu thu (doanh thu đếm hai lần), và sau khi bấm thì khách đó hết nợ thật. */
const fs=require('fs'), vm=require('vm'), path=require('path');
const G=path.join(__dirname,'..');
const ctx={console,Date,JSON,Math,Set,Map,String,Object,Array,parseInt,parseFloat,isNaN,RegExp,
  document:{addEventListener(){},querySelector(){return null;},querySelectorAll(){return [];},
    getElementById(){return null;},createElement(){return{style:{},classList:{add(){},remove(){}}};},
    body:{},documentElement:{style:{setProperty(){}}}},
  navigator:{userAgent:'node',onLine:true},
  localStorage:{getItem(){return null;},setItem(){},removeItem(){}},
  location:{href:'http://x/',search:'',hash:''},setTimeout:()=>0,clearTimeout,
  setInterval:()=>0,clearInterval,requestAnimationFrame:()=>0,cancelAnimationFrame(){},
  fetch(){return Promise.reject(new Error('x'));},
  crypto:{getRandomValues(a){for(let i=0;i<a.length;i++)a[i]=i;return a;}},
  Cloud:{configured(){return false;},loggedIn(){return false;},who(){return '';}},
  Sync:{status(){return{k:'ok',t:''};},snapshot(){}},confirm:()=>true,alert(){}};
ctx.window=ctx;ctx.globalThis=ctx;ctx.self=ctx;
vm.createContext(ctx);
for(const f of ['config.js','danhgia.js'])
  vm.runInContext(fs.readFileSync(path.join(G,f),'utf8'),ctx,{filename:f});
try{ vm.runInContext(fs.readFileSync(path.join(G,'app.js'),'utf8')
  +';try{ globalThis.CongNo=CongNo; globalThis.App=App; globalThis.Treat=Treat; globalThis.custDebt=custDebt;'
  +' globalThis.datDb=v=>{db=v;_noBang=null;}; globalThis.layDb=()=>db; globalThis.luu=()=>save(); }catch(e){}',ctx,{filename:'app.js'}); }
catch(e){ console.log('(app.js dung giua duong): '+e.message.split('\n')[0]); }
const {CongNo,App}=ctx;
if(!CongNo||!CongNo.ds){console.log('THAT BAI: khong nap duoc CongNo');process.exit(1);}

const bai=[];
const kiem=(t,ok,them)=>{bai.push(!!ok);console.log((ok?'DAT  ':'HONG ')+t+(them?'   — '+them:''));};
/* giao diện: không có DOM thì chỉ ghi lại */
let modal='', toast='';
App.modal=(t,b)=>{modal=t+'\n'+b;}; App.toast=m=>{toast=m;}; App.render=()=>{}; App.closeModal=()=>{}; App.go=()=>{};

const goc=ctx.layDb();
const db=Object.assign({},goc,{
  customers:[{id:'a',code:'1',name:'An',phone:'0901'},{id:'b',code:'2',name:'Bình',phone:'0902'},
             {id:'c',code:'3',name:'Chi',phone:'0903'},{id:'d',code:'4',name:'Dũng',phone:'0904'}],
  treatments:[
    {id:'t1',customerId:'a',name:'Bọc sứ',price:5000000,status:'Hoàn tất',date:'2026-11-01'},
    {id:'t2',customerId:'b',name:'Trám',price:300000,status:'Hoàn tất',date:'2026-11-02'},
    {id:'t3',customerId:'c',name:'Implant',price:20000000,status:'Đang điều trị',date:'2026-11-03'},
    {id:'t4',customerId:'d',name:'Niềng',price:30000000,status:'Báo giá',date:'2026-11-03'}],
  receipts:[
    {id:'r1',customerId:'a',amount:2000000,date:'2026-11-01',no:'PT-1'},
    {id:'r2',customerId:'b',amount:300000,date:'2026-11-02',no:'PT-2'},
    {id:'r3',customerId:'c',amount:5000000,date:'2026-11-03',no:'PT-3'},
    {id:'r4',customerId:'c',amount:9000000,date:'2026-11-20',no:'PT-4',huy:true},
    {id:'r5',customerId:'c',amount:1000000,date:'2026-11-25',no:'',old:true}]});
ctx.datDb(db);

console.log('--- 1. Danh sach ai dang no ---');
let ds=CongNo.ds();
kiem('chi liet ke khach con no (An, Chi)', ds.map(x=>x.c.name).join()==='Chi,An', ds.map(x=>x.c.name).join());
kiem('xep no nhieu nhat len dau', ds[0].c.name==='Chi');
kiem('phieu da huy khong tru no', ds[0].no===15000000, ds[0].no);
kiem('phieu so cu (old) khong tru no, nhung van la lan tra gan nhat', ds[0].tra===5000000 && ds[0].cuoi==='2026-11-25');
kiem('bao gia khong tinh no', !ds.some(x=>x.c.id==='d'));
kiem('tong dich vu - da tra = con no', ds.every(x=>x.dv-x.tra===x.no));
kiem('tong cong no', CongNo.tong()===18000000, CongNo.tong());
const bang=CongNo.bang();
kiem('bang co nut Tra du cho tung khach', (bang.match(/CongNo\.traDu\(/g)||[]).length===2);

console.log('\n--- 2. Tra du: khach da tra truoc day, so ghi sot ---');
const soPhieu=db.receipts.length, tongThu=db.receipts.reduce((s,r)=>s+r.amount,0);
CongNo.traDu('a');
kiem('hop thoai hien dung so no', modal.includes('3.000.000') || modal.includes('3,000,000'), modal.split('\n')[0]);
const form=(date,lyDo)=>({preventDefault(){}, target:{_d:{date,lyDo}}});
const FD=ctx.FormData; ctx.FormData=function(f){return {entries(){return Object.entries(f._d);}};};
vm.runInContext('FormData=globalThis.FormData',ctx);
CongNo.luu(form('2026-11-15','ab'),'a');
kiem('ly do qua ngan thi khong ghi', ctx.custDebt(db.customers[0])===3000000);
CongNo.luu(form('2026-11-15','Tra du tien mat 15/11, so chua nhap'),'a');
kiem('khach An het no', ctx.custDebt(db.customers[0])===0, ctx.custDebt(db.customers[0]));
kiem('KHONG sinh phieu thu moi', db.receipts.length===soPhieu);
kiem('tong thu (doanh thu) khong doi', db.receipts.reduce((s,r)=>s+r.amount,0)===tongThu);
const dc=db.treatments.find(t=>/^dcno-/.test(t.id));
kiem('co dong Dieu chinh cong no am dung so', !!dc && dc.price===-3000000 && dc.customerId==='a');
kiem('dong dieu chinh ghi ly do, ngay khach tra', dc && dc.ghiChu.includes('15/11') && dc.date==='2026-11-15');
kiem('An khong con trong danh sach', !CongNo.ds().some(x=>x.c.id==='a'));
CongNo.luu(form('2026-11-15','Bam lan hai cho chac'),'a');
kiem('bam lan hai khong tao them dong', db.treatments.filter(t=>/^dcno-/.test(t.id)).length===1);
kiem('Chi van con no nguyen', ctx.custDebt(db.customers[2])===15000000);

console.log('\n--- 3. Ngay tuong lai bi keo ve hom nay ---');
CongNo.luu(form('2099-01-01','Tra du chuyen khoan, so ghi sot'),'c');
const dc2=db.treatments.filter(t=>/^dcno-/.test(t.id)).find(t=>t.customerId==='c');
kiem('khong ghi ngay tuong lai', dc2 && dc2.date<='2099-01-01' && dc2.date.slice(0,2)==='20' && dc2.date<'2099');

const hong=bai.filter(x=>!x).length;
console.log('\n'+(hong?('HONG '+hong+'/'+bai.length):('DAT HET '+bai.length+'/'+bai.length)));
process.exit(hong?1:0);
