/* =====================================================================
   KHO - SỰ CỐ, BẢO HÀNH VÀ ĐỔI THIẾT BỊ
   Quy tắc theo BRD-KHO-10. Không đụng tới giao diện (xem kho_su_co_gd.js).
   Phiếu sự cố nằm chung kho phiếu (loại ycSuCo), phần riêng ở p.sc.
   ===================================================================== */
(function (global) {
  'use strict';
  const K = global.KhoChung; const N = global.KhoNX; const T = global.KhoTS;
  const { so, tien, chuan, KHO0, KHO_MB, CONG_TY: CT } = K;
  const bayGio = () => new Date().toISOString();
  const truoc = (ng) => new Date(Date.now() - ng * 86400000).toISOString();
  const loi = (...ds) => ({ ok: false, loi: ds });
  const co = (s) => !!String(s || '').trim();

  const LOAI = ['Báo hỏng', 'Bảo hành', 'Đổi thiết bị', 'Trả hàng', 'Báo mất'];
  const PA = { sua: 'Sửa chữa', doi: 'Đổi thiết bị', tra: 'Trả hàng', bienBan: 'Lập biên bản mất, hỏng hẳn' };
  const NGUYEN_NHAN = ['Lỗi nhà sản xuất', 'Lỗi thuộc diện bảo hành', 'Lỗi người dùng', 'Hao mòn tự nhiên', 'Chưa xác định'];
  const CAP_GUI = ['Nhân viên', 'Sale báo thay khách', 'Đại lý cấp 2', 'Đại lý cấp 1', 'Kho cấp 0'];
  const DONG = ['Hoàn tất', 'Đã hủy', 'Từ chối'];
  const LOAI_CHU = { khach: 'Khách hàng', daiLy: 'Đại lý', congTy: 'Hàng trong kho công ty', taiSan: 'Tài sản công ty đang giao' };

  const ds = () => K.doc().phieu.filter((p) => p.loai === 'ycSuCo' && p.sc);
  const moCua = (ma, tru) => ds().find((p) => p.ma !== tru && p.sc.maHang === ma && !DONG.includes(p.trangThai)) || null;
  const quyen = (nguoi, thaoTac, kho) => K.kiemQuyen(nguoi, { thaoTac, nghiepVu: 'suCo', kho });
  const laKho = (nguoi, kho) => quyen(nguoi, 'xacNhan', kho).ok;
  const laDuyet = (nguoi) => ((K.nguoi(nguoi) || {}).vaiTro || []).some((v) => v.startsWith('Người duyệt'));
  const ghi = (p, nguoi, viec, yKien, sau) => { const t = p.trangThai; if (sau) p.trangThai = sau; K.ghiSu(p, nguoi, viec, t, p.trangThai, yKien); };
  const xong = (p) => { N.capNhat(); return { ok: true, phieu: p }; };

  // ---------- Chủ sở hữu, nguồn giao dịch và hạn bảo hành ----------
  function nguonXuat(maHang, sku) {
    const x = K.doc().phieu.find((p) => ['xuatBan', 'xuatQua', 'banGiao', 'xuatThayThe'].includes(p.loai) && p.trangThai === 'Đã ghi sổ' && p.dong.some((d) => (maHang ? K.maCuaDong(d).includes(maHang) : d.sku === sku)));
    return x || null;
  }
  // Hạn ghi trên phiếu nhập được ưu tiên, không có mới tính theo số tháng khai ở SKU
  function hanBaoHanh(sku, tu, han) {
    if (han) return { tt: new Date(`${han}T23:59:59`).getTime() >= Date.now() ? 'Còn bảo hành' : 'Hết bảo hành', den: han };
    const s = K.sku(sku) || {};
    if (!s.warranty || !tu) return { tt: 'Chưa có thông tin', den: '' };
    const d = new Date(tu); d.setMonth(d.getMonth() + s.warranty);
    return { tt: d.getTime() >= Date.now() ? 'Còn bảo hành' : 'Hết bảo hành', den: d.toISOString().slice(0, 10) };
  }
  // Một mã hoặc một phiếu gốc: ai sở hữu, ai đang giữ, còn bảo hành không, đã hỏng mấy lần
  function traCuu(o) {
    let m = null; let sku = o.sku; let goc = o.goc ? K.phieu(o.goc) : null;
    if (co(o.maHang)) {
      const chuoi = o.maHang.trim();
      m = K.timMa(chuoi) || K.doc().maVach.find((x) => x.serial && K.chuan(x.serial) === K.chuan(chuoi)) || null;
      if (!m) return { loi: `Mã ${chuoi} chưa có trong hệ thống.` };
      if (m.loai !== 'UNT') return { loi: `${m.ma} là mã chung của mặt hàng. Chọn đơn hoặc phiếu gốc và số lượng.` };
      sku = m.sku; goc = nguonXuat(m.ma) || goc;
    }
    if (!sku) return { loi: 'Quét mã thiết bị hoặc chọn phiếu gốc và mặt hàng.' };
    if (!m && !goc && !o.kho) return { loi: 'Chọn đơn hoặc phiếu gốc.' };
    const giu = m ? T.giuMo((c) => c.ma === m.ma)[0] : null;
    let chuLoai; let chu; let nguoiGiu = '';
    if (giu || (m && m.trangThai === 'Đang sử dụng')) { chuLoai = 'taiSan'; chu = CT; nguoiGiu = giu ? giu.ten : m.nguoiGiu; }
    else if (m && m.trangThai === 'Đã bán') { chuLoai = 'khach'; chu = m.nguoiGiu || (goc && goc.dich) || 'Khách hàng'; nguoiGiu = chu; }
    else if (m) { chu = K.chuCua(m); chuLoai = chu === CT ? 'congTy' : 'daiLy'; nguoiGiu = K.tenKho(m.kho); }
    else if (!goc) { chuLoai = 'congTy'; chu = CT; nguoiGiu = K.tenKho(o.kho); }
    else if (goc.loai === 'banGiao') { chuLoai = 'taiSan'; chu = CT; nguoiGiu = goc.dich; }
    else { chuLoai = 'khach'; chu = goc.dich; nguoiGiu = goc.dich; }
    const tu = (m && m.ngayGiao) || (goc && goc.ngayGhiSo) || '';
    const cu = ds().filter((p) => (m ? p.sc.maHang === m.ma : p.sc.sku === sku && p.sc.goc === (goc || {}).ma));
    const trongKho = !!m && ['congTy', 'daiLy'].includes(chuLoai);
    const mucDich = m ? m.mucDich || (goc && goc.mucDich) || 'sale' : (goc && goc.mucDich) || o.mucDich || 'sale';
    return { maHang: m ? m.ma : '', serial: m ? m.serial : '', sku, ten: (K.sku(sku) || {}).name || sku, chuLoai, chu, nguoiGiu, goc: goc ? goc.ma : '', giuId: giu ? giu.id : '', trongKho, mucDich, khoMa: m ? m.kho : goc ? goc.kho : o.kho, baoHanh: hanBaoHanh(sku, tu, m && m.hanBh), lichSu: cu, dangMo: m ? moCua(m.ma, o.boQua) : null };
  }
  const soLanSua = (p) => ds().filter((x) => x.sc.maHang && x.sc.maHang === p.sc.maHang).reduce((s, x) => s + (x.sc.lanSua || 0), 0);
  // Còn hạn hoặc lỗi nhà sản xuất thì không thu phí; hết hạn hoặc lỗi người dùng thì phải được đồng ý
  function coThuPhi(p) {
    const k = p.sc.kiemTra; if (!k) return false;
    if (k.nguyenNhan === 'Lỗi nhà sản xuất') return false;
    return k.nguyenNhan === 'Lỗi người dùng' || p.sc.baoHanh.tt === 'Hết bảo hành';
  }

  // ---------- Lập, gửi ----------
  function kiem(o, nguoi) {
    const t = traCuu(Object.assign({ boQua: o.ma }, o));
    if (t.loi) return { l: [t.loi] };
    const l = [];
    if (!LOAI.includes(o.loai)) l.push('Chọn loại phiếu.');
    if (t.dangMo) l.push(`Thiết bị đang có phiếu mở ${t.dangMo.ma}. Xử lý hoặc hủy phiếu đó trước.`);
    if (!(Number.isInteger(o.sl) && o.sl > 0)) l.push('Số lượng phải từ 1.');
    if (!t.maHang && t.goc) { const g = K.phieu(t.goc); const da = g.dong.filter((d) => d.sku === t.sku).reduce((s, d) => s + Math.abs(d.sl), 0); if (o.sl > da) l.push(`Phiếu gốc chỉ xuất ${so(da)} ${t.ten}.`); }
    if (!co(o.moTa)) l.push('Mô tả tình trạng.');
    if (!co(o.lienHe)) l.push('Nhập người liên hệ.');
    const n = K.nguoi(nguoi);
    if (n.vaiTro.includes('Nhân viên') && n.vaiTro.length === 1 && !(t.chuLoai === 'taiSan' && t.giuId && T.cuaNguoi(nguoi, true).some((c) => c.id === t.giuId)) && !(!t.maHang && t.goc && T.cuaNguoi(nguoi, true).some((c) => !c.ma && c.phieu === t.goc && c.sku === t.sku && c.sl >= o.sl))) l.push('Bạn chỉ báo được sự cố cho thiết bị đang đứng tên mình.');
    if (n.vaiTro.includes('Sale') && t.chuLoai !== 'khach') l.push('Sale lập phiếu cho thiết bị đã giao cho khách.');
    return { l, t };
  }
  function khoXuLy(t, o, nguoi) {
    if (o.capGui === 'Đại lý cấp 2') return KHO_MB;
    if (t.chuLoai === 'taiSan') return t.khoMa || KHO0;
    const k = K.kho(t.khoMa); if (k && k.cap === 1) return t.khoMa;
    const n = K.nguoi(nguoi); return n.kho.length === 1 ? n.kho[0] : KHO0;
  }
  function luu(o, nguoi, gui) {
    const k = kiem(o, nguoi);
    if (!k.t) return loi(...k.l);
    if (gui && k.l.length) return loi(...k.l);
    const t = k.t; const kho = khoXuLy(t, o, nguoi);
    const q = quyen(nguoi, 'lap', ''); if (!q.ok) return loi(...q.loi);
    let p = o.ma ? K.phieu(o.ma) : null;
    if (p && (p.trangThai !== 'Nháp' || p.nguoiLap !== nguoi)) return loi('Chỉ người lập sửa được phiếu đang nháp.');
    const sl = t.maHang ? 1 : o.sl;
    const dong = [{ sku: t.sku, ten: t.ten, sl, gia: N.giaVon(kho, t.sku, CT), ma: '', dsMa: t.maHang ? [t.maHang] : [], mucDich: t.mucDich, chu: t.chuLoai === 'daiLy' ? t.chu : CT }];
    const sc = { loai: o.loai, maHang: t.maHang, serial: t.serial, sku: t.sku, goc: t.goc, chuLoai: t.chuLoai, chu: t.chu, nguoiGiu: t.nguoiGiu, giuId: t.giuId, trongKho: t.trongKho, mucDich: t.mucDich, baoHanh: t.baoHanh, capGui: o.capGui, moTa: o.moTa.trim(), anh: o.anh || '', lienHe: o.lienHe.trim(), kiemTra: null, phuongAn: '', phi: null, lanSua: 0, buoc: {} };
    const noiDung = `${o.loai}: ${t.ten}${t.maHang ? ` ${t.maHang}` : ` x ${so(sl)}`}`;
    if (!p) p = K.taoPhieu({ ma: K.soPhieuMoi('SC'), loai: 'ycSuCo', kho, mucDich: t.mucDich, nguoiLap: nguoi, nguon: t.chu, dich: K.tenKho(kho), noiDung, dong, sc });
    else { Object.assign(p, { kho, dong, sc, noiDung, nguon: t.chu, mucDich: t.mucDich, giaTri: dong[0].gia * sl }); ghi(p, nguoi, 'Lưu nháp'); }
    K.luu();
    return gui ? guiPhieu(p.ma, nguoi) : { ok: true, phieu: p };
  }
  // Hàng đang trong kho thì tạm giữ ngay khi gửi, không chờ duyệt
  function guiPhieu(ma, nguoi) {
    const p = K.phieu(ma); const s = p.sc;
    const m = s.maHang ? K.timMa(s.maHang) : null;
    const khac = s.maHang ? moCua(s.maHang, ma) : null; if (khac) return loi(`Thiết bị đang có phiếu mở ${khac.ma}.`);
    const r = K.guiDuyet(ma, nguoi); if (!r.ok) return r;
    p.chinhSach = chinhSach(p, '');
    // BR-KHO10-024: quá số ngày được trả thì không chặn, báo cho Người duyệt
    p.luuY = s.loai === 'Trả hàng' ? N.quaHanTra({}, K.phieu(s.goc) || (s.maHang ? nguonXuat(s.maHang) : null)) : '';
    if (s.trongKho && s.loai !== 'Trả hàng' && m && m.trangThai === 'Trong kho') { p.giuCho = true; m.giuCho = p.ma; ghi(p, '', 'Tạm giữ hàng trong kho', s.maHang); }
    return xong(p);
  }
  // Sửa không cần duyệt theo giá trị; đổi, trả từ ngưỡng trở lên thì duyệt cuối
  function chinhSach(p, pa) {
    const v = p.giaTri; if (pa !== 'doi' && pa !== 'tra') p.giaTri = 0;
    const cs = K.lapChinhSach(K.doc(), p); p.giaTri = v;
    if (p.sc.chuLoai === 'daiLy') { const u = K.doc().nguoiDung.find((n) => n.ma === 'DL-MB01-01'); if (u && u.kho.includes(p.kho)) cs.nguoi1 = u.ma; }
    return cs;
  }

  // ---------- Kiểm tra, chọn phương án, duyệt ----------
  function kiemTra(ma, o, nguoi) {
    const p = K.phieu(ma);
    if (p.trangThai !== 'Chờ duyệt') return loi('Chỉ ghi kết quả kiểm tra khi phiếu đang chờ duyệt.');
    if (!laKho(nguoi, p.kho)) return loi('Kết quả kiểm tra do kho hoặc Hành chính phụ trách ghi.');
    const canNn = !['Trả hàng', 'Báo mất'].includes(p.sc.loai);
    const l = [];
    if (!co(o.tinhTrang)) l.push('Nhập tình trạng.');
    if (canNn && !NGUYEN_NHAN.includes(o.nguyenNhan)) l.push('Chọn nguyên nhân lỗi.');
    if (!PA[o.deXuat]) l.push('Chọn phương án đề xuất.');
    if (l.length) return loi(...l);
    p.sc.kiemTra = { tinhTrang: o.tinhTrang.trim(), nguyenNhan: o.nguyenNhan || '', bangChung: o.bangChung || '', deXuat: o.deXuat, nguoi: K.ten(nguoi), luc: bayGio() };
    p.sc.phi = null;
    if (coThuPhi(p)) p.sc.phi = { so: Number(o.phi) || 0, dongY: null };
    ghi(p, nguoi, 'Ghi kết quả kiểm tra', `${o.tinhTrang.trim()}. ${o.nguyenNhan || ''}`.trim()); K.luu();
    return { ok: true, phieu: p };
  }
  // Phương án phải hợp với chủ sở hữu thiết bị
  function paHop(p) {
    const s = p.sc;
    if (s.loai === 'Báo mất') return ['bienBan'];
    const ra = ['sua', 'doi', 'bienBan'];
    if (s.chuLoai === 'khach') ra.splice(2, 0, 'tra');
    if (s.lanSua >= 3 || soLanSua(p) >= 3) return ra.filter((x) => x !== 'sua');
    return ra;
  }
  function duyet(ma, pa, yKien, nguoi) {
    const p = K.phieu(ma);
    if (!paHop(p).includes(pa)) return loi('Chọn phương án phù hợp.');
    p.sc.phuongAn = pa; p.chinhSach = chinhSach(p, pa);
    const r = K.duyetPhieu(ma, nguoi, yKien);
    if (r.ok) N.capNhat();
    return r;
  }
  function dongYPhi(ma, dongY, nguoi) {
    const p = K.phieu(ma); const f = p.sc.phi;
    if (!f) return loi('Phiếu này không thu phí.');
    if (!(f.so > 0)) return loi('Chưa nhập số phí.');
    if (nguoi !== p.nguoiLap && !laKho(nguoi, p.kho)) return loi('Người báo hoặc kho phụ trách ghi nhận ý kiến này.');
    f.dongY = dongY; ghi(p, nguoi, dongY ? 'Người báo đồng ý phí' : 'Người báo không đồng ý phí', tien(f.so)); K.luu();
    return { ok: true, phieu: p };
  }
  function datPhi(ma, so_, nguoi) {
    const p = K.phieu(ma); if (!laKho(nguoi, p.kho) || !p.sc.phi) return loi('Không nhập được phí cho phiếu này.');
    if (!(so_ > 0)) return loi('Phí phải lớn hơn 0.');
    p.sc.phi = { so: so_, dongY: null }; ghi(p, nguoi, 'Báo phí ngoài bảo hành', tien(so_)); K.luu(); return { ok: true, phieu: p };
  }

  // ---------- Tiếp nhận và sửa chữa ----------
  // Hàng riêng của đại lý gửi lên cấp 0 sửa vẫn là số dư của kho cấp 1
  const tonCua = (p) => K.dongTon(p.sc.chuLoai === 'daiLy' && p.sc.trongKho && p.sc.chuyenTu ? p.sc.chuyenTu : p.kho, p.sc.sku, p.sc.mucDich, true, p.sc.chuLoai === 'daiLy' ? p.sc.chu : CT);
  const laTsKhoa = (s) => (s.mucDich === 'internal' ? 'Đang sửa chữa' : 'Cách ly');
  const ttDuoc = (p, nguoi) => {
    if (!['Đã duyệt', 'Đang thực hiện'].includes(p.trangThai)) return 'Phiếu chưa được duyệt hoặc đã đóng.';
    if (!laKho(nguoi, p.kho)) return `Việc này do kho phụ trách ${K.tenKho(p.kho)} thực hiện.`;
    return '';
  };
  // Đưa thiết bị lỗi vào khu cách ly. Hàng của khách ghi riêng, không cộng tồn
  function cachLyMayLoi(p, nguoi) {
    const s = p.sc; const m = s.maHang ? K.timMa(s.maHang) : null;
    if (s.trongKho) { p.giuCho = false; if (!(s.chuyenTu && s.daCachLy)) tonCua(p).cachLy = (tonCua(p).cachLy || 0) + p.dong[0].sl; if (m) { m.trangThai = laTsKhoa(s); m.giuCho = p.ma; } return 'Chuyển vào khu cách ly.'; }
    if (s.chuLoai === 'taiSan') {
      if (s.giuId) T.giamGiu(s.giuId, p.dong[0].sl, p.ma);
      N.doiTonKhac(p.kho, s.sku, 'internal', p.dong[0].sl, p.ma, 'Thu hồi tài sản lỗi', true);
      if (m) { Object.assign(m, { trangThai: 'Đang sửa chữa', nguoiGiu: '', giuCho: p.ma, kho: p.kho }); T.ghiHs(m.ma, nguoi, 'Thu hồi tài sản lỗi', p.ma, `Từ ${s.nguoiGiu}.`); }
      return 'Thu hồi vào khu cách ly, đóng bàn giao cũ.';
    }
    if (m) Object.assign(m, { trangThai: 'Đang sửa chữa', giuCho: p.ma });
    return 'Ghi là hàng của khách, không cộng tồn.';
  }
  function tiepNhan(ma, o, nguoi) {
    const p = K.phieu(ma); const e = ttDuoc(p, nguoi); if (e) return loi(e);
    if (p.sc.phuongAn !== 'sua') return loi('Phiếu không chọn phương án sửa.');
    if (p.sc.buoc.nhan) return loi('Đã tiếp nhận thiết bị.');
    if (p.sc.phi && p.sc.phi.dongY !== true) return loi('Người báo chưa đồng ý phí nên chưa làm.');
    const l = [];
    if (!co(o.tinhTrang)) l.push('Ghi tình trạng khi nhận.');
    if (!co(o.henTra)) l.push('Chọn ngày hẹn trả.');
    if (l.length) return loi(...l);
    const cl = cachLyMayLoi(p, nguoi);
    p.sc.buoc.nhan = { ma: `BN-${p.ma.slice(3)}`, tinhTrang: o.tinhTrang.trim(), phuKien: o.phuKien || '', henTra: o.henTra, thoaThuan: o.thoaThuan || '', nguoi: K.ten(nguoi), luc: bayGio() };
    ghi(p, nguoi, 'Tiếp nhận thiết bị', `Biên nhận ${p.sc.buoc.nhan.ma}. ${cl}`, 'Đang thực hiện');
    return xong(p);
  }
  function guiHang(ma, o, nguoi) {
    const p = K.phieu(ma); const e = ttDuoc(p, nguoi); if (e) return loi(e);
    if (!p.sc.buoc.nhan) return loi('Tiếp nhận thiết bị trước khi gửi.');
    if (!co(o.noi) || !co(o.hen)) return loi('Nhập nơi gửi và ngày hẹn.');
    p.sc.buoc.gui = { noi: o.noi.trim(), maHang: o.maHang || '', ngay: bayGio(), hen: o.hen }; p.sc.buoc.kiemDinh = null;
    ghi(p, nguoi, 'Gửi hãng hoặc đơn vị sửa', `${o.noi.trim()}, hẹn ${T.dmy(o.hen)}.`); K.luu(); return { ok: true, phieu: p };
  }
  function kiemDinh(ma, o, nguoi) {
    const p = K.phieu(ma); const e = ttDuoc(p, nguoi); if (e) return loi(e);
    if (!p.sc.buoc.nhan) return loi('Chưa tiếp nhận thiết bị.');
    if (!co(o.ketQua)) return loi('Ghi kết quả kiểm định.');
    if (o.dat !== 'co' && o.dat !== 'khong') return loi('Chọn đạt hay không đạt.');
    const s = p.sc; s.lanSua += 1;
    if (o.serialMoi && s.maHang) {
      const cu = K.timMa(s.maHang); const moi = K.sinhMa('UNT', s.sku, 1, { kho: cu.kho, mucDich: cu.mucDich, chu: K.chuCua(cu), trangThai: cu.trangThai, nguoiGiu: cu.nguoiGiu, giuCho: cu.giuCho, serial: o.serialMoi.trim(), soLanIn: 0 })[0];
      moi.thayCho = cu.ma; cu.doiThanh = moi.ma; Object.assign(cu, { hieuLuc: 'Ngừng dùng', trangThai: 'Đã trả hãng', giuCho: '' });
      s.maCu = cu.ma; s.maHang = moi.ma; s.serial = moi.serial; p.dong[0].dsMa = [moi.ma];
      ghi(p, nguoi, 'Hãng đổi chiếc khác', `${cu.ma} sang ${moi.ma}, Serial ${moi.serial}.`);
    }
    s.buoc.kiemDinh = { dat: o.dat === 'co', ketQua: o.ketQua.trim(), chiPhi: Number(o.chiPhi) || 0, luc: bayGio(), nguoi: K.ten(nguoi) };
    ghi(p, nguoi, o.dat === 'co' ? 'Kiểm định đạt' : 'Kiểm định không đạt', o.ketQua.trim());
    K.luu(); return { ok: true, phieu: p };
  }
  // Thiết bị của khách và hàng riêng sửa ở cấp 0 xong thì gửi lại kho cấp 1
  const canGuiVe = (p) => !!p.sc.chuyenTu && p.kho === KHO0 && ['khach', 'daiLy'].includes(p.sc.chuLoai);
  function guiVe(ma, nguoi) {
    const p = K.phieu(ma); const e = ttDuoc(p, nguoi); if (e) return loi(e);
    const s = p.sc; if (!canGuiVe(p)) return loi('Phiếu này không cần gửi lại kho cấp 1.');
    if (!s.buoc.kiemDinh || !s.buoc.kiemDinh.dat) return loi('Kiểm định đạt thì mới gửi lại.');
    const m = s.maHang ? K.timMa(s.maHang) : null; if (m) { s.ttTruocGui = m.trangThai; Object.assign(m, { trangThai: 'Đang vận chuyển' }); if (s.chuLoai === 'khach') m.kho = s.chuyenTu; }
    s.dangVe = true; p.kho = s.chuyenTu; p.dich = K.tenKho(s.chuyenTu);
    ghi(p, nguoi, 'Gửi lại kho cấp 1', K.tenKho(s.chuyenTu)); return xong(p);
  }
  function nhanVe(ma, nguoi) {
    const p = K.phieu(ma); const s = p.sc; if (!s.dangVe) return loi('Không có hàng đang gửi về.');
    if (!laKho(nguoi, p.kho)) return loi('Thủ kho cấp 1 quét nhận.');
    const m = s.maHang ? K.timMa(s.maHang) : null; if (m) m.trangThai = s.ttTruocGui || 'Cách ly';
    s.dangVe = false; s.daVe = true; ghi(p, nguoi, 'Kho cấp 1 nhận lại thiết bị đã sửa'); return xong(p);
  }
  // BR-KHO10-034: phí sửa, vận chuyển, giá vốn thiết bị thay thế; ghi theo phiếu, gửi Kế toán
  const kiemPhiVc = (v) => (v == null || v === '' || (Number.isInteger(Number(v)) && Number(v) >= 0) ? '' : 'Phí vận chuyển là số nguyên từ 0.');
  function chotChiPhi(p, nguoi) {
    const s = p.sc; const x = phieuThay(p);
    const sua = (s.buoc.kiemDinh && s.buoc.kiemDinh.chiPhi) || 0; const vanChuyen = s.phiVc || 0;
    const thayThe = x ? x.dong.reduce((t, d) => t + Math.abs(d.sl) * (d.gia || 0), 0) : 0;
    s.chiPhiBh = { sua, vanChuyen, thayThe, tong: sua + vanChuyen + thayThe };
    ghi(p, nguoi, 'Gửi Kế toán chi phí bảo hành', '');
  }
  function giaoTra(ma, o, nguoi) {
    const p = K.phieu(ma); const e = ttDuoc(p, nguoi); if (e) return loi(e);
    const s = p.sc; if (!s.buoc.kiemDinh || !s.buoc.kiemDinh.dat) return loi('Kiểm định đạt thì mới giao trả.');
    if (canGuiVe(p)) return loi('Gửi thiết bị lại kho cấp 1 rồi mới trả.');
    if (s.dangVe) return loi('Kho cấp 1 nhận lại thiết bị trước.');
    const trongKho = s.trongKho || s.chuLoai === 'taiSan';
    if (!trongKho && !co(o.nguoiNhan)) return loi('Nhập người nhận. Người nhận xác nhận thì phiếu mới đóng.');
    const lp = kiemPhiVc(o.phiVc); if (lp) return loi(lp);
    const m = s.maHang ? K.timMa(s.maHang) : null;
    if (trongKho) { const t = tonCua(p); t.cachLy = Math.max(0, (t.cachLy || 0) - p.dong[0].sl); if (m) Object.assign(m, { trangThai: 'Trong kho', giuCho: '' }); }
    else if (m) Object.assign(m, { trangThai: 'Đã bán', giuCho: '', nguoiGiu: s.chu });
    const ngaySua = Math.max(1, Math.round((Date.now() - new Date(s.buoc.nhan.luc)) / 86400000));
    if (s.baoHanh.den && !(s.phi && s.phi.dongY)) { const d = new Date(s.baoHanh.den); d.setDate(d.getDate() + ngaySua); s.baoHanh.den = d.toISOString().slice(0, 10); }
    s.buoc.tra = { nguoiNhan: trongKho ? K.tenKho(p.kho) : o.nguoiNhan.trim(), luc: bayGio(), ngaySua };
    ghi(p, nguoi, trongKho ? 'Nhập lại hàng đã sửa' : 'Giao trả thiết bị', `${s.buoc.tra.nguoiNhan}. Thời gian sửa ${so(ngaySua)} ngày cộng vào hạn bảo hành.`, 'Hoàn tất');
    s.phiVc = Number(o.phiVc) || 0; chotChiPhi(p, nguoi); K.luu(); return xong(p);
  }
  // Sửa không đạt: chọn lại phương án ngay trên phiếu
  function chonLai(ma, pa, lyDo, nguoi) {
    const p = K.phieu(ma);
    if (p.trangThai !== 'Đang thực hiện') return loi('Chỉ chọn lại khi đang thực hiện.');
    if (!laDuyet(nguoi) || !K.nguoi(nguoi).kho.includes(p.kho)) return loi('Chọn lại phương án do Người duyệt của kho quyết định.');
    if (!paHop(p).includes(pa) || pa === p.sc.phuongAn) return loi('Chọn phương án khác phù hợp.');
    if (!co(lyDo)) return loi('Nhập lý do.');
    if (['doi', 'tra'].includes(pa) && p.giaTri >= K.NGUONG_GOC && !K.nguoi(nguoi).vaiTro.includes('Người duyệt cuối')) return loi(`Giá trị từ ${tien(K.NGUONG_GOC)} nên Người duyệt cuối quyết định.`);
    const cu = p.sc.phuongAn; p.sc.phuongAn = pa;
    ghi(p, nguoi, 'Chọn lại phương án', `${PA[cu]} sang ${chuan(PA[pa])}. ${lyDo.trim()}`); K.luu(); return { ok: true, phieu: p };
  }
  // Kho cấp 1 chuyển thiết bị lỗi lên cấp 0, không lập phiếu cấp hàng
  function chuyenCap0(ma, lyDo, nguoi) {
    const p = K.phieu(ma); const s = p.sc;
    if (K.kho(p.kho).cap !== 1) return loi('Phiếu đang ở kho cấp 0.');
    if (!['Chờ duyệt', 'Đã duyệt'].includes(p.trangThai)) return loi('Chỉ chuyển khi chưa thực hiện.');
    if (!laKho(nguoi, p.kho)) return loi('Kho đang giữ phiếu mới chuyển được.');
    if (!co(lyDo)) return loi('Nhập lý do chuyển.');
    const tu = p.kho;
    if (s.trongKho && s.chuLoai === 'congTy') {
      const m = K.timMa(s.maHang); p.giuCho = false; N.doiTonKhac(tu, s.sku, s.mucDich, -p.dong[0].sl, p.ma, 'Gửi hàng lỗi lên cấp 0');
      if (m) Object.assign(m, { trangThai: 'Đang vận chuyển', kho: KHO0, nguoiGiu: 'Đang chuyển lên kho cấp 0', giuCho: p.ma });
      s.choNhanCap0 = true;
    }
    s.chuyenTu = tu; p.kho = KHO0; p.dich = K.tenKho(KHO0); p.duyet = []; p.trangThai = 'Chờ duyệt'; p.chinhSach = chinhSach(p, '');
    ghi(p, nguoi, `Chuyển lên kho cấp 0`, lyDo.trim()); return xong(p);
  }
  function nhanTuCap1(ma, nguoi) {
    const p = K.phieu(ma); const s = p.sc; if (!s.choNhanCap0) return loi('Không có hàng đang chuyển tới.');
    if (!laKho(nguoi, p.kho)) return loi('Thủ kho cấp 0 quét nhận.');
    N.doiTonKhac(p.kho, s.sku, s.mucDich, p.dong[0].sl, p.ma, 'Nhận hàng lỗi từ cấp 1', true);
    const m = K.timMa(s.maHang); if (m) Object.assign(m, { trangThai: 'Cách ly', nguoiGiu: '' });
    s.choNhanCap0 = false; s.daCachLy = true; ghi(p, nguoi, 'Nhận hàng lỗi vào khu cách ly'); return xong(p);
  }

  // ---------- Đổi thiết bị ----------
  const phieuThay = (p) => (p.sc.buoc.giu ? K.phieu(p.sc.buoc.giu.phieu) : null);
  const mdThay = (s) => (s.mucDich === 'internal' ? 'internal' : s.mucDich === 'gift' ? 'gift' : 'sale');
  // Hàng bán lấy từ sale, quà lấy từ gift, tài sản lấy từ internal; không lấy chéo
  const maThay = (p, sku) => K.doc().maVach.filter((m) => m.loai === 'UNT' && m.sku === (sku || p.sc.sku) && m.kho === p.kho && m.mucDich === mdThay(p.sc) && m.trangThai === 'Trong kho' && !m.giuCho && m.hieuLuc === 'Đang hiệu lực' && K.chuCua(m) === CT);
  // Đổi mẫu tương đương: Thủ kho đề nghị, Người duyệt tự trả lời
  const duocDongY = (p, nguoi) => { const x = p.sc.dongYMau; const n = K.nguoi(nguoi); return laDuyet(nguoi) && !!x && x.tt === 'cho' && n.kho.includes(p.kho) && nguoi !== x.xin && nguoi !== p.nguoiLap; };
  const choDoiMau = (nguoi) => ds().filter((p) => ['Đã duyệt', 'Đang thực hiện'].includes(p.trangThai) && duocDongY(p, nguoi));
  function xinDoiMau(ma, sku, nguoi) {
    const p = K.phieu(ma); const e = ttDuoc(p, nguoi); if (e) return loi(e);
    const s = p.sc; if (s.phuongAn !== 'doi' || s.buoc.giu) return loi('Phiếu không còn chờ chọn thiết bị thay thế.');
    if (!sku || sku === s.sku) return loi('Chọn mẫu khác rồi mới gửi đề nghị.');
    s.dongYMau = { sku, tt: 'cho', xin: nguoi };
    ghi(p, nguoi, 'Đề nghị đổi mẫu', `${(K.sku(sku) || {}).name}. Chờ Người duyệt đồng ý.`); K.luu(); return { ok: true, phieu: p };
  }
  function traLoiDoiMau(ma, dongY, nguoi) {
    const p = K.phieu(ma); if (!p || !p.sc || !duocDongY(p, nguoi)) return loi('Bạn không trả lời được đề nghị này.');
    Object.assign(p.sc.dongYMau, { tt: dongY ? 'dongY' : 'tuChoi', nguoi, luc: bayGio() });
    ghi(p, nguoi, dongY ? 'Đồng ý đổi mẫu' : 'Không đồng ý đổi mẫu', (K.sku(p.sc.dongYMau.sku) || {}).name); K.luu(); return { ok: true, phieu: p };
  }
  function giuThayThe(ma, o, nguoi) {
    const p = K.phieu(ma); const e = ttDuoc(p, nguoi); if (e) return loi(e);
    const s = p.sc; if (s.phuongAn !== 'doi') return loi('Phiếu không chọn phương án đổi.');
    if (s.buoc.giu) return loi('Đã giữ thiết bị thay thế.');
    const sku = o.sku || s.sku; const sl = p.dong[0].sl; const md = mdThay(s);
    const dy = s.dongYMau;
    if (sku !== s.sku && !(o.dongY && dy && dy.tt === 'dongY' && dy.sku === sku)) return loi('Đổi mẫu tương đương cần người báo đồng ý và Người duyệt đã đồng ý đúng mẫu này.');
    const coSl = (K.sku(sku) || {}).method === 'Theo từng chiếc' || md === 'internal';
    const m = coSl ? K.timMa(o.ma) : null;
    if (coSl && (!m || !maThay(p, sku).some((x) => x.ma === m.ma))) return loi('Chọn một chiếc còn khả dụng trong kho, đúng mục đích.');
    if (K.khaDung(K.dongTon(p.kho, sku, md)) < sl) return loi(`Kho không còn ${(K.sku(sku) || {}).name} ${chuan(K.MUC_DICH[md])}. Chờ bổ sung hoặc chọn phương án khác.`);
    const x = K.taoPhieu({ ma: K.soPhieuMoi('XT'), loai: 'xuatThayThe', kho: p.kho, mucDich: md, nguoiLap: nguoi, nguon: K.tenKho(p.kho), dich: s.chuLoai === 'taiSan' ? s.nguoiGiu : s.chu, yeuCauNguon: p.ma, giuCho: true, noiDung: `Thiết bị thay thế cho ${p.ma}`, dong: [{ sku, ten: (K.sku(sku) || {}).name, sl, gia: N.giaVon(p.kho, sku, CT), ma: '', dsMa: m ? [m.ma] : [], mucDich: md, chu: CT }] });
    if (m) m.giuCho = x.ma;
    s.buoc.giu = { phieu: x.ma, ma: m ? m.ma : '', sku, luc: bayGio() };
    ghi(p, nguoi, 'Giữ thiết bị thay thế', `${x.ma}${m ? `, ${m.ma}` : ''}.`, 'Đang thực hiện');
    return xong(p);
  }
  function thuMayLoi(ma, o, nguoi) {
    const p = K.phieu(ma); const e = ttDuoc(p, nguoi); if (e) return loi(e);
    const s = p.sc; if (!s.buoc.giu) return loi('Giữ thiết bị thay thế trước.');
    if (s.buoc.thu) return loi('Đã thu thiết bị lỗi.');
    if (s.maHang && K.chuan(o.ma) !== K.chuan(s.maHang)) return loi(`Quét đúng mã thiết bị lỗi ${s.maHang}.`);
    let cl;
    if (s.chuLoai === 'khach') {
      // Đổi thì thiết bị lỗi thuộc công ty và ở khu cách ly
      N.doiTonKhac(p.kho, s.sku, mdThay(s), p.dong[0].sl, p.ma, 'Nhận máy lỗi khi đổi', true);
      const m = s.maHang ? K.timMa(s.maHang) : null; if (m) Object.assign(m, { trangThai: 'Cách ly', kho: p.kho, mucDich: mdThay(s), nguoiGiu: '', giuCho: '' });
      cl = 'Thiết bị lỗi thuộc công ty, ở khu cách ly.';
    } else cl = cachLyMayLoi(p, nguoi);
    s.buoc.thu = { luc: bayGio(), nguoi: K.ten(nguoi) };
    ghi(p, nguoi, 'Thu hồi thiết bị lỗi', cl); return xong(p);
  }
  function xuatThay(ma, nguoi, o) {
    const p = K.phieu(ma); const e = ttDuoc(p, nguoi); if (e) return loi(e);
    const lp = kiemPhiVc((o || {}).phiVc); if (lp) return loi(lp);
    const s = p.sc; if (!s.buoc.thu) return loi('Chưa nhận thiết bị lỗi thì không xuất thiết bị thay thế.');
    if (s.buoc.xuat) return loi('Đã xuất thiết bị thay thế.');
    // Tài sản thì chờ người nhận xác nhận mới trừ tồn
    if (s.chuLoai !== 'taiSan') { const r = K.ghiSoNgay(s.buoc.giu.phieu, nguoi); if (!r.ok) return r; const m = K.timMa(s.buoc.giu.ma); if (m) Object.assign(m, { trangThai: s.chuLoai === 'khach' ? 'Đã bán' : 'Trong kho', nguoiGiu: s.chuLoai === 'khach' ? s.chu : '', giuCho: '', ngayGiao: bayGio() }); }
    s.phiVc = Number((o || {}).phiVc) || 0; s.buoc.xuat = { luc: bayGio(), nguoi: K.ten(nguoi) }; ghi(p, nguoi, 'Xuất thiết bị thay thế', s.buoc.giu.phieu); return xong(p);
  }
  function xacNhanDoi(ma, o, nguoi) {
    const p = K.phieu(ma); const s = p.sc;
    if (p.trangThai !== 'Đang thực hiện' || !s.buoc.xuat) return loi('Chưa xuất thiết bị thay thế.');
    const nhanTs = s.chuLoai === 'taiSan';
    if (!laKho(nguoi, p.kho) && nguoi !== p.nguoiLap) return loi('Người báo hoặc kho phụ trách xác nhận.');
    if (!nhanTs && !co(o.nguoiNhan)) return loi('Nhập người nhận.');
    const x = phieuThay(p); const moi = s.buoc.giu.ma;
    if (nhanTs) {
      const r = K.ghiSoNgay(x.ma, x.nguoiLap); if (!r.ok) return r;
      const c = T.ts().giu.find((y) => y.id === s.giuId);
      if (c) T.moGiu({ ma: moi, sku: s.buoc.giu.sku, kho: c.kho, chu: c.chu, sl: p.dong[0].sl, ben: c.ben, phieu: p.ma });
      if (moi) T.ghiHs(moi, nguoi, 'Bàn giao thiết bị thay thế', p.ma, `Thay cho ${s.maHang}.`);
    }
    if (s.maHang && moi) { const a = K.timMa(s.maHang); const b = K.timMa(moi); a.doiThanh = moi; b.thayCho = s.maHang; }
    s.buoc.nhanMoi = { nguoiNhan: nhanTs ? s.nguoiGiu : o.nguoiNhan.trim(), luc: bayGio() };
    s.baoHanhMoi = hanBaoHanh(s.buoc.giu.sku, bayGio());
    ghi(p, nguoi, 'Người nhận xác nhận thiết bị thay thế', `Hạn bảo hành mới đến ${T.dmy(s.baoHanhMoi.den)}.`, 'Hoàn tất');
    chotChiPhi(p, nguoi); K.luu();
    return xong(p);
  }

  // ---------- Đóng phiếu theo chứng từ của phương án ----------
  const dangLam = (p, pa) => p.loai === 'ycSuCo' && p.sc && p.sc.phuongAn === pa && ['Đã duyệt', 'Đang thực hiện'].includes(p.trangThai);
  const cuaBienBan = (b) => ds().find((p) => dangLam(p, 'bienBan') && (b.mh.maHang ? p.sc.maHang === b.mh.maHang : !p.sc.maHang && p.sc.sku === b.dong[0].sku && p.kho === b.kho)) || null;
  // Nhả phần tạm giữ của phiếu sự cố để chứng từ giảm tồn lấy đúng chiếc đó
  function nhaGiu(b, giu) {
    const p = cuaBienBan(b); if (!p || !p.sc.trongKho) return;
    const m = p.sc.maHang ? K.timMa(p.sc.maHang) : null;
    p.giuCho = giu; if (m) m.giuCho = giu ? p.ma : ''; N.capNhat();
  }
  function dongTheoBienBan(b) {
    const p = cuaBienBan(b); if (!p) return;
    p.giuCho = false; const m = p.sc.maHang ? K.timMa(p.sc.maHang) : null; if (m && m.giuCho === p.ma) m.giuCho = '';
    p.sc.buoc.bienBan = b.ma; ghi(p, '', 'Đóng phiếu theo biên bản đã duyệt', b.ma, 'Hoàn tất');
  }
  K.nghe((su, x) => {
    if (su !== 'ghiSo' || x.loai !== 'nhapHoan' || !x.form || !x.form.suCo) return;
    const p = K.phieu(x.form.suCo); if (!p || !dangLam(p, 'tra')) return;
    p.sc.buoc.hoan = x.ma; ghi(p, '', 'Đóng phiếu sau khi nhập hoàn', x.ma, 'Hoàn tất'); N.capNhat(); K.luu();
  });

  // ---------- Cách duyệt, hủy riêng ----------
  K.datRieng('ycSuCo', {
    truocDuyet(p) { const l = []; if (!p.sc) return l; if (!p.sc.kiemTra) l.push('Chưa có kết quả kiểm tra nên chưa duyệt được.'); if (!p.sc.phuongAn) l.push('Mở phiếu sự cố để chọn phương án trước khi duyệt.'); return l; },
    coTheHuy(p) { return p.trangThai === 'Đang thực hiện' ? { ok: false, loi: 'Phiếu đang thực hiện nên không hủy được.' } : null; }
  });
  K.nghe((su, p) => {
    if (p.loai !== 'ycSuCo' || !p.sc || !['huy', 'tuChoi'].includes(su)) return;
    const m = p.sc.maHang ? K.timMa(p.sc.maHang) : null; if (m && m.giuCho === p.ma) m.giuCho = '';
    N.capNhat();
  });

  // ---------- Dữ liệu mẫu ----------
  function mau() {
    const n = N.nx(); if (n.suCo) return; n.suCo = { v: 1 };
    const st = K.doc();
    st.phieu = st.phieu.filter((p) => !(p.loai === 'ycSuCo' && !p.sc));
    if (!st.nguoiDung.some((x) => x.ma === 'DL-MB01-01')) st.nguoiDung.push({ ma: 'DL-MB01-01', ten: 'Ngô Văn Sơn', vaiTro: ['Người duyệt'], kho: [KHO_MB], donVi: ['ĐL Miền Bắc'], mucDich: null, mucDuyet: null, giaVon: false, trangThai: 'Đang dùng' });
    const t1 = K.dongTon(KHO0, 'SP-TOK64', 'sale', true); if (!(t1.cachLy > 0)) t1.cachLy = 1;
    const ban = (kho, sku, khach, thang) => { const d = new Date(); d.setMonth(d.getMonth() - thang); return K.sinhMa('UNT', sku, 1, { kho, mucDich: 'sale', trangThai: 'Đã bán', nguoiGiu: khach, ngayGiao: d.toISOString(), serial: `SN-${sku.slice(3)}-BH${thang}`, soLanIn: 1 })[0].ma; };
    const m99 = K.timMa('UNT00001099'); if (m99) m99.ngayGiao = truoc(120);
    const k1 = ban(KHO0, 'SP-TOK64', 'Công ty TNHH Minh Phát', 30); const k2 = ban(KHO0, 'SP-TOK64', 'Công ty CP Hoàng Gia', 3); const k3 = ban(KHO_MB, 'SP-TOK64', 'Khách của ĐL Bắc Ninh', 8);
    const lui = (p, ng) => { p.ngayLap = truoc(ng); if (p.guiLuc) p.guiLuc = truoc(ng - 0.1); p.lichSu.forEach((x, i) => { x.luc = truoc(Math.max(0, ng - i * 0.3)); }); };
    const tao = (ng, nguoi, o) => { const r = luu(Object.assign({ sl: 1, capGui: 'Sale báo thay khách', lienHe: 'Anh Tuấn - 0903 111 222' }, o), nguoi, true); if (!r.ok) { if (global.KHO_KIEM) global.KHO_KIEM.push(`sự cố ${o.maHang}: ${r.loi.join(' ')}`); return null; } lui(r.phieu, ng); return r.phieu; };
    const kt = (p, nn, dx, phi) => kiemTra(p.ma, { tinhTrang: 'Cắm vào máy không nhận chứng thư số', nguyenNhan: nn, deXuat: dx, phi, bangChung: 'video_loi.mp4' }, 'NV-0011');
    let p = tao(2, 'NV-0060', { loai: 'Bảo hành', maHang: 'UNT00001099', moTa: 'Token không nhận trên máy kế toán.' }); if (p) kt(p, 'Lỗi thuộc diện bảo hành', 'sua');
    tao(1, 'NV-0060', { loai: 'Báo hỏng', maHang: k1, moTa: 'Đầu cắm USB bị gãy.', anh: 'dau_cam_gay.jpg' });
    p = tao(6, 'NV-0060', { loai: 'Đổi thiết bị', maHang: k2, moTa: 'Đèn không sáng sau 3 tháng dùng.' }); if (p) { kt(p, 'Lỗi nhà sản xuất', 'doi'); duyet(p.ma, 'doi', 'Đổi chiếc mới cho khách.', 'NV-0005'); lui(p, 6); }
    p = tao(9, 'NV-0011', { loai: 'Báo hỏng', maHang: 'UNT00001103', capGui: 'Kho cấp 0', moTa: 'Vỏ nứt, chập chờn khi cắm.', lienHe: 'Kho trung tâm' }); if (p) { kt(p, 'Lỗi nhà sản xuất', 'sua'); if (duyet(p.ma, 'sua', '', 'NV-0005').ok) { p.sc.trongKho = false; p.sc.daCachLy = true; p.sc.buoc.nhan = { ma: `BN-${p.ma.slice(3)}`, tinhTrang: 'Vỏ nứt', phuKien: 'Không', henTra: T.homNay(), thoaThuan: '', nguoi: 'Nguyễn Thị Lan', luc: truoc(7) }; p.sc.trongKho = true; p.trangThai = 'Đang thực hiện'; guiHang(p.ma, { noi: 'Trung tâm bảo hành SafeCA', maHang: 'SF-2291', hen: T.homNay() }, 'NV-0011'); lui(p, 9); } }
    const c = T.cuaNguoi('NV-0102', true).find((x) => x.ma && x.sku === 'SP-LAP01');
    if (c) tao(0.5, 'NV-0102', { loai: 'Báo hỏng', maHang: c.ma, capGui: 'Nhân viên', moTa: 'Máy tự tắt khi chạy lâu, pin phồng.', lienHe: 'Lê Hoàng Nam' });
    tao(3, 'DL-MB01-02', { loai: 'Bảo hành', maHang: k3, capGui: 'Đại lý cấp 2', moTa: 'Đại lý Bắc Ninh gửi: token báo sai PIN dù nhập đúng.', lienHe: 'ĐL Bắc Ninh - 0988 000 111' });
    N.capNhat();
  }
  mau();

  global.KhoSC = {
    LOAI, PA, NGUYEN_NHAN, CAP_GUI, LOAI_CHU, ds, moCua, traCuu, hanBaoHanh, coThuPhi, soLanSua, paHop, phieuThay, maThay, mdThay, laKho, laDuyet, nguonXuat,
    luu, guiPhieu, canGuiVe, guiVe, nhanVe, nhaGiu, dongTheoBienBan, kiemTra, duyet, dongYPhi, datPhi, tiepNhan, guiHang, kiemDinh, giaoTra, chonLai, chuyenCap0, nhanTuCap1, giuThayThe, xinDoiMau, traLoiDoiMau, duocDongY, choDoiMau, thuMayLoi, xuatThay, xacNhanDoi,
    dem: (kho) => ds().filter((p) => p.kho === kho && ['Chờ duyệt', 'Đã duyệt', 'Đang thực hiện'].includes(p.trangThai)).length
  };
})(typeof window !== 'undefined' ? window : globalThis);
