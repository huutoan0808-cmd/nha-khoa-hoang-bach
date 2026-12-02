/* Lương cố định theo tháng (Lê Hoàng Ân, KTV X-quang, 3,5 triệu/tháng): phải trả đủ,
   không chia theo ngày công — Ân làm ngoài giờ, gần như không chấm công trên app. */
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
const an={id:'s_an',name:'Lê Hoàng Ân',role:'Kỹ thuật viên X-quang',base:3500000,active:true,
  pl:{nhom:'khac',luong:3500000,khoanThang:true,khongBHXH:true}};
const tuan={id:'s_tu',name:'Phụ tá',role:'Phụ tá',base:5200000,active:true,pl:{nhom:'trothu'}};
ctx.datDb({clinic:{caSangVao:'07:00',caSangRa:'12:00',caChieuVao:'13:00',caChieuRa:'17:00'},
  staff:[an,tuan],customers:[],receipts:[],treatments:[],appointments:[],attLog:[],bangLuong:[],bonuses:[]});
for(const M of ['2026-10','2026-12']){
  const r=L.tinh(an,M);
  kiem(`Ân ${M}: 0 công vẫn nhận đủ 3.500.000`, r.v.luong===3500000, 'luong='+r.v.luong+', cong='+r.cg.cong);
  kiem(`Ân ${M}: không trừ BHXH (đã đóng nơi khác)`, r.v.bhxh===0, 'bhxh='+r.v.bhxh);
}
const r2=L.tinh(tuan,'2026-12');
kiem('Người KHÔNG tick khoán tháng vẫn chia theo công (0 công → 0)', r2.v.luong===0, 'luong='+r2.v.luong);
an.pl.khongBHXH=false;
kiem('Khoán tháng + có đóng BHXH: trừ 10,5% dù không chấm công', L.tinh(an,'2026-12').v.bhxh===367500);
/* Nhóm Kỹ thuật viên: tự nhận theo chức danh, lương cố định, cắt mọi phụ cấp (Toàn 02/12/2026) */
const ktv={id:'s_k',name:'Lê Hoàng Ân',role:'Kỹ thuật viên X-quang',base:3500000,active:true,pl:{km:20}};
ctx.datDb({clinic:{},staff:[ktv],customers:[],receipts:[],treatments:[],appointments:[],attLog:[],bangLuong:[],bonuses:[]});
kiem('Chức danh "Kỹ thuật viên X-quang" tự vào nhóm ktv', L.nhomCua(ktv)==='ktv');
const k=L.tinh(ktv,'2026-12');
kiem('KTV không tick khoán tháng vẫn nhận đủ 3.500.000', k.v.luong===3500000, 'luong='+k.v.luong);
kiem('KTV: ăn ca, xăng xe (dù khai 20 km), điện thoại, chuyên cần đều 0',
  ['anCa','xangXe','dienThoai','chuyenCan'].every(x=>k.v[x]===0), JSON.stringify({a:k.v.anCa,x:k.v.xangXe,d:k.v.dienThoai,c:k.v.chuyenCan}));
console.log(bai.every(Boolean)?'\nTAT CA DAT':'\nCO BAI HONG'); process.exit(bai.every(Boolean)?0:1);
