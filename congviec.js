/* ================= PHÂN CÔNG VIỆC — BÁO CÁO CUỐI NGÀY — THÔNG BÁO =================
   Ba thứ gắn liền nhau nên để chung một chỗ:

   1. Quản lý (và bác sĩ) giao việc cho từng người, có hạn và mức ưu tiên. Việc lặp
      hằng ngày hoặc hằng tuần thì đặt một lần, mỗi ngày phần mềm tự sinh ra bản của
      ngày đó — khỏi phải giao lại mỗi sáng.
   2. Cuối ngày mỗi người gửi một báo cáo: tick những việc đã xong, ghi việc còn
      vướng và đề xuất. Danh sách việc trong báo cáo lấy thẳng từ việc được giao,
      không phải gõ lại.
   3. Quản lý nhận thông báo: ai gửi báo cáo, ai làm xong việc, việc nào quá hạn, và
      cuối ngày ai chưa gửi.

   Thông báo nằm TRONG phần mềm (chuông ở góc trên), không phải tin nhắn điện thoại.
   Muốn đẩy thông báo ra ngoài thì phải có máy chủ riêng gửi đi, mà phần mềm này là
   trang tĩnh cộng với Supabase nên chưa làm được. Chuông đồng bộ giữa các máy như
   mọi dữ liệu khác, nên quản lý mở máy nào cũng thấy. */
'use strict';

const CV_TT = ['Chưa làm', 'Đang làm', 'Xong'];
const CV_UT = ['Thường', 'Gấp'];
const CV_LAP = [['', 'Không lặp'], ['ngay', 'Mỗi ngày'], ['tuan', 'Mỗi tuần']];

const CV = {
  /* ---------- Tiện ích ---------- */
  ds(){ return db.congViec || (db.congViec = []); },
  bc(){ return db.baoCao || (db.baoCao = []); },
  tb(){ return db.thongBao || (db.thongBao = []); },
  toi(){ const s = Att.myStaff(); return s ? s.id : ''; },
  ten(id){ const s = staffById(id); return s ? s.name : '—'; },
  laQL(){ return Perm.can('baocaoall'); },
  /* Xem báo cáo cuối ngày của CẢ phòng khám. Rộng hơn laQL() một chút: lễ tân cần
     thấy để đối chiếu sổ tiền cuối ca, nhưng vẫn không được giao việc hay duyệt nghỉ. */
  xemBCNgay(){ return Perm.can('baocaoall') || Perm.can('baocaongay'); },

  gio(iso){
    const d = new Date(iso); if (isNaN(d)) return '';
    const p = n => String(n).padStart(2, '0');
    return p(d.getHours()) + ':' + p(d.getMinutes()) + ' ' + p(d.getDate()) + '/' + p(d.getMonth() + 1);
  },

  /* ---------- Việc lặp: mỗi ngày tự sinh bản của ngày đó ---------- */
  sinhHomNay(){
    const T = todayISO(), thu = new Date(T + 'T00:00').getDay();
    let them = 0;
    this.ds().filter(x => x.lap && !x.goc).forEach(mau => {
      if (mau.lap === 'tuan' && mau.thu != null && +mau.thu !== thu) return;
      const co = this.ds().some(x => x.goc === mau.id && x.ngay === T);
      if (co) return;
      this.ds().push({
        id: uid(), goc: mau.id, ngay: T,
        tieuDe: mau.tieuDe, moTa: mau.moTa, giaoCho: mau.giaoCho, nguoiGiao: mau.nguoiGiao,
        han: T, uuTien: mau.uuTien, lap: '', trangThai: 'Chưa làm', ghiChu: '', _up: Date.now(),
      });
      them++;
    });
    if (them) { try { save(); } catch(e){} }
    return them;
  },

  /* Việc thật của một người trong ngày — bỏ qua các bản mẫu lặp */
  cuaNguoi(sid, ngay){
    const T = ngay || todayISO();
    return this.ds().filter(x => !x.lap && x.giaoCho === sid &&
      (x.ngay === T || (!x.ngay && (!x.han || x.han <= T) && x.trangThai !== 'Xong') ||
       (x.han === T)));
  },
  /* Việc phải báo cáo trong ngày = việc của hôm nay CỘNG việc quá hạn còn treo.
     Bỏ việc quá hạn ra khỏi báo cáo là giấu đúng thứ quản lý cần thấy nhất. */
  viecTrongNgay(sid, ngay){
    const T = ngay || todayISO();
    const ds = (T === todayISO() ? this.quaHan(sid) : []).concat(this.cuaNguoi(sid, T));
    const co = {};
    return ds.filter(v => co[v.id] ? false : (co[v.id] = true));
  },
  quaHan(sid){
    const T = todayISO();
    return this.ds().filter(x => !x.lap && x.trangThai !== 'Xong' && x.han && x.han < T &&
      (!sid || x.giaoCho === sid));
  },

  /* ---------- Thông báo ---------- */
  /* ref: mã của thứ cần xử lý (đơn nghỉ, việc, báo cáo, ngày chấm công) — bấm thông báo thì mở đúng nó */
  bao(choAi, loai, noiDung, ref){
    if (!choAi) return;
    this.tb().push({id: uid(), choAi, loai, noiDung, ref: ref || '', tuAi: this.toi(),
      luc: new Date().toISOString(), daDoc: false, _up: Date.now()});
  },
  baoQuanLy(loai, noiDung, ref){
    db.staff.filter(s => s.active !== false && Perm.rolesOf(s).includes('quanly'))
      .forEach(s => { if (s.id !== this.toi()) this.bao(s.id, loai, noiDung, ref); });
  },
  chuaDoc(){
    const me = this.toi();
    return me ? this.tb().filter(x => x.choAi === me && !x.daDoc) : [];
  },
  veChuong(){
    const n = this.chuaDoc().length;
    const nut = document.getElementById('cvChuong');
    if (!nut) return;
    nut.style.display = this.toi() ? '' : 'none';
    const d = nut.querySelector('.dot');
    if (d) { d.style.display = n ? '' : 'none'; d.textContent = n > 9 ? '9+' : String(n || ''); }
    nut.title = n ? n + ' thông báo chưa đọc' : 'Thông báo';
  },
  hopThongBao(){
    const me = this.toi();
    if (!me) { App.toast('Chưa đăng nhập nên chưa có thông báo'); return; }
    const ds = this.tb().filter(x => x.choAi === me).sort((a, b) => (a.luc < b.luc ? 1 : -1)).slice(0, 80);
    App.modal('Thông báo', `
      ${ds.length ? '<div class="sub-line" style="margin-bottom:8px">Bấm vào thông báo để đi tới chỗ cần xử lý.</div>'
        : '<div class="note-block">Chưa có thông báo nào.</div>'}
      ${ds.map(x => `<div class="ho-so-file ${x.daDoc ? '' : 'da-dien'}" style="cursor:pointer" onclick="CV.moThongBao('${x.id}')">
        <div class="hsf-than"><div class="hsf-dau">
          <b>${h(x.noiDung)}</b>${x.daDoc ? '' : '<span class="pill warn">Mới</span>'}</div>
          <div class="hsf-mo">${h(this.gio(x.luc))}${x.tuAi ? ' · ' + h(this.ten(x.tuAi)) : ''}</div></div>
        <div class="hsf-nut"><button class="btn small" title="Xoá thông báo này"
          onclick="event.stopPropagation();CV.xoaTB('${x.id}')">✕</button></div></div>`).join('')}
      <div class="form-actions">
        <button class="btn" onclick="App.closeModal()">Đóng</button>
        ${ds.some(x => x.daDoc) ? '<button class="btn" onclick="CV.xoaDaDoc()">Xoá thông báo đã đọc</button>' : ''}
        ${ds.some(x => !x.daDoc) ? '<button class="btn primary" onclick="CV.docHet()">Đánh dấu đã đọc hết</button>' : ''}</div>`);
  },
  docHet(){
    const me = this.toi();
    this.tb().forEach(x => { if (x.choAi === me && !x.daDoc) { x.daDoc = true; x._up = Date.now(); } });
    save(); App.closeModal(); App.render();
  },
  /* Xoá khỏi mảng là đủ: lần đồng bộ sau tự ghi dấu xoá lên đám mây */
  xoaTB(id){
    db.thongBao = this.tb().filter(x => x.id !== id);
    save(); this.veChuong(); this.hopThongBao();
  },
  xoaDaDoc(){
    const me = this.toi();
    const n = this.tb().filter(x => x.choAi === me && x.daDoc).length;
    if (!n || !confirm('Xoá ' + n + ' thông báo đã đọc?')) return;
    db.thongBao = this.tb().filter(x => !(x.choAi === me && x.daDoc));
    save(); this.veChuong(); this.hopThongBao();
    App.toast('Đã xoá ' + n + ' thông báo');
  },

  /* Bấm một thông báo: đánh dấu đã đọc rồi đi tới đúng chỗ phải xử lý */
  moThongBao(id){
    const x = this.tb().find(y => y.id === id); if (!x) return;
    if (!x.daDoc) { x.daDoc = true; x._up = Date.now(); save(); }
    App.closeModal(); this.veChuong();
    const nd = String(x.noiDung || '');
    const loai = x.loai === 'nghi' && /^Chấm công/.test(nd) ? 'chamcong' : x.loai;
    /* cuon: danh sách mã phần tử, thử lần lượt — gặp cái nào trước thì cuộn tới giữa màn hình và nhấp nháy nó */
    const tab = (t, ...cuon) => {
      App.state.hrTab = t; App.go('hr');
      const ma = cuon.filter(Boolean);
      if (ma.length) setTimeout(() => this.chiToi(ma), 60);
    };
    if (loai === 'kho') { App.go('inventory'); return Inv.nhatKy(); }
    if (loai === 'nghi') {
      const N = typeof Nghi !== 'undefined' ? Nghi : null;
      let don = N && x.ref ? N.ds().find(y => y.id === x.ref) : null;
      /* Thông báo cũ chưa ghi mã đơn: dò theo người và ngày trong câu chữ */
      if (!don && N) {
        const hop = N.ds().filter(y => nd.includes(fmtD(y.tuNgay)) &&
          (y.staffId === x.choAi || y.staffId === x.tuAi || nd.startsWith(N.ten(y.staffId) + ' ')));
        don = hop.find(y => y.trangThai === 'Chờ duyệt') || hop[0] || null;
      }
      tab('nghiphep');
      if (don) N.xem(don.id); else if (x.ref) App.toast('Đơn này không còn nữa (có thể đã bị xoá)');
      return;
    }
    if (loai === 'chamcong') {
      /* Dòng chờ duyệt mang mã cc-<nhân viên>-<ngày>: người chấm là tuAi (thông báo gửi quản lý)
         hoặc người nhận (thông báo trả kết quả); thông báo cũ thì dò tên ở đầu câu */
      const ngay = x.ref || '';
      const theoTen = (db.staff || []).filter(s => s.name && nd.startsWith(s.name + ' ')).map(s => s.id);
      const ai = [x.tuAi, ...theoTen, x.choAi].filter(Boolean);
      return tab('attendance', ...(ngay ? ai.map(s => 'cc-' + s + '-' + ngay) : []), 'theChoDuyetCong');
    }
    if (loai === 'nghichan') return tab('nghiphep');
    if (loai === 'loi') return tab('loi');
    if (loai === 'nhansu') return tab('thongtin');
    if (loai === 'baocao') {
      App.state.cvTab = 'bc'; tab('congviec');
      const b = x.ref ? this.bc().find(y => y.id === x.ref) : null;
      if (b) this.xemBaoCao(b.id);
      return;
    }
    /* viec / xong / tiendo */
    const v = x.ref ? this.ds().find(y => y.id === x.ref) : null;
    App.state.cvTab = v && v.giaoCho === this.toi() ? 'toi' : (this.laQL() ? 'all' : 'nv');
    tab('congviec', v ? 'cv-' + v.id : '');
    if (x.ref && !v) App.toast('Việc này không còn nữa (có thể đã bị xoá)');
  },
  chiToi(ma){
    for (const id of ma) {
      const e = document.getElementById(id); if (!e) continue;
      if (e.scrollIntoView) e.scrollIntoView({block: 'center', behavior: 'smooth'});
      if (e.classList) {
        e.classList.remove('nhay-toi'); void e.offsetWidth; e.classList.add('nhay-toi');
        setTimeout(() => e.classList.remove('nhay-toi'), 4000);
      }
      return id;
    }
    return '';
  },

  /* ---------- Giao việc ---------- */
  form(id){
    if (Perm.chan('giaoviec', 'giao việc cho người khác')) return;
    const v = id ? this.ds().find(x => x.id === id) : null;
    const ai = db.staff.filter(s => (s.active !== false && !laDemo(s)) || (v && s.id === v.giaoCho));
    App.modal(v ? 'Sửa công việc' : 'Giao việc mới', `
      <form class="form-grid" onsubmit="CV.luu(event,'${id || ''}')">
        <div class="f full"><label>Việc cần làm</label>
          <input name="tieuDe" required value="${h(v ? v.tieuDe : '')}" placeholder="Vd: Gọi nhắc khách KH167 tái khám"></div>
        <div class="f full"><label>Mô tả thêm</label>
          <textarea name="moTa" rows="2" placeholder="Không bắt buộc">${h(v ? v.moTa : '')}</textarea></div>
        <div class="f"><label>Giao cho</label>
          <select name="giaoCho" required>${ai.map(s =>
            `<option value="${s.id}"${v && v.giaoCho === s.id ? ' selected' : ''}>${h(s.name)}${s.role ? ' — ' + h(s.role) : ''}</option>`).join('')}</select></div>
        <div class="f"><label>Hạn hoàn thành</label>
          <input type="date" name="han" value="${h(v ? v.han : todayISO())}"></div>
        <div class="f"><label>Mức ưu tiên</label>
          <select name="uuTien">${CV_UT.map(x => `<option${v && v.uuTien === x ? ' selected' : ''}>${x}</option>`).join('')}</select></div>
        <div class="f"><label>Lặp lại</label>
          <select name="lap" onchange="CV.doiLap(this)">${CV_LAP.map(([k, l]) =>
            `<option value="${k}"${v && v.lap === k ? ' selected' : ''}>${l}</option>`).join('')}</select></div>
        <div class="f full" id="oThu" style="display:${v && v.lap === 'tuan' ? '' : 'none'}"><label>Thứ mấy trong tuần</label>
          <select name="thu">${['Chủ nhật','Thứ hai','Thứ ba','Thứ tư','Thứ năm','Thứ sáu','Thứ bảy'].map((x, i) =>
            `<option value="${i}"${v && String(v.thu) === String(i) ? ' selected' : ''}>${x}</option>`).join('')}</select></div>
        <div class="note-block full">Chọn <b>lặp lại</b> thì đây thành việc mẫu: mỗi ngày (hoặc mỗi tuần đúng thứ đã chọn)
          phần mềm tự sinh ra một việc mới cho người đó, khỏi phải giao lại.</div>
        <div class="form-actions full">
          ${v ? `<button type="button" class="btn danger" onclick="CV.xoa('${v.id}')">Xóa việc</button>` : ''}
          <button type="button" class="btn" onclick="App.closeModal()">Hủy</button>
          <button class="btn primary">${v ? 'Lưu' : 'Giao việc'}</button></div>
      </form>`);
  },
  doiLap(sel){
    const o = document.getElementById('oThu');
    if (o) o.style.display = sel.value === 'tuan' ? '' : 'none';
  },
  luu(ev, id){
    ev.preventDefault();
    const d = Object.fromEntries(new FormData(ev.target).entries());
    const cu = id ? this.ds().find(x => x.id === id) : null;
    if (cu) {
      const doiNguoi = cu.giaoCho !== d.giaoCho;
      Object.assign(cu, d, {_up: Date.now()});
      if (doiNguoi) this.bao(d.giaoCho, 'viec', 'Bạn được giao việc: ' + d.tieuDe, cu.id);
    } else {
      const moi = Object.assign({
        id: uid(), nguoiGiao: this.toi(), trangThai: 'Chưa làm', ghiChu: '',
        ngay: d.lap ? '' : (d.han || todayISO()), _up: Date.now(),
      }, d);
      this.ds().push(moi);
      this.bao(d.giaoCho, 'viec', 'Bạn được giao việc: ' + d.tieuDe +
        (d.han ? ' (hạn ' + fmtD(d.han) + ')' : ''), d.lap ? '' : moi.id);
    }
    if (d.lap) this.sinhHomNay();
    save();
    if (typeof Vet !== 'undefined')
      Vet.ghi('sua', (cu ? 'Sửa' : 'Giao') + ' công việc: ' + d.tieuDe + ' → ' + this.ten(d.giaoCho));
    App.closeModal(); App.render();
    App.toast(cu ? 'Đã lưu ✓' : 'Đã giao việc cho ' + this.ten(d.giaoCho) + ' ✓');
  },
  xoa(id){
    const v = this.ds().find(x => x.id === id); if (!v) return;
    if (!confirm('Xóa việc "' + v.tieuDe + '"?' + (v.lap ? '\n\nĐây là việc lặp — các bản đã sinh ra của những ngày trước vẫn giữ nguyên.' : ''))) return;
    db.congViec = this.ds().filter(x => x.id !== id);
    save(); App.closeModal(); App.render();
    App.toast('Đã xóa');
  },

  /* ---------- Người làm cập nhật ---------- */
  datTT(id, tt){
    const v = this.ds().find(x => x.id === id); if (!v) return;
    v.trangThai = tt;
    v.xongLuc = tt === 'Xong' ? new Date().toISOString() : '';
    v._up = Date.now();
    if (tt === 'Xong' && v.nguoiGiao && v.nguoiGiao !== this.toi())
      this.bao(v.nguoiGiao, 'xong', this.ten(this.toi()) + ' đã làm xong: ' + v.tieuDe, v.id);
    save(); App.render();
  },
  ghiChu(id){
    const v = this.ds().find(x => x.id === id); if (!v) return;
    const g = prompt('Ghi chú cho việc "' + v.tieuDe + '":', v.ghiChu || '');
    if (g === null) return;
    v.ghiChu = g.trim(); v._up = Date.now(); save(); App.render();
  },

  /* ---------- Báo cáo cuối ngày ---------- */
  /* Người giữ tiền ở quầy thì báo cáo cuối ngày kèm bảng doanh thu */
  thuTien(){ return typeof Perm !== 'undefined' && ['letan', 'quanly', 'ketoan'].some(v => Perm.co(v)); },
  /* Media báo cáo kèm bảng hình ảnh từng dịch vụ trong ngày */
  laMedia(){ return typeof Rep !== 'undefined' && !!Rep.khoiHinh && Perm.co('media') && Perm.can('baocaokhach'); },
  cuaNgay(sid, ngay){
    return this.bc().find(x => x.staffId === sid && x.ngay === (ngay || todayISO()));
  },
  formBaoCao(){
    const me = this.toi();
    if (!me) { App.toast('Chưa đăng nhập'); return; }
    const T = todayISO();
    const viec = this.viecTrongNgay(me, T);
    const cu = this.cuaNgay(me, T);
    App.modal('Báo cáo cuối ngày — ' + fmtD(T), `
      <form class="form-grid" onsubmit="CV.luuBaoCao(event)">
        <div class="note-block full">Tick những việc đã làm xong hôm nay. Việc chưa xong cứ để trống,
          ghi lý do ở ô <b>còn vướng</b> — báo cáo trung thực có ích hơn báo cáo đẹp.</div>
        ${viec.length ? `<div class="f full"><label>Việc được giao hôm nay</label>
          <div class="check-row">${viec.map(v => `<label>
            <input type="checkbox" name="xong" value="${v.id}"${
              v.trangThai === 'Xong' || (cu && (cu.xong || []).includes(v.id)) ? ' checked' : ''}>
            ${h(v.tieuDe)}${v.uuTien === 'Gấp' ? ' ⚡' : ''}${
              v.han && v.han < T && v.trangThai !== 'Xong' ? ' (quá hạn ' + fmtD(v.han) + ')' : ''}</label>`).join('')}</div></div>`
        : '<div class="f full"><div class="note-block">Hôm nay không có việc nào được giao riêng.</div></div>'}
        ${CV.thuTien() ? (() => { return `<div class="f full"><label>Số liệu hôm nay</label>
          <div class="tooth-info" style="margin-top:0">${DTN.tomTat(DTN.chot(T))}
            <br><button type="button" class="link-btn" onclick="DTN.xem('${T}')">Xem đủ báo cáo (doanh thu · khách · thu chi · hàng bán · CSKH) · In</button></div>
          <div class="combo-hint">Gửi báo cáo là chốt luôn con số này cho quản lý. Đếm lại tiền mặt trong két cho khớp trước khi gửi.</div></div>`; })() : ''}
        ${CV.laMedia() ? Rep.khoiHinh(T) : ''}
        <div class="f full"><label>Hôm nay đã làm những gì</label>
          <textarea name="daLam" rows="3" required placeholder="Vd: phụ 3 ca trám, dọn và hấp dụng cụ, gọi nhắc 5 khách tái khám">${h(cu ? cu.daLam : '')}</textarea></div>
        <div class="f full"><label>Còn vướng, chưa xong</label>
          <textarea name="conVuong" rows="2" placeholder="Để trống nếu không có">${h(cu ? cu.conVuong : '')}</textarea></div>
        <div class="f full"><label>Đề xuất, cần hỗ trợ</label>
          <textarea name="deXuat" rows="2" placeholder="Vd: sắp hết composite A2, cần đặt thêm">${h(cu ? cu.deXuat : '')}</textarea></div>
        <div class="form-actions full">
          <button type="button" class="btn" onclick="App.closeModal()">Để sau</button>
          <button class="btn primary">${cu ? 'Cập nhật báo cáo' : 'Gửi báo cáo'}</button></div>
      </form>`);
  },
  luuBaoCao(ev){
    ev.preventDefault();
    const f = ev.target, me = this.toi(), T = todayISO();
    const d = Object.fromEntries(new FormData(f).entries());
    const xong = [...f.querySelectorAll('[name="xong"]:checked')].map(x => x.value);
    /* Chốt danh sách việc TRƯỚC khi đổi trạng thái. Tính sau thì việc quá hạn vừa
       tick xong sẽ rơi khỏi danh sách quá hạn, mẫu số teo lại và ra "xong 2/1". */
    const viec = this.viecTrongNgay(me, T);
    /* Tick trong báo cáo thì cập nhật luôn trạng thái việc — khỏi phải làm hai lần */
    viec.forEach(v => {
      const moi = xong.includes(v.id) ? 'Xong' : (v.trangThai === 'Xong' ? 'Đang làm' : v.trangThai);
      if (moi !== v.trangThai) {
        v.trangThai = moi;
        v.xongLuc = moi === 'Xong' ? new Date().toISOString() : '';
        v._up = Date.now();
      }
    });
    const cu = this.cuaNgay(me, T);
    const ban = Object.assign(cu || {id: uid(), staffId: me, ngay: T},
      {xong, viecIds: viec.map(v => v.id),
       daLam: d.daLam, conVuong: d.conVuong, deXuat: d.deXuat,
       doanhThu: this.thuTien() ? DTN.chot(T) : (cu && cu.doanhThu) || null,
       hinhAnh: this.laMedia() ? Rep.demHinh(T) : (cu && cu.hinhAnh) || null,
       luc: new Date().toISOString(), _up: Date.now()});
    if (!cu) this.bc().push(ban);
    const tong = viec.length;
    this.baoQuanLy('baocao', this.ten(me) + ' đã gửi báo cáo cuối ngày' +
      (tong ? ' — xong ' + xong.length + '/' + tong + ' việc' : '') +
      (d.conVuong ? ' · có việc còn vướng' : ''), ban.id);
    save();
    if (typeof Vet !== 'undefined') Vet.ghi('sua', 'Gửi báo cáo cuối ngày ' + fmtD(T));
    App.closeModal(); App.render();
    App.toast(cu ? 'Đã cập nhật báo cáo ✓' : 'Đã gửi báo cáo cho quản lý ✓');
  },
  xemBaoCao(id){
    const b = this.bc().find(x => x.id === id); if (!b) return;
    const viec = (b.viecIds || []).length
      ? b.viecIds.map(id => this.ds().find(x => x.id === id)).filter(Boolean)
      : this.viecTrongNgay(b.staffId, b.ngay);
    App.modal('Báo cáo của ' + this.ten(b.staffId) + ' — ' + fmtD(b.ngay), `
      <div class="f full"><label>Việc được giao</label>
        ${viec.length ? `<div class="tooth-info" style="margin-top:0">${viec.map(v =>
          ((b.xong || []).includes(v.id) ? '✓ ' : '○ ') + h(v.tieuDe)).join('<br>')}</div>`
        : '<div class="sub-line">Không có việc nào được giao riêng</div>'}</div>
      ${b.doanhThu ? (() => { const n = DTN.chot(b.ngay), d = b.doanhThu, lech = n.tong !== d.tong;
        return `<div class="f full"><label>Số liệu đã chốt</label><div class="tooth-info" style="margin-top:0">
          ${DTN.tomTat(d)}
          ${lech ? `<br><span class="pill warn">Phiếu thu đã đổi sau khi chốt — nay là ${money(n.tong)}</span>` : ''}
          <br><button type="button" class="link-btn" onclick="DTN.xem('${b.ngay}')">Xem đủ báo cáo</button></div></div>`; })() : ''}
      ${b.hinhAnh ? `<div class="f full"><label>Hình ảnh lúc gửi báo cáo</label>
        <div class="tooth-info" style="margin-top:0">${Rep.chuHinh(b.hinhAnh)}</div></div>${Perm.can('baocaokhach') ? Rep.khoiHinh(b.ngay) : ''}` : ''}
      <div class="f full"><label>Đã làm</label><div class="tooth-info" style="margin-top:0">${h(b.daLam || '—').replace(/\n/g, '<br>')}</div></div>
      <div class="f full"><label>Còn vướng</label><div class="tooth-info" style="margin-top:0">${h(b.conVuong || '—').replace(/\n/g, '<br>')}</div></div>
      <div class="f full"><label>Đề xuất</label><div class="tooth-info" style="margin-top:0">${h(b.deXuat || '—').replace(/\n/g, '<br>')}</div></div>
      <div class="sub-line">Gửi lúc ${h(this.gio(b.luc))}</div>
      <div class="form-actions"><button class="btn" onclick="App.closeModal()">Đóng</button></div>`);
  },

  /* ---------- Nhắc cuối ngày ---------- */
  /* Hết giờ làm mà chưa gửi báo cáo thì nhắc một lần trong ngày */
  nhacCuoiNgay(){
    const me = this.toi(); if (!me) return;
    const T = todayISO();
    const ra = ((db.clinic || {}).caChieuRa) || '17:00';
    const n = new Date(), bay = n.getHours() * 60 + n.getMinutes();
    const m = ra.match(/^(\d{1,2}):(\d{2})$/);
    if (!m || bay < (+m[1]) * 60 + (+m[2])) return;
    if (this.cuaNgay(me, T)) return;
    let da = '';
    try { da = localStorage.getItem('nkhb_nhac_bc') || ''; } catch(e){}
    if (da === T) return;
    try { localStorage.setItem('nkhb_nhac_bc', T); } catch(e){}
    App.toast('Hết giờ làm rồi — nhớ gửi báo cáo cuối ngày');
  },

  /* ---------- Màn hình ---------- */
  /* trongNhanSu = đang vẽ bên trong trang Nhân sự (tab "Phân công việc"), nên bỏ
     tiêu đề trang đi — một trang không nên có hai cái <h1>. */
  /* Công việc nay nằm trong Nhân sự. Mọi nút "Mở" đi qua đây, để sau này có đổi chỗ
     lần nữa thì chỉ sửa một hàm. */
  moTab(){ App.state.hrTab = 'congviec'; App.go('hr'); },
  man(trongNhanSu){
    const me = this.toi(), T = todayISO();
    const ql = this.laQL();
    const tab = App.state.cvTab || 'toi';
    const nut = (k, l) => `<button class="btn small ${tab === k ? 'primary' : ''}" onclick="App.state.cvTab='${k}';App.render()">${l}</button>`;

    return `
    ${trongNhanSu ? '' : `<div class="page-head"><h1>Công việc</h1>
      <div class="sub">Phân công, theo dõi tiến độ và báo cáo cuối ngày</div></div>`}
    <div class="form-actions" style="justify-content:flex-start;margin-bottom:12px;flex-wrap:wrap">
      ${nut('toi', 'Việc của tôi')}
      ${ql ? nut('all', 'Cả phòng khám') : ''}
      ${this.xemBCNgay() ? nut('bc', 'Báo cáo cuối ngày') : nut('bc', 'Báo cáo của tôi')}
      ${nut('nv', 'Theo nhân viên')}
      ${Perm.can('giaoviec') ? `<button class="btn small primary" onclick="CV.form()">${IC.plus} Giao việc</button>` : ''}
      <button class="btn small" onclick="CV.formBaoCao()">Báo cáo cuối ngày</button>
    </div>
    ${tab === 'toi' ? this.manToi(me, T) : tab === 'all' ? this.manAll(T)
      : tab === 'nv' ? this.manNhanSu() : this.manBaoCao(this.xemBCNgay(), me, T)}`;
  },

  dongViec(v, hienNguoi){
    const T = todayISO();
    const tre = v.trangThai !== 'Xong' && v.han && v.han < T;
    const cuaToi = v.giaoCho === this.toi();
    return `<div class="ho-so-file ${v.trangThai === 'Xong' ? 'da-dien' : ''}" id="cv-${v.id}">
      <div class="hsf-than">
        <div class="hsf-dau"><b>${h(v.tieuDe)}</b>
          ${v.uuTien === 'Gấp' ? '<span class="pill danger">Gấp</span>' : ''}
          ${tre ? '<span class="pill warn">Quá hạn</span>' : ''}
          <span class="pill ${v.trangThai === 'Xong' ? 'ok' : v.trangThai === 'Đang làm' ? 'info' : 'mutedp'}">${h(v.trangThai)}</span></div>
        <div class="hsf-mo">${v.moTa ? h(v.moTa) + '<br>' : ''}
          ${hienNguoi ? 'Giao cho <b>' + h(this.ten(v.giaoCho)) + '</b> · ' : ''}
          ${v.han ? 'hạn ' + fmtD(v.han) : 'không đặt hạn'}
          ${v.nguoiGiao ? ' · người giao ' + h(this.ten(v.nguoiGiao)) : ''}
          ${v.xongLuc ? ' · xong lúc ' + h(this.gio(v.xongLuc)) : ''}
          ${v.ghiChu ? '<br><i>Ghi chú: ' + h(v.ghiChu) + '</i>' : ''}</div></div>
      <div class="hsf-nut" style="flex-wrap:wrap;gap:4px">
        ${cuaToi ? CV_TT.filter(x => x !== v.trangThai).map(x =>
          `<button class="btn small${x === 'Xong' ? ' primary' : ''}" onclick="CV.datTT('${v.id}','${x}')">${x}</button>`).join('') : ''}
        ${cuaToi ? `<button class="btn small" onclick="CV.ghiChu('${v.id}')">Ghi chú</button>` : ''}
        ${Perm.can('giaoviec') ? `<button class="btn small" onclick="CV.form('${v.id}')">Sửa</button>` : ''}
      </div></div>`;
  },

  manToi(me, T){
    if (!me) return '<div class="note-block">Chưa đăng nhập nên chưa biết bạn là ai. Đăng nhập để thấy việc của mình.</div>';
    const tre = this.quaHan(me);
    const homNay = this.cuaNguoi(me, T).filter(v => !tre.some(x => x.id === v.id));
    const chuaXong = homNay.filter(v => v.trangThai !== 'Xong');
    const xong = homNay.filter(v => v.trangThai === 'Xong');
    const khoi = (ten, ds, k) => ds.length ? `<div class="card mb"><div class="card-h"><h2>${ten}</h2>
      <span class="pill ${k}">${ds.length}</span></div>
      <div class="card-b">${ds.map(v => this.dongViec(v, false)).join('')}</div></div>` : '';
    return `
      ${khoi('Quá hạn', tre, 'warn')}
      ${khoi('Hôm nay', chuaXong, 'info')}
      ${khoi('Đã xong hôm nay', xong, 'ok')}
      ${(tre.length + homNay.length) ? '' : '<div class="note-block">Hôm nay bạn không có việc nào được giao riêng. Cuối ngày vẫn nên gửi báo cáo.</div>'}`;
  },

  manAll(T){
    const ai = db.staff.filter(s => s.active !== false && !laDemo(s));
    const mau = this.ds().filter(x => x.lap);
    return `
      ${ai.map(s => {
        const ds = this.quaHan(s.id).concat(this.cuaNguoi(s.id, T).filter(v => !(v.han && v.han < T && v.trangThai !== 'Xong')));
        const xong = ds.filter(v => v.trangThai === 'Xong').length;
        const bc = this.cuaNgay(s.id, T);
        return `<div class="card mb"><div class="card-h"><h2>${h(s.name)}</h2>
          <span class="hint">${h(s.role || '')}</span>
          <span class="pill ${ds.length && xong === ds.length ? 'ok' : 'mutedp'}">${xong}/${ds.length} việc</span>
          ${bc ? '<span class="pill ok">Đã báo cáo</span>' : '<span class="pill warn">Chưa báo cáo</span>'}</div>
          <div class="card-b">${ds.length ? ds.map(v => this.dongViec(v, false)).join('')
            : '<div class="sub-line">Không có việc nào hôm nay</div>'}</div></div>`;
      }).join('')}
      ${mau.length ? `<div class="card"><div class="card-h"><h2>Việc lặp theo lịch</h2>
        <span class="hint">tự sinh ra mỗi ngày, không cần giao lại</span></div>
        <div class="card-b">${mau.map(v => `<div class="ho-so-file">
          <div class="hsf-than"><div class="hsf-dau"><b>${h(v.tieuDe)}</b>
            <span class="pill info">${v.lap === 'ngay' ? 'Mỗi ngày' : 'Mỗi tuần'}</span></div>
            <div class="hsf-mo">Giao cho <b>${h(this.ten(v.giaoCho))}</b></div></div>
          <div class="hsf-nut"><button class="btn small" onclick="CV.form('${v.id}')">Sửa</button></div></div>`).join('')}
        </div></div>` : ''}`;
  },

  manBaoCao(ql, me, T){
    if (!ql) {
      const ds = this.bc().filter(x => x.staffId === me).sort((a, b) => (a.ngay < b.ngay ? 1 : -1)).slice(0, 30);
      return `<div class="card"><div class="card-h"><h2>Báo cáo của tôi</h2></div><div class="card-b">
        ${ds.map(b => `<div class="ho-so-file"><div class="hsf-than">
          <div class="hsf-dau"><b>${fmtD(b.ngay)}</b><span class="sub-line">gửi lúc ${h(this.gio(b.luc))}</span></div>
          <div class="hsf-mo">${h((b.daLam || '').slice(0, 140))}</div></div>
          <div class="hsf-nut"><button class="btn small" onclick="CV.xemBaoCao('${b.id}')">Xem</button></div></div>`).join('')
          || '<div class="sub-line">Chưa gửi báo cáo nào.</div>'}</div></div>`;
    }
    const ngay = App.state.cvNgay || T;
    const ai = db.staff.filter(s => s.active !== false && !laDemo(s));
    const gui = ai.filter(s => this.cuaNgay(s.id, ngay));
    return `
      <div class="card mb"><div class="card-h"><h2>Báo cáo ngày ${fmtD(ngay)}</h2>
        <span class="pill ${gui.length === ai.length ? 'ok' : 'warn'}">${gui.length}/${ai.length} người đã gửi</span></div>
        <div class="card-b">
          <div class="f" style="max-width:220px"><label>Chọn ngày</label>
            <input type="date" value="${h(ngay)}" onchange="App.state.cvNgay=this.value;App.render()"></div>
          ${ai.map(s => {
            const b = this.cuaNgay(s.id, ngay);
            return `<div class="ho-so-file ${b ? 'da-dien' : ''}">
              <div class="hsf-than"><div class="hsf-dau"><b>${h(s.name)}</b>
                ${b ? '<span class="pill ok">Đã gửi ' + h(this.gio(b.luc)) + '</span>' : '<span class="pill warn">Chưa gửi</span>'}</div>
                <div class="hsf-mo">${b ? h((b.daLam || '').slice(0, 160)) +
                  (b.conVuong ? '<br><b>Còn vướng:</b> ' + h(b.conVuong) : '') : h(s.role || '')}</div></div>
              <div class="hsf-nut">${b ? `<button class="btn small" onclick="CV.xemBaoCao('${b.id}')">Xem đủ</button>` : ''}</div></div>`;
          }).join('')}
        </div></div>`;
  },

  /* ---------- Thẻ trên màn hình Tổng quan ---------- */
  theTongQuan(){
    const me = this.toi(); if (!me) return '';
    const T = todayISO();
    if (this.xemBCNgay()) {
      const ai = db.staff.filter(s => s.active !== false && !laDemo(s));
      const gui = ai.filter(s => this.cuaNgay(s.id, T)).length;
      const tre = this.quaHan().length;
      return `<div class="card mb"><div class="card-h"><h2>Công việc hôm nay</h2>
        <button class="btn small" onclick="CV.moTab()">Mở</button></div>
        <div class="card-b">
          <div class="ky-dong"><span class="pill ${gui === ai.length ? 'ok' : 'warn'}">${gui}/${ai.length} người đã gửi báo cáo</span>
          <button class="btn small primary" onclick="DTN.xem(todayISO())">Báo cáo cuối ngày</button>
          ${tre ? `<span class="pill danger">${tre} việc quá hạn</span>` : '<span class="pill ok">Không có việc quá hạn</span>'}</div>
        </div></div>`;
    }
    const tre = this.quaHan(me).length;
    const chua = this.cuaNguoi(me, T).filter(v => v.trangThai !== 'Xong').length;
    const bc = this.cuaNgay(me, T);
    return `<div class="card mb"><div class="card-h"><h2>Việc của tôi hôm nay</h2>
      <button class="btn small" onclick="CV.moTab()">Mở</button></div>
      <div class="card-b"><div class="ky-dong">
        <span class="pill ${chua ? 'info' : 'ok'}">${chua ? chua + ' việc chưa xong' : 'Xong hết việc hôm nay'}</span>
        ${tre ? `<span class="pill warn">${tre} việc quá hạn</span>` : ''}
        ${bc ? '<span class="pill ok">Đã gửi báo cáo</span>'
             : '<button class="btn small primary" onclick="CV.formBaoCao()">Gửi báo cáo cuối ngày</button>'}
      </div></div></div>`;
  },
};

/* ================= PHÂN CÔNG VIỆC TRONG TAB NHÂN SỰ =================
   Cùng dữ liệu với tab Công việc, nhưng xếp theo NGƯỜI thay vì theo việc — quản lý
   nhìn một người là thấy ngay họ đang ôm bao nhiêu việc, xong tới đâu.

   Thêm phần phản hồi tiến độ: người làm ghi lại tiến độ kèm MỘT tấm ảnh chụp,
   người giao nhận thông báo ngay.

   Vì sao chỉ một ảnh mỗi lần phản hồi: ảnh nằm chung kho dữ liệu với hồ sơ bệnh nhân,
   mà trình duyệt chỉ cho mỗi trang khoảng 5MB. Một ảnh đã nén cỡ 50KB; cho đính kèm
   thoải mái thì vài chục việc là đầy kho, mất cả dữ liệu bệnh án. Cần nhiều ảnh thì
   ghi thêm một lần phản hồi nữa. */

Object.assign(CV, {
  /* ---------- Nén ảnh trước khi lưu ---------- */
  NEN_CANH: 800,
  NEN_CHAT: 0.6,
  nenAnh(file){
    return new Promise((ok, loi) => {
      if (!file) return ok('');
      if (!/^image\//.test(file.type)) return loi(new Error('Chỉ nhận tệp ảnh'));
      const fr = new FileReader();
      fr.onerror = () => loi(new Error('Không đọc được tệp'));
      fr.onload = () => {
        const im = new Image();
        im.onerror = () => loi(new Error('Tệp ảnh hỏng'));
        im.onload = () => {
          const tl = Math.min(1, this.NEN_CANH / Math.max(im.width, im.height));
          const cv = document.createElement('canvas');
          cv.width = Math.round(im.width * tl);
          cv.height = Math.round(im.height * tl);
          cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
          ok(cv.toDataURL('image/jpeg', this.NEN_CHAT));
        };
        im.src = fr.result;
      };
      fr.readAsDataURL(file);
    });
  },

  /* ---------- Phản hồi tiến độ ---------- */
  phanHoiForm(id){
    const v = this.ds().find(x => x.id === id); if (!v) return;
    App.modal('Phản hồi tiến độ — ' + v.tieuDe, `
      <form class="form-grid" onsubmit="CV.luuPhanHoi(event,'${id}')">
        <div class="f full"><label>Tiến độ hiện tại</label>
          <select name="trangThai">${CV_TT.map(x =>
            `<option${v.trangThai === x ? ' selected' : ''}>${x}</option>`).join('')}</select></div>
        <div class="f full"><label>Ghi lại tiến độ</label>
          <textarea name="noiDung" rows="3" required placeholder="Vd: đã hấp xong 2 mẻ, còn 1 mẻ chờ máy nguội"></textarea></div>
        <div class="f full"><label>Ảnh chụp (không bắt buộc)</label>
          <input type="file" name="anh" accept="image/*" capture="environment" onchange="CV.xemTruoc(this)">
          <div class="combo-hint">Mỗi lần phản hồi đính kèm <b>một ảnh</b>, phần mềm tự nén lại cho nhẹ.
            Cần nhiều ảnh thì ghi thêm lần phản hồi nữa.</div>
          <div id="cvAnhXem" style="margin-top:8px"></div></div>
        <div class="form-actions full">
          <button type="button" class="btn" onclick="App.closeModal()">Hủy</button>
          <button class="btn primary">Gửi phản hồi</button></div>
      </form>`);
  },
  async xemTruoc(inp){
    const o = document.getElementById('cvAnhXem'); if (!o) return;
    o.innerHTML = '<span class="sub-line">Đang xử lý ảnh…</span>';
    try {
      const d = await this.nenAnh(inp.files[0]);
      o.innerHTML = d ? `<img src="${d}" class="cv-anh">
        <div class="sub-line">Đã nén còn ${Math.round(d.length / 1024)} KB</div>` : '';
    } catch(e){ o.innerHTML = '<span class="sub-line">' + h(e.message) + '</span>'; }
  },
  async luuPhanHoi(ev, id){
    ev.preventDefault();
    const f = ev.target, v = this.ds().find(x => x.id === id); if (!v) return;
    const d = Object.fromEntries(new FormData(f).entries());
    const nut = f.querySelector('button.primary');
    nut.disabled = true; nut.textContent = 'Đang gửi…';
    let anh = '';
    try { anh = await this.nenAnh(f.querySelector('[name="anh"]').files[0]); }
    catch(e){ App.toast('Ảnh lỗi: ' + e.message); }
    v.phanHoi = v.phanHoi || [];
    v.phanHoi.push({id: uid(), luc: new Date().toISOString(), nguoi: this.toi(),
      noiDung: d.noiDung, anh, trangThai: d.trangThai});
    const doiTT = v.trangThai !== d.trangThai;
    v.trangThai = d.trangThai;
    v.xongLuc = d.trangThai === 'Xong' ? (v.xongLuc || new Date().toISOString()) : '';
    v._up = Date.now();
    if (v.nguoiGiao && v.nguoiGiao !== this.toi())
      this.bao(v.nguoiGiao, 'tiendo', this.ten(this.toi()) + ' báo tiến độ "' + v.tieuDe + '": ' +
        d.trangThai + (anh ? ' · có ảnh' : ''), v.id);
    save();
    if (typeof Vet !== 'undefined')
      Vet.ghi('sua', 'Phản hồi tiến độ: ' + v.tieuDe + ' → ' + d.trangThai + (anh ? ' (kèm ảnh)' : ''));
    App.closeModal(); App.render();
    App.toast(doiTT ? 'Đã gửi phản hồi, trạng thái → ' + d.trangThai : 'Đã gửi phản hồi ✓');
  },
  xemAnh(id, phId){
    const v = this.ds().find(x => x.id === id); if (!v) return;
    const ph = (v.phanHoi || []).find(x => x.id === phId); if (!ph || !ph.anh) return;
    App.modal('Ảnh tiến độ — ' + v.tieuDe, `
      <div class="sub-line">${h(this.ten(ph.nguoi))} · ${h(this.gio(ph.luc))}</div>
      <img src="${ph.anh}" style="width:100%;border-radius:10px;margin-top:8px">
      <div class="form-actions"><button class="btn" onclick="App.closeModal()">Đóng</button></div>`);
  },
  dongPhanHoi(v){
    const ds = v.phanHoi || [];
    if (!ds.length) return '';
    return `<div class="cv-thread">${ds.slice().reverse().map(ph => `
      <div class="cv-ph">
        <div class="cv-ph-dau"><b>${h(this.ten(ph.nguoi))}</b>
          <span class="pill ${ph.trangThai === 'Xong' ? 'ok' : 'info'}">${h(ph.trangThai || '')}</span>
          <span class="sub-line">${h(this.gio(ph.luc))}</span></div>
        <div>${h(ph.noiDung || '')}</div>
        ${ph.anh ? `<img src="${ph.anh}" class="cv-anh" onclick="CV.xemAnh('${v.id}','${ph.id}')" title="Bấm để xem to">` : ''}
      </div>`).join('')}</div>`;
  },

  /* ---------- Màn hình trong tab Nhân sự ---------- */
  manNhanSu(){
    const me = this.toi(), T = todayISO();
    const xemHet = Perm.can('baocaoall') || Perm.can('giaoviec');
    const ai = xemHet ? db.staff.filter(s => s.active !== false && !laDemo(s))
                      : db.staff.filter(s => s.id === me);
    if (!ai.length) return '<div class="note-block">Chưa có nhân viên nào, hoặc bạn chưa đăng nhập.</div>';

    const dong = v => {
      const tre = v.trangThai !== 'Xong' && v.han && v.han < T;
      const cuaToi = v.giaoCho === me;
      return `<div class="ho-so-file ${v.trangThai === 'Xong' ? 'da-dien' : ''}">
        <div class="hsf-than">
          <div class="hsf-dau"><b>${h(v.tieuDe)}</b>
            ${v.uuTien === 'Gấp' ? '<span class="pill danger">Gấp</span>' : ''}
            ${tre ? '<span class="pill warn">Quá hạn</span>' : ''}
            <span class="pill ${v.trangThai === 'Xong' ? 'ok' : v.trangThai === 'Đang làm' ? 'info' : 'mutedp'}">${h(v.trangThai)}</span>
            ${(v.phanHoi || []).length ? `<span class="pill mutedp">${v.phanHoi.length} phản hồi</span>` : ''}</div>
          <div class="hsf-mo">${v.moTa ? h(v.moTa) + '<br>' : ''}
            ${v.han ? 'hạn ' + fmtD(v.han) : 'không đặt hạn'}
            ${v.nguoiGiao ? ' · giao bởi ' + h(this.ten(v.nguoiGiao)) : ''}</div>
          ${this.dongPhanHoi(v)}
        </div>
        <div class="hsf-nut" style="flex-wrap:wrap;gap:4px">
          ${cuaToi ? `<button class="btn small primary" onclick="CV.phanHoiForm('${v.id}')">Phản hồi tiến độ</button>` : ''}
          ${Perm.can('giaoviec') ? `<button class="btn small" onclick="CV.form('${v.id}')">Sửa</button>` : ''}
        </div></div>`;
    };

    return `
      ${Perm.can('giaoviec') ? `<div class="form-actions" style="justify-content:flex-start;margin-bottom:12px">
        <button class="btn primary" onclick="CV.form()">${IC.plus} Giao việc mới</button>
        <button class="btn" onclick="CV.moTab()">Mở Nhân sự → Phân công việc</button></div>` : ''}
      ${ai.map(s => {
        const ds = this.quaHan(s.id).concat(this.cuaNguoi(s.id, T))
          .filter((v, i, a) => a.findIndex(x => x.id === v.id) === i);
        const xong = ds.filter(v => v.trangThai === 'Xong').length;
        const bc = this.cuaNgay(s.id, T);
        return `<div class="card mb"><div class="card-h"><h2>${h(s.name)}</h2>
          <span class="hint">${h(s.role || '')}</span>
          <span class="pill ${ds.length && xong === ds.length ? 'ok' : 'mutedp'}">${xong}/${ds.length} việc hôm nay</span>
          ${bc ? '<span class="pill ok">Đã báo cáo</span>' : '<span class="pill warn">Chưa báo cáo</span>'}
          ${Perm.can('giaoviec') ? `<button class="btn small" onclick="CV.giaoCho('${s.id}')">Giao việc</button>` : ''}</div>
          <div class="card-b">${ds.length ? ds.map(dong).join('')
            : '<div class="sub-line">Không có việc nào hôm nay.</div>'}</div></div>`;
      }).join('')}`;
  },
  /* Giao việc với người nhận chọn sẵn */
  giaoCho(sid){
    this.form();
    setTimeout(() => {
      const o = document.querySelector('#modalBody [name="giaoCho"]');
      if (o) o.value = sid;
    }, 40);
  },
});

/* ---------- Doanh thu hàng ngày (lễ tân báo cuối ngày) ----------
   Dựng theo đúng tờ Excel phòng khám vẫn làm tay: STT · Tên khách · Nội dung dịch vụ ·
   Tiền mặt · Chuyển khoản · Tổng thu, dòng TỔNG THU cuối bảng. Lấy thẳng từ phiếu thu
   trong ngày nên không phải gõ lại — gõ lại là chỗ sai số hay xảy ra nhất.
   Mỗi khách MỘT dòng: khách trả hai lần (một phần tiền mặt, một phần chuyển khoản)
   vẫn nằm một dòng, tiền tách đúng cột. Phiếu đã hủy không tính. Quẹt thẻ thì có cột
   riêng, chỉ hiện khi trong ngày có phiếu quẹt thẻ. */
const DTN = {
  duocDoiNgay(){ return typeof Perm !== 'undefined' && Perm.tabs().includes('reports') && Rep.coTien(); },
  tinh(ngay){
    const ds = (db.receipts || []).filter(r => r.date === ngay && ptSong(r))
      .sort((a, b) => String(a.lapLuc || a.no || '').localeCompare(String(b.lapLuc || b.no || '')));
    const theo = new Map();
    ds.forEach(r => {
      const k = r.customerId || ('le:' + r.id);
      if (!theo.has(k)) {
        const c = r.customerId ? custById(r.customerId) : null;
        theo.set(k, {ten: c ? c.name : 'Khách lẻ', noiDung: [], tm: 0, ck: 0, the: 0});
      }
      const d = theo.get(k), tien = +r.amount || 0;
      const nd = String(r.desc || '').trim();
      if (nd && !d.noiDung.includes(nd)) d.noiDung.push(nd);
      if (r.method === 'Tiền mặt') d.tm += tien;
      else if (r.method === 'Quẹt thẻ') d.the += tien;
      else d.ck += tien;                     /* Chuyển khoản và mọi hình thức khác */
    });
    /* Khách có đến (điều trị / diễn biến) mà không có phiếu thu vẫn lên một dòng, tiền để 0,
       để số dòng khớp "Tổng khách đến" và nhìn ra ca quên lập phiếu (21/12/2026: chị Thảo
       chụp CBCT giá 0 → báo 5 khách mà bảng chỉ 4 dòng). */
    const kn = (typeof Rep !== 'undefined' && Rep.khachTheoNgay) ? Rep.khachTheoNgay(ngay, ngay) : [];
    (kn.length ? kn[0][1].ds : []).filter(x => !x.so && !theo.has(x.cid)).forEach(x =>
      theo.set(x.cid, {ten: x.c ? x.c.name : '(khách đã xoá)', noiDung: (x.dv.length ? x.dv : x.nd).slice(),
                       tm: 0, ck: 0, the: 0, khongThu: true}));
    const dong = [...theo.values()];
    const tong = dong.reduce((s, x) => ({tm: s.tm + x.tm, ck: s.ck + x.ck, the: s.the + x.the}), {tm: 0, ck: 0, the: 0});
    tong.tat = tong.tm + tong.ck + tong.the;
    return {ngay, dong, tong, coThe: tong.the > 0, soPhieu: ds.length};
  },
  /* Bốn phần còn lại của báo cáo cuối ngày, đọc thẳng từ sổ của từng mảng */
  tongHop(ngay){
    const dt = this.tinh(ngay);
    /* Khách: dùng đúng cách đếm của trang Báo cáo (có phiếu thu, có điều trị hoặc có
       diễn biến trong ngày; bỏ dòng sổ sách) để hai nơi không ra hai con số */
    const kn = (typeof Rep !== 'undefined' && Rep.khachTheoNgay) ? Rep.khachTheoNgay(ngay, ngay) : [];
    const ds = kn.length ? kn[0][1].ds : [];
    const khach = {tong: ds.length, moi: ds.filter(x => x.moi).length,
      dsMoi: ds.filter(x => x.moi).map(x => x.c ? x.c.name : '').filter(Boolean)};
    khach.cu = khach.tong - khach.moi;
    const hen = (db.appointments || []).filter(a => a.date === ngay && a.status !== 'Hủy');
    khach.hen = hen.length;
    khach.henDen = hen.filter(a => ds.some(x => x.cid === a.customerId)).length;
    const chi = (db.chi || []).filter(x => x && x.date === ngay);
    const tongChi = chi.reduce((t, x) => t + (+x.amount || 0), 0);
    const chiTM = chi.filter(x => (x.method || 'Tiền mặt') === 'Tiền mặt').reduce((t, x) => t + (+x.amount || 0), 0);
    const hang = (db.invLog || []).filter(x => x && x.date === ngay && x.reason === BAN_CHO_KHACH)
      .map(x => ({ten: x.name, sl: +x.qty || 0, dv: x.unit || '', tien: +x.tien || 0,
                  khach: x.customerId && custById(x.customerId) ? custById(x.customerId).name : ''}));
    const cs = (db.cskh || []).filter(x => x && x.date === ngay).map(x => ({
      khach: custById(x.customerId) ? custById(x.customerId).name : '(khách đã xoá)',
      ai: (staffById(x.staffId) || {}).name || '', nhuCau: x.nhuCau || '', duDinh: x.duDinh || '',
      ketQua: x.ketQua || '', ngayDuKien: x.ngayDuKien || ''}));
    return {dt, khach, chi, tongChi, chiTM, conTM: dt.tong.tm - chiTM, hang, cs};
  },
  /* Cả tờ báo cáo: doanh thu (đúng mẫu Excel) + khách + thu chi + hàng bán + CSKH */
  baoCaoHTML(ngay){
    const k = this.tongHop(ngay), vien = 'border:1px solid #9aa5b1;padding:5px 8px';
    const so = 'text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap';
    const dau = `${vien};background:#dbe5f1;font-weight:700;text-align:center`;
    const tde = t => `<h3 style="margin:18px 0 6px;font-size:16px;color:#111">${t}</h3>`;
    const bang = (cot, dong, rong) => `<div style="overflow-x:auto"><table style="border-collapse:collapse;width:100%;font-size:14px;color:#111;background:#fff">
      <tr>${cot.map(c => `<th style="${dau}">${c}</th>`).join('')}</tr>
      ${dong.length ? dong.join('') : `<tr><td colspan="${cot.length}" style="${vien};text-align:center;color:#667">${rong}</td></tr>`}</table></div>`;
    const o = (v, phai) => `<td style="${vien}${phai ? ';' + so : ''}">${v}</td>`;
    const tien = n => this.so(n) || '0';
    return this.bang(k.dt)
      + tde('2. Khách hàng')
      + bang(['Tổng khách đến', 'Khách mới', 'Khách cũ', 'Lịch hẹn hôm nay', 'Có hẹn và đã đến'],
          [`<tr>${o('<b>' + k.khach.tong + '</b>', 1)}${o(k.khach.moi, 1)}${o(k.khach.cu, 1)}${o(k.khach.hen, 1)}${o(k.khach.henDen, 1)}</tr>`], '')
      + (k.khach.dsMoi.length ? `<div style="font-size:13px;margin-top:4px">Khách mới: ${h(k.khach.dsMoi.join(', '))}</div>` : '')
      + tde('3. Thu chi')
      + bang(['Khoản', 'Tiền mặt', 'Chuyển khoản / thẻ', 'Cộng'], [
          `<tr>${o('Thu')}${o(tien(k.dt.tong.tm), 1)}${o(tien(k.dt.tong.ck + k.dt.tong.the), 1)}${o('<b>' + tien(k.dt.tong.tat) + '</b>', 1)}</tr>`,
          `<tr>${o('Chi')}${o(tien(k.chiTM), 1)}${o(tien(k.tongChi - k.chiTM), 1)}${o('<b>' + tien(k.tongChi) + '</b>', 1)}</tr>`,
          `<tr style="background:#fff7d6">${o('<b>Tiền mặt còn lại trong két</b>')}${o('<b>' + tien(k.conTM) + '</b>', 1)}${o('')}${o('')}</tr>`], '')
      + (k.chi.length ? bang(['Nội dung chi', 'Hình thức', 'Số tiền'], k.chi.map(x =>
          `<tr>${o(h(x.noiDung || ''))}${o(h(x.method || 'Tiền mặt'))}${o(tien(x.amount), 1)}</tr>`), '') : '<div style="font-size:13px;margin-top:4px">Không có khoản chi nào.</div>')
      + tde('4. Hàng hoá bán')
      + bang(['Hàng', 'Số lượng', 'Khách', 'Tiền'], k.hang.map(x =>
          `<tr>${o(h(x.ten))}${o(x.sl + ' ' + h(x.dv), 1)}${o(h(x.khach))}${o(tien(x.tien), 1)}</tr>`), 'Không bán hàng nào.')
      + tde('5. Chăm sóc khách hàng')
      + bang(['Khách', 'Người gọi', 'Nhu cầu', 'Dự định quay lại', 'Kết quả'], k.cs.map(x =>
          `<tr>${o(h(x.khach))}${o(h(x.ai))}${o(h(x.nhuCau))}${o(h(x.duDinh) + (x.ngayDuKien ? ' · ' + fmtD(x.ngayDuKien) : ''))}${o(h(x.ketQua))}</tr>`), 'Chưa gọi chăm sóc khách nào.');
  },
  ngayNgan(iso){ const [y, m, d] = String(iso).split('-'); return d + '/' + m + '/' + String(y).slice(2); },
  so(n){ return n ? Number(n).toLocaleString('vi-VN') : ''; },
  /* Bảng dùng chung cho màn hình và bản in — để hai chỗ không bao giờ lệch nhau */
  bang(k){
    const vien = 'border:1px solid #9aa5b1;padding:5px 8px';
    const so = 'text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap';
    const dau = `${vien};background:#dbe5f1;font-weight:700;text-align:center`;
    const cot = k.coThe ? 7 : 6;
    const dong = k.dong.map((x, i) => `<tr style="background:${i % 2 ? '#fff' : '#eef4e8'}">
      <td style="${vien};text-align:center">${i + 1}</td>
      <td style="${vien}">${h(x.ten)}</td>
      <td style="${vien}">${h(x.noiDung.join(', '))}</td>
      <td style="${vien};${so}">${this.so(x.tm) || (x.khongThu ? '0' : '')}</td>
      <td style="${vien};${so}">${this.so(x.ck) || (x.khongThu ? '0' : '')}</td>
      ${k.coThe ? `<td style="${vien};${so}">${this.so(x.the) || (x.khongThu ? '0' : '')}</td>` : ''}
      <td style="${vien};${so}">${this.so(x.tm + x.ck + x.the) || (x.khongThu ? '0' : '')}</td></tr>`).join('')
      || `<tr><td colspan="${cot}" style="${vien};text-align:center;color:#667">Chưa có phiếu thu nào trong ngày.</td></tr>`;
    const tongO = `${vien};${so};color:#d40000;font-weight:800;font-size:1.15em`;
    return `<div style="overflow-x:auto"><table style="border-collapse:collapse;width:100%;min-width:640px;font-size:14px;color:#111;background:#fff">
      <tr><td colspan="${cot}" style="${vien};text-align:center;font:800 26px 'Times New Roman',serif">DOANH THU HÀNG NGÀY</td></tr>
      <tr><td colspan="${cot}" style="${vien};text-align:center;font:800 22px 'Times New Roman',serif">${this.ngayNgan(k.ngay)}</td></tr>
      <tr><th style="${dau};width:48px">STT</th><th style="${dau}">TÊN KHÁCH HÀNG</th><th style="${dau}">NỘI DUNG DỊCH VỤ</th>
        <th style="${dau}">TIỀN MẶT</th><th style="${dau}">CHUYỂN KHOẢN</th>${k.coThe ? `<th style="${dau}">QUẸT THẺ</th>` : ''}<th style="${dau}">TỔNG THU</th></tr>
      ${dong}
      <tr style="background:#ffff00"><td style="${vien}"></td><td style="${vien}"></td>
        <td style="${vien};color:#d40000;font:800 20px 'Times New Roman',serif;text-align:center">TỔNG THU:</td>
        <td style="${tongO}">${this.so(k.tong.tm) || '0'}</td><td style="${tongO}">${this.so(k.tong.ck) || '0'}</td>
        ${k.coThe ? `<td style="${tongO}">${this.so(k.tong.the) || '0'}</td>` : ''}
        <td style="${tongO}">${this.so(k.tong.tat) || '0'}</td></tr>
    </table></div>`;
  },
  xem(ngay){
    /* Chỉ có quyền xem số khách (Media) thì không mở bảng doanh thu, thu chi này */
    if (Perm.can('baocaokhach') && Rep.chanTien()) return;
    ngay = ngay || todayISO();
    if (!this.duocDoiNgay()) ngay = todayISO();
    const k = this.tinh(ngay);
    App.modal('Báo cáo cuối ngày', `
      ${this.duocDoiNgay() ? `<div class="date-nav mb">
        <button class="btn small" onclick="DTN.xem(DTN.cong('${ngay}',-1))">◀</button>
        <input type="date" value="${h(ngay)}" onchange="DTN.xem(this.value)">
        <button class="btn small" onclick="DTN.xem(DTN.cong('${ngay}',1))">▶</button></div>` : ''}
      ${this.baoCaoHTML(ngay)}
      <div class="combo-hint" style="margin-top:8px">${k.soPhieu} phiếu thu. Mọi số lấy thẳng từ phiếu thu, phiếu chi, kho và sổ CSKH trong ngày;
        sai dòng nào thì sửa ở chỗ gốc, báo cáo tự cập nhật.</div>
      <div class="form-actions">
        <button class="btn" onclick="DTN.excel('${ngay}')">Xuất Excel</button>
        <span class="spacer"></span>
        <button class="btn" onclick="App.closeModal()">Đóng</button>
        <button class="btn primary" onclick="DTN.in('${ngay}')">In</button></div>`);
  },
  cong(ngay, n){ const d = new Date(ngay + 'T00:00'); d.setDate(d.getDate() + n);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); },
  in(ngay){ App.print(this.baoCaoHTML(ngay), 'A4N', 'Báo cáo cuối ngày ' + fmtD(ngay)); },
  /* Xuất .xlsx thật (có khung, màu, định dạng số) gồm đủ 5 phần như trên màn hình */
  excel(ngay){
    const t = this.tongHop(ngay), k = t.dt, the = k.coThe;
    const N = the ? 7 : 6, cuoi = XL.cot(N - 1);
    const dong = [], gop = [];
    const o = (v, s) => ({v, s});
    const trong = n => Array.from({length: n}, () => o('', 3));
    const tieuDe = (chu, kieu) => { dong.push([o(chu, kieu)].concat(Array(N - 1).fill(o('', kieu)))); gop.push(`A${dong.length}:${cuoi}${dong.length}`); };
    /* bảng con: cột đầu là chữ, các cột tiếp theo ghép cho đủ N cột (cột chữ dài gộp ô) */
    const bang = (dau, hang, rong) => {
      const n = dau.length, rongCot = N - n + 1;   // cột đầu chiếm phần dư
      const day = cs => { const r = [cs[0]].concat(Array(rongCot - 1).fill(o('', cs[0].s))).concat(cs.slice(1));
        dong.push(r); if (rongCot > 1) gop.push(`A${dong.length}:${XL.cot(rongCot - 1)}${dong.length}`); };
      day(dau.map(x => o(x, 2)));
      if (!hang.length) { dong.push([o(rong, 3)].concat(trong(N - 1))); gop.push(`A${dong.length}:${cuoi}${dong.length}`); }
      hang.forEach(day);
    };
    const so = n => o(+n || 0, 4);
    tieuDe('BÁO CÁO CUỐI NGÀY ' + fmtD(ngay), 1);
    dong.push([]);
    tieuDe('1. Doanh thu', 7);
    dong.push(['STT', 'Tên khách hàng', 'Nội dung dịch vụ', 'Tiền mặt', 'Chuyển khoản'].concat(the ? ['Quẹt thẻ'] : []).concat(['Tổng thu']).map(x => o(x, 2)));
    k.dong.forEach((x, i) => dong.push([o(i + 1, 4), o(x.ten, 3), o(x.noiDung.join(', '), 3), so(x.tm), so(x.ck)]
      .concat(the ? [so(x.the)] : []).concat([so(x.tm + x.ck + x.the)])));
    if (!k.dong.length) { dong.push([o('Chưa có phiếu thu nào trong ngày.', 3)].concat(trong(N - 1))); gop.push(`A${dong.length}:${cuoi}${dong.length}`); }
    dong.push([o('', 5), o('TỔNG THU:', 5), o('', 5), o(k.tong.tm, 6), o(k.tong.ck, 6)].concat(the ? [o(k.tong.the, 6)] : []).concat([o(k.tong.tat, 6)]));
    dong.push([]);
    tieuDe('2. Khách hàng', 7);
    bang(['Tổng khách đến', 'Khách mới', 'Khách cũ', 'Lịch hẹn hôm nay', 'Có hẹn và đã đến'],
      [[so(t.khach.tong), so(t.khach.moi), so(t.khach.cu), so(t.khach.hen), so(t.khach.henDen)]], '');
    if (t.khach.dsMoi.length) { dong.push([o('Khách mới: ' + t.khach.dsMoi.join(', '), 3)].concat(trong(N - 1))); gop.push(`A${dong.length}:${cuoi}${dong.length}`); }
    dong.push([]);
    tieuDe('3. Thu chi', 7);
    bang(['Khoản', 'Tiền mặt', 'Chuyển khoản / thẻ', 'Cộng'], [
      [o('Thu', 3), so(k.tong.tm), so(k.tong.ck + k.tong.the), so(k.tong.tat)],
      [o('Chi', 3), so(t.chiTM), so(t.tongChi - t.chiTM), so(t.tongChi)],
      [o('Tiền mặt còn lại trong két', 5), o(t.conTM, 6), o('', 5), o('', 5)]], '');
    dong.push([]);
    bang(['Nội dung chi', 'Hình thức', 'Số tiền'], t.chi.map(x => [o(x.noiDung || '', 3), o(x.method || 'Tiền mặt', 3), so(x.amount)]), 'Không có khoản chi nào.');
    dong.push([]);
    tieuDe('4. Hàng hoá bán', 7);
    bang(['Hàng', 'Số lượng', 'Đơn vị', 'Khách', 'Tiền'], t.hang.map(x => [o(x.ten, 3), so(x.sl), o(x.dv, 3), o(x.khach, 3), so(x.tien)]), 'Không bán hàng nào.');
    dong.push([]);
    tieuDe('5. Chăm sóc khách hàng', 7);
    bang(['Khách', 'Người gọi', 'Nhu cầu', 'Dự định quay lại', 'Kết quả'], t.cs.map(x => [o(x.khach, 3), o(x.ai, 3), o(x.nhuCau, 3),
      o(x.duDinh + (x.ngayDuKien ? ' · ' + fmtD(x.ngayDuKien) : ''), 3), o(x.ketQua, 3)]), 'Chưa gọi chăm sóc khách nào.');
    const blob = XL.tao([{ten: 'Bao cao ' + ngay.slice(8, 10) + '-' + ngay.slice(5, 7),
      rong: the ? [7, 26, 34, 14, 14, 14, 15] : [7, 26, 34, 14, 15, 15], dong, gop}]);
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'bao-cao-cuoi-ngay-' + ngay + '.xlsx'; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    App.toast('Đã xuất file Excel ✓');
  },
  /* Con số chốt lúc lễ tân gửi báo cáo — quản lý xem lại sau vẫn thấy đúng số lúc đó,
     kể cả khi phiếu thu bị sửa về sau (lệch nhau là dấu hiệu phải hỏi lại) */
  chot(ngay){ const t = this.tongHop(ngay), k = t.dt;
    return {tm: k.tong.tm, ck: k.tong.ck, the: k.tong.the, tong: k.tong.tat, khach: k.dong.length, phieu: k.soPhieu,
      khachDen: t.khach.tong, khachMoi: t.khach.moi, chi: t.tongChi, conTM: t.conTM,
      hang: t.hang.reduce((s, x) => s + x.sl, 0), tienHang: t.hang.reduce((s, x) => s + x.tien, 0), cskh: t.cs.length}; },
  /* Một dòng tóm tắt, dùng trong form gửi báo cáo và khi quản lý xem lại */
  tomTat(d){
    return `Thu <b>${money(d.tong)}</b> (TM ${money(d.tm)} · CK ${money(d.ck + (d.the || 0))})`
      + (d.khachDen != null ? ` · <b>${d.khachDen}</b> khách${d.khachMoi ? ' (' + d.khachMoi + ' mới)' : ''}` : '')
      + (d.chi != null ? ` · Chi <b>${money(d.chi)}</b> · Tiền mặt còn <b>${money(d.conTM)}</b>` : '')
      + (d.hang ? ` · Bán ${d.hang} món hàng (${money(d.tienHang)})` : '')
      + (d.cskh != null ? ` · CSKH <b>${d.cskh}</b> cuộc` : '');
  },
};


/* ---------- XL: tự dựng tệp .xlsx (không cần thư viện ngoài) ----------
   Tệp xlsx là một gói zip chứa vài tệp XML. Zip ở đây dùng kiểu "lưu nguyên" (không nén)
   nên chỉ cần tính CRC32. Kiểu ô (s): 0 thường · 1 tiêu đề lớn · 2 đầu cột · 3 chữ có khung ·
   4 số có khung · 5 chữ đậm nền vàng · 6 số đậm nền vàng · 7 đề mục phần */
const XL = {
  cot(i){ let s = ''; i++; while (i) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = (i - m - 1) / 26; } return s; },
  x(v){ return String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
    .replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, ''); },
  sheet(sh){
    const hang = sh.dong.map((r, i) => `<row r="${i + 1}">` + (r || []).map((c, j) => {
      const ref = this.cot(j) + (i + 1), s = c.s || 0;
      if (typeof c.v === 'number' && isFinite(c.v)) return `<c r="${ref}" s="${s}"><v>${c.v}</v></c>`;
      if (c.v === '' || c.v == null) return `<c r="${ref}" s="${s}"/>`;
      return `<c r="${ref}" s="${s}" t="inlineStr"><is><t xml:space="preserve">${this.x(c.v)}</t></is></c>`;
    }).join('') + '</row>').join('');
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">`
      + `<cols>${(sh.rong || []).map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols>`
      + `<sheetData>${hang}</sheetData>`
      + (sh.gop && sh.gop.length ? `<mergeCells count="${sh.gop.length}">${sh.gop.map(g => `<mergeCell ref="${g}"/>`).join('')}</mergeCells>` : '')
      + `<pageMargins left="0.4" right="0.4" top="0.5" bottom="0.5" header="0.3" footer="0.3"/><pageSetup paperSize="9" orientation="portrait" fitToWidth="1" fitToHeight="0"/></worksheet>`;
  },
  STYLES: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<fonts count="4"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="15"/><color rgb="FFC00000"/><name val="Calibri"/></font><font><b/><sz val="12"/><name val="Calibri"/></font></fonts>
<fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFDBE5F1"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFFFFF00"/></patternFill></fill></fills>
<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left style="thin"><color rgb="FF9AA5B1"/></left><right style="thin"><color rgb="FF9AA5B1"/></right><top style="thin"><color rgb="FF9AA5B1"/></top><bottom style="thin"><color rgb="FF9AA5B1"/></bottom><diagonal/></border></borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="8"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
<xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="center"/></xf>
<xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>
<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>
<xf numFmtId="3" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment vertical="top"/></xf>
<xf numFmtId="0" fontId="1" fillId="3" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1"/>
<xf numFmtId="3" fontId="1" fillId="3" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1"/>
<xf numFmtId="0" fontId="3" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs>
<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`,
  tao(sheets){
    const tep = {
      '[Content_Types].xml': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`,
      '_rels/.rels': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
      'xl/workbook.xml': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${sheets.map((s, i) => `<sheet name="${this.x(s.ten.slice(0, 31))}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`,
      'xl/_rels/workbook.xml.rels': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`,
      'xl/styles.xml': this.STYLES,
    };
    sheets.forEach((s, i) => { tep[`xl/worksheets/sheet${i + 1}.xml`] = this.sheet(s); });
    return new Blob([this.zip(tep)], {type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
  },
  crc(b){
    if (!this._t) { this._t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; this._t[n] = c >>> 0; } }
    let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = this._t[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0;
  },
  zip(tep){
    const en = new TextEncoder(), phan = [], muc = []; let vt = 0;
    for (const [ten, noiDung] of Object.entries(tep)) {
      const tb = en.encode(ten), d = en.encode(noiDung), crc = this.crc(d);
      const h = new DataView(new ArrayBuffer(30));
      h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 0, true);
      h.setUint16(10, 0, true); h.setUint16(12, 0x21, true); h.setUint32(14, crc, true); h.setUint32(18, d.length, true);
      h.setUint32(22, d.length, true); h.setUint16(26, tb.length, true); h.setUint16(28, 0, true);
      phan.push(new Uint8Array(h.buffer), tb, d);
      muc.push({tb, crc, n: d.length, vt}); vt += 30 + tb.length + d.length;
    }
    let lon = 0;
    for (const m of muc) {
      const c = new DataView(new ArrayBuffer(46));
      c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true);
      c.setUint16(10, 0, true); c.setUint16(12, 0, true); c.setUint16(14, 0x21, true); c.setUint32(16, m.crc, true);
      c.setUint32(20, m.n, true); c.setUint32(24, m.n, true); c.setUint16(28, m.tb.length, true);
      c.setUint32(42, m.vt, true);
      phan.push(new Uint8Array(c.buffer), m.tb); lon += 46 + m.tb.length;
    }
    const e = new DataView(new ArrayBuffer(22));
    e.setUint32(0, 0x06054b50, true); e.setUint16(8, muc.length, true); e.setUint16(10, muc.length, true);
    e.setUint32(12, lon, true); e.setUint32(16, vt, true);
    phan.push(new Uint8Array(e.buffer));
    return new Blob(phan);
  },
};
