/* =====================================================================
   KHO - TÀI SẢN NỘI BỘ, CHUYỂN ĐỔI MỤC ĐÍCH, CẤP PHÁT VÀ THU HỒI THEO HRM
   Quy tắc theo BRD-KHO-05, 06, 08. Không đụng tới giao diện (xem kho_tai_san_gd.js).
   Nạp sau kho_cap_hang.js. Lưu chung trong mục nx.taiSan.
   ===================================================================== */
(function (global) {
  'use strict';
  const K = global.KhoChung; const N = global.KhoNX; const C = global.KhoCH;
  const { so, tien, chuan, KHO0, KHO_MB } = K; const { nx, tong, tenHang, cap1, chuRieng, CT } = N; const { ngayTinh } = C;
  const bayGio = () => new Date().toISOString();
  const homNay = () => ngayTinh(0);
  const nguyenDuong = (n) => Number.isInteger(n) && n > 0;
  const loi = (...ds) => ({ ok: false, loi: ds });
  const dmy = (d) => (d ? String(d).slice(0, 10).split('-').reverse().join('/') : '-');
  const ts = () => nx().taiSan;

  const TT = ['Trong kho', 'Đang sử dụng', 'Cần kiểm tra', 'Đang sửa chữa', 'Mất / Thanh lý'];
  const HET = 'Mất / Thanh lý'; const KT = 'Cần kiểm tra'; const SUA = 'Đang sửa chữa'; const DUNG = 'Đang sử dụng'; const KHO = 'Trong kho';
  const TINH_TRANG = ['Tốt', 'Hỏng, cần sửa', 'Chưa rõ', 'Hỏng hẳn'];
  const NGUYEN_NHAN = ['Sơ suất', 'Làm mất', 'Bất khả kháng', 'Hỏng do sử dụng lâu'];
  const KQ = { 'Tốt': 'Đã nhập kho', 'Hỏng, cần sửa': 'Chuyển sửa chữa', 'Chưa rõ': KT, 'Hỏng hẳn': KT };
  const KQ_XONG = ['Đã nhập kho', 'Chuyển sửa chữa', HET]; const CHO_DUYET = 'Chờ duyệt mất / thanh lý';
  const DANG_CHO = ['Chờ duyệt', 'Đã xác nhận', 'Đã phê duyệt'];

  // ---------- Danh mục HRM: chỉ đọc, Kho không tạo lại ----------
  const nv = (ma) => ts().nhanVien.find((x) => x.ma === ma) || null;
  const pb = (ma) => ts().phongBan.find((x) => x.ma === ma) || null;
  const dd = (ma) => ts().diaDiem.find((x) => x.ma === ma) || null;
  const tenNv = (ma) => (nv(ma) || {}).ten || K.ten(ma);
  const tenPb = (ma) => (pb(ma) || {}).ten || '-';
  // Người nhận: nhân viên (NV), phòng ban (PB) hoặc địa điểm (DD). PB và DD phải có người chịu trách nhiệm.
  const tenBen = (b) => (!b ? '-' : b.loai === 'NV' ? `${tenNv(b.ma)} (${b.ma})` : `${b.loai === 'PB' ? tenPb(b.ma) : (dd(b.ma) || {}).ten || b.ma}`);
  const nguoiCuaBen = (b) => (!b ? '' : b.loai === 'NV' ? b.ma : b.dd);
  const pbCuaBen = (b) => (!b ? '' : b.loai === 'NV' ? (nv(b.ma) || {}).pb : b.loai === 'PB' ? b.ma : (nv(b.dd) || {}).pb);
  const cungBen = (a, b) => !!a && !!b && a.loai === b.loai && a.ma === b.ma;
  function kiemBen(b, kho) {
    if (!b || !b.ma) return ['Chọn người nhận.'];
    const n = nv(nguoiCuaBen(b));
    if (b.loai !== 'NV' && !b.dd) return ['Chọn người chịu trách nhiệm.'];
    if (!n) return ['Người nhận không có trong HRM.'];
    if (n.nghiViec) return [`${n.ten} đã có lịch nghỉ việc ngày ${dmy(n.nghiViec)}, không nhận thêm tài sản.`];
    const dvNv = (pb(n.pb) || {}).donVi || CT;
    if (cap1(kho) ? dvNv !== chuRieng(kho) : dvNv !== CT) return [`${n.ten} không thuộc đơn vị của ${K.tenKho(kho)}.`];
    return [];
  }

  // ---------- Cách quản lý theo mặt hàng ----------
  const laRieng = (sku) => N.laChiec(sku, 'internal');
  const laTieuHao = (sku) => ts().cachQl[sku] === 'tieuHao';
  const cachQl = (sku) => (laTieuHao(sku) ? 'tieuHao' : laRieng(sku) ? 'rieng' : 'chung');
  const TEN_CACH = { rieng: 'Mã riêng từng chiếc', chung: 'Mã chung kèm số lượng', tieuHao: 'Vật tư tiêu hao' };
  function doiCachQl(sku, sau, nguoi) {
    const truoc = cachQl(sku); if (truoc === sau) return { ok: true };
    if (N.laChiec(sku)) return loi('Mặt hàng này theo dõi từng chiếc trong danh mục nên tài sản luôn có mã riêng.');
    if (giuMo().some((c) => c.sku === sku)) return loi('Còn người đang giữ. Thu hồi hết rồi mới đổi cách quản lý.');
    if (K.doc().phieu.some((p) => (DANG_CHO.includes(p.trangThai) || p.trangThai === 'Bản nháp') && p.dong.some((d) => d.sku === sku && (d.mucDich || p.mucDich) === 'internal'))) return loi('Còn phiếu tài sản của mặt hàng này chưa xong.');
    if (truoc === 'rieng') return loi('Đã cấp mã riêng cho từng chiếc nên không quay lại cách khác.');
    if (sau === 'tieuHao' && Object.values(ts().hoSo).some((h) => h.sku === sku && h.log.some((x) => x.viec === 'Bàn giao'))) return loi('Mặt hàng đã từng bàn giao và thu hồi nên không phải vật tư tiêu hao.');
    ts().cachQl[sku] = sau; ts().lo = ts().lo.filter((l) => l.sku !== sku);
    Object.values(ts().hoSo).filter((h) => h.sku === sku && !h.ma).forEach((h) => { h.hieuLuc = 'Đã đóng'; ghiHs(h.khoa, nguoi, 'Đổi cách quản lý', '', `${TEN_CACH[truoc]} sang ${chuan(TEN_CACH[sau])}`); });
    K.ghiNhatKy(nguoi, 'Đổi cách quản lý tài sản', sku, TEN_CACH[truoc], TEN_CACH[sau]); N.capNhat(); return { ok: true };
  }

  // ---------- Hồ sơ, người giữ, hàng trong khu cách ly ----------
  const khoaChung = (kho, sku, chu) => ['C', kho, sku, chu || CT].join('|');
  const hoSo = (khoa) => ts().hoSo[khoa] || null;
  const maChung = (sku) => (K.doc().maVach.find((m) => m.sku === sku && m.loai === 'PRD' && m.hieuLuc === 'Đang hiệu lực') || {}).ma || sku;
  function ghiHs(khoa, nguoi, viec, ct, nd, luc) { const h = hoSo(khoa); const dau = h && h.log[0]; if (dau && luc && !dau.ct && luc < dau.luc) dau.luc = luc; // hồ sơ có từ trước, ngày tạo không muộn hơn việc đầu tiên
    if (h) h.log.push({ luc: luc || bayGio(), nguoi: nguoi ? K.ten(nguoi) : 'Hệ thống Kho', viec, ct: ct || '', nd: nd || '' }); }
  const giuMo = (f) => ts().giu.filter((c) => c.sl > 0 && (!f || f(c)));
  const giuCua = (id) => ts().giu.find((c) => c.id === id) || null;
  const cuaNguoi = (ma, caDaiDien) => giuMo((c) => (c.ben.loai === 'NV' && c.ben.ma === ma) || (caDaiDien && c.ben.loai !== 'NV' && c.ben.dd === ma));
  const maSo = (dau) => dau + String(ts().tiep++).padStart(5, '0');
  const khoaCua = (x) => x.ma || khoaChung(x.kho, x.sku, x.chu);
  // Khu cách ly của mã chung tách theo từng lô để biết lô nào chờ kiểm tra, lô nào đang sửa
  function loCua(kho, sku, chu) {
    const t = K.dongTon(kho, sku, 'internal', false, chu); const ds = ts().lo.filter((l) => l.sl > 0 && l.kho === kho && l.sku === sku && l.chu === chu); const con = (t.cachLy || 0) - tong(ds, (l) => l.sl);
    if (con > 0) { const l = { id: maSo('L'), kho, sku, chu, tt: KT, sl: con, lyDo: 'Có từ trước' }; ts().lo.push(l); ds.push(l); }
    return ds;
  }
  const lo = (id) => ts().lo.find((l) => l.id === id) || null;
  function themLo(o) { const l = Object.assign({ id: maSo('L'), chu: CT, lyDo: '' }, o); ts().lo.push(l); return l; }
  function tachLo(id, sl, tt, them) { const l = lo(id); if (l.sl === sl) { if (tt) l.tt = tt; Object.assign(l, them || {}); return l; } l.sl -= sl; return themLo(Object.assign({}, l, { id: maSo('L'), sl, tt: tt || l.tt }, them || {})); }
  // Phần đang nằm trong phiếu chờ hoặc tác vụ thu hồi thì không đưa vào việc khác
  const phieuGiuPhan = (k, id, tru) => K.doc().phieu.filter((p) => p.ma !== tru && DANG_CHO.includes(p.trangThai)).flatMap((p) => p.dong.filter((d) => d[k] === id).map((d) => ({ ma: p.ma, sl: Math.abs(d.sl) })));
  const trongTv = (id) => ts().tacVu.filter((v) => v.tt === 'Đang mở').flatMap((v) => v.dong.filter((d) => d.giu === id).map((d) => ({ ma: v.ma, sl: chuaTra(d) }))).filter((x) => x.sl > 0);
  const conGiu = (c, tru, caTv) => Math.max(0, c.sl - tong(phieuGiuPhan('giuId', c.id, tru), (x) => x.sl) - (caTv ? 0 : tong(trongTv(c.id), (x) => x.sl)));
  const conLo = (l, tru) => Math.max(0, l.sl - tong(phieuGiuPhan('lo', l.id, tru), (x) => x.sl));
  const vuongGiu = (c) => phieuGiuPhan('giuId', c.id).concat(trongTv(c.id)).map((x) => x.ma);

  const ttMa = (m) => (m.trangThai === 'Cách ly' ? KT : m.trangThai === 'Đang vận chuyển' ? KHO : m.trangThai);
  const laMaTs = (m) => m.loai === 'UNT' && m.mucDich === 'internal' && m.hieuLuc === 'Đang hiệu lực' && (TT.includes(ttMa(m)));
  function nguonCua(m, sku, kho) {
    const p = (m && m.phieuNhap && K.phieu(m.phieuNhap)) || null; const s = K.sku(sku) || {};
    return { phieu: p ? p.ma : (m && m.phieuNhap) || '', ngay: p ? p.ngayGhiSo : '', ncc: p ? p.nguon : s.ncc || '', ct: p ? p.chungTuNguon : '', gia: N.giaVon(kho, sku, m ? K.chuCua(m) : CT) };
  }
  function moHs(khoa, o, m) {
    const h = ts().hoSo[khoa];
    if (!h) { ts().hoSo[khoa] = Object.assign({ khoa, hieuLuc: 'Đang hoạt động', tinhTrang: 'Tốt', nguon: nguonCua(m, o.sku, o.kho), log: [] }, o); ghiHs(khoa, '', 'Tạo hồ sơ', ts().hoSo[khoa].nguon.phieu, 'Tài sản vào kho', ts().hoSo[khoa].nguon.ngay); return ts().hoSo[khoa]; }
    if (h.hieuLuc === 'Đã đóng') { h.hieuLuc = 'Đang hoạt động'; h.lyDoDong = ''; ghiHs(khoa, '', 'Kích hoạt lại hồ sơ', '', 'Quay về tài sản nội bộ, giữ nguyên lịch sử cũ.'); }
    return h;
  }
  function dongBoHoSo() {
    K.doc().maVach.forEach((m) => {
      if (m.loai !== 'UNT') return;
      if (laMaTs(m) && laRieng(m.sku)) { if (ttMa(m) !== HET) { const h = moHs(m.ma, { ma: m.ma, sku: m.sku, kho: m.kho }, m); h.kho = m.kho; } } else if (m.mucDich !== 'internal' && hoSo(m.ma) && hoSo(m.ma).hieuLuc === 'Đang hoạt động') dongHs(m.ma, `Chuyển sang ${chuan(K.MUC_DICH[m.mucDich])}`);
    });
    K.doc().ton.filter((t) => t.mucDich === 'internal' && cachQl(t.sku) === 'chung' && !K.laPhanMem(t.sku)).forEach((t) => {
      const khoa = khoaChung(t.kho, t.sku, K.chuCua(t)); const co = t.ton > 0 || giuMo((c) => !c.ma && khoaCua(c) === khoa).length > 0;
      if (co) moHs(khoa, { ma: '', sku: t.sku, kho: t.kho, chu: K.chuCua(t) }, null); else if (hoSo(khoa) && hoSo(khoa).hieuLuc === 'Đang hoạt động') dongHs(khoa, 'Không còn tài sản nào');
    });
  }
  function dongHs(khoa, lyDo) { const h = hoSo(khoa); h.hieuLuc = 'Đã đóng'; h.lyDoDong = lyDo; ghiHs(khoa, '', 'Đóng hồ sơ', '', lyDo); }

  // Mỗi dòng một hồ sơ; mã chung có số lượng theo từng trạng thái
  function dsTaiSan(kho, caDong) {
    const ra = []; const giuTheoMa = {}; giuMo().forEach((c) => { (giuTheoMa[khoaCua(c)] = giuTheoMa[khoaCua(c)] || []).push(c); });
    Object.values(ts().hoSo).filter((h) => h.kho === kho && (caDong || h.hieuLuc === 'Đang hoạt động')).forEach((h) => {
      const s = K.sku(h.sku) || {}; const giu = giuTheoMa[h.khoa] || []; const m = h.ma ? K.timMa(h.ma) : null; const sl = {}; TT.forEach((t) => { sl[t] = 0; });
      const chu = m ? K.chuCua(m) : h.chu || CT; let viTri = K.tenKho(kho);
      if (m) { sl[laMaTs(m) ? ttMa(m) : HET] = h.hieuLuc === 'Đã đóng' && ttMa(m) !== HET ? 0 : 1; if (giu.length) viTri = tenBen(giu[0].ben); else if (m.trangThai === 'Đang vận chuyển') viTri = `Đang chuyển tới ${K.tenKho(m.kho)}`; else if (ttMa(m) === SUA) viTri = (suaMo({ ma: h.ma }) || { sua: {} }).sua.noiSua || K.tenKho(kho); else if (ttMa(m) === HET) viTri = '-'; } else {
        const t = K.dongTon(kho, h.sku, 'internal', false, chu); loCua(kho, h.sku, chu).forEach((l) => { sl[l.tt] += l.sl; }); sl[KHO] = Math.max(0, t.ton - (t.cachLy || 0)); sl[DUNG] = tong(giu, (c) => c.sl); sl[HET] = h.mat || 0;
      }
      ra.push({ khoa: h.khoa, ma: h.ma || maChung(h.sku), rieng: !!h.ma, sku: h.sku, ten: s.name || h.sku, model: s.model || '', serial: m ? m.serial : '', kho, chu, sl, tt: TT.filter((t) => sl[t] > 0), tinhTrang: h.tinhTrang, giu, viTri, hieuLuc: h.hieuLuc, lyDoDong: h.lyDoDong || '', gia: h.nguon.gia, hs: h, m, chuaTem: !!m && !m.soLanIn, khoaPhieu: m ? m.giuCho : '' });
    });
    return ra;
  }
  const taiSan = (khoa) => { const h = hoSo(khoa); return h ? dsTaiSan(h.kho, true).find((x) => x.khoa === khoa) : null; };
  function demTt(kho) { const r = {}; TT.forEach((t) => { r[t] = 0; }); dsTaiSan(kho, true).forEach((x) => TT.forEach((t) => { r[t] += x.sl[t]; })); r.tong = TT.slice(0, 4).reduce((s, t) => s + r[t], 0); return r; }

  // ---------- Chung cho mọi phiếu tài sản ----------
  const giaTs = (kho, sku, chu) => N.giaVon(kho, sku, chu);
  const duoc = (nguoi, thaoTac, kho, nghiepVu) => K.kiemQuyen(nguoi, { thaoTac, nghiepVu: nghiepVu || 'taiSan', kho, mucDich: 'internal' });
  const dongMoi = (o) => Object.assign({ ten: tenHang(o.sku), mucDich: 'internal', chu: CT, ma: '', dsMa: null }, o);
  function khoaMa(p, bat) { p.dong.forEach((d) => K.maCuaDong(d).forEach((x) => { const m = K.timMa(x); if (m && m.loai === 'UNT') { if (bat) m.giuCho = p.ma; else if (m.giuCho === p.ma) m.giuCho = ''; } })); }
  function hrm(viec, ma, tt) { ts().hrm.unshift({ luc: bayGio(), viec, ma: ma || '', tt: tt || 'Đã gửi' }); if (ts().hrm.length > 200) ts().hrm.length = 200; }
  function guiLaiHrm(i, nguoi) { const x = ts().hrm[i]; if (!x || x.tt !== 'Lỗi') return loi('Dòng này không cần gửi lại.'); x.tt = 'Đã gửi'; x.lanCuoi = bayGio(); K.ghiNhatKy(nguoi, 'Gửi lại HRM', x.ma, 'Lỗi', 'Đã gửi'); K.luu(); return { ok: true }; }
  function phieuCu(o, loai) { const p = o.ma ? K.phieu(o.ma) : null; return p && p.loai === loai ? p : null; }
  // Tạo mới hoặc sửa lại bản nháp, giữ nguyên mã phiếu và lịch sử
  function datPhieu(o, tienTo, loai, nguoi, them) {
    let p = phieuCu(o, loai);
    if (p) { Object.assign(p, them, { giaTri: tong(them.dong, (d) => Math.abs(d.sl) * d.gia) }); K.ghiSu(p, nguoi, 'Sửa phiếu', p.trangThai, p.trangThai); return p; }
    return K.taoPhieu(Object.assign({ ma: K.soPhieuMoi(tienTo), loai, kho: o.kho, mucDich: 'internal', nguoiLap: nguoi, tayLap: true }, them));
  }
  const suaDuoc = (o, loai, nguoi) => { if (!o.ma) return []; const p = phieuCu(o, loai); return !p || !['Bản nháp', 'Nháp'].includes(p.trangThai) ? ['Chỉ sửa được phiếu nháp.'] : p.nguoiLap !== nguoi ? ['Chỉ người lập được sửa phiếu.'] : []; };
  const ngayGh = (d) => (d && d < homNay() ? ['Hạn phải từ hôm nay trở đi.'] : []);

  // ---------- Bàn giao ----------
  const yc = (ma) => { const p = K.phieu(ma); return p && p.loai === 'ycCapPhat' ? p : null; };
  const dangGiao = (maYc, i, tru) => tong(K.doc().phieu.filter((p) => p.loai === 'banGiao' && p.yeuCauNguon === maYc && p.ma !== tru && DANG_CHO.includes(p.trangThai)), (p) => tong(p.dong.filter((d) => d.i === i), (d) => d.sl));
  const conCap = (p, i, tru) => Math.max(0, (p.dong[i].slDuyet || 0) - (p.dong[i].daGiao || 0) - dangGiao(p.ma, i, tru));
  const thayDuoc = (a, b) => a === b || (ts().thayThe.some((x) => x.includes(a) && x.includes(b)) && (K.sku(a) || {}).group === (K.sku(b) || {}).group);
  const khaDungTs = (kho, sku, chu, maYc) => { const p = maYc && yc(maYc); return K.khaDung(K.dongTon(kho, sku, 'internal', false, chu)) + (p ? tong(p.dong.filter((d) => d.sku === sku), (d) => d.giu || 0) : 0); };
  function kiemMaGiao(ma, kho, phieu) {
    const m = K.timMa(ma); if (!m) return [`Mã ${ma} chưa có trong hệ thống.`];
    if (m.loai === 'ENT') return [`${m.ma} là quyền lợi số, không phải tài sản.`];
    if (m.loai === 'PRD') return cachQl(m.sku) === 'tieuHao' ? [`${tenHang(m.sku)} là vật tư tiêu hao, xuất ở mục Vật tư tiêu hao.`] : cachQl(m.sku) === 'rieng' ? [`${tenHang(m.sku)} quản lý từng chiếc, quét mã trên tem của chiếc cần giao.`] : [];
    if (m.mucDich !== 'internal') return [`${m.ma} thuộc ${chuan(K.MUC_DICH[m.mucDich])}. Cần chuyển sang tài sản nội bộ trước.`];
    if (m.hieuLuc !== 'Đang hiệu lực') return [`${m.ma} ${chuan(m.hieuLuc)}.`];
    if (m.kho !== kho) return [`${m.ma} đang ở ${K.tenKho(m.kho)}.`];
    if (m.trangThai !== KHO) return [`${m.ma} ${/^Đang/.test(ttMa(m)) ? '' : 'đang ở trạng thái '}${chuan(ttMa(m))}${m.nguoiGiu ? `, do ${m.nguoiGiu} giữ` : ''}.`];
    if (m.giuCho && m.giuCho !== phieu) return [`${m.ma} đang giữ cho ${m.giuCho}.`];
    return [];
  }
  // Lý do được miễn duyệt; rỗng là bàn giao trực tiếp, phải duyệt
  function mienDuyet(o) {
    if (o.yc) { const p = yc(o.yc); return p && !o.dong.some((d) => d.sku !== p.dong[d.i].sku && giaTs(o.kho, d.sku) > giaTs(o.kho, p.dong[d.i].sku)) ? `Theo yêu cầu cấp phát ${o.yc} đã duyệt` : ''; }
    if (o.suCo) { const p = K.phieu(o.suCo); if (p && p.loai === 'ycSuCo' && ['Đã duyệt', 'Đang thực hiện'].includes(p.trangThai)) return `Theo phiếu sự cố ${o.suCo} đã duyệt đổi`; }
    if (o.dong.length && o.dong.every((d) => (d.dsMa || []).length && d.dsMa.every((m) => hoSo(m) && cungBen((hoSo(m) || {}).suaXong, o.ben)))) return 'Trả lại đúng người giữ cũ sau khi sửa';
    return '';
  }
  function kiemBanGiao(o, nguoi) {
    const l = []; const q = duoc(nguoi, 'lap', o.kho); if (!q.ok) return { l: q.loi, dong: [] };
    l.push(...kiemBen(o.ben, o.kho), ...ngayGh(o.han)); const p = o.yc ? yc(o.yc) : null;
    if (o.yc && (!p || !['Đã duyệt', 'Đang thực hiện'].includes(p.trangThai))) l.push(`Yêu cầu ${o.yc} không còn chờ cấp phát.`);
    if (p && !cungBen(p.ben, o.ben)) l.push('Người nhận phải đúng với yêu cầu cấp phát.');
    if (!o.dong.length) l.push('Chưa có tài sản nào.');
    const da = new Set(); const gom = {};
    const dong = o.dong.map((d) => {
      const r = []; const rieng = laRieng(d.sku); if (!d.sku) return ['Chọn tài sản.'];
      if (laTieuHao(d.sku)) r.push('Vật tư tiêu hao, xuất ở mục Vật tư tiêu hao.');
      if (!nguyenDuong(d.sl)) r.push('Số lượng phải là số nguyên lớn hơn 0.');
      if (rieng) { if ((d.dsMa || []).length !== d.sl) r.push(`Cần quét ${so(d.sl)} mã, đã có ${so((d.dsMa || []).length)}.`); (d.dsMa || []).forEach((m) => { if (da.has(m)) r.push(`Mã ${m} bị lặp.`); da.add(m); r.push(...kiemMaGiao(m, o.kho, o.ma)); if ((K.timMa(m) || {}).sku !== d.sku) r.push(`Mã ${m} không phải ${tenHang(d.sku)}.`); }); }
      if (!TINH_TRANG.includes(d.tinhTrang || 'Tốt') || (d.tinhTrang || 'Tốt') !== 'Tốt') r.push('Chỉ bàn giao tài sản còn tốt.');
      const k = `${d.sku}|${d.chu || CT}`; gom[k] = (gom[k] || 0) + (d.sl || 0); const con = khaDungTs(o.kho, d.sku, d.chu, o.yc); if (gom[k] > con) r.push(`Khả dụng ${so(con)}, đang chọn ${so(gom[k])}.`);
      if (p) { const x = p.dong[d.i]; if (!x) r.push('Không thuộc yêu cầu cấp phát.'); else { const can = conCap(p, d.i, o.ma); const chon = tong(o.dong.filter((y) => y.i === d.i), (y) => y.sl || 0); if (chon > can) r.push(`Yêu cầu còn thiếu ${so(can)} ${x.ten}, đang chọn ${so(chon)}.`); if (!thayDuoc(d.sku, x.sku)) r.push(`${tenHang(d.sku)} chưa khai là dùng thay được cho ${x.ten}.`); } }
      return r;
    });
    return { l, dong };
  }
  const gopLoi = (k, ds) => k.l.concat(k.dong.flatMap((r, i) => r.map((x) => `Dòng ${i + 1}${ds[i] && ds[i].sku ? ` (${tenHang(ds[i].sku)})` : ''}: ${x}`)));
  function luuBanGiao(o, nguoi, gui) {
    const s = suaDuoc(o, 'banGiao', nguoi); if (s.length) return loi(...s);
    if (gui) { const l = gopLoi(kiemBanGiao(o, nguoi), o.dong); if (l.length) return loi(...l); } else { const q = duoc(nguoi, 'lap', o.kho); if (!q.ok) return q; if (!o.ben || !o.ben.ma) return loi('Chọn người nhận trước khi lưu nháp.'); }
    const dong = o.dong.filter((d) => d.sku && d.sl > 0).map((d) => dongMoi({ sku: d.sku, sl: d.sl, chu: d.chu || CT, dsMa: laRieng(d.sku) ? (d.dsMa || []).slice() : null, gia: giaTs(o.kho, d.sku, d.chu), tinhTrang: 'Tốt', i: d.i })); if (!dong.length) return loi('Chưa có tài sản nào.');
    const p = datPhieu(o, 'BG', 'banGiao', nguoi, { ben: o.ben, han: o.han || '', dich: tenBen(o.ben), nguon: K.tenKho(o.kho), yeuCauNguon: o.yc || o.suCo || '', ghiChu: o.ghiChu || '', noiDung: `Bàn giao ${dong.map((d) => `${so(d.sl)} ${d.ten}`).join(', ')} cho ${tenBen(o.ben)}`, dong });
    if (!gui) { K.luu(); return { ok: true, phieu: p }; }
    const mien = mienDuyet(Object.assign({}, o, { dong })); p.mienDuyet = mien; p.lyDoCapThem = '';
    if (mien) { p.duyet = []; p.chinhSach = null; p.guiLuc = bayGio(); p.trangThai = 'Chờ duyệt'; p.choNhan = 'moi'; K.ghiSu(p, nguoi, 'Gửi người nhận xác nhận', 'Bản nháp', 'Chờ duyệt', `${mien}, không duyệt lại.`); } else { const r = K.guiDuyet(p.ma, nguoi); if (!r.ok) { K.luu(); return r; } }
    if (o.yc) { const y = yc(o.yc); dong.forEach((d) => { const x = y.dong[d.i]; if (x.sku === d.sku) x.giu = Math.max(0, (x.giu || 0) - d.sl); }); }
    p.giuCho = true; khoaMa(p, true); N.capNhat(); return { ok: true, phieu: p };
  }

  // ---------- Điều chuyển người giữ ----------
  function luuDieuChuyen(o, nguoi, gui) {
    const s = suaDuoc(o, 'dieuChuyenTs', nguoi); if (s.length) return loi(...s); const l = []; const q = duoc(nguoi, 'lap', o.kho); if (!q.ok) return q;
    l.push(...kiemBen(o.ben, o.kho)); if (!o.dong.length) l.push('Chọn tài sản cần điều chuyển.'); let cu = null;
    o.dong.forEach((d) => { const c = giuCua(d.giuId); if (!c || !c.sl) { l.push('Có tài sản không còn người giữ.'); return; } cu = cu || c.ben; if (!cungBen(cu, c.ben)) l.push('Mỗi phiếu chỉ điều chuyển tài sản của một người giữ.'); const con = conGiu(c, o.ma); if (!nguyenDuong(d.sl) || d.sl > con) l.push(`${tenHang(c.sku)}: chuyển được tối đa ${so(con)}${con < c.sl ? `, phần còn lại đang ở ${vuongGiu(c).join(', ')}` : ''}.`); });
    if (cu && cungBen(cu, o.ben)) l.push('Người nhận mới trùng với người đang giữ.');
    if (l.length) return loi(...new Set(l));
    const dong = o.dong.map((d) => { const c = giuCua(d.giuId); return dongMoi({ sku: c.sku, sl: d.sl, chu: c.chu, dsMa: c.ma ? [c.ma] : null, gia: giaTs(o.kho, c.sku, c.chu), giuId: c.id }); });
    const p = datPhieu(o, 'DT', 'dieuChuyenTs', nguoi, { ben: o.ben, benCu: cu, nguon: tenBen(cu), dich: tenBen(o.ben), lyDo: o.lyDo || '', noiDung: `Điều chuyển ${dong.map((d) => `${so(d.sl)} ${d.ten}`).join(', ')} từ ${tenBen(cu)} sang ${tenBen(o.ben)}`, dong });
    if (gui) { p.trangThai = 'Chờ duyệt'; p.choNhan = 'cu'; p.guiLuc = bayGio(); K.ghiSu(p, nguoi, 'Gửi người giữ cũ duyệt', 'Bản nháp', 'Chờ duyệt'); khoaMa(p, true); N.capNhat(); } else K.luu();
    return { ok: true, phieu: p };
  }
  // Người được xử lý bước đang chờ: người giữ cũ hoặc quản lý của họ, rồi đến người nhận
  function nguoiCho(p) {
    if (p.choNhan === 'cu') { const a = nguoiCuaBen(p.benCu); return [a, (nv(a) || {}).quanLy].filter(Boolean); }
    return p.choNhan === 'moi' ? [nguoiCuaBen(p.ben)].filter(Boolean) : [];
  }
  const choToi = (nguoi) => K.doc().phieu.filter((p) => p.choNhan && nguoiCho(p).includes(nguoi));
  const nhanCho = (p) => (p.choNhan === 'cu' ? 'Chờ người giữ cũ duyệt' : p.choNhan === 'moi' ? 'Chờ người nhận xác nhận' : '');
  function xacNhan(ma, nguoi, dongY, lyDo) {
    const p = K.phieu(ma); if (!p || !p.choNhan) return loi('Phiếu này không chờ xác nhận.'); if (!nguoiCho(p).includes(nguoi)) return loi(`Phiếu đang chờ ${nguoiCho(p).map(tenNv).join(' hoặc ')}.`);
    const buoc = p.choNhan;
    if (!dongY) {
      if (!String(lyDo || '').trim()) return loi('Nhập lý do từ chối.'); p.choNhan = ''; p.trangThai = 'Từ chối'; p.lyDoTuChoi = lyDo.trim(); p.giuCho = false; khoaMa(p, false);
      K.ghiSu(p, nguoi, buoc === 'cu' ? 'Người giữ cũ từ chối' : 'Người nhận từ chối', 'Chờ duyệt', 'Từ chối', `${lyDo.trim()}${p.loai === 'banGiao' ? ' Đã nhả tạm giữ.' : buoc === 'moi' ? ' Người cũ tiếp tục giữ.' : ''}`); N.capNhat(); return { ok: true, phieu: p };
    }
    if (buoc === 'cu') { p.choNhan = 'moi'; K.ghiSu(p, nguoi, 'Người giữ cũ duyệt bàn giao đi', 'Chờ duyệt', 'Chờ duyệt'); K.luu(); return { ok: true, phieu: p }; }
    p.choNhan = ''; p.trangThai = 'Đã phê duyệt'; K.ghiSu(p, nguoi, 'Người nhận xác nhận', 'Chờ duyệt', 'Đã phê duyệt'); p.nhanLuc = bayGio(); p.nhanBoi = nguoi;
    const r = K.ghiSo(ma, nguoi); if (!r.ok) { p.choNhan = 'moi'; p.trangThai = 'Chờ duyệt'; K.luu(); return r; } return { ok: true, phieu: p };
  }
  function moGiu(o) { const c = Object.assign({ id: maSo('G'), ma: '', chu: CT, tu: bayGio(), phieu: '', yc: '', han: '', lichSu: [] }, o); c.ten = tenBen(c.ben); c.donVi = c.donVi || pbCuaBen(c.ben); c.slDau = c.sl; ts().giu.push(c); if (c.ma) { const m = K.timMa(c.ma); if (m) { m.trangThai = DUNG; m.nguoiGiu = c.ten; m.giuCho = ''; } } return c; }
  function giamGiu(id, sl, ct) { const c = giuCua(id); c.sl -= sl; if (c.sl <= 0) { c.sl = 0; c.den = bayGio(); c.phieuDong = ct; } if (c.ma) { const m = K.timMa(c.ma); if (m) m.nguoiGiu = ''; } return c; }

  // ---------- Vật tư tiêu hao ----------
  const dsVatTu = (kho) => K.doc().ton.filter((t) => t.kho === kho && t.mucDich === 'internal' && laTieuHao(t.sku));
  function luuVatTu(o, nguoi, gui) {
    const s = suaDuoc(o, 'xuatVatTu', nguoi); if (s.length) return loi(...s); const q = duoc(nguoi, 'xacNhan', o.kho); if (!q.ok) return q; const l = []; const da = new Set();
    if (!String(o.noiNhan || '').trim()) l.push('Nhập nơi nhận.'); if (!o.dong.length) l.push('Chưa có vật tư nào.');
    o.dong.forEach((d, i) => { const dau = `Dòng ${i + 1}: `; if (!d.sku) { l.push(dau + 'chọn vật tư.'); return; } if (da.has(d.sku)) l.push(`${dau}${tenHang(d.sku)} bị lặp, gộp vào một dòng.`); da.add(d.sku); if (!laTieuHao(d.sku)) l.push(`${dau}${tenHang(d.sku)} không phải vật tư tiêu hao.`); if (!nguyenDuong(d.sl)) l.push(dau + 'số lượng phải là số nguyên lớn hơn 0.'); else { const con = khaDungTs(o.kho, d.sku); if (d.sl > con) l.push(`${dau}${tenHang(d.sku)} thiếu ${so(d.sl - con)}, khả dụng ${so(con)}.`); } });
    if (l.length) return loi(...l);
    const dong = o.dong.map((d) => dongMoi({ sku: d.sku, sl: d.sl, gia: giaTs(o.kho, d.sku) }));
    const p = datPhieu(o, 'XV', 'xuatVatTu', nguoi, { nguon: K.tenKho(o.kho), dich: o.noiNhan.trim(), lyDo: o.lyDo || '', noiDung: `Xuất dùng ${dong.map((d) => `${so(d.sl)} ${d.ten}`).join(', ')} cho ${o.noiNhan.trim()}`, dong });
    if (!gui) { K.luu(); return { ok: true, phieu: p }; }
    if (p.giaTri < nguongVatTu(o.kho)) { const r = K.ghiSoNgay(p.ma, nguoi); return r.ok ? { ok: true, phieu: p, ghi: true } : r; }
    const r = K.guiDuyet(p.ma, nguoi); if (r.ok) { p.giuCho = true; N.capNhat(); } return r;
  }
  const nguongVatTu = (kho) => (K.cauHinhCho(K.doc(), 'xuatVatTu', kho) || { nguong: K.NGUONG_GOC }).nguong;
  function giaoVatTu(ma, nguoi) { const p = K.phieu(ma); if (!p || p.loai !== 'xuatVatTu' || !p.choGiao) return loi('Phiếu này không chờ giao.'); const q = duoc(nguoi, 'xacNhan', p.kho); if (!q.ok) return q; p.choNhan = ''; p.choGiao = false; p.trangThai = 'Đã phê duyệt'; const r = K.ghiSo(ma, nguoi); if (!r.ok) { p.choGiao = true; p.choNhan = 'giao'; K.luu(); } return r; }

  // ---------- Kiểm tra và sửa chữa ----------
  // vat: { ma } mã riêng, { lo, sl } lô cách ly của mã chung, { khoa, sl } mã chung đang trong kho, { giuId, sl } đang có người giữ
  function docVat(v) {
    if (v.giuId) { const c = giuCua(v.giuId); return c && { sku: c.sku, kho: c.kho, chu: c.chu, ma: c.ma, giuId: c.id, tt: DUNG, sl: c.ma ? 1 : Number(v.sl), con: conGiu(c, '', v.caTv), ben: c.ben, khoa: khoaCua(c) }; }
    if (v.lo) { const l = lo(v.lo); return l && { sku: l.sku, kho: l.kho, chu: l.chu, ma: '', lo: l.id, tt: l.tt, sl: Number(v.sl), con: conLo(l), ben: l.ben, khoa: khoaCua(l) }; }
    if (v.ma) { const m = K.timMa(v.ma); const h = hoSo(v.ma); return m && h && { sku: m.sku, kho: m.kho, chu: K.chuCua(m), ma: m.ma, tt: ttMa(m), sl: 1, con: m.giuCho ? 0 : 1, vuong: m.giuCho, ben: h.benCuoi, khoa: m.ma }; }
    const [, kho, sku, chu] = String(v.khoa || '').split('|'); return sku ? { sku, kho, chu, ma: '', tt: KHO, sl: Number(v.sl), con: khaDungTs(kho, sku, chu), khoa: v.khoa } : null;
  }
  function kiemVat(x, dsTt) {
    if (!x) return ['Không tìm thấy tài sản.']; const l = [];
    if (!dsTt.includes(x.tt)) l.push(`${x.ma || tenHang(x.sku)} đang ${chuan(x.tt)}, không làm được việc này.`);
    if (!nguyenDuong(x.sl)) l.push('Số lượng phải là số nguyên lớn hơn 0.'); else if (x.sl > x.con) l.push(x.vuong || x.con === 0 ? `Tài sản đang nằm trong ${x.vuong || 'phiếu hoặc tác vụ khác'}.` : `Chỉ còn ${so(x.con)}.`);
    return l;
  }
  const dongVat = (x, them) => dongMoi(Object.assign({ sku: x.sku, sl: x.sl, chu: x.chu, dsMa: x.ma ? [x.ma] : null, gia: giaTs(x.kho, x.sku, x.chu) }, them));
  const datTt = (x, tt) => { if (x.ma) { const m = K.timMa(x.ma); m.trangThai = tt; } };
  function baoHong(v, lyDo, nguoi) {
    const x = docVat(v); const l = kiemVat(x, [KHO]); if (!String(lyDo || '').trim()) l.push('Nhập lý do.'); if (l.length) return loi(...l); const q = duoc(nguoi, 'xacNhan', x.kho); if (!q.ok) return q;
    const p = K.taoPhieu({ ma: K.soPhieuMoi('KT'), loai: 'kiemTraTs', kho: x.kho, mucDich: 'internal', nguoiLap: nguoi, nguon: KHO, dich: KT, lyDo: lyDo.trim(), noiDung: `Chuyển ${so(x.sl)} ${tenHang(x.sku)}${x.ma ? ` ${x.ma}` : ''} sang cần kiểm tra: ${lyDo.trim()}`, dong: [dongVat(x, { doiCl: 1 })], viec: { kieu: 'baoHong', sau: KT, lyDo: lyDo.trim() } });
    const r = K.ghiSoNgay(p.ma, nguoi); if (!r.ok) K.doc().phieu.shift(); return r;
  }
  // kq: Tốt, Hỏng, cần sửa, Hỏng hẳn, Mất. Hỏng hẳn và mất thì lập phiếu thanh lý hoặc báo mất.
  function ghiKetQua(v, kq, ghiChu, nguoi) {
    const x = docVat(v); const l = kiemVat(x, [KT]); if (l.length) return loi(...l); const q = duoc(nguoi, 'xacNhan', x.kho); if (!q.ok) return q;
    if (kq === 'Hỏng hẳn' || kq === 'Mất') return { ok: true, lapPhieu: kq === 'Mất' ? 'baoMat' : 'thanhLy' };
    if (!['Tốt', 'Hỏng, cần sửa'].includes(kq)) return loi('Chọn kết quả kiểm tra.'); const tot = kq === 'Tốt';
    const p = K.taoPhieu({ ma: K.soPhieuMoi('KT'), loai: 'kiemTraTs', kho: x.kho, mucDich: 'internal', nguoiLap: nguoi, nguon: KT, dich: tot ? KHO : SUA, noiDung: `Kết quả kiểm tra ${so(x.sl)} ${tenHang(x.sku)}${x.ma ? ` ${x.ma}` : ''}: ${chuan(kq)}`, lyDo: ghiChu || '', dong: [dongVat(x, Object.assign({ lo: x.lo }, tot ? { doiCl: -1 } : { khongTon: true }))], viec: { kieu: 'ketQua', sau: tot ? KHO : SUA, lyDo: ghiChu || '' } });
    const r = K.ghiSoNgay(p.ma, nguoi); if (!r.ok) K.doc().phieu.shift(); return r;
  }
  const dsSua = (kho) => K.doc().phieu.filter((p) => p.loai === 'guiSua' && p.sua && p.kho === kho && p.trangThai === 'Đã ghi sổ');
  const suaMo = (f) => K.doc().phieu.find((p) => p.loai === 'guiSua' && p.sua && p.sua.tt === 'Đang sửa' && p.dong.some((d) => (f.ma ? K.maCuaDong(d).includes(f.ma) : d.lo && d.lo === f.lo))) || null;
  function guiSua(v, o, nguoi) {
    const x = docVat(v); const l = kiemVat(x, [DUNG, KT, SUA]); if (x && x.tt === SUA && suaMo(x)) l.push('Tài sản này đã có phiếu sửa đang mở.');
    if (!String(o.noiDung || '').trim()) l.push('Nhập nội dung hỏng hoặc bảo trì.'); if (!String(o.noiSua || '').trim()) l.push('Nhập nơi sửa.'); if (!o.ngayXong) l.push('Chọn ngày dự kiến xong.'); else l.push(...ngayGh(o.ngayXong)); if (!(Number(o.chiPhi || 0) >= 0)) l.push('Chi phí dự kiến không hợp lệ.');
    if (l.length) return loi(...l); const q = duoc(nguoi, 'xacNhan', x.kho, 'suCo'); if (!q.ok) return q;
    const p = K.taoPhieu({ ma: K.soPhieuMoi('GS'), loai: 'guiSua', kho: x.kho, mucDich: 'internal', nguoiLap: nguoi, nguon: x.tt === DUNG ? tenBen(x.ben) : K.tenKho(x.kho), dich: o.noiSua.trim(), noiDung: `Gửi sửa ${so(x.sl)} ${tenHang(x.sku)}${x.ma ? ` ${x.ma}` : ''}: ${o.noiDung.trim()}`, dong: [dongVat(x, x.tt === DUNG ? { giuId: x.giuId, huong: 1, cachLy: true } : { khongTon: true, lo: x.lo })], sua: { noiDung: o.noiDung.trim(), noiSua: o.noiSua.trim(), chiPhi: Number(o.chiPhi || 0), ngayXong: o.ngayXong, tt: 'Đang sửa', benCu: x.ben || null } });
    const r = K.ghiSoNgay(p.ma, nguoi); if (!r.ok) K.doc().phieu.shift(); return r;
  }
  function nhanSauSua(ma, o, nguoi) {
    const p = K.phieu(ma); if (!p || !p.sua || p.sua.tt !== 'Đang sửa') return loi('Phiếu sửa này đã có kết quả.'); if (o.dat == null) return loi('Chọn kết quả kiểm định.'); if (!(Number(o.chiPhi || 0) >= 0)) return loi('Chi phí thực tế không hợp lệ.'); const q = duoc(nguoi, 'xacNhan', p.kho, 'suCo'); if (!q.ok) return q; const d = p.dong[0];
    Object.assign(p.sua, { chiPhiThuc: Number(o.chiPhi || 0), ketQua: o.dat ? 'Đạt' : 'Không đạt', ghiChu: o.ghiChu || '', xongLuc: bayGio(), tt: o.dat ? 'Đạt kiểm định' : 'Không đạt kiểm định' });
    K.ghiSu(p, nguoi, 'Kiểm định sau sửa', p.trangThai, p.trangThai, `${p.sua.ketQua}. Chi phí ${tien(p.sua.chiPhiThuc)}. ${p.sua.ghiChu}`.trim());
    if (!o.dat) { K.maCuaDong(d).forEach((m) => ghiHs(m, nguoi, 'Kiểm định không đạt', ma, p.sua.ghiChu)); K.luu(); return { ok: true, phieu: p, lapPhieu: 'thanhLy', vat: d.lo ? { lo: d.lo, sl: d.sl } : { ma: d.dsMa[0] } }; }
    const n = K.taoPhieu({ ma: K.soPhieuMoi('GS'), loai: 'guiSua', kho: p.kho, mucDich: 'internal', nguoiLap: nguoi, yeuCauNguon: ma, nguon: p.dich, dich: K.tenKho(p.kho), noiDung: `Nhận lại sau sửa ${so(d.sl)} ${d.ten}${d.dsMa ? ` ${d.dsMa[0]}` : ''}, đạt kiểm định`, dong: [Object.assign({}, d, { giuId: '', huong: 0, cachLy: false, khongTon: false, doiCl: -1 })], viec: { kieu: 'suaXong', sau: KHO, benCu: p.sua.benCu } });
    const r = K.ghiSoNgay(n.ma, nguoi); if (!r.ok) { K.doc().phieu.shift(); Object.assign(p.sua, { tt: 'Đang sửa' }); } return Object.assign({ phieuSua: p }, r);
  }

  // ---------- Báo mất, thanh lý ----------
  function kiemMat(o) {
    const l = []; if (!['baoMat', 'thanhLy'].includes(o.loai)) l.push('Chọn loại phiếu.'); if (!NGUYEN_NHAN.includes(o.nguyenNhan)) l.push('Chọn nguyên nhân.'); if (!String(o.bienBan || '').trim()) l.push('Đính kèm biên bản.'); if (!String(o.moTa || '').trim()) l.push('Mô tả sự việc.');
    if (!o.vat.length) l.push('Chọn tài sản.');
    o.vat.forEach((v) => { const x = docVat(Object.assign({ caTv: true }, v)); l.push(...kiemVat(x, o.loai === 'baoMat' ? [DUNG, KT] : [KT, SUA])); if (x && x.tt === SUA && suaMo(x)) l.push('Chờ kết quả kiểm định của lần sửa trước.'); }); return [...new Set(l)];
  }
  function luuMat(o, nguoi) {
    const s = suaDuoc(o, o.loai, nguoi); if (s.length) return loi(...s); const l = kiemMat(o); if (l.length) return loi(...l); const xs = o.vat.map((v) => docVat(Object.assign({ caTv: true }, v))); const kho = xs[0].kho; const q = duoc(nguoi, 'lap', kho); if (!q.ok) return q; if (xs.some((x) => x.kho !== kho)) return loi('Mỗi phiếu chỉ gồm tài sản của một kho.');
    const dong = xs.map((x) => dongVat(x, x.tt === DUNG ? { giuId: x.giuId, khongTon: true } : { lo: x.lo, cachLy: true })); const ben = xs.map((x) => x.ben).find(Boolean) || null; const tv = o.tv ? tacVu(o.tv) : timTv(xs[0]);
    const p = datPhieu(Object.assign({ kho }, o), o.loai === 'baoMat' ? 'BM' : 'TL', o.loai, nguoi, { nguon: ben && xs[0].tt === DUNG ? tenBen(ben) : K.tenKho(kho), dich: o.loai === 'baoMat' ? 'Báo mất' : 'Thanh lý', chungTuNguon: '', tacVu: tv ? tv.ma : '', ben, noiDung: `${o.loai === 'baoMat' ? 'Báo mất' : 'Thanh lý'} ${dong.map((d) => `${so(d.sl)} ${d.ten}${d.dsMa ? ` ${d.dsMa[0]}` : ''}`).join(', ')}`, dong, hoSoMat: { nguyenNhan: o.nguyenNhan, moTa: o.moTa.trim(), bienBan: o.bienBan, anh: o.anh || '', vanBan: o.vanBan || '', giaTt: null } });
    const r = K.guiDuyet(p.ma, nguoi); if (!r.ok) { K.luu(); return r; }
    khoaMa(p, true); p.dong.forEach((d) => doiPhan(d, d.sl, CHO_DUYET, p.ma)); N.capNhat(); return { ok: true, phieu: p };
  }
  // Phiếu báo mất hoặc thanh lý lập từ biên bản đã duyệt, ghi sổ ngay
  function tuBienBan(b) {
    const h = b.mh; const c = giuCua(h.giuId); if (!c || !(c.sl > 0)) return loi('Tài sản không còn đứng tên người giữ.');
    const x = docVat({ giuId: c.id, sl: b.dong[0].sl, caTv: true }); const loai = h.nguyenNhan === 'Mất' ? 'baoMat' : 'thanhLy'; const viec = loai === 'baoMat' ? 'Báo mất' : 'Thanh lý';
    const dong = [dongVat(x, { giuId: x.giuId, khongTon: true })]; const tv = timTv(x);
    const p = datPhieu({ kho: x.kho }, loai === 'baoMat' ? 'BM' : 'TL', loai, b.nguoiLap, { nguon: tenBen(x.ben), dich: viec, yeuCauNguon: b.ma, chungTuNguon: b.ma, tacVu: tv ? tv.ma : '', ben: x.ben, noiDung: `${viec} theo biên bản ${b.ma}`, dong, hoSoMat: { nguyenNhan: h.nguyenNhan, moTa: `Theo biên bản ${b.ma}`, bienBan: b.ma, anh: h.bangChung || '', vanBan: '', giaTt: null } });
    p.dong.forEach((d) => doiPhan(d, d.sl, CHO_DUYET, p.ma));
    const r = K.ghiSoNgay(p.ma, b.nguoiLap); if (!r.ok) { K.doc().phieu.splice(K.doc().phieu.indexOf(p), 1); return r; }
    N.capNhat(); return { ok: true, phieu: p };
  }
  const duocKeToan = (nguoi) => { const n = K.nguoi(nguoi); return !!n && n.vaiTro.includes('Kế toán') && n.trangThai === 'Đang dùng'; };
  function nhapGiaTt(ma, gia, nguoi) { const p = K.phieu(ma); if (!p || !p.hoSoMat) return loi('Không tìm thấy phiếu.'); if (!duocKeToan(nguoi)) return loi('Giá thị trường do Kế toán nhập.'); if (!(gia > 0)) return loi('Nhập giá thị trường lớn hơn 0.'); const cu = p.hoSoMat.giaTt; p.hoSoMat.giaTt = gia; K.ghiSu(p, nguoi, 'Kế toán nhập giá thị trường', p.trangThai, p.trangThai, `${cu ? tien(cu) + ' sang ' : ''}${tien(gia)}`); K.luu(); return { ok: true, phieu: p }; }
  const dsMat = (kho) => K.doc().phieu.filter((p) => ['baoMat', 'thanhLy'].includes(p.loai) && (!kho || p.kho === kho));
  const nghiaVu = (maPhieu) => ts().nghiaVu.find((x) => x.phieu === maPhieu) || null;
  const ttNghiaVu = (ds) => (!ds.length ? 'Không phát sinh' : ds.some((x) => x.tt === 'Còn mở') ? 'Còn mở' : 'Đã hoàn thành');
  function ghiTaiChinh(maPhieu, o, nguoi) {
    const x = nghiaVu(maPhieu); if (!x || x.tt !== 'Còn mở') return loi('Nghĩa vụ này đã xử lý xong.'); if (!duocKeToan(nguoi)) return loi('Chỉ Kế toán ghi được kết quả tài chính.'); const l = [];
    if (!['Bồi thường hoặc khấu trừ', 'Miễn trừ'].includes(o.kq)) l.push('Chọn kết quả.'); if (o.kq === 'Miễn trừ' && !String(o.bienBan || '').trim()) l.push('Miễn trừ phải có biên bản.'); if (!String(o.ghiChu || '').trim()) l.push('Nhập nội dung thống nhất với HRM.'); if (l.length) return loi(...l);
    Object.assign(x, { tt: 'Đã hoàn thành', kq: o.kq, ghiChu: o.ghiChu.trim(), bienBan: o.bienBan || '', nguoi: K.ten(nguoi), luc: bayGio() }); const p = K.phieu(maPhieu); K.ghiSu(p, nguoi, 'Hoàn thành nghĩa vụ tài chính', p.trangThai, p.trangThai, `${o.kq}. ${x.ghiChu}`); const v = tacVu(x.tacVu); if (v) ghiTv(v, nguoi, 'Hoàn thành phần tài chính', `${maPhieu}: ${chuan(o.kq)}`); hrm('Nghĩa vụ tài chính đã xong', maPhieu); K.luu(); return { ok: true, nghiaVu: x };
  }

  // ---------- Tác vụ thu hồi ----------
  const tacVu = (ma) => ts().tacVu.find((v) => v.ma === ma) || null;
  const ghiTv = (v, nguoi, viec, yKien) => v.log.push({ luc: bayGio(), nguoi: nguoi ? K.ten(nguoi) : 'Hệ thống Kho', viec, yKien: yKien || '' });
  const chuaTra = (d) => Math.max(0, d.sl - tong(d.phan, (x) => x.sl) - (d.boQua || 0));
  const quaHanTv = (v) => v.tt === 'Đang mở' && !!v.han && v.han < homNay();
  const ttTv = (v) => (quaHanTv(v) ? 'Quá hạn' : v.tt);
  function kqDong(d) { const r = {}; if (chuaTra(d)) r['Chưa trả'] = chuaTra(d); d.phan.forEach((x) => { r[x.kq] = (r[x.kq] || 0) + x.sl; }); if (d.boQua) r['Đóng, chưa thu'] = d.boQua; return r; }
  const kqTv = (v) => { const r = {}; v.dong.forEach((d) => { const k = kqDong(d); Object.keys(k).forEach((t) => { r[t] = (r[t] || 0) + k[t]; }); }); return r; };
  const nvTv = (v) => ts().nghiaVu.filter((x) => x.tacVu === v.ma);
  function xetDong(v) {
    const con = v.dong.some((d) => chuaTra(d) > 0 || d.phan.some((x) => !KQ_XONG.includes(x.kq)));
    if (con && v.tt === 'Đã đóng') { v.tt = 'Đang mở'; v.dongLuc = ''; ghiTv(v, '', 'Mở lại tác vụ', 'Có phần hiện vật cần xử lý lại.'); }
    if (!con && v.tt === 'Đang mở') { v.tt = 'Đã đóng'; v.dongLuc = bayGio(); ghiTv(v, '', 'Đóng tác vụ', v.dongTay ? 'Đóng phần chưa thu theo yêu cầu.' : 'Đã xử lý xong 100% hiện vật.'); hrm('Hoàn tất thu hồi', v.suKien || v.ma); const s = ts().suKien.find((x) => x.tacVu === v.ma); if (s) s.tt = 'Đã xong'; }
  }
  // Đổi kết quả của một phần tài sản trong tác vụ khi phiếu liên quan thay đổi
  function doiPhan(d, sl, kq, phieu, loMoi) {
    const ma = K.maCuaDong(d)[0]; const cu = d.lo;
    for (const v of ts().tacVu) for (const x of v.dong) {
      if (d.giuId && x.giu === d.giuId && chuaTra(x) >= sl && kq === CHO_DUYET) { x.phan.push({ kq, sl, phieu, tuGiu: true }); ghiTv(v, '', 'Báo mất, chờ duyệt', phieu); return v; }
      const y = x.phan.find((z) => !KQ_XONG.includes(z.kq) && (cu ? z.lo === cu : x.ma && x.ma === ma)); if (!y) continue;
      if (y.sl > sl) { y.sl -= sl; x.phan.push({ kq, sl, phieu, lo: loMoi || cu || '' }); } else Object.assign(y, { kq, phieu: phieu || y.phieu, lo: loMoi || cu || '' }); ghiTv(v, '', `Cập nhật: ${chuan(kq)}`, phieu); xetDong(v); return v;
    } return null;
  }
  const timTv = (x) => ts().tacVu.find((v) => v.tt === 'Đang mở' && v.dong.some((d) => (x.giuId && d.giu === x.giuId) || d.phan.some((z) => !KQ_XONG.includes(z.kq) && (x.lo ? z.lo === x.lo : x.ma && d.ma === x.ma)))) || null;
  function taoTacVu(o, nguoi) {
    const dong = o.dong.map((x) => { const c = giuCua(x.giuId); return { giu: c.id, ma: c.ma, sku: c.sku, sl: x.sl, phan: [], boQua: 0 }; });
    const d = new Date(); const goc = `TV-${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}-`; const so1 = ts().tacVu.filter((v) => v.ma.startsWith(goc)).reduce((m, v) => Math.max(m, Number(v.ma.slice(goc.length))), 0) + 1;
    const v = { ma: goc + String(so1).padStart(3, '0'), loai: o.loai, suKien: o.suKien || '', ben: o.ben, kho: o.kho, ngayHl: o.ngayHl || '', han: o.han, tt: 'Đang mở', dong, dot: [], log: [], tao: bayGio(), lyDo: o.lyDo || '' };
    ts().tacVu.unshift(v); ghiTv(v, nguoi, 'Tạo tác vụ', `${o.loai}. ${o.han ? `Hạn ${dmy(o.han)}` : 'Chưa đặt hạn'}.${o.lyDo ? ` ${o.lyDo}` : ''}`); hrm('Bắt đầu thu hồi', o.suKien || v.ma); return v;
  }
  function thuHoiChuDong(o, nguoi) {
    const q = duoc(nguoi, 'lap', o.kho); if (!q.ok) return q; const l = []; if (!o.dong.length) l.push('Chọn tài sản cần thu hồi.'); if (!o.han) l.push('Chọn hạn trả.'); l.push(...ngayGh(o.han)); if (!String(o.lyDo || '').trim()) l.push('Nhập lý do thu hồi.');
    o.dong.forEach((x) => { const c = giuCua(x.giuId); const con = c ? conGiu(c) : 0; if (!nguyenDuong(x.sl) || x.sl > con) l.push(`${c ? tenHang(c.sku) : 'Tài sản'}: thu hồi được tối đa ${so(con)}.`); }); if (l.length) return loi(...l);
    const v = taoTacVu(Object.assign({ loai: 'Chủ động', ben: giuCua(o.dong[0].giuId).ben }, o), nguoi); N.capNhat(); return { ok: true, tacVu: v };
  }
  // Nhân viên tự yêu cầu trả: tạo tác vụ thu hồi chưa có hạn, tài sản đang nằm trong tác vụ mở thì không tạo thêm
  function yeuCauTra(o, nguoi) {
    const l = []; const cua = cuaNguoi(nguoi, true); if (!o.dong.length) l.push('Chọn tài sản cần trả.'); if (!String(o.lyDo || '').trim()) l.push('Nhập lý do trả.');
    o.dong.forEach((x) => { const c = cua.find((y) => y.id === x.giuId); const con = c ? conGiu(c) : 0; if (!nguyenDuong(x.sl) || x.sl > con) l.push(`${c ? tenHang(c.sku) : 'Tài sản'}: yêu cầu trả được tối đa ${so(con)}.`); }); if (l.length) return loi(...l);
    const nhom = {}; o.dong.forEach((x) => { const c = cua.find((y) => y.id === x.giuId); (nhom[`${c.ben.loai}|${c.ben.ma}|${c.kho}`] = nhom[`${c.ben.loai}|${c.ben.ma}|${c.kho}`] || { c, dong: [] }).dong.push(x); });
    const ds = Object.values(nhom).map(({ c, dong }) => taoTacVu({ loai: 'Nhân viên yêu cầu trả', ben: c.ben, kho: c.kho, ngayHl: homNay(), han: '', lyDo: o.lyDo.trim(), dong }, nguoi));
    N.capNhat(); return { ok: true, tacVu: ds[0], ds };
  }
  // Quét khi thu hồi: đối chiếu mã với danh sách của tác vụ
  function timDongThu(v, chuoi) {
    const m = K.timMa(chuoi); if (!m) return { loi: `Mã ${chuoi} chưa có trong hệ thống.` };
    const j = v.dong.findIndex((d) => chuaTra(d) > 0 && (m.loai === 'PRD' ? !d.ma && d.sku === m.sku : d.ma === m.ma)); if (j >= 0) return { j, ma: m.ma };
    if (v.dong.some((d) => d.ma === m.ma)) return { loi: `Mã ${m.ma} đã xử lý ở đợt trước.` };
    const c = giuMo((x) => x.ma === m.ma)[0]; return { loi: `Mã ${m.ma} không thuộc tác vụ này. ${c ? `Người đang giữ: ${c.ten}.` : `Tài sản đang ${chuan(ttMa(m) || 'dùng mã chung')}.`}`, sai: true };
  }
  function ghiThuHoi(ma, dong, o, nguoi) {
    const v = tacVu(ma); if (!v || v.tt !== 'Đang mở') return loi('Tác vụ này đã đóng.'); const q = duoc(nguoi, 'xacNhan', v.kho); if (!q.ok) return q; const l = []; if (!dong.length) l.push('Chưa có tài sản nào được trả.'); const gom = {};
    dong.forEach((x) => { const d = v.dong[x.j]; gom[x.j] = (gom[x.j] || 0) + x.sl; if (!nguyenDuong(x.sl)) l.push(`${tenHang(d.sku)}: nhập số lượng trả.`); if (!TINH_TRANG.includes(x.tinhTrang)) l.push(`${d.ma || tenHang(d.sku)}: chọn tình trạng.`); }); Object.keys(gom).forEach((j) => { if (gom[j] > chuaTra(v.dong[j])) l.push(`${tenHang(v.dong[j].sku)}: chỉ còn ${so(chuaTra(v.dong[j]))} chưa trả.`); }); Object.keys(gom).forEach((j) => { const c = giuCua(v.dong[j].giu); const cho = phieuGiuPhan('giuId', c.id); if (cho.length && gom[j] > c.sl - tong(cho, (x) => x.sl)) l.push(`${v.dong[j].ma || tenHang(v.dong[j].sku)}: đang nằm trong ${cho.map((x) => x.ma).join(', ')}, xử lý phiếu đó trước.`); }); if (l.length) return loi(...new Set(l));
    const p = K.taoPhieu({ ma: K.soPhieuMoi('TH'), loai: 'thuHoi', kho: v.kho, mucDich: 'internal', nguoiLap: nguoi, tacVu: ma, ben: v.ben, nguon: tenBen(v.ben), dich: K.tenKho(v.kho), noiDung: `Thu hồi đợt ${v.dot.length + 1} theo ${ma}: ${dong.map((x) => `${so(x.sl)} ${tenHang(v.dong[x.j].sku)}`).join(', ')}`, lyDo: (o || {}).ghiChu || '', anh: (o || {}).anh || '',
      dong: dong.map((x) => { const d = v.dong[x.j]; const c = giuCua(d.giu); return dongMoi({ sku: d.sku, sl: x.sl, chu: c.chu, dsMa: d.ma ? [d.ma] : null, gia: giaTs(v.kho, d.sku, c.chu), cachLy: x.tinhTrang !== 'Tốt', giuId: c.id, j: x.j, tinhTrang: x.tinhTrang, ghiChu: x.ghiChu || '' }); }) });
    const r = K.ghiSoNgay(p.ma, nguoi); if (!r.ok) { K.doc().phieu.shift(); return r; }
    const honghan = p.dong.filter((d) => d.tinhTrang === 'Hỏng hẳn').map((d) => (d.dsMa ? { ma: d.dsMa[0] } : { lo: d.loMoi, sl: d.sl })); return { ok: true, phieu: p, tacVu: v, hongHan: honghan };
  }
  function suaHan(ma, han, lyDo, nguoi) { const v = tacVu(ma); const q = duoc(nguoi, 'lap', v.kho); if (!q.ok) return q; if (v.tt !== 'Đang mở') return loi('Tác vụ đã đóng.'); if (!han) return loi('Chọn hạn mới.'); if (han < homNay()) return loi('Hạn phải từ hôm nay trở đi.'); if (!String(lyDo || '').trim()) return loi('Nhập lý do.'); const cu = v.han; v.han = han; ghiTv(v, nguoi, 'Sửa hạn', `${dmy(cu)} sang ${dmy(han)}. ${lyDo.trim()}`); hrm('Đổi hạn thu hồi', v.suKien || ma); K.luu(); return { ok: true, tacVu: v }; }
  function dongTay(ma, lyDo, nguoi) {
    const v = tacVu(ma); const q = duoc(nguoi, 'lap', v.kho); if (!q.ok) return q; if (v.tt !== 'Đang mở') return loi('Tác vụ đã đóng.'); if (!String(lyDo || '').trim()) return loi('Nhập lý do.'); const con = tong(v.dong, chuaTra); if (!con) return loi('Không còn phần chưa thu. Xử lý xong tài sản chờ kiểm tra hoặc chờ duyệt thì tác vụ tự đóng.');
    v.dong.forEach((d) => { d.boQua = (d.boQua || 0) + chuaTra(d); }); v.dongTay = lyDo.trim(); ghiTv(v, nguoi, 'Đóng phần chưa thu', `${so(con)} tài sản vẫn đứng tên ${tenBen(v.ben)}. ${lyDo.trim()}`); const s = ts().suKien.find((x) => x.tacVu === ma); if (s && s.loai === 'Nghỉ việc') { const n = nv(s.nv); if (n) n.nghiViec = ''; } xetDong(v); N.capNhat(); return { ok: true, tacVu: v };
  }

  // ---------- Sự kiện HRM ----------
  function nhanSuKien(o) {
    const cu = ts().suKien.find((x) => x.ma === o.ma); if (cu) return { ok: true, lap: true, suKien: cu }; const n = nv(o.nv); if (!n) return loi('Nhân viên không có trong HRM.');
    const s = Object.assign({ tt: '', tacVu: '', luc: bayGio() }, o); ts().suKien.unshift(s); if (o.loai === 'Nghỉ việc') n.nghiViec = o.ngay; const ds = cuaNguoi(o.nv);
    if (!ds.length) { s.tt = 'Không có tài sản'; if (o.pbMoi) n.pb = o.pbMoi; hrm('Hoàn tất, không có tài sản phải thu', o.ma); } else if (o.loai === 'Thuyên chuyển') s.tt = 'Chờ rà soát'; else {
      const dong = ds.map((c) => ({ giuId: c.id, sl: Math.max(0, c.sl - tong(trongTv(c.id), (x) => x.sl)) })).filter((x) => x.sl > 0); if (dong.length) { s.tacVu = taoTacVu({ loai: 'Nghỉ việc', suKien: o.ma, ben: { loai: 'NV', ma: o.nv }, kho: ds[0].kho, ngayHl: o.ngay, han: o.ngay, dong }).ma; s.tt = 'Đang thu hồi'; } else s.tt = 'Đang xử lý ở phiếu khác';
    }
    N.capNhat(); return { ok: true, suKien: s };
  }
  function laySuKien() { const ds = ts().hrmCho.splice(0); ds.forEach(nhanSuKien); return ds.length; }
  // chon: [{ giuId, giu, doi, tra }] theo số lượng; chỉ phần phải trả sinh tác vụ
  function raSoat(ma, chon, nguoi) {
    const s = ts().suKien.find((x) => x.ma === ma); if (!s || s.tt !== 'Chờ rà soát') return loi('Sự kiện này đã rà soát.'); const l = []; const ds = cuaNguoi(s.nv); const q = duoc(nguoi, 'lap', (ds[0] || { kho: KHO0 }).kho); if (!q.ok) return q;
    ds.forEach((c) => { const x = chon.find((y) => y.giuId === c.id) || {}; const t = ['giu', 'doi', 'tra'].map((k) => Number(x[k] || 0)); if (t.some((n) => !Number.isInteger(n) || n < 0) || t[0] + t[1] + t[2] !== c.sl) l.push(`${tenHang(c.sku)}${c.ma ? ` ${c.ma}` : ''}: tổng ba cột phải bằng ${so(c.sl)}.`); if (t[2] > conGiu(c)) l.push(`${tenHang(c.sku)}: đang nằm trong ${vuongGiu(c).join(', ')}, chưa thu hồi được.`); }); if (l.length) return loi(...l);
    const n = nv(s.nv); n.pb = s.pbMoi; const tra = []; const mo = [];
    ds.forEach((c) => { const x = chon.find((y) => y.giuId === c.id); const doi = Number(x.doi || 0); if (Number(x.tra)) tra.push({ giuId: c.id, sl: Number(x.tra) }); if (doi) { if (doi === c.sl) c.donVi = s.pbMoi; else { c.sl -= doi; mo.push(Object.assign({}, c, { sl: doi, donVi: s.pbMoi })); } ghiHs(khoaCua(c), nguoi, 'Đổi đơn vị sử dụng', ma, `${so(doi)} sang ${tenPb(s.pbMoi)}, người giữ không đổi.`); } if (Number(x.giu)) ghiHs(khoaCua(c), nguoi, 'Giữ lại khi thuyên chuyển', ma, `${so(Number(x.giu))}, đơn vị sử dụng không đổi.`); });
    mo.forEach((c) => { delete c.id; moGiu(c); });
    if (tra.length) { s.tacVu = taoTacVu({ loai: 'Thuyên chuyển', suKien: ma, ben: { loai: 'NV', ma: s.nv }, kho: ds[0].kho, ngayHl: s.ngay, han: s.ngay, dong: tra }, nguoi).ma; s.tt = 'Đang thu hồi'; } else { s.tt = 'Không phải thu'; hrm('Hoàn tất, không có tài sản phải thu', ma); }
    s.raSoat = { nguoi: K.ten(nguoi), luc: bayGio() }; N.capNhat(); return { ok: true, suKien: s };
  }

  // ---------- Yêu cầu cấp phát ----------
  // Chức danh chưa khai định mức riêng thì theo mức văn phòng
  const DINH_MUC_VP = { 'SP-LAP01': 1, 'SP-MON24': 1, 'SP-GHE01': 1 };
  function dinhMuc(maNv, sku) { const n = nv(maNv); const m = n && (ts().dinhMuc[n.chucDanh] || DINH_MUC_VP)[sku]; return { muc: m == null ? null : m, dangGiu: tong(cuaNguoi(maNv).filter((c) => thayDuoc(c.sku, sku)), (c) => c.sl) }; }
  const loaiCapPhat = () => K.doc().skus.filter((s) => s.banChat === 'Vật lý' && s.status === 'Đang dùng' && !laTieuHao(s.sku) && (K.doc().ton.some((t) => t.sku === s.sku && t.mucDich === 'internal') || ts().hoSoSku.includes(s.sku)));
  function luuYeuCau(o, nguoi, gui) {
    const s = suaDuoc(o, 'ycCapPhat', nguoi); if (s.length) return loi(...s); const cu = o.tok && K.doc().phieu.find((p) => p.loai === 'ycCapPhat' && p.tok === o.tok && p.ma !== o.ma); if (cu) return { ok: true, phieu: cu, lap: true };
    const l = []; const n = nv(nguoi); if (!n) return loi('Bạn chưa có trong danh sách nhân viên HRM.'); const kho = o.kho || KHO0; const ben = o.cho === 'PB' ? { loai: 'PB', ma: n.pb, dd: o.dd } : { loai: 'NV', ma: nguoi }; l.push(...kiemBen(ben, kho)); if (!o.dong.length) l.push('Chưa chọn loại tài sản.'); const da = new Set();
    o.dong.forEach((d, i) => { if (!d.sku) l.push(`Dòng ${i + 1}: chọn loại tài sản.`); else if (da.has(d.sku)) l.push(`Dòng ${i + 1}: ${tenHang(d.sku)} bị lặp, gộp vào một dòng.`); da.add(d.sku); if (!nguyenDuong(d.sl)) l.push(`Dòng ${i + 1}: số lượng phải là số nguyên lớn hơn 0.`); }); if (!String(o.lyDo || '').trim()) l.push('Nhập lý do.'); if (!o.ngayCan) l.push('Chọn ngày cần.'); else if (o.ngayCan < homNay()) l.push('Ngày cần phải từ hôm nay trở đi.'); if (l.length) return loi(...l);
    const dong = o.dong.map((d) => dongMoi({ sku: d.sku, sl: d.sl, gia: giaTs(kho, d.sku), slDuyet: 0, giu: 0, daGiao: 0 }));
    const p = datPhieu(Object.assign({ kho }, o), 'YP', 'ycCapPhat', nguoi, { ben, nguon: K.tenKho(kho), dich: tenBen(ben), lyDoXin: o.lyDo.trim(), ngayCan: o.ngayCan, tok: o.tok || '', noiDung: `Xin cấp ${dong.map((d) => `${so(d.sl)} ${d.ten}`).join(', ')}`, dong });
    if (!gui) { K.luu(); return { ok: true, phieu: p }; } p.duyetTam = null; p.lyDoCapThem = vuotDm(p); return K.guiDuyet(p.ma, nguoi);
  }
  const vuotDm = (p) => { if (p.ben.loai !== 'NV') return ''; const v = p.dong.filter((d) => { const m = dinhMuc(p.ben.ma, d.sku); return m.muc != null && m.dangGiu + d.sl > m.muc; }); return v.length ? `Vượt định mức ${v.map((d) => d.ten).join(', ')}` : ''; };
  const slDuyetTam = (p, i) => (p.duyetTam && p.duyetTam[i] != null ? p.duyetTam[i] : p.dong[i].sl);
  function datSoDuyet(ma, i, n) { const p = yc(ma); if (!p) return; p.duyetTam = p.dong.map((_d, j) => (j === i ? n : slDuyetTam(p, j))); K.luu(); }
  const ycMo = (kho) => K.doc().phieu.filter((p) => p.loai === 'ycCapPhat' && (!kho || p.kho === kho) && ['Đã duyệt', 'Đang thực hiện'].includes(p.trangThai));
  const soYc = (p, i) => { const d = p.dong[i]; const g = dangGiao(p.ma, i); const con = Math.max(0, (d.slDuyet || 0) - (d.daGiao || 0)); return { sl: d.sl, duyet: d.slDuyet || 0, giu: (d.giu || 0) + g, cho: g, daCap: d.daGiao || 0, con, thieu: ['Đã duyệt', 'Đang thực hiện'].includes(p.trangThai) ? Math.max(0, con - g - (d.giu || 0)) : 0 }; };
  function xetYc(p) { if (!['Đã duyệt', 'Đang thực hiện'].includes(p.trangThai)) return; const da = tong(p.dong, (d) => d.daGiao || 0); const xong = p.dong.every((d) => (d.daGiao || 0) >= (d.slDuyet || 0)); const sau = xong ? 'Hoàn tất' : da ? 'Đang thực hiện' : p.trangThai; if (sau !== p.trangThai) { K.ghiSu(p, '', xong ? 'Cấp đủ' : 'Cấp từng phần', p.trangThai, sau, `Đã cấp ${so(da)}/${so(tong(p.dong, (d) => d.slDuyet || 0))}.`); p.trangThai = sau; if (xong) p.giuCho = false; hrm(xong ? 'Yêu cầu cấp phát hoàn tất' : 'Yêu cầu cấp phát đã cấp một phần', p.ma); } }
  // Hàng về sau được giữ cho yêu cầu duyệt trước
  function giuChoYc() {
    ycMo().sort((a, b) => String(a.duyetLuc).localeCompare(String(b.duyetLuc))).forEach((p) => { p.giuCho = true; p.dong.forEach((d, i) => { const can = conCap(p, i); const cu = d.giu || 0; const t = K.dongTon(p.kho, d.sku, 'internal', true); if (cu > can) { d.giu = can; t.giu = Math.max(0, t.giu - (cu - can)); } else { const lay = Math.min(can - cu, K.khaDung(t)); if (lay > 0) { d.giu = cu + lay; t.giu += lay; if (cu || p.daGiuLanDau) K.ghiSu(p, '', 'Giữ thêm tài sản', p.trangThai, p.trangThai, `${so(lay)} ${d.ten}`); } } }); p.daGiuLanDau = true; });
  }
  // Chuỗi duyệt: quản lý trực tiếp, HR, thêm Ban Giám đốc khi từ ngưỡng hoặc vượt định mức
  const QL = 'Quản lý trực tiếp';
  function chuoiDuyet(st, p) {
    const c = K.cauHinhCho(st, 'ycCapPhat', p.kho) || { nguong: K.NGUONG_GOC, han: 2 };
    const daDung = [p.nguoiLap];
    const chon = (vai, uuTien) => {
      const hop = (n) => n && n.trangThai === 'Đang dùng' && n.vaiTro.includes(vai) && n.kho.includes(p.kho) && !daDung.includes(n.ma);
      const x = [K.nguoi(uuTien)].find(hop) || st.nguoiDung.find(hop);
      const uq = !x && c.uyQuyen && !daDung.includes(c.uyQuyen) ? c.uyQuyen : '';
      const ma = x ? x.ma : uq; daDung.push(ma);
      return Object.assign({ vai, nguoi: ma }, uq ? { uyQuyen: true } : {});
    };
    const lyDoCap = [];
    if (p.giaTri >= c.nguong) lyDoCap.push(`Giá trị ${tien(p.giaTri)} từ ngưỡng ${tien(c.nguong)} trở lên`);
    if (p.lyDoCapThem) lyDoCap.push(p.lyDoCapThem);
    const chuoi = [chon(QL, (nv(p.nguoiLap) || {}).quanLy), chon('HR', c.nguoiDuyet1)];
    if (lyDoCap.length) chuoi.push(chon('Ban Giám đốc', c.nguoiDuyetCuoi));
    return { nguong: c.nguong, han: c.han, chuoi, soCap: chuoi.length, nguoi1: chuoi[0].nguoi, nguoiCuoi: chuoi[chuoi.length - 1].nguoi, lyDoCap };
  }
  // Gán vai duyệt cấp phát cho dữ liệu mẫu và dữ liệu đã lưu trước khi có chuỗi duyệt
  function boSungVaiDuyet() {
    const st = K.doc(); let doi = false;
    const them = (ma, vai) => { const n = K.nguoi(ma); if (!n) return; if (!n.vaiTro.includes(vai)) { n.vaiTro.push(vai); doi = true; if (!n.kho.includes(KHO0)) n.kho.push(KHO0); } };
    if (!K.nguoi('NV-0030')) { st.nguoiDung.push({ ma: 'NV-0030', ten: 'Nguyễn Thị Hoa', vaiTro: ['HR'], kho: [KHO0], donVi: [CT], mucDich: null, mucDuyet: null, giaVon: false, trangThai: 'Đang dùng' }); doi = true; }
    ts().nhanVien.forEach((x) => { if (x.quanLy && !x.quanLy.startsWith('DL-')) them(x.quanLy, QL); });
    them('NV-0003', 'Ban Giám đốc');
    const coVai = (ma, vai) => ((K.nguoi(ma) || {}).vaiTro || []).includes(vai);
    st.cauHinhDuyet.filter((c) => c.loai === 'ycCapPhat').forEach((c) => { if (!coVai(c.nguoiDuyet1, 'HR')) { c.nguoiDuyet1 = 'NV-0030'; doi = true; } if (!coVai(c.nguoiDuyetCuoi, 'Ban Giám đốc')) { c.nguoiDuyetCuoi = 'NV-0003'; doi = true; } });
    st.phieu.filter((p) => p.loai === 'ycCapPhat' && p.trangThai === 'Chờ duyệt' && p.ben && p.chinhSach && !(p.chinhSach.chuoi && p.chinhSach.chuoi.every((s) => s.nguoi))).forEach((p) => { p.lyDoCapThem = vuotDm(p); p.duyet = []; p.chinhSach = chuoiDuyet(st, p); doi = true; });
    if (doi) K.luu();
  }
  K.datRieng('ycCapPhat', {
    lapChinhSach: chuoiDuyet,
    truocDuyet(p) { const l = []; p.dong.forEach((d, i) => { const n = slDuyetTam(p, i); if (!Number.isInteger(n) || n < 0 || n > d.sl) l.push(`${d.ten}: số duyệt từ 0 đến ${so(d.sl)}.`); }); if (!l.length && !p.dong.some((_d, i) => slDuyetTam(p, i) > 0)) l.push('Không duyệt loại nào thì chọn Từ chối và nhập lý do.'); return l; },
    sauDuyet(p) { p.dong.forEach((d, i) => { d.slDuyet = slDuyetTam(p, i); }); p.duyetLuc = bayGio(); hrm('Yêu cầu cấp phát đã duyệt', p.ma); return 'Đã duyệt'; },
    coTheHuy(p) { if (['Nháp', 'Chờ duyệt', 'Từ chối', 'Đã duyệt'].includes(p.trangThai)) return { ok: true, rieng: true }; if (p.trangThai === 'Đang thực hiện') return { ok: true, rieng: true, motPhan: true, con: tong(p.dong, (d) => Math.max(0, d.slDuyet - (d.daGiao || 0))) }; return { ok: false, loi: p.trangThai === 'Hoàn tất' ? 'Đã nhận đủ nên không hủy được. Không dùng nữa thì làm thủ tục thu hồi.' : `Yêu cầu đã ở trạng thái ${chuan(p.trangThai)}.` }; },
    huy(p, nguoi, lyDo) {
      const q = K.duocHuy(p, nguoi); if (!q.ok) return { ok: false, loi: q.loi }; K.doc().phieu.filter((x) => x.loai === 'banGiao' && x.yeuCauNguon === p.ma && (DANG_CHO.includes(x.trangThai) || x.trangThai === 'Bản nháp')).forEach((x) => { const t = x.trangThai; x.trangThai = 'Đã hủy'; x.choNhan = ''; x.giuCho = false; khoaMa(x, false); K.ghiSu(x, '', 'Hủy', t, 'Đã hủy', `Yêu cầu ${p.ma} đã hủy phần chưa nhận.`); });
      const truoc = p.trangThai; const da = tong(p.dong, (d) => d.daGiao || 0); p.giuCho = false; if (da) { const bo = tong(p.dong, (d) => d.slDuyet - (d.daGiao || 0)); p.dong.forEach((d) => { d.slDuyet = d.daGiao || 0; d.giu = 0; }); p.trangThai = 'Hoàn tất'; K.ghiSu(p, nguoi, 'Hủy phần chưa nhận', truoc, 'Hoàn tất', `${lyDo} Đã nhận ${so(da)}, hủy ${so(bo)}.`); } else { p.dong.forEach((d) => { d.giu = 0; }); p.trangThai = 'Đã hủy'; K.ghiSu(p, nguoi, 'Hủy', truoc, 'Đã hủy', lyDo); }
      hrm('Yêu cầu cấp phát đã hủy', p.ma); N.capNhat(); return { ok: true, phieu: p };
    }
  });
  K.datRieng('banGiao', { sauDuyet(p) { p.choNhan = 'moi'; return 'Chờ duyệt'; }, khongDao: 'Giao nhầm người thì lập phiếu điều chuyển hoặc thu hồi rồi bàn giao lại.' });
  K.datRieng('xuatVatTu', { sauDuyet(p) { p.choNhan = 'giao'; p.choGiao = true; return 'Chờ duyệt'; } });
  K.datRieng('dieuChuyenTs', { khongDao: 'Chuyển nhầm người thì lập phiếu điều chuyển ngược lại.' });
  K.datRieng('thuHoi', { khongDao: 'Ghi nhầm khi thu hồi thì lập phiếu bàn giao lại hoặc chuyển tài sản sang cần kiểm tra.' });
  K.datRieng('guiSua', { khongDao: 'Ghi kết quả kiểm định để kết thúc lần sửa này.' });
  K.datRieng('kiemTraTs', { khongDao: 'Ghi kết quả kiểm tra mới cho tài sản, không đảo phiếu.' });

  // ---------- Chuyển đổi mục đích ----------
  const DK_HUONG = { 'sale>gift': ['Còn khả dụng', 'Được phép dùng làm quà tặng'], 'sale>internal': ['Còn khả dụng', 'Phù hợp nhu cầu nội bộ'], 'gift>sale': ['Còn khả dụng', 'Có quyền kinh doanh mặt hàng này'], 'gift>internal': ['Còn khả dụng', 'Phù hợp nhu cầu nội bộ'], 'internal>sale': ['Đã thu hồi về kho', 'Đạt chất lượng để bán', 'Đã xử lý giá trị'], 'internal>gift': ['Đã thu hồi về kho', 'Được phép dùng làm quà tặng', 'Đã xử lý giá trị'] };
  const mdCua = (ten) => Object.keys(K.MUC_DICH).find((k) => K.MUC_DICH[k] === ten) || '';
  const daBanGiao = (khoa) => { const h = hoSo(khoa); return !!h && h.log.some((x) => x.viec === 'Bàn giao'); };
  const theoChiec = (sku, md) => N.laChiec(sku, md);
  function chanMa(ma, o) {
    const m = K.timMa(ma); if (!m) return `Mã ${ma} chưa có trong hệ thống.`; if (m.loai === 'ENT') return `${m.ma} là quyền phần mềm, không chuyển mục đích.`; if (m.loai === 'PRD') return '';
    if (m.kho !== o.kho) return `${m.ma} đang ở ${K.tenKho(m.kho)}.`; if (m.trangThai === 'Đang vận chuyển') return `${m.ma} đang vận chuyển.`; if (m.mucDich !== o.tu) return `${m.ma} thuộc ${chuan(K.MUC_DICH[m.mucDich])}, phiếu chuyển từ ${chuan(K.MUC_DICH[o.tu])}.`;
    if (m.trangThai === DUNG) return `${m.ma} đang sử dụng${m.nguoiGiu ? ` bởi ${m.nguoiGiu}` : ''}. Thu hồi về kho trước.`; if (m.trangThai !== KHO) return `${m.ma} ${/^Đang/.test(m.trangThai) ? '' : 'đang ở trạng thái '}${chuan(m.trangThai)}.`; if (m.hieuLuc !== 'Đang hiệu lực') return `${m.ma} ${chuan(m.hieuLuc)}.`; if (m.giuCho) return `${m.ma} đang giữ cho ${m.giuCho}.`; if (cap1(o.kho) && K.chuCua(m) === CT) return `${m.ma} là hàng của công ty, kho cấp 1 không chuyển mục đích. Trả về kho cấp 0 trước.`; return '';
  }
  function kiemChuyen(o, nguoi) {
    const l = []; const q = K.kiemQuyen(nguoi, { thaoTac: 'lap', nghiepVu: 'chuyenMucDich', kho: o.kho }); if (!q.ok) l.push(...q.loi); if (cap1(o.kho) && !(K.doc().quyenKhoCap1[o.kho] || {}).chuyenMucDich) l.push(`${K.tenKho(o.kho)} chưa được bật quyền chuyển mục đích.`);
    if (!o.tu || !o.den) l.push('Chọn mục đích nguồn và đích.'); else if (o.tu === o.den) l.push('Mục đích đích phải khác mục đích nguồn.'); else if (cap1(o.kho)) [o.tu, o.den].filter((m) => m !== 'sale' && !(K.doc().quyenKhoCap1[o.kho] || {})[m]).forEach((m) => l.push(`${K.tenKho(o.kho)} chưa được bật quyền ${chuan(K.MUC_DICH[m])}.`));
    if (!String(o.lyDo || '').trim()) l.push('Nhập lý do chuyển.'); if (!o.dong.length) l.push('Chưa có dòng hàng.'); const da = new Set(); const daSku = new Set(); const chu = cap1(o.kho) ? chuRieng(o.kho) : CT;
    const dong = o.dong.map((d) => {
      const r = []; if (!d.sku) return ['Chọn mặt hàng.']; if (K.laPhanMem(d.sku)) return ['Quyền phần mềm không chuyển mục đích.']; if (daSku.has(d.sku)) r.push('Mặt hàng bị lặp, gộp vào một dòng.'); daSku.add(d.sku); if (!nguyenDuong(d.sl)) r.push('Số lượng phải là số nguyên lớn hơn 0.');
      const t = K.dongTon(o.kho, d.sku, o.tu, false, chu); const kd = K.khaDung(t); (d.dsMa || []).forEach((m) => { if (da.has(m)) r.push(`Mã ${m} đã có trong phiếu.`); da.add(m); const x = chanMa(m, o); if (x) r.push(x); }); if ((d.dsMa || []).length > d.sl) r.push(`Đã chọn ${so(d.dsMa.length)} mã, nhiều hơn số lượng.`);
      if (d.sl > kd) { const cl = t.cachLy || 0; const dg = o.tu === 'internal' ? tong(giuMo((c) => c.kho === o.kho && c.sku === d.sku && c.chu === chu), (c) => c.sl) : 0; const ky = cap1(o.kho) ? K.dongTon(o.kho, d.sku, o.tu, false, CT).ton : 0; r.push(`Khả dụng ${so(kd)}, cần ${so(d.sl)}.${t.giu ? ` Đang giữ chỗ ${so(t.giu)}.` : ''}${cl ? ` ${o.tu === 'internal' ? 'Cần kiểm tra hoặc đang sửa' : 'Cách ly'} ${so(cl)}.` : ''}${dg ? ` Đang sử dụng ${so(dg)}, thu hồi về kho trước.` : ''}${ky ? ` ${so(ky)} là hàng của công ty, không chuyển được ở kho cấp 1.` : ''}`); } return r;
    }); return { l, dong, chu };
  }
  function chonMaCon(o, d, chu) { const co = new Set(d.dsMa || []); const ra = (d.dsMa || []).slice(); if (theoChiec(d.sku, o.tu)) K.doc().maVach.forEach((m) => { if (ra.length < d.sl && m.loai === 'UNT' && m.sku === d.sku && !co.has(m.ma) && K.chuCua(m) === chu && !chanMa(m.ma, o)) ra.push(m.ma); }); return ra; }
  const canDinhGia = (o, d) => o.tu === 'internal' && o.den !== 'internal' && ((d.dsMa || []).length ? d.dsMa.some(daBanGiao) : daBanGiao(khoaChung(o.kho, d.sku, d.chu)));
  function luuChuyen(o, nguoi, gui) {
    const s = suaDuoc(o, 'chuyenMucDich', nguoi); if (s.length) return loi(...s); const k = kiemChuyen(o, nguoi); if (gui) { const l = gopLoi(k, o.dong); if (l.length) return loi(...l); } else if (!o.tu || !o.den || o.tu === o.den) return loi('Chọn mục đích nguồn và đích.');
    const dong = o.dong.filter((d) => d.sku && d.sl > 0).map((d) => { const x = dongMoi({ sku: d.sku, sl: d.sl, chu: k.chu, gia: giaTs(o.kho, d.sku, k.chu), dsMa: chonMaCon(o, d, k.chu) }); if (!x.dsMa.length) x.dsMa = null; x.mucDich = o.tu; x.canDinhGia = canDinhGia(o, x); return x; }); if (!dong.length) return loi('Chưa có dòng hàng.');
    const p = datPhieu(o, 'CD', 'chuyenMucDich', nguoi, { mucDich: o.tu, nguon: K.MUC_DICH[o.tu], dich: K.MUC_DICH[o.den], lyDo: (o.lyDo || '').trim(), noiDung: `Chuyển ${dong.map((d) => `${so(d.sl)} ${d.ten}`).join(', ')} từ ${chuan(K.MUC_DICH[o.tu])} sang ${chuan(K.MUC_DICH[o.den])}`, dong, saoTu: o.saoTu || '' }); p.dinhGia = null; p.choDinhGia = false;
    if (!gui) { K.luu(); return { ok: true, phieu: p }; } if (dong.some((d) => d.canDinhGia)) { p.choDinhGia = true; K.ghiSu(p, nguoi, 'Gửi Kế toán định giá lại', 'Bản nháp', 'Bản nháp', 'Có tài sản đã từng bàn giao.'); K.luu(); return { ok: true, phieu: p, choDinhGia: true }; } return K.guiDuyet(p.ma, nguoi);
  }
  const dsDinhGia = () => K.doc().phieu.filter((p) => p.loai === 'chuyenMucDich' && p.choDinhGia && p.trangThai === 'Bản nháp');
  function dinhGia(ma, o, nguoi) {
    const p = K.phieu(ma); if (!p || !p.choDinhGia) return loi('Phiếu này không chờ định giá.'); if (!duocKeToan(nguoi)) return loi('Giá trị mới do Kế toán nhập.'); const l = []; p.dong.forEach((d, i) => { if (d.canDinhGia && !(o.gia[i] >= 0 && o.gia[i] !== '' && o.gia[i] != null)) l.push(`${d.ten}: nhập giá trị mới.`); }); if (!String(o.bienBan || '').trim()) l.push('Đính kèm biên bản định giá hoặc căn cứ chính sách kế toán.'); if (l.length) return loi(...l);
    const lk = kiemChuyen(oChuyen(p), p.nguoiLap); const lx = gopLoi(lk, p.dong); if (lx.length) return loi('Hàng trên phiếu đã đổi, người lập cần sửa lại phiếu.', ...lx);
    p.dong.forEach((d, i) => { if (d.canDinhGia) { d.giaCu = d.gia; d.gia = Number(o.gia[i]); } }); p.giaTri = tong(p.dong, (d) => d.sl * d.gia); p.dinhGia = { nguoi: K.ten(nguoi), luc: bayGio(), bienBan: o.bienBan, canCu: o.canCu || '' }; p.choDinhGia = false; K.ghiSu(p, nguoi, 'Định giá lại', 'Bản nháp', 'Bản nháp', p.dong.filter((d) => d.canDinhGia).map((d) => `${d.ten}: ${tien(d.giaCu)} sang ${tien(d.gia)}`).join('. ')); return K.guiDuyet(ma, p.nguoiLap);
  }
  const oChuyen = (p) => ({ ma: p.ma, kho: p.kho, tu: mdCua(p.nguon), den: mdCua(p.dich), lyDo: p.lyDo || p.noiDung, dong: p.dong.map((d) => ({ sku: d.sku, sl: d.sl, dsMa: (d.dsMa || []).slice() })) });
  const saoChepChuyen = (ma) => { const p = K.phieu(ma); const o = oChuyen(p); o.ma = ''; o.saoTu = ma; o.dong.forEach((d) => { d.dsMa = d.dsMa.filter((m) => !chanMa(m, o)); }); return o; };
  const dsChuyen = (kho) => K.doc().phieu.filter((p) => p.kho === kho && (p.loai === 'chuyenMucDich' || (p.loai === 'dao' && (K.phieu(p.goc) || {}).loai === 'chuyenMucDich')));
  K.datRieng('chuyenMucDich', {
    kiemGhiSo(p) { const tu = mdCua(p.nguon); return p.dong.flatMap((d) => K.maCuaDong(d).map((m) => chanMa(m, { kho: p.kho, tu, boQuaChu: true })).filter(Boolean)); },
    chungTuSau(p) { const den = mdCua(p.dich); const ds = new Set(); const ma = p.dong.flatMap((d) => K.maCuaDong(d)); const sku = p.dong.map((d) => d.sku); K.doc().phieu.forEach((x) => { if (x.ma === p.ma || x.goc === p.ma || K.laYeuCau(x) || ['Từ chối', 'Đã hủy'].includes(x.trangThai)) return; if (x.dong.some((d) => K.maCuaDong(d).some((m) => ma.includes(m)) && String(x.ngayLap) > String(p.ngayGhiSo))) ds.add(x.ma); else if (x.kho === p.kho && String(x.ngayGhiSo || x.ngayLap) > String(p.ngayGhiSo) && K.tacDong(x).some((y) => y.sl < 0 && y.mucDich === den && sku.includes(y.sku))) ds.add(x.ma); }); return [...ds].slice(0, 5); }
  });
  const CHUNG_TU_MAT = { kiemGhiSo(p) { if (p.loai === 'dao') return []; return p.dong.flatMap((d) => (d.giuId && (giuCua(d.giuId) || { sl: 0 }).sl < d.sl ? [`${d.ten} không còn đứng tên người giữ.`] : [])); } }; K.datRieng('baoMat', CHUNG_TU_MAT); K.datRieng('thanhLy', CHUNG_TU_MAT);

  // ---------- Khi phiếu đổi trạng thái ----------
  function khiGhiSo(p) {
    const g = p.loai === 'dao' ? K.phieu(p.goc) : null; const nguoi = p.nguoiLap;
    p.dong.forEach((d) => {
      const ds = K.maCuaDong(d).filter((m) => (K.timMa(m) || {}).loai === 'UNT'); const khoa = ds.length ? '' : khoaChung(p.kho, d.sku, K.chuCua(d)); const ghi = (viec, nd) => (ds.length ? ds : [khoa]).forEach((k) => ghiHs(k, nguoi, viec, p.ma, nd)); const n = Math.abs(d.sl); const sl1 = ds.length ? '' : `${so(n)}. `;
      if (p.loai === 'banGiao' && p.ben) {
        const o = { sku: d.sku, kho: p.kho, chu: K.chuCua(d), ben: p.ben, phieu: p.ma, yc: yc(p.yeuCauNguon) ? p.yeuCauNguon : '', han: p.han || '' }; if (ds.length) ds.forEach((m) => { moGiu(Object.assign({ ma: m, sl: 1 }, o)); const h = hoSo(m); if (h) { h.benCuoi = p.ben; h.suaXong = null; } }); else moGiu(Object.assign({ sl: n }, o)); ghi('Bàn giao', `${sl1}Người nhận: ${tenBen(p.ben)}.${o.yc ? ` Yêu cầu ${o.yc}.` : ''}`); const y = yc(p.yeuCauNguon); if (y) y.dong[d.i].daGiao = (y.dong[d.i].daGiao || 0) + n;
      } else if (p.loai === 'dieuChuyenTs') { const c = giuCua(d.giuId); giamGiu(c.id, n, p.ma); moGiu({ ma: c.ma, sku: c.sku, kho: c.kho, chu: c.chu, sl: n, ben: p.ben, phieu: p.ma, yc: c.yc, han: '' }); ds.forEach((m) => { if (hoSo(m)) hoSo(m).benCuoi = p.ben; }); ghi('Điều chuyển người giữ', `${sl1}${tenBen(p.benCu)} sang ${tenBen(p.ben)}.`); ts().tacVu.filter((v) => v.tt === 'Đang mở').forEach((v) => v.dong.filter((x) => x.giu === d.giuId).forEach((x) => { const du = Math.min(chuaTra(x), Math.max(0, chuaTra(x) - c.sl)); if (du > 0) { x.boQua = (x.boQua || 0) + du; ghiTv(v, nguoi, 'Tài sản đã chuyển người giữ', `${p.ma}, ${so(du)} ${tenHang(x.sku)} sang ${tenBen(p.ben)}.`); xetDong(v); } })); } else if (p.loai === 'thuHoi' && d.giuId) {
        giamGiu(d.giuId, n, p.ma); const sau = d.tinhTrang === 'Tốt' ? KHO : d.tinhTrang === 'Hỏng, cần sửa' ? SUA : KT; ds.forEach((m) => { K.timMa(m).trangThai = sau; const h = hoSo(m); if (h) { h.tinhTrang = d.tinhTrang; h.benCuoi = p.ben; } }); if (!ds.length && sau !== KHO) d.loMoi = themLo({ kho: p.kho, sku: d.sku, chu: K.chuCua(d), tt: sau, sl: n, lyDo: d.ghiChu || d.tinhTrang, ben: p.ben }).id; ghi('Thu hồi', `${sl1}Từ ${tenBen(p.ben)}, tình trạng ${chuan(d.tinhTrang)}.`);
        const v = tacVu(p.tacVu); if (v) { v.dong[d.j].phan.push({ kq: KQ[d.tinhTrang], sl: n, phieu: p.ma, lo: d.loMoi || '' }); }
      } else if (p.loai === 'guiSua' && p.sua) { if (d.giuId) { giamGiu(d.giuId, n, p.ma); if (!ds.length) d.lo = themLo({ kho: p.kho, sku: d.sku, chu: K.chuCua(d), tt: SUA, sl: n, lyDo: p.sua.noiDung, ben: p.sua.benCu }).id; } else if (d.lo) { const cu = d.lo; const l = tachLo(d.lo, n, SUA); doiPhan({ lo: cu }, n, 'Chuyển sửa chữa', p.ma, l.id); d.lo = l.id; } else doiPhan(d, n, 'Chuyển sửa chữa', p.ma); ds.forEach((m) => { K.timMa(m).trangThai = SUA; if (hoSo(m)) hoSo(m).tinhTrang = 'Hỏng, cần sửa'; }); ghi('Gửi sửa', `${sl1}${p.sua.noiDung} Nơi sửa: ${p.sua.noiSua}.`); } else if (p.viec) {
        const w = p.viec; ds.forEach((m) => { K.timMa(m).trangThai = w.sau; const h = hoSo(m); if (h) { h.tinhTrang = w.sau === KHO ? 'Tốt' : w.sau === KT ? 'Chưa rõ' : 'Hỏng, cần sửa'; h.suaXong = w.kieu === 'suaXong' ? w.benCu : h.suaXong; } });
        if (!ds.length) { if (w.kieu === 'baoHong') themLo({ kho: p.kho, sku: d.sku, chu: K.chuCua(d), tt: KT, sl: n, lyDo: w.lyDo }); else if (d.lo) { const cu = d.lo; const l = tachLo(d.lo, n, w.sau === KHO ? KT : w.sau); if (w.kieu === 'ketQua') doiPhan({ lo: cu }, n, w.sau === KHO ? 'Đã nhập kho' : 'Chuyển sửa chữa', p.ma, l.id); if (w.sau === KHO) l.sl = 0; } } else if (w.kieu === 'ketQua') doiPhan(d, n, w.sau === KHO ? 'Đã nhập kho' : 'Chuyển sửa chữa', p.ma);
        ghi({ baoHong: 'Chuyển cần kiểm tra', ketQua: 'Kết quả kiểm tra', suaXong: 'Đạt kiểm định sau sửa' }[w.kieu], `${sl1}${w.sau === KHO ? 'Tốt, về Trong kho.' : w.sau === SUA ? 'Hỏng, chuyển sửa chữa.' : ''}${w.lyDo ? ` ${w.lyDo}` : ''}`.trim());
      } else if (['baoMat', 'thanhLy'].includes(p.loai) && p.hoSoMat) {
        if (d.giuId) giamGiu(d.giuId, n, p.ma); else if (d.lo) { const l = lo(d.lo); if (l) l.sl = Math.max(0, l.sl - n); } ghi(p.loai === 'baoMat' ? 'Báo mất' : 'Thanh lý', `${sl1}${p.hoSoMat.nguyenNhan}. ${p.hoSoMat.moTa}`); ds.forEach((m) => { Object.assign(K.timMa(m), { trangThai: HET, giuCho: '', nguoiGiu: '' }); if (hoSo(m)) dongHs(m, p.loai === 'baoMat' ? 'Mất' : 'Thanh lý'); }); if (!ds.length && hoSo(khoa)) hoSo(khoa).mat = (hoSo(khoa).mat || 0) + n;
        ts().tacVu.forEach((v) => v.dong.forEach((x) => x.phan.filter((z) => z.phieu === p.ma && z.kq === CHO_DUYET).forEach((z) => { z.kq = HET; })));
      } else if (g && ['baoMat', 'thanhLy'].includes(g.loai) && g.hoSoMat) {
        ds.forEach((m) => { K.timMa(m).trangThai = d.giuId ? DUNG : KT; const h = hoSo(m); if (h) { h.hieuLuc = 'Đang hoạt động'; h.lyDoDong = ''; } }); if (!ds.length && hoSo(khoa)) { hoSo(khoa).mat = Math.max(0, (hoSo(khoa).mat || 0) - n); if (!d.giuId) themLo({ kho: p.kho, sku: d.sku, chu: K.chuCua(d), tt: KT, sl: n, lyDo: `Đảo ${g.ma}` }); } if (d.giuId) { const c = giuCua(d.giuId); c.sl += n; c.den = ''; ds.forEach((m) => { K.timMa(m).nguoiGiu = c.ten; }); } ghi('Đảo phiếu', `${g.ma}. ${p.lyDo}`); ts().nghiaVu = ts().nghiaVu.filter((x) => !(x.phieu === g.ma && x.tt === 'Còn mở')); ts().tacVu.forEach((v) => { v.dong.forEach((x) => { x.phan = x.phan.filter((z) => { if (z.phieu !== g.ma) return true; if (!z.tuGiu) z.kq = KT; return !z.tuGiu; }); }); xetDong(v); });
      } else if (p.loai === 'chuyenMucDich' || (g && g.loai === 'chuyenMucDich')) (ds.length ? ds : [khoa]).filter(hoSo).forEach((k) => ghiHs(k, nguoi, g ? 'Đảo chuyển mục đích' : 'Chuyển mục đích', p.ma, `${sl1}${p.nguon} sang ${chuan(p.dich)}.${d.giaCu != null ? ` Giá trị ${tien(d.giaCu)} sang ${tien(d.gia)}.` : ''}`));
    });
    if (p.loai === 'banGiao') { const y = yc(p.yeuCauNguon); if (y) xetYc(y); } if (p.tacVu && tacVu(p.tacVu)) { const v = tacVu(p.tacVu); if (p.loai === 'thuHoi') { v.dot.push(p.ma); ghiTv(v, nguoi, `Ghi nhận trả đợt ${v.dot.length}`, p.noiDung); hrm('Tiến độ thu hồi', v.suKien || v.ma); } }
    if (['baoMat', 'thanhLy'].includes(p.loai) && p.hoSoMat && p.ben && !nghiaVu(p.ma)) { ts().nghiaVu.unshift({ phieu: p.ma, tacVu: p.tacVu || '', ben: p.ben, tt: 'Còn mở', kq: '', ghiChu: '', bienBan: '', tao: bayGio() }); hrm('Hiện vật đã xử lý, tài chính còn mở', p.ma); }
    ts().tacVu.filter((v) => v.dong.some((x) => x.phan.some((z) => z.phieu === p.ma))).forEach(xetDong); if (['banGiao', 'dieuChuyenTs', 'thuHoi', 'guiSua'].includes(p.loai)) hrm('Cập nhật danh sách tài sản đang giữ', p.ma);
  }
  N.themTheoPhieu((su, p) => {
    if (!ts()) return; if (su === 'ghiSo') khiGhiSo(p);
    if (['tuChoi', 'huy'].includes(su)) { p.choNhan = ''; p.choGiao = false; p.choDinhGia = false; if ((p.mucDich === 'internal')) khoaMa(p, false); if (p.hoSoMat) ts().tacVu.forEach((v) => { let doi = false; v.dong.forEach((x) => { x.phan = x.phan.filter((z) => { if (z.phieu !== p.ma || z.kq !== CHO_DUYET) return true; doi = true; if (z.tuGiu) return false; z.kq = KT; return true; }); }); if (doi) ghiTv(v, '', su === 'huy' ? 'Hủy phiếu mất / thanh lý' : 'Phiếu mất / thanh lý bị từ chối', p.ma); }); }
    if (p.loai === 'ycCapPhat' && su === 'tuChoi') hrm('Yêu cầu cấp phát bị từ chối', p.ma);
  });
  function hetHan() {
    const gom = {}; giuMo((c) => c.han && c.han <= homNay()).forEach((c) => { const sl = conGiu(c); if (!sl) return; const k = `${c.ben.loai}|${c.ben.ma}|${c.kho}|${c.han}`; (gom[k] = gom[k] || { c, dong: [] }).dong.push({ giuId: c.id, sl }); });
    Object.values(gom).forEach(({ c, dong }) => taoTacVu({ loai: 'Hết hạn trả', ben: c.ben, kho: c.kho, ngayHl: c.han, han: c.han, dong }));
  }
  const thongBaoNv = (ma) => choToi(ma).map((p) => ({ ma: p.ma, tin: p.choNhan === 'cu' ? `Cần bạn duyệt bàn giao đi: ${p.noiDung}` : `Chờ bạn xác nhận: ${p.noiDung}` })).concat(ts().tacVu.filter((v) => v.tt === 'Đang mở' && nguoiCuaBen(v.ben) === ma && v.dong.some(chuaTra)).map((v) => ({ ma: v.ma, do: quaHanTv(v), tin: `${quaHanTv(v) ? 'Quá hạn trả' : 'Cần trả'} ${so(tong(v.dong, chuaTra))} tài sản${v.han ? ` trước ngày ${dmy(v.han)}` : ''}.` })));
  const dem = (kho) => { const v = ts().tacVu.filter((x) => x.kho === kho && x.tt === 'Đang mở'); return { tacVu: v.length, quaHan: v.filter(quaHanTv).length, raSoat: ts().suKien.filter((s) => s.tt === 'Chờ rà soát').length, yc: ycMo(kho).filter((p) => p.dong.some((_d, i) => conCap(p, i) > 0)).length, kiemTra: demTt(kho)[KT] }; };

  // ---------- Định mức cấp phát và tài sản dùng thay (DEC-15) ----------
  const duocKhaiDinhMuc = (nguoi) => ((K.nguoi(nguoi) || {}).vaiTro || []).some((v) => v === 'Hành chính' || v === 'Quản trị');
  const dsChucDanh = () => [...new Set(ts().nhanVien.map((x) => x.chucDanh))];
  const skuDinhMuc = () => [...new Set(ts().hoSoSku)];
  const mucCua = (chucDanh) => ({ muc: ts().dinhMuc[chucDanh] || DINH_MUC_VP, macDinh: !ts().dinhMuc[chucDanh] });
  const moTaMuc = (o) => Object.keys(o).map((s) => `${tenHang(s)}: ${o[s]}`).join(', ') || 'Chưa có';
  function luuDinhMuc(chucDanh, o, nguoi) {
    if (!duocKhaiDinhMuc(nguoi)) return loi('Chỉ Hành chính hoặc Quản trị khai được định mức.');
    if (!dsChucDanh().includes(chucDanh)) return loi('Chọn vị trí.');
    if (Object.values(o).some((v) => !(Number.isInteger(v) && v >= 0))) return loi('Định mức là số nguyên từ 0 trở lên.');
    const truoc = moTaMuc(mucCua(chucDanh).muc); ts().dinhMuc[chucDanh] = o;
    K.ghiNhatKy(nguoi, 'Đổi định mức cấp phát', chucDanh, truoc, moTaMuc(o)); K.luu(); return { ok: true };
  }
  function themThayThe(a, b, nguoi) {
    if (!duocKhaiDinhMuc(nguoi)) return loi('Chỉ Hành chính hoặc Quản trị khai được tài sản dùng thay.');
    if (!a || !b || a === b) return loi('Chọn hai loại tài sản khác nhau.');
    if (K.sku(a).group !== K.sku(b).group) return loi('Hai loại phải cùng nhóm tài sản.');
    if (ts().thayThe.some((x) => x.includes(a) && x.includes(b))) return loi('Cặp này đã khai rồi.');
    ts().thayThe.push([a, b]); K.ghiNhatKy(nguoi, 'Khai tài sản dùng thay', `${tenHang(a)}, ${tenHang(b)}`, '', 'Đã khai'); K.luu(); return { ok: true };
  }
  function boThayThe(i, nguoi) {
    if (!duocKhaiDinhMuc(nguoi)) return loi('Chỉ Hành chính hoặc Quản trị khai được tài sản dùng thay.');
    const x = ts().thayThe[i]; if (!x) return loi('Không tìm thấy cặp dùng thay.');
    ts().thayThe.splice(i, 1); K.ghiNhatKy(nguoi, 'Bỏ tài sản dùng thay', x.map(tenHang).join(', '), 'Đã khai', 'Đã bỏ'); K.luu(); return { ok: true };
  }

  function viec() { if (!ts()) nangDuLieu(nx()); boSungVaiDuyet(); hetHan(); giuChoYc(); }
  // ---------- Dữ liệu mẫu và nâng dữ liệu cũ ----------
  function nangDuLieu(n) {
    const st = K.doc(); const MB = KHO_MB; const HC = 'NV-0021'; const TK = 'NV-0011'; const truoc = (ng) => new Date(Date.now() - ng * 86400000).toISOString();
    n.taiSan = { tiep: 1, cachQl: { 'SP-GIAY': 'tieuHao', 'SP-MUC': 'tieuHao' }, hoSo: {}, giu: [], lo: [], tacVu: [], suKien: [], hrmCho: [], hrm: [], nghiaVu: [], hoSoSku: ['SP-LAP01', 'SP-LAP02', 'SP-MON24', 'SP-GHE01', 'SP-TAINGHE'], thayThe: [['SP-LAP01', 'SP-LAP02']],
      phongBan: [['PB-IT', 'Phòng IT & Hạ tầng'], ['PB-TK', 'Phòng Triển khai'], ['PB-KD', 'Phòng Kinh doanh'], ['PB-HC', 'Phòng Hành chính'], ['PB-KT', 'Phòng Kế toán'], ['PB-KHO', 'Bộ phận Kho'], ['PB-BGD', 'Ban giám đốc'], ['PB-MB', 'Văn phòng ĐL Miền Bắc', 'ĐL Miền Bắc']].map(([ma, ten, donVi]) => ({ ma, ten, donVi: donVi || CT })),
      diaDiem: [{ ma: 'DD-HOP1', ten: 'Phòng họp tầng 5' }, { ma: 'DD-LETAN', ten: 'Quầy lễ tân' }],
      nhanVien: [['NV-0102', 'Lê Hoàng Nam', 'PB-IT', 'Kỹ sư', 'NV-0018'], ['NV-0018', 'Nguyễn Đức Anh', 'PB-IT', 'Trưởng phòng', 'NV-0005'], ['NV-0110', 'Trần Thị Mai', 'PB-TK', 'Trưởng phòng', 'NV-0005'], ['NV-0120', 'Phạm Thu Trang', 'PB-KD', 'Nhân viên kinh doanh', 'NV-0060'], ['NV-0125', 'Vũ Minh Khoa', 'PB-IT', 'Kỹ sư', 'NV-0018'], ['NV-0131', 'Đỗ Quang Huy', 'PB-TK', 'Kỹ sư', 'NV-0110'], ['NV-0140', 'Ngô Thanh Vân', 'PB-KD', 'Nhân viên kinh doanh', 'NV-0060'], ['NV-0060', 'Bùi Khánh Linh', 'PB-KD', 'Trưởng nhóm', 'NV-0005'], ['NV-0021', 'Lê Thu Hà', 'PB-HC', 'Nhân viên hành chính', 'NV-0005'], ['NV-0011', 'Nguyễn Thị Lan', 'PB-KHO', 'Thủ kho', 'NV-0005'], ['NV-0012', 'Phạm Quốc Bảo', 'PB-KHO', 'Thủ kho', 'NV-0005'], ['NV-0007', 'Đặng Thu Hương', 'PB-KT', 'Kế toán', 'NV-0005'], ['NV-0005', 'Trần Văn Minh', 'PB-BGD', 'Quản lý', 'NV-0003'], ['NV-0003', 'Vũ Thanh Bình', 'PB-BGD', 'Giám đốc', ''], ['DL-MB01-02', 'Đỗ Hải Yến', 'PB-MB', 'Thủ kho', ''], ['DL-MB01-05', 'Ngô Văn Tài', 'PB-MB', 'Nhân viên kinh doanh', 'DL-MB01-02']].map(([ma, ten, p, chucDanh, quanLy]) => ({ ma, ten, pb: p, chucDanh, quanLy, nghiViec: '' })),
      dinhMuc: { 'Kỹ sư': { 'SP-LAP01': 1, 'SP-MON24': 2, 'SP-GHE01': 1, 'SP-TAINGHE': 2 }, 'Trưởng phòng': { 'SP-LAP01': 1, 'SP-MON24': 1, 'SP-GHE01': 1 }, 'Nhân viên kinh doanh': { 'SP-LAP01': 1, 'SP-MON24': 1, 'SP-TAINGHE': 1 } } };
    const T = n.taiSan;
    ['dieuChuyenTs', 'kiemTraTs'].forEach((loai) => { if (!st.cauHinhDuyet.some((c) => c.loai === loai)) st.cauHinhDuyet.push({ loai, kho: '*', cach: 'khiXacNhan', nguong: K.NGUONG_GOC, nguoiDuyet1: 'NV-0005', nguoiDuyetCuoi: 'NV-0003', han: 2 }); });
    T.nhanVien.forEach((x) => { if (!K.nguoi(x.ma)) st.nguoiDung.push({ ma: x.ma, ten: x.ten, vaiTro: ['Nhân viên'], kho: [x.pb === 'PB-MB' ? MB : KHO0], donVi: [(pb(x.pb) || {}).donVi || CT], mucDich: null, mucDuyet: null, giaVon: false, trangThai: 'Đang dùng' }); });
    boSungVaiDuyet(); // phải có người duyệt trước khi dựng yêu cầu cấp phát mẫu
    [['nhomHang', 'Văn phòng phẩm'], ['donViTinh', 'Thùng'], ['donViTinh', 'Hộp'], ['nhaCungCap', 'HP Việt Nam'], ['nhaCungCap', 'Văn phòng phẩm Hồng Hà']].forEach(([k, ten]) => { if (!st[k].some((x) => x.ten === ten)) st[k].push({ ten, trangThai: 'Đang dùng' }); });
    [['SP-LAP01', 'Core i5-1345U, RAM 16GB, SSD 512GB, 14 inch'], ['SP-MON24', '24 inch, 1920 x 1200, USB-C'], ['SP-GHE01', 'Lưới, tựa đầu, tay chỉnh 4 chiều']].forEach(([s, x]) => { if (K.sku(s) && !K.sku(s).thongSo) K.sku(s).thongSo = x; });
    [['SP-LAP02', 'Laptop HP ProBook 440', 'Thiết bị văn phòng', 'Máy', 'Theo từng chiếc', 'ProBook 440 G11', 'HP Việt Nam', 18900000, 3, 36], ['SP-TAINGHE', 'Tai nghe Jabra Evolve2', 'Phụ kiện máy tính', 'Chiếc', 'Theo số lượng', 'Evolve2 40', 'Công ty TNHH VnTech', 1650000, 40, 12], ['SP-GIAY', 'Giấy in A4 Double A', 'Văn phòng phẩm', 'Thùng', 'Theo số lượng', '80gsm', 'Văn phòng phẩm Hồng Hà', 385000, 34, 0], ['SP-MUC', 'Hộp mực in HP 76A', 'Văn phòng phẩm', 'Hộp', 'Theo số lượng', 'CF276A', 'HP Việt Nam', 1950000, 24, 0]].forEach(([sku, name, group, uom, method, model, ncc, gia, ton, warranty]) => {
      if (K.sku(sku)) return; st.skus.push({ sku, name, group, uom, banChat: 'Vật lý', method, model, ncc, crm: [], coGiaoDich: true, status: 'Đang dùng', needSerial: method === 'Theo từng chiếc', warranty }); K.dongTon(KHO0, sku, 'internal', true).ton = ton; st.khos.forEach((k) => { n.giaVon[`${k.ma}|${sku}|${CT}`] = gia; }); if (method === 'Theo số lượng') K.sinhMa('PRD', sku, 1, { soLanIn: 1 });
    });
    // Mã đang ở trạng thái cách ly của tài sản nội bộ là hàng chờ kiểm tra
    st.maVach.filter((m) => m.loai === 'UNT' && m.mucDich === 'internal' && m.trangThai === 'Cách ly').forEach((m) => { m.trangThai = KT; });
    const datLai = () => { N.tinhLaiGiu(); N.dongBoMa(); dongBoHoSo(); }; datLai();
    // Chạy qua đúng quy tắc rồi lùi ngày
    const lui = (p, ng) => { const v = truoc(ng); const s = truoc(ng - 0.2); ['ngayLap', 'guiLuc', 'ngayGhiSo', 'nhanLuc'].forEach((k) => { if (p[k]) p[k] = k === 'ngayLap' ? v : s; }); p.lichSu.forEach((x, i) => { x.luc = truoc(ng - i * 0.04); }); p.duyet.forEach((x, i) => { x.luc = truoc(ng - 0.08 * (i + 1)); }); n.but.filter((x) => x.ct === p.ma).forEach((x) => { x.luc = s; }); T.giu.filter((c) => c.phieu === p.ma).forEach((c) => { c.tu = s; }); Object.values(T.hoSo).forEach((h) => h.log.filter((x) => x.ct === p.ma).forEach((x) => { x.luc = s; })); T.hrm.filter((x) => x.ma === p.ma).forEach((x) => { x.luc = s; }); return p; };
    const xong = (r, ten) => { if (!r || !r.ok) { if (global.KHO_KIEM) global.KHO_KIEM.push(`${ten}: ${JSON.stringify(r && r.loi)}`); return null; } return r.phieu || r.tacVu || r; };
    const duyet = (p) => { for (let i = 0; i < 3 && p && p.chinhSach && ['Chờ duyệt', 'Đã xác nhận'].includes(p.trangThai) && !p.choNhan; i++) xong(K.duyetPhieu(p.ma, K.nguoiDuyetHienTai(p)), `duyệt ${p.ma}`); return p; };
    const giuRieng = new Set(st.phieu.flatMap((p) => p.dong.flatMap((d) => (d.mucDich === 'internal' || p.mucDich === 'internal' ? K.maCuaDong(d) : [])))); const daDung = (m) => giuRieng.has(m.ma) || /^UNT0000(50|60)/.test(m.ma);
    const laMa = (sku, sl) => { let ds = N.maTrongKho({ sku, kho: KHO0, mucDich: 'internal', chu: CT }).filter((m) => m.trangThai === KHO && !m.giuCho); const it = ds.filter((m) => !daDung(m)); if (it.length >= sl) ds = it; return ds.slice(0, sl).map((m) => m.ma); };
    const N1 = (ma) => ({ loai: 'NV', ma }); const dg = (sku, sl, ds) => ({ sku, sl, chu: CT, dsMa: ds || (laRieng(sku) ? laMa(sku, sl) : null) });
    const nhap = (sku, sl) => { K.dongTon(KHO0, sku, 'internal', true).ton += sl; datLai(); };
    const giao = (ng, ben, dong, o) => { const p = xong(luuBanGiao(Object.assign({ kho: KHO0, ben, dong }, o), HC, true), 'bàn giao'); if (!p) return null; duyet(p); if (!(o || {}).cho) xong(xacNhan(p.ma, nguoiCuaBen(ben), true), 'nhận'); lui(p, ng); datLai(); return p; };
    const cuaMa = (ma, sku) => cuaNguoi(ma, true).find((c) => c.sku === sku);

    // Phiếu có từ trước khi có sổ người giữ
    const m0 = K.timMa('UNT00005012'); const coMoi = m0 && m0.trangThai === DUNG;
    const bg = K.phieu('BG-202612-031'); if (bg && !bg.ben) { bg.ben = { loai: 'PB', ma: 'PB-TK', dd: 'NV-0110' }; bg.dich = tenBen(bg.ben); bg.dong.forEach((d) => { d.dsMa = K.maCuaDong(d).slice(); d.ma = ''; d.tinhTrang = 'Tốt'; }); if (DANG_CHO.includes(bg.trangThai)) khoaMa(bg, true); if (bg.trangThai === 'Đã ghi sổ') bg.dong.forEach((d) => d.dsMa.forEach((m) => moGiu({ ma: m, sku: d.sku, kho: KHO0, sl: 1, ben: bg.ben, phieu: bg.ma, tu: bg.ngayGhiSo }))); }
    const tl = K.phieu('TL-202612-004'); if (tl && !tl.hoSoMat && ['Chờ duyệt', 'Đã xác nhận'].includes(tl.trangThai)) { const d = tl.dong[0]; const [m] = laMa('SP-MON24', 1); if (m) { Object.assign(d, { dsMa: [m], cachLy: true, mucDich: 'internal' }); const t = K.dongTon(KHO0, 'SP-MON24', 'internal', true); t.cachLy = (t.cachLy || 0) + 1; Object.assign(K.timMa(m), { trangThai: KT, giuCho: tl.ma }); Object.assign(hoSo(m), { tinhTrang: 'Hỏng hẳn' }); ghiHs(m, TK, 'Chuyển cần kiểm tra', '', 'Hỏng tấm nền.', truoc(6)); tl.giuCho = false; tl.hoSoMat = { nguyenNhan: 'Hỏng do sử dụng lâu', moTa: 'Hỏng tấm nền, chi phí sửa cao hơn giá trị còn lại.', bienBan: 'BB_kiem_tra_TL-12.pdf', anh: 'man_hinh_soc.jpg', vanBan: '', giaTt: null }; } }
    st.phieu.filter((p) => p.loai === 'ycCapPhat' && !p.ben).forEach((p) => { p.ben = N1(nv(p.nguoiLap) ? p.nguoiLap : 'NV-0102'); p.dich = tenBen(p.ben); p.lyDoXin = p.lyDo || 'Làm việc với hai màn hình khi giám sát hệ thống.'; p.ngayCan = ngayTinh(4); p.dong.forEach((d) => { Object.assign(d, { slDuyet: ['Đã duyệt', 'Đang thực hiện', 'Hoàn tất'].includes(p.trangThai) ? d.sl : 0, giu: 0, daGiao: p.trangThai === 'Hoàn tất' ? d.sl : 0, chu: CT, mucDich: 'internal' }); }); if (p.trangThai === 'Đã duyệt') p.duyetLuc = bayGio(); });
    const xv = K.phieu('XV-202612-007'); if (xv && xv.trangThai === 'Đã phê duyệt') { xv.trangThai = 'Đã hủy'; xv.loiGhiSo = []; K.ghiSu(xv, '', 'Hủy', 'Đã phê duyệt', 'Đã hủy', 'USB Token là hàng bán, không xuất như vật tư tiêu hao. Lập phiếu chuyển mục đích nếu cần dùng nội bộ.'); }

    if (coMoi) {
      nhap('SP-LAP01', 5); nhap('SP-MON24', 2); nhap('SP-GHE01', 1);
      m0.trangThai = KHO; m0.nguoiGiu = ''; datLai();
      giao(26, N1('NV-0102'), [dg('SP-LAP01', 1, ['UNT00005012']), dg('SP-MON24', 1)]); giao(25, { loai: 'PB', ma: 'PB-IT', dd: 'NV-0018' }, [dg('SP-TAINGHE', 6)]); giao(24, N1('NV-0110'), [dg('SP-LAP01', 1), dg('SP-TAINGHE', 1)]); giao(23, N1('NV-0120'), [dg('SP-LAP01', 1), dg('SP-MON24', 1), dg('SP-TAINGHE', 1)]);
      giao(22, N1('NV-0125'), [dg('SP-LAP01', 1), dg('SP-GHE01', 1), dg('SP-TAINGHE', 3)]); giao(21, N1('NV-0131'), [dg('SP-LAP01', 1), dg('SP-MON24', 1)]); giao(20, N1('NV-0018'), [dg('SP-LAP01', 1)]);
      const muon = giao(18, { loai: 'PB', ma: 'PB-TK', dd: 'NV-0110' }, [dg('SP-TAINGHE', 2)]); if (muon) { muon.han = ngayTinh(-1); T.giu.filter((c) => c.phieu === muon.ma).forEach((c) => { c.han = muon.han; }); }
      // Báo mất đã duyệt, phần tiền còn mở
      let c = cuaMa('NV-0110', 'SP-TAINGHE'); let p = c && xong(luuMat({ loai: 'baoMat', vat: [{ giuId: c.id, sl: 1 }], nguyenNhan: 'Làm mất', moTa: 'Để quên trên xe khách khi đi triển khai tại Hải Phòng.', bienBan: 'BB_mat_tai_nghe.pdf', vanBan: 'Giay_xac_nhan_NV-0110.pdf' }, HC), 'báo mất'); if (p) { xong(nhapGiaTt(p.ma, 1500000, 'NV-0007'), 'giá'); duyet(p); lui(p, 14); }
      // Nghỉ việc: trả một đợt, còn laptop và tai nghe
      nhanSuKien({ ma: 'HRM-NV-2612-014', loai: 'Nghỉ việc', nv: 'NV-0120', ngay: ngayTinh(-3) }); let v = T.tacVu[0]; if (v && v.dong.length) { const j = v.dong.findIndex((d) => d.sku === 'SP-MON24'); const r = xong(ghiThuHoi(v.ma, [{ j, sl: 1, tinhTrang: 'Tốt' }], { ghiChu: 'Trả trước màn hình.' }, TK), 'thu hồi'); if (r) lui(r, 4); datLai(); const ct = cuaMa('NV-0120', 'SP-TAINGHE'); p = ct && xong(luuMat({ loai: 'baoMat', vat: [{ giuId: ct.id, sl: 1 }], nguyenNhan: 'Sơ suất', moTa: 'Nhân viên báo thất lạc khi chuyển chỗ ngồi.', bienBan: 'BB_that_lac_NV-0120.pdf' }, HC), 'báo mất'); if (p) lui(p, 2); v.tao = truoc(12); v.log.forEach((x, i) => { x.luc = truoc(i ? 5 - i : 12); }); }
      nhanSuKien({ ma: 'HRM-TC-2612-006', loai: 'Thuyên chuyển', nv: 'NV-0125', ngay: ngayTinh(5), pbMoi: 'PB-TK' });
      T.hrmCho = [{ ma: 'HRM-NV-2612-014', loai: 'Nghỉ việc', nv: 'NV-0120', ngay: ngayTinh(-3) }, { ma: 'HRM-NV-2612-019', loai: 'Nghỉ việc', nv: 'NV-0131', ngay: ngayTinh(10) }, { ma: 'HRM-NV-2612-020', loai: 'Nghỉ việc', nv: 'NV-0140', ngay: ngayTinh(10) }];
      // Sửa chữa và kiểm tra
      c = cuaMa('NV-0018', 'SP-LAP01'); p = c && xong(guiSua({ giuId: c.id, sl: 1 }, { noiDung: 'Pin phồng, bàn phím kẹt phím.', noiSua: 'Trung tâm bảo hành Dell Hà Nội', chiPhi: 1800000, ngayXong: ngayTinh(4) }, TK), 'gửi sửa'); if (p) lui(p, 5); datLai();
      const [g1] = laMa('SP-GHE01', 1); p = g1 && xong(baoHong({ ma: g1 }, 'Trục nâng bị tụt.', TK), 'báo hỏng'); if (p) lui(p, 3); datLai(); p = xong(baoHong({ khoa: khoaChung(KHO0, 'SP-TAINGHE', CT), sl: 2 }, 'Rè một bên tai.', TK), 'báo hỏng'); if (p) lui(p, 3); datLai();
      // Yêu cầu cấp phát
      const ycm = (ng, nguoi, dong, o) => { const x = xong(luuYeuCau(Object.assign({ cho: 'NV', dong, ngayCan: ngayTinh(3) }, o), nguoi, true), 'yêu cầu'); if (!x) return null; duyet(x); lui(x, ng); x.duyetLuc = truoc(ng - 0.5); N.tinhLaiGiu(); giuChoYc(); return x; };
      p = ycm(9, 'NV-0018', [{ sku: 'SP-LAP02', sl: 5 }], { cho: 'PB', dd: 'NV-0018', lyDo: 'Trang bị cho 5 kỹ sư mới vào tháng 1.' }); if (p) { const x = giao(7, p.ben, [Object.assign(dg('SP-LAP02', 1), { i: 0 })], { yc: p.ma }); if (x) lui(x, 7); }
      p = ycm(4, 'NV-0102', [{ sku: 'SP-TAINGHE', sl: 1 }], { lyDo: 'Họp trực tuyến với khách hàng.' }); if (p) giao(1, p.ben, [Object.assign(dg('SP-TAINGHE', 1), { i: 0 })], { yc: p.ma, cho: true });
      ycm(2, 'NV-0110', [{ sku: 'SP-GHE01', sl: 2 }], { cho: 'PB', dd: 'NV-0110', lyDo: 'Bổ sung chỗ ngồi cho nhân sự dự án.' });
      // Điều chuyển đang chờ người giữ cũ
      c = cuaMa('NV-0102', 'SP-MON24'); p = c && xong(luuDieuChuyen({ kho: KHO0, ben: N1('NV-0125'), dong: [{ giuId: c.id, sl: 1 }], lyDo: 'Chia lại thiết bị trong phòng.' }, HC, true), 'điều chuyển'); if (p) lui(p, 1);
      // Vật tư tiêu hao
      p = xong(luuVatTu({ kho: KHO0, noiNhan: 'Phòng Kế toán', dong: [{ sku: 'SP-GIAY', sl: 4 }] }, TK, true), 'vật tư'); if (p) lui(p, 6); datLai(); p = xong(luuVatTu({ kho: KHO0, noiNhan: 'Phòng Hành chính', lyDo: 'Mực in dùng cho quý 1.', dong: [{ sku: 'SP-MUC', sl: 16 }] }, TK, true), 'vật tư'); if (p) lui(p, 1); datLai();
      // Chuyển đổi mục đích
      K.dongTon(KHO0, 'SP-CHUOT', 'gift', true).ton += 5; N.tinhLaiGiu(); p = xong(luuChuyen({ kho: KHO0, tu: 'gift', den: 'internal', lyDo: 'Phòng Triển khai cần chuột cho máy trình chiếu.', dong: [{ sku: 'SP-CHUOT', sl: 5 }] }, TK, true), 'chuyển'); if (p) { duyet(p); lui(p, 8); } datLai();
      const tra = Object.values(T.hoSo).find((h) => h.sku === 'SP-MON24' && h.log.some((x) => x.viec === 'Thu hồi') && (K.timMa(h.ma) || {}).trangThai === KHO); p = tra && xong(luuChuyen({ kho: KHO0, tu: 'internal', den: 'gift', lyDo: 'Tặng khách hàng tại hội nghị cuối năm.', dong: [{ sku: 'SP-MON24', sl: 1, dsMa: [tra.ma] }] }, TK, true), 'chuyển'); if (p) lui(p, 1);
      T.hrm.sort((a, b) => (a.luc < b.luc ? 1 : -1)); const loi1 = T.hrm.find((x) => x.viec === 'Tiến độ thu hồi'); if (loi1) loi1.tt = 'Lỗi';
    }
    st.maVach.filter((m) => m.loai === 'UNT' && m.mucDich === 'internal' && m.trangThai === DUNG && !giuMo((x) => x.ma === m.ma).length).forEach((m) => { const x = (/\(([^)]+)\)$/.exec(m.nguoiGiu) || [])[1]; moGiu({ ma: m.ma, sku: m.sku, kho: m.kho, chu: K.chuCua(m), sl: 1, ben: nv(x) ? N1(x) : { loai: 'PB', ma: 'PB-TK', dd: 'NV-0110' } }); });
  }
  N.themViec(viec); N.themViecSau(() => { if (ts()) dongBoHoSo(); });
  if (!nx().taiSan) N.capNhat();
  global.KhoTS = {
    moGiu, giamGiu, ghiHs, tuBienBan,
    TT, TINH_TRANG, NGUYEN_NHAN, KT, SUA, HET, KHO, DUNG, CHO_DUYET, DK_HUONG, TEN_CACH, KQ_XONG, ts, nv, pb, dd, tenNv, tenPb, tenBen, nguoiCuaBen, cungBen, kiemBen, dmy, homNay,
    laRieng, laTieuHao, cachQl, doiCachQl, hoSo, maChung, giuMo, giuCua, cuaNguoi, conGiu, vuongGiu, loCua, lo, conLo, dsTaiSan, taiSan, demTt, giaTs, duoc, khaDungTs, khoaChung, ttMa,
    kiemMaGiao, mienDuyet, kiemBanGiao, luuBanGiao, luuDieuChuyen, nguoiCho, choToi, nhanCho, xacNhan, dsVatTu, luuVatTu, giaoVatTu, nguongVatTu, docVat, baoHong, ghiKetQua, guiSua, suaMo, dsSua, nhanSauSua,
    luuMat, nhapGiaTt, dsMat, nghiaVu, ttNghiaVu, ghiTaiChinh, duocKeToan, tacVu, chuaTra, quaHanTv, ttTv, kqDong, kqTv, nvTv, thuHoiChuDong, timDongThu, ghiThuHoi, suaHan, dongTay, nhanSuKien, laySuKien, raSoat, guiLaiHrm,
    yeuCauTra, conGiu, dinhMuc, duocKhaiDinhMuc, dsChucDanh, skuDinhMuc, mucCua, luuDinhMuc, themThayThe, boThayThe, loaiCapPhat, luuYeuCau, vuotDm, slDuyetTam, datSoDuyet, ycMo, soYc, conCap, thayDuoc, yc, mdCua, daBanGiao, theoChiec, chanMa, kiemChuyen, luuChuyen, dsDinhGia, dinhGia, oChuyen, saoChepChuyen, dsChuyen, canDinhGia, thongBaoNv, dem
  };
})(typeof window !== 'undefined' ? window : globalThis);
