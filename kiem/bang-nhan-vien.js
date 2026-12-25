/* Bảng thông tin nhân viên (v294): một bảng chung cho quản lý, bỏ người đã nghỉ và tài khoản
   demo; ô trống hiện "thiếu"; người không phải quản lý không thấy hồ sơ người khác. Dữ liệu giả. */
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
  + ';try{ globalThis.NV=NV; globalThis.Perm=Perm; globalThis.SCREENS=SCREENS; globalThis.App=App; globalThis.Treat=Treat; globalThis.datDb=v=>{db=v;}; }catch(e){}',
  ctx, {filename:'app.js'}); } catch(e){ console.log('(app.js dung giua duong): '+e.message.split('\n')[0]); }
const NV = ctx.NV;
if (!NV || !NV.bang) { console.log('THAT BAI: khong lay duoc NV'); process.exit(1); }
vm.runInContext('App.modal=function(t,h){ globalThis.__HTML=h; }; App.toast=function(m){ globalThis.__TOAST=m; };'
  + 'App.render=function(){}; App.closeModal=function(){}; App.print=function(){};'
  + 'save=function(){}; Att.myStaff=function(){ return Perm.me(); };'
  + 'Treat.printReceipt=function(){};', ctx);

const bai = [];
const kiem = (ten, ok, them) => { bai.push(!!ok);
  console.log((ok?'DAT  ':'HONG ')+ten+(them?'   — '+them:'')); };



const App = ctx.App;
ctx.datDb({clinic:{}, seq:{}, staff:[
  {id:'ql', name:'Quản Lý A', role:'Quản lý', perm:'quanly', email:'ql@vi-du.test', active:true, hs:{sdt:'000-111', stk:'STK-GIA', nganHang:'NH Giả'}},
  {id:'tt', name:'Trợ Thủ <B>', role:'Trợ thủ', perm:'trothu', email:'tt@vi-du.test', active:true, hs:{}},
  {id:'trong', name:'Chưa Đặt Active', role:'Kế toán', email:'', hs:{}},
  {id:'nghi', name:'Người Đã Nghỉ', role:'Trợ thủ', active:false, hs:{}},
  {id:'demobacsi', name:'Demo - Bác sĩ', role:'Bác sĩ', active:true, hs:{}},
  {id:'ht', name:'Quản lý hệ thống', role:'Quản lý', active:true, hs:{}}]});
App.state = App.state || {};
ctx.__AI = 'ql@vi-du.test';
let t = NV.tab();
const dem = (s, re) => (s.match(re) || []).length;
kiem('một bảng duy nhất, không còn thẻ rời', dem(t, /<table/g) === 1 && !t.includes('nv-the"'));
kiem('đúng 3 người đang làm', dem(t, /class="nv-hang"/g) === 3, dem(t, /class="nv-hang"/g) + ' hàng');
kiem('bỏ người đã nghỉ, demo, tài khoản hệ thống', !/Người Đã Nghỉ|Demo - |Quản lý hệ thống/.test(t));
kiem('tên được thoát HTML', t.includes('Trợ Thủ &lt;B&gt;') && !t.includes('<B>'));
const soCot = NV.NHOM.reduce((a, g) => a + g[1].length, 0) + 2;
const hang = t.split('class="nv-hang"').slice(1).map(x => dem(x.split('</tr>')[0], /<td/g));
kiem('mỗi hàng đủ số cột', hang.every(n => n === soCot), hang.join(',') + ' / ' + soCot);
kiem('ô trống hiện "thiếu", bấm vào mở form', /nv-thieu"><button[^>]*NV\.form\('tt'\)/.test(t));
kiem('số tài khoản có nút chép', t.includes("NV.chep('STK-GIA')"));
const hd = l => NV.duDu({name:'x', hs:{loaiHD:l}})[1];
kiem('ngày hết hạn chỉ tính thiếu khi hợp đồng có thời hạn', hd('Xác định thời hạn') === hd('Không xác định thời hạn') + 1);
if (process.argv[2]) fs.writeFileSync(process.argv[2], t);
App.state.nvNhom = 3; t = NV.tab();
kiem('chọn nhóm Ngân hàng chỉ còn cột ngân hàng', t.includes('Số tài khoản</th>') && !t.includes('Số CCCD</th>'));
App.state.nvNhom = -1; App.state.nvTim = '000-111'; t = NV.tab();
kiem('vẽ lại vẫn giữ ô tìm', dem(t, /class="nv-hang"[^>]*display:none/g) === 2);
App.state.nvTim = '';
ctx.__AI = 'tt@vi-du.test'; t = NV.tab();
kiem('trợ thủ không thấy bảng và hồ sơ người khác', !t.includes('<table') && !t.includes('STK-GIA') && !t.includes('Quản Lý A'));
console.log(bai.every(Boolean) ? '\nDAT HET ' + bai.length : '\nCO BAI HONG');
process.exit(bai.every(Boolean) ? 0 : 1);
