/* v331: Media xem được số khách trong ngày và theo dịch vụ, nhưng KHÔNG thấy đồng nào.
   Chặn trong hàm chứ không chỉ giấu nút; bảng quyền lưu từ trước vẫn nhận quyền mới. */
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
  + ';try{ globalThis.Inv=Inv; globalThis.Rep=Rep; globalThis.Perm=Perm; globalThis.SCREENS=SCREENS; globalThis.App=App; globalThis.Treat=Treat; globalThis.datDb=v=>{db=v;}; }catch(e){}',
  ctx, {filename:'app.js'}); } catch(e){ console.log('(app.js dung giua duong): '+e.message.split('\n')[0]); }
const Inv = ctx.Inv;
if (!Inv || !Inv.anhLuu) { console.log('THAT BAI: khong lay duoc Inv'); process.exit(1); }
vm.runInContext('App.modal=function(t,h){ globalThis.__HTML=h; }; App.toast=function(m){ globalThis.__TOAST=m; };'
  + 'App.render=function(){}; App.closeModal=function(){}; App.print=function(){};'
  + 'save=function(){}; Att.myStaff=function(){ return Perm.me(); };'
  + 'Treat.printReceipt=function(){};', ctx);

vm.runInContext(fs.readFileSync(path.join(G,'congviec.js'),'utf8') + ';globalThis.DTN=DTN;', ctx, {filename:'congviec.js'});
vm.runInContext(fs.readFileSync(path.join(G,'huongdan.js'),'utf8'), ctx, {filename:'huongdan.js'});

const bai = [];
const kiem = (ten, ok, them) => { bai.push(!!ok);
  console.log((ok?'DAT  ':'HONG ')+ten+(them?'   — '+them:'')); };



const {Perm, Rep, SCREENS, App, DTN, Treat} = ctx;
const VAI = ['quanly','bacsi','trothu','letan','ketoan','media'];
const T = vm.runInContext('todayISO()', ctx);
const TIEN = ['1.234', '777', '9.999'];   /* các con số tiền gài trong dữ liệu */
const dung = quyen => { ctx.__TOAST = ''; ctx.__HTML = '';
  App.state.rp.type = 'month'; delete App.state.rp.daMoKhach; delete App.state.rpTab;
  const c = (id, name) => ({id, name, code: id, phone: '', created: T, dob: '1990-01-01'});
  const tr = (id, cid, name) => ({id, customerId: cid, date: T, name, service: name, serviceName: name, price: 1234000, total: 1234000, qty: 1, note: 'thu 777.000', status: 'done'});
  ctx.datDb({ ...Object.fromEntries('appointments bonuses customers episodes inventory labs quyTrinh receipts rx services staff treatments'.split(' ').map(k => [k, []])), clinic: quyen ? {quyen} : {}, seq: {}, invLog: [], appts: [], expenses: [], sales: [], works: [], reports: [],
    services: [{id:'s1', name:'Cạo vôi', group:'Nha chu', price:1234000}, {id:'s2', name:'Trám răng', group:'Chữa răng', price:1234000}],
    customers: [c('c1','Khách Một'), c('c2','Khách Hai'), c('c3','Khách Ba')],
    treatments: [tr('t1','c1','Cạo vôi'), tr('t2','c1','Trám răng'), tr('t3','c2','Cạo vôi'), tr('t4','c2','Cạo vôi')],
    receipts: [{id:'r1', code:'PT1', customerId:'c1', date:T, amount:1234000, method:'Tiền mặt', desc:'x'},
               {id:'r3', code:'PT3', customerId:'c3', date:T, amount:9999000, method:'Tiền mặt', desc:'còn nợ 777.000'}],
    staff: VAI.map(v => ({id:v, name:v, perm:v, email:v+'@vi-du.test', active:true})) }); };
const vai = v => { ctx.__AI = v + '@vi-du.test'; ctx.__TOAST = ''; ctx.__HTML = ''; };
const lot = x => TIEN.filter(t => String(x).includes(t)).concat(/Doanh thu|Công nợ|Phiếu thu|Tiền thu|Đã trả/.test(x) ? ['chữ tiền'] : []);

console.log('--- 1. Media mo Bao cao ---');
dung(); vai('media');
kiem('media co tab Bao cao', Perm.tabs().includes('reports'));
let m = SCREENS.reports();
kiem('mo ra la hom nay', App.state.rp.type === 'day' && Rep.range()[0] === T);
kiem('co bang khach theo dich vu va ten khach', m.includes('Khách theo dịch vụ') && m.includes('Khách Một'));
kiem('khong lot tien', !lot(m).length, lot(m).join(', '));
kiem('ban in khong giu bang doanh thu', Rep._inHet === '');

console.log('--- 2. Dem dung ---');
const ds = Rep.khachTheoDV(T, T), tim = n => ds.find(r => r.ten === n) || {};
console.log(ds.map(r => r.ten + ':' + r.khach + '/' + r.luot).join(' | '));
kiem('cao voi 2 khach (mot nguoi lam 2 lan chi dem 1)', tim('Cạo vôi').khach === 2);
kiem('tram rang 1 khach', tim('Trám răng').khach === 1);
kiem('khach chi co phieu thu vao dong chua ghi dich vu, nam cuoi', ds[ds.length-1].ten === 'Chưa ghi dịch vụ' && ds[ds.length-1].khach === 1);
kiem('co nhom dich vu', tim('Cạo vôi').nhom === 'Nha chu');
Rep.xemKhachDV(T, T, 0);
kiem('bam vao so ra ten khach', /Khách (Một|Hai)/.test(ctx.__HTML) && !lot(ctx.__HTML).length);

console.log('--- 3. Goi thang ham co tien deu bi chan ---');
ctx.__HTML = ''; Rep.xemKhachBC(T, T, T, 'tong');
kiem('hop ten khach khong co tien', !lot(ctx.__HTML).length, lot(ctx.__HTML).join(', '));
for (const [t, f] of [['csv', () => Rep.csv()], ['in', () => Rep.printReport()], ['loc phieu', () => Rep.xemLoc('x', T, T)], ['bao cao cuoi ngay', () => DTN.xem(T)]]) {
  ctx.__TOAST = ''; ctx.__HTML = ''; f();
  kiem('chan ' + t, /không xem doanh thu/.test(ctx.__TOAST) && !ctx.__HTML); }
for (const k of ['type:month', 'type:year']) { const [a, b] = k.split(':'); App.state.rp[a] = b;
  m = SCREENS.reports(); kiem('doi ky ' + b + ' van khong lot tien va khong bi keo ve hom nay', !lot(m).length && App.state.rp.type === b, lot(m).join(', ')); }

console.log('--- 4. Bang quyen luu tu truoc ---');
const cu = {coKho: true}; VAI.forEach(v => cu[v] = v === 'quanly' ? ['xem','baocaoall','baocaongay'] : ['xem']);
dung(cu); vai('media');
kiem('bang cu chua co dong nay: media van duoc', Perm.can('baocaokhach') && SCREENS.reports().includes('Khách theo dịch vụ'));
dung(Object.assign({}, cu, {coBCK: true})); vai('media');
m = SCREENS.reports();
kiem('quan ly bo tick thi het xem', !Perm.can('baocaokhach') && !m.includes('Khách Một'));

console.log('--- 5. Vai khac nhu cu ---');
for (const v of ['quanly','letan','ketoan']) { dung(); vai(v); App.state.rpTab = 'khach'; m = SCREENS.reports();
  kiem(v + ' van thay du tab va tien', m.includes('Công nợ') && m.includes('Tiền thu') && m.includes('1.234') && m.includes('Khách theo dịch vụ')); }
for (const v of ['bacsi','trothu']) { dung(); vai(v); kiem(v + ' khong tu dung co quyen moi', !Perm.can('baocaokhach') && !Perm.tabs().includes('reports')); }

console.log('--- 6. Bam dich vu nhay toi trang dich vu cua khach ---');
const di = []; App.go = id => di.push(id);
const bam = x => String(x).match(/Rep\.moDV\('[^']*','[^']*'\)/g) || [];
dung(); vai('media'); m = SCREENS.reports();
kiem('bang ngay: dich vu cua tung khach bam duoc', bam(m).some(e => e.includes("'c1'")) && bam(m).some(e => e.includes("'c2'")));
const dongTram = m.slice(m.indexOf('Khách theo dịch vụ'), m.indexOf('Khách từng ngày'));
kiem('dich vu mot khach: bam la toi thang khach do', bam(dongTram).length === 1 && bam(dongTram)[0].includes("'c1'"));
Rep.xemKhachDV(T, T, 0);
kiem('dich vu nhieu khach: chon ten la toi dich vu', bam(ctx.__HTML).length >= 2 && !lot(ctx.__HTML).length);
ctx.__HTML = ''; ctx.__TOAST = ''; vm.runInContext(bam(dongTram)[0], ctx);
kiem('media thuan: mo ban chi doc, khong bi bao het quyen', ctx.__HTML.includes('Trám răng') && ctx.__HTML.includes('Cạo vôi') && !ctx.__TOAST && !di.length);
kiem('ban chi doc khong lot tien', !lot(ctx.__HTML).length, lot(ctx.__HTML).join(', '));
kiem('to dung mot dong vua bam', (ctx.__HTML.match(/accent-soft/g) || []).length === 1);
Rep.xemKhachBC(T, T, T, 'tong');
kiem('hop bao cao khach hang cung bam duoc', bam(ctx.__HTML).length > 0);
vai('trothu'); Treat.trang = 'kham'; Rep.moDV('c2', '');
kiem('nguoi co tab Dieu tri: vao thang trang dich vu dung khach', di.join() === 'treatment' && Treat.trang === 'dichvu' && App.state.treatCust === 'c2' && !ctx.__HTML);
dung(Object.assign({}, cu, {coBCK: true})); vai('media'); Rep.moDV('c1', '');
kiem('bo quyen bao cao thi goi thang cung bi chan', !ctx.__HTML);
dung(); vai('media');
const nutLa = Rep.nutDV('c1', "Răng 'sứ' \"A\" <b> 50%");
kiem('ten co dau nhay, phan tram khong lam hong nut', bam(nutLa).length === 1 && !nutLa.includes('<b>')
  && (() => { try { vm.runInContext(bam(nutLa)[0], ctx); return !!ctx.__HTML; } catch (e) { return false; } })());

const hong = bai.filter(x => !x).length;
console.log(hong ? 'THAT BAI ' + hong + '/' + bai.length : 'TAT CA DAT ' + bai.length + '/' + bai.length);
process.exit(hong ? 1 : 0);
