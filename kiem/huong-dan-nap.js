/* huongdan.js nạp TRƯỚC app.js: lúc nạp không được gọi hàm của app.js.
   Chạy: node kiem/huong-dan-nap.js */
const fs=require('fs'), vm=require('vm'), path=require('path');
const ctx=vm.createContext({console});
let hong=0; const kiem=(t,ok)=>{ if(!ok) hong++; console.log((ok?'DAT  ':'HONG ')+t); };
try { vm.runInContext(fs.readFileSync(path.join(__dirname,'..','huongdan.js'),'utf8'),ctx); kiem('nap duoc khi chua co app.js',true); }
catch(e){ kiem('nap duoc khi chua co app.js: '+e.message,false); process.exit(1); }
const bai=rg=>{ vm.runInContext('laRachGia=()=>'+rg,ctx); return vm.runInContext("HUONG_DAN.find(x=>/^Xin nghỉ phép/.test(x.t)).b.join(' ')",ctx); };
kiem('Thoi Dai co y tan ca 19h', /01\/01\/2027/.test(bai(true)));
kiem('Go Quao khong co y do', !/2027/.test(bai(false)) && /4 lần mỗi tháng/.test(bai(false)));
process.exit(hong?1:0);
