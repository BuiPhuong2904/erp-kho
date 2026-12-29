Dự án: bản dựng thử (wireframe) phân hệ Kho của ERP CORE, HTML và JS thuần trong thư mục `erp-kho`. Bản gốc ở `05_Wireframe` giữ nguyên để đối chiếu.

Tài liệu căn cứ: 12 BRD, `04_Output/SITEMAP_KHO_TO_BE_THEO_BRD.mm` và `04_Output/DANH_SACH_SUA_WIREFRAME_KHO.md` (79 màn, chia 6 đợt).

Quy tắc khi sửa:
1. Đọc file trước khi sửa. Chỉ sửa đúng màn thuộc đợt đang làm, không tạo lại file từ đầu, không bỏ tính năng ngoài danh sách đã duyệt.
2. Giữ HTML, CSS và JS thuần, không thêm thư viện. Màn mới dùng CSS trong `kho.css` và lớp `kg-` của `kho_giao_dien.js`.
3. Sáu vai trò: Kho cấp 0, Kho cấp 1, Nhân viên nội bộ, Sale, Người duyệt - Kế toán - Quản lý, Quản trị.
4. Quy tắc nghiệp vụ dùng chung (duyệt, hủy, đảo, điều chỉnh, quét mã, in tem, SKU, kho, phân quyền) nằm ở `kho_chung.js`; phần giao diện dùng chung ở `kho_giao_dien.js`. Tồn, nhập kho, đơn bán, quà và quyền lợi số: quy tắc ở `kho_nhap_xuat.js`, màn hình ở `kho_nhap_xuat_gd.js`. Cấp hàng, đợt giao, thực nhận, ngoại lệ và trả hàng: quy tắc ở `kho_cap_hang.js`, màn hình ở `kho_cap_hang_gd.js`. Tài sản nội bộ, cấp phát, thu hồi và chuyển đổi mục đích: quy tắc ở `kho_tai_san.js`, màn hình ở `kho_tai_san_gd.js`. Sự cố, bảo hành, đổi trả: quy tắc ở `kho_su_co.js`, màn hình ở `kho_su_co_gd.js`. Kiểm kê: quy tắc ở `kho_kiem_ke.js`, màn hình ở `kho_kiem_ke_gd.js`. Màn P1 (việc chờ, quét nhanh, dashboard, báo cáo, cảnh báo, Min - Max, ký gửi, trả hàng, mất hỏng, bảo hành sắp hết, nghiệp vụ tổng hợp, đối soát tự động): quy tắc ở `kho_theo_doi.js`, màn hình ở `kho_theo_doi_gd.js`, nạp sau `kho_kiem_ke_gd.js`. Lịch sử hàng hóa, bảng giá vốn và trạng thái kỳ ký gửi: `kho_bao_cao_gd.js`. Các file này nạp sau `kho_chung.js`, đúng thứ tự trên. Không viết lại các quy tắc này trong từng trang.
   Thanh mô phỏng (đổi vai trò, giả lập giờ, lỗi tải, đặt lại dữ liệu) ở `kho_mo_phong.js`, nạp trong `<head>` trước mọi file .js khác. Trang mới phải nạp file này; không thêm lại link chọn vai hay cụm nút thử trong từng trang. `song_song.html` mở hai vai trò cạnh nhau. Kịch bản thử của nút Hướng dẫn ở `kho_huong_dan.js`. `index.html` chỉ chuyển thẳng vào Kho cấp 0, không có trang chọn vai.
5. Dữ liệu dùng chung lưu ở localStorage, khóa `ERP_KHO_CHUNG_V1`. Thêm trường mới thì bổ sung giá trị mặc định khi đọc để dữ liệu cũ không làm hỏng trang.
6. Một SKU dùng chung cho mọi mục đích; mã SKU không chứa mục đích. Mã quét: PRD cho SKU, UNT cho từng chiếc, ENT cho quyền lợi số.
7. Danh sách dài phải phân trang.
8. Chữ trên giao diện là tiếng Việt vận hành tự nhiên, không lộ tên trạng thái trong code, không ghi chú kiểu "chờ chốt".
9. Sửa xong kiểm cú pháp file .js và script trong .html, mở thử trên trình duyệt, rồi tóm tắt file đã sửa và phần cần test.
