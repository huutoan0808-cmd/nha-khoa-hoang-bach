const fs=require('fs'),vm=require('vm');
const toasts=[];let html='';
const ctx={console,Date,Object,JSON,Number,String,Promise,setTimeout,
 db:{clinic:{hd:{url:'https://script.google.com/macros/s/X/exec'}},receipts:[
  {id:'rcp_aaaaaa1',no:'PT1',date:'2026-12-18',amount:500000,method:'TM'},
  {id:'rcp_bbbbbb2',no:'PT2',date:'2026-12-18',amount:300000,invoice:{uuid:'u2',no:'C26TAA12'}}],services:[]},
 App:{toast:t=>toasts.push(t),render(){},modal:(a,b)=>{html=b},closeModal(){}},
 Cloud:{who:()=>'le tan'},Perm:{can:()=>true},save(){},ptSong:r=>!r.huy,
 h:s=>String(s??''),money:n=>n+'đ',fmtD:s=>s,CFG:()=>'',confirm:()=>true,fetch:null};
vm.createContext(ctx);vm.runInContext(fs.readFileSync(require('path').join(__dirname,'..','hoadon.js'),'utf8')+';this.HD=HD',ctx);
const HD=ctx.HD,r=ctx.db.receipts[0];let sent=[];
HD.goiMayChu=async q=>{sent.push(q);return HD._next(q)};
const ok=(c,m)=>{if(!c){console.log('HỎNG:',m);process.exitCode=1}else console.log('đạt:',m)};
(async()=>{
 // 1. xuất ở chế độ USB -> nháp
 HD._dong=[{ten:'Cạo vôi',dvt:'lần',sl:1,tien:500000}];
 HD._next=()=>({ok:true,tt:'nhap',nhap:{uuid:'rcp_aaaaaa1',tu:'2026-12-18',tong:500000,ten:'Nguyễn A'},msg:'Đã đẩy nháp'});
 const form={};ctx.FormData=function(){return{entries:()=>[['ten','Nguyễn A'],['thue0','-2']]}};
 await HD.gui({preventDefault(){},target:form},r.id);
 ok(r.hdTT&&r.hdTT.tt==='nhap'&&r.hdTT.nhap.tong===500000,'xuất -> phiếu Chờ ký, giữ thông tin nháp');
 ok(ctx.db.clinic.hd.usb===true,'app tự nhớ chế độ USB');
 ok(HD.khoa(r)&&HD.choKy(r),'phiếu chờ ký bị khoá (không sửa tiền/huỷ)');
 ok(/Chờ ký/.test(HD.o(r))&&/Bỏ nháp/.test(HD.o(r)),'ô hoá đơn hiện Chờ ký + Tra lại + Bỏ nháp');
 ok(/1 hoá đơn nháp chờ ký/.test(HD.moTa()),'cài đặt đếm 1 nháp chờ ký');
 ok(/HĐĐT nháp chờ ký/.test(HD.khoaChu(r)),'hộp sửa phiếu nói đúng là nháp');
 // 2. bấm xuất lại khi đang chờ ký -> chặn
 sent=[];HD.mo(r.id);ok(sent.length===0&&/chờ ký USB/.test(toasts.at(-1)),'bấm xuất lại bị chặn');
 // 3. tra lại khi chưa ký -> vẫn chờ, gửi kèm nháp + loại số đã dùng
 HD._next=()=>({ok:false,tt:'nhap',msg:'nháp vẫn chờ ký'});
 await HD.traLai(r.id);
 const q=sent.at(-1);
 ok(q.nhap&&q.nhap.tong===500000&&q.nhap.bo.join()==='C26TAA12','tra gửi tổng/tên + loại số đã gắn phiếu khác');
 ok(r.hdTT.tt==='nhap'&&r.hdTT.nhap&&r.hdTT.msg==='nháp vẫn chờ ký','chưa ký -> vẫn Chờ ký, không mất thông tin nháp');
 // 4. đã ký -> nhận số
 HD._next=()=>({ok:true,tt:'ok',inv:{uuid:'rcp_aaaaaa1',no:'C26TAA13',code:'X'}});
 await HD.traLai(r.id);
 ok(r.invoice&&r.invoice.no==='C26TAA13'&&!r.hdTT,'ký xong -> phiếu nhận số C26TAA13');
 ok(HD.khoa(r)&&!HD.choKy(r)&&/Đã xuất HĐĐT C26TAA13/.test(HD.khoaChu(r)),'phiếu đã có số vẫn khoá');
 // 5. bỏ nháp
 const r3={id:'rcp_cccccc3',no:'PT3',amount:1,hdTT:{tt:'nhap',nhap:{}}};ctx.db.receipts.push(r3);
 HD.boNhap(r3.id);ok(!r3.hdTT&&!HD.khoa(r3),'Bỏ nháp mở khoá phiếu');
})();
