/* =====================================================================
   KHO - QUY TẮC CỦA CÁC MÀN P1 (đợt 6)
   Min - Max, đối soát ký gửi, biên bản mất hỏng, bảo hành sắp hết,
   việc chờ, cảnh báo, đối soát tự động, nghiệp vụ tổng hợp.
   Nạp sau kho_kiem_ke_gd.js.
   ===================================================================== */
(function (global) {
  'use strict';
  const K = global.KhoChung; const N = global.KhoNX; const T = global.KhoTS; const SC = global.KhoSC; const CH = global.KhoCH;
  const { so, tien } = K; const CT = N.CT; const KHO0 = K.KHO0;
  const bayGio = () => new Date().toISOString();
  const loi = (...ds) => ({ ok: false, loi: ds });
  const td = () => {
    const st = K.doc();
    if (!st.td) st.td = { ky: [], nhuCau: [], boQua: [], canhBao: { tat: [], nhan: {}, ngayBaoHanh: 30 }, doiSoat: [], deNghi: [] };
    if (!st.cauHinhDuyet.some((c) => c.loai === 'bbMatHong')) st.cauHinhDuyet.push({ loai: 'bbMatHong', kho: '*', cach: 'phaiDuyet', nguong: K.NGUONG_GOC, nguoiDuyet1: 'NV-0005', nguoiDuyetCuoi: 'NV-0003', han: 2 });
    return st.td;
  };
  const tenSku = (s) => (K.sku(s) || {}).name || s;
  const khoCap1 = () => K.doc().khos.filter((k) => k.cap === 1);
  const soNgay = (iso) => Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);

  // ---------- Min - Max và đề xuất bổ sung ----------
  function dsMinMax(kho) {
    const n = N.nx(); td();
    return N.dsTon(kho).filter((r) => r.chu === CT).map((r) => {
      const muc = n.muc[`${kho}|${r.sku}|${r.mucDich}`] || null;
      const san = r.khaDung + r.dangVe - r.choHang;
      const boQua = td().boQua.find((b) => b.kho === kho && b.sku === r.sku && b.md === r.mucDich);
      const de = muc && san < muc.min && !boQua ? muc.max - san : 0;
      return { kho, sku: r.sku, md: r.mucDich, kd: r.khaDung, ve: r.dangVe, cho: r.choHang, san, min: muc ? muc.min : null, max: muc ? muc.max : null, de, boQua };
    });
  }
  function datMinMax(kho, sku, md, min, max) {
    if (!(Number.isInteger(min) && min >= 0 && Number.isInteger(max))) return loi('Min và Max phải là số nguyên từ 0.');
    if (max < min) return loi('Max không được nhỏ hơn Min.');
    N.nx().muc[`${kho}|${sku}|${md}`] = { min, max };
    td().boQua = td().boQua.filter((b) => !(b.kho === kho && b.sku === sku && b.md === md));
    K.luu(); return { ok: true };
  }
  function boQuaDeXuat(kho, sku, md, lyDo, nguoi) { td().boQua.push({ kho, sku, md, lyDo, nguoi, luc: bayGio() }); K.luu(); return { ok: true }; }
  function xacNhanNhuCau(kho, sku, md, sl, nguoi) {
    td().nhuCau.unshift({ kho, sku, md, sl, nguoi, luc: bayGio() });
    td().boQua.push({ kho, sku, md, lyDo: 'Đã ghi nhu cầu nhập bổ sung', nguoi, luc: bayGio() });
    K.luu(); return { ok: true };
  }

  // ---------- Đối soát ký gửi theo tháng ----------
  const TT_KY = { tam: 'Trong tháng, tạm tính', daiLy: 'Chờ đại lý xác nhận', lech: 'Có chênh lệch', cap0: 'Chờ cấp 0 quyết định', choChot: 'Chờ chốt', chot: 'Đã chốt' };
  const thang = (iso) => { const d = new Date(iso); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; };
  const thangTruoc = (n) => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - n); return thang(d.toISOString()); };
  // Giá ký kết của bản dựng thử: giá vốn cộng 20%, làm tròn nghìn
  const giaKy = (sku) => Math.round(N.giaVon(KHO0, sku, CT) * 1.2 / 1000) * 1000;
  function tinhDong(kho, ky) {
    // Chứng từ đảo tính theo loại phiếu gốc, vào tháng ghi sổ của phiếu đảo
    const ps = N.phatSinh(kho).filter((x) => x.chu === CT && x.mucDich === 'sale').map((x) => { if (x.kieu !== 'dao') return x; const g = K.phieu((K.phieu(x.ct) || {}).goc); return Object.assign({}, x, { kieu: g ? g.loai : x.kieu }); });
    return N.dsTon(kho).filter((r) => r.chu === CT && r.mucDich === 'sale').map((r) => {
      const cua = ps.filter((x) => x.sku === r.sku);
      const cong = (ds) => ds.reduce((s, x) => s + x.sl, 0);
      const trong = cua.filter((x) => thang(x.luc) === ky);
      const ban = -cong(trong.filter((x) => x.kieu === 'xuatBan')); const hoan = cong(trong.filter((x) => x.kieu === 'nhapHoan' && !x.cachLy));
      const cuoi = r.ton - cong(cua.filter((x) => thang(x.luc) > ky));
      return { sku: r.sku, ban, hoan, rong: ban - hoan, gia: giaKy(r.sku), cuoi, lech: '' };
    }).filter((d) => d.ban || d.hoan || d.cuoi);
  }
  function dsKy() {
    const t = td();
    khoCap1().forEach((k) => [1, 0].forEach((lui) => {
      const ky = thangTruoc(lui);
      const cu = t.ky.find((x) => x.kho === k.ma && x.ky === ky);
      // Tháng đang chạy chỉ xem tạm; hết tháng mới gửi đại lý xác nhận
      if (cu) {
        if (!lui && cu.tt !== 'chot') { cu.tt = 'tam'; cu.dong = tinhDong(k.ma, ky); }
        else if (cu.tt === 'tam') { cu.dong = tinhDong(k.ma, ky); const h = new Date(); h.setTime(K.congNgayLv(h, N.chinhSach().hanPhanHoi).getTime()); cu.tt = 'daiLy'; cu.han = h.toISOString().slice(0, 10); cu.log.push({ luc: bayGio(), nguoi: 'Hệ thống', viec: 'Hết tháng, gửi đại lý xác nhận' }); K.luu(); }
        return;
      }
      const dong = tinhDong(k.ma, ky); if (!dong.length) return;
      const han = new Date(); if (lui) han.setDate(han.getDate() - 2); else han.setTime(K.congNgayLv(han, N.chinhSach().hanPhanHoi).getTime());
      t.ky.push({ ma: `KG-${ky.replace('-', '')}-${k.ma.slice(6)}`, kho: k.ma, ky, dong, tt: lui ? 'daiLy' : 'tam', han: han.toISOString().slice(0, 10), log: [{ luc: bayGio(), nguoi: 'Hệ thống', viec: 'Lập bảng đối soát' }] });
      K.luu();
    }));
    return t.ky.slice().sort((a, b) => b.ky.localeCompare(a.ky) || a.kho.localeCompare(b.kho));
  }
  const ky = (ma) => td().ky.find((x) => x.ma === ma) || null;
  const thanhTien = (k) => k.dong.reduce((s, d) => s + d.rong * d.gia, 0);
  const quaHanKy = (k) => k.tt === 'daiLy' && k.han < T.homNay();
  function chuyenKy(k, tt, nguoi, viec) { k.tt = tt; k.log.push({ luc: bayGio(), nguoi: K.ten(nguoi), viec }); K.luu(); return { ok: true }; }
  const dongY = (ma, nguoi) => chuyenKy(ky(ma), 'choChot', nguoi, 'Đại lý xác nhận đồng ý');
  function baoLech(ma, lech, nguoi) {
    const k = ky(ma); if (!lech.some(Boolean)) return loi('Ghi lý do cho ít nhất một dòng bị lệch.');
    k.dong.forEach((d, i) => { d.lech = lech[i] || ''; });
    return chuyenKy(k, 'lech', nguoi, 'Đại lý báo chênh lệch');
  }
  function tinhLai(ma, nguoi, noiDung) {
    const k = ky(ma); if (!noiDung) return loi('Ghi phản hồi cho đại lý.');
    const cu = k.dong; k.dong = tinhDong(k.kho, k.ky).map((d) => Object.assign(d, { lech: (cu.find((x) => x.sku === d.sku) || {}).lech || '' }));
    return chuyenKy(k, 'daiLy', nguoi, `Kế toán tính lại và phản hồi: ${noiDung}`);
  }
  const chuyenCap0 = (ma, nguoi) => chuyenKy(ky(ma), 'cap0', nguoi, 'Chuyển cấp 0 quyết định');
  function quyetDinh(ma, noiDung, nguoi) { const k = ky(ma); if (!noiDung) return loi('Ghi quyết định và lý do.'); k.quyetDinh = noiDung; return chuyenKy(k, 'choChot', nguoi, `Cấp 0 quyết định: ${noiDung}`); }
  const chotKy = (ma, nguoi) => ky(ma).ky >= thangTruoc(0) ? loi('Hết tháng mới chốt được kỳ này.') : chuyenKy(ky(ma), 'chot', nguoi, 'Kế toán chốt, gửi số liệu sang Kế toán và CRM');

  // ---------- Biên bản mất, hỏng hẳn ----------
  const NN_MAT = ['Mất', 'Hỏng do người dùng', 'Hỏng do vận chuyển', 'Hỏng do lỗi kho', 'Thiên tai, sự cố'];
  const dsBienBan = () => K.doc().phieu.filter((p) => p.loai === 'bbMatHong');

  // Đại lý báo hàng ký gửi thiếu (SCR-KHO07-09): sai chứng từ thì Kế toán điều chỉnh, mất thật thì lập biên bản cấp 0 duyệt. Chưa duyệt thì tồn giữ nguyên
  const dsBaoThieu = () => td().baoThieu || (td().baoThieu = []);
  const hangKyGui = (kho) => K.doc().ton.filter((t) => t.kho === kho && t.ton > 0 && K.chuCua(t) === CT);
  function baoThieu(o, nguoi) {
    const r = hangKyGui(o.kho).find((t) => t.sku + '|' + t.mucDich === o.dong);
    if (!r) return loi('Chọn mặt hàng ký gửi bị thiếu.');
    if (!o.nguyenNhan || !o.giaiTrinh) return loi('Chọn nguyên nhân và ghi giải trình.');
    const chiec = K.loaiMaCua(r.sku, r.mucDich) === 'UNT'; let m = null;
    if (chiec) {
      m = o.maHang ? K.timMa(o.maHang) || K.doc().maVach.find((x) => x.serial && K.chuan(x.serial) === K.chuan(o.maHang)) : null;
      if (!m || m.sku !== r.sku || m.kho !== o.kho || m.trangThai !== 'Trong kho' || m.giuCho || K.chuCua(m) !== CT) return loi('Nhập đúng mã hoặc Serial của chiếc đang ở kho mình và chưa bị giữ.');
    }
    const sl = chiec ? 1 : Number(o.sl);
    if (!(sl > 0) || !Number.isInteger(sl) || sl > r.ton) return loi(`Số lượng thiếu phải từ 1 đến ${r.ton}.`);
    let bienBan = '';
    if (o.nguyenNhan === 'Mất thật') {
      if (!o.bangChung) return loi('Mất thật thì ghi bằng chứng kèm theo.');
      const x = lapBienBan({ maHang: m ? m.ma : '', sku: r.sku, kho: o.kho, mucDich: r.mucDich, sl, nguyenNhan: 'Mất', bangChung: o.bangChung, lienQuan: K.ten(nguoi), deXuat: o.giaiTrinh, hangKhac: o.hangKhac }, nguoi);
      if (!x.ok) return x;
      bienBan = x.phieu.ma;
    }
    dsBaoThieu().unshift({ id: Date.now().toString(36), luc: bayGio(), nguoi: K.ten(nguoi), kho: o.kho, sku: r.sku, maHang: m ? m.ma : '', sl, nguyenNhan: o.nguyenNhan, giaiTrinh: o.giaiTrinh, bienBan, xuLy: '' });
    K.luu(); return { ok: true, bienBan };
  }
  function xuLyThieu(id, noiDung, nguoi) {
    const x = dsBaoThieu().find((y) => y.id === id); if (!x) return loi('Không tìm thấy dòng báo thiếu.');
    if (!noiDung) return loi('Ghi chứng từ đã bổ sung hoặc điều chỉnh.');
    x.xuLy = `${noiDung} (${K.ten(nguoi)})`; K.luu(); return { ok: true };
  }
  // Hàng theo số lượng không có mã từng chiếc: đối chiếu theo mặt hàng với đợt kiểm kê đã ghi thiếu
  function kiemKeGhiThieu(kho, sku, mucDich, chu) {
    return K.doc().phieu.filter((x) => x.kk && !['Đã hủy', 'Từ chối'].includes(x.trangThai) && x.kho === kho && x.kk.dong.some((d) => !d.quyen && !d.giuId && d.sku === sku && d.mucDich === mucDich && (d.chu || CT) === chu && d.dem !== null && d.dem - (d.chot + d.sau) < 0)).map((x) => x.ma);
  }
  function lapBienBan(o, nguoi) {
    td();
    if (!o.nguyenNhan || !o.bangChung || !o.lienQuan || !o.deXuat) return loi('Nhập đủ nguyên nhân, bằng chứng, người liên quan và đề xuất.');
    const t = SC.traCuu({ maHang: o.maHang, goc: o.goc, sku: o.sku, kho: o.kho, mucDich: o.mucDich });
    if (t.loi) return loi(t.loi);
    const da = daGiamTon(t.maHang); if (da) return loi(`Mã ${t.maHang} đã được giảm tồn bằng ${da}, không lập biên bản để trừ lần nữa.`);
    const sl = t.maHang ? 1 : Number(o.sl);
    if (!(sl > 0) || !Number.isInteger(sl)) return loi('Số lượng phải là số nguyên lớn hơn 0.');
    if (dsBienBan().some((p) => t.maHang && p.mh.maHang === t.maHang && !['Đã hủy', 'Từ chối'].includes(p.trangThai))) return loi('Mã này đã có biên bản.');
    const gia = o.giaTri > 0 ? Math.round(o.giaTri / sl) : N.giaVon(t.khoMa, t.sku, t.chu);
    const kk = !t.maHang && !['khach', 'taiSan'].includes(t.chuLoai) ? kiemKeGhiThieu(t.khoMa, t.sku, t.mucDich || 'sale', t.chu) : [];
    if (kk.length && !o.hangKhac) return loi(`Đợt kiểm kê ${kk.join(', ')} đã ghi thiếu mặt hàng này. Cùng số hàng đó thì không lập biên bản. Nếu là hàng khác thì đánh dấu "Hàng khác với số đã ghi thiếu khi kiểm kê".`);
    const p = K.taoPhieu({ ma: K.soPhieuMoi('BBM'), loai: 'bbMatHong', kho: t.khoMa, mucDich: t.mucDich || 'sale', nguoiLap: nguoi, nguon: t.chu, dich: K.tenKho(t.khoMa), noiDung: `${o.nguyenNhan}: ${so(sl)} ${t.ten}`, lyDo: o.deXuat, dong: [{ sku: t.sku, ten: t.ten, sl, gia, mucDich: t.mucDich || 'sale', chu: t.chuLoai === 'khach' ? CT : t.chu, ma: '', dsMa: t.maHang ? [t.maHang] : null }], mh: Object.assign({}, o, { maHang: t.maHang, chuLoai: t.chuLoai, chu: t.chu, trongKho: t.trongKho, giuId: t.giuId, chungTu: '', hoSo: '' }) });
    if (kk.length) { p.mh.kkDaBiet = kk; p.noiDung += `. Người lập xác nhận là hàng khác với số đã ghi thiếu ở ${kk.join(', ')}`; }
    const r = K.guiDuyet(p.ma, nguoi);
    if (!r.ok) { K.doc().phieu.shift(); return r; }
    return { ok: true, phieu: p };
  }
  // Một thiết bị chỉ giảm tồn một lần, dù phát hiện qua kiểm kê hay phiếu sự cố
  function daGiamTon(maHang) {
    const m = maHang ? K.timMa(maHang) : null; if (!m || !['Mất / Thanh lý', 'Mất, hỏng hẳn', 'Đã xuất'].includes(m.trangThai)) return '';
    const p = K.doc().phieu.find((x) => ['dieuChinhKiemKe', 'thanhLy', 'baoMat'].includes(x.loai) && x.trangThai === 'Đã ghi sổ' && x.dong.some((d) => K.maCuaDong(d).includes(m.ma)));
    const kk = p || K.doc().phieu.find((x) => x.kk && x.kk.dong.some((d) => d.ma === m.ma && d.dem === 0));
    return kk ? kk.ma : 'chứng từ trước';
  }
  // Mã đã mất thì ngừng sử dụng, vẫn tra cứu được
  const ngungMa = (ma) => { const m = ma ? K.timMa(ma) : null; if (m) m.hieuLuc = 'Ngừng dùng'; };
  // Sau duyệt, xử lý theo chủ sở hữu
  function sauDuyetBienBan(p, nguoi) {
    const h = p.mh; const d = p.dong[0];
    h.hoSo = 'Đã gửi Kế toán, HRM';
    if (h.chuLoai === 'khach') { const m = K.timMa(h.maHang); if (m) m.trangThai = 'Mất, hỏng hẳn'; ngungMa(h.maHang); h.ketQua = 'Hàng của khách: tồn không đổi, đã đánh dấu mã.'; SC.dongTheoBienBan(p); return 'Đã duyệt'; }
    if (h.chuLoai === 'taiSan') {
      // Biên bản đã duyệt là căn cứ, phiếu báo mất hoặc thanh lý không duyệt lại
      if (h.giuId) { const r = T.tuBienBan(p); if (!r.ok) { h.ketQua = `Chưa lập được phiếu tài sản: ${r.loi.join(' ')}`; return 'Đã duyệt'; } h.chungTu = r.phieu.ma; ngungMa(h.maHang); h.ketQua = `Đã ghi ${K.chuan(K.tenLoai(r.phieu.loai))} ${r.phieu.ma}.`; SC.dongTheoBienBan(p); return 'Đã duyệt'; }
      h.ketQua = 'Tài sản không còn đứng tên người giữ: lập phiếu thanh lý ở màn Tài sản.'; return 'Đã duyệt';
    }
    const da = daGiamTon(h.maHang);
    if (da) { h.ketQua = `Đã giảm tồn bằng ${da}, không giảm lần nữa.`; SC.dongTheoBienBan(p); return 'Đã duyệt'; }
    const moi = !h.maHang ? kiemKeGhiThieu(p.kho, d.sku, p.mucDich, d.chu || CT).filter((m) => !(h.kkDaBiet || []).includes(m)) : [];
    if (moi.length) { h.ketQua = `Đợt kiểm kê ${moi.join(', ')} đã ghi thiếu mặt hàng này sau khi lập biên bản nên không giảm thêm. Nếu là hàng khác thì lập biên bản mới.`; SC.dongTheoBienBan(p); return 'Đã duyệt'; }
    const x = K.taoPhieu({ ma: K.soPhieuMoi('GT'), loai: 'thanhLy', kho: p.kho, mucDich: p.mucDich, nguoiLap: p.nguoiLap, nguon: p.ma, dich: 'Ghi giảm', yeuCauNguon: p.ma, noiDung: `Giảm tồn theo biên bản ${p.ma}`, dong: [Object.assign({}, d)] });
    SC.nhaGiu(p, false);
    const r = K.ghiSoNgay(x.ma, p.nguoiLap);
    if (!r.ok) { SC.nhaGiu(p, true); K.doc().phieu.splice(K.doc().phieu.indexOf(x), 1); h.ketQua = `Chưa giảm được tồn: ${r.loi.join(' ')}`; return 'Đã duyệt'; }
    if (h.maHang) { const m = K.timMa(h.maHang); if (m) m.trangThai = 'Mất, hỏng hẳn'; ngungMa(h.maHang); }
    h.chungTu = x.ma; h.ketQua = `Đã giảm tồn bằng ${x.ma}.`; SC.dongTheoBienBan(p);
    return 'Đã ghi sổ';
  }
  K.datRieng('bbMatHong', { sauDuyet: sauDuyetBienBan });

  // ---------- Thiết bị sắp hết bảo hành ----------
  function sapHetBaoHanh(ngay) {
    const n = ngay || td().canhBao.ngayBaoHanh; const han = Date.now() + n * 86400000;
    return K.doc().maVach.filter((m) => m.loai === 'UNT' && ['Đã bán', 'Đang sử dụng', 'Trong kho'].includes(m.trangThai)).map((m) => {
      const goc = SC.nguonXuat(m.ma); const b = SC.hanBaoHanh(m.sku, m.ngayGiao || (goc && goc.ngayGhiSo) || m.ngayNhap, m.hanBh);
      return { ma: m.ma, serial: m.serial, sku: m.sku, ten: tenSku(m.sku), giu: m.nguoiGiu || (goc && goc.dich) || K.tenKho(m.kho), den: b.den, bao: m.trangThai === 'Đã bán' ? 'Sale phụ trách' : 'Hành chính', kho: m.kho };
    }).filter((x) => x.den && new Date(x.den).getTime() >= Date.now() - 86400000 && new Date(x.den).getTime() <= han).sort((a, b) => a.den.localeCompare(b.den));
  }

  // ---------- Việc chờ: suy ra từ trạng thái chứng từ, tự đóng theo chứng từ ----------
  const NHOM_VIEC = ['Bán hàng', 'Quà tặng', 'Tài sản', 'Cấp hàng, trả hàng', 'Đối soát ký gửi', 'Nhập kho và chuyển đổi', 'Bảo hành, đổi trả', 'Kiểm kê', 'Chờ duyệt', 'Ngoại lệ'];
  function nhomCua(p) {
    if (['xuatQua', 'ycQua'].includes(p.loai)) return 'Quà tặng';
    if (['banGiao', 'thuHoi', 'dieuChuyenTs', 'kiemTraTs', 'ycCapPhat', 'baoMat', 'thanhLy'].includes(p.loai)) return 'Tài sản';
    if (['ycCapHang', 'ycTraHang', 'xuatDieuChuyen', 'nhanDieuChuyen', 'xlNgoaiLe'].includes(p.loai)) return 'Cấp hàng, trả hàng';
    if (['ycSuCo', 'guiSua', 'xuatThayThe', 'bbMatHong'].includes(p.loai)) return 'Bảo hành, đổi trả';
    if (['bbKiemKe', 'dieuChinhKiemKe'].includes(p.loai)) return 'Kiểm kê';
    if (p.loai === 'xuatBan') return 'Bán hàng';
    return 'Nhập kho và chuyển đổi';
  }
  const XONG = ['Đã ghi sổ', 'Đã hủy', 'Từ chối', 'Hoàn tất', 'Đã nhận', 'Đã đảo'];
  function dsViec(kho) {
    const ra = [];
    const them = (nhom, ma, mo, k, md, tt, luc, nv, sale) => ra.push({ nhom, ma, mo, kho: k, md, tt, luc, nv, sale, han: soNgay(luc) >= 2 ? 'Quá hạn' : 'Trong hạn' });
    K.doc().phieu.filter((p) => !XONG.includes(p.trangThai) && !(p.loai === 'ycCapHang' && p.trangThai === 'Đã hoàn thành')).forEach((p) => them(p.trangThai === 'Chờ duyệt' || p.trangThai === 'Đã xác nhận' ? 'Chờ duyệt' : nhomCua(p), p.ma, `${K.tenLoai(p.loai)}: ${p.noiDung}`, p.kho, p.mucDich, p.trangThai, p.ngayLap, K.NV_CUA_LOAI[p.loai], chuDon(p)));
    N.nx().don.filter((d) => ['Chờ xác nhận', 'Đã xác nhận'].includes(d.tt) && !d.daXuat).forEach((d) => them('Bán hàng', d.ma, `Đơn của ${d.khach}`, d.kho, 'sale', N.tinhTrangXuat(d), d.xacNhanLuc || bayGio(), 'xuatBan', d.sale));
    N.dsNgoaiLe().filter((e) => e.tt === 'Mở').forEach((e) => them('Ngoại lệ', e.ma, `${e.loai} ${so(e.sl)} ${tenSku(e.sku)}. Cách xử lý: mở ngoại lệ, chọn hướng xử lý và ghi nguyên nhân.`, e.khoGui, e.mucDich, 'Đang mở', e.luc, 'capHang'));
    N.nx().quyen.filter((q) => ['Đã giữ', 'Lỗi cấp', 'Chưa xác định'].includes(q.tt)).forEach((q) => them(q.tt === 'Đã giữ' ? 'Quà tặng' : 'Ngoại lệ', q.ma, `Quyền lợi số ${tenSku(q.sku)}`, q.kho, 'gift', q.tt, (q.log[0] || {}).luc || bayGio(), 'qua', (K.phieu(q.yc) || {}).nguoiLap));
    // Lỗi đồng bộ và chênh lệch đối soát cũng là ngoại lệ
    K.doc().phieu.filter((p) => p.loiDongBo).forEach((p) => them('Ngoại lệ', p.ma, `Đã ghi sổ nhưng bên nhận chưa nhận: ${p.noiDung}. Cách xử lý: gửi lại cho bên nhận, không ghi sổ lại.`, p.kho, p.mucDich, 'Lỗi đồng bộ', p.ngayGhiSo, K.NV_CUA_LOAI[p.loai]));
    const chay = td().doiSoat[0]; if (chay) chay.cap.forEach((c) => c.lech.filter((l) => !l.dong).forEach((l) => them('Ngoại lệ', l.khoa, `${c.ten}: ${l.moTa}. Cách xử lý: ghi nguyên nhân ở Đối soát tự động.`, l.kho, '', 'Chênh lệch đối soát', chay.luc, '')));
    dsKy().filter((k) => !['chot', 'tam'].includes(k.tt)).forEach((k) => them('Đối soát ký gửi', k.ma, `Ký gửi ${K.tenKho(k.kho)}, tháng ${k.ky.slice(5)}`, k.kho, 'sale', TT_KY[k.tt], k.log[0].luc, 'capHang'));
    dsDeNghi().forEach((d) => { const t = ttDn(d); if (['Hoàn tất', 'Đã dừng', 'Bị từ chối', 'Đang thực hiện'].includes(t)) return; them(t === 'Dừng giữa chừng' ? 'Ngoại lệ' : t.startsWith('Chờ duyệt') ? 'Chờ duyệt' : 'Tài sản', d.ma, `Đề nghị tổng hợp: ${TONG_HOP[d.loai].ten}`, KHO0, TONG_HOP[d.loai].md || 'internal', t, d.luc, ''); });
    return ra.filter((v) => !kho || v.kho === kho).sort((a, b) => String(a.luc).localeCompare(String(b.luc)));
  }

  // Chỉ thấy việc đúng kho, mục đích, nghiệp vụ; Sale chỉ thấy việc của đơn mình
  function chuDon(p) { const d = N.nx().don.find((x) => x.ma === p.yeuCauNguon || x.phieuXuat === p.ma || (x.phieuQua || []).includes(p.ma)); return d ? d.sale : p.nguoiLap; }
  function viecCuaNguoi(kho, nguoi, chiDonCuaMinh) {
    const n = K.nguoi(nguoi); const sale = chiDonCuaMinh || (n.vaiTro.length === 1 && n.vaiTro[0] === 'Sale');
    return dsViec(kho).filter((v) => (sale ? v.sale === nguoi : (!n.kho.length || n.kho.includes(v.kho)) && (!v.nv && !v.md ? true : K.kiemQuyen(nguoi, { nghiepVu: v.nv || undefined, kho: v.kho, mucDich: v.md || undefined }).ok)));
  }

  // ---------- Cảnh báo ----------
  const LOAI_CB = {
    sapHet: ['Sắp hết, Báo hết', 'Thủ kho; thêm Quản lý khi Báo hết'], choHang: ['Đơn chờ hàng', 'Thủ kho, Sale của đơn'], giuLau: ['Đơn giữ hàng lâu', 'Sale của đơn, Quản lý'],
    veTre: ['Hàng đang về quá hạn', 'Thủ kho xuất, kho nhận'], quaHan: ['Việc quá hạn', 'Người xử lý, Quản lý'], tsTre: ['Tài sản quá hạn trả', 'Người giữ, Thủ kho'],
    guiHangTre: ['Gửi hãng quá hẹn', 'Thủ kho, người xử lý sự cố'], baoHanh: ['Thiết bị sắp hết bảo hành', 'Hành chính hoặc Sale phụ trách'], quyenHet: ['Quyền lợi số sắp hết hạn', 'Phụ trách quyền lợi số, Sale'], quyenLoi: ['Cấp quyền lợi lỗi', 'Phụ trách quyền lợi số'], doiSoat: ['Đồng bộ lỗi, chênh lệch đối soát', 'Phụ trách đối soát']
  };
  // Người nhận chọn từ danh sách cố định để hệ thống biết gửi cho ai. "Sale của đơn", "Người giữ tài sản"... được xác định theo từng chứng từ.
  const NHOM_NHAN = ['Thủ kho', 'Thủ kho xuất', 'Kho nhận', 'Quản lý', 'Hành chính', 'Sale của đơn', 'Sale phụ trách', 'Người giữ tài sản', 'Người xử lý', 'Phụ trách quyền lợi số', 'Phụ trách đối soát'];
  const NHAN_RIENG = { sapHet: ['Quản lý khi Báo hết'], tsTre: ['Hành chính, HRM khi nghỉ việc, thuyên chuyển'] };
  const NHAN_MD = {
    sapHet: ['Thủ kho', 'Quản lý khi Báo hết'], choHang: ['Thủ kho', 'Sale của đơn'], giuLau: ['Sale của đơn', 'Quản lý'], veTre: ['Thủ kho xuất', 'Kho nhận'], quaHan: ['Người xử lý', 'Quản lý'],
    tsTre: ['Người giữ tài sản', 'Thủ kho', 'Hành chính, HRM khi nghỉ việc, thuyên chuyển'], guiHangTre: ['Thủ kho', 'Người xử lý'], baoHanh: ['Hành chính', 'Sale phụ trách'],
    quyenHet: ['Phụ trách quyền lợi số', 'Sale phụ trách'], quyenLoi: ['Phụ trách quyền lợi số'], doiSoat: ['Phụ trách đối soát']
  };
  const nhomNhan = (k) => NHOM_NHAN.concat(NHAN_RIENG[k] || []);
  const dsNhan = (k) => (Array.isArray(td().canhBao.nhan[k]) ? td().canhBao.nhan[k] : NHAN_MD[k] || []);
  const nhanCB = (k) => dsNhan(k).join('; ');
  function dsCanhBao(kho) {
    const ra = []; const them = (loai, ma, noiDung, k, nang) => { if (!td().canhBao.tat.includes(loai) && (!kho || k === kho)) ra.push({ loai, ma, noiDung, kho: k, nang: !!nang, nhan: nhanCB(loai) }); };
    K.doc().khos.forEach((k) => N.dsTon(k.ma).filter((r) => r.tt === 'Sắp hết' || r.tt === 'Báo hết').forEach((r) => them('sapHet', r.sku, `${r.tt}: ${r.ten}, khả dụng ${so(r.khaDung)}`, k.ma, r.tt === 'Báo hết')));
    N.nx().don.filter((d) => ['Chờ xác nhận', 'Đã xác nhận'].includes(d.tt) && !d.daXuat).forEach((d) => { if (N.thieuCua(d) > 0) them('choHang', d.ma, `Đơn của ${d.khach} còn thiếu ${so(N.thieuCua(d))}`, d.kho, true); if (N.donGiuLau(d)) them('giuLau', d.ma, `Đơn của ${d.khach} giữ hàng quá ${N.nx().cauHinh.nhacGiu} ngày`, d.kho); });
    dsViec(kho).filter((v) => v.han === 'Quá hạn' && v.nhom === 'Chờ duyệt').forEach((v) => them('quaHan', v.ma, v.mo, v.kho, true));
    K.doc().phieu.filter((p) => p.loai === 'ycCapHang').forEach((p) => { const l = CH.lyDoQuaHan(p).filter((x) => x === 'Quá hạn giao hàng' || x === 'Ngoại lệ quá hạn xử lý'); if (l.length) them('quaHan', p.ma, `${p.ma}: ${l.join(', ').toLowerCase()}`, p.kho, true); });
    T.ts().giu.filter((c) => c.sl > 0 && c.han && c.han < T.homNay()).forEach((c) => them('tsTre', c.ma || c.phieu, `${c.ten} giữ ${tenSku(c.sku)} quá hạn ${T.dmy(c.han)}`, c.kho, true));
    const nay = T.homNay(); const sau30 = new Date(Date.now() + 30 * 864e5).toISOString();
    K.doc().phieu.filter((p) => p.dot && p.trangThai === 'Đã ghi sổ' && p.dot.duKien && p.dot.duKien < nay && p.dong.some((x) => x.sl - (x.tot || 0) - (x.hong || 0) - (x.mat || 0) - (x.ve || 0) > 0))
      .forEach((p) => them('veTre', p.ma, `Đợt ${p.ma} quá ngày dự kiến tới ${T.dmy(p.dot.duKien)}`, p.dot.khoNhan, true));
    T.ts().tacVu.filter((v) => v.tt === 'Đang mở' && v.han && v.han < nay).forEach((v) => them('quaHan', v.ma, `Thu hồi ${v.ma} quá hạn ${T.dmy(v.han)}`, v.kho, true));
    SC.ds().filter((p) => ['Đã duyệt', 'Đang thực hiện'].includes(p.trangThai) && p.sc.buoc.gui && !p.sc.buoc.kiemDinh && p.sc.buoc.gui.hen < nay)
      .forEach((p) => them('guiHangTre', p.ma, `${p.ma} gửi ${p.sc.buoc.gui.noi} quá hẹn ${T.dmy(p.sc.buoc.gui.hen)}`, p.kho, true));
    dsKy().filter((k) => quaHanKy(k)).forEach((k) => them('quaHan', k.ma, `Đối soát ký gửi ${K.tenKho(k.kho)}, tháng ${k.ky.slice(5)} quá hạn`, k.kho, true));
    N.nx().quyen.filter((q) => ['Đã cấp', 'Đã kích hoạt'].includes(q.tt) && q.hetHan && q.hetHan >= bayGio() && q.hetHan <= sau30).forEach((q) => them('quyenHet', q.ma, `${tenSku(q.sku)} hết hạn ${T.dmy(q.hetHan.slice(0, 10))}`, q.kho));
    sapHetBaoHanh().forEach((x) => them('baoHanh', x.ma, `${x.ten} hết bảo hành ${T.dmy(x.den)}`, x.kho));
    N.nx().quyen.filter((q) => q.tt === 'Lỗi cấp' || q.tt === 'Chưa xác định').forEach((q) => them('quyenLoi', q.ma, `${q.tt}: ${tenSku(q.sku)}`, q.kho, true));
    const ds = td().doiSoat[0]; if (ds) ds.cap.filter((c) => c.lech.length).forEach((c) => c.lech.filter((l) => !l.dong).forEach((l) => them('doiSoat', l.khoa, `${c.ten}: ${l.moTa}`, l.kho || KHO0, true)));
    return ra;
  }
  function luuCauHinhCb(tat, nhan, ngay) {
    if (!(ngay >= 1)) return loi('Số ngày báo trước từ 1 trở lên.');
    const trong = Object.keys(LOAI_CB).find((k) => !tat.includes(k) && !(nhan[k] || []).length); if (trong) return loi(`Chọn người nhận cho cảnh báo "${LOAI_CB[trong][0]}", hoặc tắt cảnh báo này.`);
    Object.assign(td().canhBao, { tat, nhan, ngayBaoHanh: ngay }); K.luu(); return { ok: true };
  }

  // ---------- Đối soát tự động: 7 cặp, chỉ đọc và báo ----------
  function cacCap(locKho, sku) {
    const st = K.doc(); const khos = st.khos.filter((k) => !locKho || k.ma === locKho);
    const dung = (r) => !sku || r.sku === sku;
    const cap = (ten, soDong, lech) => ({ ten, soDong, lech });
    const l1 = []; let n1 = 0;
    khos.forEach((k) => { N.dsTon(k.ma).filter(dung).forEach((r) => { n1 += 1; const ps = N.soKho(r); const tinh = ps[ps.length - 1].con + ps.slice(0, -1).reduce((s, x) => s + x.sl, 0); if (tinh !== r.ton) l1.push({ khoa: `1|${k.ma}|${r.khoa}`, kho: k.ma, moTa: `${r.ten}: sổ ${so(tinh)}, tồn ${so(r.ton)}` }); }); });
    const l2 = []; let n2 = 0; const l3 = []; let n3 = 0;
    khos.forEach((k) => N.dsTon(k.ma).filter(dung).forEach((r) => {
      const s = K.sku(r.sku) || {};
      if (s.method === 'Theo từng chiếc') { n2 += 1; const dem = st.maVach.filter((m) => m.loai === 'UNT' && m.sku === r.sku && m.kho === k.ma && m.mucDich === r.mucDich && K.chuCua(m) === r.chu && m.hieuLuc === 'Đang hiệu lực' && (m.trangThai === 'Trong kho' || K.laCachLy(m.trangThai))).length; if (dem !== r.ton) l2.push({ khoa: `2|${k.ma}|${r.khoa}`, kho: k.ma, moTa: `${r.ten}: tồn ${so(r.ton)}, Serial đang ở kho ${so(dem)}` }); }
      if (r.giu) { n3 += 1; const g = N.chiTietSo(r, 'giu').reduce((a, x) => a + x.sl, 0); if (g !== r.giu) l3.push({ khoa: `3|${k.ma}|${r.khoa}`, kho: k.ma, moTa: `${r.ten}: đang giữ ${so(r.giu)}, cộng lượt giữ ${so(g)}` }); }
    }));
    // Đợt đang giao: số còn đi đường phải bằng số mã đang vận chuyển, và không nhận vượt số xuất
    const l4 = []; const dots = st.phieu.filter((p) => p.dot && p.trangThai === 'Đã ghi sổ' && (!locKho || p.dot.khoNhan === locKho));
    dots.forEach((p) => p.dong.forEach((x) => {
      const nhan = (x.tot || 0) + (x.hong || 0) + (x.mat || 0) + (x.ve || 0); const con = x.sl - nhan; const ma = K.maCuaDong(x);
      if (con < 0) l4.push({ khoa: `4|${p.ma}|${x.sku}`, kho: p.dot.khoNhan, moTa: `${p.ma} ${x.ten}: xuất ${so(x.sl)}, đã ghi nhận ${so(nhan)}` });
      else if (con > 0 && ma.length === x.sl) { const di = ma.filter((m) => (K.timMa(m) || {}).trangThai === 'Đang vận chuyển').length; if (di !== con) l4.push({ khoa: `4|${p.ma}|${x.sku}`, kho: p.dot.khoNhan, moTa: `${p.ma} ${x.ten}: còn đi đường ${so(con)}, mã đang vận chuyển ${so(di)}` }); }
    }));
    const giuTs = T.ts().giu.filter((c) => c.sl > 0 && c.ma && (!locKho || c.kho === locKho));
    const l5 = giuTs.filter((c) => { const m = K.timMa(c.ma); return !m || m.trangThai !== 'Đang sử dụng'; }).map((c) => ({ khoa: `5|${c.ma}`, kho: c.kho, moTa: `${c.ma}: còn Custody nhưng mã không ở trạng thái Đang sử dụng` }));
    const q = N.nx().quyen.filter((x) => !locKho || x.kho === locKho);
    const l6 = q.filter((x) => !x.log.length).map((x) => ({ khoa: `6|${x.ma}`, kho: x.kho, moTa: `${x.ma}: không có lịch sử cấp` }));
    const gs = st.phieu.filter((p) => p.trangThai === 'Đã ghi sổ' && (!locKho || p.kho === locKho));
    const l7 = gs.filter((p) => p.loiDongBo).map((p) => ({ khoa: `7|${p.ma}`, kho: p.kho, moTa: `${p.ma}: bên nhận chưa nhận` }));
    T.ts().hrm.filter((x) => x.tt === 'Lỗi').forEach((x) => l7.push({ khoa: `7|HRM|${x.ma}|${x.luc}`, kho: KHO0, moTa: `HRM chưa nhận "${x.viec}" của ${x.ma}` }));
    const don = N.nx().don.filter((d) => d.daXuat && (!locKho || d.kho === locKho));
    don.filter((d) => d.phieuXuat && (K.phieu(d.phieuXuat) || {}).trangThai !== 'Đã ghi sổ').forEach((d) => l7.push({ khoa: `7|CRM|${d.ma}`, kho: d.kho, moTa: `CRM ghi ${d.ma} đã xuất nhưng phiếu ${d.phieuXuat} chưa ghi sổ` }));
    const ds = [cap('Tồn hiện có - sổ kho', n1, l1), cap('Tồn hàng theo Serial - số Serial trong kho', n2, l2), cap('Hàng đang giữ - tổng lượt giữ còn hiệu lực', n3, l3), cap('Đang vận chuyển - đợt giao chưa nhận xong', dots.length, l4), cap('Tài sản đang sử dụng - Custody đang mở', giuTs.length, l5), cap('Số dư quyền lợi số - lịch sử cấp, thu hồi', q.length, l6), cap('Chứng từ đã ghi sổ - kết quả CRM, HRM, Kế toán đã nhận', gs.length + don.length + T.ts().hrm.length, l7)];
    return ds;
  }
  function chayDoiSoat(kho, nguoi, sku) {
    const cu = (td().doiSoat[0] || { cap: [] }).cap.flatMap((c) => c.lech);
    const cap = cacCap(kho, sku);
    // Chạy theo kho hoặc SKU: dòng lệch ngoài phạm vi vẫn mở cho đến khi được so lại
    const truoc = (td().doiSoat[0] || { cap: [] }).cap;
    cap.forEach((c, i) => c.lech.push(...((truoc[i] || {}).lech || []).filter((l) => (kho && l.kho !== kho) || (sku && i < 3 && l.khoa.split('|')[2] !== sku))));
    cap.forEach((c) => c.lech.forEach((l) => { const x = cu.find((y) => y.khoa === l.khoa); if (x) l.nguyenNhan = x.nguyenNhan; }));
    td().doiSoat.unshift({ luc: bayGio(), nguoi: K.ten(nguoi), kho: kho || '', sku: sku || '', cap }); td().doiSoat.length = Math.min(td().doiSoat.length, 20); K.luu();
  }
  function ghiNguyenNhan(khoa, noiDung) {
    const l = td().doiSoat[0].cap.flatMap((c) => c.lech).find((x) => x.khoa === khoa); if (!noiDung) return loi('Nhập nguyên nhân.');
    l.nguyenNhan = noiDung; K.luu(); return { ok: true };
  }

  // ---------- Nghiệp vụ tổng hợp: một đề nghị, duyệt một lần cho cả chuỗi ----------
  const TONG_HOP = {
    banTang: { ten: 'Lấy hàng bán tặng khách', md: 'gift' },
    banCap: { ten: 'Lấy hàng bán cấp nhân viên', md: 'internal' },
    nhapCap: { ten: 'Nhập tài sản và cấp ngay' },
    thuBan: { ten: 'Thu hồi để bán', md: 'sale', thu: true },
    thuTang: { ten: 'Thu hồi để tặng', md: 'gift', thu: true }
  };
  // Bỏ đề nghị theo cấu trúc cũ (chỉ gắn mã chứng từ bằng tay)
  const dsDeNghi = () => { const t = td(); if (t.deNghi.some((d) => Array.isArray(d.ct))) t.deNghi = t.deNghi.filter((d) => !Array.isArray(d.ct)); return t.deNghi; };
  const deNghi = (ma) => dsDeNghi().find((x) => x.ma === ma);
  const boNhap = (ma) => { const ds = K.doc().phieu; const i = ds.findIndex((p) => p.ma === ma); if (i >= 0) ds.splice(i, 1); };
  const oQua = (d, nguoi, ma) => ({ ma, hinhThuc: 'Độc lập', kho: KHO0, sku: d.sku, sl: d.sl, chu: CT, nguoiNhan: d.nguoiNhan, loaiNhan: 'Khách hàng', lyDo: d.lyDo });
  const oBanGiao = (d, ma) => ({ ma, kho: KHO0, ben: { loai: 'NV', ma: d.nguoiNhan, dd: '' }, dong: [{ sku: d.sku, sl: d.sl, dsMa: (d.dsMa || []).slice(), tinhTrang: 'Tốt' }], ghiChu: d.lyDo });
  const oChuyenDn = (d, tu, ma) => ({ ma: ma || '', kho: KHO0, tu, den: TONG_HOP[d.loai].md, lyDo: `${TONG_HOP[d.loai].ten}: ${d.lyDo}`, dong: [{ sku: d.sku, sl: d.sl, dsMa: (d.dsMa || []).slice() }] });

  // Lập đủ chứng từ nháp của chuỗi hoặc không lập chứng từ nào
  function lapDeNghi(o, nguoi) {
    const L = TONG_HOP[o.loai]; if (!L) return loi('Chọn nghiệp vụ.');
    const d = { loai: o.loai, lyDo: String(o.lyDo || '').trim(), nguoiNhan: String(o.nguoiNhan || '').trim(), nguoiLap: nguoi, luc: bayGio(), ct: {}, duyet: [], tt: 'cho' };
    if (!d.lyDo) return loi('Nhập lý do.');
    if (L.thu) {
      const c = T.ts().giu.find((x) => String(x.id) === String(o.giuId) && x.sl > 0); if (!c) return loi('Chọn tài sản đang giao cần thu hồi.');
      if (dsDeNghi().some((x) => x.giuId === c.id && !['dung', 'tuChoi'].includes(x.tt))) return loi('Tài sản này đã nằm trong một đề nghị khác.');
      if (o.loai === 'thuTang' && !d.nguoiNhan) return loi('Nhập người được tặng.');
      const sl = c.ma ? 1 : Number(o.sl) || c.sl; const r = T.thuHoiChuDong({ kho: KHO0, dong: [{ giuId: c.id, sl }], han: o.han, lyDo: d.lyDo }, nguoi); if (!r.ok) return r;
      Object.assign(d, { sku: c.sku, sl, giuId: c.id, dsMa: c.ma ? [c.ma] : [] }); d.ct.thuHoi = r.tacVu.ma; d.tt = 'thu';
    } else if (o.loai === 'nhapCap') {
      const p = K.phieu(o.phieuNhap); if (!p || p.trangThai !== 'Đã ghi sổ' || p.mucDich !== 'internal') return loi('Chọn phiếu nhập tài sản đã ghi sổ.');
      if (!d.nguoiNhan) return loi('Chọn nhân viên nhận.');
      const x = p.dong.find((y) => y.sku === o.sku) || p.dong[0]; const ma = K.maCuaDong(x); const sl = Number(o.sl);
      Object.assign(d, { sku: x.sku, sl, dsMa: ma.filter((m) => !T.kiemMaGiao(m, KHO0, '').length).slice(0, sl) }); d.ct.nhap = p.ma;
      if (!(sl > 0) || sl > Math.abs(x.sl)) return loi(`Phiếu ${p.ma} chỉ có ${so(Math.abs(x.sl))} ${x.ten}.`);
      const bg = T.luuBanGiao(oBanGiao(d, ''), nguoi, false); if (!bg.ok) return bg;
      const k = T.kiemBanGiao(oBanGiao(d, bg.phieu.ma), nguoi); const l = k.l.concat(k.dong.flat()); if (l.length) { boNhap(bg.phieu.ma); K.luu(); return loi(...l); }
      d.ct.bg = bg.phieu.ma;
    } else {
      const sl = Number(o.sl); if (!K.sku(o.sku) || !(sl > 0) || !d.nguoiNhan) return loi('Nhập đủ mặt hàng, số lượng và người nhận.');
      Object.assign(d, { sku: o.sku, sl, dsMa: (o.dsMa || []).slice() });
      const k = T.kiemChuyen(oChuyenDn(d, 'sale'), nguoi); const l = k.l.concat(k.dong.flat()); if (l.length) return loi(...l);
      const cdm = T.luuChuyen(oChuyenDn(d, 'sale'), nguoi, false); if (!cdm.ok) return cdm;
      d.ct.chuyen = cdm.phieu.ma; d.dsMa = K.maCuaDong(cdm.phieu.dong[0]);
      const sau = o.loai === 'banTang' ? N.taoYcQua(oQua(d, nguoi, ''), nguoi, true) : T.luuBanGiao(oBanGiao(d, ''), nguoi, false);
      if (!sau.ok) { boNhap(d.ct.chuyen); K.luu(); return sau; }
      d.ct[o.loai === 'banTang' ? 'qua' : 'bg'] = sau.phieu.ma;
    }
    d.ma = `TH-${String(dsDeNghi().reduce((m, x) => Math.max(m, Number(x.ma.slice(3))), 0) + 1).padStart(3, '0')}`;
    td().deNghi.unshift(d); K.luu(); return { ok: true, deNghi: d };
  }

  // Thu hồi để bán, để tặng: thu về, đạt kiểm định và Kế toán định giá xong mới trình duyệt
  function kiemDinhDn(d) {
    const v = T.tacVu(d.ct.thuHoi); if (!v || v.tt === 'Đang mở') return { ok: false, cho: 'Chờ thu hồi' };
    const m = d.dsMa[0] ? K.timMa(d.dsMa[0]) : null;
    if (m && m.trangThai !== 'Trong kho') return { ok: false, cho: `Tài sản đang ${K.chuan(m.trangThai)}, chưa đạt kiểm định` };
    return { ok: true };
  }
  function lapChuyenThu(ma, nguoi) {
    const d = deNghi(ma); const kd = kiemDinhDn(d); if (!kd.ok) return loi(`${kd.cho}.`);
    const r = T.luuChuyen(oChuyenDn(d, 'internal', d.ct.chuyen), nguoi, true); if (!r.ok) return r;
    d.ct.chuyen = r.phieu.ma;
    if (d.loai === 'thuTang' && !d.ct.qua) { const q = N.taoYcQua(oQua(d, nguoi, ''), nguoi, true); if (!q.ok) return q; d.ct.qua = q.phieu.ma; }
    d.tt = 'cho'; K.luu(); return { ok: true, deNghi: d };
  }
  const phieuDn = (d) => [d.ct.chuyen, d.ct.qua, d.ct.bg].filter(Boolean).map((m) => K.phieu(m)).filter(Boolean);
  const choDinhGia = (d) => { const p = d.ct.chuyen && K.phieu(d.ct.chuyen); return !!(p && p.choDinhGia); };

  // Người duyệt của cả chuỗi: có chứng từ từ ngưỡng trở lên thì thêm duyệt cuối
  function capDuyet(d) {
    const c = K.doc().cauHinhDuyet.find((x) => x.loai === 'chuyenMucDich' && (x.kho === KHO0 || x.kho === '*'));
    const gia = Math.max(0, ...phieuDn(d).map((p) => p.giaTri || 0));
    return { gia, ds: gia >= c.nguong ? [c.nguoiDuyet1, c.nguoiDuyetCuoi] : [c.nguoiDuyet1] };
  }
  const nguoiChoDn = (d) => (d.tt === 'cho' && !choDinhGia(d) ? capDuyet(d).ds[d.duyet.length] || '' : '');
  function duyetPhieuDn(p, d) {
    for (let i = 0; i < 3 && K.nguoiDuyetHienTai(p); i += 1) {
      const ng = d.duyet.find((x) => x.nguoi === K.nguoiDuyetHienTai(p)) || d.duyet[d.duyet.length - 1];
      const r = K.duyetPhieu(p.ma, ng.nguoi, `Duyệt chung theo đề nghị ${d.ma}`); if (!r.ok) return r;
    }
    return { ok: true };
  }
  // Chạy các bước còn lại. Lỗi giữa chừng: giữ chứng từ đã ghi sổ, không tự đảo
  function chayChuoi(d) {
    d.tt = 'dangLam'; d.loi = '';
    const dung = (r, ten) => { d.tt = 'loi'; d.loi = `${ten}: ${[].concat(r.loi).join(' ')}`; K.luu(); return { ok: true, deNghi: d, dungGiua: d.loi }; };
    const cdm = d.ct.chuyen && K.phieu(d.ct.chuyen);
    if (cdm && cdm.trangThai !== 'Đã ghi sổ') {
      if (cdm.trangThai === 'Bản nháp') { const r = T.luuChuyen(oChuyenDn(d, TONG_HOP[d.loai].thu ? 'internal' : 'sale', cdm.ma), d.nguoiLap, true); if (!r.ok) return dung(r, 'Chuyển đổi mục đích'); }
      const r = duyetPhieuDn(cdm, d); if (!r.ok) return dung(r, 'Chuyển đổi mục đích');
      if (cdm.trangThai !== 'Đã ghi sổ') return dung({ loi: cdm.loiGhiSo && cdm.loiGhiSo.length ? cdm.loiGhiSo : ['Chưa ghi sổ được.'] }, 'Chuyển đổi mục đích');
    }
    if (d.ct.qua) {
      let p = K.phieu(d.ct.qua);
      if (p.trangThai === 'Nháp') { const r = N.taoYcQua(oQua(d, d.nguoiLap, p.ma), d.nguoiLap); if (!r.ok) return dung(r, 'Xuất tặng'); if (r.thieu) return dung({ loi: ['Không đủ quà để giữ.'] }, 'Xuất tặng'); p = r.phieu; }
      const r = duyetPhieuDn(p, d); if (!r.ok) return dung(r, 'Xuất tặng');
    }
    if (d.ct.bg) {
      const p = K.phieu(d.ct.bg);
      if (p.trangThai === 'Bản nháp') { const r = T.luuBanGiao(oBanGiao(d, p.ma), d.nguoiLap, true); if (!r.ok) return dung(r, 'Bàn giao'); }
      const r = duyetPhieuDn(p, d); if (!r.ok) return dung(r, 'Bàn giao');
    }
    K.luu(); return { ok: true, deNghi: d };
  }
  function duyetDeNghi(ma) {
    const d = deNghi(ma); const ng = nguoiChoDn(d); if (!ng) return loi('Đề nghị không còn chờ duyệt.');
    d.duyet.push({ nguoi: ng, luc: bayGio() });
    if (d.duyet.length < capDuyet(d).ds.length) { K.luu(); return { ok: true, deNghi: d, cho: true }; }
    return chayChuoi(d);
  }
  function huyConLai(d, nguoi, lyDo) {
    phieuDn(d).filter((p) => p.trangThai !== 'Đã ghi sổ').forEach((p) => { if (['Bản nháp', 'Nháp'].includes(p.trangThai)) { const t = p.trangThai; p.trangThai = 'Đã hủy'; p.giuCho = false; K.ghiSu(p, nguoi, 'Hủy', t, 'Đã hủy', lyDo); } else K.huy(p.ma, nguoi, lyDo); });
    N.capNhat();
  }
  function tuChoiDeNghi(ma, lyDo) {
    const d = deNghi(ma); const ng = nguoiChoDn(d); if (!ng) return loi('Đề nghị không còn chờ duyệt.');
    if (!String(lyDo || '').trim()) return loi('Nhập lý do từ chối.');
    d.tt = 'tuChoi'; d.loi = lyDo.trim(); huyConLai(d, d.nguoiLap, `Đề nghị ${ma} bị từ chối: ${d.loi}`); K.luu(); return { ok: true };
  }
  function lamTiepDn(ma) { const d = deNghi(ma); if (d.tt !== 'loi') return loi('Đề nghị không ở trạng thái dừng giữa chừng.'); return chayChuoi(d); }
  function dungChuoi(ma, nguoi) { const d = deNghi(ma); huyConLai(d, d.nguoiLap, `Dừng hẳn đề nghị ${ma}.`); d.tt = 'dung'; K.ghiNhatKy(nguoi, 'Dừng chuỗi', ma, '', 'Đã dừng'); K.luu(); return { ok: true }; }

  // Trạng thái hiển thị, suy ra từ chứng từ
  function buocDn(d) {
    const ra = []; const p = (m) => (m ? K.phieu(m) : null); const gs = (m) => !!p(m) && p(m).trangThai === 'Đã ghi sổ';
    if (d.ct.nhap) ra.push({ ten: 'Nhập kho', ma: d.ct.nhap, xong: gs(d.ct.nhap) });
    if (d.ct.thuHoi) ra.push({ ten: 'Thu hồi và kiểm định', tacVu: d.ct.thuHoi, xong: kiemDinhDn(d).ok });
    if (TONG_HOP[d.loai].thu) ra.push({ ten: 'Định giá lại', xong: !!(p(d.ct.chuyen) && p(d.ct.chuyen).dinhGia) || gs(d.ct.chuyen) });
    if (TONG_HOP[d.loai].md && !(d.loai === 'nhapCap')) ra.push({ ten: `Chuyển sang ${K.chuan(K.MUC_DICH[TONG_HOP[d.loai].md])}`, ma: d.ct.chuyen, xong: gs(d.ct.chuyen) });
    if (d.ct.qua || d.loai === 'thuTang') { const x = d.ct.qua && K.doc().phieu.find((y) => y.loai === 'xuatQua' && y.yeuCauNguon === d.ct.qua && y.trangThai === 'Đã ghi sổ'); ra.push({ ten: 'Xuất tặng, Thủ kho xác nhận đã giao', ma: x ? x.ma : d.ct.qua, xong: !!x }); }
    if (d.ct.bg) ra.push({ ten: 'Bàn giao, người nhận xác nhận', ma: d.ct.bg, xong: gs(d.ct.bg) });
    return ra;
  }
  function ttDn(d) {
    if (d.tt === 'tuChoi') return 'Bị từ chối'; if (d.tt === 'dung') return 'Đã dừng'; if (d.tt === 'loi') return 'Dừng giữa chừng';
    if (d.tt === 'thu') return kiemDinhDn(d).ok ? 'Chờ lập phiếu chuyển' : kiemDinhDn(d).cho;
    if (d.tt === 'cho') return choDinhGia(d) ? 'Chờ Kế toán định giá' : d.duyet.length ? 'Chờ duyệt cuối' : 'Chờ duyệt';
    if (buocDn(d).every((b) => b.xong)) return 'Hoàn tất';
    const bg = d.ct.bg && K.phieu(d.ct.bg); const q = d.ct.qua && K.phieu(d.ct.qua);
    if ([bg, q].some((p) => p && ['Từ chối', 'Đã hủy'].includes(p.trangThai))) return 'Dừng giữa chừng';
    return 'Đang thực hiện';
  }

  global.KhoTD = { td, tenSku, khoCap1, dsMinMax, datMinMax, boQuaDeXuat, xacNhanNhuCau, TT_KY, dsKy, ky, thanhTien, quaHanKy, dongY, baoLech, tinhLai, chuyenCap0, quyetDinh, chotKy, NN_MAT, dsBienBan, lapBienBan, dsBaoThieu, hangKyGui, baoThieu, xuLyThieu, sapHetBaoHanh, NHOM_VIEC, dsViec, viecCuaNguoi, LOAI_CB, nhanCB, dsNhan, nhomNhan, dsCanhBao, luuCauHinhCb, chayDoiSoat, ghiNguyenNhan, TONG_HOP, dsDeNghi, deNghi, lapDeNghi, lapChuyenThu, kiemDinhDn, capDuyet, nguoiChoDn, duyetDeNghi, tuChoiDeNghi, lamTiepDn, dungChuoi, buocDn, ttDn, soNgay, tien };
})(typeof window !== 'undefined' ? window : globalThis);
