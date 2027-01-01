/* Ô "Bảo hành" khi thêm/sửa dịch vụ (v274): tick vào thì dịch vụ không tính phí.
   Phải đúng: thành tiền 0, khách không nợ, sửa lại các chỗ khác không làm giá sống lại. */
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
for(const f of ['config.js','danhgia.js','banglab.js'])
  vm.runInContext(fs.readFileSync(path.join(G,f),'utf8'),ctx,{filename:f});
try{ vm.runInContext(fs.readFileSync(path.join(G,'app.js'),'utf8')
  +';try{ globalThis.App=App; globalThis.Treat=Treat; globalThis.Cust=Cust; globalThis.custDebt=custDebt;'
  +' globalThis.datDb=v=>{db=v;_noBang=null;}; globalThis.layDb=()=>db; }catch(e){}',ctx,{filename:'app.js'}); }
catch(e){ console.log('(app.js dung giua duong): '+e.message.split('\n')[0]); }
const {Treat,Cust,App}=ctx;
const kiem=(t,ok)=>{console.log((ok?'DAT  ':'HONG ')+t); if(!ok) process.exitCode=1;};
const thu=f=>{ try{ f(); }catch(e){} };
const goc=ctx.layDb();
ctx.datDb(Object.assign({},goc,{customers:[{id:'a',name:'An'}],episodes:[],
  services:[{id:'s1',name:'Trám răng',group:'Trám',price:300000}],treatments:[]}));
const c={id:'a',name:'An'};

/* 1. Thêm dịch vụ có tick bảo hành */
thu(()=>Cust.ghiHangMuc(c,{tuRang:'36'},'Trám răng',{tooth:'36',donGia:300000,baoHanh:true},'Răng 36'));
let t=ctx.layDb().treatments.find(x=>x.tooth==='36');
kiem('them co bao hanh: co dong', !!t);
kiem('them co bao hanh: thanh tien 0', t && t.price===0 && t.donGia===0);
kiem('them co bao hanh: danh dau baoHanh=1', t && t.baoHanh===1);

/* 2. Không tick thì vẫn lấy giá bảng giá như cũ */
thu(()=>Cust.ghiHangMuc(c,{tuRang:'46'},'Trám răng',{tooth:'46',baoHanh:false},'Răng 46'));
const t2=ctx.layDb().treatments.find(x=>x.tooth==='46');
kiem('khong tick: gia bang gia 300.000', t2 && t2.price===300000 && !t2.baoHanh);

/* 3. Chỗ khác ghi lại dòng bảo hành mà không nói gì về bảo hành -> vẫn 0 */
thu(()=>Cust.ghiHangMuc(c,{tuRang:'36'},'Trám răng',{tooth:'36',status:'Đang điều trị'},'Răng 36'));
t=ctx.layDb().treatments.find(x=>x.tooth==='36');
kiem('ghi lai khong mat bao hanh', t.baoHanh===1 && t.price===0 && t.status==='Đang điều trị');

/* 4. Sửa dịch vụ: tick bảo hành -> 0; bỏ tick -> tính tiền lại */
const sua=(v)=>thu(()=>Treat.itemSave({preventDefault(){},target:{_v:v}},t2.id));
sua({name:'Trám răng',tooth:'46',donGia:'300.000',sl:'1',giamPct:'',giamTien:'',status:'Hoàn tất',baoHanh:'1'});
kiem('sua tick bao hanh: thanh tien 0', t2.price===0 && t2.baoHanh===1);
sua({name:'Trám răng',tooth:'46',donGia:'300000',sl:'1',giamPct:'',giamTien:'',status:'Hoàn tất'});
kiem('sua bo tick: tinh tien lai 300.000', t2.price===300000 && t2.baoHanh===0);

/* 5. Form có ô Bảo hành */
let html=''; App.modal=(a,b)=>{ html=b; };
ctx.layDb().treatments.find(x=>x.tooth==='36');
thu(()=>Treat.itemForm(t.id));
kiem('form sua co o Bao hanh da tick', html.includes('name="baoHanh"') && /name="baoHanh" value="1" checked/.test(html));
kiem('o bao hanh co chu khong tinh phi', Treat.oBaoHanh(false,'').includes('không tính phí'));
