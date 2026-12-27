/* Kho bệnh án: đếm đúng, lọc đúng, xem không làm đổi dữ liệu. Chạy: node kiem/kho-benh-an.js */
const {ctx,kiem,xong}=require('./chung-ky')(),{Ky,KhoBA,layDb}=ctx;
const db=layDb();
const ky=(o,...v)=>{o.chuKy=v.map((x,i)=>({id:'k'+i,vaiKy:x,ten:'T',luc:'2026-12-01T00:00:00Z',cach:'ve',bam:Ky.bam(o)}));return o;};
const kh=(id,name,record)=>({id,name,code:id.toUpperCase(),phone:'0900000000',record});
db.customers=[
  kh('a','An Đủ',ky({lyDo:'đau răng'},'nhanvien')),
  kh('b','Bình Thiếu',{lyDo:'ê'}),
  kh('c','Cúc Sửa',ky({lyDo:'x'},'nhanvien')),
  kh('d','Dũng Trống',{}),
  kh('e','Em Chưa Đợt',{chanDoan:'sâu răng'}),
  kh('f','Phúc <b>',{lyDo:'y'})];
db.customers[2].record.lyDo='đã sửa sau khi ký';
const dot=(id,customerId,o)=>({id,customerId,ten:'Đợt '+id,tuNgay:'2026-12-01',denNgay:'',status:'Đang điều trị',phieu:{},...o});
db.episodes=[
  dot('ea','a',{denNgay:'2026-12-10',phieu:{camket:ky({_at:1,noiDung:'n'},'nhanvien','nguoibenh')}}),
  dot('eb','b',{phieu:{tuvan:ky({_at:1},'nhanvien')}}),
  dot('ec','c',{status:'Hoàn tất'}), dot('ed','d',{}), dot('ef','f',{tuNgay:'2026-12-20'})];
const truoc=JSON.stringify([db.customers,db.episodes]);
const man=KhoBA.manHinh(), D=Object.fromEntries(KhoBA.ds.map(x=>[x.c.id,x]));
kiem('app nạp được',!ctx.loiNap||/null|undefined/.test(ctx.loiNap),ctx.loiNap);
kiem('6 hồ sơ, khách trống có đợt vẫn hiện',KhoBA.ds.length===6,KhoBA.ds.length);
kiem('đợt mới nhất lên đầu',KhoBA.ds[0].c.id==='f');
kiem('ký đủ 2/2 và đã đóng',D.a.ky===2&&D.a.tong===2&&D.a.du&&D.a.dong,D.a);
kiem('thiếu: 0/2, tư vấn thiếu khách',D.b.ky===0&&D.b.tong===2&&D.b.chua&&D.b.p.find(x=>x.k==='tuvan').thieu.join()==='nguoibenh',D.b.p);
kiem('sửa sau khi ký thì không tính đã ký',D.c.chua&&D.c.p[0].doi&&D.c.dong,D.c.p);
kiem('chưa lập phiếu nào: không phải đủ, không phải thiếu',!D.d.du&&!D.d.chua&&D.d.tong===0);
kiem('khách có bệnh án nhưng chưa mở đợt',D.e.ep===null&&D.e.mo&&D.e.chua);
const dem=l=>KhoBA.ds.filter(x=>x[l]).length;
kiem('mở 4, đóng 2, đủ 1, chưa 4',[dem('mo'),dem('dong'),dem('du'),dem('chua')].join()==='4,2,1,4',[dem('mo'),dem('dong'),dem('du'),dem('chua')]);
kiem('mở kho không đổi dữ liệu',truoc===JSON.stringify([db.customers,db.episodes]));
kiem('tên có ký tự lạ được thoát',!/Phúc <b>/.test(man)&&/Phúc &lt;b&gt;/.test(man));
KhoBA.loc='';KhoBA.tim='binh';const b=KhoBA.bang();
kiem('tìm không dấu',/Bình Thiếu/.test(b)&&!/An Đủ/.test(b));
KhoBA.tim='';KhoBA.mo('b','eb');
kiem('mở đúng khách, đúng đợt, thoát kho',ctx.App.state.custSel==='b'&&ctx.App.state.dotSel==='eb'&&!ctx.App.state.baKho);
xong();
