/* Kết nối cơ sở dữ liệu chung (Supabase) qua REST — không cần thư viện ngoài.
   Chưa cấu hình thì app vẫn chạy bình thường, dữ liệu lưu trên máy như cũ. */
'use strict';
const Cloud = {
  CFG_KEY: 'nkhb_cloud',
  cfg: null,          /* {url, key} */
  session: null,      /* {access_token, refresh_token, expires_at, email} */

  /* ---------- Cấu hình & phiên đăng nhập ---------- */
  load(){
    try { this.cfg = JSON.parse(localStorage.getItem(this.CFG_KEY) || 'null'); } catch(e){ this.cfg = null; }
    /* Chưa nối tay thì dùng cấu hình phòng khám nhúng sẵn trong config.js (nếu có),
       để mở link gốc trên máy mới là ra thẳng ô đăng nhập, khỏi cần liên kết mời. */
    if ((!this.cfg || !this.cfg.url) && typeof CLINIC_CFG !== 'undefined' && CLINIC_CFG && CLINIC_CFG.u && CLINIC_CFG.k) {
      this.cfg = {url: String(CLINIC_CFG.u).replace(/\/+$/, ''), key: String(CLINIC_CFG.k).trim()};
    }
    /* Phiên đăng nhập để trong sessionStorage chứ không phải localStorage: ĐÓNG app
       là mất phiên, mở lại phải đăng nhập. localStorage thì sống hàng tháng — máy ở
       quầy lễ tân ai ngồi vào cũng mở thẳng được hồ sơ bệnh nhân.
       Tải lại trang (F5) vẫn giữ nguyên phiên, chỉ đóng hẳn mới mất. */
    try { this.session = JSON.parse(sessionStorage.getItem(this.CFG_KEY + '_ss') || 'null'); } catch(e){ this.session = null; }
    /* Dọn phiên cũ bản trước còn sót lại trong localStorage, không thì người đang
       đăng nhập sẵn sẽ ở lại mãi và cài đặt này coi như không có tác dụng. */
    try { localStorage.removeItem(this.CFG_KEY + '_ss'); } catch(e){}
  },
  /* Dọn URL người dùng dán: bỏ khoảng trắng, bỏ dấu / cuối,
     và tự nhận ra khi dán nhầm link trang quản trị Supabase */
  cleanUrl(raw){
    let u = String(raw || '').trim().replace(/\s+/g, '');
    const dash = u.match(/supabase\.com\/dashboard\/project\/([a-z0-9]{15,})/i);
    if (dash) return 'https://' + dash[1] + '.supabase.co';
    if (/^[a-z0-9]{15,}$/i.test(u)) return 'https://' + u + '.supabase.co';   /* dán mỗi mã dự án */
    if (!/^https?:\/\//i.test(u)) u = 'https://' + u;
    return u.replace(/\/+$/, '');
  },
  saveCfg(url, key){
    this.cfg = {url: this.cleanUrl(url), key: String(key || '').trim().replace(/\s+/g, '')};
    localStorage.setItem(this.CFG_KEY, JSON.stringify(this.cfg));
  },
  saveSession(s){
    this.session = s;
    /* sessionStorage có thể ném lỗi ở chế độ ẩn danh — hỏng chỗ này mà chặn đăng nhập
       thì tệ hơn nhiều so với việc phiên không được ghi nhớ. */
    try {
      if (s) sessionStorage.setItem(this.CFG_KEY + '_ss', JSON.stringify(s));
      else {
        sessionStorage.removeItem(this.CFG_KEY + '_ss');
        /* Đăng xuất thì bỏ luôn trạng thái khóa màn hình (khoagio.js), không thì
           đăng nhập lại cùng tài khoản vẫn bị khóa ngay */
        sessionStorage.removeItem(this.CFG_KEY + '_kg');
      }
    } catch(e){}
  },
  configured(){ return !!(this.cfg && this.cfg.url && this.cfg.key); },
  loggedIn(){ return !!(this.session && this.session.access_token); },
  who(){ return this.session ? this.session.email : ''; },

  /* ---------- Gọi API ---------- */
  async req(path, opts){
    if (!this.configured()) throw new Error('Chưa cấu hình kết nối đám mây');
    opts = opts || {};
    const headers = Object.assign({
      'apikey': this.cfg.key,
      'Content-Type': 'application/json',
    }, opts.headers || {});
    if (this.session && this.session.access_token && !headers.Authorization)
      headers.Authorization = 'Bearer ' + this.session.access_token;
    const ctrl = new AbortController();
    const to = setTimeout(() => ctrl.abort(), opts.timeout || 15000);
    try {
      const r = await fetch(this.cfg.url + path, {
        method: opts.method || 'GET', headers,
        body: opts.body ? JSON.stringify(opts.body) : undefined,
        signal: ctrl.signal,
      });
      const txt = await r.text();
      let data = null;
      try { data = txt ? JSON.parse(txt) : null; } catch(e){ data = txt; }
      if (!r.ok) {
        const msg = (data && (data.msg || data.message || data.error_description || data.error)) || ('Lỗi ' + r.status);
        throw new Error(msg);
      }
      return data;
    } finally { clearTimeout(to); }
  },

  /* ---------- Đăng nhập ---------- */
  async login(email, password){
    const d = await this.req('/auth/v1/token?grant_type=password', {
      method: 'POST', headers: {Authorization: 'Bearer ' + this.cfg.key},
      body: {email: String(email).trim(), password},
    });
    try { sessionStorage.removeItem(this.CFG_KEY + '_kg'); } catch(e){}
    this.saveSession({
      access_token: d.access_token, refresh_token: d.refresh_token,
      expires_at: Date.now() + (d.expires_in || 3600) * 1000,
      email: (d.user && d.user.email) || email,
    });
    return this.session;
  },
  async refresh(){
    if (!this.session || !this.session.refresh_token) return false;
    try {
      const d = await this.req('/auth/v1/token?grant_type=refresh_token', {
        method: 'POST', headers: {Authorization: 'Bearer ' + this.cfg.key},
        body: {refresh_token: this.session.refresh_token},
      });
      this.saveSession({
        access_token: d.access_token, refresh_token: d.refresh_token,
        expires_at: Date.now() + (d.expires_in || 3600) * 1000,
        email: (d.user && d.user.email) || this.session.email,
      });
      return true;
    } catch(e){ this.saveSession(null); return false; }
  },
  /* Gọi API có tự gia hạn phiên khi hết hạn */
  async auth(path, opts){
    if (this.session && this.session.expires_at && Date.now() > this.session.expires_at - 60000) await this.refresh();
    try { return await this.req(path, opts); }
    catch(e){
      if (/JWT|token|401|expired/i.test(e.message) && await this.refresh()) return await this.req(path, opts);
      throw e;
    }
  },
  logout(){ this.saveSession(null); },

  /* ---------- Nhân viên ---------- */
  async pushStaff(list){
    if (!list.length) return;
    await this.auth('/rest/v1/staff?on_conflict=id', {
      method: 'POST', headers: {Prefer: 'resolution=merge-duplicates'},
      body: list.map(s => ({id: s.id, name: s.name, role: s.role, active: true})),
    });
  },
  async pullStaff(){ return await this.auth('/rest/v1/staff?select=*') || []; },

  /* ---------- Chấm công ---------- */
  async pushAtt(rows){
    if (!rows.length) return;
    await this.auth('/rest/v1/attendance?on_conflict=staff_id,date', {
      method: 'POST', headers: {Prefer: 'resolution=merge-duplicates'},
      body: rows.map(r => ({
        staff_id: r.staffId, date: r.date, in_at: r.inAt || null, out_at: r.outAt || null,
        /* Bảng attendance không có cột cho giờ chờ duyệt (v247). Cột ip xưa nay bỏ trống,
           nên mượn nó chở danh sách chờ duyệt dạng "cho:[...]" — khỏi phải sửa bảng ở
           cả hai Supabase. Bản app cũ đọc về rồi đẩy lên nguyên chuỗi nên không làm mất. */
        net: r.net || 'unknown', via_qr: !!r.viaQR, note: r.note || null,
        ip: (r.cho && r.cho.length) ? 'cho:' + JSON.stringify(r.cho)
          : ((r.ip && !String(r.ip).startsWith('cho:')) ? r.ip : null),
        updated_at: new Date().toISOString(),
      })),
    });
  },
  async pullAtt(fromDate){
    const q = fromDate ? '&date=gte.' + fromDate : '';
    const rows = await this.auth('/rest/v1/attendance?select=*' + q + '&order=date.desc') || [];
    return rows.map(r => {
      const o = {id: r.id, staffId: r.staff_id, date: r.date, inAt: r.in_at || '', outAt: r.out_at || '',
        net: r.net || 'unknown', ip: r.ip || '', viaQR: !!r.via_qr, note: r.note || ''};
      if (String(o.ip).startsWith('cho:')) {
        try { const c = JSON.parse(o.ip.slice(4)); if (Array.isArray(c) && c.length) o.cho = c; } catch(e){}
        o.ip = '';
      }
      return o;
    });
  },

  /* ---------- Cài đặt chung ---------- */
  async pushSetting(key, value){
    await this.auth('/rest/v1/settings?on_conflict=key', {
      method: 'POST', headers: {Prefer: 'resolution=merge-duplicates'},
      body: [{key, value: String(value == null ? '' : value), updated_at: new Date().toISOString()}],
    });
  },
  async pullSettings(){
    const rows = await this.auth('/rest/v1/settings?select=*') || [];
    const o = {}; rows.forEach(r => o[r.key] = r.value); return o;
  },

  /* Tự đổi mật khẩu của chính mình (cần đang đăng nhập) */
  async changePassword(newPass){
    return await this.auth('/auth/v1/user', {method: 'PUT', body: {password: newPass}});
  },

  /* ---------- Tạo tài khoản cho nhân viên ---------- */
  async signup(email, password){
    return await this.req('/auth/v1/signup', {
      method: 'POST', headers: {Authorization: 'Bearer ' + this.cfg.key},
      body: {email: String(email).trim(), password},
    });
  },

  /* ---------- Kiểm tra kết nối ----------
     Dùng /auth/v1/health: điểm cuối ổn định, chỉ cần khoá đúng là trả về 200,
     không phụ thuộc đã tạo bảng hay chưa. */
  async test(){
    if (!/^https:\/\/[a-z0-9-]+\.supabase\./i.test(this.cfg.url))
      throw new Error('Project URL phải có dạng https://xxxxxxxx.supabase.co — bạn đang dán: ' + this.cfg.url);
    if (this.cfg.key.length < 30)
      throw new Error('Khoá quá ngắn, có vẻ dán thiếu. Bấm nút Copy cạnh dòng "anon public" rồi dán lại.');
    try {
      await this.req('/auth/v1/health', {headers: {Authorization: 'Bearer ' + this.cfg.key}});
      return true;
    } catch(e){
      if (/No API key|Invalid API key|JWT/i.test(e.message))
        throw new Error('Khoá không đúng. Nhớ dùng khoá "anon public", không phải service_role.');
      if (/Failed to fetch|NetworkError|aborted/i.test(e.message))
        throw new Error('Không ra được máy chủ — kiểm tra mạng, hoặc Project URL gõ sai.');
      throw e;
    }
  },
  /* Chẩn đoán từng phần: cấu hình → bảng → đăng nhập */
  async diagnose(){
    const r = {cfg:false, reach:false, tables:{}, login:false, msg:''};
    if (!this.configured()) { r.msg = 'Chưa dán Project URL và anon key'; return r; }
    r.cfg = true;
    r.url = this.cfg.url;
    try { await this.test(); r.reach = true; }
    catch(e){ r.msg = e.message; return r; }
    for (const t of ['staff','attendance','settings']) {
      /* Chỉ cần biết bảng có tồn tại hay không — không dùng select=count vì PostgREST
         hiểu đó là tên cột và báo "does not exist", gây báo nhầm là thiếu bảng. */
      /* Dò bằng đúng danh tính mà app dùng: đã đăng nhập thì dùng phiên đăng nhập,
         chưa thì dùng khóa ẩn danh. Trước đây luôn ép dùng khóa ẩn danh nên bảng nào
         chỉ cho người đã đăng nhập đọc sẽ bị báo nhầm là "chưa có". */
      try {
        if (this.loggedIn()) await this.auth('/rest/v1/' + t + '?limit=1');
        else await this.req('/rest/v1/' + t + '?limit=1', {headers:{Authorization:'Bearer '+this.cfg.key}});
        r.tables[t] = true;
      }
      catch(e){
        const m = e.message || '';
        r.errs = r.errs || {};
        r.errs[t] = m;                       /* giữ nguyên văn để hiện ra cho dễ chẩn đoán */
        if (/schema cache|Could not find the table/i.test(m)) r.tables[t] = 'cache';
        else if (/relation .* does not exist|404/i.test(m)) r.tables[t] = 'missing';
        else r.tables[t] = 'locked';
      }
    }
    r.login = this.loggedIn();
    return r;
  },
};
Cloud.load();
