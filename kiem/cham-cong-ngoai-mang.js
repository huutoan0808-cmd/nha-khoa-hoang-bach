/* Chấm công từ mạng lạ: VẪN ghi lại, nhưng báo rõ "không hợp lệ" cho người quét
   và đẩy thông báo cho quản lý. Chặn không cho chấm thì hôm mạng phòng khám trục
   trặc là cả phòng không ai chấm được, rồi lại ghi tay — mất dấu còn tệ hơn. */
const fs=require('fs'), vm=require('vm'), path=require('path');
const G=path.join(__dirname,'..');
const pt=()=>({style:{},classList:{add(){},remove(){}},textContent:'',value:'',innerHTML:''});
const ctx={console,Date,JSON,Math,Set,Map,String,Object,Array,parseInt,parseFloat,isNaN,RegExp,
  Promise,AbortController:function(){this.signal={};this.abort=function(){};},
  document:{addEventListener(){},querySelector(){return null;},querySelectorAll(){return [];},
    getElementById(){return null;},createElement(){return pt();},body:{},documentElement:{style:{setProperty(){}}}},
  navigator:{userAgent:'node',onLine:true},
  localStorage:{getItem(){return null;},setItem(){},removeItem(){}},
  location:{href:'http://x/',search:'',hash:''},setTimeout:(f)=>0,clearTimeout,
  setInterval:()=>0,clearInterval,requestAnimationFrame:()=>0,
  crypto:{getRandomValues(a){for(let i=0;i<a.length;i++)a[i]=(Math.random()*256)|0;return a;}},
  Cloud:{configured(){return false;},loggedIn(){return false;},who(){return ctx.__AI;}},
  Sync:{status(){return{k:'ok',t:''};},snapshot(){}},confirm:()=>true,alert(){}};
/* Giả lập địa chỉ mạng hiện tại: đổi ctx.__IP là đổi "đang đứng ở đâu" */
ctx.fetch=(u)=>Promise.resolve({json:()=>Promise.resolve({ip:ctx.__IP})});
ctx.window=ctx;ctx.globalThis=ctx;ctx.self=ctx;
vm.createContext(ctx);
for(const f of ['config.js','danhgia.js','congviec.js','luong.js'])
  vm.runInContext(fs.readFileSync(path.join(G,f),'utf8'),ctx,{filename:f});
try{ vm.runInContext(fs.readFileSync(path.join(G,'app.js'),'utf8')
  +';try{ globalThis.Att=Att; globalThis.datDb=v=>{db=v;}; }catch(e){}',ctx,{filename:'app.js'}); }
catch(e){ console.log('(app.js dung giua duong): '+e.message.split('\n')[0]); }
const Att=ctx.Att;
if(!Att||!Att.record){console.log('THAT BAI');process.exit(1);}
vm.runInContext('App.toast=function(m){globalThis.__TOAST=m;};App.render=function(){};'
  +'App.modal=function(t,h){globalThis.__TIEUDE=t;globalThis.__HTML=h;};'
  +'App.closeModal=function(){};save=function(){};',ctx);

const bai=[];
const kiem=(t,ok,them)=>{bai.push(!!ok);console.log((ok?'DAT  ':'HONG ')+t+(them?'   — '+them:''));};
const nen=()=>{ctx.datDb({clinic:{wifiIp:'1.2.3.4',maKH:'RG'},customers:[],receipts:[],treatments:[],
  appointments:[],services:[],congViec:[],baoCao:[],thongBao:[],nghiPhep:[],cskh:[],chi:[],
  chiVanHanh:[],inventory:[],bangLuong:[],bonuses:[],giaLab:[],quyTrinh:[],attLog:[],
  staff:[{id:'q',name:'Quan Ly',role:'Quản lý',email:'ql@vi-du.test',perm:'quanly',active:true},
         {id:'nv',name:'Nhan Vien',role:'Phụ tá',perm:'trothu',active:true}]});
  ctx.__TIEUDE=''; ctx.__HTML=''; ctx.__TOAST='';};
const log=()=>vm.runInContext('db.attLog',ctx);
const tb=()=>vm.runInContext('db.thongBao',ctx);

(async () => {
console.log('--- 1. Cham cong DUNG mang phong kham ---');
nen(); ctx.__IP='1.2.3.4';
await Att.record('nv', true);
kiem('ghi duoc dong cham cong', log().length===1 && !!log()[0].inAt);
kiem('net = clinic', log()[0].net==='clinic', log()[0].net);
kiem('KHONG hien hop canh bao', !/không hợp lệ/i.test(ctx.__TIEUDE||''), ctx.__TIEUDE);
kiem('KHONG lam phien quan ly', tb().length===0, tb().length+' thong bao');

console.log('\n--- 2. Cham cong tu MANG LA ---');
nen(); ctx.__IP='9.9.9.9';
await Att.record('nv', true);
/* v247: không chặn, nhưng giờ nằm chờ quản lý duyệt (log.cho), chưa vào inAt */
kiem('>>> VAN ghi lai gio (cho duyet)', log().length===1 && (log()[0].cho||[]).some(c=>c.loai==='vao'), 'chan la ca phong khong cham duoc');
kiem('danh dau net = outside', log()[0].net==='outside', log()[0].net);
kiem('hien hop "Cham cong khong hop le"', /không hợp lệ/i.test(ctx.__TIEUDE||''), ctx.__TIEUDE);
kiem('hop noi ro ten va gio', /Nhan Vien/.test(ctx.__HTML||'') && /không phải từ mạng của phòng khám/.test(ctx.__HTML||''));
kiem('hop chi cach xu ly khi di cong tac', /Gò Quao/.test(ctx.__HTML||''));
kiem('day thong bao cho quan ly', tb().length===1 && tb()[0].choAi==='q', JSON.stringify(tb().map(x=>x.choAi)));
kiem('thong bao noi ro ai, gio nao', /Nhan Vien/.test(tb()[0].noiDung) && /KHÔNG phải từ mạng/.test(tb()[0].noiDung));

console.log('\n--- 3. Quet lan hai (ra ca) khong bao lai ---');
await Att.record('nv', true);
kiem('da ghi gio ra (cho duyet)', (log()[0].cho||[]).some(c=>c.loai==='ra'));
kiem('>>> VAN chi MOT thong bao', tb().length===1, tb().length+' thong bao');

console.log('\n--- 4. Da danh dau cong tac chi nhanh kia thi KHONG bao ---');
nen(); ctx.__IP='9.9.9.9';
Att.congTacKia('nv', new Date().toISOString().slice(0,10));
ctx.__TIEUDE=''; ctx.__HTML=''; const soTB=tb().length;
await Att.record('nv', true);
kiem('khong hien hop canh bao', !/không hợp lệ/i.test(ctx.__TIEUDE||''), ctx.__TIEUDE);
kiem('khong them thong bao nao', tb().length===soTB, tb().length+' / '+soTB);

console.log('\n--- 5. Chua dat mang phong kham thi khong ket toi ai ---');
nen(); vm.runInContext("db.clinic.wifiIp='';",ctx); ctx.__IP='9.9.9.9';
await Att.record('nv', true);
kiem('net = unknown', log()[0].net==='unknown', log()[0].net);
kiem('khong bao khong hop le', !/không hợp lệ/i.test(ctx.__TIEUDE||''));
kiem('khong lam phien quan ly', tb().length===0);

console.log('\n'+bai.filter(Boolean).length+'/'+bai.length+' dat');
process.exit(bai.every(Boolean)?0:1);
})().catch(e=>{console.log('VO: '+e.stack);process.exit(1);});
