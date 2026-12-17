/* Báo cáo chấm công tháng: ngày nghỉ (có phép / không phép) và giờ về trễ (chấm ra sau giờ đóng cửa).
   Kèm: lịch nghỉ trên Tổng quan mặc định mở dạng Tháng. */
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
  Cloud:{configured(){return true;},loggedIn(){return true;},who(){return 'ql@vi-du.test';}},
  Sync:{status(){return{k:'ok',t:''};},snapshot(){}},confirm:()=>true,alert(){}};
ctx.window=ctx;ctx.globalThis=ctx;ctx.self=ctx;
vm.createContext(ctx);
for(const f of ['config.js','danhgia.js','congviec.js','luong.js'])
  vm.runInContext(fs.readFileSync(path.join(G,f),'utf8'),ctx,{filename:f});
try{ vm.runInContext(fs.readFileSync(path.join(G,'app.js'),'utf8')
  +';try{ globalThis.App=App; globalThis.SCREENS=SCREENS; globalThis.Att=Att; globalThis.Nghi=Nghi; globalThis.datDb=v=>{db=v;}; }catch(e){}',
  ctx,{filename:'app.js'}); }catch(e){ console.log('(app.js dung giua duong): '+e.message.split('\n')[0]); }
const {SCREENS,Att,Nghi}=ctx;
if(!SCREENS||!Att||!Nghi){console.log('THAT BAI: khong lay duoc App');process.exit(1);}
vm.runInContext('App.toast=function(){};App.render=function(){};save=function(){};',ctx);

const bai=[];
const kiem=(t,ok,them)=>{bai.push(!!ok);console.log((ok?'DAT  ':'HONG ')+t+(them?'   — '+them:''));};

/* Lấy THÁNG TRƯỚC để cả tháng đã qua, không vướng "tính tới hôm qua" */
const now=new Date(); const p=new Date(now.getFullYear(), now.getMonth()-1, 1);
const M=p.getFullYear()+'-'+String(p.getMonth()+1).padStart(2,'0');
const soNgay=new Date(p.getFullYear(), p.getMonth()+1, 0).getDate();
const d=n=>M+'-'+String(n).padStart(2,'0');

ctx.datDb({
  clinic:{}, customers:[], receipts:[], treatments:[], appointments:[], services:[],
  congViec:[], baoCao:[], thongBao:[], cskh:[], chi:[], chiVanHanh:[],
  inventory:[], bangLuong:[], bonuses:[], giaLab:[], quyTrinh:[],
  staff:[
    {id:'a', name:'Chi Lan', role:'Phụ tá', email:'ql@vi-du.test', perm:'quanly', active:true},
    {id:'z', name:'Chua Dung App', role:'Phụ tá', perm:'trothu', active:true},
  ],
  attLog:[], nghiPhep:[],
});
const db=vm.runInContext('db',ctx);
const dong=Att.ca(d(1))[1].e;                       // giờ đóng cửa (phút)
const m2=m=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
const vao=m2(Att.ca(d(1))[0].s);
/* Chị Lan đi làm mọi ngày, trừ ngày 5, 6, 7, 8. Ngày 2 có đơn nghỉ buổi chiều mà vẫn chấm vào. */
for(let i=1;i<=soNgay;i++){
  if([5,6,7,8].includes(i)) continue;
  let ra=m2(dong);
  if(i===10) ra=m2(dong+45);   // về trễ 45 phút
  if(i===11) ra=m2(dong+90);   // về trễ 1g30
  if(i===12) ra=m2(dong+3);    // trong khoảng cho phép -> không tính
  db.attLog.push({id:'l'+i, staffId:'a', date:d(i), inAt:vao, outAt:ra, net:'clinic'});
}
db.nghiPhep.push(
  {id:'n1', staffId:'a', loai:'Cả ngày',    tuNgay:d(5), denNgay:d(6), trangThai:'Đã duyệt'},
  {id:'n2', staffId:'a', loai:'Buổi sáng',  tuNgay:d(7), denNgay:d(7), trangThai:'Đã duyệt'},
  {id:'n3', staffId:'a', loai:'Cả ngày',    tuNgay:d(8), denNgay:d(8), trangThai:'Từ chối'},
  {id:'n4', staffId:'a', loai:'Buổi chiều', tuNgay:d(2), denNgay:d(2), trangThai:'Đã duyệt'},
);

console.log('--- Ve tre ---');
const s=Att.summary('a',M);
kiem('dem 2 ngay ve tre (bo ngay chi tre 3 phut)', s.veTre===2, 'ra '+s.veTre);
kiem('tong 135 phut ve tre', s.phutVeTre===135, 'ra '+s.phutVeTre);
kiem('ve tre KHONG lam tang cong', s.cong<=soNgay-4+0.001, 'cong '+s.cong);

console.log('\n--- Ngay nghi ---');
const ng=Att.nghiThang(db.staff[0],M);
/* 5,6 có phép (2) + 7 nửa có phép nửa không (0,5/0,5) + 8 bị từ chối -> không phép (1) + 2 nửa có phép */
kiem('co phep = 3', ng.coPhep===3, 'ra '+ng.coPhep);
kiem('khong phep = 1,5', ng.khongPhep===1.5, 'ra '+ng.khongPhep);
kiem('nguoi chua cham cong lan nao -> 0 ngay nghi', (()=>{const r=Att.nghiThang(db.staff[1],M);return r.coPhep+r.khongPhep===0;})());

console.log('\n--- Bang tren man Nhan su ---');
vm.runInContext("App.state.hrTab='attendance'; App.state.ccThang='"+M+"';",ctx);
const html=SCREENS.hr();
const moc=html.indexOf('<h2>Tổng hợp tháng');
kiem('co bang tong thang', moc>=0);
const t=html.slice(moc);
kiem('tieu de dung thang da chon', t.startsWith('<h2>Tổng hợp tháng '+M.slice(5)+'/'+M.slice(0,4)));
kiem('co cot Ngay nghi + Ve tre', t.includes('>Ngày nghỉ</th>') && t.includes('>Về trễ</th>'));
kiem('hien 4,5 ngay nghi', t.includes('<b>4,5</b>'));
kiem('hien 3 co phep / 1,5 khong phep', t.includes('3 có phép') && t.includes('1,5 không phép'));
kiem('hien 2g15 ve tre', t.includes('<b>'+vm.runInContext('gioPhut(135)',ctx)+'</b>'));
kiem('co nut tai CSV', t.includes("Att.xuatThang('"+M+"')"));

console.log('\n--- Tong quan: lich nghi mac dinh dang Thang ---');
vm.runInContext("delete App.state.npView;",ctx);
const tq=Nghi.theTongQuan();
kiem('mo san dang Thang', /thang-lich|lich-thang/.test(tq) || /class="[^"]*active[^"]*"[^>]*>\s*Tháng/.test(tq), 'kiem tay neu hong');

console.log('\n'+bai.filter(Boolean).length+'/'+bai.length+' dat');
process.exit(bai.every(Boolean)?0:1);
