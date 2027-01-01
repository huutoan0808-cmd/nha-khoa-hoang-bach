/* Thông báo: bấm vào thì đi tới đúng chỗ phải xử lý; có nút xoá từng cái + xoá hết cái đã đọc. */
const fs=require('fs'), vm=require('vm'), path=require('path');
const G=path.join(__dirname,'..');
const pt=()=>({style:{},classList:{add(){},remove(){}},textContent:'',value:'',innerHTML:'',querySelector(){return null;}});
const ctx={
  console,setTimeout:(f)=>{f();return 0;},clearTimeout,setInterval:()=>0,clearInterval,
  Date,JSON,Math,Set,Map,String,Object,Array,parseInt,parseFloat,isNaN,RegExp,
  document:{addEventListener(){},querySelectorAll(){return [];},querySelector(){return null;},
    getElementById(id){if(id==='cvChuong')return {style:{},querySelector(){return null;}};
      if(ctx.__CO&&!ctx.__CO.includes(id))return null;
      ctx.__CUON=id;return {style:{},scrollIntoView(o){ctx.__GIUA=o&&o.block;},querySelector(){return null;},
        classList:{add(c){ctx.__NHAY=c;},remove(){}}};},createElement(){return pt();},body:{},documentElement:{style:{setProperty(){}}}},
  navigator:{userAgent:'node',onLine:true},
  localStorage:{getItem(){return null;},setItem(){},removeItem(){}},
  location:{href:'http://x/',search:'',hash:''},requestAnimationFrame:()=>0,
  fetch(){return Promise.reject(new Error('x'));},
  crypto:{getRandomValues(a){for(let i=0;i<a.length;i++)a[i]=(Math.random()*256)|0;return a;}},
  Cloud:{configured(){return true;},loggedIn(){return true;},who(){return ctx.__AI;}},
  Sync:{status(){return{k:'ok',t:''};},snapshot(){}},
  confirm:(m)=>{ctx.__HOI=m;return ctx.__OK!==false;},alert(){},
};
ctx.window=ctx;ctx.globalThis=ctx;ctx.self=ctx;
ctx.FormData=function(t){this._e=Object.entries(t.__d||{});};
ctx.FormData.prototype.entries=function(){return this._e;};
vm.createContext(ctx);
for(const f of ['config.js','danhgia.js','congviec.js'])
  vm.runInContext(fs.readFileSync(path.join(G,f),'utf8'),ctx,{filename:f});
try{ vm.runInContext(fs.readFileSync(path.join(G,'app.js'),'utf8')
  +';try{ globalThis.Nghi=Nghi; globalThis.CV=CV; globalThis.App=App; globalThis.Att=Att; globalThis.datDb=v=>{db=v;}; }catch(e){}',ctx,{filename:'app.js'}); }
catch(e){ console.log('(app.js dung giua duong): '+e.message.split('\n')[0]); }
const {Nghi,CV,App,Att}=ctx;
if(!Nghi||!CV){console.log('THAT BAI');process.exit(1);}
vm.runInContext('App.modal=function(t,b){globalThis.__HOP=b;};App.toast=function(m){globalThis.__TOAST=m;};App.render=function(){};'
  +'App.closeModal=function(){};save=function(){};App.go=function(p){globalThis.__DI=p;};'
  +'Nghi.xem=function(id){globalThis.__XEM=id;};CV.xemBaoCao=function(id){globalThis.__BC=id;};',ctx);

const bai=[];
const kiem=(t,ok,them)=>{bai.push(!!ok);console.log((ok?'DAT  ':'HONG ')+t+(them?'   — '+them:''));};
const ISO=d=>new Date(Date.now()+d*86400000).toISOString().slice(0,10);
const sach=()=>{['__DI','__XEM','__BC','__CUON','__TOAST','__HOP','__CO','__GIUA','__NHAY'].forEach(k=>ctx[k]=undefined);};
const nen=()=>ctx.datDb({
  clinic:{}, staff:[
    {id:'q',name:'Quan Ly',role:'Quản lý',email:'ql@vi-du.test',perm:'quanly',active:true},
    {id:'t1',name:'Thao',  role:'Phụ tá', email:'t1@vi-du.test',perm:'trothu',active:true},
    {id:'t2',name:'Ngan',  role:'Phụ tá', email:'t2@vi-du.test',perm:'trothu',active:true},
    {id:'t3',name:'Vi',    role:'Phụ tá', email:'t3@vi-du.test',perm:'trothu',active:true},
  ],
  customers:[],receipts:[],treatments:[],appointments:[],congViec:[],baoCao:[],thongBao:[],
  nghiPhep:[], cskh:[], chi:[], chiVanHanh:[], inventory:[], services:[],
});
const db=()=>vm.runInContext('db',ctx);
const tb=()=>db().thongBao;

console.log('--- 1. Don nghi gap -> thong bao mang ma don, bam vao mo dung don ---');
nen(); ctx.__AI='t1@vi-du.test';
Nghi.save({preventDefault(){},target:{__d:{staffId:'t1',loai:'Cả ngày',tuNgay:ISO(1),lyDo:'Con om'}}},'');
kiem('don gap khong duoc nhan, quan ly co thong bao', db().nghiPhep.length===0 && tb()[0] && tb()[0].loai==='nghichan');
ctx.__AI='ql@vi-du.test'; sach(); CV.moThongBao(tb()[0].id);
kiem('bam vao toi tab Nghi phep', ctx.__DI==='hr' && App.state.hrTab==='nghiphep');
/* đơn chờ duyệt từ trước vẫn phải mở đúng đơn */
const maDon='cho1'; db().thongBao.length=0;
db().nghiPhep.push({id:maDon,staffId:'t1',loai:'Cả ngày',tuNgay:ISO(1),trangThai:'Chờ duyệt'});
ctx.__AI='t1@vi-du.test'; CV.baoQuanLy('nghi','Thao xin nghi',maDon);
kiem('thong bao co ref = ma don', tb()[0] && tb()[0].ref===maDon);
ctx.__AI='ql@vi-du.test'; sach();
CV.moThongBao(tb()[0].id);
kiem('di toi trang Nhan su', ctx.__DI==='hr');
kiem('mo tab Nghi phep', App.state.hrTab==='nghiphep');
kiem('mo dung don', ctx.__XEM===maDon);
kiem('danh dau da doc', tb()[0].daDoc===true);

console.log('\n--- 2. Thong bao CU khong co ref: do theo ten + ngay ---');
nen();
db().nghiPhep.push({id:'d1',staffId:'t2',loai:'Cả ngày',tuNgay:ISO(2),trangThai:'Chờ duyệt'});
db().nghiPhep.push({id:'d2',staffId:'t3',loai:'Cả ngày',tuNgay:ISO(2),trangThai:'Chờ duyệt'});
const ngay=vm.runInContext(`fmtD('${ISO(2)}')`,ctx);
db().thongBao.push({id:'c1',choAi:'q',loai:'nghi',noiDung:'Vi xin cả ngày '+ngay+' (báo gấp). Cần duyệt.',luc:new Date().toISOString(),daDoc:false});
sach(); CV.moThongBao('c1');
kiem('tim ra don cua Vi (khong nham Ngan)', ctx.__XEM==='d2', ctx.__XEM);

console.log('\n--- 3. Cham cong khong duoc duyet -> tab Cham cong ---');
nen();
db().thongBao.push({id:'c2',choAi:'t1',loai:'nghi',noiDung:'Chấm công giờ ra 14:29 ngày 04/12/2026 KHÔNG được duyệt.',luc:new Date().toISOString(),daDoc:false});
ctx.__AI='t1@vi-du.test'; sach(); CV.moThongBao('c2');
kiem('thong bao cu loai nghi nhung la cham cong -> tab attendance', App.state.hrTab==='attendance', App.state.hrTab);
kiem('khong mo nham don nghi', ctx.__XEM===undefined);
db().thongBao.push({id:'c3',choAi:'q',loai:'chamcong',noiDung:'Thao chấm công ngoài mạng',ref:ISO(0),luc:new Date().toISOString(),daDoc:false});
ctx.__AI='ql@vi-du.test'; sach(); CV.moThongBao('c3');
kiem('tro thang toi DONG cua Thao ngay do', ctx.__CUON==='cc-t1-'+ISO(0), ctx.__CUON);
kiem('cuon dong do ra giua man hinh', ctx.__GIUA==='center', ctx.__GIUA);
kiem('dong do nhap nhay', ctx.__NHAY==='nhay-toi', ctx.__NHAY);
db().thongBao.push({id:'c3b',choAi:'q',loai:'chamcong',noiDung:'Ngan chấm công lúc 07:40',ref:ISO(0),tuAi:'t2',luc:new Date().toISOString(),daDoc:false});
sach(); CV.moThongBao('c3b');
kiem('dung nguoi cham (tuAi) chu khong nham Thao', ctx.__CUON==='cc-t2-'+ISO(0), ctx.__CUON);
sach(); ctx.__CO=['theChoDuyetCong']; CV.moThongBao('c3');
kiem('dong da duyet roi -> lui ve the cho duyet', ctx.__CUON==='theChoDuyetCong', ctx.__CUON);
db().attLog=[{staffId:'t1',date:ISO(0),inAt:'',cho:[{loai:'vao',gio:'07:31',net:'outside'}]}];
kiem('bang cho duyet co ma dong cc-t1-ngay', (Att.choDuyetHTML()||'').includes('id="cc-t1-'+ISO(0)+'"'));

console.log('\n--- 4. Viec duoc giao -> trang Cong viec, cuon toi dung viec ---');
nen();
db().congViec.push({id:'v1',tieuDe:'Goi khach',giaoCho:'t1',trangThai:'Chưa làm',han:ISO(0)});
db().thongBao.push({id:'c4',choAi:'t1',loai:'viec',noiDung:'Việc mới: Goi khach',ref:'v1',luc:new Date().toISOString(),daDoc:false});
ctx.__AI='t1@vi-du.test'; sach(); CV.moThongBao('c4');
kiem('tab congviec', App.state.hrTab==='congviec');
kiem('cvTab = viec cua toi', App.state.cvTab==='toi', App.state.cvTab);
kiem('cuon toi cv-v1', ctx.__CUON==='cv-v1', ctx.__CUON);
db().thongBao.push({id:'c5',choAi:'t1',loai:'viec',noiDung:'Việc mới: da xoa',ref:'khongco',luc:new Date().toISOString(),daDoc:false});
sach(); CV.moThongBao('c5');
kiem('viec da xoa -> bao cho biet', /không còn/.test(ctx.__TOAST||''), ctx.__TOAST);

console.log('\n--- 5. Bao cao cuoi ngay -> mo dung bao cao ---');
nen();
db().baoCao.push({id:'b1',staffId:'t1',ngay:ISO(0)});
db().thongBao.push({id:'c6',choAi:'q',loai:'baocao',noiDung:'Thao gửi báo cáo',ref:'b1',luc:new Date().toISOString(),daDoc:false});
ctx.__AI='ql@vi-du.test'; sach(); CV.moThongBao('c6');
kiem('cvTab = bc', App.state.cvTab==='bc');
kiem('mo bao cao b1', ctx.__BC==='b1');

console.log('\n--- 6. Xoa thong bao ---');
nen();
['a','b','c'].forEach((k,i)=>db().thongBao.push({id:k,choAi:'q',loai:'viec',noiDung:'tb '+k,luc:new Date().toISOString(),daDoc:i<2}));
db().thongBao.push({id:'khac',choAi:'t1',loai:'viec',noiDung:'cua nguoi khac',luc:new Date().toISOString(),daDoc:true});
ctx.__AI='ql@vi-du.test'; sach();
CV.hopThongBao();
kiem('hop co nut xoa tung cai', /CV\.xoaTB\('a'\)/.test(ctx.__HOP||''));
kiem('hop co nut Xoa thong bao da doc', /Xoá thông báo đã đọc/.test(ctx.__HOP||''));
CV.xoaTB('c');
kiem('xoa 1 cai', !tb().some(x=>x.id==='c') && tb().length===3, tb().length);
ctx.__OK=true; CV.xoaDaDoc();
kiem('xoa da doc chi xoa cua minh', tb().length===1 && tb()[0].id==='khac', JSON.stringify(tb().map(x=>x.id)));
kiem('hoi truoc khi xoa', /Xoá 2 thông báo/.test(ctx.__HOI||''), ctx.__HOI);

const dat=bai.filter(Boolean).length;
console.log('\n'+(dat===bai.length?'DAT HET ':'')+dat+'/'+bai.length+' dat');
process.exit(dat===bai.length?0:1);
