/* Menu Tài khoản (bấm chữ viết tắt góc trên phải):
   - nút "Tải lại bản mới nhất" phải hiện cho MỌI quyền, vì máy ở quầy do lễ tân và
     trợ thủ dùng mà họ không vào được Cài đặt;
   - nút "Cài đặt" chỉ hiện cho ai thật sự vào được, đừng để nút bấm vào rồi bị từ chối;
   - phải in số bản đang chạy để biết máy nào chưa tải bản mới. */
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
try { vm.runInContext(fs.readFileSync(path.join(G,'app.js'),'utf8')
  + ';try{ globalThis.App=App; globalThis.Perm=Perm; globalThis.datDb=v=>{db=v;}; }catch(e){}',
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

for (const [ai, nhan, coCaiDat] of [['ql@vi-du.test','Quan ly',true],
     ['lt@vi-du.test','Le tan',false], ['tt@vi-du.test','Tro thu',false],
     ['bs@vi-du.test','Bac si',false]]) {
  ctx.__AI = ai;
  App.accountMenu();
  const h = ctx.__HTML || '';
  console.log('\n--- ' + nhan + ' ---');
  kiem('co nut "Tai lai ban moi nhat"', /App\.taiLai\(\)/.test(h) && />Tải lại bản mới nhất</.test(h));
  kiem('in so ban dang chay', /Bản 218/.test(h));
  const coNut = /App\.go\('settings'\)/.test(h);
  kiem(coCaiDat ? 'co nut Cai dat' : 'KHONG co nut Cai dat (vao se bi tu choi)', coNut === coCaiDat);
  kiem('quyen khop bang ROLE_TABS', ctx.Perm.tabs().includes('settings') === coCaiDat);
}

console.log('\n--- may chay ban cu thi in dung so cu ---');
VER_SRC = 'app.js?v=207'; ctx.__AI = 'lt@vi-du.test';
App.accountMenu();
kiem('in "Bản 207"', /Bản 207/.test(ctx.__HTML||''));

console.log('\n' + bai.filter(Boolean).length + '/' + bai.length + ' dat');
process.exit(bai.every(Boolean) ? 0 : 1);
