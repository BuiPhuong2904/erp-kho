/* Kịch bản thử, mở từ nút Hướng dẫn trên thanh mô phỏng (kho_mo_phong.js nạp khi bấm). */
(function (global) {
  'use strict';

  const NOI_DUNG = `
<h3 class="mp-hd-muc" style="margin-top:0;">Bắt đầu từ đâu</h3>
<div class="flow-card">
<ul class="flow-list"><li>Chọn khu vực ở ô <b>Vai trò</b> trên cùng. Trong Kho cấp 0, ô <b>Người đang thao tác</b> đổi giữa Thủ kho và Hành chính.</li><li>Mở <b>Trung tâm công việc</b> để xem việc đang chờ, bấm <b>Mở</b> để làm.</li><li>Mở một phiếu đang chờ sẽ thấy dòng <b>Việc tiếp theo</b>: ai làm, làm ở đâu.</li><li>Muốn làm lại từ đầu, bấm <b>Dữ liệu</b> rồi đặt lại.</li></ul>
</div>
<h3 class="mp-hd-muc">Ai làm tiếp</h3>
<div class="flow-card"><div class="flow-title">Bán hàng</div><ul class="flow-list"><li>Sale lập đơn và xác nhận, hệ thống giữ hàng.</li><li>Sale bàn giao đơn cho Kho.</li><li>Đủ hàng, hợp đồng có hiệu lực và quà không vướng thì phiếu xuất tự sinh.</li><li>Thủ kho quét mã và xác nhận xuất.</li></ul></div>
<div class="flow-card"><div class="flow-title">Nhập kho</div><ul class="flow-list"><li>Thủ kho lập phiếu nhập.</li><li>Đạt hết điều kiện thì ghi sổ ngay. Chưa đạt thì người duyệt duyệt rồi mới ghi sổ.</li></ul></div>
<div class="flow-card"><div class="flow-title">Cấp hàng cho đại lý</div><ul class="flow-list"><li>Kho cấp 1 gửi yêu cầu.</li><li>Người duyệt duyệt.</li><li>Kho cấp 0 tạo đợt giao và quét hàng.</li><li>Kho cấp 1 nhận hàng.</li></ul></div>
<div class="flow-card"><div class="flow-title">Cấp phát tài sản</div><ul class="flow-list"><li>Nhân viên gửi yêu cầu.</li><li>Quản lý trực tiếp duyệt, rồi HR. Từ 30 triệu hoặc vượt định mức thì thêm Ban Giám đốc.</li><li>Hành chính bàn giao.</li><li>Nhân viên xác nhận đã nhận.</li></ul></div>
<h3 class="mp-hd-muc">Từ hay gặp</h3>
<div class="flow-card"><ul class="flow-list"><li><b>Mục đích</b>: hàng để bán, làm quà tặng, hoặc làm tài sản nội bộ.</li><li><b>Giữ hàng</b>: để riêng số lượng cho một đơn, đơn khác không lấy được.</li><li><b>Khả dụng</b>: tồn trừ đi phần đang giữ và phần cách ly.</li><li><b>Cách ly</b>: hàng lỗi hoặc chờ kiểm tra, chưa dùng được.</li><li><b>Ghi sổ</b>: lúc tồn kho thật sự tăng hoặc giảm.</li><li><b>Ký gửi</b>: hàng của công ty để tại kho đại lý, định kỳ đối soát phần đã bán.</li><li><b>Quyền lợi số</b>: gói phần mềm cấp cho khách, không có hàng vật lý để quét.</li></ul></div>
<h3 class="mp-hd-muc">Kịch bản thử</h3>
<p class="demo-sync-note">Phiếu, mã và cấu hình đã nối giữa các vai trò. Tồn, nhập kho, đơn bán, quà, cấp hàng và trả hàng cũng dùng chung một nguồn. Sự cố, tài sản và kiểm kê cũng dùng chung giữa các vai trò.</p>
<div class="flow-card">
<div class="flow-head"><span class="flow-pill">Kịch bản 1</span></div>
<div class="flow-title">Duyệt hai lần và chặn tự duyệt</div>
<ul class="flow-list"><li>Trần Văn Minh duyệt PN-202612-024 lần một, đổi sang Vũ Thanh Bình duyệt lần hai.</li><li>Đổi sang Phạm Quốc Bảo để thấy phiếu tự lập không tự duyệt được.</li></ul>
<div class="flow-actions"><a class="action-btn primary" href="./nv_pheduyet_ketoan_wireframe.html#a1">Mở Duyệt tập trung</a></div>
</div>
<div class="flow-card">
<div class="flow-head"><span class="flow-pill">Kịch bản 2</span></div>
<div class="flow-title">Quét mã xuất bán</div>
<ul class="flow-list"><li>Mở đơn DH-2026-0945, quét mã đúng và các mã sai để xem điều kiện nào không đạt.</li><li>Quét đủ thì nút xác nhận mới bật.</li></ul>
<div class="flow-actions"><a class="action-btn primary" href="./cap0_part_a_wireframe.html#s4">Mở Xuất bán</a></div>
</div>
<div class="flow-card">
<div class="flow-head"><span class="flow-pill">Kịch bản 3</span></div>
<div class="flow-title">Sửa phiếu đã ghi sổ</div>
<ul class="flow-list"><li>Mở PN-202612-019, lập chứng từ đảo hoặc điều chỉnh, rồi sang vai duyệt để ghi sổ.</li><li>PN-202612-011 không đảo được vì hàng đã đi tiếp.</li></ul>
<div class="flow-actions"><a class="action-btn primary" href="./cap0_part_b_wireframe.html#s11">Mở Lịch sử phiếu</a><a class="action-btn " href="./nv_pheduyet_ketoan_wireframe.html#a1">Sang trang duyệt</a></div>
</div>
<div class="flow-card">
<div class="flow-head"><span class="flow-pill">Kịch bản 4</span></div>
<div class="flow-title">Đổi ngưỡng duyệt và quyền</div>
<ul class="flow-list"><li>Đổi ngưỡng 30 triệu, phiếu gửi sau đó theo ngưỡng mới, phiếu đang chờ giữ ngưỡng cũ.</li><li>Bật quyền quà tặng hoặc tài sản nội bộ cho kho cấp 1.</li></ul>
<div class="flow-actions"><a class="action-btn primary" href="./quan_tri_wireframe.html#duyet">Mở Phê duyệt</a><a class="action-btn " href="./quan_tri_wireframe.html#quyen">Mở Phân quyền</a></div>
</div>
<div class="flow-card">
<div class="flow-head"><span class="flow-pill">Kịch bản 5</span></div>
<div class="flow-title">Nhập kho rồi tự bù đơn thiếu</div>
<ul class="flow-list"><li>Tạo phiếu nhập 10 SP-TOK32, đủ chứng từ, giá trị dưới ngưỡng thì ghi sổ ngay.</li><li>Mở Xuất bán: đơn DH-2026-0947 đủ hàng và có phiếu xuất.</li></ul>
<div class="flow-actions"><a class="action-btn primary" href="./cap0_part_a_wireframe.html#s3">Mở Nhập kho</a></div>
</div>
<div class="flow-card">
<div class="flow-head"><span class="flow-pill">Kịch bản 6</span></div>
<div class="flow-title">Bấm vào số tồn</div>
<ul class="flow-list"><li>Bấm Tồn, Đang giữ, Cách ly hoặc Chờ hàng để xem đúng các phiếu tạo ra con số đó.</li></ul>
<div class="flow-actions"><a class="action-btn primary" href="./cap0_part_a_wireframe.html#s1">Mở Tồn kho</a></div>
</div>
<div class="flow-card">
<div class="flow-head"><span class="flow-pill">Kịch bản 7</span></div>
<div class="flow-title">Đơn của Sale từ nháp đến xuất kho</div>
<ul class="flow-list"><li>Xác nhận DH-MB-0949 để giữ hàng công ty trước, hàng riêng của đại lý sau, rồi bàn giao.</li><li>Sang Kho cấp 1 quét mã và xuất kho.</li></ul>
<div class="flow-actions"><a class="action-btn primary" href="./sale_wireframe.html#don">Mở đơn của Sale</a></div>
</div>
<div class="flow-card">
<div class="flow-head"><span class="flow-pill">Kịch bản 8</span></div>
<div class="flow-title">Quà chờ duyệt và quà phần mềm</div>
<ul class="flow-list"><li>Đơn DH-2026-0944 có quà vượt hạn mức: thử đổi quà, chờ duyệt hoặc không tặng kèm.</li><li>Trong Sổ quyền lợi số, mở ENT00090022 để đối soát trước khi cấp lại.</li></ul>
<div class="flow-actions"><a class="action-btn primary" href="./sale_wireframe.html#qua">Mở Quà kèm đơn</a></div>
</div>
<div class="flow-card">
<div class="flow-head"><span class="flow-pill">Kịch bản 9</span></div>
<div class="flow-title">Duyệt một phần rồi giao nhiều đợt</div>
<ul class="flow-list"><li>Người duyệt mở YC-202612-018 xin 40 USB, sửa số duyệt còn 25. Phần 15 còn lại vẫn chờ.</li><li>Sang Kho cấp 0 tạo đợt giao, quét hàng, xác nhận xuất rồi xem phiếu xuất kho gửi đại lý.</li></ul>
<div class="flow-actions"><a class="action-btn primary" href="./nv_pheduyet_ketoan_wireframe.html#a1">Mở Duyệt tập trung</a></div>
</div>
<div class="flow-card">
<div class="flow-head"><span class="flow-pill">Kịch bản 10</span></div>
<div class="flow-title">Nhận thiếu, hỏng và sai Serial</div>
<ul class="flow-list"><li>Kho cấp 1 vào Nhận và giao hàng, nhận đợt IS-202612-041. Quét một phần, đánh dấu một chiếc hỏng, báo thiếu phần còn lại.</li><li>Kho cấp 0 vào Ngoại lệ, chọn cách xử lý cho từng chiếc. Cách làm đổi tồn phải qua người duyệt.</li></ul>
<div class="flow-actions"><a class="action-btn primary" href="./cap1_wireframe.html#c2">Mở Kho cấp 1</a></div>
</div>
<div class="flow-card">
<div class="flow-head"><span class="flow-pill">Kịch bản 11</span></div>
<div class="flow-title">Trả hàng về kho cấp 0</div>
<ul class="flow-list"><li>Người duyệt duyệt YT-202612-006, Kho cấp 1 quét và gửi trả.</li><li>Kho cấp 0 nhận đợt RET-10-MB-003 đang trên đường về.</li></ul>
<div class="flow-actions"><a class="action-btn primary" href="./cap0_part_a_wireframe.html#s6">Mở Kho cấp 0</a></div>
</div>
<h3 class="mp-hd-muc">Các trạng thái</h3>
<div class="modern-card lifecycle-card">
<div class="lifecycle-head"><h3 class="lifecycle-title">Trạng thái phiếu kho</h3></div>
<div class="flow-steps"><span class="step-pill slate">Bản nháp</span><span class="step-arrow">→</span><span class="step-pill amber">Chờ duyệt</span><span class="step-arrow">→</span><span class="step-pill sky">Đã xác nhận</span><span class="step-arrow">→</span><span class="step-pill indigo">Đã phê duyệt</span><span class="step-arrow">→</span><span class="step-pill emerald">Đã ghi sổ</span><span class="step-pill rose">Từ chối</span><span class="step-pill rose">Đã hủy</span></div>
<p class="lifecycle-note">Phiếu dưới 30 triệu duyệt một lần, từ 30 triệu trở lên duyệt hai lần. Phiếu đã ghi sổ mà sai thì lập chứng từ đảo hoặc điều chỉnh.</p>
</div>
<div class="modern-card lifecycle-card">
<div class="lifecycle-head"><h3 class="lifecycle-title">Trạng thái yêu cầu</h3></div>
<div class="flow-steps"><span class="step-pill slate">Nháp</span><span class="step-arrow">→</span><span class="step-pill amber">Chờ duyệt</span><span class="step-arrow">→</span><span class="step-pill indigo">Đã duyệt</span><span class="step-arrow">→</span><span class="step-pill sky">Đang thực hiện</span><span class="step-arrow">→</span><span class="step-pill emerald">Hoàn tất</span><span class="step-pill rose">Từ chối</span><span class="step-pill rose">Đã hủy</span></div>
<p class="lifecycle-note">Yêu cầu được duyệt rồi mới lập phiếu kho để thực hiện.</p>
</div>
`;

  const CSS = `
  .mp-hd { position: fixed; inset: 0; z-index: 140; display: none; justify-content: flex-end; background: rgba(15,23,42,.35); }
  .mp-hd.mo { display: flex; }
  .mp-hd-khay { width: min(520px, 100%); height: 100%; display: flex; flex-direction: column; background: #fff; box-shadow: 0 20px 50px -12px rgba(15,23,42,.22); }
  .mp-hd-dau { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 14px 18px; border-bottom: 1px solid #E2E8F0; }
  .mp-hd-dau h2 { margin: 0; font-size: 15px; }
  .mp-hd-than { flex: 1; overflow-y: auto; padding: 14px 18px; }
  .mp-hd .demo-sync-note { margin: 0 0 12px; color: #475569; background: #EEF2FF; border: 1px solid #C7D2FE; border-radius: 10px; padding: 10px 12px; }
  .mp-hd .flow-card, .mp-hd .lifecycle-card { border: 1px solid #E2E8F0; border-radius: 12px; padding: 12px 14px; margin-bottom: 10px; }
  .mp-hd .flow-pill { font-size: 11px; font-weight: 700; color: #4338CA; background: #EEF2FF; border-radius: 9999px; padding: 2px 9px; }
  .mp-hd .flow-title, .mp-hd .lifecycle-title { margin: 8px 0 4px; font-size: 13.5px; font-weight: 700; }
  .mp-hd .flow-list { margin: 0 0 10px; padding-left: 18px; color: #475569; }
  .mp-hd .flow-actions { display: flex; flex-wrap: wrap; gap: 8px; }
  .mp-hd .action-btn { text-decoration: none; border: 1px solid #CBD5E1; border-radius: 8px; padding: 5px 11px; color: #0F172A; font-weight: 600; font-size: 12px; }
  .mp-hd .action-btn.primary { background: #4F46E5; border-color: #4F46E5; color: #fff; }
  .mp-hd .mp-hd-muc { margin: 18px 0 8px; font-size: 14px; }
  .mp-hd .flow-steps { display: flex; flex-wrap: wrap; align-items: center; gap: 4px; margin: 8px 0; }
  .mp-hd .step-pill { font-size: 11px; border-radius: 9999px; padding: 2px 8px; background: #F1F5F9; color: #475569; }
  .mp-hd .step-pill.amber { background: #FFFBEB; color: #B45309; }
  .mp-hd .step-pill.sky { background: #F0F9FF; color: #0369A1; }
  .mp-hd .step-pill.indigo { background: #EEF2FF; color: #4338CA; }
  .mp-hd .step-pill.emerald { background: #ECFDF5; color: #047857; }
  .mp-hd .step-pill.rose { background: #FFF1F2; color: #BE123C; }
  .mp-hd .lifecycle-note { margin: 0; color: #64748B; }
  `;

  const doc = global.document;
  let khay = null;
  const dong = () => { if (khay) khay.classList.remove('mo'); };
  function dung() {
    const s = doc.createElement('style');
    s.textContent = CSS;
    doc.head.appendChild(s);
    khay = doc.createElement('div');
    khay.className = 'mp-hd';
    khay.setAttribute('role', 'dialog');
    khay.setAttribute('aria-modal', 'true');
    khay.setAttribute('aria-label', 'Hướng dẫn');
    khay.innerHTML = '<div class="mp-hd-khay"><div class="mp-hd-dau"><h2>Hướng dẫn</h2><button type="button" class="mp-nut" data-dong>Đóng</button></div><div class="mp-hd-than">' + NOI_DUNG + '</div></div>';
    doc.body.appendChild(khay);
    khay.addEventListener('click', (e) => { if (e.target === khay || e.target.closest('[data-dong], a')) dong(); });
    doc.addEventListener('keydown', (e) => { if (e.key === 'Escape') dong(); });
  }

  global.KhoHD = { mo: () => { if (!khay) dung(); khay.classList.add('mo'); } };
})(window);
