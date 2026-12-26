/* Xoá lô kho (v298): cảnh báo trước, báo quản lý, ghi nhật ký. */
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
  +';try{ globalThis.Nghi=Nghi; globalThis.Inv=Inv; globalThis.CV=CV; globalThis.App=App; globalThis.Att=Att; globalThis.datDb=v=>{db=v;}; }catch(e){}',ctx,{filename:'app.js'}); }
catch(e){ console.log('(app.js dung giua duong): '+e.message.split('\n')[0]); }
const {Nghi,CV,App,Inv}=ctx;
if(!Nghi||!CV){console.log('THAT BAI');process.exit(1);}
vm.runInContext('App.modal=function(t,b){globalThis.__HOP=b;};App.toast=function(m){globalThis.__TOAST=m;};App.render=function(){};'
  +'App.closeModal=function(){};save=function(){};App.go=function(p){globalThis.__DI=p;};'
  +'Nghi.xem=function(id){globalThis.__XEM=id;};CV.xemBaoCao=function(id){globalThis.__BC=id;};',ctx);


const bai=[];
const kiem=(t,ok,them)=>{bai.push(!!ok);console.log((ok?'DAT  ':'HONG ')+t+(them?'   — '+them:''));};
const db=()=>vm.runInContext('db',ctx);
const nen=(ai,them)=>{ ctx.__AI=ai+'@vi-du.test'; ctx.__OK=true; ctx.__HOI=ctx.__DI=ctx.__HOP=undefined;
  ctx.datDb(Object.assign({clinic:{}, staff:[
    {id:'q', name:'Quan Ly', email:'ql@vi-du.test',perm:'quanly',active:true},
    {id:'q2',name:'Quan Hai',email:'q2@vi-du.test',perm:'quanly',active:true},
    {id:'q3',name:'Da Nghi', email:'q3@vi-du.test',perm:'quanly',active:false},
    {id:'l', name:'Le Tan',  email:'lt@vi-du.test',perm:'letan', active:true},
    {id:'t', name:'Tro Thu', email:'tt@vi-du.test',perm:'trothu',active:true}],
    customers:[],receipts:[],treatments:[],appointments:[],congViec:[],baoCao:[],thongBao:[],nghiPhep:[],
    cskh:[],chi:[],chiVanHanh:[],services:[],invLog:[],
    inventory:[{id:'a',name:'Gang tay <M>',unit:'hộp',stock:12,expiry:'2027-03-31',supplier:'NCC A',buy:50000},
      {id:'b',name:'Gang tay <M>',unit:'hộp',stock:3,expiry:'2027-09-30'},
      {id:'z',name:'Bong',unit:'gói',stock:0},{id:'am',name:'Kim',unit:'hộp',stock:-2}]},them)); };

console.log('--- 1. Le tan xoa lo ---');
nen('lt'); ctx.__OK=false; const truoc=JSON.stringify(db()); Inv.del('a');
kiem('canh bao neu ten, ton, han', /Gang tay <M>/.test(ctx.__HOI)&&/12 hộp/.test(ctx.__HOI)&&/31\/0?3\/2027/.test(ctx.__HOI));
kiem('canh bao noi ro khong lay lai duoc + quan ly duoc bao + nhat ky', /không lấy lại được/.test(ctx.__HOI)&&/Quản lý sẽ được báo/.test(ctx.__HOI)&&/Nhật ký/.test(ctx.__HOI));
kiem('bam Huy thi khong doi gi', JSON.stringify(db())===truoc);
ctx.__OK=true; Inv.del('a');
kiem('xoa dung lo a, con lo b', !db().inventory.some(x=>x.id==='a')&&db().inventory.some(x=>x.id==='b'));
const n=db().invLog[0]||{};
kiem('co dung 1 dong nhat ky', db().invLog.length===1);
kiem('nhat ky du ten, so, han, nguoi, ly do', n.name==='Gang tay <M>'&&n.qty===12&&n.sign===-1&&n.lots[0].expiry==='2027-03-31'&&n.staffName==='Le Tan'&&n.reason==='Xoá lô'&&n.ncc==='NCC A'&&n.gia===50000);
kiem('2 quan ly con lam deu duoc bao, nguoi nghi va le tan khong', db().thongBao.map(x=>x.choAi).join()==='q,q2');
kiem('noi dung bao co nguoi xoa va mat hang', /^Le Tan vừa xoá.*Gang tay <M> \(12 hộp/.test(db().thongBao[0].noiDung));
Inv.del('a');
kiem('bam lai lan nua khong ghi trung', db().invLog.length===1&&db().thongBao.length===2);

console.log('\n--- 2. Quan ly bam thong bao ---');
ctx.__AI='ql@vi-du.test'; CV.moThongBao(db().thongBao[0].id);
kiem('di toi Kho', ctx.__DI==='inventory');
kiem('mo nhat ky, thay dong Xoa lo, ten duoc lam sach', /Xoá lô/.test(ctx.__HOP)&&/Gang tay &lt;M&gt;/.test(ctx.__HOP)&&!/<M>/.test(ctx.__HOP));
kiem('danh dau da doc', db().thongBao[0].daDoc===true);

console.log('\n--- 3. Truong hop le ---');
nen('ql'); Inv.del('b');
kiem('quan ly tu xoa: chi bao quan ly con lai', db().thongBao.map(x=>x.choAi).join()==='q2'&&db().invLog.length===1);
nen('tt'); Inv.del('a');
kiem('tro thu bi chan', db().inventory.length===4&&!db().invLog.length&&!db().thongBao.length);
nen('lt'); Inv.del('z');
kiem('lo ton 0 van ghi nhat ky', db().invLog[0]&&db().invLog[0].qty===0&&db().thongBao.length===2);
nen('lt'); Inv.del('am');
kiem('lo ton am: ghi +2 de so khop', db().invLog[0].qty===2&&db().invLog[0].sign===1);

const hong=bai.filter(x=>!x).length;
console.log('\n'+(bai.length-hong)+'/'+bai.length+' dat'); process.exit(hong?1:0);
