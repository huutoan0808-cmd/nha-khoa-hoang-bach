# Bài kiểm

Chạy bằng Node, không cần cài gì thêm:

```
node kiem/day-dau-xoa-truoc.js
```

## Vì sao có thư mục này

Trước đây bài kiểm để ở thư mục nháp của Claude, mỗi phiên làm việc là mất. Hậu quả
thật: bài kiểm đồng bộ cũ ép dùng kho `records` cho gọn, nên đường kho `emr` (Gò Quao
dùng) **chưa từng được kiểm** — và lỗi xảy ra đúng ở đó. Bài kiểm nào bảo vệ một sự cố
đã xảy ra thì để trong repo, chạy được bất cứ lúc nào.

## day-dau-xoa-truoc.js

Diễn lại sự cố **Gò Quao 27/11/2026**: nạp tệp xong bấm Đồng bộ, đẩy lên đứt giữa
chừng, dữ liệu nhân đôi (12.029 khách thay vì 6.027).

Nguyên nhân: `Sync.push()` xếp dấu xoá **cuối hàng**. Gửi theo lô 200 dòng; đứt giữa
chừng thì bản ghi mới lên hết còn dấu xoá ở lại, hai bản cùng sống. App vẫn báo
"Đồng bộ xong ✓".

Bài kiểm giả lập mất mạng sau lô thứ 3 trên **cả hai kho** (`emr` và `records`) và đòi:
phần gửi được phải toàn là dấu xoá, không dòng sống nào chen lên trước.

## gioi-han-cho-kho.js

Gò Quao 01/2027: app mở lên trắng trơn. Nghi IndexedDB treo, không trả lời mà cũng không
báo lỗi. Bài kiểm giả kho treo và đòi: hết giờ chờ thì `load()` dừng, `db` để trống,
không ghi chỗ nào; đọc chậm mà chưa quá giờ thì vẫn mở bình thường; kho báo lỗi thật thì
vẫn lùi về localStorage như trước.

## menu-tai-khoan.js

Nút **Tải lại bản mới nhất** phải nằm trong menu Tài khoản, hiện cho **mọi quyền**.
Lý do: nó vốn chỉ có trong Cài đặt, mà Cài đặt chỉ Quản lý mới vào được — máy ở quầy
do lễ tân và trợ thủ dùng thì không ai cập nhật được app, kẹt bản cũ vô thời hạn.

Bài kiểm chạy menu với bốn quyền (Quản lý, Lễ tân, Trợ thủ, Bác sĩ) và đòi: ai cũng
thấy nút tải lại; nút **Cài đặt** chỉ hiện cho người thật sự vào được (trước đây hiện
cho mọi người rồi bấm vào bị từ chối); menu in đúng số bản máy đó đang chạy.

## huong-dan.js

Hướng dẫn sử dụng (`huongdan.js`): có thẻ tìm trong Cài đặt, và nút trong menu Tài khoản
cho **mọi quyền** vì chỉ quản lý vào được Cài đặt. Bài kiểm đòi gõ không dấu vẫn tìm ra,
chữ gõ vào không chèn được HTML, mục ngoài quyền có ghi rõ, và **mọi tên nút in đậm trong
bài phải có thật trong mã**. Đổi tên nút mà quên sửa bài hướng dẫn thì bài kiểm này báo.

## hang-ban.js

Hàng bán lẻ cho khách (nước súc miệng, bàn chải, máy tăm nước…) — sổ *Kiểm kê hàng
hóa bán ra* của phòng khám.

Kiểm: bán cho khách thì trừ kho + ghi nhật ký + **lập phiếu thu đúng tiền**; thiếu
khách hoặc thiếu đơn giá thì **không được trừ kho dòng nào** (trừ kho trước rồi mới
báo lỗi là hàng mất khỏi tồn mà tiền không vào đâu); tặng khách / dùng trong phòng
khám / chuyển chi nhánh thì trừ kho nhưng không ra tiền; và sổ kiểm kê khớp từng cột
— tồn đầu, nhập, bán, dùng, tặng, chuyển, tồn cuối — tính **theo ngày ghi trên nhật
ký**, không theo thứ tự bấm.

## bao-cao-khach.js

Bảng "BÁO CÁO KHÁCH HÀNG" phòng khám đang gõ tay mỗi ngày, nay app tự tính.

Kiểm: tổng lượt; khách mới tách **tự đến / giới thiệu** (có ghi người giới thiệu, hoặc
nguồn là "Người quen giới thiệu"); khách cũ tách **có hẹn / không hẹn** theo lịch hẹn
đúng ngày đó; **em bé** = dưới 16 tuổi **tính tại ngày khám**, không phải tuổi hôm nay
— và không có ngày sinh thì không đoán bừa; thống kê nguồn chỉ đếm khách mới.

## thu-chi.js

Sổ thu chi. **Thu không dựng lại** — lấy thẳng phiếu thu, nên bài kiểm bắt nó không
đếm phiếu đã hủy và không lẫn tháng.

Kiểm thêm: thành tiền tự nhân SL × đơn giá nhưng khoản không có đơn giá (tiền ship)
vẫn ghi được; không có số tiền hoặc ghi cho ngày mai thì **không ghi**; khoản vận hành
0 đồng không tạo dòng rác, sửa lại thì đổi số chứ không đẻ thêm dòng; "Chép từ tháng
trước" **không đè** khoản tháng này đã có số.

## cskh.js

Chăm sóc khách hàng — thay ba tab trong sổ Excel CSKH.

Kiểm **ai vào danh sách cần gọi và ai không**: khách mới đến gần đây không vào; khách
còn hạng mục làm dở nằm ở nhóm "Đang điều trị" chứ không lẫn vào "Khách cũ"; em bé
tách riêng; và **khách đã có hẹn sắp tới thì bị loại hẳn** — gọi nhắc người đã đặt
lịch là làm phiền khách. Đổi mốc "chưa quay lại quá N tháng" thì danh sách đổi theo.
Kiểm cả việc thông tin khách lấy từ hồ sơ chứ không gõ tay, và nhật ký từ chối ghi
cuộc gọi trống hoặc ghi cho ngày mai.

## gop-cong-viec.js

Công việc gộp vào Nhân sự (v228) — trước đó có hai cửa vào cùng một thứ: mục **Công
việc** trên thanh bên và tab **Nhân sự → Phân công việc**, mỗi cái thiếu một nửa
chức năng.

Kiểm: thanh bên không còn mục riêng nhưng **không quyền nào mất đường vào**; liên kết
cũ `App.go('work')` được đưa sang đúng tab chứ không báo "không có quyền"; màn hình
gộp còn đủ mọi nút của tab cũ, thêm cách xem "Theo nhân viên", và **không lồng hai
thẻ `<h1>`** trong một trang.

## nghi-phep.js

Nghỉ phép · về sớm · đi trễ, theo thông báo lịch cuối tuần 05/12/2026.

Kiểm: báo trước 3 ngày thì ghi nhận luôn và **không làm phiền quản lý**; xin gấp dưới
3 ngày thì chuyển chờ duyệt và **đẩy thông báo cho quản lý**; cùng một khung giờ chỉ
một người được về sớm (khung giờ khác thì không vướng, **vào trễ không chiếm suất về
sớm**); trong phòng phải còn ít nhất 2 trợ thủ và **quản lý nghỉ không tính vào số
trợ thủ**; nhân viên thường không tự duyệt được đơn của mình; duyệt/từ chối đều báo
lại cho người xin.

Thêm **hạn mức lượt về sớm mỗi tuần** của từng người (Bs. Mai làm cả T7 và CN thì
được bù 2 buổi): dùng hết hạn mức thì đơn tiếp theo chuyển chờ duyệt kèm câu "đã dùng
2/2 lượt"; sang tuần sau lượt đặt lại; **để trống hạn mức = không đếm**, khác hẳn
**hạn mức 0 = không được về sớm buổi nào**. Tuần tính từ Thứ Hai tới Chủ nhật.

Và kiểm cảnh **bình thường**, khi không ai đặt hạn mức: nhân viên tự đăng ký lượt về
sớm thì ghi nhận luôn, **không làm phiền quản lý**; chỉ khi trùng khung giờ với người
khác mới chuyển chờ duyệt và đẩy thông báo. Giờ khác trong cùng một ngày vẫn ghi nhận
bình thường.

## gio-lam-hieu-luc.js

Đổi giờ làm **không được làm sai giờ công của những ngày đã qua**.

Giờ công tính sống từ cấu hình chứ không lưu cứng, nên đè thẳng lên cấu hình cũ là mọi
ngày đã qua cũng bị tính lại theo giờ mới — đổi T7/CN từ 17:00 thành 19:00 thì mấy
ngày cuối tuần tháng trước ai cũng thành thiếu 2 tiếng, lương tháng đó lệch mà không
ai biết vì sao.

Kiểm: sau khi đổi giờ áp dụng từ 05/12, T7 ngày 28/11 **vẫn 17:00 và giờ chuẩn không
đổi**; đổi lại cùng một ngày áp dụng thì thay bản cũ chứ không chồng hai bản; nhiều
mốc thì mỗi ngày lấy đúng mốc gần nhất trước nó.

## luong-khoan-thang.js

Lương cố định theo tháng (tick "Lương cố định theo tháng" trong Cài đặt lương). Lê Hoàng Ân
(KTV X-quang Thời Đại) nhận 3,5 triệu/tháng, làm ngoài giờ nên gần như không chấm công —
trước v238 bảng lương chia 3,5 triệu ÷ 26 × công chấm được, ra 0.

## lab-goi-y.js

Ô **Loại răng / phục hình** ở phiếu lab. Combo dán đúng phần `t` vào ô, `s` chỉ là ghi
chú bên phải — mà `BangLab.goiY()` từng đặt ngược: `t` gồm cả giá, nên chọn xong ô
thành *"Răng sứ Zirconia — 1.200.000 ₫/đơn vị"*. Tên phục hình dính giá thì in phiếu
lab ra cũng mang theo, và `BangLab.mon()` dò lại bảng giá **không khớp tên nữa**.

Kiểm: tên trong gợi ý không chứa giá, giá nằm ở cột ghi chú, và chọn xong vẫn dò ra
đúng món trong bảng giá. Lưu ý khi sửa bài kiểm này: **"Hàm khung titan 1" là tên thật
có chữ số**, và **"đúc" có chữ "đ"** — đừng bắt mọi chữ số hay mọi chữ "đ" là giá tiền.

## loc-doanh-thu.js

Thẻ **Tách riêng chụp phim · niềng · implant** trong trang Báo cáo.

Hai điều phải đúng tuyệt đối, và đều có phép thử riêng: **một phiếu chỉ đếm một lần**
(ca implant có chụp phim kèm không được tính hai nơi), và **bốn phần cộng lại bằng
đúng tổng thu** — sai chỗ này là báo cáo nói dối mà không ai thấy.

Kiểm cả việc bắt theo chữ trong nội dung phiếu, vì phiếu nhập từ sổ cũ hầu hết nằm
trong nhóm "Khác": Thời Đại nhóm Implant chỉ 8 phiếu / 90 tr, dò thêm chữ ra 17 phiếu
/ 123,87 tr. Và kiểm không bắt nhầm "nhổ răng khôn", "phục hình sứ", "cắt phanh môi".

## cham-cong-da-nghi.js

Bảng chấm công không liệt kê người đã nghỉ việc — **nhưng không được giấu công thật
của người nghỉ giữa tháng**, vì bảng lương tháng đó cần họ.

Kiểm: bảng *Hôm nay* bỏ hẳn người đã nghỉ (họ bị khóa đăng nhập nên không bao giờ
chấm công được nữa, để lại chỉ là mấy dòng "chưa chấm công" vô nghĩa); bảng *Tổng hợp
tháng* **giữ** người đã nghỉ mà tháng đó còn đi làm, có nhãn "đã nghỉ", và bỏ người đã
nghỉ không đi ngày nào; ô chọn người chấm công tay chỉ liệt kê người đang làm.

## cong-no-tra-du.js

Danh sách **Khách đang nợ** và nút **Trả đủ** (v243). Báo cáo trước đó chỉ có một con
số tổng công nợ, không biết ai nợ; và có khách đã trả rồi mà sổ vẫn ghi nợ, lễ tân
không gỡ được.

Kiểm: chỉ liệt kê người còn nợ, nợ nhiều lên đầu; phiếu **đã hủy** và phiếu **sổ cũ**
không trừ nợ; báo giá không thành nợ. Bấm Trả đủ theo đường "khách đã trả trước đây"
thì khách **hết nợ thật** nhưng **không sinh phiếu thu nào** — tổng thu giữ nguyên, vì
tiền đó đã thu rồi, lập phiếu nữa là doanh thu đếm hai lần. Thiếu lý do thì không ghi;
bấm lần hai không đẻ thêm dòng; ngày tương lai bị kéo về hôm nay.
## cong-tac-chi-nhanh.js

Nút **công tác chi nhánh kia** trong bảng chấm công, cho lễ tân bấm.

Người sang làm ở chi nhánh kia không quét được mã QR của phòng khám này; có chấm thì
mạng lại là "ngoài phòng khám" — nhìn vào tưởng trốn việc.

Kiểm: lễ tân xem được tab Chấm công và thấy nút; đánh dấu khi **chưa có dòng chấm
công nào** thì tự tạo dòng (người đang ở chi nhánh kia không có gì để tạo nó); bấm lại
là bỏ, và **chỉ hỏi xác nhận khi bỏ** chứ đánh dấu thì không hỏi; sau khi đánh dấu thì
hết báo đỏ "ngoài mạng phòng khám" nhưng **vẫn tính là ngày có mặt và vẫn tính công**;
tên chi nhánh đổi theo app đang chạy (Thời Đại ↔ Gò Quao).

## quyen-le-tan.js

Lễ tân xem được **trang Báo cáo** (doanh thu, công nợ, khách đang nợ) và **báo cáo
cuối ngày của cả phòng khám** như quản lý — nhưng **không thấy lương** và **không
duyệt được đơn nghỉ**.

Làm bằng quyền mới `baocaongay`, tách khỏi `baocaoall`: gộp chung thì mở báo cáo cho
lễ tân là mở luôn quyền duyệt đơn nghỉ và quản lý việc cả phòng khám.

Kiểm cả hai chiều: lễ tân thấy đúng những gì được thấy; **không** thấy quỹ lương và tỷ
lệ chi phí nhân sự; không giao việc, không duyệt nghỉ, không vào Cài đặt hay Thu chi.
Và quản lý vẫn đầy đủ như cũ.

## cham-cong-ngoai-mang.js

Báo **"Chấm công không hợp lệ"** khi nhân viên chấm công không phải từ mạng phòng khám.

Cố ý **vẫn ghi lại giờ** chứ không chặn: chặn thì hôm mạng phòng khám trục trặc là cả
phòng không ai chấm được, rồi lại ghi tay — mất dấu còn tệ hơn. Ghi rồi báo thì vẫn có
bằng chứng và quản lý biết mà hỏi.

Kiểm: đúng mạng thì im lặng; mạng lạ thì **vẫn ghi giờ**, hiện hộp cảnh báo cho người
vừa quét (hộp chứ không phải toast — toast trôi mất, người quét tưởng bình thường) và
đẩy thông báo cho quản lý; quét lần hai (ra ca) **không báo lại lần nữa**; ngày đã đánh
dấu công tác chi nhánh kia thì không báo; và **chưa đặt địa chỉ mạng phòng khám thì
không kết tội ai** — `net` là `unknown`, im lặng.

## cham-ngoai-mang-cho-duyet.js — chấm công ngoài wifi phòng khám phải chờ duyệt (v247)

Trước v247 app chỉ gắn nhãn "ngoài mạng" rồi vẫn tính công, còn nút **Cập nhật giờ ra**
không kiểm mạng gì cả: về nhà bấm bằng 5G là được tính tới giờ đó.

Kiểm: dùng wifi phòng khám thì ghi thẳng như cũ; 5G / mạng lạ / **không hỏi được IP**
thì giờ đó nằm chờ, **chưa tính công**, giờ ra đã duyệt trước đó giữ nguyên; quản lý
Duyệt thì mới vào công, Không duyệt thì bỏ, cả hai đều ghi vào ghi chú; trợ thủ không
duyệt được; quản lý sửa tay giờ nào thì giờ chờ của mục đó coi như xong; chưa đặt IP
phòng khám thì giữ như cũ. Đồng bộ: giờ chờ đi nhờ cột `ip` (dạng `cho:[...]`) nên
không phải sửa bảng ở hai Supabase, kéo về vẫn còn nguyên.

## nhieu-dich-vu-mot-rang.js

Một răng làm được nhiều dịch vụ (vd răng 36: điều trị tuỷ + mão sứ). Trước v269 thêm
dịch vụ thứ hai cho răng đã có dịch vụ thì **đè mất dòng cũ**, vì `ghiHangMuc` tìm dòng
chỉ theo số răng. Nay tìm theo số răng + tên dịch vụ. Bài kiểm đòi: thêm dịch vụ khác là
dòng mới; thêm lại đúng dịch vụ cũ là sửa dòng cũ (không nhân đôi); tổng tiền tính cầu
răng gộp nhiều răng đúng một lần; khung bấm vào răng kể đủ mọi dịch vụ.

## hoa-don-nhap-usb.js

Luồng HĐĐT Viettel ký bằng USB token (v279): xuất → nháp "Chờ ký", phiếu bị khoá,
Tra lại gửi tổng tiền + tên + các số đã dùng, ký xong nhận số, Bỏ nháp mở khoá.

## bhxh-dong.js

Đóng BHXH theo tờ của cổng BHXH (v280): Thời Đại 6.069.000, Gò Quao 4.724.999;
tháng sau mặc định theo tháng trước; lễ tân chỉ xem + bấm "Đã chuyển", không đổi số.

## cccd.js
Quét mã QR căn cước (v285). Đọc chuỗi QR giả (số CCCD|CMND|tên|ngày sinh|giới tính|địa chỉ|ngày cấp): tên viết hoa, ngày đổi ISO, giới tính; địa chỉ 3 cấp cũ ở Kiên Giang được quy đổi sang An Giang + phường mới theo bảng Importer, tỉnh khác đã gộp thì đổi tỉnh nhưng để trống phường và giữ nguyên chuỗi cũ; địa chỉ 2 cấp mới không sinh địa chỉ cũ; QR không phải căn cước, số sai, chuỗi rỗng đều bị từ chối. Chạy: `node kiem/cccd.js`.

## nhap-kho-anh.js
Nhập kho từ ảnh hoá đơn (v292). Dán nội dung 3 phiếu thật tháng 12/2026: tên trên phiếu ra đúng tên trong kho, tồn và tổng tiền khớp phiếu, khác đơn vị (hộp/cặp, vĩ/cái) không bị cộng lẫn, hàng tặng 0đ không đè giá nhập, nhập lại cùng số phiếu thì hỏi, tên và hệ số quy đổi sửa tay lần đầu thì lần sau tự điền, đọc sai số lượng thì báo lệch tổng tiền. Chạy: `node kiem/nhap-kho-anh.js`.

## dat-hen-online.js
Trang khách tự đặt hẹn (v290). Giờ theo đúng ngày chọn (T7 khác ngày thường), hẹn lệch giờ như 08:15 chặn cả hai khung nó đè lên, hết giờ hôm nay không báo nhầm là kín, trả lời muộn của ngày cũ không đè ngày mới, và **không bao giờ ghi vào `db.appointments`**. Kèm kiểm hàm `gio_ban` ở app và tệp SQL Gò Quao giống hệt nhau. Chạy: `node kiem/dat-hen-online.js`.

## quyen-kho.js
Quyền kho theo vai (v293). Trợ thủ nhập được (lô mới, vật tư mới, từ ảnh) nhưng không xuất, không sửa/xoá lô, không bán hàng trừ kho ở màn Điều trị; lễ tân làm được cả hai; Media không đụng kho. Gõ số âm ở +Nhập không trừ được kho. Từ v296 mỗi mặt hàng chỉ còn một nút +Nhập: cùng hạn, giá, nơi bán thì cộng vào lô cũ, khác thì tách lô, lô trống chưa ghi hạn thì điền vào, và luôn ghi nhật ký. Bảng phân quyền lưu từ trước v293 vẫn có quyền kho, còn bỏ tick sau đó thì có tác dụng. Chạy: `node kiem/quyen-kho.js`.

## xoa-lo-kho.js
Xoá lô kho (v298). Cảnh báo nêu tên, tồn, hạn; bấm Hủy thì không đổi gì; đồng ý thì ghi nhật ký "Xoá lô" và báo mọi quản lý còn làm (trừ chính người xoá); bấm thông báo thì mở nhật ký kho; trợ thủ bị chặn. Chạy: `node kiem/xoa-lo-kho.js`.

## dinh-muc-kho.js
Định mức vật tư và tên gọi khác (v294). Form nhập không còn ô định mức; chỉ quản lý đặt được trong Cài đặt; so theo tổng tồn các lô chứ không từng lô; đổi tên mặt hàng thì định mức đi theo. Tên gọi khác áp cho mọi lô cùng tên, tìm được trong kho và khớp được tên trên ảnh phiếu. Chạy: `node kiem/dinh-muc-kho.js`.

## ma-khach-tien-to.js
Mã khách Thời Đại đổi từ `KH-` sang `RG-`, Gò Quao giữ `GQ-` (v303). Đổi ở lượt đồng bộ, sau khi kéo về, giữ nguyên phần số; trùng số thì để nguyên chứ không gộp hai khách; gõ mã `KH-` cũ vẫn tìm ra. Giả lập nhiều máy với sync.js thật: máy còn bản cũ không đè ngược, mã `KH-` máy đó tạo ra được đổi ở lượt sau, không máy nào gửi đi gửi lại mãi. Từ v304 lễ tân tự gõ mã: app không cấp số, để trống thì không lưu, trùng (652 = RG-0652) thì hỏi lại chứ không chặn; ô chọn khách không lẫn hai người trùng mã. Chạy: `node kiem/ma-khach-tien-to.js` (thêm đường dẫn tệp JSON khách để thử trên bản sao dữ liệu thật; tệp đó không được đưa vào repo).

- `bang-nhan-vien.js` — bảng chung "Thông tin nhân viên" (dữ liệu giả): đủ cột, ô thiếu, lọc nhóm, trợ thủ không thấy hồ sơ người khác.
- `tay-trang-ba-nhom.js`: tẩy trắng chia ba nhóm (v300): bác sĩ 30%, bác sĩ 10% (kể cả chưa đặt mức) và trợ thủ/phụ tá/lễ tân nhận khoán theo lần; PRF khoán 25k cho mọi người; bộ công đoạn mẫu cộng đủ 100 và không dịch vụ nào thuộc hai kỹ thuật; ô "Riêng trợ thủ" lưu rồi xoá được.

## kho-benh-an.js
Kho bệnh án (v306). Đếm đúng hồ sơ đang mở, đã đóng, đã ký đủ, còn phiếu chưa ký; phiếu sửa sau khi ký tính là chưa đủ; lọc và tìm đúng; xem kho không làm đổi dữ liệu. Chạy: `node kiem/kho-benh-an.js`.

## ky-qr.js
Khách ký trên điện thoại qua mã QR (v306), cả vòng với máy chủ giả: mã một lần, hết hạn, mất mạng, chữ ký về đúng khách và đúng đợt dù nhân viên đã chuyển màn, phiếu bị sửa trong lúc ký thì không nhận. Chạy: `node kiem/ky-qr.js`. `chung-ky.js` là phần dựng chung của hai bài này, không phải bài kiểm.

## cham-cong-vi-tri.js
Chấm công theo vị trí (v310), GPS giả: mạng khớp thì không hỏi vị trí; mạng lệch mà trong bán kính thì tính công ngay; ở xa, từ chối quyền, vị trí mờ, GPS lỗi thì chờ duyệt kèm lý do; không lưu toạ độ nhân viên; thử lại sau hơn 5 phút lấy giờ lúc tới; bấm hai lần không thành ra ca. Chạy: `node kiem/cham-cong-vi-tri.js`.

## an-tai-khoan-thu-nghiem.js
Ẩn "Quản lý hệ thống" và các tài khoản Demo khỏi mọi danh sách phòng khám (v313): bảng công, lương, hoa hồng, nghỉ phép, công việc, đánh giá và các ô chọn người. Hồ sơ vẫn còn nên tài khoản vẫn giữ quyền. Chạy: `node kiem/an-tai-khoan-thu-nghiem.js`.

## kieu-thao-lap.js
Ô Kiểu tháo lắp có thêm Sửa hàm / phụ kiện (v316): phụ kiện tự chọn đúng kiểu, mở ca cũ rồi lưu lại không đổi bộ công đoạn, bộ đã ẩn thì không hiện. Chạy: `node kiem/kieu-thao-lap.js`.

## hoa-hong-chon-thang.js

Tab Hoa hồng có ô chọn tháng: tổng, từng người và bảng chi tiết phải cùng đi theo tháng đã chọn;
bỏ trống thì về tháng này.

## kpi-chon-thang.js

Tab KPI có ô chọn tháng: doanh thu, thưởng/phạt đi theo tháng đã chọn; xem tháng cũ thì giấu nút Thêm
vì khoản mới luôn ghi ngày hôm nay.

## gia-lab-chi-quan-ly.js

Giá lab và tiền lab chỉ vai trò Quản lý thấy. Các vai khác vẫn lưu được dịch vụ, phiếu lab mà không làm mất hay đổi sai `tienLab`.

## cong-doan-chuyen-bac-si.js

Form diễn biến (v326): bác sĩ đã làm công đoạn rồi thì ẩn ô tick; bác sĩ khác tick thì hoa hồng chuyển sang
người tick sau; mở lại buổi cũ rồi lưu không giành về hay xoá mất phần đã chuyển; "Chọn tất cả" không đụng bước của người khác.

## dat-chot-cong-them.js

Đặt chốt / đổi vật liệu là phần cộng thêm 10%, ngoài tổng công đoạn điều trị tủy. Ca cũ ghi "Trám kết thúc
CÓ ĐẶT CHỐT" giữ nguyên tiền; chuyển đổi chạy lại không nhân đôi và không đè số quản lý đã sửa.

## lich-am.js

Đổi ngày dương sang âm (v328): mùng 1 Tết các năm, tháng nhuận 2020/2023/2025, Tết 1985 lệch lịch Trung Quốc,
quét liên tục 2000–2050, và ô bật/tắt lịch âm.

## hai-bac-si-chia-doi.js

Một buổi có hai bác sĩ: mỗi người nhận nửa tiền công tính theo mức của chính mình, khoán cũng chia đôi.
Kèm thêm/bỏ người thứ 2, buổi cũ không giành về, chuyển hoa hồng bảo hành theo cặp, form Công đoạn.

## bao-cao-khach-media.js

Quyền `baocaokhach` (v331): Media mở Báo cáo ra màn số khách hôm nay + khách theo dịch vụ, không lọt chữ số tiền nào,
không xuất CSV/in/mở phiếu/báo cáo cuối ngày được. Bảng quyền cũ trên máy chủ vẫn nhận quyền mới, bỏ tick thì hết xem.
Vai khác vẫn đủ báo cáo như trước. Chạy: `node kiem/bao-cao-khach-media.js`.
