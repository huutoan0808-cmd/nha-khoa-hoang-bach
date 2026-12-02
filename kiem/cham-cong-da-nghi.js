/* Bảng chấm công không được liệt kê người đã nghỉ việc — NHƯNG cũng không được
   giấu công thật của người nghỉ giữa tháng, vì bảng lương tháng đó cần họ. */
const fs=require('fs'), vm=require('vm'), path=require('path');
const G=path.join(__dirname,'..');
const pt=()=>({style:{},classList:{add(){},remove(){}},textContent:'',value:'',innerHTML:''});
const ctx={console,Date,JSON,Math,Set,Map,String,Object,Array,parseInt,parseFloat,isNaN,RegExp,
  document:{addEventListener(){},querySelector(){return null;},querySelectorAll(){return [];},
    getElementById(){return null;},createElement(){return pt();},body:{},documentElement:{style:{setProperty(){}}}},
  navigator:{userAgent:'node',onLine:true},
  localStorage:{getItem(){return null;},setItem(){},removeItem(){}},
  location:{href:'http://x/',search:'',hash:''},setTimeout:()=>0,clearTimeout,
  setInterval:()=>0,clearInterval,requestAnimationFrame:()=>0,
  fetch(){return Promise.reject(new Error('x'));},
  crypto:{getRandomValues(a){for(let i=0;i<a.length;i++)a[i]=i;return a;}},
  Cloud:{configured(){return true;},loggedIn(){return true;},who(){return 'ql@vi-du.test';}},
  Sync:{status(){return{k:'ok',t:''};},snapshot(){}},confirm:()=>true,alert(){}};
ctx.window=ctx;ctx.globalThis=ctx;ctx.self=ctx;
vm.createContext(ctx);
for(const f of ['config.js','danhgia.js','congviec.js','luong.js'])
  vm.runInContext(fs.readFileSync(path.join(G,f),'utf8'),ctx,{filename:f});
try{ vm.runInContext(fs.readFileSync(path.join(G,'app.js'),'utf8')
  +';try{ globalThis.App=App; globalThis.SCREENS=SCREENS; globalThis.Att=Att; globalThis.datDb=v=>{db=v;}; }catch(e){}',
  ctx,{filename:'app.js'}); }catch(e){ console.log('(app.js dung giua duong): '+e.message.split('\n')[0]); }
const {SCREENS}=ctx;
if(!SCREENS||!SCREENS.hr){console.log('THAT BAI: khong lay duoc man Nhan su');process.exit(1);}
vm.runInContext('App.toast=function(){};App.render=function(){};save=function(){};',ctx);

const bai=[];
const kiem=(t,ok,them)=>{bai.push(!!ok);console.log((ok?'DAT  ':'HONG ')+t+(them?'   — '+them:''));};
const T=new Date().toISOString().slice(0,10), M=T.slice(0,7);

ctx.datDb({
  clinic:{}, customers:[], receipts:[], treatments:[], appointments:[], services:[],
  congViec:[], baoCao:[], thongBao:[], nghiPhep:[], cskh:[], chi:[], chiVanHanh:[],
  inventory:[], bangLuong:[], bonuses:[], giaLab:[], quyTrinh:[],
  staff:[
    {id:'a', name:'Dang Lam Viec', role:'Phụ tá', email:'ql@vi-du.test', perm:'quanly', active:true},
    {id:'b', name:'Da Nghi Khong Cong', role:'Phụ tá', perm:'trothu', active:false},
    {id:'c', name:'Nghi Giua Thang', role:'Phụ tá', perm:'trothu', active:false},
  ],
  /* c nghi giua thang nhung van di lam 1 ngay trong thang nay */
  attLog:[{id:'l1', staffId:'c', date:M+'-03', inAt:'08:00', outAt:'17:00', net:'clinic'},
          {id:'l2', staffId:'a', date:T,       inAt:'08:00', outAt:'',      net:'clinic'}],
});
vm.runInContext("App.state.hrTab='attendance';",ctx);
const html=SCREENS.hr();

console.log('--- Bang HOM NAY ---');
/* Hai bảng nằm trong cùng một chuỗi HTML — cắt đúng ở tiêu đề bảng tháng, nếu
   không thì "bảng hôm nay" vẫn chứa cả bảng tháng và phép thử vô nghĩa. */
/* Phải cắt ở TIÊU ĐỀ bảng, không phải chữ "Tổng hợp tháng" ở nút tab đầu trang —
   cắt nhầm chỗ đó thì "bảng hôm nay" rỗng và phép thử nào cũng đạt một cách vô nghĩa. */
const moc=html.indexOf('<h2>Tổng hợp tháng');
if (moc < 0) { console.log('THAT BAI: khong thay bang tong thang'); process.exit(1); }
const hn=html.slice(0,moc);
kiem('co nguoi dang lam viec', hn.includes('Dang Lam Viec'));
kiem('KHONG co nguoi da nghi (b)', !hn.includes('Da Nghi Khong Cong'), 'van con trong bang hom nay');
kiem('KHONG co nguoi da nghi (c)', !hn.includes('Nghi Giua Thang'));

console.log('\n--- Bang TONG THANG ---');
kiem('co nguoi dang lam viec', html.includes('Dang Lam Viec'));
kiem('>>> GIU nguoi nghi giua thang vi co cong that', html.includes('Nghi Giua Thang'),
     'bo mat nguoi nay la bang luong thang do thieu nguoi');
kiem('danh dau ro la da nghi', /Nghi Giua Thang<\/b> <span class="pill mutedp">đã nghỉ/.test(html));
kiem('BO nguoi da nghi ma thang nay khong di ngay nao', !html.includes('Da Nghi Khong Cong'));

console.log('\n--- O chon nguoi cham cong tay ---');
kiem('chi liet ke nguoi dang lam', !/scanManual[\s\S]{0,400}Da Nghi Khong Cong/.test(html));

console.log('\n'+bai.filter(Boolean).length+'/'+bai.length+' dat');
process.exit(bai.every(Boolean)?0:1);
