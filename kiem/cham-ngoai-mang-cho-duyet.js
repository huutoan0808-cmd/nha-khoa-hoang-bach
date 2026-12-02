/* Chấm công ngoài wifi phòng khám (5G, wifi nhà, tắt mạng) phải CHỜ QUẢN LÝ DUYỆT (v247).
   Trước đây app chỉ gắn nhãn "ngoài mạng" rồi vẫn tính công, còn "Cập nhật giờ ra" thì
   không kiểm mạng gì cả: về nhà bấm bằng 5G là được tính tới giờ đó. */
const fs=require('fs'), vm=require('vm'), path=require('path');
const G=path.join(__dirname,'..');
const pt=()=>({style:{},classList:{add(){},remove(){}},textContent:'',value:'',innerHTML:''});
const ctx={console,Date,JSON,Math,Set,Map,String,Object,Array,parseInt,parseFloat,isNaN,RegExp,
  document:{addEventListener(){},querySelector(){return null;},querySelectorAll(){return [];},
    getElementById(){return null;},createElement(){return pt();},body:{},documentElement:{style:{setProperty(){}}}},
  navigator:{userAgent:'node',onLine:true},
  localStorage:{getItem(){return null;},setItem(){},removeItem(){}},
  location:{href:'http://x/',search:'',hash:''},setTimeout:()=>0,clearTimeout,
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
vm.runInContext('App.toast=function(m){globalThis._toast=m;};App.render=function(){};App.closeModal=function(){};App.modal=function(){};save=function(){};',ctx);

const bai=[];
const kiem=(t,ok,them)=>{bai.push(!!ok);console.log((ok?'DAT  ':'HONG ')+t+(them?'   — '+them:''));};
const T=vm.runInContext('todayISO()',ctx);
let gio='07:00', mang='clinic';
Att.checkNetwork=async()=>mang;
const dat=async(g,m)=>{ ctx._gio=g; gio=g; mang=m; await Att.record('a',true); };

const moi=(wifiIp)=>ctx.datDb({
  clinic:{wifiIp, caSangVao:'07:00',caSangRa:'12:00',caChieuVao:'13:00',caChieuRa:'17:00', treCho:5},
  customers:[], receipts:[], treatments:[], appointments:[], services:[],
  congViec:[], baoCao:[], thongBao:[], nghiPhep:[], cskh:[], chi:[], chiVanHanh:[],
  inventory:[], bangLuong:[], bonuses:[], giaLab:[], quyTrinh:[],
  staff:[{id:'a', name:'Nhan Vien A', role:'Phụ tá', email:'ql@vi-du.test', perm:'quanly', active:true}],
  attLog:[]});
const log=()=>Att.logOf('a',T);

(async()=>{
console.log('--- 1. Dung wifi phong kham: ghi thang nhu cu ---');
moi('1.2.3.4');
await dat('07:00','clinic'); await dat('17:00','clinic');
kiem('vao/ra ghi thang', log().inAt==='07:00' && log().outAt==='17:00' && !log().cho);
kiem('du 1 cong', Math.abs(Att.tinh(log()).cong-1)<1e-9, Att.tinh(log()).cong);

console.log('\n--- 2. Ra ca tai phong kham, ve nha CAP NHAT GIO RA bang 5G ---');
await dat('21:30','outside');
kiem('>>> gio ra da duyet KHONG bi doi', log().outAt==='17:00', log().outAt);
kiem('gio 21:30 nam cho duyet', Att.choCua(log(),'ra') && Att.choCua(log(),'ra').gio==='21:30');
kiem('bao cho nhan vien biet la cho duyet', /chờ quản lý duyệt/.test(ctx._toast), ctx._toast);
kiem('quan ly thay trong danh sach cho duyet', Att.tatCaCho().length===1 && /Chấm công chờ duyệt \(1\)/.test(Att.choDuyetHTML()));
await Att.duyet('a',T,'ra',false);
kiem('khong duyet: van giu 17:00, het cho', log().outAt==='17:00' && !log().cho);
kiem('ghi lai trong ghi chu ai khong duyet', /Không duyệt giờ ra 21:30/.test(log().note||''), log().note);

console.log('\n--- 3. Vao ca bang 5G: chua tinh cong toi khi duyet ---');
moi('1.2.3.4');
await dat('07:02','outside');
kiem('chua co gio vao chinh thuc', log().inAt==='' && Att.choCua(log(),'vao').gio==='07:02');
kiem('chua tinh cong', Att.tinh(log()).phut===0);
kiem('nut tiep theo la Ra ca (khong bat vao ca lan nua)', Att.daVao(log()) && !Att.daRa(log()));
await dat('17:00','clinic');
kiem('ra ca o phong kham ghi thang', log().outAt==='17:00');
kiem('van chua tinh cong vi gio vao chua duyet', Att.tinh(log()).phut===0);
kiem('tong thang chua dem ngay nay', Att.summary('a',T.slice(0,7)).days===0);
await Att.duyet('a',T,'vao',true);
kiem('duyet xong: gio vao 07:02, du cong', log().inAt==='07:02' && Math.abs(Att.tinh(log()).cong-1)<1e-9);
kiem('ghi chu ghi lai da duyet', /Duyệt giờ vào 07:02/.test(log().note||''));

console.log('\n--- 4. Tat mang (khong hoi duoc IP) cung phai cho duyet ---');
moi('1.2.3.4');
await dat('07:00','clinic'); await dat('16:00','unknown');
kiem('gio ra khi khong ro mang -> cho duyet', log().outAt==='' && Att.choCua(log(),'ra').gio==='16:00');
await dat('17:05','clinic');
kiem('chấm lai o phong kham thi bo gio cho cu', log().outAt==='17:05' && !log().cho);

console.log('\n--- 5. Chua dat IP phong kham: giu nhu cu (khong co gi de doi chieu) ---');
moi('');
await dat('07:00','unknown'); await dat('17:00','unknown');
kiem('ghi thang', log().inAt==='07:00' && log().outAt==='17:00' && !log().cho);

console.log('\n--- 6. Khong phai quan ly thi khong duyet duoc ---');
moi('1.2.3.4');
await dat('07:00','outside');
vm.runInContext("db.staff[0].perm='trothu'",ctx);
await Att.duyet('a',T,'vao',true);
kiem('tro thu bam duyet khong an thua', log().inAt==='' && Att.choCua(log(),'vao'));
kiem('tro thu khong thay bang cho duyet', Att.choDuyetHTML()==='');
vm.runInContext("db.staff[0].perm='quanly'",ctx);

console.log('\n--- 7. Quan ly sua tay gio vao thi gio cho cua muc do coi nhu xong ---');
const f={preventDefault(){}, target:{}};
ctx.FormData=function(){return {entries(){return Object.entries({inAt:'07:10',outAt:'',note:''});}};};
vm.runInContext('FormData=globalThis.FormData',ctx);
Att.editSave(f,'a',T);
kiem('sua tay: gio vao 07:10, het cho', log().inAt==='07:10' && !log().cho);

console.log('\n--- 8. Man hinh hien gio cho duyet ---');
moi('1.2.3.4');
await dat('07:00','clinic'); await dat('17:00','clinic'); await dat('22:00','outside');
vm.runInContext("App.state.hrTab='attendance';",ctx);
const html=SCREENS.hr();
kiem('bang hom nay hien "22:00 chờ duyệt"', /22:00 chờ duyệt/.test(html));
kiem('bang cho duyet co nut Duyet', /Att\.duyet\('a','[^']+','ra',true\)/.test(html));

console.log('\n--- 9. Dong bo len may chu khong lam mat gio cho duyet ---');
const c2={console,JSON,String,Array,Object,Date,localStorage:{getItem(){return null;},setItem(){}},
  sessionStorage:{getItem(){return null;},setItem(){},removeItem(){}},location:{href:''}};
c2.globalThis=c2; c2.window=c2; vm.createContext(c2);
vm.runInContext(fs.readFileSync(path.join(G,'cloud.js'),'utf8')+';globalThis.Cloud=Cloud;',c2);
let gui=null; c2.Cloud.auth=async(u,o)=>{ if(o&&o.body) gui=o.body; return gui; };
await c2.Cloud.pushAtt([log()]);
kiem('day len: cot ip cho danh sach cho', String(gui[0].ip).startsWith('cho:'));
c2.Cloud.auth=async()=>gui.map(r=>Object.assign({id:'x'},r));
const ve=await c2.Cloud.pullAtt();
kiem('keo ve: con nguyen gio cho duyet', ve[0].cho && ve[0].cho[0].gio==='22:00' && ve[0].ip==='', JSON.stringify(ve[0].cho));
kiem('keo ve: gio da duyet khong doi', ve[0].outAt==='17:00');
c2.Cloud.auth=async(u,o)=>{ if(o&&o.body) gui=o.body; return gui; };
await c2.Cloud.pushAtt([{staffId:'a',date:T,inAt:'07:00',outAt:'17:00',ip:'',net:'clinic'}]);
kiem('het cho thi cot ip ve rong', gui[0].ip===null);

const hong=bai.filter(x=>!x).length;
console.log('\n'+(hong?('HONG '+hong+'/'+bai.length):('DAT HET '+bai.length+'/'+bai.length)));
process.exit(hong?1:0);
})().catch(e=>{console.log('LOI: '+e.stack);process.exit(1);});
