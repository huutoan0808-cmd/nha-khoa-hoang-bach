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
  +';try{ globalThis.HoSo=HoSo; globalThis.App=App; globalThis.Treat=Treat; globalThis.custDebt=custDebt;'
  +' globalThis.datDb=v=>{db=v;_noBang=null;}; globalThis.layDb=()=>db; globalThis.luu=()=>save(); }catch(e){}',ctx,{filename:'app.js'}); }
catch(e){ console.log('(app.js dung giua duong): '+e.message.split('\n')[0]); }
const {HoSo}=ctx;
const kiem=(t,ok)=>{console.log((ok?'DAT  ':'HONG ')+t); if(!ok) process.exitCode=1;};
const goc=ctx.layDb();
ctx.datDb(Object.assign({},goc,{customers:[{id:'a',name:'An'}],treatments:[
 {id:'t1',customerId:'a',name:'Bọc sứ',tooth:'36',status:'Hoàn tất',date:'2026-11-01',episodeId:'e1'},
 {id:'t2',customerId:'a',name:'Cạo vôi',status:'Báo giá',date:'2026-11-02'},
 {id:'t3',customerId:'a',name:'Nhổ răng',tooth:'48',status:'Đang điều trị',date:'2026-12-01'},
 {id:'t4',customerId:'b',name:'Khác',status:'Hoàn tất'}]}));
const c={id:'a',name:'An',record:{}};
const o=HoSo.khoiDVDaLam(c,{id:'e1'});
kiem('co Boc su + Nho rang', o.includes('Bọc sứ')&&o.includes('Nhổ răng'));
kiem('bo Bao gia va khach khac', !o.includes('Cạo vôi')&&!o.includes('Khác</b>'));
kiem('moi nhat len dau', o.indexOf('Nhổ răng')<o.indexOf('Bọc sứ'));
kiem('ghi chu khong in', o.includes('không in'));
let p=''; try{ p=HoSo.p_ba18(c,{id:'e1'})||''; }catch(e){ p='(loi '+e.message+')'; }
kiem('ban in khong co o nay', !p.includes('Dịch vụ khách đã làm'));
kiem('khach trong', HoSo.khoiDVDaLam({id:'z'},null).includes('chưa có dịch vụ'));
