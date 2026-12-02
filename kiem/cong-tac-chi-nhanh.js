/* Lễ tân đánh dấu "hôm nay bạn này làm ở chi nhánh kia".
   Người ở chi nhánh kia không quét được mã QR của phòng khám này, mà có chấm thì mạng
   lại là "ngoài phòng khám" — nhìn vào tưởng trốn việc. */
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
  Cloud:{configured(){return true;},loggedIn(){return true;},who(){return ctx.__AI;}},
  Sync:{status(){return{k:'ok',t:''};},snapshot(){}},
  confirm:()=>ctx.__OK!==false,alert(){}};
ctx.window=ctx;ctx.globalThis=ctx;ctx.self=ctx;
vm.createContext(ctx);
for(const f of ['config.js','danhgia.js','congviec.js','luong.js'])
  vm.runInContext(fs.readFileSync(path.join(G,f),'utf8'),ctx,{filename:f});
try{ vm.runInContext(fs.readFileSync(path.join(G,'app.js'),'utf8')
  +';try{ globalThis.Att=Att; globalThis.Perm=Perm; globalThis.SCREENS=SCREENS; globalThis.App=App;'
  +' globalThis.chiNhanhKia=chiNhanhKia; globalThis.datDb=v=>{db=v;}; }catch(e){}',ctx,{filename:'app.js'}); }
catch(e){ console.log('(app.js dung giua duong): '+e.message.split('\n')[0]); }
const {Att,Perm,SCREENS}=ctx;
if(!Att||!Att.congTacKia){console.log('THAT BAI');process.exit(1);}
vm.runInContext('App.toast=function(m){globalThis.__TOAST=m;};App.render=function(){};'
  +'App.closeModal=function(){};App.modal=function(t,h){globalThis.__HTML=h;};save=function(){};',ctx);

const bai=[];
const kiem=(t,ok,them)=>{bai.push(!!ok);console.log((ok?'DAT  ':'HONG ')+t+(them?'   — '+them:''));};
const T=new Date().toISOString().slice(0,10), M=T.slice(0,7);
const nen=(maKH)=>ctx.datDb({
  clinic:{maKH:maKH||'RG'}, customers:[],receipts:[],treatments:[],appointments:[],services:[],
  congViec:[],baoCao:[],thongBao:[],nghiPhep:[],cskh:[],chi:[],chiVanHanh:[],inventory:[],
  bangLuong:[],bonuses:[],giaLab:[],quyTrinh:[],attLog:[],
  staff:[{id:'lt',name:'Le Tan',role:'Lễ tân',email:'lt@vi-du.test',perm:'letan',active:true},
         {id:'nv',name:'Nhan Vien',role:'Phụ tá',perm:'trothu',active:true}],
});

console.log('--- 1. Le tan xem duoc tab Cham cong ---');
nen(); ctx.__AI='lt@vi-du.test';
kiem('le tan co tab Nhan su', Perm.tabs().includes('hr'));
vm.runInContext("App.state.hrTab='attendance';",ctx);
const htmlLT=SCREENS.hr();
kiem('thay bang cham cong', htmlLT.includes('Hôm nay —'));
kiem('thay nut cong tac chi nhanh kia', /Att\.congTacKia\(/.test(htmlLT));

console.log('\n--- 2. Danh dau cong tac khi CHUA co dong cham cong ---');
nen();
Att.congTacKia('nv', T);
let lg=vm.runInContext('db.attLog',ctx);
kiem('tu tao dong cham cong', lg.length===1, lg.length+' dong');
kiem('co co coSoKia', lg[0].coSoKia===1);
kiem('bao dung ten chi nhanh kia', /Gò Quao/.test(ctx.__TOAST||''), ctx.__TOAST);

console.log('\n--- 3. Bam lan nua thi BO danh dau ---');
ctx.__OK=true; Att.congTacKia('nv', T);
kiem('bo duoc co', !vm.runInContext('db.attLog[0].coSoKia',ctx));
/* Hop xac nhan CHI hoi khi BO danh dau — danh dau thi vo hai, khong hoi. */
Att.congTacKia('nv', T);
kiem('danh dau lai duoc (khong hoi)', vm.runInContext('db.attLog[0].coSoKia',ctx)===1);
ctx.__OK=false; Att.congTacKia('nv', T);
kiem('bam Huy luc BO thi giu nguyen co', vm.runInContext('db.attLog[0].coSoKia',ctx)===1);
ctx.__OK=true;

console.log('\n--- 4. Khong con bao do "ngoai mang" ---');
nen();
vm.runInContext("db.attLog.push({id:'l1',staffId:'nv',date:'"+T+"',inAt:'08:00',outAt:'17:00',net:'outside'});",ctx);
vm.runInContext("App.state.hrTab='attendance';",ctx);
let h1=SCREENS.hr();
kiem('chua danh dau -> co bao do', h1.includes('Ngoài mạng phòng khám'));
Att.congTacKia('nv', T);
let h2=SCREENS.hr();
kiem('danh dau roi -> HET bao do', !h2.includes('Ngoài mạng phòng khám'));
kiem('thay ve nhan "Cong tac Go Quao"', h2.includes('Công tác Gò Quao'));

console.log('\n--- 5. Tong thang: khong dem vao cot canh bao ---');
const s1=Att.summary('nv', M);
kiem('cot "cham ngoai PK" = 0', s1.outside===0, String(s1.outside));
kiem('dem rieng so ngay cong tac = 1', s1.kia===1, String(s1.kia));
kiem('VAN tinh la ngay co mat', s1.days===1, String(s1.days));
kiem('VAN tinh cong', s1.cong>0, String(s1.cong));

console.log('\n--- 6. Ten chi nhanh doi theo app ---');
nen('GQ');
kiem('app Go Quao thi nut ghi "Thoi Dai"', ctx.chiNhanhKia()==='Thời Đại', ctx.chiNhanhKia());
nen('RG');
kiem('app Thoi Dai thi nut ghi "Go Quao"', ctx.chiNhanhKia()==='Gò Quao', ctx.chiNhanhKia());

console.log('\n'+bai.filter(Boolean).length+'/'+bai.length+' dat');
process.exit(bai.every(Boolean)?0:1);
