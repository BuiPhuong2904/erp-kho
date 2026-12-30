/* =====================================================================
   KHO - MÀN HÌNH P1 (đợt 6). Quy tắc nằm ở kho_theo_doi.js.
   Trang gọi KhoTDGD.caiDat({ vai, kho, di }) một lần, rồi KhoTDGD.man(khoa).
   vai: cap0, cap1, duyet, sale
   ===================================================================== */
(function (global) {
  'use strict';
  const K = global.KhoChung; const N = global.KhoNX; const T = global.KhoTS; const SC = global.KhoSC; const D = global.KhoTD; const G = global.KhoGD; const X = global.KhoNXGD.khoi;
  const { esc, tt, o, luaChon, gt, toast, baoLoi, el, lkPhieu } = G; const { so, tien, ngayGio } = K;
  const { st, khung, S, phanTrang, bangHtml } = X;
  let cd = { vai: 'cap0', kho: K.KHO0, di: {} };
  const caiDat = (c) => { cd = Object.assign(cd, c); };
  const nguoi = () => G.nguoi();
  const ten = D.tenSku;
  const nut = (chu, ham, kieu) => `<button type="button" class="btn ${kieu || ''}" onclick="${ham}">${chu}</button>`;
  const dauTrang = (t, mo, n) => `<div class="page-header"><div><h1 class="page-title">${t}</h1><p class="page-desc">${mo}</p></div><div class="flex">${n || ''}</div></div>`;
  const loc = (ds) => `<div class="kg-loc" style="grid-template-columns:repeat(auto-fit,minmax(160px,1fr));">${ds.join('')}</div>`;
  const the = (dau, dong, trong) => `<div class="card">${(() => { const t = G.chiaTrang(dong); return dong.length ? `<div class="table-wrap"><table class="data-table"><thead><tr>${dau.map((x) => `<th>${x}</th>`).join('')}</tr></thead><tbody>${t.than}</tbody></table></div>${t.thanh}` : `<div class="kg-trong">${trong || 'Không có dữ liệu.'}</div>`; })()}</div>`;
  const id = (k) => `td-${k}`;
  const chon = (k, nhan, khoa, ds, dau) => o(nhan, `<select onchange="KhoNXGD.datVe('${id(k)}','${khoa}',this.value)">${luaChon(ds, S[id(k)][khoa], dau)}</select>`);
  const nhapO = (ma, nhan, them, bb) => o(nhan, `<input id="${ma}" ${them || ''}>`, bb);
  const veLai = () => G.lamMoi();
  const xong = (r, tin) => { if (!r.ok) { baoLoi(r.loi); return false; } G.dong(1); veLai(); toast(tin); return true; };
  const hoi = (tieuDe, than, chuNut, ham) => G.mo({ co: 'hep', tieuDe, than, chan: `<button type="button" class="btn" onclick="KhoGD.dong(1)">Đóng</button>${nut(chuNut, ham, 'btn-primary')}` });
  const khoCua = () => (cd.vai === 'cap1' || cd.vai === 'cap0' ? cd.kho : '');
  const dsKho = () => K.doc().khos.filter((x) => x.cap === 0 || x.cap === 1).map((x) => [x.ma, x.ten]);
  const xemGia = () => !!K.nguoi(nguoi()).giaVon;
  const di = (dich) => { const f = cd.di[dich]; if (f) f(); };

  // =================== SCR-KHO01-07: QUÉT NHANH ===================
  // Mở đúng màn rồi điền sẵn mã vừa quét vào form của nghiệp vụ
  const chuaMa = (p, ma) => p.dong.some((x) => K.maCuaDong(x).includes(ma));
  const DONG = ['Đã ghi sổ', 'Hoàn tất', 'Đã hủy', 'Từ chối'];
  function moVoiMa(viec, ma) {
    const m = K.timMa(ma); if (!m) return;
    const tim = (f) => K.doc().phieu.find((p) => f(p) && chuaMa(p, m.ma));
    if (viec === 'baoMa') { global.KhoSCGD.baoMa(m.ma); return; }
    if (viec === 'moGiu') { if (N.don(m.giuCho)) global.KhoNXGD.moDon(m.giuCho); else G.moPhieu(m.giuCho); return; }
    if (viec === 'nhanLoi') { global.KhoSCGD.nhan(m.giuCho); return; }
    const dich = { chuyen: 'chuyen', banGiao: 'taiSan', thuHoi: 'taiSan', kiemTra: 'taiSan', nhanSua: 'taiSan', xuat: 'xuat', tang: 'qua', cap: 'cap', nhan: 'cap', hoan: 'hoan', nhap: 'nhap', suCo: 'suCo' }[viec];
    if (!dich) { di({ xemQuyen: 'qua', nhapMoi: 'nhap', kiemKe: 'kiemKe' }[viec]); return; }
    di(dich);
    if (viec === 'chuyen') global.KhoTSGD.formCd({ kho: m.kho, tu: m.mucDich, sku: m.sku, dsMa: m.loai === 'UNT' ? [m.ma] : [] });
    else if (viec === 'banGiao') global.KhoTSGD.formBg({ kho: m.kho, ma: m.ma });
    else if (viec === 'thuHoi') { const c = T.ts().giu.find((x) => x.ma === m.ma && x.sl > 0); if (c) global.KhoTSGD.formThuCd({ kho: c.kho, giuId: c.id }); }
    else if (viec === 'kiemTra') global.KhoTSGD.formKq({ ma: m.ma });
    else if (viec === 'nhanSua') { const p = tim((x) => x.loai === 'guiSua' && !DONG.includes(x.trangThai)) || tim((x) => x.loai === 'guiSua'); if (p) global.KhoTSGD.formNhanSua(p.ma); }
    else if (viec === 'xuat') {
      const d = N.nx().don.find((x) => x.kho === m.kho && ['Chờ xác nhận', 'Đã xác nhận'].includes(x.tt) && !x.daXuat && x.dong.some((y) => y.sku === m.sku) && N.phieuCuaDon(x).length);
      if (!d) { toast(`Chưa có đơn nào chờ xuất ${ten(m.sku)}.`, 'info'); return; }
      global.KhoNXGD.quetDon(d.ma); if (m.loai === 'UNT') G.nhanMa('xuat', m.ma);
    } else if (viec === 'tang') {
      const p = K.doc().phieu.find((x) => x.loai === 'xuatQua' && x.kho === m.kho && x.trangThai === 'Bản nháp' && x.dong.some((y) => y.sku === m.sku));
      if (p) { global.KhoNXGD.quetQua(p.ma); if (m.loai === 'UNT') G.nhanMa('xuat', m.ma); } else global.KhoNXGD.formQua('', '', { kho: m.kho, sku: m.sku });
    } else if (viec === 'cap') { if (cd.vai === 'cap1') global.KhoCHGD.formYc(cd.kho, m.loai === 'PRD' ? 'ycCapHang' : 'ycTraHang', '', { dong: [{ sku: m.sku, mucDich: m.mucDich || 'sale', sl: 1 }] }); }
    else if (viec === 'nhan') { const p = tim((x) => x.dot && x.trangThai === 'Đã ghi sổ'); if (p) { if (p.dot.khoNhan === cd.kho) global.KhoCHGD.formNhan(p.ma); else global.KhoCHGD.moDot(p.ma); } }
    else if (viec === 'hoan') { const p = SC.nguonXuat(m.ma); const e = el('thGoc'); if (p && e && [...e.options].some((x) => x.value === p.ma)) { e.value = p.ma; xemQua(); } else toast(`Không tìm thấy phiếu xuất gốc của mã ${m.ma}, chọn phiếu trong danh sách.`, 'info'); }
    else if (viec === 'nhap') { const p = tim((x) => /^nhap/.test(x.loai)); if (p) G.moPhieu(p.ma); }
    else if (viec === 'suCo') { const p = tim((x) => x.loai === 'ycSuCo'); if (p) global.KhoSCGD.moSc(p.ma); }
  }
  function thaoTac(m) {
    const q = []; const them = (chu, viec, dich) => { if (cd.di[dich]) q.push([chu, `KhoTDGD.moVoiMa('${viec}','${m.ma}')`]); };
    const loiMa = (chu) => q.push([chu, `KhoTDGD.moVoiMa('baoMa','${m.ma}')`]);
    const c0 = cd.vai === 'cap0'; const tt = m.trangThai;
    const pg = m.giuCho ? K.phieu(m.giuCho) : null;
    // Máy lỗi cấp 1 chuyển lên: chỉ kho cấp 0 xác nhận, theo đúng phiếu sự cố
    if (pg && pg.sc && pg.sc.choNhanCap0 && pg.sc.maHang === m.ma) { if (c0) q.push(['Xác nhận đã nhận', `KhoTDGD.moVoiMa('nhanLoi','${m.ma}')`]); return q; }
    // Mã đang giữ chỗ: chưa được dùng cho việc khác
    if (m.giuCho && tt === 'Trong kho') { q.push(['Mở chứng từ đang giữ hàng', `KhoTDGD.moVoiMa('moGiu','${m.ma}')`]); them('Kiểm kê', 'kiemKe', 'kiemKe'); return q; }
    if (m.loai === 'ENT') them('Xem gói và quyền lợi', 'xemQuyen', 'qua');
    else if (m.hieuLuc === 'Dự kiến') them('Mở phiếu nhập chứa mã', 'nhap', 'nhap');
    else if (m.hieuLuc !== 'Đang hiệu lực') return q;
    else if (m.loai === 'PRD') { them('Nhập kho', 'nhapMoi', 'nhap'); them('Xuất bán', 'xuat', 'xuat'); them('Xuất tặng', 'tang', 'qua'); them('Chuyển mục đích', 'chuyen', 'chuyen'); them('Cấp hàng, trả hàng', 'cap', 'cap'); them('Kiểm kê', 'kiemKe', 'kiemKe'); }
    else if (tt === 'Trong kho') {
      if (m.mucDich === 'sale') them('Xuất bán theo đơn', 'xuat', 'xuat'); if (m.mucDich === 'gift') them('Xuất tặng', 'tang', 'qua'); if (m.mucDich === 'internal') them('Bàn giao', 'banGiao', 'taiSan');
      them('Chuyển mục đích', 'chuyen', 'chuyen'); them(c0 ? 'Cấp hàng' : 'Trả về cấp 0', 'cap', 'cap'); loiMa(m.mucDich === 'internal' ? 'Báo hỏng hoặc mất' : 'Báo lỗi'); them('Kiểm kê', 'kiemKe', 'kiemKe');
    } else if (tt === 'Đang vận chuyển') them('Xác nhận thực nhận', 'nhan', 'cap');
    else if (tt === 'Đang sử dụng') { them('Thu hồi, điều chuyển người giữ', 'thuHoi', 'taiSan'); loiMa('Báo hỏng, gửi sửa, đổi'); them('Kiểm kê', 'kiemKe', 'kiemKe'); }
    else if (['Cần kiểm tra', 'Đang sửa chữa'].includes(tt)) { them(tt === 'Cần kiểm tra' ? 'Ghi kết quả kiểm tra' : 'Nhận lại sau sửa chữa', tt === 'Cần kiểm tra' ? 'kiemTra' : 'nhanSua', 'taiSan'); them('Kiểm kê', 'kiemKe', 'kiemKe'); }
    else if (tt === 'Cách ly') { them('Mở hồ sơ xử lý hàng lỗi', 'suCo', 'suCo'); them('Kiểm kê', 'kiemKe', 'kiemKe'); }
    else if (tt === 'Đã bán' || tt === 'Đã tặng') { loiMa('Tiếp nhận bảo hành, đổi trả'); them('Nhập hoàn', 'hoan', 'hoan'); }
    return q;
  }
  // Mã mẫu lấy từ dữ liệu đang có để người mới bấm thử được ngay
  function maThu() {
    const kho = K.doc().maVach.filter((x) => !cd.kho || !x.kho || x.kho === cd.kho);
    const ds = [['Hàng đang trong kho', (x) => x.loai === 'UNT' && x.trangThai === 'Trong kho' && !x.giuCho], ['Hàng đang giữ cho đơn', (x) => x.loai === 'UNT' && x.giuCho], ['Mã sản phẩm', (x) => x.loai === 'PRD' && x.hieuLuc === 'Đang hiệu lực'], ['Quyền lợi số', (x) => x.loai === 'ENT']]
      .map(([nhan, dung]) => [nhan, kho.find(dung)]).filter(([, x]) => x);
    return `<div class="card-body" style="padding-top:0;"><div class="kg-goi" style="margin-bottom:4px;">Chưa có máy quét? Bấm một mã mẫu</div><div class="kg-chip">${ds.map(([nhan, x]) => `<button type="button" onclick="KhoNXGD.datVe('${id('nhanh')}','ma','${esc(x.ma)}')">${nhan}: ${esc(x.ma)}</button>`).join('')}</div></div>`;
  }
  function quetNhanh() {
    const f = S[id('nhanh')]; const tim = (f.ma || '').trim();
    const m = tim ? K.timMa(tim) || K.doc().maVach.find((x) => x.serial && K.chuan(x.serial) === K.chuan(tim)) : null;
    let ra = '';
    if (tim && !m) ra = `<div class="kg-loi">Mã ${esc(tim)} chưa có trong hệ thống.</div>`;
    if (m) ra = `<div class="card"><div class="card-body"><div class="kg-kv"><div><span>Mã</span><b class="kg-ma">${esc(m.ma)}</b></div><div><span>Mặt hàng</span>${esc(ten(m.sku))}<div class="kg-goi">${esc(m.sku)}</div></div><div><span>Mục đích</span>${K.MUC_DICH[m.mucDich] || '-'}</div>${m.giuCho ? `<div><span>Đang giữ cho</span><b class="kg-ma">${esc(m.giuCho)}</b></div>` : ''}<div><span>Kho</span>${m.kho ? esc(K.tenKho(m.kho)) : '-'}</div><div><span>Trạng thái</span>${esc(m.trangThai || m.hieuLuc)}</div></div>
      <div class="flex" style="flex-wrap:wrap;gap:8px;margin-top:14px;">${thaoTac(m).map(([chu, ham]) => nut(chu, ham)).join('')}${cd.di.lichSu ? nut('Tra cứu lịch sử', `KhoTDGD.lichSuMa('${m.ma}')`) : ''}</div></div></div>`;
    return dauTrang('Quét nhanh', 'Quét trước, chọn việc sau. Chỉ hiện việc đúng với trạng thái của mã và quyền của bạn.')
      + `<div class="card">${loc([o('Quét hoặc nhập mã', `<div class="kg-quet-o"><input value="${esc(f.ma || '')}" placeholder="PRD, UNT, ENT, Serial rồi nhấn Enter" onchange="KhoNXGD.datVe('${id('nhanh')}','ma',this.value)"></div>`)])}${maThu()}</div>${ra}`;
  }
  function lichSuMa(ma) { global.KhoBC.timSan(ma); di('lichSu'); }

  // =================== SCR-KHO07-07: MIN - MAX ===================
  function minMax() {
    const kho = cd.kho; const f = S[id('mm')];
    const ds = D.dsMinMax(kho).filter((r) => (!f.md || r.md === f.md) && (!f.xem || r.de > 0));
    return dauTrang('Đề xuất bổ sung và Min - Max', 'Nguồn hàng sẵn có = khả dụng + đang về - nhu cầu chưa giữ. Thấp hơn Min thì đề xuất Max trừ nguồn sẵn có. Gợi ý khi khai: Min = lượng xuất trung bình ngày x số ngày chờ hàng + tồn an toàn; Max = Min + lượng xuất 30 ngày.')
      + `<div class="card">${loc([chon('mm', 'Mục đích', 'md', Object.entries(K.MUC_DICH), 'Tất cả'), chon('mm', 'Hiển thị', 'xem', [['de', 'Chỉ dòng có đề xuất']], 'Mọi mặt hàng')])}</div>`
      + the(['Mặt hàng', 'Mục đích', 'Khả dụng', 'Đang về', 'Chưa giữ được', 'Min', 'Max', 'Đề xuất', ''], ds.map((r) => `<tr><td><b>${esc(ten(r.sku))}</b><div class="small muted">${r.sku}</div></td><td>${K.MUC_DICH[r.md]}</td><td>${so(r.khaDung)}</td><td>${so(r.ve)}</td><td>${so(r.cho)}</td><td>${r.min == null ? '-' : so(r.min)}</td><td>${r.max == null ? '-' : so(r.max)}</td><td>${r.de ? `<b>${so(r.de)}</b>` : r.boQua ? `<span class="small muted">${esc(r.boQua.lyDo)}</span>` : '-'}</td><td style="white-space:nowrap;">${nut('Đặt mức', `KhoTDGD.formMuc('${r.sku}','${r.md}')`, 'btn-sm')} ${r.de ? `${nut(cd.vai === 'cap1' ? 'Lập yêu cầu cấp hàng' : 'Xác nhận', `KhoTDGD.nhanDeXuat('${r.sku}','${r.md}',${r.de})`, 'btn-sm btn-primary')} ${nut('Bỏ qua', `KhoTDGD.formBoQua('${r.sku}','${r.md}')`, 'btn-sm')}` : ''}</td></tr>`));
  }
  function formMuc(sku, md) { const r = D.dsMinMax(cd.kho).find((x) => x.sku === sku && x.md === md); hoi(`Min - Max ${ten(sku)}`, `<div class="kg-luoi">${nhapO('mmMin', 'Min', `type="number" min="0" value="${r.min == null ? '' : r.min}"`, true)}${nhapO('mmMax', 'Max', `type="number" min="0" value="${r.max == null ? '' : r.max}"`, true)}</div>`, 'Lưu', `KhoTDGD.luuMuc('${sku}','${md}')`); }
  const luuMuc = (sku, md) => xong(D.datMinMax(cd.kho, sku, md, gt('mmMin') === '' ? NaN : Number(gt('mmMin')), gt('mmMax') === '' ? NaN : Number(gt('mmMax'))), 'Đã lưu mức tồn.');
  const formBoQua = (sku, md) => hoi(`Bỏ qua đề xuất ${ten(sku)}`, nhapO('mmLd', 'Lý do', '', true), 'Bỏ qua', `KhoTDGD.boQua('${sku}','${md}')`);
  const boQua = (sku, md) => (gt('mmLd').trim() ? xong(D.boQuaDeXuat(cd.kho, sku, md, gt('mmLd').trim(), nguoi()), 'Đã bỏ qua đề xuất.') : baoLoi(['Nhập lý do bỏ qua.']));
  function nhanDeXuat(sku, md, sl) {
    if (cd.vai === 'cap1') { toast(`Lập yêu cầu cấp hàng cho ${so(sl)} ${ten(sku)}. Hệ thống không tự gửi.`, 'info'); di('cap'); return; }
    xong(D.xacNhanNhuCau(cd.kho, sku, md, sl, nguoi()), `Đã ghi nhu cầu nhập bổ sung ${so(sl)}.`);
  }

  // =================== SCR-KHO07-09: ĐỐI SOÁT KÝ GỬI ===================
  const MAU_KY = { tam: 'xam', daiLy: 'vang', lech: 'do', cap0: 'vang', choChot: 'xanh', chot: 'luc' };
  const nhanKy = (k) => `<span class="kg-tt ${MAU_KY[k.tt]}">${D.TT_KY[k.tt]}</span>${D.quaHanKy(k) ? ' <span class="kg-tt do">Quá hạn phản hồi</span>' : ''}`;
  const tenThang = (t) => `Tháng ${t.slice(5)}/${t.slice(0, 4)}`;
  function kyGui(chiKho) {
    const ds = D.dsKy().filter((k) => !chiKho || k.kho === chiKho);
    return the(['Mã kỳ', 'Đại lý', 'Tháng', 'Số bán ra ròng', 'Thành tiền', 'Hạn phản hồi', 'Trạng thái', ''], ds.map((k) => `<tr><td class="kg-ma">${k.ma}</td><td>${esc(K.kho(k.kho).donVi)}</td><td>${tenThang(k.ky)}</td><td>${so(k.dong.reduce((s, d) => s + d.rong, 0))}</td><td>${tien(D.thanhTien(k))}</td><td>${T.dmy(k.han)}</td><td>${nhanKy(k)}</td><td>${nut('Xem', `KhoTDGD.moKy('${k.ma}')`, 'btn-sm')}</td></tr>`), 'Chưa có kỳ đối soát.');
  }
  // Danh sách hàng ký gửi đại lý đã báo thiếu; chỉ giảm tồn sau khi biên bản được duyệt
  function thieuKyGui(chiKho) {
    const ds = D.dsBaoThieu().filter((x) => !chiKho || x.kho === chiKho);
    const ketoan = K.nguoi(nguoi()).vaiTro.includes('Kế toán');
    const kq = (x) => { if (!x.bienBan) return x.xuLy ? esc(x.xuLy) : `Chờ Kế toán sửa chứng từ${ketoan ? ' ' + nut('Ghi đã xử lý', `KhoTDGD.formXuLyThieu('${x.id}')`, 'btn-sm') : ''}`; const p = K.phieu(x.bienBan); return `${lkPhieu(x.bienBan)} <span class="small muted">${p ? esc(p.trangThai) : ''}</span>`; };
    return ds.length ? `<div class="card"><div class="card-header"><h3 class="card-title">Hàng ký gửi báo thiếu</h3></div></div>` + the(['Ngày báo', 'Đại lý', 'Mặt hàng', 'Số lượng', 'Nguyên nhân', 'Giải trình', 'Xử lý'], ds.map((x) => `<tr><td>${ngayGio(x.luc)}<div class="small muted">${esc(x.nguoi)}</div></td><td>${esc(K.kho(x.kho).donVi)}</td><td>${esc(ten(x.sku))}<div class="small muted">${esc(x.maHang || x.sku)}</div></td><td>${so(x.sl)}</td><td>${esc(x.nguyenNhan)}</td><td>${esc(x.giaiTrinh)}</td><td>${kq(x)}</td></tr>`), '') : '';
  }
  function formThieu() {
    const ds = D.hangKyGui(cd.kho);
    G.mo({ co: 'rong', giu: true, tieuDe: 'Báo hàng ký gửi thiếu', phu: 'Dùng khi đếm thực tế ít hơn sổ. Tồn chưa giảm cho đến khi được duyệt.', than: `<div class="kg-luoi">${o('Mặt hàng', `<select id="thSku">${luaChon(ds.map((r) => [r.sku + '|' + r.mucDich, `${ten(r.sku)} (đang ghi ${so(r.ton)})`]), '', 'Chọn')}</select>`, true)}${nhapO('thMa', 'Mã hoặc Serial (hàng theo từng chiếc)')}${nhapO('thSl', 'Số lượng thiếu (hàng theo số lượng)', 'type="number" min="1" value="1"')}${o('Nguyên nhân', `<select id="thNn">${luaChon(['Sai chứng từ', 'Mất thật'], '', 'Chọn')}</select>`, true)}${nhapO('thGt', 'Giải trình', '', true)}${nhapO('thBc', 'Bằng chứng (bắt buộc khi mất thật)')}</div><div class="kg-goi">Sai chứng từ: Kế toán bổ sung hoặc điều chỉnh chứng từ. Mất thật: lập biên bản, Người duyệt cấp 0 duyệt rồi mới giảm tồn.</div><label class="kg-chon"><input type="checkbox" id="thKhac"><span>Hàng khác với số đã ghi thiếu khi kiểm kê (chỉ đánh dấu khi hệ thống hỏi)</span></label>`, chan: `<button type="button" class="btn" onclick="KhoGD.dong(1)">Đóng</button>${nut('Gửi báo thiếu', 'KhoTDGD.guiThieu()', 'btn-primary')}` });
  }
  function guiThieu() { const r = D.baoThieu({ kho: cd.kho, dong: gt('thSku'), maHang: gt('thMa').trim(), sl: gt('thSl'), nguyenNhan: gt('thNn'), giaiTrinh: gt('thGt').trim(), bangChung: gt('thBc').trim(), hangKhac: el('thKhac').checked }, nguoi()); xong(r, r.ok ? (r.bienBan ? `Đã lập biên bản ${r.bienBan}, chờ cấp 0 duyệt.` : 'Đã báo Kế toán kiểm tra chứng từ.') : ''); }
  const formXuLyThieu = (id) => hoi('Đã xử lý chứng từ', nhapO('thXl', 'Chứng từ đã bổ sung hoặc điều chỉnh', '', true), 'Lưu', `KhoTDGD.luuXuLyThieu('${id}')`);
  const luuXuLyThieu = (id) => xong(D.xuLyThieu(id, gt('thXl').trim(), nguoi()), 'Đã lưu.');
  function moKy(ma) {
    const k = D.ky(ma); const v = cd.vai; const n = K.nguoi(nguoi()); const ketoan = n.vaiTro.includes('Kế toán');
    const daiLy = v === 'cap1' && k.tt === 'daiLy'; const ds = [];
    const b = (chu, ham, kieu) => ds.push(nut(chu, `KhoTDGD.${ham}('${ma}')`, kieu));
    if (daiLy) { b('Báo chênh lệch', 'kyLech'); b('Đồng ý', 'kyDongY', 'btn-primary'); }
    if (ketoan && k.tt === 'lech') { b('Chuyển cấp 0 quyết định', 'kyCap0'); b('Tính lại và phản hồi', 'kyTinhLai', 'btn-primary'); }
    if (v === 'cap0' && (k.tt === 'cap0' || D.quaHanKy(k))) b('Ghi quyết định', 'kyQuyet', 'btn-primary');
    if (ketoan && k.tt === 'choChot') b('Chốt kỳ', 'kyChot', 'btn-primary');
    if (v === 'cap0' && k.tt === 'daiLy') b('Nhắc đại lý', 'kyNhac');
    G.mo({ co: 'rong', tieuDe: `${ma} - ${K.kho(k.kho).donVi}, ${tenThang(k.ky).toLowerCase()}`, phu: nhanKy(k),
      than: `<div class="kg-cuon"><table class="kg-bang"><thead><tr><th>Mặt hàng</th><th class="so">Bán ra</th><th class="so">Nhập hoàn</th><th class="so">Ròng</th><th class="so">Giá ký kết</th><th class="so">Thành tiền</th><th class="so">Tồn cuối kỳ</th><th>${daiLy ? 'Lý do chênh lệch' : 'Ý kiến đại lý'}</th></tr></thead><tbody>${k.dong.map((d, i) => `<tr><td>${esc(ten(d.sku))}</td><td class="so">${so(d.ban)}</td><td class="so">${so(d.hoan)}</td><td class="so">${so(d.rong)}</td><td class="so">${tien(d.gia)}</td><td class="so">${tien(d.rong * d.gia)}</td><td class="so">${so(d.cuoi)}</td><td>${daiLy ? `<input id="kyL${i}">` : esc(d.lech || '-')}</td></tr>`).join('')}</tbody></table></div>
        <p><b>Tổng: ${tien(D.thanhTien(k))}</b></p><div class="kg-goi">Chỉ tính hàng của công ty. Không tính máy lỗi thu về, máy xuất đổi bảo hành, quà tặng, tài sản nội bộ và hàng mất. Im lặng không coi là đồng ý.</div>
        ${k.quyetDinh ? `<div class="kg-tin">Quyết định của cấp 0: ${esc(k.quyetDinh)}</div>` : ''}
        ${(k.tt === 'lech' && ketoan) || (v === 'cap0' && (k.tt === 'cap0' || D.quaHanKy(k))) ? nhapO('kyNd', k.tt === 'lech' && ketoan ? 'Phản hồi cho đại lý' : 'Quyết định và lý do') : ''}
        <h4 class="kg-muc">Lịch sử</h4><ul class="kg-dong">${k.log.map((l) => `<li>${esc(l.viec)}<div class="phu">${esc(l.nguoi)}, ${ngayGio(l.luc)}</div></li>`).join('')}</ul>`,
      chan: `<button type="button" class="btn" onclick="KhoGD.dong(1)">Đóng</button>${ds.join('')}` });
  }
  const kyDongY = (ma) => xong(D.dongY(ma, nguoi()), 'Đã xác nhận đồng ý.');
  const kyLech = (ma) => xong(D.baoLech(ma, D.ky(ma).dong.map((_d, i) => gt('kyL' + i).trim()), nguoi()), 'Đã gửi chênh lệch cho Kế toán.');
  const kyCap0 = (ma) => xong(D.chuyenCap0(ma, nguoi()), 'Đã chuyển cấp 0 quyết định.');
  const kyTinhLai = (ma) => xong(D.tinhLai(ma, nguoi(), gt('kyNd').trim()), 'Đã tính lại và gửi đại lý.');
  const kyQuyet = (ma) => xong(D.quyetDinh(ma, gt('kyNd').trim(), nguoi()), 'Đã ghi quyết định.');
  const kyChot = (ma) => xong(D.chotKy(ma, nguoi()), 'Đã chốt kỳ.');
  const kyNhac = () => toast('Đã nhắc đại lý phản hồi.', 'success');

  // =================== SCR-KHO10-06: TRẢ HÀNG VÀ NHẬP HOÀN ===================
  function traHang() {
    const goc = K.doc().phieu.filter((p) => p.loai === 'xuatBan' && p.trangThai === 'Đã ghi sổ' && p.kho === cd.kho);
    const ds = K.doc().phieu.filter((p) => p.loai === 'nhapHoan' && p.kho === cd.kho);
    return dauTrang('Trả hàng và nhập hoàn', 'Chọn phiếu xuất gốc, quét hàng trả, tách số còn tốt và không đạt. Tổng trả không vượt số đã giao.')
      + `<div id="tdForm"><div class="card">${loc([o('Phiếu xuất gốc', `<select id="thGoc" onchange="KhoTDGD.xemQua()">${luaChon(goc.map((p) => [p.ma, `${p.ma} - ${p.dich}`]), '', 'Chọn phiếu')}</select>`, true), o('Lý do trả', `<select id="thLyDo">${luaChon(['Khách đổi ý', 'Giao thất bại', 'Hàng lỗi', 'Giao sai hàng'], '', 'Chọn lý do')}</select>`, true), o('&nbsp;', nut('Quét hàng trả', 'KhoTDGD.lapHoan()', 'btn-primary'))])}<div id="thQua"></div></div>`
      + the(['Phiếu nhập hoàn', 'Phiếu xuất gốc', 'Khách hàng', 'Trạng thái', 'Kế toán'], ds.map((p) => `<tr><td>${lkPhieu(p.ma)}</td><td>${p.chungTuNguon ? lkPhieu(p.chungTuNguon) : '-'}</td><td>${esc(p.nguon)}</td><td>${esc(p.trangThai)}</td><td>${p.kqKeToan ? esc(p.kqKeToan) : p.trangThai === 'Đã ghi sổ' ? nut('Ghi kết quả Kế toán', `KhoTDGD.keToanHoan('${p.ma}')`, 'btn-sm') : '-'}</td></tr>`), 'Chưa có phiếu nhập hoàn.') + '</div>';
  }
  function xemQua() {
    const p = K.phieu(gt('thGoc')); const d = p && N.nx().don.find((x) => x.phieuXuat === p.ma);
    const qua = d ? N.quaCuaDon(d).filter((q) => q.trangThai !== 'Đã hủy') : [];
    el('thQua').innerHTML = qua.length ? `<div class="kg-tin">Đơn có quà kèm, quyết định có thu lại hay không: ${qua.map((q) => `${lkPhieu(q.ma)} ${esc(q.noiDung)}`).join('; ')}</div>` : '';
  }
  function lapHoan() {
    const goc = gt('thGoc'); const ly = gt('thLyDo');
    if (!goc || !ly) { baoLoi(['Chọn phiếu xuất gốc và lý do trả.']); return; }
    el('tdForm').innerHTML = global.KhoNXGD.nhapKho('thn', cd.kho); global.KhoNXGD.moForm('thn', 'nhapHoan', null, { goc, ghiChu: `Lý do trả: ${ly}${ly === 'Giao thất bại' ? '. Không xét bảo hành, vẫn kiểm tra tình trạng.' : ''}` });
  }
  const keToanHoan = (ma) => hoi(`Kết quả Kế toán cho ${ma}`, o('Kết quả', `<select id="thKt">${luaChon(['Đã hoàn tiền', 'Cấn trừ đơn sau', 'Không hoàn tiền'], '', 'Chọn kết quả')}</select>`, true), 'Đóng phiếu', `KhoTDGD.luuHoan('${ma}')`);
  function luuHoan(ma) { if (!gt('thKt')) { baoLoi(['Chọn kết quả.']); return; } K.phieu(ma).kqKeToan = gt('thKt'); K.luu(); xong({ ok: true }, 'Đã đóng phiếu trả hàng.'); }

  // =================== SCR-KHO10-07: BIÊN BẢN MẤT, HỎNG HẲN ===================
  function matHong() {
    const ds = D.dsBienBan().filter((p) => !khoCua() || p.kho === khoCua());
    const cho = SC.ds().filter((p) => p.sc.phuongAn === 'bienBan' && ['Đã duyệt', 'Đang thực hiện'].includes(p.trangThai) && (!khoCua() || p.kho === khoCua()) && !D.dsBienBan().some((b) => b.mh.maHang === p.sc.maHang));
    return dauTrang('Biên bản mất, hỏng hẳn', 'Duyệt xong mới xử lý tồn theo chủ sở hữu. Kho không tính mức bồi thường.', nut('Lập biên bản', 'KhoTDGD.formBienBan()', 'btn-primary'))
      + (cho.length ? `<div class="kg-bao">Phiếu sự cố đã chọn lập biên bản: ${cho.map((p) => `${lkPhieu(p.ma)} ${nut('Lập biên bản', `KhoTDGD.formBienBan('${esc(p.sc.maHang)}')`, 'btn-sm')}`).join(' ')}</div>` : '')
      + the(['Mã biên bản', 'Nguyên nhân', 'Hàng', 'Chủ sở hữu', ...(xemGia() ? ['Giá trị'] : []), 'Trạng thái', 'Xử lý tồn'], ds.map((p) => `<tr><td>${lkPhieu(p.ma)}<div class="small muted">${ngayGio(p.ngayLap)}</div></td><td>${esc(p.mh.nguyenNhan)}<div class="small muted">${esc(p.mh.bangChung)}, ${esc(p.mh.lienQuan)}</div></td><td>${so(p.dong[0].sl)} ${esc(p.dong[0].ten)}<div class="small muted">${esc(p.mh.maHang || '')}</div></td><td>${esc(p.mh.chu)}</td>${xemGia() ? `<td>${tien(p.giaTri)}</td>` : ''}<td>${esc(p.trangThai)}</td><td>${p.mh.ketQua ? `${esc(p.mh.ketQua)}<div class="small muted">${esc(p.mh.hoSo)}</div>` : 'Chờ duyệt'}</td></tr>`), 'Chưa có biên bản.');
  }
  function formBienBan(ma) {
    const goc = K.doc().phieu.filter((x) => ['xuatBan', 'xuatQua'].includes(x.loai) && x.trangThai === 'Đã ghi sổ');
    G.mo({ co: 'rong', giu: true, tieuDe: 'Lập biên bản mất, hỏng hẳn', than: `<div class="kg-luoi">${nhapO('bbMa', 'Mã thiết bị hoặc Serial', `value="${esc(ma || '')}"`)}${o('Hoặc phiếu gốc', `<select id="bbGoc">${luaChon(goc.map((x) => [x.ma, `${x.ma} - ${x.dich}`]), '', 'Không chọn')}</select>`)}${o('Mặt hàng (khi không có mã)', `<select id="bbSku">${luaChon(K.doc().skus.filter((s) => s.banChat === 'Vật lý').map((s) => [s.sku, s.name]), '', 'Chọn')}</select>`)}${nhapO('bbSl', 'Số lượng', 'type="number" min="1" value="1"')}
      ${o('Nguyên nhân', `<select id="bbNn">${luaChon(D.NN_MAT, '', 'Chọn')}</select>`, true)}${nhapO('bbGia', 'Giá trị (để trống lấy giá vốn)', 'type="number" min="0"')}${nhapO('bbBc', 'Bằng chứng', '', true)}${o('Người liên quan', `<select id="bbLq">${luaChon(K.doc().nguoiDung.map((x) => [x.ten, `${x.ten} (${x.ma})`]).concat([['Đơn vị vận chuyển', 'Đơn vị vận chuyển'], ['Chưa xác định', 'Chưa xác định']]), '', 'Chọn')}</select>`, true)}${nhapO('bbDx', 'Đề xuất', '', true)}</div><label class="kg-chon"><input type="checkbox" id="bbKhac"><span>Hàng khác với số đã ghi thiếu khi kiểm kê (chỉ đánh dấu khi hệ thống hỏi)</span></label><div class="kg-goi">Còn hiện vật thì thu hồi và cách ly trước khi lập.</div>`, chan: `<button type="button" class="btn" onclick="KhoGD.dong(1)">Đóng</button>${nut('Gửi duyệt', 'KhoTDGD.guiBienBan()', 'btn-primary')}` });
  }
  function guiBienBan() { const r = D.lapBienBan({ maHang: gt('bbMa').trim(), goc: gt('bbMa').trim() ? '' : gt('bbGoc'), sku: gt('bbMa').trim() ? '' : gt('bbSku'), sl: gt('bbSl'), nguyenNhan: gt('bbNn'), giaTri: Number(gt('bbGia')), bangChung: gt('bbBc').trim(), lienQuan: gt('bbLq').trim(), deXuat: gt('bbDx').trim(), hangKhac: el('bbKhac').checked }, nguoi()); xong(r, r.ok ? `Đã gửi ${r.phieu.ma}.` : ''); }

  // =================== SCR-KHO10-08: SẮP HẾT BẢO HÀNH ===================
  function baoHanh() {
    const f = S[id('bh')]; const n = Number(f.ngay) || D.td().canhBao.ngayBaoHanh;
    const ds = D.sapHetBaoHanh(n).filter((x) => !f.bao || x.bao === f.bao);
    return dauTrang('Thiết bị sắp hết bảo hành', `Mặc định báo trước ${D.td().canhBao.ngayBaoHanh} ngày, đổi ở Quản trị.`)
      + `<div class="card">${loc([chon('bh', 'Trong vòng', 'ngay', [['30', '30 ngày'], ['90', '90 ngày'], ['180', '180 ngày'], ['365', '1 năm'], ['1095', '3 năm']], 'Theo cấu hình'), chon('bh', 'Báo cho', 'bao', ['Hành chính', 'Sale phụ trách'], 'Tất cả')])}</div>`
      + the(['Mã', 'Serial', 'Mặt hàng', 'Đang giữ', 'Hết bảo hành', 'Báo cho', ''], ds.map((x) => `<tr><td class="kg-ma">${x.ma}</td><td>${esc(x.serial || '-')}</td><td>${esc(x.ten)}</td><td>${esc(x.giu)}</td><td>${T.dmy(x.den)}</td><td>${x.bao}</td><td>${nut('Tạo phiếu sự cố', `KhoSCGD.baoMa('${x.ma}')`, 'btn-sm')}</td></tr>`), 'Không có thiết bị nào trong khoảng này.');
  }

  // =================== SCR-KHO12-03: TRUNG TÂM CÔNG VIỆC ===================
  const viecCua = () => D.viecCuaNguoi(khoCua(), nguoi(), cd.vai === 'sale');
  function trungTam() {
    const f = S[id('viec')]; const tat = viecCua();
    const ds = tat.filter((v) => (!f.nhom || v.nhom === f.nhom) && (!f.md || v.md === f.md) && (!f.kho || v.kho === f.kho) && (!f.tt || v.tt === f.tt) && (!f.han || v.han === f.han));
    return dauTrang('Trung tâm công việc', 'Việc tự đóng khi chứng từ đổi trạng thái.')
      + `<div class="nx-the">${D.NHOM_VIEC.map((n) => { const c = tat.filter((v) => v.nhom === n).length; return c ? `<button type="button" class="${f.nhom === n ? 'chon' : ''}" onclick="KhoNXGD.datVe('${id('viec')}','nhom','${f.nhom === n ? '' : n}')"><span>${n}</span><b>${so(c)}</b></button>` : ''; }).join('')}</div>`
      + `<div class="card">${loc([khoCua() || cd.vai === 'sale' ? '' : chon('viec', 'Kho', 'kho', dsKho().filter(([k]) => tat.some((v) => v.kho === k)), 'Tất cả'), chon('viec', 'Nhóm việc', 'nhom', D.NHOM_VIEC.filter((n) => tat.some((v) => v.nhom === n)), 'Tất cả'), chon('viec', 'Mục đích', 'md', Object.entries(K.MUC_DICH).filter(([k]) => tat.some((v) => v.md === k)), 'Tất cả'), chon('viec', 'Trạng thái', 'tt', [...new Set(tat.map((v) => v.tt))], 'Tất cả'), chon('viec', 'Hạn xử lý', 'han', ['Quá hạn', 'Trong hạn'], 'Tất cả')])}</div>`
      + the(['Nhóm việc', 'Chứng từ', 'Nội dung', 'Kho', 'Trạng thái', 'Hạn', ''], ds.map((v) => `<tr><td>${v.nhom}</td><td class="kg-ma">${v.ma}</td><td>${esc(v.mo)}</td><td>${esc(K.tenKho(v.kho))}</td><td>${esc(v.tt)}</td><td>${v.han === 'Quá hạn' ? '<span class="kg-tt do">Quá hạn</span>' : 'Trong hạn'}</td><td>${nut('Mở', `KhoTDGD.moViec('${v.ma}')`, 'btn-sm')}</td></tr>`), 'Không có việc chờ.');
  }
  function moViec(ma) { const v = viecCua().find((x) => x.ma === ma); if (v && v.tt === 'Chênh lệch đối soát') G.mo({ co: 'hep', tieuDe: 'Chênh lệch đối soát', than: `<p>${esc(v.mo)}</p>` }); else if (D.ky(ma)) moKy(ma); else if (N.don(ma)) { if (cd.vai === 'sale') di('don'); else di('xuat'); } else if (K.phieu(ma) || (G.coMa && G.coMa(ma))) G.moPhieu(ma); else di('qua'); }

  // =================== SCR-KHO12-04: NGHIỆP VỤ TỔNG HỢP ===================
  // =================== SCR-KHO12-04: NGHIỆP VỤ TỔNG HỢP ===================
  function tongHop() {
    const ds = D.dsDeNghi(); const lap = cd.vai !== 'duyet';
    const nutDn = (d) => {
      const t = D.ttDn(d); const a = [];
      if (!lap) { if (D.nguoiChoDn(d)) a.push(nut('Xem và duyệt', `KhoTDGD.xemDn('${d.ma}')`, 'btn-sm btn-primary')); return a.join(' '); }
      if (t === 'Chờ lập phiếu chuyển') a.push(nut('Lập phiếu chuyển', `KhoTDGD.lapChuyen('${d.ma}')`, 'btn-sm btn-primary'));
      if (d.tt === 'thu' && t === 'Chờ thu hồi') a.push(nut('Thu hồi', `KhoTDGD.moThu('${d.ct.thuHoi}')`, 'btn-sm btn-primary'));
      if (d.tt === 'loi') a.push(nut('Làm tiếp', `KhoTDGD.lamTiep('${d.ma}')`, 'btn-sm btn-primary'));
      if (!['Hoàn tất', 'Đã dừng', 'Bị từ chối'].includes(t)) a.push(nut('Dừng hẳn', `KhoTDGD.dung('${d.ma}')`, 'btn-sm'));
      return a.join(' ');
    };
    const buoc = (d) => D.buocDn(d).map((b) => `<div>${b.xong ? '✓' : '○'} ${b.ten}${b.ma ? ` ${lkPhieu(b.ma)}` : b.tacVu ? ` <span class="kg-ma">${b.tacVu}</span>` : ''}</div>`).join('');
    const nguoiNhan = (d) => esc(d.nguoiNhan ? (T.nv(d.nguoiNhan) || {}).ten || d.nguoiNhan : '-');
    return dauTrang('Nghiệp vụ tổng hợp', 'Nhập một lần, hệ thống lập đủ chứng từ. Người duyệt quyết định một lần cho cả chuỗi.', lap ? nut('Tạo đề nghị', 'KhoTDGD.formDeNghi()', 'btn-primary') : '')
      + the(['Đề nghị', 'Nghiệp vụ', 'Hàng', 'Người nhận', 'Các bước', 'Trạng thái', ''], ds.map((d) => `<tr><td class="kg-ma">${d.ma}<div class="small muted">${ngayGio(d.luc)}</div></td><td>${D.TONG_HOP[d.loai].ten}<div class="small muted">${esc(d.lyDo)}</div></td><td>${so(d.sl)} ${esc(ten(d.sku))}</td><td>${nguoiNhan(d)}</td><td>${buoc(d)}</td><td>${D.ttDn(d)}${d.loi ? `<div class="small muted">${esc(d.loi)}</div>` : ''}</td><td style="white-space:nowrap;">${nutDn(d)}</td></tr>`), 'Chưa có đề nghị.');
  }
  let dnLoai = 'banTang';
  function formDeNghi(loai) {
    dnLoai = loai || 'banTang'; const L = D.TONG_HOP[dnLoai];
    const nvs = D.td() && T.ts().nhanVien.filter((n) => !n.nghiViec && (T.pb(n.pb) || {}).donVi === K.kho(K.KHO0).donVi).map((n) => [n.ma, `${n.ten} (${n.ma})`]);
    const dsNv = nvs.length ? nvs : T.ts().nhanVien.filter((n) => !n.nghiViec).map((n) => [n.ma, `${n.ten} (${n.ma})`]);
    const oChon = (ma, nhan, ds, them) => o(nhan, `<select id="${ma}" ${them || ''}>${luaChon(ds, '', 'Chọn')}</select>`, true);
    let than = o('Nghiệp vụ', `<select onchange="KhoTDGD.formDeNghi(this.value)">${luaChon(Object.entries(D.TONG_HOP).map(([k, v]) => [k, v.ten]), dnLoai)}</select>`, true);
    if (L.thu) {
      than += oChon('dnGiu', 'Tài sản đang giao', T.ts().giu.filter((c) => c.sl > 0 && c.kho === K.KHO0).map((c) => [c.id, `${c.ma || c.sku} - ${ten(c.sku)}, ${c.ten}`]))
        + nhapO('dnHan', 'Hạn thu hồi', `type="date" min="${T.homNay()}" value="${T.homNay()}"`, true) + (dnLoai === 'thuTang' ? nhapO('dnNn', 'Người được tặng', '', true) : '');
    } else if (dnLoai === 'nhapCap') {
      than += oChon('dnPn', 'Phiếu nhập tài sản đã ghi sổ', K.doc().phieu.filter((p) => p.kho === K.KHO0 && p.mucDich === 'internal' && p.trangThai === 'Đã ghi sổ' && /^nhap/.test(p.loai)).map((p) => [p.ma, `${p.ma} - ${p.dong.map((x) => `${so(Math.abs(x.sl))} ${x.ten}`).join(', ')}`]))
        + (K.doc().phieu.some((p) => p.kho === K.KHO0 && p.mucDich === 'internal' && p.trangThai === 'Đã ghi sổ' && /^nhap/.test(p.loai)) ? '' : '<div class="kg-goi">Chưa có phiếu nhập tài sản nào đã ghi sổ. Lập phiếu ở Nhập kho trước.</div>')
        + nhapO('dnSl', 'Số lượng cấp', 'type="number" min="1" value="1"', true) + oChon('dnNn', 'Nhân viên nhận', dsNv);
    } else {
      than += oChon('dnSku', 'Mặt hàng', K.doc().skus.filter((s) => s.banChat === 'Vật lý' && s.status === 'Đang dùng' && K.dongTon(K.KHO0, s.sku, 'sale').ton > 0).map((s) => [s.sku, `${s.name} (khả dụng ${so(K.khaDung(K.dongTon(K.KHO0, s.sku, 'sale')))})`]))
        + nhapO('dnSl', 'Số lượng', 'type="number" min="1" value="1"', true)
        + (dnLoai === 'banTang' ? nhapO('dnNn', 'Khách được tặng', '', true) : oChon('dnNn', 'Nhân viên nhận', dsNv))
        + nhapO('dnMa', 'Mã từng chiếc, nếu muốn chọn đúng chiếc', 'placeholder="Cách nhau bằng dấu phẩy, bỏ trống để hệ thống chọn"');
    }
    than += nhapO('dnLd', 'Lý do', '', true);
    G.mo({ co: 'rong', giu: true, tieuDe: 'Tạo đề nghị tổng hợp', than: `<div class="kg-luoi">${than}</div><div class="kg-goi">Không áp dụng cho hàng ký gửi và tài sản công ty đang ở kho cấp 1.</div>`, chan: `<button type="button" class="btn" onclick="KhoGD.dong(1)">Đóng</button>${nut('Tạo đề nghị', 'KhoTDGD.guiDeNghi()', 'btn-primary')}` });
  }
  function guiDeNghi() {
    const v = (m) => (el(m) ? gt(m).trim() : '');
    const phieuNhap = v('dnPn'); const p = phieuNhap ? K.phieu(phieuNhap) : null;
    const r = D.lapDeNghi({ loai: dnLoai, sku: p ? p.dong[0].sku : v('dnSku'), sl: v('dnSl'), nguoiNhan: v('dnNn'), lyDo: v('dnLd'), giuId: v('dnGiu'), han: v('dnHan'), phieuNhap, dsMa: v('dnMa').split(',').map((x) => x.trim()).filter(Boolean) }, nguoi());
    xong(r, r.ok ? `Đã lập đề nghị ${r.deNghi.ma}.` : '');
  }
  function xemDn(ma) {
    const d = D.deNghi(ma); const c = D.capDuyet(d); const ng = D.nguoiChoDn(d);
    const ds = D.buocDn(d).filter((b) => b.ma && K.phieu(b.ma)).map((b) => { const p = K.phieu(b.ma); return `<tr><td>${b.ten}</td><td>${lkPhieu(p.ma)}</td><td>${esc(p.noiDung || '')}</td>${xemGia() ? `<td>${tien(p.giaTri)}</td>` : ''}</tr>`; }).join('');
    G.mo({ co: 'rong', tieuDe: `Duyệt đề nghị ${ma}`, phu: `${D.TONG_HOP[d.loai].ten}. Lý do: ${esc(d.lyDo)}`, than: `<div class="table-wrap"><table class="data-table"><thead><tr><th>Bước</th><th>Chứng từ</th><th>Nội dung</th>${xemGia() ? '<th>Giá trị</th>' : ''}</tr></thead><tbody>${ds}</tbody></table></div><div class="kg-tin" style="margin-top:12px;">Một quyết định cho tất cả chứng từ trên. ${c.ds.length > 1 ? 'Có chứng từ từ ngưỡng trở lên nên cần duyệt cuối.' : 'Cần duyệt 1 lần.'} Đang chờ ${esc(K.ten(ng))}.${ng === nguoi() ? '' : ' Đổi người duyệt ở đầu trang để quyết định.'}</div>${nhapO('dnTc', 'Lý do, nếu từ chối')}`, chan: `<button type="button" class="btn" onclick="KhoGD.dong(1)">Đóng</button>${ng === nguoi() ? `${nut('Từ chối', `KhoTDGD.tuChoiDn('${ma}')`)}${nut('Duyệt cả chuỗi', `KhoTDGD.duyetDn('${ma}')`, 'btn-primary')}` : ''}` });
  }
  function ketChuoi(r, tin) { if (!r.ok) { baoLoi(r.loi); return; } G.dong(1); veLai(); toast(r.dungGiua ? `Chuỗi dừng giữa chừng. ${r.dungGiua}` : r.cho ? 'Đã duyệt lần một, chờ duyệt cuối.' : tin, r.dungGiua ? 'info' : 'success'); }
  const duyetDn = (ma) => ketChuoi(D.duyetDeNghi(ma), 'Đã duyệt cả chuỗi và chạy các bước.');
  const tuChoiDn = (ma) => ketChuoi(D.tuChoiDeNghi(ma, gt('dnTc')), 'Đã từ chối và hủy các chứng từ chưa ghi sổ.');
  const lamTiep = (ma) => ketChuoi(D.lamTiepDn(ma), 'Đã làm tiếp chuỗi.');
  const lapChuyen = (ma) => ketChuoi(D.lapChuyenThu(ma, nguoi()), 'Đã lập phiếu chuyển, chờ định giá hoặc duyệt.');
  const moThu = (ma) => global.KhoTSGD.moTv(ma);
  function dung(ma) { D.dungChuoi(ma, nguoi()); veLai(); toast('Đã dừng chuỗi. Chứng từ đã ghi sổ được giữ nguyên.', 'success'); }

  // =================== SCR-KHO12-05: DASHBOARD ===================
  const DB_VAI = { thuKho: 'Thủ kho', hanhChinh: 'Hành chính', daiLy: 'Đại lý', quanLy: 'Quản lý', keToan: 'Kế toán' };
  const vaiXem = () => (cd.vai === 'cap1' ? ['daiLy'] : cd.vai === 'duyet' ? ['quanLy', 'keToan'] : K.chiNoiBo(nguoi()) ? ['hanhChinh'] : ['thuKho', 'hanhChinh']);
  function chiSo(vai, kho) {
    const viec = D.viecCuaNguoi(kho, nguoi()); const ton = (kho ? [kho] : dsKho().map((k) => k[0])).flatMap((k) => N.dsTon(k));
    const P = K.doc().phieu.filter((p) => !kho || p.kho === kho); const ts = T.ts().giu.filter((c) => c.sl > 0 && (!kho || c.kho === kho));
    const vt = (ds) => ds.map((v) => [v.ma, v.mo]); const tn = (ds, f) => ds.map((r) => [r.sku, `${r.ten} tại ${K.tenKho(r.kho)}: ${so(f ? f(r) : r.ton)}`]); const ph = (ds) => ds.map((p) => [p.ma, K.thayTong(nguoi(), p) ? `${p.noiDung}, ${tien(p.giaTri)}` : p.noiDung]);
    const gs = (l) => P.filter((p) => p.loai === l && p.trangThai === 'Đã ghi sổ' && String(p.ngayGhiSo).slice(0, 7) === f_ky());
    const giaTri = (r) => r.ton * r.giaVon;
    const cs = (ten_, ds, ct, gia) => ({ ten: ten_, ds, ct, gia: gia == null ? so(ds.length) : gia });
    const veNX = N.dsDangVe().filter((x) => !kho || x.kho === kho).map((x) => [x.sku, `${ten(x.sku)}: ${so(x.sl)} đang về ${K.tenKho(x.kho)}`]);
    const cl = gs('dieuChinhKiemKe'); const tong = (ds) => ds.reduce((s, p) => s + p.giaTri, 0);
    const tonGia = cs('Giá trị tồn', tn(ton.filter((r) => r.ton), giaTri), 'Tồn hiện có x giá vốn bình quân gia quyền', tien(ton.reduce((s, r) => s + giaTri(r), 0)));
    const md = Object.entries(K.MUC_DICH).map(([k, t]) => cs(`Tồn ${K.chuan(t)}`, tn(ton.filter((r) => r.mucDich === k && r.ton)), 'Tổng tồn hiện có theo mục đích', so(ton.filter((r) => r.mucDich === k).reduce((s, r) => s + r.ton, 0))));
    const ngoaiLe = cs('Ngoại lệ đang mở', vt(viec.filter((v) => v.nhom === 'Ngoại lệ')), 'Ngoại lệ giao nhận, lỗi cấp chưa xử lý');
    if (vai === 'thuKho') return [cs('Việc chờ', vt(viec), 'Chứng từ chưa đóng'), cs('Việc quá hạn', vt(viec.filter((v) => v.han === 'Quá hạn')), 'Việc chờ từ 2 ngày'), ...md, cs('Sắp hết, Báo hết', tn(ton.filter((r) => r.tt === 'Sắp hết' || r.tt === 'Báo hết'), (r) => r.khaDung), 'Khả dụng dưới Min'), cs('Đang về', veNX, 'Đợt giao chưa nhận xong'), ngoaiLe];
    if (vai === 'hanhChinh') { const ma = (t) => K.doc().maVach.filter((m) => m.loai === 'UNT' && m.mucDich === 'internal' && m.trangThai === t && (!kho || m.kho === kho)).map((m) => [m.ma, ten(m.sku)]); return [cs('Tài sản trong kho', ma('Trong kho'), 'Mã tài sản trạng thái Trong kho'), cs('Đang dùng', ts.map((c) => [c.ma || c.phieu, `${c.ten}: ${ten(c.sku)}`]), 'Custody đang mở'), cs('Đang sửa chữa', ma('Đang sửa chữa'), 'Mã tài sản đang sửa'), cs('Chờ bàn giao', ph(P.filter((p) => p.loai === 'banGiao' && !['Đã ghi sổ', 'Đã hủy', 'Từ chối'].includes(p.trangThai))), 'Phiếu bàn giao chưa xong'), cs('Chờ thu hồi', ph(P.filter((p) => p.loai === 'thuHoi' && !['Đã ghi sổ', 'Đã hủy'].includes(p.trangThai))), 'Phiếu thu hồi chưa xong'), cs('Quá hạn trả', ts.filter((c) => c.han && c.han < T.homNay()).map((c) => [c.ma || c.phieu, `${c.ten}: ${ten(c.sku)}`]), 'Hạn trả đã qua'), cs('Sắp hết bảo hành', D.sapHetBaoHanh().map((x) => [x.ma, x.ten]), 'Trong số ngày báo trước')]; }
    if (vai === 'daiLy') return [...md, cs('Yêu cầu cấp hàng', ph(K.doc().phieu.filter((p) => p.loai === 'ycCapHang' && p.khoNhan === cd.kho)), 'Yêu cầu của đại lý'), cs('Đang về', veNX, 'Đợt giao chưa nhận xong'), cs('Lịch sử giao nhận', ph(K.doc().phieu.filter((p) => p.loai === 'nhanDieuChuyen' && p.kho === cd.kho)), 'Phiếu nhận hàng')];
    if (vai === 'quanLy') { const don = N.nx().don.filter((d) => ['Chờ xác nhận', 'Đã xác nhận'].includes(d.tt) && (!kho || d.kho === kho)); const cho = don.filter((d) => N.thieuCua(d) > 0); const soCham = N.chinhSach().ngayCham; const cham = ton.filter((r) => r.mucDich === 'sale' && r.ton && !N.phatSinh(r.kho).some((x) => x.sku === r.sku && x.mucDich === 'sale' && x.kieu === 'xuatBan' && x.sl < 0 && D.soNgay(x.luc) < soCham)); const duyet = K.doc().phieu.filter((p) => K.buocDuyet(p) > 0 && (!kho || p.kho === kho)); const da = P.filter((p) => p.guiLuc && p.duyet.length); return [tonGia, ...md, cs('Tỷ lệ đơn chờ hàng', cho.map((d) => [d.ma, d.khach]), 'Đơn còn thiếu hàng chia đơn đang mở', don.length ? `${Math.round(cho.length / don.length * 100)}%` : '0%'), cs('Hàng chậm luân chuyển', tn(cham), `Hàng bán còn tồn, không xuất bán trong ${soCham} ngày`), cs('Chờ duyệt', ph(duyet), 'Phiếu chưa có quyết định'), cs('Thời gian xử lý', ph(da), 'Trung bình từ lúc gửi đến lần duyệt cuối', da.length ? `${Math.round(da.reduce((s, p) => s + (new Date(p.duyet[p.duyet.length - 1].luc) - new Date(p.guiLuc)) / 3600000, 0) / da.length)} giờ` : '-')]; }
    return [tonGia, cs('Chi phí quà trong kỳ', ph(gs('xuatQua')), 'Phiếu xuất quà đã ghi sổ', tien(tong(gs('xuatQua')))), cs('Giá trị chuyển đổi', ph(gs('chuyenMucDich')), 'Phiếu chuyển mục đích đã ghi sổ', tien(tong(gs('chuyenMucDich')))), cs('Chênh lệch kiểm kê', ph(cl), 'Phiếu điều chỉnh sau kiểm kê', tien(tong(cl))), cs('Giao dịch chưa đồng bộ', P.filter((p) => p.loiDongBo).map((p) => [p.ma, p.noiDung]), 'Phiếu đã ghi sổ nhưng bên nhận chưa nhận')];
  }
  const f_ky = () => (S[id('dash')] || {}).ky || new Date().toISOString().slice(0, 7);
  let DB = [];
  function dashboard() {
    const f = S[id('dash')]; const vs = vaiXem(); const vai = vs.includes(f.vai) ? f.vai : vs[0]; const kho = khoCua() && cd.vai === 'cap1' ? cd.kho : f.kho || '';
    try { DB = chiSo(vai, kho); } catch (e) { return dauTrang('Dashboard', '') + `<div class="kg-loi">Không tính được số liệu của nhóm ${DB_VAI[vai]}. Số không được thay bằng 0.</div>`; }
    return dauTrang('Dashboard', `Cập nhật lúc ${ngayGio(new Date().toISOString())}. Bấm vào chỉ số để xem chứng từ.`)
      + `<div class="card">${loc([chon('dash', 'Vai trò', 'vai', vs.map((v) => [v, DB_VAI[v]])), cd.vai === 'cap1' ? '' : chon('dash', 'Kho', 'kho', dsKho(), 'Tất cả'), o('Kỳ', `<input type="month" value="${f_ky()}" onchange="KhoNXGD.datVe('${id('dash')}','ky',this.value)">`)])}</div>`
      + `<div class="nx-the">${DB.map((c, i) => (/Giá trị|Chi phí|Chênh lệch/.test(c.ten) && !xemGia() ? '' : `<button type="button" onclick="KhoTDGD.moChiSo(${i})"><span>${c.ten}</span><b>${c.gia}</b></button>`)).join('')}</div>`
      + bieuDoDb(vai, kho);
  }
  function moChiSo(i) { const c = DB[i]; G.mo({ co: 'rong', tieuDe: `${c.ten}: ${c.gia}`, phu: `Công thức: ${c.ct}`, than: the(['Mã', 'Nội dung'], c.ds.map(([ma, mo]) => `<tr><td>${lkPhieu(ma)}</td><td>${esc(mo)}</td></tr>`)) }); }

  // ---------- Biểu đồ thanh ngang: một màu cho độ lớn, màu trạng thái luôn kèm chữ ----------
  const MAU = '#4F46E5';
  function cong(ds, nhan, sl) { const m = new Map(); ds.forEach((x) => { const k = nhan(x); m.set(k, (m.get(k) || 0) + (sl ? sl(x) : 1)); }); return [...m].sort((a, b) => b[1] - a[1]); }
  function bieuDo(ten_, dl, dinhDang, mau) {
    let ds = dl.filter((x) => x[1] > 0); if (ds.length > 8) ds = ds.slice(0, 7).concat([['Còn lại', ds.slice(7).reduce((s, x) => s + x[1], 0)]]);
    const max = Math.max(1, ...ds.map((x) => x[1])); const f = dinhDang || so;
    return `<div class="card" style="margin:0;padding:14px 16px;"><h3 style="margin:0 0 10px;font-size:14px;">${esc(ten_)}</h3>${ds.length ? ds.map(([n, v]) => `<div title="${esc(n)}: ${esc(f(v))}" style="display:grid;grid-template-columns:minmax(90px,38%) 1fr auto;gap:8px;align-items:center;margin:6px 0;font-size:12.5px;"><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#475569;">${esc(n)}</span><span style="display:block;height:14px;width:${Math.max(1, Math.round(v / max * 100))}%;background:${(mau && mau[n]) || MAU};border-radius:0 4px 4px 0;"></span><b style="font-variant-numeric:tabular-nums;">${esc(f(v))}</b></div>`).join('') : '<div class="small muted">Không có số liệu.</div>'}</div>`;
  }
  const luoiBd = (ds) => `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(330px,1fr));gap:12px;margin-bottom:16px;">${ds.join('')}</div>`;
  const MAU_TT = { 'Bình thường': '#059669', 'Sắp hết': '#D97706', 'Báo hết': '#DC2626' };
  function bieuDoDb(vai, kho) {
    if (vai === 'hanhChinh') {
      const giu = T.ts().giu.filter((c) => c.sl > 0 && (!kho || c.kho === kho));
      return luoiBd([bieuDo('Tài sản theo trạng thái', cong(K.doc().maVach.filter((m) => m.loai === 'UNT' && m.mucDich === 'internal' && (!kho || m.kho === kho)), (m) => m.trangThai)),
        bieuDo('Tài sản đang giữ theo người hoặc phòng', cong(giu, (c) => c.ten, (c) => c.sl))]);
    }
    const ton = (kho ? [kho] : dsKho().map((k) => k[0])).flatMap((k) => N.dsTon(k));
    const viec = D.dsViec(kho); const ds = [
      bieuDo('Tồn theo mục đích', Object.entries(K.MUC_DICH).map(([k, t]) => [t, ton.filter((r) => r.mucDich === k).reduce((s, r) => s + r.ton, 0)])),
      bieuDo('Số dòng hàng theo tình trạng tồn', ['Bình thường', 'Sắp hết', 'Báo hết'].map((t) => [t, ton.filter((r) => r.tt === t).length]), null, MAU_TT),
      bieuDo('Tồn theo nhóm hàng', cong(ton, (r) => (K.sku(r.sku) || {}).group || 'Khác', (r) => r.ton)),
      bieuDo('Việc đang chờ theo loại', cong(viec, (v) => v.nhom))];
    if ((vai === 'quanLy' || vai === 'keToan') && xemGia()) ds.splice(1, 0, bieuDo('Giá trị tồn theo mục đích', Object.entries(K.MUC_DICH).map(([k, t]) => [t, ton.filter((r) => r.mucDich === k).reduce((s, r) => s + r.ton * r.giaVon, 0)]), tien));
    return luoiBd(ds);
  }
  // Vẽ từ chính bảng đang hiện nên số trên biểu đồ luôn khớp danh sách
  function bieuDoBc(nhom, b) {
    const i = (c) => b.dau.indexOf(c); const theo = (c, v) => cong(b.dong, (r) => r[i(c)], v ? (r) => Number(r[i(v)]) || 0 : null);
    if (!b.dong.length) return '';
    if (i('Chỉ số') === 0) return luoiBd([bieuDo('Chỉ số tổng quan', b.dong.map((r) => [r[0], Number(String(r[1]).replace(/\D/g, ''))]))]);
    if (i('Mặt hàng') >= 0) return luoiBd([bieuDo('Tồn theo mặt hàng', theo('Mặt hàng', 'Tồn')), bieuDo('Xuất trong kỳ theo mặt hàng', theo('Mặt hàng', 'Xuất'))]);
    if (nhom === 'Quà số') return luoiBd([bieuDo('Số quyền theo trạng thái', theo('Trạng thái', 'Số lượng')), bieuDo('Số quyền theo gói', theo('Gói', 'Số lượng'))]);
    if (i('Người giữ') >= 0) return luoiBd([bieuDo('Tài sản theo người giữ', theo('Người giữ', 'Số lượng')), bieuDo('Theo tình trạng', theo('Tình trạng', 'Số lượng'))]);
    if (nhom === 'Barcode') return luoiBd([bieuDo('Mã theo trạng thái', theo('Trạng thái')), bieuDo('Mã theo loại', theo('Loại'))]);
    if (nhom === 'Hiệu suất') { const g = theo('Loại', 'Số giờ đến duyệt cuối'); const n = new Map(theo('Loại')); return luoiBd([bieuDo('Số giờ duyệt trung bình theo loại phiếu', g.map(([k, v]) => [k, Math.round(v / n.get(k))]).sort((a, c) => c[1] - a[1]))]); }
    return luoiBd([bieuDo('Số chứng từ theo trạng thái', theo('Trạng thái')), bieuDo('Số chứng từ theo loại', theo('Loại'))]);
  }

  // =================== SCR-KHO12-06: BÁO CÁO ===================
  const NHOM_BC = ['Tổng quan', 'Hàng bán', 'Quà vật lý', 'Quà số', 'Tài sản', 'Nhân viên, phòng ban', 'Điều chuyển', 'Chuyển đổi', 'Barcode', 'Kiểm kê', 'Hiệu suất', 'Kiểm soát'];
  const nhomBc = () => (K.chiNoiBo(nguoi()) ? ['Tổng quan', 'Tài sản', 'Nhân viên, phòng ban', 'Barcode', 'Kiểm kê', 'Hiệu suất', 'Kiểm soát'] : NHOM_BC);
  function duLieuBc(f) {
    const nb = K.chiNoiBo(nguoi());
    const kho = cd.vai === 'cap1' ? cd.kho : f.kho || ''; const gia = xemGia();
    const khos = kho ? [kho] : dsKho().map((k) => k[0]);
    const trong = (iso) => !f.ky || String(iso).slice(0, 7) === f.ky;
    const md = f.md || '';
    const coMd = (p) => !md || p.mucDich === md || (p.dong || []).some((d) => d.mucDich === md) || (p.loai === 'chuyenMucDich' && p.dich === K.MUC_DICH[md]);
    const P = K.doc().phieu.filter((p) => (!kho || p.kho === kho) && (!nb || K.laNoiBo(p)) && coMd(p) && trong(p.ngayLap) && (!f.sku || (p.dong || []).some((d) => d.sku === f.sku)));
    const ton = khos.flatMap((k) => N.dsTon(k)).filter((r) => (!f.sku || r.sku === f.sku) && (!nb || r.mucDich === 'internal') && (!md || r.mucDich === md));
    const bangPhieu = (ds) => ({ dau: ['Mã', 'Loại', 'Nội dung', 'Kho', 'Trạng thái'].concat(gia ? ['Giá trị'] : []), dong: ds.map((p) => [p.ma, K.tenLoai(p.loai), p.noiDung, K.tenKho(p.kho), p.trangThai].concat(gia ? [tien(p.giaTri)] : [])) });
    const bangTon = (md) => { const ds = ton.filter((r) => r.mucDich === md); return { dau: ['Kho', 'SKU', 'Mặt hàng', 'Chủ sở hữu', 'Nhập', 'Xuất', 'Tồn', 'Giữ', 'Khả dụng', md === 'sale' ? 'Chưa xuất bán' : 'Chưa xuất'].concat(gia ? ['Giá vốn', 'Giá trị tồn'] : []), dong: ds.map((r) => { const ps = N.phatSinh(r.kho).filter((x) => x.sku === r.sku && x.mucDich === md && x.chu === r.chu); const trongKy = ps.filter((x) => trong(x.luc)); const c = (ds_) => ds_.reduce((s, x) => s + x.sl, 0); const soCham = N.chinhSach().ngayCham; const cuoi = ps.find((x) => x.sl < 0 && (md !== 'sale' || x.kieu === 'xuatBan')); const tuoi = cuoi ? D.soNgay(cuoi.luc) : null; return [K.tenKho(r.kho), r.sku, r.ten, r.chu, c(trongKy.filter((x) => x.sl > 0)), -c(trongKy.filter((x) => x.sl < 0)), r.ton, r.giu, r.khaDung, tuoi == null ? 'Chưa xuất lần nào' : tuoi < 30 ? 'Dưới 30 ngày' : tuoi < 90 ? '30 đến dưới 90' : tuoi < 180 ? '90 đến dưới 180' : 'Từ 180 ngày'].concat(gia ? [tien(r.giaVon), tien(r.ton * r.giaVon)] : []); }) }; };
    const loai = (...ds) => bangPhieu(P.filter((p) => ds.includes(p.loai)));
    switch (nhomBc().includes(f.nhom) ? f.nhom : NHOM_BC[0]) {
      case 'Tổng quan': return { dau: ['Chỉ số', 'Giá trị'], dong: Object.entries(K.MUC_DICH).filter(([k]) => (!nb || k === 'internal') && (!md || k === md)).map(([k, t]) => [`Tồn ${K.chuan(t)}`, so(ton.filter((r) => r.mucDich === k).reduce((s, r) => s + r.ton, 0))]).concat(nb ? [['Công việc chờ', so(D.viecCuaNguoi(kho, nguoi()).length)]] : [['Cảnh báo đang mở', so(D.dsCanhBao(kho).length)], ['Công việc chờ', so(D.dsViec(kho).filter((v) => !md || v.md === md).length)]]) };
      case 'Hàng bán': return bangTon('sale');
      case 'Quà vật lý': return bangTon('gift');
      case 'Quà số': return { dau: ['Mã', 'Gói', 'Số lượng', 'Người nhận', 'Trạng thái'], dong: N.nx().quyen.filter((q) => (!kho || q.kho === kho) && (!md || md === 'gift')).map((q) => [q.ma, ten(q.sku), q.sl, q.nguoiNhan, q.tt]) };
      case 'Tài sản': return bangTon('internal');
      case 'Nhân viên, phòng ban': return { dau: ['Người giữ', 'Đơn vị', 'Mã', 'Tài sản', 'Số lượng', 'Hạn trả', 'Tình trạng'], dong: T.ts().giu.filter((c) => c.sl > 0 && (!kho || c.kho === kho) && (!md || md === 'internal')).map((c) => [c.ten, c.donVi || '-', c.ma || '-', ten(c.sku), c.sl, c.han ? T.dmy(c.han) : '-', c.han && c.han < T.homNay() ? 'Quá hạn trả' : 'Đang giữ']) };
      case 'Điều chuyển': return loai('ycCapHang', 'ycTraHang', 'xuatDieuChuyen', 'nhanDieuChuyen', 'xlNgoaiLe');
      case 'Chuyển đổi': return loai('chuyenMucDich');
      case 'Barcode': return { dau: ['Mã', 'Loại', 'SKU', 'Số lần in', 'Hiệu lực', 'Trạng thái'], dong: K.doc().maVach.filter((m) => (!nb || m.mucDich === 'internal') && (!md || m.mucDich === md) && (!f.sku || m.sku === f.sku) && (!kho || !m.kho || m.kho === kho)).map((m) => [m.ma, m.loai, m.sku, m.soLanIn || 0, m.hieuLuc, m.trangThai || '-']) };
      case 'Kiểm kê': return loai('bbKiemKe', 'dieuChinhKiemKe');
      case 'Hiệu suất': { const da = P.filter((p) => p.guiLuc && p.duyet.length); return { dau: ['Mã', 'Loại', 'Số giờ đến duyệt cuối', 'Quá hạn duyệt'], dong: da.map((p) => { const g = Math.round((new Date(p.duyet[p.duyet.length - 1].luc) - new Date(p.guiLuc)) / 3600000); return [p.ma, K.tenLoai(p.loai), g, g > ((p.chinhSach || {}).han || 2) * 24 ? 'Có' : 'Không']; }) }; }
      default: return bangPhieu(P.filter((p) => (p.loiGhiSo || []).length || p.loiDongBo));
    }
  }
  // Đã bán, đã giao, chưa giao tính trên hàng vật lý của đơn đã xác nhận trong kỳ, không gồm đơn đã hủy (BR-KHO12)
  function donTrongKy(f) {
    const kho = cd.vai === 'cap1' ? cd.kho : f.kho || '';
    return N.nx().don.filter((d) => (!f.md || f.md === 'sale') && !['Nháp', 'Đã hủy'].includes(d.tt) && (!kho || d.kho === kho) && (!f.ky || String(d.xacNhanLuc || d.ngay).slice(0, 7) === f.ky)).map((d) => {
      const ban = d.dong.filter((x) => !f.sku || x.sku === f.sku).reduce((s, x) => s + x.sl, 0);
      return { d, ban, giao: d.daXuat ? ban : 0 };
    }).filter((x) => x.ban);
  }
  function bangDon(f) {
    const ds = donTrongKy(f); const t = (k) => ds.reduce((s, x) => s + x[k], 0);
    return `<div class="kg-tin">Đã bán <b>${so(t('ban'))}</b> · Đã giao <b>${so(t('giao'))}</b> · Chưa giao <b>${so(t('ban') - t('giao'))}</b></div>`
      + the(['Đơn', 'Kho', 'Trạng thái', 'Đã bán', 'Đã giao', 'Chưa giao', 'Phiếu xuất'], ds.map(({ d, ban, giao }) => `<tr><td class="kg-ma">${esc(d.ma)}</td><td>${esc(K.tenKho(d.kho))}</td><td>${esc(d.tt)}</td><td>${so(ban)}</td><td>${so(giao)}</td><td>${so(ban - giao)}</td><td class="kg-ma">${esc(d.daXuat ? d.phieuXuat || '-' : '-')}</td></tr>`), 'Không có đơn đã xác nhận theo bộ lọc này.');
  }
  function baoCao() {
    const f = S[id('bc')]; const b = duLieuBc(f);
    return dauTrang('Báo cáo', `${K.chiNoiBo(nguoi()) ? 'Chỉ số liệu tài sản nội bộ.' : 'Mười hai nhóm.'} ${xemGia() ? '' : 'Bạn không có quyền xem giá nên cột giá được ẩn.'}`, nut('Xuất file', 'KhoTDGD.xuatBc()'))
      + `<div class="card">${loc([chon('bc', 'Nhóm báo cáo', 'nhom', nhomBc()), o('Kỳ', `<input type="month" value="${esc(f.ky || '')}" onchange="KhoNXGD.datVe('${id('bc')}','ky',this.value)">`), cd.vai === 'cap1' ? '' : chon('bc', 'Kho', 'kho', dsKho(), 'Tất cả'), chon('bc', 'Mục đích', 'md', Object.entries(K.MUC_DICH).filter(([k]) => !K.chiNoiBo(nguoi()) || k === 'internal'), 'Tất cả'), chon('bc', 'SKU', 'sku', K.doc().skus.map((s) => [s.sku, s.name]), 'Tất cả')])}</div>`
      + bieuDoBc(nhomBc().includes(f.nhom) ? f.nhom : NHOM_BC[0], b)
      + (f.nhom === 'Hàng bán' && !K.chiNoiBo(nguoi()) ? bangDon(f) : '')
      + the(b.dau, b.dong.map((r) => `<tr>${r.map((x) => `<td>${esc(typeof x === 'number' ? so(x) : x)}</td>`).join('')}</tr>`), 'Không có số liệu theo bộ lọc này.');
  }
  function xuatBc() {
    const b = duLieuBc(S[id('bc')]);
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\uFEFF' + [b.dau].concat(b.dong).map((r) => r.map((x) => `"${String(x).replace(/"/g, '""')}"`).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' })); a.download = 'bao-cao-kho.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  // =================== SCR-KHO12-07: CẢNH BÁO ===================
  function canhBao() {
    const f = S[id('cb')]; const ds = D.dsCanhBao(cd.vai === 'cap1' ? cd.kho : '').filter((c) => (!f.loai || c.loai === f.loai) && (!f.kho || c.kho === f.kho));
    CB = ds;
    return dauTrang('Cảnh báo', 'Bấm nút ở cuối dòng để mở đúng chỗ xử lý. Xử lý xong thì cảnh báo tự đóng.')
      + `<div class="card">${loc([chon('cb', 'Loại cảnh báo', 'loai', Object.entries(D.LOAI_CB).map(([k, v]) => [k, v[0]]), 'Tất cả'), cd.vai === 'cap1' ? '' : chon('cb', 'Kho', 'kho', dsKho(), 'Tất cả')])}</div>`
      + the(['Loại', 'Đối tượng', 'Nội dung', 'Kho', 'Người nhận', 'Mức', ''], ds.map((c, i) => `<tr><td>${D.LOAI_CB[c.loai][0]}</td><td><button type="button" class="kg-lk kg-ma" onclick="KhoTDGD.moCb(${i})">${esc(c.ma)}</button></td><td>${esc(c.noiDung)}</td><td>${esc(K.tenKho(c.kho))}</td><td>${esc(c.nhan)}</td><td><span class="kg-tt ${c.nang ? 'do' : 'vang'}">${c.nang ? 'Cao' : 'Thường'}</span></td><td>${nut(NUT_CB[c.loai] || 'Mở', `KhoTDGD.moCb(${i})`, 'btn-sm')}</td></tr>`), 'Không có cảnh báo đang mở.');
  }
  const NUT_CB = { sapHet: 'Xem tồn', choHang: 'Mở đơn', giuLau: 'Mở đơn', veTre: 'Mở đợt giao', quaHan: 'Mở để xử lý', tsTre: 'Xem tài sản', guiHangTre: 'Mở phiếu', baoHanh: 'Xem thiết bị', quyenHet: 'Xem quyền', quyenLoi: 'Xử lý quyền', doiSoat: 'Xem chênh lệch' };
  let CB = [];
  function moCb(i) {
    const c = CB[i]; if (!c) return; const ma = c.ma;
    if (c.loai === 'sapHet') {
      const ds = N.dsTon(c.kho).filter((r) => r.sku === ma && (r.tt === 'Sắp hết' || r.tt === 'Báo hết'));
      G.mo({ co: 'rong', tieuDe: c.noiDung, phu: esc(K.tenKho(c.kho)), than: the(['Mục đích', 'Chủ sở hữu', 'Tồn', 'Giữ', 'Khả dụng', 'Trạng thái'], ds.map((r) => `<tr><td>${esc(K.MUC_DICH[r.mucDich])}</td><td>${esc(r.chu)}</td><td>${so(r.ton)}</td><td>${so(r.giu)}</td><td>${so(r.khaDung)}</td><td>${tt(r.tt)}</td></tr>`)),
        chan: `<button type="button" class="btn" onclick="KhoGD.dong(1)">Đóng</button>${nut('Đề xuất bổ sung', "KhoGD.dong(1);goScreen('td_mm')", 'btn-primary')}` });
    } else if (N.don(ma)) global.KhoNXGD.moDon(ma);
    else if (c.loai === 'quyenHet' || c.loai === 'quyenLoi') global.KhoNXGD.moQuyen(ma);
    else if (D.ky(ma)) moKy(ma);
    else if (T.ts().tacVu.some((v) => v.ma === ma)) global.KhoTSGD.moTv(ma);
    else if (c.loai === 'tsTre' && !K.phieu(ma)) global.KhoTSGD.moHs(ma);
    else if (c.loai === 'doiSoat') G.mo({ co: 'hep', tieuDe: 'Chênh lệch đối soát', than: `<p>${esc(c.noiDung)}</p>` });
    else G.moPhieu(ma);
  }
  // Ô chọn nhiều người nhận: tên đang chọn hiện ngay trên ô
  const oNhan = (k) => { const chon = D.dsNhan(k); return `<details class="cb-nhan" id="cbN-${k}"><summary style="cursor:pointer;padding:6px 10px;border:1px solid var(--border);border-radius:8px;background:#fff;">${esc(chon.join('; ') || 'Chọn người nhận')}</summary><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:6px 14px;padding:10px 4px;">${D.nhomNhan(k).map((n) => `<label style="display:flex;gap:6px;align-items:center;cursor:pointer;"><input type="checkbox" value="${esc(n)}" ${chon.includes(n) ? 'checked' : ''} onchange="KhoTDGD.doiNhan(this)">${esc(n)}</label>`).join('')}</div></details>`; };
  const nhanDaChon = (k) => Array.from(el('cbN-' + k).querySelectorAll('input:checked')).map((x) => x.value);
  function doiNhan(x) { const d = x.closest('details'); d.querySelector('summary').textContent = nhanDaChon(d.id.slice(4)).join('; ') || 'Chọn người nhận'; }
  function cauHinhCanhBao() {
    const c = D.td().canhBao;
    return dauTrang('Cấu hình cảnh báo', 'Một cấu hình dùng chung cho mọi kho.', nut('Lưu cấu hình', 'KhoTDGD.luuCb()', 'btn-primary'))
      + `<div class="card">${loc([nhapO('cbNgay', 'Số ngày báo trước hết bảo hành', `type="number" min="1" value="${c.ngayBaoHanh}"`)])}<div class="table-wrap"><table class="data-table"><thead><tr><th>Bật</th><th>Loại cảnh báo</th><th style="width:55%;">Người nhận</th></tr></thead><tbody>${Object.entries(D.LOAI_CB).map(([k, v]) => `<tr><td><input type="checkbox" id="cbB-${k}" ${c.tat.includes(k) ? '' : 'checked'}></td><td>${v[0]}</td><td>${oNhan(k)}</td></tr>`).join('')}</tbody></table></div></div>`;
  }
  function luuCb() {
    const ks = Object.keys(D.LOAI_CB);
    const r = D.luuCauHinhCb(ks.filter((k) => !el('cbB-' + k).checked), Object.fromEntries(ks.map((k) => [k, nhanDaChon(k)])), Number(gt('cbNgay')));
    xong(r, 'Đã lưu cấu hình cảnh báo.');
  }

  // =================== SCR-KHO12-08: ĐỐI SOÁT TỰ ĐỘNG ===================
  function doiSoat() {
    const l = D.td().doiSoat; const moi = l[0];
    return dauTrang('Đối soát tự động', 'Chạy mỗi ngày một lần, Thủ kho cấp 0 phụ trách. Chỉ đọc và báo, không tự sửa số. Chênh lệch không chặn nhập xuất.')
      + `<div class="card">${loc([o('Kho', `<select id="dsKho">${luaChon(dsKho(), '', 'Tất cả kho')}</select>`), o('SKU', `<select id="dsSku">${luaChon(K.doc().skus.map((x) => [x.sku, x.name]), '', 'Tất cả SKU')}</select>`), o('&nbsp;', nut('Chạy ngay', 'KhoTDGD.chayDs()', 'btn-primary'))])}</div>`
      + (moi ? `<p class="small muted">Lần gần nhất: ${ngayGio(moi.luc)}, ${esc(moi.nguoi)}, ${moi.kho ? esc(K.tenKho(moi.kho)) : 'tất cả kho'}${moi.sku ? `, SKU ${esc(moi.sku)}` : ''}.</p>` + the(['Cặp số liệu', 'Số dòng kiểm tra', 'Kết quả', 'Chênh lệch và cách xử lý'], moi.cap.map((c) => `<tr><td><b>${c.ten}</b></td><td>${so(c.soDong)}</td><td><span class="kg-tt ${c.lech.length ? 'do' : 'luc'}">${c.lech.length ? `Lệch ${so(c.lech.length)}` : 'Khớp'}</span></td><td>${c.lech.map((x) => `<div>${esc(x.moTa)} ${x.nguyenNhan ? `<span class="small muted">Nguyên nhân: ${esc(x.nguyenNhan)}</span>` : ''} ${nut('Ghi nguyên nhân', `KhoTDGD.formNn('${x.khoa}')`, 'btn-sm')}</div>`).join('') || '-'}</td></tr>`)) : '<div class="card"><div class="kg-trong">Chưa chạy lần nào.</div></div>')
      + (l.length > 1 ? the(['Lần chạy trước', 'Người chạy', 'Số dòng lệch'], l.slice(1).map((x) => `<tr><td>${ngayGio(x.luc)}</td><td>${esc(x.nguoi)}</td><td>${so(x.cap.reduce((s, c) => s + c.lech.length, 0))}</td></tr>`)) : '');
  }
  function chayDs() { D.chayDoiSoat(gt('dsKho'), nguoi(), gt('dsSku')); veLai(); toast('Đã chạy đối soát. Dòng lệch chỉ đóng khi so lại đã khớp.', 'success'); }
  const formNn = (khoa) => hoi('Ghi nguyên nhân chênh lệch', nhapO('dsNn', 'Nguyên nhân và cách xử lý', '', true), 'Lưu', `KhoTDGD.luuNn('${khoa}')`);
  const luuNn = (khoa) => xong(D.ghiNguyenNhan(khoa, gt('dsNn').trim()), 'Đã lưu nguyên nhân. Bấm Chạy ngay để so lại.');

  // ---------- Đăng ký màn ----------
  const MAN = {
    viec: ['Trung tâm công việc', trungTam], nhanh: ['Quét nhanh', quetNhanh], dash: ['Dashboard', dashboard], bc: ['Báo cáo', baoCao], cb: ['Cảnh báo', canhBao],
    mm: ['Đề xuất bổ sung, Min - Max', minMax], kg: ['Đối soát ký gửi', () => dauTrang('Đối soát ký gửi', 'Theo tháng: số bán ra ròng nhân giá ký kết.', cd.vai === 'cap1' && K.kho(cd.kho).daiLy ? nut('Báo hàng thiếu', 'KhoTDGD.formThieu()', 'btn-primary') : '') + thieuKyGui(cd.vai === 'cap1' ? cd.kho : '') + kyGui(cd.vai === 'cap1' ? cd.kho : '')],
    th: ['Trả hàng và nhập hoàn', traHang], mat: ['Biên bản mất, hỏng hẳn', matHong], bh: ['Sắp hết bảo hành', baoHanh], tong: ['Nghiệp vụ tổng hợp', tongHop], ds: ['Đối soát tự động', doiSoat], cbch: ['Cấu hình cảnh báo', cauHinhCanhBao]
  };
  const THEO_VAI = { cap0: ['viec', 'nhanh', 'dash', 'bc', 'cb', 'mm', 'kg', 'th', 'mat', 'bh', 'tong'], cap1: ['viec', 'nhanh', 'dash', 'bc', 'cb', 'mm', 'kg', 'mat'], duyet: ['dash', 'bc', 'kg', 'tong', 'ds'], sale: ['viec'] };
  const danhSach = (vai) => THEO_VAI[vai].map((k) => ({ khoa: k, ten: MAN[k][0] }));
  function man(k) { st(id(k), {}); return khung(id(k), MAN[k][1]); }

  global.KhoTDGD = { moCb, formThieu, guiThieu, formXuLyThieu, luuXuLyThieu, doiNhan, moVoiMa, caiDat, man, danhSach, kyGui, di, lichSuMa, formMuc, luuMuc, formBoQua, boQua, nhanDeXuat, moKy, kyDongY, kyLech, kyCap0, kyTinhLai, kyQuyet, kyChot, kyNhac, xemQua, lapHoan, keToanHoan, luuHoan, formBienBan, guiBienBan, moViec, formDeNghi, guiDeNghi, xemDn, duyetDn, tuChoiDn, lamTiep, lapChuyen, moThu, dung, moChiSo, xuatBc, luuCb, chayDs, formNn, luuNn };
})(typeof window !== 'undefined' ? window : globalThis);
