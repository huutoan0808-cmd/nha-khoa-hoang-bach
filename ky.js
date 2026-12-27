/* ================= KÝ VÀ XÁC NHẬN ĐIỆN TỬ =================
   Thông tư 13/2025/TT-BYT và Công văn hướng dẫn kỹ thuật của Bộ Y tế, mục V:
   phần mềm cho phép nhân viên y tế, người bệnh hoặc người đại diện ký, xác nhận
   điện tử trong hồ sơ bệnh án điện tử theo Luật Giao dịch điện tử.

   Làm theo hai tầng, đúng Điều 22 Luật Giao dịch điện tử 2023:

   TẦNG 1 — nhân viên y tế: chữ ký điện tử CHUYÊN DÙNG (điểm a khoản 1 Điều 22),
   do chính phòng khám tạo lập và dùng riêng trong nội bộ. Hỏi–đáp của Bộ Khoa học
   và Công nghệ đã xác nhận: dùng nội bộ thì KHÔNG phải xin cấp giấy chứng nhận.
   Cách ký: bác sĩ nhập lại mật khẩu tài khoản của mình, phần mềm đối chiếu với máy
   chủ, rồi băm toàn bộ nội dung giấy tờ thành một mã SHA-256 và ghi lại cùng người
   ký, thời điểm, máy. Đổi một chữ trong hồ sơ là mã băm khác ngay — đó là bằng chứng.

   TẦNG 2 — người bệnh: ký tay trên màn hình cảm ứng. Đây là "hình thức xác nhận
   khác bằng phương tiện điện tử" theo khoản 4 Điều 22, được phép vì Thông tư
   13/2025 chính là quy định chuyên ngành cho phép.

   Ký xong thì giấy tờ khoá lại. Muốn sửa phải mở khoá, và việc mở khoá bị ghi vết. */
'use strict';

/* ---------- SHA-256 ----------
   Tự cài để chạy đồng bộ ngay trong lúc dựng giao diện. crypto.subtle của trình duyệt
   chỉ chạy bất đồng bộ và đòi kết nối https, dùng ở đây sẽ phải rải async khắp nơi. */
function sha256(chuoi){
  const K = [
    0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
    0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
    0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
    0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
    0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
    0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
    0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
    0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
  let H = [0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];

  /* chuỗi -> byte theo UTF-8 */
  const b = [];
  for (const ch of unescape(encodeURIComponent(chuoi))) b.push(ch.charCodeAt(0));
  const bitLen = b.length * 8;
  b.push(0x80);
  while (b.length % 64 !== 56) b.push(0);
  /* độ dài 64 bit, phần cao gần như luôn bằng 0 với dữ liệu cỡ này */
  const cao = Math.floor(bitLen / 4294967296);
  b.push((cao >>> 24) & 255, (cao >>> 16) & 255, (cao >>> 8) & 255, cao & 255);
  b.push((bitLen >>> 24) & 255, (bitLen >>> 16) & 255, (bitLen >>> 8) & 255, bitLen & 255);

  const xoay = (x, n) => (x >>> n) | (x << (32 - n));
  const w = new Array(64);
  for (let i = 0; i < b.length; i += 64) {
    for (let t = 0; t < 16; t++)
      w[t] = (b[i+t*4] << 24) | (b[i+t*4+1] << 16) | (b[i+t*4+2] << 8) | b[i+t*4+3];
    for (let t = 16; t < 64; t++) {
      const s0 = xoay(w[t-15],7) ^ xoay(w[t-15],18) ^ (w[t-15] >>> 3);
      const s1 = xoay(w[t-2],17) ^ xoay(w[t-2],19) ^ (w[t-2] >>> 10);
      w[t] = (w[t-16] + s0 + w[t-7] + s1) | 0;
    }
    let [a,bb,c,d,e,f,g,hh] = H;
    for (let t = 0; t < 64; t++) {
      const S1 = xoay(e,6) ^ xoay(e,11) ^ xoay(e,25);
      const ch = (e & f) ^ (~e & g);
      const t1 = (hh + S1 + ch + K[t] + w[t]) | 0;
      const S0 = xoay(a,2) ^ xoay(a,13) ^ xoay(a,22);
      const maj = (a & bb) ^ (a & c) ^ (bb & c);
      const t2 = (S0 + maj) | 0;
      hh = g; g = f; f = e; e = (d + t1) | 0;
      d = c; c = bb; bb = a; a = (t1 + t2) | 0;
    }
    H = [(H[0]+a)|0,(H[1]+bb)|0,(H[2]+c)|0,(H[3]+d)|0,(H[4]+e)|0,(H[5]+f)|0,(H[6]+g)|0,(H[7]+hh)|0];
  }
  return H.map(x => (x >>> 0).toString(16).padStart(8, '0')).join('');
}

const KY_CACH = {
  dienthoai: 'Ký tay trên điện thoại (quét mã QR)',
  noibo:    'Chữ ký điện tử chuyên dùng (nội bộ)',
  taymanhinh: 'Ký tay trên màn hình',
};

const Ky = {
  /* ---------- Băm nội dung ----------
     Phải xếp khóa theo thứ tự cố định, nếu không cùng một nội dung mà thứ tự khóa
     khác nhau sẽ ra hai mã băm khác nhau, hồ sơ nguyên vẹn vẫn bị báo là đã sửa. */
  BO_QUA: ['chuKy', 'kyCu', '_up', '_at'],
  chuanHoa(o){
    const di = v => {
      if (v === null || typeof v !== 'object') return JSON.stringify(v === undefined ? null : v);
      if (Array.isArray(v)) return '[' + v.map(di).join(',') + ']';
      return '{' + Object.keys(v).filter(k => !this.BO_QUA.includes(k)).sort()
        .map(k => JSON.stringify(k) + ':' + di(v[k])).join(',') + '}';
    };
    return di(o || {});
  },
  bam(o){ return sha256(this.chuanHoa(o)); },

  /* ---------- Trạng thái chữ ký ---------- */
  ds(o){ return (o && o.chuKy) || []; },
  cuaNhanVien(o){ return this.ds(o).filter(x => x.vaiKy === 'nhanvien'); },
  cuaNguoiBenh(o){ return this.ds(o).filter(x => x.vaiKy === 'nguoibenh'); },
  daKhoa(o){ return this.cuaNhanVien(o).length > 0; },
  /* Nội dung có còn đúng như lúc ký không */
  nguyenVen(o){
    const ds = this.ds(o);
    if (!ds.length) return null;                 /* chưa ký thì không có gì để soát */
    return ds.every(x => x.bam === this.bam(o));
  },

  /* ---------- Ai đang ký ---------- */
  nguoiKy(){
    const s = Perm.me();
    return {
      id: s ? s.id : '', ten: (s && s.name) || Cloud.who() || '',
      email: Cloud.who() || '', chucDanh: (s && s.role) || '', vai: Perm.label(),
    };
  },

  /* ---------- Lấy đối tượng giấy tờ để ký ---------- */
  /* k: mã giấy tờ trong HoSo.DS. Bệnh án BA-18 nằm ở c.record, bốn phiếu còn lại
     nằm trong đợt điều trị đang chọn. */
  oGiay(c, k){
    if (HoSo.cuaKhach(k)) return c.record || (c.record = {});
    const ep = Dot.dangChon(c);
    if (!ep) return null;
    ep.phieu = ep.phieu || {};
    return ep.phieu[k] || (ep.phieu[k] = {});
  },

  /* ---------- Dòng trạng thái hiện trong danh sách giấy tờ ---------- */
  dongTT(c, k){
    const o = this.oGiay(c, k);
    if (!o) return '';
    const nv = this.cuaNhanVien(o), nb = this.cuaNguoiBenh(o);
    const ven = this.nguyenVen(o);
    const the = [];
    nv.forEach(x => the.push(`<span class="pill ok" title="${h(KY_CACH[x.cach] || x.cach)} · mã băm ${h((x.bam||'').slice(0,16))}…">
      ✓ ${h(x.ten)}${x.chucDanh ? ' — ' + h(x.chucDanh) : ''} · ${h(this.gio(x.luc))}</span>`));
    nb.forEach(x => the.push(`<span class="pill ok" title="${h(KY_CACH[x.cach] || x.cach)}">
      ✓ Người bệnh${x.ten && x.ten !== (c.name||'') ? ' (' + h(x.ten) + ')' : ''} · ${h(this.gio(x.luc))}</span>`));
    if (ven === false) the.push('<span class="pill warn">Nội dung đã đổi sau khi ký</span>');
    if (!the.length) the.push('<span class="pill mutedp">Chưa ký</span>');

    return `<div class="ky-dong">${the.join(' ')}
      <button class="btn small" onclick="Ky.hop('${k}')">${nv.length || nb.length ? 'Xem chữ ký' : 'Ký'}</button></div>`;
  },
  gio(iso){
    const d = new Date(iso);
    if (isNaN(d)) return iso || '';
    const hai = n => String(n).padStart(2, '0');
    return hai(d.getDate()) + '/' + hai(d.getMonth()+1) + '/' + d.getFullYear() +
           ' ' + hai(d.getHours()) + ':' + hai(d.getMinutes());
  },

  /* ---------- Hộp thoại ký ---------- */
  hop(k){
    const c = custById(App.state.custSel); if (!c) { App.toast('Chưa chọn khách hàng'); return; }
    const o = this.oGiay(c, k);
    if (!o) { App.toast('Mở một đợt điều trị trước đã'); return; }
    const ds = this.ds(o), ven = this.nguyenVen(o);
    const ma = this.bam(o);

    const dongKy = x => `<div class="ho-so-file">
      <div class="hsf-than">
        <div class="hsf-dau"><b>${h(x.ten || '')}</b>
          <span class="pill ${x.bam === ma ? 'ok' : 'warn'}">${x.bam === ma ? 'Còn nguyên vẹn' : 'Nội dung đã đổi'}</span></div>
        <div class="hsf-mo">${h(x.vaiKy === 'nguoibenh' ? 'Người bệnh / người đại diện' : (x.chucDanh || x.vai || 'Nhân viên y tế'))}
          · ${h(this.gio(x.luc))} · ${h(KY_CACH[x.cach] || x.cach)}${x.may ? ' · ' + h(x.may) : ''}
          <br><span class="sub-line">Mã băm lúc ký: ${h(x.bam || '')}</span></div>
        ${x.net ? `<img src="${x.net}" alt="Chữ ký" class="ky-anh">` : ''}
      </div></div>`;

    App.modal('Ký — ' + HoSo.ten(k), `
      <div class="note-block">Ký xong, nội dung giấy tờ này được băm thành một mã.
        Sau đó chỉ cần sửa một chữ là mã đổi, phần mềm báo ngay — đó là cách chứng minh hồ sơ còn nguyên vẹn.</div>
      ${ds.length ? `<h3 class="nhom-tieu">Đã ký</h3>${ds.map(dongKy).join('')}` : ''}
      ${ven === false ? `<div class="note-block warn-block">Nội dung đã bị sửa sau khi ký.
        Người chịu trách nhiệm cần ký lại thì chữ ký mới có giá trị.</div>` : ''}
      <h3 class="nhom-tieu">Ký mới</h3>
      <div class="ho-so-file">
        <div class="hsf-than"><div class="hsf-dau"><b>Nhân viên y tế</b></div>
          <div class="hsf-mo">Bác sĩ chịu trách nhiệm nội dung nhập lại mật khẩu tài khoản của mình để ký.
            Chữ ký điện tử chuyên dùng nội bộ — không cần mua chứng thư số.</div></div>
        <div class="hsf-nut"><button class="btn small primary" onclick="Ky.formNhanVien('${k}')">Ký hồ sơ</button></div></div>
      <div class="ho-so-file">
        <div class="hsf-than"><div class="hsf-dau"><b>Người bệnh / người đại diện</b></div>
          <div class="hsf-mo">Đưa máy này cho khách ký tay lên màn hình, hoặc cho khách quét mã QR để ký trên điện thoại của khách.</div></div>
        <div class="hsf-nut"><button class="btn small primary" onclick="Ky.formNguoiBenh('${k}')">Lấy chữ ký khách</button>
          <button class="btn small" onclick="Ky.formQR('${k}')">Ký qua mã QR</button></div></div>
      ${this.daKhoa(o) ? `<div class="form-actions full" style="justify-content:flex-start">
        <button class="btn" onclick="Ky.moKhoa('${k}')">Mở khóa để sửa lại</button></div>` : ''}`);
  },

  /* ---------- Tầng 1: nhân viên y tế ký bằng mật khẩu ---------- */
  formNhanVien(k){
    if (Perm.chan('ky', 'ký hồ sơ bệnh án')) return;
    if (!Cloud.loggedIn()) { App.toast('Phải đăng nhập mới ký được — chữ ký phải gắn với một người cụ thể'); return; }
    const ng = this.nguoiKy();
    App.modal('Ký hồ sơ — ' + HoSo.ten(k), `
      <form class="form-grid" onsubmit="Ky.kyNhanVien(event,'${k}')">
        <div class="f full"><label>Người ký</label>
          <div class="tooth-info" style="margin-top:0"><b>${h(ng.ten)}</b>${ng.chucDanh ? ' — ' + h(ng.chucDanh) : ''}
            <br><span class="sub-line">${h(ng.email)} · ${h(ng.vai)}</span></div></div>
        <div class="f full"><label>Nhập lại mật khẩu tài khoản của bạn</label>
          <input name="mk" type="password" required autocomplete="current-password" autofocus>
          <div class="combo-hint">Nhập lại mật khẩu là cách phần mềm chắc chắn chính bạn đang ký,
            chứ không phải người khác ngồi vào máy bạn đang mở.</div></div>
        <div class="note-block full">Ký xong giấy tờ này sẽ khóa lại. Muốn sửa phải mở khóa, và việc mở khóa được ghi vào nhật ký.</div>
        <div class="form-actions full">
          <button type="button" class="btn" onclick="Ky.hop('${k}')">Quay lại</button>
          <button class="btn primary">Xác nhận ký</button></div>
      </form>`);
  },
  async kyNhanVien(ev, k){
    ev.preventDefault();
    const mk = new FormData(ev.target).get('mk');
    const c = custById(App.state.custSel); if (!c) return;
    const o = this.oGiay(c, k); if (!o) return;
    App.toast('Đang xác thực…');
    try {
      /* Đối chiếu mật khẩu với máy chủ. Dùng req chứ không dùng Cloud.login để khỏi
         thay phiên đăng nhập đang chạy. */
      await Cloud.req('/auth/v1/token?grant_type=password', {
        method: 'POST', headers: {Authorization: 'Bearer ' + Cloud.cfg.key},
        body: {email: Cloud.who(), password: mk},
      });
    } catch(e){
      App.toast('Mật khẩu không đúng — chưa ký'); return;
    }
    const ng = this.nguoiKy();
    o.chuKy = o.chuKy || [];
    o.chuKy.push({
      id: uid(), vaiKy: 'nhanvien', cach: 'noibo',
      ai: ng.id, ten: ng.ten, email: ng.email, chucDanh: ng.chucDanh, vai: ng.vai,
      luc: new Date().toISOString(), may: (typeof Vet !== 'undefined' ? Vet.may() : ''),
      bam: this.bam(o),
    });
    save();
    if (typeof Vet !== 'undefined')
      Vet.ghi('ky', HoSo.ten(k) + ' — ' + (c.name || '') + ' · ký bởi ' + ng.ten,
        {tbl: 'customers', rid: c.id, khach: c.id});
    App.render(); this.hop(k);
    App.toast('Đã ký ✓');
  },

  /* ---------- Tầng 2: người bệnh ký tay trên màn hình ---------- */
  formNguoiBenh(k){
    const c = custById(App.state.custSel); if (!c) return;
    App.modal('Chữ ký người bệnh — ' + HoSo.ten(k), `
      <div class="note-block">Đưa màn hình cho khách. Khách ký bằng ngón tay hoặc bút cảm ứng vào khung bên dưới.</div>
      <div class="f full"><label>Người ký</label>
        <input id="kyTen" value="${h(c.name || '')}">
        <div class="combo-hint">Người đại diện ký thay thì sửa lại tên và ghi rõ quan hệ, ví dụ "Trần Văn B (cha)".</div></div>
      <div class="f full"><label>Ký vào đây</label>
        <canvas id="kyBang" class="ky-bang"></canvas>
        <div class="combo-hint">Ký hỏng thì bấm Xóa rồi ký lại.</div></div>
      <div class="form-actions full">
        <button type="button" class="btn" onclick="Ky.xoaBang()">Xóa</button>
        <button type="button" class="btn" onclick="Ky.hop('${k}')">Quay lại</button>
        <button type="button" class="btn primary" onclick="Ky.luuNguoiBenh('${k}')">Lưu chữ ký</button></div>`);
    setTimeout(() => this.moBang(), 30);
  },

  bang: null,
  moBang(){
    const cv = document.getElementById('kyBang'); if (!cv) return;
    /* Cho kích thước thật của canvas bằng đúng kích thước nó hiển thị (nhân thêm độ
       nét màn hình). Làm vậy thì tọa độ vẽ trùng tọa độ ngón tay, khỏi quy đổi —
       để lệch một chút là nét ký ra chỗ khác, khách ký xong nhìn không thấy gì. */
    const r = cv.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(280, Math.round(r.width || 280));
    const cao = Math.max(120, Math.round(r.height || 170));
    cv.width = Math.round(w * dpr); cv.height = Math.round(cao * dpr);
    const ctx = cv.getContext('2d');
    ctx.scale(dpr, dpr);
    ctx.lineWidth = 2.2; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.strokeStyle = '#111';
    this.bang = {cv, ctx, ve: false, co: false, w, cao};
    const diem = e => {
      const b = cv.getBoundingClientRect();
      const tx = b.width ? w / b.width : 1, ty = b.height ? cao / b.height : 1;
      return {x: (e.clientX - b.left) * tx, y: (e.clientY - b.top) * ty};
    };
    const xuong = e => { e.preventDefault(); const p = diem(e);
      this.bang.ve = true; this.bang.co = true; ctx.beginPath(); ctx.moveTo(p.x, p.y); };
    const di = e => { if (!this.bang.ve) return; e.preventDefault();
      const p = diem(e); ctx.lineTo(p.x, p.y); ctx.stroke(); };
    const len = () => { this.bang.ve = false; };
    cv.addEventListener('pointerdown', xuong);
    cv.addEventListener('pointermove', di);
    cv.addEventListener('pointerup', len);
    cv.addEventListener('pointerleave', len);
  },
  xoaBang(){
    const b = this.bang; if (!b) return;
    b.ctx.clearRect(0, 0, b.cv.width, b.cv.height); b.co = false;
  },
  /* Cắt bỏ khoảng trắng quanh nét ký rồi thu nhỏ lại, để ảnh chỉ còn vài KB */
  goiAnh(cv){
    const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data;
    let x0 = cv.width, y0 = cv.height, x1 = 0, y1 = 0, co = false;
    for (let y = 0; y < cv.height; y++) for (let x = 0; x < cv.width; x++) {
      if (d[(y * cv.width + x) * 4 + 3] > 20) {
        co = true;
        if (x < x0) x0 = x; if (x > x1) x1 = x;
        if (y < y0) y0 = y; if (y > y1) y1 = y;
      }
    }
    if (!co) return '';
    const dem = 8;
    x0 = Math.max(0, x0 - dem); y0 = Math.max(0, y0 - dem);
    x1 = Math.min(cv.width, x1 + dem); y1 = Math.min(cv.height, y1 + dem);
    const w = x1 - x0, hh = y1 - y0, tl = Math.min(1, 420 / w);
    const ra = document.createElement('canvas');
    ra.width = Math.round(w * tl); ra.height = Math.round(hh * tl);
    ra.getContext('2d').drawImage(cv, x0, y0, w, hh, 0, 0, ra.width, ra.height);
    return ra.toDataURL('image/png');
  },
  luuNguoiBenh(k){
    const b = this.bang;
    if (!b || !b.co) { App.toast('Chưa có nét ký nào'); return; }
    const net = this.goiAnh(b.cv);
    if (!net) { App.toast('Chưa có nét ký nào'); return; }
    const c = custById(App.state.custSel); if (!c) return;
    const o = this.oGiay(c, k); if (!o) return;
    const ten = (document.getElementById('kyTen') || {}).value || c.name || '';
    o.chuKy = o.chuKy || [];
    o.chuKy.push({
      id: uid(), vaiKy: 'nguoibenh', cach: 'taymanhinh',
      ten, luc: new Date().toISOString(),
      may: (typeof Vet !== 'undefined' ? Vet.may() : ''),
      net, bam: this.bam(o),
    });
    save();
    if (typeof Vet !== 'undefined')
      Vet.ghi('ky', HoSo.ten(k) + ' — người bệnh ' + ten + ' ký tay trên màn hình',
        {tbl: 'customers', rid: c.id, khach: c.id});
    App.render(); this.hop(k);
    App.toast('Đã lưu chữ ký của khách ✓');
  },

  /* ---------- Tầng 2b: khách ký trên điện thoại của khách, qua mã QR ----------
     Máy phòng khám gửi MỘT bản chụp của đúng tờ giấy đó lên bảng tạm kyqr kèm mã ngẫu nhiên,
     khách quét mã, đọc giấy, ký rồi gửi. Máy phòng khám nhận nét ký và tự cất vào hồ sơ.
     Điện thoại khách không đăng nhập, không đọc được gì ngoài tờ giấy của mã đó.
     Đường dẫn không chứa tên hay mã khách. Mã sống 15 phút, ký xong là xóa. */
  SQL: `-- KÝ BẰNG ĐIỆN THOẠI QUA MÃ QR (chạy lại nhiều lần được)
create table if not exists kyqr (
  ma text primary key check (length(ma) between 32 and 64),
  tieu text not null,
  ten text,
  noidung text not null check (length(noidung) < 3000000),
  net text, nguoi text, may text, ky_luc timestamptz,
  tao_luc timestamptz not null default now(),
  het_han timestamptz not null default now() + interval '15 minutes'
);
alter table kyqr enable row level security;
revoke all on table kyqr from anon;
grant select, insert, update, delete on table kyqr to authenticated;
drop policy if exists p_kyqr on kyqr;
create policy p_kyqr on kyqr for all to authenticated using (true) with check (true);

-- Khách có mã thì đọc được đúng một tờ giấy, chỉ khi còn hạn và chưa ký
create or replace function kyqr_lay(p_ma text)
returns table(tieu text, ten text, noidung text)
language sql security definer set search_path = public as $$
  select k.tieu, k.ten, k.noidung from kyqr k
  where k.ma = p_ma and k.het_han > now() and k.net is null
$$;

-- Khách gửi nét ký, mỗi mã một lần
create or replace function kyqr_nop(p_ma text, p_ten text, p_net text, p_may text)
returns text language plpgsql security definer set search_path = public as $$
begin
  if p_net is null or length(p_net) > 200000
     or p_net !~ '^data:image/png;base64,[A-Za-z0-9+/]+=*$' then
    return 'sai';
  end if;
  update kyqr set net = p_net, nguoi = left(coalesce(p_ten,''),120),
    may = left(coalesce(p_may,''),200), ky_luc = now()
  where ma = p_ma and het_han > now() and net is null;
  if found then return 'ok'; end if;
  return 'het';
end $$;

revoke all on function kyqr_lay(text) from public;
revoke all on function kyqr_nop(text,text,text,text) from public;
grant execute on function kyqr_lay(text) to anon, authenticated;
grant execute on function kyqr_nop(text,text,text,text) to anon, authenticated;
notify pgrst, 'reload schema';`,
  PHUT: 15,
  phien: null,
  coMau(net){ return typeof net === 'string' && net.length <= 200000 && /^data:image\/png;base64,[A-Za-z0-9+\/]+=*$/.test(net); },
  thieuBang(e){ return /kyqr/i.test((e && e.message) || ''); },
  moSQL(k){
    App.modal('Bật ký bằng điện thoại', `
      <div class="note-block warn-block">Máy chủ của chi nhánh này chưa có chỗ nhận chữ ký từ điện thoại.
        Chủ phòng khám làm một lần: mở Supabase của chi nhánh → SQL Editor → dán đoạn dưới → bấm Run.
        Chạy lại nhiều lần không sao. Mỗi chi nhánh một Supabase nên phải chạy ở cả hai nơi.</div>
      <textarea readonly rows="14" style="font:12px/1.5 ui-monospace,Consolas,monospace" onclick="this.select()">${h(this.SQL)}</textarea>
      <div class="form-actions full">
        <button type="button" class="btn" onclick="Ky.hop('${k}')">Quay lại</button>
        <button type="button" class="btn primary" onclick="navigator.clipboard.writeText(Ky.SQL).then(()=>App.toast('Đã chép'),()=>App.toast('Bấm vào khung rồi Ctrl+C'))">Chép đoạn SQL</button></div>`);
  },
  async formQR(k){
    const c = custById(App.state.custSel); if (!c) return;
    if (!Cloud.loggedIn()) { App.toast('Ký qua mã QR cần có mạng và đăng nhập. Dùng nút Lấy chữ ký khách'); return; }
    const o = this.oGiay(c, k); if (!o) return;
    if (!KhoBA.daLap(k, o)) { App.toast('Phiếu này chưa lập, điền và lưu trước rồi mới lấy chữ ký'); return; }
    const ep = Dot.dangChon(c);
    const ma = [...crypto.getRandomValues(new Uint8Array(24))].map(b => b.toString(16).padStart(2, '0')).join('');
    const p = {ma, cid: c.id, epId: ep ? ep.id : '', k, bam: this.bam(o), het: Date.now() + this.PHUT * 60000};
    App.modal('Ký qua mã QR — ' + HoSo.ten(k), '<div class="sub-line">Đang tạo mã…</div>');
    try {
      Cloud.auth('/rest/v1/kyqr?het_han=lt.' + new Date(Date.now() - 3600000).toISOString(), {method: 'DELETE'}).catch(() => {});
      await Cloud.auth('/rest/v1/kyqr', {method: 'POST', body: {ma, tieu: HoSo.ten(k), ten: c.name || '',
        noidung: HoSo['p_' + k].call(HoSo, c, ep || {})}});
    } catch(e) {
      if (this.thieuBang(e)) { this.moSQL(k); return; }
      App.modal('Ký qua mã QR', `<div class="note-block warn-block">Chưa tạo được mã: ${h(e.message)}.
        Kiểm tra mạng rồi thử lại, hoặc cho khách ký ngay trên màn hình này.</div>
        <div class="form-actions full"><button type="button" class="btn" onclick="Ky.hop('${k}')">Quay lại</button></div>`);
      return;
    }
    if (this.phien) this.boPhien(this.phien);
    this.phien = p;
    const u = location.origin + location.pathname + '#ky=' + ma;
    App.modal('Ký qua mã QR — ' + HoSo.ten(k), `
      <div class="note-block">Khách mở camera điện thoại quét mã, đọc giấy rồi ký. Giữ màn hình này mở,
        khách gửi xong là chữ ký tự vào hồ sơ.</div>
      <div id="kyQR" data-ma="${ma}" style="text-align:center">
        <div style="box-sizing:border-box;width:100%;max-width:270px;margin:0 auto;padding:10px;background:#fff;border-radius:12px;border:1px solid var(--line)">${QR.svg(u, 240).replace('<svg ', '<svg style="display:block;width:100%;height:auto" ')}</div>
        <div style="margin-top:8px"><b>${h(c.name || '')}</b></div>
        <div class="sub-line" id="kyQRTT">Đang chờ khách ký · mã dùng được ${this.PHUT} phút</div></div>
      <div class="form-actions full">
        <button type="button" class="btn" onclick="Ky.hop('${k}')">Hủy mã, quay lại</button></div>`);
    this.canh(p);
  },
  dangMo(p){
    const o = document.getElementById('kyQR'), nen = document.getElementById('modalBack');
    return !!o && o.dataset.ma === p.ma && !!nen && nen.classList.contains('show');
  },
  async hoi(p){
    const r = await Cloud.auth('/rest/v1/kyqr?select=net,nguoi,may,ky_luc&ma=eq.' + p.ma);
    return (r && r[0]) || null;
  },
  canh(p){ p.hen = setTimeout(() => this.nhip(p), 3000); },
  async nhip(p){
    if (p.xong) return;
    try {
      let r = await this.hoi(p);
      if (r && !r.net && (!this.dangMo(p) || Date.now() > p.het)) {
        /* Chỉ xóa khi chưa có nét ký. Khách vừa kịp gửi thì dòng còn lại, đọc thêm một lần */
        await this.xoaPhien(p, true);
        r = await this.hoi(p);
      }
      if (p.xong) return;
      if (r && r.net) { p.xong = true; this.nhan(p, r); return; }
      if (!r) {
        p.xong = true; if (this.phien === p) this.phien = null;
        const tt = this.dangMo(p) && document.getElementById('kyQRTT');
        if (tt) tt.textContent = 'Mã đã hết hạn. Bấm quay lại để tạo mã mới.';
        return;
      }
    } catch(e) {
      const tt = this.dangMo(p) && document.getElementById('kyQRTT');
      if (tt) tt.textContent = 'Mất mạng, đang thử lại…';
      if (!tt || Date.now() > p.het + 60000) { p.xong = true; return; }
    }
    this.canh(p);
  },
  boPhien(p){ if (p.xong) return; clearTimeout(p.hen); this.nhip(p); },
  xoaPhien(p, chuaKy){
    return Cloud.auth('/rest/v1/kyqr?ma=eq.' + p.ma + (chuaKy ? '&net=is.null' : ''), {method: 'DELETE'});
  },
  /* Trả về câu lỗi, hoặc '' nếu đã cất chữ ký. Tìm khách và đợt theo mã đã lưu lúc tạo,
     vì trong lúc chờ nhân viên có thể đã chuyển sang khách khác. */
  cat(p, r){
    const c = custById(p.cid); if (!c) return 'không còn tìm thấy hồ sơ khách';
    const ep = (db.episodes || []).find(e => e.id === p.epId);
    const o = p.k === 'ba18' ? c.record : ((ep && ep.phieu) || {})[p.k];
    if (!o) return 'không còn tìm thấy phiếu';
    if (!this.coMau(r.net)) return 'nét ký gửi về không đúng dạng';
    if (this.bam(o) !== p.bam) return 'nội dung phiếu đã bị sửa trong lúc khách ký';
    const ten = String(r.nguoi || '').trim() || c.name || '';
    o.chuKy = o.chuKy || [];
    o.chuKy.push({id: uid(), vaiKy: 'nguoibenh', cach: 'dienthoai', ten,
      luc: r.ky_luc ? new Date(r.ky_luc).toISOString() : new Date().toISOString(),
      may: String(r.may || ''), net: r.net, bam: p.bam});
    save();
    if (typeof Vet !== 'undefined')
      Vet.ghi('ky', HoSo.ten(p.k) + ' — người bệnh ' + ten + ' ký trên điện thoại qua mã QR',
        {tbl: 'customers', rid: c.id, khach: c.id});
    return '';
  },
  nhan(p, r){
    const mo = this.dangMo(p), loi = this.cat(p, r);
    if (this.phien === p) this.phien = null;
    this.xoaPhien(p).catch(() => {});
    if (loi) App.toast('Chưa nhận được chữ ký: ' + loi + '. Tạo mã mới cho khách ký lại');
    else App.toast('Đã nhận chữ ký của khách ✓');
    if (mo) { App.render(); if (App.state.custSel === p.cid) this.hop(p.k); else App.closeModal(); }
  },

  /* ---- Phía điện thoại của khách ---- */
  kh: null,
  khReq(ham, body){
    return Cloud.req('/rest/v1/rpc/' + ham, {method: 'POST', timeout: 30000,
      headers: {Authorization: 'Bearer ' + Cloud.cfg.key}, body});
  },
  /* App có thể gọi vẽ lại bất cứ lúc nào; đã vẽ rồi thì thôi, kẻo xóa mất nét khách đang ký */
  veTrangKhach(ma){
    if (this.kh && this.kh.ma === ma && document.getElementById('kyKhach')) return;
    this.kh = {ma};
    const cl = db.clinic || {};
    document.getElementById('mainArea').innerHTML = `<div style="max-width:640px;margin:0 auto">
      <div class="page-head"><h1>${h(cl.name || 'Nha khoa')}</h1><div class="sub">Đọc giấy và ký xác nhận</div></div>
      <div id="kyKhach"></div></div>`;
    this.khBao('Đang tải giấy…');
    if (!/^[0-9a-f]{48}$/.test(ma)) { this.khBao('Mã không đúng. Nhờ nhân viên tạo lại mã mới.'); return; }
    return this.khReq('kyqr_lay', {p_ma: ma}).then(r => {
      const x = r && r[0];
      if (!x) this.khBao('Mã này đã hết hạn hoặc đã ký rồi. Nhờ nhân viên tạo mã mới.');
      else this.khGiay(x);
    }).catch(() => this.khBao('Chưa tải được giấy. Kiểm tra mạng rồi thử lại.', true));
  },
  khBao(cau, thuLai){
    const o = document.getElementById('kyKhach'); if (!o) return;
    o.innerHTML = `<div class="card"><div class="card-b" style="text-align:center;padding:28px 16px">
      <div style="font-size:16px">${h(cau)}</div>
      ${thuLai ? '<button class="btn primary" style="margin-top:14px" onclick="location.reload()">Thử lại</button>' : ''}</div></div>`;
  },
  /* Lấy đúng kiểu dáng của bản in, để khách thấy tờ giấy y như bản giấy */
  cssIn(){
    const ra = [];
    try { [...document.styleSheets].forEach(s => { let ds = []; try { ds = [...s.cssRules]; } catch(e){}
      ds.forEach(r => { if (r.media && /print/.test(r.media.mediaText))
        [...r.cssRules].forEach(x => { if (/#printArea/.test(x.selectorText || '')) ra.push(x.cssText); }); }); });
    } catch(e){}
    return ra.join('\n');
  },
  khGiay(x){
    const o = document.getElementById('kyKhach'); if (!o) return;
    o.innerHTML = `
      <div class="card mb"><div class="card-h"><h3>${h(x.tieu)}</h3></div>
        <iframe id="kyGiay" sandbox="" title="${h(x.tieu)}" style="display:block;width:100%;height:58vh;border:0;background:#fff"></iframe></div>
      <div class="card"><div class="card-b">
        <div class="f full"><label for="kyTen">Người ký</label><input id="kyTen" maxlength="120" value="${h(x.ten || '')}">
          <div class="combo-hint">Người đại diện ký thay thì sửa lại tên và ghi rõ quan hệ, ví dụ "Trần Văn B (cha)".</div></div>
        <div class="f full" style="margin-top:12px"><label>Ký bằng ngón tay vào khung</label>
          <canvas id="kyBang" class="ky-bang"></canvas></div>
        <div class="sub-line" id="kyLoi" role="alert"></div>
        <div class="form-actions full">
          <button type="button" class="btn" onclick="Ky.xoaBang()">Xóa, ký lại</button>
          <button type="button" class="btn primary" id="kyGui" onclick="Ky.khGui()">Tôi đã đọc và ký</button></div></div></div>`;
    document.getElementById('kyGiay').srcdoc = `<!doctype html><html lang="vi"><meta charset="utf-8">
      <meta name="viewport" content="width=device-width,initial-scale=1"><style>${this.cssIn()}
      body{margin:0;background:#fff;color:#111;font-family:"Times New Roman",serif}
      #printArea{display:block!important;position:static!important;padding:14px;overflow-wrap:anywhere}
      #printArea table{max-width:100%} #printArea img,#printArea svg{max-width:100%;height:auto}</style>
      <body><div id="printArea">${x.noidung}</div></body></html>`;
    setTimeout(() => this.moBang(), 30);
  },
  async khGui(){
    const b = this.bang, loi = document.getElementById('kyLoi'), nut = document.getElementById('kyGui');
    const ten = ((document.getElementById('kyTen') || {}).value || '').trim();
    if (!ten) { loi.textContent = 'Chưa ghi tên người ký.'; return; }
    const net = b && b.co ? this.goiAnh(b.cv) : '';
    if (!net) { loi.textContent = 'Chưa có nét ký nào trong khung.'; return; }
    nut.disabled = true; loi.textContent = 'Đang gửi…';
    try {
      const r = await this.khReq('kyqr_nop', {p_ma: this.kh.ma, p_ten: ten, p_net: net,
        p_may: typeof Vet !== 'undefined' ? Vet.may() : ''});
      if (r === 'ok') this.khBao('Đã gửi chữ ký. Cảm ơn quý khách, có thể đóng trang này.');
      else if (r === 'het') this.khBao('Mã này đã hết hạn hoặc đã ký rồi. Nhờ nhân viên tạo mã mới.');
      else { nut.disabled = false; loi.textContent = 'Nét ký chưa gửi được, bấm Xóa rồi ký lại.'; }
    } catch(e) { nut.disabled = false; loi.textContent = 'Mất mạng, chữ ký chưa gửi. Bấm gửi lại lần nữa.'; }
  },

  /* ---------- Mở khóa ---------- */
  moKhoa(k){
    if (Perm.chan('mokhoa', 'mở khóa hồ sơ đã ký')) return;
    const c = custById(App.state.custSel); if (!c) return;
    const o = this.oGiay(c, k); if (!o) return;
    const ly = prompt('Mở khóa "' + HoSo.ten(k) + '" để sửa lại.\n\nGhi rõ lý do — lý do này vào nhật ký và không xóa được:');
    if (ly === null) return;
    if (!ly.trim()) { App.toast('Phải ghi lý do mới mở khóa được'); return; }
    /* Giữ lại chữ ký cũ chứ không xóa: hồ sơ từng được ký rồi mở ra sửa là việc
       phải nhìn thấy được, không phải việc để giấu đi. */
    o.kyCu = (o.kyCu || []).concat((o.chuKy || []).map(x => Object.assign({}, x, {boLuc: new Date().toISOString(), lyDo: ly.trim()})));
    o.chuKy = [];
    save();
    if (typeof Vet !== 'undefined')
      Vet.ghi('sua', 'Mở khóa ' + HoSo.ten(k) + ' — ' + (c.name || '') + ' · lý do: ' + ly.trim(),
        {tbl: 'customers', rid: c.id, khach: c.id});
    App.render(); this.hop(k);
    App.toast('Đã mở khóa — nhớ ký lại sau khi sửa xong');
  },

  /* ---------- Khối chữ ký in ra giấy ---------- */
  khoiIn(c, k){
    const o = this.oGiay(c, k);
    const ds = this.ds(o);
    if (!ds.length) return '';
    return `<div class="ky-in">
      <div class="ky-in-tieu">Ký, xác nhận điện tử</div>
      ${ds.map(x => `<div class="ky-in-dong">
        <b>${h(x.ten || '')}</b>${x.chucDanh ? ' — ' + h(x.chucDanh) : ''}
        ${x.vaiKy === 'nguoibenh' ? ' (người bệnh / người đại diện)' : ''}
        · ${h(this.gio(x.luc))}
        ${x.net ? `<br><img src="${x.net}" class="ky-in-anh">` : ''}
        <br><span class="ky-in-bam">Mã kiểm tra: ${h((x.bam || '').slice(0, 32))}</span></div>`).join('')}
      <div class="ky-in-chu">Bản điện tử được ký theo Thông tư 13/2025/TT-BYT và Điều 22 Luật Giao dịch điện tử 2023.</div>
    </div>`;
  },
};
