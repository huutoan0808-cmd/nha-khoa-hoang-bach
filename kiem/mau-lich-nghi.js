/* Lịch nghỉ: về sớm và vào trễ phải khác màu nhau, kể cả khi còn chờ duyệt. */
const fs=require('fs'), path=require('path'), vm=require('vm');
const s=fs.readFileSync(path.join(__dirname,'..','app.js'),'utf8').replace(/\r\n/g,'\n');
const css=fs.readFileSync(path.join(__dirname,'..','app.css'),'utf8');
const d=s.indexOf('  chip(x, dai){'), c=s.indexOf('\n  },',d);
const o=vm.runInNewContext('({'+s.slice(d,c)+'\n}})',{h:v=>String(v)});
Object.assign(o,{duyet:x=>x.trangThai==='Đã duyệt',ten:()=>'A',tenNgan:()=>'A',nhanNgan:x=>x.loai});
const lop=(loai,trangThai)=>/class="np-chip ([^"]*)"/.exec(o.chip({id:'1',loai,trangThai}))[1];
let hong=0; const kiem=(t,ok)=>{ if(!ok) hong++; console.log((ok?'DAT  ':'HONG ')+t); };
const D='Đã duyệt', C='Chờ duyệt';
kiem('ve som da duyet = ok', lop('Về sớm',D)==='ok');
kiem('vao tre da duyet = tre', lop('Vào trễ',D)==='tre');
kiem('nghi ca ngay / buoi = nghi', ['Cả ngày','Buổi sáng','Buổi chiều'].every(l=>lop(l,D)==='nghi'));
kiem('cho duyet van vang, khac nhau theo loai', lop('Về sớm',C)==='warn cho-ok' && lop('Vào trễ',C)==='warn cho-tre' && lop('Cả ngày',C)==='warn cho-nghi');
kiem('css co du mau', ['.np-chip.tre{','.np-chip.cho-ok{','.np-chip.cho-tre{','.np-chip.cho-nghi{'].every(k=>css.includes(k)));
console.log(hong?'THAT BAI':'TAT CA DAT'); process.exit(hong?1:0);
