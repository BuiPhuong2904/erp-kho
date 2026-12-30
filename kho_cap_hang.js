/* =====================================================================
   KHO - CẤP HÀNG, ĐỢT GIAO, THỰC NHẬN, NGOẠI LỆ, TRẢ HÀNG
   Quy tắc theo BRD-KHO-07 cho hai chiều: kho cấp 0 cấp cho kho cấp 1 và kho cấp 1
   trả về kho cấp 0. Không đụng tới giao diện (xem kho_cap_hang_gd.js).
   Nạp sau kho_nhap_xuat.js.
   ===================================================================== */
(function (global) {
  'use strict';
  const K = global.KhoChung; const N = global.KhoNX;
  const { so, tien, chuan, KHO0, KHO_MB } = K; const { CT, tong, tenHang, laChiec, cap1, soDong, conDuong } = N;
  const bayGio = () => new Date().toISOString();
  const truoc = (ngay) => new Date(Date.now() - ngay * 86400000).toISOString();
  const ngayTinh = (n) => new Date(Date.now() + n * 86400000).toLocaleDateString('en-CA');
  const nguyenDuong = (n) => Number.isInteger(n) && n > 0;
  const loi = (...ds) => ({ ok: false, loi: ds });
  const LOAI = ['ycCapHang', 'ycTraHang'];
  const laTra = (p) => p.loai === 'ycTraHang';
  const mdCua = (p, x) => x.mucDich || p.mucDich;
  const MO = ['Đã duyệt', 'Đang thực hiện'];

  // Cách xử lý ngoại lệ theo loại; duyet: phải duyệt; ben: cần quét nhận hoặc gửi trả
  const CACH = {
    'Thiếu': { denSau: { cap: 'Hàng đến sau, kho nhận quét tiếp' }, chuaGui: { cap: 'Thực tế chưa gửi, trả về tồn kho gửi', duyet: true }, mat: { cap: 'Mất trên đường', duyet: true } },
    'Hỏng': { totLai: { cap: 'Kiểm lại còn tốt, gỡ cách ly' }, hongThat: { cap: 'Hỏng thật, giữ cách ly và chuyển xử lý hàng lỗi' } },
    'Thừa': { giuLai: { cap: 'Kho nhận giữ lại, xuất bổ sung', duyet: true }, traLai: { cap: 'Gửi trả kho gửi' } },
    'Sai Serial': { chapNhan: { cap: 'Chấp nhận hàng đã nhận, đổi Serial trên đợt giao', duyet: true }, khongNhan: { cap: 'Không chấp nhận, gửi trả. Serial đúng xử lý như phần thiếu' } }
  };
  const tenCach = (e, k) => (CACH[e.loai][k] || {}).cap || k;

  const nx = () => N.nx();
  const ngoaiLe = (ma) => N.dsNgoaiLe().find((e) => e.ma === ma) || null;
  const ngoaiLeCua = (o) => N.dsNgoaiLe().filter((e) => (!o.yc || e.yc === o.yc) && (!o.dot || e.dot === o.dot) && (!o.mo || e.tt === 'Mở'));
  const ghiNl = (e, nguoi, viec, yKien) => e.log.push({ luc: bayGio(), nguoi: nguoi ? K.ten(nguoi) : 'Hệ thống Kho', viec, yKien: yKien || '' });
  const hopDong = (kho) => nx().hopDong[kho] || {};
  const dot = (ma) => { const p = K.phieu(ma); return p && p.dot ? p : null; };
  const dsDot = (ma) => K.doc().phieu.filter((p) => p.dot && p.dot.yc === ma && p.trangThai !== 'Đã hủy').sort((a, b) => String(a.ngayLap).localeCompare(String(b.ngayLap)));
  const quyen = (nguoi, thaoTac, kho, mucDich) => K.kiemQuyen(nguoi, { thaoTac, nghiepVu: 'capHang', kho, mucDich });

  // ---------- Trạng thái ----------
  function ttDot(p) {
    if (p.trangThai === 'Bản nháp') return 'Đang chuẩn bị';
    if (p.trangThai !== 'Đã ghi sổ') return p.trangThai;
    if (ngoaiLeCua({ dot: p.ma, mo: true }).length) return 'Chờ xử lý ngoại lệ';
    return p.dong.some((x) => conDuong(x) > 0) ? 'Đang vận chuyển' : 'Đã nhận';
  }
  // Yêu cầu trả tính cả hàng hỏng đã về, vì trả hàng không có giao bù
  const thucNhan = (p, i) => { const s = soDong(p, i); return laTra(p) ? s.tot + s.hong : s.tot; };
  function tenTt(p) {
    if (p.trangThai === 'Đang thực hiện') return 'Đang thực hiện từng đợt';
    if (p.trangThai !== 'Hoàn tất') return p.trangThai;
    const dv = (x) => chuan((K.sku(x.sku) || {}).uom || 'chiếc');
    return `Hoàn tất (${p.dong.map((x, i) => `${p.dong.length > 1 ? tenHang(x.sku) + ': ' : ''}${so(thucNhan(p, i))} ${dv(x)}`).join('; ')})`;
  }
  function doiTt(p, sau, viec, yKien) { if (p.trangThai === sau) return; const cu = p.trangThai; p.trangThai = sau; K.ghiSu(p, '', viec, cu, sau, yKien); }
  function capNhatTt(p) {
    if (!MO.includes(p.trangThai)) return;
    const s = p.dong.map((_x, i) => soDong(p, i)); const daGiao = dsDot(p.ma).some((d) => d.trangThai === 'Đã ghi sổ');
    p.giuCho = s.some((x) => x.giu > 0);
    const xong = s.every((x) => !x.cho && !x.duong && !x.soan && !x.con) && !ngoaiLeCua({ yc: p.ma, mo: true }).length;
    if (xong) {
      const nhan = tong(s, (x) => x.tot + (laTra(p) ? x.hong : 0));
      if (nhan > 0 || (laTra(p) && daGiao)) doiTt(p, 'Hoàn tất', 'Hoàn tất', `Thực nhận ${so(nhan)}${tong(s, (x) => x.huy) ? `, đã hủy ${so(tong(s, (x) => x.huy))}` : ''}.`);
      else doiTt(p, 'Đã hủy', 'Hủy', 'Không có hàng nào được nhận.');
    } else if (daGiao) doiTt(p, 'Đang thực hiện', 'Bắt đầu giao', '');
  }

  // Chạy cùng mỗi lần cập nhật tồn: giữ chỗ phần giao bù, đóng yêu cầu đủ điều kiện
  function viec() {
    const n = nx(); if (!n.capHang) nangDuLieu(n);
    K.doc().phieu.filter((p) => LOAI.includes(p.loai)).forEach((p) => {
      if (!p.khoNhan) { const k = K.doc().khos.find((x) => x.cap === 1 && String(p.dich).startsWith(x.donVi)); p.khoNhan = laTra(p) ? KHO0 : (k || {}).ma || KHO_MB; }
      p.dong.forEach((x) => { if (!x.mucDich) x.mucDich = p.mucDich; ['slDuyet', 'slHuy', 'slTuChoi', 'giu'].forEach((k) => { if (x[k] == null) x[k] = 0; }); });
      if (!MO.includes(p.trangThai)) { p.dong.forEach((x) => { x.giu = 0; }); p.giuCho = false; return; }
      const d = p.yeuCauNguon && N.don(p.yeuCauNguon);
      if (d && (d.choHuy || d.tt === 'Đã hủy') && conCho(p)) { const c = conCho(p); p.dong.forEach((x, i) => { x.slTuChoi += soDong(p, i).cho; }); p.duyet = []; K.ghiSu(p, '', 'Đóng phần chờ duyệt', p.trangThai, p.trangThai, `Đơn ${d.ma} ${d.choHuy ? 'đang chờ hủy' : 'đã hủy'}, bỏ ${so(c)} chưa duyệt.`); }
      p.dong.forEach((x, i) => {
        const s = soDong(p, i); if (laTra(p)) return;
        if (x.giu > s.canGiu) { x.giu = s.canGiu; return; }
        const t = K.dongTon(p.kho, x.sku, mdCua(p, x), true); const them = Math.min(s.canGiu - x.giu, K.khaDung(t));
        if (them > 0) { x.giu += them; t.giu += them; K.ghiSu(p, '', 'Giữ thêm hàng để giao', p.trangThai, p.trangThai, `${tenHang(x.sku)}: ${so(them)}.`); }
      });
      capNhatTt(p);
    });
  }
  const conCho = (p) => tong(p.dong, (x) => Math.max(0, x.sl - (x.slDuyet || 0) - (x.slHuy || 0) - (x.slTuChoi || 0)));
  const khaDungCua = (kho, sku, md) => K.khaDung(K.dongTon(kho, sku, md));

  // ---------- Lập, gửi, hủy yêu cầu ----------
  function yeuCauMoCung(khoNhan, sku, md, boQua) {
    return K.doc().phieu.filter((p) => p.loai === 'ycCapHang' && p.ma !== boQua && p.khoNhan === khoNhan && ['Chờ duyệt'].concat(MO).includes(p.trangThai) && p.dong.some((x, i) => { const s = soDong(p, i); return x.sku === sku && mdCua(p, x) === md && s.sl - s.huy - s.tuChoi - s.tot > 0; }));
  }
  function donThieu(kho) { return nx().don.filter((d) => d.kho === kho && N.thieuCua(d) > 0); }
  function thieuTheoDon(d, sku) { return tong(d.dong.filter((x) => x.sku === sku), (x) => Math.max(0, x.sl - N.giuCua(x))); }
  // o: { ma, loai, kho (kho cấp 1), dong: [{ sku, mucDich, sl }], ngayCan, lyDo, don }
  function kiemYc(o, nguoi, nhap) {
    const l = []; const canh = []; let trung = ''; const tra = o.loai === 'ycTraHang'; const k = K.kho(o.kho);
    if (!k || k.cap !== 1 || k.trangThai !== 'Đang dùng') l.push('Chỉ lập yêu cầu cho kho cấp 1 đang dùng.');
    if (!o.dong.length) l.push('Thêm ít nhất một dòng hàng.');
    const daCo = new Set(); const d = !tra && o.don ? N.don(o.don) : null;
    o.dong.forEach((x, i) => {
      const s = K.sku(x.sku); const t = `Dòng ${i + 1}: `; const khoa = x.sku + '|' + x.mucDich;
      if (!s) { l.push(t + 'chọn mặt hàng.'); return; }
      if (s.status !== 'Đang dùng') l.push(`${t}${s.sku} ${chuan(s.status)}, không lập yêu cầu được.`);
      if (s.banChat === 'Phần mềm') l.push(`${t}${s.name} là quyền lợi số, không đi theo luồng cấp hàng.`);
      if (!nguyenDuong(x.sl)) l.push(t + 'số lượng phải là số nguyên lớn hơn 0.');
      const q = quyen(nguoi, 'lap', o.kho, x.mucDich); if (!q.ok) q.loi.forEach((y) => l.push(t + y));
      if (daCo.has(khoa)) l.push(`${t}${s.name} (${chuan(K.MUC_DICH[x.mucDich])}) đã có ở dòng trên, hãy gộp số lượng.`); daCo.add(khoa);
      const kd = khaDungCua(tra ? o.kho : KHO0, x.sku, x.mucDich);
      if (tra && x.sl > kd) {
        const dung = x.mucDich === 'internal' ? K.doc().maVach.filter((m) => m.sku === x.sku && m.kho === o.kho && m.trangThai === 'Đang sử dụng').length : 0;
        l.push(`${t}chỉ trả được tối đa ${so(kd)} ${s.name}.${dung ? ` Còn ${so(dung)} đang giao cho nhân viên, thu hồi về kho trước khi trả.` : ''}`);
      }
      if (!tra && nguyenDuong(x.sl)) {
        if (x.sl > kd) canh.push(`${s.name}: kho cấp 0 đang khả dụng ${so(kd)}, thấp hơn số yêu cầu. Kho cấp 0 sẽ duyệt một phần, chờ bổ sung hoặc từ chối.`);
        const cung = yeuCauMoCung(o.kho, x.sku, x.mucDich, o.ma);
        if (d && x.mucDich === 'sale') {
          const thieu = thieuTheoDon(d, x.sku); const c = cung.filter((p) => p.yeuCauNguon === d.ma);
          const dang = tong(c, (p) => tong(p.dong.map((y, j) => [y, j]).filter(([y]) => y.sku === x.sku), ([, j]) => { const z = soDong(p, j); return z.sl - z.huy - z.tuChoi - z.tot; }));
          if (!thieu) l.push(`${t}đơn ${d.ma} không thiếu ${s.name}.`);
          else if (dang + x.sl > thieu && c.length) { trung = c[0].ma; l.push(`${t}lượng ${s.name} đơn ${d.ma} đang thiếu đã có yêu cầu ${c[0].ma}.`); } else if (x.sl > thieu) l.push(`${t}đơn ${d.ma} chỉ thiếu ${so(thieu)} ${s.name}. Cần thêm thì lập yêu cầu riêng, không gắn đơn.`);
        } else if (cung.length) canh.push(`${s.name}: kho đang có yêu cầu ${cung.map((p) => p.ma).join(', ')} chưa nhận đủ. Kiểm tra lại số lượng cần thêm.`);
      }
    });
    if (!nhap) { if (!String(o.lyDo || '').trim()) l.push('Nhập lý do.'); if (!tra && !o.ngayCan) l.push('Chọn ngày cần hàng.'); else if (!tra && o.ngayCan < ngayTinh(0)) l.push('Ngày cần hàng không được ở quá khứ.'); }
    return { loi: l, canh, trung };
  }
  function luuYc(o, nguoi, gui) {
    const q = kiemYc(o, nguoi, !gui); const tra = o.loai === 'ycTraHang';
    const chan = gui ? q.loi : q.loi.filter((x) => /chưa|không được giao|không còn hiệu lực/.test(x));
    if (chan.length) return { ok: false, loi: chan, trung: q.trung };
    if (!o.dong.some((x) => K.sku(x.sku))) return loi('Chọn ít nhất một mặt hàng rồi mới lưu.');
    let p = o.ma ? K.phieu(o.ma) : null;
    if (p && (p.trangThai !== 'Nháp' || p.nguoiLap !== nguoi)) return loi('Chỉ người lập sửa được yêu cầu nháp.');
    const k = K.kho(o.kho); const dong = o.dong.filter((x) => K.sku(x.sku)).map((x) => ({ sku: x.sku, ten: tenHang(x.sku), mucDich: x.mucDich, sl: Number(x.sl) || 0, gia: N.giaVon(tra ? o.kho : KHO0, x.sku), ma: '', slDuyet: 0, slHuy: 0, slTuChoi: 0, giu: 0 }));
    const ds = dong.map((x) => `${so(x.sl)} ${x.ten}`).join(', ');
    const chung = { mucDich: dong[0].mucDich, kho: tra ? o.kho : KHO0, khoNhan: tra ? KHO0 : o.kho, nguon: tra ? k.ten : 'Kho cấp 0', dich: tra ? 'Kho cấp 0' : k.donVi, yeuCauNguon: tra ? '' : o.don || '', ngayCan: o.ngayCan || '', lyDo: String(o.lyDo || '').trim(), dong, noiDung: tra ? `${k.donVi} trả ${ds}` : `${k.donVi} xin cấp ${ds}${o.don ? ` cho đơn ${o.don}` : ''}` };
    if (!p) p = K.taoPhieu(Object.assign({ ma: K.soPhieuMoi(tra ? 'YT' : 'YC'), loai: o.loai, nguoiLap: nguoi, tayLap: true }, chung)); else { Object.assign(p, chung); K.ghiSu(p, nguoi, 'Sửa yêu cầu', 'Nháp', 'Nháp', ds); }
    p.giaTri = tong(dong, (x) => x.sl * x.gia);
    if (gui) { const r = K.guiDuyet(p.ma, nguoi); if (!r.ok) { N.capNhat(); return r; } }
    N.capNhat(); return { ok: true, phieu: p, canh: q.canh };
  }
  const laThuKho0 = (nguoi, p) => quyen(nguoi, 'xacNhan', KHO0).ok && (!p || nguoi !== p.nguoiLap);
  // Hủy số đã duyệt chưa xuất. sls theo từng dòng, bỏ trống là hủy hết.
  function huyPhan(ma, nguoi, sls, lyDo) {
    const p = K.phieu(ma); if (!p || !MO.includes(p.trangThai)) return loi('Yêu cầu này không còn số duyệt chưa xuất.');
    if (!String(lyDo || '').trim()) return loi('Nhập lý do hủy.');
    if (!(laTra(p) ? nguoi === p.nguoiLap || laThuKho0(nguoi) : laThuKho0(nguoi, p))) return loi(laTra(p) ? 'Bạn không hủy được yêu cầu trả này.' : 'Yêu cầu đã duyệt. Nhờ thủ kho cấp 0 hủy phần chưa xuất.');
    const s = p.dong.map((_x, i) => soDong(p, i)); const n = s.map((x, i) => (sls ? Number(sls[i] || 0) : x.huyDuoc)); const l = [];
    n.forEach((v, i) => { if (!Number.isInteger(v) || v < 0) l.push(`${tenHang(p.dong[i].sku)}: số hủy phải là số nguyên từ 0.`); else if (v > s[i].huyDuoc) l.push(`${tenHang(p.dong[i].sku)}: chỉ hủy được tối đa ${so(s[i].huyDuoc)} chưa xuất.${s[i].soan ? ` ${so(s[i].soan)} đang nằm trong đợt giao chuẩn bị, bỏ đợt đó trước nếu cần.` : ''}`); });
    if (l.length) return loi(...l);
    if (!tong(n, (v) => v) && !(!sls && conCho(p))) return loi('Nhập số cần hủy cho ít nhất một dòng.');
    const cu = p.trangThai; const bo = !sls ? conCho(p) : 0;
    p.dong.forEach((x, i) => { x.slDuyet -= n[i]; x.slHuy += n[i]; x.giu = Math.max(0, x.giu - n[i]); if (!sls) x.slTuChoi += s[i].cho; });
    K.ghiSu(p, nguoi, 'Hủy phần chưa xuất', cu, cu, `${p.dong.map((x, i) => (n[i] ? `${tenHang(x.sku)} ${so(n[i])}` : '')).filter(Boolean).join(', ') || 'Không có số duyệt chưa xuất'}${bo ? `; bỏ ${so(bo)} chờ duyệt` : ''}. ${lyDo.trim()}`);
    N.capNhat(); return { ok: true, phieu: p };
  }
  function huyYc(p, nguoi, lyDo) {
    if (MO.includes(p.trangThai)) return huyPhan(p.ma, nguoi, null, lyDo);
    const q = K.duocHuy(p, nguoi); if (!q.ok) return { ok: false, loi: q.loi };
    const cu = p.trangThai; p.trangThai = 'Đã hủy'; p.huyTay = true; K.ghiSu(p, nguoi, cu === 'Chờ duyệt' ? 'Rút yêu cầu' : 'Hủy', cu, 'Đã hủy', lyDo); N.capNhat(); return { ok: true, phieu: p };
  }

  // ---------- Duyệt theo dòng ----------
  function toiDaDuyet(p) {
    const lay = {}; return p.dong.map((x, i) => { const k = x.sku + '|' + mdCua(p, x); const kd = Math.max(0, khaDungCua(p.kho, x.sku, mdCua(p, x)) - (lay[k] || 0)); const n = Math.min(soDong(p, i).cho, kd); lay[k] = (lay[k] || 0) + n; return n; });
  }
  function datSoDuyet(ma, sls) {
    const p = K.phieu(ma); if (!p || !LOAI.includes(p.loai)) return loi('Không tìm thấy yêu cầu.');
    if (p.duyet.length) return { ok: true }; // duyệt cuối dùng đúng số người duyệt trước đã nhập
    p.dong.forEach((x, i) => { x.deDuyet = sls[i] === '' || sls[i] == null ? 0 : Number(sls[i]); }); return { ok: true };
  }
  function truocDuyet(p, b) {
    if (b === 1 && p.dong.every((x) => x.deDuyet == null)) toiDaDuyet(p).forEach((n, i) => { p.dong[i].deDuyet = n; });
    const l = []; const lay = {};
    p.dong.forEach((x, i) => {
      const n = x.deDuyet || 0; const s = soDong(p, i); const kd = khaDungCua(p.kho, x.sku, mdCua(p, x)); const k = x.sku + '|' + mdCua(p, x);
      if (!Number.isInteger(n) || n < 0) l.push(`${tenHang(x.sku)}: số duyệt phải là số nguyên từ 0.`);
      else if (n > s.cho) l.push(`${tenHang(x.sku)}: chỉ còn ${so(s.cho)} chờ duyệt.`);
      else if (n > kd - (lay[k] || 0)) l.push(`${tenHang(x.sku)}: ${K.tenKho(p.kho)} khả dụng ${so(kd)}, duyệt tối đa ${so(Math.min(s.cho, kd))}.`);
      lay[k] = (lay[k] || 0) + n;
    });
    if (!l.length && !tong(p.dong, (x) => x.deDuyet || 0)) l.push('Nhập số duyệt lớn hơn 0 cho ít nhất một dòng, hoặc từ chối kèm lý do.');
    if (l.length && b === 1) p.dong.forEach((x) => { delete x.deDuyet; });
    return l;
  }
  function sauDuyet(p, nguoi) {
    const mo = MO.includes(p.trangThai) ? p.trangThai : 'Đã duyệt';
    const ghi = p.dong.map((x) => { const n = x.deDuyet || 0; x.slDuyet += n; x.giu += n; delete x.deDuyet; return n ? `${tenHang(x.sku)} ${so(n)}` : ''; }).filter(Boolean).join(', ');
    let con = 0; p.dong.forEach((x, i) => { const c = soDong(p, i).cho; if (laTra(p)) x.slTuChoi += c; else con += c; });
    p.giuCho = true; p.duyetCu = (p.duyetCu || []).concat(p.duyet); p.duyet = []; p.guiLuc = con ? bayGio() : p.guiLuc;
    K.ghiSu(p, nguoi, 'Số duyệt', p.trangThai, mo, `${ghi}. Đã giữ tại ${K.tenKho(p.kho)}.${con ? ` Còn ${so(con)} chờ duyệt tiếp.` : ''}`);
    return mo;
  }
  function tuChoiPhanCon(p, nguoi, lyDo) { const c = conCho(p); p.dong.forEach((x, i) => { x.slTuChoi += soDong(p, i).cho; delete x.deDuyet; }); p.duyetCu = (p.duyetCu || []).concat(p.duyet); p.duyet = []; K.ghiSu(p, nguoi, 'Từ chối phần còn lại', p.trangThai, p.trangThai, `${so(c)} chưa duyệt. ${lyDo}`); }
  LOAI.forEach((l) => K.datRieng(l, { conCho, truocDuyet, sauDuyet, tuChoiPhanCon, huy: huyYc, coTheHuy: (p) => (['Hoàn tất', 'Đã hủy'].includes(p.trangThai) ? null : MO.includes(p.trangThai) && !p.dong.some((_x, i) => soDong(p, i).huyDuoc > 0) && !conCho(p) ? { ok: false, loi: 'Số đã duyệt đã xuất hết, hàng trên đường phải nhận xong.' } : { ok: true, rieng: true }) }));

  // ---------- Đợt giao ----------
  function soanDuoc(p) { return p.dong.map((_x, i) => { const s = soDong(p, i); return Math.max(0, Math.min(s.giu, s.canGiu) - s.soan); }); }
  // o: { sls: số theo từng dòng của yêu cầu, duKien, nguoiVc, phuongTien }
  function taoDot(maYc, o, nguoi) {
    const p = K.phieu(maYc); if (!p || !LOAI.includes(p.loai) || !MO.includes(p.trangThai)) return loi('Yêu cầu chưa được duyệt hoặc đã kết thúc.');
    const max = soanDuoc(p); const l = [];
    const dong = p.dong.map((x, i) => { const n = Number(o.sls[i] || 0); if (!Number.isInteger(n) || n < 0) l.push(`${tenHang(x.sku)}: số giao phải là số nguyên từ 0.`); else if (n > max[i]) l.push(`${tenHang(x.sku)}: chỉ còn được giao ${so(max[i])}.`); else if (n) { const q = quyen(nguoi, 'xacNhan', p.kho, mdCua(p, x)); if (!q.ok) l.push(...q.loi); } return { i, sku: x.sku, ten: tenHang(x.sku), mucDich: mdCua(p, x), sl: n, gia: x.gia, ma: '', dsMa: null, tot: 0, hong: 0, mat: 0, ve: 0 }; }).filter((x) => x.sl > 0);
    if (!l.length && !dong.length) l.push('Nhập số giao cho ít nhất một dòng.');
    if (l.length) return loi(...new Set(l));
    const kho1 = laTra(p) ? p.kho : p.khoNhan;
    const d = K.taoPhieu({ ma: K.soPhieuMoi(laTra(p) ? 'XT' : 'XC'), loai: 'xuatDieuChuyen', kho: p.kho, mucDich: dong[0].mucDich, nguoiLap: nguoi, tuSinh: true, giuCho: true, nguon: K.tenKho(p.kho), dich: K.tenKho(p.khoNhan), yeuCauNguon: p.ma, noiDung: `${laTra(p) ? 'Gửi trả' : 'Giao hàng'} theo yêu cầu ${p.ma}`, dong,
      dot: { yc: p.ma, tra: laTra(p), khoNhan: p.khoNhan, duKien: o.duKien || '', nguoiVc: String(o.nguoiVc || '').trim(), phuongTien: String(o.phuongTien || '').trim(), soHd: hopDong(kho1).so || '', nhan: [] } });
    K.ghiSu(p, nguoi, `Tạo đợt giao ${d.ma}`, p.trangThai, p.trangThai, dong.map((x) => `${x.ten} ${so(x.sl)}`).join(', ')); N.capNhat(); return { ok: true, phieu: d };
  }
  function suaDot(ma, o) { const d = dot(ma); if (!d || d.trangThai !== 'Bản nháp') return loi('Chỉ sửa được đợt đang chuẩn bị.'); Object.assign(d.dot, { duKien: o.duKien, nguoiVc: String(o.nguoiVc || '').trim(), phuongTien: String(o.phuongTien || '').trim(), soHd: hopDong(d.dot.tra ? d.kho : d.dot.khoNhan).so || '' }); K.luu(); return { ok: true, phieu: d }; }
  function boDot(ma, nguoi) {
    const d = dot(ma); if (!d || d.trangThai !== 'Bản nháp') return loi('Chỉ bỏ được đợt đang chuẩn bị. Đợt đã xuất phải nhận xong.');
    const q = quyen(nguoi, 'xacNhan', d.kho); if (!q.ok) return { ok: false, loi: q.loi };
    const p = K.phieu(d.dot.yc); K.doc().phieu = K.doc().phieu.filter((x) => x !== d); K.ghiSu(p, nguoi, `Bỏ đợt giao ${ma}`, p.trangThai, p.trangThai, 'Lượng giữ của yêu cầu không đổi.'); N.capNhat(); return { ok: true, yc: p };
  }
  function thieuVc(d) {
    const l = []; const x = d.dot; if (!x.duKien) l.push('Chọn ngày dự kiến tới.');
    if (!x.tra) { if (!x.nguoiVc) l.push('Nhập người vận chuyển.'); if (!x.phuongTien) l.push('Nhập phương tiện.'); if (!x.soHd) l.push(`CRM chưa có số hợp đồng của ${K.kho(x.khoNhan).donVi}. Bổ sung trên CRM rồi mới xuất.`); }
    return l;
  }
  function xuatDot(ma, dsQuet, nguoi) {
    const d = dot(ma); if (!d || d.trangThai !== 'Bản nháp') return loi('Đợt giao này đã xuất hoặc đã bỏ.');
    const p = K.phieu(d.dot.yc); const l = thieuVc(d);
    if (!MO.includes(p.trangThai)) l.push('Yêu cầu không còn hiệu lực.');
    d.dong.forEach((x, j) => {
      const q = dsQuet[j] || []; const s = soDong(p, x.i); const u = quyen(nguoi, 'xacNhan', d.kho, x.mucDich); if (!u.ok) l.push(...u.loi);
      if (q.length !== x.sl) l.push(`${x.ten}: mới quét ${so(q.length)}/${so(x.sl)}.`);
      if (s.soan > s.giu) l.push(`${x.ten}: số đang soạn vượt số còn được giao ${so(s.giu)}. Bỏ đợt và tạo lại.`);
    });
    if (l.length) return loi(...new Set(l));
    d.nguoiLap = nguoi; d.dong.forEach((x, j) => { if (laChiec(x.sku)) x.dsMa = dsQuet[j].map((y) => y.ma || y); else x.ma = (dsQuet[j][0] || {}).ma || dsQuet[j][0]; K.dongTon(d.dot.khoNhan, x.sku, x.mucDich, true); });
    const k = K.kiemTraGhiSo(d); if (k.length) { d.dong.forEach((x) => { x.dsMa = null; }); return { ok: false, loi: k }; }
    d.dong.forEach((x) => { p.dong[x.i].giu -= x.sl; });
    if (!d.dot.tra) { const n = nx(); n.soPxk = (n.soPxk || 41) + 1; d.dot.pxk = { kyHieu: 'GĐL-26', so: String(n.soPxk).padStart(7, '0'), ngay: bayGio() }; }
    const r = K.ghiSoNgay(ma, nguoi); if (!r.ok) { d.dong.forEach((x) => { p.dong[x.i].giu += x.sl; }); N.capNhat(); return r; }
    K.ghiSu(p, nguoi, `Xuất đợt ${ma}`, p.trangThai, p.trangThai, d.dong.map((x) => `${x.ten} ${so(x.sl)}`).join(', ')); N.capNhat(); return { ok: true, phieu: d };
  }

  // ---------- Thực nhận ----------
  const conChon = (e) => e.sl - tong(e.cach.filter((c) => c.tt !== 'Từ chối'), (c) => c.sl);
  const choNhan = (e) => tong(e.cach.filter((c) => c.tt === 'Chờ nhận'), (c) => c.sl - (c.daNhan || 0));
  const nlDong = (ma, j, loai) => ngoaiLeCua({ dot: ma, mo: true }).filter((e) => e.j === j && (!loai || e.loai === loai));
  // Số bị khóa: đang chờ duyệt cách xử lý, hoặc Serial đúng đang chờ kết luận sai Serial
  const khoaNhan = (ma, j) => tong(nlDong(ma, j, 'Thiếu'), (e) => tong(e.cach.filter((c) => c.tt === 'Chờ duyệt'), (c) => c.sl)) + tong(nlDong(ma, j, 'Sai Serial'), (e) => e.dsThay.length);
  const nhanDuoc = (d, j) => Math.max(0, conDuong(d.dong[j]) - khoaNhan(d.ma, j));
  function maNhanDuoc(d, j) {
    const khoa = new Set(nlDong(d.ma, j).flatMap((e) => (e.loai === 'Sai Serial' ? e.dsThay : e.loai === 'Thiếu' ? e.cach.filter((c) => c.tt === 'Chờ duyệt').flatMap((c) => c.dsMa || []) : [])));
    return (d.dong[j].dsMa || []).filter((m) => { const v = K.timMa(m); return v && v.trangThai === 'Đang vận chuyển' && v.giuCho === d.ma && !khoa.has(m); });
  }
  const soNl = () => { const g = `NL-${new Date().getFullYear()}${String(new Date().getMonth() + 1).padStart(2, '0')}-`; return g + String(N.dsNgoaiLe().filter((e) => e.ma.startsWith(g)).reduce((m, e) => Math.max(m, Number(e.ma.slice(g.length)) || 0), 0) + 1).padStart(3, '0'); };
  function moNl(d, j, loai, o, nguoi) {
    const x = j >= 0 ? d.dong[j] : null;
    const e = Object.assign({ ma: soNl(), dot: d.ma, yc: d.dot.yc, tra: d.dot.tra, khoGui: d.kho, khoNhan: d.dot.khoNhan, j, i: x ? x.i : -1, loai, sku: x ? x.sku : '', mucDich: x ? x.mucDich : '', gia: x ? x.gia : 0, dsMa: [], dsThay: [], giu: 0, anh: '', ghiChu: '', tt: 'Mở', luc: bayGio(), cach: [], log: [] }, o);
    if (!e.gia) e.gia = N.giaVon(KHO0, e.sku);
    ghiNl(e, nguoi, 'Mở ngoại lệ', `${e.loai} ${so(e.sl)} ${tenHang(e.sku)}.${e.ghiChu ? ' ' + e.ghiChu : ''}`); nx().ngoaiLe.unshift(e); return e;
  }
  const maCuaKhoGui = (ma, e) => { const m = K.timMa(ma); return !!m && m.loai === 'UNT' && m.sku === e.sku && m.kho === e.khoGui && m.mucDich === e.mucDich && m.trangThai === 'Trong kho' && K.chuCua(m) === CT && (!m.giuCho || m.giuCho === e.ma); };
  function giuTam(e) {
    if (laChiec(e.sku)) { const ds = e.dsMa.filter((m) => maCuaKhoGui(m, e)); ds.forEach((m) => { K.timMa(m).giuCho = e.ma; }); e.giu = Math.min(ds.length, khaDungCua(e.khoGui, e.sku, e.mucDich)); } else e.giu = Math.min(e.sl, khaDungCua(e.khoGui, e.sku, e.mucDich));
    const t = K.dongTon(e.khoGui, e.sku, e.mucDich, true); t.giu += e.giu;
  }
  function nhaTam(e, ds, sl) { e.giu = Math.max(0, e.giu - sl); (ds || []).forEach((m) => { const v = K.timMa(m); if (v && v.giuCho === e.ma) v.giuCho = ''; }); }
  function dongNl(e, nguoi) {
    if (e.tt !== 'Mở' || conChon(e) > 0 || e.cach.some((c) => !['Xong', 'Từ chối'].includes(c.tt))) return;
    e.tt = 'Đã đóng'; e.dongLuc = bayGio(); e.giu = 0; ghiNl(e, nguoi, 'Đóng ngoại lệ', '');
    const p = K.phieu(e.yc); if (p) K.ghiSu(p, nguoi, `Đóng ngoại lệ ${e.ma}`, p.trangThai, p.trangThai, e.cach.filter((c) => c.tt === 'Xong').map((c) => `${tenCach(e, c.kieu)}: ${so(c.sl)}`).join('; '));
  }
  /* o: { gd, dong: [{ tot, hong, dsTot, dsHong }] theo dòng của đợt, la: [{ ma, sku, mucDich, sl, thay }],
          conLai: 'thieu' báo thiếu | 'sau' còn giao tiếp, anh, ghiChu } */
  function kiemNhan(d, o, nguoi) {
    const l = []; if (!d || d.trangThai !== 'Đã ghi sổ') return ['Đợt giao chưa xuất kho.'];
    const thay = {}; const daQuet = new Set(); const trung = (m) => { if (daQuet.has(m)) l.push(`Mã ${m} bị ghi hai lần.`); daQuet.add(m); };
    d.dong.forEach((x, j) => {
      const r = o.dong[j] || {}; const tot = Number(r.tot || 0); const hong = Number(r.hong || 0); const q = tot + hong ? quyen(nguoi, 'xacNhan', d.dot.khoNhan, x.mucDich) : quyen(nguoi, 'xacNhan', d.dot.khoNhan); if (!q.ok) l.push(...q.loi);
      if (![tot, hong].every((n) => Number.isInteger(n) && n >= 0)) { l.push(`${x.ten}: số nhận phải là số nguyên từ 0.`); return; }
      if (laChiec(x.sku)) { const duoc = maNhanDuoc(d, j); if ((r.dsTot || []).length !== tot || (r.dsHong || []).length !== hong) l.push(`${x.ten}: quét từng mã, không nhập số.`); (r.dsTot || []).concat(r.dsHong || []).forEach((m) => { trung(m); if (!duoc.includes(m)) l.push(`Mã ${m} không nằm trong số còn phải nhận của đợt.`); }); }
      const thieuSr = (o.la || []).filter((y) => y.thay && (x.dsMa || []).includes(y.thay)).length;
      if (tot + hong + thieuSr > nhanDuoc(d, j)) l.push(`${x.ten}: đợt này còn nhận được ${so(nhanDuoc(d, j))}. Phần vượt ghi vào hàng thừa.`);
      if (hong && !o.anh) l.push('Đính kèm ảnh hàng hỏng.');
    });
    (o.la || []).forEach((y) => {
      const s = K.sku(y.sku); if (!s) { l.push('Chọn mặt hàng cho phần thừa.'); return; }
      if (laChiec(y.sku)) {
        if (!String(y.ma || '').trim()) { l.push(`${s.name}: nhập mã hoặc Serial của hàng thừa.`); return; }
        trung(y.ma); const m = K.timMa(y.ma);
        if (d.dong.some((_x, j) => maNhanDuoc(d, j).includes((m || {}).ma))) l.push(`Mã ${y.ma} có trong đợt giao, ghi ở phần hàng nhận.`);
        if (m && m.kho === d.dot.khoNhan && (m.trangThai === 'Trong kho' || K.laCachLy(m.trangThai))) l.push(`Mã ${y.ma} đang có sẵn trong ${K.tenKho(m.kho)}.`);
        if (y.thay) { if (thay[y.thay]) l.push(`Serial ${y.thay} đã được ghép với mã khác.`); thay[y.thay] = 1; const j = d.dong.findIndex((_x, k) => maNhanDuoc(d, k).includes(y.thay)); if (j < 0 || daQuet.has(y.thay)) l.push(`Serial ${y.thay} không còn chờ nhận.`); else if (d.dong[j].sku !== y.sku) l.push(`Mã ${y.ma} khác mặt hàng với ${y.thay}, ghi là hàng thừa.`); }
      } else if (!nguyenDuong(Number(y.sl))) l.push(`${s.name}: số thừa phải là số nguyên lớn hơn 0.`);
    });
    const co = tong(o.dong, (r) => Number(r.tot || 0) + Number(r.hong || 0)) + (o.la || []).length;
    if (!l.length && !co && o.conLai !== 'thieu') l.push('Quét hoặc nhập số hàng nhận được.');
    if (!l.length && !co && !d.dong.some((_x, j) => chuaBao(d, j) > 0)) l.push('Phần còn lại đã báo thiếu, không ghi lần nữa.');
    return [...new Set(l)];
  }
  // Số còn trên đường chưa nằm trong ngoại lệ nào
  const chuaBao = (d, j) => Math.max(0, conDuong(d.dong[j]) - tong(nlDong(d.ma, j, 'Thiếu'), (e) => conChon(e) + choNhan(e) + tong(e.cach.filter((c) => c.tt === 'Chờ duyệt'), (c) => c.sl)) - tong(nlDong(d.ma, j, 'Sai Serial'), (e) => e.dsThay.length));
  function nhanHang(ma, o, nguoi) {
    const d = dot(ma); if (d) { const cu = d.dot.nhan.find((x) => x.gd === o.gd); if (cu) return { ok: true, lap: true, nhan: cu, phieu: d }; }
    if (!o.gd) return loi('Lần nhận chưa có mã giao dịch.');
    const l = kiemNhan(d, o, nguoi); if (l.length) return { ok: false, loi: l };
    const la = (o.la || []).map((y) => { const m = y.ma ? K.timMa(y.ma) : null; return Object.assign({}, y, { ma: m ? m.ma : String(y.ma || '').trim(), sl: laChiec(y.sku) ? 1 : Number(y.sl) }); });
    const dong = []; d.dong.forEach((x, j) => { const r = o.dong[j] || {}; [['tot', false, r.dsTot], ['hong', true, r.dsHong]].forEach(([k, cachLy, ds]) => { if (Number(r[k])) dong.push({ sku: x.sku, ten: x.ten, mucDich: x.mucDich, sl: Number(r[k]), gia: x.gia, ma: x.ma || '', dsMa: laChiec(x.sku) ? ds.slice() : null, cachLy }); }); });
    let ph = null;
    if (dong.length) {
      ph = K.taoPhieu({ ma: K.soPhieuMoi('NC'), loai: 'nhanDieuChuyen', kho: d.dot.khoNhan, mucDich: dong[0].mucDich, nguoiLap: nguoi, nguon: K.tenKho(d.kho), dich: K.tenKho(d.dot.khoNhan), yeuCauNguon: d.ma, dotGiao: d.ma, noiDung: `Nhận hàng đợt ${d.ma}`, dong });
      const k = K.kiemTraGhiSo(ph); if (k.length) { K.doc().phieu.shift(); return { ok: false, loi: k }; }
    }
    const kq = { gd: o.gd, luc: bayGio(), nguoi: K.ten(nguoi), phieu: ph ? ph.ma : '', tot: 0, hong: 0, thua: 0, sai: 0, thieu: 0, ghiChu: o.ghiChu || '' }; const nl = [];
    d.dong.forEach((x, j) => {
      const r = o.dong[j] || {}; const tot = Number(r.tot || 0); const hong = Number(r.hong || 0); x.tot += tot; x.hong += hong; kq.tot += tot; kq.hong += hong;
      // Hàng về trừ vào ngoại lệ thiếu đang chờ: phần đã hẹn nhận tiếp trước, rồi tới phần chưa chọn cách
      let v = tot + hong; const coSan = conDuong(x) + v - tong(nlDong(d.ma, j, 'Thiếu'), (e) => conChon(e) + choNhan(e)) - khoaNhan(d.ma, j); v = Math.max(0, v - Math.max(0, coSan));
      nlDong(d.ma, j, 'Thiếu').forEach((e) => {
        e.cach.filter((c) => c.tt === 'Chờ nhận').forEach((c) => { const n = Math.min(v, c.sl - (c.daNhan || 0)); c.daNhan = (c.daNhan || 0) + n; v -= n; if (c.daNhan === c.sl) c.tt = 'Xong'; });
        const n = Math.min(v, conChon(e)); if (n > 0) { e.cach.push({ kieu: 'denSau', sl: n, daNhan: n, tt: 'Xong' }); v -= n; ghiNl(e, nguoi, 'Nhận tiếp phần thiếu', `${so(n)}, theo ${ph ? ph.ma : d.ma}.`); }
        dongNl(e, nguoi);
      });
      if (hong) nl.push(moNl(d, j, 'Hỏng', { sl: hong, dsMa: (r.dsHong || []).slice(), anh: o.anh, ghiChu: o.ghiChu || '' }, nguoi));
    });
    la.filter((y) => y.thay).forEach((y) => { const j = d.dong.findIndex((x) => (x.dsMa || []).includes(y.thay)); const co = nl.find((e) => e.loai === 'Sai Serial' && e.j === j); if (co) { co.dsMa.push(y.ma); co.dsThay.push(y.thay); co.sl += 1; } else nl.push(moNl(d, j, 'Sai Serial', { sl: 1, dsMa: [y.ma], dsThay: [y.thay], ghiChu: o.ghiChu || '' }, nguoi)); kq.sai += 1; });
    la.filter((y) => !y.thay).forEach((y) => { const j = d.dong.findIndex((x) => x.sku === y.sku && x.mucDich === y.mucDich); const co = nl.find((e) => e.loai === 'Thừa' && e.sku === y.sku && e.mucDich === y.mucDich); if (co) { co.sl += y.sl; if (y.ma) co.dsMa.push(y.ma); } else nl.push(moNl(d, j, 'Thừa', { sl: y.sl, sku: y.sku, mucDich: y.mucDich, dsMa: y.ma ? [y.ma] : [], ghiChu: o.ghiChu || '' }, nguoi)); kq.thua += y.sl; });
    if (o.conLai === 'thieu') d.dong.forEach((x, j) => { const n = chuaBao(d, j); if (n > 0) { kq.thieu += n; const r = o.dong[j] || {}; const baoRoi = new Set(nlDong(d.ma, j, 'Thiếu').flatMap((e) => e.dsMa).concat(r.dsTot || [], r.dsHong || [])); nl.push(moNl(d, j, 'Thiếu', { sl: n, dsMa: laChiec(x.sku) ? maNhanDuoc(d, j).filter((m) => !baoRoi.has(m)).slice(0, n) : [], ghiChu: o.ghiChu || '' }, nguoi)); } });
    kq.nl = nl.map((e) => e.ma); d.dot.nhan.push(kq);
    const p = K.phieu(d.dot.yc);
    if (p) K.ghiSu(p, nguoi, `Nhận hàng đợt ${d.ma}`, p.trangThai, p.trangThai, moTaNhan(kq));
    K.ghiSu(d, nguoi, 'Xác nhận thực nhận', ttDot(d), ttDot(d), moTaNhan(kq));
    if (ph) { const g = K.ghiSoNgay(ph.ma, nguoi); if (!g.ok) return g; }
    nl.filter((e) => ['Thừa', 'Sai Serial'].includes(e.loai)).forEach(giuTam);
    N.capNhat(); return { ok: true, nhan: kq, phieu: d };
  }
  const moTaNhan = (k) => [`Tốt ${so(k.tot)}`, k.hong && `hỏng ${so(k.hong)}`, k.thieu && `thiếu ${so(k.thieu)}`, k.thua && `thừa ${so(k.thua)}`, k.sai && `sai Serial ${so(k.sai)}`].filter(Boolean).join(', ') + '.';

  // ---------- Xử lý ngoại lệ ----------
  // ds: [{ kieu, sl, dsMa }], o: { lyDo, bienBan, giaoBu }
  function xuLyNl(ma, ds, o, nguoi) {
    const e = ngoaiLe(ma); if (!e || e.tt !== 'Mở') return loi('Ngoại lệ đã đóng.');
    const q = quyen(nguoi, 'xacNhan', KHO0); if (!q.ok) return loi('Ngoại lệ do thủ kho cấp 0 xử lý.');
    const l = []; const chon = ds.filter((c) => Number(c.sl) !== 0).map((c) => ({ kieu: c.kieu, sl: Number(c.sl), dsMa: (c.dsMa || []).slice() })); const can = conChon(e); const co = tong(chon, (c) => c.sl); const C = CACH[e.loai];
    if (can <= 0) return loi('Ngoại lệ đã chọn đủ cách xử lý, đang chờ bước tiếp theo.');
    chon.forEach((c) => { if (!C[c.kieu]) l.push('Cách xử lý không hợp với loại ngoại lệ.'); if (!nguyenDuong(c.sl)) l.push('Số xử lý phải là số nguyên lớn hơn 0.'); if (laChiec(e.sku) && c.dsMa.length !== c.sl) l.push('Chọn cách xử lý cho từng mã.'); });
    if (co !== can) l.push(`Tổng số xử lý là ${so(co)}, số sai lệch còn lại là ${so(can)}. ${co < can ? `Còn thiếu ${so(can - co)}` : `Đang thừa ${so(co - can)}`}.`);
    if (!String(o.lyDo || '').trim()) l.push('Nhập lý do xử lý.');
    if (chon.some((c) => c.kieu === 'mat') && !o.bienBan) l.push('Mất hàng phải đính kèm biên bản.');
    chon.filter((c) => c.kieu === 'giuLai' || c.kieu === 'chapNhan').forEach((c) => { l.push(...kiemGiu(e, c)); });
    if (l.length) return loi(...new Set(l));
    const cu = e.cach.length; chon.forEach((c) => { c.giaoBu = o.giaoBu !== false; c.tt = C[c.kieu].duyet ? 'Chờ duyệt' : 'Mới'; e.cach.push(c); });
    const D = chon.filter((c) => c.tt === 'Chờ duyệt'); e.lyDo = o.lyDo.trim(); if (o.bienBan) e.bienBan = o.bienBan;
    if (D.length) {
      const x = K.taoPhieu({ ma: K.soPhieuMoi('XN'), loai: 'xlNgoaiLe', kho: KHO0, khoNhan: e.khoNhan, mucDich: e.mucDich, nguoiLap: nguoi, nl: e.ma, nguon: K.tenKho(e.khoGui), dich: K.tenKho(e.khoNhan), yeuCauNguon: e.yc, chungTuNguon: e.dot, noiDung: `${e.loai} ${so(e.sl)} ${tenHang(e.sku)}: ${D.map((c) => `${chuan(tenCach(e, c.kieu)).replace(/serial/g, 'Serial')} ${so(c.sl)}`).join('; ')}`, lyDo: e.lyDo, dong: D.map((c) => ({ sku: e.sku, ten: tenHang(e.sku), mucDich: e.mucDich, sl: c.sl, gia: e.gia, ma: '', dsMa: c.dsMa.length ? c.dsMa : null })) });
      const r = K.guiDuyet(x.ma, nguoi); if (!r.ok) { K.doc().phieu.shift(); e.cach.length = cu; return r; } D.forEach((c) => { c.phieu = x.ma; });
    }
    ghiNl(e, nguoi, 'Chọn cách xử lý', `${chon.map((c) => `${tenCach(e, c.kieu)}: ${so(c.sl)}`).join('; ')}. ${e.lyDo}`);
    e.cach.filter((c) => c.tt === 'Mới').forEach((c) => lam(e, c, nguoi)); dongNl(e, nguoi); N.capNhat();
    return { ok: true, nl: e, duyet: D.length ? D[0].phieu : '' };
  }
  function kiemGiu(e, c) {
    if (laChiec(e.sku)) { const sai = c.dsMa.filter((m) => !maCuaKhoGui(m, e)); return sai.map((m) => `Mã ${m} không phải hàng của công ty đang ở ${K.tenKho(e.khoGui)}, chỉ gửi trả được.`); }
    const kd = khaDungCua(e.khoGui, e.sku, e.mucDich) + e.giu; return kd < c.sl ? [`${K.tenKho(e.khoGui)} chỉ còn ${so(kd)} ${tenHang(e.sku)} khả dụng, không đủ để xuất bổ sung.`] : [];
  }
  const but = (e, kho, sl, loai, cachLy) => N.ghiBut(kho, e.sku, e.mucDich, sl, e.ma, loai, cachLy, `Đợt ${e.dot}`);
  const datMa = (ds, o) => ds.forEach((m) => { const v = K.timMa(m); if (v) Object.assign(v, o); });
  // Ghi kết quả của từng cách xử lý vào tồn, mã, đợt giao và yêu cầu
  function lam(e, c, nguoi) {
    const d = dot(e.dot); const p = K.phieu(e.yc); const x = e.j >= 0 ? d.dong[e.j] : null; const y = p && e.i >= 0 ? p.dong[e.i] : null; const n = c.sl; c.tt = 'Xong';
    const giam = () => { if (y && !c.giaoBu && !e.tra) { const m = Math.min(n, y.slDuyet); y.slDuyet -= m; y.slHuy += m; } };
    if (c.kieu === 'denSau') c.tt = 'Chờ nhận';
    if (c.kieu === 'chuaGui') { x.ve += n; datMa(c.dsMa, { kho: e.khoGui, trangThai: 'Trong kho', giuCho: '' }); but(e, e.khoGui, n, 'Hàng chưa gửi, trả về tồn'); if (y) { if (e.tra) { y.slDuyet -= n; y.slHuy += n; } else y.giu += n; } }
    if (c.kieu === 'mat') { x.mat += n; datMa(c.dsMa, { trangThai: 'Đã mất', hieuLuc: 'Ngừng dùng', giuCho: '' }); e.keToan = !!e.tra; giam(); }
    if (c.kieu === 'totLai') { x.hong -= n; x.tot += n; datMa(c.dsMa, { trangThai: 'Trong kho' }); but(e, e.khoNhan, -n, 'Gỡ cách ly', true); but(e, e.khoNhan, n, 'Kiểm lại còn tốt'); }
    if (c.kieu === 'hongThat') { e.hangLoi = true; giam(); }
    if (c.kieu === 'giuLai') {
      nhaTam(e, c.dsMa, n); but(e, e.khoGui, -n, 'Xuất bổ sung hàng thừa'); but(e, e.khoNhan, n, 'Nhận hàng thừa được duyệt giữ'); datMa(c.dsMa, { kho: e.khoNhan, trangThai: 'Trong kho', giuCho: '' });
      if (x) { x.sl += n; x.tot += n; x.thua = (x.thua || 0) + n; if (x.dsMa) x.dsMa.push(...c.dsMa); } else d.dong.push({ i: -1, sku: e.sku, ten: tenHang(e.sku), mucDich: e.mucDich, sl: n, gia: e.gia, ma: '', dsMa: c.dsMa.length ? c.dsMa.slice() : null, tot: n, hong: 0, mat: 0, ve: 0, thua: n, boSung: true });
    }
    if (c.kieu === 'traLai') c.tt = 'Chờ gửi trả';
    if (['chapNhan', 'khongNhan'].includes(c.kieu)) {
      const dung = c.dsMa.map((m) => { const v = e.dsMa.indexOf(m); return e.capThay ? e.capThay[v] : e.dsThay[v]; }); e.capThay = e.capThay || e.dsThay.slice();
      if (c.kieu === 'chapNhan') { nhaTam(e, c.dsMa, n); datMa(dung, { kho: e.khoGui, trangThai: 'Trong kho', giuCho: '' }); datMa(c.dsMa, { kho: e.khoNhan, trangThai: 'Trong kho', giuCho: '' }); x.dsMa = x.dsMa.filter((m) => !dung.includes(m)).concat(c.dsMa); x.tot += n; but(e, e.khoNhan, n, 'Nhận hàng sau khi đổi Serial'); } else c.tt = 'Chờ gửi trả';
      e.dsThay = e.dsThay.filter((m) => !dung.includes(m));
      if (c.kieu === 'khongNhan') moNl(d, e.j, 'Thiếu', { sl: n, dsMa: dung, ghiChu: `Serial đúng chưa nhận được, tách từ ${e.ma}.` }, nguoi);
    }
  }
  K.datRieng('xlNgoaiLe', {
    khongMoLai: 'Chọn lại cách xử lý ở ngoại lệ, không mở lại phiếu cũ.',
    truocDuyet: (p) => { const e = ngoaiLe(p.nl); return e.cach.filter((c) => c.phieu === p.ma && ['giuLai', 'chapNhan'].includes(c.kieu)).flatMap((c) => kiemGiu(e, c)); },
    sauDuyet: (p, nguoi) => { const e = ngoaiLe(p.nl); e.cach.filter((c) => c.phieu === p.ma && c.tt === 'Chờ duyệt').forEach((c) => lam(e, c, nguoi)); ghiNl(e, nguoi, 'Duyệt cách xử lý', p.ma); dongNl(e, nguoi); return 'Hoàn tất'; }
  });
  K.nghe((su, p) => {
    if (p.loai !== 'xlNgoaiLe' || !['tuChoi', 'huy'].includes(su)) return; const e = ngoaiLe(p.nl); if (!e) return;
    e.cach.filter((c) => c.phieu === p.ma).forEach((c) => { c.tt = 'Từ chối'; }); ghiNl(e, '', su === 'huy' ? 'Hủy đề nghị xử lý' : 'Cách xử lý bị từ chối', `${p.ma}. ${p.lyDoTuChoi || ''} Chọn lại cách xử lý.`); K.luu();
  });
  // Hàng thừa, sai Serial gửi trả: kho nhận gửi, kho gửi ban đầu quét nhận lại rồi mới đóng
  function guiTraNl(ma, nguoi) {
    const e = ngoaiLe(ma); const ds = e ? e.cach.filter((c) => c.tt === 'Chờ gửi trả') : []; if (!ds.length) return loi('Ngoại lệ này không có hàng chờ gửi trả.');
    const q = quyen(nguoi, 'xacNhan', e.khoNhan); if (!q.ok) return { ok: false, loi: q.loi };
    ds.forEach((c) => { c.tt = 'Đang gửi trả'; }); ghiNl(e, nguoi, 'Đã gửi trả hàng', `${so(tong(ds, (c) => c.sl))} về ${K.tenKho(e.khoGui)}.`); K.luu(); return { ok: true, nl: e };
  }
  function nhanLaiNl(ma, dsQuet, nguoi) {
    const e = ngoaiLe(ma); const ds = e ? e.cach.filter((c) => c.tt === 'Đang gửi trả') : []; if (!ds.length) return loi('Không có hàng đang gửi trả.');
    const q = quyen(nguoi, 'xacNhan', e.khoGui); if (!q.ok) return { ok: false, loi: q.loi };
    const n = tong(ds, (c) => c.sl); const m = ds.flatMap((c) => c.dsMa); const co = dsQuet.map((x) => x.ma || x);
    if (co.length !== n) return loi(`Mới quét ${so(co.length)}/${so(n)}.`);
    if (laChiec(e.sku)) { const sai = co.filter((x) => !m.includes(x)); if (sai.length || new Set(co).size !== n) return loi(`Mã ${sai[0] || co[0]} không khớp danh sách gửi trả.`); }
    ds.forEach((c) => { c.tt = 'Xong'; nhaTam(e, c.dsMa, c.sl); }); ghiNl(e, nguoi, 'Đã nhận lại hàng gửi trả', `${so(n)} tại ${K.tenKho(e.khoGui)}. Tồn không đổi vì hàng chưa rời sổ của kho này.`);
    dongNl(e, nguoi); N.capNhat(); return { ok: true, nl: e };
  }

  // ---------- Theo dõi và nhắc việc ----------
  const homNay = () => ngayTinh(0);
  function lyDoQuaHan(p) {
    const r = []; if (p.dot) { if (p.trangThai === 'Đã ghi sổ' && p.dong.some((x) => conDuong(x) > 0) && p.dot.duKien && p.dot.duKien < homNay()) r.push('Quá ngày dự kiến tới'); return r; }
    if (K.quaHan(p)) r.push('Quá hạn duyệt');
    if (dsDot(p.ma).some((d) => lyDoQuaHan(d).length)) r.push('Hàng trễ trên đường');
    if (ngoaiLeCua({ yc: p.ma, mo: true }).some(nlQuaHan)) r.push('Ngoại lệ quá hạn xử lý');
    if (treGiao(p)) r.push('Quá hạn giao hàng');
    if (p.ngayCan && p.ngayCan < homNay() && ['Chờ duyệt'].concat(MO).includes(p.trangThai) && !r.length) r.push('Quá ngày cần hàng');
    return r;
  }
  const nlQuaHan = (e) => e.tt === 'Mở' && Date.now() > K.congNgayLv(e.luc, N.chinhSach().hanNgoaiLe).getTime();
  // Đã duyệt mà còn hàng chưa gửi quá số ngày làm việc cho phép
  function treGiao(p) {
    if (p.loai !== 'ycCapHang' || !choCap(p)) return false;
    const d = p.lichSu.filter((x) => x.sau === 'Đã duyệt' && x.truoc !== x.sau).pop();
    return !!d && Date.now() > K.congNgayLv(d.luc, N.chinhSach().hanGiao).getTime();
  }
  const choCap = (p) => MO.includes(p.trangThai) && p.dong.some((_x, i) => soDong(p, i).huyDuoc > 0);
  const dangDi = (p) => p.dong.some((_x, i) => soDong(p, i).duong > 0);
  // Kho cấp 0 thấy mọi kho, kho cấp 1 chỉ thấy yêu cầu và đợt của kho mình
  const cuaKho = (kho) => (x) => !cap1(kho) || [x.kho, x.khoNhan, x.khoGui, (x.dot || {}).khoNhan].includes(kho);
  const dsYc = (kho, loai) => K.doc().phieu.filter((p) => p.loai === loai && cuaKho(kho)(p) && (p.trangThai !== 'Nháp' || cap1(kho)));
  const dsDotKho = (kho) => K.doc().phieu.filter((p) => p.dot && cuaKho(kho)(p) && (p.trangThai === 'Đã ghi sổ' || p.kho === kho));
  function thongBao(kho) {
    const ra = []; const them = (muc, tin, ma, luc) => ra.push({ muc, tin, ma, luc });
    dsDotKho(kho).filter((d) => d.dot.khoNhan === kho && d.trangThai === 'Đã ghi sổ' && d.dong.some((x) => conDuong(x) > 0)).forEach((d) => them(lyDoQuaHan(d).length ? 'do' : 'xanh', `Hàng đang tới: ${d.dong.filter((x) => conDuong(x)).map((x) => `${so(conDuong(x))} ${x.ten}`).join(', ')}. Dự kiến ${d.dot.duKien ? d.dot.duKien.split('-').reverse().join('/') : 'chưa có ngày'}.`, d.ma, d.ngayGhiSo));
    N.dsNgoaiLe().filter((e) => e.tt === 'Mở' && cuaKho(kho)(e)).forEach((e) => {
      const co = (t) => e.cach.some((c) => c.tt === t);
      if (!cap1(kho) && conChon(e) > 0) them('do', `Ngoại lệ ${chuan(e.loai).replace('serial', 'Serial')} ${so(conChon(e))} ${tenHang(e.sku)} chờ chọn cách xử lý.`, e.ma, e.luc);
      if (co('Chờ gửi trả') && e.khoNhan === kho) them('vang', `Cần gửi trả ${tenHang(e.sku)} về ${K.tenKho(e.khoGui)}.`, e.ma, e.luc);
      if (co('Đang gửi trả') && e.khoGui === kho) them('vang', `${tenHang(e.sku)} đang được gửi trả, chờ quét nhận lại.`, e.ma, e.luc);
    });
    ['ycCapHang', 'ycTraHang'].forEach((l) => dsYc(kho, l).forEach((p) => {
      if (cap1(kho) && p.trangThai === 'Từ chối') them('do', `Yêu cầu bị từ chối: ${p.lyDoTuChoi || ''}`, p.ma, p.guiLuc);
      if (l === 'ycTraHang' && cap1(kho) && MO.includes(p.trangThai) && soanDuoc(p).some((n) => n)) them('vang', 'Yêu cầu trả đã duyệt, chờ quét và gửi hàng.', p.ma, p.guiLuc);
      if (l === 'ycCapHang' && !cap1(kho) && MO.includes(p.trangThai) && soanDuoc(p).some((n) => n)) them('vang', `Đã duyệt cho ${p.dich}, còn ${so(tong(soanDuoc(p), (n) => n))} chờ giao.`, p.ma, p.guiLuc);
    }));
    return ra.sort((a, b) => String(b.luc).localeCompare(String(a.luc)));
  }

  // ---------- Dữ liệu mẫu, và nâng dữ liệu đã lưu từ bản trước ----------
  function nangDuLieu(n) {
    n.capHang = 1; n.ngoaiLe = n.ngoaiLe || []; n.cauHinh.hanNgoaiLe = n.cauHinh.hanNgoaiLe || 3; const st = K.doc();
    n.congTy = { ten: 'Công ty Cổ phần ERP CORE', diaChi: 'Tầng 5, số 1 đường Mẫu, Hà Nội', mst: '0100000001' };
    n.hopDong = { [KHO_MB]: { so: 'HĐĐL-2026-014', gia: { 'SP-TOK64': 380000, 'SP-TOK32': 280000, 'SP-TOK16': 220000, 'SP-HSM01': 21500000 } }, 'WH-C1-MN01': { so: 'HĐĐL-2026-021', gia: { 'SP-TOK64': 385000, 'SP-TOK32': 285000, 'SP-TOK16': 225000 } }, 'WH-C1-MT01': { so: '', gia: { 'SP-TOK64': 390000 } } };
    if (!st.cauHinhDuyet.some((c) => c.loai === 'xlNgoaiLe')) st.cauHinhDuyet.push({ loai: 'xlNgoaiLe', kho: '*', cach: 'phaiDuyet', nguong: K.NGUONG_GOC, nguoiDuyet1: 'NV-0005', nguoiDuyetCuoi: 'NV-0003', han: 2 });
    [['DL-MN01-01', 'Nguyễn Minh Tuấn', 'WH-C1-MN01', 'ĐL Miền Nam'], ['DL-MT01-01', 'Võ Thị Mai', 'WH-C1-MT01', 'ĐL Miền Trung']].forEach(([ma, ten, kho, donVi]) => { if (!K.nguoi(ma)) st.nguoiDung.push({ ma, ten, vaiTro: ['Thủ kho'], kho: [kho], donVi: [donVi], mucDich: ['sale'], mucDuyet: null, giaVon: false, trangThai: 'Đang dùng' }); });
    const cu = {}; n.dangVe.forEach((x) => { cu[x.ct] = x.sl; }); const MN = 'WH-C1-MN01'; const L = 'NV-0011'; const coMoi = Object.keys(cu).length > 0;
    const lap = { [KHO_MB]: 'DL-MB01-02', [MN]: 'DL-MN01-01', 'WH-C1-MT01': 'DL-MT01-01' };
    const dg = (sku, mucDich, sl, them) => Object.assign({ sku, ten: tenHang(sku), mucDich, sl, gia: N.giaVon(KHO0, sku), ma: '', slDuyet: 0, slHuy: 0, slTuChoi: 0, giu: 0 }, them || {});
    // Yêu cầu
    const yc = (ma, tra, kho, ngay, tt, dong, o) => {
      if (K.phieu(ma)) return K.phieu(ma); const k = K.kho(kho); const ds = dong.map((x) => `${so(x.sl)} ${x.ten}`).join(', ');
      const p = K.taoPhieu(Object.assign({ ma, loai: tra ? 'ycTraHang' : 'ycCapHang', kho: tra ? kho : KHO0, khoNhan: tra ? KHO0 : kho, mucDich: dong[0].mucDich, nguoiLap: lap[kho], tayLap: true, ngayLap: truoc(ngay), trangThai: tt, nguon: tra ? k.ten : 'Kho cấp 0', dich: tra ? 'Kho cấp 0' : k.donVi, noiDung: tra ? `${k.donVi} trả ${ds}` : `${k.donVi} xin cấp ${ds}`, dong, lyDo: '' }, o || {}));
      p.lichSu[0].sau = 'Nháp'; p.guiLuc = truoc(ngay); p.chinhSach = K.lapChinhSach(st, p); p.lichSu.push({ luc: p.guiLuc, nguoi: K.ten(p.nguoiLap), hanhDong: 'Gửi duyệt', truoc: 'Nháp', sau: 'Chờ duyệt', yKien: '' });
      if (tt !== 'Chờ duyệt') { p.duyetCu = [{ cap: 1, nguoi: 'NV-0005', luc: truoc(ngay - 0.5), yKien: '' }]; p.lichSu.push({ luc: truoc(ngay - 0.5), nguoi: K.ten('NV-0005'), hanhDong: 'Duyệt', truoc: 'Chờ duyệt', sau: 'Đã duyệt', yKien: dong.map((x) => `${x.ten} ${so(x.slDuyet)}`).join(', ') + '.' }); }
      return p;
    };
    const dotCu = (ma, p, ngay, toi, dong, vc, xe) => {
      const kho1 = laTra(p) ? p.kho : p.khoNhan; const x = K.taoPhieu({ ma, loai: 'xuatDieuChuyen', kho: p.kho, mucDich: p.mucDich, nguoiLap: laTra(p) ? lap[p.kho] : L, tuSinh: true, trangThai: 'Đã ghi sổ', ngayLap: truoc(ngay + 0.05), ngayGhiSo: truoc(ngay), nguon: K.tenKho(p.kho), dich: K.tenKho(p.khoNhan), yeuCauNguon: p.ma, noiDung: `${laTra(p) ? 'Gửi trả' : 'Giao hàng'} theo yêu cầu ${p.ma}`,
        dong: dong.map((y) => Object.assign({ i: 0, ten: tenHang(y.sku), mucDich: p.mucDich, gia: N.giaVon(KHO0, y.sku), ma: '', dsMa: null, tot: 0, hong: 0, mat: 0, ve: 0 }, y)),
        dot: { yc: p.ma, tra: laTra(p), khoNhan: p.khoNhan, duKien: ngayTinh(-toi), nguoiVc: vc, phuongTien: xe, soHd: hopDong(kho1).so || 'HĐĐL-2025-006', nhan: [] } });
      if (!laTra(p)) { n.soPxk = (n.soPxk || 36) + 1; x.dot.pxk = { kyHieu: 'GĐL-26', so: String(n.soPxk).padStart(7, '0'), ngay: x.ngayGhiSo }; }
      x.dong.forEach((y) => { K.dongTon(p.khoNhan, y.sku, y.mucDich, true); if (laChiec(y.sku)) { const c = conDuong(y); y.dsMa = c ? K.sinhMa('UNT', y.sku, c, { kho: p.khoNhan, mucDich: y.mucDich, trangThai: 'Đang vận chuyển', giuCho: ma, soLanIn: 1 }).map((m) => { m.serial = `SN-${y.sku.slice(3)}-${m.ma.slice(3)}`; return m.ma; }) : []; } });
      x.lichSu = [{ luc: x.ngayGhiSo, nguoi: K.ten(x.nguoiLap), hanhDong: 'Ghi sổ', truoc: 'Bản nháp', sau: 'Đã ghi sổ', yKien: '' }]; return x;
    };
    const nhanCu = (x, ngay, k) => x.dot.nhan.push(Object.assign({ gd: `NH-${x.ma}-1`, luc: truoc(ngay), nguoi: K.ten(lap[x.dot.khoNhan] || L), phieu: '', tot: 0, hong: 0, thua: 0, sai: 0, thieu: 0, ghiChu: '', nl: [] }, k));
    const nlCu = (x, ngay, loai, sl, ds, o) => { const e = moNl(x, 0, loai, Object.assign({ sl, dsMa: ds }, o || {}), lap[x.dot.khoNhan] || L); e.luc = truoc(ngay); e.log[0].luc = e.luc; x.dot.nhan[0].nl.push(e.ma); return e; };
    const cachLy = (kho, sku, sl) => N.maTrongKho({ sku, kho, mucDich: 'sale', chu: CT }).filter((m) => m.trangThai === 'Cách ly').slice(0, sl).map((m) => m.ma);
    let p = K.phieu('YC-202612-018'); if (p) { p.khoNhan = KHO_MB; p.ngayCan = p.ngayCan || ngayTinh(2); p.lyDo = p.lyDo || 'Bổ sung hàng cho đợt cao điểm cuối năm.'; p.tayLap = true; }
    st.phieu.filter((x) => x.loai === 'ycCapHang' && ['Đã duyệt', 'Hoàn tất'].includes(x.trangThai) && x.ma !== 'YC-202612-010').forEach((x) => { x.dong.forEach((y) => { if (y.slDuyet == null) { y.slDuyet = x.trangThai === 'Hoàn tất' ? 0 : y.sl; y.slHuy = x.trangThai === 'Hoàn tất' ? y.sl : 0; y.slTuChoi = 0; y.giu = 0; } }); });
    if (coMoi) {
      p = yc('YC-202612-002', false, KHO_MB, 30, 'Hoàn tất', [dg('SP-MBH01', 'gift', 20, { slDuyet: 20 })], { lyDo: 'Quà cho khách mua mới.' }); let x = dotCu('IS-202611-088', p, 28, 27, [{ sku: 'SP-MBH01', sl: 20, tot: 20, ma: 'PRD00000005' }], 'Viettel Post', 'Xe tải nhỏ'); nhanCu(x, 27, { tot: 20 });
      p = yc('YC-202612-011', false, 'WH-C1-MT01', 24, 'Hoàn tất', [dg('SP-TOK64', 'sale', 30, { slDuyet: 30 })], { lyDo: 'Bổ sung tồn định kỳ.' }); x = dotCu('IS-202612-030', p, 22, 20, [{ sku: 'SP-TOK64', sl: 30, tot: 30 }], 'Viettel Post', 'Chuyển phát đường bộ'); nhanCu(x, 20, { tot: 30 });
      p = yc('YC-202612-007', false, KHO_MB, 26, 'Đang thực hiện', [dg('SP-TOK16', 'sale', 15, { slDuyet: 15 })], { ngayCan: ngayTinh(-20), lyDo: 'Khách hỏi mua dòng 16GB.' }); x = dotCu('IS-202612-022', p, 24, 21, [{ sku: 'SP-TOK16', sl: 15, tot: 15 - (cu['IS-202612-022'] || 0) }], 'Viettel Post', 'Chuyển phát đường bộ'); nhanCu(x, 21, { tot: 10, ghiChu: 'Nhận kiện 1, kiện 2 bưu cục báo giao sau.' });
      p = yc('YC-202612-015', false, MN, 16, 'Đang thực hiện', [dg('SP-TOK64', 'sale', 50, { slDuyet: 50 })], { ngayCan: ngayTinh(-10), lyDo: 'Bổ sung tồn bán quý 4.' }); x = dotCu('IS-202612-039', p, 14, 11, [{ sku: 'SP-TOK64', sl: 50, tot: 45, hong: 2 }], 'Giao hàng nhanh', 'Chuyển phát hàng không'); nhanCu(x, 11, { tot: 45, hong: 2, thieu: 3 });
      const t = K.dongTon(MN, 'SP-TOK64', 'sale', true); t.cachLy = Math.max(2, t.cachLy || 0); N.dongBoMa();
      nlCu(x, 11, 'Thiếu', 3, x.dong[0].dsMa.slice(), { ghiChu: 'Thiếu 3 chiếc trong kiện 2.' }); nlCu(x, 11, 'Hỏng', 2, cachLy(MN, 'SP-TOK64', 2), { anh: 'hop_mop.jpg', ghiChu: 'Hộp móp góc trái, 2 USB gãy chân cắm.' });
      p = K.phieu('YC-202612-010');
      if (p && p.trangThai !== 'Đã hủy') {
        const huy = p.trangThai === 'Hoàn tất'; Object.assign(p.dong[0], { slDuyet: 20, slHuy: 0, slTuChoi: huy ? 10 : 0, giu: 0, mucDich: 'sale' }); delete p.dong[0].daGiao; Object.assign(p, { khoNhan: KHO_MB, trangThai: 'Đang thực hiện', duyetCu: p.duyet, duyet: [], guiLuc: truoc(1), ngayCan: ngayTinh(1) });
        x = dotCu('IS-202612-028', p, 16, 13, [{ sku: 'SP-TOK32', sl: 20, tot: 16, hong: 1 }], 'Viettel Post', 'Chuyển phát đường bộ'); nhanCu(x, 2, { tot: 16, hong: 1, thieu: 3 });
        nlCu(x, 2, 'Thiếu', 3, x.dong[0].dsMa.slice(), { ghiChu: 'Kiện 2 rách niêm phong, thiếu 3 chiếc.' }); nlCu(x, 2, 'Hỏng', 1, cachLy(KHO_MB, 'SP-TOK32', 1), { anh: 'usb_nut_vo.jpg', ghiChu: 'Nứt vỏ, đầu cắm lỏng.' });
      }
      p = yc('YC-202612-014', false, KHO_MB, 12, 'Đang thực hiện', [dg('SP-TOK64', 'sale', 60, { slDuyet: 60 })], { ngayCan: ngayTinh(3), lyDo: 'Dự trữ cuối năm.' }); dotCu('IS-202612-041', p, 9, -1, [{ sku: 'SP-TOK64', sl: 60 }], 'Viettel Post', 'Xe tải 29C-123.45');
      p = yc('YC-202612-016', false, KHO_MB, 3, 'Đã duyệt', [dg('SP-TOK64', 'sale', 20, { slDuyet: 20 }), dg('SP-CHUOT', 'gift', 10, { slDuyet: 10 })], { ngayCan: ngayTinh(4), lyDo: 'Hàng và quà cho chương trình Tết.' });
      p = yc('YT-202612-001', true, KHO_MB, 25, 'Hoàn tất', [dg('SP-MBH01', 'gift', 5, { slDuyet: 5 })], { lyDo: 'Cơ cấu lại quà tặng.' }); x = dotCu('RET-10-MB-001', p, 24, 23, [{ sku: 'SP-MBH01', sl: 5, tot: 5, ma: 'PRD00000005' }], 'Đại lý tự gửi', 'Xe đại lý'); nhanCu(x, 23, { tot: 5 });
      p = yc('YT-202612-003', true, KHO_MB, 9, 'Đang thực hiện', [dg('SP-TOK64', 'sale', 10, { slDuyet: 10 })], { lyDo: 'Dư sau chiến dịch quý 4.' }); dotCu('RET-10-MB-003', p, 8, -1, [{ sku: 'SP-TOK64', sl: 10 }], 'GHN Express', 'Mã vận đơn GH9920');
      p = yc('YT-202612-005', true, MN, 8, 'Đang thực hiện', [dg('SP-TOK64', 'sale', 15, { slDuyet: 15 })], { lyDo: 'Trả hàng tốt dư sau chiến dịch quý 4.' }); dotCu('RET-10-2026-005', p, 7, -2, [{ sku: 'SP-TOK64', sl: 15 }], 'Giao hàng nhanh', 'Mã vận đơn GH8815');
      yc('YT-202612-006', true, KHO_MB, 1, 'Chờ duyệt', [dg('SP-TOK64', 'sale', 6)], { lyDo: 'Bán chậm, trả bớt để giảm tồn.' });
      n.dangVe = [];
    }
  }

  N.themViec(viec);
  if (!nx().capHang) N.capNhat();
  global.KhoCH = {
    LOAI, CACH, MO, laTra, tenCach, ngoaiLe, ngoaiLeCua, conChon, hopDong, dot, dsDot, ttDot, tenTt, thucNhan, conCho, khaDungCua, donThieu, thieuTheoDon,
    kiemYc, luuYc, huyPhan, toiDaDuyet, datSoDuyet, soanDuoc, taoDot, suaDot, boDot, thieuVc, xuatDot, nhanDuoc, maNhanDuoc, chuaBao, kiemNhan, nhanHang, moTaNhan,
    xuLyNl, guiTraNl, nhanLaiNl, lyDoQuaHan, nlQuaHan, choCap, dangDi, dsYc, dsDotKho, cuaKho, thongBao, ngayTinh
  };
})(typeof window !== 'undefined' ? window : globalThis);
