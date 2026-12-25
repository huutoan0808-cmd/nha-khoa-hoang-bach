/* Nhập kho từ ảnh hoá đơn: 3 phiếu thật tháng 12/2026 phải ra đúng tên trong kho, đúng số
   lượng, đúng tổng tiền; nhập hai lần phải hỏi; tên sửa tay lần đầu thì lần sau tự điền. */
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
  confirm: () => { ctx.__HOI = (ctx.__HOI||0)+1; return ctx.__DONGY; }, alert(){},
};
ctx.window = ctx; ctx.globalThis = ctx; ctx.self = ctx;
/* FormData giả: lấy thẳng dữ liệu gắn trên thẻ form */
ctx.FormData = function(t){ this._e = Object.entries(t.__d || {}); };
ctx.FormData.prototype.entries = function(){ return this._e; };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(G,'config.js'),'utf8'), ctx, {filename:'config.js'});
vm.runInContext(fs.readFileSync(path.join(G,'vatlieu.js'),'utf8'), ctx, {filename:'vatlieu.js'});
try { vm.runInContext(fs.readFileSync(path.join(G,'app.js'),'utf8')
  + ';try{ globalThis.Inv=Inv; globalThis.App=App; globalThis.datDb=v=>{db=v;}; }catch(e){}',
  ctx, {filename:'app.js'}); } catch(e){ console.log('(app.js dung giua duong): '+e.message.split('\n')[0]); }
const Inv = ctx.Inv;
if (!Inv || !Inv.anhLuu) { console.log('THAT BAI: khong lay duoc Inv'); process.exit(1); }
vm.runInContext('App.modal=function(t,h){ globalThis.__HTML=h; }; App.toast=function(m){ globalThis.__TOAST=m; };'
  + 'App.render=function(){}; App.closeModal=function(){}; App.print=function(){};'
  + 'save=function(){}; Att.myStaff=function(){ return db.staff[0]; };'
  + 'Treat.printReceipt=function(){};', ctx);

const bai = [];
const kiem = (ten, ok, them) => { bai.push(!!ok);
  console.log((ok?'DAT  ':'HONG ')+ten+(them?'   — '+them:'')); };

const db = () => vm.runInContext('db', ctx);
const dungDb = inv => ctx.datDb({ clinic:{}, seq:{}, services:[], customers:[], invLog:[],
  staff:[{id:'s1', name:'Le Tan Thu', role:'Lễ tân'}], inventory:inv });
const dan = bang => Inv.anhDoc({preventDefault(){}, target:{__d:{bang}}});
const ton = n => { const g = Inv.nhomCua(n); return g ? g.tong : null; };
const tong = () => db().invLog.reduce((s, l) => s + l.qty * l.gia, 0);

const P1 = `Số phiếu: BH03404
Ngày: 22/12/2026
Nhà cung cấp: Đức Phát
Tổng tiền: 9.840.000
| Tên hàng | ĐVT | SL | Giá sau thuế | HSD |
|---|---|---|---|---|
| Găng tay không bột IM I-med size S - Thái Lan | Hộp | 80 | 82.000 | |
| Găng tay không bột IM I-med size M - Thái Lan | Hộp | 40 | 82.000 | |`;
const P2 = `Số phiếu: BH03371
Ngày: 21/12/2026
Nhà cung cấp: Đức Phát
Tổng tiền: 7.601.000
Tên hàng | ĐVT | SL | Giá sau thuế | HSD
Cao su lỏng FANTA | Cặp | 10 | 185.000 |
Cao su đặc FANTA (400gr x 2hop) | Hộp | 5 | 630.000 |
Kim gai Tài - VN (#15, trắng) | Vĩ | 5 | 17.000 |
Kim gai Tài - VN (#20, vàng) | Vĩ | 5 | 17.000 |
Ống hút nước bọt VN (trong) | Gói | 20 | 65.000 |
Lèn ngang Mani 21mm #25 (6 mũi/vĩ) Spreaders | Vĩ | 1 | 115.000 |
Etchant Gel Prime 5g | Tuýp | 2 | 63.000 |
Găng tay y tế không bột Vglove 5.8 size M | Hộp | 10 | 89.000 |`;
const P3 = `Số phiếu: 00025254
Ngày: 24/12/2026
Nhà cung cấp: Medent
Tổng tiền: 3.775.000
Tên hàng;ĐVT;SL;Giá sau thuế;HSD
Tetric N-Flow 2 Refill 1x2g A2;Gói;3;495.000;
Tetric N-Flow 2 Refill 1x2g A3;Gói;2;495.000;
Tetric N-Flow 2 Refill 1x2g A3;Gói;1;0;
Tetric N-Flow 2 Refill 1x2g A3.5;Gói;3;0;
Tetric N-Ceram 2 Refill 1x3,5g A3.5;Gói;2;650.000;
Tetric N-Ceram 2 Refill 1x3,5g A3.5;Gói;1;0;`;

/* so */
kiem('Doc so', Inv.soPhieu('82.000') === 82000 && Inv.soPhieu('61.904,76') === 61904.76 && Inv.soPhieu('1,250,000') === 1250000
  && Inv.soPhieu('2,5') === 2.5 && Inv.soPhieu('0.5') === 0.5 && Inv.soPhieu('17.000đ') === 17000 && Inv.soPhieu('') === 0);
kiem('Doc ngay', Inv.ngayPhieu('5/1/2027') === '2027-01-05' && Inv.ngayPhieu('2027-01-05') === '2027-01-05' && Inv.ngayPhieu('31/02/2027') === '');

/* phieu 1 + 3, kho trong nhu Go Quao */
dungDb([]); ctx.__DONGY = false;
dan(P1);
kiem('Phieu 1: moi dong khop chac', Inv._anh.rows.every(r => r.muc === 'chac' && r.chon));
kiem('Phieu 1: khong bao lech tien', !/không khớp/.test(ctx.__HTML));
Inv.anhLuu();
kiem('Phieu 1: ton', ton('Găng tay không bột IM I-Med size S - Thái Lan') === 80 && ton('Găng tay không bột IM I-Med size M - Thái Lan') === 40);
kiem('Phieu 1: tong tien', tong() === 9840000, tong());
kiem('Nhat ky dung ngay + so phieu', db().invLog.every(l => l.date === '2026-12-22' && l.soPhieu === 'BH03404' && l.ncc === 'Đức Phát'));
dan(P1); Inv.anhLuu();
kiem('Nhap lai cung phieu thi hoi, tu choi la khong cong', ctx.__HOI === 1 && ton('Găng tay không bột IM I-Med size S - Thái Lan') === 80);
dungDb([]); dan(P3); Inv.anhLuu();
kiem('Phieu 3: ton', ton('Composite lỏng A2 — Tetric') === 3 && ton('Composite lỏng A3 — Tetric') === 3
  && ton('Composite lỏng A3.5 — Tetric') === 3 && ton('Composite đặc A3.5 — Tetric') === 3);
kiem('Phieu 3: tong tien', tong() === 3775000, tong());
kiem('Hang tang khong de gia nhap', db().inventory.find(l => l.name === 'Composite lỏng A3 — Tetric').buy === 495000);

/* phieu 2, kho co san nhu Thoi Dai */
dungDb([['Cao su đặc','hộp',0],['Cao su lỏng','tuýp',1],['Etching','tuýp',1],['Găng tay sạch size M','hộp',1],
  ['Ống hút xanh','bọc',1],['Trâm gai trắng — Việt Nam','cái',42]].map((x, i) => ({id:'i'+i, name:x[0], unit:x[1], stock:x[2], min:3})));
dan(P2); Inv.anhLuu();
kiem('Phieu 2: cong vao ten san co', ton('Etching') === 3 && ton('Ống hút xanh') === 21 && ton('Găng tay sạch size M') === 11);
kiem('Phieu 2: khac don vi thi khong tron', ton('Cao su đặc') === 0 && ton('Cao su lỏng') === 1 && ton('Trâm gai trắng — Việt Nam') === 42
  && ton('Cao su lỏng — Fanta (cặp)') === 10 && ton('Cao su đặc — Fanta 400g') === 5);
kiem('Phieu 2: tong tien', tong() === 7601000, tong());

/* hoc ten + he so */
dungDb([{id:'k', name:'Kim tê', unit:'cây', stock:10, min:0}]);
const Q = 'Tên hàng | ĐVT | SL | Giá\nSeptoject 30G | Hộp | 2 | 100.000';
dan(Q); kiem('Ten la: tao ten moi', Inv._anh.rows[0].muc === 'moi');
Inv.anhSua(0, 'name', 'Kim tê');
kiem('Khac don vi: bo chon cho toi khi sua so luong', Inv._anh.rows[0].lech && !Inv._anh.rows[0].chon);
Inv.anhSua(0, 'qty', '200'); Inv.anhLuu();
kiem('Quy doi hop ra cay', ton('Kim tê') === 210 && db().inventory[0].buy === 1000);
dan(Q.replace('| 2 |', '| 3 |'));
kiem('Lan sau tu nho ten va he so', Inv._anh.rows[0].name === 'Kim tê' && Inv._anh.rows[0].qty === 300 && Inv._anh.rows[0].chon);

/* tien lech, ma mau */
dan(P1.replace('| 40 |', '| 4 |')); kiem('Doc sai so luong thi bao lech tien', /không khớp/.test(ctx.__HTML));
dungDb([]); dan('Tên hàng | ĐVT | SL | Giá\nComposite đặc A1 Tetric loại lạ xyz | tuýp | 1 | 5');
kiem('Khong doan sang mau khac', !/A[2-9]/.test(Inv._anh.rows[0].name), Inv._anh.rows[0].name);
kiem('Danh muc khong trung ten', vm.runInContext('new Set(VAT_LIEU.map(v=>Combo.norm(v.n))).size === VAT_LIEU.length', ctx));
Inv.nhatKy(); 
const hong = bai.filter(x => !x).length;
console.log(hong ? `\n${hong} bai HONG` : `\nTat ca ${bai.length} bai DAT`); process.exit(hong ? 1 : 0);
