/* =====================================================================
   KHO - MÀN SỰ CỐ, BẢO HÀNH VÀ ĐỔI THIẾT BỊ (SCR-KHO10-01 đến 05)
   Dùng chung cho Kho cấp 0, Kho cấp 1, Nhân viên, Sale và Người duyệt.
   Quy tắc nằm ở kho_su_co.js. Trang gọi KhoSCGD.man(id, { kho }) hoặc { cuaToi: true }.
   ===================================================================== */
(function (global) {
  'use strict';
  const K = global.KhoChung; const C = global.KhoSC; const T = global.KhoTS; const G = global.KhoGD; const X = global.KhoNXGD.khoi;
  const { esc, tt, o, luaChon, gt, toast, baoLoi, lkPhieu, el } = G; const { so, tien, ngayGio } = K;
  const { st, khung, S, BANG, phanTrang, lcTim, lcChon, lcNgay, trongNgay, bangHtml, the } = X;
  const nguoi = () => G.nguoi();
  const nut = (chu, ham, kieu) => `<button type="button" class="btn ${kieu || ''}" onclick="KhoSCGD.${ham}">${chu}</button>`;
  const muc = (t) => `<h4 class="kg-muc">${t}</h4>`;
  const kv = (ds) => `<div class="kg-kv">${ds.filter(Boolean).map(([a, b, ca]) => `<div${ca ? ' style="grid-column:1/-1;"' : ''}><span>${a}</span>${b}</div>`).join('')}</div>`;
  const luoi = (ds) => `<div class="kg-luoi">${ds.join('')}</div>`;
  const nhap = (id, nhan, bb, them) => o(nhan, `<input id="${id}" ${them || ''}>`, bb);
  const chon = (id, nhan, ds, bb, dau, them) => o(nhan, `<select id="${id}" ${them || ''}>${luaChon(ds, '', dau)}</select>`, bb);
  const chu = (id, nhan, bb) => o(nhan, `<textarea id="${id}" maxlength="1000"></textarea>`, bb, 'ca');
  const tep = (id) => { const f = el(id); return f && f.files && f.files.length ? [...f.files].map((x) => x.name).join(', ') : ''; };
  const dmy = (d) => T.dmy(d);
  const paTen = (p) => (p.sc.phuongAn ? C.PA[p.sc.phuongAn] : '-');
  const ttBh = (b) => `<span class="kg-tt ${b.tt === 'Còn bảo hành' ? 'luc' : b.tt === 'Hết bảo hành' ? 'do' : 'xam'}">${b.tt}</span>${b.den ? ` <span class="kg-goi">đến ${dmy(b.den)}</span>` : ''}`;

  // =================== SCR-KHO10-01: DANH SÁCH ===================
  const MAN = {};
  function man(id, cfg) {
    MAN[id] = cfg = cfg || {}; st(id, {}); BANG[id] = () => bang(id);
    return khung(id, () => {
      const ds = goc(id); const coTrong = (lay) => (x) => !cfg.cuaToi || ds.some((p) => lay(p) === (Array.isArray(x) ? x[0] : x)); const dem = (t) => so(ds.filter((p) => p.trangThai === t).length);
      return `<div class="page-header"><div><h1 class="page-title">${cfg.ten || 'Sự cố, bảo hành và đổi trả'}</h1><p class="page-desc">Theo một thiết bị từ lúc báo đến lúc xử lý xong.</p></div><div class="flex">${nut('Tạo phiếu sự cố', `formTao('${id}')`, 'btn-primary')}</div></div>`
        + the(id, 'tt', ['Chờ duyệt', 'Đã duyệt', 'Đang thực hiện', 'Hoàn tất'].map((t) => [t, t, dem(t)]))
        + `<div class="card"><div class="kg-loc" style="grid-template-columns:repeat(auto-fit,minmax(140px,1fr));">${[lcTim(id, 'Mã phiếu, Serial, tên hàng'), lcChon(id, 'Trạng thái', 'tt', ['Nháp', 'Chờ duyệt', 'Từ chối', 'Đã duyệt', 'Đang thực hiện', 'Hoàn tất', 'Đã hủy']), lcChon(id, 'Loại phiếu', 'loai', C.LOAI.filter(coTrong((p) => p.sc.loai))), lcChon(id, 'Cấp gửi', 'cap', C.CAP_GUI.filter(coTrong((p) => p.sc.capGui))), lcChon(id, 'Phương án', 'pa', Object.entries(C.PA).filter(coTrong((p) => p.sc.phuongAn))), lcChon(id, 'Bảo hành', 'bh', ['Còn bảo hành', 'Hết bảo hành', 'Chưa có thông tin']), lcNgay(id, 'Từ ngày', 'tu'), lcNgay(id, 'Đến ngày', 'den')].join('')}</div><div id="nxb-${id}" class="nx-gon">${bang(id)}</div></div>`;
    });
  }
  function goc(id) { const c = MAN[id]; return C.ds().filter((p) => (c.cuaToi ? p.nguoiLap === nguoi() : p.kho === c.kho || p.sc.chuyenTu === c.kho)); }
  function bang(id) {
    const f = S[id];
    const ds = goc(id).filter((p) => { const s = p.sc; return (!f.tt || p.trangThai === f.tt) && (!f.loai || s.loai === f.loai) && (!f.cap || s.capGui === f.cap) && (!f.pa || s.phuongAn === f.pa) && (!f.bh || s.baoHanh.tt === f.bh) && trongNgay(f, p.ngayLap) && (!f.tim || K.boDau(`${p.ma} ${s.maHang} ${s.serial} ${p.dong[0].ten} ${s.chu}`).includes(K.boDau(f.tim))); });
    const pg = phanTrang(id, ds);
    return bangHtml(['Mã phiếu', 'Loại', 'Thiết bị', 'Chủ sở hữu', 'Người báo', 'Bảo hành', 'Phương án', 'Trạng thái'], pg.hien.map((p) => `<tr><td><button type="button" class="kg-lk kg-ma" onclick="KhoSCGD.moSc('${p.ma}')">${p.ma}</button><div class="small muted">${ngayGio(p.ngayLap)}</div></td><td>${p.sc.loai}<div class="small muted">${p.sc.capGui}</div></td><td><b>${esc(p.dong[0].ten)}</b><div class="small muted">${esc(p.sc.maHang || `Số lượng ${so(p.dong[0].sl)}`)}</div></td><td>${esc(p.sc.chu)}</td><td>${esc(K.ten(p.nguoiLap))}</td><td>${ttBh(p.sc.baoHanh)}</td><td>${paTen(p)}</td><td>${tt(p.trangThai)}</td></tr>`), 'Không có phiếu sự cố phù hợp.', pg.thanh);
  }

  // =================== SCR-KHO10-02: TẠO PHIẾU ===================
  let F = null;
  function formTao(id, ma, saoTu) {
    const c = MAN[id] || {}; const n = K.nguoi(nguoi()); const p = ma || saoTu ? K.phieu(ma || saoTu) : null; const s = p ? p.sc : {};
    const capMac = n.vaiTro.includes('Sale') ? 'Sale báo thay khách' : n.vaiTro.includes('Nhân viên') && n.vaiTro.length === 1 ? 'Nhân viên' : c.kho && (K.kho(c.kho) || {}).cap === 1 ? 'Đại lý cấp 1' : 'Kho cấp 0';
    F = { id, ma: ma || '', saoTu: saoTu || '', capGui: s.capGui || capMac };
    const capDs = capMac === 'Đại lý cấp 1' ? ['Đại lý cấp 1', 'Đại lý cấp 2'] : [capMac];
    const goc = K.doc().phieu.filter((x) => ['xuatBan', 'xuatQua', 'banGiao'].includes(x.loai) && x.trangThai === 'Đã ghi sổ' && (!c.kho || x.kho === c.kho));
    const laNv = n.vaiTro.includes('Nhân viên') && n.vaiTro.length === 1;
    const cua = laNv ? T.cuaNguoi(n.ma, true) : [];
    const gocXem = laNv ? goc.filter((x) => cua.some((h) => h.phieu === x.ma)) : goc;
    const goiY = n.vaiTro.includes('Nhân viên') && n.vaiTro.length === 1 ? T.cuaNguoi(n.ma, true).filter((x) => x.ma).map((x) => [x.ma, `${x.ten === undefined ? '' : ''}${(K.sku(x.sku) || {}).name} - ${x.ma}`]) : K.doc().maVach.filter((m) => m.loai === 'UNT' && m.trangThai === 'Đã bán' && m.hieuLuc === 'Đang hiệu lực').slice(-5).map((m) => [m.ma, `${(K.sku(m.sku) || {}).name} - ${m.ma} - ${m.nguoiGiu}`]);
    G.mo({ co: 'rong', tieuDe: ma ? `Sửa phiếu ${p.ma}` : saoTu ? `Tạo phiếu sự cố, sao chép từ ${saoTu}` : 'Tạo phiếu sự cố', phu: 'Quét mã thiết bị. Thiết bị không có mã riêng thì chọn đơn hoặc phiếu gốc và số lượng.', than:
      luoi([chon('scLoai', 'Loại phiếu', C.LOAI, true, 'Chọn loại'), chon('scCap', 'Cấp gửi', capDs, true),
        o('Mã thiết bị hoặc Serial', `<input id="scMa" list="scGoiY" placeholder="Quét hoặc nhập UNT, Serial" onchange="KhoSCGD.xemTb()"><datalist id="scGoiY">${goiY.map(([v, t]) => `<option value="${esc(v)}">${esc(t)}</option>`).join('')}</datalist>`, false, 'ca'),
        o('Hoặc phiếu gốc', `<select id="scGoc" onchange="KhoSCGD.doiGoc()">${luaChon(gocXem.map((x) => [x.ma, `${x.ma} - ${x.dich}`]), '', 'Không chọn')}</select>`), o('Mặt hàng trên phiếu gốc', '<select id="scSku" onchange="KhoSCGD.xemTb()"><option value="">-</option></select>'), nhap('scSl', 'Số lượng', false, 'type="number" min="1" value="1"')])
      + '<div id="scTb" style="margin:12px 0;"></div>'
      + luoi([chu('scMoTa', 'Mô tả tình trạng', true), nhap('scLienHe', 'Người liên hệ', true), o('Ảnh, video', '<input type="file" id="scAnh" multiple accept="image/*,video/*">')]),
      chan: `<button type="button" class="btn" onclick="KhoGD.dong(1)">Đóng</button>${nut('Lưu nháp', 'gui(false)')}${nut('Gửi phiếu', 'gui(true)', 'btn-primary')}` });
    if (p) { el('scLoai').value = s.loai; el('scCap').value = s.capGui; el('scMoTa').value = s.moTa; el('scLienHe').value = s.lienHe; if (s.maHang) el('scMa').value = s.maHang; else { el('scGoc').value = s.goc; doiGoc(); el('scSku').value = s.sku; el('scSl').value = p.dong[0].sl; } xemTb(); } else el('scLienHe').value = n.ten;
  }
  // Mở sẵn phiếu cho một thiết bị, gọi từ Tài sản đang giữ, ngoại lệ giao nhận
  function baoMa(ma) { formTao(''); el('scMa').value = ma || ''; xemTb(); }
  function doiGoc() { const g = K.phieu(gt('scGoc')); el('scSku').innerHTML = g ? luaChon([...new Set(g.dong.map((d) => d.sku))].filter((s) => { const n = K.nguoi(nguoi()); return !(n.vaiTro.includes('Nhân viên') && n.vaiTro.length === 1) || T.cuaNguoi(n.ma, true).some((h) => h.phieu === g.ma && h.sku === s); }).map((s) => [s, (K.sku(s) || {}).name || s]), '') : '<option value="">-</option>'; if (g) el('scMa').value = ''; xemTb(); }
  const docForm = () => ({ ma: F.ma, loai: gt('scLoai'), capGui: gt('scCap'), maHang: gt('scMa').trim(), goc: gt('scMa').trim() ? '' : gt('scGoc'), sku: gt('scMa').trim() ? '' : gt('scSku'), sl: Number(gt('scSl')), moTa: gt('scMoTa'), lienHe: gt('scLienHe'), anh: tep('scAnh') });
  // Phần hệ thống tự hiện: chủ sở hữu, nguồn, người giữ, bảo hành, lịch sử
  function theTb(t) {
    return kv([['Thiết bị', `${esc(t.ten)}${t.serial ? `<div class="kg-goi">Serial ${esc(t.serial)}</div>` : ''}`], ['Chủ sở hữu', `${esc(t.chu)}<div class="kg-goi">${C.LOAI_CHU[t.chuLoai]}</div>`], ['Đơn hoặc phiếu gốc', t.goc ? lkPhieu(t.goc) : '-'], ['Đang giữ', esc(t.nguoiGiu || '-')], ['Hạn bảo hành', ttBh(t.baoHanh)], ['Lịch sử sự cố', t.lichSu.length ? t.lichSu.map((p) => `<span class="kg-ma">${p.ma}</span> ${tt(p.trangThai)}`).join('<br>') : 'Chưa có']]);
  }
  function xemTb() {
    const o1 = docForm(); const d = el('scTb');
    if (!o1.maHang && !o1.goc) { d.innerHTML = ''; return; }
    const t = C.traCuu(Object.assign({ boQua: F.ma }, o1));
    d.innerHTML = t.loi ? `<div class="kg-loi">${esc(t.loi)}</div>` : `${t.dangMo ? `<div class="kg-loi">Thiết bị đang có phiếu mở <b>${t.dangMo.ma}</b>. Không lập thêm phiếu.</div>` : ''}${theTb(t)}${t.trongKho ? '<div class="kg-tin">Hàng đang trong kho được tạm giữ ngay khi gửi phiếu.</div>' : ''}`;
  }
  function gui(guiDi) {
    const r = C.luu(docForm(), nguoi(), guiDi);
    if (!r.ok) { baoLoi(r.loi); return; }
    G.ganSao(r, F.saoTu);
    G.dong(1); G.lamMoi(); toast(guiDi ? `Đã gửi ${r.phieu.ma}.` : `Đã lưu nháp ${r.phieu.ma}.`); moSc(r.phieu.ma);
  }

  // =================== SCR-KHO10-03, 04, 05: CHI TIẾT ===================
  const buocHtml = (ds) => `<ol class="kg-dong">${ds.map(([ten, xong, ct]) => `<li>${xong ? '✓' : '○'} <b>${ten}</b>${ct ? `<div class="phu">${ct}</div>` : ''}</li>`).join('')}</ol>`;
  const khoi = (tieuDe, ruot, nutDs) => `${muc(tieuDe)}<div class="kg-tin" style="background:#fff;">${ruot}${nutDs ? `<div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap;">${nutDs}</div>` : ''}</div>`;

  function phanKiemTra(p, toi) {
    const s = p.sc; const k = s.kiemTra;
    const da = k ? kv([['Tình trạng', esc(k.tinhTrang)], ['Nguyên nhân lỗi', esc(k.nguyenNhan || '-')], ['Đề xuất', C.PA[k.deXuat]], ['Bằng chứng', esc(k.bangChung || '-')], ['Người kiểm tra', `${esc(k.nguoi)}, ${ngayGio(k.luc)}`], ['Phí', s.phi ? `${s.phi.so ? tien(s.phi.so) : 'Chưa nhập'} - ${s.phi.dongY === true ? 'người báo đã đồng ý' : s.phi.dongY === false ? 'người báo không đồng ý' : 'chờ người báo đồng ý'}` : 'Không thu phí']]) : '';
    if (p.trangThai !== 'Chờ duyệt' || !C.laKho(toi, p.kho)) return k ? muc('Kết quả kiểm tra') + da : p.trangThai === 'Chờ duyệt' ? muc('Kết quả kiểm tra') + '<div class="kg-bao">Chờ kho kiểm tra thiết bị. Chưa có kết quả thì chưa duyệt được.</div>' : '';
    return (k ? muc('Kết quả kiểm tra') + da : '') + khoi(k ? 'Ghi lại kết quả kiểm tra' : 'Ghi kết quả kiểm tra', luoi([nhap('ktTt', 'Tình trạng', true, 'placeholder="Mô tả tình trạng thực tế"'), chon('ktNn', 'Nguyên nhân lỗi', C.NGUYEN_NHAN, !['Trả hàng', 'Báo mất'].includes(s.loai), 'Chọn'), chon('ktDx', 'Đề xuất phương án', C.paHop(p).map((x) => [x, C.PA[x]]), true, 'Chọn'), nhap('ktPhi', 'Phí sửa ngoài bảo hành', false, 'type="number" min="0" placeholder="Chỉ khi hết hạn hoặc lỗi người dùng"'), o('Ảnh, video', '<input type="file" id="ktAnh" multiple>')]), nut('Lưu kết quả kiểm tra', `luuKt('${p.ma}')`, 'btn-primary'));
  }
  const luuKt = (ma) => xong(C.kiemTra(ma, { tinhTrang: gt('ktTt'), nguyenNhan: gt('ktNn'), deXuat: gt('ktDx'), phi: gt('ktPhi'), bangChung: tep('ktAnh') }, nguoi()), ma, 'Đã lưu kết quả kiểm tra.');

  function phanDuyet(p, toi) {
    const b = K.buocDuyet(p); if (!b || !C.laDuyet(toi)) return '';
    const d = K.duocDuyet(p, toi); if (!d.ok) return `<div class="kg-bao">${esc(d.loi)}</div>`;
    if (!p.sc.kiemTra) return '';
    const chonSan = p.sc.phuongAn || p.sc.kiemTra.deXuat; const lan2 = b === 2;
    return khoi(lan2 ? 'Duyệt cuối' : 'Chấp nhận và chọn phương án', `${p.giaTri >= K.NGUONG_GOC ? `<div class="kg-goi">Đổi hoặc trả hàng ${K.thayTong(nguoi(), p) ? `giá trị ${tien(p.giaTri)}` : 'từ ngưỡng duyệt cuối'} cần duyệt cuối.</div>` : ''}` + luoi([o('Phương án', `<select id="dyPa" ${lan2 ? 'disabled' : ''}>${luaChon(C.paHop(p).map((x) => [x, C.PA[x]]), chonSan)}</select>`, true), nhap('dyYk', 'Ý kiến')]), `${nut(lan2 ? 'Duyệt cuối' : 'Chấp nhận', `duyet('${p.ma}')`, 'btn-primary')}<button type="button" class="btn btn-danger" onclick="KhoSCGD.tuChoi('${p.ma}')">Từ chối</button>`);
  }
  const duyet = (ma) => { const r = C.duyet(ma, gt('dyPa'), gt('dyYk'), nguoi()); xong(r, ma, r.cho ? 'Đã duyệt lần một, chờ duyệt cuối.' : 'Đã duyệt.'); };
  const tuChoi = (ma) => G.hoiLyDo({ tieuDe: `Từ chối ${ma}`, phu: 'Hàng đang giữ cho phiếu sẽ được nhả.', nut: 'Từ chối phiếu', xong: (l) => { const r = K.tuChoi(ma, nguoi(), l); if (r.ok) { G.lamMoi(); moSc(ma); toast('Đã từ chối.'); } return r; } });

  // SCR-KHO10-04
  function phanSua(p, toi) {
    const s = p.sc; const b = s.buoc; const lam = ['Đã duyệt', 'Đang thực hiện'].includes(p.trangThai) && C.laKho(toi, p.kho);
    let ra = muc('Tiếp nhận, sửa chữa và gửi hãng') + buocHtml([
      ['Tiếp nhận và cách ly', b.nhan, b.nhan ? `Biên nhận ${b.nhan.ma}. ${esc(b.nhan.tinhTrang)}. Phụ kiện: ${esc(b.nhan.phuKien || 'không')}. Hẹn trả ${dmy(b.nhan.henTra)}.${b.nhan.thoaThuan ? ` Thỏa thuận: ${esc(b.nhan.thoaThuan)}.` : ''}` : ''],
      ['Gửi hãng hoặc đơn vị sửa (nếu cần)', b.gui, b.gui ? `${esc(b.gui.noi)}, mã phiếu hãng ${esc(b.gui.maHang || '-')}. Gửi ${ngayGio(b.gui.ngay)}, hẹn ${dmy(b.gui.hen)}.${!b.kiemDinh && b.gui.hen < T.homNay() ? ' <span class="kg-tt do">Quá hẹn</span>' : ''}` : ''],
      ['Nhận lại và kiểm định', b.kiemDinh, b.kiemDinh ? `${b.kiemDinh.dat ? 'Đạt' : 'Không đạt'}. ${esc(b.kiemDinh.ketQua)}. Chi phí ${tien(b.kiemDinh.chiPhi)}.` : ''],
      [s.trongKho || s.chuLoai === 'taiSan' ? 'Nhập lại kho' : 'Giao trả người nhận', b.tra, b.tra ? `${esc(b.tra.nguoiNhan)}, ${ngayGio(b.tra.luc)}. Sửa ${so(b.tra.ngaySua)} ngày.` : '']
    ]) + `<div class="kg-goi">Số lần sửa bảo hành của thiết bị: ${so(C.soLanSua(p))}. Từ 3 lần vẫn lỗi thì chọn đổi mới hoặc trả hàng.</div>`;
    if (!lam || s.choNhanCap0) return ra;
    if (!b.nhan) return ra + khoi('Lập biên nhận', luoi([nhap('tnTt', 'Tình trạng khi nhận', true), nhap('tnPk', 'Phụ kiện kèm theo'), nhap('tnHen', 'Ngày hẹn trả', true, `type="date" min="${T.homNay()}"`), nhap('tnTht', 'Thỏa thuận trong lúc chờ sửa')]), nut('Tiếp nhận thiết bị', `tiepNhan('${p.ma}')`, 'btn-primary'));
    const dat = b.kiemDinh && b.kiemDinh.dat;
    if (!dat) {
      if (!b.gui || b.kiemDinh) ra += khoi('Gửi hãng', luoi([nhap('ghNoi', 'Nơi gửi', true), nhap('ghMa', 'Mã phiếu của hãng'), nhap('ghHen', 'Ngày hẹn nhận lại', true, 'type="date"')]), nut('Ghi nhận đã gửi', `guiHang('${p.ma}')`));
      ra += khoi('Kiểm định sau sửa', luoi([chon('kdDat', 'Kết quả', [['co', 'Đạt'], ['khong', 'Không đạt']], true, 'Chọn'), nhap('kdNd', 'Nội dung đã sửa, nhận xét', true), nhap('kdCp', 'Chi phí', false, 'type="number" min="0" value="0"'), s.maHang ? nhap('kdSr', 'Serial mới nếu hãng đổi chiếc khác') : '']), nut('Lưu kiểm định', `kiemDinh('${p.ma}')`, 'btn-primary'));
    } else if (C.canGuiVe(p)) ra += khoi('Gửi lại kho cấp 1', `<div class="kg-goi">Sửa xong, gửi về ${esc(K.tenKho(s.chuyenTu))} ${s.chuLoai === 'khach' ? 'để trả khách' : 'để nhập lại'}.</div>`, nut('Gửi lại kho cấp 1', `guiVe('${p.ma}')`, 'btn-primary'));
    else if (s.dangVe) ra += khoi('Hàng đang gửi về', '<div class="kg-goi">Quét nhận thiết bị đã sửa.</div>', nut('Nhận lại từ cấp 0', `nhanVe('${p.ma}')`, 'btn-primary'));
    else ra += khoi(s.trongKho || s.chuLoai === 'taiSan' ? 'Đưa hàng ra khỏi khu cách ly' : 'Giao trả', s.trongKho || s.chuLoai === 'taiSan' ? `<div class="kg-goi">Hàng về đúng nhóm cũ.${s.chuLoai === 'taiSan' ? ' Giao lại cho người dùng bằng phiếu bàn giao mới.' : ''}</div>` + luoi([nhap('gtPhiVc', 'Phí vận chuyển', false, 'type="number" min="0" value="0"')]) : luoi([nhap('gtNguoi', 'Người nhận xác nhận', true), nhap('gtPhiVc', 'Phí vận chuyển', false, 'type="number" min="0" value="0"')]), nut(s.trongKho || s.chuLoai === 'taiSan' ? 'Nhập lại kho' : 'Xác nhận giao trả', `giaoTra('${p.ma}')`, 'btn-primary'));
    return ra;
  }
  const tiepNhan = (ma) => xong(C.tiepNhan(ma, { tinhTrang: gt('tnTt'), phuKien: gt('tnPk'), henTra: gt('tnHen'), thoaThuan: gt('tnTht') }, nguoi()), ma, 'Đã tiếp nhận thiết bị.');
  const guiHang = (ma) => xong(C.guiHang(ma, { noi: gt('ghNoi'), maHang: gt('ghMa'), hen: gt('ghHen') }, nguoi()), ma, 'Đã ghi nhận gửi hãng.');
  const kiemDinh = (ma) => xong(C.kiemDinh(ma, { dat: gt('kdDat'), ketQua: gt('kdNd'), chiPhi: gt('kdCp'), serialMoi: gt('kdSr') }, nguoi()), ma, 'Đã lưu kiểm định.');
  const guiVe = (ma) => xong(C.guiVe(ma, nguoi()), ma, 'Đã gửi lại kho cấp 1.');
  const nhanVe = (ma) => xong(C.nhanVe(ma, nguoi()), ma, 'Đã nhận lại thiết bị.');
  const giaoTra = (ma) => xong(C.giaoTra(ma, { nguoiNhan: gt('gtNguoi'), phiVc: gt('gtPhiVc') }, nguoi()), ma, 'Đã đóng phiếu.');

  // SCR-KHO10-05
  function phanDoi(p, toi) {
    const s = p.sc; const b = s.buoc; const lam = ['Đã duyệt', 'Đang thực hiện'].includes(p.trangThai) && C.laKho(toi, p.kho);
    const x = C.phieuThay(p); const md = K.MUC_DICH[C.mdThay(s)];
    let ra = muc('Đổi thiết bị') + buocHtml([
      ['Giữ thiết bị thay thế', b.giu, b.giu ? `${esc((K.sku(b.giu.sku) || {}).name)} ${esc(b.giu.ma)}. Phiếu ${lkPhieu(b.giu.phieu)} ${x ? tt(x.trangThai) : ''}` : `Lấy từ ${md.toLowerCase()}, không lấy chéo mục đích khác.`],
      ['Thu hồi và cách ly thiết bị lỗi', b.thu, b.thu ? `${esc(b.thu.nguoi)}, ${ngayGio(b.thu.luc)}` : ''],
      ['Xuất thiết bị thay thế', b.xuat, b.xuat ? `${esc(b.xuat.nguoi)}, ${ngayGio(b.xuat.luc)}` : ''],
      ['Người nhận xác nhận', b.nhanMoi, b.nhanMoi ? `${esc(b.nhanMoi.nguoiNhan)}. Hạn bảo hành mới đến ${dmy(s.baoHanhMoi.den)}.` : '']
    ]);
    if (b.giu && s.maHang && b.giu.ma) ra += `<div class="kg-goi">Liên kết: thiết bị cũ <span class="kg-ma">${esc(s.maHang)}</span>, thiết bị mới <span class="kg-ma">${esc(b.giu.ma)}</span>.</div>`;
    const nhanDuoc = p.trangThai === 'Đang thực hiện' && b.xuat && (C.laKho(toi, p.kho) || toi === p.nguoiLap);
    if (!lam && !nhanDuoc) return ra;
    if (!b.giu) {
      const skus = [...new Set(K.doc().ton.filter((t) => t.kho === p.kho && t.mucDich === C.mdThay(s) && (K.sku(t.sku) || {}).group === (K.sku(s.sku) || {}).group).map((t) => t.sku).concat(s.sku))];
      const con = C.maThay(p, s.sku);
      return ra + khoi('Chọn thiết bị thay thế', `<div class="kg-goi">Khả dụng cùng mẫu: ${so(K.khaDung(K.dongTon(p.kho, s.sku, C.mdThay(s))))}.</div>` + luoi([o('Mặt hàng', `<select id="dtSku" onchange="KhoSCGD.doiSku('${p.ma}')">${luaChon(skus.map((k) => [k, `${(K.sku(k) || {}).name}${k === s.sku ? ' (cùng mẫu)' : ''}`]), s.sku)}</select>`, true), o('Chiếc thay thế', `<select id="dtMa">${luaChon(con.map((m) => [m.ma, `${m.ma} ${m.serial}`]), '', 'Chọn')}</select>`)]) + '<label class="kg-chon" style="margin-top:8px;"><input type="checkbox" id="dtDy"><span>Đổi mẫu khác: người báo đã đồng ý.</span></label>' + trangThaiMau(s) + `<div style="margin-top:8px;">${nut('Xin Người duyệt đồng ý đổi mẫu', `xinMau('${p.ma}')`)}</div>`, nut('Giữ thiết bị', `giuTt('${p.ma}')`, 'btn-primary'));
    }
    if (!b.thu) return ra + khoi('Nhận thiết bị lỗi', s.maHang ? luoi([nhap('dtThu', 'Quét mã thiết bị lỗi', true, `placeholder="${s.maHang}"`)]) : '<div class="kg-goi">Đếm đủ số lượng lỗi trước khi nhận.</div>', nut('Nhận và cách ly', `thuMay('${p.ma}')`, 'btn-primary'));
    if (!b.xuat) return ra + khoi('Xuất thiết bị thay thế', `<div class="kg-goi">${s.chuLoai === 'taiSan' ? 'Tồn giảm khi người nhận xác nhận.' : 'Ghi sổ phiếu xuất thay thế.'}</div>` + luoi([nhap('dtPhiVc', 'Phí vận chuyển', false, 'type="number" min="0" value="0"')]), nut('Xuất thiết bị thay thế', `xuatThay('${p.ma}')`, 'btn-primary'));
    if (!b.nhanMoi) return ra + khoi('Người nhận xác nhận', s.chuLoai === 'taiSan' ? `<div class="kg-goi">${esc(s.nguoiGiu)} xác nhận đã nhận thiết bị.</div>` : luoi([nhap('dtNguoi', 'Người nhận', true)]), nut('Xác nhận đã nhận', `xacNhanDoi('${p.ma}')`, 'btn-primary'));
    return ra;
  }
  function doiSku(ma) { const p = K.phieu(ma); el('dtMa').innerHTML = luaChon(C.maThay(p, gt('dtSku')).map((m) => [m.ma, `${m.ma} ${m.serial}`]), '', 'Chọn'); }
  const giuTt = (ma) => xong(C.giuThayThe(ma, { sku: gt('dtSku'), ma: gt('dtMa'), dongY: el('dtDy').checked }, nguoi()), ma, 'Đã giữ thiết bị thay thế.');
  const trangThaiMau = (s) => { const x = s.dongYMau; if (!x) return '<div class="kg-goi">Đổi sang mẫu khác phải được Người duyệt đồng ý trước.</div>'; const ten = esc((K.sku(x.sku) || {}).name || x.sku); return x.tt === 'cho' ? `<div class="kg-tin">Đang chờ Người duyệt trả lời đề nghị đổi sang ${ten}.</div>` : x.tt === 'dongY' ? `<div class="kg-tin">${esc(K.ten(x.nguoi))} đã đồng ý đổi sang ${ten}.</div>` : `<div class="kg-loi">${esc(K.ten(x.nguoi))} không đồng ý đổi sang ${ten}.</div>`; };
  const xinMau = (ma) => xong(C.xinDoiMau(ma, gt('dtSku'), nguoi()), ma, 'Đã gửi đề nghị cho Người duyệt.');
  const dongYMau = (ma, y) => xong(C.traLoiDoiMau(ma, y, nguoi()), ma, 'Đã trả lời đề nghị đổi mẫu.');
  // Danh sách trên màn Duyệt tập trung
  function theDoiMau() {
    const ds = C.choDoiMau(nguoi()); if (!ds.length) return '';
    return `<div class="card"><div class="card-header"><h3 class="card-title">Đề nghị đổi mẫu thiết bị chờ bạn đồng ý</h3></div><div class="table-wrap"><table class="data-table"><thead><tr><th>Phiếu sự cố</th><th>Thiết bị hiện tại</th><th>Đổi sang</th><th></th></tr></thead><tbody>${ds.map((p) => `<tr><td class="kg-ma">${p.ma}</td><td>${esc(p.dong[0].ten)}</td><td>${esc((K.sku(p.sc.dongYMau.sku) || {}).name)}</td><td><button type="button" class="btn btn-sm" onclick="KhoSCGD.moSc('${p.ma}')">Mở phiếu</button></td></tr>`).join('')}</tbody></table></div></div>`;
  }
  const thuMay = (ma) => xong(C.thuMayLoi(ma, { ma: gt('dtThu') }, nguoi()), ma, 'Đã nhận thiết bị lỗi vào khu cách ly.');
  const xuatThay = (ma) => xong(C.xuatThay(ma, nguoi(), { phiVc: gt('dtPhiVc') }), ma, 'Đã xuất thiết bị thay thế.');
  const xacNhanDoi = (ma) => xong(C.xacNhanDoi(ma, { nguoiNhan: gt('dtNguoi') }, nguoi()), ma, 'Đã đóng phiếu.');

  function moSc(ma) {
    const p = K.phieu(ma); if (!p || !p.sc) return;
    const s = p.sc; const toi = nguoi(); const dang = ['Đã duyệt', 'Đang thực hiện'].includes(p.trangThai);
    const nutDs = [];
    if (K.coTheHuy(p).ok && K.duocHuy(p, toi).ok) nutDs.push(`<button type="button" class="btn btn-danger" onclick="KhoSCGD.huy('${ma}')">Hủy phiếu</button>`);
    if (p.nguoiLap === toi && p.trangThai === 'Nháp') { const id = Object.keys(MAN).find((k) => el('nx-' + k)); nutDs.push(nut('Sửa', `formTao('${id || ''}','${ma}')`), nut('Gửi phiếu', `guiLai('${ma}')`, 'btn-primary')); }
    nutDs.push(...G.nutSao(p));
    if (p.saoTu) nutDs.unshift(`<span class="kg-goi">Sao chép từ ${lkPhieu(p.saoTu)}</span>`);
    if (p.nguoiLap === toi && p.trangThai === 'Từ chối') nutDs.push(nut('Mở lại để sửa', `moLai('${ma}')`, 'btn-primary'));
    if ((K.kho(p.kho) || {}).cap === 1 && ['Chờ duyệt', 'Đã duyệt'].includes(p.trangThai) && C.laKho(toi, p.kho)) nutDs.push(nut('Chuyển lên cấp 0', `chuyen('${ma}')`));
    if (p.trangThai === 'Đang thực hiện' && C.laDuyet(toi) && s.phuongAn === 'sua') nutDs.push(nut('Chọn lại phương án', `formLai('${ma}')`));
    const thuPhi = s.phi && p.trangThai !== 'Đã hủy' && s.phi.dongY !== true && (toi === p.nguoiLap || C.laKho(toi, p.kho));
    let than = (p.trangThai === 'Từ chối' ? `<div class="kg-loi"><b>Lý do từ chối:</b> ${esc(p.lyDoTuChoi || '')}</div>` : '')
      + (p.luuY ? `<div class="kg-bao">${esc(p.luuY)}</div>` : '')
      + kv([['Loại phiếu', s.loai], ['Cấp gửi', s.capGui], ['Người báo', `${esc(K.ten(p.nguoiLap))}, ${ngayGio(p.ngayLap)}`], ['Kho xử lý', esc(K.tenKho(p.kho))], ['Người liên hệ', esc(s.lienHe)], ['Phương án', paTen(p)], ['Mô tả', esc(s.moTa), true], s.anh && ['Ảnh, video', esc(s.anh), true]])
      + muc('Thiết bị') + theTb({ ten: p.dong[0].ten, serial: s.serial, chu: s.chu, chuLoai: s.chuLoai, goc: s.goc, nguoiGiu: s.nguoiGiu, baoHanh: s.baoHanh, lichSu: C.ds().filter((x) => x.ma !== ma && s.maHang && x.sc.maHang === s.maHang) })
      + (s.maHang ? `<div class="kg-goi">Mã <span class="kg-ma">${esc(s.maHang)}</span>${s.maCu ? `, thay cho <span class="kg-ma">${esc(s.maCu)}</span>` : ''}</div>` : '')
      + (s.choNhanCap0 ? khoi('Hàng đang chuyển từ cấp 1', '<div class="kg-goi">Quét nhận để đưa vào khu cách ly kho cấp 0.</div>', C.laKho(toi, p.kho) ? nut('Nhận vào cách ly', `nhan('${ma}')`, 'btn-primary') : '') : '')
      + phanKiemTra(p, toi) + phanDuyet(p, toi)
      + (dang && C.duocDongY(p, toi) ? khoi('Đề nghị đổi mẫu', `<div class="kg-goi">${esc(K.ten(s.dongYMau.xin))} đề nghị đổi ${esc(p.dong[0].ten)} sang ${esc((K.sku(s.dongYMau.sku) || {}).name)}.</div>`, nut('Đồng ý', `dongYMau('${ma}',true)`, 'btn-primary') + nut('Không đồng ý', `dongYMau('${ma}',false)`)) : '')
      + (thuPhi ? khoi('Phí ngoài bảo hành', `<div class="kg-goi">Không bảo hành: ${esc(global.KhoNX.chinhSach().loaiTruBh[(K.sku(p.dong[0].sku) || {}).group] || global.KhoNX.LOAI_TRU_BH)}.</div>${s.phi.so ? `Phí ${tien(s.phi.so)}. Người báo đồng ý thì mới làm.` : ''}${C.laKho(toi, p.kho) ? luoi([nhap('phiSo', 'Số phí', true, `type="number" min="0" value="${s.phi.so || ''}"`)]) : ''}`, `${C.laKho(toi, p.kho) ? nut('Cập nhật phí', `datPhi('${ma}')`) : ''}${s.phi.so ? nut('Người báo đồng ý', `phi('${ma}',true)`, 'btn-primary') + nut('Không đồng ý', `phi('${ma}',false)`) : ''}`) : '');
    if (s.phuongAn && (dang || p.trangThai === 'Hoàn tất')) {
      if (s.phuongAn === 'sua') than += phanSua(p, toi);
      else if (s.phuongAn === 'doi') than += phanDoi(p, toi);
      else than += muc(C.PA[s.phuongAn]) + `<div class="kg-bao">${p.trangThai === 'Hoàn tất' ? `Đã đóng theo ${esc(s.buoc.hoan || s.buoc.bienBan || '-')}.` : s.phuongAn === 'tra' ? `Lập phiếu nhập hoàn ${s.goc ? `từ phiếu xuất ${esc(s.goc)}` : 'từ phiếu xuất của khách'}, trả đúng ${s.maHang ? `mã ${esc(s.maHang)}` : 'số lượng trên phiếu này'}. Ghi sổ xong thì phiếu sự cố tự đóng.` : 'Lập biên bản ở màn Biên bản mất, hỏng hẳn. Biên bản được duyệt thì phiếu sự cố tự đóng.'}</div>`;
    }
    const cp = s.chiPhiBh;
    if (cp && (C.laKho(toi, p.kho) || K.xemGiaVon(toi))) than += muc('Chi phí bảo hành') + `<div class="kg-goi">Phí sửa ${tien(cp.sua)}. Vận chuyển ${tien(cp.vanChuyen)}.${K.xemGiaVon(toi) ? ` Thiết bị thay thế ${tien(cp.thayThe)}. <b>Tổng ${tien(cp.tong)}</b>.` : ''} Đã gửi Kế toán.</div>`;
    than += muc('Dòng thời gian') + `<ul class="kg-dong">${p.lichSu.slice().reverse().map((h) => `<li><b>${esc(h.hanhDong)}</b> <span class="phu">- ${esc(h.nguoi)}, ${ngayGio(h.luc)}</span>${h.yKien ? `<div class="phu">${esc(h.yKien)}</div>` : ''}</li>`).join('')}</ul>`;
    G.mo({ ben: true, tieuDe: `${p.ma} - Phiếu sự cố`, phu: `${tt(p.trangThai)} ${ttBh(s.baoHanh)}`, than, chan: nutDs.join('') });
  }
  function xong(r, ma, tin) { if (!r.ok) { baoLoi(r.loi); return; } G.lamMoi(); moSc(ma); toast(tin); }
  const huy = (ma) => G.hoiLyDo({ tieuDe: `Hủy ${ma}`, phu: 'Hàng đang giữ cho phiếu sẽ được nhả.', nut: 'Hủy phiếu', xong: (l) => { const r = K.huy(ma, nguoi(), l); if (r.ok) { G.lamMoi(); moSc(ma); toast('Đã hủy.'); } return r; } });
  const guiLai = (ma) => xong(C.guiPhieu(ma, nguoi()), ma, 'Đã gửi phiếu.');
  const moLai = (ma) => xong(K.moLai(ma, nguoi()), ma, 'Phiếu đã về nháp.');
  const nhan = (ma) => xong(C.nhanTuCap1(ma, nguoi()), ma, 'Đã nhận vào khu cách ly.');
  const chuyen = (ma) => G.hoiLyDo({ tieuDe: `Chuyển ${ma} lên kho cấp 0`, nut: 'Chuyển phiếu', mau: 'btn-primary', xong: (l) => { const r = C.chuyenCap0(ma, l, nguoi()); if (r.ok) { G.lamMoi(); moSc(ma); toast('Đã chuyển lên cấp 0.'); } return r; } });
  const phi = (ma, v) => xong(C.dongYPhi(ma, v, nguoi()), ma, 'Đã ghi nhận ý kiến.');
  const datPhi = (ma) => xong(C.datPhi(ma, Number(gt('phiSo')), nguoi()), ma, 'Đã cập nhật phí.');
  function formLai(ma) {
    const p = K.phieu(ma);
    G.mo({ tang: 2, co: 'hep', tieuDe: `Chọn lại phương án ${ma}`, than: luoi([chon('clPa', 'Phương án mới', C.paHop(p).filter((x) => x !== p.sc.phuongAn).map((x) => [x, C.PA[x]]), true), chu('clLd', 'Lý do', true)]), chan: `<button type="button" class="btn" onclick="KhoGD.dong(2)">Đóng</button>${nut('Chọn lại', `lai('${ma}')`, 'btn-primary')}` });
  }
  function lai(ma) { const r = C.chonLai(ma, gt('clPa'), gt('clLd'), nguoi()); if (!r.ok) { baoLoi(r.loi, 2); return; } G.dong(2); G.lamMoi(); moSc(ma); toast('Đã chọn lại phương án.'); }

  const moCu = G.moThay; G.moThay = (ma) => { const p = K.phieu(ma); if (p && p.sc) { moSc(ma); return true; } return moCu ? moCu(ma) : false; };

  G.themSao(['ycSuCo'], (ma) => formTao('', '', ma));
  global.KhoSCGD = { man, formTao, baoMa, doiGoc, xemTb, gui, moSc, luuKt, duyet, tuChoi, tiepNhan, guiHang, kiemDinh, giaoTra, guiVe, nhanVe, doiSku, giuTt, xinMau, dongYMau, theDoiMau, thuMay, xuatThay, xacNhanDoi, huy, guiLai, moLai, nhan, chuyen, phi, datPhi, formLai, lai };
})(window);
