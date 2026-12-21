/* ---------- Quét mã QR trên căn cước (CCCD gắn chip) ----------
   Mã QR mặt trước CCCD là một chuỗi ngăn bằng dấu |:
     số CCCD | số CMND cũ | Họ tên | ngày sinh DDMMYYYY | giới tính | địa chỉ thường trú | ngày cấp DDMMYYYY
   Địa chỉ in trên thẻ cấp trước 01/07/2025 còn ba cấp ("Ấp X, Xã Y, Huyện Z, Kiên Giang");
   thẻ cấp sau ghi hai cấp ("Ấp X, Xã Y, An Giang"). Thẻ cũ vẫn còn hạn nên phải đọc được cả hai.

   Đọc được bằng hai cách, cùng chạy trong form khách:
   - camera (điện thoại, máy tính bảng, webcam máy tính): dùng BarcodeDetector có sẵn của trình duyệt
     nếu có (Chrome Android), không thì nạp jsqr.js (thư viện jsQR 1.4.0, Apache-2.0) lúc cần.
     Chrome trên Windows và Safari iPhone KHÔNG có BarcodeDetector — v288 trở về trước nút quét
     ở đó chỉ hiện dòng "không hỗ trợ";
   - máy quét mã cầm tay cắm USB: máy "gõ" cả chuỗi vào ô nhập rồi bấm Enter.
   Không mở modal riêng vì App.modal thay luôn form đang nhập dở. */
const CCCD = {
  /* Tỉnh cũ (trước sáp nhập 01/07/2025) → tỉnh mới. Tỉnh giữ nguyên tên thì không cần liệt kê. */
  TINH_GOP: {
    'ha giang': 'Tuyên Quang', 'yen bai': 'Lào Cai', 'bac kan': 'Thái Nguyên',
    'vinh phuc': 'Phú Thọ', 'hoa binh': 'Phú Thọ', 'bac giang': 'Bắc Ninh',
    'thai binh': 'Hưng Yên', 'hai duong': 'Hải Phòng', 'ha nam': 'Ninh Bình', 'nam dinh': 'Ninh Bình',
    'quang binh': 'Quảng Trị', 'quang nam': 'Đà Nẵng', 'kon tum': 'Quảng Ngãi', 'binh dinh': 'Gia Lai',
    'ninh thuan': 'Khánh Hòa', 'dak nong': 'Lâm Đồng', 'binh thuan': 'Lâm Đồng', 'phu yen': 'Đắk Lắk',
    'binh duong': 'Hồ Chí Minh', 'ba ria vung tau': 'Hồ Chí Minh', 'binh phuoc': 'Đồng Nai',
    'long an': 'Tây Ninh', 'soc trang': 'Cần Thơ', 'hau giang': 'Cần Thơ',
    'ben tre': 'Vĩnh Long', 'tra vinh': 'Vĩnh Long', 'tien giang': 'Đồng Tháp',
    'bac lieu': 'Cà Mau', 'kien giang': 'An Giang', 'thua thien hue': 'Huế',
  },
  norm(s){
    return String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd').replace(/[^a-z0-9]+/g, ' ').trim();
  },
  /* "Tỉnh Kiên Giang" / "TP. Hồ Chí Minh" → "kien giang" / "ho chi minh" */
  normTinh(s){ return this.norm(s).replace(/^(tinh|thanh pho|tp)\s+/, ''); },
  dsTinh(){ return typeof PROVINCES !== 'undefined' ? PROVINCES : []; },
  /* Trả về {tinh: tên tỉnh mới đúng như danh sách, doi: true nếu là tỉnh cũ đã gộp} */
  timTinh(s){
    const n = this.normTinh(s);
    if (!n) return null;
    const moi = this.dsTinh().find(p => this.normTinh(p) === n);
    if (moi) return {tinh: moi, doi: false};
    if (this.TINH_GOP[n]) return {tinh: this.TINH_GOP[n], doi: true};
    return null;
  },
  ddmmyyyy(s){
    const m = String(s || '').trim().match(/^(\d{2})\/?(\d{2})\/?(\d{4})$/);
    if (!m) return '';
    const d = +m[1], mo = +m[2], y = +m[3];
    if (d < 1 || d > 31 || mo < 1 || mo > 12 || y < 1900 || y > 2100) return '';
    return m[3] + '-' + m[2] + '-' + m[1];
  },

  /* Tách địa chỉ thường trú thành {province, ward, street, oldAddr, ghiChu}.
     oldAddr chỉ có khi địa chỉ trên thẻ là địa chỉ cũ — giữ nguyên chuỗi gốc để lễ tân đối chiếu. */
  tachDiaChi(raw){
    const goc = String(raw || '').replace(/\s+/g, ' ').trim();
    const kq = {province: '', ward: '', street: '', oldAddr: '', ghiChu: ''};
    if (!goc) return kq;
    const parts = goc.split(',').map(x => x.trim()).filter(Boolean);
    const LA_XA = /^(phường|xã|thị trấn|đặc khu)\s+/i;
    const LA_HUYEN = /^(huyện|quận|thị xã|thành phố|tp\.?)\s+/i;
    const iXa = parts.findIndex(p => LA_XA.test(p));
    const cuoi = parts.length > 1 ? parts[parts.length - 1] : '';
    const t = this.timTinh(cuoi);
    const coHuyen = parts.slice(iXa < 0 ? 0 : iXa + 1, -1).some(p => LA_HUYEN.test(p));
    /* Phần trước phường/xã là số nhà, đường, ấp. Không thấy phường/xã thì lấy hết phần
       trước tỉnh, bỏ các phần cấp huyện. */
    const truoc = iXa >= 0 ? parts.slice(0, iXa) : parts.slice(0, t ? -1 : parts.length).filter(p => !LA_HUYEN.test(p));
    kq.street = truoc.join(', ');
    if (t) kq.province = t.tinh;
    const xa = iXa >= 0 ? parts[iXa] : '';
    const laCu = coHuyen || (t && t.doi) || !t;
    if (!laCu) {
      /* Địa chỉ mới: lấy đúng cách viết trong danh sách phường/xã nếu khớp */
      const ds = (typeof WARDS !== 'undefined' && WARDS[kq.province]) || [];
      kq.ward = ds.find(w => this.norm(w) === this.norm(xa)) || xa;
      return kq;
    }
    kq.oldAddr = goc;
    /* Địa chỉ cũ thuộc An Giang mới (Kiên Giang, An Giang cũ): dùng bảng quy đổi sẵn có */
    if (kq.province === 'An Giang' && xa && typeof Importer !== 'undefined') {
      const r = Importer.convertAddr(parts.slice(iXa).join(', '));
      if (['sẵn-đúng', 'quy-đổi', 'khớp-tên'].includes(r.kind)) kq.ward = r.ward;
    }
    kq.ghiChu = 'Thẻ còn ghi địa chỉ cũ' + (kq.ward ? ' — đã đổi sang ' + kq.ward + ', ' + kq.province + ', anh/chị xem lại cho chắc.'
      : (kq.province ? ' — chưa tự đổi được phường/xã, hãy chọn phường/xã mới của ' + kq.province + '.'
        : ' — không nhận ra tỉnh, hãy chọn tỉnh và phường/xã bằng tay.'));
    return kq;
  },

  /* Chuỗi QR → hồ sơ. Sai định dạng thì trả {loi: '...'} chứ không ném lỗi. */
  parse(raw){
    const s = String(raw || '').replace(/[\r\n]+/g, '').trim();
    if (!s) return {loi: 'Chưa có dữ liệu.'};
    const p = s.split('|').map(x => x.trim());
    if (p.length < 6) return {loi: 'Đây không phải mã QR trên căn cước (thiếu trường).'};
    const so = p[0].replace(/\s/g, '');
    if (!/^(\d{12}|\d{9})$/.test(so)) return {loi: 'Số căn cước trong mã không hợp lệ: ' + p[0]};
    const ten = p[2].replace(/\s+/g, ' ').trim();
    if (!ten) return {loi: 'Mã QR không có họ tên.'};
    const gt = this.norm(p[4]);
    const dc = this.tachDiaChi(p[5]);
    return {
      cccd: so,
      cmnd: p[1] || '',
      name: ten.toLocaleUpperCase('vi'),
      dob: this.ddmmyyyy(p[3]),
      gender: gt === 'nam' ? 'Nam' : gt === 'nu' ? 'Nữ' : '',
      diaChiGoc: p[5] || '',
      ngayCap: this.ddmmyyyy(p[6]),
      province: dc.province, ward: dc.ward, street: dc.street, oldAddr: dc.oldAddr, ghiChu: dc.ghiChu,
    };
  },

  /* ---------- Giao diện trong form khách ---------- */
  khung(id){
    return `<div class="f full" id="cccdBox">
      <button type="button" class="btn" onclick="CCCD.mo('${id || ''}')">📷 Quét mã QR trên căn cước</button>
      <span class="combo-hint" style="margin-left:6px">Tự điền họ tên, ngày sinh, giới tính, địa chỉ, số CCCD.</span>
      <div id="cccdKhung" style="display:none;margin-top:8px">
        <video id="cccdVideo" playsinline muted style="display:none;width:100%;max-width:420px;border-radius:8px;background:#000"></video>
        <input id="cccdNhap" autocomplete="off" placeholder="Hoặc bấm vào đây rồi quét bằng máy quét cầm tay / dán chuỗi mã QR"
          onkeydown="if(event.key==='Enter'){event.preventDefault();CCCD.apDung(this.value,'${id || ''}')}" style="margin-top:6px">
        <div style="margin-top:6px;display:flex;gap:6px;flex-wrap:wrap">
          <button type="button" class="btn" onclick="CCCD.apDung(document.getElementById('cccdNhap').value,'${id || ''}')">Điền vào hồ sơ</button>
          <button type="button" class="btn" onclick="CCCD.dong()">Đóng</button>
        </div>
      </div>
      <div id="cccdMsg" class="combo-hint"></div>
    </div>`;
  },
  bao(html){ const o = document.getElementById('cccdMsg'); if (o) o.innerHTML = html; },
  async mo(id){
    const k = document.getElementById('cccdKhung'); if (!k) return;
    k.style.display = '';
    const nhap = document.getElementById('cccdNhap');
    /* Máy cảm ứng thì không đặt con trỏ vào ô nhập, kẻo bàn phím ảo bật lên che camera */
    if (nhap) { nhap.value = ''; if (!matchMedia('(pointer: coarse)').matches) nhap.focus(); }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      this.bao('Trình duyệt này không cho mở camera. Dùng máy quét cầm tay quét vào ô trên, hoặc dán chuỗi mã vào.');
      return;
    }
    this.dung();
    try {
      this.bao('Đang mở camera…');
      const doc = await this.boDoc();
      this.stream = await navigator.mediaDevices.getUserMedia({video: {facingMode: 'environment', width: {ideal: 1920}, height: {ideal: 1080}}});
      const v = document.getElementById('cccdVideo');
      if (!v) { this.dung(); return; }
      v.style.display = ''; v.srcObject = this.stream; await v.play();
      this.bao('Đưa mã QR góc trên bên phải mặt trước căn cước vào giữa khung, giữ yên 1–2 giây.');
      let ban = false;
      this.timer = setInterval(async () => {
        /* Form bị đóng hoặc thay bằng màn khác thì tắt camera, kẻo đèn camera sáng mãi */
        if (!document.body.contains(v)) { this.dung(); return; }
        if (ban) return;
        ban = true;
        try {
          const raw = await doc(v);
          if (raw) {
            const r = this.parse(raw);
            if (r.loi) this.bao('⚠ ' + h(r.loi) + ' Hãy quét mã QR trên căn cước.');
            else { this.dung(); this.apDung(raw, id); }
          }
        } catch (e) { /* khung hình chưa sẵn sàng — thử lại lượt sau */ }
        ban = false;
      }, 350);
    } catch (e) {
      this.dung();
      this.bao('Không mở được camera (' + h(e.name || e.message || e) + '). Hãy cho phép camera, hoặc dùng máy quét cầm tay quét vào ô trên.');
    }
  },
  /* Trả về hàm đọc(video) → chuỗi QR ('' nếu chưa thấy). */
  async boDoc(){
    if ('BarcodeDetector' in window) {
      try {
        const f = await BarcodeDetector.getSupportedFormats();
        if (f.includes('qr_code')) {
          const det = new BarcodeDetector({formats: ['qr_code']});
          return async v => { const c = await det.detect(v); return c.length ? (c[0].rawValue || '') : ''; };
        }
      } catch (e) { /* rơi xuống jsQR */ }
    }
    await this.napJsQR();
    const cv = document.createElement('canvas');
    const ctx = cv.getContext('2d', {willReadFrequently: true});
    const td = new TextDecoder('utf-8');
    return async v => {
      const w = v.videoWidth, hh = v.videoHeight;
      if (!w || !hh) return '';
      /* Chỉ cắt phần giữa khung (người dùng đưa mã vào giữa) và giữ độ phân giải gốc:
         mã QR trên CCCD dày đặc, thu nhỏ ảnh là jsQR không đọc ra. */
      const c = Math.min(w, hh, 1000), x = (w - c) / 2, y = (hh - c) / 2;
      cv.width = c; cv.height = c;
      ctx.drawImage(v, x, y, c, c, 0, 0, c, c);
      const img = ctx.getImageData(0, 0, c, c);
      const r = jsQR(img.data, c, c, {inversionAttempts: 'dontInvert'});
      if (!r) return '';
      /* Tự giải UTF-8 từ byte thô để giữ đúng dấu tiếng Việt */
      try { return td.decode(new Uint8Array(r.binaryData)); } catch (e) { return r.data || ''; }
    };
  },
  napJsQR(){
    if (window.jsQR) return Promise.resolve();
    if (!this._napJsQR) this._napJsQR = new Promise((ok, loi) => {
      const s = document.createElement('script');
      s.src = 'jsqr.js?v=1.4.0'; s.onload = () => ok();
      s.onerror = () => { this._napJsQR = null; loi(new Error('không tải được bộ đọc QR — kiểm tra mạng')); };
      document.head.appendChild(s);
    });
    return this._napJsQR;
  },
  dung(){
    clearInterval(this.timer); this.timer = null;
    if (this.stream) { this.stream.getTracks().forEach(t => t.stop()); this.stream = null; }
    const v = document.getElementById('cccdVideo');
    if (v) { v.srcObject = null; v.style.display = 'none'; }
  },
  dong(){
    this.dung();
    const k = document.getElementById('cccdKhung'); if (k) k.style.display = 'none';
    this.bao('');
  },

  /* Điền vào form. Ô trống thì điền luôn; ô đã có chữ khác thì hỏi một lần trước khi ghi đè. */
  apDung(raw, id){
    const fm = document.getElementById('custForm'); if (!fm) return;
    const r = this.parse(raw);
    if (r.loi) { this.bao('⚠ ' + h(r.loi)); return; }
    const moi = !id;
    const viec = [];   // {ten, cu, moi, lam()}
    const them = (ten, cu, gt, lam, macDinh) => {
      if (!gt) return;
      if (this.norm(cu) === this.norm(gt)) return;
      viec.push({ten, cu, gt, lam: () => lam(gt), hoi: !!String(cu || '').trim() && !macDinh});
    };
    const o = n => fm.elements[n];
    const dat = n => v => { if (o(n)) o(n).value = v; };
    them('Họ tên', o('name') && o('name').value, r.name, dat('name'));
    them('Ngày sinh', o('dob') && o('dob').value, r.dob, dat('dob'));
    /* Giới tính luôn có sẵn "Nam" trong form mới — đó là mặc định, không phải dữ liệu */
    them('Giới tính', o('gender') && o('gender').value, r.gender, dat('gender'), moi);
    them('Số CCCD', o('cccd') && o('cccd').value, r.cccd, dat('cccd'));
    /* Tỉnh + phường/xã + số nhà đi chung một cụm. Form mới điền sẵn tỉnh mặc định, nên
       khi phường/xã còn trống thì coi cả cụm là trống. */
    const pv = Combo.el('cbProvince'), wd = Combo.el('cbWard');
    const cuDc = [wd && wd.inp.value, o('street') && o('street').value].filter(x => String(x || '').trim()).join(', ');
    const dcMoi = [r.street, r.ward, r.province].filter(Boolean).join(', ');
    const cuDcDu = [o('street') && o('street').value, wd && wd.inp.value, pv && pv.inp.value].filter(x => String(x || '').trim()).join(', ');
    if (dcMoi && this.norm(cuDcDu) !== this.norm(dcMoi)) {
      viec.push({ten: 'Địa chỉ', cu: cuDcDu, gt: dcMoi + (r.oldAddr ? ' (trước: ' + r.oldAddr + ')' : ''), hoi: !!cuDc,
        lam: () => {
          if (pv && r.province) { pv.inp.value = r.province; Combo.setOpts('cbWard', WARDS[r.province] || []); }
          if (wd) wd.inp.value = r.ward || '';
          if (o('street')) o('street').value = r.street || '';
          this.datDiaChiCu(fm, r.oldAddr);
        }});
    }
    const hoi = viec.filter(x => x.hoi);
    let ghiDe = true;
    if (hoi.length) {
      ghiDe = confirm('Hồ sơ đang có thông tin khác với căn cước:\n\n'
        + hoi.map(x => '• ' + x.ten + ': "' + x.cu + '" → "' + x.gt + '"').join('\n')
        + '\n\nBấm OK để thay bằng thông tin trên căn cước, Hủy để giữ như cũ (chỉ điền các ô đang trống).');
    }
    const lam = viec.filter(x => !x.hoi || ghiDe);
    lam.forEach(x => x.lam());
    if (typeof Cust !== 'undefined') Cust.doTrung(id);
    /* Cùng số CCCD với khách khác thì gần như chắc là một người — nhắc ngay */
    const trung = (typeof db !== 'undefined' ? db.customers || [] : [])
      .find(c => c.id !== id && String(c.cccd || '').replace(/\s/g, '') === r.cccd);
    const nhap = document.getElementById('cccdNhap'); if (nhap) nhap.value = '';
    const k = document.getElementById('cccdKhung'); if (k) k.style.display = 'none';
    this.bao((trung ? `<div class="note-block" style="background:var(--danger-soft);color:var(--danger)">
        <b>Số CCCD ${h(r.cccd)} đã thuộc hồ sơ ${h(trung.name || '')}${trung.code ? ' (' + h(trung.code) + ')' : ''}.</b>
        <button type="button" class="link-btn" onclick="App.closeModal();Cust.pick('${trung.id}')">mở hồ sơ này</button></div>` : '')
      + '✓ Đã đọc căn cước của <b>' + h(r.name) + '</b>'
      + (lam.length ? ' — điền ' + lam.map(x => x.ten.toLowerCase()).join(', ') + '.' : ' — hồ sơ đã khớp sẵn, không phải sửa gì.')
      + (r.ghiChu ? '<br>⚠ ' + h(r.ghiChu) : '')
      + ' Nhớ hỏi thêm số điện thoại.');
  },
  /* Ô "Địa chỉ cũ" chỉ được vẽ khi hồ sơ đã có sẵn — quét ra địa chỉ cũ thì tự chèn vào */
  datDiaChiCu(fm, v){
    let inp = fm.elements.oldAddr;
    if (!inp) {
      if (!v) return;
      const st = fm.elements.street; if (!st) return;
      const div = document.createElement('div');
      div.className = 'f full';
      div.innerHTML = `<label>Địa chỉ cũ (theo căn cước, trước sáp nhập)</label><input name="oldAddr">
        <div class="combo-hint">Hiện trong ngoặc sau địa chỉ mới. Xác nhận đúng rồi thì xóa trống ô này.</div>`;
      st.closest('.f').after(div);
      inp = div.querySelector('input');
    }
    inp.value = v || '';
  },
};
