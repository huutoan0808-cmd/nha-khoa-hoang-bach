/* Hai bác sĩ cùng làm một buổi: hoa hồng công đoạn chia đôi (v329) */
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
const gan=(a,b)=>Math.abs(a-b)<0.01;
const cu='2026-12-20', moi='2027-01-02';
const nv=[{id:'A',name:'BS An',role:'Bác sĩ',nhomHH:10},{id:'B',name:'BS Bình',role:'Bác sĩ',nhomHH:30},
  {id:'C',name:'BS Chi',role:'Bác sĩ',nhomHH:10},{id:'D',name:'BS Dũng',role:'Bác sĩ',nhomHH:10,active:false}];
const nen=(treatments,dienBien,staff)=>{ ctx.datDb(Object.assign({},goc,{episodes:[],services:[],staff:staff||nv,
  customers:[{id:'k',name:'K',record:{dienBien:dienBien||[]}}],
  quyTrinh:[{id:'q1',ten:'Sứ',nhom:['Sứ'],buoc:[{b:'b1',t:'Mài cùi',p10:5,p30:15},{b:'b2',t:'Gắn sứ',tien:100000}]}],
  receipts:[{id:'r1',customerId:'k',date:'2026-12-01',amount:5000000}],treatments})); QT._thu=null; };
const t=(cd,them)=>Object.assign({id:'t1',customerId:'k',name:'Sứ',group:'Sứ',tooth:'12',price:2000000,
  status:'Đang điều trị',date:cu,doctorId:'A',cd},them||{});
const hh=(s,m)=>{QT._thu=null; return QT.hoaHong(s,m||'2026-12');};

/* ---- tiền ---- */
nen([t([{b:'b1',s:'A',d:cu}])]); const a1=hh('A');
nen([t([{b:'b1',s:'B',d:cu}])]); const b1=hh('B');
nen([t([{b:'b2',s:'A',d:cu}])]); const k1=hh('A');
kiem('mot nguoi: co tien, muc 30% cao hon 10%  '+[a1,b1,k1], a1>0 && b1>a1 && k1===100000);
nen([t([{b:'b1',s:'A',s2:'B',d:cu},{b:'b2',s:'A',s2:'B',d:cu}])]);
kiem('hai nguoi: moi nguoi nua muc cua chinh minh', gan(hh('A'),a1/2+50000) && gan(hh('B'),b1/2+50000));
kiem('bang luong: co dong cua tung nguoi, ghi ten nguoi cung lam', QT.congThang('2026-12','B').length===2
  && QT.congThang('2026-12','B').every(x=>x.chung==='A') && QT.congThang('2026-12').length===4);
nen([t([{b:'b1',s:'A',s2:'A',d:cu}])]); kiem('s2 trung s: van tron mot phan', gan(hh('A'),a1));
nen([t([{b:'b1',s:'A',d:cu}])]); kiem('ca cu khong co nguoi thu 2: khong co nhan chia doi', !('chung' in QT.congThang('2026-12')[0]));

/* ---- lưu diễn biến ---- */
const luu=(vid,bs,bs2,tick,ngay)=>Cust.visitSave({preventDefault(){},target:{_v:{date:ngay||cu,doctorId:bs,doctor2Id:bs2,trangThaiDV:''},
  querySelectorAll:q=>(q.includes('treatmentIds')?['t1']:tick).map(value=>({value}))}},vid,'k');
const buoi=()=>ctx.layDb().customers[0].record.dienBien;
const ai=b=>{ const x=ctx.layDb().treatments[0].cd.find(x=>x.b===b); return x?x.s+('s2' in x?'+'+x.s2:'')+' '+x.d:'-'; };
nen([t([])]); luu('','A','B',['b1']);
kiem('luu buoi hai bac si', ai('b1')==='A+B '+cu && buoi()[0].doctor2Id==='B');
const v1=buoi()[0].id;
luu(v1,'A','',['b1']); kiem('bo bac si 2: ve mot minh A', ai('b1')==='A '+cu);
luu(v1,'A','B',['b1']); kiem('mo lai them bac si 2', ai('b1')==='A+B '+cu);
luu(v1,'B','A',['b1']); kiem('doi cho hai o: van hai nguoi', ai('b1')==='B+A '+cu);
luu(v1,'B','A',[]); kiem('bo tick: go cong doan', ai('b1')==='-');
nen([t([])]); luu('','','B',['b1']); kiem('chi chon o thu 2: thanh bac si chinh', ai('b1')==='B '+cu && buoi()[0].doctorId==='B' && !buoi()[0].doctor2Id);
nen([t([])]); luu('','A','A',['b1']); kiem('hai o cung mot nguoi: la mot nguoi', ai('b1')==='A '+cu && !buoi()[0].doctor2Id);
nen([t([])]); luu('','A','',['b1']); const va=buoi()[0].id; luu('','A','B',['b1'],moi);
kiem('buoi sau hai nguoi tick buoc cua A: chuyen sang A+B', ai('b1')==='A+B '+moi);
luu(va,'A','',['b1']); kiem('mo lai buoi cu: khong gianh ve', ai('b1')==='A+B '+moi);
luu('','A','',['b1'],'2027-01-03'); kiem('A da co phan: tick lai khong doi', ai('b1')==='A+B '+moi);

/* ---- ô tick ---- */
const co=(bs,bs2)=>Cust.khoiCongDoanNhieu(['t1'],null,bs,[],bs2).includes('name="congDoan" value="b1"');
nen([t([{b:'b1',s:'A',s2:'B',d:cu}])]);
kiem('A+B da lam: an voi A, B, A+B; con voi C, A+C', !co('A')&&!co('B')&&!co('A','B')&&!co('B','A')&&co('C')&&co('A','C')&&co(''));
kiem('hien du hai ten', /BS An, BS Bình/.test(Cust.khoiCongDoanNhieu(['t1'],null,'C',[])));
nen([t([{b:'b1',s:'A',d:cu}])]);
kiem('A da lam: chon A+B van con o, nhac chia doi', co('A','B') && Cust.khoiCongDoanNhieu(['t1'],null,'A',[],'B').includes('chia đôi'));

/* ---- bảo hành ---- */
const bh=(s,s2)=>{ const o={b:'b2',s,d:moi}; if(s2)o.s2=s2; return t([o],{id:'w',price:0,baoHanh:1,date:moi,doctorId:s}); };
const thu=(s,s2,w)=>{ nen([t([Object.assign({b:'b2',s,d:cu},s2?{s2}:{})]),w]); return ['A','B','C'].map(x=>Math.round(hh(x,'2027-01'))).join(); };
const xem=(ten,co,can)=>kiem(ten+'  '+co, co===can);
xem('bao hanh A -> B', thu('A','',bh('B')), '-100000,100000,0');
xem('bao hanh A+B -> C', thu('A','B',bh('C')), '-50000,-50000,100000');
xem('bao hanh A -> A+B', thu('A','',bh('A','B')), '-50000,50000,0');
xem('bao hanh A+B -> B+A: khong doi', thu('A','B',bh('B','A')), '0,0,0');
xem('bao hanh A+B -> A', thu('A','B',bh('A')), '50000,-50000,0');
xem('bao hanh A+B -> B+C', thu('A','B',bh('B','C')), '-50000,0,50000');

/* ---- form Công đoạn ---- */
let form=''; App.modal=(a,b)=>{ form=String(a)+String(b); };
nen([t([{b:'b1',s:'A',s2:'B',d:cu},{b:'b2',s:'D',d:cu}])]);
QT.ghi('t1');
const o2=(form.match(/name="ng2_b1"[\s\S]*?<\/select>/)||[''])[0], od=(form.match(/name="ng_b2"[\s\S]*?<\/select>/)||[''])[0];
kiem('form cong doan: o thu 2 dang chon B', /value="B" selected/.test(o2) && form.includes('chia đôi'));
kiem('nguoi da nghi van con ten o buoc da lam, khong hien o buoc khac', /value="D" selected/.test(od) && !/value="D"/.test(o2));
const gt={ng_b1:'A',ng2_b1:'C',ngay_b1:cu,ng_b2:'B',ng2_b2:'B',ngay_b2:cu};
QT.ghiSave({preventDefault(){},target:{_v:{},elements:{},querySelector:q=>{const m=q.match(/name="(\w+)"/);return m&&gt[m[1]]!=null?{value:gt[m[1]],classList:{add(){},remove(){}}}:null;},
  querySelectorAll:()=>['b1','b2'].map(value=>({value,checked:true}))}},'t1');
kiem('luu form cong doan: '+ai('b1')+' | '+ai('b2'), ai('b1')==='A+C '+cu && ai('b2')==='B '+cu);
