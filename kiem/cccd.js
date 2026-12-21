/* Quét mã QR căn cước (v285): đọc chuỗi QR, tách địa chỉ cũ/mới, đổi tỉnh đã gộp.
   Mọi chuỗi ở đây là GIẢ — không dùng số căn cước của người thật. */
const fs=require('fs'), vm=require('vm'), path=require('path');
const G=path.join(__dirname,'..');
const ctx={console,String,Object,Array,RegExp,JSON,Math};
ctx.globalThis=ctx;
vm.createContext(ctx);
for(const f of ['wards.js','importer.js','cccd.js'])
  vm.runInContext(fs.readFileSync(path.join(G,f),'utf8')
    +(f==='cccd.js'?';globalThis.CCCD=CCCD;':''),ctx,{filename:f});
const C=ctx.CCCD;
const bai=[];
const kiem=(t,ok,them)=>{bai.push(!!ok);console.log((ok?'DAT  ':'HONG ')+t+(ok||!them?'':'  -> '+JSON.stringify(them)));};

/* 1. Thẻ cũ, địa chỉ 3 cấp ở Kiên Giang → An Giang, có bảng quy đổi */
let r=C.parse('091000000001|360000001|Nguyễn Văn Thử|15081990|Nam|25 Đường Số 1, Phường Vĩnh Quang, Thành phố Rạch Giá, Kiên Giang|01052021');
kiem('so CCCD', r.cccd==='091000000001', r);
kiem('ten IN HOA', r.name==='NGUYỄN VĂN THỬ', r.name);
kiem('ngay sinh ISO', r.dob==='1990-08-15', r.dob);
kiem('gioi tinh Nam', r.gender==='Nam');
kiem('ngay cap', r.ngayCap==='2021-05-01', r.ngayCap);
kiem('Kien Giang -> An Giang', r.province==='An Giang', r.province);
kiem('phuong cu quy doi', r.ward==='Phường Rạch Giá', r.ward);
kiem('so nha/duong', r.street==='25 Đường Số 1', r.street);
kiem('giu dia chi cu', r.oldAddr.includes('Thành phố Rạch Giá'), r.oldAddr);
kiem('co ghi chu dia chi cu', !!r.ghiChu);

/* 2. Thẻ mới, địa chỉ 2 cấp */
r=C.parse('091000000002||TRẦN THỊ GIẢ|01012000|Nữ|Ấp Hòa Thuận, Phường Rạch Giá, Tỉnh An Giang|10102025');
kiem('the moi: tinh', r.province==='An Giang', r);
kiem('the moi: phuong', r.ward==='Phường Rạch Giá', r.ward);
kiem('the moi: khong co dia chi cu', r.oldAddr==='', r.oldAddr);
kiem('gioi tinh Nu', r.gender==='Nữ');
kiem('the moi: ap', r.street==='Ấp Hòa Thuận', r.street);

/* 3. Tỉnh khác đã gộp, không quy đổi được phường → để trống, giữ địa chỉ cũ */
r=C.parse('083000000003|321000003|Lê Văn Mẫu|02031985|Nam|Ấp 1, Xã Tân Thạch, Huyện Châu Thành, Bến Tre|05062022');
kiem('Ben Tre -> Vinh Long', r.province==='Vĩnh Long', r.province);
kiem('phuong de trong khi chua ro', r.ward==='', r.ward);
kiem('giu nguyen chuoi cu', r.oldAddr==='Ấp 1, Xã Tân Thạch, Huyện Châu Thành, Bến Tre');

/* 4. Tỉnh viết kèm tiền tố + thành phố trực thuộc TW */
r=C.parse('079000000004||PHẠM GIẢ ĐỊNH|31121999|Nam|12 Lê Lợi, Phường Bến Thành, Thành phố Hồ Chí Minh|01082025');
kiem('TP HCM nhan ra', r.province==='Hồ Chí Minh', r.province);
kiem('TP HCM dia chi moi', r.oldAddr==='', r.oldAddr);

/* 5. Chuỗi rác / QR khác */
kiem('QR khong phai CCCD', !!C.parse('https://vi-du.test').loi);
kiem('so CCCD sai', !!C.parse('12AB|x|Ten|01012000|Nam|Dia chi|01012020').loi);
kiem('chuoi rong', !!C.parse('').loi);
kiem('ngay sinh sai thi bo trong', C.parse('091000000005||A|99999999|Nam|X, Xã Y, An Giang|').dob==='');
kiem('xuong dong cuoi chuoi (may quet cam tay)', C.parse('091000000006||B|01012001|Nam|X, Xã Y, An Giang|01012020\r\n').cccd==='091000000006');

const hong=bai.filter(x=>!x).length;
console.log(hong?('HONG '+hong+'/'+bai.length):('DAT ca '+bai.length));
process.exit(hong?1:0);
