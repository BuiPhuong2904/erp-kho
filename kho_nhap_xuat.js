/* =====================================================================
   KHO - TỒN, NHẬP KHO, ĐƠN BÁN, QUÀ TẶNG, QUYỀN LỢI SỐ
   Dữ liệu mẫu và quy tắc theo BRD-KHO-02, 03, 04, 12. Không đụng tới giao diện
   (xem kho_nhap_xuat_gd.js). Lưu chung với kho_chung.js, trong mục nx.
   ===================================================================== */
(function (global) {
  'use strict';
  const K = global.KhoChung;
  const CT = K.CONG_TY;
  const { so, tien, chuan, KHO0, KHO_MB } = K;
  const bayGio = () => new Date().toISOString();
  const truoc = (ngay) => new Date(Date.now() - ngay * 86400000).toISOString();
  const nguyenDuong = (n) => Number.isInteger(n) && n > 0;
  const tong = (ds, f) => ds.reduce((s, x) => s + f(x), 0);
  const tenHang = (ma) => (K.sku(ma) || {}).name || ma;
  const laChiec = (ma, md) => K.loaiMaCua(ma, md) === 'UNT';
  const cap1 = (kho) => (K.kho(kho) || {}).cap === 1;
  const chuRieng = (kho) => (cap1(kho) ? K.kho(kho).donVi : CT);
  function thuKho(kho) {
    const ds = K.doc().nguoiDung.filter((n) => n.trangThai === 'Đang dùng' && n.vaiTro.includes('Thủ kho') && n.kho.includes(kho));
    return (ds[0] || {}).ma || 'NV-0011';
  }
  const loi = (...ds) => ({ ok: false, loi: ds });

  function nx() { const st = K.doc(); if (!st.nx) taoMau(st); return st.nx; }

  // ---------- Cấp hàng, trả hàng: số lượng của yêu cầu và đợt giao ----------
  // Đợt giao nằm ngay trên phiếu xuất điều chuyển (p.dot). Mọi số của yêu cầu cộng lại từ các đợt.
  const laYcHang = (p) => ['ycCapHang', 'ycTraHang'].includes(p.loai);
  const dsNgoaiLe = () => nx().ngoaiLe || [];
  const conDuong = (x) => Math.max(0, x.sl - (x.tot || 0) - (x.hong || 0) - (x.mat || 0) - (x.ve || 0));
  const dotDaXuat = () => K.doc().phieu.filter((p) => p.dot && p.trangThai === 'Đã ghi sổ');
  function soDong(p, i) {
    const x = p.dong[i]; const ds = K.doc().phieu.filter((d) => d.dot && d.dot.yc === p.ma); const dong = (tt) => ds.filter((d) => d.trangThai === tt).flatMap((d) => d.dong.filter((y) => y.i === i)); const xuat = dong('Đã ghi sổ');
    const r = {
      sl: x.sl, duyet: x.slDuyet || 0, huy: x.slHuy || 0, tuChoi: x.slTuChoi || 0, giu: x.giu || 0,
      xuat: tong(xuat, (y) => y.sl - (y.ve || 0)), tot: tong(xuat, (y) => y.tot || 0), hong: tong(xuat, (y) => y.hong || 0), mat: tong(xuat, (y) => y.mat || 0), duong: tong(xuat, conDuong),
      soan: tong(dong('Bản nháp'), (y) => y.sl), hongMo: tong(dsNgoaiLe().filter((e) => e.yc === p.ma && e.i === i && e.loai === 'Hỏng' && e.tt === 'Mở'), (e) => e.sl)
    };
    r.cho = Math.max(0, r.sl - r.duyet - r.huy - r.tuChoi);
    r.con = p.loai === 'ycTraHang' ? r.giu : Math.max(0, r.duyet - r.tot - r.duong);
    r.canGiu = p.loai === 'ycTraHang' ? r.giu : Math.max(0, r.con - r.hongMo);
    r.huyDuoc = Math.max(0, r.canGiu - r.soan);
    return r;
  }
  function dsDangVe() {
    return nx().dangVe.concat(dotDaXuat().flatMap((p) => p.dong.filter((x) => conDuong(x) > 0).map((x) => ({ kho: p.dot.khoNhan, sku: x.sku, mucDich: x.mucDich || p.mucDich, sl: conDuong(x), ct: p.ma, tu: K.kho(p.kho).cap === 0 ? 'Kho cấp 0' : K.kho(p.kho).donVi, luc: p.ngayGhiSo }))));
  }
  const slGiu = (p, x) => (laYcHang(p) || p.loai === 'ycCapPhat' ? x.giu || 0 : Math.abs(x.sl));
  const phieuTinhGiu = () => K.doc().phieu.filter((p) => p.giuCho && p.loai !== 'xuatBan' && !p.dot);
  const viecThem = []; const themViec = (f) => { viecThem.push(f); };
  // Phần tài sản đăng ký: việc chạy sau khi khớp mã, việc theo phiếu trước khi tính lại tồn
  const viecSau = []; const themViecSau = (f) => { viecSau.push(f); }; const theoPhieu = []; const themTheoPhieu = (f) => { theoPhieu.push(f); };

  // ---------- Tồn ----------
  const khoaTon = (kho, sku, md) => `${kho}|${sku}|${md}`;
  const giaVon = (kho, sku, chu) => { const g = nx().giaVon; return g[`${kho}|${sku}|${chu || CT}`] || g[`${KHO0}|${sku}|${CT}`] || 0; };
  const thieuCua = (d) => (['Chờ xác nhận', 'Đã xác nhận'].includes(d.tt) && !d.daXuat ? tong(d.dong, (x) => Math.max(0, x.sl - giuCua(x))) : 0);
  const giuCua = (x) => tong(Object.keys(x.giu || {}), (c) => x.giu[c]);
  const donDangGiu = (d) => ['Chờ xác nhận', 'Đã xác nhận'].includes(d.tt) && !d.daXuat;

  function dsTon(kho) {
    const n = nx(); const ve = dsDangVe();
    return K.doc().ton.filter((t) => t.kho === kho).map((t) => {
      const chu = K.chuCua(t); const s = K.sku(t.sku) || {}; const muc = chu === CT ? n.muc[khoaTon(kho, t.sku, t.mucDich)] : null; const kd = K.khaDung(t);
      return {
        khoa: [t.sku, t.mucDich, chu].join('|'), kho, sku: t.sku, ten: s.name || t.sku, nhom: s.group || '', uom: s.uom || '', mucDich: t.mucDich, chu, ton: t.ton, giu: t.giu, cachLy: t.cachLy || 0, khaDung: kd,
        dangVe: chu === CT ? tong(ve.filter((x) => x.kho === kho && x.sku === t.sku && x.mucDich === t.mucDich), (x) => x.sl) : 0,
        choHang: chu === CT && t.mucDich === 'sale' ? tong(n.don.filter((d) => d.kho === kho), (d) => tong(d.dong.filter((x) => x.sku === t.sku), (x) => (donDangGiu(d) ? Math.max(0, x.sl - giuCua(x)) : 0))) : 0,
        dangDung: t.mucDich === 'internal' ? tong(dangDung(kho, t.sku, chu), (x) => x.sl) : 0,
        min: muc ? muc.min : null, max: muc ? muc.max : null, giaVon: giaVon(kho, t.sku, chu),
        tt: kd === 0 ? 'Báo hết' : !muc ? 'Chưa đặt mức' : kd < muc.min ? 'Sắp hết' : 'Bình thường'
      };
    });
  }
  const maDangDung = (kho, sku, chu) => K.doc().maVach.filter((m) => m.sku === sku && m.kho === kho && m.mucDich === 'internal' && m.trangThai === 'Đang sử dụng' && K.chuCua(m) === chu);
  // Có sổ người giữ thì lấy theo sổ, tính được cả tài sản dùng mã chung
  const dangDung = (kho, sku, chu) => (n0().taiSan ? n0().taiSan.giu.filter((c) => c.sl > 0 && c.kho === kho && c.sku === sku && c.chu === chu).map((c) => ({ ct: c.ma || c.phieu || '-', ben: c.ten, sl: c.sl, luc: c.tu })) : maDangDung(kho, sku, chu).map((m) => ({ ct: m.ma, ben: m.nguoiGiu, sl: 1, luc: '' })));
  const n0 = () => K.doc().nx || {};

  // Sổ kho: phát sinh từ phiếu đã ghi sổ và các lần đổi tồn khác. Số đầu kỳ là phần còn lại.
  function phatSinh(kho) {
    const ra = [];
    K.doc().phieu.filter((p) => p.trangThai === 'Đã ghi sổ' && p.kho === kho).forEach((p) => K.tacDong(p).forEach((x) => ra.push({ luc: p.ngayGhiSo, sku: x.sku, mucDich: x.mucDich, chu: x.chu, sl: x.sl, cachLy: x.cachLy, ct: p.ma, loai: K.tenLoai(p.loai), kieu: p.loai, nguoi: K.ten(p.nguoiLap), noiDung: p.noiDung })));
    const daCo = new Set(ra.map((x) => x.ct)); nx().but.filter((b) => b.kho === kho && !daCo.has(b.ct)).forEach((b) => ra.push(b));
    return ra.sort((a, b) => String(b.luc).localeCompare(String(a.luc)));
  }
  const cungDong = (r) => (x) => x.sku === r.sku && x.mucDich === r.mucDich && x.chu === r.chu;
  function soKho(r) {
    let con = r.ton;
    return phatSinh(r.kho).filter(cungDong(r)).map((x) => { const y = Object.assign({ con }, x); con -= x.sl; return y; }).concat([{ dau: true, con }]);
  }
  // Tồn cuối ngày đã qua, tính lùi từ số hiện tại theo ngày ghi sổ
  function tonTaiNgay(kho, ngay) {
    const cuoi = new Date(ngay + 'T23:59:59.999').toISOString(); const ps = phatSinh(kho).filter((x) => x.luc > cuoi);
    return dsTon(kho).map((r) => Object.assign(r, { ton: r.ton - tong(ps.filter(cungDong(r)), (x) => x.sl) }));
  }
  function daXuatThang(kho) {
    const d = new Date(); const dau = new Date(d.getFullYear(), d.getMonth(), 1).toISOString(); const dauTruoc = new Date(d.getFullYear(), d.getMonth() - 1, 1).toISOString();
    const x = phatSinh(kho).filter((y) => y.sl < 0 && ['xuatBan', 'xuatQua'].includes(y.kieu));
    const nay = tong(x.filter((y) => y.luc >= dau), (y) => -y.sl); const cu = tong(x.filter((y) => y.luc >= dauTruoc && y.luc < dau), (y) => -y.sl);
    return { nay, cu, tyLe: cu ? Math.round((nay - cu) / cu * 100) : null };
  }
  // Chi tiết tạo nên từng con số trên màn tồn; tổng danh sách luôn bằng số đã bấm
  function chiTietSo(r, loai) {
    const n = nx();
    if (loai === 'giu') {
      const ra = [];
      n.don.filter((d) => d.kho === r.kho && donDangGiu(d) && r.mucDich === 'sale').forEach((d) => d.dong.filter((x) => x.sku === r.sku && (x.giu || {})[r.chu] > 0).forEach((x) => ra.push({ ct: d.ma, kieu: 'Đơn bán', ben: d.khach, luc: d.xacNhanLuc, tt: d.tt, sl: x.giu[r.chu] })));
      phieuTinhGiu().filter((p) => p.kho === r.kho).forEach((p) => p.dong.filter((x) => x.sku === r.sku && (x.mucDich || p.mucDich) === r.mucDich && K.chuCua(x) === r.chu && slGiu(p, x)).forEach((x) => ra.push({ ct: p.ma, kieu: K.tenLoai(p.loai), ben: p.dich, luc: p.ngayLap, tt: p.trangThai, sl: slGiu(p, x) })));
      if (r.chu === CT) dsNgoaiLe().filter((e) => e.giu && e.khoGui === r.kho && e.sku === r.sku && e.mucDich === r.mucDich).forEach((e) => ra.push({ ct: e.ma, kieu: 'Tạm giữ chờ xử lý ngoại lệ', ben: K.tenKho(e.khoNhan), luc: e.luc, tt: e.loai, sl: e.giu }));
      return ra;
    }
    if (loai === 'dangVe') return r.chu !== CT ? [] : dsDangVe().filter((x) => x.kho === r.kho && x.sku === r.sku && x.mucDich === r.mucDich).map((x) => ({ ct: x.ct, kieu: 'Đợt giao', ben: x.tu, luc: x.luc, tt: 'Đang vận chuyển', sl: x.sl }));
    if (loai === 'choHang') return r.chu !== CT || r.mucDich !== 'sale' ? [] : n.don.filter((d) => d.kho === r.kho && donDangGiu(d)).flatMap((d) => d.dong.filter((x) => x.sku === r.sku && x.sl > giuCua(x)).map((x) => ({ ct: d.ma, kieu: 'Đơn bán', ben: d.khach, luc: d.xacNhanLuc, tt: ttHang(d), sl: x.sl - giuCua(x) })));
    if (loai === 'dangDung') return (r.mucDich === 'internal' ? dangDung(r.kho, r.sku, r.chu) : []).map((x) => ({ ct: x.ct, kieu: 'Tài sản', ben: x.ben, luc: x.luc, tt: 'Đang sử dụng', sl: x.sl }));
    if (loai === 'cachLy') {
      if (laChiec(r.sku, r.mucDich)) return maTrongKho(r).filter((m) => K.laCachLy(m.trangThai)).map((m) => ({ ct: m.ma, kieu: 'Từng chiếc', ben: m.serial || '-', luc: '', tt: m.trangThai, sl: 1 }));
      const ps = phatSinh(r.kho).filter(cungDong(r)).filter((x) => x.cachLy).map((x) => ({ ct: x.ct, kieu: x.loai, ben: x.noiDung, luc: x.luc, tt: 'Cách ly', sl: x.sl })); const con = r.cachLy - tong(ps, (x) => x.sl);
      return con > 0 ? ps.concat([{ ct: 'Có từ trước', kieu: 'Khu cách ly', ben: '-', luc: '', tt: 'Cách ly', sl: con }]) : ps;
    }
    return [];
  }
  const maTrongKho = (r) => K.doc().maVach.filter((m) => m.loai === 'UNT' && m.sku === r.sku && m.kho === r.kho && m.mucDich === r.mucDich && K.chuCua(m) === r.chu && m.hieuLuc === 'Đang hiệu lực' && (m.trangThai === 'Trong kho' || K.laCachLy(m.trangThai)));

  // Số đang giữ luôn cộng lại từ đơn và phiếu nên khớp với danh sách mở ra
  function tinhLaiGiu() {
    K.doc().ton.forEach((t) => { t.giu = 0; });
    nx().don.filter(donDangGiu).forEach((d) => d.dong.forEach((x) => Object.keys(x.giu || {}).forEach((c) => { if (x.giu[c]) K.dongTon(d.kho, x.sku, 'sale', true, c).giu += x.giu[c]; })));
    phieuTinhGiu().forEach((p) => p.dong.filter((x) => !K.laPhanMem(x.sku) && slGiu(p, x)).forEach((x) => { K.dongTon(p.kho, x.sku, x.mucDich || p.mucDich, true, x.chu).giu += slGiu(p, x); }));
    dsNgoaiLe().filter((e) => e.giu).forEach((e) => { K.dongTon(e.khoGui, e.sku, e.mucDich, true).giu += e.giu; });
  }
  // Danh sách mã từng chiếc khớp với số tồn, kể cả khi tồn đổi từ màn chưa quản mã
  function dongBoMa() {
    K.doc().maVach.forEach((m) => { if (m.loai === 'UNT' && m.trangThai === 'Trong kho' && m.kho && m.mucDich) K.dongTon(m.kho, m.sku, m.mucDich, true, K.chuCua(m)); }); // mã còn trong kho thì phải có dòng tồn để đối chiếu
    K.doc().ton.filter((t) => laChiec(t.sku, t.mucDich)).forEach((t) => {
      const r = { sku: t.sku, kho: t.kho, mucDich: t.mucDich, chu: K.chuCua(t) }; const ds = maTrongKho(r); const s = K.sku(t.sku);
      [['Cách ly', Math.max(0, t.cachLy || 0)], ['Trong kho', Math.max(0, t.ton - (t.cachLy || 0))]].forEach(([tt, can]) => {
        const co = ds.filter((m) => (tt === 'Cách ly' ? K.laCachLy(m.trangThai) : m.trangThai === tt));
        if (co.length < can) K.sinhMa('UNT', t.sku, can - co.length, { kho: t.kho, mucDich: t.mucDich, chu: r.chu, trangThai: tt, soLanIn: 1 }).forEach((m) => { if (s.needSerial) m.serial = `SN-${t.sku.slice(3)}-${m.ma.slice(3)}`; });
        else if (co.length > can) co.filter((m) => !m.giuCho).slice(can - co.length).forEach((m) => { m.trangThai = 'Đã xuất'; });
      });
    });
  }
  // Đổi tồn từ màn chưa lập phiếu trong kho phiếu chung, vẫn ghi vào sổ kho
  function doiTonKhac(kho, sku, mucDich, sl, ct, loai, cachLy) { ghiBut(kho, sku, mucDich, sl, ct, loai, cachLy); capNhat(); }
  function ghiBut(kho, sku, mucDich, sl, ct, loai, cachLy, noiDung) {
    const t = K.dongTon(kho, sku, mucDich, true); t.ton += sl; if (cachLy) t.cachLy = Math.max(0, (t.cachLy || 0) + sl);
    nx().but.push({ luc: bayGio(), kho, sku, mucDich, chu: CT, sl, ct, loai, kieu: 'khac', cachLy: !!cachLy, nguoi: K.ten(thuKho(kho)), noiDung: noiDung || '' });
  }

  // ---------- Đơn bán: giữ chỗ, bù hàng, sinh phiếu ----------
  const don = (ma) => nx().don.find((d) => d.ma === ma) || null;
  const ghiDon = (d, nguoi, viec, yKien) => d.log.push({ luc: bayGio(), nguoi: nguoi ? K.ten(nguoi) : 'Hệ thống Kho', viec, yKien: yKien || '' });
  const coHang = (d) => d.dong.length > 0;
  const quaCuaDon = (d, loai) => K.doc().phieu.filter((p) => p.loai === 'ycQua' && p.qua && p.qua.don === d.ma && (!loai || p.qua.loaiQua === loai));
  const quaMo = (d, loai) => quaCuaDon(d, loai).filter((p) => p.trangThai !== 'Đã hủy');
  const ttHang = (d) => (!coHang(d) ? 'Không có hàng' : d.daXuat ? 'Đã xuất kho' : d.tt === 'Nháp' ? 'Chưa giữ hàng' : d.tt === 'Đã hủy' ? '-' : thieuCua(d) ? 'Chờ hàng' : 'Sẵn sàng xuất');
  function ttQuaVL(d) {
    const q = quaMo(d, 'Vật lý')[0];
    if (!q) return d.khongQua ? 'Không tặng kèm' : (d.tt === 'Nháp' && d.chonQua.some((x) => !K.laPhanMem(x.sku)) ? 'Chưa giữ quà' : '-');
    if (q.trangThai === 'Hoàn tất') return q.qua.doiTu ? 'Đã xuất, đổi quà thay thế' : 'Đã xuất';
    return q.qua.doiTu ? 'Đổi quà thay thế' : 'Chờ quà';
  }
  function ttQuaSo(d) { const q = quaMo(d, 'Phần mềm')[0]; if (!q) return '-'; const r = nx().quyen.find((x) => x.yc === q.ma && x.tt !== 'Đã nhả'); return r ? r.tt : q.trangThai === 'Nháp' ? 'Chưa giữ quyền' : q.trangThai; }

  function giuHang(d) {
    let doi = false; const thuTu = cap1(d.kho) ? [CT, chuRieng(d.kho)] : [CT];
    d.dong.forEach((x) => {
      x.giu = x.giu || {};
      thuTu.forEach((c) => {
        const t = K.dongTon(d.kho, x.sku, 'sale', false, c); const lay = Math.min(K.khaDung(t), x.sl - giuCua(x));
        if (lay > 0) { x.giu[c] = (x.giu[c] || 0) + lay; t.giu += lay; doi = true; }
      });
    });
    return doi;
  }
  function buHang() {
    nx().don.filter((d) => donDangGiu(d) && !d.choHuy && thieuCua(d) > 0).sort((a, b) => String(a.xacNhanLuc).localeCompare(String(b.xacNhanLuc))).forEach((d) => {
      const cu = thieuCua(d); if (giuHang(d)) ghiDon(d, '', 'Bù hàng cho đơn', `Giữ thêm ${so(cu - thieuCua(d))}, còn thiếu ${so(thieuCua(d))}.`);
    });
  }
  function dieuKienXuat(d) {
    const ds = []; const them = (dat, noiDung) => ds.push({ dat, noiDung });
    them(d.tt === 'Đã xác nhận', d.tt === 'Đã xác nhận' ? 'Đơn đã bàn giao cho Kho.' : 'Sale chưa bàn giao đơn.');
    if (coHang(d)) them(!thieuCua(d), thieuCua(d) ? `Còn thiếu ${so(thieuCua(d))}. Không giao từng phần.` : 'Đã giữ đủ hàng bán.');
    if (d.canHd) them(d.hd === 'Đang hiệu lực', d.hd === 'Đang hiệu lực' ? 'Hợp đồng đang hiệu lực.' : 'Hợp đồng chưa có hiệu lực.');
    if (d.choHuy) them(false, 'Đơn đang chờ hủy.');
    quaMo(d, 'Vật lý').forEach((q) => {
      if (q.trangThai === 'Nháp') them(false, `Quà ${q.dong[0].ten} không đủ. Sale cần đổi quà hoặc chọn không tặng kèm.`);
      else if (q.trangThai === 'Từ chối') them(false, `Quà ${q.dong[0].ten} bị từ chối. Sale cần đổi quà hoặc chọn không tặng kèm.`);
      else if (q.trangThai === 'Chờ duyệt' && d.choQua) them(false, `Sale chọn chờ duyệt quà ${q.dong[0].ten}.`);
    });
    return { ok: !d.daXuat && ds.every((x) => x.dat), ds };
  }
  // Việc đang chặn đơn xuất kho, dùng chung cho Kho, Sale và Trung tâm công việc
  const tinhTrangXuat = (d) => (d.choHuy ? 'Chờ hủy' : dieuKienXuat(d).ok ? 'Sẵn sàng xuất' : thieuCua(d) ? 'Chờ hàng' : d.tt === 'Chờ xác nhận' ? 'Chờ bàn giao' : d.canHd && d.hd !== 'Đang hiệu lực' ? 'Chờ hợp đồng' : 'Chờ quà');
  const quaChuaDuyet = (d) => quaMo(d, 'Vật lý').filter((q) => q.trangThai === 'Chờ duyệt');
  function huyPhieuTuSinh(ma, lyDo) {
    const p = K.phieu(ma); if (!p || p.trangThai !== 'Bản nháp') return;
    p.giuCho = false; p.trangThai = 'Đã hủy'; K.ghiSu(p, '', 'Hủy', 'Bản nháp', 'Đã hủy', lyDo);
  }
  function boPhieuDon(d, lyDo) {
    if (d.phieuXuat) huyPhieuTuSinh(d.phieuXuat, lyDo);
    (d.phieuQua || []).forEach((m) => { huyPhieuTuSinh(m, lyDo); const x = K.phieu(m); const q = x && K.phieu(x.yeuCauNguon); if (q && ['Đã duyệt', 'Chờ duyệt'].includes(q.trangThai)) q.giuCho = true; });
    d.phieuXuat = ''; d.phieuQua = [];
  }
  function taoPhieuQua(q) {
    q.giuCho = false;
    const p = K.taoPhieu({ ma: K.soPhieuMoi('XQ'), loai: 'xuatQua', kho: q.kho, mucDich: 'gift', nguoiLap: thuKho(q.kho), tuSinh: true, nguon: K.tenKho(q.kho), dich: q.dich, yeuCauNguon: q.ma, giuCho: true, qua: q.qua, noiDung: `Xuất ${so(tong(q.dong, (x) => x.sl))} ${q.dong[0].ten} tặng ${q.dich}`, dong: q.dong.map((x) => ({ sku: x.sku, ten: x.ten, sl: x.sl, chu: x.chu, gia: giaVon(q.kho, x.sku, x.chu), ma: '' })) });
    return p;
  }
  function sinhPhieu() {
    nx().don.forEach((d) => {
      const du = dieuKienXuat(d).ok; const co = d.phieuXuat || d.phieuQua.length;
      if (!du) { if (co && !d.daXuat) boPhieuDon(d, 'Đơn chưa còn đủ điều kiện xuất.'); return; }
      if (coHang(d) && !d.phieuXuat) {
        const dong = d.dong.flatMap((x) => Object.keys(x.giu).filter((c) => x.giu[c]).map((c) => ({ sku: x.sku, ten: tenHang(x.sku), sl: x.giu[c], chu: c, gia: giaVon(d.kho, x.sku, c), giaBan: x.gia, ma: '' })));
        const p = K.taoPhieu({ ma: K.soPhieuMoi('XB'), loai: 'xuatBan', kho: d.kho, nguoiLap: thuKho(d.kho), tuSinh: true, nguon: K.tenKho(d.kho), dich: d.khach, yeuCauNguon: d.ma, don: d.ma, giuCho: true, noiDung: `Xuất bán theo đơn ${d.ma}`, dong });
        d.phieuXuat = p.ma; ghiDon(d, '', 'Sinh phiếu xuất', p.ma);
      }
      quaMo(d, 'Vật lý').filter((q) => q.trangThai === 'Đã duyệt' && !d.phieuQua.some((m) => (K.phieu(m) || {}).yeuCauNguon === q.ma)).forEach((q) => { d.phieuQua.push(taoPhieuQua(q).ma); });
    });
    K.doc().phieu.filter((q) => q.loai === 'ycQua' && q.qua && q.qua.hinhThuc === 'Độc lập' && q.qua.loaiQua === 'Vật lý' && q.trangThai === 'Đã duyệt').forEach((q) => {
      if (!K.doc().phieu.some((p) => p.loai === 'xuatQua' && p.yeuCauNguon === q.ma && p.trangThai !== 'Đã hủy')) taoPhieuQua(q);
    });
  }

  let dangChay = false;
  function capNhat() {
    if (dangChay || !K.doc().nx) return; dangChay = true;
    try { tinhLaiGiu(); buHang(); if (viecThem.length) { viecThem.forEach((f) => f()); tinhLaiGiu(); } nx().don.forEach(capNhatYcCap); sinhPhieu(); tinhLaiGiu(); dongBoMa(); viecSau.forEach((f) => f()); hetHanQuyen(); } finally { dangChay = false; }
    K.luu();
  }

  function kiemDong(dong) {
    const l = []; const co = new Set();
    dong.forEach((x, i) => {
      const s = K.sku(x.sku);
      if (!s) l.push(`Dòng ${i + 1}: chọn mặt hàng.`); else if (s.status !== 'Đang dùng') l.push(`Dòng ${i + 1}: ${x.sku} ${chuan(s.status)}, không bán được.`);
      if (!nguyenDuong(x.sl)) l.push(`Dòng ${i + 1}: số lượng phải là số nguyên lớn hơn 0.`);
      if (co.has(x.sku)) l.push(`Dòng ${i + 1}: ${x.sku} bị lặp, gộp vào một dòng.`); co.add(x.sku);
    });
    return l;
  }
  // Kho phục vụ theo đại lý có đơn; từ cấp 2 dùng kho cấp 1 chủ quản
  function khoPhucVu(maDl) {
    if (!maDl) return KHO0;
    const d = K.doc().daiLy.find((x) => x.ma === maDl); if (!d) return '';
    const k = K.doc().khos.find((x) => x.daiLy === (d.cap === 1 ? d.ma : d.thuoc) && x.trangThai === 'Đang dùng');
    return k ? k.ma : '';
  }
  function maDonMoi(kho) { const dau = cap1(kho) ? 'DH-' + kho.slice(6, 8) + '-' : `DH-${new Date().getFullYear()}-`; const max = Math.max(950, ...nx().don.filter((d) => d.ma.startsWith(dau)).map((d) => Number(d.ma.slice(dau.length)) || 0)); return dau + String(max + 1).padStart(4, '0'); }
  function luuDonNhap(o, nguoi) {
    const l = []; const kho = khoPhucVu(o.daiLy);
    if (!String(o.khach || '').trim()) l.push('Nhập khách hàng.');
    if (!kho) l.push('Đại lý này chưa có kho phục vụ đang dùng.');
    // Thiết bị đã xuất kho trước đó nhận biết bằng Serial: không giữ chỗ, không trừ tồn lần nữa (BR-KHO03-006)
    const daXuatTruoc = []; let dong = o.dong.map((x) => Object.assign({}, x));
    String(o.serialCu || '').split(/[\n,;]+/).map((x) => x.trim()).filter(Boolean).forEach((x) => {
      const m = K.timMa(x) || K.doc().maVach.find((y) => y.serial && K.chuan(y.serial) === K.chuan(x));
      if (!m || !['Đã bán', 'Đã xuất'].includes(m.trangThai)) { l.push(`${x} không phải thiết bị đã xuất kho.`); return; }
      if (daXuatTruoc.some((y) => y.ma === m.ma)) return;
      daXuatTruoc.push({ ma: m.ma, serial: m.serial || '', sku: m.sku });
      const dg = dong.find((y) => y.sku === m.sku && y.sl > 0); if (dg) dg.sl -= 1;
    });
    dong = dong.filter((x) => !x.sku || x.sl !== 0);
    if (!dong.length && !o.dichVu.length && !daXuatTruoc.length) l.push('Đơn chưa có mặt hàng hoặc dịch vụ.');
    l.push(...kiemDong(dong)); (o.chonQua || []).forEach((q) => { if (!q.sku || !nguyenDuong(q.sl)) l.push('Quà kèm đơn: chọn quà và nhập số lượng.'); });
    if (l.length) return loi(...l);
    let d = o.ma ? don(o.ma) : null;
    if (d && d.tt !== 'Nháp') return loi('Chỉ sửa kiểu này khi đơn còn nháp.');
    if (!d) { d = { ma: maDonMoi(kho), tt: 'Nháp', ngay: bayGio(), sale: nguoi, log: [], phieuXuat: '', phieuQua: [], hd: 'Chưa ký', thanhToan: '', vanChuyen: '' }; nx().don.unshift(d); ghiDon(d, nguoi, 'Lập đơn nháp'); }
    Object.assign(d, { khach: o.khach.trim(), sdt: o.sdt || '', daiLy: o.daiLy || '', kho, canHd: !!o.canHd, dichVu: o.dichVu, chonQua: o.chonQua || [], daXuatTruoc, dongNhap: daXuatTruoc.length ? o.dong.map((x) => ({ sku: x.sku, sl: x.sl, gia: x.gia || 0, sp: x.sp || '' })) : null, dong: dong.map((x) => ({ sku: x.sku, sl: x.sl, gia: x.gia || 0, sp: x.sp || '', giu: {} })) });
    K.luu(); return { ok: true, don: d };
  }
  function xacNhanDon(ma, nguoi) {
    const d = don(ma); if (!d || d.tt !== 'Nháp') return loi('Chỉ xác nhận được đơn nháp.');
    const l = kiemDong(d.dong); if (l.length) return loi(...l);
    d.tt = 'Chờ xác nhận'; d.xacNhanLuc = bayGio(); tinhLaiGiu(); giuHang(d);
    ghiDon(d, nguoi, 'Xác nhận đơn', !coHang(d) ? ((d.daXuatTruoc || []).length ? 'Thiết bị đã xuất trước đó, không giữ hàng.' : 'Đơn chỉ có dịch vụ, không giữ hàng.') : thieuCua(d) ? `Đã giữ ${so(tong(d.dong, giuCua))}, còn thiếu ${so(thieuCua(d))}.` : `Đã giữ đủ ${so(tong(d.dong, (x) => x.sl))}.`);
    d.chonQua.forEach((q) => taoYcQua({ hinhThuc: 'Kèm đơn', don: d.ma, sku: q.sku, sl: q.sl, chuongTrinh: q.chuongTrinh || '', lyDo: 'Quà kèm đơn ' + d.ma }, nguoi));
    capNhat(); return { ok: true, don: d };
  }
  function banGiaoDon(ma, nguoi) {
    const d = don(ma); if (!d || d.tt !== 'Chờ xác nhận') return loi('Chỉ bàn giao đơn đã giữ hàng và chưa bàn giao.');
    d.tt = 'Đã xác nhận'; d.banGiaoLuc = bayGio(); ghiDon(d, nguoi, 'Bàn giao cho Kho', d.canHd && d.hd !== 'Đang hiệu lực' ? 'Chưa ký hợp đồng nên chưa xuất kho.' : '');
    capNhat(); return { ok: true, don: d };
  }
  function kyHopDong(ma) { const d = don(ma); d.hd = 'Đang hiệu lực'; d.hdMa = d.hdMa || 'HD-' + d.ma.slice(3); ghiDon(d, '', 'CRM báo hợp đồng có hiệu lực', d.hdMa); capNhat(); return { ok: true, don: d }; }

  // Yêu cầu cấp hàng cho lượng thiếu của đơn tại kho cấp 1, không tạo trùng cho cùng lượng thiếu
  const ycCapCua = (d) => K.doc().phieu.filter((p) => p.loai === 'ycCapHang' && p.yeuCauNguon === d.ma);
  // Còn phần chưa xuất thì yêu cầu mới khóa việc hủy đơn. Phần đã xuất vẫn nhận bình thường.
  const ycCapKhoa = (d) => ycCapCua(d).filter((p) => ['Đã duyệt', 'Đang thực hiện'].includes(p.trangThai) && (p.dong.every((x) => x.slDuyet == null) || p.dong.some((x, i) => { const s = soDong(p, i); return s.canGiu + s.cho > 0; })));
  // Lượng thiếu đã có yêu cầu lo. Phần bị từ chối hoặc người dùng tự hủy thì không tự lập lại, thủ kho lập tay khi cần.
  function daXin(p, sku) {
    if (p.trangThai === 'Đã hủy') return p.huyTay ? tong(p.dong.filter((y) => y.sku === sku), (y) => y.sl) : 0;
    return tong(p.dong.map((y, i) => [y, i]).filter(([y]) => y.sku === sku), ([y, i]) => (y.slDuyet == null ? (['Hoàn tất'].includes(p.trangThai) ? 0 : y.sl - (y.daGiao || 0)) : y.sl - Math.min(y.sl, soDong(p, i).tot)));
  }
  function capNhatYcCap(d) {
    if (!cap1(d.kho) || d.tt !== 'Đã xác nhận' || d.daXuat || d.choHuy) return;
    const cho = ycCapCua(d).filter((p) => p.trangThai === 'Chờ duyệt' && !p.tayLap); const khac = ycCapCua(d).filter((p) => p !== cho[0]); const dong = [];
    d.dong.forEach((x) => {
      const da = tong(khac, (p) => daXin(p, x.sku));
      const can = x.sl - giuCua(x) - da; if (can > 0) dong.push({ sku: x.sku, ten: tenHang(x.sku), sl: can, gia: giaVon(KHO0, x.sku), ma: '' });
    });
    const gon = (ds) => ds.map((x) => x.sku + x.sl).join();
    if (cho[0]) {
      if (gon(cho[0].dong) === gon(dong)) return;
      const p = cho[0]; const cu = p.dong.map((x) => `${x.sku} ${so(x.sl)}`).join(', ');
      if (!dong.length) { p.trangThai = 'Đã hủy'; K.ghiSu(p, '', 'Hủy', 'Chờ duyệt', 'Đã hủy', `Đơn ${d.ma} không còn thiếu hàng.`); return; }
      p.dong = dong; p.giaTri = tong(dong, (x) => x.sl * x.gia); p.duyet = []; p.chinhSach = K.lapChinhSach(K.doc(), p); p.noiDung = noiDungCap(d, dong);
      K.ghiSu(p, '', 'Cập nhật theo đơn', 'Chờ duyệt', 'Chờ duyệt', `Trước: ${cu}. Sau: ${dong.map((x) => `${x.sku} ${so(x.sl)}`).join(', ')}.`); return;
    }
    if (!dong.length) return;
    const nguoi = thuKho(d.kho); const p = K.taoPhieu({ ma: K.soPhieuMoi('YC'), loai: 'ycCapHang', kho: KHO0, nguoiLap: nguoi, nguon: 'Kho cấp 0', dich: K.kho(d.kho).donVi, yeuCauNguon: d.ma, noiDung: noiDungCap(d, dong), dong });
    K.guiDuyet(p.ma, nguoi); ghiDon(d, '', 'Gửi yêu cầu cấp hàng', p.ma);
  }
  const noiDungCap = (d, dong) => `${K.kho(d.kho).donVi} xin cấp ${dong.map((x) => `${so(x.sl)} ${x.ten}`).join(', ')} cho đơn ${d.ma}`;

  function suaDon(ma, dongMoi, nguoi, lyDo) {
    const d = don(ma); if (!d || !donDangGiu(d)) return loi(d && d.daXuat ? 'Đơn đã xuất kho nên không sửa được. Đổi, trả hàng thì lập phiếu sự cố.' : 'Đơn này không sửa được.');
    if (d.choHuy) return loi('Đơn đang chờ hủy nên không sửa được.');
    const l = kiemDong(dongMoi); if (!dongMoi.length) l.push('Đơn phải còn ít nhất một dòng hàng. Không mua nữa thì hủy đơn.');
    if (ycCapKhoa(d).length) d.dong.forEach((x) => { const m = dongMoi.find((y) => y.sku === x.sku); if (!m || m.sl < x.sl) l.push(`Yêu cầu cấp hàng đã duyệt nên ${x.sku} chỉ được tăng số lượng, không giảm hoặc đổi mặt hàng.`); });
    if (l.length) return loi(...l);
    boPhieuDon(d, `Đơn ${ma} được sửa.`);
    const cu = d.dong.map((x) => `${x.sku} ${so(x.sl)}`).join(', ');
    d.dong = dongMoi.map((m) => {
      const x = d.dong.find((y) => y.sku === m.sku); const giu = Object.assign({}, x ? x.giu : {}); let thua = tong(Object.keys(giu), (c) => giu[c]) - m.sl;
      // Giảm số lượng thì nhả hàng riêng trước, giữ lại hàng công ty
      Object.keys(giu).sort((a, b) => (a === CT) - (b === CT)).forEach((c) => { if (thua > 0) { const bot = Math.min(thua, giu[c]); giu[c] -= bot; thua -= bot; } });
      return { sku: m.sku, sl: m.sl, gia: m.gia != null ? m.gia : (x || {}).gia || 0, sp: m.sp || (x || {}).sp || '', giu };
    });
    tinhLaiGiu(); giuHang(d); ghiDon(d, nguoi, 'Sửa đơn', `Trước: ${cu}. Sau: ${d.dong.map((x) => `${x.sku} ${so(x.sl)}`).join(', ')}.${lyDo ? ' ' + lyDo : ''}`);
    capNhat(); return { ok: true, don: d };
  }
  function dieuKienHuyDon(d) {
    if (d.tt === 'Đã hủy') return { ok: false, loi: 'Đơn đã hủy.' };
    if (d.daXuat) return { ok: false, loi: 'Đơn đã xuất kho nên không hủy được. Đổi, trả hàng thì lập phiếu sự cố.' };
    const k = ycCapKhoa(d);
    if (k.length) return { ok: false, khoa: true, loi: `Yêu cầu cấp hàng ${k.map((p) => p.ma).join(', ')} đã duyệt. Gửi yêu cầu hủy phần cấp hàng trước, kho cấp 0 xử lý xong mới hủy được đơn.` };
    return { ok: true };
  }
  function yeuCauHuyCap(ma, nguoi, lyDo) { const d = don(ma); if (!ycCapKhoa(d).length) return loi('Đơn không có yêu cầu cấp hàng đang thực hiện.'); d.choHuy = true; d.lyDoHuy = lyDo; ghiDon(d, nguoi, 'Yêu cầu hủy phần cấp hàng', lyDo); ycCapKhoa(d).forEach((p) => K.ghiSu(p, nguoi, 'Sale đề nghị hủy phần chưa giao', p.trangThai, p.trangThai, lyDo)); capNhat(); return { ok: true, don: d }; }
  function boChoHuy(ma, nguoi) { const d = don(ma); d.choHuy = false; ghiDon(d, nguoi, 'Rút yêu cầu hủy'); capNhat(); return { ok: true, don: d }; }
  function huyDon(ma, nguoi, lyDo) {
    const d = don(ma); const q = dieuKienHuyDon(d); if (!q.ok) return loi(q.loi);
    if (d.tt === 'Nháp') { nx().don = nx().don.filter((x) => x !== d); K.luu(); return { ok: true, xoa: true }; }
    boPhieuDon(d, `Đơn ${ma} bị hủy.`);
    quaMo(d).forEach((p) => dongYcQua(p, `Đơn ${ma} bị hủy.`));
    ycCapCua(d).filter((p) => ['Nháp', 'Chờ duyệt', 'Từ chối'].includes(p.trangThai)).forEach((p) => { const t = p.trangThai; p.trangThai = 'Đã hủy'; K.ghiSu(p, '', 'Hủy', t, 'Đã hủy', `Đơn ${ma} bị hủy.`); });
    d.tt = 'Đã hủy'; d.choHuy = false; d.dong.forEach((x) => { x.giu = {}; }); ghiDon(d, nguoi, 'Hủy đơn', lyDo);
    capNhat(); return { ok: true, don: d };
  }
  // Phiếu bán và phiếu quà của một lần xuất: cùng ghi sổ hoặc cùng dừng
  const phieuCuaDon = (d) => [d.phieuXuat].concat(d.phieuQua || []).filter(Boolean).map(K.phieu).filter((p) => p && p.trangThai === 'Bản nháp');
  function xuatDon(ma, dsQuet, nguoi) {
    const d = don(ma); const dk = dieuKienXuat(d); if (!dk.ok) return loi(...(d.daXuat ? ['Đơn đã xuất kho.'] : dk.ds.filter((x) => !x.dat).map((x) => x.noiDung)));
    const ds = phieuCuaDon(d); if (!ds.length) return loi('Đơn không có hàng hoặc quà cần xuất.');
    const r = ganQuet(ds, dsQuet); if (r) return loi(r);
    const l = ds.flatMap((p) => K.kiemQuyen(nguoi, { thaoTac: 'xacNhan', nghiepVu: K.NV_CUA_LOAI[p.loai], kho: p.kho, mucDich: p.mucDich, quaCongTy: K.laQuaCongTy(p) }).loi.concat(K.kiemTraGhiSo(p)));
    if (l.length) return loi(...l);
    dangChay = true;
    try {
      ds.forEach((p) => K.ghiSoNgay(p.ma, nguoi)); d.daXuat = true; d.xuatLuc = bayGio();
      ghiDon(d, nguoi, 'Xuất kho', ds.map((p) => p.ma).join(', '));
      quaMo(d, 'Vật lý').filter((q) => q.trangThai !== 'Hoàn tất').forEach((q) => { dongYcQua(q, 'Đơn đã xuất khi quà chưa duyệt, ghi không tặng kèm.'); d.khongQua = true; });
    } finally { dangChay = false; }
    quaMo(d, 'Phần mềm').filter((q) => q.trangThai === 'Đã duyệt').forEach(guiCap);
    capNhat(); return { ok: true, don: d, phieu: ds };
  }
  function ganQuet(ds, dsQuet) {
    let i = 0;
    for (const p of ds) for (const x of p.dong) { const q = dsQuet[i++] || []; if (q.length !== Math.abs(x.sl)) return `${x.sku}: mới quét ${so(q.length)}/${so(Math.abs(x.sl))}.`; if (laChiec(x.sku)) x.dsMa = q.map((y) => y.ma || y); else x.ma = (q[0] || {}).ma || q[0] || ''; }
    return '';
  }
  const donGiuLau = (d) => donDangGiu(d) && coHang(d) && tong(d.dong, giuCua) > 0 && (Date.now() - new Date(d.xacNhanLuc)) / 86400000 > nx().cauHinh.nhacGiu;

  // ---------- Quà tặng ----------
  const hanMucCon = (d, boQua) => nx().cauHinh.hanMucQua - tong(quaMo(d).filter((p) => p !== boQua && !['Từ chối', 'Nháp'].includes(p.trangThai)), (p) => p.giaTri);
  const giaQua = (kho, sku, chu) => (K.laPhanMem(sku) ? (goi(sku) || {}).gia || 0 : giaVon(kho, sku, chu));
  const khaDungQua = (kho, sku, chu) => (K.laPhanMem(sku) ? soDuGoi(goi(sku)).khaDung : K.khaDung(K.dongTon(kho, sku, 'gift', false, chu)));
  function dongQua(o, kho) {
    const mot = (chu, sl) => ({ sku: o.sku, ten: tenHang(o.sku), sl, chu, gia: giaQua(kho, o.sku, chu), ma: '' });
    if (K.laPhanMem(o.sku) || !cap1(kho) || o.hinhThuc !== 'Kèm đơn') return [mot(o.chu || CT, o.sl)];
    const ct = Math.min(o.sl, khaDungQua(kho, o.sku, CT)); const ra = []; if (ct) ra.push(mot(CT, ct)); if (o.sl > ct) ra.push(mot(ct || khaDungQua(kho, o.sku, chuRieng(kho)) ? chuRieng(kho) : CT, o.sl - ct)); return ra;
  }
  function kiemQua(o, nguoi) {
    const l = []; const s = K.sku(o.sku); const d = o.don ? don(o.don) : null; const kho = d ? d.kho : o.kho;
    if (!s) l.push('Chọn quà.'); else if (s.status !== 'Đang dùng') l.push(`${o.sku} ${chuan(s.status)}, không dùng làm quà được.`);
    if (!nguyenDuong(o.sl)) l.push('Số lượng phải là số nguyên lớn hơn 0.');
    if (o.hinhThuc === 'Kèm đơn') { if (!d) l.push('Chọn đơn CRM.'); } else { if (!String(o.nguoiNhan || '').trim()) l.push('Nhập người nhận.'); if (!o.loaiNhan) l.push('Chọn loại người nhận.'); }
    if (!String(o.lyDo || '').trim()) l.push('Nhập lý do tặng.');
    if (!kho) l.push('Chọn kho xuất.');
    const q = K.kiemQuyen(nguoi, { thaoTac: 'lap', nghiepVu: 'qua' }); if (!q.ok) l.push(q.loi[0]);
    if (kho && cap1(kho) && o.chu && o.chu !== CT && !(K.doc().quyenKhoCap1[kho] || {}).gift) l.push(`${K.tenKho(kho)} chưa được bật quyền quà tặng nên chưa dùng quà riêng được.`);
    return l;
  }
  function datQua(p, o, nguoi) {
    const d = o.don ? don(o.don) : null; const kho = d ? d.kho : o.kho; const pm = K.laPhanMem(o.sku);
    p.kho = kho; p.dong = dongQua(o, kho); p.giaTri = tong(p.dong, (x) => x.sl * x.gia); p.dich = d ? d.khach : o.nguoiNhan.trim(); p.nguon = pm ? 'Sổ quyền lợi số' : K.tenKho(kho); p.lyDo = o.lyDo.trim();
    p.noiDung = `Tặng ${so(o.sl)} ${tenHang(o.sku)} cho ${p.dich}${d ? `, kèm đơn ${d.ma}` : ''}`; p.yeuCauNguon = d ? d.ma : '';
    p.qua = Object.assign({}, p.qua, { hinhThuc: o.hinhThuc, loaiQua: pm ? 'Phần mềm' : 'Vật lý', don: d ? d.ma : '', loaiNhan: d ? 'Khách hàng' : o.loaiNhan, sdt: d ? d.sdt : (o.sdt || ''), chuongTrinh: o.chuongTrinh || '', chu: o.chu || CT, sku: o.sku, sl: o.sl });
  }
  function taoYcQua(o, nguoi, luuNhap) {
    const l = kiemQua(o, nguoi); if (l.length) return loi(...l);
    let p = o.ma ? K.phieu(o.ma) : null;
    if (p && p.trangThai !== 'Nháp') return loi('Chỉ sửa được yêu cầu ở trạng thái Nháp.');
    if (!p) p = K.taoPhieu({ ma: K.soPhieuMoi('YQ'), loai: 'ycQua', kho: KHO0, mucDich: 'gift', nguoiLap: nguoi, dong: [] });
    datQua(p, o, nguoi);
    if (luuNhap) { K.luu(); return { ok: true, phieu: p, nhap: true }; }
    return guiQua(p, nguoi);
  }
  // Hạn mức theo người nhận (trong tháng) và theo chương trình; 0 là không đặt
  function vuotHanMuc(p) {
    const cs = chinhSach(); const l = []; const tinh = K.doc().phieu.filter((x) => x.loai === 'ycQua' && x !== p && x.qua && !['Nháp', 'Từ chối', 'Đã hủy'].includes(x.trangThai));
    const thang = new Date().toISOString().slice(0, 7);
    const nhan = tong(tinh.filter((x) => x.dich === p.dich && String(x.ngayLap).slice(0, 7) === thang), (x) => x.giaTri) + p.giaTri;
    if (cs.hanMucNguoiNhan && nhan > cs.hanMucNguoiNhan) l.push(`${p.dich} nhận ${tien(nhan)} trong tháng, hạn mức ${tien(cs.hanMucNguoiNhan)}.`);
    const ct = p.qua.chuongTrinh; const tongCt = tong(tinh.filter((x) => x.qua.chuongTrinh === ct), (x) => x.giaTri) + p.giaTri;
    if (ct && cs.hanMucCt && tongCt > cs.hanMucCt) l.push(`Chương trình ${ct} đã dùng ${tien(tongCt)}, hạn mức ${tien(cs.hanMucCt)}.`);
    return l;
  }
  // Đủ quà thì giữ ngay, trước bước duyệt. Không đủ thì không giữ một phần.
  function guiQua(p, nguoi, mucDaDuyet) {
    tinhLaiGiu(); const x = p.qua; const d = x.don ? don(x.don) : null;
    if (x.don) p.dong = dongQua(Object.assign({}, x), p.kho);
    const thieu = tong(p.dong, (y) => Math.max(0, y.sl - khaDungQua(p.kho, y.sku, y.chu))); x.thieu = thieu;
    if (thieu > 0) {
      K.ghiSu(p, '', 'Không đủ quà', p.trangThai, p.trangThai, `Cần ${so(x.sl)}, thiếu ${so(thieu)}. Chưa giữ quà.`);
      if (!d && cap1(p.kho) && x.loaiQua === 'Vật lý' && !ycCapCua(p).some((y) => !['Đã hủy', 'Hoàn tất', 'Từ chối'].includes(y.trangThai))) {
        const ng = thuKho(p.kho); const y = K.taoPhieu({ ma: K.soPhieuMoi('YC'), loai: 'ycCapHang', kho: KHO0, mucDich: 'gift', nguoiLap: ng, nguon: 'Kho cấp 0', dich: K.kho(p.kho).donVi, yeuCauNguon: p.ma, noiDung: `${K.kho(p.kho).donVi} xin cấp ${so(thieu)} ${tenHang(x.sku)} để tặng theo ${p.ma}`, dong: [{ sku: x.sku, ten: tenHang(x.sku), sl: thieu, gia: giaVon(KHO0, x.sku), ma: '' }] });
        K.guiDuyet(y.ma, ng); x.ycCap = y.ma;
      }
      K.luu(); return { ok: true, thieu, phieu: p };
    }
    const vuot = vuotHanMuc(p);
    const nguong = (K.cauHinhCho(K.doc(), 'ycQua', p.kho) || {}).nguong || K.NGUONG_GOC;
    const tuDuyet = d ? p.giaTri <= (mucDaDuyet || 0) || (!vuot.length && p.giaTri <= hanMucCon(d, p) && p.giaTri < nguong) : mucDaDuyet >= p.giaTri;
    if (vuot.length && !tuDuyet) K.ghiSu(p, '', 'Vượt hạn mức, cần duyệt', p.trangThai, p.trangThai, vuot.join(' '));
    if (tuDuyet) { K.ghiSu(p, mucDaDuyet ? nguoi : '', mucDaDuyet ? 'Đổi quà, không duyệt lại' : 'Tự duyệt', p.trangThai, 'Đã duyệt', mucDaDuyet ? 'Trong hạn mức và giá trị đã duyệt.' : `Giá trị quà trong hạn mức ${tien(nx().cauHinh.hanMucQua)} của đơn.`); p.trangThai = 'Đã duyệt'; } else { const r = K.guiDuyet(p.ma, nguoi === p.nguoiLap ? nguoi : p.nguoiLap); if (!r.ok) return r; }
    if (x.loaiQua === 'Phần mềm') giuQuyen(p); else p.giuCho = true;
    if (p.trangThai === 'Đã duyệt' && x.loaiQua === 'Phần mềm' && (!d || !coHang(d) && d.tt === 'Đã xác nhận')) guiCap(p);
    capNhat(); return { ok: true, phieu: p, tuDuyet };
  }
  function nhaQua(p) { p.giuCho = false; nx().quyen.filter((q) => q.yc === p.ma && q.tt === 'Đã giữ').forEach((q) => datTtQuyen(q, 'Đã nhả', 'Nhả quyền')); }
  function boPhieuQua(p, lyDo) { K.doc().phieu.filter((x) => x.loai === 'xuatQua' && x.yeuCauNguon === p.ma).forEach((x) => { huyPhieuTuSinh(x.ma, lyDo); nx().don.forEach((d) => { d.phieuQua = d.phieuQua.filter((m) => m !== x.ma || x.trangThai === 'Đã ghi sổ'); }); }); }
  function dongYcQua(p, lyDo, nguoi) { const t = p.trangThai; if (['Hoàn tất', 'Đã hủy', 'Đang thực hiện'].includes(t)) return; boPhieuQua(p, lyDo); nhaQua(p); p.trangThai = 'Đã hủy'; K.ghiSu(p, nguoi || '', 'Hủy', t, 'Đã hủy', lyDo); }
  function doiQua(ma, sku, sl, nguoi) {
    const p = K.phieu(ma); if (!p || !['Nháp', 'Chờ duyệt', 'Từ chối', 'Đã duyệt'].includes(p.trangThai)) return loi('Yêu cầu này không đổi quà được nữa.');
    const s = K.sku(sku); if (!s || s.status !== 'Đang dùng') return loi('Chọn quà thay thế.'); if (!nguyenDuong(sl)) return loi('Số lượng phải là số nguyên lớn hơn 0.');
    if (K.laPhanMem(sku) !== (p.qua.loaiQua === 'Phần mềm')) return loi('Mỗi yêu cầu chỉ có một loại quà. Muốn đổi sang loại khác thì hủy và lập yêu cầu mới.');
    if (sku === p.qua.sku && sl === p.qua.sl && p.trangThai !== 'Nháp') return loi('Quà thay thế đang giống quà hiện tại.');
    const cu = { dong: p.dong, giaTri: p.giaTri, qua: Object.assign({}, p.qua), tt: p.trangThai }; const daDuyet = cu.tt === 'Đã duyệt' ? cu.giaTri : 0;
    boPhieuQua(p, 'Đổi quà.'); nhaQua(p); tinhLaiGiu();
    const d = p.qua.don ? don(p.qua.don) : null; const o = Object.assign({}, p.qua, { sku, sl }); const dong = dongQua(o, p.kho);
    if (dong.some((x) => x.sl > khaDungQua(p.kho, x.sku, x.chu))) {
      if (['Đã duyệt', 'Chờ duyệt'].includes(cu.tt)) { if (cu.qua.loaiQua === 'Phần mềm') giuQuyen(p); else p.giuCho = true; }
      capNhat(); return loi(`${tenHang(sku)} chỉ còn ${so(khaDungQua(p.kho, sku, dong[0].chu))}, không đủ ${so(sl)}. Chọn quà khác.`);
    }
    p.dong = dong; p.giaTri = tong(dong, (x) => x.sl * x.gia); if (sku !== cu.qua.sku) p.qua.doiTu = cu.qua.sku; p.qua.sku = sku; p.qua.sl = sl; p.trangThai = 'Nháp'; p.duyet = [];
    p.noiDung = `Tặng ${so(sl)} ${tenHang(sku)} cho ${p.dich}${d ? `, kèm đơn ${d.ma}` : ''}`;
    K.ghiSu(p, nguoi, 'Đổi quà', cu.tt, 'Nháp', `Trước: ${so(cu.qua.sl)} ${tenHang(cu.qua.sku)}. Sau: ${so(sl)} ${tenHang(sku)}.`); if (d) { d.choQua = false; ghiDon(d, nguoi, 'Đổi quà', `${tenHang(cu.qua.sku)} sang ${tenHang(sku)}`); }
    return guiQua(p, nguoi, daDuyet);
  }
  function khongTangKem(ma, nguoi) { const p = K.phieu(ma); const d = don(p.qua.don); if (['Hoàn tất', 'Đang thực hiện'].includes(p.trangThai)) return loi('Quà đã giao hoặc đang cấp.'); dongYcQua(p, 'Sale chọn không tặng kèm.', nguoi); if (d) { if (p.qua.loaiQua === 'Vật lý') d.khongQua = true; d.choQua = false; ghiDon(d, nguoi, 'Không tặng kèm', p.dong[0].ten); } capNhat(); return { ok: true, phieu: p }; }
  function choQuaDuyet(maDon, nguoi) { const d = don(maDon); d.choQua = true; ghiDon(d, nguoi, 'Chờ duyệt quà rồi mới xuất'); capNhat(); return { ok: true }; }
  function themQua(maDon, o, nguoi) { const d = don(maDon); if (!donDangGiu(d)) return loi('Đơn này không thêm quà được.'); const r = taoYcQua(Object.assign({ hinhThuc: 'Kèm đơn', don: maDon, lyDo: 'Quà kèm đơn ' + maDon }, o), nguoi); if (r.ok) { if (!K.laPhanMem(o.sku)) d.khongQua = false; ghiDon(d, nguoi, 'Thêm quà kèm đơn', `${so(o.sl)} ${tenHang(o.sku)}`); K.luu(); } return r; }
  function xuatQua(maPhieu, dsQuet, nguoi) {
    const p = K.phieu(maPhieu); const q = K.kiemQuyen(nguoi, { thaoTac: 'xacNhan', nghiepVu: 'qua', kho: p.kho, mucDich: 'gift', quaCongTy: K.laQuaCongTy(p) }); if (!q.ok) return q;
    const r = ganQuet([p], dsQuet); if (r) return loi(r);
    return K.ghiSoNgay(maPhieu, nguoi);
  }

  // ---------- Quyền lợi số ----------
  const TT_QUYEN = ['Khả dụng', 'Đã giữ', 'Đang cấp', 'Lỗi cấp', 'Chưa xác định', 'Đã cấp', 'Đã kích hoạt', 'Hết hạn', 'Đã thu hồi'];
  const goi = (sku) => nx().goi.find((g) => g.sku === sku) || null;
  function khaiBaoGoi(x) {
    const l = []; const s = K.sku(x.sku); if (!s || s.banChat !== 'Phần mềm') l.push('Chọn SKU phần mềm.'); else if (goi(x.sku)) l.push(`${x.sku} đã khai báo gói.`);
    if (!String(x.ncc || '').trim()) l.push('Nhập nhà cung cấp.'); if (x.kieu === 'Tự cấp' && !nguyenDuong(x.hanMuc)) l.push('Nhập hạn mức tự cấp.'); if (!nguyenDuong(x.thoiHan)) l.push('Thời hạn phải là số tháng lớn hơn 0.'); if (!(x.gia > 0)) l.push('Nhập giá trị mỗi gói.'); if (x.dungLai && !x.thuHoi) l.push('Gói dùng lại được thì phải cho thu hồi.');
    if (l.length) return loi(...l); const g = Object.assign({ ten: s.name, nhap: 0, kySo: /chữ ký số/i.test(s.name) }, x, { ncc: x.ncc.trim() }); nx().goi.push(g); K.luu(); return { ok: true, goi: g };
  }
  function soDuGoi(g) {
    if (!g) return { khaDung: 0 };
    const r = {}; TT_QUYEN.forEach((t) => { r[t] = tong(nx().quyen.filter((q) => q.sku === g.sku && q.tt === t), (q) => q.sl); });
    const dung = tong(TT_QUYEN.slice(1), (t) => (t === 'Đã thu hồi' && g.dungLai ? 0 : r[t]));
    r.tong = g.kieu === 'Tự cấp' ? g.hanMuc : g.nhap; r.khaDung = Math.max(0, r.tong - dung); r['Khả dụng'] = r.khaDung; return r;
  }
  function datTtQuyen(q, sau, viec, yKien, nguoi) { q.log.push({ luc: bayGio(), nguoi: nguoi ? K.ten(nguoi) : 'Hệ thống Kho', viec, truoc: q.tt, sau, yKien: yKien || '' }); q.tt = sau; const m = K.timMa(q.ma); if (m) m.trangThai = sau; }
  function giuQuyen(p) {
    if (nx().quyen.some((q) => q.yc === p.ma && q.tt === 'Đã giữ')) return;
    const x = p.dong[0]; const m = K.sinhMa('ENT', x.sku, 1, { trangThai: 'Đã giữ' })[0];
    nx().quyen.unshift({ ma: m.ma, sku: x.sku, sl: x.sl, tt: 'Khả dụng', yc: p.ma, don: p.qua.don, nguoiNhan: p.dich, kho: p.kho, gd: '', lan: 0, log: [] }); datTtQuyen(nx().quyen[0], 'Đã giữ', 'Giữ quyền', 'Theo ' + p.ma);
  }
  function guiCap(p) {
    const q = nx().quyen.find((x) => x.yc === p.ma && x.tt === 'Đã giữ'); if (!q) return;
    q.gd = 'GD-' + q.ma.slice(3); q.lan = 1; datTtQuyen(q, 'Đang cấp', 'Gửi nhà cung cấp', `Mã giao dịch ${q.gd}, lần 1.`); const t = p.trangThai; p.trangThai = 'Đang thực hiện'; K.ghiSu(p, '', 'Gửi cấp quyền', t, 'Đang thực hiện', q.gd);
  }
  const quyen = (ma) => nx().quyen.find((q) => q.ma === ma) || null;
  // kq: dat, thatBai, chuaRo. Dùng cho cả kết quả trả về và kết quả đối soát.
  function ketQuaCap(ma, kq, nguoi) {
    const q = quyen(ma); if (!q || !['Đang cấp', 'Chưa xác định'].includes(q.tt)) return loi('Quyền này không chờ kết quả.');
    const p = K.phieu(q.yc); const dx = q.tt === 'Chưa xác định' || q.doiSoatLai;
    if (kq === 'dat') { q.capLuc = bayGio(); q.doiSoatLai = false; datTtQuyen(q, 'Đã cấp', dx ? 'Đối soát: đã cấp' : 'Nhà cung cấp báo thành công', q.gd, nguoi); if (p && p.trangThai === 'Đang thực hiện') { p.trangThai = 'Hoàn tất'; K.ghiSu(p, '', 'Đã cấp quyền', 'Đang thực hiện', 'Hoàn tất', q.ma); } } else if (kq === 'chuaRo') {
      if (dx) { q.doiSoatLai = true; datTtQuyen(q, 'Đang cấp', 'Đối soát: vẫn chưa rõ', 'Giữ quyền, không cấp lại, đối soát lại vào ngày sau.', nguoi); } else datTtQuyen(q, 'Chưa xác định', 'Chưa nhận được kết quả', 'Phải đối soát trước khi cấp lại.', nguoi);
    } else if (q.lan >= nx().cauHinh.soLanThu) {
      q.doiSoatLai = false; datTtQuyen(q, 'Đã nhả', 'Cấp thất bại, nhả quyền', `Đã thử ${q.lan} lần với ${q.gd}.`, nguoi);
      if (p) { const t = p.trangThai; p.trangThai = 'Đã hủy'; K.ghiSu(p, '', 'Cấp quyền thất bại, đã nhả quyền', t, 'Đã hủy', `Đã thử ${q.lan} lần. Báo ${K.ten(p.nguoiLap)}.`); }
    } else { q.doiSoatLai = false; datTtQuyen(q, 'Lỗi cấp', dx ? 'Đối soát: chưa cấp' : 'Nhà cung cấp báo thất bại', `Lần ${q.lan}/${nx().cauHinh.soLanThu}. Thử lại sau ${[5, 30][q.lan - 1] || 60} phút.`, nguoi); }
    K.luu(); return { ok: true, quyen: q };
  }
  function thuLai(ma, nguoi) { const q = quyen(ma); if (!q || q.tt !== 'Lỗi cấp') return loi('Chỉ thử lại khi kết quả đã rõ là thất bại.'); q.lan += 1; datTtQuyen(q, 'Đang cấp', 'Thử lại', `Cùng mã giao dịch ${q.gd}, lần ${q.lan}.`, nguoi); K.luu(); return { ok: true, quyen: q }; }
  function kichHoat(ma) { const q = quyen(ma); if (!q || q.tt !== 'Đã cấp') return loi('Chỉ ghi nhận kích hoạt cho quyền đã cấp.'); q.kichHoat = bayGio(); const h = new Date(); h.setMonth(h.getMonth() + goi(q.sku).thoiHan); q.hetHan = h.toISOString(); datTtQuyen(q, 'Đã kích hoạt', 'Người nhận kích hoạt'); K.luu(); return { ok: true, quyen: q }; }
  function hetHanQuyen() { nx().quyen.filter((q) => ['Đã cấp', 'Đã kích hoạt'].includes(q.tt) && q.hetHan && q.hetHan < bayGio()).forEach((q) => datTtQuyen(q, 'Hết hạn', 'Hết hạn', 'Không hoàn số dư.')); }
  function duocThuHoi(q) { const g = goi(q.sku); if (!['Đã cấp', 'Đã kích hoạt'].includes(q.tt)) return { ok: false, loi: 'Chỉ thu hồi quyền đã cấp hoặc đã kích hoạt.' }; return g.thuHoi ? { ok: true } : { ok: false, loi: `${g.ten} không khai báo cho thu hồi.` }; }
  function thuHoi(ma, nguoi, lyDo, vanBan) {
    const q = quyen(ma); const k = duocThuHoi(q); if (!k.ok) return loi(k.loi); const g = goi(q.sku);
    if (!String(lyDo || '').trim()) return loi('Nhập lý do thu hồi.'); if (g.kySo && !String(vanBan || '').trim()) return loi('Chữ ký số chỉ thu hồi khi có văn bản của thuê bao hoặc căn cứ luật định. Nhập số văn bản.');
    datTtQuyen(q, 'Đã thu hồi', 'Thu hồi qua nhà cung cấp', `${lyDo.trim()}${vanBan ? ` Văn bản: ${vanBan.trim()}.` : ''} ${g.dungLai ? 'Đã hoàn số dư.' : 'Không hoàn số dư.'}`, nguoi); K.luu(); return { ok: true, quyen: q };
  }
  // Chỉ ghi chênh lệch, không tự sửa sổ
  function doiSoat(nguoi) {
    const ds = nx().quyen.filter((q) => ['Đang cấp', 'Chưa xác định', 'Đã cấp', 'Đã kích hoạt'].includes(q.tt)); const lech = [];
    ds.forEach((q) => { if (q.tt === 'Chưa xác định' || q.doiSoatLai) lech.push({ ma: q.ma, so: q.tt, ncc: 'Chưa có kết quả' }); else if (q.lechNcc) lech.push({ ma: q.ma, so: q.tt, ncc: q.lechNcc }); });
    const b = { luc: bayGio(), nguoi: nguoi ? K.ten(nguoi) : 'Hệ thống Kho', soDong: ds.length, lech }; nx().doiSoat.unshift(b); K.luu(); return b;
  }

  // ---------- Nhập kho ----------
  const NGUON_NHAP = { nhapMua: 'Mua mới', nhapTang: 'Nhận tặng, tài trợ', nhapHoan: 'Nhập hoàn' };
  const TEN_CT = { nhapMua: 'Hóa đơn hoặc phiếu giao hàng', nhapQuyen: 'Hóa đơn hoặc phiếu giao hàng', nhapTang: 'Biên bản hoặc văn bản tặng', nhapHoan: 'Phiếu xuất gốc' };
  const dongTrong = (sku) => ({ sku: sku || '', slCt: 1, sl: 1, lyDoThieu: '', gia: sku ? giaVon(KHO0, sku) : 0, vat: 10, bh: '', serial: [], dsMa: [], pb: { sale: 0, gift: 0, internal: 0 } });
  const thanhTien = (r) => Math.round((Number(r.sl) || 0) * (Number(r.gia) || 0));
  function daHoan(maGoc, boQua) { const m = {}; K.doc().phieu.filter((p) => p.loai === 'nhapHoan' && p.chungTuNguon === maGoc && p.ma !== boQua && !['Đã hủy', 'Từ chối'].includes(p.trangThai)).forEach((p) => p.dong.forEach((d) => { const k = [d.sku, d.mucDich || p.mucDich, K.chuCua(d)].join('|'); m[k] = m[k] || { sl: 0, ma: [] }; m[k].sl += Math.abs(d.sl); m[k].ma.push(...K.maCuaDong(d)); })); return m; }
  // Dòng nhập hoàn lấy từ phiếu xuất gốc, trừ phần đã hoàn trước đó
  function dongHoan(maGoc, boQua) {
    const g = K.phieu(maGoc); if (!g) return []; const da = daHoan(maGoc, boQua);
    return g.dong.map((d) => { const md = d.mucDich || g.mucDich; const c = da[[d.sku, md, K.chuCua(d)].join('|')] || { sl: 0, ma: [] }; return { sku: d.sku, mucDich: md, chu: K.chuCua(d), slGoc: Math.abs(d.sl), con: Math.max(0, Math.abs(d.sl) - c.sl), gia: d.gia, ma: laChiec(d.sku) ? K.maCuaDong(d).filter((m) => !c.ma.includes(m)) : [], dat: 0, khongDat: 0, maDat: [], maKhong: [] }; }).filter((x) => x.con > 0);
  }
  function daNhapTheoCt(o, sku) { return tong(K.doc().phieu.filter((p) => p.loai === o.loai && p.ma !== o.ma && p.nguon === o.ncc && chuan(p.chungTuNguon) === chuan(o.chungTu) && !['Đã hủy', 'Từ chối'].includes(p.trangThai)), (p) => tong(p.dong.filter((d) => d.sku === sku), (d) => Math.abs(d.sl))); }
  const slNhap = (o) => (o.loai === 'nhapHoan' ? tong(o.dong, (r) => r.dat + r.khongDat) : tong(o.dong, (r) => Number(r.sl) || 0));
  const giaTriNhap = (o) => (o.loai === 'nhapHoan' ? tong(o.dong, (r) => (r.dat + r.khongDat) * r.gia) : tong(o.dong, thanhTien));
  function kiemNhap(o, nguoi) {
    const l = []; const them = (noiDung, dong, cot) => l.push({ noiDung, dong, cot }); const serialPhieu = new Map();
    if (!K.kho(o.kho)) them('Chọn kho nhận.', 0, 'Kho nhận');
    if (o.loai === 'nhapHoan') {
      const g = K.phieu(o.goc); if (!g) them('Chọn phiếu xuất gốc.', 0, 'Chứng từ nguồn'); else if (!slNhap(o)) them('Nhập số lượng khách trả.', 0, 'Dòng hàng');
      if (g) kiemTraHang(o, g).forEach((x) => them(x, 0, 'Điều kiện trả hàng'));
      if (g) { const con = dongHoan(o.goc, o.ma); o.dong.forEach((r, i) => { const c = con.find((x) => x.sku === r.sku && x.mucDich === r.mucDich && x.chu === r.chu); if (!nguyenHoac0(r.dat) || !nguyenHoac0(r.khongDat)) them('số lượng phải là số nguyên từ 0.', i + 1, 'Số lượng'); else if (r.dat + r.khongDat > (c ? c.con : 0)) them(`trả ${so(r.dat + r.khongDat)}, phiếu gốc chỉ còn ${so(c ? c.con : 0)} chưa hoàn.`, i + 1, 'Số lượng'); }); }
      const q = K.kiemQuyen(nguoi, { thaoTac: 'lap', nghiepVu: 'nhap', kho: o.kho }); if (!q.ok) them(q.loi[0], 0, 'Quyền');
      if (K.chiNoiBo(nguoi) && (o.loai === 'nhapQuyen' || o.dong.some((r) => Object.entries(r.pb || {}).some(([k, v]) => k !== 'internal' && Number(v) > 0) || (r.mucDich && r.mucDich !== 'internal')))) them('Hành chính chỉ lập phiếu nhập cho hàng tài sản nội bộ.', 0, 'Quyền');
      return l;
    }
    if (o.loai !== 'nhapMua' && !String(o.ncc || '').trim()) them(o.loai === 'nhapTang' ? 'Nhập đơn vị tặng.' : 'Chọn nhà cung cấp.', 0, 'Nhà cung cấp');
    if (!String(o.chungTu || '').trim()) them(`Nhập số ${chuan(TEN_CT[o.loai])}.`, 0, 'Chứng từ nguồn');
    if (o.loai === 'nhapTang' && !o.file) them('Đính kèm biên bản hoặc văn bản tặng.', 0, 'File chứng từ');
    if (!o.dong.length) them('Phiếu chưa có dòng hàng.', 0, 'Dòng hàng');
    const daCo = new Set();
    o.dong.forEach((r, i) => {
      const n = i + 1; const s = K.sku(r.sku); const loi1 = (nd, cot) => them(nd, n, cot);
      if (!s) { loi1(r.sku ? `${r.sku} không có trong danh mục.` : 'chưa chọn mặt hàng.', 'SKU'); return; }
      if (s.status === 'Ngừng dùng') loi1(`${r.sku} đã ngừng dùng.`, 'SKU');
      if (daCo.has(r.sku)) loi1(`${r.sku} bị lặp, gộp vào một dòng.`, 'SKU'); daCo.add(r.sku);
      const pm = s.banChat === 'Phần mềm';
      if (pm !== (o.loai === 'nhapQuyen')) loi1(pm ? 'gói phần mềm tiếp nhận ở mục Tiếp nhận quyền phần mềm.' : 'mặt hàng này không phải gói phần mềm.', 'SKU');
      if (!nguyenDuong(r.slCt)) loi1('số theo chứng từ phải là số nguyên lớn hơn 0.', 'Theo chứng từ');
      if (!nguyenDuong(r.sl)) loi1('số thực nhập phải là số nguyên lớn hơn 0.', 'Thực nhập');
      if (r.sl > r.slCt) loi1('thực nhập nhiều hơn chứng từ. Để riêng phần thừa, có chứng từ bổ sung mới nhập.', 'Thực nhập');
      if (r.sl < r.slCt && !String(r.lyDoThieu || '').trim()) loi1('nhập lý do nhận thiếu.', 'Lý do nhận thiếu');
      const cu = o.chungTu ? daNhapTheoCt(o, r.sku) : 0; if (cu && cu + r.sl > r.slCt) loi1(`chứng từ này đã nhập ${so(cu)}, thêm ${so(r.sl)} sẽ vượt ${so(r.slCt)}.`, 'Thực nhập');
      if (!(r.gia > 0)) loi1(o.loai === 'nhapTang' ? 'nhập giá trị theo biên bản hoặc giá thị trường.' : 'nhập đơn giá.', 'Đơn giá');
      if (![0, 5, 8, 10].includes(Number(r.vat))) loi1('thuế suất chỉ nhận 0, 5, 8 hoặc 10%.', 'Thuế suất');
      if (pm) { if (!goi(r.sku)) loi1('chưa khai báo gói trong Sổ quyền lợi số.', 'SKU'); else if (goi(r.sku).kieu === 'Tự cấp') loi1('gói tự cấp theo hạn mức, không tiếp nhận ở đây.', 'SKU'); return; }
      const pb = r.pb; const t = tong(Object.keys(pb), (k) => Number(pb[k]) || 0);
      if (Object.keys(pb).some((k) => !nguyenHoac0(pb[k]))) loi1('số phân bổ phải là số nguyên từ 0.', 'Phân bổ'); else if (t !== r.sl) loi1(`phân bổ ${so(t)}, phải bằng thực nhập ${so(r.sl)}.`, 'Phân bổ');
      if (cap1(o.kho) && pb.sale > 0) loi1('kho đại lý không lập phiếu nhập hàng bán. Hàng của công ty nhận ở mục Yêu cầu cấp hàng.', 'Phân bổ');
      Object.keys(pb).filter((k) => pb[k] > 0 && !(k === 'sale' && cap1(o.kho))).forEach((k) => { const q = K.kiemQuyen(nguoi, { thaoTac: 'lap', nghiepVu: 'nhap', kho: o.kho, mucDich: k }); if (!q.ok) loi1(q.loi[0], 'Phân bổ'); });
      if (laChiec(r.sku)) {
        const ds = r.serial.map((x) => x.trim()).filter(Boolean); if (s.needSerial && ds.length !== r.sl) loi1(`có ${so(ds.length)} Serial, cần ${so(r.sl)}.`, 'Serial'); else if (!s.needSerial && ds.length > r.sl) loi1(`có ${so(ds.length)} Serial, nhiều hơn thực nhập.`, 'Serial');
        ds.forEach((x) => { if (serialPhieu.has(chuan(x))) loi1(`Serial ${x} trùng trong phiếu (dòng ${serialPhieu.get(chuan(x))}).`, 'Serial'); serialPhieu.set(chuan(x), n); const m = K.timMa(x); if (m && m.hieuLuc !== 'Đã hủy' && !r.dsMa.includes(m.ma)) loi1(`Serial ${x} đã có trong hệ thống (${m.ma}).`, 'Serial'); });
      }
    });
    return l;
  }
  const nguyenHoac0 = (n) => Number.isInteger(Number(n)) && Number(n) >= 0;
  const gonLoi = (l) => l.map((x) => (x.dong ? `Dòng ${x.dong}, ${chuan(x.cot)}: ${x.noiDung}` : x.noiDung));
  // ---------- Chính sách do Quản trị cấu hình ----------
  const QUA_KEM = ['Quyết định theo từng phiếu', 'Bắt buộc thu lại quà', 'Khách được giữ quà'];
  const LOAI_TRU_BH = 'rơi vỡ, vào nước, tự tháo sửa, mất tem hoặc Serial';
  function chinhSach() {
    const c = nx().cauHinh;
    return { traNgay: c.traNgay == null ? 7 : c.traNgay, traNhomCam: c.traNhomCam || [], traSoKichHoat: c.traSoKichHoat !== false, traQua: c.traQua || QUA_KEM[1], hanMucQua: c.hanMucQua, hanMucNguoiNhan: c.hanMucNguoiNhan || 0, hanMucCt: c.hanMucCt || 0, ngayCham: c.ngayCham || 90, nhacGiu: c.nhacGiu || 7, hanGiao: c.hanGiao || 3, hanNgoaiLe: c.hanNgoaiLe || 3, hanPhanHoi: c.hanPhanHoi || 5, khauTruThue: c.khauTruThue !== false, loaiTruBh: c.loaiTruBh || {} };
  }
  function luuChinhSach(o, nguoi) {
    if (!((K.nguoi(nguoi) || {}).vaiTro || []).includes('Quản trị')) return loi('Chỉ Quản trị đổi được chính sách.');
    if (['traNgay', 'hanMucQua', 'hanMucNguoiNhan', 'hanMucCt'].some((k) => !(o[k] >= 0))) return loi('Số ngày và hạn mức phải từ 0 trở lên.');
    if (!(Number.isInteger(o.ngayCham) && o.ngayCham > 0)) return loi('Số ngày chậm luân chuyển phải từ 1.');
    if (!(Number.isInteger(o.nhacGiu) && o.nhacGiu > 0)) return loi('Số ngày nhắc đơn giữ hàng phải từ 1.');
    if (['hanGiao', 'hanNgoaiLe', 'hanPhanHoi'].some((k) => o[k] !== undefined && !(Number.isInteger(o[k]) && o[k] > 0))) return loi('Hạn xử lý phải từ 1 ngày làm việc.');
    const truoc = JSON.stringify(chinhSach()); Object.assign(nx().cauHinh, o);
    K.ghiNhatKy(nguoi, 'Đổi chính sách nghiệp vụ', 'Giá vốn, trả hàng, hạn mức quà, đơn giữ hàng lâu, chậm luân chuyển, hạn xử lý', truoc, JSON.stringify(chinhSach())); K.luu(); return { ok: true };
  }
  // Điều kiện trả hàng bán. Phiếu sự cố đã duyệt trả thì không xét số ngày và nhóm hàng
  function kiemTraHang(o, g) {
    const l = []; if (g.loai !== 'xuatBan') return l;
    const cs = chinhSach(); const tra = o.dong.filter((r) => r.dat + r.khongDat > 0);
    if (!suCoTra(o)) {
      tra.forEach((r) => { const s = K.sku(r.sku) || {}; if (cs.traNhomCam.includes(s.group)) l.push(`${s.name} thuộc nhóm ${s.group} không nhận trả.`); });
    }
    const d = nx().don.find((x) => x.phieuXuat === g.ma);
    if (d && cs.traSoKichHoat) tra.filter((r) => nx().quyen.some((q) => q.don === d.ma && q.sku === r.sku && q.tt === 'Đã kích hoạt')).forEach((r) => l.push(`${(K.sku(r.sku) || {}).name || r.sku} đã kích hoạt nên không nhận trả.`));
    if (d && cs.traQua === QUA_KEM[1]) d.phieuQua.map((m) => K.phieu(m)).filter((q) => q && q.loai === 'xuatQua' && q.trangThai === 'Đã ghi sổ' && !K.doc().phieu.some((x) => x.loai === 'nhapHoan' && x.chungTuNguon === q.ma && !['Đã hủy', 'Từ chối'].includes(x.trangThai))).forEach((q) => l.push(`Đơn có quà kèm: lập nhập hoàn cho phiếu xuất quà ${q.ma} trước.`));
    return l;
  }
  // Quá số ngày được trả thì không chặn, báo cho người duyệt quyết định (UAT-KHO10-022)
  function quaHanTra(o, g) {
    if (!g || g.loai !== 'xuatBan' || suCoTra(o)) return '';
    const cs = chinhSach(); const ngay = Math.floor((Date.now() - new Date(g.ngayGhiSo)) / 86400000);
    return cs.traNgay && ngay > cs.traNgay ? `Quá hạn trả: phiếu xuất gốc đã ${so(ngay)} ngày, hạn trả ${so(cs.traNgay)} ngày.` : '';
  }
  // Phiếu sự cố đã duyệt phương án trả hàng mà phiếu nhập hoàn này thực hiện đúng
  function suCoTra(o) {
    if (o.loai !== 'nhapHoan') return null; const g = K.phieu(o.goc); if (!g) return null;
    const tra = o.dong.filter((r) => r.dat + r.khongDat > 0); if (tra.length !== 1) return null; const r = tra[0];
    return K.doc().phieu.find((p) => p.loai === 'ycSuCo' && p.sc && p.sc.phuongAn === 'tra' && ['Đã duyệt', 'Đang thực hiện'].includes(p.trangThai) && p.kho === o.kho && p.sc.sku === r.sku && p.dong[0].sl === r.dat + r.khongDat
      && (p.sc.goc ? p.sc.goc === g.ma : g.dich === p.sc.chu) && (!p.sc.maHang || !laChiec(r.sku) || [...(r.maDat || []), ...(r.maKhong || [])].includes(p.sc.maHang))) || null;
  }
  // Phiếu nào tự ghi sổ, phiếu nào phải duyệt
  function dieuKienTuGhi(o, nguoi) {
    const c = K.cauHinhCho(K.doc(), o.loai, o.kho) || {}; const ds = []; const them = (dat, noiDung) => ds.push({ dat, noiDung }); const gt = giaTriNhap(o);
    const sc = suCoTra(o);
    if (sc && K.kiemQuyen(nguoi, { thaoTac: 'xacNhan', nghiepVu: 'nhap', kho: o.kho }).ok) return { ok: true, ds: [{ dat: true, noiDung: `Kế thừa duyệt của phiếu sự cố ${sc.ma}, không duyệt lại.` }] };
    them(c.cach === 'tuGhiSo', c.cach === 'tuGhiSo' ? `${K.tenLoai(o.loai)} được tự ghi sổ.` : `${K.tenLoai(o.loai)} luôn phải duyệt.`);
    const duCt = !!o.chungTu && (o.loai !== 'nhapTang' || !!o.file);
    if (o.loai !== 'nhapHoan') them(duCt, duCt ? 'Đủ chứng từ nguồn.' : 'Chưa đủ chứng từ nguồn.');
    them(gt < c.nguong, `Giá trị ${tien(gt)}, ${gt < c.nguong ? 'dưới' : 'từ'} ngưỡng ${tien(c.nguong)}${gt < c.nguong ? '' : ' trở lên'}.`);
    const md = o.loai === 'nhapHoan' || o.loai === 'nhapQuyen' ? ['gift'] : ['sale', 'gift', 'internal'].filter((k) => o.dong.some((r) => r.pb[k] > 0));
    const q = (md.length ? md : [null]).map((k) => K.kiemQuyen(nguoi, { thaoTac: 'xacNhan', nghiepVu: 'nhap', kho: o.kho, mucDich: k })).find((x) => !x.ok); them(!q, q ? q.loi[0] : 'Người lập đúng thẩm quyền.');
    return { ok: ds.every((x) => x.dat), ds };
  }
  function formCua(p) {
    if (p.form) return K.saoChep(Object.assign({ ma: p.ma, loai: p.loai, kho: p.kho, ncc: p.nguon, chungTu: p.chungTuNguon, goc: p.loai === 'nhapHoan' ? p.chungTuNguon : '', ghiChu: p.ghiChu || '' }, p.form));
    const o = { ma: p.ma, loai: p.loai, kho: p.kho, ncc: p.nguon, chungTu: p.chungTuNguon, file: p.trangThai === 'Bản nháp' ? '' : 'chung-tu.pdf', goc: '', ghiChu: '', dong: [] };
    if (p.loai === 'nhapHoan') { o.goc = K.phieu(p.chungTuNguon) ? p.chungTuNguon : ''; o.dong = o.goc ? dongHoan(o.goc, p.ma) : []; p.dong.forEach((d) => { const r = o.dong.find((x) => x.sku === d.sku); if (r) r.dat = Math.min(r.con, Math.abs(d.sl)); }); } else p.dong.forEach((d) => { const r = dongTrong(d.sku); Object.assign(r, { slCt: d.sl, sl: d.sl, gia: d.gia }); r.pb[d.mucDich || p.mucDich] = d.sl; o.dong.push(r); });
    return o;
  }
  function datNhap(p, o, sinhMaDk) {
    const chu = chuRieng(o.kho); const dong = [];
    o.dong.forEach((r) => {
      const s = K.sku(r.sku) || {}; const goc = { sku: r.sku, ten: s.name || r.sku, gia: Number(r.gia) || 0 };
      if (o.loai === 'nhapHoan') { [['dat', 'maDat', false], ['khongDat', 'maKhong', true]].forEach(([k, m, cl]) => { if (r[k]) dong.push(Object.assign({}, goc, { sl: r[k], mucDich: r.mucDich, chu: r.chu, cachLy: cl, dsMa: laChiec(r.sku) ? r[m].slice() : null, ma: '' })); }); return; }
      if (o.loai === 'nhapQuyen') { dong.push(Object.assign({}, goc, { sl: r.sl, slCt: r.slCt, ma: '' })); return; }
      if (sinhMaDk && laChiec(r.sku)) {
        r.dsMa.slice(r.sl).forEach((m) => { const v = K.timMa(m); if (v) v.hieuLuc = 'Đã hủy'; }); r.dsMa = r.dsMa.slice(0, r.sl);
        if (r.dsMa.length < r.sl) r.dsMa = r.dsMa.concat(K.sinhMa('UNT', r.sku, r.sl - r.dsMa.length, { hieuLuc: 'Dự kiến', trangThai: 'Chưa nhập kho' }).map((m) => m.ma));
        r.dsMa.forEach((m, i) => Object.assign(K.timMa(m), { serial: (r.serial[i] || '').trim(), kho: o.kho, chu, phieuNhap: p.ma, hanBh: r.bh || '' }));
      } else if (sinhMaDk && !K.doc().maVach.some((m) => m.sku === r.sku && m.loai === 'PRD' && ['Đang hiệu lực', 'Dự kiến'].includes(m.hieuLuc))) K.sinhMa('PRD', r.sku, 1, { hieuLuc: 'Dự kiến', phieuNhap: p.ma });
      let i = 0; const prd = laChiec(r.sku) ? '' : (K.doc().maVach.find((m) => m.sku === r.sku && m.loai === 'PRD' && ['Đang hiệu lực', 'Dự kiến'].includes(m.hieuLuc)) || {}).ma || '';
      ['sale', 'gift', 'internal'].forEach((k) => { const sl = Number(r.pb[k]) || 0; if (!sl) return; const ds = r.dsMa.slice(i, i + sl); i += sl; ds.forEach((m) => { K.timMa(m).mucDich = k; }); dong.push(Object.assign({}, goc, { sl, mucDich: k, chu, giaVon: nx().cauHinh.khauTruThue ? Math.round(r.gia / (1 + Number(r.vat) / 100)) : r.gia, dsMa: ds.length ? ds : null, ma: prd })); });
      if (!dong.some((x) => x.sku === r.sku)) dong.push(Object.assign({}, goc, { sl: Number(r.sl) || 0, mucDich: 'sale', chu, ma: '' }));
    });
    const g = o.goc ? K.phieu(o.goc) : null;
    Object.assign(p, { loai: o.loai, kho: o.kho, nguon: g ? g.dich : o.ncc, dich: K.tenKho(o.kho), chungTuNguon: o.loai === 'nhapHoan' ? o.goc : String(o.chungTu || '').trim(), dong, giaTri: giaTriNhap(o), ghiChu: o.ghiChu || '', chu, mucDich: o.loai === 'nhapQuyen' ? 'gift' : (dong[0] || {}).mucDich || 'sale', form: K.saoChep({ file: o.file || '', dong: o.dong, suCo: (suCoTra(o) || {}).ma || '' }) });
    p.noiDung = `${K.tenLoai(o.loai)}: ${o.dong.filter((r) => (r.sl || r.dat + r.khongDat)).map((r) => `${so(o.loai === 'nhapHoan' ? r.dat + r.khongDat : r.sl)} ${tenHang(r.sku)}`).join(', ') || 'chưa có dòng hàng'}`;
  }
  function luuNhap(o, nguoi, gui) {
    o = K.saoChep(o); if (gui) { const l = kiemNhap(o, nguoi); if (l.length) return { ok: false, loi: gonLoi(l), ds: l }; }
    let p = o.ma ? K.phieu(o.ma) : null; if (p && p.trangThai !== 'Bản nháp') return loi('Chỉ sửa được phiếu ở trạng thái Bản nháp.');
    if (p && p.nguoiLap !== nguoi) return loi('Chỉ người lập được sửa phiếu này.');
    if (!K.kho(o.kho)) return loi('Chọn kho nhận.');
    if (!p) p = K.taoPhieu({ ma: K.soPhieuMoi('PN'), loai: o.loai, kho: o.kho, nguoiLap: nguoi, dong: [] });
    datNhap(p, o, gui);
    p.luuY = o.loai === 'nhapHoan' ? quaHanTra(o, K.phieu(o.goc)) : '';
    if (!gui) { K.ghiSu(p, nguoi, 'Lưu nháp', 'Bản nháp', 'Bản nháp'); K.luu(); return { ok: true, phieu: p }; }
    if (dieuKienTuGhi(o, nguoi).ok) { const r = K.ghiSoNgay(p.ma, nguoi); return r.ok ? { ok: true, phieu: p, daGhi: true } : r; }
    const r = K.guiDuyet(p.ma, nguoi); return r.ok ? { ok: true, phieu: p } : r;
  }
  // Đọc danh sách dán từ Excel hoặc file .csv. Còn một lỗi thì chưa đưa dòng nào vào phiếu.
  const COT_EXCEL = ['SKU hoặc Barcode', 'Serial', 'Số lượng theo chứng từ', 'Số lượng thực nhập', 'Lý do nhận thiếu', 'Đơn giá', 'Thuế suất', 'Hạn bảo hành', 'Phân bổ hàng bán', 'Phân bổ quà tặng', 'Phân bổ tài sản nội bộ'];
  function tachDong(s) { const ra = []; let o = ''; let trong = false; const ng = s.includes('\t') ? '\t' : s.split(';').length > s.split(',').length ? ';' : ','; for (let i = 0; i < s.length; i++) { const c = s[i]; if (c === '"') { if (trong && s[i + 1] === '"') { o += '"'; i++; } else trong = !trong; } else if (c === ng && !trong) { ra.push(o.trim()); o = ''; } else o += c; } ra.push(o.trim()); return ra; }
  function docExcel(chu, o, nguoi) {
    const ds = String(chu || '').replace(/^\uFEFF/, '').split(/\r?\n/).filter((x) => x.trim()); if (!ds.length) return { ok: false, tep: 'File chưa có dữ liệu.' };
    const dau = tachDong(ds[0]).map(K.boDau); const sai = COT_EXCEL.filter((c, i) => dau[i] !== K.boDau(c)); if (sai.length) return { ok: false, tep: `File sai mẫu. Thiếu hoặc sai thứ tự cột: ${sai.join(', ')}. Tải file mẫu để nhập lại.` };
    const max = nx().cauHinh.maxDongExcel; if (ds.length - 1 > max) return { ok: false, tep: `File có ${so(ds.length - 1)} dòng, tối đa ${so(max)} dòng.` }; if (ds.length < 2) return { ok: false, tep: 'File chưa có dòng hàng.' };
    const soCua = (x) => (x === '' ? 0 : Number(String(x).replace(/[.\s%₫]/g, '').replace(',', '.'))); const l = []; const dong = ds.slice(1).map((x, i) => {
      const c = tachDong(x); const m = K.sku(c[0].toUpperCase()) ? null : K.timMa(c[0]); const sku = m ? m.sku : c[0].toUpperCase(); const y = dongTrong(''); Object.assign(y, { sku, serial: String(c[1] || '').split(/[|\s]+/).filter(Boolean), slCt: soCua(c[2]), sl: soCua(c[3]), lyDoThieu: c[4] || '', gia: soCua(c[5]), vat: soCua(c[6]), bh: '', pb: { sale: soCua(c[8] || ''), gift: soCua(c[9] || ''), internal: soCua(c[10] || '') } });
      const nd = String(c[7] || '').match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/); if (c[7] && !nd) l.push({ dong: i + 1, cot: 'Hạn bảo hành', noiDung: 'ghi theo dạng ngày/tháng/năm.' }); else if (nd) y.bh = `${nd[3]}-${nd[2].padStart(2, '0')}-${nd[1].padStart(2, '0')}`; return y;
    });
    const thu = Object.assign({}, o, { dong }); l.push(...kiemNhap(thu, nguoi).filter((x) => x.dong)); l.sort((a, b) => a.dong - b.dong);
    return { ok: !l.length, dong, loi: l };
  }

  // ---------- Cập nhật theo phiếu ----------
  function sauGhiSo(p) {
    const g = p.goc ? K.phieu(p.goc) : null; const dao = p.loai === 'dao'; const kieu = dao && g ? g.loai : p.loai;
    const nhap = /^nhap/.test(kieu);
    if (nhap && kieu !== 'nhapQuyen') {
      // Gộp các dòng cùng SKU, cùng chủ sở hữu rồi mới tính bình quân gia quyền di động
      const gom = new Map(); p.dong.forEach((d) => { const k = d.sku + '|' + K.chuCua(d); const x = gom.get(k) || { sku: d.sku, chu: K.chuCua(d), sl: 0, tien: 0 }; x.sl += Math.abs(d.sl); x.tien += Math.abs(d.sl) * (d.giaVon || d.gia); gom.set(k, x); });
      gom.forEach((x) => {
        const q = tong(K.doc().ton.filter((t) => t.kho === p.kho && t.sku === x.sku && K.chuCua(t) === x.chu), (t) => t.ton); const cu = giaVon(p.kho, x.sku, x.chu) || x.tien / x.sl;
        if (q > 0) nx().giaVon[`${p.kho}|${x.sku}|${x.chu}`] = Math.max(0, Math.round(dao ? ((q + x.sl) * cu - x.tien) / q : ((q - x.sl) * cu + x.tien) / q));
      });
    }
    if (kieu === 'nhapQuyen') p.dong.forEach((d) => { const x = goi(d.sku); if (x) x.nhap += (dao ? -1 : 1) * Math.abs(d.sl); });
    const datMa = (d, them) => K.maCuaDong(d).forEach((m) => { const v = K.timMa(m); if (v && v.loai === 'UNT') Object.assign(v, them); });
    // Đảo thanh lý hoặc báo mất thì mã dùng lại được
    if (dao && g && ['thanhLy', 'baoMat'].includes(g.loai)) p.dong.forEach((d) => K.maCuaDong(d).map(K.timMa).filter((v) => v && v.loai === 'UNT').forEach((v) => { v.hieuLuc = 'Đang hiệu lực'; if (v.trangThai === 'Mất, hỏng hẳn') v.trangThai = 'Trong kho'; }));
    p.dong.forEach((d) => {
      const o = { kho: p.kho, mucDich: d.mucDich || p.mucDich, chu: K.chuCua(d) };
      if (nhap && !dao && kieu !== 'nhapQuyen' && laChiec(d.sku) && !K.maCuaDong(d).length) d.dsMa = K.sinhMa('UNT', d.sku, Math.abs(d.sl), Object.assign({ phieuNhap: p.ma }, o)).map((m) => m.ma);
      if (nhap && !dao) datMa(d, Object.assign(o, { trangThai: d.cachLy ? 'Cách ly' : 'Trong kho', nguoiGiu: '', giuCho: '' }));
      else if (p.dot) datMa(d, { trangThai: 'Đang vận chuyển', kho: p.dot.khoNhan, giuCho: p.ma, nguoiGiu: '' });
      else if (p.dotGiao) datMa(d, Object.assign(o, { trangThai: d.cachLy ? 'Cách ly' : 'Trong kho', giuCho: '', nguoiGiu: '' }));
      else if (nhap) datMa(d, { trangThai: 'Đã đảo nhập', hieuLuc: g.loai === 'nhapHoan' ? 'Đang hiệu lực' : 'Ngừng dùng' });
      // Mã thiếu theo kiểm kê phải đổi trạng thái ngay, để bước đồng bộ mã không gỡ thêm mã khác
      else if (kieu === 'dieuChinhKiemKe' && d.dsMa && (d.huong === -1 || dao)) datMa(d, dao ? { trangThai: d.cachLy ? 'Cách ly' : 'Trong kho' } : { trangThai: 'Mất / Thanh lý', nguoiGiu: '', giuCho: '' });
      else if (['xuatBan', 'xuatQua'].includes(kieu)) datMa(d, dao ? Object.assign(o, { trangThai: 'Trong kho', nguoiGiu: '' }) : { trangThai: kieu === 'xuatBan' ? 'Đã bán' : 'Đã tặng', nguoiGiu: p.dich, giuCho: '' });
      else if (kieu === 'chuyenMucDich' && (laChiec(d.sku) || K.maCuaDong(d).length)) { const md = (t) => Object.keys(K.MUC_DICH).find((k) => K.MUC_DICH[k] === t); const tu = md(p.nguon) || p.mucDich; const den = md(p.dich); const co = K.maCuaDong(d).map(K.timMa).filter((v) => v && v.loai === 'UNT'); if (den) { const ds = co.length ? co : maTrongKho({ sku: d.sku, kho: p.kho, mucDich: tu, chu: o.chu }).filter((m) => m.trangThai === 'Trong kho' && !m.giuCho).slice(0, Math.abs(d.sl)); ds.forEach((m) => { m.mucDich = den; }); d.dsMa = ds.map((m) => m.ma); } }
    });
    if (p.loai === 'xuatQua') { const q = K.phieu(p.yeuCauNguon); if (q && q.trangThai === 'Đã duyệt') { q.trangThai = 'Hoàn tất'; K.ghiSu(q, '', 'Đã giao quà', 'Đã duyệt', 'Hoàn tất', p.ma); } }
    if (dao && kieu === 'xuatBan') { const d = nx().don.find((x) => x.phieuXuat === g.ma); if (d) { d.daXuat = false; d.phieuXuat = ''; d.phieuQua = []; d.dong.forEach((x) => { x.giu = {}; }); ghiDon(d, '', 'Đảo phiếu xuất', `${p.ma}. Đơn giữ hàng lại từ đầu.`); } }
  }
  K.nghe((su, p) => {
    if (!K.doc().nx) return;
    if (su === 'ghiSo') sauGhiSo(p);
    theoPhieu.forEach((f) => f(su, p));
    if (p.loai === 'ycQua' && p.qua) {
      if (su === 'tuChoi') { p.giuCho = false; nhaQua(p); } if (su === 'huy') { boPhieuQua(p, 'Yêu cầu quà bị hủy.'); nhaQua(p); const d = don(p.qua.don); if (d && p.qua.loaiQua === 'Vật lý') d.khongQua = true; }
      if (su === 'duyet' && p.qua.loaiQua === 'Phần mềm') { const d = don(p.qua.don); if (!d || d.daXuat || (!coHang(d) && d.tt === 'Đã xác nhận')) guiCap(p); }
    }
    capNhat();
  });

  // ---------- Dữ liệu mẫu ----------
  function taoMau(st) {
    const n = st.nx = { giaVon: {}, muc: {}, dangVe: [], but: [], don: [], goi: [], quyen: [], doiSoat: [], cauHinh: { khauTruThue: true, hanMucQua: 500000, nhacGiu: 7, maxDongExcel: 1000, soLanThu: 3 } };
    dangChay = true;
    const gv = { 'SP-TOK64': 285000, 'SP-TOK32': 210000, 'SP-TOK16': 165000, 'SP-HSM01': 18500000, 'SP-MBH01': 145000, 'SP-BALO1': 260000, 'SP-CHUOT': 190000, 'SP-LAP01': 22400000, 'SP-MON24': 4900000, 'SP-GHE01': 3200000, 'SP-CAP01': 60000 };
    st.khos.forEach((k) => Object.keys(gv).forEach((s) => { n.giaVon[`${k.ma}|${s}|${CT}`] = gv[s]; })); n.giaVon[`${KHO_MB}|SP-TOK64|ĐL Miền Bắc`] = 292000; n.giaVon[`${KHO_MB}|SP-CHUOT|ĐL Miền Bắc`] = 175000;
    const muc = (kho, sku, md, min, max) => { n.muc[khoaTon(kho, sku, md)] = { min, max }; };
    [['SP-TOK64', 'sale', 100, 600], ['SP-TOK32', 'sale', 150, 500], ['SP-TOK16', 'sale', 80, 300], ['SP-HSM01', 'sale', 5, 20], ['SP-MBH01', 'gift', 50, 400], ['SP-BALO1', 'gift', 30, 200], ['SP-CHUOT', 'gift', 20, 150], ['SP-LAP01', 'internal', 5, 30], ['SP-MON24', 'internal', 8, 40]].forEach((x) => muc(KHO0, ...x));
    [['SP-TOK64', 'sale', 30, 120], ['SP-TOK32', 'sale', 20, 100], ['SP-TOK16', 'sale', 15, 60], ['SP-MBH01', 'gift', 10, 60], ['SP-CHUOT', 'gift', 10, 40], ['SP-LAP01', 'internal', 1, 5]].forEach((x) => muc(KHO_MB, ...x)); muc('WH-C1-MN01', 'SP-TOK64', 'sale', 30, 120);
    // Hàng cách ly, tồn cấp 1 và hàng riêng của đại lý
    const cl = (kho, sku, md, sl) => { const t = K.dongTon(kho, sku, md, true); t.cachLy = Math.min(sl, t.ton); };
    if (!st.ton.some((t) => t.kho === KHO_MB && t.sku === 'SP-TOK16')) { K.dongTon(KHO_MB, 'SP-TOK16', 'sale', true); K.dongTon(KHO_MB, 'SP-LAP01', 'internal', true).ton = 2; K.dongTon(KHO_MB, 'SP-TOK64', 'sale', true, 'ĐL Miền Bắc').ton = 15; K.dongTon(KHO_MB, 'SP-CHUOT', 'gift', true, 'ĐL Miền Bắc').ton = 4; }
    [[KHO0, 'SP-TOK64', 'sale', 4], [KHO0, 'SP-TOK32', 'sale', 2], [KHO0, 'SP-MBH01', 'gift', 2], [KHO0, 'SP-CHUOT', 'gift', 1], [KHO0, 'SP-LAP01', 'internal', 1], [KHO_MB, 'SP-TOK64', 'sale', 2], [KHO_MB, 'SP-TOK32', 'sale', 1], [KHO_MB, 'SP-CHUOT', 'gift', 1]].forEach((x) => cl(...x));
    n.dangVe = [{ kho: KHO_MB, sku: 'SP-TOK64', mucDich: 'sale', sl: 60, ct: 'IS-202612-041', tu: 'Kho cấp 0', luc: truoc(9) }, { kho: KHO_MB, sku: 'SP-TOK32', mucDich: 'sale', sl: 3, ct: 'IS-202612-028', tu: 'Kho cấp 0', luc: truoc(16) }, { kho: KHO_MB, sku: 'SP-TOK16', mucDich: 'sale', sl: 5, ct: 'IS-202612-022', tu: 'Kho cấp 0', luc: truoc(24) }, { kho: KHO0, sku: 'SP-TOK64', mucDich: 'sale', sl: 10, ct: 'RET-10-MB-003', tu: 'ĐL Miền Bắc', luc: truoc(8) }, { kho: KHO0, sku: 'SP-TOK64', mucDich: 'sale', sl: 15, ct: 'RET-10-2026-005', tu: 'ĐL Miền Nam', luc: truoc(7) }];
    // Phát sinh cũ, trước khi có kho phiếu chung
    const but = (ngay, kho, sku, md, sl, ct, loai, kieu, nd) => n.but.push({ luc: truoc(ngay), kho, sku, mucDich: md, chu: CT, sl, ct, loai, kieu, nguoi: K.ten(thuKho(kho)), noiDung: nd });
    but(12, KHO0, 'SP-TOK64', 'sale', -60, 'IS-202612-041', 'Xuất điều chuyển', 'khac', 'Cấp cho ĐL Miền Bắc'); but(26, KHO0, 'SP-TOK64', 'sale', -2, 'KK-202612-001', 'Điều chỉnh sau kiểm kê', 'khac', 'Hao hụt đầu tháng'); but(11, KHO0, 'SP-TOK32', 'sale', -30, 'XB-202612-084', 'Xuất bán', 'xuatBan', 'Đơn DH-2026-0932');
    but(38, KHO0, 'SP-TOK64', 'sale', -36, 'XB-202611-052', 'Xuất bán', 'xuatBan', 'Đơn DH-2026-0855'); but(45, KHO0, 'SP-HSM01', 'sale', -2, 'XB-202611-047', 'Xuất bán', 'xuatBan', 'Đơn DH-2026-0840'); but(40, KHO0, 'SP-MBH01', 'gift', -12, 'XQ-202611-015', 'Xuất quà', 'xuatQua', 'Hội thảo khách hàng tháng 11'); but(23, KHO0, 'SP-MBH01', 'gift', 50, 'PN-202612-008', 'Nhập mua mới', 'khac', 'Mua quà sự kiện');
    but(10, KHO_MB, 'SP-TOK64', 'sale', -2, 'EXP-MB-044', 'Xuất bán', 'xuatBan', 'Đơn DH-MB-0912'); but(14, KHO_MB, 'SP-TOK64', 'sale', 30, 'RCV-MB-019', 'Nhận hàng điều chuyển', 'khac', 'Nhận từ kho cấp 0'); but(11, KHO_MB, 'SP-TOK32', 'sale', -12, 'EXP-MB-041', 'Xuất bán', 'xuatBan', 'Đơn của ĐL Bắc Ninh'); but(24, KHO_MB, 'SP-MBH01', 'gift', -2, 'GIFT-MB-004', 'Xuất quà', 'xuatQua', 'Công ty Sao Đông'); but(42, KHO_MB, 'SP-TOK64', 'sale', -11, 'EXP-MB-036', 'Xuất bán', 'xuatBan', 'Đơn DH-MB-0880');

    // Gói phần mềm
    const themSku = (sku, name, crm) => { if (!K.sku(sku)) st.skus.push({ sku, name, group: 'Gói phần mềm', uom: 'Gói', banChat: 'Phần mềm', method: 'Theo quyền lợi số', model: '', ncc: '', crm, coGiaoDich: true, status: 'Đang dùng', needSerial: false, warranty: 0 }); };
    themSku('SP-EXL1', 'Gói tiện ích Excel ký số 1 tháng', []); themSku('SP-HDDT12', 'Gói Hóa đơn điện tử 12 tháng', ['CRM-HDDT-12']);
    n.goi = [
      { sku: 'SP-CKSTX3', ten: 'Gói Chữ ký số từ xa 3 tháng', ncc: 'ERP CORE CA', kieu: 'Hữu hạn', nhap: 40, thoiHan: 3, gia: 180000, thuHoi: true, dungLai: false, kySo: true },
      { sku: 'SP-EXL1', ten: 'Gói tiện ích Excel ký số 1 tháng', ncc: 'ERP CORE Soft', kieu: 'Tự cấp', hanMuc: 100, thoiHan: 1, gia: 50000, thuHoi: true, dungLai: true, kySo: false },
      { sku: 'SP-HDDT12', ten: 'Gói Hóa đơn điện tử 12 tháng', ncc: 'ERP CORE Invoice', kieu: 'Hữu hạn', nhap: 25, thoiHan: 12, gia: 600000, thuHoi: false, dungLai: false, kySo: false }
    ];
    const q = (ma, sku, sl, tt, nguoiNhan, nguon, cap, kh, them) => {
      const thang = n.goi.find((g) => g.sku === sku).thoiHan; let hh = ''; if (kh != null) { const d = new Date(truoc(kh)); d.setMonth(d.getMonth() + thang); hh = d.toISOString(); }
      n.quyen.push(Object.assign({ ma, sku, sl, tt, yc: '', don: nguon, nguoiNhan, kho: KHO0, gd: 'GD-' + ma.slice(3), lan: 1, capLuc: cap == null ? '' : truoc(cap), kichHoat: kh == null ? '' : truoc(kh), hetHan: hh, log: [{ luc: truoc(cap == null ? 1 : cap), nguoi: 'Hệ thống Kho', viec: 'Cấp quyền theo ' + nguon, truoc: 'Đang cấp', sau: tt, yKien: '' }] }, them || {}));
      st.maVach.push({ ma, loai: 'ENT', sku, serial: '', nguon: 'Nội bộ', hieuLuc: 'Đang hiệu lực', kho: '', mucDich: '', trangThai: tt, nguoiGiu: nguoiNhan, giuCho: '', soLanIn: 0 });
    };
    q('ENT00090012', 'SP-CKSTX3', 1, 'Đã kích hoạt', 'Công ty TNHH Sao Việt', 'DH-2026-0935', 18, 17); q('ENT00090018', 'SP-CKSTX3', 2, 'Đã cấp', 'Công ty TNHH An Phát', 'DH-2026-0941', 10); q('ENT00010004', 'SP-HDDT12', 1, 'Đã kích hoạt', 'ĐL Miền Nam', 'YQ-202612-005', 26, 26, { lechNcc: 'Đã thu hồi' });
    q('ENT00040009', 'SP-EXL1', 1, 'Hết hạn', 'Công ty Quang Minh', 'DH-2026-0812', 57, 56); q('ENT00089941', 'SP-CKSTX3', 1, 'Đã thu hồi', 'Công ty Đại Nam', 'DH-2026-0900', 33); q('ENT00090021', 'SP-EXL1', 1, 'Lỗi cấp', 'Công ty Hưng Thịnh', 'DH-2026-0936', null); q('ENT00090022', 'SP-CKSTX3', 1, 'Chưa xác định', 'Công ty Tân Phú', 'DH-2026-0937', null);
    q('ENT00009011', 'SP-CKSTX3', 1, 'Đã kích hoạt', 'Công ty TNHH Sao Đông', 'DH-MB-0930', 10, 9, { kho: KHO_MB }); q('ENT00009014', 'SP-CKSTX3', 1, 'Đã cấp', 'Hộ KD An Nhiên', 'DH-MB-0941', 9, null, { kho: KHO_MB }); q('ENT00003900', 'SP-EXL1', 1, 'Hết hạn', 'Công ty Minh Hà', 'DH-MB-0871', 57, 56, { kho: KHO_MB });

    // Phiếu xuất cũ: gắn mã từng chiếc để nhập hoàn chọn đúng chiếc
    [['XB-202612-088', 'Công ty TNHH An Phát', 'Đã bán']].forEach(([ma, ben, tt]) => { const p = K.phieu(ma); if (p) p.dong.forEach((d) => { d.dsMa = K.sinhMa('UNT', d.sku, d.sl, { kho: p.kho, mucDich: 'sale', trangThai: tt, nguoiGiu: ben, soLanIn: 1 }).map((m) => { m.serial = 'SN-TOK64-' + m.ma.slice(3); return m.ma; }); }); });
    const hoan = K.phieu('PN-202612-026'); if (hoan && hoan.trangThai === 'Chờ duyệt') hoan.dong[0].dsMa = K.phieu('XB-202612-088').dong[0].dsMa.slice(0, 2);
    st.maVach.filter((m) => m.giuCho === 'DH-2026-0941').forEach((m) => { m.giuCho = 'DH-2026-0946'; });

    // Đơn bán
    const S = 'NV-0060';
    const d = (ma, khach, kho, dong, o) => { const x = Object.assign({ ma, khach, sdt: '0912 345 678', daiLy: '', kho, sale: S, tt: 'Nháp', ngay: truoc(6), dong: dong.map(([sku, sl, gia]) => ({ sku, sl, gia, sp: '', giu: {} })), dichVu: [], chonQua: [], canHd: true, hd: 'Chưa ký', log: [], phieuXuat: '', phieuQua: [], thanhToan: '', vanChuyen: '' }, o || {}); if (x.hd === 'Đang hiệu lực') x.hdMa = 'HD-' + ma.slice(3); x.log.push({ luc: x.ngay, nguoi: K.ten(x.sale), viec: 'Lập đơn nháp', yKien: '' }); n.don.push(x); return x; };
    const hl = { hd: 'Đang hiệu lực' };
    const xac = (x, ngay, giao) => { if (x.ngay > truoc(ngay)) x.ngay = x.log[0].luc = truoc(ngay + 0.2); x.tt = giao ? 'Đã xác nhận' : 'Chờ xác nhận'; x.xacNhanLuc = truoc(ngay); if (giao) x.banGiaoLuc = truoc(ngay - 0.1); tinhLaiGiu(); giuHang(x); x.log.push({ luc: x.xacNhanLuc, nguoi: K.ten(x.sale), viec: 'Xác nhận đơn', yKien: !coHang(x) ? 'Đơn chỉ có dịch vụ, không giữ hàng.' : thieuCua(x) ? `Đã giữ ${so(tong(x.dong, giuCua))}, còn thiếu ${so(thieuCua(x))}.` : `Đã giữ đủ ${so(tong(x.dong, (y) => y.sl))}.` }); if (giao) x.log.push({ luc: x.banGiaoLuc, nguoi: K.ten(x.sale), viec: 'Bàn giao cho Kho', yKien: '' }); };
    const qua = (x, sku, sl) => taoYcQua({ hinhThuc: 'Kèm đơn', don: x.ma, sku, sl, chuongTrinh: 'Tri ân quý 4', lyDo: 'Quà kèm đơn ' + x.ma }, S);
    const xg = d('DH-2026-0941', 'Công ty TNHH An Phát', KHO0, [['SP-TOK64', 12, 450000]], Object.assign({ ngay: truoc(13) }, hl)); Object.assign(xg, { tt: 'Đã xác nhận', daXuat: true, xuatLuc: truoc(10), xacNhanLuc: truoc(12), phieuXuat: 'XB-202612-088', thanhToan: 'Đã thanh toán', vanChuyen: 'Viettel Post' });
    const a1 = d('DH-2026-0946', 'Công ty CP Minh Long', KHO0, [['SP-TOK64', 20, 440000]], {}); xac(a1, 9, true);
    const a2 = d('DH-2026-0942', 'Công ty TNHH Thái Sơn', KHO0, [['SP-TOK32', 10, 330000]], hl); xac(a2, 6, true); qua(a2, 'SP-CKSTX3', 1);
    const a3 = d('DH-2026-0945', 'Công ty TNHH Sao Việt', KHO0, [['SP-TOK64', 12, 450000]], hl); xac(a3, 5, true); qua(a3, 'SP-BALO1', 1);
    const a4 = d('DH-2026-0944', 'Công ty CP Hoàng Gia', KHO0, [['SP-TOK64', 30, 430000], ['SP-HSM01', 1, 24500000]], hl); xac(a4, 4, true); qua(a4, 'SP-BALO1', 4);
    const a5 = d('DH-2026-0947', 'Công ty CP Đông Á', KHO0, [['SP-TOK32', 12, 330000]], hl); xac(a5, 3, true);
    const a6 = d('DH-2026-0948', 'Hộ kinh doanh Phúc Lộc', KHO0, [['SP-TOK16', 20, 260000]], { canHd: false }); xac(a6, 1, false);
    d('DH-2026-0949', 'Công ty TNHH Bình Minh', KHO0, [['SP-HSM01', 2, 24500000]], { chonQua: [{ sku: 'SP-MBH01', sl: 2 }], ngay: truoc(1) });
    const a7 = d('DH-2026-0950', 'Công ty TNHH Việt Tín', KHO0, [], Object.assign({ dichVu: ['Hóa đơn điện tử 12 tháng'] }, hl)); xac(a7, 2, true); qua(a7, 'SP-EXL1', 1);
    const dl = { daiLy: 'DL-MB01' };
    const b1 = d('DH-MB-0945', 'Công ty TNHH Sao Đông', KHO_MB, [['SP-TOK64', 4, 450000]], Object.assign({}, dl, hl)); xac(b1, 5, true); qua(b1, 'SP-MBH01', 1);
    const b2 = d('DH-MB-0948', 'Công ty Minh Phát', KHO_MB, [['SP-TOK32', 10, 330000]], Object.assign({ daiLy: 'DL-BN11' }, hl)); xac(b2, 17, true); const yc = K.phieu('YC-202612-010'); if (yc && yc.trangThai === 'Đang thực hiện') yc.yeuCauNguon = b2.ma;
    d('DH-MB-0949', 'Công ty CP Kinh Bắc', KHO_MB, [['SP-TOK64', 42, 440000]], Object.assign({ ngay: truoc(1) }, dl, hl));
    const c1 = d('DH-MN-0201', 'Công ty Nam Phát', 'WH-C1-MN01', [['SP-TOK64', 12, 450000]], { daiLy: 'DL-MN01', sale: 'NV-0060' }); xac(c1, 6, true);

    // Yêu cầu quà độc lập
    const cu = K.phieu('YQ-202612-017'); if (cu) { cu.lyDo = 'Tặng khách hàng thân thiết'; cu.qua = { hinhThuc: 'Độc lập', loaiQua: 'Vật lý', don: '', loaiNhan: 'Khách hàng', sdt: '0903 118 226', chuongTrinh: 'Tri ân quý 4', chu: CT, sku: cu.dong[0].sku, sl: cu.dong[0].sl, thieu: 0 }; cu.dong.forEach((x) => { x.gia = giaVon(KHO0, x.sku); }); }
    const ql = (o, ng) => { const r = taoYcQua(Object.assign({ hinhThuc: 'Độc lập', kho: KHO0, loaiNhan: 'Khách hàng', chuongTrinh: '', chu: CT }, o), ng || S); return r.phieu; };
    const y1 = ql({ sku: 'SP-MBH01', sl: 5, loaiNhan: 'Sự kiện', nguoiNhan: 'Hội thảo ký số Đà Nẵng', chuongTrinh: 'Roadshow 2026', lyDo: 'Quà cho khách tham dự' }); if (y1) K.duyetPhieu(y1.ma, 'NV-0005');
    const y2 = ql({ sku: 'SP-CHUOT', sl: 3, loaiNhan: 'Đối tác', nguoiNhan: 'Công ty CP Truyền thông Mới', lyDo: 'Cảm ơn hợp tác' }); if (y2) K.tuChoi(y2.ma, 'NV-0005', 'Chưa có danh sách người nhận.');
    ql({ sku: 'SP-MBH01', sl: 60, loaiNhan: 'Đại lý', nguoiNhan: 'ĐL Miền Trung', chuongTrinh: 'Thưởng đạt mốc', lyDo: 'Đạt doanh số quý 4' });
    const y3 = ql({ sku: 'SP-MBH01', sl: 5, kho: KHO_MB, nguoiNhan: 'Hội nghị khách hàng Hà Nội', loaiNhan: 'Sự kiện', chuongTrinh: 'Tri ân quý 4', lyDo: 'Quà hội nghị' }, 'DL-MB01-02'); if (y3) K.duyetPhieu(y3.ma, 'NV-0005');
    ql({ sku: 'SP-CHUOT', sl: 2, kho: KHO_MB, chu: 'ĐL Miền Bắc', nguoiNhan: 'ĐL Bắc Ninh', loaiNhan: 'Đại lý', lyDo: 'Thưởng đạt mốc' }, 'DL-MB01-02');
    const xq = K.phieu('XQ-202612-022'); if (xq) { xq.yeuCauNguon = ''; xq.qua = { hinhThuc: 'Độc lập', loaiQua: 'Vật lý', don: '', loaiNhan: 'Sự kiện', sdt: '', chuongTrinh: 'Tri ân quý 4', chu: CT }; }
    dangChay = false; capNhat();
  }

  nx();
  global.KhoNX = {
    CT, NGUON_NHAP, TEN_CT, TT_QUYEN, COT_EXCEL, nx, tong, tenHang, laChiec, cap1, chuRieng, khoPhucVu, giaVon, maTrongKho,
    dsTon, phatSinh, soKho, tonTaiNgay, daXuatThang, chiTietSo, doiTonKhac, ghiBut, capNhat, thuKho, tinhLaiGiu, dongBoMa, soDong, conDuong, dsDangVe, dotDaXuat, dsNgoaiLe, themViec, themViecSau, themTheoPhieu,
    don, giuCua, thieuCua, coHang, donDangGiu, ttHang, ttQuaVL, ttQuaSo, quaCuaDon, quaMo, quaChuaDuyet, dieuKienXuat, tinhTrangXuat, dieuKienHuyDon, ycCapCua, ycCapKhoa, phieuCuaDon, donGiuLau,
    luuDonNhap, xacNhanDon, banGiaoDon, kyHopDong, suaDon, huyDon, yeuCauHuyCap, boChoHuy, xuatDon,
    taoYcQua, doiQua, khongTangKem, choQuaDuyet, themQua, xuatQua, khaDungQua, hanMucCon, giaQua,
    goi, khaiBaoGoi, soDuGoi, quyen, ketQuaCap, thuLai, kichHoat, duocThuHoi, thuHoi, doiSoat,
    dongTrong, dongHoan, thanhTien, slNhap, giaTriNhap, kiemNhap, gonLoi, dieuKienTuGhi, suCoTra, quaHanTra, chinhSach, luuChinhSach, QUA_KEM, LOAI_TRU_BH, formCua, luuNhap, docExcel
  };
})(typeof window !== 'undefined' ? window : globalThis);
