/* Thẻ Thông tin lab (v254): quản lý thấy và sửa được, nhân viên chỉ xem STK. */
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
  Cloud:{configured(){return true;},loggedIn(){return true;},who(){return ctx.__AI;}},
  Sync:{status(){return{k:'ok',t:''};},snapshot(){}},
  confirm:()=>true,alert(){},
};
ctx.window=ctx;ctx.globalThis=ctx;ctx.self=ctx;
vm.createContext(ctx);
for(const f of ['config.js','banglab.js','danhgia.js','congviec.js'])
  vm.runInContext(fs.readFileSync(path.join(G,f),'utf8'),ctx,{filename:f});
try{ vm.runInContext(fs.readFileSync(path.join(G,'app.js'),'utf8')
  +';try{ globalThis.LabTT=LabTT; globalThis.SCR=SCREENS; globalThis.datDb=v=>{db=v;}; }catch(e){}',ctx,{filename:'app.js'}); }
catch(e){ console.log('(app.js dung giua duong): '+e.message.split('\n')[0]); }
if(!ctx.LabTT){console.log('THAT BAI');process.exit(1);}
const bai=[];
const kiem=(t,ok)=>{bai.push(!!ok);console.log((ok?'DAT  ':'HONG ')+t);};
ctx.datDb({clinic:{},staff:[
  {id:'q',name:'QL',email:'ql@vi-du.test',perm:'quanly',active:true},
  {id:'t',name:'TT',email:'t@vi-du.test',perm:'trothu',active:true}],
  labs:[],giaLab:[],customers:[],treatments:[],receipts:[],services:[],
  labInfo:[{id:'a',ten:'Lab Tâm Khôi',stk:'0123456',nganHang:'VCB',chuTK:"O'Neil"}]});
let s;
ctx.__AI='ql@vi-du.test';
try{ s=ctx.SCR.lab(); }catch(e){ console.log('loi ve: '+e.message); process.exit(1); }
kiem('co the Thong tin lab', s.includes('Thông tin lab'));
kiem('hien STK', s.includes('0123456'));
kiem('lab chua co thong tin van hien', s.includes('Tấn Dental Lab'));
kiem('quan ly thay nut Them lab', s.includes('Thêm lab'));
ctx.__AI='t@vi-du.test'; s=ctx.SCR.lab();
kiem('tro thu van thay STK', s.includes('0123456'));
kiem('tro thu khong thay nut sua', !s.includes('LabTT.form('));
console.log(bai.every(x=>x)?'TAT CA DAT':'CO HONG');
