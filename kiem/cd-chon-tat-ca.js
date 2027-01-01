/* Ô "Chọn tất cả" công đoạn — dựng chung khung với bài bảo hành */
const fs=require('fs'), vm=require('vm'), path=require('path');
const G=path.join(__dirname,'..');
class FD{ constructor(f){ this.f=f; } entries(){ return Object.entries(this.f._v)[Symbol.iterator](); } }
const ctx={console,Date,JSON,Math,Set,Map,String,Object,Array,parseInt,parseFloat,isNaN,RegExp,FormData:FD,
  document:{addEventListener(){},querySelector(){return null;},querySelectorAll(){return [];},
    getElementById(){return null;},createElement(){return{style:{},classList:{add(){},remove(){}}};},
    body:{},documentElement:{style:{setProperty(){}}}},
  navigator:{userAgent:'node',onLine:true},
  localStorage:{getItem(){return null;},setItem(){},removeItem(){}},
  location:{href:'http://x/',search:'',hash:''},setTimeout:()=>0,clearTimeout,
  setInterval:()=>0,clearInterval,requestAnimationFrame:()=>0,cancelAnimationFrame(){},
  fetch(){return Promise.reject(new Error('x'));},
  crypto:{getRandomValues(a){for(let i=0;i<a.length;i++)a[i]=i;return a;}},
  Cloud:{configured(){return false;},loggedIn(){return false;},who(){return '';}},
  Sync:{status(){return{k:'ok',t:''};},snapshot(){}},confirm:()=>true,alert(){}};
ctx.window=ctx;ctx.globalThis=ctx;ctx.self=ctx;
vm.createContext(ctx);
for(const f of ['config.js','danhgia.js'])
  vm.runInContext(fs.readFileSync(path.join(G,f),'utf8'),ctx,{filename:f});
try{ vm.runInContext(fs.readFileSync(path.join(G,'app.js'),'utf8')
  +';try{ globalThis.App=App; globalThis.Treat=Treat; globalThis.Cust=Cust; globalThis.custDebt=custDebt; globalThis.QT=QT;'
  +' globalThis.datDb=v=>{db=v;_noBang=null;}; globalThis.layDb=()=>db; }catch(e){}',ctx,{filename:'app.js'}); }
catch(e){ console.log('(app.js dung giua duong): '+e.message.split('\n')[0]); }
const {Treat,Cust,App}=ctx;
const kiem=(t,ok)=>{console.log((ok?'DAT  ':'HONG ')+t); if(!ok) process.exitCode=1;};
/* Ô "Chọn tất cả" công đoạn trong form diễn biến (v275) */
const {QT}=ctx; const goc=ctx.layDb();
ctx.datDb(Object.assign({},goc,{treatments:[{id:'t1',customerId:'a',name:'Trám',tooth:'12',cd:[]}]}));
QT.cua=()=>({buoc:[{b:'b1',t:'Tư vấn'},{b:'b2',t:'Tạo xoang'}]});
let o=Cust.khoiCongDoanNhieu(['t1'],null);
kiem('co o Chon tat ca', o.includes('id="cdTatCa"') && o.includes('Chọn tất cả'));
kiem('chua tick buoc nao thi khong tick', !/id="cdTatCa" checked/.test(o));
o=Cust.khoiCongDoanNhieu(['t1'],{congDoan:['b1','b2']});
kiem('du buoc thi tu tick', /id="cdTatCa" checked/.test(o));
const hop=[{checked:false,dataset:{}},{checked:false,dataset:{}}], tc={checked:false,indeterminate:false};
ctx.document.querySelector=s=>s==='#modalBody form'?{querySelectorAll:q=>q.includes('congDoan')?hop:[],querySelector:q=>q==='#cdTatCa'?tc:null}:null;
Cust.cdChonTatCa(true); kiem('bam chon tat ca tick het', hop.every(x=>x.checked));
hop[0].checked=false; Cust.cdDongBoTatCa(); kiem('bo mot buoc thi o tat ca gach ngang', !tc.checked && tc.indeterminate);
Cust.cdChonTatCa(false); kiem('bo chon tat ca', hop.every(x=>!x.checked));
