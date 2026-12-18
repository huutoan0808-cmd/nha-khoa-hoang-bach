/* Bảng đóng BHXH (Thu chi → Chi vận hành → Bảo hiểm xã hội → Chi tiết đóng).
   Mỗi chi nhánh 2 tờ (nhân viên, giám đốc); tổng 2 tờ phải thành dòng BHXH của tháng,
   chi nhánh nào cũng phải nhận đúng mã đơn vị và tài khoản nhận của mình. */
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
  crypto:{getRandomValues(a){for(let i=0;i<a.length;i++)a[i]=(Math.random()*256)|0;return a;}},
  Cloud:{configured(){return false;},loggedIn(){return false;},who(){return '';}},
  Sync:{status(){return{k:'ok',t:''};},snapshot(){}},
  confirm:()=>true,alert(){},
};
ctx.window=ctx;ctx.globalThis=ctx;ctx.self=ctx;
ctx.FormData=function(t){this._e=Object.entries(t.__d||{});};
ctx.FormData.prototype.entries=function(){return this._e;};
vm.createContext(ctx);
for(const f of ['config.js','danhgia.js'])
  vm.runInContext(fs.readFileSync(path.join(G,f),'utf8'),ctx,{filename:f});
try{ vm.runInContext(fs.readFileSync(path.join(G,'app.js'),'utf8')
  +';try{ globalThis.Chi=Chi; globalThis.datDb=v=>{db=v;}; }catch(e){}',ctx,{filename:'app.js'}); }
catch(e){ console.log('(app.js dung giua duong): '+e.message.split('\n')[0]); }
const Chi=ctx.Chi;
if(!Chi||!Chi.save){console.log('THAT BAI: khong lay duoc Chi');process.exit(1);}
vm.runInContext('App.modal=function(){};App.toast=function(m){globalThis.__TOAST=m;};App.render=function(){};'
  +'App.closeModal=function(){};save=function(){};Att.myStaff=function(){return db.staff[0];};',ctx);


/* Hộp thoại giả: nhớ HTML, ô nhập đọc từ bảng giá trị theo name */
let HTML='', O={};
vm.runInContext('App.modal=function(t,b){globalThis.__HTML=b;globalThis.__TIEU=t;};Perm.can=function(){return true;};',ctx);
ctx.document.querySelector=s=>s==='#modalBody'?{querySelector(q){
  const m=q.match(/name="([^"]+)"/); if(m) return m[1] in O?{value:O[m[1]]}:null;
  return {textContent:''};}}:null;
const bai=[];
const kiem=(t,ok,them)=>{bai.push(!!ok);console.log((ok?'DAT  ':'HONG ')+t+(them?'   — '+them:''));};
const nen=()=>ctx.datDb({clinic:{},staff:[{id:'s1'}],receipts:[],chi:[],chiVanHanh:[]});
const dien=(ct,ds)=>{O={};ds.forEach((d,i)=>{const c=ct[d.ma];['bhxh','bhyt','bhtn','tnld'].forEach(k=>O['bh_'+i+'_'+k]=String(c[k]));O['nd_'+i]=d.noiDung;});};
const coId=id=>vm.runInContext('CLINIC_CFG.id='+JSON.stringify(id),ctx);

console.log('--- 1. Thoi Dai: dien san to 12/2026, tong 6.069.000 ---');
coId('RG'); nen(); vm.runInContext('App.state.tcThang="2026-12"',ctx);
let dv=Chi.bhxhDV();
kiem('nhan dien Thoi Dai', dv && dv.nhanSTK==='7509891004' && dv.nhanNH==='BIDV');
let g=Chi.bhxhGoiY('2026-12');
kiem('goi y tong = 6.069.000', Chi.bhxhTong(g.ct)===6069000, String(Chi.bhxhTong(g.ct)));
Chi.bhxhForm(); HTML=ctx.__HTML;
kiem('hop thoai co 2 ma don vi', HTML.includes('1702345688DNO81Q6') && HTML.includes('1702345688DNO81<'));
kiem('hop thoai co STK nhan', HTML.includes('7509891004'));
dien(g.ct,dv.ds); O.bh_ngay='';
Chi.luuBhxh();
let x=vm.runInContext('db',ctx).chiVanHanh.find(y=>y.khoan==='Bảo hiểm xã hội'&&y.thang==='2026-12');
kiem('luu: dong BHXH thang 12 = 6.069.000', x && x.amount===6069000, x&&String(x.amount));
kiem('luu: tach du 2 to', x && x.bhxhCT['1702345688DNO81'].bhxh===5184000 && x.bhxhCT['1702345688DNO81Q6'].bhyt===135000);
kiem('tong chi van hanh thang 12 tinh ca BHXH', Chi.tongVanHanh('2026-12')===6069000);

console.log('\n--- 2. Thang sau dien san theo thang truoc ---');
x.bhxhCT['1702345688DNO81'].bhxh=6000000;
g=Chi.bhxhGoiY('2027-01');
kiem('thang 01/2027 lay so thang 12 da sua', g.ct['1702345688DNO81'].bhxh===6000000 && /12\/2026/.test(g.nguon));
vm.runInContext('App.state.tcThang="2027-01"',ctx); Chi.chepThangTruoc();
let y=vm.runInContext('db',ctx).chiVanHanh.find(z=>z.khoan==='Bảo hiểm xã hội'&&z.thang==='2027-01');
kiem('chep thang truoc: mang theo bang chi tiet, xoa ngay chuyen', y && y.bhxhCT && y.bhxhCT.ngayNop==='');

console.log('\n--- 3. Go Quao: ma va tai khoan rieng, tong 4.724.999 ---');
coId('GQ'); nen(); vm.runInContext('App.state.tcThang="2026-12"',ctx);
dv=Chi.bhxhDV();
kiem('nhan dien Go Quao, Agribank 7705202933085', dv && dv.nhanSTK==='7705202933085' && dv.nhanNH==='Agribank');
g=Chi.bhxhGoiY('2026-12');
kiem('to nhan vien 3.839.999', Chi.bhxhTong({a:g.ct['1702345695DQR86']})===3839999);
kiem('tong 2 to = 4.724.999', Chi.bhxhTong(g.ct)===4724999, String(Chi.bhxhTong(g.ct)));
Chi.bhxhForm();
kiem('Go Quao khong lan ma Thoi Dai', !ctx.__HTML.includes('1702345688') && !ctx.__HTML.includes('7509891004'));

console.log('\n--- 3b. Le tan: thay the dong BHXH, so mac dinh, danh dau da chuyen ---');
vm.runInContext('Perm.can=function(k){return k!=="luong"&&k!=="caidat";};App.render=function(){};',ctx);
vm.runInContext('App.state.tcThang="2027-02"',ctx);
let man=vm.runInContext('SCREENS.thuchi()',ctx);
kiem('man le tan co the Dong BHXH thang 02/2027', man.includes('Đóng BHXH ') && man.includes('7705202933085'));
kiem('the hien tong mac dinh 4.724.999 + nut Da chuyen', man.includes(vm.runInContext('money(4724999)',ctx)) && man.includes('Đã chuyển xong hôm nay'));
kiem('le tan khong co o sua so tien', !/name="bh_0_/.test(man));
Chi.bhxhDaChuyen('2027-02-05');
let z=vm.runInContext('db',ctx).chiVanHanh.find(q=>q.khoan==='Bảo hiểm xã hội'&&q.thang==='2027-02');
kiem('da chuyen: tao ban ghi voi so mac dinh + ngay', z && z.amount===4724999 && z.bhxhCT.ngayNop==='2027-02-05');
z.bhxhCT['1702345695DQR86'].bhxh=3100000; z.amount=4824999;
Chi.bhxhDaChuyen('');
kiem('bo danh dau khong doi so quan ly da sua', z.amount===4824999 && z.bhxhCT.ngayNop==='' && z.bhxhCT['1702345695DQR86'].bhxh===3100000);
vm.runInContext('App.state.tcThang="2027-03"',ctx);
kiem('thang 03 mac dinh theo so moi cua thang 02', Chi.bhxhTong(Chi.bhxhGoiY('2027-03').ct)===4824999);
vm.runInContext('Perm.can=function(){return true;};',ctx);

console.log('\n--- 4. Chi nhanh khong khai bao thi khong co nut ---');
coId('XX');
kiem('id la -> bhxhDV null', Chi.bhxhDV()===null);

const hong=bai.filter(b=>!b).length;
console.log('\n'+(hong?('HONG '+hong+'/'+bai.length):('DAT CA '+bai.length+' bai')));
process.exit(hong?1:0);
