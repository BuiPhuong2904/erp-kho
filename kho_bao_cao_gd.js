/* Lịch sử hàng hóa, giá vốn và bảng ký gửi. Số liệu lấy từ sổ kho dùng chung (KhoNX.phatSinh).
   Nạp sau kho_nhap_xuat_gd.js. */
(function (global) {
  'use strict';
  const K = global.KhoChung; const N = global.KhoNX; const G = global.KhoGD; const X = global.KhoNXGD.khoi;
  const { esc, o } = G; const { so, tien, ngayGio } = K;
  const { st, khung, S, BANG, phanTrang, lcTim, lcChon, lcNgay, trongNgay, bangHtml, the } = X;

  const tenSku = (s) => (K.sku(s) || {}).name || s;
  const loc = (ds) => `<div class="kg-loc" style="grid-template-columns:repeat(auto-fit,minmax(160px,1fr));">${ds.join('')}</div>`;
  const dauTrang = (ten, mo) => `<div class="page-header"><div><h1 class="page-title">${ten}</h1><p class="page-desc">${mo}</p></div></div>`;
  const lkCt = (ct) => (K.phieu(ct) ? `<button type="button" class="kg-lk kg-ma" onclick="KhoGD.moPhieu('${esc(ct)}')">${esc(ct)}</button>` : `<span class="kg-ma">${esc(ct)}</span>`);
  const chenh = (n) => `${n > 0 ? '+' : ''}${so(n)}`;
  const mucDich = () => Object.entries(K.MUC_DICH);

  // ---------- Lịch sử hàng hóa ----------
  const KHO = {}; let timCho = '';
  const timSan = (ma) => { timCho = ma; Object.keys(S).filter((k) => KHO[k]).forEach((k) => { S[k].tim = ma; S[k].trang = 1; }); };
  // Kho cấp 0 tra được cả thiết bị đã phân bổ cho đại lý, kho cấp 1 chỉ tra kho mình
  const suKien = (kho) => (N.cap1(kho) ? [kho] : K.doc().khos.map((k) => k.ma)).flatMap((k) => N.phatSinh(k).map((x) => Object.assign({ kho: k }, x))).filter((x) => (x.sl || x.cachLy) && (!K.chiNoiBo(G.nguoi()) || x.mucDich === 'internal')).sort((a, b) => String(b.luc).localeCompare(String(a.luc)));
  const maCuaCt = (ct) => ((K.phieu(ct) || {}).dong || []).flatMap((d) => K.maCuaDong(d));
  let DS = [];
  // Mã từng chiếc: hiện nó đang ở đâu, kể cả khi chưa phát sinh chứng từ nào
  const hienTai = (m) => `<div class="kg-tin"><b>${esc(m.ma)}</b> - ${esc(tenSku(m.sku))}${m.serial ? `, Serial ${esc(m.serial)}` : ''}<br>Đang ở: ${esc(m.kho ? K.tenKho(m.kho) : '-')} · Mục đích: ${esc(K.MUC_DICH[m.mucDich] || '-')} · Trạng thái: ${G.tt(m.trangThai || m.hieuLuc)}${m.nguoiGiu ? ` · Đang giữ: ${esc(m.nguoiGiu)}` : ''}${m.giuCho ? ` · Giữ cho: ${esc(m.giuCho)}` : ''}</div>`;
  function bangLs(id) {
    const f = S[id]; const tim = K.boDau(f.tim || ''); const m = f.tim ? K.timMa(f.tim) || K.doc().maVach.find((x) => x.serial && K.chuan(x.serial) === K.chuan(f.tim)) : null;
    DS = suKien(KHO[id]).filter((x) => (!f.loai || x.loai === f.loai) && (!f.dl || x.kho === f.dl) && (!f.nhom || (K.sku(x.sku) || {}).group === f.nhom) && trongNgay(f, x.luc)
      && (!tim || K.boDau(`${x.ct} ${x.sku} ${tenSku(x.sku)}`).includes(tim) || (m && (m.loai === 'PRD' ? x.sku === m.sku : maCuaCt(x.ct).includes(m.ma)))));
    const pg = phanTrang(id, DS); const dau = (f.trang - 1) * 10;
    return (m && m.loai === 'PRD' ? '<div class="kg-tin">Đây là mã chung: sự kiện theo mặt hàng, không phải của một thiết bị.</div>' : m && (!K.chiNoiBo(G.nguoi()) || m.mucDich === 'internal') ? hienTai(m) : '') + bangHtml(['Thời gian', 'Sự kiện', 'Chứng từ', 'Mặt hàng', 'Kho', '#Biến động', 'Người thực hiện', ''], pg.hien.map((x, i) => `<tr><td>${ngayGio(x.luc)}</td><td>${esc(x.loai)}${x.cachLy ? '<div class="small muted">Khu cách ly</div>' : ''}</td><td>${lkCt(x.ct)}</td><td><b>${esc(tenSku(x.sku))}</b><div class="small muted">${esc(x.sku)}</div></td><td>${esc(K.tenKho(x.kho))}</td><td class="num">${x.sl ? chenh(x.sl) : '-'}</td><td>${esc(x.nguoi || '-')}</td><td><button type="button" class="btn btn-sm" onclick="KhoBC.chiTiet(${dau + i})">Chi tiết</button></td></tr>`), 'Không có sự kiện phù hợp.', pg.thanh);
  }
  function chiTiet(i) {
    const x = DS[i]; const p = K.phieu(x.ct); const ma = maCuaCt(x.ct);
    const kv = (ds) => `<div class="kg-kv">${ds.map(([a, b]) => `<div><span>${a}</span>${b}</div>`).join('')}</div>`;
    G.mo({ co: 'rong', tieuDe: `${x.loai} - ${x.ct}`, phu: 'Chỉ xem', than: kv([['Thời gian', ngayGio(x.luc)], ['Kho', esc(K.tenKho(x.kho))], ['Người thực hiện', esc(x.nguoi || '-')], ['Phiếu nguồn', p ? lkCt(p.goc || p.yeuCauNguon || p.ma) : esc(x.ct)], ['Đại lý', N.cap1(x.kho) ? esc(K.kho(x.kho).donVi) : '-'], ['Nhà cung cấp', p && p.loai === 'nhapMua' ? esc(p.nguon) : '-'], ['Hình ảnh, chứng từ', p && p.form && p.form.file ? esc(p.form.file) : 'Không có'], ['Nội dung', esc(x.noiDung || '-')]])
      + `<h4 class="kg-muc">Sản phẩm</h4>${kv([['Mặt hàng', `${esc(tenSku(x.sku))} (${esc(x.sku)})`], ['Mục đích', K.MUC_DICH[x.mucDich] || '-'], ['Biến động', x.sl ? chenh(x.sl) : '-'], ['Mã trên chứng từ', ma.length ? esc(ma.slice(0, 20).join(', ')) : '-']])}`
      + `<h4 class="kg-muc">Lịch sử xử lý</h4><ul class="kg-dong">${((p || {}).lichSu || []).map((h) => `<li>${esc(h.hanhDong)}<div class="phu">${esc(h.nguoi)}, ${ngayGio(h.luc)}</div></li>`).join('') || '<li>Không có</li>'}</ul>` });
  }
  function lichSu(id, kho) {
    KHO[id] = kho; st(id, {}); BANG[id] = () => bangLs(id); if (timCho) { S[id].tim = timCho; timCho = ''; }
    return khung(id, () => {
      const loai = [...new Set(suKien(kho).map((x) => x.loai))].map((t) => [t, t]);
      return `<div class="card">${loc([lcTim(id, 'Mã vạch, Serial, mã phiếu, tên hàng'), lcNgay(id, 'Từ ngày', 'tu'), lcNgay(id, 'Đến ngày', 'den'), lcChon(id, 'Loại sự kiện', 'loai', loai), N.cap1(kho) ? '' : lcChon(id, 'Đại lý, kho', 'dl', K.doc().khos.map((k) => [k.ma, k.ten])), lcChon(id, 'Loại sản phẩm', 'nhom', K.doc().nhomHang.map((x) => [x.ten, x.ten])), o('&nbsp;', `<button type="button" class="btn" onclick="KhoNXGD.ve('${id}')">Làm mới</button>`)])}<div id="nxb-${id}">${bangLs(id)}</div></div>`;
    });
  }

  // ---------- Giá vốn, chi phí quà theo tháng ----------
  const thang = (iso) => { const d = new Date(iso); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; };
  const tenThang = (t) => `Tháng ${t.slice(5)}/${t.slice(0, 4)}`;
  const cacKho = () => K.doc().khos.filter((k) => k.cap === 0 || k.cap === 1);
  const cacThang = () => [...new Set([thang(new Date().toISOString())].concat(...cacKho().map((k) => N.phatSinh(k.ma).map((x) => thang(x.luc)))))].sort().reverse();
  function dongBaoCao(f) {
    const ra = [];
    cacKho().filter((k) => !f.kho || k.ma === f.kho).forEach((k) => {
      const ps = N.phatSinh(k.ma);
      N.dsTon(k.ma).filter((r) => !f.md || r.mucDich === f.md).forEach((r) => {
        const cung = ps.filter((x) => x.sku === r.sku && x.mucDich === r.mucDich && x.chu === r.chu);
        const tong = (ds) => ds.reduce((s, x) => s + x.sl, 0);
        const trong = cung.filter((x) => thang(x.luc) === f.ky);
        const cuoi = r.ton - tong(cung.filter((x) => thang(x.luc) > f.ky));
        const nhap = tong(trong.filter((x) => x.sl > 0)); const xuat = -tong(trong.filter((x) => x.sl < 0));
        if (!cuoi && !nhap && !xuat) return;
        const gia = N.giaVon(k.ma, r.sku, r.chu) || 0;
        const theoKieu = (kieu) => -tong(trong.filter((x) => kieu.includes(x.kieu))) * gia;
        ra.push({ kho: k.ma, sku: r.sku, md: r.mucDich, chu: r.chu, dau: cuoi - nhap + xuat, nhap, xuat, cuoi, gia, ban: theoKieu(['xuatBan']), qua: theoKieu(['xuatQua']), lech: -theoKieu(['dieuChinhKiemKe']) });
      });
    });
    return ra;
  }
  function bangGv(id) {
    const ds = dongBaoCao(S[id]); const pg = phanTrang(id, ds);
    return bangHtml(['Kho', 'Mặt hàng', 'Mục đích', 'Chủ sở hữu', '#Tồn đầu', '#Nhập', '#Xuất', '#Tồn cuối', '#Giá vốn bình quân', '#Giá trị xuất'], pg.hien.map((d) => `<tr><td>${esc(K.tenKho(d.kho))}</td><td><b>${esc(tenSku(d.sku))}</b><div class="small muted">${esc(d.sku)}</div></td><td>${K.MUC_DICH[d.md]}</td><td>${esc(d.chu)}</td><td class="num">${so(d.dau)}</td><td class="num">${so(d.nhap)}</td><td class="num">${so(d.xuat)}</td><td class="num"><b>${so(d.cuoi)}</b></td><td class="num">${tien(d.gia)}</td><td class="num">${tien(d.xuat * d.gia)}</td></tr>`), 'Không có số liệu trong tháng này.', pg.thanh);
  }
  function xuatCsv(id) {
    const d = [['Kho', 'SKU', 'Mặt hàng', 'Mục đích', 'Chủ sở hữu', 'Tồn đầu', 'Nhập', 'Xuất', 'Tồn cuối', 'Giá vốn bình quân', 'Giá trị xuất']].concat(dongBaoCao(S[id]).map((r) => [K.tenKho(r.kho), r.sku, tenSku(r.sku), K.MUC_DICH[r.md], r.chu, r.dau, r.nhap, r.xuat, r.cuoi, r.gia, r.xuat * r.gia]));
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\uFEFF' + d.map((r) => r.map((x) => `"${String(x).replace(/"/g, '""')}"`).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' })); a.download = `gia-von-${S[id].ky}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  function giaVon(id) {
    st(id, { kho: '', md: '', ky: thang(new Date().toISOString()) }); BANG[id] = () => bangGv(id);
    return khung(id, () => {
      const f = S[id]; const ds = dongBaoCao(f); const cong = (k) => tien(ds.reduce((s, d) => s + d[k], 0));
      const chon = (nhan, k, lua, dau) => o(nhan, `<select onchange="KhoNXGD.datVe('${id}','${k}',this.value)">${G.luaChon(lua, f[k], dau)}</select>`);
      return the(id, 'xem', [[null, 'Giá vốn hàng bán', cong('ban'), tenThang(f.ky)], [null, 'Chi phí quà tặng', cong('qua'), tenThang(f.ky)], [null, 'Chênh lệch kiểm kê', cong('lech'), 'Theo phiếu điều chỉnh đã ghi sổ']])
        + `<div class="card">${loc([chon('Kho', 'kho', cacKho().map((k) => [k.ma, k.ten]), 'Tất cả'), chon('Mục đích', 'md', mucDich(), 'Tất cả'), chon('Tháng', 'ky', cacThang().map((t) => [t, tenThang(t)])), o('&nbsp;', `<button type="button" class="btn" onclick="KhoBC.xuatCsv('${id}')">Xuất file</button>`)])}<div id="nxb-${id}">${bangGv(id)}</div></div>`;
    });
  }

  // ---------- Kỳ đối soát ký gửi ----------
  const TT_KY = { DRAFT: ['Nháp', 'xam'], SENT: ['Chờ đại lý xác nhận', 'vang'], CONFIRMED: ['Đại lý đã xác nhận', 'luc'], POSTED: ['Đã chốt', 'luc'], CANCELLED: ['Đã hủy', 'do'] };
  const ttKy = (t) => { const [ten, mau] = TT_KY[t] || [t, 'xam']; return `<span class="kg-tt ${mau}">${ten}</span>`; };

  global.KhoBC = { lichSu, chiTiet, timSan, giaVon, xuatCsv, ttKy, TT_KY };
})(window);
