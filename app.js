/* Nha Khoa Hoàng Bách - Thời Đại — ứng dụng quản lý phòng khám (v1, dữ liệu lưu trên thiết bị) */
'use strict';

/* ================= Tiện ích ================= */
const $ = s => document.querySelector(s);
const h = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const money = n => (Math.round(n) || 0).toLocaleString('vi-VN') + ' ₫';
const todayISO = () => isoOf(new Date());
/* Tài khoản demo (mã demo…, tên "Demo - …") và tài khoản "Quản lý hệ thống" chỉ để đăng nhập/quản trị,
   không phải người làm — không cho hiện trong ô chọn người (bác sĩ, trợ thủ, nhân viên…). */
const laDemo = s => { const id = String(s&&s.id||''), ten = String(s&&s.name||'').trim().toLowerCase();
  return /^demo/i.test(id) || /^demo/.test(ten) || ten === 'quản lý hệ thống'; };
/* Cộng ngày theo giờ địa phương. Không dùng toISOString() vì ở múi giờ Việt Nam
   nó quy về UTC và trả về sai 1 ngày. */
const isoOf = d => d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0');
const isoAdd = (iso, days) => { const d = new Date(iso + 'T00:00'); d.setDate(d.getDate() + days); return isoOf(d); };
const fmtD = iso => iso ? iso.slice(8,10) + '/' + iso.slice(5,7) + '/' + iso.slice(0,4) : '—';
const monthOf = iso => iso ? iso.slice(0,7) : '';
/* '2026-11' -> 'tháng 11/2026' — dùng trong sổ thu chi, nói cho người đọc chứ không
   bắt họ tự dịch chuỗi ISO. */
const fmtThang = t => { const [y, m] = String(t || '').split('-'); return m ? 'tháng ' + (+m) + '/' + y : (t || ''); };
const WEEKD = ['CN','T2','T3','T4','T5','T6','T7'];
/* ---------- Lịch âm Việt Nam ----------
   Tính theo điểm sóc và trung khí, múi giờ +7 (thuật toán Hồ Ngọc Đức), nên đúng lịch
   Việt Nam cả những năm lệch với lịch Trung Quốc, và không cần mạng.
   Bật/tắt nhớ theo từng máy — người này tắt không làm mất của người khác. */
const AmLich = {
  _nho: {},
  bat(){ try { return localStorage.getItem('nkhb_am_lich') !== '0'; } catch (e) { return true; } },
  doi(v){ try { localStorage.setItem('nkhb_am_lich', v ? '1' : '0'); } catch (e) {} App.render(); },
  jd(d, m, y){
    const a = Math.floor((14 - m) / 12), yy = y + 4800 - a, mm = m + 12 * a - 3;
    return d + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4) - Math.floor(yy / 100) + Math.floor(yy / 400) - 32045;
  },
  /* Ngày (số Julius) của điểm sóc thứ k kể từ 01/01/1900 */
  soc(k){
    const T = k / 1236.85, T2 = T * T, T3 = T2 * T, dr = Math.PI / 180, sin = Math.sin;
    let j = 2415020.75933 + 29.53058868 * k + 0.0001178 * T2 - 0.000000155 * T3
      + 0.00033 * sin((166.56 + 132.87 * T - 0.009173 * T2) * dr);
    const M = (359.2242 + 29.10535608 * k - 0.0000333 * T2 - 0.00000347 * T3) * dr;
    const P = (306.0253 + 385.81691806 * k + 0.0107306 * T2 + 0.00001236 * T3) * dr;
    const F = (21.2964 + 390.67050646 * k - 0.0016528 * T2 - 0.00000239 * T3) * dr;
    const c = (0.1734 - 0.000393 * T) * sin(M) + 0.0021 * sin(2 * M) - 0.4068 * sin(P) + 0.0161 * sin(2 * P)
      - 0.0004 * sin(3 * P) + 0.0104 * sin(2 * F) - 0.0051 * sin(M + P) - 0.0074 * sin(M - P)
      + 0.0004 * sin(2 * F + M) - 0.0004 * sin(2 * F - M) - 0.0006 * sin(2 * F + P)
      + 0.0010 * sin(2 * F - P) + 0.0005 * sin(2 * P + M);
    const dt = T < -11 ? 0.001 + 0.000839 * T + 0.0002261 * T2 - 0.00000845 * T3 - 0.000000081 * T * T3
      : -0.000278 + 0.000265 * T + 0.000262 * T2;
    return Math.floor(j + c - dt + 0.5 + 7 / 24);
  },
  /* Cung hoàng đạo (0–11) của mặt trời lúc 0 giờ ngày đó, giờ Việt Nam */
  cung(jdn){
    const T = (jdn - 2451545.5 - 7 / 24) / 36525, T2 = T * T, dr = Math.PI / 180, sin = Math.sin;
    const M = 357.52910 + 35999.05030 * T - 0.0001559 * T2 - 0.00000048 * T * T2;
    const L = 280.46645 + 36000.76983 * T + 0.0003032 * T2
      + (1.914600 - 0.004817 * T - 0.000014 * T2) * sin(dr * M)
      + (0.019993 - 0.000101 * T) * sin(2 * dr * M) + 0.000290 * sin(3 * dr * M);
    return Math.floor((((L % 360) + 360) % 360) / 30);
  },
  /* Ngày đầu tháng 11 âm (tháng chứa Đông chí) của năm y */
  thang11(y){
    const k = Math.floor((this.jd(31, 12, y) - 2415021) / 29.530588853);
    return this.cung(this.soc(k)) >= 9 ? this.soc(k - 1) : this.soc(k);
  },
  thangNhuan(a11){
    const k = Math.floor((a11 - 2415021.076998695) / 29.530588853 + 0.5);
    let i = 1, truoc, c = this.cung(this.soc(k + 1));
    do { truoc = c; i++; c = this.cung(this.soc(k + i)); } while (c !== truoc && i < 14);
    return i - 1;
  },
  /* '2027-02-06' -> {d:1, m:1, y:2027, nhuan:false} */
  tu(iso){
    if (!/^\d{4}-\d\d-\d\d$/.test(iso || '')) return null;
    if (this._nho[iso]) return this._nho[iso];
    const Y = +iso.slice(0, 4), jdn = this.jd(+iso.slice(8), +iso.slice(5, 7), Y);
    const k = Math.floor((jdn - 2415021.076998695) / 29.530588853);
    let dau = this.soc(k + 1); if (dau > jdn) dau = this.soc(k);
    let a = this.thang11(Y), b = a, y;
    if (a >= dau) { y = Y; a = this.thang11(Y - 1); } else { y = Y + 1; b = this.thang11(Y + 1); }
    const lech = Math.floor((dau - a) / 29);
    let m = lech + 11, nhuan = false;
    if (b - a > 365) {
      const n = this.thangNhuan(a);
      if (lech >= n) { m = lech + 10; nhuan = lech === n; }
    }
    if (m > 12) m -= 12;
    if (m >= 11 && lech < 4) y--;
    return this._nho[iso] = {d: jdn - dau + 1, m, y, nhuan};
  },
  chu(iso){ const x = this.tu(iso); return x ? x.d + '/' + x.m + (x.nhuan ? ' nhuận' : '') : ''; },
  /* Số âm nhỏ đặt cạnh ngày dương. gon = ô lịch tháng: chỉ ghi ngày, riêng mùng 1 và
     ngày đầu tháng dương ghi kèm tháng cho khỏi lạc. */
  so(iso, gon){
    if (!this.bat()) return '';
    const x = this.tu(iso); if (!x) return '';
    const rut = gon && x.d !== 1 && iso.slice(8) !== '01';
    return ` <span class="am-so num${x.d === 1 || x.d === 15 ? ' am-ram' : ''}" title="Âm lịch ${this.chu(iso)}/${x.y}">${
      rut ? x.d : gon ? x.d + '/' + x.m + (x.nhuan ? 'n' : '') : this.chu(iso) + ' ÂL'}</span>`;
  },
  oBat(){
    return `<label class="am-bat"><input type="checkbox"${this.bat() ? ' checked' : ''} onchange="AmLich.doi(this.checked)"> Lịch âm</label>`;
  },
};
const num = v => {
  let s = String(v == null ? '' : v).replace(/\s/g, '');
  /* Ô tiền cho gõ kiểu Việt Nam "2.500.000". Chỉ bỏ dấu chấm khi đúng dạng nhóm ba
     chữ số, để "2.5" vẫn hiểu là hai phẩy năm chứ không thành hai mươi lăm. */
  if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  const n = parseFloat(s.replace(/[^\d.-]/g, ''));
  return isNaN(n) ? 0 : n;
};

/* Ô nhập tiền: vừa gõ vừa tự chấm ngăn hàng nghìn cho dễ đọc */
const Tien = {
  o(name, val, them){
    const v = (val == null || val === '') ? '' : this.dinh(String(val));
    return `<input type="text" inputmode="numeric" name="${h(name)}" value="${h(v)}" autocomplete="off"
      class="o-tien" oninput="Tien.go(this)" ${them || ''}>`;
  },
  /* Giữ số tiền trong form mà không hiện ra — người không được xem vẫn lưu đúng số cũ */
  an(name, val, them){
    return `<input type="hidden" name="${h(name)}" value="${h(val ? this.dinh(String(val)) : '')}" ${them || ''}>`;
  },
  dinh(s){
    const am = /^-/.test(String(s));
    const d = String(s).replace(/\D/g, '').replace(/^0+(?=\d)/, '');
    return (am && d ? '-' : '') + (d ? d.replace(/\B(?=(\d{3})+(?!\d))/g, '.') : '');
  },
  go(el){
    const cu = el.value, tai = el.selectionStart;
    const soChuSoTruoc = cu.slice(0, tai).replace(/\D/g, '').length;
    el.value = this.dinh(cu);
    /* Đặt lại con trỏ theo SỐ CHỮ SỐ đứng trước nó, không theo vị trí ký tự —
       vì thêm bớt dấu chấm sẽ làm lệch vị trí ký tự. */
    let i = 0, dem = 0;
    while (i < el.value.length && dem < soChuSoTruoc) { if (/\d/.test(el.value[i])) dem++; i++; }
    try { el.setSelectionRange(i, i); } catch(e){}
  },
};

/* ================= Danh mục ================= */

/* Danh mục ICD-10 thường dùng trong răng hàm mặt */
const ICD = [
  ['K00.0','Thiếu răng bẩm sinh (không mọc răng)'],['K00.1','Răng thừa'],['K00.2','Bất thường kích thước và hình dạng răng'],
  ['K00.3','Răng nhiễm màu (răng đốm)'],['K00.4','Rối loạn hình thành răng'],['K00.6','Rối loạn mọc răng'],['K00.7','Hội chứng mọc răng'],
  ['K01.0','Răng ngầm'],['K01.1','Răng kẹt (răng khôn lệch)'],
  ['K02.0','Sâu men răng'],['K02.1','Sâu ngà răng'],['K02.2','Sâu xương răng (cement)'],['K02.3','Sâu răng ngừng tiến triển'],
  ['K02.5','Sâu răng có lộ tủy'],['K02.8','Sâu răng khác'],['K02.9','Sâu răng, không đặc hiệu'],
  ['K03.0','Mòn răng do nghiến (mòn mặt nhai)'],['K03.1','Mòn răng do chải răng, cơ học'],['K03.2','Mòn hóa học men răng'],
  ['K03.3','Tiêu răng bệnh lý'],['K03.4','Tăng sản xê măng'],['K03.6','Cao răng (vôi răng), mảng bám'],['K03.7','Đổi màu mô cứng sau mọc'],
  ['K04.0','Viêm tủy răng'],['K04.1','Hoại tử tủy'],['K04.2','Thoái hóa tủy'],['K04.3','Tạo mô cứng bất thường trong tủy'],
  ['K04.4','Viêm quanh chóp cấp do tủy'],['K04.5','Viêm quanh chóp mạn (u hạt quanh chóp)'],
  ['K04.6','Áp xe quanh chóp có lỗ dò'],['K04.7','Áp xe quanh chóp không lỗ dò'],['K04.8','Nang chân răng'],
  ['K05.0','Viêm nướu (lợi) cấp'],['K05.1','Viêm nướu (lợi) mạn'],['K05.2','Viêm nha chu cấp (áp xe nha chu)'],
  ['K05.3','Viêm nha chu mạn'],['K05.4','Thoái hóa nha chu'],['K05.5','Bệnh nha chu khác'],
  ['K06.0','Tụt nướu (co lợi)'],['K06.1','Phì đại nướu'],['K06.2','Tổn thương nướu do chấn thương'],
  ['K07.0','Bất thường kích thước xương hàm'],['K07.1','Bất thường tương quan hàm - nền sọ'],['K07.2','Bất thường tương quan hai cung răng'],
  ['K07.3','Lệch lạc răng (sai khớp cắn)'],['K07.6','Rối loạn khớp thái dương hàm'],
  ['K08.1','Mất răng do tai nạn, nhổ răng, bệnh nha chu'],['K08.2','Teo sống hàm mất răng'],['K08.3','Chân răng còn sót'],
  ['K09.0','Nang do mọc răng'],['K09.1','Nang phát triển vùng miệng'],
  ['K10.2','Viêm xương hàm (viêm tủy xương hàm)'],['K10.3','Viêm ổ răng khô (sau nhổ răng)'],
  ['K11.5','Sỏi tuyến nước bọt'],['K12.0','Loét áp-tơ miệng tái diễn'],['K12.1','Viêm miệng thể khác'],
  ['K12.2','Viêm mô tế bào và áp xe vùng miệng'],['K13.0','Bệnh của môi (viêm môi, nứt mép)'],
  ['K13.2','Bạch sản niêm mạc miệng'],['K13.7','Tổn thương khác của niêm mạc miệng'],
  ['K14.0','Viêm lưỡi'],['K14.3','Phì đại gai lưỡi (lưỡi bản đồ)'],
  ['S02.5','Gãy răng (chấn thương)'],['S03.0','Trật khớp hàm'],
  ['Z01.2','Khám răng miệng định kỳ'],['Z46.3','Lắp và điều chỉnh hàm giả'],['Z46.4','Lắp và điều chỉnh khí cụ chỉnh nha'],
  ['Z97.2','Mang hàm giả tháo lắp']
];
/* Tách mã ICD từ chuỗi hiển thị "K04.0 — Viêm tủy răng"; gõ tự do thì giữ nguyên */
const icdCode = s => { s = String(s||'').trim(); const m = s.match(/^([A-Z]\d{2}(?:\.\d+)?)\s*[—-]/); return m ? m[1] : s; };
const icdOptions = () => ICD.map(([c,n]) => ({t: c + ' — ' + n, s: c}));

const DRUGS = ['Amoxicillin 500mg','Spiramycin 3 M.IU','Metronidazol 250mg','Paracetamol 500mg','Ibuprofen 400mg','Alphachymotrypsin 4,2mg','Cefuroxim 500mg','Nước súc miệng Chlorhexidine 0,12%','Vitamin C 500mg','Efferalgan 500mg'];

/* Danh mục tỉnh + xã/phường nằm ở wards.js (WARDS, PROVINCES) */
const LABS = ['Lab Việt Tiên (Cần Thơ)','Lab Nha Việt (TP.HCM)','Lab Đại Nam (TP.HCM)','Lab Rạng Đông (Long Xuyên)'];
const LAB_TYPES = ['Mão sứ Zirconia','Mão sứ Titan','Mão toàn sứ Emax','Dán sứ Veneer','Hàm khung','Hàm nhựa dẻo','Máng tẩy trắng','Máng chỉnh nha','Cầu răng sứ'];
const CHAIRS = ['Ghế 1','Ghế 2'];
const TEETH_UP = [18,17,16,15,14,13,12,11,21,22,23,24,25,26,27,28];
const TEETH_DN = [48,47,46,45,44,43,42,41,31,32,33,34,35,36,37,38];
/* Bộ răng sữa theo FDI: phần tư 5 trên-phải, 6 trên-trái, 7 dưới-trái, 8 dưới-phải.
   Mỗi phần tư 5 răng nên một hàm chỉ 10 răng thay vì 16.
   Số răng sữa (51–85) không đụng số răng vĩnh viễn (11–48) nên hai bộ dùng chung được
   một kho dữ liệu, không phải tách ra hay chuyển đổi gì. */
const TEETH_UP_S = [55,54,53,52,51,61,62,63,64,65];
const TEETH_DN_S = [85,84,83,82,81,71,72,73,74,75];
const TEETH_ALL = TEETH_UP.concat(TEETH_DN, TEETH_UP_S, TEETH_DN_S);
/* Tình trạng chính của một răng. Nội nha là ô tick riêng (nn) chứ không phải một
   trạng thái, vì răng đã nội nha rồi bọc sứ là chuyện thường ngày — gộp làm một
   thì mất thông tin. Các mặt sâu/trám để trong mảng `mat`. */
const TOOTH_STATES = [
  ['ok',      'Bình thường'],
  ['khac',    'Khác — tự ghi'],
  ['sau',     'Sâu răng'],
  ['lunglay', 'Lung lay'],
  ['filled',  'Đã trám'],
  ['noinha',  'Đã nội nha'],
  ['crown',   'Răng sứ'],
  ['thaolap', 'Răng tháo lắp'],
  ['implant', 'Implant'],
  ['missing', 'Mất răng'],
  ['chanrang','Chân răng'],
];
/* Dịch vụ cơ bản phòng khám làm thường xuyên. Bản cài cũ thiếu món nào thì tự thêm
   với giá 0 để quản lý điền — KHÔNG đụng vào giá của những món đã có. */
const DV_CO_BAN = [
  ['Trám răng',            'Trám răng'],
  ['Nha chu',              'Cạo vôi răng'],
  ['Nhổ răng',             'Nhổ răng vĩnh viễn'],
  ['Nhổ răng',             'Nhổ răng sữa'],
  ['Nhổ răng',             'Nhổ răng tiểu phẫu'],
  ['Điều trị tủy',         'Điều trị tủy'],
  ['Điều trị tủy',         'Điều trị tủy lại'],
  ['Điều trị tủy',         'Cắt chóp răng nhiễm trùng'],
  ['Thẩm mỹ',              'Đính đá răng'],
  ['Thẩm mỹ',              'Tẩy trắng răng'],
  ['Phục hình sứ',         'Phục hình răng sứ'],
  ['Phục hình tháo lắp',   'Phục hình tháo lắp — hàm khung'],
  ['Phục hình tháo lắp',   'Phục hình tháo lắp — mắc cài'],
  ['Phục hình tháo lắp',   'Phục hình tháo lắp — móc dẻo'],
  ['Phục hình tháo lắp',   'Phục hình tháo lắp — nhựa cường lực'],
];

/* Chỉ những tình trạng này mới còn thân răng để nói tới chuyện nội nha.
   Mất răng / implant / răng tháo lắp thì không có tủy mà điều trị. */
const trangThaiMau = s => s === 'Hoàn tất' ? 'ok' : s === 'Đang điều trị' ? 'info'
  : s === 'Chưa điều trị' ? 'warn' : 'mutedp';
/* 'crown' chỉ là mục để CHỌN trong ô tình trạng; lưu xuống vẫn là crownKL hoặc
   crownTS như cũ, nên sơ đồ, bản in và hồ sơ đã nhập không phải đổi gì. */
/* "Sâu răng" là một mục lớn; nông hay sâu hay đã vỡ đến tủy là mức độ bên trong,
   hỏi riêng cho gọn danh sách. Lưu xuống vẫn là sauNong / sauSau / sauTuy. */
/* Độ lung lay theo cách bảng nha chu vẫn ghi: I lắc ngang nhẹ, II lắc ngang rõ,
   III lắc được cả theo chiều dọc — răng độ III thường là chỉ định nhổ. */
const LL_MUC = [
  ['ll1', 'Độ I — lắc ngang nhẹ (dưới 1mm)'],
  ['ll2', 'Độ II — lắc ngang rõ (trên 1mm)'],
  ['ll3', 'Độ III — lắc được cả chiều dọc'],
];
const laLungLay = s => s === 'lunglay' || s === 'll1' || s === 'll2' || s === 'll3';
const oMucLungLay = sNay => `<div class="f full" id="oMucLL" style="display:${laLungLay(sNay) ? '' : 'none'}">
  <label>Độ lung lay</label><div class="check-row">${LL_MUC.map(([k, l]) =>
    `<label><input type="radio" name="mucLL" value="${k}"${(sNay === k || (!laLungLay(sNay) && k === 'll1')) ? ' checked' : ''}> ${l}</label>`).join('')}</div></div>`;

const SAU_MUC = [
  ['sauNong', 'Sâu ngà nông'],
  ['sauSau',  'Sâu ngà sâu'],
  ['sauTuy',  'Sâu đến tủy'],
];
const oMucSau = sNay => {
  const ds = SAU_MUC.concat(sNay === 'caries' ? [['caries', 'Chưa phân độ (hồ sơ cũ)']] : []);
  return `<div class="f full" id="oMucSau" style="display:${laSau(sNay) ? '' : 'none'}">
    <label>Mức độ sâu</label><div class="check-row">${ds.map(([k, l]) =>
      `<label><input type="radio" name="mucSau" value="${k}"${(sNay === k || (!laSau(sNay) && k === 'sauNong')) ? ' checked' : ''}
        onchange="Cust.doiMucSau()"> ${l}</label>`).join('')}</div></div>`;
};

const SU_LOAI = [['crownKL', 'Kim loại'], ['crownTS', 'Toàn sứ']];
/* Một cái răng sứ trong miệng luôn ở một trong hai vai: nó là RĂNG TRỤ (răng thật
   được mài rồi bọc) hay là NHỊP CẦU (răng giả treo giữa hai trụ, bên dưới không có
   chân răng). Hỏi riêng thay vì bắt chọn trong danh sách tình trạng, vì hai chuyện
   này độc lập: nhịp cầu cũng có loại kim loại hay toàn sứ như thường. */
const SU_VAI = [['tru', 'Răng trụ (răng thật bọc sứ)'], ['nhipcau', 'Nhịp cầu (răng giả treo)']];
/* TOOTH_STATES chỉ chứa MỤC LỚN. Tên đầy đủ của từng giá trị lưu xuống nằm ở đây —
   thiếu bảng này thì câu mô tả của răng sâu hay răng sứ bị rỗng. */
const TEN_TT = {
  ok: 'Bình thường', filled: 'Đã trám', noinha: 'Đã nội nha', thaolap: 'Răng tháo lắp',
  implant: 'Implant', missing: 'Mất răng', chanrang: 'Chân răng',
  sauNong: 'Sâu ngà nông', sauSau: 'Sâu ngà sâu', sauTuy: 'Sâu đến tủy',
  ll1: 'Lung lay độ I', ll2: 'Lung lay độ II', ll3: 'Lung lay độ III',
  crownKL: 'Răng sứ kim loại', crownTS: 'Răng sứ toàn sứ',
  caries: 'Sâu răng', pontic: 'Nhịp cầu',
};
const laSu = s => s === 'crown' || s === 'crownKL' || s === 'crownTS';
const laSau = s => s === 'sau' || s === 'sauNong' || s === 'sauSau' || s === 'sauTuy' || s === 'caries';
/* Giá trị hiện trong ô chọn mục lớn — mọi mức sâu gom về 'sau', mọi loại sứ về 'crown' */
const sChon = s => laSu(s) ? 'crown' : (laSau(s) ? 'sau' : (laLungLay(s) ? 'lunglay' : s));

/* Ba mức sâu răng — dùng ở chỗ nào chỉ cần biết "răng này đang sâu" */
const TT_SAU = ['sau', 'sauNong', 'sauSau', 'sauTuy', 'caries'];
/* Chọn được mặt răng: sâu ngà nông, sâu ngà sâu, đã trám. Răng vỡ lớn đến tủy thì
   mô răng gần như không còn, đánh dấu từng mặt không còn ý nghĩa. */
const TT_CO_MAT = ['sauNong', 'sauSau', 'filled', 'caries'];
/* Chân răng còn sót và răng đã nội nha cũng có thể nhiễm trùng vùng chóp */
/* Lỗ dò và sưng đáy hành lang là dấu nhiễm trùng vùng chóp — chỉ hỏi ở răng đã hở
   tủy và ở răng sứ (răng sứ đã chữa tủy vẫn có thể tái nhiễm). */
const TT_CO_CHOP = ['sauNong', 'sauSau', 'sauTuy', 'caries',
  'noinha', 'chanrang', 'crown', 'crownKL', 'crownTS'];
/* Nội nha nay là một MỤC LỚN riêng, nên không hỏi lại ở răng sâu hay răng đã trám —
   răng vừa sâu vừa đã chữa tủy thì chọn thẳng mục "Đã nội nha". Chỉ còn răng sứ giữ
   ô này, vì "đã nội nha rồi bọc sứ" là chuyện thường ngày. */
const TT_CO_NOI_NHA = ['crown', 'crownKL', 'crownTS'];
/* Hồ sơ cũ ghi 'caries' (sâu răng chưa phân độ). Không tự gán bừa một mức nào —
   giữ nguyên, chỉ cho hiện lại trong ô chọn của đúng cái răng đó, để lỡ mở ra
   lưu lại thì không bị nhảy về "Bình thường". */
/* Ngoài danh sách gợi ý còn cho tự ghi: bảng này không bao giờ phủ hết được mọi thứ
   gặp ở ghế. Chọn "Khác — tự ghi" rồi gõ vào ô bên cạnh; sơ đồ vẽ răng trung tính
   còn chữ tự ghi thì hiện nguyên văn ở phần mô tả. */
const oTinhTrang = (sNay, them, tuGhi) => {
  const v = sChon(sNay);
  const khac = v === 'khac';
  return `<select name="s"${them || ''}>${TOOTH_STATES
      .map(([k, l]) => `<option value="${k}"${v === k ? ' selected' : ''}>${l}</option>`).join('')}</select>
    <input name="sKhac" value="${h(tuGhi || '')}" placeholder="Tự ghi tình trạng, vd: nứt dọc thân răng"
      style="margin-top:8px;display:${khac ? '' : 'none'}" id="oTuGhi">`;
};
const oLoaiSu = (sNay, tNay) => `<div class="f full" id="oLoaiSu" style="display:${laSu(sNay) ? '' : 'none'}">
  <label>Loại răng sứ</label><div class="check-row">${SU_LOAI.map(([k, l]) =>
    `<label><input type="radio" name="loaiSu" value="${k}"${(sNay === k || (!laSu(sNay) && k === 'crownTS')) ? ' checked' : ''}> ${l}</label>`).join('')}</div>
  <label style="margin-top:8px">Vai trò trên cung hàm</label><div class="check-row">${SU_VAI.map(([k, l]) =>
    `<label><input type="radio" name="vaiSu" value="${k}"${((tNay && tNay.nhipCau ? 'nhipcau' : 'tru') === k) ? ' checked' : ''}> ${l}</label>`).join('')}</div></div>`;

/* 6 mặt răng. k = mã lưu, l = tên đầy đủ, z = vùng vẽ trên sơ đồ */
/* Mặt nhai đứng đầu vì sâu mặt nhai là thứ gặp nhiều nhất — để cuối thì lần nào
   cũng phải rê mắt qua năm mặt khác mới tới. */
const TOOTH_SURF = [
  ['NH', 'Mặt nhai',  'nhai'],
  ['G',  'Mặt gần',   'gan'],
  ['X',  'Mặt xa',    'xa'],
  ['N',  'Mặt ngoài', 'ngoai'],
  ['T',  'Mặt trong', 'trong'],
  ['C',  'Cổ răng',   'co'],
];
const APPT_STATUS = ['Chờ xác nhận','Đã xác nhận','Đang điều trị','Hoàn tất','Hủy'];
const TREAT_STATUS = ['Báo giá','Chưa điều trị','Đang điều trị','Hoàn tất'];
/* Ba trạng thái của TIẾN TRÌNH làm răng — "Báo giá" đứng ngoài vì đó là lúc chưa
   chốt, chưa tính vào công nợ. Bấm vào răng ở tab Điều trị thì chỉ thấy ba cái này. */
const TIEN_DO = [
  ['Chưa điều trị', 'warn'],
  ['Đang điều trị', 'info'],
  ['Hoàn tất',      'ok'],
];
const PAY_METHODS = ['Tiền mặt','Chuyển khoản','Quẹt thẻ'];

/* ================= Dữ liệu ================= */
const DB_KEY = 'nkhb_v1';
let db = null;

function seed() {
  /* Bản mới tinh: chỉ có bảng giá dịch vụ mẫu để dùng ngay, không có bệnh nhân giả. */
  const services = [];
  const svc = (group, name, price) => services.push({id: uid() + services.length, group, name, price});
  svc('Phục hình sứ','Mão sứ Zirconia',4500000); svc('Phục hình sứ','Mão sứ Titan',2500000);
  svc('Phục hình sứ','Mão toàn sứ Emax',6000000); svc('Phục hình sứ','Dán sứ Veneer',6000000);
  svc('Phục hình sứ','Cầu răng sứ (3 đơn vị)',10500000);
  svc('Phục hình tháo lắp','Hàm khung kim loại',3500000); svc('Phục hình tháo lắp','Hàm nhựa dẻo',2500000);
  svc('Phục hình tháo lắp','Răng tháo lắp (1 đơn vị)',500000);
  svc('Trám răng','Trám composite',450000); svc('Trám răng','Trám GIC',300000); svc('Trám răng','Trám cổ răng',350000);
  svc('Nhổ răng','Nhổ răng sữa',100000); svc('Nhổ răng','Nhổ răng vĩnh viễn',500000);
  svc('Nhổ răng','Nhổ răng khôn',1500000); svc('Nhổ răng','Tiểu phẫu răng khôn lệch',2500000);
  svc('Điều trị tủy','Điều trị tủy răng cửa',1200000); svc('Điều trị tủy','Điều trị tủy răng cối nhỏ',1800000);
  svc('Điều trị tủy','Điều trị tủy răng cối lớn',2500000);
  svc('Implant','Implant Hàn Quốc (trụ + mão)',16000000); svc('Implant','Implant Thụy Sĩ (trụ + mão)',25000000);
  svc('Chỉnh nha','Mắc cài kim loại (2 hàm)',30000000); svc('Chỉnh nha','Mắc cài sứ (2 hàm)',42000000);
  svc('Chỉnh nha','Máng trong suốt',60000000);
  svc('Nha chu','Cạo vôi răng + đánh bóng',300000); svc('Nha chu','Nạo túi nha chu (1 vùng)',800000);
  svc('Thẩm mỹ','Tẩy trắng răng tại ghế',1500000); svc('Thẩm mỹ','Gắn hột (đá) thẩm mỹ',800000);
  svc('Khác','Khám + tư vấn + chụp phim',150000); svc('Khác','Cắt chỉ / tái khám',0);

  /* Thông tin cơ sở lấy từ config.js — tệp duy nhất khác nhau giữa hai chi nhánh.
     Giá trị dự phòng giữ nguyên của Thời Đại để bản cũ chưa cập nhật config vẫn chạy
     y như trước. */
  const g = CFG('gio', {});
  return {ver: 1,
    clinic: {name:CFG('name','Nha Khoa Hoàng Bách - Thời Đại'),
             legal:CFG('legal','Công ty TNHH Nha Khoa Hoàng Bách – Thời Đại'),
             authority:CFG('authority','Sở Y tế An Giang'),
             addr:CFG('addr','C22 đường Lê Hồng Phong, phường Rạch Giá, tỉnh An Giang'),
             /* Dự phòng chỉ dùng cho bản CHƯA khai cấu hình. Chi nhánh nào cố ý để
                trống thì để trống — mượn số của chi nhánh kia là in sai số liên hệ
                lên phiếu thu và bệnh án. */
             phone:CFG('phone', laRachGia() ? '0986 262 242' : ''),
             taxCode:CFG('taxCode', laRachGia() ? '1702345688' : ''),
             maCSKCB:CFG('maCSKCB',''), maKH:CFG('maKH','KH'),
             phone2:CFG('phone2', laRachGia() ? '0707 262 242' : ''),
             caSangVao:g.caSangVao||'07:00', caSangRa:g.caSangRa||'12:00',
             caChieuVao:g.caChieuVao||'13:00', caChieuRa:g.caChieuRa||'17:00',
             treCho:5, wifiIp:'', viTri:'', banKinh:100},
    seq: {cust: 1, receipt: 1},
    services, staff: [], customers: [], treatments: [], receipts: [], rx: [],
    inventory: [], appointments: [], labs: [], attLog: [], bonuses: [], datlich: []};
}

async function load() {
  db = null;
  /* Đọc từ IndexedDB; máy cũ còn dữ liệu ở localStorage thì Kho tự chép sang một
     lần rồi mới xoá bản cũ (xem kho.js). */
  let raw = '';
  try { raw = await Kho.layChuoi(); }
  catch(e){
    /* Quá giờ: để nguyên db = null, KHÔNG dựng dữ liệu rỗng, KHÔNG save() */
    if (e && e.quaGio) return;
    raw = '';
  }
  /* Bản trên máy đang mã hóa: chưa mở khóa thì chưa có dữ liệu thật. Tuyệt đối
     KHÔNG gọi save() ở nhánh này — save() sẽ ghi đè bản mã hóa bằng dữ liệu rỗng. */
  if (typeof Mahoa !== 'undefined' && Mahoa.laGoi(raw)) {
    db = seed(); migrate();
    App.choMoKhoa = true;
    return;
  }
  try { if (raw) db = JSON.parse(raw); } catch(e){ db = null; }
  if (!db || !Array.isArray(db.customers)) db = seed();
  migrate(); save();
}
function save() {
  /* Chưa đọc được kho thì không có gì đúng để ghi — ghi là đè mất hồ sơ thật */
  if (typeof Kho !== 'undefined' && Kho.quaGio) return false;
  /* Bảng phân bổ tiền đã thu tính sẵn cho nhanh — dữ liệu đổi thì phải tính lại */
  if (typeof QT !== 'undefined') QT._thu = null;
  _noBang = null;          /* dữ liệu vừa đổi — bảng tra công nợ phải dựng lại */
  /* Ghi vết trước khi lưu: quet() so dữ liệu với bản chụp lần trước rồi thêm dòng
     vào db.vet, nên phải chạy trước khi đóng gói db xuống localStorage. */
  if (typeof Vet !== 'undefined') { try { Vet.quet(); } catch(e){} }
  /* Hẹn đẩy lên đám mây — gom nhiều lần lưu liên tiếp thành một lần */
  if (typeof Sync !== 'undefined' && Sync.hen) { try { Sync.hen(); } catch(e){} }
  const chuoi = JSON.stringify(db);
  if (typeof Mahoa !== 'undefined' && Mahoa.bat()) { Mahoa.ghi(chuoi); return; }
  /* Ghi qua Kho: IndexedDB nếu dùng được, không thì lùi về localStorage. Lệnh ghi
     chạy nền nên save() vẫn trả về ngay như trước. */
  try {
    if (Kho.datChuoi(chuoi) !== false) return;
    throw new Error('Kho đầy');
  } catch(e) {
    /* Kho trên máy đầy. Thứ ĐƯỢC PHÉP mất là nhật ký, không phải hồ sơ bệnh nhân —
       nên bỏ bớt nhật ký rồi ghi lại. Im lặng nuốt lỗi ở đây là mất dữ liệu mà không
       ai biết, nên vẫn phải báo ra một lần. */
    let cuu = false;
    if (db.vet && db.vet.length > 200) {
      db.vet = db.vet.slice(-200);
      try { cuu = Kho.datChuoi(JSON.stringify(db)) !== false; } catch(e2){}
    }
    if (!App._daBaoDay) {
      App._daBaoDay = true;
      setTimeout(() => App.modal(cuu ? 'Kho dữ liệu trên máy đã đầy' : 'KHÔNG LƯU ĐƯỢC DỮ LIỆU', `
        <div class="note-block warn-block">${cuu
          ? 'Máy này hết chỗ lưu nên phần mềm đã <b>rút gọn nhật ký lưu vết</b> để giữ lại hồ sơ bệnh nhân. Hồ sơ không mất.'
          : '<b>Máy này hết chỗ lưu và phần mềm không ghi xuống được.</b> Những gì vừa nhập chỉ đang nằm trong bộ nhớ tạm — tải lại trang là mất.'}</div>
        <div class="note-block">Làm ngay theo thứ tự:<br>
          1. Bấm nút <b>⟳ đồng bộ</b> trên thanh đầu để đẩy dữ liệu lên đám mây.<br>
          2. Bấm nút <b>⬇ sao lưu</b> để tải một bản về máy.<br>
          3. Rồi mới tải lại trang.</div>
        <div class="form-actions"><button class="btn primary" onclick="App.closeModal()">Đã hiểu</button></div>`), 50);
    }
  }
}
/* Nâng cấp dữ liệu cũ về một ô địa chỉ duy nhất (số nhà + đường gộp chung) */
/* Phần mềm chạy thử xong ở Gò Quao, nay chuyển sang chi nhánh Thời Đại (Rạch Giá).
   Chỉ thay những ô còn ĐÚNG giá trị cũ — ô nào quản lý đã tự sửa thì giữ nguyên, vì
   sửa đè lên thứ người ta cố ý đặt là mất dữ liệu thật. Gọi cả sau khi kéo cài đặt từ
   đám mây, vì đám mây có thể còn giữ bản Gò Quao của máy chưa cập nhật.
   Trả về true nếu có đổi. */
/* Máy này đang chạy bản của chi nhánh nào — đọc từ config.js. Bản cũ chưa có mục `id`
   thì coi như Rạch Giá, đúng như hành vi trước nay. */
function laRachGia() { return String(CFG('id', 'RG')).toUpperCase() === 'RG'; }

function veThoiDai() {
  const cl = db.clinic || (db.clinic = {});
  const ve = [
    ['name',    'Nha Khoa Hoàng Bách - Gò Quao', 'Nha Khoa Hoàng Bách - Thời Đại'],
    ['legal',   'Công ty TNHH Nha Khoa Hoàng Bách – Gò Quao', 'Công ty TNHH Nha Khoa Hoàng Bách – Thời Đại'],
    ['addr',    'Số 33 đường 3/2, Xã Gò Quao, An Giang', 'C22 đường Lê Hồng Phong, phường Rạch Giá, tỉnh An Giang'],
    ['phone',   '0776 262 242', '0986 262 242'],
    ['taxCode', '', '1702345688'],
  ];
  let doi = false;
  ve.forEach(([k, cu, moi]) => { if ((cl[k] || '') === cu) { cl[k] = moi; doi = true; } });
  if (cl.tenGQ) { delete cl.tenGQ; doi = true; }
  /* Từ v303 mã khách Thời Đại là RG-, thôi dùng KH- */
  if (String(cl.maKH || '').trim().toUpperCase() === 'KH') { cl.maKH = 'RG'; doi = true; }
  if (gioTan19(cl)) doi = true;
  if (gioVao8(cl)) doi = true;
  return doi;
}

/* Từ 01/01/2027 Thời Đại tan ca 19:00 cả bảy ngày (Toàn chốt 28/12/2026). Xét theo nội dung
   chứ không đánh cờ: bản giờ trên đám mây có thể đè lên máy này, cờ thì còn mà mốc đã mất.
   Đã có mốc nào từ ngày đó trở đi thì để nguyên, vì đó là giờ quản lý tự đặt. Máy mới chưa
   tải được giờ thật (caLS trống) cũng không tự dựng. */
const TU_2027 = '2027-01-01';
function gioTan19(cl) {
  const ls = Array.isArray(cl.caLS) ? cl.caLS.filter(x => x && x.chung) : [];
  if (!ls.length || ls.some(x => (x.tu || '') >= TU_2027)) return false;
  const cuoi = ls.reduce((a, b) => ((b.tu || '') >= (a.tu || '') ? b : a));
  const moi = JSON.parse(JSON.stringify({tu: TU_2027, chung: cuoi.chung, tuan: cuoi.tuan || {}}));
  moi.chung.chieuRa = '19:00';
  Object.values(moi.tuan).forEach(x => { if (x) x.chieuRa = '19:00'; });
  cl.caLS.push(moi);
  return true;
}

/* Từ 01/01/2027 Thời Đại vào ca sáng 08:00 (Toàn 01/01/2027). Chỉ đổi mốc đúng ngày đó và chỉ khi còn là 07:00. */
function gioVao8(cl) {
  if (!laRachGia()) return false;
  let doi = false;
  (Array.isArray(cl.caLS) ? cl.caLS : []).forEach(x => {
    if (!x || x.tu !== TU_2027 || !x.chung) return;
    [x.chung, ...Object.values(x.tuan || {})].forEach(c => { if (c && c.sangVao === '07:00') { c.sangVao = '08:00'; doi = true; } });
  });
  return doi;
}

function migrate() {
  /* Trước đây chỉ có một mốc "giờ vào ca". Nay là hai buổi: sáng 7–12, chiều 13–17. */
  const cl = db.clinic || (db.clinic = {});
  if (!cl.caSangVao) {
    cl.caSangVao  = '07:00';   /* giờ thật của phòng khám, không lấy mốc 08:00 cũ */
    cl.caSangRa   = '12:00';
    cl.caChieuVao = '13:00';
    cl.caChieuRa  = '17:00';
  }
  if (cl.treCho == null) cl.treCho = 5;
  /* Mã liên thông đơn thuốc quốc gia của hai chi nhánh, đã được Sở Y tế phê duyệt.
     Nạp sẵn một lần cho khỏi gõ tay; sửa được trong Cài đặt → Liên thông đơn thuốc.
     Đánh dấu để lần sau không đè lên những gì quản lý đã sửa. */
  if (!cl.dtCoSo) {
    cl.dt = Object.assign({}, cl.dt, {coSo: [
      {ma: '91AQL', ten: 'Thời Đại — Rạch Giá'},
      {ma: '91AQM', ten: 'Gò Quao'},
    ]});
    cl.dtCoSo = 1;
  }
  /* Bảng giá lab xếp lại theo đúng tên trong bảng giá dịch vụ. Đổi tên những dòng
     tương đương và bổ sung loại còn thiếu, nhưng KHÔNG đụng tới giá quản lý đã chỉnh
     tay — chỉ thêm giá 0 cho loại hoàn toàn mới, để quản lý tự điền. */
  if (!cl.giaLabV2 && typeof GiaLab !== 'undefined') {
    const ds = db.giaLab || (db.giaLab = []);
    ds.forEach(x => { const t = GiaLab.DOI_TEN[x.n]; if (t) x.n = t; });
    GiaLab.MAC_DINH.forEach(m => {
      const co = ds.find(x => Combo.norm(x.n || '') === Combo.norm(m.n));
      if (co) { co.g = m.g; if (!co.d) co.d = m.d; }
      else ds.push(Object.assign({id: uid()}, m));
    });
    ds.forEach(x => { if (!x.g) x.g = 'Khác'; });
    cl.giaLabV2 = 1;
  }
  /* Bỏ các dịch vụ còn chữ "nội nha" khỏi danh mục. Nhóm đã đổi tên thành "Điều trị
     tủy" từ trước, chỉ còn hai mục trong nhóm Trám răng sót lại cách gọi cũ.
     Chỉ dọn DANH MỤC để chọn từ nay về sau — hạng mục điều trị đã lập vẫn giữ nguyên
     tên và giá lúc chốt, vì chúng lưu tên riêng chứ không trỏ về danh mục. */
  if (!cl.boNoiNha) {
    const bo = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '')
                      .replace(/đ/g, 'd').toLowerCase();
    db.services = (db.services || []).filter(x => !bo(x.name).includes('noi nha'));
    cl.boNoiNha = 1;
  }
  /* Đổi tên và địa chỉ phòng khám một lần cho các máy đã cài. Đánh dấu để lần sau
     không đè lên nữa — quản lý vẫn sửa lại được trong Cài đặt. */
  /* CHỈ chi nhánh Rạch Giá mới chạy mấy bước ép-về-Thời-Đại này. Bản Gò Quao dùng
     chung mã nguồn, nếu không khoá lại thì cứ mở app lên là tên, địa chỉ, điện thoại
     của Gò Quao bị đổi về Thời Đại — và veThoiDai() không có cờ chặn nên nó đổi lại
     sau MỖI lần khởi động lẫn mỗi lần kéo cài đặt từ đám mây. */
  if (laRachGia()) {
    if (!cl.tenTD) {
      cl.name = CFG('name', 'Nha Khoa Hoàng Bách - Thời Đại');
      cl.addr = CFG('addr', 'C22 đường Lê Hồng Phong, phường Rạch Giá, tỉnh An Giang');
      cl.tenTD = 1;
    }
    veThoiDai();
  }
  /* Giờ thật của cơ sở Thời Đại từ 04/10/2026: thứ Hai–thứ Sáu đóng cửa 19:00,
     thứ Bảy và Chủ nhật đóng cửa 17:00; nghỉ trưa 12:00–13:30 mọi ngày.
     Đặt một lần rồi đánh dấu, sau đó quản lý tự sửa trong Nhân sự → Chấm công. */
  if (laRachGia() && !cl.caTD) {
    cl.caSangVao = '08:00'; cl.caSangRa = '12:00';
    cl.caChieuVao = '13:30'; cl.caChieuRa = '19:00';
    const tuan = {};
    for (let i = 0; i < 7; i++) {
      tuan[String(i)] = {sangVao:'08:00', sangRa:'12:00', chieuVao:'13:30',
                         chieuRa: (i === 0 || i === 6) ? '17:00' : '19:00'};
    }
    cl.caTuan = tuan;
    cl.caTD = 1;
  }
  /* Tiền tố mã khách: máy đang chạy mà chưa khai thì ĐỌC NGAY TỪ HỒ SƠ ĐÃ CÓ, lấy
     tiền tố nào xuất hiện nhiều nhất. Không đoán theo cấu hình — đoán sai là khách
     mới mang mã khác hẳn khách cũ, nhìn vào tưởng hai phòng khám. */
  if (!cl.maKH) {
    const dem = {};
    (db.customers || []).forEach(c => {
      const m = String(c.code || '').match(/^([A-Za-z]+)-/);
      if (m) dem[m[1].toUpperCase()] = (dem[m[1].toUpperCase()] || 0) + 1;
    });
    const hay = Object.keys(dem).sort((a, b) => dem[b] - dem[a])[0];
    cl.maKH = hay || CFG('maKH', 'KH');
    if (laRachGia() && cl.maKH === 'KH') cl.maKH = 'RG';
  }
  /* Tên và địa chỉ trên máy có lúc bị rút gọn thành "Nha Khoa Hoàng Bách" / "Rạch
     Giá, An Giang" — in lên phiếu thu và bệnh án thì thiếu, giấy tờ phải ghi đủ tên
     pháp nhân và địa chỉ. Đặt lại đúng MỘT LẦN theo cấu hình chi nhánh, rồi đánh dấu
     để không đè lên những gì quản lý tự sửa sau này. */
  if (!cl.tenDu) {
    const duTen = CFG('name', ''), duAddr = CFG('addr', '');
    if (duTen && (cl.name || '').length < duTen.length) cl.name = duTen;
    if (duAddr && (cl.addr || '').length < duAddr.length) cl.addr = duAddr;
    if (!cl.legal) cl.legal = CFG('legal', '');
    cl.tenDu = 1;
  }
  /* Số điện thoại phòng khám — điền một lần cho máy nào chưa có */
  if (!cl.phone) cl.phone = CFG('phone', laRachGia() ? '0986 262 242' : '');
  if (!cl.phone2) cl.phone2 = CFG('phone2', laRachGia() ? '0707 262 242' : '');
  /* Máy Gò Quao lỡ nhận số của Thời Đại từ bản trước thì gỡ ra một lần */
  if (!laRachGia() && !cl.soDaDon) {
    if (!CFG('phone2', '') && cl.phone2 === '0707 262 242') cl.phone2 = '';
    if (!CFG('phone', '') && cl.phone === '0986 262 242') cl.phone = '';
    cl.soDaDon = 1;
  }
  delete cl.shiftStart;
  /* Sơ đồ răng cũ chỉ có một trạng thái mỗi răng: 'rct' (điều trị tủy) và 'crown'
     (bọc sứ chung). Nay nội nha là ô tick riêng, còn răng sứ tách kim loại / toàn sứ.
     Bản cũ không ghi rõ loại sứ nên chuyển tạm về "toàn sứ" — cần thì sửa lại tay. */
  (db.customers || []).forEach(c => {
    ['teeth', 'teethKH', 'teethST'].forEach(lop => {
      if (!c[lop]) return;
      Object.keys(c[lop]).forEach(n => {
        const t = c[lop][n]; if (!t) return;
        /* 'rct' cũ = đã điều trị tủy. Nội nha nay là ô tick, mà ô này chỉ mở với răng
           còn thân để phục hồi — răng đã nội nha thì luôn có phục hồi, nên xếp vào
           "đã trám"; răng nào thực tế bọc sứ thì sửa lại tay. */
        if (t.s === 'rct') { t.s = 'filled'; t.nn = true; }
        if (t.s === 'crown') t.s = 'crownTS';
        if (!Array.isArray(t.mat)) t.mat = [];
        /* Răng mất / implant / tháo lắp thì không còn tủy để nội nha */
        if (t.nn && !TT_CO_NOI_NHA.includes(t.s)) t.nn = false;
      });
    });
  });
  /* Thứ tự nhân viên do quản lý tự kéo thả. Phải lưu thành số trên từng người thì
     các máy khác đồng bộ về mới giữ đúng thứ tự — thứ tự trong mảng không đồng bộ được. */
  if (Array.isArray(db.staff)) {
    db.staff.forEach((st, i) => { if (typeof st.thuTu !== 'number') st.thuTu = i; });
    db.staff.sort((a, b) => a.thuTu - b.thuTu);
  }
  /* Quy trình công đoạn: lần đầu thì nạp bảng gốc của phòng khám. Đã có rồi thì chỉ
     bổ sung quy trình mới, KHÔNG đè lên tỷ lệ quản lý đã chỉnh. */
  /* "Nhịp cầu" trước là một tình trạng riêng, nay là VAI TRÒ của răng sứ. Bản cũ
     không ghi rõ sứ loại gì nên tạm để toàn sứ — sửa lại tay nếu là kim loại. */
  (db.customers || []).forEach(c => ['teeth','teethKH','teethST'].forEach(lop => {
    Object.values(c[lop] || {}).forEach(t => {
      if (t && t.s === 'pontic') { t.s = 'crownTS'; t.nhipCau = true; }
    });
  }));
  /* Trước đây gọi là "Chờ điều trị" — phòng khám quen nói "Chưa điều trị" */
  (db.treatments || []).forEach(t => { if (t.status === 'Chờ điều trị') t.status = 'Chưa điều trị'; });
  if (!db.quyTrinh) db.quyTrinh = [];
  /* Chẩn đoán ghi trên sơ đồ kế hoạch TRƯỚC bản v128 chưa có dòng tương ứng trong
     bảng Chẩn đoán, vì lúc đó hai chỗ còn là hai kho rời nhau. Dựng lại một lần cho
     hồ sơ cũ, rồi đánh dấu để lần sau không dựng lại những dòng đã bị xóa có chủ ý. */
  if (!db.donCD) {
    let dem = 0;
    (db.customers || []).forEach(c => {
      const kho = c.teethKH || {};
      Object.keys(kho).forEach(n => {
        const icd = kho[n] && kho[n].chanDoan;
        if (!icd) return;
        const ds = ((c.record || {}).vanDe) || [];
        if (ds.some(v => String(v.rang) === String(n) && v.icd === icd)) return;
        Cust.vanDeTuRang(c, n, icd);
        dem++;
      });
      if (dem) Cust.dongBoChanDoan(c);
    });
    db.donCD = 1;
    if (dem) setTimeout(() => App.toast('Đã đưa ' + dem + ' chẩn đoán cũ trên sơ đồ vào bảng Chẩn đoán'), 1200);
  }
  /* Kế hoạch lập trước v129 chưa có hạng mục điều trị, vì hồi đó còn phải bấm "Đưa
     vào điều trị" từng dòng. Nay nút đó bỏ rồi nên phải dựng nốt cho hồ sơ cũ, không
     thì mấy dòng đó mắc kẹt mãi trong kế hoạch mà không vào được công nợ. */
  /* Máy đã cài trước v139 thì qt_noinha và qt_tram đã có sẵn, vòng nạp chỉ thêm kỹ
     thuật CÒN THIẾU nên không đụng tới phần danh mục riêng của chúng. Bổ sung một lần. */
  if (!db.donTreEm) {
    [['qt_noinha', 'Điều trị tủy + trám răng sữa'], ['qt_tram', 'Trám răng sữa (GIC)']].forEach(([id, ten]) => {
      const q = (db.quyTrinh || []).find(x => x.id === id); if (!q) return;
      q.dv = q.dv || [];
      if (!q.dv.some(x => Combo.norm(x) === Combo.norm(ten))) { q.dv.push(ten); q._up = Date.now(); }
    });
    db.donTreEm = 1;
  }
  if (!db.donHM) {
    let them = 0;
    (db.customers || []).forEach(c => {
      const kho = c.teethKH || {};
      Object.keys(kho).forEach(n => {
        const ten = kho[n] && kho[n].dichVu;
        if (!ten) return;
        if (Cust.hangMucCua(c, n)) return;
        /* Nút cũ tạo hạng mục KHÔNG kèm dấu tuRang — nhận lại chính nó thay vì đẻ bản sao */
        const cu = (db.treatments || []).find(t => t.customerId === c.id && !t.tuRang
          && String(t.tooth || '') === String(n) && Combo.norm(t.name || '') === Combo.norm(ten));
        if (cu) { cu.tuRang = String(n); return; }
        const dv = (db.services || []).find(x => Combo.norm(x.name || '') === Combo.norm(ten));
        const gia = dv ? (+dv.price || 0) : 0;
        db.treatments.push({id: uid(), customerId: c.id, tuRang: String(n), tooth: String(n),
          name: dv ? dv.name : ten, group: dv ? dv.group : 'Khác', serviceId: dv ? dv.id : '',
          donGia: gia, sl: 1, giamPct: 0, giamTien: 0, price: gia,
          status: 'Chưa điều trị', doctorId: '', assistantId: '', date: todayISO(), cd: []});
        them++;
      });
      (c.keHoachKhac || []).forEach(k => {
        if (!k.dichVu || Cust.hangMucKH(c, k.id)) return;
        const dv = (db.services || []).find(x => Combo.norm(x.name || '') === Combo.norm(k.dichVu));
        const gia = dv ? (+dv.price || 0) : 0;
        db.treatments.push({id: uid(), customerId: c.id, tuKH: k.id, tooth: '',
          name: dv ? dv.name : k.dichVu, group: dv ? dv.group : 'Khác', serviceId: dv ? dv.id : '',
          donGia: gia, sl: 1, giamPct: 0, giamTien: 0, price: gia,
          status: 'Chưa điều trị', doctorId: '', assistantId: '', date: todayISO(), cd: []});
        them++;
      });
    });
    db.donHM = 1;
    if (them) setTimeout(() => App.toast('Đã lập ' + them + ' hạng mục điều trị cho kế hoạch cũ'), 1800);
  }
  /* Sổ ghi nhận sự việc và phiếu đánh giá thưởng hiệu quả tháng (danhgia.js) */
  if (!db.ghiNhan) db.ghiNhan = [];
  if (!db.danhGia) db.danhGia = [];
  if (!db.bangLuong) db.bangLuong = [];
  /* Sổ chi: "chi" là từng khoản chi theo ngày, "chiVanHanh" là chi phí cố định hằng
     tháng (thuê bằng, thuê nhà, BHXH…) — mỗi khoản một dòng cho mỗi tháng. Tách hai
     bảng vì khác nhau về bản chất: khoản ngày phát sinh bất chợt, khoản vận hành thì
     biết trước và lặp lại. Báo cáo lãi lỗ cộng cả hai. */
  if (!db.chi) db.chi = [];
  if (!db.chiVanHanh) db.chiVanHanh = [];
  /* Nhật ký chăm sóc khách hàng — thay ba tab trong sổ Excel CSKH */
  if (!db.cskh) db.cskh = [];
  /* Đơn xin nghỉ / về sớm / vào trễ */
  if (!db.nghiPhep) db.nghiPhep = [];
  if (!db.loiNS) db.loiNS = [];
  /* Thông tin từng lab: địa chỉ, điện thoại, số tài khoản để chuyển tiền (v254) */
  if (!db.labInfo) db.labInfo = [];
  /* Trước khi có vai trò Media, Kế toán, người làm hai việc này bị xếp vào Lễ tân —
     chuyển một lần theo chức danh; ai quản lý đã cố ý đặt khác thì để nguyên */
  if (!db.clinic) db.clinic = {};
  if (!db.clinic.vaiMoi1) {
    (db.staff || []).forEach(s => {
      const g = guessRole(s.role);
      if (s.perm === 'letan' && (g === 'media' || g === 'ketoan')) { s.perm = g; s._up = Date.now(); }
    });
    db.clinic.vaiMoi1 = true;
  }
  /* Bảng giá gia công lab: lần đầu nạp bảng mặc định, sau đó để quản lý tự sửa */
  if (!db.giaLab) db.giaLab = GiaLab.MAC_DINH.map(x => Object.assign({id: uid()}, x));
  QT.MAU.forEach(m => {
    if (!db.quyTrinh.some(q => q.id === m.id)) db.quyTrinh.push(JSON.parse(JSON.stringify(m)));
  });
  /* v284: kỹ thuật nào chưa có công đoạn Tư vấn thì thêm vào ĐẦU, mức 10% tỷ trọng
     (1% nhóm 10, 3% nhóm 30) như các kỹ thuật khác. Chạy một lần; bỏ qua kỹ thuật đã ẩn,
     kỹ thuật không chia (CĐHA) và kỹ thuật chưa có công đoạn nào. Sau đó quản lý tự xoá
     hay sửa % thì giữ nguyên, không thêm lại. */
  if (!db.clinic.tuVan1) {
    (db.quyTrinh || []).forEach(q => {
      if (q.an || q.khongChia || !(q.buoc || []).length) return;
      if (q.buoc.some(b => Combo.norm(b.t || '').includes('tu van'))) return;
      const m = QT.MAU.find(x => x.id === q.id);
      const goc = m && m.buoc[0] && Combo.norm(m.buoc[0].t).includes('tu van') ? m.buoc[0] : null;
      let b = goc ? goc.b : q.id + '_tv';
      if (q.buoc.some(x => x.b === b)) b = 'b' + uid();
      q.buoc.unshift(Object.assign({tt:10, p10:1, p30:3}, goc || {}, {b, t:'Tư vấn'}));
      q._up = Date.now();
    });
    db.clinic.tuVan1 = 1;
  }
  /* v286: thêm Tư vấn 10 làm 4 kỹ thuật vượt 100 (110) — hạ các bước còn lại cho tổng
     về đúng 100: Cạo vôi 50/50 → 45/45; Dự phòng (Vecni, Gắn hột là hai việc thay nhau,
     mỗi việc đủ 100) và 2 kỹ thuật trẻ em 100 → 90. Chỉ đổi bước còn đúng số cũ, quản lý
     đã tự sửa thì để nguyên. %, nhóm 10 = tỷ trọng × 10%, nhóm 30 = tỷ trọng × 30%. */
  if (!db.clinic.tuVan2) {
    const HA = {qt_caovoi:[50,45], qt_duphong:[100,90], qt_tre_dp:[100,90], qt_tre_mao:[100,90]};
    (db.quyTrinh || []).forEach(q => {
      const h = HA[q.id];
      if (!h || q.an) return;
      const tv = (q.buoc || []).find(b => Combo.norm(b.t || '').includes('tu van'));
      if (!tv || +tv.tt !== 10) return;
      let doi = false;
      q.buoc.forEach(b => {
        if (b === tv || b.tien != null || +b.tt !== h[0]) return;
        b.tt = h[1]; b.p10 = +(h[1] * 0.1).toFixed(2); b.p30 = +(h[1] * 0.3).toFixed(2);
        doi = true;
      });
      if (doi) q._up = Date.now();
    });
    db.clinic.tuVan2 = 1;
  }
  /* Đặt chốt / đổi vật liệu (02/01/2027): là phần CỘNG THÊM 10%, không nằm trong tổng
     các công đoạn. Trước đây là dòng "Trám kết thúc CÓ ĐẶT CHỐT" 20% tick THAY cho trám
     kết thúc. Giữ dòng đó cho ca đã ghi (cu) để tiền công cũ không đổi, thêm dòng mới.
     Quản lý đã tự sửa số khác thì không đụng. Chạy lại mỗi lần mở app cũng vô hại vì
     dòng cũ đã mang cờ cu. */
  {
    const q = (db.quyTrinh || []).find(x => x.id === 'qt_noinha'), ds = (q && q.buoc) || [];
    const i = ds.findIndex(b => b.b === 'nn_tramchot'), c = ds[i];
    if (c && !c.cu && c.tien == null && +c.tt === 20 && +c.p10 === 2 && +c.p30 === 6
        && ds.some(b => b.b === 'nn_tram') && !ds.some(b => b.b === 'nn_chot')) {
      c.cu = 1; c.thay = 'nn_tram';
      ds.splice(i + 1, 0, {b:'nn_chot', t:'Có đặt chốt / đổi vật liệu', tt:10, p10:1, p30:3, them:1});
      q._up = Date.now();
    }
  }
  /* Danh sách 15 dịch vụ cơ bản trước đây được TỰ THÊM LẠI mỗi lần mở app nếu thiếu.
     Nay đã có bảng giá chính thức 140 món thay thế, nên bỏ hẳn việc tự thêm — không thì
     mỗi lần mở app nó lại dựng lại 15 món giá 0 trùng tên với bảng giá, làm ô gợi ý
     đầy dòng na ná nhau. Món nào đã lỡ thêm thì gom lại một lần ở dưới. */
  if (Array.isArray(db.services) && !db.donDV) {
    const chinh = (typeof BANG_GIA !== 'undefined') ? new Set(BANG_GIA.map(x => Combo.norm(x.n))) : null;
    if (chinh) {
      /* Bỏ những món giá 0 do bản cũ tự thêm, khi bảng giá chính thức đã có món tương ứng */
      db.services = db.services.filter(x => x.price || x.mienPhi || !DV_CO_BAN.some(([, t]) => Combo.norm(t) === Combo.norm(x.name || '')));
      db.donDV = 1;
    }
  }
  /* Gộp dịch vụ trùng tên (bỏ dấu), giữ bản có giá */
  if (Array.isArray(db.services)) {
    const giu = new Map();
    db.services.forEach(x => {
      const k = Combo.norm(x.name || ''); if (!k) return;
      const cu = giu.get(k);
      if (!cu || (!cu.price && x.price)) giu.set(k, x);
    });
    if (giu.size !== db.services.length) db.services = [...giu.values()];
  }
  /* Trước đây BA-18 lưu theo TỪNG ĐỢT, nên một khách nhiều đợt là nhiều bệnh án —
     sai với quy định (mỗi người bệnh chỉ có một bệnh án ngoại trú). Gộp về bệnh án
     chung của khách: lấy bản mới nhất, chỉ điền vào ô nào bệnh án chung còn trống.
     KHÔNG xóa bản cũ trong đợt, để còn đối chiếu. */
  if (!db.gopBA18) {
    (db.episodes || []).slice()
      .sort((a, b) => (a.tuNgay || '') < (b.tuNgay || '') ? -1 : 1)
      .forEach(ep => {
        const d = (ep.phieu || {}).ba18; if (!d) return;
        const c = (db.customers || []).find(x => x.id === ep.customerId); if (!c) return;
        if (!c.record) c.record = {};
        Object.keys(d).forEach(k => {
          if (k === '_at' || k === 'dienBien' || k === 'vanDe') return;
          if (d[k] !== '' && d[k] != null && (c.record[k] === '' || c.record[k] == null)) c.record[k] = d[k];
        });
        c._up = Date.now();
      });
    db.gopBA18 = 1;
  }
  /* Chẩn đoán cũ chỉ là hai dòng chữ. Dựng thành danh sách vấn đề để thêm bớt được. */
  (db.customers || []).forEach(c => {
    const r = c.record; if (!r || r.vanDe) return;
    r.vanDe = [];
    if (r.chanDoan) r.vanDe.push({id: uid(), icd: r.chanDoan, rang: '', ngay: c.createdAt || '', tinhTrang: 'Đang điều trị', note: ''});
  });
  /* Diễn biến điều trị cũ (kể cả bản nhập từ sổ Google Sheet) chưa có mã riêng,
     nên không sửa từng dòng được. Gắn mã cho chúng. */
  (db.customers || []).forEach(c => {
    ((c.record || {}).dienBien || []).forEach(v => { if (v && !v.id) v.id = uid(); });
  });
  (db.customers || []).forEach(c => {
    if (c.addr1 && !c.street) { c.street = String(c.addr1).trim(); }
    delete c.addr1;
    if (c.houseNo) {
      c.street = [String(c.houseNo).trim(), String(c.street || '').trim()].filter(Boolean).join(' ');
      delete c.houseNo;
    }
  });
}

/* Truy vấn */
const custById = id => db.customers.find(c => c.id === id);
/* Địa chỉ đầy đủ, viết theo lối quen thuộc: số nhà → đường → phường/xã → tỉnh */
/* Địa chỉ theo địa giới mới; nếu hồ sơ đến từ sổ cũ thì ghi kèm địa chỉ cũ trong ngoặc */
const fullAddr = c => {
  const now = [c.street, c.ward, c.province].filter(Boolean).join(', ');
  return c.oldAddr ? (now + ' (trước: ' + c.oldAddr + ')') : now;
};
/* Ô tìm khách hàng: gõ tên, số điện thoại hoặc mã KH đều ra */
const custLabel = c => c ? c.name + ' · ' + (c.code || (c.phone ? c.phone + ' (chưa có mã)' : 'chưa có mã')) : '';
const custOptions = () => db.customers.map(c => ({t: custLabel(c), s: c.phone || ''}));
/* Khớp cả nhãn "TÊN · MÃ" trước rồi mới tới mã trần: từ v304 hai khách có thể trùng mã,
   dò theo mã trước là chọn nhầm người. */
function khachTuNhan(v){
  const code = String(v).split('·').pop().trim();
  return db.customers.find(x => custLabel(x) === v) || (code && db.customers.find(x => x.code === code)) || null;
}
function pickCustomerInto(v, inp){
  const c = khachTuNhan(v);
  const hid = inp.form && inp.form.querySelector('[name=customerId]');
  if (hid) hid.value = c ? c.id : '';
}
const staffById = id => db.staff.find(s => s.id === id);
/* Phiếu thu đánh dấu HỦY thì không còn là tiền: không vào doanh thu, không trừ công nợ,
   không vào hoa hồng, không vào bảng lương. Nhưng vẫn nằm nguyên trong danh sách —
   gạch ngang, kèm tên người hủy, giờ hủy và lý do. Xóa hẳn một chứng từ tiền là mất
   dấu, hỏi lại không ai trả lời được; đánh dấu thì vẫn truy được. */
const ptSong = r => !!r && !r.huy;
/* Công nợ của từng khách.
   Trước đây hàm này quét TOÀN BỘ db.treatments và db.receipts mỗi lần được gọi. Với
   558 khách của Rạch Giá thì không ai thấy gì, nhưng Gò Quao có 6.002 khách và 17.183
   phiếu thu, mà riêng màn Tổng quan gọi tới ba lần cho mỗi khách — thành hơn 300 triệu
   phép so sánh, mở màn hình mất hơn 7 giây.
   Nay quét MỘT lần dựng bảng tra theo mã khách, rồi tra thẳng. Bảng bị xoá mỗi lần
   save() nên không bao giờ trả về số cũ. */
let _noBang = null;
function _dungNoBang(){
  const b = {}, t = {};
  (db.treatments || []).forEach(x => {
    if (!x || !x.customerId || x.status === 'Báo giá') return;
    b[x.customerId] = (b[x.customerId] || 0) + (+x.price || 0);
  });
  (db.receipts || []).forEach(r => {
    if (!r || !r.customerId || r.old || !ptSong(r)) return;
    t[r.customerId] = (t[r.customerId] || 0) + (+r.amount || 0);
  });
  const m = {};
  Object.keys(b).forEach(id => { m[id] = Math.max(0, b[id] - (t[id] || 0)); });
  return (_noBang = m);
}
const custDebt = c => {
  if (!c || !c.id) return 0;
  return (_noBang || _dungNoBang())[c.id] || 0;
};
const custLastVisit = c => { const ds = db.receipts.filter(r => r.customerId===c.id).map(r=>r.date).concat(db.appointments.filter(a=>a.customerId===c.id && a.date<=todayISO()).map(a=>a.date)); return ds.sort().pop() || ''; };
const icdName = code => { const f = ICD.find(i => i[0] === code); return f ? f[0]+' — '+f[1] : (code || ''); };
/* Đọc số tiền thành chữ — phiếu thu bắt buộc có dòng "bằng chữ" */
const DOC_SO = ['không','một','hai','ba','bốn','năm','sáu','bảy','tám','chín'];
function doc3(n, dayDu) {
  const tram = Math.floor(n/100), chuc = Math.floor(n/10)%10, dv = n%10;
  let s = '';
  if (tram || dayDu) { s += DOC_SO[tram] + ' trăm'; if (!chuc && dv) s += ' linh'; }
  if (chuc > 1) {
    s += ' ' + DOC_SO[chuc] + ' mươi';
    if (dv === 1) s += ' mốt'; else if (dv === 5) s += ' lăm'; else if (dv) s += ' ' + DOC_SO[dv];
  } else if (chuc === 1) {
    s += ' mười';
    if (dv === 5) s += ' lăm'; else if (dv) s += ' ' + DOC_SO[dv];
  } else if (dv) s += ' ' + DOC_SO[dv];
  return s.trim();
}
function docTien(v) {
  let n = Math.round(Math.abs(+v || 0));
  if (!n) return 'Không đồng';
  const bac = ['', ' nghìn', ' triệu', ' tỷ'];
  const nhom = [];
  while (n > 0) { nhom.push(n % 1000); n = Math.floor(n / 1000); }
  let s = '';
  for (let i = nhom.length - 1; i >= 0; i--) {
    if (!nhom[i]) continue;                       /* nhóm rỗng thì bỏ qua */
    s += (s ? ' ' : '') + doc3(nhom[i], i < nhom.length - 1 && !!s) + (bac[i] || '');
  }
  return s.charAt(0).toUpperCase() + s.slice(1) + ' đồng';
}

/* Hạn dùng xét theo từng LÔ; định mức xét theo tổng tồn của cả MẶT HÀNG */
function hanLo(l) {
  const T = todayISO();
  if (l.expiry && l.expiry < T) return ['danger','Quá hạn'];
  if (l.expiry && l.expiry <= isoAdd(T,60)) return ['warn','Sắp hết hạn'];
  return ['ok','Đủ hàng'];
}
function tonNhom(g) {
  if (g.tong <= g.min) return ['danger','Dưới định mức'];
  if (g.tong <= g.min*1.5) return ['warn','Sắp hết'];
  return ['ok','Đủ hàng'];
}
function labStatus(l) {
  if (l.received) return ['ok','Đã nhận'];
  if (l.due && l.due < todayISO()) return ['danger','Trễ hẹn'];
  return ['info','Đã gởi'];
}

/* ================= Điều hướng & khung ================= */
/* ---------- Ô mật khẩu: nút con mắt để xem lại mình vừa gõ gì ----------
   Gõ trên điện thoại rất dễ sai một ký tự mà không biết, rồi đăng nhập hỏng mãi.
   Gắn tự động cho MỌI ô mật khẩu xuất hiện trong app (đăng nhập, đổi mật khẩu, mở
   khoá màn hình, ký số, mã hoá dữ liệu) — form mới về sau cũng tự có, khỏi nhớ. */
const MatKhau = {
  MO: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
  DONG: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3l18 18"/><path d="M10.6 5.1A10.7 10.7 0 0 1 12 5c6.4 0 10 7 10 7a17.6 17.6 0 0 1-3.2 4.1M6.6 6.6A17.4 17.4 0 0 0 2 12s3.6 7 10 7a9.7 9.7 0 0 0 5.4-1.6"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>',
  gan(goc){
    (goc || document).querySelectorAll('input[type="password"]:not([data-mat])').forEach(o => {
      o.dataset.mat = '1';
      const bao = document.createElement('span');
      bao.className = 'o-matkhau';
      o.parentNode.insertBefore(bao, o);
      bao.appendChild(o);
      const nut = document.createElement('button');
      nut.type = 'button'; nut.className = 'nut-mat';
      const ve = () => {
        const dangHien = o.type === 'text';
        nut.innerHTML = dangHien ? this.DONG : this.MO;
        nut.title = dangHien ? 'Ẩn mật khẩu' : 'Hiện mật khẩu';
        nut.setAttribute('aria-label', nut.title);
      };
      /* Giữ con trỏ trong ô: bấm nút mà ô mất tiêu điểm thì bàn phím điện thoại sập xuống */
      nut.addEventListener('mousedown', e => e.preventDefault());
      nut.addEventListener('click', () => { o.type = o.type === 'password' ? 'text' : 'password'; ve(); o.focus(); });
      ve();
      bao.appendChild(nut);
    });
  },
  khoiDong(){
    this.gan();
    new MutationObserver(() => this.gan()).observe(document.body, {childList: true, subtree: true});
    /* Gửi form thì che lại, để trình duyệt vẫn nhận ra đây là mật khẩu mà đề nghị lưu */
    document.addEventListener('submit', e => {
      e.target.querySelectorAll && e.target.querySelectorAll('input[data-mat]').forEach(o => { o.type = 'password'; });
    }, true);
  },
};

const IC = {
  dash:'<svg viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round"><rect x="3" y="3" width="8" height="8" rx="2"/><rect x="13" y="3" width="8" height="5" rx="2"/><rect x="13" y="10" width="8" height="11" rx="2"/><rect x="3" y="13" width="8" height="8" rx="2"/></svg>',
  cust:'<svg viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round"><circle cx="9" cy="8" r="4"/><path d="M2 21c0-4 3-6 7-6s7 2 7 6"/><path d="M17 8h5M19.5 5.5v5"/></svg>',
  cal:'<svg viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4M16 3v4M3 10h18"/></svg>',
  treat:'<svg viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round"><path d="M9 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-4"/><path d="m14 4 6 6"/><path d="M19.5 3.5a2.1 2.1 0 0 1 3 3L12 17l-4 1 1-4Z"/></svg>',
  inv:'<svg viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m21 8-9-5-9 5v8l9 5 9-5Z"/><path d="m3.3 8.7 8.7 4.8 8.7-4.8M12 22V13.5"/></svg>',
  hr:'<svg viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2.2"/><path d="M5.5 16.5c.5-2 2-3 3.5-3s3 1 3.5 3"/><path d="M15 9h4M15 13h4"/></svg>',
  lab:'<svg viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 3v6L4.5 19a2 2 0 0 0 1.8 3h11.4a2 2 0 0 0 1.8-3L14 9V3"/><path d="M8 3h8M7 15h10"/></svg>',
  rep:'<svg viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round"><path d="M3 3v17a1 1 0 0 0 1 1h17"/><path d="M7 14v3M12 9v8M17 5v12"/></svg>',
  more:'<svg viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round"><circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/></svg>',
  plus:'<svg viewBox="0 0 24 24" fill="none" stroke-width="2.2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  search:'<svg viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
  cam:'<svg viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round"><path d="M3 8.5A2 2 0 0 1 5 6.5h2.2l1.2-2h7.2l1.2 2H19a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><circle cx="12" cy="13" r="3.4"/></svg>',
  cog:'<svg viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="3.2"/><path d="M12 2.6v2.6M12 18.8v2.6M21.4 12h-2.6M5.2 12H2.6M18.6 5.4l-1.8 1.8M7.2 16.8l-1.8 1.8M18.6 18.6l-1.8-1.8M7.2 7.2 5.4 5.4"/></svg>',
  print:'<svg viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round"><path d="M6 9V3h12v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M6 14h12v7H6z"/></svg>',
};
/* Thứ tự đi theo việc làm hằng ngày: mở máy xem tổng quan, tìm khách, rồi vào điều
   trị — đó là chỗ ngồi lâu nhất trong ngày. Lịch hẹn xuống sau vì mỗi ngày chỉ mở
   vài lần. */
const NAV = [
  {id:'dashboard', label:'Tổng quan', icon:IC.dash},
  {id:'customers', label:'Khách hàng', icon:IC.cust},
  {id:'treatment', label:'Điều trị', icon:IC.treat},
  {id:'calendar', label:'Lịch hẹn', icon:IC.cal},
  {id:'benhan', label:'Bệnh án điện tử', icon:'<svg viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M9 13h6M9 17h4"/></svg>'},
  {id:'inventory', label:'Kho', icon:IC.inv},
  {id:'hr', label:'Nhân sự', icon:IC.hr},
  {id:'lab', label:'Lab', icon:IC.lab},
  {id:'cskh', label:'Chăm sóc KH', icon:'<svg viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.6a2 2 0 0 1-.5 2.1L8.1 9.6a16 16 0 0 0 6 6l1.2-1.2a2 2 0 0 1 2.1-.5c.8.3 1.7.6 2.6.7a2 2 0 0 1 1.7 2z"/></svg>'},
  {id:'thuchi', label:'Thu chi', icon:'<svg viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2v20"/><path d="M17 6H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>'},
  {id:'reports', label:'Báo cáo', icon:IC.rep},
  {id:'settings', label:'Cài đặt', icon:IC.cog},
];

const App = {
  cur:'dashboard',
  state:{calDate:todayISO(), custSel:'c1', custQ:'', treatCust:'c1', hrTab:'payroll', invQ:'', rp:{type:'month', y:(new Date()).getFullYear(), m:(new Date()).getMonth()+1, q:Math.floor((new Date()).getMonth()/3)+1, d:todayISO(), tu:todayISO(), den:todayISO()}, toothSel:null},

  /* Cả phần mềm chỉ có MỘT khách đang xem. Trước đây tab Khách hàng giữ custSel còn
     tab Điều trị giữ treatCust riêng, nên chọn khách bên này rồi bấm sang bên kia là
     nó hiện người đầu danh sách. Mọi chỗ chọn khách đều đi qua đây. */
  chonKhach(id){
    if (!id) return;
    this.state.custSel = id;
    this.state.treatCust = id;
  },
  /* Dọn sạch bản cũ đang nằm trong máy rồi tải lại: xóa cache của service worker và
     gọi lại trang kèm dấu thời gian, để trình duyệt không lấy bản cũ trong bộ nhớ ra
     dùng. Dữ liệu bệnh nhân nằm ở chỗ khác, không bị đụng tới. */
  /* Số bản đang chạy TRÊN MÁY NÀY, đọc thẳng từ thẻ <script src="app.js?v=…"> trình
     duyệt đã nạp — không lấy hằng số viết trong mã, vì bản cũ cũng khai số mới. */
  verApp(){
    try {
      const t = document.querySelector('script[src*="app.js?v="]');
      const m = t && String(t.src).match(/v=(\d+)/);
      return m ? m[1] : '?';
    } catch(e){ return '?'; }
  },
  async taiLai(){
    try {
      if (window.caches) for (const k of await caches.keys()) await caches.delete(k);
      if (navigator.serviceWorker) {
        const ds = await navigator.serviceWorker.getRegistrations();
        await Promise.all(ds.map(x => x.update().catch(() => x.unregister())));
      }
    } catch(e){}
    const u = new URL(location.href);
    u.searchParams.set('tailai', Date.now());
    location.replace(u.toString());
  },
  go(id){
    /* Công việc đã gộp vào Nhân sự (v228). Liên kết cũ còn trỏ 'work' thì đưa sang
       đúng chỗ, đừng báo "không có quyền" làm người dùng tưởng bị mất quyền. */
    if (id === 'work') { App.state.hrTab = 'congviec'; id = 'hr'; }
    if (!Perm.tabs().includes(id)) { App.toast('Bạn không có quyền vào mục này'); return; }
    /* Hủy lệnh giữ vị trí mà render() vừa đặt rồi mới kéo lên đầu — không hủy thì một
       khung hình sau nó kéo ngược về chỗ của màn CŨ. */
    this.cur = id; this.state.baKho = false; this.closeSheet(); this.render(); this.cuonToi(); window.scrollTo({top:0});
  },
  render(){
    /* Máy đã nối vào phòng khám thì BẮT BUỘC đăng nhập mới xem được dữ liệu.
       Trước đây còn xét thêm !db.customers.length, nên máy nào đã có sẵn dữ liệu thì
       đăng xuất xong vẫn vào thẳng app — đó là lỗ hổng, nay bỏ hẳn điều kiện đó.
       Máy chưa nối (dùng riêng, không có đám mây) thì vẫn cho dùng như cũ. */
    /* Trang đặt hẹn của khách: ai mở cũng vào được, không bắt đăng nhập */
    if (location.hash.slice(0,5) === '#book') {
      document.querySelector('.app').classList.add('solo');
      document.querySelector('.sidebar').style.display = 'none';
      document.querySelector('.bottom-nav').style.display = 'none';
      $('#mainArea').innerHTML = DatHen.trangKhach();
      return;
    }
    /* Khách quét mã QR để ký giấy: cũng không bắt đăng nhập, chỉ thấy đúng tờ giấy của mã đó */
    if (location.hash.slice(0,4) === '#ky=') {
      document.querySelector('.app').classList.add('solo');
      document.querySelector('.sidebar').style.display = 'none';
      document.querySelector('.bottom-nav').style.display = 'none';
      /* Khách không cần thấy Sao lưu, Đồng bộ, Tài khoản của nhân viên */
      document.querySelector('.topbar-right').style.display = 'none';
      Ky.veTrangKhach(location.hash.slice(4));
      return;
    }
    document.querySelector('.topbar-right').style.display = '';
    const quaQR = location.hash.slice(0,3) === '#cc';
    const chuaSanSang = !quaQR && (Cloud.configured()
      ? !Cloud.loggedIn()
      : (!App.state.skipWelcome && !db.customers.length));
    if (chuaSanSang) {
      document.querySelector('.app').classList.add('solo');
      document.querySelector('.sidebar').style.display = 'none';
      document.querySelector('.bottom-nav').style.display = 'none';
      $('#mainArea').innerHTML = Att.welcomeScreen();
      return;
    }
    document.querySelector('.app').classList.remove('solo');
    /* Nút Sao lưu (tải file về) và Phục hồi (nạp file, THAY cả kho) trên thanh đầu chỉ
       dành cho Quản lý. Nhân viên chỉ còn Đồng bộ, Thông báo, Tài khoản. Ẩn theo onclick
       để khỏi sửa index.html (nhánh go-quao giữ index.html riêng). */
    const laQL = Perm.role() === 'quanly';
    document.querySelectorAll('.topbar-right [onclick="App.backup()"], .topbar-right [onclick="App.restorePick()"]')
      .forEach(n => { n.style.display = laQL ? '' : 'none'; });
    document.querySelector('.sidebar').style.display = '';
    document.querySelector('.bottom-nav').style.display = '';

    /* Mở từ mã QR của phòng khám → chỉ hiện màn hình chấm công */
    if (location.hash.slice(0,3) === '#cc') {
      document.querySelector('.app').classList.add('solo');
      document.querySelector('.sidebar').style.display = 'none';
      document.querySelector('.bottom-nav').style.display = 'none';
      $('#mainArea').innerHTML = Att.checkinScreen();
      return;
    }
    /* Chữ trên nút tròn góc trên = tên người đang đăng nhập */
    const meBtn = document.getElementById('meBtn');
    if (meBtn) {
      const me = Att.myStaff();
      const nm = (me && me.name) || Cloud.who() || '';
      meBtn.textContent = nm ? nm.split(/[\s@.]+/).filter(Boolean).slice(-1)[0].slice(0,2).toUpperCase() : '?';
      meBtn.title = nm ? nm + ' — ' + Perm.label() : 'Chưa đăng nhập';
    }
    const NAVOK = NAV.filter(n => Perm.tabs().includes(n.id));
    if (!Perm.tabs().includes(this.cur)) this.cur = NAVOK[0] ? NAVOK[0].id : 'dashboard';
    $('#sideNav').innerHTML = NAVOK.map(n => `<button class="nav-item ${n.id===this.cur?'active':''}" onclick="App.go('${n.id}')">${n.icon} ${n.label}</button>`).join('') +
      `<div class="nav-foot">${(() => { const st = Sync.status(); return `<span class="pill ${st.k}">${st.t}</span>`; })()}<br>
        <span style="font-size:11px">Nút ⟳ ở góc trên để đồng bộ ngay.</span>
        <div style="margin-top:6px">Vai trò: <b>${h(Perm.label())}</b>${Cloud.loggedIn()?' · '+h(Cloud.who()):''}</div></div>`;
    const first4 = NAVOK.slice(0,4), rest = NAVOK.slice(4);
    $('#bottomNav').innerHTML = first4.map(n => `<button class="bnav-item ${n.id===this.cur?'active':''}" onclick="App.go('${n.id}')">${n.icon}<span>${n.label}</span></button>`).join('') +
      `<button class="bnav-item ${rest.some(n=>n.id===this.cur)?'active':''}" onclick="App.openSheet()">${IC.more}<span>Thêm</span></button>`;
    $('#moreSheet').innerHTML = `<div class="sheet-grid">` + rest.map(n => `<button class="sheet-item ${n.id===this.cur?'active':''}" onclick="App.go('${n.id}')">${n.icon}<span>${n.label}</span></button>`).join('') + `</div>`;
    if (typeof CV !== 'undefined') { try { CV.veChuong(); } catch(e){} }
    /* Giữ nguyên chỗ đang cuộn. Thay innerHTML làm trang rỗng đi trong chốc lát, trang
       ngắn lại thì trình duyệt kéo luôn vị trí cuộn về 0 — sửa xong bấm lưu là văng
       lên đầu, phải cuộn tìm lại chỗ cũ.
       Chuyển tab thì KHÔNG giữ: go() tự cuộn lên đầu sau khi vẽ, đúng như mong đợi. */
    const y = window.scrollY;
    $('#mainArea').innerHTML = SCREENS[this.cur]();
    if (y) {
      window.scrollTo({top: y});
      /* Đặt lại lần nữa sau khi trình duyệt dựng xong khung: lần đầu trang có thể
         chưa đủ cao để nhận đúng vị trí. Giữ lại số hiệu để hủy được — chỗ nào vừa vẽ
         xong lại chủ động cuộn đi nơi khác thì phải hủy lệnh này, không thì nó kéo
         ngược về và nhìn như bấm không ăn. */
      cancelAnimationFrame(this._rafCuon);
      this._rafCuon = requestAnimationFrame(() => {
        if (Math.abs(window.scrollY - y) > 2) window.scrollTo({top: y});
      });
    }
  },
  /* Cuộn tới một chỗ cụ thể SAU khi vẽ lại. Phải hủy lệnh giữ vị trí đang chờ của
     render() và của modal(), không thì một khung hình sau nó kéo ngược lại.
     Đây chính là lỗi làm "bấm vào tên khách mà không thấy gì hiện ra": hồ sơ nằm dưới
     cả danh sách mấy trăm dòng, cuộn tới nơi rồi bị kéo về chỗ cũ ngay. */
  _rafCuon: 0, _rafModal: 0,
  cuonToi(el, block){
    cancelAnimationFrame(this._rafCuon); this._rafCuon = 0;
    cancelAnimationFrame(this._rafModal); this._rafModal = 0;
    if (el) el.scrollIntoView({block: block || 'start'});
  },
  openSheet(){ $('#sheetBack').classList.add('show'); $('#moreSheet').classList.add('show'); },
  closeSheet(){ $('#sheetBack').classList.remove('show'); $('#moreSheet').classList.remove('show'); },

  /* Vị trí cuộn của từng hộp thoại, nhớ theo TIÊU ĐỀ.
     Các bảng dài (bảng giá, quy trình & hoa hồng, bảng giá lab…) sửa xong là gọi lại
     chính hàm dựng bảng, tức dựng lại cả hộp thoại — khung cuộn về 0, đang làm dòng
     thứ 80 thì văng lên đầu. Nhớ theo tiêu đề thì đi vòng qua hộp thoại con rồi quay
     lại vẫn đúng chỗ: Bảng giá → Sửa dịch vụ (mở ở đầu) → lưu → Bảng giá (về chỗ cũ).
     Đóng hẳn hộp thoại thì xóa trí nhớ, lần mở sau bắt đầu từ đầu bảng. */
  _cuon: {},
  modal(title, bodyHTML){
    const back = $('#modalBack'), oTieu = $('#modalTitle');
    if (back.classList.contains('show') && oTieu.textContent) this._cuon[oTieu.textContent] = back.scrollTop;
    oTieu.textContent = title;
    $('#modalBody').innerHTML = bodyHTML;
    back.classList.add('show');
    const y = this._cuon[title] || 0;
    back.scrollTop = y;
    cancelAnimationFrame(this._rafModal);
    if (y) this._rafModal = requestAnimationFrame(() => {
      if (Math.abs(back.scrollTop - y) > 2) back.scrollTop = y;
    });
  },
  closeModal(){ $('#modalBack').classList.remove('show'); this._cuon = {}; },

  toastT:null,
  toast(msg){ const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(this.toastT); this.toastT = setTimeout(()=>t.classList.remove('show'), 2200); },

  dedupeForm(){
    const r = Sync.dedupeReport();
    if (!r.maTrung && !r.phieuThuThua) {
      App.modal('Dọn trùng lặp', `<div class="alert-line"><span class="alert-ico info">✓</span>
        <div>Không tìm thấy hồ sơ hay phiếu thu nào bị trùng. Dữ liệu đang sạch.</div></div>
        <div class="form-actions"><button class="btn" onclick="App.closeModal()">Đóng</button></div>`);
      return;
    }
    App.modal('Dọn trùng lặp', `
      <div class="card mb"><div class="card-b">
        <div class="alert-line"><span class="alert-ico warn">!</span><div><b>${r.maTrung}</b> mã khách hàng bị lặp — thừa <b>${r.hoSoThua}</b> hồ sơ</div></div>
        ${r.phieuThuThua ? `<div class="alert-line"><span class="alert-ico warn">!</span><div>Thừa <b>${r.phieuThuThua}</b> phiếu thu trùng số</div></div>` : ''}
        ${r.maDungChung ? `<div class="note-block warn-block" style="margin-top:10px">
          <b>${r.maDungChung} mã khách đang dùng cho nhiều NGƯỜI KHÁC NHAU</b> — tổng cộng
          ${r.nguoiBiDungChungMa} người bị trùng mã với người khác. Hay gặp ở dữ liệu nhập từ file cũ.<br>
          Những hồ sơ này <b>không được gộp</b> vì chúng là bệnh nhân khác nhau. Bấm
          <b>Đánh lại mã</b> để phần mềm cấp mã mới cho người bị trùng, giữ nguyên hồ sơ.</div>` : ''}
      </div></div>
      <div class="note-block">Phần mềm sẽ giữ lại hồ sơ có <b>nhiều lịch sử điều trị nhất</b> của mỗi mã khách,
        và <b>chuyển toàn bộ</b> điều trị, phiếu thu, lịch hẹn, phiếu lab của hồ sơ thừa sang hồ sơ được giữ.
        Không mất dữ liệu điều trị nào.</div>
      <div class="note-block" style="background:var(--warn-soft);color:var(--warn)">
        Nên <b>sao lưu</b> (nút ⬇ góc trên) trước khi dọn, để lỡ có gì còn quay lại được.</div>
      <div class="form-actions">
        <button type="button" class="btn" onclick="App.closeModal()">Hủy</button>
        ${r.maDungChung ? `<button class="btn" onclick="App.danhLaiMaRun()">Đánh lại mã (${r.nguoiBiDungChungMa})</button>` : ''}
        <button type="button" class="btn primary" onclick="App.dedupeRun()">Dọn ngay</button></div>`);
  },
  danhLaiMaRun(){
    const n = Sync.danhLaiMa();
    save(); App.render();
    App.modal('Đã đánh lại mã', `
      <div class="alert-line"><span class="alert-ico info">✓</span>
        <div>Đã cấp mã mới cho <b>${n}</b> người bị trùng mã với người khác. Hồ sơ giữ nguyên, không mất gì.</div></div>
      <div class="form-actions"><button class="btn primary" onclick="App.dedupeForm()">Xem lại</button></div>`);
  },
  async dedupeRun(){
    if (!confirm('Bắt đầu dọn trùng lặp? Nên sao lưu trước.')) return;
    const k = Sync.dedupe();
    save(); App.closeModal(); App.render();
    App.modal('Đã dọn xong', `
      <div class="alert-line"><span class="alert-ico info">✓</span><div>Gộp <b>${k.hoSoDaGop}</b> hồ sơ thừa</div></div>
      <div class="alert-line"><span class="alert-ico info">✓</span><div>Chuyển <b>${k.banGhiChuyenSang}</b> bản ghi sang hồ sơ được giữ</div></div>
      <div class="alert-line"><span class="alert-ico info">✓</span><div>Bỏ <b>${k.phieuThuDaBo}</b> phiếu thu trùng</div></div>
      <div class="note-block" style="margin-top:10px">Còn lại <b>${db.customers.length}</b> hồ sơ khách hàng.
        Bấm Đồng bộ để cập nhật lên đám mây cho các máy khác.</div>
      <div class="form-actions"><button class="btn" onclick="App.closeModal()">Đóng</button>
        <button class="btn primary" onclick="App.closeModal();App.syncNow()">Đồng bộ ngay</button></div>`);
  },
  /* Menu tài khoản ở nút tròn góc trên — ai cũng vào được, kể cả không phải quản lý */
  accountMenu(){
    const st = Att.myStaff();
    const stt = Sync.status();
    const chuaDangNhap = !Cloud.configured() || !Cloud.loggedIn();
    App.modal('Tài khoản', `
      <div class="card mb"><div class="card-b">
        ${chuaDangNhap
          ? `<div class="sub-line">Chưa đăng nhập — máy này đang dùng riêng, dữ liệu không dùng chung với ai.</div>`
          : `<div style="display:flex;align-items:center;gap:12px">
               <span class="avatar" style="width:44px;height:44px;font-size:16px">${h(((st&&st.name)||Cloud.who()||'?').split(' ').slice(-1)[0].slice(0,2))}</span>
               <div><b style="font-size:15px">${h((st&&st.name)||Cloud.who())}</b>
                 <div class="sub-line">${h(Perm.label())}${st&&st.role?' · '+h(st.role):''}</div>
                 <div class="sub-line num">${h(Cloud.who())}</div></div>
             </div>`}
        <div style="margin-top:12px"><span class="pill ${stt.k}">${h(stt.t)}</span>
          <span class="sub-line" style="margin-left:8px">Bản ${h(App.verApp())}</span></div>
      </div></div>
      <div class="form-actions" style="justify-content:flex-start;flex-wrap:wrap">
        ${Perm.tabs().includes('settings')
          ? `<button class="btn" onclick="App.closeModal();App.go('settings')">Cài đặt</button>` : ''}
        <button class="btn" onclick="HuongDan.mo()">Hướng dẫn sử dụng</button>
        <button class="btn" onclick="App.taiLai()">Tải lại bản mới nhất</button>
        ${!chuaDangNhap ? `<button class="btn" onclick="App.closeModal();App.syncNow()">Đồng bộ ngay</button>
        <button class="btn" onclick="App.passwordForm()">Đổi mật khẩu</button>` : ''}
        ${Cloud.configured() && !Cloud.loggedIn() ? `<button class="btn primary" onclick="App.closeModal();Att.loginForm()">Đăng nhập</button>` : ''}
        <span class="spacer"></span>
        ${Cloud.loggedIn() ? `<button class="btn danger" onclick="App.doLogout()">Đăng xuất</button>` : ''}
      </div>
      <div class="combo-hint">Máy ở quầy không vào được Cài đặt, nên nút <b>Tải lại bản mới nhất</b>
        để ở đây cho ai cũng bấm được. Nó chỉ nạp lại chương trình, không đụng dữ liệu bệnh nhân.</div>
      ${Cloud.loggedIn() ? `<div class="combo-hint">Đăng xuất chỉ thoát khỏi máy này. Dữ liệu trên đám mây vẫn nguyên,
        đăng nhập lại là có đủ. Dữ liệu chưa kịp đồng bộ sẽ được đẩy lên trước khi thoát.</div>` : ''}`);
  },
  /* Ai cũng tự đổi được mật khẩu của chính mình */
  passwordForm(){
    App.modal('Đổi mật khẩu', `
    <form class="form-grid" onsubmit="App.passwordSave(event)">
      <div class="f full"><label>Mật khẩu mới</label>
        <input name="p1" type="password" required minlength="6" autocomplete="new-password"></div>
      <div class="f full"><label>Gõ lại mật khẩu mới</label>
        <input name="p2" type="password" required minlength="6" autocomplete="new-password"></div>
      <div class="note-block full">Tối thiểu 6 ký tự. Đổi xong vẫn dùng email cũ để đăng nhập.
        Các máy khác đang đăng nhập sẵn không bị thoát ra.</div>
      <div class="form-actions full"><button type="button" class="btn" onclick="App.closeModal()">Hủy</button>
        <button class="btn primary">Đổi mật khẩu</button></div>
    </form>`);
  },
  async passwordSave(ev){
    ev.preventDefault();
    const d = Object.fromEntries(new FormData(ev.target).entries());
    if (d.p1 !== d.p2) { App.toast('Hai ô mật khẩu chưa giống nhau'); return; }
    if (String(d.p1).length < 6) { App.toast('Mật khẩu phải từ 6 ký tự trở lên'); return; }
    App.toast('Đang đổi…');
    try { await Cloud.changePassword(d.p1); App.closeModal(); App.toast('Đã đổi mật khẩu ✓'); }
    catch(e){ App.toast('Không đổi được: ' + e.message); }
  },

  async doLogout(){
    if (!confirm('Đăng xuất khỏi máy này?\n\nDữ liệu sẽ được đẩy lên đám mây rồi xóa khỏi máy này, để người khác cầm máy không xem được. Lần sau đăng nhập sẽ tự tải về lại.')) return;
    App.closeModal();
    App.toast('Đang đẩy nốt dữ liệu lên…');
    let xong = false;
    try {
      /* Chờ lượt đồng bộ đang chạy xong đã, và không để đối chiếu ngầm ghi lại dữ liệu
         xuống máy sau khi đã xóa. */
      await Sync.choRanh();
      xong = !!(await Sync.run(true, true));
      if (xong && Sync._moiDoi) xong = !!(await Sync.run(true, true));
      clearTimeout(Sync._hen);
    } catch(e){ xong = false; }
    /* Đẩy không được (mất mạng) thì GIỮ dữ liệu trên máy, đừng xóa kẻo mất phần vừa nhập */
    if (!xong && !confirm('Chưa đẩy được dữ liệu lên đám mây — có thể do mất mạng.\n\nVẫn đăng xuất? Phần vừa nhập sẽ được giữ lại trên máy, lần sau đăng nhập vào sẽ đẩy lên tiếp.')) return;
    /* Đăng xuất có thể xóa sạch dữ liệu trên máy — đẩy nhật ký lên trước, nếu không
       là mất vết của cả phiên làm việc. */
    if (typeof Vet !== 'undefined') {
      Vet.ghi('dangxuat', 'Đăng xuất khỏi ' + Vet.may());
      try { await Vet.day(); } catch(e){}
    }
    Cloud.logout();
    /* Từ bản 197 dữ liệu nằm trong IndexedDB chứ không còn ở localStorage. Lệnh cũ
       chỉ xoá localStorage nên đăng xuất KHÔNG xoá được gì — người khác cầm máy vẫn
       mở ra xem được hồ sơ bệnh nhân. Phải xoá qua Kho. */
    if (xong) { try { await Kho.xoaHet(); } catch(e){} }
    /* Nạp lại trang, bỏ luôn phần #… trên địa chỉ để ra thẳng ô đăng nhập */
    location.replace(location.pathname + location.search);
  },

  async syncNow(){
    if (!Cloud.configured()) { App.toast('Chưa kết nối đám mây — vào Nhân sự → Chấm công → Cài đặt'); Att.wizard(); return; }
    if (!Cloud.loggedIn()) { App.toast('Hãy đăng nhập trước'); Att.loginForm(); return; }
    const b = document.getElementById('syncBtn');
    if (b) b.style.opacity = '.4';
    await Sync.run(false);
    await Att.sync();
    if (b) b.style.opacity = '';
  },
  /* Kéo lại từ đầu, bỏ qua mốc. Dùng khi nghi máy này thiếu hồ sơ so với máy khác.
     Không xoá gì ở máy: chỉ xin đám mây gửi lại tất cả rồi trộn như thường. */
  async taiLaiHet(){
    if (!Cloud.configured() || !Cloud.loggedIn()) { App.toast('Hãy đăng nhập trước'); return; }
    App.toast('Đang tải lại toàn bộ — có thể mất một lúc…');
    db.syncMoc = {};
    await Sync.run(false);
    App.render();
  },
  backup(){
    if (Perm.role() !== 'quanly') { this.toast('Chỉ quản lý mới sao lưu được'); return; }
    const blob = new Blob([JSON.stringify(db, null, 1)], {type:'application/json'});
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'nhakhoa-hoangbach-saoluu-' + todayISO() + '.json';
    a.click(); URL.revokeObjectURL(a.href);
    this.toast('Đã tải file sao lưu ✓ — cất giữ cẩn thận');
  },
  restorePick(){
    if (Perm.role() !== 'quanly') { this.toast('Chỉ quản lý mới phục hồi được'); return; }
    $('#restoreFile').click();
  },
  /* kho: 'A5' cho phiếu thu, mặc định A4 cho bệnh án và đơn thuốc.
     Khổ giấy phải đặt bằng @page, mà @page không nhận class, nên phải bơm một thẻ
     style riêng và đổi nội dung nó trước mỗi lần in. */
  print(html, kho, nhan){
    /* In hồ sơ bệnh án là thao tác phải truy vết được: giấy ra khỏi phòng khám thì
       không thu hồi được nữa. Không có nhãn thì lấy tạm tiêu đề đầu tiên của phiếu. */
    if (typeof Vet !== 'undefined') {
      let t = nhan;
      if (!t) {
        const m = String(html).match(/<h[1-4][^>]*>([\s\S]*?)<\/h[1-4]>/i);
        t = m ? m[1].replace(/<[^>]+>/g, '').trim().slice(0, 80) : 'Phiếu in';
      }
      try { Vet.ghi('in', t); } catch(e){}
    }
    const a5 = kho === 'A5', ngang = kho === 'A4N';
    /* BA4 / A3N: bệnh án tự chia trang đúng khổ giấy (mỗi trang một khung 210×297mm),
       nên lề @page phải bằng 0, lề thật nằm trong từng khung. */
    const ba4 = kho === 'BA4', a3 = kho === 'A3N';
    $('#printArea').innerHTML = html;
    $('#printArea').className = a5 ? 'kho-a5' : ba4 ? 'kho-ba' : a3 ? 'kho-ba kho-a3' : '';
    let st = document.getElementById('printPage');
    if (!st) { st = document.createElement('style'); st.id = 'printPage'; document.head.appendChild(st); }
    st.textContent = a5 ? '@page{size:A5 portrait;margin:10mm}' : ngang ? '@page{size:A4 landscape;margin:8mm}'
      : ba4 ? '@page{size:A4 portrait;margin:0}' : a3 ? '@page{size:A3 landscape;margin:0}'
      : '@page{size:A4 portrait;margin:14mm}';
    setTimeout(() => window.print(), 60);
  },
};

/* ================= PHÂN QUYỀN THEO VAI TRÒ =================
   Công văn hướng dẫn kỹ thuật của Bộ Y tế, mục III.1.1.c: phần mềm phải có chức năng
   "cấu hình phân quyền xem, nhập mới, chỉnh sửa, hủy, khôi phục dữ liệu", và mục
   III.1.1.g: "phân quyền người dùng theo từng vai trò công việc".

   Danh sách tác vụ dưới đây trùng đúng bảng ở Điều 11 Quy chế hồ sơ bệnh án điện tử
   của phòng khám. Mặc định là bảng trong quy chế; quản lý sửa lại được trong
   Cài đặt, và mỗi lần sửa đều vào nhật ký lưu vết. */
const QUYEN = [
  ['xem',       'Xem hồ sơ bệnh án'],
  ['suahoso',   'Lập, sửa bệnh án và phiếu điều trị'],
  ['ky',        'Ký, xác nhận điện tử trên hồ sơ'],
  ['mokhoa',    'Mở khóa hồ sơ đã ký để sửa'],
  ['thu',       'Lập phiếu thu, thu tiền'],
  ['xoa',       'Xóa bản ghi'],
  ['khoiphuc',  'Khôi phục bản ghi đã xóa'],
  ['ketxuat',   'Kết xuất hồ sơ ra XML, JSON, PDF'],
  ['nhatkyall', 'Xem nhật ký lưu vết của toàn phòng khám'],
  ['saoluu',    'Sao lưu, phục hồi dữ liệu'],
  ['taikhoan',  'Tạo, khóa tài khoản; đặt phân quyền'],
  ['caidat',    'Sửa bảng giá, quy trình, cài đặt chung'],
  ['luong',     'Xem và tính lương, hoa hồng'],
  ['giaoviec',  'Giao việc cho người khác'],
  ['baocaoall', 'Xem việc và báo cáo cuối ngày của cả phòng khám'],
  /* Tách riêng khỏi 'baocaoall': lễ tân cần xem báo cáo cuối ngày và trang Báo cáo để
     đối chiếu sổ tiền cuối ca, nhưng KHÔNG được duyệt đơn nghỉ hay xem bảng lương. */
  ['baocaongay', 'Xem báo cáo cuối ngày và trang Báo cáo (không gồm lương)'],
  ['baocaokhach', 'Xem báo cáo số khách trong ngày và theo dịch vụ (không có tiền)'],
  ['khonhap', 'Kho: nhập hàng (nhập vật tư, thêm lô, nhập từ ảnh)'],
  ['khoxuat', 'Kho: xuất hàng, bán hàng, sửa và xoá lô'],
];
/* Có từ v293. Không thuộc bảng Điều 11 của quy chế bệnh án. */
const QUYEN_KHO = ['khonhap', 'khoxuat'];
/* Có từ v331, cũng không thuộc bảng Điều 11: số khách và dịch vụ, không kèm đồng nào. */
const QUYEN_BCK = ['baocaokhach'];
/* Không cho bỏ hai quyền này của quản lý — bỏ là tự khóa mình ra ngoài, không ai
   vào đặt lại được nữa. */
const QUYEN_GIU = ['taikhoan', 'caidat'];
const ROLE_MAC_DINH = {
  quanly: ['xem','suahoso','ky','mokhoa','thu','xoa','khoiphuc','ketxuat','nhatkyall','saoluu','taikhoan','caidat','luong','giaoviec','baocaoall','baocaongay','baocaokhach','khonhap','khoxuat'],
  bacsi:  ['xem','suahoso','ky','mokhoa','thu','ketxuat','giaoviec','khonhap','khoxuat'],
  trothu: ['xem','khonhap'],
  letan:  ['xem','thu','baocaongay','baocaokhach','khonhap','khoxuat'],
  /* Media xem được hồ sơ để làm nội dung trước – sau, nhưng không thu tiền */
  media:  ['xem','baocaokhach'],
  /* Kế toán thu tiền, xem và in bảng lương; không lập hay sửa bệnh án */
  ketoan: ['xem','thu','luong','baocaongay','baocaokhach','khonhap','khoxuat'],
};
const ROLES = {
  quanly: {label:'Quản lý'}, bacsi: {label:'Bác sĩ'},
  trothu: {label:'Trợ thủ'}, letan: {label:'Lễ tân'},
  media: {label:'Media'}, ketoan: {label:'Kế toán'},
};
const ROLE_TABS = {
  quanly: ['dashboard','customers','calendar','treatment','benhan','inventory','hr','lab','cskh','thuchi','reports','settings'],
  bacsi:  ['dashboard','customers','calendar','treatment','benhan','inventory','hr','lab','cskh'],
  trothu: ['dashboard','customers','calendar','treatment','benhan','inventory','hr','lab','cskh'],
  letan:  ['dashboard','customers','calendar','treatment','benhan','inventory','hr','lab','cskh','thuchi','reports'],
  media:  ['dashboard','customers','calendar','benhan','hr','reports'],
  ketoan: ['dashboard','customers','calendar','treatment','inventory','hr','lab','thuchi','reports'],
};
/* Đoán vai trò từ chức danh cũ nếu chưa đặt rõ */
const guessRole = txt => {
  const t = Combo.norm(txt || '');
  if (/quan ly|giam doc|chu/.test(t)) return 'quanly';
  if (/bac si|bs/.test(t)) return 'bacsi';
  if (/phu ta|tro thu|dieu duong/.test(t)) return 'trothu';
  if (/le tan|tiep tan|thu ngan/.test(t)) return 'letan';
  if (/media|marketing/.test(t)) return 'media';
  if (/ke toan/.test(t)) return 'ketoan';
  return 'letan';
};
const Perm = {
  /* Chưa nối đám mây thì đây là máy riêng, dữ liệu chỉ nằm ở máy đó — mở toàn quyền.
     Máy ĐÃ nối phòng khám mà chưa đăng nhập thì KHÔNG có quyền gì: trước đây chỗ này
     cũng trả về toàn quyền, nên đăng xuất xong lại thành quản lý. */
  offline(){ return !Cloud.configured(); },
  me(){
    const email = (Cloud.who() || '').trim().toLowerCase();
    if (!email) return null;
    const s = db.staff.find(x => (x.email || '').trim().toLowerCase() === email);
    return (s && s.active === false) ? null : s;    /* đã nghỉ thì coi như không có quyền */
  },
  /* Phòng khám mới dựng: chưa một nhân viên nào được điền "Email đăng nhập". Trước
     đây chỗ này tụt xuống Lễ tân, mà Lễ tân thì không thấy nút sửa nhân viên — nên
     không ai điền được email cho ai, cả chi nhánh khoá cứng không có đường ra. Chi
     nhánh Gò Quao vừa dựng đã mắc đúng bẫy này.
     Hễ CÓ một người được gán email thì cửa đóng lại ngay. Vào được tới đây cũng đã
     phải là tài khoản chủ phòng khám tự tạo trong Supabase rồi, không phải người lạ. */
  chuaAiCoEmail(){ return !(db.staff || []).some(x => (x.email || '').trim()); },
  /* Vai trò CHÍNH của người đang đăng nhập. Ai kiêm thêm Quản lý thì trả về quanly,
     để các chỗ hỏi "có phải quản lý không" vẫn đúng. */
  /* Giá lab, tiền lab: chỉ quản lý thấy. Chỉ là ẩn trên màn hình — app vẫn ngầm lấy giá,
     trừ tiền lab và tính hoa hồng như cũ cho mọi người. */
  xemGiaLab(){ return this.role() === 'quanly'; },
  role(){
    const v = this.roles();
    return v.includes('quanly') ? 'quanly' : v[0];
  },
  /* Mọi vai trò người đang đăng nhập giữ: vai chính + các vai kiêm thêm (st.permThem).
     Quyền và tab là HỢP của tất cả. Lương, % hoa hồng KHÔNG theo vai trò — vẫn lấy ở
     ô cài đặt riêng của từng người (pl, nhomHH), nên kiêm thêm vai không đổi tiền. */
  roles(){
    if (this.offline()) return ['quanly'];
    const s = this.me();
    if (s) return this.rolesOf(s);
    if (this.chuaAiCoEmail()) return ['quanly'];
    return ['letan'];
  },
  co(v){ return this.roles().includes(v); },
  /* Vai trò chính của một nhân viên bất kỳ */
  roleOf(s){ return s ? (s.perm || guessRole(s.role)) : ''; },
  /* Tất cả vai trò của một nhân viên — dùng để lọc danh sách quản lý, trợ thủ */
  rolesOf(s){
    if (!s) return [];
    const ra = [this.roleOf(s) || 'letan'];
    (Array.isArray(s.permThem) ? s.permThem : []).forEach(v => { if (ROLES[v] && !ra.includes(v)) ra.push(v); });
    return ra;
  },
  nhanCua(s){ return this.rolesOf(s).map(v => (ROLES[v] || {}).label || v).join(' + '); },
  label(){ return this.roles().map(v => (ROLES[v] || ROLES.letan).label).join(' + '); },
  /* Bảng phân quyền đang áp dụng: bản quản lý đã sửa, không có thì lấy mặc định */
  bang(){
    const tu = ((db.clinic || {}).quyen) || {};
    const ra = {};
    Object.keys(ROLE_MAC_DINH).forEach(v => { ra[v] = (tu[v] || ROLE_MAC_DINH[v]).slice(); });
    /* Bảng quản lý lưu từ trước v293 chưa biết quyền kho: lấy theo mặc định, đừng coi là
       đã bỏ tick. Dấu coKho nằm TRONG quyen để máy còn chạy bản cũ lưu đè thì dấu cũng mất. */
    if (!tu.coKho) Object.keys(ra).forEach(v => QUYEN_KHO.forEach(q => {
      if (ROLE_MAC_DINH[v].includes(q) && !ra[v].includes(q)) ra[v].push(q); }));
    if (!tu.coBCK) Object.keys(ra).forEach(v => QUYEN_BCK.forEach(q => {
      if (ROLE_MAC_DINH[v].includes(q) && !ra[v].includes(q)) ra[v].push(q); }));
    QUYEN_GIU.forEach(q => { if (!ra.quanly.includes(q)) ra.quanly.push(q); });
    return ra;
  },
  cuaVai(v){ return this.bang()[v] || ROLE_MAC_DINH.letan; },
  can(x){ return this.roles().some(v => this.cuaVai(v).includes(x)); },
  /* Chặn một tác vụ và nói rõ vì sao, thay vì im lặng không làm gì */
  chan(x, viec){
    if (this.can(x)) return false;
    App.toast('Vai trò ' + this.label() + ' không được ' + (viec || 'làm việc này') + ' — hỏi quản lý');
    return true;
  },
  /* Hợp các tab của mọi vai trò, giữ thứ tự của vai đầu rồi nối thêm */
  tabs(){
    const ra = [];
    this.roles().forEach(v => (ROLE_TABS[v] || ROLE_TABS.letan).forEach(t => { if (!ra.includes(t)) ra.push(t); }));
    return ra;
  },
  /* Ẩn hẳn phần tử khỏi giao diện khi không đủ quyền */
  only(x, html){ return this.can(x) ? html : ''; },

  /* ---------- Màn hình đặt phân quyền ---------- */
  moTaBang(){
    const b = this.bang();
    return Object.keys(ROLES).map(v => ROLES[v].label + ' ' + b[v].length).join(' · ') +
      (((db.clinic||{}).quyen) ? ' · đã sửa khác mặc định' : ' · đang theo mặc định của quy chế');
  },
  hopQuyen(){
    if (this.chan('taikhoan', 'đặt phân quyền')) return;
    const b = this.bang();
    const vai = Object.keys(ROLES);
    App.modal('Phân quyền theo vai trò', `
      <div class="note-block">Trừ dòng <b>báo cáo số khách</b> và hai dòng <b>Kho</b> ở cuối, bảng này đúng bằng bảng ở <b>Điều 11 Quy chế hồ sơ bệnh án điện tử</b> của phòng khám.
        Sửa các dòng đó thì phải sửa cả quy chế cho khớp — khi Sở kiểm tra, hai thứ phải nói giống nhau.</div>
      <form onsubmit="Perm.luuQuyen(event)">
      <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Tác vụ trên phần mềm</th>
        ${vai.map(v => `<th style="text-align:center">${h(ROLES[v].label)}</th>`).join('')}</tr></thead>
        <tbody>${QUYEN.map(([k, ten]) => `<tr><td>${h(ten)}</td>
          ${vai.map(v => {
            const giu = v === 'quanly' && QUYEN_GIU.includes(k);
            return `<td style="text-align:center"><input type="checkbox" name="${v}" value="${k}"${
              b[v].includes(k) ? ' checked' : ''}${giu ? ' disabled title="Quản lý luôn giữ quyền này"' : ''}></td>`;
          }).join('')}</tr>`).join('')}</tbody></table></div>
      <div class="combo-hint" style="margin-top:8px">Việc mở từng tab (Kho, Nhân sự, Báo cáo…) vẫn theo vai trò như cũ.
        Bảng này quyết định các tác vụ trên hồ sơ bệnh án, việc xem báo cáo và việc nhập, xuất kho.</div>
      <div class="form-actions full">
        <button type="button" class="btn" onclick="Perm.datLai()">Đặt lại theo quy chế</button>
        <button type="button" class="btn" onclick="App.closeModal()">Hủy</button>
        <button class="btn primary">Lưu</button></div></form>`);
  },
  luuQuyen(ev){
    ev.preventDefault();
    const f = ev.target, moi = {};
    Object.keys(ROLES).forEach(v => {
      moi[v] = [...f.querySelectorAll(`input[name="${v}"]:checked`)].map(x => x.value);
    });
    QUYEN_GIU.forEach(q => { if (!moi.quanly.includes(q)) moi.quanly.push(q); });
    db.clinic = db.clinic || {};
    moi.coKho = true; moi.coBCK = true;
    db.clinic.quyen = moi;
    save();
    if (typeof Vet !== 'undefined')
      Vet.ghi('sua', 'Đổi bảng phân quyền — ' + Object.keys(ROLES).map(v =>
        ROLES[v].label + ': ' + moi[v].length + ' quyền').join(', '));
    App.closeModal(); App.render();
    App.toast('Đã lưu phân quyền ✓ — nhớ sửa Điều 11 quy chế cho khớp');
  },
  datLai(){
    if (!confirm('Đặt lại toàn bộ phân quyền về đúng bảng trong quy chế?')) return;
    if (db.clinic) delete db.clinic.quyen;
    save();
    if (typeof Vet !== 'undefined') Vet.ghi('sua', 'Đặt lại phân quyền về mặc định theo quy chế');
    App.render(); this.hopQuyen();
    App.toast('Đã đặt lại ✓');
  },
};

/* ================= Ô GÕ-ĐỂ-TÌM ================= */
/* Gõ từ khóa → gợi ý ngay. Không có trong danh sách thì cứ gõ tự do, vẫn lưu được. */
const Combo = {
  reg: {},
  /* opts: mảng chuỗi, hoặc {t:'nội dung', s:'ghi chú phải'} */
  html(id, name, value, opts, ph, onpick, hint){
    this.reg[id] = {opts, onpick};
    return `<div class="combo" id="${id}">
      <input class="combo-input" name="${h(name)}" value="${h(value||'')}" placeholder="${h(ph||'Gõ để tìm…')}"
        autocomplete="off" role="combobox" aria-expanded="false"
        oninput="Combo.open('${id}')" onfocus="Combo.open('${id}')" onblur="Combo.close('${id}')"
        onkeydown="Combo.key('${id}',event)">
      <div class="combo-list" hidden onmousedown="event.preventDefault()"></div>
    </div>${hint?`<div class="combo-hint">${h(hint)}</div>`:''}`;
  },
  setOpts(id, opts){ if (this.reg[id]) this.reg[id].opts = opts; },
  el(id){ const b = document.getElementById(id); return b && {box:b, inp:b.querySelector('.combo-input'), list:b.querySelector('.combo-list')}; },
  /* bỏ dấu để gõ "phuong rach gia" cũng ra "Phường Rạch Giá" */
  norm(s){ return String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/đ/g,'d'); },
  open(id){
    const e = this.el(id), r = this.reg[id]; if (!e || !r) return;
    const q = this.norm(e.inp.value.trim());
    const items = (r.opts||[]).map(o => typeof o === 'string' ? {t:o} : o)
      .filter(o => !q || this.norm(o.t).includes(q) || (o.s && this.norm(o.s).includes(q)))
      .slice(0, 60);
    e.list.innerHTML = items.length
      ? items.map(o => `<button type="button" class="combo-item" onclick="Combo.pick('${id}',this.dataset.v)" data-v="${h(o.t)}"><b>${h(o.t)}</b>${o.s?`<span>${h(o.s)}</span>`:''}</button>`).join('')
      : '<div class="combo-empty">Không có gợi ý — bạn cứ gõ tự do, hệ thống vẫn lưu.</div>';
    e.list.hidden = false; e.inp.setAttribute('aria-expanded','true');
  },
  close(id){ const e = this.el(id); if (e) { e.list.hidden = true; e.inp.setAttribute('aria-expanded','false'); } },
  pick(id, v){
    const e = this.el(id), r = this.reg[id]; if (!e) return;
    e.inp.value = v; this.close(id);
    if (r && r.onpick) r.onpick(v, e.inp);
  },
  key(id, ev){
    const e = this.el(id); if (!e || e.list.hidden) return;
    const items = [...e.list.querySelectorAll('.combo-item')];
    if (!items.length) return;
    let i = items.findIndex(x => x.classList.contains('on'));
    if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') {
      ev.preventDefault();
      if (i >= 0) items[i].classList.remove('on');
      i = ev.key === 'ArrowDown' ? (i + 1) % items.length : (i <= 0 ? items.length - 1 : i - 1);
      items[i].classList.add('on'); items[i].scrollIntoView({block:'nearest'});
    } else if (ev.key === 'Enter' && i >= 0) {
      ev.preventDefault(); this.pick(id, items[i].dataset.v);
    } else if (ev.key === 'Escape') { this.close(id); }
  },
};

/* ================= MÀN HÌNH ================= */
const SCREENS = {};

/* ---------- Tổng quan ---------- */
SCREENS.dashboard = () => {
  const T = todayISO();
  const revToday = db.receipts.filter(r => r.date === T && ptSong(r)).reduce((s,r)=>s+r.amount,0);
  const apptToday = db.appointments.filter(a => a.date === T && a.status !== 'Hủy');
  const unconfirmed = apptToday.filter(a => a.status === 'Chờ xác nhận').length;
  const newCust = db.customers.filter(c => monthOf(c.createdAt) === monthOf(T)).length;
  const debtTotal = db.customers.reduce((s,c)=>s+custDebt(c),0);
  const debtCount = db.customers.filter(c => custDebt(c) > 0).length;

  // 7 ngày doanh thu
  let bars = '', maxRev = 1;
  const days = [];
  for (let i = 6; i >= 0; i--) { const d = isoAdd(T,-i); const v = db.receipts.filter(r=>r.date===d && ptSong(r)).reduce((s,r)=>s+r.amount,0); days.push([d,v]); if (v>maxRev) maxRev=v; }
  bars = days.map(([d,v],i) => `<div class="bar-wrap"><div class="bar ${i===6?'today':''}" style="height:${Math.max(3,Math.round(v/maxRev*100))}%" title="${fmtD(d)}: ${money(v)}"></div><span class="x-label">${i===6?'Hôm nay':WEEKD[new Date(d+'T00:00').getDay()]}</span></div>`).join('');

  // Doanh thu nhóm dịch vụ tháng này
  const mRec = db.receipts.filter(r => monthOf(r.date) === monthOf(T) && ptSong(r));
  const mTotal = mRec.reduce((s,r)=>s+r.amount,0) || 1;
  const byGroup = {};
  mRec.forEach(r => byGroup[r.group||'Khác'] = (byGroup[r.group||'Khác']||0) + r.amount);
  const groupBars = Object.entries(byGroup).sort((a,b)=>b[1]-a[1]).slice(0,6).map(([g,v]) =>
    `<div class="hbar"><div class="hb-top"><b>${h(g)}</b><span class="num">${money(v)} · ${Math.round(v/mTotal*100)}%</span></div><div class="hb-track"><div class="hb-fill" style="width:${Math.round(v/mTotal*100)}%"></div></div></div>`).join('');

  // Cảnh báo
  const alerts = [];
  Inv.nhom().forEach(g => {
    const [k,label] = tonNhom(g);
    if (k!=='ok') alerts.push({k, html:`<b>${h(g.name)}</b> — ${label}, tồn ${g.tong} ${h(g.unit)}${g.min?` (định mức ${g.min})`:''}.`});
    g.los.forEach(l => { const [k,label] = hanLo(l); if (k!=='ok') alerts.push({k, html:`<b>${h(g.name)}</b> — ${label} (HSD ${fmtD(l.expiry)}), tồn ${l.stock} ${h(l.unit)}.`}); });
  });
  db.labs.forEach(l => { if (!l.received) { const a = db.appointments.find(x=>x.id===l.apptId); const [k,label] = labStatus(l);
    if (a && !l.received && a.date <= isoAdd(T,2)) alerts.push({k:'danger', html:`<b>Lab ${label.toLowerCase()}:</b> ${h(l.type)} ${h(l.teeth)} của ${h((custById(l.customerId)||{}).name||'(khách đã xóa)')} — khách hẹn ${fmtD(a.date)} mà hàng chưa về!`});
    else if (k==='danger') alerts.push({k:'danger', html:`<b>Lab trễ hẹn:</b> ${h(l.type)} ${h(l.teeth)} (${h(l.labName)}) — hẹn về ${fmtD(l.due)}.`}); }});
  db.customers.forEach(c => { const d = custDebt(c); if (d > 0) alerts.push({k:'warn', html:`<b>${h(c.name)}</b> còn công nợ ${money(d)}.`}); });

  const upcoming = apptToday.filter(a=>a.status!=='Hoàn tất').sort((a,b)=>a.time<b.time?-1:1).slice(0,5).map(a => {
    const c = custById(a.customerId);
    const st = a.status==='Đã xác nhận'?'ok':a.status==='Chờ xác nhận'?'warn':a.status==='Đang điều trị'?'info':'mutedp';
    return `<div class="row-item"><span class="time-chip num">${a.time}</span><span class="r-main"><b>${h(c?c.name:'?')}</b><span>${h(a.service)} · ${h(a.chair)}</span></span><span class="pill ${st}">${a.status}</span></div>`;
  }).join('') || '<div class="sub-line" style="padding:10px 4px">Chưa có lịch hẹn hôm nay.</div>';

  return `
  <div class="page-head"><h1>Tổng quan</h1><span class="spacer"></span>
    <button class="btn primary" onclick="Cal.form()">${IC.plus} Lịch hẹn mới</button>
    <div class="sub">${WEEKD[new Date().getDay()]}, ${fmtD(T)} · ${apptToday.length} lịch hẹn hôm nay</div></div>
  ${Att.myCardHTML()}
  ${Nghi.laQL() && Att.tatCaCho().length ? `<div class="note-block warn-block mb" style="cursor:pointer"
    onclick="App.state.hrTab='attendance';App.go('hr')"><b>${Att.tatCaCho().length} giờ chấm công chưa xác nhận tại phòng khám</b>
    đang chờ duyệt — bấm để xem (chưa duyệt thì chưa tính công).</div>` : ''}
  ${Perm.chuaAiCoEmail() && !Perm.offline() ? `
  <div class="card mb" style="border-left:4px solid var(--warn)">
    <div class="card-b">
      <b>Chưa nhân viên nào được gán email đăng nhập.</b>
      <div class="sub-line" style="margin:6px 0 10px">Trong lúc chờ, ai đăng nhập cũng tạm có quyền quản lý.
        Hãy mở từng người và điền ô <b>Email đăng nhập</b> — điền được một người là dải nhắc này tắt,
        từ đó mỗi người chỉ còn đúng quyền của mình. Tài khoản của anh đang là
        <b>${h(Cloud.who() || '(chưa đăng nhập)')}</b>.</div>
      <button class="btn primary" onclick="HR.dsNhanVien()">Gán email cho nhân viên</button>
    </div>
  </div>` : ''}
  ${typeof CV !== 'undefined' ? CV.theTongQuan() : ''}
  ${Nghi.theTongQuan()}
  <div class="kpis">
    ${Perm.can('thu') ? `<div class="card kpi"><div class="k-label">Doanh thu hôm nay</div><div class="k-value num">${money(revToday)}</div><div class="k-note">${db.receipts.filter(r=>r.date===T && ptSong(r)).length} phiếu thu</div></div>` : ''}
    <div class="card kpi"><div class="k-label">Lịch hẹn hôm nay</div><div class="k-value num">${apptToday.length}</div><div class="k-note">${unconfirmed?`<span class="down">${unconfirmed} chưa xác nhận</span>`:'<span class="up">Đã xác nhận đủ</span>'}</div></div>
    <div class="card kpi"><div class="k-label">Khách mới tháng này</div><div class="k-value num">${newCust}</div><div class="k-note">tổng ${db.customers.length} hồ sơ</div></div>
    ${Perm.can('thu') ? `<div class="card kpi" style="cursor:pointer" onclick="CongNo.xem()" title="Bấm để xem ai đang nợ"><div class="k-label">Công nợ phải thu</div><div class="k-value num">${money(debtTotal)}</div><div class="k-note">${debtCount} khách còn nợ · <u>xem danh sách</u></div></div>` : ''}
  </div>
  <div class="grid-2">
    <div class="col">
      ${Perm.can('thu') || Perm.can('luong') ? `<div class="card"><div class="card-h"><h2>Doanh thu 7 ngày gần nhất</h2></div><div class="card-b"><div class="chart">${bars}</div></div></div>` : ''}
      ${Perm.can('luong') ? `<div class="card"><div class="card-h"><h2>Doanh thu theo nhóm dịch vụ</h2><span class="hint">tháng ${monthOf(T).slice(5)}/${monthOf(T).slice(0,4)}</span></div><div class="card-b hbars">${groupBars || '<span class="sub-line">Chưa có phiếu thu tháng này.</span>'}</div></div>` : ''}
    </div>
    <div class="col">
      <div class="card"><div class="card-h"><h2>Lịch hẹn hôm nay</h2><button class="link-btn" onclick="App.go('calendar')">Xem tất cả →</button></div><div class="card-b row-list">${upcoming}</div></div>
      <div class="card"><div class="card-h"><h2>Cần chú ý</h2></div><div class="card-b">${alerts.slice(0,6).map(a=>`<div class="alert-line"><span class="alert-ico ${a.k}">${a.k==='danger'?'⚠':'❗'}</span><div>${a.html}</div></div>`).join('') || '<span class="sub-line">Không có cảnh báo nào. Tuyệt vời!</span>'}</div></div>
    </div>
  </div>`;
};

/* ---------- Ảnh điều trị (dán link) ---------- */
const PHOTO_KINDS = ['Trước điều trị','Trong quá trình','Sau điều trị','Phim X-quang','Khác'];
const Photo = {
  /* Link Google Drive dạng chia sẻ không hiện được ảnh — đổi sang link xem trực tiếp */
  normalize(u){
    u = String(u || '').trim();
    if (!u) return '';
    let m = u.match(/drive\.google\.com\/file\/d\/([-\w]{10,})/) || u.match(/drive\.google\.com\/open\?id=([-\w]{10,})/)
         || u.match(/drive\.google\.com\/uc\?(?:export=\w+&)?id=([-\w]{10,})/);
    if (m) return 'https://drive.google.com/thumbnail?id=' + m[1] + '&sz=w1600';
    m = u.match(/^https?:\/\/photos\.app\.goo\.gl\//);
    return u;
  },
  form(){
    const c = custById(App.state.custSel);
    App.modal('Thêm ảnh điều trị — ' + c.name, `
    <form class="form-grid" onsubmit="Photo.save(event)">
      <div class="f full"><label>Dán link ảnh (mỗi dòng một link)</label>
        <textarea name="urls" required placeholder="https://drive.google.com/file/d/.../view&#10;https://i.imgur.com/abc.jpg" style="min-height:96px"></textarea></div>
      <div class="f"><label>Loại ảnh</label><select name="kind">${PHOTO_KINDS.map(k=>`<option>${k}</option>`).join('')}</select></div>
      <div class="f"><label>Ngày chụp</label><input type="date" name="date" value="${todayISO()}"></div>
      <div class="f full"><label>Ghi chú (răng, giai đoạn…)</label><input name="note" placeholder="Vd: R36 sau khi bọc sứ"></div>
      <div class="note-block full">Ảnh không lưu trong máy — phần mềm chỉ lưu <b>đường link</b>. Nhớ để ảnh ở chế độ <b>ai có link đều xem được</b> thì mới hiện lên.</div>
      <div class="form-actions full"><button type="button" class="btn" onclick="App.closeModal()">Hủy</button><button class="btn primary">Thêm ảnh</button></div>
    </form>`);
  },
  save(ev){
    ev.preventDefault();
    const d = Object.fromEntries(new FormData(ev.target).entries());
    const c = custById(App.state.custSel);
    if (!c.photos) c.photos = [];
    const links = String(d.urls).split(/[\n\s]+/).map(s => s.trim()).filter(s => /^https?:\/\//i.test(s));
    if (!links.length) { App.toast('Chưa có link hợp lệ (link phải bắt đầu bằng http)'); return; }
    links.forEach(u => c.photos.unshift({id:uid(), url:Photo.normalize(u), raw:u, kind:d.kind, date:d.date, note:d.note}));
    save(); App.closeModal(); App.render();
    App.toast('Đã thêm ' + links.length + ' ảnh ✓');
  },
  del(pid){
    const c = custById(App.state.custSel);
    const p = (c.photos||[]).find(x => x.id === pid);
    if (!p || !confirm('Gỡ ảnh này khỏi hồ sơ? (Ảnh gốc trên mạng không bị xóa)')) return;
    c.photos = c.photos.filter(x => x.id !== pid);
    save(); App.render(); App.toast('Đã gỡ ảnh');
  },
  fail(img){
    const p = img.parentElement;
    const url = img.dataset.raw;
    img.outerHTML = `<div class="photo-broken">Không hiện được ảnh<br>(link riêng tư hoặc chặn nhúng)<a href="${h(url)}" target="_blank" rel="noopener" class="link-btn">Mở link →</a></div>`;
  },
  cardHTML(c){
    const ps = c.photos || [];
    const body = ps.length ? `<div class="photos">${ps.map(p => `
      <div class="photo">
        <a href="${h(p.raw||p.url)}" target="_blank" rel="noopener" title="Mở ảnh gốc">
          <img class="photo-img" src="${h(p.url)}" data-raw="${h(p.raw||p.url)}" alt="${h(p.note||p.kind)}" loading="lazy" onerror="Photo.fail(this)"></a>
        <div class="photo-meta"><span class="pm-main"><b>${h(p.kind||'Ảnh')}</b><span>${fmtD(p.date)}${p.note?' · '+h(p.note):''}</span></span>
          <button class="pm-del" onclick="Photo.del('${p.id}')" title="Gỡ ảnh" aria-label="Gỡ ảnh">✕</button></div>
      </div>`).join('')}</div>`
      : '<div class="photo-empty">Chưa có ảnh. Bấm "Dán link ảnh" để thêm — chụp bằng điện thoại rồi tải lên Google Drive/Photos, copy link dán vào đây.</div>';
    return `<div class="card mb">
      <div class="card-h"><h2>Ảnh điều trị</h2><span class="hint">${ps.length} ảnh</span><span class="spacer"></span>
        <button class="btn small primary" onclick="Photo.form()">${IC.plus} Dán link ảnh</button></div>
      <div class="card-b">${body}</div></div>`;
  },
};

/* ---------- Khách hàng ---------- */
const Cust = {
  /* Ô chọn tỉnh + xã/phường theo địa giới mới, kèm mục "Khác — nhập tay" */
  addrSelects(c){
    const prov = c.province || CFG('tinh', 'An Giang');
    const wardOpts = WARDS[prov] || [];
    return `
      <div class="f"><label>8. Địa chỉ — Tỉnh, thành phố</label>
        ${Combo.html('cbProvince','province', prov, PROVINCES, 'Gõ tên tỉnh, vd: an giang',
          Cust.onProvincePick, 'Gõ không dấu cũng ra. Không có trong danh sách thì cứ gõ tự do.')}</div>
      <div class="f"><label>Phường, xã</label>
        ${Combo.html('cbWard','ward', c.ward||'', wardOpts, 'Gõ tên phường/xã, vd: rach gia', null,
          wardOpts.length ? wardOpts.length + ' phường/xã của ' + prov : 'Gõ tự do')}</div>`;
  },
  onProvincePick(v){
    Combo.setOpts('cbWard', WARDS[v] || []);
    const w = Combo.el('cbWard');
    if (w) { w.inp.value = ''; w.inp.placeholder = (WARDS[v] ? 'Gõ tên phường/xã của ' + v : 'Nhập phường/xã'); }
  },
  /* Mấy nguồn hay gặp nhất, để lễ tân tick thay vì gõ — gõ tay thì mười người ra
     mười kiểu ("fb", "FB", "face", "Facebook") rồi không thống kê được. */
  NGUON: ['Facebook', 'Zalo', 'TikTok', 'Google', 'Người quen giới thiệu', 'Tự đến'],
  /* Tick một ô thì điền vào ô chữ bên dưới — ô chữ mới là thứ được lưu */
  chonNguon(v){
    const o = document.querySelector('#custForm [name="source"]');
    if (o) { o.value = v; }
    this.hienGT(v);
  },
  /* Gõ tay thành thứ khác thì bỏ tick, kẻo nhìn vào tưởng đang chọn cái đã tick */
  goNguon(v){
    document.querySelectorAll('#custForm [name="nguonTick"]').forEach(r => {
      r.checked = (r.value === (v || '').trim());
    });
    this.hienGT(v);
  },
  /* Ô tra người giới thiệu chỉ hiện khi nguồn đúng là "Người quen giới thiệu" */
  hienGT(v){
    const box = document.getElementById('gtBox');
    if (box) box.style.display = (v || '').trim() === 'Người quen giới thiệu' ? '' : 'none';
  },

  /* ---------- Người giới thiệu ----------
     Trùng tên là chuyện thường ở phòng khám, nên gợi ý phải kèm MÃ khách thì mới
     biết đúng người nào; số điện thoại để ở dòng phụ nên gõ số cũng tra ra. */
  dsGioiThieu(boId){
    return (db.customers || []).filter(x => x.id !== boId).map(x => ({
      t: (x.name || '') + (x.code ? ' (' + x.code + ')' : ''),
      s: [x.phone, x.province].filter(Boolean).join(' · '),
    }));
  },
  /* Lấy lại hồ sơ khách từ chuỗi "TÊN (MÃ)". Không khớp thì trả null — người giới
     thiệu không phải khách của phòng khám cũng là chuyện bình thường. */
  khachTuChuoi(v){
    const m = String(v || '').match(/\(([^()]+)\)\s*$/);
    if (!m) return null;
    const ma = Combo.norm(m[1].trim());
    return (db.customers || []).find(x => Combo.norm(x.code || '') === ma) || null;
  },
  /* Combo gọi hàm này trần (r.onpick(v, inp)) nên KHÔNG có this — phải gọi Cust. */
  chonGioiThieu(v){
    const f = document.getElementById('custForm'); if (!f) return;
    const c = Cust.khachTuChuoi(v);
    if (f.gtId) f.gtId.value = c ? c.id : '';
    if (c && f.gtPhone) f.gtPhone.value = c.phone || '';
  },
  form(id){
    const c = id ? custById(id) : {doiTuong:'Thu phí'};
    const f = (label, name, val, ph, type) => `<div class="f"><label>${label}</label><input name="${name}" value="${h(val||'')}" placeholder="${ph||''}" type="${type||'text'}"></div>`;
    App.modal(id ? 'Sửa hồ sơ khách hàng' : 'Thêm khách hàng (theo mẫu 16/BV-01)', `
    <form id="custForm" class="form-grid" onsubmit="Cust.save(event,'${id||''}')">
      <div class="f"><label>Mã khách hàng</label>
        <input name="code" value="${h(c.code || Cust.ghepMa(''))}" placeholder="Gõ mã khách"
          style="text-transform:uppercase" autocomplete="off" oninput="Cust.doTrungMa('${id||''}')">
        <div id="custMaTrung" style="display:none"></div>
        <div class="combo-hint">${id ? 'Đổi mã thì mọi hồ sơ của khách này vẫn giữ nguyên.'
          : 'Lễ tân tự gõ số mã. Trùng với khách khác thì app báo ngay ở đây.'}</div></div>
      <div class="f"><label>Ngày lập hồ sơ</label>
        <input type="date" name="createdAt" value="${h(c.createdAt || todayISO())}"></div>
      ${CCCD.khung(id)}
      <div class="f full"><label>1. Họ và tên (IN HOA)</label><input name="name" required value="${h(c.name||'')}" style="text-transform:uppercase"
          oninput="Cust.doTrung('${id||''}')"></div>
      ${f('2. Ngày sinh','dob',c.dob,'','date')}
      <div class="f"><label>3. Giới tính</label><select name="gender"><option${c.gender==='Nam'?' selected':''}>Nam</option><option${c.gender==='Nữ'?' selected':''}>Nữ</option></select></div>
      <div class="f"><label>4. Điện thoại</label><input name="phone" value="${h(c.phone||'')}" placeholder="09xx xxx xxx"
          oninput="Cust.doTrung('${id||''}')"></div>
      <div class="f full" id="custTrung" style="display:none"></div>
      ${f('5. Nghề nghiệp','job',c.job)}
      ${f('Nơi làm việc','noiLamViec',c.noiLamViec,'Mục 8 mẫu 16/BV-01')}
      ${f('6. Dân tộc','ethnic',c.ethnic||'Kinh')}
      ${f('7. Quốc tịch','nation',c.nation||'Việt Nam')}
      ${Cust.addrSelects(c)}
      <div class="f full"><label>Số nhà, đường / ấp, thôn, khóm</label>
        <input name="street" value="${h(c.street||'')}" placeholder="Vd: 25 Nguyễn Trung Trực, hoặc Ấp Hòa Thuận"></div>
      ${c.oldAddr ? `<div class="f full"><label>Địa chỉ cũ (theo sổ trước sáp nhập)</label>
        <input name="oldAddr" value="${h(c.oldAddr)}">
        <div class="combo-hint">Hiện trong ngoặc sau địa chỉ mới. Xác nhận đúng rồi thì xóa trống ô này.</div></div>` : ''}
      <div class="f"><label>9. Đối tượng</label><select name="doiTuong">${['Thu phí','BHYT','Miễn','Khác'].map(o=>`<option${c.doiTuong===o?' selected':''}>${o}</option>`).join('')}</select></div>
      ${f('10. Số thẻ BHYT','bhyt',c.bhyt)}
      ${f('BHYT giá trị đến ngày','bhytDen',c.bhytDen,'','date')}
      ${f('11. Số CCCD / Hộ chiếu / Định danh','cccd',c.cccd)}
      <div class="f full"><label>Nguồn khách — biết phòng khám từ đâu</label>
        <div class="check-list">${this.NGUON.map(n => `<label>
          <input type="radio" name="nguonTick" value="${h(n)}"${(c.source||'').trim() === n ? ' checked' : ''}
                 onchange="Cust.chonNguon(this.value)"> ${h(n)}</label>`).join('')}</div>
        <input name="source" value="${h(c.source||'')}" placeholder="Tick ở trên, hoặc gõ nguồn khác vào đây"
               oninput="Cust.goNguon(this.value)" style="margin-top:8px">
        <div class="combo-hint">Tick một ô là tự điền xuống dưới. Nguồn không có trong danh sách
          thì gõ thẳng vào ô chữ.</div></div>
      <div class="f full" id="gtBox"${(c.source||'').trim() === 'Người quen giới thiệu' ? '' : ' style="display:none"'}>
        <label>Người giới thiệu</label>
        ${Combo.html('cbGioiThieu', 'gtTen', c.gtTen || '', this.dsGioiThieu(id),
          'Gõ tên hoặc số điện thoại người giới thiệu…', Cust.chonGioiThieu,
          'Gõ không dấu cũng ra, gõ số điện thoại cũng ra. Người giới thiệu chưa phải khách của phòng khám thì cứ gõ tên tự do.')}
        <input type="hidden" name="gtId" value="${h(c.gtId||'')}">
        <input name="gtPhone" value="${h(c.gtPhone||'')}" placeholder="Điện thoại người giới thiệu" style="margin-top:8px">
      </div>
      ${f('12. Thân nhân báo tin (họ tên, quan hệ)','kinName',c.kinName)}
      ${f('Điện thoại thân nhân','kinPhone',c.kinPhone)}
      <div class="f full"><label>Địa chỉ thân nhân báo tin</label>
        <input name="kinAddr" value="${h(c.kinAddr||'')}" placeholder="Mẫu 16/BV-01 mục 11 đòi cả địa chỉ, không chỉ tên và số điện thoại"></div>
      <div class="f full"><label>Dị ứng / lưu ý y khoa</label><input name="allergy" value="${h(c.allergy||'')}" placeholder="Vd: dị ứng Penicillin, tăng huyết áp..."></div>
      <div class="form-actions full"><button type="button" class="btn" onclick="App.closeModal()">Hủy</button><button class="btn primary">${id?'Lưu thay đổi':'Thêm khách hàng'}</button></div>
    </form>`);
  },
  /* ----- Dò khách: kết quả hiện ngay trong lúc gõ -----
     Tuyệt đối không gọi App.render() theo từng phím. Hàm đó vẽ lại cả #mainArea, tức
     là dựng lại chính ô đang gõ — con trỏ nhảy về đầu, chữ viết dở mất. Nên chỉ thay
     ruột bảng kết quả, còn ô nhập giữ nguyên không ai đụng tới.
     Hoãn 120ms kể từ phím cuối: gõ tên 10 chữ thì lọc 1 lần chứ không phải 10 lần, với
     hơn 500 hồ sơ thì khác biệt thấy rõ. */
  goTim(){
    clearTimeout(this._choTim);
    this._choTim = setTimeout(() => Cust.locNgay(), 120);
  },
  /* Đọc ô nhập + các ô tick, lọc, rồi vá tại chỗ ba chỗ trên màn hình */
  locNgay(){
    const i = document.getElementById('oTimKH');
    App.state.custQ = i ? i.value.trim() : '';
    const o = {};
    ['ma', 'ten', 'sdt'].forEach(k => { const x = document.getElementById('tim_' + k); o[k] = x ? x.checked : 1; });
    App.state.custO = o;
    const ds = Cust.locDS();
    const tb = document.getElementById('custRows');
    if (!tb) { App.render(); return; }   /* không ở màn Khách hàng nữa */
    tb.innerHTML = Cust.hangHTML(ds);
    const bc = document.getElementById('custTimBC');
    if (bc) bc.innerHTML = Cust.bcTimHTML(ds.length);
    if (bc) bc.style.display = App.state.custQ ? '' : 'none';
    const xoa = document.getElementById('custBoTim');
    if (xoa) xoa.style.display = App.state.custQ ? '' : 'none';
  },
  timNgay(){ clearTimeout(this._choTim); this.locNgay(); },
  boTim(){
    const i = document.getElementById('oTimKH');
    if (i) { i.value = ''; i.focus(); }
    this.timNgay();
  },

  /* Lọc + sắp xếp. Dùng chung cho lần vẽ cả màn hình và lần vá tại chỗ lúc đang gõ,
     để hai đường không bao giờ cho ra danh sách khác nhau. */
  locDS(){
    const q = this.maCu(Combo.norm(App.state.custQ || ''));
    const o = App.state.custO || {ma: 1, ten: 1, sdt: 1};
    /* Dò theo đúng loại đã tick. Gõ "36" mà để cả ba loại thì ra cả khách tên có số 36
       lẫn số điện thoại chứa 36 — bỏ tick cho gọn. */
    const soHoa = x => String(x || '').replace(/\D/g, '');
    /* Chỉ dò số điện thoại khi trong ô KHÔNG có chữ cái. Gõ "KH-0123" thì phần số là
       "0123", nằm lọt trong số 0910001233 của một khách khác — ra ba hồ sơ lạ ngay
       dòng đầu. Có chữ cái tức là người ta đang gõ mã hoặc tên, không phải số. */
    const laSo = !/[a-z]/.test(q);
    const khop = c => (o.ma && Combo.norm(c.code || '').includes(q))
      || (o.ten && Combo.norm(c.name || '').includes(q))
      || (o.sdt && laSo && soHoa(q) && soHoa(c.phone).includes(soHoa(q)));
    const ds = !q ? db.customers.slice() : db.customers.filter(khop);
    const sx = App.state.custSort || {k: 'code', d: 1};
    const codeNum = c => { const m = String(c.code || '').match(/(\d+)/); return m ? +m[1] : Infinity; };
    const khoa = {
      code: c => [codeNum(c), String(c.code || '')],
      name: c => [Combo.norm(c.name || '')],
      kham: c => [custLastVisit(c) || ''],
      sdt:  c => [String(c.phone || '').replace(/\D/g, '') || '\uffff'],
      diachi: c => [Combo.norm(fullAddr(c) || '\uffff')],
      no:   c => [custDebt(c)],
    };
    const lay = khoa[sx.k] || khoa.code;
    return ds.sort((a, b) => {
      const x = lay(a), y = lay(b);
      for (let i = 0; i < x.length; i++) {
        if (x[i] < y[i]) return -sx.d;
        if (x[i] > y[i]) return sx.d;
      }
      return 0;
    });
  },
  /* Vẽ tối đa ngần này dòng một lúc. Gò Quao có 6.002 khách; vẽ hết ra là 2,5 MB HTML,
     mở màn mất 4,7 giây và mỗi phím gõ trong ô tìm đứng gần 2 giây vì phải vẽ lại từ
     đầu. Không ai đọc tới dòng thứ 300, nên vẽ 300 dòng rồi có nút xem thêm. */
  SO_DONG: 300,
  hangHTML(list){
    const het = list.length > this.SO_DONG;
    const ds = het ? list.slice(0, this.SO_DONG) : list;
    return this._hang(ds) + (het ? `<tr><td colspan="9" style="text-align:center;padding:14px">
      <span class="sub-line">Đang hiện ${this.SO_DONG} trong số <b>${list.length}</b> khách —
      gõ tên hoặc số điện thoại ở ô tìm để lọc nhanh hơn.</span>
      <div class="form-actions" style="justify-content:center;margin-top:8px">
        <button class="btn small" onclick="Cust.hienHet()">Hiện tất cả ${list.length} khách</button></div></td></tr>` : '');
  },
  /* Bỏ giới hạn, vẽ hết — bấm là chấp nhận chờ */
  hienHet(){
    const cu = this.SO_DONG;
    this.SO_DONG = 1e9;
    const tb = document.getElementById('custRows');
    if (tb) tb.innerHTML = this.hangHTML(this.locDS());
    this.SO_DONG = cu;
  },
  _hang(list){
    return list.map(c => {
      const debt = custDebt(c);
      const lastV = custLastVisit(c);
      const dc = fullAddr(c);
      return `<tr class="clickable ${c.id === App.state.custSel ? 'sel-row' : ''}" onclick="Cust.pick('${c.id}')">
        <td class="num"><b>${h(c.code || '—')}</b></td>
        <td><span class="cell-who"><span class="avatar">${h((c.name || '?').split(' ').slice(-1)[0].slice(0, 2))}</span>
          <span><b>${h(c.name)}</b><span>${h(c.gender || '')}${c.dob ? (c.gender ? ', ' : '') + c.dob.slice(0, 4) : ''}${
            lastV ? ' · khám ' + fmtD(lastV) : ''}</span></span></span></td>
        <td class="num">${h(c.phone || '—')}</td>
        <td>${dc ? h(dc) : '<span class="sub-line">—</span>'}</td>
        ${Perm.can('thu') ? `<td class="r num" ${debt ? 'style="color:var(--danger);font-weight:600"' : ''}>${money(debt)}</td>` : ''}</tr>`;
    }).join('') || `<tr><td colspan="5" class="sub-line">${App.state.custQ
      ? 'Không có hồ sơ nào khớp. Thử bỏ bớt dấu tick, hoặc gõ ít chữ hơn.'
      : 'Chưa có khách hàng nào.'}</td></tr>`;
  },
  bcTimHTML(soRa){
    const o = App.state.custO || {ma: 1, ten: 1, sdt: 1};
    if (!App.state.custQ) return '';
    const ten = ['ma', 'ten', 'sdt'].filter(k => o[k]).map(k => ({ma: 'mã KH', ten: 'tên', sdt: 'số điện thoại'})[k]);
    if (!ten.length) return '<b style="color:var(--danger)">Chưa tick mục nào để dò</b> — tick Mã KH, Tên hoặc Số điện thoại.';
    return `Đang dò <b>${h(App.state.custQ)}</b> theo ${h(ten.join(', '))} — ra <b>${soRa}</b> hồ sơ.`;
  },

  /* Bấm tiêu đề cột: lần đầu sắp tăng dần, bấm lại thì đảo chiều */
  sapXep(k){
    const sx = App.state.custSort || {k:'code', d:1};
    App.state.custSort = (sx.k === k) ? {k, d: -sx.d} : {k, d: 1};
    App.render();
  },

  /* Tiền tố mã khách. Mỗi cơ sở một tiền tố riêng để nhìn mã là biết hồ sơ của đâu —
     Rạch Giá (Thời Đại) là RG. Đổi được trong Cài đặt → Thông tin phòng khám. */
  tienTo(){ const m = CFG('maKH', 'KH');
    /* Phòng khám chọn mã chỉ có số (Cài đặt → Bỏ chữ trước mã khách): không tiền tố.
       Vẫn giữ maKH vì chỗ khác đọc nó để biết đây là chi nhánh nào. */
    if ((db.clinic || {}).maChiSo) return '';
    return (((db.clinic || {}).maKH || m) + '').trim().toUpperCase() || m; },
  /* Ghép mã từ số thứ tự — MỌI chỗ cấp mã khách phải đi qua đây, để mã chỉ có số
     thì ra "0606" chứ không ra "-0606" */
  ghepMa(so){ const t = this.tienTo(); return t ? t + '-' + so : String(so); },
  /* ---------- Thời Đại: đổi tiền tố KH- sang RG- (v303) ----------
     KH-0123 → RG-0123, giữ nguyên phần số. Chỉ được gọi SAU khi đã kéo dữ liệu về
     (Sync.run): đổi trên bản chưa kéo thì hồ sơ cũ của máy lâu ngày không mở sẽ mang
     dấu giờ mới và đè mất hồ sơ đúng trên đám mây. Số nào đã có người mang mã RG- thì
     để nguyên, không gộp hai khách vào một mã. Trả về số hồ sơ đã sửa. */
  doiMaKhachRG(){
    if (!laRachGia() || (db.clinic || {}).maChiSo) return 0;
    const ds = db.customers || [], mau = /^KH\s*-\s*(\d+)$/i;
    const ma = c => String(c.code || '').trim().toUpperCase();
    const co = new Set(ds.map(ma)), sua = new Set();
    ds.forEach(c => {
      const m = ma(c).match(mau); if (!m) return;
      const moi = 'RG-' + m[1];
      if (co.has(moi)) return;
      co.add(moi); c.code = moi; sua.add(c);
    });
    const nMa = sua.size;
    /* "Người giới thiệu" lưu dạng TÊN (MÃ) và tìm lại khách theo mã đó */
    const conCu = new Set(ds.map(ma));
    ds.forEach(c => {
      if (!/\(KH-\d+\)\s*$/i.test(c.gtTen || '')) return;
      const so = c.gtTen.match(/\(KH-(\d+)\)\s*$/i)[1];
      if (conCu.has('KH-' + so) || !conCu.has('RG-' + so)) return;
      c.gtTen = c.gtTen.replace(/\(KH-(\d+)\)\s*$/i, '(RG-$1)'); sua.add(c);
    });
    const luc = Date.now();
    sua.forEach(c => { c._up = Math.max(luc, (+c._up || 0) + 1); });
    if (nMa && typeof Vet !== 'undefined') Vet.ghi('sua', 'Đổi tiền tố mã khách KH- sang RG-: ' + nMa + ' khách');
    return sua.size;
  },
  /* Phiếu giấy cũ của Thời Đại còn in KH-0123: gõ vậy vẫn phải ra RG-0123 */
  maCu(q){ return laRachGia() && /^kh-?\d/.test(q) ? q.replace(/^kh-?/, 'rg-') : q; },
  /* ---------- Bỏ chữ trước mã khách, chỉ giữ số ----------
     KH-0123 → 0123, GQ-0042 → 0042. Giữ nguyên số 0 đứng đầu để thứ tự sắp xếp và
     độ rộng không đổi. Hai khách mà bỏ chữ ra trùng số thì KHÔNG đổi ai cả — dừng
     lại và liệt kê, vì ghép nhầm mã là gán nhầm bệnh án. */
  keHoachChiSo(){
    const doi = [], giu = [];
    (db.customers || []).forEach(c => {
      const m = String(c.code || '').trim().match(/^[A-Za-z]+\s*-?\s*(\d+)$/);
      if (m) doi.push({c, moi: m[1]}); else giu.push(c);
    });
    const dem = {};
    doi.forEach(x => { dem[x.moi] = (dem[x.moi] || 0) + 1; });
    giu.forEach(c => { const k = String(c.code || '').trim(); if (k) dem[k] = (dem[k] || 0) + 1; });
    const trung = doi.filter(x => dem[x.moi] > 1);
    return {doi, giu, trung};
  },
  boChuMaForm(){
    const k = this.keHoachChiSo();
    const vd = k.doi.slice(0, 4).map(x => `${h(x.c.code)} → <b>${h(x.moi)}</b>`).join(' · ');
    App.modal('Bỏ chữ trước mã khách', k.trung.length ? `
      <div class="note-block warn-block">Không đổi được: bỏ chữ đi thì <b>${k.trung.length} khách</b> bị trùng số với người khác.
        Đổi tay mã của những người này trước (hoặc dùng <b>Dọn trùng lặp</b>), rồi làm lại.</div>
      <div class="card mb"><div class="card-b">${k.trung.slice(0, 40).map(x => `<div class="alert-line"><span class="alert-ico warn">!</span>
        <div>${h(x.c.code)} → ${h(x.moi)} · ${h(x.c.name || '')}</div></div>`).join('')}</div></div>
      <div class="form-actions"><button class="btn" onclick="App.closeModal()">Đóng</button></div>` : `
      <div class="note-block">Sẽ đổi mã của <b>${k.doi.length} khách</b>, chỉ giữ lại phần số: ${vd}${k.doi.length > 4 ? ' …' : ''}<br>
        Khách mới từ nay cũng chỉ có số. Hồ sơ, điều trị, phiếu thu đều gắn theo khách chứ không theo mã nên không mất liên kết.
        ${k.giu.length ? `<br>${k.giu.length} khách có mã không theo dạng chữ-số (đã là số, hoặc mã tự đặt) — giữ nguyên.` : ''}</div>
      <div class="note-block warn-block">Trước khi bấm: mọi máy ở phòng khám phải bấm <b>Ctrl+F5</b> (hoặc <b>Tải lại bản mới nhất</b>)
        để lên bản mới. Máy còn bản cũ sẽ cấp mã khách mới có chữ.</div>
      <div class="form-actions"><button class="btn" onclick="App.closeModal()">Hủy</button>
        <button class="btn primary" onclick="Cust.boChuMa()">Đổi ${k.doi.length} mã</button></div>`);
  },
  boChuMa(){
    const k = this.keHoachChiSo();
    if (k.trung.length) { this.boChuMaForm(); return; }
    const luc = Date.now();
    k.doi.forEach(x => { x.c.code = x.moi; x.c._up = luc; });
    db.clinic = db.clinic || {};
    db.clinic.maChiSo = true;
    if (typeof Vet !== 'undefined') Vet.ghi('sua', 'Bỏ chữ trước mã khách: đổi ' + k.doi.length + ' mã sang chỉ có số');
    save(); App.closeModal(); App.render();
    App.toast('Đã đổi ' + k.doi.length + ' mã khách sang chỉ có số ✓');
  },
  /* ---------- Mã khách do lễ tân tự gõ (v304) ----------
     App không cấp số nữa, chỉ dò xem mã vừa gõ đã có ai dùng chưa. So theo phần số,
     bỏ tiền tố và số 0 đứng đầu: 652, RG-652 và RG-0652 trên giấy là cùng một mã.
     Trả về '' khi ô chỉ còn mỗi tiền tố, tức là chưa nhập mã. */
  khoaMa(v){
    let k = this.maCu(Combo.norm(String(v || '')).replace(/\s+/g, ''));
    const t = Combo.norm(this.tienTo() || CFG('maKH', ''));
    if (t && k.startsWith(t) && /^(-|\d|$)/.test(k.slice(t.length))) k = k.slice(t.length).replace(/^-/, '');
    return /^\d+$/.test(k) ? k.replace(/^0+(?=\d)/, '') : k;
  },
  timTrungMa(v, boQuaId){
    const k = this.khoaMa(v);
    return k ? (db.customers || []).filter(x => x && x.id !== boQuaId && this.khoaMa(x.code) === k) : [];
  },
  doTrungMa(id){
    const o = document.getElementById('custMaTrung'), fm = document.getElementById('custForm');
    if (!o || !fm) return;
    const ds = this.timTrungMa(fm.code.value, id || null);
    o.style.display = ds.length ? '' : 'none';
    o.innerHTML = ds.length ? `<div class="note-block" style="background:var(--danger-soft);color:var(--danger);margin-top:6px">
      <b>Mã này đã có khách dùng</b>${ds.slice(0, 5).map(x => `<div>• ${this.moTaTrung(x)}</div>`).join('')}</div>` : '';
  },

  /* ---------- Dò hồ sơ đã có, tránh lập trùng một người ----------
     Gò Quao từng có 42 người bị lập hai hồ sơ, tiền và lịch sử điều trị xẻ làm đôi.
     Gộp lại được nhưng mất công, và trong lúc chưa gộp thì bác sĩ nhìn hồ sơ thiếu
     mất nửa quá trình điều trị. Chặn ngay lúc nhập rẻ hơn nhiều. */
  soGon(s){ return String(s || '').replace(/\D/g, ''); },
  tenGon(s){
    /* Bỏ cả ghi chú trong ngoặc — sổ cũ hay ghi "NGUYỄN THỊ ĐẦM (HS BÊN 21)" */
    return Combo.norm(String(s || '').replace(/\(.*?\)/g, '')).replace(/\s+/g, ' ').trim();
  },
  /* Trả về danh sách hồ sơ nghi trùng, nặng trước nhẹ sau.
     muc: 'ca' = trùng cả tên lẫn số · 'sdt' = chỉ trùng số · 'ten' = chỉ trùng tên */
  timTrung(ten, phone, boQuaId){
    const t = this.tenGon(ten), s = this.soGon(phone);
    if (!t && !s) return [];
    const ra = [];
    (db.customers || []).forEach(x => {
      if (!x || x.id === boQuaId) return;
      const xt = this.tenGon(x.name), xs = this.soGon(x.phone);
      const giongTen = !!t && xt === t, giongSo = !!s && xs === s;
      if (giongTen && giongSo) ra.push({c: x, muc: 'ca'});
      else if (giongSo) ra.push({c: x, muc: 'sdt'});
      else if (giongTen) ra.push({c: x, muc: 'ten'});
    });
    const hang = {ca: 0, sdt: 1, ten: 2};
    return ra.sort((a, b) => hang[a.muc] - hang[b.muc]).slice(0, 8);
  },
  moTaTrung(x){
    const db_ = ((x.record || {}).dienBien) || [];
    const lan = db_.length ? ' · khám lần cuối ' + fmtD(db_[db_.length - 1].date) : ' · chưa có lần khám nào';
    return h(x.code || '') + ' — ' + h(x.name || '') + (x.phone ? ' · ' + h(x.phone) : '') + lan;
  },
  /* Nhắc ngay trong lúc gõ, chưa chặn gì cả */
  doTrung(id){
    const o = document.getElementById('custTrung');
    const fm = document.getElementById('custForm');
    if (!o || !fm) return;
    const ds = this.timTrung((fm.name || {}).value, (fm.phone || {}).value, id || null);
    if (!ds.length) { o.style.display = 'none'; o.innerHTML = ''; return; }
    const nang = ds.some(x => x.muc === 'ca');
    o.style.display = '';
    o.innerHTML = `<div class="note-block" style="background:var(--${nang ? 'danger' : 'warn'}-soft);color:var(--${nang ? 'danger' : 'warn'})">
      <b>${nang ? 'Người này có thể đã có hồ sơ rồi' : 'Đã có hồ sơ gần giống'}</b>
      <div style="margin-top:6px">${ds.map(x => `<div>• ${this.moTaTrung(x.c)}
        <button type="button" class="link-btn" onclick="App.closeModal();Cust.pick('${x.c.id}')">mở hồ sơ này</button>
        <span class="sub-line">(${x.muc === 'ca' ? 'trùng cả tên và số điện thoại' : x.muc === 'sdt' ? 'trùng số điện thoại' : 'trùng tên'})</span></div>`).join('')}</div>
      <div class="sub-line" style="margin-top:6px">${nang
        ? 'Nếu đúng là người đó thì mở hồ sơ cũ ra ghi tiếp. Khác người thật thì cứ lưu — app chỉ nhắc, không cấm.'
        : 'Trùng tên hoặc chung số máy với người nhà là chuyện thường — cứ lưu bình thường. Đây chỉ là nhắc cho chắc.'}</div></div>`;
  },

  save(ev, id){
    ev.preventDefault();
    const d = Object.fromEntries(new FormData(ev.target).entries());
    d.name = (d.name||'').toUpperCase().trim();
    d.code = (d.code || '').toUpperCase().trim();
    /* CẢNH BÁO, KHÔNG CHẶN. Trùng tên không thôi là chuyện thường ở phòng khám —
       tên Việt lặp nhiều, trong kho đã có hàng chục "NGUYỄN THỊ ĐẦM" khác nhau. Hỏi
       lại mọi trường hợp trùng tên thì lễ tân bị hỏi cả ngày rồi bấm bừa cho qua,
       tới lúc trùng thật cũng bấm qua nốt.
       Nên chỉ dựng hộp thoại khi trùng CÙNG LÚC cả tên lẫn số điện thoại — gần như
       chắc chắn là một người. Các mức nhẹ hơn vẫn hiện nhắc ngay dưới ô nhập, người
       nhập nhìn thấy và tự quyết. Quyết định cuối cùng luôn là của người nhập. */
    const nang = this.timTrung(d.name, d.phone, id || null).filter(x => x.muc === 'ca');
    if (nang.length && this._daHoi !== (d.name + '|' + d.phone)) {
      this._daHoi = d.name + '|' + d.phone;
      const hoi = 'Đã có hồ sơ trùng CẢ TÊN LẪN SỐ ĐIỆN THOẠI:\n'
        + nang.slice(0, 5).map(x => '  • ' + (x.c.code || '') + ' — ' + (x.c.name || '')
            + (x.c.phone ? ' · ' + x.c.phone : '')).join('\n')
        + '\n\nNếu đúng là người đó thì nên mở hồ sơ cũ ra ghi tiếp, đừng lập hồ sơ mới —'
        + '\nlập mới là tiền và quá trình điều trị của họ bị tách làm hai.'
        + '\n\nVẫn lưu thành hồ sơ riêng?';
      if (!confirm(hoi)) { this.doTrung(id); return; }
    }
    this._daHoi = null;
    /* Mã do lễ tân tự gõ. Trùng thì CẢNH BÁO rồi để người nhập quyết, không chặn.
       Sửa hồ sơ mà không đụng tới mã thì không hỏi lại. */
    const maCuaHoSo = id ? (custById(id).code || '') : '';
    if (!this.khoaMa(d.code)) d.code = '';
    if (!d.code && (!id || maCuaHoSo)) { App.toast('Chưa nhập mã khách hàng'); if (ev.target.code) ev.target.code.focus(); return; }
    if (d.code !== maCuaHoSo) {
      const trung = this.timTrungMa(d.code, id || null);
      if (trung.length && !confirm('Mã ' + d.code + ' ĐÃ CÓ KHÁCH DÙNG:\n'
          + trung.slice(0, 5).map(x => '  • ' + x.code + ' — ' + (x.name || '') + (x.phone ? ' · ' + x.phone : '')).join('\n')
          + '\n\nBấm Hủy để quay lại sửa mã. Vẫn lưu trùng mã này?')) { this.doTrungMa(id); return; }
    }
    /* Chốt lại người giới thiệu lúc lưu, thay vì bám theo từng lần gõ: gõ đè lên
       chuỗi "TÊN (MÃ)" rồi mà gtId còn giữ người cũ thì sau này đếm ra sai người. */
    if (d.source !== undefined) {
      if ((d.source || '').trim() !== 'Người quen giới thiệu') {
        d.gtTen = ''; d.gtPhone = ''; d.gtId = '';
      } else {
        const ng = Cust.khachTuChuoi(d.gtTen);
        d.gtId = ng ? ng.id : '';
        d.gtTen = (d.gtTen || '').trim();
        d.gtPhone = (d.gtPhone || '').trim() || (ng ? (ng.phone || '') : '');
      }
    }
    d.province = (d.province || '').trim();
    d.ward = (d.ward || '').trim();
    d.street = (d.street || '').trim();
    if (d.oldAddr !== undefined) d.oldAddr = (d.oldAddr || '').trim();
    if (id) { Object.assign(custById(id), d); App.toast('Đã cập nhật hồ sơ ✓'); }
    else {
      const c = Object.assign({id:uid(), createdAt: d.createdAt || todayISO(),
        teeth:{}, record:{dienBien:[], vanDe:[]}}, d);
      db.customers.unshift(c); App.chonKhach(c.id); App.toast('Đã thêm khách hàng ✓');
      /* Khung hồ sơ nằm DƯỚI bảng danh sách. Phòng khám có hơn 500 hồ sơ nên sau khi
         lưu, màn hình đứng ở đầu bảng và khách vừa nhập nằm tít bên dưới — nhìn như
         app nhảy ra ngoài, không hiện gì. Cuộn tới đúng khung đó.
         Ô tìm còn chữ cũ cũng có thể đang lọc mất khách vừa thêm, nên xóa luôn. */
      App.state.custQ = '';
      setTimeout(() => {
        const el = document.getElementById('custDetail');
        /* Nhảy thẳng, không cuộn mượt: khung hồ sơ có thể cách tới mấy chục nghìn
           pixel khi danh sách dài, cuộn mượt quãng đó vừa lâu vừa chóng mặt. */
        App.cuonToi(el);
        const row = document.querySelector('#custRows .sel-row');
        if (row) row.classList.add('vua-chon');
      }, 60);
    }
    save(); App.closeModal(); App.render();
  },
  pick(id){
    App.chonKhach(id); App.render();
    /* Nhảy thẳng, KHÔNG cuộn mượt: danh sách vài trăm khách thì quãng cuộn cả chục
       nghìn pixel, cuộn mượt vừa lâu vừa chạy lố qua chỗ cần. */
    App.cuonToi($('#custDetail'));
  },

  /* Từ tab khác nhảy thẳng vào hồ sơ một khách.
     App.go kéo trang về đầu, mà hồ sơ nằm DƯỚI cả danh sách mấy trăm dòng, nên phải
     tự đưa nó vào tầm nhìn — không thì trông như bấm xong chẳng có gì đổi. */
  moHoSo(id){
    const c = custById(id);
    if (!c) { App.toast('Không tìm thấy hồ sơ khách này'); return; }
    App.chonKhach(id);
    /* Ô tìm kiếm còn chữ cũ có thể đang lọc mất người này khỏi danh sách */
    const q = Cust.maCu(Combo.norm(App.state.custQ || ''));
    const khop = !q || Combo.norm(c.name).includes(q) || Combo.norm(c.code || '').includes(q)
      || (/\d/.test(q) && (c.phone||'').replace(/\D/g,'').includes(q.replace(/\D/g,'')));
    if (!khop) App.state.custQ = '';
    App.go('customers');
    setTimeout(() => {
      const el = $('#custDetail');
      App.cuonToi(el);
      const row = document.querySelector('#custRows .sel-row');
      if (row) row.classList.add('vua-chon');
    }, 0);
  },

  toothClick(n, lop, ev){
    lop = lop || 'teeth';
    /* Giữ Ctrl (hoặc ⌘) bấm từng răng, giữ Shift bấm răng cuối để lấy cả dải —
       khỏi phải vào nút "Chọn nhiều răng" trước rồi mới bấm được. */
    if (ev && (ev.ctrlKey || ev.metaKey || ev.shiftKey)) {
      ev.preventDefault();
      if (!App.state.rangChon) App.state.rangChon = [];
      App.state.rangMo = null;
      if (ev.shiftKey && App.state.rangCuoi != null) this.chonDai(App.state.rangCuoi, n);
      else this.chonRang(n);
      return;
    }
    if (App.state.rangChon) { this.chonRang(n); return; }
    /* Sơ đồ chỉ để CHỌN răng. Bấm lần nữa vào răng đang mở thì đóng khung lại. */
    App.state.rangMo = (App.state.rangMo === n) ? null : n;
    App.render();
    setTimeout(() => { const o = document.getElementById('oRangGhi');
      App.cuonToi(o, 'nearest'); }, 0);
  },
  dongRang(){ App.state.rangMo = null; App.render(); },
  /* Hạng mục do khung ghi răng lập ra — đánh dấu tuRang để lần sau sửa đúng dòng đó
     chứ không đẻ thêm dòng mới mỗi lần bấm Lưu. */
  hangMucCua(c, n){
    return (db.treatments || []).find(t => t.customerId === c.id && String(t.tuRang) === String(n)) || null;
  },
  /* Dòng của răng n đúng tên dịch vụ ten (so theo tên đã bỏ dấu, và theo tên chuẩn trong bảng giá) */
  hangMucRang(c, n, ten){
    const dv = (db.services || []).find(x => Combo.norm(x.name || '') === Combo.norm(ten || ''));
    const ds = [Combo.norm(ten || '')].concat(dv ? [Combo.norm(dv.name || '')] : []);
    return (db.treatments || []).find(t => t.customerId === c.id && String(t.tuRang) === String(n)
      && ds.includes(Combo.norm(t.name || ''))) || null;
  },
  /* Mọi dịch vụ đang nằm trên răng n — kể cả dòng gộp nhiều răng (cầu răng "36, 37").
     Hồ sơ cũ chưa có dòng dịch vụ nào thì lấy tên ghi trên sơ đồ kế hoạch. */
  dvRang(c, n){
    const dt = (db.treatments || []).filter(t => t.customerId === c.id && Tooth.rangCua(t).includes(+n));
    if (dt.length) return dt.map(t => ({ten: t.name, hm: t}));
    const cu = ((c.teethKH || {})[n] || {}).dichVu;
    return cu ? [{ten: cu, hm: null}] : [];
  },
  /* Tổng tiền kế hoạch cho các răng: mỗi dòng dịch vụ tính một lần (cầu răng gộp
     nhiều răng không bị cộng lặp), răng chưa có dòng nào thì lấy giá bảng giá. */
  tienKeHoach(c, ds){
    const da = new Set();
    return ds.reduce((s, n) => s + this.dvRang(c, n).reduce((t, x) => {
      if (!x.hm) return t + Treat.giaCua(x.ten);
      if (da.has(x.hm.id)) return t;
      da.add(x.hm.id); return t + this.tinhTien(x.hm);
    }, 0), 0);
  },
  hangMucKH(c, id){
    return (db.treatments || []).find(t => t.customerId === c.id && t.tuKH && String(t.tuKH) === String(id)) || null;
  },
  tinhTien(hm){
    if (!hm) return 0;
    return Treat.thanhTien(hm.donGia != null ? hm.donGia : hm.price, hm.sl, hm.giamPct, hm.giamTien);
  },
  /* Từ sơ đồ khám bấm sang trang Dịch vụ. Có id thì mở thẳng hạng mục đó để sửa;
     không có thì mở hộp "Thêm dịch vụ" với răng này chọn sẵn — răng đã có dịch vụ
     rồi vẫn thêm được dịch vụ khác. */
  dvChoRang(n, id){
    const c = custById(App.state.custSel); if (!c) return;
    App.chonKhach(c.id);
    Treat.trang = 'dichvu';
    App.go('treatment');
    setTimeout(() => { if (id) Treat.itemForm(id); else Treat.khThem(n); }, 60);
  },
  /* Khung ghi cho một răng — trước đây là nội dung của hộp thoại, nay vẽ thẳng
     xuống dưới sơ đồ nên trả về HTML thay vì tự bật hộp thoại. */
  rangFormHTML(c, n, lop){
    lop = lop || 'teeth';
    if (!c) return '';
    const kh = lop === 'teethKH', st = lop === 'teethST';
    const hienTai = (c.teeth||{})[n];
    /* Trên sơ đồ kế hoạch, răng chưa có kế hoạch thì lấy sẵn tình trạng bên sơ đồ
       trước điều trị — ô ghi "Tình trạng hiện tại" thì phải đúng là hiện tại. */
    /* Sơ đồ sau điều trị cũng lấy sẵn tình trạng trước điều trị làm nền —
       răng nào chưa động tới thì vẫn y như cũ. */
    const t = (c[lop]||{})[n]
      || ((kh || st) && hienTai ? Object.assign({}, hienTai, kh ? {dichVu: ''} : {})
                                : {s:'ok', mat:[], note:''});
    const mat = t.mat || [];
    return `
    ${st ? `<div class="ba-muc"><b>Lịch sử điều trị răng ${n}</b>
        <span class="sub-line">gom từ hạng mục điều trị và diễn biến có nhắc R${n}</span></div>
      ${Cust.lichSuRangHTML(c, n)}
      <div class="note-block mb" style="margin-top:10px">Bên dưới là <b>tình trạng răng sau khi điều trị xong</b>.
        Phần mềm đã dựng sẵn theo dịch vụ đã hoàn tất${hienTai ? ` (trước điều trị: <b>${h(Tooth.moTa(n, hienTai))}</b>)` : ''};
        sửa ở đây thì lần dựng lại sau sẽ <b>không đè lên</b> răng này nữa.</div>` : ''}
    ${kh ? `<div class="note-block mb">Đang lập <b>kế hoạch điều trị</b> cho răng ${n}:
        ghi <b>tình trạng hiện tại</b> của răng, rồi chọn <b>dịch vụ sẽ làm</b> cho răng đó.
        ${hienTai ? `<br>Sơ đồ trước điều trị đang ghi: <b>${h(Tooth.moTa(n, hienTai))}</b>` : ''}</div>` : ''}
    <form class="form-grid" onsubmit="Cust.toothSave(event,${n},'${lop}')">
      <div class="f full"><label>${st ? 'Tình trạng sau điều trị' : 'Tình trạng hiện tại'}</label>
        ${oTinhTrang(t.s, ' onchange="Cust.toothMatHien(this.value)"', t.sKhac)}</div>
      ${oMucSau(t.s)}
      ${oMucLungLay(t.s)}
      ${oLoaiSu(t.s, t)}

      <div class="f full" id="oMat" style="display:${!kh && TT_CO_MAT.includes(t.s)?'':'none'}">
        <label>Mặt răng (chọn được nhiều mặt)</label>
        <div class="check-row">${TOOTH_SURF.map(([k,l])=>
          `<label><input type="checkbox" name="mat" value="${k}"${mat.includes(k)?' checked':''}> ${h(l)}</label>`).join('')}</div>
      </div>
      <div class="f full" id="oNoiNha" style="display:${!kh && TT_CO_NOI_NHA.includes(t.s)?'':'none'}"><div class="check-row">
        <label><input type="checkbox" name="nn"${t.nn?' checked':''}> Răng đã nội nha (điều trị tủy)</label></div></div>
      <div class="f full" id="oChanRang" style="display:${t.s === 'thaolap' ? '' : 'none'}">
        <label>Nền hàm</label><div class="check-row">
        <label><input type="checkbox" name="chanRang"${t.chanRang?' checked':''}> Còn chân răng dưới hàm tháo lắp</label></div>
        <div class="combo-hint">Bỏ trống nghĩa là vùng này đã nhổ sạch, hàm tì thẳng lên sống hàm.</div></div>
      ${Cust.oHamKhung(c, lop, [n], t.s)}
      <div class="f full" id="oChop" style="display:${!kh && TT_CO_CHOP.includes(t.s)?'':'none'}"><label>Dấu hiệu quanh chóp</label><div class="check-row">
        <label><input type="checkbox" name="loDo"${t.loDo?' checked':''}> Lỗ dò</label>
        <label><input type="checkbox" name="sung"${t.sung?' checked':''}> Sưng đáy hành lang</label></div></div>
      <div class="f full" style="display:${kh?'none':''}"><label>Ghi chú</label><input name="note" value="${h(t.note||'')}" placeholder="Vd: sâu ngà sâu, còn ê buốt…"></div>
      ${(kh || lop === 'teeth') ? `<div class="f full"><label>Chẩn đoán</label>
        ${Combo.html('cbRangDX','chanDoan', icdName((lop === 'teeth' ? ((c.teethKH||{})[n]||{}).chanDoan : t.chanDoan) || '')||'',
          Cust.icdHopVoi(t.s, hienTai),
          'Gõ tên bệnh hoặc mã ICD', null, 'Mã hợp với tình trạng răng được xếp lên đầu; gõ để tra cả bảng ICD.')}</div>
      ${(() => {
        /* Dịch vụ và giá đã chuyển hẳn sang trang "2. Dịch vụ & điều trị" —
           khung này chỉ còn việc khám: ghi tình trạng răng và chẩn đoán. Vẫn hiện dịch
           vụ đang có của răng để nhìn một phát là biết, kèm nút bấm thẳng sang đó. */
        const ds = Cust.dvRang(c, n);
        return `<div class="f full"><label>Dịch vụ của răng ${n}${ds.length > 1 ? ' (' + ds.length + ')' : ''}</label>
          <div class="note-block" style="margin:0">
            ${ds.length ? ds.map(x => `<div style="margin:2px 0"><b>${h(x.ten)}</b>${x.hm
                ? ` · <span class="pill ${trangThaiMau(x.hm.status)}">${h(x.hm.status)}</span>
                   · <a href="#" onclick="event.preventDefault();Cust.dvChoRang(${n},'${x.hm.id}')">sửa</a>` : ''}</div>`).join('')
                   : 'Chưa có dịch vụ nào cho răng này.'}
            <div class="form-actions" style="justify-content:flex-start;margin-top:8px">
              <button type="button" class="btn small" onclick="Cust.dvChoRang(${n})">${
                ds.length ? 'Thêm dịch vụ khác cho răng này →' : 'Thêm dịch vụ cho răng này →'}</button></div>
            <div class="combo-hint">Dịch vụ và giá nay ghi ở trang <b>2. Dịch vụ &amp; điều trị</b>.</div>
          </div></div>` ;
      })()}` : ''}
      ${kh ? '' : `<div class="note-block full">Nội nha để riêng vì răng <b>đã nội nha rồi bọc sứ</b> là chuyện thường —
        chọn "Răng sứ" mà vẫn tick được nội nha, sơ đồ hiện cả hai.</div>`}
      <div class="form-actions full">
        ${(c[lop]||{})[n]?`<button type="button" class="btn danger" onclick="Cust.toothXoa(${n},'${lop}')">Xóa đánh dấu</button><span class="spacer"></span>`:''}
        <button type="button" class="btn" onclick="Cust.dongRang()">Đóng</button>

        <button class="btn primary">Lưu</button></div>
    </form>`;
  },

  /* Thẻ sơ đồ răng — nay nằm ở tab Điều trị, trang "1. Khám".
     Tách ra khỏi màn Khách hàng để tab đó chỉ còn việc hành chính. */
  soDoCardHTML(c){
      const lop = App.state.lopRang || 'teeth';
      const coKH = !!(Object.keys(c.teethKH||{}).length || c.hamKhungKH);
      const coST = !!(Object.keys(c.teethST||{}).length || c.hamKhungST);
      const keHoach = lop === 'teethKH', sauDT = lop === 'teethST';
      const xongCount = (db.treatments||[]).filter(t => t.customerId === c.id
        && t.status === 'Hoàn tất' && Tooth.rangCua(t).length).length;
      /* Ba bước của một ca điều trị, đi theo đúng thứ tự công việc thật ở ghế:
         khám ghi hiện trạng -> bàn với khách rồi vạch kế hoạch -> làm xong thì
         chốt lại tình trạng mới. Trước đây ba cái này là ba tab ngang hàng nên
         không ai biết nên bắt đầu từ đâu. */
      const soHT = Object.keys(c.teeth || {}).filter(n => Tooth.moTa(n, c.teeth[n]) !== 'Bình thường').length;
      const khoKH = c.teethKH || {};
      const rangKH = Object.keys(khoKH).filter(n => khoKH[n] && khoKH[n].dichVu);
      const soKH = rangKH.length;
      const tienKH = Cust.tienKeHoach(c, rangKH);
      const soST = Object.keys(c.teethST || {}).filter(n => Tooth.moTa(n, c.teethST[n]) !== 'Bình thường').length;

      const BUOC = [
        {k: 'teeth',   so: 1, ten: 'Tình trạng ban đầu',
         mo: soHT ? soHT + ' răng đã ghi' : 'chưa ghi răng nào', xong: soHT > 0},
        {k: 'teethKH', so: 2, ten: 'Kế hoạch điều trị',
         mo: soKH ? soKH + ' răng · ' + money(tienKH) : 'chưa có kế hoạch', xong: soKH > 0},
        {k: 'teethST', so: 3, ten: 'Tình trạng sau điều trị',
         mo: soST ? soST + ' răng đã xong' : 'chưa có gì', xong: soST > 0},
      ];
      return `<div class="card mb">
      <div class="card-h"><h2>Sơ đồ răng</h2>
        <span class="hint">${sauDT ? 'nhấn vào răng để xem lịch sử điều trị của răng đó' : 'nhấn vào răng để ghi tình trạng'}</span><span class="spacer"></span>
        ${sauDT ? '' : `<button class="btn small ${App.state.rangChon?'primary':''}" onclick="Cust.batChonNhieu()">
            ${App.state.rangChon ? 'Xong chọn nhiều răng' : 'Chọn nhiều răng cùng lúc'}</button>`}
        ${keHoach ? `<button class="btn small" onclick="Cust.chepSangKH()">Chép lại từ hiện trạng</button>
          ${coKH?`<button class="btn small danger" onclick="Cust.xoaKH()">Xóa kế hoạch</button>`:''}` : ''}
        ${sauDT ? `<button class="btn small primary" onclick="Cust.dungST()">Dựng lại từ hạng mục đã hoàn tất</button>
          ${coST?`<button class="btn small danger" onclick="Cust.xoaST()">Xóa sơ đồ</button>`:''}` : ''}</div>
      <div class="card-b">
        <div class="sub-line" style="margin:0 0 12px">${h((BUOC.find(b => b.k === lop) || {}).mo || '')}</div>

        ${keHoach ? `<div class="note-block mb">Bấm vào răng cần làm: ô <b>Tình trạng hiện tại</b> đã lấy sẵn từ bước 1,
          bạn chỉ cần chọn <b>chẩn đoán</b>. Dịch vụ và giá ghi ở trang <b>2. Dịch vụ &amp; điều trị</b>.
          ${App.state.rangChon ? '' : '<br>Làm <b>cùng một dịch vụ cho nhiều răng</b> (cầu răng, niềng, tháo lắp) thì bấm <b>Chọn nhiều răng cùng lúc</b> ở góc trên — phần mềm gộp thành một dòng dịch vụ có số lượng.'}</div>` : ''}
        ${sauDT ? `<div class="note-block mb">Sơ đồ này ghi <b>tình trạng răng sau khi đã điều trị</b>.
          Bấm <b>Dựng lại từ hạng mục đã hoàn tất</b> để phần mềm tự vẽ theo những dịch vụ đã xong
          (${xongCount} hạng mục có ghi số răng), rồi bấm vào từng răng để xem <b>lịch sử điều trị</b> và sửa lại nếu cần.
          Răng đã sửa tay thì lần dựng sau không bị ghi đè.</div>` : ''}
        ${App.state.rangChon ? `<div class="note-block mb" style="border-color:var(--accent)">
          Đang <b>chọn nhiều răng</b> — bấm vào từng răng để chọn hoặc bỏ chọn.
          Đã chọn <b>${App.state.rangChon.length} răng</b>${App.state.rangChon.length?': '+App.state.rangChon.slice().sort((a,b)=>a-b).map(n=>'R'+n).join(', '):''}.
          <div class="form-actions" style="justify-content:flex-start;margin-top:8px">
            <button class="btn small primary" ${App.state.rangChon.length?'':'disabled'}
              onclick="${keHoach ? 'Cust.keHoachNhieu()' : 'Cust.khamNhieu()'}">${
              keHoach ? 'Thêm dịch vụ cho' : 'Ghi tình trạng cho'} ${App.state.rangChon.length} răng</button>
            <button class="btn small" onclick="Cust.batChonNhieu()">Thoát chọn nhiều</button></div></div>` : ''}
        ${Tooth.hamHTML(c, lop)}
        ${Cust.oGhiRangHTML(c, lop)}
        ${keHoach ? '' : Cust.khoiNhaChu(c, lop)}
        ${Tooth.tomTatHTML(c, lop)}
        ${keHoach ? (() => {
          const kho = c.teethKH || {};
          const ds = Object.keys(kho).map(Number).filter(n => !isNaN(n) && kho[n] && kho[n].dichVu).sort((a,b)=>a-b);
          const tong = Cust.tienKeHoach(c, ds);
          return `<div class="tooth-info" style="border-color:var(--accent)"><b>Kế hoạch điều trị:</b><br>
            ${ds.length ? ds.map(n => `R${n}: ${h(Tooth.moTa(n, kho[n]))}${
              kho[n].chanDoan ? ' · <i>' + h(icdName(kho[n].chanDoan)) + '</i>' : ''} → <b>${
              Cust.dvRang(c, n).map(x => h(x.ten)).join(' + ')}</b>`).join('<br>')
                        : 'Chưa răng nào có kế hoạch — thêm dịch vụ ở trang <b>2. Dịch vụ &amp; điều trị</b>.'}
            ${tong ? `<br><br>Tạm tính <b>${money(tong)}</b> cho ${ds.length} răng` : ''}</div>`;
        })() : ''}
        ${sauDT ? (() => {
          const co = [];
          TEETH_ALL.forEach(n => {
            const ls = Cust.lichSuRang(c, n).filter(x => x.loai === 'dv');
            if (ls.length) co.push({n, ls});
          });
          if (!co.length) return `<div class="tooth-info" style="border-color:var(--accent)">
            <b>Lịch sử điều trị theo răng:</b><br>Chưa có dịch vụ nào ghi số răng.
            Vào trang <b>2. Dịch vụ &amp; điều trị</b>, mở từng dịch vụ và điền ô <b>Răng</b> (vd: 36, 37).</div>`;
          return `<div class="tooth-info" style="border-color:var(--accent)"><b>Lịch sử điều trị theo răng:</b><br>
            ${co.map(x => `R${x.n}: ` + x.ls.map(v =>
              `${h(v.ten)} <span class="sub-line">(${fmtD(v.ngay)}${v.status ? ' · ' + h(v.status) : ''}${
                v.bs ? ' · ' + h(v.bs) : ''})</span>`).join(' → ')).join('<br>')}
            <br><br><span class="sub-line">${co.length} răng đã được điều trị · bấm vào răng để xem chi tiết.</span></div>`;
        })() : ''}
        ${Tooth.chuThichHTML()}
      </div>
    </div>`;
  },

  /* ---------- Thanh ba bước của màn khách hàng ---------- */
  BUOC_KH: [
    ['hanhchinh', '1. Thông tin hành chính'],
    ['kham',      '2. Khám & chẩn đoán'],
    ['kehoach',   '3. Lập kế hoạch điều trị'],
    ['sau',       'Sau điều trị'],
  ],
  LOP_BUOC: {kham:'teeth', kehoach:'teethKH', sau:'teethST'},
  buocTabsHTML(buoc){
    return `<div class="subtabs">${this.BUOC_KH.map(([k, l]) =>
      `<button class="subtab ${buoc === k ? 'active' : ''}" onclick="Cust.doiBuoc('${k}')">${h(l)}</button>`).join('')}</div>`;
  },
  doiBuoc(k){
    App.state.buocKH = k;
    App.state.rangMo = null;
    App.state.rangChon = null;
    App.render();
  },
  /* Khối nằm ngay dưới sơ đồ. Chưa chọn răng thì không hiện gì — trước đây chỗ này
     là một đoạn nhắc cách dùng, nhưng nhắc mãi một câu người làm hằng ngày đã thuộc
     thì chỉ tổ đẩy sơ đồ lên cao. */
  oGhiRangHTML(c, lop){
    const n = App.state.rangMo;
    if (App.state.rangChon) return '';
    if (!n) return '';
    const vt = (Tooth.hamTren(n) ? 'hàm trên' : 'hàm dưới') + (Tooth.benPhai(n) ? ' bên phải' : ' bên trái');
    return `<div class="card mb" id="oRangGhi" style="margin-top:14px;border-color:var(--accent)">
      <div class="card-h"><h2>Răng ${n}</h2><span class="hint">${h(vt)}</span><span class="spacer"></span>
        <button class="btn small" onclick="Cust.dongRang()">Đóng</button></div>
      <div class="card-b">${this.rangFormHTML(c, n, lop)}</div></div>`;
  },
  /* Lập hoặc cập nhật hạng mục điều trị. khoa cho biết hạng mục này do đâu sinh ra
     ({tuRang:'17'} hoặc {tuKH:'id'}) để lần sau sửa đúng dòng đó chứ không đẻ dòng mới.
     Bỏ trống dịch vụ thì gỡ hạng mục — nhưng chỉ khi chưa làm gì: đã ghi công đoạn
     mà xóa thì mất cả tiền công lẫn công nợ. */
  ghiHangMuc(c, khoa, ten, gia, nhan){
    const k = Object.keys(khoa)[0], v = khoa[k];
    /* Một răng làm được nhiều dịch vụ (trám + bọc sứ, nội nha + chốt…): với răng thì
       chỉ sửa lại dòng CÙNG TÊN dịch vụ; tên khác là dịch vụ mới, thêm dòng mới.
       Trước đây tìm theo mỗi số răng nên dịch vụ thứ hai ghi đè lên dịch vụ đầu. */
    const cu = (k === 'tuRang' && ten)
      ? this.hangMucRang(c, v, ten)
      : (db.treatments || []).find(t => t.customerId === c.id && String(t[k]) === String(v));
    if (!ten) {
      if (!cu) return;
      if ((cu.cd || []).length) {
        App.toast((nhan || 'Mục này') + ' đã ghi công đoạn nên giữ lại hạng mục — xóa ở trang Dịch vụ nếu thật sự muốn bỏ');
        return;
      }
      db.treatments = db.treatments.filter(x => x.id !== cu.id);
      return;
    }
    const dv = (db.services || []).find(x => Combo.norm(x.name || '') === Combo.norm(ten));
    /* Bảo hành: làm lại không tính phí — đơn giá, giảm giá, thành tiền đều về 0 để công
       nợ, phiếu thu, doanh thu, liên thông chỗ nào tính lại cũng ra 0. */
    const bh = ('baoHanh' in gia) ? !!gia.baoHanh : !!(cu && cu.baoHanh);
    const donGia = bh ? 0 : (gia.donGia || (dv ? (dv.price || 0) : 0));
    const sl = Math.max(1, gia.sl || 1);
    const giamPct = bh ? 0 : Math.min(100, Math.max(0, gia.giamPct || 0));
    const giamTien = bh ? 0 : (gia.giamTien || 0);
    const o = Object.assign({}, khoa, {
      name: dv ? dv.name : ten, group: dv ? dv.group : 'Khác', serviceId: dv ? dv.id : '',
      tooth: gia.tooth || '', donGia, sl, giamPct, giamTien,
      price: Treat.thanhTien(donGia, sl, giamPct, giamTien),
      status: gia.status || 'Báo giá'});
    if ('baoHanh' in gia) o.baoHanh = bh ? 1 : 0;
    /* Lab: chỉ ghi khi form có chọn, để sửa từ sơ đồ răng không xoá mất lab đã ghi */
    if ('tienLab' in gia && Treat.laPhucHinh(o.group)) {
      o.tenLab = gia.tenLab || ''; o.monLab = gia.monLab || ''; o.slLab = gia.slLab || 1;
      if (gia.tienLab || !cu) o.tienLab = gia.tienLab || 0;
    }
    if (cu) Object.assign(cu, o, {_up: Date.now()});
    else {
      const ep = Dot.dangChon(c);
      db.treatments.push(Object.assign({id: uid(), customerId: c.id, episodeId: ep ? ep.id : '',
        doctorId: (ep && ep.doctorId) || '', assistantId: '', date: todayISO(), cd: []}, o));
    }
  },

  /* Hàm khung là chuyện của CẢ HÀM, không phải của một cái răng — nhưng chỉ hỏi
     khi răng đang được đánh dấu là răng tháo lắp, vì ngoài lúc đó ra hỏi cũng vô nghĩa.
     Tick vào thì ghi cho đúng cái hàm chứa răng đó. */
  khoaHK(lop){ return {teethKH: 'hamKhungKH', teethST: 'hamKhungST'}[lop] || 'hamKhung'; },
  oHamKhung(c, lop, ds, sHienTai){
    const k = this.khoaHK(lop), hk = c[k] || {};
    const tren = ds.some(n => Tooth.hamTren(n)), duoi = ds.some(n => !Tooth.hamTren(n));
    const dang = (tren && hk.tren) || (duoi && hk.duoi);
    const ten = [tren && 'hàm trên', duoi && 'hàm dưới'].filter(Boolean).join(' và ');
    return `<div class="f full" id="oHamKhung" style="display:${sHienTai === 'thaolap' ? '' : 'none'}">
      <label>Hàm khung tháo lắp</label>
      <div class="check-row">
        <label><input type="radio" name="hk" value="0"${dang?'':' checked'}> Không có hàm khung</label>
        <label><input type="radio" name="hk" value="1"${dang?' checked':''}> Có hàm khung ${h(ten)}</label>
      </div>
      <input name="hkNote" value="${h(hk.note||'')}" placeholder="Ghi chú: khung Titan, móc răng 34-44…" style="margin-top:6px">
      <div class="combo-hint">Ghi cho <b>cả ${h(ten)}</b> chứ không riêng răng này — hàm khung vốn là một khối.</div></div>`;
  },
  luuHamKhung(f, c, lop, ds){
    const o = f.querySelector('[name="hk"]:checked');
    if (!o) return;                                   /* tình trạng không phải tháo lắp */
    const k = this.khoaHK(lop);
    const hk = c[k] || (c[k] = {});
    const co = o.value === '1';
    if (ds.some(n => Tooth.hamTren(n))) hk.tren = co;
    if (ds.some(n => !Tooth.hamTren(n))) hk.duoi = co;
    hk.note = ((f.querySelector('[name="hkNote"]') || {}).value || '').trim();
    if (!hk.tren && !hk.duoi && !hk.note) delete c[k];
  },

  /* Răng đang ở tình trạng này thì thường làm những dịch vụ nào — chỉ là gợi ý,
     gõ tự do vẫn được. Khớp theo TÌNH TRẠNG HIỆN TẠI của răng. */
  DV_THEO_KH: {
    sauNong: ['Trám sâu răng phía trong — tiêu chuẩn','Trám răng cửa — tiêu chuẩn',
              'Trám cổ răng','Trám răng sữa'],
    sauSau:  ['Trám sâu răng phía trong — nâng cao','Che tủy gián tiếp','Che tủy trực tiếp',
              'Nội nha răng cối lớn — gói cơ bản','Trám sâu răng phía trong — tiêu chuẩn'],
    sauTuy:  ['Nội nha răng cối lớn — gói cơ bản','Nội nha răng cối nhỏ','Nội nha răng cửa',
              'Răng toàn sứ Zirconia','Endocrown','Nhổ răng vĩnh viễn — 2 chân'],
    crown:   ['Gắn lại răng sứ kim loại','Gắn lại răng toàn sứ','Răng toàn sứ Zirconia','Nội nha lại'],
    noinha:  ['Răng toàn sứ Zirconia','Endocrown','Trám sâu răng phía trong — nâng cao','Nội nha lại'],
    chanrang:['Nhổ răng vĩnh viễn — 2 chân','Nhổ chân răng','Trụ Implant Hàn Quốc','Răng tháo lắp nhựa — Nhật'],
    caries:  ['Trám sâu răng phía trong — tiêu chuẩn','Trám răng cửa — tiêu chuẩn',
              'Nội nha răng cối lớn — gói cơ bản','Răng toàn sứ Zirconia','Nhổ răng vĩnh viễn — 2 chân'],
    filled:  ['Trám sâu răng phía trong — nâng cao','Răng toàn sứ Zirconia','Endocrown','Inlay / Onlay Emax'],
    crownKL: ['Gắn lại răng sứ kim loại','Răng toàn sứ Zirconia','Răng toàn sứ Cercon'],
    crownTS: ['Gắn lại răng toàn sứ','Răng toàn sứ Cercon','Răng toàn sứ Lava'],
    pontic:  ['Gắn lại răng sứ kim loại','Gắn lại răng toàn sứ','Trụ Implant Hàn Quốc','Răng toàn sứ Zirconia'],
    missing: ['Trụ Implant Hàn Quốc','Trụ Implant Pháp','Răng tháo lắp nhựa — Nhật',
              'Hàm khung hợp kim Titan','Răng toàn sứ Zirconia'],
    thaolap: ['Răng tháo lắp nhựa — Nhật','Hàm khung hợp kim Titan','Đệm hàm','Thêm móc','Vá hàm nứt, vỡ','Gắn lại răng rơi'],
    implant: ['Răng toàn sứ Zirconia','Hàm tạm trên Implant','Thanh bar liên kết'],
    ok:      ['Cạo vôi răng — mức độ 1','Khám và tư vấn','Trám sâu răng phía trong — tiêu chuẩn'],
  },
  /* Mã ICD hay dùng cho từng tình trạng răng — xếp lên đầu ô chẩn đoán của răng đó */
  ICD_THEO_TT: {
    sauNong: ['K02.1','K02.0','K02.9','K02.8'],
    sauSau:  ['K02.1','K02.5','K04.0','K02.9'],
    sauTuy:  ['K02.5','K04.0','K04.1','K04.5','K04.6','K04.7'],
    crown:   ['K08.1','K02.5','K03.7','K04.5'],
    noinha:  ['K04.5','K04.1','K03.7','K02.5'],
    chanrang:['K08.3','K04.5','K04.6','K04.7'],
    caries:  ['K02.1','K02.0','K02.5','K02.9','K02.8'],
    filled:  ['K02.8','K02.1','K02.9'],
    crownKL: ['K08.1','K02.5','K03.7'],
    crownTS: ['K08.1','K02.5','K03.7'],
    pontic:  ['K08.1','Z97.2','K08.2'],
    missing: ['K08.1','K08.2','K08.3'],
    thaolap: ['Z97.2','Z46.3','K08.1'],
    implant: ['K08.1','K08.2'],
    ok:      ['Z01.2','K03.6','K05.1'],
  },
  icdHopVoi(tt, rangHT){
    const uu = (this.ICD_THEO_TT[tt] || []).slice();
    const t = rangHT || {};
    if (t.loDo) uu.unshift('K04.6');
    if (t.sung) uu.unshift('K04.7');
    if (t.nn)   uu.unshift('K04.5');
    if (TT_SAU.includes(tt) && (t.loDo || t.sung)) uu.unshift('K04.1');
    const het = icdOptions();
    const daCo = [];
    const dau = uu.filter(m => { if (daCo.indexOf(m) >= 0) return false; daCo.push(m); return true; })
      .map(ma => het.find(x => x.s === ma)).filter(Boolean)
      .map(x => Object.assign({}, x, {s: x.s + ' · hay gặp'}));
    const bo = new Set(daCo);
    return dau.concat(het.filter(x => !bo.has(x.s)));
  },
  /* Răng sâu mà có lỗ dò / sưng / đã nội nha thì thường phải nội nha (hoặc nội nha lại)
     trước khi phục hình — đưa lên đầu danh sách gợi ý. */
  dvHopVoi(tt, rangHT){
    const ds = (this.DV_THEO_KH[tt] || []).slice();
    const t = rangHT || {};
    if ((TT_SAU.includes(tt) || tt === 'filled' || laSu(tt)) && (t.loDo || t.sung || t.nn)) {
      ds.unshift('Điều trị tủy lại', 'Nội nha răng cối lớn — gói cơ bản');
    }
    /* Chỉ giữ những dịch vụ thật sự có trong bảng giá */
    const co = new Set((db.services||[]).map(x => Combo.norm(x.name||'')));
    return [...new Set(ds)].filter(x => co.has(Combo.norm(x))).slice(0, 6);
  },
  /* Đổi mức sâu thì các ô bên dưới phải mở lại theo đúng mức đó */
  doiMucSau(){ this.toothMatHien('sau'); },
  toothMatHien(v){
    const keHoach = (App.state.lopRang === 'teethKH');
    const ms = document.getElementById('oMucSau');
    if (ms) ms.style.display = laSau(v) ? '' : 'none';
    /* 'sau' chỉ là mục lớn — ô nào được hỏi là do MỨC ĐỘ quyết định */
    if (v === 'sau') v = ((document.querySelector('[name="mucSau"]:checked') || {}).value) || 'sauNong';
    const o = document.getElementById('oMat');
    if (o && !keHoach) o.style.display = TT_CO_MAT.includes(v) ? '' : 'none';
    /* Chọn "Răng sứ" thì mới hỏi kim loại hay toàn sứ */
    const ls = document.getElementById('oLoaiSu');
    if (ls) ls.style.display = laSu(v) ? '' : 'none';
    /* Hàm tháo lắp: hỏi thêm dưới đó còn chân răng hay đã nhổ sạch */
    const cr = document.getElementById('oChanRang');
    if (cr) {
      cr.style.display = (v === 'thaolap') ? '' : 'none';
      if (v !== 'thaolap') cr.querySelectorAll('input').forEach(x => x.checked = false);
    }
    /* Lỗ dò / sưng đáy hành lang chỉ có nghĩa ở răng hở tủy và răng sứ — giấu đi thì
       bỏ luôn dấu tick, kẻo lưu lại dấu hiệu của tình trạng cũ. */
    const chop = document.getElementById('oChop');
    if (chop && !keHoach) {
      const duoc = TT_CO_CHOP.includes(v);
      chop.style.display = duoc ? '' : 'none';
      if (!duoc) chop.querySelectorAll('input').forEach(x => x.checked = false);
    }
    const ll = document.getElementById('oMucLL');
    if (ll) ll.style.display = (v === 'lunglay') ? '' : 'none';
    const tg = document.getElementById('oTuGhi');
    if (tg) { tg.style.display = (v === 'khac') ? '' : 'none'; if (v === 'khac') tg.focus(); }
    /* Mất răng, implant, tháo lắp thì không có tủy để nội nha — giấu luôn ô tick,
       và bỏ dấu đã tick kẻo lưu lại một thông tin vô lý. */
    /* Chỉ răng tháo lắp mới hỏi hàm khung */
    const hk = document.getElementById('oHamKhung');
    if (hk) hk.style.display = (v === 'thaolap') ? '' : 'none';
    const nn = document.getElementById('oNoiNha');
    if (nn && !keHoach) {
      const duoc = TT_CO_NOI_NHA.includes(v);
      nn.style.display = duoc ? '' : 'none';
      if (!duoc) { const cb = nn.querySelector('[name="nn"]'); if (cb) cb.checked = false; }
    }
  },
  toothSave(ev, n, lop){
    lop = lop || 'teeth';
    ev.preventDefault();
    const f = ev.target;
    const d = Object.fromEntries(new FormData(f).entries());
    /* Mục lớn trong ô chọn -> lưu xuống mức/loại cụ thể đã tick */
    if (d.s === 'sau') d.s = ((f.querySelector('[name="mucSau"]:checked') || {}).value) || 'sauNong';
    if (d.s === 'lunglay') d.s = ((f.querySelector('[name="mucLL"]:checked') || {}).value) || 'll1';
    if (d.s === 'crown') d.s = ((f.querySelector('[name="loaiSu"]:checked') || {}).value) || 'crownTS';
    const mat = TT_CO_MAT.includes(d.s)
      ? [...f.querySelectorAll('[name="mat"]:checked')].map(x => x.value) : [];
    const nn = !!f.querySelector('[name="nn"]:checked') && TT_CO_NOI_NHA.includes(d.s);
    const coChop = TT_CO_CHOP.includes(d.s);
    const loDo = coChop && !!f.querySelector('[name="loDo"]:checked');
    const sung = coChop && !!f.querySelector('[name="sung"]:checked');
    const c = custById(App.state.custSel);
    if (!c[lop]) c[lop] = {};
    if (d.s === 'ok' && !nn && !loDo && !sung && !mat.length && !d.note
        && !(d.chanDoan||'').trim()) delete c[lop][n];
    else {
      const cu = c[lop][n] || {};
      c[lop][n] = {s:d.s, sKhac: d.s === 'khac' ? (d.sKhac||'').trim() : '',
        mat, nn, loDo, sung, note:d.note, dichVu: cu.dichVu || '',
        chanRang: d.s === 'thaolap' && !!f.querySelector('[name="chanRang"]:checked'),
        nhipCau: laSu(d.s) && ((f.querySelector('[name="vaiSu"]:checked')||{}).value === 'nhipcau'),
        chanDoan: icdCode((d.chanDoan||'').trim()), dv: cu.dv || []};
      /* Đánh dấu "sửa tay" để lần dựng lại sơ đồ sau điều trị không ghi đè */
      if (lop === 'teethST') c[lop][n].tay = 1;
    }
    /* Chẩn đoán gõ ở lớp "tình trạng ban đầu" phải chảy sang sơ đồ KẾ HOẠCH — đó mới là
       chỗ bảng dịch vụ đọc tới. Tình trạng răng thì vẫn nằm ở lớp ban đầu.
       Dịch vụ KHÔNG còn ghi ở đây nữa (chuyển sang trang "2. Dịch vụ & quá trình điều
       trị"), nên tuyệt đối không đụng tới c.teethKH[n].dichVu lẫn hạng mục điều trị —
       lưu một cái răng mà xóa mất dịch vụ với công nợ thì hỏng. */
    if (lop === 'teeth') {
      const icd = icdCode((d.chanDoan || '').trim());
      this.vanDeTuRang(c, n, icd);
      this.dongBoChanDoan(c);
      const daCo = c.teethKH && c.teethKH[n];
      if (icd || daCo) {
        c.teethKH = c.teethKH || {};
        const nen = c.teethKH[n] || Object.assign({}, (c.teeth || {})[n] || {s: d.s, mat: []});
        c.teethKH[n] = Object.assign({}, nen, {s: d.s, mat, nn, chanDoan: icd});
      }
    }
    this.luuHamKhung(f, c, lop, [n]);
    save(); App.render();
    App.toast('Đã lưu răng ' + n
      + (lop === 'teethKH' ? ' (kế hoạch) ✓' : lop === 'teethST' ? ' (sau điều trị) ✓' : ' ✓'));
  },
  toothXoa(n, lop){
    lop = lop || 'teeth';
    const c = custById(App.state.custSel);
    if (c[lop]) delete c[lop][n];
    App.state.rangMo = null;
    save(); App.render(); App.toast('Đã xóa đánh dấu răng ' + n);
  },
  /* Hàm khung là chuyện của cả hàm, không gắn vào răng nào */
  hamKhung(lop){
    lop = {teethKH: 'hamKhungKH', teethST: 'hamKhungST'}[lop] || 'hamKhung';
    const c = custById(App.state.custSel); if (!c) return;
    const k = c[lop] || {};
    App.modal('Hàm khung tháo lắp'
      + (lop === 'hamKhungKH' ? ' — theo kế hoạch' : lop === 'hamKhungST' ? ' — sau điều trị' : ''), `
    <form class="form-grid" onsubmit="Cust.hamKhungSave(event,'${lop}')">
      <div class="f full"><div class="check-row">
        <label><input type="checkbox" name="tren"${k.tren?' checked':''}> Hàm khung <b>hàm trên</b></label>
        <label><input type="checkbox" name="duoi"${k.duoi?' checked':''}> Hàm khung <b>hàm dưới</b></label>
      </div></div>
      <div class="f full"><label>Ghi chú</label><input name="note" value="${h(k.note||'')}" placeholder="Vd: khung Titan, móc răng 34-44…"></div>
      <div class="form-actions full">
        <button type="button" class="btn" onclick="App.closeModal()">Hủy</button><button class="btn primary">Lưu</button></div>
    </form>`);
  },
  hamKhungSave(ev, lop){
    lop = lop || 'hamKhung';
    ev.preventDefault();
    const f = ev.target, c = custById(App.state.custSel);
    const tren = !!f.querySelector('[name="tren"]:checked'), duoi = !!f.querySelector('[name="duoi"]:checked');
    const note = (f.querySelector('[name="note"]')||{}).value || '';
    if (!tren && !duoi && !note) delete c[lop]; else c[lop] = {tren, duoi, note};
    save(); App.closeModal(); App.render(); App.toast('Đã lưu hàm khung ✓');
  },

  /* Chép hiện trạng sang sơ đồ kế hoạch để bác sĩ sửa từ đó, khỏi vẽ lại từ đầu */
  chepSangKH(){
    const c = custById(App.state.custSel); if (!c) return;
    const daCo = Object.keys(c.teethKH || {}).length || c.hamKhungKH;
    if (daCo && !confirm('Sơ đồ kế hoạch đang có dữ liệu. Chép đè hiện trạng lên, xóa hết những gì đã vạch?')) return;
    c.teethKH = JSON.parse(JSON.stringify(c.teeth || {}));
    if (c.hamKhung) c.hamKhungKH = JSON.parse(JSON.stringify(c.hamKhung)); else delete c.hamKhungKH;
    save(); App.render(); App.toast('Đã chép hiện trạng sang sơ đồ kế hoạch — giờ sửa thành kết quả mong muốn');
  },
  xoaKH(){
    const c = custById(App.state.custSel); if (!c) return;
    if (!confirm('Xóa toàn bộ sơ đồ kế hoạch điều trị? Sơ đồ hiện trạng giữ nguyên.')) return;
    delete c.teethKH; delete c.hamKhungKH;
    save(); App.render(); App.toast('Đã xóa sơ đồ kế hoạch');
  },
  doiLopRang(k){ App.state.lopRang = k; App.state.rangChon = null; App.render(); },

  /* ---------- Tình trạng mô nha chu ----------
     Vôi răng, vết dính, viêm nướu, viêm nha chu là chuyện của CẢ MIỆNG chứ không
     của một cái răng — đánh dấu vào từng răng thì vừa mất công vừa sai bản chất.
     Nên để riêng một ô ngoài sơ đồ, ghi một lần cho cả hàm. */
  NHA_CHU: ['Vôi răng', 'Vết dính', 'Viêm nướu', 'Viêm nha chu'],
  khoaNC(lop){ return lop === 'teethST' ? 'nhaChuST' : 'nhaChu'; },
  khoiNhaChu(c, lop){
    const k = this.khoaNC(lop), nc = c[k] || {};
    const ds = nc.ds || [];
    return `<div class="f full" style="margin-top:14px"><label>Tình trạng mô nha chu
        <span class="sub-line">${lop === 'teethST' ? 'sau điều trị' : 'lúc khám'} · ghi cho cả hai hàm</span></label>
      <div class="check-row">${this.NHA_CHU.map(x => `<label>
        <input type="checkbox" ${ds.includes(x)?'checked':''} value="${h(x)}"
          onchange="Cust.luuNhaChu('${lop}')"> ${h(x)}</label>`).join('')}
        <label style="flex:1;min-width:180px"><input type="hidden">
          <input id="ncNote" value="${h(nc.note||'')}" placeholder="Ghi chú: túi nha chu 5mm, chảy máu khi thăm khám…"
            onchange="Cust.luuNhaChu('${lop}')"></label></div></div>`;
  },
  luuNhaChu(lop){
    const c = custById(App.state.custSel); if (!c) return;
    const box = document.querySelector('#mainArea .check-row');
    const o = document.getElementById('ncNote');
    const wrap = o ? o.closest('.check-row') : null;
    if (!wrap) return;
    const ds = [...wrap.querySelectorAll('input[type="checkbox"]:checked')].map(x => x.value);
    const note = (o.value || '').trim();
    const k = this.khoaNC(lop);
    if (!ds.length && !note) delete c[k];
    else c[k] = {ds, note};
    c._up = Date.now(); save();
    App.toast('Đã ghi tình trạng mô nha chu ✓');
  },
  moTaNhaChu(c, lop){
    const nc = c[this.khoaNC(lop || 'teeth')] || {};
    return [(nc.ds || []).join(', '), nc.note].filter(Boolean).join(' — ');
  },

  /* ---------- Lịch sử điều trị của MỘT răng ----------
     Gom từ hạng mục điều trị có ghi số răng đó, cộng thêm những dòng diễn biến
     có nhắc tới răng đó. Xếp theo ngày, cũ trước. */
  lichSuRang(c, n){
    if (!c) return [];
    const ra = [];
    (db.treatments || []).filter(t => t.customerId === c.id && Tooth.rangCua(t).indexOf(+n) >= 0)
      .forEach(t => {
        const ep = (db.episodes || []).find(e => e.id === t.episodeId);
        ra.push({
          ngay: t.date || '', loai: 'dv', id: t.id,
          ten: t.name, nhom: t.group || '', status: t.status || '',
          bs: (staffById(t.doctorId) || {}).name || '',
          phu: (staffById(t.assistantId) || {}).name || '',
          dot: ep ? (ep.ten || '') : '', gia: t.price || 0,
        });
      });
    /* Diễn biến ghi rõ "R36" hoặc "răng 36" thì cũng thuộc lịch sử của răng đó */
    const re = new RegExp('(?:\\bR\\s?|răng\\s+)' + n + '(?![0-9])', 'i');
    ((c.record || {}).dienBien || []).forEach(v => {
      if (!re.test((v.db || '') + ' ' + (v.xt || ''))) return;
      ra.push({
        ngay: v.date || '', loai: 'db', id: v.id,
        ten: v.db || '', xt: v.xt || '',
        bs: [v.doctorId, v.doctor2Id].map(id => (staffById(id) || {}).name).filter(Boolean).join(' + '),
        phu: (staffById(v.assistantId) || {}).name || '',
      });
    });
    return ra.sort((a, b) => (a.ngay || '') < (b.ngay || '') ? -1 : 1);
  },
  /* Bảng lịch sử để hiện trong hộp thoại răng */
  lichSuRangHTML(c, n){
    const ds = this.lichSuRang(c, n);
    if (!ds.length) return `<div class="tooth-info">Răng ${n} chưa có lịch sử điều trị nào.
      Ghi ở tab <b>Điều trị</b> (hạng mục có số răng) hoặc <b>Thêm diễn biến</b> có nhắc "R${n}".</div>`;
    return `<div class="timeline">${ds.map(x => x.loai === 'dv'
      ? `<div class="tl-item"><span class="tl-date num">${fmtD(x.ngay)}</span>
          <b>${h(x.ten)}</b><p>${h(x.nhom)} · <span class="pill ${
            x.status === 'Hoàn tất' ? 'ok' : x.status === 'Đang điều trị' ? 'info' : 'mutedp'}">${h(x.status)}</span>
          ${x.bs ? ' · BS ' + h(x.bs) : ''}${x.phu ? ' · phụ: ' + h(x.phu) : ''}
          ${x.dot ? ' · <span class="pill mutedp">' + h(x.dot) + '</span>' : ''}</p></div>`
      : `<div class="tl-item"><span class="tl-date num">${fmtD(x.ngay)}</span>
          <b>${h(x.ten)}</b><p>${h(x.xt || '')}${x.bs ? ' <span class="sub-line">· BS ' + h(x.bs) + '</span>' : ''}
          ${x.phu ? ' <span class="sub-line">· phụ: ' + h(x.phu) + '</span>' : ''}</p></div>`).join('')}</div>`;
  },

  /* ---------- Dựng sơ đồ SAU ĐIỀU TRỊ từ các hạng mục đã hoàn tất ----------
     Lấy sơ đồ trước điều trị làm nền, rồi áp kết quả của từng dịch vụ đã xong
     theo thứ tự thời gian. Cái gì phần mềm đoán sai thì bấm vào răng sửa lại. */
  dungST(imLang){
    const c = custById(App.state.custSel); if (!c) return 0;
    const xong = (db.treatments || [])
      .filter(t => t.customerId === c.id && t.status === 'Hoàn tất' && Tooth.rangCua(t).length)
      .sort((a, b) => (a.date || '') < (b.date || '') ? -1 : 1);
    if (!xong.length) { if (!imLang) App.toast('Chưa có hạng mục nào ở trạng thái "Hoàn tất"'); return 0; }
    const cu = c.teethST || {};
    const moi = JSON.parse(JSON.stringify(c.teeth || {}));
    let dem = 0;
    xong.forEach(t => {
      const kq = Tooth.ketQua(t.name); if (!kq) return;
      Tooth.rangCua(t).forEach(n => {
        const r = moi[n] || (moi[n] = {s: 'ok', mat: [], note: ''});
        /* Răng đã nhổ mà nay nằm trong một cầu răng sứ thì đó là NHỊP CẦU —
           có thân răng sứ nhưng không có chân răng. Ghi 'răng sứ' vào chỗ này
           là sai, vì nhìn sơ đồ sẽ tưởng răng thật còn nguyên. */
        if (kq.s === 'crownTS' || kq.s === 'crownKL') {
          r.nhipCau = (r.s === 'missing' || r.s === 'pontic' || !!r.nhipCau);
          r.s = kq.s;
        } else if (kq.s) { r.s = kq.s; if (kq.s !== 'missing') r.nhipCau = false; }
        /* Nội nha xử lý đúng cái ổ nhiễm trùng, nên lỗ dò và sưng coi như đã lành.
           Còn tồn tại thật thì bác sĩ tick lại tay. */
        if (kq.nn) { r.nn = true; r.loDo = false; r.sung = false; }
        /* Trám thì mặt sâu thành mặt đã trám; bọc sứ / nhổ / implant thì bỏ hết mặt */
        if (kq.xoaMat) r.mat = [];
        if (kq.s === 'missing' || kq.s === 'implant') { r.nn = false; r.loDo = false; r.sung = false; }
        r.dv = (r.dv || []).concat([t.name]).filter((x, i, a) => a.indexOf(x) === i);
        dem++;
      });
    });
    /* Răng nào bác sĩ đã tự sửa tay thì giữ nguyên, không đè lên */
    Object.keys(cu).forEach(n => { if (cu[n] && cu[n].tay) moi[n] = cu[n]; });
    c.teethST = moi; c._up = Date.now();
    save();
    if (!imLang) { App.render(); App.toast('Đã dựng sơ đồ sau điều trị từ ' + xong.length + ' hạng mục đã hoàn tất ✓'); }
    return dem;
  },
  xoaST(){
    if (!confirm('Xóa sơ đồ sau điều trị? Sơ đồ trước điều trị và kế hoạch không bị ảnh hưởng.')) return;
    const c = custById(App.state.custSel); if (!c) return;
    delete c.teethST; delete c.hamKhungST;
    c._up = Date.now(); save(); App.render(); App.toast('Đã xóa sơ đồ sau điều trị');
  },

  /* ---------- Chọn nhiều răng cùng lúc để lập chung một kế hoạch ---------- */
  batChonNhieu(){ App.state.rangChon = App.state.rangChon ? null : []; App.render(); },
  chonRang(n){
    const ds = App.state.rangChon || [];
    const i = ds.indexOf(n);
    if (i < 0) ds.push(n); else ds.splice(i, 1);
    App.state.rangChon = ds;
    App.state.rangCuoi = n;
    App.render();
  },
  /* Cả dải răng giữa hai lần bấm, tính theo thứ tự in trên sơ đồ chứ không theo số —
       số răng nhảy quãng giữa hai phần hàm (18…11 rồi 21…28). */
  chonDai(tu, den){
    /* Phải cùng một hàng in trên sơ đồ: khác hàm, hay một bên răng sữa một bên răng
       vĩnh viễn, thì không có "cả dải" nào cả. */
    const h1 = Tooth.hangCua(tu), h2 = Tooth.hangCua(den);
    const hang = (h1 && h1 === h2) ? h1 : null;
    if (!hang) { this.chonRang(den); return; }
    let a = hang.indexOf(tu), b = hang.indexOf(den);
    if (a < 0 || b < 0) { this.chonRang(den); return; }
    if (a > b) { const t = a; a = b; b = t; }
    const ds = App.state.rangChon || [];
    hang.slice(a, b + 1).forEach(x => { if (!ds.includes(x)) ds.push(x); });
    App.state.rangChon = ds;
    App.state.rangCuoi = den;
    App.render();
  },
  /* Lập một hạng mục điều trị chung cho tất cả răng đang chọn */
  /* Bước 1 — ghi một tình trạng cho cả nhóm răng. Mất nhiều răng liền nhau,
     cao răng cả hàm, sâu nhiều răng cùng một mặt… đánh từng cái thì lâu mà dễ sót. */
  khamNhieu(){
    const c = custById(App.state.custSel);
    const ds = (App.state.rangChon || []).slice().sort((a,b)=>a-b);
    if (!ds.length) { App.toast('Chưa chọn răng nào'); return; }
    /* Nếu cả nhóm đang cùng một tình trạng thì mở sẵn tình trạng đó cho dễ sửa */
    const dangCo = [...new Set(ds.map(n => ((c.teeth||{})[n]||{}).s || 'ok'))];
    const s0 = dangCo.length === 1 ? dangCo[0]
             : (dangCo.every(laSu) ? 'crownTS' : 'ok');
    App.modal('Ghi tình trạng cho ' + ds.length + ' răng', `
    <form class="form-grid" onsubmit="Cust.khamNhieuLuu(event)">
      <div class="note-block full">Sẽ ghi <b>cùng một tình trạng</b> cho các răng:
        <b>${ds.map(n=>'R'+n).join(', ')}</b>.
        ${dangCo.length > 1 ? '<br>Các răng này đang có tình trạng khác nhau — lưu xong sẽ thành giống nhau hết.' : ''}</div>
      <div class="f full"><label>Tình trạng</label>
        ${oTinhTrang(s0, ' onchange="Cust.toothMatHien(this.value)"')}</div>
      ${oMucSau(s0)}
      ${oMucLungLay(s0)}
      ${oLoaiSu(s0, null)}
      <div class="f full" id="oMat" style="display:${TT_CO_MAT.includes(s0)?'':'none'}">
        <label>Mặt răng (áp cho mọi răng đã chọn)</label>
        <div class="check-row">${TOOTH_SURF.map(([k,l])=>
          `<label><input type="checkbox" name="mat" value="${k}"> ${h(l)}</label>`).join('')}</div>
        <div class="combo-hint">Bỏ trống thì chỉ ghi tình trạng, không tô mặt nào.</div></div>
      <div class="f full" id="oNoiNha" style="display:${TT_CO_NOI_NHA.includes(s0)?'':'none'}"><div class="check-row">
        <label><input type="checkbox" name="nn"> Đã nội nha</label></div></div>
      <div class="f full" id="oChop" style="display:${TT_CO_CHOP.includes(s0)?'':'none'}"><label>Dấu hiệu quanh chóp</label><div class="check-row">
        <label><input type="checkbox" name="loDo"> Lỗ dò</label>
        <label><input type="checkbox" name="sung"> Sưng đáy hành lang</label></div></div>
      <div class="f full" id="oChanRang" style="display:${s0 === 'thaolap' ? '' : 'none'}">
        <label>Nền hàm</label><div class="check-row">
        <label><input type="checkbox" name="chanRang"> Còn chân răng dưới hàm tháo lắp</label></div></div>
      ${Cust.oHamKhung(c, 'teeth', ds, s0)}
      <div class="f full"><label>Ghi chú</label>
        <input name="note" placeholder="Vd: cao răng nhiều, nướu sưng đỏ…"></div>
      <div class="f full"><div class="check-row">
        <label><input type="checkbox" name="giuGhiChu" checked> Giữ ghi chú cũ của những răng đã có</label></div></div>
      <div class="f full"><label>Chẩn đoán</label>
        ${Combo.html('cbNhieuDX2','chanDoan', '', icdOptions(), 'Gõ tên bệnh hoặc mã ICD',
          null, 'Ghi chung cho các răng vừa chọn. Bỏ trống cũng được.')}</div>
      <div class="note-block full">Dịch vụ cho những răng này ghi ở trang
        <b>2. Dịch vụ &amp; điều trị</b> — ở đó chọn nhiều răng một lần cũng được.</div>
      <div class="form-actions full">
        <button type="button" class="btn" onclick="App.closeModal()">Hủy</button>
        <button class="btn primary">Ghi cho ${ds.length} răng</button></div>
    </form>`);
  },
  khamNhieuLuu(ev){
    ev.preventDefault();
    const f = ev.target;
    const c = custById(App.state.custSel);
    const ds = (App.state.rangChon || []).slice().sort((a,b)=>a-b);
    const d = Object.fromEntries(new FormData(f).entries());
    if (d.s === 'sau') d.s = ((f.querySelector('[name="mucSau"]:checked') || {}).value) || 'sauNong';
    if (d.s === 'lunglay') d.s = ((f.querySelector('[name="mucLL"]:checked') || {}).value) || 'll1';
    if (d.s === 'crown') d.s = ((f.querySelector('[name="loaiSu"]:checked') || {}).value) || 'crownTS';
    const mat = TT_CO_MAT.includes(d.s)
      ? [...f.querySelectorAll('[name="mat"]:checked')].map(x => x.value) : [];
    const nn = !!f.querySelector('[name="nn"]:checked') && TT_CO_NOI_NHA.includes(d.s);
    const coChop = TT_CO_CHOP.includes(d.s);
    const loDo = coChop && !!f.querySelector('[name="loDo"]:checked');
    const sung = coChop && !!f.querySelector('[name="sung"]:checked');
    const giu = !!f.querySelector('[name="giuGhiChu"]:checked');
    if (!c.teeth) c.teeth = {};
    ds.forEach(n => {
      const cu = c.teeth[n] || {};
      const note = (d.note || '').trim() || (giu ? (cu.note || '') : '');
      if (d.s === 'ok' && !nn && !loDo && !sung && !mat.length && !note) delete c.teeth[n];
      else c.teeth[n] = {s: d.s, sKhac: d.s === 'khac' ? (d.sKhac||'').trim() : '',
        mat, nn, loDo, sung, note,
        chanRang: d.s === 'thaolap' && !!f.querySelector('[name="chanRang"]:checked'),
        nhipCau: laSu(d.s) && ((f.querySelector('[name="vaiSu"]:checked')||{}).value === 'nhipcau')};
    });
    /* Chẩn đoán chảy sang sơ đồ KẾ HOẠCH, y như khi ghi từng răng một. Dịch vụ không
       ghi ở đây nữa nên giữ nguyên dịch vụ cũ của răng. */
    const icd = icdCode((d.chanDoan || '').trim());
    ds.forEach(n => this.vanDeTuRang(c, n, icd));
    this.dongBoChanDoan(c);
    if (icd) {
      c.teethKH = c.teethKH || {};
      ds.forEach(n => {
        const nen = c.teethKH[n] || Object.assign({}, c.teeth[n] || {s: d.s, mat: []});
        c.teethKH[n] = Object.assign({}, nen, {s: d.s, mat, nn, chanDoan: icd});
      });
    }
    this.luuHamKhung(f, c, 'teeth', ds);
    c._up = Date.now();
    App.state.rangChon = null;
    save(); App.closeModal(); App.render();
    App.toast('Đã ghi cho ' + ds.length + ' răng ✓');
  },

  keHoachNhieu(){
    const c = custById(App.state.custSel);
    const ds = (App.state.rangChon || []).slice().sort((a,b)=>a-b);
    if (!ds.length) { App.toast('Chưa chọn răng nào'); return; }
    App.modal('Kế hoạch cho ' + ds.length + ' răng', `
    <form class="form-grid" onsubmit="Cust.keHoachNhieuLuu(event)">
      <div class="note-block full">Sẽ lập <b>một hạng mục điều trị</b> chung cho các răng:
        <b>${ds.map(n=>'R'+n).join(', ')}</b> — số lượng <b>${ds.length}</b>.</div>
      <div class="f full"><label>Chẩn đoán</label>
        ${Combo.html('cbNhieuDX','chanDoan', '', icdOptions(), 'Gõ tên bệnh hoặc mã ICD',
          null, 'Ghi chung cho các răng vừa chọn.')}</div>
      <div class="f full"><label>Kế hoạch điều trị (dịch vụ)</label>
        ${Combo.html('cbNhieuDV','dichVu', '', Svc.goiY(1), 'Gõ tên dịch vụ, vd: boc su, tram',
          () => Treat.labTheoDV(), 'Gợi ý lấy từ bảng giá phòng khám.')}</div>
      ${Treat.oLab({}, ds.length)}
      <div class="f"><label>Giảm giá (%)</label><input type="number" name="giamPct" min="0" max="100" step="0.5" placeholder="0"></div>
      <div class="f"><label>Giảm thêm (₫)</label>${Tien.o('giamTien','')}</div>
      <div class="f full"><div class="check-row">
        <label><input type="checkbox" name="veSoDo" checked> Ghi luôn kế hoạch này lên sơ đồ răng</label></div></div>
      <div class="form-actions full">
        <button type="button" class="btn" onclick="App.closeModal()">Hủy</button>
        <button class="btn primary">Lập hạng mục</button></div>
    </form>`);
  },
  keHoachNhieuLuu(ev){
    ev.preventDefault();
    const c = custById(App.state.custSel);
    const ds = (App.state.rangChon || []).slice().sort((a,b)=>a-b);
    const d = Object.fromEntries(new FormData(ev.target).entries());
    const ten = (d.dichVu || '').trim();
    if (!ten) { App.toast('Chưa chọn dịch vụ'); return; }
    const dv = (db.services||[]).find(x => Combo.norm(x.name||'') === Combo.norm(ten));
    const ep = Dot.dangChon(c);
    const donGia = dv ? (dv.price || 0) : 0;
    const pct = Math.min(100, Math.max(0, +d.giamPct || 0)), giam = num(d.giamTien);
    const lab = (dv && Treat.labTuForm(d)) || null;
    db.treatments.push({id: uid(), customerId: c.id, episodeId: ep ? ep.id : '',
      name: dv ? dv.name : ten, group: dv ? dv.group : 'Khác', serviceId: dv ? dv.id : '',
      ...(lab && Treat.laPhucHinh(dv.group) ? lab : {}),
      donGia, sl: ds.length, giamPct: pct, giamTien: giam,
      price: Treat.thanhTien(donGia, ds.length, pct, giam),
      tooth: ds.join(', '), status: 'Báo giá',
      doctorId: (ep && ep.doctorId) || '', assistantId: '', date: todayISO(), cd: []});
    if (d.veSoDo) {
      if (!c.teethKH) c.teethKH = {};
      ds.forEach(n => {
        const ht = (c.teeth||{})[n];
        c.teethKH[n] = Object.assign({s:'ok', mat:[], note:''}, ht || {},
          {dichVu: dv ? dv.name : ten, chanDoan: icdCode((d.chanDoan||'').trim())});
      });
      c._up = Date.now();
    }
    App.state.rangChon = null;
    save(); App.closeModal(); App.render();
    App.toast('Đã lập kế hoạch cho ' + ds.length + ' răng ✓');
  },

  recordForm(){
    const c = custById(App.state.custSel); const r = c.record || {};
    const ta = (label,name,val,ph) => `<div class="f full"><label>${label}</label><textarea name="${name}" placeholder="${ph||''}">${h(val||'')}</textarea></div>`;
    const icdSel = (label,name,val,ph) => `<div class="f full"><label>${label}</label>
      ${Combo.html('cb_'+name, name, val ? icdName(val) : '', icdOptions(),
        ph || 'Gõ tên bệnh hoặc mã ICD, vd: viem tuy, K04', null,
        'Gõ không dấu cũng ra. Chưa có mã thì cứ ghi tên bệnh.')}</div>`;
    App.modal('Bệnh án ngoại trú RHM (16/BV-01) — ' + c.name, `
    <form class="form-grid" onsubmit="Cust.recordSave(event)">
      ${ta('I. Lý do vào viện, vấn đề sức khỏe','lyDo',r.lyDo)}
      ${ta('II.1. Quá trình bệnh lý và diễn biến lâm sàng','benhLy',r.benhLy,'Đặc điểm khởi phát, triệu chứng, diễn biến...')}
      ${ta('II.2. Tiền sử bản thân','tienSuBanThan',r.tienSuBanThan,'Dị ứng, bệnh nội khoa...')}
      ${ta('Tiền sử gia đình','tienSuGiaDinh',r.tienSuGiaDinh)}
      ${ta('III.1. Khám toàn thân','toanThan',r.toanThan)}
      ${ta('III.2. Khám ngoài miệng','ngoaiMieng',r.ngoaiMieng)}
      ${ta('Khám trong miệng','trongMieng',r.trongMieng)}
      ${ta('III.3. Xét nghiệm, cận lâm sàng','canLamSang',r.canLamSang)}
      ${ta('III.4. Tóm tắt bệnh án','tomTat',r.tomTat)}
      ${icdSel('IV. Chẩn đoán — bệnh chính (kèm mã ICD)','chanDoan',r.chanDoan)}
      ${icdSel('Bệnh kèm theo (nếu có)','chanDoanKem',r.chanDoanKem,'Gõ tên bệnh hoặc mã ICD, vd: cao rang, K03.6')}
      ${icdSel('Biến chứng (nếu có)','bienChung',r.bienChung,'Gõ tên biến chứng hoặc mã ICD, vd: ap xe, K04.7')}
      ${ta('V. Kế hoạch điều trị','keHoach',r.keHoach)}
      <div class="f"><label>Điều trị từ ngày</label><input type="date" name="tuNgay" value="${h(r.tuNgay||'')}"></div>
      <div class="f"><label>Đến ngày</label><input type="date" name="denNgay" value="${h(r.denNgay||'')}"></div>
      <div class="f full"><label>Tình trạng ra viện</label><select name="ketQua"><option value="">— chưa tổng kết —</option>${['Khỏi','Đỡ','Không thay đổi','Nặng hơn','Chưa xác định'].map(o=>`<option${r.ketQua===o?' selected':''}>${o}</option>`).join('')}</select></div>
      <div class="form-actions full"><button type="button" class="btn" onclick="App.closeModal()">Hủy</button><button class="btn primary">Lưu bệnh án</button></div>
    </form>`);
  },
  /* ---------- Các vấn đề (chẩn đoán) của khách ----------
     Một khách có thể có nhiều vấn đề cùng lúc, mỗi cái gắn một răng. Vấn đề đầu
     danh sách là bệnh chính, còn lại vào "bệnh kèm theo" trên bản in BA-18. */
  vanDe(c){ return ((c || {}).record || {}).vanDe || []; },
  vanDeForm(vid){
    const c = custById(App.state.custSel); if (!c) return;
    const v = vid ? this.vanDe(c).find(x => x.id === vid) : {ngay: todayISO(), tinhTrang: 'Chưa điều trị'};
    App.modal((vid ? 'Sửa' : 'Thêm') + ' vấn đề — ' + c.name, `
    <form class="form-grid" onsubmit="Cust.vanDeSave(event,'${vid||''}')">
      <div class="f full"><label>Chẩn đoán (tên bệnh kèm mã ICD)</label>
        ${Combo.html('cbVanDe','icd', v.icd ? icdName(v.icd) : '', icdOptions(),
          'Gõ tên bệnh hoặc mã ICD, vd: viem tuy, K04')}</div>
      <div class="f full"><label>Răng / vị trí</label>
        ${Tooth.chonSoHTML('rang', {giaTri: v.rang || '', khach: c.id})}</div>
      <div class="f"><label>Ngày phát hiện</label><input type="date" name="ngay" value="${h(v.ngay||todayISO())}"></div>
      <div class="f"><label>Tình trạng</label><select name="tinhTrang">
        ${['Chưa điều trị','Đang điều trị','Đã xử lý','Theo dõi'].map(x=>`<option${v.tinhTrang===x?' selected':''}>${x}</option>`).join('')}</select></div>
      <div class="f full"><label>Ghi chú</label><input name="note" value="${h(v.note||'')}"></div>
      <div class="note-block full">Vấn đề <b>đứng đầu danh sách</b> được in vào dòng "Bệnh chính" của bệnh án,
        các vấn đề còn lại vào dòng "Bệnh kèm theo". Kéo thứ tự bằng nút ↑ ↓.</div>
      <div class="form-actions full">
        ${vid?`<button type="button" class="btn danger" onclick="Cust.vanDeXoa('${vid}')">Xóa vấn đề</button><span class="spacer"></span>`:''}
        <button type="button" class="btn" onclick="App.closeModal()">Hủy</button><button class="btn primary">Lưu</button></div>
    </form>`);
  },
  vanDeSave(ev, vid){
    ev.preventDefault();
    const c = custById(App.state.custSel);
    const d = Object.fromEntries(new FormData(ev.target).entries());
    d.icd = icdCode(d.icd);
    if (!d.icd) { App.toast('Chưa chọn chẩn đoán'); return; }
    if (!c.record) c.record = {};
    if (!c.record.vanDe) c.record.vanDe = [];
    const cu = vid && c.record.vanDe.find(x => x.id === vid);
    if (cu) Object.assign(cu, d); else c.record.vanDe.push(Object.assign({id: uid()}, d));
    this.dongBoChanDoan(c);
    save(); App.render(); this.vanDeBang(); App.toast('Đã lưu vấn đề ✓');
  },
  vanDeXoa(vid){
    const c = custById(App.state.custSel);
    if (!confirm('Xóa vấn đề này khỏi bệnh án?')) return;
    c.record.vanDe = this.vanDe(c).filter(x => x.id !== vid);
    this.dongBoChanDoan(c);
    save(); App.render(); this.vanDeBang(); App.toast('Đã xóa');
  },
  vanDeDoiCho(vid, huong){
    const c = custById(App.state.custSel), ds = this.vanDe(c);
    const i = ds.findIndex(x => x.id === vid), j = i + huong;
    if (i < 0 || j < 0 || j >= ds.length) return;
    const t = ds[i]; ds[i] = ds[j]; ds[j] = t;
    this.dongBoChanDoan(c);
    save(); App.render(); this.vanDeBang();
  },
  /* Vấn đề đầu = bệnh chính, còn lại = bệnh kèm theo — để bản in giữ đúng mẫu BA-18 */
  /* Chẩn đoán gõ trong khung ghi răng chảy xuống bảng Chẩn đoán.
     Những dòng do khung răng sinh ra được đánh dấu tuRang để lần sau còn sửa hoặc
     dọn đúng dòng đó — dòng quản lý tự thêm tay thì không đụng tới.
     Một răng chỉ giữ một dòng tự sinh; đổi chẩn đoán thì sửa tại chỗ, xóa chẩn đoán
     thì gỡ dòng đó đi. */
  vanDeTuRang(c, n, icd){
    if (!c.record) c.record = {};
    if (!c.record.vanDe) c.record.vanDe = [];
    const ds = c.record.vanDe;
    const i = ds.findIndex(x => x.tuRang && String(x.rang) === String(n));
    if (!icd) { if (i >= 0) ds.splice(i, 1); return; }
    if (i >= 0) { ds[i].icd = icd; ds[i].ngay = ds[i].ngay || todayISO(); }
    else ds.push({id: uid(), icd, rang: String(n), note: '', ngay: todayISO(),
                  tinhTrang: 'Đang điều trị', tuRang: 1});
  },
  dongBoChanDoan(c){
    const ds = this.vanDe(c);
    if (!c.record) c.record = {};
    /* Xóa hết vấn đề thì phải xóa luôn dòng Bệnh chính, không thì bệnh án in ra
       vẫn còn chẩn đoán của lần trước. */
    if (!ds.length) { c.record.chanDoan = ''; c.record.chanDoanKem = ''; c._up = Date.now(); return; }
    c.record.chanDoan = ds[0].icd;
    c.record.chanDoanKem = ds.slice(1).map(x => icdName(x.icd) + (x.rang ? ' (R' + x.rang + ')' : '')).join('; ');
    c._up = Date.now();
  },
  /* Danh sách chẩn đoán mở riêng, để khung Bệnh án điện tử chỉ còn 5 dòng giấy tờ */
  vanDeBang(){
    const c = custById(App.state.custSel); if (!c) return;
    App.modal('IV. Chẩn đoán — các vấn đề của ' + c.name, `
      <div class="note-block mb">Một khách có thể có nhiều vấn đề cùng lúc, tất cả nằm trên
        <b>một bệnh án</b>. Vấn đề đứng đầu in vào dòng <b>Bệnh chính</b>, còn lại vào
        <b>Bệnh kèm theo</b> — đổi thứ tự bằng nút ↑ ↓.</div>
      ${this.vanDeHTML(c)}
      <div class="form-actions" style="margin-top:10px">
        <button class="btn primary" onclick="Cust.vanDeForm()">${IC.plus} Thêm vấn đề</button>
        <span class="spacer"></span>
        <button class="btn" onclick="App.closeModal()">Đóng</button></div>`);
  },
  vanDeHTML(c){
    const ds = this.vanDe(c);
    const rows = ds.map((v, i) => `<tr>
      <td>${i === 0 ? '<span class="pill danger">Bệnh chính</span>' : '<span class="pill mutedp">Kèm theo</span>'}</td>
      <td><b>${h(icdName(v.icd))}</b>${v.tuRang?' <span class="pill mutedp">từ sơ đồ răng</span>':''}${
        v.note?`<br><span class="sub-line">${h(v.note)}</span>`:''}</td>
      <td class="num">${h(v.rang||'—')}</td>
      <td class="num">${v.ngay?fmtD(v.ngay):'—'}</td>
      <td>${h(v.tinhTrang||'')}</td>
      <td style="white-space:nowrap">
        <button class="btn small" ${i===0?'disabled':''} onclick="Cust.vanDeDoiCho('${v.id}',-1)">↑</button>
        <button class="btn small" ${i===ds.length-1?'disabled':''} onclick="Cust.vanDeDoiCho('${v.id}',1)">↓</button>
        <button class="btn small" onclick="Cust.vanDeForm('${v.id}')">Sửa</button></td></tr>`).join('')
      || '<tr><td colspan="6" class="sub-line">Chưa ghi vấn đề nào. Một khách có thể có nhiều vấn đề cùng lúc — thêm từng cái, mỗi cái gắn một răng.</td></tr>';
    return `<div class="tbl-wrap"><table style="min-width:560px">
      <thead><tr><th></th><th>Chẩn đoán (ICD)</th><th>Răng</th><th>Phát hiện</th><th>Tình trạng</th><th></th></tr></thead>
      <tbody>${rows}</tbody></table></div>`;
  },

  recordSave(ev){
    ev.preventDefault();
    const c = custById(App.state.custSel);
    const d = Object.fromEntries(new FormData(ev.target).entries());
    ['chanDoan','chanDoanKem','bienChung'].forEach(k => d[k] = icdCode(d[k]));
    c.record = Object.assign({dienBien:(c.record&&c.record.dienBien)||[]}, c.record, d);
    save(); App.closeModal(); App.render(); App.toast('Đã lưu bệnh án ✓');
  },

  /* Khách đang xem: tab Khách hàng dùng custSel, tab Điều trị dùng treatCust */
  aiDangXem(cid){ return custById(cid || (App.cur === 'treatment' ? App.state.treatCust : App.state.custSel)); },
  dienBienCua(c){ return ((c || {}).record || {}).dienBien || []; },

  visitForm(vid, cid){
    const c = this.aiDangXem(cid); if (!c) { App.toast('Chưa chọn khách hàng'); return; }
    const v = vid ? this.dienBienCua(c).find(x => x.id === vid) : null;
    App.modal((v ? 'Sửa' : 'Thêm') + ' diễn biến điều trị — ' + c.name, `
    <form class="form-grid" onsubmit="Cust.visitSave(event,'${vid||''}','${c.id}')">
      <div class="f full"><label>Ghi diễn biến cho dịch vụ nào <span style="color:var(--danger)">*</span> <span class="sub-line">— bắt buộc chọn</span></label>
        <div id="oDichVu">${Cust.khoiDichVu(c.id, Cust.dsDichVuCua(v))}</div>
        <div class="combo-hint">${db.treatments.some(t => t.customerId === c.id && t.status !== 'Hoàn tất')
          ? 'Nhiều răng cùng một dịch vụ được gộp thành <b>một nhóm</b> — tick tên nhóm là chọn cả nhóm. Tick <b>nhiều dịch vụ</b> nếu một buổi làm mấy việc trên cùng một kỹ thuật — chỉ cần ghi diễn biến một lần. Tick cái đầu xong thì các kỹ thuật khác mờ đi, vì <b>khác quy trình thì công đoạn khác nhau</b>, ghi chung không có nghĩa.'
          : 'Khách này chưa có dịch vụ nào đang làm dở — thêm hạng mục ở tab <b>Điều trị</b> trước.'}</div></div>
      <div class="f"><label>Ngày</label><input type="date" name="date" value="${h((v&&v.date)||todayISO())}" required>
        <div class="combo-hint">Mặc định hôm nay — ghi bù cho buổi trước thì đổi sang ngày khác.</div></div>
      <div class="f"><label>Bác sĩ thực hiện</label><select name="doctorId">
        <option value="">— chưa ghi —</option>
        ${db.staff.filter(s=>s.active!==false&&!laDemo(s)||(v&&v.doctorId===s.id)).map(s=>`<option value="${s.id}"${v&&v.doctorId===s.id?' selected':''}>${h(s.name)}${s.role?' · '+h(s.role):''}</option>`).join('')}</select></div>
      <div class="f"><label>Bác sĩ thứ 2</label><select name="doctor2Id">
        <option value="">— không có —</option>
        ${db.staff.filter(s=>s.active!==false&&!laDemo(s)||(v&&v.doctor2Id===s.id)).map(s=>`<option value="${s.id}"${v&&v.doctor2Id===s.id?' selected':''}>${h(s.name)}${s.role?' · '+h(s.role):''}</option>`).join('')}</select>
        <div class="combo-hint">Có chọn thì hoa hồng các công đoạn buổi này <b>chia đôi</b>.</div></div>
      <div class="f"><label>Người phụ</label><select name="assistantId">
        <option value="">— không có —</option>
        ${db.staff.filter(s=>s.active!==false&&!laDemo(s)||(v&&v.assistantId===s.id)).map(s=>`<option value="${s.id}"${v&&v.assistantId===s.id?' selected':''}>${h(s.name)}${s.role?' · '+h(s.role):''}</option>`).join('')}</select></div>
      <div class="f"><label>Hình ảnh</label><select name="hinhAnh">
        <option value="">— chưa ghi —</option>
        ${['Có','Không','Nợ'].map(x => `<option${v&&v.hinhAnh===x?' selected':''}>${x}</option>`).join('')}</select>
        <div class="combo-hint">Buổi này đã chụp hình chưa. <b>Nợ</b> là còn phải chụp bù.</div></div>
      ${(() => {
        /* Đợt điều trị đi theo dịch vụ chứ không chọn riêng — một dịch vụ chỉ nằm trong
           đúng một đợt, cho chọn tay chỉ tạo cơ hội gắn lệch. */
        const t0 = db.treatments.find(x => x.id === Cust.dsDichVuCua(v)[0]) || null;
        const e0 = t0 && t0.episodeId ? (db.episodes || []).find(e => e.id === t0.episodeId) : null;
        return `<div class="f full"><label>Thuộc đợt điều trị</label>
          <div id="oDot" class="tooth-info" style="margin-top:0">${Cust.moTaDot(e0)}</div>
          <input type="hidden" name="episodeId" value="${h(e0 ? e0.id : '')}"></div>`;
      })()}
      <div class="f full"><label>Công đoạn đã làm trong buổi này</label>
        <div id="oCongDoan">${Cust.khoiCongDoanNhieu(Cust.dsDichVuCua(v), v, v && v.doctorId, v && v.congDoan, v && v.doctor2Id)}</div>
        <div class="combo-hint">Tick công đoạn nào thì công đoạn đó được ghi là <b>đã làm</b> trong hạng mục điều trị,
          người làm lấy theo <b>bác sĩ</b> chọn ở trên (hai bác sĩ thì chia đôi) — đây là căn cứ tính hoa hồng.</div></div>
      <div class="f full"><label>Diễn biến bệnh</label><textarea name="db" rows="3" required>${h((v&&v.db)||'')}</textarea></div>
      ${/* "Chỉ định — xử trí" và "Dặn dò sau điều trị" đã bỏ khỏi đây, để bên Bệnh án
            điện tử. Hai ô đó không có trong form nữa nên visitSave() cũng không ghi
            đè — buổi nào đã ghi từ trước thì giữ nguyên và vẫn in ra phiếu theo dõi. */''}
      <div class="form-actions full">
        ${/* Trạng thái của (các) dịch vụ vừa chọn. Tự nhảy sang "Hoàn tất" khi buổi này
             làm nốt công đoạn cuối; người dùng tự đổi tay thì thôi không tự nhảy nữa. */''}
        <label class="tt-dieutri">Trạng thái điều trị
          <select name="trangThaiDV" id="oTrangThaiDV" onchange="this.dataset.tay='1'">
            ${['Đang điều trị','Hoàn tất'].map(x => `<option>${x}</option>`).join('')}
          </select></label>
        ${vid?`<button type="button" class="btn danger" onclick="Cust.visitDel('${vid}','${c.id}')">Xóa</button>`:''}
        <span class="spacer"></span>
        <button type="button" class="btn" onclick="App.closeModal()">Hủy</button>
        <button class="btn primary">${v?'Lưu':'Thêm'}</button></div>
    </form>`);
    /* Chạy một lần ngay khi mở: sửa buổi cũ thì đã có dịch vụ tick sẵn, mà việc mờ các
       kỹ thuật khác chỉ xảy ra lúc có sự kiện đổi ô tick — không gọi ở đây thì mở ra
       vẫn tick được dịch vụ khác quy trình. */
    const f = document.querySelector('#modalBody form');
    if (f) {
      if (v) { f.dataset.dangSua = '1'; f.dataset.congDoanCu = this.maBuoc(v.congDoan || []).join(','); }
      /* Bảng công đoạn được vẽ lại mỗi lần đổi dịch vụ nên phải bắt sự kiện ở form */
      f.addEventListener('change', e => { if (e.target && e.target.name === 'congDoan') this.tinhTrangThaiDV();
        /* Ô nào ẩn, ô nào còn tuỳ bác sĩ đang chọn — đổi bác sĩ là phải vẽ lại */
        if (e.target && (e.target.name === 'doctorId' || e.target.name === 'doctor2Id')) this.veCongDoan(); });
    }
    this.doiDichVuDienBien();
  },
  /* Danh sách dịch vụ để chọn trong form diễn biến.
     Diễn biến luôn thuộc về MỘT dịch vụ đang làm dở. Việc đã hoàn tất thì không còn gì
     để ghi nữa, nên không đưa vào — trừ khi đang sửa lại một dòng cũ đã gắn vào nó,
     lúc đó phải giữ để khỏi mất liên kết.
     Xếp hai tầng: theo KỸ THUẬT (chỉ cùng quy trình mới ghi chung một diễn biến được,
     vì chung diễn biến là chung bộ công đoạn), rồi trong mỗi kỹ thuật gộp các răng
     CÙNG MỘT DỊCH VỤ thành một nhóm — bọc sứ 6 răng thì tick một lần là đủ 6. */
  khoiDichVu(cid, daChon){
    daChon = daChon || [];
    const dangLam = db.treatments.filter(t => t.customerId === cid && t.status !== 'Hoàn tất');
    const cu = daChon.map(id => db.treatments.find(t => t.id === id)).filter(Boolean);
    const ds = dangLam.concat(cu.filter(t => !dangLam.some(x => x.id === t.id)));
    if (!ds.length) return '<span class="sub-line">Khách này chưa có dịch vụ nào đang làm dở.</span>';
    const nhom = {};
    ds.forEach(t => {
      const q = QT.cua(t);
      const k = q ? q.id : '';
      const g = nhom[k] = nhom[k] || {ten: q ? q.ten : '(chưa gắn quy trình)', loai: {}};
      const ten = (t.name || 'Dịch vụ').trim();
      (g.loai[ten] = g.loai[ten] || []).push(t);
    });
    const oTick = (t, k) => `<label><input type="checkbox" name="treatmentIds" value="${t.id}"
        data-qt="${h(k)}" ${daChon.includes(t.id) ? 'checked' : ''} onchange="Cust.doiDichVuDienBien()">
        ${h(t.name)}${t.tooth ? ' — R' + h(t.tooth) : ''} <span class="sub-line">· ${h(t.status)}</span></label>
        ${QT.laThaoLap(t) ? QT.chonKieuHam(t, `Cust.doiKieuHamDienBien('${t.id}', this.value)`) : ''}`;
    return Object.entries(nhom).map(([k, g]) => `
      <div style="margin-bottom:6px">
        <div class="sub-line" style="font-weight:600">${h(g.ten)}</div>
        <div class="check-row" style="flex-direction:column;align-items:stretch;gap:4px">
          ${Object.entries(g.loai).map(([ten, mon]) => mon.length < 2 ? oTick(mon[0], k) : `
            <div class="nhom-dv">
              <label class="nhom-dv-dau"><input type="checkbox" data-nhomdv="1" data-qt="${h(k)}"
                onchange="Cust.tickNhomDV(this)"${mon.every(t => daChon.includes(t.id)) ? ' checked' : ''}>
                <b>${h(ten)}</b> — cả ${mon.length} răng
                <span class="sub-line">(${h(mon.map(t => t.tooth ? 'R' + t.tooth : '?').join(', '))})</span></label>
              <div class="nhom-dv-con">${mon.map(t => oTick(t, k)).join('')}</div>
            </div>`).join('')}
        </div>
      </div>`).join('');
  },
  /* Tick tên nhóm = tick/bỏ tick mọi răng trong nhóm (răng nào đang mờ vì khác quy
     trình thì bỏ qua) */
  tickNhomDV(o){
    const nhom = o.closest('.nhom-dv'); if (!nhom) return;
    nhom.querySelectorAll('[name="treatmentIds"]').forEach(x => { if (!x.disabled) x.checked = o.checked; });
    this.doiDichVuDienBien();
  },
  /* Đổi bán hàm / toàn hàm ngay trong form diễn biến: quy trình đổi thì bộ công đoạn
     đổi, nên vẽ lại danh sách dịch vụ và bảng công đoạn, giữ nguyên các ô đang tick */
  doiKieuHamDienBien(tid, qtId){
    const t = db.treatments.find(x => x.id === tid); if (!t) return;
    QT.datKieuHam(t, qtId); save();
    const f = document.querySelector('#modalBody form'); if (!f) return;
    const giu = [...f.querySelectorAll('[name="treatmentIds"]:checked')].map(x => x.value);
    const cid = (t.customerId) || '';
    const o = document.getElementById('oDichVu');
    if (o) o.innerHTML = this.khoiDichVu(cid, giu);
    this.doiDichVuDienBien();
  },
  /* Danh sách dịch vụ của một buổi. Bản cũ chỉ có treatmentId (một dịch vụ), bản mới
     có treatmentIds — đọc được cả hai để hồ sơ cũ không mất liên kết. */
  dsDichVuCua(v){
    if (!v) return [];
    if (Array.isArray(v.treatmentIds) && v.treatmentIds.length) return v.treatmentIds.slice();
    return v.treatmentId ? [v.treatmentId] : [];
  },
  /* MỘT bảng công đoạn dùng chung cho mọi răng đã chọn. Các dịch vụ chọn chung đều
     cùng một quy trình nên công đoạn y hệt nhau — tick "Mài cùi" một lần là mài cùi
     cho cả ba răng, khỏi tick ba lần. Tiền công tự nhân lên vì mỗi răng là một hạng
     mục có giá riêng, công đoạn được ghi vào từng hạng mục. */
  /* Công đoạn đã làm ở MỌI răng đang chọn thì tuỳ bác sĩ của buổi này (bs):
     - chính bác sĩ đó đã làm → ẩn ô tick, chỉ còn dấu ✓, khỏi tick lại lần nữa;
     - người khác đã làm → còn ô tick, tick là chuyển hoa hồng bước đó sang bs.
     Buổi có hai bác sĩ (bs2) thì phải cả hai đã có phần ở bước đó mới ẩn.
     Bước do chính buổi đang sửa ghi (cuaCu) thì luôn còn ô, để bỏ tick sửa sai được. */
  khoiCongDoanNhieu(ids, v, bs, cuaCu, bs2){
    const dangChon = [...new Set([bs, bs2].filter(Boolean))];
    const ds = (ids || []).map(id => db.treatments.find(t => t.id === id)).filter(Boolean);
    if (!ds.length) return '<span class="sub-line">Tick dịch vụ ở trên để thấy các công đoạn.</span>';
    const q = QT.cua(ds[0]);
    if (!q || !(q.buoc || []).length)
      return '<span class="sub-line">Dịch vụ này chưa gắn quy trình công đoạn nào — đặt trong Cài đặt → Quy trình.</span>';
    const cua = new Set(this.maBuoc((v && v.congDoan) || []));
    const buoiNay = new Set(this.maBuoc(cuaCu || []));
    const rang = ds.map(t => t.tooth ? 'R' + t.tooth : t.name).join(', ');
    const ten = id => (staffById(id) || {}).name || '';
    /* Dòng ngừng dùng chỉ hiện khi ca này đã ghi nó từ trước */
    const hien = q.buoc.filter(b => !b.cu || cua.has(b.b) || ds.some(t => (t.cd || []).some(x => x.b === b.b)));
    const buoc = hien.map(b => {
      const muc = ds.map(t => (t.cd || []).find(x => x.b === b.b));
      const xong = muc.every(Boolean) && !buoiNay.has(b.b);
      /* Ca cũ đã ghi "trám có đặt chốt" thì bước trám coi như tính rồi, tick thêm là tính đôi */
      const thay = !b.cu && QT.maTuongDuong(q, b.b).some(ma => ma !== b.b && ds.some(t => (t.cd || []).some(x => x.b === ma)));
      return {b, xong, thay, tay: !!(b.them || b.cu || thay), an: xong && !!dangChon.length && muc.every(x => QT.coPhan(x, dangChon)),
        daLam: ds.filter((t, i) => muc[i]),
        nguoi: [...new Set(muc.filter(Boolean).flatMap(x => QT.nguoiCua(x).map(p => ten(p.s))).filter(Boolean))].join(', ')};
    });
    /* "Chọn tất cả" chỉ gồm bước chưa làm xong: gom luôn bước của người khác là một cú
       bấm chuyển hết hoa hồng của họ mà không ai hay. Phần cộng thêm (đặt chốt...) không
       phải ca nào cũng có nên cũng để tự tay tick */
    const conLai = buoc.filter(x => !x.xong && !x.tay);
    const du = conLai.every(x => cua.has(x.b.b));
    const coChuyen = !!dangChon.length && buoc.some(x => x.xong && !x.an);
    return `${conLai.length ? `<div class="check-row" style="margin-bottom:4px"><label style="font-weight:600">
        <input type="checkbox" id="cdTatCa"${du ? ' checked' : ''} onchange="Cust.cdChonTatCa(this.checked)">
        Chọn tất cả</label></div>` : ''}
      <div class="check-row" onchange="Cust.cdDongBoTatCa()">${buoc.map(x => {
      /* Răng nào đã làm bước này rồi thì nói rõ mấy trên mấy — ba răng mà mới làm hai
         thì tick vào là làm nốt răng còn lại, không phải ghi đè. */
      const b = x.b, n = x.daLam.length;
      if (x.an) return `<span class="sub-line" title="${h(x.nguoi)} đã làm công đoạn này">✓ ${h(b.t)}</span>`;
      const nhan = n === ds.length ? ' ✓' : n ? ` (${n}/${ds.length})` : '';
      return `<label title="${n ? 'Đã làm ở ' + h(x.daLam.map(t => 'R' + (t.tooth||'?')).join(', ') + (x.nguoi ? ' — ' + x.nguoi : '')) : 'Chưa làm'}">
        <input type="checkbox" name="congDoan" value="${h(b.b)}"${x.xong ? ' data-xong="1"' : ''}${x.tay ? ' data-them="1"' : ''}${cua.has(b.b) ? ' checked' : ''}>
        ${h(b.t)}${b.them ? ' <span class="sub-line">(cộng thêm)</span>' : x.thay ? ' <span class="sub-line">(đã tính ở dòng có đặt chốt)</span>' : ''}${nhan}${n && x.nguoi ? ` <span class="sub-line">${h(x.nguoi)}</span>` : ''}</label>`;
    }).join('')}</div>
    ${coChuyen ? `<div class="combo-hint">Công đoạn đã ✓ của người khác: tick vào là <b>chuyển hoa hồng</b> công đoạn đó sang <b>${h(dangChon.map(ten).filter(Boolean).join(' và ') || 'bác sĩ đang chọn')}</b>${dangChon.length > 1 ? ', chia đôi' : ''}. Không làm lại thì để trống.</div>` : ''}
    <div class="combo-hint">Tick một lần là ghi cho <b>cả ${ds.length} răng</b>: ${h(rang)}.
      Tiền công cộng dồn theo từng răng.</div>`;
  },
  /* Vẽ lại bảng công đoạn theo dịch vụ và bác sĩ đang chọn, giữ các ô đang tick */
  veCongDoan(){
    const f = document.querySelector('#modalBody form'), cd = document.getElementById('oCongDoan');
    if (!f) return;
    if (!cd) { this.tinhTrangThaiDV(); return; }
    const ids = [...f.querySelectorAll('[name="treatmentIds"]:checked')].map(x => x.value);
    const giu = [...cd.querySelectorAll('[name="congDoan"]:checked')].map(x => x.value);
    cd.innerHTML = this.khoiCongDoanNhieu(ids, {congDoan: giu, treatmentIds: ids},
      (f.querySelector('[name="doctorId"]') || {}).value, (f.dataset.congDoanCu || '').split(',').filter(Boolean),
      (f.querySelector('[name="doctor2Id"]') || {}).value);
    this.cdDongBoTatCa();
    this.tinhTrangThaiDV();
  },
  /* Ô "Chọn tất cả" công đoạn: tick một cái là đủ mọi bước CHƯA LÀM, bỏ tick là bỏ hết */
  cdChonTatCa(dang){
    const f = document.querySelector('#modalBody form'); if (!f) return;
    f.querySelectorAll('[name="congDoan"]').forEach(x => {
      if (!dang) x.checked = false; else if (!(x.dataset || {}).xong && !(x.dataset || {}).them) x.checked = true;
    });
    this.tinhTrangThaiDV();
  },
  cdDongBoTatCa(){
    const f = document.querySelector('#modalBody form'); if (!f) return;
    const o = f.querySelector('#cdTatCa'); if (!o) return;
    const ds = [...f.querySelectorAll('[name="congDoan"]')].filter(x => !(x.dataset || {}).xong && !(x.dataset || {}).them);
    const co = ds.filter(x => x.checked).length;
    o.checked = !!ds.length && co === ds.length;
    o.indeterminate = co > 0 && co < ds.length;
  },
  /* Bỏ phần mã dịch vụ nếu có. Bản v178 từng lưu "mãDịchVụ|mãBước"; nay mọi dịch vụ
     chọn chung đều cùng quy trình nên chỉ cần mã bước. */
  maBuoc(ds){
    return [...new Set((ds || []).map(x => { const i = String(x).indexOf('|'); return i < 0 ? String(x) : x.slice(i + 1); }))];
  },
  moTaDot(e){
    return e ? `<b>${h(e.ten || '(chưa đặt tên)')}</b> — mở ${fmtD(e.tuNgay)}${e.status ? ' · ' + h(e.status) : ''}`
             : '<span class="sub-line">Chọn dịch vụ ở trên — đợt điều trị sẽ hiện theo dịch vụ đó.</span>';
  },
  /* Đổi dịch vụ thì đợt điều trị, bác sĩ, người phụ và công đoạn đều bám theo */
  doiDichVuDienBien(){
    const f = document.querySelector('#modalBody form'); if (!f) return;
    const oDs = [...f.querySelectorAll('[name="treatmentIds"]')];
    const daTick = oDs.filter(x => x.checked);
    /* Đã tick một cái thì chỉ còn chọn thêm được dịch vụ CÙNG QUY TRÌNH. Mờ các cái
       khác đi thay vì để bấm rồi mới báo lỗi. */
    const qt = daTick.length ? daTick[0].dataset.qt : null;
    oDs.forEach(x => {
      const khac = qt !== null && x.dataset.qt !== qt;
      x.disabled = khac;
      if (khac) x.checked = false;
      const nhan = x.closest('label');
      if (nhan) { nhan.style.opacity = khac ? '.4' : ''; nhan.title = khac ? 'Khác quy trình với dịch vụ đã chọn' : ''; }
    });
    /* Ô tên nhóm: tick khi cả nhóm đã tick, gạch ngang khi mới tick một phần */
    f.querySelectorAll('.nhom-dv').forEach(n => {
      const con = [...n.querySelectorAll('[name="treatmentIds"]')], dau = n.querySelector('[data-nhomdv]');
      if (!dau) return;
      const dung = con.filter(x => !x.disabled), co = dung.filter(x => x.checked).length;
      dau.disabled = !dung.length;
      dau.checked = !!dung.length && co === dung.length;
      dau.indeterminate = co > 0 && co < dung.length;
      dau.closest('label').style.opacity = dau.disabled ? '.4' : '';
    });
    const ids = oDs.filter(x => x.checked).map(x => x.value);
    const t = db.treatments.find(x => x.id === ids[0]);
    const dat = (n, val) => { const o = f.querySelector(`[name="${n}"]`); if (o && val) o.value = val; };
    if (t) {
      if (!(f.querySelector('[name="doctorId"]') || {}).value) dat('doctorId', t.doctorId);
      if (!(f.querySelector('[name="assistantId"]') || {}).value) dat('assistantId', t.assistantId);
    }
    /* Đợt điều trị bám theo dịch vụ */
    const e = t && t.episodeId ? (db.episodes || []).find(x => x.id === t.episodeId) : null;
    const oe = f.querySelector('[name="episodeId"]'); if (oe) oe.value = e ? e.id : '';
    const hd = document.getElementById('oDot'); if (hd) hd.innerHTML = this.moTaDot(e);
    /* Vẽ lại bảng công đoạn nhưng GIỮ những ô đang tick — đổi dịch vụ mà mất hết tick
       của dịch vụ kia thì tick lại từ đầu. */
    this.veCongDoan();
  },
  /* Đủ công đoạn = mọi bước trong quy trình đều đã làm ở MỌI dịch vụ đang chọn, tính
     cả những bước tick trong buổi này. Bước mà chính buổi này từng ghi rồi nay bỏ
     tick thì coi như chưa làm. Dịch vụ không có quy trình thì không tự đoán được. */
  duCongDoan(ids, tick, cuaCu){
    const ds = (ids || []).map(id => db.treatments.find(t => t.id === id)).filter(Boolean);
    if (!ds.length) return false;
    const q = QT.cua(ds[0]);
    if (!q || !(q.buoc || []).length) return false;
    const boDi = this.maBuoc(cuaCu).filter(b => !tick.includes(b));
    const co = (t, ma) => tick.includes(ma) || ((t.cd || []).some(x => x.b === ma) && !boDi.includes(ma));
    return ds.every(t => QT.buocThuong(q).every(b => QT.maTuongDuong(q, b.b).some(ma => co(t, ma))));
  },
  tinhTrangThaiDV(){
    const f = document.querySelector('#modalBody form'); if (!f) return;
    const o = f.querySelector('#oTrangThaiDV'); if (!o || o.dataset.tay) return;
    const ids = [...f.querySelectorAll('[name="treatmentIds"]:checked')].map(x => x.value);
    const tick = this.maBuoc([...f.querySelectorAll('[name="congDoan"]:checked')].map(x => x.value));
    const cu = (f.dataset.congDoanCu || '').split(',').filter(Boolean);
    const daXong = ids.length && ids.every(id => (db.treatments.find(t => t.id === id) || {}).status === 'Hoàn tất');
    /* Sửa lại buổi cũ của dịch vụ đã hoàn tất thì giữ "Hoàn tất", đừng tự kéo lùi */
    o.value = ((daXong && f.dataset.dangSua) || this.duCongDoan(ids, tick, cu)) ? 'Hoàn tất' : 'Đang điều trị';
  },
  visitSave(ev, vid, cid){
    ev.preventDefault();
    const c = custById(cid) || this.aiDangXem(); if (!c) return;
    const d = Object.fromEntries(new FormData(ev.target).entries());
    /* Chỉ chọn ô bác sĩ thứ 2 thì coi là bác sĩ chính; hai ô cùng một người là một người */
    if (!d.doctorId && d.doctor2Id) { d.doctorId = d.doctor2Id; d.doctor2Id = ''; }
    if (d.doctor2Id === d.doctorId) d.doctor2Id = '';
    if (!c.record) c.record = {};
    if (!c.record.dienBien) c.record.dienBien = [];
    /* FormData chỉ giữ một giá trị cho các ô trùng tên — công đoạn phải gom tay */
    d.congDoan = this.maBuoc([...ev.target.querySelectorAll('[name="congDoan"]:checked')].map(x => x.value));
    d.treatmentIds = [...ev.target.querySelectorAll('[name="treatmentIds"]:checked')].map(x => x.value);
    /* BẮT BUỘC chọn dịch vụ. Diễn biến không gắn dịch vụ nào thì công đoạn không biết
       ghi vào đâu, hoa hồng không tính được, dịch vụ cũng không tự chuyển sang "Đang
       điều trị" — buổi khám coi như rơi ra ngoài mọi thống kê.
       Ô tick không dùng được thuộc tính required của HTML (nó đòi TỪNG ô phải tick),
       nên phải tự kiểm ở đây. */
    if (!d.treatmentIds.length) {
      const coViecDangLam = db.treatments.some(t => t.customerId === c.id && t.status !== 'Hoàn tất');
      App.toast(coViecDangLam
        ? 'Phải chọn diễn biến này thuộc dịch vụ nào'
        : 'Khách chưa có dịch vụ nào đang làm dở — thêm dịch vụ ở tab "2. Dịch vụ & điều trị" trước');
      const o = document.getElementById('oDichVu');
      if (o) {
        o.style.outline = '2px solid var(--danger)';
        o.style.outlineOffset = '4px';
        o.style.borderRadius = '6px';
        if (o.scrollIntoView) o.scrollIntoView({block: 'center'});
      }
      return;
    }
    /* Vẫn ghi treatmentId = dịch vụ đầu tiên. Bảng lương, phiếu theo dõi và dòng thời
       gian đều đang đọc trường này; bỏ đi là chúng mất chỗ bám. */
    d.treatmentId = d.treatmentIds[0] || '';
    const cu = vid && c.record.dienBien.find(x => x.id === vid);
    this.ghiCongDoan(d, (cu && cu.congDoan) || [], cu);
    /* Ô "Trạng thái điều trị" cạnh nút Thêm: áp cho mọi dịch vụ đã chọn. Chọn
       "Đang điều trị" cho dịch vụ đã hoàn tất là người dùng chủ ý mở lại. */
    const tt = d.trangThaiDV; delete d.trangThaiDV;
    if (tt === 'Hoàn tất' || tt === 'Đang điều trị') d.treatmentIds.forEach(id => {
      const t = db.treatments.find(x => x.id === id);
      if (t && t.status !== tt) { t.status = tt; t._up = Date.now(); }
    });
    if (cu) Object.assign(cu, d);
    else {
      /* Media đã chọn Hình ảnh trong báo cáo trước khi có diễn biến thì lấy sang, ưu tiên Nợ */
      if (!d.hinhAnh) { const g = db.treatments.filter(t => d.treatmentIds.includes(t.id) && t.date === d.date && t.hinhAnh).map(t => t.hinhAnh);
        d.hinhAnh = g.includes('Nợ') ? 'Nợ' : g[0] || ''; }
      c.record.dienBien.push(Object.assign({id: uid()}, d));
    }
    save(); App.closeModal(); App.render(); App.toast(cu ? 'Đã lưu diễn biến ✓' : 'Đã thêm diễn biến ✓');
  },
  /* Công đoạn tick trong buổi khám được ghi thẳng vào hạng mục điều trị — đó mới là
     chỗ hoa hồng và tiến độ đọc tới. Bỏ tick thì chỉ gỡ đúng công đoạn mà CHÍNH buổi
     này từng ghi, không đụng vào công đoạn của buổi khác. */
  /* Công đoạn tick trong buổi khám được ghi vào TỪNG hạng mục đã chọn — đó mới là chỗ
     hoa hồng và tiến độ đọc tới. Chọn ba răng rồi tick "Mài cùi" thì cả ba hạng mục
     đều được ghi, nên tiền công nhân lên theo số răng.
     Bỏ tick thì chỉ gỡ đúng công đoạn mà CHÍNH buổi này từng ghi, không đụng công đoạn
     của buổi khác. */
  /* Ai hưởng khi công đoạn đã có người làm: chỉ ô VỪA tick mới chuyển sang bác sĩ buổi
     này. Ô tick sẵn khi mở lại buổi cũ thì chỉ sửa được phần còn thuộc chính buổi đó —
     đã chuyển cho bác sĩ khác rồi thì mở ra lưu lại không được giành về hay xoá mất. */
  ghiCongDoan(d, cuaCu, buoiCu){
    const moi = this.maBuoc(d.congDoan);
    const cu  = this.maBuoc(cuaCu);
    const ids = (d.treatmentIds && d.treatmentIds.length) ? d.treatmentIds
              : (d.treatmentId ? [d.treatmentId] : []);
    const coBuoc = (tid, b) => ((db.treatments.find(x => x.id === tid) || {}).cd || []).some(x => x.b === b);
    /* Bước đã xong ở mọi răng — xét TRƯỚC khi ghi. Mới xong một phần thì tick là làm
       nốt răng còn thiếu, không lấy công của người đã làm răng kia. */
    const xongHet = new Set(moi.filter(b => ids.every(id => coBuoc(id, b))));
    const rangCu = buoiCu ? this.dsDichVuCua(buoiCu) : [];
    const cap = (a, b) => [...new Set([a, b].filter(Boolean))].sort().join('|');
    const chon = [...new Set([d.doctorId, d.doctor2Id].filter(Boolean))];
    /* Hai bác sĩ cùng làm thì người thứ 2 nằm ở s2, tiền công bước đó chia đôi */
    const ghiNguoi = x => { x.s = d.doctorId || ''; if (chon.length > 1) x.s2 = d.doctor2Id; else delete x.s2; return x; };
    const cuaBuoiCu = (tid, x) => !buoiCu || (rangCu.includes(tid)
      && cap(x.s, x.s2) === cap(buoiCu.doctorId, buoiCu.doctor2Id) && (x.d || '') === (buoiCu.date || ''));
    ids.forEach(tid => {
      const t = db.treatments.find(x => x.id === tid);
      if (!t) return;
      t.cd = t.cd || [];
      cu.filter(b => !moi.includes(b)).forEach(b => { t.cd = t.cd.filter(x => x.b !== b || !cuaBuoiCu(tid, x)); });
      moi.forEach(b => {
        const co = t.cd.find(x => x.b === b);
        if (co) {
          const duocSua = cu.includes(b) ? cuaBuoiCu(tid, co)
            : d.doctorId && !QT.coPhan(co, chon) && (!co.s || xongHet.has(b));
          if (duocSua) { if (d.doctorId) ghiNguoi(co); if (d.date) co.d = d.date; }
        }
        else t.cd.push(ghiNguoi({b, s: '', d: d.date || todayISO()}));
      });
      /* Đã ghi diễn biến cho dịch vụ này là khách đã ngồi ghế làm — "Báo giá" hay
         "Chưa điều trị" đều hết đúng, dù buổi đó chưa tick công đoạn nào.
         Chỉ nhấc lên, không kéo "Hoàn tất" ngược lại. */
      if (t.status === 'Báo giá' || t.status === 'Chưa điều trị') t.status = 'Đang điều trị';
      t._up = Date.now();
    });
  },
  visitDel(vid, cid){
    if (!confirm('Xóa diễn biến này khỏi bệnh án?')) return;
    const c = custById(cid); if (!c || !c.record) return;
    c.record.dienBien = (c.record.dienBien||[]).filter(x => x.id !== vid);
    save(); App.closeModal(); App.render(); App.toast('Đã xóa');
  },
  /* Dòng thời gian dùng chung cho cả tab Khách hàng lẫn tab Điều trị */
  timelineHTML(c){
    const ds = this.dienBienCua(c).slice().sort((a,b) => (a.date||'') < (b.date||'') ? 1 : -1);
    if (!ds.length) return '<span class="sub-line">Chưa có diễn biến điều trị — bấm "Thêm diễn biến".</span>';
    return ds.map(v => {
      const bs = staffById(v.doctorId), bs2 = staffById(v.doctor2Id);
      return `<div class="tl-item clickable" onclick="Cust.visitForm('${v.id||''}','${c.id}')" title="Bấm để sửa">
        <span class="tl-date num">${fmtD(v.date)}</span>
        <b>${h(v.db)}</b><p>${(() => {
          /* Mot buoi ghi chung cho nhieu dich vu thi hien het, khong chi hien cai dau */
          const ds = Cust.dsDichVuCua(v).map(id => db.treatments.find(x => x.id === id)).filter(Boolean);
          return ds.length ? ds.map(t => `<span class="pill info">${h(t.name)}${t.tooth?' · R'+h(t.tooth):''}</span>`).join(' ') + '<br>' : '';
        })()}${h(v.xt||'')}${bs?` <span class="sub-line">· BS ${h(bs.name)}${bs2 ? ' + ' + h(bs2.name) : ''}</span>`:''}${
          (() => { const pt = staffById(v.assistantId); return pt ? ` <span class="sub-line">· phụ: ${h(pt.name)}</span>` : ''; })()}${
          v.hinhAnh === 'Nợ' ? ' <span class="pill warn">Nợ hình ảnh</span>' : v.hinhAnh ? ` <span class="sub-line">· hình ảnh: ${h(v.hinhAnh.toLowerCase())}</span>` : ''}${
          (() => { const e=(db.episodes||[]).find(x=>x.id===v.episodeId); return e?` <span class="pill mutedp">${h(e.ten||'đợt')}</span>`:''; })()}</p></div>`;
    }).join('');
  },

  del(id){
    const c = custById(id);
    if (typeof HD !== 'undefined' && db.receipts.some(r => r.customerId === id && HD.khoa(r))) {
      App.toast('Khách này có phiếu thu đã xuất hoá đơn điện tử — không xoá hồ sơ được'); return; }
    if (!confirm('Xóa hồ sơ khách hàng "' + c.name + '"? Toàn bộ điều trị, phiếu thu, đơn thuốc liên quan sẽ bị xóa. Không thể hoàn tác.')) return;
    db.customers = db.customers.filter(x=>x.id!==id);
    db.treatments = db.treatments.filter(x=>x.customerId!==id);
    db.receipts = db.receipts.filter(x=>x.customerId!==id);
    db.rx = db.rx.filter(x=>x.customerId!==id);
    db.appointments = db.appointments.filter(x=>x.customerId!==id);
    db.labs = db.labs.filter(x=>x.customerId!==id);
    if (App.state.custSel === id) App.chonKhach(db.customers[0] && db.customers[0].id);
    save(); App.render(); App.toast('Đã xóa hồ sơ');
  },
};

SCREENS.customers = () => {
  const o = App.state.custO || {ma: 1, ten: 1, sdt: 1};
  const list = Cust.locDS();
  const rows = Cust.hangHTML(list);
  /* Sắp xếp theo cột đang chọn, bấm lại tiêu đề cột thì đảo chiều */
  const sx = App.state.custSort || {k:'code', d:1};
  const th = (k, nhan, phai) => `<th class="${phai?'r ':''}sap ${sx.k===k?'dang':''}" onclick="Cust.sapXep('${k}')"
    title="Bấm để sắp xếp">${nhan}<span class="sap-mui">${sx.k===k?(sx.d>0?'▲':'▼'):'⇅'}</span></th>`;

  const c = custById(App.state.custSel);
  let detail = '';
  if (c) {
    const r = c.record || {};
    const tags = [];
    if (c.allergy) tags.push(`<span class="pill danger">⚕ ${h(c.allergy)}</span>`);
    const debt = custDebt(c); if (debt) tags.push(`<span class="pill warn">Công nợ ${money(debt)}</span>`);
    if (r.chanDoan) tags.push(`<span class="pill info">${h(icdName(r.chanDoan))}</span>`);
    detail = `
    <div class="card mb" id="custDetail">
      <div class="card-h"><h2>Hồ sơ: ${h(c.name)}</h2><span class="hint">${h(c.code)}</span><span class="spacer"></span>
        <button class="btn small" onclick="Cust.form('${c.id}')">Sửa hồ sơ</button>
        <button class="btn small primary" onclick="App.chonKhach('${c.id}');Treat.trang='kham';App.go('treatment')">Khám · chẩn đoán · kế hoạch →</button>
        ${Perm.only('xoa', `<button class="btn small danger" onclick="Cust.del('${c.id}')">Xóa</button>`)}</div>
      <div class="card-b">
        <div class="form-grid" style="gap:8px 16px">
          <div class="f"><label>Ngày sinh</label><b class="num">${fmtD(c.dob)}</b></div>
          <div class="f"><label>Điện thoại</label><b class="num">${h(c.phone||'—')}</b></div>
          <div class="f"><label>Địa chỉ</label><b>${h(fullAddr(c)||'—')}</b></div>
          <div class="f"><label>Đối tượng · CCCD</label><b>${h(c.doiTuong||'—')} · ${h(c.cccd||'—')}</b></div>
          <div class="f"><label>Thân nhân báo tin</label><b>${h(c.kinName||'—')} ${c.kinPhone?'· '+h(c.kinPhone):''}</b></div>
          <div class="f"><label>Nguồn khách</label><b>${h(c.source||'—')}</b>${
            c.gtTen ? `<br><span class="sub-line">Do ${c.gtId
              ? `<button class="link-btn" onclick="App.chonKhach('${c.gtId}')">${h(c.gtTen)}</button>`
              : h(c.gtTen)}${c.gtPhone ? ' · ' + h(c.gtPhone) : ''} giới thiệu</span>` : ''}</div>
        </div>
        <div class="check-row" style="margin-top:8px">${tags.join(' ')}</div>
      </div>
    </div>
    ${Cal.cardKhachHTML(c)}
    ${Photo.cardHTML(c)}`;
  }

  return `
  <div class="page-head"><h1>Khách hàng</h1><span class="spacer"></span>
    <button class="btn" onclick="Importer.anhForm()">${IC.cam} Nhập từ ảnh chụp</button>
    <button class="btn primary" onclick="Cust.form()">${IC.plus} Thêm khách hàng</button>
    <div class="sub">${db.customers.length} hồ sơ · thông tin hành chính theo mẫu 16/BV-01</div></div>
  <div class="card mb"><div class="card-b">
    <div class="searchbar" style="margin:0">${IC.search}
      <input id="oTimKH" placeholder="Gõ mã KH, tên hoặc số điện thoại — kết quả hiện ngay"
        value="${h(App.state.custQ)}" autocomplete="off" oninput="Cust.goTim()"
        onkeydown="if(event.key==='Enter'){event.preventDefault();Cust.timNgay()}"></div>
    <div class="check-row" style="margin-top:10px;align-items:center">
      <span class="sub-line">Dò theo:</span>
      ${[['ma','Mã KH'],['ten','Tên'],['sdt','Số điện thoại']].map(([k,l]) =>
        `<label><input type="checkbox" id="tim_${k}"${o[k]?' checked':''} onchange="Cust.timNgay()"> ${l}</label>`).join('')}
      <span class="spacer"></span>
      <button class="btn" id="custBoTim" onclick="Cust.boTim()"
        style="${App.state.custQ ? '' : 'display:none'}">Bỏ dò</button>
    </div>
    <div class="sub-line" id="custTimBC" style="margin-top:8px${App.state.custQ ? '' : ';display:none'}">${
      Cust.bcTimHTML(list.length)}</div>
  </div></div>
  <div class="card mb"><div class="tbl-wrap"><table>
    <thead><tr>${th('code','Mã KH')}${th('name','Tên khách hàng')}${th('sdt','Số điện thoại')}${th('diachi','Địa chỉ')}${Perm.can('thu')?th('no','Công nợ',1):''}</tr></thead>
    <tbody id="custRows">${rows}</tbody></table></div></div>
  ${detail}`;
};

/* ---------- Bệnh án điện tử ----------
   Tách hẳn khỏi màn Khách hàng. Giấy tờ bệnh án là việc làm theo đợt và theo hạn nộp,
   không phải việc mỗi lần khách tới; để chung thì ngày nào mở hồ sơ cũng thấy năm cái
   phiếu "Chưa lập" nằm giữa đường, trong khi lễ tân chỉ cần ghi tình trạng răng.
   Dữ liệu vẫn là một: màn này đọc thẳng hồ sơ và đợt điều trị đã nhập bên kia. */
/* ================= KHO BỆNH ÁN =================
   Nhìn một lượt cả phòng khám: hồ sơ nào đang mở, đã đóng, đã ký đủ, còn phiếu chưa ký.
   Mỗi ĐỢT điều trị là một dòng. Bệnh án BA-18 lập một bản cho mỗi khách nên được tính
   vào mọi đợt của khách đó. Màn này CHỈ ĐỌC, không sửa gì trong hồ sơ. */
const KhoBA = {
  /* Phiếu nào cần chữ ký của ai thì mới gọi là ký đủ */
  CAN: {ba18:['nhanvien'], theodoi:['nhanvien'], phieuthu:['nhanvien'],
    tuvan:['nhanvien','nguoibenh'], camket:['nhanvien','nguoibenh']},
  TEN: {nhanvien:'nhân viên', nguoibenh:'khách'},
  LOC: [['mo','Đang mở','đợt chưa kết thúc'], ['dong','Đã đóng','đợt đã kết thúc'],
    ['du','Đã ký đủ','mọi phiếu đã lập đều đủ chữ ký'], ['chua','Còn phiếu chưa ký','thiếu chữ ký hoặc sửa sau khi ký']],
  loc: 'chua', tim: '', soDong: 100, ds: [],

  daLap(k, o){ return !!o && (k === 'ba18' ? !!(o.lyDo || o.chanDoan || (o.vanDe||[]).length) : !!o._at); },
  /* Không gọi Ky.oGiay ở đây: hàm đó tạo phiếu rỗng, mở kho ra xem là sinh rác */
  phieu(c, ep){
    return HoSo.DS.filter(d => this.CAN[d.k])
      .map(d => ({k:d.k, ten:d.ten, o: d.k === 'ba18' ? c.record : ((ep && ep.phieu) || {})[d.k]}))
      .filter(x => this.daLap(x.k, x.o)).map(x => {
        const ds = Ky.ds(x.o), doi = ds.length ? Ky.nguyenVen(x.o) === false : false;
        const thieu = this.CAN[x.k].filter(v => !ds.some(y => y.vaiKy === v));
        return {k:x.k, ten:x.ten, thieu, doi, du: !thieu.length && !doi};
      });
  },
  dong(c, ep){
    const p = this.phieu(c, ep), ky = p.filter(x => x.du).length;
    const dong = !!ep && (!!ep.denNgay || ep.status === 'Hoàn tất');
    return {c, ep, p, ky, tong: p.length, dong, mo: !dong, du: p.length > 0 && ky === p.length, chua: ky < p.length,
      ngay: ep ? (ep.tuNgay || '') : '', khoa: Combo.norm([c.name, c.code, c.phone].filter(Boolean).join(' '))};
  },
  tatCa(){
    const theo = {};
    (db.episodes || []).forEach(e => { (theo[e.customerId] = theo[e.customerId] || []).push(e); });
    const ra = [];
    db.customers.forEach(c => {
      const ds = theo[c.id] || [];
      ds.forEach(e => ra.push(this.dong(c, e)));
      if (!ds.length && this.daLap('ba18', c.record)) ra.push(this.dong(c, null));
    });
    return ra.sort((a, b) => a.ngay < b.ngay ? 1 : a.ngay > b.ngay ? -1 : 0);
  },

  mo(cid, epId){ App.state.baKho = false; App.chonKhach(cid); App.state.dotSel = epId || ''; App.render(); window.scrollTo({top:0}); },
  vao(){ this.soDong = 100; App.state.baKho = true; App.render(); window.scrollTo({top:0}); },
  ra(){ App.state.baKho = false; App.render(); },
  datLoc(l){ this.loc = this.loc === l ? '' : l; this.soDong = 100; App.render(); },
  /* Gõ tìm thì chỉ vẽ lại phần bảng, vẽ cả trang là ô nhập mất con trỏ */
  go(v){ this.tim = v; this.soDong = 100; this.veBang(); },
  them(){ this.soDong += 100; this.veBang(); },
  veBang(){ const o = document.getElementById('khoBABang'); if (o) o.innerHTML = this.bang(); },

  thieuGi(x){
    if (!x.tong) return '<span class="sub-line">Chưa lập phiếu nào</span>';
    if (x.du) return '<span class="pill ok">Đã ký đủ</span>';
    return x.p.filter(y => !y.du).map(y => `<div class="sub-line"><b>${h(y.ten)}</b>: ${
      [y.thieu.length ? 'thiếu chữ ký ' + y.thieu.map(v => this.TEN[v]).join(' và ') : '',
        y.doi ? '<span class="pill danger">nội dung đổi sau khi ký</span>' : ''].filter(Boolean).join(' · ')}</div>`).join('');
  },
  bang(){
    const t = Combo.norm(this.tim || '').trim();
    const ds = this.ds.filter(x => (!this.loc || x[this.loc]) && (!t || x.khoa.includes(t)));
    if (!ds.length) return '<div class="card-b"><div class="sub-line">Không có hồ sơ nào khớp.</div></div>';
    return `<div class="tbl-wrap"><table><thead><tr><th>Khách hàng</th><th>Đợt điều trị</th><th>Bác sĩ</th>
      <th>Trạng thái</th><th>Phiếu ký / tổng</th><th>Còn thiếu</th><th></th></tr></thead><tbody>
      ${ds.slice(0, this.soDong).map(x => {
        const e = x.ep, bs = e && staffById(e.doctorId), mo = `KhoBA.mo('${x.c.id}','${e ? e.id : ''}')`;
        return `<tr style="cursor:pointer" onclick="${mo}">
          <td><b>${h(x.c.name)}</b><div class="sub-line num">${h(x.c.code || '')}</div></td>
          <td>${e ? h(e.ten || 'Đợt điều trị') + `<div class="sub-line num">${fmtD(e.tuNgay)}${e.denNgay ? ' – ' + fmtD(e.denNgay) : ''}</div>`
            : '<span class="sub-line">Chưa mở đợt nào</span>'}</td>
          <td>${bs ? h(bs.name) : '—'}</td>
          <td><span class="pill ${x.dong ? 'mutedp' : 'info'}">${x.dong ? 'Đã đóng' : e && e.status === 'Tạm dừng' ? 'Tạm dừng' : 'Đang mở'}</span></td>
          <td class="num"><b>${x.ky} / ${x.tong}</b></td>
          <td>${this.thieuGi(x)}</td>
          <td><button class="btn small" onclick="event.stopPropagation();${mo}">Mở</button></td></tr>`;
      }).join('')}</tbody></table></div>
      <div class="card-b" style="display:flex;gap:12px;align-items:center;flex-wrap:wrap">
        <span class="sub-line">Đang hiện ${Math.min(ds.length, this.soDong)} trên ${ds.length} hồ sơ</span>
        ${ds.length > this.soDong ? '<button class="btn small" onclick="KhoBA.them()">Xem thêm</button>' : ''}</div>`;
  },
  manHinh(){
    this.ds = this.tatCa();
    return `
  <div class="page-head"><h1>Kho bệnh án</h1><span class="spacer"></span>
    <button class="btn" onclick="KhoBA.ra()">← Hồ sơ một khách</button>
    <div class="sub">Mỗi dòng là một đợt điều trị. Bấm vào ô số để lọc, bấm vào dòng để mở đúng hồ sơ đó.</div></div>
  <div class="kpis">${this.LOC.map(([k, ten, mo]) => `
    <div class="card kpi" role="button" tabindex="0" aria-pressed="${this.loc === k}" onclick="KhoBA.datLoc('${k}')"
      onkeydown="if(event.key==='Enter')KhoBA.datLoc('${k}')"
      style="cursor:pointer${this.loc === k ? ';outline:2px solid var(--accent)' : ''}">
      <div class="k-label">${ten}</div><div class="k-value num">${this.ds.filter(x => x[k]).length}</div>
      <div class="k-note">${mo}</div></div>`).join('')}</div>
  <div class="card mb"><div class="card-b" style="display:flex;gap:10px;flex-wrap:wrap;align-items:center">
      <div class="searchbar" style="margin:0;flex:1;min-width:200px">${IC.search}<input value="${h(this.tim)}" oninput="KhoBA.go(this.value)"
        placeholder="Tìm tên, mã khách hoặc số điện thoại" aria-label="Tìm hồ sơ"></div>
      <button class="btn small ${this.loc ? '' : 'primary'}" onclick="KhoBA.datLoc('')">Tất cả (${this.ds.length})</button></div>
    <div id="khoBABang">${this.bang()}</div></div>
  <div class="hint">Phiếu tư vấn và giấy cam kết cần cả nhân viên lẫn khách ký; các phiếu còn lại cần nhân viên ký.
    Bệnh án 16/BV-01 lập một bản cho mỗi khách nên được tính vào mọi đợt của khách đó.</div>`;
  },
};

SCREENS.benhan = () => {
  if (App.state.baKho) return KhoBA.manHinh();
  const cid = App.state.custSel || (db.customers[0] && db.customers[0].id);
  const c = custById(cid);
  if (!c) return `<div class="page-head"><h1>Bệnh án điện tử</h1>
    <div class="sub">Chưa có khách hàng nào — thêm ở tab Khách hàng trước.</div></div>`;
  App.chonKhach(cid);
  const r = c.record || {};
  const ds = Dot.cua(c.id);
  const ep = Dot.dangChon(c);
  return `
  <div class="page-head"><h1>Bệnh án điện tử</h1><span class="spacer"></span>
    <button class="btn" onclick="KhoBA.vao()">Kho bệnh án</button>
    <span style="min-width:300px;flex:2;max-width:620px">${Combo.html('cbBACust','baCust', custLabel(c), custOptions(),
      'Chọn khách: gõ tên, SĐT hoặc mã KH', HoSo.onCustPick)}</span>
    <div class="sub">Hồ sơ giấy tờ theo mẫu Bộ Y tế — điền trên máy rồi in khổ A4</div></div>

  <div class="card mb"><div class="card-b" style="display:flex;gap:18px;flex-wrap:wrap;align-items:center">
    <div style="flex:1;min-width:220px">
      <b style="font-size:15px">${h(c.name)}</b> <span class="sub-line">· ${h(c.code||'')}</span><br>
      <span class="sub-line">${fmtD(c.dob)||'chưa có ngày sinh'} · ${h(c.phone||'chưa có SĐT')} · ${h(fullAddr(c)||'chưa có địa chỉ')}</span>
    </div>
    <button class="btn small" onclick="App.chonKhach('${c.id}');App.go('customers')">Sửa thông tin hành chính →</button>
  </div></div>

  ${ds.length > 1 ? `<div class="card mb"><div class="card-h"><h2>Đợt điều trị</h2>
      <span class="hint">bốn phiếu dưới thuộc về đợt đang chọn</span></div>
    <div class="card-b"><select onchange="Dot.chon(this.value);App.render()">
      ${ds.map(e => `<option value="${e.id}"${ep && ep.id === e.id ? ' selected' : ''}>${
        fmtD(e.tuNgay)}${e.denNgay ? ' – ' + fmtD(e.denNgay) : ''}${e.lyDo ? ' · ' + h(e.lyDo) : ''}</option>`).join('')}
    </select></div></div>` : ''}

  ${HoSo.cardHTML(c)}`;
};

/* ---------- Lịch hẹn ---------- */
const Cal = {
  /* Lịch hẹn của riêng một khách — dùng cho trang "Hẹn lần sau" trong tab Điều trị */
  dsKhachHTML(c){
    const ds = (db.appointments || []).filter(a => a.customerId === c.id)
      .sort((a, b) => ((a.date || '') + (a.time || '')) < ((b.date || '') + (b.time || '')) ? 1 : -1);
    if (!ds.length) return `<div class="sub-line">Chưa có lịch hẹn nào cho khách này.</div>`;
    const nay = todayISO();
    return `<div class="tbl-wrap"><table style="min-width:560px">
      <thead><tr><th>Ngày giờ</th><th>Nội dung</th><th>Bác sĩ</th><th>Trạng thái</th><th></th></tr></thead>
      <tbody>${ds.map(a => `<tr${(a.date || '') < nay ? ' style="opacity:.6"' : ''}>
        <td class="num">${fmtD(a.date)}<br><span class="sub-line num">${h(a.time || '')}${a.dur ? ' · ' + a.dur + ' phút' : ''}</span></td>
        <td>${h(a.note || a.lyDo || '—')}</td>
        <td>${h((staffById(a.doctorId) || {}).name || '—')}</td>
        <td><span class="pill ${/hủy|không đến/i.test(a.status || '') ? 'danger' : (a.date || '') < nay ? 'mutedp' : 'info'}">${h(a.status || '')}</span></td>
        <td><button class="btn small" onclick="Cal.form('${a.id}')">Sửa</button></td></tr>`).join('')}</tbody></table></div>`;
  },
  setDate(v){ App.state.calDate = v || todayISO(); App.render(); },
  shift(d){ App.state.calDate = isoAdd(App.state.calDate, d); App.render(); },
  doiKieu(k){ App.state.calView = k; App.render(); },

  /* Khoảng ngày đang xem, tùy kiểu xem. Tuần tính từ thứ Hai. */
  khoang(D, kieu){
    if (kieu === 'tuan') {
      const d = new Date(D + 'T00:00');
      const lui = (d.getDay() + 6) % 7;
      const tu = isoAdd(D, -lui), den = isoAdd(tu, 6);
      return {tu, den, tieuDe: 'Tuần ' + fmtD(tu) + ' – ' + fmtD(den)};
    }
    if (kieu === 'thang') {
      const y = +D.slice(0,4), m = +D.slice(5,7);
      const tu = D.slice(0,7) + '-01';
      const den = isoOf(new Date(y, m, 0));      /* ngày 0 của tháng sau = ngày cuối tháng này */
      return {tu, den, tieuDe: 'Tháng ' + String(m).padStart(2,'0') + '/' + y};
    }
    return {tu: D, den: D, tieuDe: fmtD(D)};
  },
  cacNgay(tu, den){ const r = []; for (let d = tu; d <= den; d = isoAdd(d, 1)) r.push(d); return r; },
  lui(){
    const k = App.state.calView || 'ngay';
    App.state.calDate = k === 'ngay' ? isoAdd(App.state.calDate, -1)
      : k === 'tuan' ? isoAdd(this.khoang(App.state.calDate,'tuan').tu, -7)
      : isoAdd(this.khoang(App.state.calDate,'thang').tu, -1).slice(0,7) + '-01';
    App.render();
  },
  toi(){
    const k = App.state.calView || 'ngay';
    App.state.calDate = k === 'ngay' ? isoAdd(App.state.calDate, 1)
      : k === 'tuan' ? isoAdd(this.khoang(App.state.calDate,'tuan').den, 1)
      : isoAdd(this.khoang(App.state.calDate,'thang').den, 1);
    App.render();
  },
  /* cid: đặt lịch sẵn cho một khách — dùng khi bấm bước "Hẹn lần sau" ở thanh quy trình */
  form(id, cid){
    const a = id ? db.appointments.find(x=>x.id===id)
                 : {date:App.state.calDate || todayISO(), time:'09:00', dur:30,
                    status:'Chờ xác nhận', customerId: cid || ''};
    /* Lịch mới thì mặc định người đang đăng nhập là người đặt hẹn */
    const nguoiHen = id ? (a.nguoiHenId || '') : ((Perm.me() || {}).id || '');
    const labOpts = db.labs.filter(l=>!l.received).map(l=>`<option value="${l.id}"${a.labOrderId===l.id?' selected':''}>${h(l.type)} ${h(l.teeth)} — ${h(custById(l.customerId)?custById(l.customerId).name:'')}</option>`).join('');
    App.modal(id?'Sửa lịch hẹn':'Đặt lịch hẹn', `
    <form class="form-grid" onsubmit="Cal.save(event,'${id||''}')">
      <div class="f full"><label>Khách hàng</label>
        ${Combo.html('cbApptCust','customerName', custLabel(custById(a.customerId)), custOptions(),
          'Gõ tên, số điện thoại hoặc mã KH', pickCustomerInto, 'Gõ không dấu cũng ra.')}
        <input type="hidden" name="customerId" value="${h(a.customerId||'')}"></div>
      <div class="f"><label>Ngày</label><input type="date" name="date" value="${a.date}" required></div>
      <div class="f"><label>Giờ</label><input type="time" name="time" value="${a.time}" required></div>
      <div class="f"><label>Thời lượng (phút)</label><input type="number" name="dur" value="${a.dur}" min="15" step="15"></div>
      <div class="f"><label>Ghế</label><select name="chair">${CHAIRS.map(g=>`<option${a.chair===g?' selected':''}>${g}</option>`).join('')}</select></div>
      <div class="f full"><label>Nội dung / dịch vụ</label>
        ${Combo.html('cbApptSvc','service', a.service||'', Svc.goiY(),
          'Gõ tên dịch vụ, vd: cao voi, implant', null,
          'Gợi ý lấy từ bảng giá phòng khám. Gõ tự do cũng được.')}</div>
      <div class="f"><label>Bác sĩ</label><select name="doctorId">${db.staff.filter(s=>(s.role||'').includes('Bác sĩ') && (s.active!==false&&!laDemo(s) || s.id===a.doctorId)).map(s=>`<option value="${s.id}"${a.doctorId===s.id?' selected':''}>${h(s.name)}</option>`).join('')}</select></div>
      <div class="f"><label>Trạng thái</label><select name="status">${APPT_STATUS.map(s=>`<option${a.status===s?' selected':''}>${s}</option>`).join('')}</select></div>
      <div class="f full"><label>Người đặt hẹn</label><select name="nguoiHenId">
        <option value="">— khách tự đặt / không rõ —</option>
        ${db.staff.filter(s=>s.active!==false&&!laDemo(s) || s.id===nguoiHen).map(s=>`<option value="${s.id}"${nguoiHen===s.id?' selected':''}>${h(s.name)}${s.role?' · '+h(s.role):''}</option>`).join('')}</select>
        <div class="combo-hint">Người trực tiếp gọi điện, nhắn tin hẹn khách. Dùng để tính thưởng khách mới cho lễ tân (Điều 19 Quy chế lương, thưởng).</div></div>
      <div class="f full"><label>Chờ hàng lab (nếu có)</label><select name="labOrderId"><option value="">— không —</option>${labOpts}</select></div>
      <div class="form-actions full">
        ${id?`<button type="button" class="btn danger" onclick="Cal.del('${id}')">Xóa lịch</button><span class="spacer"></span>`:''}
        <button type="button" class="btn" onclick="App.closeModal()">Hủy</button><button class="btn primary">Lưu lịch hẹn</button></div>
    </form>`);
  },
  /* Lịch hẹn của riêng một khách, hiện ngay trong hồ sơ khách đó */
  cuaKhach(cid){
    return (db.appointments || []).filter(a => a.customerId === cid)
      .sort((a, b) => (a.date + (a.time||'')) < (b.date + (b.time||'')) ? 1 : -1);
  },
  cardKhachHTML(c){
    const ds = this.cuaKhach(c.id), T = todayISO();
    const sap = ds.filter(a => a.date >= T && a.status !== 'Hủy' && a.status !== 'Hoàn tất');
    const rows = ds.slice(0, 12).map(a => {
      const st = a.status === 'Hoàn tất' ? 'ok' : a.status === 'Hủy' ? 'mutedp'
               : a.date < T ? 'danger' : a.date === T ? 'info' : 'warn';
      const bs = staffById(a.doctorId);
      const lab = a.labOrderId ? db.labs.find(l => l.id === a.labOrderId) : null;
      return `<tr class="clickable" onclick="Cal.moTuHoSo('${a.id}')">
        <td class="num"><b>${h(a.time||'')}</b><br><span class="sub-line">${fmtD(a.date)}</span></td>
        <td>${h(a.service||'—')}<br><span class="sub-line">${h(a.chair||'')}${bs?' · '+h(bs.name):''}${a.tuOnline?' · đặt online':''}${
          staffById(a.nguoiHenId) ? ' · hẹn: ' + h(staffById(a.nguoiHenId).name) : ''}</span></td>
        <td><span class="pill ${st}">${h(a.status||'')}</span>
          ${lab && !lab.received ? '<br><span class="pill danger">răng chưa về</span>' : ''}</td></tr>`;
    }).join('') || '<tr><td colspan="3" class="sub-line">Khách này chưa có lịch hẹn nào.</td></tr>';
    return `<div class="card mb"><div class="card-h"><h2>Lịch hẹn của khách</h2>
      <span class="hint">${sap.length ? sap.length + ' lịch sắp tới' : 'không có lịch sắp tới'}${ds.length > 12 ? ' · hiện 12 lần gần nhất' : ''}</span>
      <span class="spacer"></span>
      <button class="btn small" onclick="Cal.datChoKhach('${c.id}')">${IC.plus} Đặt lịch</button></div>
      <div class="tbl-wrap"><table style="min-width:420px">
        <thead><tr><th>Giờ · ngày</th><th>Nội dung</th><th>Trạng thái</th></tr></thead>
        <tbody>${rows}</tbody></table></div></div>`;
  },
  /* Đặt lịch ngay từ hồ sơ khách: điền sẵn khách này */
  datChoKhach(cid){
    const c = custById(cid); if (!c) return;
    this.form();
    setTimeout(() => {
      const b = document.getElementById('modalBody'); if (!b) return;
      const inp = b.querySelector('#cbApptCust .combo-input');
      if (inp) inp.value = custLabel(c);
      const hid = b.querySelector('[name="customerId"]');
      if (hid) hid.value = c.id;
    }, 0);
  },
  /* Bấm một lịch hẹn trong hồ sơ: mở luôn form sửa lịch đó */
  moTuHoSo(id){
    const a = (db.appointments || []).find(x => x.id === id);
    if (a) App.state.calDate = a.date;
    this.form(id);
  },

  /* Hai lịch hẹn đè lên nhau khi khoảng [giờ, giờ+thời lượng) của chúng giao nhau */
  deNhau(a, b){
    const x = hm2m(a.time), y = hm2m(b.time);
    if (x == null || y == null || a.date !== b.date) return false;
    return x < y + (+b.dur || 30) && y < x + (+a.dur || 30);
  },
  /* Các lịch hẹn đã có đè lên khung này. loc để lọc thêm theo bác sĩ hoặc ghế. */
  trungGio(hen, boQuaId, loc){
    return (db.appointments || []).filter(a =>
      a.id !== boQuaId && a.status !== 'Hủy' && this.deNhau(hen, a) && (!loc || loc(a)));
  },
  moTaHen(a){
    const c = custById(a.customerId), bs = staffById(a.doctorId);
    return a.time + ' — ' + (c ? c.name : '?') + (a.service ? ' (' + a.service + ')' : '')
      + (bs ? ' · ' + bs.name : '') + (a.chair ? ' · ' + a.chair : '');
  },

  save(ev, id){
    ev.preventDefault();
    const d = Object.fromEntries(new FormData(ev.target).entries());
    if (!d.customerId) { App.toast('Hãy chọn khách hàng từ danh sách gợi ý'); return; }
    delete d.customerName;
    d.dur = num(d.dur) || 30;
    /* Một bác sĩ không thể ngồi hai ghế cùng lúc — chặn hẳn, không cho lưu. */
    if (d.doctorId && d.status !== 'Hủy') {
      const dung = this.trungGio(d, id, a => a.doctorId === d.doctorId);
      if (dung.length) {
        const bs = staffById(d.doctorId);
        App.modal('Trùng giờ bác sĩ', `
          <div class="note-block mb" style="border-color:var(--danger)">
            <b>${h(bs ? bs.name : 'Bác sĩ này')}</b> đã có lịch đè lên khung
            <b>${h(d.time)}</b> ngày <b>${fmtD(d.date)}</b> (${d.dur} phút):</div>
          <ul>${dung.map(a => `<li>${h(Cal.moTaHen(a))}</li>`).join('')}</ul>
          <div class="note-block" style="margin-top:10px">Đổi giờ, đổi bác sĩ, hoặc rút ngắn thời lượng rồi lưu lại.</div>
          <div class="form-actions"><button class="btn primary" onclick="App.closeModal()">Đã hiểu</button></div>`);
        return;
      }
    }
    /* Cùng một ghế cũng không kê được hai người — cái này chỉ cảnh báo, vì có thể
       đổi ghế lúc làm thật hoặc ca trước xong sớm. */
    if (d.chair && d.status !== 'Hủy') {
      const ghe = this.trungGio(d, id, a => a.chair === d.chair);
      const X = String.fromCharCode(10);
      if (ghe.length && !confirm(d.chair + ' đang có lịch đè lên khung này:' + X + X
          + ghe.map(a => '• ' + Cal.moTaHen(a)).join(X) + X + X + 'Vẫn lưu?')) return;
    }
    if (id) Object.assign(db.appointments.find(x=>x.id===id), d);
    else db.appointments.push(Object.assign({id:uid()}, d));
    if (d.labOrderId) { const l = db.labs.find(x=>x.id===d.labOrderId); if (l) l.apptId = id || db.appointments[db.appointments.length-1].id; }
    save(); App.closeModal(); App.state.calDate = d.date; App.render(); App.toast('Đã lưu lịch hẹn ✓');
  },
  del(id){
    if (!confirm('Xóa lịch hẹn này?')) return;
    db.appointments = db.appointments.filter(x=>x.id!==id);
    save(); App.closeModal(); App.render(); App.toast('Đã xóa lịch hẹn');
  },
  status(id, st){
    const a = db.appointments.find(x=>x.id===id); a.status = st;
    save(); App.render(); App.toast('→ ' + st);
  },
};

SCREENS.calendar = () => {
  /* Hỏi máy chủ xem còn yêu cầu nào đang chờ, để hiện số lên nút */
  setTimeout(() => DatHen.capNhatDem(), 0);
  const D = App.state.calDate, kieu = App.state.calView || 'ngay';
  const {tu, den, tieuDe} = Cal.khoang(D, kieu);
  const trong = db.appointments.filter(a => a.date >= tu && a.date <= den);

  const dongHen = a => {
    const c = custById(a.customerId); const doc = staffById(a.doctorId);
    const lab = a.labOrderId ? db.labs.find(l=>l.id===a.labOrderId) : null;
    const labWarn = lab && !lab.received ? `<span class="pill danger">Răng chưa về từ lab!</span>` : (lab ? `<span class="pill ok">Hàng lab đã về</span>` : '');
    return `<div class="row-item">
      <span class="time-chip num">${h(a.time)}</span>
      <span class="r-main"><b>${h(c?c.name:'?')}</b><span>${h(a.service)} · ${h(a.chair||'')} · ${h(doc?doc.name:'')}</span>${labWarn?'<span style="display:block;margin-top:3px">'+labWarn+'</span>':''}</span>
      <select onchange="Cal.status('${a.id}',this.value)" style="padding:5px 8px;border:1px solid var(--line);border-radius:7px;background:var(--surface);color:var(--ink);font-size:12.5px">
        ${APPT_STATUS.map(s=>`<option${a.status===s?' selected':''}>${s}</option>`).join('')}</select>
      <button class="btn small" onclick="Cal.form('${a.id}')">Sửa</button>
    </div>`;
  };

  let than = '';
  if (kieu === 'ngay') {
    const rows = trong.sort((a,b)=>a.time<b.time?-1:1).map(dongHen).join('')
      || '<div class="sub-line" style="padding:12px 4px">Không có lịch hẹn ngày này. Bấm "Đặt lịch" để thêm.</div>';
    than = `<div class="card"><div class="card-h"><h2>${WEEKD[new Date(D+'T00:00').getDay()]}, ${fmtD(D)}${AmLich.so(D)}</h2>
      <span class="hint">${trong.length} lịch hẹn</span></div>
      <div class="card-b row-list">${rows}</div></div>`;
  } else if (kieu === 'tuan') {
    /* Mỗi ngày một thẻ, ngày không có hẹn vẫn hiện để thấy chỗ trống mà xếp khách */
    than = Cal.cacNgay(tu, den).map(d => {
      const ds = trong.filter(a => a.date === d).sort((a,b)=>a.time<b.time?-1:1);
      const homNay = d === todayISO();
      return `<div class="card mb"><div class="card-h">
        <h2 style="${homNay?'color:var(--accent-ink)':''}">${WEEKD[new Date(d+'T00:00').getDay()]}, ${fmtD(d)}${AmLich.so(d)}${homNay?' · hôm nay':''}</h2>
        <span class="hint">${ds.length||'không có'} lịch hẹn</span><span class="spacer"></span>
        <button class="btn small" onclick="Cal.setDate('${d}');Cal.doiKieu('ngay')">Mở ngày này</button></div>
        ${ds.length?`<div class="card-b row-list">${ds.map(dongHen).join('')}</div>`:''}</div>`;
    }).join('');
  } else {
    /* Tháng: lưới 7 cột, mỗi ô là một ngày, bấm vào mở ngày đó */
    const dau = new Date(tu + 'T00:00');
    const lui = (dau.getDay() + 6) % 7;                 /* tuần bắt đầu từ thứ Hai */
    const o = [];
    for (let i = 0; i < lui; i++) o.push('');
    Cal.cacNgay(tu, den).forEach(d => o.push(d));
    while (o.length % 7) o.push('');
    than = `<div class="card"><div class="card-h"><h2>${h(tieuDe)}</h2><span class="hint">${trong.length} lịch hẹn cả tháng</span></div>
      <div class="card-b">
        <div class="thang-lich">
          ${['T2','T3','T4','T5','T6','T7','CN'].map(x=>`<div class="thang-dau">${x}</div>`).join('')}
          ${o.map(d => {
            if (!d) return '<div class="thang-o trong"></div>';
            const ds = trong.filter(a => a.date === d);
            const homNay = d === todayISO();
            return `<button class="thang-o${homNay?' hom-nay':''}${ds.length?' co-hen':''}" onclick="Cal.setDate('${d}');Cal.doiKieu('ngay')"
              title="${fmtD(d)} — ${ds.length} lịch hẹn">
              <span class="thang-so num">${+d.slice(8)}${AmLich.so(d, true)}</span>
              ${ds.length?`<span class="thang-dem">${ds.length} hẹn</span>
                <span class="thang-ten">${ds.slice(0,2).map(a=>h((custById(a.customerId)||{}).name||'?').split(' ').slice(-1)[0]).join(', ')}${ds.length>2?'…':''}</span>`:''}
            </button>`;
          }).join('')}
        </div>
      </div></div>`;
  }

  return `
  <div class="page-head"><h1>Lịch hẹn</h1><span class="spacer"></span>
    <button class="btn" onclick="DatHen.moDanhSach()">Đặt hẹn online${
      DatHen._cho ? ` <span class="pill warn">${DatHen._cho}</span>` : ''}</button>
    <button class="btn primary" onclick="Cal.form()">${IC.plus} Đặt lịch</button></div>
  <div class="subtabs">${[['ngay','Ngày'],['tuan','Tuần'],['thang','Tháng']].map(([k,l])=>
    `<button class="subtab ${kieu===k?'active':''}" onclick="Cal.doiKieu('${k}')">${l}</button>`).join('')}</div>
  <div class="date-nav mb">
    <button class="btn small" onclick="Cal.lui()">‹ ${kieu==='ngay'?'Hôm trước':kieu==='tuan'?'Tuần trước':'Tháng trước'}</button>
    <input type="date" value="${D}" onchange="Cal.setDate(this.value)">
    <button class="btn small" onclick="Cal.toi()">${kieu==='ngay'?'Hôm sau':kieu==='tuan'?'Tuần sau':'Tháng sau'} ›</button>
    <button class="btn small" onclick="Cal.setDate('${todayISO()}')">Hôm nay</button>
    ${AmLich.oBat()}
    <span class="spacer"></span><span class="sub-line">${h(tieuDe)} · ${trong.length} lịch hẹn</span>
  </div>
  ${DatHen.bangChoHTML()}
  ${than}
  <div class="legend" style="margin-top:10px"><span><i style="background:var(--ok)"></i>Đã xác nhận</span><span><i style="background:var(--warn)"></i>Chờ xác nhận</span><span><i style="background:var(--info)"></i>Đang điều trị</span></div>`;
};

/* ---------- Điều trị & thanh toán ---------- */
const Treat = {
  trang: 'kham',
  doiTrang(k){ this.trang = k; App.state.rangMo = null; App.state.rangChon = null; App.render(); },
  /* ---------- Kế hoạch điều trị ----------
     Hai nguồn: dịch vụ gắn vào từng răng trên sơ đồ kế hoạch (c.teethKH), và dịch vụ
     không thuộc răng nào — cạo vôi, tẩy trắng, niềng — để riêng ở c.keHoachKhac. */
  keHoachDS(c){
    const kho = c.teethKH || {};
    const theoRang = Object.keys(kho).map(Number)
      .filter(n => !isNaN(n) && kho[n] && kho[n].dichVu).sort((a, b) => a - b)
      .map(n => ({rang: n, dichVu: kho[n].dichVu, chanDoan: kho[n].chanDoan, tt: Tooth.moTa(n, kho[n])}));
    const khac = (c.keHoachKhac || []).map(x => ({id: x.id, dichVu: x.dichVu, chanDoan: x.chanDoan, tt: ''}));
    return theoRang.concat(khac);
  },
  giaCua(ten){
    const dv = (db.services || []).find(x => Combo.norm(x.name || '') === Combo.norm(ten || ''));
    return dv ? (+dv.price || 0) : 0;
  },
  /* Dòng dịch vụ cũ còn ghi trên sơ đồ kế hoạch mà chưa thành dịch vụ chính thức (hồ sơ
     làm từ bản trước). Gom xuống cuối bảng để không biến mất, bấm là chốt giá thành một
     dòng dịch vụ như mọi dòng khác. */
  khChuaChotHTML(c){
    /* "Đã chốt" không chỉ là dòng do chính răng đó sinh ra: một hạng mục gộp nhiều răng
       (cầu răng, hàm tháo lắp) ghi "36, 37" cũng là đã tính tiền cho cả hai răng. */
    const coHM = x => x.rang
      ? !!(Cust.hangMucCua(c, x.rang)
           || (db.treatments || []).some(t => t.customerId === c.id && Tooth.rangCua(t).includes(x.rang)))
      : !!Cust.hangMucKH(c, x.id);
    const ds = this.keHoachDS(c).filter(x => !coHM(x));
    if (!ds.length) return '';
    return `<div class="note-block" style="margin:12px">Còn <b>${ds.length}</b> dịch vụ ghi trên sơ đồ kế hoạch
      nhưng <b>chưa chốt giá</b> nên chưa vào công nợ:
      <div class="form-actions" style="justify-content:flex-start;margin-top:8px">
        ${ds.map(x => `<button class="btn small" onclick="Treat.khChot('${x.rang || ''}','${x.id || ''}')">${
          h(x.dichVu)}${x.rang ? ' · R' + x.rang : ''} → chốt giá</button>`).join('')}
        ${ds.map(x => `<button class="btn small danger" onclick="Treat.khBo('${x.rang || ''}','${x.id || ''}')">Bỏ ${
          x.rang ? 'R' + x.rang : h(x.dichVu)}</button>`).join('')}</div></div>`;
  },
  /* Đưa một dòng kế hoạch cũ thành dịch vụ chính thức: lập dòng theo giá bảng giá rồi
     mở luôn hộp sửa để chốt lại giá và trạng thái. */
  khChot(rang, id){
    const c = custById(App.state.treatCust || App.state.custSel); if (!c) return;
    const n = parseInt(rang, 10);
    const ten = n ? ((c.teethKH || {})[n] || {}).dichVu
                  : ((c.keHoachKhac || []).find(x => x.id === id) || {}).dichVu;
    if (!ten) return;
    const gia = {donGia: this.giaCua(ten), sl: 1, status: 'Báo giá'};
    if (n) Cust.ghiHangMuc(c, {tuRang: String(n)}, ten, Object.assign({}, gia, {tooth: String(n)}), 'Răng ' + n);
    else Cust.ghiHangMuc(c, {tuKH: id}, ten, Object.assign({}, gia, {tooth: ''}), ten);
    save(); App.render();
    const hm = n ? Cust.hangMucRang(c, n, ten) : Cust.hangMucKH(c, id);
    if (hm) setTimeout(() => Treat.itemForm(hm.id), 60);
  },
  khThem(rang){
    const c = custById(App.state.treatCust || App.state.custSel); if (!c) return;
    /* Chẩn đoán không hỏi ở đây nữa — đó là việc của trang Khám, ghi hai chỗ chỉ tổ
       lệch nhau. Ở đây chỉ còn: răng nào, làm gì, bao nhiêu tiền. */
    App.modal('Thêm dịch vụ — ' + c.name, `
    <form class="form-grid" onsubmit="Treat.khThemSave(event)">
      <div class="f full"><label>Chọn răng trên sơ đồ</label>
        ${Tooth.chonSoHTML('rang', {khach: c.id, onchon: 'Treat.khTinhTien()'})}</div>
      <div class="f full"><label>Dịch vụ</label>
        ${Combo.html('cbKHDv', 'dichVu', '', Inv.themTon(Svc.goiY(1)).concat(Inv.goiYBan()), 'Gõ tên dịch vụ hoặc hàng bán, vd: cao voi, vide',
          v => Treat.khChonDV(v), 'Chọn dịch vụ là tự điền giá. Hàng bán lẻ cũng gõ ở đây — chọn xong phần mềm trừ kho luôn.')}</div>
      ${Treat.oLab({})}
      ${Treat.oBaoHanh(false, 'Treat.khTinhTien()')}
      <div class="f"><label>Đơn giá / răng (₫)</label>
        ${Tien.o('donGia', '', 'oninput="Treat.khTinhTien()"')}</div>
      <div class="f"><label>Số lượng</label>
        <input type="number" name="sl" min="1" step="1" value="1" oninput="Treat.khTinhTien()"></div>
      <div class="f"><label>Giảm giá (%)</label>
        <input type="number" name="giamPct" min="0" max="100" step="0.5" placeholder="0" oninput="Treat.khTinhTien()"></div>
      <div class="f"><label>Giảm thêm (₫)</label>
        ${Tien.o('giamTien', '', 'oninput="Treat.khTinhTien()"')}</div>
      <div class="f"><label>Trạng thái</label><select name="tinhTrangDT">
        ${TREAT_STATUS.map(x => `<option${x === 'Báo giá' ? ' selected' : ''}>${x}</option>`).join('')}</select></div>
      <div class="f"><label>&nbsp;</label>
        <div class="note-block" style="margin:0;padding:9px 12px">Thành tiền: <b id="khTien">0 ₫</b></div></div>
      <div class="note-block full">Mặc định là <b>Báo giá</b> — mới nói giá cho khách, chưa tính là đã nhận làm.
        Khi nào <b>ghi diễn biến</b> cho dịch vụ này thì phần mềm tự chuyển sang <b>Đang điều trị</b>.
        <br>Chọn nhiều răng thì <b>mỗi răng được một dòng riêng</b> theo đơn giá trên.
        Không chọn răng nào thì tính cho cả hàm, số lượng lấy theo ô Số lượng.</div>
      <div class="form-actions full">
        <button type="button" class="btn" onclick="App.closeModal()">Hủy</button>
        <button class="btn primary">Thêm dịch vụ</button></div>
    </form>`);
    /* Bấm từ sơ đồ răng sang thì chọn sẵn đúng cái răng đó */
    if (rang) setTimeout(() => {
      const f = document.querySelector('#modalBody form'); if (!f) return;
      const bo = +rang >= 51 ? 'sua' : 'vv';
      const tab = f.querySelector('.subtab[data-bo="' + bo + '"]');
      if (tab) Tooth.doiBoLuoi(tab, bo);
      const b = f.querySelector('.chon-rang[data-n="' + rang + '"]');
      if (b) Tooth.chonSo(b, 'rang');
    }, 60);
  },
  khChonDV(v){
    const f = document.querySelector('#modalBody form'); if (!f) return;
    const dv = (db.services || []).find(x => x.name === v);
    const hb = (typeof Inv !== 'undefined') ? Inv.banTheoTen(v) : null;
    const o = f.querySelector('[name="donGia"]');
    const gia = dv ? (dv.price || 0) : (hb ? (hb.sell || 0) : 0);
    if (o && gia && !num(o.value)) o.value = Tien.dinh(String(gia));
    this.labTheoDV();
    this.khTinhTien();
  },
  khTinhTien(){
    const f = document.querySelector('#modalBody form'); if (!f) return;
    const g = k => (f.querySelector('[name="' + k + '"]') || {}).value;
    const o = document.getElementById('khTien');
    if (o) o.textContent = this.dangBaoHanh(f) ? '0 ₫ (bảo hành, không tính phí)'
      : money(this.thanhTien(num(g('donGia')), +g('sl') || 1, +g('giamPct') || 0, num(g('giamTien'))));
    this.veBhGoc(f);
    this.veLab();
  },
  /* ---------- LAB của dịch vụ phục hình (cố định + tháo lắp) ----------
     Lễ tân chọn lab và loại răng ngay trong form dịch vụ, giá tự lấy từ BẢNG GIÁ CỦA
     LAB ĐÓ (banglab.js, hoặc bản quản lý sửa trong Cài đặt). Ghi vào t.tienLab — tổng
     tiền lab của dòng — là ô mà hoa hồng đã trừ ra trước khi nhân % (xem QT). */
  laPhucHinh(g){ return g === 'Phục hình sứ' || g === 'Phục hình tháo lắp'; },
  /* slCoDinh: form không có ô số lượng thì truyền sẵn */
  oLab(t, slCoDinh){
    const lab = t.tenLab || '', sl = +t.slLab || +t.sl || 1, gia = Math.round((+t.tienLab || 0) / sl);
    const tay = t.slLab && sl !== this.slLabTuDong(lab, t.monLab, +t.sl || 1);
    const dsLab = [...new Set(BangLab.ten().concat(Object.keys(db.giaLabRieng || {}), LABS))];
    return `<div class="f full" id="oLab" data-lab="${h(lab)}" data-mon="${h(t.monLab || '')}" data-sl="${slCoDinh || ''}"
        data-dv="${h((t.name || '').trim())}" data-tay="${tay ? 1 : ''}"
        data-goc="${h(this.khoaLab(lab, t.monLab, t.name))}" data-gocgia="${gia}"
        style="${this.laPhucHinh(t.group) ? '' : 'display:none'}" onchange="Treat.labDoi(event)" oninput="Treat.veLab()">
      <div class="form-grid">
        <div class="f"><label>Lab</label>
          ${Combo.html('cbDVLab', 'tenLab', lab, dsLab, 'Chọn lab làm răng', v => Treat.chonLab(v))}</div>
        <div class="f"><label>Loại răng lab</label>
          ${Combo.html('cbDVMon', 'monLab', t.monLab || '', BangLab.goiY(lab), 'Chọn loại trong bảng giá lab', v => Treat.chonMonLab(v))}</div>
        ${Perm.xemGiaLab() ? `<div class="f"><label>Giá lab / đơn vị (₫)</label>${Tien.o('giaLab', gia || '')}</div>` : Tien.an('giaLab', gia)}
        <div class="f"><label>Số lượng lab</label><input type="number" name="slLab" min="1" step="1" value="${sl}"
          oninput="this.closest('#oLab').dataset.tay = 1"></div>
        <div class="f full"><div class="note-block" id="labTinh" style="margin:0;padding:9px 12px"></div></div>
      </div></div>`;
  },
  /* Răng thì theo số răng; hàm khung, lưới, móc… lab tính theo cái/hàm nên mặc định 1 */
  slLabTuDong(lab, mon, soRang){
    const k = Combo.norm(mon || '');
    const m = k && (BangLab.mon(lab, mon) || GiaLab.ds().find(x => Combo.norm(x.n) === k));
    return m && m.d && m.d !== 'răng' ? 1 : soRang;
  },
  labNhom(f){
    const g = k => (f.querySelector('[name="' + k + '"]') || {}).value || '';
    const ten = (g('name') || g('dichVu')).trim();
    const dv = (db.services || []).find(x => Combo.norm(x.name || '') === Combo.norm(ten));
    return {ten, nhom: dv ? dv.group : g('group')};
  },
  /* Gõ tay (không bấm trong danh sách) thì bắt qua sự kiện change nổi lên khối */
  labDoi(ev){
    const n = ev.target.name, v = (ev.target.value || '').trim();
    if (n === 'tenLab') {
      const r = (Combo.reg.cbDVLab || {}).opts || [];
      this.chonLab(r.find(x => Combo.norm(x) === Combo.norm(v)) || v);
    } else if (n === 'monLab') this.chonMonLab(v);
    else this.veLab();
  },
  /* Đổi dịch vụ: hiện/ẩn khối, dò lại loại răng cho khớp dịch vụ mới */
  labTheoDV(){
    const b = document.getElementById('oLab'), f = b && b.closest('form'); if (!f) return;
    const {ten, nhom} = this.labNhom(f);
    b.style.display = this.laPhucHinh(nhom) ? '' : 'none';
    if (b.dataset.dv !== ten) {
      b.dataset.dv = ten;
      if (f.querySelector('[name="tenLab"]').value) { b.dataset.lab = ''; this.datMonLab(f, ''); this.chonLab(f.querySelector('[name="tenLab"]').value); }
    }
    this.veLab();
  },
  khoaLab(lab, mon, dv){ return [lab, mon, dv].map(x => Combo.norm(String(x || '').trim())).join('|'); },
  datMonLab(f, ten, gia){
    /* Người không thấy giá lab: về lại đúng lab + loại cũ thì trả giá cũ (quản lý có khi
       đã sửa tay), vì họ không thấy để biết giá vừa bị thay */
    const o = document.getElementById('oLab').dataset;
    if (!Perm.xemGiaLab() && +o.gocgia && this.khoaLab(o.lab, ten, o.dv) === o.goc) gia = +o.gocgia;
    f.querySelector('[name="monLab"]').value = ten;
    f.querySelector('[name="giaLab"]').value = gia ? Tien.dinh(String(gia)) : '';
    const b = document.getElementById('oLab'); b.dataset.mon = ten; b.dataset.tay = '';
  },
  chonLab(v){
    const b = document.getElementById('oLab'), f = b && b.closest('form'); if (!f) return;
    if (b.dataset.lab === v) return;      /* chọn xong, rời ô lại báo change lần nữa */
    b.dataset.lab = v;
    Combo.setOpts('cbDVMon', BangLab.goiY(v));
    if (!v) this.datMonLab(f, '');
    else {
      const {ten} = this.labNhom(f);
      const m = BangLab.mon(v, f.querySelector('[name="monLab"]').value) || this.doanMonLab(v, ten);
      if (m) this.datMonLab(f, m.n, m.p);
      else if (BangLab.co(v)) this.datMonLab(f, '');
      else {
        /* Lab chưa có bảng giá riêng: lấy giá lab chung của đúng dịch vụ này */
        const c = GiaLab.ds().find(x => Combo.norm(x.n) === Combo.norm(ten));
        this.datMonLab(f, c ? c.n : '', c ? c.p : 0);
      }
    }
    this.veLab();
  },
  chonMonLab(v){
    const b = document.getElementById('oLab'), f = b && b.closest('form'); if (!f) return;
    if (b.dataset.mon === v) return;
    b.dataset.mon = v;
    const lab = f.querySelector('[name="tenLab"]').value.trim(), m = lab && BangLab.mon(lab, v);
    if (m) this.datMonLab(f, m.n, m.p);
    /* Loại không có trong bảng: quản lý thấy ô giá nên để họ tự sửa; người khác không thấy,
       phải bỏ giá loại trước kẻo nó dính âm thầm sang loại mới */
    else if (!v || !Perm.xemGiaLab()) this.datMonLab(f, v);
    this.veLab();
  },
  /* Chỉ tự chọn khi trong bảng của lab có DUY NHẤT một món khớp tên dịch vụ. Một lab có
     khi năm bảy loại Zirconia giá chênh nhau mấy lần — đoán bừa là sai tiền công. */
  doanMonLab(lab, ten){
    const dung = BangLab.mon(lab, ten); if (dung) return dung;
    const tu = x => Combo.norm(x || '').split(/[^a-z0-9]+/).filter(Boolean);
    const khoa = tu(ten).filter(x => !['rang', 'toan', 'su', 'mat', 'mao', 'boc'].includes(x));
    if (!khoa.length) return null;
    const ds = BangLab.cua(lab).filter(x => { const m = tu(x.n); return khoa.every(k => m.includes(k)); });
    return ds.length === 1 && ds[0].d === 'răng' ? ds[0] : null;
  },
  /* Dòng tính dưới khối lab: tiền lab bao nhiêu, hoa hồng tính trên số nào */
  veLab(){
    const b = document.getElementById('oLab'), f = b && b.closest('form'), o = document.getElementById('labTinh');
    if (!f || !o) return;
    const g = k => (f.querySelector('[name="' + k + '"]') || {}).value || '';
    const gia = num(g('giaLab')), lab = g('tenLab').trim(), {ten, nhom} = this.labNhom(f);
    /* Form Thêm: chọn n răng là n dòng, mỗi dòng số lượng 1 */
    const nRang = f.querySelector('[name="rang"]') ? (g('rang').match(/\d+/g) || []).length : 0;
    const sl = +b.dataset.sl || nRang || +g('sl') || 1;
    const oSl = f.querySelector('[name="slLab"]');
    if (!b.dataset.tay) oSl.value = this.slLabTuDong(lab, g('monLab'), sl);
    const slLab = Math.max(1, +oSl.value || 1);
    if (!gia) {
      o.innerHTML = !lab ? 'Chưa chọn lab — hoa hồng <b>chưa trừ</b> tiền lab.'
        : g('monLab').trim() ? 'Loại này <b>chưa có giá</b> trong bảng của lab — ' + (Perm.xemGiaLab() ? 'gõ giá vào ô Giá lab.' : 'báo quản lý điền giá.')
        : 'Chọn <b>loại răng lab</b> để lấy giá trong bảng của lab.';
      return;
    }
    if (!Perm.xemGiaLab()) {
      const qt = QT.cua({name: ten, group: nhom});
      o.innerHTML = qt && !qt.truLab ? 'Đã có giá lab — quy trình của dịch vụ này đang <b>không trừ</b> tiền lab.'
        : 'Đã có giá lab — app tự trừ trước khi tính hoa hồng.';
      return;
    }
    const tien = gia * slLab;
    let tx = `Tiền lab: <b>${money(tien)}</b>` + (slLab > 1 ? ` <span class="sub-line">(${money(gia)} × ${slLab})</span>` : '');
    const q = QT.cua({name: ten, group: nhom});
    if (q && !q.truLab) tx += ' — quy trình của dịch vụ này đang <b>không trừ</b> tiền lab.';
    else if (f.querySelector('[name="donGia"]')) {
      const pct = +g('giamPct') || 0, giam = num(g('giamTien')), dg = num(g('donGia'));
      const thu = this.dangBaoHanh(f) ? 0 : nRang ? this.thanhTien(dg, 1, pct, giam) * nRang : this.thanhTien(dg, sl, pct, giam);
      tx += ` · Hoa hồng tính trên <b>${money(Math.max(0, thu - tien))}</b> <span class="sub-line">(${money(thu)} − tiền lab)</span>`;
    }
    o.innerHTML = tx;
  },
  /* Trường lab lấy từ form; không chọn gì thì trả null */
  labTuForm(d){
    const slLab = Math.max(1, +d.slLab || 1);
    const o = {tenLab: (d.tenLab || '').trim(), monLab: (d.monLab || '').trim(), slLab, tienLab: num(d.giaLab) * slLab};
    return o.tenLab || o.tienLab ? o : null;
  },
  /* Ô tick "Bảo hành" dùng chung cho hộp Thêm dịch vụ và hộp Sửa dịch vụ */
  oBaoHanh(dang, tinh, w){
    return `<div class="f full"><label class="check-row" style="display:flex;gap:8px;align-items:center;cursor:pointer">
        <input type="checkbox" name="baoHanh" value="1"${dang ? ' checked' : ''}
          onchange="Treat.doiBaoHanh(this);${tinh}" style="width:auto">
        <b>Bảo hành</b> <span class="sub-line">— làm lại theo bảo hành, không tính phí (thành tiền 0 ₫)</span></label>
        <div id="bhGocInfo" data-chon="${w ? '1' : ''}" data-w="${h(w && w.id || '')}" data-goc="${h(w && w.bhGoc || '')}"></div></div>`;
  },
  /* Vùng kế bên ô Bảo hành: lần làm trước trên răng này là ai làm, ngày nào, và tiền công
     sẽ chuyển ra sao. Hộp Sửa có ô chọn (đổi lần trước hoặc "không nối"); hộp Thêm tự nối. */
  veBhGoc(f){
    const o = document.getElementById('bhGocInfo'); if (!o || !f) return;
    if (!this.dangBaoHanh(f)) { o.innerHTML = ''; return; }
    const g = k => (f.querySelector('[name="' + k + '"]') || {}).value || '';
    const sel = f.querySelector('[name="bhGoc"]');
    const giu = sel ? sel.value : o.dataset.goc;
    const cu = o.dataset.w ? db.treatments.find(t => t.id === o.dataset.w) : null;
    const w = Object.assign({}, cu || {}, {
      customerId: (cu && cu.customerId) || App.state.treatCust || App.state.custSel,
      tooth: f.querySelector('[name="tooth"]') ? g('tooth') : g('rang'),
      name: g('name') || g('dichVu') || (cu && cu.name) || '', baoHanh: 1});
    const tenBS = id => { const s = staffById(id); return s ? s.name : 'chưa ghi BS'; };
    const nhan = t => `${t.name || 'Dịch vụ'}${t.tooth ? ' R' + t.tooth : ''} — ${QT.bsLam(t).map(tenBS).join(', ') || 'chưa ghi BS'} · ${fmtD(QT.ngayLam(t))}`;
    const ds = QT.ungVienBaoHanh(w);
    if (!ds.length) {
      o.innerHTML = `<div class="note-block" style="margin:6px 0 0;padding:8px 12px">${Tooth.rangCua(w).length
        ? 'Chưa thấy lần làm trước trên răng này của khách — không chuyển tiền công.'
        : 'Chọn răng để phần mềm tìm lần làm trước.'}</div>`;
      if (sel) sel.value = '';
      return;
    }
    const chon = giu === '-' ? null : (ds.find(t => t.id === giu) || ds[0]);
    const lam = cu ? QT.nguoiBaoHanh(cu) : {s: '', d: '', ds: []};
    let ghiChu = 'Không nối — tiền công lần trước giữ nguyên.';
    if (chon) {
      const bs = QT.bsLam(chon);
      if (lam.s && bs.length === lam.ds.length && bs.every(x => lam.ds.includes(x))) ghiChu = `Cùng bác sĩ (${h(lam.ds.map(tenBS).join(', '))}) làm bảo hành — không đổi gì.`;
      else ghiChu = `Nếu bác sĩ <b>khác</b> ${h(bs.map(tenBS).join(', ') || '')} làm bảo hành: tiền công bác sĩ cũ đã hưởng ở lần trước
        bị <b>trừ</b> và <b>chuyển</b> sang bác sĩ làm bảo hành, tính vào tháng làm bảo hành (xem ở Công đoạn & hoa hồng).
        Cùng bác sĩ thì không đổi gì.`;
    }
    const khoi = `<div class="note-block" style="margin:6px 0 0;padding:8px 12px">
      Lần làm trước: <b>${chon ? h(nhan(chon)) : '—'}</b><br><span class="sub-line">${ghiChu}</span></div>`;
    if (o.dataset.chon === '1') {
      o.innerHTML = `<label style="margin-top:6px">Nối với lần làm trước</label>
        <select name="bhGoc" onchange="Treat.veBhGoc(this.form)">
          ${ds.map(t => `<option value="${h(t.id)}"${chon && chon.id === t.id ? ' selected' : ''}>${h(nhan(t))}</option>`).join('')}
          <option value="-"${!chon ? ' selected' : ''}>Không nối (không chuyển tiền công)</option></select>${khoi}`;
    } else o.innerHTML = khoi;
  },
  dangBaoHanh(f){ const o = f && f.querySelector('[name="baoHanh"]'); return !!(o && o.checked); },
  /* Tick bảo hành thì khoá mấy ô tiền lại cho khỏi gõ nhầm; bỏ tick thì mở ra */
  doiBaoHanh(cb){
    const f = cb.form; if (!f) return;
    ['donGia', 'giamPct', 'giamTien'].forEach(k => {
      const o = f.querySelector('[name="' + k + '"]'); if (!o) return;
      o.disabled = cb.checked;
      o.style.opacity = cb.checked ? '.5' : '';
    });
  },
  khThemSave(ev){
    ev.preventDefault();
    const c = custById(App.state.treatCust || App.state.custSel); if (!c) return;
    const d = Object.fromEntries(new FormData(ev.target).entries());
    const ten = (d.dichVu || '').trim();
    if (!ten) { App.toast('Chưa chọn dịch vụ'); return; }
    const ds = String(d.rang || '').split(/[^0-9]+/).map(x => parseInt(x, 10)).filter(x => x > 0);

    /* HÀNG BÁN gõ ngay trong ô Dịch vụ: kiểm kho TRƯỚC khi ghi gì cả. Ghi hạng mục rồi
       mới phát hiện thiếu hàng thì trên phiếu có món mà trong kho không có, lệch sổ. */
    const hb = (typeof Inv !== 'undefined') ? Inv.banTheoTen(ten) : null;
    const slBan = Math.max(1, +d.sl || 1);
    if (hb) {
      if (Inv.chanXuat('bán hàng trừ kho')) return;
      if (ds.length) { App.toast(hb.name + ' là hàng bán lẻ — đừng gắn vào răng, bỏ chọn răng rồi thêm lại'); return; }
      const {thieu} = Inv.chiaLo(hb.name, slBan);
      if (thieu) { App.toast('Kho chỉ còn ' + (slBan - thieu) + ' ' + (hb.unit||'') + ' ' + hb.name + ' — không bán được ' + slBan); return; }
    }
    const gia = {donGia: num(d.donGia), sl: +d.sl || 1, giamPct: +d.giamPct || 0,
                 giamTien: num(d.giamTien), status: d.tinhTrangDT || 'Báo giá', baoHanh: d.baoHanh === '1'};
    const lab = this.labTuForm(d) || {};
    Object.assign(gia, lab);
    if (ds.length) {
      /* Gắn vào răng thì lấy sẵn tình trạng bên sơ đồ khám làm nền, giống khi bấm vào
         răng. Chẩn đoán ghi bên trang Khám nên ở đây giữ nguyên, không đụng tới. */
      c.teethKH = c.teethKH || {};
      ds.forEach((n, i) => {
        /* Tiền lab chia đều cho từng răng (lẻ dồn răng đầu). Dồn cả hàm khung vào một răng
           thì vượt giá răng đó, phần vượt không được trừ — hoa hồng tính dư. */
        const cb = Math.floor((lab.tienLab || 0) / ds.length);
        const labR = lab.tenLab || lab.tienLab
          ? {slLab: 1, tienLab: i ? cb : lab.tienLab - cb * (ds.length - 1)} : {};
        const nen = c.teethKH[n] || Object.assign({}, (c.teeth || {})[n] || {s: 'ok', mat: []});
        /* Răng đã có dịch vụ thì giữ tên cũ làm "cờ" kế hoạch — dịch vụ mới là một dòng
           riêng bên dưới, không đè lên dòng cũ (một răng làm được nhiều dịch vụ). */
        c.teethKH[n] = Object.assign({}, nen, {dichVu: nen.dichVu || ten});
        /* Mỗi răng một dòng, số lượng 1 — đơn giá trong ô là giá của MỘT răng */
        Cust.ghiHangMuc(c, {tuRang: String(n)}, ten,
          Object.assign({}, gia, labR, {tooth: String(n), sl: 1}), 'Răng ' + n);
      });
    } else {
      c.keHoachKhac = c.keHoachKhac || [];
      const kh = {id: uid(), dichVu: ten, chanDoan: ''};
      c.keHoachKhac.push(kh);
      Cust.ghiHangMuc(c, {tuKH: kh.id}, ten, Object.assign({}, gia, {tooth: ''}), ten);
    }
    /* Trừ kho ngay lúc thêm: hàng đã đưa cho khách rồi. Tiền thì đi đường cũ — hạng
       mục này vào phiếu thu như mọi dịch vụ khác, nên KHÔNG lập phiếu thu ở đây, lập
       nữa là tính tiền hai lần. Ghi nhật ký kho để sổ Kiểm kê hàng bán vẫn đủ cột. */
    if (hb) {
      const {ra} = Inv.chiaLo(hb.name, slBan);
      ra.forEach(x => { x.lo.stock = Math.max(0, (+x.lo.stock || 0) - x.qty); });
      const donGia = num(d.donGia) || hb.sell || 0;
      Inv.ghiNhatKy({name: hb.name, unit: hb.unit, qty: slBan, sign: -1, reason: BAN_CHO_KHACH,
        date: todayISO(), lots: ra.map(x => ({expiry: x.lo.expiry || '', qty: x.qty})),
        customerId: c.id, gia: donGia, tien: donGia * slBan, tuDichVu: 1});
    }

    save(); App.closeModal(); App.render();
    App.toast(hb ? ('Đã thêm ' + hb.name + ' × ' + slBan + ' — đã trừ kho, còn '
                    + (Inv.nhomCua(hb.name) || {tong:0}).tong + ' ' + (hb.unit||''))
                 : ('Đã thêm dịch vụ ✓' + (ds.length > 1 ? ' (' + ds.length + ' răng)' : '')));
  },
  khBo(rang, id){
    const c = custById(App.state.treatCust || App.state.custSel); if (!c) return;
    const n = parseInt(rang, 10);
    const ten = n ? ((c.teethKH || {})[n] || {}).dichVu
                  : ((c.keHoachKhac || []).find(x => x.id === id) || {}).dichVu;
    if (!confirm('Bỏ "' + (ten || '') + '" khỏi kế hoạch?\n\nHạng mục điều trị đã lập thì không bị đụng tới.')) return;
    if (n) {
      /* Chỉ gỡ phần kế hoạch, giữ nguyên tình trạng răng đã ghi */
      if (c.teethKH && c.teethKH[n]) { c.teethKH[n].dichVu = ''; c.teethKH[n].chanDoan = ''; }
      /* Gỡ luôn hạng mục do răng này sinh ra, y như dòng của cả hàm — bỏ khỏi kế
         hoạch mà hạng mục còn nằm đó thì công nợ vẫn tính tiền dịch vụ vừa bỏ. */
      Cust.ghiHangMuc(c, {tuRang: String(n)}, '', {}, 'Răng ' + n);
    } else {
      Cust.ghiHangMuc(c, {tuKH: id}, '', {}, ten || 'Mục này');
      c.keHoachKhac = (c.keHoachKhac || []).filter(x => x.id !== id);
    }
    save(); App.render(); App.toast('Đã bớt khỏi kế hoạch');
  },
  setCust(id){ App.chonKhach(id); App.render(); },
  onCustPick(v){
    const c = khachTuNhan(v);
    if (c) Treat.setCust(c.id);
  },
  /* ================= Sơ đồ tiến trình điều trị =================
     Cùng một bộ răng, nhưng ở tab Điều trị thì màu răng nói về TIẾN ĐỘ chứ không
     phải bệnh lý: răng nào chưa làm, đang làm, đã xong. Bấm vào răng là đổi được
     trạng thái ngay, không phải mở từng hạng mục. */
  rangCua(t){ return Tooth.rangCua(t); },
  /* Mỗi răng đang ở đâu trong tiến trình — răng có nhiều hạng mục thì lấy cái
     "trễ" nhất, vì răng chỉ xong khi mọi việc trên nó đã xong. */
  tienDoRang(cid){
    const m = {};
    const bac = {'Báo giá': 0, 'Chưa điều trị': 1, 'Đang điều trị': 2, 'Hoàn tất': 3};
    db.treatments.filter(t => t.customerId === cid).forEach(t => {
      this.rangCua(t).forEach(n => {
        if (!m[n] || bac[t.status] < bac[m[n]]) m[n] = t.status;
      });
    });
    return m;
  },
  mucCuaRang(cid, n){
    return db.treatments.filter(t => t.customerId === cid && this.rangCua(t).indexOf(+n) >= 0);
  },
  soDoHTML(c){
    const td = this.tienDoRang(c.id);
    const chon = App.state.rangTri || null;
    const hang = ds => ds.map(n => {
      const st = td[n];
      const lop = st === 'Hoàn tất' ? 'tt-xong' : st === 'Đang điều trị' ? 'tt-dang'
                : st === 'Chưa điều trị' ? 'tt-chua' : st === 'Báo giá' ? 'tt-bao' : '';
      const muc = st ? this.mucCuaRang(c.id, n) : [];
      const mo = muc.length ? muc.map(t => t.name).join(', ') + ' — ' + st : 'chưa có dịch vụ nào';
      return `<button class="tooth ${lop} ${(chon||[]).includes(n)?'dang-chon':''}"
        onclick="Treat.rangClick(${n})" title="Răng ${n}: ${h(mo)}">
        <span class="tooth-svg">${Tooth.svg(n, (c.teethST||c.teeth||{})[n])}${Tooth.deLen(n, (c.teethST||c.teeth||{})[n])}</span>
        <span class="tooth-no num">${n}</span></button>`;
    }).join('');
    const dem = {};
    Object.values(td).forEach(x => dem[x] = (dem[x] || 0) + 1);
    return `<div style="margin-bottom:8px">${Tooth.tickHamHTML('rangTri', 'vv')}</div>
      <div class="arch" style="margin-bottom:10px">${hang(TEETH_UP.slice(0,8))}<span class="gap-mid"></span>${hang(TEETH_UP.slice(8))}</div>
      <div class="arch">${hang(TEETH_DN.slice(0,8))}<span class="gap-mid"></span>${hang(TEETH_DN.slice(8))}</div>
      <div class="legend" style="margin-top:12px">
        ${TIEN_DO.map(([t, k]) => `<span><i class="lg-${k}"></i>${t}${dem[t]?' ('+dem[t]+')':''}</span>`).join('')}
        <span><i class="lg-mutedp"></i>Báo giá${dem['Báo giá']?' ('+dem['Báo giá']+')':''}</span>
      </div>`;
  },
  batChonNhieu(){
    App.state.rangTri = App.state.rangTri ? null : [];
    App.render();
  },
  rangClick(n){
    const cid = App.state.treatCust;
    if (App.state.rangTri) {
      const ds = App.state.rangTri;
      const i = ds.indexOf(n);
      if (i >= 0) ds.splice(i, 1); else ds.push(n);
      App.render(); return;
    }
    const c = custById(cid);
    const muc = this.mucCuaRang(cid, n);
    const kh = (c.teethKH || {})[n];
    App.modal('Răng ' + n + ' — tiến trình điều trị', `
      ${muc.length ? `<div class="card mb"><div class="card-h"><h2>${muc.length} dịch vụ trên răng ${n}</h2></div>
        <div class="card-b">${muc.map(t => `<div class="ho-so-file">
          <div class="hsf-than"><div class="hsf-dau"><b>${h(t.name)}</b>
            <span class="pill ${trangThaiMau(t.status)}">${h(t.status)}</span></div>
            <div class="hsf-mo">${money(t.price)}${t.tooth?' · R'+h(t.tooth):''}
              ${(staffById(t.doctorId)||{}).name ? ' · '+h((staffById(t.doctorId)||{}).name) : ''}</div>
            <div class="form-actions" style="justify-content:flex-start;margin-top:8px">
              ${TIEN_DO.map(([tt, k]) => `<button class="btn small ${t.status===tt?'primary':''}"
                onclick="Treat.datTrangThai('${t.id}','${tt}')">${tt}</button>`).join('')}</div>
          </div>
          <div class="hsf-nut"><button class="btn small" onclick="Treat.itemForm('${t.id}')">Sửa</button></div>
        </div>`).join('')}</div></div>`
        : `<div class="note-block mb">Răng ${n} chưa có dịch vụ nào trong tiến trình điều trị.
            ${kh && kh.dichVu ? `Sơ đồ kế hoạch đang ghi: <b>${h(kh.dichVu)}</b>.` : ''}</div>`}
      <div class="form-actions">
        <button class="btn primary" onclick="Treat.themChoRang('${n}')">${IC.plus} Thêm dịch vụ cho răng ${n}</button>
        <span class="spacer"></span>
        <button class="btn" onclick="App.closeModal()">Đóng</button></div>`);
  },
  datTrangThai(id, tt){
    const t = db.treatments.find(x => x.id === id); if (!t) return;
    t.status = tt;
    /* Xong việc thì ghi luôn ngày, để sơ đồ "Sau điều trị" và báo cáo có mốc đúng */
    if (tt === 'Hoàn tất' && !t.date) t.date = todayISO();
    save(); App.render();
    App.toast('Răng ' + (t.tooth || '') + ': ' + t.name + ' → ' + tt);
    const n = this.rangCua(t)[0];
    if (n) this.rangClick(n);
  },
  /* dichVu: điền sẵn luôn tên dịch vụ, dùng khi đưa một dòng kế hoạch thành hạng mục */
  themChoRang(rang, dichVu){
    App.closeModal();
    setTimeout(() => {
      this.itemForm();
      const f = document.querySelector('#modalBody form');
      if (!f) return;
      const o = f.querySelector('[name="tooth"]');
      if (o) o.value = rang;
      if (dichVu) {
        const d = f.querySelector('[name="name"]');
        /* onServicePick mới là chỗ điền đơn giá và nhóm dịch vụ — gán thẳng .value
           thì không có sự kiện nào chạy, nên giá để trống và người ta phải tự gõ lại. */
        if (d) { d.value = dichVu; Treat.onServicePick(dichVu, d); }
      }
      if (typeof Treat.tinhLai === 'function') Treat.tinhLai();
    }, 60);
  },
  /* Đổi trạng thái hàng loạt cho những răng đang chọn */
  nhieuRangForm(){
    const ds = (App.state.rangTri || []).slice().sort((a,b)=>a-b);
    if (!ds.length) { App.toast('Chưa chọn răng nào'); return; }
    const cid = App.state.treatCust;
    const muc = [...new Set(ds.flatMap(n => this.mucCuaRang(cid, n).map(t => t.id)))]
      .map(id => db.treatments.find(t => t.id === id));
    App.modal('Tiến trình cho ' + ds.length + ' răng', `
      <div class="note-block mb">Đang chọn: <b>${ds.map(n=>'R'+n).join(', ')}</b>.
        ${muc.length ? `Có <b>${muc.length}</b> dịch vụ nằm trên những răng này.`
                     : 'Chưa dịch vụ nào nằm trên những răng này — bấm "Thêm dịch vụ" để lập một hạng mục chung.'}</div>
      ${muc.length ? `<div class="f full"><label>Đổi trạng thái cả ${muc.length} dịch vụ thành</label>
        <div class="form-actions" style="justify-content:flex-start">
          ${TIEN_DO.map(([tt]) => `<button class="btn" onclick="Treat.datNhieu('${tt}')">${tt}</button>`).join('')}
        </div></div>
        <div class="card mb"><div class="card-b">${muc.map(t => `<div class="alert-line">
          <span class="alert-ico ${trangThaiMau(t.status)==='ok'?'info':'warn'}">•</span>
          <div>${h(t.name)} <span class="sub-line">R${h(t.tooth)}</span>
            <span class="pill ${trangThaiMau(t.status)}">${h(t.status)}</span></div></div>`).join('')}</div></div>` : ''}
      <div class="form-actions">
        <button class="btn primary" onclick="Treat.themChoRang('${ds.join(', ')}')">${IC.plus} Thêm dịch vụ cho ${ds.length} răng</button>
        <span class="spacer"></span>
        <button class="btn" onclick="App.closeModal()">Đóng</button></div>`);
  },
  datNhieu(tt){
    const ds = (App.state.rangTri || []);
    const cid = App.state.treatCust;
    const ids = [...new Set(ds.flatMap(n => this.mucCuaRang(cid, n).map(t => t.id)))];
    ids.forEach(id => {
      const t = db.treatments.find(x => x.id === id); if (!t) return;
      t.status = tt;
      if (tt === 'Hoàn tất' && !t.date) t.date = todayISO();
    });
    save(); App.closeModal(); App.render();
    App.toast('Đã đặt ' + ids.length + ' dịch vụ thành "' + tt + '" ✓');
  },

  itemForm(id){
    /* Mới thêm thì mặc định "Báo giá" — mới nói giá cho khách thôi. Ghi diễn biến cho
       dịch vụ nào là dịch vụ đó tự nhảy sang "Đang điều trị". */
    const t = id ? db.treatments.find(x=>x.id===id) : {status:'Báo giá', date:todayISO()};
    App.modal(id?'Sửa dịch vụ':'Thêm dịch vụ', `
    <form class="form-grid" onsubmit="Treat.itemSave(event,'${id||''}')">
      <div class="f full"><label>Dịch vụ</label>
        ${Combo.html('cbService','name', (db.services.find(s=>s.id===t.serviceId)||{}).name || t.name || '',
          Svc.goiY(1),
          'Gõ tên dịch vụ, vd: implant, tram, cao voi', Treat.onServicePick,
          'Gõ không dấu cũng ra. Dịch vụ mới thì cứ gõ rồi tự điền giá.')}
        <div class="combo-hint">Sửa tên, loại hoặc giá dịch vụ trong
          <b>Cài đặt → Bảng giá dịch vụ</b>.</div></div>
      <input type="hidden" name="group" value="${h(t.group||'')}">
      <div class="f full" id="oKieuHam"${QT.laThaoLap(t) ? '' : ' style="display:none"'}><label>Kiểu tháo lắp</label>
        ${QT.chonKieuHam(t, '', 'kieuHam')}
        <div class="combo-hint">Mỗi kiểu có <b>công đoạn và hoa hồng khác nhau</b>. Vá hàm, đệm hàm, gắn lại răng rơi, thêm móc, lưới, ron, mắc cài thì chọn <b>Sửa hàm tháo lắp</b>.</div></div>
      <div class="f full"><label>Răng / vị trí</label>
        ${Tooth.chonSoHTML('tooth', {giaTri: t.tooth || '', khach: App.state.treatCust, onchon: 'Treat.tinhLai()'})}
        <div class="combo-hint">Ghi nhiều răng thì <b>số lượng tự đếm theo số răng</b>. Ghi kiểu "2 hàm" thì số lượng để 1.</div></div>
      ${Treat.oLab(t)}
      ${Treat.oBaoHanh(!!t.baoHanh, 'Treat.tinhLai()', t)}
      <div class="f"><label>Đơn giá / răng (₫)</label>${Tien.o('donGia', t.donGia != null ? t.donGia : t.price, 'required oninput="Treat.tinhLai()"' + (t.baoHanh ? ' disabled style="opacity:.5"' : ''))}</div>
      <div class="f"><label>Số lượng</label><input type="number" name="sl" min="1" step="1" value="${t.sl||1}" oninput="Treat.tinhLai()"></div>
      <div class="f"><label>Giảm giá (%)</label><input type="number" name="giamPct" min="0" max="100" step="0.5" value="${t.giamPct||''}" placeholder="0" oninput="Treat.tinhLai()"${t.baoHanh ? ' disabled style="opacity:.5"' : ''}></div>
      <div class="f"><label>Giảm thêm (₫)</label>${Tien.o('giamTien', t.giamTien, 'oninput="Treat.tinhLai()"' + (t.baoHanh ? ' disabled style="opacity:.5"' : ''))}</div>
      <div class="f full"><div class="note-block" id="thanhTien"></div></div>
      <div class="f"><label>Trạng thái</label><select name="status">${TREAT_STATUS.map(s=>`<option${t.status===s?' selected':''}>${s}</option>`).join('')}</select></div>
      <div class="form-actions full">
        ${id?`<button type="button" class="btn danger" onclick="Treat.itemDel('${id}')">Xóa</button>
        <button type="button" class="btn" onclick="QT.ghi('${id}')">Công đoạn & hoa hồng</button><span class="spacer"></span>`:''}
        <span id="moTinh" style="display:none"></span>
        <button type="button" class="btn" onclick="App.closeModal()">Hủy</button><button class="btn primary">Lưu</button></div>
    </form>`);
    if (t.baoHanh) setTimeout(() => Treat.veBhGoc(document.querySelector('#modalBody form')), 0);
    setTimeout(() => Treat.veLab(), 0);
  },
  onServicePick(v, inp){
    const s = db.services.find(x => x.name === v); if (!s) return;
    const f = inp.form;
    const dg = f.querySelector('[name=donGia]'), grp = f.querySelector('[name=group]');
    if (dg && !num(dg.value)) dg.value = Tien.dinh(String(s.price || 0));
    if (grp) grp.value = s.group;
    const kh = document.getElementById('oKieuHam');
    if (kh) {
      kh.style.display = s.group === 'Phục hình tháo lắp' ? '' : 'none';
      /* Tên dịch vụ nói rõ thì chọn sẵn cho đúng */
      const o = kh.querySelector('select'), k = QT.kieuHamTheoTen(s.name);
      if (o && k) o.value = k;
      /* Vừa chọn phụ kiện rồi đổi sang hàm chưa rõ kiểu: đừng để dính kiểu phụ kiện */
      else if (o && o.value === 'qt_suaham') o.value = 'qt_tlban';
    }
    Treat.labTheoDV();
    Treat.tinhLai();
  },
  /* Đếm số răng từ ô "Răng": "36, 37, 46" -> 3. Ghi kiểu "2 hàm" thì coi như 1. */
  demRang(v){
    const ds = String(v||'').split(/[,;/]+/).map(x => x.trim()).filter(Boolean)
      .filter(x => /^R?\d{1,2}$/i.test(x));
    return ds.length;
  },
  /* Thành tiền = đơn giá × số lượng − giảm %, − giảm tiền */
  thanhTien(donGia, sl, pct, tien){
    const goc = (+donGia || 0) * (+sl || 1);
    const sauPct = goc - goc * (Math.min(100, Math.max(0, +pct || 0)) / 100);
    return Math.max(0, Math.round(sauPct - (+tien || 0)));
  },
  tinhLai(){
    const f = document.querySelector('#modalBody form'); if (!f) return;
    const g = n => (f.querySelector('[name="' + n + '"]') || {}).value;
    const oSl = f.querySelector('[name="sl"]');
    const demR = this.demRang(g('tooth'));
    if (demR && oSl && +oSl.value !== demR) oSl.value = demR;   /* số lượng đi theo số răng */
    const donGia = num(g('donGia')), sl = +(oSl ? oSl.value : 1) || 1;
    const pct = +g('giamPct') || 0, tien = num(g('giamTien'));
    const goc = donGia * sl, tt = this.thanhTien(donGia, sl, pct, tien);
    const o = document.getElementById('thanhTien');
    this.veBhGoc(f);
    this.veLab();
    if (o && this.dangBaoHanh(f)) { o.innerHTML = 'Thành tiền: <b style="font-size:15px">0 ₫</b> <span class="sub-line">(bảo hành, không tính phí)</span>'; return; }
    if (o) o.innerHTML = `Thành tiền: <b style="font-size:15px">${money(tt)}</b>`
      + (goc !== tt ? ` <span class="sub-line">(${money(donGia)} × ${sl} = ${money(goc)}, giảm ${money(goc - tt)})</span>`
                    : (sl > 1 ? ` <span class="sub-line">(${money(donGia)} × ${sl} răng)</span>` : ''));
  },

  itemSave(ev, id){
    ev.preventDefault();
    const d = Object.fromEntries(new FormData(ev.target).entries());
    d.name = (d.name || '').trim();
    const s = db.services.find(x => x.name === d.name);
    d.serviceId = s ? s.id : '';
    d.donGia = num(d.donGia);
    d.sl = Math.max(1, +d.sl || this.demRang(d.tooth) || 1);
    d.giamPct = Math.min(100, Math.max(0, +d.giamPct || 0));
    d.giamTien = num(d.giamTien);
    /* Bảo hành: không tính phí, mọi ô tiền về 0 (ô bị khoá nên không có trong FormData) */
    d.baoHanh = d.baoHanh === '1' ? 1 : 0;
    if (d.baoHanh) { d.donGia = 0; d.giamPct = 0; d.giamTien = 0; }
    /* bhGoc: lần làm trước được nối (để chuyển tiền công BS); bỏ tick bảo hành thì xoá nối */
    d.bhGoc = d.baoHanh ? (d.bhGoc || '') : '';
    /* price là THÀNH TIỀN — mọi chỗ khác (công nợ, hoa hồng, phiếu thu) đều đọc ô này */
    d.price = this.thanhTien(d.donGia, d.sl, d.giamPct, d.giamTien);
    d.name = d.name || 'Dịch vụ'; d.group = s ? s.group : (d.group || 'Khác');
    const kieuHam = d.kieuHam; delete d.kieuHam;
    const cuT = id ? db.treatments.find(x => x.id === id) : null, gLab = num(d.giaLab);
    delete d.giaLab;
    if (this.laPhucHinh(d.group)) {
      /* Không đổi giá lẫn số lượng thì giữ nguyên số cũ: có thể quản lý đã sửa tay tổng
         tiền lab ở hộp Công đoạn, chia ra rồi nhân lại sẽ lệch lẻ. */
      d.slLab = Math.max(1, +d.slLab || 1);
      const slCu = cuT ? (+cuT.slLab || +cuT.sl || 1) : 0, tCu = cuT ? (+cuT.tienLab || 0) : 0;
      d.tienLab = cuT && slCu === d.slLab && Math.round(tCu / slCu) === gLab ? tCu : gLab * d.slLab;
    } else {
      delete d.tenLab; delete d.monLab; delete d.slLab;
      if (cuT && this.laPhucHinh(cuT.group)) { d.tenLab = ''; d.monLab = ''; d.tienLab = 0; }
    }
    let t;
    if (id) { t = db.treatments.find(x=>x.id===id); Object.assign(t, d); }
    else { t = Object.assign({id:uid(), customerId:App.state.treatCust, date:todayISO()}, d); db.treatments.push(t); }
    if (d.group === 'Phục hình tháo lắp' && kieuHam) QT.datKieuHam(t, kieuHam);
    save(); App.closeModal(); App.render(); App.toast('Đã lưu dịch vụ ✓');
  },
  itemDel(id){
    if (!confirm('Xóa dịch vụ này?')) return;
    db.treatments = db.treatments.filter(x=>x.id!==id);
    save(); App.closeModal(); App.render(); App.toast('Đã xóa');
  },
  /* Số tiền của một hạng mục còn thiếu bao nhiêu */
  conThieu(t){
    return Math.max(0, (+t.price || 0) - (typeof QT !== 'undefined' ? QT.daThu(t) : 0));
  },
  payForm(){
    const c = custById(App.state.treatCust);
    const debt = custDebt(c);
    /* Nội dung phiếu thu lấy thẳng từ hạng mục đã nhập: tick món nào thu món đó.
       Khỏi gõ tay tên dịch vụ, và phần mềm biết chính xác tiền này trả cho hạng mục
       nào nên chia hoa hồng đúng người, không phải đoán theo nhóm. */
    const muc = (db.treatments || []).filter(t => t.customerId === c.id && t.status !== 'Báo giá'
      && Treat.conThieu(t) > 0);
    App.modal('Thu tiền — ' + c.name, `
    <form class="form-grid" onsubmit="Treat.paySave(event)">
      ${muc.length ? `<div class="f full"><label>Thu cho dịch vụ nào</label>
        <div class="check-list" id="dsMucThu">${muc.map(t => `<label>
          <input type="checkbox" name="muc" value="${t.id}" checked onchange="Treat.doiMucThu()">
          ${h(t.name)}${t.tooth ? ' · R' + h(t.tooth) : ''}
          <span class="sub-line">còn ${money(Treat.conThieu(t))}${
            QT.daThu(t) ? ' / đã trả ' + money(QT.daThu(t)) : ''}</span></label>`).join('')}</div>
        <div class="combo-hint">Bỏ tick món nào thì tiền và nội dung tự trừ món đó ra.</div></div>`
       : `<div class="note-block full">Khách không còn hạng mục nào chưa thu đủ — cứ gõ nội dung tự do bên dưới.</div>`}
      <div class="f full"><label>Nội dung</label>
        <input name="desc" required placeholder="Vd: Trả góp đợt 2 — bọc sứ R36"
               value="${h(muc.map(t => t.name + (t.tooth ? ' R' + t.tooth : '')).join(', '))}">
        <div class="combo-hint">Điền sẵn theo mấy món đã tick — sửa hoặc gõ thêm thoải mái.</div></div>
      <div class="f"><label>Ngày lập phiếu</label>
        <input type="date" name="date" value="${todayISO()}" required>
        <div class="combo-hint">Mặc định là hôm nay. Thu tiền hôm trước mà nay mới nhập thì <b>sửa lại cho đúng ngày</b> —
          ghi sai ngày là doanh thu lệch với sổ tiền.</div></div>
      ${muc.length ? `<div class="f"><label>Giảm trên tổng bill (%)</label>
        <input type="number" name="giamTongPct" min="0" max="100" step="0.5" placeholder="0" oninput="Treat.doiMucThu()"></div>
      <div class="f"><label>Giảm trên tổng bill (₫)</label>${Tien.o('giamTong', '', 'oninput="Treat.doiMucThu()"')}</div>
      <div class="f full"><div class="note-block" id="giamTongNote" style="display:none"></div>
        <div class="combo-hint">Giảm cho cả bill thì nhập ở đây — phần mềm tự chia số giảm cho các món đã tick
          <b>theo tỷ lệ số tiền còn thiếu của từng món</b> (ghi vào ô "Giảm thêm" của món đó), nên hoa hồng
          từng ca tính đúng. Giảm riêng một món thì vẫn sửa ở chính dịch vụ đó.</div></div>` : ''}
      <div class="f"><label>Số tiền (₫)</label>${Tien.o('amount', debt, 'required')}</div>
      <div class="f"><label>Hình thức</label><select name="method">${PAY_METHODS.map(m=>`<option>${m}</option>`).join('')}</select></div>
      <div class="f"><label>Bác sĩ thực hiện</label><select name="doctorId">${db.staff.filter(s=>(s.role||'').includes('Bác sĩ') && s.active!==false&&!laDemo(s)).map(s=>`<option value="${s.id}">${h(s.name)}</option>`).join('')}</select></div>
      <div class="f"><label>Người thu tiền</label><select name="staffId">
        ${db.staff.filter(s=>s.active!==false&&!laDemo(s)).map(s=>{const me=Att.myStaff();
          return `<option value="${s.id}"${me&&me.id===s.id?' selected':''}>${h(s.name)}${s.role?' · '+h(s.role):''}</option>`;}).join('')}</select></div>
      <div class="note-block full">Công nợ hiện tại của khách: <b>${money(debt)}</b>. Phiếu thu sẽ vào sổ quỹ và bảng hoa hồng tự động.</div>
      <div class="form-actions full"><button type="button" class="btn" onclick="App.closeModal()">Hủy</button><button class="btn primary">Lập phiếu thu</button></div>
    </form>`);
  },
  /* Tick / bỏ tick một món thì nội dung và số tiền chạy theo */
  doiMucThu(){
    const f = document.querySelector('#modalBody form'); if (!f) return;
    const ids = [...f.querySelectorAll('[name="muc"]:checked')].map(x => x.value);
    const ds = ids.map(id => (db.treatments || []).find(t => t.id === id)).filter(Boolean);
    const o = f.querySelector('[name="desc"]'), a = f.querySelector('[name="amount"]');
    if (o) o.value = ds.map(t => t.name + (t.tooth ? ' R' + t.tooth : '')).join(', ');
    const tong = ds.reduce((s, t) => s + this.conThieu(t), 0);
    const giam = this.giamTongTinh(f, tong);
    if (a) a.value = Tien.dinh(String(tong - giam));
    const n = document.getElementById('giamTongNote');
    if (n) {
      n.style.display = giam ? '' : 'none';
      n.innerHTML = giam ? `Còn phải thu ${money(tong)} − giảm <b>${money(giam)}</b>
        (${Math.round(giam / tong * 1000) / 10}%) = <b>${money(tong - giam)}</b>` : '';
    }
  },
  /* Số tiền giảm trên tổng bill = % × tổng còn thiếu của các món đã tick + số tiền
     giảm thêm; không bao giờ vượt quá tổng đó. */
  giamTongTinh(f, tong){
    const g = n => (f.querySelector('[name="' + n + '"]') || {}).value;
    const pct = Math.min(100, Math.max(0, +g('giamTongPct') || 0));
    return Math.min(tong, Math.max(0, Math.round(tong * pct / 100) + num(g('giamTong'))));
  },
  /* Chia số giảm cho từng món theo tỷ lệ số còn thiếu. Ghi vào giamTien của món nên
     hoa hồng (đọc % giảm của từng ca) và mọi báo cáo tự đúng. Món cuối gánh phần lẻ
     do làm tròn. Trả về danh sách [món, số giảm] để báo lại cho người thu. */
  chiaGiamTong(ds, giam){
    const tong = ds.reduce((s, t) => s + this.conThieu(t), 0);
    if (!giam || !tong) return [];
    let con = giam;
    return ds.map((t, i) => {
      const thieu = this.conThieu(t);
      const phan = i === ds.length - 1 ? Math.min(con, thieu) : Math.min(thieu, Math.round(giam * thieu / tong));
      con -= phan;
      if (!phan) return null;
      /* Món nhập từ dữ liệu cũ không có đơn giá: ô Đơn giá trong form sửa lấy luôn
         Thành tiền làm đơn giá — trừ thẳng vào price là lần sau mở ra bị giảm hai lần.
         Nên chốt đơn giá gốc trước khi giảm. */
      if (t.donGia == null) {
        const sl = +t.sl || 1;
        if (+t.price % sl === 0) { t.donGia = +t.price / sl; t.sl = sl; }
        else { t.donGia = +t.price; t.sl = 1; }
      }
      t.giamTien = (num(t.giamTien) || 0) + phan;
      t.price = Math.max(0, (+t.price || 0) - phan);
      return [t, phan];
    }).filter(Boolean);
  },
  paySave(ev){
    ev.preventDefault();
    const f = ev.target;
    const d = Object.fromEntries(new FormData(f).entries());
    const me = Att.myStaff();
    const ids = [...f.querySelectorAll('[name="muc"]:checked')].map(x => x.value);
    /* Nhóm dịch vụ suy ra từ chính mấy món đã tick — món nào nhiều tiền nhất thì lấy
       nhóm của món đó. Bảng lương theo nhóm và việc rải tiền đều đọc ô này. */
    let nhom = '';
    if (ids.length) {
      const tong = {};
      ids.forEach(id => {
        const t = (db.treatments || []).find(x => x.id === id); if (!t) return;
        tong[t.group || 'Khác'] = (tong[t.group || 'Khác'] || 0) + this.conThieu(t);
      });
      nhom = Object.keys(tong).sort((a, b) => tong[b] - tong[a])[0] || '';
    }
    /* Ngày lập sửa được nhưng không cho ghi vào tương lai — phiếu thu ngày mai là
       tiền chưa có, báo cáo nào đọc cũng sai. */
    let ngay = d.date || todayISO();
    if (ngay > todayISO()) { ngay = todayISO(); App.toast('Không lập phiếu thu cho ngày tương lai — đã để về hôm nay'); }
    /* Giảm trên tổng bill: chia vào từng món đã tick TRƯỚC khi lập phiếu */
    const dsTick = ids.map(id => (db.treatments || []).find(t => t.id === id)).filter(Boolean);
    const tongTick = dsTick.reduce((s, t) => s + this.conThieu(t), 0);
    const giamTong = this.giamTongTinh(f, tongTick);
    if (!ids.length && (num(d.giamTong) || +d.giamTongPct)) { App.toast('Giảm trên tổng bill phải tick ít nhất một dịch vụ'); return; }
    const chia = this.chiaGiamTong(dsTick, giamTong);
    const r = {id:uid(), no:'PT-'+(db.seq.receipt++), date:ngay, customerId:App.state.treatCust, desc:d.desc, method:d.method, amount:num(d.amount), staffId:d.staffId || (me?me.id:''), doctorId:d.doctorId, group:nhom, mucIds: ids, invoice:null, lapBoi:(me?me.id:''), lapLuc:new Date().toISOString()};
    if (giamTong) r.giamTong = giamTong;
    db.receipts.push(r);
    save(); App.closeModal(); App.render();
    App.toast('Đã lập ' + r.no + ' ✓' + (chia.length ? ' · đã giảm ' + money(giamTong) + ' cho ' + chia.length + ' dịch vụ' : ''));
    /* Lập xong mở luôn cửa sổ in khổ A5 — khách còn ngồi đó, khỏi phải tìm nút In */
    Treat.printReceipt(r.id);
  },
  /* ---------- Sửa một phiếu thu đã lập ----------
     Phiếu thu là chứng từ tiền: sửa được nhưng mọi lần sửa đều để lại vết trong Nhật
     ký lưu vết (ai, lúc nào, trường nào, từ giá trị nào sang giá trị nào) và in ngay
     trên phiếu. Không có nút sửa thì gõ nhầm một con số là sai vĩnh viễn — còn sửa
     lén thì không ai đối chiếu được với sổ tiền. */
  phieuSua(rid){
    if (!Perm.can('thu')) { App.toast('Bạn không có quyền sửa phiếu thu'); return; }
    const r = db.receipts.find(x => x.id === rid); if (!r) { App.toast('Không tìm thấy phiếu thu'); return; }
    const c = custById(r.customerId);
    const khoa = (typeof HD !== 'undefined' && HD.khoa(r));
    App.modal('Sửa phiếu thu ' + (r.no || ''), `
    <form class="form-grid" onsubmit="Treat.phieuLuu(event,'${rid}')">
      <div class="note-block full">Phiếu của <b>${h(c ? c.name : '(khách đã xóa)')}</b> ·
        lập ngày <b>${fmtD(r.date)}</b> · số tiền hiện tại <b>${money(r.amount)}</b>.
        ${khoa ? '<br>' + HD.khoaChu(r) : ''}
        ${r.old ? '<br><span class="pill mutedp">Phiếu nhập từ sổ giấy cũ</span>' : ''}</div>
      <div class="f"><label>Ngày lập phiếu</label><input type="date" name="date" value="${h(r.date||'')}" required></div>
      <div class="f"><label>Số tiền (₫)</label>${khoa ? `<input value="${money(r.amount)}" readonly>` : Tien.o('amount', r.amount, 'required')}</div>
      <div class="f full"><label>Nội dung</label><input name="desc" required value="${h(r.desc||'')}"></div>
      <div class="f"><label>Hình thức</label><select name="method">
        ${PAY_METHODS.map(m=>`<option${r.method===m?' selected':''}>${m}</option>`).join('')}</select></div>
      <div class="f"><label>Người thu tiền</label><select name="staffId">
        <option value="">— chưa ghi —</option>
        ${db.staff.filter(s=>s.active!==false&&!laDemo(s)).map(s=>`<option value="${s.id}"${r.staffId===s.id?' selected':''}>${h(s.name)}</option>`).join('')}</select></div>
      <div class="f full"><label>Lý do sửa</label>
        <input name="lyDoSua" required placeholder="Vd: gõ nhầm số tiền, nhập bù phiếu ngày 14/11"
               value="${h(r.lyDoSua||'')}">
        <div class="combo-hint">Bắt buộc ghi — lý do này vào nhật ký lưu vết cùng với tên người sửa và giờ sửa.</div></div>
      <div class="f full"><div class="check-row">
        <label><input type="checkbox" name="old"${r.old?' checked':''}> Phiếu <b>sổ cũ</b> — tiền đã thu trước khi dùng phần mềm</label></div>
        <div class="combo-hint">Tick thì phiếu này <b>không trừ vào công nợ</b> (số nợ mang sang đã là số còn lại
          sau lần thu đó) và được tách riêng trong báo cáo để đối chiếu với sổ tiền.</div></div>
      <div class="note-block full">Lần sửa này được ghi vào <b>Nhật ký lưu vết</b>: ai sửa, sửa lúc nào,
        trường nào đổi từ giá trị cũ sang giá trị mới. Nhật ký chỉ thêm, không xóa hay sửa được.</div>
      <div class="form-actions full">
        ${khoa ? '' : r.huy
          ? `<button type="button" class="btn" onclick="Treat.phieuBoHuy('${rid}')">Bỏ đánh dấu hủy</button>`
          : `<button type="button" class="btn danger" onclick="Treat.phieuHuy('${rid}')">Đánh dấu hủy phiếu</button>`}
        <span class="spacer"></span>
        <button type="button" class="btn" onclick="App.closeModal()">Đóng</button>
        <button class="btn primary">Lưu thay đổi</button></div>
    </form>`);
  },
  /* Đánh dấu hủy chứ KHÔNG xóa: phiếu vẫn nằm trong sổ, gạch ngang, kèm người hủy,
     giờ hủy và lý do. Xóa hẳn thì tháng sau soát sổ không ai biết đã có phiếu đó. */
  phieuHuy(rid){
    if (!Perm.can('thu')) { App.toast('Bạn không có quyền hủy phiếu thu'); return; }
    const r = db.receipts.find(x => x.id === rid); if (!r) return;
    if (typeof HD !== 'undefined' && HD.khoa(r)) { App.toast(HD.choKy(r) ? 'Phiếu đang có hoá đơn nháp chờ ký — xoá nháp trên web SInvoice rồi bấm Bỏ nháp trước'
      : 'Phiếu đã xuất hoá đơn điện tử — không huỷ được, xử lý trên web SInvoice'); return; }
    const f = document.querySelector('#modalBody form');
    const lyDo = ((f && (f.querySelector('[name="lyDoSua"]')||{}).value) || '').trim();
    if (!lyDo) { App.toast('Ghi lý do vào ô "Lý do sửa" trước khi hủy phiếu'); return; }
    if (!confirm('Đánh dấu HỦY phiếu ' + (r.no || '') + ' — ' + money(r.amount) + '?\n\n'
      + 'Phiếu vẫn nằm trong danh sách nhưng không còn tính vào doanh thu, công nợ và hoa hồng.\n'
      + 'Lý do: ' + lyDo
      + (r.invoice ? '\n\nPHIẾU NÀY ĐÃ PHÁT HÀNH HĐĐT ' + r.invoice.no + ' — hóa đơn phải xử lý riêng theo quy định thuế.' : ''))) return;
    const me = Att.myStaff();
    Object.assign(r, {huy: 1, lyDoSua: lyDo,
      huyBoi: (me ? me.name : (Cloud.who ? Cloud.who() : '')) || '', huyLuc: new Date().toISOString(), _up: Date.now()});
    save(); App.closeModal(); App.render();
    App.toast('Đã đánh dấu hủy phiếu ' + (r.no || '') + ' — đã ghi vào nhật ký lưu vết');
  },
  phieuBoHuy(rid){
    if (!Perm.can('thu')) { App.toast('Bạn không có quyền sửa phiếu thu'); return; }
    const r = db.receipts.find(x => x.id === rid); if (!r) return;
    if (!confirm('Bỏ đánh dấu hủy cho phiếu ' + (r.no || '') + '?\n\nPhiếu sẽ tính lại vào doanh thu và công nợ.')) return;
    const me = Att.myStaff();
    delete r.huy; delete r.huyBoi; delete r.huyLuc;
    r.suaBoi = (me ? me.name : (Cloud.who ? Cloud.who() : '')) || '';
    r.suaLuc = new Date().toISOString(); r._up = Date.now();
    save(); App.closeModal(); App.render();
    App.toast('Đã bỏ đánh dấu hủy — phiếu tính lại vào doanh thu');
  },
  phieuLuu(ev, rid){
    ev.preventDefault();
    const r = db.receipts.find(x => x.id === rid); if (!r) return;
    const d = Object.fromEntries(new FormData(ev.target).entries());
    const me = Att.myStaff();
    let ngay = d.date || r.date;
    if (ngay > todayISO()) { ngay = todayISO(); App.toast('Không ghi phiếu thu cho ngày tương lai — đã để về hôm nay'); }
    /* So bản trước với bản sau trên cùng một dạng — r.old là true/không có, đem so
       thẳng với ô tick thì lần nào cũng báo "đã đổi". */
    const chuan = x => [x.date, x.amount, x.desc, x.method, x.staffId, !!x.old].join('|');
    const truoc = chuan(r);
    if (d.old) r.old = true; else delete r.old;
    const khoa = (typeof HD !== 'undefined' && HD.khoa(r));
    Object.assign(r, {date: ngay, amount: khoa ? r.amount : num(d.amount), desc: d.desc, method: d.method,
      staffId: d.staffId, lyDoSua: (d.lyDoSua || '').trim(),
      suaBoi: (me ? me.name : (Cloud.who ? Cloud.who() : '')) || '', suaLuc: new Date().toISOString(), _up: Date.now()});
    /* Không phải gọi Vet thêm: Vet.quet() chạy ngay trong save(), tự so bản cũ với bản
       mới và ghi đủ ai / lúc nào / trường nào / từ giá trị nào sang giá trị nào — kể cả
       ô Lý do sửa, vì nó cũng là một trường của phiếu. */
    const doi = truoc !== chuan(r);
    save();
    App.closeModal(); App.render();
    App.toast(doi ? 'Đã sửa phiếu thu ✓ — đã ghi vào nhật ký lưu vết' : 'Không có gì thay đổi');
  },
  /* Xuất hoá đơn điện tử Viettel — xem hoadon.js */
  invoice(rid){ if (typeof HD !== 'undefined') HD.mo(rid); },
  printReceipt(rid){
    const r = db.receipts.find(x=>x.id===rid); if (!r) { App.toast('Không tìm thấy phiếu thu'); return; }
    const c = custById(r.customerId);
    const thu = staffById(r.staffId) || staffById(r.doctorId);
    const conNo = c ? custDebt(c) : 0;
    const ngay = new Date(r.date + 'T00:00');
    App.print(`
    <div class="p-head">
      <div><b>${h(db.clinic.name)}</b><br>${h(db.clinic.legal||'')}<br>${h(db.clinic.addr)}${db.clinic.phone?'<br>ĐT: '+h(db.clinic.phone):''}</div>
      <div style="text-align:right">Số: <b>${h(r.no)}</b><br>Ngày ${ngay.getDate()} tháng ${ngay.getMonth()+1} năm ${ngay.getFullYear()}</div>
    </div>
    <h1>PHIẾU THU</h1>
    ${r.huy ? `<div style="border:2px solid #b3261e;color:#b3261e;text-align:center;font-weight:700;
      padding:8px;margin:0 0 10px;letter-spacing:2px">PHIẾU ĐÃ HỦY — KHÔNG CÓ GIÁ TRỊ THANH TOÁN</div>` : ''}
    <table class="no-border">
      <tr><td style="width:34%">Họ tên người nộp tiền:</td><td><b>${h(c?c.name:'')}</b>${c&&c.code?' — '+h(c.code):''}</td></tr>
      ${c&&c.phone?`<tr><td>Điện thoại:</td><td>${h(c.phone)}</td></tr>`:''}
      ${c&&fullAddr(c)?`<tr><td>Địa chỉ:</td><td>${h(fullAddr(c))}</td></tr>`:''}
      <tr><td>Lý do nộp:</td><td>${h(r.desc)}</td></tr>
      ${r.giamTong ? `<tr><td>Đã giảm trên tổng bill:</td><td>${money(r.giamTong)}</td></tr>` : ''}
      <tr><td>Số tiền:</td><td><b style="font-size:15px">${money(r.amount)}</b></td></tr>
      <tr><td>Bằng chữ:</td><td><i>${h(docTien(r.amount))}</i></td></tr>
      <tr><td>Hình thức thanh toán:</td><td>${h(r.method)}</td></tr>
      <tr><td>Còn lại sau phiếu này:</td><td><b>${money(conNo)}</b>${conNo?'':' <i>(đã thanh toán đủ)</i>'}</td></tr>
      ${r.invoice && typeof HD !== 'undefined' && HD.that(r.invoice)?`<tr><td>Hóa đơn điện tử:</td><td>${h(r.invoice.no)} — mã tra cứu ${h(r.invoice.code)}</td></tr>`:''}
      ${r.suaLuc?`<tr><td>Đã sửa:</td><td>${h(r.suaBoi||'')} · ${h((() => {
        /* suaLuc là giờ UTC — in thẳng ra là lệch bảy tiếng so với giờ người ta sửa */
        const d = new Date(r.suaLuc), p = n => String(n).padStart(2,'0');
        return isNaN(d) ? r.suaLuc : p(d.getDate())+'/'+p(d.getMonth()+1)+'/'+d.getFullYear()+' '+p(d.getHours())+':'+p(d.getMinutes());
      })())}${r.lyDoSua?' — '+h(r.lyDoSua):''}</td></tr>`:''}
      ${r.huy?`<tr><td>Hủy bởi:</td><td>${h(r.huyBoi||'')}${r.huyLuc?' · '+h(fmtD(r.huyLuc.slice(0,10))):''}${
        r.lyDoSua?' — '+h(r.lyDoSua):''}</td></tr>`:''}
    </table>
    <div class="sign">
      <div><b>Người nộp tiền</b><br>(Ký, ghi rõ họ tên)<br><br><br><br></div>
      <div><b>Người thu tiền</b><br>(Ký, ghi rõ họ tên)<br><br><br>${h(thu?thu.name:'')}</div>
    </div>`, 'A5');
  },
  /* ---------- Kê đơn thuốc điện tử ----------
     Toàn bộ phần chuẩn 808/QĐ-BYT nằm ở donthuoc.js. Giữ đúng bốn tên cũ làm lối vào
     để các chỗ gọi trong màn điều trị không phải sửa theo. */
  rxForm(){ DT.form(); },
  rxSave(ev){ DT.save(ev); },
  rxSend(id){ DT.gui(id); },
  printRx(id){ DT.inDon(id); },
};

/* ---------- Kết quả từ Cơ sở Chẩn đoán hình ảnh ----------
   Trang cdha.html (dùng chung tài khoản, chung Supabase) ghi kết quả chụp vào các dòng
   tbl='cdha' của bảng records. Phần mềm nha khoa CHỈ ĐỌC những dòng này (Sync.pull
   chép vào db.cdhaKQ) và không bao giờ đẩy ngược lên — nên không có chuyện hai bên ghi
   đè nhau. Bác sĩ chỉ định chụp bằng cách thêm dịch vụ nhóm "Chẩn đoán hình ảnh"; để
   trạng thái "Báo giá" thì khoản đó không tính vào nợ ở phòng khám, vì cơ sở CĐHA
   là đơn vị thu tiền chụp. */
const CDHA = {
  TT: {cho:'Chờ chụp', chup:'Đang chụp', doc:'Chờ đọc KQ', xong:'Đã trả KQ', huy:'Huỷ'},
  MAU: {cho:'warn', chup:'info', doc:'info', xong:'ok', huy:'danger'},
  ds(){ return db.cdhaKQ || []; },
  cua(t){ return this.ds().find(x => x.treatmentId === t.id) || null; },
  dong(k){
    return `<br><span class="pill ${this.MAU[k.status]||'mutedp'}" title="Cơ sở CĐHA">CĐHA: ${h(this.TT[k.status]||k.status)}</span>`
      + (k.conclusion ? `<br><span class="sub-line">KL: ${h(k.conclusion)}</span>` : '');
  },
  the(cid){
    const ds = this.ds().filter(x => x.customerId === cid && x.status !== 'huy')
      .sort((a, b) => String(b.date).localeCompare(String(a.date)));
    if (!ds.length) return '';
    return `<div class="card mb"><div class="card-h"><h2>Kết quả chẩn đoán hình ảnh</h2>
      <span class="hint">do Cơ sở CĐHA Hoàng Bách – Thời Đại ghi · chỉ xem</span><span class="spacer"></span>
      <a class="btn small" href="cdha.html">Mở trang CĐHA</a></div>
      <div class="tbl-wrap"><table><thead><tr><th>Ngày</th><th>Kỹ thuật</th><th>Kết luận</th><th>Trạng thái</th></tr></thead><tbody>
      ${ds.map(k => `<tr><td class="num">${fmtD(k.date)}<br><span class="sub-line num">${h(k.code||'')}</span></td>
        <td>${h((k.items||[]).map(i => i.name).join(', '))}${k.region ? '<br><span class="sub-line">' + h(k.region) + '</span>' : ''}</td>
        <td>${k.conclusion ? h(k.conclusion) : '<span class="sub-line">chưa có</span>'}${k.technician ? '<br><span class="sub-line">KTV: ' + h(k.technician) + '</span>' : ''}</td>
        <td><span class="pill ${this.MAU[k.status]||'mutedp'}">${h(this.TT[k.status]||k.status)}</span></td></tr>`).join('')}
      </tbody></table></div></div>`;
  },
};

SCREENS.treatment = () => {
  const cid = App.state.treatCust || App.state.custSel || (db.customers[0] && db.customers[0].id);
  App.chonKhach(cid);
  const c = custById(cid);
  if (!c) return '<div class="page-head"><h1>Điều trị & thanh toán</h1><div class="sub">Chưa có khách hàng — thêm ở tab Khách hàng.</div></div>';
  const items = db.treatments.filter(t=>t.customerId===cid);
  /* Trừ "Báo giá" ra, mọi trạng thái khác đều là tiền phải thu. Và phải bỏ qua phiếu
     thu nhập từ sổ giấy cũ y như custDebt() — số nợ mang sang đã là số CÒN LẠI sau
     những lần thu đó, trừ thêm lần nữa là trang này báo nợ ít hơn mọi trang khác. */
  const total = items.filter(t=>t.status!=='Báo giá').reduce((s,t)=>s+t.price,0);
  const paid = db.receipts.filter(r=>r.customerId===cid && !r.old && ptSong(r)).reduce((s,r)=>s+r.amount,0);
  const debt = Math.max(0, total - paid);
  const recs = db.receipts.filter(r=>r.customerId===cid).sort((a,b)=>a.date<b.date?1:-1);
  const rxs = db.rx.filter(r=>r.customerId===cid).sort((a,b)=>a.date<b.date?1:-1);

  const itemRows = items.map(t => {
    const st = trangThaiMau(t.status);
    const phu = staffById(t.assistantId);
    const q = QT.cua(t), xong = QT.demXong(q, t);
    const kq = CDHA.cua(t);
    return `<tr class="clickable" onclick="Treat.itemForm('${t.id}')"><td><b>${h(t.name)}</b>${t.baoHanh ? ' <span class="pill" style="background:#fdecc8;color:#8a5a00">Bảo hành</span>' : ''}<br><span class="sub-line">${h(t.group)}${t.tenLab && Treat.laPhucHinh(t.group) ? ` · Lab: ${h(t.tenLab)}${+t.tienLab && Perm.xemGiaLab() ? ' (' + money(t.tienLab) + ')' : ''}` : ''}</span>${kq ? CDHA.dong(kq) : ''}</td>
    <td class="num">${h(t.tooth||'—')}</td>
    <td>${(() => {
      /* Ai làm thì lấy từ công đoạn đã ghi — form hạng mục không còn hỏi bác sĩ nữa.
         Hạng mục cũ đã gán tay thì vẫn hiện tên đó. */
      const ds = [...new Set((t.cd || []).flatMap(x => QT.nguoiCua(x).map(p => (staffById(p.s) || {}).name)).filter(Boolean))];
      if (ds.length) return h(ds.join(', '));
      const bs = (staffById(t.doctorId) || {}).name;
      return bs ? h(bs) + (phu ? `<br><span class="sub-line">phụ: ${h(phu.name)}</span>` : '') : '<span class="sub-line">—</span>';
    })()}</td>
    <td><span class="pill ${st}">${t.status}</span></td>
    <td class="r num">${money(t.price)}${(t.sl>1||t.giamPct||t.giamTien)?`<br><span class="sub-line">${money(t.donGia!=null?t.donGia:t.price)}${t.sl>1?' × '+t.sl:''}${(t.giamPct||t.giamTien)?' · giảm'+(t.giamPct?' '+t.giamPct+'%':'')+(t.giamTien?' '+money(t.giamTien):''):''}</span>`:''}</td>
    <td onclick="event.stopPropagation()">${q
      ? `<button class="btn small" onclick="QT.ghi('${t.id}')">Công đoạn ${xong}/${QT.buocThuong(q).length}</button>`
      : '<span class="sub-line">—</span>'}</td></tr>`;
  }).join('') || '<tr><td colspan="6" class="sub-line">Chưa có dịch vụ nào — bấm "Thêm dịch vụ".</td></tr>';

  const recRows = recs.map(r => `<tr${ptSong(r) ? '' : ' style="opacity:.55"'}><td class="num"${
      ptSong(r) ? '' : ' style="text-decoration:line-through"'}>${fmtD(r.date)}<br><span class="sub-line num">${h(r.no)}</span></td>
    <td><span${ptSong(r) ? '' : ' style="text-decoration:line-through"'}>${h(r.desc)}</span>${
      ptSong(r) ? '' : ` <span class="pill danger">ĐÃ HỦY</span><br><span class="sub-line">✕ ${h(r.huyBoi||'')} hủy ${
        h(fmtD((r.huyLuc||'').slice(0,10)))}${r.lyDoSua ? ' — ' + h(r.lyDoSua) : ''}</span>`}
      <br><span class="sub-line">${h(r.method)} · ${h(r.group||'')}</span>${
      r.old ? ' <span class="pill mutedp">sổ cũ</span>' : ''}${
      (r.suaLuc && ptSong(r)) ? `<br><span class="sub-line">✎ ${h(r.suaBoi||'')} sửa ${h(fmtD(r.suaLuc.slice(0,10)))}${
        r.lyDoSua ? ' — ' + h(r.lyDoSua) : ''}</span>` : ''}</td>
    <td class="r num" style="font-weight:600">${money(r.amount)}</td>
    <td>${typeof HD !== 'undefined' ? HD.o(r) : ''}</td>
    <td style="white-space:nowrap">${Perm.can('thu') ? `<button class="btn small" onclick="Treat.phieuSua('${r.id}')">Sửa</button> ` : ''}
      <button class="btn small" onclick="Treat.printReceipt('${r.id}')">${IC.print} In</button></td></tr>`).join('') || '<tr><td colspan="5" class="sub-line">Chưa có phiếu thu.</td></tr>';

  /* Đơn cũ (bản mô phỏng trước đây) ghi thuốc là drug/qty/use, đơn mới theo chuẩn 808
     ghi ten/sl/cachDung. Đọc cả hai để đơn cũ không hiện trống trơn. */
  const rxBlocks = rxs.map(r => {
    const thieu = (typeof DT !== 'undefined') ? DT.thieu(r).length : 0;
    return `
    <div class="rx mb"><div class="rx-head">
      <div><b>Đơn ngày ${fmtD(r.date)}</b> · ${h((staffById(r.doctorId)||{}).name||'')}${
        r.loai && r.loai !== 'c' ? ' · <span class="pill warn">' + h((DT.LOAI||{})[r.loai]||'') + '</span>' : ''}
        ${r.code ? '<br><span class="rx-code num">' + h(r.code) + '</span>' : ''}</div>
      <span>${r.status==='sent'
        ? `<span class="pill ok">Đã liên thông</span>`
        : `${r.lt && r.lt.tt==='cho' ? '<span class="pill warn" title="'+h(r.lt.msg||'')+'">Chờ gửi lại</span> '
            : r.lt && r.lt.tt==='loi' ? '<span class="pill danger" title="'+h((r.lt.loi||[]).join('; ')||r.lt.msg||'')+'">Bị từ chối</span> ' : ''}<button class="btn small ${thieu?'':'primary'}" onclick="Treat.rxSend('${r.id}')">${
            thieu ? 'Còn thiếu ' + thieu + ' chỗ' : r.lt ? 'Gửi lại' : 'Soát & gửi đơn quốc gia'}</button>`}
        <button class="btn small" onclick="Treat.printRx('${r.id}')">${IC.print} In</button></span></div>
      <div class="tbl-wrap"><table style="min-width:520px"><thead><tr><th>Thuốc</th><th>SL</th><th>Cách dùng</th></tr></thead>
      <tbody>${(r.items||[]).map(it=>`<tr>
        <td><b>${h(it.ten||it.drug||'')}</b>${it.hoatChat?'<br><span class="sub-line">'+h(it.hoatChat)+'</span>':''}</td>
        <td class="num">${h(String(it.sl||it.qty||''))} ${h(it.dv||'')}</td>
        <td>${h(it.cachDung||it.use||'')}</td></tr>`).join('')}</tbody></table></div></div>`;
  }).join('') || '<span class="sub-line">Chưa có đơn thuốc.</span>';

  const trang = Treat.trang || 'kham';
  const soHM = items.length, soXong = items.filter(t => t.status === 'Hoàn tất').length;
  const TRANG = [
    ['kham',    '1. Khám'],
    ['dichvu',  '2. Dịch vụ & điều trị' + (soHM ? ' (' + soXong + '/' + soHM + ')' : '')],
    ['thutien', '3. Thu tiền' + (debt ? ' · nợ ' + money(debt) : '')],
    ['hen',     '4. Hẹn lần sau'],
  ];
  const dauTrang = `<div class="subtabs">${TRANG.map(([k, l]) =>
    `<button class="subtab ${trang === k ? 'active' : ''}" onclick="Treat.doiTrang('${k}')">${h(l)}</button>`).join('')}</div>`;

  /* Trang 1 gom đúng ba việc liền nhau của một lần khám: ghi tình trạng răng,
     chốt chẩn đoán, rồi vạch dịch vụ sẽ làm. Trước đây ba việc này nằm ở tab
     Khách hàng còn hạng mục nằm ở đây, nên khám xong phải nhảy qua lại hai tab. */
  if (trang === 'kham') return `
  <div class="page-head"><h1>Điều trị</h1><span class="spacer"></span>
    <span style="min-width:300px;flex:2;max-width:620px">${Combo.html('cbTreatCust','treatCust', custLabel(c), custOptions(),
      'Đổi khách: gõ tên, SĐT hoặc mã KH', Treat.onCustPick)}</span>
    <div class="sub">${h(c.name)} · ${h(c.code||'')}${c.allergy?' · ⚕ '+h(c.allergy):''}</div></div>
  ${dauTrang}
  ${Cust.soDoCardHTML(c)}
  ${/* Khối "Chẩn đoán" đã chuyển sang tab Bệnh án điện tử — đó là mục của hồ sơ bệnh
        án, không phải việc ghi hằng ngày ở ghế. Chẩn đoán cho từng răng vẫn ghi ngay
        trên sơ đồ phía trên, và ô chẩn đoán khi thêm dịch vụ vẫn còn. */''}
  ${/* Dịch vụ đã dọn hẳn sang trang 2 — trang này chỉ còn khám và chẩn đoán, khỏi phải
        ghi cùng một dịch vụ ở hai chỗ. */''}
  ${/* Chỉ còn cái nút. Dòng chữ giải thích bỏ đi: nó nằm ngay trên cái nút nói đúng
        việc nó làm, đọc một lần là biết, để mãi chỉ tốn một khoảng màn hình ở cuối
        trang mà ngày nào cũng phải cuộn qua. Số dịch vụ đang có đưa lên chính cái
        nút, chỗ mắt nhìn tới. */''}
  <div class="card"><div class="card-b" style="display:flex;justify-content:flex-end">
    <button class="btn primary" onclick="Treat.doiTrang('dichvu')">Sang dịch vụ &amp; điều trị${(() => {
      const n = Treat.keHoachDS(c).length; return n ? ` (${n})` : ''; })()} →</button>
  </div></div>`;

  const dau = `
  <div class="page-head"><h1>Điều trị & thanh toán</h1><span class="spacer"></span>
    <span style="min-width:300px;flex:2;max-width:620px">${Combo.html('cbTreatCust','treatCust', custLabel(c), custOptions(),
      'Đổi khách: gõ tên, SĐT hoặc mã KH', Treat.onCustPick)}</span>
    <button class="btn primary" onclick="Treat.payForm()">Thu tiền</button></div>
  ${dauTrang}
  <div class="card mb"><div class="card-b" style="display:flex;gap:18px;flex-wrap:wrap;align-items:center">
    <div style="flex:1;min-width:200px">
      <b style="font-size:15px">${h(c.name)}</b> <span class="sub-line">· ${h(c.code||'')}</span><br>
      <span class="sub-line">${h(c.phone||'chưa có SĐT')} · ${fmtD(c.dob)||'chưa có ngày sinh'} · ${h(fullAddr(c)||'chưa có địa chỉ')}</span>
      ${c.allergy?`<br><span class="pill danger">⚕ ${h(c.allergy)}</span>`:''}
    </div>
    <button class="btn small" onclick="Cust.moHoSo('${c.id}')">Xem hồ sơ đầy đủ →</button>
  </div></div>
`;

  /* Trang 2: những dịch vụ đã lên kế hoạch, sửa thêm bớt ở đây, rồi tiến trình
     điều trị bám theo đúng những dịch vụ đó. */
  if (trang === 'dichvu') return dau + `
  ${/* Một bảng duy nhất: "kế hoạch" và "hạng mục" trước đây là hai thẻ nói về cùng
        một thứ, ghi một dịch vụ phải nhìn hai chỗ. */''}
  <div class="card mb"><div class="card-h"><h2>Dịch vụ</h2>
    <span class="hint">giá, trạng thái và công đoạn của từng dịch vụ · bấm vào dòng để sửa</span><span class="spacer"></span>
    <button class="btn small primary" onclick="Treat.khThem()">${IC.plus} Thêm dịch vụ</button></div>
    <div class="tbl-wrap"><table><thead><tr><th>Dịch vụ</th><th>Răng</th><th>Bác sĩ · người phụ</th><th>Trạng thái</th><th class="r">Đơn giá</th><th>Công đoạn</th></tr></thead><tbody>${itemRows}</tbody></table></div>
    ${Treat.khChuaChotHTML(c)}</div>
  ${CDHA.the(cid)}
  <div class="card mb"><div class="card-h"><h2>Sơ đồ tiến trình điều trị</h2>
    <span class="hint">bấm vào răng để đổi trạng thái · màu răng nói về tiến độ, không phải bệnh lý</span>
    <span class="spacer"></span>
    <button class="btn small ${App.state.rangTri?'primary':''}" onclick="Treat.batChonNhieu()">
      ${App.state.rangTri ? 'Xong chọn nhiều răng' : 'Chọn nhiều răng'}</button></div>
    <div class="card-b">
      ${App.state.rangTri ? `<div class="note-block mb" style="border-color:var(--accent)">
        Đang <b>chọn nhiều răng</b> — bấm vào từng răng để chọn hoặc bỏ chọn.
        Đã chọn <b>${App.state.rangTri.length} răng</b>${App.state.rangTri.length?': '+App.state.rangTri.slice().sort((a,b)=>a-b).map(n=>'R'+n).join(', '):''}.
        <div class="form-actions" style="justify-content:flex-start;margin-top:8px">
          <button class="btn small primary" ${App.state.rangTri.length?'':'disabled'} onclick="Treat.nhieuRangForm()">Đặt tiến trình cho ${App.state.rangTri.length} răng</button>
          <button class="btn small" onclick="Treat.batChonNhieu()">Thoát chọn nhiều</button></div></div>`
        : `<div class="note-block mb">Dịch vụ mới thêm thì mặc định là <b>Báo giá</b>, ghi diễn biến cho nó
           là tự chuyển sang <b>Đang điều trị</b>. Bấm vào răng để đổi tay sang <b>Đang điều trị</b> rồi <b>Hoàn tất</b>.
           Răng nào hoàn tất sẽ tự hiện lên sơ đồ <b>Sau điều trị</b> ở tab Khách hàng.</div>`}
      ${Treat.soDoHTML(c)}
    </div></div>
  <div class="card mb"><div class="card-h"><h2>Quá trình điều trị</h2><span class="hint">bấm vào một dòng để sửa</span><span class="spacer"></span>
    <button class="btn small" onclick="Cust.visitForm('','${c.id}')">${IC.plus} Thêm diễn biến</button></div>
    <div class="card-b"><div class="timeline">${Cust.timelineHTML(c)}</div></div></div>
  <div class="card mb"><div class="card-h"><h2>Đơn thuốc</h2><span class="hint">liên thông Đơn thuốc quốc gia</span><span class="spacer"></span>
    <button class="btn small" onclick="Treat.rxForm()">${IC.plus} Kê đơn mới</button></div>
    <div class="card-b">${rxBlocks}</div></div>`;

  /* Trang 3: thu tiền */
  if (trang === 'thutien') return dau + `
  <div class="kpis" style="grid-template-columns:repeat(3,1fr)">
    <div class="card kpi"><div class="k-label">Tổng kế hoạch (đã duyệt)</div><div class="k-value num">${money(total)}</div><div class="k-note">${items.length} hạng mục · ${items.filter(t=>t.status==='Báo giá').length} đang báo giá</div></div>
    <div class="card kpi"><div class="k-label">Đã thanh toán</div><div class="k-value num" style="color:var(--ok)">${money(paid)}</div><div class="k-note">${total?Math.min(100,Math.round(paid/total*100)):0}% kế hoạch${
      (() => { const cu = db.receipts.filter(r=>r.customerId===cid && r.old && ptSong(r)).reduce((s,r)=>s+r.amount,0);
        return cu ? '<br>chưa kể ' + money(cu) + ' đã thu trong sổ cũ' : ''; })()}</div></div>
    <div class="card kpi"><div class="k-label">Còn lại</div><div class="k-value num" ${debt?'style="color:var(--danger)"':''}>${money(debt)}</div><div class="k-note">${debt?'nhắc khách theo lịch trả góp':'không còn công nợ'}</div></div>
  </div>
  <div class="card"><div class="card-h"><h2>Phiếu thu</h2><span class="hint">hóa đơn điện tử Viettel SInvoice</span></div>
    <div class="tbl-wrap"><table><thead><tr><th>Ngày / Số</th><th>Nội dung</th><th class="r">Số tiền</th><th>Hóa đơn điện tử</th><th></th></tr></thead><tbody>${recRows}</tbody></table></div></div>`;

  /* Trang 4: hẹn ngày tiếp theo */
  return dau + `
  <div class="card"><div class="card-h"><h2>Hẹn ngày tiếp theo</h2>
    <span class="hint">lịch hẹn của riêng khách này</span><span class="spacer"></span>
    <button class="btn small primary" onclick="Cal.form('','${c.id}')">${IC.plus} Đặt lịch hẹn</button></div>
    <div class="card-b">${Cal.dsKhachHTML(c)}</div></div>`;
};

/* ================= Đợt điều trị & Bệnh án điện tử =================
   Một khách có thể làm nhiều dịch vụ trong CÙNG một đợt điều trị. Đợt là chỗ nối
   năm biểu mẫu lại với nhau: chẩn đoán, bác sĩ, danh sách hạng mục nhập một lần,
   cả năm phiếu cùng dùng. Điền đầy đủ trên máy trước, in sau. */

/* Gợi ý cho các ô trống — gõ chọn cho nhanh, vẫn gõ tự do được */
const GY = {
  /* ================= Nội dung theo MẪU của phòng khám =================
     Mọi câu gợi ý dưới đây chép đúng từ hai file mẫu phòng khám đưa:
     "Mẫu bệnh án đầy đủ 9 dịch vụ" và "Phiếu theo dõi điều trị - mẫu".
     Mỗi dịch vụ có đủ: lý do vào viện · quá trình bệnh lý · khám trong miệng ·
     cận lâm sàng · tóm tắt · chẩn đoán · kế hoạch · dặn dò · các buổi điều trị. */
  MAU: {
    thaolaptoan: {
      ten: 'Phục hình tháo lắp toàn hàm',
      lyDo: 'Mất răng toàn hàm, ăn nhai khó khăn (phục hình tháo lắp toàn hàm).',
      qt: ['Bệnh nhân mất toàn bộ răng hàm trên/hàm dưới/hai hàm, ăn nhai khó khăn, mong muốn làm hàm giả tháo lắp.'],
      tm: ['Mất răng toàn hàm trên/hàm dưới/hai hàm. Vùng nhổ răng đã lành thương, không ghi nhận chân răng còn sót trên lâm sàng',
        'Sống hàm trên cao trung bình',
        'Niêm mạc phủ sống hàm hồng, săn chắc, không viêm loét, không đau khi sờ'],
      cls: ['Chụp phim X-quang'],
      tt: 'Bệnh nhân …… đến khám vì mất răng toàn hàm, ăn nhai khó khăn. Khám trong miệng ghi nhận mất toàn bộ răng hàm trên/hàm dưới/hai hàm, sống hàm và niêm mạc …….',
      dx: ['Mất răng toàn bộ hàm trên/hàm dưới/hai hàm (phục hình tháo lắp toàn hàm).'],
      kh: ['Phục hình tháo lắp toàn hàm hai hàm/ hàm trên/ hàm dưới'],
      dan: 'Hướng dẫn cách mang và tháo hàm, vệ sinh hàm và niêm mạc. Tái khám nếu đau, loét niêm mạc hoặc hàm lỏng.',
      db: 'Bệnh nhân mất toàn bộ răng hàm trên/hàm dưới/hai hàm, ăn nhai khó khăn.',
      buoi: [
        {l: 'LẦN 1', cd: 'Khám và lấy dấu sơ khởi.'},
        {l: 'LẦN 2', cd: 'Thử khay cá nhân, lấy dấu lần 2. Ghi tương quan hai hàm; xác định đường giữa, đường cười; chọn màu/hình dạng răng.'},
        {l: 'LẦN 3', cd: 'Thử răng sáp; kiểm tra thẩm mỹ, phát âm, nâng đỡ môi má và khớp cắn.'},
        {l: 'LẦN 4', cd: 'Giao hàm; kiểm tra lưu giữ, khớp cắn và chỉnh điểm cấn. Phục hình tháo lắp toàn hàm trên/hàm dưới/hai hàm.'},
      ],
      icd: ['K08.1', 'K08.2', 'Z97.2', 'Z46.3'],
    },
    thaolapban: {
      ten: 'Phục hình tháo lắp bán hàm',
      lyDo: 'Mất nhiều răng ……, ăn nhai khó khăn (phục hình tháo lắp bán hàm).',
      qt: ['Bệnh nhân mất các răng ……, ăn nhai khó khăn, mong muốn phục hồi các răng mất bằng hàm giả tháo lắp.'],
      tm: ['Mất các răng …….', 'Vùng mất răng đã lành thương', 'Các răng còn lại và mô nha chu bình thường'],
      cls: ['Chụp phim X-quang'],
      tt: 'Bệnh nhân …… đến khám vì mất nhiều răng, ăn nhai khó khăn. Khám ghi nhận mất các răng ……, các răng còn lại và mô nha chu …….',
      dx: ['Mất răng …… (phục hình tháo lắp bán hàm).'],
      kh: ['Phục hình tháo lắp bán hàm các răng...'],
      dan: 'Hướng dẫn tháo lắp đúng cách, vệ sinh hàm và răng trụ, tái khám kiểm tra răng trụ và chỉnh hàm khi cần.',
      db: 'Bệnh nhân mất các răng ……, ăn nhai khó khăn. Khám các răng còn lại, mô nha chu, răng trụ, sống hàm và khớp cắn.',
      buoi: [
        {l: 'LẦN 1', cd: 'Khám, điều chỉnh sơ khởi, lấy dấu, ghi tương quan hai hàm.'},
        {l: 'LẦN 2', cd: 'Thử răng sáp; kiểm tra thẩm mỹ, phát âm và khớp cắn.'},
        {l: 'LẦN 3', cd: 'Giao hàm; kiểm tra độ lưu giữ, ổn định, móc và khớp cắn; chỉnh điểm cấn. Phục hình tháo lắp bán hàm thay thế các răng …….'},
      ],
      icd: ['K08.1', 'K08.2', 'Z97.2', 'Z46.3'],
    },
    su: {
      ten: 'Phục hình răng sứ',
      lyDo: 'Răng …… sâu lớn/vỡ lớn/đổi màu/đã điều trị tủy, ảnh hưởng ăn nhai (phục hình răng sứ).',
      qt: ['Răng …… sâu lớn/vỡ lớn/đổi màu/đã điều trị tủy, bệnh nhân mong muốn phục hồi chức năng ăn nhai.'],
      tm: ['Răng …… mất mô răng do sâu/vỡ/đổi màu/đã điều trị tủy',
        'Mô răng còn lại ít, mô nha chu lành mạnh, khớp cắn ổn'],
      cls: ['Chụp phim X-quang'],
      tt: 'Bệnh nhân …… đến khám vì răng …… sâu lớn/vỡ lớn/đổi màu/đã điều trị tủy. Khám ghi nhận răng …… mất mô răng nhiều, chỉ định phục hình răng sứ.',
      dx: ['Răng …… sâu lớn/vỡ lớn/đổi màu/đã điều trị tủy hoặc mất răng ... (phục hình răng sứ).'],
      kh: ['Phục hình sứ răng ....'],
      dan: 'Hướng dẫn vệ sinh răng miệng, làm sạch kẽ, hạn chế thức ăn quá cứng; tái khám nếu đau kéo dài, cộm khớp cắn, phục hình lung lay/nứt/vỡ.',
      db: 'Răng …… sâu lớn/vỡ lớn/đổi màu/đã điều trị tủy, có chỉ định phục hình sứ.',
      buoi: [
        {l: 'LẦN 1', cd: 'Khám răng, mô nha chu và khớp cắn; sửa soạn răng, lấy dấu/scan, ghi khớp, chọn màu; làm và gắn răng tạm khi cần.'},
        {l: 'LẦN 2', cd: 'Thử phục hình sứ; kiểm tra độ khít sát, điểm tiếp xúc, hình thể, màu sắc, thẩm mỹ và khớp cắn. Gắn phục hình bằng vật liệu phù hợp; làm sạch vật liệu gắn dư. Phục hình răng sứ răng …….'},
      ],
      icd: ['K08.1', 'S02.5', 'K02.5', 'K00.3', 'K03.7'],
    },
    chetuygt: {
      ten: 'Che tủy gián tiếp',
      lyDo: 'Răng …… sâu sát tủy, ê buốt khi ăn uống, không đau tự phát (che tủy gián tiếp).',
      qt: ['Răng …… sâu, ê buốt khi có kích thích nóng/lạnh/ngọt, hết ê sau khi loại bỏ kích thích, không đau tự phát, không đau về đêm.'],
      tm: ['Răng …… sâu ngà sâu sát tủy, chưa lộ tủy',
        'Tủy còn đáp ứng, không ghi nhận dấu hiệu viêm tủy không hồi phục; quanh chóp không ghi nhận bất thường.'],
      cls: ['Chụp phim X-quang'],
      tt: 'Bệnh nhân …… đến khám vì răng …… sâu, ê buốt. Khám ghi nhận sâu ngà sâu sát tủy, chưa lộ tủy, tủy còn khả năng hồi phục.',
      dx: ['Sâu ngà sâu răng …… / tình trạng tủy phù hợp bảo tồn (che tủy gián tiếp).'],
      kh: ['Che tủy gián tiếp răng...'],
      dan: 'Theo dõi đau/ê và đáp ứng tủy. Tái khám theo hẹn; tái khám sớm nếu đau tự phát, đau kéo dài, đau về đêm hoặc sưng.',
      db: 'Răng …… sâu ngà sâu sát tủy, chưa lộ tủy. Tủy còn sống, chưa ghi nhận dấu hiệu viêm tủy không hồi phục.',
      buoi: [
        {l: '', cd: 'Cách ly, làm sạch mô sâu, sát khuẩn, che tủy gián tiếp bằng vật liệu BIO C REPAIR và trám kín phục hồi. Kiểm tra khớp cắn, đánh bóng. Che tủy gián tiếp và trám phục hồi răng …….'},
      ],
      icd: ['K02.1', 'K02.5', 'K04.0'],
    },
    chetuytt: {
      ten: 'Che tủy trực tiếp',
      lyDo: 'Răng …… sâu sát tủy/lộ tủy điểm nhỏ, tủy còn khả năng hồi phục (che tủy trực tiếp).',
      qt: ['Răng …… sâu sâu, ê buốt khi kích thích, không đau tự phát hoặc đau kéo dài. Trong quá trình loại bỏ mô sâu ghi nhận lộ tủy điểm nhỏ.'],
      tm: ['Răng …… sâu ngà sâu, lộ tủy điểm nhỏ',
        'Tủy còn sống, chảy máu tủy kiểm soát được, chưa ghi nhận dấu hiệu viêm tủy không hồi phục.'],
      cls: ['Chụp phim X-quang'],
      tt: 'Bệnh nhân …… đến khám vì răng …… sâu sâu/ê buốt. Khám và trong quá trình làm sạch mô sâu ghi nhận lộ tủy điểm nhỏ, tủy còn sống và có khả năng hồi phục.',
      dx: ['Răng …… lộ tủy điểm nhỏ, tủy còn khả năng hồi phục (che tủy trực tiếp).'],
      kh: ['Che tủy trực tiếp răng...'],
      dan: 'Theo dõi triệu chứng và tình trạng tủy. Tái khám theo hẹn; tái khám sớm nếu đau tự phát/kéo dài, đau về đêm, đau khi cắn hoặc sưng.',
      db: 'Răng …… sâu sát tủy; trong quá trình làm sạch mô sâu ghi nhận lộ tủy điểm nhỏ. Tủy còn sống, chảy máu kiểm soát được, chưa ghi nhận dấu hiệu viêm tủy không hồi phục.',
      buoi: [
        {l: '', cd: 'Cách ly, kiểm soát chảy máu, làm sạch/sát khuẩn vùng lộ tủy. Che trực tiếp bằng BIO C REPAIR và trám phục hồi. Kiểm tra khớp cắn. Che tủy trực tiếp và trám phục hồi răng …….'},
      ],
      icd: ['K02.5', 'K04.0', 'K02.1'],
    },
    tram: {
      ten: 'Trám răng',
      lyDo: 'Răng …… sâu răng/sâu mặt nhai, mặt gần, mặt xa hoặc cổ răng; có thể nhét thức ăn/ê buốt, không đau tự phát (trám răng).',
      qt: ['Răng …… sâu, nhét thức ăn/ê buốt khi ăn uống, không đau tự phát, không đau về đêm.'],
      tm: ['Răng …… sâu ngà mặt ……, mô răng còn lại đủ khả năng phục hồi',
        'Gõ không đau, mô quanh chóp không ghi nhận bất thường lâm sàng.'],
      cls: ['Chụp phim X-quang'],
      tt: 'Bệnh nhân …… đến khám vì răng …… sâu/nhét thức ăn/ê buốt. Khám ghi nhận sâu ngà mặt ……, chưa ghi nhận dấu hiệu bệnh lý tủy không hồi phục.',
      dx: ['Sâu răng …… (trám răng).'],
      kh: ['Trám răng ...'],
      dan: 'Dặn theo dõi ê buốt sau trám. Vệ sinh răng miệng, hạn chế nhai thức ăn quá cứng tại vùng vừa trám. Tái khám nếu đau tự phát, đau kéo dài hoặc cộm khớp cắn.',
      db: 'Răng …… sâu mặt nhai/phía gần/phía xa/cổ răng, chưa lộ tủy, không đau tự phát.',
      buoi: [
        {l: '', cd: 'Làm sạch xoang sâu, tạo xoang, xử lý bề mặt, trám composite/GIC. Chỉnh khớp cắn, hoàn tất và đánh bóng. Trám phục hồi răng …….'},
      ],
      icd: ['K02.1', 'K02.0', 'K02.5', 'K02.9', 'K03.0', 'K03.1', 'K00.2'],
    },
    tuy: {
      ten: 'Điều trị tủy',
      lyDo: 'Răng …… sâu vỡ lớn/đau tự phát/đau kéo dài, nghi tổn thương tủy (điều trị tủy).',
      qt: ['Răng …… sâu vỡ lớn, đau tự phát/đau khi nhai/đau kéo dài; triệu chứng xuất hiện …… ngày. Chưa/đã dùng thuốc trước khi đến khám.'],
      tm: ['Răng …… sâu vỡ lớn sát tuỷ/ lộ tủy hoặc phục hồi cũ', 'Đau tự phát/ đau liên tục'],
      cls: ['Chụp phim X-quang'],
      tt: 'Bệnh nhân …… đến khám vì răng …… sâu vỡ lớn/đau. Khám và cận lâm sàng ghi nhận tổn thương tủy răng …… phù hợp chỉ định điều trị nội nha.',
      dx: ['Viêm tủy/hoại tử tủy/viêm quanh chóp răng …… (điều trị tủy).'],
      kh: ['Điều trị tủy răng...'],
      dan: 'Dặn giữ vệ sinh, tránh nhai cứng trên răng đang điều trị/chưa phục hồi hoàn chỉnh; tái khám đúng hẹn. Tái khám sớm nếu đau tăng, sưng hoặc có bất thường.',
      db: 'Răng …… sâu vỡ lớn/đau tự phát/đau kéo dài/ lộ tuỷ/ nhiễm trùng chóp',
      buoi: [
        {l: 'LẦN 1', cd: 'Gây tê, đặt đê, mở tủy, sửa soạn ống tuỷ, xác định chiều dài làm việc, tạo hình và bơm rửa ống tủy. Đặt thuốc Ca(OH)2/ CHX trám tạm.'},
        {l: 'LẦN 2', db: 'BN giảm đau/còn ê nhẹ.', cd: 'Tháo trám tạm, tiếp tục sửa soạn, bơm rửa NaOCl/EDTA, đặt Ca(OH)2/ CHX và trám tạm.'},
        {l: 'LẦN 3', db: 'Răng hết đau, ống tủy sạch và khô.', cd: 'Bơm rửa, làm khô, trám bít ống tủy bằng gutta-percha + sealer, chụp phim kiểm tra, trám tạm.'},
        {l: 'LẦN 4', cd: 'Phục hồi thân răng bằng trám hoặc phục hình sứ. Điều trị tủy răng …….'},
      ],
      icd: ['K04.0', 'K04.1', 'K04.4', 'K04.5', 'K04.6', 'K04.7', 'K02.5', 'K04.8'],
    },
    nho: {
      ten: 'Nhổ răng thường',
      lyDo: 'Răng …… sâu vỡ lớn không thể phục hồi/lung lay nhiều/còn chân răng, có chỉ định nhổ răng.',
      qt: ['Răng …… sâu vỡ lớn không thể phục hồi/lung lay độ ……, đau khi ăn nhai hoặc còn chân răng. Bệnh nhân đồng ý nhổ răng sau khi được tư vấn.'],
      tm: ['Răng …… sâu vỡ lớn không thể phục hồi/lung lay độ 4/còn chân răng...'],
      cls: ['Chụp phim X-quang', 'Xét nghiệm đông máu', 'Xét nghiệm công thức máu'],
      tt: 'Bệnh nhân …… đến khám vì răng …… sâu vỡ lớn/lung lay/đau. Khám ghi nhận răng không còn khả năng bảo tồn/ có chỉ định nhổ.',
      dx: ['Răng …… sâu vỡ lớn không thể phục hồi/lung lay/ chân răng... (nhổ răng thường).'],
      kh: ['Nhổ răng ……'],
      dan: 'Cắn gạc 30–45 phút, không súc miệng mạnh/khạc nhổ trong ngày đầu, ăn mềm, tránh đồ nóng và không tác động vào ổ răng. Tái khám khi chảy máu kéo dài, đau hoặc sưng tăng.',
      db: 'Răng …… sâu vỡ lớn không phục hồi được/lung lay độ …/còn chân răng, có chỉ định nhổ.',
      buoi: [
        {l: '', cd: 'Gây tê, nhổ răng. Kiểm tra ổ răng/ nạo rửa, cầm máu, cho bệnh nhân cắn gòn. Nhổ răng …….'},
      ],
      icd: ['K08.3', 'K05.3', 'K04.5', 'K02.9', 'S02.5', 'K10.3'],
    },
    tieuphau: {
      ten: 'Nhổ răng tiểu phẫu',
      lyDo: 'Răng …… mọc lệch/mọc ngầm, sưng/ đau nướu, nhét thức ăn (nhổ răng tiểu phẫu).',
      qt: ['Răng …… mọc lệch/ngầm, có thể đau hoặc viêm lợi trùm tái phát. Đã tư vấn nguy cơ, phương pháp tiểu phẫu và bệnh nhân đồng ý điều trị.'],
      tm: ['Răng …… mọc lệch/ngầm', 'Viêm lợi trùm, há miệng hạn chế'],
      cls: ['Chụp phim X-quang', 'Xét nghiệm đông máu', 'Xét nghiệm công thức máu'],
      tt: 'Bệnh nhân …… đến khám vì răng …… mọc lệch/ngầm. Khám và phim X-quang ghi nhận vị trí răng …… phù hợp chỉ định tiểu phẫu.',
      dx: ['Răng …… mọc lệch/ngầm (nhổ răng tiểu phẫu).'],
      kh: ['Nhổ răng tiểu phẫu răng ...'],
      dan: 'Dặn dùng thuốc theo toa nếu có, chườm lạnh trong 24 giờ đầu, không súc miệng mạnh/khạc nhổ, ăn mềm và vệ sinh theo hướng dẫn. Tái khám/cắt chỉ theo hẹn; tái khám sớm nếu chảy máu kéo dài, sưng đau tăng hoặc có dấu hiệu bất thường.',
      db: 'Răng …… mọc lệch/ngầm có chỉ định nhổ.',
      buoi: [
        {l: '', cd: 'Tư vấn nguy cơ và phương pháp điều trị, bệnh nhân đồng ý tiểu phẫu. Gây tê, lật vạt, mở xương, chia răng, lấy răng, kiểm tra ổ răng, bơm rửa, khâu và cắn gòn. Tiểu phẫu răng …….'},
      ],
      icd: ['K01.1', 'K01.0', 'K05.2', 'K09.0', 'K00.1'],
    },
    caovoi: {
      ten: 'Cạo vôi răng',
      lyDo: 'Chảy máu nướu/hôi miệng — cạo vôi răng.',
      qt: ['Hai hàm nhiều vôi răng, vết dính, chảy máu khi đánh răng/ hôi miệng'],
      tm: ['Hai hàm nhiều vôi răng, vết dính', 'Nướu viêm, sưng đỏ', 'Chảy máu khi chạm nhẹ'],
      cls: [],
      tt: 'Bệnh nhân …… đến khám vì chảy máu nướu/hôi miệng. Khám trong miệng ghi nhận hai hàm nhiều vôi răng, vết dính; nướu viêm, sưng đỏ, chảy máu khi chạm nhẹ.',
      dx: ['Viêm nướu hai hàm do vôi răng'],
      kh: ['Cạo vôi và đánh bóng hai hàm'],
      dan: 'Hướng dẫn chải răng đúng cách ít nhất 2 lần/ngày, làm sạch kẽ bằng chỉ nha khoa/bàn chải kẽ phù hợp. Có thể ê nhẹ hoặc chảy máu nướu nhẹ trong thời gian ngắn sau điều trị. Tái khám kiểm tra và cạo vôi định kỳ khoảng 3–6 tháng. Tái khám sớm nếu đau, sưng, chảy máu bất thường.',
      db: 'Khám ghi nhận vệ sinh răng miệng tốt/trung bình/kém. Mảng bám và vôi răng mức độ ít/vừa/nhiều',
      buoi: [
        {l: '', cd: 'Tiến hành cạo vôi răng hai hàm bằng máy siêu âm. Đánh bóng bề mặt răng. Cạo vôi răng hai hàm, làm sạch mảng bám/vết dính và đánh bóng.',
         db2: 'Sau điều trị, vôi răng và mảng bám được làm sạch; nướu có thể chảy máu nhẹ tại vùng viêm.'},
      ],
      icd: ['K03.6', 'K05.1', 'K05.0', 'K05.3', 'K05.2', 'K06.0', 'Z01.2'],
    },
    nieng: {
      ten: 'Niềng răng mắc cài',
      lyDo: 'Răng hô/móm/chen chúc, lệch lạc — muốn niềng răng mắc cài.',
      qt: ['Răng hô, môi khó khép kín', 'Răng móm, khớp cắn ngược',
        'Răng chen chúc, khó vệ sinh, hay sâu kẽ', 'Răng thưa nhiều kẽ, ảnh hưởng thẩm mỹ'],
      tm: ['Khớp cắn loại II', 'Khớp cắn loại III', 'Răng chen chúc cung hàm trên',
        'Răng chen chúc cung hàm dưới', 'Cắn hở vùng răng cửa', 'Cắn sâu', 'Lệch đường giữa'],
      cls: ['Chụp phim toàn cảnh (Panorex)', 'Chụp phim sọ nghiêng (Cephalo)'],
      tt: 'Bệnh nhân …… đến khám vì răng hô/móm/chen chúc. Khám ghi nhận sai khớp cắn, có chỉ định chỉnh nha bằng mắc cài.',
      dx: ['Sai khớp cắn, lệch lạc răng (chỉnh nha mắc cài).'],
      kh: ['Niềng răng mắc cài hai hàm'],
      dan: 'Hướng dẫn vệ sinh răng miệng khi mang mắc cài, tránh thức ăn cứng dính. Tái khám đúng hẹn hằng tháng; tái khám sớm nếu bung mắc cài, đứt dây cung hoặc đau kéo dài.',
      db: 'Răng hô/móm/chen chúc, sai khớp cắn có chỉ định chỉnh nha.',
      buoi: [
        {l: 'LẦN 1', cd: 'Khám, lấy dấu, chụp phim, lên kế hoạch điều trị; gắn mắc cài hàm trên/hàm dưới.'},
        {l: 'TÁI KHÁM', cd: 'Kiểm tra tiến triển, thay dây cung/thun, chỉnh lực; kiểm tra vệ sinh răng miệng.'},
      ],
      icd: ['K07.3', 'K07.2', 'K07.1', 'K07.0', 'Z46.4', 'K00.6'],
    },
    implant: {
      ten: 'Cấy ghép Implant',
      lyDo: 'Mất răng ……, muốn cấy ghép Implant.',
      qt: ['Mất răng lâu năm, tiêu xương vùng mất răng', 'Mất răng đơn lẻ, không muốn mài răng kế cận',
        'Vừa nhổ răng, muốn cấy ghép sớm'],
      tm: ['Khoảng mất răng đủ rộng', 'Sống hàm đủ chiều cao và bề dày',
        'Sống hàm tiêu nhiều, cần ghép xương', 'Niêm mạc sừng hóa đủ'],
      cls: ['Chụp CT Cone Beam', 'Xét nghiệm công thức máu', 'Xét nghiệm đông máu', 'Đường huyết mao mạch'],
      tt: 'Bệnh nhân …… đến khám vì mất răng ……. Khám và phim CT ghi nhận sống hàm phù hợp chỉ định cấy ghép Implant.',
      dx: ['Mất răng …… (cấy ghép Implant).'],
      kh: ['Cấy ghép Implant răng ……'],
      dan: 'Uống thuốc theo toa, chườm lạnh 24 giờ đầu, ăn mềm, không tác động vùng phẫu thuật. Tái khám cắt chỉ và kiểm tra tích hợp xương theo hẹn.',
      db: 'Mất răng ……, sống hàm đủ điều kiện cấy ghép Implant.',
      buoi: [
        {l: 'LẦN 1', cd: 'Gây tê, lật vạt, khoan xương theo hướng dẫn, đặt trụ Implant, khâu đóng. Chụp phim kiểm tra.'},
        {l: 'LẦN 2', cd: 'Cắt chỉ, kiểm tra lành thương.'},
        {l: 'LẦN 3', cd: 'Tháo nắp, đặt abutment, lấy dấu làm phục hình trên Implant.'},
        {l: 'LẦN 4', cd: 'Gắn phục hình sứ trên Implant, kiểm tra khớp cắn.'},
      ],
      icd: ['K08.1', 'K08.2'],
    },
    tay: {
      ten: 'Tẩy trắng răng',
      lyDo: 'Răng ố vàng/xỉn màu, muốn tẩy trắng răng.',
      qt: ['Răng ố vàng do cà phê, thuốc lá', 'Răng xỉn màu theo tuổi, muốn sáng hơn'],
      tm: ['Răng nhiễm màu ngoại lai', 'Răng xỉn màu theo tuổi', 'Men răng còn tốt, không nứt'],
      cls: [],
      tt: 'Bệnh nhân …… đến khám vì răng ố vàng/xỉn màu. Khám ghi nhận men răng còn tốt, phù hợp chỉ định tẩy trắng.',
      dx: ['Răng nhiễm màu (tẩy trắng răng).'],
      kh: ['Tẩy trắng răng hai hàm'],
      dan: 'Kiêng thực phẩm sẫm màu (cà phê, trà, nước tương) trong 1–2 tuần đầu. Có thể ê buốt nhẹ vài ngày, tự hết. Tái khám nếu ê buốt kéo dài.',
      db: 'Răng nhiễm màu ngoại lai/xỉn màu theo tuổi, men răng còn tốt.',
      buoi: [
        {l: '', cd: 'Cạo vôi làm sạch, cách ly nướu, bôi thuốc tẩy trắng và chiếu đèn theo chu kỳ. Kiểm tra màu sau tẩy, bôi gel chống ê buốt.'},
      ],
      icd: ['K00.3', 'K03.7', 'K03.2'],
    },
  },
  /* Menu theo từng nhóm dịch vụ — sinh từ menu_theo_dich_vu.json (28 nhóm).
     re: khớp tên dịch vụ đã bỏ dấu; ly/qt/tm/dx: lý do, quá trình bệnh lý, khám trong miệng, chẩn đoán. */
  MENU: [{"t": "Khám & chụp phim", "re": "kham va tu van|phim|panorex|cephalo|conebeam", "ly": ["Khám răng định kỳ, kiểm tra tổng quát.", "Ê buốt / đau răng [R] khi ăn uống, muốn khám.", "Phát hiện lỗ đen / đốm đen trên răng [R].", "Chảy máu chân răng khi chải răng.", "Khám, chụp phim trước điều trị [chỉnh nha/phục hình/implant]."], "qt": ["Không đau, không triệu chứng; lần khám gần nhất cách [...] tháng.", "Ê buốt răng [R] khi ăn ngọt/lạnh khoảng [...] tuần, hết ngay khi ngưng kích thích; không đau tự phát.", "Tự thấy đốm đen răng [R] khoảng [...], không đau, chưa điều trị.", "Chảy máu chân răng khi chải khoảng [...] tuần, không đau, không sưng.", "Chưa từng điều trị răng / đã điều trị [...] tại [...] cách [...]."], "tm": ["Vệ sinh răng miệng [tốt/trung bình/kém]; mảng bám [ít/nhiều]; cao răng [ít/vừa/nhiều].", "Răng [R] lỗ sâu mặt [...], độ sâu [nông/trung bình], thử lạnh [...], gõ (−).", "Răng [R] hố rãnh đổi màu, thám trâm [mắc/không mắc], men [đục/nguyên vẹn].", "Nướu [hồng chắc/đỏ, phù nề], chảy máu khi thăm khám vùng [...]; túi nướu ≤ 3 mm.", "Niêm mạc, lưỡi, sàn miệng [...]; khớp cắn [...]; răng mất [...]; phục hình cũ [...]."], "dx": ["Z01.2 – Khám răng: khám răng định kỳ, chưa phát hiện bệnh lý răng miệng.", "K02.0 – Sâu men răng: sâu men răng [R] mặt [...].", "K02.1 – Sâu ngà răng: sâu ngà răng [R] mặt [...].", "K03.6 – Cao răng: cao răng [trên/dưới nướu] mức độ [...].", "K05.1 – Viêm lợi [nướu] mạn tính: viêm nướu mạn [toàn hàm/vùng ...]."]}, {"t": "Cạo vôi răng / Thổi muối khoáng", "re": "cao voi|thoi muoi|air polishing", "ly": ["Cạo vôi răng định kỳ.", "Chảy máu chân răng khi chải răng.", "Hôi miệng.", "Răng ố vàng, nhiễm màu trà / cà phê / thuốc lá.", "Thấy vôi răng bám nhiều, cộm ở chân răng."], "qt": ["Lần cạo vôi gần nhất cách [...] tháng / chưa từng cạo vôi.", "Chảy máu chân răng khi chải khoảng [...] tuần, không đau, không lung lay răng.", "Hôi miệng khoảng [...] tháng, không đau.", "Hút thuốc / uống trà, cà phê [...] mỗi ngày; răng sậm màu dần.", "Không đau, không ê buốt; chải răng [...] lần/ngày."], "tm": ["Cao răng trên nướu [ít/vừa/nhiều], tập trung mặt trong răng cửa dưới và mặt ngoài răng hàm trên.", "Cao răng dưới nướu vùng [...]; nướu đỏ, phù nề, chảy máu khi thăm khám.", "Túi nướu ≤ 3 mm, không mất bám dính, răng không lung lay.", "Nhiễm màu ngoại sinh [nâu/đen] mặt [ngoài/trong] nhóm răng [...].", "Mảng bám nhiều, vệ sinh kém; không sâu răng phát hiện trên lâm sàng."], "dx": ["K03.6 – Cao răng: cao răng [trên/dưới nướu] mức độ [...], vùng [toàn hàm/...].", "K05.1 – Viêm lợi [nướu] mạn tính: viêm nướu mạn do mảng bám [toàn hàm/vùng ...].", "K05.1 – Viêm lợi [nướu] mạn tính: viêm nướu mạn [toàn hàm]. Bệnh kèm: K03.6 – Cao răng: cao răng [nhiều].", "K03.6 – Cao răng: nhiễm màu ngoại sinh trên răng [toàn hàm] do [trà/cà phê/thuốc lá]."]}, {"t": "Nạo túi nha chu", "re": "nao tui", "ly": ["Chảy máu, sưng nướu nhiều lần.", "Răng [R] lung lay.", "Hôi miệng kéo dài dù đã cạo vôi.", "Nướu tụt, răng thưa dần, dài răng.", "Có mủ chảy ra ở chân răng [R]."], "qt": ["Chảy máu chân răng tái đi tái lại khoảng [...] tháng/năm.", "Răng [R] lung lay tăng dần khoảng [...], nhai yếu.", "Sưng đau nướu vùng [...] khoảng [...] ngày, có mủ, [đã/chưa] dùng thuốc.", "Đã cạo vôi [...] lần nhưng không đỡ.", "Tiền sử [tiểu đường/hút thuốc/...]; gia đình có người rụng răng sớm [có/không]."], "tm": ["Túi nha chu răng [R] sâu [...] mm, mất bám dính [...] mm, chảy máu khi thăm dò.", "Răng [R] lung lay độ [I/II/III]; tổn thương chẽ [độ ...].", "Phim: tiêu xương [ngang/dọc] [...]% chiều dài chân răng vùng [...].", "Nướu sưng, ấn có mủ ở răng [R], túi [...] mm.", "Cao răng dưới nướu nhiều vùng [...]; tụt nướu [...] mm."], "dx": ["K05.3 – Viêm quanh răng [nha chu] mạn tính: viêm nha chu mạn [giai đoạn ... mức độ ...], túi [...] mm vùng [...].", "K05.2 – Viêm quanh răng [nha chu] cấp tính: áp xe nha chu răng [R], sưng nướu, túi [...] mm.", "K05.3 – Viêm quanh răng [nha chu] mạn tính: viêm nha chu mạn [...]. Bệnh kèm: K03.6 – Cao răng: cao răng dưới nướu [...].", "K05.3 – Viêm quanh răng [nha chu] mạn tính: viêm nha chu mạn răng [R], lung lay độ [...]. Bệnh kèm: K06.0 – Tụt nướu: tụt nướu [...] mm."]}, {"t": "Trám răng sau", "re": "tram sau rang phia trong|tram rang sau|tram rang ham", "ly": ["Có lỗ sâu răng hàm [R].", "Ê buốt răng [R] khi ăn ngọt / uống lạnh.", "Nhét thức ăn kẽ răng [R–R].", "Miếng trám cũ răng [R] bị bể / rớt.", "Mẻ răng [R] khi nhai."], "qt": ["Ê buốt khi ăn ngọt/lạnh khoảng [...] tuần, hết ngay khi ngưng kích thích; không đau tự phát.", "Không đau, phát hiện lỗ sâu khi soi gương / khám định kỳ.", "Nhét thức ăn kẽ [R–R] khoảng [...] tháng, đau nhẹ khi nhét.", "Răng [R] trám cách [...] năm, miếng trám rớt/bể [...] ngày nay.", "Mẻ răng khi nhai vật cứng [...] ngày, ê nhẹ, không đau tự phát."], "tm": ["Răng [R] lỗ sâu mặt nhai, ngà [nông/trung bình], đáy [cứng/mềm]; thử lạnh (+) hết nhanh, gõ (−).", "Răng [R] sâu kẽ [gần/xa]; phim cánh cắn thấu quang tới ngà.", "Răng [R] miếng trám cũ [hở bờ/đổi màu/bể], sâu tái phát dưới bờ trám.", "Răng [R] mẻ múi [...], ngà lộ, không lộ tủy; gõ (−).", "Răng [R] sâu ngà sâu sát tủy, chưa lộ tủy; thử lạnh ê, hết sau vài giây."], "dx": ["K02.0 – Sâu men răng: sâu men răng [R] mặt [...].", "K02.1 – Sâu ngà răng: sâu ngà răng [R] mặt [...].", "K02.1 – Sâu ngà răng: sâu tái phát quanh miếng trám cũ răng [R] mặt [...].", "K02.1 – Sâu ngà răng: sâu ngà sâu răng [R]. Nếu đủ tiêu chuẩn, thêm dòng: K04.0 – Viêm tuỷ răng: viêm tủy hồi phục răng [R].", "Chưa gán mã: nứt / mẻ răng [R] [nứt men/mẻ múi], chờ xác định mức độ rồi chốt mã."]}, {"t": "Trám răng cửa", "re": "tram rang cua", "ly": ["Có lỗ sâu / đốm đen răng cửa [R].", "Mẻ / gãy răng cửa [R].", "Ê buốt cổ răng [R].", "Miếng trám cũ răng cửa đổi màu, hở.", "Răng cửa hình dạng không đều, muốn trám thẩm mỹ."], "qt": ["Thấy đốm đen kẽ răng cửa [...] tháng, không đau.", "Va đập / cắn vật cứng gây mẻ răng [R] [...] ngày, ê nhẹ, không đau tự phát.", "Ê buốt cổ răng khi uống lạnh, chải răng khoảng [...] tháng.", "Răng [R] trám cách [...] năm, nay đổi màu / sẫm bờ.", "Răng nhỏ / hình dạng bất thường từ khi mọc, không đau."], "tm": ["Răng [R] sâu mặt [gần/xa/ngoài], ngà [nông/trung bình]; thử lạnh (+), gõ (−).", "Răng [R] mẻ góc [gần/xa] rìa cắn, lộ ngà, không lộ tủy, không lung lay.", "Răng [R] mòn cổ hình chêm mặt ngoài, sâu [...] mm.", "Răng [R] miếng trám cũ đổi màu, hở bờ [có/không] sâu tái phát.", "Răng [R] tụt nướu [...] mm, lộ chân răng, ê khi thổi hơi."], "dx": ["K02.1 – Sâu ngà răng: sâu ngà răng [R] mặt [...].", "S02.5 – Gãy răng do chấn thương: gãy răng [R] do chấn thương [ngày ...], gãy [men/ngà], không lộ tủy.", "K03.1 – Mòn răng cơ học: mòn cổ răng [R] hình chêm do chải răng sai cách.", "K06.0 – Tụt nướu: tụt nướu răng [R] [...] mm, ê buốt cổ răng.", "K00.2 – Bất thường kích thước và/ hoặc hình dạng răng: bất thường kích thước/hình dạng răng [R]."]}, {"t": "Đắp răng khểnh / Đóng kẽ thưa Bioclear", "re": "dap rang khenh|khe thua|ke thua|bioclear", "ly": ["Muốn đóng kẽ thưa răng cửa.", "Muốn tạo răng khểnh thẩm mỹ.", "Răng [R] nhỏ / hình chêm.", "Có tam giác đen kẽ răng cửa.", "Nhét thức ăn kẽ răng cửa."], "qt": ["Kẽ thưa có từ nhỏ, không đau.", "Kẽ thưa tăng dần trong [...] năm.", "Đã tư vấn chỉnh nha nhưng chưa muốn chỉnh nha.", "Tam giác đen xuất hiện sau [điều trị nha chu/tụt nướu]."], "tm": ["Khe thưa [11–21/...] rộng [...] mm; nướu kẽ [...].", "Răng [12/22] nhỏ, hình chêm; men nguyên vẹn.", "Tam giác đen kẽ [...] cao [...] mm; nướu [hồng/viêm].", "Không sâu, không trám cũ vùng răng trước; khớp cắn [cắn phủ ... mm, cắn chìa ... mm]."], "dx": ["K07.3 – Bất thường vị trí răng mặt: khe thưa răng [11–21/...] khoảng [...] mm.", "K00.2 – Bất thường kích thước và/ hoặc hình dạng răng: bất thường kích thước/hình dạng răng [R] [răng chêm/nhỏ].", "K06.0 – Tụt nướu: tụt nướu kẽ răng [...] tạo tam giác đen.", "Z01.2 – Khám răng: khám răng, không bệnh lý; nhu cầu thẩm mỹ [tạo răng khểnh]."]}, {"t": "Tẩy trắng (tại ghế / tại nhà)", "re": "tay trang", "ly": ["Răng vàng, muốn tẩy trắng.", "Răng ố do trà / cà phê / thuốc lá.", "Răng xỉn màu tự nhiên.", "Muốn trắng răng trước [đám cưới/làm sứ/sự kiện]."], "qt": ["Răng vàng từ lâu, không đau, không ê buốt.", "Uống trà / cà phê / hút thuốc [...] mỗi ngày, răng sậm màu dần.", "Chưa từng tẩy trắng / đã tẩy trắng cách [...].", "Tiền sử dùng tetracycline / fluor cao lúc nhỏ [không/có].", "Thỉnh thoảng ê buốt khi uống lạnh [không/có]."], "tm": ["Màu răng [A3/B2/...] theo bảng so màu.", "Nhiễm màu ngoại sinh [nâu/đen] mặt [ngoài/trong] nhóm răng [...].", "Đổi màu nội sinh dạng [dải ngang/đều/đốm trắng] nhóm răng [...].", "Cổ răng mòn / tụt nướu răng [R] (cần che trước khi tẩy); không sâu răng.", "Không có miếng trám / mão sứ vùng răng trước (nếu có: [...] – sẽ không đổi màu)."], "dx": ["K03.6 – Cao răng: nhiễm màu ngoại sinh trên răng [toàn hàm] do [trà/cà phê/thuốc lá].", "K03.7 – Đổi màu mô cứng sau mọc răng: đổi màu mô cứng răng [nhóm răng ...] sau mọc, màu [...].", "K00.3 – Răng đốm màu: răng đốm màu [nhóm răng ...].", "Z01.2 – Khám răng: khám răng, không bệnh lý; nhu cầu thẩm mỹ làm trắng răng."]}, {"t": "Trẻ em – vệ sinh, phủ fluor, gói dự phòng", "re": "ve sinh rang tre em|vecni|fluor|goi cham soc|robot|sieu nhan|super man", "ly": ["Khám răng định kỳ cho trẻ.", "Bôi fluor / dự phòng sâu răng.", "Phụ huynh thấy vết trắng / đen trên răng trẻ.", "Trám bít hố rãnh răng 6.", "Làm sạch vôi răng cho trẻ."], "qt": ["Trẻ [...] tuổi, không đau, chưa từng khám răng.", "Trẻ ăn ngọt / bú bình đêm [...]; chải răng [...] lần/ngày.", "Phụ huynh thấy vết trắng đục / đen răng [R] khoảng [...].", "Răng 6 mới mọc khoảng [...] tháng, hố rãnh sâu."], "tm": ["Vệ sinh [tốt/trung bình/kém]; mảng bám [ít/nhiều].", "Vết trắng đục men răng [R], bề mặt [nhẵn/nhám], chưa tạo lỗ.", "Hố rãnh răng [16/26/36/46] sâu, [chưa sâu/sâu men].", "Răng mọc [phù hợp/chậm so với] tuổi; khớp cắn [...].", "Cao răng ít mặt trong răng cửa dưới."], "dx": ["Z01.2 – Khám răng: khám răng định kỳ trẻ em, chưa phát hiện sâu.", "K02.0 – Sâu men răng: sâu men răng [R] (tổn thương trắng đục hoạt động).", "K02.1 – Sâu ngà răng: sâu ngà răng [R] mặt [...].", "K03.6 – Cao răng: cao răng ít [vùng ...]."]}, {"t": "Trẻ em – trám GIC", "re": "^tram rang sua|\\bgic\\b", "ly": ["Sâu răng sữa [R].", "Trẻ đau / ê khi ăn ngọt.", "Nhét thức ăn kẽ răng sữa.", "Phụ huynh thấy lỗ đen trên răng trẻ."], "qt": ["Phát hiện lỗ sâu khoảng [...] tháng, không đau.", "Trẻ ê khi ăn ngọt/lạnh, hết ngay; không đau đêm, không sưng.", "Trẻ hay nhét thức ăn kẽ [R–R], kêu đau khi nhai.", "Trẻ khó hợp tác ngồi lâu trên ghế."], "tm": ["Răng [R] sâu mặt [...] tới ngà [nông/trung bình]; không lung lay, không sưng nướu.", "Răng [R] sâu kẽ [gần/xa]; không lỗ rò.", "Răng vĩnh viễn [R] (trẻ em) sâu ngà mặt [...].", "Gõ (−), không đau khi ấn ngách lợi."], "dx": ["K02.1 – Sâu ngà răng: sâu ngà răng sữa [R] mặt [...].", "K02.0 – Sâu men răng: sâu men răng [R] mặt [...].", "K02.1 – Sâu ngà răng: sâu ngà răng vĩnh viễn [R] (trẻ em) mặt [...].", "K02.3 – Sâu răng ngưng tiến triển: sâu răng ngưng tiến triển răng [R], [theo dõi/phủ GIC]."]}, {"t": "Trẻ em – điều trị tủy, mão kim loại", "re": "tuy.*rang sua|mao kim loai rang sua", "ly": ["Trẻ đau răng sữa [R].", "Trẻ đau răng về đêm.", "Sưng má / sưng nướu răng sữa [R].", "Nổi mụn mủ trên nướu răng [R].", "Răng sữa sâu lớn, vỡ thân răng."], "qt": ["Đau tự phát răng [R] khoảng [...] ngày, đau nhiều về đêm.", "Sưng nướu/má [...] ngày, [có/không] sốt, [đã/chưa] uống thuốc.", "Mụn mủ trên nướu khoảng [...], lúc xẹp lúc nổi.", "Răng [R] đã điều trị tủy tại [...], nay vỡ thân răng."], "tm": ["Răng [R] sâu lớn hở tủy; gõ [đau/không đau].", "Răng [R] lung lay độ [...], nướu sưng vùng chóp.", "Lỗ rò mặt ngoài ngang chóp răng [R].", "Phim: thấu quang vùng chẽ/chóp răng [R]; mầm răng vĩnh viễn [...].", "Răng [R] đã điều trị tủy, mất mô thân răng [...] thành."], "dx": ["K04.0 – Viêm tuỷ răng: viêm tủy răng sữa [R].", "K04.1 – Hoại tử tuỷ răng: hoại tử tủy răng sữa [R].", "K04.6 – Áp xe quanh chóp răng có lỗ rò: áp xe quanh chóp răng sữa [R] có lỗ rò.", "K04.7 – Áp xe quanh chóp răng không có lỗ rò: áp xe quanh chóp răng sữa [R], sưng nướu/má, không có lỗ rò.", "Không gán mã chỉ vì đã điều trị tủy: Z01.2 – Khám răng: răng sữa [R] đã điều trị tủy, chỉ định mão kim loại."]}, {"t": "Nhổ răng sữa", "re": "nho rang sua", "ly": ["Răng sữa [R] lung lay.", "Răng vĩnh viễn mọc lệch mà răng sữa chưa rụng (mọc hai hàng).", "Răng sữa sâu vỡ, đau.", "Sưng nướu quanh răng sữa [R]."], "qt": ["Răng [R] lung lay khoảng [...] tuần, trẻ đau khi ăn.", "Phát hiện răng vĩnh viễn mọc phía [trong/ngoài] khoảng [...] tuần.", "Răng [R] sâu lâu ngày, vỡ dần, [có/không] đau.", "Sưng nướu [...] ngày, [có/không] sốt."], "tm": ["Răng sữa [R] lung lay độ [II/III], đến tuổi thay.", "Răng vĩnh viễn [R] đã nhú phía [trong/ngoài]; răng sữa [R] lung lay [ít/nhiều].", "Răng sữa [R] sâu vỡ lớn, còn chân răng; lỗ rò [có/không].", "Phim: chân răng sữa [R] tiêu [...]; mầm răng vĩnh viễn [...]."], "dx": ["Không gán mã bệnh: Z01.2 – Khám răng: răng sữa [R] thay sinh lý, lung lay độ [...].", "K00.6 – Rối loạn mọc răng: răng sữa [R] tồn lưu, răng vĩnh viễn [R] mọc lệch [trong/ngoài].", "K04.6 – Áp xe quanh chóp răng có lỗ rò: áp xe quanh chóp răng sữa [R] có lỗ rò, chỉ định nhổ.", "K08.3 – Chân răng còn sót: chân răng sữa [R] còn sót."]}, {"t": "Nhổ răng vĩnh viễn", "re": "nho rang vinh vien", "ly": ["Còn chân răng [R], muốn nhổ.", "Răng [R] lung lay nhiều.", "Răng [R] sâu vỡ lớn, không giữ được.", "Sưng đau vùng răng [R].", "Răng [R] gãy do chấn thương."], "qt": ["Răng [R] sâu vỡ dần khoảng [...] năm, còn chân răng, [có/không] đau.", "Răng [R] lung lay tăng dần khoảng [...], nhai đau.", "Sưng đau vùng [R] [...] ngày, [có/không] mủ, [đã/chưa] dùng thuốc.", "Va đập / té ngã [ngày ...] gây gãy răng [R].", "Đã điều trị [...] răng [R] nhưng thất bại."], "tm": ["Chân răng [R] còn sót, bờ dưới nướu; [không/có] viêm quanh chóp.", "Răng [R] lung lay độ [III], túi [...] mm, tiêu xương [...] trên phim.", "Răng [R] sâu vỡ lớn tới dưới nướu, không còn khả năng phục hồi.", "Răng [R] lỗ rò / sưng ngách lợi; phim thấu quang chóp [...] mm.", "Răng [R] gãy [dọc/chéo] tới chân răng, không bảo tồn được."], "dx": ["K08.3 – Chân răng còn sót: chân răng [R] còn sót.", "K05.3 – Viêm quanh răng [nha chu] mạn tính: viêm nha chu mạn răng [R], lung lay độ [...], chỉ định nhổ.", "K02.5 – Sâu răng có hở tuỷ: sâu răng [R] có hở tủy, mất mô không phục hồi được.", "K04.6 – Áp xe quanh chóp răng có lỗ rò: áp xe quanh chóp răng [R] có lỗ rò. HOẶC K04.7 – Áp xe quanh chóp răng không có lỗ rò: áp xe quanh chóp răng [R] không có lỗ rò.", "S02.5 – Gãy răng do chấn thương: gãy răng [R] do chấn thương [ngày ...], không bảo tồn được."]}, {"t": "Nhổ răng khôn (kèm khâu, PRF)", "re": "nho rang khon|khau sau nho|\\bprf\\b|tieu cau", "ly": ["Đau vùng răng khôn [38/48/18/28].", "Sưng nướu trùm răng khôn.", "Nhét thức ăn ở răng khôn.", "Há miệng hạn chế, đau khi nuốt.", "Phát hiện răng khôn mọc lệch trên phim, muốn nhổ."], "qt": ["Đau âm ỉ vùng răng khôn khoảng [...] ngày, tái phát [...] lần.", "Sưng nướu trùm, đau khi nhai [...] ngày, [đã/chưa] uống thuốc.", "Hay nhét thức ăn giữa răng 7 và răng khôn, hôi miệng.", "Há miệng hạn chế, đau lan tai [...] ngày, [có/không] sốt.", "Không đau; được tư vấn nhổ [theo chỉ định chỉnh nha/dự phòng]."], "tm": ["Răng [R] mọc [lệch gần/ngang/thẳng], [một phần/ngầm hoàn toàn] dưới nướu.", "Nướu trùm răng [R] sưng đỏ, ấn đau, [có/không] mủ.", "Răng [R] sâu mặt [...]; răng 7 kế bên sâu mặt xa [có/không].", "Há miệng [...] mm; hạch dưới hàm [không sờ thấy/sờ thấy, đau].", "Phim: chân răng [...] , liên quan ống thần kinh răng dưới [...]."], "dx": ["K01.1 – Răng mọc kẹt: răng [R] mọc kẹt [lệch gần/ngang/...].", "K05.2 – Viêm quanh răng [nha chu] cấp tính: viêm lợi trùm cấp răng [R]. Bệnh kèm: K01.1 – Răng mọc kẹt: răng [R] mọc kẹt.", "K01.0 – Răng ngầm: răng [R] ngầm hoàn toàn trong xương.", "K02.1 – Sâu ngà răng: sâu ngà răng [R] mặt [...].", "K00.6 – Rối loạn mọc răng: rối loạn mọc răng [R]."]}, {"t": "Điều trị tủy", "re": "dieu tri tuy rang (cua|coi|khon)|nhiem trung nhieu|truong hop dac biet", "ly": ["Đau nhức răng [R] dữ dội.", "Đau răng [R] về đêm.", "Sưng nướu / sưng má vùng răng [R].", "Nổi mụn mủ trên nướu răng [R].", "Răng [R] đổi màu / điều trị tủy theo chỉ định trước làm sứ."], "qt": ["Đau tự phát, đau nhiều về đêm khoảng [...] ngày; uống thuốc giảm đau [đỡ/không đỡ].", "Ê buốt kéo dài khi uống lạnh, sau đó đau tự phát [...] ngày.", "Đau khi cắn, cảm giác răng trồi cao [...] ngày.", "Sưng [...] ngày, [có/không] sốt; mụn mủ lúc xẹp lúc nổi khoảng [...].", "Răng [R] từng đau nhiều cách [...], nay hết đau, răng đổi màu."], "tm": ["Răng [R] sâu lớn sát/hở tủy; thử lạnh đau kéo dài > 10 giây; gõ [nhẹ/(−)].", "Răng [R] thử tủy (−), đổi màu thân răng.", "Răng [R] gõ dọc đau nhiều, lung lay độ [...], ngách lợi [...].", "Lỗ rò mặt [ngoài/trong] ngang chóp răng [R]; phim thấu quang chóp [...] mm.", "Sưng nướu/ngách lợi răng [R], ấn đau, [không có] lỗ rò."], "dx": ["K04.0 – Viêm tuỷ răng: viêm tủy không hồi phục răng [R].", "K04.1 – Hoại tử tuỷ răng: hoại tử tủy răng [R].", "K04.4 – Viêm quanh chóp răng cấp tính có nguồn gốc từ tuỷ răng: viêm quanh chóp cấp răng [R].", "K04.5 – Viêm quanh chóp răng mạn tính: viêm quanh chóp mạn răng [R], thấu quang chóp [...] mm.", "K04.6 – Áp xe quanh chóp răng có lỗ rò: áp xe quanh chóp răng [R] có lỗ rò. HOẶC K04.7 – Áp xe quanh chóp răng không có lỗ rò: áp xe quanh chóp răng [R] không có lỗ rò."]}, {"t": "Điều trị tủy lại (phụ thu nội nha)", "re": "dieu tri tuy lai", "ly": ["Răng [R] đã chữa tủy nay đau lại.", "Sưng / mụn mủ ở răng [R] đã chữa tủy.", "Phim phát hiện viêm chóp răng [R] đã chữa tủy.", "Chữa tủy lại trước khi làm sứ.", "Răng [R] đã chữa tủy bị sâu lại / bể miếng trám."], "qt": ["Răng [R] điều trị tủy tại [...] cách [...] năm; đau lại khi nhai khoảng [...].", "Sưng / mụn mủ khoảng [...], [đã/chưa] dùng thuốc.", "Không đau, phát hiện thấu quang chóp khi chụp phim kiểm tra.", "Miếng trám / mão trên răng [R] bể / rớt [...], để hở lâu ngày."], "tm": ["Phim: ống tủy răng [R] trám [thiếu/hở/vượt], thấu quang chóp [...] mm.", "Răng [R] gõ đau, lỗ rò mặt [...] ngang chóp.", "Răng [R] sâu tái phát dưới miếng trám / mão, lộ chất trám bít ống tủy.", "Răng [R] sưng ngách lợi, ấn đau, không lỗ rò."], "dx": ["K04.5 – Viêm quanh chóp răng mạn tính: viêm quanh chóp mạn răng [R] đã điều trị tủy, ống tủy trám [thiếu/hở].", "K04.4 – Viêm quanh chóp răng cấp tính có nguồn gốc từ tuỷ răng: viêm quanh chóp cấp răng [R] sau điều trị tủy.", "K04.6 – Áp xe quanh chóp răng có lỗ rò: áp xe quanh chóp răng [R] đã điều trị tủy, có lỗ rò. HOẶC K04.7 – Áp xe quanh chóp răng không có lỗ rò: áp xe quanh chóp răng [R] đã điều trị tủy, không lỗ rò.", "K02.1 – Sâu ngà răng: sâu tái phát răng [R] đã điều trị tủy."]}, {"t": "Mão sứ (toàn sứ, sứ kim loại) + cùi giả, chốt", "re": "^(rang (toan su|su)|cui gia)", "ly": ["Làm sứ bảo vệ răng [R] sau chữa tủy.", "Răng [R] vỡ lớn, muốn bọc sứ.", "Răng [R] xỉn màu / đổi màu, muốn bọc sứ.", "Răng mòn, ngắn, muốn phục hồi.", "Làm cầu răng thay răng [R] đã mất."], "qt": ["Răng [R] điều trị tủy tại [...] cách [...], hiện không đau.", "Răng [R] vỡ khi nhai [...] ngày, [ê/không đau].", "Răng [R] đổi màu sau [chữa tủy/chấn thương] khoảng [...].", "Hay nghiến răng ban đêm, răng mòn dần [...] năm.", "Mất răng [R] cách [...] năm do [nhổ/sâu], ăn nhai khó."], "tm": ["Răng [R] đã điều trị tủy, mất mô thân răng [...] thành; phim ống tủy trám [kín/...].", "Răng [R] sâu/vỡ lớn còn [...] thành, cần cùi giả [chốt sợi/kim loại].", "Răng [R] đổi màu [xám/nâu], thân răng [...].", "Mòn mặt nhai/rìa cắn nhóm răng [...], mất [...] mm chiều cao.", "Mất răng [R]; răng trụ [R], [R] [chắc/lung lay ...]; khoảng mất răng [...] mm."], "dx": ["Không gán mã chỉ vì chỉ định mão: Z01.2 – Khám răng: răng [R] đã điều trị tủy, mất mô thân răng [...].", "K02.1 – Sâu ngà răng: sâu ngà răng [R] mất mô thân răng lớn [...] thành.", "K03.7 – Đổi màu mô cứng sau mọc răng: đổi màu mô cứng răng [R] [sau điều trị tủy/do ...].", "K03.0 – Mòn răng quá mức: mòn răng quá mức [nhóm răng ...] do nghiến.", "K08.1 – Mất răng do tai nạn, do nhổ răng hoặc do bệnh nha chu khu trú: mất răng [R] do [nhổ/sâu/nha chu], khoảng mất răng [...] mm."]}, {"t": "Mặt dán sứ veneer", "re": "veneer|mat dan", "ly": ["Răng ố màu, tẩy trắng không cải thiện.", "Răng cửa nhỏ / thưa, muốn đều đẹp.", "Răng cửa mẻ, mòn rìa cắn.", "Muốn cải thiện thẩm mỹ nụ cười.", "Thay veneer / miếng trám thẩm mỹ cũ."], "qt": ["Răng sậm màu từ nhỏ, [đã/chưa] tẩy trắng.", "Kẽ thưa / răng nhỏ từ khi mọc, không đau.", "Mẻ rìa cắn [...] do [cắn vật cứng/nghiến], không ê buốt.", "Veneer / trám cũ làm cách [...] năm, nay đổi màu / bể."], "tm": ["Màu răng [...] theo bảng so màu; đổi màu [ngoại sinh/nội sinh].", "Răng [R] nhỏ / hình chêm; khe thưa [...] mm.", "Răng [R] mẻ / mòn rìa cắn [...] mm; men còn đủ để dán.", "Răng [R] lệch [trong/ngoài/xoay] nhẹ.", "Nướu khỏe, không sâu; khớp cắn [cắn phủ ... cắn chìa ...]; [có/không] nghiến."], "dx": ["K03.7 – Đổi màu mô cứng sau mọc răng: đổi màu mô cứng răng [nhóm răng ...].", "K00.2 – Bất thường kích thước và/ hoặc hình dạng răng: bất thường kích thước/hình dạng răng [R].", "K07.3 – Bất thường vị trí răng mặt: bất thường vị trí răng [R] [lệch/xoay/thưa] nhẹ.", "K03.1 – Mòn răng cơ học: mòn rìa cắn răng [R]. HOẶC K03.0 – Mòn răng quá mức: mòn răng quá mức do nghiến [nhóm răng ...].", "K00.3 – Răng đốm màu: răng đốm màu [nhóm răng ...]."]}, {"t": "Endocrown / Inlay-Onlay", "re": "endocrown|inlay|onlay", "ly": ["Phục hồi răng hàm [R] sau chữa tủy.", "Miếng trám lớn răng [R] bể.", "Răng [R] sâu lớn mặt nhai.", "Răng [R] mẻ múi."], "qt": ["Răng [R] điều trị tủy tại [...] cách [...], hiện không đau.", "Miếng trám cũ trám cách [...] năm, bể [...] ngày.", "Ê buốt khi ăn ngọt/lạnh, không đau tự phát.", "Mẻ múi khi nhai vật cứng [...] ngày, đau nhẹ khi cắn."], "tm": ["Răng [R] đã điều trị tủy, mất mô thân răng [...]; buồng tủy đủ sâu [...] mm cho endocrown.", "Răng [R] sâu/vỡ mặt nhai [...], còn thành [...]; thử lạnh (+).", "Răng [R] mẻ múi [...], đường nứt [không/có] lan xuống chân răng.", "Răng [R] miếng trám lớn hở bờ, sâu tái phát."], "dx": ["Không gán mã chỉ vì chỉ định endocrown/inlay: Z01.2 – Khám răng: răng [R] đã điều trị tủy, mất mô thân răng [...].", "K02.1 – Sâu ngà răng: sâu ngà răng [R] mất mô mặt nhai [...].", "K02.1 – Sâu ngà răng: sâu tái phát dưới miếng trám cũ răng [R].", "K03.0 – Mòn răng quá mức: mòn răng quá mức răng [R] do nghiến.", "Chưa gán mã: nứt răng [R] [mẻ múi/nứt thân], chờ xác định mức độ rồi chốt mã."]}, {"t": "Hàm tháo lắp làm mới", "re": "thao lap|ham khung|nhua cuong luc|^luoi|moc deo|mac cai bi|chot bi|rhein", "ly": ["Mất răng, ăn nhai khó.", "Mất răng, muốn làm răng giả tháo lắp.", "Hàm tháo lắp cũ lỏng / hư, muốn làm mới.", "Mất toàn bộ răng hàm [trên/dưới].", "Làm hàm tạm chờ cắm implant."], "qt": ["Mất răng [R] cách [...] năm do [nhổ/sâu/nha chu].", "Đang mang hàm [nhựa/khung] làm cách [...] năm, nay lỏng, đau khi nhai.", "Chưa từng mang răng giả.", "Mất toàn hàm [...] năm; ăn nhai rất khó, [có/không] tiểu đường."], "tm": ["Mất răng [liệt kê R]; Kennedy loại [...]; răng trụ [R] [chắc/lung lay].", "Sống hàm vùng mất răng [cao/thấp], niêm mạc [hồng/viêm].", "Mất răng toàn hàm [trên/dưới]; sống hàm tiêu [ít/nhiều]; lưỡi [...].", "Hàm cũ [lỏng/gãy/mòn răng giả]; niêm mạc dưới hàm [bình thường/viêm].", "Khớp cắn còn lại [...], khoảng cách liên hàm [...]."], "dx": ["K08.1 – Mất răng do tai nạn, do nhổ răng hoặc do bệnh nha chu khu trú: mất răng [R] do [nhổ/sâu/nha chu].", "K08.1 – Mất răng do tai nạn, do nhổ răng hoặc do bệnh nha chu khu trú: mất nhiều răng [liệt kê R], Kennedy loại [...].", "K08.1 – Mất răng do tai nạn, do nhổ răng hoặc do bệnh nha chu khu trú: mất răng toàn hàm [trên/dưới]. Bệnh kèm (nếu đã chẩn đoán): K08.2 – Teo sống hàm đã mất răng: teo sống hàm [trên/dưới] mức độ [...].", "K08.2 – Teo sống hàm đã mất răng: teo sống hàm vùng mất răng [...]."]}, {"t": "Sửa hàm tháo lắp (ron, vá, đệm, thêm móc)", "re": "^ron\\b|va ham|dem ham|them moc", "ly": ["Hàm tháo lắp bị lỏng.", "Gãy nền hàm / gãy răng giả.", "Gãy / lỏng móc hàm.", "Đau, loét dưới hàm giả.", "Nhổ thêm răng, cần thêm răng vào hàm."], "qt": ["Hàm làm cách [...] năm tại [...], lỏng dần [...] tháng.", "Hàm rơi / cắn vật cứng gãy [...] ngày.", "Đau dưới hàm khi nhai [...] ngày.", "Mới nhổ răng [R] ngày [...], hàm cũ còn dùng được."], "tm": ["Hàm [nhựa/khung] [lỏng/gãy nền/gãy móc răng R/mất răng giả].", "Nền hàm không khít, sống hàm tiêu [...].", "Niêm mạc dưới hàm [đỏ/loét] vùng [...] kích thước [...] mm.", "Răng [R] mới nhổ, vết nhổ [lành/...]; hàm cũ thiếu răng tương ứng."], "dx": ["Không gán mã nếu chỉ hỏng hàm: hàm [nhựa/khung] [lỏng/gãy/...], không tổn thương niêm mạc.", "K12.1 – Các dạng khác của viêm miệng: viêm/loét niêm mạc dưới hàm giả vùng [...].", "K08.1 – Mất răng do tai nạn, do nhổ răng hoặc do bệnh nha chu khu trú: mất thêm răng [R], cần thêm răng vào hàm cũ.", "K08.2 – Teo sống hàm đã mất răng: teo sống hàm vùng mất răng làm hàm lỏng."]}, {"t": "Nẹp răng chấn thương, đặt chốt", "re": "^nep|dat chot", "ly": ["Va đập / té ngã, răng [R] lung lay.", "Răng [R] bị lún / trồi / lệch sau chấn thương.", "Răng [R] bật ra khỏi ổ răng.", "Răng [R] lung lay do nha chu, muốn cố định.", "Gãy răng [R] sau chấn thương."], "qt": ["Chấn thương do [té xe/va đập/...] lúc [giờ, ngày ...], cách [...] giờ.", "Răng [R] bật khỏi ổ, được [giữ trong sữa/nước muối/khô] [...] phút.", "Đau khi cắn, [có/không] chảy máu, [có/không] chấn thương vùng khác.", "Răng lung lay dần do nha chu khoảng [...], đã điều trị nha chu [...]."], "tm": ["Răng [R] lung lay độ [...], [lún/trồi/lệch ...] mm; nướu rách [...].", "Răng [R] mất khỏi ổ / đã cắm lại; ổ răng [...].", "Răng [R] gãy [men/ngà/lộ tủy]; thử tủy [...].", "Phim: [không/có] gãy chân răng, gãy xương ổ răng [...].", "Răng [R] lung lay độ [...] do tiêu xương nha chu [...]."], "dx": ["S03.2 – Sai khớp răng do chấn thương: sai khớp răng [R] do chấn thương [lung lay/lún/trồi], ngày [...].", "S03.2 – Sai khớp răng do chấn thương: sai khớp hoàn toàn (bật khỏi ổ) răng [R] do chấn thương, đã cắm lại.", "S02.5 – Gãy răng do chấn thương: gãy răng [R] do chấn thương [gãy men/ngà/lộ tủy].", "K05.3 – Viêm quanh răng [nha chu] mạn tính: viêm nha chu mạn, răng [R] lung lay độ [...], chỉ định nẹp cố định."]}, {"t": "Gắn hột xoàn", "re": "hot xoan", "ly": ["Gắn đá / hột xoàn thẩm mỹ răng [R].", "Đá gắn cũ bị rớt, gắn lại.", "Thay vị trí / loại đá gắn."], "qt": ["Nhu cầu thẩm mỹ, không đau, không ê buốt.", "Đá gắn cách [...] tháng, rớt [...] ngày.", "Chưa từng gắn đá; không ê buốt răng [R]."], "tm": ["Răng [R] men nguyên vẹn, không sâu, không trám; nướu khỏe.", "Răng [R] có vết trắng đục / sâu men (hoãn gắn, điều trị trước).", "Răng [R] vị trí gắn cũ: men [...], còn keo cũ [...]."], "dx": ["Z01.2 – Khám răng: khám răng, không phát hiện bệnh lý răng [R]; yêu cầu gắn đá thẩm mỹ.", "K02.0 – Sâu men răng: sâu men răng [R] (hoãn gắn đá, điều trị trước).", "K03.7 – Đổi màu mô cứng sau mọc răng: đổi màu mô cứng răng [R] [...] (tư vấn trước khi gắn)."]}, {"t": "Gắn lại răng sứ", "re": "gan lai rang", "ly": ["Răng sứ [R] bị bung / rớt.", "Răng sứ [R] lung lay.", "Đau / ê dưới răng sứ [R].", "Hôi miệng, nhét thức ăn quanh răng sứ."], "qt": ["Làm sứ tại [...] cách [...] năm; bung [...] ngày, còn giữ mão.", "Răng sứ lung lay [...], đau nhẹ khi nhai.", "Ê buốt / đau dưới mão khoảng [...].", "Chảy máu nướu quanh răng sứ, nhét thức ăn [...]."], "tm": ["Mão [R] còn nguyên, cùi răng [lành/sâu], chiều cao cùi [đủ/thiếu].", "Cùi răng [R] sâu tái phát bờ [...]; thử tủy [...].", "Mão [R] hở bờ, nướu quanh mão đỏ, chảy máu khi thăm khám.", "Phim: chóp răng [R] [bình thường/thấu quang ... mm], ống tủy [...]."], "dx": ["Không gán mã bệnh răng cho mão bung: phục hình [mão/cầu] răng [R] bung, cùi răng lành.", "K02.1 – Sâu ngà răng: sâu thứ phát dưới mão cũ răng [R].", "K04.5 – Viêm quanh chóp răng mạn tính: viêm quanh chóp mạn răng [R] dưới mão.", "K05.1 – Viêm lợi [nướu] mạn tính: viêm nướu mạn quanh phục hình răng [R]."]}, {"t": "Chỉnh nha (sớm, mắc cài, khay trong)", "re": "chinh nha|nieng", "ly": ["Răng khấp khểnh, mọc lệch.", "Răng hô / vẩu.", "Móm (cắn ngược).", "Răng thưa.", "Cắn hở, không cắn đứt thức ăn bằng răng cửa."], "qt": ["Răng mọc lệch từ khi thay răng, không đau.", "Gia đình có người [hô/móm]; thói quen [mút tay/đẩy lưỡi/thở miệng] [...].", "Mất răng sữa sớm [R] lúc [...] tuổi.", "Chưa từng chỉnh nha / đã chỉnh nha tại [...] cách [...]."], "tm": ["Răng chen chúc [hàm trên/dưới] mức độ [nhẹ/vừa/nặng], thiếu chỗ [...] mm.", "Cắn chìa [...] mm, cắn phủ [...] mm; tương quan răng 6 hạng [I/II/III].", "Cắn ngược răng trước [R–R]; [có/không] trượt hàm khi cắn.", "Khe thưa [...] mm vùng [...]; cắn hở [trước/bên] [...] mm.", "Đường giữa lệch [...] mm; phân tích phim sọ nghiêng: [...]."], "dx": ["K07.3 – Bất thường vị trí răng mặt: răng chen chúc [hàm trên/dưới] mức độ [...].", "K07.2 – Bất thường tương quan cung răng: bất thường tương quan cung răng hạng [II/III] [hô/móm].", "K07.4 – Khớp cắn lệch, không xác định: khớp cắn lệch, cắn hở [trước/bên] [...] mm.", "K07.3 – Bất thường vị trí răng mặt: khe thưa răng [...] khoảng [...] mm.", "K00.6 – Rối loạn mọc răng: rối loạn mọc răng [R] sau mất sớm răng sữa."]}, {"t": "Implant đơn lẻ", "re": "tru implant|^implant", "ly": ["Mất răng [R], muốn cắm implant.", "Răng [R] hư không giữ được, muốn nhổ và cắm implant.", "Muốn thay cầu răng / hàm tháo lắp bằng implant.", "Răng [R] gãy do chấn thương."], "qt": ["Mất răng [R] cách [...] do [nhổ/sâu/chấn thương].", "Đang mang [cầu răng/hàm tháo lắp] [...] năm, không thoải mái.", "Bệnh toàn thân: [không/tiểu đường/tăng huyết áp/loãng xương, dùng thuốc ...]; hút thuốc [không/có].", "Răng [R] đã điều trị [...] nhưng thất bại."], "tm": ["Mất răng [R]; khoảng mất răng gần–xa [...] mm, khoảng liên hàm [...] mm.", "Sống hàm vùng [R] [đủ/hẹp], niêm mạc [...]; CBCT: xương cao [...] mm, rộng [...] mm.", "Răng [R] còn chân răng / gãy không bảo tồn, xương ổ [...].", "Răng kế cận [R], [R] [chắc/...]; vệ sinh răng miệng [...]."], "dx": ["K08.1 – Mất răng do tai nạn, do nhổ răng hoặc do bệnh nha chu khu trú: mất răng [R] do [nhổ/sâu/chấn thương].", "K08.1 – Mất răng do tai nạn, do nhổ răng hoặc do bệnh nha chu khu trú: mất răng [R]. Bệnh kèm: K08.2 – Teo sống hàm đã mất răng: teo sống hàm vùng [R], xương còn [...] mm.", "K08.3 – Chân răng còn sót: chân răng [R] còn sót, chỉ định nhổ + cắm implant.", "S02.5 – Gãy răng do chấn thương: gãy răng [R] do chấn thương, không bảo tồn được."]}, {"t": "Phục hình trên implant", "re": "tren implant|thanh bar", "ly": ["Làm răng sứ trên implant đã cắm.", "Mão trên implant [R] bị lỏng / bung.", "Mão trên implant [R] bị mẻ / vỡ sứ."], "qt": ["Cắm implant [R] ngày [...] tại [...], sau [...] tháng, không đau.", "Mão lỏng / bung khoảng [...] ngày, [có/không] đau.", "Mẻ sứ khi nhai vật cứng [...] ngày."], "tm": ["Implant [R] ổn định, nướu quanh implant hồng, không chảy máu, không mủ.", "Mão trên implant [R] [lỏng/bung], vít [...]; nướu quanh implant [...].", "Mão [R] mẻ sứ [...]; khớp cắn [...]. Phim: xương quanh implant [...]."], "dx": ["Không gán mã bệnh cho tình trạng đã cắm implant: Z01.2 – Khám răng: implant vị trí [R] đã tích hợp xương, chờ phục hình.", "Không gán mã bệnh: phục hình trên implant [R] [lỏng vít/bung/mẻ sứ], implant ổn định.", "K08.2 – Teo sống hàm đã mất răng: teo sống hàm quanh implant [R], tiêu xương [...] mm."]}, {"t": "Ghép xương / Nâng xoang", "re": "ghep xuong|mang xuong|nang xoang", "ly": ["Cắm implant nhưng thiếu xương.", "Mất răng lâu, sống hàm tiêu.", "Nhổ răng, ghép xương bảo tồn ổ răng.", "Nâng xoang khi cắm implant hàm trên sau."], "qt": ["Mất răng [R] cách [...] năm.", "Đã mang hàm tháo lắp [...] năm.", "Răng [R] sắp nhổ do [...]; muốn giữ xương cho implant.", "Bệnh toàn thân [...]; viêm xoang [không/có]."], "tm": ["CBCT: xương vùng [R] cao [...] mm, rộng [...] mm.", "Khoảng cách từ đỉnh sống hàm đến đáy xoang vùng [R] [...] mm.", "Ổ răng [R] sau nhổ [còn/mất] thành [ngoài/trong].", "Sống hàm vùng [R] hẹp / thấp, niêm mạc [...]."], "dx": ["K08.2 – Teo sống hàm đã mất răng: teo sống hàm vùng mất răng [R], xương cao [...] mm, rộng [...] mm.", "K08.1 – Mất răng do tai nạn, do nhổ răng hoặc do bệnh nha chu khu trú: mất răng [R]. Bệnh kèm: K08.2 – Teo sống hàm đã mất răng: teo sống hàm vùng [R], đáy xoang thấp [...] mm.", "K08.1 – Mất răng do tai nạn, do nhổ răng hoặc do bệnh nha chu khu trú: mất răng [R] sau nhổ, ghép xương bảo tồn ổ răng.", "K08.3 – Chân răng còn sót: chân răng [R] còn sót, nhổ + ghép xương bảo tồn."]}, {"t": "Implant toàn hàm All-on-4 / All-on-6", "re": "all on", "ly": ["Mất toàn bộ răng hàm [trên/dưới].", "Hàm tháo lắp lỏng, muốn răng cố định.", "Răng còn lại lung lay nhiều, muốn làm cả hàm.", "Ăn nhai kém, muốn phục hồi toàn hàm."], "qt": ["Mất răng dần trong [...] năm do [sâu/nha chu].", "Mang hàm tháo lắp [...] năm, lỏng, đau, ăn nhai kém.", "Bệnh toàn thân: [không/tiểu đường/tăng huyết áp/tim mạch ...], thuốc đang dùng [...].", "Hút thuốc [không/có, ... điếu/ngày]."], "tm": ["Mất răng toàn hàm [trên/dưới]; sống hàm [...].", "Còn răng [R], lung lay độ [...], tiêu xương nặng.", "CBCT: xương vùng trước [...] mm, vùng sau [...] mm; xoang hàm [...]; ống thần kinh [...].", "Khoảng liên hàm [...] mm; đường cười [...]; khớp cắn đối diện [...]."], "dx": ["K08.1 – Mất răng do tai nạn, do nhổ răng hoặc do bệnh nha chu khu trú: mất răng toàn hàm [trên/dưới].", "K08.1 – Mất răng do tai nạn, do nhổ răng hoặc do bệnh nha chu khu trú: mất răng toàn hàm [trên/dưới]. Bệnh kèm: K08.2 – Teo sống hàm đã mất răng: teo sống hàm [trên/dưới] mức độ [...].", "K05.3 – Viêm quanh răng [nha chu] mạn tính: viêm nha chu mạn nặng, răng còn lại [R] lung lay độ [...], chỉ định nhổ toàn bộ.", "K08.3 – Chân răng còn sót: chân răng [R] còn sót, nhổ trước khi cắm implant toàn hàm."]}],
  /* Thứ tự nhận diện nhóm dịch vụ — dòng nào khớp trước thì lấy nhóm đó */
  DAU_HIEU: [
    ['chetuygt',    /che tuy gian tiep/],
    ['chetuytt',    /che tuy truc tiep/],
    ['thaolaptoan', /thao lap toan ham|mat rang toan ham/],
    ['thaolapban',  /thao lap ban ham|mat nhieu rang/],
    ['su',          /rang su|boc rang|phuc hinh su/],
    ['caovoi',      /cao voi|voi rang|cao rang|chay mau nuou|hoi mieng|nha chu/],
    ['tieuphau',    /tieu phau|rang khon|rang ngam|moc lech|moc ngam/],
    ['tuy',         /dieu tri tuy|chua tuy|noi nha|den tuy|ton thuong tuy/],
    ['nho',         /nho rang|chan rang|lung lay/],
    ['nieng',       /nieng|chinh nha|mac cai|rang ho|rang mom|lech lac/],
    ['implant',     /implant|cay ghep/],
    ['thaolapban',  /thao lap|ham gia/],
    ['tay',         /tay trang|o vang|xin mau/],
    ['tram',        /tram|sau rang|rang thua|sau mat nhai/],
  ],
  /* Lý do vào viện: đúng một dòng cho mỗi dịch vụ, chép từ mẫu */
  get lyDo(){ return Object.keys(this.MAU).map(k => this.MAU[k].lyDo); },
  /* Đoán nhóm dịch vụ từ một câu lý do vào viện */
  nhomDV(lyDo){
    const t = Combo.norm(lyDo || '');
    if (!t) return '';
    for (let i = 0; i < this.DAU_HIEU.length; i++)
      if (this.DAU_HIEU[i][1].test(t)) return this.DAU_HIEU[i][0];
    return '';
  },
  /* Khách làm nhiều việc cùng lúc thì gom gợi ý của mọi dịch vụ đã tick */
  nhomDS(lyDo){
    const cau = String(lyDo || '').split(';').map(x => x.trim()).filter(Boolean);
    const ds = [];
    (cau.length ? cau : ['']).forEach(x => {
      const k = this.nhomDV(x); if (k && ds.indexOf(k) < 0) ds.push(k);
    });
    return ds;
  },
  gom(lyDo, truong, mac){
    const ra = [];
    this.nhomDS(lyDo).forEach(k => {
      const m = this.MAU[k]; if (!m) return;
      [].concat(m[truong] || []).forEach(x => { if (x && ra.indexOf(x) < 0) ra.push(x); });
    });
    return ra.length ? ra : (mac || []);
  },
  /* Mẫu có chỗ trống "[R]", "[...]", "......" — khớp với bất cứ gì đã điền vào đó */
  khop(mau, dong){
    const m = Combo.norm(mau || '').trim().replace(/([^.])\.$/, '$1');
    const re = new RegExp('^' + m.split(/\.{3,}|…+|\[[^\]]*\]/).map(x => x.trim()
      .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('.*?') + '\\.?$');
    return re.test(Combo.norm(dong || '').trim());
  },
  /* Các nhóm dịch vụ (trong MENU) mà khách đang làm: theo tên dịch vụ của đợt / kế hoạch,
     và theo câu lý do vào viện đã chọn. Có dịch vụ khác thì bỏ nhóm "Khám & chụp phim". */
  nhomMN(lyDo, dvs){
    const ra = [];
    const them = i => { if (ra.indexOf(i) < 0) ra.push(i); };
    [].concat(dvs || []).forEach(t => {
      const n = Combo.norm(t || '').trim(); if (!n) return;
      this.MENU.forEach((g, i) => { if (new RegExp(g.re).test(n)) them(i); });
    });
    String(lyDo || '').split(/\s*[\n;]\s*/).filter(Boolean).forEach(c =>
      this.MENU.forEach((g, i) => { if (g.ly.some(x => this.khop(x, c))) them(i); }));
    return ra.length > 1 ? ra.filter(i => i !== 0) : ra;
  },
  /* Danh sách sổ ra chia mục: mỗi dịch vụ một mục "§ tên", cuối cùng là gợi ý chung cũ */
  chiaMuc(lyDo, dvs, truong, cu){
    const nh = this.nhomMN(lyDo, dvs);
    if (!nh.length) return cu;
    const ra = [], co = new Set();
    nh.forEach(i => { const g = this.MENU[i];
      ra.push('§ ' + g.t); g[truong].forEach(x => { ra.push(x); co.add(x); }); });
    const con = (cu || []).filter(x => !co.has(x));
    return con.length ? ra.concat(['§ Gợi ý chung'], con) : ra;
  },
  /* Menu lý do: nhóm của dịch vụ đang làm lên trước, rồi đủ 28 nhóm, cuối là mẫu chung */
  lyDoMN(dvs){
    const dau = this.nhomMN('', dvs);
    const thu = dau.concat(this.MENU.map((g, i) => i).filter(i => dau.indexOf(i) < 0));
    const ra = [];
    thu.forEach(i => { ra.push('§ ' + this.MENU[i].t); this.MENU[i].ly.forEach(x => ra.push(x)); });
    return ra.concat(['§ Mẫu chung'], this.lyDo);
  },
  quaTrinh: ['Đau âm ỉ vài ngày nay, tăng về đêm', 'Ê buốt khi ăn nóng lạnh, chưa đau tự phát',
    'Phát hiện tình cờ khi khám định kỳ', 'Sưng đau 2–3 ngày, có sốt nhẹ'],
  qtCho(lyDo, dvs){ return this.chiaMuc(lyDo, dvs, 'qt', this.gom(lyDo, 'qt', this.quaTrinh)); },
  tmCho(lyDo, dvs){ return this.chiaMuc(lyDo, dvs, 'tm', this.gom(lyDo, 'tm', this.trongMieng)); },
  clsCho(lyDo){
    const rieng = this.gom(lyDo, 'cls', []);
    return ['Không'].concat(rieng, this.canLamSang.filter(x => x !== 'Không'))
      .filter((x, i, a) => a.indexOf(x) === i);
  },
  ttCho(lyDo){ return this.gom(lyDo, 'tt', this.tomTat); },
  dxCho(lyDo, dvs){ return this.chiaMuc(lyDo, dvs, 'dx', this.gom(lyDo, 'dx', [])); },
  khCho(lyDo){ return this.gom(lyDo, 'kh', []); },
  danCho(lyDo){ return this.gom(lyDo, 'dan', []); },
  /* Các buổi điều trị cho Phiếu theo dõi — theo đúng mẫu phòng khám */
  buoiCho(lyDo){
    const ra = [];
    this.nhomDS(lyDo).forEach(k => {
      const m = this.MAU[k]; if (!m) return;
      (m.buoi || []).forEach(b => ra.push({
        nhom: k, ten: m.ten, l: b.l || '',
        db: [b.l ? b.l + ':' : '', b.db || (b.l ? '' : m.db), b.db2 || ''].filter(Boolean).join(' ').trim() || m.db,
        cd: b.cd || '', dan: m.dan || '',
      }));
    });
    return ra;
  },
  /* Danh sách ICD cho ô chẩn đoán: mã hợp với dịch vụ lên trước, còn lại theo sau */
  icdCho(lyDo, dvs){
    const uu = [];
    this.nhomMN(lyDo, dvs).forEach(i => this.MENU[i].dx.forEach(x => {
      const m = (x.match(/^([A-Z]\d{2}(\.\d+)?)\s*[–-]/) || [])[1];
      if (m && uu.indexOf(m) < 0) uu.push(m); }));
    this.nhomDS(lyDo).forEach(k => ((this.MAU[k] || {}).icd || [])
      .forEach(m => { if (uu.indexOf(m) < 0) uu.push(m); }));
    const het = icdOptions();
    if (!uu.length) return het;
    const dau = uu.map(ma => het.find(x => x.s === ma)).filter(Boolean)
      .map(x => Object.assign({}, x, {s: x.s + ' · hay gặp'}));
    const daCo = new Set(uu);
    return dau.concat(het.filter(x => !daCo.has(x.s)));
  },
  trongMieng: ['Bình thường', 'Sâu ngà', 'Sâu ngà sâu, gõ dọc đau', 'Tủy hoại tử, gõ dọc đau',
    'Viêm nướu, cao răng nhiều', 'Túi nha chu sâu > 5mm', 'Răng lung lay độ I', 'Răng lung lay độ II',
    'Răng lung lay độ III', 'Lỗ dò vùng chóp', 'Mô nướu hồng, không sưng', 'Vỡ lớn thân răng, còn chân răng'],
  tienSu: ['Không','Tăng huyết áp','Đái tháo đường','Bệnh tim mạch','Hen suyễn','Viêm dạ dày',
    'Đang dùng thuốc chống đông','Rối loạn đông máu','Phụ nữ có thai','Phụ nữ cho con bú'],
  diUng: ['Không','Penicillin','Lidocaine','Thuốc tê nhóm Amide','Aspirin / NSAID','Hải sản','Sulfamid'],
  toanThan: ['Bình thường','Tỉnh táo, tiếp xúc tốt','Không sốt, mạch đều','Sốt nhẹ','Da niêm hồng hào'],
  ngoaiMieng: ['Bình thường','Sưng nề vùng má','Hạch dưới hàm sờ thấy, di động','Há miệng hạn chế',
    'Khớp thái dương hàm kêu khi há ngậm','Mất cân xứng hai bên mặt','Môi, má không tổn thương'],
  trongMieng: ['Bình thường','Sâu ngà','Sâu ngà sâu, gõ dọc đau','Tủy hoại tử, gõ dọc đau',
    'Viêm nướu, cao răng nhiều','Túi nha chu sâu > 5mm','Răng lung lay độ I','Răng lung lay độ II',
    'Răng lung lay độ III','Lỗ dò vùng chóp','Mô nướu hồng, không sưng','Vỡ lớn thân răng, còn chân răng'],
  canLamSang: ['Không',
    'Chụp phim quanh chóp',
    'Chụp phim toàn cảnh (Panorex)',
    'Chụp phim sọ nghiêng (Cephalo)',
    'Chụp CT Cone Beam',
    'Xét nghiệm công thức máu',
    'Máu chảy — máu đông (TS – TC)',
    'Đông máu: TQ (PT) — INR',
    'Đông máu: TCK (APTT)',
    'Định lượng Fibrinogen',
    'Đường huyết mao mạch',
    'HbA1c',
    'Đo huyết áp',
    'HBsAg — Anti HCV — HIV (trước phẫu thuật)'],
  tomTat: ['Bệnh nhân tỉnh, tiếp xúc tốt, đến khám vì đau răng','Tình trạng toàn thân ổn định, tổn thương khu trú tại răng',
    'Không có chống chỉ định can thiệp nha khoa'],
  tienLuong: ['Tiên lượng tốt, hồi phục sau 3–5 ngày',
    'Có thể ê buốt nhẹ vài ngày sau điều trị, tự hết',
    'Có thể sưng, đau nhẹ 2–3 ngày sau thủ thuật',
    'Nguy cơ chảy máu kéo dài nếu không tuân thủ dặn dò',
    'Nguy cơ tê môi – cằm tạm thời khi can thiệp gần ống thần kinh',
    'Kết quả thẩm mỹ phụ thuộc tình trạng mô nướu và xương'],
  ngheNghiep: ['Nông dân','Công nhân','Học sinh','Sinh viên','Giáo viên','Buôn bán','Nội trợ',
    'Công chức','Lái xe','Hưu trí','Tự do'],
  danToc: ['Kinh','Khmer','Hoa','Chăm'],
  quanHe: ['Vợ','Chồng','Con','Cha','Mẹ','Anh','Chị','Em','Người giám hộ'],
  nguyCo: ['Phản ứng thuốc','Suy hô hấp - tuần hoàn','Chảy máu','Nhiễm trùng','Tử vong'],
  ppTT: ['Phẫu thuật mở','Phẫu thuật nội soi','Thủ thuật'],
  ppGM: ['Mê nội khí quản','Mê mask thanh quản','Mê tĩnh mạch','Tê tủy sống','Tê ngoài màng cứng',
    'Tê đám rối thần kinh','Tiền mê + Tê tại chỗ','Khác'],
  tinhChat: ['Cấp cứu','Bán cấp','Chương trình/Phiên'],
  ykien: ['Tiếp tục điều trị tại phòng khám theo phương thức đã giải thích.',
    'Tiếp tục điều trị, không xét nghiệm hay can thiệp gì thêm.','Khác'],
};

/* ---------- Đợt điều trị ---------- */
const Dot = {
  cua(cid){ return (db.episodes || []).filter(e => e.customerId === cid).sort((a,b)=>(a.tuNgay||'')<(b.tuNgay||'')?1:-1); },
  dangChon(c){
    const ds = this.cua(c.id);
    if (!ds.length) return null;
    return ds.find(e => e.id === App.state.dotSel) || ds[0];
  },
  mucCua(ep){ return ep ? db.treatments.filter(t => t.episodeId === ep.id) : []; },
  chon(id){ App.state.dotSel = id; App.render(); },

  form(id){
    const c = custById(App.state.custSel); if (!c) { App.toast('Chưa chọn khách hàng'); return; }
    const e = id ? (db.episodes||[]).find(x=>x.id===id) : {tuNgay: todayISO(), status:'Đang điều trị'};
    const r = c.record || {};
    /* Hạng mục chọn được: chưa thuộc đợt nào, hoặc đã thuộc chính đợt này */
    const muc = db.treatments.filter(t => t.customerId === c.id && (!t.episodeId || t.episodeId === id));
    App.modal(id ? 'Sửa đợt điều trị' : 'Mở đợt điều trị mới', `
    <form class="form-grid" onsubmit="Dot.save(event,'${id||''}')">
      <div class="f full"><label>Tên đợt điều trị</label>
        <input name="ten" required value="${h(e.ten||'')}" placeholder="Vd: Điều trị tủy + bọc sứ R36"></div>
      <div class="f"><label>Từ ngày</label><input type="date" name="tuNgay" value="${h(e.tuNgay||todayISO())}" required></div>
      <div class="f"><label>Đến ngày (để trống nếu đang làm)</label><input type="date" name="denNgay" value="${h(e.denNgay||'')}"></div>
      <div class="f"><label>Bác sĩ phụ trách</label><select name="doctorId">
        <option value="">— chưa phân —</option>
        ${db.staff.filter(s=>s.active!==false&&!laDemo(s)).map(s=>`<option value="${s.id}"${e.doctorId===s.id?' selected':''}>${h(s.name)}</option>`).join('')}</select></div>
      <div class="f"><label>Trạng thái</label><select name="status">
        ${['Đang điều trị','Hoàn tất','Tạm dừng'].map(x=>`<option${e.status===x?' selected':''}>${x}</option>`).join('')}</select></div>
      <div class="f full"><label>Lý do vào viện</label>
        ${Combo.html('cbDotLyDo','lyDo', e.lyDo||r.lyDo||'', GY.lyDo, 'Gõ hoặc chọn gợi ý')}</div>
      <div class="f full"><label>Chẩn đoán chính (ICD)</label>
        ${Combo.html('cbDotDx','chanDoan', icdName(e.chanDoan||r.chanDoan)||'', icdOptions(), 'Gõ tên bệnh hoặc mã ICD')}</div>
      <div class="f full"><label>Bệnh kèm theo</label>
        ${Combo.html('cbDotDx2','chanDoanKem', icdName(e.chanDoanKem||r.chanDoanKem)||'', icdOptions(), 'Gõ tên bệnh hoặc mã ICD')}</div>
      <div class="f full"><label>Kế hoạch điều trị</label>
        <textarea name="keHoach" placeholder="Mỗi dòng một việc">${h(e.keHoach||r.keHoach||'')}</textarea></div>
      <div class="f full"><label>Các dịch vụ trong đợt này (chọn được nhiều)</label>
        <div class="check-list">${muc.length ? muc.map(t=>`<label><input type="checkbox" name="muc" value="${t.id}"${t.episodeId===id?' checked':''}>
          ${h(t.name)}${t.tooth?' — R'+h(t.tooth):''} <span class="sub-line">${money(t.price)} · ${h(t.status)}</span></label>`).join('')
          : '<span class="sub-line">Chưa có hạng mục nào rảnh. Thêm ở tab Điều trị trước.</span>'}</div></div>
      <div class="form-actions full">
        ${id?`<button type="button" class="btn danger" onclick="Dot.del('${id}')">Xóa đợt</button><span class="spacer"></span>`:''}
        <button type="button" class="btn" onclick="App.closeModal()">Hủy</button><button class="btn primary">Lưu</button></div>
    </form>`);
  },
  save(ev, id){
    ev.preventDefault();
    const f = ev.target, d = Object.fromEntries(new FormData(f).entries());
    const c = custById(App.state.custSel);
    d.chanDoan = icdCode(d.chanDoan); d.chanDoanKem = icdCode(d.chanDoanKem);
    if (!db.episodes) db.episodes = [];
    let e = id && db.episodes.find(x=>x.id===id);
    if (!e) { e = {id: uid(), customerId: c.id, phieu: {}}; db.episodes.push(e); }
    Object.assign(e, {ten:d.ten, tuNgay:d.tuNgay, denNgay:d.denNgay, doctorId:d.doctorId,
      status:d.status, lyDo:d.lyDo, chanDoan:d.chanDoan, chanDoanKem:d.chanDoanKem, keHoach:d.keHoach});
    /* Gán / gỡ hạng mục vào đợt */
    const chon = [...f.querySelectorAll('[name="muc"]:checked')].map(x=>x.value);
    db.treatments.forEach(t => {
      if (t.customerId !== c.id) return;
      if (chon.includes(t.id)) t.episodeId = e.id;
      else if (t.episodeId === e.id) t.episodeId = '';
    });
    App.state.dotSel = e.id;
    save(); App.closeModal(); App.render(); App.toast('Đã lưu đợt điều trị ✓');
  },
  /* Chốt đợt: điền ngày kết thúc và chuyển trạng thái sang Hoàn tất */
  ketThuc(id){
    const e = (db.episodes||[]).find(x => x.id === id); if (!e) return;
    const con = db.treatments.filter(t => t.episodeId === id && t.status !== 'Hoàn tất' && t.status !== 'Báo giá');
    const X = String.fromCharCode(10);
    if (con.length && !confirm('Đợt này còn ' + con.length + ' hạng mục chưa xong:' + X + X
        + con.map(t => '• ' + t.name + (t.tooth ? ' (R' + t.tooth + ')' : '') + ' — ' + t.status).join(X)
        + X + X + 'Vẫn kết thúc đợt?')) return;
    e.denNgay = todayISO();
    e.status = 'Hoàn tất';
    e._up = Date.now();
    const c = custById(e.customerId);
    if (c) { if (!c.record) c.record = {}; c.record.denNgay = e.denNgay; c._up = Date.now(); }
    save(); App.closeModal(); App.render();
    App.toast('Đã kết thúc đợt "' + (e.ten||'') + '" ngày ' + fmtD(e.denNgay) + ' ✓');
  },

  del(id){
    if (!confirm('Xóa đợt điều trị này? Các hạng mục dịch vụ vẫn giữ nguyên, chỉ gỡ khỏi đợt.')) return;
    db.treatments.forEach(t => { if (t.episodeId === id) t.episodeId = ''; });
    db.episodes = (db.episodes||[]).filter(x => x.id !== id);
    if (App.state.dotSel === id) App.state.dotSel = null;
    save(); App.closeModal(); App.render(); App.toast('Đã xóa đợt');
  },
};

/* ---------- Bệnh án điện tử ---------- */
const HoSo = {
  /* Thứ tự đúng như phòng khám đánh số trên bộ giấy tờ */
  DS: [
    {k:'ba18',    ten:'Bệnh án ngoại trú RHM',              ms:'MS: 16/BV-01'},
    {k:'tuvan',   ten:'Phiếu tư vấn + báo giá',             ms:''},
    {k:'theodoi', ten:'Phiếu theo dõi điều trị',            ms:'MS: 36/BV2'},
    {k:'camket',  ten:'Giấy cam kết phẫu thuật, thủ thuật', ms:'MS: 01/BV2'},
    {k:'phieuthu',ten:'Phiếu thu (bảng chi tiết)',          ms:''},
  ],
  ten(k){ return (this.DS.find(x=>x.k===k)||{}).ten || k; },

  cham(n){ return '.'.repeat(n || 60); },
  gach(v, n){ return v ? h(v) : this.cham(n || 60); },
  o(danh, nhan){ return `<span class="o-tick">${danh ? '☒' : '☐'}</span> ${nhan}`; },
  /* BA-18 là bệnh án của KHÁCH, dùng chung cho mọi đợt — lưu ở c.record.
     Bốn phiếu còn lại (theo dõi, cam kết, thu, tư vấn) mới thuộc từng đợt. */
  KHACH: ['ba18'],
  cuaKhach(k){ return this.KHACH.includes(k); },
  dl(ep, k, c){
    if (this.cuaKhach(k)) return (c && c.record) || {};
    return ((ep && ep.phieu) || {})[k] || {};
  },

  dau(c, tieu, ms, phu){
    return `<table class="no-border pa-dau"><tr>
      <td style="width:32%;vertical-align:top">${h(db.clinic.authority || 'Sở Y tế An Giang')}<br><b>${h(db.clinic.legal || db.clinic.name)}</b></td>
      <td style="width:40%;text-align:center;vertical-align:top"><h1>${tieu}</h1>${phu || ''}</td>
      <td style="width:26%;vertical-align:top;font-size:11px">${ms ? h(ms) + '<br>' : ''}Số HS: ${h(c.soHS || '…………')}<br>Mã KH: ${h(c.code || '…………')}</td>
    </tr></table>`;
  },
  tuoi(c){
    if (!c.dob) return '';
    const d = new Date(c.dob + 'T00:00'), n = new Date();
    let t = n.getFullYear() - d.getFullYear();
    if (n.getMonth() < d.getMonth() || (n.getMonth() === d.getMonth() && n.getDate() < d.getDate())) t--;
    return t >= 0 ? String(t) : '';
  },
  ngayChu(iso){
    const d = iso ? new Date(iso + 'T00:00') : new Date();
    return `Ngày ${d.getDate()} tháng ${d.getMonth() + 1} năm ${d.getFullYear()}`;
  },
  bacSi(c, ep){
    if (ep && ep.doctorId) return staffById(ep.doctorId);
    const dem = {};
    db.treatments.filter(t => t.customerId === c.id && t.doctorId).forEach(t => dem[t.doctorId] = (dem[t.doctorId] || 0) + 1);
    return staffById(Object.keys(dem).sort((a,b)=>dem[b]-dem[a])[0])
      || (typeof Att !== 'undefined' ? Att.myStaff() : null) || null;
  },
  soDoChu(c, lop){
    const {dong, khung, note} = Tooth.tomTat(c, lop);
    const a = dong.map(x => 'R' + x.n + ': ' + h(x.mo)).join('; ');
    const b = khung.length ? ' — Hàm khung tháo lắp: ' + h(khung.join(' và ')) + (note ? ' (' + h(note) + ')' : '') : '';
    return a + b;
  },
  /* Hạng mục dùng cho một phiếu: đã chọn riêng thì theo lựa chọn, chưa thì lấy cả đợt */
  mucCho(ep, k, loc){
    const d = this.dl(ep, k);
    let ds = Dot.mucCua(ep);
    if (d.muc && d.muc.length) ds = ds.filter(t => d.muc.includes(t.id));
    else if (loc) ds = ds.filter(loc);
    return ds;
  },

  /* Vài dòng tóm tắt nội dung mỗi biểu mẫu đang có, để nhìn là biết đã đủ chưa */
  tomTat(k, c, ep){
    ep = ep || {};
    const d = this.dl(ep, k, c), r = c.record || {};
    if (k === 'ba18') {
      const dx = icdName(d.chanDoan || ep.chanDoan || r.chanDoan);
      const ly = d.lyDo || ep.lyDo || r.lyDo;
      return [ly && 'Lý do: ' + ly, dx && 'Chẩn đoán: ' + dx,
        (d.keHoach || ep.keHoach || r.keHoach) && 'Có kế hoạch điều trị'].filter(Boolean).join(' · ');
    }
    if (k === 'theodoi') {
      const n = ((r.dienBien) || []).length;
      return n ? n + ' lần diễn biến sẽ được in ra' : 'Chưa có diễn biến nào — thêm ở mục Quá trình điều trị';
    }
    if (k === 'camket') {
      const bs = staffById(d.bsId) || this.bacSi(c, ep);
      return [bs && 'BS ' + bs.name, (d.ppTT || []).join(', '),
        (d.nguyCo || []).length && (d.nguyCo.length + ' nguy cơ đã tick')].filter(Boolean).join(' · ');
    }
    if (k === 'phieuthu') {
      const ds = this.mucCho(ep, 'phieuthu', t => t.status !== 'Báo giá');
      const tong = ds.reduce((x, t) => x + (t.price || 0), 0);
      return ds.length ? ds.length + ' dịch vụ · ' + money(tong) + ' · còn lại ' + money(custDebt(c))
                       : 'Chưa có dịch vụ nào đã duyệt trong đợt này';
    }
    if (k === 'tuvan') {
      const bg = this.mucCho(ep, 'tuvan');
      const tong = bg.reduce((x, t) => x + (t.price || 0), 0);
      return bg.length ? 'Báo giá ' + bg.length + ' hạng mục · ' + money(tong) : 'Chưa gắn hạng mục nào vào đợt';
    }
    return '';
  },

  /* ---------- Bệnh án ngoại trú: MỘT bản cho mỗi khách, dùng suốt mọi đợt ---------- */
  /* ---------- Bệnh án điện tử: CHỈ 5 loại giấy tờ, không có mục nào khác ----------
     Chọn đợt điều trị và các mục phụ đều nằm bên trong từng giấy tờ, để khung ngoài
     gọn đúng một danh sách. */
  cardHTML(c){
    const r = c.record || {};
    const ep = Dot.dangChon(c);
    const daLapBA = !!(r.lyDo || r.chanDoan || (r.vanDe||[]).length);

    const dong = (d, i) => {
      const laKhach = this.cuaKhach(d.k);
      const daDien = laKhach ? daLapBA : !!(ep && ep.phieu && ep.phieu[d.k] && ep.phieu[d.k]._at);
      const ngay = (!laKhach && ep && ep.phieu && ep.phieu[d.k]) ? ep.phieu[d.k]._at : '';
      return `<div class="ho-so-file ${daDien?'da-dien':''}">
        <div class="hsf-so">${i + 1}</div>
        <div class="hsf-than">
          <div class="hsf-dau"><b>${h(d.ten)}</b>
            ${d.ms ? `<span class="hs-ms">${h(d.ms)}</span>` : ''}
            ${daDien ? `<span class="pill ok">Đã lập${ngay?' '+fmtD(ngay):''}</span>` : `<span class="pill warn">Chưa lập</span>`}</div>
          <div class="hsf-mo">${h(this.tomTat(d.k, c, ep)) || 'Sẽ lấy dữ liệu sẵn có của khách'}</div>
          ${typeof Ky !== 'undefined' ? Ky.dongTT(c, d.k) : ''}
        </div>
        <div class="hsf-nut">
          <button class="btn small primary" onclick="HoSo.dien('${d.k}')">${daDien?'Sửa':'Điền'}</button>
          <button class="btn small" onclick="HoSo.in('${d.k}')">${IC.print} In</button>
        </div></div>`;
    };

    return `<div class="card mb"><div class="card-h"><h2>Bệnh án điện tử</h2>
      <span class="hint">điền trên máy rồi in khổ A4</span>
      <button class="btn small" onclick="PDF.hop('${c.id}')" title="Kết xuất toàn bộ hồ sơ ra một tệp PDF">Xuất PDF</button>
      <button class="btn small" onclick="LT.hop('${c.id}')" title="Xuất tệp XML/JSON theo chuẩn trao đổi của Bộ Y tế">Kết xuất liên thông</button></div>
      <div class="card-b">${this.DS.map(dong).join('')}</div></div>`;
  },

  /* Đổi khách ở ô tìm trên đầu màn Bệnh án điện tử */
  onCustPick(v, inp){
    const c = (db.customers || []).find(x => custLabel(x) === v)
           || (db.customers || []).find(x => Combo.norm(custLabel(x)) === Combo.norm(v));
    if (!c) return;
    App.chonKhach(c.id);
    App.render();
  },

  /* ---------- Hộp thoại điền ---------- */
  dien(k){
    if (Perm.chan('suahoso', 'lập hoặc sửa hồ sơ bệnh án')) return;
    const c = custById(App.state.custSel); if (!c) { App.toast('Chưa chọn khách hàng'); return; }
    const ep = Dot.dangChon(c);
    /* Bệnh án ngoại trú là của khách nên lập được ngay, chưa cần đợt nào */
    if (!ep && !this.cuaKhach(k)) { App.toast('Mở một đợt điều trị trước đã'); Dot.form(); return; }
    const E = ep || {};
    const than = this['f_' + k];
    if (!than) { App.toast('Chưa có mẫu này'); return; }
    /* Giấy tờ đã có chữ ký của nhân viên y tế thì khóa. Sửa lén sau khi ký là đúng
       thứ mà quy định về truy vết muốn chặn — muốn sửa phải mở khóa và ghi lý do. */
    if (typeof Ky !== 'undefined' && Ky.daKhoa(Ky.oGiay(c, k))) {
      const o = Ky.oGiay(c, k);
      App.modal(this.ten(k) + ' — đã ký', `
        <div class="note-block warn-block"><b>Giấy tờ này đã được ký và đang khóa.</b>
          ${Ky.cuaNhanVien(o).map(x => `<br>${h(x.ten)}${x.chucDanh ? ' — ' + h(x.chucDanh) : ''} ký lúc ${h(Ky.gio(x.luc))}.`).join('')}
          <br><br>Muốn sửa nội dung thì mở khóa trước. Chữ ký cũ được giữ lại trong hồ sơ
          và việc mở khóa được ghi vào nhật ký lưu vết.</div>
        <div class="form-actions full">
          <button class="btn" onclick="App.closeModal()">Đóng</button>
          <button class="btn" onclick="Ky.hop('${k}')">Xem chữ ký</button>
          <button class="btn primary" onclick="Ky.moKhoa('${k}')">Mở khóa để sửa</button></div>`);
      return;
    }
    const ds = Dot.cua(c.id);
    App.modal('Điền ' + this.ten(k) + ' — ' + c.name, `
      ${this.cuaKhach(k)
        ? `<div class="note-block mb">Bệnh án của khách, dùng chung cho mọi đợt điều trị.
            Ô nào bỏ trống thì trên bản in để dòng chấm cho viết tay.</div>`
        : `<div class="f full mb"><label>Lập cho đợt điều trị</label>
            <select onchange="Dot.chon(this.value);HoSo.dien('${k}')">
              ${ds.map(e => `<option value="${e.id}"${e.id===E.id?' selected':''}>
                ${h(e.ten||'(chưa đặt tên)')} — ${fmtD(e.tuNgay)} · ${Dot.mucCua(e).length} dịch vụ</option>`).join('')}</select>
            <div class="combo-hint">${Dot.mucCua(E).length} dịch vụ trong đợt này.
              <button type="button" class="link-btn" onclick="Dot.form('${E.id}')">Sửa đợt</button> ·
              <button type="button" class="link-btn" onclick="Dot.form()">Mở đợt mới</button>.
              Ô nào bỏ trống thì trên bản in để dòng chấm cho viết tay.</div></div>`}
      <form class="form-grid" onsubmit="HoSo.luu(event,'${k}',0)">
        ${than.call(this, c, E)}
        <div class="form-actions full">
          <button type="button" class="btn" onclick="App.closeModal()">Hủy</button>
          <button class="btn">Lưu</button>
          <button type="button" class="btn primary" onclick="HoSo.luuVaIn(this,'${k}')">${IC.print} Lưu và in</button></div>
      </form>`);
  },
  luuVaIn(nut, k){
    const f = nut.closest('form');
    if (!f.reportValidity()) return;
    this.luu({preventDefault(){}, target: f}, k, 1);
  },
  luu(ev, k, inLuon){
    ev.preventDefault();
    const f = ev.target;
    const c = custById(App.state.custSel), ep = Dot.dangChon(c);
    if (!ep && !this.cuaKhach(k)) { App.toast('Chưa có đợt điều trị'); return; }
    const d = Object.fromEntries(new FormData(f).entries());
    /* Gom MỌI nhóm ô tick thành mảng. Trước đây liệt kê tay từng tên nên sót một cái
       là chỗ đó thành chuỗi, lúc in gọi .map lên chuỗi là văng lỗi. */
    new Set([...f.querySelectorAll('input[type="checkbox"][name]')].map(x => x.name)).forEach(n => {
      d[n] = [...f.querySelectorAll(`[name="${n}"]:checked`)].map(x => x.value);
    });
    /* Ghép các dòng đã tick với ô "Khác" thành một câu */
    ['lyDo','quaTrinh','diUng','tienSuBanThan','tienSuGiaDinh',
     'toanThan','ngoaiMieng','trongMieng','canLamSang','keHoach',
     'chanDoanMo','danDo'].forEach(n => {
      if (d[n + 'Tick'] === undefined && d[n + 'Khac'] === undefined) return;
      const ghep = (d[n + 'Tick'] || []).concat([this.motDong(d[n + 'Khac'])]).filter(Boolean).join('; ');
      /* Ô "Không" chỉ có ở ba mục tiền sử — không tick gì thì ghi thẳng "Không" */
      /* Không tick gì thì ghi thẳng nhãn bình thường của mục đó */
      const oK = f.querySelector(`[name="${n}Khong"]`), oB = f.querySelector(`[name="${n}Bat"]`);
      d[n] = ghep
        || (oK && oK.checked ? (oK.dataset.nhan || '') : '')
        || (oB && oB.checked ? (oB.dataset.nhan || '') : '');
      delete d[n + 'Tick']; delete d[n + 'Khac']; delete d[n + 'Khong']; delete d[n + 'Bat'];
    });
    /* Bảng diễn biến của phiếu theo dõi thuộc về hồ sơ khách, không thuộc phiếu */
    let themDong = 0;
    if (k === 'theodoi') themDong = this.ghiDienBien(c, d);
    if (d.chanDoan != null) d.chanDoan = icdCode(d.chanDoan);
    if (d.chanDoanKem != null) d.chanDoanKem = icdCode(d.chanDoanKem);
    d._at = todayISO();
    if (this.cuaKhach(k)) {
      /* Bệnh án của khách: gộp vào bản đang có, giữ nguyên quá trình điều trị
         và danh sách vấn đề vì hai thứ đó sửa ở chỗ khác. */
      const cu = c.record || {};
      c.record = Object.assign({}, cu, d, {dienBien: cu.dienBien || [], vanDe: cu.vanDe || []});
      c._up = Date.now();
    } else {
      if (!ep.phieu) ep.phieu = {};
      ep.phieu[k] = d;
      ep._up = Date.now();
    }
    save(); App.closeModal(); App.render();
    App.toast('Đã lưu ' + this.ten(k) + ' ✓' + (themDong ? ' · thêm ' + themDong + ' buổi' : ''));
    if (inLuon) this.in(k);
  },
  in(k){
    const c = custById(App.state.custSel); if (!c) { App.toast('Chưa chọn khách hàng'); return; }
    const ep = Dot.dangChon(c);
    if (!ep && !this.cuaKhach(k)) { App.toast('Mở một đợt điều trị trước đã'); Dot.form(); return; }
    const fn = this['p_' + k];
    if (!fn) { App.toast('Chưa có mẫu này'); return; }
    if (k === 'ba18') { this.chonInBA18(); return; }
    /* In kèm khối chữ ký điện tử: bản giấy phải nói rõ ai đã ký bản điện tử và
       mã kiểm tra, nếu không cầm tờ giấy ra ngoài là mất hết dấu vết ký. */
    const kyHTML = (typeof Ky !== 'undefined') ? Ky.khoiIn(c, k) : '';
    App.print(fn.call(this, c, ep || {}) + kyHTML, undefined, this.ten(k) + ' — ' + (c.name || ''));
  },

  /* Mọi mục nhiều tuỳ chọn trong bệnh án dùng chung một kiểu menu sổ: bấm vào ô
     thì sổ danh sách, gõ để lọc, tick được nhiều dòng. Dòng đã chọn nằm trong ô chữ
     phía trên — sửa thẳng ở đó (điền số răng vào chỗ "......") hoặc gõ thêm.
     Ô chữ (name = <mục>Khac) chính là dữ liệu lưu; lúc lưu ghép thành câu ngăn bằng ;
     y như cách bệnh án vẫn lưu xưa nay, nên bản cũ mở ra vẫn đúng. */
  tachCau(v){ return String(v||'').split(';').map(x => x.trim()).filter(Boolean); },
  /* Ô nhiều dòng -> một câu ngăn bằng ; */
  motDong(v){ return String(v || '').split(/\s*[\n;]\s*/).map(x => x.trim()).filter(Boolean).join('; '); },
  _mDs: {},
  menuChon(ten, ds, dong, o){
    o = o || {};
    this._mDs[ten] = ds;
    return `<div class="ldm" id="mn_${ten}"${o.bat ? ' data-bat="1"' : ''}>
      <div class="ldm-o">
        <textarea name="${ten}Khac" id="mnTxt_${ten}" rows="${Math.max(2, dong.length)}"
          placeholder="${h(o.goiY || 'Bấm vào đây để chọn — chọn được nhiều dòng, sửa hoặc gõ thêm thẳng vào ô này')}"
          onfocus="HoSo.mnMo('${ten}',true)" onclick="HoSo.mnMo('${ten}',true)" oninput="HoSo.mnGo('${ten}')">${h(dong.join('\n'))}</textarea>
        <button type="button" class="ldm-mui" title="Mở / đóng danh sách" onclick="HoSo.mnMo('${ten}')">▾</button>
      </div>
      <div class="ldm-menu" id="mnMenu_${ten}" hidden>
        <input type="search" id="mnTim_${ten}" placeholder="${h(o.tim || 'Gõ để tìm…')}" autocomplete="off"
          oninput="HoSo.mnLoc('${ten}')" onkeydown="HoSo.mnPhim(event,'${ten}')">
        <div class="ldm-ds" id="mnDs_${ten}">${this.mnDsHTML(ten)}</div>
        <div class="ldm-chan"><span class="sub-line">Chỗ "......" (số răng) điền thẳng vào ô phía trên.</span>
          <button type="button" class="btn small" onclick="HoSo.mnMo('${ten}',false)">Xong</button></div>
      </div></div>`;
  },
  mnDsHTML(ten){
    return (this._mDs[ten] || []).map((x, i) => /^§ /.test(x) ? `<div class="ldm-nhom">${h(x.slice(2))}</div>`
      : `<label class="tick-d" data-i="${i}">
      <input type="checkbox" onchange="HoSo.mnChon('${ten}',${i},this.checked)"> <span>${h(x)}</span></label>`).join('')
      || '<span class="sub-line">Chưa có gợi ý — chọn lý do vào viện ở trên, hoặc gõ thẳng vào ô phía trên.</span>';
  },
  /* Lý do vào viện đổi -> thay danh sách gợi ý, giữ nguyên những dòng đã chọn trong ô chữ */
  mnDoiDs(ten, ds){
    this._mDs[ten] = ds;
    const b = document.getElementById('mnDs_' + ten); if (!b) return;
    b.innerHTML = this.mnDsHTML(ten);
    this.mnLoc(ten); this.mnDanhDau(ten);
  },
  /* Dòng trong ô chữ có ứng với mục mẫu i không — "......" khớp với bất cứ gì đã điền */
  mnKhop(ten, i, dongs){
    const m = (this._mDs[ten] || [])[i] || '';
    return dongs.findIndex(d => GY.khop(m, d));
  },
  mnDong(ten){ const t = document.getElementById('mnTxt_' + ten); return t ? t.value.split('\n') : []; },
  mnBao(ten){
    if (ten === 'lyDo' || ten === 'keHoach') this.doiLyDo();
    const w = document.getElementById('mn_' + ten);
    if (w && w.dataset.bat) this.coBenh('', ten);
  },
  mnGhi(ten, dongs){
    const t = document.getElementById('mnTxt_' + ten); if (!t) return;
    t.value = dongs.filter(x => x.trim()).join('\n');
    t.rows = Math.max(2, t.value.split('\n').length);
    this.mnBao(ten);
  },
  mnDanhDau(ten){
    const dongs = this.mnDong(ten);
    document.querySelectorAll(`#mnDs_${ten} [data-i]`).forEach(l =>
      l.querySelector('input').checked = this.mnKhop(ten, +l.dataset.i, dongs) >= 0);
  },
  mnMo(ten, mo){
    const m = document.getElementById('mnMenu_' + ten); if (!m) return;
    if (mo === undefined) mo = m.hidden;
    if (mo === !m.hidden) return;
    if (mo) document.querySelectorAll('.ldm-menu:not([hidden])').forEach(x => x.hidden = true);
    m.hidden = !mo;
    if (!mo) return;
    this.mnDanhDau(ten);
    if (!this._mnNghe) {
      this._mnNghe = true;
      /* Bấm ra ngoài thì đóng menu đang mở */
      document.addEventListener('mousedown', e => {
        document.querySelectorAll('.ldm-menu:not([hidden])').forEach(x => {
          const w = x.closest('.ldm');
          if (w && !w.contains(e.target)) x.hidden = true;
        });
      });
    }
  },
  mnGo(ten){
    const t = document.getElementById('mnTxt_' + ten);
    t.rows = Math.max(2, t.value.split('\n').length);
    this.mnDanhDau(ten); this.mnBao(ten);
  },
  mnChon(ten, i, co){
    const dongs = this.mnDong(ten).filter(x => x.trim());
    const k = this.mnKhop(ten, i, dongs);
    if (co && k < 0) dongs.push(this._mDs[ten][i]);
    if (!co && k >= 0) dongs.splice(k, 1);
    this.mnGhi(ten, dongs);
  },
  mnLoc(ten){
    const s = document.getElementById('mnTim_' + ten); if (!s) return;
    const q = Combo.norm(s.value).split(/\s+/).filter(Boolean);
    document.querySelectorAll(`#mnDs_${ten} [data-i]`).forEach(l => {
      const t = Combo.norm(this._mDs[ten][+l.dataset.i]);
      l.hidden = !q.every(w => t.includes(w));
    });
    /* Tiêu đề mục (dịch vụ) không còn dòng nào hiện thì ẩn luôn */
    let td = null, co = false;
    const xong = () => { if (td) td.hidden = !co; };
    [...(document.getElementById('mnDs_' + ten) || {children: []}).children].forEach(x => {
      if (x.classList.contains('ldm-nhom')) { xong(); td = x; co = false; }
      else if (!x.hidden) co = true;
    });
    xong();
  },
  /* Enter: tick/bỏ dòng đầu tiên đang hiện. Esc: đóng menu. */
  mnPhim(e, ten){
    if (e.key === 'Escape') { e.preventDefault(); this.mnMo(ten, false); return; }
    if (e.key !== 'Enter') return;
    e.preventDefault();
    const l = [...document.querySelectorAll(`#mnDs_${ten} [data-i]`)].find(x => !x.hidden);
    if (!l) return;
    const o = l.querySelector('input'); o.checked = !o.checked; this.mnChon(ten, +l.dataset.i, o.checked);
    e.target.select();
  },

  lyDoMenu(ds, daLuu, nhan){
    return `<div class="f full"><label>${nhan}</label>${this.menuChon('lyDo', ds, this.tachCau(daLuu), {
      goiY: 'Bấm vào đây để chọn lý do — chọn được nhiều dòng, sửa hoặc gõ thêm thẳng vào ô này',
      tim: 'Gõ để tìm: sâu, nhổ, implant, niềng…'})}</div>`;
  },
  /* Mục chọn nhiều dòng thường (quá trình bệnh lý, chẩn đoán theo mẫu, dặn dò) */
  tickDong(id, ten, ds, daLuu, nhan, ghiChu){
    return `<div class="f full"><label>${nhan}</label>${this.menuChon(ten, ds, this.tachCau(daLuu))}
      ${ghiChu?`<div class="combo-hint">${ghiChu}</div>`:''}</div>`;
  },

  /* Đổi lý do thì đổi luôn danh sách gợi ý quá trình bệnh lý bên dưới */
  doiLyDo(){
    const f = document.querySelector('#modalBody form'); if (!f) return;
    const ly = [...f.querySelectorAll('[name="lyDoTick"]:checked')].map(x => x.value)
      .concat([this.motDong((f.querySelector('[name="lyDoKhac"]')||{}).value)]).join('; ');
    const c = custById(App.state.custSel), dv = this.dvDang(c, c && Dot.dangChon(c));
    if (document.getElementById('mnDs_lyDo')) this.mnDoiDs('lyDo', GY.lyDoMN(dv));
    this.veLaiTick('tkQT',  'quaTrinhTick',   GY.qtCho(ly, dv));
    this.veLaiTick('tkTM',  'trongMiengTick', GY.tmCho(ly, dv), 1);
    this.veLaiTick('tkCLS', 'canLamSangTick', GY.clsCho(ly), 1);
    this.veLaiTick('tkDX',  'chanDoanMoTick', GY.dxCho(ly, dv));
    this.veLaiTick('tkDan', 'danDoTick',      GY.danCho(ly));
    const icd = GY.icdCho(ly, dv);
    Combo.setOpts('gy_dx', icd); Combo.setOpts('gy_dx2', icd);
    const oTT = document.getElementById('ttMau');
    if (oTT) oTT.innerHTML = '<option value="">— chọn câu mẫu —</option>'
      + GY.ttCho(ly).map(x => `<option value="${h(x)}">${h(x)}</option>`).join('');
  },
  /* Tên các dịch vụ khách đang làm: dịch vụ gắn vào đợt + các dòng ô Kế hoạch điều trị */
  dvDang(c, ep, keHoach){
    const o = document.getElementById('mnTxt_keHoach');
    const kh = o ? o.value : (keHoach || '');
    return (ep ? Dot.mucCua(ep).map(t => t.name || '') : []).concat(String(kh).split(/\s*[\n;]\s*/))
      .map(x => x.replace(/\s+—\s+R.*$/, '').trim()).filter(Boolean);
  },
  /* Câu lý do vào viện đang tick — dùng chung cho mọi ô gợi ý bám theo dịch vụ */
  lyDoDang(c, ep){
    const f = document.querySelector('#modalBody form');
    if (f && (f.querySelector('[name="lyDoTick"]') || f.querySelector('[name="lyDoKhac"]')))
      return [...f.querySelectorAll('[name="lyDoTick"]:checked')].map(x => x.value)
        .concat([this.motDong((f.querySelector('[name="lyDoKhac"]') || {}).value)]).filter(Boolean).join('; ');
    const r = (c || {}).record || {};
    return r.lyDo || (ep || {}).lyDo || '';
  },
  chenTomTat(v){
    if (!v) return;
    const o = document.querySelector('#modalBody [name="tomTat"]'); if (!o) return;
    o.value = (o.value.trim() ? o.value.trim() + ' ' : '') + v;
  },
  /* Vẽ lại một danh sách tick, giữ nguyên những dòng người dùng đã tick */
  veLaiTick(id, ten, ds, giuDongKhong){
    this.mnDoiDs(ten.replace(/Tick$/, ''), giuDongKhong ? ds.filter(x => !this.laKhong(x)) : ds);
  },

  /* Hai ô riêng: "Bình thường" và "Bất thường" (hoặc "Không" / "Có") — theo đúng
     khuôn mẫu giấy tờ, mỗi bên một ô vuông để tick. Hai ô loại trừ nhau. Tick một
     dòng bên dưới hoặc gõ ô Ghi rõ thì tự chuyển sang "Bất thường". */
  laKhong(v){ const t = Combo.norm(v || ''); return !t || t === 'khong' || t === 'binh thuong'; },
  nhanBat(nhanKhong){ return Combo.norm(nhanKhong) === 'binh thuong' ? 'Bất thường' : 'Có'; },
  tickKhong(id, ten, ds, daLuu, nhan, ghiChu, nhanKhong, macDinhBT){
    nhanKhong = nhanKhong || 'Không';
    const nBat = this.nhanBat(nhanKhong);
    /* Khám trong miệng thì mặc định KHÔNG tick "Bình thường" — khách đã đến khám thì
       trong miệng gần như luôn có gì đó, tick sẵn bình thường dễ ký nhầm. */
    const khong = daLuu ? this.laKhong(daLuu) : (macDinhBT !== false);
    const bat = daLuu ? !this.laKhong(daLuu) : false;
    const cau = khong ? [] : this.tachCau(daLuu);
    return `<div class="f full"><label>${nhan}</label>
      <div class="tick-doi">
        <label class="tick-d tick-khong"><input type="checkbox" name="${ten}Khong" data-nhan="${h(nhanKhong)}"${khong ? ' checked' : ''}
          onchange="HoSo.doiKhong('${id}','${ten}',this.checked)"> <span>${h(nhanKhong)}</span></label>
        <label class="tick-d tick-bat"><input type="checkbox" name="${ten}Bat" data-nhan="${h(nBat)}"${bat ? ' checked' : ''}
          onchange="HoSo.doiBat('${id}','${ten}',this.checked)"> <span>${h(nBat)}, ghi rõ:</span></label>
      </div>
      ${this.menuChon(ten, ds.filter(x => !this.laKhong(x)), cau, { bat: 1,
        goiY: 'Bấm vào đây để chọn dòng ' + nBat.toLowerCase() + ' — chọn được nhiều dòng, sửa hoặc gõ thêm thẳng vào ô này' })}
      ${ghiChu ? `<div class="combo-hint">${ghiChu}</div>` : ''}</div>`;
  },
  /* Tick ô bình thường -> bỏ hết dòng bất thường và xóa ô ghi rõ */
  doiKhong(id, ten, bat){
    const f = document.querySelector('#modalBody form'); if (!f) return;
    const oBat = f.querySelector(`[name="${ten}Bat"]`);
    if (!bat) return;
    if (oBat) oBat.checked = false;
    f.querySelectorAll(`[name="${ten}Tick"]`).forEach(x => x.checked = false);
    const o = f.querySelector(`[name="${ten}Khac"]`); if (o) { o.value = ''; o.rows = 2; }
    this.mnDanhDau(ten);
  },
  /* Tick ô bất thường -> bỏ ô bình thường */
  doiBat(id, ten, bat){
    const f = document.querySelector('#modalBody form'); if (!f || !bat) return;
    const k = f.querySelector(`[name="${ten}Khong"]`); if (k) k.checked = false;
  },
  /* Tick một dòng bất thường hoặc gõ ghi rõ -> tự chuyển sang ô bất thường */
  coBenh(id, ten){
    const f = document.querySelector('#modalBody form'); if (!f) return;
    const coTick = !!f.querySelector(`[name="${ten}Tick"]:checked`);
    const ro = ((f.querySelector(`[name="${ten}Khac"]`) || {}).value || '').trim();
    const k = f.querySelector(`[name="${ten}Khong"]`), bt = f.querySelector(`[name="${ten}Bat"]`);
    if (coTick || ro) { if (k) k.checked = false; if (bt) bt.checked = true; }
  },

  /* Tóm tắt bệnh án tự viết từ những gì đã điền: hành chính + lý do vào viện +
     khám trong miệng + chẩn đoán. Bác sĩ sửa lại được, không ép. */
  cauTomTat(c){
    const f = document.querySelector('#modalBody form');
    const lay = n => {
      if (!f) return '';
      const tk = [...f.querySelectorAll(`[name="${n}Tick"]:checked`)].map(x => x.value);
      const kh = this.motDong((f.querySelector(`[name="${n}Khac"]`)||{}).value);
      const bt = f.querySelector(`[name="${n}Khong"]`);
      const ghep = tk.concat(kh ? [kh] : []).filter(Boolean).join('; ');
      return ghep || (bt && bt.checked ? (bt.dataset.nhan || '') : '');
    };
    const nam = c.dob ? c.dob.slice(0, 4) : '';
    const tuoi = this.tuoi(c);
    const p = [];
    p.push('Bệnh nhân ' + (c.gender ? c.gender.toLowerCase() : '') +
      (nam ? ', sinh năm ' + nam : '') + (tuoi ? ' (' + tuoi + ' tuổi)' : ''));
    const ly = lay('lyDo');
    if (ly) p.push('đến khám vì ' + ly.charAt(0).toLowerCase() + ly.slice(1).replace(/\.$/, ''));
    let cau = p.join(', ') + '.';
    const tm = lay('trongMieng');
    if (tm && !this.laKhong(tm)) cau += ' Khám trong miệng thấy: ' + tm + '.';
    else if (tm) cau += ' Khám trong miệng bình thường.';
    const dx = f ? icdName(icdCode(((f.querySelector('[name="chanDoan"]')||{}).value) || '')) : '';
    if (dx) cau += ' Chẩn đoán: ' + dx + '.';
    return cau.replace(/\s+/g, ' ').trim();
  },
  vietTomTat(){
    const c = custById(App.state.custSel); if (!c) return;
    const o = document.querySelector('#modalBody [name="tomTat"]');
    if (o) { o.value = this.cauTomTat(c); App.toast('Đã viết tóm tắt — sửa lại tùy ý'); }
  },

  /* Mục V. Kế hoạch điều trị — danh sách dịch vụ sẽ làm trong đợt này.
     Gợi ý lấy từ bảng giá phòng khám nhưng CHỈ TÊN, không kèm giá (bản in bệnh án
     không phải chỗ bàn tiền — tiền nằm ở phiếu báo giá và phiếu thu). */
  khoiKeHoach(c, ep, daLuu){
    const cau = this.tachCau(daLuu);
    /* Dịch vụ đã gắn vào đợt và dịch vụ đã vạch trên sơ đồ kế hoạch — gợi ý sẵn */
    /* Bỏ dòng công nợ (điều chỉnh / chuyển sổ cũ) — không phải dịch vụ điều trị */
    const tuDot = Dot.mucCua(ep).filter(t => !/công nợ/i.test(t.name || ''))
      .map(t => t.name + (t.tooth ? ' — R' + String(t.tooth).replace(/^R/i, '') : ''));
    const tuSoDo = Object.keys(c.teethKH || {}).map(Number).filter(n => !isNaN(n))
      .sort((a,b)=>a-b).flatMap(n => Cust.dvRang(c, n).map(x => x.ten + ' — R' + n));
    const mau = GY.khCho(this.lyDoDang(c, ep));
    const goiY = tuDot.concat(tuSoDo).concat(mau);
    /* Danh sách sổ ra = gợi ý theo đợt/sơ đồ/lý do (đứng đầu) + toàn bộ tên dịch vụ trong
       bảng giá (chỉ tên, không giá). Ô để trống như các mục trên — bấm vào thì sổ menu ra chọn;
       không điền sẵn cả loạt nữa (cũ: ô dài cả chục dòng, trông như danh sách chứ không như menu). */
    const daCo = new Set();
    const ds = goiY.concat(Svc.goiY().map(x => x[0])).filter(x => {
      const k = Combo.norm(x || ''); if (!k || daCo.has(k)) return false; daCo.add(k); return true; });
    return `<div class="f full"><label>V. Kế hoạch điều trị</label>${this.menuChon('keHoach', ds, cau, {
        goiY: 'Bấm vào đây để chọn dịch vụ — chọn được nhiều dòng, ghi thêm thứ tự làm, hẹn tái khám… thẳng vào ô này',
        tim: 'Gõ tên dịch vụ: trám, nhổ, implant, cạo vôi…' })}
      <div class="combo-hint">Danh sách lấy từ bảng giá phòng khám — chỉ tên dịch vụ, không kèm giá.</div></div>`;
  },

  /* VII. Thời gian điều trị — từ ngày đầu tiên đến ngày kết thúc.
     Điền sẵn: ngày đầu = đợt sớm nhất (hoặc diễn biến sớm nhất); ngày kết thúc để trống
     cho tới khi lễ tân bấm "Kết thúc đợt điều trị". */
  ngayDau(c){
    const ds = (db.episodes||[]).filter(e => e.customerId === c.id).map(e => e.tuNgay).filter(Boolean)
      .concat(((c.record||{}).dienBien||[]).map(v => v.date).filter(Boolean));
    return ds.sort()[0] || '';
  },
  ngayCuoi(c){
    const ds = (db.episodes||[]).filter(e => e.customerId === c.id).map(e => e.denNgay).filter(Boolean);
    return ds.sort().pop() || '';
  },
  khoiThoiGian(c){
    const r = c.record || {};
    const ep = Dot.dangChon(c);
    const dangMo = (db.episodes||[]).filter(e => e.customerId === c.id && !e.denNgay);
    return `<div class="f"><label>VII. Điều trị từ ngày</label>
        <input type="date" name="tuNgay" value="${h(r.tuNgay || this.ngayDau(c))}"></div>
      <div class="f"><label>Đến ngày</label>
        <input type="date" name="denNgay" value="${h(r.denNgay || this.ngayCuoi(c))}"></div>
      <div class="f"><label>Ngày ký bệnh án</label>
        <input type="date" name="ngayKy" value="${h(r.ngayKy || r.denNgay || this.ngayCuoi(c) || this.ngayDau(c) || todayISO())}">
        <div class="combo-hint">Ngày này in vào <b>cả hai ô ký</b> — Bác sỹ điều trị và Đại diện cơ sở.
          Điền sẵn theo ngày kết thúc đợt, sửa lại tùy ý.</div></div>
      <div class="f full">${ep && !ep.denNgay
        ? `<div class="note-block">Đợt <b>${h(ep.ten||'')}</b> đang mở${dangMo.length>1?` (còn ${dangMo.length} đợt chưa đóng)`:''}.
            Xong hẳn thì bấm nút dưới — phần mềm điền ngày kết thúc và chuyển đợt sang <b>Hoàn tất</b>.
            <div class="form-actions" style="justify-content:flex-start;margin-top:8px">
              <button type="button" class="btn small" onclick="Dot.ketThuc('${ep.id}')">Kết thúc đợt điều trị</button></div></div>`
        : `<div class="note-block">${ep ? `Đợt <b>${h(ep.ten||'')}</b> đã kết thúc ngày <b>${fmtD(ep.denNgay)}</b>.`
            : 'Chưa có đợt điều trị nào.'}</div>`}</div>`;
  },

  /* Ô nhập kèm gợi ý */
  oGY(id, name, val, ds, nhan, rong){
    return `<div class="f ${rong?'full':''}"><label>${nhan}</label>
      ${Combo.html('gy_'+id, name, val || '', ds, 'Gõ hoặc chọn gợi ý')}</div>`;
  },
  tickDS(name, ds, daChon, nhan){
    const c = daChon || [];
    return `<div class="f full"><label>${nhan}</label><div class="check-list">
      ${ds.map(x=>`<label><input type="checkbox" name="${name}" value="${h(x)}"${c.includes(x)?' checked':''}> ${h(x)}</label>`).join('')}
    </div></div>`;
  },
  tickMuc(ep, k, loc){
    const d = this.dl(ep, k);
    const ds = Dot.mucCua(ep).filter(loc || (()=>true));
    const chon = d.muc && d.muc.length ? d.muc : ds.map(t=>t.id);
    if (!ds.length) return `<div class="f full"><div class="note-block">Đợt này chưa có dịch vụ nào phù hợp. Bấm <b>Sửa đợt</b> để gắn dịch vụ.</div></div>`;
    return `<div class="f full"><label>Dịch vụ đưa vào phiếu (bỏ tick nếu không muốn in)</label>
      <div class="check-list">${ds.map(t=>`<label><input type="checkbox" name="muc" value="${t.id}"${chon.includes(t.id)?' checked':''}>
        ${h(t.name)}${t.tooth?' — R'+h(t.tooth):''} <span class="sub-line">${money(t.price)}</span></label>`).join('')}</div></div>`;
  },
};

/* ================= Nội dung từng biểu mẫu =================
   f_<mẫu> = các ô để điền trên máy · p_<mẫu> = bản in khổ A4 */
Object.assign(HoSo, {

  /* ---------- 1. Bệnh án ngoại trú RHM (BA-18) ---------- */
  /* Mục A lấy thẳng từ phần hành chính của khách — hiện ra để soát, sửa thì bấm
     "Sửa hồ sơ khách", không nhập lại ở đây cho khỏi lệch hai nơi. */
  khoiA(c){
    const r = c.record || {};
    const A = [
      ['1. Họ và tên', (c.name||'').toUpperCase()],
      ['2. Ngày sinh', c.dob ? fmtD(c.dob) + (this.tuoi(c) ? ' · ' + this.tuoi(c) + ' tuổi' : '') : ''],
      ['3. Giới tính', c.gender],
      ['4. Điện thoại', c.phone],
      ['5. Nghề nghiệp', c.job || r.job],
      ['6. Dân tộc', c.ethnic || r.danToc],
      ['7. Quốc tịch', c.nation || r.quocTich || 'Việt Nam'],
      ['8. Địa chỉ', fullAddr(c)],
      ['9. Đối tượng', c.doiTuong],
      ['10. Số thẻ BHYT', c.bhyt],
      ['11. Số căn cước', c.cccd],
      ['12. Thân nhân báo tin', c.kinName ? c.kinName + (c.kinPhone ? ' · ' + c.kinPhone : '')
        + (c.kinAddr ? ' · ' + c.kinAddr : '') : ''],
      ['13. Nơi làm việc', c.noiLamViec],
    ];
    const thieu = A.filter(x => !x[1]).length;
    return `<div class="f full"><label>A. Thông tin chung
        <span class="sub-line">lấy từ hồ sơ khách${thieu?` · còn ${thieu} mục trống`:' · đã đủ'}</span></label>
      <div class="ba-a">${A.map(([k, v]) => `<div class="ba-o ${v?'':'trong'}">
        <span class="ba-k">${h(k)}</span><span class="ba-v">${v ? h(v) : '— chưa có —'}</span></div>`).join('')}</div>
      <div class="combo-hint">Mục này <b>không nhập ở đây</b> — sửa trong hồ sơ khách để hai nơi khỏi lệch.
        <button type="button" class="link-btn" onclick="Cust.form('${c.id}')">Sửa hồ sơ khách</button></div></div>`;
  },

  /* Các dịch vụ khách đã làm — chỉ để bác sĩ nhìn khi điền, nằm ở form f_ba18
     nên không bao giờ lên bản in (bản in là p_ba18). Không tính dòng "Báo giá". */
  khoiDVDaLam(c, ep){
    const ds = (db.treatments || []).filter(t => t.customerId === c.id && t.status !== 'Báo giá')
      .sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    const dong = ds.map(t => `<tr${ep && t.episodeId === ep.id ? ' style="background:var(--accent-soft,rgba(14,126,107,.08))"' : ''}>
        <td class="num">${t.date ? fmtD(t.date) : '—'}</td>
        <td><b>${h(t.name || 'Dịch vụ')}</b>${t.group ? `<br><span class="sub-line">${h(t.group)}</span>` : ''}</td>
        <td class="num">${h(t.tooth || '—')}</td>
        <td><span class="pill ${trangThaiMau(t.status)}">${h(t.status || '')}</span></td></tr>`).join('');
    return `<div class="f full"><label>Dịch vụ khách đã làm
        <span class="sub-line">chỉ để xem · không in vào bệnh án${ds.length ? ' · ' + ds.length + ' dịch vụ' : ''}${ep ? ' · dòng tô màu thuộc đợt này' : ''}</span></label>
      ${ds.length ? `<div class="tbl-wrap" style="max-height:240px;overflow:auto"><table class="tbl">
        <thead><tr><th>Ngày</th><th>Dịch vụ</th><th>Răng</th><th>Trạng thái</th></tr></thead>
        <tbody>${dong}</tbody></table></div>`
        : '<div class="note-block">Khách này chưa có dịch vụ nào (không tính báo giá).</div>'}</div>`;
  },

  f_ba18(c, ep){
    const d = c.record || {}, r = d;
    const g = (k, fb) => d[k] != null ? d[k] : (fb || '');
    const dv = this.dvDang(c, ep, g('keHoach', ep.keHoach || r.keHoach));
    return `
    ${this.khoiA(c)}
    ${this.khoiDVDaLam(c, ep)}
    ${this.lyDoMenu(GY.lyDoMN(dv), g('lyDo', ep.lyDo || r.lyDo), 'I. Lý do vào viện, vấn đề sức khỏe')}
    ${this.tickDong('tkQT','quaTrinh', GY.qtCho(g('lyDo', ep.lyDo || r.lyDo), dv), g('quaTrinh', r.quaTrinh),
      'II.1. Quá trình bệnh lý và diễn biến lâm sàng', 'Danh sách này <b>đổi theo lý do vào viện</b> đã tick ở trên.')}
    ${this.tickKhong('tkDiUng','diUng', GY.diUng, g('diUng', c.allergy), 'II.2. Dị ứng',
      'Mặc định tick <b>Không</b>. Tick một dị nguyên hoặc gõ vào ô Ghi rõ thì <b>Không</b> tự bỏ.')}
    ${this.tickKhong('tkTSBT','tienSuBanThan', GY.tienSu, g('tienSuBanThan', r.tienSuBanThan), 'Tiền sử bản thân')}
    ${this.tickKhong('tkTSGD','tienSuGiaDinh', GY.tienSu, g('tienSuGiaDinh', r.tienSuGiaDinh), 'Tiền sử gia đình')}
    <div class="f"><label>Mạch (lần/phút)</label><input name="mach" value="${h(g('mach'))}" placeholder="Vd: 78"></div>
    <div class="f"><label>Nhiệt độ (°C)</label><input name="nhietDo" value="${h(g('nhietDo'))}" placeholder="Vd: 37"></div>
    <div class="f"><label>Huyết áp (mmHg)</label><input name="huyetAp" value="${h(g('huyetAp'))}" placeholder="Vd: 120/80"></div>
    <div class="f"><label>Nhịp thở (lần/phút)</label><input name="nhipTho" value="${h(g('nhipTho'))}" placeholder="Vd: 18"></div>
    <div class="f"><label>Cân nặng (kg)</label><input name="canNang" value="${h(g('canNang'))}"></div>
    <div class="f"><label>Chiều cao (cm)</label><input name="chieuCao" value="${h(g('chieuCao'))}"></div>
    ${this.tickKhong('tkTT','toanThan', GY.toanThan, g('toanThan', r.toanThan), 'III.1. Khám toàn thân',
      'Mặc định tick <b>Bình thường</b>. Có gì bất thường thì tick vào, hoặc gõ ở ô Ghi rõ.', 'Bình thường')}
    ${this.tickKhong('tkNM','ngoaiMieng', GY.ngoaiMieng, g('ngoaiMieng', r.ngoaiMieng), 'III.2. Khám ngoài miệng', '', 'Bình thường')}
    ${this.tickKhong('tkTM','trongMieng', GY.tmCho(g('lyDo', ep.lyDo || r.lyDo), dv), g('trongMieng', r.trongMieng),
      'Khám trong miệng', 'Danh sách này <b>đổi theo lý do vào viện</b>. Mặc định <b>chưa tick</b> Bình thường — khách đến khám thì trong miệng thường có vấn đề.',
      'Bình thường', false)}
    ${this.tickKhong('tkCLS','canLamSang', GY.clsCho(g('lyDo', ep.lyDo || r.lyDo)), g('canLamSang', r.canLamSang),
      'III.3. Cận lâm sàng cần làm', 'Danh sách này <b>đổi theo dịch vụ</b> đã tick ở mục I, đúng theo mẫu phòng khám.', 'Không')}
    <div class="f full"><label>III.4. Tóm tắt bệnh án</label>
      <textarea name="tomTat" rows="3" placeholder="Bấm nút bên dưới để phần mềm tự viết từ những mục đã điền">${h(g('tomTat', r.tomTat))}</textarea>
      <div class="form-actions" style="justify-content:flex-start;margin-top:6px">
        <button type="button" class="btn small" onclick="HoSo.vietTomTat()">Tự viết từ các mục đã điền</button></div>
      <div style="margin-top:6px"><select id="ttMau" onchange="HoSo.chenTomTat(this.value);this.value=''">
        <option value="">— chọn câu mẫu —</option>
        ${GY.ttCho(g('lyDo', ep.lyDo || r.lyDo)).map(x => `<option value="${h(x)}">${h(x)}</option>`).join('')}</select></div>
      <div class="combo-hint">Câu mẫu theo hồ sơ phòng khám: <i>Bệnh nhân nam, sinh năm 1990 đến khám vì …,
        khám trong miệng thấy …</i> Viết xong sửa lại tùy ý.</div></div>
    <div class="f full"><label>IV. Chẩn đoán chính (ICD)</label>
      ${Combo.html('gy_dx','chanDoan', icdName(g('chanDoan', ep.chanDoan || r.chanDoan)) || '',
        GY.icdCho(g('lyDo', ep.lyDo || r.lyDo), dv), 'Gõ tên bệnh hoặc mã ICD')}
      <div class="combo-hint">Mã hay gặp với dịch vụ đã chọn ở trên được xếp lên đầu; gõ để tra cả bảng ICD.</div></div>
    ${this.tickDong('tkDX','chanDoanMo', GY.dxCho(g('lyDo', ep.lyDo || r.lyDo), dv), g('chanDoanMo'),
      'Chẩn đoán ghi theo mẫu (in kèm mã ICD)', 'Câu chữ lấy đúng từ mẫu bệnh án của phòng khám.')}
    <div class="f full"><label>Bệnh kèm theo</label>
      ${Combo.html('gy_dx2','chanDoanKem', icdName(g('chanDoanKem', ep.chanDoanKem || r.chanDoanKem)) || '',
        GY.icdCho(g('lyDo', ep.lyDo || r.lyDo), dv), 'Gõ tên bệnh hoặc mã ICD')}</div>
    ${this.khoiKeHoach(c, ep, g('keHoach', ep.keHoach || r.keHoach))}
    ${this.tickDong('tkDan','danDo', GY.danCho(g('lyDo', ep.lyDo || r.lyDo)), g('danDo'),
      'Hướng điều trị và dặn dò tiếp theo', 'In ở cuối <b>Phiếu theo dõi điều trị</b> (tờ số 3).')}
    ${this.khoiThoiGian(c)}
    <div class="f full"><label>Biến chứng (mã ICD, nếu có)</label>
      <input name="bienChung" value="${h(g('bienChung'))}" placeholder="Bỏ trống nếu không có"></div>
    <div class="note-block full"><b>C. Tổng kết bệnh án</b> — in ở trang 3. Điền khi kết thúc điều trị.</div>
    <div class="f full"><label>1. Tóm tắt quá trình bệnh lý và diễn biến lâm sàng</label>
      <textarea name="tkQuaTrinh" rows="3">${h(g('tkQuaTrinh'))}</textarea></div>
    <div class="f full"><label>2. Những dấu hiệu lâm sàng chính được ghi nhận</label>
      <textarea name="tkDauHieu" rows="3">${h(g('tkDauHieu'))}</textarea></div>
    <div class="f full"><label>3. Tóm tắt kết quả xét nghiệm, cận lâm sàng có giá trị chẩn đoán</label>
      <textarea name="tkXetNghiem" rows="2">${h(g('tkXetNghiem'))}</textarea></div>
    <div class="f full"><label>4. Phương pháp điều trị — Nội khoa</label>
      <textarea name="tkNoiKhoa" rows="2" placeholder="Bỏ trống = Không">${h(g('tkNoiKhoa'))}</textarea></div>
    <div class="f full"><label>4. Phương pháp điều trị — Phẫu thuật, thủ thuật</label>
      <textarea name="tkPhauThuat" rows="2" placeholder="Ghi rõ phương pháp">${h(g('tkPhauThuat'))}</textarea></div>
    <div class="f"><label>5. Tình trạng ra viện</label>
      <select name="tinhTrangRaVien">${['','Khỏi','Đỡ','Không thay đổi','Nặng hơn','Tử vong','Tiên lượng nặng xin về','Chưa xác định'].map(o =>
        `<option value="${o}"${g('tinhTrangRaVien')===o?' selected':''}>${o || '— chưa chọn —'}</option>`).join('')}</select></div>
    <div class="f"></div>
    <div class="note-block full">Mục 6 <b>Hướng điều trị và các chế độ tiếp theo</b> lấy từ ô "Hướng điều trị và dặn dò" ở trên.
      Mục VI <b>Quá trình điều trị</b> để trống cho bác sĩ viết tay; <b>sơ đồ răng</b> tự in vào phần Trong miệng.</div>`;
  },
  /* BA-18 in đúng mẫu Word "Bệnh án ngoại trú RHM" của Thời Đại: 4 trang A4, trang 4
     để trắng (mặt sau bìa khi in gấp A3). Trả về mảng 4 chuỗi HTML, mỗi chuỗi là
     một trang; chữ đã điền nằm trên dòng chấm, phần thừa để dòng chấm trống. */
  trangBA18(c, ep){
    const d = c.record || {}, r = d;
    const g = (k, fb) => (d[k] != null && d[k] !== '') ? d[k] : (fb || '');
    const ok = v => !v || /^(không|bình thường)$/i.test(String(v).trim());
    const cl = db.clinic || {};
    /* n dòng chấm; chữ chiếm bao nhiêu dòng thì bớt bấy nhiêu (ước theo độ dài) */
    const dong = (v, n, rong) => {
      const t = String(v == null ? '' : v).trim();
      if (!t) return '<div class="ba-dong"></div>'.repeat(n);
      const cap = rong || 100;
      const dung = t.split('\n').reduce((s, x) => s + Math.max(1, Math.ceil(x.length / cap)), 0);
      return `<div class="ba-chu">${h(t).replace(/\n/g, '<br>')}</div>` + '<div class="ba-dong"></div>'.repeat(Math.max(0, n - dung));
    };
    /* nhãn + ô chấm kéo hết phần còn lại của dòng */
    const f = (nhan, v, st) => `<span class="ba-f"${st ? ' style="' + st + '"' : ''}><span class="ba-n">${nhan}</span><span class="ba-v">${h(v || '')}</span></span>`;
    const tick = (a, nhan) => this.o(a, nhan);
    const ngay = iso => iso ? fmtD(iso) : '……/……/……';
    const tuoi = this.tuoi(c);
    const dt = c.doiTuong || 'Thu phí';
    const diUng = g('diUng', c.allergy), coDU = !ok(diUng);
    const tsbt = g('tienSuBanThan'), tsgd = g('tienSuGiaDinh');
    const tt = g('toanThan'), nm = g('ngoaiMieng'), tm = g('trongMieng'), cls = g('canLamSang');
    const rang = this.soDoChu(c, 'teeth');
    const tmChu = [ok(tm) ? '' : tm, rang ? 'Sơ đồ răng: ' + rang : ''].filter(Boolean).join('\n');
    const bs = this.bacSi(c, ep);
    const ngayKy = g('ngayKy', g('denNgay', this.ngayCuoi(c) || this.ngayDau(c)));
    const keHoach = g('keHoach', ep.keHoach || r.keHoach) || (() => {
      const kho = c.teethKH || {};
      return Object.keys(kho).map(Number).filter(n => !isNaN(n) && kho[n] && kho[n].dichVu).sort((a, b) => a - b)
        .map(n => 'R' + n + ': ' + Cust.dvRang(c, n).map(x => x.ten).join(', ')).join('; ');
    })();
    const icd = (ten, ma) => `<div class="ba-r">${f(ten, ma ? icdName(ma).replace(/^\S+ — /, '') : '')}<span class="ba-icd">${h(ma || '')}</span></div>`;
    const dxMa = g('chanDoan', ep.chanDoan || r.chanDoan), dxMo = g('chanDoanMo');
    const kemMa = g('chanDoanKem', ep.chanDoanKem || r.chanDoanKem);
    const kyTen = ten => `<div>${h(this.ngayChu(ngayKy))}<br><b>${ten[0]}</b><br>${ten[1]}<div class="ba-ky-cho"></div>${h(ten[2] || '')}</div>`;
    const ttr = g('tinhTrangRaVien');

    const p1 = `
    <table class="ba-dau"><tr>
      <td style="width:38%">${h(cl.authority || 'Sở Y tế An Giang')}<br>${h(cl.legal || cl.name || '')}</td>
      <td style="width:38%;text-align:center"><b class="ba-tieu">BỆNH ÁN NGOẠI TRÚ<br>RĂNG HÀM MẶT</b></td>
      <td style="width:24%">MS: 16/BV-01<br>Số HS: ${h(c.soHS || '……………')}<br>Mã KH: ${h(c.code || '……………')}</td>
    </tr></table>
    <div class="ba-h">A. THÔNG TIN CHUNG</div>
    <div class="ba-r">${f('1. Họ và tên <i>(In hoa)</i>:', (c.name || '').toUpperCase())}</div>
    <div class="ba-r">${f('2. Ngày sinh:', c.dob ? fmtD(c.dob) : '', 'flex:0 0 42%')}
      <span class="ba-f" style="flex:0 0 20%"><span class="ba-n">Tuổi:</span><span class="ba-o">${h(tuoi.padStart(2, ' ').slice(-3, -2) || '')}</span><span class="ba-o">${h(tuoi.slice(-2, -1))}</span><span class="ba-o">${h(tuoi.slice(-1))}</span></span>
      <span>3. Giới tính: ${tick(c.gender === 'Nam', 'Nam')} &nbsp; ${tick(c.gender === 'Nữ', 'Nữ')}</span></div>
    <div class="ba-r">${f('4. Điện thoại:', c.phone, 'flex:0 0 48%')}${f('5. Nghề nghiệp:', c.job || g('job'))}</div>
    <div class="ba-r">${f('6. Dân tộc:', c.ethnic || g('danToc'), 'flex:0 0 48%')}${f('7. Quốc tịch:', c.nation || g('quocTich') || 'Việt Nam')}</div>
    <div class="ba-r">${f('8. Địa chỉ: Số nhà, thôn, phố:', c.street || c.addr, 'flex:0 0 58%')}${f('Xã, phường:', c.ward)}</div>
    <div class="ba-r">${f('Huyện (Q, Tx):', c.district || '', 'flex:0 0 48%')}${f('Tỉnh, thành phố:', c.province)}</div>
    <div class="ba-r"><span>9. Đối tượng: &nbsp; ${tick(dt === 'BHYT', 'BHYT')} &nbsp; ${tick(dt === 'Thu phí' || dt === 'Dịch vụ', 'Thu phí')} &nbsp; ${tick(dt === 'Miễn', 'Miễn')} &nbsp; ${tick(dt === 'Khác', 'Khác')}</span></div>
    <div class="ba-r">${f('10. Số thẻ BHYT:', c.bhyt)}</div>
    <div class="ba-r">${f('11. Số Căn cước/Hộ chiếu/Số định danh cá nhân:', c.cccd)}</div>
    <div class="ba-r">${f('12. Họ và tên thân nhân của NB khi cần báo tin:', c.kinName, 'flex:0 0 68%')}${f('Điện thoại:', c.kinPhone)}</div>
    <div class="ba-h">B. THÔNG TIN KHÁM BỆNH</div>
    <div class="ba-m">I. LÝ DO VÀO VIỆN, VẤN ĐỀ SỨC KHỎE:</div>
    ${dong(g('lyDo', ep.lyDo || r.lyDo), 1)}
    <div class="ba-m">II. HỎI BỆNH</div>
    <div>1. Quá trình bệnh lý và diễn biến lâm sàng: <i>(Đặc điểm khởi phát, các triệu chứng lâm sàng, diễn biến bệnh...)</i></div>
    ${dong(g('quaTrinh', r.quaTrinh), 4)}
    <div>2. Tiền sử có liên quan đến tình trạng bệnh lần này:</div>
    <div class="ba-r"><span class="ba-ts">Dị ứng:</span><span>${tick(!coDU, 'Không')} &nbsp; ${tick(coDU, 'Có, ghi rõ:')}</span><span class="ba-v">${h(coDU ? diUng : '')}</span></div>
    <div class="ba-r"><span class="ba-ts">Bản thân:</span><span>${tick(ok(tsbt), 'Không')} &nbsp; ${tick(!ok(tsbt), 'Có, ghi rõ:')}</span><span class="ba-v">${h(ok(tsbt) ? '' : tsbt)}</span></div>
    <div class="ba-r"><span class="ba-ts">Gia đình:</span><span>${tick(ok(tsgd), 'Không')} &nbsp; ${tick(!ok(tsgd), 'Có, ghi rõ:')}</span><span class="ba-v">${h(ok(tsgd) ? '' : tsgd)}</span></div>
    <div class="ba-m">III. KHÁM BỆNH</div>
    <div class="ba-kham">
      <div class="ba-kham-trai">
        <div>1. Toàn thân: ${tick(ok(tt), 'Bình thường')} &nbsp; ${tick(!ok(tt), 'Bất thường, ghi rõ:')}</div>
        ${dong(ok(tt) ? '' : tt, 6, 62)}
      </div>
      <div class="ba-sinhton">
        <div>Mạch: <span class="ba-s">${h(g('mach'))}</span> lần/phút</div>
        <div>Nhiệt độ: <span class="ba-s">${h(g('nhietDo'))}</span> °C</div>
        <div>Huyết áp: <span class="ba-s">${h(g('huyetAp'))}</span> mmHg</div>
        <div>Nhịp thở: <span class="ba-s">${h(g('nhipTho'))}</span> lần/phút</div>
        <div>Cân nặng: <span class="ba-s">${h(g('canNang'))}</span> Kg</div>
        <div>Chiều cao: <span class="ba-s">${h(g('chieuCao'))}</span> cm</div>
      </div>
    </div>
    <div>2. Khám chuyên khoa</div>
    <div>Ngoài miệng: ${tick(ok(nm), 'Bình thường')} &nbsp; ${tick(!ok(nm), 'Bất thường, ghi rõ:')}</div>
    ${dong(ok(nm) ? '' : nm, 6)}`;

    const p2 = `
    <div>Trong miệng: ${tick(ok(tm) && !rang, 'Bình thường')} &nbsp; ${tick(!ok(tm) || !!rang, 'Bất thường, ghi rõ:')}</div>
    ${dong(tmChu, 8)}
    <div>3. Các xét nghiệm, cận lâm sàng cần làm: ${tick(ok(cls), 'Không')} &nbsp; ${tick(!ok(cls), 'Có, ghi rõ:')}</div>
    ${dong(ok(cls) ? '' : cls, 2)}
    <div>4. Tóm tắt bệnh án:</div>
    ${dong(g('tomTat', r.tomTat), 6)}
    <div class="ba-m">IV. CHẨN ĐOÁN <span style="font-weight:normal">(Tên bệnh kèm theo mã ICD)</span></div>
    <div class="ba-r">${f('Bệnh chính:', [dxMa ? icdName(dxMa).replace(/^\S+ — /, '') : '', dxMo].filter(Boolean).join(' — '))}<span class="ba-icd">${h(dxMa || '')}</span></div>
    ${icd('Bệnh kèm theo (nếu có):', kemMa)}
    ${icd('Biến chứng (nếu có):', g('bienChung'))}
    <div class="ba-m">V. KẾ HOẠCH ĐIỀU TRỊ</div>
    ${dong(keHoach, 3)}
    <div class="ba-m">VI. QUÁ TRÌNH ĐIỀU TRỊ</div>
    <table class="ba-bang"><tr><th style="width:16%">Ngày</th><th style="width:36%">Diễn biến bệnh</th><th style="width:30%">Xử trí</th><th>Ghi chú</th></tr>
      ${'<tr><td>&nbsp;</td><td></td><td></td><td></td></tr>'.repeat(6)}</table>
    <div class="ba-m">VII. THỜI GIAN ĐIỀU TRỊ</div>
    <div>Điều trị từ ngày ${ngay(g('tuNgay', this.ngayDau(c)))} đến ngày ${ngay(g('denNgay', this.ngayCuoi(c)))}</div>
    <div class="ba-ky">${kyTen(['Bác sỹ điều trị', '(Ký, ghi rõ họ tên)', bs ? bs.name : ''])}${kyTen(['Đại diện cơ sở KB, CB', '(Ký, đóng dấu)'])}</div>`;

    const tr = ['Khỏi', 'Đỡ', 'Không thay đổi', 'Nặng hơn', 'Tử vong', 'Tiên lượng nặng xin về', 'Chưa xác định'];
    const noi = g('tkNoiKhoa'), pt = g('tkPhauThuat');
    const p3 = `
    <div class="ba-h">C. TỔNG KẾT BỆNH ÁN</div>
    <div>1. Tóm tắt quá trình bệnh lý và diễn biến lâm sàng <i>(Đặc điểm khởi phát, các triệu chứng lâm sàng, diễn biến bệnh...)</i>:</div>
    ${dong(g('tkQuaTrinh'), 8)}
    <div>2. Những dấu hiệu lâm sàng chính được ghi nhận <i>(có giá trị chẩn đoán trong quá trình điều trị)</i>:</div>
    ${dong(g('tkDauHieu'), 8)}
    <div>3. Tóm tắt kết quả xét nghiệm, cận lâm sàng có giá trị chẩn đoán:</div>
    ${dong(g('tkXetNghiem'), 5)}
    <div>4. Phương pháp điều trị (tương ứng với chẩn đoán):</div>
    <div class="ba-r"><span>Nội khoa: ${tick(!noi, 'Không')} &nbsp; ${tick(!!noi, 'Có, ghi rõ:')}</span><span class="ba-v"></span></div>
    ${dong(noi, 1)}
    <div class="ba-r"><span>Phẫu thuật, thủ thuật: ${tick(!!pt, 'Có, ghi rõ phương pháp:')}</span><span class="ba-v"></span></div>
    ${dong(pt, 1)}
    <div>5. Tình trạng ra viện:</div>
    <table class="ba-luoi"><tr><td>${tick(ttr === tr[0], tr[0])}</td><td>${tick(ttr === tr[1], tr[1])} &nbsp; ${tick(ttr === tr[2], tr[2])}</td><td>${tick(ttr === tr[3], tr[3])}</td></tr>
      <tr><td>${tick(ttr === tr[4], tr[4])}</td><td>${tick(ttr === tr[5], tr[5])}</td><td>${tick(ttr === tr[6], tr[6])}</td></tr></table>
    <div class="ba-r">${f('6. Hướng điều trị và các chế độ tiếp theo:', '')}</div>
    ${dong(g('danDo'), 2)}
    <div class="ba-ky"><div></div>${kyTen(['Bác sỹ điều trị', '(Ký, ghi rõ họ tên)', bs ? bs.name : ''])}</div>`;

    return [p1, p2, p3, ''];
  },
  p_ba18(c, ep){
    return this.trangBA18(c, ep).slice(0, 3).map(p => '<div class="ba-trang">' + p + '</div>').join('');
  },
  /* In BA-18: A4 thì trang 1-2-3 theo thứ tự; A3 ngang thì gấp đôi thành sổ —
     tờ 1 là trang 4 (trắng) bên trái + trang 1 bên phải, tờ 2 là trang 2 + trang 3. */
  chonInBA18(){
    App.modal('In bệnh án ngoại trú RHM (16/BV-01)', `
      <div class="form-actions full" style="flex-direction:column;align-items:stretch;gap:10px">
        <button class="btn primary" onclick="HoSo.inBA18('A4')">In khổ A4 — trang 1, 2, 3</button>
        <button class="btn" onclick="HoSo.inBA18('A3')">Xuất PDF khổ A3 gấp đôi — tờ 1: trang 4·1, tờ 2: trang 2·3</button></div>
      <div class="note-block">Với khổ A3: trong hộp thoại in chọn nơi in là <b>"Lưu thành PDF"</b>, khổ giấy <b>A3</b>,
        hướng <b>ngang</b>, lề <b>Không có</b>. In tờ 1 mặt trước, tờ 2 mặt sau rồi gấp đôi là thành cuốn bệnh án.</div>
      <div class="form-actions full"><button class="btn" onclick="App.closeModal()">Hủy</button></div>`);
  },
  inBA18(kieu){
    App.closeModal();
    const c = custById(App.state.custSel); if (!c) { App.toast('Chưa chọn khách hàng'); return; }
    const ep = Dot.dangChon(c) || {};
    const p = this.trangBA18(c, ep);
    const ky = (typeof Ky !== 'undefined') ? Ky.khoiIn(c, 'ba18') : '';
    const t = x => '<div class="ba-trang">' + x + '</div>';
    const nhan = this.ten('ba18') + ' — ' + (c.name || '');
    setTimeout(() => {
      if (kieu === 'A3')
        App.print('<div class="a3-to">' + t(p[3] + ky) + t(p[0]) + '</div><div class="a3-to">' + t(p[1]) + t(p[2]) + '</div>', 'A3N', nhan);
      else
        App.print(p.slice(0, 3).map(t).join('') + (ky ? t(ky) : ''), 'BA4', nhan);
    }, 60);
  },

  /* ---------- 2. Phiếu theo dõi điều trị ---------- */
  f_theodoi(c, ep){
    const d = this.dl(ep, 'theodoi'), r = c.record || {};
    return `
    <div class="f"><label>Tờ số</label><input name="toSo" value="${h(d.toSo||'1')}"></div>
    <div class="f"><label>Khoa</label><input name="khoa" value="${h(d.khoa||'Răng Hàm Mặt')}"></div>
    <div class="f full"><label>Chẩn đoán</label>
      ${Combo.html('gy_tdx','chanDoan', icdName(d.chanDoan || ep.chanDoan || r.chanDoan)||'', icdOptions(), 'Gõ tên bệnh hoặc mã ICD')}</div>
    <div class="f full"><label>Chẩn đoán phân biệt</label>
      ${Combo.html('gy_tdx2','chanDoanKem', icdName(d.chanDoanKem || ep.chanDoanKem)||'', icdOptions(), 'Gõ tên bệnh hoặc mã ICD')}</div>
    <div class="f full"><label>Dặn dò — hướng điều trị tiếp theo (in cuối phiếu)</label>
      <textarea name="danDo" rows="2" placeholder="để trống thì lấy phần dặn dò trong bệnh án">${h(d.danDo || '')}</textarea>
      <div class="combo-hint">Bỏ trống thì phiếu tự lấy mục <b>Hướng điều trị và dặn dò</b> đã ghi trong Bệnh án ngoại trú.</div></div>
    ${this.bangDienBien(c)}
    <div class="f full"><label>Số dòng trống chừa thêm để viết tay</label>
      <select name="dongTrong">${[0,2,4,6,8].map(n=>`<option${String(d.dongTrong)===String(n)?' selected':''}>${n}</option>`).join('')}</select></div>`;
  },
  /* Bảng diễn biến ngay trong phiếu: sửa được, và nhập thêm được dòng mới.
     Cột Thời gian, Diễn biến lấy từ mục Quá trình điều trị bên tab Điều trị; còn Chỉ
     định và Dặn dò thì CHỈ nhập ở đây — hai ô đó đã bỏ khỏi tab Điều trị vì chúng là
     việc của hồ sơ bệnh án, không phải việc ghi hằng ngày ở ghế.
     Dòng nhập thêm được ghi thẳng vào Quá trình điều trị của khách chứ không cất
     riêng cho phiếu này, để hai nơi không bao giờ nói hai chuyện khác nhau. */
  SO_DONG_MOI: 3,
  bangDienBien(c){
    const ds = ((c.record || {}).dienBien || []).slice()
      .sort((a, b) => (a.date || '') < (b.date || '') ? -1 : 1);
    const oDai = (ten, v, ph) => `<textarea name="${ten}" rows="2" placeholder="${h(ph||'')}"
      style="min-height:0">${h(v || '')}</textarea>`;
    const cu = ds.map(v => {
      const ds = Cust.dsDichVuCua(v).map(id => db.treatments.find(x => x.id === id)).filter(Boolean);
      return `<tr>
        <td style="width:118px"><input type="date" name="bb_${v.id}_date" value="${h(v.date || '')}"></td>
        <td>${ds.length ? `<div class="sub-line">${ds.map(t => h(t.name) + (t.tooth ? ' — R' + h(t.tooth) : '')).join('; ')}</div>` : ''}
          ${oDai('bb_' + v.id + '_db', v.db)}</td>
        <td>${oDai('bb_' + v.id + '_xt', v.xt, 'Chỉ định — xử trí')}</td>
        <td>${oDai('bb_' + v.id + '_dan', v.dan, 'Dặn dò')}</td></tr>`;
    }).join('');
    const moi = Array.from({length: this.SO_DONG_MOI}, (_, i) => `<tr>
      <td><input type="date" name="bbm_${i}_date"></td>
      <td>${oDai('bbm_' + i + '_db', '', 'Diễn biến bệnh')}</td>
      <td>${oDai('bbm_' + i + '_xt', '', 'Chỉ định — xử trí')}</td>
      <td>${oDai('bbm_' + i + '_dan', '', 'Dặn dò')}</td></tr>`).join('');
    return `<div class="f full"><label>Thời gian · Diễn biến bệnh · Chỉ định</label>
      <div class="tbl-wrap"><table style="min-width:720px">
        <thead><tr><th style="width:118px">Thời gian</th><th>Diễn biến bệnh</th>
          <th>Chỉ định — xử trí</th><th>Dặn dò</th></tr></thead>
        <tbody>${cu || ''}${moi}</tbody></table></div>
      <div class="combo-hint">${ds.length
        ? `<b>${ds.length} buổi</b> lấy từ <b>Quá trình điều trị</b> — sửa ở đây là sửa luôn bên đó.`
        : 'Chưa có buổi nào trong Quá trình điều trị.'}
        Ba dòng trống cuối bảng để <b>nhập thêm</b>; dòng nào có chữ mới được ghi, bỏ trống thì thôi.</div></div>`;
  },
  /* Tách các ô của bảng diễn biến ra khỏi dữ liệu phiếu, ghi thẳng vào hồ sơ khách.
     Để lẫn trong ep.phieu.theodoi thì cùng một nội dung nằm hai nơi, sửa một nơi là
     lệch. Trả về số dòng vừa thêm. */
  ghiDienBien(c, d){
    const r = c.record || (c.record = {});
    const ds = r.dienBien || (r.dienBien = []);
    Object.keys(d).forEach(kk => {
      const m = kk.match(/^bb_(.+)_(date|db|xt|dan)$/);
      if (!m) return;
      const v = ds.find(x => x.id === m[1]);
      if (v) v[m[2]] = d[kk];
      delete d[kk];
    });
    let them = 0;
    for (let i = 0; i < this.SO_DONG_MOI; i++) {
      const o = {date: d['bbm_' + i + '_date'], db: d['bbm_' + i + '_db'],
                 xt: d['bbm_' + i + '_xt'], dan: d['bbm_' + i + '_dan']};
      ['date', 'db', 'xt', 'dan'].forEach(x => delete d['bbm_' + i + '_' + x]);
      /* Chỉ riêng ngày thì chưa phải một buổi — phải có chữ mới ghi */
      if (!((o.db || '').trim() || (o.xt || '').trim() || (o.dan || '').trim())) continue;
      ds.push(Object.assign({id: uid(), date: o.date || todayISO()}, o));
      them++;
    }
    if (them) c._up = Date.now();
    return them;
  },

  p_theodoi(c, ep){
    const d = this.dl(ep, 'theodoi'), r = c.record || {};
    const ds = (r.dienBien||[]).slice().sort((a,b)=>(a.date||'')<(b.date||'')?-1:1);
    const rows = ds.map(v => {
      const bs = staffById(v.doctorId), bs2 = staffById(v.doctor2Id), pt = staffById(v.assistantId);
      const ky = [bs ? 'BS: ' + h(bs.name) + (bs2 ? ', ' + h(bs2.name) : '') : '', pt ? 'Phụ tá: ' + h(pt.name) : ''].filter(Boolean).join(' · ');
      const ds = Cust.dsDichVuCua(v).map(id => db.treatments.find(x => x.id === id)).filter(Boolean);
      return `<tr><td style="width:104px">${fmtD(v.date)}</td>
        <td>${ds.length ? '<i>' + ds.map(t => h(t.name) + (t.tooth ? ' — R' + h(t.tooth) : '')).join('; ') + '</i><br>' : ''}${h(v.db||'')}</td>
        <td>${h(v.xt||'')}${v.dan?'<br><i>Dặn dò: '+h(v.dan)+'</i>':''}</td>
        <td style="width:22%">${ky ? '<i>'+ky+'</i>' : ''}<br><br></td></tr>`;
    }).join('');
    const trong = '<tr><td>&nbsp;</td><td></td><td></td><td></td></tr>'.repeat(ds.length ? (+d.dongTrong || 0) : 6);
    const dan = d.danDo || r.danDo || '';
    return `
    ${this.dau(c, 'PHIẾU THEO DÕI ĐIỀU TRỊ', 'MS: 36/BV2', `<div style="font-size:11px">Tờ số: ${h(d.toSo||'1')}</div>`)}
    <table class="no-border">
      <tr><td style="width:24%">Họ và tên người bệnh:</td><td><b>${h(c.name||'')}</b></td>
          <td style="width:14%">Tuổi: ${this.gach(this.tuoi(c),4)}</td>
          <td style="width:20%">${this.o(c.gender==='Nam','Nam')} ${this.o(c.gender==='Nữ','Nữ')}</td></tr>
      <tr><td>Khoa:</td><td colspan="3">${this.gach(d.khoa||'Răng Hàm Mặt',30)}</td></tr>
      <tr><td>Chẩn đoán:</td><td colspan="3">${this.gach(icdName(d.chanDoan || ep.chanDoan || r.chanDoan),70)}</td></tr>
      <tr><td>Chẩn đoán phân biệt:</td><td colspan="3">${this.gach(icdName(d.chanDoanKem || ep.chanDoanKem),70)}</td></tr>
    </table>
    <table style="margin-top:8px">
      <tr><th style="width:104px">Thời gian<br>(Ngày, giờ)</th>
          <th>Diễn biến bệnh</th>
          <th style="width:30%">Chỉ định</th>
          <th style="width:22%">Bác sỹ — Phụ tá<br><span style="font-weight:400">(Ký, ghi rõ họ tên)</span></th></tr>
      ${rows}${trong}
    </table>
    ${dan ? `<p style="margin-top:8px"><b>Hướng điều trị và dặn dò tiếp theo:</b> ${h(dan)}</p>` : ''}
    <p style="margin-top:8px"><b>Ghi chú:</b> Bác sỹ ký ngay sau mỗi lần ghi chép trong phần “Diễn biến bệnh” hoặc “Chỉ định”.</p>`;
  },

  /* ---------- 3. Giấy cam kết ---------- */
  f_camket(c, ep){
    const d = this.dl(ep, 'camket'), r = c.record || {};
    const bs = this.bacSi(c, ep);
    return `
    <div class="f"><label>Tính chất</label><select name="tinhChat">
      ${GY.tinhChat.map(x=>`<option${(d.tinhChat||'Chương trình/Phiên')===x?' selected':''}>${x}</option>`).join('')}</select></div>
    <div class="f"><label>Bác sĩ thực hiện</label><select name="bsId">
      ${db.staff.filter(s=>s.active!==false&&!laDemo(s)).map(s=>`<option value="${s.id}"${(d.bsId||(bs&&bs.id))===s.id?' selected':''}>${h(s.name)}</option>`).join('')}</select></div>
    <div class="f"><label>Bác sĩ gây mê (nếu có)</label><select name="bsGmId">
      <option value="">— không có —</option>
      ${db.staff.filter(s=>s.active!==false&&!laDemo(s)).map(s=>`<option value="${s.id}"${d.bsGmId===s.id?' selected':''}>${h(s.name)}</option>`).join('')}</select></div>
    <div class="f full"><label>Chẩn đoán</label>
      ${Combo.html('gy_ckdx','chanDoan', icdName(d.chanDoan || ep.chanDoan || r.chanDoan)||'', icdOptions(), 'Gõ tên bệnh hoặc mã ICD')}</div>
    ${this.tickMuc(ep, 'camket')}
    ${this.tickDS('ppTT', GY.ppTT, d.ppTT || ['Thủ thuật'], 'Phương pháp phẫu thuật / thủ thuật dự kiến')}
    ${this.tickDS('ppGM', GY.ppGM, d.ppGM || ['Tiền mê + Tê tại chỗ'], 'Phương pháp vô cảm dự kiến')}
    ${this.tickDS('nguyCo', GY.nguyCo, d.nguyCo || ['Phản ứng thuốc','Chảy máu','Nhiễm trùng'], 'Nguy cơ, tai biến có thể xảy ra')}
    <div class="f full"><label>Nguy cơ / rủi ro khác</label><input name="nguyCoKhac" value="${h(d.nguyCoKhac||'')}" placeholder="Vd: tê môi cằm tạm thời"></div>
    <div class="f full"><label>Kết quả sau phẫu thuật/thủ thuật (dự kiến)</label>
      <input name="ketQua" value="${h(d.ketQua||'')}" placeholder="Vd: hết đau, phục hồi ăn nhai sau 5–7 ngày"></div>
    <div class="f full"><label>Phương pháp điều trị khác ngoài phẫu thuật/thủ thuật</label>
      <input name="ppKhac" value="${h(d.ppKhac||'')}" placeholder="Để trống nếu không có"></div>
    <div class="f"><label>Họ tên thân nhân</label><input name="kinName" value="${h(d.kinName||c.kinName||'')}"></div>
    ${this.oGY('qh','kinRel', d.kinRel || c.kinRel || '', GY.quanHe, 'Quan hệ với người bệnh')}
    <div class="f"><label>Năm sinh thân nhân</label><input name="kinNam" value="${h(d.kinNam||'')}"></div>
    <div class="f"><label>Ngày ký</label><input type="date" name="ngayKy" value="${h(d.ngayKy||todayISO())}"></div>`;
  },
  p_camket(c, ep){
    const d = this.dl(ep, 'camket'), r = c.record || {};
    const bs = staffById(d.bsId) || this.bacSi(c, ep);
    const bsGm = staffById(d.bsGmId);
    const muc = this.mucCho(ep, 'camket');
    const co = (ds, x) => (ds||[]).includes(x);
    const nam = c.dob ? c.dob.slice(0,4) : '';
    return `
    ${this.dau(c, 'CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM', 'MS: 01/BV2', '<div style="font-size:12px"><i>Độc lập - Tự do - Hạnh phúc</i></div>')}
    <h1 style="margin-top:4px">GIẤY CAM KẾT CHẤP THUẬN<br>PHẪU THUẬT, THỦ THUẬT VÀ GÂY MÊ HỒI SỨC</h1>
    <p style="text-align:center">${GY.tinhChat.map(x=>this.o(d.tinhChat===x, x)).join(' &nbsp; ')}</p>
    <p>Chúng tôi có tên dưới đây cùng làm Bản cam kết như sau:</p>
    <p><b>I. BÁC SỸ PHẪU THUẬT/THỦ THUẬT/GÂY MÊ HỒI SỨC:</b><br>
      Tôi tên là: <b>${this.gach(bs?bs.name:'',46)}</b> &nbsp; Chức danh: ${this.gach(bs?bs.role:'',22)} &nbsp; Khoa: Răng Hàm Mặt<br>
      và Bác sỹ: ${this.gach(bsGm?bsGm.name:'',26)} Chức danh: ${this.gach(bsGm?bsGm.role:'',16)} (Khoa phẫu thuật Gây mê hồi sức)<br>
      Được phân công thực hiện phẫu thuật/thủ thuật/gây mê cho người bệnh: <b>${h(c.name||'')}</b><br>
      Chẩn đoán: ${this.gach(icdName(d.chanDoan || ep.chanDoan || r.chanDoan),52)}</p>
    ${muc.length?`<p><b>Nội dung thực hiện trong đợt này:</b><br>${muc.map((t,i)=>(i+1)+'. '+h(t.name)+(t.tooth?' — R'+h(t.tooth):'')).join('<br>')}</p>`:''}
    <p>Chúng tôi đã tư vấn, giải thích đầy đủ, rõ ràng những thông tin liên quan đến cuộc phẫu thuật/thủ thuật/gây mê hồi sức cho người bệnh/thân nhân người bệnh về các vấn đề sau:</p>
    <p>${this.o(1,'Chẩn đoán')} &nbsp; ${this.o(1,'Lý do phẫu thuật/thủ thuật')} &nbsp; ${this.o(1,'Rủi ro, nguy cơ nếu không thực hiện')}<br>
      ${this.o(!!d.ketQua,'Kết quả sau phẫu thuật/thủ thuật (dự kiến):')} ${this.gach(d.ketQua,40)}</p>
    <p><b>Phương pháp phẫu thuật/thủ thuật dự kiến:</b><br>${GY.ppTT.map(x=>this.o(co(d.ppTT,x),x)).join(' &nbsp; ')}</p>
    <p><b>Phương pháp gây mê hồi sức dự kiến:</b><br>${GY.ppGM.map(x=>this.o(co(d.ppGM,x),x)).join(' &nbsp; ')}</p>
    <p><b>Các phương pháp điều trị khác ngoài phẫu thuật/thủ thuật:</b>
      ${this.o(!d.ppKhac,'Không')} &nbsp; ${this.o(!!d.ppKhac,'Có, cụ thể:')} ${this.gach(d.ppKhac,34)}</p>
    <p><b>Nguy cơ, tai biến trong và sau phẫu thuật/thủ thuật có thể xảy ra:</b><br>
      ${GY.nguyCo.map(x=>this.o(co(d.nguyCo,x),x)).join(' &nbsp; ')}<br>
      ${this.o(!!d.nguyCoKhac,'Nguy cơ/rủi ro khác:')} ${this.gach(d.nguyCoKhac,40)}</p>
    <p>Chúng tôi đã dành đủ thời gian để người bệnh/thân nhân đặt các câu hỏi liên quan đến phẫu thuật/thủ thuật/gây mê sẽ được thực hiện hoặc các mối quan tâm khác và chúng tôi đã trả lời tất cả các câu hỏi đó.</p>
    <p>Chúng tôi cam kết phục vụ người bệnh bằng lương tâm và trách nhiệm của người thầy thuốc cùng với tất cả kiến thức, sự hiểu biết về chuyên môn và phương tiện hiện có của <b>${h(db.clinic.legal||db.clinic.name)}</b> để nỗ lực đem lại kết quả tốt nhất cho người bệnh.</p>
    <p><b>II. NGƯỜI BỆNH/THÂN NHÂN:</b><br>
      Họ và tên người bệnh: <b>${h(c.name||'')}</b> &nbsp; Năm sinh: ${this.gach(nam,8)}<br>
      Họ và tên thân nhân: ${this.gach(d.kinName||c.kinName,30)} &nbsp; Năm sinh: ${this.gach(d.kinNam,8)}<br>
      Quan hệ với người bệnh: ${this.gach(d.kinRel||c.kinRel,22)}</p>
    <p>Tôi đã được nghe các Bác sỹ giải thích và đã trao đổi với các Bác sỹ về tất cả các thông tin của cuộc phẫu thuật/thủ thuật/gây mê, những nguy cơ thường gặp có thể xảy ra và mức độ thành công. Tôi đã hiểu lý do phải thực hiện và đồng ý để Bác sỹ thực hiện cho tôi/thân nhân của tôi.</p>
    <p>Tôi đã được tư vấn những thông tin về chi phí phẫu thuật/thủ thuật/gây mê, vật tư y tế tiêu hao dự kiến sử dụng, tôi cam kết chi trả chi phí khám bệnh, chữa bệnh ngoài phạm vi được hưởng theo quy định của pháp luật về bảo hiểm y tế và các quy định khác.</p>
    <p>Tôi đã đọc bản cam kết với tinh thần hoàn toàn minh mẫn và hiểu biết. Tôi xin hoàn toàn chịu trách nhiệm với quyết định đồng ý cho Bác sỹ phẫu thuật/thủ thuật cho tôi/thân nhân của tôi.</p>
    <p>1. Đồng ý xin phẫu thuật, thủ thuật, gây mê hồi sức và để giấy này làm bằng chứng.<br>
       2. Không đồng ý phẫu thuật, thủ thuật, gây mê hồi sức và để giấy này làm bằng chứng.<br>
       <i>(Câu 1 và câu 2 do người bệnh, thân nhân của người bệnh tự viết dưới đây)</i></p>
    <p>${this.cham(100)}<br>${this.cham(100)}</p>
    <div class="sign">
      <div><b>PHẪU THUẬT VIÊN/<br>BÁC SỸ THỰC HIỆN THỦ THUẬT</b><br>(Ký, ghi rõ họ tên)<br><br><br>${h(bs?bs.name:'')}</div>
      <div><b>BÁC SỸ GÂY MÊ</b><br>(Ký, ghi rõ họ tên)<br><br><br>${h(bsGm?bsGm.name:'')}</div>
      <div>${this.ngayChu(d.ngayKy)}<br><b>NGƯỜI BỆNH/THÂN NHÂN</b><br>(Ký, ghi rõ họ tên)<br><br><br></div>
    </div>`;
  },

  /* ---------- Bảng hạng mục ---------- */
  bangMuc(ds, ghi){
    /* t.price LÀ THÀNH TIỀN đã trừ giảm giá — không nhân thêm số lượng nữa */
    const rows = ds.map(t => {
      const sl = t.sl || 1, dg = t.donGia != null ? t.donGia : (t.price || 0);
      const giam = (t.giamPct ? t.giamPct + '%' : '') + (t.giamTien ? (t.giamPct ? ' + ' : '') + money(t.giamTien) : '');
      return `<tr><td>${h(t.name)}${t.tooth?' — R'+h(t.tooth):''}${giam?'<br><i>giảm '+giam+'</i>':''}</td>
      <td class="r" style="width:60px">${sl}</td>
      <td class="r" style="width:100px">${money(dg)}</td>
      <td class="r" style="width:110px">${money(t.price||0)}</td>
      <td style="width:100px">${h((ghi&&ghi[t.id])||t.status||'')}</td></tr>`;
    }).join('') || '<tr><td>&nbsp;</td><td></td><td></td><td></td><td></td></tr>'.repeat(4);
    const tong = ds.reduce((s,t)=>s+(t.price||0), 0);
    return `<table>
      <tr><th>Nội dung điều trị</th><th class="r">Số lượng</th><th class="r">Đơn giá</th><th class="r">Thành tiền</th><th>Ghi chú</th></tr>
      ${rows}
      <tr><td colspan="3" style="text-align:right"><b>Tổng cộng</b></td><td class="r"><b>${money(tong)}</b></td><td></td></tr>
    </table>
    <p style="margin-top:6px">Bằng chữ: <i>${h(docTien(tong))}</i></p>`;
  },

  /* ---------- 4. Phiếu thu ---------- */
  f_phieuthu(c, ep){
    const d = this.dl(ep, 'phieuthu');
    return `
    <div class="f"><label>Ngày lập phiếu</label><input type="date" name="ngay" value="${h(d.ngay||todayISO())}"></div>
    <div class="f"><label>Nơi lập</label><input name="noi" value="${h(d.noi||(db.clinic.addr||CFG('tinh','An Giang')).split(',').pop().trim())}"></div>
    <div class="f"><label>Người thu tiền</label><select name="thuId">
      ${db.staff.filter(s=>s.active!==false&&!laDemo(s)).map(s=>{const me=Att.myStaff();
        return `<option value="${s.id}"${(d.thuId||(me&&me.id))===s.id?' selected':''}>${h(s.name)}${s.role?' · '+h(s.role):''}</option>`;}).join('')}</select></div>
    ${this.tickMuc(ep, 'phieuthu', t => t.status !== 'Báo giá')}
    <div class="f full"><label>Ghi chú thêm cuối phiếu</label><input name="ghiChu" value="${h(d.ghiChu||'')}" placeholder="Vd: đã giảm 10% cho khách quen"></div>
    <div class="note-block full">Dòng <b>Đã thanh toán</b> và <b>Còn lại</b> tự tính từ các phiếu thu đã lập cho khách này.</div>`;
  },
  p_phieuthu(c, ep){
    const d = this.dl(ep, 'phieuthu');
    const ds = this.mucCho(ep, 'phieuthu', t => t.status !== 'Báo giá');
    const daThu = db.receipts.filter(r => r.customerId === c.id && ptSong(r)).reduce((s,r)=>s+r.amount, 0);
    const bs = this.bacSi(c, ep);
    const thu = staffById(d.thuId) || (typeof Att !== 'undefined' ? Att.myStaff() : null);
    const conLai = custDebt(c);
    const ng = d.ngay ? new Date(d.ngay + 'T00:00') : new Date();
    return `
    ${this.dau(c, 'PHIẾU THU', '')}
    <p><b>${h(db.clinic.name)}</b> xác nhận:</p>
    <table class="no-border">
      <tr><td style="width:26%">Họ và tên bệnh nhân:</td><td><b>${h(c.name||'')}</b></td></tr>
      <tr><td>Ngày sinh:</td><td>${c.dob?fmtD(c.dob):this.cham(20)}</td></tr>
      <tr><td>Địa chỉ:</td><td>${this.gach(fullAddr(c),70)}</td></tr>
      <tr><td>Số điện thoại:</td><td>${this.gach(c.phone,20)}</td></tr>
      <tr><td>Số căn cước công dân:</td><td>${this.gach(c.cccd,24)}</td></tr>
    </table>
    <p>Đã đến khám và điều trị tại ${h(db.clinic.name)} với các thông tin sau:</p>
    ${this.bangMuc(ds)}
    <table class="no-border" style="margin-top:6px">
      <tr><td style="width:26%">Đã thanh toán:</td><td><b>${money(daThu)}</b></td></tr>
      <tr><td>Số tiền còn lại:</td><td><b style="font-size:14px">${money(conLai)}</b>${conLai?'':' <i>(đã thanh toán đủ)</i>'}</td></tr>
      <tr><td>Bằng chữ (còn lại):</td><td><i>${h(docTien(conLai))}</i></td></tr>
    </table>
    ${d.ghiChu?`<p><i>${h(d.ghiChu)}</i></p>`:''}
    <div class="sign">
      <div><b>Người thu tiền</b><br>(Ký, ghi rõ họ tên)<br><br><br>${h(thu?thu.name:'')}</div>
      <div>${h(d.noi||CFG('tinh','An Giang'))}, ngày ${ng.getDate()} tháng ${ng.getMonth()+1} năm ${ng.getFullYear()}<br>
        <b>Bác sĩ điều trị</b><br>(Ký, ghi rõ họ tên)<br><br><br>${h(bs?bs.name:'')}</div>
    </div>`;
  },

  /* ---------- 5. Phiếu tư vấn + báo giá ---------- */
  f_tuvan(c, ep){
    const d = this.dl(ep, 'tuvan'), r = c.record || {};
    const bs = this.bacSi(c, ep);
    return `
    <div class="f"><label>Ngày tư vấn</label><input type="date" name="ngay" value="${h(d.ngay||todayISO())}"></div>
    <div class="f"><label>Giờ</label><input type="time" name="gio" value="${h(d.gio||'')}"></div>
    <div class="f"><label>Người tư vấn 1</label><select name="bs1Id">
      ${db.staff.filter(s=>s.active!==false&&!laDemo(s)).map(s=>`<option value="${s.id}"${(d.bs1Id||(bs&&bs.id))===s.id?' selected':''}>${h(s.name)}</option>`).join('')}</select></div>
    <div class="f"><label>Người tư vấn 2</label><select name="bs2Id">
      <option value="">— không có —</option>
      ${db.staff.filter(s=>s.active!==false&&!laDemo(s)).map(s=>`<option value="${s.id}"${d.bs2Id===s.id?' selected':''}>${h(s.name)}</option>`).join('')}</select></div>
    <div class="f full"><label>Chẩn đoán</label>
      ${Combo.html('gy_tvdx','chanDoan', icdName(d.chanDoan || ep.chanDoan || r.chanDoan)||'', icdOptions(), 'Gõ tên bệnh hoặc mã ICD')}</div>
    <div class="f full"><label>Phương pháp điều trị</label>
      <textarea name="ppDieuTri" placeholder="Mỗi dòng một việc">${h(d.ppDieuTri || ep.keHoach || r.keHoach || '')}</textarea></div>
    ${this.tickDS('tienLuong', GY.tienLuong, d.tienLuong || [GY.tienLuong[0]], 'Tiên lượng và nguy cơ (chọn nhiều được)')}
    <div class="f full"><label>Tiên lượng, nguy cơ khác</label><input name="tienLuongKhac" value="${h(d.tienLuongKhac||'')}"></div>
    ${this.oGY('tvcls','canLamSang', d.canLamSang || r.canLamSang || '', GY.canLamSang, 'Cận lâm sàng cần làm', 1)}
    <div class="f"><label>Xét nghiệm máu</label><input name="xnMau" value="${h(d.xnMau||'')}" placeholder="Để trống nếu không"></div>
    <div class="f"><label>Chụp X-quang</label><input name="xq" value="${h(d.xq||'')}" placeholder="Vd: phim quanh chóp R36"></div>
    <div class="f full"><label>Ý kiến của bệnh nhân / người nhà</label>
      <select name="ykien">${GY.ykien.map(x=>`<option${d.ykien===x?' selected':''}>${h(x)}</option>`).join('')}</select></div>
    <div class="f full"><label>Ghi rõ nếu chọn "Khác"</label><input name="ykienKhac" value="${h(d.ykienKhac||'')}"></div>
    ${this.tickMuc(ep, 'tuvan')}`;
  },
  p_tuvan(c, ep){
    const d = this.dl(ep, 'tuvan'), r = c.record || {};
    const bs1 = staffById(d.bs1Id) || this.bacSi(c, ep), bs2 = staffById(d.bs2Id);
    const bg = this.mucCho(ep, 'tuvan');
    const ng = d.ngay ? new Date(d.ngay + 'T00:00') : new Date();
    const gio = d.gio ? d.gio.split(':') : null;
    const tl = (d.tienLuong || []).concat(d.tienLuongKhac ? [d.tienLuongKhac] : []);
    return `
    ${this.dau(c, 'PHIẾU TƯ VẤN', '')}
    <p>Lúc ${gio?'<b>'+h(gio[0])+'</b>':this.cham(4)} giờ ${gio?'<b>'+h(gio[1])+'</b>':this.cham(4)} phút,
      ngày ${ng.getDate()} tháng ${ng.getMonth()+1} năm ${ng.getFullYear()}, tại ${h(db.clinic.name)}.</p>
    <p>Chúng tôi là:<br>1. ${this.gach(bs1?bs1.name+(bs1.role?' — '+bs1.role:''):'',52)}<br>2. ${this.gach(bs2?bs2.name+(bs2.role?' — '+bs2.role:''):'',52)}</p>
    <p>Đã tư vấn và giải thích cho bệnh nhân <b>${h(c.name||'')}</b>${c.kinName?' / người nhà: '+h(c.kinName):''} các nội dung như sau:</p>
    <p><b>Chẩn đoán:</b> ${this.gach(icdName(d.chanDoan || ep.chanDoan || r.chanDoan),52)}</p>
    <p><b>Phương pháp điều trị:</b><br>${h(d.ppDieuTri || ep.keHoach || '').replace(/\n/g,'<br>') || this.cham(100)}
      ${bg.length?'<br>'+bg.map((t,i)=>(i+1)+'. '+h(t.name)+(t.tooth?' — R'+h(t.tooth):'')).join('<br>'):''}</p>
    <p><b>Tiên lượng và nguy cơ</b> (phản ứng với thuốc tê, chảy máu, nhiễm trùng, tê môi – má – lưỡi, thời gian phục hồi, tỷ lệ các biến chứng):<br>
      ${tl.length ? tl.map(x=>'– '+h(x)).join('<br>') : this.cham(100)+'<br>'+this.cham(100)}</p>
    <p><b>Cận lâm sàng cần làm:</b> ${this.gach(d.canLamSang,44)}<br>
      Xét nghiệm máu: ${this.gach(d.xnMau,26)} &nbsp; Chụp X-quang: ${this.gach(d.xq,26)}</p>
    <p><b>Ý kiến của bệnh nhân / người nhà bệnh nhân:</b><br>
      Sau khi nghe bác sĩ tư vấn và giải thích, tôi và các thành viên gia đình mong muốn:<br>
      ${GY.ykien.slice(0,2).map(x=>this.o(d.ykien===x, x)).join('<br>')}<br>
      ${this.o(d.ykien==='Khác','Khác:')} ${this.gach(d.ykienKhac,50)}</p>
    <p>Bệnh nhân/người nhà bệnh nhân sau khi nghe giải thích đã hiểu rõ bệnh lý, phương pháp điều trị, các nguy cơ biến chứng…, chấp nhận các rủi ro và chịu trách nhiệm với các lựa chọn trên; đồng thời cam kết thực hiện đầy đủ các nghĩa vụ của bệnh nhân theo quy định của pháp luật và quy định của phòng khám.</p>
    <div class="sign">
      <div><b>Bác sĩ điều trị</b><br>(Ký, ghi rõ họ tên)<br><br><br>${h(bs1?bs1.name:'')}</div>
      <div><b>Bệnh nhân/Người nhà</b><br>(Ký, ghi rõ họ tên)<br><br><br></div>
    </div>
    <div class="ngat-trang"></div>
    ${this.dau(c, 'PHIẾU BÁO GIÁ', '')}
    <table class="no-border">
      <tr><td style="width:26%">Họ và tên bệnh nhân:</td><td><b>${h(c.name||'')}</b>${c.phone?' — '+h(c.phone):''}</td></tr>
      <tr><td>Đợt điều trị:</td><td>${h(ep.ten||'')}${ep.tuNgay?' — từ '+fmtD(ep.tuNgay):''}</td></tr>
    </table>
    ${this.bangMuc(bg)}
    <p style="font-size:11px"><i>Báo giá có giá trị tham khảo, có thể thay đổi khi tình trạng răng thực tế khác với thăm khám ban đầu.</i></p>
    <div class="sign">
      <div><b>Bác sĩ điều trị</b><br>(Ký, ghi rõ họ tên)<br><br><br>${h(bs1?bs1.name:'')}</div>
      <div><b>Bệnh nhân/Người nhà</b><br>(Ký, ghi rõ họ tên)<br><br><br></div>
    </div>`;
  },
});

/* ---------- Sơ đồ răng ----------
   Mỗi răng vẽ thành ô 5 vùng (gần / xa / ngoài / trong / nhai) + một vạch cổ răng.
   Gần–xa đổi bên theo phần hàm: răng bên phải bệnh nhân nằm nửa trái sơ đồ nên mặt
   gần (phía đường giữa) là phía PHẢI ô; bên trái thì ngược lại. Ngoài–trong đổi theo
   hàm trên / hàm dưới, đúng như nhìn vào miệng bệnh nhân. */

const Tooth = {
  /* Răng sữa nằm ở phần tư 5–8: 5 trên-phải, 6 trên-trái, 7 dưới-trái, 8 dưới-phải.
     Thiếu hai phần tư trên ở đây thì răng sữa hàm trên bị vẽ lộn mặt ngoài với mặt
     trong, và phần tóm tắt ghi nhầm thành hàm dưới. */
  hamTren(n){ const q = Math.floor(n/10); return q === 1 || q === 2 || q === 5 || q === 6; },
  benPhai(n){ const q = Math.floor(n/10); return q === 1 || q === 4 || q === 5 || q === 8; },   /* nửa trái sơ đồ */
  laSua(n){ const q = Math.floor(n/10); return q >= 5 && q <= 8; },
  /* Bộ đang hiển thị. Mặc định răng vĩnh viễn vì người lớn chiếm phần lớn ca. */
  bo(){ return App.state.boRang === 'sua' ? 'sua' : 'vv'; },
  cungTren(){ return this.bo() === 'sua' ? TEETH_UP_S : TEETH_UP; },
  cungDuoi(){ return this.bo() === 'sua' ? TEETH_DN_S : TEETH_DN; },
  doiBo(b){ App.state.boRang = b; App.render(); },
  /* Hàng in trên sơ đồ có chứa răng này — dùng cho việc chọn cả dải giữa hai lần bấm.
     Tìm trong cả hai bộ chứ không theo bộ đang hiện, vì răng đã ghi từ trước vẫn phải
     chọn được. */
  hangCua(n){ return [TEETH_UP, TEETH_DN, TEETH_UP_S, TEETH_DN_S].find(h => h.includes(n)) || null; },
  /* ---------- Tick "Hàm trên / Hàm dưới" cho sơ đồ ngoài màn chính ----------
     khoa: tên danh sách đang chọn trong App.state (rangChon ở hồ sơ khách, rangTri ở
     màn Điều trị). bo: 'vv' = luôn bộ vĩnh viễn (sơ đồ Điều trị chỉ vẽ bộ này),
     bỏ trống = theo bộ đang hiện. Tick khi chưa bật chọn nhiều thì tự bật luôn. */
  hamCuaBo(ham, bo){
    const sua = bo ? bo === 'sua' : this.bo() === 'sua';
    return ham === 'tren' ? (sua ? TEETH_UP_S : TEETH_UP) : (sua ? TEETH_DN_S : TEETH_DN);
  },
  tickHamHTML(khoa, bo){
    const ds = App.state[khoa] || [];
    const o = (ham, nhan) => {
      const hang = this.hamCuaBo(ham, bo);
      const du = hang.every(n => ds.includes(n));
      return `<label class="tick-ham"><input type="checkbox"${du ? ' checked' : ''}
        onchange="Tooth.datHam('${khoa}','${ham}',this.checked,'${bo || ''}')"> ${nhan}</label>`;
    };
    return `<span class="tick-ham-nhom">${o('tren', 'Hàm trên')}${o('duoi', 'Hàm dưới')}</span>`;
  },
  datHam(khoa, ham, bat, bo){
    const hang = this.hamCuaBo(ham, bo || '');
    let ds = (App.state[khoa] || []).slice();
    if (bat) hang.forEach(n => { if (!ds.includes(n)) ds.push(n); });
    else ds = ds.filter(n => !hang.includes(n));
    App.state[khoa] = ds;
    App.render();
  },
  /* Cùng việc đó cho lưới chọn số răng trong hộp thoại: chỉ đụng tới bộ đang hiện,
     không vẽ lại (vẽ lại là mất phần đang gõ dở trong hộp thoại). */
  hamTrongHop(cb, ham){
    const box = cb.closest('.chon-rang-box'); if (!box) return;
    const bo = [...box.querySelectorAll('div[data-bo]')].find(x => x.style.display !== 'none');
    if (!bo) return;
    const hang = bo.querySelector('.hang-rang[data-ham="' + ham + '"]'); if (!hang) return;
    if (box.dataset.mot) return;
    hang.querySelectorAll('.chon-rang').forEach(b => b.classList.toggle('primary', cb.checked));
    const ds = [...box.querySelectorAll('.chon-rang.primary')].map(b => +b.dataset.n).sort((a, b) => a - b);
    const o = box.querySelector('[name="' + box.dataset.ten + '"]');
    if (o) o.value = ds.join(', ');
    Tooth.sauChon(box, ds, true);
  },
  /* Tick tự sáng/tắt theo răng đang chọn ở bộ đang hiện (bấm từng răng, gõ tay, đổi bộ) */
  capNhatTickHop(box){
    const bo = [...box.querySelectorAll('div[data-bo]')].find(x => x.style.display !== 'none');
    box.querySelectorAll('.tick-ham input[data-ham]').forEach(cb => {
      const hang = bo && bo.querySelector('.hang-rang[data-ham="' + cb.dataset.ham + '"]');
      const nut = hang ? [...hang.querySelectorAll('.chon-rang')] : [];
      cb.checked = nut.length > 0 && nut.every(b => b.classList.contains('primary'));
    });
  },
  /* Vùng nào trên ô ứng với mặt nào của răng này */
  ban(n){
    const tren = this.hamTren(n), phai = this.benPhai(n);
    return {
      top:    tren ? 'N' : 'T',        /* hàm trên: mặt ngoài quay lên */
      bottom: tren ? 'T' : 'N',
      left:   phai ? 'X' : 'G',        /* nửa trái sơ đồ: đường giữa ở bên phải ô */
      right:  phai ? 'G' : 'X',
      center: 'NH',
    };
  },
  tenMat(k){ const m = TOOTH_SURF.find(x => x[0] === k); return m ? m[1] : k; },

  /* Màu của một mặt: sâu = đỏ, đã trám = xanh dương, còn lại để trống */
  mauMat(t, k){
    if (!t || !(t.mat||[]).includes(k)) return '';
    return t.s === 'filled' ? 'var(--info)' : 'var(--danger)';
  },
  /* Ô 5 vùng + vạch cổ răng, vẽ bằng SVG cho nét ở mọi cỡ màn hình */
  svg(n, t){
    const b = this.ban(n), P = (d, k) => {
      const f = this.mauMat(t, k);
      return `<polygon points="${d}" fill="${f || 'var(--surface)'}" stroke="var(--line)" stroke-width="1"><title>${h(this.tenMat(k))}</title></polygon>`;
    };
    const co = this.mauMat(t, 'C');
    return `<svg viewBox="0 0 32 40" width="32" height="40" aria-hidden="true">
      ${P('0,0 32,0 22,10 10,10', b.top)}
      ${P('32,0 32,32 22,22 22,10', b.right)}
      ${P('0,32 32,32 22,22 10,22', b.bottom)}
      ${P('0,0 0,32 10,22 10,10', b.left)}
      ${P('10,10 22,10 22,22 10,22', b.center)}
      <rect x="0" y="34" width="32" height="6" rx="2" fill="${co || 'var(--surface)'}" stroke="var(--line)" stroke-width="1"><title>Cổ răng</title></rect>
    </svg>`;
  },
  /* Ký hiệu đè lên cả răng cho các tình trạng không phải sâu / trám */
  deLen(n, t){
    if (!t) return '';
    const g = [];
    /* Lung lay: hai mũi tên hai bên cho thấy răng lắc được; càng nặng càng đậm.
       Không tô kín mặt răng vì răng lung lay vẫn có thể lành lặn, chỉ là mất bám. */
    if (laLungLay(t.s)) {
      const d = t.s === 'll3' ? 3.2 : t.s === 'll2' ? 2.4 : 1.6;
      g.push(`<path d="M5 16h-3M2 16l2.5-2M2 16l2.5 2M27 16h3M30 16l-2.5-2M30 16l-2.5 2"
        stroke="var(--warn)" stroke-width="${d}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`);
    }
    if (t.s === 'missing')  g.push(`<line x1="3" y1="3" x2="29" y2="29" stroke="var(--muted)" stroke-width="2.5"/><line x1="29" y1="3" x2="3" y2="29" stroke="var(--muted)" stroke-width="2.5"/>`);
    if (t.s === 'crownKL' && !t.nhipCau) g.push(`<rect x="2" y="2" width="28" height="28" rx="4" fill="none" stroke="var(--ink2)" stroke-width="2.5"/><path d="M4 10h24M4 16h24M4 22h24" stroke="var(--ink2)" stroke-width="1.4" opacity=".5"/>`);
    if (t.s === 'crownTS' && !t.nhipCau) g.push(`<rect x="2" y="2" width="28" height="28" rx="4" fill="none" stroke="var(--accent-ink)" stroke-width="2.5"/>`);
    if (t.s === 'thaolap')  g.push(`<rect x="2" y="2" width="28" height="28" rx="4" fill="none" stroke="var(--warn)" stroke-width="2.5" stroke-dasharray="4 3"/>`);
    /* Còn chân răng nằm dưới hàm tháo lắp — vạch ngắn ở vùng chân răng */
    if (t.s === 'thaolap' && t.chanRang) g.push(`<path d="M16 20v9" stroke="var(--warn)" stroke-width="3" stroke-linecap="round"/>`);
    if (t.s === 'implant')  g.push(`<path d="M16 4v24" stroke="var(--accent)" stroke-width="3"/><path d="M10 10h12M10 15h12M10 20h12M10 25h12" stroke="var(--accent)" stroke-width="2"/>`);
    /* Nhịp cầu: thân răng sứ KHÔNG có chân, treo giữa hai răng trụ. Vẽ thân răng
       hở đáy, thêm hai mấu nối sang hai bên và vạch nướu bên dưới để thấy rõ
       nó chỉ tì lên nướu chứ không cắm xuống xương. */
    if (t.s === 'pontic' || (laSu(t.s) && t.nhipCau)) g.push(`<rect x="5" y="3" width="22" height="21" rx="4" fill="none" stroke="var(--accent-ink)" stroke-width="2.5"/><path d="M1 13h4M27 13h4" stroke="var(--accent-ink)" stroke-width="3.5" stroke-linecap="round"/><path d="M7 29h18" stroke="var(--accent-ink)" stroke-width="2" stroke-linecap="round" opacity=".75"/>`);
    /* Lỗ dò và sưng đáy hành lang là DẤU HIỆU quan sát được, không phải cách điều trị,
       nên đánh dấu được cùng lúc với bất kỳ tình trạng nào của răng. */
    if (t.loDo) g.push(`<circle cx="27" cy="5" r="3.6" fill="var(--surface)" stroke="var(--danger)" stroke-width="1.8"/><circle cx="27" cy="5" r="1.4" fill="var(--danger)"/>`);
    if (t.sung) g.push(`<path d="M2 30 q5 -6 10 0 z" fill="var(--warn)" stroke="var(--warn)" stroke-width="1.2" stroke-linejoin="round"/>`);
    /* Nội nha: vạch dọc ở chân răng — chồng được lên cả răng sứ, đúng thực tế lâm sàng */
    if (t.s === 'noinha' || (t.nn && TT_CO_NOI_NHA.includes(t.s)))
      g.push(`<path d="M16 6v20" stroke="var(--warn)" stroke-width="2.5" stroke-linecap="round"/><circle cx="16" cy="28" r="2.6" fill="var(--warn)"/>`);
    /* Chân răng còn sót: chỉ còn phần chân, thân răng đã mất */
    if (t.s === 'chanrang') g.push(`<path d="M11 14h10l-2 15h-6z" fill="var(--muted)" fill-opacity=".35" stroke="var(--ink2)" stroke-width="1.8" stroke-linejoin="round"/><path d="M6 12h20" stroke="var(--ink2)" stroke-width="2" stroke-dasharray="3 3"/>`);
    return g.length ? `<svg class="tooth-ov" viewBox="0 0 32 40" width="32" height="40" aria-hidden="true">${g.join('')}</svg>` : '';
  },
  /* Câu mô tả ngắn để hiện khi rê chuột và in ra bệnh án */
  moTa(n, t){
    if (!t || (t.s === 'ok' && !t.nn && !t.loDo && !t.sung && !(t.mat||[]).length && !t.note)) return 'Bình thường';
    const p = [];
    const ten = (t.s === 'khac' && (t.sKhac || '').trim())
      || TEN_TT[t.s] || (TOOTH_STATES.find(x => x[0] === t.s) || [])[1] || '';
    if (t.s && t.s !== 'ok') p.push(ten);
    if ((t.mat||[]).length) p.push((t.s === 'filled' ? 'trám mặt ' : 'mặt ') + t.mat.map(k=>this.tenMat(k).replace(/^Mặt /,'').toLowerCase()).join(', '));
    if (t.nn && TT_CO_NOI_NHA.includes(t.s)) p.push('đã nội nha');
    if (t.chanRang && t.s === 'thaolap') p.push('còn chân răng');
    if (laSu(t.s)) p.push(t.nhipCau ? 'nhịp cầu' : 'răng trụ');
    if (t.loDo) p.push('lỗ dò');
    if (t.sung) p.push('sưng đáy hành lang');
    if (t.note) p.push(t.note);
    return p.join(' · ');
  },
  /* Làm xong một dịch vụ thì cái răng đó trở thành gì — dùng để dựng sẵn
     sơ đồ SAU ĐIỀU TRỊ từ những hạng mục đã hoàn tất. Bác sĩ sửa lại được. */
  ketQua(tenDV){
    const t = Combo.norm(tenDV || '');
    if (!t) return null;
    if (/nho rang|tieu phau|nho chan rang/.test(t))                  return {s: 'missing', xoaMat: 1};
    if (/implant|tru implant|cay ghep/.test(t))                      return {s: 'implant', xoaMat: 1};
    if (/thao lap|ham khung|ham nhua|ham deo|ham gia/.test(t))       return {s: 'thaolap', xoaMat: 1};
    if (/veneer|toan su|zirconia|emax|cercon|lava|endocrown|inlay|onlay|cau rang su/.test(t))
                                                                     return {s: 'crownTS', xoaMat: 1};
    if (/su kim loai|hop kim|titan|mao su|rang su|boc su/.test(t))    return {s: 'crownKL', xoaMat: 1};
    if (/noi nha|dieu tri tuy|chua tuy|lay tuy/.test(t))             return {nn: 1};
    if (/tram|che tuy|phuc hoi than rang/.test(t))                   return {s: 'filled'};
    return null;   /* cạo vôi, tẩy trắng, khám… không đổi hình răng */
  },
  /* Một hạng mục điều trị ghi "36, 37" hoặc "R36" — tách ra thành danh sách số răng */
  rangCua(t){
    return String((t && t.tooth) || '').split(/[,;/]+/).map(x => x.trim())
      .map(x => parseInt(String(x).replace(/^R/i, ''), 10))
      .filter(n => !isNaN(n) && n >= 11 && n <= 85);
  },

  /* Tổng kết cả hàm — dùng cho bệnh án và bản in.
     lop = 'teeth' (trước điều trị), 'teethKH' (kế hoạch) hoặc 'teethST' (sau điều trị). */
  tomTat(c, lop){
    const kho = (c && c[lop || 'teeth']) || {};
    const ds = Object.keys(kho).map(Number).filter(n=>!isNaN(n)).sort((a,b)=>a-b);
    const dong = ds.map(n => ({n, mo: this.moTa(n, kho[n])})).filter(x => x.mo !== 'Bình thường');
    const hk = (c && c[{teethKH: 'hamKhungKH', teethST: 'hamKhungST'}[lop] || 'hamKhung']) || {};
    const khung = [hk.tren && 'hàm trên', hk.duoi && 'hàm dưới'].filter(Boolean);
    return {dong, khung, note: hk.note || ''};
  },

  /* Vẽ cả một hàm. lop quyết định đọc sơ đồ hiện trạng hay sơ đồ kế hoạch. */
  hamHTML(c, lop){
    const kho = c[lop] || {};
    const hang = ds => ds.map(n => {
      const t = kho[n];
      const co = t && (t.s !== 'ok' || t.nn || t.loDo || t.sung || (t.mat||[]).length);
      /* Trên sơ đồ kế hoạch: nhấn răng nào ĐÃ CÓ kế hoạch điều trị */
      /* Sơ đồ sau điều trị: nhấn răng nào đã từng được làm gì đó */
      const khac = (lop === 'teethKH' && !!(t && t.dichVu))
        || (lop === 'teethST' && Cust.lichSuRang(c, n).length > 0);
      const dangChon = (App.state.rangChon || []).includes(n) || App.state.rangMo === n;
      return `<button class="tooth ${co?'co-van-de':''} ${khac?'doi-theo-kh':''} ${dangChon?'dang-chon':''}"
        onclick="Cust.toothClick(${n},'${lop}',event)" title="Răng ${n} — ${h(this.moTa(n,t))}">
        <span class="tooth-svg">${this.svg(n,t)}${this.deLen(n,t)}</span>
        <span class="tooth-no num">${n}</span></button>`;
    }).join('');
    const bo = this.bo(), nua = bo === 'sua' ? 5 : 8;
    const tren = this.cungTren(), duoi = this.cungDuoi();
    /* Răng đã ghi ở bộ KIA vẫn còn nguyên trong hồ sơ nhưng không hiện trên sơ đồ này.
       Không nói ra thì nhìn vào tưởng mất dữ liệu, hoặc tệ hơn là ghi đè lên. */
    const boKia = bo === 'sua' ? TEETH_UP.concat(TEETH_DN) : TEETH_UP_S.concat(TEETH_DN_S);
    const soKia = boKia.filter(n => { const t = kho[n];
      return t && (t.s !== 'ok' || t.nn || t.loDo || t.sung || (t.mat||[]).length || t.dichVu); }).length;
    return `<div class="subtabs" style="margin-bottom:8px">
        <button class="subtab ${bo==='vv'?'active':''}" onclick="Tooth.doiBo('vv')">Răng vĩnh viễn</button>
        <button class="subtab ${bo==='sua'?'active':''}" onclick="Tooth.doiBo('sua')">Răng sữa</button>
        ${lop === 'teethST' ? '' : this.tickHamHTML('rangChon')}
      </div>
      ${soKia ? `<div class="note-block warn-block" style="margin-bottom:8px">Đã ghi <b>${soKia} răng</b>
        ở bộ ${bo==='sua'?'vĩnh viễn':'sữa'} — không hiện trên sơ đồ này.
        <button class="btn small" onclick="Tooth.doiBo('${bo==='sua'?'vv':'sua'}')">Xem bộ đó</button></div>` : ''}
      <div class="arch" style="margin-bottom:10px">${hang(tren.slice(0,nua))}<span class="gap-mid"></span>${hang(tren.slice(nua))}</div>
      <div class="arch">${hang(duoi.slice(0,nua))}<span class="gap-mid"></span>${hang(duoi.slice(nua))}</div>`;
  },
  /* Lưới chọn số răng cho các hộp thoại không gắn với sơ đồ của một khách cụ thể
     (vd: thêm dịch vụ vào kế hoạch). Bấm để chọn / bỏ chọn, có thể chọn nhiều răng. */
  /* ---------- Hồ sơ của MỘT cái răng, gom từ cả bốn khâu ----------
     Khám ghi tình trạng, trang Dịch vụ ghi dịch vụ và tiến trình, Lab ghi hàng đặt.
     Bốn chỗ đó cùng nói về một cái răng nhưng nằm bốn màn khác nhau; hỏi "răng 36 đang
     thế nào" thì phải mở ba bốn chỗ mới trả lời được. Hàm này trả lời một lần. */
  hoSoRang(c, n){
    if (!c) return null;
    const tt = (c.teeth || {})[n];
    const kh = (c.teethKH || {})[n] || {};
    const st = (c.teethST || {})[n];
    const dt = (db.treatments || []).filter(t => t.customerId === c.id && Tooth.rangCua(t).includes(+n));
    const lab = (db.labs || []).filter(l => l.customerId === c.id
      && String(l.teeth || '').split(/[^0-9]+/).includes(String(n)));
    const moTa = tt ? Tooth.moTa(n, tt) : '';
    return {
      n: +n,
      tinhTrang: (moTa && moTa !== 'Bình thường') ? moTa : '',
      chanDoan: kh.chanDoan ? icdName(kh.chanDoan) : '',
      dichVu: kh.dichVu || '',
      dieuTri: dt, lab,
      sauDT: st ? Tooth.moTa(n, st) : '',
      /* Có gì đáng để chấm một dấu lên con số răng không */
      coTT: !!(moTa && moTa !== 'Bình thường'),
      coDV: !!(kh.dichVu || dt.length),
      coDT: dt.some(t => t.status === 'Đang điều trị' || t.status === 'Hoàn tất'),
      coLab: lab.length > 0,
    };
  },
  /* Một dòng tóm tắt cho tooltip trên con số răng */
  tomTatRang(c, n){
    const r = this.hoSoRang(c, n);
    if (!r) return 'Răng ' + n;
    const ds = ['Răng ' + n];
    if (r.tinhTrang) ds.push('Tình trạng: ' + r.tinhTrang);
    if (r.chanDoan)  ds.push('Chẩn đoán: ' + r.chanDoan);
    if (r.dichVu)    ds.push('Dịch vụ: ' + r.dichVu);
    r.dieuTri.forEach(t => ds.push('Điều trị: ' + t.name + ' — ' + t.status));
    r.lab.forEach(l => ds.push('Lab: ' + (l.type||'') + ' · ' + (l.labName||'') + ' — ' + labStatus(l)[1]));
    if (ds.length === 1) ds.push('chưa ghi gì');
    return ds.join('\n');
  },
  /* Khối chi tiết dưới sơ đồ — hiện đủ bốn khâu của những răng đang chọn */
  chiTietHTML(c, ds){
    if (!c) return '<span class="sub-line">Chọn khách hàng trước thì sơ đồ mới hiện được hồ sơ của từng răng.</span>';
    if (!ds || !ds.length) return '<span class="sub-line">Bấm vào một răng để xem răng đó đang có gì: tình trạng, chẩn đoán, dịch vụ, tiến trình điều trị, hàng lab.</span>';
    return ds.map(n => {
      const r = Tooth.hoSoRang(c, n);
      const d = [];
      if (r.tinhTrang) d.push(`<b>Tình trạng:</b> ${h(r.tinhTrang)}`);
      if (r.chanDoan)  d.push(`<b>Chẩn đoán:</b> ${h(r.chanDoan)}`);
      if (r.dichVu)    d.push(`<b>Dịch vụ:</b> ${h(r.dichVu)}`);
      r.dieuTri.forEach(t => d.push(`<b>Điều trị:</b> ${h(t.name)} <span class="pill ${trangThaiMau(t.status)}">${h(t.status)}</span>`
        + ((t.cd || []).length ? ` <span class="sub-line">${t.cd.length} công đoạn đã làm</span>` : '')));
      r.lab.forEach(l => d.push(`<b>Lab:</b> ${h(l.type||'')} · ${h(l.labName||'')}
        <span class="pill ${labStatus(l)[0]}">${h(labStatus(l)[1])}</span>`));
      if (r.sauDT) d.push(`<b>Sau điều trị:</b> ${h(r.sauDT)}`);
      return `<div class="tooth-info" style="margin:6px 0"><b>Răng ${n}</b>${
        d.length ? '<br>' + d.join('<br>') : ' — <span class="sub-line">chưa ghi gì cho răng này</span>'}</div>`;
    }).join('');
  },
  /* ---------- Lưới chọn số răng dùng chung cho MỌI hộp thoại ----------
     opt: {giaTri, khach (id khách), khachTu (tên ô chứa id khách trong cùng form),
           onchon (JS chạy sau mỗi lần bấm), nhieu:false để chỉ chọn một răng}
     Sơ đồ này không phải cái lưới trơ như trước: mỗi con số mang dấu cho biết răng đó
     đã có tình trạng / dịch vụ / đang điều trị / có hàng lab, rê chuột ra tóm tắt, bấm
     vào thì bên dưới hiện đủ hồ sơ của răng — cùng một dữ liệu mà bốn màn đang dùng. */
  chonSoHTML(ten, opt){
    opt = opt || {};
    const id = 'cr' + Math.random().toString(36).slice(2, 8);
    const chon = Tooth.tachSo(opt.giaTri);
    const c = opt.khach ? custById(opt.khach) : null;
    /* Mỗi hàm 16 răng phải nằm GỌN MỘT HÀNG thì mới ra hình cung hàm; rớt xuống
       dòng là nhìn không còn ra trái phải trên dưới nữa. Nút co lại vừa đủ, và cho
       cuộn ngang khi màn hình quá hẹp thay vì xuống dòng. */
    const hang = ds => ds.map(n => {
      const r = c ? Tooth.hoSoRang(c, n) : null;
      const cham = r ? [r.coTT && 'cham-tt', r.coDV && 'cham-dv', r.coDT && 'cham-dt', r.coLab && 'cham-lab']
        .filter(Boolean) : [];
      return `<button type="button" class="btn small chon-rang${chon.includes(n) ? ' primary' : ''}" data-n="${n}"
        onclick="Tooth.chonSo(this,'${ten}')" title="${h(c ? Tooth.tomTatRang(c, n) : 'Răng ' + n)}"
        style="flex:none;min-width:0;width:30px;padding:4px 0 2px;font-size:12px">${n}
        <span class="cham-hang">${cham.map(k => `<i class="${k}"></i>`).join('')}</span></button>`;
    }).join('');
    const cung = (tren, duoi, nua) =>
      `<div class="hang-rang" data-ham="tren">${hang(tren.slice(0,nua))}<span style="flex:none;width:12px"></span>${hang(tren.slice(nua))}</div>
       <div class="hang-rang" data-ham="duoi">${hang(duoi.slice(0,nua))}<span style="flex:none;width:12px"></span>${hang(duoi.slice(nua))}</div>`;
    const tick = (ham, nhan, hangHam) => `<label class="tick-ham"><input type="checkbox" data-ham="${ham}"${
      hangHam.every(n => chon.includes(n)) ? ' checked' : ''} onchange="Tooth.hamTrongHop(this,'${ham}')"> ${nhan}</label>`;
    /* Răng đã chọn nằm ở bộ nào thì mở sẵn bộ đó, khỏi phải tự đi tìm */
    const bo = chon.length ? (chon.some(n => n >= 51) ? 'sua' : 'vv') : Tooth.bo();
    /* Vẽ sẵn CẢ HAI bộ rồi ẩn một bộ, chứ không vẽ lại khi bấm. Lưới này nằm trong hộp
       thoại, mà App.render() chỉ vẽ lại màn chính nên bấm sẽ không ăn; còn vẽ lại cả
       hộp thoại thì bay mất chẩn đoán và dịch vụ đang gõ dở ở dưới.
       Ẩn/hiện cũng giữ nguyên răng đã chọn ở bộ kia — chọn R54 rồi đổi sang răng vĩnh
       viễn thì R54 vẫn nằm trong danh sách, vì có ca đụng cả hai bộ. */
    return `<div class="chon-rang-box" data-id="${id}" data-ten="${h(ten)}"
      data-kh="${h(opt.khach || '')}" data-khtu="${h(opt.khachTu || '')}"
      data-mot="${opt.nhieu === false ? '1' : ''}" data-onchon="${h(opt.onchon || '')}">
      <input type="text" name="${ten}" value="${h(opt.giaTri || '')}" placeholder="Bấm răng trên sơ đồ, hoặc gõ: 36, 37"
        oninput="Tooth.goTay(this)" style="margin-bottom:6px">
      <div class="subtabs" style="margin-bottom:6px">
        <button type="button" class="subtab ${bo==='vv'?'active':''}" data-bo="vv" onclick="Tooth.doiBoLuoi(this,'vv')">Răng vĩnh viễn</button>
        <button type="button" class="subtab ${bo==='sua'?'active':''}" data-bo="sua" onclick="Tooth.doiBoLuoi(this,'sua')">Răng sữa</button>
        ${opt.nhieu === false ? '' : `<span class="tick-ham-nhom">${tick('tren', 'Hàm trên', bo === 'sua' ? TEETH_UP_S : TEETH_UP)}${tick('duoi', 'Hàm dưới', bo === 'sua' ? TEETH_DN_S : TEETH_DN)}</span>`}
      </div>
      <div style="overflow-x:auto;max-width:100%">
        <div data-bo="vv"${bo==='vv'?'':' style="display:none"'}>${cung(TEETH_UP, TEETH_DN, 8)}</div>
        <div data-bo="sua"${bo==='sua'?'':' style="display:none"'}>${cung(TEETH_UP_S, TEETH_DN_S, 5)}</div>
      </div>
      ${c ? `<div class="combo-hint chu-thich-rang">
        <span><i class="cham-tt"></i> có tình trạng</span>
        <span><i class="cham-dv"></i> có dịch vụ</span>
        <span><i class="cham-dt"></i> đang/đã điều trị</span>
        <span><i class="cham-lab"></i> có hàng lab</span></div>` : ''}
      <div class="combo-hint">Đang chọn: <b class="so-rang-da-chon">${chon.length ? chon.map(n=>'R'+n).join(', ') : 'chưa chọn răng nào'}</b>
        — bấm lần nữa để bỏ chọn.${opt.nhieu === false ? '' : ' Không chọn răng nào thì tính cho cả hàm.'}</div>
      <div class="ho-so-rang">${Tooth.chiTietHTML(c, chon)}</div>
    </div>`;
  },
  /* "36, 37" / "R36" / "16-17" -> [36, 37] */
  tachSo(v){
    return [...new Set(String(v == null ? '' : v).split(/[^0-9]+/)
      .map(x => parseInt(x, 10)).filter(n => !isNaN(n) && n >= 11 && n <= 85))].sort((a,b)=>a-b);
  },
  /* Gõ tay vào ô thì các nút trên sơ đồ phải sáng theo, không thì hai bên nói hai kiểu */
  goTay(inp){
    const box = inp.closest('.chon-rang-box'); if (!box) return;
    const ds = Tooth.tachSo(inp.value);
    box.querySelectorAll('.chon-rang').forEach(b => b.classList.toggle('primary', ds.includes(+b.dataset.n)));
    Tooth.sauChon(box, ds, false);
  },
  /* Đổi bộ ngay tại chỗ, không vẽ lại gì. Có ghi vào App.state để sơ đồ bên ngoài
     lần vẽ sau cũng theo cùng một bộ. */
  doiBoLuoi(btn, b){
    App.state.boRang = b;
    /* Khoanh đúng cái hộp đang bấm — một form có thể có nhiều sơ đồ, đổi bộ ở hộp này
       mà kéo theo hộp kia thì người ta mất chỗ đang chọn dở. */
    const hop = btn.closest('.chon-rang-box') || btn.closest('.f') || btn.closest('form') || document;
    hop.querySelectorAll('.subtab[data-bo]').forEach(x => x.classList.toggle('active', x.dataset.bo === b));
    hop.querySelectorAll('div[data-bo]').forEach(x => { x.style.display = x.dataset.bo === b ? '' : 'none'; });
    hop.querySelectorAll('.chon-rang-box').forEach(x => Tooth.capNhatTickHop(x));
    if (hop.classList && hop.classList.contains('chon-rang-box')) Tooth.capNhatTickHop(hop);
  },
  chonSo(btn, ten){
    const box = btn.closest('.chon-rang-box');
    if (!box) return;
    /* Hộp nào chỉ lấy MỘT răng (vd: xem hồ sơ răng) thì bấm cái mới là bỏ cái cũ */
    if (box.dataset.mot && !btn.classList.contains('primary'))
      box.querySelectorAll('.chon-rang.primary').forEach(b => b.classList.remove('primary'));
    btn.classList.toggle('primary');
    const ds = [...box.querySelectorAll('.chon-rang.primary')].map(b => +b.dataset.n).sort((a, b) => a - b);
    const o = box.querySelector('[name="' + ten + '"]');
    if (o) o.value = ds.join(', ');
    Tooth.sauChon(box, ds, true);
  },
  /* Cập nhật dòng "đang chọn" và khối hồ sơ răng, rồi chạy lệnh mà hộp thoại gửi kèm
     (tính lại tiền, đếm số lượng theo số răng…). Dùng chung cho cả bấm lẫn gõ tay. */
  sauChon(box, ds, chayOnchon){
    const nhan = box.querySelector('.so-rang-da-chon');
    if (nhan) nhan.textContent = ds.length ? ds.map(n => 'R' + n).join(', ') : 'chưa chọn răng nào';
    Tooth.capNhatTickHop(box);
    const o = box.querySelector('.ho-so-rang');
    if (o) {
      /* Khách lấy từ ô trong form nếu hộp thoại có chọn khách (phiếu lab), không thì
         lấy khách đã gắn sẵn lúc mở hộp. */
      let cid = box.dataset.kh || '';
      const f = box.closest('form');
      if (box.dataset.khtu && f) cid = (f.querySelector('[name="' + box.dataset.khtu + '"]') || {}).value || cid;
      o.innerHTML = Tooth.chiTietHTML(cid ? custById(cid) : null, ds);
    }
    if (chayOnchon && box.dataset.onchon) {
      try { (new Function(box.dataset.onchon)).call(box); } catch(e){}
    }
  },
  tomTatHTML(c, lop){
    const {dong, khung, note} = this.tomTat(c, lop);
    const km = khung.length
      ? `<div class="pill warn" style="margin-top:10px">Hàm khung tháo lắp: ${h(khung.join(' và '))}${note?' — '+h(note):''}</div>` : '';
    const ds = dong.length
      ? `<div class="tooth-info"><b>${dong.length} răng:</b> ${dong.map(x=>`R${x.n}: ${h(x.mo)}`).join(' · ')}</div>`
      : `<div class="tooth-info">Chưa đánh dấu răng nào — nhấn vào răng để ghi.</div>`;
    return km + ds;
  },
  chuThichHTML(){
    return `<div class="legend" style="margin-top:12px">
      <span><i style="background:var(--danger)"></i>Sâu (tô mặt bị sâu)</span>
      <span><i style="background:var(--info)"></i>Đã trám (tô mặt đã trám)</span>
      <span><i class="lg-nn"></i>Đã nội nha</span>
      <span><i class="lg-kl"></i>Răng sứ kim loại</span>
      <span><i class="lg-ts"></i>Răng sứ toàn sứ</span>
      <span><i class="lg-tl"></i>Răng tháo lắp</span>
      <span><i class="lg-im"></i>Implant</span>
      <span><i class="lg-nc"></i>Nhịp cầu (răng sứ treo)</span>
      <span><i class="lg-cr"></i>Chân răng còn sót</span>
      <span><i class="lg-mat"></i>Mất răng</span>
      <span><i style="background:var(--warn)"></i>↔ Lung lay (mũi tên càng đậm càng nặng)</span>
      <span><i class="lg-lodo"></i>Lỗ dò</span>
      <span><i class="lg-sung"></i>Sưng đáy hành lang</span>
    </div>`;
  },
};

/* ---------- Bảng giá dịch vụ ---------- */
/* Thứ tự nhóm đi theo mạch điều trị thật: khám → nha chu → trám → nội nha → nhổ →
   phục hình → implant → chỉnh nha → trẻ em → thẩm mỹ. Trước đây Nhổ răng chen vào
   giữa Trám răng và Điều trị tủy, tách đôi hai việc vốn đi liền nhau. */
/* Nhóm dịch vụ — bảng mặc định khi phòng khám chưa tự đặt. Thứ tự ở đây cũng là
   thứ tự hiện trong bảng giá và trong ô chọn nhóm. */
const NHOM_DV_MAC_DINH = ['Chẩn đoán hình ảnh','Nha chu','Trám răng','Điều trị tủy','Nhổ răng',
                 'Phục hình sứ','Phục hình tháo lắp','Implant','Chỉnh nha',
                 'Răng trẻ em','Thẩm mỹ','Khác'];
/* NHOM_DV đọc thẳng từ dữ liệu phòng khám. Để là thuộc tính của window chứ không
   phải const, vì mọi chỗ trong app đang dùng nó như một mảng — làm cách này thì
   không phải sửa chỗ nào mà vẫn sửa được danh sách từ màn Cài đặt. */
Object.defineProperty(window, 'NHOM_DV', {
  get(){
    const ds = (typeof db !== 'undefined' && db && db.nhomDV) || null;
    return (Array.isArray(ds) && ds.length) ? ds : NHOM_DV_MAC_DINH;
  },
});
const Svc = {
  /* Gợi ý dịch vụ dùng chung cho ô đặt lịch và ô lập hạng mục: bỏ trùng tên,
     xếp theo nhóm rồi theo tên, ghi kèm nhóm và giá ở bên phải. */
  goiY(coGia){
    const m = new Map();
    (db.services || []).forEach(x => {
      const k = Combo.norm(x.name || ''); if (!k) return;
      const cu = m.get(k);
      if (!cu || (!cu.price && x.price)) m.set(k, x);
    });
    const thu = g => { const i = NHOM_DV.indexOf(g); return i < 0 ? 99 : i; };
    return [...m.values()]
      .sort((a, b) => thu(a.group) - thu(b.group) || this.thuTu(a) - this.thuTu(b)
                   || String(a.name).localeCompare(String(b.name), 'vi'))
      .map(x => ({t: x.name, s: (x.group || '') + (coGia && x.price ? ' · ' + money(x.price) : '')}));
  },

  /* ---------- Thứ tự hiển thị trong một nhóm ----------
     Lấy theo vị trí trên bảng giá giấy của phòng khám (BG_THU_TU trong banggia.js),
     không lấy theo thứ tự bản ghi được thêm vào — thêm vào lúc nào thì tuỳ lịch sử
     nhập liệu, nên cùng một loại dịch vụ nằm rải rác khắp nhóm.
     Dịch vụ nào quản lý tự đặt số thứ tự thì số đó thắng; dịch vụ tự thêm mà không
     có trong bảng giá chuẩn thì xuống cuối nhóm, xếp theo vần. */
  thuTu(s){
    if (s.stt !== undefined && s.stt !== null && s.stt !== '' && !isNaN(+s.stt)) return +s.stt;
    if (typeof BG_THU_TU !== 'undefined' && typeof bgKey === 'function') {
      const i = BG_THU_TU[bgKey(s.name)];
      if (i !== undefined) return i;
    }
    return 9000;
  },
  sapXep(ds){
    return ds.slice().sort((a, b) =>
      this.thuTu(a) - this.thuTu(b) || String(a.name).localeCompare(String(b.name), 'vi'));
  },

  /* Gợi ý chỉ có TÊN dịch vụ — dùng cho ô hẹp như "Kế hoạch điều trị" của từng răng,
     ở đó tên nhóm hiện bên phải làm chữ chồng lên nhau, đọc không ra. */
  goiYTen(){ return this.goiY().map(x => x.t); },

  /* Danh sách đang hiện, đã lọc và xếp nhóm. Tách ra vì cả lúc vẽ bảng lẫn lúc bấm
     "chọn cả nhóm" đều cần, và hai chỗ phải ra y hệt nhau. */
  nhomLoc(){
    const tim = Combo.norm(App.state.svcQ || '');
    const loc = ds => ds.filter(s => !tim || Combo.norm(s.name).includes(tim) || Combo.norm(s.group||'').includes(tim));
    return NHOM_DV.map(g => ({g, ds: this.sapXep(loc(db.services.filter(s => s.group === g)))}))
      .concat([{g:'(chưa xếp nhóm)', ds: this.sapXep(loc(db.services.filter(s => !NHOM_DV.includes(s.group))))}])
      .filter(x => x.ds.length);
  },
  /* Ô đã tick nằm ngoài DOM: gõ một phím trong ô tìm là bảng vẽ lại từ đầu, để trong
     DOM thì tick bao nhiêu cũng mất sạch. */
  _chon: new Set(),
  daChon(){
    const co = new Set(db.services.map(x => x.id));
    [...this._chon].forEach(id => { if (!co.has(id)) this._chon.delete(id); });
    return this._chon;
  },
  chonDoi(id){
    if (this._chon.has(id)) this._chon.delete(id); else this._chon.add(id);
    this.bang();
  },
  chonCaNhom(i){
    const n = this.nhomLoc()[i]; if (!n) return;
    const het = n.ds.every(s => this._chon.has(s.id));
    n.ds.forEach(s => het ? this._chon.delete(s.id) : this._chon.add(s.id));
    this.bang();
  },
  boChon(){ this._chon.clear(); this.bang(); },
  xoaNhieu(){
    if (!Perm.can('caidat')) { App.toast('Chỉ quản lý mới sửa được bảng giá'); return; }
    const ids = [...this.daChon()];
    if (!ids.length) return;
    const ds = db.services.filter(x => ids.includes(x.id));
    const dung = ds.reduce((t, x) => t + this.demDung(x.id), 0);
    const ten = ds.slice(0, 12).map(x => '• ' + x.name).join('\n')
      + (ds.length > 12 ? '\n• … và ' + (ds.length - 12) + ' dịch vụ nữa' : '');
    if (!confirm('Xóa ' + ds.length + ' dịch vụ khỏi bảng giá?\n\n' + ten
      + (dung ? '\n\n' + dung + ' hạng mục điều trị đã dùng những dịch vụ này. Hồ sơ cũ vẫn giữ nguyên tên và giá, chỉ mất gợi ý khi lập hạng mục mới.' : '')
      + '\n\nKhông hoàn tác được.')) return;
    db.services = db.services.filter(x => !ids.includes(x.id));
    this._chon.clear();
    save(); App.render(); this.bang();
    App.toast('Đã xóa ' + ds.length + ' dịch vụ');
  },

  bang(q){
    if (q != null) App.state.svcQ = q;
    const sua = Perm.can('caidat');
    const theoNhom = this.nhomLoc();
    const chon = this.daChon();
    /* Đang lọc thì có thể có dòng đã tick mà không hiện — phải nói ra, không thì bấm
       xóa lại mất thêm những dòng không nhìn thấy. */
    const hien = new Set(theoNhom.flatMap(x => x.ds.map(s => s.id)));
    const an = [...chon].filter(id => !hien.has(id)).length;
    const chuaGia = db.services.filter(s => !s.price && !s.mienPhi).length;
    const rows = theoNhom.map(({g, ds}) => `
      <tr><td colspan="${sua?4:2}" style="background:var(--surface2);font-weight:700">
        ${sua?`<input type="checkbox" style="margin-right:8px" title="Chọn cả nhóm"
          ${ds.every(s => chon.has(s.id)) ? 'checked' : ''}
          onclick="event.stopPropagation();Svc.chonCaNhom(${theoNhom.findIndex(x=>x.g===g)})">`:''}
        ${h(g)} <span class="sub-line">· ${ds.length} dịch vụ</span></td></tr>
      ${ds.map(s => `<tr id="svcRow-${s.id}"${sua?` class="clickable${chon.has(s.id)?' sel-row':''}" onclick="Svc.form('${s.id}')"`:''}>
        ${sua?`<td style="width:34px"><input type="checkbox" ${chon.has(s.id)?'checked':''}
          onclick="event.stopPropagation();Svc.chonDoi('${s.id}')"></td>`:''}
        <td>${h(s.name)}
        ${(s.xuatXu||s.baoHanh||s.note)?`<br><span class="sub-line">${[s.xuatXu, s.baoHanh?'BH '+s.baoHanh:'', s.note].filter(Boolean).map(h).join(' · ')}</span>`:''}</td>
        <td class="r num" style="font-weight:600">${s.price ? money(s.price) : (s.mienPhi ? '<span class="pill ok">Miễn phí</span>' : '<span class="pill warn">chưa đặt giá</span>')}
          ${s.donVi?`<br><span class="sub-line">/ ${h(s.donVi)}</span>`:''}</td>
        ${sua?`<td style="white-space:nowrap"><button class="btn small" onclick="event.stopPropagation();Svc.form('${s.id}')">Sửa</button></td>`:''}</tr>`).join('')}`).join('');
    App.modal('Bảng giá dịch vụ', `
      ${sua ? `<div class="form-actions" style="justify-content:flex-start;margin-bottom:10px">
        <button class="btn primary" onclick="Svc.form()">${IC.plus} Thêm dịch vụ</button>
        <button class="btn" onclick="Svc.nhomBang()">Nhóm dịch vụ</button>
        <button class="btn" onclick="Svc.napBangGia()">Nạp bảng giá phòng khám</button>
        ${(() => { const n = Svc.nhomTrung().length;
          return `<button class="btn ${n?'danger':''}" onclick="Svc.donTrung()">Dọn trùng lặp${n?` (${n} nhóm)`:''}</button>`; })()}
        ${chuaGia?`<span class="pill warn">${chuaGia} dịch vụ chưa đặt giá</span>`:''}</div>
        ${chon.size ? `<div class="note-block warn-block" style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:10px">
          <b>Đã chọn ${chon.size} dịch vụ</b>
          ${an ? `<span class="sub-line">trong đó <b>${an}</b> không hiện vì đang lọc — xóa là mất luôn cả những dòng đó</span>` : ''}
          <span class="spacer"></span>
          <button class="btn small" onclick="Svc.boChon()">Bỏ chọn</button>
          <button class="btn small danger" onclick="Svc.xoaNhieu()">Xóa ${chon.size} dịch vụ</button></div>` : ''}`
      : '<div class="note-block mb">Chỉ quản lý mới sửa được bảng giá. Bạn xem để báo giá cho khách.</div>'}
      <div class="searchbar" style="margin-bottom:10px">${IC.search}<input id="svcQ" placeholder="Tìm tên dịch vụ hoặc nhóm..."
        value="${h(App.state.svcQ||'')}" autocomplete="off"
        oninput="Svc.bang(this.value);const i=document.getElementById('svcQ');i.focus();i.setSelectionRange(i.value.length,i.value.length)"></div>
      <div class="tbl-wrap"><table style="min-width:420px">
        <thead><tr>${sua?'<th></th>':''}<th>Dịch vụ</th><th class="r">Đơn giá</th>${sua?'<th></th>':''}</tr></thead>
        <tbody>${rows || `<tr><td colspan="4" class="sub-line">Không tìm thấy dịch vụ nào.</td></tr>`}</tbody></table></div>
      <div class="note-block" style="margin-top:12px">Bấm vào một dòng để sửa <b>tên, nhóm dịch vụ và giá</b>.
        Tick ô vuông để <b>chọn nhiều dịch vụ rồi xóa một lượt</b>; tick ở dòng tên nhóm là chọn cả nhóm.
        Sửa giá ở đây <b>không làm đổi giá của những hạng mục đã lập trước đó</b> — hồ sơ cũ giữ nguyên giá lúc chốt,
        giá mới chỉ áp cho hạng mục lập từ bây giờ.</div>`);
  },
  form(id){
    if (!Perm.can('caidat')) { App.toast('Chỉ quản lý mới sửa được bảng giá'); return; }
    const s = id ? db.services.find(x=>x.id===id) : {group:'Phục hình sứ', price:0};
    App.modal(id?'Sửa dịch vụ':'Thêm dịch vụ', `
    <form class="form-grid" onsubmit="Svc.save(event,'${id||''}')">
      <div class="f full"><label>Tên dịch vụ</label><input name="name" required value="${h(s.name||'')}"></div>
      <div class="f"><label>Nhóm dịch vụ</label><select name="group">
        ${NHOM_DV.map(g=>`<option${s.group===g?' selected':''}>${h(g)}</option>`).join('')}</select></div>
      <div class="f"><label>Đơn giá (₫)</label>${Tien.o('price', s.price||0, 'required')}</div>
      <div class="f"><label>Đơn vị tính</label><input name="donVi" value="${h(s.donVi||'')}" list="dvList" placeholder="răng, hàm, ca...">
        <datalist id="dvList">${['răng','2 hàm','hàm','cái','ca','lần','phim','lọ','màng','ống','bộ','chốt','thanh','xoang','gói'].map(x=>`<option value="${x}">`).join('')}</datalist></div>
      <div class="f"><label>Xuất xứ</label><input name="xuatXu" value="${h(s.xuatXu||'')}" placeholder="Hàn Quốc, Đức..."></div>
      <div class="f"><label>Bảo hành</label><input name="baoHanh" value="${h(s.baoHanh||'')}" placeholder="10 năm"></div>
      <div class="f full"><label>Ghi chú</label><input name="note" value="${h(s.note||'')}" placeholder="Vd: 30 – 45 triệu tùy ca"></div>
      <div class="f full"><div class="check-row"><label><input type="checkbox" name="mienPhi"${s.mienPhi?' checked':''}>
        Dịch vụ miễn phí (giá 0 là cố ý, không phải quên điền)</label></div></div>
      <div class="form-actions full">
        ${id?`<button type="button" class="btn danger" onclick="Svc.del('${id}')">Xóa</button><span class="spacer"></span>`:''}
        <button type="button" class="btn" onclick="Svc.bang()">Quay lại</button><button class="btn primary">Lưu</button></div>
    </form>`);
  },
  save(ev, id){
    ev.preventDefault();
    const d = Object.fromEntries(new FormData(ev.target).entries());
    d.name = (d.name||'').trim(); d.price = num(d.price);
    ['donVi','xuatXu','baoHanh','note'].forEach(k => d[k] = (d[k]||'').trim());
    d.mienPhi = !!ev.target.querySelector('[name="mienPhi"]:checked');
    if (!d.name) { App.toast('Chưa nhập tên dịch vụ'); return; }
    const trung = db.services.find(x => x.id !== id && Combo.norm(x.name) === Combo.norm(d.name));
    if (trung) { App.toast('Đã có dịch vụ tên này trong nhóm ' + trung.group); return; }
    let vua = id;
    if (id) Object.assign(db.services.find(x=>x.id===id), d);
    else { vua = uid(); db.services.push(Object.assign({id:vua}, d)); }
    save(); App.render(); this.bang();
    /* Sản phẩm bán lẻ: nói luôn đã nối được với kho hay chưa */
    const ban = Inv.dvBanLe().some(x => x.id === vua), hang = ban && Inv.dvCuaHangBan()[vua];
    App.toast('Đã lưu dịch vụ ✓' + (hang ? ' Đang nối với kho: ' + hang.name : ban ? ' Kho chưa có món này, nhập kho đúng tên là tự nối' : ''));
    this.toiDong(vua);
  },
  /* Lưu xong thì bang() dựng lại cả bảng nên khung trôi về đầu danh sách — đang sửa
     dịch vụ thứ 90 mà mỗi lần lưu lại phải cuộn tìm lại từ đầu. Đưa về đúng dòng vừa
     sửa và nháy sáng một cái cho dễ nhận ra.
     Không thấy dòng là chuyện bình thường: đổi tên xong thì nó có thể không còn khớp
     ô tìm đang lọc nữa — im lặng bỏ qua, đã có thông báo "Đã lưu" rồi. */
  toiDong(id){
    if (!id) return;
    setTimeout(() => {
      const tr = document.getElementById('svcRow-' + id);
      if (!tr) return;
      App.cuonToi(tr, 'center');
      tr.classList.add('vua-chon');
    }, 40);
  },
  /* ---------- Dọn dịch vụ trùng ----------
     Khóa "lỏng": bỏ dấu, bỏ mọi dấu câu và khoảng trắng. Nhờ vậy "Trám răng cửa —
     tiêu chuẩn" và "Tram rang cua - tieu chuan" gom về một nhóm. */
  khoaLong(x){ return Combo.norm(String(x||'')).replace(/[^a-z0-9]/g, ''); },
  nhomTrung(){
    const m = new Map();
    (db.services||[]).forEach(x => {
      const k = this.khoaLong(x.name); if (!k) return;
      (m.get(k) || m.set(k, []).get(k)).push(x);
    });
    return [...m.values()].filter(g => g.length > 1);
  },
  demDung(id){ return db.treatments.filter(t => t.serviceId === id).length; },

  donTrung(){
    if (!Perm.can('caidat')) { App.toast('Chỉ quản lý mới dọn được bảng giá'); return; }
    const nhom = this.nhomTrung();
    /* Bỏ qua những bản nằm trong nhóm trùng — phần dọn trùng đã lo rồi, đếm nữa là
       cùng một dòng bị kể hai lần, nhìn ra số to hơn thực tế. */
    const trongNhom = new Set(nhom.flat().map(x => x.id));
    const thua = db.services.filter(x => !trongNhom.has(x.id) && !x.price && !x.mienPhi && !this.demDung(x.id));
    if (!nhom.length && !thua.length) {
      App.modal('Dọn trùng lặp', `<div class="note-block">Bảng giá sạch — không có dịch vụ nào trùng tên,
        cũng không có món nào vừa chưa đặt giá vừa chưa dùng lần nào.</div>
        <div class="form-actions"><button class="btn" onclick="Svc.bang()">Quay lại</button></div>`);
      return;
    }
    const bang = nhom.map((g, i) => {
      /* Bản giữ lại: ưu tiên món có giá, rồi món đã dùng nhiều nhất */
      const sx = g.slice().sort((a,b) => (b.price?1:0)-(a.price?1:0) || this.demDung(b.id)-this.demDung(a.id));
      return `<div class="rx mb"><div class="rx-head"><b>Nhóm ${i+1}</b>
        <span class="sub-line">${g.length} bản trùng nhau</span></div>
        <div class="card-b">${sx.map((x, j) => `<label class="don-dong">
          <input type="radio" name="giu${i}" value="${x.id}"${j===0?' checked':''}>
          <span><b>${h(x.name)}</b>
            <span class="sub-line">${h(x.group||'')} · ${x.price?money(x.price):(x.mienPhi?'miễn phí':'chưa đặt giá')}
              · đã dùng ${this.demDung(x.id)} lần</span></span>
          ${j===0?'<span class="pill ok">giữ</span>':'<span class="pill danger">xóa</span>'}</label>`).join('')}</div></div>`;
    }).join('');
    App.modal('Dọn trùng lặp trong bảng giá', `
      <div class="note-block mb">Tìm thấy <b>${nhom.length} nhóm trùng tên</b>
        (tổng ${nhom.reduce((s,g)=>s+g.length,0)} dòng, sẽ còn ${nhom.length} dòng)${
        thua.length?` và <b>${thua.length} dịch vụ</b> vừa chưa đặt giá vừa chưa dùng lần nào`:''}.</div>
      <div class="note-block mb">Xóa dịch vụ <b>không ảnh hưởng hồ sơ điều trị đã lập</b> —
        hạng mục cũ giữ nguyên tên và giá lúc chốt.</div>
      <form onsubmit="Svc.donChay(event)">
        ${nhom.length ? `<b style="font-size:13.5px">Chọn bản giữ lại trong mỗi nhóm</b>${bang}` : ''}
        ${thua.length ? `<div class="rx mb"><div class="rx-head"><b>Chưa đặt giá &amp; chưa dùng lần nào</b></div>
          <div class="card-b"><div class="check-row"><label><input type="checkbox" name="xoaThua" checked>
            Xóa luôn ${thua.length} dịch vụ này</label></div>
            <div class="sub-line" style="margin-top:6px">${thua.slice(0,20).map(x=>h(x.name)).join(' · ')}${thua.length>20?' …':''}</div>
          </div></div>` : ''}
        <div class="form-actions">
          <button type="button" class="btn" onclick="Svc.bang()">Hủy</button>
          <span class="spacer"></span>
          <button class="btn primary">Dọn ngay</button></div>
      </form>`);
  },
  donChay(ev){
    ev.preventDefault();
    const f = ev.target;
    const nhom = this.nhomTrung();
    const xoa = new Set();
    nhom.forEach((g, i) => {
      const giuId = (f.querySelector(`[name="giu${i}"]:checked`) || {}).value || g[0].id;
      const giu = g.find(x => x.id === giuId) || g[0];
      g.forEach(x => {
        if (x.id === giu.id) return;
        /* Bản giữ lại mà thiếu giá thì lấy giá của bản sắp xóa cho khỏi mất */
        if (!giu.price && x.price) giu.price = x.price;
        ['donVi','xuatXu','baoHanh','note'].forEach(k => { if (!giu[k] && x[k]) giu[k] = x[k]; });
        /* Hạng mục đang trỏ vào bản bị xóa thì chuyển sang bản giữ lại */
        db.treatments.forEach(t => { if (t.serviceId === x.id) t.serviceId = giu.id; });
        xoa.add(x.id);
      });
    });
    let nThua = 0;
    if (f.querySelector('[name="xoaThua"]:checked')) {
      const trongNhom = new Set(nhom.flat().map(x => x.id));
      db.services.forEach(x => {
        if (!xoa.has(x.id) && !trongNhom.has(x.id) && !x.price && !x.mienPhi && !this.demDung(x.id)) { xoa.add(x.id); nThua++; }
      });
    }
    const truoc = db.services.length;
    db.services = db.services.filter(x => !xoa.has(x.id));
    save(); App.render(); this.bang();
    App.toast('Đã dọn ' + (truoc - db.services.length) + ' dòng — còn ' + db.services.length + ' dịch vụ');
  },

  /* Nạp toàn bộ bảng giá chính thức của phòng khám (từ hai file PDF).
     Không đụng tới hồ sơ điều trị: hạng mục đã lập giữ nguyên tên và giá lúc chốt. */
  /* ---------- Quản lý nhóm dịch vụ ----------
     Đổi tên nhóm phải sửa luôn mọi chỗ đang trỏ tới tên cũ: dịch vụ, hạng mục điều
     trị, phiếu thu và phần gắn nhóm của kỹ thuật tính hoa hồng. Chỉ đổi mỗi danh
     sách thì những thứ kia trỏ vào một cái tên không còn tồn tại. */
  nhomBang(){
    if (!Perm.can('caidat')) { App.toast('Chỉ quản lý mới sửa được nhóm dịch vụ'); return; }
    const ds = NHOM_DV;
    const dem = g => (db.services || []).filter(s => s.group === g).length;
    const rows = ds.map((g, i) => `<tr>
      <td class="num">${i + 1}</td>
      <td><b>${h(g)}</b></td>
      <td class="r num">${dem(g)}</td>
      <td>${(() => {
        const q = QT.ds().find(x => (x.nhom||[]).includes(g));
        const n = q ? (q.buoc||[]).filter(b => !b.cu).length : 0;
        if (q && q.khongChia) return `<span class="pill mutedp">không chia hoa hồng</span>
          <br><button class="btn small" onclick="QT.bangNhom('${h(g).replace(/'/g,"\\'")}')">Sửa</button>`;
        return `${n ? `<b>${n} công đoạn</b> · tổng tỷ trọng ${QT.tongPct(q)}%`
                    : '<span class="pill warn">chưa có công đoạn</span>'}
          <br><button class="btn small ${n?'':'primary'}" onclick="QT.bangNhom('${h(g).replace(/'/g,"\\'")}')">
            ${n ? 'Sửa công đoạn & hoa hồng' : 'Đặt công đoạn & hoa hồng'}</button>`;
      })()}</td>
      <td style="white-space:nowrap">
        <button class="btn small" ${i === 0 ? 'disabled' : ''} onclick="Svc.nhomDoiCho(${i},-1)">↑</button>
        <button class="btn small" ${i === ds.length - 1 ? 'disabled' : ''} onclick="Svc.nhomDoiCho(${i},1)">↓</button>
        <button class="btn small" onclick="Svc.nhomSua(${i})">Đổi tên</button>
        <button class="btn small danger" onclick="Svc.nhomXoa(${i})">Xóa</button></td></tr>`).join('');
    App.modal('Nhóm dịch vụ', `
      <div class="note-block mb">Đây là nhóm dùng để <b>xếp bảng giá</b>, <b>gắn kỹ thuật tính hoa hồng</b>
        và <b>lọc báo cáo</b>. Thứ tự trong bảng này cũng là thứ tự hiện ngoài bảng giá.</div>
      <div class="tbl-wrap"><table style="min-width:620px">
        <thead><tr><th>#</th><th>Tên nhóm</th><th class="r">Số dịch vụ</th><th>Công đoạn &amp; hoa hồng</th><th></th></tr></thead>
        <tbody>${rows}</tbody></table></div>
      <div class="form-actions" style="margin-top:12px">
        <button class="btn primary" onclick="Svc.nhomThem()">${IC.plus} Thêm nhóm</button>
        <button class="btn" onclick="Svc.nhomDatLai()">Nạp lại bảng mặc định</button>
        <span class="spacer"></span>
        <button class="btn" onclick="Svc.bang()">Xong</button></div>`);
  },
  nhomGhi(ds){ db.nhomDV = ds.slice(); save(); this.nhomBang(); },
  nhomDoiCho(i, huong){
    const ds = NHOM_DV.slice(), j = i + huong;
    if (j < 0 || j >= ds.length) return;
    const t = ds[i]; ds[i] = ds[j]; ds[j] = t;
    this.nhomGhi(ds);
  },
  nhomThem(){
    const ten = (prompt('Tên nhóm mới:') || '').trim();
    if (!ten) return;
    const ds = NHOM_DV.slice();
    if (ds.some(x => Combo.norm(x) === Combo.norm(ten))) { App.toast('Đã có nhóm tên này'); return; }
    ds.push(ten);
    this.nhomGhi(ds);
    App.toast('Đã thêm nhóm "' + ten + '" ✓');
  },
  nhomSua(i){
    const ds = NHOM_DV.slice(), cu = ds[i];
    const ten = (prompt('Đổi tên nhóm "' + cu + '" thành:', cu) || '').trim();
    if (!ten || ten === cu) return;
    if (ds.some((x, k) => k !== i && Combo.norm(x) === Combo.norm(ten))) { App.toast('Đã có nhóm tên này'); return; }
    const n = this.doiTenNhom(cu, ten);
    ds[i] = ten;
    this.nhomGhi(ds);
    App.toast('Đã đổi tên ✓' + (n ? ' — cập nhật ' + n + ' chỗ đang dùng tên cũ' : ''));
  },
  /* Đổi tên ở mọi nơi đang trỏ tới nhóm cũ */
  doiTenNhom(cu, moi){
    let n = 0;
    (db.services || []).forEach(x => { if (x.group === cu) { x.group = moi; x._up = Date.now(); n++; } });
    (db.treatments || []).forEach(x => { if (x.group === cu) { x.group = moi; x._up = Date.now(); n++; } });
    (db.receipts || []).forEach(x => { if (x.group === cu) { x.group = moi; x._up = Date.now(); n++; } });
    (db.quyTrinh || []).forEach(q => {
      const i = (q.nhom || []).indexOf(cu);
      if (i >= 0) { q.nhom[i] = moi; q._up = Date.now(); n++; }
    });
    return n;
  },
  nhomXoa(i){
    const ds = NHOM_DV.slice(), g = ds[i];
    const dung = (db.services || []).filter(s => s.group === g);
    if (dung.length) {
      const con = ds.filter((x, k) => k !== i);
      const sang = (prompt(dung.length + ' dịch vụ đang thuộc nhóm "' + g + '".\n'
        + 'Gõ tên nhóm muốn chuyển chúng sang:\n\n' + con.join(' · '), con[0] || '') || '').trim();
      if (!sang) return;
      const dich = con.find(x => Combo.norm(x) === Combo.norm(sang));
      if (!dich) { App.toast('Không có nhóm tên "' + sang + '"'); return; }
      this.doiTenNhom(g, dich);
      App.toast('Đã chuyển ' + dung.length + ' dịch vụ sang "' + dich + '"');
    } else if (!confirm('Xóa nhóm "' + g + '"?')) return;
    /* Gỡ nhóm khỏi các kỹ thuật tính hoa hồng, không thì chúng trỏ vào tên đã mất */
    (db.quyTrinh || []).forEach(q => {
      if ((q.nhom || []).includes(g)) { q.nhom = q.nhom.filter(x => x !== g); q._up = Date.now(); }
    });
    this.nhomGhi(ds.filter((x, k) => k !== i));
  },
  nhomDatLai(){
    if (!confirm('Nạp lại ' + NHOM_DV_MAC_DINH.length + ' nhóm mặc định?\n\n'
      + 'Nhóm tự thêm sẽ biến khỏi danh sách; dịch vụ thuộc nhóm đó vẫn còn nhưng '
      + 'nằm ở mục "(chưa xếp nhóm)" cuối bảng giá.')) return;
    this.nhomGhi(NHOM_DV_MAC_DINH);
    App.toast('Đã nạp lại bảng mặc định ✓');
  },

  napBangGia(){
    if (!Perm.can('caidat')) { App.toast('Chỉ quản lý mới nạp được bảng giá'); return; }
    if (typeof BANG_GIA === 'undefined') { App.toast('Chưa nạp được dữ liệu bảng giá'); return; }
    const co = new Map(db.services.map(x => [Combo.norm(x.name||''), x]));
    const them = BANG_GIA.filter(x => !co.has(Combo.norm(x.n))).length;
    const doiGia = BANG_GIA.filter(x => { const c = co.get(Combo.norm(x.n)); return c && c.price !== x.p; }).length;
    const thua = db.services.filter(x => !BANG_GIA.some(y => Combo.norm(y.n) === Combo.norm(x.name||''))).length;
    App.modal('Nạp bảng giá phòng khám', `
      <div class="note-block mb">Bảng giá chính thức có <b>${BANG_GIA.length} dịch vụ</b>.
        So với danh sách hiện tại: thêm mới <b>${them}</b>, cập nhật giá <b>${doiGia}</b>,
        và có <b>${thua}</b> dịch vụ đang có mà không nằm trong bảng giá.</div>
      <div class="note-block mb">Hạng mục điều trị đã lập <b>giữ nguyên tên và giá lúc chốt</b> —
        việc này chỉ thay danh mục để chọn từ nay về sau.</div>
      <div class="form-actions" style="justify-content:flex-start;flex-wrap:wrap">
        <button class="btn primary" onclick="Svc.napChay(0)">Bổ sung & cập nhật giá</button>
        <button class="btn danger" onclick="Svc.napChay(1)">Thay hẳn — xóa ${thua} dịch vụ ngoài bảng</button>
        <button class="btn" onclick="Svc.bang()">Hủy</button></div>`);
  },
  napChay(thayHan){
    const co = new Map(db.services.map(x => [Combo.norm(x.name||''), x]));
    let them = 0, doi = 0;
    BANG_GIA.forEach(x => {
      const cu = co.get(Combo.norm(x.n));
      const o = {group:x.g, name:x.n, price:x.p, donVi:x.d||'', xuatXu:x.x||'', baoHanh:x.bh||'', note:x.c||'', mienPhi:!!x.mp};
      if (cu) { if (cu.price !== x.p) doi++; Object.assign(cu, o); }
      else { db.services.push(Object.assign({id:uid()}, o)); them++; }
    });
    let xoa = 0;
    if (thayHan) {
      const giu = new Set(BANG_GIA.map(x => Combo.norm(x.n)));
      const truoc = db.services.length;
      db.services = db.services.filter(x => giu.has(Combo.norm(x.name||'')));
      xoa = truoc - db.services.length;
    }
    save(); App.render(); this.bang();
    App.toast('Đã nạp bảng giá ✓ thêm ' + them + ', cập nhật ' + doi + (xoa ? ', xóa ' + xoa : ''));
  },

  del(id){
    const s = db.services.find(x=>x.id===id); if (!s) return;
    const dung = db.treatments.filter(t => t.serviceId === id).length;
    if (!confirm('Xóa "' + s.name + '" khỏi bảng giá?' +
      (dung ? '\n\n' + dung + ' hạng mục điều trị đã dùng dịch vụ này. Hồ sơ cũ vẫn giữ nguyên tên và giá, chỉ mất gợi ý khi lập hạng mục mới.' : ''))) return;
    db.services = db.services.filter(x=>x.id!==id);
    save(); App.render(); this.bang(); App.toast('Đã xóa');
  },
};

/* ---------- Kho ---------- */
/* Mỗi dòng trong db.inventory là MỘT LÔ. Cùng tên nhưng khác hạn sử dụng thì nằm
   riêng từng lô, để xuất được đúng lô sắp hết hạn trước (FEFO). */
const LY_DO_XUAT = ['Sử dụng hàng ngày', 'Phòng nha Hoàng Bách Thời Đại'];
/* HÀNG BÁN (nước súc miệng, bàn chải, máy tăm nước…) ra khỏi kho theo bốn đường khác
   hẳn vật tư tiêu hao — đúng bốn cột trong sổ "Kiểm kê hàng hóa bán ra" của phòng khám.
   Tên chi nhánh kia lấy từ cấu hình chứ không viết cứng, vì cùng một mã nguồn chạy cho
   cả hai nơi: ở Thời Đại là "chuyển sang Gò Quao", ở Gò Quao thì ngược lại. */
const BAN_CHO_KHACH = 'Bán cho khách';
const chiNhanhKia = () => ((db.clinic || {}).maKH === 'GQ' ? 'Thời Đại' : 'Gò Quao');
const lyDoBan = () => [BAN_CHO_KHACH, 'Dùng trong phòng khám', 'Tặng khách',
                       'Chuyển sang ' + chiNhanhKia()];

const Inv = {
  /* Sắp lô: hạn gần nhất lên trước, lô không ghi hạn xuống cuối cùng */
  hanCmp(a, b){
    const ea = a.expiry || '', eb = b.expiry || '';
    if (ea && eb) return ea < eb ? -1 : ea > eb ? 1 : 0;
    if (ea) return -1;
    if (eb) return 1;
    return 0;
  },
  /* Gom các lô cùng tên thành một mặt hàng */
  nhom(){
    const m = new Map();
    (db.inventory || []).forEach(it => {
      const k = Combo.norm(it.name || '').trim();
      if (!k) return;
      if (!m.has(k)) m.set(k, {key:k, name:it.name, unit:it.unit || '', min:0, los:[], tong:0, hangBan:false, sell:0, dvGoc:''});
      const g = m.get(k);
      g.los.push(it);
      g.tong += (+it.stock || 0);
      g.min = Math.max(g.min, +it.min || 0);
      if (!g.unit && it.unit) g.unit = it.unit;
      /* Một mặt hàng có nhiều lô; chỉ cần một lô đánh dấu hàng bán là cả mặt hàng
         tính là hàng bán. Giá bán lấy lô mới nhất có ghi giá. */
      if (it.hangBan) g.hangBan = true;
      if (+it.sell) g.sell = +it.sell;
      if (it.dvId) g.dvGoc = it.dvId;
      g.tenKhac = this.tachTen([g.tenKhac, it.tenKhac].filter(Boolean).join(',')).join(', ');
    });
    /* Định mức quản lý đặt trong Cài đặt đè lên số cũ còn ghi ở từng lô */
    const dm = (db.clinic || {}).dinhMuc || {};
    const arr = [...m.values()];
    arr.forEach(g => { g.tong = Math.round(g.tong * 1000) / 1000; if (dm[g.key] != null) g.min = +dm[g.key] || 0; });
    arr.forEach(g => g.los.sort(this.hanCmp));
    arr.sort((a,b) => a.name.localeCompare(b.name, 'vi'));
    this.noiDichVu(arr);
    return arr;
  },
  /* ---------- Nối hàng bán với dịch vụ ----------
     Mặc định máy TỰ nối theo tên, tính lại mỗi lần đọc chứ không ghi vào dữ liệu: thêm
     dịch vụ mới hay đổi tên dịch vụ là ăn ngay. Trên lô, dvId là lựa chọn của người dùng:
       ''  = để máy tự nối      '-' = cố ý không nối      mã dịch vụ = nối đúng món đó.
     g.dvGoc giữ lựa chọn ấy; g.dvId là dịch vụ thật sự đang nối (rỗng nếu không có). */
  dvBanLe(){ return (db.services || []).filter(x => /^san pham/.test(Combo.norm(x.group || '').trim())); },
  /* Khoá lỏng: bỏ chữ chung chung để "Vide" khớp "Nước súc miệng VIDE" */
  khoaNoi(s){ return Combo.norm(s || '').replace(/[^a-z0-9]+/g, ' ')
    .replace(/\b(nuoc suc mieng|nha khoa)\b/g, ' ').replace(/ /g, ''); },
  noiDichVu(arr){
    const dv = new Map((db.services || []).map(x => [x.id, x]));
    const daNoi = new Set();
    arr.forEach(g => {
      g.dvId = dv.has(g.dvGoc) ? g.dvGoc : '';
      if (g.dvId && g.hangBan) daNoi.add(g.dvId);
    });
    /* Hai vòng: đúng y tên trước, tên lỏng sau. Chỉ nối khi khớp một–một; hai món cùng
       giống một dịch vụ thì bỏ qua — đoán sai là trừ nhầm kho. */
    const banLe = this.dvBanLe();
    [x => Combo.norm(x || '').trim(), x => this.khoaNoi(x)].forEach(khoa => {
      const cho = arr.filter(g => g.hangBan && !g.dvId && g.dvGoc !== '-');
      const con = banLe.filter(x => !daNoi.has(x.id));
      if (!cho.length || !con.length) return;
      const dem = {}, cap = [];
      cho.forEach(g => {
        const ten = new Set([g.name, ...this.tachTen(g.tenKhac)].map(khoa).filter(Boolean));
        const kh = con.filter(x => ten.has(khoa(x.name)));
        kh.forEach(x => { dem[x.id] = (dem[x.id] || 0) + 1; });
        if (kh.length === 1) cap.push([g, kh[0]]);
      });
      cap.forEach(([g, x]) => { if (dem[x.id] === 1) { g.dvId = x.id; daNoi.add(x.id); } });
    });
    /* Kho chưa ghi giá bán thì lấy giá trong bảng giá dịch vụ */
    arr.forEach(g => { if (g.hangBan && !g.sell && g.dvId) { g.sell = +dv.get(g.dvId).price || 0; g.giaTuDv = true; } });
  },
  /* Dịch vụ bán lẻ chưa có mặt hàng nào trong kho nối tới */
  dvChuaCoHang(){
    const m = this.dvCuaHangBan();
    return this.dvBanLe().filter(x => !m[x.id]);
  },
  /* Tên sắp nhập vào kho ứng với dịch vụ bán lẻ nào (chưa có hàng) */
  dvChoTen(name){
    const ds = this.dvChuaCoHang();
    for (const khoa of [x => Combo.norm(x || '').trim(), x => this.khoaNoi(x)]) {
      const k = khoa(name), kh = k ? ds.filter(x => khoa(x.name) === k) : [];
      if (kh.length) return kh.length === 1 ? kh[0] : null;
    }
    return null;
  },
  /* "a, b; A" → ['a','b'] : tách ở dấu phẩy/chấm phẩy, bỏ tên trùng */
  tachTen(s){
    const co = new Set();
    return String(s || '').split(/[,;\n]/).map(x => x.trim()).filter(x => {
      const k = Combo.norm(x); return k && !co.has(k) && co.add(k); });
  },
  nhomCua(name){ const k = Combo.norm(name||'').trim(); return this.nhom().find(g => g.key === k); },

  /* Gợi ý tên: danh mục lấy từ sổ cũ + những tên đã có sẵn trong kho */
  goiYTen(){
    const co = new Map();
    (typeof VAT_LIEU !== 'undefined' ? VAT_LIEU : []).forEach(v => co.set(Combo.norm(v.n), {t:v.n, s:v.d || ''}));
    (db.inventory || []).forEach(it => { const k = Combo.norm(it.name||''); if (k && !co.has(k)) co.set(k, {t:it.name, s:it.unit || ''}); });
    /* Sản phẩm có trong bảng giá mà kho chưa có: gợi ý luôn để nhập đúng tên, máy tự nối */
    this.dvChuaCoHang().forEach(x => { const k = Combo.norm(x.name || ''); if (k && !co.has(k)) co.set(k, {t:x.name, s:[x.donVi, 'hàng bán trong bảng giá'].filter(Boolean).join(' · ')}); });
    /* Ghi tên gọi khác vào phần chú thích — ô gợi ý tìm cả trong chú thích */
    this.nhom().forEach(g => { const o = co.get(g.key) || co.get(Combo.norm(g.name)); if (o && g.tenKhac) o.s = [o.s, g.tenKhac].filter(Boolean).join(' · '); });
    return [...co.values()];
  },
  /* Chọn tên trong gợi ý → tự điền đơn vị tính cho khỏi gõ lại */
  chonTen(val){
    const k = Combo.norm(val);
    const v = (typeof VAT_LIEU !== 'undefined' ? VAT_LIEU : []).find(x => Combo.norm(x.n) === k)
           || (db.inventory || []).find(x => Combo.norm(x.name||'') === k);
    const g = this.nhomCua(val), dvu = g ? null : this.dvChoTen(val);
    const dv = v ? (v.d || v.unit || '') : ((dvu || {}).donVi || '');
    const o = document.querySelector('#modalBody [name="unit"]');
    if (o && dv && !o.value.trim()) o.value = dv;
    const tk = document.querySelector('#modalBody [name="tenKhac"]');
    /* Chọn lại mặt hàng khác thì thay tên gọi khác máy đã điền; chữ người dùng tự gõ thì giữ */
    if (tk && (!tk.value.trim() || tk.value === tk.dataset.tu)) tk.value = tk.dataset.tu = g ? g.tenKhac : '';
    /* Hàng bán thì tick sẵn và chọn sẵn cách nối của mặt hàng đó */
    const hb = document.querySelector('#modalBody [name="hangBan"]'), sl = document.querySelector('#modalBody [name="dvId"]');
    if (hb && (hb.dataset.tu || !hb.checked)) { hb.checked = !!(g ? g.hangBan : dvu); hb.dataset.tu = hb.checked ? '1' : ''; }
    if (sl && (g || sl.dataset.tu)) { sl.value = g ? (g.dvGoc === '-' ? '-' : g.dvId === g.dvGoc ? g.dvId : '') : ''; sl.dataset.tu = g ? '1' : ''; }
  },

  /* Sửa và xoá lô chỉnh thẳng được số tồn, nên tính như xuất kho */
  chanNhap(){ return Perm.chan('khonhap', 'nhập kho'); },
  chanXuat(viec){ return Perm.chan('khoxuat', viec || 'xuất kho'); },
  form(id){
    if (id ? this.chanXuat('sửa lô hàng') : this.chanNhap()) return;
    const it = id ? db.inventory.find(x=>x.id===id) : {};
    const gn = id ? this.nhomCua(it.name) || {} : {};
    const tuNoi = gn.dvId && gn.dvId !== gn.dvGoc ? (db.services || []).find(x => x.id === gn.dvId) : null;
    App.modal(id?'Sửa lô vật tư':'Nhập vật tư vào kho', `
    <form class="form-grid" onsubmit="Inv.save(event,'${id||''}')">
      <div class="f full"><label>Tên vật tư / hàng hóa</label>
        ${Combo.html('cbVL','name', it.name||'', this.goiYTen(), 'Gõ tên vật tư…', v => Inv.chonTen(v),
          'Gõ vài chữ là ra gợi ý từ danh mục phòng khám, chọn xong tự điền đơn vị tính. Không có trong danh mục thì cứ gõ tự do.')}</div>
      <div class="f full"><label>Tên gọi khác</label>
        <input name="tenKhac" value="${h(id ? (this.nhomCua(it.name) || {}).tenKhac || '' : '')}" placeholder="Tên hay gọi, tên trên hoá đơn… nhiều tên thì cách nhau dấu phẩy" autocomplete="off"></div>
      <div class="f"><label>Đơn vị</label><input name="unit" value="${h(it.unit||'')}" placeholder="hộp, tuýp, cái..."></div>
      <div class="f"><label>Số lượng</label><input type="number" step="any" name="stock" value="${it.stock??''}" required></div>
      <div class="f"><label>Hạn sử dụng</label><input type="date" name="expiry" value="${h(it.expiry||'')}"></div>
      <div class="f full"><label>Nơi bán (nhà cung cấp)</label>
        ${Combo.html('cbSupplier','supplier', it.supplier||'', [...new Set(db.inventory.map(x=>x.supplier).filter(Boolean))],
          'Gõ tên nhà cung cấp', null, 'Nhà cung cấp mới thì cứ gõ tự do.')}</div>
      <div class="f"><label>Giá nhập (₫)</label>${Tien.o('buy', it.buy)}</div>
      <div class="f"><label>Giá bán cho khách (₫)</label>${Tien.o('sell', it.sell)}</div>
      <div class="check-row full"><label><input type="checkbox" name="hangBan"${it.hangBan?' checked':''}>
        Hàng bán lẻ cho khách (nước súc miệng, bàn chải, máy tăm nước…)</label></div>
      <div class="f full"><label>Bán qua dịch vụ nào</label>
        <select name="dvId">
          <option value="">Tự nối theo tên${tuNoi ? ' (đang nối: ' + h(tuNoi.name) + ')' : ''}</option>
          <option value="-"${gn.dvGoc==='-'?' selected':''}>Không nối, bán thẳng tên mặt hàng</option>
          ${(db.services||[]).slice().sort((a,b)=>String(a.name).localeCompare(String(b.name),'vi'))
            .map(x => `<option value="${h(x.id)}"${gn.dvGoc===x.id?' selected':''}>${h(x.name)}${
              x.group?' · '+h(x.group):''}${x.price?' · '+money(x.price):''}</option>`).join('')}
        </select></div>
      <div class="note-block full">Hàng bán <b>tự nối</b> với dịch vụ cùng tên trong nhóm Sản phẩm chăm sóc răng miệng.
        Tên khác hẳn nhau thì chọn tay ở ô trên, chọn một lần là đủ.<br>
        Nối với dịch vụ thì lễ tân vẫn bán bằng cái tên quen trong bảng giá,
        mà kho vẫn tự trừ — và ô Dịch vụ chỉ hiện <b>một dòng</b> thay vì hai dòng cho cùng một món.<br>
        Đánh dấu ô này thì mặt hàng vào sổ <b>Kiểm kê hàng bán</b>, và lúc xuất kho
        có thêm lý do <b>Bán cho khách · Tặng khách · Chuyển sang ${h(chiNhanhKia())}</b>.
        Bán cho khách thì phần mềm lập phiếu thu luôn, khỏi ghi tay hai nơi.</div>
      <div class="form-actions full">
        ${id?`<button type="button" class="btn danger" onclick="Inv.del('${id}')">Xóa</button><span class="spacer"></span>`:''}
        <button type="button" class="btn" onclick="App.closeModal()">Hủy</button><button class="btn primary">Lưu</button></div>
    </form>`);
  },
  save(ev, id){
    ev.preventDefault();
    if (id ? this.chanXuat('sửa lô hàng') : this.chanNhap()) return;
    const d = Object.fromEntries(new FormData(ev.target).entries());
    ['stock','buy','sell'].forEach(k=>d[k]=num(d[k]));
    delete d.min;   /* định mức chỉ quản lý đặt, trong Cài đặt */
    if (!id && d.stock < 0) return App.toast('Số lượng nhập không được âm');
    /* Ô tick không gửi gì khi bỏ tick, nên phải đặt rõ false — thiếu dòng này thì bỏ
       tick xong lưu lại vẫn còn là hàng bán. */
    d.hangBan = !!d.hangBan;
    const g = this.nhomCua(d.name);
    if (id) {
      const lo = db.inventory.find(x=>x.id===id), cu = this.nhomCua(lo.name);
      /* Đổi sang tên một mặt hàng khác đã có thì gộp, không ghi đè tên gọi khác của nó */
      d.tenKhac = this.tachTen([g && g !== cu && (!cu || g.key !== cu.key) && g.tenKhac, d.tenKhac].filter(Boolean).join(',')).join(', ');
      /* Nhập vào tên một mặt hàng khác đã có thì theo cách nối của mặt hàng đó */
      if (g && (!cu || g.key !== cu.key)) d.dvId = g.dvGoc;
      Object.assign(lo, d);
      /* Đổi tên mặt hàng thì định mức đã đặt đi theo tên mới */
      const dm = (db.clinic || {}).dinhMuc, moi = Combo.norm(d.name || '').trim();
      if (dm && cu && moi && moi !== cu.key && dm[cu.key] != null && dm[moi] == null) dm[moi] = dm[cu.key];
    } else {
      /* Thêm lô: gộp với tên gọi khác đã có, để trống không làm mất tên cũ */
      d.tenKhac = this.tachTen([g && g.tenKhac, d.tenKhac].filter(Boolean).join(',')).join(', ');
      /* Món mới trùng tên một sản phẩm trong bảng giá thì chính là hàng bán */
      if (!g && d.dvId !== '-' && (d.dvId || this.dvChoTen(d.name))) d.hangBan = true;
      if (g && !d.dvId) d.dvId = g.dvGoc;
      const lo = this.loDeNhap(g, d);
      if (lo) {
        lo.stock = Math.round((num(lo.stock) + d.stock) * 1000) / 1000;
        /* Ô để trống thì giữ số cũ của lô, không xoá mất giá hay nơi bán */
        ['unit','expiry','supplier','buy','sell','dvId'].forEach(k => { if (d[k]) lo[k] = d[k]; });
        if (d.hangBan) lo.hangBan = true;
        d.name = lo.name;
      } else {
        /* Lô thêm của hàng bán thì vẫn là hàng bán, khỏi phải nhớ tick lại */
        if (g) { d.name = g.name; d.hangBan = d.hangBan || !!g.hangBan; d.sell = d.sell || (g.giaTuDv ? 0 : num(g.sell)); }
        db.inventory.push(Object.assign({id:uid(), min:g ? g.min : 0}, d));
      }
      if (d.stock > 0) this.ghiNhatKy({name:d.name, unit:d.unit || (lo || {}).unit || '', qty:d.stock, sign:1, reason:'Nhập kho',
        ncc:d.supplier || '', gia:d.buy, lots:[{expiry:d.expiry || '', qty:d.stock}]});
    }
    /* Tên gọi khác và cách nối dịch vụ là của cả mặt hàng nên mọi lô cùng tên ghi giống nhau */
    const k = Combo.norm(d.name || '').trim();
    db.inventory.forEach(l => { if (Combo.norm(l.name || '').trim() === k && (l.tenKhac || '') !== d.tenKhac) l.tenKhac = d.tenKhac; });
    if (d.dvId != null) db.inventory.forEach(l => { if (Combo.norm(l.name || '').trim() === k && (l.dvId || '') !== d.dvId) l.dvId = d.dvId; });
    save(); App.closeModal(); App.render(); App.toast('Đã lưu vật tư ✓');
  },
  del(id){
    if (this.chanXuat('xoá lô hàng')) return;
    const l = db.inventory.find(x => x.id === id);
    if (!l) return;
    const ton = +l.stock || 0;
    const mo = (ton + ' ' + (l.unit || '')).trim() + ', ' + (l.expiry ? 'HSD ' + fmtD(l.expiry) : 'không ghi hạn');
    if (!confirm('XOÁ HẲN lô này khỏi kho?\n\n' + l.name + '\nTồn: ' + mo
      + '\n\nXoá rồi không lấy lại được. Quản lý sẽ được báo, và việc xoá được ghi vào Nhật ký nhập xuất.'
      + '\n\nLấy hàng ra dùng thì bấm Hủy rồi dùng nút −Xuất.')) return;
    this.ghiNhatKy({name: l.name, unit: l.unit || '', qty: Math.abs(ton), sign: ton < 0 ? 1 : -1,
      reason: 'Xoá lô', ncc: l.supplier || '', gia: +l.buy || 0, lots: [{expiry: l.expiry || '', qty: Math.abs(ton)}]});
    if (typeof CV !== 'undefined') {
      const ai = (db.invLog[0] || {}).staffName || 'Có người';
      CV.baoQuanLy('kho', ai + ' vừa xoá một lô khỏi kho: ' + l.name + ' (' + mo + ')', db.invLog[0].id);
    }
    db.inventory = db.inventory.filter(x=>x.id!==id);
    save(); App.closeModal(); App.render(); App.toast('Đã xoá lô, đã ghi nhật ký');
  },
  /* Nhập hàng thì cộng vào lô nào: lô cùng hạn, cùng nơi bán, cùng giá nhập (ô để trống coi
     như giống); không có thì lô trống (tồn 0, chưa ghi hạn). Còn lại trả về undefined để lập
     lô mới — khác giá mà cộng chung là sai giá trị tồn của số hàng cũ. */
  loDeNhap(g, d){
    const dv = s => Combo.norm(s || '').trim();
    const los = g ? g.los.filter(l => !dv(l.unit) || !dv(d.unit) || dv(l.unit) === dv(d.unit)) : [];
    const giong = l => (l.expiry || '') === (d.expiry || '') &&
      (!num(l.stock) || ((!num(l.buy) || !d.buy || num(l.buy) === d.buy) &&
        (!dv(l.supplier) || !dv(d.supplier) || dv(l.supplier) === dv(d.supplier))));
    return los.find(giong) || los.find(l => !l.expiry && !num(l.stock));
  },
  /* Nút +Nhập của từng mặt hàng: mở khung nhập đã điền sẵn tên, đơn vị, tên gọi khác */
  formTen(name){
    if (this.chanNhap()) return;
    const g = this.nhomCua(name);
    this.form();
    setTimeout(() => {
      const b = document.getElementById('modalBody'); if (!b || !g) return;
      const inp = b.querySelector('[name="name"]'); if (inp) inp.value = g.name;
      const dv = b.querySelector('[name="unit"]'); if (dv) dv.value = g.unit || '';
      const tk = b.querySelector('[name="tenKhac"]'); if (tk) tk.value = tk.dataset.tu = g.tenKhac;
      const ex = b.querySelector('[name="expiry"]'); if (ex) ex.focus();
    }, 0);
  },

  /* ---- Định mức từng loại: quản lý đặt trong Cài đặt, lưu ở db.clinic nên tự sang máy khác ---- */
  dinhMucForm(){
    if (Perm.chan('caidat', 'đặt định mức vật tư')) return;
    const ds = this.nhom();
    App.modal('Định mức vật tư', `
    <form onsubmit="Inv.dinhMucSave(event)">
      <div class="note-block">Tổng tồn của mặt hàng <b>bằng hoặc thấp hơn</b> số này thì phần mềm báo <b>Dưới định mức</b>.
        Để trống hoặc 0 thì chỉ báo khi hết sạch hàng.</div>
      <div class="searchbar" style="margin:10px 0">${IC.search}<input placeholder="Tìm vật tư..." oninput="Inv.dinhMucLoc(this.value)"
        onkeydown="if(event.key==='Enter')event.preventDefault()"></div>
      <div class="tbl-wrap" style="max-height:52vh;overflow:auto"><table class="tbl" id="bangDinhMuc">
        <thead><tr><th>Vật tư</th><th>ĐV</th><th class="r">Đang tồn</th><th class="r">Định mức</th></tr></thead>
        <tbody>${ds.map(g => `<tr data-tim="${h(Combo.norm(g.name + ' ' + g.tenKhac))}">
          <td><b>${h(g.name)}</b>${g.tenKhac ? `<br><span class="sub-line">${h(g.tenKhac)}</span>` : ''}</td>
          <td>${h(g.unit)}</td><td class="r num">${g.tong}</td>
          <td class="r"><input type="number" min="0" step="any" name="${h(g.key)}" value="${g.min || ''}" placeholder="0"
            aria-label="Định mức ${h(g.name)}" style="width:84px;text-align:right"></td></tr>`).join('')
          || '<tr><td colspan="4" class="sub-line">Kho chưa có vật tư nào.</td></tr>'}</tbody></table></div>
      <div class="form-actions full"><span class="spacer"></span>
        <button type="button" class="btn" onclick="App.closeModal()">Hủy</button>
        <button class="btn primary">Lưu định mức</button></div>
    </form>`);
  },
  dinhMucLoc(v){
    const q = Combo.norm(v).trim();
    document.querySelectorAll('#bangDinhMuc tbody tr[data-tim]').forEach(tr => { tr.hidden = !!q && !tr.dataset.tim.includes(q); });
  },
  dinhMucSave(ev){
    ev.preventDefault();
    if (Perm.chan('caidat', 'đặt định mức vật tư')) return;
    const d = Object.fromEntries(new FormData(ev.target).entries());
    const dm = Object.assign({}, (db.clinic || {}).dinhMuc), doi = [];
    this.nhom().forEach(g => {
      if (d[g.key] == null) return;
      const n = Math.max(0, parseFloat(d[g.key]) || 0);
      if (n === g.min) return;
      doi.push(`${g.name}: ${g.min} → ${n}`); dm[g.key] = n;
    });
    if (!doi.length) { App.closeModal(); return App.toast('Định mức không có gì thay đổi'); }
    db.clinic = db.clinic || {};
    db.clinic.dinhMuc = dm;
    save();
    if (typeof Vet !== 'undefined') Vet.ghi('sua', 'Đổi định mức vật tư — ' + doi.join(', '));
    App.closeModal(); App.render(); App.toast(`Đã lưu định mức ${doi.length} mặt hàng ✓`);
  },

  /* Tính trước xem xuất bấy nhiêu thì trừ vào những lô nào — hạn gần nhất trước */
  chiaLo(name, sl){
    const g = this.nhomCua(name);
    const ra = [];
    let con = sl;
    if (!g) return {ra, con, thieu: sl};
    g.los.filter(l => (+l.stock||0) > 0).sort(this.hanCmp).forEach(l => {
      if (con <= 0) return;
      const lay = Math.min(con, +l.stock||0);
      ra.push({lo:l, qty:lay});
      con -= lay;
    });
    return {ra, thieu: Math.max(0, con)};
  },

  xuatForm(name){
    if (this.chanXuat()) return;
    const g = this.nhomCua(name);
    if (!g) { App.toast('Không tìm thấy vật tư này'); return; }
    const T = todayISO();
    const loRows = g.los.map(l => {
      const qua = l.expiry && l.expiry < T;
      return `<tr><td>${l.expiry ? fmtD(l.expiry) : '<span class="sub-line">không ghi hạn</span>'}
        ${qua ? '<span class="pill danger">quá hạn</span>' : ''}</td>
        <td class="r num">${l.stock}</td><td class="sub-line">${h(l.supplier||'—')}</td></tr>`;
    }).join('');
    App.modal('Xuất kho — ' + g.name, `
    <form class="form-grid" onsubmit="Inv.xuatSave(event,'${h(g.name).replace(/'/g,"\\'")}')">
      <div class="note-block full">Tồn tất cả các lô: <b>${g.tong} ${h(g.unit)}</b> · ${g.los.length} lô.
        Phần mềm <b>tự trừ lô có hạn sử dụng gần nhất trước</b>, hết lô đó mới sang lô sau.</div>
      <div class="f"><label>Số lượng xuất (${h(g.unit||'đơn vị')})</label>
        <input type="number" name="qty" min="1" step="1" value="1" required oninput="Inv.xemTruoc('${h(g.name).replace(/'/g,"\\'")}')"></div>
      <div class="f"><label>Ngày xuất</label><input type="date" name="date" value="${T}"></div>
      <div class="f full"><label>Lý do xuất</label>
        <select name="reason" onchange="Inv.hienOKhac(this.value)">
          ${(g.hangBan ? lyDoBan() : []).concat(LY_DO_XUAT).map(x => `<option value="${h(x)}">${h(x)}</option>`).join('')}
          <option value="khac">Lý do khác…</option>
        </select></div>
      <div class="f full" id="oKhac" style="display:none"><label>Ghi rõ lý do</label>
        <input name="reasonOther" placeholder="Vd: trả hàng lỗi, hủy do quá hạn…"></div>
      ${!g.hangBan ? '' : `<div id="oBan" style="display:${g.hangBan ? 'block' : 'none'}" class="full">
        <div class="form-grid" style="margin:0">
          <div class="f full"><label>Bán cho khách nào</label>
            ${Combo.html('cbBanKH','banKH', '', custOptions(), 'Gõ tên hoặc mã khách…', null,
              'Phiếu thu sẽ lập cho đúng người này, vào công nợ và doanh thu ngày.')}</div>
          <div class="f"><label>Đơn giá (₫)</label>${Tien.o('banGia', g.sell || '', 'oninput="Inv.xemTien()"')}</div>
          <div class="f"><label>Hình thức</label><select name="banMethod">${PAY_METHODS.map(m=>`<option>${h(m)}</option>`).join('')}</select></div>
          <div class="note-block full" id="oBanTien"></div>
        </div></div>`}
      <div class="full" id="xemTruoc"></div>
      <div class="card full" style="margin-top:4px"><div class="card-h"><h2>Các lô đang có</h2></div>
        <div class="tbl-wrap"><table><thead><tr><th>Hạn sử dụng</th><th class="r">Tồn</th><th>Nơi mua</th></tr></thead>
          <tbody>${loRows}</tbody></table></div></div>
      <div class="form-actions full">
        <button type="button" class="btn" onclick="App.closeModal()">Hủy</button>
        <button class="btn primary">Xuất kho</button></div>
    </form>`);
    this.xemTruoc(g.name);
  },
  /* Ô "bán cho ai + đơn giá" chỉ có nghĩa khi lý do là Bán cho khách. Hiện nó ở mọi
     lý do thì lễ tân tưởng bắt buộc phải điền, còn giấu hẳn thì không biết là có. */
  hienOKhac(v){
    const ban = document.getElementById('oBan');
    if (ban) { ban.style.display = (v === BAN_CHO_KHACH) ? 'block' : 'none'; this.xemTien(); }
    const o = document.getElementById('oKhac');
    if (o) o.style.display = v === 'khac' ? '' : 'none';
  },
  /* Nhẩm sẵn thành tiền ngay dưới ô đơn giá — lễ tân thấy con số trước khi bấm, đỡ
     lập nhầm phiếu thu rồi phải hủy. */
  xemTien(){
    const box = document.getElementById('oBanTien'); if (!box) return;
    const q = document.querySelector('#modalBody [name="qty"]');
    const g = document.querySelector('#modalBody [name="banGia"]');
    const sl = num(q && q.value), gia = num(g && g.value);
    box.innerHTML = (sl && gia)
      ? `Thành tiền: <b>${money(sl * gia)}</b> — phần mềm lập phiếu thu cho khách ngay sau khi xuất.`
      : 'Điền số lượng và đơn giá để biết thành tiền.';
  },
  xemTruoc(name){
    const box = document.getElementById('xemTruoc'); if (!box) return;
    const sl = num((document.querySelector('#modalBody [name="qty"]')||{}).value);
    this.xemTien();
    if (!sl) { box.innerHTML = ''; return; }
    const {ra, thieu} = this.chiaLo(name, sl);
    const g = this.nhomCua(name);
    box.innerHTML = `<div class="note-block">Sẽ trừ: ${ra.map(x =>
      `<b>${x.qty} ${h(g.unit)}</b> ở lô ${x.lo.expiry ? 'HSD ' + fmtD(x.lo.expiry) : 'không ghi hạn'}`).join(' · ') || '—'}
      ${thieu ? `<br><span style="color:var(--danger);font-weight:700">Thiếu ${thieu} ${h(g.unit)} — kho không đủ.</span>` : ''}</div>`;
  },
  xuatSave(ev, name){
    ev.preventDefault();
    if (this.chanXuat()) return;
    const d = Object.fromEntries(new FormData(ev.target).entries());
    const sl = num(d.qty);
    if (!sl) { App.toast('Chưa nhập số lượng'); return; }
    const lyDo = d.reason === 'khac' ? (d.reasonOther || '').trim() : d.reason;
    if (!lyDo) { App.toast('Chọn "Lý do khác" thì phải ghi rõ lý do'); return; }
    const {ra, thieu} = this.chiaLo(name, sl);
    if (thieu) { App.toast('Kho chỉ còn ' + (sl - thieu) + ' — không xuất được ' + sl); return; }
    const g = this.nhomCua(name);
    const ngay = d.date || todayISO();

    /* BÁN CHO KHÁCH: kiểm đủ điều kiện TRƯỚC khi trừ kho. Trừ kho xong mới phát hiện
       chưa chọn khách thì hàng đã mất khỏi tồn mà tiền không vào đâu cả. */
    let khach = null, tien = 0;
    if (lyDo === BAN_CHO_KHACH) {
      const ten = (d.banKH || '').trim();
      khach = db.customers.find(c => custLabel(c) === ten)
           || db.customers.find(c => Combo.norm(c.name || '') === Combo.norm(ten));
      if (!khach) { App.toast('Chọn khách mua hàng từ danh sách gợi ý'); return; }
      tien = num(d.banGia) * sl;
      if (!tien) { App.toast('Chưa điền đơn giá bán'); return; }
    }

    ra.forEach(x => { x.lo.stock = Math.max(0, (+x.lo.stock||0) - x.qty); });
    this.ghiNhatKy({name: g.name, unit: g.unit, qty: sl, sign: -1, reason: lyDo, date: ngay,
      lots: ra.map(x => ({expiry: x.lo.expiry || '', qty: x.qty})),
      customerId: khach ? khach.id : '', gia: khach ? num(d.banGia) : 0, tien: tien});

    let r = null;
    if (khach) {
      const me = Att.myStaff();
      db.seq = db.seq || {}; db.seq.receipt = db.seq.receipt || 0;
      /* Đánh dấu banHang để sau này tách riêng được tiền hàng khỏi tiền điều trị —
         báo cáo, hoa hồng hay thuế muốn tính khác đi thì có sẵn chỗ bám. */
      r = {id: uid(), no: 'PT-' + (++db.seq.receipt), date: ngay, customerId: khach.id,
           desc: g.name + ' × ' + sl + ' ' + (g.unit || ''), method: d.banMethod || PAY_METHODS[0],
           amount: tien, staffId: me ? me.id : '', doctorId: '', group: 'Hàng bán', mucIds: [],
           invoice: null, lapBoi: me ? me.id : '', lapLuc: new Date().toISOString(),
           banHang: {ten: g.name, sl: sl, unit: g.unit || '', gia: num(d.banGia)}};
      db.receipts.push(r);
    }

    save(); App.closeModal(); App.render();
    App.toast(khach ? ('Đã bán ' + sl + ' ' + (g.unit||'') + ' ' + g.name + ' — lập ' + r.no + ' ✓')
                    : ('Đã xuất ' + sl + ' ' + (g.unit||'') + ' — ' + lyDo));
    if (r) Treat.printReceipt(r.id);
  },

  /* ---------- Sổ kiểm kê hàng bán ----------
     Dựng lại đúng bảng TỔNG HỢP trong sổ giấy: tồn đầu kỳ, nhập thêm, bán ra, dùng
     trong phòng khám, tặng khách, chuyển chi nhánh, tồn cuối kỳ.

     Không lưu "tồn đầu kỳ" thành một con số riêng — lưu thì mỗi lần sửa một dòng nhật
     ký cũ là mọi tháng sau sai theo, mà không ai biết. Tính ngược từ TỒN HIỆN TẠI qua
     nhật ký nhập xuất: tồn cuối kỳ = tồn hiện tại trừ đi mọi biến động SAU kỳ. */
  kkKy(){
    const t = App.state.kkThang || todayISO().slice(0, 7);
    const [y, m] = t.split('-').map(Number);
    const cuoi = new Date(y, m, 0).getDate();
    return {thang: t, tu: t + '-01', den: t + '-' + String(cuoi).padStart(2, '0')};
  },
  kkSo(){
    const {tu, den} = this.kkKy();
    const CHUYEN = 'Chuyển sang ' + chiNhanhKia();
    return this.nhom().filter(g => g.hangBan).map(g => {
      const log = (db.invLog || []).filter(x => Combo.norm(x.name || '') === g.key);
      const q = f => log.filter(f).reduce((a, b) => a + (+b.qty || 0), 0);
      const trong = x => x.date >= tu && x.date <= den;
      const sau = log.filter(x => x.date > den).reduce((a, b) => a + (b.sign > 0 ? +b.qty || 0 : -(+b.qty || 0)), 0);
      const tonCuoi = g.tong - sau;
      const nhap   = q(x => trong(x) && x.sign > 0);
      const ban    = q(x => trong(x) && x.sign < 0 && x.reason === BAN_CHO_KHACH);
      const dung   = q(x => trong(x) && x.sign < 0 && x.reason === 'Dùng trong phòng khám');
      const tang   = q(x => trong(x) && x.sign < 0 && x.reason === 'Tặng khách');
      const chuyen = q(x => trong(x) && x.sign < 0 && x.reason === CHUYEN);
      const khac   = q(x => trong(x) && x.sign < 0) - ban - dung - tang - chuyen;
      const tien   = log.filter(x => trong(x) && x.reason === BAN_CHO_KHACH)
                        .reduce((a, b) => a + (+b.tien || 0), 0);
      return {g, tonDau: tonCuoi - nhap + ban + dung + tang + chuyen + khac,
              nhap, ban, dung, tang, chuyen, khac, tonCuoi, tien};
    });
  },
  /* Gợi ý hàng bán cho ô "Dịch vụ" ở màn Điều trị. Lễ tân bán chai nước súc miệng thì
     gõ thẳng vào đó như một dịch vụ, khỏi phải sang trang Kho — đúng thói quen đang làm
     ngoài quầy. Tồn hiện ngay trong dòng gợi ý để khỏi bán hụt. */
  goiYBan(){
    return this.nhom().filter(g => g.hangBan && !g.dvId).map(g => ({
      t: g.name,
      s: 'Hàng bán' + (g.sell ? ' · ' + money(g.sell) : '') + ' · còn ' + g.tong + ' ' + (g.unit || ''),
    }));
  },
  /* Tìm mặt hàng bán theo tên gõ trong ô Dịch vụ. Hai đường vào:
     - gõ thẳng tên mặt hàng trong kho (vd "Vide");
     - chọn một DỊCH VỤ đã nối với mặt hàng đó (vd "Nước súc miệng VIDE").
     Phòng khám vốn bán hàng qua nhóm dịch vụ "Sản phẩm chăm sóc răng miệng" từ trước,
     nên phải nối lại chứ không bắt họ đổi thói quen — và nhờ nối mà bán qua đường cũ
     vẫn trừ kho. */
  banTheoTen(ten){
    const ds = this.nhom().filter(g => g.hangBan);
    const k = Combo.norm(ten || '').trim();
    const thang = ds.find(g => g.key === k);
    if (thang) return thang;
    const dv = (db.services || []).find(x => Combo.norm(x.name || '') === k);
    return (dv && ds.find(g => g.dvId === dv.id)) || null;
  },
  /* Mặt hàng đã nối với dịch vụ thì KHÔNG gợi ý riêng nữa — gợi ý hai dòng cho cùng
     một chai là lễ tân chọn nhầm, dòng này trừ kho dòng kia không. */
  /* Ghi thêm "còn N" vào dòng gợi ý của dịch vụ có nối kho, để lễ tân biết còn hàng
     mà không phải mở trang Kho. Hết hàng thì nói thẳng là hết. */
  themTon(ds){
    const m = this.dvCuaHangBan();
    const theoTen = {};
    (db.services || []).forEach(x => { if (m[x.id]) theoTen[Combo.norm(x.name || '')] = m[x.id]; });
    return ds.map(o => {
      const g = theoTen[Combo.norm(o.t || '')];
      if (!g) return o;
      return {t: o.t, s: (o.s || '') + ' · ' + (g.tong > 0 ? 'còn ' + g.tong + ' ' + (g.unit || '') : 'HẾT HÀNG')};
    });
  },
  dvCuaHangBan(){
    const m = {};
    this.nhom().forEach(g => { if (g.hangBan && g.dvId) m[g.dvId] = g; });
    return m;
  },
  kiemKe(){
    const {thang, tu, den} = this.kkKy();
    const ds = this.kkSo();
    const T = k => ds.reduce((a, r) => a + r[k], 0);
    const o = (n, dam) => `<td class="r num"${dam ? ' style="font-weight:700"' : ''}>${n || ''}</td>`;
    const rows = ds.map((r, i) => `<tr>
      <td class="num">${i + 1}</td><td><b>${h(r.g.name)}</b></td><td>${h(r.g.unit)}</td>
      <td class="r num">${r.g.sell ? money(r.g.sell) : '—'}</td>
      ${o(r.tonDau)}${o(r.nhap)}${o(r.ban, 1)}${o(r.dung)}${o(r.tang)}${o(r.chuyen)}${o(r.khac)}
      <td class="r num" style="font-weight:700${r.tonCuoi <= (r.g.min || 0) ? ';color:var(--danger)' : ''}">${r.tonCuoi}</td>
      <td class="r num">${r.tien ? money(r.tien) : ''}</td></tr>`).join('')
      || '<tr><td colspan="13" class="sub-line">Chưa mặt hàng nào được đánh dấu là hàng bán. Vào Kho → Sửa mặt hàng → tick <b>Hàng bán lẻ cho khách</b>.</td></tr>';
    App.modal('Kiểm kê hàng bán', `
      <div class="form-grid" style="margin-bottom:10px">
        <div class="f"><label>Tháng</label>
          <input type="month" value="${h(thang)}" onchange="App.state.kkThang=this.value;Inv.kiemKe()"></div>
        <div class="f full"><div class="sub-line">Kỳ ${fmtD(tu)} – ${fmtD(den)} ·
          ${ds.length} mặt hàng · bán ra <b>${T('ban')}</b> · dùng trong phòng khám ${T('dung')} ·
          tặng khách ${T('tang')} · chuyển ${h(chiNhanhKia())} ${T('chuyen')} ·
          tiền hàng <b>${money(T('tien'))}</b></div></div>
      </div>
      <div class="tbl-wrap"><table class="tbl" style="min-width:980px">
        <thead><tr><th>STT</th><th>Hàng hóa</th><th>ĐVT</th><th class="r">Giá bán</th>
          <th class="r">Tồn đầu</th><th class="r">Nhập thêm</th><th class="r">Bán ra</th>
          <th class="r">Dùng trong PK</th><th class="r">Tặng khách</th>
          <th class="r">Chuyển ${h(chiNhanhKia())}</th><th class="r">Khác</th>
          <th class="r">Tồn cuối</th><th class="r">Tiền hàng</th></tr></thead>
        <tbody>${rows}</tbody></table></div>
      <div class="combo-hint">Tồn cuối kỳ tính ngược từ tồn hiện tại qua nhật ký nhập xuất, nên sửa một dòng
        nhật ký là cả bảng tự khớp lại — không có con số nào chép cứng.
        Số đỏ ở cột Tồn cuối là đã chạm định mức tối thiểu.</div>
      <div class="form-actions"><button class="btn" onclick="App.closeModal()">Đóng</button>
        <button class="btn primary" onclick="App.print(document.querySelector('.tbl-wrap').outerHTML,'A4','Kiểm kê hàng bán ${h(thang)}')">In bảng</button></div>`);
  },

  ghiNhatKy(o){
    if (!db.invLog) db.invLog = [];
    const me = (typeof Att !== 'undefined' && Att.myStaff && Att.myStaff()) || null;
    db.invLog.unshift(Object.assign({id: uid(), date: todayISO(), time: nowHM(),
      staffId: me ? me.id : '', staffName: me ? me.name : (Cloud.who() || '')}, o));
    if (db.invLog.length > 4000) db.invLog.length = 4000;
  },

  nhatKy(){
    const rows = (db.invLog || []).slice(0, 300).map(r => `<tr>
      <td class="num">${fmtD(r.date)}<br><span class="sub-line">${h(r.time||'')}</span></td>
      <td><b>${h(r.name)}</b><br><span class="sub-line">${(r.lots||[]).map(l =>
        (l.qty + ' × ' + (l.expiry ? 'HSD ' + fmtD(l.expiry) : 'không hạn'))).join(' · ')}</span></td>
      <td class="r num" style="font-weight:700;color:${r.sign>0?'var(--ok)':'var(--danger)'}">${r.sign>0?'+':'−'}${r.qty} ${h(r.unit||'')}</td>
      <td>${h(r.reason||'')}${r.soPhieu ? `<div class="sub-line">Phiếu ${h(r.soPhieu)}${r.ncc ? ' · ' + h(r.ncc) : ''}</div>` : ''}</td><td class="sub-line">${h(r.staffName||'')}</td></tr>`).join('')
      || '<tr><td colspan="5" class="sub-line">Chưa có lần nhập xuất nào.</td></tr>';
    App.modal('Nhật ký nhập — xuất kho', `
      <div class="tbl-wrap"><table style="min-width:640px">
        <thead><tr><th>Ngày</th><th>Vật tư / lô</th><th class="r">Số lượng</th><th>Lý do</th><th>Người làm</th></tr></thead>
        <tbody>${rows}</tbody></table></div>`);
  },

  /* ---------- NHAP KHO TU ANH HOA DON ----------
     App khong tu doc duoc anh. Tro ly AI doc anh ra bang, dan vao day; app lo phan con lai:
     doi ten tren hoa don thanh ten quen trong kho, cong ton, ghi nhat ky kem so phieu.
     Ten la thi nguoi nhap sua mot lan, app nho o tenHD tren lo hang de lan sau tu dien. */
  CAU_NHAC: `Đọc ảnh hoá đơn / phiếu giao hàng này và trả lại đúng mẫu dưới đây, không thêm lời nào khác.
Số phiếu: ...
Ngày: dd/mm/yyyy
Nhà cung cấp: ...
Tổng tiền: ...
Tên hàng | ĐVT | SL | Giá sau thuế | HSD
Quy tắc: mỗi dòng hàng trên phiếu là một dòng, ngăn cột bằng dấu |. Tên hàng chép nguyên văn cả size, màu, mã A2/A3. Giá là giá MỘT đơn vị đã gồm thuế và trừ chiết khấu; hàng tặng ghi giá 0. HSD ghi dd/mm/yyyy, không có thì để trống. Chữ nào mờ không chắc thì thêm (?) sau tên, đừng đoán.`,
  _anh: null,
  chuan(s){ return Combo.norm(s == null ? '' : s).replace(/\(\?\)/g, ' ').replace(/\s+/g, ' ').trim(); },
  /* So kieu Viet Nam lan kieu Anh: 82.000 · 61.904,76 · 1,250,000 · 2,5 */
  soPhieu(v){
    let s = String(v == null ? '' : v).replace(/[^\d.,-]/g, '').replace(/[.,]+$/, '');
    if (!s) return 0;
    const c = s.lastIndexOf('.'), p = s.lastIndexOf(',');
    if (c >= 0 && p >= 0) s = c > p ? s.replace(/,/g, '') : s.replace(/\./g, '').replace(',', '.');
    else if (/^-?[1-9]\d{0,2}([.,]\d{3})+$/.test(s)) s = s.replace(/[.,]/g, '');
    else s = s.replace(',', '.');
    const n = parseFloat(s); return isNaN(n) ? 0 : n;
  },
  ngayPhieu(v){
    const s = String(v || '').trim(), hop = (y, m, d) => {
      const t = new Date(Date.UTC(+y, m - 1, +d));
      return t.getUTCMonth() === m - 1 && t.getUTCDate() === +d ? t.toISOString().slice(0, 10) : '';
    };
    let m = s.match(/(\d{4})-(\d{1,2})-(\d{1,2})/); if (m) return hop(m[1], m[2], m[3]);
    m = s.match(/(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4}|\d{2})(?!\d)/);
    return m ? hop(m[3].length === 2 ? '20' + m[3] : m[3], m[2], m[1]) : '';
  },
  docBang(text){
    const kq = { soPhieu:'', ngay:'', ncc:'', tong:0, rows:[] };
    const lines = String(text || '').split(/\r?\n/).map(x => x.trim()).filter(x => x && !/^```/.test(x) && !/^[|\s:\-–—+]+$/.test(x));
    const nhan = [[/^(so phieu|so hoa don|so hd|so chung tu)$/, 'soPhieu'], [/^ngay( .*)?$/, 'ngay'],
      [/^(nha cung cap|ncc|don vi ban)$/, 'ncc'], [/^(tong|tong cong|tong tien|tong thanh toan)$/, 'tong']];
    const hang = [];
    lines.forEach(l => {
      const g = l.replace(/\*\*/g, ''), i = g.indexOf(':');
      if (i > 0) {
        const k = this.chuan(g.slice(0, i).replace(/[|;]/g, ' ')), o = nhan.find(x => x[0].test(k));
        if (o) { const v = g.slice(i + 1).replace(/[|]/g, ' ').trim().replace(/^\.+$/, '');
          kq[o[1]] = o[1] === 'ngay' ? this.ngayPhieu(v) : o[1] === 'tong' ? this.soPhieu(v) : v; return; }
      }
      hang.push(g);
    });
    const co = c => hang.some(l => l.includes(c));
    const ngan = co('|') ? '|' : co('\t') ? '\t' : co(';') ? ';' : ',';
    const tach = l => {
      if (ngan === '|') return l.replace(/^\|/, '').replace(/\|$/, '').split('|').map(x => x.trim());
      const o = []; let cur = '', q = false;
      for (const ch of l) {
        if (ch === '"') q = !q; else if (ch === ngan && !q) { o.push(cur.trim()); cur = ''; } else cur += ch;
      }
      o.push(cur.trim()); return o;
    };
    let cot = { t:0, d:1, sl:2, gia:3, han:4 };
    hang.forEach(l => {
      const o = tach(l), n = o.map(x => this.chuan(x));
      const tim = re => n.findIndex(x => re.test(x));
      const cT = tim(/^(ten|mat hang|hang hoa|dien giai)/), cS = tim(/^(sl|so luong|s\.luong)/);
      if (cT >= 0 && cS >= 0) {
        let g = tim(/gia.*(sau|gom|co).*(thue|vat)/); if (g < 0) g = tim(/^(don gia|gia)/);
        cot = { t:cT, d:tim(/^(dvt|don vi|d\.vi)/), sl:cS, gia:g, han:tim(/^(hsd|han)/), tt:tim(/^(thanh tien|tien)/) };
        return;
      }
      const t = o[cot.t] || ''; if (!t || o.length < 2) return;
      if (/^(tong|tong cong|tong tien|cong)$/.test(this.chuan(t))) { kq.tong = kq.tong || this.soPhieu(o.filter(Boolean).pop()); return; }
      const sl = this.soPhieu(o[cot.sl]);
      let gia = this.soPhieu(o[cot.gia]);
      if (!gia && cot.tt >= 0 && sl) gia = this.soPhieu(o[cot.tt]) / sl;
      kq.rows.push({ t, d:o[cot.d] || '', sl, gia, han:this.ngayPhieu(o[cot.han]) });
    });
    return kq;
  },
  /* Don vi dang dung cua mot ten: kho truoc, danh muc co san sau. '' = ten moi */
  donViCua(name){
    const g = this.nhomCua(name); if (g) return g.unit || '';
    const v = VAT_LIEU.find(x => this.chuan(x.n) === this.chuan(name));
    return v ? v.d || '' : '';
  },
  /* muc: 'chac' = ten chac chan · 'doan' = doan gan giong, can nhin lai · 'moi' = ten chua co */
  khopTen(t, d){
    const nt = this.chuan(t), nd = this.chuan(d);
    for (const l of db.inventory || []) {
      const x = (l.tenHD || []).find(y => this.chuan(y.t) === nt && this.chuan(y.d) === nd);
      if (x) return { name:l.name, unit:l.unit || '', he:num(x.he) || 1, muc:'chac' };
    }
    const kq = (name, muc) => { const u = this.donViCua(name) || d;
      return { name, unit:u, he:1, muc, lech:!!nd && this.chuan(u) !== nd }; };
    /* Tên gọi khác do phòng khám tự khai: tin hơn bảng tên có sẵn */
    const tk = this.nhom().find(g => this.tachTen(g.tenKhac).some(x => this.chuan(x) === nt));
    if (tk) return kq(tk.name, 'chac');
    const coTu = w => { const i = w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      return new RegExp('(^|[^a-z0-9])' + i + '(?![a-z0-9]|\\.\\d)').test(nt); };
    const b = TEN_HOA_DON.find(x => x.k.every(coTu));
    if (b) {
      /* Kho da goi gon la "Ong hut xanh" thi cong vao do, dung de them dong co duoi hang */
      const gon = b.n.split(' — ')[0], g = this.nhomCua(b.n) ? null : this.nhomCua(gon);
      const name = g && this.chuan(g.unit) === this.chuan(b.d) ? g.name : b.n;
      const u = this.donViCua(name) || b.d;
      return { name, unit:u, he:1, muc:'chac', lech:!!nd && !b.dv.includes(nd) && this.chuan(u) !== nd };
    }
    const ds = [...this.nhom().map(g => g.name), ...VAT_LIEU.map(v => v.n)];
    const y = ds.find(n => this.chuan(n) === nt); if (y) return kq(y, 'chac');
    /* Gan giong: so theo tung chu; ma so (A3, #15, size M) phai trung het moi tinh */
    const tu = s => [...new Set(this.chuan(s).split(/[^a-z0-9.]+/).map(x => x.replace(/^\.+|\.+$/g, '')).filter(Boolean))];
    const ma = a => a.filter(x => /\d/.test(x) || /^(xs|s|m|l|xl)$/.test(x)).sort().join(' ');
    const a = tu(t); let nhat = null, diem = 0;
    ds.forEach(n => { const c = tu(n); if (ma(a) !== ma(c)) return;
      const s = 2 * a.filter(x => c.includes(x)).length / (a.length + c.length);
      if (s > diem) { diem = s; nhat = n; } });
    if (nhat && diem >= 0.6) return kq(nhat, 'doan');
    return { name:t, unit:d, he:1, muc:'moi', lech:false };
  },
  anhForm(){
    if (this.chanNhap()) return;
    const a = this._anh || {};
    App.modal('Nhập kho từ ảnh hoá đơn', `
    <div class="card mb"><div class="card-h"><h2>Làm theo 4 bước</h2></div><div class="card-b">
      <div class="alert-line"><span class="alert-ico info">1</span><div><b>Chụp hoá đơn / phiếu giao hàng</b>, thẳng góc, đủ sáng.</div></div>
      <div class="alert-line"><span class="alert-ico info">2</span><div><b>Chép câu nhắc</b>, gửi cùng ảnh cho trợ lý AI.
        <div style="margin-top:6px"><button type="button" class="btn small" onclick="Inv.chepCauNhac()">Chép câu nhắc</button></div></div></div>
      <div class="alert-line"><span class="alert-ico info">3</span><div><b>Dán nguyên phần trả lời</b> vào ô bên dưới. Mỗi lần một phiếu.</div></div>
      <div class="alert-line"><span class="alert-ico info">4</span><div><b>Xem lại từng dòng</b> rồi mới ghi vào kho.</div></div>
    </div></div>
    <form class="form-grid" onsubmit="Inv.anhDoc(event)">
      <div class="f full"><label>Dán bảng vào đây</label>
        <textarea name="bang" required style="min-height:170px;font-family:ui-monospace,Consolas,monospace;font-size:12.5px"
          placeholder="Số phiếu: BH03404&#10;Ngày: 22/12/2026&#10;Nhà cung cấp: Đức Phát&#10;Tên hàng | ĐVT | SL | Giá sau thuế | HSD&#10;Găng tay size S | Hộp | 80 | 82.000 |">${h(a.text || '')}</textarea></div>
      <div class="form-actions full"><span class="spacer"></span>
        <button type="button" class="btn" onclick="App.closeModal()">Huỷ</button>
        <button class="btn primary">Xem trước</button></div>
    </form>`);
  },
  chepCauNhac(){
    const xong = () => App.toast('Đã chép câu nhắc ✓'), lui = () => prompt('Chép câu nhắc:', this.CAU_NHAC);
    if (navigator.clipboard) navigator.clipboard.writeText(this.CAU_NHAC).then(xong, lui); else lui();
  },
  anhDoc(ev){
    ev.preventDefault();
    if (this.chanNhap()) return;
    const text = Object.fromEntries(new FormData(ev.target).entries()).bang;
    const k = this.docBang(text);
    if (!k.rows.length) return App.toast('Không đọc được dòng hàng nào. Kiểm lại phần vừa dán.');
    this._anh = Object.assign(k, { text, ngay:k.ngay || todayISO(), rows:k.rows.map(r => {
      const m = this.khopTen(r.t, r.d);
      return Object.assign(r, { name:m.name, unit:m.unit, muc:m.muc, lech:!!m.lech, qty:Math.round(r.sl * m.he * 1000) / 1000,
        chon:!m.lech && r.sl > 0 });
    }) });
    this.anhXem();
  },
  anhXem(){
    const a = this._anh; if (!a) return this.anhForm();
    const tong = a.rows.reduce((s, r) => s + r.sl * r.gia, 0), lechTien = a.tong && Math.abs(a.tong - tong) > Math.max(10, a.rows.length * 5);
    const bo = a.rows.filter(r => !r.chon).length;
    const ghi = r => r.lech ? `<span class="pill warn">Phiếu ghi ${h(r.d)}, kho tính ${h(r.unit)}</span><div class="sub-line">Đổi số lượng ra ${h(r.unit)} rồi đánh dấu chọn</div>`
      : !(r.sl > 0) ? '<span class="pill warn">Chưa đọc được số lượng</span>'
      : r.muc === 'doan' ? '<span class="pill warn">Đoán gần giống, xem lại tên</span>'
      : r.muc === 'moi' ? '<span class="pill">Tên mới</span>' : '<span class="pill ok">Khớp</span>';
    const o = (i, k, v, w, them) => `<input value="${h(v)}" style="width:${w}" onchange="Inv.anhSua(${i},'${k}',this.value)" ${them || ''}>`;
    App.modal('Xem lại trước khi nhập kho', `
    <datalist id="dsVatTu">${this.goiYTen().map(x => `<option value="${h(x.t)}">`).join('')}</datalist>
    <div class="form-grid">
      <div class="f"><label>Số phiếu</label><input value="${h(a.soPhieu)}" onchange="Inv._anh.soPhieu=this.value.trim()"></div>
      <div class="f"><label>Ngày nhập</label><input type="date" value="${h(a.ngay)}" onchange="Inv._anh.ngay=this.value"></div>
      <div class="f full"><label>Nhà cung cấp</label><input value="${h(a.ncc)}" onchange="Inv._anh.ncc=this.value.trim()"></div>
    </div>
    <div class="tbl-wrap"><table><thead><tr><th></th><th>Tên trong kho</th><th>ĐVT</th><th class="r">SL</th><th>HSD</th></tr></thead><tbody>
      ${a.rows.map((r, i) => `<tr>
        <td><input type="checkbox"${r.chon ? ' checked' : ''} onchange="Inv.anhSua(${i},'chon',this.checked)"></td>
        <td>${o(i, 'name', r.name, '100%;min-width:220px', 'list="dsVatTu"')}
          <div class="sub-line">Phiếu: ${h(r.t)} · ${h(r.sl)} ${h(r.d)} × ${r.gia ? money(r.gia) : '0đ (tặng)'}</div>${ghi(r)}</td>
        <td>${o(i, 'unit', r.unit, '70px')}</td>
        <td class="r">${o(i, 'qty', r.qty, '70px', 'inputmode="decimal"')}</td>
        <td>${o(i, 'han', r.han, '135px', 'type="date"')}</td></tr>`).join('')}
    </tbody></table></div>
    <div class="note-block"><b>Tổng tiền theo từng dòng: ${money(tong)}</b>${a.tong ? ` · Tổng ghi trên phiếu: ${money(a.tong)}` : ''}
      ${lechTien ? '<br><b>Hai số không khớp.</b> Có dòng bị đọc sai hoặc thiếu, xem lại với ảnh trước khi nhập.' : ''}
      ${bo ? `<br><b>${bo} dòng chưa chọn</b> sẽ không được nhập.` : ''}
      <br>Sửa tên ở đây một lần, lần sau app tự điền đúng tên đó.</div>
    <div class="form-actions"><button class="btn" onclick="Inv.anhForm()">Dán lại</button><span class="spacer"></span>
      <button class="btn primary" onclick="Inv.anhLuu()">Nhập ${a.rows.length - bo} dòng vào kho</button></div>`);
  },
  anhSua(i, k, v){
    const r = this._anh && this._anh.rows[i]; if (!r) return;
    if (k === 'chon') r.chon = !!v;
    else if (k === 'qty') { r.qty = this.soPhieu(v); r.chon = r.qty > 0; if (r.qty > 0) { r.lech = false; r.sl = r.sl || r.qty; } }
    else if (k === 'name') {
      r.name = String(v).trim(); const u = this.donViCua(r.name);
      r.muc = u || this.nhomCua(r.name) ? 'chac' : 'moi';
      r.unit = u || r.d; r.lech = !!u && !!r.d && this.chuan(u) !== this.chuan(r.d);
      r.qty = r.sl; r.chon = !r.lech && r.qty > 0 && !!r.name;
    } else r[k] = String(v).trim();
    this.anhXem();
  },
  anhLuu(){
    if (this.chanNhap()) return;
    const a = this._anh; if (!a) return;
    const ds = a.rows.filter(r => r.chon);
    if (!ds.length) return App.toast('Chưa chọn dòng nào để nhập');
    if (ds.some(r => !r.name || !(r.qty > 0))) return App.toast('Có dòng thiếu tên hoặc số lượng');
    /* Mot ten chi duoc mot don vi, vi man Kho cong ton theo ten */
    const dv = {};
    for (const r of ds) {
      const g = this.nhomCua(r.name), k = this.chuan(r.name), u = g && g.unit ? g.unit : dv[k];
      if (u && this.chuan(u) !== this.chuan(r.unit)) return App.toast(`"${r.name}" trong kho tính theo ${u}. Đổi số lượng ra ${u}, hoặc đặt tên khác.`);
      dv[k] = u || r.unit;
    }
    const sp = this.chuan(a.soPhieu);
    if (sp) {
      const cu = (db.invLog || []).find(l => {
        const x = this.chuan(l.ncc), y = this.chuan(a.ncc);
        return this.chuan(l.soPhieu) === sp && (!x || !y || x.includes(y) || y.includes(x));
      });
      if (cu && !confirm(`Phiếu ${a.soPhieu} đã nhập kho rồi (ngày ${fmtD(cu.date)}).\n\nNhập thêm lần nữa sẽ cộng đôi tồn kho. Vẫn nhập?`)) return;
    }
    db.inventory = db.inventory || [];
    ds.forEach(r => {
      const g = this.nhomCua(r.name), k = this.chuan(r.name);
      let lo = db.inventory.find(l => this.chuan(l.name) === k && (l.expiry || '') === (r.han || ''));
      if (!lo) {
        lo = { id:uid(), name:g ? g.name : r.name, unit:r.unit, stock:0, min:g ? num(g.min) : 0, expiry:r.han || '',
          supplier:a.ncc, buy:0, sell:g && !g.giaTuDv ? num(g.sell) : 0 };
        if (g ? g.hangBan : this.dvChoTen(r.name)) lo.hangBan = true;
        if (g && g.dvGoc) lo.dvId = g.dvGoc;
        if (g && g.tenKhac) lo.tenKhac = g.tenKhac;
        db.inventory.push(lo);
      }
      lo.stock = Math.round((num(lo.stock) + r.qty) * 1000) / 1000;
      if (r.gia > 0) lo.buy = Math.round(r.gia * r.sl / r.qty);   /* hang tang 0d khong de gia nhap */
      if (a.ncc) lo.supplier = a.ncc;
      const nt = this.chuan(r.t), nd = this.chuan(r.d);
      (db.inventory || []).forEach(l => { if ((l.tenHD || []).some(x => this.chuan(x.t) === nt && this.chuan(x.d) === nd))
        l.tenHD = l.tenHD.filter(x => !(this.chuan(x.t) === nt && this.chuan(x.d) === nd)); });
      lo.tenHD = [...(lo.tenHD || []), { t:r.t, d:r.d, he:r.sl > 0 ? r.qty / r.sl : 1 }];
      this.ghiNhatKy({ name:lo.name, unit:lo.unit, qty:r.qty, sign:1, reason:'Nhập kho', date:a.ngay || todayISO(),
        soPhieu:a.soPhieu, ncc:a.ncc, gia:r.gia, lots:[{ expiry:lo.expiry, qty:r.qty }] });
    });
    this._anh = null;
    save(); App.closeModal(); App.render(); App.toast(`Đã nhập ${ds.length} dòng vào kho ✓`);
  },
};

SCREENS.inventory = () => {
  const q = Combo.norm(App.state.invQ);
  const nhom = Inv.nhom().filter(g => !q || Combo.norm(g.name + ' ' + g.tenKhac).includes(q)
    || g.los.some(l => Combo.norm(l.supplier||'').includes(q)));
  const warn = Inv.nhom().filter(g => tonNhom(g)[0] !== 'ok' || g.los.some(l => hanLo(l)[0] !== 'ok')).length;
  const value = db.inventory.reduce((s,it)=>s+(it.buy||0)*(+it.stock||0),0);
  const nhieuLo = Inv.nhom().filter(g => g.los.length > 1).length;
  const soBan = Inv.nhom().filter(g => g.hangBan).length;
  const esc = s => h(s).replace(/'/g, "\\'");

  const rows = nhom.map(g => {
    /* Trạng thái của cả mặt hàng lấy theo lô xấu nhất — hết hạn / dưới định mức */
    const tt = [...g.los.map(hanLo), tonNhom(g)];
    const k = tt.some(x=>x[0]==='danger') ? 'danger' : tt.some(x=>x[0]==='warn') ? 'warn' : 'ok';
    const label = (tt.find(x=>x[0]===k) || ['ok','Đủ hàng'])[1];
    const dau = g.los[0];
    const head = `<tr>
      <td><b>${h(g.name)}</b>${g.hangBan?` <span class="pill">hàng bán${g.sell?' · '+money(g.sell):''}</span>`:''}
        ${g.tenKhac?`<br><span class="sub-line">Còn gọi: ${h(g.tenKhac)}</span>`:''}
        <br><span class="sub-line">${g.los.length} lô${g.los.length>1?' · xuất lô hạn gần nhất trước':''}</span></td>
      <td>${h(g.unit)}</td>
      <td class="r num" style="font-weight:700${k==='danger'?';color:var(--danger)':k==='warn'?';color:var(--warn)':''}">${g.tong}</td>
      <td class="r num">${g.min||0}</td>
      <td class="num">${dau && dau.expiry ? fmtD(dau.expiry) : '—'}</td>
      <td><span class="pill ${k}">${h(label)}</span></td>
      <td style="white-space:nowrap">
        ${Perm.only('khoxuat', `<button class="btn small primary" onclick="Inv.xuatForm('${esc(g.name)}')">−Xuất</button>`)}
        ${Perm.only('khonhap', `<button class="btn small" onclick="Inv.formTen('${esc(g.name)}')">+Nhập</button>`)}</td></tr>`;
    /* Chỉ trải các lô ra khi mặt hàng có nhiều hơn một lô — một lô thì bày ra rối mắt */
    const los = g.los.length < 2 ? '' : g.los.map((l,i) => {
      const [lk,ll] = hanLo(l);
      return `<tr style="background:var(--bg-soft)">
        <td style="padding-left:26px"><span class="sub-line">${i===0?'▸ xuất trước — ':'▸ '}${l.expiry?'HSD '+fmtD(l.expiry):'không ghi hạn'}
          ${l.supplier?' · '+h(l.supplier):''}</span></td>
        <td></td>
        <td class="r num" ${lk==='danger'?'style="color:var(--danger)"':''}>${l.stock}</td>
        <td></td><td class="num">${l.expiry?fmtD(l.expiry):'—'}</td>
        <td>${lk==='ok' ? '' : `<span class="pill ${lk}">${h(ll)}</span>`}</td>
        <td style="white-space:nowrap">${Perm.only('khoxuat', `<button class="btn small" onclick="Inv.form('${l.id}')">Sửa</button>`)}</td></tr>`;
    }).join('');
    const motLo = g.los.length === 1
      ? `<tr style="background:var(--bg-soft)"><td style="padding-left:26px"><span class="sub-line">${dau.supplier?h(dau.supplier):'chưa ghi nơi bán'}
          · giá nhập ${dau.buy?money(dau.buy):'—'}${dau.sell?' · giá bán '+money(dau.sell):''}</span></td>
        <td></td><td></td><td></td><td></td><td></td>
        <td style="white-space:nowrap">${Perm.only('khoxuat', `<button class="btn small" onclick="Inv.form('${dau.id}')">Sửa</button>`)}</td></tr>` : '';
    return head + los + motLo;
  }).join('') || '<tr><td colspan="7" class="sub-line">Không tìm thấy vật tư.</td></tr>';

  return `
  <div class="page-head"><h1>Kho vật tư</h1><span class="spacer"></span>
    <button class="btn" onclick="Inv.kiemKe()">Kiểm kê hàng bán</button>
    <button class="btn" onclick="Inv.nhatKy()">Nhật ký nhập xuất</button>
    ${Perm.only('khonhap', `<button class="btn" onclick="Inv._anh=null;Inv.anhForm()">Nhập từ ảnh</button>`)}
    ${Perm.only('khonhap', `<button class="btn primary" onclick="Inv.form()">${IC.plus} Nhập vật tư</button>`)}
    <div class="sub">${nhom.length} mặt hàng · ${db.inventory.length} lô${nhieuLo?' · '+nhieuLo+' mặt hàng có nhiều lô':''} · ${warn} cần chú ý · giá trị tồn ${money(value)}${
      soBan ? ' · ' + soBan + ' mặt hàng bán lẻ' : ''}</div></div>
  <div class="searchbar">${IC.search}<input placeholder="Tìm vật tư, tên gọi khác, nhà cung cấp..." value="${h(App.state.invQ)}"
    oninput="App.state.invQ=this.value;App.render();const i=document.querySelector('.searchbar input');i.focus();i.setSelectionRange(i.value.length,i.value.length)"></div>
  <div class="card"><div class="tbl-wrap"><table style="min-width:760px">
    <thead><tr><th>Vật tư · lô</th><th>ĐV</th><th class="r">Tồn</th><th class="r">Định mức</th><th>HSD gần nhất</th><th>Trạng thái</th><th></th></tr></thead>
    <tbody>${rows}</tbody></table></div></div>
  <div class="note-block" style="margin-top:12px">Bấm <b>+Nhập</b> khi có hàng về: cùng hạn sử dụng, cùng giá và nơi bán thì cộng vào lô đang có, <b>khác thì tách thành lô riêng</b>.
    Khi xuất, phần mềm <b>tự trừ lô có hạn gần nhất trước</b>, hết lô đó mới sang lô sau — hàng cũ đi trước, đỡ phải bỏ vì quá hạn.<br>
    Cảnh báo tự động: <b>Quá hạn</b> (đỏ) khi HSD đã qua · <b>Sắp hết hạn</b> (vàng) khi còn ≤ 60 ngày · <b>Dưới định mức</b> (đỏ) khi tổng tồn ≤ định mức. Định mức từng loại do quản lý đặt trong <b>Cài đặt → Định mức vật tư</b>.</div>`;
};

/* ---------- Chấm công bằng mã QR ---------- */
const QR_PREFIX = 'NKHB-CC:';
const nowHM = () => { const d = new Date(); return String(d.getHours()).padStart(2,'0') + ':' + String(d.getMinutes()).padStart(2,'0'); };
const hm2m = t => { const m = /^(\d{1,2}):(\d{2})/.exec(String(t||'')); return m ? (+m[1])*60 + (+m[2]) : null; };
const m2hm = n => n == null ? '' : String(Math.floor(n/60)).padStart(2,'0') + ':' + String(Math.round(n)%60).padStart(2,'0');
const gioPhut = n => { n = Math.round(n); const g = Math.floor(n/60), p = n%60; return !n ? '—' : (g ? g+'h' : '') + (p ? String(p).padStart(g?2:1,'0')+"'" : (g?'':'0')); };

const Att = {
  stream: null, timer: null,

  logOf(staffId, date){ return (db.attLog||[]).find(x => x.staffId === staffId && x.date === date); },

  /* ---------- Ca làm việc ----------
     Giờ nghỉ trưa nằm ngoài cả hai ca nên không được tính công. Nhờ vậy người ở lại
     buổi trưa và người về rồi quay lại đều ra cùng số giờ, khỏi phải chấm công bốn
     lần một ngày. Ai về trưa không quay lại thì chỉ được công buổi sáng.

     Cơ sở Thời Đại đóng cửa sớm hơn vào thứ Bảy và Chủ nhật, nên giờ phải đặt được
     RIÊNG CHO TỪNG NGÀY trong tuần. Một cặp giờ dùng chung cho cả tuần sẽ báo nhầm
     "về sớm 2 tiếng" cho mọi người vào hai ngày cuối tuần, rồi trừ công oan.
     db.clinic.caTuan['0'..'6'] (0 = Chủ nhật) ghi giờ riêng; ngày nào không có thì
     lấy cặp giờ chung caSangVao/caSangRa/caChieuVao/caChieuRa. */
  THU: ['Chủ nhật','Thứ hai','Thứ ba','Thứ tư','Thứ năm','Thứ sáu','Thứ bảy'],
  /* ---------- Giờ làm có NGÀY HIỆU LỰC ----------
     Giờ công tính sống từ cấu hình, không lưu cứng. Nên nếu đổi giờ làm mà đè thẳng
     lên cấu hình cũ thì MỌI NGÀY ĐÃ QUA cũng bị tính lại theo giờ mới — đổi T7/CN từ
     17:00 thành 19:00 là mấy ngày cuối tuần tháng trước ai cũng thành thiếu 2 tiếng,
     lương tháng đó lệch theo mà không ai biết vì sao.

     Nên mỗi lần đổi giờ là ghi thêm một bản vào db.clinic.caLS kèm ngày áp dụng, chứ
     không đè. Tra giờ của ngày nào thì lấy bản mới nhất có ngày áp dụng <= ngày đó.
     Bản đầu tiên để tu = '' nghĩa là "từ đầu tới giờ", để dữ liệu cũ không đổi gì. */
  banCa(ngay){
    const c = db.clinic || {};
    const nay = {chung: {sangVao: c.caSangVao || '07:00', sangRa: c.caSangRa || '12:00',
                         chieuVao: c.caChieuVao || '13:00', chieuRa: c.caChieuRa || '17:00'},
                 tuan: c.caTuan || {}};
    const ls = Array.isArray(c.caLS) ? c.caLS.filter(x => x && x.chung) : [];
    if (!ls.length || !ngay) return nay;
    const d = String(ngay).slice(0, 10);
    const hop = ls.filter(x => !x.tu || x.tu <= d).sort((a, b) => ((a.tu || '') < (b.tu || '') ? -1 : 1));
    /* Ngày nằm trước mọi bản ghi lịch sử: dùng bản xưa nhất, vì đó là giờ hồi đó */
    return hop.length ? hop[hop.length - 1] : ls[0];
  },
  gioCua(ngay){
    const b = this.banCa(ngay);
    const chung = b.chung;
    if (!ngay) return chung;
    const d = new Date(String(ngay).slice(0,10) + 'T00:00');
    if (isNaN(d)) return chung;
    const r = ((b.tuan || {})[String(d.getDay())]) || null;
    return r ? Object.assign({}, chung, r) : chung;
  },
  /* Ghi một mốc đổi giờ. Cùng ngày áp dụng thì thay bản cũ, không chồng hai bản. */
  datGio(tuNgay, chung, tuan){
    const c = db.clinic || (db.clinic = {});
    if (!Array.isArray(c.caLS)) c.caLS = [];
    /* Lần đầu: cất giờ đang dùng lại làm bản "từ đầu", kẻo ngày cũ bị tính theo giờ mới */
    if (!c.caLS.length) c.caLS.push({tu: '', chung: {sangVao: c.caSangVao, sangRa: c.caSangRa,
      chieuVao: c.caChieuVao, chieuRa: c.caChieuRa}, tuan: JSON.parse(JSON.stringify(c.caTuan || {}))});
    const tu = tuNgay || todayISO();
    c.caLS = c.caLS.filter(x => (x.tu || '') !== tu);
    c.caLS.push({tu, chung, tuan});
    c.caLS.sort((a, b) => ((a.tu || '') < (b.tu || '') ? -1 : 1));
    /* Cấu hình "hiện hành" vẫn giữ để giao diện đọc; nó là bản mới nhất */
    const cuoi = c.caLS[c.caLS.length - 1];
    Object.assign(c, {caSangVao: cuoi.chung.sangVao, caSangRa: cuoi.chung.sangRa,
                      caChieuVao: cuoi.chung.chieuVao, caChieuRa: cuoi.chung.chieuRa,
                      caTuan: cuoi.tuan});
  },
  moTaLS(){
    const ls = ((db.clinic || {}).caLS || []).filter(x => x && x.tu);
    if (!ls.length) return '';
    return ls.map(x => 'từ ' + fmtD(x.tu)).join(' · ');
  },
  ca(ngay){
    const g = this.gioCua(ngay);
    return [{ten:'Sáng',  s: hm2m(g.sangVao),  e: hm2m(g.sangRa)},
            {ten:'Chiều', s: hm2m(g.chieuVao), e: hm2m(g.chieuRa)}];
  },
  phutChuan(ngay){ return this.ca(ngay).reduce((s,c) => s + Math.max(0, c.e - c.s), 0); },
  moTaCa(ngay){ const c = this.ca(ngay); return `Sáng ${m2hm(c[0].s)}–${m2hm(c[0].e)} · Chiều ${m2hm(c[1].s)}–${m2hm(c[1].e)}`; },
  /* Mô tả cả tuần, gộp những ngày giống nhau cho gọn */
  moTaTuan(){
    const nhom = {};
    for (let i = 0; i < 7; i++) {
      const k = this.moTaCa(this.ngayCuaThu(i));
      (nhom[k] || (nhom[k] = [])).push(this.THU[i]);
    }
    return Object.entries(nhom).map(([gio, ds]) => ds.join(', ') + ': ' + gio).join(' · ');
  },
  /* Một ngày bất kỳ rơi đúng vào thứ cần xem — chỉ dùng để tra giờ, không dùng tính công */
  ngayCuaThu(thu){
    const d = new Date();
    /* Lấy ngày SẮP TỚI: lấy ngày đã qua thì ngay sau mốc đổi giờ, bảng Cài đặt hiện giờ cũ,
       bấm Lưu là giờ cũ đè lên mốc mới */
    d.setDate(d.getDate() + (thu - d.getDay() + 7) % 7);
    return isoOf(d);
  },

  /* Tính một ngày công: số phút làm thật, trễ bao lâu, về sớm bao lâu, làm buổi nào */
  tinh(log){
    const r = {phut:0, cong:0, tre:0, som:0, buoi:[], veTrua:false, dangLam:false};
    if (!log || !log.inAt) return r;
    const ca = this.ca(log.date), cho = +(db.clinic.treCho ?? 5);
    const vao = hm2m(log.inAt), ra = log.outAt ? hm2m(log.outAt) : null;
    /* Chưa chấm ra: hôm nay thì tạm tính tới lúc này, ngày cũ thì để trống chờ sửa tay */
    const het = ra != null ? ra : (log.date === todayISO() ? hm2m(nowHM()) : null);
    r.dangLam = ra == null;
    if (vao == null || het == null) return r;
    ca.forEach(c => {
      let a = Math.max(vao, c.s), b = Math.min(het, c.e);
      /* Đã tha trễ mấy phút thì cũng đừng trừ công mấy phút đó, kẻo tha mà vẫn phạt.
         Chỉ làm tròn khi đã chấm ra hẳn, đang làm dở thì tính thật tới lúc này. */
      if (ra != null) { if (vao <= c.s + cho) a = c.s; if (ra >= c.e - cho) b = c.e; }
      const p = b - a;
      if (p > 0) { r.phut += p; r.buoi.push(c.ten); }
    });
    const chuan = this.phutChuan(log.date);
    r.cong = chuan ? r.phut / chuan : 0;
    /* Đi trễ: tính theo buổi mà người đó bắt đầu làm */
    if (vao > ca[0].s + cho && vao < ca[0].e) r.tre = vao - ca[0].s;
    else if (vao > ca[1].s + cho && vao < ca[1].e) r.tre = vao - ca[1].s;
    if (ra != null) {
      /* Ra trong khoảng nghỉ trưa = về trưa, nghỉ buổi chiều — không coi là về sớm */
      if (ra >= ca[0].e - cho && ra <= ca[1].s + cho) r.veTrua = true;
      else if (ra < ca[0].e - cho) r.som = ca[0].e - ra;
      else if (ra > ca[1].s && ra < ca[1].e - cho) r.som = ca[1].e - ra;
      /* Về trễ = chấm ra sau giờ đóng cửa buổi chiều (quá mức tha). Chỉ để báo cáo,
         KHÔNG cộng vào công — công vẫn tính tới giờ đóng cửa như cũ. */
      if (ra > ca[1].e + cho) r.veTre = ra - ca[1].e;
    }
    return r;
  },

  /* ---------- Chấm ngoài mạng: chờ quản lý duyệt (v247) ---------- */
  canDuyet(net){
    return !!(db.clinic && ((db.clinic.wifiIp || '').trim() || this.toaDoPK())) && net !== 'clinic';
  },

  /* ---------- Chấm công theo vị trí điện thoại (v310) ----------
     Địa chỉ mạng hay đổi (modem khởi động lại, điện thoại tự nhảy sang 4G, VPN…) nên người
     đang đứng ở phòng khám vẫn bị báo ngoài mạng. Mạng khớp thì tính ngay như cũ; không khớp
     thì hỏi thêm vị trí, trong bán kính là tính công luôn, không thì mới chờ duyệt.
     Chỉ lưu KHOẢNG CÁCH và lý do của lượt chờ duyệt, KHÔNG lưu toạ độ của nhân viên. */
  SAI_TOI_DA: 150,                       /* sai số lớn hơn thế này (mét) coi như vị trí mờ */
  docToaDo(chuoi){
    const m = String(chuoi || '').trim().match(/^\(?\s*(-?\d+(?:\.\d+)?)\s*[,;\s]\s*(-?\d+(?:\.\d+)?)\s*\)?$/);
    if (!m) return null;
    const lat = +m[1], lng = +m[2];
    /* Trong lãnh thổ Việt Nam: chặn dán ngược hai số hoặc gõ thiếu */
    return (lat >= 8 && lat <= 24 && lng >= 102 && lng <= 118) ? {lat, lng} : null;
  },
  toaDoPK(){ return this.docToaDo(db.clinic && db.clinic.viTri); },
  banKinhPK(){ const b = +(db.clinic && db.clinic.banKinh); return b >= 30 ? b : 100; },
  cachNhau(a, b){
    const rad = x => x * Math.PI / 180;
    const x = Math.sin(rad(b.lat - a.lat) / 2) ** 2
      + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2;
    return 2 * 6371000 * Math.asin(Math.min(1, Math.sqrt(x)));
  },
  noiMet(m){ return m >= 1000 ? (Math.round(m / 100) / 10).toLocaleString('vi-VN') + ' km' : Math.round(m) + ' m'; },
  /* Lấy vị trí tốt nhất trong ~10 giây kể từ lần đọc đầu. du(mẫu) đúng thì dừng sớm.
     Thời gian người dùng đọc bảng hỏi quyền KHÔNG bị tính vào 10 giây đó. */
  docViTri(du){
    return new Promise(xong => {
      const geo = typeof navigator !== 'undefined' && navigator.geolocation;
      if (!geo) { xong({loi:'khong'}); return; }
      let tot = null, id = null, het = false, hen = null;
      const dung = kq => {
        if (het) return;
        het = true; clearTimeout(hen); clearTimeout(tran);
        if (id != null) geo.clearWatch(id);
        xong(kq);
      };
      const tran = setTimeout(() => dung(tot || {loi:'khong'}), 45000);
      id = geo.watchPosition(p => {
        const m = {lat: p.coords.latitude, lng: p.coords.longitude, sai: p.coords.accuracy};
        if (!tot) hen = setTimeout(() => dung(tot), 10000);
        if (!tot || m.sai < tot.sai) tot = m;
        if (du && du(m)) dung(m);
      }, e => dung(e && e.code === 1 ? {loi:'tuchoi'} : (tot || {loi:'khong'})),
      {enableHighAccuracy: true, maximumAge: 0, timeout: 15000});
      if (het && id != null) geo.clearWatch(id);
    });
  },
  async kiemViTri(){
    const pk = this.toaDoPK(), R = this.banKinhPK();
    const dat = v => v.sai <= this.SAI_TOI_DA && this.cachNhau(v, pk) <= R;
    const v = await this.docViTri(dat);
    if (v.loi) return {ok: false, ly: v.loi};
    if (dat(v)) return {ok: true};
    if (v.sai > this.SAI_TOI_DA) return {ok: false, ly: 'mo', sai: Math.round(v.sai)};
    return {ok: false, ly: 'xa', m: Math.round(this.cachNhau(v, pk) / 10) * 10};
  },
  /* Mạng trước, vị trí sau. Trả {net, vt}; vị trí đạt thì net = 'clinic' (tại phòng khám). */
  async xacMinh(log){
    const net = await this.checkNetwork();
    if (net === 'clinic' || !this.toaDoPK() || (log && log.coSoKia)) return {net};
    App.toast('Đang kiểm tra vị trí… nếu điện thoại hỏi thì bấm Cho phép');
    const vt = await this.kiemViTri();
    return vt.ok ? {net: 'clinic'} : {net, vt};
  },
  noiLyDo(vt){
    if (!vt) return '';
    return vt.ly === 'xa' ? 'cách phòng khám khoảng ' + this.noiMet(vt.m)
      : vt.ly === 'mo' ? 'vị trí không đủ rõ (sai số ' + this.noiMet(vt.sai) + ')'
      : vt.ly === 'tuchoi' ? 'chưa cho phép xem vị trí' : 'không lấy được vị trí';
  },
  meoViTri(vt){
    return vt.ly === 'tuchoi' ? `<b>Bật quyền vị trí:</b><br>
        • iPhone: Cài đặt → Quyền riêng tư &amp; Bảo mật → Dịch vụ định vị → bật, rồi chọn Safari (hoặc trình duyệt đang dùng) → <b>Khi dùng ứng dụng</b>.<br>
        • Android: bật Vị trí của máy, rồi trong trình duyệt bấm biểu tượng bên trái địa chỉ trang → Quyền → Vị trí → <b>Cho phép</b>.`
      : vt.ly === 'mo' ? `Bật <b>Vị trí chính xác</b> cho trình duyệt trong cài đặt điện thoại, bật WiFi, đứng gần cửa rồi thử lại.`
      : vt.ly === 'khong' ? `Kiểm tra điện thoại đã bật Vị trí (GPS) chưa, đứng gần cửa rồi thử lại.`
      : `Nếu bạn đang đứng ở phòng khám, ra gần cửa rồi thử lại.`;
  },
  /* Bấm nhầm quyền hoặc vị trí mờ thì thử lại ngay lượt đang chờ. KHÔNG dùng lại nút chấm
     công cho việc này: đang chờ giờ vào mà bấm nút đó là thành ra ca. */
  async thuLaiViTri(staffId, loai){
    if (this.dangCham) return;
    this.dangCham = true;
    try {
      const date = todayISO(), kq = await this.xacMinh(null);
      const st = staffById(staffId), log = this.logOf(staffId, date), c = this.choCua(log, loai);
      if (!st || !c) { App.closeModal(); App.render(); return; }
      if (kq.net === 'clinic') {
        /* Quá 5 phút thì lấy giờ hiện tại, kẻo bấm từ nhà rồi tới nơi mới xác nhận giờ cũ */
        const g = Date.now() - Date.parse(c.luc) <= 5 * 60000 ? c.gio : nowHM();
        if (loai === 'vao') { log.inAt = g; log.net = 'clinic'; } else { log.outAt = g; log.netOut = 'clinic'; }
        log.cho = log.cho.filter(x => x !== c);
        if (!log.cho.length) delete log.cho;
        App.closeModal();
        App.toast(st.name + (loai === 'vao' ? ' — vào ca ' : ' — ra ca ') + g + ' ✓');
      } else {
        if (kq.vt) c.vt = kq.vt;
        this.baoNgoaiMang(st, log, c.gio, c);
        App.toast('Vẫn chưa xác nhận được — giờ này chờ quản lý duyệt');
      }
      save(); App.render();
      if (Cloud.configured() && Cloud.loggedIn()) {
        try { await Cloud.pushAtt([log]); } catch(e){ App.toast('Đã lưu trên máy, chưa gửi lên đám mây được'); }
      }
    } finally { this.dangCham = false; }
  },
  /* Nút trong Cài đặt: chỉ ĐIỀN vào ô, bấm Lưu mới ghi */
  async layViTriPK(){
    App.toast('Đang lấy vị trí, đứng yên khoảng 10 giây…');
    const v = await this.docViTri(m => m.sai <= 10);
    if (v.loi) {
      App.toast(v.loi === 'tuchoi' ? 'Trình duyệt chưa được phép xem vị trí — bật quyền Vị trí rồi bấm lại'
        : 'Không lấy được vị trí, thử lại bằng điện thoại');
      return;
    }
    if (v.sai > 60) {
      App.toast('Vị trí chưa đủ rõ (sai số ' + this.noiMet(v.sai) + ') — dùng điện thoại, đứng gần cửa rồi bấm lại');
      return;
    }
    document.querySelectorAll('input[name="viTri"]').forEach(el => { el.value = v.lat.toFixed(6) + ', ' + v.lng.toFixed(6); });
    App.toast('Đã điền vị trí (sai số ' + this.noiMet(v.sai) + ') — bấm Lưu để ghi nhận');
  },

  choCua(log, loai){ return ((log && log.cho) || []).find(x => x.loai === loai) || null; },
  daVao(log){ return !!(log && (log.inAt || this.choCua(log, 'vao'))); },
  daRa(log){ return !!(log && (log.outAt || this.choCua(log, 'ra'))); },
  /* Giờ để hiện cho người xem: giờ đã duyệt, kèm giờ đang chờ nếu có */
  gioHien(log, loai){
    const da = log ? (loai === 'vao' ? log.inAt : log.outAt) : '';
    const c = this.choCua(log, loai);
    return (da ? h(da) : (c ? '' : '—'))
      + (c ? (da ? ' ' : '') + '<span class="pill warn" title="Chưa xác nhận được là chấm tại phòng khám">' + h(c.gio) + ' chờ duyệt</span>' : '');
  },
  tatCaCho(){
    const ra = [];
    (db.attLog || []).filter(l => !laDemo(staffById(l.staffId))).forEach(l => (l.cho || []).forEach(c => ra.push({l, c})));
    return ra.sort((a, b) => (a.l.date + a.c.gio < b.l.date + b.c.gio ? 1 : -1));
  },
  async duyet(staffId, date, loai, ok){
    if (!Nghi.laQL()) { App.toast('Chỉ quản lý mới duyệt được'); return; }
    const log = this.logOf(staffId, date), c = this.choCua(log, loai);
    if (!c) return;
    const ten = (staffById(staffId) || {}).name || '';
    const viec = (loai === 'vao' ? 'giờ vào ' : 'giờ ra ') + c.gio;
    if (!ok && !confirm('Không duyệt ' + viec + ' ngày ' + fmtD(date) + ' của ' + ten + '?'
      + (loai === 'ra' && !log.outAt ? '\n\nNgày này sẽ chưa có giờ ra, cần bấm Sửa để nhập giờ đúng.' : ''))) return;
    if (ok) { if (loai === 'vao') log.inAt = c.gio; else { log.outAt = c.gio; log.netOut = c.net; } }
    const nguoi = (Att.myStaff() || {}).name || Cloud.who() || 'quản lý';
    log.note = ((log.note ? log.note + ' · ' : '') + (ok ? 'Duyệt ' : 'Không duyệt ') + viec
      + ' (chấm ngoài mạng) — ' + nguoi).slice(0, 500);
    log.cho = log.cho.filter(x => x !== c);
    if (!log.cho.length) delete log.cho;
    if (typeof CV !== 'undefined') CV.bao(staffId, 'chamcong', 'Chấm công ' + viec + ' ngày ' + fmtD(date)
      + (ok ? ' đã được DUYỆT.' : ' KHÔNG được duyệt.'), date);
    save(); App.render(); App.toast(ok ? 'Đã duyệt ✓' : 'Đã bỏ giờ chấm ngoài mạng');
    if (Cloud.configured() && Cloud.loggedIn()) {
      try { await Cloud.pushAtt([log]); } catch(e){ App.toast('Đã lưu trên máy, chưa gửi lên đám mây được'); }
    }
  },
  choDuyetHTML(){
    if (!Nghi.laQL()) return '';
    const ds = this.tatCaCho();
    if (!ds.length) return '';
    return `<div class="card mb" id="theChoDuyetCong"><div class="card-h"><h2>Chấm công chờ duyệt (${ds.length})</h2>
      <span class="hint">không xác nhận được là chấm tại phòng khám — chưa tính công cho tới khi duyệt</span></div>
      <div class="tbl-wrap"><table style="min-width:620px">
      <thead><tr><th></th><th>Nhân viên</th><th>Ngày</th><th>Loại</th><th>Giờ chấm</th><th>Lý do</th></tr></thead><tbody>
      ${ds.map(({l, c}) => `<tr id="cc-${h(l.staffId)}-${h(l.date)}">
        <td style="white-space:nowrap"><button class="btn small primary" onclick="Att.duyet('${l.staffId}','${l.date}','${c.loai}',true)">Duyệt</button>
          <button class="btn small" onclick="Att.duyet('${l.staffId}','${l.date}','${c.loai}',false)">Không duyệt</button></td>
        <td><b>${h((staffById(l.staffId) || {}).name || '—')}</b></td>
        <td class="num">${fmtD(l.date)}</td>
        <td>${c.loai === 'vao' ? 'Vào ca' : (l.outAt ? 'Cập nhật giờ ra (đang là ' + h(l.outAt) + ')' : 'Ra ca')}</td>
        <td class="num"><b>${h(c.gio)}</b></td>
        <td>${c.net === 'outside' ? '<span class="pill danger">Ngoài mạng phòng khám</span>' : '<span class="pill mutedp">Không xác định được mạng</span>'}
          ${c.vt ? `<div class="sub-line">${h(Att.noiLyDo(c.vt))}</div>` : ''}</td></tr>`).join('')}
      </tbody></table></div></div>`;
  },

  /* Quét được mã → vào ca, quét lần nữa → ra ca */
  async record(staffId, viaQR){
    /* Hỏi vị trí có thể mất cả chục giây: bấm hai lần thì lượt sau thành "ra ca" */
    if (this.dangCham) { App.toast('Đang chấm công, đợi chút…'); return; }
    this.dangCham = true;
    try { await this.ghiCham(staffId, viaQR); } finally { this.dangCham = false; }
  },
  async ghiCham(staffId, viaQR){
    const st = staffById(staffId);
    if (!st) { App.toast('Mã QR không thuộc nhân viên nào của phòng khám'); return; }
    if (!db.attLog) db.attLog = [];
    const date = todayISO(), t = nowHM();
    const {net, vt} = await this.xacMinh(this.logOf(staffId, date));
    /* Lấy log SAU khi chờ: đồng bộ có thể đã thay cả attLog trong lúc hỏi vị trí */
    if (!db.attLog) db.attLog = [];
    let log = this.logOf(staffId, date);
    /* Chấm ngoài wifi phòng khám (5G, wifi nhà…) thì KHÔNG ghi thẳng vào giờ công: giờ đó
       nằm chờ trong log.cho tới khi quản lý duyệt. Trước v247 app chỉ gắn nhãn "ngoài mạng"
       rồi vẫn tính công, còn bấm "Cập nhật giờ ra" thì không kiểm mạng gì cả — ở nhà bấm
       bằng 5G vẫn được tính tới giờ đó.
       Không hỏi được IP (mạng chập chờn, tắt mạng) cũng phải chờ duyệt, kẻo tắt mạng là lách.
       Chưa đặt IP phòng khám thì không có gì để đối chiếu, giữ như cũ. */
    /* Ngày lễ tân đã đánh dấu công tác chi nhánh kia thì mạng lạ là đương nhiên: ghi thẳng */
    const choDuyet = this.canDuyet(net) && !(log && log.coSoKia);
    const ghiCho = loai => {
      log.cho = (log.cho || []).filter(x => x.loai !== loai);
      log.cho.push(Object.assign({loai, gio: t, net, luc: new Date().toISOString()}, vt ? {vt} : {}));
    };
    const duoi = choDuyet ? ' — ' + (vt ? this.noiLyDo(vt) : 'ngoài mạng phòng khám') + ', chờ quản lý duyệt' : '';
    if (!log) {
      log = {id:uid(), staffId, date, inAt: choDuyet ? '' : t, outAt:'', net, viaQR:!!viaQR};
      db.attLog.push(log);
      if (choDuyet) ghiCho('vao');
      App.toast(st.name + ' — vào ca ' + t + duoi);
    } else if (!this.daRa(log)) {
      if (choDuyet) ghiCho('ra'); else { log.outAt = t; log.netOut = net; }
      App.toast(st.name + ' — ra ca ' + t + duoi);
    } else {
      if (choDuyet) ghiCho('ra');
      else { log.outAt = t; log.netOut = net; log.cho = (log.cho || []).filter(x => x.loai !== 'ra'); }
      App.toast(st.name + ' — cập nhật giờ ra ' + t + duoi);
    }
    /* Chấm công từ mạng lạ: không chặn (hôm mạng phòng khám trục trặc thì cả phòng
       không ai chấm được), nhưng nói thẳng là không hợp lệ, báo quản lý, và giờ đó
       chờ quản lý duyệt mới tính công (v247). */
    if (choDuyet) this.baoNgoaiMang(st, log, t, log.cho[log.cho.length - 1]);
    if (log.cho && !log.cho.length) delete log.cho;
    save(); App.render();
    if (Cloud.configured() && Cloud.loggedIn()) {
      try { await Cloud.pushAtt([log]); } catch(e){ App.toast('Đã lưu trên máy, chưa gửi lên đám mây được'); }
    }
  },

  /* ---------- Nhân viên tự quét mã QR của phòng khám ---------- */
  /* Mã QR phòng khám mang luôn khóa kết nối, để điện thoại nhân viên quét phát là
     tự nối vào phòng khám rồi mở thẳng màn hình chấm công. */
  cfgPayload(){
    if (!Cloud.configured()) return '';
    return btoa(unescape(encodeURIComponent(JSON.stringify({u: Cloud.cfg.url, k: Cloud.cfg.key}))));
  },
  clinicUrl(){
    const p = this.cfgPayload();
    return location.origin + location.pathname + '#cc' + (p ? '=' + p : '');
  },
  clinicQR(){
    App.modal('Mã QR chấm công của phòng khám', `
      <div style="text-align:center">
        <div style="display:inline-block;padding:10px;background:#fff;border-radius:12px;border:1px solid var(--line)">${QR.svg(Att.clinicUrl(), 240)}</div>
        <div style="margin-top:10px;font-weight:700">${h(db.clinic.name)}</div>
        <div class="sub-line">Dán mã này ở cửa hoặc quầy lễ tân</div>
      </div>
      <div class="note-block" style="margin-top:12px">Nhân viên đến phòng khám, mở camera điện thoại quét mã này
        → phần mềm mở ra màn hình chấm công, đăng nhập một lần là xong. Những lần sau chỉ quét và bấm.</div>
      <div class="form-actions">
        <button type="button" class="btn" onclick="App.closeModal()">Đóng</button>
        <button type="button" class="btn primary" onclick="Att.printClinicQR()">${IC.print} In mã</button></div>`);
  },
  printClinicQR(){
    App.print(`<div style="text-align:center">
      <h1>CHẤM CÔNG</h1>
      <p style="margin:2px 0"><b>${h(db.clinic.name)}</b><br>${h(db.clinic.addr)}</p>
      <div style="margin:16px auto">${QR.svg(Att.clinicUrl(), 260)}</div>
      <p style="font-size:13px">Quét mã → bấm chấm công (điện thoại hỏi vị trí thì bấm Cho phép)</p></div>`);
  },

  /* Thẻ chấm công ngay trên Tổng quan — để nhân viên khỏi phải quét mã QR mỗi ngày.
     Chỉ hiện khi đã đăng nhập và nhận ra là nhân viên nào. */
  myCardHTML(){
    const st = this.myStaff();
    if (!st) return '';
    const T = todayISO(), l = this.logOf(st.id, T);
    const t = this.tinh(l);
    const nut = !this.daVao(l) ? 'Chấm công vào ca' : (!this.daRa(l) ? 'Chấm công ra ca' : 'Cập nhật giờ ra');
    return `<div class="card mb"><div class="card-b" style="display:flex;align-items:center;gap:14px;flex-wrap:wrap">
      <div style="flex:1;min-width:180px">
        <div class="sub-line">Chấm công hôm nay · ${h(st.name)} · ${h(this.moTaCa(todayISO()))}</div>
        <div style="display:flex;gap:18px;margin-top:4px;flex-wrap:wrap;align-items:center">
          <div><span class="sub-line">Vào</span> <b class="num" style="font-size:16px">${this.gioHien(l,'vao')}</b>
            ${t.tre?'<span class="pill warn">trễ '+gioPhut(t.tre)+'</span>':''}</div>
          <div><span class="sub-line">Ra</span> <b class="num" style="font-size:16px">${this.gioHien(l,'ra')}</b>
            ${t.veTrua?'<span class="pill mutedp">về trưa</span>':''}${t.som?'<span class="pill warn">về sớm '+gioPhut(t.som)+'</span>':''}</div>
          ${l&&l.inAt?`<div><span class="sub-line">Làm được</span> <b class="num" style="font-size:16px">${gioPhut(t.phut)}</b>
            ${t.dangLam?'<span class="pill info">đang tính</span>':''}</div>`:''}
        </div>
      </div>
      <button class="btn primary" onclick="Att.selfCheck('${st.id}')">${nut}</button>
    </div></div>`;
  },

  /* Màn hình riêng khi mở app từ mã QR của phòng khám */
  /* Tìm nhân viên ứng với tài khoản đang đăng nhập.
     Bỏ qua hoa/thường và khoảng trắng thừa. Người đã nghỉ thì không nhận. */
  matchStaff(){
    const email = (Cloud.who() || '').trim().toLowerCase();
    if (!email) return null;
    return db.staff.find(s => (s.email || '').trim().toLowerCase() === email) || null;
  },
  myStaff(){
    const s = this.matchStaff();
    return (s && s.active === false) ? null : s;
  },
  checkinScreen(){
    const T = todayISO();
    let body;
    if (!Cloud.configured()) {
      body = `<div class="note-block">Phòng khám chưa bật cơ sở dữ liệu chung nên chưa tự chấm công được.
        Quản lý vào <b>Nhân sự → Chấm công → Cài đặt → Cấu hình kết nối</b> để bật.</div>`;
    } else if (!Cloud.loggedIn()) {
      body = `<div class="note-block">Đăng nhập một lần để phần mềm biết bạn là ai. Sau đó bấm nút là chấm công được.</div>
        <div class="form-actions"><button class="btn primary" onclick="Att.loginForm()">Đăng nhập</button></div>`;
    } else {
      const st = this.myStaff();
      const locked = this.matchStaff();
      if (!st && locked) {
        body = `<div class="note-block" style="background:var(--danger-soft);color:var(--danger)">
          Tài khoản của <b>${h(locked.name)}</b> đã bị khóa truy cập. Liên hệ quản lý nếu đây là nhầm lẫn.</div>
          <div class="form-actions"><button class="btn" onclick="Att.logout()">Đăng xuất</button></div>`;
      } else if (!st) {
        const dangLam = db.staff.filter(x => x.active !== false && !laDemo(x));
        const ds = dangLam.map(x => (x.email || '(chưa gắn email)') + ' — ' + x.name).join('<br>');
        body = `<div class="note-block" style="background:var(--danger-soft);color:var(--danger)">
          Tài khoản <b>${h(Cloud.who())}</b> chưa khớp với nhân viên nào trên máy này.</div>
          <div class="card mb"><div class="card-b">
            <div class="sub-line">Bạn đang đăng nhập bằng</div><b>${h(Cloud.who())}</b>
            <div class="sub-line" style="margin-top:10px">Email đã gắn trong danh sách nhân viên (${dangLam.length} người)</div>
            <div style="font-size:12.5px;margin-top:4px">${ds || '<i>máy này chưa có danh sách nhân viên — bấm Tải lại</i>'}</div>
          </div></div>
          <div class="note-block">Thường là do máy này chưa tải danh sách nhân viên về. Bấm <b>Tải lại</b> trước.
            Nếu tải xong vẫn không khớp, nhờ quản lý vào <b>Nhân sự → Bảng lương → Sửa</b> điền đúng email này.</div>
          <div class="form-actions">
            <button class="btn primary" onclick="Att.reloadStaff()">Tải lại</button>
            <span class="spacer"></span>
            <button class="btn" onclick="Att.logout()">Đăng xuất</button></div>`;
      } else {
        const l = this.logOf(st.id, T);
        const next = !this.daVao(l) ? 'Chấm công vào ca' : (!this.daRa(l) ? 'Chấm công ra ca' : 'Cập nhật giờ ra');
        body = `
          <div class="card mb"><div class="card-b" style="text-align:center">
            <div class="avatar" style="width:56px;height:56px;font-size:20px;margin:0 auto 8px">${h(st.name.split(' ').slice(-1)[0].slice(0,2))}</div>
            <div style="font-size:17px;font-weight:700">${h(st.name)}</div>
            <div class="sub-line">${h(st.role)} · ${fmtD(T)}</div>
            <div style="margin-top:12px;display:flex;gap:18px;justify-content:center">
              <div><div class="sub-line">Giờ vào</div><div class="num" style="font-size:20px;font-weight:700">${Att.gioHien(l,'vao')}</div></div>
              <div><div class="sub-line">Giờ ra</div><div class="num" style="font-size:20px;font-weight:700">${Att.gioHien(l,'ra')}</div></div>
              <div><div class="sub-line">Làm được</div><div class="num" style="font-size:20px;font-weight:700">${gioPhut(Att.tinh(l).phut)}</div></div>
            </div>
            <div class="sub-line" style="margin-top:8px">${h(Att.moTaCa(todayISO()))} · nghỉ trưa không tính công</div>
            ${l&&l.cho&&l.cho.length?'<div class="note-block warn-block" style="margin-top:10px">Có giờ chưa xác nhận được là chấm tại phòng khám — chỉ tính công sau khi quản lý duyệt.</div>'
              : (l&&l.net==='outside'?'<div class="pill danger" style="margin-top:10px">Chấm ngoài mạng phòng khám</div>':'')}
          </div></div>
          <button class="btn primary" style="width:100%;justify-content:center;padding:14px" onclick="Att.selfCheck('${st.id}')">${next}</button>
          <div class="form-actions" style="margin-top:14px">
            <button class="btn small" onclick="Att.sync()">Tải lại</button>
            <span class="spacer"></span>
            <button class="btn small" onclick="Att.logout()">Đăng xuất</button>
            <button class="btn small" onclick="location.hash='';location.reload()">Vào phần mềm</button></div>`;
      }
    }
    return `<div style="max-width:420px;margin:0 auto">
      <div class="page-head"><h1>Chấm công</h1><div class="sub">${h(db.clinic.name)} · ${h(db.clinic.addr)}</div></div>
      ${body}</div>`;
  },
  async reloadStaff(){
    App.toast('Đang tải danh sách nhân viên…');
    await Sync.run(true);
    App.render();
    const st = this.myStaff();
    App.toast(st ? 'Đã nhận ra bạn: ' + st.name : 'Vẫn chưa khớp — nhờ quản lý kiểm tra email');
  },
  async selfCheck(staffId){
    await this.record(staffId, true);
    if (Cloud.loggedIn()) {
      const T = todayISO(), l = this.logOf(staffId, T);
      try { await Cloud.pushAtt([l]); } catch(e){ App.toast('Đã lưu trên máy, chưa gửi lên được: ' + e.message); }
    }
    App.render();
  },

  /* Báo một lần cho mỗi người mỗi ngày — quét vào rồi quét ra là hai lần, bắn hai
     thông báo giống nhau thì quản lý đọc vài hôm là bỏ qua hết. */
  baoNgoaiMang(st, log, gio, c){
    const vt = c && c.vt;
    const kia = typeof chiNhanhKia === 'function' ? chiNhanhKia() : 'chi nhánh kia';
    /* Hiện hẳn một hộp, không dùng toast: toast trôi mất sau vài giây, người vừa quét
       không kịp đọc rồi tưởng chấm công bình thường. */
    App.modal('⚠ Chấm công không hợp lệ', `
      <div class="note-block" style="border-color:var(--danger)">
        <b>${h(st.name)}</b> vừa chấm công lúc <b>${h(gio)}</b> nhưng
        <b>không phải từ mạng của phòng khám</b>${vt ? ', và <b>' + h(this.noiLyDo(vt)) + '</b>' : ''}.<br><br>
        Giờ này <b>chờ quản lý duyệt</b>, chưa duyệt thì <b>chưa tính công</b>. Quản lý đã nhận thông báo.
      </div>
      ${vt ? `<div class="note-block">${this.meoViTri(vt)}</div>` : ''}
      <div class="combo-hint">Nếu hôm nay bạn làm ở <b>${h(kia)}</b> thì nhờ lễ tân vào
        <b>Nhân sự → Chấm công</b> bấm nút <b>${h(kia)}</b> ở dòng của bạn — ngày đó sẽ hết báo lỗi.<br>
        ${vt ? '' : `Nếu bạn đang ở phòng khám mà vẫn báo thế này thì mạng phòng khám vừa đổi địa chỉ:
        quản lý vào <b>Cài đặt → Địa chỉ mạng phòng khám</b> đặt lại.`}</div>
      <div class="form-actions">${vt ? `<button class="btn" onclick="Att.thuLaiViTri('${st.id}','${c.loai}')">Thử lại vị trí</button><span class="spacer"></span>` : ''}
        <button class="btn primary" onclick="App.closeModal()">Đã hiểu</button></div>`);
    if (log.daBaoNgoai) return;
    log.daBaoNgoai = 1;
    if (typeof CV !== 'undefined' && CV.baoQuanLy) {
      CV.baoQuanLy('chamcong', st.name + ' chấm công lúc ' + gio + ' ngày ' + fmtD(log.date)
        + ' KHÔNG phải từ mạng phòng khám' + (vt ? ' (' + this.noiLyDo(vt) + ')' : '') + ' — giờ này chờ duyệt, chưa tính công. Vào Nhân sự → Chấm công'
        + ' để Duyệt / Không duyệt. Nếu hôm nay bạn ấy công tác ở ' + kia
        + ' thì bấm thêm nút "' + kia + '" cho dòng của bạn ấy.', log.date);
    }
  },

  /* Không đọc được tên wifi từ trình duyệt — đối chiếu địa chỉ mạng công cộng thay thế */
  async checkNetwork(){
    const want = (db.clinic && db.clinic.wifiIp || '').trim();
    if (!want) return 'unknown';
    try {
      const ctrl = new AbortController();
      setTimeout(() => ctrl.abort(), 4000);
      const r = await fetch('https://api.ipify.org?format=json', {signal: ctrl.signal});
      const j = await r.json();
      return j.ip === want ? 'clinic' : 'outside';
    } catch(e){ return 'unknown'; }
  },

  /* Lưu địa chỉ mạng hiện tại làm mạng phòng khám */
  async saveClinicIp(){
    App.toast('Đang lấy địa chỉ mạng…');
    try {
      const r = await fetch('https://api.ipify.org?format=json');
      const j = await r.json();
      db.clinic.wifiIp = j.ip; save(); App.render();
      /* Nút này nằm TRONG hộp Cài đặt: phải điền IP vào ô đang mở, không thì bấm
         "Lưu" lấy ô còn trống ghi đè xoá mất IP vừa lấy (lỗi 03/12/2026). */
      document.querySelectorAll('input[name="wifiIp"]').forEach(el => { el.value = j.ip; });
      App.toast('Đã ghi nhận mạng phòng khám: ' + j.ip);
    } catch(e){ App.toast('Không lấy được địa chỉ mạng (máy đang offline?)'); }
  },

  /* Máy chấm công: bật camera quét mã nhân viên */
  scanner(){
    App.modal('Máy chấm công — quét mã QR', `
      <div id="scanWrap">
        <video id="scanVid" playsinline muted style="width:100%;border-radius:10px;background:#000;aspect-ratio:4/3;object-fit:cover"></video>
        <div id="scanMsg" class="note-block" style="margin-top:10px">Đang mở camera…</div>
      </div>
      <div class="f" style="margin-top:12px"><label>Hoặc nhập mã nhân viên bằng tay</label>
        <select id="scanManual">${db.staff.filter(s=>s.active!==false&&!laDemo(s)).map(s=>`<option value="${s.id}">${h(s.name)}</option>`).join('')}</select></div>
      <div class="form-actions">
        <button type="button" class="btn" onclick="Att.stopScan();App.closeModal()">Đóng</button>
        <button type="button" class="btn primary" onclick="Att.record(document.getElementById('scanManual').value,false)">Chấm công thủ công</button>
      </div>`);
    this.startScan();
  },
  async startScan(){
    const msg = () => document.getElementById('scanMsg');
    if (!('BarcodeDetector' in window)) {
      const el = msg(); if (el) el.innerHTML = 'Trình duyệt này chưa hỗ trợ quét mã QR. Hãy dùng <b>Chrome trên Android</b> hoặc <b>Safari trên iPhone (iOS 17 trở lên)</b>, hoặc chấm công thủ công bên dưới.';
      const v = document.getElementById('scanVid'); if (v) v.style.display = 'none';
      return;
    }
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}});
      const v = document.getElementById('scanVid');
      if (!v) { this.stopScan(); return; }
      v.srcObject = this.stream; await v.play();
      const el = msg(); if (el) el.textContent = 'Đưa mã QR của nhân viên vào khung hình.';
      const det = new BarcodeDetector({formats:['qr_code']});
      let busy = false;
      this.timer = setInterval(async () => {
        if (busy || !document.getElementById('scanVid')) return;
        busy = true;
        try {
          const codes = await det.detect(v);
          if (codes.length) {
            const raw = codes[0].rawValue || '';
            if (raw.startsWith(QR_PREFIX)) {
              this.stopScan();
              /* Đóng khung quét TRƯỚC, kẻo đóng luôn hộp cảnh báo của lượt chấm */
              App.closeModal();
              await this.record(raw.slice(QR_PREFIX.length), true);
            } else { const e2 = msg(); if (e2) e2.textContent = 'Mã này không phải mã chấm công của phòng khám.'; }
          }
        } catch(e){}
        busy = false;
      }, 400);
    } catch(e){
      const el = msg(); if (el) el.textContent = 'Không mở được camera: ' + e.message + '. Hãy cho phép quyền camera, hoặc chấm công thủ công bên dưới.';
    }
  },
  stopScan(){
    if (this.timer) { clearInterval(this.timer); this.timer = null; }
    if (this.stream) { this.stream.getTracks().forEach(t => t.stop()); this.stream = null; }
  },

  /* Mã QR cá nhân — in ra thẻ hoặc để nhân viên lưu trong máy */
  showCard(staffId){
    const st = staffById(staffId);
    App.modal('Mã QR chấm công — ' + st.name, `
      <div style="text-align:center">
        <div style="display:inline-block;padding:10px;background:#fff;border-radius:12px;border:1px solid var(--line)">${QR.svg(QR_PREFIX + st.id, 230)}</div>
        <div style="margin-top:10px;font-weight:700">${h(st.name)}</div>
        <div class="sub-line">${h(st.role)} · ${h(db.clinic.name)}</div>
      </div>
      <div class="note-block" style="margin-top:12px">In mã này dán lên thẻ nhân viên, hoặc chụp màn hình để trong điện thoại. Đưa mã vào máy chấm công ở quầy để ghi giờ vào/ra.</div>
      <div class="form-actions">
        <button type="button" class="btn" onclick="App.closeModal()">Đóng</button>
        <button type="button" class="btn primary" onclick="Att.printCard('${st.id}')">${IC.print} In thẻ</button></div>`);
  },
  printCard(staffId){
    const st = staffById(staffId);
    App.print(`<div style="text-align:center">
      <h1>THẺ CHẤM CÔNG</h1>
      <p style="margin:2px 0"><b>${h(db.clinic.name)}</b><br>${h(db.clinic.addr)}</p>
      <div style="margin:14px auto">${QR.svg(QR_PREFIX + st.id, 240)}</div>
      <p style="font-size:15px;margin:2px 0"><b>${h(st.name)}</b></p>
      <p style="margin:2px 0">${h(st.role)}</p></div>`);
  },

  /* Sửa tay một dòng công */
  /* ---------- Công tác ở chi nhánh kia ----------
     Hôm nào nhân viên sang làm ở chi nhánh bên kia thì họ không quét được mã QR của
     phòng khám này, và nếu có chấm thì mạng lại là "ngoài phòng khám" — nhìn vào
     tưởng trốn việc. Lễ tân bấm một nút đánh dấu, ngày đó tính là đi làm bình thường.

     Lưu cờ trên chính dòng chấm công của ngày đó; chưa có dòng nào thì tạo luôn, vì
     người đang ở chi nhánh kia thì không có gì để tạo nó cả. */
  congTacKia(staffId, date){
    if (!db.attLog) db.attLog = [];
    let log = this.logOf(staffId, date);
    const ten = typeof chiNhanhKia === 'function' ? chiNhanhKia() : 'chi nhánh kia';
    if (log && log.coSoKia) {
      if (!confirm('Bỏ đánh dấu công tác ' + ten + ' của ' + (staffById(staffId)||{}).name
                 + ' ngày ' + fmtD(date) + '?')) return;
      delete log.coSoKia; log._up = Date.now();
      save(); App.render(); App.toast('Đã bỏ đánh dấu');
      return;
    }
    if (!log) { log = {id: uid(), staffId, date, net: 'unknown', viaQR: false}; db.attLog.push(log); }
    log.coSoKia = 1; log._up = Date.now();
    save(); App.render();
    App.toast('Đã đánh dấu ' + (staffById(staffId)||{}).name + ' công tác ' + ten + ' ngày ' + fmtD(date) + ' ✓');
  },

  editForm(staffId, date){
    const log = this.logOf(staffId, date) || {inAt:'', outAt:''};
    const st = staffById(staffId);
    App.modal('Sửa công — ' + st.name + ' · ' + fmtD(date), `
    <form class="form-grid" onsubmit="Att.editSave(event,'${staffId}','${date}')">
      <div class="f"><label>Giờ vào</label><input type="time" name="inAt" value="${h(log.inAt||'')}"></div>
      <div class="f"><label>Giờ ra</label><input type="time" name="outAt" value="${h(log.outAt||'')}"></div>
      <div class="check-row full"><label><input type="checkbox" name="coSoKia"${log.coSoKia?' checked':''}>
        Hôm này làm ở <b>${h(typeof chiNhanhKia === 'function' ? chiNhanhKia() : 'chi nhánh kia')}</b></label></div>
      <div class="f full"><label>Ghi chú</label><input name="note" value="${h(log.note||'')}" placeholder="Vd: xin về sớm, đi công tác…"></div>
      <div class="form-actions full">
        ${this.logOf(staffId,date)?`<button type="button" class="btn danger" onclick="Att.del('${staffId}','${date}')">Xóa dòng công</button><span class="spacer"></span>`:''}
        <button type="button" class="btn" onclick="App.closeModal()">Hủy</button><button class="btn primary">Lưu</button></div>
    </form>`);
  },
  editSave(ev, staffId, date){
    ev.preventDefault();
    const d = Object.fromEntries(new FormData(ev.target).entries());
    if (!db.attLog) db.attLog = [];
    let log = this.logOf(staffId, date);
    if (!log) { log = {id:uid(), staffId, date, net:'unknown', viaQR:false}; db.attLog.push(log); }
    /* Quản lý tự gõ lại giờ nào thì giờ chấm ngoài mạng đang chờ của mục đó coi như đã xử lý */
    const doiVao = (d.inAt || '') !== (log.inAt || ''), doiRa = (d.outAt || '') !== (log.outAt || '');
    Object.assign(log, {inAt:d.inAt, outAt:d.outAt, note:d.note});
    if (d.coSoKia) log.coSoKia = 1; else delete log.coSoKia;
    if (log.cho) {
      log.cho = log.cho.filter(x => !((x.loai === 'vao' && doiVao) || (x.loai === 'ra' && doiRa)));
      if (!log.cho.length) delete log.cho;
    }
    log._up = Date.now();
    save(); App.closeModal(); App.render(); App.toast('Đã lưu công ✓');
  },
  del(staffId, date){
    if (!confirm('Xóa dòng chấm công này?')) return;
    db.attLog = (db.attLog||[]).filter(x => !(x.staffId===staffId && x.date===date));
    save(); App.closeModal(); App.render(); App.toast('Đã xóa');
  },

  /* Tổng hợp tháng từ nhật ký quét — dùng cho bảng lương */
  summary(staffId, month){
    const logs = (db.attLog||[]).filter(x => x.staffId===staffId && monthOf(x.date)===month);
    let days = 0, late = 0, outside = 0, phut = 0, cong = 0, veTrua = 0, som = 0, phutTre = 0, kia = 0, veTre = 0, phutVeTre = 0, trePhep = 0, somPhep = 0, phutSom = 0, loi = 0;
    logs.forEach(l => {
      if (!l.inAt) return;
      days++;
      /* Ngày đã đánh dấu công tác chi nhánh kia thì mạng lạ là chuyện đương nhiên,
         đừng đếm vào cột cảnh báo "ngoài mạng phòng khám". */
      if (l.net === 'outside' && !l.coSoKia) outside++;
      if (l.coSoKia) kia++;
      const t = Att.tinh(l);
      phut += t.phut; cong += t.cong;
      if (t.tre) { late++; phutTre += t.tre; }
      if (t.som) { som++; phutSom += t.som; }
      if (t.tre || t.som) { const p = Nghi.coPhep(l, t); if (p.tre) trePhep++; if (p.som) somPhep++; }
      if (t.tre) loi += Nghi.loiTre(l, t);
      if (t.veTrua) veTrua++;
      if (t.veTre) { veTre++; phutVeTre += t.veTre; }
    });
    return {days, late, outside, logs, phut, cong, veTrua, som, phutTre, kia, veTre, phutVeTre, trePhep, somPhep, phutSom, loi};
  },
  /* ---------- Ngày nghỉ trong tháng ----------
     Phòng khám mở cửa mọi ngày, nhân viên nghỉ luân phiên, nên ngày nghỉ = ngày KHÔNG
     chấm vào (và không đánh dấu công tác chi nhánh kia). Chỉ đếm những ngày người đó
     đáng lẽ đã có mặt trên app:
       - từ ngày vào làm (hồ sơ) và từ lần chấm công ĐẦU TIÊN của người đó — trước đó
         phòng khám chưa dùng chấm công trên app, đếm vào là ra cả tháng "nghỉ" oan;
       - tới hôm qua (hôm nay chưa hết ngày, chưa chấm thì chưa chắc là nghỉ);
       - người đã nghỉ việc: tới lần chấm công cuối cùng.
     Có phép = có đơn nghỉ ĐÃ DUYỆT phủ ngày đó. Đơn nửa buổi = 0,5 ngày. */
  nghiThang(st, month){
    const tatCa = (db.attLog || []).filter(x => x.staffId === st.id && (x.inAt || x.coSoKia)).map(x => x.date).sort();
    const r = {coPhep: 0, khongPhep: 0, ngay: []};
    if (!tatCa.length) return r;
    const T = todayISO();
    let tu = month + '-01';
    const ngayVao = ((st.hs || {}).ngayVao || '').slice(0, 10);
    if (ngayVao > tu) tu = ngayVao;
    if (tatCa[0] > tu) tu = tatCa[0];
    let den = isoAdd(isoAdd(month + '-01', 32).slice(0, 7) + '-01', -1);
    const homQua = isoAdd(T, -1);
    if (den > homQua) den = homQua;
    if (st.active === false && tatCa[tatCa.length - 1] < den) den = tatCa[tatCa.length - 1];
    const coMat = new Set(tatCa);
    const don = (typeof Nghi !== 'undefined' ? Nghi.ds() : []).filter(x => x.staffId === st.id && x.trangThai === 'Đã duyệt');
    for (let d = tu, i = 0; d <= den && i < 40; d = isoAdd(d, 1), i++) {
      const phu = don.filter(x => x.tuNgay <= d && (x.denNgay || x.tuNgay) >= d);
      const ca = phu.some(x => x.loai === 'Cả ngày');
      const nua = Math.min(1, phu.filter(x => x.loai === 'Buổi sáng' || x.loai === 'Buổi chiều').length * 0.5);
      if (coMat.has(d)) {
        /* Có đi làm nhưng có đơn nghỉ một buổi đã duyệt: nửa ngày nghỉ có phép */
        if (!ca && nua) { r.coPhep += 0.5; r.ngay.push({d, n: 0.5, phep: true}); }
        continue;
      }
      const phep = ca ? 1 : nua;
      if (phep) { r.coPhep += phep; r.ngay.push({d, n: phep, phep: true}); }
      if (phep < 1) { r.khongPhep += 1 - phep; r.ngay.push({d, n: 1 - phep, phep: false}); }
    }
    return r;
  },
  /* Bảng tổng hợp một tháng cho mọi nhân viên: người đã nghỉ việc chỉ hiện nếu tháng đó có đi làm */
  baoCaoThang(month){
    return db.staff.filter(st => !laDemo(st)).map(st => ({st, s: this.summary(st.id, month), ng: this.nghiThang(st, month)}))
      .filter(x => x.st.active !== false || x.s.days);
  },
  xuatThang(month){
    const q = v => '"' + String(v ?? '').replace(/"/g, '""') + '"';
    const so = n => String(Math.round(n * 100) / 100).replace('.', ',');
    const rows = [['Nhân viên','Số công','Tổng giờ','Ngày đi làm','Ngày nghỉ','Nghỉ có phép','Nghỉ không phép','Các ngày nghỉ','Đi trễ (lần)','Đi trễ (phút)','Về trễ (lần)','Về trễ (phút)','Về sớm (lần)','Về sớm (phút)','Về trưa','Lỗi']];
    this.baoCaoThang(month).forEach(({st, s, ng}) => rows.push([
      st.name + (st.active === false ? ' (đã nghỉ)' : ''), so(s.cong || 0), gioPhut(s.phut), s.days,
      so(ng.coPhep + ng.khongPhep), so(ng.coPhep), so(ng.khongPhep),
      ng.ngay.map(x => fmtD(x.d) + (x.n < 1 ? ' ½' : '') + (x.phep ? ' CP' : ' KP')).join('; '),
      s.late, s.phutTre || 0, s.veTre || 0, s.phutVeTre || 0, s.som, s.phutSom || 0, s.veTrua, (s.loi || 0) + LoiNS.tongTay(st.id, month)]));
    const csv = '﻿' + rows.map(r => r.map(q).join(',')).join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], {type: 'text/csv;charset=utf-8'}));
    a.download = 'cham-cong-' + month + '.csv';
    document.body.appendChild(a); a.click(); a.remove();
  },
  /* ---------- Link mời: nhân viên bấm vào là máy tự cấu hình ---------- */
  inviteUrl(){
    const p = this.cfgPayload();
    return p ? (location.origin + location.pathname + '#setup=' + p) : '';
  },
  /* Đọc cấu hình từ link mời (#setup=…) hoặc từ mã QR chấm công (#cc=…) */
  applyInvite(){
    const m = location.hash.match(/^#(setup|cc)=(.+)$/);
    if (!m) return false;
    try {
      const o = JSON.parse(decodeURIComponent(escape(atob(m[2]))));
      if (o.u && o.k) {
        Cloud.saveCfg(o.u, o.k);
        /* giữ lại #cc để vẫn vào thẳng màn hình chấm công */
        history.replaceState(null, '', location.pathname + (m[1] === 'cc' ? '#cc' : ''));
        return m[1];
      }
    } catch(e){}
    return false;
  },
  /* Dán liên kết mời vào ô trên màn hình chào để nối máy mới */
  useInvite(){
    const el = document.getElementById('inviteIn');
    const raw = ((el && el.value) || '').trim();
    if (!raw) { App.toast('Chưa dán liên kết nào'); return; }
    const m = raw.match(/#(?:setup|cc)=([A-Za-z0-9+/=_-]+)/);
    if (!m) { App.toast('Liên kết không đúng — phải có đoạn #setup=… ở cuối'); return; }
    try {
      const o = JSON.parse(decodeURIComponent(escape(atob(m[1]))));
      if (!o.u || !o.k) throw 0;
      Cloud.saveCfg(o.u, o.k);
      App.render();
      App.toast('Đã nối vào phòng khám ✓ — hãy đăng nhập');
      Att.loginForm();
    } catch(e){ App.toast('Liên kết hỏng hoặc chép thiếu — xin quản lý gửi lại'); }
  },

  /* Mở từ biểu tượng ngoài màn hình thì không có thanh địa chỉ để dán —
     nút này lấy thẳng liên kết đang nằm trong bộ nhớ tạm của máy. */
  async pasteInvite(){
    const el = document.getElementById('inviteIn');
    if (!el) return;
    try {
      const t = await navigator.clipboard.readText();
      if (!t || !/#(setup|cc)=/.test(t)) { App.toast('Bộ nhớ tạm chưa có liên kết mời — chép lại bên Zalo/Safari'); return; }
      el.value = t.trim();
      this.useInvite();
    } catch(e){ App.toast('Máy không cho đọc bộ nhớ tạm — bấm giữ vào ô trên rồi chọn Dán'); }
  },

  inviteForm(){
    const url = this.inviteUrl();
    if (!url) { App.toast('Chưa cấu hình kết nối — làm Hướng dẫn kết nối trước'); this.wizard(); return; }
    App.modal('Mời nhân viên vào phần mềm', `
      <div class="note-block mb">Gửi liên kết này cho nhân viên (Zalo, tin nhắn…). Họ bấm vào là máy <b>tự nối vào phòng khám</b>,
        chỉ cần đăng nhập bằng tài khoản bạn đã cấp là thấy đủ dữ liệu.</div>
      <div class="f mb"><label>Liên kết mời</label>
        <textarea id="inviteTxt" readonly style="min-height:70px;font-size:12px">${h(url)}</textarea></div>
      <div class="form-actions" style="justify-content:flex-start">
        <button type="button" class="btn primary" onclick="Att.copy(document.getElementById('inviteTxt').value,this)">Sao chép liên kết</button></div>
      <div style="text-align:center;margin-top:14px">
        <div style="display:inline-block;padding:10px;background:#fff;border-radius:12px;border:1px solid var(--line)">${QR.svg(url, 220)}</div>
        <div class="sub-line" style="margin-top:6px">Hoặc cho nhân viên quét mã này</div></div>
      <div class="note-block" style="margin-top:12px;background:var(--warn-soft);color:var(--warn)">
        Liên kết chứa khóa kết nối của phòng khám. Khóa này vốn được thiết kế để công khai và
        <b>không tự mở được dữ liệu</b> — vẫn phải đăng nhập mới xem được. Nhưng chỉ nên gửi cho người trong phòng khám.</div>
      <div class="form-actions"><button type="button" class="btn" onclick="App.closeModal()">Đóng</button></div>`);
  },

  /* ---------- Màn hình chào khi máy chưa nối vào phòng khám ---------- */
  welcomeScreen(){
    const buoc = (n, t, d, btn) => `<div class="rx mb"><div class="rx-head"><b>${n}. ${t}</b></div>
      <div class="card-b">${d}${btn ? `<div class="form-actions" style="justify-content:flex-start;margin-top:8px">${btn}</div>` : ''}</div></div>`;
    if (!Cloud.configured()) {
      return `<div style="max-width:520px;margin:0 auto">
        <div class="page-head"><h1>${h(db.clinic.name)}</h1>
          <div class="sub">Máy này chưa nối vào dữ liệu chung của phòng khám</div></div>
        <div class="note-block mb">Mỗi trình duyệt — và cả biểu tượng bạn kéo ra màn hình điện thoại —
          được máy coi là <b>một ngăn riêng</b>, không thấy được ngăn kia. Nên nối ở Safari xong,
          mở từ biểu tượng vẫn phải nối lại <b>một lần</b> ở đây. Nối rồi thì lần sau chỉ cần đăng nhập.</div>
        <div class="card mb"><div class="card-b">
          <div class="f"><label>Dán liên kết mời từ quản lý</label>
            <input id="inviteIn" placeholder="https://…#setup=…" autocomplete="off"></div>
          <div class="form-actions" style="justify-content:flex-start;margin-top:10px">
            <button class="btn primary" onclick="Att.useInvite()">Nối vào phòng khám</button>
            <button class="btn" onclick="Att.pasteInvite()">Dán từ bộ nhớ tạm</button></div>
          <div class="combo-hint">Quản lý lấy liên kết này ở <b>Nhân sự → Chấm công → Cài đặt → Mời nhân viên</b>.
            Chép liên kết bên Zalo/Safari rồi bấm <b>Dán từ bộ nhớ tạm</b> cho nhanh.</div>
        </div></div>
        ${buoc('•', 'Bạn là quản lý, đang cài lần đầu?', 'Tạo cơ sở dữ liệu chung trên Supabase (miễn phí) rồi dán khóa vào đây.',
          `<button class="btn" onclick="Att.wizard()">Bắt đầu cài đặt</button>`)}
        ${buoc('•', 'Chỉ muốn dùng thử trên máy này?', 'Dùng được ngay, dữ liệu lưu trên máy này thôi, không dùng chung với ai.',
          `<button class="btn" onclick="App.state.skipWelcome=1;App.render()">Dùng riêng máy này</button>`)}
      </div>`;
    }
    return `<div style="max-width:420px;margin:0 auto">
      <div class="page-head"><h1>${h(db.clinic.name)}</h1><div class="sub">Đăng nhập để xem dữ liệu phòng khám</div></div>
      <div class="card"><div class="card-b">
        <div class="note-block mb">Máy này đã nối vào phòng khám. Đăng nhập bằng tài khoản quản lý cấp cho bạn.</div>
        <div class="form-actions" style="justify-content:flex-start">
          <button class="btn primary" onclick="Att.loginForm()">Đăng nhập</button></div>
        <div class="combo-hint" style="margin-top:10px">Quên mật khẩu thì nhắn quản lý cấp lại.
          Không có nút bỏ qua — dữ liệu bệnh nhân chỉ mở khi đã đăng nhập.</div>
      </div></div></div>`;
  },

  /* ---------- Trình hướng dẫn kết nối ---------- */
  SQL: `create table if not exists staff (
  id text primary key, name text not null, role text,
  active boolean default true, updated_at timestamptz default now());

create table if not exists attendance (
  id uuid primary key default gen_random_uuid(),
  staff_id text not null references staff(id) on delete cascade,
  date date not null, in_at text, out_at text, net text, ip text,
  via_qr boolean default true, note text, updated_at timestamptz default now(),
  unique (staff_id, date));

create table if not exists settings (
  key text primary key, value text, updated_at timestamptz default now());

create table if not exists records (
  id text primary key, tbl text not null, data jsonb not null,
  deleted boolean default false, updated_at timestamptz default now());
create index if not exists records_tbl_idx on records(tbl);

alter table staff      enable row level security;
alter table attendance enable row level security;
alter table settings   enable row level security;
alter table records    enable row level security;

drop policy if exists p_staff on staff;
drop policy if exists p_att   on attendance;
drop policy if exists p_set   on settings;
drop policy if exists p_rec   on records;

create policy p_staff on staff      for all to authenticated using (true) with check (true);
create policy p_att   on attendance for all to authenticated using (true) with check (true);
create policy p_set   on settings   for all to authenticated using (true) with check (true);
create policy p_rec   on records    for all to authenticated using (true) with check (true);`,

  copy(text, btn){
    navigator.clipboard.writeText(text).then(() => {
      App.toast('Đã sao chép ✓');
      if (btn) { const o = btn.textContent; btn.textContent = 'Đã chép ✓'; setTimeout(() => btn.textContent = o, 1800); }
    }).catch(() => App.toast('Máy không cho sao chép tự động — hãy bôi đen rồi chép tay'));
  },
  wizard(){
    App.modal('Kết nối đám mây — làm theo 4 bước', `
      <div style="display:grid;gap:14px">
        <div class="rx"><div class="rx-head"><b>Bước 1 · Tạo dự án</b><span class="pill mutedp">~3 phút</span></div>
          <div class="card-b">
            Mở <a href="https://supabase.com/dashboard" target="_blank" rel="noopener"><b>supabase.com/dashboard</b></a>
            → đăng nhập bằng Google → <b>New project</b>.<br>
            <div style="margin-top:6px">Tên dự án: <code>nha-khoa-hoang-bach</code> · Vùng: <b>Southeast Asia (Singapore)</b><br>
            Mật khẩu cơ sở dữ liệu: bấm <b>Generate</b> rồi lưu lại chỗ an toàn.</div>
          </div></div>

        <div class="rx"><div class="rx-head"><b>Bước 2 · Tạo bảng dữ liệu</b><span class="pill mutedp">~1 phút</span></div>
          <div class="card-b">
            Trong dự án chọn <b>SQL Editor → New query</b>, dán đoạn dưới rồi bấm <b>Run</b>.
            <div class="form-actions" style="justify-content:flex-start;margin:8px 0">
              <button type="button" class="btn small primary" onclick="Att.copy(Att.SQL,this)">Sao chép đoạn SQL</button></div>
            <textarea readonly style="width:100%;min-height:120px;font-family:ui-monospace,monospace;font-size:11.5px">${h(this.SQL)}</textarea>
          </div></div>

        <div class="rx"><div class="rx-head"><b>Bước 3 · Tắt xác nhận email</b><span class="pill mutedp">~30 giây</span></div>
          <div class="card-b">Vào <b>Authentication → Sign In / Providers → Email</b>, tắt mục <b>Confirm email</b> rồi Save.
            <br><span class="sub-line">Để tạo tài khoản nhân viên ngay trong phần mềm mà không phải đi xác nhận email.</span></div></div>

        <div class="rx"><div class="rx-head"><b>Bước 4 · Dán khoá vào phần mềm</b><span class="pill mutedp">~1 phút</span></div>
          <div class="card-b">Vào <b>Project Settings → API</b>, chép <b>Project URL</b> và <b>anon public</b> rồi bấm nút dưới.
            <div class="form-actions" style="justify-content:flex-start;margin-top:8px">
              <button type="button" class="btn small primary" onclick="Att.cloudForm()">Dán khoá kết nối</button></div>
            <span class="sub-line">Chỉ dùng khoá <b>anon public</b>. Tuyệt đối không dùng <b>service_role</b>.</span>
          </div></div>
      </div>
      <div class="form-actions">
        <button type="button" class="btn" onclick="App.closeModal()">Đóng</button>
        <button type="button" class="btn primary" onclick="Att.checkSetup()">Kiểm tra đã xong chưa</button></div>`);
  },
  async checkSetup(){
    App.toast('Đang kiểm tra…');
    const r = await Cloud.diagnose();
    const row = (ok, txt) => `<div class="alert-line"><span class="alert-ico ${ok===true?'info':ok==='warn'?'warn':'danger'}">${ok===true?'✓':'!'}</span><div>${txt}</div></div>`;
    let html = '';
    html += row(r.cfg, r.cfg ? 'Đã dán khoá kết nối' + (r.url ? ' — <code>' + h(r.url) + '</code>' : '') : 'Chưa dán Project URL / anon key — làm Bước 4');
    if (r.cfg) html += row(r.reach, r.reach ? 'Gọi tới máy chủ Supabase được' : h(r.msg));
    if (r.reach) ['staff','attendance','settings','records'].forEach(t => {
      const v = r.tables[t];
      html += row(v === true ? true : (v === 'locked' || v === 'cache') ? 'warn' : false,
        v === true ? `Bảng <b>${t}</b> đã có`
        : v === 'locked' ? `Bảng <b>${t}</b> đã có và đang khoá — bình thường, đăng nhập là đọc được`
        : v === 'cache' ? `Bảng <b>${t}</b> vừa tạo nhưng Supabase chưa nạp lại danh mục — chạy lệnh <code>NOTIFY pgrst, 'reload schema';</code> trong SQL Editor rồi bấm Kiểm tra lại`
        : `Chưa đọc được bảng <b>${t}</b>`)
        + ((r.errs && r.errs[t]) ? `<div class="sub-line" style="margin:-6px 0 6px 36px">Supabase trả lời: <code>${h(r.errs[t])}</code></div>` : '');
    });
    html += row(r.login ? true : 'warn', r.login ? 'Đã đăng nhập: <b>' + h(Cloud.who()) + '</b>' : 'Chưa đăng nhập — tạo tài khoản rồi đăng nhập ở bước dưới');
    App.modal('Kết quả kiểm tra', html + `
      <div class="form-actions">
        <button type="button" class="btn" onclick="Att.wizard()">← Quay lại hướng dẫn</button>
        <span class="spacer"></span>
        ${r.reach ? '<button type="button" class="btn" onclick="Att.accountsForm()">Tạo tài khoản nhân viên</button>' : ''}
        ${r.reach && !r.login ? '<button type="button" class="btn primary" onclick="Att.loginForm()">Đăng nhập</button>' : ''}
      </div>`);
  },

  /* ---------- Quản lý tài khoản truy cập (chỉ quản lý) ---------- */
  accountsPanel(){
    /* Tài khoản đang hoạt động lên trên: đang làm + có email, rồi đang làm mà chưa có
       tài khoản, cuối cùng là người đã khóa. Trong cùng nhóm giữ thứ tự cũ. */
    const hang = s => s.active === false ? 2 : (s.email ? 0 : 1);
    const soNghi = db.staff.filter(s => s.active === false || laDemo(s)).length, hien = App.state.hienNghi;
    const ds = db.staff.map((s, i) => ({s, i})).filter(x => hien || (x.s.active !== false && !laDemo(x.s)))
      .sort((a, b) => hang(a.s) - hang(b.s) || a.i - b.i).map(x => x.s);
    const rows = ds.map(s => {
      const role = s.perm || guessRole(s.role);
      const off = s.active === false;
      return `<div class="tk-dong${off?' tk-nghi':''}">
        <div class="tk-nguoi">
          <div><b>${h(s.name)}</b>${s.role ? ` <span class="sub-line">· ${h(s.role)}</span>` : ''}</div>
          <div class="tk-email${s.email?'':' sub-line'}">${s.email ? h(s.email) : 'chưa có tài khoản'}</div></div>
        <div class="tk-nhan">
          <span class="pill ${Perm.rolesOf(s).includes('quanly')?'info':'mutedp'}">${h(Perm.nhanCua(s)||role)}</span>
          ${off?'<span class="pill danger">Đã khóa</span>':'<span class="pill ok">Đang làm</span>'}</div>
        <div class="tk-nut">
          <button class="btn small" onclick="HR.staffForm('${s.id}','tk')">Sửa</button>
          ${/* Nút này trước đây chỉ hiện cho người ĐÃ có email, nên người nghỉ việc mà
                chưa từng được cấp tài khoản thì không đánh dấu nghỉ được từ đây — phải
                vào Sửa từng hồ sơ. Gò Quao có 15 người như vậy cùng lúc.
                Đánh dấu nghỉ không chỉ để chặn đăng nhập: nó còn gỡ người đó khỏi danh
                sách chọn bác sĩ và khỏi bảng lương. */''}
          ${off
            ? `<button class="btn small" onclick="Att.setActive('${s.id}',true)">Nhận lại</button>`
            : `<button class="btn small danger" onclick="Att.setActive('${s.id}',false)">Đã nghỉ</button>`}
        </div></div>`;
    }).join('');
    App.modal('Tài khoản truy cập', `
      <div class="tk-ds">${rows || '<div class="sub-line">Chưa có nhân viên nào.</div>'}</div>
      ${soNghi ? `<div class="sub-line" style="margin-top:8px"><a href="#" onclick="App.state.hienNghi=!App.state.hienNghi;Att.accountsPanel();return false">${hien ? 'Ẩn' : 'Hiện'} ${soNghi} người đã nghỉ / tài khoản thử nghiệm</a></div>` : ''}
      <details class="tk-ghi"><summary>Ghi chú về khóa tài khoản và mật khẩu</summary>
      <div class="note-block" style="margin-top:8px">
        <b>Khóa</b> = người đó đăng nhập vào sẽ không còn quyền xem gì, dùng khi nhân viên nghỉ việc.<br>
        <b>Mỗi người tự đổi mật khẩu</b> ở nút tròn góc trên phải → <i>Đổi mật khẩu</i>.</div>
      <div class="note-block" style="background:var(--warn-soft);color:var(--warn)">
        <b>Về việc xem mật khẩu:</b> không ai xem được mật khẩu của người khác, kể cả bạn — hệ thống
        không lưu mật khẩu dạng đọc được mà chỉ lưu bản mã hóa một chiều. Đây là cách bảo vệ tiêu chuẩn.<br>
        Nhân viên quên mật khẩu thì bạn <b>cấp lại cái mới</b>: vào Supabase → <b>Authentication → Users</b>
        → bấm dấu <b>⋮</b> cuối dòng người đó → <b>Update user</b> → đặt mật khẩu mới rồi báo cho họ.
        Xóa hẳn tài khoản cũng ở đó (⋮ → Delete user).</div></details>
      <div class="form-actions">
        <button type="button" class="btn" onclick="App.closeModal()">Đóng</button>
        <button type="button" class="btn" onclick="HR.staffForm('','tk')">${IC.plus} Thêm nhân viên</button>
        <button type="button" class="btn primary" onclick="Att.accountsForm()">Cấp tài khoản mới</button></div>`);
  },
  setActive(id, on){
    const st = staffById(id); if (!st) return;
    if (!on && !confirm('Đánh dấu "' + st.name + '" đã nghỉ việc?\n\n'
        + '· Không đăng nhập được nữa\n'
        + '· Không còn trong danh sách chọn bác sĩ, trợ thủ\n'
        + '· Không còn trong bảng lương\n\n'
        + 'Hồ sơ cũ vẫn giữ nguyên tên người này. Nhận lại lúc nào cũng được.')) return;
    st.active = on; save(); this.accountsPanel(); App.render();
    App.toast(on ? 'Đã nhận lại ' + st.name : 'Đã đánh dấu ' + st.name + ' nghỉ việc');
  },

  /* Tạo tài khoản đăng nhập cho nhân viên ngay trong phần mềm */
  accountsForm(){
    const rows = db.staff.filter(s => s.active !== false && !laDemo(s)).map(s => `
      <div class="form-grid" style="grid-template-columns:1.2fr 1.4fr 1fr;gap:8px;align-items:end">
        <div class="f"><label>${h(s.name)}</label><input value="${h(s.role||'')}" disabled></div>
        <div class="f"><input name="em_${s.id}" type="email" value="${h(s.email||'')}" placeholder="email đăng nhập"></div>
        <div class="f"><input name="pw_${s.id}" placeholder="mật khẩu ≥ 6 ký tự"></div>
      </div>`).join('');
    App.modal('Tạo tài khoản cho nhân viên', `
      <form onsubmit="Att.accountsSave(event)">
        <div class="note-block mb">Điền email và mật khẩu cho từng người rồi bấm Tạo. Phần mềm sẽ tạo tài khoản trên Supabase
          và gắn email đó vào hồ sơ nhân viên. Ai đã có tài khoản thì bỏ trống ô mật khẩu.</div>
        ${rows}
        <div class="form-actions"><button type="button" class="btn" onclick="App.closeModal()">Đóng</button>
          <button class="btn primary">Tạo tài khoản</button></div>
      </form>`);
  },
  async accountsSave(ev){
    ev.preventDefault();
    const d = Object.fromEntries(new FormData(ev.target).entries());
    let made = 0, linked = 0; const errs = [];
    for (const s of db.staff) {
      const em = (d['em_' + s.id] || '').trim(), pw = (d['pw_' + s.id] || '').trim();
      if (em && em !== s.email) { s.email = em; linked++; }
      if (em && pw) {
        try { await Cloud.signup(em, pw); made++; }
        catch(e){ errs.push(s.name + ': ' + e.message); }
      }
    }
    save(); App.closeModal(); App.render();
    App.toast(`Tạo ${made} tài khoản, gắn ${linked} email` + (errs.length ? ' · ' + errs.length + ' lỗi' : ' ✓'));
    if (errs.length) App.modal('Một số tài khoản chưa tạo được', errs.map(x => `<div class="alert-line"><span class="alert-ico danger">!</span><div>${h(x)}</div></div>`).join('')
      + '<div class="note-block" style="margin-top:10px"><b>Signups not allowed</b> nghĩa là dự án Supabase đang khoá việc tạo tài khoản — đây là khoá an toàn, không phải lỗi. Mở tạm để thêm người: Supabase → <b>Authentication → Sign In / Providers</b> → bật <b>Allow new users to sign up</b> → bấm <b>Save changes</b> (nút Save chỉ hiện khi cửa sổ đủ rộng), quay lại đây tạo tài khoản, xong thì <b>TẮT LẠI</b> công tắc đó.<br>'
      + 'Lỗi <b>email address is invalid</b> thường do email dùng đuôi lạ — thử đuôi <code>@gmail.com</code>. Lỗi <b>already registered</b> nghĩa là tài khoản đã có sẵn, không cần tạo lại — email vẫn được gắn vào hồ sơ.</div>'
      + '<div class="form-actions"><button class="btn" onclick="App.closeModal()">Đóng</button></div>');
  },

  /* ---------- Kết nối đám mây ---------- */
  cloudForm(){
    const c = Cloud.cfg || {};
    App.modal('Kết nối đám mây', `
    <form class="form-grid" onsubmit="Att.cloudSave(event)">
      <div class="f full"><label>Project URL</label><input name="url" value="${h(c.url||'')}" placeholder="https://xxxx.supabase.co" required></div>
      <div class="f full"><label>anon public key</label><textarea name="key" required placeholder="eyJ...">${h(c.key||'')}</textarea></div>
      <div class="note-block full">Lấy hai giá trị này trong Supabase → <b>Project Settings → API</b>.
        Chỉ dùng khoá <b>anon public</b>, tuyệt đối không dùng <b>service_role</b>.
        Chưa tạo dự án? Xem file <b>HUONG-DAN-KET-NOI.md</b> trong kho mã nguồn.</div>
      <div class="form-actions full"><button type="button" class="btn" onclick="App.closeModal()">Hủy</button>
        <button class="btn primary">Lưu &amp; kiểm tra</button></div>
    </form>`);
  },
  async cloudSave(ev){
    ev.preventDefault();
    const d = Object.fromEntries(new FormData(ev.target).entries());
    Cloud.saveCfg(d.url, d.key);
    App.toast('Đang kiểm tra kết nối…');
    try { await Cloud.test(); App.closeModal(); App.render(); App.toast('Kết nối thành công ✓ — giờ hãy đăng nhập'); }
    catch(e){ App.toast('Không kết nối được: ' + e.message); }
  },
  loginForm(){
    App.modal('Đăng nhập', `
    <form class="form-grid" onsubmit="Att.doLogin(event)">
      <div class="f full"><label>Email</label><input name="email" type="email" required autocomplete="username"></div>
      <div class="f full"><label>Mật khẩu</label><input name="password" type="password" required autocomplete="current-password"></div>
      <div class="note-block full">Tài khoản do quản lý tạo trong Supabase → <b>Authentication → Users</b>.</div>
      <div class="form-actions full"><button type="button" class="btn" onclick="App.closeModal()">Hủy</button>
        <button class="btn primary">Đăng nhập</button></div>
    </form>`);
  },
  async doLogin(ev){
    ev.preventDefault();
    const d = Object.fromEntries(new FormData(ev.target).entries());
    App.toast('Đang đăng nhập…');
    try {
      await Cloud.login(d.email, d.password);
      App.closeModal(); App.render();
      App.toast('Đang tải dữ liệu phòng khám…');
      /* Phải kéo cả danh sách nhân viên về thì mới nhận ra người đăng nhập là ai */
      await Sync.run(true);
      await Att.sync();
      /* Ghi vết sau khi đã kéo nhân viên về, lúc đó mới biết người đăng nhập là ai */
      if (typeof Vet !== 'undefined') { Vet.chup(); Vet.ghi('dangnhap', 'Đăng nhập vào ' + Vet.may()); }
      /* Dữ liệu đã hiện từ lúc tải về xong, người dùng có thể đang gõ dở */
      if (!Sync.dangGo()) App.render();
      /* Đăng nhập được mà không có hồ sơ nhân viên nào mang email này thì người đó
         vào phần mềm với quyền thấp nhất và không chấm công được — phải nói ngay,
         không thì họ tưởng phần mềm hỏng. */
      const toi = Att.myStaff();
      if (!toi) {
        App.modal('Vào được, nhưng chưa nhận ra bạn là ai', `
          <div class="note-block warn-block">Tài khoản <b>${h(Cloud.who())}</b> đăng nhập thành công,
            nhưng <b>không có nhân viên nào trong phần mềm gắn email này</b>.</div>
          <div class="note-block">Quản lý mở <b>Nhân sự → Tài khoản truy cập</b>, bấm <b>Sửa</b> ở dòng của bạn
            rồi điền đúng email <b>${h(Cloud.who())}</b> vào ô <b>Email đăng nhập</b>.</div>
          <div class="form-actions"><button class="btn primary" onclick="App.closeModal()">Đã hiểu</button></div>`);
        return;
      }
      App.toast('Xin chào ' + toi.name);
    } catch(e){ App.loiDangNhap(e); }
  },
  /* Dịch mấy câu lỗi của Supabase ra việc phải làm. Nguyên nhân khác nhau mà cứ hiện
     một dòng tiếng Anh thô thì không ai biết đường sửa. */
  loiDangNhap(e){
    const m = String((e && e.message) || e);
    let vi = '', cach = '';
    if (/invalid login credentials|invalid_grant/i.test(m)) {
      vi = 'Sai email hoặc sai mật khẩu — hoặc Supabase chưa hề có tài khoản với email này.';
      cach = `<b>Tên có trong phần mềm không có nghĩa là đã có tài khoản.</b> Thêm nhân viên chỉ tạo hồ sơ;
        tài khoản đăng nhập phải tạo riêng.<br><br>
        Quản lý vào <b>Supabase → Authentication → Users</b>, tìm đúng email đó.
        Không thấy thì bấm <b>Add user</b> để tạo (nhớ bật <b>Auto Confirm User</b>).
        Có rồi thì bấm <b>⋮ → Update user</b> đặt lại mật khẩu mới.`;
    } else if (/email not confirmed|not confirmed/i.test(m)) {
      vi = 'Tài khoản đã tạo nhưng chưa được xác nhận email, nên Supabase chưa cho vào.';
      cach = `Vào <b>Supabase → Authentication → Users</b>, bấm <b>⋮</b> ở dòng người đó → <b>Update user</b>
        → bật <b>Auto Confirm User</b> (hoặc xóa đi rồi tạo lại và nhớ tick ô đó).`;
    } else if (/rate limit|too many/i.test(m)) {
      vi = 'Thử sai nhiều lần quá nên Supabase chặn tạm.';
      cach = 'Đợi vài phút rồi đăng nhập lại.';
    } else if (/password/i.test(m) && /short|least|6/i.test(m)) {
      vi = 'Mật khẩu ngắn hơn mức Supabase cho phép.';
      cach = 'Đặt lại mật khẩu dài ít nhất 6 ký tự.';
    } else if (/failed to fetch|networkerror|abort|timeout/i.test(m)) {
      vi = 'Không nối được tới máy chủ.';
      cach = `Kiểm tra mạng. Vẫn không được thì vào <b>supabase.com</b> xem dự án có đang
        <b>Paused</b> không — bản miễn phí tự ngủ khi khoảng một tuần không ai dùng, bấm <b>Restore</b> là chạy lại.`;
    } else {
      vi = m;
      cach = 'Chụp màn hình câu lỗi này gửi quản lý.';
    }
    App.modal('Đăng nhập không được', `
      <div class="note-block warn-block">${vi}</div>
      <div class="note-block">${cach}</div>
      <div class="sub-line" style="margin-top:8px">Máy chủ trả về: <span class="num">${h(m)}</span></div>
      <div class="form-actions"><button class="btn primary" onclick="App.closeModal()">Đóng</button></div>`);
  },
  /* Mọi nút Đăng xuất đều đi chung một đường: đẩy dữ liệu lên rồi mới thoát */
  logout(){ App.doLogout(); },

  /* Đẩy công lên đám mây rồi lấy về bản mới nhất */
  async sync(){
    if (!Cloud.configured() || !Cloud.loggedIn()) return;
    try {
      await Cloud.pushStaff(db.staff);
      const M = monthOf(todayISO());
      const mine = (db.attLog||[]).filter(x => monthOf(x.date) === M);
      if (mine.length) await Cloud.pushAtt(mine);
      const remote = await Cloud.pullAtt(M + '-01');
      const others = (db.attLog||[]).filter(x => monthOf(x.date) !== M);
      db.attLog = others.concat(remote);
      save(); App.render();
      App.toast('Đã đồng bộ ' + remote.length + ' dòng chấm công ✓');
    } catch(e){ App.toast('Đồng bộ lỗi: ' + e.message); }
  },

  settingsForm(){
    const conn = Cloud.configured()
      ? (Cloud.loggedIn()
          ? `<span class="pill ok">Đã kết nối · ${h(Cloud.who())}</span>`
          : `<span class="pill warn">Đã cấu hình, chưa đăng nhập</span>`)
      : `<span class="pill mutedp">Chưa kết nối — dữ liệu chỉ ở máy này</span>`;
    App.modal('Cài đặt chấm công', `
    <form class="form-grid" onsubmit="Att.settingsSave(event)">
      <div class="f full"><label>Cơ sở dữ liệu chung</label><div>${conn}</div>
        <div class="form-actions" style="justify-content:flex-start;margin-top:8px">
          <button type="button" class="btn small primary" onclick="Att.wizard()">Hướng dẫn kết nối</button>
          ${Cloud.configured() ? `<button type="button" class="btn small" onclick="Att.inviteForm()">Mời nhân viên</button>` : ''}
          <button type="button" class="btn small" onclick="Att.checkSetup()">Kiểm tra</button>
          ${Cloud.configured() ? (Cloud.loggedIn()
            ? `<button type="button" class="btn small" onclick="Att.sync()">Đồng bộ ngay</button>
               <button type="button" class="btn small" onclick="Att.logout()">Đăng xuất</button>`
            : `<button type="button" class="btn small primary" onclick="Att.loginForm()">Đăng nhập</button>`) : ''}
        </div></div>
      <div class="f"><label>Ca sáng — vào</label><input type="time" name="caSangVao" value="${h(db.clinic.caSangVao||'07:00')}"></div>
      <div class="f"><label>Ca sáng — ra</label><input type="time" name="caSangRa" value="${h(db.clinic.caSangRa||'12:00')}"></div>
      <div class="f"><label>Ca chiều — vào</label><input type="time" name="caChieuVao" value="${h(db.clinic.caChieuVao||'13:00')}"></div>
      <div class="f"><label>Ca chiều — ra</label><input type="time" name="caChieuRa" value="${h(db.clinic.caChieuRa||'17:00')}"></div>
      <div class="f"><label>Cho phép trễ (phút)</label><input type="number" name="treCho" min="0" max="60" value="${h(String(db.clinic.treCho ?? 5))}"></div>
      <div class="f"><label>Giờ mới áp dụng từ ngày</label>
        <input type="date" name="caTuNgay" value="${h(todayISO())}"></div>
      <div class="note-block full">Giờ công tính sống từ bảng này, nên <b>đổi giờ mà đè lên cấu hình cũ
        thì mọi ngày đã qua cũng bị tính lại theo giờ mới</b> — lương tháng trước lệch theo mà không ai biết vì sao.
        Phần mềm ghi mỗi lần đổi thành một mốc riêng: ngày trước mốc giữ giờ cũ, từ mốc trở đi dùng giờ mới.
        ${Att.moTaLS() ? 'Đã có mốc: <b>' + h(Att.moTaLS()) + '</b>.' : 'Chưa đổi giờ lần nào.'}</div>
      <div class="f full"><label>Giờ riêng theo từng ngày trong tuần</label>
        <div class="tbl-wrap"><table class="tbl"><thead><tr>
          <th>Ngày</th><th>Sáng vào</th><th>Sáng ra</th><th>Chiều vào</th><th>Chiều ra</th></tr></thead>
          <tbody>${Att.THU.map((ten, i) => { const g = Att.gioCua(Att.ngayCuaThu(i)); return `<tr>
            <td>${h(ten)}</td>
            <td><input type="time" name="t${i}_sangVao" value="${h(g.sangVao)}"></td>
            <td><input type="time" name="t${i}_sangRa" value="${h(g.sangRa)}"></td>
            <td><input type="time" name="t${i}_chieuVao" value="${h(g.chieuVao)}"></td>
            <td><input type="time" name="t${i}_chieuRa" value="${h(g.chieuRa)}"></td></tr>`; }).join('')}</tbody></table></div>
        <div class="combo-hint">Bốn ô ở trên là giờ chung. Bảng này đè lên giờ chung cho từng ngày —
          cơ sở Thời Đại đóng cửa sớm thứ Bảy và Chủ nhật nên phải đặt riêng,
          nếu không hai ngày đó ai cũng bị tính là về sớm rồi trừ công oan.</div></div>
      <div class="note-block full">Khoảng <b>giữa hai ca là giờ nghỉ trưa, không tính công</b>. Nhờ vậy người ở lại buổi trưa
        và người về rồi quay lại đều ra cùng số giờ — không ai phải chấm công bốn lần một ngày.
        Ai về trưa rồi nghỉ luôn thì phần mềm chỉ tính công buổi sáng.</div>
      <div class="f"><label>Tiền tố mã khách hàng</label>
        <input name="maKH" value="${h(Cust.tienTo())}" maxlength="6" style="text-transform:uppercase" placeholder="${db.clinic.maChiSo ? 'bỏ trống = chỉ có số' : 'RG'}">
        <div class="combo-hint">${db.clinic.maChiSo ? 'Ô mã khách mới để trống' : 'Ô mã khách mới có sẵn <b>' + h(Cust.ghepMa('')) + '</b>'}, lễ tân tự gõ số.
          ${db.clinic.maChiSo ? 'Gõ chữ vào ô này thì khách MỚI có lại chữ phía trước; mã cũ giữ nguyên.'
            : 'Mã đã cấp rồi thì giữ nguyên, không đổi theo. <button type="button" class="link-btn" onclick="Cust.boChuMaForm()">Bỏ chữ, chỉ giữ số…</button>'}</div></div>
      ${/* Sáu ô dưới đây trước nay KHÔNG có chỗ nào sửa trong giao diện — in sai trên
            giấy tờ thì phải sửa mã nguồn. Mở thêm cơ sở thứ hai là càng cần. */''}
      <div class="f full"><label>Tên phòng khám</label>
        <input name="clName" value="${h(db.clinic.name||'')}" placeholder="${h(CFG('name',''))}">
        <div class="combo-hint">Hiện trên thanh đầu, trên mọi phiếu in và tiêu đề cửa sổ.</div></div>
      <div class="f full"><label>Tên pháp nhân</label>
        <input name="clLegal" value="${h(db.clinic.legal||'')}" placeholder="${h(CFG('legal',''))}">
        <div class="combo-hint">Tên công ty ghi trên hợp đồng, phiếu thu, văn bản.</div></div>
      <div class="f full"><label>Địa chỉ</label>
        <input name="clAddr" value="${h(db.clinic.addr||'')}" placeholder="${h(CFG('addr',''))}"></div>
      <div class="f"><label>Cơ quan chủ quản</label>
        <input name="clAuthority" value="${h(db.clinic.authority||'')}" placeholder="Sở Y tế An Giang"></div>
      <div class="f"><label>Mã số thuế</label>
        <input name="clTax" value="${h(db.clinic.taxCode||'')}" placeholder="chưa khai"></div>
      <div class="f"><label>Mã cơ sở khám chữa bệnh</label>
        <input name="clCSKCB" value="${h(db.clinic.maCSKCB||'')}" placeholder="chưa khai">
        <div class="combo-hint">Dùng khi kết xuất hồ sơ bệnh án điện tử gửi Bộ Y tế.</div></div>
      <div class="f"><label>Điện thoại phòng khám</label><input name="phone" value="${h(db.clinic.phone||'')}" placeholder="0986 262 242"></div>
      <div class="f"><label>Điện thoại thứ hai</label><input name="phone2" value="${h(db.clinic.phone2||'')}" placeholder="0707 262 242"></div>
      <div class="f full"><label>Địa chỉ mạng phòng khám</label><input name="wifiIp" value="${h(db.clinic.wifiIp||'')}" placeholder="chưa đặt"></div>
      <div class="note-block full">Trình duyệt không đọc được tên wifi, nên phần mềm đối chiếu <b>địa chỉ mạng (IP)</b> của phòng khám thay thế: đứng ở phòng khám dùng wifi phòng khám thì IP trùng, chấm công ở nhà, bằng 5G hay khi không xác định được mạng thì giờ đó <b>chờ quản lý duyệt</b> (Nhân sự → Chấm công), chưa duyệt thì chưa tính công.
        Nhà mạng đổi IP (thường sau khi khởi động lại modem) thì cả phòng khám sẽ thành "ngoài mạng": khi đó bấm lại nút bên dưới.
        Bấm nút bên dưới khi đang ngồi tại phòng khám và <b>đã nối wifi phòng khám</b> để ghi nhận.</div>
      <div class="full"><button type="button" class="btn" onclick="Att.saveClinicIp()">Lấy IP hiện tại làm mạng phòng khám</button></div>
      <div class="f"><label>Vị trí phòng khám (vĩ độ, kinh độ)</label><input name="viTri" value="${h(db.clinic.viTri||'')}" placeholder="chưa đặt — chưa kiểm vị trí"></div>
      <div class="f"><label>Bán kính cho phép (mét)</label><input name="banKinh" type="number" min="30" max="1000" value="${Att.banKinhPK()}"></div>
      <div class="note-block full">Khi mạng không khớp, app hỏi thêm <b>vị trí điện thoại</b>: trong bán kính trên thì tính công ngay, ở xa, không cho phép hoặc vị trí mờ thì chờ quản lý duyệt.
        App chỉ lưu khoảng cách của lượt chờ duyệt, không lưu toạ độ nhân viên.<br>
        Đặt vị trí: cầm <b>điện thoại</b> đứng tại phòng khám bấm nút bên dưới, hoặc mở Google Maps, nhấn giữ vào phòng khám rồi chép hai con số dán vào ô. Để trống thì không kiểm vị trí.</div>
      <div class="full"><button type="button" class="btn" onclick="Att.layViTriPK()">Lấy vị trí hiện tại làm vị trí phòng khám</button></div>
      <div class="form-actions full">
        <span class="spacer"></span>
        <button type="button" class="btn" onclick="App.closeModal()">Hủy</button><button class="btn primary">Lưu</button></div>
    </form>`);
  },
  settingsSave(ev){
    ev.preventDefault();
    const d = Object.fromEntries(new FormData(ev.target).entries());
    if ((d.viTri || '').trim() && !this.docToaDo(d.viTri)) {
      App.toast('Vị trí phòng khám chưa đúng — cần dạng 10.012345, 105.081234'); return;
    }
    /* Kiểm tra trước khi ghi, kẻo giờ sai lọt vào rồi tính công lệch */
    const g = ['caSangVao','caSangRa','caChieuVao','caChieuRa'].map(k => hm2m(d[k]));
    if (g.some(x => x == null)) { App.toast('Chưa nhập đủ bốn mốc giờ của hai ca'); return; }
    if (g[1] <= g[0] || g[3] <= g[2] || g[2] < g[1]) { App.toast('Giờ ca chưa hợp lý — ca chiều phải bắt đầu sau khi ca sáng kết thúc'); return; }
    /* KHÔNG đè thẳng vào db.clinic nữa — ghi thành một mốc có ngày áp dụng ở dưới,
       để ngày đã qua giữ nguyên giờ cũ. Xem Att.banCa(). */
    /* Bảng giờ từng ngày: kiểm từng dòng rồi mới ghi, một dòng sai thì bỏ cả bảng
       chứ không ghi nửa vời — giờ nửa vời tính công còn tệ hơn giờ chung. */
    const tuan = {};
    for (let i = 0; i < 7; i++) {
      const o = {sangVao: d['t'+i+'_sangVao'], sangRa: d['t'+i+'_sangRa'],
                 chieuVao: d['t'+i+'_chieuVao'], chieuRa: d['t'+i+'_chieuRa']};
      const m = [o.sangVao, o.sangRa, o.chieuVao, o.chieuRa].map(hm2m);
      if (m.some(x => x == null)) { App.toast('Thiếu giờ ở dòng ' + Att.THU[i]); return; }
      if (m[1] <= m[0] || m[3] <= m[2] || m[2] < m[1]) {
        App.toast('Giờ ngày ' + Att.THU[i] + ' chưa hợp lý — ca chiều phải bắt đầu sau ca sáng'); return;
      }
      tuan[String(i)] = o;
    }
    const tuGio = d.caTuNgay || todayISO();
    Att.datGio(tuGio, {sangVao: d.caSangVao, sangRa: d.caSangRa,
                       chieuVao: d.caChieuVao, chieuRa: d.caChieuRa}, tuan);
    db.clinic.treCho = Math.max(0, +d.treCho || 0);
    /* Bỏ dấu gạch và khoảng trắng, vì phần mềm tự nối "-" vào sau tiền tố —
       để lọt vào thì ra mã kiểu "RG--12". Gõ bậy thì giữ nguyên tiền tố cũ. */
    const tt = (d.maKH || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (tt) { db.clinic.maKH = tt; db.clinic.maChiSo = false; }
    db.clinic.phone = (d.phone||'').trim();
    db.clinic.phone2 = (d.phone2||'').trim();
    db.clinic.wifiIp = (d.wifiIp||'').trim();
    db.clinic.viTri = (d.viTri||'').trim();
    db.clinic.banKinh = Math.min(1000, Math.max(30, +d.banKinh || 100));
    /* Thông tin cơ sở: bỏ trống thì GIỮ NGUYÊN giá trị cũ, không xóa trắng — lỡ tay
       xóa tên phòng khám thì mọi phiếu in ra đều mất tên. */
    const dat = (k, v) => { v = (v || '').trim(); if (v) db.clinic[k] = v; };
    dat('name', d.clName); dat('legal', d.clLegal); dat('addr', d.clAddr);
    dat('authority', d.clAuthority);
    /* Hai mã này cho phép xóa trắng: khai nhầm mã số thuế của cơ sở kia thì phải
       bỏ được, để trống còn hơn in sai lên giấy tờ. */
    db.clinic.taxCode = (d.clTax||'').trim();
    db.clinic.maCSKCB = (d.clCSKCB||'').trim().toUpperCase();
    save(); App.closeModal(); App.render();
    if (typeof veThanhDau === 'function') veThanhDau();
    App.toast('Đã lưu cài đặt ✓');
  },
};

/* ================= Hoa hồng theo công đoạn =================
   Mỗi loại dịch vụ có một quy trình gồm nhiều công đoạn, mỗi công đoạn ăn một tỷ lệ
   (hoặc một số tiền cố định). Ai làm công đoạn nào thì hưởng phần đó — nên cùng một ca
   có thể chia cho nhiều người. Với phục hình thì TRỪ TIỀN LAB trước rồi mới tính %.
   Tỷ lệ mặc định lấy theo bảng của phòng khám, nhưng đặt riêng cho từng người được. */
const QT = {
  /* Bảng gốc của phòng khám. b = mã bước (giữ cố định để không mất dữ liệu khi đổi tên),
     t = tên, p = phần trăm, tien = số tiền cố định (dùng thay cho %). */
  /* Chép từ "BẢNG TÍNH LƯƠNG THEO %" của phòng khám.
     tt   = tỷ trọng của công đoạn trong cả ca (chỉ để xem cho dễ hiểu)
     p10  = ăn bao nhiêu % doanh thu ròng, với người thuộc nhóm lương 10%
     p30  = ... với người thuộc nhóm lương 30%
     tien = trả khoán theo lần, không tính %.
     tienTT = trả khoán theo lần CHỈ cho trợ thủ / phụ tá / lễ tân; bác sĩ vẫn ăn theo p10/p30.
              Phân theo chức vụ, không theo số % trong hồ sơ: bác sĩ nhóm 10% vẫn ăn 10%.
     Vài dòng trong bảng gốc KHÔNG bằng tt × nhóm lương (Gắn hột, PRF, Vecni fluor,
     Phụ tiểu phẫu, Trám KT có đặt chốt) nên lấy đúng con số đã in trong bảng,
     không tự nhân lại. */
  MAU: [
    {id:'qt_su', ten:'Phục hình sứ', nhom:['Phục hình sứ'], truLab:true, labGY:[],
     buoc:[
      {b:'su_tv',   t:'Tư vấn',                           tt:10, p10:1,   p30:3},
      {b:'su_mai',  t:'Mài cùi',                          tt:30, p10:3,   p30:9},
      {b:'su_ld',   t:'Lấy dấu + che cùi / làm răng tạm', tt:10, p10:1,   p30:3},
      {b:'su_thu',  t:'Thử răng / thử sườn',              tt:10, p10:1,   p30:3},
      {b:'su_gtam', t:'Gắn tạm sứ (GTS)',                 tt:15, p10:1.5, p30:4.5},
      {b:'su_gsht', t:'Gắn sứ hoàn tất (GSHT)',           tt:15, p10:1.5, p30:4.5},
      {b:'su_chinh',t:'Chỉnh đau',                        tt:2,  p10:0.2, p30:0.6},
     ]},
    {id:'qt_tlban', ten:'Tháo lắp bán hàm', nhom:[], truLab:true, labGY:[],
     buoc:[
      {b:'tlb_tv',  t:'Tư vấn',                       tt:10, p10:1,   p30:3},
      {b:'tlb_ld',  t:'Lấy dấu + mài chỉnh sơ khởi',  tt:25, p10:2.5, p30:7.5},
      {b:'tlb_thu', t:'Thử răng / thử khung',         tt:20, p10:2,   p30:6},
      {b:'tlb_giao',t:'Giao hàm',                     tt:25, p10:2.5, p30:7.5},
      {b:'tlb_dau', t:'Chỉnh đau',                    tt:5,  p10:0.5, p30:1.5},
     ]},
    {id:'qt_tltoan', ten:'Tháo lắp toàn hàm', nhom:['Phục hình tháo lắp'], truLab:true, labGY:[],
     buoc:[
      {b:'tlt_tv',   t:'Tư vấn',                         tt:10, p10:1,   p30:3},
      {b:'tlt_ldsk', t:'Lấy dấu sơ khởi (LDSK)',         tt:10, p10:1,   p30:3},
      {b:'tlt_vanh', t:'Chạy vành khít + lấy dấu lần 2', tt:25, p10:2.5, p30:7.5},
      {b:'tlt_tqt',  t:'Ghi tương quan tâm (TQT)',       tt:10, p10:1,   p30:3},
      {b:'tlt_thu',  t:'Thử răng',                       tt:10, p10:1,   p30:3},
      {b:'tlt_giao', t:'Giao hàm',                       tt:10, p10:1,   p30:3},
      {b:'tlt_dau',  t:'Chỉnh đau',                      tt:5,  p10:0.5, p30:1.5},
     ]},
    {id:'qt_noinha', ten:'Điều trị tủy', nhom:['Điều trị tủy'], truLab:false, labGY:[],
     dv:['Điều trị tủy + trám răng sữa'],
     buoc:[
      {b:'nn_tv',      t:'Tư vấn',                                  tt:10, p10:1,   p30:3},
      {b:'nn_ssot',    t:'Sửa soạn ống tuỷ (SSOT)',                 tt:50, p10:5,   p30:15},
      {b:'nn_bot',     t:'Trám bít ống tuỷ (BOT)',                  tt:10, p10:1,   p30:3},
      {b:'nn_thuoc',   t:'Đặt / thay thuốc (mỗi lần)',              tt:5,  p10:0.5, p30:1.5},
      {b:'nn_tram',    t:'Trám kết thúc',                           tt:10, p10:1,   p30:3},
      {b:'nn_tramchot',t:'Trám kết thúc CÓ ĐẶT CHỐT (đổi vật liệu)',tt:20, p10:2,   p30:6, cu:1, thay:'nn_tram'},
      {b:'nn_chot',    t:'Có đặt chốt / đổi vật liệu',              tt:10, p10:1,   p30:3, them:1},
      {b:'nn_tk',      t:'Tái khám + chụp phim kiểm tra sau 6 tháng',tt:5, p10:0.5, p30:1.5},
     ]},
    {id:'qt_tram', ten:'Trám răng', nhom:['Trám răng'], truLab:false, labGY:[],
     dv:['Trám răng sữa (GIC)'],
     buoc:[
      {b:'tr_tv',   t:'Tư vấn',                     tt:10, p10:1,   p30:3},
      {b:'tr_xoang',t:'Tạo xoang',                   tt:20, p10:2,   p30:6},
      {b:'tr_hinh', t:'Tạo hình',                    tt:55, p10:5.5, p30:16.5},
      {b:'tr_bong', t:'Chỉnh khớp và đánh bóng',     tt:10, p10:1,   p30:3},
     ]},
    {id:'qt_nho', ten:'Nhổ răng', nhom:['Nhổ răng'], truLab:false, labGY:[],
     buoc:[
      {b:'nh_tv',   t:'Tư vấn',    tt:10, p10:1,   p30:3},
      {b:'nh_te',   t:'Gây tê',    tt:20, p10:2,   p30:6},
      {b:'nh_nho',  t:'Nhổ răng',  tt:55, p10:5.5, p30:16.5},
      {b:'nh_dan',  t:'Dặn dò',    tt:15, p10:1.5, p30:4.5},
     ]},
    /* Chụp phim tính doanh thu chung cho phòng khám, không chia cho ai — nên nhóm này
       bật cờ khongChia và không cần công đoạn nào. */
    {id:'qt_cdha', ten:'Chẩn đoán hình ảnh', nhom:['Chẩn đoán hình ảnh'], truLab:false,
     khongChia:true, labGY:[], buoc:[]},
    {id:'qt_caovoi', ten:'Cạo vôi răng', nhom:['Nha chu'], truLab:false, labGY:[],
     buoc:[
      {b:'cv_tv', t:'Tư vấn', tt:10, p10:1, p30:3},
      {b:'cv_l1', t:'Lần 1', tt:45, p10:4.5, p30:13.5},
      {b:'cv_l2', t:'Lần 2', tt:45, p10:4.5, p30:13.5},
     ]},
    {id:'qt_prf', ten:'PRF', nhom:[], truLab:false, labGY:[],
     dv:['Màng giàu tiểu cầu PRF'],
     buoc:[
      {b:'prf_tv',  t:'Tư vấn',              tien:25000},
      {b:'prf_mau', t:'Rút máu / thực hiện', tien:25000},
     ]},
    {id:'qt_duphong', ten:'Thoa vecni', nhom:[], truLab:false, labGY:[],
     buoc:[
      {b:'dp_tv',    t:'Tư vấn',     tt:10, p10:1, p30:3},
      {b:'dp_fluor', t:'Thoa vecni', tt:90, p10:9, p30:27},
     ]},
    {id:'qt_hot', ten:'Gắn hột', nhom:[], truLab:false, labGY:[],
     dv:['Gắn hột xoàn — hột của phòng nha','Gắn hột xoàn — hột của khách','Gắn hột (đá) thẩm mỹ'],
     buoc:[
      {b:'ho_tv',  t:'Tư vấn',            tt:10, p10:1, p30:3},
      {b:'dp_hot', t:'Gắn hột (mỗi lần)', tt:90, p10:9, p30:27},
     ]},
    {id:'qt_tay', ten:'Tẩy trắng', nhom:['Thẩm mỹ'], truLab:false, labGY:[],
     buoc:[
      {b:'ty_tv',  t:'Tư vấn',         tt:10, p10:1, p30:3,  tienTT:10000},
      {b:'ty_lam', t:'Làm tẩy trắng',  tt:90, p10:9, p30:27, tienTT:50000},
     ]},
    {id:'qt_implant', ten:'Implant', nhom:['Implant'], truLab:false, labGY:[],
     buoc:[
      {b:'im_tv',  t:'Tư vấn implant',          tien:300000},
      {b:'im_phu', t:'Phụ implant (mỗi trụ)',   tien:50000},
     ]},
    {id:'qt_tieuphau', ten:'Tiểu phẫu', nhom:[], truLab:false, labGY:[],
     dv:['Tiểu phẫu răng khôn lệch'],
     buoc:[{b:'tp_tv', t:'Tư vấn', tt:10, p10:1, p30:3}, {b:'tp_mo', t:'Mổ chính', tt:80, p10:8, p30:24},
           {b:'tp_phu', t:'Phụ tiểu phẫu', p10:1, p30:1}]},
    /* Chỉnh nha kéo dài cả năm nên chia theo MỐC điều trị, không chia theo từng lần hẹn.
       Mắc cài áp cho cả nhóm; khay trong suốt và chỉnh nha sớm gán theo danh mục riêng. */
    {id:'qt_cn_maccai', ten:'Chỉnh nha mắc cài', nhom:['Chỉnh nha'], truLab:true, labGY:[],
     buoc:[
      {b:'cm_tv',   t:'Tư vấn',                              tt:10, p10:1,   p30:3},
      {b:'cm_kh',   t:'Lấy dấu, ảnh, phim, lên kế hoạch',    tt:10, p10:1,   p30:3},
      {b:'cm_gan',  t:'Gắn khâu, mắc cài, dây đầu',          tt:25, p10:2.5, p30:7.5},
      {b:'cm_san',  t:'San đều răng xong',                   tt:15, p10:1.5, p30:4.5},
      {b:'cm_dong', t:'Đóng khoảng, chỉnh khớp cắn xong',    tt:20, p10:2,   p30:6},
      {b:'cm_ht',   t:'Hoàn thiện',                          tt:10, p10:1,   p30:3},
      {b:'cm_thao', t:'Tháo mắc cài, hàm duy trì',           tt:10, p10:1,   p30:3},
     ]},
    {id:'qt_cn_khay', ten:'Chỉnh nha khay trong suốt', nhom:[], truLab:true, labGY:[],
     dv:['Chỉnh nha khay trong suốt','Máng trong suốt'],
     buoc:[
      {b:'ck_tv',   t:'Tư vấn',                              tt:10, p10:1,   p30:3},
      {b:'ck_ld',   t:'Lấy dấu hoặc scan, ảnh, phim',        tt:10, p10:1,   p30:3},
      {b:'ck_kh',   t:'Lên và duyệt kế hoạch với hãng',      tt:20, p10:2,   p30:6},
      {b:'ck_gan',  t:'Gắn nút, giao khay đầu',              tt:20, p10:2,   p30:6},
      {b:'ck_nua1', t:'Xong nửa đầu số khay',                tt:15, p10:1.5, p30:4.5},
      {b:'ck_nua2', t:'Xong nửa sau số khay',                tt:10, p10:1,   p30:3},
      {b:'ck_ht',   t:'Tinh chỉnh, tháo nút, hàm duy trì',   tt:15, p10:1.5, p30:4.5},
     ]},
    {id:'qt_cn_som', ten:'Chỉnh nha sớm', nhom:[], truLab:true, labGY:[],
     dv:['Chỉnh nha sớm'],
     buoc:[
      {b:'cs_tv',   t:'Tư vấn',                 tt:10, p10:1,   p30:3},
      {b:'cs_ld',   t:'Lấy dấu, ảnh, phim',     tt:15, p10:1.5, p30:4.5},
      {b:'cs_giao', t:'Giao và chỉnh khí cụ',   tt:35, p10:3.5, p30:10.5},
      {b:'cs_theo', t:'Theo dõi giữa kỳ',       tt:20, p10:2,   p30:6},
      {b:'cs_kt',   t:'Kết thúc, duy trì',      tt:20, p10:2,   p30:6},
     ]},
    {id:'qt_nep', ten:'Nẹp răng chấn thương', nhom:[], truLab:false, labGY:[],
     dv:['Nẹp cố định răng chấn thương'],
     buoc:[
      {b:'ne_tv',   t:'Tư vấn',      tt:10, p10:1, p30:3},
      {b:'ne_lam',  t:'Nẹp cố định', tt:70, p10:7, p30:21},
      {b:'ne_thao', t:'Tháo nẹp',    tt:20, p10:2, p30:6},
     ]},
    {id:'qt_kham', ten:'Khám, cắt chỉ, tái khám', nhom:[], truLab:false,
     dv:['Khám + tư vấn + chụp phim','Cắt chỉ / tái khám', 'Cắt chỉ (điều trị tại nha khoa)', 'Cắt chỉ (điều trị nơi khác)', 'Tái khám'],
     khongChia:true, labGY:[], buoc:[]},

    /* ---- Răng trẻ em ----
       Nhóm này KHÔNG dùng một bộ công đoạn chung: gói chăm sóc, vệ sinh dự phòng,
       bọc mão và điều trị tủy ăn bốn mức khác hẳn nhau. Nên gán theo DANH MỤC RIÊNG,
       không gán theo nhóm (nhom để rỗng) — danh mục riêng thắng nhóm nên mỗi dịch vụ
       chạy đúng mức của nó. Điều trị tủy răng sữa và trám răng sữa thì dùng chung bộ
       của người lớn, gán ở phần dv của hai kỹ thuật đó. */
    {id:'qt_tre_goi', ten:'Gói chăm sóc răng miệng trẻ em', nhom:[], truLab:false, labGY:[],
     dv:['Gói chăm sóc Robot (1 năm)','Gói chăm sóc Siêu Nhân (1 năm)','Gói chăm sóc Super Man (1 năm)'],
     buoc:[{b:'tg_tv', t:'Tư vấn', p10:1, p30:1}]},
    {id:'qt_tre_dp', ten:'Vệ sinh & dự phòng răng trẻ em', nhom:[], truLab:false, labGY:[],
     dv:['Vệ sinh răng trẻ em','Phủ vecni fluor'],
     buoc:[{b:'td_tv', t:'Tư vấn', tt:10, p10:1, p30:3}, {b:'td_lam', t:'Thực hiện', tt:90, p10:9, p30:27}]},
    {id:'qt_tre_mao', ten:'Bọc mão răng sữa', nhom:[], truLab:true, labGY:[],
     dv:['Bọc mão kim loại răng sữa'],
     buoc:[{b:'tm_tv', t:'Tư vấn', tt:10, p10:1, p30:3}, {b:'tm_lam', t:'Thực hiện', tt:90, p10:9, p30:27}]},
  ],

  /* ---------- Nhóm lương và các mức bị trừ ----------
     Bảng 1 của tài liệu: người ở nhóm lương 30% mà ca đó giảm giá 20–30% thì chỉ còn
     ăn như nhóm 10%; giảm từ 50% trở lên thì không có hoa hồng; không có ảnh
     trước–sau thì nhóm 10% còn 7, nhóm 30% còn 20. Để sửa được vì đây là chính sách,
     không phải luật. */
  QUY_TAC: {giamNhe:10, giamNang:50, mucKhiGiam:10, khongAnh10:7, khongAnh30:20},
  quyTac(){ return Object.assign({}, this.QUY_TAC, (db.clinic || {}).hhQuyTac || {}); },
  /* Nhóm lương của một người; chưa đặt thì coi là 10% cho an toàn (trả thiếu còn bù được,
     trả dư rồi đòi lại thì không). */
  mucCua(st){
    const v = st && st.nhomHH != null && st.nhomHH !== '' ? +st.nhomHH : 10;
    return isNaN(v) || v < 0 ? 10 : v;
  },
  /* Nội suy giữa cột 10% và cột 30% cho một mức bất kỳ.
     M = 10 ra đúng a, M = 30 ra đúng b; dưới 10 thì co lại theo tỷ lệ cho về 0. */
  noiSuy(a, b, muc){
    a = +a || 0; b = +b || 0;
    const v = muc >= 10 ? a + (b - a) * (muc - 10) / 20 : a * muc / 10;
    return Math.max(0, +v.toFixed(4));
  },
  /* Ca này thực tế giảm bao nhiêu phần trăm — tính cả giảm theo % lẫn giảm bằng tiền */
  giamCua(t){
    const goc = (+t.donGia || 0) * (+t.sl || 1);
    if (!goc) return +t.giamPct || 0;
    return Math.max(0, Math.min(100, (1 - (+t.price || 0) / goc) * 100));
  },
  /* Nhân vào tiền công: 1 là ăn đủ, 0 là không có gì.
     Bảng 1 là mấy CỘT RỜI NHAU, không nói ca vừa giảm giá vừa thiếu ảnh thì tính sao.
     Ở đây lấy cột THẤP NHẤT áp dụng được. Nếu nhân chồng hai mức vào nhau thì có lúc
     bác sĩ nhận ít hơn phụ tá trên cùng một ca (33.000 so với 34.650) — vô lý. */
  heSo(t, st){
    if (!t) return 1;
    const qt = this.quyTac(), muc = this.mucCua(st);
    if (!muc) return 0;
    let eff = muc;
    const g = this.giamCua(t);
    if (g >= qt.giamNang) eff = 0;
    else if (g > qt.giamNhe) eff = Math.min(eff, qt.mucKhiGiam);
    if (t.coAnh === false) eff = Math.min(eff, this.noiSuy(qt.khongAnh10, qt.khongAnh30, muc));
    return eff / muc;
  },
  /* Vì sao bị trừ — để hiện ra cho người làm biết, đừng để họ tự đoán */
  lyDoTru(t, st){
    if (!t) return '';
    const qt = this.quyTac(), g = this.giamCua(t), ra = [];
    if (g >= qt.giamNang) ra.push('ca giảm ' + Math.round(g) + '% nên không có hoa hồng');
    else if (g > qt.giamNhe) ra.push('ca giảm ' + Math.round(g) + '% nên hạ về mức 10%');
    if (t.coAnh === false) ra.push('chưa có ảnh trước–sau');
    return ra.join(' · ');
  },

  ds(){ return (db.quyTrinh || []).filter(q => !q.an); },
  /* ---------- Tháo lắp: bán hàm, toàn hàm hay sửa hàm ----------
     Ba quy trình khác hẳn nhau về công đoạn và hoa hồng (qt_tlban / qt_tltoan / qt_suaham).
     Ca đang thuộc bộ khác thì ô chọn để "Giữ nguyên": lưu lại không được đổi bộ, đổi là
     mất các công đoạn đã tick.
     Nhóm "Phục hình tháo lắp" mặc định rơi vào toàn hàm, nên ca bán hàm phải chọn
     tay — lưu bằng qtId của hạng mục, chỗ tính hoa hồng đã đọc sẵn trường này. */
  KIEU_HAM: [['qt_tlban', 'Tháo lắp bán hàm'], ['qt_tltoan', 'Tháo lắp toàn hàm'],
    ['qt_suaham', 'Sửa hàm tháo lắp']],
  /* Đoán kiểu từ tên dịch vụ: danh mục đã gán bộ nào thì theo bộ đó, chưa gán mới nhìn
     chữ trong tên. Không rõ, hoặc bộ đó không có/đã bỏ, thì trả rỗng. */
  kieuHamTheoTen(ten){
    const k = Combo.norm(ten || ''); if (!k) return '';
    const q = this.chuCua(ten);
    const id = q && this.KIEU_HAM.some(([i]) => i === q.id) ? q.id
      : /toan ham/.test(k) ? 'qt_tltoan'
      : /ban ham|1 don vi|ham khung/.test(k) ? 'qt_tlban'
      : /sua ham|dem ham|va ham|rang roi|mac cai|\bmoc\b|\bluoi\b|\bron\b|chot bi/.test(k) ? 'qt_suaham' : '';
    const b = id && this.boId(id);
    return b && !b.an ? id : '';
  },
  laThaoLap(t){
    if (!t) return false;
    if (t.group === 'Phục hình tháo lắp') return true;
    const q = this.cua(t);
    return !!q && this.KIEU_HAM.some(([id]) => id === q.id);
  },
  kieuHamCua(t){
    const q = this.cua(t);
    return q && this.KIEU_HAM.some(([id]) => id === q.id) ? q.id : '';
  },
  chonKieuHam(t, onchange, ten){
    const cur = this.kieuHamCua(t);
    return `<select class="chon-kieu-ham"${ten ? ` name="${ten}"` : ''} onchange="${onchange || ''}" title="Mỗi kiểu khác công đoạn, khác hoa hồng">
      ${t && t.id && !cur ? '<option value="" selected>— Giữ nguyên —</option>' : ''}
      ${this.KIEU_HAM.filter(([id]) => this.boId(id) && !this.boId(id).an)
        .map(([id, nhan]) => `<option value="${id}"${cur === id ? ' selected' : ''}>${nhan}</option>`).join('')}
    </select>`;
  },
  datKieuHam(t, qtId){
    if (!t || !this.KIEU_HAM.some(([id]) => id === qtId) || t.qtId === qtId) return;
    t.qtId = qtId; t._up = Date.now();
  },
  dsAn(){ return (db.quyTrinh || []).filter(q => q.an); },
  /* Tìm cả kỹ thuật đã bỏ, để còn bấm "Dùng lại" được */
  boId(id){ return (db.quyTrinh || []).find(q => q.id === id) || null; },
  /* Quy trình dùng cho một hạng mục: gán tay thì theo đó, chưa gán thì đoán theo nhóm */
  cua(t){
    if (!t) return null;
    if (t.qtId) { const q = this.boId(t.qtId); return (q && !q.an) ? q : null; }
    /* Danh mục gán tay THẮNG nhóm dịch vụ. Nhổ răng khôn mọc lệch nằm trong nhóm
       "Nhổ răng" nhưng ăn hoa hồng theo kỹ thuật Tiểu phẫu — đoán theo nhóm thì
       không bao giờ ra đúng. Gán theo nhóm chỉ là lưới hứng cho phần còn lại. */
    const ten = Combo.norm(t.name || '');
    if (ten) {
      const q = this.ds().find(x => (x.dv || []).some(y => Combo.norm(y) === ten));
      if (q) return q;
    }
    return this.ds().find(q => (q.nhom||[]).includes(t.group)) || null;
  },
  /* Danh mục nào đang thuộc kỹ thuật khác — để cảnh báo, một dịch vụ chỉ nên thuộc một */
  chuCua(ten, tru){
    const k = Combo.norm(ten);
    return this.ds().find(x => x.id !== tru && (x.dv || []).some(y => Combo.norm(y) === k)) || null;
  },
  buocCua(q, b){ return q ? (q.buoc||[]).find(x => x.b === b) : null; },
  /* Tỷ lệ áp cho một người ở một bước. Tiền từng công đoạn dùng CHUNG cho cả phòng
     khám; thứ riêng của mỗi người chỉ là con số % trong hồ sơ. Bản cũ còn cho đặt
     riêng từng công đoạn (st.model.cd) — đã bỏ, vì hai cách chồng nhau thì cái riêng
     đè lên cái chung, sửa ô % mà tiền không đổi, không ai hiểu vì sao.
     buoc.p là của bản cũ hơn nữa, giữ để dữ liệu cũ không vỡ. */
  pctCua(st, buoc){
    const muc = this.mucCua(st);
    if (buoc.p10 != null || buoc.p30 != null) {
      return this.noiSuy(buoc.p10 != null ? buoc.p10 : buoc.p30,
                         buoc.p30 != null ? buoc.p30 : buoc.p10, muc);
    }
    return buoc.p != null ? +buoc.p : null;
  },
  /* Người ăn theo %: bác sĩ (kể cả chưa đặt mức), hoặc ai được đặt mức từ 30% trở lên
     (chủ phòng khám để chức vụ "Quản lý" mà vẫn làm bác sĩ). */
  anPhanTram(st){ return this.laBS(st) || this.mucCua(st) >= 30; },
  /* Tiền khoán của một bước cho một người; null = bước này tính theo % */
  khoanCua(buoc, st){
    if (buoc.tien != null) return +buoc.tien || 0;
    if (buoc.tienTT != null && !this.anPhanTram(st)) return +buoc.tienTT || 0;
    return null;
  },
  /* Dòng ghi thêm dưới tên công đoạn khi trợ thủ ăn khoán */
  dongTT(b){ return (b.them ? '<br><span class="sub-line">Cộng thêm khi có làm, không tính vào tổng</span>' : '')
    + this.dongKhoanTT(b); },
  dongKhoanTT(b){ return b.tien == null && b.tienTT != null
    ? `<br><span class="sub-line">Trợ thủ: ${money(b.tienTT)}/lần</span>` : ''; },
  /* Tiền công ĐẦY ĐỦ của một bước, chưa xét khách đã trả tới đâu */
  tienBuocDay(t, q, buoc, st){
    const khoan = this.khoanCua(buoc, st);
    if (khoan != null) return khoan;
    const goc = Math.max(0, (+t.price || 0) - (q && q.truLab ? (+t.tienLab || 0) : 0));
    const p = this.pctCua(st, buoc);
    return p == null ? 0 : goc * p / 100 * this.heSo(t, st);
  },
  /* Tiền công THỰC HƯỞNG = tiền đầy đủ × phần khách đã thanh toán cho hạng mục đó.
     Khách trả 60% thì mọi người trong ca cùng nhận 60%, trả nốt thì nhận nốt. */
  tienBuoc(t, q, buoc, st){
    return this.tienBuocDay(t, q, buoc, st) * this.tyLeThu(t);
  },

  /* ---------- Khách đã trả tới đâu cho từng hạng mục ----------
     Phiếu thu ghi theo khách chứ không theo từng hạng mục, nên phải rải tiền ra:
     phiếu nào có ghi nhóm dịch vụ thì rải vào hạng mục cùng nhóm trước, hết mới rải
     sang hạng mục khác; trong mỗi nhóm thì hạng mục làm trước được trả trước.
     Phiếu thu chuyển từ sổ cũ (old) không rải, vì đó là số dư đầu kỳ. */
  _thu: null,
  phanBoThu(){
    if (this._thu) return this._thu;
    const m = {}, theoKhach = {};
    db.treatments.forEach(t => {
      if (t.status === 'Báo giá') return;
      (theoKhach[t.customerId] = theoKhach[t.customerId] || []).push(t);
      m[t.id] = 0;
    });
    const sxNgay = (a, b) => (a.date || '') < (b.date || '') ? -1 : 1;
    Object.keys(theoKhach).forEach(cid => {
      const muc = theoKhach[cid].sort(sxNgay);
      db.receipts.filter(r => r.customerId === cid && !r.old && ptSong(r)).sort(sxNgay).forEach(r => {
        let con = +r.amount || 0;
        const rai = ds => ds.forEach(t => {
          if (con <= 0) return;
          const lay = Math.min(con, Math.max(0, (+t.price || 0) - m[t.id]));
          m[t.id] += lay; con -= lay;
        });
        /* Phiếu thu có ghi rõ thu cho hạng mục nào thì rải đúng vào đó trước — chính
           xác hơn hẳn việc đoán theo nhóm dịch vụ như trước. */
        if ((r.mucIds || []).length) rai(muc.filter(t => r.mucIds.includes(t.id)));
        if (r.group) rai(muc.filter(t => t.group === r.group));
        rai(muc);
      });
    });
    this._thu = m;
    return m;
  },
  daThu(t){ return t ? (this.phanBoThu()[t.id] || 0) : 0; },
  tyLeThu(t){
    if (!t || !(+t.price)) return 1;          /* giá 0 thì coi như không còn gì để thu */
    return Math.min(1, this.daThu(t) / (+t.price));
  },

  /* Ai hưởng một công đoạn đã ghi. Một người: trọn phần. Hai bác sĩ cùng làm (s2): mỗi
     người NỬA tiền công, tính theo mức % của chính người đó. Bước khoán cũng chia đôi. */
  nguoiCua(x){
    if (!x || !x.s) return x && x.s2 ? [{s: x.s2, phan: 1}] : [];
    return x.s2 && x.s2 !== x.s ? [{s: x.s, phan: 0.5}, {s: x.s2, phan: 0.5}] : [{s: x.s, phan: 1}];
  },
  /* Mọi người trong danh sách đều đã có phần ở công đoạn này chưa */
  coPhan(x, ds){ const co = this.nguoiCua(x).map(p => p.s); return ds.every(s => co.includes(s)); },

  /* Các lần làm công đoạn trong tháng, kèm tiền — dùng cho bảng lương và bảng hoa hồng */
  congThang(month, staffId){
    const ra = [];
    db.treatments.forEach(t => {
      const q = this.cua(t); if (!q) return;
      (t.cd || []).forEach(x => {
        if (!x.d || monthOf(x.d) !== month) return;
        /* Nhóm đánh dấu "không chia" thì doanh thu tính chung cho phòng khám,
           không ai được hoa hồng — kể cả khi lỡ ghi công đoạn. */
        if (q.khongChia) return;
        const buoc = this.buocCua(q, x.b); if (!buoc) return;
        /* Hạng mục bảo hành tự nó không có tiền công (kể cả bước đặt tiền cố định) —
           BS làm bảo hành chỉ nhận phần chuyển từ lần làm trước, ở dưới. */
        const nguoi = this.nguoiCua(x);
        (nguoi.length ? nguoi : [{s: x.s, phan: 1}]).forEach(p => {
          if (staffId && p.s !== staffId) return;
          const dong = {t, q, buoc, staffId: p.s, date: x.d,
            tien: t.baoHanh ? 0 : this.tienBuoc(t, q, buoc, staffById(p.s)) * p.phan};
          if (p.phan < 1) dong.chung = nguoi.find(n => n.s !== p.s).s;
          ra.push(dong);
        });
      });
    });
    /* Bảo hành do BS khác làm: trừ BS cũ, cộng BS làm bảo hành, tính vào tháng làm bảo hành */
    this.chuyenBaoHanh().forEach(x => {
      if (!x.date || monthOf(x.date) !== month) return;
      if (staffId && x.staffId !== staffId) return;
      ra.push(x);
    });
    return ra.sort((a,b) => a.date < b.date ? 1 : -1);
  },
  hoaHong(staffId, month){ return this.congThang(month, staffId).reduce((s,x) => s + x.tien, 0); },

  /* ---------- Bảo hành: nối với lần làm trước, chuyển tiền công giữa bác sĩ ----------
     Hạng mục tick Bảo hành (giá 0) được nối với hạng mục làm trước trên CÙNG RĂNG của
     cùng khách. Cùng bác sĩ làm lại thì không đổi gì. Bác sĩ khác làm bảo hành thì phần
     tiền công bác sĩ cũ đã hưởng ở lần trước bị trừ, chuyển sang bác sĩ làm bảo hành —
     ghi vào tháng làm bảo hành (tháng cũ đã chốt lương thì không sửa lại). Phụ tá giữ
     nguyên. Bảo hành nhiều lần thì tiền đi theo người làm gần nhất. */
  laBS(st){ return !!st && /bác sĩ/i.test(st.role || ''); },
  ngayLam(t){
    const ds = (t.cd || []).map(x => x.d).filter(Boolean).sort();
    return ds.length ? ds[ds.length - 1] : (t.date || '');
  },
  /* Bác sĩ đã làm hạng mục: lấy theo công đoạn; chưa ghi công đoạn thì lấy BS điều trị */
  bsLam(t){
    const ds = [];
    (t.cd || []).forEach(x => this.nguoiCua(x).forEach(p => { if (this.laBS(staffById(p.s)) && !ds.includes(p.s)) ds.push(p.s); }));
    if (!ds.length && t.doctorId) ds.push(t.doctorId);
    return ds;
  },
  /* Các hạng mục có thể là "lần trước" của một hạng mục bảo hành — gần nhất, cùng tên trước */
  ungVienBaoHanh(w){
    const rang = Tooth.rangCua(w);
    if (!w || !w.customerId || !rang.length) return [];
    const moc = w.date || todayISO();
    const ten = (w.name || '').trim().toLowerCase();
    const diem = t => ((t.name || '').trim().toLowerCase() === ten ? 2 : 0) + (t.group && t.group === w.group ? 1 : 0);
    return db.treatments.filter(t => t.id !== w.id && t.customerId === w.customerId && !t.baoHanh
        && t.status !== 'Báo giá' && (t.date || '') <= moc
        && Tooth.rangCua(t).some(n => rang.includes(n)))
      .sort((a, b) => diem(b) - diem(a) || (this.ngayLam(a) < this.ngayLam(b) ? 1 : -1));
  },
  /* bhGoc: id hạng mục gốc do người dùng chọn; '-' là cố ý không nối; trống thì tự tìm */
  gocBaoHanh(w){
    if (!w || !w.baoHanh || w.bhGoc === '-') return null;
    if (w.bhGoc) { const o = db.treatments.find(t => t.id === w.bhGoc); if (o) return o; }
    return this.ungVienBaoHanh(w)[0] || null;
  },
  /* Ai làm bảo hành, ngày nào: BS ghi ở công đoạn; chưa ghi thì BS điều trị + ngày hạng mục.
     ds là đủ các BS cùng làm (một hoặc hai người), s là người đầu */
  nguoiBaoHanh(w){
    const bs = x => this.nguoiCua(x).map(p => p.s).filter(s => this.laBS(staffById(s)));
    const x = (w.cd || []).filter(x => x.d && bs(x).length).sort((a, b) => a.d < b.d ? -1 : 1)[0];
    if (x) return {s: bs(x)[0], d: x.d, ds: bs(x)};
    return {s: w.doctorId || '', d: w.date || '', ds: w.doctorId ? [w.doctorId] : []};
  },
  /* Mọi dòng chuyển tiền bảo hành (mọi tháng), cùng dạng với dòng của congThang */
  chuyenBaoHanh(){
    const ra = [], theoGoc = {};
    db.treatments.forEach(w => {
      if (!w.baoHanh || w.status === 'Báo giá') return;
      const o = this.gocBaoHanh(w); if (!o) return;
      (theoGoc[o.id] = theoGoc[o.id] || {o, ws: []}).ws.push(w);
    });
    Object.values(theoGoc).forEach(({o, ws}) => {
      const q = this.cua(o); if (!q || q.khongChia) return;
      /* Mỗi công đoạn bác sĩ đã làm ở lần trước là một khoản, nhớ ai đang giữ khoản đó */
      const khoan = (o.cd || []).map(x => {
        const buoc = this.buocCua(q, x.b); if (!buoc) return null;
        const giu = this.nguoiCua(x).filter(p => this.laBS(staffById(p.s)))
          .map(p => ({s: p.s, tien: this.tienBuoc(o, q, buoc, staffById(p.s)) * p.phan})).filter(p => p.tien);
        return {buoc, giu};
      }).filter(k => k && k.giu.length);
      if (!khoan.length) return;
      ws.map(w => ({w, n: this.nguoiBaoHanh(w)})).filter(x => x.n.s && x.n.d)
        .sort((a, b) => a.n.d < b.n.d ? -1 : 1)
        .forEach(({w, n}) => khoan.forEach(k => {
          /* cùng bác sĩ (hoặc cùng cặp bác sĩ): không đổi gì */
          if (k.giu.length === n.ds.length && k.giu.every(p => n.ds.includes(p.s))) return;
          /* Người làm bảo hành giữ trọn khoản, hai người thì chia đôi: ai đang cầm dư thì chuyển bớt */
          const moi = k.giu.reduce((s, p) => s + p.tien, 0) / n.ds.length;
          const dangCo = s => (k.giu.find(p => p.s === s) || {tien: 0}).tien;
          const du = k.giu.map(p => ({s: p.s, con: p.tien - (n.ds.includes(p.s) ? moi : 0)}));
          const thieu = n.ds.map(s => ({s, con: moi - dangCo(s)}));
          const chuyen = (tu, sang, tien) => {
            const bh = {w, goc: o, tu, sang};
            ra.push({t: o, q, buoc: k.buoc, staffId: tu,   date: n.d, tien: -tien, bh});
            ra.push({t: o, q, buoc: k.buoc, staffId: sang, date: n.d, tien,        bh});
          };
          du.forEach(a => thieu.forEach(b => {
            const tien = Math.min(a.con, b.con);
            if (tien > 0.001) { chuyen(a.s, b.s, tien); a.con -= tien; b.con -= tien; }
          }));
          k.giu = n.ds.map(s => ({s, tien: moi}));
        }));
    });
    return ra;
  },

  /* Ba ô chữ của một dòng công đoạn: mức, tiền đủ 100%, tiền thực nhận. Hai người cùng
     làm thì hiện phần của từng người, đã chia đôi */
  chuBuoc(t, q, b, x, ty){
    const ds = this.nguoiCua(x).map(p => ({st: staffById(p.s), phan: p.phan})).filter(p => p.st);
    /* Chưa chọn người làm thì để gạch ngang, đừng hiện số — hiện số lúc chưa có ai
       trông như đã có người được trả, mà thật ra là tiền giả định ở mức 10%. */
    if (!ds.length) return {ty: this.moTaBuoc(b) + ' (10% · 30%)', day: '—', thuc: '—'};
    const mo = st => this.moTaBuocCho(b, st) + (this.khoanCua(b, st) != null ? '' : ' · ' + this.mucCua(st) + '%');
    const day = ds.map(p => this.tienBuocDay(t, q, b, p.st) * p.phan);
    return {
      ty: ds.length > 1 ? [...new Set(ds.map(p => mo(p.st)))].join(' / ') + ' · chia đôi' : mo(ds[0].st),
      day: day.map(money).join(' + '), thuc: day.map(n => money(n * ty)).join(' + ')};
  },

  /* ---------- Ghi công đoạn đã làm trên một hạng mục ---------- */
  ghi(tid){
    const t = db.treatments.find(x => x.id === tid); if (!t) return;
    const q = this.cua(t);
    const c = custById(t.customerId);
    const nv = db.staff.filter(s => s.active !== false && !laDemo(s));
    if (!q) {
      App.modal('Công đoạn — ' + t.name, `
        <div class="note-block">Dịch vụ này thuộc nhóm <b>${h(t.group||'—')}</b>, chưa gắn quy trình công đoạn nào.</div>
        <div class="f full" style="margin-top:10px"><label>Chọn quy trình áp dụng</label>
          <select id="qtChon">${this.ds().map(x=>`<option value="${x.id}">${h(x.ten)}</option>`).join('')}</select></div>
        <div class="form-actions full"><button class="btn" onclick="App.closeModal()">Hủy</button>
          <button class="btn primary" onclick="QT.ganQT('${tid}')">Áp dụng</button></div>`);
      return;
    }
    if (q.khongChia) {
      App.modal('Công đoạn — ' + t.name, `
        <div class="note-block">Nhóm <b>${h(t.group || q.ten)}</b> được đặt là
          <b>không chia hoa hồng</b> — doanh thu tính chung cho cả phòng khám, không cần ghi tên bác sĩ.</div>
        <div class="note-block">Muốn đổi thì vào <b>Cài đặt → Bảng giá dịch vụ → Nhóm dịch vụ</b>,
          mở nhóm này rồi bỏ đánh dấu.</div>
        <div class="form-actions"><button class="btn primary" onclick="App.closeModal()">Đã hiểu</button></div>`);
      return;
    }
    const daLam = t.cd || [];
    const ty = this.tyLeThu(t), thu = this.daThu(t);
    const rows = q.buoc.filter(b => !b.cu || daLam.some(y => y.b === b.b)).map(b => {
      const x = daLam.find(y => y.b === b.b) || {};
      const chu = this.chuBuoc(t, q, b, x, ty);
      /* Người đã nghỉ mà từng làm bước này thì vẫn phải có trong ô chọn, không thì lưu lại là mất tên */
      const chonNguoi = id => db.staff.filter(s => nv.includes(s) || s.id === id).map(s =>
        `<option value="${s.id}"${id===s.id?' selected':''}>${h(s.name)}${
          s.nhomHH != null && s.nhomHH !== '' ? ' — ' + QT.mucCua(s) + '%' : ''}</option>`).join('');
      return `<tr>
        <td><label style="display:flex;gap:8px;align-items:center;cursor:pointer">
          <input type="checkbox" name="lam" value="${b.b}"${b.them || b.cu ? ' data-them="1"' : ''}${x.s?' checked':''} onchange="QT.tickBuoc(this,'${tid}')"> <b>${h(b.t)}</b></label>
          ${b.them ? '<span class="sub-line">Cộng thêm, tick khi có làm · </span>' : ''}<span class="sub-line" id="ty_${b.b}">${chu.ty}</span></td>
        <td data-l="Người làm"><select name="ng_${b.b}" onchange="QT.doiNguoi(this,'${b.b}','${tid}')">
          <option value="">— chọn người làm —</option>
          ${chonNguoi(x.s)}</select>
          <select name="ng2_${b.b}" title="Người cùng làm, tiền công chia đôi" style="margin-top:4px" onchange="QT.doiNguoi2(this,'${b.b}','${tid}')">
          <option value="">+ người thứ 2 (chia đôi)</option>
          ${chonNguoi(x.s2)}</select></td>
        <td data-l="Ngày"><input type="date" name="ngay_${b.b}" value="${h(x.d||todayISO())}"></td>
        <td class="r num" data-l="Đủ 100%" id="day_${b.b}">${chu.day}</td>
        <td class="r num" data-l="Thực nhận" style="font-weight:600" id="thuc_${b.b}">${chu.thuc}</td></tr>`;
    }).join('');
    const goc = Math.max(0, (+t.price||0) - (q.truLab ? (+t.tienLab||0) : 0));
    App.modal('Công đoạn — ' + t.name + (t.tooth ? ' (R' + t.tooth + ')' : ''), `
    <form class="form-grid" onsubmit="QT.ghiSave(event,'${tid}')">
      <div class="note-block full">Khách: <b>${h(c?c.name:'')}</b> · Quy trình: <b>${h(q.ten)}</b> ·
        Giá dịch vụ: <b>${money(t.price)}</b>${q.truLab && !Perm.xemGiaLab() ? ' · đã trừ tiền lab trước khi tính %' : q.truLab?` · Tiền lab: <b>${money(t.tienLab||0)}</b> → tính % trên <b id="qtGoc">${money(goc)}</b>`:''}</div>
      <div class="note-block full" style="border-color:var(--accent)">Khách đã thanh toán cho hạng mục này:
        <b>${money(thu)} / ${money(t.price)}</b> = <b>${Math.round(ty*100)}%</b>.
        Tiền công mọi người nhận <b>đúng bằng phần khách đã trả</b>; khách trả nốt thì phần còn lại tự cộng vào.</div>
      <div class="f full"><div class="check-row">
        <label><input type="checkbox" name="coAnh"${t.coAnh===false?'':' checked'} onchange="QT.tinhLai('${tid}')"> Ca này <b>có ảnh trước – sau</b></label></div>
        <div class="combo-hint">Bỏ tick thì hoa hồng cả ca bị hạ xuống
          ${this.quyTac().khongAnh10}% / ${this.quyTac().khongAnh30}% theo quy tắc phòng khám.</div></div>
      ${(() => { const g = this.giamCua(t), r = this.quyTac();
        if (g <= r.giamNhe) return '';
        return `<div class="note-block full warn-block">Ca này giảm <b>${Math.round(g)}%</b> —
          ${g >= r.giamNang ? 'theo quy tắc thì <b>không có hoa hồng</b>.'
                            : `hoa hồng bị hạ về mức <b>${r.mucKhiGiam}%</b>.`}</div>`; })()}
      ${q.truLab && Perm.xemGiaLab()?`<div class="f full"><label>Tiền lab (trừ trước khi tính %)${t.tenLab ? ' — ' + h(t.tenLab) : ''}</label>
        ${Tien.o('tienLab', t.tienLab||0, `oninput="QT.tinhLai('${tid}')"`)}</div>`:''}
      <div class="f full"><label>Làm xong hết trong một lần hẹn?</label>
        <div class="form-actions" style="justify-content:flex-start;gap:6px;flex-wrap:wrap">
          <select id="nguoiTatCa" style="max-width:260px">
            <option value="">— chọn người làm tất cả —</option>
            ${nv.map(s => `<option value="${s.id}">${h(s.name)}${s.nhomHH != null && s.nhomHH !== '' ? ' — ' + QT.mucCua(s) + '%' : ''}</option>`).join('')}
          </select>
          <button type="button" class="btn" onclick="QT.chonTatCa('${tid}')">Chọn tất cả công đoạn</button>
          <button type="button" class="btn" onclick="QT.boTatCa('${tid}')">Bỏ chọn hết</button></div>
        <div class="combo-hint">Ca làm gọn trong một buổi thì chọn người rồi bấm <b>Chọn tất cả</b> —
          khỏi tick từng dòng. Chọn xong vẫn sửa lại từng dòng được.</div></div>
      <div class="full"><div class="tbl-wrap"><table class="bang-cd">
        <thead><tr><th>Công đoạn</th><th>Người làm</th><th>Ngày</th><th class="r">Đủ 100%</th><th class="r">Thực nhận</th></tr></thead>
        <tbody>${rows}</tbody></table></div></div>
      <div class="f full"><label>Đổi quy trình áp dụng</label>
        <select name="qtId">${this.ds().map(x=>`<option value="${x.id}"${x.id===q.id?' selected':''}>${h(x.ten)}</option>`).join('')}</select></div>
      <div class="form-actions full">
        <button type="button" class="btn" onclick="App.closeModal()">Hủy</button>
        <button class="btn primary">Lưu công đoạn</button></div>
    </form>`);
  },
  /* Ca làm gọn một buổi: tick hết công đoạn và gán cùng một người, khỏi bấm từng dòng */
  chonTatCa(tid){
    const f = document.querySelector('#modalBody form'); if (!f) return;
    const ai = (document.getElementById('nguoiTatCa') || {}).value || '';
    if (!ai) { App.toast('Chọn người làm trước đã'); return; }
    /* Phần cộng thêm (đặt chốt / đổi vật liệu) chỉ tính khi có làm thật: không tự tick,
       nhưng đã tick sẵn thì gán người như các dòng khác. */
    let n = 0, sot = false;
    f.querySelectorAll('[name="lam"]').forEach(x => {
      if (x.dataset.them && !x.checked) { sot = true; return; }
      x.checked = true; n++;
      const o = f.querySelector(`select[name="ng_${x.value}"]`); if (o) o.value = ai;
      const o2 = f.querySelector(`select[name="ng2_${x.value}"]`); if (o2) o2.value = '';
    });
    this.tinhLai(tid);
    App.toast('Đã gán ' + n + ' công đoạn cho ' + ((staffById(ai) || {}).name || '')
      + (sot ? '. Có phần cộng thêm thì tick riêng' : ''));
  },
  /* Tick một công đoạn: chưa có người làm thì tự điền (người ở ô "làm tất cả",
     không thì người của dòng gần nhất đã chọn). Không có ai để điền thì đưa ô
     người làm ra giữa màn hình — trên điện thoại ô này dễ nằm khuất, lễ tân tick
     xong bấm lưu là công đoạn bị bỏ qua vì thiếu người. */
  tickBuoc(cb, tid){
    const f = cb.form; if (!f) return;
    const sel = f.querySelector('[name="ng_' + cb.value + '"]');
    if (cb.checked && sel && !sel.value) {
      let ai = (document.getElementById('nguoiTatCa') || {}).value || '';
      if (!ai) {
        const ds = [...f.querySelectorAll('select[name^="ng_"]')];
        const i = ds.indexOf(sel);
        const truoc = ds.slice(0, i).reverse().find(x => x.value);
        const sau = ds.slice(i + 1).find(x => x.value);
        ai = (truoc || sau || {}).value || '';
      }
      if (ai) sel.value = ai;
      else {
        sel.scrollIntoView({block: 'center', behavior: 'smooth'});
        sel.classList.add('can-chon');
        App.toast('Chọn người làm cho công đoạn này');
      }
    }
    if (sel && sel.value) sel.classList.remove('can-chon');
    this.tinhLai(tid);
  },
  /* Chọn người làm thì tự tick công đoạn đó; bỏ người thì bỏ tick */
  doiNguoi(sel, b, tid){
    const cb = sel.form && sel.form.querySelector('[name="lam"][value="' + b + '"]');
    if (cb) cb.checked = !!sel.value;
    const o2 = sel.form && sel.form.querySelector('[name="ng2_' + b + '"]');
    if (o2 && (!sel.value || o2.value === sel.value)) o2.value = '';
    sel.classList.remove('can-chon');
    this.tinhLai(tid);
  },
  /* Người cùng làm: chưa có người thứ nhất thì người này là người thứ nhất */
  doiNguoi2(sel, b, tid){
    const o1 = sel.form && sel.form.querySelector('[name="ng_' + b + '"]');
    if (o1 && sel.value) {
      if (!o1.value) { o1.value = sel.value; sel.value = ''; this.doiNguoi(o1, b, tid); return; }
      if (o1.value === sel.value) { sel.value = ''; App.toast('Người này đã là người làm của công đoạn rồi'); }
      const cb = sel.form.querySelector('[name="lam"][value="' + b + '"]');
      if (cb && sel.value) cb.checked = true;
    }
    this.tinhLai(tid);
  },
  boTatCa(tid){
    const f = document.querySelector('#modalBody form'); if (!f) return;
    f.querySelectorAll('[name="lam"]').forEach(x => { x.checked = false; });
    f.querySelectorAll('select[name^="ng_"],select[name^="ng2_"]').forEach(x => { x.value = ''; });
    this.tinhLai(tid);
  },

  /* Tính lại cả bảng ngay khi lễ tân đổi người làm, sửa tiền lab hoặc bỏ tick ảnh —
     không phải lưu rồi mở lại mới thấy số. Chỉ đọc form, KHÔNG ghi gì vào db. */
  tinhLai(tid){
    const t = db.treatments.find(x => x.id === tid); if (!t) return;
    const f = document.querySelector('#modalBody form'); if (!f) return;
    const q = (f.qtId && this.boId(f.qtId.value)) || this.cua(t); if (!q) return;
    const tam = Object.assign({}, t);
    if (f.tienLab) tam.tienLab = num(f.tienLab.value);
    tam.coAnh = !!f.querySelector('[name="coAnh"]:checked');
    const ty = this.tyLeThu(t);
    (q.buoc || []).forEach(b => {
      const gt = ten => (f.querySelector('[name="' + ten + b.b + '"]') || {}).value || '';
      const chu = this.chuBuoc(tam, q, b, {s: gt('ng_'), s2: gt('ng2_')}, ty);
      const oTy = document.getElementById('ty_' + b.b);
      const oDay = document.getElementById('day_' + b.b);
      const oThuc = document.getElementById('thuc_' + b.b);
      if (oTy) oTy.textContent = chu.ty;
      if (oDay) oDay.textContent = chu.day;
      if (oThuc) oThuc.textContent = chu.thuc;
    });
    const goc = Math.max(0, (+t.price || 0) - (q.truLab ? (+tam.tienLab || 0) : 0));
    const oGoc = document.getElementById('qtGoc');
    if (oGoc) oGoc.textContent = money(goc);
  },
  ganQT(tid){
    const t = db.treatments.find(x => x.id === tid);
    t.qtId = document.getElementById('qtChon').value;
    save(); App.closeModal(); this.ghi(tid);
  },
  ghiSave(ev, tid){
    ev.preventDefault();
    const f = ev.target, t = db.treatments.find(x => x.id === tid);
    const d = Object.fromEntries(new FormData(f).entries());
    if (d.tienLab != null) t.tienLab = num(d.tienLab);
    t.qtId = d.qtId;
    t.coAnh = !!f.querySelector('[name="coAnh"]:checked');
    const lam = [...f.querySelectorAll('[name="lam"]:checked')].map(x => x.value);
    const thieu = [];
    t.cd = lam.map(b => {
      const s = (f.querySelector(`[name="ng_${b}"]`)||{}).value || '';
      if (!s) thieu.push(b);
      const s2 = (f.querySelector(`[name="ng2_${b}"]`)||{}).value || '';
      const x = {b, s, d: (f.querySelector(`[name="ngay_${b}"]`)||{}).value || todayISO()};
      if (s && s2 && s2 !== s) x.s2 = s2;
      return x;
    }).filter(x => x.s);
    save(); App.closeModal(); App.render();
    App.toast(thieu.length ? 'Đã lưu — ' + thieu.length + ' công đoạn chưa chọn người làm nên bỏ qua'
                           : 'Đã lưu công đoạn ✓');
  },

  /* ---------- Công đoạn của MỘT nhóm dịch vụ ----------
     Cách phòng khám muốn quản lý: nhóm dịch vụ mang bộ công đoạn, dịch vụ nào nằm
     trong nhóm thì ăn theo bộ đó. Bên trong vẫn là một "kỹ thuật" gắn với nhóm —
     chưa có thì tạo luôn, khỏi bắt người dùng hiểu thêm một khái niệm nữa. */
  choNhom(g){
    let q = this.ds().find(x => (x.nhom || []).includes(g));
    if (!q) {
      q = {id: 'qt' + uid(), ten: g, nhom: [g], dv: [], labGY: [], buoc: [],
           truLab: /sứ|tháo lắp|implant/i.test(g)};
      db.quyTrinh.push(q);
      save();
    }
    return q;
  },
  /* Mở màn công đoạn của một kỹ thuật theo id — dùng cho những kỹ thuật gán theo
     danh mục riêng, không thuộc nhóm nào nên không mở từ bảng Nhóm dịch vụ được. */
  bangKT(qid){
    const q = this.boId(qid); if (!q) { App.toast('Không tìm thấy'); return; }
    const g = (q.nhom || [])[0];
    if (g) { this.bangNhom(g); return; }
    this._veNhom = null;
    App.modal('Công đoạn & hoa hồng — ' + q.ten, `
      <div class="note-block mb">Kỹ thuật này áp theo <b>danh mục riêng</b>, không theo nhóm dịch vụ.
        Áp cho: ${(q.dv || []).length ? (q.dv).map(h).join(' · ') : '<i>chưa gán danh mục nào</i>'}</div>
      ${(q.buoc || []).length ? `<div class="tbl-wrap"><table style="min-width:480px">
        <thead><tr><th>Công đoạn</th><th class="r">Lương 10%</th><th class="r">Lương 30%</th><th></th></tr></thead>
        <tbody>${q.buoc.map((b, i) => b.cu ? '' : `<tr><td>${h(b.t)}${this.dongTT(b)}</td>
          <td class="r num">${b.tien != null ? money(b.tien) : (b.p10 != null ? b.p10 : (b.p || 0)) + '%'}</td>
          <td class="r num">${b.tien != null ? money(b.tien) : (b.p30 != null ? b.p30 : (b.p || 0)) + '%'}</td>
          <td style="white-space:nowrap">
            <button class="btn small" ${this.buocKe(q, i, -1) < 0 ? 'disabled' : ''} onclick="QT.buocDoiCho('${q.id}',${i},-1)">↑</button>
            <button class="btn small" ${this.buocKe(q, i, 1) < 0 ? 'disabled' : ''} onclick="QT.buocDoiCho('${q.id}',${i},1)">↓</button>
            <button class="btn small" onclick="QT.buocForm('${q.id}','${b.b}')">Sửa</button></td></tr>`).join('')}</tbody></table></div>`
        : '<div class="note-block warn-block">Chưa có công đoạn nào.</div>'}
      <div class="form-actions" style="margin-top:12px;flex-wrap:wrap;gap:6px">
        <button class="btn primary" onclick="QT.buocForm('${q.id}')">${IC.plus} Thêm công đoạn</button>
        <button class="btn" onclick="QT.qtForm('${q.id}')">Sửa danh mục áp dụng</button>
        <span class="spacer"></span>
        <button class="btn" onclick="App.closeModal()">Xong</button></div>`);
  },
  bangNhom(g){
    if (!Perm.can('caidat')) { App.toast('Chỉ quản lý mới sửa được'); return; }
    const q = this.choNhom(g);
    this._veNhom = g;
    const dv = (db.services || []).filter(x => x.group === g);
    const tong = this.tongPct(q);
    App.modal('Công đoạn & hoa hồng — ' + g, `
      ${q.khongChia ? `<div class="note-block warn-block mb">Nhóm này đang đặt <b>không chia hoa hồng</b>:
        doanh thu tính chung cho cả phòng khám, không cần ghi tên bác sĩ và không ai được phần.
        Bộ công đoạn bên dưới (nếu có) sẽ bị bỏ qua.</div>` : ''}
      ${(() => {
        /* Đếm đúng số dịch vụ THẬT SỰ ăn theo bộ chung — món nào đã có kỹ thuật riêng
           nhận thì không tính vào, không thì câu này nói sai. */
        const soRieng = dv.filter(x => QT.ds().some(k => k.id !== q.id
          && (k.dv || []).some(y => Combo.norm(y) === Combo.norm(x.name)))).length;
        const soChung = dv.length - soRieng;
        return `<div class="note-block mb">${soChung
          ? `<b>${soChung} dịch vụ</b> trong nhóm này ăn theo bộ công đoạn dưới đây${soRieng ? `, ${soRieng} dịch vụ còn lại có mức riêng (xem cuối trang)` : ''}.`
          : `Cả <b>${dv.length} dịch vụ</b> trong nhóm này đều đã có <b>mức riêng</b> (xem cuối trang) — bộ công đoạn dưới đây hiện không áp cho món nào.`}
          Ai làm công đoạn nào thì hưởng phần đó; một ca chia được cho nhiều người.
          ${q.truLab ? 'Nhóm này <b>trừ tiền lab trước rồi mới tính %</b>.' : ''}</div>`;
      })()}
      ${(q.buoc || []).length ? `<div class="tbl-wrap"><table style="min-width:520px">
        <thead><tr><th>Công đoạn</th><th class="r">Tỷ trọng</th><th class="r">Lương 10%</th><th class="r">Lương 30%</th><th></th></tr></thead>
        <tbody>${q.buoc.map((b, i) => b.cu ? '' : `<tr><td>${h(b.t)}${this.dongTT(b)}</td>
          <td class="r num">${b.tien != null ? '—' : (b.tt != null ? (b.them ? '+' : '') + b.tt + '%' : '—')}</td>
          <td class="r num">${b.tien != null ? money(b.tien) : (b.p10 != null ? b.p10 : (b.p || 0)) + '%'}</td>
          <td class="r num">${b.tien != null ? money(b.tien) : (b.p30 != null ? b.p30 : (b.p || 0)) + '%'}</td>
          <td style="white-space:nowrap">
            <button class="btn small" ${this.buocKe(q, i, -1) < 0 ? 'disabled' : ''} onclick="QT.buocDoiCho('${q.id}',${i},-1)">↑</button>
            <button class="btn small" ${this.buocKe(q, i, 1) < 0 ? 'disabled' : ''} onclick="QT.buocDoiCho('${q.id}',${i},1)">↓</button>
            <button class="btn small" onclick="QT.buocForm('${q.id}','${b.b}')">Sửa</button></td></tr>`).join('')}</tbody>
        <tfoot><tr><td><b>Cộng</b></td><td class="r num"><b>${tong}%</b></td><td class="r num">${+(tong*0.1).toFixed(1)}%</td>
          <td class="r num">${+(tong*0.3).toFixed(1)}%</td><td></td></tr></tfoot></table></div>`
        : '<div class="note-block warn-block">Chưa có công đoạn nào — mọi dịch vụ trong nhóm này hiện <b>không chia hoa hồng cho ai</b>.</div>'}
      <div class="form-actions" style="margin-top:12px;flex-wrap:wrap;gap:6px">
        <button class="btn primary" onclick="QT.buocForm('${q.id}')">${IC.plus} Thêm công đoạn</button>
        <button class="btn" onclick="QT.truLabDoi('${q.id}')">${q.truLab ? 'Bỏ trừ tiền lab' : 'Trừ tiền lab trước khi tính %'}</button>
        <button class="btn ${q.khongChia ? 'danger' : ''}" onclick="QT.chiaDoi('${q.id}')">${
          q.khongChia ? 'Cho chia hoa hồng lại' : 'Không chia hoa hồng (tính chung phòng khám)'}</button>
        <span class="spacer"></span>
        <button class="btn" onclick="QT._veNhom=null;Svc.nhomBang()">Xong</button></div>
      ${(() => {
        /* Dịch vụ nào trong nhóm đã bị một kỹ thuật khác "nhận riêng" thì nó KHÔNG ăn
           theo bộ trên — phải nói rõ, không thì nhìn vào tưởng cả nhóm chạy như nhau. */
        const rieng = dv.map(x => ({x, q: QT.ds().find(k => (k.dv || []).some(y => Combo.norm(y) === Combo.norm(x.name)))}))
          .filter(o => o.q && o.q.id !== q.id);
        const chung = dv.filter(x => !rieng.some(o => o.x.id === x.id));
        return `${chung.length ? `<div class="sub-line" style="margin-top:10px">Áp bộ trên cho:
            ${chung.slice(0,10).map(x=>h(x.name)).join(' · ')}${chung.length>10?' … và '+(chung.length-10)+' dịch vụ nữa':''}</div>` : ''}
          ${rieng.length ? `<div class="note-block" style="margin-top:10px">Những dịch vụ sau
            <b>không theo bộ trên</b> mà có mức riêng:<br>
            ${rieng.map(o => `• ${h(o.x.name)} → <b>${h(o.q.ten)}</b>
              <button class="btn small" onclick="QT.bangKT('${o.q.id}')">Xem</button>`).join('<br>')}</div>` : ''}`;
      })()}`);
  },
  /* Đổi thứ tự công đoạn — thứ tự này là thứ tự làm thật ở ghế nên phải sửa được */
  buocDoiCho(qid, i, huong){
    const q = this.boId(qid); if (!q || !q.buoc) return;
    const j = this.buocKe(q, i, huong);
    if (j < 0) return;
    const t = q.buoc[i]; q.buoc[i] = q.buoc[j]; q.buoc[j] = t;
    q._up = Date.now();
    save();
    if (this._veNhom) this.bangNhom(this._veNhom); else this.bang();
  },
  chiaDoi(qid){
    const q = this.boId(qid); if (!q) return;
    q.khongChia = !q.khongChia; q._up = Date.now();
    save();
    App.toast(q.khongChia ? 'Nhóm này không chia hoa hồng nữa — doanh thu tính chung phòng khám'
                          : 'Nhóm này chia hoa hồng theo công đoạn trở lại');
    if (this._veNhom) this.bangNhom(this._veNhom); else this.bang();
  },
  truLabDoi(qid){
    const q = this.boId(qid); if (!q) return;
    q.truLab = !q.truLab; q._up = Date.now();
    save();
    if (this._veNhom) this.bangNhom(this._veNhom); else this.bang();
  },

  /* ---------- Cài đặt quy trình (quản lý) ---------- */
  bang(){
    if (!Perm.can('caidat')) { App.toast('Chỉ quản lý mới sửa được quy trình'); return; }
    const an = this.dsAn();
    App.modal('Quy trình & tỷ lệ hoa hồng theo công đoạn', `
      <div class="note-block mb">Mỗi <b>kỹ thuật</b> (quy trình) gồm nhiều công đoạn. Ai làm công đoạn nào thì
        hưởng phần đó — một ca chia được cho nhiều người. Phục hình thì <b>trừ tiền lab rồi mới tính %</b>.
        Muốn một người có tỷ lệ riêng thì sửa trong <b>hồ sơ nhân viên</b>.</div>
      <div class="note-block mb">Người làm thuộc <b>nhóm lương 10%</b> hay <b>30%</b> thì ăn theo cột tương ứng —
        đặt trong hồ sơ từng nhân viên. Ca có giảm giá hoặc thiếu ảnh trước–sau thì bị hạ,
        theo <button class="link-btn" onclick="QT.quyTacForm()">quy tắc này</button>.</div>
      <div class="form-actions" style="justify-content:flex-start;margin-bottom:12px;flex-wrap:wrap;gap:6px">
        <button class="btn primary" onclick="QT.qtForm()">${IC.plus} Thêm kỹ thuật</button>
        <button class="btn" onclick="QT.napMau()">Nạp lại theo bảng tính lương</button>
        ${(() => { const n = QT.soatCu().suaDuoc.length + QT.soatCu().tuDat.length;
          return n ? `<button class="btn danger" onclick="QT.hopSoatCu()">Soát tỷ trọng (${n} công đoạn sai)</button>` : ''; })()}</div>
      ${this.ds().length ? '' : '<div class="note-block warn-block mb">Chưa có kỹ thuật nào. Bấm <b>Thêm kỹ thuật</b> để tạo, không thì không tính được hoa hồng theo công đoạn.</div>'}
      ${this.ds().map(q => `<div class="rx mb"><div class="rx-head">
          <b>${h(q.ten)}</b> <span class="sub-line">${q.truLab?'· trừ tiền lab trước':''}
          ${(q.nhom||[]).length?'· nhóm: '+h(q.nhom.join(', ')):'· chưa gắn nhóm dịch vụ'}${
          (q.dv||[]).length?' · '+q.dv.length+' danh mục riêng':''}</span>
          <span class="spacer"></span><span class="pill ${this.tongPct(q)>100?'danger':'mutedp'}">${this.tongPct(q)}%</span></div>
        <div class="card-b">${(q.buoc||[]).length ? `<div class="tbl-wrap"><table style="min-width:520px">
          <thead><tr><th>Công đoạn</th><th class="r">Tỷ trọng</th><th class="r">Lương 10%</th><th class="r">Lương 30%</th><th></th></tr></thead>
          <tbody>${q.buoc.filter(b=>!b.cu).map(b=>`<tr><td>${h(b.t)}${this.dongTT(b)}</td>
            <td class="r num">${b.tien!=null?'—':(b.tt!=null?(b.them?'+':'')+b.tt+'%':'—')}</td>
            <td class="r num">${b.tien!=null?money(b.tien):(b.p10!=null?b.p10:(b.p||0))+'%'}</td>
            <td class="r num">${b.tien!=null?money(b.tien):(b.p30!=null?b.p30:(b.p||0))+'%'}</td>
            <td><button class="btn small" onclick="QT.buocForm('${q.id}','${b.b}')">Sửa</button></td></tr>`).join('')}</tbody></table></div>`
          : '<div class="sub-line">Chưa có công đoạn nào — chưa chia hoa hồng được.</div>'}
          <div class="form-actions" style="justify-content:flex-start;margin-top:8px;flex-wrap:wrap;gap:6px">
            <button class="btn small" onclick="QT.buocForm('${q.id}')">${IC.plus} Thêm công đoạn</button>
            <button class="btn small" onclick="QT.qtForm('${q.id}')">Sửa kỹ thuật</button>
            <button class="btn small danger" onclick="QT.qtDel('${q.id}')">Bỏ kỹ thuật này</button></div>
        </div></div>`).join('')}
      ${an.length ? `<div class="note-block"><b>Kỹ thuật đã bỏ</b> — phần đã đặt vẫn còn, bấm là dùng lại được:<br>
        ${an.map(q => `<span style="display:inline-block;margin:6px 8px 0 0">${h(q.ten)}
          <button class="btn small" onclick="QT.qtDungLai('${q.id}')">Dùng lại</button></span>`).join('')}</div>` : ''}`);
  },
  /* Ba loại công đoạn: thường; "them" = cộng thêm khi có làm (đặt chốt / đổi vật liệu),
     không nằm trong tổng; "cu" = dòng ngừng dùng, chỉ giữ để ca đã ghi tính đúng tiền. */
  buocThuong(q){ return ((q && q.buoc) || []).filter(b => !b.them && !b.cu); },
  /* Dòng cũ có thể đã ghi THAY cho một công đoạn thường (trám có chốt thay trám kết thúc) */
  maTuongDuong(q, ma){ return [ma].concat(((q && q.buoc) || []).filter(b => b.cu && b.thay === ma).map(b => b.b)); },
  demXong(q, t){ return this.buocThuong(q).filter(b =>
    this.maTuongDuong(q, b.b).some(ma => (t.cd || []).some(x => x.b === ma))).length; },
  /* Vị trí công đoạn kế bên đang hiện, bỏ qua dòng ngừng dùng; hết thì -1 */
  buocKe(q, i, huong){
    let j = i + huong;
    while (q.buoc[j] && q.buoc[j].cu) j += huong;
    return q.buoc[j] ? j : -1;
  },
  tongPct(q){ return +this.buocThuong(q).reduce((s,b) => s + (b.tt != null ? +b.tt : (b.p || 0)), 0).toFixed(1); },
  /* Mô tả một công đoạn cho gọn: trả khoán thì ghi tiền, còn lại ghi cả hai nhóm lương */
  moTaBuoc(b){
    if (b.tien != null) return money(b.tien) + '/lần';
    if (b.p10 != null || b.p30 != null) return (b.p10 != null ? b.p10 : 0) + '% · ' + (b.p30 != null ? b.p30 : 0) + '%'
      + (b.tienTT != null ? ' · trợ thủ ' + money(b.tienTT) + '/lần' : '');
    return (b.p || 0) + '%';
  },
  moTaBuocCho(b, st){
    const khoan = this.khoanCua(b, st);
    if (khoan != null) return money(khoan) + '/lần';
    const p = this.pctCua(st, b);
    return (p == null ? 0 : p) + '%';
  },
  buocForm(qid, bid){
    const q = this.boId(qid); const b = bid ? this.buocCua(q, bid) : {};
    App.modal((bid?'Sửa':'Thêm') + ' công đoạn — ' + q.ten, `
    <form class="form-grid" onsubmit="QT.buocSave(event,'${qid}','${bid||''}')">
      <div class="f full"><label>Tên công đoạn</label><input name="t" required value="${h(b.t||'')}"></div>
      <div class="f"><label>Tỷ trọng trong cả ca (%)</label>
        <input type="number" name="tt" step="0.5" min="0" max="100" value="${b.tt!=null?b.tt:''}" placeholder="Vd: 30"
               oninput="QT.doiTT(this)"></div>
      <div class="f"><label>Người nhóm lương 10% ăn (%)</label>
        <input type="number" name="p10" step="0.1" min="0" max="100" value="${b.p10!=null?b.p10:(b.p!=null?b.p:'')}"></div>
      <div class="f"><label>Người nhóm lương 30% ăn (%)</label>
        <input type="number" name="p30" step="0.1" min="0" max="100" value="${b.p30!=null?b.p30:(b.p!=null?b.p:'')}"></div>
      <div class="f"><label>Hoặc trả khoán theo lần (₫)</label>${Tien.o('tien', b.tien!=null?b.tien:'')}</div>
      <div class="f"><label>Riêng trợ thủ: trả khoán theo lần (₫)</label>${Tien.o('tienTT', b.tienTT!=null?b.tienTT:'')}</div>
      <div class="f full"><div class="check-row"><label><input type="checkbox" name="them" value="1"${b.them ? ' checked' : ''}>
        Phần <b>cộng thêm</b> khi có làm, không tính vào tổng tỷ trọng</label></div></div>
      <div class="note-block full">Gõ <b>tỷ trọng</b> thì hai ô dưới tự điền (tỷ trọng × 10% và × 30%) — sửa đè lên được
        nếu bảng của phòng khám ghi khác. Có <b>tiền khoán</b> thì mọi phần trăm bị bỏ qua, dùng cho
        tư vấn implant, phụ implant, PRF. Ô <b>riêng trợ thủ</b>: trợ thủ, phụ tá, lễ tân nhận đúng số tiền đó,
        còn bác sĩ vẫn ăn theo phần trăm, dùng cho tẩy trắng.</div>
      <div class="form-actions full">
        ${bid?`<button type="button" class="btn danger" onclick="QT.buocDel('${qid}','${bid}')">Xóa</button><span class="spacer"></span>`:''}
        <button type="button" class="btn" onclick="QT._veNhom?QT.bangNhom(QT._veNhom):QT.bang()">Quay lại</button><button class="btn primary">Lưu</button></div>
    </form>`);
  },
  /* Gõ tỷ trọng thì điền sẵn hai ô nhóm lương — đỡ phải bấm máy tính */
  doiTT(o){
    const f = o.form, v = parseFloat(o.value);
    if (isNaN(v)) return;
    if (f.p10) f.p10.value = +(v * 0.1).toFixed(2);
    if (f.p30) f.p30.value = +(v * 0.3).toFixed(2);
  },
  buocSave(ev, qid, bid){
    ev.preventDefault();
    const d = Object.fromEntries(new FormData(ev.target).entries());
    const q = this.boId(qid);
    const tien = num(d.tien), tienTT = num(d.tienTT);
    const so = k => (d[k] === '' || d[k] == null) ? null : num(d[k]);
    const p10 = so('p10'), p30 = so('p30'), tt = so('tt');
    if (!tien && p10 == null && p30 == null) {
      App.toast('Phải nhập phần trăm cho ít nhất một nhóm lương, hoặc tiền khoán'); return;
    }
    const o = {t: (d.t||'').trim()};
    if (d.them) o.them = 1;
    if (tien) o.tien = tien;
    else {
      if (tt != null) o.tt = tt;
      o.p10 = p10 != null ? p10 : 0;
      o.p30 = p30 != null ? p30 : 0;
      if (tienTT) o.tienTT = tienTT;
    }
    let b = bid && this.buocCua(q, bid);
    if (b) { delete b.p; delete b.p10; delete b.p30; delete b.tt; delete b.tien; delete b.tienTT; delete b.them; Object.assign(b, o); }
    else q.buoc.push(Object.assign({b: 'b' + uid()}, o));
    q._up = Date.now();
    save();
    if (this._veNhom) this.bangNhom(this._veNhom); else this.bang();
    App.toast('Đã lưu công đoạn ✓');
  },

  /* ---------- Quy tắc trừ (Bảng 1 của tài liệu) ---------- */
  quyTacForm(){
    const r = this.quyTac();
    App.modal('Quy tắc hạ hoa hồng', `
    <form class="form-grid" onsubmit="QT.quyTacSave(event)">
      <div class="note-block full">Theo bảng tính lương của phòng khám: ca giảm giá nhiều hoặc thiếu ảnh
        trước–sau thì người làm ăn ít đi. Đây là chính sách của phòng khám nên sửa được.</div>
      <div class="f"><label>Giảm tới mức này thì vẫn ăn đủ (%)</label>
        <input type="number" name="giamNhe" min="0" max="100" value="${r.giamNhe}"></div>
      <div class="f"><label>Giảm quá mức trên thì hạ về nhóm (%)</label>
        <input type="number" name="mucKhiGiam" min="0" max="100" value="${r.mucKhiGiam}"></div>
      <div class="f"><label>Giảm từ mức này trở lên thì không có hoa hồng (%)</label>
        <input type="number" name="giamNang" min="0" max="100" value="${r.giamNang}"></div>
      <div class="f"></div>
      <div class="f"><label>Không có ảnh — nhóm 10% còn (%)</label>
        <input type="number" name="khongAnh10" step="0.5" min="0" max="100" value="${r.khongAnh10}"></div>
      <div class="f"><label>Không có ảnh — nhóm 30% còn (%)</label>
        <input type="number" name="khongAnh30" step="0.5" min="0" max="100" value="${r.khongAnh30}"></div>
      <div class="note-block full">Bảng gốc không nói rõ ca giảm trong khoảng <b>trên 30% tới dưới 50%</b> thì sao,
        nên phần mềm đang xếp chung với nhóm "giảm nhiều" — tức hạ về ${r.mucKhiGiam}%. Muốn khác thì sửa ô trên.</div>
      <div class="form-actions full">
        <button type="button" class="btn" onclick="QT._veNhom?QT.bangNhom(QT._veNhom):QT.bang()">Quay lại</button><button class="btn primary">Lưu</button></div>
    </form>`);
  },
  quyTacSave(ev){
    ev.preventDefault();
    const d = Object.fromEntries(new FormData(ev.target).entries());
    db.clinic.hhQuyTac = {};
    Object.keys(this.QUY_TAC).forEach(k => { if (d[k] !== '' && d[k] != null) db.clinic.hhQuyTac[k] = num(d[k]); });
    save(); this.bang(); App.toast('Đã lưu quy tắc ✓');
  },

  /* ---------- Nạp lại bảng gốc ----------
     Vòng nạp lúc mở app chỉ thêm kỹ thuật CÒN THIẾU, nên bản cũ đã nằm trong máy sẽ
     không tự đổi theo. Phải có nút bấm tay, và nói rõ cái gì bị ghi đè. */
  /* ---------- Soát công đoạn còn ở dạng cũ ----------
     Công đoạn chỉ có mỗi trường `p` là công đoạn CHƯA TỪNG được sửa kể từ khi tách
     hai nhóm lương: buocSave() luôn ghi p10 và p30, không bao giờ ghi p. Nên `p` còn
     sót lại tức là dữ liệu cũ của bản phần mềm đời trước.
     Nguy ở chỗ pctCua() không thấy p10/p30 thì lấy thẳng `p` làm phần trăm ăn, mà con
     số nằm trong `p` lại là TỶ TRỌNG. Phục hình sứ: Mài cùi tỷ trọng 30 đang được trả
     thành 30% doanh thu ròng, trong khi bảng lương của phòng khám ghi 3%. */
  dangCu(b){ return b && b.tien == null && b.p10 == null && b.p30 == null && b.p != null; },
  mauCua(qid, bid){
    const m = this.MAU.find(x => x.id === qid);
    return m ? (m.buoc || []).find(x => x.b === bid) : null;
  },
  soatCu(){
    const suaDuoc = [], tuDat = [];
    (db.quyTrinh || []).forEach(q => (q.buoc || []).forEach(b => {
      if (!this.dangCu(b)) return;
      const m = this.mauCua(q.id, b.b);
      (m ? suaDuoc : tuDat).push({q, b, m});
    }));
    return {suaDuoc, tuDat};
  },
  hopSoatCu(){
    const {suaDuoc, tuDat} = this.soatCu();
    if (!suaDuoc.length && !tuDat.length) {
      App.modal('Không có gì phải sửa', `
        <div class="alert-line"><span class="alert-ico info">\u2713</span>
          <div>Mọi công đoạn đều đã có phần trăm riêng cho hai nhóm lương. Cột
            <b>Tỷ trọng</b> nào còn trống chỉ là chưa ai điền, không ảnh hưởng tiền.</div></div>
        <div class="form-actions"><button class="btn" onclick="App.closeModal()">Đóng</button></div>`);
      return;
    }
    const hang = o => `<tr>
      <td>${h(o.q.ten)}<br><span class="sub-line">${h(o.b.t)}</span></td>
      <td class="r num" style="color:var(--danger)"><b>${o.b.p}%</b></td>
      <td class="r num">${o.m ? o.m.p10 + '%' : '—'}</td>
      <td class="r num">${o.m ? o.m.p30 + '%' : '—'}</td>
      <td class="r num">${o.m && o.m.tt != null ? o.m.tt + '%' : '—'}</td></tr>`;
    App.modal('Soát tỷ trọng và phần trăm hoa hồng', `
      <div class="note-block warn-block">Những công đoạn dưới đây còn ở <b>dạng cũ</b>: chỉ có một mức chung,
        chưa tách hai nhóm lương. Phần mềm đang lấy thẳng con số đó làm <b>phần trăm doanh thu được hưởng</b> —
        nhưng con số đó vốn là <b>tỷ trọng</b>, nên đang trả cao gấp nhiều lần.
        Cột đỏ là mức đang trả, ba cột sau là mức đúng theo
        <b>BẢNG TÍNH LƯƠNG THEO %</b> của phòng khám.</div>
      ${suaDuoc.length ? `<div class="tbl-wrap"><table><thead><tr>
          <th>Kỹ thuật / công đoạn</th><th class="r">Đang trả</th>
          <th class="r">Đúng · nhóm 10%</th><th class="r">Đúng · nhóm 30%</th><th class="r">Tỷ trọng</th>
        </tr></thead><tbody>${suaDuoc.map(hang).join('')}</tbody></table></div>` : ''}
      ${tuDat.length ? `<div class="note-block" style="margin-top:10px">
        <b>${tuDat.length} công đoạn</b> không có trong bảng lương gốc (anh tự thêm) nên phần mềm
        <b>không tự sửa</b> — phải tự đặt lại bằng nút Sửa:<br>
        ${tuDat.map(o => '• ' + h(o.q.ten) + ' → ' + h(o.b.t) + ' (đang trả <b>' + o.b.p + '%</b>)').join('<br>')}</div>` : ''}
      <div class="form-actions">
        <button type="button" class="btn" onclick="App.closeModal()">Để sau</button>
        ${suaDuoc.length ? `<button class="btn primary" onclick="QT.suaCu()">Sửa ${suaDuoc.length} công đoạn theo bảng lương</button>` : ''}
      </div>`);
  },
  suaCu(){
    if (!Perm.can('caidat')) { App.toast('Chỉ quản lý mới sửa được'); return; }
    const {suaDuoc} = this.soatCu();
    suaDuoc.forEach(({b, m}) => {
      delete b.p;
      if (m.tt != null) b.tt = m.tt;
      b.p10 = m.p10; b.p30 = m.p30;
    });
    save(); App.render();
    App.modal('Đã sửa xong', `
      <div class="alert-line"><span class="alert-ico info">\u2713</span>
        <div>Đã đưa <b>${suaDuoc.length}</b> công đoạn về đúng bảng lương của phòng khám,
          và điền luôn cột <b>Tỷ trọng</b>.</div></div>
      <div class="note-block" style="margin-top:10px">Hoa hồng các tháng trước được tính lại theo mức mới
        ngay khi mở bảng lương. Kỳ lương nào đã <b>chốt</b> thì giữ nguyên con số đã chốt.</div>
      <div class="form-actions"><button class="btn primary" onclick="App.closeModal();QT.bang()">Xem lại bảng</button></div>`);
  },

  napMau(){
    if (!Perm.can('caidat')) { App.toast('Chỉ quản lý mới nạp được'); return; }
    const co = this.MAU.filter(m => (db.quyTrinh||[]).some(q => q.id === m.id)).length;
    if (!confirm('Nạp lại ' + this.MAU.length + ' kỹ thuật theo BẢNG TÍNH LƯƠNG THEO % của phòng khám?\n\n'
      + co + ' kỹ thuật đang có sẽ bị GHI ĐÈ tên, tỷ trọng và phần trăm hai nhóm lương.\n'
      + 'Kỹ thuật anh tự thêm và tỷ lệ riêng của từng người vẫn giữ nguyên.')) return;
    this.MAU.forEach(m => {
      const i = (db.quyTrinh||[]).findIndex(q => q.id === m.id);
      const moi = JSON.parse(JSON.stringify(m));
      if (i < 0) db.quyTrinh.push(moi);
      else {
        /* giữ lại việc gắn nhóm nếu quản lý đã chỉnh tay khác bản gốc */
        const cu = db.quyTrinh[i];
        if ((cu.nhom||[]).length && JSON.stringify(cu.nhom) !== JSON.stringify(m.nhom)) moi.nhom = cu.nhom;
        delete moi.an;
        db.quyTrinh[i] = moi;
      }
    });
    save(); this.bang(); App.toast('Đã nạp ' + this.MAU.length + ' kỹ thuật ✓');
  },
  buocDel(qid, bid){
    const q = this.boId(qid), b = this.buocCua(q, bid);
    const dung = db.treatments.filter(t => (t.cd||[]).some(x => x.b === bid)).length;
    if (!confirm('Xóa công đoạn "' + b.t + '"?' + (dung ? '\n\n' + dung + ' hạng mục đã ghi công đoạn này, phần hoa hồng đó sẽ không còn được tính.' : ''))) return;
    q.buoc = q.buoc.filter(x => x.b !== bid);
    save();
    if (this._veNhom) this.bangNhom(this._veNhom); else this.bang();
    App.toast('Đã xóa');
  },
  /* Thêm mới hoặc sửa một kỹ thuật. Không truyền qid thì là thêm mới. */
  _dvTam: [],
  /* Danh sách danh mục đang sửa giữ tạm ở đây, chốt xuống q.dv lúc bấm Lưu */
  dvThem(){
    const o = document.querySelector('#cbQTDv .combo-input');
    const ten = ((o || {}).value || '').trim();
    if (!ten) { App.toast('Gõ tên dịch vụ trước đã'); return; }
    if (this._dvTam.some(x => Combo.norm(x) === Combo.norm(ten))) { App.toast('Đã có trong danh sách'); return; }
    this._dvTam.push(ten);
    if (o) o.value = '';
    this.veDv();
  },
  dvBo(i){ this._dvTam.splice(i, 1); this.veDv(); },
  veDv(qid){
    const o = document.getElementById('qtDvList'); if (!o) return;
    o.innerHTML = this._dvTam.length
      ? this._dvTam.map((x, i) => {
          const chu = this.chuCua(x, qid || (this._dvQid || ''));
          return `<span class="pill ${chu ? 'warn' : 'mutedp'}" style="margin:0 6px 6px 0;display:inline-block">
            ${h(x)}${chu ? ' — đang thuộc ' + h(chu.ten) : ''}
            <button type="button" class="link-btn" onclick="QT.dvBo(${i})">✕</button></span>`;
        }).join('')
      : '<span class="sub-line">Chưa gán danh mục nào — kỹ thuật này chỉ áp theo nhóm dịch vụ ở trên.</span>';
  },
  qtForm(qid){
    const q = (qid && this.boId(qid)) || {};
    this._dvTam = (q.dv || []).slice();
    this._dvQid = qid || '';
    setTimeout(() => this.veDv(qid), 0);
    App.modal((qid ? 'Sửa kỹ thuật — ' + q.ten : 'Thêm kỹ thuật'), `
    <form class="form-grid" onsubmit="QT.qtSave(event,'${qid||''}')">
      <div class="f full"><label>Tên kỹ thuật</label>
        <input name="ten" required value="${h(q.ten||'')}" placeholder="Vd: Nhổ răng khôn, Trám răng, Cạo vôi…"></div>
      <div class="f full"><label>Hạng mục thuộc những nhóm này sẽ tự dùng kỹ thuật trên</label>
        <div class="check-list">${NHOM_DV.map(g => {
          const chu = this.ds().find(x => x.id !== qid && (x.nhom||[]).includes(g));
          return `<label><input type="checkbox" name="nhom" value="${h(g)}"${(q.nhom||[]).includes(g)?' checked':''}> ${h(g)}${
            chu ? ` <span class="sub-line">— đang thuộc ${h(chu.ten)}</span>` : ''}</label>`;
        }).join('')}</div>
        <div class="combo-hint">Một nhóm chỉ thuộc được một kỹ thuật. Tick vào nhóm đang thuộc kỹ thuật khác
          thì nhóm đó được chuyển hẳn sang đây.</div></div>
      <div class="f full"><label>Danh mục riêng thuộc kỹ thuật này</label>
        ${Combo.html('cbQTDv', '', '', Svc.goiY(1), 'Gõ tên dịch vụ rồi bấm Thêm…', null, '')}
        <div class="form-actions" style="justify-content:flex-start;margin-top:6px">
          <button type="button" class="btn small" onclick="QT.dvThem()">${IC.plus} Thêm danh mục</button></div>
        <div id="qtDvList" style="margin-top:8px"></div>
        <div class="combo-hint">Dùng khi một dịch vụ <b>không ăn theo nhóm của nó</b> — ví dụ
          "Nhổ răng khôn mọc lệch" nằm trong nhóm Nhổ răng nhưng phải tính theo kỹ thuật Tiểu phẫu.
          Danh mục gán ở đây <b>được ưu tiên hơn</b> cách gán theo nhóm.</div></div>
      <div class="f full"><div class="check-row">
        <label><input type="checkbox" name="truLab"${q.truLab?' checked':''}> Trừ tiền lab trước khi tính %</label></div>
        <div class="combo-hint">Bật cho phục hình sứ, tháo lắp — những món phải trả tiền cho labo.</div></div>
      ${qid ? '' : '<div class="note-block full">Tạo xong thì nhớ <b>thêm công đoạn</b> cho nó, chưa có công đoạn thì chưa chia hoa hồng được.</div>'}
      <div class="form-actions full">
        ${qid ? `<button type="button" class="btn danger" onclick="QT.qtDel('${qid}')">Bỏ kỹ thuật này</button><span class="spacer"></span>` : ''}
        <button type="button" class="btn" onclick="QT._veNhom?QT.bangNhom(QT._veNhom):QT.bang()">Quay lại</button><button class="btn primary">Lưu</button></div>
    </form>`);
  },
  qtSave(ev, qid){
    ev.preventDefault();
    const f = ev.target, d = Object.fromEntries(new FormData(f).entries());
    const ten = (d.ten || '').trim();
    if (!ten) { App.toast('Phải đặt tên kỹ thuật'); return; }
    const nhom = [...f.querySelectorAll('[name="nhom"]:checked')].map(x => x.value);
    const truLab = !!f.querySelector('[name="truLab"]:checked');
    const dv = (this._dvTam || []).slice();
    let q = qid && this.boId(qid);
    if (q) Object.assign(q, {ten, nhom, truLab, dv});
    else { q = {id: 'qt' + uid(), ten, nhom, truLab, dv, labGY: [], buoc: []}; db.quyTrinh.push(q); }
    /* Một danh mục chỉ thuộc một kỹ thuật, cùng lý do với nhóm dịch vụ */
    let goDV = 0;
    this.ds().forEach(x => {
      if (x.id === q.id) return;
      const truoc = (x.dv || []).length;
      x.dv = (x.dv || []).filter(y => !dv.some(z => Combo.norm(z) === Combo.norm(y)));
      goDV += truoc - x.dv.length;
    });
    /* cua() lấy kỹ thuật ĐẦU TIÊN khớp nhóm, nên để hai kỹ thuật cùng ôm một nhóm là
       hoa hồng chạy theo cái nào xếp trước — khó lần ra. Gỡ nhóm khỏi những cái kia. */
    let go = 0;
    this.ds().forEach(x => {
      if (x.id === q.id) return;
      const truoc = (x.nhom || []).length;
      x.nhom = (x.nhom || []).filter(g => !nhom.includes(g));
      go += truoc - x.nhom.length;
    });
    save(); this.bang();
    App.toast((qid ? 'Đã lưu kỹ thuật ✓' : 'Đã thêm kỹ thuật ✓')
      + (go ? ' — chuyển ' + go + ' nhóm' : '') + (goDV ? ' — chuyển ' + goDV + ' danh mục' : ''));
  },
  qtDel(qid){
    const q = this.boId(qid); if (!q) return;
    const ma = new Set((q.buoc || []).map(b => b.b));
    const dung = db.treatments.filter(t => (t.cd || []).some(x => ma.has(x.b))).length;
    if (!confirm('Bỏ kỹ thuật "' + q.ten + '"?'
      + (dung ? '\n\n' + dung + ' hạng mục đã ghi công đoạn của kỹ thuật này. Bỏ đi thì phần hoa hồng đó KHÔNG còn được tính nữa, kể cả những tháng đã qua.' : '')
      + '\n\nPhần đã đặt vẫn được giữ lại — bấm "Dùng lại" là khôi phục.')) return;
    q.an = 1;
    save(); this.bang(); App.toast('Đã bỏ "' + q.ten + '"');
  },
  qtDungLai(qid){
    const q = this.boId(qid); if (!q) return;
    delete q.an;
    save(); this.bang(); App.toast('Đã dùng lại "' + q.ten + '" ✓');
  },

  /* ---------- Bảng hoa hồng theo công đoạn ---------- */
  bangThang(month){
    const ds = this.congThang(month);
    if (!ds.length) return '<div class="sub-line">Chưa ghi công đoạn nào trong tháng này. Vào tab Điều trị, bấm một hạng mục rồi chọn <b>Công đoạn</b>.</div>';
    return `<div class="tbl-wrap"><table style="min-width:720px">
      <thead><tr><th>Ngày</th><th>Người làm</th><th>Khách · hạng mục</th><th>Công đoạn</th><th class="r">Tỷ lệ</th><th class="r">Khách đã trả</th><th class="r">Tiền công</th></tr></thead>
      <tbody>${ds.map(x => {
        const st = staffById(x.staffId), c = custById(x.t.customerId);
        if (x.bh) {
          const ten = id => { const s = staffById(id); return s ? s.name : '?'; };
          return `<tr><td class="num">${fmtD(x.date)}</td>
          <td><b>${h(st?st.name:'?')}</b></td>
          <td>${h(c?c.name:'?')}<br><span class="sub-line">Bảo hành ${h(x.bh.w.name)}${x.bh.w.tooth?' — R'+h(x.bh.w.tooth):''}
            · lần trước ${h(x.t.name)} ${fmtD(this.ngayLam(x.t))}</span></td>
          <td>${h(x.buoc.t)}<br><span class="sub-line">${x.tien < 0 ? 'Trừ — chuyển cho ' + h(ten(x.bh.sang)) + ' làm bảo hành'
            : 'Nhận từ ' + h(ten(x.bh.tu)) + ' (bảo hành)'}</span></td>
          <td class="r num">—</td><td class="r num">—</td>
          <td class="r num" style="font-weight:600${x.tien < 0 ? ';color:var(--danger,#c0392b)' : ''}">${money(x.tien)}</td></tr>`;
        }
        const p = this.pctCua(st, x.buoc), khoan = this.khoanCua(x.buoc, st) != null;
        return `<tr><td class="num">${fmtD(x.date)}</td>
          <td><b>${h(st?st.name:'?')}</b></td>
          <td>${h(c?c.name:'?')}<br><span class="sub-line">${h(x.t.name)}${x.t.tooth?' — R'+h(x.t.tooth):''}</span></td>
          <td>${h(x.buoc.t)}<br><span class="sub-line">${h(x.q.ten)}</span></td>
          <td class="r num">${khoan?'theo lần':p+'%'}${x.chung ? `<br><span class="sub-line">chia đôi với ${h((staffById(x.chung) || {}).name || '?')}</span>` : ''}
            ${(() => { const ld = khoan ? '' : this.lyDoTru(x.t, st); return ld ? `<br><span class="sub-line">${h(ld)}</span>` : ''; })()}</td>
          <td class="r num">${Math.round(this.tyLeThu(x.t)*100)}%</td>
          <td class="r num" style="font-weight:600">${money(x.tien)}</td></tr>`;
      }).join('')}</tbody></table></div>`;
  },
};

/* ================= Đặt hẹn online =================
   Khách tự đặt hẹn qua một trang riêng, không cần đăng nhập. Trang đó chỉ hỏi máy chủ
   "ngày này giờ nào đã kín" (không lấy tên ai), rồi chỉ cho chọn khung giờ còn trống
   trong giờ làm việc. Đặt xong rơi vào danh sách chờ, lễ tân duyệt thì mới thành lịch
   hẹn chính thức. */
const DatHen = {
  BUOC: 30,                       /* mỗi khung 30 phút */
  key: 'nkhb_dathen_da_xem',

  /* ---------- Khung giờ ---------- */
  /* Các mốc giờ trong ca làm việc, bỏ giờ nghỉ trưa */
  khungGio(ngay){
    const ca = Att.ca(ngay || todayISO()), ra = [];
    ca.forEach(c => { for (let t = c.s; t + this.BUOC <= c.e; t += this.BUOC) ra.push(t); });
    return ra;
  },
  /* Mỗi khung có mấy hẹn đè lên. Tính theo khoảng giờ giao nhau: hẹn 08:15 vẫn chiếm
     khung 08:00 và 08:30, không chỉ những hẹn rơi đúng mốc 30 phút. */
  ban(khung, lich){
    const dem = {};
    (lich || []).forEach(a => {
      const b = hm2m(a.gio); if (b == null) return;
      const het = b + (+a.dur || 30);
      khung.forEach(t => { if (t < het && t + this.BUOC > b) dem[t] = (dem[t] || 0) + 1; });
    });
    return dem;
  },
  soGhe(){ return (typeof CHAIRS !== 'undefined' ? CHAIRS.length : 2); },

  /* Khung còn nhận được khách, kèm số chỗ còn lại */
  slotTrong(ngay, lich, batDauTu){
    const khung = this.khungGio(ngay), dem = this.ban(khung, lich), ghe = this.soGhe();
    const homNay = ngay === todayISO();
    const bayGio = hm2m(nowHM());
    return khung.map(t => ({
      t, hm: m2hm(t),
      con: Math.max(0, ghe - (dem[t] || 0)),
      quaGio: ngay < todayISO() || (homNay && t <= bayGio + (batDauTu || 0)),
    }));
  },

  /* ---------- Trang đặt hẹn của khách (#book) ---------- */
  trangKhach(){
    const ngay = this.ngayChon();
    const st = App.state.bkStatus || {};
    if (!st.xong) this.napGio(ngay);
    const cl = db.clinic || {};
    return `<div style="max-width:520px;margin:0 auto">
      <div class="page-head"><h1>Đặt lịch hẹn</h1>
        <div class="sub"><b>${h(cl.name || '')}</b>${cl.addr ? '<br>' + h(cl.addr) : ''}
          ${cl.phone ? '<br>Điện thoại: <b>' + h(cl.phone) + '</b>' + (cl.phone2 ? ' — ' + h(cl.phone2) : '') : ''}</div></div>
      ${st.xong ? `<div class="card"><div class="card-b" style="text-align:center">
          <div style="font-size:40px;line-height:1">✓</div>
          <h2 style="margin:8px 0">Đã gửi yêu cầu đặt hẹn</h2>
          <p>Hẹn <b>${h(st.gio)}</b> ngày <b>${fmtD(st.ngay)}</b> cho <b>${h(st.ten)}</b>.</p>
          <p class="sub-line">Phòng khám sẽ gọi lại xác nhận. Nếu cần đổi, gọi <b>${h(cl.phone || 'phòng khám')}</b>${cl.phone2?' hoặc <b>'+h(cl.phone2)+'</b>':''}.</p>
          <div class="form-actions" style="justify-content:center;margin-top:12px">
            <button class="btn" onclick="App.state.bkStatus={};App.render()">Đặt thêm lịch khác</button></div>
        </div></div>`
      : `<form class="card" onsubmit="DatHen.gui(event)"><div class="card-b">
        <div class="form-grid">
          <div class="f full"><label>Họ và tên</label><input name="ten" required placeholder="Nguyễn Văn A"></div>
          <div class="f"><label>Số điện thoại</label><input name="sdt" required inputmode="tel" placeholder="09xx xxx xxx"></div>
          <div class="f"><label>Ngày hẹn</label><input type="date" name="ngay" required value="${h(ngay)}"
            min="${todayISO()}" max="${isoAdd(todayISO(), 60)}" onchange="DatHen.doiNgay(this.value)"></div>
          <div class="f full"><label>Dịch vụ muốn làm</label>
            <select name="dichvu">
              <option value="">— chưa rõ, nhờ bác sĩ tư vấn —</option>
              ${[...new Set((db.services||[]).map(s => s.group))].map(g => `<option>${h(g)}</option>`).join('')}
            </select></div>
          <div class="f full"><label>Chọn giờ còn trống</label>
            <div id="bkSlot">${this.slotHTML(ngay)}</div>
            <input type="hidden" name="gio" id="bkGio" value="">
          </div>
          <div class="f full"><label>Ghi chú (không bắt buộc)</label>
            <input name="ghichu" placeholder="Vd: đau răng hàm dưới bên phải"></div>
        </div>
        <div class="note-block" style="margin-top:10px">Giờ làm việc <span id="bkCa">${this.moTaGio(ngay)}</span>.
          Đây mới là <b>yêu cầu đặt hẹn</b> — phòng khám sẽ gọi lại xác nhận.
          ${cl.phone?`<br>Cần gấp xin gọi thẳng <b>${h(cl.phone)}</b>${cl.phone2?' hoặc <b>'+h(cl.phone2)+'</b>':''}.`:''}</div>
        <div class="form-actions" style="margin-top:12px">
          <button class="btn primary" style="width:100%;justify-content:center;padding:13px">Gửi yêu cầu đặt hẹn</button></div>
      </div></form>`}
    </div>`;
  },
  /* Giờ đã kín để riêng ở đây, KHÔNG ghi vào db: máy nhân viên mở trang này mà ghi đè
     db.appointments là mất lịch hẹn thật. ngày -> {luc, ds:[{gio,dur}]} */
  _ban: {}, _loi: {},
  ngayChon(){ return App.state.bkNgay || todayISO(); },
  moTaGio(ngay){
    return (ngay === todayISO() ? 'hôm nay' : 'ngày ' + fmtD(ngay)) + ': <b>' + h(Att.moTaCa(ngay)) + '</b>';
  },
  slotHTML(ngay){
    const b = this._ban[ngay];
    if (!b && Cloud.configured() && !this._loi[ngay]) return '<div class="sub-line">Đang tải giờ trống…</div>';
    const ds = this.slotTrong(ngay, b ? b.ds : [], 30);
    if (!ds.length) return '<div class="sub-line">Chưa đặt giờ làm việc cho phòng khám.</div>';
    if (!ds.some(s => s.con > 0 && !s.quaGio)) return '<div class="note-block">'
      + (ds.every(s => s.quaGio) || ds.some(s => s.con > 0)
        ? (ngay < todayISO() ? 'Ngày này đã qua' : 'Hôm nay đã hết giờ nhận đặt hẹn') + ', xin chọn ngày khác.' : 'Ngày này đã kín lịch. Xin chọn ngày khác.') + '</div>';
    const g = document.getElementById('bkGio'), dang = g ? g.value : '';
    return `<div class="slot-ds">${ds.map(s => {
      const duoc = s.con > 0 && !s.quaGio;
      return `<button type="button" class="slot ${duoc ? '' : 'het'}${duoc && s.hm === dang ? ' chon' : ''}" ${duoc ? '' : 'disabled'}
        onclick="DatHen.chonGio('${s.hm}',this)" title="${s.quaGio ? 'Đã qua giờ' : s.con ? 'Còn ' + s.con + ' chỗ' : 'Đã kín'}">
        ${s.hm}</button>`;
    }).join('')}</div>`;
  },
  /* Vẽ lại khung giờ; giờ khách đang chọn mà vừa bị kín thì bỏ chọn */
  veSlot(){
    const o = document.getElementById('bkSlot'); if (!o) return;
    const ngay = this.ngayChon();
    o.innerHTML = this.slotHTML(ngay);
    const c = document.getElementById('bkCa'); if (c) c.innerHTML = this.moTaGio(ngay);
    const g = document.getElementById('bkGio');
    if (g && g.value && !o.querySelector('.slot.chon')) g.value = '';
  },
  /* Hỏi máy chủ giờ đã kín rồi vẽ lại. Mới hỏi trong vòng một phút thì thôi. */
  async napGio(ngay){
    const b = this._ban[ngay];
    if (b && Date.now() - b.luc < 60000) return;
    await this.taiLich(ngay);
    if (this.ngayChon() === ngay) this.veSlot();
  },
  doiNgay(v){
    App.state.bkNgay = v;
    const g = document.getElementById('bkGio'); if (g) g.value = '';
    this.veSlot();
    return this.napGio(this.ngayChon());
  },
  chonGio(hm, nut){
    document.querySelectorAll('#bkSlot .slot').forEach(x => x.classList.remove('chon'));
    nut.classList.add('chon');
    document.getElementById('bkGio').value = hm;
  },
  async gui(ev){
    ev.preventDefault();
    const d = Object.fromEntries(new FormData(ev.target).entries());
    if (!d.gio) { App.toast('Hãy chọn một khung giờ còn trống'); return; }
    const sdt = (d.sdt || '').replace(/\D/g, '');
    if (sdt.length < 9) { App.toast('Số điện thoại chưa đúng'); return; }
    /* Kiểm lại lần cuối phòng khi có người khác vừa đặt trùng giờ */
    await this.taiLich(d.ngay);
    const b = this._ban[d.ngay];
    const s = this.slotTrong(d.ngay, b ? b.ds : [], 30).find(x => x.hm === d.gio);
    if (!s || !s.con || s.quaGio) {
      App.toast(s && s.quaGio ? 'Khung giờ này đã qua, xin chọn giờ khác' : 'Vừa có người đặt mất khung giờ này, xin chọn giờ khác');
      this.doiNgay(d.ngay); return;
    }
    App.toast('Đang gửi…');
    const o = {ten: (d.ten||'').trim(), sdt: (d.sdt||'').trim(), ngay: d.ngay, gio: d.gio,
               dichvu: d.dichvu || '', ghichu: (d.ghichu||'').trim()};
    try {
      await Cloud.req('/rest/v1/datlich', {method:'POST',
        headers:{Authorization:'Bearer ' + Cloud.cfg.key, Prefer:'return=minimal'}, body:[o]});
      delete this._ban[o.ngay];      /* vừa thêm một chỗ kín, lần sau phải hỏi lại */
      App.state.bkStatus = {xong:1, ten:o.ten, ngay:o.ngay, gio:o.gio};
      App.render();
    } catch(e){
      App.toast('Chưa gửi được: ' + e.message + ' — xin gọi thẳng phòng khám');
    }
  },
  /* Lấy các giờ đã kín trong ngày (chỉ giờ, không có tên ai) */
  async taiLich(ngay){
    if (!Cloud.configured()) return;
    try {
      const r = await Cloud.req('/rest/v1/rpc/gio_ban', {method:'POST',
        headers:{Authorization:'Bearer ' + Cloud.cfg.key}, body:{ngay}});
      this._ban[ngay] = {luc: Date.now(), ds: (r || []).map(x => ({gio: x.gio, dur: +x.dur || 30}))};
      delete this._loi[ngay];
    } catch(e){ this._loi[ngay] = 1; /* không lấy được thì cứ để khách chọn, lễ tân duyệt sau */ }
  },

  /* ---------- Phía phòng khám: duyệt yêu cầu ---------- */
  /* SQL đặt mặc định là 'Cho xac nhan' (không dấu, cho chắc khi chạy trên máy chủ),
     còn phần mềm ghi lại bằng chữ có dấu. Nên phải so sánh kiểu bỏ dấu, không thì
     yêu cầu mới gửi lên sẽ không được coi là đang chờ và mất luôn nút duyệt. */
  trangThai(x){
    const t = Combo.norm((x && (x.trangthai || x.trangThai)) || '');
    if (t.includes('da xac nhan')) return 'Đã xác nhận';
    if (t.includes('tu choi'))     return 'Từ chối';
    return 'Chờ xác nhận';
  },
  /* Đếm số yêu cầu đang chờ để hiện lên nút, chỉ vẽ lại khi con số đổi */
  _cho: null, _ds: null, _dangDem: false,
  async capNhatDem(){
    if (this._dangDem || !Cloud.configured() || !Cloud.loggedIn()) return;
    this._dangDem = true;
    try {
      const ds = await this.tai();
      const cho = ds.filter(x => this.trangThai(x) === 'Chờ xác nhận');
      const doi = cho.length !== this._cho || JSON.stringify(cho.map(x=>x.id)) !== JSON.stringify((this._ds||[]).map(x=>x.id));
      this._cho = cho.length; this._ds = cho;
      if (doi) App.render();
    } catch(e){} finally { this._dangDem = false; }
  },

  /* Bảng yêu cầu đang chờ, vẽ thẳng trên màn hình Lịch hẹn cho dễ thấy mà duyệt */
  bangChoHTML(){
    if (!Cloud.configured() || !Cloud.loggedIn()) return '';
    const ds = this._ds || [];
    if (!ds.length) return '';
    const rows = ds.map(x => {
      const sdt = (x.sdt||'').replace(/\D/g,'');
      const cu = db.customers.find(y => sdt && (y.phone||'').replace(/\D/g,'') === sdt);
      const dung = Cal.trungGio({date:x.ngay, time:x.gio, dur:30});
      return `<tr>
        <td class="num"><b>${h(x.gio)}</b><br><span class="sub-line">${fmtD(x.ngay)}</span></td>
        <td><b>${h(x.ten)}</b><br><span class="sub-line num">${h(x.sdt)}</span>
          ${cu?`<br><span class="pill ok">khách cũ · ${h(cu.code||'')}</span>`:'<span class="pill info">khách mới</span>'}</td>
        <td>${h(x.dichvu || 'chưa rõ, nhờ tư vấn')}${x.ghichu?`<br><span class="sub-line">${h(x.ghichu)}</span>`:''}</td>
        <td>${dung.length?`<span class="pill warn">Giờ này đã có ${dung.length} hẹn</span>`:'<span class="pill ok">Giờ còn trống</span>'}</td>
        <td style="white-space:nowrap">
          <button class="btn small primary" onclick="DatHen.duyet('${x.id}')">Nhận lịch</button>
          <button class="btn small danger" onclick="DatHen.tuChoi('${x.id}')">Từ chối</button></td></tr>`;
    }).join('');
    return `<div class="card mb" style="border-color:var(--warn)">
      <div class="card-h"><h2>Khách đặt hẹn online — ${ds.length} yêu cầu đang chờ</h2>
        <span class="hint">nhận là vào thẳng lịch hẹn</span><span class="spacer"></span>
        <button class="btn small" onclick="DatHen.moDanhSach()">Xem tất cả</button></div>
      <div class="tbl-wrap"><table style="min-width:680px">
        <thead><tr><th>Giờ hẹn</th><th>Khách</th><th>Dịch vụ · ghi chú</th><th>Kiểm tra</th><th></th></tr></thead>
        <tbody>${rows}</tbody></table></div></div>`;
  },

  async tai(){
    if (!Cloud.configured() || !Cloud.loggedIn()) return [];
    try { return await Cloud.auth('/rest/v1/datlich?select=*&order=created_at.desc') || []; }
    catch(e){ return []; }
  },
  async moDanhSach(){
    App.modal('Yêu cầu đặt hẹn online', '<div class="sub-line">Đang tải…</div>');
    const ds = await this.tai();
    const cho = ds.filter(x => this.trangThai(x) === 'Chờ xác nhận');
    this._cho = cho.length;
    const rows = ds.map(x => {
      const tt = this.trangThai(x);
      const k = tt === 'Đã xác nhận' ? 'ok' : tt === 'Từ chối' ? 'danger' : 'warn';
      return `<tr><td class="num">${fmtD(x.ngay)}<br><b>${h(x.gio)}</b></td>
        <td><b>${h(x.ten)}</b><br><span class="sub-line num">${h(x.sdt)}</span></td>
        <td>${h(x.dichvu || '—')}<br><span class="sub-line">${h(x.ghichu || '')}</span></td>
        <td><span class="pill ${k}">${h(tt)}</span></td>
        <td style="white-space:nowrap">${tt === 'Chờ xác nhận'
          ? `<button class="btn small primary" onclick="DatHen.duyet('${x.id}')">Nhận lịch</button>
             <button class="btn small danger" onclick="DatHen.tuChoi('${x.id}')">Từ chối</button>` : ''}</td></tr>`;
    }).join('') || '<tr><td colspan="5" class="sub-line">Chưa có yêu cầu nào.</td></tr>';
    App.modal('Yêu cầu đặt hẹn online', `
      <div class="note-block mb">${cho.length ? '<b>' + cho.length + ' yêu cầu</b> đang chờ xác nhận.' : 'Không có yêu cầu nào đang chờ.'}
        Bấm <b>Nhận lịch</b> để đưa vào lịch hẹn chính thức — nếu khách chưa có hồ sơ thì phần mềm tạo hồ sơ mới.</div>
      <div class="tbl-wrap"><table style="min-width:600px">
        <thead><tr><th>Ngày · giờ</th><th>Khách</th><th>Dịch vụ · ghi chú</th><th>Trạng thái</th><th></th></tr></thead>
        <tbody>${rows}</tbody></table></div>
      <div class="form-actions" style="margin-top:10px">
        <button class="btn" onclick="DatHen.moLienKet()">Lấy liên kết & mã QR cho khách</button></div>`);
  },
  async duyet(id){
    const ds = await this.tai();
    const x = ds.find(y => String(y.id) === String(id)); if (!x) return;
    const sdt = (x.sdt || '').replace(/\D/g, '');
    let c = db.customers.find(y => (y.phone || '').replace(/\D/g, '') === sdt && sdt);
    const khachMoi = !c;
    if (!c) {
      /* Để trống mã: lễ tân tự gõ khi khách tới (Sửa hồ sơ) */
      c = {id: uid(), code: '', name: (x.ten || '').toUpperCase().trim(),
           phone: x.sdt, createdAt: todayISO(), teeth: {}, record: {dienBien: []}, source: 'Đặt hẹn online'};
      db.customers.unshift(c);
    }
    db.appointments.push({id: uid(), customerId: c.id, date: x.ngay, time: x.gio, dur: 30,
      service: x.dichvu || 'Khám và tư vấn', chair: CHAIRS[0], doctorId: '',
      status: 'Đã xác nhận', note: x.ghichu || '', tuOnline: true});
    save();
    try { await Cloud.auth('/rest/v1/datlich?id=eq.' + encodeURIComponent(id),
      {method:'PATCH', headers:{Prefer:'return=minimal'}, body:{trangthai:'Đã xác nhận'}}); } catch(e){}
    this._ds = (this._ds||[]).filter(y => String(y.id) !== String(id));
    this._cho = this._ds.length;
    App.closeModal(); App.render();
    App.toast('Đã nhận lịch cho ' + c.name + ' ✓' + (khachMoi ? ' — hồ sơ mới chưa có mã, vào Sửa hồ sơ để nhập' : ''));
  },
  async tuChoi(id){
    if (!confirm('Từ chối yêu cầu này? Nhớ gọi báo khách.')) return;
    try { await Cloud.auth('/rest/v1/datlich?id=eq.' + encodeURIComponent(id),
      {method:'PATCH', headers:{Prefer:'return=minimal'}, body:{trangthai:'Từ chối'}}); } catch(e){}
    this._ds = (this._ds||[]).filter(y => String(y.id) !== String(id));
    this._cho = this._ds.length;
    App.closeModal(); App.render(); App.toast('Đã từ chối');
  },
  lienKet(){ return location.origin + location.pathname + '#book'; },
  SQL: `-- Bang nhan yeu cau dat hen tu khach. Khach CHI duoc them, khong doc duoc gi.
create table if not exists datlich (
  id uuid primary key default gen_random_uuid(),
  ten text not null, sdt text not null,
  ngay date not null, gio text not null,
  dichvu text, ghichu text,
  trangthai text default 'Cho xac nhan',
  created_at timestamptz default now());

alter table datlich enable row level security;
drop policy if exists p_datlich_them on datlich;
drop policy if exists p_datlich_ql   on datlich;
-- khach vang lai: chi INSERT
create policy p_datlich_them on datlich for insert to anon with check (true);
-- nhan vien da dang nhap: toan quyen
create policy p_datlich_ql on datlich for all to authenticated using (true) with check (true);

-- Ham tra ve CAC GIO DA KIN trong mot ngay. Chi tra gio va thoi luong,
-- KHONG tra ten hay so dien thoai cua benh nhan nao.
-- Lich hen nam o bang emr (ban cu con sot o records); cung ma thi lay ban o emr.
-- Yeu cau online chi tinh khi con cho: da nhan thi no da thanh lich hen roi.
create or replace function gio_ban(ngay date)
returns table(gio text, dur int)
language sql security definer set search_path = public as $$
  with moi as (
    select e.data, e.deleted from emr e where e.tbl = 'appointments'
    union all
    select r.data, r.deleted from records r where r.tbl = 'appointments'
      and not exists (select 1 from emr e2 where e2.id = r.id)
  )
  select data->>'time', coalesce(substring(data->>'dur' from '[0-9]+')::int, 30)
  from moi
  where not coalesce(deleted, false)
    and data->>'date' = gio_ban.ngay::text
    and coalesce(data->>'time','') <> ''
    and coalesce(data->>'status','') not in ('Hủy','Huỷ','Huy')
  union all
  select d.gio, 30 from datlich d
  where d.ngay = gio_ban.ngay
    and coalesce(d.trangthai,'Cho xac nhan') in ('Cho xac nhan','Chờ xác nhận')
$$;
revoke all on function gio_ban(date) from public;
grant execute on function gio_ban(date) to anon, authenticated;`,

  moSQL(){
    App.modal('SQL cho trang đặt hẹn online', `
      <div class="note-block mb">Chạy một lần trong Supabase → <b>SQL Editor</b> → dán vào → <b>Run</b>.
        Sau đó trang đặt hẹn mới nhận được yêu cầu của khách.</div>
      <div class="note-block mb">Khách <b>chỉ gửi được yêu cầu</b>, không đọc được bất kỳ dữ liệu nào.
        Hàm tra giờ trống chỉ trả về <b>giờ và thời lượng</b> — không có tên hay số điện thoại của ai.</div>
      <textarea readonly rows="16" style="font:12px/1.5 ui-monospace,Consolas,monospace" onclick="this.select()">${h(this.SQL)}</textarea>
      <div class="form-actions" style="margin-top:10px">
        <button class="btn" onclick="navigator.clipboard.writeText(DatHen.SQL).then(()=>App.toast('Đã chép SQL ✓'))">Chép SQL</button>
        <span class="spacer"></span><button class="btn" onclick="DatHen.moLienKet()">Quay lại</button></div>`);
  },

  moLienKet(){
    const u = this.lienKet();
    App.modal('Liên kết đặt hẹn cho khách', `
      <div class="note-block mb">Gửi liên kết này cho khách (Zalo, Facebook, website), hoặc in mã QR dán ở quầy.
        Khách <b>không cần đăng nhập</b>, chỉ thấy khung giờ còn trống, không thấy thông tin bệnh nhân nào.</div>
      <div class="f full"><label>Liên kết</label><input value="${h(u)}" readonly onclick="this.select()"></div>
      <div style="text-align:center;margin:14px 0">
        <div style="display:inline-block;padding:10px;background:#fff;border-radius:12px;border:1px solid var(--line)">${QR.svg(u, 220)}</div></div>
      <div class="form-actions"><button class="btn" onclick="navigator.clipboard.writeText('${h(u)}').then(()=>App.toast('Đã chép liên kết ✓'))">Chép liên kết</button>
        ${Perm.only('caidat', `<button class="btn" onclick="DatHen.moSQL()">SQL cài đặt (chạy một lần)</button>`)}
        <span class="spacer"></span><button class="btn" onclick="App.closeModal()">Đóng</button></div>`);
  },
};

/* ---------- Nhân sự ---------- */
const HR = {
  tab(t){ App.state.hrTab = t; App.render(); },
  commissionOf(st, month){
    const recs = db.receipts.filter(r => monthOf(r.date) === month && ptSong(r));
    /* Hoa hồng theo công đoạn: ai làm bước nào hưởng bước đó, cộng thẳng vào lương */
    const cd = QT.hoaHong(st.id, month);
    if (!st.model || st.model.type === 'congDoan') return cd;
    if (st.model.type === 'svcGroup') {
      return cd + recs.filter(r=>r.doctorId===st.id).reduce((s,r)=> s + r.amount * ((st.model.rates[r.group] ?? st.model.def) / 100), 0);
    }
    if (st.model.type === 'perCase') return cd + recs.reduce((s,r)=>s+r.amount,0) * st.model.rate / 100;
    if (st.model.type === 'referral') {
      const newIds = db.customers.filter(c=>monthOf(c.createdAt)===month).map(c=>c.id);
      return cd + recs.filter(r=>newIds.includes(r.customerId)).reduce((s,r)=>s+r.amount,0) * st.model.rate / 100;
    }
    return cd;
  },
  revenueOf(st, month){ return db.receipts.filter(r => monthOf(r.date)===month && r.doctorId===st.id && ptSong(r)).reduce((s,r)=>s+r.amount,0); },
  bonusOf(stId, month){ return db.bonuses.filter(b=>b.staffId===stId && monthOf(b.date)===month && b.amount>0).reduce((s,b)=>s+b.amount,0); },
  penaltyOf(stId, month){ return -db.bonuses.filter(b=>b.staffId===stId && monthOf(b.date)===month && b.amount<0).reduce((s,b)=>s+b.amount,0); },
  /* ---------- Kéo thả đổi thứ tự nhân viên trong bảng lương ----------
     Điện thoại không dùng được kéo thả của trình duyệt nên có thêm hai nút mũi tên. */
  _keo: null,
  keoBatDau(ev){
    const tr = ev.target.closest('tr');
    this._keo = tr.dataset.id;
    tr.classList.add('dang-keo');
    ev.dataTransfer.effectAllowed = 'move';
    try { ev.dataTransfer.setData('text/plain', this._keo); } catch(e){}
  },
  keoQua(ev){
    if (!this._keo) return;
    ev.preventDefault();
    const tr = ev.target.closest('tr');
    if (!tr || tr.dataset.id === this._keo) return;
    document.querySelectorAll('#bangLuong tr').forEach(x => x.classList.remove('tha-tren','tha-duoi'));
    const r = tr.getBoundingClientRect();
    tr.classList.add(ev.clientY < r.top + r.height / 2 ? 'tha-tren' : 'tha-duoi');
  },
  keoTha(ev){
    ev.preventDefault();
    const tr = ev.target.closest('tr');
    if (!tr || !this._keo || tr.dataset.id === this._keo) return;
    const r = tr.getBoundingClientRect();
    this.chuyen(this._keo, tr.dataset.id, ev.clientY < r.top + r.height / 2);
  },
  keoXong(){
    this._keo = null;
    document.querySelectorAll('#bangLuong tr').forEach(x => x.classList.remove('dang-keo','tha-tren','tha-duoi'));
  },
  /* Rút người ra rồi chèn lại trước/sau người kia, xong đánh số lại từ đầu */
  chuyen(id, moc, truoc){
    const i = db.staff.findIndex(x => x.id === id);
    if (i < 0) return;
    const [st] = db.staff.splice(i, 1);
    let j = db.staff.findIndex(x => x.id === moc);
    if (j < 0) j = db.staff.length; else if (!truoc) j++;
    db.staff.splice(j, 0, st);
    this.danhSoLai();
  },
  doiCho(id, huong){
    const i = db.staff.findIndex(x => x.id === id); let j = i + huong;
    /* Tài khoản thử nghiệm bị ẩn khỏi bảng — nhảy qua, không thì bấm mà chẳng thấy đổi */
    while (db.staff[j] && laDemo(db.staff[j])) j += huong;
    if (i < 0 || j < 0 || j >= db.staff.length) return;
    const t = db.staff[i]; db.staff[i] = db.staff[j]; db.staff[j] = t;
    this.danhSoLai();
  },
  danhSoLai(){
    const now = Date.now();
    db.staff.forEach((x, k) => { if (x.thuTu !== k) { x.thuTu = k; x._up = now; } });
    save(); App.render();
  },

  /* Danh sách nhân viên để sửa tên, chức danh, quyền — mở được từ cả hai mục Nhân sự */
  dsNhanVien(){
    if (!Perm.can('caidat')) { App.toast('Chỉ quản lý mới sửa được hồ sơ nhân viên'); return; }
    const soNghi = db.staff.filter(s => s.active === false || laDemo(s)).length, hien = App.state.hienNghi;
    const rows = db.staff.filter(s => hien || (s.active !== false && !laDemo(s))).map(s => `<tr>
      <td><b>${h(s.name)}</b><br><span class="sub-line">${h(s.email||'chưa gắn email')}</span></td>
      <td>${h(s.role||'—')}<br><span class="sub-line">quyền: ${h(Perm.nhanCua(s)||'—')}</span></td>
      <td>${s.active===false?'<span class="pill danger">Đã nghỉ</span>':'<span class="pill ok">Đang làm</span>'}</td>
      <td><button class="btn small" onclick="HR.staffForm('${s.id}','ds')">Sửa</button></td></tr>`).join('')
      || '<tr><td colspan="4" class="sub-line">Chưa có nhân viên nào.</td></tr>';
    App.modal('Danh sách nhân viên', `
      <div class="form-actions" style="justify-content:flex-start;margin-bottom:10px">
        <button class="btn primary" onclick="HR.staffForm('','ds')">${IC.plus} Thêm nhân viên</button></div>
      <div class="tbl-wrap"><table style="min-width:520px">
        <thead><tr><th>Họ tên · email</th><th>Chức danh · quyền</th><th>Trạng thái</th><th></th></tr></thead>
        <tbody>${rows}</tbody></table></div>
      ${soNghi ? `<div class="sub-line" style="margin-top:8px"><a href="#" onclick="App.state.hienNghi=!App.state.hienNghi;HR.dsNhanVien();return false">${hien ? 'Ẩn' : 'Hiện'} ${soNghi} người đã nghỉ / tài khoản thử nghiệm</a></div>` : ''}
      <div class="note-block" style="margin-top:12px">Sửa tên ở đây thì <b>mọi hồ sơ cũ cũng hiện tên mới</b> —
        phần mềm lưu theo mã nhân viên, không lưu tên rời rạc.</div>`);
  },

  /* Nhớ mình được mở ra từ bảng nào, để lưu xong còn biết đường quay lại.
     'ds' = Danh sách nhân viên · 'tk' = Tài khoản truy cập · bỏ trống = mở thẳng
     từ màn Nhân sự, đóng khung là thấy lại bảng lương nên không cần quay đâu cả. */
  _ve: null,
  quayVe(){
    const v = this._ve; this._ve = null;
    if (v === 'ds') { this.dsNhanVien(); return true; }
    if (v === 'tk') { Att.accountsPanel(); return true; }
    return false;
  },
  /* Nút Hủy cũng về bảng cũ chứ không đóng sạch */
  huyStaff(){ if (!HR.quayVe()) App.closeModal(); },
  staffForm(id, ve){
    this._ve = ve || null;
    const st = id ? staffById(id) : {role:'Bác sĩ điều trị', base:0, kpiTarget:0, model:{type:'svcGroup', rates:{}, def:10}};
    App.modal(id ? 'Sửa nhân viên' : 'Thêm nhân viên', `
    <form class="form-grid" onsubmit="HR.staffSave(event,'${id||''}')">
      <div class="f full"><label>Họ và tên</label><input name="name" required value="${h(st.name||'')}"></div>
      <div class="f"><label>Chức danh</label><input name="role" value="${h(st.role||'')}" list="roleList">
        <datalist id="roleList">${['Bác sĩ điều trị','Trợ thủ','Lễ tân','Quản lý','Kế toán'].map(r=>`<option value="${r}">`).join('')}</datalist></div>
      <div class="f"><label>Email đăng nhập</label><input name="email" type="email" value="${h(st.email||'')}" placeholder="bsduc@hoangbach.vn"></div>
      <div class="f"><label>Vai trò chính</label><select name="perm">
        ${Object.entries(ROLES).map(([k,v])=>`<option value="${k}"${(st.perm||guessRole(st.role))===k?' selected':''}>${v.label}</option>`).join('')}
      </select></div>
      <div class="f full"><label>Kiêm thêm vai trò <span class="sub-line">(không bắt buộc)</span></label>
        <div style="display:flex;flex-wrap:wrap;gap:6px 16px">
        ${Object.entries(ROLES).map(([k,v])=>`<label style="display:inline-flex;align-items:center;gap:5px;font-weight:400">
          <input type="checkbox" name="permThem" value="${k}"${(st.permThem||[]).includes(k)?' checked':''}> ${v.label}</label>`).join('')}
        </div>
        <div class="combo-hint">Người làm nhiều việc (vd. bác sĩ kiêm quản lý, lễ tân kiêm kế toán) thì tick thêm —
          được <b>cộng dồn quyền và mục</b> của mọi vai. <b>Lương và % hoa hồng không đổi theo vai trò</b>:
          vẫn tính theo ô lương, tỷ lệ % đặt riêng cho người này.</div></div>
      <div class="f"><label>Trạng thái</label><select name="active">
        <option value="1"${st.active!==false?' selected':''}>Đang làm việc</option>
        <option value="0"${st.active===false?' selected':''}>Đã nghỉ — khóa truy cập</option>
      </select></div>
      <div class="f"><label>Lương cứng (₫)</label>${Tien.o('base', st.base||0)}</div>
      <div class="f"><label>Chỉ tiêu KPI doanh thu (₫)</label>${Tien.o('kpiTarget', st.kpiTarget||0)}</div>
      <div class="f"><label>Lượt về sớm mỗi tuần <span class="sub-line">(không bắt buộc)</span></label>
        <input type="number" name="veSomTuan" min="0" max="7" step="1" value="${st.veSomTuan == null ? '' : st.veSomTuan}" placeholder="để trống — bình thường cứ để trống">
        <div class="combo-hint"><b>Bình thường để trống.</b> Nhân viên tự đăng ký lượt về sớm của mình ở
          <b>Nhân sự → Nghỉ phép</b>; quản lý chỉ xem và duyệt những đơn bị trùng.
          Chỉ điền số ở đây khi muốn <b>giới hạn cứng</b> số lượt mỗi tuần của riêng người này.</div></div>
      <div class="f"><label>Tỷ lệ hoa hồng (%)</label>
        <input type="number" name="nhomHH" step="0.5" min="0" max="100" value="${QT.mucCua(st)}">
        <div class="combo-hint">
          ${[10,15,20,25,30].map(v=>`<button type="button" class="link-btn" onclick="this.closest('.f').querySelector('[name=nhomHH]').value=${v}">${v}%</button>`).join(' · ')}
          <br>Bảng công đoạn in sẵn hai cột <b>10%</b> và <b>30%</b>. Điền đúng hai số đó thì ăn đúng cột;
          điền số ở giữa (15, 20, 25) thì phần mềm chia đều giữa hai cột. Chưa đặt thì coi là 10%.</div></div>
      <div class="note-block full">Tiền từng công đoạn <b>dùng chung cho cả phòng khám</b>, đặt một lần ở
        Cài đặt → Quy trình. Riêng của mỗi người chỉ là ô <b>tỷ lệ %</b> ở trên.</div>
      <div class="note-block full">Email phải trùng với tài khoản đã tạo trong Supabase → <b>Authentication → Users</b>
        thì nhân viên mới tự bấm chấm công trên app được.</div>
      <div class="form-actions full">
        ${id?`<button type="button" class="btn danger" onclick="HR.staffDel('${id}')">Xóa nhân viên</button><span class="spacer"></span>`:''}
        <button type="button" class="btn" onclick="HR.huyStaff()">${this._ve ? 'Quay lại' : 'Hủy'}</button><button class="btn primary">Lưu</button></div>
    </form>`);
  },
  staffSave(ev, id){
    ev.preventDefault();
    const fd = new FormData(ev.target);
    const d = Object.fromEntries(fd.entries());
    /* Ô tick nhiều giá trị: entries() chỉ giữ cái cuối, phải getAll. Bỏ vai trùng vai chính. */
    d.permThem = fd.getAll('permThem').filter(v => ROLES[v] && v !== d.perm);
    d.base = num(d.base); d.kpiTarget = num(d.kpiTarget); d.email = (d.email||'').trim();
    /* Để trống = không giới hạn, khác hẳn với 0 = không được về sớm buổi nào */
    d.veSomTuan = String(d.veSomTuan || '').trim() === '' ? null : Math.max(0, +d.veSomTuan || 0);
    d.active = d.active !== '0';
    d.nhomHH = num(d.nhomHH) || 10;
    if (id) Object.assign(staffById(id), d);
    else db.staff.push(Object.assign({id:uid(), model:{type:'svcGroup', rates:{}, def:10}}, d));
    save(); App.render();
    if (!this.quayVe()) App.closeModal();
    App.toast('Đã lưu nhân viên ✓');
  },
  staffDel(id){
    const st = staffById(id);
    if (!confirm('Xóa nhân viên "' + st.name + '"? Dữ liệu chấm công, thưởng phạt của người này cũng bị xóa.')) return;
    db.staff = db.staff.filter(x => x.id !== id);
    db.attLog = (db.attLog||[]).filter(x => x.staffId !== id);
    db.bonuses = (db.bonuses||[]).filter(x => x.staffId !== id);
    save(); App.render();
    if (!this.quayVe()) App.closeModal();
    App.toast('Đã xóa nhân viên');
  },
  bonusForm(){
    App.modal('Thêm thưởng / phạt', `
    <form class="form-grid" onsubmit="HR.bonusSave(event)">
      <div class="f full"><label>Nhân viên</label><select name="staffId">${db.staff.filter(s=>s.active!==false&&!laDemo(s)).map(s=>`<option value="${s.id}">${h(s.name)}</option>`).join('')}</select></div>
      <div class="f"><label>Loại</label><select name="kind"><option value="1">Thưởng (+)</option><option value="-1">Phạt (−)</option></select></div>
      <div class="f"><label>Số tiền (₫)</label>${Tien.o('amount', '', 'required')}</div>
      <div class="f full"><label>Lý do</label><input name="reason" required></div>
      <div class="form-actions full"><button type="button" class="btn" onclick="App.closeModal()">Hủy</button><button class="btn primary">Lưu</button></div>
    </form>`);
  },
  bonusSave(ev){
    ev.preventDefault();
    const d = Object.fromEntries(new FormData(ev.target).entries());
    db.bonuses.push({id:uid(), date:todayISO(), staffId:d.staffId, amount:num(d.amount)*num(d.kind), reason:d.reason});
    save(); App.closeModal(); App.render(); App.toast('Đã ghi nhận ✓');
  },
};

/* ---------- Thông tin nhân viên (hồ sơ hành chính) ----------
   Lưu trong st.hs = {...} ngay trên bản ghi nhân viên nên tự đồng bộ theo bảng staff.
   Email thì dùng chung ô st.email (email đăng nhập) — không tách hai ô cho khỏi lệch. */
const NV = {
  NHOM: [
    ['Cá nhân', [
      ['gioiTinh','Giới tính','sel',['','Nam','Nữ']],
      ['ngaySinh','Ngày sinh','date'],
      ['cccd','Số CCCD'],
      ['ngayCap','Ngày cấp CCCD','date'],
      ['noiCap','Nơi cấp'],
      ['danToc','Dân tộc'],
      ['thuongTru','Địa chỉ thường trú','full'],
      ['choO','Chỗ ở hiện tại','full'],
    ]],
    ['Liên hệ', [
      ['sdt','Số điện thoại','tel'],
      ['_email','Email','email'],
      ['zalo','Zalo (nếu khác SĐT)'],
      ['lhKhan','Người liên hệ khẩn cấp'],
      ['lhKhanSdt','SĐT người liên hệ','tel'],
    ]],
    ['Công việc', [
      ['ngayVao','Ngày vào làm','date'],
      ['trinhDo','Trình độ chuyên môn'],
      ['cchn','Số chứng chỉ hành nghề'],
      ['loaiHD','Loại hợp đồng','sel',['','Thử việc','Xác định thời hạn','Không xác định thời hạn','Cộng tác / thời vụ']],
      ['soHD','Số hợp đồng'],
      ['ngayHD','Ngày ký hợp đồng','date'],
      ['hetHD','Hợp đồng hết hạn','date'],
      ['bhxh','Số sổ BHXH'],
      ['mst','Mã số thuế cá nhân'],
    ]],
    ['Ngân hàng', [
      ['nganHang','Ngân hàng'],
      ['stk','Số tài khoản'],
      ['chuTK','Chủ tài khoản'],
      ['chiNhanhNH','Chi nhánh ngân hàng'],
    ]],
    ['Khác', [
      ['ghiChu','Ghi chú','area'],
    ]],
  ],
  /* Nhân viên tự sửa được các ô này trong hồ sơ của chính mình (v251).
     Công việc/hợp đồng/CCHN/ghi chú chỉ quản lý sửa; email đăng nhập không ai tự đổi. */
  TU_SUA: ['gioiTinh','ngaySinh','cccd','ngayCap','noiCap','danToc','thuongTru','choO',
    'sdt','zalo','lhKhan','lhKhanSdt','bhxh','mst','nganHang','stk','chuTK','chiNhanhNH'],
  duocSua(id){
    if (Perm.can('caidat')) return 'ql';
    const me = Perm.me();
    return me && me.id === id ? 'tu' : '';
  },
  hs(st){ return st.hs || {}; },
  gt(st, k){ return k === '_email' ? (st.email || '') : (this.hs(st)[k] || ''); },
  hien(k, v){
    if (!v) return '<span class="sub-line">—</span>';
    if (/^(ngaySinh|ngayCap|ngayVao|ngayHD|hetHD)$/.test(k)) return fmtD(v);
    if (k === 'sdt' || k === 'lhKhanSdt') return `<a href="tel:${h(v.replace(/\s/g,''))}">${h(v)}</a>`;
    if (k === '_email') return `<a href="mailto:${h(v)}">${h(v)}</a>`;
    return h(v).replace(/\n/g, '<br>');
  },
  /* Bao nhiêu ô đã điền — để quản lý biết hồ sơ ai còn thiếu */
  /* Ô có thể để trống mà không tính là thiếu. "Hợp đồng hết hạn" chỉ cần khi hợp đồng có thời hạn. */
  batBuoc(st, k){
    if (k === 'hetHD') return /^(Thử việc|Xác định thời hạn)$/.test(this.gt(st, 'loaiHD'));
    return !['ghiChu', 'zalo', 'cchn', 'chiNhanhNH'].includes(k);
  },
  duDu(st){
    const ks = this.NHOM.flatMap(g => g[1]).filter(f => this.batBuoc(st, f[0]));
    const co = ks.filter(f => this.gt(st, f[0])).length;
    return [co, ks.length];
  },
  chep(txt){
    const xong = () => App.toast('Đã chép: ' + txt);
    if (navigator.clipboard) navigator.clipboard.writeText(txt).then(xong, () => prompt('Chép số này:', txt));
    else prompt('Chép số này:', txt);
  },
  /* Người thật đang làm — bỏ tài khoản demo và "Quản lý hệ thống" */
  ds(){ return db.staff.filter(st => st.active !== false && !laDemo(st)); },
  loc(q){
    App.state.nvTim = q || '';
    q = Combo.norm((q || '').toLowerCase());
    document.querySelectorAll('.nv-hang').forEach(el => {
      el.style.display = !q || Combo.norm(el.dataset.tim || '').includes(q) ? '' : 'none';
    });
  },
  chonNhom(i){ App.state.nvNhom = i; App.render(); },
  /* Một bảng chung: mỗi người một hàng, cột gom theo nhóm; cột tên đứng yên khi cuộn ngang */
  bang(ds){
    const chon = App.state.nvNhom == null ? -1 : App.state.nvNhom;
    const nhom = this.NHOM.filter((g, i) => chon < 0 || i === chon);
    const q = Combo.norm((App.state.nvTim || '').toLowerCase());
    const o = (st, k, dau) => {
      const v = this.gt(st, k), lop = dau ? 'nv-dau ' : '';
      if (!v) return !this.batBuoc(st, k) ? `<td class="${lop}"><span class="sub-line">—</span></td>`
        : `<td class="${lop}nv-thieu"><button class="link-btn" title="Bấm để điền" onclick="NV.form('${st.id}')">thiếu</button></td>`;
      const dai = k === 'thuongTru' || k === 'choO' || k === 'ghiChu' || k === 'trinhDo' || k === 'noiCap';
      return `<td class="${lop}${dai ? 'nv-dai' : 'nv-gon'}">${this.hien(k, v)}${k === 'stk'
        ? ` <button class="link-btn" onclick="NV.chep('${h(v.replace(/\s/g,''))}')">chép</button>` : ''}</td>`;
    };
    return `<div class="card nv-khung"><div class="tbl-wrap"><table class="nv-bang">
      <thead><tr><th class="nv-ten" rowspan="2">Nhân viên</th><th rowspan="2">Đã điền</th>
        ${nhom.map(([ten, fs]) => `<th class="nv-dau nv-nhomcot" colspan="${fs.length}">${ten}</th>`).join('')}</tr>
        <tr>${nhom.map(([, fs]) => fs.map((f, i) => `<th${i ? '' : ' class="nv-dau"'}>${f[1]}</th>`).join('')).join('')}</tr></thead>
      <tbody>${ds.map(st => {
        const [co, tong] = this.duDu(st);
        const tim = [st.name, st.role, ...['sdt','_email','cccd','stk'].map(k => this.gt(st, k))].join(' ').toLowerCase();
        return `<tr class="nv-hang" data-tim="${h(tim)}"${q && !Combo.norm(tim).includes(q) ? ' style="display:none"' : ''}>
          <td class="nv-ten"><b>${h(st.name)}</b><span class="sub-line">${h(st.role || '—')}</span>
            <span class="nv-nut"><button class="link-btn" onclick="NV.xem('${st.id}')">Xem đủ</button>
            <button class="link-btn" onclick="NV.form('${st.id}')">Sửa</button></span></td>
          <td><span class="pill ${co < tong ? 'warn' : 'ok'}">${co}/${tong}</span></td>
          ${nhom.map(([, fs]) => fs.map((f, i) => o(st, f[0], !i)).join('')).join('')}</tr>`;
      }).join('')}</tbody></table></div></div>`;
  },
  tab(){
    const ql = Perm.can('caidat');
    if (!ql) {
      const me = Perm.me();
      if (!me) return '<div class="card"><p class="sub-line">Tài khoản này chưa gắn với nhân viên nào nên chưa có thông tin để hiện.</p></div>';
      return `<div class="note-block mb" style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">
          <span style="flex:1;min-width:200px">Đây là thông tin của anh/chị lưu trong phòng khám. Anh/chị tự điền, sửa được thông tin cá nhân,
          liên hệ và tài khoản ngân hàng. Phần công việc, hợp đồng và email đăng nhập thì báo quản lý sửa.</span>
          <button class="btn primary" onclick="NV.form('${me.id}')">Sửa thông tin của tôi</button></div>
        ${this.chiTiet(me)}`;
    }
    const ds = this.ds();
    const chon = App.state.nvNhom == null ? -1 : App.state.nvNhom;
    return `
    <div class="page-head" style="margin-bottom:10px;gap:8px;flex-wrap:wrap">
      <div class="searchbar" style="margin:0;flex:1;min-width:200px">${IC.search || ''}
        <input placeholder="Tìm theo tên, SĐT, CCCD, số tài khoản…" value="${h(App.state.nvTim || '')}" oninput="NV.loc(this.value)"></div>
      <button class="btn" onclick="NV.xuat()">Xuất CSV</button>
    </div>
    <div class="nv-loc">${[['Tất cả', -1], ...this.NHOM.map((g, i) => [g[0], i])].map(([t, i]) =>
      `<button class="btn small${i === chon ? ' primary' : ''}" onclick="NV.chonNhom(${i})">${t}</button>`).join('')}</div>
    ${ds.length ? this.bang(ds) : '<p class="sub-line">Chưa có nhân viên nào.</p>'}
    <div class="note-block" style="margin-top:12px">Thêm hoặc cho nghỉ nhân viên thì vào <b>Bảng lương → Danh sách nhân viên</b>.
      Ô <b>Email</b> ở đây là email đăng nhập app — đổi email là đổi luôn tài khoản người đó dùng để vào app.</div>`;
  },
  chiTiet(st){
    return `<div class="nv-chitiet">${this.NHOM.map(([ten, fs]) => `
      <div class="nv-nhom"><h3>${ten}</h3><div class="nv-kv">
        ${fs.map(([k, l]) => `<div${k === 'ghiChu' || k === 'thuongTru' || k === 'choO' ? ' class="full"' : ''}><span>${l}</span><b>${this.hien(k, this.gt(st, k))}</b></div>`).join('')}
      </div></div>`).join('')}</div>`;
  },
  xem(id){
    const st = staffById(id); if (!st) return;
    App.modal('Thông tin — ' + st.name, `${this.chiTiet(st)}
      <div class="form-actions"><button class="btn" onclick="App.closeModal()">Đóng</button>
        <button class="btn primary" onclick="NV.form('${id}')">Sửa</button></div>`);
  },
  form(id){
    const quyen = this.duocSua(id);
    if (!quyen) { App.toast('Anh/chị chỉ sửa được hồ sơ của chính mình'); return; }
    const st = staffById(id); if (!st) return;
    const tu = quyen === 'tu';
    const o = ([k, l, kieu, opts]) => {
      if (tu && !this.TU_SUA.includes(k))
        return `<div class="f${kieu === 'full' || kieu === 'area' ? ' full' : ''}"><label>${l} <span class="sub-line">· quản lý điền</span></label>
          <div style="padding:8px 0">${this.hien(k, this.gt(st, k))}</div></div>`;
      const v = h(this.gt(st, k));
      const ten = `name="${k}"`;
      let inp;
      if (kieu === 'sel') inp = `<select ${ten}>${opts.map(x => `<option value="${x}"${x === this.gt(st, k) ? ' selected' : ''}>${x || '—'}</option>`).join('')}</select>`;
      else if (kieu === 'area') inp = `<textarea ${ten} rows="2">${v}</textarea>`;
      else inp = `<input ${ten} type="${kieu === 'date' ? 'date' : kieu === 'tel' ? 'tel' : kieu === 'email' ? 'email' : 'text'}" value="${v}"${k === 'stk' || k === 'cccd' ? ' inputmode="numeric"' : ''}>`;
      return `<div class="f${kieu === 'full' || kieu === 'area' ? ' full' : ''}"><label>${l}</label>${inp}</div>`;
    };
    App.modal((tu ? 'Thông tin của tôi — ' : 'Sửa thông tin — ') + st.name, `
    <form class="form-grid" onsubmit="NV.luu(event,'${id}')">
      ${this.NHOM.map(([ten, fs]) => `<div class="f full"><h3 style="margin:8px 0 0">${ten}</h3></div>${fs.map(o).join('')}`).join('')}
      <div class="form-actions full"><button type="button" class="btn" onclick="App.closeModal()">Hủy</button><button class="btn primary">Lưu</button></div>
    </form>`);
  },
  luu(ev, id){
    ev.preventDefault();
    const quyen = this.duocSua(id);
    const st = staffById(id); if (!st || !quyen) return;
    const d = Object.fromEntries(new FormData(ev.target).entries());
    if (quyen === 'tu') {
      /* Chỉ nhận các ô được tự sửa; giữ nguyên phần quản lý điền và email đăng nhập */
      const cu = this.hs(st), hs = Object.assign({}, cu);
      this.TU_SUA.forEach(k => {
        let v = String(d[k] || '').trim();
        if (k === 'stk') v = v.replace(/\s+/g, '');
        if (v) hs[k] = v; else delete hs[k];
      });
      const doiNH = ['nganHang','stk','chuTK'].filter(k => (cu[k] || '') !== (hs[k] || ''));
      st.hs = hs; st._up = Date.now();
      if (doiNH.length && typeof CV !== 'undefined')
        CV.baoQuanLy('nhansu', st.name + ' vừa tự đổi tài khoản ngân hàng: '
          + (cu.nganHang || '?') + ' ' + (cu.stk || '(trống)') + ' → ' + (hs.nganHang || '?') + ' ' + (hs.stk || '(trống)')
          + (hs.chuTK ? ' (' + hs.chuTK + ')' : '') + '. Kiểm lại trước khi chuyển lương.');
      save(); App.closeModal(); App.render(); App.toast('Đã lưu thông tin của anh/chị ✓');
      return;
    }
    const email = (d._email || '').trim(); delete d._email;
    const hs = {};
    Object.keys(d).forEach(k => { const v = String(d[k] || '').trim(); if (v) hs[k] = v; });
    if (hs.stk) hs.stk = hs.stk.replace(/\s+/g, '');
    if ((st.email || '') !== email && st.email && !confirm('Đổi email đăng nhập của ' + st.name + ' từ "' + st.email + '" sang "' + (email || '(trống)') + '"?\nNgười này sẽ phải đăng nhập bằng email mới.')) return;
    st.email = email;
    st.hs = hs; st._up = Date.now();
    save(); App.closeModal(); App.render(); App.toast('Đã lưu thông tin ✓');
  },
  xuat(){
    const fs = this.NHOM.flatMap(g => g[1]);
    const dong = [['Họ tên', 'Chức danh', 'Trạng thái', ...fs.map(f => f[1])]];
    this.ds().forEach(st => dong.push([st.name, st.role || '', st.active === false ? 'Đã nghỉ' : 'Đang làm', ...fs.map(f => this.gt(st, f[0]))]));
    const csv = '\ufeff' + dong.map(r => r.map(x => '"' + String(x == null ? '' : x).replace(/"/g, '""') + '"').join(',')).join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], {type: 'text/csv;charset=utf-8'}));
    a.download = 'thong-tin-nhan-vien-' + todayISO() + '.csv';
    a.click();
  },
};

SCREENS.hr = () => {
  const M = monthOf(todayISO());
  /* Không phải quản lý thì chỉ thấy Chấm công — không xem được lương, hoa hồng của người khác */
  const HRTABS = Perm.can('luong')
    ? [['payroll','Bảng lương'],['thongtin','Thông tin nhân viên'],['tonghop','Tổng hợp tháng'],['minhchung','Hồ sơ minh chứng'],['attendance','Chấm công'],['nghiphep','Nghỉ phép'],['loi','Lỗi'],['congviec','Phân công việc'],['commission','Hoa hồng'],['kpi','KPI · Thưởng · Phạt'],['danhgia','Đánh giá tháng'],['cuatoi','Phiếu lương của tôi']]
    : [['attendance','Chấm công'],['nghiphep','Nghỉ phép'],['loi','Lỗi'],['congviec','Phân công việc'],['cuatoi','Phiếu lương của tôi'],['thongtin','Thông tin của tôi']];
  if (!HRTABS.some(t => t[0] === App.state.hrTab)) App.state.hrTab = HRTABS[0][0];
  const tab = App.state.hrTab;

  let body = '';
  if (tab === 'payroll') body = Luong.tab();

  if (tab === 'attendance') {
    const T = todayISO();
    const TEN_KIA = typeof chiNhanhKia === 'function' ? chiNhanhKia() : 'chi nhánh kia';
    /* Đã đánh dấu công tác chi nhánh kia thì KHÔNG báo đỏ "ngoài mạng phòng khám" nữa
       — mạng lạ là đương nhiên, báo đỏ chỉ làm người xem tưởng có chuyện. */
    const netPill = (n, kia) => kia ? `<span class="pill info">Công tác ${h(TEN_KIA)}</span>`
      : n==='clinic' ? '<span class="pill ok">Tại phòng khám</span>'
      : n==='outside' ? '<span class="pill danger">Ngoài mạng phòng khám</span>' : '<span class="pill mutedp">Chưa rõ mạng</span>';
    /* Người đã nghỉ việc thì không bao giờ chấm công hôm nay được nữa (đăng nhập đã
       bị khóa), để trong bảng chỉ tổ dài thêm mấy dòng "chưa chấm công" vô nghĩa. */
    const dangLam = db.staff.filter(st => st.active !== false && !laDemo(st));
    const today = dangLam.map(st => {
      const l = Att.logOf(st.id, T), t = Att.tinh(l);
      const nhan = !l || !l.inAt ? '' : [
        t.tre    ? `<span class="pill warn">trễ ${gioPhut(t.tre)}</span>` : '',
        t.veTrua ? `<span class="pill mutedp">về trưa</span>` : '',
        t.som    ? `<span class="pill warn">về sớm ${gioPhut(t.som)}</span>` : '',
        t.dangLam? `<span class="pill info">đang làm</span>` : '',
      ].filter(Boolean).join(' ');
      return `<tr><td><b>${h(st.name)}</b><br><span class="sub-line">${h(st.role)}</span></td>
        <td class="num">${Att.gioHien(l,'vao')}</td>
        <td class="num">${Att.gioHien(l,'ra')}</td>
        <td class="num">${l&&l.inAt ? gioPhut(t.phut) : '—'}<br><span class="sub-line">${t.buoi.join(' + ')||''}</span></td>
        <td>${(l && l.coSoKia) ? netPill(l && l.net, 1)
              : l ? (netPill(l.net) + (nhan ? '<br>' + nhan : ''))
              : '<span class="sub-line">chưa chấm công</span>'}</td>
        <td style="white-space:nowrap">
          <button class="btn small${(l && l.coSoKia) ? ' primary' : ''}" onclick="Att.congTacKia('${st.id}','${T}')"
            title="Hôm nay bạn này làm ở ${h(TEN_KIA)}">${(l && l.coSoKia) ? '✓ ' : ''}${h(TEN_KIA)}</button>
          <button class="btn small" onclick="Att.editForm('${st.id}','${T}')">Sửa</button></td></tr>`;
    }).join('');
    /* Bảng tổng tháng thì KHÔNG bỏ hẳn người đã nghỉ: ai nghỉ giữa tháng vẫn có công
       thật trong tháng đó, bỏ đi là bảng lương thiếu người. Chỉ giấu người đã nghỉ mà
       tháng này không đi ngày nào, và đánh dấu rõ ai đã nghỉ. */
    /* Chọn được tháng để xem lại tháng cũ (trước chỉ xem được tháng hiện tại) */
    const MC = /^\d{4}-\d{2}$/.test(App.state.ccThang || '') ? App.state.ccThang : M;
    const so = n => String(Math.round(n * 10) / 10).replace('.', ',');
    const sum = Att.baoCaoThang(MC).map(({st, s, ng}) => {
      const tongNghi = ng.coPhep + ng.khongPhep;
      const dsNgay = ng.ngay.map(x => fmtD(x.d).slice(0, 5) + (x.n < 1 ? ' (½)' : '') + (x.phep ? ' có phép' : ' không phép')).join('\n');
      return `<tr><td><b>${h(st.name)}</b>${st.active === false ? ' <span class="pill mutedp">đã nghỉ</span>' : ''}</td>
        <td class="r num" style="font-weight:700">${s.cong ? s.cong.toFixed(2).replace(/\.?0+$/,'') : '0'}</td>
        <td class="r num">${gioPhut(s.phut)}</td>
        <td class="r num">${s.days}</td>
        <td class="r num" ${tongNghi ? `title="${h(dsNgay)}" style="cursor:help"` : ''}>${tongNghi ? `<b>${so(tongNghi)}</b><br><span class="sub-line">${ng.coPhep ? so(ng.coPhep) + ' có phép' : ''}${ng.coPhep && ng.khongPhep ? ' · ' : ''}${ng.khongPhep ? `<span style="color:var(--danger)">${so(ng.khongPhep)} không phép</span>` : ''}</span>` : '0'}</td>
        <td class="r num" ${s.late?'style="color:var(--warn);font-weight:700"':''}>${s.late?s.late+' ('+gioPhut(s.phutTre)+')':'0'}</td>
        <td class="r num">${s.veTre ? `<b>${gioPhut(s.phutVeTre)}</b><br><span class="sub-line">${s.veTre} ngày</span>` : '0'}</td>
        <td class="r num" ${s.som?'style="color:var(--warn)"':''}>${s.som ? `<b>${gioPhut(s.phutSom)}</b><br><span class="sub-line">${s.som} lần</span>` : '0'}</td>
        <td class="r num">${s.veTrua}</td>
        <td class="r num">${s.kia || ''}</td>
        <td class="r num" ${s.outside?'style="color:var(--danger);font-weight:700"':''}>${s.outside}</td>
        <td class="r num">${(n => n ? `<b style="color:var(--danger)">${n}</b>` : '0')((s.loi || 0) + LoiNS.tongTay(st.id, MC))}</td></tr>`;
    }).join('');
    /* Bỏ chấm công bằng mã QR (03/12/2026): mỗi nhân viên tự bấm nút trên app bằng
       tài khoản của mình. Vẫn kiểm mạng phòng khám, ngoài mạng thì chờ quản lý duyệt. */
    body = `
    ${Att.myCardHTML()}
    <div class="page-head" style="margin-bottom:12px">
      ${Perm.only('caidat', `<button class="btn" onclick="HR.dsNhanVien()">Sửa nhân viên</button>
      <button class="btn" onclick="Att.settingsForm()">Cài đặt</button>`)}
      <span class="spacer"></span>
      <span class="sub-line">${h(Att.moTaTuan())}${db.clinic.wifiIp?' · mạng phòng khám đã đặt':' · chưa đặt mạng phòng khám'}${Att.toaDoPK()?' · vị trí đã đặt':' · chưa đặt vị trí'}</span>
    </div>
    ${Att.choDuyetHTML()}
    <div class="card mb"><div class="card-h"><h2>Hôm nay — ${fmtD(T)}</h2><span class="hint">nhân viên tự bấm chấm công trên app bằng tài khoản của mình</span></div>
      <div class="tbl-wrap"><table style="min-width:780px">
        <thead><tr><th>Nhân viên</th><th>Giờ vào</th><th>Giờ ra</th><th>Làm được</th><th>Ghi nhận</th><th></th></tr></thead>
        <tbody>${today}</tbody></table></div></div>
    <div class="card"><div class="card-h"><h2>Tổng hợp tháng ${MC.slice(5)}/${MC.slice(0,4)}</h2>
        <input type="month" value="${MC}" max="${M}" onchange="App.state.ccThang=this.value;App.render()" style="margin-left:8px">
        <span class="spacer"></span>
        <button class="btn small" onclick="Att.xuatThang('${MC}')">Tải Excel (CSV)</button></div>
      <div class="tbl-wrap"><table style="min-width:900px">
        <thead><tr><th>Nhân viên</th><th class="r">Số công</th><th class="r">Tổng giờ</th><th class="r">Ngày đi làm</th><th class="r">Ngày nghỉ</th><th class="r">Đi trễ</th><th class="r" title="Chấm ra sau giờ đóng cửa">Về trễ</th><th class="r">Về sớm</th><th class="r">Về trưa</th><th class="r">Công tác ${h(typeof chiNhanhKia === 'function' ? chiNhanhKia() : 'CN kia')}</th><th class="r">Chấm ngoài PK</th><th class="r" title="Lỗi đi trễ app tự tính + lỗi ghi ở tab Lỗi">Lỗi</th></tr></thead>
        <tbody>${sum}</tbody></table></div>
      <div class="card-b sub-line"><b>Ngày nghỉ</b> = ngày không chấm công (tính tới hôm qua, kể từ lần chấm công đầu tiên của người đó trên app);
        <b>có phép</b> là có đơn nghỉ đã duyệt, đơn nghỉ một buổi tính ½ ngày. Rê chuột vào số ngày nghỉ để xem từng ngày.
        <b>Đi trễ</b> = vào sau giờ bắt đầu ca. <b>Về sớm</b> = tổng thời gian ra trước giờ tan ca.
        <b>Lỗi</b> = lỗi đi trễ app tự tính cộng lỗi ghi ở tab Lỗi. <b>Về trễ</b> = chấm ra sau giờ đóng cửa (quá ${+(db.clinic.treCho ?? 5)} phút), chỉ để theo dõi, không cộng công.</div></div>
    <div class="note-block" style="margin-top:12px">Hôm nào nhân viên sang làm ở <b>${h(typeof chiNhanhKia === 'function' ? chiNhanhKia() : 'chi nhánh kia')}</b>
      thì lễ tân bấm nút tên chi nhánh đó ở dòng của bạn ấy. Ngày đó tính là đi làm bình thường và
      <b>không bị báo đỏ "ngoài mạng phòng khám"</b> — người ở chi nhánh kia thì mạng lạ là đương nhiên.
      Bấm lại lần nữa là bỏ đánh dấu.</div>
    <div class="note-block" style="margin-top:12px">Một ngày đủ ca hôm nay = <b>${gioPhut(Att.phutChuan(todayISO()))}</b> (${h(Att.moTaCa(todayISO()))}) = <b>1 công</b>.
      Giờ nghỉ trưa không tính công, nên <b>ai ở lại buổi trưa và ai về rồi quay lại đều ra cùng số giờ</b> — chỉ cần chấm vào lúc đến và chấm ra lúc về hẳn.
      Ai về trưa không quay lại thì chỉ được công buổi sáng.</div>`;
  }

  /* Trước đây Công việc có tab riêng trên thanh bên, mà Nhân sự cũng có tab "Phân
     công việc" — hai cửa vào cùng một thứ, người dùng không biết nên bấm cái nào và
     mỗi cái thiếu một nửa chức năng. Gộp lại: giữ đủ mọi thứ của tab cũ, thêm cách
     xem theo từng nhân viên vốn chỉ có bên Nhân sự. */
  if (tab === 'nghiphep') {
    const ql = Nghi.laQL(), me = Nghi.toi();
    const tatCa = Nghi.ds().filter(x => (staffById(x.staffId) || {}).active !== false && !laDemo(staffById(x.staffId))).sort((a, b) => (a.tuNgay < b.tuNgay ? 1 : -1));
    const cho = tatCa.filter(x => x.trangThai === 'Chờ duyệt');
    const cua = ql ? tatCa : tatCa.filter(x => x.staffId === me);
    const pill = x => `<span class="pill ${x.trangThai === 'Đã duyệt' ? 'ok' : x.trangThai === 'Từ chối' ? 'danger' : 'warn'}">${h(x.trangThai)}</span>`;
    const dong = x => `<tr>
      <td><b>${h(Nghi.ten(x.staffId))}</b>${x.gap ? ' <span class="pill danger">báo gấp</span>' : ''}
        ${(() => { const l = x.loai === 'Về sớm' ? Nghi.conLuot(x.staffId, x.tuNgay) : null;
          return l ? `<br><span class="sub-line">lượt về sớm tuần đó: ${l.dung}/${l.han}</span>` : ''; })()}</td>
      <td>${h(x.loai)}${x.gio ? ' <b class="num">' + h(x.gio) + '</b>' : ''}</td>
      <td class="num">${fmtD(x.tuNgay)}${x.denNgay && x.denNgay !== x.tuNgay ? ' – ' + fmtD(x.denNgay) : ''}</td>
      <td>${h(x.lyDo || '')}${(x.vuong || []).length ? '<br><span class="sub-line" style="color:var(--danger)">' + h(x.vuong.join(' ')) + '</span>' : ''}</td>
      <td>${pill(x)}${x.duyetBoi ? '<br><span class="sub-line">' + h(Nghi.ten(x.duyetBoi)) + '</span>' : ''}</td>
      <td style="white-space:nowrap">
        ${ql && x.trangThai === 'Chờ duyệt' ? `<button class="btn small primary" onclick="Nghi.quyet('${x.id}',true)">Duyệt</button>
          <button class="btn small danger" onclick="Nghi.quyet('${x.id}',false)">Từ chối</button>` : ''}
        ${(ql || x.staffId === me) ? `<button class="btn small" onclick="Nghi.form('${x.id}')">Sửa</button>` : ''}</td></tr>`;

    body = `
    <div class="form-actions" style="justify-content:flex-start;margin-bottom:12px">
      <button class="btn primary" onclick="Nghi.form()">${IC.plus} Xin nghỉ / về sớm</button>
      ${ql && cho.length ? `<span class="pill warn">${cho.length} đơn chờ duyệt</span>` : ''}
    </div>

    <div class="card mb"><div class="card-b" style="font-size:13px">
      ${NP_CHU_THICH.map(([ten, loai, mo]) => `<div style="margin-bottom:6px">
        <b>${h(ten)}</b> <span class="sub-line">(chọn loại: ${h(loai)})</span><br>
        <span class="sub-line">${h(mo)}</span></div>`).join('')}
      <div class="sub-line" style="border-top:1px solid var(--line);padding-top:8px;margin-top:4px">
        <b>Báo trước ${NP_BAO_TRUOC} ngày</b> thì đơn được ghi nhận luôn.
        Xin gấp dưới ${NP_BAO_TRUOC} ngày, trùng khung giờ, làm phòng còn dưới ${NP_TOI_THIEU_TROTHU} trợ thủ hoặc quá số lượt thì
        <b>app không nhận đơn</b>: hãy xin trực tiếp quản lý, app cũng báo cho quản lý biết.
        Mỗi tháng ${NP_PHEP_THANG} ngày phép, nghỉ Thứ Bảy hoặc Chủ nhật tính 2 ngày; quá số này app hiện cảnh báo.</div>
    </div></div>

    ${(() => {
      /* Bảng này để quản lý NHÌN, không phải để điền. Nhân viên tự đăng ký lượt của
         mình; quản lý chỉ cần thấy tuần này ai về sớm ngày nào, có trùng giờ không. */
      const [d1, d2] = Nghi.tuanCua(todayISO());
      const ds = (db.staff || []).filter(s => s.active !== false && !laDemo(s));
      const luot = {};
      Nghi.ds().filter(x => Nghi.duyet(x) || x.trangThai === 'Chờ duyệt')
        .filter(x => x.loai === 'Về sớm' && Nghi.ngayCua(x).some(n => n >= d1 && n <= d2))
        .forEach(x => (luot[x.staffId] || (luot[x.staffId] = [])).push(x));
      const ai = ds.filter(s => (luot[s.id] || []).length || s.veSomTuan != null);
      if (!ai.length) return `<div class="note-block">Tuần này (${fmtD(d1)} – ${fmtD(d2)}) chưa ai đăng ký về sớm.
        Nhân viên tự bấm <b>Xin nghỉ / về sớm</b> ở trên, chọn loại <b>Về sớm</b> — đơn trùng khung giờ
        hoặc làm phòng còn dưới ${NP_TOI_THIEU_TROTHU} trợ thủ thì app không nhận.</div>`;
      return `<div class="card"><div class="card-h"><h2>Về sớm tuần này</h2>
        <span class="hint">${fmtD(d1)} – ${fmtD(d2)} · nhân viên tự đăng ký</span></div>
        <div class="tbl-wrap"><table style="min-width:560px">
          <thead><tr><th>Nhân viên</th><th>Ngày · giờ đã đăng ký</th><th class="r">Số lượt</th></tr></thead>
          <tbody>${ai.map(s => { const l = (luot[s.id] || []).slice()
              .sort((a, b) => (a.tuNgay < b.tuNgay ? -1 : 1));
            const han = s.veSomTuan != null ? +s.veSomTuan : null;
            return `<tr><td>${h(s.name)}</td>
              <td>${l.map(x => `<span class="pill ${x.trangThai === 'Đã duyệt' ? 'ok' : 'warn'}">${fmtD(x.tuNgay)}${x.gio ? ' · ' + h(x.gio) : ''}</span>`).join(' ') || '<span class="sub-line">—</span>'}</td>
              <td class="r num" style="font-weight:700${han !== null && l.length > han ? ';color:var(--danger)' : ''}">${l.length}${han !== null ? '/' + han : ''}</td></tr>`;
          }).join('')}</tbody></table></div>
        <div class="card-b"><div class="combo-hint">Ô vàng là đơn <b>đang chờ duyệt</b>, ô xanh là đã được ghi nhận.
          App không nhận đơn khi <b>trùng khung giờ với người khác</b>, khi phòng còn dưới
          ${NP_TOI_THIEU_TROTHU} trợ thủ, khi về sớm quá ${NP_VESOM_THANG} lần/tháng, hoặc khi báo gấp dưới ${NP_BAO_TRUOC} ngày.</div></div></div>`;
    })()}

    ${Nghi.bangBaoCao()}

    ${ql && cho.length ? `<div class="card"><div class="card-h"><h2>Chờ duyệt</h2>
      <span class="hint">${cho.length} đơn</span></div>
      <div class="tbl-wrap"><table style="min-width:820px">
        <thead><tr><th>Ai</th><th>Loại</th><th>Ngày</th><th>Lý do</th><th>Trạng thái</th><th></th></tr></thead>
        <tbody>${cho.map(dong).join('')}</tbody></table></div></div>` : ''}

    <div class="card"><div class="card-h"><h2>${ql ? 'Tất cả đơn nghỉ' : 'Đơn của tôi'}</h2>
      <span class="hint">${cua.length} đơn</span></div>
      <div class="tbl-wrap"><table style="min-width:820px">
        <thead><tr><th>Ai</th><th>Loại</th><th>Ngày</th><th>Lý do</th><th>Trạng thái</th><th></th></tr></thead>
        <tbody>${cua.map(dong).join('') || '<tr><td colspan="6" class="sub-line">Chưa có đơn nào.</td></tr>'}</tbody></table></div></div>`;
  }

  if (tab === 'congviec') body = CV.man(true);

  if (tab === 'commission') {
    /* Xem lại được tháng cũ; bỏ trống ô tháng thì về tháng này */
    const MH = /^\d{4}-\d{2}$/.test(App.state.hhThang || '') ? App.state.hhThang : M;
    body = `
    <div class="page-head" style="margin-bottom:12px">
      ${Perm.only('caidat', `<button class="btn" onclick="QT.bang()">Quy trình & tỷ lệ công đoạn</button>`)}
      <span class="spacer"></span></div>
    <div class="note-block mb">Hoa hồng tính theo <b>công đoạn đã làm</b>: ai làm bước nào hưởng bước đó,
      nên một ca chia được cho nhiều người. Phục hình thì <b>trừ tiền lab rồi mới tính %</b>.
      Tiền công <b>tính theo mức khách đã thanh toán</b> cho hạng mục đó: khách trả 60% thì cả ca nhận 60%,
      trả nốt thì phần còn lại tự cộng vào tháng thu tiền.
      Ghi công đoạn ở tab <b>Điều trị</b> → cột <b>Công đoạn</b> của từng hạng mục.</div>
    <div class="card mb"><div class="card-h"><h2>Tổng hoa hồng tháng ${MH.slice(5)}/${MH.slice(0,4)}</h2>
        <input type="month" value="${MH}" max="${M}" onchange="App.state.hhThang=this.value;App.render()" style="margin-left:8px"></div>
    <div class="tbl-wrap"><table>
      <thead><tr><th>Nhân viên</th><th class="r">Số công đoạn</th><th class="r">Theo công đoạn</th><th class="r">Tổng hoa hồng</th><th></th></tr></thead>
      <tbody>${db.staff.filter(st => !laDemo(st) && (st.active !== false || QT.congThang(MH, st.id).length || HR.commissionOf(st, MH))).map(st => {
        const ds = QT.congThang(MH, st.id);
        return `<tr><td><b>${h(st.name)}</b><br><span class="sub-line">${h(st.role||'')}</span></td>
          <td class="r num">${ds.filter(x => !x.bh).length}</td>
          <td class="r num">${money(QT.hoaHong(st.id, MH))}</td>
          <td class="r num" style="font-weight:700">${money(HR.commissionOf(st, MH))}</td>
          <td>${Perm.only('caidat', `<button class="btn small" onclick="HR.staffForm('${st.id}')">${QT.mucCua(st)}%</button>`)}</td></tr>`;
      }).join('')}</tbody></table></div></div>
    <div class="card"><div class="card-h"><h2>Chi tiết công đoạn đã làm</h2>
      <span class="hint">tháng ${MH.slice(5)}/${MH.slice(0,4)}</span></div>
      <div class="card-b">${QT.bangThang(MH)}</div></div>`;
  }

  if (tab === 'kpi') {
    const MK = /^\d{4}-\d{2}$/.test(App.state.kpiThang || '') ? App.state.kpiThang : M;
    /* Khoản thưởng/phạt mới luôn ghi ngày hôm nay, nên xem tháng cũ thì giấu nút Thêm */
    body = `
    <div class="card mb"><div class="card-h"><h2>KPI doanh thu bác sĩ — tháng ${MK.slice(5)}/${MK.slice(0,4)}</h2>
        <input type="month" value="${MK}" max="${M}" onchange="App.state.kpiThang=this.value;App.render()" style="margin-left:8px"></div><div class="card-b hbars" style="gap:16px">
      ${db.staff.filter(s=>s.kpiTarget>0 && !laDemo(s) && (s.active!==false || HR.revenueOf(s, MK))).map(st => { const rev = HR.revenueOf(st, MK); const pct = Math.min(100, Math.round(rev/st.kpiTarget*100));
        return `<div class="hbar"><div class="hb-top"><b>${h(st.name)}</b><span class="num">${money(rev)} / ${money(st.kpiTarget)} · ${pct}%</span></div><div class="hb-track"><div class="hb-fill" style="width:${pct}%"></div></div></div>`;}).join('')}
    </div></div>
    <div class="card"><div class="card-h"><h2>Thưởng & phạt tháng ${MK.slice(5)}/${MK.slice(0,4)}</h2><span class="spacer"></span>${MK === M ? `<button class="btn small" onclick="HR.bonusForm()">${IC.plus} Thêm</button>` : '<span class="hint">Muốn thêm thì chọn về tháng này</span>'}</div>
    <div class="tbl-wrap"><table>
      <thead><tr><th>Ngày</th><th>Nhân viên</th><th>Lý do</th><th class="r">Số tiền</th></tr></thead>
      <tbody>${db.bonuses.filter(b=>monthOf(b.date)===MK).map(b=>`<tr><td class="num">${fmtD(b.date)}</td><td>${h((staffById(b.staffId)||{}).name)}</td><td>${h(b.reason)}</td>
        <td class="r num" style="font-weight:700;color:var(--${b.amount>0?'ok':'danger'})">${b.amount>0?'+':'−'}${money(Math.abs(b.amount))}</td></tr>`).join('') || '<tr><td colspan="4" class="sub-line">Chưa có ghi nhận.</td></tr>'}</tbody></table></div></div>`;
  }

  if (tab === 'danhgia') body = DanhGia.tab();
  if (tab === 'loi') body = LoiNS.tab();
  if (tab === 'tonghop') body = Luong.tongHop();
  if (tab === 'minhchung') body = MinhChung.tab();
  if (tab === 'cuatoi') body = Luong.cuaToi();
  if (tab === 'thongtin') body = NV.tab();

  return `
  <div class="page-head"><h1>Nhân sự</h1><span class="spacer"></span></div>
  <div class="subtabs">
    ${HRTABS.map(([k,l])=>`<button class="subtab ${tab===k?'active':''}" onclick="HR.tab('${k}')">${l}</button>`).join('')}
  </div>${body}`;
};

/* ---------- Lab ---------- */
/* ---------- Bảng giá gia công răng sứ (lab) ----------
   Trước đây mức tiền lab nằm cứng trong từng quy trình, muốn đổi phải sửa mã.
   Nay để thành một bảng giá riêng, quản lý tự sửa trong tab Cài đặt. */
const GiaLab = {
  /* Giá gốc chép từ Bảng 7 "TIỀN LAB — TRỪ RA TRƯỚC KHI TÍNH %" trong bảng tính lương.
     TÊN thì đặt ĐÚNG NHƯ TRONG BẢNG GIÁ DỊCH VỤ, không đặt tên riêng. Trước đây hai
     bên gọi khác nhau — bán là "Răng toàn sứ Zirconia" mà lab ghi "Sứ Zirconia",
     bán "Răng tháo lắp nhựa — Nhật" mà lab ghi "RTL Nhật" — nên nhìn hai bảng cạnh
     nhau không biết dòng nào ăn với dòng nào, và mấy dòng na ná nhau rất dễ bấm nhầm.

     p = 0 nghĩa là CHƯA BIẾT giá lab, không phải lab làm miễn phí. Tiền lab bị trừ ra
     trước khi tính hoa hồng nên đặt đại một con số là sai lương cả phòng khám — để 0
     và đánh dấu rõ cho quản lý điền. */
  MAC_DINH: [
    /* --- Phục hình sứ --- */
    {g:'Phục hình sứ', n:'Răng toàn sứ Zirconia',        d:'răng', p:600000},
    {g:'Phục hình sứ', n:'Răng toàn sứ DDBio',           d:'răng', p:700000},
    {g:'Phục hình sứ', n:'Răng toàn sứ Cercon',          d:'răng', p:1000000},
    {g:'Phục hình sứ', n:'Răng toàn sứ Lava',            d:'răng', p:1400000},
    {g:'Phục hình sứ', n:'Răng toàn sứ Orodent',         d:'răng', p:0},
    {g:'Phục hình sứ', n:'Răng sứ kim loại thường',      d:'răng', p:180000},
    {g:'Phục hình sứ', n:'Răng sứ Titan',                d:'răng', p:280000},
    {g:'Phục hình sứ', n:'Răng sứ Chrome - Coban',       d:'răng', p:0},
    {g:'Phục hình sứ', n:'Mặt dán sứ Veneer Emax Press', d:'răng', p:1200000},
    {g:'Phục hình sứ', n:'Mặt dán sứ Veneer Lisi Press', d:'răng', p:0},
    {g:'Phục hình sứ', n:'Endocrown',                    d:'răng', p:0},
    {g:'Phục hình sứ', n:'Inlay / Onlay Emax',           d:'răng', p:0},
    {g:'Phục hình sứ', n:'Cùi giả Zirconia',             d:'răng', p:400000},
    {g:'Phục hình sứ', n:'Cùi giả kim loại',             d:'răng', p:0},
    /* --- Phục hình tháo lắp --- */
    {g:'Phục hình tháo lắp', n:'Răng tháo lắp nhựa — Nhật', d:'răng', p:50000},
    {g:'Phục hình tháo lắp', n:'Răng tháo lắp nhựa — Mỹ',   d:'răng', p:90000},
    {g:'Phục hình tháo lắp', n:'Răng tháo lắp nhựa — Đức',  d:'răng', p:0},
    {g:'Phục hình tháo lắp', n:'Hàm khung hợp kim thường',  d:'cái',  p:0},
    {g:'Phục hình tháo lắp', n:'Hàm khung hợp kim Titan',   d:'cái',  p:400000},
    {g:'Phục hình tháo lắp', n:'Nhựa cường lực',            d:'cái',  p:0},
    {g:'Phục hình tháo lắp', n:'Lưới',                      d:'cái',  p:100000},
    {g:'Phục hình tháo lắp', n:'Móc dẻo',                   d:'cái',  p:150000},
    {g:'Phục hình tháo lắp', n:'Mắc cài bi',                d:'cái',  p:1500000},
    {g:'Phục hình tháo lắp', n:'Chốt bi Rhein83',           d:'cái',  p:1200000},
    /* --- Khác: có trả cho lab nhưng không bán thành một dịch vụ riêng --- */
    {g:'Khác', n:'Khung liên kết (Ozean)',   d:'cái',  p:600000},
    {g:'Khác', n:'Mắc cài đơn (Ozean)',      d:'cái',  p:400000},
    {g:'Khác', n:'Răng tháo lắp Composite',  d:'răng', p:120000},
    {g:'Khác', n:'Răng tháo lắp Excellent',  d:'răng', p:250000},
  ],
  NHOM: ['Phục hình sứ', 'Phục hình tháo lắp', 'Khác'],
  /* Tên cũ -> tên mới, để máy đã dùng không mất giá đã chỉnh tay */
  DOI_TEN: {
    'Sứ kim loại': 'Răng sứ kim loại thường', 'Sứ Titan': 'Răng sứ Titan',
    'Sứ Zirconia': 'Răng toàn sứ Zirconia',   'Sứ DDbio': 'Răng toàn sứ DDBio',
    'Sứ Cercon': 'Răng toàn sứ Cercon',       'Sứ Lava 3M': 'Răng toàn sứ Lava',
    'Veneer': 'Mặt dán sứ Veneer Emax Press',
    'RTL Nhật': 'Răng tháo lắp nhựa — Nhật',  'RTL Mỹ': 'Răng tháo lắp nhựa — Mỹ',
    'RTL Composite': 'Răng tháo lắp Composite', 'RTL Excellent': 'Răng tháo lắp Excellent',
    'Chốt bi Rhein83 (Cetec)': 'Chốt bi Rhein83',
    'Mắc cài bi (Ozean)': 'Mắc cài bi',
    'Hàm khung titan': 'Hàm khung hợp kim Titan',
  },
  ds(){
    if (!db.giaLab || !db.giaLab.length) db.giaLab = this.MAC_DINH.map(x => Object.assign({id: uid()}, x));
    return db.giaLab;
  },
  bang(){
    if (!Perm.xemGiaLab()) { App.toast('Giá lab chỉ quản lý xem được'); return; }
    const sua = Perm.can('caidat');
    const ds = this.ds();
    const dong = x => `<tr>
      <td>${sua ? `<input value="${h(x.n)}" onchange="GiaLab.sua('${x.id}','n',this.value)">` : h(x.n)}
        ${!(+x.p) ? '<span class="pill warn">chưa có giá</span>' : ''}</td>
      <td style="width:110px">${sua ? `<input value="${h(x.d||'')}" onchange="GiaLab.sua('${x.id}','d',this.value)">` : h(x.d||'')}</td>
      <td class="r" style="width:150px">${sua ? Tien.o('', x.p, `onchange="GiaLab.sua('${x.id}','p',this.value)"`) : money(x.p)}</td>
      <td style="width:56px">${sua ? `<button class="btn small danger" onclick="GiaLab.xoa('${x.id}')">Xóa</button>` : ''}</td></tr>`;
    /* Xếp theo nhóm đúng như bảng giá dịch vụ; dòng tự thêm chưa có nhóm dồn xuống cuối */
    const nhom = this.NHOM.map(g => ({g, ds: ds.filter(x => x.g === g)}))
      .concat([{g: '(chưa xếp nhóm)', ds: ds.filter(x => !this.NHOM.includes(x.g))}])
      .filter(x => x.ds.length);
    const rows = nhom.map(({g, ds: dsg}) => `
      <tr><td colspan="4" style="background:var(--surface2);font-weight:700">${h(g)}
        <span class="sub-line">· ${dsg.length} loại</span></td></tr>
      ${dsg.map(dong).join('')}`).join('');
    const thieu = ds.filter(x => !(+x.p)).length;
    App.modal('Bảng giá gia công răng sứ (lab)', `
      <div class="note-block mb">Đây là <b>tiền trả cho lab</b>, không phải giá bán cho khách.
        Khi tính hoa hồng phục hình, phần mềm <b>trừ tiền lab trước rồi mới tính %</b> —
        mức ở đây dùng khi lab được chọn không có giá riêng.<br>
        Tên đặt <b>đúng như trong bảng giá dịch vụ</b> để nhìn là biết dòng nào ăn với dòng nào.</div>
      ${thieu ? `<div class="note-block warn-block mb"><b>${thieu} loại chưa có giá lab.</b>
        Phần mềm để trống chứ không đặt đại, vì tiền lab bị trừ ra trước khi tính hoa hồng —
        đặt sai là lệch lương cả phòng khám. Hỏi lab rồi điền vào.</div>` : ''}
      <div class="tbl-wrap"><table style="min-width:520px">
        <thead><tr><th>Loại gia công</th><th>Đơn vị</th><th class="r">Giá lab</th><th></th></tr></thead>
        <tbody>${rows || '<tr><td colspan="4" class="sub-line">Chưa có dòng nào.</td></tr>'}</tbody></table></div>
      <div class="form-actions">
        ${sua ? `<button class="btn" onclick="GiaLab.them()">${IC.plus} Thêm dòng</button>
        <button class="btn" onclick="GiaLab.datLai()">Nạp lại bảng mặc định</button>` : ''}
        <span class="spacer"></span><button class="btn primary" onclick="App.closeModal()">Xong</button></div>`);
  },
  sua(id, k, v){
    if (!Perm.can('caidat')) { App.toast('Chỉ quản lý mới sửa được bảng giá lab'); return; }
    const x = this.ds().find(y => y.id === id); if (!x) return;
    x[k] = (k === 'p') ? num(v) : v;
    save(); App.toast('Đã lưu ✓');
  },
  them(){
    this.ds().push({id: uid(), n: '', d: 'răng', p: 0});
    save(); this.bang();
  },
  xoa(id){
    if (!confirm('Xóa dòng này khỏi bảng giá lab?')) return;
    db.giaLab = this.ds().filter(x => x.id !== id);
    save(); this.bang();
  },
  datLai(){
    if (!confirm('Nạp lại bảng giá lab mặc định? Những dòng đã sửa sẽ mất.')) return;
    db.giaLab = this.MAC_DINH.map(x => Object.assign({id: uid()}, x));
    save(); this.bang(); App.toast('Đã nạp lại ✓');
  },
};

const Lab = {
  form(id){
    const l = id ? db.labs.find(x=>x.id===id) : {sent:todayISO(), due:isoAdd(todayISO(),5), qty:1};
    App.modal(id?'Sửa phiếu gởi lab':'Gởi hàng lab', `
    <form class="form-grid" onsubmit="Lab.save(event,'${id||''}')">
      <div class="f full"><label>Khách hàng</label>
        ${Combo.html('cbLabCust','customerName', custLabel(custById(l.customerId)), custOptions(),
          'Gõ tên, số điện thoại hoặc mã KH', Lab.chonKhachLab)}
        <input type="hidden" name="customerId" value="${h(l.customerId||'')}"></div>
      <div class="f full"><label>Lab</label>
        ${Combo.html('cbLabName','labName', l.labName||'', BangLab.ten().concat(LABS), 'Gõ tên lab',
          Lab.chonLab, 'Lab có sẵn bảng giá thì chọn xong tự áp giá. Lab khác cứ gõ tự do.')}</div>
      <div class="f"><label>Loại răng / phục hình</label>
        ${Combo.html('cbLabType','type', l.type||'', BangLab.goiY(l.labName), 'Gõ loại phục hình', Lab.chonLoai)}
        <div class="combo-hint" id="labGhi">${h((BangLab.mon(l.labName, l.type)||{}).ghi || '')}</div></div>
      <div class="f full"><label>Vị trí răng</label>
        ${Tooth.chonSoHTML('teeth', {giaTri: l.teeth || '', khach: l.customerId || '', khachTu: 'customerId',
          onchon: 'Lab.theoRang()'})}</div>
      <div class="f"><label>Số lượng (đơn vị)</label>
        <input type="number" name="qty" value="${l.qty||1}" min="1" oninput="Lab.tinhTien()"></div>
      ${Perm.xemGiaLab() ? `<div class="f"><label>Đơn giá lab (đ)</label>
        ${Tien.o('donGia', l.donGia || 0, 'oninput="Lab.tinhTien()"')}
        <div class="combo-hint">Tự điền theo bảng giá của lab; sửa tay được nếu lab báo khác.</div></div>
      <div class="f"><label>Thành tiền</label>
        <div class="tooth-info" id="labTien" style="margin-top:0">${money((+l.donGia||0) * (+l.qty||1))}</div></div>`
        : Tien.an('donGia', l.donGia, `data-mon="${h(Lab.khoaMon(l.labName, l.type))}" data-goc="${+l.donGia || 0}"`)}
      <div class="f"><label>Ngày gởi</label><input type="date" name="sent" value="${h(l.sent||'')}" required></div>
      <div class="f"><label>Hẹn nhận về</label><input type="date" name="due" value="${h(l.due||'')}" required></div>
      <div class="f full"><label>Gắn với lịch hẹn khách (để cảnh báo)</label><select name="apptId"><option value="">— không —</option>
        ${db.appointments.filter(a=>a.date>=todayISO()).map(a=>`<option value="${a.id}"${l.apptId===a.id?' selected':''}>${fmtD(a.date)} ${a.time} — ${h((custById(a.customerId)||{}).name)} (${h(a.service)})</option>`).join('')}</select></div>
      <div class="f full"><label>Ghi chú (màu răng...)</label><input name="note" value="${h(l.note||'')}"></div>
      <div class="form-actions full">
        ${id?`<button type="button" class="btn danger" onclick="Lab.del('${id}')">Xóa</button><span class="spacer"></span>`:''}
        <button type="button" class="btn" onclick="App.closeModal()">Hủy</button><button class="btn primary">Lưu</button></div>
    </form>`);
  },
  /* Đổi lab thì đổi luôn danh mục gợi ý của ô "Loại răng". Không vẽ lại cả hộp thoại
     — làm vậy là bay mất khách hàng và ngày tháng đang điền; chỉ thay danh sách gợi ý
     đã đăng ký của ô đó. Combo gọi onpick như một hàm trần nên ở đây phải gọi Lab.
     chứ không dùng this. */
  chonLab(v){
    const r = Combo.reg['cbLabType'];
    if (r) r.opts = BangLab.goiY(v);
    const f = document.getElementById('cbLabType');
    const ten = f ? (f.querySelector('input')||{}).value : '';
    Lab.apGia(v, ten);
  },
  chonLoai(v){
    const f = document.getElementById('cbLabName');
    Lab.apGia(f ? (f.querySelector('input')||{}).value : '', v);
  },
  /* Điền đơn giá theo bảng của lab. Lab không có bảng giá, hoặc món không có trong
     bảng, thì GIỮ NGUYÊN số đang có — đừng xoá về 0, vì có thể quản lý vừa gõ tay. */
  khoaMon(lab, ten){ return Combo.norm(String(lab || '').trim()) + '|' + Combo.norm(String(ten || '').trim()); },
  apGia(lab, ten){
    const m = BangLab.mon(lab, ten);
    const ghi = document.getElementById('labGhi');
    if (ghi) ghi.textContent = m ? (m.ghi || '') : '';
    if (m) {
      const o = document.querySelector('[name="donGia"]');
      const cu = o && !Perm.xemGiaLab() && o.dataset.mon === Lab.khoaMon(lab, ten) && +o.dataset.goc;
      if (o) { o.value = Tien.dinh(String(cu || m.p)); }
    } else if (!Perm.xemGiaLab()) {
      /* Người này không thấy ô giá để sửa: đổi sang món chưa có giá thì để trống cho
         quản lý điền, đừng lặng lẽ giữ giá của món trước. Về lại món cũ thì trả giá cũ. */
      const o = document.querySelector('[name="donGia"]');
      if (o) o.value = o.dataset.mon === Lab.khoaMon(lab, ten) ? Tien.dinh(String(o.dataset.goc || 0)) : '';
    }
    Lab.tinhTien();
  },
  tinhTien(){
    const g = num((document.querySelector('[name="donGia"]')||{}).value);
    const sl = num((document.querySelector('[name="qty"]')||{}).value) || 1;
    const o = document.getElementById('labTien');
    if (o) o.textContent = money(g * sl);
  },
  /* Chọn răng trên sơ đồ thì số đơn vị đi theo số răng — đặt 3 cái mão mà ghi số
     lượng 1 là trả tiền lab thiếu, mà sửa tay thì hay quên. */
  theoRang(){
    const f = document.querySelector('#modalBody form'); if (!f) return;
    const ds = Tooth.tachSo((f.querySelector('[name="teeth"]') || {}).value);
    const q = f.querySelector('[name="qty"]');
    if (ds.length && q) q.value = ds.length;
    Lab.tinhTien();
  },
  /* Đổi khách trong phiếu lab thì sơ đồ răng phải vẽ lại theo hồ sơ khách mới —
     không thì mấy cái chấm vẫn là của khách trước, nhìn vào là tin nhầm. */
  chonKhachLab(v, inp){
    pickCustomerInto(v, inp);
    const f = inp.form; if (!f) return;
    const box = f.querySelector('.chon-rang-box'); if (!box) return;
    const cid = (f.querySelector('[name="customerId"]') || {}).value || '';
    const giu = (f.querySelector('[name="teeth"]') || {}).value || '';
    box.outerHTML = Tooth.chonSoHTML('teeth', {giaTri: giu, khach: cid, khachTu: 'customerId',
      onchon: 'Lab.theoRang()'});
  },
  save(ev, id){
    ev.preventDefault();
    const d = Object.fromEntries(new FormData(ev.target).entries());
    if (!d.customerId) { App.toast('Hãy chọn khách hàng từ danh sách gợi ý'); return; }
    delete d.customerName;
    d.qty = num(d.qty)||1;
    d.donGia = num(d.donGia) || 0;
    d.thanhTien = d.donGia * d.qty;
    if (id) Object.assign(db.labs.find(x=>x.id===id), d);
    else db.labs.push(Object.assign({id:uid(), received:''}, d));
    if (d.apptId) { const a = db.appointments.find(x=>x.id===d.apptId); if (a) a.labOrderId = id || db.labs[db.labs.length-1].id; }
    save(); App.closeModal(); App.render(); App.toast('Đã lưu phiếu lab ✓');
  },
  del(id){
    if (!confirm('Xóa phiếu gởi lab này?')) return;
    db.labs = db.labs.filter(x=>x.id!==id);
    save(); App.closeModal(); App.render(); App.toast('Đã xóa');
  },
  receive(id){
    const l = db.labs.find(x=>x.id===id);
    l.received = todayISO();
    save(); App.render(); App.toast('Đã nhận hàng từ ' + l.labName + ' ✓');
  },
};

/* ================= THÔNG TIN LAB (v254) =================
   Địa chỉ, điện thoại, người liên hệ và SỐ TÀI KHOẢN của từng lab, để ai cần gọi đặt
   hàng hay chuyển tiền trả lab thì mở tab Lab là có, khỏi lục Zalo. Lưu ở db.labInfo
   (nằm trong SYNC_TABLES) nên mọi máy cùng thấy.
   Chỉ QUẢN LÝ thêm/sửa được: số tài khoản bị sửa lén là tiền chuyển sang người khác,
   nên nhân viên chỉ xem và bấm chép. */
const LabTT = {
  ds(){ return db.labInfo || (db.labInfo = []); },
  sua(){ return Perm.can('caidat'); },
  cua(ten){
    const k = String(ten || '').trim().toLowerCase();
    return this.ds().find(x => String(x.ten || '').trim().toLowerCase() === k);
  },
  /* Lab có bảng giá mà chưa nhập thông tin cũng hiện ra, để quản lý thấy còn thiếu */
  tatCa(){
    const co = this.ds().slice().sort((a,b) => String(a.ten).localeCompare(String(b.ten), 'vi'));
    const thieu = BangLab.ten().filter(t => !this.cua(t)).map(t => ({ten: t, _chua: 1}));
    return co.concat(thieu);
  },
  chep(txt, nhan){
    const xong = () => App.toast('Đã chép ' + (nhan || '') + ' ✓');
    if (navigator.clipboard) navigator.clipboard.writeText(txt).then(xong, () => prompt('Chép:', txt));
    else prompt('Chép:', txt);
  },
  the(){
    const ds = this.tatCa(), sua = this.sua();
    const dong = ds.map(x => {
      const nut = sua ? (x._chua
        ? `<button class="btn small primary" data-ten="${h(x.ten)}" onclick="LabTT.form('', this.dataset.ten)">${IC.plus} Thêm</button>`
        : `<button class="btn small" onclick="LabTT.form('${x.id}')">Sửa</button>`) : '';
      if (x._chua) return `<tr><td><b>${h(x.ten)}</b></td><td colspan="3" class="sub-line">Chưa có thông tin</td><td>${nut}</td></tr>`;
      const stk = x.stk ? `<b class="num" style="font-size:15px">${h(x.stk)}</b>
          <button class="btn small" data-stk="${h(String(x.stk).replace(/\s/g,''))}" onclick="LabTT.chep(this.dataset.stk,'số tài khoản')">Chép STK</button>` : '<span class="sub-line">—</span>';
      return `<tr><td><b>${h(x.ten)}</b>${x.diaChi?`<br><span class="sub-line">${h(x.diaChi)}</span>`:''}</td>
        <td>${x.sdt?`<a href="tel:${h(String(x.sdt).replace(/[^\d+]/g,''))}" class="num">${h(x.sdt)}</a>`:'—'}${x.lienHe?`<br><span class="sub-line">${h(x.lienHe)}</span>`:''}</td>
        <td>${stk}${x.nganHang?`<br><span class="sub-line">${h(x.nganHang)}</span>`:''}</td>
        <td>${x.chuTK?h(x.chuTK):'—'}${x.ghi?`<br><span class="sub-line">${h(x.ghi)}</span>`:''}</td>
        <td style="white-space:nowrap">${nut}</td></tr>`;
    }).join('') || '<tr><td colspan="5" class="sub-line">Chưa có lab nào.</td></tr>';
    return `<div class="card" style="margin-top:16px"><div class="card-h"><h2>Thông tin lab · số tài khoản</h2><span class="spacer"></span>
      ${sua?`<button class="btn small" onclick="LabTT.form()">${IC.plus} Thêm lab</button>`:''}</div>
      <div class="tbl-wrap"><table style="min-width:760px">
      <thead><tr><th>Lab · địa chỉ</th><th>Điện thoại · liên hệ</th><th>Số tài khoản · ngân hàng</th><th>Chủ tài khoản · ghi chú</th><th></th></tr></thead>
      <tbody>${dong}</tbody></table></div>
      ${sua?'':'<div class="card-b sub-line">Chỉ quản lý sửa được thông tin lab. Chuyển tiền thấy số tài khoản khác với ở đây thì báo quản lý trước.</div>'}</div>`;
  },
  form(id, tenSan){
    if (!this.sua()) { App.toast('Chỉ quản lý mới sửa được thông tin lab'); return; }
    const x = id ? this.ds().find(y => y.id === id) : {ten: tenSan || ''};
    if (!x) return;
    const o = (k, nhan, ph, full) => `<div class="f${full?' full':''}"><label>${nhan}</label><input name="${k}" value="${h(x[k]||'')}" placeholder="${ph||''}"></div>`;
    App.modal(id ? 'Sửa thông tin lab' : 'Thêm thông tin lab', `
    <form class="form-grid" onsubmit="LabTT.save(event,'${id||''}')">
      <div class="f full"><label>Tên lab</label>
        ${Combo.html('cbLabTT','ten', x.ten||'', BangLab.ten(), 'Gõ tên lab')}
        <div class="combo-hint">Gõ đúng tên như trong phiếu gởi lab để hai chỗ khớp nhau.</div></div>
      ${o('diaChi','Địa chỉ','', true)}
      ${o('sdt','Điện thoại','')}
      ${o('lienHe','Người liên hệ','Tên, Zalo…')}
      ${o('nganHang','Ngân hàng','VD: Vietcombank – CN Cần Thơ')}
      ${o('stk','Số tài khoản','')}
      ${o('chuTK','Chủ tài khoản','Tên in trên tài khoản', true)}
      ${o('ghi','Ghi chú','Hạn thanh toán, chiết khấu…', true)}
      <div class="form-actions full">
        ${id?`<button type="button" class="btn danger" onclick="LabTT.del('${id}')">Xóa</button><span class="spacer"></span>`:''}
        <button type="button" class="btn" onclick="App.closeModal()">Hủy</button><button class="btn primary">Lưu</button></div>
    </form>`);
  },
  save(ev, id){
    ev.preventDefault();
    if (!this.sua()) return;
    const d = Object.fromEntries(new FormData(ev.target).entries());
    Object.keys(d).forEach(k => { d[k] = String(d[k] || '').trim(); });
    if (!d.ten) { App.toast('Hãy nhập tên lab'); return; }
    const trung = this.cua(d.ten);
    if (trung && trung.id !== id) { App.toast('Lab này đã có thông tin — bấm Sửa ở dòng đó'); return; }
    const cu = id ? this.ds().find(y => y.id === id) : null;
    if (cu && cu.stk && cu.stk !== d.stk && !confirm('Đổi số tài khoản của ' + d.ten + '?\n' + cu.stk + ' → ' + (d.stk || '(trống)'))) return;
    d.capNhat = todayISO();
    if (cu) Object.assign(cu, d); else this.ds().push(Object.assign({id: uid()}, d));
    save(); App.closeModal(); App.render(); App.toast('Đã lưu thông tin lab ✓');
  },
  del(id){
    if (!this.sua() || !confirm('Xóa thông tin lab này?')) return;
    db.labInfo = this.ds().filter(x => x.id !== id);
    save(); App.closeModal(); App.render(); App.toast('Đã xóa');
  },
};

SCREENS.lab = () => {
  const T = todayISO();
  const urgent = db.labs.filter(l => { if (l.received) return false; const a = db.appointments.find(x=>x.id===l.apptId); return (a && a.date <= isoAdd(T,2)) || (l.due && l.due < T); });
  const rows = db.labs.slice().sort((a,b)=>(a.received?1:0)-(b.received?1:0) || (a.due<b.due?-1:1)).map(l => {
    const [k,label] = labStatus(l); const c = custById(l.customerId);
    const a = db.appointments.find(x=>x.id===l.apptId);
    return `<tr><td><b>${h(c?c.name:'?')}</b><br><span class="sub-line">${h(l.note||'')}</span></td>
    <td>${h(l.type)}<br><span class="sub-line">${h(l.labName)}</span></td>
    <td class="num">${h(l.teeth||'—')}</td><td class="r num">${l.qty}</td>
    <td class="num">${fmtD(l.sent)}</td><td class="num" ${!l.received && l.due<T?'style="color:var(--danger);font-weight:700"':''}>${fmtD(l.due)}</td>
    <td>${a?`${fmtD(a.date)} ${a.time}`:'—'}</td>
    <td><span class="pill ${k}">${label}</span>${l.received?`<br><span class="sub-line num">về ${fmtD(l.received)}</span>`:''}</td>
    <td style="white-space:nowrap">${l.received?'':`<button class="btn small primary" onclick="Lab.receive('${l.id}')">Đã nhận</button>`}
      <button class="btn small" onclick="Lab.form('${l.id}')">Sửa</button></td></tr>`;
  }).join('') || '<tr><td colspan="9" class="sub-line">Chưa có phiếu gởi lab.</td></tr>';

  return `
  <div class="page-head"><h1>Lab — phục hình</h1><span class="spacer"></span>
    <button class="btn primary" onclick="Lab.form()">${IC.plus} Gởi hàng lab</button>
    <div class="sub">${db.labs.filter(l=>!l.received).length} phiếu đang chờ hàng về</div></div>
  ${urgent.length?`<div class="card mb" style="border-color:var(--danger)"><div class="card-h"><h2 style="color:var(--danger)">⚠ Cần gọi lab ngay</h2></div><div class="card-b">
    ${urgent.map(l => { const a = db.appointments.find(x=>x.id===l.apptId); const c = custById(l.customerId);
      return `<div class="alert-line"><span class="alert-ico danger">⚠</span><div><b>${h(l.type)} ${h(l.teeth)}</b> của ${h(c?c.name:'')} (${h(l.labName)}) — hẹn về ${fmtD(l.due)}${a?`, khách hẹn <b>${fmtD(a.date)} ${a.time}</b>`:''} mà chưa nhận được hàng.</div></div>`;}).join('')}
  </div></div>`:''}
  <div class="card"><div class="tbl-wrap"><table style="min-width:940px">
    <thead><tr><th>Khách hàng</th><th>Loại · Lab</th><th>Răng</th><th class="r">SL</th><th>Ngày gởi</th><th>Hẹn về</th><th>Lịch hẹn khách</th><th>Trạng thái</th><th></th></tr></thead>
    <tbody>${rows}</tbody></table></div></div>
  ${LabTT.the()}`;
};

/* ---------- Báo cáo ---------- */
/* ================= KHÁCH ĐANG NỢ =================
   v243 (02/12/2026). Báo cáo chỉ có một con số "Công nợ hiện tại" — không biết AI đang
   nợ. Và có khách đã trả rồi mà sổ vẫn ghi nợ (trả ngoài sổ, phiếu nhập từ sổ cũ không
   trừ nợ…), lễ tân không có cách nào gỡ. Danh sách này mở được từ Tổng quan (lễ tân
   không vào được trang Báo cáo) và từ Báo cáo. Nút "Trả đủ" có hai đường:
   - khách đang trả tiền → mở form Thu tiền như thường, tiền vào doanh thu;
   - khách đã trả trước đây mà sổ ghi sót → thêm một dòng "Điều chỉnh công nợ" ÂM đúng
     bằng số còn nợ. Đó KHÔNG phải phiếu thu nên không cộng doanh thu lần thứ hai, không
     vào hoa hồng. Bắt buộc ghi lý do; Nhật ký lưu vết tự ghi ai làm, lúc nào. */
const CongNo = {
  ds(){
    const dv = {}, tra = {}, cuoi = {};
    (db.treatments || []).forEach(t => {
      if (!t || !t.customerId || t.status === 'Báo giá') return;
      dv[t.customerId] = (dv[t.customerId] || 0) + (+t.price || 0);
    });
    (db.receipts || []).forEach(r => {
      if (!r || !r.customerId || !ptSong(r)) return;
      if (!r.old) tra[r.customerId] = (tra[r.customerId] || 0) + (+r.amount || 0);
      if (r.date && (!cuoi[r.customerId] || r.date > cuoi[r.customerId])) cuoi[r.customerId] = r.date;
    });
    return (db.customers || []).map(c => ({c, no: custDebt(c), dv: dv[c.id] || 0, tra: tra[c.id] || 0, cuoi: cuoi[c.id] || ''}))
      .filter(x => x.no > 0).sort((a, b) => b.no - a.no);
  },
  tong(){ return this.ds().reduce((s, x) => s + x.no, 0); },
  /* Bảng dùng chung cho hộp thoại (Tổng quan) và thẻ trong trang Báo cáo */
  bang(){
    const ds = this.ds();
    if (!ds.length) return '<div class="sub-line" style="padding:10px 4px">Không còn khách nào nợ. 🎉</div>';
    const duocThu = Perm.can('thu');
    /* Nút để CỘT ĐẦU: máy quầy màn hẹp, để cuối bảng thì phải kéo ngang mới thấy */
    const nw = 'white-space:nowrap';
    const dong = ds.map(x => `<tr data-tim="${h((x.c.code || '') + ' ' + (x.c.name || '') + ' ' + (x.c.phone || '')).toLowerCase()}">
      <td style="${nw}">${duocThu ? `<button class="btn small primary" onclick="CongNo.traDu('${x.c.id}')">Trả đủ</button> ` : ''}<button class="btn small" onclick="CongNo.moHoSo('${x.c.id}')">Hồ sơ</button></td>
      <td><b>${h(x.c.name || '')}</b><br><span class="sub-line num">${h(x.c.code || '')}${x.c.phone ? ' · ' + h(x.c.phone) : ''}</span></td>
      <td class="r num" style="${nw};font-weight:700;color:var(--danger)">${money(x.no)}</td>
      <td class="r num" style="${nw}">${money(x.tra)}</td>
      <td class="r num" style="${nw}">${money(x.dv)}</td>
      <td class="num" style="${nw}">${x.cuoi ? fmtD(x.cuoi) : '—'}</td></tr>`).join('');
    return `<div style="margin:0 0 10px"><input type="search" placeholder="Tìm theo tên, mã khách, số điện thoại…"
        oninput="CongNo.loc(this)" style="width:100%;max-width:360px;padding:8px 10px;border:1px solid var(--line);border-radius:8px;font:inherit;background:var(--surface);color:var(--ink)"></div>
      <div class="tbl-wrap"><table style="min-width:620px"><thead><tr><th></th><th>Khách hàng</th>
        <th class="r">Còn nợ</th><th class="r">Đã trả</th><th class="r">Tổng dịch vụ</th><th>Lần trả gần nhất</th></tr></thead>
      <tbody>${dong}
        <tr data-tong="1"><td></td><td style="font-weight:700">Tổng · ${ds.length} khách</td>
          <td class="r num" style="${nw};font-weight:700">${money(ds.reduce((s, x) => s + x.no, 0))}</td><td colspan="3"></td></tr></tbody></table></div>`;
  },
  loc(inp){
    const q = (inp.value || '').trim().toLowerCase();
    const tb = inp.closest('div').parentNode.querySelector('tbody'); if (!tb) return;
    tb.querySelectorAll('tr[data-tim]').forEach(tr => { tr.style.display = !q || tr.dataset.tim.includes(q) ? '' : 'none'; });
  },
  xem(){
    App.modal('Khách đang nợ', `<div class="combo-hint" style="margin-bottom:10px">Khách đã trả rồi mà vẫn nằm ở đây thì bấm
      <b>Trả đủ</b>. Số nợ = tổng dịch vụ đã chốt − tiền đã thu.</div>${this.bang()}`);
  },
  moHoSo(cid){ App.chonKhach(cid); App.closeModal(); App.go('treatment'); },
  traDu(cid){
    if (!Perm.can('thu')) { App.toast('Bạn không có quyền thu tiền'); return; }
    const c = custById(cid), no = custDebt(c);
    if (!c || !no) { App.toast('Khách này không còn nợ'); App.render(); return; }
    App.modal('Trả đủ — ' + c.name, `
      <div class="note-block" style="margin-bottom:12px">Sổ đang ghi <b>${h(c.name)}</b> còn nợ
        <b style="color:var(--danger)">${money(no)}</b>. Khách trả theo cách nào?</div>
      <div class="card" style="margin-bottom:12px"><div class="card-b">
        <b>1. Khách đang trả tiền bây giờ</b>
        <div class="sub-line" style="margin:4px 0 8px">Lập phiếu thu như thường — tiền vào doanh thu hôm nay, in phiếu cho khách.</div>
        <button class="btn primary" onclick="CongNo.thuNgay('${c.id}')">Lập phiếu thu ${money(no)}</button></div></div>
      <div class="card"><div class="card-b">
        <b>2. Khách đã trả trước đây, sổ ghi sót</b>
        <div class="sub-line" style="margin:4px 0 8px">Không lập phiếu thu (tiền đã thu rồi, lập nữa là doanh thu đếm hai lần).
          Phần mềm ghi một dòng <b>Điều chỉnh công nợ</b> −${money(no)} để xoá nợ, có lưu vết người làm.</div>
        <form class="form-grid" onsubmit="CongNo.luu(event,'${c.id}')">
          <div class="f"><label>Khách đã trả ngày</label><input type="date" name="date" value="${todayISO()}" max="${todayISO()}" required></div>
          <div class="f full"><label>Lý do / trả cho ai, bằng gì</label>
            <input name="lyDo" required minlength="5" placeholder="Vd: Trả đủ tiền mặt 15/11 cho BS Mến, sổ chưa nhập"></div>
          <div class="form-actions full"><button type="button" class="btn" onclick="CongNo.xem()">Quay lại</button>
            <button class="btn primary">Xác nhận đã trả đủ</button></div>
        </form></div></div>`);
  },
  thuNgay(cid){ App.chonKhach(cid); App.closeModal(); Treat.payForm(); },
  luu(ev, cid){
    ev.preventDefault();
    if (!Perm.can('thu')) { App.toast('Bạn không có quyền thu tiền'); return; }
    const c = custById(cid), no = custDebt(c);
    if (!c || !no) { App.closeModal(); App.toast('Khách này không còn nợ'); return; }
    const d = Object.fromEntries(new FormData(ev.target).entries());
    const lyDo = String(d.lyDo || '').trim();
    if (lyDo.length < 5) { App.toast('Ghi rõ lý do — khách trả khi nào, cho ai'); return; }
    let ngay = d.date || todayISO(); if (ngay > todayISO()) ngay = todayISO();
    const me = Att.myStaff();
    db.treatments.push({id: 'dcno-' + uid(), customerId: c.id, serviceId: '', name: 'Điều chỉnh công nợ — khách đã trả đủ',
      group: 'Khác', tooth: '', doctorId: '', price: -no, status: 'Hoàn tất', date: ngay,
      ghiChu: lyDo, lapBoi: me ? me.id : '', lapLuc: new Date().toISOString()});
    save(); App.toast('Đã xoá nợ ' + money(no) + ' của ' + c.name + ' ✓');
    App.render(); this.xem();
  },
};

const Rep = {
  /* type và ba ô ngày là CHUỖI, mấy ô còn lại là số — num() một cái ngày thì ra NaN
     và cả màn báo cáo trắng bệch. */
  set(k, v){ App.state.rp[k] = ['type','d','tu','den'].includes(k) ? v : num(v); App.render(); },
  /* Lùi / tới một ngày cho nhanh, khỏi bấm vào ô lịch */
  doiNgay(b){ const rp = App.state.rp; rp.d = isoAdd(rp.d || todayISO(), b); App.render(); },
  homNay(){ App.state.rp.d = todayISO(); App.render(); },
  /* Báo cáo chia tab nhỏ — mỗi lần chỉ dựng một tab, in thì in đủ cả năm tab */
  tab(k){ App.state.rpTab = k; App.render(); },
  range(){
    const {type, y, m, q, d, tu, den} = App.state.rp;
    if (type==='day') { const n = d || todayISO(); return [n, n, 'ngày ' + fmtD(n)]; }
    if (type==='range') {
      let a = tu || todayISO(), b = den || todayISO();
      if (a > b) { const t = a; a = b; b = t; }      /* gõ ngược thì tự đảo lại */
      return [a, b, 'từ ' + fmtD(a) + ' đến ' + fmtD(b)];
    }
    if (type==='month') { const mm = String(m).padStart(2,'0'); return [y+'-'+mm+'-01', y+'-'+mm+'-31', 'tháng '+m+'/'+y]; }
    if (type==='quarter') { const sm = (q-1)*3+1, em = q*3; return [y+'-'+String(sm).padStart(2,'0')+'-01', y+'-'+String(em).padStart(2,'0')+'-31', 'quý '+q+'/'+y]; }
    return [y+'-01-01', y+'-12-31', 'năm '+y];
  },
  /* Doanh thu từng ngày trong kỳ — để dò ra NGÀY nào lệch so với sổ tiền, chứ nhìn
     một cục tổng tháng thì không biết bắt đầu tìm từ đâu. */
  theoNgay(recs){
    const map = {};
    recs.forEach(r => { const k = r.date || '(không có ngày)';
      const o = map[k] || (map[k] = {tien: 0, so: 0, cu: 0});
      o.tien += r.amount; o.so++; if (r.old) o.cu += r.amount; });
    return Object.entries(map).sort((a, b) => a[0] < b[0] ? -1 : 1);
  },
  /* Khách từng ngày trong kỳ: ai tới, có phải lần đầu không, làm dịch vụ gì, trả bao
     nhiêu. "Tới" = hôm đó có phiếu thu, có việc điều trị (không tính báo giá) hoặc có
     diễn biến điều trị. Khách mới = ngày đầu tiên khách tới phòng khám rơi vào hôm đó
     (tính trên TOÀN BỘ dữ liệu, không chỉ trong kỳ); hồ sơ lập trước buổi đầu hơn 60
     ngày là khách cũ nhập lại, không tính mới — cùng luật với trang lương. */
  laSoSach(t){ return /^dcno-/.test(t.id || '') || /^(Công nợ chuyển từ sổ cũ|Điều chỉnh công nợ)/.test(t.name || ''); },
  khachTheoNgay(from, to){
    const dau = {}, ngay = {}, txId = {};
    (db.treatments || []).forEach(t => { if (t && t.id) txId[t.id] = t; });
    const ghi = (cid, d) => { if (!cid || !d) return null;
      if (!dau[cid] || d < dau[cid]) dau[cid] = d;
      if (d < from || d > to) return null;
      const o = ngay[d] || (ngay[d] = {});
      return o[cid] || (o[cid] = {tien: 0, so: 0, dv: [], nd: []}); };
    const them = (arr, x) => { x = (x || '').trim(); if (x && !arr.includes(x)) arr.push(x); };
    (db.receipts || []).forEach(r => { if (!ptSong(r)) return; const o = ghi(r.customerId, r.date);
      if (o) { o.tien += +r.amount || 0; o.so++; them(o.nd, r.desc); } });
    /* Dòng sổ sách (nợ chuyển từ sổ cũ, điều chỉnh cho khớp sheet) không phải buổi khám:
       ngày của nó là ngày nhập liệu, đếm vào thì ngày 28/11 Thời Đại thành 38 khách. */
    (db.treatments || []).forEach(t => { if (!t || t.status === 'Báo giá' || this.laSoSach(t)) return;
      const o = ghi(t.customerId, t.date); if (o) them(o.dv, t.name); });
    (db.customers || []).forEach(c => ((c.record && c.record.dienBien) || []).forEach(v => {
      if (!v || !v.date) return; const o = ghi(c.id, v.date); if (!o) return;
      (typeof Cust !== 'undefined' && Cust.dsDichVuCua ? Cust.dsDichVuCua(v) : []).forEach(id => {
        const t = txId[id]; if (t) them(o.dv, t.name); });
      if (!o.dv.length) them(o.nd, v.db || ''); }));
    const moi = c => { const d0 = dau[c.id]; return !!d0 && !(c.createdAt && DanhGia.cachNgay(d0, String(c.createdAt).slice(0, 10)) > 60); };
    return Object.entries(ngay).sort((a, b) => a[0] < b[0] ? -1 : 1).map(([d, o]) => {
      const ds = Object.entries(o).map(([cid, x]) => { const c = custById(cid);
        return Object.assign(x, {cid, c, moi: !!c && moi(c) && dau[cid] === d}); })
        /* Hồ sơ đã xoá (chuyển chi nhánh) mà còn sót việc điều trị: không phải khách của
           ngày đó nữa — nhưng có trả tiền thì vẫn giữ để tổng khớp doanh thu. */
        .filter(x => x.c || x.tien)
        .sort((a, b) => (b.moi - a.moi) || (b.tien - a.tien));
      return [d, {ds, khach: ds.length, moi: ds.filter(x => x.moi).length,
        tien: ds.reduce((s, x) => s + x.tien, 0), so: ds.reduce((s, x) => s + x.so, 0)}];
    });
  },
  /* ---------- Báo cáo khách hàng ----------
     Dựng lại đúng bảng "BÁO CÁO KHÁCH HÀNG" phòng khám đang gõ tay mỗi ngày: tổng
     lượt khách, khách mới (tự đến / được giới thiệu), khách cũ (có hẹn / không hẹn),
     và số em bé. Không nhập tay dòng nào — tính thẳng từ hồ sơ, lịch hẹn và ngày sinh.

     Chỗ KHÔNG tự tính được, nói thẳng chứ không đoán: sổ giấy tách khách cũ thành
     "tái khám" và "vấn đề khác", mà phần mềm không có chỗ nào ghi ý định của khách.
     Nên ở đây chỉ tách được "có hẹn trước" và "không hẹn". */
  tuoiLuc(dob, d){
    if (!dob || !d) return null;
    const a = new Date(String(dob).slice(0,10) + 'T00:00'), b = new Date(d + 'T00:00');
    if (isNaN(+a) || isNaN(+b)) return null;
    let t = b.getFullYear() - a.getFullYear();
    const m = b.getMonth() - a.getMonth();
    if (m < 0 || (m === 0 && b.getDate() < a.getDate())) t--;
    return t;
  },
  TUOI_BE: 16,
  doGioiThieu(c){
    if (!c) return false;
    if ((c.gtTen || '').trim() || (c.gtId || '').trim()) return true;
    return /giới thiệu/i.test(c.source || '');
  },
  baoCaoKhach(from, to){
    const hen = {};
    (db.appointments || []).forEach(a => {
      if (a && a.date && a.customerId) hen[a.date + '|' + a.customerId] = 1; });
    return this.khachTheoNgay(from, to).map(([d, o]) => {
      const r = {d, tong: o.khach, moiTu: 0, moiGt: 0, cuHen: 0, cuKhong: 0, be: 0, tien: o.tien,
        /* Ai nằm sau mỗi con số — để bấm vào ô là ra tên (xemKhachBC) */
        ds: {tong: o.ds.slice(), moiTu: [], moiGt: [], cuHen: [], cuKhong: [], be: []}};
      const vao = (k, x) => { r[k]++; r.ds[k].push(x); };
      o.ds.forEach(x => {
        const c = x.c;
        if (x.moi) { if (this.doGioiThieu(c)) vao('moiGt', x); else vao('moiTu', x); }
        else if (hen[d + '|' + x.cid]) vao('cuHen', x);
        else vao('cuKhong', x);
        const t = c ? this.tuoiLuc(c.dob, d) : null;
        if (t !== null && t < this.TUOI_BE) vao('be', x);
      });
      return r;
    });
  },
  /* Bấm một con số trong bảng Báo cáo khách hàng → hộp ghi tên từng khách nằm sau số
     đó. d rỗng = dòng Tổng (gom cả kỳ, thêm cột ngày). Tên bấm được để mở hồ sơ. */
  BC_COT: {tong: 'Tổng lượt khách', moiTu: 'Khách mới tự đến', moiGt: 'Khách mới được giới thiệu',
    cuHen: 'Khách cũ có hẹn', cuKhong: 'Khách cũ không hẹn', be: 'Em bé'},
  xemKhachBC(from, to, d, k){
    const coTien = this.coTien();
    if (!coTien && Perm.chan('baocaokhach', 'xem báo cáo số khách')) return;
    const ds = [];
    this.baoCaoKhach(from, to).forEach(r => { if (!d || r.d === d)
      (r.ds[k] || []).forEach(x => ds.push(Object.assign({ngay: r.d}, x))); });
    ds.sort((a, b) => (a.ngay < b.ngay ? 1 : a.ngay > b.ngay ? -1 : 0));
    const rows = ds.map(x => { const c = x.c;
      const tuoi = c && k === 'be' ? this.tuoiLuc(c.dob, x.ngay) : null;
      return `<tr>${d ? '' : `<td class="num">${fmtD(x.ngay)}</td>`}
        <td>${c ? `<button class="link-btn" style="font-weight:700;font-size:inherit;text-align:left" title="Mở hồ sơ khách"
              onclick="App.closeModal();Cust.moHoSo('${c.id}')">${h(c.name)}</button>` : '<b>(khách đã xóa)</b>'}
          ${c && (c.code || c.phone) ? '<br><span class="sub-line num">' + h([c.code, c.phone].filter(Boolean).join(' · ')) + '</span>' : ''}
          ${tuoi !== null ? '<br><span class="sub-line">' + tuoi + ' tuổi</span>' : ''}</td>
        <td>${this.oDV(x, coTien)}</td>
        ${coTien ? `<td class="r num" style="font-weight:600">${x.tien ? money(x.tien) : '<span class="sub-line">0</span>'}</td>` : ''}</tr>`; }).join('');
    App.modal((this.BC_COT[k] || 'Khách') + ' — ' + (d ? fmtD(d) : fmtD(from) + ' đến ' + fmtD(to)), `
      <div class="note-block">${ds.length} lượt khách · bấm tên để mở hồ sơ</div>
      <div class="tbl-wrap"><table style="min-width:560px">
        <thead><tr>${d ? '' : '<th>Ngày</th>'}<th>Khách</th><th>Dịch vụ</th>${coTien ? '<th class="r">Đã trả</th>' : ''}</tr></thead>
        <tbody>${rows || `<tr><td colspan="${(d ? 2 : 3) + (coTien ? 1 : 0)}" class="sub-line">Không có khách nào.</td></tr>`}</tbody></table></div>
      <div class="form-actions"><button class="btn" onclick="App.closeModal()">Đóng</button></div>`);
  },
  /* Khách MỚI trong kỳ đến từ đâu — sổ giấy chỉ chia hai cột tự đến / giới thiệu,
     nhưng app có sẵn ô Nguồn khách nên tách được từng kênh, dùng để biết quảng cáo
     có ra khách thật hay không. */
  nguonKhachMoi(from, to){
    const m = {};
    this.khachTheoNgay(from, to).forEach(([, o]) => o.ds.forEach(x => {
      if (!x.moi || !x.c) return;
      let k = (x.c.source || '').trim();
      if (!k) k = 'Không ghi nguồn';
      m[k] = (m[k] || 0) + 1;
    }));
    return Object.entries(m).sort((a, b) => b[1] - a[1]);
  },

  /* ---------- Tách riêng mấy khoản tiền lớn ----------
     Chụp phim, niềng răng, implant không giống mấy dịch vụ thường: phim phần lớn là
     tiền trả cho chỗ chụp, còn niềng và implant thu theo đợt kéo dài cả năm. Dồn
     chung vào một con số doanh thu thì tháng nào có một ca implant là cả tháng trông
     như bùng nổ, tháng sau tụt, nhìn không ra phòng khám đang chạy thế nào.

     Bắt theo HAI đường, vì nhóm dịch vụ một mình không đủ: phiếu nhập từ sổ cũ hầu
     hết nằm trong nhóm "Khác" (Thời Đại nhóm Implant chỉ 8 phiếu, dò chữ ra 17).
     Nên vừa xét nhóm, vừa dò chữ trong nội dung phiếu. */
  LOC: [
    {id: 'implant', ten: 'Implant', nhom: ['Implant'],
     tu: /implant|cay ghep|abutment|healing/},
    {id: 'nieng',   ten: 'Niềng răng', nhom: ['Chỉnh nha'],
     tu: /nieng|mac cai|chinh nha|invisalign|khay trong/},
    {id: 'phim',    ten: 'Chụp phim', nhom: ['Chẩn đoán hình ảnh'],
     tu: /phim|x ?quang|xquang|cbct|cone ?beam|panorama|cephalo/},
  ],
  /* Một phiếu chỉ được đếm MỘT lần, theo thứ tự trên: ca implant có chụp phim kèm thì
     tính vào implant, không tính hai nơi rồi cộng ra nhiều hơn tổng thật. */
  locDoanhThu(recs){
    const ra = {conLai: []};
    this.LOC.forEach(x => ra[x.id] = []);
    (recs || []).forEach(r => {
      const g = r.group || '', d = Combo.norm(r.desc || '');
      const hit = this.LOC.find(x => x.nhom.includes(g) || x.tu.test(d));
      (hit ? ra[hit.id] : ra.conLai).push(r);
    });
    return ra;
  },
  tongTien(rs){ return (rs || []).reduce((a, r) => a + (+r.amount || 0), 0); },
  /* Mở danh sách phiếu đã bắt vào một khoản, để quản lý tự kiểm — dò theo chữ thì
     luôn có thể bắt nhầm, giấu đi mới là nguy hiểm. */
  xemLoc(id, from, to){
    if (this.chanTien()) return;
    const x = this.LOC.find(y => y.id === id); if (!x) return;
    const recs = (db.receipts || []).filter(r => ptSong(r) && r.date >= from && r.date <= to);
    const rs = this.locDoanhThu(recs)[id] || [];
    const rows = rs.slice().sort((a, b) => (a.date < b.date ? 1 : -1)).map(r => {
      const c = custById(r.customerId);
      const doNhom = x.nhom.includes(r.group || '');
      return `<tr><td class="num">${fmtD(r.date)}<br><span class="sub-line num">${h(r.no || '')}</span></td>
        <td><b>${h(c ? c.name : '(khách đã xóa)')}</b></td>
        <td>${h(r.desc || '')}<br><span class="sub-line">${doNhom ? 'khớp nhóm "' + h(r.group) + '"' : 'khớp chữ trong nội dung · nhóm ' + h(r.group || '—')}</span></td>
        <td class="r num" style="font-weight:700">${money(r.amount)}</td></tr>`;
    }).join('');
    App.modal(x.ten + ' — ' + fmtD(from) + ' đến ' + fmtD(to), `
      <div class="note-block">${rs.length} phiếu · <b>${money(this.tongTien(rs))}</b></div>
      <div class="tbl-wrap"><table style="min-width:680px">
        <thead><tr><th>Ngày · số phiếu</th><th>Khách</th><th>Nội dung · vì sao được tính vào đây</th><th class="r">Số tiền</th></tr></thead>
        <tbody>${rows || '<tr><td colspan="4" class="sub-line">Không có phiếu nào.</td></tr>'}</tbody></table></div>
      <div class="form-actions"><button class="btn" onclick="App.closeModal()">Đóng</button></div>`);
  },

  csv(){
    if (this.chanTien()) return;
    const [from, to, label] = this.range();
    const recs = db.receipts.filter(r=>r.date>=from && r.date<=to).sort((a,b)=>a.date<b.date?-1:1);
    let csv = '﻿Ngày,Số phiếu,Khách hàng,Nội dung,Nhóm dịch vụ,Hình thức,Người thu,Sổ cũ,Đã hủy,Số tiền,Số HĐĐT,Mã tra cứu\n';
    recs.forEach(r => { const c = custById(r.customerId);
      const ng = staffById(r.staffId) || staffById(r.doctorId);
      csv += [fmtD(r.date), r.no, '"'+(c?c.name:'')+'"', '"'+(r.desc||'').replace(/"/g,'""')+'"', r.group||'', r.method,
        '"'+(ng?ng.name:'')+'"', r.old?'x':'', r.huy?'x':'', r.amount, r.invoice?r.invoice.no:'', r.invoice?r.invoice.code:''].join(',') + '\n'; });
    csv += ',,,,,,,,Tổng,' + recs.filter(r=>!r.huy).reduce((s,r)=>s+r.amount,0) + '\n';
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], {type:'text/csv;charset=utf-8'}));
    a.download = 'bao-cao-thu-' + label.replace(/[ /]/g,'-') + '.csv';
    a.click(); URL.revokeObjectURL(a.href);
    App.toast('Đã xuất file CSV — mở bằng Excel ✓');
  },
  printReport(){
    if (this.chanTien()) return;
    const [,,label] = this.range();
    const html = {innerHTML: this._inHet || (($('#reportBody') || {}).innerHTML || '')};
    App.print(`<h1>BÁO CÁO KINH DOANH — ${h(db.clinic.name).toUpperCase()}</h1><p style="text-align:center">Kỳ báo cáo: <b>${label}</b> · Lập ngày ${fmtD(todayISO())}</p>` + (html?html.innerHTML.replace(/<button[^>]*>.*?<\/button>/g,''):''));
  },
};

/* ================= Cài đặt =================
   Gom mọi thứ chỉ-sửa-một-lần về một chỗ, thay vì rải rác trong các tab nghiệp vụ. */
SCREENS.settings = () => {
  const cl = db.clinic || {};
  const the = (ten, mo, nut) => `<div class="ho-so-file">
    <div class="hsf-than"><div class="hsf-dau"><b>${ten}</b></div>
      <div class="hsf-mo">${mo}</div></div>
    <div class="hsf-nut">${nut}</div></div>`;
  const q = Perm.can('caidat');
  const khoa = q ? '' : ' disabled title="Chỉ quản lý mới sửa được"';

  /* Số bản lấy thẳng từ thẻ <script src="app.js?v=…"> — máy nào mở app cũng thấy ngay
     mình đang chạy bản nào. Trước đây không hiện ở đâu, nên "sao máy tôi chưa có" là
     không có cách nào biết do máy cũ hay do phần mềm chưa làm. */
  const ban = App.verApp();
  return `
  <div class="page-head"><h1>Cài đặt</h1>
    <div class="sub">${h(cl.name || '')} · ${h(cl.addr || '')}</div></div>
  <div class="card mb"><div class="card-b" style="display:flex;gap:12px;flex-wrap:wrap;align-items:center">
    <div style="flex:1;min-width:220px"><b>Bản ${h(ban)}</b>
      <div class="sub-line">Máy này đang chạy bản <b>${h(ban)}</b>. Số này khác nhau giữa các máy nghĩa là
        có máy chưa tải bản mới — bấm <b>Tải lại bản mới nhất</b>, rồi so lại.</div></div>
    <button class="btn" onclick="App.taiLai()">Tải lại bản mới nhất</button>
  </div></div>

  ${HuongDan.theCaiDat()}

  <div class="card mb"><div class="card-h"><h2>Giá và quy trình</h2>
    <span class="hint">sửa ở đây, mọi nơi trong phần mềm dùng theo</span></div>
    <div class="card-b">
      ${the('Bảng giá dịch vụ', `${(db.services||[]).length} dịch vụ · giá bán cho khách, dùng cho kế hoạch điều trị và phiếu thu`,
        `<button class="btn small primary" onclick="Svc.bang()"${khoa}>Mở bảng giá</button>`)}
      ${the('Bảng giá gia công răng sứ (lab)', `${GiaLab.ds().length} loại · tiền trả cho lab, trừ trước khi tính hoa hồng phục hình`,
        `<button class="btn small primary" onclick="GiaLab.bang()"${khoa}>Mở bảng giá lab</button>`)}
      ${the('Quy trình &amp; tỷ lệ hoa hồng theo công đoạn', 'Ai làm công đoạn nào hưởng phần đó · đặt được tỷ lệ riêng cho từng người',
        `<button class="btn small primary" onclick="QT.bang()"${khoa}>Mở quy trình</button>`)}
      ${the('Vật tư — danh mục', `${(typeof VAT_LIEU!=='undefined'?VAT_LIEU.length:0)} tên vật tư gợi ý sẵn khi nhập kho`,
        `<button class="btn small" onclick="App.go('inventory')">Vào kho</button>`)}
      ${the('Định mức vật tư', (() => { const ds = Inv.nhom(); return `${ds.filter(g => g.min > 0).length}/${ds.length} mặt hàng đã đặt · tồn xuống tới mức này thì báo`; })(),
        `<button class="btn small primary" onclick="Inv.dinhMucForm()"${khoa}>Đặt định mức</button>`)}
    </div></div>

  <div class="card mb"><div class="card-h"><h2>Phòng khám và nhân sự</h2></div>
    <div class="card-b">
      ${the('Thông tin phòng khám, giờ làm việc, chấm công',
        `${h(Att.moTaTuan())}${cl.wifiIp ? ' · đã đặt mạng phòng khám' : ' · chưa đặt mạng phòng khám'}${Att.toaDoPK() ? ' · đã đặt vị trí' : ' · chưa đặt vị trí'}`,
        `<button class="btn small primary" onclick="Att.settingsForm()"${khoa}>Mở cài đặt</button>`)}
      ${the('Nhân viên', `${db.staff.filter(x=>x.active!==false && !laDemo(x)).length} người đang làm việc · tên, chức danh, vai trò, tỷ lệ riêng`,
        `<button class="btn small primary" onclick="HR.dsNhanVien()"${khoa}>Sửa nhân viên</button>`)}
      ${the('Tài khoản truy cập', 'Mời nhân viên, đặt quyền vào từng mục',
        `<button class="btn small" onclick="Att.accountsPanel()"${khoa}>Quản lý tài khoản</button>`)}
      ${the('Phân quyền theo vai trò', Perm.moTaBang(),
        `<button class="btn small primary" onclick="Perm.hopQuyen()"${khoa}>Đặt phân quyền</button>`)}
      ${the('An toàn truy cập', KG.moTa(),
        `<button class="btn small primary" onclick="KG.hop()"${khoa}>Đặt giới hạn</button>`)}
      ${the('Mã hóa dữ liệu lưu trên máy', Mahoa.moTa(),
        `<button class="btn small" onclick="Mahoa.hop()"${khoa}>${Mahoa.bat() ? 'Xem, tắt' : 'Bật mã hóa'}</button>`)}
    </div></div>

  <div class="card mb"><div class="card-h"><h2>Đặt hẹn online</h2></div>
    <div class="card-b">
      ${the('Liên kết đặt hẹn cho khách', 'Khách tự chọn khung giờ còn trống · lịch đặt chạy thẳng vào Lịch hẹn chờ duyệt',
        `<button class="btn small primary" onclick="DatHen.moLienKet()">Lấy liên kết &amp; mã QR</button>`)}
    </div></div>

  ${typeof DT === 'undefined' ? '' : `
  <div class="card mb"><div class="card-h"><h2>Liên thông đơn thuốc quốc gia</h2>
    <span class="hint">chuẩn 808/QĐ-BYT</span></div>
    <div class="card-b">
      ${the('Chi nhánh và mã liên thông cơ sở', DT.moTa(),
        `<button class="btn small primary" onclick="DT.hopCaiDat()"${khoa}>Khai mã</button>`)}
      ${the('Mã thuốc của Cục Quản lý Dược',
        DT.soThieuMa() ? `Còn <b>${DT.soThieuMa()}</b> thuốc chưa có mã — đơn có thuốc đó sẽ không gửi được`
                       : 'Đã khai đủ mã cho cả danh mục',
        `<button class="btn small" onclick="DT.hopMaThuoc()"${khoa}>Mở bảng mã thuốc</button>`)}
      ${the('Máy chủ gửi đơn', DT.mayChu()
          ? 'Đã khai Apps Script · đơn gửi thật lên hệ thống quốc gia, chưa kèm chữ ký số'
          : 'Chưa khai — đơn chỉ soát và xem trước, chưa gửi đi',
        DT.mayChu() ? `<button class="btn small" onclick="DT.thuKetNoi()">Thử kết nối</button>` : '')}
      ${the('Đơn chưa liên thông', (() => { const c = DT.dsCho().length, t = DT.dsTuChoi().length;
          return c || t ? `${c ? '<span class="pill warn">' + c + ' chờ gửi lại</span> ' : ''}${t ? '<span class="pill danger">' + t + ' bị từ chối</span>' : ''}`
                        : 'Không có đơn nào kẹt'; })(),
        `<button class="btn small" onclick="DT.hopChuaGui()">Xem danh sách</button>`)}
    </div></div>`}

  ${typeof HD === 'undefined' ? '' : `
  <div class="card mb"><div class="card-h"><h2>Hoá đơn điện tử</h2>
    <span class="hint">Viettel SInvoice</span></div>
    <div class="card-b">
      ${the('Máy chủ hoá đơn', HD.moTa(),
        `<button class="btn small primary" onclick="HD.hopCaiDat()"${khoa}>Khai</button>${
          HD.mayChu() ? ` <button class="btn small" onclick="HD.thuKetNoi()">Thử kết nối</button>` : ''}`)}
    </div></div>`}

  <div class="card"><div class="card-h"><h2>Dữ liệu</h2></div>
    <div class="card-b">
      ${the('Đồng bộ đám mây', (() => { const st = Sync.status(); return `<span class="pill ${st.k}">${h(st.t)}</span>`; })(),
        `<button class="btn small" onclick="App.syncNow()">Đồng bộ ngay</button>`)}
      ${the('Tải lại toàn bộ từ đám mây', Sync.moTaMoc(),
        `<button class="btn small" onclick="App.taiLaiHet()">Tải lại toàn bộ</button>`)}
      ${the('Kho dữ liệu bệnh án', `${Sync.moTaKho()} ${Sync.pillKho()}`,
        `<button class="btn small" onclick="Sync.sqlKho()"${khoa}>Xem cách tách kho</button>`)}
      ${the('Sao lưu tự động', `${SL.moTa()} ${SL.pill()}`,
        `<button class="btn small primary" onclick="SL.bang()">Mở sao lưu</button>`)}
      ${the('Nhập hồ sơ từ ảnh chụp phiếu giấy', 'Chụp phiếu điều trị cũ, trợ lý AI đọc thành bảng, dán vào đây',
        `<button class="btn small primary" onclick="Importer.anhForm()">Nhập từ ảnh chụp</button>`)}
      ${the('Nhập khách hàng từ Google Sheet', 'Dán bảng từ Sheet để nạp hàng loạt hồ sơ khách',
        `<button class="btn small" onclick="Importer.form()"${khoa}>Mở trình nhập</button>`)}
      ${the('Dọn trùng lặp', 'Gộp hồ sơ trùng mã và bỏ phiếu thu trùng số — không mất lịch sử điều trị',
        `<button class="btn small" onclick="App.dedupeForm()"${khoa}>Kiểm tra</button>`)}
      ${the('Nhật ký lưu vết', `${(db.vet||[]).length} dòng · ai thêm, sửa, xóa hồ sơ nào, lúc nào — bắt buộc với bệnh án điện tử`,
        `<button class="btn small primary" onclick="Vet.bang()">Mở nhật ký</button>`)}
      ${the('Kết xuất liên thông hồ sơ bệnh án', 'Tệp XML hoặc JSON theo Phụ lục "Mô tả dữ liệu trao đổi hồ sơ bệnh án điện tử" của Bộ Y tế',
        `<button class="btn small" onclick="LT.hop()">Một hồ sơ</button>
         <button class="btn small" onclick="LT.taiTatCa()"${khoa}>Toàn bộ</button>`)}
    </div></div>

  ${q ? '' : '<div class="note-block" style="margin-top:12px">Bạn đang xem với quyền <b>' + h(Perm.label()) +
    '</b> — chỉ quản lý mới sửa được các mục có khóa.</div>'}`;
};


/* ================= SỔ THU CHI =================
   Phần THU đã có sẵn: phiếu thu. Ở đây chỉ làm phần CHI mà phần mềm chưa có, và
   bảng lãi lỗ cộng hai phía lại.

   Hai loại chi, cố ý tách riêng:
   - chi theo NGÀY (db.chi): mua vật tư, ship, sửa máy… phát sinh bất chợt.
   - chi VẬN HÀNH hằng tháng (db.chiVanHanh): thuê bằng, thuê nhà, BHXH, lương… biết
     trước và lặp lại. Mỗi khoản một dòng cho mỗi tháng, để tháng nào chưa trả thì bỏ
     trống chứ không phải xoá dòng. */
const KHOAN_VAN_HANH = ['Bảo hiểm xã hội', 'Thuê bằng', 'Thuê nhà', 'Lương nhân viên',
  'Điện', 'Nước', 'Internet', 'Phần mềm', 'Marketing', 'Thuế', 'Lãi vay', 'Khác'];

/* Đơn vị đóng BHXH của từng chi nhánh, theo cổng Giao dịch điện tử BHXH. "mau" là số
   của tờ tháng 12/2026, chỉ dùng điền sẵn lần đầu; từ tháng sau app lấy số tháng trước. */
const BHXH_KHOAN = [['bhxh', 'BHXH'], ['bhyt', 'BHYT'], ['bhtn', 'BH thất nghiệp'], ['tnld', 'BH TNLĐ-BNN']];
const BHXH_DON_VI = {
  RG: {nhanNH: 'BIDV', nhanSTK: '7509891004', tuNH: 'BIDV', tuSTK: '8632853888', mauThang: '12/2026',
    ds: [
      {ma: '1702345688DNO81', nhan: 'Nhân viên', noiDung: '+BHXH+103+00+1702345688DNO81+091+dong BHXH+',
        mau: {bhxh: 5184000, bhyt: 0, bhtn: 0, tnld: 0}},
      {ma: '1702345688DNO81Q6', nhan: 'Giám đốc', noiDung: '+BHXH+103+00+1702345688DNO81+091+dong BHXH+',
        mau: {bhxh: 750000, bhyt: 135000, bhtn: 0, tnld: 0}},
    ]},
  GQ: {nhanNH: 'Agribank', nhanSTK: '7705202933085', tuNH: 'BIDV', tuSTK: '8631441888', mauThang: '12/2026',
    ds: [
      {ma: '1702345695DQR86', nhan: 'Nhân viên', noiDung: '+BHXH+103+00+1702345695DQR86+09107+dong BHXH+',
        mau: {bhxh: 3000000, bhyt: 539999, bhtn: 240000, tnld: 60000}},
      {ma: '1702345695DQR86Q6', nhan: 'Giám đốc', noiDung: '+BHXH+103+00+1702345695DQR86+09107+dong BHXH+',
        mau: {bhxh: 750000, bhyt: 135000, bhtn: 0, tnld: 0}},
    ]},
};

const Chi = {
  thang(){ return App.state.tcThang || monthOf(todayISO()); },
  datThang(v){ App.state.tcThang = v; App.render(); },
  trongThang(t){ return (db.chi || []).filter(x => x && String(x.date || '').slice(0, 7) === t); },
  tongNgay(t){ return this.trongThang(t).reduce((a, x) => a + (+x.amount || 0), 0); },
  vanHanh(t){ return (db.chiVanHanh || []).filter(x => x && x.thang === t); },
  tongVanHanh(t){ return this.vanHanh(t).reduce((a, x) => a + (+x.amount || 0), 0); },
  /* Doanh thu tháng: phiếu thu còn sống, không tính phiếu đã hủy */
  thu(t){ return (db.receipts || []).filter(r => ptSong(r) && String(r.date || '').slice(0, 7) === t)
              .reduce((a, r) => a + (+r.amount || 0), 0); },

  form(id){
    const x = id ? (db.chi || []).find(y => y.id === id) : {};
    if (!x) return;
    if (id && !this.duocSua(x)) { App.toast('Khoản này người khác ghi — báo quản lý nếu cần sửa'); return; }
    const t = this.thang();
    App.modal(id ? 'Sửa khoản chi' : 'Ghi khoản chi', `
    <form class="form-grid" onsubmit="Chi.save(event,'${id || ''}')">
      <div class="f"><label>Ngày chi</label>
        <input type="date" name="date" value="${h(x.date || (t === monthOf(todayISO()) ? todayISO() : t + '-01'))}" required></div>
      <div class="f"><label>Người chi</label>
        <select name="staffId">
          <option value="">— không ghi —</option>
          ${(db.staff || []).filter(st => st.active !== false && !laDemo(st)).map(st => {
            const me = Att.myStaff();
            return `<option value="${h(st.id)}"${(x.staffId || (me && me.id)) === st.id ? ' selected' : ''}>${h(st.name)}</option>`;
          }).join('')}</select></div>
      <div class="f full"><label>Nội dung chi</label>
        <input name="noiDung" value="${h(x.noiDung || '')}" required placeholder="Vd: mua găng tay, tiền ship, sửa ghế nha"></div>
      <div class="f"><label>Đơn vị</label><input name="dvt" value="${h(x.dvt || '')}" placeholder="hộp, cái, lần…"></div>
      <div class="f"><label>Số lượng</label>
        <input type="number" name="sl" min="0" step="any" value="${x.sl == null ? 1 : x.sl}" oninput="Chi.tinh()"></div>
      <div class="f"><label>Đơn giá (₫)</label>${Tien.o('donGia', x.donGia, 'oninput="Chi.tinh()"')}</div>
      <div class="f"><label>Thành tiền (₫)</label>${Tien.o('amount', x.amount, 'oninput="Chi.khoaTay=1"')}</div>
      <div class="f"><label>Hình thức</label>
        <select name="method">${PAY_METHODS.map(m => `<option${x.method === m ? ' selected' : ''}>${h(m)}</option>`).join('')}</select></div>
      <div class="f"><label>Nhà cung cấp</label>
        ${Combo.html('cbNCC', 'ncc', x.ncc || '', [...new Set((db.chi || []).map(y => y.ncc).filter(Boolean))].map(v => ({t: v})),
          'Nơi mua / nơi trả tiền', null, 'Nơi mới thì cứ gõ tự do.')}</div>
      <div class="f"><label>Số hóa đơn</label><input name="hoaDon" value="${h(x.hoaDon || '')}" placeholder="để trống nếu không lấy hóa đơn"></div>
      <div class="f full"><label>Ghi chú</label><input name="note" value="${h(x.note || '')}"></div>
      <div class="note-block full">Điền <b>số lượng và đơn giá</b> thì thành tiền tự nhân.
        Khoản không chia được theo đơn giá (tiền ship, tiền điện…) thì gõ thẳng vào ô <b>Thành tiền</b>.</div>
      <div class="form-actions full">
        ${id ? `<button type="button" class="btn danger" onclick="Chi.xoa('${id}')">Xóa</button><span class="spacer"></span>` : ''}
        <button type="button" class="btn" onclick="App.closeModal()">Hủy</button>
        <button class="btn primary">Lưu</button></div>
    </form>`);
    this.khoaTay = 0;
  },
  /* Tự nhân số lượng × đơn giá, NHƯNG thôi tự nhân ngay khi người dùng gõ tay vào ô
     thành tiền — nếu không thì khoản ship 30.000 gõ xong bị ghi đè thành 0. */
  tinh(){
    if (this.khoaTay) return;
    const f = document.querySelector('#modalBody form'); if (!f) return;
    const sl = num((f.querySelector('[name="sl"]') || {}).value);
    const dg = num((f.querySelector('[name="donGia"]') || {}).value);
    const o = f.querySelector('[name="amount"]');
    if (o && sl && dg) o.value = Tien.dinh(String(sl * dg));
  },
  save(ev, id){
    ev.preventDefault();
    const d = Object.fromEntries(new FormData(ev.target).entries());
    ['sl', 'donGia', 'amount'].forEach(k => d[k] = num(d[k]));
    if (!d.amount) d.amount = (d.sl || 0) * (d.donGia || 0);
    if (!d.amount) { App.toast('Chưa có số tiền — điền Thành tiền, hoặc Số lượng và Đơn giá'); return; }
    if (d.date > todayISO()) { App.toast('Không ghi khoản chi cho ngày mai'); return; }
    if (id && !this.duocSua((db.chi || []).find(y => y.id === id))) { App.toast('Không sửa được khoản người khác ghi'); return; }
    const me = Att.myStaff();
    d._up = Date.now();
    if (id) Object.assign((db.chi || []).find(y => y.id === id), d);
    else db.chi.push(Object.assign({id: uid(), lapBoi: me ? me.id : '', lapLuc: new Date().toISOString()}, d));
    save(); App.closeModal(); App.render(); App.toast('Đã ghi khoản chi ✓');
  },
  xoa(id){
    const x = (db.chi || []).find(y => y.id === id); if (!x) return;
    if (!this.duocSua(x)) { App.toast('Không xóa được khoản người khác ghi'); return; }
    if (!confirm('Xóa khoản chi "' + (x.noiDung || '') + '" ' + money(x.amount) + '?')) return;
    db.chi = (db.chi || []).filter(y => y.id !== id);
    save(); App.closeModal(); App.render(); App.toast('Đã xóa ✓');
  },
  /* Ô tiền của khoản vận hành sửa thẳng trên bảng — gõ xong rời ô là lưu, khỏi phải
     mở hộp thoại cho mười mấy khoản mỗi tháng. */
  datVanHanh(khoan, giaTri){
    const t = this.thang(), v = num(giaTri);
    let x = (db.chiVanHanh || []).find(y => y.khoan === khoan && y.thang === t);
    if (!x && !v) return;
    if (!x) { x = {id: uid(), khoan, thang: t, amount: 0}; db.chiVanHanh.push(x); }
    if (x.amount === v) return;
    x.amount = v; x._up = Date.now();
    save(); App.render();
  },
  /* ----- Bảng đóng BHXH theo từng đơn vị (chép từ cổng Giao dịch điện tử BHXH) -----
     Mỗi tháng cổng BHXH ra 2 tờ: một cho nhân viên, một cho giám đốc (mã đơn vị có
     đuôi riêng). Ở đây ghi 4 khoản của từng tờ, cộng lại thành dòng "Bảo hiểm xã hội"
     của chi vận hành. Chi nhánh nhận ra theo CLINIC_CFG.id (RG / GQ); id nào không có trong BHXH_DON_VI thì không thấy nút. */
  bhxhDV(){ return BHXH_DON_VI[CFG('id', '')] || null; },
  bhxhCT(t){
    const x = (db.chiVanHanh || []).find(y => y.khoan === 'Bảo hiểm xã hội' && y.thang === t);
    return x && x.bhxhCT ? x.bhxhCT : null;
  },
  /* Số điền sẵn: tháng này đã lưu thì lấy, chưa thì lấy tháng gần nhất có bảng, chưa
     từng có thì lấy số mẫu ghi trong cấu hình. Luôn là số ĐỀ XUẤT — bấm Lưu mới ghi. */
  bhxhGoiY(t){
    const co = this.bhxhCT(t); if (co) return {ct: co, nguon: ''};
    const cu = (db.chiVanHanh || []).filter(y => y.khoan === 'Bảo hiểm xã hội' && y.bhxhCT && y.thang < t)
      .sort((a, b) => a.thang < b.thang ? 1 : -1)[0];
    if (cu) return {ct: cu.bhxhCT, nguon: 'Điền sẵn theo tháng ' + fmtThang(cu.thang) + ' — đối chiếu với cổng BHXH rồi bấm Lưu.'};
    const dv = this.bhxhDV(), ct = {};
    dv.ds.forEach(d => ct[d.ma] = Object.assign({}, d.mau));
    return {ct, nguon: 'Điền sẵn theo tờ ' + dv.mauThang + ' trên cổng BHXH — đối chiếu rồi bấm Lưu.'};
  },
  bhxhTong(ct){
    return Object.values(ct || {}).reduce((a, d) => a + BHXH_KHOAN.reduce((b, [k]) => b + (+(d && d[k]) || 0), 0), 0);
  },
  bhxhForm(){
    const dv = this.bhxhDV(); if (!dv) return;
    const t = this.thang(), q = Perm.can('luong');
    const {ct, nguon} = this.bhxhGoiY(t);
    const the = dv.ds.map((d, i) => {
      const c = ct[d.ma] || {};
      const nd = c.noiDung || d.noiDung;
      return `<div class="card" style="margin:0 0 12px" data-dv="${h(d.ma)}">
        <div class="card-h"><h2>${h(d.nhan)}</h2><span class="hint num">Mã số BHXH ${h(d.ma)}</span></div>
        <div class="card-b"><div class="form-grid">
          ${BHXH_KHOAN.map(([k, nhan]) => `<div class="f"><label>${nhan}</label>
            ${Tien.o('bh_' + i + '_' + k, c[k] || 0, 'oninput="Chi.bhxhCong()"' + (q ? '' : ' disabled'))}</div>`).join('')}
          <div class="f full"><label>Nội dung thanh toán (chép y nguyên vào lệnh chuyển)</label>
            <div style="display:flex;gap:6px"><input name="nd_${i}" value="${h(nd)}" class="num" style="flex:1"${q ? '' : ' disabled'}>
            <button type="button" class="btn small" onclick="Chi.bhxhChep(this.previousElementSibling.value)">Chép</button></div></div>
          <div class="f full" style="text-align:right">Cộng tờ này: <b class="num" data-tong="${i}">${money(this.bhxhTong({a: c}))}</b></div>
        </div></div></div>`;
    }).join('');
    App.modal('Đóng BHXH ' + fmtThang(t), `
      ${nguon ? `<div class="note-block">${h(nguon)}</div>` : ''}
      <div class="card" style="margin:0 0 12px"><div class="card-b">
        <div>Chuyển tới: <b>${h(dv.nhanNH)}</b> · số tài khoản
          <b class="num">${h(dv.nhanSTK)}</b>
          <button type="button" class="btn small" onclick="Chi.bhxhChep('${h(dv.nhanSTK)}')">Chép</button></div>
        ${dv.tuSTK ? `<div class="sub-line">Chuyển từ tài khoản công ty: ${h(dv.tuNH)} ${h(dv.tuSTK)}</div>` : ''}
        <div class="sub-line">Mỗi tờ chuyển <b>một lệnh riêng</b>, đúng số tiền và đúng nội dung của tờ đó.</div>
      </div></div>
      ${the}
      <div class="card kpi" style="margin:0 0 12px"><div class="k-label">Tổng phải đóng tháng này</div>
        <div class="k-value num" id="bhTong">${money(this.bhxhTong(ct))}</div>
        <div class="k-note">ghi vào dòng "Bảo hiểm xã hội" của chi vận hành</div></div>
      <div class="f"><label>Ngày đã chuyển tiền (để trống nếu chưa chuyển)</label>
        <input type="date" name="bh_ngay" value="${h((this.bhxhCT(t) || {}).ngayNop || '')}"${q ? '' : ' disabled'}></div>
      <div class="form-actions">
        <button type="button" class="btn" onclick="App.closeModal()">Đóng</button>
        ${q ? '<button type="button" class="btn primary" onclick="Chi.luuBhxh()">Lưu</button>' : ''}</div>`);
  },
  bhxhDoc(){
    const dv = this.bhxhDV(), b = $('#modalBody'), ct = {};
    dv.ds.forEach((d, i) => {
      const c = {};
      BHXH_KHOAN.forEach(([k]) => c[k] = num((b.querySelector(`[name="bh_${i}_${k}"]`) || {}).value));
      c.noiDung = ((b.querySelector(`[name="nd_${i}"]`) || {}).value || '').trim();
      ct[d.ma] = c;
    });
    return ct;
  },
  bhxhCong(){
    const ct = this.bhxhDoc(), dv = this.bhxhDV(), b = $('#modalBody');
    dv.ds.forEach((d, i) => { const o = b.querySelector(`[data-tong="${i}"]`); if (o) o.textContent = money(this.bhxhTong({a: ct[d.ma]})); });
    const o = b.querySelector('#bhTong'); if (o) o.textContent = money(this.bhxhTong(ct));
  },
  bhxhChep(txt){
    const xong = () => App.toast('Đã chép ✓');
    if (navigator.clipboard) navigator.clipboard.writeText(txt).then(xong, () => prompt('Chép:', txt));
    else prompt('Chép:', txt);
  },
  luuBhxh(){
    if (!Perm.can('luong')) return;
    const t = this.thang(), ct = this.bhxhDoc();
    ct.ngayNop = ($('#modalBody').querySelector('[name="bh_ngay"]') || {}).value || '';
    const tong = this.bhxhTong(Object.fromEntries(Object.entries(ct).filter(([k]) => k !== 'ngayNop')));
    let x = (db.chiVanHanh || []).find(y => y.khoan === 'Bảo hiểm xã hội' && y.thang === t);
    if (!x) { x = {id: uid(), khoan: 'Bảo hiểm xã hội', thang: t, amount: 0}; db.chiVanHanh.push(x); }
    x.bhxhCT = ct; x.amount = tong; x._up = Date.now();
    save(); App.closeModal(); App.render(); App.toast('Đã lưu BHXH ' + fmtThang(t) + ': ' + money(tong) + ' ✓');
  },
  /* Thẻ "Đóng BHXH tháng này" — lễ tân nhìn vào đây để chuyển tiền. Số tiền mặc định
     lấy theo tháng trước (bhxhGoiY), lễ tân không sửa được; quản lý đổi số trong
     "Chi tiết đóng". Lễ tân chỉ bấm "Đã chuyển" sau khi chuyển xong. */
  bhxhThe(t){
    const dv = this.bhxhDV(); if (!dv) return '';
    const {ct} = this.bhxhGoiY(t), luu = this.bhxhCT(t) || {}, ngay = luu.ngayNop || '';
    const to = dv.ds.map(d => {
      const c = ct[d.ma] || {}, tong = this.bhxhTong({a: c}), nd = c.noiDung || d.noiDung;
      if (!tong) return '';
      return `<tr><td><b>${h(d.nhan)}</b><br><span class="sub-line num">${h(d.ma)}</span></td>
        <td class="sub-line">${BHXH_KHOAN.filter(([k]) => +c[k]).map(([k, n]) => n + ' ' + money(c[k])).join(' · ')}</td>
        <td class="r num" style="font-weight:700">${money(tong)}
          <button class="btn small" onclick="Chi.bhxhChep('${tong}')">Chép số</button></td>
        <td><span class="num" style="font-size:12px">${h(nd)}</span>
          <button class="btn small" onclick="Chi.bhxhChep('${h(nd).replace(/'/g, "\\'")}')">Chép nội dung</button></td></tr>`;
    }).join('');
    return `<div class="card"><div class="card-h"><h2>Đóng BHXH ${fmtThang(t)}</h2>
        <span class="hint">${ngay ? '<span class="pill">đã chuyển ' + fmtD(ngay) + '</span>' : '<span class="pill" style="color:var(--danger)">chưa chuyển</span>'}</span></div>
      <div class="card-b">Chuyển tới <b>${h(dv.nhanNH)}</b> · số tài khoản <b class="num">${h(dv.nhanSTK)}</b>
        <button class="btn small" onclick="Chi.bhxhChep('${h(dv.nhanSTK)}')">Chép</button>
        ${dv.tuSTK ? `<div class="sub-line">Chuyển từ tài khoản công ty: ${h(dv.tuNH)} ${h(dv.tuSTK)}</div>` : ''}
        <div class="sub-line">Mỗi dòng dưới đây là <b>một lệnh chuyển riêng</b>: đúng số tiền, đúng nội dung.
          Số tiền giữ như tháng trước; có thay đổi thì quản lý sửa.</div></div>
      <div class="tbl-wrap"><table style="min-width:760px">
        <thead><tr><th>Tờ</th><th>Gồm</th><th class="r">Số tiền</th><th>Nội dung chuyển khoản</th></tr></thead>
        <tbody>${to}</tbody>
        <tfoot><tr style="font-weight:700"><td colspan="2">Tổng</td><td class="r num">${money(this.bhxhTong(ct))}</td><td></td></tr></tfoot></table></div>
      <div class="card-b">${ngay
        ? `<button class="btn small" onclick="Chi.bhxhDaChuyen('')">Bỏ đánh dấu đã chuyển</button>`
        : `<button class="btn primary" onclick="Chi.bhxhDaChuyen(todayISO())">Đã chuyển xong hôm nay</button>`}</div></div>`;
  },
  /* Ghi ngày chuyển. Tháng chưa có bản ghi thì tạo theo số mặc định; đã có thì
     KHÔNG đụng số tiền — chỉ quản lý mới sửa số. */
  bhxhDaChuyen(ngay){
    const t = this.thang();
    if (ngay && !confirm('Xác nhận đã chuyển đủ các lệnh BHXH ' + fmtThang(t) + '?')) return;
    let x = (db.chiVanHanh || []).find(y => y.khoan === 'Bảo hiểm xã hội' && y.thang === t);
    if (!x) {
      if (!ngay) return;
      const ct = JSON.parse(JSON.stringify(this.bhxhGoiY(t).ct));
      x = {id: uid(), khoan: 'Bảo hiểm xã hội', thang: t, amount: this.bhxhTong(ct), bhxhCT: ct};
      db.chiVanHanh.push(x);
    }
    if (!x.bhxhCT) x.bhxhCT = JSON.parse(JSON.stringify(this.bhxhGoiY(t).ct));
    x.bhxhCT.ngayNop = ngay; x._up = Date.now();
    save(); App.render(); App.toast(ngay ? 'Đã ghi: chuyển BHXH ' + fmtD(ngay) + ' ✓' : 'Đã bỏ đánh dấu');
  },
  chepThangTruoc(){
    const t = this.thang();
    const truoc = (() => { const [y, m] = t.split('-').map(Number);
      const d = new Date(y, m - 2, 1); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); })();
    const ds = this.vanHanh(truoc).filter(x => +x.amount);
    if (!ds.length) { App.toast('Tháng ' + fmtThang(truoc) + ' chưa ghi khoản vận hành nào'); return; }
    if (!confirm('Chép ' + ds.length + ' khoản vận hành của tháng ' + fmtThang(truoc)
      + ' sang tháng ' + fmtThang(t) + '?\n\nKhoản nào tháng này đã có số thì GIỮ NGUYÊN, không đè.')) return;
    let n = 0;
    ds.forEach(x => {
      if ((db.chiVanHanh || []).some(y => y.khoan === x.khoan && y.thang === t)) return;
      db.chiVanHanh.push(Object.assign({id: uid(), khoan: x.khoan, thang: t, amount: x.amount, _up: Date.now()},
        x.bhxhCT ? {bhxhCT: Object.assign({}, x.bhxhCT, {ngayNop: ''})} : {})); n++;
    });
    save(); App.render(); App.toast(n ? ('Đã chép ' + n + ' khoản ✓') : 'Tháng này đã có đủ, không chép thêm gì');
  },
  /* Người không có quyền lương (lễ tân) chỉ sửa/xóa khoản do chính mình ghi */
  duocSua(x){
    if (Perm.can('luong')) return true;
    const me = Att.myStaff();
    return !!(x && me && x.lapBoi === me.id);
  },
  manLeTan(t, ds, tenNV){
    const tong = ds.reduce((a, x) => a + (+x.amount || 0), 0);
    const rows = ds.map(x => `<tr>
      <td class="num">${fmtD(x.date)}</td>
      <td><b>${h(x.noiDung)}</b>${x.ncc ? '<br><span class="sub-line">' + h(x.ncc) + '</span>' : ''}</td>
      <td class="num">${x.sl && x.donGia ? x.sl + ' × ' + money(x.donGia) : ''}</td>
      <td class="r num" style="font-weight:700">${money(x.amount)}</td>
      <td>${h(x.method || '')}${x.hoaDon ? '<br><span class="sub-line">HĐ ' + h(x.hoaDon) + '</span>' : ''}</td>
      <td class="sub-line">${h(tenNV(x.staffId))}</td>
      <td>${this.duocSua(x) ? `<button class="btn small" onclick="Chi.form('${x.id}')">Sửa</button>` : ''}</td></tr>`).join('')
      || '<tr><td colspan="7" class="sub-line">Tháng này chưa ghi khoản chi nào.</td></tr>';
    return `
    <div class="page-head"><h1>Ghi khoản chi</h1><span class="spacer"></span>
      <input type="month" value="${h(t)}" onchange="Chi.datThang(this.value)" style="max-width:170px">
      <button class="btn primary" onclick="Chi.form()">${IC.plus} Ghi khoản chi</button>
      <div class="sub">${fmtThang(t)} · ${ds.length} khoản · ${money(tong)}</div></div>
    ${this.bhxhThe(t)}
    <div class="card"><div class="card-h"><h2>Chi hàng ngày</h2>
      <span class="hint">${ds.length} khoản · ${money(tong)}</span></div>
      <div class="tbl-wrap"><table style="min-width:760px">
        <thead><tr><th>Ngày</th><th>Nội dung</th><th>SL × đơn giá</th><th class="r">Thành tiền</th>
          <th>Hình thức</th><th>Người chi</th><th></th></tr></thead>
        <tbody>${rows}</tbody></table></div>
      <div class="card-b"><div class="combo-hint">Khoản nào do mình ghi thì sửa/xóa được; ghi nhầm khoản của người khác thì báo quản lý.</div></div></div>`;
  },
  /* Bảng lãi lỗ 12 tháng của một năm */
  theoNam(y){
    return Array.from({length: 12}, (_, i) => {
      const t = y + '-' + String(i + 1).padStart(2, '0');
      const thu = this.thu(t), cn = this.tongNgay(t), cv = this.tongVanHanh(t);
      return {t, thu, cn, cv, chi: cn + cv, lai: thu - cn - cv};
    });
  },
};

/* ================= CHĂM SÓC KHÁCH HÀNG =================
   Thay ba tab trong sổ Excel "BÁO CÁO CSKH": khách cũ, khách đang điều trị, em bé.

   Khác sổ giấy ở chỗ quan trọng nhất: mã khách, tên, năm sinh, SĐT, dịch vụ đã làm,
   ngày điều trị gần nhất — KHÔNG gõ lại. Chép tay mấy cột đó vừa mất thời gian vừa
   sai, mà sai thì gọi nhầm người. Ở đây lấy thẳng từ hồ sơ.

   Lễ tân chỉ còn phải ghi đúng những gì sổ giấy không suy ra được: nói gì với khách,
   khách trả lời sao, có định tái khám không, và kết quả. */
const CSKH_KETQUA = ['Hiệu quả', 'Chưa rõ', 'Không hiệu quả', 'Không liên lạc được'];
const CSKH_NHOM = [
  {id: 'cu',     ten: 'Khách cũ',        mo: 'lâu rồi chưa quay lại'},
  {id: 'dangdt', ten: 'Đang điều trị',   mo: 'còn hạng mục làm dở'},
  {id: 'embe',   ten: 'Em bé',           mo: 'dưới ' + 16 + ' tuổi, tới hạn khám lại'},
];

const CSKH = {
  /* Bao lâu không quay lại thì vào danh sách cần gọi. Để sửa được chứ không viết cứng:
     phòng khám đổi nhịp nhắc là đổi số ở đây, không phải sửa mã. */
  thang(){ return +(App.state.cskhThang || 6); },
  nhom(){ return App.state.cskhNhom || 'cu'; },
  dat(k, v){ App.state[k] = v; App.render(); },

  lanCuoi(c){
    let d = '';
    ((c.record && c.record.dienBien) || []).forEach(v => { if (v && v.date && v.date > d) d = v.date; });
    (db.treatments || []).forEach(t => { if (t && t.customerId === c.id && t.date && t.date > d) d = t.date; });
    return d;
  },
  dichVuDaLam(c){
    const ds = [];
    (db.treatments || []).forEach(t => {
      if (!t || t.customerId !== c.id || t.status === 'Báo giá') return;
      const n = (t.name || '').trim();
      if (n && !ds.includes(n)) ds.push(n);
    });
    return ds;
  },
  dangLamDo(c){
    return (db.treatments || []).some(t => t && t.customerId === c.id
      && (t.status === 'Đang điều trị' || t.status === 'Chưa điều trị'));
  },
  henSapToi(c){
    const T = todayISO();
    return (db.appointments || []).find(a => a && a.customerId === c.id && a.date >= T) || null;
  },
  goiGanNhat(c){
    return (db.cskh || []).filter(x => x && x.customerId === c.id)
      .sort((a, b) => (a.date < b.date ? 1 : -1))[0] || null;
  },

  /* Danh sách cần gọi của một nhóm. Đã có hẹn sắp tới thì BỎ RA — gọi nhắc người đã
     đặt hẹn rồi là làm phiền khách và tốn công lễ tân. */
  danhSach(){
    const nh = this.nhom(), T = todayISO(), han = isoAdd(T, -this.thang() * 30);
    return (db.customers || []).map(c => {
      const cuoi = this.lanCuoi(c);
      return {c, cuoi, hen: this.henSapToi(c), goi: this.goiGanNhat(c)};
    }).filter(x => {
      if (x.hen) return false;
      const tuoi = Rep.tuoiLuc(x.c.dob, todayISO());
      if (nh === 'embe') return tuoi !== null && tuoi < Rep.TUOI_BE && x.cuoi && x.cuoi < han;
      if (nh === 'dangdt') return this.dangLamDo(x.c);
      return !!x.cuoi && x.cuoi < han && !this.dangLamDo(x.c)
             && !(tuoi !== null && tuoi < Rep.TUOI_BE);
    }).sort((a, b) => (a.cuoi < b.cuoi ? -1 : a.cuoi > b.cuoi ? 1 : 0));
  },

  form(cid, id){
    const c = custById(cid); if (!c) { App.toast('Không tìm thấy khách'); return; }
    const x = id ? (db.cskh || []).find(y => y.id === id) : {};
    const cuoi = this.lanCuoi(c), dv = this.dichVuDaLam(c);
    const tuoi = Rep.tuoiLuc(c.dob, todayISO());
    App.modal('Chăm sóc — ' + c.name, `
    <form class="form-grid" onsubmit="CSKH.save(event,'${cid}','${id || ''}')">
      <div class="note-block full">
        <b>${h(c.name)}</b> · ${h(c.code || '')}${c.dob ? ' · ' + c.dob.slice(0, 4) + (tuoi !== null ? ' (' + tuoi + ' tuổi)' : '') : ''}
        ${c.phone ? ' · <b class="num">' + h(c.phone) + '</b>' : ' · <span class="sub-line">chưa có số điện thoại</span>'}
        <br><span class="sub-line">Điều trị gần nhất: <b>${cuoi ? fmtD(cuoi) : 'chưa có'}</b>
        ${cuoi ? ' (' + DanhGia.cachNgay(todayISO(), cuoi) + ' ngày trước)' : ''}</span>
        ${dv.length ? '<br><span class="sub-line">Đã làm: ' + h(dv.slice(0, 6).join(' · ')) + (dv.length > 6 ? ' …' : '') + '</span>' : ''}
      </div>
      <div class="f"><label>Ngày gọi</label>
        <input type="date" name="date" value="${h(x.date || todayISO())}" required></div>
      <div class="f"><label>Người gọi</label>
        <select name="staffId" required>${x.staffId || !laDemo(Att.myStaff()) ? '' : '<option value="">— Chọn —</option>'}${(db.staff || []).filter(s => (s.active !== false && !laDemo(s)) || s.id === x.staffId).map(s => {
          const me = Att.myStaff();
          return `<option value="${h(s.id)}"${(x.staffId || (me && me.id)) === s.id ? ' selected' : ''}>${h(s.name)}</option>`;
        }).join('')}</select></div>
      <div class="f full"><label>Lễ tân nói gì</label>
        <textarea name="loiLeTan" rows="2" placeholder="Vd: Nhắc chị tới cạo vôi định kỳ, lần cuối tháng 3…">${h(x.loiLeTan || '')}</textarea></div>
      <div class="f full"><label>Khách trả lời</label>
        <textarea name="loiKhach" rows="2" placeholder="Ghi đúng lời khách, kể cả khi khách từ chối">${h(x.loiKhach || '')}</textarea></div>
      <div class="f"><label>Khách có định tái khám</label>
        <select name="duDinh">${['', 'Có', 'Chưa chắc', 'Không'].map(v =>
          `<option value="${h(v)}"${x.duDinh === v ? ' selected' : ''}>${v || '— chưa rõ —'}</option>`).join('')}</select></div>
      <div class="f"><label>Ngày dự kiến tái khám</label>
        <input type="date" name="ngayDuKien" value="${h(x.ngayDuKien || '')}"></div>
      <div class="f full"><label>Tình trạng / nhu cầu của khách</label>
        <input name="nhuCau" value="${h(x.nhuCau || '')}" placeholder="Vd: răng 36 ê buốt, muốn làm sứ"></div>
      <div class="f"><label>Kết quả chăm sóc</label>
        <select name="ketQua"><option value="">— chưa đánh giá —</option>
          ${CSKH_KETQUA.map(v => `<option${x.ketQua === v ? ' selected' : ''}>${v}</option>`).join('')}</select></div>
      <div class="f"><label>&nbsp;</label>
        <div class="sub-line" style="padding-top:9px">Hẹn được giờ cụ thể thì đặt luôn ở <b>Lịch hẹn</b>,
        khách đó sẽ tự rời khỏi danh sách cần gọi.</div></div>
      <div class="form-actions full">
        ${id ? `<button type="button" class="btn danger" onclick="CSKH.xoa('${id}')">Xóa</button><span class="spacer"></span>` : ''}
        <button type="button" class="btn" onclick="App.closeModal()">Hủy</button>
        <button class="btn primary">Lưu</button></div>
    </form>`);
  },
  save(ev, cid, id){
    ev.preventDefault();
    const d = Object.fromEntries(new FormData(ev.target).entries());
    if (!(d.loiLeTan || '').trim() && !(d.loiKhach || '').trim() && !d.ketQua) {
      App.toast('Ghi ít nhất một trong ba: lễ tân nói gì, khách trả lời, hoặc kết quả'); return; }
    if (d.date > todayISO()) { App.toast('Không ghi cuộc gọi cho ngày mai'); return; }
    d.customerId = cid; d._up = Date.now();
    if (id) Object.assign((db.cskh || []).find(y => y.id === id), d);
    else db.cskh.push(Object.assign({id: uid()}, d));
    save(); App.closeModal(); App.render(); App.toast('Đã ghi lần chăm sóc ✓');
  },
  xoa(id){
    if (!confirm('Xóa lần chăm sóc này khỏi nhật ký?')) return;
    db.cskh = (db.cskh || []).filter(y => y.id !== id);
    save(); App.closeModal(); App.render(); App.toast('Đã xóa ✓');
  },
};

/* ================= NGHỈ PHÉP · VỀ SỚM =================
   Theo thông báo lịch cuối tuần của phòng khám (05/12/2026):
   - Báo trước ít nhất 3 ngày thì ghi nhận luôn.
   - Xin gấp dưới 3 ngày thì app không nhận, báo cho quản lý biết.
   - Mỗi ngày, cùng một khung giờ chỉ MỘT người được về sớm (tính cả về sớm cuối tuần
     lẫn bù giờ).
   - Trong phòng luôn phải còn ít nhất HAI trợ thủ.

   Từ 01/01/2027 (Toàn chốt): đơn vướng luật thì app KHÔNG nhận, bảo nhân viên xin trực
   tiếp quản lý và đẩy thông báo cho quản lý. Quản lý vẫn nhập hộ được sau khi xác nhận. */
const NP_LOAI = ['Cả ngày', 'Buổi sáng', 'Buổi chiều', 'Về sớm', 'Vào trễ'];
/* Ba thứ hay bị gọi lẫn nhau, nên nói rõ ngay trong app chứ không bắt nhớ:
   nghỉ phép là vắng cả buổi, về sớm và vào trễ thì vẫn đi làm, chỉ lệch giờ. */
const NP_CHU_THICH = [
  ['Nghỉ phép', 'Cả ngày · Buổi sáng · Buổi chiều', 'Vắng mặt trọn buổi. Trừ công theo buổi vắng. Mỗi tháng 2 ngày phép; nghỉ Thứ Bảy, Chủ nhật tính gấp đôi. Ngày nào có một trợ thủ nghỉ thì hai bạn còn lại ở đến hết ca.'],
  ['Về sớm',    'Về sớm',  'Vẫn đi làm nhưng ra trước giờ tan ca. Nhân viên tự đăng ký ngày và giờ của mình. Mỗi ngày, ở cùng một khung giờ chỉ MỘT người được về sớm — tính cả lượt cuối tuần lẫn bù giờ; trùng thì app không nhận. Tuần nào không về có thể dồn sang tuần khác. Về lúc 15:00 thì mỗi tuần 1 lần, cả tháng tối đa 4 lần; ' + (laRachGia()
    ? 'từ 01/01/2027 các ngày còn lại đều 19:00 mới tan ca, về sớm giờ nào cũng tính một lần.'
    : 'về từ 17:00 trở đi không tính vào số lần này.')],
  ['Đi trễ',    'Vào trễ', 'Vẫn làm đủ việc nhưng vào sau giờ bắt đầu ca, thường là đổi lấy việc ở lại muộn. Mỗi ngày xin vắng tối đa 4 giờ, cộng cả vào trễ, về sớm và buổi nghỉ trong ngày. Trừ vào số phút về trễ của tháng trước; xin quá số còn lại thì app không nhận. Vào trễ hơn giờ đã xin 5 phút là 1 lỗi, đi trễ không báo trước là 2 lỗi. Không chiếm suất về sớm của ai.'],
];
const NP_BAO_TRUOC = 3;      /* ngày */
const NP_TOI_THIEU_TROTHU = 2;
/* Về sớm lúc 15h: mỗi tuần 1 lần, cả tháng 4 lần (Toàn chốt 28/12/2026). Lượt về từ
   17:00 trở đi là luân phiên cuối tuần / tan ca sớm, không tính vào đây.
   Thời Đại từ 01/01/2027: ngày nào cũng 19:00 mới tan ca, nên về sớm giờ nào cũng là một lượt. */
const NP_VESOM_GIO = '15:00', NP_VESOM_MOC = '17:00';
const NP_VESOM_TUAN = 1, NP_VESOM_THANG = 4;
const NP_NGAY_TOIDA = 240, NP_PHEP_THANG = 2;   /* phút vắng mỗi ngày khi xin vào trễ / về sớm; ngày phép mỗi tháng */

/* ================= LỖI NHÂN SỰ =================
   Hai nguồn: lỗi đi trễ app tự đếm từ chấm công (Nghi.loiTre) và lỗi quản lý hoặc
   lễ tân ghi tay. Chỉ để thống kê, KHÔNG tự trừ lương. */
const LoiNS = {
  ds(){ return db.loiNS || (db.loiNS = []); },
  duocGhi(){ return Nghi.laQL() || Perm.co('letan'); },
  tongTay(staffId, thang){
    return this.ds().filter(x => x.staffId === staffId && String(x.ngay).startsWith(thang)).reduce((s, x) => s + (+x.soLoi || 0), 0);
  },
  thang(){ return /^\d{4}-\d{2}$/.test(App.state.loiThang || '') ? App.state.loiThang : todayISO().slice(0, 7); },
  /* Các ngày đi trễ bị tính lỗi (hoặc đã đánh dấu có báo trước) */
  ngayTre(staffId, thang){
    return Att.summary(staffId, thang).logs.map(l => ({l, t: Att.tinh(l)})).filter(o => o.t.tre)
      .map(o => ({l: o.l, tre: o.t.tre, loi: Nghi.loiTre(o.l, o.t)})).filter(o => o.loi > 0);
  },
  tab(){
    const t = this.thang(), ghi = this.duocGhi(), me = Nghi.toi();
    const ai = (db.staff || []).filter(s => s.active !== false && !laDemo(s) && (ghi || s.id === me));
    const dong = ai.map(s => { const tre = this.ngayTre(s.id, t), tu = tre.reduce((a, o) => a + o.loi, 0), tay = this.tongTay(s.id, t); return {s, tre, tu, tay, tong: tu + tay}; });
    const ct = [];
    dong.forEach(o => o.tre.forEach(x => ct.push({ngay: x.l.date, s: o.s, loi: x.loi, log: x.l, chu: 'Đi trễ ' + gioPhut(x.tre) + (x.loi === 2 ? ', không báo trước' : x.l.baoTre ? ', có báo trước' : ', trễ hơn giờ đã xin')})));
    this.ds().filter(x => String(x.ngay).startsWith(t) && ai.some(s => s.id === x.staffId))
      .forEach(x => ct.push({ngay: x.ngay, s: staffById(x.staffId), loi: +x.soLoi || 0, tay: x, chu: x.noiDung}));
    ct.sort((a, b) => (a.ngay < b.ngay ? 1 : a.ngay > b.ngay ? -1 : 0));
    return `<div class="form-actions" style="justify-content:flex-start;margin-bottom:12px">
      ${ghi ? `<button class="btn primary" onclick="LoiNS.form()">${IC.plus} Ghi lỗi</button>` : ''}
      <input type="month" value="${t}" onchange="App.state.loiThang=this.value;App.render()"></div>
    <div class="card mb"><div class="card-h"><h2>Tổng lỗi tháng ${Nghi.tenThang(t)}</h2></div>
      <div class="tbl-wrap"><table style="min-width:480px"><thead><tr><th>Nhân viên</th><th class="r">Lỗi đi trễ</th><th class="r">Lỗi ghi tay</th><th class="r">Tổng</th></tr></thead>
      <tbody>${dong.map(o => `<tr><td>${h(o.s.name)}</td><td class="r num">${o.tu}</td><td class="r num">${o.tay}</td>
        <td class="r num" style="font-weight:700${o.tong ? ';color:var(--danger)' : ''}">${o.tong}</td></tr>`).join('') || '<tr><td colspan="4" class="sub-line">Chưa có nhân viên.</td></tr>'}</tbody></table></div>
      <div class="card-b"><div class="combo-hint">Đi trễ quá ${+(db.clinic.treCho ?? 5)} phút so với giờ vào ca hoặc giờ đã xin: <b>1 lỗi</b> nếu có báo trước, <b>2 lỗi</b> nếu không báo. Lỗi đi trễ app tự đếm từ chấm công, tính từ 01/01/2027.</div></div></div>
    <div class="card"><div class="card-h"><h2>Chi tiết</h2></div>
      <div class="tbl-wrap"><table style="min-width:620px"><thead><tr><th>Ngày</th><th>Nhân viên</th><th>Nội dung</th><th class="r">Số lỗi</th><th></th></tr></thead>
      <tbody>${ct.map(o => `<tr><td>${fmtD(o.ngay)}</td><td>${h((o.s || {}).name || '—')}</td>
        <td>${h(o.chu)}${o.tay && o.tay.ghiBoi ? `<br><span class="sub-line">${h(Nghi.ten(o.tay.ghiBoi))} ghi</span>` : ''}</td>
        <td class="r num"><b>${o.loi}</b></td>
        <td class="r">${!ghi ? '' : o.tay ? `<button class="btn small" onclick="LoiNS.form('${h(o.tay.id)}')">Sửa</button>`
          : o.loi === 2 || o.log.baoTre ? `<button class="btn small" onclick="LoiNS.baoTre('${h(o.log.id)}')">${o.log.baoTre ? 'Bỏ báo trước' : 'Có báo trước'}</button>` : ''}</td></tr>`).join('')
        || '<tr><td colspan="5" class="sub-line">Tháng này chưa có lỗi nào.</td></tr>'}</tbody></table></div></div>`;
  },
  form(id){
    if (!this.duocGhi()) { App.toast('Chỉ quản lý hoặc lễ tân mới ghi được lỗi'); return; }
    const x = id ? this.ds().find(y => y.id === id) || {} : {};
    App.modal(id ? 'Sửa lỗi' : 'Ghi lỗi nhân sự', `<form class="form-grid" onsubmit="LoiNS.save(event,'${h(id || '')}')">
      <div class="f"><label>Nhân viên</label><select name="staffId" required><option value="">— Chọn —</option>
        ${(db.staff || []).filter(s => (s.active !== false && !laDemo(s)) || s.id === x.staffId).map(s => `<option value="${h(s.id)}"${x.staffId === s.id ? ' selected' : ''}>${h(s.name)}</option>`).join('')}</select></div>
      <div class="f"><label>Ngày</label><input type="date" name="ngay" value="${h(x.ngay || todayISO())}" max="${todayISO()}" required></div>
      <div class="f"><label>Số lỗi</label><input type="number" name="soLoi" min="1" step="1" inputmode="numeric" value="${h(String(x.soLoi || 1))}" required></div>
      <div class="f full"><label>Nội dung lỗi</label><input name="noiDung" value="${h(x.noiDung || '')}" required placeholder="Vd: quên vô trùng tay khoan"></div>
      <div class="form-actions full">${id ? `<button type="button" class="btn danger" onclick="LoiNS.xoa('${h(id)}')">Xóa</button><span class="spacer"></span>` : ''}
        <button type="button" class="btn" onclick="App.closeModal()">Hủy</button><button class="btn primary">Lưu</button></div></form>`);
  },
  save(ev, id){
    ev.preventDefault();
    if (!this.duocGhi()) { App.toast('Chỉ quản lý hoặc lễ tân mới ghi được lỗi'); return; }
    const d = Object.fromEntries(new FormData(ev.target).entries());
    const so = Math.round(+d.soLoi);
    if (!d.staffId || !d.ngay || !(so >= 1) || !String(d.noiDung || '').trim()) { App.toast('Điền đủ nhân viên, ngày, số lỗi và nội dung'); return; }
    const b = {staffId: d.staffId, ngay: d.ngay, soLoi: so, noiDung: d.noiDung.trim(), _up: Date.now()};
    let x = id && this.ds().find(y => y.id === id);
    if (x) Object.assign(x, b);
    else { x = Object.assign({id: uid(), ghiBoi: Nghi.toi(), taoLuc: new Date().toISOString()}, b); this.ds().push(x); }
    if (typeof CV !== 'undefined' && x.staffId !== Nghi.toi()) CV.bao(x.staffId, 'loi', (id ? 'Lỗi đã sửa' : 'Bị ghi ' + so + ' lỗi') + ' ngày ' + fmtD(x.ngay) + ': ' + x.noiDung, x.id);
    App.state.loiThang = x.ngay.slice(0, 7);
    save(); App.closeModal(); App.render(); App.toast('Đã lưu lỗi ✓');
  },
  xoa(id){
    if (!this.duocGhi()) { App.toast('Chỉ quản lý hoặc lễ tân mới xóa được lỗi'); return; }
    const x = this.ds().find(y => y.id === id); if (!x || !confirm('Xóa lỗi "' + x.noiDung + '" của ' + Nghi.ten(x.staffId) + '?')) return;
    db.loiNS = this.ds().filter(y => y.id !== id);
    save(); App.closeModal(); App.render(); App.toast('Đã xóa ✓');
  },
  baoTre(logId){
    if (!this.duocGhi()) { App.toast('Chỉ quản lý hoặc lễ tân mới sửa được'); return; }
    const l = (db.attLog || []).find(y => y.id === logId); if (!l) return;
    l.baoTre = !l.baoTre; l._up = Date.now(); save(); App.render();
  },
};

const Nghi = {
  ds(){ return db.nghiPhep || (db.nghiPhep = []); },
  toi(){ const s = Att.myStaff(); return s ? s.id : ''; },
  laQL(){ return Perm.can('baocaoall'); },
  ten(id){ const s = staffById(id); return s ? s.name : '—'; },
  duyet(x){ return x && x.trangThai === 'Đã duyệt'; },
  /* Đơn phủ lên ngày nào */
  phu(x, ngay){ return x.tuNgay <= ngay && (x.denNgay || x.tuNgay) >= ngay; },
  ngayCua(x){
    const ra = []; let d = x.tuNgay, het = x.denNgay || x.tuNgay;
    for (let i = 0; i < 60 && d <= het; i++) { ra.push(d); d = isoAdd(d, 1); }
    return ra;
  },
  nghiCaNgay(x){ return x.loai === 'Cả ngày'; },
  dsTroThu(){ return (db.staff || []).filter(s => s.active !== false && !laDemo(s) && Perm.rolesOf(s).includes('trothu')); },
  laTroThu(id){ return this.dsTroThu().some(s => s.id === id); },
  /* Khoảng vắng mặt (phút trong ngày) của một đơn, theo giờ ca của chính ngày đó */
  /* Tổng phút vắng trong giờ làm của một người một ngày: bỏ giờ nghỉ trưa, chỗ chồng nhau
     chỉ tính một lần. Ngày không có đơn vào trễ / về sớm thì trả 0. */
  phutVangNgay(ngay, ds){
    if (!ds.some(x => x.loai === 'Vào trễ' || x.loai === 'Về sớm')) return 0;
    const k = ds.map(x => this.khoangVang(x, ngay)).filter(Boolean);
    return Att.ca(ngay).reduce((tong, c) => {
      let den = c.s;
      k.map(([a, b]) => [Math.max(a, c.s), Math.min(b, c.e)]).sort((p, q) => p[0] - q[0]).forEach(([a, b]) => {
        a = Math.max(a, den);
        if (b > a) { tong += b - a; den = b; }
      });
      return tong;
    }, 0);
  },
  khoangVang(x, ngay){
    const ca = Att.ca(ngay), dau = ca[0].s, cuoi = ca[1].e, g = x.gio ? hm2m(x.gio) : NaN;
    if (x.loai === 'Cả ngày') return [dau, cuoi];
    if (x.loai === 'Buổi sáng') return [ca[0].s, ca[0].e];
    if (x.loai === 'Buổi chiều') return [ca[1].s, ca[1].e];
    if (x.loai === 'Về sớm' && !isNaN(g)) return [g, cuoi];
    if (x.loai === 'Vào trễ' && !isNaN(g)) return [dau, g];
    return null;
  },
  /* Lượt đi trễ / về sớm của một ngày công có đơn ĐÃ DUYỆT che hay không (t = Att.tinh(log)).
     Vào muộn hơn hoặc ra sớm hơn giờ đã xin (quá số phút tha) thì không tính là có phép.
     Dùng cho thưởng chuyên cần: lượt có phép không bị trừ (Toàn 28/12/2026). */
  coPhep(log, t){
    const r = {tre: false, som: false};
    if (!t.tre && !t.som) return r;
    const cho = +(db.clinic.treCho ?? 5), vao = hm2m(log.inAt), ra = log.outAt ? hm2m(log.outAt) : null;
    this.ds().forEach(x => {
      if (x.staffId !== log.staffId || !this.duyet(x) || !this.phu(x, log.date)) return;
      const k = this.khoangVang(x, log.date);
      if (!k) return;
      if (t.tre && k[0] <= vao - t.tre && vao <= k[1] + cho) r.tre = true;
      if (t.som && ra != null && k[1] >= ra + t.som && ra >= k[0] - cho) r.som = true;
    });
    return r;
  },
  /* Những khung giờ trong ngày mà số trợ thủ còn trong phòng < tối thiểu.
     ds: các đơn đang tính (đơn đã duyệt, hoặc mọi đơn chưa bị từ chối để hiện lịch).
     Trả về [{tu, den, cuoiCa, con, vang:[đơn]}], các khung liền nhau cùng người vắng thì gộp. */
  thieuTroThu(ngay, ds){
    const tt = this.dsTroThu();
    if (tt.length < NP_TOI_THIEU_TROTHU) return [];   /* biên chế đã thiếu sẵn: không báo mỗi ngày */
    const vang = ds.filter(x => x.trangThai !== 'Từ chối' && this.phu(x, ngay) && tt.some(s => s.id === x.staffId))
      .map(x => ({x, k: this.khoangVang(x, ngay)})).filter(o => o.k && o.k[1] > o.k[0]);
    if (!vang.length) return [];
    const ca = Att.ca(ngay).filter(c => c.e > c.s), cuoiCa = Math.max(...ca.map(c => c.e)), dauCa = Math.min(...ca.map(c => c.s));
    const moc = new Set();
    ca.forEach(c => { moc.add(c.s); moc.add(c.e); });
    vang.forEach(o => { moc.add(o.k[0]); moc.add(o.k[1]); });
    const ms = [...moc].sort((a, b) => a - b), ra = [];
    let lien = false;   /* khung trước (bỏ qua nghỉ trưa) cũng thiếu người → gộp được */
    for (let i = 0; i < ms.length - 1; i++) {
      const a = ms[i], b = ms[i + 1];
      if (!ca.some(c => a >= c.s && b <= c.e)) continue;     /* nghỉ trưa / ngoài giờ */
      const o = vang.filter(o => o.k[0] <= a && o.k[1] >= b);
      const nguoi = new Set(o.map(z => z.x.staffId));
      const con = tt.length - nguoi.size;
      if (con >= NP_TOI_THIEU_TROTHU) { lien = false; continue; }
      const khoa = [...nguoi].sort().join(','), truoc = ra[ra.length - 1];
      if (lien && truoc && truoc.khoa === khoa) { truoc.den = b; continue; }
      lien = true;
      ra.push({tu: a, den: b, dauCa, cuoiCa, con, khoa, vang: o.map(z => z.x)});
    }
    return ra;
  },
  moTaKhung(k){
    if (k.tu <= k.dauCa && k.den >= k.cuoiCa) return 'cả ngày';
    if (k.tu <= k.dauCa) return 'trước ' + m2hm(k.den);
    return k.den >= k.cuoiCa ? 'sau ' + m2hm(k.tu) : 'từ ' + m2hm(k.tu) + ' đến ' + m2hm(k.den);
  },

  /* ---------- Soát điều kiện ----------
     Trả về danh sách vướng mắc bằng lời người đọc hiểu, không phải mã lỗi. */
  soat(don){
    const v = [];
    const cu = this.ds().filter(x => x.id !== don.id && this.duyet(x));

    /* 1. Cùng ngày, cùng khung giờ chỉ một người về sớm */
    if (don.loai === 'Về sớm' && don.gio) {
      this.ngayCua(don).forEach(ngay => {
        cu.filter(x => x.loai === 'Về sớm' && x.gio === don.gio
                    && x.staffId !== don.staffId && this.phu(x, ngay))
          .forEach(x => v.push('Ngày ' + fmtD(ngay) + ' lúc ' + don.gio + ' đã duyệt cho '
                               + this.ten(x.staffId) + ' về sớm — mỗi khung giờ chỉ một người.'));
      });
    }

    /* 2. Trong phòng phải còn ít nhất 2 trợ thủ — tính theo TỪNG KHUNG GIỜ, gồm cả
       về sớm / vào trễ. Trước đây chỉ đếm nghỉ cả buổi, nên một người nghỉ chiều + một
       người về sớm 17:00 lọt qua dù từ 17:00 chỉ còn một trợ thủ (ngày 10 và 14/12/2026). */
    if (this.laTroThu(don.staffId)) {
      this.ngayCua(don).forEach(ngay => {
        const ds = cu.filter(x => this.phu(x, ngay)).concat([don]);
        this.thieuTroThu(ngay, ds).filter(k => k.vang.some(x => x.staffId === don.staffId))
          .forEach(k => v.push('Ngày ' + fmtD(ngay) + ' ' + this.moTaKhung(k) + ' chỉ còn ' + k.con
            + ' trợ thủ trong phòng (' + k.vang.map(x => this.tenNgan(x.staffId) + ' ' + this.nhanNgan(x)).join(', ')
            + ') — quy định phải còn ít nhất ' + NP_TOI_THIEU_TROTHU + '.'));
      });
    }
    /* 3. Hạn mức lượt về sớm mỗi tuần của từng người.
       Thông báo của phòng khám: ai làm cả Thứ Bảy và Chủ nhật thì được bù mấy buổi về
       sớm trong tuần, "lượt về sớm còn lại được xếp vào một ngày khác trong tuần".
       Để trống hạn mức nghĩa là không đếm — đừng bịa ra giới hạn cho người chưa khai. */
    const st = staffById(don.staffId);
    const han = st && st.veSomTuan != null ? +st.veSomTuan : null;
    if (han !== null && don.loai === 'Về sớm') {
      const daTinh = {};
      this.ngayCua(don).forEach(ngay => {
        const [d1, d2] = this.tuanCua(ngay);
        if (daTinh[d1]) return; daTinh[d1] = 1;
        const dung = cu.filter(x => x.staffId === don.staffId && x.loai === 'Về sớm'
          && this.ngayCua(x).some(n => n >= d1 && n <= d2)).length;
        const them = this.ngayCua(don).filter(n => n >= d1 && n <= d2).length;
        if (dung + them > han)
          v.push('Tuần ' + fmtD(d1) + ' – ' + fmtD(d2) + ': ' + this.ten(don.staffId)
                 + ' đã dùng ' + dung + '/' + han + ' lượt về sớm, đơn này thêm ' + them + ' lượt nữa.');
      });
    }
    /* 4. Về sớm lúc 15h: cả tháng 4 lần, tuần bỏ qua được dồn sang tuần khác (Toàn 01/01/2027)
       nên 1 lần/tuần chỉ nhắc trong form. Hạn mức tuần riêng vẫn ở mục 3. */
    if (this.veSom15(don)) {
      if (don.gio < NP_VESOM_GIO) v.push('Về sớm sớm nhất là lúc ' + NP_VESOM_GIO + ', đơn này xin về lúc ' + don.gio + '.');
      const cua = cu.filter(x => x.staffId === don.staffId && this.veSom15(x)).flatMap(x => this.ngayCua(x));
      const moi = this.ngayCua(don);
      [...new Set(moi.map(n => n.slice(0, 7)))].forEach(t => {
        const dung = cua.filter(n => n.startsWith(t)).length, them = moi.filter(n => n.startsWith(t)).length;
        if (dung + them > NP_VESOM_THANG)
          v.push('Tháng ' + this.tenThang(t) + ': ' + this.ten(don.staffId) + ' đã về sớm ' + dung
                 + ' lần, đơn này thêm ' + them + ' lần — cả tháng chỉ được ' + NP_VESOM_THANG + ' lần.');
      });
    }
    /* 5. Mỗi ngày vắng tối đa 4 giờ, cộng cả vào trễ lẫn về sớm (Toàn 02/01/2027).
       Ngày chỉ có nghỉ phép (cả ngày / một buổi) thì theo luật 2 ngày phép mỗi tháng, không xét ở đây. */
    this.ngayCua(don).forEach(ngay => {
      const dai = this.phutVangNgay(ngay, cu.filter(x => x.staffId === don.staffId && this.phu(x, ngay)).concat([don]));
      if (dai > NP_NGAY_TOIDA)
        v.push('Ngày ' + fmtD(ngay) + ': ' + this.ten(don.staffId) + ' xin vắng tổng cộng ' + this.gioChu(dai)
               + ' — mỗi ngày tối đa 4 giờ, tính cả vào trễ và về sớm.');
    });
    /* 5b. Vào trễ trừ vào số phút về trễ tháng trước. Chưa điền thì không trừ. */
    if (don.loai === 'Vào trễ' && don.gio) {
      [...new Set(this.ngayCua(don).map(n => n.slice(0, 7)))].forEach(t => {
        const q = this.quyGio(don.staffId, t, don.id);
        const them = this.phutTre(don, t);
        if (q.du !== null && them > q.con)
          v.push('Tháng ' + this.tenThang(t) + ': ' + this.ten(don.staffId) + ' còn ' + this.gioChu(q.con)
                 + ' từ phút về trễ tháng trước, đơn này xin vào trễ ' + this.gioChu(them) + ' — quá ' + this.gioChu(them - Math.max(0, q.con)) + '.');
      });
    }
    return v;
  },
  /* Ngày phép: T7/CN tính gấp đôi từ 01/2027; nửa buổi = 0,5. don: đơn đang soạn, cộng thêm vào */
  heSo(d){ const w = new Date(d + 'T00:00').getDay(); return d >= TU_2027 && (w === 0 || w === 6) ? 2 : 1; },
  soPhep(staffId, t, don){
    const ngay = {};
    this.ds().filter(x => x.staffId === staffId && this.duyet(x) && !(don && x.id === don.id)).concat(don ? [don] : []).forEach(x => {
      const n = x.loai === 'Cả ngày' ? 1 : /^Buổi/.test(x.loai) ? 0.5 : 0;
      if (n) this.ngayCua(x).filter(d => d.startsWith(t)).forEach(d => { ngay[d] = Math.min(1, (ngay[d] || 0) + n); });
    });
    return Object.entries(ngay).reduce((s, [d, n]) => s + n * this.heSo(d), 0);
  },
  canhBaoPhep(don){   /* chỉ cảnh báo, không chặn */
    if (don.loai !== 'Cả ngày' && !/^Buổi/.test(don.loai)) return [];
    return [...new Set(this.ngayCua(don).map(n => n.slice(0, 7)))].filter(t => t >= TU_2027.slice(0, 7))
      .map(t => ({t, n: this.soPhep(don.staffId, t, don)})).filter(o => o.n > NP_PHEP_THANG)
      .map(o => 'Tháng ' + this.tenThang(o.t) + ': tính cả đơn này là ' + String(o.n).replace('.', ',') + ' ngày phép, quá ' + NP_PHEP_THANG + ' ngày/tháng.');
  },
  /* Lỗi đi trễ của một ngày công: có xin mà đúng giờ 0; trễ quá giờ xin hoặc có báo trước 1; không báo 2 */
  loiTre(log, t){
    if (!t.tre || log.date < TU_2027) return 0;
    if (this.coPhep(log, t).tre) return 0;
    const coDon = this.ds().some(x => x.staffId === log.staffId && this.duyet(x) && this.phu(x, log.date) && (x.loai === 'Vào trễ' || x.loai === 'Buổi sáng'));
    return coDon || log.baoTre ? 1 : 2;
  },
  tenThang(t){ return t.slice(5) + '/' + t.slice(0, 4); },
  gioChu(p){ return !Math.round(p) ? '0h' : (p < 0 ? '-' : '') + gioPhut(Math.abs(p)); },
  luatMoi(ngay){ return laRachGia() && String(ngay || '') >= TU_2027; },
  gioVeSom(ngay){ return this.luatMoi(ngay) ? NP_VESOM_GIO : NP_VESOM_MOC; },
  veSom15(x){ return x.loai === 'Về sớm' && !!x.gio && (x.gio < NP_VESOM_MOC || this.luatMoi(x.tuNgay)); },
  /* Số phút làm việc mất đi vì vào trễ trong tháng t, bỏ giờ nghỉ trưa, theo ca của đúng ngày */
  phutTre(x, t){
    const g = x.loai === 'Vào trễ' ? hm2m(x.gio) : null;
    if (g == null || isNaN(g)) return 0;
    /* Buổi đã có đơn nghỉ thì bỏ qua: nghỉ phép sáng rồi vào 15:00 là trễ 1h30 của buổi chiều,
       không phải trễ từ sáng (Toàn 01/01/2027). Đơn bị từ chối thì không tính. */
    return this.ngayCua(x).filter(n => n.startsWith(t)).reduce((s, n) => {
      const nghi = this.ds().filter(y => y.staffId === x.staffId && y.trangThai !== 'Từ chối' && this.phu(y, n)).map(y => y.loai);
      if (nghi.includes('Cả ngày')) return s;
      return s + Att.ca(n).reduce((a, c, i) =>
        nghi.includes(i ? 'Buổi chiều' : 'Buổi sáng') ? a : a + Math.max(0, Math.min(g, c.e) - c.s), 0);
    }, 0);
  },
  /* Quỹ giờ dư dùng trong tháng t (phút). du = null là quản lý chưa điền; 0 là không có giờ nào.
     st.gioDu = {'2027-01': 5.5}: khoá là tháng ĐƯỢC DÙNG, giá trị là số GIỜ về trễ của tháng liền trước
     (màn hình nhập theo phút, lưu vẫn theo giờ cho khớp dữ liệu cũ). */
  quyGio(staffId, t, boId){
    const g = ((staffById(staffId) || {}).gioDu || {})[t];
    const du = g == null || g === '' ? null : Math.round(+g * 60);
    const dung = this.ds().filter(x => x.id !== boId && x.staffId === staffId && this.duyet(x))
      .reduce((s, x) => s + this.phutTre(x, t), 0);
    return {du, dung, con: du === null ? null : du - dung};
  },
  datGioDu(staffId, t, v){
    if (!this.laQL()) { App.toast('Chỉ quản lý mới điền được phút về trễ'); return; }
    const st = staffById(staffId); if (!st) return;
    const so = String(v == null ? '' : v).trim().replace(',', '.');
    if (so !== '' && !(+so >= 0)) { App.toast('Số phút về trễ chưa đúng'); App.render(); return; }
    const m = Object.assign({}, st.gioDu);
    if (so === '') delete m[t]; else m[t] = +so / 60;
    st.gioDu = m; st._up = Date.now();
    save(); App.toast('Đã lưu phút về trễ của ' + st.name + ' ✓');
    /* Vẽ lại sau khi con trỏ đã sang ô kế tiếp, để bấm Tab điền liền một mạch */
    setTimeout(() => {
      const o = (document.activeElement || {}).id;
      App.render();
      const e = o && document.getElementById(o); if (e && e.focus) e.focus();
    }, 0);
  },
  /* Bảng tháng: mỗi người một dòng, chỉ tính đơn đã duyệt */
  baoCao(t){
    const ql = this.laQL(), me = this.toi();
    return (db.staff || []).filter(s => s.active !== false && !laDemo(s) && (ql || s.id === me)).map(s => {
      const don = this.ds().filter(x => x.staffId === s.id && this.duyet(x));
      const trong = x => this.ngayCua(x).filter(n => n.startsWith(t));
      const som = don.filter(x => this.veSom15(x)).flatMap(trong).length;
      const somMuon = don.filter(x => x.loai === 'Về sớm' && !this.veSom15(x)).flatMap(trong).length;
      const ngay = {};
      don.forEach(x => {
        const n = x.loai === 'Cả ngày' ? 1 : /^Buổi/.test(x.loai) ? 0.5 : 0;
        if (n) trong(x).forEach(d => { ngay[d] = Math.min(1, (ngay[d] || 0) + n); });
      });
      return {st: s, q: this.quyGio(s.id, t), som, somMuon, tre: don.filter(x => x.loai === 'Vào trễ').flatMap(trong).length,
        phep: this.soPhep(s.id, t), nghi: Object.values(ngay).reduce((a, b) => a + b, 0), khongPhep: Att.nghiThang(s, t).khongPhep};
    });
  },
  bangBaoCao(){
    const t = /^\d{4}-\d{2}$/.test(App.state.npThang || '') ? App.state.npThang : todayISO().slice(0, 7);
    const truoc = isoAdd(t + '-01', -1).slice(0, 7), ql = this.laQL(), so = n => String(n).replace('.', ',');
    return `<div class="card"><div class="card-h"><h2>Báo cáo phút về trễ và ngày phép</h2>
      <input type="month" value="${t}" onchange="App.state.npThang=this.value;App.render()" style="margin-left:8px"></div>
      <div class="tbl-wrap"><table style="min-width:760px">
        <thead><tr><th>Nhân viên</th><th class="r">Phút về trễ tháng ${this.tenThang(truoc)}</th><th class="r">Đã vào trễ</th>
          <th class="r">Còn lại</th><th class="r">Về sớm</th><th class="r">Ngày phép</th></tr></thead>
        <tbody>${this.baoCao(t).map(o => `<tr><td>${h(o.st.name)}</td>
          <td class="r num">${ql ? `<input type="number" id="gd_${h(o.st.id)}" min="0" step="1" inputmode="numeric" style="width:84px;text-align:right"
            value="${o.q.du === null ? '' : o.q.du}" placeholder="phút" onchange="Nghi.datGioDu('${h(o.st.id)}','${t}',this.value)"><br><span class="sub-line">app đếm: ${Att.summary(o.st.id, truoc).phutVeTre} phút</span>`
            : o.q.du === null ? '<span class="sub-line">chưa điền</span>' : this.gioChu(o.q.du)}</td>
          <td class="r num">${this.gioChu(o.q.dung)}${o.tre ? `<br><span class="sub-line">${o.tre} lần</span>` : ''}</td>
          <td class="r num" style="font-weight:700${o.q.con < 0 ? ';color:var(--danger)' : ''}">${o.q.con === null ? '—' : this.gioChu(o.q.con)}</td>
          <td class="r num"${o.som > NP_VESOM_THANG ? ' style="color:var(--danger)"' : ''}><b>${o.som}/${NP_VESOM_THANG}</b>${o.somMuon ? `<br><span class="sub-line">+${o.somMuon} lần từ ${NP_VESOM_MOC}</span>` : ''}</td>
          <td class="r num"><b${o.phep > NP_PHEP_THANG ? ' style="color:var(--danger)"' : ''}>${so(o.phep)}/${NP_PHEP_THANG}</b>${o.phep !== o.nghi ? `<br><span class="sub-line">nghỉ ${so(o.nghi)} ngày</span>` : ''}${o.khongPhep ? `<br><span class="sub-line" style="color:var(--danger)">+${so(o.khongPhep)} không phép</span>` : ''}</td></tr>`).join('')
          || '<tr><td colspan="6" class="sub-line">Chưa có nhân viên.</td></tr>'}</tbody></table></div>
      <div class="card-b"><div class="combo-hint">Tính theo đơn <b>đã duyệt</b>, gồm cả ngày sắp tới trong tháng.
        ${ql ? 'Đầu mỗi tháng điền số <b>phút về trễ</b> của tháng vừa rồi, ví dụ 330 là 5 giờ 30 phút. Để trống là chưa điền, app chưa trừ; điền 0 là không có phút nào.' : 'Phút về trễ do quản lý điền đầu tháng.'}</div></div></div>`;
  },
  /* Tuần tính từ Thứ Hai tới Chủ nhật — đúng cách phòng khám xếp lịch */
  tuanCua(ngay){
    const d = new Date(String(ngay).slice(0, 10) + 'T00:00');
    const lui = (d.getDay() + 6) % 7;
    const d1 = isoAdd(isoOf(d), -lui);
    return [d1, isoAdd(d1, 6)];
  },
  /* Còn mấy lượt về sớm trong tuần chứa ngày này */
  conLuot(staffId, ngay){
    const st = staffById(staffId);
    if (!st || st.veSomTuan == null) return null;
    const [d1, d2] = this.tuanCua(ngay);
    const dung = this.ds().filter(x => this.duyet(x) && x.staffId === staffId && x.loai === 'Về sớm'
      && this.ngayCua(x).some(n => n >= d1 && n <= d2)).length;
    return {han: +st.veSomTuan, dung, con: Math.max(0, +st.veSomTuan - dung), tu: d1, den: d2};
  },
  gap(tuNgay){ return DanhGia.cachNgay(tuNgay, todayISO()) < NP_BAO_TRUOC; },

  form(id, ngay){
    const x = id ? this.ds().find(y => y.id === id) : (ngay ? {tuNgay: ngay} : {});
    const me = this.toi();
    const ql = this.laQL();
    App.modal(id ? 'Sửa đơn nghỉ' : 'Xin nghỉ / về sớm', `
    <form class="form-grid" data-don="${h(id || '')}" onsubmit="Nghi.save(event,'${id || ''}')">
      <div class="f"><label>Người nghỉ</label>
        <select name="staffId"${ql ? '' : ' disabled'} required onchange="Nghi.xemTruoc()">
          ${x.staffId || !laDemo(staffById(me)) ? '' : '<option value="">— Chọn —</option>'}
          ${(db.staff || []).filter(s => (s.active !== false && !laDemo(s)) || s.id === x.staffId).map(s =>
            `<option value="${h(s.id)}"${(x.staffId || me) === s.id ? ' selected' : ''}>${h(s.name)}${s.role ? ' · ' + h(s.role) : ''}</option>`).join('')}
        </select>${ql ? '' : `<input type="hidden" name="staffId" value="${h(me)}">`}</div>
      <div class="f"><label>Loại</label>
        <select name="loai" onchange="Nghi.hienGio(this.value)">
          ${NP_LOAI.map(l => `<option${x.loai === l ? ' selected' : ''}>${l}</option>`).join('')}</select></div>
      <div class="f"><label>Từ ngày</label>
        <input type="date" name="tuNgay" value="${h(x.tuNgay || todayISO())}" required onchange="Nghi.doiNgay(this.value)"></div>
      <div class="f"><label>Đến ngày <span class="sub-line">(nghỉ một ngày thì để trống)</span></label>
        <input type="date" name="denNgay" value="${h(x.denNgay || '')}" onchange="Nghi.xemTruoc()"></div>
      <div class="f full" id="oGio"${(x.loai === 'Về sớm' || x.loai === 'Vào trễ') ? '' : ' style="display:none"'}>
        <label>Giờ</label><input type="time" name="gio" value="${h((this.gioMD = x.gio ? '' : this.gioVeSom(x.tuNgay || todayISO())) || x.gio)}" onchange="Nghi.xemTruoc()">
        <div class="combo-hint">Về sớm lúc mấy giờ, hoặc vào trễ từ mấy giờ.</div></div>
      <div class="f full"><label>Lý do</label>
        <input name="lyDo" value="${h(x.lyDo || '')}" required placeholder="Vd: đưa con đi khám, có việc gia đình"></div>
      <div class="note-block full" style="font-size:12.5px">
        ${NP_CHU_THICH.map(([ten, loai, mo]) =>
          `<b>${h(ten)}</b> <span class="sub-line">(${h(loai)})</span> — ${h(mo)}`).join('<br>')}
        <br><b>Báo trước ${NP_BAO_TRUOC} ngày</b> thì đơn được ghi nhận luôn. Xin gấp hoặc vướng quy định
        thì app không nhận, hãy xin trực tiếp quản lý.</div>
      <div class="note-block full" id="npTruoc"></div>
      <div class="form-actions full">
        ${id ? `<button type="button" class="btn danger" onclick="Nghi.xoa('${id}')">Xóa đơn</button><span class="spacer"></span>` : ''}
        <button type="button" class="btn" onclick="App.closeModal()">Hủy</button>
        <button class="btn primary">Gửi đơn</button></div>
    </form>`);
    this.xemTruoc();
  },
  /* Đổi sang ngày có luật khác thì giờ gợi ý đổi theo; giờ người xin tự gõ thì giữ nguyên */
  doiNgay(ngay){
    const e = document.querySelector('#modalBody form [name="gio"]'), md = this.gioVeSom(ngay);
    if (e && this.gioMD && e.value === this.gioMD) e.value = md;
    if (this.gioMD) this.gioMD = md;
    this.xemTruoc();
  },
  hienGio(v){
    const o = document.getElementById('oGio');
    if (o) o.style.display = (v === 'Về sớm' || v === 'Vào trễ') ? '' : 'none';
    /* Giờ mặc định 15:00/17:00 chỉ hợp với Về sớm; chọn Vào trễ thì gợi ý giờ vào ca + 1 tiếng */
    const e = document.querySelector('#modalBody form [name="gio"]');
    if (e) {
      const d = (document.querySelector('#modalBody form [name="tuNgay"]') || {}).value || todayISO();
      const sang = Att.ca(d)[0], g = hm2m(e.value);
      if (v === 'Vào trễ' && (g == null || e.value === '17:00' || e.value === this.gioVeSom(d))) e.value = m2hm(sang.s + 60);
      if (v === 'Về sớm' && (g == null || g <= sang.e)) e.value = this.gioMD = this.gioVeSom(d);
    }
    this.xemTruoc();
  },
  /* Nói trước cho người xin biết đơn có được nhận hay không, và
     vướng cái gì — biết trước thì còn đổi ngày, chứ gửi xong mới biết thì muộn. */
  xemTruoc(){
    const box = document.getElementById('npTruoc'); if (!box) return;
    const f = document.querySelector('#modalBody form'); if (!f) return;
    const g = n => (f.querySelector('[name="' + n + '"]') || {}).value || '';
    const don = {id: (f.dataset || {}).don || '', staffId: g('staffId') || this.toi(), loai: g('loai'),
                 tuNgay: g('tuNgay'), denNgay: g('denNgay'), gio: g('gio')};
    if (!don.tuNgay) { box.innerHTML = 'Chọn ngày nghỉ.'; return; }
    const gap = this.gap(don.tuNgay);
    const v = this.soat(don);
    const cach = DanhGia.cachNgay(don.tuNgay, todayISO());
    const lu = (don.loai === 'Về sớm') ? this.conLuot(don.staffId, don.tuNgay) : null;
    let quy = '';
    if (this.veSom15(don)) {
      const t = don.tuNgay.slice(0, 7);
      const n = this.ds().filter(x => x.id !== don.id && x.staffId === don.staffId && this.duyet(x) && this.veSom15(x))
        .flatMap(x => this.ngayCua(x)).filter(d => d.startsWith(t)).length;
      quy = `Tháng ${this.tenThang(t)}: đã về sớm <b>${n}/${NP_VESOM_THANG}</b> lần.<br>`;
      const [d1, d2] = this.tuanCua(don.tuNgay);
      if (this.ds().some(x => x.id !== don.id && x.staffId === don.staffId && this.duyet(x) && this.veSom15(x) && this.ngayCua(x).some(d => d >= d1 && d <= d2)))
        quy += 'Tuần này đã có một lượt về sớm; lượt này dồn vào số lần còn lại của tháng.<br>';
    }
    if (don.loai === 'Vào trễ' && don.gio) {
      const t = don.tuNgay.slice(0, 7), q = this.quyGio(don.staffId, t, don.id);
      quy = q.du === null
        ? `Đơn này vào trễ <b>${this.gioChu(this.phutTre(don, t))}</b>. Quản lý chưa điền phút về trễ cho tháng ${this.tenThang(t)}.<br>`
        : `Phút về trễ dùng cho tháng ${this.tenThang(t)}: còn <b>${this.gioChu(q.con)}</b>, đơn này trừ <b>${this.gioChu(this.phutTre(don, t))}</b>.<br>`;
    }
    box.innerHTML = quy + (lu ? `Tuần ${fmtD(lu.tu)} – ${fmtD(lu.den)}: đã dùng <b>${lu.dung}/${lu.han}</b> lượt về sớm,
      còn <b>${lu.con}</b>.<br>` : '') + (gap
      ? `<b>Xin gấp</b> — còn ${cach} ngày, dưới ${NP_BAO_TRUOC} ngày theo quy định.`
      : `Báo trước ${cach} ngày — đủ hạn ${NP_BAO_TRUOC} ngày${v.length ? '' : ', đơn được <b>ghi nhận luôn</b>'}.`)
      + (v.length ? '<br><br><b>Vướng quy định:</b><br>• ' + v.map(h).join('<br>• ') : '')
      + (gap || v.length ? (this.laQL() ? '<br><i>Quản lý vẫn ghi nhận được đơn này.</i>'
        : '<br><b style="color:var(--danger)">App không nhận đơn này. Hãy xin trực tiếp quản lý.</b>') : '')
      + this.canhBaoPhep(don).map(c => '<br><b style="color:var(--warn)">Cảnh báo: ' + h(c) + '</b>').join('');
  },
  save(ev, id){
    ev.preventDefault();
    const d = Object.fromEntries(new FormData(ev.target).entries());
    if (!d.staffId) { App.toast('Chưa chọn người nghỉ'); return; }
    if (d.denNgay && d.denNgay < d.tuNgay) { App.toast('Đến ngày phải sau Từ ngày'); return; }
    if (d.loai !== 'Về sớm' && d.loai !== 'Vào trễ') d.gio = '';
    const thu = Object.assign({id: id || ''}, d), vuong = this.soat(thu), gap = this.gap(d.tuNgay), ql = this.laQL();
    const phep = this.canhBaoPhep(thu);
    const mo = this.ten(d.staffId) + ' xin ' + d.loai.toLowerCase() + ' ngày ' + fmtD(d.tuNgay)
      + (d.denNgay && d.denNgay !== d.tuNgay ? ' – ' + fmtD(d.denNgay) : '') + (d.gio ? ' lúc ' + d.gio : '');
    const ly = (gap ? ['Xin gấp, chưa đủ ' + NP_BAO_TRUOC + ' ngày báo trước.'] : []).concat(vuong);
    if (ly.length && !ql) {          /* không lưu đơn; đơn cũ (nếu đang sửa) giữ nguyên */
      if (typeof CV !== 'undefined') CV.baoQuanLy('nghichan', mo + ' nhưng app không nhận' + (gap ? ' (báo gấp)' : '')
        + (vuong.length ? ', vướng: ' + vuong[0] : '.') + ' Lý do xin: ' + (d.lyDo || 'không ghi'));
      save();
      App.modal('Không xin được trên app', `<div class="note-block"><b>Đơn này chưa được nhận vì:</b><br>• ${ly.map(h).join('<br>• ')}</div>
        <p style="margin:12px 0"><b>Hãy xin trực tiếp quản lý.</b> App đã báo cho quản lý biết.</p>
        <div class="form-actions"><button type="button" class="btn primary" onclick="App.closeModal()">Đã hiểu</button></div>`);
      return;
    }
    if (ly.length && !confirm('Đơn này vướng quy định:\n\n• ' + ly.join('\n• ') + '\n\nVẫn ghi nhận?')) return;
    if (phep.length && !confirm('Cảnh báo:\n\n• ' + phep.join('\n• ') + '\n\nVẫn gửi đơn?')) return;
    const x = Object.assign({}, d, {trangThai: 'Đã duyệt', gap: !!gap, vuong, _up: Date.now()});
    if (ql && ly.length) { x.duyetBoi = this.toi(); x.duyetLuc = new Date().toISOString(); }
    let maDon = id;
    if (id) Object.assign(this.ds().find(y => y.id === id), x);
    else {
      x.id = maDon = uid(); x.taoLuc = new Date().toISOString(); x.taoBoi = this.toi();
      this.ds().push(x);
    }
    if (phep.length && !ql && typeof CV !== 'undefined') CV.baoQuanLy('nghi', mo + '. ' + phep[0], maDon);
    save(); App.closeModal(); App.render(); App.toast('Đã ghi nhận lịch nghỉ ✓');
  },
  quyet(id, ok){
    if (!this.laQL()) { App.toast('Chỉ quản lý mới duyệt được'); return; }
    const x = this.ds().find(y => y.id === id); if (!x) return;
    if (ok) {
      const v = this.soat(x);
      if (v.length && !confirm('Đơn này vướng quy định:\n\n• ' + v.join('\n• ')
        + '\n\nVẫn duyệt?')) return;
    } else if (!confirm('Từ chối đơn của ' + this.ten(x.staffId) + '?')) return;
    x.trangThai = ok ? 'Đã duyệt' : 'Từ chối';
    x.duyetBoi = this.toi(); x.duyetLuc = new Date().toISOString(); x._up = Date.now();
    if (typeof CV !== 'undefined') CV.bao(x.staffId, 'nghi',
      'Đơn xin ' + String(x.loai).toLowerCase() + ' ngày ' + fmtD(x.tuNgay)
      + (ok ? ' đã được DUYỆT.' : ' bị TỪ CHỐI.'), x.id);
    save(); App.render(); App.toast(ok ? 'Đã duyệt ✓' : 'Đã từ chối');
  },
  xoa(id){
    const x = this.ds().find(y => y.id === id); if (!x) return;
    if (!this.laQL() && x.staffId !== this.toi()) { App.toast('Chỉ xóa được đơn của mình'); return; }
    if (!confirm('Xóa đơn nghỉ ngày ' + fmtD(x.tuNgay) + '?')) return;
    db.nghiPhep = this.ds().filter(y => y.id !== id);
    save(); App.closeModal(); App.render(); App.toast('Đã xóa ✓');
  },
  /* Ai đang nghỉ trong ngày — dùng cho bảng chấm công và soát điều kiện */
  trongNgay(ngay){ return this.ds().filter(x => this.duyet(x) && this.phu(x, ngay)); },

  /* ---------- Lịch nghỉ ngoài Tổng quan ----------
     Xem dạng lịch Ngày / Tuần / Tháng, trạng thái riêng (npView/npDate) để không
     đụng tới kiểu xem của Lịch hẹn. Đơn bị từ chối thì không hiện — nó không xảy ra. */
  lichDs(ngay){
    return this.ds().filter(x => x.trangThai !== 'Từ chối' && this.phu(x, ngay) && (staffById(x.staffId) || {}).active !== false)
      .sort((a, b) => (this.ten(a.staffId) < this.ten(b.staffId) ? -1 : 1));
  },
  nhanNgan(x){
    return x.loai === 'Cả ngày' ? 'nghỉ' : x.loai === 'Buổi sáng' ? 'nghỉ sáng'
      : x.loai === 'Buổi chiều' ? 'nghỉ chiều'
      : x.loai === 'Về sớm' ? 'về sớm' + (x.gio ? ' ' + x.gio : '')
      : x.loai === 'Vào trễ' ? 'vào trễ' + (x.gio ? ' ' + x.gio : '') : String(x.loai || '');
  },
  tenNgan(id){ const t = this.ten(id).trim().split(/\s+/); return t[t.length - 1] || '—'; },
  chip(x, dai){
    /* Đỏ = nghỉ, xanh lá = về sớm, xanh dương = vào trễ. Đơn chờ duyệt nền vàng,
       vạch bên trái theo màu của loại — trên điện thoại chip chỉ còn tên nên phải nhìn màu mà biết. */
    const nghi = x.loai === 'Cả ngày' || x.loai === 'Buổi sáng' || x.loai === 'Buổi chiều';
    const mau = nghi ? 'nghi' : x.loai === 'Vào trễ' ? 'tre' : 'ok';
    const cls = this.duyet(x) ? mau : 'warn cho-' + mau;
    return `<button type="button" class="np-chip ${cls}" title="${h(this.ten(x.staffId) + ' · ' + x.loai + (x.gio ? ' ' + x.gio : '') + ' · ' + x.trangThai)}"
      onclick="event.stopPropagation();Nghi.xem('${x.id}')">${h(dai ? this.ten(x.staffId) : this.tenNgan(x.staffId))}
      <span>${h(this.nhanNgan(x))}</span></button>`;
  },
  /* Ghi chú ngắn cho ô lịch khi ngày đó thiếu trợ thủ, vd "chỉ còn 1 trợ thủ sau 17:00" */
  canhBaoNgay(ngay, ds){
    const k = this.thieuTroThu(ngay, ds);
    return k.map(z => 'chỉ còn ' + z.con + ' trợ thủ ' + this.moTaKhung(z)).join('; ');
  },
  lichKieu(k){ App.state.npView = k; App.render(); },
  lichNgay(d){ App.state.npView = 'ngay'; App.state.npDate = d; App.render(); },
  lichHomNay(){ App.state.npDate = todayISO(); App.render(); },
  lichDat(d){ if (d) { App.state.npDate = d; App.render(); } },
  lichDoi(buoc){
    const k = App.state.npView || 'thang', D = App.state.npDate || todayISO();
    const kh = Cal.khoang(D, k);
    App.state.npDate = k === 'ngay' ? isoAdd(D, buoc)
      : k === 'tuan' ? isoAdd(buoc < 0 ? kh.tu : kh.den, buoc < 0 ? -7 : 1)
      : (buoc < 0 ? isoAdd(kh.tu, -1).slice(0, 7) + '-01' : isoAdd(kh.den, 1));
    App.render();
  },
  /* Bấm vào một đơn: ai sửa được thì mở form, còn lại xem chi tiết. Quản lý duyệt ngay tại đây. */
  xem(id){
    const x = this.ds().find(y => y.id === id); if (!x) return;
    const ql = this.laQL(), cuaToi = x.staffId === this.toi();
    const pill = `<span class="pill ${this.duyet(x) ? 'ok' : x.trangThai === 'Từ chối' ? 'danger' : 'warn'}">${h(x.trangThai || '')}</span>`;
    App.modal('Đơn nghỉ · ' + this.ten(x.staffId), `
      <div style="font-size:14px;line-height:1.7">
        <div><b>${h(this.ten(x.staffId))}</b> ${pill}${x.gap ? ' <span class="pill danger">báo gấp</span>' : ''}</div>
        <div>${h(x.loai)}${x.gio ? ' lúc <b class="num">' + h(x.gio) + '</b>' : ''}</div>
        <div class="num">${fmtD(x.tuNgay)}${x.denNgay && x.denNgay !== x.tuNgay ? ' – ' + fmtD(x.denNgay) : ''}</div>
        ${x.lyDo ? `<div>Lý do: ${h(x.lyDo)}</div>` : ''}
        ${(x.vuong || []).length ? `<div class="sub-line" style="color:var(--danger)">${x.vuong.map(h).join('<br>')}</div>` : ''}
        ${x.duyetBoi ? `<div class="sub-line">${x.trangThai === 'Từ chối' ? 'Từ chối' : 'Duyệt'} bởi ${h(this.ten(x.duyetBoi))}</div>` : ''}
      </div>
      <div class="form-actions" style="margin-top:14px">
        ${ql && x.trangThai === 'Chờ duyệt' ? `<button class="btn primary" onclick="App.closeModal();Nghi.quyet('${x.id}',true)">Duyệt</button>
          <button class="btn danger" onclick="App.closeModal();Nghi.quyet('${x.id}',false)">Từ chối</button>` : ''}
        <span class="spacer"></span>
        ${(ql || cuaToi) ? `<button class="btn" onclick="App.closeModal();Nghi.form('${x.id}')">Sửa</button>` : ''}
        <button class="btn" onclick="App.closeModal()">Đóng</button>
      </div>`);
  },
  theTongQuan(){
    const k = App.state.npView || 'thang';
    const D = App.state.npDate || (App.state.npDate = todayISO());
    const T = todayISO(), kh = Cal.khoang(D, k);
    const cho = this.laQL() ? this.ds().filter(x => x.trangThai === 'Chờ duyệt').length : 0;
    const tab = (v, ten) => `<button class="subtab ${k === v ? 'active' : ''}" onclick="Nghi.lichKieu('${v}')">${ten}</button>`;
    let than = '';
    if (k === 'thang') {
      const ngays = Cal.cacNgay(kh.tu, kh.den);
      const lui = (new Date(kh.tu + 'T00:00').getDay() + 6) % 7;
      than = `<div class="thang-lich np-lich">
        ${['T2','T3','T4','T5','T6','T7','CN'].map(t => `<div class="thang-dau">${t}</div>`).join('')}
        ${'<div class="thang-o trong"></div>'.repeat(lui)}
        ${ngays.map(d => { const l = this.lichDs(d), cb = this.canhBaoNgay(d, l);
          return `<div class="thang-o np-o${d === T ? ' hom-nay' : ''}${cb ? ' np-thieu' : ''}"${cb ? ` title="${h(cb)}"` : ''} onclick="Nghi.lichNgay('${d}')">
            <span class="thang-so num">${+d.slice(8)}${AmLich.so(d, true)}</span>
            ${cb ? `<span class="np-thieu-ghi">${h(cb)}</span>` : ''}
            ${l.slice(0, 3).map(x => this.chip(x)).join('')}
            ${l.length > 3 ? `<span class="thang-dem">+${l.length - 3}</span>` : ''}</div>`; }).join('')}
      </div>`;
    } else if (k === 'tuan') {
      than = `<div class="np-tuan">${Cal.cacNgay(kh.tu, kh.den).map(d => { const l = this.lichDs(d), cb = this.canhBaoNgay(d, l);
        const t = new Date(d + 'T00:00').getDay();
        return `<div class="np-dong${d === T ? ' hom-nay' : ''}${cb ? ' np-thieu' : ''}" onclick="Nghi.lichNgay('${d}')">
          <div class="np-ngay"><b>${t === 0 ? 'CN' : 'T' + (t + 1)}</b><span class="num">${fmtD(d).slice(0, 5)}</span>${AmLich.so(d)}</div>
          <div class="np-ds">${l.length ? l.map(x => this.chip(x, true)).join('') : '<span class="sub-line">đủ người</span>'}
            ${cb ? `<span class="np-thieu-ghi">⚠ ${h(cb)}</span>` : ''}</div>
        </div>`; }).join('')}</div>`;
    } else {
      const l = this.lichDs(D), cb = this.canhBaoNgay(D, l);
      than = (cb ? `<div class="note-block np-thieu mb"><b>⚠ Thiếu trợ thủ:</b> ${h(cb)} — quy định phải còn ít nhất ${NP_TOI_THIEU_TROTHU}.</div>` : '')
        + (l.length ? `<div class="np-tuan">${l.map(x => `<div class="np-dong" onclick="Nghi.xem('${x.id}')">
          <div class="np-ngay"><b>${h(this.ten(x.staffId))}</b></div>
          <div class="np-ds">${this.chip(x)}${x.lyDo ? `<span class="sub-line">${h(x.lyDo)}</span>` : ''}</div></div>`).join('')}</div>`
        : `<div class="note-block">Ngày ${fmtD(D)} không ai nghỉ, về sớm hay vào trễ.</div>`);
    }
    return `<div class="card mb"><div class="card-h"><h2>Lịch nghỉ nhân viên</h2>
        ${cho ? `<span class="pill warn" style="cursor:pointer" onclick="App.state.hrTab='nghiphep';App.go('hr')">${cho} đơn chờ duyệt</span>` : ''}
        <span class="spacer"></span>
        <button class="btn small primary" onclick="Nghi.form(null,'${k === 'ngay' ? D : (D >= T ? D : T)}')">${IC.plus} Xin nghỉ</button></div>
      <div class="card-b">
        <div class="subtabs">${tab('ngay', 'Ngày')}${tab('tuan', 'Tuần')}${tab('thang', 'Tháng')}</div>
        <div class="date-nav mb">
          <button class="btn small" onclick="Nghi.lichDoi(-1)">‹</button>
          <input type="date" value="${D}" onchange="Nghi.lichDat(this.value)">
          <button class="btn small" onclick="Nghi.lichDoi(1)">›</button>
          <button class="btn small" onclick="Nghi.lichHomNay()">Hôm nay</button>
          <b style="margin-left:6px">${h(kh.tieuDe)}${k === 'ngay' ? AmLich.so(D) : ''}</b>
          <span class="spacer"></span>${AmLich.oBat()}
        </div>
        ${than}
        <div class="sub-line" style="margin-top:8px"><span class="np-chip nghi">đỏ</span> nghỉ (cả ngày / buổi) ·
          <span class="np-chip ok">xanh lá</span> về sớm ·
          <span class="np-chip tre">xanh dương</span> vào trễ ·
          <span class="np-chip warn">vàng</span> chờ duyệt (vạch bên trái: <span class="np-chip warn cho-nghi">nghỉ</span> <span class="np-chip warn cho-ok">về sớm</span> <span class="np-chip warn cho-tre">vào trễ</span>) ·
          <span class="np-thieu-mau">viền cam</span> ngày thiếu trợ thủ (dưới ${NP_TOI_THIEU_TROTHU} người ở một khung giờ) · bấm vào tên để xem / sửa / duyệt, bấm vào ngày để xem chi tiết ngày đó.</div>
      </div></div>`;
  },
};

SCREENS.cskh = () => {
  const nh = CSKH.nhom(), th = CSKH.thang();
  const ds = CSKH.danhSach();
  const T = todayISO();
  const nhanNhom = (CSKH_NHOM.find(x => x.id === nh) || {}).ten || '';

  const rows = ds.map(x => {
    const c = x.c, dv = CSKH.dichVuDaLam(c), g = x.goi;
    const cach = x.cuoi ? DanhGia.cachNgay(T, x.cuoi) : null;
    return `<tr>
      <td><b>${h(c.name)}</b>${c.dob ? ' <span class="sub-line">' + c.dob.slice(0, 4) + '</span>' : ''}
        <br><span class="sub-line num">${h(c.code || '')}${c.phone ? ' · ' + h(c.phone) : ' · chưa có SĐT'}</span></td>
      <td><span class="sub-line">${h(dv.slice(0, 3).join(' · ') || '—')}${dv.length > 3 ? ' …' : ''}</span></td>
      <td class="num">${x.cuoi ? fmtD(x.cuoi) : '—'}
        ${cach !== null ? '<br><span class="sub-line">' + cach + ' ngày trước</span>' : ''}</td>
      <td>${g ? `${fmtD(g.date)}${g.ketQua ? '<br><span class="pill ' + (g.ketQua === 'Hiệu quả' ? 'ok' : g.ketQua === 'Không hiệu quả' ? 'danger' : 'warn') + '">' + h(g.ketQua) + '</span>' : ''}`
              : '<span class="sub-line">chưa gọi lần nào</span>'}</td>
      <td style="white-space:nowrap">
        <button class="btn small primary" onclick="CSKH.form('${c.id}')">Ghi cuộc gọi</button>
        <button class="btn small" onclick="App.state.custSel='${c.id}';App.go('customers')">Hồ sơ</button></td></tr>`;
  }).join('') || `<tr><td colspan="5" class="sub-line">Không có khách nào trong nhóm này — hoặc ai cũng đã có hẹn sắp tới.</td></tr>`;

  /* Nhật ký: xem được việc đã làm, và sửa lại nếu ghi nhầm */
  const nk = (db.cskh || []).slice().sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 60);
  const tenNV = id => ((db.staff || []).find(s => s.id === id) || {}).name || '';
  const nkRows = nk.map(x => {
    const c = custById(x.customerId);
    return `<tr>
      <td class="num">${fmtD(x.date)}<br><span class="sub-line">${h(tenNV(x.staffId))}</span></td>
      <td><b>${h(c ? c.name : '(khách đã xóa)')}</b>${c && c.phone ? '<br><span class="sub-line num">' + h(c.phone) + '</span>' : ''}</td>
      <td>${x.loiLeTan ? h(x.loiLeTan) : '<span class="sub-line">—</span>'}
        ${x.loiKhach ? '<br><span class="sub-line">Khách: ' + h(x.loiKhach) + '</span>' : ''}</td>
      <td>${x.duDinh ? h(x.duDinh) : '<span class="sub-line">—</span>'}
        ${x.ngayDuKien ? '<br><span class="sub-line num">dự kiến ' + fmtD(x.ngayDuKien) + '</span>' : ''}</td>
      <td>${x.ketQua ? '<span class="pill ' + (x.ketQua === 'Hiệu quả' ? 'ok' : x.ketQua === 'Không hiệu quả' ? 'danger' : 'warn') + '">' + h(x.ketQua) + '</span>' : '<span class="sub-line">chưa đánh giá</span>'}</td>
      <td><button class="btn small" onclick="CSKH.form('${h(x.customerId)}','${x.id}')">Sửa</button></td></tr>`;
  }).join('') || '<tr><td colspan="6" class="sub-line">Chưa ghi lần chăm sóc nào.</td></tr>';

  const thang = (db.cskh || []).filter(x => monthOf(x.date) === monthOf(T));
  const hq = thang.filter(x => x.ketQua === 'Hiệu quả').length;

  return `
  <div class="page-head"><h1>Chăm sóc khách hàng</h1><span class="spacer"></span>
    <div class="sub">${ds.length} khách cần gọi · tháng này đã gọi ${thang.length} lần${hq ? ', ' + hq + ' hiệu quả' : ''}</div></div>

  <div class="subtabs" style="margin-bottom:10px">
    ${CSKH_NHOM.map(n => `<button type="button" class="subtab ${nh === n.id ? 'active' : ''}"
      onclick="CSKH.dat('cskhNhom','${n.id}')">${h(n.ten)}</button>`).join('')}
    <span class="spacer" style="flex:1"></span>
    <label class="sub-line" style="display:flex;align-items:center;gap:6px">Chưa quay lại quá
      <select onchange="CSKH.dat('cskhThang', this.value)" style="width:auto">
        ${[3, 6, 9, 12, 24].map(v => `<option value="${v}"${th === v ? ' selected' : ''}>${v} tháng</option>`).join('')}
      </select></label>
  </div>

  <div class="card"><div class="card-h"><h2>Cần gọi — ${h(nhanNhom)}</h2>
    <span class="hint">${(CSKH_NHOM.find(x => x.id === nh) || {}).mo || ''} · xếp người lâu nhất lên đầu</span></div>
    <div class="tbl-wrap"><table style="min-width:800px">
      <thead><tr><th>Khách</th><th>Dịch vụ đã làm</th><th>Điều trị gần nhất</th><th>Lần gọi gần nhất</th><th></th></tr></thead>
      <tbody>${rows}</tbody></table></div>
    <div class="card-b"><div class="combo-hint">
      Mã khách, tên, năm sinh, số điện thoại, dịch vụ đã làm và ngày điều trị gần nhất <b>lấy thẳng từ hồ sơ</b> —
      không chép tay, nên không có chuyện gọi nhầm người vì chép sai số.<br>
      Khách <b>đã có hẹn sắp tới thì không nằm trong danh sách</b>, khỏi gọi làm phiền người đã đặt lịch.
      Đặt được hẹn cho khách là họ tự rời khỏi đây.</div></div></div>

  <div class="card"><div class="card-h"><h2>Nhật ký chăm sóc</h2>
    <span class="hint">${(db.cskh || []).length} lần · hiện ${nk.length} lần gần nhất</span></div>
    <div class="tbl-wrap"><table style="min-width:860px">
      <thead><tr><th>Ngày · người gọi</th><th>Khách</th><th>Nội dung trao đổi</th><th>Dự định</th><th>Kết quả</th><th></th></tr></thead>
      <tbody>${nkRows}</tbody></table></div></div>`;
};

SCREENS.thuchi = () => {
  const t = Chi.thang(), nam = t.slice(0, 4);
  const thu = Chi.thu(t), cn = Chi.tongNgay(t), cv = Chi.tongVanHanh(t);
  const lai = thu - cn - cv;
  const ds = Chi.trongThang(t).slice().sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  const tenNV = id => ((db.staff || []).find(x => x.id === id) || {}).name || '';
  const q = Perm.can('caidat');
  /* Lễ tân (không có quyền lương) chỉ GHI khoản chi hàng ngày: không thấy doanh thu,
     chi vận hành, lãi lỗ; chỉ sửa/xóa được khoản do chính mình ghi. */
  const du = Perm.can('luong');
  if (!du) return Chi.manLeTan(t, ds, tenNV);

  const o = (nhan, tien, ghi, mau) => `<div class="card kpi"><div class="k-label">${nhan}</div>
    <div class="k-value num"${mau ? ` style="color:${mau}"` : ''}>${money(tien)}</div>
    <div class="k-note">${ghi || ''}</div></div>`;

  const khoan = [...new Set(KHOAN_VAN_HANH.concat((db.chiVanHanh || []).map(x => x.khoan)))];
  const vhRows = khoan.map(k => {
    const x = (db.chiVanHanh || []).find(y => y.khoan === k && y.thang === t);
    if (k === 'Bảo hiểm xã hội' && Chi.bhxhDV()) return `<tr><td>${h(k)}
        <button class="btn small" style="margin-left:8px" onclick="Chi.bhxhForm()">Chi tiết đóng</button>
        ${x && x.bhxhCT && x.bhxhCT.ngayNop ? `<span class="pill">đã chuyển ${fmtD(x.bhxhCT.ngayNop)}</span>` : '<span class="pill">chưa chuyển</span>'}</td>
      <td class="r num" style="width:190px;font-weight:700">${x && +x.amount ? money(x.amount) : '<span class="sub-line">dự kiến ' + money(Chi.bhxhTong(Chi.bhxhGoiY(t).ct)) + '</span>'}</td></tr>`;
    return `<tr><td>${h(k)}</td>
      <td class="r" style="width:190px">${Tien.o('vh_' + h(k), x ? x.amount : '',
        `onchange="Chi.datVanHanh('${h(k).replace(/'/g, "\'")}', this.value)"`)}</td></tr>`;
  }).join('');

  const nRows = ds.map(x => `<tr>
    <td class="num">${fmtD(x.date)}</td>
    <td><b>${h(x.noiDung)}</b>${x.ncc ? '<br><span class="sub-line">' + h(x.ncc) + '</span>' : ''}</td>
    <td class="num">${x.sl && x.donGia ? x.sl + ' × ' + money(x.donGia) : ''}</td>
    <td class="r num" style="font-weight:700">${money(x.amount)}</td>
    <td>${h(x.method || '')}${x.hoaDon ? '<br><span class="sub-line">HĐ ' + h(x.hoaDon) + '</span>' : ''}</td>
    <td class="sub-line">${h(tenNV(x.staffId))}</td>
    <td><button class="btn small" onclick="Chi.form('${x.id}')">Sửa</button></td></tr>`).join('')
    || '<tr><td colspan="7" class="sub-line">Tháng này chưa ghi khoản chi nào.</td></tr>';

  const nam12 = Chi.theoNam(nam);
  const coSo = nam12.some(r => r.thu || r.chi);
  const namRows = !coSo ? '' : nam12.map(r => `<tr${r.t === t ? ' style="background:var(--bg-soft)"' : ''}>
      <td class="num">${(+r.t.slice(5))}</td>
      <td class="r num">${r.thu ? money(r.thu) : ''}</td>
      <td class="r num">${r.cn ? money(r.cn) : ''}</td>
      <td class="r num">${r.cv ? money(r.cv) : ''}</td>
      <td class="r num">${r.chi ? money(r.chi) : ''}</td>
      <td class="r num" style="font-weight:700;color:${r.lai < 0 ? 'var(--danger)' : 'var(--ok)'}">${(r.thu || r.chi) ? money(r.lai) : ''}</td></tr>`).join('')
    + `<tr style="border-top:2px solid var(--line);font-weight:700"><td>Năm</td>
      <td class="r num">${money(nam12.reduce((a, r) => a + r.thu, 0))}</td>
      <td class="r num">${money(nam12.reduce((a, r) => a + r.cn, 0))}</td>
      <td class="r num">${money(nam12.reduce((a, r) => a + r.cv, 0))}</td>
      <td class="r num">${money(nam12.reduce((a, r) => a + r.chi, 0))}</td>
      <td class="r num" style="color:${nam12.reduce((a, r) => a + r.lai, 0) < 0 ? 'var(--danger)' : 'var(--ok)'}">${money(nam12.reduce((a, r) => a + r.lai, 0))}</td></tr>`;

  return `
  <div class="page-head"><h1>Thu chi</h1><span class="spacer"></span>
    <input type="month" value="${h(t)}" onchange="Chi.datThang(this.value)" style="max-width:170px">
    <button class="btn primary" onclick="Chi.form()">${IC.plus} Ghi khoản chi</button>
    <div class="sub">${fmtThang(t)} · thu ${money(thu)} · chi ${money(cn + cv)} · ${lai < 0 ? 'lỗ' : 'lãi'} ${money(Math.abs(lai))}</div></div>

  <div class="kpis">
    ${o('Doanh thu (A)', thu, 'từ phiếu thu trong tháng')}
    ${o('Chi hàng ngày', cn, ds.length + ' khoản')}
    ${o('Chi vận hành', cv, Chi.vanHanh(t).filter(x => +x.amount).length + ' khoản mục')}
    ${o((lai < 0 ? 'Lỗ' : 'Lợi nhuận') + ' (A − B)', lai, fmtThang(t), lai < 0 ? 'var(--danger)' : 'var(--ok)')}
  </div>
  <div class="note-block">Doanh thu lấy thẳng từ <b>phiếu thu</b> của tháng, không tính phiếu đã hủy —
    không phải gõ lại. Lợi nhuận ở đây là <b>thu trừ chi đã ghi</b>; khoản nào chưa ghi vào sổ thì chưa trừ.</div>

  <div class="card"><div class="card-h"><h2>Chi hàng ngày</h2>
    <span class="hint">${ds.length} khoản · ${money(cn)}</span></div>
    <div class="tbl-wrap"><table style="min-width:760px">
      <thead><tr><th>Ngày</th><th>Nội dung</th><th>SL × đơn giá</th><th class="r">Thành tiền</th>
        <th>Hình thức</th><th>Người chi</th><th></th></tr></thead>
      <tbody>${nRows}</tbody></table></div></div>

  <div class="card"><div class="card-h"><h2>Chi phí vận hành ${fmtThang(t)}</h2>
    <span class="hint">${money(cv)}</span>
    <span class="spacer"></span>
    <button class="btn small" onclick="Chi.chepThangTruoc()"${q ? '' : ' disabled title="Chỉ quản lý"'}>Chép từ tháng trước</button></div>
    <div class="tbl-wrap"><table style="min-width:420px">
      <thead><tr><th>Khoản mục</th><th class="r">Số tiền tháng này</th></tr></thead>
      <tbody>${vhRows}</tbody></table></div>
    <div class="card-b"><div class="combo-hint">Gõ số rồi bấm ra ngoài ô là lưu. Tháng nào chưa trả thì
      <b>để trống</b>, đừng xóa dòng — để trống là tháng đó bằng 0, còn dòng vẫn ở đó cho tháng sau.</div></div></div>

  ${!coSo ? '' : `<div class="card"><div class="card-h"><h2>Lãi lỗ năm ${h(nam)}</h2>
    <span class="hint">thu trừ chi, từng tháng</span></div>
    <div class="tbl-wrap"><table style="min-width:640px">
      <thead><tr><th>Tháng</th><th class="r">Doanh thu (A)</th><th class="r">Chi hàng ngày</th>
        <th class="r">Chi vận hành</th><th class="r">Tổng chi (B)</th><th class="r">A − B</th></tr></thead>
      <tbody>${namRows}</tbody></table></div></div>`}`;
};

/* Người chỉ có quyền "số khách" (Media): thấy bao nhiêu khách, làm dịch vụ gì — không thấy
   đồng nào. Chặn ở đây và ngay trong từng hàm có tiền, chứ không chỉ giấu nút. */
Rep.coTien = () => Perm.can('baocaongay') || Perm.can('baocaoall');
Rep.chanTien = () => { if (Rep.coTien()) return false;
  App.toast('Vai trò của bạn chỉ xem được số khách và dịch vụ, không xem doanh thu'); return true; };
/* Nội dung phiếu thu và diễn biến là chữ gõ tay, hay kèm số tiền, nên không có quyền tiền thì bỏ */
Rep.chuDV = (x, coTien) => x.dv.length ? x.dv : coTien ? x.nd : [];
/* Tên dịch vụ trong báo cáo bấm được → nhảy tới trang dịch vụ của đúng khách đó.
   Tên là chữ gõ tay nên phải mã hoá trước khi đặt vào onclick. */
Rep.nutDV = (cid, ten, chu) => `<button class="link-btn" style="font-size:inherit;text-align:left" title="Mở trang dịch vụ của khách"
  onclick="Rep.moDV('${h(cid)}','${encodeURIComponent(ten).replace(/'/g, '%27')}')">${h(chu || ten)}</button>`;
Rep.oDV = (x, coTien) => x.c && x.dv.length ? x.dv.map(t => Rep.nutDV(x.c.id, t)).join(' · ')
  : h(Rep.chuDV(x, coTien).join(' · ') || '—');
/* ---------- Ô Hình ảnh ở cuối dòng dịch vụ (v333) ----------
   Dùng chung một giá trị với ô Hình ảnh trong form diễn biến: chọn ở đây thì diễn biến đổi
   theo, chọn bên kia thì báo cáo đổi theo. Một buổi làm nhiều dịch vụ là một dòng, một ô.
   Dịch vụ chưa có diễn biến của ngày đó thì lưu tạm trên dịch vụ (t.hinhAnh), không tự sinh
   diễn biến; tới lúc ghi diễn biến thì visitSave lấy sang. */
Rep.HINH = ['Có', 'Không', 'Nợ'];
Rep.chiMucDV = () => { const m = {};
  (db.treatments || []).forEach(t => { if (t && t.customerId) (m[t.customerId] || (m[t.customerId] = [])).push(t); });
  return m; };
Rep.dongHinh = (c, d, ix) => {
  if (!c) return [];
  const tx = (ix || Rep.chiMucDV())[c.id] || [], da = new Set();
  const ra = ((c.record && c.record.dienBien) || []).filter(v => v && v.id && v.date === d).map(v => {
    const ten = [];
    Cust.dsDichVuCua(v).forEach(id => { da.add(id); const t = tx.find(y => y.id === id);
      if (t && t.name && !ten.includes(t.name)) ten.push(t.name); });
    return {loai: 'v', id: v.id, ten, hinh: v.hinhAnh || ''}; });
  tx.forEach(t => { if (t.date !== d || da.has(t.id) || t.status === 'Báo giá' || Rep.laSoSach(t)) return;
    ra.push({loai: 't', id: t.id, ten: [t.name || ''].filter(Boolean), hinh: t.hinhAnh || ''}); });
  return ra;
};
Rep.oHinh = (cid, r) => `<select data-hinh="${h(r.loai + ':' + cid + ':' + r.id)}" aria-label="Hình ảnh" title="Hình ảnh của dịch vụ này"
  style="width:auto;flex:none;padding:4px 6px${r.hinh ? '' : ';color:var(--muted)'}" onchange="Rep.datHinh('${h(r.loai)}','${h(cid)}','${h(r.id)}',this.value)">
  <option value="">Hình: chưa ghi</option>${Rep.HINH.map(x => `<option value="${x}"${r.hinh === x ? ' selected' : ''}>Hình: ${x}</option>`).join('')}</select>`;
/* Các dòng dịch vụ của một khách trong ngày, ô Hình ảnh nằm cuối dòng */
Rep.oDVHinh = (x, d, coTien, ix) => {
  const ds = Rep.dongHinh(x.c, d, ix);
  if (!ds.length) return Rep.oDV(x, coTien);
  return ds.map(r => `<div style="display:flex;gap:10px;align-items:center;justify-content:space-between;padding:2px 0">
    <span style="min-width:0">${r.ten.length ? r.ten.map(t => Rep.nutDV(x.c.id, t)).join(' · ') : '<span class="sub-line">Buổi khám chưa ghi dịch vụ</span>'}</span>
    ${Rep.oHinh(x.c.id, r)}</div>`).join('');
};
Rep.demHinh = (d, o, ix) => {
  const n = {co: 0, khong: 0, no: 0, chua: 0}; ix = ix || Rep.chiMucDV();
  (o ? o.ds : (Rep.khachTheoNgay(d, d)[0] || [0, {ds: []}])[1].ds).forEach(x => Rep.dongHinh(x.c, d, ix).forEach(r =>
    n[r.hinh === 'Có' ? 'co' : r.hinh === 'Không' ? 'khong' : r.hinh === 'Nợ' ? 'no' : 'chua']++));
  return n;
};
Rep.chuHinh = n => `Hình ảnh: ${n.co} có · ${n.khong} không · ${n.no} nợ${n.chua ? ' · ' + n.chua + ' chưa ghi' : ''}`;
Rep.datHinh = (loai, cid, id, gt) => {
  if (Perm.chan('baocaokhach', 'ghi hình ảnh')) return;
  if (gt && !Rep.HINH.includes(gt)) return;
  const c = custById(cid);
  const r = loai === 'v' ? c && ((c.record && c.record.dienBien) || []).find(v => v.id === id)
    : (db.treatments || []).find(t => t.id === id && t.customerId === cid);
  if (!r) { App.toast('Dòng này vừa bị xoá ở máy khác, tải lại trang giúp'); return; }
  r.hinhAnh = gt; (loai === 'v' ? c : r)._up = Date.now(); save();
  /* Không vẽ lại màn: đang mở form báo cáo mà vẽ lại là mất chữ đang gõ */
  const ma = loai + ':' + cid + ':' + id, d = r.date;
  document.querySelectorAll('[data-hinh]').forEach(e => { if (e.dataset.hinh === ma) { e.value = gt; e.style.color = gt ? '' : 'var(--muted)'; } });
  const tong = document.querySelectorAll('[data-tong-hinh="' + d + '"]');
  if (tong.length) { const chu = Rep.chuHinh(Rep.demHinh(d)); tong.forEach(e => { e.textContent = chu; }); }
  App.toast('Đã lưu hình ảnh' + (gt ? ': ' + gt : '') + ' ✓');
};
/* Khối đặt trong báo cáo cuối ngày của Media: khách, dịch vụ, ô Hình ảnh; không có tiền */
Rep.khoiHinh = d => {
  const o = (Rep.khachTheoNgay(d, d)[0] || [0, {ds: []}])[1], ix = Rep.chiMucDV();
  const ds = o.ds.filter(x => Rep.dongHinh(x.c, d, ix).length);
  return `<div class="f full"><label>Khách và hình ảnh ngày ${fmtD(d)}</label>
    ${ds.length ? `<div class="sub-line" data-tong-hinh="${d}" style="margin-bottom:6px">${Rep.chuHinh(Rep.demHinh(d, o, ix))}</div>
    <div class="tooth-info" style="margin-top:0">${ds.map(x => `<div style="padding:6px 0;border-bottom:1px solid var(--line)"><b>${h(x.c.name)}</b>
      ${Rep.dongHinh(x.c, d, ix).map(r => `<div style="display:flex;gap:10px;align-items:center;justify-content:space-between;padding:2px 0">
        <span style="min-width:0">${h(r.ten.join(' · ') || 'Buổi khám chưa ghi dịch vụ')}</span>${Rep.oHinh(x.c.id, r)}</div>`).join('')}</div>`).join('')}</div>
    <div class="combo-hint">Chọn là lưu ngay, và hiện luôn ở ô Hình ảnh trong diễn biến của khách.</div>`
    : '<div class="sub-line">Chưa có khách nào được ghi dịch vụ.</div>'}</div>`;
};
/* Người có tab Điều trị thì vào thẳng trang Dịch vụ & điều trị. Trang đó có giá, nợ và nút
   Thu tiền, nên Media không có tab này sẽ mở bản chỉ đọc bên dưới, không có đồng nào. */
Rep.moDV = (cid, maTen) => {
  const c = custById(cid);
  if (!c) { App.toast('Không tìm thấy hồ sơ khách này'); return; }
  if (Perm.tabs().includes('treatment')) {
    App.closeModal(); App.chonKhach(c.id); Treat.trang = 'dichvu'; App.go('treatment'); return; }
  if (!Rep.coTien() && Perm.chan('baocaokhach', 'xem báo cáo số khách')) return;
  const chon = Combo.norm(decodeURIComponent(maTen || ''));
  const ds = (db.treatments || []).filter(t => t && t.customerId === c.id && !/^dcno-/.test(t.id || '')
    && !/^(Công nợ chuyển từ sổ cũ|Điều chỉnh công nợ)/.test(t.name || ''))
    .sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  const bs = t => [...new Set((t.cd || []).flatMap(x => QT.nguoiCua(x).map(p => (staffById(p.s) || {}).name)).filter(Boolean))].join(', ')
    || (staffById(t.doctorId) || {}).name || '—';
  App.modal('Dịch vụ của ' + h(c.name), `
    <div class="note-block">${c.code ? h(c.code) + ' · ' : ''}${ds.length} dịch vụ${chon && ds.some(t => Combo.norm(t.name || '') === chon) ? ' · dòng tô màu là dịch vụ vừa bấm' : ''}</div>
    <div class="tbl-wrap"><table style="min-width:520px"><thead><tr><th>Ngày</th><th>Dịch vụ</th><th>Răng</th><th>Bác sĩ</th><th>Tình trạng</th></tr></thead>
      <tbody>${ds.map(t => `<tr${chon && Combo.norm(t.name || '') === chon ? ' style="background:var(--accent-soft)"' : ''}>
        <td class="num">${t.date ? fmtD(t.date) : '—'}</td>
        <td style="font-weight:600">${h(t.name || '—')}${t.group ? '<br><span class="sub-line">' + h(t.group) + '</span>' : ''}</td>
        <td class="num">${h(t.tooth || '—')}</td><td>${h(bs(t))}</td>
        <td><span class="pill ${trangThaiMau(t.status)}">${h(t.status || '—')}</span></td></tr>`).join('')
        || '<tr><td colspan="5" class="sub-line">Khách này chưa được ghi dịch vụ nào.</td></tr>'}</tbody></table></div>
    <div class="form-actions"><button class="btn" onclick="App.closeModal()">Đóng</button>
      <button class="btn primary" onclick="App.closeModal();Cust.moHoSo('${h(c.id)}')">Mở hồ sơ khách</button></div>`);
};
Rep.thanhKy = () => {
  const {type, y, m, q} = App.state.rp, motNgay = type === 'day';
  const mm = Array.from({length:12},(_,i)=>i+1);
  const oNgay = 'padding:8px 10px;border:1px solid var(--line);border-radius:8px;background:var(--surface);color:var(--ink);font:inherit';
  return `
<div class="date-nav mb">
    <select onchange="Rep.set('type',this.value)" style="${oNgay}">
      ${[['day','Theo ngày'],['range','Theo khoảng ngày'],['month','Theo tháng'],['quarter','Theo quý'],['year','Theo năm']]
        .map(([k,l])=>`<option value="${k}"${type===k?' selected':''}>${l}</option>`).join('')}</select>
    ${motNgay?`<button class="btn small" onclick="Rep.doiNgay(-1)" title="Ngày trước">◀</button>
      <input type="date" value="${h(App.state.rp.d||todayISO())}" onchange="Rep.set('d',this.value)" style="${oNgay}">
      <button class="btn small" onclick="Rep.doiNgay(1)" title="Ngày sau">▶</button>
      <button class="btn small" onclick="Rep.homNay()">Hôm nay</button>`:''}
    ${type==='range'?`<input type="date" value="${h(App.state.rp.tu||todayISO())}" onchange="Rep.set('tu',this.value)" style="${oNgay}">
      <span class="sub-line">đến</span>
      <input type="date" value="${h(App.state.rp.den||todayISO())}" onchange="Rep.set('den',this.value)" style="${oNgay}">`:''}
    ${type==='month'?`<select onchange="Rep.set('m',this.value)" style="${oNgay}">${mm.map(x=>`<option value="${x}"${m===x?' selected':''}>Tháng ${x}</option>`).join('')}</select>`:''}
    ${type==='quarter'?`<select onchange="Rep.set('q',this.value)" style="${oNgay}">${[1,2,3,4].map(x=>`<option value="${x}"${q===x?' selected':''}>Quý ${x}</option>`).join('')}</select>`:''}
    ${type==='day'||type==='range'?'':`<input type="number" value="${y}" min="2020" max="2040" onchange="Rep.set('y',this.value)" style="width:90px;${oNgay}">`}
  </div>`;
};
/* Đếm KHÁCH theo từng dịch vụ. Một khách làm hai dịch vụ thì có mặt ở cả hai dòng, nhưng
   trong cùng một dịch vụ chỉ đếm một lần dù tới nhiều buổi (số buổi ghi ở cột Lượt). */
Rep.CHUA_DV = 'Chưa ghi dịch vụ';
Rep.khachTheoDV = (from, to, khNgay) => {
  const nhomCua = {}; (db.services || []).forEach(s => { if (s) nhomCua[Combo.norm(s.name || '')] = s.group || ''; });
  const map = {};
  (khNgay || Rep.khachTheoNgay(from, to)).forEach(([d, o]) => o.ds.forEach(x => {
    const thay = {};
    (x.dv.length ? x.dv : [Rep.CHUA_DV]).forEach(ten => { const k = Combo.norm(ten);
      if (thay[k]) return; thay[k] = 1;
      const r = map[k] || (map[k] = {k, ten, nhom: nhomCua[k] || '', khach: new Set(), luot: 0, ds: []});
      r.khach.add(x.cid); r.luot++; r.ds.push({ngay: d, c: x.c, moi: x.moi}); }); }));
  const cuoi = Combo.norm(Rep.CHUA_DV);
  return Object.values(map).map(r => Object.assign(r, {khach: r.khach.size}))
    .sort((a, b) => ((a.k === cuoi) - (b.k === cuoi)) || (b.khach - a.khach) || (b.luot - a.luot) || a.ten.localeCompare(b.ten, 'vi'));
};
Rep.theDichVu = (from, to, label, khNgay) => {
  const ds = Rep.khachTheoDV(from, to, khNgay);
  /* Dịch vụ chỉ có một khách thì bấm là tới thẳng; nhiều khách thì phải chọn người trước */
  const motKhach = r => r.khach === 1 && r.k !== Combo.norm(Rep.CHUA_DV) ? r.ds[0].c : null;
  const tong = new Set(); khNgay.forEach(([, o]) => o.ds.forEach(x => tong.add(x.cid)));
  return `<div class="card"><div class="card-h"><h2>Khách theo dịch vụ</h2>
    <span class="hint">${label} · ${tong.size} khách · bấm vào dịch vụ để mở trang dịch vụ của khách</span></div>
    ${ds.length ? `<div class="tbl-wrap"><table class="tbl" style="min-width:480px">
      <thead><tr><th>Dịch vụ</th><th>Nhóm</th><th class="r">Số khách</th><th class="r">Lượt</th></tr></thead>
      <tbody>${ds.map((r, i) => `<tr><td>${motKhach(r)
          ? Rep.nutDV(motKhach(r).id, r.ten)
          : `<button class="link-btn" style="font-size:inherit;text-align:left" title="Chọn khách" onclick="Rep.xemKhachDV('${from}','${to}',${i})">${h(r.ten)}</button>`}</td>
        <td class="sub-line">${h(r.nhom)}</td>
        <td class="r num" style="font-weight:700"><button class="link-btn num" style="font-size:inherit;font-weight:inherit;text-decoration:underline dotted"
          title="Xem tên khách" onclick="Rep.xemKhachDV('${from}','${to}',${i})">${r.khach}</button></td>
        <td class="r num">${r.luot}</td></tr>`).join('')}</tbody></table></div>
    <div class="card-b"><div class="combo-hint">Một khách làm nhiều dịch vụ thì được đếm ở từng dịch vụ,
      nên cộng cột này lại có thể nhiều hơn tổng số khách.</div></div>`
    : '<div class="card-b"><div class="sub-line">Không có khách nào trong kỳ.</div></div>'}</div>`;
};
Rep.xemKhachDV = (from, to, i) => {
  if (Perm.chan('baocaokhach', 'xem báo cáo số khách')) return;
  const r = Rep.khachTheoDV(from, to)[i]; if (!r) return;
  App.modal(h(r.ten), `
    <div class="note-block">${r.khach} khách · ${r.luot} lượt · bấm tên để mở trang dịch vụ của khách</div>
    <div class="tbl-wrap"><table><thead><tr><th>Ngày</th><th>Khách</th></tr></thead>
      <tbody>${r.ds.slice().reverse().map(x => `<tr><td class="num">${fmtD(x.ngay)}</td><td>${x.c
        ? `<b>${Rep.nutDV(x.c.id, r.ten, x.c.name)}</b>`
        : '<b>(khách đã xóa)</b>'}${x.moi ? ' <span class="pill ok">mới</span>' : ''}</td></tr>`).join('')}</tbody></table></div>
    <div class="form-actions"><button class="btn" onclick="App.closeModal()">Đóng</button></div>`);
};
Rep.theKhach = (from, to, label, motNgay, khNgay, coTien, ix = Rep.chiMucDV()) => `
  ${(() => {
    const bc = Rep.baoCaoKhach(from, to);
    if (!bc.length) return '';
    const T = k => bc.reduce((a, r) => a + r[k], 0);
    /* Ô có số thì bấm được → hộp ghi tên khách (Rep.xemKhachBC); d rỗng = dòng Tổng */
    const o = (n, dam, d, k) => `<td class="r num"${dam ? ' style="font-weight:700"' : ''}>${n && k
      ? `<button class="link-btn num" style="font-size:inherit;font-weight:inherit;text-decoration:underline dotted"
          title="Xem tên khách" onclick="Rep.xemKhachBC('${from}','${to}','${d}','${k}')">${n}</button>` : (n || '')}</td>`;
    const ng = Rep.nguonKhachMoi(from, to);
    return `
  <div class="card"><div class="card-h"><h2>Báo cáo khách hàng</h2>
    <span class="hint">${label} · ${T('tong')} lượt · ${T('moiTu') + T('moiGt')} khách mới · ${T('be')} em bé</span></div>
    <div class="tbl-wrap"><table class="tbl" style="min-width:700px">
      <thead><tr><th rowspan="2">Ngày</th><th class="r" rowspan="2">Tổng</th>
        <th class="r" colspan="2" style="text-align:center">Khách mới</th>
        <th class="r" colspan="2" style="text-align:center">Khách cũ</th>
        <th class="r" rowspan="2">Em bé</th>${coTien ? '<th class="r" rowspan="2">Tiền thu</th>' : ''}</tr>
      <tr><th class="r">Tự đến</th><th class="r">Giới thiệu</th>
          <th class="r">Có hẹn</th><th class="r">Không hẹn</th></tr></thead>
      <tbody>${bc.slice().reverse().map(r => `<tr>
        <td class="num">${fmtD(r.d)}</td>${o(r.tong, 1, r.d, 'tong')}
        ${['moiTu','moiGt','cuHen','cuKhong','be'].map(k => o(r[k], 0, r.d, k)).join('')}
        ${coTien ? `<td class="r num">${r.tien ? money(r.tien) : ''}</td>` : ''}</tr>`).join('')}
        <tr style="border-top:2px solid var(--line)"><td style="font-weight:700">Tổng</td>
        ${['tong','moiTu','moiGt','cuHen','cuKhong','be'].map(k => o(T(k), 1, '', k)).join('')}
        ${coTien ? `<td class="r num" style="font-weight:700">${money(T('tien'))}</td>` : ''}</tr>
      </tbody></table></div>
    <div class="card-b">
      <div class="sub-line" style="margin-bottom:6px"><b>Khách mới trong kỳ đến từ đâu</b></div>
      ${ng.length ? ng.map(([k, v]) => `<span class="pill" style="margin:0 6px 6px 0">${h(k)}: ${v}</span>`).join('')
                  : '<span class="sub-line">Không có khách mới trong kỳ.</span>'}
      <div class="combo-hint" style="margin-top:10px">
        <b>Em bé</b> = dưới ${Rep.TUOI_BE} tuổi tính tại ngày khám, lấy từ ô Ngày sinh — khách chưa điền ngày sinh thì không đếm.
        <b>Giới thiệu</b> = có ghi người giới thiệu, hoặc nguồn khách là "Người quen giới thiệu".<br>
        Sổ giấy tách khách cũ thành <b>tái khám</b> và <b>vấn đề khác</b>; phần mềm không có chỗ nào ghi ý định
        của khách nên <b>không tự tách được</b> — ở đây chỉ chia theo <b>có hẹn trước hay không</b>.
      </div></div></div>`;
  })()}
  ${Rep.theDichVu(from, to, label, khNgay)}
  <div class="card"><div class="card-h"><h2>Khách từng ngày</h2>
    <span class="hint">bấm tên để mở hồ sơ, bấm dịch vụ để mở trang dịch vụ${coTien ? ', số tiền đã trả' : ''}${motNgay ? '' : ' · bấm vào ngày để mở'}</span></div>
    <div class="card-b">${khNgay.length ? khNgay.slice().reverse().map(([d, o]) => `
      <details class="kh-ngay"${motNgay ? ' open' : ''} style="border-bottom:1px solid var(--line);padding:6px 0">
        <summary style="cursor:pointer;display:flex;gap:10px;flex-wrap:wrap;align-items:baseline">
          <b class="num">${fmtD(d)}</b>
          <span>${o.khach} khách${o.moi ? ' · <span class="pill ok">' + o.moi + ' mới</span>' : ''}</span>
          <span class="sub-line" data-tong-hinh="${d}">${Rep.chuHinh(Rep.demHinh(d, o, ix))}</span>
          <span class="spacer" style="flex:1"></span>${coTien ? `<b class="num">${money(o.tien)}</b>` : ''}</summary>
        <div class="tbl-wrap"><table style="min-width:560px"><thead><tr><th>Khách</th><th>Dịch vụ</th>${coTien ? '<th class="r">Đã trả</th>' : ''}</tr></thead>
        <tbody>${o.ds.map(x => `<tr><td>${x.c ? `<button class="link-btn" style="font-weight:700;font-size:inherit;text-align:left" title="Mở hồ sơ khách" onclick="Cust.moHoSo('${x.c.id}')">${h(x.c.name)}</button>` : '<b>(khách đã xóa)</b>'}${x.moi ? ' <span class="pill ok">mới</span>' : ''}
            ${x.c && x.c.code ? '<br><span class="sub-line num">' + h(x.c.code) + '</span>' : ''}</td>
          <td>${Rep.oDVHinh(x, d, coTien, ix)}</td>
          ${coTien ? `<td class="r num" style="font-weight:600">${x.tien ? money(x.tien) : '<span class="sub-line">0</span>'}</td>` : ''}</tr>`).join('')}
        </tbody></table></div></details>`).join('') : '<div class="sub-line">Không có khách nào trong kỳ.</div>'}
    </div></div>
`;
/* Màn Báo cáo của người chỉ được xem số khách: mở ra là hôm nay, chọn kỳ khác được */
Rep.manKhach = () => {
  Rep._inHet = '';
  if (!Perm.can('baocaokhach')) return `<div class="page-head"><h1>Báo cáo</h1></div>
    <div class="card"><div class="card-b"><div class="sub-line">Vai trò của bạn chưa được xem báo cáo. Cần thì nhờ Quản lý mở trong Phân quyền.</div></div></div>`;
  const rp = App.state.rp;
  if (!rp.daMoKhach) { rp.daMoKhach = true; rp.type = 'day'; rp.d = todayISO(); }
  const [from, to, label] = Rep.range(), khNgay = Rep.khachTheoNgay(from, to);
  const ky = new Set(); khNgay.forEach(([, o]) => o.ds.forEach(x => ky.add(x.cid)));
  const cong = k => khNgay.reduce((s, [, o]) => s + o[k], 0);
  return `<div class="page-head"><h1>Báo cáo khách</h1>
    <div class="sub">số khách đến và dịch vụ đã làm, không có doanh thu</div></div>
  ${Rep.thanhKy()}
  <div class="kpis">
    <div class="card kpi"><div class="k-label">Khách đến (${label})</div><div class="k-value num">${ky.size}</div><div class="k-note">${cong('khach')} lượt</div></div>
    <div class="card kpi"><div class="k-label">Khách mới</div><div class="k-value num">${cong('moi')}</div><div class="k-note">lần đầu tới phòng khám</div></div>
  </div>
  ${Rep.theKhach(from, to, label, rp.type === 'day', khNgay, false)}`;
};
SCREENS.reports = () => {
  if (!Rep.coTien()) return Rep.manKhach();
  const {type, y, m, q} = App.state.rp;
  const [from, to, label] = Rep.range();
  /* recs = mọi phiếu trong kỳ, kể cả phiếu đã hủy — bảng bên dưới vẫn phải hiện chúng,
     gạch ngang, để đối chiếu với sổ tiền. Nhưng mọi con số tiền thì tính trên recsCo:
     phiếu đã hủy không còn là doanh thu. */
  const recs = db.receipts.filter(r=>r.date>=from && r.date<=to);
  const recsCo = recs.filter(ptSong), soHuy = recs.length - recsCo.length;
  const tienHuy = recs.filter(r=>!ptSong(r)).reduce((s,r)=>s+r.amount,0);
  const total = recsCo.reduce((s,r)=>s+r.amount,0);
  const invCount = recsCo.filter(r=>typeof HD !== 'undefined' && HD.that(r.invoice)).length;
  const khNgay = Rep.khachTheoNgay(from, to);
  const khKy = new Set(); khNgay.forEach(([, o]) => o.ds.forEach(x => khKy.add(x.cid)));
  const newCust = khNgay.reduce((s, [, o]) => s + o.moi, 0);
  const luotKhach = khNgay.reduce((s, [, o]) => s + o.khach, 0);
  const debtTotal = db.customers.reduce((s,c)=>s+custDebt(c),0);
  const invValue = db.inventory.reduce((s,it)=>s+(it.buy||0)*it.stock,0);

  const byGroup = {}; recsCo.forEach(r=>byGroup[r.group||'Khác']=(byGroup[r.group||'Khác']||0)+r.amount);
  const gRows = Object.entries(byGroup).sort((a,b)=>b[1]-a[1]);
  const byDoc = {}; recsCo.forEach(r=>{ if(r.doctorId) byDoc[r.doctorId]=(byDoc[r.doctorId]||0)+r.amount; });
  const byMethod = {}; recsCo.forEach(r=>byMethod[r.method]=(byMethod[r.method]||0)+r.amount);

  // Lương ước tính trong kỳ (số tháng trong kỳ × quỹ lương hiện tại)
  /* Kỳ theo ngày hoặc theo khoảng thì quy ra số tháng cho đúng — để nguyên 12 như
     trước là một ngày cũng gánh quỹ lương cả năm, tỷ suất thành vô nghĩa. */
  const soNgayKy = Math.max(1, Math.round((new Date(to+'T00:00') - new Date(from+'T00:00')) / 864e5) + 1);
  const months = type==='month'?1:type==='quarter'?3:type==='year'?12:(soNgayKy/30.44);
  const M = monthOf(todayISO());
  /* Chỉ tính khi người xem có quyền xem lương — lễ tân mở trang này thì khỏi phải
     chạy cả vòng tính hoa hồng cho con số không bao giờ được hiện. */
  const payroll = Perm.can('luong')
    ? db.staff.filter(st => !laDemo(st)).reduce((s,st)=>s + (st.active===false ? 0 : (st.base||0)) + HR.commissionOf(st,M) + HR.bonusOf(st.id,M) - HR.penaltyOf(st.id,M),0) : 0;

  const mm = Array.from({length:12},(_,i)=>i+1);
  const motNgay = type === 'day';
  const oNgay = 'padding:8px 10px;border:1px solid var(--line);border-radius:8px;background:var(--surface);color:var(--ink);font:inherit';
  /* Bảng từng phiếu thu — đây mới là thứ đối chiếu được với sổ tiền ngoài quầy:
     từng tờ một, ai thu, thu cho ai, bao nhiêu. */
  const phieuRows = recs.slice().sort((a,b) => (a.date+a.no) < (b.date+b.no) ? -1 : 1).map(r => {
    const kh = custById(r.customerId);
    const nguoi = staffById(r.staffId) || staffById(r.doctorId);
    const huy = !ptSong(r);
    return `<tr${huy ? ' style="opacity:.55;text-decoration:line-through"' : ''}><td class="num">${fmtD(r.date)}<br><span class="sub-line num">${h(r.no||'—')}</span></td>
      <td><b>${h(kh ? kh.name : '(khách đã xóa)')}</b><br><span class="sub-line">${h(r.desc||'')}</span>${
        huy ? '<br><span class="pill danger" style="text-decoration:none">ĐÃ HỦY</span>' : ''}</td>
      <td>${h(r.group||'Khác')}</td>
      <td>${h(r.method||'')}${r.old ? '<br><span class="pill mutedp">sổ cũ</span>' : ''}</td>
      <td>${h(nguoi ? nguoi.name : '—')}</td>
      <td class="r num" style="font-weight:600">${money(r.amount)}</td></tr>`;
  }).join('') || '<tr><td colspan="6" class="sub-line">Không có phiếu thu nào trong kỳ.</td></tr>';
  const khTheo = Object.fromEntries(khNgay);
  const ngayRows = Rep.theoNgay(recsCo).map(([d, o]) =>
    `<tr><td class="num">${d === '(không có ngày)' ? '<span class="pill danger">thiếu ngày</span>' : fmtD(d)}</td>
      <td class="num">${khTheo[d] ? khTheo[d].khach : 0}</td>
      <td class="num">${khTheo[d] && khTheo[d].moi ? '<b>' + khTheo[d].moi + '</b>' : '0'}</td>
      <td class="num">${o.so}</td>
      <td class="r num" style="font-weight:600">${money(o.tien)}</td>
      <td class="r num">${o.cu ? '<span class="sub-line">' + money(o.cu) + '</span>' : ''}</td></tr>`).join('');
  const tienCu = recsCo.filter(r => r.old).reduce((s,r)=>s+r.amount, 0);

  return `
  <div class="page-head"><h1>Báo cáo</h1><span class="spacer"></span>
    <button class="btn" onclick="DTN.xem(App.state.rp.type==='day' ? (App.state.rp.d||todayISO()) : todayISO())">Báo cáo cuối ngày</button>
    <button class="btn" onclick="Rep.csv()">Xuất CSV (Excel)</button>
    <button class="btn primary" onclick="Rep.printReport()">${IC.print} In báo cáo</button>
    <div class="sub">dành cho kế toán — tổng hợp theo ngày, tháng, quý, năm từ sổ phiếu thu</div></div>
  ${Rep.thanhKy()}
  ${(() => {
    const S = {
      tongquan: `
  <div class="kpis">
    <div class="card kpi"><div class="k-label">Tổng doanh thu (${label})</div><div class="k-value num">${money(total)}</div><div class="k-note">${recsCo.length} phiếu thu${soHuy ? " · <span class=\"down\">" + soHuy + " phiếu đã hủy, không tính</span>" : ""}</div></div>
    <div class="card kpi"><div class="k-label">HĐĐT đã phát hành</div><div class="k-value num">${invCount}/${recsCo.length}</div><div class="k-note">${recsCo.length-invCount} phiếu chưa xuất hóa đơn</div></div>
    <div class="card kpi"><div class="k-label">Khách đến (${label})</div><div class="k-value num">${khKy.size}</div><div class="k-note">${luotKhach} lượt · <b>${newCust}</b> khách mới</div></div>
    <div class="card kpi" style="cursor:pointer" onclick="Rep.tab('congno')" title="Xem ai đang nợ"><div class="k-label">Công nợ hiện tại</div><div class="k-value num">${money(debtTotal)}</div><div class="k-note">${CongNo.ds().length} khách · <u>xem danh sách</u> · kho ${money(invValue)}</div></div>
  </div>
  <div class="grid-2">
      ${!Perm.can('luong') ? '' : `<div class="card"><div class="card-h"><h2>Chi phí nhân sự (ước tính kỳ)</h2></div>
      <div class="card-b">
        <div class="hbar"><div class="hb-top"><b>Quỹ lương ${
          type==='day'||type==='range' ? soNgayKy + ' ngày' : months + ' tháng'} (theo tháng hiện tại)</b><span class="num">${money(payroll*months)}</span></div></div>
        <div class="sub-line" style="margin-top:6px">Gồm lương cứng + hoa hồng + thưởng − phạt. BHXH doanh nghiệp đóng thêm ${money(db.staff.filter(st => !laDemo(st)).reduce((s,st)=>s+st.base*0.215,0)*months)}.</div>
      </div></div>`}
      <div class="card"><div class="card-h"><h2>Tỷ suất nhanh</h2></div>
      <div class="card-b hbars">
        ${!Perm.can('luong') ? '' : `<div class="hbar"><div class="hb-top"><b>Chi phí nhân sự / doanh thu</b><span class="num">${total?Math.round(payroll*months/total*100):0}%</span></div><div class="hb-track"><div class="hb-fill" style="width:${total?Math.min(100,Math.round(payroll*months/total*100)):0}%"></div></div></div>`}
        <div class="hbar"><div class="hb-top"><b>Phiếu thu đã có HĐĐT</b><span class="num">${recsCo.length?Math.round(invCount/recsCo.length*100):0}%</span></div><div class="hb-track"><div class="hb-fill" style="width:${recsCo.length?Math.round(invCount/recsCo.length*100):0}%"></div></div></div>
      </div></div>
  </div>`,
      doanhthu: `
  <div class="grid-2">
    <div class="col">
      <div class="card"><div class="card-h"><h2>Doanh thu theo nhóm dịch vụ</h2></div>
      <div class="tbl-wrap"><table><thead><tr><th>Nhóm</th><th class="r">Doanh thu</th><th class="r">Tỷ trọng</th></tr></thead>
      <tbody>${gRows.map(([g,v])=>`<tr><td><b>${h(g)}</b></td><td class="r num">${money(v)}</td><td class="r num">${total?Math.round(v/total*100):0}%</td></tr>`).join('')||'<tr><td colspan="3" class="sub-line">Không có dữ liệu trong kỳ.</td></tr>'}
      ${gRows.length?`<tr><td style="font-weight:700">Tổng</td><td class="r num" style="font-weight:700">${money(total)}</td><td class="r num">100%</td></tr>`:''}</tbody></table></div></div>
      <div class="card"><div class="card-h"><h2>Doanh thu theo bác sĩ</h2></div>
      <div class="tbl-wrap"><table><thead><tr><th>Bác sĩ</th><th class="r">Doanh thu</th></tr></thead>
      <tbody>${Object.entries(byDoc).sort((a,b)=>b[1]-a[1]).map(([id,v])=>`<tr><td><b>${h((staffById(id)||{}).name||'—')}</b></td><td class="r num">${money(v)}</td></tr>`).join('')||'<tr><td colspan="2" class="sub-line">Không có dữ liệu.</td></tr>'}</tbody></table></div></div>
    </div>
    <div class="col">
      <div class="card"><div class="card-h"><h2>Theo hình thức thanh toán</h2></div>
      <div class="tbl-wrap"><table><thead><tr><th>Hình thức</th><th class="r">Số tiền</th></tr></thead>
      <tbody>${Object.entries(byMethod).map(([k,v])=>`<tr><td>${h(k)}</td><td class="r num">${money(v)}</td></tr>`).join('')||'<tr><td colspan="2" class="sub-line">Không có dữ liệu.</td></tr>'}</tbody></table></div></div>
    </div>
  </div>
  ${(() => {
    const L = Rep.locDoanhThu(recsCo);
    const con = Rep.tongTien(L.conLai);
    const pct = n => total ? Math.round(n / total * 100) : 0;
    const o = (ten, rs, id) => { const t = Rep.tongTien(rs); return `<tr>
      <td><b>${h(ten)}</b></td>
      <td class="r num">${rs.length}</td>
      <td class="r num" style="font-weight:700">${money(t)}</td>
      <td class="r num">${pct(t)}%</td>
      <td>${rs.length ? `<button class="btn small" onclick="Rep.xemLoc('${id}','${from}','${to}')">Xem phiếu</button>` : ''}</td></tr>`; };
    return `
  <div class="card"><div class="card-h"><h2>Tách riêng chụp phim · niềng · implant</h2>
    <span class="hint">${label} · doanh thu còn lại ${money(con)}</span></div>
    <div class="tbl-wrap"><table style="min-width:560px">
      <thead><tr><th>Khoản</th><th class="r">Số phiếu</th><th class="r">Số tiền</th><th class="r">Tỷ lệ</th><th></th></tr></thead>
      <tbody>
        ${Rep.LOC.map(x => o(x.ten, L[x.id], x.id)).join('')}
        <tr style="border-top:2px solid var(--line)">
          <td><b>Doanh thu còn lại</b><br><span class="sub-line">đã trừ ba khoản trên</span></td>
          <td class="r num">${L.conLai.length}</td>
          <td class="r num" style="font-weight:700;color:var(--ok)">${money(con)}</td>
          <td class="r num">${pct(con)}%</td><td></td></tr>
        <tr><td>Tổng thu trong kỳ</td><td class="r num">${recsCo.length}</td>
          <td class="r num" style="font-weight:700">${money(total)}</td><td class="r num">100%</td><td></td></tr>
      </tbody></table></div>
    <div class="card-b"><div class="combo-hint">
      Bắt theo <b>nhóm dịch vụ</b> của phiếu, <b>và</b> theo chữ trong nội dung phiếu —
      vì phiếu nhập từ sổ cũ hầu hết nằm trong nhóm "Khác" nên chỉ xét nhóm là sót rất nhiều.
      Một phiếu chỉ đếm <b>một lần</b>, ưu tiên Implant → Niềng → Chụp phim; ca implant có chụp phim kèm
      tính vào implant.<br>
      Dò theo chữ thì không thể chính xác tuyệt đối với phiếu sổ cũ — bấm <b>Xem phiếu</b> để kiểm lại
      từng dòng trước khi đem con số đi báo cáo.</div></div></div>`;
  })()}
  ${ngayRows && !motNgay ? `<div class="card"><div class="card-h"><h2>Doanh thu từng ngày</h2>
    <span class="hint">dò xem ngày nào lệch so với sổ tiền</span></div>
    <div class="tbl-wrap"><table><thead><tr><th>Ngày</th><th>Lượt khách</th><th>Khách mới</th><th>Số phiếu</th><th class="r">Doanh thu</th><th class="r">trong đó sổ cũ</th></tr></thead>
    <tbody>${ngayRows}
      <tr><td style="font-weight:700">Tổng</td><td class="num" style="font-weight:700">${luotKhach}</td>
        <td class="num" style="font-weight:700">${newCust}</td><td class="num" style="font-weight:700">${recsCo.length}</td>
        <td class="r num" style="font-weight:700">${money(total)}</td>
        <td class="r num">${tienCu?money(tienCu):''}</td></tr></tbody></table></div></div>` : ''}
`,
      khach: Rep.theKhach(from, to, label, motNgay, khNgay, true),
      congno: `
  <div class="card" id="theCongNo"><div class="card-h"><h2>Khách đang nợ</h2>
    <span class="hint">tính đến hôm nay, không theo kỳ báo cáo · khách đã trả mà còn ghi nợ thì bấm Trả đủ</span></div>
    <div class="card-b">${CongNo.bang()}</div></div>
`,
      phieu: `
  <div class="card"><div class="card-h"><h2>Phiếu thu trong kỳ</h2>
    <span class="hint">đối chiếu từng tờ với sổ tiền ngoài quầy</span></div>
    <div class="tbl-wrap"><table style="min-width:760px">
    <thead><tr><th>Ngày / Số</th><th>Khách · nội dung</th><th>Nhóm</th><th>Hình thức</th><th>Người thu</th><th class="r">Số tiền</th></tr></thead>
    <tbody>${phieuRows}
      ${recsCo.length?`<tr><td colspan="5" style="font-weight:700">Tổng ${recsCo.length} phiếu còn hiệu lực</td>
        <td class="r num" style="font-weight:700">${money(total)}</td></tr>`:''}
      ${soHuy?`<tr><td colspan="5" class="sub-line">${soHuy} phiếu đã hủy (không cộng vào doanh thu)</td>
        <td class="r num sub-line">${money(tienHuy)}</td></tr>`:''}</tbody></table></div>
    ${tienCu?`<div class="note-block" style="margin:12px">Trong đó <b>${money(tienCu)}</b> là phiếu thu nhập từ <b>sổ giấy cũ</b>
      (đánh dấu "sổ cũ") — tiền này đã thu từ trước khi dùng phần mềm. Nếu sổ tiền của phòng khám
      không tính lại khoản đó thì hai bên lệch nhau đúng con số này.</div>`:''}</div>
`,
    };
    const TABS = [['tongquan','Tổng quan'],['doanhthu','Doanh thu'],['khach','Khách hàng'],['congno','Công nợ'],['phieu','Phiếu thu']];
    const tab = S[App.state.rpTab] !== undefined ? App.state.rpTab : 'tongquan';
    Rep._inHet = TABS.map(([k]) => S[k]).join('');
    return `<div class="subtabs mb">${TABS.map(([k, l]) => `<button class="subtab${k === tab ? ' active' : ''}" onclick="Rep.tab('${k}')">${l}</button>`).join('')}</div>
  <div id="reportBody">${S[tab]}</div>`;
  })()}`;
};

/* Kho báo ngược lên khi cả IndexedDB lẫn localStorage đều không ghi được */
if (typeof Kho !== 'undefined') Kho.khiDay = () => {
  if (App._daBaoDay) return;
  App._daBaoDay = true;
  setTimeout(() => App.modal('KHÔNG LƯU ĐƯỢC DỮ LIỆU', `
    <div class="note-block warn-block"><b>Máy này không ghi xuống được.</b>
      Những gì vừa nhập chỉ đang nằm trong bộ nhớ tạm — tải lại trang là mất.</div>
    <div class="note-block">Làm ngay theo thứ tự:<br>
      1. Bấm nút <b>⟳ đồng bộ</b> trên thanh đầu để đẩy dữ liệu lên đám mây.<br>
      2. Bấm nút <b>⬇ sao lưu</b> để tải một bản về máy.<br>
      3. Rồi mới tải lại trang.</div>
    <div class="form-actions"><button class="btn primary" onclick="App.closeModal()">Đã hiểu</button></div>`), 50);
};

/* ================= Khởi động ================= */
/* Đọc kho xong mới vẽ màn hình. Trước đây load() chạy đồng bộ ngay khi nạp script;
   IndexedDB đọc bất đồng bộ nên phải chờ — không chờ thì màn đầu tiên vẽ bằng dữ
   liệu rỗng rồi save() ghi đè lên hồ sơ thật. */
const daNapKho = load();
/* Tên, địa chỉ trên thanh đầu và tiêu đề cửa sổ viết sẵn trong index.html cho Thời
   Đại. Ghi đè lại theo hồ sơ cơ sở lúc mở app, để HAI CHI NHÁNH DÙNG CHUNG ĐÚNG MỘT
   index.html — khỏi phải nhớ sửa hai tệp mỗi lần đổi gì. Nút CĐHA chỉ hiện ở cơ sở
   có phòng chẩn đoán hình ảnh. */
function veThanhDau(){
  const cl = (typeof db === 'object' && db && db.clinic) || {};
  const ten = cl.name || CFG('name', ''), diaChi = cl.addr || CFG('addr', '');
  /* Địa chỉ và số điện thoại ghi đủ ngay trên thanh đầu: khách gọi tới hỏi "chỗ mình
     ở đâu, số nào" thì lễ tân đọc ngay, khỏi mở Cài đặt. */
  const dt = [cl.phone, cl.phone2].filter(Boolean).join(' · ');
  const o = document.getElementById('tenCoSo');
  if (o && ten) o.innerHTML = '<b></b><small></small>',
    o.querySelector('b').textContent = ten,
    o.querySelector('small').textContent = diaChi + (dt ? '  ·  ĐT: ' + dt : '');
  if (ten) document.title = ten + ' — Quản lý phòng khám';
  const nut = document.getElementById('nutCDHA');
  if (nut && !CFG('coCDHA', true)) nut.style.display = 'none';
}

/* Màn hình khi chờ đọc kho quá lâu. Giấu các nút trên thanh đầu (sao lưu, phục hồi,
   đồng bộ, tài khoản) vì chúng đều cần dữ liệu đã nạp. */
function veThuLai(){
  const nut = document.querySelector('.topbar-right');
  if (nut) nut.style.display = 'none';
  $('#mainArea').innerHTML = `<div class="card" role="alert" style="max-width:520px;margin:32px auto;padding:24px">
    <h2 style="margin:0 0 12px">Chưa mở được dữ liệu trên máy này</h2>
    <p style="margin:0 0 8px">App đã chờ ${Math.round(Kho.CHO_TOI_DA / 1000)} giây mà chưa đọc được. App đang dừng, không ghi và không đồng bộ gì.</p>
    <p style="margin:0 0 8px">Đóng các tab hoặc cửa sổ khác đang mở app này, rồi bấm Thử lại. Vẫn vậy thì đóng hẳn trình duyệt và mở lại.</p>
    <p style="margin:0 0 16px"><b>Đừng xoá lịch sử hay dữ liệu trình duyệt</b>, hồ sơ chưa đồng bộ sẽ mất.</p>
    <button class="btn primary" onclick="location.reload()">Thử lại</button></div>`;
}

document.addEventListener('DOMContentLoaded', async () => {
  /* CHỜ đọc kho xong. Không chờ thì mọi thứ bên dưới chạy trên db rỗng: màn hình vẽ
     trắng, Vet.chup() chụp bản rỗng làm mốc, Sync đẩy bản rỗng lên đám mây. */
  try { await daNapKho; } catch(e){}
  veThanhDau();
  /* Dừng hẳn ở đây: mọi thứ bên dưới (đồng bộ, tự động, vẽ màn hình) đều cần db */
  if (Kho.quaGio) { veThuLai(); return; }
  $('#restoreFile').addEventListener('change', ev => {
    const f = ev.target.files[0]; if (!f) return;
    if (!confirm('Phục hồi từ file "' + f.name + '"? Dữ liệu hiện tại trên máy sẽ bị THAY THẾ toàn bộ.')) { ev.target.value=''; return; }
    const rd = new FileReader();
    rd.onload = () => {
      if (typeof Sync !== 'undefined' && Sync.busy) { App.toast('Đang đồng bộ — đợi vài giây rồi bấm Phục hồi lại'); ev.target.value=''; return; }
      try {
        const d = JSON.parse(rd.result); if (!d.customers) throw 0;
        /* Phục hồi là thay cả kho, không phải người dùng sửa từng bản ghi. Để nguyên
           thì bản chụp cũ so với bản vừa nạp sẽ đẻ ra hàng nghìn dòng "xóa" và "thêm"
           vô nghĩa, lại kèm bản sao, đủ làm đầy kho. Ngưng ghi vết, chụp lại từ đầu,
           rồi ghi đúng một dòng. */
        if (typeof Vet !== 'undefined') Vet.ngung();
        db = d;
        /* Đóng dấu giờ NẠP cho mọi bản ghi và dấu xóa — xem Sync.phucHoi */
        if (typeof Sync !== 'undefined') Sync.phucHoi();
        try { save(); } finally { if (typeof Vet !== 'undefined') Vet.chay(); }
        if (typeof Vet !== 'undefined')
          Vet.ghi('khoiphuc', 'Phục hồi toàn bộ dữ liệu từ file "' + f.name + '" — ' +
            (d.customers || []).length + ' hồ sơ khách hàng');
        App.render(); App.toast('Đã phục hồi dữ liệu ✓');
      } catch(e){ App.toast('File không hợp lệ'); }
      ev.target.value='';
    };
    rd.readAsText(f);
  });
  /* Trước đây bấm ra nền ngoài là đóng khung nhập liệu — gõ hồ sơ nửa chừng lỡ tay
     bấm hụt một cái là mất sạch, không hỏi han gì. Nay phải bấm nút Hủy hoặc dấu ✕
     mới đóng. Giữ lại sự kiện để nuốt cú bấm, khỏi lọt xuống trang phía dưới. */
  $('#modalBack').addEventListener('click', ev => { if (ev.target.id === 'modalBack') ev.stopPropagation(); });
  Sync.snapshot();
  /* Mở từ liên kết mời hoặc mã QR chấm công → tự lưu cấu hình rồi mời đăng nhập */
  const invited = Att.applyInvite();
  App.render();
  if (invited) {
    App.toast('Đã nối vào phòng khám ✓ — hãy đăng nhập');
    if (!Cloud.loggedIn()) Att.loginForm();
  }
  /* Có kết nối sẵn thì lặng lẽ đồng bộ khi mở app */
  /* Lấy mốc so sánh NGAY BÂY GIỜ, sau khi migrate() đã chuẩn hóa xong dữ liệu.
     Lấy muộn hơn thì hoặc là mất thay đổi gõ trước lần đồng bộ đầu, hoặc là cả kho bị
     đóng dấu thời gian mới rồi đè lên dấu xóa của máy khác. */
  if (typeof Sync !== 'undefined' && Sync.moBaiDau) { try { Sync.moBaiDau(); } catch(e){} }
  if (Cloud.configured() && Cloud.loggedIn()) setTimeout(() => { Sync.run(true).then(() => Att.sync())
    /* Đơn thuốc lần trước gửi rớt mạng thì gửi lại — sau đồng bộ để không bỏ sót đơn máy khác kê */
    .then(() => { if (typeof DT !== 'undefined') DT.tuGuiLai(); }); }, 800);
  window.addEventListener('online', () => { if (typeof DT !== 'undefined') setTimeout(() => DT.tuGuiLai(), 5000); });
  /* Từ nay máy nào nhập gì thì máy khác thấy trong vòng một phút, khỏi bấm nút ⟳ */
  if (typeof Sync !== 'undefined') Sync.khoiDongTuDong();
  /* Báo khi có người khác đang mở cùng hồ sơ khách (sync.js) */
  if (typeof DangSua !== 'undefined') DangSua.khoiDong();
  /* Sao lưu: đọc trạng thái để vẽ đúng ô trong Cài đặt, rồi chụp bản của ngày hôm
     nay nếu chưa có. Để chậm một nhịp cho màn hình hiện ra trước. */
  setTimeout(() => {
    SL.docTT().then(() => { if (App.cur === 'settings') App.render(); })
      .then(() => SL.tuDong());
  }, 2500);
  /* Canh giờ và canh máy bỏ không */
  KG.khoiDong();
  MatKhau.khoiDong();
  /* Việc lặp theo lịch: sinh bản của hôm nay nếu chưa có, rồi nhắc báo cáo cuối ngày */
  setTimeout(() => {
    try { CV.sinhHomNay(); CV.nhacCuoiNgay(); App.render(); } catch(e){}
  }, 1200);
  /* Dữ liệu trên máy đang mã hóa: thử mở bằng khóa còn trong tab, không được thì hỏi */
  if (App.choMoKhoa) {
    Mahoa.tuMo().then(ok => {
      App.choMoKhoa = !ok;
      if (!ok) { Mahoa.manHinhMo(); return; }
      if (typeof Vet !== 'undefined') Vet.chup();
      Sync.snapshot();
      App.render();
    });
  }
});
