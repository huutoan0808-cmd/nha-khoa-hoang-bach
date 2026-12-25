/* Định mức kho (v294): quản lý đặt trong Cài đặt, so theo TỔNG tồn các lô; form nhập có
   "Tên gọi khác", dùng để tìm kho và khớp tên trên ảnh phiếu. */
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



const {SCREENS} = ctx;
const db = () => vm.runInContext('db', ctx);
const ev = d => ({preventDefault(){}, target:{__d:d}});
const vai = v => { ctx.__AI = v + '@vi-du.test'; };
const lo = (id, name, stock, min, expiry) => ({id, name, unit:'Hộp', stock, min, buy:0, sell:0, expiry:expiry||'', supplier:''});
const dung = inv => { ctx.__TOAST = ''; ctx.__HTML = ''; ctx.App.state.invSearch = '';
  ctx.datDb({clinic:{}, seq:{}, services:[], customers:[], invLog:[], receipts:[], treatments:[], appointments:[], labs:[], expenses:[], careTasks:[], leaves:[],
    staff:['quanly','trothu','letan'].map(v => ({id:v, name:v, perm:v, email:v+'@vi-du.test', active:true})), inventory:inv}); };
const muc = n => Inv.nhomCua(n).min;

console.log('--- 1. Form nhap ---');
dung([lo('a','Găng tay size S',10,2)]); vai('trothu'); Inv.form();
const f = ctx.__HTML;
kiem('co o Ten goi khac ngay duoi ten vat tu', f.indexOf('name="tenKhac"') > f.indexOf('Tên vật tư') && f.indexOf('name="tenKhac"') < f.indexOf('name="unit"'));
kiem('nhan So luong thay Ton kho', />Số lượng</.test(f) && !/>Tồn kho</.test(f));
kiem('khong con o dinh muc', !/name="min"/.test(f) && !/undefined|\$\{/.test(f));

console.log('\n--- 2. Ten goi khac ---');
Inv.save(ev({name:'Găng tay size S', tenKhac:'bao tay S, Bao Tay s; găng y tế S', unit:'Hộp', stock:'5', min:'99'}), '');
kiem('ap cho moi lo, bo ten trung', db().inventory.every(l => l.tenKhac === 'bao tay S, găng y tế S'), db().inventory[0].tenKhac);
kiem('min gui len bi bo qua, lo moi giu dinh muc cu', muc('Găng tay size S') === 2);
kiem('ten tren phieu khop theo ten goi khac', Inv.khopTen('Găng y tế S','Hộp').name === 'Găng tay size S', JSON.stringify(Inv.khopTen('Găng y tế S','Hộp')));
Inv.save(ev({name:'Găng tay size S', tenKhac:'', unit:'Hộp', stock:'1'}), '');
kiem('nhap them de trong khong mat ten cu', Inv.nhomCua('Găng tay size S').tenKhac === 'bao tay S, găng y tế S');
kiem('o goi y tim duoc theo ten goi khac', Inv.goiYTen().some(x => x.t === 'Găng tay size S' && /bao tay S/.test(x.s)));
db().inventory.push(lo('z','Mũi khoan',3,0));
kiem('man Kho hien ten goi khac', /Còn gọi: bao tay S/.test(SCREENS.inventory()) && !/undefined|\$\{/.test(SCREENS.inventory()));
vai('quanly'); Inv.save(ev({name:'Găng tay size S', tenKhac:'khoan', unit:'Hộp', stock:'3'}), 'z');
kiem('doi sang ten da co thi gop ten goi khac', Inv.nhomCua('Găng tay size S').tenKhac === 'bao tay S, găng y tế S, khoan', Inv.nhomCua('Găng tay size S').tenKhac);

console.log('\n--- 3. Dinh muc ---');
dung([lo('a','Găng tay size S',3,0), lo('b','Găng tay size S',4,0), lo('c','Composite A2',9,1)]);
const k = Inv.nhomCua('Găng tay size S').key;
vai('trothu'); Inv.dinhMucForm(); kiem('tro thu khong mo duoc bang', !ctx.__HTML, ctx.__TOAST);
Inv.dinhMucSave(ev({[k]:'5'})); kiem('tro thu khong luu duoc', !db().clinic.dinhMuc);
vai('letan'); Inv.dinhMucSave(ev({[k]:'5'})); kiem('le tan khong luu duoc', !db().clinic.dinhMuc);
vai('quanly'); Inv.dinhMucForm(); kiem('quan ly mo duoc, du mat hang', (ctx.__HTML.match(/data-tim=/g)||[]).length === 2 && !/undefined|\$\{/.test(ctx.__HTML));
Inv.dinhMucSave(ev({[k]:'5', [Inv.nhomCua('Composite A2').key]:'1'}));
kiem('luu dung cai doi', JSON.stringify(db().clinic.dinhMuc) === JSON.stringify({[k]:5}), ctx.__TOAST);
const pill = t => (SCREENS.inventory().match(new RegExp('class="pill [a-z]+"'+t,'g'))||[]).length;
kiem('tong 7 > 5: chua bao do du moi lo deu duoi 5', pill('>Dưới định mức<') === 0 && pill('>Sắp hết<') === 1);
db().inventory[0].stock = 1; kiem('tong 5 = 5: bao mot lan', pill('>Dưới định mức<') === 1);
const tq = SCREENS.dashboard ? SCREENS.dashboard() : ''; 
kiem('Tong quan bao mot dong, dung tong', (tq.match(/Găng tay size S<\/b> — Dưới định mức, tồn 5 Hộp \(định mức 5\)/g)||[]).length === 1);
Inv.dinhMucSave(ev({[Inv.nhomCua('Composite A2').key]:''}));
kiem('de trong la bo dinh muc cu cua lo', muc('Composite A2') === 0);
Inv.save(ev({name:'Găng S', tenKhac:'', unit:'Hộp', stock:'1'}), 'a');
kiem('doi ten thi dinh muc di theo', muc('Găng S') === 5 && muc('Găng tay size S') === 5);
/* Màn Cài đặt gọi nhiều tệp khác (khoagio, mahoa…): thiếu tệp nào thì giả tệp đó */
const gia = new Proxy(function(){}, {get:(t,p) => p === Symbol.toPrimitive ? () => '' : gia, apply:() => ''});
let cd = ''; ctx.Sync = gia;
for (let i = 0; i < 20 && !cd; i++) {
  try { cd = SCREENS.settings(); }
  catch(e) { const m = /^(\w+) is not defined/.exec(e.message); if (!m) { console.log(e.message); break; } ctx[m[1]] = gia; }
}
kiem('Cai dat co the Dinh muc', /Inv\.dinhMucForm\(\)"\s*>Đặt định mức/.test(cd));

const hong = bai.filter(x => !x).length;
console.log('\n' + (bai.length - hong) + '/' + bai.length + ' dat'); process.exit(hong ? 1 : 0);
