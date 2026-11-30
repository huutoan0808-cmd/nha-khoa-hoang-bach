/* Hàng bán lẻ: xuất kho kiểu "Bán cho khách" phải trừ kho, ghi nhật ký VÀ lập phiếu
   thu đúng số tiền; sổ kiểm kê phải khớp với từng cột trong sổ giấy của phòng khám. */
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

const dungDb = () => ctx.datDb({
  clinic:{maKH:'RG'}, seq:{receipt:100, cust:1},
  staff:[{id:'s1', name:'Le Tan Thu', role:'Lễ tân', email:'ql@vi-du.test', perm:'letan'}],
  customers:[{id:'c1', code:'KH-0001', name:'Khach Thu', phone:'0900000001', record:{dienBien:[]}}],
  inventory:[{id:'i1', name:'Vide', unit:'chai', stock:23, min:2, buy:80000, sell:130000, hangBan:true},
             {id:'i2', name:'Gang tay', unit:'hộp', stock:10, min:1, buy:50000}],
  receipts:[], treatments:[], appointments:[], invLog:[], services:[], rx:[],
});
const ban = (d) => { dungDb.__x = 0; Inv.xuatSave({preventDefault(){}, target:{__d:d}}, d.__ten || 'Vide'); };

console.log('--- 1. Ban cho khach: tru kho + nhat ky + phieu thu ---');
dungDb();
ban({qty:'2', date:'2026-11-10', reason:'Bán cho khách', banKH:'Khach Thu · KH-0001',
     banGia:'130000', banMethod:'Tiền mặt'});
const db1 = ctx.__db = vm.runInContext('db', ctx);
kiem('ton kho 23 -> 21', db1.inventory[0].stock === 21, 'con ' + db1.inventory[0].stock);
kiem('ghi 1 dong nhat ky', db1.invLog.length === 1);
kiem('nhat ky mang dung ly do + tien', db1.invLog[0].reason === 'Bán cho khách' && db1.invLog[0].tien === 260000);
kiem('nhat ky giu ngay da chon', db1.invLog[0].date === '2026-11-10', db1.invLog[0].date);
kiem('lap 1 phieu thu', db1.receipts.length === 1);
const r = db1.receipts[0] || {};
kiem('phieu thu dung tien 260.000', r.amount === 260000, String(r.amount));
kiem('phieu thu dung khach', r.customerId === 'c1');
kiem('phieu thu dung ngay ban', r.date === '2026-11-10', r.date);
kiem('phieu thu KHONG mang co so cu (old)', !r.old);
kiem('co dau banHang de tach rieng sau nay', r.banHang && r.banHang.sl === 2 && r.banHang.gia === 130000);
kiem('so phieu tang tu db.seq', r.no === 'PT-101', r.no);

console.log('\n--- 2. Thieu khach hoac thieu gia thi KHONG duoc dong nao ---');
dungDb();
ban({qty:'2', reason:'Bán cho khách', banKH:'', banGia:'130000'});
let d2 = vm.runInContext('db', ctx);
kiem('khong chon khach -> khong tru kho', d2.inventory[0].stock === 23, 'con ' + d2.inventory[0].stock);
kiem('khong chon khach -> khong lap phieu', d2.receipts.length === 0);
kiem('co bao cho le tan biet', /Chọn khách/.test(ctx.__TOAST || ''), ctx.__TOAST);
dungDb();
ban({qty:'2', reason:'Bán cho khách', banKH:'Khach Thu · KH-0001', banGia:''});
d2 = vm.runInContext('db', ctx);
kiem('thieu don gia -> khong tru kho', d2.inventory[0].stock === 23);
kiem('thieu don gia -> khong lap phieu', d2.receipts.length === 0);

console.log('\n--- 3. Tang khach / dung trong PK: tru kho nhung KHONG ra tien ---');
dungDb();
ban({qty:'3', date:'2026-11-11', reason:'Tặng khách'});
ban({qty:'2', date:'2026-11-12', reason:'Dùng trong phòng khám'});
ban({qty:'5', date:'2026-11-13', reason:'Chuyển sang Gò Quao'});
const d3 = vm.runInContext('db', ctx);
kiem('ton 23 - 3 - 2 - 5 = 13', d3.inventory[0].stock === 13, 'con ' + d3.inventory[0].stock);
kiem('khong lap phieu thu nao', d3.receipts.length === 0);

console.log('\n--- 4. So kiem ke khop tung cot ---');
dungDb();
ban({qty:'2', date:'2026-11-10', reason:'Bán cho khách', banKH:'Khach Thu · KH-0001', banGia:'130000', banMethod:'Tiền mặt'});
ban({qty:'3', date:'2026-11-11', reason:'Tặng khách'});
ban({qty:'1', date:'2026-11-12', reason:'Dùng trong phòng khám'});
ban({qty:'5', date:'2026-11-13', reason:'Chuyển sang Gò Quao'});
ban({qty:'4', date:'2026-10-20', reason:'Bán cho khách', banKH:'Khach Thu · KH-0001', banGia:'130000', banMethod:'Tiền mặt'});
vm.runInContext("App.state.kkThang='2026-11';", ctx);
const so = Inv.kkSo();
kiem('chi liet ke mat hang danh dau hang ban', so.length === 1 && so[0].g.name === 'Vide', so.length + ' dong');
const k = so[0] || {};
kiem('ban ra thang 11 = 2 (khong tinh 4 cua thang 10)', k.ban === 2, String(k.ban));
kiem('tang khach = 3', k.tang === 3);
kiem('dung trong PK = 1', k.dung === 1);
kiem('chuyen chi nhanh = 5', k.chuyen === 5);
kiem('ton cuoi ky = 23 - 15 = 8', k.tonCuoi === 8, String(k.tonCuoi));
/* 23 la ton TRUOC moi giao dich. Thang 10 ban 4 chai -> dau thang 11 con 19.
   Cot "Ton dau" phai tinh nguoc theo NGAY ghi tren nhat ky, khong theo thu tu bam. */
kiem('ton dau ky = 19 (23 tru 4 chai ban thang 10)', k.tonDau === 19, String(k.tonDau));
kiem('tien hang thang 11 = 260.000', k.tien === 260000, String(k.tien));
kiem('ton dau - ban - tang - dung - chuyen + nhap = ton cuoi',
     k.tonDau + k.nhap - k.ban - k.tang - k.dung - k.chuyen - k.khac === k.tonCuoi);

console.log('\n--- 5. Vat tu thuong khong dinh gi toi hang ban ---');
kiem('Gang tay khong vao so kiem ke', !so.some(x => x.g.name === 'Gang tay'));


console.log('\n--- 6. Ban ngay trong o Dich vu (le tan hay dung) ---');
dungDb();
vm.runInContext("App.state.treatCust='c1'; App.state.custSel='c1';", ctx);
const goiDV = d => vm.runInContext("Treat.khThemSave({preventDefault:function(){}, target:{__d:"
  + JSON.stringify(d) + "}});", ctx);
goiDV({dichVu:'Vide', rang:'', donGia:'130000', sl:'2', tinhTrangDT:'Hoàn tất'});
const d6 = vm.runInContext('db', ctx);
kiem('tru kho 23 -> 21', d6.inventory[0].stock === 21, 'con ' + d6.inventory[0].stock);
kiem('ghi nhat ky "Ban cho khach"', d6.invLog.length === 1 && d6.invLog[0].reason === 'Bán cho khách');
kiem('nhat ky co tien de vao so kiem ke', d6.invLog[0].tien === 260000, String(d6.invLog[0].tien));
kiem('danh dau la di tu o Dich vu', d6.invLog[0].tuDichVu === 1);
kiem('KHONG lap phieu thu (tien di duong hang muc, lap nua la dem 2 lan)',
     d6.receipts.length === 0, d6.receipts.length + ' phieu');
kiem('co lap hang muc dieu tri', (d6.treatments || []).length === 1, (d6.treatments||[]).length + ' hang muc');

console.log('\n--- 7. Khong du hang thi khong ghi gi ---');
dungDb();
vm.runInContext("App.state.treatCust='c1';", ctx);
goiDV({dichVu:'Vide', rang:'', donGia:'130000', sl:'99'});
const d7 = vm.runInContext('db', ctx);
kiem('khong tru kho', d7.inventory[0].stock === 23, 'con ' + d7.inventory[0].stock);
kiem('khong lap hang muc', (d7.treatments || []).length === 0);
kiem('bao ro con bao nhieu', /chỉ còn 23/.test(ctx.__TOAST || ''), ctx.__TOAST);

console.log('\n--- 8. Hang ban gan vao rang thi tu choi ---');
dungDb();
vm.runInContext("App.state.treatCust='c1';", ctx);
goiDV({dichVu:'Vide', rang:'36', donGia:'130000', sl:'1'});
const d8 = vm.runInContext('db', ctx);
kiem('khong tru kho', d8.inventory[0].stock === 23);
kiem('bao le tan bo chon rang', /đừng gắn vào răng/.test(ctx.__TOAST || ''), ctx.__TOAST);

console.log('\n--- 9. Goi y trong o Dich vu ---');
dungDb();
const gy = Inv.goiYBan();
kiem('chi goi y mat hang danh dau hang ban', gy.length === 1 && gy[0].t === 'Vide');
kiem('dong goi y co gia va ton', /130\.000/.test(gy[0].s) && /còn 23/.test(gy[0].s), gy[0].s);


console.log('\n--- 10. Noi hang ban voi dich vu san co ---');
ctx.datDb({
  clinic:{maKH:'RG'}, seq:{receipt:100},
  staff:[{id:'s1', name:'Le Tan', role:'Lễ tân', email:'ql@vi-du.test', perm:'letan'}],
  customers:[{id:'c1', code:'KH-0001', name:'Khach Thu', phone:'0900000001', record:{dienBien:[]}}],
  services:[{id:'dv1', name:'Nước súc miệng VIDE', group:'Sản phẩm chăm sóc răng miệng', price:130000},
            {id:'dv9', name:'Cạo vôi răng', group:'Nha chu', price:300000}],
  inventory:[{id:'i1', name:'Vide', unit:'chai', stock:23, min:2, sell:130000, hangBan:true, dvId:'dv1'},
             {id:'i2', name:'Kinkid', unit:'chai', stock:5, sell:120000, hangBan:true}],
  receipts:[], treatments:[], appointments:[], invLog:[], rx:[],
});

const gy10 = vm.runInContext("Inv.themTon(Svc.goiY(1)).concat(Inv.goiYBan())", ctx);
const ten10 = gy10.map(x => x.t);
kiem('dich vu da noi KHONG bi nhan doi', ten10.filter(t => /VIDE/i.test(t)).length === 1,
     ten10.filter(t => /vide/i.test(t)).join(' | '));
kiem('khong con dong "Vide" rieng', !ten10.includes('Vide'), ten10.join(' | '));
kiem('dong dich vu co ghi ton', /còn 23 chai/.test((gy10.find(x => /VIDE/i.test(x.t)) || {}).s || ''),
     (gy10.find(x => /VIDE/i.test(x.t)) || {}).s);
kiem('mat hang CHUA noi van duoc goi y rieng', ten10.includes('Kinkid'));

console.log('\n--- 11. Ban bang ten DICH VU van tru kho ---');
vm.runInContext("App.state.treatCust='c1';", ctx);
vm.runInContext("Treat.khThemSave({preventDefault:function(){}, target:{__d:"
  + JSON.stringify({dichVu:'Nước súc miệng VIDE', rang:'', donGia:'130000', sl:'3'}) + "}});", ctx);
const d11 = vm.runInContext('db', ctx);
kiem('tru kho 23 -> 20', d11.inventory[0].stock === 20, 'con ' + d11.inventory[0].stock);
kiem('ghi nhat ky dung ten MAT HANG (de vao so kiem ke)',
     d11.invLog.length === 1 && d11.invLog[0].name === 'Vide', (d11.invLog[0]||{}).name);
kiem('tien hang 390.000', (d11.invLog[0]||{}).tien === 390000, String((d11.invLog[0]||{}).tien));
kiem('van lap hang muc dieu tri', (d11.treatments||[]).length === 1);
kiem('khong lap phieu thu', d11.receipts.length === 0);

console.log('\n--- 12. Dich vu thuong khong dinh gi toi kho ---');
vm.runInContext("Treat.khThemSave({preventDefault:function(){}, target:{__d:"
  + JSON.stringify({dichVu:'Cạo vôi răng', rang:'', donGia:'300000', sl:'1'}) + "}});", ctx);
const d12 = vm.runInContext('db', ctx);
kiem('kho khong doi', d12.inventory[0].stock === 20 && d12.inventory[1].stock === 5);
kiem('khong ghi them nhat ky kho', d12.invLog.length === 1);

console.log('\n' + bai.filter(Boolean).length + '/' + bai.length + ' dat');
process.exit(bai.every(Boolean) ? 0 : 1);
