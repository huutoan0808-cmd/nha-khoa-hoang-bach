/* Một răng làm được nhiều dịch vụ: thêm dịch vụ thứ hai cho răng đã có dịch vụ phải
   thành dòng MỚI, không đè dòng cũ; sơ đồ, tổng tiền, bệnh án phải kể đủ cả hai. */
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
  + ';try{ globalThis.Inv=Inv; globalThis.Cust=Cust; globalThis.Treat=Treat; globalThis.App=App; globalThis.datDb=v=>{db=v;}; }catch(e){}',
  ctx, {filename:'app.js'}); } catch(e){ console.log('(app.js dung giua duong): '+e.message.split('\n')[0]); }
const Inv = ctx.Inv;
if (!ctx.Cust || !ctx.Treat) { console.log('THAT BAI: khong lay duoc Cust/Treat'); process.exit(1); }
vm.runInContext('App.modal=function(t,h){ globalThis.__HTML=h; }; App.toast=function(m){ globalThis.__TOAST=m; };'
  + 'App.render=function(){}; App.closeModal=function(){}; App.print=function(){};'
  + 'save=function(){}; Att.myStaff=function(){ return db.staff[0]; };'
  + 'Treat.printReceipt=function(){};', ctx);

const bai = [];
const kiem = (ten, ok, them) => { bai.push(!!ok);
  console.log((ok?'DAT  ':'HONG ')+ten+(them?'   — '+them:'')); };
const {Cust, Treat} = ctx;

ctx.datDb({
  clinic:{maKH:'RG'}, seq:{receipt:100, cust:1}, episodes:[], receipts:[], inventory:[],
  staff:[{id:'s1', name:'BS Thu', role:'Bác sĩ', email:'ql@vi-du.test', perm:'ql'}],
  services:[{id:'v1', name:'Trám răng', price:300000, group:'Trám'},
            {id:'v2', name:'Điều trị tuỷ', price:1500000, group:'Nội nha'},
            {id:'v3', name:'Mão sứ', price:3000000, group:'Phục hình'}],
  customers:[{id:'c1', code:'RG-0001', name:'Khach Thu', phone:'0900000001', teeth:{}, record:{dienBien:[]}}],
  treatments:[],
});
const db = vm.runInContext('db', ctx);
vm.runInContext('App.state.custSel="c1"; App.state.treatCust="c1";', ctx);
const c = db.customers[0];
const them = (rang, dichVu, donGia) => Treat.khThemSave({preventDefault(){},
  target:{__d:{rang:String(rang), dichVu, donGia:String(donGia), sl:'1', tinhTrangDT:'Báo giá'}}});
const cua = n => db.treatments.filter(t => t.customerId==='c1' && String(t.tuRang)===String(n));

console.log('--- 1. Them 2 dich vu cho rang 36 ---');
them(36, 'Điều trị tuỷ', 1500000);
them(36, 'Mão sứ', 3000000);
kiem('rang 36 co 2 dong dich vu', cua(36).length === 2, cua(36).map(t=>t.name).join(' + '));
kiem('dong dau (tuy) van con, khong bi de', cua(36).some(t=>t.name==='Điều trị tuỷ'));
kiem('so do ke hoach giu ten dich vu dau', c.teethKH[36].dichVu === 'Điều trị tuỷ', c.teethKH[36].dichVu);
kiem('dvRang ke du 2 dich vu', Cust.dvRang(c, 36).length === 2);
kiem('tong ke hoach = 4.500.000', Cust.tienKeHoach(c, [36]) === 4500000, Cust.tienKeHoach(c,[36]));

console.log('\n--- 2. Them lai dung dich vu cu thi SUA dong cu, khong nhan doi ---');
them(36, 'Mão sứ', 3500000);
kiem('van 2 dong', cua(36).length === 2, cua(36).length);
kiem('gia mao su da sua thanh 3.500.000', (cua(36).find(t=>t.name==='Mão sứ')||{}).donGia === 3500000,
     (cua(36).find(t=>t.name==='Mão sứ')||{}).donGia);

console.log('\n--- 3. Rang khac khong bi anh huong ---');
them(11, 'Trám răng', 300000);
kiem('rang 11 mot dong', cua(11).length === 1);
kiem('tong 2 rang = 5.300.000', Cust.tienKeHoach(c, [11, 36]) === 5300000, Cust.tienKeHoach(c,[11,36]));

console.log('\n--- 4. Cau rang gop "36, 37" khong bi cong lap ---');
db.treatments.push({id:'cau', customerId:'c1', name:'Cầu sứ', tooth:'36, 37', donGia:2000000, sl:1, status:'Báo giá'});
c.teethKH[37] = {s:'ok', mat:[], dichVu:'Cầu sứ'};
kiem('rang 36 thay ca cau', Cust.dvRang(c, 36).some(x=>x.ten==='Cầu sứ'));
kiem('tong 36+37 tinh cau 1 lan', Cust.tienKeHoach(c, [36, 37]) === 1500000+3500000+2000000, Cust.tienKeHoach(c,[36,37]));

console.log('\n--- 5. Ho so cu chi co ten tren so do, chua co dong dich vu ---');
c.teethKH[21] = {s:'ok', mat:[], dichVu:'Trám răng'};
kiem('dvRang lay ten tren so do', Cust.dvRang(c, 21).length === 1 && !Cust.dvRang(c, 21)[0].hm);
kiem('tien lay gia bang gia', Cust.tienKeHoach(c, [21]) === 300000);

console.log('\n--- 6. Khung bam vao rang tren so do kham ---');
let f = '';
try { f = Cust.rangFormHTML(c, 36, 'teeth'); } catch(e){ f = 'LOI: ' + e.message; }
kiem('ve duoc khung', !f.startsWith('LOI'), f.startsWith('LOI') ? f : '');
kiem('tieu de dem so dich vu', /Dịch vụ của răng 36 \(3\)/.test(f));
kiem('ke du tuy + mao + cau', ['Điều trị tuỷ','Mão sứ','Cầu sứ'].every(x => f.includes(x)));
kiem('moi dich vu co nut sua rieng', (f.match(/Cust\.dvChoRang\(36,'/g) || []).length === 3);
kiem('co nut them dich vu khac', f.includes('Thêm dịch vụ khác cho răng này'));

console.log('\n' + bai.filter(Boolean).length + '/' + bai.length + ' dat');
process.exit(bai.every(Boolean) ? 0 : 1);
