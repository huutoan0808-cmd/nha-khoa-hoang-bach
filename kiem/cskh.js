/* Chăm sóc khách hàng: ai vào danh sách cần gọi, ai KHÔNG, và ghi nhật ký. */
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
  +';try{ globalThis.CSKH=CSKH; globalThis.datDb=v=>{db=v;}; }catch(e){}',ctx,{filename:'app.js'}); }
catch(e){ console.log('(app.js dung giua duong): '+e.message.split('\n')[0]); }
const CSKH=ctx.CSKH;
if(!CSKH||!CSKH.danhSach){console.log('THAT BAI: khong lay duoc CSKH');process.exit(1);}
vm.runInContext('App.modal=function(){};App.toast=function(m){globalThis.__TOAST=m;};App.render=function(){};'
  +'App.closeModal=function(){};save=function(){};Att.myStaff=function(){return db.staff[0];};',ctx);

const bai=[];
const kiem=(t,ok,them)=>{bai.push(!!ok);console.log((ok?'DAT  ':'HONG ')+t+(them?'   — '+them:''));};
const ISO=d=>new Date(Date.now()+d*86400000).toISOString().slice(0,10);
const hom=(n)=>ISO(-n);

/* A: khach cu, 400 ngay chua quay lai      B: moi den 10 ngay truoc
   C: dang dieu tri do (hang muc Dang dieu tri)  D: em be 8 tuoi, 400 ngay
   E: khach cu 400 ngay NHUNG da co hen tuan sau */
const nen=()=>ctx.datDb({
  clinic:{}, seq:{receipt:1}, staff:[{id:'s1',name:'Le Tan'}],
  services:[], receipts:[], invLog:[], inventory:[], rx:[], chi:[], chiVanHanh:[], cskh:[],
  appointments:[{id:'h1',customerId:'E',date:ISO(7),time:'09:00'}],
  treatments:[
    {id:'t1',customerId:'C',name:'Nội nha R36',status:'Đang điều trị',date:hom(30)},
    {id:'t2',customerId:'A',name:'Cạo vôi',status:'Hoàn tất',date:hom(400)},
  ],
  customers:[
    {id:'A',code:'KH-1',name:'Khach Cu',phone:'0900000001',dob:'1980-01-01',record:{dienBien:[{date:hom(400)}]}},
    {id:'B',code:'KH-2',name:'Khach Moi',phone:'0900000002',dob:'1985-01-01',record:{dienBien:[{date:hom(10)}]}},
    {id:'C',code:'KH-3',name:'Dang Dieu Tri',phone:'0900000003',dob:'1990-01-01',record:{dienBien:[{date:hom(30)}]}},
    {id:'D',code:'KH-4',name:'Em Be',phone:'0900000004',dob:'2018-01-01',record:{dienBien:[{date:hom(400)}]}},
    {id:'E',code:'KH-5',name:'Da Co Hen',phone:'0900000005',dob:'1975-01-01',record:{dienBien:[{date:hom(400)}]}},
  ],
});
const ten=l=>l.map(x=>x.c.id).sort().join(',');

console.log('--- 1. Nhom "Khach cu" ---');
nen(); vm.runInContext("App.state.cskhNhom='cu'; App.state.cskhThang=6;",ctx);
let l=CSKH.danhSach();
kiem('chi co A', ten(l)==='A', ten(l)||'(trong)');
kiem('KHONG co B (moi den 10 ngay truoc)', !l.some(x=>x.c.id==='B'));
kiem('KHONG co C (dang dieu tri do -> thuoc nhom khac)', !l.some(x=>x.c.id==='C'));
kiem('KHONG co D (em be -> thuoc nhom em be)', !l.some(x=>x.c.id==='D'));
kiem('KHONG co E (da co hen tuan sau)', !l.some(x=>x.c.id==='E'));

console.log('\n--- 2. Nhom "Dang dieu tri" va "Em be" ---');
vm.runInContext("App.state.cskhNhom='dangdt';",ctx);
kiem('chi co C', ten(CSKH.danhSach())==='C', ten(CSKH.danhSach()));
vm.runInContext("App.state.cskhNhom='embe';",ctx);
kiem('chi co D', ten(CSKH.danhSach())==='D', ten(CSKH.danhSach()));

console.log('\n--- 3. Doi moc "chua quay lai qua N thang" ---');
vm.runInContext("App.state.cskhNhom='cu'; App.state.cskhThang=24;",ctx);
kiem('moc 24 thang thi A (400 ngay) rot ra', !CSKH.danhSach().some(x=>x.c.id==='A'));
vm.runInContext("App.state.cskhThang=6;",ctx);
kiem('moc 6 thang thi A quay lai', CSKH.danhSach().some(x=>x.c.id==='A'));

console.log('\n--- 4. Thong tin lay tu ho so, khong go tay ---');
kiem('lan cuoi cua A dung', CSKH.lanCuoi(vm.runInContext("db.customers[0]",ctx))===hom(400));
kiem('dich vu da lam cua A', JSON.stringify(CSKH.dichVuDaLam({id:'A'}))==='["Cạo vôi"]',
     JSON.stringify(CSKH.dichVuDaLam({id:'A'})));
kiem('hang muc Bao gia KHONG tinh la da lam', CSKH.dichVuDaLam({id:'X'}).length===0);

console.log('\n--- 5. Ghi nhat ky ---');
const ghi=(cid,d,id)=>CSKH.save({preventDefault(){},target:{__d:d}},cid,id||'');
ghi('A',{date:hom(0),staffId:'s1',loiLeTan:'Nhac chi toi cao voi',loiKhach:'De chi sap xep',duDinh:'Có',ketQua:'Hiệu quả'});
let db5=vm.runInContext('db',ctx);
kiem('ghi duoc 1 lan', db5.cskh.length===1);
kiem('gan dung khach', db5.cskh[0].customerId==='A');
ghi('A',{date:hom(0),staffId:'s1',loiLeTan:'',loiKhach:'',ketQua:''});
kiem('khong ghi gi ca thi TU CHOI', vm.runInContext('db',ctx).cskh.length===1);
kiem('co bao ly do', /ít nhất một trong ba/.test(ctx.__TOAST||''), ctx.__TOAST);
ghi('A',{date:ISO(3),staffId:'s1',loiLeTan:'Goi ngay mai'});
kiem('khong ghi cuoc goi cho ngay tuong lai', vm.runInContext('db',ctx).cskh.length===1);
kiem('lan goi gan nhat cua A doc duoc', (CSKH.goiGanNhat({id:'A'})||{}).ketQua==='Hiệu quả');

console.log('\n'+bai.filter(Boolean).length+'/'+bai.length+' dat');
process.exit(bai.every(Boolean)?0:1);
