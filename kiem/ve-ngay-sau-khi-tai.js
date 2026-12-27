/* Đăng nhập xong phải HIỆN dữ liệu ngay khi tải về, không đợi đẩy + đối chiếu (v302).
   Kiểm luôn các chỗ dễ mất dữ liệu khi người dùng sửa giữa lúc đồng bộ chạy. */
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
const kho = () => { const m = {}, cu = Date.now() - 3600e3;
  ['a', 'b', 'c'].forEach(i => { m['customers:' + i] = dong('customers', {id: i, name: i}, cu); }); return m; };
const kh = (m, i) => m.ctx.db.customers.find(x => x.id === i);

(async () => {
  { const mc = kho(), m = may(mc); m.ctx.db.customers.push({id: 'moi', name: 'moi'});
    const r = await m.S.run(true);
    const v = m.nk.indexOf('ve');
    ok(v >= 0 && v < m.nk.indexOf('day'), 'vẽ trước khi đẩy');
    ok(r && r.added === 3 && m.S.busy && !!m.S._nen, 'run trả về khi đối chiếu còn chạy ngầm, busy vẫn giữ');
    ok(await m.S.run(true) === null, 'lượt khác không chen vào lúc đối chiếu');
    await m.S._nen;
    ok(!m.S.busy && m.nk.includes('doichieu') && !m.ctx.db.lechDongBo, 'đối chiếu ngầm xong, nhả busy, không báo lệch');
    ok(!!mc['customers:moi'] && !m.nk.includes('hen'), 'dòng mới lên máy chủ, không tự hẹn thừa'); }

  { const mc = kho(), m = may(mc); await m.S.run(true); await m.S._nen;
    m.hook.keo = () => { kh(m, 'a').name = 'SUA'; m.ctx.db.customers = m.ctx.db.customers.filter(x => x.id !== 'b'); };
    await m.S.run(true); await m.S._nen;
    ok(mc['customers:a'].data.name === 'SUA' && mc['customers:b'].deleted && !kh(m, 'b'), 'sửa/xóa trong lúc kéo: không mất, đẩy ngay lượt đó');
    ok(!m.ctx.db.tombs.length && !m.nk.includes('hen'), 'dấu xóa đã gửi không sinh lại');
    kh(m, 'c').name = 'X1';
    m.hook.day = () => { kh(m, 'a').name = 'SUA2'; m.ctx.db.customers = m.ctx.db.customers.filter(x => x.id !== 'c'); };
    await m.S.run(true); await m.S._nen;
    ok(m.nk.includes('hen') && m.ctx.db.tombs.length === 1, 'sửa/xóa trong lúc đẩy: có hẹn lượt sau');
    m.nk.length = 0; await m.S.run(true); await m.S._nen;
    ok(mc['customers:a'].data.name === 'SUA2' && mc['customers:c'].deleted, 'lượt sau đẩy đủ');
    ok(!m.nk.includes('hen'), 'không hẹn vô hạn'); }

  { const mc = kho(), m = may(mc);
    let n = 0; m.hook.dc = () => { n++; m.ctx.db.customers.push({id: 'dc', name: 'dc'}); m.ctx.db.customers = m.ctx.db.customers.filter(x => x.id !== 'a'); };
    await m.S.run(true); await m.S._nen;
    ok(n === 1 && !m.ctx.db.lechDongBo && !m.nk.some(x => /lệch/.test(x)), 'thêm/xóa trong lúc đối chiếu: không báo lệch giả');
    ok(m.nk.includes('hen'), '… và có hẹn đẩy');
    await m.S.run(true); await m.S._nen;
    ok(!!mc['customers:dc'] && mc['customers:a'].deleted, '… lượt sau lên máy chủ'); }

  { const mc = kho(), m = may(mc); await m.S.run(true); await m.S._nen;
    mc['customers:b'] = dong('customers', {id: 'b'}, Date.now(), true); m.nk.length = 0;
    const t0 = mc['customers:b'].updated_at; await m.S.run(true); await m.S._nen;
    ok(!kh(m, 'b') && !m.ctx.db.tombs.length && mc['customers:b'].updated_at === t0 && !m.nk.includes('hen'), 'máy khác xóa: không sinh dấu xóa giả');
    m.S._doiChieuLuc = 0; delete mc['customers:zz']; const q = m.S.pull;
    mc['customers:sot'] = dong('customers', {id: 'sot'}, Date.now() - 3600e3); let lan = 0;
    m.S.pull = async function(d){ if (!lan++) { const g = mc['customers:sot']; delete mc['customers:sot']; const r = await q.call(this, d); mc['customers:sot'] = g; return r; } return q.call(this, d); };
    m.nk.length = 0; await m.S.run(true); await m.S._nen;
    ok(!!kh(m, 'sot') && m.nk.includes('ve') && !m.ctx.db.lechDongBo, 'thiếu dòng: tự kéo bù rồi vẽ lại'); }

  for (const luc of ['keo', 'day', 'dc']) {
    const mc = kho(), m = may(mc); await m.S.run(true); await m.S._nen; m.S._doiChieuLuc = 0;
    kh(m, 'a').name = 'Z';
    const rong = {clinic: {}, tombs: [], syncIds: {}}; m.ctx.SYNC_TABLES.forEach(t => { rong[t] = []; });
    m.hook[luc] = () => { m.ctx.db = rong; };
    const r = await m.S.run(true); if (m.S._nen) await m.S._nen;
    ok((luc === 'dc' || r === null) && !rong.tombs.length && !m.S.tombs.length && !m.S.busy && !Object.values(mc).some(x => x.deleted),
      'db bị thay lúc ' + luc + ': không sinh dấu xóa'); }

  { const mc = kho(), m = may(mc, {dayLoi: true}); m.ctx.db.customers.push({id: 'moi'});
    const r = await m.S.run(true);
    ok(r === null && m.nk.includes('ve') && !m.S.busy && !m.nk.includes('hen'), 'đẩy lỗi: vẫn hiện dữ liệu, trả null, không thử lại dồn dập');
    m.o.dayLoi = false; await m.S.run(true); await m.S._nen;
    ok(!!mc['customers:moi'] && !!kh(m, 'moi'), '… lượt sau đẩy bù'); }

  { const mc = kho(), m = may(mc); m.S.dangGo = () => true; await m.S.run(true); await m.S._nen;
    ok(!m.nk.includes('ve') && kh(m, 'a'), 'đang gõ: không vẽ đè');
    m.S.dangGo = () => false; await m.S.run(true); await m.S._nen;
    ok(m.nk.includes('ve'), '… hết gõ thì lượt sau vẽ'); }

  { const mc = kho(), m = may(mc); await m.S.run(true); kh(m, 'a').name = 'CUOI';
    await m.S.choRanh(); ok(!m.S.busy && !m.S._nen, 'đăng xuất ngay sau đăng nhập: đối chiếu ngầm dừng hẳn');
    m.nk.length = 0; const r = await m.S.run(true, true);
    ok(r && !m.S._nen && !m.S.busy && mc['customers:a'].data.name === 'CUOI', '… thay đổi cuối đã lên, không còn việc chạy ngầm'); }

  console.log(hong ? hong + ' HONG' : 'TAT CA DAT'); process.exit(hong ? 1 : 0);
})().catch(e => { console.log('HONG ' + e.stack); process.exit(1); });
