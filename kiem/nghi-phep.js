/* Nghỉ phép / về sớm / đi trễ — theo thông báo lịch cuối tuần của phòng khám:
   báo trước 3 ngày thì ghi nhận luôn; từ 01/01/2027 đơn vướng quy định thì app KHÔNG nhận,
   kêu xin trực tiếp quản lý và báo cho quản lý; mỗi khung giờ chỉ một người về sớm;
   trong phòng phải còn ít nhất 2 trợ thủ. */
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
  Cloud:{configured(){return true;},loggedIn(){return true;},who(){return ctx.__AI;}},
  Sync:{status(){return{k:'ok',t:''};},snapshot(){}},
  confirm:(m)=>{ctx.__HOI=m;return ctx.__OK!==false;},alert(){},
};
ctx.window=ctx;ctx.globalThis=ctx;ctx.self=ctx;
ctx.FormData=function(t){this._e=Object.entries(t.__d||{});};
ctx.FormData.prototype.entries=function(){return this._e;};
vm.createContext(ctx);
for(const f of ['config.js','danhgia.js','congviec.js'])
  vm.runInContext(fs.readFileSync(path.join(G,f),'utf8'),ctx,{filename:f});
try{ vm.runInContext(fs.readFileSync(path.join(G,'app.js'),'utf8')
  +';try{ globalThis.Nghi=Nghi; globalThis.CV=CV; globalThis.LoiNS=LoiNS; globalThis.Att=Att; globalThis.gioVao8=gioVao8; globalThis.datDb=v=>{db=v;}; }catch(e){}',ctx,{filename:'app.js'}); }
catch(e){ console.log('(app.js dung giua duong): '+e.message.split('\n')[0]); }
const Nghi=ctx.Nghi;
if(!Nghi||!Nghi.soat){console.log('THAT BAI');process.exit(1);}
vm.runInContext('App.modal=function(t,b){globalThis.__MODAL=t+" "+b;};App.toast=function(m){globalThis.__TOAST=m;};App.render=function(){};'
  +'App.closeModal=function(){};save=function(){};',ctx);

const bai=[];
const kiem=(t,ok,them)=>{bai.push(!!ok);console.log((ok?'DAT  ':'HONG ')+t+(them?'   — '+them:''));};
const ISO=d=>new Date(Date.now()+d*86400000).toISOString().slice(0,10);

const nen=()=>ctx.datDb({
  clinic:{}, staff:[
    {id:'q',name:'Quan Ly',role:'Quản lý',email:'ql@vi-du.test',perm:'quanly',active:true},
    {id:'t1',name:'Thao',  role:'Phụ tá', email:'t1@vi-du.test',perm:'trothu',active:true},
    {id:'t2',name:'Ngan',  role:'Phụ tá', email:'t2@vi-du.test',perm:'trothu',active:true},
    {id:'t3',name:'Vi',    role:'Phụ tá', email:'t3@vi-du.test',perm:'trothu',active:true},
  ],
  customers:[],receipts:[],treatments:[],appointments:[],congViec:[],baoCao:[],thongBao:[],
  nghiPhep:[], cskh:[], chi:[], chiVanHanh:[], inventory:[], services:[], attLog:[], loiNS:[],
});
const gui=(ai,d)=>{ctx.__AI=ai;ctx.__MODAL='';Nghi.save({preventDefault(){},target:{__d:d}}, d.__id||'');};
const don=()=>vm.runInContext('db.nghiPhep',ctx);
const tb=()=>vm.runInContext('db.thongBao',ctx);
const them=d=>don().push(Object.assign({id:'tay'+don().length,trangThai:'Đã duyệt'},d));
/* Đơn vừa gửi bị chặn: không lưu thêm, hộp thoại kêu xin trực tiếp quản lý, quản lý nhận thông báo */
let soTruoc=0, tbTruoc=0;
const thu=(ai,d)=>{soTruoc=don().length;tbTruoc=tb().length;gui(ai,d);};
const biChan=()=>don().length===soTruoc && /xin trực tiếp quản lý/.test(ctx.__MODAL) && tb().length===tbTruoc+1
  && tb().some(x=>x.loai==='nghichan' && x.choAi==='q');

console.log('--- 1. Bao truoc 3 ngay thi ghi nhan luon ---');
nen();
gui('t1@vi-du.test',{staffId:'t1',loai:'Cả ngày',tuNgay:ISO(5),denNgay:'',lyDo:'Viec nha'});
kiem('ghi duoc 1 don', don().length===1);
kiem('trang thai = Da duyet', don()[0].trangThai==='Đã duyệt', don()[0].trangThai);
kiem('khong lam phien quan ly', tb().length===0, tb().length+' thong bao');

console.log('\n--- 2. Xin gap duoi 3 ngay -> khong nhan, bao quan ly ---');
nen();
thu('t1@vi-du.test',{staffId:'t1',loai:'Cả ngày',tuNgay:ISO(1),lyDo:'Con om'});
kiem('khong nhan don, keu xin truc tiep quan ly', biChan(), ctx.__MODAL.slice(0,60));
kiem('thong bao noi ro ai xin gi, ly do', /Thao/.test(tb()[0].noiDung) && /báo gấp/.test(tb()[0].noiDung) && /Con om/.test(tb()[0].noiDung), tb()[0].noiDung);
thu('t1@vi-du.test',{staffId:'t1',loai:'Cả ngày',tuNgay:ISO(2),lyDo:'x'});
kiem('2 ngay van la gap', biChan());
gui('t1@vi-du.test',{staffId:'t1',loai:'Cả ngày',tuNgay:ISO(3),lyDo:'x'});
kiem('dung 3 ngay thi duoc', don().length===1);
nen(); ctx.__OK=true;
gui('ql@vi-du.test',{staffId:'t1',loai:'Cả ngày',tuNgay:ISO(1),lyDo:'x'});
kiem('quan ly nhap ho: hoi lai roi ghi nhan', /vướng quy định/.test(ctx.__HOI) && don()[0].trangThai==='Đã duyệt' && don()[0].duyetBoi==='q');
nen(); ctx.__OK=false;
gui('ql@vi-du.test',{staffId:'t1',loai:'Cả ngày',tuNgay:ISO(1),lyDo:'x'});
kiem('quan ly bam Huy thi khong luu', don().length===0); ctx.__OK=true;

console.log('\n--- 3. Mot khung gio chi MOT nguoi ve som ---');
nen();
gui('t1@vi-du.test',{staffId:'t1',loai:'Về sớm',tuNgay:ISO(10),gio:'17:00',lyDo:'x'});
kiem('nguoi dau duoc ghi nhan luon', don()[0].trangThai==='Đã duyệt');
thu('t2@vi-du.test',{staffId:'t2',loai:'Về sớm',tuNgay:ISO(10),gio:'17:00',lyDo:'y'});
kiem('nguoi thu hai cung khung gio -> khong nhan', biChan());
kiem('noi ro vuong ai', /Thao/.test(tb()[0].noiDung) && /Thao/.test(ctx.__MODAL), tb()[0].noiDung);
gui('t3@vi-du.test',{staffId:'t3',loai:'Về sớm',tuNgay:ISO(10),gio:'15:00',lyDo:'z'});
kiem('khung gio KHAC thi khong vuong', don()[1] && don()[1].trangThai==='Đã duyệt');
gui('t3@vi-du.test',{staffId:'t3',loai:'Vào trễ',tuNgay:ISO(11),gio:'09:00',lyDo:'vao tre'});
kiem('vao tre KHONG chiem suat ve som', don()[2].trangThai==='Đã duyệt', '');

console.log('\n--- 4. Trong phong phai con it nhat 2 tro thu ---');
nen();
gui('t1@vi-du.test',{staffId:'t1',loai:'Cả ngày',tuNgay:ISO(10),lyDo:'a'});
kiem('1 tro thu nghi, con 2 -> duoc', don()[0].trangThai==='Đã duyệt');
thu('t2@vi-du.test',{staffId:'t2',loai:'Cả ngày',tuNgay:ISO(10),lyDo:'b'});
kiem('2 tro thu nghi, con 1 -> khong nhan', biChan());
kiem('noi ro con may nguoi', /chỉ còn 1 trợ thủ/.test(ctx.__MODAL), tb()[0].noiDung);
kiem('quan ly nghi thi KHONG tinh vao so tro thu',
     (gui('ql@vi-du.test',{staffId:'q',loai:'Cả ngày',tuNgay:ISO(10),lyDo:'c'}), don()[1].trangThai==='Đã duyệt'),
     don()[1].trangThai);

console.log('\n--- 5. Quan ly duyet / tu choi ---');
nen();
/* Đơn chờ duyệt gửi từ bản cũ vẫn phải duyệt / từ chối được */
them({staffId:'t1',loai:'Cả ngày',tuNgay:ISO(1),lyDo:'gap',trangThai:'Chờ duyệt'});
const id=don()[0].id;
ctx.__AI='t1@vi-du.test';
Nghi.quyet(id,true);
kiem('nhan vien thuong KHONG duyet duoc', don()[0].trangThai==='Chờ duyệt', don()[0].trangThai);
ctx.__AI='ql@vi-du.test'; ctx.__OK=true;
Nghi.quyet(id,true);
kiem('quan ly duyet duoc', don()[0].trangThai==='Đã duyệt');
kiem('bao lai cho nguoi xin', tb().some(x=>x.choAi==='t1' && /DUYỆT/.test(x.noiDung)),
     JSON.stringify(tb().map(x=>x.choAi+':'+x.noiDung.slice(0,30))));
Nghi.quyet(id,false);
kiem('tu choi duoc', don()[0].trangThai==='Từ chối');

console.log('\n--- 6. Chan nhung thu vo ly ---');
nen();
gui('t1@vi-du.test',{staffId:'t1',loai:'Cả ngày',tuNgay:ISO(10),denNgay:ISO(5),lyDo:'x'});
kiem('den ngay truoc tu ngay -> khong ghi', don().length===0);
kiem('co bao ly do', /Đến ngày phải sau/.test(ctx.__TOAST||''), ctx.__TOAST);

console.log('\n--- 7. Chu thich day du ba loai ---');
const ct=vm.runInContext('NP_CHU_THICH',ctx);
kiem('co du 3 chu thich', ct.length===3, ct.map(x=>x[0]).join(', '));
kiem('co "Nghi phep"', ct.some(x=>x[0]==='Nghỉ phép'));
kiem('co "Ve som"',    ct.some(x=>x[0]==='Về sớm'));
kiem('co "Di tre"',    ct.some(x=>x[0]==='Đi trễ'));


console.log('\n--- 8. Han muc luot ve som moi tuan ---');
nen();
/* Bs Mai lam ca T7 va CN -> duoc bu 2 buoi ve som trong tuan */
vm.runInContext("db.staff.push({id:'m',name:'Bs Mai',role:'Bác sĩ điều trị',email:'m@vi-du.test',perm:'bacsi',active:true,veSomTuan:2});",ctx);
/* Ngày phải tính theo hôm nay: ghi cứng 07-14/12/2026 thì qua ngày đó là đơn thành
   "xin gấp", bài kiểm hỏng dù app đúng. Lấy thứ Hai đầu tiên cách ít nhất 7 ngày. */
let cach=7; while(new Date(ISO(cach)+'T00:00:00Z').getUTCDay()!==1) cach++;
const T2=ISO(cach), T3=ISO(cach+1), T4b=ISO(cach+2), CN=ISO(cach+6), T2SAU=ISO(cach+7);
kiem('tuan co dinh: 09/12/2026 thuoc 07/12 - 13/12',
     JSON.stringify(Nghi.tuanCua('2026-12-09'))===JSON.stringify(['2026-12-07','2026-12-13']));
kiem('tuan cua thu Tu la thu Hai - Chu nhat', JSON.stringify(Nghi.tuanCua(T4b))===JSON.stringify([T2,CN]),
     JSON.stringify(Nghi.tuanCua(T4b)));
kiem('chua dung luot nao', Nghi.conLuot('m',T4b).con===2, JSON.stringify(Nghi.conLuot('m',T4b)));
gui('m@vi-du.test',{staffId:'m',loai:'Về sớm',tuNgay:T2,gio:'16:00',lyDo:'bu T7'});
gui('m@vi-du.test',{staffId:'m',loai:'Về sớm',tuNgay:T3,gio:'16:00',lyDo:'bu CN'});
kiem('hai luot dau duoc ghi nhan', don()[0].trangThai==='Đã duyệt' && don()[1].trangThai==='Đã duyệt',
     don().map(x=>x.trangThai).join(','));
kiem('da dung het 2/2', Nghi.conLuot('m',T4b).con===0, JSON.stringify(Nghi.conLuot('m',T4b)));
thu('m@vi-du.test',{staffId:'m',loai:'Về sớm',tuNgay:T4b,gio:'16:00',lyDo:'xin them'});
kiem('luot thu ba -> khong nhan', biChan());
kiem('noi ro da dung bao nhieu', /đã dùng 2\/2 lượt về sớm/.test(ctx.__MODAL));

console.log('\n--- 9. Sang TUAN SAU thi luot dat lai ---');
gui('m@vi-du.test',{staffId:'m',loai:'Về sớm',tuNgay:T2SAU,gio:'16:00',lyDo:'tuan sau'});
kiem('tuan sau duoc ghi nhan luon', don()[2].trangThai==='Đã duyệt', don()[2].trangThai);
kiem('tuan truoc van 0 luot con', Nghi.conLuot('m',T4b).con===0);
kiem('tuan sau con 1 luot', Nghi.conLuot('m',T2SAU).con===1, JSON.stringify(Nghi.conLuot('m',T2SAU)));

console.log('\n--- 10. De trong han muc = khong dem ---');
nen();
vm.runInContext("db.staff.push({id:'k',name:'Khong Han',role:'Phụ tá',email:'k@vi-du.test',perm:'trothu',active:true});",ctx);
kiem('conLuot tra ve null khi chua dat han muc', Nghi.conLuot('k',T4b)===null);
/* Theo luật Gò Quao (về 17:00 không tính lượt) để chỉ còn hạn mức riêng được kiểm */
ctx.__rg=vm.runInContext('laRachGia',ctx); vm.runInContext('laRachGia=()=>false',ctx);
for (let i=0;i<4;i++) gui('k@vi-du.test',{staffId:'k',loai:'Về sớm',tuNgay:ISO(cach+i),gio:'17:00',lyDo:'x'});
vm.runInContext('laRachGia=__rg',ctx);
kiem('xin 4 luot deu duoc ghi nhan', don().filter(x=>x.trangThai==='Đã duyệt').length===4,
     don().map(x=>x.trangThai).join(','));

console.log('\n--- 11. Han muc 0 = khong duoc ve som buoi nao ---');
nen();
vm.runInContext("db.staff.push({id:'z',name:'Khong Duoc',role:'Phụ tá',email:'z@vi-du.test',perm:'trothu',active:true,veSomTuan:0});",ctx);
thu('z@vi-du.test',{staffId:'z',loai:'Về sớm',tuNgay:T4b,gio:'16:00',lyDo:'x'});
kiem('han muc 0 khac voi de trong -> khong nhan', biChan());


console.log('\n--- 12. Nhan vien tu dang ky, khong can quan ly dat han muc truoc ---');
nen();
/* Khong ai duoc dat veSomTuan — dung canh phong kham binh thuong */
gui('t1@vi-du.test',{staffId:'t1',loai:'Về sớm',tuNgay:T4b,gio:'17:00',lyDo:'bu gio'});
kiem('ghi nhan luon, khong doi quan ly', don()[0].trangThai==='Đã duyệt', don()[0].trangThai);
kiem('khong lam phien quan ly', tb().length===0, tb().length+' thong bao');
thu('t2@vi-du.test',{staffId:'t2',loai:'Về sớm',tuNgay:T4b,gio:'17:00',lyDo:'cung gio'});
kiem('CHI khi trung khung gio moi bi chan', biChan());
kiem('va day thong bao cho quan ly', tb().length===1 && tb()[0].choAi==='q');
gui('t3@vi-du.test',{staffId:'t3',loai:'Về sớm',tuNgay:T4b,gio:'15:00',lyDo:'gio khac'});
kiem('gio khac trong cung ngay van ghi nhan luon', don()[1] && don()[1].trangThai==='Đã duyệt');
kiem('van chi mot thong bao', tb().length===1, tb().length+'');

console.log('\n--- 13. Ve som / vao tre cung tinh vao "it nhat 2 tro thu" (ngay 10 + 14/12) ---');
nen();
const N10=ISO(10), N14=ISO(14);
const gio19=()=>vm.runInContext("db.clinic.caChieuRa='19:00';",ctx); gio19();
gui('t3@vi-du.test',{staffId:'t3',loai:'Về sớm',tuNgay:N10,gio:'17:00',lyDo:'x'});
kiem('mot nguoi ve som rieng thi khong vuong', don()[0].trangThai==='Đã duyệt', don()[0].trangThai);
kiem('ngay chi 1 nguoi ve som: lich KHONG to cam', Nghi.canhBaoNgay(N10, don())==='', Nghi.canhBaoNgay(N10, don()));
thu('t2@vi-du.test',{staffId:'t2',loai:'Buổi chiều',tuNgay:N10,lyDo:'x'});
kiem('nghi chieu + nguoi khac ve som 17:00 -> khong nhan', biChan());
kiem('noi ro khung sau 17:00', /sau 17:00 chỉ còn 1 trợ thủ/.test(ctx.__MODAL), tb()[0].noiDung);
them({staffId:'t2',loai:'Buổi chiều',tuNgay:N10}); /* quản lý nhập hộ */
kiem('lich to cam ngay do', /chỉ còn 1 trợ thủ sau 17:00/.test(Nghi.canhBaoNgay(N10, don())), Nghi.canhBaoNgay(N10, don()));
nen();
gio19();
gui('t2@vi-du.test',{staffId:'t2',loai:'Cả ngày',tuNgay:N14,lyDo:'x'});
thu('t1@vi-du.test',{staffId:'t1',loai:'Về sớm',tuNgay:N14,gio:'17:00',lyDo:'x'});
kiem('nghi ca ngay + nguoi khac ve som -> nguoi sau khong nhan', don()[0].trangThai==='Đã duyệt' && biChan());
nen();
gio19();
gui('t2@vi-du.test',{staffId:'t2',loai:'Cả ngày',tuNgay:N14,lyDo:'x'});
thu('t1@vi-du.test',{staffId:'t1',loai:'Vào trễ',tuNgay:N14,gio:'09:00',lyDo:'x'});
kiem('vao tre cung tinh', biChan() && /trước 09:00/.test(ctx.__MODAL));

/* ---- Từ 28/12/2026: giờ dư tháng trước + về sớm 15h ---- */
/* Thứ Hai đầu tiên của tháng thứ hai tính từ nay — luôn đủ xa để không dính "báo gấp" */
const D0=(()=>{const d=new Date();const x=new Date(Date.UTC(d.getFullYear(),d.getMonth()+2,1));
  while(x.getUTCDay()!==1)x.setUTCDate(x.getUTCDate()+1);return x;})();
const NG=n=>new Date(D0.getTime()+n*86400000).toISOString().slice(0,10), TH=NG(0).slice(0,7);
const K='t1@vi-du.test', ch=x=>(x.vuong||[]).join(' ');
const datGio=(id,t,v)=>{ctx.__AI='ql@vi-du.test';Nghi.datGioDu(id,t,v);};
const cot=(id,ai)=>{ctx.__AI=ai||'ql@vi-du.test';return Nghi.baoCao(TH).find(o=>o.st.id===id);};

console.log('\n--- 14. Vao tre tru vao gio du thang truoc ---');
nen(); datGio('t1',TH,'150');
kiem('nhap 150 phut, luu duoc', cot('t1').q.du===150, JSON.stringify(cot('t1').q));
kiem('ban ghi co dau _up de dong bo', !!vm.runInContext("db.staff.find(s=>s.id==='t1')._up",ctx));
gui(K,{staffId:'t1',loai:'Vào trễ',tuNgay:NG(0),gio:'08:30',lyDo:'x'});
kiem('trong han muc -> ghi nhan luon', don()[0].trangThai==='Đã duyệt', ch(don()[0]));
kiem('tru dung 1h30, con 1h', cot('t1').q.dung===90 && cot('t1').q.con===60, JSON.stringify(cot('t1').q));
gui(K,{staffId:'t1',loai:'Vào trễ',tuNgay:NG(1),gio:'08:00',lyDo:'x'});
kiem('vua het dung quy van duoc', don()[1].trangThai==='Đã duyệt' && cot('t1').q.con===0, ch(don()[1]));
thu(K,{staffId:'t1',loai:'Vào trễ',tuNgay:NG(2),gio:'07:30',lyDo:'x'});
kiem('xin qua quy -> khong nhan, noi ro', biChan() && /phút về trễ tháng trước/.test(ctx.__MODAL), tb()[0].noiDung);
kiem('don bi chan khong tru', cot('t1').q.con===0);
kiem('sua lai don cu khong tu dem chinh no', Nghi.soat(don()[1]).length===0, Nghi.soat(don()[1]).join(' '));
nen();
gui(K,{staffId:'t1',loai:'Vào trễ',tuNgay:NG(0),gio:'09:00',lyDo:'x'});
kiem('chua dien gio du -> khong chan', don()[0].trangThai==='Đã duyệt');
nen(); datGio('t1',TH,'0');
thu(K,{staffId:'t1',loai:'Vào trễ',tuNgay:NG(0),gio:'08:00',lyDo:'x'});
kiem('dien 0 -> khong nhan', biChan());
nen();
gui(K,{staffId:'t1',loai:'Vào trễ',tuNgay:NG(0),gio:'11:00',lyDo:'x'});
kiem('vao tre dung 4h duoc', don().length===1);
thu(K,{staffId:'t1',loai:'Vào trễ',tuNgay:NG(1),gio:'11:30',lyDo:'x'});
kiem('qua 4h mot lan -> khong nhan', biChan() && /tối đa 4 giờ/.test(ctx.__MODAL));
nen(); datGio('t1',TH,'210');
kiem('nhap lai duoc', cot('t1').q.du===210);
datGio('t1',TH,'');
kiem('xoa o thi ve chua dien', cot('t1').q.du===null);
ctx.__AI=K; Nghi.datGioDu('t1',TH,'99');
kiem('nhan vien khong tu dien duoc', cot('t1').q.du===null);
kiem('nghi trua khong bi tinh', Nghi.phutTre({loai:'Vào trễ',tuNgay:NG(0),gio:'14:00'},TH)===
  vm.runInContext("(()=>{const c=Att.ca('"+NG(0)+"');return c[0].e-c[0].s+14*60-c[1].s;})()",ctx));

console.log('\n--- 15. Ve som 15h: tuan 1 lan, thang 4 lan ---');
nen();
gui(K,{staffId:'t1',loai:'Về sớm',tuNgay:NG(0),gio:'15:00',lyDo:'x'});
kiem('lan dau duoc', don()[0].trangThai==='Đã duyệt', ch(don()[0]));
gui(K,{staffId:'t1',loai:'Về sớm',tuNgay:NG(3),gio:'15:00',lyDo:'x'});
kiem('lan 2 cung tuan van duoc (don luot tuan bo qua)', don()[1] && don()[1].trangThai==='Đã duyệt');
gui(K,{staffId:'t1',loai:'Về sớm',tuNgay:NG(4),gio:'17:00',lyDo:'x'});
kiem('tu 2027 ve 17:00 cung tinh mot luot', cot('t1').som===3, String(cot('t1').som));
kiem('thang 12/2026 ve 17:00 van khong tinh', !Nghi.veSom15({loai:'Về sớm',tuNgay:'2026-12-31',gio:'17:00'})
  && Nghi.veSom15({loai:'Về sớm',tuNgay:'2026-12-31',gio:'15:00'}));
kiem('dung ngay 01/01/2027 bat dau tinh', Nghi.veSom15({loai:'Về sớm',tuNgay:'2027-01-01',gio:'17:00'}));
kiem('gio goi y: thang 12 la 17:00, tu 2027 la 15:00', Nghi.gioVeSom('2026-12-31')==='17:00' && Nghi.gioVeSom('2027-01-01')==='15:00');
{ const cu=vm.runInContext('laRachGia',ctx); vm.runInContext('laRachGia=()=>false',ctx);
  kiem('Go Quao giu luat cu', !Nghi.veSom15({loai:'Về sớm',tuNgay:'2027-01-05',gio:'17:00'}) && Nghi.gioVeSom('2027-01-05')==='17:00');
  ctx.__cu=cu; vm.runInContext('laRachGia=__cu',ctx); }
thu(K,{staffId:'t1',loai:'Về sớm',tuNgay:NG(7),gio:'14:00',lyDo:'x'});
kiem('som hon 15:00 -> khong nhan', biChan() && /15:00/.test(ctx.__MODAL));
nen();
vm.runInContext("db.staff[1].veSomTuan=2",ctx);
[0,1,7,8,14].forEach(n=>thu(K,{staffId:'t1',loai:'Về sớm',tuNgay:NG(n),gio:'15:00',lyDo:'x'}));
kiem('4 lan dau trong thang duoc, lan 5 khong nhan', don().length===4 && biChan() && /cả tháng/.test(ctx.__MODAL), tb()[0].noiDung);

console.log('\n--- 16. Bang bao cao ---');
gui(K,{staffId:'t1',loai:'Buổi sáng',tuNgay:NG(15),lyDo:'x'});
gui(K,{staffId:'t1',loai:'Cả ngày',tuNgay:NG(16),denNgay:NG(17),lyDo:'x'});
kiem('ve som 4 lan', cot('t1').som===4);
kiem('nghi 2,5 ngay', cot('t1').nghi===2.5, String(cot('t1').nghi));
ctx.__AI=K;
kiem('nhan vien chi thay dong cua minh', Nghi.baoCao(TH).length===1);
vm.runInContext("App.state=App.state||{};App.state.npThang='"+TH+"'",ctx);
kiem('nhan vien khong co o dien', !/type="number"/.test(Nghi.bangBaoCao()));
ctx.__AI='ql@vi-du.test';
kiem('quan ly co o dien cho tung nguoi', (Nghi.bangBaoCao().match(/type="number"/g)||[]).length===4);


console.log('\n--- 17. Thu Bay / Chu nhat = 2 ngay phep, qua 2 ngay thi canh bao ---');
nen();
/* NG(0) là thứ Hai nên NG(5) = T7, NG(6) = CN */
gui(K,{staffId:'t1',loai:'Cả ngày',tuNgay:NG(5),lyDo:'x'});
kiem('1 thu Bay = 2 ngay phep', Nghi.soPhep('t1',TH)===2, String(Nghi.soPhep('t1',TH)));
ctx.__HOI=''; ctx.__OK=true;
gui(K,{staffId:'t1',loai:'Cả ngày',tuNgay:NG(7),lyDo:'x'});
kiem('ngay thu 3: hien canh bao nhung van nhan', /quá 2 ngày/.test(ctx.__HOI) && don().length===2, ctx.__HOI);
kiem('quan ly duoc bao', tb().length===1 && /quá 2 ngày/.test(tb()[0].noiDung));
nen(); ctx.__HOI='';
gui(K,{staffId:'t1',loai:'Cả ngày',tuNgay:NG(0),denNgay:NG(1),lyDo:'x'});
kiem('dung 2 ngay thuong thi khong canh bao', ctx.__HOI==='' && Nghi.soPhep('t1',TH)===2);
nen(); gui(K,{staffId:'t1',loai:'Buổi sáng',tuNgay:NG(6),lyDo:'x'});
kiem('nua buoi Chu nhat = 1 ngay phep', Nghi.soPhep('t1',TH)===1);

console.log('\n--- 18. Loi di tre: 0 / 1 / 2 ---');
nen();
const dangNgay=NG(0), lg={id:'l1',staffId:'t1',date:dangNgay};
kiem('khong tre = 0', Nghi.loiTre(lg,{tre:0})===0);
kiem('tre khong bao = 2', Nghi.loiTre(lg,{tre:20,vao:{}})===2);
kiem('tre, danh dau co bao truoc = 1', Nghi.loiTre(Object.assign({baoTre:true},lg),{tre:20})===1);
kiem('truoc 2027 khong tinh', Nghi.loiTre({staffId:'t1',date:'2026-12-31'},{tre:20})===0);
/* Chấm công thật: giờ lưu dạng HH:MM */
const cham=(id,n,vao,ra)=>vm.runInContext('db.attLog',ctx).push({id,staffId:'t1',date:n,inAt:vao,outAt:ra,net:'clinic'});
const DB=()=>vm.runInContext('db',ctx);

console.log('\n--- 19. Cham cong: ngay lam, so lan tre, phut tre, ve som, loi ---');
const Att=ctx.Att, LoiNS=ctx.LoiNS;
/* dựng ca 08–12, 13–19 như Thời Đại từ 01/01/2027 */
nen(); Object.assign(DB().clinic,{caSangVao:'08:00',caSangRa:'12:00',caChieuVao:'13:00',caChieuRa:'19:00',
  caLS:[{tu:'2000-01-01',chung:{sangVao:'08:00',sangRa:'12:00',chieuVao:'13:00',chieuRa:'19:00'},tuan:{}}]});
kiem('ca sang dung 08:00', Att.ca(NG(0))[0].s===480, JSON.stringify(Att.ca(NG(0))));
cham('a',NG(0),'08:04','19:00');          /* trong 5 phút */
cham('b',NG(1),'08:20','19:00');          /* trễ 20, không báo: 2 */
them({staffId:'t1',loai:'Vào trễ',gio:'10:00',tuNgay:NG(2)}); cham('c',NG(2),'10:03','19:00');  /* đúng đơn: 0 */
them({staffId:'t1',loai:'Vào trễ',gio:'10:00',tuNgay:NG(3)}); cham('d',NG(3),'10:10','19:00');  /* quá giờ xin 10 phút: 1 */
them({staffId:'t1',loai:'Về sớm',gio:'15:00',tuNgay:NG(4)}); cham('e',NG(4),'08:00','15:00');  /* về sớm 4 giờ */
let sm=Att.summary('t1',TH);
kiem('5 ngay di lam', sm.days===5, String(sm.days));
kiem('tre 3 lan', sm.late===3, String(sm.late));
kiem('tong phut tre 20+123+130', sm.phutTre===273, String(sm.phutTre));
kiem('ve som 1 lan, 4 gio', sm.som===1 && sm.phutSom===240, sm.som+' / '+sm.phutSom);
kiem('3 loi (2+0+1)', sm.loi===3, String(sm.loi));

console.log('\n--- 20. Tab Loi: quan ly / le tan ghi ---');
DB().staff.push({id:'lt',name:'Le Tan',role:'Lễ tân',email:'lt@vi-du.test',perm:'letan',active:true});
vm.runInContext("App.state=App.state||{};App.state.loiThang='"+TH+"'",ctx);
const ghi=(ai,d,id)=>{ctx.__AI=ai;LoiNS.save({preventDefault(){},target:{__d:d}},id||'');vm.runInContext("App.state.loiThang='"+TH+"'",ctx);};
const mau={staffId:'t1',ngay:NG(0),soLoi:'2',noiDung:'Quen vo trung'};
ghi(K,mau); kiem('tro thu khong ghi duoc', DB().loiNS.length===0);
ghi('lt@vi-du.test',mau); kiem('le tan ghi duoc', DB().loiNS.length===1 && DB().loiNS[0].ghiBoi==='lt');
kiem('nguoi bi ghi nhan thong bao', tb().some(x=>x.loai==='loi'&&x.choAi==='t1'));
ghi('ql@vi-du.test',Object.assign({},mau,{soLoi:'1'}),DB().loiNS[0].id); kiem('quan ly sua duoc', DB().loiNS.length===1 && LoiNS.tongTay('t1',TH)===1);
ghi('ql@vi-du.test',Object.assign({},mau,{soLoi:'0'})); kiem('0 loi thi khong luu', DB().loiNS.length===1);
ghi('ql@vi-du.test',{staffId:'t2',ngay:NG(1),soLoi:'1',noiDung:'Loi cua Ngan'});
ctx.__AI='lt@vi-du.test'; let tabL=LoiNS.tab();
kiem('le tan thay het + nut ghi', /Ghi lỗi/.test(tabL) && /Loi cua Ngan/.test(tabL) && /Quen vo trung/.test(tabL));
kiem('tong cua t1 = 3 tre + 1 tay', /Thao<\/td><td class="r num">3<\/td><td class="r num">1<\/td>\s*<td[^>]*>4</.test(tabL));
ctx.__AI=K; tabL=LoiNS.tab();
kiem('nhan vien chi thay loi cua minh, khong co nut', !/Ngan/.test(tabL) && !/Ghi lỗi/.test(tabL) && !/LoiNS\.(form|baoTre)/.test(tabL) && /Quen vo trung/.test(tabL));
LoiNS.baoTre('b'); kiem('tro thu khong tu danh dau bao truoc', Att.summary('t1',TH).loi===3);
ctx.__AI='lt@vi-du.test'; LoiNS.baoTre('b'); kiem('danh dau co bao truoc: 2 -> 1', Att.summary('t1',TH).loi===2);
ctx.__OK=true; LoiNS.xoa(DB().loiNS[0].id); kiem('xoa duoc', DB().loiNS.length===1);

console.log('\n--- 21. Gio vao 8h tu 01/01/2027 chi o Thoi Dai ---');
const clM=()=>({caLS:[{tu:'2026-12-05',chung:{sangVao:'07:00'}},{tu:'2027-01-01',chung:{sangVao:'07:00'},tuan:{0:{sangVao:'07:00'},6:{sangVao:'09:00'}}}]});
let c1=clM(); const d1=ctx.gioVao8(c1);
kiem('doi moc 2027, giu moc cu va gio rieng', d1 && c1.caLS[0].chung.sangVao==='07:00' && c1.caLS[1].chung.sangVao==='08:00' && c1.caLS[1].tuan[0].sangVao==='08:00' && c1.caLS[1].tuan[6].sangVao==='09:00');
kiem('chay lai khong doi nua', ctx.gioVao8(c1)===false);
const cu=vm.runInContext('laRachGia',ctx); vm.runInContext('laRachGia=()=>false',ctx);
let c2=clM(); kiem('Go Quao giu nguyen', ctx.gioVao8(c2)===false && c2.caLS[1].chung.sangVao==='07:00');
ctx.__cu=cu; vm.runInContext('laRachGia=__cu',ctx);
console.log('\n--- 22. Nghi phep sang + vao tre chieu: chi tinh tre buoi chieu ---');
nen(); Object.assign(DB().clinic,{caLS:[{tu:'2000-01-01',chung:{sangVao:'08:00',sangRa:'12:00',chieuVao:'13:30',chieuRa:'19:00'},tuan:{}}]});
DB().nghiPhep=[];
them({staffId:'t2',loai:'Vào trễ',gio:'09:00',tuNgay:NG(1)});
them({staffId:'t2',loai:'Vào trễ',gio:'15:00',tuNgay:NG(2)});
const treT2=()=>DB().nghiPhep.filter(x=>x.staffId==='t2').reduce((s,x)=>s+Nghi.phutTre(x,TH),0);
kiem('chua xin nghi sang: 6h30', treT2()===390, String(treT2()));
them({staffId:'t1',loai:'Buổi sáng',tuNgay:NG(2)});
kiem('don cua nguoi khac khong anh huong', treT2()===390, String(treT2()));
them({staffId:'t2',loai:'Buổi sáng',tuNgay:NG(2)});
kiem('da xin nghi sang: 1h + 1h30 = 2h30', treT2()===150, String(treT2()));
DB().nghiPhep[DB().nghiPhep.length-1].trangThai='Từ chối';
kiem('don sang bi tu choi thi tinh lai tu sang', treT2()===390, String(treT2()));
console.log('\n--- 23. Moi ngay xin vang toi da 4h, cong ca vao tre va ve som ---');
const ca19=()=>{ nen(); Object.assign(DB().clinic,{caLS:[{tu:'2000-01-01',chung:{sangVao:'08:00',sangRa:'12:00',chieuVao:'13:30',chieuRa:'19:00'},tuan:{}}]}); DB().nghiPhep=[]; };
const qua4=()=>Nghi.soat(DB().nghiPhep[DB().nghiPhep.length-1]).some(s=>/tối đa 4 giờ/.test(s));
const D=(loai,gio,o)=>them(Object.assign({staffId:'t1',loai,gio,tuNgay:NG(2)},o||{}));
ca19(); D('Vào trễ','10:00'); D('Về sớm','17:00'); kiem('tre 2h + som 2h = 4h duoc', !qua4());
ca19(); D('Vào trễ','11:00'); D('Về sớm','17:00'); kiem('tre 3h + som 2h bi chan', qua4());
ca19(); D('Về sớm','17:00'); D('Vào trễ','11:00'); kiem('xin nguoc thu tu cung bi chan', qua4());
ca19(); D('Buổi sáng'); D('Vào trễ','15:00'); kiem('nghi sang + tre chieu bi chan', qua4());
ca19(); D('Vào trễ','10:00'); D('Buổi chiều'); kiem('tre 2h + nghi chieu bi chan', qua4());
ca19(); D('Về sớm','15:00'); kiem('ve som 15h mot minh = 4h duoc', !qua4());
ca19(); D('Cả ngày'); kiem('nghi ca ngay theo luat ngay phep', !qua4());
ca19(); D('Buổi chiều'); kiem('nghi buoi chieu theo luat ngay phep', !qua4());
ca19(); D('Vào trễ','11:00',{staffId:'t2'}); D('Về sớm','17:00'); kiem('don nguoi khac khong cong', !qua4());
ca19(); D('Vào trễ','11:00',{trangThai:'Từ chối'}); D('Về sớm','17:00'); kiem('don bi tu choi khong cong', !qua4());
ca19(); D('Vào trễ','11:00',{tuNgay:NG(1)}); D('Về sớm','17:00'); kiem('khac ngay khong cong', !qua4());
ca19(); D('Vào trễ','11:00'); kiem('soat lai chinh don minh khong tu cong', !qua4());
ca19(); gui(K,{staffId:'t1',loai:'Vào trễ',tuNgay:NG(2),gio:'11:00',lyDo:'x'});
thu(K,{staffId:'t1',loai:'Về sớm',tuNgay:NG(2),gio:'17:00',lyDo:'x'});
kiem('nhan vien gui qua form bi chan', biChan() && don().length===1 && /tối đa 4 giờ/.test(ctx.__MODAL));
console.log('\n' + bai.filter(Boolean).length + '/' + bai.length + ' dat');
process.exit(bai.every(Boolean) ? 0 : 1);
