/* v333: ô Hình ảnh (Có, Không, Nợ) cuối dòng dịch vụ trong báo cáo của Media, dùng chung với diễn biến. */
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
  + ';try{ globalThis.Inv=Inv; globalThis.Rep=Rep; globalThis.Perm=Perm; globalThis.SCREENS=SCREENS; globalThis.App=App; globalThis.Treat=Treat; globalThis.layDb=()=>db; globalThis.datDb=v=>{db=v;}; }catch(e){}',
  ctx, {filename:'app.js'}); } catch(e){ console.log('(app.js dung giua duong): '+e.message.split('\n')[0]); }
const Inv = ctx.Inv;
if (!Inv || !Inv.anhLuu) { console.log('THAT BAI: khong lay duoc Inv'); process.exit(1); }
vm.runInContext('App.modal=function(t,h){ globalThis.__HTML=h; }; App.toast=function(m){ globalThis.__TOAST=m; };'
  + 'App.render=function(){}; App.closeModal=function(){}; App.print=function(){};'
  + 'save=function(){}; Att.myStaff=function(){ return Perm.me(); };'
  + 'Treat.printReceipt=function(){};', ctx);

vm.runInContext(fs.readFileSync(path.join(G,'congviec.js'),'utf8') + ';globalThis.DTN=DTN;globalThis.CV=CV;', ctx, {filename:'congviec.js'});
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


const dien = () => { dung(); const db = ctx.layDb();
  db.treatments.push({id:'cu1', customerId:'c3', date:'2026-01-05', name:'Chỉnh nha', price:1234000, qty:1, status:'done'},
    {id:'bg', customerId:'c2', date:T, name:'Implant báo giá', price:1234000, qty:1, status:'Báo giá'});
  db.customers[0].record = {dienBien: [{id:'v1', date:T, treatmentId:'t1', treatmentIds:['t1','t2'], hinhAnh:'Nợ'}]};
  db.customers[2].record = {dienBien: [{id:'v3', date:T, treatmentId:'cu1', treatmentIds:['cu1']}]};
  return db; };
const o = x => (String(x).match(/<select data-hinh="[^"]*"/g) || []).map(y => y.slice(19, -1));

console.log('--- 1. Form bao cao cuoi ngay ---');
let db = dien(); vai('media'); ctx.__GO = '';
ctx.CV.formBaoCao(); let f = ctx.__HTML;
kiem('moi dong dich vu mot o, buoi lam 2 dich vu gop mot', o(f).sort().join() === 't:c2:t3,t:c2:t4,v:c1:v1,v:c3:v3', o(f).join());
kiem('tai kham dich vu lam tu truoc van co', f.includes('Chỉnh nha'));
kiem('bao gia khong vao', !f.includes('Implant báo giá'));
kiem('gia tri tu dien bien hien san', /v:c1:v1[\s\S]*?value="Nợ" selected/.test(f) && f.includes('1 nợ · 3 chưa ghi'));
kiem('khong lot tien', !lot(f).length, lot(f).join());

console.log('--- 2. Chon o bao cao ---');
Rep.datHinh('v','c1','v1','Có'); Rep.datHinh('t','c2','t3','Nợ');
kiem('dien bien cua khach doi theo', db.customers[0].record.dienBien[0].hinhAnh === 'Có' && db.customers[0]._up > 0);
kiem('chua co dien bien thi khong tu sinh', !(db.customers[1].record && db.customers[1].record.dienBien) && db.treatments[2].hinhAnh === 'Nợ');
Rep.datHinh('v','c1','v1','Bậy'); kiem('gia tri la thi bo qua', db.customers[0].record.dienBien[0].hinhAnh === 'Có');
Rep.datHinh('v','c1','khongco','Có'); kiem('dong da xoa thi bao', /vừa bị xoá/.test(ctx.__TOAST));
App.state.rp.type = 'day'; let m = SCREENS.reports();
kiem('bang Khach tung ngay cung co o', o(m).length === 4 && m.includes('1 có · 0 không · 1 nợ · 2 chưa ghi') && !lot(m).length);
kiem('van bam duoc dich vu', m.includes("Rep.moDV('c1'"));

console.log('--- 3. Gui va xem bao cao ---');
const gui = () => ctx.CV.luuBaoCao({preventDefault(){}, target:{__d:{daLam:'quay phim', conVuong:'', deXuat:''}, querySelectorAll: () => []}});
gui(); const b = ctx.CV.bc()[0];
kiem('chot tong luc gui', b && JSON.stringify(b.hinhAnh) === '{"co":1,"khong":0,"no":1,"chua":2}');
ctx.__HTML = ''; ctx.CV.xemBaoCao(b.id);
kiem('mo lai thay tong va tung dong', ctx.__HTML.includes('lúc gửi báo cáo') && o(ctx.__HTML).length === 4);

console.log('--- 4. Nguoi khac ---');
for (const v of ['bacsi','trothu']) { dien(); vai(v); ctx.__HTML = ''; ctx.CV.formBaoCao();
  kiem(v + ': form khong co bang hinh', !o(ctx.__HTML).length);
  Rep.datHinh('v','c1','v1','Không'); kiem(v + ': goi thang bi chan', ctx.layDb().customers[0].record.dienBien[0].hinhAnh === 'Nợ'); }
db = dien(); vai('media'); db.customers = []; db.treatments = []; db.receipts = []; ctx.CV.formBaoCao();
kiem('ngay khong khach van mo duoc', ctx.__HTML.includes('Chưa có khách nào'));

const hong = bai.filter(x => !x).length;
console.log(hong ? 'THAT BAI ' + hong + '/' + bai.length : 'TAT CA DAT ' + bai.length + '/' + bai.length);
process.exit(hong ? 1 : 0);
