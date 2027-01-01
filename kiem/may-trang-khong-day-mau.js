/* Máy trắng (hoặc đăng xuất rồi đăng nhập lại) tự sinh bảng giá dịch vụ + giá lab MẪU.
   Phòng khám đã có bảng thật trên đám mây thì mẫu KHÔNG được lên theo (v324).
   Trước đó app.js gọi snapshot() ngay lúc mở, id mẫu lọt vào db.syncIds nên bị coi là
   "đã từng đồng bộ": mỗi máy mới đẩy thêm 29 dịch vụ + 28 giá lab trùng. */
const fs = require('fs'), vm = require('vm');
let hong = 0;
const ok = (c, ten) => { console.log((c ? 'DAT  ' : 'HONG ') + ten); if (!c) hong++; };
const nghi = ms => new Promise(r => setTimeout(r, ms));

function may(mayChu, o){
  o = o || {};
  const nk = [], hook = {};
  const ctx = {console: {log(){}, error(){}, warn(){}}, setTimeout, clearTimeout, setInterval, clearInterval, Date, JSON, Math,
    URLSearchParams, Promise, Error, encodeURIComponent, decodeURIComponent, String, Object, Array, Set, Map, Number,
    navigator: {onLine: true},
    document: {addEventListener(){}, querySelector: () => null, querySelectorAll: () => [], getElementById: () => null, activeElement: null},
    save(){ nk.push('save'); }, Combo: {norm: s => String(s || '')}, Cust: {tienTo: () => ''}};
  ctx.App = {choMoKhoa: false, toast: t => nk.push('toast:' + t), render: () => nk.push('ve')};
  ctx.Cloud = {configured: () => true, loggedIn: () => true, who: () => 'a', pullSettings: async () => ({}), pushSetting: async () => {},
    auth: async () => []};
  ctx.window = ctx.globalThis = ctx.self = ctx;
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(__dirname + '/../sync.js', 'utf8') + ';globalThis.Sync=Sync;globalThis.SYNC_TABLES=SYNC_TABLES;', ctx);
  const S = ctx.Sync;
  ctx.db = {clinic: {}, tombs: [], syncIds: {}};
  ctx.SYNC_TABLES.forEach(t => { ctx.db[t] = []; });
  /* Thay phần đi mạng, giữ nguyên phần trộn / đóng dấu / chụp mốc */
  const tenKho = kho => Object.values(mayChu).filter(r => S.kho(r.tbl) === kho);
  S.docKho = async kho => { nk.push('keo'); await nghi(5); const ra = tenKho(kho).map(r => JSON.parse(JSON.stringify(r)));
    if (hook.keo) { const f = hook.keo; hook.keo = null; f(); } return ra; };
  S.guiLo = async (kho, rows) => { if (!rows.length) return; nk.push('day'); await nghi(5);
    if (o.dayLoi) throw new Error('mat mang');
    rows.forEach(r => { mayChu[r.id] = JSON.parse(JSON.stringify(r)); });
    if (hook.day) { const f = hook.day; hook.day = null; f(); } };
  S.demTren = async t => { nk.push('doichieu'); await nghi(5); if (S._boDoiChieu) throw new Error('bo');
    if (hook.dc) { const f = hook.dc; hook.dc = null; f(); }
    return new Set(Object.values(mayChu).filter(r => r.tbl === t && !r.deleted).map(r => r.id.slice(t.length + 1))); };
  S.syncMeta = async () => {}; S.donKhoChung = async () => {}; S.fixDupReceipts = () => [];
  S.hen = () => { nk.push('hen'); };
  return {ctx, S, nk, hook, o};
}
const dong = (t, d, up, xoa) => ({id: t + ':' + d.id, tbl: t, data: d, deleted: !!xoa, updated_at: new Date(up).toISOString()});
const CU = Date.now() - 3600e3;
const may0 = () => { const m = {};
  ['t1', 't2'].forEach(i => { m['services:' + i] = dong('services', {id: i, name: 'That ' + i, price: 5, _up: CU}, CU); });
  m['giaLab:g1'] = dong('giaLab', {id: 'g1', g: 'Su', n: 'That', p: 9, _up: CU}, CU);
  m['customers:a'] = dong('customers', {id: 'a', name: 'a', _up: CU}, CU);
  return m; };
/* Đúng thứ tự app.js lúc mở: seed + migrate → snapshot → moBaiDau → run */
const mo = m => { m.ctx.db.services.push({id: 'mau1', name: 'That t1', price: 5}, {id: 'mau2', name: 'Mau la', price: 7});
  m.ctx.db.giaLab.push({id: 'mauL', g: 'Su', n: 'Mau', p: 1}); m.S.snapshot(); m.S.moBaiDau(); };
const ids = (mc, t) => Object.values(mc).filter(r => r.tbl === t && !r.deleted).map(r => r.data.id).sort().join();
const tren = (m, t) => m.ctx.db[t].map(r => r.id).sort().join();
const chay = async m => { const r = await m.S.run(true); if (m.S._nen) await m.S._nen; return r; };

(async () => {
  { const mc = may0(), m = may(mc); mo(m); await chay(m);
    ok(ids(mc, 'services') === 't1,t2' && ids(mc, 'giaLab') === 'g1', 'máy trắng: không đẩy mẫu lên đám mây');
    ok(tren(m, 'services') === 't1,t2' && tren(m, 'giaLab') === 'g1', '… máy chỉ còn bảng thật');
    ok(!Object.values(mc).some(r => r.deleted) && !m.ctx.db.tombs.length, '… không sinh dấu xóa rác');
    await chay(m); await chay(m);
    ok(Object.keys(mc).length === 4 && !m.ctx.db.tombs.length, '… các lượt sau vẫn sạch'); }

  { const mc = may0(), m = may(mc); mo(m);
    m.ctx.db.services.push({id: 'tay', name: 'Them tay'}); await chay(m);
    ok(ids(mc, 'services') === 't1,t2,tay', 'dịch vụ tự thêm trước lần đồng bộ đầu vẫn lên'); }

  { const mc = may0(), m = may(mc); mo(m); m.o.dayLoi = true; m.ctx.db.services.push({id: 'tay', name: 'Them tay'});
    await chay(m); m.o.dayLoi = false; m.S.snapshot(); m.S.moBaiDau(); await chay(m);
    ok(ids(mc, 'services') === 't1,t2,tay' && !Object.values(mc).some(r => r.deleted), 'lượt đầu đẩy lỗi, mở lại app: vẫn không đẩy mẫu'); }

  { const mc = {}, m = may(mc); mo(m); await chay(m);
    ok(ids(mc, 'services') === 'mau1,mau2' && ids(mc, 'giaLab') === 'mauL', 'phòng khám mới (đám mây trống): bảng mẫu vẫn lên'); }

  { const mc = may0(), m = may(mc); mo(m); await chay(m);
    m.ctx.db.services.find(x => x.id === 't1').price = 77; m.ctx.db.services.push({id: 'sau', name: 'Sau'});
    m.ctx.db.services = m.ctx.db.services.filter(x => x.id !== 't2'); m.ctx.db.syncMoc = {}; await chay(m);
    ok(mc['services:t1'].data.price === 77 && !!mc['services:sau'] && mc['services:t2'].deleted, 'Tải lại toàn bộ: sửa, thêm, xóa chưa đồng bộ không mất'); }

  { const mc = may0(), m = may(mc); mo(m); m.ctx.db.syncIds.services = ['mau1', 'mau2']; await chay(m);
    ok(ids(mc, 'services') === 't1,t2' && !Object.values(mc).some(r => r.deleted), 'bản chụp kiểu mảng đời cũ: cũng sạch'); }

  process.exit(hong ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
