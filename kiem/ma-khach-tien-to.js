/* Mã khách Thời Đại đổi tiền tố KH- sang RG- (v303); Gò Quao giữ GQ-.
   Chạy với dữ liệu thật để ngoài repo: node kiem/ma-khach-tien-to.js <tep.json> (mảng khách) */
const fs = require('fs'), vm = require('vm'), path = require('path');
const G = path.join(__dirname, '..');
let hong = 0;
const ok = (c, ten) => { console.log((c ? 'DAT  ' : 'HONG ') + ten); if (!c) hong++; };
const nghi = ms => new Promise(r => setTimeout(r, ms));
const kk = {addEventListener(){}, querySelectorAll: () => [], querySelector: () => null, getElementById: () => null};

function app(cfg){
  const pt = () => ({style: {}, classList: {add(){}, remove(){}}});
  const c = {console: {log(){}, error(){}, warn(){}}, setTimeout: () => 0, clearTimeout(){}, setInterval: () => 0, clearInterval(){},
    document: Object.assign({createElement: pt, body: {}, documentElement: {style: {setProperty(){}}}}, kk),
    navigator: {userAgent: 'node', onLine: true}, localStorage: {getItem: () => null, setItem(){}, removeItem(){}},
    location: {href: 'http://x/', search: '', hash: ''}, requestAnimationFrame: () => 0, fetch: () => Promise.reject(new Error('x')),
    crypto: {getRandomValues: a => a}, Cloud: {configured: () => true, loggedIn: () => true, who: () => ''},
    Sync: {status: () => ({}), snapshot(){}}, __vet: [], alert(){}, confirm: () => true};
  c.Vet = {ghi: (a, n) => c.__vet.push(n)};
  c.window = c.globalThis = c.self = c; vm.createContext(c);
  ['config.js', 'vatlieu.js', 'app.js'].forEach(f => {
    let s = fs.readFileSync(path.join(G, f === 'config.js' ? cfg : f), 'utf8');
    if (f === 'app.js') s += ';globalThis.Cust=Cust;globalThis.App=App;globalThis.khachTuNhan=khachTuNhan;globalThis.custLabel=custLabel;globalThis.migrate=migrate;globalThis.datDb=v=>{db=v;};';
    try { vm.runInContext(s, c, {filename: f}); } catch (e) { if (!c.Cust) throw e; }
  });
  vm.runInContext('save=function(){};', c);
  return c;
}
const RG = app('config.js'), GQ = app('config.go-quao.js');
const nap = (c, ds, cl) => { const d = {clinic: Object.assign({maKH: c === RG ? 'RG' : 'GQ'}, cl), seq: {cust: 1}, customers: ds};
  c.__vet.length = 0; c.datDb(d); return d; };
const ma = d => d.customers.map(x => x.code).join(' ');

{ const d = nap(RG, [{id: 'a', code: 'KH-0012', _up: 5}, {id: 'b', code: 'KH-551', gtTen: 'An (KH-0012)'}, {id: 'c', code: 'RG-0700', _up: 9}, {id: 'e', code: ''}, {id: 'f', code: 'BN-3'}]);
  const n = RG.Cust.doiMaKhachRG();
  ok(n === 2 && ma(d) === 'RG-0012 RG-551 RG-0700  BN-3', 'đổi đúng, giữ nguyên phần số, không đụng mã khác');
  ok(d.customers[1].gtTen === 'An (RG-0012)', 'người giới thiệu đổi theo');
  ok(d.customers[0]._up > 5 && d.customers[2]._up === 9 && RG.__vet.length === 1, 'chỉ hồ sơ bị đổi mới mang giờ mới, ghi một dòng nhật ký');
  ok(RG.Cust.doiMaKhachRG() === 0 && RG.__vet.length === 1, 'chạy lại không đổi nữa');
  ok(RG.Cust.ghepMa('') === 'RG-' && !RG.Cust.maTiepTheo, 'ô mã khách mới chỉ có sẵn RG-, không cấp số');
  RG.App.state = Object.assign(RG.App.state || {}, {custO: {ma: 1, ten: 1, sdt: 1}});
  const tim = q => { RG.App.state.custQ = q; return RG.Cust.locDS().map(x => x.id).join(); };
  ok(tim('KH-0012') === 'a' && tim('kh0012') === 'a' && tim('RG-0012') === 'a', 'gõ mã KH- cũ vẫn ra khách'); }
{ const d = nap(RG, [{id: 'a', code: 'KH-0012'}, {id: 'b', code: 'RG-0012'}, {id: 'c', code: 'KH-0001', gtTen: 'X (KH-0012)'}]);
  RG.Cust.doiMaKhachRG();
  ok(ma(d) === 'KH-0012 RG-0012 RG-0001' && d.customers[2].gtTen === 'X (KH-0012)', 'trùng số thì để nguyên, không gộp hai khách'); }
{ const d = nap(RG, [{id: 'a', code: 'KH-0012'}], {maChiSo: true});
  ok(RG.Cust.doiMaKhachRG() === 0 && ma(d) === 'KH-0012', 'đang dùng mã chỉ có số: không đụng'); }
{ const d = nap(GQ, [{id: 'a', code: 'GQ-0012'}, {id: 'b', code: 'KH-0003'}]);
  ok(GQ.Cust.doiMaKhachRG() === 0 && ma(d) === 'GQ-0012 KH-0003' && GQ.Cust.ghepMa('') === 'GQ-' && GQ.Cust.maCu('kh-01') === 'kh-01', 'Gò Quao không đổi, khách mới ra GQ-'); }

/* ---- Lễ tân tự gõ mã, trùng thì cảnh báo (v304) ---- */
{ const d = nap(RG, [{id: 'a', name: 'AN', code: 'RG-0652', phone: '0901'}, {id: 'b', name: 'BE', code: 'RG-12', phone: '0902'}]);
  const tr = (v, bo) => RG.Cust.timTrungMa(v, bo).map(x => x.id).join();
  ok(['652', '0652', 'RG-652', 'rg-0652', 'RG 0652', 'KH-0652'].every(v => tr(v) === 'a'), 'mọi cách gõ số 652 đều nhận ra trùng');
  ok(tr('RG-0652', 'a') === '' && tr('RG-') === '' && tr('') === '' && tr('RG-6520') === '', 'không báo trùng với chính mình, ô trống, số khác');
  const g = nap(GQ, [{id: 'a', code: 'GQ-0652'}]);
  ok(GQ.Cust.timTrungMa('652').length === 1 && GQ.Cust.timTrungMa('RG-652').length === 0, 'Gò Quao dò theo GQ-');
  /* save() thật */
  const bao = [], hoi = []; let tra = false;
  RG.App.toast = m => bao.push(m); RG.App.closeModal = RG.App.render = RG.App.chonKhach = () => {};
  RG.confirm = m => { hoi.push(m); return tra; };
  RG.FormData = function(t){ this.entries = () => Object.entries(t.d); };
  const luu = (o, id) => { bao.length = hoi.length = 0; try { RG.Cust.save({preventDefault(){}, target: {d: Object.assign({}, o)}}, id || ''); } catch (e) { console.log('     ' + e.stack.split('\n').slice(0, 2).join(' ')); hong++; } };
  const co = () => d.customers.length;
  luu({name: 'moi', phone: '0911', code: 'RG-'});
  ok(co() === 2 && /Chưa nhập mã/.test(bao.join()), 'để trống mã: nhắc nhập, không lưu, không tự cấp số');
  luu({name: 'moi', phone: '0911', code: 'rg-652'});
  ok(co() === 2 && hoi.length === 1 && /AN/.test(hoi[0]), 'trùng mã, bấm Hủy: không lưu, có nêu tên khách đang dùng');
  tra = true; luu({name: 'moi', phone: '0911', code: 'rg-0652'});
  ok(co() === 3 && d.customers[0].code === 'RG-0652' && d.customers[0].name === 'MOI', 'trùng mã, bấm Đồng ý: vẫn lưu, đúng mã đã gõ');
  tra = false; luu({name: 'an 2', phone: '0901', code: 'RG-0652'}, 'a');
  ok(!hoi.length && d.customers.find(x => x.id === 'a').name === 'AN 2', 'sửa hồ sơ không đụng mã: không hỏi');
  luu({name: 'be', phone: '0902', code: 'RG-652'}, 'b');
  ok(hoi.length === 1 && d.customers.find(x => x.id === 'b').code === 'RG-12', 'sửa sang mã trùng: hỏi, Hủy thì giữ mã cũ');
  luu({name: 'cu', phone: '0933', code: 'RG-900'});
  ok(!hoi.length && co() === 4 && d.customers[0].code === 'RG-900', 'mã chưa ai dùng: lưu luôn');
  ok(['a', d.customers[1].id].every(i => { const x = d.customers.find(y => y.id === i); return RG.khachTuNhan(RG.custLabel(x)) === x; }), 'hai khách trùng mã: ô chọn khách ra đúng từng người');
  d.customers.push({id: 'k', name: 'KM', code: '', phone: '0944'});
  ok(RG.khachTuNhan(RG.custLabel(d.customers[4])).id === 'k' && !RG.khachTuNhan('') && !RG.khachTuNhan('ABC · '), 'khách chưa có mã vẫn chọn được, ô trống không khớp nhầm'); }

/* ---- Nhiều máy, dùng sync.js thật ---- */
let troi = 0;                                       /* cho đồng hồ mọi máy trôi cùng nhau */
const dongHo = c => { c.__troi = () => troi; vm.runInContext('Date.now = (g => () => g() + __troi())(Date.now.bind(Date));', c); };
dongHo(RG);
function may(mc, v302){
  const c = Object.assign({console: {log(){}, error(){}, warn(){}}, setTimeout, clearTimeout, setInterval, clearInterval, URLSearchParams,
    navigator: {onLine: true}, document: Object.assign({activeElement: null}, kk), save(){}, Combo: {norm: s => String(s || '')}});
  c.Cust = {tienTo: () => ''};
  if (!v302) c.Cust.doiMaKhachRG = () => { RG.datDb(c.db); return RG.Cust.doiMaKhachRG(); };
  c.App = {toast(){}, render(){}}; c.Cloud = {configured: () => true, loggedIn: () => true, who: () => 'a', pullSettings: async () => ({}), pushSetting: async () => {}, auth: async () => []};
  c.window = c.globalThis = c.self = c; vm.createContext(c); dongHo(c);
  vm.runInContext(fs.readFileSync(path.join(G, 'sync.js'), 'utf8') + ';globalThis.Sync=Sync;globalThis.SYNC_TABLES=SYNC_TABLES;', c);
  c.db = {clinic: {maKH: 'RG'}, tombs: [], syncIds: {}}; c.SYNC_TABLES.forEach(t => { c.db[t] = []; });
  const S = c.Sync; c.dem = 0;
  S.docKho = async k => { await nghi(1); return Object.values(mc).filter(r => S.kho(r.tbl) === k).map(r => JSON.parse(JSON.stringify(r))); };
  S.guiLo = async (k, rows) => { rows.forEach(r => { c.dem++; mc[r.id] = JSON.parse(JSON.stringify(r)); }); };
  S.demTren = async t => new Set(Object.values(mc).filter(r => r.tbl === t && !r.deleted).map(r => r.id.slice(t.length + 1)));
  S.syncMeta = async () => {}; S.donKhoChung = async () => {}; S.fixDupReceipts = () => []; S.hen = () => {};
  c.chay = async () => { c.dem = 0; const r = await S.run(true); if (S._nen) await S._nen; return r; };
  c.kh = i => c.db.customers.find(x => x.id === i);
  return c;
}
(async () => {
  const cu = Date.now() - 3600e3, mc = {};
  const len = (d, up) => { mc['customers:' + d.id] = {id: 'customers:' + d.id, tbl: 'customers', data: d, deleted: false, updated_at: new Date(up).toISOString()}; };
  for (let i = 1; i <= 30; i++) len({id: 'k' + i, name: 'n' + i, code: 'KH-' + String(i).padStart(4, '0')}, cu);
  const M = Object.values, A = may(mc, true), B = may(mc), C = may(mc);
  await A.chay();                                   /* A: máy còn chạy bản cũ */
  len({id: 'k2', name: 'moi hon', code: 'KH-0002'}, cu + 1000); /* máy khác vừa sửa, A chưa biết */
  await B.chay();
  ok(M(mc).length === 30 && M(mc).every(r => /^RG-\d{4}$/.test(r.data.code) && !r.deleted), 'máy đầu đổi và đẩy đủ lên máy chủ');
  ok(mc['customers:k2'].data.name === 'moi hon', 'giữ sửa đổi mới nhất trên máy chủ');
  const luc = mc['customers:k1'].updated_at;
  /* push() vốn gửi lại một lượt nữa những gì vừa sửa (chồng 5 giây), và máy mới thì lượt
     đầu gửi hết. Đối chứng bằng máy v302 sửa một hồ sơ ở kho riêng, rồi đòi máy v303 không hơn. */
  const mr = {}; mr['customers:z'] = {id: 'customers:z', tbl: 'customers', data: {id: 'z', name: 'z', code: 'KH-1'}, deleted: false, updated_at: new Date(cu).toISOString()};
  const D = may(mr, true); await D.chay(); troi += 60e3; D.kh('z').name = 'zz';
  const demD = []; for (let i = 0; i < 3; i++) { await D.chay(); demD.push(D.dem); troi += 60e3; }
  ok(demD.join() === '1,1,0', 'đối chứng v302: sửa một hồ sơ thì gửi ' + demD.join());
  await C.chay(); await B.chay(); troi += 60e3;
  const thua = [B.dem]; await C.chay(); await B.chay(); thua.push(B.dem, C.dem);
  troi += 60e3; await C.chay(); await B.chay();
  ok(B.dem === 0 && C.dem === 0 && mc['customers:k1'].updated_at === luc, 'máy sau không đẩy lại mãi, giờ sửa không đổi (các lượt trước: ' + thua.join() + ')');
  await A.chay();
  ok(A.kh('k1').code === 'RG-0001' && A.kh('k2').name === 'moi hon' && M(mc).every(r => /^RG-/.test(r.data.code)), 'máy bản cũ nhận mã mới, không đè ngược');
  A.db.customers.push({id: 'k31', name: 'x', code: 'KH-0031'}); await A.chay(); await C.chay();
  ok(mc['customers:k31'].data.code === 'RG-0031', 'mã KH- do máy bản cũ tạo được đổi ở lượt sau');
  C.kh('k5').name = 'SUA'; await C.chay();
  ok(mc['customers:k5'].data.name === 'SUA' && mc['customers:k5'].data.code === 'RG-0005', 'sửa hồ sơ sau khi đổi mã vẫn lên');

  if (process.argv[2]) {
    const ds = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')), goc = JSON.parse(JSON.stringify(ds)), k = {};
    ds.forEach(d => { k['customers:' + d.id] = {id: 'customers:' + d.id, tbl: 'customers', data: d, deleted: false, updated_at: new Date(cu).toISOString()}; });
    const T = may(k); await T.chay();
    const con = o => { const x = Object.assign({}, o); ['_up', 'code', 'gtTen'].forEach(f => delete x[f]); return JSON.stringify(x, Object.keys(x).sort()); };
    let lech = 0; goc.forEach(g => { const m = k['customers:' + g.id].data;
      if (m.code !== String(g.code).replace(/^KH-/, 'RG-') || con(m) !== con(g) || (m.gtTen || '') !== (g.gtTen || '').replace(/\(KH-/, '(RG-')) lech++; });
    ok(!lech && Object.keys(k).length === goc.length && new Set(M(k).map(r => r.data.code)).size === goc.length, 'dữ liệu thật: ' + goc.length + ' hồ sơ, lệch ' + lech + ', đẩy ' + T.dem);
  }
  console.log(hong ? hong + ' HONG' : 'TAT CA DAT'); process.exit(hong ? 1 : 0);
})().catch(e => { console.log('HONG ' + e.stack); process.exit(1); });
