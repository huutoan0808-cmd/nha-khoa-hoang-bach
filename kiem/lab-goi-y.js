/* Ô "Loại răng / phục hình" ở phiếu lab: dòng gợi ý KHÔNG được dán giá vào tên.
   Combo dán đúng phần `t` vào ô, `s` chỉ là ghi chú bên phải. */
const fs=require('fs'), vm=require('vm'), path=require('path');
const G=path.join(__dirname,'..');
const ctx={console,Date,JSON,Math,Set,Map,String,Object,Array,parseInt,parseFloat,isNaN,RegExp,
  document:{addEventListener(){},querySelector(){return null;},getElementById(){return null;}},
  navigator:{userAgent:'node'},localStorage:{getItem(){return null;},setItem(){},removeItem(){}},
  location:{href:'http://x/'},setTimeout:()=>0,clearTimeout,setInterval:()=>0,clearInterval};
ctx.window=ctx;ctx.globalThis=ctx;ctx.self=ctx;
ctx.Cloud={configured:()=>false,who:()=>''};  /* chay offline = quan ly, nen goi y co kem gia */
vm.createContext(ctx);
/* money() và Combo.norm() nằm trong app.js; nạp app.js trước rồi mới tới banglab.js */
vm.runInContext(fs.readFileSync(path.join(G,'config.js'),'utf8'),ctx,{filename:'config.js'});
try{ vm.runInContext(fs.readFileSync(path.join(G,'app.js'),'utf8'),ctx,{filename:'app.js'}); }catch(e){}
vm.runInContext(fs.readFileSync(path.join(G,'banglab.js'),'utf8')
  +';try{ globalThis.BangLab=BangLab; }catch(e){}',ctx,{filename:'banglab.js'});
const BangLab=ctx.BangLab;
if(!BangLab||!BangLab.goiY){console.log('THAT BAI: khong lay duoc BangLab');process.exit(1);}

const bai=[];
const kiem=(t,ok,them)=>{bai.push(!!ok);console.log((ok?'DAT  ':'HONG ')+t+(them?'   — '+them:''));};
/* "Hàm khung titan 1" là tên thật có chữ số — thứ phải cấm là GIÁ TIỀN dính vào tên,
   không phải mọi chữ số. Dấu nhận biết: ký hiệu ₫, hoặc số có dấu chấm ngăn nghìn.
   KHÔNG bắt chữ "đ" — tiếng Việt đầy chữ có "đ" ("Thimble Kim Loại All-on-4 đúc"). */
const coGia=s=>/₫|\d{1,3}(\.\d{3})+/.test(String(s||''));

const lab=BangLab.ten()[0];
console.log('--- 1. Goi y cua mot lab cu the (%s) ---', lab);
const a=BangLab.goiY(lab);
kiem('co goi y', a.length>0, a.length+' mon');
kiem('TEN khong dinh gia', !a.some(x=>coGia(x.t)), (a.find(x=>coGia(x.t))||{}).t);
kiem('ten khong co dau gach noi gia', !a.some(x=>String(x.t).includes(' — ')));
kiem('ten co chu so van duoc giu nguyen (vd "Hàm khung titan 1")',
     a.some(x=>/\d/.test(x.t)), a.filter(x=>/\d/.test(x.t)).map(x=>x.t).slice(0,2).join(', '));
kiem('gia nam o cot ghi chu ben phai', a.every(x=>coGia(x.s)), JSON.stringify(a[0]));

console.log('\n--- 2. Goi y khi CHUA chon lab (gop moi lab) ---');
const b=BangLab.goiY('');
kiem('co goi y', b.length>=a.length);
kiem('TEN khong dinh gia', !b.some(x=>coGia(x.t)), (b.find(x=>coGia(x.t))||{}).t);
kiem('ghi chu co ca gia lan ten lab', b.every(x=>coGia(x.s) && x.s.includes(' · ')), JSON.stringify(b[0]));

console.log('\n--- 3. Chon xong thi do lai bang gia VAN KHOP ---');
/* Day la cho that su hong truoc kia: ten mang theo gia thi mon() khong tim ra nua */
const mot=a[0];
kiem('mon() tim duoc theo ten vua chon', !!BangLab.mon(lab, mot.t), mot.t);
kiem('ten co gia thi KHONG tim ra (chung minh loi cu)',
     !BangLab.mon(lab, mot.t+' — 180.000 ₫/răng'));

console.log('\n'+bai.filter(Boolean).length+'/'+bai.length+' dat');
process.exit(bai.every(Boolean)?0:1);
