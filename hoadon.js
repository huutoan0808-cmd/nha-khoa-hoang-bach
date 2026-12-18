/* ============================================================
   Hoá đơn điện tử Viettel SInvoice
   App KHÔNG gọi thẳng Viettel: tài khoản Viettel đăng nhập được cả hệ thống hoá đơn
   của công ty, để trong app thì ai mở app cũng đọc ra. Nó nằm trong Script Properties
   của Apps Script "hoadon-viettel" (mỗi công ty một bản), app chỉ gọi sang kèm phiên
   đăng nhập Supabase để Apps Script biết ai đang xuất.

   Mã giao dịch gửi Viettel là id phiếu thu, nên bấm xuất hai lần (hoặc mạng rớt giữa
   chừng rồi bấm lại) vẫn chỉ ra MỘT hoá đơn — Apps Script tra theo mã đó trước khi tạo.

   Ký bằng USB token (Apps Script đặt KY=usb): bấm xuất chỉ đẩy hoá đơn NHÁP, phiếu ở
   trạng thái r.hdTT.tt = 'nhap' ("Chờ ký"), số tiền bị khoá. Cuối ngày cắm USB ký cả
   loạt trên web SInvoice, rồi bấm "Tra lại" — Viettel không báo số về, Apps Script tự
   tìm theo mã phiếu, không ra thì theo tổng tiền + tên người mua.
   ============================================================ */
const HD = {
  THUE: [[-2, 'Không chịu thuế'], [0, '0%'], [5, '5%'], [8, '8%'], [10, '10%']],

  cfg(){ return (db.clinic && db.clinic.hd) || {}; },
  mayChu(){ return String(this.cfg().url || '').trim(); },

  /* Hoá đơn THẬT (khoá phiếu): có mã giao dịch và không phải bản thử nghiệm.
     Bản giả lập cũ (trước v277) chỉ có no/code/date — không phải hoá đơn. */
  that(inv){ return !!(inv && inv.uuid && !inv.thuNghiem); },
  gia(inv){ return !!(inv && !inv.uuid); },
  choKy(r){ return !!r && !this.that(r.invoice) && !!r.hdTT && r.hdTT.tt === 'nhap'; },
  khoa(r){ return !!r && (this.that(r.invoice) || this.choKy(r)); },
  khoaChu(r){
    return this.that(r.invoice) ? '<span class="pill danger">Đã xuất HĐĐT ' + h(r.invoice.no) + '</span> — <b>số tiền khoá</b>, không huỷ phiếu được. Sai thì lập hoá đơn điều chỉnh/thay thế trên web SInvoice.'
      : '<span class="pill warn">HĐĐT nháp chờ ký</span> — <b>số tiền khoá</b>. Muốn sửa thì xoá nháp trên web SInvoice trước, rồi bấm "Bỏ nháp" ở bảng phiếu thu.';
  },

  maGD(r){
    if (/^[A-Za-z0-9_-]{6,60}$/.test(String(r.id || ''))) return r.id;
    if (!r.hdUuid) { r.hdUuid = uid(); r._up = Date.now(); }
    return r.hdUuid;
  },

  async goiMayChu(q){
    if (!Cloud.loggedIn()) return {ok: false, tt: 'loi', msg: 'Phải đăng nhập app mới xuất được hoá đơn.'};
    if (Cloud.session.expires_at && Date.now() > Cloud.session.expires_at - 120000) await Cloud.refresh();
    if (!Cloud.loggedIn()) return {ok: false, tt: 'loi', msg: 'Phiên đăng nhập đã hết — đăng nhập lại app.'};
    const ctrl = new AbortController();
    const to = setTimeout(() => ctrl.abort(), 60000);
    try {
      /* text/plain để trình duyệt khỏi hỏi CORS trước — Apps Script không trả lời được câu hỏi đó */
      const r = await fetch(this.mayChu(), {method: 'POST', body: JSON.stringify(Object.assign({jwt: Cloud.session.access_token}, q)),
        headers: {'Content-Type': 'text/plain;charset=utf-8'}, signal: ctrl.signal});
      const d = await r.json();
      return d && d.tt ? d : {ok: false, tt: 'cho', msg: 'Máy chủ hoá đơn trả lời lạ'};
    } catch(e){
      return {ok: false, tt: 'cho', msg: navigator.onLine === false ? 'Máy đang mất mạng'
        : 'Không gọi được máy chủ hoá đơn (' + (e.name === 'AbortError' ? 'quá lâu' : e.message) + ')'};
    } finally { clearTimeout(to); }
  },

  /* ---------- Dựng các dòng hàng từ phiếu thu ----------
     Phiếu thu thường trả cho vài món điều trị (mucIds) và có khi chỉ trả một phần.
     Hoá đơn phải đúng số tiền ĐÃ THU, nên rải số tiền phiếu theo tỷ lệ giá từng món;
     dòng cuối nhận phần lẻ cho tổng khớp từng đồng. */
  thueMacDinh(ten, dv){
    if (dv && dv.thue != null && this.THUE.some(x => x[0] === Number(dv.thue))) return Number(dv.thue);
    /* Dịch vụ y tế (khám, chữa răng) không chịu VAT. Tẩy trắng thuần thẩm mỹ thì chịu. */
    return /tẩy trắng|tay trang/i.test(ten || '') ? 8 : -2;
  },
  dongTu(r){
    if (r.banHang) {
      const b = r.banHang;
      return [{ten: b.ten || r.desc, dvt: b.unit || 'Cái', sl: Number(b.sl) || 1, tien: r.amount, thue: 8, hang: 1}];
    }
    const mon = (r.mucIds || []).map(id => (db.treatments || []).find(t => t.id === id)).filter(Boolean);
    if (!mon.length) return [{ten: r.desc || 'Dịch vụ nha khoa', dvt: 'Lần', sl: 1, tien: r.amount, thue: this.thueMacDinh(r.desc)}];
    const gia = mon.map(t => Math.max(0, Number(t.price) || 0));
    const tong = gia.reduce((s, x) => s + x, 0);
    const du = tong === r.amount;
    let con = r.amount;
    const ds = mon.map((t, i) => {
      const tien = i === mon.length - 1 ? con
        : Math.round(r.amount * (tong ? gia[i] / tong : 1 / mon.length));
      con -= tien;
      const dv = t.serviceId ? (db.services || []).find(s => s.id === t.serviceId) : null;
      return {ten: (t.name || 'Dịch vụ') + (t.tooth ? ' (R' + t.tooth + ')' : ''),
              dvt: 'Lần', sl: du ? (Number(t.sl) || 1) : 1, tien, thue: this.thueMacDinh(t.name, dv), svc: t.serviceId || ''};
    });
    return ds.filter(d => d.tien > 0);
  },

  /* ---------- Hộp xuất hoá đơn ---------- */
  mo(rid){
    if (!Perm.can('thu')) { App.toast('Bạn không có quyền xuất hoá đơn'); return; }
    const r = db.receipts.find(x => x.id === rid); if (!r) { App.toast('Không tìm thấy phiếu thu'); return; }
    if (!ptSong(r)) { App.toast('Phiếu đã huỷ — không xuất hoá đơn'); return; }
    if (this.that(r.invoice)) { App.toast('Phiếu này đã có hoá đơn ' + r.invoice.no); return; }
    if (this.choKy(r)) { App.toast('Phiếu này đã đẩy nháp, đang chờ ký USB — ký trên web SInvoice rồi bấm Tra lại'); return; }
    if (!this.mayChu()) {
      App.modal('Chưa nối hoá đơn điện tử', `
        <div class="note-block">Chưa khai <b>máy chủ hoá đơn</b> (Apps Script giữ tài khoản Viettel SInvoice).
          Cài theo <b>hoadon-viettel/HUONG-DAN.md</b>, rồi dán đường dẫn vào <b>Cài đặt → Hoá đơn điện tử</b>.</div>
        <div class="form-actions"><button class="btn" onclick="App.closeModal()">Đóng</button></div>`);
      return;
    }
    if (!(r.amount > 0)) { App.toast('Phiếu 0 đồng — không có gì để xuất hoá đơn'); return; }
    const c = custById(r.customerId) || {};
    const mua = r.hdMua || {ten: c.name || '', cty: '', mst: '', diaChi: c ? fullAddr(c) : '', email: c.email || '', dt: c.phone || ''};
    const dong = this.dongTu(r);
    this._dong = dong;
    const hang = dong.map((d, i) => `<tr>
      <td><input name="ten${i}" value="${h(d.ten)}" required></td>
      <td class="r num" style="white-space:nowrap">${d.sl > 1 ? d.sl + ' × ' : ''}${money(d.tien)}</td>
      <td><select name="thue${i}">${this.THUE.map(([v, t]) => `<option value="${v}"${v === d.thue ? ' selected' : ''}>${t}</option>`).join('')}</select></td>
    </tr>`).join('');
    App.modal('Xuất hoá đơn điện tử — ' + (r.no || ''), `
    <form class="form-grid" onsubmit="HD.gui(event,'${rid}')">
      <div class="note-block full">Phiếu <b>${h(r.no || '')}</b> ngày <b>${fmtD(r.date)}</b> ·
        <b>${money(r.amount)}</b> · ${h(r.method || '')}.
        ${this.cfg().usb ? `Ký bằng <b>USB token</b>: app đẩy hoá đơn <b>nháp</b> sang Viettel, chưa có số. Cuối ngày cắm USB
        ký cả loạt trên web SInvoice rồi bấm <b>Tra lại</b> ở phiếu. Đã đẩy nháp thì số tiền phiếu bị khoá.`
        : `Hoá đơn ký số và gửi cơ quan thuế ngay — <b>xuất rồi không sửa, không xoá được</b>,
        sai thì phải lập hoá đơn điều chỉnh/thay thế trên web SInvoice.`}</div>
      <div class="f"><label>Người mua (họ tên)</label><input name="ten" value="${h(mua.ten || '')}"></div>
      <div class="f"><label>Điện thoại</label><input name="dt" value="${h(mua.dt || '')}"></div>
      <div class="f full"><label>Tên đơn vị (nếu lấy hoá đơn công ty)</label><input name="cty" value="${h(mua.cty || '')}"></div>
      <div class="f"><label>Mã số thuế đơn vị</label><input name="mst" value="${h(mua.mst || '')}" inputmode="numeric" placeholder="để trống nếu cá nhân"></div>
      <div class="f"><label>Email nhận hoá đơn</label><input name="email" type="email" value="${h(mua.email || '')}"></div>
      <div class="f full"><label>Địa chỉ</label><input name="diaChi" value="${h(mua.diaChi || '')}"></div>
      <div class="full"><label>Dòng hàng — tổng khớp đúng số tiền phiếu</label>
        <div class="tbl-wrap"><table><thead><tr><th>Tên hàng hoá, dịch vụ</th><th class="r">Thành tiền (đã gồm thuế)</th><th style="width:150px">Thuế suất</th></tr></thead>
        <tbody>${hang}</tbody></table></div>
        <div class="combo-hint">Khám chữa răng là dịch vụ y tế: <b>không chịu thuế</b>. Tẩy trắng, hàng bán (bàn chải, kem…)
          chịu thuế — thuế suất chọn ở đây được nhớ cho lần sau.</div></div>
      <div class="form-actions full"><button type="button" class="btn" onclick="App.closeModal()">Huỷ</button>
        <span class="spacer"></span>
        <button class="btn primary">${this.cfg().usb ? 'Đẩy hoá đơn nháp' : 'Xuất hoá đơn'}</button></div>
    </form>`);
  },

  async gui(ev, rid){
    ev.preventDefault();
    const r = db.receipts.find(x => x.id === rid); if (!r) return;
    const d = Object.fromEntries(new FormData(ev.target).entries());
    const mua = {ten: (d.ten || '').trim(), cty: (d.cty || '').trim(), mst: (d.mst || '').replace(/\s/g, ''),
                 diaChi: (d.diaChi || '').trim(), email: (d.email || '').trim(), dt: (d.dt || '').trim()};
    if (!mua.ten && !mua.cty) { App.toast('Ghi tên người mua hoặc tên đơn vị'); return; }
    if (mua.mst && !/^\d{10}(-\d{3})?$|^\d{12}$/.test(mua.mst)) { App.toast('Mã số thuế phải 10 số (hoặc 10 số-3 số)'); return; }
    if (mua.mst && !mua.cty) { App.toast('Có mã số thuế thì phải ghi tên đơn vị'); return; }
    const dong = (this._dong || []).map((x, i) => ({ten: (d['ten' + i] || x.ten).trim(), dvt: x.dvt, sl: x.sl,
      tien: x.tien, thue: Number(d['thue' + i]), svc: x.svc}));
    if (!dong.length || dong.reduce((s, x) => s + x.tien, 0) !== r.amount) { App.toast('Dòng hàng không khớp số tiền phiếu — mở lại hộp xuất'); return; }
    if (!confirm((this.cfg().usb ? 'Đẩy hoá đơn NHÁP ' : 'Xuất hoá đơn ') + money(r.amount) + ' cho "' + (mua.cty || mua.ten) + '"?\n\n'
      + (this.cfg().usb ? 'Cuối ngày cắm USB ký trên web SInvoice rồi bấm Tra lại.' : 'Đã xuất thì không xoá được.'))) return;

    /* Nhớ thuế suất cho dịch vụ để lần sau khỏi chọn lại */
    dong.forEach(x => { if (!x.svc) return;
      const s = (db.services || []).find(y => y.id === x.svc);
      if (s && s.thue !== x.thue) { s.thue = x.thue; s._up = Date.now(); } });
    r.hdMua = mua;

    App.modal('Đang xuất hoá đơn ' + (r.no || ''), '<div class="note-block">Đang gửi Viettel SInvoice… (có khi mất 10–20 giây)</div>');
    const kq = await this.goiMayChu({a: 'xuat', hd: {uuid: this.maGD(r), phieu: r.no, ngay: r.date, mua,
      dong: dong.map(x => ({ten: x.ten, dvt: x.dvt, sl: x.sl, tien: x.tien, thue: x.thue})), ht: r.method}});
    this.ghi(r, kq);
    App.closeModal(); App.render();
    if (kq.tt === 'ok') App.toast((kq.cu ? 'Phiếu này đã có hoá đơn từ trước: ' : 'Đã xuất hoá đơn ') + r.invoice.no
      + (r.invoice.thuNghiem ? ' (THỬ NGHIỆM)' : '') + ' ✓');
    else if (kq.tt === 'nhap') {
      if (!this.cfg().usb) { db.clinic.hd = Object.assign({}, db.clinic.hd, {usb: true}); db.clinic._up = Date.now(); save(); App.render(); }
      App.toast('Đã đẩy hoá đơn nháp — chờ ký USB trên web SInvoice ✓'); }
    else this.baoLoi(kq);
  },

  /* Ghi kết quả vào phiếu. Lỗi/chờ cũng ghi, để bảng phiếu thu hiện ra cho người sau thấy. */
  ghi(r, kq){
    if (kq.tt === 'ok' && kq.inv) { r.invoice = kq.inv; delete r.hdTT; }
    else if (kq.tt === 'nhap' && !kq.nhap && this.choKy(r)) r.hdTT = Object.assign({}, r.hdTT, {msg: kq.msg || '', traLuc: new Date().toISOString()});
    else r.hdTT = Object.assign({tt: kq.tt, msg: kq.msg || '', luc: new Date().toISOString(), boi: Cloud.who ? Cloud.who() : ''},
      kq.tt === 'nhap' && kq.nhap ? {nhap: kq.nhap} : {});
    r._up = Date.now();
    save();
  },
  baoLoi(kq){
    App.modal(kq.tt === 'cho' ? 'Chưa rõ đã xuất được chưa' : 'Viettel không nhận hoá đơn', `
      <div class="note-block ${kq.tt === 'cho' ? '' : 'warn-block'}">${h(kq.msg || 'Lỗi không rõ')}</div>
      ${kq.tt === 'cho' ? `<p class="sub-line" style="margin-top:10px">Mạng hoặc Viettel trả lời chậm — hoá đơn
        <b>có thể đã được tạo</b>. Bấm <b>Tra lại</b> ở bảng phiếu thu sau ít phút; bấm xuất lại cũng không ra hoá đơn thứ hai.</p>` : ''}
      <div class="form-actions"><button class="btn" onclick="App.closeModal()">Đóng</button></div>`);
  },

  async traLai(rid){
    const r = db.receipts.find(x => x.id === rid); if (!r) return;
    App.toast('Đang tra Viettel…');
    const q = {a: 'tra', uuid: this.maGD(r)};
    const n = this.choKy(r) && r.hdTT.nhap;
    if (n) q.nhap = {tu: n.tu, tong: n.tong, ten: n.ten,
      bo: (db.receipts || []).filter(x => x.id !== r.id && this.that(x.invoice)).map(x => x.invoice.no)};
    const kq = await this.goiMayChu(q);
    if (kq.tt === 'nhap') { this.ghi(r, kq); App.render(); App.toast(kq.msg); return; }
    if (kq.tt === 'chua') {
      r.hdTT = {tt: 'loi', msg: 'Viettel chưa có hoá đơn cho phiếu này — xuất lại được.', luc: new Date().toISOString()};
      r._up = Date.now(); save(); App.render();
      App.toast('Viettel chưa có hoá đơn cho phiếu này — bấm Xuất HĐĐT lại');
      return;
    }
    this.ghi(r, kq); App.render();
    if (kq.tt === 'ok') App.toast('Đã có hoá đơn ' + r.invoice.no + ' ✓'); else this.baoLoi(kq);
  },

  async pdf(rid){
    const r = db.receipts.find(x => x.id === rid); if (!r || !r.invoice) return;
    /* Mở cửa sổ NGAY lúc bấm — đợi gọi máy chủ xong mới mở thì trình duyệt chặn popup */
    const w = window.open('', '_blank');
    if (w) w.document.write('<p style="font:16px sans-serif;padding:20px">Đang lấy hoá đơn ' + h(r.invoice.no) + ' từ Viettel…</p>');
    const kq = await this.goiMayChu({a: 'pdf', so: r.invoice.no});
    if (kq.tt !== 'ok' || !kq.pdf) { if (w) w.close(); this.baoLoi(kq); return; }
    const bin = atob(kq.pdf), u8 = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    const url = URL.createObjectURL(new Blob([u8], {type: 'application/pdf'}));
    if (w) w.location.href = url;
    else { const a = document.createElement('a'); a.href = url; a.download = kq.ten || (r.invoice.no + '.pdf'); a.click(); }
    setTimeout(() => URL.revokeObjectURL(url), 120000);
  },

  /* Gỡ số hoá đơn GIẢ (mô phỏng cũ hoặc chạy MOCK) để xuất thật được. Hoá đơn thật thì không. */
  go(rid){
    const r = db.receipts.find(x => x.id === rid); if (!r || !r.invoice) return;
    if (this.that(r.invoice)) { App.toast('Hoá đơn thật — không gỡ được, xử lý trên web SInvoice'); return; }
    if (!confirm('Gỡ số hoá đơn ' + (r.invoice.no || '') + ' khỏi phiếu ' + (r.no || '') + '?\n\n'
      + 'Đây là số ' + (this.gia(r.invoice) ? 'giả lập của bản cũ' : 'THỬ NGHIỆM') + ', chưa phải hoá đơn thật.')) return;
    r.invoice = null; delete r.hdTT; r._up = Date.now();
    save(); App.render(); App.toast('Đã gỡ — phiếu xuất hoá đơn thật được');
  },

  /* Nháp đã xoá trên web SInvoice (để sửa phiếu) thì gỡ trạng thái chờ ký trong app */
  boNhap(rid){
    const r = db.receipts.find(x => x.id === rid); if (!this.choKy(r)) return;
    if (!confirm('Bỏ trạng thái "Chờ ký" của phiếu ' + (r.no || '') + '?\n\nCHỈ bấm khi đã XOÁ hoá đơn nháp này trên web SInvoice. '
      + 'Nếu nháp vẫn còn mà lỡ ký, phiếu sẽ không nhận được số hoá đơn.')) return;
    delete r.hdTT; r._up = Date.now();
    save(); App.render(); App.toast('Đã bỏ nháp — phiếu sửa được, xuất lại được');
  },

  /* Ô "Hoá đơn" trong bảng phiếu thu */
  o(r){
    const inv = r.invoice, quyen = Perm.can('thu');
    if (inv && this.gia(inv)) return `<span class="pill mutedp">số giả lập</span><br><span class="rx-code num">${h(inv.no || '')}</span>${
      quyen ? `<br><button class="btn small" onclick="HD.go('${r.id}')">Gỡ</button>` : ''}`;
    if (inv) return `<span class="pill ${inv.thuNghiem ? 'warn' : 'ok'}">${inv.thuNghiem ? 'Thử nghiệm' : 'Đã xuất'}</span>
      <br><span class="rx-code num">${h(inv.kyHieu || '')} ${h(inv.no || '')}${inv.code ? ' · tra cứu ' + h(inv.code) : ''}</span>
      <br><button class="btn small" onclick="HD.pdf('${r.id}')">PDF</button>${
      inv.thuNghiem && quyen ? ` <button class="btn small" onclick="HD.go('${r.id}')">Gỡ</button>` : ''}`;
    if (!ptSong(r) || !quyen) return '';
    const tt = r.hdTT;
    if (tt && tt.tt === 'nhap') return `<span class="pill warn" title="${h(tt.msg)}">Chờ ký</span><br>
      <button class="btn small" onclick="HD.traLai('${r.id}')">Tra lại</button> <button class="btn small" onclick="HD.boNhap('${r.id}')">Bỏ nháp</button>`;
    if (tt && tt.tt === 'cho') return `<span class="pill warn" title="${h(tt.msg)}">Chưa rõ</span><br>
      <button class="btn small" onclick="HD.traLai('${r.id}')">Tra lại</button>`;
    return `${tt ? `<span class="pill danger" title="${h(tt.msg)}">Lỗi</span><br>` : ''}<button class="btn small" onclick="HD.mo('${r.id}')">Xuất HĐĐT</button>`;
  },

  /* ---------- Cài đặt ---------- */
  moTa(){
    if (!this.mayChu()) return 'Chưa khai — chưa xuất được hoá đơn. Cài Apps Script theo hoadon-viettel/HUONG-DAN.md';
    const cho = (db.receipts || []).filter(r => !r.invoice && r.hdTT && r.hdTT.tt === 'cho' && ptSong(r)).length;
    const nhap = (db.receipts || []).filter(r => this.choKy(r) && ptSong(r)).length;
    return 'Đã khai Apps Script' + (this.cfg().usb ? ' · ký bằng USB token' : '')
      + (nhap ? ` · <span class="pill warn">${nhap} hoá đơn nháp chờ ký USB</span>` : '')
      + (cho ? ` · <span class="pill warn">${cho} phiếu chưa rõ — bấm Tra lại</span>` : '');
  },
  hopCaiDat(){
    App.modal('Hoá đơn điện tử Viettel', `
    <form onsubmit="HD.luuCaiDat(event)">
      <div class="f full"><label>Máy chủ hoá đơn (Apps Script)</label>
        <input name="url" value="${h(this.mayChu())}" placeholder="https://script.google.com/macros/s/…/exec">
        <div class="combo-hint">Đường dẫn <b>/exec</b> của Apps Script <b>hoadon-viettel</b> của <b>đúng công ty này</b>
          (MST ${h(CFG('taxCode', '') || 'chưa khai')}). Thời Đại và Gò Quao là hai công ty — mỗi bên một Apps Script riêng.</div></div>
      <div class="note-block full">Tài khoản và mật khẩu Viettel SInvoice <b>không khai ở đây</b> — nằm trong
        Script Properties của Apps Script. App chỉ gọi sang kèm phiên đăng nhập.</div>
      <div class="form-actions full"><button type="button" class="btn" onclick="App.closeModal()">Huỷ</button>
        <button class="btn primary">Lưu</button></div>
    </form>`);
  },
  luuCaiDat(ev){
    ev.preventDefault();
    const url = String(new FormData(ev.target).get('url') || '').trim();
    if (url && !/^https:\/\/script\.google\.com\/macros\/s\/[^/]+\/exec$/.test(url)) {
      App.toast('Đường dẫn phải dạng https://script.google.com/macros/s/…/exec'); return; }
    db.clinic.hd = Object.assign({}, db.clinic.hd, {url});
    db.clinic._up = Date.now();
    save(); App.closeModal(); App.render();
    App.toast(url ? 'Đã lưu — bấm Thử kết nối' : 'Đã tắt hoá đơn điện tử');
  },
  async thuKetNoi(){
    if (!this.mayChu()) return;
    App.modal('Thử kết nối hoá đơn', '<div class="note-block">Đang hỏi Apps Script và đăng nhập thử Viettel…</div>');
    let tt = null;
    try { tt = await (await fetch(this.mayChu())).json(); } catch(e){}
    const kq = await this.goiMayChu({a: 'thu'});
    const mstApp = String(CFG('taxCode', '') || '');
    const lech = tt && tt.mst && mstApp && tt.mst !== mstApp;
    /* Nhớ cách ký của Apps Script để hộp xuất nói đúng (đẩy nháp hay phát hành ngay) */
    if (tt && tt.ok && !!tt.usb !== !!this.cfg().usb) {
      db.clinic.hd = Object.assign({}, db.clinic.hd, {usb: !!tt.usb}); db.clinic._up = Date.now(); save(); App.render(); }
    App.modal('Thử kết nối hoá đơn', `
      ${tt ? `<div class="note-block${lech ? ' warn-block' : ''}">Apps Script của <b>${h(tt.ten || '')}</b> · MST <b>${h(tt.mst || '')}</b>
        · mẫu ${h(tt.mau || '')} ký hiệu ${h(tt.kyHieu || '')}${tt.thuNghiem ? ' · <b>đang chạy THỬ NGHIỆM</b>' : ''}
        · ${tt.usb ? '<b>ký bằng USB token</b> (app đẩy nháp, ký cả loạt trên web SInvoice)' : 'ký tự động trên máy chủ Viettel'}
        ${lech ? `<br><b>MST khác với công ty trong app (${h(mstApp)}) — dán nhầm đường dẫn của công ty kia!</b>` : ''}</div>` : ''}
      <div class="note-block ${kq.tt === 'ok' ? '' : 'warn-block'}" style="margin-top:8px">${kq.tt === 'ok' ? '✓ ' : '✕ '}${h(kq.msg || '')}</div>
      <div class="form-actions"><button class="btn" onclick="App.closeModal()">Đóng</button></div>`);
  },
};
