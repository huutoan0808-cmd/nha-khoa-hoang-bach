/* Dựng app + ky.js trong node, dùng chung cho kho-benh-an.js và ky-qr.js */
const fs=require('fs'),vm=require('vm'),path=require('path');
const G=path.join(__dirname,'..'),doc=f=>fs.readFileSync(path.join(G,f),'utf8');
module.exports=function(){
  const O={};
  const pt=()=>({innerHTML:'',textContent:'',value:'',dataset:{},style:{setProperty(){}},appendChild(){},setAttribute(){},addEventListener(){},
    classList:{add(){},remove(){},toggle(){},contains(){return true;}},querySelector(){return null;},querySelectorAll(){return [];}});
  const kho={};
  const ctx={console,setTimeout:()=>0,clearTimeout(){},setInterval:()=>0,clearInterval(){},Date,JSON,Math,Set,Map,String,Object,Array,Promise,
    Uint8Array,parseInt,parseFloat,isNaN,RegExp,Intl,Number,Boolean,Error,URL,encodeURIComponent,decodeURIComponent,
    document:{addEventListener(){},querySelectorAll(){return [];},querySelector(){return null;},getElementById(id){return O[id]||null;},
      createElement(){return pt();},body:pt(),documentElement:pt(),styleSheets:[]},
    navigator:{userAgent:'node',onLine:true},
    localStorage:{getItem:k=>k in kho?kho[k]:null,setItem(k,v){kho[k]=String(v);},removeItem(k){delete kho[k];}},
    location:{href:'https://x/app/',origin:'https://x',pathname:'/app/',search:'',hash:''},
    requestAnimationFrame:()=>0,fetch:()=>Promise.reject(new Error('khong mang')),
    crypto:{getRandomValues:a=>require('crypto').randomFillSync(a)},
    Cloud:{configured:()=>false,loggedIn:()=>true,who:()=>'thu'},Sync:{status:'',snapshot(){}},
    QR:{svg:u=>'[QR '+u+']'},confirm:()=>true,alert(){},addEventListener(){},scrollTo(){}};
  ctx.window=ctx;ctx.globalThis=ctx;ctx.self=ctx;
  vm.createContext(ctx);
  for(const f of ['config.js','danhgia.js','ky.js']) vm.runInContext(doc(f)+(f==='ky.js'?'\n;globalThis.Ky=Ky;':''),ctx,{filename:f});
  try{vm.runInContext(doc('app.js')+';',ctx,{filename:'app.js'});}catch(e){ctx.loiNap=e.message;}
  vm.runInContext(`globalThis.App=App;globalThis.KhoBA=KhoBA;globalThis.HoSo=HoSo;globalThis.layDb=()=>db;globalThis.datDb=v=>{db=v;};
    App.toast=t=>{globalThis.bao=t;};App.render=function(){};save=function(){globalThis.daLuu=(globalThis.daLuu||0)+1;};`,ctx);
  let hong=0;
  return {ctx,O,pt,kiem(ten,ok,them){if(!ok)hong++;console.log((ok?'DAT  ':'HONG ')+ten+(ok||them===undefined?'':' → '+JSON.stringify(them)));},
    xong(){console.log(hong?hong+' muc HONG':'Tat ca DAT');process.exit(hong?1:0);}};
};
