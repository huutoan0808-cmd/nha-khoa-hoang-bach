/* Kho treo lúc mở app: phải dừng, không được chạy tiếp bằng dữ liệu rỗng. */
const fs = require('fs'), path = require('path'), vm = require('vm');
const doc = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8').replace(/\r\n/g, '\n');
const app = doc('app.js');
const khuc = app.slice(app.indexOf('async function load() {'), app.indexOf('\nfunction save() {'));
const dauSave = app.slice(app.indexOf('\nfunction save() {'), app.indexOf('/* Bảng phân bổ tiền đã thu tính sẵn'));

let hong = 0;
const doi = (ten, dung) => { console.log((dung ? 'ĐẠT  ' : 'HỎNG ') + ten); if (!dung) hong++; };

async function chay(docKho, ls) {
  const ghi = [];
  const c = { console, setTimeout, clearTimeout, ghi, DB_KEY: 'k', indexedDB: {},
    localStorage: { getItem: () => ls || null, setItem: (k, v) => ghi.push(v), removeItem(){} } };
  c.window = c;
  vm.createContext(c);
  vm.runInContext(doc('kho.js').replace(/^const Kho\b/m, 'var Kho') + `
    var db, App = {}; function seed(){ return {customers: [], rong: 1}; } function migrate(){}
    ${khuc}
    ${dauSave} ghi.push(JSON.stringify(db)); }`, c);
  c.Kho.co = () => true;
  c.Kho.CHO_TOI_DA = 150;
  c.Kho.docIDB = docKho;
  c.Kho.ghiIDB = v => { ghi.push(v); return Promise.resolve(); };
  await vm.runInContext('load()', c);
  return { c, ghi };
}
const cham = (ms, v) => () => new Promise(ok => setTimeout(() => ok(v), ms));
const that = '{"customers":[{"id":1}]}';

(async () => {
  let r = await chay(() => new Promise(() => {}));
  doi('kho treo: dừng, db để trống', r.c.Kho.quaGio === true && r.c.db === null);
  vm.runInContext('save()', r.c);
  doi('kho treo: gọi save() cũng không ghi gì', r.ghi.length === 0 && !r.c.Kho.dungLS);

  r = await chay(cham(300, that));
  await new Promise(ok => setTimeout(ok, 250));
  doi('trả lời sau khi hết giờ: vẫn dừng, không ghi', r.c.db === null && r.ghi.length === 0);

  r = await chay(cham(50, that));
  await new Promise(ok => setTimeout(ok, 200));
  doi('chậm mà chưa quá giờ: mở đủ hồ sơ', !r.c.Kho.quaGio && r.c.db.customers.length === 1);

  r = await chay(cham(0, ''));
  doi('máy mới, kho trống: vẫn chạy như trước', !r.c.Kho.quaGio && r.c.db.rong === 1);

  r = await chay(() => Promise.reject(new Error('hỏng')), that);
  doi('kho báo lỗi thật: lùi về localStorage', r.c.Kho.dungLS && r.c.db.customers.length === 1);

  const mo = app.slice(app.indexOf("document.addEventListener('DOMContentLoaded'"));
  const dung = mo.indexOf('if (Kho.quaGio) { veThuLai(); return; }');
  doi('dừng trước khi vẽ và đồng bộ', dung > 0 && dung < mo.indexOf('Sync.') && dung < mo.indexOf('App.render()'));
  process.exit(hong ? 1 : 0);
})();
