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

## menu-tai-khoan.js

Nút **Tải lại bản mới nhất** phải nằm trong menu Tài khoản, hiện cho **mọi quyền**.
Lý do: nó vốn chỉ có trong Cài đặt, mà Cài đặt chỉ Quản lý mới vào được — máy ở quầy
do lễ tân và trợ thủ dùng thì không ai cập nhật được app, kẹt bản cũ vô thời hạn.

Bài kiểm chạy menu với bốn quyền (Quản lý, Lễ tân, Trợ thủ, Bác sĩ) và đòi: ai cũng
thấy nút tải lại; nút **Cài đặt** chỉ hiện cho người thật sự vào được (trước đây hiện
cho mọi người rồi bấm vào bị từ chối); menu in đúng số bản máy đó đang chạy.
