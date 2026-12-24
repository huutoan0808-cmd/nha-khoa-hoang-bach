/* Trang khách tự đặt hẹn (#book): giờ trống phải đúng, và không được đụng vào lịch thật */
const fs=require('fs'), vm=require('vm'), path=require('path');
const G=path.join(__dirname,'..');
const pt=()=>({style:{},classList:{add(){},remove(){}},textContent:'',value:'',innerHTML:'',querySelector(){return null;}});
const O={};
/* Đồng hồ giả: new Date() luôn là 24/12/2026, giờ lấy theo ctx.gio */
const RD=Date;
class DongHo extends RD{ constructor(...a){ if(a.length) super(...a); else super('2026-12-24T'+(ctx.gio||'09:00')+':00'); }
  static now(){ return RD.now(); } }
const ctx={
  console,setTimeout:()=>0,clearTimeout,setInterval:()=>0,clearInterval,
  Date:DongHo,JSON,Math,Set,Map,String,Object,Array,parseInt,parseFloat,isNaN,RegExp,
  document:{addEventListener(){},querySelectorAll(){return [];},querySelector(){return null;},
    getElementById(id){return O[id]||null;},createElement(){return pt();},body:{},documentElement:{style:{setProperty(){}}}},
  navigator:{userAgent:'node',onLine:true},
  localStorage:{getItem(){return null;},setItem(){},removeItem(){}},
  location:{href:'http://x/',search:'',hash:''},requestAnimationFrame:()=>0,
  fetch(){return Promise.reject(new Error('x'));},
  crypto:{getRandomValues(a){for(let i=0;i<a.length;i++)a[i]=i;return a;}},
  Cloud:{configured(){return false;},loggedIn(){return false;},who(){return '';}},
  Sync:{status(){return{k:'ok',t:''};},snapshot(){}},
  confirm:()=>true,alert(){},
};
ctx.window=ctx;ctx.globalThis=ctx;ctx.self=ctx;
vm.createContext(ctx);
for(const f of ['config.js','danhgia.js'])
  vm.runInContext(fs.readFileSync(path.join(G,f),'utf8'),ctx,{filename:f});
try{ vm.runInContext(fs.readFileSync(path.join(G,'app.js'),'utf8')
  +';try{ globalThis.Att=Att; globalThis.DatHen=DatHen; globalThis.App=App; globalThis.layDb=()=>db; globalThis.datDb=v=>{db=v;}; }catch(e){}',ctx,{filename:'app.js'}); }
catch(e){ console.log('(app.js dung giua duong): '+e.message.split('\n')[0]); }
const {Att,DatHen,App}=ctx;
if(!DatHen||!DatHen.napGio){console.log('THAT BAI');process.exit(1);}
vm.runInContext('App.toast=t=>{globalThis.bao=t;};App.render=function(){};save=function(){};',ctx);
const bai=[];
const kiem=(t,ok,them)=>{bai.push(!!ok);console.log((ok?'DAT  ':'HONG ')+t+(them?'   — '+them:''));};
const LICH=[{id:'that',date:'2026-12-25',time:'09:00'}], YC=[{id:'yc'}];
const tuan={};for(let i=0;i<7;i++)tuan[i]={sangVao:'08:00',sangRa:'12:00',chieuVao:'13:30',chieuRa:i===6?'17:00':'19:00'};
ctx.datDb({clinic:{caTuan:tuan,soGhe:2},staff:[],customers:[],receipts:[],treatments:[],attLog:[],appointments:LICH,datlich:YC});
ctx.gio='09:00';
const ghe=DatHen.soGhe(), T5='2026-12-24', T6='2026-12-25', T7='2026-12-26';
/* ô giả: slot.chon có mặt khi HTML có nút đang chọn */
O.bkSlot={innerHTML:'',querySelector(){return / chon"/.test(this.innerHTML)?{}:null;}};
O.bkGio={value:''}; O.bkCa={innerHTML:''};
const tra={}; let gui=[], loi=false;
ctx.Cloud.configured=()=>true; ctx.Cloud.cfg={key:'k'};
ctx.Cloud.req=(u,o)=>{ if(/gio_ban/.test(u)) return loi?Promise.reject(new Error('x')):Promise.resolve(tra[o.body.ngay]||[]).then(x=>x);
  gui.push(o.body[0]); return Promise.resolve(); };
const con=(ngay,hm)=>(DatHen.slotTrong(ngay,(DatHen._ban[ngay]||{ds:[]}).ds,30).find(x=>x.hm===hm)||{}).con;
const n=k=>Array.from({length:k},()=>1);
(async()=>{
  kiem('T7 het gio 17:00, T6 het 19:00', !DatHen.khungGio(T7).includes(17*60) && DatHen.khungGio(T6).includes(18*60+30));
  kiem('bo gio nghi trua', !DatHen.khungGio(T6).includes(12*60));
  kiem('chua tai xong thi bao dang tai', /Đang tải/.test(DatHen.slotHTML(T6)));
  tra[T6]=n(ghe).map(()=>({gio:'08:15',dur:30}));
  await DatHen.doiNgay(T6);
  kiem('hen 08:15 chiem ca 08:00 va 08:30', con(T6,'08:00')===0&&con(T6,'08:30')===0&&con(T6,'09:00')===ghe);
  kiem('ve lai khung gio ngay T6', /disabled[^>]*>\s*08:00/.test(O.bkSlot.innerHTML.replace(/\n/g,' ')));
  kiem('dong gio lam theo ngay chon', /25\/12/.test(O.bkCa.innerHTML), O.bkCa.innerHTML);
  tra[T7]=[{gio:'08:00',dur:90}]; await DatHen.taiLich(T7);
  kiem('hen 90 phut chiem 3 khung, moi khung 1 cho', ['08:00','08:30','09:00'].every(x=>con(T7,x)===ghe-1)&&con(T7,'09:30')===ghe);
  kiem('>>> KHONG dung vao lich that', ctx.layDb().appointments===LICH && ctx.layDb().datlich===YC && LICH.length===1);
  /* tra loi muon cua ngay cu */
  let mo; tra['2026-12-28']=new Promise(r=>{mo=r;});
  const p=DatHen.doiNgay('2026-12-28'); await DatHen.doiNgay(T6); const truoc=O.bkSlot.innerHTML;
  mo([]); await p; kiem('tra loi muon cua ngay cu khong de ngay moi', O.bkSlot.innerHTML===truoc);
  /* gio dang chon */
  O.bkGio.value='10:00'; DatHen.veSlot(); kiem('ve lai van giu gio dang chon con trong', O.bkGio.value==='10:00');
  O.bkGio.value='08:00'; DatHen.veSlot(); kiem('gio dang chon vua kin thi bo chon', O.bkGio.value==='');
  /* het gio */
  ctx.gio='18:45'; await DatHen.doiNgay(T5);
  kiem('cuoi ngay bao het gio, khong bao kin', /đã hết giờ/.test(O.bkSlot.innerHTML), O.bkSlot.innerHTML);
  kiem('ngay da qua khong dat duoc', /đã qua/.test(DatHen.slotHTML.call(Object.assign(Object.create(DatHen),{_ban:{'2026-12-23':{ds:[]}}}),'2026-12-23')));
  ctx.gio='09:00'; tra['2026-12-29']=n(ghe).map(()=>({gio:'08:00',dur:720})); await DatHen.doiNgay('2026-12-29');
  kiem('kin that thi bao kin', /đã kín/.test(O.bkSlot.innerHTML));
  loi=true; await DatHen.doiNgay('2026-12-30');
  kiem('mat mang van cho chon gio', /slot-ds/.test(O.bkSlot.innerHTML)); loi=false;
  await DatHen.doiNgay(''); kiem('xoa ngay thi ve hom nay', /hôm nay/.test(O.bkCa.innerHTML));
  /* gui */
  const f=d=>{ctx.FormData=function(){return{entries:()=>Object.entries(d)[Symbol.iterator](),[Symbol.iterator]:()=>Object.entries(d)[Symbol.iterator](),get:k=>d[k]};};ctx.Object=Object;return{preventDefault(){},target:{}};};
  const d={ten:'Khach Thu',sdt:'0900000000',ngay:T6,gio:'08:30'};
  await DatHen.gui(f(d)); kiem('gio kin thi khong gui', gui.length===0, ctx.bao);
  await DatHen.gui(f({...d,gio:'10:00'})); kiem('gio trong thi gui mot yeu cau', gui.length===1&&gui[0].gio==='10:00', JSON.stringify(gui[0]));
  /* SQL hai noi giong nhau */
  const cat=s=>{s=s.replace(/\r/g,'');const i=s.indexOf('create or replace function gio_ban');return s.slice(i,s.indexOf('$$;',i));};
  const a=cat(DatHen.SQL), b=cat(fs.readFileSync(path.join(G,'supabase-go-quao.sql'),'utf8'));
  kiem('SQL trong app va tep Go Quao giong het', a===b);
  kiem('SQL doc bang emr va loc hen huy', /from emr/.test(a)&&/'Hủy'/.test(a));
  const hong=bai.filter(x=>!x).length; console.log('\n'+(bai.length-hong)+'/'+bai.length+' dat'); process.exit(hong?1:0);
})();
