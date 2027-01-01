/* Giá lab / tiền lab chỉ QUẢN LÝ thấy. Vai khác không thấy số ở đâu cả, nhưng lưu phiếu
   thì tiền lab vẫn phải đúng như cũ vì hoa hồng trừ theo số đó. */
const fs=require('fs'), vm=require('vm'), path=require('path');
const G=path.join(__dirname,'..');
const el={};
const ctx={console,Date,JSON,Math,Set,Map,String,Object,Array,parseInt,parseFloat,isNaN,RegExp,
  document:{addEventListener(){},querySelector(s){return (ctx.__q||(()=>null))(s);},querySelectorAll(){return [];},getElementById(i){return el[i]||null;}},
  navigator:{userAgent:'node'},localStorage:{getItem(){return null;},setItem(){},removeItem(){}},
  location:{href:'http://x/'},setTimeout:()=>0,clearTimeout,setInterval:()=>0,clearInterval,
  FormData:class{constructor(f){this.f=f;}entries(){return Object.entries(this.f);}}};
ctx.window=ctx;ctx.globalThis=ctx;ctx.self=ctx;
vm.createContext(ctx);
const nap=f=>vm.runInContext(fs.readFileSync(path.join(G,f),'utf8'),ctx,{filename:f});
nap('config.js'); nap('banglab.js');
let loi=''; try{ nap('app.js'); }catch(e){ loi=e.message; }
const J=x=>vm.runInContext(x,ctx);
let hong=0;
const kiem=(t,a,b)=>{const ok=JSON.stringify(a)===JSON.stringify(b);if(!ok)hong++;
  console.log((ok?'DAT  ':'HONG ')+t+(ok?'':'   — ra '+JSON.stringify(a)+', can '+JSON.stringify(b)));};
/* Bỏ thẻ ẩn và thuộc tính thẻ: còn lại là thứ người dùng thấy, kèm giá trị ô không ẩn */
const thay=s=>s.replace(/<input[^>]*type="hidden"[^>]*>/g,'')
  .replace(/<input[^>]*?value="([^"]*)"[^>]*>/g,' $1 ').replace(/<[^>]+>/g,' ');
try{
J(`App.toast=x=>{globalThis.__toast=x};App.closeModal=()=>{};App.render=()=>{};App.modal=(t,b)=>{globalThis.__m=t+b};
  if(typeof Sync!=='undefined'){Sync.push=()=>{};}if(typeof Cloud==='undefined')globalThis.Cloud={configured:()=>true,who:()=>''};
  db.customers=[{id:'k1',name:'Thu',teeth:{},teethKH:{}}];db.labs=[];db.appointments=[];
  db.giaLabRieng={'Lab A':[{n:'Zirconia X',d:'răng',p:777000},{n:'Cercon Y',d:'răng',p:888000}]};
  db.services=[{id:'s1',name:'Răng toàn sứ Zirconia',group:'Phục hình sứ',price:3000000}];
  db.staff=[{id:'b1',name:'BS',role:'bacsi',active:true}];
  App.state.treatCust='k1';App.state.custSel='k1';`);
const t0=()=>({id:'t1',customerId:'k1',name:'Răng toàn sứ Zirconia',group:'Phục hình sứ',donGia:3000000,sl:2,slLab:2,
  tienLab:1222000,tenLab:'Lab A',monLab:'Zirconia X',price:6000000,tooth:'15,16',cd:[]});
/* giá đang lưu 611.000 (quản lý sửa tay), khác bảng 777.000 */
const so=/611|777|888|1[.]222|4[.]778/;
const vai=v=>{ctx.__v=v;J('Perm.roles=()=>__v');};
/* Dựng form thật từ HTML của oLab để bấm đổi lab / đổi loại */
const dung=t=>{ctx.__t=t;const html=J('Treat.oLab(__t)');
  const o={};
  for(const m of html.matchAll(/<input[^>]*>/g)){const n=(m[0].match(/name="([^"]*)"/)||[])[1];if(n)o[n]={value:(m[0].match(/value="([^"]*)"/)||[,''])[1]};}
  o.name={value:t.name};o.group={value:t.group};o.sl={value:String(t.sl)};o.donGia={value:'3.000.000'};
  const f={querySelector:s=>o[(s.match(/name="([^"]*)"/)||[])[1]]||null};
  const d={};for(const m of html.match(/<div[^>]*id="oLab"[^>]*>/)[0].matchAll(/data-([a-z]+)="([^"]*)"/g))d[m[1]]=m[2];
  el.oLab={dataset:d,style:{},closest:()=>f};el.labTinh={innerHTML:''};
  return {html,o,
    lab(x){o.tenLab.value=x;ctx.__x=x;J('Treat.chonLab(__x)');},
    mon(x){o.monLab.value=x;ctx.__x=x;J('Treat.chonMonLab(__x)');},
    luu(){ctx.__d=Object.fromEntries(Object.entries(o).map(([k,v])=>[k,v.value]));ctx.__d.tooth=t.tooth;
      J('db.treatments=[__t]');J("Treat.itemSave({preventDefault(){},target:__d},'t1')");return J('db.treatments[0]');}};};

for(const v of ['bacsi','trothu','letan','media','ketoan']){
  vai([v]);
  let p=dung(t0());J('Treat.veLab()');
  kiem(v+': form dich vu khong lo gia',so.test(thay(p.html)+thay(el.labTinh.innerHTML)),false);
  kiem(v+': luu ma khong doi gi giu nguyen tien lab',p.luu().tienLab,1222000);
  kiem(v+': goi y loai rang khong kem gia',so.test(J("JSON.stringify(BangLab.goiY('Lab A'))")),false);
  J('db.treatments=[__t];__m="";QT.ghi("t1")');
  kiem(v+': hop cong doan co mo, khong lo tien lab',[J('__m').length>200,so.test(thay(J('__m')))],[true,false]);
  J("db.labs=[{id:'l1',customerId:'k1',labName:'Lab A',type:'Zirconia X',qty:2,donGia:611000,sent:'2027-01-01',due:'2027-01-05'}];__m='';Lab.form('l1')");
  kiem(v+': phieu lab khong lo gia',[J('__m').length>200,so.test(thay(J('__m')))],[true,false]);
  J('__toast="";__m="";GiaLab.bang()');
  kiem(v+': khong mo duoc bang gia lab',[J('__m'),!!J('__toast')],['',true]);
}
vai(['letan']);
let p=dung(t0());p.mon('Cercon Y');
kiem('doi loai co gia: ngam lay gia bang',p.luu().tienLab,1776000);
p=dung(t0());p.mon('Loại lạ');
kiem('doi sang loai chua co gia: khong dinh gia loai cu',p.luu().tienLab,0);
p=dung(t0());p.mon('Loại lạ');J('Treat.veLab()');
kiem('co nhac bao quan ly',/báo quản lý/.test(el.labTinh.innerHTML),true);
p=dung(t0());p.mon('Cercon Y');p.mon('Zirconia X');
kiem('ve lai loai cu: tra dung gia quan ly da sua tay',p.luu().tienLab,1222000);
p=dung(t0());p.lab('Lab Không Có');p.lab('Lab A');p.mon('Zirconia X');
kiem('doi lab roi ve lab cu: tra gia cu',p.luu().tienLab,1222000);
vai(['quanly','bacsi']);
p=dung(t0());J('Treat.veLab()');
kiem('quan ly (ke ca kiem nhiem) van thay',/611[.]000/.test(thay(p.html)),true);
kiem('quan ly thay goi y kem gia',/777/.test(J("JSON.stringify(BangLab.goiY('Lab A'))")),true);
kiem('quan ly thay tien lab o cong doan',(J('db.treatments=[__t];QT.ghi("t1")'),/1[.]222[.]000/.test(thay(J('__m')))),true);
p.mon('Loại lạ');
kiem('quan ly go loai la: giu gia dang co nhu cu',p.luu().tienLab,1222000);
}catch(e){hong++;console.log('HONG '+e.stack.split('\n').slice(0,4).join('\n')+' | nap: '+loi);}
console.log(hong?'\nHONG '+hong:'\nTAT CA DAT');process.exit(hong?1:0);
