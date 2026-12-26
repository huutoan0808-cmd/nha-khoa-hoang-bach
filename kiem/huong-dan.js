/* Hướng dẫn sử dụng (huongdan.js):
   - MỌI quyền đều mở được từ menu Tài khoản, vì chỉ quản lý vào được Cài đặt;
   - gõ không dấu vẫn ra đúng mục; mục ngoài quyền phải ghi rõ, không hiện khi chưa gõ;
   - tên nút nhắc trong bài phải còn có thật trong mã. Đổi tên nút mà quên sửa bài thì hỏng ở đây. */
const fs = require('fs'), vm = require('vm'), path = require('path');
const G = path.join(__dirname, '..');
const phanTu = () => ({style:{}, classList:{add(){},remove(){}}, scrollIntoView(){}, textContent:'', value:''});
let VER_SRC = 'app.js?v=218';
const ctx = {
  console, setTimeout: () => 0, clearTimeout, setInterval: () => 0, clearInterval,
  Date, JSON, Math, Set, Map, String, Object, Array, parseInt, parseFloat, isNaN, RegExp,
  document: {addEventListener(){}, querySelectorAll(){ return []; },
    querySelector(sel){ return /app\.js\?v=/.test(sel) ? {src: VER_SRC} : phanTu(); },
    getElementById(){ return phanTu(); }, createElement(){ return phanTu(); },
    body:{}, documentElement:{style:{setProperty(){}}}},
  navigator: {userAgent:'node', onLine:true},
  localStorage: {getItem(){return null;}, setItem(){}, removeItem(){}},
  location: {href:'http://x/', search:'', hash:''}, requestAnimationFrame: () => 0,
  fetch(){ return Promise.reject(new Error('x')); },
  crypto: {getRandomValues(a){ for(let i=0;i<a.length;i++) a[i]=i; return a; }},
  Cloud: {configured(){return true;}, loggedIn(){return true;}, who(){return ctx.__AI;}},
  /* sync.js không nạp trong hộp cát này — chỉ cần cái app gọi tới */
  Sync: {status(){ return {k:'ok', t:'Đã đồng bộ'}; }, snapshot(){}, tabs(){ return []; }},
  confirm: () => true, alert(){},
};
ctx.window = ctx; ctx.globalThis = ctx; ctx.self = ctx;
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(G,'config.js'),'utf8'), ctx, {filename:'config.js'});
try { vm.runInContext(fs.readFileSync(path.join(G,'huongdan.js'),'utf8') + '\n' + fs.readFileSync(path.join(G,'app.js'),'utf8')
  + ';try{ globalThis.App=App; globalThis.Perm=Perm; globalThis.HuongDan=HuongDan; globalThis.DS=HUONG_DAN; globalThis.datDb=v=>{db=v;}; }catch(e){}',
  ctx, {filename:'app.js'}); } catch(e){ console.log('(app.js dung giua duong): '+e.message.split('\n')[0]); }
const App = ctx.App;
if (!App || !App.accountMenu) { console.log('THAT BAI: khong lay duoc App'); process.exit(1); }
vm.runInContext('App.modal=function(t,h){ globalThis.__HTML=h; }; App.toast=function(){}; App.render=function(){};'
  + 'Att.myStaff=function(){ return (db.staff||[]).find(s=>s.email===Cloud.who())||null; };', ctx);

ctx.datDb({staff:[
  {id:'a', name:'Nguoi Quan Ly', role:'Quản lý', email:'ql@vi-du.test', perm:'quanly'},
  {id:'b', name:'Nguoi Le Tan',  role:'Lễ tân',  email:'lt@vi-du.test', perm:'letan'},
  {id:'c', name:'Nguoi Tro Thu', role:'Phụ tá',  email:'tt@vi-du.test', perm:'trothu'},
  {id:'d', name:'Nguoi Bac Si',  role:'Bác sĩ',  email:'bs@vi-du.test', perm:'bacsi'},
], clinic:{}, customers:[], receipts:[], treatments:[], appointments:[]});

const bai = [];
const kiem = (ten, ok, them) => { bai.push(!!ok);
  console.log((ok?'DAT  ':'HONG ')+ten+(them?'   — '+them:'')); };

const HD = ctx.HuongDan, DS = ctx.DS;
for (const [ai, nhan] of [['ql@vi-du.test','Quan ly'], ['lt@vi-du.test','Le tan'],
     ['tt@vi-du.test','Tro thu'], ['bs@vi-du.test','Bac si']]) {
  ctx.__AI = ai; HD.q = '';
  console.log('\n--- ' + nhan + ' ---');
  App.accountMenu();
  kiem('menu Tai khoan co nut Huong dan', /HuongDan\.mo\(\)/.test(ctx.__HTML || ''));
  HD.mo();
  kiem('mo ra co o tim va co bai', /type="search"/.test(ctx.__HTML) && /<details/.test(ctx.__HTML));
  kiem('khong lo nut nao cua Cai dat', !/App\.go\(/.test(ctx.__HTML));
  const ds = HD.tim('', '');
  kiem('chua go: chi hien bai dung quyen', ds.length > 0 && ds.every(m => HD.duocDung(m)), ds.length + '/' + DS.length + ' bai');
}

console.log('\n--- tim ---');
ctx.__AI = 'ql@vi-du.test';
for (const [go, dung] of [['xin nghi','Xin nghỉ'], ['nghỉ phép','Xin nghỉ'], ['sua phieu thu','Sửa hoặc huỷ phiếu thu'],
  ['quen mat khau','Đổi mật khẩu'], ['CCCD','Quét căn cước'], ['hoá đơn điện tử','Hoá đơn điện tử'],
  ['nhap kho','Nhập'], ['cham cong','Chấm công'], ['dat lich','Đặt lịch hẹn'], ['mat mang','Mất mạng'],
  ['cong doan','Tick công đoạn'], ['khach no','Khách đang nợ'], ['don thuoc','Kê đơn'], ['sao luu','Sao lưu'],
  ['doanh thu','Báo cáo cuối ngày'], ['chup phieu nhap kho','Nhập kho từ ảnh'], ['luong','lương']]) {
  const r = HD.tim(go, '');
  kiem('"' + go + '"', r.length && r[0].t.includes(dung), r.length ? r[0].t : 'khong ra gi');
}
kiem('go bay ba thi bao khong thay', /Không tìm thấy/.test((HD.q = 'zzqq', HD.ketQua(true))));
kiem('chu go vao duoc thoat HTML', !/<img/.test((HD.q = '<img src=x>', HD.ketQua(true) + HD.o('x', true))));
ctx.__AI = 'tt@vi-du.test'; HD.q = 'sao luu';
kiem('tro thu tim muc quan ly: thay bai, co ghi khong co quyen', /không có quyền/.test(HD.ketQua(true)));

console.log('\n--- ten nut nhac trong bai con co that ---');
const ma = fs.readdirSync(G).filter(f => (f.endsWith('.js') || f === 'index.html') && f !== 'huongdan.js')
  .map(f => fs.readFileSync(path.join(G, f), 'utf8')).join('\n')
  .normalize('NFC').replace(/&amp;/g, '&').toLowerCase();
const BO = ['Tài khoản','Thêm vào MH chính','Thêm vào màn hình chính','chưa đóng và chưa tải lại trang','Lưu ý:'];
const thieu = [];
for (const m of DS) for (const x of m.b.concat(m.y || '')) for (const g of x.matchAll(/<b>(.*?)<\/b>/g)) {
  if (BO.includes(g[1])) continue;
  const manh = g[1].replace(/&amp;/g, '&').replace(/^[^\p{L}\d]+|[^\p{L}\d]+$/gu, '').split('…').map(s => s.trim()).filter(Boolean);
  for (const s of manh) if (!ma.includes(s.normalize('NFC').toLowerCase())) thieu.push(m.t + ': ' + s);
}
kiem('moi ten nut deu tim thay trong ma', !thieu.length, thieu.join(' | '));

console.log('\n' + bai.filter(Boolean).length + '/' + bai.length + ' dat');
process.exit(bai.every(Boolean) ? 0 : 1);
