/* Ô Hình ảnh (Có / Không / Nợ) trong form diễn biến (v333) */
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

let form=''; App.modal=(a,b)=>{form=String(a)+String(b);};
ctx.datDb(Object.assign({},goc,{episodes:[],services:[],staff:[{id:'A',name:'BS An',role:'Bác sĩ'}],receipts:[],quyTrinh:[],
  customers:[{id:'k',name:'K',record:{dienBien:[{id:'cu',date:'2026-12-01',db:'Buổi cũ',treatmentIds:['t1']}]}}],
  treatments:[{id:'t1',customerId:'k',name:'Sứ',tooth:'12',price:1,status:'Đang điều trị'}]}));
const c=()=>ctx.layDb().customers[0], o=()=>(form.match(/name="hinhAnh"[\s\S]*?<\/select>/)||[''])[0];
const luu=(vid,hinhAnh)=>Cust.visitSave({preventDefault(){},target:{_v:{date:'2027-01-02',db:'x',doctorId:'A',hinhAnh,trangThaiDV:''},
  querySelectorAll:q=>q.includes('treatmentIds')?[{value:'t1'}]:[]}},vid,'k');
Cust.visitForm('','k');
kiem('form moi: du Co/Khong/No, chua chon san', ['Có','Không','Nợ'].every(x=>o().includes('<option>'+x+'<')) && !o().includes('selected'));
kiem('nhan gon', form.includes('<label>Bác sĩ thứ 2</label>') && form.includes('<label>Người phụ</label>') && !/nếu cùng làm|trợ thủ\)/.test(form));
kiem('buoi cu chua co o nay: khong hien gi', !/hình ảnh/i.test(Cust.timelineHTML(c())));
luu('','Nợ'); const v=c().record.dienBien[1];
kiem('luu No, dong thoi gian co nhan', v.hinhAnh==='Nợ' && Cust.timelineHTML(c()).includes('Nợ hình ảnh'));
Cust.visitForm(v.id,'k'); kiem('mo lai: dang chon No', o().includes('<option selected>Nợ<'));
luu(v.id,'Có'); kiem('chup bu doi sang Co: het nhan no', v.hinhAnh==='Có' && !Cust.timelineHTML(c()).includes('Nợ hình') && Cust.timelineHTML(c()).includes('hình ảnh: có'));
luu(v.id,''); kiem('bo chon: khong hien gi', !/hình ảnh/i.test(Cust.timelineHTML(c())));
/* Media chọn trong báo cáo trước khi có diễn biến */
const moiNhat=()=>c().record.dienBien[c().record.dienBien.length-1], t1=ctx.layDb().treatments[0];
t1.date='2027-01-02'; t1.hinhAnh='Nợ';
luu('',''); kiem('dien bien moi de trong thi lay tu bao cao', moiNhat().hinhAnh==='Nợ');
luu('','Có'); kiem('dien bien moi da chon thi giu lua chon', moiNhat().hinhAnh==='Có');
t1.date='2026-12-01'; luu('',''); kiem('dich vu ngay khac thi khong lay', !moiNhat().hinhAnh);
