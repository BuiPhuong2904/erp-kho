/* =====================================================================
   KHO - MÀN TỒN KHO, NHẬP KHO, XUẤT BÁN, QUÀ TẶNG, QUYỀN LỢI SỐ, ĐƠN CỦA SALE
   Dùng chung cho Kho cấp 0, Kho cấp 1 và Sale. Quy tắc nằm ở kho_nhap_xuat.js.
   Mỗi trang gọi hàm vẽ với mã màn và mã kho, ví dụ KhoNXGD.tonKho('s1', kho).
   ===================================================================== */
(function (global) {
  'use strict';
  const K = global.KhoChung; const N = global.KhoNX; const G = global.KhoGD;
  const { esc, tt, mucDich, o, luaChon, gt, toast, baoLoi, lkPhieu } = G; const { so, tien, ngayGio } = K; const CT = N.CT;
  const el = (id) => document.getElementById(id);
  const S = {}; const VE = {}; const BANG = {}; let cd = { nguoi: () => 'NV-0011', trang: {} }; let F = null; const tabCho = {};
  const nguoi = () => cd.nguoi();
  const ngay = (iso) => (iso ? ngayGio(iso).slice(0, 10) : '-');
  const chonMd = Object.keys(K.MUC_DICH).map((k) => [k, K.MUC_DICH[k]]);
  const quyen = (thaoTac, nghiepVu, kho) => K.kiemQuyen(nguoi(), { thaoTac, nghiepVu, kho }).ok;
  const tienVon = (p) => (K.thayTong(nguoi(), p) ? tien(p.giaTri) : '<span class="muted small" title="Giá vốn chỉ hiện với người có quyền xem giá vốn">Không được xem</span>');
  const cheSdt = (s) => { const x = String(s || ''); return x.length > 6 ? x.slice(0, 4) + ' *** ' + x.slice(-3) : x || '-'; };
  const nut = (chu, ham, kieu, them) => `<button type="button" class="btn ${kieu || ''}" ${them || ''} onclick="KhoNXGD.${ham}">${chu}</button>`;
  const dauTrang = (ten, mo, cac) => `<div class="page-header"><div><h1 class="page-title">${ten}</h1>${mo ? `<p class="page-desc">${mo}</p>` : ''}</div><div class="flex">${cac || ''}</div></div>`;
  const chuSoHuu = (c) => `<span class="kg-tt ${c === CT ? 'xam' : 'vang'}">${esc(c)}</span>`;

  const CSS = `
  .nx-the{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px;margin-bottom:16px}
  .nx-the>*{background:#fff;border:1px solid #E2E8F0;border-radius:12px;padding:12px 14px;text-align:left;font:inherit;color:inherit}
  .nx-the button{cursor:pointer}.nx-the button:hover{border-color:#94A3B8}.nx-the button.chon{border-color:#4F46E5;box-shadow:0 0 0 1px #4F46E5}
  .nx-the span{display:block;font-size:12px;color:#64748B}.nx-the b{display:block;font-size:21px;line-height:1.35;font-variant-numeric:tabular-nums}.nx-the small{font-size:11.5px;color:#64748B}
  .nx-so{background:none;border:0;padding:0;font:inherit;font-weight:600;color:#4338CA;cursor:pointer;text-decoration:underline;text-underline-offset:2px;font-variant-numeric:tabular-nums}
  .kg-kv .kg-tt{display:inline-block;width:auto}.nx-goiso td:first-child{min-width:190px}
  .nx-gon .data-table th{white-space:normal;padding-left:8px;padding-right:8px;line-height:1.35}.nx-gon .data-table td{padding-left:8px;padding-right:8px}.nx-gon .kg-tt{white-space:nowrap}.data-table .kg-lk{white-space:nowrap;text-align:left}.kg-bang .kg-lk{white-space:nowrap}
  .nx-hai{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}.nx-cot{display:grid;grid-template-columns:130px 1fr 60px;gap:8px;align-items:center;font-size:12.5px;padding:4px 0}button.nx-cot{width:100%;border:0;background:transparent;font-family:inherit;text-align:left;cursor:pointer;border-radius:8px;color:inherit}button.nx-cot:hover{background:#F1F5F9}
  .nx-cot i{display:block;height:10px;border-radius:5px;background:#6366F1;min-width:2px}.nx-cot b{text-align:right;font-variant-numeric:tabular-nums}
  .nx-form{display:grid;grid-template-columns:minmax(0,1fr) 300px;gap:16px;align-items:start}.nx-form>aside{position:sticky;top:76px}
  .nx-luoi{display:grid;grid-template-columns:repeat(auto-fit,minmax(135px,1fr));gap:10px}.nx-luoi .ca{grid-column:1/-1}.nx-luoi .hai{grid-column:span 2}
  .nx-dong{border:1px solid #E2E8F0;border-radius:12px;padding:12px;margin-bottom:12px}.nx-dong.loi{border-color:#FDA4AF}.nx-dong-dau{display:flex;justify-content:space-between;gap:10px;margin-bottom:10px}
  .nx-dong-loi{color:#BE123C;font-size:12.5px;margin-top:8px}.nx-dong-loi:empty{display:none}
  .nx-tong{display:flex;justify-content:space-between;font-size:13px;padding:5px 0}.nx-tong b{font-variant-numeric:tabular-nums}
  .nx-dk{list-style:none;margin:0;padding:0;font-size:12.5px}.nx-dk li{padding:4px 0 4px 22px;position:relative}.nx-dk li:before{position:absolute;left:0;font-weight:700}.nx-dk .dat:before{content:'✓';color:#047857}.nx-dk .khong:before{content:'✕';color:#BE123C}
  .nx-goi{border:1px solid #E2E8F0;border-radius:10px;margin-top:6px;overflow:hidden}.nx-goi button{display:block;width:100%;text-align:left;border:0;border-top:1px solid #EEF2F7;background:#fff;padding:8px 11px;font:inherit;font-size:13px;cursor:pointer}.nx-goi button:first-child{border-top:0}.nx-goi button:hover{background:#F1F5F9}
  .nx-ds-ma{max-height:210px;overflow:auto;border:1px solid #E2E8F0;border-radius:10px}.nx-nut{display:flex;gap:6px;flex-wrap:wrap}.data-table td .nx-nut{justify-content:flex-end;flex-wrap:nowrap}
  @media (max-width:980px){.nx-form,.nx-hai{grid-template-columns:1fr}.nx-form>aside{position:static}}`;

  function caiDat(x) { cd = Object.assign(cd, x || {}); if (!el('nxCss')) { const s = document.createElement('style'); s.id = 'nxCss'; s.textContent = CSS; document.head.appendChild(s); } }
  const st = (id, mac) => { S[id] = S[id] || Object.assign({ trang: 1, tim: '' }, mac); if (tabCho[id]) { S[id].tab = tabCho[id]; delete tabCho[id]; } return S[id]; };
  // Trang mẹ chọn sẵn tab khi mở từ menu
  const chonTab = (id, t) => { if (S[id] && S[id].tab !== t) S[id] = { tab: t, tim: '', trang: 1, kho: S[id].kho }; tabCho[id] = t; };
  const tabDang = (id) => tabCho[id] || (S[id] || {}).tab;
  function khung(id, ham) { VE[id] = ham; return `<div id="nx-${id}">${ham()}</div>`; }
  const ve = (id) => { const d = el('nx-' + id); if (d) d.innerHTML = VE[id](); if (F && F.man === id) tinhForm(); };
  const bang = (id) => { const d = el('nxb-' + id); if (d) d.innerHTML = BANG[id](); };
  const veLai = () => G.lamMoi();
  function dat(id, k, v) { S[id][k] = v; if (k !== 'trang') S[id].trang = 1; bang(id); }
  function datVe(id, k, v) { S[id][k] = v; S[id].trang = 1; ve(id); }
  function boLoc(id) { const f = S[id]; Object.keys(f).forEach((k) => { if (!['tab', 'form', 'kho', 'goc', 'xemKho'].includes(k)) f[k] = k === 'trang' ? 1 : ''; }); ve(id); }
  function phanTrang(id, ds, co) {
    co = co || 10; const f = S[id]; const n = Math.max(1, Math.ceil(ds.length / co)); f.trang = Math.min(f.trang, n);
    return { hien: ds.slice((f.trang - 1) * co, f.trang * co), thanh: `<div class="pagination-bar"><div>${so(ds.length)} dòng, trang ${f.trang}/${n}</div><div class="pager"><button type="button" class="btn btn-sm" ${f.trang <= 1 ? 'disabled' : ''} onclick="KhoNXGD.dat('${id}','trang',${f.trang - 1})">← Trước</button><button type="button" class="btn btn-sm" ${f.trang >= n ? 'disabled' : ''} onclick="KhoNXGD.dat('${id}','trang',${f.trang + 1})">Sau →</button></div></div>` };
  }
  const lcTim = (id, goi) => o('Tìm', `<input value="${esc(S[id].tim)}" placeholder="${goi}" oninput="KhoNXGD.dat('${id}','tim',this.value)">`);
  const lcChon = (id, nhan, k, ds, dau) => o(nhan, `<select onchange="KhoNXGD.dat('${id}','${k}',this.value)">${luaChon(ds, S[id][k], dau === undefined ? 'Tất cả' : dau)}</select>`);
  const lcNgay = (id, nhan, k) => o(nhan, `<input type="date" value="${esc(S[id][k] || '')}" onchange="KhoNXGD.dat('${id}','${k}',this.value)">`);
  const trongNgay = (f, iso) => { const d = iso ? new Date(iso) : null; return (!f.tu || (d && d >= new Date(f.tu + 'T00:00:00'))) && (!f.den || (d && d <= new Date(f.den + 'T23:59:59'))); };
  const bangHtml = (dau, dong, trong, trang) => (cd.hop && cd.hop()) || (dong.length ? `<div class="table-wrap"><table class="data-table"><thead><tr>${dau.map((x) => (x[0] === '#' ? `<th class="num">${x.slice(1)}</th>` : `<th>${x}</th>`)).join('')}</tr></thead><tbody>${dong.join('')}</tbody></table></div>${trang || ''}` : `<div class="kg-trong">${trong}</div>`);
  const the = (id, k, ds) => `<div class="nx-the">${ds.map(([v, nhan, n, phu]) => (v == null ? (nhan === 'Đã xuất tháng này' && global.goScreen ? `<button type="button" title="Xem lịch sử xuất hàng" onclick="KhoNXGD.xemDaXuat('${id}')"><span>${nhan}</span><b>${n}</b>${phu ? `<small>${phu}</small>` : ''}</button>` : `<div><span>${nhan}</span><b>${n}</b>${phu ? `<small>${phu}</small>` : ''}</div>`) : `<button type="button" class="${S[id][k] === v ? 'chon' : ''}" aria-pressed="${S[id][k] === v}" onclick="KhoNXGD.datVe('${id}','${k}','${S[id][k] === v ? '' : v}')"><span>${nhan}</span><b>${n}</b>${phu ? `<small>${phu}</small>` : ''}</button>`)).join('')}</div>`;
  const tabs = (id, ds) => `<div class="tabs">${ds.map(([k, t, n]) => `<button type="button" class="tab-btn ${S[id].tab === k ? 'active' : ''}" onclick="KhoNXGD.doiTab('${id}','${k}')">${t}${n != null ? ` <span class="tab-count">${so(n)}</span>` : ''}</button>`).join('')}</div>`;
  function doiTab(id, t) { S[id] = { tab: t, tim: '', trang: 1, kho: S[id].kho }; ve(id); if (cd.sauTab) cd.sauTab(); }
  function taiCsv(ten, dong) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\uFEFF' + dong.map((d) => d.map((x) => `"${String(x == null ? '' : x).replace(/"/g, '""')}"`).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' })); a.download = ten; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); }
  const skuTen = (ma, ten) => `<b>${esc(ten || N.tenHang(ma))}</b><div class="small muted">${esc(ma)}</div>`;
  const xongMo = (r, tin) => { if (!r.ok) { baoLoi(r.loi); return false; } veLai(); toast(tin); return true; };
  const dkHtml = (ds) => `<ul class="nx-dk">${ds.map((x) => `<li class="${x.dat ? 'dat' : 'khong'}">${esc(x.noiDung)}</li>`).join('')}</ul>`;
  const lsHtml = (ds) => `<ul class="kg-dong">${ds.slice().reverse().map((h) => `<li><b>${esc(h.viec)}</b> <span class="kg-goi">- ${esc(h.nguoi)}, ${ngayGio(h.luc)}</span>${h.yKien ? `<div>${esc(h.yKien)}</div>` : ''}</li>`).join('')}</ul>`;

  // =================== TỒN KHO ===================
  const locTon = (id, k, v) => { datVe(id, k, v); const d = el('nxb-' + id); if (d) d.scrollIntoView({ block: 'center', behavior: 'smooth' }); };
  const xemDaXuat = (id) => { if (id === 'c1') { global.goScreen('c3', { c3Tab: 'exports' }); return; } global.goScreen('s4'); doiTab('s4', 'ls'); };
  const cap0 = (kho) => !N.cap1(kho);
  const xemKho = (id, k) => { S[id].xemKho = k; S[id].kho = k || S[id].goc; S[id].trang = 1; ve(id); };
  const MAU_TON = { 'Báo hết': 'do', 'Sắp hết': 'vang', 'Bình thường': 'luc', 'Chưa đặt mức': 'xam' };
  const ttTon = (t) => `<span class="kg-tt ${MAU_TON[t]}">${t}</span>`;
  function tonKho(id, kho) { st(id, { md: '', chu: '', nhom: '', tt: '', ngay: '' }); S[id].goc = kho; S[id].kho = cap0(kho) ? S[id].xemKho || kho : kho; if (K.chiNoiBo(nguoi())) S[id].md = 'internal'; BANG[id] = () => bangTon(id); return khung(id, () => veTon(id)); }
  function dsTonLoc(id) {
    const f = S[id]; const ma = f.tim ? K.timMa(f.tim) : null; const q = K.boDau(f.tim); const homNay = new Date().toLocaleDateString('en-CA');
    return (f.ngay && f.ngay < homNay ? N.tonTaiNgay(f.kho, f.ngay) : N.dsTon(f.kho)).filter((r) => (!f.md || r.mucDich === f.md) && (!f.chu || r.chu === f.chu) && (!f.nhom || r.nhom === f.nhom) && (!f.tt || f.ngay || r.tt === f.tt) && (!q || (ma ? r.sku === ma.sku && (!ma.mucDich || r.mucDich === ma.mucDich) : K.boDau(r.sku + ' ' + r.ten).includes(q))));
  }
  // SCR-KHO12-01: dấu lệch đối soát, khối tài sản internal, khối quyền lợi số
  function lechCua(kho, r) {
    const chay = global.KhoTD && global.KhoTD.td().doiSoat[0]; if (!chay) return [];
    return chay.cap.flatMap((c) => c.lech.filter((l) => !l.dong)).filter((l) => { const p = l.khoa.split('|'); if (['1', '2', '3'].includes(p[0])) return l.khoa.slice(2) === `${kho}|${r.khoa}`; if (l.kho !== kho) return false; if (p[0] === '4') return p[2] === r.sku; const m = p[0] === '5' ? K.timMa(p[1]) : null; return !!m && m.sku === r.sku && r.mucDich === 'internal'; });
  }
  const dauLech = (id, r) => (lechCua(S[id].kho, r).length ? ` <button type="button" class="kg-lk" onclick="KhoNXGD.xemLech('${id}','${esc(r.khoa)}')"><span class="kg-tt do">Lệch đối soát</span></button>` : '');
  function xemLech(id, khoa) {
    const r = N.dsTon(S[id].kho).find((y) => y.khoa === khoa); if (!r) return;
    G.mo({ co: 'hep', tieuDe: `${r.ten} - chênh lệch đối soát`, than: `<ul class="kg-dong">${lechCua(S[id].kho, r).map((l) => `<li>${esc(l.moTa)}<div class="phu">${esc(l.nguyenNhan || 'Chưa ghi nguyên nhân')}</div></li>`).join('')}</ul><div class="kg-goi">Ghi nguyên nhân và chạy lại ở màn Đối soát tự động. Chênh lệch không chặn nhập xuất.</div>`, chan: '<button type="button" class="btn" onclick="KhoGD.dong(1)">Đóng</button>' });
  }
  function khoiTaiSan(kho) {
    const T = global.KhoTS; if (!T) return '';
    const ds = N.dsTon(kho).filter((r) => r.mucDich === 'internal' && r.chu === CT); const ts = T.dsTaiSan(kho); const dem = (tt) => N.tong(ts, (x) => x.sl[tt] || 0);
    const ton = N.tong(ds, (r) => r.ton); const ve = N.tong(ds, (r) => r.dangVe); const dung = N.tong(ds, (r) => r.dangDung);
    const o1 = (nhan, n, phu) => `<div><span>${nhan}</span><b>${so(n)}</b>${phu ? `<div class="kg-goi">${phu}</div>` : ''}</div>`;
    return `<div style="margin:12px 16px;"><h3 class="kg-muc">Tài sản nội bộ</h3><div class="kg-kv">${o1('Trong kho', dem(T.KHO))}${o1('Đang sử dụng', dung)}${o1('Đang sửa chữa', dem(T.SUA))}${o1('Tổng tài sản sở hữu', ton + ve + dung, `Tồn internal ${so(ton)} + đang vận chuyển ${so(ve)} + đang sử dụng ${so(dung)}`)}</div><div class="kg-goi">Trong kho và đang sửa chữa đếm theo hồ sơ tài sản, không gồm vật tư tiêu hao.</div></div>`;
  }
  function khoiQuyen(kho) {
    const cot = ['Khả dụng', 'Đã giữ', 'Đang cấp', 'Đã cấp', 'Đã kích hoạt', 'Hết hạn', 'Đã thu hồi', 'Lỗi cấp']; const ds = N.nx().goi; if (!ds.length) return '';
    return `<div class="card"><div class="card-header"><h3 class="card-title">Quyền lợi số</h3></div><div class="card-body"><div class="kg-goi">Đếm riêng theo gói, không cộng vào tổng tồn vật lý.</div><div class="kg-cuon"><table class="kg-bang"><thead><tr><th>Gói</th>${cot.map((c) => `<th class="so">${c}</th>`).join('')}</tr></thead><tbody>${ds.map((g) => { const x = N.soDuGoi(g); return `<tr><td>${skuTen(g.sku, g.ten)}</td>${cot.map((c) => `<td class="so">${so(x[c] || 0)}</td>`).join('')}</tr>`; }).join('')}</tbody></table></div></div></div>`;
  }
  function veTon(id) {
    const f = S[id]; const nb = K.chiNoiBo(nguoi()); const mdXem = chonMd.filter(([k]) => !nb || k === 'internal'); const ds = N.dsTon(f.kho).filter((r) => !nb || r.mucDich === 'internal'); const x = N.daXuatThang(f.kho); const dem = (t) => ds.filter((r) => r.tt === t).length; const chu = [...new Set(ds.map((r) => r.chu))]; const nhom = [...new Set(ds.map((r) => r.nhom))];
    const theoNhom = nhom.map((n) => [n, N.tong(ds.filter((r) => r.nhom === n), (r) => r.ton)]).sort((a, b) => b[1] - a[1]); const lon = Math.max(1, ...theoNhom.map((y) => y[1])); const canh = ds.filter((r) => ['Báo hết', 'Sắp hết'].includes(r.tt));
    return dauTrang('Tồn kho', `${esc(K.tenKho(f.kho))}. Bấm vào một con số để xem hàng nằm ở phiếu nào.`, nut('Làm mới', `lamMoiTon('${id}')`) + nut('Xuất Excel', `xuatTon('${id}')`))
      + the(id, 'md', mdXem.map(([k, t]) => [k, t, so(N.tong(ds.filter((r) => r.mucDich === k), (r) => r.ton)), 'Tồn trong kho']).concat(nb ? [] : [[null, 'Đã xuất tháng này', so(x.nay), x.tyLe == null ? 'Tháng trước chưa xuất' : `${x.tyLe >= 0 ? 'Tăng' : 'Giảm'} ${Math.abs(x.tyLe)}% so với tháng trước (${so(x.cu)})`]]))
      + `<div class="card"><div class="kg-loc">${cap0(f.goc) ? o('Kho', `<select onchange="KhoNXGD.xemKho('${id}',this.value)">${luaChon(K.doc().khos.filter((k) => k.trangThai === 'Đang dùng').map((k) => [k.ma, k.ten]), f.kho)}</select>`) : ''}${lcTim(id, 'SKU, tên hàng, mã vạch, Serial')}${nb ? '' : lcChon(id, 'Mục đích', 'md', chonMd)}${chu.length > 1 ? lcChon(id, 'Chủ sở hữu', 'chu', chu) : ''}${lcChon(id, 'Nhóm hàng', 'nhom', nhom)}${lcChon(id, 'Trạng thái', 'tt', Object.keys(MAU_TON))}${lcNgay(id, 'Xem tồn cuối ngày', 'ngay')}</div><div id="nxb-${id}" class="nx-gon">${bangTon(id)}</div></div>`
      + `<div class="nx-hai"><div class="card"><div class="card-body"><h3 class="kg-muc">Theo trạng thái</h3>${Object.keys(MAU_TON).map((t) => `<button type="button" class="nx-cot" title="Lọc danh sách theo trạng thái này" onclick="KhoNXGD.locTon('${id}','tt','${t}')"><span>${ttTon(t)}</span><i style="width:${dem(t) / Math.max(1, ds.length) * 100}%"></i><b>${dem(t)} dòng</b></button>`).join('')}<h3 class="kg-muc">Tồn theo nhóm hàng</h3>${theoNhom.map(([n, v]) => `<button type="button" class="nx-cot" title="Lọc danh sách theo nhóm này" onclick="KhoNXGD.locTon('${id}','nhom','${esc(n)}')"><span>${esc(n)}</span><i style="width:${v / lon * 100}%"></i><b>${so(v)}</b></button>`).join('')}</div></div>
      <div class="card"><div class="card-body"><h3 class="kg-muc">Cảnh báo tồn</h3>${canh.length ? `<ul class="kg-dong">${canh.map((r) => `<li>${ttTon(r.tt)} <button type="button" class="kg-lk" onclick="KhoNXGD.locTon('${id}','tim','${esc(r.sku)}')"><b>${esc(r.ten)}</b></button> (${esc(K.chuan(K.MUC_DICH[r.mucDich]))})<div class="phu">Khả dụng ${so(r.khaDung)}${r.min != null ? `, mức tối thiểu ${so(r.min)}` : ''}${r.dangVe ? `, đang về ${so(r.dangVe)}` : ''}${r.choHang ? `, đơn đang chờ ${so(r.choHang)}` : ''}</div></li>`).join('')}</ul>` : '<div class="kg-goi">Không có mặt hàng nào dưới mức tối thiểu.</div>'}</div></div></div>` + (cap0(f.goc) && !K.chiNoiBo(nguoi()) ? khoiQuyen(f.kho) : '');
  }
  function bangTon(id) {
    const f = S[id]; const qk = f.ngay && f.ngay < new Date().toLocaleDateString('en-CA'); const ds = dsTonLoc(id); const p = phanTrang(id, ds); const xemGia = !!(K.nguoi(nguoi()) || {}).giaVon && !N.cap1(f.kho);
    const soN = (r, k) => (r[k] ? `<button type="button" class="nx-so" aria-label="Xem ${k} của ${esc(r.sku)}" onclick="KhoNXGD.moTon('${id}','${esc(r.khoa)}','${k}')">${so(r[k])}</button>` : '0');
    const nhieuChu = N.dsTon(f.kho).some((r) => r.chu !== CT);
    const kts = f.md === 'internal' && !qk ? khoiTaiSan(f.kho) : '';
    if (qk) return `<div class="kg-tin" style="margin:12px 16px;">Tồn cuối ngày ${ngay(f.ngay + 'T12:00:00')}, tính theo ngày ghi sổ. Số đang giữ, khả dụng và trạng thái chỉ xem được ở thời điểm hiện tại.</div>` + bangHtml(['Mặt hàng', 'Mục đích', 'Chủ sở hữu', '#Tồn cuối ngày'], p.hien.map((r) => `<tr><td>${skuTen(r.sku, r.ten)}<div class="small muted">Loại: ${esc(r.nhom)}</div></td><td>${mucDich(r.mucDich)}</td><td>${chuSoHuu(r.chu)}</td><td class="num"><b>${so(r.ton)}</b></td></tr>`), 'Không có mặt hàng theo bộ lọc này.', p.thanh);
    return kts + bangHtml(['Mặt hàng', 'Mục đích'].concat(nhieuChu ? ['Chủ sở hữu'] : [], ['#Tồn', '#Đang giữ', '#Cách ly', '#Khả dụng', '#Đang về', '#Chờ hàng', '#Đang sử dụng', '#Tối thiểu / tối đa'], xemGia ? ['#Giá vốn'] : [], ['Trạng thái']),
      p.hien.map((r) => `<tr><td>${skuTen(r.sku, r.ten)}<div class="small muted">Loại: ${esc(r.nhom)}</div>${dauLech(id, r)}</td><td>${mucDich(r.mucDich)}</td>${nhieuChu ? `<td>${chuSoHuu(r.chu)}</td>` : ''}<td class="num">${soN(r, 'ton')}</td><td class="num">${soN(r, 'giu')}</td><td class="num">${soN(r, 'cachLy')}</td><td class="num"><b>${so(r.khaDung)}</b></td><td class="num">${soN(r, 'dangVe')}</td><td class="num">${r.mucDich === 'sale' ? soN(r, 'choHang') : '-'}</td><td class="num">${r.mucDich === 'internal' ? soN(r, 'dangDung') : '-'}</td><td class="num">${r.min == null ? '-' : `${so(r.min)} / ${so(r.max)}`}</td>${xemGia ? `<td class="num">${tien(r.giaVon)}</td>` : ''}<td>${ttTon(r.tt)}</td></tr>`), 'Không tìm thấy mặt hàng. Thử bỏ bớt bộ lọc.', p.thanh);
  }
  function lamMoiTon(id) { ve(id); toast('Đã tải lại số tồn.'); }
  function xuatTon(id) { taiCsv('ton_kho.csv', [['SKU', 'Tên hàng', 'Loại sản phẩm', 'Mục đích', 'Chủ sở hữu', 'Tồn', 'Đang giữ', 'Cách ly', 'Khả dụng', 'Đang về', 'Chờ hàng', 'Trạng thái']].concat(dsTonLoc(id).map((r) => (S[id].ngay ? [r.sku, r.ten, r.nhom, K.MUC_DICH[r.mucDich], r.chu, r.ton] : [r.sku, r.ten, r.nhom, K.MUC_DICH[r.mucDich], r.chu, r.ton, r.giu, r.cachLy, r.khaDung, r.dangVe, r.choHang, r.tt])))); }
  const TEN_SO = { ton: 'Tồn trong kho', giu: 'Đang giữ', cachLy: 'Cách ly', dangVe: 'Đang về', choHang: 'Chờ hàng', dangDung: 'Đang sử dụng' };
  let xt = null;
  function moTon(id, khoa, loai) { xt = { kho: S[id].kho, khoa, loai, trangSo: 1, trangMa: 1, tim: '' }; veXemTon(); }
  function datXt(k, v) { xt[k] = v; veXemTon(); }
  const nutTrang = (k, t, n) => (n > 1 ? `<div class="nx-nut" style="margin-top:8px;align-items:center;"><button type="button" class="btn btn-sm" ${t <= 1 ? 'disabled' : ''} onclick="KhoNXGD.datXt('${k}',${t - 1})">← Trước</button><span class="kg-goi">Trang ${t}/${n}</span><button type="button" class="btn btn-sm" ${t >= n ? 'disabled' : ''} onclick="KhoNXGD.datXt('${k}',${t + 1})">Sau →</button></div>` : '');
  const lkCt = (ma) => (N.don(ma) ? `<button type="button" class="kg-lk kg-ma" onclick="KhoNXGD.moDon('${esc(ma)}')">${esc(ma)}</button>` : lkPhieu(ma));
  function veXemTon() {
    const r = N.dsTon(xt.kho).find((y) => y.khoa === xt.khoa); if (!r) return; const cac = Object.keys(TEN_SO).filter((k) => k === xt.loai || r[k]); let than;
    if (xt.loai === 'ton') {
      const sk = N.soKho(r); const dau = sk[sk.length - 1]; const ps = sk.slice(0, -1); const nSo = Math.max(1, Math.ceil(ps.length / 8)); const ma = N.laChiec(r.sku) ? N.maTrongKho(r) : []; const nMa = Math.max(1, Math.ceil(ma.length / 20));
      than = `<h4 class="kg-muc">Sổ kho</h4><div class="kg-cuon"><table class="kg-bang"><thead><tr><th>Ngày</th><th>Chứng từ</th><th>Loại</th><th class="so">Tăng, giảm</th><th class="so">Còn lại</th></tr></thead><tbody>${ps.slice((xt.trangSo - 1) * 8, xt.trangSo * 8).map((x) => `<tr><td>${ngayGio(x.luc)}</td><td>${lkCt(x.ct)}</td><td>${esc(x.loai)}<div class="kg-goi">${esc(x.noiDung)}</div></td><td class="so"><b>${x.sl > 0 ? '+' : ''}${so(x.sl)}</b></td><td class="so">${so(x.con)}</td></tr>`).join('')}${xt.trangSo === nSo ? `<tr><td colspan="4">Số dư đầu</td><td class="so">${so(dau.con)}</td></tr>` : ''}</tbody></table></div>${nutTrang('trangSo', xt.trangSo, nSo)}
        ${N.laChiec(r.sku) ? `<h4 class="kg-muc">Từng chiếc trong kho: ${so(ma.length)}</h4><div class="kg-cuon"><table class="kg-bang"><thead><tr><th>Mã</th><th>Serial</th><th>Trạng thái</th></tr></thead><tbody>${ma.slice((xt.trangMa - 1) * 20, xt.trangMa * 20).map((m) => `<tr><td class="kg-ma">${esc(m.ma)}</td><td>${esc(m.serial || '-')}</td><td>${tt(m.trangThai)}</td></tr>`).join('')}</tbody></table></div>${nutTrang('trangMa', xt.trangMa, nMa)}` : ''}`;
    } else {
      const ds = N.chiTietSo(r, xt.loai); const n = Math.max(1, Math.ceil(ds.length / 15));
      than = `<h4 class="kg-muc">${TEN_SO[xt.loai]}: ${so(r[xt.loai])}</h4><div class="kg-cuon"><table class="kg-bang"><thead><tr><th>${xt.loai === 'dangDung' ? 'Mã tài sản' : xt.loai === 'cachLy' ? 'Mã, chứng từ' : 'Chứng từ'}</th><th>${xt.loai === 'dangDung' ? 'Người giữ' : 'Bên liên quan'}</th><th>Ngày</th><th>Trạng thái</th><th class="so">Số lượng</th></tr></thead><tbody>${ds.slice((xt.trangSo - 1) * 15, xt.trangSo * 15).map((x) => `<tr><td>${lkCt(x.ct)}<div class="kg-goi">${esc(x.kieu)}</div></td><td>${esc(x.ben || '-')}</td><td>${ngay(x.luc)}</td><td>${tt(x.tt)}</td><td class="so"><b>${so(x.sl)}</b></td></tr>`).join('')}</tbody></table></div>${nutTrang('trangSo', xt.trangSo, n)}`;
    }
    G.mo({ ben: true, tieuDe: r.ten, phu: `${esc(r.sku)} ${mucDich(r.mucDich)} ${chuSoHuu(r.chu)}`, than: `<div class="nx-the" style="margin-bottom:12px;">${cac.map((k) => `<button type="button" class="${xt.loai === k ? 'chon' : ''}" onclick="KhoNXGD.moTonLoai('${k}')"><span>${TEN_SO[k]}</span><b>${so(r[k])}</b></button>`).join('')}<div><span>Khả dụng</span><b>${so(r.khaDung)}</b><small>Tồn trừ đang giữ và cách ly</small></div></div>${than}` });
  }
  function moTonLoai(k) { xt.loai = k; xt.trangSo = 1; veXemTon(); }

  // =================== NHẬP KHO ===================
  function nhapKho(id, kho) { st(id, { tu: '', den: '', tt: '', sku: '', md: '', loai: '', khoLoc: '' }); S[id].kho = kho; BANG[id] = () => bangNhap(id); return khung(id, () => (F && F.man === id ? veForm() : veNhap(id))); }
  // Kho cấp 0 xem được mọi kho cấp 0, kho cấp 1 chỉ xem kho mình
  const khoXem = (kho) => (N.cap1(kho) ? [kho] : K.doc().khos.filter((k) => k.cap === 0).map((k) => k.ma));
  const phieuNhap = (kho) => K.doc().phieu.filter((p) => /^nhap/.test(p.loai) && khoXem(kho).includes(p.kho) && (!K.chiNoiBo(nguoi()) || K.laNoiBo(p)));
  function veNhap(id) {
    const f = S[id]; const ds = phieuNhap(f.kho); const dem = (t) => so(ds.filter((p) => p.trangThai === t).length); const c1 = N.cap1(f.kho); const bat = K.doc().quyenKhoCap1[f.kho] || {}; const lap = quyen('lap', 'nhap', f.kho); const chiHoan = c1 && !bat.gift && !bat.internal;
    return dauTrang(c1 ? 'Nhập kho hàng riêng' : 'Nhập kho', c1 ? `Chủ sở hữu là ${esc(N.chuRieng(f.kho))}. Hàng do kho cấp 0 cấp và hàng ký gửi nhận ở mục Yêu cầu cấp hàng, không lập phiếu nhập.` : '', lap ? (c1 || K.chiNoiBo(nguoi()) ? '' : nut('Tiếp nhận quyền phần mềm', `moForm('${id}','nhapQuyen')`)) + nut(chiHoan ? 'Tạo phiếu nhập hoàn' : 'Tạo phiếu nhập kho', `moForm('${id}','${chiHoan ? 'nhapHoan' : 'nhapMua'}')`, 'btn-primary') : '')
      + (c1 && (!bat.gift || !bat.internal) ? `<div class="kg-tin">${bat.gift || bat.internal ? `Kho này đang được tự nhập ${bat.gift ? 'quà tặng' : 'tài sản nội bộ'}. Cần thêm mục đích khác thì đề nghị Quản trị bật quyền.` : 'Kho này chỉ lập được phiếu nhập hoàn. Muốn tự nhập quà tặng hoặc tài sản nội bộ thì đề nghị Quản trị bật quyền.'}</div>` : '')
      + the(id, 'tt', ['Bản nháp', 'Chờ duyệt', 'Đã xác nhận', 'Từ chối', 'Đã ghi sổ'].map((t) => [t, t === 'Đã xác nhận' ? 'Chờ duyệt cuối' : t, dem(t)]))
      + `<div class="card"><div class="kg-loc">${lcTim(id, 'Mã phiếu, SKU, Serial, mã vạch')}${lcChon(id, 'Kho', 'khoLoc', khoXem(f.kho).map((k) => [k, K.tenKho(k)]))}${lcNgay(id, 'Từ ngày', 'tu')}${lcNgay(id, 'Đến ngày', 'den')}${lcChon(id, 'Trạng thái', 'tt', K.TT_PHIEU)}${lcChon(id, 'Nguồn nhập', 'loai', ['nhapMua', 'nhapTang', 'nhapHoan', 'nhapQuyen'].filter((l) => !K.chiNoiBo(nguoi()) || l === 'nhapMua' || l === 'nhapTang').map((l) => [l, K.tenLoai(l)]))}${lcChon(id, 'Mặt hàng', 'sku', K.doc().skus.map((s) => [s.sku, s.name]))}${K.chiNoiBo(nguoi()) ? '' : lcChon(id, 'Mục đích', 'md', chonMd)}</div><div id="nxb-${id}">${bangNhap(id)}</div></div>`;
  }
  function bangNhap(id) {
    const f = S[id]; const q = K.boDau(f.tim); const m = f.tim ? K.timMa(f.tim) : null;
    const ds = phieuNhap(f.kho).filter((p) => (!f.khoLoc || p.kho === f.khoLoc) && (!f.tt || p.trangThai === f.tt) && (!f.loai || p.loai === f.loai) && (!f.sku || p.dong.some((d) => d.sku === f.sku)) && (!f.md || (p.loai !== 'nhapQuyen' && p.dong.some((d) => (d.mucDich || p.mucDich) === f.md))) && trongNgay(f, p.ngayLap)
      && (!q || K.boDau([p.ma, p.nguon, p.chungTuNguon].concat(p.dong.map((d) => d.sku + ' ' + d.ten)).join(' ')).includes(q) || (m && p.dong.some((d) => K.maCuaDong(d).includes(m.ma))))).sort((a, b) => String(b.ngayLap).localeCompare(String(a.ngayLap)));
    const p = phanTrang(id, ds);
    return bangHtml(['Mã phiếu', 'Kho nhận', 'Nguồn nhập', 'Phân bổ', '#Số lượng', '#Tổng tiền', 'Người lập', 'Trạng thái', ''], p.hien.map((x) => {
      const pb = {}; if (x.loai !== 'nhapQuyen') x.dong.forEach((d) => { const k = d.mucDich || x.mucDich; pb[k] = (pb[k] || 0) + Math.abs(d.sl); });
      return `<tr><td>${lkPhieu(x.ma)}<div class="small muted">${ngay(x.ngayLap)}</div></td><td>${esc(K.tenKho(x.kho))}</td><td>${esc(K.tenLoai(x.loai))}<div class="small muted">${esc(x.nguon || '-')}${x.chungTuNguon ? ', ' + esc(x.chungTuNguon) : ''}</div></td><td>${Object.keys(pb).map((k, _, a) => `<div style="white-space:nowrap;">${mucDich(k)}${a.length > 1 ? ' ' + so(pb[k]) : ''}</div>`).join('') || 'Sổ quyền lợi số'}</td><td class="num">${so(N.tong(x.dong, (d) => Math.abs(d.sl)))}</td><td class="num" style="white-space:nowrap;">${tienVon(x)}</td><td>${esc(K.ten(x.nguoiLap))}</td><td>${tt(x.trangThai)}</td><td><div class="nx-nut">${x.trangThai === 'Bản nháp' && x.nguoiLap === nguoi() ? `<button type="button" class="btn btn-sm btn-primary" onclick="KhoNXGD.moForm('${id}','','${x.ma}')">Sửa</button>` : ''}<button type="button" class="btn btn-sm" onclick="KhoGD.moPhieu('${x.ma}')">Xem</button></div></td></tr>`;
    }), 'Không có phiếu nhập theo bộ lọc này.', p.thanh);
  }
  function moForm(id, loai, ma, them) {
    if (ma) { F = N.formCua(K.phieu(ma)); F.lyDoTuChoi = K.phieu(ma).lyDoTuChoi || ''; } else F = Object.assign({ loai, kho: S[id].kho, ncc: '', chungTu: '', file: '', goc: '', ghiChu: '', dong: loai === 'nhapQuyen' ? [N.dongTrong('')] : [], maMoi: [] }, them || {});
    if (F.goc && !F.dong.length) F.dong = N.dongHoan(F.goc);
    F.maMoi = F.maMoi || []; F.man = id; F.tim = ''; G.dong(1); if (cd.trang.nhap) cd.trang.nhap(); ve(id); global.scrollTo(0, 0);
  }
  function dongForm() { const id = F.man; F.maMoi.forEach((m) => { const v = K.timMa(m); if (v && !v.phieuNhap) v.hieuLuc = 'Đã hủy'; }); F = null; K.luu(); ve(id); }
  const tepO = () => `<div class="kg-o"><label for="nxTep">File chứng từ${F.loai === 'nhapTang' ? '<span class="batbuoc">*</span>' : ''}</label><input type="file" id="nxTep" accept=".pdf,.png,.jpg,.jpeg" onchange="KhoNXGD.ff('file',this.files[0]?this.files[0].name:'')"><div class="kg-goi" id="nxTepTen">${F.file ? `Đã đính kèm: ${esc(F.file)}` : `Tệp PDF hoặc ảnh. <button type="button" class="kg-lk" onclick="KhoNXGD.ff('file','chung-tu-mau.pdf')">Dùng tệp mẫu</button>`}</div></div>`;
  function veForm() {
    const hoan = F.loai === 'nhapHoan'; const pm = F.loai === 'nhapQuyen'; const c1 = N.cap1(F.kho); const ncc = K.doc().nhaCungCap.filter((x) => x.trangThai === 'Đang dùng' || x.ten === F.ncc).map((x) => x.ten);
    const goc = hoan ? K.doc().phieu.filter((p) => ['xuatBan', 'xuatQua'].includes(p.loai) && p.trangThai === 'Đã ghi sổ' && p.kho === F.kho && (p.ma === F.goc || N.dongHoan(p.ma, F.ma).length)) : [];
    return dauTrang(`${F.ma ? 'Sửa phiếu ' + esc(F.ma) : pm ? 'Tiếp nhận quyền phần mềm' : 'Tạo phiếu nhập kho'}`, pm ? 'Số quyền ghi vào Sổ quyền lợi số, không cộng tồn kho và không in tem.' : '', nut('Quay lại danh sách', 'dongForm()'))
      + (F.lyDoTuChoi ? `<div class="kg-bao"><b>Lý do bị từ chối:</b> ${esc(F.lyDoTuChoi)}</div>` : '')
      + `<div class="nx-form"><div><div class="card"><div class="card-body"><h3 class="kg-muc">Thông tin chung</h3><div class="kg-luoi">
        ${o('Kho nhận', `<select disabled>${luaChon([[F.kho, K.tenKho(F.kho)]], F.kho)}</select>`, true)}${pm ? o('Nguồn nhập', '<input value="Mua mới" disabled>', true) : o('Nguồn nhập', `<select onchange="KhoNXGD.doiNguon(this.value)" ${F.suCo ? 'disabled' : ''}>${luaChon(Object.keys(N.NGUON_NHAP).filter((k) => !(k === 'nhapHoan' && K.chiNoiBo(nguoi()))).filter((k) => k === 'nhapHoan' || !c1 || (K.doc().quyenKhoCap1[F.kho] || {}).gift || (K.doc().quyenKhoCap1[F.kho] || {}).internal).map((k) => [k, N.NGUON_NHAP[k]]), F.loai)}</select>`, true)}
        ${hoan ? o('Phiếu xuất gốc', `<select onchange="KhoNXGD.chonGoc(this.value)">${luaChon(goc.map((p) => [p.ma, `${p.ma} - ${p.dich} (${ngay(p.ngayGhiSo)})`]), F.goc, 'Chọn phiếu xuất gốc')}</select>`, true, 'ca') : `
        ${F.loai === 'nhapTang' ? o('Đơn vị tặng, tài trợ', `<input value="${esc(F.ncc)}" oninput="KhoNXGD.ff('ncc',this.value)" list="nxNcc"><datalist id="nxNcc">${ncc.map((x) => `<option value="${esc(x)}">`).join('')}</datalist>`, true) : o('Nhà cung cấp', `<select onchange="KhoNXGD.ff('ncc',this.value)">${luaChon(ncc, F.ncc, 'Chọn nhà cung cấp')}</select>`, pm)}
        ${o('Số ' + K.chuan(N.TEN_CT[F.loai]), `<input value="${esc(F.chungTu)}" oninput="KhoNXGD.ff('chungTu',this.value)">`, true)}${tepO()}`}
        ${o('Ngày nhập, người lập', `<input disabled value="${ngay(new Date().toISOString())}, ${esc(K.ten(nguoi()))}">`)}${c1 ? o('Chủ sở hữu', `<input disabled value="${esc(N.chuRieng(F.kho))}">`) : ''}${o('Ghi chú', `<input value="${esc(F.ghiChu)}" oninput="KhoNXGD.ff('ghiChu',this.value)">`)}</div></div></div>
      ${hoan ? '' : `<div class="card"><div class="card-body"><h3 class="kg-muc">Chọn hàng</h3>${pm ? nut('Thêm gói', "themDong('')") : `<div class="kg-quet-o"><input id="nxTimHang" autocomplete="off" aria-label="Quét mã hoặc tìm hàng" placeholder="Tên hàng, SKU hoặc mã vạch" oninput="KhoNXGD.goiHang(this.value)" onkeydown="if(event.key==='Enter'){event.preventDefault();KhoNXGD.quetHang(this.value);}">${nut('Thêm', "quetHang(document.getElementById('nxTimHang').value)", 'btn-primary')}${nut('Nhập từ Excel', 'moExcel()')}</div><div id="nxGoiHang" aria-live="polite"></div><select class="nx-chon-hang" style="margin-top:8px;width:100%;" aria-label="Chọn hàng từ danh sách" onchange="if(this.value)KhoNXGD.chonHang(this.value)">${luaChon(K.doc().skus.filter((s) => s.banChat === 'Vật lý' && s.status !== 'Ngừng dùng').map((s) => [s.sku, `${s.name} (${s.sku})`]), '', 'Hoặc chọn hàng từ danh sách')}</select>`}</div></div>`}
      <div id="nxDong">${hoan ? veDongHoan() : F.dong.map((r, i) => veDong(r, i)).join('') || '<div class="card"><div class="kg-trong">Chưa có dòng hàng.</div></div>'}</div></div>
      <aside class="card"><div class="card-body" id="nxTong">${veTong()}</div></aside></div>`;
  }
  const soO = (i, k, nhan, v, them) => `<div class="kg-o"><label for="nxD${i}${k}">${nhan}</label><input type="number" min="0" step="1" id="nxD${i}${k}" value="${esc(v)}" ${them || ''} oninput="KhoNXGD.fd(${i},'${k}',this.value)"></div>`;
  function veDong(r, i) {
    const s = K.sku(r.sku) || {}; const pm = F.loai === 'nhapQuyen'; const chiec = !pm && N.laChiec(r.sku); const g = pm ? N.goi(r.sku) : null; const bat = K.doc().quyenKhoCap1[F.kho] || {}; const khoa = (k) => (K.chiNoiBo(nguoi()) ? (k === 'internal' ? '' : 'disabled title="Hành chính chỉ nhập tài sản nội bộ"') : !N.cap1(F.kho) ? '' : k === 'sale' ? 'disabled title="Kho đại lý không tự nhập hàng bán"' : !bat[k] ? 'disabled title="Kho chưa được bật quyền này"' : '');
    const prd = !pm && !chiec ? K.doc().maVach.filter((m) => m.sku === r.sku && m.loai === 'PRD' && ['Đang hiệu lực', 'Dự kiến'].includes(m.hieuLuc)) : [];
    return `<div class="nx-dong card" id="nxD${i}"><div class="nx-dong-dau"><div>${pm ? `<select aria-label="Gói phần mềm" class="select" onchange="KhoNXGD.fd(${i},'sku',this.value,true)">${luaChon(N.nx().goi.filter((x) => x.kieu !== 'Tự cấp').map((x) => [x.sku, x.ten]), r.sku, 'Chọn gói')}</select>` : `<b>${i + 1}. ${esc(s.name || r.sku)}</b> <span class="kg-goi">${esc(r.sku)}, ${esc(s.uom || '')}</span> ${s.status === 'Chưa hiệu lực' ? tt('Chưa hiệu lực') : ''}`}</div><button type="button" class="kg-lk" onclick="KhoNXGD.boDong(${i})">Bỏ dòng</button></div>
      <div class="nx-luoi">${soO(i, 'slCt', pm ? 'Số quyền theo chứng từ' : 'Theo chứng từ', r.slCt)}${soO(i, 'sl', pm ? 'Số quyền thực nhận' : 'Thực nhập', r.sl)}<div class="kg-o hai"><label for="nxD${i}lyDo">Lý do nhận thiếu</label><input id="nxD${i}lyDo" value="${esc(r.lyDoThieu)}" ${r.sl < r.slCt ? '' : 'disabled'} oninput="KhoNXGD.fd(${i},'lyDoThieu',this.value)"></div>
      ${soO(i, 'gia', F.loai === 'nhapTang' ? 'Giá trị mỗi chiếc' : 'Đơn giá có thuế', r.gia)}<div class="kg-o"><label for="nxD${i}vat">Thuế suất</label><select id="nxD${i}vat" onchange="KhoNXGD.fd(${i},'vat',this.value)">${luaChon([[0, '0%'], [5, '5%'], [8, '8%'], [10, '10%']], r.vat)}</select></div>
      ${pm ? `<div class="kg-o"><label>Thời hạn mỗi gói</label><input disabled value="${g ? g.thoiHan + ' tháng' : '-'}"></div><div class="kg-o hai"><label for="nxLic${i}">Danh sách license nếu có</label><input type="file" id="nxLic${i}" onchange="KhoNXGD.fd(${i},'license',this.files[0]?this.files[0].name:'')"><div class="kg-goi">${r.license ? 'Đã nhận ' + esc(r.license) + '. ' : ''}Nội dung license không hiện trên màn hình.</div></div>` : `<div class="kg-o"><label for="nxD${i}bh">Hạn bảo hành</label><input type="date" id="nxD${i}bh" value="${esc(r.bh)}" onchange="KhoNXGD.fd(${i},'bh',this.value)"></div>`}<div class="kg-o"><label>Thành tiền</label><div id="nxD${i}tien" style="padding:8px 0;font-weight:700;">${tien(N.thanhTien(r))}</div></div></div>
      ${pm ? '' : `<div class="kg-nhan" style="margin-top:10px;">Phân bổ mục đích <span id="nxD${i}pb"></span></div><div class="nx-luoi">${chonMd.map(([k, t]) => soO(i, 'pb.' + k, t, r.pb[k], khoa(k))).join('')}</div>
      ${chiec ? `<div class="kg-o" style="margin-top:10px;"><label for="nxD${i}serial">Serial, mỗi dòng một mã${s.needSerial ? '' : ' (không bắt buộc)'} <span id="nxD${i}dem"></span></label><textarea id="nxD${i}serial" oninput="KhoNXGD.fd(${i},'serial',this.value)">${esc(r.serial.join('\n'))}</textarea><div class="kg-goi">Quét liên tục vào ô này. <button type="button" class="kg-lk" onclick="KhoNXGD.serialMau(${i})">Điền Serial mẫu</button>. ${r.dsMa.length ? `Mã dự kiến: ${esc(r.dsMa[0])}${r.dsMa.length > 1 ? ` và ${so(r.dsMa.length - 1)} mã khác` : ''}, giữ nguyên khi gửi lại.` : 'Mã từng chiếc được sinh khi gửi phiếu và có hiệu lực khi ghi sổ.'}</div></div>` : `<div class="kg-goi" style="margin-top:8px;">Mã vạch: ${prd.length ? prd.map((m) => `<span class="kg-ma">${esc(m.ma)}</span>${m.hieuLuc === 'Dự kiến' ? ' (dự kiến)' : ''}`).join(', ') : 'chưa có, hệ thống sinh mã nội bộ khi gửi phiếu'}</div>`}`}
      <div class="nx-dong-loi" id="nxD${i}loi"></div></div>`;
  }
  function veDongHoan() {
    if (!F.goc) return '<div class="card"><div class="kg-trong">Chọn phiếu xuất gốc để lấy danh sách hàng. Giá vốn và thuế suất lấy theo phiếu gốc, không nhập lại.</div></div>';
    return F.dong.map((r, i) => `<div class="nx-dong card" id="nxD${i}"><div class="nx-dong-dau"><div><b>${i + 1}. ${esc(N.tenHang(r.sku))}</b> <span class="kg-goi">${esc(r.sku)}</span> ${mucDich(r.mucDich)} ${chuSoHuu(r.chu)}</div><span class="kg-goi">Phiếu gốc ${so(r.slGoc)}, còn hoàn được ${so(r.con)}</span></div>
      ${r.ma.length ? `<div class="nx-ds-ma"><table class="kg-bang"><thead><tr><th>Mã</th><th>Serial</th><th>Kết quả kiểm tra</th></tr></thead><tbody>${r.ma.map((m) => `<tr><td class="kg-ma">${esc(m)}</td><td>${esc((K.timMa(m) || {}).serial || '-')}</td><td class="kg-o"><select aria-label="Kết quả của ${esc(m)}" onchange="KhoNXGD.hoanMa(${i},'${esc(m)}',this.value)">${luaChon([['', 'Không trả'], ['dat', 'Đạt'], ['khongDat', 'Không đạt']], (r.maDat || []).includes(m) ? 'dat' : (r.maKhong || []).includes(m) ? 'khongDat' : '')}</select></td></tr>`).join('')}</tbody></table></div>` : `<div class="nx-luoi">${soO(i, 'dat', 'Số lượng đạt', r.dat)}${soO(i, 'khongDat', 'Số lượng không đạt', r.khongDat)}</div>`}
      <div class="kg-goi" style="margin-top:8px;">Hàng đạt trở lại ${K.chuan(K.MUC_DICH[r.mucDich])}. Hàng không đạt vào cách ly, chưa dùng được.</div><div class="nx-dong-loi" id="nxD${i}loi"></div></div>`).join('');
  }
  function veTong() {
    const l = N.kiemNhap(F, nguoi()); const dk = N.dieuKienTuGhi(F, nguoi()); const chung = l.filter((x) => !x.dong);
    return `<h3 class="kg-muc">Tổng phiếu</h3><div class="nx-tong"><span>Số lượng</span><b>${so(N.slNhap(F))}</b></div><div class="nx-tong"><span>Tổng tiền</span><b>${tien(N.giaTriNhap(F))}</b></div>
      <h3 class="kg-muc">${!F.dong.length ? 'Điều kiện ghi sổ ngay' : dk.ok ? 'Phiếu sẽ được ghi sổ ngay' : 'Phiếu sẽ phải duyệt'}</h3><div class="kg-goi" style="margin-bottom:6px;">Đạt hết các điều kiện thì ghi sổ ngay, còn một điều kiện chưa đạt thì phải duyệt.</div>${dkHtml(dk.ds)}
      ${l.length ? `<div class="kg-bao" style="margin:12px 0 0;"><b>Còn ${l.length} chỗ cần bổ sung</b><ul>${chung.map((x) => `<li>${esc(x.noiDung)}</li>`).join('')}${l.length > chung.length ? `<li>${l.length - chung.length} lỗi ở dòng hàng, xem tại từng dòng.</li>` : ''}</ul></div>` : ''}
      <div style="display:grid;gap:8px;margin-top:14px;">${nut(dk.ok ? 'Xác nhận nhập' : 'Gửi duyệt', 'guiForm(true)', 'btn-primary', l.length ? 'disabled' : '')}${nut('Lưu nháp', 'guiForm(false)')}</div><div class="kg-goi">Lưu nháp chưa sinh mã và chưa đổi tồn.</div>`;
  }
  function tinhForm() {
    if (!F) return; const l = N.kiemNhap(F, nguoi()); el('nxTong').innerHTML = veTong();
    F.dong.forEach((r, i) => {
      const d = el('nxD' + i); if (!d) return; const c = l.filter((x) => x.dong === i + 1); d.classList.toggle('loi', c.length > 0); el(`nxD${i}loi`).textContent = c.map((x) => `${x.cot}: ${x.noiDung}`).join(' ');
      if (F.loai === 'nhapHoan') return; el(`nxD${i}tien`).textContent = tien(N.thanhTien(r)); el(`nxD${i}lyDo`).disabled = !(r.sl < r.slCt);
      const pb = el(`nxD${i}pb`); if (pb) { const t = N.tong(Object.keys(r.pb), (k) => Number(r.pb[k]) || 0); pb.className = 'kg-tt ' + (t === r.sl ? 'luc' : 'do'); pb.textContent = `${so(t)} / ${so(r.sl)}`; } const dem = el(`nxD${i}dem`); if (dem) dem.textContent = `${so(r.serial.filter((x) => x.trim()).length)} / ${so(r.sl)}`;
    });
  }
  function ff(k, v) { F[k] = v; if (k === 'file' && el('nxTepTen')) el('nxTepTen').textContent = v ? 'Đã đính kèm: ' + v : 'Chưa có tệp.'; tinhForm(); }
  function fd(i, k, v, veHet) {
    const r = F.dong[i]; const datSo = (x) => (String(x).trim() === '' ? 0 : Number(x));
    if (k.startsWith('pb.')) { r.pb[k.slice(3)] = datSo(v); r.tuPb = false; } else if (k === 'serial') r.serial = v.split(/[\n,;]+/).map((x) => x.trim()).filter(Boolean); else if (['slCt', 'sl', 'gia', 'vat', 'dat', 'khongDat'].includes(k)) {
      r[k] = datSo(v); const muc = r.pb ? Object.keys(r.pb).filter((x) => r.pb[x] > 0) : [];
      if (k === 'slCt') { r.tuCt = false; if (r.tuSl !== false) { r.sl = r.slCt; el(`nxD${i}sl`).value = r.sl; } } if (k === 'sl') r.tuSl = false;
      if (r.pb && ['sl', 'slCt'].includes(k) && F.loai !== 'nhapQuyen' && muc.length <= 1) { const m = muc[0] || r.mdGoc || mdMacDinh(); r.mdGoc = m; r.pb[m] = r.sl; const x = el(`nxD${i}pb.${m}`); if (x) x.value = r.sl; }
    } else { r[k] = v; if (k === 'sku') r.gia = (N.goi(v) || {}).gia || 0; }
    if (veHet) ve(F.man); tinhForm();
  }
  function veFormLai() { ve(F.man); tinhForm(); }
  function doiNguon(l) { if (l === 'nhapHoan' || F.loai === 'nhapHoan') { F.dong = []; F.goc = ''; } F.loai = l; veFormLai(); }
  function chonGoc(ma) { F.goc = ma; F.dong = ma ? N.dongHoan(ma, F.ma) : []; veFormLai(); }
  function hoanMa(i, m, v) { const r = F.dong[i]; ['maDat', 'maKhong'].forEach((k) => { r[k] = (r[k] || []).filter((x) => x !== m); }); if (v) r[v === 'dat' ? 'maDat' : 'maKhong'].push(m); r.dat = r.maDat.length; r.khongDat = r.maKhong.length; tinhForm(); }
  // Kho đại lý chỉ tự nhập quà hoặc tài sản nội bộ đã được bật quyền
  const mdMacDinh = () => (K.chiNoiBo(nguoi()) ? 'internal' : !N.cap1(F.kho) ? 'sale' : (K.doc().quyenKhoCap1[F.kho] || {}).gift ? 'gift' : 'internal');
  function themDong(sku) { const r = N.dongTrong(sku); if (F.loai !== 'nhapQuyen') r.pb[mdMacDinh()] = 1; if (sku) r.gia = N.giaVon(F.kho, sku) || 0; F.dong.push(r); veFormLai(); return r; }
  function boDong(i) { F.dong.splice(i, 1); veFormLai(); }
  function serialMau(i) { const r = F.dong[i]; const goc = Date.now() % 1000000; r.serial = Array.from({ length: r.sl }, (_x, j) => `SN${r.sku.slice(3)}-${goc}${String(j + 1).padStart(4, '0')}`); el(`nxD${i}serial`).value = r.serial.join('\n'); tinhForm(); }
  function goiHang(v) {
    const q = K.boDau(v); const d = el('nxGoiHang'); if (q.length < 2) { d.innerHTML = ''; return; }
    const ds = K.doc().skus.filter((s) => s.banChat === 'Vật lý' && s.status !== 'Ngừng dùng' && K.boDau(s.sku + ' ' + s.name).includes(q)).slice(0, 6); d.innerHTML = ds.length ? `<div class="nx-goi">${ds.map((s) => `<button type="button" onclick="KhoNXGD.chonHang('${esc(s.sku)}')"><b>${esc(s.name)}</b> ${esc(s.sku)}</button>`).join('')}</div>` : '';
  }
  function chonHang(sku) {
    const cu = F.dong.findIndex((r) => r.sku === sku);
    if (cu >= 0) { const r = F.dong[cu]; if (N.laChiec(sku)) { toast('Mặt hàng đã có trong phiếu. Nhập thêm Serial ở dòng đó.', 'info'); return; } const moi = r.sl + 1; if (moi > r.slCt) r.slCt = moi; const md = Object.keys(r.pb).find((k) => r.pb[k] > 0) || 'sale'; r.sl = moi; r.pb[md] += 1; veFormLai(); toast(`${sku}: ${so(moi)}.`); } else themDong(sku);
    const x = el('nxTimHang'); if (x) x.focus();
  }
  function quetHang(v) {
    const x = String(v || '').trim(); const d = el('nxGoiHang'); if (!x) return; const m = K.timMa(x); const s = K.sku(m && m.loai !== 'ENT' ? m.sku : x.toUpperCase());
    if (m && m.loai === 'UNT' && m.trangThai !== 'Chưa nhập kho') { d.innerHTML = `<div class="kg-loi" style="margin:8px 0 0;">Mã ${esc(x)} đã có trong hệ thống (${esc(K.chuan(m.trangThai))}), không nhập lại. Hàng trả lại thì chọn nguồn Nhập hoàn.</div>`; return; }
    if (s && s.status !== 'Ngừng dùng') { chonHang(s.sku); return; } if (s) { d.innerHTML = `<div class="kg-loi" style="margin:8px 0 0;">${esc(s.sku)} đã ngừng dùng.</div>`; return; }
    const ds = K.doc().skus.filter((y) => y.banChat === 'Vật lý' && y.status !== 'Ngừng dùng' && K.boDau(y.name).includes(K.boDau(x))); if (ds.length === 1) { chonHang(ds[0].sku); return; } if (ds.length) { goiHang(x); return; }
    const laMa = K.loaiMaNsx(x).ok && !/\s/.test(x);
    d.innerHTML = `<div class="kg-bao" style="margin:8px 0 0;">Chưa có hàng với mã hoặc tên "${esc(x)}".<div class="nx-nut" style="margin-top:8px;">${nut('Tạo nhanh SKU', `skuNhanh('${laMa ? esc(x) : ''}')`, 'btn-sm btn-primary')}${laMa ? nut('Gắn mã này vào SKU đã có', `ganVaoSku('${esc(x)}')`, 'btn-sm') : ''}</div></div>`;
  }
  function ganDuKien(sku, ma) { const r = K.ganMaNsx(sku, ma, nguoi()); if (!r.ok) { toast(r.loi, 'error'); return false; } r.ma.hieuLuc = 'Dự kiến'; F.maMoi.push(ma); K.luu(); return true; }
  function skuNhanh(ma) { G.formSku(null, { nhanh: true, xong: (s) => { if (ma && !K.timMa(ma)) ganDuKien(s.sku, ma); chonHang(s.sku); } }); }
  function ganVaoSku(ma) { G.mo({ co: 'hep', tieuDe: 'Gắn mã vào SKU đã có', phu: `Mã ${esc(ma)} có hiệu lực khi phiếu ghi sổ.`, than: o('SKU', `<select id="nxGan">${luaChon(K.doc().skus.filter((s) => s.banChat === 'Vật lý' && s.status === 'Đang dùng').map((s) => [s.sku, `${s.sku} - ${s.name}`]), '', 'Chọn SKU')}</select>`, true), chan: nut('Gắn mã', `xongGan('${esc(ma)}')`, 'btn-primary') }); }
  function xongGan(ma) { const s = gt('nxGan'); if (!s) { baoLoi('Chọn SKU.'); return; } if (ganDuKien(s, ma)) { G.dong(1); chonHang(s); } }
  function guiForm(gui) {
    const r = N.luuNhap(F, nguoi(), gui); if (!r.ok) { toast(r.loi[0], 'error'); tinhForm(); return; }
    G.ganSao(r, F.saoTu); const id = F.man; F = null; veLai(); ve(id); G.moPhieu(r.phieu.ma); toast(!gui ? `Đã lưu nháp ${r.phieu.ma}.` : r.daGhi ? `Đã nhập kho và ghi sổ ${r.phieu.ma}.` : `Đã gửi duyệt ${r.phieu.ma}.`);
  }
  // Nhập bằng Excel
  let xl = null;
  const mauXl = (dung) => [N.COT_EXCEL].concat(dung ? [['SP-MBH01', '', 50, 48, 'Giao thiếu 2 chiếc', 145000, 10, '', 0, 48, 0], ['SP-HSM01', '', 1, 1, '', 18500000, 10, '31/12/2029', 1, 0, 0]] : [['SP-MBH01', '', 50, 48, '', 145000, 10, '', 0, 48, 0], ['SP-KHONGCO', '', 1, 1, '', 100000, 10, '', 1, 0, 0], ['SP-CHUOT', '', 10, 10, '', 190000, 7, '', 5, 4, 0]]).map((d) => d.join('\t')).join('\n');
  function moExcel() { xl = { chu: '', kq: null }; veExcel(); }
  function veExcel() {
    const k = xl.kq; const loiDong = (i) => (k.loi || []).filter((x) => x.dong === i + 1);
    G.mo({ co: 'rong', giu: true, tieuDe: 'Nhập danh sách bằng Excel', phu: `Một file cho một phiếu, tối đa ${so(N.nx().cauHinh.maxDongExcel)} dòng.`, than: `<div class="nx-nut" style="margin-bottom:12px;">${nut('Tải file mẫu', 'taiMauXl()', 'btn-sm')}<label class="btn btn-sm">Chọn tệp .csv<input type="file" accept=".csv,.txt" style="display:none;" onchange="KhoNXGD.docTepXl(this.files[0])"></label>${nut('Dữ liệu mẫu đúng', 'dienXl(true)', 'btn-sm')}${nut('Dữ liệu mẫu có lỗi', 'dienXl(false)', 'btn-sm')}</div>
      ${o('Hoặc dán vùng ô đã chép từ Excel, gồm cả dòng tiêu đề', `<textarea id="nxXl" style="min-height:110px;font-family:ui-monospace,Consolas,monospace;white-space:pre;">${esc(xl.chu)}</textarea>`)}
      ${!k ? '' : k.tep ? `<div class="kg-loi" style="margin:12px 0 0;">${esc(k.tep)}</div>` : `<h4 class="kg-muc">${k.ok ? `Đọc được ${so(k.dong.length)} dòng, không có lỗi` : `Có ${so(k.loi.length)} lỗi. Sửa file rồi kiểm tra lại, chưa dòng nào được đưa vào phiếu.`}</h4><div class="kg-cuon" style="max-height:300px;overflow:auto;"><table class="kg-bang"><thead><tr><th>Dòng</th><th>SKU</th><th class="so">Chứng từ</th><th class="so">Thực nhập</th><th class="so">Đơn giá</th><th>Phân bổ bán / quà / nội bộ</th><th>Kết quả</th></tr></thead><tbody>${k.dong.slice(0, 100).map((r, i) => `<tr><td>${i + 1}</td><td class="kg-ma">${esc(r.sku)}</td><td class="so">${so(r.slCt)}</td><td class="so">${so(r.sl)}</td><td class="so">${tien(r.gia)}</td><td>${so(r.pb.sale)} / ${so(r.pb.gift)} / ${so(r.pb.internal)}</td><td>${loiDong(i).length ? loiDong(i).map((x) => `<div style="color:#BE123C;">${esc(x.cot)}: ${esc(x.noiDung)}</div>`).join('') : 'Đạt'}</td></tr>`).join('')}</tbody></table></div>`}`,
    chan: nut('Đóng', 'dongXl()') + nut('Kiểm tra dữ liệu', 'kiemXl()', k && k.ok ? '' : 'btn-primary') + (k && k.ok ? nut(`Đưa ${so(k.dong.length)} dòng vào phiếu`, 'nhanXl()', 'btn-primary') : '') });
  }
  const dongXl = () => G.dong(1);
  const taiMauXl = () => taiCsv('mau_nhap_kho.csv', [N.COT_EXCEL]);
  function dienXl(d) { xl.chu = mauXl(d); xl.kq = null; veExcel(); }
  function docTepXl(f) { if (!f) return; if (!/\.(csv|txt)$/i.test(f.name)) { baoLoi('Chọn tệp .csv. File Excel thì lưu lại dạng CSV hoặc chép rồi dán vào ô bên dưới.'); return; } const r = new FileReader(); r.onload = () => { xl.chu = String(r.result); kiem2(); }; r.readAsText(f, 'utf-8'); }
  const kiem2 = () => { xl.kq = N.docExcel(xl.chu, F, nguoi()); veExcel(); };
  function kiemXl() { xl.chu = gt('nxXl'); kiem2(); }
  function nhanXl() { F.dong = xl.kq.dong; G.dong(1); veFormLai(); toast(`Đã đưa ${so(F.dong.length)} dòng vào phiếu.`); }

  // =================== PHẦN THÊM TRONG CHI TIẾT PHIẾU ===================
  function phanPhieu(p) {
    const toi = nguoi(); const kv = (n, v) => `<div><span>${n}</span>${v}</div>`; const cuaToi = p.nguoiLap === toi; const ra = { html: '', nut: [], thayGui: false };
    if (/^nhap/.test(p.loai)) {
      const f = N.formCua(p); ra.thayGui = true; const vl = p.loai !== 'nhapQuyen'; const xemGia = K.xemGiaVon(toi, p); const coMa = p.dong.some((d) => K.maCuaDong(d).length || d.ma);
      const maCua = (sku) => { const ds = p.dong.filter((d) => d.sku === sku); return G.gopMa({ dsMa: ds.flatMap((d) => K.maCuaDong(d)), ma: (ds[0] || {}).ma }); };
      ra.html = `<h4 class="kg-muc">Chứng từ và số thực nhập</h4><div class="kg-kv">${kv('Nguồn nhập', esc(N.NGUON_NHAP[p.loai] || 'Mua mới'))}${kv(N.TEN_CT[p.loai], p.chungTuNguon ? lkPhieu(p.chungTuNguon) : 'Chưa có')}${p.loai !== 'nhapHoan' ? kv('File chứng từ', esc(f.file || 'Chưa có')) : ''}${vl ? kv('Chủ sở hữu', esc(p.chu || CT)) : ''}${p.ghiChu ? kv('Ghi chú', esc(p.ghiChu)) : ''}</div>
        <div class="kg-cuon" style="margin-top:10px;"><table class="kg-bang"><thead><tr><th>Mặt hàng</th>${p.loai === 'nhapHoan' ? '<th class="so">Đạt</th><th class="so">Không đạt</th>' : `<th class="so">Theo chứng từ</th><th class="so">Thực nhập</th><th class="so">Chênh lệch</th><th>Lý do nhận thiếu</th>${vl ? '<th>Hạn bảo hành</th>' : '<th>Thời hạn mỗi gói</th>'}<th class="so">Thuế</th>`}${xemGia ? '<th class="so">Đơn giá</th><th class="so">Thành tiền</th>' : ''}${coMa ? '<th>Mã</th>' : ''}</tr></thead><tbody>${f.dong.filter((r) => p.loai !== 'nhapHoan' || r.dat + r.khongDat).map((r) => `<tr><td>${esc(N.tenHang(r.sku))}<div class="kg-goi">${esc(r.sku)}</div></td>${p.loai === 'nhapHoan' ? `<td class="so">${so(r.dat)}</td><td class="so">${so(r.khongDat)}</td>` : `<td class="so">${so(r.slCt)}</td><td class="so">${so(r.sl)}</td><td class="so">${so(r.sl - r.slCt)}</td><td>${esc(r.lyDoThieu || '-')}</td><td>${vl ? ngay(r.bh) : `${(N.goi(r.sku) || {}).thoiHan || '-'} tháng`}</td><td class="so">${esc(r.vat)}%</td>`}${xemGia ? `<td class="so">${tien(r.gia)}</td><td class="so">${tien((p.loai === 'nhapHoan' ? Number(r.dat) + Number(r.khongDat) : Number(r.sl)) * r.gia)}</td>` : ''}${coMa ? `<td class="kg-ma">${maCua(r.sku)}</td>` : ''}</tr>`).join('')}</tbody></table></div>`;
      ra.coDong = true;
      if (p.trangThai === 'Bản nháp' && cuaToi && cd.trang.nhap) ra.nut.push(nut('Sửa và gửi', `suaNhap('${p.ma}')`, 'btn-primary'));
      if (p.trangThai === 'Đã ghi sổ') { if (vl && quyen('lap', 'maTem') && K.nguoi(toi).kho.includes(p.kho)) ra.nut.push(nut('In tem', `inTemPhieu('${p.ma}')`)); if (p.dong.some((d) => d.mucDich === 'internal' || (!d.mucDich && p.mucDich === 'internal')) && cd.trang.banGiao) ra.nut.push(nut('Mở phiếu bàn giao', `moBanGiao('${p.ma}')`)); }
      ra.nut.push(nut('In phiếu', `inPhieu('${p.ma}')`), nut('Xuất Excel', `xuatPhieu('${p.ma}')`));
    } else if (p.loai === 'xuatBan') {
      const d = N.nx().don.find((x) => x.phieuXuat === p.ma) || N.don(p.don || ''); ra.thayGui = !!p.tuSinh;
      ra.html = `<h4 class="kg-muc">Đơn CRM và giao hàng</h4><div class="kg-kv">${kv('Đơn CRM', d ? lkCt(d.ma) : esc((p.yeuCauNguon || '-').replace(/^Đơn /, '')))}${kv('Hợp đồng', d ? (d.canHd ? esc(d.hd + (d.hdMa ? ', ' + d.hdMa : '')) : 'Không cần') : '-')}${kv('Vận chuyển', esc((d && d.vanChuyen) || '-'))}${kv('Thanh toán', esc((d && d.thanhToan) || '-'))}</div>`;
      if (d && p.trangThai === 'Bản nháp' && quyen('xacNhan', 'xuatBan', p.kho)) ra.nut.push(nut('Quét mã và xuất kho', `quetDon('${d.ma}')`, 'btn-primary'));
    } else if (['xuatQua', 'ycQua'].includes(p.loai) && p.qua) {
      const q = p.qua; const d = N.don(q.don || ''); ra.thayGui = true;
      ra.html = `<h4 class="kg-muc">Thông tin tặng quà</h4><div class="kg-kv">${kv('Hình thức', esc(q.hinhThuc))}${kv('Loại quà', esc(q.loaiQua))}${kv('Người nhận', `${esc(p.dich)} (${esc(K.chuan(q.loaiNhan))})`)}${kv('Số điện thoại', esc(cuaToi || quyen('duyet', 'qua') || quyen('xacNhan', 'qua') ? q.sdt || '-' : cheSdt(q.sdt)))}${kv('Chương trình', esc(q.chuongTrinh || '-'))}${d ? kv('Đơn CRM', lkCt(d.ma)) : ''}${q.doiTu ? kv('Đổi từ quà', esc(N.tenHang(q.doiTu))) : ''}${p.loai === 'ycQua' && p.lyDo ? kv('Lý do tặng', esc(p.lyDo)) : ''}${d ? kv('Hạn mức quà mỗi đơn', tien(N.nx().cauHinh.hanMucQua)) : ''}</div>`;
      if (p.loai === 'ycQua') {
        if (p.trangThai === 'Nháp' && q.thieu) ra.html = `<div class="kg-bao">Thiếu ${so(q.thieu)} ${esc(N.tenHang(q.sku))}, chưa giữ quà. ${q.don ? 'Đổi quà khác hoặc chọn không tặng kèm.' : 'Đổi quà khác hoặc chờ nhập bổ sung rồi gửi lại.'}${q.ycCap ? ` Đã gửi yêu cầu cấp hàng ${lkPhieu(q.ycCap)}.` : ''}</div>` + ra.html;
        const sua = cuaToi || (d && d.sale === toi); if (sua && ['Nháp', 'Chờ duyệt', 'Từ chối', 'Đã duyệt'].includes(p.trangThai)) { if (d) ra.nut.push(nut('Không tặng kèm', `khongTang('${p.ma}')`)); ra.nut.push(nut('Đổi quà', `formDoiQua('${p.ma}')`)); if (p.trangThai === 'Nháp' && cuaToi) ra.nut.push(nut('Sửa và gửi', `formQua('','${p.ma}')`, 'btn-primary')); }
      } else if (p.trangThai === 'Bản nháp' && quyen('xacNhan', 'qua', p.kho)) ra.nut.push(d ? nut('Quét mã cùng đơn', `quetDon('${d.ma}')`, 'btn-primary') : nut('Quét mã và giao quà', `quetQua('${p.ma}')`, 'btn-primary'));
      else if (p.trangThai === 'Đã ghi sổ' && p.loai === 'xuatQua' && quyen('lap', 'nhap', p.kho) && cd.trang.nhap) ra.nut.push(nut('Nhập lại quà', `nhapLaiQua('${p.ma}')`));
    }
    return ra;
  }
  function saoNhap(ma) {
    if (!cd.trang.nhap) { toast('Mở màn Nhập kho của kho này rồi sao chép.', 'error'); return; }
    const f = N.formCua(K.phieu(ma)); delete f.lyDoTuChoi; f.ma = ''; f.saoTu = ma; f.maMoi = []; f.dong.forEach((r) => { r.dsMa = []; });
    cd.trang.nhap(); moForm(cd.trang.idNhap, f.loai, '', f);
  }
  G.themSao(['nhapMua', 'nhapTang', 'nhapHoan', 'nhapQuyen'], saoNhap);
  function saoQua(ma) { const p = K.phieu(ma); formQua('', '', Object.assign({}, p.qua, { ma: '', kho: p.kho, nguoiNhan: p.dich, lyDo: p.lyDo, saoTu: ma })); }
  G.themSao(['ycQua'], saoQua);
  function suaNhap(ma) { cd.trang.nhap(); const id = cd.trang.idNhap; moForm(id, '', ma); }
  function nhapLaiQua(ma) { cd.trang.nhap(); moForm(cd.trang.idNhap, 'nhapHoan', '', { goc: ma }); }
  function moBanGiao(ma) { G.dong(1); cd.trang.banGiao(ma); }
  function inTemPhieu(ma) {
    const p = K.phieu(ma); G.mo({ tieuDe: `In tem từ phiếu ${ma}`, phu: 'Chọn dòng hàng cần in.', than: `<div class="kg-cuon"><table class="kg-bang"><thead><tr><th></th><th>Mặt hàng</th><th>Mục đích</th><th>Mã in trên tem</th></tr></thead><tbody>${p.dong.map((d, i) => { const m = maIn(d); return `<tr><td><input type="checkbox" name="nxTem" value="${i}" checked aria-label="Chọn ${esc(d.ten)}"></td><td>${esc(d.ten)}</td><td>${mucDich(d.mucDich || p.mucDich)}</td><td>${N.laChiec(d.sku) ? `${so(m.length)} mã từng chiếc` : `<span class="kg-ma">${esc(m[0] || '-')}</span>, dùng chung cho SKU`}</td></tr>`; }).join('')}</tbody></table></div>`, chan: nut('Chọn mẫu tem và in', `inTemDong('${ma}')`, 'btn-primary') });
  }
  const maIn = (d) => (N.laChiec(d.sku) ? K.maCuaDong(d) : [d.ma || (K.doc().maVach.find((m) => m.sku === d.sku && m.loai === 'PRD' && m.hieuLuc === 'Đang hiệu lực') || {}).ma].filter(Boolean));
  function inTemDong(ma) { const p = K.phieu(ma); const ds = [...new Set(Array.from(document.querySelectorAll('input[name=nxTem]:checked')).flatMap((x) => maIn(p.dong[Number(x.value)])))]; if (!ds.length) { baoLoi('Dòng đã chọn không có mã để in.'); return; } G.formInTem(ds); }
  const dongPhieu = (p) => { const day = dongDu(p); const bo = !K.xemGiaVon(nguoi(), p) ? day[0].map((t) => ['Đơn giá', 'Thuế suất', 'Thành tiền'].includes(t)) : []; return day.map((r) => r.filter((_x, i) => !bo[i])); };
  const dongDu = (p) => { const f = N.formCua(p); return p.loai === 'nhapHoan' ? [['SKU', 'Tên hàng', 'Đạt', 'Không đạt']].concat(f.dong.map((r) => [r.sku, N.tenHang(r.sku), r.dat, r.khongDat])) : [['SKU', 'Tên hàng', 'Theo chứng từ', 'Thực nhập', 'Đơn giá', 'Thuế suất', 'Thành tiền']].concat(f.dong.map((r) => [r.sku, N.tenHang(r.sku), r.slCt, r.sl, r.gia, r.vat + '%', N.thanhTien(r)])); };
  const xuatPhieu = (ma) => taiCsv(ma + '.csv', dongPhieu(K.phieu(ma)));
  function inPhieu(ma) {
    const p = K.phieu(ma); const d = dongPhieu(p); const k = document.createElement('iframe'); k.style.cssText = 'position:fixed;width:0;height:0;border:0;'; document.body.appendChild(k);
    k.contentDocument.write(`<title>${esc(ma)}</title><style>body{font:13px Arial;margin:24px}table{border-collapse:collapse;width:100%;margin-top:12px}td,th{border:1px solid #444;padding:6px;text-align:left}</style><h2>PHIẾU NHẬP KHO ${esc(ma)}</h2><div>Kho nhận: ${esc(K.tenKho(p.kho))}. Nguồn: ${esc(p.nguon)}. Chứng từ: ${esc(p.chungTuNguon || '-')}. Trạng thái: ${esc(p.trangThai)}</div><table><tr>${d[0].map((x) => `<th>${esc(x)}</th>`).join('')}</tr>${d.slice(1).map((r) => `<tr>${r.map((x) => `<td>${esc(typeof x === 'number' ? so(x) : x)}</td>`).join('')}</tr>`).join('')}</table><p>Tổng tiền: ${tienVon(p)}</p><p>Người lập: ${esc(K.ten(p.nguoiLap))}</p>`); k.contentDocument.close(); k.contentWindow.focus(); k.contentWindow.print(); setTimeout(() => k.remove(), 2000);
  }

  // =================== XUẤT BÁN ===================
  const donCuaKho = (kho) => N.nx().don.filter((d) => d.kho === kho && d.tt !== 'Nháp' && d.tt !== 'Đã hủy' && !d.daXuat);
  const nhomDon = (d) => N.tinhTrangXuat(d);
  // Đã giữ đủ hàng nhưng đơn còn vướng việc khác thì nói rõ vướng gì
  const chuaXuatDuoc = (d) => (N.donDangGiu(d) && N.ttHang(d) === 'Sẵn sàng xuất' && nhomDon(d) !== 'Sẵn sàng xuất' ? `<div class="small" style="color:#B45309;">Chưa xuất được: ${nhomDon(d).toLowerCase()}</div>` : '');
  const coXuat = (d) => N.phieuCuaDon(d).length > 0;
  const MAU_DON = { 'Sẵn sàng xuất': 'luc', 'Chờ hàng': 'do', 'Chờ hợp đồng': 'vang', 'Chờ quà': 'vang', 'Chờ bàn giao': 'xam', 'Chờ hủy': 'do', 'Đã xuất kho': 'xanh', 'Đã hủy': 'xam', 'Không có hàng': 'xam', 'Đã xuất': 'xanh', 'Đổi quà thay thế': 'tim', 'Không tặng kèm': 'xam', 'Đã giữ': 'xanh', 'Đang cấp': 'tim', 'Lỗi cấp': 'do', 'Chưa xác định': 'vang', 'Đã cấp': 'luc', 'Đã kích hoạt': 'luc', 'Hết hạn': 'xam', 'Đã thu hồi': 'xam', 'Khả dụng': 'luc' };
  const ttD = (t) => (t === '-' ? '-' : `<span class="kg-tt ${MAU_DON[t] || 'xam'}">${esc(t)}</span>`);
  function xuatBan(id, kho) { st(id, { tab: 'don', tt: '', loai: '', tu: '', den: '' }); S[id].kho = kho; BANG[id] = () => (S[id].tab === 'don' ? bangDonKho(id) : bangLsXuat(id)); return khung(id, () => veXuat(id)); }
  const lsXuat = (kho) => K.doc().phieu.filter((p) => p.kho === kho && ['xuatBan', 'xuatQua', 'xuatDieuChuyen'].includes(p.loai));
  function veXuat(id) {
    const f = S[id]; const ds = donCuaKho(f.kho); const ls = lsXuat(f.kho); const nhom = ['Sẵn sàng xuất', 'Chờ hàng', 'Chờ bàn giao', 'Chờ hợp đồng', 'Chờ quà', 'Chờ hủy'];
    return dauTrang('Xuất bán', 'Phiếu xuất tự sinh khi đơn CRM đủ điều kiện. Kho chỉ quét mã và xác nhận xuất.') + tabs(id, [['don', 'Đơn chờ xuất kho', ds.length], ['ls', 'Lịch sử xuất hàng', ls.length]])
      + (f.tab === 'don' ? the(id, 'tt', nhom.map((t) => [t, t === 'Chờ quà' ? 'Vướng quà' : t, so(ds.filter((d) => nhomDon(d) === t).length)])) + `<div class="kg-goi" style="margin:-4px 0 10px;">Mỗi đơn chỉ đếm ở một ô, theo việc đang chặn đầu tiên. Đơn vừa thiếu hàng vừa chờ quà nằm ở ô Chờ hàng. Ô Vướng quà là đơn chỉ còn thiếu quà; quà chưa giao nhưng không chặn đơn thì không tính.</div><div class="card"><div class="kg-loc">${lcTim(id, 'Mã đơn, khách hàng, SKU')}${lcChon(id, 'Tình trạng', 'tt', nhom)}</div><div id="nxb-${id}">${bangDonKho(id)}</div></div>`
        : the(id, 'tt', ['Bản nháp', 'Đã ghi sổ', 'Đã hủy'].map((t) => [t, t, so(ls.filter((p) => p.trangThai === t).length)])) + `<div class="card"><div class="kg-loc">${lcTim(id, 'Mã phiếu, khách hàng, Serial')}${lcChon(id, 'Trạng thái', 'tt', ['Bản nháp', 'Đã ghi sổ', 'Đã hủy'])}${lcChon(id, 'Loại xuất', 'loai', ['xuatBan', 'xuatQua', 'xuatDieuChuyen'].map((l) => [l, K.tenLoai(l)]))}${lcChon(id, 'Khách hàng', 'khach', [...new Set(ls.map((p) => p.dich))])}${lcNgay(id, 'Từ ngày', 'tu')}${lcNgay(id, 'Đến ngày', 'den')}<div class="kg-o"><label>&nbsp;</label>${nut('Làm mới', `boLoc('${id}')`)}</div></div><div id="nxb-${id}">${bangLsXuat(id)}</div></div>`);
  }
  const dongDon = (d) => d.dong.map((x) => `<div style="min-width:140px;">${esc(N.tenHang(x.sku))}: <b>${so(x.sl)}</b>${N.donDangGiu(d) && N.giuCua(x) < x.sl ? ` <span style="color:#BE123C;">thiếu ${so(x.sl - N.giuCua(x))}</span>` : ''}</div>`).join('') || `<span class="muted">${esc(d.dichVu.join(', ') || '-')}</span>`;
  const tenDaiLy = (d) => (d.daiLy ? (K.doc().daiLy.find((x) => x.ma === d.daiLy) || {}).ten : '');
  function bangDonKho(id) {
    const f = S[id]; const q = K.boDau(f.tim); const ds = donCuaKho(f.kho).filter((d) => (!f.tt || nhomDon(d) === f.tt) && (!q || K.boDau([d.ma, d.khach, tenDaiLy(d)].concat(d.dong.map((x) => x.sku + ' ' + N.tenHang(x.sku))).join(' ')).includes(q))).sort((a, b) => coXuat(b) - coXuat(a) || String(a.xacNhanLuc).localeCompare(String(b.xacNhanLuc))); const p = phanTrang(id, ds);
    return bangHtml(['Đơn CRM', 'Khách hàng', 'Hàng bán', 'Tình trạng', 'Quà vật lý', 'Quà phần mềm', 'Phiếu xuất', ''], p.hien.map((d) => `<tr><td>${lkCt(d.ma)}<div class="small muted">${d.tt === 'Chờ xác nhận' ? 'Sale chưa bàn giao, giữ hàng từ' : 'Xác nhận'} ${ngay(d.xacNhanLuc)}</div></td><td>${esc(d.khach)}${tenDaiLy(d) ? `<div class="small muted">${esc(tenDaiLy(d))}</div>` : ''}</td><td>${dongDon(d)}</td><td>${ttD(nhomDon(d))}${N.donGiuLau(d) ? '<div class="small" style="color:#B45309;">Giữ hàng đã lâu</div>' : ''}</td><td>${ttD(N.ttQuaVL(d))}${N.quaChuaDuyet(d).length ? '<div class="small muted">Chưa duyệt</div>' : ''}${nhomDon(d) === 'Sẵn sàng xuất' && N.ttQuaVL(d) === 'Chờ quà' ? '<div class="small muted">Không chặn xuất hàng</div>' : ''}</td><td>${ttD(N.ttQuaSo(d))}</td><td>${N.phieuCuaDon(d).map((x) => `<div>${lkPhieu(x.ma)}</div>`).join('') || '-'}</td><td><div class="nx-nut">${coXuat(d) && quyen('xacNhan', 'xuatBan', d.kho) ? `<button type="button" class="btn btn-sm btn-primary" onclick="KhoNXGD.quetDon('${d.ma}')">Quét và xuất</button>` : `<button type="button" class="btn btn-sm" onclick="KhoNXGD.moDon('${d.ma}')">Xem</button>`}</div></td></tr>`), 'Không có đơn theo bộ lọc này.', p.thanh);
  }
  function bangLsXuat(id) {
    const f = S[id]; const q = K.boDau(f.tim); const m = f.tim ? K.timMa(f.tim) : null; const ds = lsXuat(f.kho).filter((p) => (!f.tt || p.trangThai === f.tt) && (!f.loai || p.loai === f.loai) && (!f.khach || p.dich === f.khach) && trongNgay(f, p.ngayGhiSo || p.ngayLap) && (!q || K.boDau([p.ma, p.dich, p.yeuCauNguon].join(' ')).includes(q) || (m && p.dong.some((d) => K.maCuaDong(d).includes(m.ma))))).sort((a, b) => String(b.ngayGhiSo || b.ngayLap).localeCompare(String(a.ngayGhiSo || a.ngayLap))); const p = phanTrang(id, ds);
    return bangHtml(['Mã phiếu', 'Đơn CRM, yêu cầu', 'Khách hàng, người nhận', 'Loại xuất', '#Số lượng', 'Ngày xuất', 'Trạng thái', ''], p.hien.map((x) => `<tr><td>${lkPhieu(x.ma)}</td><td>${x.yeuCauNguon ? lkCt(x.yeuCauNguon.replace(/^Đơn /, '')) : '-'}</td><td>${esc(x.dich)}</td><td>${esc(K.tenLoai(x.loai))}</td><td class="num">${so(N.tong(x.dong, (d) => Math.abs(d.sl)))}</td><td>${ngayGio(x.ngayGhiSo)}</td><td>${tt(x.trangThai)}</td><td><button type="button" class="btn btn-sm" onclick="KhoGD.moPhieu('${x.ma}')">Xem</button></td></tr>`), 'Không có phiếu xuất theo bộ lọc này.', p.thanh);
  }
  let ctxQuet = null;
  function quetDon(ma) {
    const d = N.don(ma); const ds = N.phieuCuaDon(d); if (!ds.length) { moDon(ma); return; } const cho = N.quaChuaDuyet(d);
    ctxQuet = { nguoi: nguoi(), nghiepVu: 'xuatBan', kho: d.kho, phieu: d.ma, dong: ds.flatMap((p) => p.dong.map((x) => ({ sku: x.sku, mucDich: p.mucDich, chu: N.cap1(d.kho) ? K.chuCua(x) : undefined, can: Math.abs(x.sl), quet: [] }))) }; G.xoaQuet('xuat');
    G.mo({ ben: true, giu: true, tieuDe: `Quét mã và xuất kho - ${ma}`, phu: `${esc(d.khach)}. Phiếu ${ds.map((p) => esc(p.ma)).join(', ')}`, than: `${cho.length ? `<div class="kg-bao">Quà ${esc(cho[0].dong[0].ten)} chưa được duyệt. Xuất bây giờ thì đơn ghi không tặng kèm và nhả quà.</div>` : ''}${G.oQuet('xuat', ctxQuet, () => { el('nxNutXuat').disabled = !G.quetDu('xuat'); })}`, chan: `<span class="trai">${ds.length > 1 ? 'Phiếu bán và phiếu quà ghi sổ cùng lúc. ' : ''}Xác nhận xuất là ghi sổ, tồn giảm ngay.</span>${nut('Đóng', 'dongXl()')}<button type="button" id="nxNutXuat" class="btn btn-primary" disabled onclick="KhoNXGD.xacNhanXuat('${ma}')">Xác nhận xuất kho</button>` });
  }
  function xacNhanXuat(ma) { const r = N.xuatDon(ma, ctxQuet.dong.map((d) => d.quet), nguoi()); if (!r.ok) { baoLoi(r.loi); return; } veLai(); moDon(ma); toast(`Đã xuất kho đơn ${ma}.`); }
  function quetQua(ma) { const p = K.phieu(ma); ctxQuet = { nguoi: nguoi(), nghiepVu: 'qua', kho: p.kho, phieu: p.yeuCauNguon || ma, dong: p.dong.map((x) => ({ sku: x.sku, mucDich: 'gift', chu: N.cap1(p.kho) ? K.chuCua(x) : undefined, can: Math.abs(x.sl), quet: [] })) }; G.xoaQuet('xuat'); G.mo({ ben: true, giu: true, tieuDe: `Quét mã và giao quà - ${ma}`, phu: `Người nhận: ${esc(p.dich)}`, than: G.oQuet('xuat', ctxQuet, () => { el('nxNutXuat').disabled = !G.quetDu('xuat'); }), chan: `<span class="trai">Xác nhận giao là ghi sổ. Chi phí quà ${K.xemGiaVon(nguoi(), p) ? tien(p.giaTri) + ' ' : ''}gửi Kế toán.</span>${nut('Đóng', 'dongXl()')}<button type="button" id="nxNutXuat" class="btn btn-primary" disabled onclick="KhoNXGD.xacNhanGiao('${ma}')">Xác nhận giao</button>` }); }
  function xacNhanGiao(ma) { const r = N.xuatQua(ma, ctxQuet.dong.map((d) => d.quet), nguoi()); if (!r.ok) { baoLoi(r.loi); return; } veLai(); G.moPhieu(ma); toast(`Đã giao quà và ghi sổ ${ma}.`); }

  // Chi tiết đơn: Kho xem và xuất; Sale sửa, bàn giao, hủy, chọn quà
  const laSale = (d) => d.sale === nguoi();
  function moDon(ma) {
    const d = N.don(ma); if (!d) return; const sale = laSale(d); const dang = N.donDangGiu(d); const dk = N.dieuKienXuat(d); const thieu = N.thieuCua(d); const cap = N.ycCapCua(d); const hh = N.dieuKienHuyDon(d); const n = []; const cho = N.quaChuaDuyet(d);
    if (sale) {
      if (d.tt === 'Nháp') n.push(nut('Xóa đơn nháp', `huyDon('${ma}')`, 'btn-danger'), nut('Sửa đơn', `formDon('${ma}')`), nut('Xác nhận đơn', `xacNhanDon('${ma}')`, 'btn-primary'));
      if (dang) { if (hh.ok) n.push(nut('Hủy đơn', `huyDon('${ma}')`, 'btn-danger')); else if (hh.khoa) n.push(d.choHuy ? nut('Rút yêu cầu hủy', `rutHuy('${ma}')`) : nut('Yêu cầu hủy phần cấp hàng', `ycHuyCap('${ma}')`, 'btn-danger')); if (!d.choHuy && N.coHang(d)) n.push(nut('Sửa đơn', `formDon('${ma}')`)); if (!d.choHuy) n.push(nut('Thêm quà', `formThemQua('${ma}')`)); if (d.tt === 'Chờ xác nhận') n.push(nut('Bàn giao cho Kho', `banGiao('${ma}')`, 'btn-primary')); }
    } else if (coXuat(d) && quyen('xacNhan', 'xuatBan', d.kho)) n.push(nut('Quét mã và xuất kho', `quetDon('${ma}')`, 'btn-primary'));
    const qua = N.quaCuaDon(d);
    G.mo({ ben: true, tieuDe: `Đơn ${ma}`, phu: `${tt(d.tt)} ${d.daXuat ? tt('Đã xuất kho', 'Đã xuất kho') : ''} ${d.choHuy ? tt('Chờ hủy') : ''}`, than: `
      ${d.choHuy ? `<div class="kg-bao">Đơn đang chờ hủy: ${esc(d.lyDoHuy || '')}. ${hh.ok ? 'Phần cấp hàng đã xử lý xong, Sale hủy đơn được.' : 'Kho cấp 0 đang xử lý phần cấp hàng. Trong lúc này đơn không xuất và không nhận thêm hàng.'}</div>` : ''}
      ${dang && hh.khoa && !d.choHuy && sale ? `<div class="kg-tin">${esc(hh.loi)}</div>` : ''}${d.daXuat && sale ? '<div class="kg-tin">Đơn đã xuất kho. Khách đổi hoặc trả hàng thì lập phiếu sự cố.</div>' : ''}
      ${N.donGiuLau(d) ? `<div class="kg-bao">Đơn đã giữ hàng hơn ${N.nx().cauHinh.nhacGiu} ngày mà chưa xuất. Sale xem lại đơn, hệ thống không tự nhả hàng.</div>` : ''}
      <div class="kg-kv"><div><span>Khách hàng</span>${esc(d.khach)}</div><div><span>Đại lý</span>${esc(tenDaiLy(d) || 'Công ty bán trực tiếp')}</div><div><span>Kho phục vụ</span>${esc(K.tenKho(d.kho))}</div><div><span>Sale</span>${esc(K.ten(d.sale))}</div><div><span>Hợp đồng</span>${d.canHd ? esc(d.hd + (d.hdMa ? ', ' + d.hdMa : '')) : 'Không cần hợp đồng'}${sale && dang && d.canHd && d.hd !== 'Đang hiệu lực' ? ` <button type="button" class="kg-lk" onclick="KhoNXGD.kyHd('${ma}')">Nhận kết quả ký từ CRM</button>` : ''}</div><div><span>Dịch vụ</span>${esc(d.dichVu.join(', ') || '-')}</div></div>
      <h4 class="kg-muc">Trạng thái giao hàng</h4><div class="kg-kv" style="grid-template-columns:repeat(3,minmax(0,1fr));"><div><span>Hàng bán</span>${ttD(N.ttHang(d))}${chuaXuatDuoc(d)}</div><div><span>Quà vật lý</span>${ttD(N.ttQuaVL(d))}</div><div><span>Quà phần mềm</span>${ttD(N.ttQuaSo(d))}</div></div>
      ${N.coHang(d) ? `<h4 class="kg-muc">Hàng bán</h4>${bangTonDon(d)}` : ''}
      ${(d.daXuatTruoc || []).length ? `<h4 class="kg-muc">Thiết bị đã xuất trước đó</h4><div class="kg-goi">${d.daXuatTruoc.map((x) => esc(x.serial || x.ma)).join(', ')}. Không giữ chỗ, không trừ tồn lần nữa.</div>` : ''}
      ${thieu && !N.cap1(d.kho) ? `<div class="kg-bao" style="margin-top:12px;">Kho cấp 0 còn thiếu ${so(thieu)}. Nhập bổ sung hoặc chuyển mục đích sang hàng bán, đơn xác nhận trước được bù trước.${!sale && cd.trang.nhap ? `<div class="nx-nut" style="margin-top:8px;">${nut('Mở Nhập kho', 'sangNhap()', 'btn-sm')}</div>` : ''}</div>` : ''}
      ${dang ? `<h4 class="kg-muc">Điều kiện xuất kho</h4>${dkHtml(dk.ds)}` : ''}
      <h4 class="kg-muc">Quà kèm đơn</h4>${qua.length ? `<ul class="kg-dong">${qua.map((q) => `<li>${lkPhieu(q.ma)} ${tt(q.trangThai)}<div>${so(q.qua.sl)} ${esc(N.tenHang(q.qua.sku))}${K.xemGiaVon(nguoi(), q) ? `, ${tien(q.giaTri)}` : ''}</div>${sale && ['Nháp', 'Chờ duyệt', 'Từ chối', 'Đã duyệt'].includes(q.trangThai) ? `<div class="nx-nut" style="margin-top:6px;">${nut('Đổi quà', `formDoiQua('${q.ma}')`, 'btn-sm')}${nut('Không tặng kèm', `khongTang('${q.ma}')`, 'btn-sm')}</div>` : ''}</li>`).join('')}</ul>` : `<div class="kg-goi">${d.chonQua.length && d.tt === 'Nháp' ? d.chonQua.map((q) => `${so(q.sl)} ${esc(N.tenHang(q.sku))}`).join(', ') + '. Giữ quà khi xác nhận đơn.' : 'Đơn không có quà.'}</div>`}
      ${cho.length && sale && dang ? `<div class="kg-bao" style="margin-top:10px;">${d.choQua ? 'Bạn đã chọn chờ duyệt quà, đơn chưa xuất cho đến khi quà được duyệt.' : `Quà chưa được duyệt. Chọn chờ, đổi quà hoặc không tặng kèm. Chưa chọn mà kho đã xuất thì đơn ghi không tặng kèm.<div class="nx-nut" style="margin-top:8px;">${nut('Chờ duyệt quà', `choQua('${ma}')`, 'btn-sm')}</div>`}</div>` : ''}
      ${cap.length ? `<h4 class="kg-muc">Yêu cầu cấp hàng</h4><ul class="kg-dong">${cap.map((p) => `<li>${lkPhieu(p.ma)} ${tt(p.trangThai)}<div>${p.dong.map((x) => `${so(x.sl)} ${esc(x.ten)}${x.daGiao ? `, đã giao ${so(x.daGiao)}` : ''}`).join('; ')}</div></li>`).join('')}</ul>` : ''}
      ${d.phieuXuat || d.phieuQua.length ? `<h4 class="kg-muc">Phiếu xuất</h4><ul class="kg-dong">${[d.phieuXuat].concat(d.phieuQua).filter(Boolean).map((m) => `<li>${lkPhieu(m)} ${tt((K.phieu(m) || {}).trangThai)}</li>`).join('')}</ul>` : ''}
      <h4 class="kg-muc">Lịch sử đơn</h4>${lsHtml(d.log)}`, chan: n.join('') });
  }
  function tonBan(kho, sku) {
    const ds = N.dsTon(kho).filter((r) => r.sku === sku && r.mucDich === 'sale'); const nhap = N.tong(N.nx().don.filter((d) => d.tt === 'Nháp' && d.kho === kho), (d) => N.tong(d.dong.filter((x) => x.sku === sku), (x) => x.sl));
    return { ton: N.tong(ds, (r) => r.ton), giu: N.tong(ds, (r) => r.giu), kd: N.tong(ds, (r) => r.khaDung), ve: N.tong(ds, (r) => r.dangVe), nhap };
  }
  const bangTonDon = (d) => `<div class="kg-cuon"><table class="kg-bang"><thead><tr><th>Mặt hàng</th><th class="so">Đặt</th><th class="so">Đã giữ</th><th class="so">Thiếu</th><th class="so">Tồn kho</th><th class="so">Đang giữ</th><th class="so">Khả dụng</th><th class="so">Trên đơn nháp</th></tr></thead><tbody>${d.dong.map((x) => { const t = tonBan(d.kho, x.sku); const g = N.giuCua(x); const chu = Object.keys(x.giu || {}).filter((c) => x.giu[c]); return `<tr><td>${esc(N.tenHang(x.sku))}<div class="kg-goi">${esc(x.sku)}</div></td><td class="so">${so(x.sl)}</td><td class="so">${d.daXuat ? 'Đã xuất' : so(g)}${!d.daXuat && N.cap1(d.kho) && chu.length ? chu.map((c) => `<div class="kg-goi">${esc(c)} ${so(x.giu[c])}</div>`).join('') : ''}</td><td class="so">${N.donDangGiu(d) ? so(x.sl - g) : '-'}</td><td class="so">${so(t.ton)}</td><td class="so">${so(t.giu)}</td><td class="so"><b>${so(t.kd)}</b></td><td class="so">${so(t.nhap)}</td></tr>`; }).join('')}</tbody></table></div>`;
  function sangNhap() { G.dong(1); cd.trang.nhap(); }
  const viecDon = (r, ma, tin) => { if (!r.ok) { baoLoi(r.loi); return; } veLai(); moDon(ma); toast(tin); };
  function xacNhanDon(ma) { const r = N.xacNhanDon(ma, nguoi()); if (!r.ok) { baoLoi(r.loi); return; } const t = N.thieuCua(r.don); viecDon(r, ma, t ? `Đã giữ phần có sẵn, còn thiếu ${so(t)}.` : 'Đã xác nhận đơn.'); }
  const banGiao = (ma) => viecDon(N.banGiaoDon(ma, nguoi()), ma, `Đã bàn giao ${ma} cho Kho.`);
  const kyHd = (ma) => viecDon(N.kyHopDong(ma), ma, 'Hợp đồng đã có hiệu lực.');
  const rutHuy = (ma) => viecDon(N.boChoHuy(ma, nguoi()), ma, 'Đã rút yêu cầu hủy.');
  const choQua = (ma) => viecDon(N.choQuaDuyet(ma, nguoi()), ma, 'Đơn sẽ chờ quà được duyệt.');
  const huyDon = (ma) => { const nhap = N.don(ma).tt === 'Nháp'; G.hoiLyDo({ tieuDe: `${nhap ? 'Xóa đơn nháp' : 'Hủy đơn'} ${ma}`, phu: nhap ? 'Đơn nháp chưa giữ hàng.' : 'Hàng, quà và quyền đang giữ được nhả. Yêu cầu cấp hàng chưa duyệt cũng đóng theo.', nut: nhap ? 'Xóa đơn nháp' : 'Hủy đơn', xong: (l) => { const r = N.huyDon(ma, nguoi(), l); if (r.ok) { G.dong(1); veLai(); if (!r.xoa) moDon(ma); toast(nhap ? `Đã xóa ${ma}.` : `Đã hủy ${ma}.`); } return r; } }); };
  const ycHuyCap = (ma) => G.hoiLyDo({ tieuDe: `Yêu cầu hủy phần cấp hàng của ${ma}`, phu: 'Kho cấp 0 hủy phần chưa xuất, kho cấp 1 nhận phần đã xuất. Xong thì đơn mở lại nút hủy.', nut: 'Gửi yêu cầu', xong: (l) => { const r = N.yeuCauHuyCap(ma, nguoi(), l); if (r.ok) viecDon(r, ma, 'Đã gửi yêu cầu, đơn chuyển sang chờ hủy.'); return r; } });

  // =================== SALE: ĐƠN CRM ===================
  function donSale(id) { st(id, { tt: '', hang: '' }); BANG[id] = () => bangDonSale(id); return khung(id, () => veDonSale(id)); }
  const donToi = () => N.nx().don.filter((d) => d.sale === nguoi());
  function veDonSale(id) {
    const ds = donToi(); const dem = (t) => so(ds.filter((d) => N.donDangGiu(d) && N.ttHang(d) === t).length); const lau = ds.filter(N.donGiuLau);
    return dauTrang('Tồn kho và giữ chỗ trên đơn', 'Giá bán, hợp đồng và thanh toán quản lý ở CRM. Màn này xử lý phần hàng và quà của đơn.', nut('Lập đơn nháp', "formDon('')", 'btn-primary'))
      + (lau.length ? `<div class="kg-bao">${so(lau.length)} đơn giữ hàng hơn ${N.nx().cauHinh.nhacGiu} ngày mà chưa xuất: ${lau.map((d) => lkCt(d.ma)).join(', ')}.</div>` : '')
      + the(id, 'hang', [['Chờ hàng', 'Chờ hàng', dem('Chờ hàng')], ['Sẵn sàng xuất', 'Đã giữ đủ hàng', dem('Sẵn sàng xuất')], ['Chưa giữ hàng', 'Đơn nháp', so(ds.filter((d) => d.tt === 'Nháp').length)], ['Đã xuất kho', 'Đã xuất kho', so(ds.filter((d) => d.daXuat).length)]])
      + `<div class="card"><div class="kg-loc">${lcTim(id, 'Mã đơn, khách hàng, SKU')}${lcChon(id, 'Trạng thái đơn', 'tt', ['Nháp', 'Chờ xác nhận', 'Đã xác nhận', 'Đã hủy'])}${lcChon(id, 'Hàng bán', 'hang', ['Chưa giữ hàng', 'Chờ hàng', 'Sẵn sàng xuất', 'Đã xuất kho', 'Không có hàng'])}</div><div id="nxb-${id}">${bangDonSale(id)}</div></div>`;
  }
  function bangDonSale(id) {
    const f = S[id]; const q = K.boDau(f.tim); const ds = donToi().filter((d) => (!f.tt || d.tt === f.tt) && (!f.hang || N.ttHang(d) === f.hang) && (!q || K.boDau([d.ma, d.khach].concat(d.dong.map((x) => x.sku + ' ' + N.tenHang(x.sku))).join(' ')).includes(q))).sort((a, b) => String(b.ngay).localeCompare(String(a.ngay))); const p = phanTrang(id, ds);
    return bangHtml(['Đơn', 'Khách hàng', 'Kho phục vụ', 'Hàng', 'Trạng thái đơn', 'Hàng bán', 'Quà vật lý', 'Quà phần mềm', ''], p.hien.map((d) => `<tr><td>${lkCt(d.ma)}<div class="small muted">${ngay(d.ngay)}</div></td><td>${esc(d.khach)}</td><td>${esc(K.tenKho(d.kho))}</td><td>${dongDon(d)}</td><td>${tt(d.tt)}${d.choHuy ? `<div style="margin-top:3px;">${tt('Chờ hủy')}</div>` : ''}</td><td>${ttD(N.ttHang(d))}${chuaXuatDuoc(d)}</td><td>${ttD(N.ttQuaVL(d))}</td><td>${ttD(N.ttQuaSo(d))}</td><td><button type="button" class="btn btn-sm" onclick="KhoNXGD.moDon('${d.ma}')">Mở đơn</button></td></tr>`), 'Không có đơn theo bộ lọc này.', p.thanh);
  }
  let D = null; const skuBan = () => K.doc().skus.filter((s) => s.status === 'Đang dùng' && s.banChat === 'Vật lý' && (s.crm || []).length).flatMap((s) => s.crm.map((c) => [`${c}|${s.sku}`, `${(K.doc().spCrm.find((x) => x.ma === c) || {}).ten || c} - ${s.name}`]));
  const dichVuCrm = () => K.doc().spCrm.filter((c) => K.doc().skus.some((s) => s.banChat === 'Phần mềm' && (s.crm || []).includes(c.ma))).map((c) => c.ten);
  const skuQua = (pm) => K.doc().skus.filter((s) => s.status === 'Đang dùng' && (pm == null || (s.banChat === 'Phần mềm') === pm) && (s.banChat === 'Phần mềm' ? N.goi(s.sku) : K.doc().ton.some((t) => t.sku === s.sku && t.mucDich === 'gift')));
  function formDon(ma) {
    const d = ma ? N.don(ma) : null; D = d ? { ma, sua: d.tt !== 'Nháp', khach: d.khach, sdt: d.sdt, daiLy: d.daiLy, canHd: d.canHd, dichVu: d.dichVu.slice(), chonQua: K.saoChep(d.chonQua), serialCu: (d.daXuatTruoc || []).map((x) => x.serial || x.ma).join(', '), dong: ((d.tt === 'Nháp' && d.dongNhap) || d.dong).map((x) => ({ sku: x.sku, sl: x.sl, gia: x.gia, sp: x.sp || (K.sku(x.sku).crm || [])[0] || '' })) } : { ma: '', khach: '', sdt: '', daiLy: '', canHd: true, dichVu: [], chonQua: [], dong: [{ sku: '', sp: '', sl: 1, gia: 0 }] }; veDonForm();
  }
  function veDonForm() {
    const kho = D.ma ? N.don(D.ma).kho : N.khoPhucVu(D.daiLy); const khoa = D.sua ? 'disabled' : ''; const kc = D.sua && N.ycCapKhoa(N.don(D.ma)).length; const dl = K.doc().daiLy.filter((x) => x.trangThai === 'Đang hoạt động' || x.ma === 'DL-BN11');
    G.mo({ co: 'rong', giu: true, tieuDe: D.ma ? `Sửa đơn ${D.ma}` : 'Lập đơn nháp', phu: D.sua ? 'Lưu xong hệ thống tính lại giữ chỗ, quà và yêu cầu cấp hàng. Phiếu xuất chưa ghi sổ được sinh lại.' : 'Đơn nháp chỉ xem tồn, chưa giữ hàng.', than: `
      ${kc ? '<div class="kg-bao">Yêu cầu cấp hàng của đơn đã duyệt nên chỉ được tăng số lượng.</div>' : ''}
      <div class="kg-luoi">${o('Khách hàng', `<input id="nxDkhach" value="${esc(D.khach)}" ${khoa}>`, true)}${o('Số điện thoại', `<input id="nxDsdt" value="${esc(D.sdt)}" ${khoa}>`)}${o('Đơn của', `<select id="nxDdl" ${khoa} onchange="KhoNXGD.docDon();KhoNXGD.veDonForm()">${luaChon(dl.map((x) => [x.ma, `${x.ten} (cấp ${x.cap})`]), D.daiLy, 'Công ty bán trực tiếp')}</select>`)}${o('Kho phục vụ', `<input disabled value="${esc(kho ? K.tenKho(kho) : 'Đại lý chưa có kho phục vụ')}">`)}</div>
      <h4 class="kg-muc">Hàng bán</h4>${D.dong.map((x, i) => { const t = x.sku && kho ? tonBan(kho, x.sku) : null; return `<div class="nx-dong"><div class="nx-luoi"><div class="kg-o hai"><label for="nxDsp${i}">Sản phẩm</label><select id="nxDsp${i}" onchange="KhoNXGD.docDon();KhoNXGD.veDonForm()">${luaChon(skuBan(), `${x.sp}|${x.sku}`, 'Chọn sản phẩm')}</select></div><div class="kg-o"><label for="nxDsl${i}">Số lượng</label><input type="number" min="1" step="1" id="nxDsl${i}" value="${x.sl}"></div><div class="kg-o"><label>&nbsp;</label><button type="button" class="kg-lk" onclick="KhoNXGD.boDongDon(${i})">Bỏ dòng</button></div></div>${t ? `<div class="kg-goi">Kho phục vụ: tồn ${so(t.ton)}, đang giữ ${so(t.giu)}, <b>khả dụng ${so(t.kd)}</b>, đang về ${so(t.ve)}, trên đơn nháp ${so(t.nhap)}.</div>` : ''}</div>`; }).join('')}${nut('Thêm dòng hàng', 'themDongDon()', 'btn-sm')}
      ${D.sua ? '' : `<div class="kg-o"><label for="nxDsr">Serial thiết bị đã xuất kho trước đó (nếu có)</label><input id="nxDsr" value="${esc(D.serialCu || '')}" placeholder="Cách nhau bằng dấu phẩy"></div>`}
      ${D.sua ? '' : `<h4 class="kg-muc">Dịch vụ và quà</h4><div class="kg-luoi"><div class="kg-o"><label>Dịch vụ kèm đơn</label>${dichVuCrm().map((c) => `<label class="kg-chon"><input type="checkbox" name="nxDv" value="${esc(c)}" ${D.dichVu.includes(c) ? 'checked' : ''}><span>${esc(c)}</span></label>`).join('')}</div><div class="kg-o"><label>Hợp đồng</label><label class="kg-chon"><input type="checkbox" id="nxDhd" ${D.canHd ? 'checked' : ''}><span>Đơn cần hợp đồng có hiệu lực mới xuất kho</span></label></div>
      ${[['vl', false, 'Quà vật lý'], ['pm', true, 'Quà phần mềm']].map(([k, pm, t]) => { const c = D.chonQua.find((q) => K.laPhanMem(q.sku) === pm) || {}; return o(t, `<select id="nxQ${k}">${luaChon(skuQua(pm).map((s) => [s.sku, `${s.name} (còn ${so(kho ? N.khaDungQua(kho, s.sku, CT) + (pm || !N.cap1(kho) ? 0 : N.khaDungQua(kho, s.sku, N.chuRieng(kho))) : 0)})`]), c.sku, 'Không tặng')}</select>`) + o('Số lượng ' + K.chuan(t), `<input type="number" min="1" step="1" id="nxQ${k}sl" value="${c.sl || 1}">`); }).join('')}</div>`}`, chan: nut('Đóng', 'dongXl()') + nut(D.sua ? 'Lưu và tính lại' : 'Lưu đơn nháp', 'luuDon()', D.sua ? 'btn-primary' : '') + (D.sua ? '' : nut('Lưu và xác nhận đơn', 'luuDon(true)', 'btn-primary')) });
  }
  function docDon() {
    if (!D.sua) { Object.assign(D, { khach: gt('nxDkhach'), sdt: gt('nxDsdt'), daiLy: gt('nxDdl'), canHd: el('nxDhd').checked, serialCu: gt('nxDsr'), dichVu: Array.from(document.querySelectorAll('input[name=nxDv]:checked')).map((x) => x.value), chonQua: ['vl', 'pm'].filter((k) => gt('nxQ' + k)).map((k) => ({ sku: gt('nxQ' + k), sl: Number(gt(`nxQ${k}sl`)) })) }); }
    D.dong.forEach((x, i) => { const [sp, sku] = gt('nxDsp' + i).split('|'); x.sp = sp || ''; x.sku = sku || ''; x.sl = Number(gt('nxDsl' + i)); });
  }
  function themDongDon() { docDon(); D.dong.push({ sku: '', sp: '', sl: 1, gia: 0 }); veDonForm(); }
  function boDongDon(i) { docDon(); D.dong.splice(i, 1); veDonForm(); }
  function luuDon(xacNhan) {
    docDon(); if (!D.sua) D.dong = D.dong.filter((x, i) => x.sku || (D.dong.length > 1 && i) || !D.dichVu.length);
    const r = D.sua ? N.suaDon(D.ma, D.dong, nguoi()) : N.luuDonNhap(D, nguoi()); if (!r.ok) { baoLoi(r.loi); if (!D.dong.length) { D.dong = [{ sku: '', sp: '', sl: 1 }]; } return; }
    if (xacNhan) { xacNhanDon(r.don.ma); return; } veLai(); moDon(r.don.ma); toast(`Đã lưu ${r.don.ma}.`);
  }

  // =================== QUÀ TẶNG ===================
  const NGUOI_NHAN = ['Khách hàng', 'Nhân viên', 'Đại lý', 'Đối tác', 'Sự kiện'];
  function quaTang(id, kho, tuy) { st(id, { tab: 'yc', hinhThuc: '', loaiQua: '', tt: '', nhan: '' }); S[id].kho = kho; S[id].tuy = tuy || {}; BANG[id] = () => ({ yc: bangYcQua, xq: bangXuatQua, so: bangQuyen })[S[id].tab](id); return khung(id, () => veQua(id)); }
  const quaCuaKho = (kho) => K.doc().phieu.filter((p) => p.loai === 'ycQua' && p.kho === kho); const xqCuaKho = (kho) => K.doc().phieu.filter((p) => p.loai === 'xuatQua' && p.kho === kho);
  function veQua(id) {
    const f = S[id]; const c1 = N.cap1(f.kho); const yc = quaCuaKho(f.kho); const xq = xqCuaKho(f.kho); const n = f.tab === 'so' ? '' : quyen('lap', 'qua', f.kho) ? (f.tab === 'xq' && cd.trang.nhap ? nut('Nhập lại quà chưa dùng', 'sangHoanQua()') : '') + nut('Lập yêu cầu quà', `formQua('${id}','')`, 'btn-primary') : '';
    return dauTrang(c1 ? 'Quà tặng' : 'Quà tặng và quyền lợi số', '', n) + tabs(id, [['yc', 'Yêu cầu quà tặng', yc.length], ['xq', 'Xuất quà', xq.filter((p) => p.trangThai === 'Bản nháp').length]].concat(c1 ? [] : [['so', 'Sổ quyền lợi số']])) + (f.tab === 'so' ? veSo(id) : f.tab === 'xq' ? veXq(id, xq) : veYcQua(id, yc));
  }
  const cotNhan = (p) => `${esc(p.dich)}<div class="small muted">${esc((p.qua || {}).loaiNhan || '')}${(p.qua || {}).sdt ? ', ' + esc(cheSdt(p.qua.sdt)) : ''}</div>`;
  function veYcQua(id, ds) { const ct = [...new Set(ds.map((p) => (p.qua || {}).chuongTrinh).filter(Boolean))]; return the(id, 'tt', ['Nháp', 'Chờ duyệt', 'Đã duyệt', 'Từ chối', 'Hoàn tất'].map((t) => [t, t, so(ds.filter((p) => p.trangThai === t).length)])) + `<div class="card"><div class="kg-loc">${lcTim(id, 'Mã yêu cầu, quà, người nhận')}${lcChon(id, 'Hình thức tặng', 'hinhThuc', ['Kèm đơn', 'Độc lập'])}${lcChon(id, 'Loại quà', 'loaiQua', ['Vật lý', 'Phần mềm'])}${lcChon(id, 'Trạng thái', 'tt', K.TT_YEU_CAU)}${lcChon(id, 'Người nhận', 'nhan', NGUOI_NHAN)}${lcChon(id, 'Chương trình', 'ct', ct)}</div><div id="nxb-${id}">${bangYcQua(id)}</div></div>`; }
  function bangYcQua(id) {
    const f = S[id]; const q = K.boDau(f.tim); const goc = f.tuy && f.tuy.cuaToi ? K.doc().phieu.filter((p) => p.loai === 'ycQua' && (p.nguoiLap === nguoi() || (N.don((p.qua || {}).don || '') || {}).sale === nguoi())) : quaCuaKho(f.kho);
    const ds = goc.filter((p) => { const x = p.qua || {}; return (!f.hinhThuc || x.hinhThuc === f.hinhThuc) && (!f.loaiQua || x.loaiQua === f.loaiQua) && (!f.tt || p.trangThai === f.tt) && (!f.nhan || x.loaiNhan === f.nhan) && (!f.ct || x.chuongTrinh === f.ct) && (!q || K.boDau([p.ma, p.dich, x.don].concat(p.dong.map((d) => d.ten)).join(' ')).includes(q)); }); const p = phanTrang(id, ds);
    const coGia = ds.some((x) => K.thayTong(nguoi(), x));
    return bangHtml(['Mã yêu cầu', 'Hình thức', 'Quà', '#Số lượng', 'Người nhận', 'Chương trình'].concat(coGia ? ['#Giá trị'] : [], ['Trạng thái', '']), p.hien.map((x) => { const u = x.qua || {}; return `<tr><td>${lkPhieu(x.ma)}<div class="small muted">${ngay(x.ngayLap)}</div></td><td>${esc(u.hinhThuc || '-')}${u.don ? `<div>${lkCt(u.don)}</div>` : ''}</td><td>${esc(N.tenHang(u.sku || x.dong[0].sku))}<div class="small muted">${esc(u.loaiQua || '')}</div></td><td class="num">${so(N.tong(x.dong, (d) => d.sl))}</td><td>${cotNhan(x)}</td><td>${esc(u.chuongTrinh || '-')}</td>${coGia ? `<td class="num" style="white-space:nowrap;">${tienVon(x)}</td>` : ''}<td>${tt(x.trangThai)}${x.trangThai === 'Nháp' && u.thieu ? `<div class="small" style="color:#BE123C;">Thiếu ${so(u.thieu)}</div>` : ''}</td><td><button type="button" class="btn btn-sm" onclick="KhoGD.moPhieu('${x.ma}')">Xem</button></td></tr>`; }), 'Không có yêu cầu quà theo bộ lọc này.', p.thanh);
  }
  const quaKemDon = (p) => (p.qua || {}).hinhThuc === 'Kèm đơn';
  function veXq(id, ds) { const thang = new Date().toISOString().slice(0, 7); return the(id, 'tt', [['Bản nháp', 'Chờ giao', so(ds.filter((p) => p.trangThai === 'Bản nháp').length)], ['Đã ghi sổ', 'Đã giao', so(ds.filter((p) => p.trangThai === 'Đã ghi sổ').length)]].concat(K.xemGiaVon(nguoi()) ? [[null, 'Chi phí quà tháng này', tien(N.tong(ds.filter((p) => p.trangThai === 'Đã ghi sổ' && p.ngayGhiSo.startsWith(thang)), (p) => p.giaTri))]] : [])) + `<div class="card"><div class="kg-loc">${lcTim(id, 'Mã phiếu, quà, người nhận')}${lcChon(id, 'Trạng thái', 'tt', ['Bản nháp', 'Đã ghi sổ', 'Đã hủy'])}${lcChon(id, 'Hình thức tặng', 'hinhThuc', ['Kèm đơn', 'Độc lập'])}</div><div id="nxb-${id}">${bangXuatQua(id)}</div></div>`; }
  function bangXuatQua(id) {
    const f = S[id]; const q = K.boDau(f.tim); const ds = xqCuaKho(f.kho).filter((p) => (!f.tt || p.trangThai === f.tt) && (!f.hinhThuc || (p.qua || {}).hinhThuc === f.hinhThuc) && (!q || K.boDau([p.ma, p.dich].concat(p.dong.map((d) => d.ten)).join(' ')).includes(q))); const p = phanTrang(id, ds);
    const coGia = ds.some((x) => K.thayTong(nguoi(), x));
    return bangHtml(['Mã phiếu', 'Yêu cầu', 'Quà', '#Số lượng', 'Người nhận'].concat(coGia ? ['#Chi phí'] : [], ['Ngày giao', 'Trạng thái', '']), p.hien.map((x) => `<tr><td>${lkPhieu(x.ma)}</td><td>${x.yeuCauNguon ? lkPhieu(x.yeuCauNguon) : '-'}<div class="small muted">${esc((x.qua || {}).hinhThuc || '')}</div></td><td>${x.dong.map((d) => `<div>${esc(d.ten)}${N.cap1(x.kho) ? ` ${chuSoHuu(K.chuCua(d))}` : ''}</div>`).join('')}</td><td class="num">${so(N.tong(x.dong, (d) => d.sl))}</td><td>${cotNhan(x)}</td>${coGia ? `<td class="num" style="white-space:nowrap;">${tienVon(x)}</td>` : ''}<td>${ngayGio(x.ngayGhiSo)}</td><td>${tt(x.trangThai)}</td><td>${x.trangThai === 'Bản nháp' && quyen('xacNhan', 'qua', x.kho) ? (quaKemDon(x) ? `<button type="button" class="btn btn-sm" onclick="KhoNXGD.quetDon('${x.qua.don}')">Xuất cùng đơn</button>` : `<button type="button" class="btn btn-sm btn-primary" onclick="KhoNXGD.quetQua('${x.ma}')">Quét và giao</button>`) : `<button type="button" class="btn btn-sm" onclick="KhoGD.moPhieu('${x.ma}')">Xem</button>`}</td></tr>`), 'Không có phiếu xuất quà theo bộ lọc này.', p.thanh);
  }
  function sangHoanQua() { cd.trang.nhap(); moForm(cd.trang.idNhap, 'nhapHoan'); }
  let Q = null;
  function formQua(id, ma, macDinh) {
    const p = ma ? K.phieu(ma) : null; const kho = p ? p.kho : id && S[id] && S[id].kho ? S[id].kho : K.KHO0;
    Q = p ? Object.assign({ ma, kho, nguoiNhan: p.dich, lyDo: p.lyDo, chu: CT }, p.qua) : Object.assign({ ma: '', hinhThuc: 'Độc lập', loaiQua: 'Vật lý', kho, don: '', loaiNhan: '', nguoiNhan: '', sdt: '', chuongTrinh: '', sku: '', sl: 1, chu: CT, lyDo: '' }, macDinh || {}); veFormQua();
  }
  // Nhân viên, đại lý đã có trong hệ thống thì chọn; người ngoài và sự kiện mới gõ tên
  function oNguoiNhan() {
    const ds = Q.loaiNhan === 'Nhân viên' ? K.doc().nguoiDung.map((x) => x.ten) : Q.loaiNhan === 'Đại lý' ? K.doc().daiLy.map((x) => x.ten) : null;
    if (!ds) return o('Tên người nhận hoặc sự kiện', `<input id="nxGnn" value="${esc(Q.nguoiNhan)}">`, true);
    if (Q.nguoiNhan && !ds.includes(Q.nguoiNhan)) ds.push(Q.nguoiNhan);
    return o(Q.loaiNhan === 'Đại lý' ? 'Đại lý nhận' : 'Nhân viên nhận', `<select id="nxGnn">${luaChon(ds, Q.nguoiNhan, 'Chọn')}</select>`, true);
  }
  function doiNguoiNhan() { docQua(); Q.loaiNhan = gt('nxGln'); Q.nguoiNhan = ''; veFormQua(); }
  function veFormQua() {
    const kem = Q.hinhThuc === 'Kèm đơn'; const pm = Q.loaiQua === 'Phần mềm'; const d = kem && Q.don ? N.don(Q.don) : null; const kho = d ? d.kho : Q.kho; const toi = K.nguoi(nguoi()); const sale = toi.vaiTro.includes('Sale'); const c1 = N.cap1(kho); const bat = (K.doc().quyenKhoCap1[kho] || {}).gift;
    const con = (s) => N.khaDungQua(kho, s, Q.chu) + (kem && c1 && !pm ? N.khaDungQua(kho, s, N.chuRieng(kho)) : 0); const don = N.nx().don.filter((x) => N.donDangGiu(x) && (sale ? x.sale === nguoi() : x.kho === Q.kho)); const g = pm && Q.sku ? N.goi(Q.sku) : null;
    G.mo({ co: 'rong', giu: true, tieuDe: Q.ma ? `Sửa yêu cầu ${Q.ma}` : 'Lập yêu cầu quà tặng', phu: 'Mỗi yêu cầu một loại quà. Đủ quà thì giữ ngay khi gửi, không giữ một phần.', than: `<div class="kg-luoi">
      ${o('Hình thức tặng', `<select id="nxGht" onchange="KhoNXGD.docQua(true)" ${Q.ma ? 'disabled' : ''}>${luaChon(['Độc lập', 'Kèm đơn'], Q.hinhThuc)}</select>`, true)}${o('Loại quà', `<select id="nxGlq" onchange="KhoNXGD.docQua(true)">${luaChon(['Vật lý', 'Phần mềm'], Q.loaiQua)}</select>`, true)}
      ${kem ? o('Đơn CRM', `<select id="nxGdon" onchange="KhoNXGD.docQua(true)">${luaChon(don.map((x) => [x.ma, `${x.ma} - ${x.khach}`]), Q.don, 'Chọn đơn')}</select>`, true) + o('Khách hàng, kho xuất', `<input disabled value="${esc(d ? `${d.khach}, ${K.tenKho(d.kho)}` : 'Lấy từ đơn')}">`)
        : `${o('Kho xuất', `<select id="nxGkho" onchange="KhoNXGD.docQua(true)">${luaChon(K.doc().khos.filter((k) => k.trangThai === 'Đang dùng' && toi.kho.includes(k.ma)).map((k) => [k.ma, k.ten]), Q.kho)}</select>`, true)}${o('Người nhận là', `<select id="nxGln" onchange="KhoNXGD.doiNguoiNhan()">${luaChon(NGUOI_NHAN, Q.loaiNhan, 'Chọn')}</select>`, true)}${oNguoiNhan()}${o('Số điện thoại', `<input id="nxGsdt" value="${esc(Q.sdt)}">`)}`}
      ${c1 && !kem && !pm ? o('Lấy quà của', `<select id="nxGchu" onchange="KhoNXGD.docQua(true)">${luaChon([[CT, 'Công ty']].concat(bat ? [[N.chuRieng(kho), N.chuRieng(kho) + ' (quà riêng)']] : []), Q.chu)}</select>`, true) : ''}
      ${o(pm ? 'Gói phần mềm' : 'Quà', `<select id="nxGsku" onchange="KhoNXGD.docQua(true)">${luaChon(skuQua(pm).map((s) => [s.sku, `${s.name} (còn ${so(con(s.sku))})`]), Q.sku, 'Chọn quà')}</select>`, true)}${o('Số lượng', `<input type="number" min="1" step="1" id="nxGsl" value="${Q.sl}" oninput="KhoNXGD.docQua();KhoNXGD.kiemTraQua()">`, true)}
      ${o('Chương trình', `<input id="nxGct" value="${esc(Q.chuongTrinh)}">`)}${o('Lý do tặng', `<input id="nxGld" value="${esc(Q.lyDo)}">`, true)}</div>${g ? `<div class="kg-goi" style="margin-top:8px;">${g.kieu === 'Tự cấp' ? `Gói tự cấp, hạn mức ${so(g.hanMuc)} quyền.` : 'Gói có số lượng hữu hạn trong Sổ quyền lợi số.'} Thời hạn mỗi gói ${g.thoiHan} tháng.</div>` : ''}<div id="nxGkt" style="margin-top:12px;"></div>`, chan: nut('Đóng', 'dongXl()') + nut('Lưu nháp', 'guiQua(true)') + nut('Gửi yêu cầu', 'guiQua(false)', 'btn-primary') }); kiemTraQua();
  }
  function docQua(veLaiForm) {
    const cu = Q.loaiQua; if (el('nxGht')) Q.hinhThuc = gt('nxGht'); Q.loaiQua = gt('nxGlq'); if (el('nxGdon')) Q.don = gt('nxGdon'); if (el('nxGkho')) { const k = gt('nxGkho'); if (k !== Q.kho) Q.chu = CT; Q.kho = k; Q.loaiNhan = gt('nxGln'); Q.nguoiNhan = gt('nxGnn'); Q.sdt = gt('nxGsdt'); } if (el('nxGchu')) Q.chu = gt('nxGchu');
    Q.sku = cu !== Q.loaiQua ? '' : gt('nxGsku'); Q.sl = Number(gt('nxGsl')); Q.chuongTrinh = gt('nxGct'); Q.lyDo = gt('nxGld'); if (veLaiForm) veFormQua();
  }
  function kiemTraQua() {
    const d = Q.hinhThuc === 'Kèm đơn' ? N.don(Q.don) : null; const kho = d ? d.kho : Q.kho; const x = el('nxGkt'); if (!x || !Q.sku || !(Q.sl > 0)) { if (x) x.innerHTML = ''; return; }
    const con = N.khaDungQua(kho, Q.sku, Q.chu) + (d && N.cap1(kho) && Q.loaiQua !== 'Phần mềm' ? N.khaDungQua(kho, Q.sku, N.chuRieng(kho)) : 0); const gia = N.giaQua(kho, Q.sku, Q.chu) * Q.sl; const du = con >= Q.sl;
    x.innerHTML = `<div class="${du ? 'kg-tin' : 'kg-bao'}">${du ? `Đủ quà, còn ${so(con)}.` : `Chỉ còn ${so(con)}, thiếu ${so(Q.sl - con)}. ${d ? 'Đổi quà khác hoặc không tặng kèm.' : N.cap1(kho) && Q.loaiQua !== 'Phần mềm' ? 'Gửi thì yêu cầu ở trạng thái Nháp và hệ thống xin cấp thêm từ kho cấp 0.' : 'Gửi thì yêu cầu ở trạng thái Nháp, chờ nhập bổ sung hoặc chuyển mục đích.'}`} ${K.xemGiaVon(nguoi()) ? `Giá trị ${tien(gia)}. ` : ''}${d ? (gia <= N.hanMucCon(d) && gia < ((K.cauHinhCho(K.doc(), 'ycQua', kho) || {}).nguong || K.NGUONG_GOC) ? 'Trong hạn mức của đơn, không cần duyệt.' : `Vượt hạn mức ${tien(N.nx().cauHinh.hanMucQua)} mỗi đơn, phải duyệt.`) : 'Quà độc lập luôn phải duyệt.'}</div>`;
  }
  const tinQua = (r) => (r.nhap ? `Đã lưu nháp ${r.phieu.ma}.` : r.thieu ? `${r.phieu.ma} thiếu quà nên ở trạng thái Nháp.` : r.tuDuyet ? `${r.phieu.ma} trong hạn mức, đã duyệt.` : `Đã giữ quà và gửi duyệt ${r.phieu.ma}.`);
  function guiQua(nhap) { docQua(); const r = N.taoYcQua(Q, nguoi(), nhap); if (!r.ok) { baoLoi(r.loi); return; } G.ganSao(r, Q.saoTu); veLai(); G.moPhieu(r.phieu.ma); toast(tinQua(r)); }
  function formDoiQua(ma) { const p = K.phieu(ma); const pm = p.qua.loaiQua === 'Phần mềm'; G.mo({ tang: 2, co: 'hep', giu: true, tieuDe: `Đổi quà của ${ma}`, phu: `Đang tặng ${so(p.qua.sl)} ${esc(N.tenHang(p.qua.sku))}${K.xemGiaVon(nguoi(), p) ? `, ${tien(p.giaTri)}` : ''}.`, than: o(pm ? 'Gói thay thế' : 'Quà thay thế', `<select id="nxDq">${luaChon(skuQua(pm).map((s) => [s.sku, `${s.name} (còn ${so(N.khaDungQua(p.kho, s.sku, p.qua.chu))}${K.xemGiaVon(nguoi()) ? `, ${tien(N.giaQua(p.kho, s.sku, p.qua.chu))}` : ''})`]), '', 'Chọn quà')}</select>`, true) + `<div style="height:10px;"></div>${o('Số lượng', `<input type="number" min="1" step="1" id="nxDqsl" value="${p.qua.sl}">`, true)}<div class="kg-goi">${p.trangThai === 'Đã duyệt' ? `Quà mới không vượt ${p.qua.don ? 'hạn mức hoặc ' : ''}giá trị đã duyệt thì không phải duyệt lại.` : 'Quà mới được kiểm tra và giữ lại như yêu cầu mới.'}</div>`, chan: `<button type="button" class="btn" onclick="KhoGD.dong(2)">Đóng</button>${nut('Đổi quà', `xongDoiQua('${ma}')`, 'btn-primary')}` }); }
  function xongDoiQua(ma) { const r = N.doiQua(ma, gt('nxDq'), Number(gt('nxDqsl')), nguoi()); if (!r.ok) { baoLoi(r.loi, 2); return; } G.dong(2); veLai(); const d = r.phieu.qua.don; if (d) moDon(d); else G.moPhieu(ma); toast(tinQua(r)); }
  function khongTang(ma) { const p = K.phieu(ma); const r = N.khongTangKem(ma, nguoi()); if (!r.ok) { baoLoi(r.loi); return; } veLai(); moDon(p.qua.don); toast('Đơn ghi không tặng kèm, đã nhả quà.'); }
  function formThemQua(ma) { formQua('', '', { hinhThuc: 'Kèm đơn', don: ma, lyDo: 'Quà kèm đơn ' + ma }); }
  function quaSale(id) { const f = st(id, { tab: 'yc', hinhThuc: '', loaiQua: '', tt: '', nhan: '' }); f.tuy = { cuaToi: true }; BANG[id] = () => bangYcQua(id); return khung(id, () => { S[id].tuy = { cuaToi: true }; const can = donToi().filter((d) => N.donDangGiu(d) && N.quaMo(d, 'Vật lý').some((q) => ['Nháp', 'Từ chối'].includes(q.trangThai) || (q.trangThai === 'Chờ duyệt' && !d.choQua))); return dauTrang('Quà kèm đơn', `Quà trong hạn mức ${tien(N.nx().cauHinh.hanMucQua)} mỗi đơn thì tự duyệt, vượt thì phải duyệt.`, nut('Lập yêu cầu quà', "formQua('','')", 'btn-primary')) + (can.length ? `<div class="kg-bao">Cần chọn cách xử lý quà cho đơn: ${can.map((d) => lkCt(d.ma)).join(', ')}.</div>` : '') + `<div class="card"><div class="kg-loc">${lcTim(id, 'Mã yêu cầu, đơn, khách hàng')}${lcChon(id, 'Hình thức tặng', 'hinhThuc', ['Kèm đơn', 'Độc lập'])}${lcChon(id, 'Loại quà', 'loaiQua', ['Vật lý', 'Phần mềm'])}${lcChon(id, 'Trạng thái', 'tt', K.TT_YEU_CAU)}</div><div id="nxb-${id}">${bangYcQua(id)}</div></div>`; }); }

  // =================== SỔ QUYỀN LỢI SỐ ===================
  const TT_LOC = ['Đã giữ', 'Đang cấp', 'Lỗi cấp', 'Chưa xác định', 'Đã cấp', 'Đã kích hoạt', 'Hết hạn', 'Đã thu hồi'];
  function veSo(id) {
    const f = S[id]; const c1 = N.cap1(f.kho); const lap = quyen('xacNhan', 'qua', f.kho) && !c1; const ds = N.nx().goi; const bo = N.nx().doiSoat[0]; const cua = N.nx().quyen.filter((x) => x.kho === f.kho);
    return (c1 ? `<div class="kg-tin">Gói do công ty cấp. Đại lý xem quyền đã cấp cho khách của mình, không cộng vào tồn kho.</div>${the(id, 'tt', ['Đã giữ', 'Đang cấp', 'Đã cấp', 'Đã kích hoạt', 'Hết hạn'].map((t) => [t, t, so(N.tong(cua.filter((x) => x.tt === t), (x) => x.sl))]))}` : `<div class="card"><div class="card-body"><h3 class="kg-muc">Số dư từng gói</h3><div class="kg-goi" style="margin-bottom:8px;">Quyền lợi số theo dõi riêng, không cộng vào tồn kho.</div><div class="kg-cuon nx-goiso"><table class="kg-bang"><thead><tr><th>Gói</th><th>Nhà cung cấp</th><th>Thời hạn mỗi gói</th><th class="so">Tổng quyền</th>${['Khả dụng', 'Đã giữ', 'Đang cấp', 'Lỗi, chưa rõ', 'Đã cấp', 'Đã kích hoạt', 'Hết hạn', 'Đã thu hồi'].map((x) => `<th class="so">${x}</th>`).join('')}</tr></thead><tbody>${ds.map((g) => { const x = N.soDuGoi(g); return `<tr><td><b>${esc(g.ten)}</b><div class="kg-goi">${g.kieu === 'Tự cấp' ? 'Tự cấp theo hạn mức' : 'Số lượng hữu hạn'}. ${g.thuHoi ? 'Được thu hồi' : 'Không thu hồi'}</div></td><td>${esc(g.ncc)}</td><td>${g.thoiHan} tháng</td><td class="so">${so(x.tong)}</td><td class="so"><b>${so(x.khaDung)}</b></td><td class="so">${so(x['Đã giữ'])}</td><td class="so">${so(x['Đang cấp'])}</td><td class="so">${so(x['Lỗi cấp'] + x['Chưa xác định'])}</td><td class="so">${so(x['Đã cấp'])}</td><td class="so">${so(x['Đã kích hoạt'])}</td><td class="so">${so(x['Hết hạn'])}</td><td class="so">${so(x['Đã thu hồi'])}</td></tr>`; }).join('')}</tbody></table></div>
      ${lap ? `<div class="nx-nut" style="margin-top:12px;">${cd.trang.nhap ? nut('Tiếp nhận quyền', 'sangQuyen()') : ''}${nut('Đối soát với nhà cung cấp', `doiSoat('${id}')`)}${nut('Khai báo gói', 'formGoi()')}</div>` : ''}${bo ? `<div class="${bo.lech.length ? 'kg-bao' : 'kg-tin'}" style="margin:12px 0 0;">Đối soát ${ngayGio(bo.luc)}: ${so(bo.soDong)} quyền, ${bo.lech.length ? `lệch ${so(bo.lech.length)}. Sổ giữ nguyên, xử lý từng quyền.<ul>${bo.lech.map((x) => `<li>${esc(x.ma)}: sổ ghi ${esc(K.chuan(x.so))}, nhà cung cấp báo ${esc(K.chuan(x.ncc))}.</li>`).join('')}</ul>` : 'không lệch.'}</div>` : ''}</div></div>`) + `<div class="card"><div class="kg-loc">${lcTim(id, 'Mã quyền, người nhận, chứng từ')}${lcChon(id, 'Gói', 'goi', ds.map((g) => [g.sku, g.ten]))}${lcChon(id, 'Trạng thái', 'tt', TT_LOC)}</div><div id="nxb-${id}">${bangQuyen(id)}</div></div>`;
  }
  function bangQuyen(id) {
    const f = S[id]; const q = K.boDau(f.tim); const c1 = N.cap1(f.kho); const ds = N.nx().quyen.filter((x) => TT_LOC.includes(x.tt) && (!c1 || x.kho === f.kho) && (!f.goi || x.sku === f.goi) && (!f.tt || x.tt === f.tt) && (!q || K.boDau([x.ma, x.nguoiNhan, x.yc, x.don].join(' ')).includes(q))); const p = phanTrang(id, ds);
    return bangHtml(['Mã quyền', 'Gói', '#Số quyền', 'Người nhận', 'Chứng từ nguồn', 'Ngày cấp', 'Kích hoạt', 'Hết hạn', 'Trạng thái', ''], p.hien.map((x) => `<tr><td class="kg-ma">${esc(x.ma)}</td><td>${esc(N.goi(x.sku).ten)}</td><td class="num">${so(x.sl)}</td><td>${esc(x.nguoiNhan)}</td><td>${lkCt(x.yc || x.don)}</td><td>${ngay(x.capLuc)}</td><td>${ngay(x.kichHoat)}</td><td>${ngay(x.hetHan)}</td><td>${ttD(x.tt)}${x.doiSoatLai ? '<div class="small muted">Chờ đối soát lại</div>' : ''}</td><td><button type="button" class="btn btn-sm" onclick="KhoNXGD.moQuyen('${x.ma}')">Xem</button></td></tr>`), 'Không có quyền nào theo bộ lọc này.', p.thanh);
  }
  function moQuyen(ma) {
    const q = N.quyen(ma); const g = N.goi(q.sku); const lam = quyen('xacNhan', 'qua', K.KHO0); const n = []; const doi = q.tt === 'Chưa xác định' || q.doiSoatLai; const th = N.duocThuHoi(q);
    if (lam) { if (q.tt === 'Lỗi cấp') n.push(nut(`Thử lại lần ${q.lan + 1}`, `thuLai('${ma}')`, 'btn-primary')); if (q.tt === 'Đã cấp') n.push(nut('Ghi nhận kích hoạt', `kichHoat('${ma}')`)); if (th.ok) n.push(nut('Thu hồi quyền', `formThuHoi('${ma}')`, 'btn-danger')); }
    G.mo({ ben: true, tieuDe: `Quyền ${ma}`, phu: ttD(q.tt), than: `<div class="kg-kv"><div><span>Gói</span>${esc(g.ten)}</div><div><span>Nhà cung cấp</span>${esc(g.ncc)}</div><div><span>Số quyền</span>${so(q.sl)}</div><div><span>Thời hạn mỗi gói</span>${g.thoiHan} tháng</div><div><span>Người nhận</span>${esc(q.nguoiNhan)}</div><div><span>Chứng từ nguồn</span>${lkCt(q.yc || q.don)}</div><div><span>Mã giao dịch</span>${esc(q.gd || '-')}</div><div><span>Số lần gửi</span>${so(q.lan)} / ${N.nx().cauHinh.soLanThu}</div><div><span>Ngày cấp</span>${ngayGio(q.capLuc)}</div><div><span>Kích hoạt, hết hạn</span>${ngay(q.kichHoat)}, ${ngay(q.hetHan)}</div></div>
      ${lam && ['Đang cấp', 'Chưa xác định'].includes(q.tt) ? `<h4 class="kg-muc">${doi ? 'Kết quả đối soát' : 'Kết quả nhà cung cấp trả về'}</h4><div class="kg-goi" style="margin-bottom:8px;">${doi ? 'Chưa rõ kết quả thì giữ quyền, không cấp lại.' : 'Chọn một kết quả để thử từng nhánh xử lý.'}</div><div class="nx-nut">${nut('Đã cấp', `ketQua('${ma}','dat')`, 'btn-sm')}${nut('Thất bại', `ketQua('${ma}','thatBai')`, 'btn-sm')}${nut('Chưa rõ', `ketQua('${ma}','chuaRo')`, 'btn-sm')}</div>` : ''}${!th.ok && ['Đã cấp', 'Đã kích hoạt'].includes(q.tt) ? `<div class="kg-goi" style="margin-top:10px;">${esc(th.loi)}</div>` : ''}
      <h4 class="kg-muc">Lịch sử</h4>${lsHtml(q.log.map((x) => Object.assign({}, x)))}`, chan: n.join('') });
  }
  const viecQuyen = (r, ma, tin) => { if (!r.ok) { baoLoi(r.loi); return; } veLai(); moQuyen(ma); toast(tin); };
  const ketQua = (ma, kq) => { const r = N.ketQuaCap(ma, kq, nguoi()); viecQuyen(r, ma, r.ok ? `Quyền ${ma}: ${r.quyen.tt === 'Đã nhả' ? 'hết lượt thử, đã nhả quyền' : K.chuan(r.quyen.tt)}.` : ''); };
  const thuLai = (ma) => viecQuyen(N.thuLai(ma, nguoi()), ma, 'Đã gửi lại với cùng mã giao dịch.');
  const kichHoat = (ma) => viecQuyen(N.kichHoat(ma), ma, 'Đã ghi nhận kích hoạt.');
  function formThuHoi(ma) { const g = N.goi(N.quyen(ma).sku); G.hoiLyDo({ tieuDe: `Thu hồi quyền ${ma}`, phu: `Thực hiện qua ${g.ncc}. ${g.dungLai ? 'Quyền dùng lại được nên hoàn số dư.' : 'Không hoàn số dư.'}`, truoc: g.kySo ? o('Số văn bản của thuê bao hoặc căn cứ luật định', '<input id="nxVb">', true) + '<div style="height:10px;"></div>' : '', nut: 'Thu hồi', xong: (l) => { const r = N.thuHoi(ma, nguoi(), l, gt('nxVb')); if (r.ok) viecQuyen(r, ma, `Đã thu hồi ${ma}.`); return r; } }); }
  function doiSoat(id) { const b = N.doiSoat(nguoi()); ve(id); toast(b.lech.length ? `Đối soát xong, lệch ${b.lech.length} quyền.` : 'Đối soát xong, không lệch.', b.lech.length ? 'warning' : 'success'); }
  function formGoi() {
    const ds = K.doc().skus.filter((s) => s.banChat === 'Phần mềm' && s.status === 'Đang dùng' && !N.goi(s.sku));
    G.mo({ giu: true, tieuDe: 'Khai báo gói quyền lợi số', phu: 'Chọn SKU phần mềm đã có trong danh mục rồi khai báo cách cấp.', than: ds.length ? `<div class="kg-luoi">${o('SKU phần mềm', `<select id="nxGoSku">${luaChon(ds.map((s) => [s.sku, `${s.sku} - ${s.name}`]), '', 'Chọn SKU')}</select>`, true, 'ca')}${o('Nhà cung cấp', '<input id="nxGoNcc">', true)}${o('Cách cấp', `<select id="nxGoKieu">${luaChon([['Hữu hạn', 'Số lượng hữu hạn'], ['Tự cấp', 'Tự cấp theo hạn mức']], 'Hữu hạn')}</select>`, true)}${o('Hạn mức nếu tự cấp', '<input type="number" min="0" id="nxGoHm" value="0">')}${o('Thời hạn mỗi gói (tháng)', '<input type="number" min="1" id="nxGoTh" value="12">', true)}${o('Giá trị mỗi gói', '<input type="number" min="0" id="nxGoGia" value="0">', true)}<div class="kg-o ca"><label class="kg-chon"><input type="checkbox" id="nxGoTd"><span>Được thu hồi</span></label><label class="kg-chon"><input type="checkbox" id="nxGoDl"><span>Thu hồi xong dùng lại được, hoàn số dư</span></label></div></div>` : '<div class="kg-trong">Mọi SKU phần mềm đang dùng đều đã khai báo gói. Cần gói mới thì Quản trị tạo SKU phần mềm trước.</div>', chan: nut('Đóng', 'dongXl()') + (ds.length ? nut('Lưu gói', 'luuGoi()', 'btn-primary') : '') });
  }
  function luuGoi() { const r = N.khaiBaoGoi({ sku: gt('nxGoSku'), ncc: gt('nxGoNcc'), kieu: gt('nxGoKieu'), hanMuc: Number(gt('nxGoHm')), thoiHan: Number(gt('nxGoTh')), gia: Number(gt('nxGoGia')), thuHoi: el('nxGoTd').checked, dungLai: el('nxGoDl').checked }); if (!r.ok) { baoLoi(r.loi); return; } G.dong(1); veLai(); toast(`Đã khai báo ${r.goi.ten}.`); }
  function sangQuyen() { cd.trang.nhap(); moForm(cd.trang.idNhap, 'nhapQuyen'); }
  function soQuyen(id, kho) { st(id, { tab: 'so', tt: '', goi: '' }); S[id].kho = kho; BANG[id] = () => bangQuyen(id); return khung(id, () => dauTrang('Sổ quyền lợi số', '') + veSo(id)); }

  // Số việc cần làm, dùng cho huy hiệu trên menu
  const dem = {
    ton: (kho) => N.dsTon(kho).filter((r) => ['Báo hết', 'Sắp hết'].includes(r.tt) && (!K.chiNoiBo(nguoi()) || r.mucDich === 'internal')).length,
    nhap: (kho) => phieuNhap(kho).filter((p) => ['Chờ duyệt', 'Đã xác nhận', 'Từ chối'].includes(p.trangThai)).length,
    xuat: (kho) => ({ sanSang: donCuaKho(kho).filter(coXuat).length, thieu: donCuaKho(kho).filter((d) => N.thieuCua(d)).length }),
    qua: (kho) => quaCuaKho(kho).filter((p) => p.trangThai === 'Chờ duyệt').length + xqCuaKho(kho).filter((p) => p.trangThai === 'Bản nháp' && !quaKemDon(p)).length
  };
  G.themPhieu = phanPhieu;
  global.KhoNXGD = { xemLech, doiNguoiNhan,
    ve, caiDat, dat, datVe, boLoc, doiTab, tonKho, xemKho, lamMoiTon, xuatTon, moTon, moTonLoai, datXt, nhapKho, moForm, dongForm, ff, fd, doiNguon, chonGoc, hoanMa, themDong, boDong, serialMau, goiHang, chonHang, quetHang, skuNhanh, ganVaoSku, xongGan, guiForm,
    moExcel, dongXl, taiMauXl, dienXl, docTepXl, kiemXl, nhanXl, suaNhap, nhapLaiQua, moBanGiao, inTemPhieu, inTemDong, inPhieu, xuatPhieu,
    xuatBan, quetDon, xacNhanXuat, quetQua, xacNhanGiao, moDon, sangNhap, xacNhanDon, banGiao, kyHd, rutHuy, choQua, huyDon, ycHuyCap, donSale, formDon, veDonForm, docDon, themDongDon, boDongDon, luuDon,
    quaTang, sangHoanQua, formQua, docQua, kiemTraQua, guiQua, formDoiQua, xongDoiQua, khongTang, formThemQua, quaSale, soQuyen, moQuyen, ketQua, thuLai, kichHoat, formThuHoi, doiSoat, sangQuyen, formGoi, luuGoi, dem, chonTab, tabDang, locTon, xemDaXuat,
    khoi: { st, khung, S, BANG, phanTrang, lcTim, lcChon, lcNgay, trongNgay, bangHtml, the, tabs, lsHtml, lkCt, ngay }
  };
})(window);
