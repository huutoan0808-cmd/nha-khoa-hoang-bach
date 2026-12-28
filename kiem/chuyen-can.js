/* Thưởng chuyên cần: lượt đi trễ / về sớm có đơn ĐÃ DUYỆT không bị trừ (Toàn 28/12/2026) */
const fs=require('fs'), vm=require('vm'), path=require('path');
const G=path.join(__dirname,'..');
const pt=()=>({style:{},classList:{add(){},remove(){}},textContent:'',value:'',innerHTML:'',querySelector(){return null;}});
const ctx={
  console,setTimeout:()=>0,clearTimeout,setInterval:()=>0,clearInterval,
  Date,JSON,Math,Set,Map,String,Object,Array,parseInt,parseFloat,isNaN,RegExp,
  document:{addEventListener(){},querySelectorAll(){return [];},querySelector(){return null;},
    getElementById(){return null;},createElement(){return pt();},body:{},documentElement:{style:{setProperty(){}}}},
  navigator:{userAgent:'node',onLine:true},
  localStorage:{getItem(){return null;},setItem(){},removeItem(){}},
  location:{href:'http://x/',search:'',hash:''},requestAnimationFrame:()=>0,
  fetch(){return Promise.reject(new Error('x'));},
  crypto:{getRandomValues(a){for(let i=0;i<a.length;i++)a[i]=i;return a;}},
  Cloud:{configured(){return false;},loggedIn(){return false;},who(){return '';}},
  Sync:{status(){return{k:'ok',t:''};},snapshot(){}},
  confirm:()=>true,alert(){},
};
ctx.window=ctx;ctx.globalThis=ctx;ctx.self=ctx;
vm.createContext(ctx);
for(const f of ['config.js','danhgia.js','luong.js'])
  vm.runInContext(fs.readFileSync(path.join(G,f),'utf8')+(f==='luong.js'?';globalThis.Luong=Luong;':''),ctx,{filename:f});
try{ vm.runInContext(fs.readFileSync(path.join(G,'app.js'),'utf8')
  +';try{ globalThis.datDb=v=>{db=v;}; }catch(e){}',ctx,{filename:'app.js'}); }
catch(e){ console.log('(app.js dung giua duong): '+e.message.split('\n')[0]); }
const L=ctx.Luong;
if(!L||!ctx.datDb){console.log('THAT BAI: khong nap duoc app');process.exit(1);}
vm.runInContext('App.toast=function(){};App.render=function(){};save=function(){};',ctx);

const bai=[];
const kiem=(t,ok,them)=>{bai.push(!!ok);console.log((ok?'DAT  ':'HONG ')+t+(them?'   — '+them:''));};
const M='2026-12', nv={id:'s1',name:'Phụ tá',role:'Phụ tá',base:5200000,active:true,pl:{nhom:'trothu'}};
const ngay=[1,2,3].map(i=>'2026-12-0'+i);          /* thứ 3, 4, 5 */
const chay=(log,don)=>{
  ctx.datDb({clinic:{caSangVao:'07:00',caSangRa:'12:00',caChieuVao:'13:00',caChieuRa:'17:00',treCho:5},staff:[nv],
    customers:[],receipts:[],treatments:[],appointments:[],bangLuong:[],bonuses:[],
    attLog:log.map((l,i)=>({id:'l'+i,staffId:'s1',date:l[0],inAt:l[1],outAt:l[2]})),
    nghiPhep:don.map((d,i)=>Object.assign({id:'d'+i,staffId:'s1',trangThai:'Đã duyệt'},d))});
  return L.tinh(nv,M);
};
const tre=ngay.map(d=>[d,'08:00','17:00']), som=ngay.map(d=>[d,'07:00','15:00']);
const xinTre=(d,o)=>Object.assign({loai:'Vào trễ',tuNgay:d,gio:'08:00'},o), xinSom=(d,o)=>Object.assign({loai:'Về sớm',tuNgay:d,gio:'15:00'},o);
const la=(t,r,tien,phep)=>kiem(t,r.v.chuyenCan===tien&&r.cg.trePhep+r.cg.somPhep===phep,`thưởng ${r.v.chuyenCan}, có phép ${r.cg.trePhep+r.cg.somPhep}, trễ ${r.cg.tre}, sớm ${r.cg.som}`);
la('3 lần trễ không đơn: trừ 100.000',chay(tre,[]),200000,0);
la('3 lần trễ đều đã duyệt: không trừ',chay(tre,ngay.map(d=>xinTre(d))),300000,3);
la('3 lần về sớm đều đã duyệt: không trừ',chay(som,ngay.map(d=>xinSom(d))),300000,3);
la('Đơn chờ duyệt không được tính',chay(tre,ngay.map(d=>xinTre(d,{trangThai:'Chờ duyệt'}))),200000,0);
la('Đơn bị từ chối không được tính',chay(tre,ngay.map(d=>xinTre(d,{trangThai:'Từ chối'}))),200000,0);
la('Đơn của người khác không được tính',chay(tre,ngay.map(d=>xinTre(d,{staffId:'s2'}))),200000,0);
la('Vào muộn hơn giờ đã xin: vẫn trừ',chay(ngay.map(d=>[d,'08:30','17:00']),ngay.map(d=>xinTre(d))),200000,0);
la('Vào muộn hơn giờ xin 5 phút: được tha',chay(ngay.map(d=>[d,'08:05','17:00']),ngay.map(d=>xinTre(d))),300000,3);
la('Ra sớm hơn giờ đã xin: vẫn trừ',chay(ngay.map(d=>[d,'07:00','14:00']),ngay.map(d=>xinSom(d))),200000,0);
la('Đơn về sớm không che lượt vào trễ',chay(tre,ngay.map(d=>xinSom(d))),200000,0);
la('Xin nghỉ sáng, chiều vào trễ 13:30: vẫn trừ',chay(ngay.map(d=>[d,'13:30','17:00']),ngay.map(d=>({loai:'Buổi sáng',tuNgay:d}))),200000,0);
la('Xin nghỉ chiều, về 11:00: vẫn trừ',chay(ngay.map(d=>[d,'07:00','11:00']),ngay.map(d=>({loai:'Buổi chiều',tuNgay:d}))),200000,0);
la('Một đơn nhiều ngày che đủ 3 ngày',chay(tre,[xinTre(ngay[0],{denNgay:ngay[2]})]),300000,3);
la('2 lần có phép + 3 lần không: còn trừ 100.000',chay(tre.map((x,i)=>[x[0],x[1],'15:00']),[xinTre(ngay[0]),xinTre(ngay[1]),xinSom(ngay[0])]),200000,3);
const r=chay(tre,ngay.map(d=>xinTre(d)));
kiem('Phiếu lương ghi rõ số lần có đơn',/3 lần có đơn đã duyệt không tính/.test(r.cc.chuyenCan[0]),r.cc.chuyenCan[0]);
kiem('Báo cáo chấm công vẫn đếm đủ 3 lần trễ',r.cg.tre===3);
/* Bảng Chuyên cần ở tab Tổng hợp */
L.M=()=>M;
let bang=''; try{ const o=L.tongHop(); bang=o.slice(o.indexOf('Chuyên cần (Điều 17)')); }catch(e){ bang='LOI '+e.message; }
kiem('Bảng Chuyên cần hiện "3 có phép" cạnh số lần trễ',/>3<div class="sub-line">3 có phép<\/div><\/td>/.test(bang),bang.startsWith('LOI')?bang:'');
console.log(bai.every(Boolean)?'\nTAT CA DAT':'\nCO BAI HONG'); process.exit(bai.every(Boolean)?0:1);
