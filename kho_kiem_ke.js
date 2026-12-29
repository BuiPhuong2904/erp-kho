/* =====================================================================
   KHO - KIỂM KÊ VÀ ĐỐI SOÁT QUYỀN LỢI SỐ
   Quy tắc theo BRD-KHO-09. Không đụng tới giao diện (xem kho_kiem_ke_gd.js).
   Mỗi đợt là một phiếu loại bbKiemKe, phần riêng ở p.kk.
   Trạng thái: Nháp, Đang kiểm kê, Chờ duyệt, Từ chối, Đã phê duyệt, Đã ghi sổ, Đã hủy.
   ===================================================================== */
(function (global) {
  'use strict';
  const K = global.KhoChung; const N = global.KhoNX; const T = global.KhoTS;
  const { so, chuan, KHO0, KHO_MB, CONG_TY: CT } = K;
  const bayGio = () => new Date().toISOString();
  const truoc = (ng) => new Date(Date.now() - ng * 86400000).toISOString();
  const loi = (...ds) => ({ ok: false, loi: ds });
  const co = (s) => !!String(s || '').trim();
  const nguyenKhongAm = (n) => Number.isInteger(n) && n >= 0;

  const NHOM = { sale: 'Hàng bán', gift: 'Quà vật lý', ts: 'Tài sản trong kho', dung: 'Tài sản đang sử dụng', so: 'Quyền lợi số' };
  const MD = { sale: 'sale', gift: 'gift', ts: 'internal' };
  const LY_DO_DOT_XUAT = ['Chia, tách, hợp nhất, sáp nhập', 'Giải thể, ngừng hoạt động', 'Bán hoặc cho thuê tài sản', 'Đổi loại hình hoặc hình thức sở hữu', 'Cháy, lũ lụt, thiệt hại bất thường', 'Đánh giá lại tài sản theo quyết định của cơ quan nhà nước', 'Trường hợp khác'];
  const MO = ['Đang kiểm kê', 'Chờ duyệt', 'Từ chối', 'Đã phê duyệt'];
  const XU_LY = { thieu: 'Điều chỉnh giảm, gửi Kế toán', thua: 'Điều chỉnh tăng theo số đếm', viTri: 'Cập nhật vị trí', viTriKhac: 'Tạm giữ, báo Thủ kho kho sở hữu nhận về', nguoiGiu: 'Mở phiếu điều chuyển người giữ', hong: 'Chuyển khu cách ly', mat: 'Ghi mất, đóng bàn giao', soQuyen: 'Điều chỉnh Sổ quyền lợi số' };

  const ds = () => K.doc().phieu.filter((p) => p.loai === 'bbKiemKe' && p.kk);
  const quyen = (nguoi, thaoTac, kho) => K.kiemQuyen(nguoi, { thaoTac, nghiepVu: 'kiemKe', kho });
  const vai = (nguoi) => (K.nguoi(nguoi) || { vaiTro: [] }).vaiTro;
  const ghi = (p, nguoi, viec, yKien, sau) => { const t = p.trangThai; if (sau) p.trangThai = sau; K.ghiSu(p, nguoi, viec, t, p.trangThai, yKien); };
  const tonDong = (kho, d) => { const t = K.dongTon(kho, d.sku, d.mucDich, false, d.chu); return t.ton; };

  // ---------- Phạm vi ----------
  // Mỗi dòng tồn hoặc mỗi bản ghi người giữ là một dòng đếm; hàng khác chủ sở hữu đếm riêng
  // Hành chính chỉ kiểm tài sản đang dùng của đơn vị được giao; null là không giới hạn
  function pbDuoc(nguoi) {
    const n = K.nguoi(nguoi); if (!n || !n.vaiTro.includes('Hành chính')) return null;
    return n.phongBan && n.phongBan.length ? n.phongBan : T.ts().phongBan.filter((x) => n.donVi.includes(x.donVi)).map((x) => x.ma);
  }
  function dongPhamVi(o) {
    const ra = [];
    if (o.nhom.includes('so')) return N.nx().quyen.filter((q) => !['Đã giữ', 'Đã nhả', 'Đang cấp', 'Lỗi cấp'].includes(q.tt)).map((q) => ({ khoa: 'Q|' + q.ma, quyen: q.ma, sku: q.sku, ten: (K.sku(q.sku) || {}).name || q.sku, nhom: 'so', soTt: q.tt, ncc: null }));
    ['sale', 'gift', 'ts'].filter((n) => o.nhom.includes(n)).forEach((n) => {
      K.doc().ton.filter((t) => t.kho === o.kho && t.mucDich === MD[n] && (t.ton > 0) && (!o.sku || t.sku === o.sku) && !K.laPhanMem(t.sku)).forEach((t) => {
        const chu = K.chuCua(t);
        ra.push({ khoa: ['T', o.kho, t.sku, t.mucDich, chu].join('|'), sku: t.sku, ten: (K.sku(t.sku) || {}).name || t.sku, nhom: n, mucDich: t.mucDich, chu, rieng: K.loaiMaCua(t.sku, t.mucDich) === 'UNT' });
      });
    });
    if (o.nhom.includes('dung')) T.giuMo((c) => c.kho === o.kho && (!o.pb || c.donVi === o.pb) && (!o.dsPb || !c.donVi || o.dsPb.includes(c.donVi)) && (!o.sku || c.sku === o.sku)).forEach((c) => ra.push({ khoa: 'G|' + c.id, giuId: c.id, sku: c.sku, ten: (K.sku(c.sku) || {}).name || c.sku, nhom: 'dung', mucDich: 'internal', chu: c.chu, ma: c.ma, nguoiGiu: c.ten, pb: c.donVi, rieng: !!c.ma }));
    return ra;
  }
  function trung(dong, tru) {
    const can = new Set(dong.map((d) => d.khoa));
    return ds().find((p) => p.ma !== tru && MO.includes(p.trangThai) && p.kk.dong.some((d) => can.has(d.khoa))) || null;
  }

  // ---------- Tạo đợt, chốt số ----------
  function kiemTao(o, nguoi) {
    const l = [];
    const q = quyen(nguoi, 'lap', o.kho); if (!q.ok) return q.loi.slice();
    if (!o.nhom.length) l.push('Chọn ít nhất một nhóm đối tượng.');
    if (o.nhom.includes('so') && o.nhom.length > 1) l.push('Quyền lợi số lập đợt riêng, không chọn chung nhóm khác.');
    if (vai(nguoi).includes('Hành chính') && o.nhom.some((n) => !['ts', 'dung'].includes(n))) l.push('Hành chính kiểm tài sản, không kiểm hàng bán, quà hoặc quyền lợi số.');
    if (o.loaiDot === 'Đột xuất' && !LY_DO_DOT_XUAT.includes(o.lyDo)) l.push('Đợt đột xuất phải chọn lý do.');
    if (o.pb && pbDuoc(nguoi) && !pbDuoc(nguoi).includes(o.pb)) l.push(`${T.tenPb(o.pb)} không thuộc đơn vị bạn được giao kiểm.`);
    if (!o.thamGia.length) l.push('Chọn người tham gia đếm.');
    return l;
  }
  function tao(o, nguoi, batDau) {
    const l = kiemTao(o, nguoi); if (l.length) return loi(...l);
    const dong = dongPhamVi(Object.assign({ dsPb: pbDuoc(nguoi) }, o));
    if (!dong.length) return loi('Phạm vi đã chọn không có dòng nào để kiểm.');
    if (batDau) { const t = trung(dong, o.ma); if (t) return loi(`Phạm vi trùng với đợt đang mở ${t.ma}. Chờ đợt đó đóng hoặc thu hẹp phạm vi.`); }
    const kk = { loaiDot: o.loaiDot, lyDo: o.lyDo || '', nhom: o.nhom.slice(), sku: o.sku || '', pb: o.pb || '', khu: o.khu || '', thamGia: o.thamGia.slice(), dong: [], ngoai: [], demXong: false, chotLuc: '', chungTu: [] };
    const noiDung = `Kiểm kê ${o.nhom.map((n) => chuan(NHOM[n])).join(', ')}${o.pb ? `, ${T.tenPb(o.pb)}` : ''}${o.sku ? `, ${(K.sku(o.sku) || {}).name}` : ''}`;
    let p = o.ma ? K.phieu(o.ma) : null;
    const goc = { kho: o.kho, nguon: K.tenKho(o.kho), noiDung, dong: [{ sku: dong[0].sku, ten: dong[0].ten, sl: 0, gia: 0, ma: '' }], mucDich: MD[o.nhom[0]] || 'internal', kk, giaTri: 0 };
    if (!p) p = K.taoPhieu(Object.assign({ ma: K.soPhieuMoi('KK'), loai: 'bbKiemKe', nguoiLap: nguoi }, goc)); else Object.assign(p, goc);
    p.kk.dong = dong;
    if (batDau) return chot(p.ma, nguoi);
    K.luu(); return { ok: true, phieu: p };
  }
  // Số dư chốt một lần khi bắt đầu đợt, sau đó không sửa được
  function chot(ma, nguoi) {
    const p = K.phieu(ma);
    if (p.trangThai !== 'Nháp') return loi('Đợt đã chốt số.');
    const dong = dongPhamVi(Object.assign({ kho: p.kho, dsPb: pbDuoc(p.nguoiLap) }, p.kk));
    const t = trung(dong, ma); if (t) return loi(`Phạm vi trùng với đợt đang mở ${t.ma}.`);
    p.kk.dong = dong.map((d) => Object.assign(d, { chot: d.quyen ? 1 : d.giuId ? T.giuCua(d.giuId).sl : tonDong(p.kho, d), dem: null, sau: 0, hong: 0, viTri: '', khoKhac: '', nguoiThuc: '', dsMa: [], nguyenNhan: '', xuLy: '', tep: '', cu: [], nguoiDem: '' }));
    p.kk.chotLuc = bayGio(); ghi(p, nguoi, 'Bắt đầu đếm, chốt số dư', `${so(p.kk.dong.length)} dòng.`, 'Đang kiểm kê');
    K.luu(); return { ok: true, phieu: p };
  }

  // ---------- Đếm ----------
  const duocDem = (p, nguoi) => p.trangThai === 'Đang kiểm kê' && (p.kk.thamGia.includes(nguoi) || p.nguoiLap === nguoi);
  const soTrenSo = (p, d) => (d.quyen ? 1 : d.giuId ? (T.giuCua(d.giuId) || { sl: 0 }).sl : tonDong(p.kho, d));
  function ghiDem(ma, i, o, nguoi) {
    const p = K.phieu(ma); if (!duocDem(p, nguoi)) return loi('Bạn không có tên trong danh sách người đếm của đợt này.');
    const d = p.kk.dong[i];
    if (o.dem !== undefined) {
      if (o.dem === '' || o.dem === null) d.dem = null;
      else { const n = Number(o.dem); if (!nguyenKhongAm(n)) return loi('Số đếm là số nguyên từ 0. Hết hàng thì nhập 0.'); d.dem = n; d.sau = soTrenSo(p, d) - d.chot; d.matDem = daMat(p, d); d.nguoiDem = nguoi; }
    }
    if (o.hong !== undefined) { const n = Number(o.hong || 0); if (!nguyenKhongAm(n) || n > (d.dem || 0)) return loi('Số hỏng không lớn hơn số đếm.'); d.hong = n; }
    ['viTri', 'khoKhac', 'nguoiThuc'].forEach((k) => { if (o[k] !== undefined) d[k] = o[k]; });
    K.luu(); return { ok: true, phieu: p };
  }
  // Mã sản phẩm quét lặp thì cộng; mã riêng quét lặp thì cảnh báo
  const dongPrd = (p, sku) => p.kk.dong.map((d, i) => i).filter((i) => p.kk.dong[i].sku === sku && !p.kk.dong[i].giuId && !p.kk.dong[i].quyen);
  function chonDongPrd(ma, sku, i, nguoi) {
    const p = K.phieu(ma); if (!duocDem(p, nguoi)) return loi('Bạn không có tên trong đợt này.');
    p.kk.chonPrd = Object.assign({}, p.kk.chonPrd, { [sku]: i }); K.luu(); return { ok: true };
  }
  function quet(ma, chuoi, nguoi) {
    const p = K.phieu(ma); if (!duocDem(p, nguoi)) return loi('Bạn không có tên trong danh sách người đếm của đợt này.');
    const s = String(chuoi || '').trim(); if (!s) return loi('Chưa có mã.');
    const m = K.timMa(s);
    if (!m) { if (p.kk.ngoai.some((x) => x.ma === s)) return loi(`Mã ${s} đã ghi vào danh sách ngoài.`); p.kk.ngoai.push({ ma: s, ten: 'Không có trong hệ thống', soSach: 'Không cộng tồn, tạm giữ hiện vật', ghiChu: '', la: true }); K.luu(); return { ok: true, tin: `Mã ${s} không có trong hệ thống. Tạm giữ hiện vật, ghi chú và chụp ảnh.` }; }
    let i = p.kk.dong.findIndex((d) => (d.giuId ? d.ma === m.ma : d.sku === m.sku && d.mucDich === m.mucDich && m.kho === p.kho && d.chu === K.chuCua(m)));
    // Mã sản phẩm không mang mục đích và chủ sở hữu: SKU có nhiều dòng thì người đếm phải chọn dòng
    if (m.loai === 'PRD') {
      const ds = dongPrd(p, m.sku);
      i = ds.length === 1 ? ds[0] : ds.includes((p.kk.chonPrd || {})[m.sku]) ? p.kk.chonPrd[m.sku] : -1;
      if (i < 0 && ds.length > 1) return loi(`${p.kk.dong[ds[0]].ten} có ${so(ds.length)} dòng đếm riêng. Chọn dòng đang đếm rồi quét lại.`);
    }
    if (i >= 0) {
      const d = p.kk.dong[i];
      if (m.loai === 'UNT') { if (p.kk.dong.some((x) => x.dsMa.includes(m.ma))) return loi(`Mã ${m.ma} đã quét, không cộng thêm.`); d.dsMa.push(m.ma); }
      d.dem = (d.dem || 0) + 1; d.sau = soTrenSo(p, d) - d.chot; d.matDem = daMat(p, d); d.nguoiDem = nguoi; K.luu(); return { ok: true, tin: `Đã cộng ${d.ten}.`, i };
    }
    if (p.kk.ngoai.some((x) => x.ma === m.ma)) return loi(`Mã ${m.ma} đã ghi vào danh sách ngoài.`);
    const giu = T.giuMo((c) => c.ma === m.ma)[0];
    p.kk.ngoai.push({ ma: m.ma, sku: m.sku, ten: (K.sku(m.sku) || {}).name || m.sku, soSach: giu ? `Đang giao ${giu.ten}` : m.kho ? `${K.tenKho(m.kho)}, ${chuan(m.trangThai)}` : chuan(m.trangThai) || 'Chưa gắn kho', khoSo: m.kho, ghiChu: '' });
    K.luu(); return { ok: true, tin: `Mã ${m.ma} ngoài danh sách, đã ghi dòng riêng.` };
  }
  function ghiChuNgoai(ma, j, chu) { K.phieu(ma).kk.ngoai[j].ghiChu = chu; K.luu(); }
  function demXong(ma, nguoi) {
    const p = K.phieu(ma); if (!duocDem(p, nguoi)) return loi('Bạn không có tên trong đợt này.');
    const chua = p.kk.dong.filter((d) => !d.quyen && d.dem === null);
    if (chua.length) return loi(`Còn ${so(chua.length)} dòng chưa đếm. Chưa đếm khác với 0: hết hàng thì nhập 0.`);
    p.kk.demXong = true; ghi(p, nguoi, 'Đếm xong');
    if (!lech(p).length && !p.kk.ngoai.length) { ghi(p, '', 'Khớp sổ, tự chốt biên bản', 'Không lệch, không hỏng.', 'Đã ghi sổ'); p.ngayGhiSo = bayGio(); }
    K.luu(); return { ok: true, phieu: p };
  }

  // ---------- Chênh lệch ----------
  // Chênh lệch = số đếm - (số chốt + giao dịch từ lúc chốt đến lúc đếm)
  // Số đã giảm tồn theo biên bản mất của hàng không có mã từng chiếc, trừ biên bản được xác nhận là hàng khác
  function daMat(p, d) {
    return K.doc().phieu.filter((x) => x.loai === 'thanhLy' && x.trangThai === 'Đã ghi sổ' && x.kho === p.kho).reduce((tong, x) => {
      const bb = x.yeuCauNguon && K.phieu(x.yeuCauNguon);
      if (!bb || bb.loai !== 'bbMatHong' || bb.mh.maHang || (bb.mh.kkDaBiet || []).includes(p.ma)) return tong;
      return tong + x.dong.filter((y) => y.sku === d.sku && (y.mucDich || x.mucDich) === d.mucDich && K.chuCua(y) === (d.chu || K.chuCua({}))).reduce((a, y) => a + y.sl, 0);
    }, 0);
  }
  const chenh = (d) => (d.quyen ? (d.ncc && d.ncc !== d.soTt ? 1 : 0) : d.dem === null ? 0 : d.dem - (d.chot + d.sau));
  function loaiLech(d) {
    if (d.quyen) return chenh(d) ? ['soQuyen'] : [];
    const ra = []; const c = chenh(d);
    if (c < 0) ra.push(d.giuId ? 'mat' : 'thieu');
    if (c > 0) ra.push('thua');
    if (d.khoKhac) ra.push('viTriKhac'); else if (co(d.viTri)) ra.push('viTri');
    if (d.nguoiThuc) ra.push('nguoiGiu');
    if (d.hong > 0) ra.push('hong');
    return ra;
  }
  const TEN_LECH = { thieu: 'Thiếu', thua: 'Thừa', mat: 'Thiếu tài sản', viTri: 'Sai vị trí', viTriKhac: 'Hàng của kho khác', nguoiGiu: 'Sai người giữ', hong: 'Sai tình trạng', soQuyen: 'Sai quyền lợi số' };
  const lech = (p) => p.kk.dong.filter((d) => loaiLech(d).length);
  const giaDong = (p, d) => (d.quyen ? 0 : N.giaVon(p.kho, d.sku, d.chu));
  const giaTriLech = (p) => lech(p).reduce((s, d) => s + Math.abs(chenh(d)) * giaDong(p, d), 0);
  function giaiTrinh(ma, i, o, nguoi) {
    const p = K.phieu(ma); if (!['Đang kiểm kê'].includes(p.trangThai)) return loi('Đợt không còn ở bước giải trình.');
    if (!duocDem(p, nguoi)) return loi('Bạn không có tên trong đợt này.');
    ['nguyenNhan', 'xuLy', 'tep'].forEach((k) => { if (o[k] !== undefined) p.kk.dong[i][k] = o[k]; });
    K.luu(); return { ok: true, phieu: p };
  }
  function demLai(ma, i, nguoi) {
    const p = K.phieu(ma); if (p.trangThai !== 'Đang kiểm kê' || !duocDem(p, nguoi)) return loi('Chỉ đếm lại trước khi gửi duyệt.');
    const d = p.kk.dong[i]; d.cu.push({ dem: d.dem, luc: bayGio(), nguoi: K.ten(d.nguoiDem || nguoi) }); d.dem = null; d.dsMa = []; d.maThieu = []; d.hong = 0; p.kk.demXong = false;
    ghi(p, nguoi, 'Đếm lại một dòng', `${d.ten}, số cũ ${so(d.cu[d.cu.length - 1].dem)}.`); K.luu(); return { ok: true, phieu: p };
  }
  // Hàng theo từng chiếc bị thiếu phải biết đúng mã nào thiếu, không để hệ thống tự gỡ mã bất kỳ
  const maTrenSo = (p, d) => K.doc().maVach.filter((m) => m.loai === 'UNT' && m.sku === d.sku && m.kho === p.kho && m.mucDich === d.mucDich && K.chuCua(m) === d.chu && m.hieuLuc === 'Đang hiệu lực' && (m.trangThai === 'Trong kho' || K.laCachLy(m.trangThai)));
  const soThieuMa = (d) => (d.rieng && !d.giuId && !d.quyen && chenh(d) < 0 ? -chenh(d) : 0);
  function maThieu(p, d) {
    if (!soThieuMa(d)) return [];
    if (d.maThieu && d.maThieu.length) return d.maThieu;
    // Đã quét đủ mọi chiếc đếm được thì mã còn lại chính là mã thiếu
    if (d.dsMa.length !== d.dem) return [];
    const ds = maTrenSo(p, d).filter((m) => !d.dsMa.includes(m.ma)).map((m) => m.ma);
    return ds.length === soThieuMa(d) ? ds : [];
  }
  function ghiMaThieu(ma, i, chuoi, nguoi) {
    const p = K.phieu(ma); if (p.trangThai !== 'Đang kiểm kê' || !duocDem(p, nguoi)) return loi('Đợt không còn ở bước giải trình.');
    const d = p.kk.dong[i]; const ds = []; const sai = [];
    String(chuoi || '').split(/[,;\n]+/).map((x) => x.trim()).filter(Boolean).forEach((x) => {
      const m = K.timMa(x);
      if (!m || !maTrenSo(p, d).some((y) => y.ma === m.ma) || d.dsMa.includes(m.ma)) sai.push(x); else if (!ds.includes(m.ma)) ds.push(m.ma);
    });
    if (sai.length) return loi(`Mã không thuộc dòng này hoặc đã quét thấy: ${sai.join(', ')}.`);
    d.maThieu = ds; K.luu(); return { ok: true, phieu: p };
  }
  function guiDuyet(ma, nguoi) {
    const p = K.phieu(ma);
    if (p.trangThai !== 'Đang kiểm kê' || !p.kk.demXong) return loi('Đếm xong mới gửi duyệt được.');
    if (!duocDem(p, nguoi)) return loi('Bạn không có tên trong đợt này.');
    const ds_ = lech(p);
    const thieu = ds_.filter((d) => !co(d.nguyenNhan) || !co(d.xuLy));
    if (thieu.length) return loi(`Còn ${so(thieu.length)} dòng lệch chưa có nguyên nhân và đề xuất xử lý.`);
    const chuaMa = ds_.find((d) => soThieuMa(d) && maThieu(p, d).length !== soThieuMa(d));
    if (chuaMa) return loi(`${chuaMa.ten}: thiếu ${so(soThieuMa(chuaMa))} chiếc, ghi đúng ${so(soThieuMa(chuaMa))} mã hoặc Serial bị thiếu.`);
    ds_.forEach((d) => { if (soThieuMa(d)) d.maThieu = maThieu(p, d).slice(); });
    if (p.kk.ngoai.some((x) => x.la && !co(x.ghiChu))) return loi('Ghi chú cho mã không có trong hệ thống.');
    p.dong = ds_.filter((d) => !d.quyen).map((d) => ({ sku: d.sku, ten: d.ten, sl: chenh(d), gia: giaDong(p, d), ma: d.ma || '', mucDich: d.mucDich, chu: d.chu }));
    if (!p.dong.length) p.dong = [{ sku: ds_[0] ? ds_[0].sku : p.kk.dong[0].sku, ten: ds_[0] ? ds_[0].ten : p.kk.dong[0].ten, sl: 0, gia: 0, ma: '' }];
    p.giaTri = giaTriLech(p); p.duyet = [];
    p.chinhSach = K.lapChinhSach(K.doc(), p);
    if (!p.chinhSach.nguoi1) return loi('Kho này chưa có người duyệt khác người lập.');
    p.guiLuc = bayGio(); ghi(p, nguoi, 'Gửi duyệt biên bản', `${so(ds_.length)} dòng lệch.`, 'Chờ duyệt'); K.luu();
    return { ok: true, phieu: p };
  }
  // Người tạo hoặc người đếm không được duyệt
  const daDem = (p, nguoi) => p.nguoiLap === nguoi || p.kk.dong.some((d) => d.nguoiDem === nguoi);
  function duocDuyet(p, nguoi) { if (daDem(p, nguoi)) return { ok: false, loi: 'Bạn đã tạo hoặc tham gia đếm đợt này nên không được duyệt.' }; return K.duocDuyet(p, nguoi); }
  function lamLai(ma, nguoi) {
    const p = K.phieu(ma); if (p.trangThai !== 'Từ chối' || !duocDem(Object.assign({}, p, { trangThai: 'Đang kiểm kê' }), nguoi)) return loi('Chỉ người trong đợt mở giải trình lại phiếu bị từ chối.');
    p.duyet = []; ghi(p, nguoi, 'Giải trình lại', '', 'Đang kiểm kê'); K.luu(); return { ok: true, phieu: p };
  }

  // ---------- Điều chỉnh sau duyệt ----------
  // Chỉ cộng trừ đúng phần chênh lệch; điều chỉnh không được làm số khả dụng âm
  function dieuChinh(ma, nguoi) {
    const p = K.phieu(ma); if (p.trangThai !== 'Đã phê duyệt') return loi('Biên bản chưa được duyệt.');
    const dong = [];
    p.kk.dong.filter((d) => !d.quyen && !d.giuId).forEach((d) => {
      const c = chenh(d); const goc = { sku: d.sku, ten: d.ten, gia: giaDong(p, d), ma: '', mucDich: d.mucDich, chu: d.chu };
      if (soThieuMa(d) && d.maThieu) {
        // Mã đã được chứng từ khác giảm tồn thì không trừ lần nữa
        const con = maTrenSo(p, d).filter((m) => d.maThieu.includes(m.ma));
        [false, true].forEach((cl) => { const ds = con.filter((m) => K.laCachLy(m.trangThai) === cl).map((m) => m.ma); if (ds.length) dong.push(Object.assign({ sl: ds.length, huong: -1, cachLy: cl, dsMa: ds }, goc)); });
        if (con.length < d.maThieu.length) ghi(p, '', 'Không trừ lại mã đã giảm tồn', d.maThieu.filter((x) => !con.some((m) => m.ma === x)).join(', '));
      } else if (c) {
        // Biên bản mất duyệt sau khi đếm đã giảm tồn thì không giảm lần nữa
        const tru = c < 0 && !d.giuId ? Math.max(0, Math.min(-c, daMat(p, d) - (d.matDem || 0))) : 0;
        if (tru) ghi(p, '', 'Không trừ lại số đã giảm theo biên bản mất', `${d.ten}: ${tru}`);
        if (Math.abs(c) - tru) dong.push(Object.assign({ sl: Math.abs(c) - tru, huong: c > 0 ? 1 : -1 }, goc));
      }
      if (d.hong > 0) dong.push(Object.assign({ sl: d.hong, doiCl: 1 }, goc));
    });
    let phieuDc = null;
    if (dong.length) {
      const loiGiu = [];
      dong.filter((d) => (d.huong === -1 && !d.cachLy) || d.doiCl).forEach((d) => {
        const t = K.dongTon(p.kho, d.sku, d.mucDich, false, d.chu); if (K.khaDung(t) >= d.sl) return;
        const giu = N.nx().don.filter((x) => x.kho === p.kho && x.dong.some((y) => y.sku === d.sku && Object.values(y.giu || {}).some(Boolean))).map((x) => x.ma).concat(K.doc().phieu.filter((x) => x.giuCho && x.kho === p.kho && x.dong.some((y) => y.sku === d.sku)).map((x) => x.ma));
        loiGiu.push(`${d.ten}: giảm ${so(d.sl)} nhưng khả dụng chỉ ${so(K.khaDung(t))}.${giu.length ? ` Xử lý trước: ${[...new Set(giu)].slice(0, 5).join(', ')}.` : ''}`);
      });
      if (loiGiu.length) { p.loiGhiSo = loiGiu; ghi(p, nguoi, 'Ghi sổ không đạt', loiGiu.join(' ')); K.luu(); return loi(...loiGiu); }
      phieuDc = K.taoPhieu({ ma: K.soPhieuMoi('DCK'), loai: 'dieuChinhKiemKe', kho: p.kho, mucDich: p.mucDich, nguoiLap: p.nguoiLap, nguon: p.ma, dich: K.tenKho(p.kho), yeuCauNguon: p.ma, noiDung: `Điều chỉnh theo biên bản ${p.ma}`, lyDo: 'Chênh lệch kiểm kê đã duyệt', dong });
      const r = K.ghiSoNgay(phieuDc.ma, p.nguoiLap);
      if (!r.ok) { K.doc().phieu.splice(K.doc().phieu.indexOf(phieuDc), 1); p.loiGhiSo = r.loi; ghi(p, nguoi, 'Ghi sổ không đạt', r.loi.join(' ')); K.luu(); return r; }
      p.kk.chungTu.push(phieuDc.ma);
    }
    p.kk.dong.forEach((d) => {
      if (d.quyen && chenh(d)) { const q = N.nx().quyen.find((x) => x.ma === d.quyen); q.log.push({ luc: bayGio(), nguoi: 'Hệ thống Kho', viec: `Điều chỉnh theo ${p.ma}`, truoc: q.tt, sau: d.ncc, yKien: d.nguyenNhan }); q.tt = d.ncc; const m = K.timMa(q.ma); if (m) m.trangThai = d.ncc; }
      if (d.hong > 0 && !d.giuId) K.doc().maVach.filter((m) => d.dsMa.includes(m.ma)).slice(0, d.hong).forEach((m) => { m.trangThai = d.mucDich === 'internal' ? 'Cần kiểm tra' : 'Cách ly'; });
      if (d.giuId) {
        const c = T.giuCua(d.giuId); if (!c) return;
        if (chenh(d) < 0) { const sl = Math.min(c.sl, -chenh(d)); T.giamGiu(c.id, sl, p.ma); if (c.ma) { const m = K.timMa(c.ma); Object.assign(m, { trangThai: 'Mất / Thanh lý', nguoiGiu: '' }); T.ghiHs(c.ma, p.nguoiLap, 'Ghi mất theo kiểm kê', p.ma, d.nguyenNhan); } }
        if (d.nguoiThuc) { const r = T.luuDieuChuyen({ kho: p.kho, ben: { loai: 'NV', ma: d.nguoiThuc }, dong: [{ giuId: c.id, sl: d.dem || 1 }], lyDo: `Sai người giữ theo biên bản ${p.ma}` }, p.nguoiLap, true); if (r.ok) p.kk.chungTu.push(r.phieu.ma); else ghi(p, '', 'Chưa mở được phiếu điều chuyển', r.loi.join(' ')); }
        if (d.hong > 0 && c.ma) T.ghiHs(c.ma, p.nguoiLap, 'Ghi hỏng theo kiểm kê', p.ma, d.nguyenNhan);
      }
      if (d.khoKhac) ghi(p, '', 'Báo Thủ kho nhận hàng', `${d.ten}: hàng của ${K.tenKho(d.khoKhac)}, tạm giữ tại đây, sổ hai kho không đổi.`);
    });
    p.loiGhiSo = []; p.ngayGhiSo = bayGio(); ghi(p, '', 'Ghi sổ biên bản', p.kk.chungTu.join(', ') || 'Không đổi số lượng tồn.', 'Đã ghi sổ');
    N.capNhat(); return { ok: true, phieu: p };
  }

  // ---------- Hủy đợt ----------
  function huy(p, nguoi, lyDo) {
    const q = quyen(nguoi, 'lap', p.kho); if (!q.ok) return q;
    ghi(p, nguoi, 'Hủy đợt', `${lyDo} Giữ nguyên dữ liệu đã đếm, tồn không đổi.`, 'Đã hủy'); K.luu(); return { ok: true, phieu: p };
  }
  K.datRieng('bbKiemKe', {
    khongMoLai: 'Đợt bị từ chối thì dùng Giải trình lại.',
    truocDuyet(p, _b, nguoi) { return p.kk && daDem(p, nguoi) ? ['Người tạo hoặc người đếm không được duyệt biên bản.'] : []; },
    sauDuyet: () => 'Đã phê duyệt',
    coTheHuy(p) { return ['Nháp', 'Đang kiểm kê', 'Chờ duyệt', 'Từ chối'].includes(p.trangThai) ? { ok: true, rieng: true } : { ok: false, loi: 'Đợt đã phê duyệt nên không hủy được.' }; },
    huy
  });
  K.nghe((su, p) => { if (su === 'duyet' && p.loai === 'bbKiemKe' && p.kk) dieuChinh(p.ma, ''); });

  // ---------- Đối soát quyền lợi số ----------
  function datKetQua(ma, bang, nguoi, nguon) {
    const p = K.phieu(ma); if (!duocDem(p, nguoi)) return loi('Đợt không còn mở hoặc bạn không tham gia.');
    let n = 0;
    p.kk.dong.forEach((d) => { if (bang[d.quyen]) { d.ncc = bang[d.quyen]; d.dem = 1; d.nguoiDem = nguoi; n += 1; } });
    if (!n) return loi('File không có mã quyền nào thuộc đợt này.');
    const chua = p.kk.dong.filter((d) => !d.ncc).length;
    p.kk.demXong = !chua; ghi(p, nguoi, 'Nhận kết quả nhà cung cấp', `${nguon}: ${so(n)} quyền${chua ? `, ${so(chua)} quyền chưa có kết quả` : ''}.`);
    if (p.kk.demXong && !lech(p).length) { ghi(p, '', 'Khớp sổ, tự chốt biên bản', '', 'Đã ghi sổ'); p.ngayGhiSo = bayGio(); }
    K.luu(); return { ok: true, phieu: p, chua };
  }
  // Mô phỏng kết nối: lần đầu còn một quyền chưa có kết quả, một quyền khác trạng thái
  function layNcc(ma, nguoi) {
    const p = K.phieu(ma); const bang = {}; const lan = (p.kk.lanLay || 0) + 1; p.kk.lanLay = lan;
    p.kk.dong.forEach((d, i) => { if (lan === 1 && p.kk.dong.length > 1 && i === p.kk.dong.length - 1) return; bang[d.quyen] = i === 0 ? (d.soTt === 'Đã cấp' ? 'Đã kích hoạt' : 'Đã thu hồi') : d.soTt; });
    return datKetQua(ma, bang, nguoi, 'Kết nối nhà cung cấp');
  }

  // ---------- Dữ liệu mẫu ----------
  function mau() {
    const n = N.nx(); if (n.kiemKe) return; n.kiemKe = { v: 1 };
    const st = K.doc();
    st.phieu = st.phieu.filter((p) => !(p.loai === 'bbKiemKe' && !p.kk));
    const lui = (p, ng) => { p.ngayLap = truoc(ng); if (p.kk.chotLuc) p.kk.chotLuc = truoc(ng); if (p.guiLuc) p.guiLuc = truoc(ng - 0.3); if (p.ngayGhiSo) p.ngayGhiSo = truoc(ng - 0.5); p.lichSu.forEach((x, i) => { x.luc = truoc(Math.max(0, ng - i * 0.1)); }); };
    const taoMau_ = (nguoi, o) => { const r = tao(Object.assign({ kho: KHO0, loaiDot: 'Định kỳ', lyDo: '', sku: '', pb: '', khu: '' }, o), nguoi, true); if (!r.ok && global.KHO_KIEM) global.KHO_KIEM.push(`kiểm kê: ${r.loi.join(' ')}`); return r.ok ? r.phieu : null; };
    const demDu = (p, nguoi, sua) => p.kk.dong.forEach((d, i) => ghiDem(p.ma, i, Object.assign({ dem: d.chot }, sua && sua[d.sku] ? sua[d.sku](d) : {}), nguoi));
    let p = taoMau_('NV-0011', { nhom: ['gift'], thamGia: ['NV-0011', 'NV-0012'] });
    if (p) { demDu(p, 'NV-0011', { 'SP-MBH01': (d) => ({ dem: d.chot - 2 }) }); demXong(p.ma, 'NV-0011'); p.kk.dong.forEach((d, i) => { if (chenh(d)) giaiTrinh(p.ma, i, { nguyenNhan: 'Xuất cho sự kiện chưa lập phiếu', xuLy: XU_LY.thieu }, 'NV-0011'); }); guiDuyet(p.ma, 'NV-0011'); lui(p, 1); }
    p = taoMau_('NV-0021', { nhom: ['dung'], pb: 'PB-IT', thamGia: ['NV-0021'] });
    if (p) { ghiDem(p.ma, 0, { dem: p.kk.dong[0].chot }, 'NV-0021'); lui(p, 2); }
    p = taoMau_('DL-MB01-02', { kho: KHO_MB, nhom: ['sale'], thamGia: ['DL-MB01-02'] });
    if (p) { demDu(p, 'DL-MB01-02'); demXong(p.ma, 'DL-MB01-02'); lui(p, 20); }
    N.capNhat();
  }
  mau();

  global.KhoKK = {
    NHOM, LY_DO_DOT_XUAT, XU_LY, TEN_LECH, ds, dongPhamVi, pbDuoc, trung, tao, chot, duocDem, ghiDem, quet, ghiChuNgoai, demXong, chenh, loaiLech, lech, giaDong, giaTriLech, giaiTrinh, demLai, soThieuMa, maThieu, ghiMaThieu, dongPrd, chonDongPrd, guiDuyet, duocDuyet, daDem, lamLai, dieuChinh, datKetQua, layNcc,
    dem: (kho) => ds().filter((p) => p.kho === kho && MO.includes(p.trangThai)).length
  };
})(typeof window !== 'undefined' ? window : globalThis);
