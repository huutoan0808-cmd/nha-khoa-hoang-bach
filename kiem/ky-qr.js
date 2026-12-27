/* Ký trên điện thoại qua mã QR: cả vòng với máy chủ giả. Chạy: node kiem/ky-qr.js */
const {ctx,O,pt,kiem,xong}=require('./chung-ky')(),{Ky,App,layDb}=ctx;
const NET='data:image/png;base64,iVBORw0KGgo=';
let bang={},loi='',goi=[];
ctx.Cloud.cfg={key:'anon'};
ctx.Cloud.auth=async(u,o={})=>{goi.push([o.method||'GET',u,o.body]);if(loi)throw new Error(loi);
  if(o.method==='POST'){bang[o.body.ma]={...o.body,net:null};return null;}
  const m=(u.match(/ma=eq\.([0-9a-f]+)/)||[])[1];
  if(o.method==='DELETE'){if(m&&bang[m]&&(!/net=is\.null/.test(u)||!bang[m].net))delete bang[m];return null;}
  return m&&bang[m]?[bang[m]]:[];};
let moi=null;App.modal=(t,b)=>{moi={t,b};const m=(b.match(/data-ma="(\w+)"/)||[])[1];
  if(m){O.kyQR=pt();O.kyQR.dataset.ma=m;O.kyQRTT=pt();}else{delete O.kyQR;delete O.kyQRTT;}};
App.closeModal=()=>{moi=null;delete O.kyQR;delete O.kyQRTT;};O.modalBack=pt();
const db=layDb(),kh=()=>({id:'a',name:'Khách Thử',code:'KH1',record:{}});
const moiHoSo=()=>{db.customers=[kh(),{id:'b',name:'Khác',code:'KH2',record:{}}];
  db.episodes=[{id:'ea',customerId:'a',ten:'Đợt',tuNgay:'2026-12-01',phieu:{camket:{_at:1,noiDung:'đồng ý'}}}];
  App.state.custSel='a';App.state.dotSel='ea';bang={};goi=[];ctx.bao='';Ky.phien=null;App.closeModal();};
const ck=()=>db.episodes[0].phieu.camket.chuKy||[];
(async()=>{
  moiHoSo();await Ky.formQR('camket');let p=Ky.phien,ma=p&&p.ma;
  kiem('tạo được mã 48 ký tự',/^[0-9a-f]{48}$/.test(ma||''),moi);
  kiem('đường dẫn trong QR chỉ có mã',moi.b.includes('[QR https://x/app/#ky='+ma+']'));
  kiem('gửi lên có nội dung giấy',bang[ma]&&bang[ma].noidung.length>100);
  await Ky.nhip(p);kiem('chưa ký thì chờ tiếp',!p.xong&&!!bang[ma]&&!ck().length);
  Object.assign(bang[ma],{net:NET,nguoi:'Trần B (cha)',may:'iPhone',ky_luc:'2026-12-28T01:00:00Z'});
  App.state.custSel='b';await Ky.nhip(p);
  kiem('chữ ký vào đúng khách dù đã chuyển sang khách khác',ck().length===1&&ck()[0].cach==='dienthoai'&&ck()[0].ten==='Trần B (cha)',ck());
  kiem('chữ ký khớp nội dung',Ky.nguyenVen(db.episodes[0].phieu.camket)===true);
  kiem('nhận xong xóa trên máy chủ',!bang[ma]);
  await Ky.nhip(p);kiem('không nhận hai lần',ck().length===1);

  moiHoSo();await Ky.formQR('camket');p=Ky.phien;bang[p.ma].net=NET;db.episodes[0].phieu.camket.noiDung='khác';await Ky.nhip(p);
  kiem('phiếu bị sửa giữa chừng thì từ chối',!ck().length&&/bị sửa/.test(ctx.bao),ctx.bao);
  moiHoSo();await Ky.formQR('camket');p=Ky.phien;bang[p.ma].net='data:image/png;base64,x" onerror="alert(1)';await Ky.nhip(p);
  kiem('nét ký dạng lạ bị từ chối',!ck().length&&/đúng dạng/.test(ctx.bao));
  moiHoSo();await Ky.formQR('camket');p=Ky.phien;App.closeModal();await Ky.nhip(p);
  kiem('đóng hộp thì mã bị hủy',!bang[p.ma]&&p.xong);
  moiHoSo();await Ky.formQR('camket');p=Ky.phien;bang[p.ma].net=NET;App.closeModal();await Ky.nhip(p);
  kiem('khách kịp ký lúc vừa đóng hộp thì vẫn nhận',ck().length===1);
  moiHoSo();delete db.episodes[0].phieu.camket._at;await Ky.formQR('camket');
  kiem('phiếu chưa lập thì không tạo mã',!goi.length&&/chưa lập/.test(ctx.bao));
  moiHoSo();loi='relation "public.kyqr" does not exist';await Ky.formQR('camket');loi='';
  kiem('máy chủ chưa có bảng thì chỉ cách bật',/Bật ký/.test(moi.t)&&/create table if not exists kyqr/.test(moi.b));
  const fs=require('fs'),sq=fs.readFileSync(__dirname+'/../supabase-go-quao.sql','utf8').replace(/\r/g,'');
  kiem('SQL trong app khớp tệp dựng chi nhánh mới',sq.includes(Ky.SQL.trim().replace(/\r/g,'')));

  /* phía điện thoại */
  O.mainArea=pt();O.kyKhach=pt();let tra=[{tieu:'Giấy <i>',ten:'A"B',noidung:'<p>nd</p>'}],gui=null;
  ctx.Cloud.req=async(u,o)=>{gui=[u,o];return tra;};O.kyGiay=pt();O.kyLoi=pt();O.kyGui=pt();O.kyTen=pt();
  await Ky.veTrangKhach('a'.repeat(48));
  kiem('khách thấy giấy, khung cách ly',/sandbox=""/.test(O.kyKhach.innerHTML)&&/Giấy &lt;i&gt;/.test(O.kyKhach.innerHTML)&&/<p>nd<\/p>/.test(O.kyGiay.srcdoc));
  kiem('điện thoại chỉ dùng khoá công khai',gui[1].headers.Authorization==='Bearer anon'&&/rpc\/kyqr_lay/.test(gui[0]));
  O.kyKhach.innerHTML='đang ký dở';Ky.veTrangKhach('a'.repeat(48));
  kiem('vẽ lại không xóa nét đang ký',O.kyKhach.innerHTML==='đang ký dở');
  Ky.kh=null;tra=[];await Ky.veTrangKhach('b'.repeat(48));kiem('mã hết hạn báo rõ',/hết hạn/.test(O.kyKhach.innerHTML));
  Ky.kh=null;gui=null;await Ky.veTrangKhach('x&y');kiem('mã sai dạng không gọi máy chủ',!gui&&/không đúng/.test(O.kyKhach.innerHTML));
  xong();
})().catch(e=>{console.log('HONG',e.stack);process.exit(1);});
