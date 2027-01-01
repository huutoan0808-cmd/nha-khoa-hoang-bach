/* Đặt chốt / đổi vật liệu: cộng thêm 10%, ngoài tổng công đoạn */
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
  +';try{ globalThis.App=App; globalThis.Treat=Treat; globalThis.Cust=Cust; globalThis.custDebt=custDebt; globalThis.QT=QT; globalThis.migrate=migrate;'
  +' globalThis.datDb=v=>{db=v;_noBang=null;}; globalThis.layDb=()=>db; }catch(e){}',ctx,{filename:'app.js'}); }
catch(e){ console.log('(app.js dung giua duong): '+e.message.split('\n')[0]); }
const {Treat,Cust,App}=ctx;
const kiem=(t,ok)=>{console.log((ok?'DAT  ':'HONG ')+t); if(!ok) process.exitCode=1;};
const {QT}=ctx, goc=ctx.layDb(), chep=x=>JSON.parse(JSON.stringify(x));
ctx.App.toast=()=>{}; QT.bang=()=>{}; QT.bangNhom=()=>{};
const q=(QT.MAU||QT.mau).find(x=>x.id==='qt_noinha'), B=m=>q.buoc.find(b=>b.b===m);
const T={id:'t',price:1000000,qty:1,total:1000000,discount:0};
const tien=(m,hh)=>Math.round(QT.tienBuocDay(T,q,B(m),{id:'x',role:'Bác sĩ',nhomHH:hh}));
kiem('tong khong gom dat chot = 90', QT.tongPct(q)===90);
kiem('BS 30: tram 30k + chot 30k', tien('nn_tram',30)===30000 && tien('nn_chot',30)===30000);
kiem('BS 10: tram 10k + chot 10k', tien('nn_tram',10)===10000 && tien('nn_chot',10)===10000);
kiem('ca cu giu nguyen tien 60k / 20k', tien('nn_tramchot',30)===60000 && tien('nn_tramchot',10)===20000);
kiem('cach moi bang dung cach cu', tien('nn_tram',30)+tien('nn_chot',30)===tien('nn_tramchot',30));

/* Đủ công đoạn: chốt không bắt buộc, trám có chốt kiểu cũ tính như trám kết thúc */
const thuong=QT.buocThuong(q).map(b=>b.b), thieu=thuong.filter(x=>x!=='nn_tram');
const cuaGoc=QT.cua; QT.cua=()=>q;
const d=chep(goc||{}); d.treatments=[{id:'t',cd:[]}]; ctx.datDb(d);
kiem('du cong doan khong doi chot', Cust.duCongDoan(['t'],thuong,[])===true);
kiem('thieu tram ma co chot thi chua du', Cust.duCongDoan(['t'],thieu.concat('nn_chot'),[])===false);
kiem('ca cu tramchot van du', Cust.duCongDoan(['t'],thieu.concat('nn_tramchot'),[])===true);
const dem=ds=>QT.demXong(q,{cd:ds.map(b=>({b}))});
kiem('dem: chot khong tinh', dem(['nn_tram','nn_chot'])===1);
kiem('dem: ca tick ca hai chi la mot', dem(['nn_tram','nn_tramchot'])===1);
kiem('dem: khong co quy trinh khong vo', QT.demXong(null,{})===0);
QT.cua=cuaGoc;
const iCu=q.buoc.findIndex(b=>b.b==='nn_tramchot');
kiem('doi cho nhay qua dong cu', QT.buocKe(q,iCu-1,1)===iCu+1 && QT.buocKe(q,iCu+1,-1)===iCu-1 && QT.buocKe(q,0,-1)===-1);

/* Chuyển đổi dữ liệu đang chạy thật */
const cuDb=sua=>{ const x=chep(goc), y=x.quyTrinh.find(z=>z.id==='qt_noinha');
  y.buoc=chep(q.buoc).filter(b=>b.b!=='nn_chot'); const c=y.buoc.find(b=>b.b==='nn_tramchot');
  delete c.cu; delete c.thay; y._up=1; if(sua) sua(c); ctx.datDb(x); return y; };
let y=cuDb(); kiem('truoc khi doi la 110', QT.tongPct(y)===110);
ctx.migrate(); y=ctx.layDb().quyTrinh.find(z=>z.id==='qt_noinha');
kiem('doi xong con 90, co dong chot', QT.tongPct(y)===90 && y.buoc.some(b=>b.b==='nn_chot'&&b.them) && y._up>1);
const sau=JSON.stringify(y); ctx.migrate();
kiem('chay lai khong nhan doi', JSON.stringify(ctx.layDb().quyTrinh.find(z=>z.id==='qt_noinha'))===sau);
cuDb(c=>{c.tt=25;}); ctx.migrate(); y=ctx.layDb().quyTrinh.find(z=>z.id==='qt_noinha');
kiem('quan ly da sua so thi khong dung', !y.buoc.some(b=>b.b==='nn_chot') && QT.tongPct(y)===115);

/* Sửa trong Cài đặt */
cuDb(); ctx.migrate();
const luu=v=>QT.buocSave({preventDefault(){},target:{_v:v}},'qt_noinha','nn_chot');
const chot=()=>ctx.layDb().quyTrinh.find(z=>z.id==='qt_noinha').buoc.find(b=>b.b==='nn_chot');
luu({t:'Chốt',tt:'15',p10:'1.5',p30:'4.5',them:'1'}); kiem('luu giu co cong them', chot().them===1 && chot().tt===15);
luu({t:'Chốt',tt:'15',p10:'1.5',p30:'4.5'}); kiem('bo tick thi thanh cong doan thuong', !chot().them);
/* Đổi tên công đoạn nào cũng được: mã giữ nguyên nên ca cũ không mất, mở lại app không bị trả tên */
cuDb(); ctx.migrate();
{ const Q=()=>ctx.layDb().quyTrinh.find(z=>z.id==='qt_noinha'), truoc=chep(Q().buoc);
  const so=x=>x==null?'':String(x);
  truoc.filter(b=>!b.cu).forEach((b,i)=>QT.buocSave({preventDefault(){},target:{_v:{t:'Tên mới '+i,tt:so(b.tt),p10:so(b.p10),p30:so(b.p30),tien:so(b.tien),tienTT:so(b.tienTT),...(b.them?{them:'1'}:{})}}},'qt_noinha',b.b));
  ctx.migrate(); ctx.migrate();
  const sau=Q().buoc;
  kiem('doi ten moi cong doan, mo lai app van giu', sau.filter(b=>!b.cu).every((b,i)=>b.t==='Tên mới '+i));
  kiem('doi ten khong doi ma, so va khong them dong', sau.length===truoc.length && sau.every((b,i)=>b.b===truoc[i].b && b.tt===truoc[i].tt && b.p30===truoc[i].p30 && !b.them===!truoc[i].them)); }
ctx.datDb(goc);

/* Gộp với v326: ẩn bước đã làm, chuyển hoa hồng, và "Chọn tất cả" không tick phần cộng thêm */
{ const QC=QT.cua, d2=chep(goc), ten=(d2.staff[0]||{}).id||'A';
  const noi=d2.quyTrinh.find(z=>z.id==='qt_noinha'); QT.cua=()=>noi;
  const ve=(cd,v,bs)=>{ const x=chep(d2); x.treatments=[{id:'t',name:'Nội nha',tooth:'36',cd}]; ctx.datDb(x); return Cust.khoiCongDoanNhieu(['t'],v||null,bs||ten,[]); };
  const o=(ht,b)=>(ht.match(new RegExp('<input[^>]*value="'+b+'"[^>]*>'))||[''])[0];
  const thuong=noi.buoc.filter(b=>!b.them&&!b.cu).map(b=>b.b), lam=(bs,...m)=>m.map(b=>({b,s:bs,d:'2026-12-20'}));
  let ht=ve([]);
  kiem('ca moi: dong chot co o, de tu tay tick; khong hien dong cu', o(ht,'nn_chot').includes('data-them') && !o(ht,'nn_tramchot') && ht.includes('(cộng thêm)'));
  ht=ve(lam(ten,...thuong));
  kiem('lam het buoc thuong: van tick them duoc dat chot, khong con Chon tat ca', !!o(ht,'nn_chot') && !ht.includes('cdTatCa'));
  ht=ve(lam('khac','nn_chot'));
  kiem('nguoi khac da dat chot: mang ca hai dau', o(ht,'nn_chot').includes('data-xong') && o(ht,'nn_chot').includes('data-them'));
  ht=ve(lam('khac','nn_tramchot'));
  kiem('ca cu co tramchot: tram khong bi Chon tat ca tick doi', o(ht,'nn_tramchot').includes('data-them') && o(ht,'nn_tram').includes('data-them') && ht.includes('đã tính ở dòng có đặt chốt'));
  QT.cua=QC; }
ctx.datDb(goc);
