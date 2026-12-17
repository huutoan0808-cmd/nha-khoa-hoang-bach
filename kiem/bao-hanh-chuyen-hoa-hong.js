/* Bảo hành nối với lần làm trước (v278): cùng BS làm lại thì không đổi gì; BS khác làm
   thì tiền công BS cũ bị trừ, chuyển sang BS làm bảo hành, ghi vào tháng làm bảo hành. */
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
  +';try{ globalThis.QT=QT; globalThis.Treat=Treat;'
  +' globalThis.datDb=v=>{db=v;_noBang=null;}; globalThis.layDb=()=>db; }catch(e){}',ctx,{filename:'app.js'}); }
catch(e){ console.log('(app.js dung giua duong): '+e.message.split('\n')[0]); }
const {QT}=ctx;
const kiem=(t,ok)=>{console.log((ok?'DAT  ':'HONG ')+t); if(!ok) process.exitCode=1;};

const nen=(treatments,thuThem)=>{
  ctx.datDb(Object.assign({},ctx.layDb(),{
    customers:[{id:'k',name:'Khách'}],episodes:[],services:[],
    staff:[{id:'A',name:'BS A',role:'Bác sĩ'},{id:'B',name:'BS B',role:'Bác sĩ'},
           {id:'C',name:'BS C',role:'Bác sĩ'},{id:'P',name:'Phụ tá P',role:'Phụ tá'}],
    quyTrinh:[{id:'q1',ten:'Trám',nhom:['Trám'],buoc:[{b:'lam',t:'Trám',tien:100000},{b:'pt',t:'Phụ',tien:20000}]}],
    receipts:[{id:'r1',customerId:'k',date:'2026-10-05',amount:500000}].concat(thuThem||[]),
    treatments}));
  QT._thu=null;
};
const goc={id:'o',customerId:'k',tooth:'36',name:'Trám răng',group:'Trám',price:500000,status:'Hoàn tất',
  date:'2026-10-05',doctorId:'A',cd:[{b:'lam',s:'A',d:'2026-10-05'},{b:'pt',s:'P',d:'2026-10-05'}]};
const bh=(id,bs,ngay,them)=>Object.assign({id,customerId:'k',tooth:'36',name:'Trám răng',group:'Trám',price:0,
  status:'Hoàn tất',date:ngay,doctorId:bs,baoHanh:1,cd:[{b:'lam',s:bs,d:ngay}]},them||{});
const hh=(s,m)=>QT.hoaHong(s,m);

/* 1. Cùng BS làm bảo hành: không có dòng chuyển */
nen([Object.assign({},goc), bh('w1','A','2026-12-10')]);
kiem('cung BS: khong chuyen', QT.chuyenBaoHanh().length===0);
kiem('cung BS: thang 12 cua A = 0', hh('A','2026-12')===0);
kiem('tu noi dung lan truoc', QT.gocBaoHanh(ctx.layDb().treatments[1]).id==='o');

/* 2. BS khác: trừ A 100k, cộng B 100k ở tháng 12; tháng 10 của A giữ nguyên; phụ tá không đổi */
nen([Object.assign({},goc), bh('w1','B','2026-12-10')]);
kiem('khac BS: 2 dong chuyen', QT.chuyenBaoHanh().length===2);
kiem('khac BS: A thang 12 = -100.000', hh('A','2026-12')===-100000);
kiem('khac BS: B thang 12 = +100.000', hh('B','2026-12')===100000);
kiem('thang 10 cua A khong sua', hh('A','2026-10')===100000);
kiem('phu ta khong doi', hh('P','2026-12')===0 && hh('P','2026-10')===20000);

/* 3. Chuỗi A -> B -> C: lần 2 trừ B chứ không trừ A lần nữa */
nen([Object.assign({},goc), bh('w1','B','2026-11-10'), bh('w2','C','2026-12-10')]);
kiem('chuoi: A thang 11 -100k, B +100k', hh('A','2026-11')===-100000 && hh('B','2026-11')===100000);
kiem('chuoi: thang 12 B -100k, C +100k, A 0', hh('B','2026-12')===-100000 && hh('C','2026-12')===100000 && hh('A','2026-12')===0);

/* 4. Chọn "Không nối" thì không chuyển */
nen([Object.assign({},goc), bh('w1','B','2026-12-10',{bhGoc:'-'})]);
kiem('khong noi: khong chuyen', QT.chuyenBaoHanh().length===0);

/* 5. Bảo hành còn là Báo giá thì bỏ qua */
nen([Object.assign({},goc), bh('w1','B','2026-12-10',{status:'Báo giá'})]);
kiem('bao gia: khong chuyen', QT.chuyenBaoHanh().length===0);

/* 6. Khác răng thì không nối */
nen([Object.assign({},goc), bh('w1','B','2026-12-10',{tooth:'46'})]);
kiem('khac rang: khong noi', QT.chuyenBaoHanh().length===0);

/* 7. Chọn tay lần trước khác (bhGoc) */
const goc2=Object.assign({},goc,{id:'o2',name:'Điều trị tuỷ',date:'2026-11-01',cd:[{b:'lam',s:'C',d:'2026-11-01'}]});
nen([Object.assign({},goc), goc2, bh('w1','B','2026-12-10')]);
kiem('tu chon: uu tien cung ten (Tram, cua A)', QT.gocBaoHanh(ctx.layDb().treatments[2]).id==='o');
nen([Object.assign({},goc), goc2, bh('w1','B','2026-12-10',{bhGoc:'o2'})],
  [{id:'r2',customerId:'k',date:'2026-11-01',amount:500000}]);
/* C được trả theo tỷ lệ khách đã trả của o2 → C bị trừ đúng phần C đã nhận, B nhận đúng phần đó */
{ const c11=hh('C','2026-11'), c12=hh('C','2026-12'), b12=hh('B','2026-12'), a12=hh('A','2026-12');
  kiem('chon tay o2: tru C chu khong tru A', c11>0 && c12===-c11 && b12===c11 && a12===0);
  if(!(c11>0 && c12===-c11 && b12===c11 && a12===0)) console.log('   C11',c11,'C12',c12,'B12',b12,'A12',a12); }

/* 8. Bảng công đoạn vẫn vẽ được dòng chuyển */
nen([Object.assign({},goc), bh('w1','B','2026-12-10')]);
let ok=true; try{ const s=QT.bangThang ? String(QT.bangThang('2026-12')) : ''; ok = !s || /bảo hành/i.test(s); }catch(e){ ok=false; console.log(e.message); }
kiem('bang cong doan ve duoc dong bao hanh', ok);
