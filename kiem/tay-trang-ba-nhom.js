/* Tẩy trắng ba nhóm */
const fs=require('fs'), vm=require('vm'), path=require('path');
const G=path.join(__dirname,'..');
class FD{ constructor(f){ this.f=f; } entries(){ return Object.entries(this.f._v)[Symbol.iterator](); } }
const ctx={console,Date,JSON,Math,Set,Map,String,Object,Array,parseInt,parseFloat,isNaN,RegExp,FormData:FD,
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
  +';try{ globalThis.App=App; globalThis.Treat=Treat; globalThis.Cust=Cust; globalThis.custDebt=custDebt; globalThis.QT=QT;'
  +' globalThis.datDb=v=>{db=v;_noBang=null;}; globalThis.layDb=()=>db; }catch(e){}',ctx,{filename:'app.js'}); }
catch(e){ console.log('(app.js dung giua duong): '+e.message.split('\n')[0]); }
const {Treat,Cust,App}=ctx;
const kiem=(t,ok)=>{console.log((ok?'DAT  ':'HONG ')+t); if(!ok) process.exitCode=1;};
/* Tẩy trắng chia ba nhóm: bác sĩ 30%, bác sĩ 10%, trợ thủ khoán theo lần (v300) */
const {QT}=ctx; const goc=ctx.layDb();
const NV=[{id:'b30',role:'Bác sĩ',nhomHH:30},{id:'b10',role:'Bác sĩ',nhomHH:10},{id:'b0',role:'Bác sĩ điều trị'},
  {id:'ql',role:'Quản lý',nhomHH:30},{id:'tt',role:'Trợ thủ',nhomHH:10},{id:'pt',role:'Phụ tá'},{id:'lt',role:'Lễ tân',nhomHH:10}];
const nv=id=>NV.find(x=>x.id===id);
const mau=QT.MAU||QT.mau; kiem('doc duoc bo mau', Array.isArray(mau));
const kt=id=>mau.find(q=>q.id===id);
const T={id:'t',price:1000000,qty:1,total:1000000,discount:0};
const buoc=(q,b)=>kt(q).buoc.find(x=>x.b===b);
const tien=(q,b,ai)=>Math.round(QT.tienBuocDay(T,kt(q),buoc(q,b),nv(ai)));
const la=(ten,q,b,ai,mong)=>{const c=tien(q,b,ai); kiem(ten+' = '+mong+(c===mong?'':' (ra '+c+')'), c===mong);};
la('tay trang, BS 30 tu van','qt_tay','ty_tv','b30',30000);
la('tay trang, BS 30 lam','qt_tay','ty_lam','b30',270000);
la('tay trang, quan ly muc 30 lam','qt_tay','ty_lam','ql',270000);
la('tay trang, BS 10 tu van','qt_tay','ty_tv','b10',10000);
la('tay trang, BS 10 lam','qt_tay','ty_lam','b10',90000);
la('tay trang, BS chua dat muc lam','qt_tay','ty_lam','b0',90000);
for(const a of ['tt','pt','lt']){ la('tay trang, '+a+' tu van','qt_tay','ty_tv',a,10000); la('tay trang, '+a+' lam','qt_tay','ty_lam',a,50000); }
for(const a of ['b30','tt']) for(const b of kt('qt_prf').buoc)
  kiem('PRF '+b.b+' '+a+' khoan 25k', QT.tienBuocDay(T,kt('qt_prf'),b,nv(a))===25000);
la('vecni, BS 30 lam','qt_duphong','dp_fluor','b30',270000);
la('vecni, tro thu lam','qt_duphong','dp_fluor','tt',90000);
la('gan hot, tro thu tu van','qt_hot','ho_tv','tt',10000);
la('tieu phau, BS 30 mo chinh','qt_tieuphau','tp_mo','b30',240000);
/* Dòng mô tả ở form tick: trả khoán thì không kèm mức % */
kiem('mo ta tro thu la tien theo lan', /50.000/.test(QT.moTaBuocCho(buoc('qt_tay','ty_lam'),nv('tt'))));
kiem('mo ta bac si la phan tram', /%/.test(QT.moTaBuocCho(buoc('qt_tay','ty_lam'),nv('b30'))));
/* Bộ mẫu: các bước tính % phải cộng đủ 100, và một tên dịch vụ chỉ thuộc một kỹ thuật */
for(const id of ['qt_cn_maccai','qt_cn_khay','qt_cn_som','qt_nep','qt_hot','qt_duphong','qt_tay']){
  const s=kt(id).buoc.reduce((a,b)=>a+(+b.tt||0),0); kiem(id+' ty trong cong lai 100'+(s===100?'':' (ra '+s+')'), s===100); }
const dem={}; mau.forEach(q=>(q.dv||[]).forEach(n=>dem[n]=(dem[n]||0)+1));
kiem('khong dich vu nao thuoc hai ky thuat', Object.values(dem).every(n=>n===1));
/* Ghép dịch vụ -> kỹ thuật bằng chính QT.cua */
ctx.datDb(Object.assign({},goc,{quyTrinh:JSON.parse(JSON.stringify(mau)),staff:NV,treatments:[]}));
const cua=(name,group)=>{const q=QT.cua({name,group}); return q&&q.id;};
for(const [n,g,id] of [['Khay chỉnh nha trong suốt','Chỉnh nha',null],['Tái khám','Khám','qt_kham'],
  ['Cắt chỉ (điều trị tại nha khoa)','Nhổ răng','qt_kham'],['Màng giàu tiểu cầu PRF','Nhổ răng','qt_prf'],
  ['Tiểu phẫu răng khôn lệch','Nhổ răng','qt_tieuphau']]) if(id) kiem(n+' -> '+id, cua(n,g)===id);
for(const n of kt('qt_hot').dv) kiem(n+' -> qt_hot', cua(n,'Thẩm mỹ')==='qt_hot');
/* Form sửa công đoạn: giữ rồi xoá được ô khoán trợ thủ */
ctx.App.toast=()=>{}; QT.bang=()=>{}; QT.bangNhom=()=>{};
const luu=v=>QT.buocSave({preventDefault(){},target:{_v:v}},'qt_tay','ty_lam');
const b2=()=>ctx.layDb().quyTrinh.find(q=>q.id==='qt_tay').buoc.find(b=>b.b==='ty_lam');
luu({t:'Làm',tt:'90',p10:'9',p30:'27',tien:'',tienTT:'60000'});
kiem('luu o rieng tro thu', b2().tienTT===60000 && b2().p30===27);
luu({t:'Làm',tt:'90',p10:'9',p30:'27',tien:'',tienTT:''});
kiem('de trong thi bo khoan', b2().tienTT===undefined);
kiem('bo khoan roi tro thu ve %', Math.round(QT.tienBuocDay(T,{truLab:false},b2(),nv('tt')))===90000);
ctx.datDb(goc);
