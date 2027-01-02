/* Lịch âm: đúng các mốc Tết, tháng nhuận; quét liên tục 2000–2050 không nhảy ngày; ô bật/tắt có tác dụng. */
const fs=require('fs'), path=require('path'), vm=require('vm');
const s=fs.readFileSync(path.join(__dirname,'..','app.js'),'utf8').replace(/\r\n/g,'\n');
const d=s.indexOf('const AmLich = {'), c=s.indexOf('\n};',d)+3;
const kho={}; let ve=0;
const A=vm.runInNewContext(s.slice(d,c)+';AmLich',{App:{render(){ve++;}},
  localStorage:{getItem:k=>k in kho?kho[k]:null,setItem:(k,v)=>{kho[k]=v;}}});
let hong=0; const kiem=(t,ok,x)=>{ if(!ok) hong++; console.log((ok?'DAT  ':'HONG ')+t+(ok?'':' — '+x)); };
const la=(iso,mong)=>{ const x=A.tu(iso), co=[x.d,x.m,x.y].join('/')+(x.nhuan?'n':''); kiem(iso+' = '+mong, co===mong, co); };
/* Tết */
[['2007-02-17',2007],['2020-01-25',2020],['2021-02-12',2021],['2022-02-01',2022],['2023-01-22',2023],['2024-02-10',2024],
 ['2025-01-29',2025],['2026-02-17',2026],['2027-02-06',2027],['2028-01-26',2028],['2029-02-13',2029],['2030-02-02',2030]]
 .forEach(([i,y])=>la(i,'1/1/'+y));
/* Lịch Việt Nam khác Trung Quốc: Tết 1985 sớm hơn đúng một tháng */
la('1985-01-21','1/1/1985');
la('2026-02-16','29/12/2025'); la('2026-09-25','15/8/2026');
la('2025-06-25','1/6/2025'); la('2025-07-25','1/6/2025n'); la('2025-08-23','1/7/2025');
la('2023-03-22','1/2/2023n'); la('2020-05-23','1/4/2020n');
/* Quét: ngày âm chỉ được +1 hoặc về mùng 1 sau ngày 29/30 */
let t=new Date(Date.UTC(2000,0,1)), truoc=null, loi='';
while(t.getUTCFullYear()<2051){ const i=t.toISOString().slice(0,10), x=A.tu(i);
  if(truoc && !(x.d===truoc.d+1 || (x.d===1 && truoc.d>=29)) || x.d>30 || x.m<1 || x.m>12) loi=loi||i;
  truoc=x; t=new Date(+t+864e5); }
kiem('quet 2000-2050 lien tuc', !loi, loi);
kiem('mac dinh bat', A.bat() && />1\/1</.test(A.so('2027-02-06',true)));
kiem('o thang chi ghi ngay', />2</.test(A.so('2027-02-07',true)));
kiem('dang day du', />2\/1 ÂL</.test(A.so('2027-02-07')));
A.doi(false); kiem('tat thi khong con so am', A.so('2027-02-07')==='' && ve===1 && !/checked>|checked /.test(A.oBat().replace('this.checked','')));
A.doi(true); kiem('bat lai', A.so('2027-02-07')!=='');
kiem('ngay rong khong vo', A.so('')==='');
console.log(hong?'THAT BAI':'TAT CA DAT'); process.exit(hong?1:0);
