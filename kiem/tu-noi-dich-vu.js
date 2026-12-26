/* Hàng bán lẻ trong kho tự nối với dịch vụ cùng tên, khỏi chọn tay (v299) */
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
  Cloud: {configured(){return true;}, loggedIn(){return true;}, who(){return 'ql@vi-du.test';}},
  Sync: {status(){ return {k:'ok',t:'Đã đồng bộ'}; }, snapshot(){}},
  confirm: () => true, alert(){},
};
ctx.window = ctx; ctx.globalThis = ctx; ctx.self = ctx;
/* FormData giả: lấy thẳng dữ liệu gắn trên thẻ form */
ctx.FormData = function(t){ this._e = Object.entries(t.__d || {}); };
ctx.FormData.prototype.entries = function(){ return this._e; };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(G,'config.js'),'utf8'), ctx, {filename:'config.js'});
try { vm.runInContext(fs.readFileSync(path.join(G,'app.js'),'utf8')
  + ';try{ globalThis.Inv=Inv; globalThis.App=App; globalThis.datDb=v=>{db=v;}; }catch(e){}',
  ctx, {filename:'app.js'}); } catch(e){ console.log('(app.js dung giua duong): '+e.message.split('\n')[0]); }
const Inv = ctx.Inv;
if (!Inv || !Inv.xuatSave) { console.log('THAT BAI: khong lay duoc Inv'); process.exit(1); }
vm.runInContext('App.modal=function(t,h){ globalThis.__HTML=h; }; App.toast=function(m){ globalThis.__TOAST=m; };'
  + 'App.render=function(){}; App.closeModal=function(){}; App.print=function(){};'
  + 'save=function(){}; Att.myStaff=function(){ return db.staff[0]; };'
  + 'Treat.printReceipt=function(){};', ctx);

const bai = [];
const kiem = (ten, ok, them) => { bai.push(!!ok);
  console.log((ok?'DAT  ':'HONG ')+ten+(them?'   — '+them:'')); };


const NH = 'Sản phẩm chăm sóc răng miệng';
const dv = (id, name, price, group) => ({id, name, price:price || 0, group:group || NH});
const hang = (id, name, o) => Object.assign({id, name, unit:'cái', stock:5, buy:1000, hangBan:true}, o);
const dat = (inventory, services) => ctx.datDb({clinic:{maKH:'RG'}, seq:{}, staff:[{id:'s1', name:'A', role:'Quản lý', email:'ql@vi-du.test', perm:'quanly'}],
  customers:[], inventory, receipts:[], treatments:[], appointments:[], invLog:[], services, rx:[]});
const noi = t => (Inv.nhomCua(t) || {}).dvId;
const luu = (d, id) => { ctx.__TOAST = ''; Inv.save({preventDefault(){}, target:{__d:Object.assign({stock:'1', dvId:''}, d)}}, id || ''); };
const kho = () => vm.runInContext('db', ctx).inventory;

console.log('--- Tu noi theo ten ---');
dat([hang('1','Vide'), hang('2','Fluorkid'), hang('3','Chỉ cuộn'), hang('4','Sáp'), hang('5','Bàn chải ion'), hang('6','Gang tay',{hangBan:false}), hang('7','Trám răng')],
  [dv('a','Nước súc miệng VIDE',130000), dv('b','Nước súc miệng FLUOR KID'), dv('c','Chỉ cuộn nha khoa'), dv('d','Sáp'), dv('e','IONIC'), dv('f','Gang tay'), dv('g','Trám răng',1,'Trám răng')]);
kiem('Vide', noi('Vide') === 'a'); kiem('Fluorkid', noi('Fluorkid') === 'b'); kiem('Chi cuon', noi('Chỉ cuộn') === 'c'); kiem('Sap', noi('Sáp') === 'd');
kiem('ten khac han thi khong doan', noi('Bàn chải ion') === '');
kiem('vat tu thuong khong bi noi', noi('Gang tay') === '');
kiem('khong noi sang nhom dieu tri', noi('Trám răng') === '');
kiem('gia lay theo bang gia', Inv.nhomCua('Vide').sell === 130000);
kiem('ban theo ten dich vu ra dung hang', (Inv.banTheoTen('Nước súc miệng VIDE') || {}).name === 'Vide');
kiem('khong goi y hai dong', !Inv.goiYBan().some(x => x.t === 'Vide') && Inv.goiYBan().some(x => x.t === 'Bàn chải ion'));
kiem('doc khong ghi vao du lieu', kho().every(l => l.dvId == null && l.sell == null));

console.log('--- Mo ho, tu chon, khong noi ---');
dat([hang('1','Vide'), hang('2','VIDE nha khoa')], [dv('a','Nước súc miệng VIDE')]);
kiem('hai mon giong mot dich vu -> khong noi', !noi('Vide') && !noi('VIDE nha khoa'));
dat([hang('1','Vide',{dvId:'e'}), hang('2','Kin',{dvId:'mat'}), hang('3','Sáp',{dvId:'-'}), hang('4','ABC',{tenKhac:'IONIC XL'})],
  [dv('a','Nước súc miệng VIDE'), dv('e','IONIC'), dv('k','Nước súc miệng KIN'), dv('s','Sáp'), dv('x','IONIC XL')]);
kiem('chon tay duoc giu', noi('Vide') === 'e'); kiem('dich vu da xoa -> tu noi lai', noi('Kin') === 'k');
kiem('co y khong noi', noi('Sáp') === '' && Inv.goiYBan().some(x => x.t === 'Sáp')); kiem('khop qua ten goi khac', noi('ABC') === 'x');

console.log('--- Nhap, sua ---');
const S = [dv('a','Nước súc miệng VIDE',130000), dv('e','IONIC',80000)];
dat([], S); luu({name:'Vide'});
kiem('mon moi trung ten -> thanh hang ban, tu noi', kho()[0].hangBan === true && noi('Vide') === 'a');
kiem('goi y ten co dich vu chua co hang', Inv.goiYTen().some(x => x.t === 'IONIC'));
luu({name:'Vide', expiry:'2028-01-01', buy:'9'});
kiem('lo thu hai: khong dong cung gia bang gia', kho().length === 2 && !kho()[1].sell && kho()[1].hangBan);
luu({name:'Vide', dvId:'-', hangBan:'on'}, kho()[0].id);
kiem('khong noi -> moi lo cung ghi', kho().every(l => l.dvId === '-') && noi('Vide') === '');
luu({name:'Vide', expiry:'2029-01-01', buy:'8'});
kiem('lo moi theo lua chon cu', kho().every(l => l.dvId === '-'));
luu({name:'Vide', dvId:'', hangBan:'on'}, kho()[0].id);
kiem('tra ve tu noi', noi('Vide') === 'a');
luu({name:'Bàn chải ion', dvId:'e'});
kiem('chon tay cho mon moi', noi('Bàn chải ion') === 'e' && kho().find(l => l.name === 'Bàn chải ion').hangBan);
luu({name:'Bàn chải ion', expiry:'2030-01-01', buy:'7'});
kiem('nhap them khong mat noi', kho().filter(l => l.name === 'Bàn chải ion').every(l => l.dvId === 'e'));
luu({name:'Gang tay'}); kiem('vat tu thuong van thuong', !kho().find(l => l.name === 'Gang tay').hangBan);
Inv.form(kho()[0].id);
kiem('man sua noi ro dang noi voi gi', /đang nối: Nước súc miệng VIDE/.test(ctx.__HTML));
Inv.form(''); kiem('man nhap mo duoc', /Tự nối theo tên/.test(ctx.__HTML));
const hong = bai.filter(x => !x).length;
console.log('\n' + (hong ? hong + ' HONG' : bai.length + ' DAT HET')); process.exit(hong ? 1 : 0);
