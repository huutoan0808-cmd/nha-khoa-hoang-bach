/* Công đoạn đã làm: cùng bác sĩ thì ẩn ô tick, bác sĩ khác tick thì chuyển hoa hồng (v326) */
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
const {QT}=ctx; const goc=ctx.layDb();
App.toast=App.closeModal=App.render=()=>{};
QT.cua=()=>({buoc:[{b:'b1',t:'Mài cùi'},{b:'b2',t:'Lấy dấu'},{b:'b3',t:'Gắn sứ'}]});
const A='A',B='B',cu='2026-12-20',moi='2027-01-02';
let kh;
const dung=(cd1,cd2,dienBien)=>{ kh={id:'k',name:'K',record:{dienBien:dienBien||[]}};
  ctx.datDb(Object.assign({},goc,{customers:[kh],staff:[{id:A,name:'BS An'},{id:B,name:'BS Bình'}],
  treatments:[{id:'t1',customerId:'k',name:'Sứ',tooth:'12',status:'Đang điều trị',cd:cd1},
              {id:'t2',customerId:'k',name:'Sứ',tooth:'13',status:'Đang điều trị',cd:cd2}]})); };
const o=(b,s,d)=>({b,s,d:d||cu});
const ve=(bs,v,own)=>Cust.khoiCongDoanNhieu(['t1','t2'],v||null,bs,own);
const coO=(html,b)=>html.includes(`name="congDoan" value="${b}"`);
const cd=(i,b)=>{ const x=ctx.layDb().treatments[i].cd.find(x=>x.b===b); return x?x.s+' '+x.d:'-'; };
const luu=(vid,bs,ngay,tick)=>Cust.visitSave({preventDefault(){},target:{_v:{date:ngay,doctorId:bs,trangThaiDV:''},
  querySelectorAll:q=>(q.includes('treatmentIds')?['t1','t2']:tick).map(value=>({value}))}},vid,'k');

dung([o('b1',A)],[o('b1',A)]);
kiem('cung bac si: an o tick, con dau ✓', !coO(ve(A),'b1') && ve(A).includes('✓ Mài cùi') && coO(ve(A),'b2'));
kiem('bac si khac: van con o tick, co ten nguoi dang huong', coO(ve(B),'b1') && ve(B).includes('BS An') && ve(B).includes('chuyển hoa hồng'));
kiem('chua chon bac si: khong an', coO(ve(''),'b1'));
kiem('buoi dang sua van bo tick duoc', coO(ve(A,{congDoan:['b1']},['b1']),'b1'));
kiem('doi sang dung bac si da lam thi tick cu bi an', !coO(ve(A,{congDoan:['b1']},[]),'b1'));
dung([o('b1',A)],[]);
kiem('moi lam 1/2 rang: cung bac si van con o', coO(ve(A),'b1') && ve(A).includes('(1/2)'));
dung(['b1','b2','b3'].map(b=>o(b,A)),['b1','b2','b3'].map(b=>o(b,A)));
kiem('lam het roi: khong con o Chon tat ca', !ve(A).includes('cdTatCa') && !ve(B).includes('cdTatCa'));

dung([o('b1',A)],[o('b1',A)]); luu('',B,moi,['b1','b2']);
kiem('B tick buoc cua A: chuyen sang B o moi rang', cd(0,'b1')===B+' '+moi && cd(1,'b1')===B+' '+moi && cd(0,'b2')===B+' '+moi);
dung([o('b1',A)],[o('b1',A)]); luu('',B,moi,['b2']);
kiem('B khong tick: A van huong', cd(0,'b1')===A+' '+cu);
dung([o('b1',A)],[]); luu('',B,moi,['b1']);
kiem('lam not rang thieu: khong lay cua nguoi truoc', cd(0,'b1')===A+' '+cu && cd(1,'b1')===B+' '+moi);

const buoiA=()=>[{id:'v1',date:cu,doctorId:A,treatmentIds:['t1','t2'],congDoan:['b1']}];
dung([o('b1',A)],[o('b1',A)],buoiA()); luu('',B,moi,['b1']); luu('v1',A,cu,['b1']);
kiem('mo lai buoi cu cua A luu lai: van cua B', cd(0,'b1')===B+' '+moi);
luu('v1',A,cu,[]); kiem('bo tick o buoi cu cua A: khong xoa cua B', cd(0,'b1')===B+' '+moi);
dung([o('b1',A)],[o('b1',A)],buoiA()); luu('v1',B,moi,['b1']);
kiem('sua nham bac si ngay trong buoi: doi theo', cd(0,'b1')===B+' '+moi);
luu('v1',B,moi,[]); kiem('bo tick buoc cua chinh buoi: go ra', cd(0,'b1')==='-');

const hop=[{checked:false,dataset:{xong:'1'}},{checked:false,dataset:{}}], tc={checked:false,indeterminate:false};
ctx.document.querySelector=s=>s==='#modalBody form'?{querySelectorAll:q=>q.includes('congDoan')?hop:[],querySelector:q=>q==='#cdTatCa'?tc:null}:null;
Cust.cdChonTatCa(true); Cust.cdDongBoTatCa();
kiem('Chon tat ca khong dung buoc cua nguoi khac', !hop[0].checked && hop[1].checked && tc.checked && !tc.indeterminate);
