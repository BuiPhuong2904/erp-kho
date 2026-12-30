/* =====================================================================
   KHO - MÀN CẤP HÀNG, ĐỢT GIAO, THỰC NHẬN, NGOẠI LỆ, TRẢ HÀNG
   Dùng chung cho Kho cấp 0, Kho cấp 1 và Người duyệt. Quy tắc nằm ở kho_cap_hang.js.
   Trang gọi KhoCHGD.man('s6', kho, { tabThem }) để vẽ màn; chi tiết mở qua KhoGD.moPhieu(mã).
   ===================================================================== */
(function (global) {
  'use strict';
  const K = global.KhoChung; const N = global.KhoNX; const C = global.KhoCH; const G = global.KhoGD; const X = global.KhoNXGD.khoi;
  const { esc, tt, mucDich, o, luaChon, gt, toast, baoLoi, lkPhieu, el } = G; const { so, tien, ngayGio, KHO0, chuan } = K; const { tong, cap1, tenHang, laChiec, soDong, conDuong, CT } = N;
  const { st, khung, S, BANG, phanTrang, lcTim, lcChon, lcNgay, trongNgay, bangHtml, the, tabs, ngay } = X;
  const nguoi = () => G.nguoi();
  const nut = (chu, ham, kieu, them) => `<button type="button" class="btn ${kieu || ''}" ${them || ''} onclick="KhoCHGD.${ham}">${chu}</button>`;
  const nutNho = (chu, ham, kieu) => nut(chu, ham, 'btn-sm ' + (kieu || ''));
  const dmy = (d) => (d ? String(d).slice(0, 10).split('-').reverse().join('/') : '-');
  const hang = (x) => `<b>${esc(x.ten || tenHang(x.sku))}</b> <span class="kg-goi">${esc(x.sku)}</span>`;
  const duoc = (thaoTac, kho, md) => K.kiemQuyen(nguoi(), { thaoTac, nghiepVu: 'capHang', kho, mucDich: md }).ok;
  const bang = (dau, dong) => `<div class="kg-cuon"><table class="kg-bang"><thead><tr>${dau.map((x) => (x[0] === '#' ? `<th class="so">${x.slice(1)}</th>` : `<th>${x}</th>`)).join('')}</tr></thead><tbody>${dong.join('')}</tbody></table></div>`;
  const muc = (t) => `<h4 class="kg-muc">${t}</h4>`;
  const kv = (ds) => `<div class="kg-kv">${ds.filter(Boolean).map(([a, b, ca]) => `<div${ca ? ' style="grid-column:1/-1;"' : ''}><span>${a}</span>${b}</div>`).join('')}</div>`;
  const do1 = (t) => `<div class="small" style="color:#BE123C;">${esc(t)}</div>`;
  const tepTen = (id) => { const f = el(id); return f && f.files && f.files[0] ? f.files[0].name : ''; };
  const xong = (r, tin, ma) => { if (!r.ok) { baoLoi(r.loi); return false; } G.lamMoi(); if (ma) G.moPhieu(ma); toast(tin); return true; };
  function ttYc(p) {
    if (p.trangThai !== 'Hoàn tất') return tt(p.trangThai);
    return p.dong.length > 1 ? `${tt('Hoàn tất')}${p.dong.map((x, i) => `<div class="small muted">${esc(x.ten || tenHang(x.sku))}: ${so(C.thucNhan(p, i))}</div>`).join('')}` : tt('Hoàn tất', C.tenTt(p));
  }
  const nguonYc = (p) => (p.yeuCauNguon ? `${N.don(p.yeuCauNguon) ? 'Đơn' : 'Yêu cầu quà'} ${X.lkCt(p.yeuCauNguon)}` : C.laTra(p) ? 'Kho cấp 1 lập' : 'Bổ sung chủ động');
  const khoNgan = (ma) => { const k = K.kho(ma); return esc(k.cap === 0 ? 'Kho cấp 0' : k.donVi); };
  // Phiếu nhiều mặt hàng thì mỗi mặt hàng một dòng, cột chung gộp lại
  const hangBang = (ds, truoc, giua, sau) => { const r = ds.length > 1 ? ` rowspan="${ds.length}"` : ''; const td = (x) => `<td${r}>${x}</td>`; return ds.map((x, i) => `<tr>${i ? '' : truoc.map(td).join('')}<td>${esc(x.ten || tenHang(x.sku))} ${mucDich(x.mucDich)}</td>${giua(x, i).map((v) => (v[0] === '<' ? v : `<td class="num">${v}</td>`)).join('')}${i ? '' : sau.map(td).join('')}</tr>`).join(''); };
  const dongHang = (ds) => ds.map((x) => `<div>${esc(x.ten || tenHang(x.sku))} ${mucDich(x.mucDich)}</div>`).join('');

  // =================== MÀN CHÍNH ===================
  const MAN = {};
  function man(id, kho, them) {
    MAN[id] = Object.assign({ tabThem: [] }, them || {}); st(id, { tab: 'yc' }); S[id].kho = kho; BANG[id] = () => veBang(id); return khung(id, () => veMan(id));
  }
  function veMan(id) {
    const f = S[id]; const c1 = cap1(f.kho); const M = MAN[id]; const tb = C.thongBao(f.kho); const lap = c1 && duoc('lap', f.kho);
    const ds = [['yc', 'Yêu cầu cấp hàng', C.dsYc(f.kho, 'ycCapHang').length], ['dot', c1 ? 'Nhận và giao hàng' : 'Đợt giao', C.dsDotKho(f.kho).filter((d) => C.ttDot(d) !== 'Đã nhận').length], ['nl', 'Ngoại lệ', N.dsNgoaiLe().filter((e) => e.tt === 'Mở' && C.cuaKho(f.kho)(e)).length], ['tra', 'Trả hàng', C.dsYc(f.kho, 'ycTraHang').length]].concat(M.tabThem.map((t) => [t.ma, t.ten]));
    const n = nut(`Thông báo (${so(tb.length)})`, `moTb('${f.kho}')`) + (lap && f.tab === 'yc' ? nut('Tạo yêu cầu cấp hàng', `formYc('${f.kho}','ycCapHang')`, 'btn-primary') : lap && f.tab === 'tra' ? nut('Tạo yêu cầu trả hàng', `formYc('${f.kho}','ycTraHang')`, 'btn-primary') : '');
    const rieng = M.tabThem.find((t) => t.ma === f.tab);
    if (rieng && rieng.tuDau) return tabs(id, ds) + rieng.ve();
    return `<div class="page-header"><div><h1 class="page-title">Cấp hàng và trả hàng</h1><p class="page-desc">Hàng đi giữa kho cấp 0 và kho cấp 1. Hai kho cấp 1 không chuyển thẳng cho nhau.</p></div><div class="flex">${n}</div></div>${tabs(id, ds)}${rieng ? rieng.ve() : { yc: veYc, tra: veYc, dot: veDot, nl: veNl }[f.tab](id)}`;
  }
  const veBang = (id) => ({ yc: bangYc, tra: bangYc, dot: bangDot, nl: bangNl }[S[id].tab] || (() => ''))(id);
  const locChung = (id, goi, ttDs) => { const f = S[id]; return `<div class="kg-loc" style="grid-template-columns:repeat(auto-fit,minmax(130px,1fr));">${lcTim(id, goi)}${lcChon(id, 'Trạng thái', 'tt', ttDs)}${cap1(f.kho) ? '' : lcChon(id, 'Kho cấp 1', 'khoLoc', K.doc().khos.filter((k) => k.cap === 1).map((k) => [k.ma, k.ten]))}${lcChon(id, 'Mặt hàng', 'sku', K.doc().skus.filter((s) => s.banChat !== 'Phần mềm').map((s) => [s.sku, s.name]))}${lcNgay(id, 'Từ ngày', 'tu')}${lcNgay(id, 'Đến ngày', 'den')}</div>`; };
  const khop = (f, chuoi) => !f.tim || K.boDau(chuoi).includes(K.boDau(f.tim));
  const khungBang = (id, loc) => `<div class="card">${loc}<div id="nxb-${id}" class="nx-gon">${veBang(id)}</div></div>`;

  // ---------- Yêu cầu cấp, yêu cầu trả ----------
  const loaiTab = (f) => (f.tab === 'tra' ? 'ycTraHang' : 'ycCapHang');
  const NHANH = { 'Chờ duyệt': (p) => C.conCho(p) > 0 && K.buocDuyet(p) > 0, 'Chờ cấp': C.choCap, 'Đang vận chuyển': C.dangDi, 'Quá hạn': (p) => C.lyDoQuaHan(p).length > 0 };
  function veYc(id) {
    const f = S[id]; const ds = C.dsYc(f.kho, loaiTab(f)); const tra = f.tab === 'tra';
    return the(id, 'nhanh', Object.keys(NHANH).map((k) => [k, tra && k === 'Chờ cấp' ? 'Chờ gửi' : k, so(ds.filter(NHANH[k]).length), { 'Chờ duyệt': 'Gồm phần còn lại của yêu cầu đã duyệt một phần', 'Chờ cấp': tra ? 'Đã duyệt, kho cấp 1 chưa gửi' : 'Đã duyệt, chưa xuất', 'Đang vận chuyển': 'Còn hàng trên đường', 'Quá hạn': 'Quá hạn duyệt, giao hoặc xử lý' }[k]]))
      + khungBang(id, locChung(id, 'Mã yêu cầu, mã đơn, mặt hàng', K.TT_YEU_CAU.filter((t) => t !== 'Nháp' || cap1(f.kho)).map((t) => [t, t === 'Đang thực hiện' ? 'Đang thực hiện từng đợt' : t])));
  }
  function bangYc(id) {
    const f = S[id]; const tra = f.tab === 'tra'; const c1 = cap1(f.kho);
    const ds = C.dsYc(f.kho, loaiTab(f)).filter((p) => (!f.tt || p.trangThai === f.tt) && (!f.khoLoc || [p.kho, p.khoNhan].includes(f.khoLoc)) && (!f.sku || p.dong.some((x) => x.sku === f.sku)) && (!f.nhanh || NHANH[f.nhanh](p)) && trongNgay(f, p.ngayLap) && khop(f, [p.ma, p.yeuCauNguon, p.nguon, p.dich].concat(p.dong.map((x) => x.sku + ' ' + x.ten)).join(' '))).sort((a, b) => String(b.ngayLap).localeCompare(String(a.ngayLap)));
    const p = phanTrang(id, ds);
    return bangHtml(['Mã yêu cầu', c1 ? 'Nguồn' : tra ? 'Kho trả' : 'Kho nhận, nguồn'].concat(tra ? [] : ['Ngày cần'], ['Hàng', '#Yêu cầu', '#Duyệt', '#Đã xuất', '#Thực nhận'], tra ? [] : ['#Còn phải cấp'], ['Trạng thái', '']), p.hien.map((x) => {
      const s = x.dong.map((_y, i) => soDong(x, i)); const han = C.lyDoQuaHan(x); const cho = C.conCho(x) && C.MO.includes(x.trangThai) ? `<div class="small muted">Còn ${so(C.conCho(x))} chờ duyệt</div>` : '';
      return hangBang(x.dong, [`${lkPhieu(x.ma)}<div class="small muted">${ngay(x.ngayLap)}</div>`, c1 ? nguonYc(x) : tra ? khoNgan(x.kho) : `${khoNgan(x.khoNhan)}<div class="small muted">${nguonYc(x)}</div>`].concat(tra ? [] : [dmy(x.ngayCan)]), (_y, i) => [so(s[i].sl), so(s[i].duyet), so(s[i].xuat), so(C.thucNhan(x, i))].concat(tra ? [] : [so(s[i].con)]), [`${ttYc(x)}${cho}${han.map(do1).join('')}`, viecYc(x)]);
    }), tra ? 'Không có yêu cầu trả hàng theo bộ lọc này.' : 'Không có yêu cầu cấp hàng theo bộ lọc này.', p.thanh);
  }
  const taoDuocDot = (p) => C.MO.includes(p.trangThai) && C.soanDuoc(p).some((n) => n > 0) && duoc('xacNhan', p.kho);
  function viecYc(p) {
    if (p.trangThai === 'Nháp' && p.nguoiLap === nguoi()) return nutNho('Sửa', `formYc('','','${p.ma}')`, 'btn-primary');
    if (taoDuocDot(p)) return nutNho('Tạo đợt giao', `formDot('${p.ma}')`, 'btn-primary');
    return `<button type="button" class="btn btn-sm" onclick="KhoGD.moPhieu('${p.ma}')">Xem</button>`;
  }

  // ---------- Đợt giao ----------
  const TT_DOT = ['Đang chuẩn bị', 'Đang vận chuyển', 'Chờ xử lý ngoại lệ', 'Đã nhận'];
  function veDot(id) {
    const f = S[id]; const ds = C.dsDotKho(f.kho);
    return the(id, 'tt', TT_DOT.map((t) => [t, t, so(ds.filter((d) => C.ttDot(d) === t).length)])) + khungBang(id, locChung(id, 'Mã đợt, mã yêu cầu, Serial', TT_DOT));
  }
  const coNhan = (d) => d.trangThai === 'Đã ghi sổ' && d.dong.some((_x, j) => C.nhanDuoc(d, j) > 0) && duoc('xacNhan', d.dot.khoNhan);
  function viecDot(d) {
    if (d.trangThai === 'Bản nháp' && duoc('xacNhan', d.kho)) return nutNho('Quét và xuất', `moDot('${d.ma}')`, 'btn-primary');
    if (coNhan(d)) return nutNho('Nhận hàng', `formNhan('${d.ma}')`, 'btn-primary');
    return nutNho('Xem', `moDot('${d.ma}')`);
  }
  function bangDot(id) {
    const f = S[id]; const m = f.tim ? K.timMa(f.tim) : null;
    const ds = C.dsDotKho(f.kho).filter((d) => (!f.tt || C.ttDot(d) === f.tt) && (!f.khoLoc || [d.kho, d.dot.khoNhan].includes(f.khoLoc)) && (!f.sku || d.dong.some((x) => x.sku === f.sku)) && trongNgay(f, d.ngayGhiSo || d.ngayLap) && (khop(f, [d.ma, d.dot.yc].concat(d.dong.map((x) => x.sku + ' ' + x.ten)).join(' ')) || (m && d.dong.some((x) => (x.dsMa || []).includes(m.ma))))).sort((a, b) => String(b.ngayGhiSo || b.ngayLap).localeCompare(String(a.ngayGhiSo || a.ngayLap)));
    const p = phanTrang(id, ds);
    return bangHtml(['Mã đợt', 'Yêu cầu', 'Từ kho, đến kho', 'Hàng', '#Xuất', '#Nhận tốt', '#Hỏng', '#Trên đường', 'Dự kiến tới', 'Trạng thái', ''], p.hien.map((d) => hangBang(d.dong, [`${lkPhieu(d.ma)}<div class="small muted">${d.ngayGhiSo ? 'Xuất ' + ngay(d.ngayGhiSo) : 'Chưa xuất'}</div>`, `${lkPhieu(d.dot.yc)}<div class="small muted">${d.dot.tra ? 'Trả hàng' : 'Cấp hàng'}</div>`, `<div style="min-width:104px;">${khoNgan(d.kho)}<div class="small muted">đến ${khoNgan(d.dot.khoNhan)}</div></div>`], (x) => [so(x.sl - (x.ve || 0)), so(x.tot || 0), so(x.hong || 0), so(d.trangThai === 'Đã ghi sổ' ? conDuong(x) : 0)], [`${dmy(d.dot.duKien)}${C.lyDoQuaHan(d).map(do1).join('')}`, tt(C.ttDot(d)), viecDot(d)])), 'Không có đợt giao theo bộ lọc này.', p.thanh);
  }

  // ---------- Ngoại lệ ----------
  function buocNl(e) {
    if (e.tt === 'Đã đóng') return 'Đã xử lý xong'; const r = []; const cua = (t) => tong(e.cach.filter((c) => c.tt === t), (c) => c.sl - (c.daNhan || 0));
    if (C.conChon(e) > 0) r.push(`${so(C.conChon(e))} chờ kho cấp 0 chọn cách xử lý`);
    [['Chờ duyệt', 'chờ duyệt'], ['Chờ nhận', 'chờ hàng đến sau'], ['Chờ gửi trả', 'chờ gửi trả'], ['Đang gửi trả', 'đang gửi trả']].forEach(([t, s]) => { if (cua(t)) r.push(`${so(cua(t))} ${s}`); });
    return r.join(', ');
  }
  const LOAI_NL = Object.keys(C.CACH);
  function veNl(id) {
    const f = S[id]; const ds = N.dsNgoaiLe().filter(C.cuaKho(f.kho)).filter((e) => e.tt === 'Mở');
    return the(id, 'loai', LOAI_NL.map((l) => [l, l, so(ds.filter((e) => e.loai === l).length), 'Đang mở'])) + khungBang(id, locChung(id, 'Mã ngoại lệ, mã đợt, Serial', ['Mở', 'Đã đóng']));
  }
  function bangNl(id) {
    const f = S[id];
    const ds = N.dsNgoaiLe().filter(C.cuaKho(f.kho)).filter((e) => (!f.tt || e.tt === f.tt) && (!f.loai || e.loai === f.loai) && (!f.khoLoc || [e.khoGui, e.khoNhan].includes(f.khoLoc)) && (!f.sku || e.sku === f.sku) && trongNgay(f, e.luc) && khop(f, [e.ma, e.dot, e.yc, e.sku, tenHang(e.sku)].concat(e.dsMa, e.dsThay).join(' '))).sort((a, b) => (a.tt === b.tt ? String(b.luc).localeCompare(String(a.luc)) : a.tt === 'Mở' ? -1 : 1));
    const p = phanTrang(id, ds);
    return bangHtml(['Mã ngoại lệ', 'Đợt giao', 'Từ kho, đến kho', 'Loại', 'Hàng', '#Số lượng', 'Đang ở bước', 'Trạng thái', ''], p.hien.map((e) => `<tr><td>${lkPhieu(e.ma)}<div class="small muted">${ngayGio(e.luc)}</div></td><td>${lkPhieu(e.dot)}<div class="small muted">${lkPhieu(e.yc)}</div></td><td>${khoNgan(e.khoGui)}<div class="small muted">đến ${khoNgan(e.khoNhan)}</div></td><td>${tt(e.loai)}</td><td>${dongHang([e])}</td><td class="num"><b>${so(e.sl)}</b></td><td>${esc(buocNl(e))}${C.nlQuaHan(e) ? do1('Quá hạn xử lý') : ''}</td><td>${tt(e.tt)}</td><td>${nutNho(viecNl(e) ? 'Xử lý' : 'Xem', `moNl('${e.ma}')`, viecNl(e) ? 'btn-primary' : '')}</td></tr>`), 'Không có ngoại lệ theo bộ lọc này.', p.thanh);
  }
  const coTt = (e, t) => e.cach.some((c) => c.tt === t);
  const viecNl = (e) => e.tt === 'Mở' && ((C.conChon(e) > 0 && duoc('xacNhan', KHO0)) || (coTt(e, 'Chờ gửi trả') && duoc('xacNhan', e.khoNhan)) || (coTt(e, 'Đang gửi trả') && duoc('xacNhan', e.khoGui)));

  function moTb(kho) {
    const ds = C.thongBao(kho);
    G.mo({ ben: true, tieuDe: 'Thông báo cấp hàng', phu: esc(K.tenKho(kho)), than: ds.length ? `<ul class="kg-dong">${ds.map((x) => `<li>${lkPhieu(x.ma)} <span class="phu">${ngayGio(x.luc)}</span><div${x.muc === 'do' ? ' style="color:#BE123C;"' : ''}>${esc(x.tin)}</div></li>`).join('')}</ul>` : '<div class="kg-trong">Không có việc nào đang chờ.</div>' });
  }
  function dem(kho) { const ds = C.thongBao(kho); return { n: ds.length, gap: ds.some((x) => x.muc === 'do') }; }

  // =================== LẬP YÊU CẦU ===================
  let Y = null;
  const mdDuoc = (kho) => { const b = K.doc().quyenKhoCap1[kho] || {}; return ['sale'].concat(b.gift ? ['gift'] : [], b.internal ? ['internal'] : []); };
  function formYc(kho, loai, ma, them) {
    const p = ma ? K.phieu(ma) : null;
    if (p) Y = { ma, loai: p.loai, kho: C.laTra(p) ? p.kho : p.khoNhan, don: p.yeuCauNguon || '', ngayCan: p.ngayCan || '', lyDo: p.lyDo || '', dong: p.dong.map((x) => ({ sku: x.sku, mucDich: x.mucDich, sl: x.sl })) };
    else Y = Object.assign({ loai, kho, don: '', ngayCan: '', lyDo: '', dong: [{ sku: '', mucDich: 'sale', sl: '' }] }, them || {});
    veYcForm();
  }
  function docYc() { if (!Y || !el('chLyDo')) return; Y.lyDo = gt('chLyDo'); if (el('chNgayCan')) Y.ngayCan = gt('chNgayCan'); Y.dong.forEach((x, i) => { x.sku = gt('chSku' + i); x.mucDich = gt('chMd' + i); x.sl = gt('chSl' + i) === '' ? '' : Number(gt('chSl' + i)); }); }
  function doiYc() {
    docYc(); const tra = Y.loai === 'ycTraHang';
    Y.dong.forEach((x, i) => { const s = K.sku(x.sku); const e = el('chKd' + i); if (e) e.textContent = s ? `${tra ? 'Kho mình' : 'Kho cấp 0'} khả dụng: ${so(C.khaDungCua(tra ? Y.kho : KHO0, x.sku, x.mucDich))}${tra ? '' : `. Kho mình còn: ${so(C.khaDungCua(Y.kho, x.sku, x.mucDich))}`}` : ''; });
    const c = Y.dong.some((x) => x.sku && x.sl) ? C.kiemYc(Y, nguoi(), true).canh : []; el('chCanh').innerHTML = c.length ? `<div class="kg-bao"><ul>${c.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>` : '';
  }
  function themDongYc() { docYc(); Y.dong.push({ sku: '', mucDich: 'sale', sl: '' }); veYcForm(); }
  function boDongYc(i) { docYc(); Y.dong.splice(i, 1); veYcForm(); }
  function chonDonYc(ma) { docYc(); Y.don = ma; const d = N.don(ma); if (d) { Y.dong = [...new Set(d.dong.map((x) => x.sku))].map((sku) => ({ sku, mucDich: 'sale', sl: C.thieuTheoDon(d, sku) })).filter((x) => x.sl > 0); if (!Y.lyDo) Y.lyDo = `Đơn ${ma} thiếu hàng.`; } veYcForm(); }
  function veYcForm() {
    const tra = Y.loai === 'ycTraHang'; const md = mdDuoc(Y.kho); const st0 = K.doc();
    const skus = st0.skus.filter((s) => s.banChat !== 'Phần mềm' && s.status === 'Đang dùng' && (!tra || md.concat('internal').some((m) => C.khaDungCua(Y.kho, s.sku, m) > 0))).map((s) => [s.sku, `${s.name} (${s.sku})`]);
    const ds = C.donThieu(Y.kho).map((d) => [d.ma, `${d.ma} - ${d.khach}`]); if (Y.don && !ds.some((x) => x[0] === Y.don)) ds.push([Y.don, Y.don]);
    G.mo({
      co: 'rong', giu: true, tieuDe: `${Y.ma ? 'Sửa' : 'Tạo'} yêu cầu ${tra ? 'trả hàng về kho cấp 0' : 'cấp hàng'}${Y.ma ? ' ' + Y.ma : ''}`, phu: `${esc(K.tenKho(Y.kho))}. ${tra ? 'Chỉ trả hàng của công ty còn khả dụng. Hàng của khách bị hỏng thì lập phiếu sự cố.' : 'Kho cấp 0 duyệt rồi giao, có thể giao nhiều đợt.'}`,
      than: `<div class="nx-luoi">${tra ? '' : o('Đơn làm căn cứ', `<select onchange="KhoCHGD.chonDonYc(this.value)">${luaChon(ds, Y.don, 'Không gắn đơn')}</select>`, false, 'hai') + o('Ngày cần hàng', `<input type="date" id="chNgayCan" min="${C.ngayTinh(0)}" value="${esc(Y.ngayCan)}">`, true)}${o('Lý do', `<input id="chLyDo" maxlength="500" value="${esc(Y.lyDo)}" placeholder="${tra ? 'Ví dụ: bán chậm, dư sau chiến dịch' : 'Ví dụ: bổ sung tồn cho đợt bán cuối tháng'}">`, true, 'hai')}</div>
      ${muc('Hàng cần ' + (tra ? 'trả' : 'cấp'))}
      ${Y.dong.map((x, i) => `<div class="nx-dong"><div class="nx-luoi">${o('Mặt hàng', `<select id="chSku${i}" onchange="KhoCHGD.doiYc()">${luaChon(skus, x.sku, 'Chọn mặt hàng')}</select>`, true, 'hai')}${o('Mục đích', `<select id="chMd${i}" onchange="KhoCHGD.doiYc()">${luaChon(md.map((m) => [m, K.MUC_DICH[m]]), x.mucDich)}</select>`, true)}${o('Số lượng', `<input id="chSl${i}" type="number" min="1" step="1" value="${esc(x.sl)}" oninput="KhoCHGD.doiYc()">`, true)}</div><div style="display:flex;justify-content:space-between;gap:10px;"><span class="kg-goi" id="chKd${i}"></span>${Y.dong.length > 1 ? `<button type="button" class="kg-lk" onclick="KhoCHGD.boDongYc(${i})">Bỏ dòng</button>` : ''}</div></div>`).join('')}
      ${nutNho('Thêm mặt hàng', 'themDongYc()')}<div id="chCanh" style="margin-top:12px;"></div>`,
      chan: `${nut('Lưu nháp', 'guiYc(false)')}${nut('Gửi yêu cầu', 'guiYc(true)', 'btn-primary')}`
    }); doiYc();
  }
  function guiYc(gui) {
    docYc(); const r = C.luuYc(Y, nguoi(), gui);
    if (!r.ok) { baoLoi(r.loi); if (r.trung) el('kgLoi1').firstElementChild.insertAdjacentHTML('beforeend', `<div style="margin-top:6px;">Mở yêu cầu đã có: ${lkPhieu(r.trung)}</div>`); return; }
    G.ganSao(r, Y.saoTu);
    G.lamMoi(); G.moPhieu(r.phieu.ma); toast(gui ? `Đã gửi yêu cầu ${r.phieu.ma} tới kho cấp 0.` : `Đã lưu nháp ${r.phieu.ma}.`);
  }

  // =================== CHI TIẾT VÀ DUYỆT YÊU CẦU ===================
  const cuaToi = (kho) => K.nguoi(nguoi()).kho.length === 0 || K.nguoi(nguoi()).kho.includes(kho);
  const xemDuoc = (p, khoB) => cuaToi(p.kho) || cuaToi(khoB) || p.nguoiLap === nguoi() || K.nguoi(nguoi()).vaiTro.includes('Sale');
  const lsPhieu = (p) => `<ul class="kg-dong">${p.lichSu.slice().reverse().map((h) => `<li><b>${esc(h.hanhDong)}</b> <span class="phu">- ${esc(h.nguoi)}, ${ngayGio(h.luc)}</span>${h.truoc && h.truoc !== h.sau ? `<div>Trước: ${esc(h.truoc)}. Sau: ${esc(h.sau)}</div>` : ''}${h.yKien ? `<div class="phu">${esc(h.yKien)}</div>` : ''}</li>`).join('')}</ul>`;
  const chan = (ma) => G.mo({ co: 'hep', tieuDe: ma, than: '<div class="kg-loi">Phiếu này không thuộc kho bạn được giao.</div>' });
  function moYc(p) {
    if (!xemDuoc(p, p.khoNhan)) { chan(p.ma); return; }
    const toi = nguoi(); const n = K.nguoi(toi); const tra = C.laTra(p); const b = K.buocDuyet(p); const d = b ? K.duocDuyet(p, toi) : null; const cs = p.chinhSach; const laDuyet = n.vaiTro.some((v) => v.startsWith('Người duyệt')); const max = b ? C.toiDaDuyet(p) : []; const N1 = []; const mo = C.MO.includes(p.trangThai);
    const s = p.dong.map((_x, i) => soDong(p, i)); const gia = n.giaVon; const dots = C.dsDot(p.ma); const nls = C.ngoaiLeCua({ yc: p.ma }); const huyDuoc = tong(s, (x) => x.huyDuoc);
    if (p.trangThai === 'Nháp' && p.nguoiLap === toi) N1.push(nut('Xóa nháp', `huyYc('${p.ma}')`, 'btn-danger'), nut('Sửa và gửi', `formYc('','','${p.ma}')`, 'btn-primary'));
    if (p.trangThai === 'Từ chối' && p.nguoiLap === toi) N1.push(`<button type="button" class="btn btn-primary" onclick="KhoGD.moLai('${p.ma}')">Mở lại để sửa</button>`);
    N1.push(...G.nutSao(p));
    if (p.saoTu) N1.unshift(`<span class="kg-goi">Sao chép từ ${lkPhieu(p.saoTu)}</span>`);
    if (p.trangThai === 'Chờ duyệt' && K.duocHuy(p, toi).ok) N1.push(nut('Rút yêu cầu', `huyYc('${p.ma}')`, 'btn-danger'));
    if (mo && huyDuoc > 0 && (tra ? p.nguoiLap === toi || duoc('xacNhan', KHO0) : duoc('xacNhan', KHO0))) N1.push(nut('Hủy phần chưa xuất', `formHuy('${p.ma}')`, 'btn-danger'));
    if (b && d.ok) N1.push(nut(mo ? 'Từ chối phần còn lại' : 'Từ chối', `tuChoi('${p.ma}')`, 'btn-danger'), nut(b === 2 ? 'Duyệt cuối' : cs.soCap === 2 ? 'Duyệt lần một' : 'Duyệt', `duyet('${p.ma}')`, 'btn-primary'));
    if (taoDuocDot(p)) N1.push(nut(tra ? 'Tạo đợt gửi trả' : 'Tạo đợt giao', `formDot('${p.ma}')`, 'btn-primary'));
    const kho0 = duoc('xacNhan', KHO0) || laDuyet || cuaToi(KHO0);
    const duyetHtml = b ? muc(mo ? 'Phần còn chờ duyệt' : 'Duyệt yêu cầu')
      + `<div class="${laDuyet && !d.ok ? 'kg-bao' : 'kg-tin'}">${laDuyet && !d.ok ? esc(d.loi) : cs.soCap === 2 ? `Yêu cầu cần duyệt 2 lần. ${esc(cs.lyDoCap.join('. '))}. Lần một: ${esc(K.ten(cs.nguoi1))}. Duyệt cuối: ${esc(K.ten(cs.nguoiCuoi))}.` : `${esc(K.ten(cs.nguoi1))} duyệt.`} ${tra ? 'Duyệt ít hơn số xin thì phần còn lại đóng luôn.' : 'Duyệt ít hơn số xin thì phần còn lại tiếp tục chờ.'}</div>`
      + bang(['Hàng', '#Chờ duyệt'].concat(kho0 ? ['#Tồn', '#Đang giữ'] : [], ['#Khả dụng', '#Số duyệt']), p.dong.map((x, i) => { const t = K.dongTon(p.kho, x.sku, x.mucDich) || { ton: 0, giu: 0 }; return `<tr><td>${hang(x)} ${mucDich(x.mucDich)}</td><td class="so">${so(s[i].cho)}</td>${kho0 ? `<td class="so">${so(t.ton)}</td><td class="so">${so(t.giu)}</td>` : ''}<td class="so">${so(C.khaDungCua(p.kho, x.sku, x.mucDich))}</td><td class="so">${b === 1 && d.ok ? `<input type="number" id="chDuyet${i}" min="0" max="${max[i]}" step="1" value="${max[i]}" ${s[i].cho ? '' : 'disabled'} aria-label="Số duyệt ${esc(x.ten)}" style="width:86px;text-align:right;"><div class="kg-goi">Tối đa ${so(max[i])}</div>` : b === 2 ? `<b>${so(x.deDuyet || 0)}</b>` : '-'}</td></tr>`; }))
      + (b === 1 && d.ok && p.dong.some((_x, i) => max[i] < s[i].cho) ? `<div class="kg-goi">${esc(K.tenKho(p.kho))} chưa đủ hàng cho cả yêu cầu, chỉ duyệt được tới số tối đa.</div>` : '') : '';
    const c = (k) => (x, i) => `<td class="so">${so(s[i][k])}</td>`; const co = (k) => s.some((x) => x[k]);
    const cot = [['Yêu cầu', 'sl'], ['Duyệt', 'duyet'], ['Đã xuất', 'xuat'], ['Nhận tốt', 'tot'], ['Hỏng', 'hong'], ['Trên đường', 'duong']].concat(co('mat') ? [['Mất', 'mat']] : [], tra ? [] : [['Còn phải cấp', 'con']], co('huy') ? [['Đã hủy', 'huy']] : [], co('tuChoi') ? [['Không duyệt', 'tuChoi']] : []);
    G.mo({
      ben: true, tieuDe: `${p.ma} - ${K.tenLoai(p.loai)}`, phu: `${ttYc(p)}${C.lyDoQuaHan(p).map((x) => ` <span class="kg-tt do">${esc(x)}</span>`).join('')}`,
      than: `${p.trangThai === 'Từ chối' ? `<div class="kg-loi"><b>Lý do từ chối:</b> ${esc(p.lyDoTuChoi || '-')}</div>` : ''}
      ${kv([['Kho gửi', esc(K.tenKho(p.kho))], ['Kho nhận', esc(K.tenKho(p.khoNhan))], ['Người lập', `${esc(p.tayLap ? K.ten(p.nguoiLap) : 'Hệ thống Kho')}, ${ngayGio(p.ngayLap)}`], ['Nguồn yêu cầu', nguonYc(p)], tra ? null : ['Ngày cần hàng', dmy(p.ngayCan)], gia || (laDuyet && K.xemTongDuoc(toi, p)) ? ['Giá trị yêu cầu', tien(p.giaTri)] : null, ['Lý do', esc(p.lyDo || p.noiDung || '-'), true]])}
      ${duyetHtml}
      ${muc('Hàng và tiến độ')}${bang(['Hàng'].concat(cot.map((x) => '#' + x[0])), p.dong.map((x, i) => `<tr><td>${hang(x)}<div>${mucDich(x.mucDich)}</div></td>${cot.map((y) => c(y[1])(x, i)).join('')}</tr>`))}
      ${mo && !tra ? `<div class="kg-goi">Còn phải cấp bằng số duyệt trừ số nhận tốt và số đang trên đường. Kho cấp 0 đang giữ ${so(tong(s, (x) => x.giu))} cho yêu cầu này.</div>` : ''}
      ${muc('Đợt giao')}${dots.length ? bang(['Mã đợt', 'Hàng', '#Xuất', 'Dự kiến tới', 'Trạng thái'], dots.map((x) => `<tr><td>${lkPhieu(x.ma)}</td><td>${x.dong.map((y) => esc(y.ten)).join('<br>')}</td><td class="so">${x.dong.map((y) => so(y.sl - (y.ve || 0))).join('<br>')}</td><td>${dmy(x.dot.duKien)}</td><td>${tt(C.ttDot(x))}</td></tr>`)) : '<div class="kg-goi">Chưa có đợt giao.</div>'}
      ${nls.length ? muc('Ngoại lệ') + bang(['Mã', 'Loại', '#Số lượng', 'Đang ở bước', 'Trạng thái'], nls.map((e) => `<tr><td>${lkPhieu(e.ma)}</td><td>${tt(e.loai)}</td><td class="so">${so(e.sl)}</td><td>${esc(buocNl(e))}</td><td>${tt(e.tt)}</td></tr>`)) : ''}
      ${muc('Lịch sử')}${lsPhieu(p)}`, chan: N1.join('')
    });
  }
  function duyet(ma) { const p = K.phieu(ma); if (K.buocDuyet(p) === 1) C.datSoDuyet(ma, p.dong.map((_x, i) => gt('chDuyet' + i))); G.duyet(ma); }
  function tuChoi(ma) {
    const p = K.phieu(ma); const mo = C.MO.includes(p.trangThai);
    G.hoiLyDo({ tieuDe: `${mo ? 'Từ chối phần còn lại của' : 'Từ chối'} ${ma}`, phu: mo ? `${so(C.conCho(p))} chưa duyệt sẽ đóng lại. Phần đã duyệt giữ nguyên.` : 'Kho cấp 1 sửa và gửi lại được.', nut: 'Từ chối', xong: (l) => { const r = K.tuChoi(ma, nguoi(), l); if (r.ok) { N.capNhat(); xong(r, `Đã từ chối ${mo ? 'phần còn lại của ' : ''}${ma}.`, ma); } return r; } });
  }
  const huyYc = (ma) => G.hoiLyDo({ tieuDe: `${K.phieu(ma).trangThai === 'Nháp' ? 'Xóa nháp' : 'Rút yêu cầu'} ${ma}`, phu: 'Yêu cầu chuyển sang Đã hủy và không mở lại được.', nut: 'Xác nhận', xong: (l) => { const r = K.huy(ma, nguoi(), l); if (r.ok) xong(r, `Đã hủy ${ma}.`, ma); return r; } });
  function formHuy(ma) {
    const p = K.phieu(ma);
    G.hoiLyDo({ tieuDe: `Hủy phần chưa xuất của ${ma}`, phu: `Hàng đang giữ được nhả về ${K.tenKho(p.kho)}. Phần đã xuất vẫn nhận bình thường.`, truoc: p.dong.map((x, i) => { const s = soDong(p, i); return s.huyDuoc ? o(`${esc(x.ten)}, tối đa ${so(s.huyDuoc)}`, `<input type="number" id="chHuy${i}" min="0" max="${s.huyDuoc}" step="1" value="${s.huyDuoc}">`, true) : ''; }).join(''), nut: 'Hủy phần này', xong: (l) => { const r = C.huyPhan(ma, nguoi(), p.dong.map((_x, i) => Number(gt('chHuy' + i) || 0)), l); if (r.ok) xong(r, `Đã hủy phần chưa xuất của ${ma}.`, ma); return r; } });
  }

  // =================== ĐỢT GIAO ===================
  const oVc = (x, tra) => o('Ngày dự kiến tới', `<input type="date" id="chDuKien" min="${C.ngayTinh(0)}" value="${esc(x.duKien || '')}">`, true) + o(tra ? 'Đơn vị vận chuyển' : 'Người vận chuyển', `<input id="chNguoiVc" value="${esc(x.nguoiVc || '')}">`, !tra) + o('Phương tiện', `<input id="chPt" value="${esc(x.phuongTien || '')}" placeholder="Biển số xe hoặc mã vận đơn">`, !tra);
  const docVc = () => ({ duKien: gt('chDuKien'), nguoiVc: gt('chNguoiVc'), phuongTien: gt('chPt') });
  function formDot(ma) {
    const p = K.phieu(ma); const max = C.soanDuoc(p); const tra = C.laTra(p); const hd = C.hopDong(tra ? p.kho : p.khoNhan).so;
    G.mo({ co: 'rong', giu: true, tieuDe: `${tra ? 'Tạo đợt gửi trả' : 'Tạo đợt giao'} cho ${ma}`, phu: `${esc(K.tenKho(p.kho))} đến ${esc(K.tenKho(p.khoNhan))}. Giao trong số đã duyệt nên không phải duyệt lại.`,
      than: `${bang(['Hàng', '#Đã duyệt', '#Đã xuất', '#Còn được giao', '#Giao đợt này'], p.dong.map((x, i) => { const s = soDong(p, i); return `<tr><td>${hang(x)} ${mucDich(x.mucDich)}</td><td class="so">${so(s.duyet)}</td><td class="so">${so(s.xuat)}</td><td class="so">${so(max[i])}</td><td class="so"><input type="number" id="chGiao${i}" min="0" max="${max[i]}" step="1" value="${max[i]}" ${max[i] ? '' : 'disabled'} aria-label="Số giao ${esc(x.ten)}" style="width:86px;text-align:right;"></td></tr>`; }))}<div class="nx-luoi" style="margin-top:14px;">${oVc({}, tra)}${tra ? '' : o('Số hợp đồng đại lý', `<input value="${esc(hd || 'CRM chưa có')}" disabled>`)}</div><div class="kg-goi">Thông tin vận chuyển bổ sung được trước khi xác nhận xuất.</div>`,
      chan: `<button type="button" class="btn" onclick="KhoGD.moPhieu('${ma}')">Quay lại</button>${nut('Tạo đợt và quét hàng', `taoDot('${ma}')`, 'btn-primary')}` });
  }
  function taoDot(ma) { const p = K.phieu(ma); const r = C.taoDot(ma, Object.assign({ sls: p.dong.map((_x, i) => gt('chGiao' + i) || 0) }, docVc()), nguoi()); if (r.ok) xong(r, `Đã tạo đợt ${r.phieu.ma}. Quét hàng để xuất.`, r.phieu.ma); else baoLoi(r.loi); }
  let Q = null;
  const thongTinDot = (d) => kv([['Yêu cầu', lkPhieu(d.dot.yc)], ['Ngày xuất', d.ngayGhiSo ? ngayGio(d.ngayGhiSo) : 'Chưa xuất'], ['Kho xuất', esc(K.tenKho(d.kho))], ['Kho nhận', esc(K.tenKho(d.dot.khoNhan))]].concat(d.trangThai === 'Bản nháp' ? [] : [['Ngày dự kiến tới', dmy(d.dot.duKien)], ['Vận chuyển', esc([d.dot.nguoiVc, d.dot.phuongTien].filter(Boolean).join(', ') || '-')]], d.dot.tra ? [] : [['Số hợp đồng đại lý', esc(d.dot.soHd || 'CRM chưa có')]]));
  const maHtml = (ds) => (ds.length > 6 ? `<details><summary>${so(ds.length)} mã, từ ${esc(ds[0])}</summary>${ds.map(esc).join('<br>')}</details>` : ds.map(esc).join('<br>') || '-');
  function moDot(ma) {
    const d = C.dot(ma); if (!d) return; if (!xemDuoc(d, d.dot.khoNhan)) { chan(ma); return; } const t = C.ttDot(d); const nhap = d.trangThai === 'Bản nháp'; const xuat = nhap && duoc('xacNhan', d.kho); const n = []; const nls = C.ngoaiLeCua({ dot: ma });
    if (xuat) { Q = { nguoi: nguoi(), nghiepVu: 'capHang', kho: d.kho, phieu: ma, dong: d.dong.map((x) => ({ sku: x.sku, mucDich: x.mucDich, chu: CT, can: x.sl, quet: [] })) }; G.xoaQuet('dot'); n.push(nut('Bỏ đợt', `boDot('${ma}')`, 'btn-danger'), nut('Lưu thông tin', `luuVc('${ma}')`), nut('Xác nhận xuất kho', `xuatDot('${ma}')`, 'btn-primary', 'id="chNutXuat" disabled')); }
    if (d.dot.pxk) n.push(nut('Phiếu xuất kho gửi đại lý', `moPxk('${ma}')`)); if (coNhan(d)) n.push(nut('Nhận hàng', `formNhan('${ma}')`, 'btn-primary'));
    G.mo({
      ben: true, giu: xuat, tieuDe: `${ma} - ${d.dot.tra ? 'Đợt gửi trả' : 'Đợt giao hàng'}`, phu: `${tt(t)}${C.lyDoQuaHan(d).map((x) => ` <span class="kg-tt do">${esc(x)}</span>`).join('')}`,
      than: `${thongTinDot(d)}${xuat ? `<div class="nx-luoi" style="margin-top:14px;">${oVc(d.dot, d.dot.tra)}</div>${muc('Quét hàng xuất')}${G.oQuet('dot', Q, () => { el('chNutXuat').disabled = !G.quetDu('dot'); })}` : `
      ${muc('Hàng trong đợt')}${bang(['Hàng', '#Xuất', '#Nhận tốt', '#Hỏng', '#Trên đường', 'Mã từng chiếc'], d.dong.map((x) => `<tr><td>${hang(x)}<div>${mucDich(x.mucDich)}${x.boSung || x.thua ? ` <span class="kg-goi">Gồm ${so(x.thua)} xuất bổ sung</span>` : ''}</div></td><td class="so">${so(x.sl - (x.ve || 0))}</td><td class="so">${so(x.tot || 0)}</td><td class="so">${so(x.hong || 0)}</td><td class="so">${so(nhap ? 0 : conDuong(x))}</td><td class="kg-ma">${maHtml(x.dsMa || [])}</td></tr>`))}
      ${muc('Các lần nhận')}${d.dot.nhan.length ? `<ul class="kg-dong">${d.dot.nhan.slice().reverse().map((x) => `<li><b>${esc(C.moTaNhan(x))}</b> <span class="phu">- ${esc(x.nguoi)}, ${ngayGio(x.luc)}</span><div class="phu">Mã giao dịch ${esc(x.gd)}${x.phieu ? `, phiếu nhận ${lkPhieu(x.phieu)}` : ''}${x.nl && x.nl.length ? `, ngoại lệ ${x.nl.map(lkPhieu).join(', ')}` : ''}</div>${x.ghiChu ? `<div class="phu">${esc(x.ghiChu)}</div>` : ''}</li>`).join('')}</ul>` : '<div class="kg-goi">Kho nhận chưa xác nhận lần nào.</div>'}
      ${nls.length ? muc('Ngoại lệ') + `<ul class="kg-dong">${nls.map((e) => `<li>${lkPhieu(e.ma)} ${tt(e.loai)} ${so(e.sl)} ${esc(tenHang(e.sku))}<div class="phu">${esc(buocNl(e))}</div></li>`).join('')}</ul>` : ''}`}
      ${muc('Lịch sử')}${lsPhieu(d)}`, chan: n.join('')
    });
  }
  function luuVc(ma) { const r = C.suaDot(ma, docVc()); if (!r.ok) baoLoi(r.loi); else { baoLoi([]); el('kgLoi1').innerHTML = ''; toast(`Đã lưu thông tin đợt ${ma}.`); } }
  function xuatDot(ma) { const a = C.suaDot(ma, docVc()); if (!a.ok) { baoLoi(a.loi); return; } const r = C.xuatDot(ma, Q.dong.map((x) => x.quet), nguoi()); xong(r, `Đã xuất kho đợt ${ma}. ${K.tenKho(C.dot(ma).dot.khoNhan)} đã nhận được thông báo.`, ma); }
  function boDot(ma) { const r = C.boDot(ma, nguoi()); if (r.ok) xong(r, `Đã bỏ đợt ${ma}. Hàng vẫn giữ cho yêu cầu.`, r.yc.ma); else baoLoi(r.loi); }

  // Phiếu xuất kho hàng gửi bán đại lý
  function pxkHtml(d) {
    const ct = N.nx().congTy; const k = K.kho(d.dot.khoNhan); const hd = C.hopDong(k.ma); const g = (x) => (x.mucDich === 'gift' ? 0 : (hd.gia || {})[x.sku]); const x0 = d.dot.pxk; const nx = new Date(x0.ngay); const cot = d.dong.filter((x) => !x.boSung || x.sl);
    const tongTien = tong(cot, (x) => (g(x) || 0) * (x.sl - (x.ve || 0)));
    return `<div style="display:flex;justify-content:space-between;gap:20px;"><div><b>${esc(ct.ten)}</b><br>Địa chỉ: ${esc(ct.diaChi)}<br>Mã số thuế: ${esc(ct.mst)}</div><div style="text-align:right;">Ký hiệu: <b>${esc(x0.kyHieu)}</b><br>Số: <b>${esc(x0.so)}</b><br>Mẫu 04/HGĐL</div></div>
      <h2 style="text-align:center;margin:18px 0 2px;font-size:18px;">PHIẾU XUẤT KHO HÀNG GỬI BÁN ĐẠI LÝ</h2><div style="text-align:center;">Ngày ${nx.getDate()} tháng ${nx.getMonth() + 1} năm ${nx.getFullYear()}</div>
      <p>Căn cứ hợp đồng đại lý số: <b>${esc(d.dot.soHd)}</b><br>Người vận chuyển: ${esc(d.dot.nguoiVc)}. Phương tiện: ${esc(d.dot.phuongTien)}<br>Xuất tại: ${esc(K.tenKho(d.kho))}<br>Nhập tại: ${esc(k.ten)}</p>
      <table><thead><tr><th>STT</th><th>Tên hàng</th><th>SKU</th><th>ĐVT</th><th class="so">Số lượng</th><th class="so">Đơn giá</th><th class="so">Thành tiền</th></tr></thead><tbody>${cot.map((x, i) => { const n = x.sl - (x.ve || 0); return `<tr><td>${i + 1}</td><td>${esc(x.ten)}</td><td>${esc(x.sku)}</td><td>${esc((K.sku(x.sku) || {}).uom || '')}</td><td class="so">${so(n)}</td><td class="so">${g(x) == null ? '-' : tien(g(x))}</td><td class="so">${g(x) == null ? '-' : tien(g(x) * n)}</td></tr>`; }).join('')}<tr><td colspan="4"><b>Cộng</b></td><td class="so"><b>${so(tong(cot, (x) => x.sl - (x.ve || 0)))}</b></td><td></td><td class="so"><b>${tien(tongTien)}</b></td></tr></tbody></table>
      <p>Hàng ký gửi thuộc sở hữu của ${esc(ct.ten)} cho đến khi bán cho khách. Đơn giá theo giá ký kết trong hợp đồng. Phiếu phát hành trên phần mềm hóa đơn điện tử đang dùng.</p>
      ${cot.some((x) => (x.dsMa || []).length) ? `<p><b>Danh sách Serial</b></p>${cot.filter((x) => (x.dsMa || []).length).map((x) => `<p style="font-size:11.5px;word-break:break-word;">${esc(x.ten)}: ${x.dsMa.map((m) => esc((K.timMa(m) || {}).serial || m)).join(', ')}</p>`).join('')}` : ''}
      <div style="display:grid;grid-template-columns:repeat(4,1fr);text-align:center;margin-top:24px;min-height:80px;"><div><b>Người lập phiếu</b></div><div><b>Thủ kho xuất</b></div><div><b>Người vận chuyển</b></div><div><b>Thủ kho nhập</b></div></div>`;
  }
  const CSS_PXK = '.chPxk{font:13px/1.55 Arial,sans-serif;color:#111}.chPxk table{border-collapse:collapse;width:100%}.chPxk td,.chPxk th{border:1px solid #555;padding:5px 7px;text-align:left}.chPxk .so{text-align:right;white-space:nowrap}';
  const pxkXem = (ma) => { const h = pxkHtml(C.dot(ma)); return K.anGiaVoi(nguoi(), K.phieu(ma)) ? K.cheTien(h) : h; };
  function moPxk(ma) { const d = C.dot(ma); G.mo({ tang: 2, co: 'rong', tieuDe: `Phiếu xuất kho ${d.dot.pxk.kyHieu} ${d.dot.pxk.so}`, phu: `Theo đợt ${esc(ma)}`, than: `<style>${CSS_PXK}</style><div class="chPxk">${pxkXem(ma)}</div>`, chan: `<button type="button" class="btn" onclick="KhoGD.dong(2)">Đóng</button>${nut('In phiếu', `inPxk('${ma}')`, 'btn-primary')}` }); }
  function inPxk(ma) { const f = document.createElement('iframe'); f.style.cssText = 'position:fixed;width:0;height:0;border:0'; document.body.appendChild(f); f.contentDocument.write(`<title>${esc(ma)}</title><style>${CSS_PXK}body{margin:24px}</style><div class="chPxk">${pxkXem(ma)}</div>`); f.contentDocument.close(); f.contentWindow.focus(); f.contentWindow.print(); setTimeout(() => f.remove(), 2000); }

  // =================== THỰC NHẬN ===================
  let R = null;
  function formNhan(ma) {
    const d = C.dot(ma); if (!coNhan(d)) { toast('Đợt này không còn hàng chờ nhận tại kho của bạn.', 'info'); return; }
    R = { ma, gd: `NH-${ma}-${Date.now().toString(36).toUpperCase()}`, hong: new Set(), la: [], sl: {}, conLai: '', ctx: { nguoi: nguoi(), nghiepVu: 'capHang', kho: d.dot.khoNhan, phieu: ma, trangThaiDuoc: ['Đang vận chuyển'], boQuaTon: true, chiMa: d.dong.flatMap((x, j) => (laChiec(x.sku) ? C.maNhanDuoc(d, j) : [])), dong: d.dong.map((x, j) => ({ j, sku: x.sku, mucDich: x.mucDich, chu: CT, can: C.nhanDuoc(d, j), quet: [] })).filter((x) => laChiec(x.sku) && x.can > 0) } };
    d.dong.forEach((x, j) => { if (!laChiec(x.sku) && C.nhanDuoc(d, j) > 0) R.sl[j] = { tot: '', hong: '' }; }); G.xoaQuet('nhan');
    const soL = Object.keys(R.sl).map(Number);
    G.mo({
      ben: true, giu: true, tieuDe: `Nhận hàng đợt ${ma}`, phu: `${esc(K.tenKho(d.kho))} gửi, ${esc(K.tenKho(d.dot.khoNhan))} nhận. Mã giao dịch ${esc(R.gd)}`,
      than: `${R.ctx.dong.length ? muc('Quét từng chiếc') + G.oQuet('nhan', R.ctx, () => veDoiChieu()) + '<div id="chMaHong"></div>' : ''}
      ${soL.length ? muc('Hàng đếm theo số lượng') + bang(['Hàng', '#Còn phải nhận', '#Nhận tốt', '#Hỏng'], soL.map((j) => `<tr><td>${hang(d.dong[j])} ${mucDich(d.dong[j].mucDich)}</td><td class="so">${so(C.nhanDuoc(d, j))}</td>${['tot', 'hong'].map((k) => `<td class="so"><input type="number" min="0" step="1" aria-label="${k === 'tot' ? 'Nhận tốt' : 'Hỏng'} ${esc(d.dong[j].ten)}" style="width:80px;text-align:right;" oninput="KhoCHGD.datSl(${j},'${k}',this.value)"></td>`).join('')}</tr>`)) : ''}
      ${muc('Hàng không có trong đợt')}<div id="chLa"></div>
      ${muc('Đối chiếu với phiếu xuất')}<div id="chDc" aria-live="polite"></div>
      <div class="nx-luoi" style="margin-top:14px;">${o('Ảnh hàng hỏng', '<input type="file" id="chAnh" accept="image/*">', false, 'hai')}${o('Ghi chú', '<input id="chGhiChu" maxlength="500">', false, 'hai')}</div>`,
      chan: `<span class="trai">Hàng tốt vào tồn ngay và bù cho đơn đang chờ.</span><button type="button" class="btn" onclick="KhoGD.moPhieu('${ma}')">Quay lại</button>${nut('Xác nhận thực nhận', 'xacNhanNhan()', 'btn-primary')}`
    }); veLa(); veDoiChieu();
  }
  function datSl(j, k, v) { R.sl[j][k] = v; veDoiChieu(); }
  function danhHong(m, v) { if (v) R.hong.add(m); else R.hong.delete(m); veDoiChieu(true); }
  function ketQuaNhan() {
    const d = C.dot(R.ma); const dong = d.dong.map((_x, j) => { if (R.sl[j]) return { tot: Number(R.sl[j].tot || 0), hong: Number(R.sl[j].hong || 0) }; const c = R.ctx.dong.find((y) => y.j === j); const ds = c ? c.quet.map((q) => q.ma) : []; const dsHong = ds.filter((m) => R.hong.has(m)); const dsTot = ds.filter((m) => !R.hong.has(m)); return { tot: dsTot.length, hong: dsHong.length, dsTot, dsHong }; });
    return { gd: R.gd, dong, la: R.la.map((y) => ({ ma: y.ma, sku: y.sku, mucDich: y.mucDich, sl: Number(y.sl || 0), thay: y.thay })), conLai: R.conLai, anh: tepTen('chAnh'), ghiChu: gt('chGhiChu').trim() };
  }
  const chuaNhan = (d, kq) => d.dong.map((x, j) => Math.max(0, C.chuaBao(d, j) - Math.max(0, kq.dong[j].tot + kq.dong[j].hong - (C.nhanDuoc(d, j) - C.chuaBao(d, j))) - kq.la.filter((y) => y.thay && (x.dsMa || []).includes(y.thay)).length));
  function veDoiChieu(giuMa) {
    const d = C.dot(R.ma); const kq = ketQuaNhan(); const con = chuaNhan(d, kq); const ds = R.ctx.dong.flatMap((x) => x.quet.map((q) => q.ma)); [...R.hong].forEach((m) => { if (!ds.includes(m)) R.hong.delete(m); });
    if (el('chMaHong') && !giuMa) el('chMaHong').innerHTML = ds.length ? `<div class="kg-goi" style="margin:10px 0 4px;">Đánh dấu chiếc bị hỏng</div><div class="nx-ds-ma" style="padding:6px 12px;">${ds.map((m) => `<label class="kg-chon"><input type="checkbox" ${R.hong.has(m) ? 'checked' : ''} onchange="KhoCHGD.danhHong('${esc(m)}',this.checked)"><span class="kg-ma">${esc(m)}</span></label>`).join('')}</div>` : '';
    const sai = kq.la.filter((y) => y.thay).length; const thua = tong(kq.la.filter((y) => !y.thay), (y) => (laChiec(y.sku) ? 1 : y.sl)); const tongCon = tong(con, (x) => x);
    el('chDc').innerHTML = bang(['Hàng', '#Xuất', '#Đã nhận trước', '#Lần này tốt', '#Lần này hỏng', '#Còn thiếu'], d.dong.map((x, j) => `<tr><td>${hang(x)}</td><td class="so">${so(x.sl - (x.ve || 0))}</td><td class="so">${so((x.tot || 0) + (x.hong || 0))}</td><td class="so">${so(kq.dong[j].tot)}</td><td class="so">${so(kq.dong[j].hong)}</td><td class="so"><b>${so(con[j])}</b></td></tr>`))
      + (sai || thua ? `<div class="kg-bao" style="margin-top:10px;">${[sai && `${so(sai)} sai Serial`, thua && `${so(thua)} hàng thừa`].filter(Boolean).join(', ')}. Số này tạm giữ, chưa cộng vào tồn cho đến khi kho cấp 0 xử lý.</div>` : '')
      + (tongCon ? `<div style="margin-top:10px;"><div class="kg-nhan">Còn ${so(tongCon)} chưa nhận<span class="batbuoc" style="color:#E11D48;margin-left:2px;">*</span></div><label class="kg-chon"><input type="radio" name="chCl" ${R.conLai === 'sau' ? 'checked' : ''} onchange="KhoCHGD.datConLai('sau')"><span>Đơn vị vận chuyển còn giao tiếp, sẽ nhận lần sau</span></label><label class="kg-chon"><input type="radio" name="chCl" ${R.conLai === 'thieu' ? 'checked' : ''} onchange="KhoCHGD.datConLai('thieu')"><span>Đã giao hết, báo thiếu cho kho cấp 0</span></label></div>` : '');
  }
  function datConLai(v) { R.conLai = v; }
  function veLa() {
    const d = C.dot(R.ma); const con = d.dong.flatMap((x, j) => (laChiec(x.sku) ? C.maNhanDuoc(d, j).map((m) => [m, `${(K.timMa(m) || {}).serial || m}`]) : []));
    el('chLa').innerHTML = R.la.map((y, i) => `<div class="nx-dong"><div class="nx-luoi">${o('Mặt hàng', `<select onchange="KhoCHGD.datLa(${i},'sku',this.value)">${luaChon(K.doc().skus.filter((s) => s.banChat !== 'Phần mềm').map((s) => [s.sku, s.name]), y.sku, 'Chọn mặt hàng')}</select>`, true)}${o('Mục đích', `<select onchange="KhoCHGD.datLa(${i},'mucDich',this.value)">${luaChon(Object.keys(K.MUC_DICH).map((m) => [m, K.MUC_DICH[m]]), y.mucDich)}</select>`, true)}${!y.sku || laChiec(y.sku) ? o('Mã hoặc Serial', `<input value="${esc(y.ma)}" onchange="KhoCHGD.datLa(${i},'ma',this.value)">`, true) + o('Giao thay cho Serial', `<select onchange="KhoCHGD.datLa(${i},'thay',this.value)">${luaChon(con, y.thay, 'Không, đây là hàng thừa')}</select>`) : o('Số thừa', `<input type="number" min="1" step="1" value="${esc(y.sl)}" oninput="KhoCHGD.datLa(${i},'sl',this.value,1)">`, true)}</div><button type="button" class="kg-lk" onclick="KhoCHGD.boLa(${i})">Bỏ dòng</button></div>`).join('')
      + `<div class="kg-goi" style="margin-bottom:8px;">Kiện có chiếc khác Serial trên phiếu hoặc nhiều hơn số xuất thì ghi vào đây.</div>${nutNho('Thêm hàng ngoài đợt', 'themLa()')}`;
  }
  function themLa() { const d = C.dot(R.ma); const x = d.dong[0]; const m = laChiec(x.sku) && K.doc().maVach.find((v) => v.sku === x.sku && v.kho === d.kho && v.mucDich === x.mucDich && v.trangThai === 'Trong kho' && !v.giuCho && K.chuCua(v) === CT && !R.la.some((y) => y.ma === v.ma)); R.la.push({ sku: x.sku, mucDich: x.mucDich, ma: m ? m.ma : '', sl: 1, thay: '' }); veLa(); veDoiChieu(); }
  function datLa(i, k, v, nhe) { R.la[i][k] = v; if (k === 'sku') { R.la[i].ma = ''; R.la[i].thay = ''; } if (k === 'ma') { const m = K.timMa(v); if (m) { R.la[i].ma = m.ma; R.la[i].sku = m.sku; if (m.mucDich) R.la[i].mucDich = m.mucDich; } } if (!nhe) veLa(); veDoiChieu(); }
  function boLa(i) { R.la.splice(i, 1); veLa(); veDoiChieu(); }
  function xacNhanNhan() {
    const d = C.dot(R.ma); const kq = ketQuaNhan(); if (tong(chuaNhan(d, kq), (x) => x) && !kq.conLai) { baoLoi('Chọn cách ghi phần chưa nhận: còn giao tiếp hay báo thiếu.'); return; }
    const r = C.nhanHang(R.ma, kq, nguoi()); if (!r.ok) { baoLoi(r.loi); return; }
    xong(r, r.lap ? 'Lần nhận này đã được ghi trước đó, tồn không cộng thêm.' : `Đã ghi nhận: ${chuan(C.moTaNhan(r.nhan)).replace('serial', 'Serial')}`, R.ma);
  }

  // =================== XỬ LÝ NGOẠI LỆ ===================
  let E = null;
  function moNl(ma) {
    const e = C.ngoaiLe(ma); if (!e) return; if (!cuaToi(e.khoGui) && !cuaToi(e.khoNhan)) { chan(ma); return; }
    const chon = e.tt === 'Mở' && C.conChon(e) > 0 && duoc('xacNhan', KHO0); const n = []; const D = C.CACH[e.loai]; const ch = laChiec(e.sku);
    E = { ma, cach: {}, nhan: [] }; const da = new Set(e.cach.filter((c) => c.tt !== 'Từ chối').flatMap((c) => c.dsMa || [])); E.ds = ch ? e.dsMa.filter((m) => !da.has(m)).slice(0, C.conChon(e)) : [];
    const traHang = coTt(e, 'Chờ gửi trả') && duoc('xacNhan', e.khoNhan); const nhanLai = coTt(e, 'Đang gửi trả') && duoc('xacNhan', e.khoGui);
    if (traHang) n.push(nut('Xác nhận đã gửi trả', `guiTra('${ma}')`, 'btn-primary')); if (nhanLai) n.push(nut('Xác nhận đã nhận lại', `nhanLai('${ma}')`, 'btn-primary')); if (chon) n.push(nut('Xác nhận cách xử lý', `xuLy('${ma}')`, 'btn-primary'));
    const opt = Object.keys(D).map((k) => [k, C.tenCach(e, k)]); const sai = e.loai === 'Sai Serial';
    G.mo({
      ben: true, giu: chon || nhanLai, tieuDe: `${ma} - ${e.loai} ${so(e.sl)} ${tenHang(e.sku)}`, phu: `${tt(e.tt)} ${mucDich(e.mucDich)}`,
      than: `${kv([['Đợt giao', lkPhieu(e.dot)], ['Yêu cầu', lkPhieu(e.yc)], ['Kho gửi', esc(K.tenKho(e.khoGui))], ['Kho nhận', esc(K.tenKho(e.khoNhan))], ['Ghi nhận lúc', ngayGio(e.luc)], ['Đang ở bước', esc(buocNl(e))], e.ghiChu ? ['Ghi chú khi nhận', esc(e.ghiChu), true] : null, e.anh ? ['Ảnh', esc(e.anh)] : null, e.bienBan ? ['Biên bản', esc(e.bienBan)] : null, e.giu ? ['Tạm giữ', `${so(e.giu)} tại ${esc(K.tenKho(e.khoGui))}`] : null])}
      ${ch && e.dsMa.length ? muc(sai ? 'Serial nhận được và Serial trên phiếu' : 'Mã liên quan') + bang(sai ? ['Nhận được', 'Trên phiếu xuất'] : ['Mã', 'Serial'], e.dsMa.map((m, i) => `<tr><td class="kg-ma">${esc(m)}</td><td class="kg-ma">${esc(sai ? (e.capThay || e.dsThay)[i] || '-' : (K.timMa(m) || {}).serial || '-')}</td></tr>`)) : ''}
      ${e.cach.length ? muc('Cách xử lý đã chọn') + bang(['Cách xử lý', '#Số lượng', 'Trạng thái', 'Phiếu duyệt'], e.cach.map((c) => `<tr><td>${esc(C.tenCach(e, c.kieu))}</td><td class="so">${so(c.sl)}</td><td>${tt(c.tt === 'Xong' ? 'Đã xong' : c.tt)}</td><td>${c.phieu ? lkPhieu(c.phieu) : 'Không cần duyệt'}</td></tr>`)) : ''}
      ${chon ? muc(`Chọn cách xử lý cho ${so(C.conChon(e))} ${esc(chuan((K.sku(e.sku) || {}).uom || 'chiếc'))}`) + (ch && E.ds.length ? bang(['Mã', 'Cách xử lý'], E.ds.map((m, i) => `<tr><td class="kg-ma">${esc(m)}</td><td><select id="chCach${i}" style="width:100%;" onchange="KhoCHGD.doiCach()">${luaChon(opt, '', 'Chọn cách xử lý')}</select></td></tr>`)) + (E.ds.length > 1 ? `<div class="kg-chip" style="margin-top:8px;">${opt.map(([k, t]) => `<button type="button" onclick="KhoCHGD.cachHet('${k}')">Tất cả: ${esc(t)}</button>`).join('')}</div>` : '') : `<div class="nx-luoi">${opt.map(([k, t]) => o(esc(t), `<input type="number" min="0" step="1" id="chCach-${k}" oninput="KhoCHGD.doiCach()">`, false, 'hai')).join('')}</div>`) + `<div id="chCachPhu"></div><div class="nx-luoi" style="margin-top:12px;">${o('Lý do', '<input id="chNlLyDo" maxlength="500">', true, 'hai')}${D.mat ? o('Biên bản mất hàng', '<input type="file" id="chBienBan">', false, 'hai') : ''}</div>${!e.tra && (D.mat || D.hongThat) ? `<label class="kg-chon" style="margin-top:8px;"><input type="checkbox" id="chBu" checked><span>Giao bù cho kho nhận phần ${D.mat ? 'mất' : 'hỏng'}. Bỏ chọn thì giảm số duyệt của yêu cầu.</span></label>` : ''}` : ''}
      ${nhanLai ? muc('Quét nhận lại') + '<div id="chNhanLai"></div>' : ''}${traHang ? `<div class="kg-tin" style="margin-top:14px;">Đóng gói và gửi trả về ${esc(K.tenKho(e.khoGui))}. Kho đó quét nhận xong thì ngoại lệ đóng.</div>` : ''}
      ${e.hangLoi ? `<div class="kg-tin" style="margin-top:14px;">Hàng nằm ở cách ly, chờ xử lý theo quy trình hàng lỗi.${global.KhoSCGD ? `<div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap;">${e.cach.filter((c) => c.kieu === 'hongThat').flatMap((c) => c.dsMa || []).map((m) => `<button type="button" class="btn btn-sm" onclick="KhoSCGD.baoMa('${esc(m)}')">Tạo phiếu sự cố ${esc(m)}</button>`).join('')}</div>` : ''}</div>` : ''}${e.keToan ? '<div class="kg-tin" style="margin-top:14px;">Đã gửi Kế toán giá trị hàng mất.</div>' : ''}
      ${muc('Lịch sử')}${X.lsHtml(e.log)}`, chan: n.join('')
    }); if (chon) doiCach(); if (nhanLai) veNhanLai();
  }
  function docCach() { const e = C.ngoaiLe(E.ma); const D = Object.keys(C.CACH[e.loai]); if (E.ds.length) return D.map((k) => { const ds = E.ds.filter((_m, i) => gt('chCach' + i) === k); return { kieu: k, sl: ds.length, dsMa: ds }; }).filter((c) => c.sl); return D.map((k) => ({ kieu: k, sl: Number(gt('chCach-' + k) || 0) })).filter((c) => c.sl); }
  function cachHet(k) { E.ds.forEach((_m, i) => { el('chCach' + i).value = k; }); doiCach(); }
  function doiCach() { const e = C.ngoaiLe(E.ma); const ds = docCach(); const D = tong(ds.filter((c) => C.CACH[e.loai][c.kieu].duyet), (c) => c.sl); const con = C.conChon(e) - tong(ds, (c) => c.sl); const xemGia = K.nguoi(nguoi()).giaVon; el('chCachPhu').innerHTML = `<div class="kg-goi" style="margin-top:8px;">${con > 0 ? `Còn ${so(con)} chưa chọn cách xử lý.` : con < 0 ? `Đang chọn thừa ${so(-con)}.` : 'Đã chọn đủ.'}${D ? ` ${so(D)} phải duyệt vì làm đổi tồn hoặc Serial${xemGia ? `, giá trị ${tien(D * e.gia)}` : ''}.` : ds.length ? ' Không cần duyệt.' : ''}</div>`; }
  function xuLy(ma) { const r = C.xuLyNl(ma, docCach(), { lyDo: gt('chNlLyDo'), bienBan: tepTen('chBienBan'), giaoBu: el('chBu') ? el('chBu').checked : true }, nguoi()); if (r.ok) xong(r, r.duyet ? `Đã gửi duyệt cách xử lý, phiếu ${r.duyet}.` : `Đã ghi cách xử lý ${ma}.`, ma); else baoLoi(r.loi); }
  function guiTra(ma) { const r = C.guiTraNl(ma, nguoi()); if (r.ok) xong(r, `Đã ghi nhận gửi trả hàng của ${ma}.`, ma); else baoLoi(r.loi); }
  const canNhan = (e) => ({ n: tong(e.cach.filter((c) => c.tt === 'Đang gửi trả'), (c) => c.sl), ds: laChiec(e.sku) ? e.cach.filter((c) => c.tt === 'Đang gửi trả').flatMap((c) => c.dsMa) : (K.doc().maVach.filter((m) => m.sku === e.sku && m.loai === 'PRD').map((m) => m.ma)) });
  function veNhanLai(loi) {
    const e = C.ngoaiLe(E.ma); const c = canNhan(e); const con = laChiec(e.sku) ? c.ds.filter((m) => !E.nhan.includes(m)) : c.ds;
    el('chNhanLai').innerHTML = `<div class="kg-quet"><label class="kg-nhan" for="chQuetLai">Quét mã hàng nhận lại</label><div class="kg-quet-o"><input id="chQuetLai" autocomplete="off" onkeydown="if(event.key==='Enter'){event.preventDefault();KhoCHGD.quetLai(this.value);}">${nut('Kiểm tra mã', "quetLai(document.getElementById('chQuetLai').value)", 'btn-primary')}</div>${con.length && E.nhan.length < c.n ? `<div class="kg-goi" style="margin:8px 0 4px;">Mã mẫu để thử</div><div class="kg-chip"><button type="button" onclick="KhoCHGD.quetLai('${esc(con[0])}')">Mã đúng của ${esc(e.sku)}</button></div>` : ''}${loi ? `<div class="kg-loi" style="margin:10px 0 0;">${esc(loi)}</div>` : ''}<div style="margin-top:10px;font-size:13px;">Đã quét <b>${so(E.nhan.length)}</b> / ${so(c.n)}${E.nhan.length ? `: <span class="kg-ma">${E.nhan.map(esc).join(', ')}</span>` : ''}</div></div>`;
  }
  function quetLai(v) { const e = C.ngoaiLe(E.ma); const c = canNhan(e); const m = K.timMa(v); const ma = m ? m.ma : String(v).trim(); const ch = laChiec(e.sku); if (!ma) return; if (!c.ds.includes(ma)) { veNhanLai(`Mã ${ma} không nằm trong hàng gửi trả.`); return; } if (ch && E.nhan.includes(ma)) { veNhanLai(`Mã ${ma} đã quét rồi.`); return; } if (E.nhan.length >= c.n) { veNhanLai('Đã quét đủ số gửi trả.'); return; } E.nhan.push(ma); veNhanLai(); el('chQuetLai').focus(); }
  function nhanLai(ma) { const r = C.nhanLaiNl(ma, E.nhan, nguoi()); if (r.ok) xong(r, `Đã nhận lại hàng của ${ma}.`, ma); else baoLoi(r.loi); }

  // =================== NỐI VỚI CHI TIẾT PHIẾU CHUNG ===================
  G.moThay = (ma) => { const e = C.ngoaiLe(ma); if (e) { moNl(ma); return true; } const p = K.phieu(ma); if (!p) return false; if (C.LOAI.includes(p.loai)) { moYc(p); return true; } if (p.dot) { moDot(ma); return true; } return false; };
  G.coMa = (ma) => !!C.ngoaiLe(ma);
  G.themSao(C.LOAI, (ma) => { const p = K.phieu(ma); formYc('', '', '', { loai: p.loai, kho: C.laTra(p) ? p.kho : p.khoNhan, don: p.yeuCauNguon || '', ngayCan: '', lyDo: p.lyDo || '', saoTu: ma, dong: p.dong.map((x) => ({ sku: x.sku, mucDich: x.mucDich, sl: x.sl })) }); });
  const cu = G.themPhieu;
  G.themPhieu = (p) => {
    const ra = cu ? cu(p) : { html: '', nut: [], thayGui: false };
    if (p.loai === 'xlNgoaiLe') { const e = C.ngoaiLe(p.nl); if (e) ra.html += muc('Ngoại lệ cần xử lý') + kv([['Ngoại lệ', lkPhieu(e.ma)], ['Đợt giao', lkPhieu(e.dot)], ['Lý do xử lý', esc(p.lyDo || '-'), true], e.bienBan ? ['Biên bản', esc(e.bienBan)] : null, e.ghiChu ? ['Ghi chú khi nhận', esc(e.ghiChu), true] : null]) + '<div style="height:12px;"></div>' + bang(['Cách xử lý đề nghị', '#Số lượng'], e.cach.filter((c) => c.phieu === p.ma).map((c) => `<tr><td>${esc(C.tenCach(e, c.kieu))}</td><td class="so">${so(c.sl)}</td></tr>`)); }
    if (p.dotGiao) ra.html += kv([['Nhận theo đợt giao', lkPhieu(p.dotGiao)]]);
    return ra;
  };

  global.KhoCHGD = {
    man, dem, moTb, formYc, doiYc, themDongYc, boDongYc, chonDonYc, guiYc, duyet, tuChoi, huyYc, formHuy, formDot, taoDot, moDot, luuVc, xuatDot, boDot, moPxk, inPxk,
    formNhan, datSl, danhHong, datConLai, themLa, datLa, boLa, xacNhanNhan, moNl, cachHet, doiCach, xuLy, guiTra, quetLai, nhanLai
  };
})(window);
