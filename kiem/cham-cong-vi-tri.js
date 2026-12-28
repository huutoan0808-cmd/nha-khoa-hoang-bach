/* Chấm công theo vị trí điện thoại (v310): mạng khớp thì tính ngay, không thì hỏi vị trí. */
const fs=require('fs'), vm=require('vm'), path=require('path');
const G=path.join(__dirname,'..');
const pt=()=>({style:{},classList:{add(){},remove(){}},textContent:'',value:'',innerHTML:''});
/* GPS giả: `mau` là danh sách mẫu sẽ bắn ra; {loi:1} = từ chối quyền */
let mau=[], soHoi=0, conNghe=new Set(), sau=null;
const geo={ watchPosition(ok,hong){ const id=++soHoi; conNghe.add(id);
    mau.forEach((m,i)=>setTimeout(()=>{ if(!conNghe.has(id)) return; if(sau) sau();
      m.loi?hong({code:m.loi}):ok({coords:{latitude:m[0],longitude:m[1],accuracy:m[2]}}); },1+i*4)); return id; },
  clearWatch(id){ conNghe.delete(id); } };
const ctx={console,Date,JSON,Math,Set,Map,String,Object,Array,parseInt,parseFloat,isNaN,RegExp,
  document:{addEventListener(){},querySelector(){return null;},querySelectorAll(){return [];},
    getElementById(){return null;},createElement(){return pt();},body:{},documentElement:{style:{setProperty(){}}}},
  navigator:{userAgent:'node',onLine:true,geolocation:geo},
  localStorage:{getItem(){return null;},setItem(){},removeItem(){}},
  location:{href:'http://x/',search:'',hash:''},setTimeout:f=>setTimeout(f,60),clearTimeout,
  setInterval:()=>0,clearInterval,requestAnimationFrame:()=>0,
  fetch(){return Promise.reject(new Error('x'));},
  crypto:{getRandomValues(a){for(let i=0;i<a.length;i++)a[i]=i;return a;}},
  Cloud:{configured(){return true;},loggedIn(){return true;},who(){return 'ql@vi-du.test';},pushAtt:async()=>{}},
  Sync:{status(){return{k:'ok',t:''};},snapshot(){}},confirm:()=>true,alert(){}};
ctx.window=ctx;ctx.globalThis=ctx;ctx.self=ctx;
vm.createContext(ctx);
for(const f of ['config.js','danhgia.js','congviec.js','luong.js'])
  vm.runInContext(fs.readFileSync(path.join(G,f),'utf8'),ctx,{filename:f});
/* giờ "bây giờ" do bài kiểm quyết định */
const src=fs.readFileSync(path.join(G,'app.js'),'utf8').replace(/^const nowHM = .*$/m,'const nowHM = () => globalThis._gio;');
if(!src.includes('globalThis._gio')){console.log('THAT BAI: khong thay nowHM');process.exit(1);}
try{ vm.runInContext(src
  +';try{ globalThis.App=App; globalThis.SCREENS=SCREENS; globalThis.Att=Att; globalThis.datDb=v=>{db=v;}; globalThis.layDb=()=>db; }catch(e){}',
  ctx,{filename:'app.js'}); }catch(e){ console.log('(app.js dung giua duong): '+e.message.split('\n')[0]); }
const {Att,SCREENS}=ctx;
if(!Att||!Att.record){console.log('THAT BAI: khong nap duoc Att');process.exit(1);}
let toast='';
vm.runInContext('App.toast=function(m){globalThis._toast=m;};App.render=function(){};App.closeModal=function(){};App.modal=function(t,b){globalThis._hop=t+b;};save=function(){};',ctx);


const bai=[];
const kiem=(t,ok,them)=>{bai.push(!!ok);console.log((ok?'DAT  ':'HONG ')+t+(them!==undefined?'   — '+them:''));};
const T=vm.runInContext('todayISO()',ctx);
let mang='outside';
Att.checkNetwork=async()=>mang;
/* 0,001 độ vĩ ≈ 111 m. Toạ độ PK dưới đây là điểm bịa, không phải địa chỉ thật. */
const PK=[10.0,105.0], GAN=[10.0005,105.0,20], XA=[10.02,105.0,20], MO=[10.0005,105.0,900];
const moi=(cl={})=>{ ctx._hop=''; ctx._toast=''; soHoi=0; ctx.datDb({
  clinic:Object.assign({wifiIp:'1.2.3.4', viTri:'10.0, 105.0', banKinh:100, caSangVao:'07:00',caSangRa:'12:00',caChieuVao:'13:00',caChieuRa:'17:00', treCho:5},cl),
  customers:[], receipts:[], treatments:[], appointments:[], services:[], congViec:[], baoCao:[], thongBao:[], nghiPhep:[],
  cskh:[], chi:[], chiVanHanh:[], inventory:[], bangLuong:[], bonuses:[], giaLab:[], quyTrinh:[],
  staff:[{id:'a',name:'Nhan Vien A',role:'Phụ tá',email:'ql@vi-du.test',perm:'quanly',active:true},{id:'b',name:'Nhan Vien B',role:'Phụ tá',active:true}],
  attLog:[]}); };
const log=(i='a')=>Att.logOf(i,T);
const cham=async(g,m,gps,id='a')=>{ ctx._gio=g; mang=m; mau=gps; await Att.record(id,false); };

(async()=>{
console.log('--- 1. Doc toa do ---');
for(const [c,ok] of [['10.012345, 105.081234',1],['(10.01, 105.08)',1],['10.01 105.08',1],['105.08, 10.01',0],['10,01',0],['abc',0],['',0],['0,0',0]])
  kiem(JSON.stringify(c)+(ok?' nhan':' khong nhan'), !!Att.docToaDo(c)===!!ok);
const kc=Att.cachNhau({lat:10,lng:105},{lat:10.001,lng:105});
kiem('0,001 do vi ~ 111 m', Math.abs(kc-111.2)<0.5, kc.toFixed(1));

console.log('\n--- 2. Mang truoc, vi tri sau ---');
moi(); await cham('07:00','clinic',[XA]);
kiem('mang khop: khong hoi vi tri', soHoi===0 && log().inAt==='07:00');
moi(); await cham('07:00','outside',[GAN]);
kiem('>>> mang lech, dung trong ban kinh: tinh cong ngay', log().inAt==='07:00' && !log().cho);
kiem('khong hien hop canh bao', !ctx._hop);
await cham('17:00','unknown',[GAN]);
kiem('ra ca khi khong biet mang: tinh ngay, du cong', log().outAt==='17:00' && Math.abs(Att.tinh(log()).cong-1)<1e-9);
kiem('tat GPS sau khi xong', conNghe.size===0);
moi(); await cham('07:00','outside',[MO,XA.slice(0,2).concat(800),GAN]);
kiem('mau dau mo, mau sau ro: van dat', log().inAt==='07:00');
moi({wifiIp:''}); await cham('07:00','unknown',[XA]);
kiem('chi dat vi tri, khong dat mang: o xa van cho duyet', !log().inAt && !!Att.choCua(log(),'vao'));
moi({viTri:'',wifiIp:''}); await cham('07:00','unknown',[XA]);
kiem('chua dat gi: nhu cu, tinh thang', log().inAt==='07:00' && soHoi===0);
moi({viTri:''}); await cham('07:00','outside',[GAN]);
kiem('chua dat vi tri: nhu cu, cho duyet, khong hoi GPS', !log().inAt && soHoi===0 && !Att.choCua(log(),'vao').vt);

console.log('\n--- 3. Khong dat thi cho duyet, ghi ly do ---');
for(const [ten,gps,re] of [['o xa',[XA],/cách phòng khám khoảng 2,2 km/],['tu choi quyen',[{loi:1}],/chưa cho phép xem vị trí/],
  ['vi tri mo',[MO],/vị trí không đủ rõ/],['GPS loi',[{loi:2}],/không lấy được vị trí/]]){
  moi(); await cham('07:00','outside',gps);
  kiem(ten+': cho duyet', !log().inAt && Att.choCua(log(),'vao').gio==='07:00');
  kiem(ten+': ly do o toast, hop, bang duyet', re.test(ctx._toast)&&re.test(ctx._hop)&&re.test(Att.choDuyetHTML()), ctx._toast);
  kiem(ten+': KHONG luu toa do nhan vien', !/"(lat|lng)"|10\.0|105/.test(JSON.stringify(ctx.layDb().attLog)));
}
moi(); await cham('07:00','outside',[{loi:1}]);
kiem('tu choi: chi cach bat quyen', /iPhone/.test(ctx._hop)&&/Android/.test(ctx._hop));

console.log('\n--- 4. Thu lai vi tri ---');
mau=[GAN]; ctx._gio='07:03'; await Att.thuLaiViTri('a','vao');
kiem('>>> thu lai dat: giu gio bam dau, het cho, khong thanh ra ca', log().inAt==='07:00' && !log().cho && !log().outAt);
moi(); await cham('06:30','outside',[XA]);
Att.choCua(log(),'vao').luc=new Date(Date.now()-40*60000).toISOString();
mau=[GAN]; ctx._gio='07:10'; await Att.thuLaiViTri('a','vao');
kiem('>>> bam tu nha roi 40 phut sau moi toi: lay gio luc toi', log().inAt==='07:10', log().inAt);
moi(); await cham('07:00','outside',[{loi:1}]); mau=[XA]; await Att.thuLaiViTri('a','vao');
kiem('thu lai khong dat: van cho, ly do moi', !log().inAt && log().cho.length===1 && log().cho[0].vt.ly==='xa');
moi(); await cham('07:00','clinic',[]); await cham('17:00','outside',[{loi:1}]); mau=[GAN]; await Att.thuLaiViTri('a','ra');
kiem('thu lai gio ra', log().inAt==='07:00' && log().outAt==='17:00' && !log().cho);

console.log('\n--- 5. Bam hai lan, dong bo chen ngang ---');
moi(); ctx._gio='07:00'; mang='outside'; mau=[GAN];
await Promise.all([Att.record('a',false),Att.record('a',false)]);
kiem('>>> bam hai lan: chi vao ca, khong thanh ra ca', log().inAt==='07:00' && !log().outAt && ctx.layDb().attLog.length===1);
await cham('17:00','clinic',[]);
kiem('khoa duoc mo lai', log().outAt==='17:00');
moi(); sau=()=>{ sau=null; const d=ctx.layDb(); d.attLog=[{id:'x',staffId:'a',date:T,inAt:'07:00',outAt:'',net:'clinic'}]; };
await cham('17:00','outside',[GAN]); sau=null;
kiem('dong bo thay attLog giua chung: khong tao dong trung', ctx.layDb().attLog.length===1 && log().outAt==='17:00');

console.log('\n--- 6. Cai dat ---');
moi(); let o={value:''}; ctx.document.querySelectorAll=s=>/viTri/.test(s)?[o]:[];
mau=[[10.1,105.1,8]]; await Att.layViTriPK();
kiem('nut lay vi tri dien vao o, chua ghi', o.value==='10.100000, 105.100000' && ctx.layDb().clinic.viTri==='10.0, 105.0');
o.value=''; mau=[[10.1,105.1,500]]; await Att.layViTriPK();
kiem('qua mo: khong dien', o.value==='' && /chưa đủ rõ/.test(ctx._toast));

const h=bai.filter(x=>!x).length;
console.log('\n'+(h?'HONG '+h+'/':'DAT HET ')+bai.length); process.exit(h?1:0);
})().catch(e=>{console.log('THAT BAI',e);process.exit(1);});
