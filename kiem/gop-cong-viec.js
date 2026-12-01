/* Công việc gộp vào Nhân sự: không còn mục riêng trên thanh bên, nhưng KHÔNG ai mất
   chức năng — mọi quyền từng vào được Công việc thì nay vào Nhân sự → Phân công việc,
   và màn hình đó phải có đủ mọi nút của tab cũ. */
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
  Cloud:{configured(){return true;},loggedIn(){return true;},who(){return ctx.__AI;}},
  Sync:{status(){return{k:'ok',t:''};},snapshot(){}},
  confirm:()=>true,alert(){},
};
ctx.window=ctx;ctx.globalThis=ctx;ctx.self=ctx;
vm.createContext(ctx);
for(const f of ['config.js','danhgia.js','congviec.js'])
  vm.runInContext(fs.readFileSync(path.join(G,f),'utf8'),ctx,{filename:f});
try{ vm.runInContext(fs.readFileSync(path.join(G,'app.js'),'utf8')
  +';try{ globalThis.App=App; globalThis.Perm=Perm; globalThis.CV=CV; globalThis.NAV=NAV;'
  +' globalThis.SCREENS=SCREENS; globalThis.datDb=v=>{db=v;}; }catch(e){}',ctx,{filename:'app.js'}); }
catch(e){ console.log('(app.js dung giua duong): '+e.message.split('\n')[0]); }
const {App,Perm,CV,NAV,SCREENS}=ctx;
if(!NAV||!CV){console.log('THAT BAI');process.exit(1);}
/* go() dong cai sheet va cuon trang — hai viec can DOM that, ho cat khong co */
vm.runInContext('App.toast=function(m){globalThis.__TOAST=m;};App.render=function(){};'
  +'App.closeSheet=function(){};App.cuonToi=function(){};save=function(){};',ctx);
ctx.window.scrollTo=function(){};

const bai=[];
const kiem=(t,ok,them)=>{bai.push(!!ok);console.log((ok?'DAT  ':'HONG ')+t+(them?'   — '+them:''));};

ctx.datDb({clinic:{},staff:[
  {id:'a',name:'Quan Ly',role:'Quản lý',email:'ql@vi-du.test',perm:'quanly'},
  {id:'b',name:'Le Tan',role:'Lễ tân',email:'lt@vi-du.test',perm:'letan'},
  {id:'c',name:'Media',role:'Media',email:'md@vi-du.test',perm:'media'},
  {id:'d',name:'Ke Toan',role:'Kế toán',email:'kt@vi-du.test',perm:'ketoan'},
], customers:[],receipts:[],treatments:[],appointments:[],congViec:[],baoCao:[],cskh:[],chi:[],chiVanHanh:[]});

console.log('--- 1. Thanh ben ---');
const ids=NAV.map(n=>n.id);
kiem('khong con muc "Cong viec" rieng', !ids.includes('work'), ids.join(','));
kiem('van con muc Nhan su', ids.includes('hr'));
kiem('khong con man hinh SCREENS.work mo coi', !SCREENS.work);

console.log('\n--- 2. Khong ai mat quyen ---');
for(const [ai,ten] of [['ql@vi-du.test','Quan ly'],['lt@vi-du.test','Le tan'],['md@vi-du.test','Media'],['kt@vi-du.test','Ke toan']]){
  ctx.__AI=ai;
  kiem(ten+' vao duoc Nhan su', Perm.tabs().includes('hr'), Perm.tabs().join(','));
}

console.log('\n--- 3. Lien ket cu khong gay bao loi quyen ---');
ctx.__AI='lt@vi-du.test'; ctx.__TOAST='';
vm.runInContext("App.go('work');",ctx);
kiem('App.go("work") KHONG bao thieu quyen', !/không có quyền/.test(ctx.__TOAST||''), ctx.__TOAST||'(khong bao gi)');
kiem('duoc dua sang trang Nhan su', vm.runInContext("App.cur",ctx)==='hr', vm.runInContext("App.cur",ctx));
kiem('va mo dung tab Phan cong viec', vm.runInContext("App.state.hrTab",ctx)==='congviec');
kiem('CV.moTab() cung vay', (()=>{vm.runInContext("App.cur='dashboard';CV.moTab();",ctx);
  return vm.runInContext("App.cur",ctx)==='hr' && vm.runInContext("App.state.hrTab",ctx)==='congviec';})());

console.log('\n--- 4. Man hinh gop co du chuc nang cu ---');
ctx.__AI='ql@vi-du.test';
vm.runInContext("App.state.cvTab='toi';",ctx);
const html=CV.man(true);
kiem('KHONG con the <h1> long nhau trong trang Nhan su', !/<h1>/.test(html));
kiem('con nut "Viec cua toi"', /Việc của tôi/.test(html));
kiem('con nut "Ca phong kham"', /Cả phòng khám/.test(html));
kiem('con nut "Bao cao cuoi ngay"', /Báo cáo cuối ngày/.test(html));
kiem('con nut "Giao viec"', /CV\.form\(\)/.test(html));
kiem('them duoc cach xem "Theo nhan vien"', /Theo nhân viên/.test(html));
const ngoai=CV.man();
kiem('mo rieng ngoai Nhan su thi VAN co tieu de', /<h1>Công việc<\/h1>/.test(ngoai));

console.log('\n--- 5. Tab "Theo nhan vien" ve dung man cu ---');
vm.runInContext("App.state.cvTab='nv';",ctx);
const h2=CV.man(true);
kiem('ve man theo tung nhan vien', h2.includes(CV.manNhanSu().slice(0,80)));

console.log('\n'+bai.filter(Boolean).length+'/'+bai.length+' dat');
process.exit(bai.every(Boolean)?0:1);
