/* HƯỚNG DẪN SỬ DỤNG — mở từ Cài đặt và từ nút Tài khoản (mọi vai trò).
   Sửa một tính năng thì sửa luôn mục tương ứng ở đây, tên nút phải đúng như trên màn hình.
   Tệp này nằm trong kho mã công khai: không ghi mật khẩu, email hay tên khách thật.

   Mỗi mục: n = nhóm · t = tiêu đề · man = màn hình cần có quyền ('' = ai cũng dùng)
            b = các bước · y = lưu ý · k = từ khoá người dùng hay gõ                      */
const HUONG_DAN = [
  /* ---------- Bắt đầu ---------- */
  { n:'Bắt đầu', man:'', t:'Đăng nhập và đăng xuất', k:'dang nhap tai khoan email vao app thoat',
    b:['Bấm nút tròn <b>Tài khoản</b> ở góc trên bên phải.', 'Bấm <b>Đăng nhập</b>, gõ email và mật khẩu quản lý đã cấp.', 'Dùng máy chung thì hết ca vào lại chỗ này bấm <b>Đăng xuất</b>.'],
    y:'Mỗi người dùng tài khoản của chính mình. Chấm công, phiếu thu và chữ ký đều ghi theo tài khoản đang đăng nhập.' },
  { n:'Bắt đầu', man:'', t:'Đổi mật khẩu, quên mật khẩu', k:'mat khau sai password khong vao duoc',
    b:['Còn đăng nhập: bấm nút tròn <b>Tài khoản</b> → <b>Đổi mật khẩu</b>.', 'Quên hẳn, không vào được: báo quản lý.'] },
  { n:'Bắt đầu', man:'', t:'Đưa app ra màn hình điện thoại', k:'cai dat app dien thoai iphone android bieu tuong man hinh chinh',
    b:['iPhone: mở trang bằng Safari → nút Chia sẻ → <b>Thêm vào MH chính</b>.', 'Android: mở bằng Chrome → dấu ba chấm → <b>Thêm vào màn hình chính</b>.', 'Lần sau bấm biểu tượng là vào thẳng app.'] },
  { n:'Bắt đầu', man:'', t:'Lấy bản app mới nhất', k:'cap nhat phien ban moi tai lai update khong thay nut moi',
    b:['Bấm nút tròn <b>Tài khoản</b> → <b>Tải lại bản mới nhất</b>.', 'Đang gõ dở thì lưu lại trước khi bấm.'] },
  { n:'Bắt đầu', man:'', t:'Vì sao tôi không thấy một mục trên menu?', k:'quyen phan quyen khong thay menu an mat muc',
    b:['Menu hiện theo vai trò của tài khoản, mỗi vai trò thấy một số mục khác nhau.', 'Cần dùng thêm mục nào thì nhờ quản lý cấp quyền, rồi đăng nhập lại.'] },

  /* ---------- Chấm công, nghỉ phép ---------- */
  { n:'Chấm công, nghỉ phép', man:'hr', t:'Chấm công vào ca, ra ca', k:'cham cong diem danh gio vao gio ra tong quan',
    b:['Đến phòng khám, mở <b>Tổng quan</b>, bấm <b>Chấm công vào ca</b>.', 'Điện thoại hỏi xem vị trí thì bấm <b>Cho phép</b>. App chỉ hỏi khi không nhận ra mạng phòng khám.', 'Khi về hẳn bấm <b>Chấm công ra ca</b>.', 'Lỡ bấm ra sớm mà còn làm tiếp: lúc về bấm <b>Cập nhật giờ ra</b>.'],
    y:'Chỉ chấm lúc đến và lúc về hẳn, không cần chấm khi nghỉ trưa. Giờ nghỉ trưa không tính công.' },
  { n:'Chấm công, nghỉ phép', man:'hr', t:'Báo “Chấm ngoài PK” thì làm sao?', k:'ngoai mang wifi phong kham cho duyet cham cong 4g vi tri gps dinh vi',
    b:['Đọc lý do trong hộp cảnh báo: chưa cho phép vị trí, vị trí mờ, hay ở xa phòng khám.', 'Đang ở phòng khám: bật quyền vị trí theo chỉ dẫn trong hộp, rồi bấm <b>Thử lại vị trí</b>. Đạt thì giờ đó được tính công ngay.', 'Vẫn không được thì lượt đó chờ quản lý duyệt, báo quản lý biết.'],
    y:'Đừng bấm lại nút chấm công để thử: đang chờ giờ vào mà bấm tiếp là thành ra ca. App chỉ lưu khoảng cách, không lưu vị trí của bạn.' },
  { n:'Chấm công, nghỉ phép', man:'hr', t:'Đi làm ở chi nhánh kia (công tác)', k:'cong tac chi nhanh go quao thoi dai cham cong',
    b:['Vào <b>Nhân sự</b> → <b>Chấm công</b>.', 'Lễ tân hoặc quản lý bấm nút tên chi nhánh kia ở dòng của người đi công tác.', 'Ngày đó được ghi là công tác, không bị báo chấm ngoài phòng khám.'] },
  { n:'Chấm công, nghỉ phép', man:'hr', t:'Xin nghỉ phép, xin về sớm, vào trễ', k:'nghi phep don xin nghi ve som vao tre buoi sang buoi chieu ca ngay thu bay chu nhat khong xin duoc',
    get b(){ return ['Vào <b>Nhân sự</b> → <b>Nghỉ phép</b> → <b>+ Xin nghỉ / về sớm</b>, trước ít nhất 3 ngày.', 'Chọn loại: Cả ngày, Buổi sáng, Buổi chiều, Về sớm hoặc Vào trễ. Chọn ngày và ghi lý do.', 'Mỗi ngày xin vắng tối đa 4 giờ, cộng cả vào trễ và về sớm. Vào trễ trừ vào số phút về trễ của tháng trước. Về sớm lúc 15h được 4 lần mỗi tháng, tuần không dùng thì dồn lại được.' + (laRachGia() ? ' Từ 01/01/2027 ca chiều tan lúc 19h, về trước giờ đó là tính một lần.' : ''), 'Mỗi tháng nghỉ 2 ngày phép. Nghỉ thứ Bảy, Chủ nhật tính gấp đôi. Xin quá 2 ngày thì app cảnh báo.', 'Bấm <b>Gửi đơn</b>. Đổi ý thì bấm <b>Xóa đơn</b>.']; },
    y:'Báo gấp dưới 3 ngày, trùng giờ làm còn dưới 2 trợ thủ, quá số phút về trễ hoặc quá số lần về sớm thì app không nhận đơn. Khi đó hãy xin trực tiếp quản lý, app cũng báo cho quản lý biết.' },
  { n:'Chấm công, nghỉ phép', man:'hr', t:'Điền phút về trễ đầu tháng, xem ngày phép', k:'phut ve tre gio du thang truoc gio con lai bao cao nghi ve som may lan nghi may ngay phep tru gio vao tre',
    b:['Vào <b>Nhân sự</b> → <b>Nghỉ phép</b>, kéo tới bảng <b>Báo cáo phút về trễ và ngày phép</b>, chọn tháng.', 'Đầu mỗi tháng, quản lý điền số phút về trễ của tháng vừa rồi cho từng người. Ví dụ 330 là 5 giờ 30 phút.', 'Bảng cho biết đã vào trễ bao nhiêu, còn lại bao nhiêu, về sớm mấy lần, nghỉ mấy ngày phép.'],
    y:'Để trống thì app chưa trừ. Điền 0 là không còn phút nào. Nhân viên chỉ xem được dòng của mình.' },
  { n:'Chấm công, nghỉ phép', man:'hr', t:'Ghi lỗi nhân sự', k:'loi nhan vien ghi loi di tre khong bao truoc 1 loi 2 loi vi pham',
    b:['Vào <b>Nhân sự</b> → tab <b>Lỗi</b>, chọn tháng.', 'Quản lý hoặc lễ tân bấm <b>Ghi lỗi</b>, chọn nhân viên, ngày, số lỗi và nội dung.', 'Lỗi đi trễ app tự đếm từ chấm công. Người đi trễ có báo trước thì bấm <b>Có báo trước</b> để còn 1 lỗi.'],
    y:'Trễ quá 5 phút so với giờ vào ca hoặc giờ đã xin là 1 lỗi, không báo trước là 2 lỗi. Nhân viên chỉ xem được lỗi của mình. App không tự trừ lương theo số lỗi.' },
  { n:'Chấm công, nghỉ phép', man:'dashboard', t:'Xem hôm nay ai nghỉ', k:'lich nghi nhan vien ai nghi hom nay thang',
    b:['Mở <b>Tổng quan</b>, xem thẻ <b>Lịch nghỉ nhân viên</b>.'] },

  /* ---------- Khách hàng ---------- */
  { n:'Khách hàng', man:'customers', t:'Thêm khách mới', k:'tao ho so khach hang moi benh nhan them khach',
    b:['Gõ tên hoặc số điện thoại vào ô tìm trước, để chắc khách chưa có hồ sơ.', 'Vào <b>Khách hàng</b> → <b>+ Thêm khách hàng</b>.', 'Gõ số mã khách vào sau chữ có sẵn (RG- hoặc GQ-). Mã đã có người dùng thì app báo ngay dưới ô, kèm tên khách đó.', 'Điền họ tên, số điện thoại, ngày sinh, địa chỉ, tiền sử bệnh rồi lưu.'],
    y:'Hỏi kỹ dị ứng thuốc và bệnh nền, bác sĩ cần thông tin này trước khi điều trị.' },
  { n:'Khách hàng', man:'customers', t:'Quét căn cước để khỏi gõ tay', k:'cccd can cuoc cong dan qr quet camera',
    b:['Mở biểu mẫu thêm khách hoặc <b>Sửa hồ sơ</b>.', 'Bấm <b>📷 Quét mã QR trên căn cước</b>, cho phép dùng camera, đưa mã QR vào khung.', 'Xem lại thông tin rồi bấm <b>Điền vào hồ sơ</b>.'],
    y:'Không quét được thì lau ống kính, tránh bóng loá, đưa thẻ lại gần dần.' },
  { n:'Khách hàng', man:'customers', t:'Tìm khách cũ', k:'tim kiem khach ma kh ten so dien thoai sdt tra cuu',
    b:['Vào <b>Khách hàng</b>, gõ mã KH, tên hoặc số điện thoại vào ô tìm.', 'Ra quá nhiều người thì chọn dò riêng theo <b>Mã KH</b>, <b>Tên</b> hoặc <b>Số điện thoại</b>.', 'Bấm <b>Bỏ dò</b> để hiện lại tất cả.'] },
  { n:'Khách hàng', man:'customers', t:'Sửa hồ sơ, thêm ảnh trước và sau điều trị', k:'sua thong tin khach hinh anh truoc sau x quang link anh',
    b:['Mở hồ sơ khách → <b>Sửa hồ sơ</b> để đổi thông tin.', 'Bấm <b>Thêm ảnh</b>, dán link ảnh, chọn loại Trước, Trong hoặc Sau điều trị.', 'Bấm <b>Khám · chẩn đoán · kế hoạch →</b> để sang phần Điều trị của khách.'] },
  { n:'Khách hàng', man:'customers', t:'Một khách bị hai hồ sơ', k:'trung lap ho so khach trung gop xoa khach don trung',
    b:['Báo quản lý: vào <b>Cài đặt</b> → thẻ <b>Dữ liệu</b> → dòng <b>Dọn trùng lặp</b> → bấm <b>Kiểm tra</b>.', 'So tên, số điện thoại, ngày sinh cho chắc là cùng một người rồi mới gộp.', 'Không chắc thì để nguyên và hỏi quản lý.'],
    y:'Khách đã có phiếu xuất hoá đơn điện tử thì không xoá được.' },

  /* ---------- Lịch hẹn ---------- */
  { n:'Lịch hẹn', man:'calendar', t:'Đặt lịch hẹn', k:'dat lich hen moi khach hen ngay gio ghe bac si',
    b:['Vào <b>Lịch hẹn</b> → <b>+ Đặt lịch</b> (hoặc <b>+ Lịch hẹn mới</b> ở Tổng quan).', 'Chọn khách, ngày giờ, bác sĩ, ghế và nội dung làm.', 'Bấm <b>Lưu lịch hẹn</b>.'],
    y:'Trùng giờ bác sĩ thì app không cho lưu. Trùng ghế thì app hỏi lại.' },
  { n:'Lịch hẹn', man:'calendar', t:'Đổi giờ, huỷ hẹn, đổi trạng thái', k:'sua lich doi gio huy hen xoa lich trang thai da xac nhan hoan tat',
    b:['Bấm vào lịch hẹn → <b>Sửa</b>, đổi ngày giờ hoặc bác sĩ rồi <b>Lưu lịch hẹn</b>.', 'Trạng thái đi theo thứ tự: Chờ xác nhận → Đã xác nhận → Đang điều trị → Hoàn tất.', 'Khách không tới thì chuyển sang <b>Hủy</b>. Chỉ <b>Xóa lịch</b> khi đặt nhầm.'] },
  { n:'Lịch hẹn', man:'calendar', t:'Nhận khách đặt hẹn online', k:'dat hen online website nhan lich tu choi khach dat qua mang',
    b:['Vào <b>Lịch hẹn</b>, xem phần <b>Đặt hẹn online</b>.', 'Gọi lại cho khách để chốt giờ.', 'Bấm <b>Nhận lịch</b> hoặc <b>Từ chối</b>.'] },
  { n:'Lịch hẹn', man:'calendar', t:'Lịch báo “Răng chưa về từ lab!”', k:'rang chua ve lab canh bao lich hen',
    b:['Gọi lab hỏi giờ giao.', 'Răng về kịp: vào <b>Lab</b> bấm <b>Đã nhận</b>.', 'Không kịp: gọi khách dời hẹn.'] },
  { n:'Lịch hẹn', man:'calendar', t:'Xem lịch theo ngày, tuần, tháng', k:'xem lich ngay tuan thang hom nay',
    b:['Trong <b>Lịch hẹn</b> chọn <b>Ngày</b>, <b>Tuần</b> hoặc <b>Tháng</b>.', 'Bấm <b>Hôm nay</b> để về ngày hiện tại.', 'Ở lịch tháng, bấm <b>Mở ngày này</b> để xem chi tiết.'] },
  { n:'Lịch hẹn', man:'', t:'Bật hoặc tắt lịch âm', k:'lich am am lich ngay am mung 1 ram tet bat tat',
    b:['Ngày âm là số nhỏ nằm cạnh ngày dương, có ở <b>Lịch hẹn</b> và thẻ <b>Lịch nghỉ nhân viên</b> trên Tổng quan.', 'Bỏ chọn ô <b>Lịch âm</b> trên thanh chọn ngày để tắt, chọn lại để bật. Mỗi máy tự nhớ riêng, tắt một nơi thì cả hai lịch cùng tắt.', 'Mùng 1 và rằm hiện màu đỏ. Chữ <b>n</b> sau số tháng là tháng nhuận.'] },

  /* ---------- Điều trị ---------- */
  { n:'Điều trị', man:'treatment', t:'Bốn bước trong màn Điều trị', k:'quy trinh kham dieu tri thu tien hen lan sau',
    b:['Chọn khách ở ô <b>Đổi khách</b>.', '<b>1. Khám</b>: ghi tình trạng răng, chẩn đoán, kế hoạch.', '<b>2. Dịch vụ &amp; điều trị</b>: thêm dịch vụ, ghi diễn biến, công đoạn, đơn thuốc.', '<b>3. Thu tiền</b>: lập phiếu thu.', '<b>4. Hẹn lần sau</b>: bấm <b>+ Đặt lịch hẹn</b>.'] },
  { n:'Điều trị', man:'treatment', t:'Thêm dịch vụ và báo giá', k:'them dich vu bao gia gia rang so luong giam gia khuyen mai chon lab tien lab kieu thao lap sua ham phu kien',
    b:['Ở <b>2. Dịch vụ &amp; điều trị</b> bấm <b>+ Thêm dịch vụ</b>.', 'Chọn răng trên sơ đồ, chọn dịch vụ, xem lại đơn giá và số lượng.', 'Răng sứ và hàm tháo lắp có thêm ô <b>Lab</b>: chọn lab và <b>Loại răng lab</b>, giá tự lấy từ bảng giá của lab. Tiền lab được trừ trước khi tính hoa hồng. Giá lab chỉ quản lý thấy.', 'Hàm tháo lắp: xem ô <b>Kiểu tháo lắp</b>, chọn Bán hàm, Toàn hàm hoặc <b>Sửa hàm tháo lắp</b> (vá hàm, đệm hàm, gắn lại răng rơi, móc, lưới…). Kiểu này quyết định công đoạn để tính hoa hồng.', 'Có giảm giá thì điền <b>Giảm giá %</b> hoặc <b>Giảm thêm ₫</b>, rồi lưu.'],
    y:'Dịch vụ mới lưu ở trạng thái Báo giá. Mỗi răng thành một dòng riêng để theo dõi từng răng.' },
  { n:'Điều trị', man:'treatment', t:'Bán hàng cho khách (bàn chải, nước súc miệng…)', k:'ban hang san pham ban chai nuoc suc mieng tru kho',
    b:['Bấm <b>+ Thêm dịch vụ</b>, chọn món hàng bán trong danh sách. Không chọn răng.', 'Điền số lượng rồi lưu. Kho tự trừ.', 'Sang <b>3. Thu tiền</b> để thu như bình thường.'] },
  { n:'Điều trị', man:'treatment', t:'Làm lại, bảo hành răng cũ', k:'bao hanh lam lai noi voi lan lam truoc',
    b:['Bấm <b>+ Thêm dịch vụ</b>, chọn đúng răng và dịch vụ.', 'Ở <b>Nối với lần làm trước</b>, chọn lần làm cũ.', 'Xem lại giá trước khi lưu.'] },
  { n:'Điều trị', man:'treatment', t:'Đánh dấu tiến trình cho nhiều răng cùng lúc', k:'so do rang chon nhieu rang tien trinh ke hoach',
    b:['Ở Sơ đồ tiến trình bấm <b>Chọn nhiều răng</b>.', 'Bấm vào từng răng, rồi bấm <b>Đặt tiến trình cho … răng</b>.', 'Xong thì bấm <b>Thoát chọn nhiều</b>.'],
    y:'Dịch vụ trên sơ đồ kế hoạch mà chưa có giá thì bấm <b>→ chốt giá</b> để đưa vào bảng dịch vụ.' },
  { n:'Điều trị', man:'treatment', t:'Ghi diễn biến sau mỗi lần làm', k:'dien bien dieu tri ghi chu lan kham noi dung da lam',
    b:['Bấm <b>+ Thêm diễn biến</b>.', 'Chọn dịch vụ (bắt buộc), ghi việc đã làm và dặn dò.', 'Hai bác sĩ cùng làm thì chọn thêm ô <b>Bác sĩ thứ 2</b>: hoa hồng các công đoạn tick trong buổi đó chia đôi.', 'Ô <b>Hình ảnh</b>: chọn Có, Không hoặc Nợ. Chọn Nợ thì dòng diễn biến hiện nhãn <b>Nợ hình ảnh</b>, chụp bù xong bấm vào dòng đó đổi lại thành Có.', 'Lưu. Dịch vụ tự chuyển sang Đang điều trị.'] },
  { n:'Điều trị', man:'treatment', t:'Tick công đoạn đã làm', k:'cong doan hoa hong tien cong luong bac si tro thu',
    b:['Ở dòng dịch vụ bấm <b>Công đoạn</b>.', 'Tick những công đoạn đã làm và chọn đúng người làm. Làm hết thì bấm <b>Chọn tất cả công đoạn</b>.', 'Hai người cùng làm một công đoạn: chọn thêm ở ô <b>+ người thứ 2 (chia đôi)</b> ngay dưới người làm.', 'Bấm <b>Lưu công đoạn</b>.', 'Tick trong lúc ghi diễn biến cũng được: công đoạn chính bác sĩ đó đã làm thì chỉ còn dấu ✓, không có ô tick. Công đoạn ✓ của bác sĩ khác thì vẫn còn ô, tick vào là chuyển hoa hồng công đoạn đó sang bác sĩ đang chọn.'],
    y:'Điều trị tủy có đặt chốt hoặc đổi vật liệu: tick <b>Trám kết thúc</b> rồi tick thêm <b>Có đặt chốt / đổi vật liệu</b>, được cộng thêm 10%. Nút Chọn tất cả không tự tick dòng này. Hoa hồng tính theo công đoạn. Quên tick hoặc chọn sai người thì tiền công cuối tháng sẽ sai. Tẩy trắng: bác sĩ nhận theo phần trăm, trợ thủ và lễ tân nhận khoán theo lần.' },
  { n:'Điều trị', man:'treatment', t:'Kê đơn thuốc và gửi đơn quốc gia', k:'don thuoc ke don toa thuoc lien thong gui don quoc gia bi tu choi',
    b:['Bấm <b>+ Kê đơn mới</b>, chọn thuốc, liều dùng, số ngày.', 'Bấm <b>Soát &amp; gửi đơn quốc gia</b>, xem lại các lỗi app báo.', 'Gửi xong đơn hiện <b>Đã liên thông</b>.', 'Đơn <b>Chờ gửi lại</b>: có mạng thì bấm <b>Gửi lại … đơn chờ</b>. Đơn <b>Bị từ chối</b>: mở ra xem lý do, sửa rồi gửi lại.'] },

  /* ---------- Thu tiền ---------- */
  { n:'Thu tiền', man:'treatment', t:'Lập phiếu thu', k:'thu tien lap phieu thu thanh toan chuyen khoan tien mat dat coc',
    b:['Vào <b>Điều trị</b> → chọn khách → <b>3. Thu tiền</b> → <b>Thu tiền</b>.', 'Tick dịch vụ khách trả lần này.', 'Điền số tiền, hình thức, bác sĩ, người thu tiền rồi lưu.'],
    y:'Khách trả một phần thì ghi đúng số thực nhận, phần còn lại app để ở công nợ.' },
  { n:'Thu tiền', man:'treatment', t:'Giảm giá trên tổng bill', k:'giam gia tong bill khuyen mai phan tram bot tien',
    b:['Khi lập phiếu thu, tìm ô <b>Giảm trên tổng bill</b>.', 'Chọn % hoặc ₫ và gõ mức giảm. App tự chia đều theo tỷ lệ cho các dịch vụ đã tick.'] },
  { n:'Thu tiền', man:'treatment', t:'Sửa hoặc huỷ phiếu thu sai', k:'sua phieu thu sai so tien huy phieu nhat ky luu vet ly do',
    b:['Mở phiếu → <b>Sửa</b>, điền <b>Lý do sửa</b> (bắt buộc) rồi lưu.', 'Phiếu lập nhầm hẳn thì bấm <b>Đánh dấu hủy phiếu</b>. Huỷ nhầm thì bấm <b>Bỏ đánh dấu hủy</b>.'],
    y:'Mọi lần sửa đều được ghi vào Nhật ký lưu vết. Đừng lập phiếu mới để bù phiếu sai, doanh thu sẽ bị đếm hai lần.' },
  { n:'Thu tiền', man:'reports', q:'baocaongay', t:'Khách đang nợ tới trả tiền', k:'cong no khach no tra no tra du thu no',
    b:['Vào <b>Báo cáo</b> → <b>Công nợ</b>, tìm khách, bấm <b>Trả đủ</b>.', 'Khách đang trả bây giờ: bấm <b>Lập phiếu thu</b>.', 'Khách đã trả từ trước mà sổ còn nợ: bấm <b>Xác nhận đã trả đủ</b>.'],
    y:'Chọn đúng một trong hai. Khách đang đưa tiền mà bấm “đã trả trước đó” thì hôm nay thiếu tiền trên sổ.' },
  { n:'Thu tiền', man:'treatment', t:'Hoá đơn điện tử', k:'hoa don dien tu hddt viettel xuat hoa don vat pdf',
    b:['Ở phiếu thu bấm <b>Xuất HĐĐT</b>, kiểm tên và địa chỉ người mua.', 'Bấm <b>Tra lại</b> để lấy trạng thái mới, <b>PDF</b> để xem hoá đơn.', 'Lập nhầm mà còn là bản nháp thì bấm <b>Bỏ nháp</b>.'],
    y:'Phần này còn phụ thuộc kết nối của phòng khám. Chưa rõ thì hỏi quản lý trước khi xuất cho khách.' },

  /* ---------- Bệnh án ---------- */
  { n:'Bệnh án điện tử', man:'benhan', t:'Lập và in bệnh án', k:'benh an dien tu in a4 a3 pdf mau ho so',
    b:['Vào <b>Bệnh án điện tử</b>, chọn khách, chọn đợt điều trị hoặc <b>Mở đợt mới</b>.', 'Điền các mục. Bấm <b>Tự viết từ các mục đã điền</b> để app viết phần tóm tắt, rồi đọc lại.', 'Bấm <b>In khổ A4</b> hoặc <b>Xuất PDF khổ A3 gấp đôi</b>.'],
    y:'Sai tên, ngày sinh, địa chỉ thì bấm <b>Sửa thông tin hành chính →</b>.' },
  { n:'Bệnh án điện tử', man:'benhan', t:'Ký hồ sơ và lấy chữ ký khách', k:'chu ky ky ten khach ky dien tu xac nhan cam ket',
    b:['Mở bệnh án → <b>Ký hồ sơ</b> → <b>Xác nhận ký</b>.', 'Bấm <b>Lấy chữ ký khách</b>, đưa điện thoại hoặc máy tính bảng cho khách ký, rồi <b>Lưu chữ ký</b>.', 'Xem lại bằng <b>Xem chữ ký</b>.'],
    y:'Giấy tờ đã ký thì bị khoá. Muốn sửa phải mở khoá rồi ký lại.' },
  { n:'Bệnh án điện tử', man:'benhan', t:'Cho khách ký bằng điện thoại qua mã QR', k:'ky qr quet ma dien thoai khach ky tu xa chu ky',
    b:['Mở phiếu cần ký, vào phần ký, bấm <b>Ký qua mã QR</b>.', 'Khách mở camera điện thoại quét mã, đọc giấy, ký rồi bấm <b>Tôi đã đọc và ký</b>.', 'Giữ màn hình có mã QR mở. Khách gửi xong thì chữ ký tự vào hồ sơ.'],
    y:'Mỗi mã dùng một lần, trong 15 phút. Sửa phiếu trong lúc khách đang ký thì phải tạo mã mới cho khách ký lại.' },
  { n:'Bệnh án điện tử', man:'benhan', t:'Kho bệnh án: xem hồ sơ còn thiếu chữ ký', k:'kho benh an chua ky du thieu chu ky dang mo da dong loc',
    b:['Vào <b>Bệnh án điện tử</b> → <b>Kho bệnh án</b>.', 'Bấm một ô số để lọc: <b>Đang mở</b>, <b>Đã đóng</b>, <b>Đã ký đủ</b>, <b>Còn phiếu chưa ký</b>.', 'Cột <b>Còn thiếu</b> ghi phiếu nào thiếu chữ ký của ai. Bấm vào dòng để mở đúng hồ sơ đó.'],
    y:'Phiếu sửa sau khi ký cũng tính là chưa ký đủ, phải ký lại.' },
  { n:'Bệnh án điện tử', man:'benhan', t:'Kết thúc hoặc mở lại đợt điều trị', k:'dot dieu tri ket thuc khoa mo khoa sua',
    b:['Điều trị xong bấm <b>Kết thúc đợt điều trị</b>.', 'Cần sửa thông tin đợt thì bấm <b>Sửa đợt</b>. Đợt đã khoá thì bấm <b>Mở khóa để sửa</b>.'] },

  /* ---------- Lab ---------- */
  { n:'Lab', man:'lab', t:'Gởi hàng cho lab', k:'goi lab gui hang mau rang su ngay hen tra',
    b:['Vào <b>Lab</b> → <b>+ Gởi hàng lab</b>.', 'Chọn khách, răng, loại hàng, màu răng, lab và ngày hẹn trả.', 'Lưu. App nhắc khi gần tới hẹn khách mà răng chưa về.'] },
  { n:'Lab', man:'lab', t:'Nhận hàng lab về', k:'nhan hang lab da nhan rang ve kiem tra goi lab ngay',
    b:['Kiểm đúng tên khách, số răng, màu răng.', 'Vào <b>Lab</b>, tìm dòng đó, bấm <b>Đã nhận</b>.', 'Mục <b>Cần gọi lab ngay</b> là hàng trễ hoặc sát giờ hẹn, gọi trước.'] },
  { n:'Lab', man:'lab', t:'Xem số tài khoản của lab', k:'so tai khoan lab stk chuyen khoan cho lab',
    b:['Vào <b>Lab</b> → <b>Thông tin lab · số tài khoản</b>.', 'Bấm <b>Chép STK</b> để dán vào app ngân hàng. Đọc lại tên người nhận trước khi chuyển.'] },

  /* ---------- Kho ---------- */
  { n:'Kho', man:'inventory', t:'Nhập vật tư vào kho', k:'nhap kho vat tu hang ve lo han dung phieu nhap',
    b:['Vào <b>Kho</b>. Vật tư đã có thì bấm <b>+Nhập</b> ở dòng đó, chưa có thì bấm <b>+ Nhập vật tư</b>.', 'Điền số lượng, đơn vị, hạn dùng, giá, nơi bán rồi lưu.'],
    y:'Cùng hạn, giá và nơi bán thì cộng vào lô cũ. Khác một thứ thì app tách thành lô mới.' },
  { n:'Kho', man:'inventory', t:'Nối hàng bán với dịch vụ trong bảng giá', k:'ban qua dich vu tu noi ket noi kho san pham hang ban le',
    b:['Hàng bán lẻ <b>tự nối</b> với dịch vụ cùng tên trong nhóm Sản phẩm chăm sóc răng miệng, không phải chọn gì.', 'Tên khác hẳn nhau thì mở lô hàng, chọn ở ô <b>Bán qua dịch vụ nào</b> rồi lưu. Làm một lần là đủ.', 'Không muốn nối thì chọn <b>Không nối, bán thẳng tên mặt hàng</b>.'],
    y:'Đã nối thì bán ở phần Điều trị là kho tự trừ. Kho chưa ghi giá bán thì lấy giá trong bảng giá.' },
  { n:'Kho', man:'inventory', t:'Xuất vật tư ra dùng', k:'xuat kho lay vat tu tru kho dung',
    b:['Vào <b>Kho</b>, bấm <b>−Xuất</b> ở dòng vật tư, điền số lượng và lý do.', 'App tự trừ lô gần hết hạn trước.'],
    y:'Trợ thủ chỉ nhập kho, không xuất. Cần lấy vật tư thì báo lễ tân xuất.' },
  { n:'Kho', man:'inventory', t:'Sửa hoặc xoá một lô hàng', k:'sua lo xoa lo xoa vat tu nhap nham nhap sai kho',
    b:['Vào <b>Kho</b>, bấm <b>Sửa</b> ở dòng lô đó, chỉnh lại rồi bấm <b>Lưu</b>.', 'Lô nhập nhầm hẳn thì bấm <b>Xóa</b>, đọc kỹ tên và số tồn trong bảng cảnh báo rồi mới đồng ý.'],
    y:'Xoá rồi không lấy lại được. App tự báo quản lý và ghi vào <b>Nhật ký nhập xuất</b>. Lấy hàng ra dùng thì bấm <b>−Xuất</b>, đừng xoá lô. Trợ thủ không sửa, không xoá được.' },
  { n:'Kho', man:'inventory', t:'Nhập kho từ ảnh phiếu giao hàng', k:'chup phieu nhap kho anh hoa don cau nhac',
    b:['Vào <b>Kho</b> → <b>Nhập từ ảnh</b> → <b>Chép câu nhắc</b>.', 'Dán câu nhắc cùng ảnh phiếu vào trợ lý AI, chép bảng nó trả về dán lại vào app.', 'Bấm <b>Xem trước</b>, so từng dòng với phiếu giấy, rồi bấm <b>Nhập … dòng vào kho</b>.'] },
  { n:'Kho', man:'inventory', t:'Màu cảnh báo trong kho', k:'canh bao het han sap het dinh muc do vang qua han',
    b:['Đỏ <b>Quá hạn</b>: bỏ riêng ra, không dùng, báo quản lý.', 'Vàng <b>Sắp hết hạn</b>: còn từ 60 ngày trở xuống, dùng trước.', 'Đỏ <b>Dưới định mức</b>: sắp hết, cần đặt thêm.'] },
  { n:'Kho', man:'inventory', t:'Kiểm kê, xem ai đã nhập xuất', k:'kiem ke dem kho nhat ky nhap xuat lich su lech kho',
    b:['Bấm <b>Kiểm kê hàng bán</b>, đếm thực tế và điền số.', 'Số bị lệch thì mở <b>Nhật ký nhập xuất</b> để xem ai nhập xuất, lúc nào.'] },

  /* ---------- Chăm sóc, thu chi, báo cáo ---------- */
  { n:'Chăm sóc khách', man:'cskh', t:'Gọi nhắc khách lâu chưa quay lại', k:'cham soc khach hang goi dien nhac tai kham lau chua quay lai cskh',
    b:['Vào <b>Chăm sóc KH</b>, chọn <b>Chưa quay lại quá … tháng</b>.', 'Gọi theo danh sách <b>Cần gọi</b>, xong bấm <b>Ghi cuộc gọi</b> và ghi khách nói gì.', 'Khách đã đặt hẹn thì tự rời danh sách. Xem lại ở <b>Nhật ký chăm sóc</b>.'] },
  { n:'Thu chi, báo cáo', man:'thuchi', t:'Ghi khoản chi hằng ngày', k:'chi tieu phieu chi ghi chi mua do tien ra',
    b:['Vào <b>Thu chi</b> → <b>Chi hàng ngày</b> → <b>+ Ghi khoản chi</b>.', 'Điền ngày, nội dung, số tiền, hình thức rồi lưu. Giữ lại hoá đơn giấy.'] },
  { n:'Thu chi, báo cáo', man:'thuchi', t:'Chi phí vận hành, bảo hiểm, lãi lỗ', k:'chi phi van hanh dien nuoc mat bang bhxh bao hiem xa hoi lai lo nam',
    b:['Vào <b>Thu chi</b> → <b>Chi phí vận hành</b>, gõ số vào ô rồi bấm ra ngoài là lưu.', 'Quản lý có thể bấm <b>Chép từ tháng trước</b> rồi sửa chỗ khác.', '<b>Bảo hiểm xã hội</b> → <b>Chi tiết đóng</b> để xem từng người. <b>Lãi lỗ năm</b> để xem cả năm.'] },
  { n:'Thu chi, báo cáo', man:'reports', q:'baocaongay', t:'Báo cáo cuối ngày và doanh thu', k:'doanh thu bao cao ngay thang quy nam xuat excel csv in chot so ket ca',
    b:['Vào <b>Báo cáo</b>, chọn kỳ theo ngày, khoảng ngày, tháng, quý hoặc năm.', 'Hết ngày bấm <b>Báo cáo cuối ngày</b>, đếm tiền mặt và chuyển khoản so với số trong app.', 'Bấm <b>In báo cáo</b> hoặc <b>Xuất CSV (Excel)</b> nếu cần gửi đi.'],
    y:'Lệch tiền thì xem tab <b>Phiếu thu</b> để dò từng phiếu của ngày đó.' },
  { n:'Thu chi, báo cáo', man:'reports', q:'baocaokhach', t:'Xem số khách trong ngày và theo dịch vụ', k:'so khach hang trong ngay khach moi khach theo dich vu media quang cao bao nhieu khach',
    b:['Vào <b>Báo cáo</b>. Nếu thấy hàng tab thì chọn <b>Khách hàng</b>.', 'Chọn <b>Theo ngày</b>, bấm ◀ ▶ để đổi ngày; hoặc chọn khoảng ngày, tháng, quý, năm.', 'Xem bảng <b>Khách theo dịch vụ</b>, bấm vào tên dịch vụ: có một khách thì mở ngay trang dịch vụ của khách đó, nhiều khách thì chọn tên trong danh sách.', 'Ở bảng <b>Khách từng ngày</b>, bấm vào dịch vụ cạnh tên khách để mở thẳng trang dịch vụ của người đó.', 'Cuối mỗi dòng dịch vụ có ô <b>Hình</b>: chọn Có, Không hoặc Nợ là lưu ngay, dùng chung với ô Hình ảnh trong diễn biến của khách.'],
    y:'Khách chưa được ghi dịch vụ nằm ở dòng “Chưa ghi dịch vụ”. Vai trò Media chỉ thấy số khách, không thấy doanh thu.' },

  /* ---------- Nhân sự ---------- */
  { n:'Công việc, lương', man:'hr', t:'Nhận việc và gửi báo cáo cuối ngày', k:'cong viec giao viec phan cong bao cao cuoi ngay tien do',
    b:['Vào <b>Nhân sự</b> → <b>Phân công việc</b>, xem việc được giao.', 'Làm tới đâu bấm <b>Phản hồi tiến độ</b> tới đó.', 'Trước khi về bấm <b>Gửi báo cáo cuối ngày</b>.', 'Người có vai trò Media sẽ thấy thêm bảng khách trong ngày, chọn <b>Hình</b>: Có, Không hoặc Nợ ở cuối từng dòng dịch vụ.'] },
  { n:'Công việc, lương', man:'hr', t:'Xem phiếu lương, sửa thông tin của tôi', k:'luong phieu luong cua toi thong tin ca nhan so dien thoai tai khoan ngan hang',
    b:['Vào <b>Nhân sự</b> → <b>Phiếu lương của tôi</b> để xem lương.', 'Tab <b>Thông tin của tôi</b> → <b>Sửa thông tin của tôi</b> để cập nhật giấy tờ, số điện thoại.', 'Thấy sai số công hoặc hoa hồng thì báo quản lý trước khi chốt lương.'] },

  /* ---------- Quản lý ---------- */
  { n:'Dành cho quản lý', man:'settings', t:'Cấp tài khoản cho nhân viên mới', k:'tao tai khoan nhan vien moi cap quyen vai tro phan quyen',
    b:['<b>Cài đặt</b> → <b>Sửa nhân viên</b>: thêm hồ sơ, điền email và vai trò.', '<b>Cài đặt</b> → <b>Quản lý tài khoản</b> → <b>Cấp tài khoản mới</b>, dùng đúng email đó.', 'Cần khác quyền mặc định thì vào <b>Đặt phân quyền</b>.'],
    y:'Quyền khớp theo email. Email tài khoản khác email trong hồ sơ thì người đó không có quyền.' },
  { n:'Dành cho quản lý', man:'settings', t:'Nhân viên nghỉ việc', k:'nghi viec da nghi khoa tai khoan nhan lai',
    b:['Mở danh sách nhân viên, bấm <b>Đã nghỉ</b>. Tên sẽ ẩn khỏi các ô chọn, hồ sơ cũ vẫn giữ tên.', 'Người đó đi làm lại thì bấm <b>Nhận lại</b>.'],
    y:'Đừng xoá hồ sơ nhân viên, phiếu thu và bệnh án cũ còn cần tên họ.' },
  { n:'Dành cho quản lý', man:'settings', t:'Duyệt nghỉ phép và chấm công ngoài mạng', k:'duyet don nghi phep duyet cham cong ngoai mang',
    b:['<b>Nhân sự</b> → <b>Nghỉ phép</b>: xem các đơn đang chờ và duyệt.', 'Nhân viên xin trực tiếp mà anh chị đồng ý thì tự nhập đơn cho người đó. App hỏi lại nếu vướng quy định, bấm đồng ý là đơn được duyệt.', '<b>Nhân sự</b> → <b>Chấm công</b>: duyệt các lượt chấm ngoài phòng khám, cột <b>Lý do</b> ghi cách phòng khám bao xa. Tổng quan cũng nhắc khi còn lượt chờ.'] },
  { n:'Dành cho quản lý', man:'settings', t:'Tính và chốt lương tháng', k:'bang luong chot luong tinh luong hoa hong kpi thuong phat danh gia thang in phieu',
    b:['<b>Nhân sự</b> → <b>Chấm công</b>, <b>Hoa hồng</b>, <b>KPI · Thưởng · Phạt</b>: soát số liệu trước. Muốn xem tháng trước thì chọn ở ô tháng trong tab Chấm công, Hoa hồng và KPI. Thưởng/phạt mới luôn ghi vào ngày hôm nay.', '<b>Đánh giá tháng</b>: chấm từng người, <b>Lưu tạm</b> hoặc <b>Chốt phiếu</b>.', '<b>Bảng lương</b> → <b>Lưu và chốt</b>, rồi in phiếu.'] },
  { n:'Dành cho quản lý', man:'settings', t:'Sửa bảng giá, bảng giá lab, công đoạn', k:'bang gia doi gia dich vu them dich vu gia lab quy trinh ty le cong doan',
    b:['<b>Cài đặt</b> → <b>Mở bảng giá</b>: thêm dịch vụ, đổi giá.', '<b>Mở bảng giá lab</b>: giá từng lab.', '<b>Mở quy trình</b>: các công đoạn và tỷ lệ dùng để chia hoa hồng. Ô <b>Riêng trợ thủ</b> để trả khoán theo lần cho trợ thủ, còn bác sĩ vẫn theo phần trăm. Tick <b>cộng thêm</b> cho phần chỉ tính khi có làm (như đặt chốt), phần này không nằm trong tổng tỷ trọng.'],
    y:'Giá mới áp dụng cho dịch vụ thêm sau đó. Báo giá cũ của khách vẫn giữ nguyên.' },
  { n:'Dành cho quản lý', man:'settings', t:'Giờ làm việc, mạng và vị trí phòng khám, định mức kho', k:'gio lam viec wifi mang ip vi tri gps ban kinh dinh muc vat tu cai dat',
    b:['<b>Cài đặt</b> → <b>Mở cài đặt</b>: giờ làm việc và mạng phòng khám dùng để chấm công.', '<b>Vị trí phòng khám</b>: cầm điện thoại đứng tại phòng khám, bấm <b>Lấy vị trí hiện tại làm vị trí phòng khám</b> rồi <b>Lưu</b>. Mỗi chi nhánh đặt riêng một lần.', '<b>Đặt định mức</b>: số lượng tối thiểu để app báo sắp hết.'],
    y:'Đổi nhà mạng hoặc thay modem mà mọi người đều bị báo chấm ngoài phòng khám thì vào đây khai lại mạng.' },
  { n:'Dành cho quản lý', man:'settings', t:'Sao lưu và phục hồi dữ liệu', k:'sao luu backup phuc hoi khoi phuc mat du lieu tai ve',
    b:['Bấm <b>⬇</b> trên thanh đầu, hoặc <b>Cài đặt</b> → <b>Mở sao lưu</b>.', 'Bấm <b>Chụp ngay</b> để tạo bản sao lưu, <b>Tải về</b> để cất một bản ra ngoài.', 'Trước khi <b>Phục hồi</b>: tải về một bản hiện tại, và báo mọi người ngừng nhập liệu.'],
    y:'Phục hồi ảnh hưởng dữ liệu của cả phòng khám. Không chắc thì đừng bấm.' },
  { n:'Dành cho quản lý', man:'settings', t:'Xem ai đã sửa, xoá gì', k:'nhat ky luu vet ai sua ai xoa lich su',
    b:['<b>Cài đặt</b> → <b>Mở nhật ký</b>, xem người làm, giờ làm và nội dung thay đổi.'] },

  /* ---------- Gặp sự cố ---------- */
  { n:'Gặp sự cố', man:'', t:'Máy khác không thấy dữ liệu tôi vừa nhập', k:'dong bo mat du lieu khong thay may khac chua len',
    b:['Kiểm tra máy có mạng không.', 'Bấm <b>⟳ Đồng bộ dữ liệu</b> trên thanh đầu ở máy vừa nhập, đợi báo xong.', 'Sang máy kia bấm <b>⟳</b> lần nữa.'],
    y:'Đừng nhập lại lần hai, dữ liệu sẽ bị nhân đôi.' },
  { n:'Gặp sự cố', man:'', t:'Hiện chữ “KHÔNG LƯU ĐƯỢC DỮ LIỆU”', k:'khong luu duoc du lieu loi do bo nho day',
    b:['Dừng nhập, <b>chưa đóng và chưa tải lại trang</b>.', 'Bấm <b>⟳ Đồng bộ dữ liệu</b>, đợi báo xong.', 'Gọi quản lý. Quản lý bấm <b>⬇</b> để sao lưu.', 'Xong hai việc trên mới tải lại trang.'] },
  { n:'Gặp sự cố', man:'', t:'Mất mạng giữa chừng', k:'mat mang rot mang wifi internet offline',
    b:['Cứ nhập tiếp, dữ liệu nằm trên máy đang dùng.', 'Đừng đăng xuất, đừng xoá lịch sử trình duyệt.', 'Có mạng lại thì bấm <b>⟳ Đồng bộ dữ liệu</b>.'] },
  { n:'Gặp sự cố', man:'', t:'Màn hình trắng, bấm không ăn', k:'trang man hinh dung treo lag loi khong bam duoc',
    b:['Hiện “Chưa mở được dữ liệu trên máy này”: đóng các tab khác đang mở app, rồi bấm <b>Thử lại</b>. Đừng xoá dữ liệu trình duyệt.', 'Màn hình trắng: bấm nút tròn <b>Tài khoản</b> → <b>Tải lại bản mới nhất</b>.', 'Không bấm được thì đóng hẳn app rồi mở lại.', 'Vẫn lỗi: chụp màn hình gửi quản lý, ghi rõ lúc đó đang làm gì.'] },
  { n:'Gặp sự cố', man:'', t:'Ba điều tuyệt đối tránh', k:'cam khong duoc luu y quan trong an toan bao mat',
    b:['Không dùng chung tài khoản hoặc cho mượn mật khẩu.', 'Không xoá lịch sử, dữ liệu trình duyệt khi app chưa đồng bộ xong.', 'Không chụp hồ sơ khách gửi ra ngoài phòng khám.'] },
];

const HuongDan = {
  q: '', nhom: '',

  duocDung(m){ return (!m.man || Perm.tabs().includes(m.man)) && (!m.q || Perm.can(m.q)); },
  chu(s){ return Combo.norm(String(s).replace(/<[^>]*>/g, ' ').replace(/&amp;/g, '&')); },

  /* Gõ có dấu hay không dấu đều ra. Trúng tiêu đề xếp trước, rồi từ khoá, rồi nội dung.
     Không gõ gì thì chỉ hiện mục người đó dùng được; gõ thì tìm hết. */
  tim(q, nhom){
    const chu = this.chu(q || '').split(/[^a-z0-9%]+/).filter(Boolean), cum = chu.join(' ');
    const ds = HUONG_DAN.filter(m => !nhom || m.n === nhom);
    if (!chu.length) return ds.filter(m => this.duocDung(m));
    return ds.map((m, i) => {
      const t = this.chu(m.t), k = this.chu(m.k), b = this.chu(m.b.join(' ') + ' ' + (m.y || '') + ' ' + m.n);
      const co = (s, x) => (' ' + s.replace(/[^a-z0-9%]+/g, ' ')).includes(' ' + x);   // khớp từ đầu chữ
      let d = 0;
      for (const x of chu) {
        const p = co(t, x) ? 5 : co(k, x) ? 3 : co(b, x) ? 1 : 0;
        if (!p) return null;
        d += p;
      }
      if (chu.length > 1) d += co(t, cum) ? 10 : co(k, cum) ? 6 : co(b, cum) ? 3 : 0;
      if (this.duocDung(m)) d += 2;
      return { m, d, i };
    }).filter(Boolean).sort((a, b) => b.d - a.d || a.i - b.i).map(x => x.m);
  },

  muc(m, mo){
    return `<details class="hd-muc"${mo ? ' open' : ''}>
      <summary><span>${m.t}</span>${this.duocDung(m) ? '' : '<span class="pill warn">Tài khoản này không có quyền</span>'}</summary>
      <ol>${m.b.map(x => `<li>${x}</li>`).join('')}</ol>
      ${m.y ? `<div class="hd-luuy"><b>Lưu ý:</b> ${m.y}</div>` : ''}
    </details>`;
  },

  /* Kết quả. Ô trong Cài đặt chỉ xổ ra khi đã gõ, để trang Cài đặt không dài thêm. */
  ketQua(day){
    const q = this.q.trim();
    if (!q && !day) return '';
    const ds = this.tim(q, day ? this.nhom : '');
    if (!ds.length) return `<div class="note-block" style="margin-top:10px">Không tìm thấy “${h(q)}”. Thử gõ ngắn hơn, ví dụ “phiếu thu”, “nghỉ phép”, “nhập kho”${
      day && this.nhom ? ', hoặc chọn lại <b>Tất cả</b>' : ''}.</div>`;
    if (q) return `<div class="hint" style="margin:10px 0 4px">${ds.length} mục phù hợp</div>` + ds.map((m, i) => this.muc(m, i === 0)).join('');
    let truoc = '';
    return ds.map(m => (m.n !== truoc ? `<h3 class="hd-nhom">${truoc = m.n}</h3>` : '') + this.muc(m)).join('');
  },

  o(id, day){
    return `<input type="search" id="${id}" class="hd-tim" value="${h(this.q)}" autocomplete="off"
        placeholder="Gõ việc cần làm, ví dụ: xin nghỉ, sửa phiếu thu" aria-label="Tìm trong hướng dẫn sử dụng"
        oninput="HuongDan.go(this.value, ${day})">`;
  },
  go(v, day){
    this.q = v;
    const e = document.getElementById(day ? 'hdKqDay' : 'hdKq');
    if (e) e.innerHTML = this.ketQua(day);
  },
  chonNhom(n){
    this.nhom = n;
    const c = document.getElementById('hdNhom'), e = document.getElementById('hdKqDay');
    if (c) c.innerHTML = this.nutNhom();
    if (e) e.innerHTML = this.ketQua(true);
  },
  nutNhom(){
    const ds = [...new Set(HUONG_DAN.filter(m => this.duocDung(m)).map(m => m.n))];
    return ['', ...ds].map(n => `<button class="btn small${n === this.nhom ? ' primary' : ''}" aria-pressed="${n === this.nhom}"
      onclick="HuongDan.chonNhom('${n}')">${n || 'Tất cả'}</button>`).join('');
  },

  theCaiDat(){
    return `<div class="card mb"><div class="card-h"><h2>Hướng dẫn sử dụng</h2><div class="spacer"></div>
        <button class="btn small" onclick="HuongDan.mo()">Xem tất cả</button></div>
      <div class="card-b">${this.o('hdTim', false)}
        <div class="hint" style="margin-top:6px">Nhân viên tự tra ở nút tròn <b>Tài khoản</b> góc trên bên phải → <b>Hướng dẫn sử dụng</b>.</div>
        <div id="hdKq">${this.ketQua(false)}</div></div></div>`;
  },
  mo(){
    this.nhom = ''; this.q = '';
    App.modal('Hướng dẫn sử dụng', `${this.o('hdTimDay', true)}
      <div id="hdNhom" class="hd-chon">${this.nutNhom()}</div>
      <div id="hdKqDay">${this.ketQua(true)}</div>`);
  },
};
