/* Quyền kho (v293): trợ thủ chỉ NHẬP, lễ tân NHẬP và XUẤT. Chặn trong hàm chứ không chỉ
   giấu nút; bảng phân quyền lưu từ trước v293 vẫn có quyền kho; bỏ tick thì phải có tác dụng. */
const fs = require('fs'), vm = require('vm'), path = require('path');
const G = path.join(__dirname, '..');
const phanTu = () => ({style:{}, classList:{add(){},remove(){}}, textContent:'', value:'', innerHTML:''});
const ctx = {
  console, setTimeout: () => 0, clearTimeout, setInterval: () => 0, clearInterval,
  Date, JSON, Math, Set, Map, String, Object, Array, parseInt, parseFloat, isNaN, RegExp,
  document: {addEventListener(){}, querySelectorAll(){ return []; }, querySelector(){ return null; },
    getElementById(){ return null; }, createElement(){ return phanTu(); },
    body:{}, documentElement:{style:{setProperty(){}}}},
  navigator: {userAgent:'node', onLine:true},
  localStorage: {getItem(){return null;}, setItem(){}, removeItem(){}},
  location: {href:'http://x/', search:'', hash:''}, requestAnimationFrame: () => 0,
  fetch(){ return Promise.reject(new Error('x')); },
  crypto: {getRandomValues(a){ for(let i=0;i<a.length;i++) a[i]=(Math.random()*256)|0; return a; }},
  Cloud: {configured(){return true;}, loggedIn(){return true;}, who(){return ctx.__AI;}},
  Sync: {status(){ return {k:'ok',t:'Đã đồng bộ'}; }, snapshot(){}},
  prompt: () => ctx.__GO, confirm: () => { ctx.__HOI = (ctx.__HOI||0)+1; return ctx.__DONGY; }, alert(){},
};
ctx.window = ctx; ctx.globalThis = ctx; ctx.self = ctx;
/* FormData giả: lấy thẳng dữ liệu gắn trên thẻ form */
ctx.FormData = function(t){ this._e = Object.entries(t.__d || {}); };
ctx.FormData.prototype.entries = function(){ return this._e; };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(G,'config.js'),'utf8'), ctx, {filename:'config.js'});
vm.runInContext(fs.readFileSync(path.join(G,'vatlieu.js'),'utf8'), ctx, {filename:'vatlieu.js'});
try { vm.runInContext(fs.readFileSync(path.join(G,'app.js'),'utf8')
  + ';try{ globalThis.Inv=Inv; globalThis.Perm=Perm; globalThis.SCREENS=SCREENS; globalThis.App=App; globalThis.Treat=Treat; globalThis.datDb=v=>{db=v;}; }catch(e){}',
  ctx, {filename:'app.js'}); } catch(e){ console.log('(app.js dung giua duong): '+e.message.split('\n')[0]); }
const Inv = ctx.Inv;
if (!Inv || !Inv.anhLuu) { console.log('THAT BAI: khong lay duoc Inv'); process.exit(1); }
vm.runInContext('App.modal=function(t,h){ globalThis.__HTML=h; }; App.toast=function(m){ globalThis.__TOAST=m; };'
  + 'App.render=function(){}; App.closeModal=function(){}; App.print=function(){};'
  + 'save=function(){}; Att.myStaff=function(){ return Perm.me(); };'
  + 'Treat.printReceipt=function(){};', ctx);

const bai = [];
const kiem = (ten, ok, them) => { bai.push(!!ok);
  console.log((ok?'DAT  ':'HONG ')+ten+(them?'   — '+them:'')); };


const {Perm, SCREENS} = ctx;
const db = () => vm.runInContext('db', ctx);
const VAI = ['quanly','bacsi','trothu','letan','ketoan','media'];
const dung = quyen => { ctx.__TOAST = ''; ctx.__HTML = ''; ctx.__DONGY = true; Inv._anh = null;
  ctx.datDb({ clinic: quyen ? {quyen} : {}, seq:{}, services:[], customers:[], invLog:[], receipts:[], treatments:[],
    staff: VAI.map(v => ({id:v, name:v, perm:v, email:v+'@vi-du.test', active:true})),
    inventory:[{id:'a', name:'Găng tay size S', unit:'Hộp', stock:10, min:2, buy:80000, sell:0, expiry:'', supplier:''}] }); };
const vai = v => { ctx.__AI = v + '@vi-du.test'; };
const ev = d => ({preventDefault(){}, target:{__d:d}});
const ton = () => db().inventory.filter(l => l.name === 'Găng tay size S').reduce((t,l) => t + (+l.stock||0), 0);
const BANG = 'Số phiếu: X1\nNgày: 22/12/2026\nNhà cung cấp: Đức Phát\nTên hàng | ĐVT | SL | Giá sau thuế | HSD\nGăng tay size S | Hộp | 5 | 82.000 |';
/* Mỗi việc chạy trên kho mới tinh, trả về true nếu kho đổi thật */
const VIEC = {
  nhapMoi:  () => { Inv.save(ev({name:'Găng tay size S', unit:'Hộp', stock:'4', min:'0', buy:'0', sell:'0'}), ''); return ton() === 14; },
  nhapAnh:  () => { Inv.anhDoc(ev({bang:BANG})); Inv.anhLuu(); return ton() === 15; },
  xuat:     () => { Inv.xuatSave(ev({qty:'2', reason:'Dùng cho điều trị', date:'2026-12-25'}), 'Găng tay size S'); return ton() === 8; },
  suaLo:    () => { Inv.save(ev({name:'Găng tay size S', unit:'Hộp', stock:'1', min:'0', buy:'0', sell:'0'}), 'a'); return ton() === 1; },
  xoaLo:    () => { Inv.del('a'); return db().inventory.length === 0; },
};
const NHAP = ['nhapMoi','nhapAnh'], XUAT = ['xuat','suaLo','xoaLo'];
const thu = (v, k, quyen) => { dung(quyen); vai(v); const doi = VIEC[k]();
  return {doi, nguyen: ton() === 10 && db().inventory.length === 1 && !db().invLog.length, toast: ctx.__TOAST}; };

console.log('--- 1. Tung vai voi bang mac dinh ---');
const MONG = {quanly:[1,1], bacsi:[1,1], letan:[1,1], ketoan:[1,1], trothu:[1,0], media:[0,0]};
VAI.forEach(v => [[NHAP,MONG[v][0]],[XUAT,MONG[v][1]]].forEach(([ds,duoc]) => ds.forEach(k => {
  const r = thu(v, k); kiem(v + (duoc ? ' lam duoc ' : ' BI CHAN ') + k,
    duoc ? r.doi : r.nguyen && /không được/.test(r.toast), duoc ? '' : r.toast); })));

console.log('\n--- 2. Khong di duong vong ---');
dung(); vai('trothu'); Inv.save(ev({name:'Găng tay size S', unit:'Hộp', stock:'-5'}), '');
kiem('go so am o +Nhap khong tru kho', ton() === 10 && !db().invLog.length, ctx.__TOAST);
dung(); vai('trothu'); Inv.form('a'); kiem('khong mo duoc khung Sua', !ctx.__HTML);
Inv.xuatForm('Găng tay size S'); kiem('khong mo duoc khung Xuat', !ctx.__HTML);
Inv.form(); kiem('mo duoc khung Nhap vat tu', /Inv\.save/.test(ctx.__HTML));

/* Thêm hàng bán ở màn Điều trị cũng trừ kho; dịch vụ thường thì trợ thủ vẫn thêm được */
const them = (v, ten) => { dung(); vai(v); const d = db();
  d.inventory.push({id:'b', name:'Kem đánh răng', hangBan:true, unit:'Tuýp', stock:6, sell:50000, expiry:''});
  d.customers.push({id:'k1', name:'Khách thử', teeth:{}, teethKH:{}, keHoachKhac:[]});
  ctx.App.state.treatCust = 'k1'; ctx.__TOAST = '';
  ctx.Treat.khThemSave(ev({dichVu:ten, sl:'2', donGia:'50000'}));
  return {ton: d.inventory[1].stock, dong: d.customers[0].keHoachKhac.length}; };
let b = them('trothu', 'Kem đánh răng');
kiem('tro thu ban hang o Dieu tri: bi chan, khong ghi gi', b.ton === 6 && b.dong === 0, ctx.__TOAST);
b = them('trothu', 'Cạo vôi'); kiem('tro thu van them dich vu thuong', b.dong === 1);
b = them('letan', 'Kem đánh răng'); kiem('le tan ban hang: tru kho', b.ton === 4 && b.dong === 1, ctx.__TOAST);

console.log('\n--- 3. Nut tren man Kho ---');
const nut = v => { dung(); vai(v); const t = SCREENS.inventory();
  return {nhap: (t.match(/>\+Nhập<\/button>/g)||[]).length === 1 && !/Lô mới/.test(t) && /Inv\.formTen\(/.test(t) && /Inv\.anhForm\(/.test(t) && /Inv\.form\(\)/.test(t),
    xuat: /Inv\.xuatForm\(/.test(t), sua: /Inv\.form\('a/.test(t), hong: /\$\{|undefined/.test(t)}; };
let n = nut('trothu'); kiem('tro thu: co nut nhap, khong co Xuat va Sua', n.nhap && !n.xuat && !n.sua && !n.hong);
n = nut('letan'); kiem('le tan: du nut', n.nhap && n.xuat && n.sua && !n.hong);

console.log('\n--- 4. Bang phan quyen da luu ---');
const cu = {quanly:['xem','taikhoan','caidat'], bacsi:['xem'], trothu:['xem'], letan:['xem','thu'], media:['xem'], ketoan:['xem']};
kiem('bang cu: tro thu nhap duoc', thu('trothu','nhapMoi',cu).doi);
kiem('bang cu: tro thu van khong xuat duoc', thu('trothu','xuat',cu).nguyen);
kiem('bang cu: le tan xuat duoc', thu('letan','xuat',cu).doi);
kiem('bang cu: quan ly xuat duoc', thu('quanly','xuat',cu).doi);
dung(cu); vai('quanly');
const chon = {quanly:['xem','khonhap','khoxuat'], trothu:['xem'], letan:['xem','khonhap']};
Perm.luuQuyen({preventDefault(){}, target:{querySelectorAll(q){ const v = q.match(/name="(\w+)"/)[1]; return (chon[v]||[]).map(value => ({value})); }}});
const moi = JSON.parse(JSON.stringify(db().clinic.quyen));
kiem('bo tick nhap cua tro thu thi bi chan', thu('trothu','nhapMoi',moi).nguyen);
kiem('bo tick xuat cua le tan thi bi chan', thu('letan','xuat',moi).nguyen && thu('letan','nhapMoi',moi).doi);

console.log('\n--- 5. Mot nut +Nhap (v296) ---');
const nhap = (d, sua) => { dung(); vai('trothu'); if (sua) sua(db().inventory[0]);
  Inv.save(ev(Object.assign({name:'Găng tay size S', unit:'Hộp', stock:'4', expiry:'', supplier:'', buy:'', sell:'', dvId:''}, d)), '');
  return {los: db().inventory, log: db().invLog}; };
let p = nhap({});
kiem('cung han: cong vao lo cu, giu gia cu', p.los.length === 1 && p.los[0].stock === 14 && p.los[0].buy === 80000);
kiem('ghi nhat ky Nhap kho', p.log.length === 1 && p.log[0].sign === 1 && p.log[0].qty === 4 && p.log[0].reason === 'Nhập kho');
p = nhap({expiry:'2028-01-31', buy:'90000'});
kiem('khac han: tach lo moi, lo cu nguyen', p.los.length === 2 && p.los[0].stock === 10 && p.los[0].buy === 80000 && p.los[1].stock === 4 && p.los[1].buy === 90000);
p = nhap({expiry:'2028-01-31', supplier:'Đức Phát'}, l => { l.stock = 0; });
kiem('lo trong chua ghi han: dien vao, khong de dong 0', p.los.length === 1 && p.los[0].stock === 4 && p.los[0].expiry === '2028-01-31' && p.los[0].supplier === 'Đức Phát');
p = nhap({expiry:'2028-01-31'}, l => { l.stock = 0; l.expiry = '2025-01-01'; });
kiem('lo da het co han khac: khong dong vao', p.los.length === 2 && p.los[0].expiry === '2025-01-01');
p = nhap({buy:'90000'}); kiem('cung han khac gia: tach lo, gia cu nguyen', p.los.length === 2 && p.los[0].buy === 80000 && p.los[0].stock === 10);
p = nhap({supplier:'Đức Phát'}, l => { l.supplier = 'Nam Dũng'; }); kiem('cung han khac noi ban: tach lo', p.los.length === 2 && p.los[0].supplier === 'Nam Dũng');
p = nhap({unit:'Cái'}); kiem('khac don vi tinh: khong cong lan', p.los.length === 2 && p.los[0].stock === 10);
p = nhap({expiry:'2028-01-31'}, l => { l.hangBan = true; l.sell = 120000; l.dvId = 'dv1'; });
kiem('lo them cua hang ban van la hang ban', p.los[1].hangBan === true && p.los[1].sell === 120000 && p.los[1].dvId === 'dv1');
p = nhap({name:'Vật tư mới tinh', stock:'0'}); kiem('khai ten moi so 0: co dong, khong ghi nhat ky', p.los.length === 2 && !p.log.length);

const hong = bai.filter(x => !x).length;
console.log('\n' + (bai.length - hong) + '/' + bai.length + ' dat'); process.exit(hong ? 1 : 0);
