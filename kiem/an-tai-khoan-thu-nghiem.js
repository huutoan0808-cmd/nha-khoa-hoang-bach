/* "Quản lý hệ thống" và các tài khoản Demo chỉ để đăng nhập thử — không được hiện
   trong bất kỳ danh sách nào của phòng khám, nhưng hồ sơ phải còn để giữ quyền. */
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
  Cloud:{configured(){return true;},loggedIn(){return true;},who(){return ctx.ai;}},
  Sync:{status(){return{k:'ok',t:''};},snapshot(){}},confirm:()=>true,alert(){}};
ctx.ai='ql@vi-du.test';
ctx.window=ctx;ctx.globalThis=ctx;ctx.self=ctx;
vm.createContext(ctx);
for(const f of ['config.js','minhchung.js','danhgia.js','congviec.js','luong.js'])
  vm.runInContext(fs.readFileSync(path.join(G,f),'utf8'),ctx,{filename:f});
try{ vm.runInContext(fs.readFileSync(path.join(G,'app.js'),'utf8')
  +';try{ globalThis.datDb=v=>{db=v;}; globalThis.layDb=()=>db; }catch(e){}',ctx,{filename:'app.js'}); }catch(e){}
const chay=s=>vm.runInContext(s,ctx);
chay('App.toast=function(){};App.render=function(){};save=function(){};App.modal=(t,b)=>{globalThis.khung=t+b;};');
let hong=0;
const kiem=(t,ok,them)=>{if(!ok)hong++;console.log((ok?'DAT  ':'HONG ')+t+(them?'   — '+them:''));};
const d=new Date(), M=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0');
const T=M+'-'+String(d.getDate()).padStart(2,'0');
ctx.datDb({clinic:{},customers:[{id:'k',name:'Khach'}],receipts:[],treatments:[],appointments:[],services:[],congViec:[],baoCao:[],
  thongBao:[],nghiPhep:[{id:'n1',staffId:'demo_ta',loai:'Về sớm',tuNgay:T,gio:'15:00',trangThai:'Chờ duyệt'}],cskh:[],chi:[],
  chiVanHanh:[],inventory:[],bangLuong:[{id:'bl_demo_ta_'+M,staffId:'demo_ta',thang:M}],bonuses:[],giaLab:[],quyTrinh:[],loiNS:[],
  staff:[{id:'a',name:'Nguoi That A',role:'Bác sĩ',perm:'quanly',email:'ql@vi-du.test',base:1,active:true},
    {id:'ht',name:'Quản lý hệ thống',role:'Quản lý',perm:'quanly',email:'ht@vi-du.test',base:1,active:true},
    {id:'demo_bs',name:'Demo - Bác sĩ',role:'Bác sĩ',perm:'bacsi',base:1,active:true},
    {id:'demo_ta',name:'Demo - Trợ thủ',role:'Phụ tá',perm:'trothu',base:1,veSomTuan:1,active:true},
    {id:'b',name:'Nguoi That B',role:'Phụ tá',perm:'trothu',base:1,active:true}],
  attLog:[{id:'l',staffId:'demo_ta',date:T,inAt:'08:00',outAt:'',net:'clinic',cho:[{loai:'ra',gio:'17:00'}]}]});
const BAN=/Demo - |Quản lý hệ thống/;
const xem=(ten,ma,coThat=true)=>{let r;try{r=String(chay(ma));}catch(e){return kiem(ten,false,e.message);}
  const m=r.match(BAN);kiem(ten,!m&&(!coThat||/Nguoi That/.test(r)),m?'con '+m[0]:'');};
const hr=[...new Set(['attendance','nghiphep','congviec','luong','payroll','commission','hoahong','loi','danhgia',
  ...[...fs.readFileSync(path.join(G,'app.js'),'utf8').matchAll(/tab === '(\w+)'/g)].map(m=>m[1])])];
for(const t of hr) xem('Nhan su / '+t,`App.state.hrTab='${t}';SCREENS.hr()`,false);
for(const [t,m] of [['Xin nghi',"Nghi.form()"],['Ghi loi',"LoiNS.form()"],['Khoan chi',"Chi.form()"],['Giao viec',"CV.form()"],
  ['Danh sach nhan vien',"HR.dsNhanVien()"],['Tai khoan truy cap',"Att.accountsPanel()"],['Tao tai khoan',"Att.accountsForm()"]])
  xem(t,`khung='';${m};khung`);
xem('Bang luong',`LuongT=null;JSON.stringify((typeof Luong!=='undefined'?Luong:BL).dsNV('${M}'))`);
xem('Danh gia bac si','JSON.stringify(DanhGia.bacSi())');
xem('Bao cao nghi',`JSON.stringify(Nghi.baoCao('${M}'))`);
xem('Bao cao cham cong',`JSON.stringify(Att.baoCaoThang('${M}'))`);
kiem('Cho duyet cham cong khong co demo',chay('Att.tatCaCho().length')===0);
chay('App.state.hienNghi=true;HR.dsNhanVien()');
kiem('Bam "Hien" thi van mo lai duoc',BAN.test(ctx.khung));
chay('App.state.hienNghi=false');
/* đổi thứ tự: nhảy qua tài khoản ẩn */
chay("HR.doiCho('a',1)");
const th=ctx.layDb().staff.map(s=>s.id);
kiem('Doi cho nhay qua tai khoan an',th.indexOf('b')<th.indexOf('a'),th.join(','));
/* đăng nhập bằng tài khoản quản trị: còn quyền, và form không tự chọn nhầm người */
ctx.ai='ht@vi-du.test';
kiem('Quan ly he thong van con quyen quan ly',chay('Nghi.laQL()'));
chay('Nghi.form()');
kiem('Xin nghi bat chon nguoi, khong nhay san',/— Chọn —/.test(ctx.khung));
console.log(hong?'\nCON '+hong+' BAI HONG':'\nTAT CA DAT');process.exit(hong?1:0);
