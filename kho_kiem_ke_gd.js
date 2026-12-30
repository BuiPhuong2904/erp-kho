/* =====================================================================
   KHO - MÀN KIỂM KÊ (SCR-KHO09-01 đến 07)
   Dùng chung cho Kho cấp 0, Kho cấp 1 và Người duyệt.
   Quy tắc nằm ở kho_kiem_ke.js. Trang gọi KhoKKGD.man(id, kho).
   ===================================================================== */
(function (global) {
  'use strict';
  const K = global.KhoChung; const C = global.KhoKK; const T = global.KhoTS; const G = global.KhoGD; const X = global.KhoNXGD.khoi;
  const { esc, tt, o, luaChon, gt, toast, baoLoi, lkPhieu, el } = G; const { so, tien, ngayGio } = K;
  const { st, khung, S, BANG, phanTrang, lcTim, lcChon, lcNgay, trongNgay, bangHtml, the } = X;
  const nguoi = () => G.nguoi();
  const nut = (chu, ham, kieu) => `<button type="button" class="btn ${kieu || ''}" onclick="KhoKKGD.${ham}">${chu}</button>`;
  const muc = (t) => `<h4 class="kg-muc">${t}</h4>`;
  const kv = (ds) => `<div class="kg-kv">${ds.filter(Boolean).map(([a, b, ca]) => `<div${ca ? ' style="grid-column:1/-1;"' : ''}><span>${a}</span>${b}</div>`).join('')}</div>`;
  const bangNho = (dau, dong) => `<div class="kg-cuon"><table class="kg-bang"><thead><tr>${dau.map((x) => (x[0] === '#' ? `<th class="so">${x.slice(1)}</th>` : `<th>${x}</th>`)).join('')}</tr></thead><tbody>${dong.join('')}</tbody></table></div>`;
  const dau = (p, d) => `<b>${esc(d.ten)}</b><div class="small muted">${d.quyen ? esc(d.quyen) : esc(d.ma || d.sku)}${d.giuId ? ` - ${esc(d.nguoiGiu)}` : d.mucDich ? ` - ${K.MUC_DICH[d.mucDich]}` : ''}${d.chu && d.chu !== K.CONG_TY ? ` - hàng của ${esc(d.chu)}` : ''}</div>`;
  const dong = () => '<button type="button" class="btn" onclick="KhoGD.dong(1)">Đóng</button>';
  const laSo = (p) => p.kk.nhom[0] === 'so';
  const TRANG = 15;

  // =================== SCR-KHO09-01: DANH SÁCH ===================
  const MAN = {};
  function man(id, kho) {
    MAN[id] = kho; st(id, {}); BANG[id] = () => bang(id);
    return khung(id, () => {
      const ds = C.ds().filter((p) => p.kho === kho); const dem = (t) => so(ds.filter((p) => p.trangThai === t).length);
      const skus = [...new Set(ds.flatMap((p) => p.kk.dong.map((d) => d.sku)))].map((s) => [s, (K.sku(s) || {}).name || s]);
      const lap = K.kiemQuyen(nguoi(), { thaoTac: 'lap', nghiepVu: 'kiemKe', kho }).ok;
      return `<div class="page-header"><div><h1 class="page-title">Kiểm kê</h1><p class="page-desc">${esc(K.tenKho(kho))}. Kho vẫn nhập, xuất trong lúc đang đếm.</p></div><div class="flex">${lap ? (K.kho(kho).cap === 0 ? nut('Đối soát quyền lợi số', `formTao('${id}','','so')`) : '') + nut('Tạo đợt kiểm kê', `formTao('${id}')`, 'btn-primary') : ''}</div></div>`
        + the(id, 'tt', ['Đang kiểm kê', 'Chờ duyệt', 'Từ chối', 'Đã ghi sổ'].map((t) => [t, t, dem(t)]))
        + `<div class="card"><div class="kg-loc" style="grid-template-columns:repeat(auto-fit,minmax(140px,1fr));">${[lcTim(id, 'Mã đợt, người tạo'), lcChon(id, 'Trạng thái', 'tt', ['Nháp', 'Đang kiểm kê', 'Chờ duyệt', 'Từ chối', 'Đã phê duyệt', 'Đã ghi sổ', 'Đã hủy']), lcChon(id, 'Nhóm', 'nhom', Object.entries(C.NHOM)), lcChon(id, 'SKU', 'sku', skus), o('Mã tài sản', `<input value="${esc(S[id].ma || '')}" placeholder="UNT..." oninput="KhoNXGD.dat('${id}','ma',this.value)">`), lcNgay(id, 'Từ ngày', 'tu'), lcNgay(id, 'Đến ngày', 'den')].join('')}</div><div id="nxb-${id}" class="nx-gon">${bang(id)}</div></div>`;
    });
  }
  function bang(id) {
    const f = S[id]; const ma = K.boDau(f.ma || '');
    const ds = C.ds().filter((p) => p.kho === MAN[id] && (!f.tt || p.trangThai === f.tt) && (!f.nhom || p.kk.nhom.includes(f.nhom)) && (!f.sku || p.kk.dong.some((d) => d.sku === f.sku)) && (!ma || p.kk.dong.some((d) => K.boDau(`${d.ma || ''} ${d.dsMa ? d.dsMa.join(' ') : ''} ${d.quyen || ''}`).includes(ma))) && trongNgay(f, p.ngayLap) && (!f.tim || K.boDau(`${p.ma} ${K.ten(p.nguoiLap)} ${p.noiDung}`).includes(K.boDau(f.tim))));
    const pg = phanTrang(id, ds);
    return bangHtml(['Mã đợt', 'Nội dung', 'Loại đợt', 'Người tạo', '#Số dòng', '#Dòng lệch', 'Trạng thái'], pg.hien.map((p) => `<tr><td><button type="button" class="kg-lk kg-ma" onclick="KhoKKGD.mo('${p.ma}')">${p.ma}</button><div class="small muted">${ngayGio(p.ngayLap)}</div></td><td>${esc(p.noiDung)}</td><td>${p.kk.loaiDot}</td><td>${esc(K.ten(p.nguoiLap))}</td><td class="num">${so(p.kk.dong.length)}</td><td class="num">${p.kk.demXong ? so(C.lech(p).length) : '-'}</td><td>${tt(p.trangThai)}</td></tr>`), 'Chưa có đợt kiểm kê phù hợp.', pg.thanh);
  }

  // =================== SCR-KHO09-02: TẠO ĐỢT ===================
  let F = null;
  function formTao(id, ma, so_) {
    const kho = MAN[id]; const p = ma ? K.phieu(ma) : null; const k = p ? p.kk : null;
    const hc = K.nguoi(nguoi()).vaiTro.includes('Hành chính');
    const soDot = so_ === 'so' || (k && k.nhom[0] === 'so');
    F = { id, ma: ma || '', kho };
    const nhom = soDot ? ['so'] : hc ? ['ts', 'dung'] : ['sale', 'gift', 'ts', 'dung'];
    const ds = K.doc().nguoiDung.filter((n) => n.trangThai === 'Đang dùng' && n.kho.includes(kho) && n.vaiTro.some((v) => ['Thủ kho', 'Hành chính', 'Kế toán'].includes(v)));
    const skus = [...new Set(K.doc().ton.filter((t) => t.kho === kho && t.ton > 0).map((t) => t.sku))].map((s) => [s, (K.sku(s) || {}).name]);
    const hop = (name, v, t, chon) => `<label class="kg-chon"><input type="checkbox" name="${name}" value="${v}" ${chon ? 'checked' : ''} onchange="KhoKKGD.xemPv()"><span>${esc(t)}</span></label>`;
    G.mo({ co: 'rong', tieuDe: soDot ? 'Tạo đợt đối soát quyền lợi số' : p ? `Sửa đợt ${ma}` : 'Tạo đợt kiểm kê', phu: `${K.tenKho(kho)}. Số dư được chốt một lần khi bắt đầu đếm và không sửa được.`, than:
      `<div class="kg-luoi">${o('Loại đợt', `<select id="kkLoai" onchange="KhoKKGD.doiLoai()">${luaChon(['Định kỳ', 'Đột xuất'], k ? k.loaiDot : 'Định kỳ')}</select>`, true)}${o('Lý do đột xuất', `<select id="kkLyDo" ${k && k.loaiDot === 'Đột xuất' ? '' : 'disabled'}>${luaChon(C.LY_DO_DOT_XUAT, k ? k.lyDo : '', 'Chọn lý do')}</select>`)}
      ${o('Nhóm đối tượng', nhom.map((n) => hop('kkNhom', n, C.NHOM[n], soDot || (k && k.nhom.includes(n)))).join(''), true, 'ca')}
      ${soDot ? '' : o('Chỉ một mặt hàng', `<select id="kkSku" onchange="KhoKKGD.xemPv()">${luaChon(skus, k ? k.sku : '', 'Mọi mặt hàng')}</select>`) + o('Phòng ban (tài sản đang dùng)', `<select id="kkPb" onchange="KhoKKGD.xemPv()">${luaChon(T.ts().phongBan.filter((x) => !C.pbDuoc(nguoi()) || C.pbDuoc(nguoi()).includes(x.ma)).map((x) => [x.ma, x.ten]), k ? k.pb : '', 'Mọi phòng ban')}</select>`) + o('Khu vực', `<input id="kkKhu" value="${esc(k ? k.khu : '')}" placeholder="Kệ, khu; để trống là cả kho">`)}
      ${o('Người tham gia đếm', ds.map((n) => hop('kkNguoi', n.ma, `${n.ten} - ${n.vaiTro.join(', ')}`, k ? k.thamGia.includes(n.ma) : n.ma === nguoi())).join(''), true, 'ca')}</div>${soDot ? '' : '<div class="kg-goi">Lịch: toàn bộ kho cuối năm tài chính; hàng giá trị cao hằng tháng, còn lại hằng quý. Người đếm gồm Thủ kho và một người không phụ trách kho; kiểm cuối năm thêm Kế toán.</div>'}<div id="kkPv" style="margin-top:10px;"></div>`,
      chan: `${dong()}${nut('Lưu nháp', 'luuTao(false)')}${nut('Bắt đầu đếm, chốt số dư', 'luuTao(true)', 'btn-primary')}` });
    xemPv();
  }
  const chonDs = (name) => [...document.querySelectorAll(`input[name="${name}"]:checked`)].map((x) => x.value);
  const docTao = () => ({ ma: F.ma, kho: F.kho, loaiDot: gt('kkLoai'), lyDo: gt('kkLoai') === 'Đột xuất' ? gt('kkLyDo') : '', nhom: chonDs('kkNhom'), sku: gt('kkSku'), pb: gt('kkPb'), khu: gt('kkKhu'), thamGia: chonDs('kkNguoi') });
  function doiLoai() { el('kkLyDo').disabled = gt('kkLoai') !== 'Đột xuất'; }
  function xemPv() {
    const x = docTao(); const d = el('kkPv'); if (!x.nhom.length) { d.innerHTML = ''; return; }
    const ds = C.dongPhamVi(Object.assign({ dsPb: C.pbDuoc(nguoi()) }, x)); const t = C.trung(ds, F.ma);
    d.innerHTML = t ? `<div class="kg-loi">Phạm vi trùng với đợt đang mở <b>${t.ma}</b>. Chỉ lưu nháp được.</div>` : `<div class="kg-tin">Phạm vi gồm ${so(ds.length)} dòng. Hàng đang vận chuyển và hàng của khách không nằm trong danh sách đếm.</div>`;
  }
  function luuTao(batDau) {
    const r = C.tao(docTao(), nguoi(), batDau); if (!r.ok) { baoLoi(r.loi); return; }
    G.dong(1); G.lamMoi(); toast(batDau ? `Đã chốt số dư đợt ${r.phieu.ma}.` : `Đã lưu nháp ${r.phieu.ma}.`); mo(r.phieu.ma);
  }

  // =================== SCR-KHO09-03: ĐẾM THỰC TẾ ===================
  let trang = 1; let tin = null;
  const trangHtml = (n, ma) => (n > 1 ? `<div class="pagination-bar"><div>Trang ${trang}/${n}</div><div class="pager"><button type="button" class="btn btn-sm" ${trang <= 1 ? 'disabled' : ''} onclick="KhoKKGD.doiTrang('${ma}',-1)">← Trước</button><button type="button" class="btn btn-sm" ${trang >= n ? 'disabled' : ''} onclick="KhoKKGD.doiTrang('${ma}',1)">Sau →</button></div></div>` : '');
  function doiTrang(ma, n) { trang += n; mo(ma); }
  function phanDem(p) {
    const duoc = C.duocDem(p, nguoi()); const n = Math.max(1, Math.ceil(p.kk.dong.length / TRANG)); trang = Math.min(trang, n);
    const hien = p.kk.dong.map((d, i) => [d, i]).slice((trang - 1) * TRANG, trang * TRANG);
    const khos = K.doc().khos.filter((k) => k.ma !== p.kho && k.trangThai === 'Đang dùng').map((k) => [k.ma, `Hàng của ${k.ten}`]);
    const nvs = T.ts().nhanVien.map((x) => [x.ma, x.ten]);
    const oSo = (d, i, k, v) => `<input type="number" min="0" style="width:84px;" aria-label="${k === 'dem' ? 'Số đếm' : 'Số hỏng'} ${esc(d.ten)}" value="${v === null ? '' : v}" ${duoc ? '' : 'disabled'} onchange="KhoKKGD.dem('${p.ma}',${i},'${k}',this.value)">`;
    const oPrd = [...new Set(p.kk.dong.map((d) => d.sku))].map((sku) => [sku, C.dongPrd(p, sku)]).filter(([, ds]) => ds.length > 1).map(([sku, ds]) => { const chon = (p.kk.chonPrd || {})[sku]; return `<div class="kg-o"><label>Quét mã sản phẩm ${esc(sku)} thì cộng vào</label><select onchange="KhoKKGD.chonPrd('${p.ma}','${sku}',this.value)">${luaChon(ds.map((i) => { const d = p.kk.dong[i]; return [String(i), `${K.MUC_DICH[d.mucDich] || ''} - ${d.chu}`]; }), chon == null ? '' : String(chon), 'Chọn dòng đang đếm')}</select></div>`; }).join('');
    return `${duoc && oPrd ? `<div class="kg-luoi">${oPrd}</div>` : ''}${duoc ? `<div class="kg-quet"><label class="kg-nhan" for="kkQuet">Quét mã liên tục</label><div class="kg-quet-o"><input id="kkQuet" autocomplete="off" placeholder="PRD, UNT" onkeydown="if(event.key==='Enter'){event.preventDefault();KhoKKGD.quet('${p.ma}');}">${nut('Ghi mã', `quet('${p.ma}')`, 'btn-primary')}</div>${tin ? `<div class="${tin.ok ? 'kg-tin' : 'kg-bao'}" style="margin:8px 0 0;">${esc(tin.chu)}</div>` : ''}<div class="kg-goi" style="margin-top:6px;">Mã mẫu: ${['UNT00001101', 'PRD00000005', 'UNT00011011', 'UNT99999999'].map((m) => `<button type="button" class="kg-lk kg-ma" onclick="KhoKKGD.quet('${p.ma}','${m}')">${m}</button>`).join(' ')}</div></div>` : '<div class="kg-bao">Bạn không có tên trong danh sách người đếm nên chỉ xem.</div>'}
      ${muc('Danh sách đếm')}<div class="kg-goi">Số trên sổ được ẩn cho đến khi đếm xong. Ô trống là chưa đếm, hết hàng thì nhập 0.</div>
      ${bangNho(['Mặt hàng', '#Số đếm', '#Hỏng', p.kk.nhom.includes('dung') ? 'Người đang dùng thực tế' : '', 'Vị trí khác sổ'], hien.map(([d, i]) => `<tr><td>${dau(p, d)}${d.cu.length ? `<div class="kg-goi">Đếm lại, số cũ: ${d.cu.map((c) => so(c.dem)).join(', ')}</div>` : ''}${d.dsMa.length ? `<details><summary class="kg-goi">${so(d.dsMa.length)} mã đã quét</summary><span class="kg-ma">${d.dsMa.join(', ')}</span></details>` : ''}</td><td class="so">${oSo(d, i, 'dem', d.dem)}</td><td class="so">${oSo(d, i, 'hong', d.hong || '')}</td><td>${d.giuId ? `<select ${duoc ? '' : 'disabled'} onchange="KhoKKGD.dem('${p.ma}',${i},'nguoiThuc',this.value)">${luaChon(nvs, d.nguoiThuc, 'Đúng như sổ')}</select>` : ''}</td><td><input style="width:120px;" value="${esc(d.viTri)}" placeholder="Kệ, khu thực tế" ${duoc ? '' : 'disabled'} onchange="KhoKKGD.dem('${p.ma}',${i},'viTri',this.value)">${d.giuId ? '' : `<select ${duoc ? '' : 'disabled'} onchange="KhoKKGD.dem('${p.ma}',${i},'khoKhac',this.value)">${luaChon(khos, d.khoKhac, 'Đúng kho')}</select>`}</td></tr>`))}${trangHtml(n, p.ma)}
      ${p.kk.ngoai.length ? muc('Mã ngoài danh sách') + bangNho(['Mã', 'Tên', 'Trên sổ', 'Ghi chú, ảnh'], p.kk.ngoai.map((x, j) => `<tr><td class="kg-ma">${esc(x.ma)}</td><td>${esc(x.ten)}</td><td>${esc(x.soSach)}</td><td><input value="${esc(x.ghiChu)}" placeholder="Ghi chú, tên ảnh" onchange="KhoKKGD.ghiChu('${p.ma}',${j},this.value)"></td></tr>`)) : ''}`;
  }
  function dem(ma, i, k, v) { const r = C.ghiDem(ma, i, { [k]: v }, nguoi()); if (!r.ok) { baoLoi(r.loi); return; } baoLoiXoa(); }
  const baoLoiXoa = () => { const d = el('kgLoi1'); if (d) d.innerHTML = ''; };
  const chonPrd = (ma, sku, i) => { const r = C.chonDongPrd(ma, sku, i === '' ? null : Number(i), nguoi()); if (!r.ok) baoLoi(r.loi); };
  function quet(ma, mau) {
    const r = C.quet(ma, mau || gt('kkQuet'), nguoi()); tin = { ok: r.ok, chu: r.ok ? r.tin : r.loi.join(' ') };
    if (r.ok && r.i != null) trang = Math.floor(r.i / TRANG) + 1;
    mo(ma); const o1 = el('kkQuet'); if (o1) o1.focus();
  }
  const ghiChu = (ma, j, v) => C.ghiChuNgoai(ma, j, v);
  const demXong = (ma) => xong(C.demXong(ma, nguoi()), ma, 'Đã đếm xong.');

  // =================== SCR-KHO09-04, 05: CHÊNH LỆCH, DUYỆT ===================
  const lechTen = (d) => C.loaiLech(d).map((k) => `<span class="kg-tt ${k === 'thua' ? 'vang' : 'do'}">${C.TEN_LECH[k]}</span>`).join(' ');
  const sauChot = (d) => (d.sau ? `${d.sau > 0 ? '+' : ''}${so(d.sau)}` : '0');
  function phanLech(p, sua, tatCa) {
    const ds = p.kk.dong.map((d, i) => [d, i]).filter(([d]) => tatCa || C.loaiLech(d).length);
    const n = Math.max(1, Math.ceil(ds.length / TRANG)); trang = Math.min(trang, n);
    const xemGia = K.nguoi(nguoi()).giaVon;
    if (!ds.length) return '<div class="kg-tin">Không có dòng lệch.</div>';
    return bangNho(['Mặt hàng', '#Số chốt', '#Giao dịch sau chốt', '#Số đếm', '#Chênh lệch'].concat(xemGia ? ['#Giá trị'] : [], ['Loại lệch', 'Nguyên nhân và đề xuất', '']), ds.slice((trang - 1) * TRANG, trang * TRANG).map(([d, i]) => {
      const c = C.chenh(d); const l = C.loaiLech(d);
      const gt_ = l.length && sua ? `<input style="width:190px;" aria-label="Nguyên nhân" placeholder="Nguyên nhân" value="${esc(d.nguyenNhan)}" onchange="KhoKKGD.gtrinh('${p.ma}',${i},'nguyenNhan',this.value)"><select style="width:190px;" aria-label="Đề xuất xử lý" onchange="KhoKKGD.gtrinh('${p.ma}',${i},'xuLy',this.value)">${luaChon(l.map((k) => C.XU_LY[k]), d.xuLy, 'Đề xuất xử lý')}</select><input type="file" aria-label="Đính kèm" onchange="KhoKKGD.gtrinh('${p.ma}',${i},'tep',this.files[0]?this.files[0].name:'')">${d.tep ? `<div class="kg-goi">${esc(d.tep)}</div>` : ''}` : l.length ? `${esc(d.nguyenNhan || '-')}<div class="kg-goi">${esc(d.xuLy || '')}${d.tep ? ` - ${esc(d.tep)}` : ''}</div>` : '-';
      const nThieu = C.soThieuMa(d); const dsThieu = nThieu ? C.maThieu(p, d) : [];
      const oThieu = !nThieu ? '' : sua ? `<textarea style="width:190px;" rows="2" aria-label="Mã bị thiếu" placeholder="Mã hoặc Serial bị thiếu (${so(nThieu)}), cách nhau bằng dấu phẩy" onchange="KhoKKGD.maThieu('${p.ma}',${i},this.value)">${esc(dsThieu.join(', '))}</textarea><div class="kg-goi">Quét đủ các chiếc đếm được thì hệ thống tự tìm mã thiếu.</div>` : `<div class="kg-goi">Mã thiếu: <span class="kg-ma">${esc(dsThieu.join(', ') || '-')}</span></div>`;
      return `<tr><td>${dau(p, d)}${d.cu.length ? `<div class="kg-goi">Số đếm cũ: ${d.cu.map((x) => `${so(x.dem)} (${esc(x.nguoi)})`).join(', ')}</div>` : ''}</td><td class="so">${so(d.chot)}</td><td class="so">${sauChot(d)}</td><td class="so">${so(d.dem)}${d.hong ? `<div class="kg-goi">hỏng ${so(d.hong)}</div>` : ''}</td><td class="so"><b>${c > 0 ? '+' : ''}${so(c)}</b></td>${xemGia ? `<td class="so">${tien(c * C.giaDong(p, d))}</td>` : ''}<td>${lechTen(d) || '<span class="kg-tt luc">Khớp</span>'}</td><td>${gt_}${oThieu}</td><td>${sua ? nut('Đếm lại', `demLai('${p.ma}',${i})`, 'btn-sm') : ''}</td></tr>`;
    })) + trangHtml(n, p.ma);
  }
  const gtrinh = (ma, i, k, v) => { const r = C.giaiTrinh(ma, i, { [k]: v }, nguoi()); if (!r.ok) baoLoi(r.loi); else baoLoiXoa(); };
  const maThieu = (ma, i, v) => { const r = C.ghiMaThieu(ma, i, v, nguoi()); if (!r.ok) baoLoi(r.loi); else baoLoiXoa(); };
  const demLai = (ma, i) => xong(C.demLai(ma, i, nguoi()), ma, 'Đã mở đếm lại dòng này.');

  // =================== SCR-KHO09-06: ĐỐI SOÁT QUYỀN LỢI SỐ ===================
  function phanSo(p) {
    const sua = C.duocDem(p, nguoi()); const n = Math.max(1, Math.ceil(p.kk.dong.length / TRANG)); trang = Math.min(trang, n);
    return `${sua ? `<div class="kg-quet"><div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">${nut('Lấy kết quả từ nhà cung cấp', `layNcc('${p.ma}')`, 'btn-primary')}<label class="kg-nhan" style="margin:0;">hoặc tải file CSV (mã quyền, trạng thái) <input type="file" accept=".csv,.txt" onchange="KhoKKGD.tepNcc('${p.ma}',this)"></label></div></div>` : ''}
      ${muc('So từng quyền')}<div class="kg-goi">Chưa có kết quả thì không coi là lệch. Đợt chỉ đổi Sổ quyền lợi số, không sinh phiếu kho.</div>
      ${bangNho(['Quyền', 'Trên sổ', 'Nhà cung cấp', 'Kết quả', 'Nguyên nhân và đề xuất'], p.kk.dong.map((d, i) => [d, i]).slice((trang - 1) * TRANG, trang * TRANG).map(([d, i]) => `<tr><td>${dau(p, d)}</td><td>${tt(d.soTt)}</td><td>${d.ncc ? tt(d.ncc) : '<span class="kg-goi">Chưa có kết quả</span>'}</td><td>${!d.ncc ? '-' : C.chenh(d) ? '<span class="kg-tt do">Lệch</span>' : '<span class="kg-tt luc">Khớp</span>'}</td><td>${!C.chenh(d) ? '-' : sua ? `<input placeholder="Nguyên nhân" value="${esc(d.nguyenNhan)}" onchange="KhoKKGD.gtrinh('${p.ma}',${i},'nguyenNhan',this.value)"><select onchange="KhoKKGD.gtrinh('${p.ma}',${i},'xuLy',this.value)">${luaChon([C.XU_LY.soQuyen], d.xuLy, 'Đề xuất xử lý')}</select>` : `${esc(d.nguyenNhan)}<div class="kg-goi">${esc(d.xuLy)}</div>`}</td></tr>`))}${trangHtml(n, p.ma)}`;
  }
  const layNcc = (ma) => { const r = C.layNcc(ma, nguoi()); xong(r, ma, r.chua ? `Còn ${so(r.chua)} quyền chưa có kết quả, đợt vẫn mở.` : 'Đã nhận đủ kết quả.'); };
  function tepNcc(ma, input) {
    const f = input.files[0]; if (!f) return; const r = new FileReader();
    r.onload = () => { const bang = {}; String(r.result).split(/\r?\n/).forEach((x) => { const [q, t] = x.split(/[;,]/).map((s) => (s || '').trim().replace(/^"|"$/g, '')); if (q && t) bang[q] = t; }); xong(C.datKetQua(ma, bang, nguoi(), f.name), ma, 'Đã đọc file.'); };
    r.readAsText(f, 'utf-8');
  }

  // =================== SCR-KHO09-07: BIÊN BẢN VÀ LỊCH SỬ ===================
  function mo(ma, giuTrang) {
    const p = K.phieu(ma); if (!p || !p.kk) return;
    if (giuTrang === 1) { trang = 1; tin = null; }
    const k = p.kk; const toi = nguoi(); const sua = C.duocDem(p, toi); const ttp = p.trangThai;
    const b = K.buocDuyet(p); const laDuyet = K.nguoi(toi).vaiTro.some((v) => v.startsWith('Người duyệt')); const dd = b && laDuyet ? C.duocDuyet(p, toi) : null;
    const nutDs = [dong()];
    if (K.coTheHuy(p).ok && K.duocHuy(p, toi).ok) nutDs.push(nut('Hủy đợt', `huy('${ma}')`, 'btn-danger'));
    if (ttp === 'Nháp' && toi === p.nguoiLap) nutDs.push(nut('Bắt đầu đếm, chốt số dư', `chot('${ma}')`, 'btn-primary'));
    if (ttp === 'Đang kiểm kê' && sua && !laSo(p)) nutDs.push(k.demXong ? nut('Gửi duyệt biên bản', `gui('${ma}')`, 'btn-primary') : nut('Đếm xong', `demXong('${ma}')`, 'btn-primary'));
    if (ttp === 'Đang kiểm kê' && sua && laSo(p) && k.demXong) nutDs.push(nut('Gửi duyệt biên bản', `gui('${ma}')`, 'btn-primary'));
    if (ttp === 'Từ chối' && (sua || k.thamGia.includes(toi) || p.nguoiLap === toi)) nutDs.push(nut('Giải trình lại', `lamLai('${ma}')`, 'btn-primary'));
    if (dd && dd.ok) nutDs.push(nut('Từ chối', `tuChoi('${ma}')`, 'btn-danger'), nut(b === 2 ? 'Duyệt cuối' : p.chinhSach.soCap === 2 ? 'Duyệt lần một' : 'Duyệt cả biên bản', `duyet('${ma}')`, 'btn-primary'));
    if (ttp === 'Đã phê duyệt' && (C.duocDem(Object.assign({}, p, { trangThai: 'Đang kiểm kê' }), toi) || laDuyet)) nutDs.push(nut('Ghi sổ lại', `ghiLai('${ma}')`, 'btn-primary'));
    if (!['Nháp', 'Đang kiểm kê'].includes(ttp)) nutDs.push(nut('Xuất file biên bản', `xuat('${ma}')`));
    const khoa = !['Nháp', 'Đang kiểm kê'].includes(ttp);
    let than = (p.loiGhiSo.length ? `<div class="kg-loi"><b>Đã duyệt nhưng chưa ghi sổ được.</b><ul>${p.loiGhiSo.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>` : '')
      + (ttp === 'Từ chối' ? `<div class="kg-loi"><b>Cần làm rõ:</b> ${esc(p.lyDoTuChoi || '')}</div>` : '')
      + (dd && !dd.ok ? `<div class="kg-bao">${esc(dd.loi)}</div>` : '')
      + kv([['Kho', esc(K.tenKho(p.kho))], ['Loại đợt', `${k.loaiDot}${k.lyDo ? `: ${esc(k.lyDo)}` : ''}`], ['Nhóm đối tượng', k.nhom.map((n) => C.NHOM[n]).join(', ')], ['Khu vực', esc(k.khu || 'Cả kho')], ['Người tạo', esc(K.ten(p.nguoiLap))], ['Người tham gia', k.thamGia.map((x) => esc(K.ten(x))).join(', ')], ['Chốt số lúc', ngayGio(k.chotLuc)], ['Người duyệt', p.duyet.map((x) => esc(K.ten(x.nguoi))).join(', ') || '-'], k.chungTu.length && ['Chứng từ điều chỉnh', k.chungTu.map(lkPhieu).join(' '), true]]);
    if (ttp === 'Nháp') than += `<div class="kg-tin">Đợt chưa chốt số. Phạm vi hiện có ${so(k.dong.length)} dòng.</div>`;
    else if (laSo(p)) than += phanSo(p);
    else if (ttp === 'Đang kiểm kê' && !k.demXong) than += phanDem(p);
    else if (ttp === 'Đã hủy' && !k.demXong) than += muc('Dữ liệu đã đếm') + bangNho(['Mặt hàng', '#Số đếm'], k.dong.filter((d) => d.dem !== null).map((d) => `<tr><td>${dau(p, d)}</td><td class="so">${so(d.dem)}</td></tr>`));
    else {
      const l = C.lech(p);
      than += muc(sua ? 'Chênh lệch và giải trình' : khoa ? 'Số chốt, số đếm, giải trình' : 'Chênh lệch')
        + `<div class="kg-goi">Chênh lệch = số đếm - (số chốt + giao dịch đến lúc đếm). ${so(l.length)} dòng lệch${K.nguoi(nguoi()).giaVon || (K.anGiaVoi(nguoi(), p) && K.xemTongDuoc(nguoi(), p)) ? `, giá trị ${tien(C.giaTriLech(p))}` : ''}. Không bù trừ giữa mục đích, kho, SKU hoặc chủ sở hữu.</div>`
        + phanLech(p, ttp === 'Đang kiểm kê' && sua, !l.length || ttp === 'Đã ghi sổ')
        + (k.ngoai.length ? muc('Mã ngoài danh sách') + bangNho(['Mã', 'Tên', 'Trên sổ', 'Ghi chú'], k.ngoai.map((x) => `<tr><td class="kg-ma">${esc(x.ma)}</td><td>${esc(x.ten)}</td><td>${esc(x.soSach)}</td><td>${esc(x.ghiChu || '-')}</td></tr>`)) : '');
    }
    if (b) than += `<div class="kg-tin">${p.chinhSach.soCap === 2 ? `Cần duyệt 2 lần. Lần một: ${esc(K.ten(p.chinhSach.nguoi1))}. Duyệt cuối: ${esc(K.ten(p.chinhSach.nguoiCuoi))}.` : `Do ${esc(K.ten(p.chinhSach.nguoi1))} duyệt.`} Duyệt cả biên bản, không duyệt lẻ từng dòng.</div>`;
    than += muc('Lịch sử') + `<ul class="kg-dong">${p.lichSu.slice().reverse().map((h) => `<li><b>${esc(h.hanhDong)}</b> <span class="phu">- ${esc(h.nguoi)}, ${ngayGio(h.luc)}</span>${h.yKien ? `<div class="phu">${esc(h.yKien)}</div>` : ''}</li>`).join('')}</ul>`;
    const dangCuon = document.querySelector('#kgNen1.mo .kg-than'); const cuon = dangCuon && giuTrang !== 1 ? dangCuon.scrollTop : 0;
    G.mo({ co: 'rong', ben: true, tieuDe: `${p.ma} - ${laSo(p) ? 'Đối soát quyền lợi số' : 'Đợt kiểm kê'}`, phu: tt(ttp), than, chan: nutDs.join('') });
    const moi = document.querySelector('#kgNen1 .kg-than'); if (moi) moi.scrollTop = cuon;
  }
  function xong(r, ma, chu) { if (!r.ok) { baoLoi(r.loi); return; } G.lamMoi(); mo(ma); toast(chu); }
  const chot = (ma) => xong(C.chot(ma, nguoi()), ma, 'Đã chốt số dư.');
  const gui = (ma) => xong(C.guiDuyet(ma, nguoi()), ma, 'Đã gửi duyệt biên bản.');
  const lamLai = (ma) => xong(C.lamLai(ma, nguoi()), ma, 'Đợt trở lại Đang kiểm kê.');
  const ghiLai = (ma) => xong(C.dieuChinh(ma, nguoi()), ma, 'Đã ghi sổ.');
  const duyet = (ma) => { const r = K.duyetPhieu(ma, nguoi()); xong(r, ma, r.cho ? 'Đã duyệt lần một, chờ duyệt cuối.' : K.phieu(ma).trangThai === 'Đã ghi sổ' ? 'Đã duyệt và ghi sổ.' : 'Đã duyệt, chưa ghi sổ được.'); };
  const tuChoi = (ma) => G.hoiLyDo({ tieuDe: `Từ chối ${ma}`, phu: 'Nêu dòng cần làm rõ.', nut: 'Từ chối biên bản', xong: (l) => { const r = K.tuChoi(ma, nguoi(), l); if (r.ok) { G.lamMoi(); mo(ma); toast('Đã từ chối.'); } return r; } });
  const huy = (ma) => G.hoiLyDo({ tieuDe: `Hủy đợt ${ma}`, phu: 'Dữ liệu đã đếm được giữ, tồn không đổi.', nut: 'Hủy đợt', xong: (l) => { const r = K.huy(ma, nguoi(), l); if (r.ok) { G.lamMoi(); mo(ma); toast('Đã hủy đợt.'); } return r; } });
  function xuat(ma) {
    const p = K.phieu(ma); const k = p.kk;
    const d = [['BIÊN BẢN KIỂM KÊ', p.ma], ['Kho', K.tenKho(p.kho)], ['Chốt số lúc', ngayGio(k.chotLuc)], ['Người tham gia', k.thamGia.map(K.ten).join(', ')], [], ['Mã', 'Tên', 'Số chốt', 'Giao dịch sau chốt', 'Số đếm', 'Chênh lệch', 'Nguyên nhân', 'Đề xuất', 'Người đếm']]
      .concat(k.dong.map((x) => [x.quyen || x.ma || x.sku, x.ten, x.quyen ? x.soTt : x.chot, x.sau || 0, x.quyen ? x.ncc || '' : x.dem, C.chenh(x), x.nguyenNhan, x.xuLy, x.nguoiDem ? K.ten(x.nguoiDem) : '']), [[], ['Người lập (ký)', '', 'Người đếm (ký)', '', 'Người duyệt (ký)']]);
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\uFEFF' + d.map((r) => r.map((x) => `"${String(x == null ? '' : x).replace(/"/g, '""')}"`).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' })); a.download = `${ma}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  const moCu = G.moThay; G.moThay = (ma) => { const p = K.phieu(ma); if (p && p.kk) { mo(ma, 1); return true; } return moCu ? moCu(ma) : false; };

  global.KhoKKGD = { man, mo: (ma) => mo(ma, 1), formTao, doiLoai, xemPv, luuTao, doiTrang, dem, quet, ghiChu, demXong, gtrinh, maThieu, chonPrd, demLai, layNcc, tepNcc, chot, gui, lamLai, ghiLai, duyet, tuChoi, huy, xuat };
})(window);
