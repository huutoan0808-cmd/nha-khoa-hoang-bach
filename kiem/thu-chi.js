/* Sổ thu chi: khoản chi theo ngày, chi phí vận hành hằng tháng, và bảng lãi lỗ.
   Phần THU không dựng lại — lấy thẳng phiếu thu, nên phải kiểm là nó KHÔNG đếm phiếu
   đã hủy và không đếm nhầm tháng. */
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
  crypto:{getRandomValues(a){for(let i=0;i<a.length;i++)a[i]=(Math.random()*256)|0;return a;}},
  Cloud:{configured(){return false;},loggedIn(){return false;},who(){return '';}},
  Sync:{status(){return{k:'ok',t:''};},snapshot(){}},
  confirm:()=>true,alert(){},
};
ctx.window=ctx;ctx.globalThis=ctx;ctx.self=ctx;
ctx.FormData=function(t){this._e=Object.entries(t.__d||{});};
ctx.FormData.prototype.entries=function(){return this._e;};
vm.createContext(ctx);
for(const f of ['config.js','danhgia.js'])
  vm.runInContext(fs.readFileSync(path.join(G,f),'utf8'),ctx,{filename:f});
try{ vm.runInContext(fs.readFileSync(path.join(G,'app.js'),'utf8')
  +';try{ globalThis.Chi=Chi; globalThis.datDb=v=>{db=v;}; }catch(e){}',ctx,{filename:'app.js'}); }
catch(e){ console.log('(app.js dung giua duong): '+e.message.split('\n')[0]); }
const Chi=ctx.Chi;
if(!Chi||!Chi.save){console.log('THAT BAI: khong lay duoc Chi');process.exit(1);}
vm.runInContext('App.modal=function(){};App.toast=function(m){globalThis.__TOAST=m;};App.render=function(){};'
  +'App.closeModal=function(){};save=function(){};Att.myStaff=function(){return db.staff[0];};',ctx);

const bai=[];
const kiem=(t,ok,them)=>{bai.push(!!ok);console.log((ok?'DAT  ':'HONG ')+t+(them?'   — '+them:''));};
const nen=()=>ctx.datDb({
  clinic:{}, seq:{receipt:1}, staff:[{id:'s1',name:'Le Tan'}],
  customers:[], services:[], treatments:[], appointments:[], invLog:[], inventory:[], rx:[],
  chi:[], chiVanHanh:[],
  receipts:[
    {id:'r1', date:'2026-11-05', amount:1000000, method:'Tiền mặt'},
    {id:'r2', date:'2026-11-20', amount:500000,  method:'Chuyển khoản'},
    {id:'r3', date:'2026-11-21', amount:900000,  method:'Tiền mặt', huy:{luc:'x', lyDo:'nhập nhầm'}},
    {id:'r4', date:'2026-10-31', amount:700000,  method:'Tiền mặt'},
  ],
});
const ghi=d=>Chi.save({preventDefault(){},target:{__d:d}}, d.__id||'');

console.log('--- 1. Thu lay tu phieu thu, bo phieu da huy ---');
nen();
kiem('thu thang 11 = 1.500.000 (khong tinh phieu huy 900k)', Chi.thu('2026-11')===1500000, String(Chi.thu('2026-11')));
kiem('thu thang 10 = 700.000 (khong lan sang thang khac)', Chi.thu('2026-10')===700000);

console.log('\n--- 2. Ghi khoan chi: tu nhan SL x don gia ---');
nen();
ghi({date:'2026-11-10', noiDung:'Găng tay', dvt:'hộp', sl:'3', donGia:'50000', amount:'', method:'Tiền mặt'});
let db1=vm.runInContext('db',ctx);
kiem('ghi duoc 1 khoan', db1.chi.length===1);
kiem('thanh tien tu nhan = 150.000', db1.chi[0].amount===150000, String(db1.chi[0].amount));
ghi({date:'2026-11-11', noiDung:'Tiền ship', sl:'1', donGia:'', amount:'30000', method:'Tiền mặt'});
db1=vm.runInContext('db',ctx);
kiem('khoan khong co don gia van ghi duoc', db1.chi.length===2 && db1.chi[1].amount===30000);
kiem('tong chi ngay thang 11 = 180.000', Chi.tongNgay('2026-11')===180000, String(Chi.tongNgay('2026-11')));

console.log('\n--- 3. Chan nhung thu vo nghia ---');
nen();
ghi({date:'2026-11-10', noiDung:'Khong tien', sl:'', donGia:'', amount:''});
kiem('khong co so tien thi KHONG ghi', vm.runInContext('db',ctx).chi.length===0);
kiem('co bao ly do', /Chưa có số tiền/.test(ctx.__TOAST||''), ctx.__TOAST);
const maiSau=new Date(Date.now()+86400000*3).toISOString().slice(0,10);
ghi({date:maiSau, noiDung:'Chi ngay mai', amount:'50000'});
kiem('khong ghi chi cho ngay tuong lai', vm.runInContext('db',ctx).chi.length===0);

console.log('\n--- 4. Chi phi van hanh theo thang ---');
nen();
vm.runInContext("App.state.tcThang='2026-11';",ctx);
Chi.datVanHanh('Thuê nhà','10000000');
Chi.datVanHanh('Thuê bằng','15000000');
Chi.datVanHanh('Điện','0');
let db4=vm.runInContext('db',ctx);
kiem('ghi 2 khoan co tien', db4.chiVanHanh.filter(x=>+x.amount).length===2, String(db4.chiVanHanh.length));
kiem('khoan 0 dong KHONG tao dong rac', !db4.chiVanHanh.some(x=>x.khoan==='Điện'));
kiem('tong van hanh = 25.000.000', Chi.tongVanHanh('2026-11')===25000000, String(Chi.tongVanHanh('2026-11')));
kiem('thang khac khong dinh', Chi.tongVanHanh('2026-12')===0);
Chi.datVanHanh('Thuê nhà','12000000');
kiem('sua lai thi doi so, khong de them dong', vm.runInContext('db',ctx).chiVanHanh.filter(x=>x.khoan==='Thuê nhà').length===1
     && Chi.tongVanHanh('2026-11')===27000000, String(Chi.tongVanHanh('2026-11')));

console.log('\n--- 5. Chep tu thang truoc ---');
vm.runInContext("App.state.tcThang='2026-12';",ctx);
Chi.datVanHanh('Thuê nhà','99000000');      // thang 12 da co san
Chi.chepThangTruoc();
const db5=vm.runInContext('db',ctx);
const t12=db5.chiVanHanh.filter(x=>x.thang==='2026-12');
kiem('chep sang du 2 khoan', t12.length===2, t12.length+' khoan');
kiem('KHONG de len khoan thang nay da co', (t12.find(x=>x.khoan==='Thuê nhà')||{}).amount===99000000,
     String((t12.find(x=>x.khoan==='Thuê nhà')||{}).amount));
kiem('khoan chua co thi chep sang', (t12.find(x=>x.khoan==='Thuê bằng')||{}).amount===15000000);

console.log('\n--- 6. Bang lai lo ---');
nen();
vm.runInContext("App.state.tcThang='2026-11';",ctx);
ghi({date:'2026-11-10', noiDung:'Vật tư', amount:'200000'});
Chi.datVanHanh('Thuê nhà','1000000');
const nam=Chi.theoNam('2026');
const t11=nam.find(r=>r.t==='2026-11');
kiem('du 12 thang', nam.length===12);
kiem('thang 11: thu 1.500.000', t11.thu===1500000);
kiem('thang 11: tong chi = 1.200.000', t11.chi===1200000, String(t11.chi));
kiem('thang 11: lai = 300.000', t11.lai===300000, String(t11.lai));
kiem('thang 10 chi co thu, chua chi gi -> lai = 700.000',
     (nam.find(r=>r.t==='2026-10')||{}).lai===700000);
kiem('thang khong co gi thi ra 0 het', (nam.find(r=>r.t==='2026-03')||{}).lai===0);

console.log('\n'+bai.filter(Boolean).length+'/'+bai.length+' dat');
process.exit(bai.every(Boolean)?0:1);
