/* Đẩy lên bị ĐỨT giữa chừng thì dấu xoá phải đã đi rồi.
   Diễn lại đúng sự cố Gò Quao 27/11/2026, và chạy trên CẢ HAI kho (records và emr) —
   lần trước bài kiểm ép dùng records nên không bắt được lỗi ở kho emr. */
const fs = require('fs'), vm = require('vm');
const EXPORT = ';try{ globalThis.Sync = Sync; globalThis.SYNC_TABLES = SYNC_TABLES; }catch(e){}';

function chay({emrSan, dutSauLo}){
  let daGui = [], lo = 0, dut = false;
  const ctx = {
    console, setTimeout, clearTimeout, setInterval, clearInterval, Date, JSON, Math,
    URLSearchParams, Promise, Error, encodeURIComponent, String, Object, Array,
    document: {addEventListener(){}, querySelector(){ return null; }, getElementById(){ return null; }, activeElement: null},
    navigator: {onLine: true},
    App: {toast(){}, render(){}, choMoKhoa: false},
    Cloud: {configured(){ return true; }, loggedIn(){ return true; }, who(){ return 'a@b.c'; },
      async auth(url, opt){
        if (opt && opt.method === 'POST' && /\/rest\/v1\/(records|emr)\?/.test(url)) {
          if (++lo > dutSauLo) { dut = true; throw new Error('mat mang giua chung'); }
          (opt.body || []).forEach(r => daGui.push(r));
        }
        return [];
      },
      async pullSettings(){ return {}; }, async pushSetting(){}},
    save(){}, Combo: {norm: s => String(s||'').toLowerCase()}, Cust: {tienTo(){ return 'GQ'; }},
  };
  ctx.window = ctx; ctx.globalThis = ctx; ctx.self = ctx;
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(__dirname + '/../sync.js','utf8') + EXPORT, ctx, {filename:'sync.js'});
  const Sync = ctx.Sync;
  /* 1.000 khách mới + 1.000 dấu xoá cho khách cũ -> 10 lô */
  const kh = []; for (let i = 0; i < 1000; i++) kh.push({id: 'moi' + i, code: 'GQ-' + i, _up: Date.now()});
  ctx.db = {customers: kh, tombs: [], phien: 0};
  Sync.emrSan = emrSan;
  Sync.shadow = {}; Sync.tombs = [];
  for (let i = 0; i < 1000; i++) Sync.tombs.push({tbl: 'customers', id: 'cu' + i, at: Date.now()});
  return Sync.push().then(() => ({daGui, dut}), () => ({daGui, dut}));
}

(async () => {
  const bai = [];
  const kiem = (ten, ok, them) => { bai.push(!!ok); console.log((ok?'DAT  ':'HONG ') + ten + (them?'   — '+them:'')); };

  for (const [ten, emrSan] of [['kho emr (Go Quao)', true], ['kho records (Thoi Dai)', false]]) {
    console.log('\n--- ' + ten + ' ---');
    const r = await chay({emrSan, dutSauLo: 3});          // đứt sau 3 lô / 10 lô
    const xoa = r.daGui.filter(x => x.deleted).length;
    const song = r.daGui.filter(x => !x.deleted).length;
    kiem('dut that giua chung', r.dut);
    kiem('gui duoc it hon mot nua', r.daGui.length < 1200, r.daGui.length + ' dong');
    /* Điều phải đúng: dấu xóa đi trước. Đứt ở lô 3/10 thì chỉ gửi được 600 dòng —
       nhưng CẢ 600 phải là dấu xóa, không được có dòng sống nào chen lên trước.
       Trước khi sửa: 600 dòng đó toàn là bản mới, 0 dấu xóa → nhân đôi. */
    kiem('phan gui duoc TOAN LA dau xoa', song === 0 && xoa > 0, xoa + ' dau xoa, ' + song + ' dong song');
    kiem('khong dong song nao len truoc khi xoa xong', !(song > 0 && xoa < 1000));
    kiem('day la tien to: dau xoa lien mach tu dau',
         r.daGui.slice(0, xoa).every(x => x.deleted));

    const r2 = await chay({emrSan, dutSauLo: 99});        // đẩy trọn vẹn
    kiem('day tron ven: du 1000 dau xoa + 1000 dong song',
         r2.daGui.filter(x=>x.deleted).length === 1000 && r2.daGui.filter(x=>!x.deleted).length === 1000);
  }
  console.log('\n' + bai.filter(Boolean).length + '/' + bai.length + ' dat');
  process.exit(bai.every(Boolean) ? 0 : 1);
})().catch(e => { console.log('VO: ' + e.stack); process.exit(1); });
