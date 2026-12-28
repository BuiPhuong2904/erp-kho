/* =====================================================================
   KHO - PHẦN GIAO DIỆN DÙNG CHUNG
   Ô quét mã, chi tiết và lịch sử phiếu, hủy, đảo, điều chỉnh, in tem, form SKU.
   Dùng cửa sổ riêng (lớp kg-) nên mở chồng lên cửa sổ của từng màn được.
   Mỗi trang gọi KhoGD.caiDat({ nguoi, lamMoi }) một lần khi mở.
   ===================================================================== */
(function (global) {
  'use strict';
  const K = global.KhoChung;
  const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  const el = (id) => document.getElementById(id);
  const gt = (id) => (el(id) ? el(id).value : '');
  let caiDatHT = { nguoi: () => 'NV-0011', lamMoi: () => {} };
  const nguoi = () => caiDatHT.nguoi();
  const lamMoi = () => caiDatHT.lamMoi();

  const CSS = `
  .kg-nen{position:fixed;inset:0;background:rgba(15,23,42,.45);display:none;z-index:140;justify-content:center;align-items:flex-start;overflow:auto;padding:28px 16px}
  .kg-nen.mo{display:flex}.kg-nen.ben{justify-content:flex-end;padding:0;overflow:hidden}
  .kg-hop{background:#fff;border-radius:16px;width:min(680px,100%);box-shadow:0 20px 50px -12px rgba(15,23,42,.3);display:flex;flex-direction:column;max-height:calc(100vh - 56px)}
  .kg-hop.rong{width:min(920px,100%)}.kg-hop.hep{width:min(480px,100%)}
  .kg-nen.ben .kg-hop{border-radius:0;height:100vh;max-height:100vh;width:min(780px,100%)}
  .kg-dau{padding:14px 18px;border-bottom:1px solid #E2E8F0;display:flex;justify-content:space-between;gap:12px;align-items:flex-start}
  .kg-dau h3{margin:0;font-size:15.5px;line-height:1.35}.kg-dau p{margin:3px 0 0;font-size:12px;color:#64748B}
  .kg-than{padding:16px 18px;overflow:auto;flex:1}.kg-chan{padding:12px 18px;border-top:1px solid #E2E8F0;display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap;align-items:center}
  .kg-chan .trai{margin-right:auto;font-size:12px;color:#64748B;max-width:330px}
  .kg-luoi{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.kg-luoi .ca{grid-column:1/-1}
  .kg-o label,.kg-nhan{display:block;font-size:12px;font-weight:600;color:#475569;margin-bottom:4px}.kg-o .batbuoc{color:#E11D48;margin-left:2px}
  .kg-o input:not([type=checkbox]):not([type=radio]),.kg-o select,.kg-o textarea{width:100%;border:1px solid #CBD5E1;border-radius:10px;padding:8px 10px;background:#fff;color:#0F172A;font-size:13px}
  .kg-o textarea{min-height:68px;resize:vertical}.kg-o input:disabled,.kg-o select:disabled{background:#F1F5F9;color:#64748B}
  .kg-o input:focus-visible,.kg-o select:focus-visible,.kg-o textarea:focus-visible{outline:2px solid #4F46E5;outline-offset:1px}
  .kg-goi{font-size:12px;color:#64748B;margin-top:4px}
  .kg-loi{background:#FFF1F2;border:1px solid #FECDD3;color:#9F1239;border-radius:10px;padding:9px 12px;font-size:12.5px;margin-bottom:12px}
  .kg-bao{background:#FFFBEB;border:1px solid #FDE68A;color:#78350F;border-radius:10px;padding:9px 12px;font-size:12.5px;margin-bottom:12px}
  .kg-tin{background:#EEF2FF;border:1px solid #C7D2FE;color:#312E81;border-radius:10px;padding:9px 12px;font-size:12.5px;margin-bottom:12px}
  .kg-loi ul,.kg-bao ul{margin:4px 0 0;padding-left:18px}
  .kg-muc{margin:16px 0 8px;font-size:13px;font-weight:700}.kg-muc:first-child{margin-top:0}
  .kg-kv{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px 16px;font-size:13px}.kg-kv div span{display:block;font-size:11.5px;color:#64748B}
  .kg-cuon{overflow-x:auto;border:1px solid #E2E8F0;border-radius:10px}
  .kg-bang{width:100%;border-collapse:collapse;font-size:12.5px}.kg-bang th{text-align:left;font-size:11.5px;color:#475569;background:#F8FAFC;padding:8px 10px;white-space:nowrap}
  .kg-bang td{padding:8px 10px;border-top:1px solid #EEF2F7;vertical-align:top}.kg-bang .so{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}
  .kg-bang input[type=number],.kg-bang select{border:1px solid #CBD5E1;border-radius:8px;padding:6px 8px;background:#fff;font-size:13px}.kg-bang input:disabled{background:#F1F5F9;color:#64748B}
  .kg-ma{font-family:ui-monospace,Consolas,monospace;font-size:12.5px;font-weight:600}
  .kg-lk{background:none;border:0;padding:0;color:#4338CA;cursor:pointer;font:inherit;text-decoration:underline;text-underline-offset:2px}
  .kg-tt{display:inline-block;border-radius:999px;padding:2px 9px;font-size:11.5px;font-weight:600;white-space:nowrap}
  .kg-tt.xam{background:#F1F5F9;color:#475569}.kg-tt.vang{background:#FEF3C7;color:#92400E}.kg-tt.xanh{background:#DBEAFE;color:#1E40AF}.kg-tt.luc{background:#D1FAE5;color:#065F46}.kg-tt.do{background:#FFE4E6;color:#9F1239}.kg-tt.tim{background:#EDE9FE;color:#5B21B6}
  .kg-dong{list-style:none;margin:0;padding:0}.kg-dong li{padding:9px 0;border-top:1px solid #EEF2F7;font-size:12.5px}.kg-dong li:first-child{border-top:0}.kg-dong b{font-size:13px}.kg-dong .phu{color:#64748B}
  .kg-chip{display:flex;flex-wrap:wrap;gap:6px}.kg-chip button{border:1px solid #CBD5E1;background:#fff;border-radius:999px;padding:4px 10px;font-size:12px;cursor:pointer;color:#334155}.kg-chip button:hover{border-color:#4F46E5}
  .kg-quet{border:1px solid #CBD5E1;border-radius:12px;padding:12px;background:#F8FAFC}
  .kg-quet-o{display:flex;gap:8px}.kg-quet-o input{flex:1;min-width:0;border:1px solid #94A3B8;border-radius:10px;padding:9px 11px;font-family:ui-monospace,Consolas,monospace;font-size:14px;background:#fff}
  .kg-dk{display:grid;gap:4px;margin:8px 0 0;padding:0;list-style:none;font-size:12.5px}.kg-dk li{display:grid;grid-template-columns:82px 60px 1fr;gap:8px}.kg-dk .dat{color:#047857;font-weight:600}.kg-dk .khong{color:#BE123C;font-weight:600}
  .kg-tem{display:grid;gap:8px;background:#F1F5F9;padding:12px;border-radius:10px;overflow:auto;justify-content:start}.kg-tem-1{background:#fff;border:1px dashed #94A3B8;padding:4px 5px;text-align:center;overflow:hidden;display:flex;flex-direction:column;justify-content:center;box-sizing:border-box}
  .kg-tem-1 .kg-ma{font-size:11px}.kg-tem-1 small{font-size:9.5px;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:block}
  .kg-loc{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;padding:14px 16px;border-bottom:1px solid #E2E8F0}
  .kg-chon{display:flex;align-items:flex-start;gap:8px;font-size:13px;padding:3px 0}.kg-chon input{margin-top:3px}
  .kg-vai{display:inline-flex;gap:8px;align-items:center;font-size:12.5px}.kg-vai select{border:1px solid #CBD5E1;border-radius:10px;padding:6px 9px;background:#fff;max-width:290px}
  .kg-trong{padding:28px 16px;text-align:center;color:#64748B;font-size:13px}
  @media (max-width:640px){.kg-luoi,.kg-kv{grid-template-columns:1fr}.kg-dk li{grid-template-columns:74px 56px 1fr}}`;

  function caiDat(o) {
    Object.assign(caiDatHT, o || {});
    if (!el('kgCss')) { const st = document.createElement('style'); st.id = 'kgCss'; st.textContent = CSS; document.head.appendChild(st); }
    ['kgNen1', 'kgNen2'].forEach((id, i) => {
      if (el(id)) return;
      const d = document.createElement('div'); d.id = id; d.className = 'kg-nen'; d.style.zIndex = String(140 + i * 10);
      d.addEventListener('mousedown', (e) => { if (e.target === d && !d.dataset.giu) dong(i + 1); });
      document.body.appendChild(d);
    });
    // Trang khác đổi dữ liệu thì màn này cập nhật theo, trừ khi đang mở cửa sổ
    global.addEventListener('storage', (e) => { if (e.key === K.KEY && !el('kgNen1').classList.contains('mo')) global.location.reload(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { const t = [2, 1].find((x) => el('kgNen' + x).classList.contains('mo')); if (t && !el('kgNen' + t).dataset.giu) dong(t); } });
  }
  function mo(o) {
    const tang = o.tang || 1; const d = el('kgNen' + tang);
    d.className = 'kg-nen mo' + (o.ben ? ' ben' : '');
    if (o.giu) d.dataset.giu = '1'; else delete d.dataset.giu;
    d.innerHTML = `<div class="kg-hop ${o.co || ''}" role="dialog" aria-modal="true" aria-label="${esc(o.tieuDe)}">
      <div class="kg-dau"><div><h3>${esc(o.tieuDe)}</h3>${o.phu ? `<p>${o.phu}</p>` : ''}</div><button type="button" class="btn btn-sm" onclick="KhoGD.dong(${tang})" aria-label="Đóng">✕</button></div>
      <div class="kg-than"><div id="kgLoi${tang}"></div>${o.than}</div>${o.chan ? `<div class="kg-chan">${o.chan}</div>` : ''}</div>`;
    const dau = d.querySelector('.kg-than input:not([disabled]):not([type=checkbox]), .kg-than select, .kg-than textarea');
    if (dau && !o.ben) dau.focus();
  }
  function dong(tang) { const d = el('kgNen' + (tang || 1)); if (d) { d.className = 'kg-nen'; d.innerHTML = ''; } }
  function baoLoi(ds, tang) {
    const m = Array.isArray(ds) ? ds : [ds]; const o = el('kgLoi' + (tang || 1));
    if (!o) { toast(m.join(' '), 'error'); return; }
    o.innerHTML = `<div class="kg-loi" role="alert">${m.length === 1 ? esc(m[0]) : `<ul>${m.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`}</div>`;
    o.scrollIntoView({ block: 'nearest' });
  }
  function toast(m, loai) { if (typeof global.showToast === 'function') global.showToast(esc(m), loai || 'success'); }

  const MAU_TT = {
    'Bản nháp': 'xam', 'Nháp': 'xam', 'Chờ duyệt': 'vang', 'Đã xác nhận': 'xanh', 'Đã phê duyệt': 'xanh', 'Đã duyệt': 'xanh', 'Từ chối': 'do', 'Đã ghi sổ': 'luc', 'Đã hủy': 'xam',
    'Đang thực hiện': 'tim', 'Hoàn tất': 'luc', 'Đang dùng': 'luc', 'Ngừng dùng': 'xam', 'Chưa hiệu lực': 'vang', 'Dự kiến': 'vang', 'Đang hiệu lực': 'luc',
    'Trong kho': 'luc', 'Đang sử dụng': 'tim', 'Đang vận chuyển': 'xanh', 'Cách ly': 'do', 'Đã mất': 'do', 'Đã bán': 'xam', 'Quá hạn': 'do', 'Chờ kích hoạt': 'vang', 'Đang hoạt động': 'luc',
    'Chờ xác nhận': 'vang', 'Chờ hủy': 'do', 'Chờ hàng': 'do', 'Đã tặng': 'xam', 'Đã giữ': 'xanh', 'Đang cấp': 'tim', 'Lỗi cấp': 'do', 'Chưa xác định': 'vang', 'Đã cấp': 'luc', 'Đã kích hoạt': 'luc',
    'Đang chuẩn bị': 'vang', 'Chờ xử lý ngoại lệ': 'do', 'Đã nhận': 'luc', 'Mở': 'do', 'Đã đóng': 'luc', 'Thiếu': 'vang', 'Hỏng': 'do', 'Thừa': 'tim', 'Sai Serial': 'xanh', 'Chờ nhận': 'xanh', 'Chờ gửi trả': 'vang', 'Đang gửi trả': 'xanh', 'Đã xong': 'luc',
    'Cần kiểm tra': 'do', 'Đang sửa chữa': 'vang', 'Mất / Thanh lý': 'xam'
  };
  const TEN_TT = { 'Đang thực hiện': 'Đang thực hiện từng đợt' };
  // Phiếu mà hệ thống tự lấy giá vốn, người lập không thấy giá nếu không có quyền xem giá vốn
  const GIA_TU_TINH = ['banGiao', 'dieuChuyenTs', 'thuHoi', 'guiSua', 'kiemTraTs', 'baoMat', 'thanhLy', 'xuatVatTu', 'ycCapPhat', 'chuyenMucDich'];
  const ttPhieu = (p) => (p.choNhan ? tt('Chờ nhận', p.choNhan === 'giao' ? 'Chờ giao vật tư' : 'Chờ xác nhận') : p.choDinhGia ? tt('Chờ duyệt', 'Chờ định giá lại') : tt(p.trangThai));
  const tt = (s, nhan) => `<span class="kg-tt ${MAU_TT[s] || 'xam'}">${esc(nhan || TEN_TT[s] || s || '-')}</span>`;
  const mucDich = (m) => `<span class="kg-tt ${{ sale: 'xanh', gift: 'tim', internal: 'xam' }[m] || 'xam'}">${esc(K.MUC_DICH[m] || '-')}</span>`;
  const o = (nhan, ruot, bb, cls) => `<div class="kg-o ${cls || ''}"><label>${nhan}${bb ? '<span class="batbuoc" title="Bắt buộc">*</span>' : ''}</label>${ruot}</div>`;
  const luaChon = (ds, chon, dau) => (dau != null ? `<option value="">${esc(dau)}</option>` : '') + ds.map((x) => { const [v, t] = Array.isArray(x) ? x : [x, x]; return `<option value="${esc(v)}" ${String(v) === String(chon) ? 'selected' : ''}>${esc(t)}</option>`; }).join('');
  const lkPhieu = (ma) => (K.phieu(ma) || (global.KhoGD.coMa && global.KhoGD.coMa(ma)) ? `<button type="button" class="kg-lk kg-ma" onclick="KhoGD.moPhieu('${esc(ma)}')">${esc(ma)}</button>` : `<span class="kg-ma">${esc(ma)}</span>`);

  // ---------- Hỏi lý do ----------
  let sauLyDo = null;
  function hoiLyDo(c) {
    sauLyDo = c.xong;
    mo({ tang: 2, co: 'hep', giu: true, tieuDe: c.tieuDe, phu: c.phu ? esc(c.phu) : '', than: `${c.truoc || ''}${o('Lý do', `<textarea id="kgLyDo" maxlength="500"></textarea>`, true)}`, chan: `<button type="button" class="btn" onclick="KhoGD.dong(2)">Đóng</button><button type="button" class="btn ${c.mau || 'btn-danger'}" onclick="KhoGD.xongLyDo()">${esc(c.nut)}</button>` });
  }
  function xongLyDo() {
    const ld = gt('kgLyDo').trim(); if (!ld) { baoLoi('Nhập lý do.', 2); return; }
    const r = sauLyDo(ld); if (r && !r.ok) { baoLoi(r.loi, 2); return; }
    dong(2);
  }

  // ---------- Danh sách phiếu ----------
  const loc = {};
  function giaTriLoc(id) { return (loc[id] = loc[id] || { tim: '', loai: '', kho: '', md: '', tt: '', gia: '', cho: '', cuaToi: id === 'cho' ? '1' : '' }); }
  function duLieuPhieu(id, kieu) {
    const f = giaTriLoc(id); const n = K.nguoi(nguoi()); const q = K.boDau(f.tim);
    return K.doc().phieu.filter((p) => {
      const cho = K.buocDuyet(p) > 0;
      if (kieu === 'cho' && !cho) return false;
      if (kieu === 'xong' && !(p.duyet.concat(p.duyetCu || []).some((d) => d.nguoi === n.ma) || p.lichSu.some((h) => h.hanhDong === 'Từ chối' && h.nguoi === n.ten))) return false;
      if (kieu === 'ghiSo' && p.trangThai !== 'Đã ghi sổ') return false;
      if (kieu === 'kho' && K.laYeuCau(p)) return false;
      if (n.kho.length && !n.kho.includes(p.kho)) return false;
      if (kieu === 'cho' && f.cuaToi && !K.duocDuyet(p, n.ma).ok) return false;
      if (q && !K.boDau([p.ma, K.ten(p.nguoiLap), p.noiDung, p.nguon, p.dich, p.goc, p.dong.map((d) => d.sku + ' ' + d.ten).join(' ')].join(' ')).includes(q)) return false;
      if (f.loai && p.loai !== f.loai) return false;
      if (f.kho && p.kho !== f.kho) return false;
      if (f.md && p.mucDich !== f.md) return false;
      if (f.tt && p.trangThai !== f.tt) return false;
      if (f.gia === 'duoi' && p.giaTri >= ((p.chinhSach || {}).nguong || K.NGUONG_GOC)) return false;
      if (f.gia === 'tu' && p.giaTri < ((p.chinhSach || {}).nguong || K.NGUONG_GOC)) return false;
      if (f.cho === '1' && K.gioCho(p) < 24) return false;
      if (f.cho === 'qua' && !K.quaHan(p)) return false;
      return true;
    });
  }
  function thoiGianCho(p) {
    const g = K.gioCho(p); const s = g >= 24 ? `${Math.floor(g / 24)} ngày ${Math.floor(g % 24)} giờ` : `${Math.floor(g)} giờ`;
    return `${s}${K.quaHan(p) ? `<div>${tt('Quá hạn')}</div>` : ''}`;
  }
  // Phân trang cho bảng vẽ sẵn: dựng đủ dòng rồi ẩn hiện theo trang
  function chiaTrang(dong, co) {
    co = co || 10; if (dong.length <= co) return { than: dong.join(''), thanh: '' };
    const n = Math.ceil(dong.length / co);
    return { than: dong.map((d, i) => (i < co ? d : d.replace('<tr', '<tr hidden'))).join(''), thanh: `<div class="pagination-bar" data-trang="1" data-co="${co}"><div>${K.so(dong.length)} dòng, trang 1/${n}</div><div class="pager"><button type="button" class="btn btn-sm" disabled onclick="KhoGD.sangTrang(this,-1)">Trước</button><button type="button" class="btn btn-sm" onclick="KhoGD.sangTrang(this,1)">Sau</button></div></div>` };
  }
  function sangTrang(nut, buoc) {
    const b = nut.closest('.pagination-bar'); const ds = b.previousElementSibling.querySelectorAll('tbody > tr'); const co = Number(b.dataset.co); const n = Math.ceil(ds.length / co);
    const t = Math.min(n, Math.max(1, Number(b.dataset.trang) + buoc)); b.dataset.trang = t; ds.forEach((r, i) => { r.hidden = i < (t - 1) * co || i >= t * co; });
    b.firstElementChild.textContent = `${K.so(ds.length)} dòng, trang ${t}/${n}`; const [truoc, sau] = b.querySelectorAll('button'); truoc.disabled = t === 1; sau.disabled = t === n;
  }
  function bangPhieu(id, kieu) {
    const ds = duLieuPhieu(id, kieu); const cho = kieu === 'cho';
    if (!ds.length) return `<div class="kg-trong">${cho ? 'Không có phiếu nào chờ duyệt theo bộ lọc này.' : 'Không có phiếu theo bộ lọc này.'}</div>`;
    if (cho) ds.sort((a, b) => K.gioCho(b) - K.gioCho(a)); else ds.sort((a, b) => String(b.ngayGhiSo || b.ngayLap).localeCompare(String(a.ngayGhiSo || a.ngayLap)));
    let trang;
    return `<div class="table-wrap"><table class="data-table"><thead><tr><th>Mã phiếu</th><th>Loại phiếu</th><th>Kho, mục đích</th><th>Người lập</th><th>Nội dung</th><th class="num">Giá trị</th><th>${cho ? 'Đang chờ' : 'Ngày ghi sổ'}</th><th>Trạng thái</th>${cho ? '<th>Cấp duyệt</th>' : ''}<th></th></tr></thead><tbody>
      ${(trang = chiaTrang(ds.map((p) => {
        const d = cho ? K.duocDuyet(p, nguoi()) : null;
        return `<tr><td>${lkPhieu(p.ma)}<div class="small muted">${K.ngayGio(p.ngayLap)}</div></td><td>${esc(K.tenLoai(p.loai))}${p.goc ? `<div class="small muted">Gốc: ${esc(p.goc)}</div>` : ''}</td><td>${esc(K.tenKho(p.kho))}<div>${mucDich(p.mucDich)}</div></td><td>${esc(K.ten(p.nguoiLap))}</td><td style="min-width:190px;">${esc(p.noiDung)}</td><td class="num" style="white-space:nowrap;">${K.tien(p.giaTri)}</td>
        <td>${cho ? thoiGianCho(p) : K.ngayGio(p.ngayGhiSo)}</td><td>${ttPhieu(p)}${p.loiGhiSo.length ? '<div class="small" style="color:#BE123C;">Chưa ghi sổ được</div>' : ''}</td>${cho ? `<td>${K.buocDuyet(p) === 2 ? 'Duyệt cuối' : p.chinhSach.soCap === 2 ? 'Duyệt lần một' : 'Một cấp'}<div class="small muted">${esc(K.ten(K.nguoiDuyetHienTai(p)))}</div></td>` : ''}
        <td><button type="button" class="btn btn-sm ${d && d.ok ? 'btn-primary' : ''}" onclick="KhoGD.moPhieu('${p.ma}')">${d && d.ok ? 'Xem và duyệt' : 'Xem'}</button></td></tr>`;
      }))).than}</tbody></table></div>${trang.thanh}`;
  }
  function doiLoc(id, kieu, k, v) { giaTriLoc(id)[k] = v; const b = el('kgBang-' + id); if (b) b.innerHTML = bangPhieu(id, kieu); }
  function manPhieu(id, kieu) {
    const f = giaTriLoc(id); const cho = kieu === 'cho';
    const s = (nhan, k, ds, dau) => o(nhan, `<select onchange="KhoGD.doiLoc('${id}','${kieu}','${k}',this.value)">${luaChon(ds, f[k], dau)}</select>`);
    const loai = Object.keys(K.LOAI_PHIEU).filter((l) => kieu !== 'kho' || !K.LOAI_PHIEU[l].yeuCau).map((l) => [l, K.tenLoai(l)]);
    const n = K.nguoi(nguoi());
    return `<div class="card"><div class="kg-loc">
      ${o('Tìm phiếu', `<input value="${esc(f.tim)}" placeholder="Mã phiếu, người lập, SKU, nội dung" oninput="KhoGD.doiLoc('${id}','${kieu}','tim',this.value)">`)}
      ${s('Loại phiếu', 'loai', loai, 'Tất cả')}${s('Kho', 'kho', K.doc().khos.filter((k) => !n.kho.length || n.kho.includes(k.ma)).map((k) => [k.ma, k.ten]), 'Tất cả')}
      ${s('Mục đích', 'md', Object.entries(K.MUC_DICH), 'Tất cả')}
      ${s('Giá trị', 'gia', [['duoi', 'Dưới ngưỡng duyệt cuối'], ['tu', 'Từ ngưỡng trở lên']], 'Tất cả')}
      ${cho ? s('Thời gian chờ', 'cho', [['1', 'Từ 1 ngày'], ['qua', 'Quá hạn']], 'Tất cả') + s('Việc của tôi', 'cuaToi', [['1', 'Phiếu tôi duyệt được'], ['', 'Mọi phiếu trong kho của tôi']]) : kieu === 'ghiSo' ? '' : s('Trạng thái', 'tt', K.TT_PHIEU.concat(kieu === 'kho' ? [] : K.TT_YEU_CAU.filter((x) => !K.TT_PHIEU.includes(x))), 'Tất cả')}
    </div><div id="kgBang-${id}">${bangPhieu(id, kieu)}</div></div>`;
  }

  // ---------- Chi tiết phiếu ----------
  function gopMa(x) { const ds = K.maCuaDong(x); return ds.length ? (ds.length > 3 ? `<details><summary>${K.so(ds.length)} mã, từ ${esc(ds[0])}</summary>${ds.map(esc).join('<br>')}</details>` : ds.map(esc).join('<br>')) : esc(x.ma || '-'); }
  function moPhieu(ma) {
    if (global.KhoGD.moThay && global.KhoGD.moThay(ma)) return; // yêu cầu cấp, trả, đợt giao và ngoại lệ có cửa sổ riêng
    const p = K.phieu(ma); if (!p) { toast('Phiếu này không có trong dữ liệu mẫu.', 'info'); return; }
    const toi = nguoi(); const n = K.nguoi(toi); const b = K.buocDuyet(p); const d = b ? K.duocDuyet(p, toi) : null; const cs = p.chinhSach;
    const laDuyet = n.vaiTro.some((v) => v.startsWith('Người duyệt'));
    const lg = p.goc && K.phieu(p.goc) ? K.phieu(p.goc).loai : p.loai;
    const quyen = (t) => K.kiemQuyen(toi, { thaoTac: t, nghiepVu: K.NV_CUA_LOAI[lg], kho: p.kho, mucDich: p.mucDich }).ok;
    const xemGia = n.giaVon || (p.nguoiLap === toi && !GIA_TU_TINH.includes(p.loai)) || laDuyet;
    const nut = []; let ghiChu = '';
    // Phần riêng của phiếu nhập, xuất và quà do kho_nhap_xuat_gd.js bổ sung
    const rieng = global.KhoGD.themPhieu ? global.KhoGD.themPhieu(p) : { html: '', nut: [], thayGui: false };
    const mdPhieu = p.loai === 'nhapQuyen' || p.dong.every((x) => K.laPhanMem(x.sku)) ? '<span class="kg-tt tim">Quyền lợi số</span>' : [...new Set(p.dong.map((x) => x.mucDich || p.mucDich))].map(mucDich).join(' ');
    const nhieuMd = new Set(p.dong.map((x) => x.mucDich || p.mucDich)).size > 1; const coChu = p.dong.some((x) => K.chuCua(x) !== K.CONG_TY); const coCl = p.dong.some((x) => x.cachLy);
    if (b && laDuyet) {
      if (d.ok) nut.push(`<button type="button" class="btn btn-danger" onclick="KhoGD.tuChoi('${ma}')">Từ chối</button>`, `<button type="button" class="btn btn-primary" onclick="KhoGD.duyet('${ma}')">${b === 1 && cs.soCap === 2 ? 'Duyệt lần một' : b === 2 ? 'Duyệt cuối' : 'Duyệt'}${!K.laYeuCau(p) && !(b === 1 && cs.soCap === 2) && !K.rieng(p).sauDuyet ? ' và ghi sổ' : ''}</button>`);
      else ghiChu = d.loi;
    }
    if (['Bản nháp', 'Nháp'].includes(p.trangThai) && p.nguoiLap === toi && !rieng.thayGui) nut.push(`<button type="button" class="btn btn-primary" onclick="KhoGD.gui('${ma}')">Gửi duyệt</button>`);
    if (p.trangThai === 'Từ chối' && p.nguoiLap === toi) nut.push(`<button type="button" class="btn btn-primary" onclick="KhoGD.moLai('${ma}')">Mở lại để sửa</button>`);
    if (p.trangThai === 'Đã phê duyệt' && (quyen('xacNhan') || laDuyet)) nut.push(`<button type="button" class="btn btn-primary" onclick="KhoGD.ghiLai('${ma}')">Ghi sổ lại</button>`);
    if (K.coTheHuy(p).ok && K.duocHuy(p, toi).ok) nut.unshift(`<button type="button" class="btn btn-danger" onclick="KhoGD.huy('${ma}')">${K.coTheHuy(p).motPhan ? (p.loai === 'ycCapPhat' ? 'Hủy phần chưa nhận' : 'Hủy phần chưa giao') : K.laYeuCau(p) ? 'Hủy yêu cầu' : 'Hủy phiếu'}</button>`);
    if (p.trangThai === 'Đã ghi sổ' && !p.goc && quyen('dao') && !K.riengGoc(p).khongDao) {
      if (!['chuyenMucDich', 'baoMat', 'thanhLy'].includes(p.loai)) nut.push(`<button type="button" class="btn" onclick="KhoGD.formDieuChinh('${ma}')">Lập điều chỉnh</button>`);
      nut.push(`<button type="button" class="btn btn-danger" onclick="KhoGD.formDao('${ma}')">Đảo chứng từ</button>`);
    }
    nut.push(...rieng.nut);
    const lk = K.lienKet(p);
    mo({
      ben: true, tieuDe: `${p.ma} - ${K.tenLoai(p.loai)}`, phu: `${ttPhieu(p)} ${mdPhieu}`,
      than: `
        ${p.loiGhiSo.length ? `<div class="kg-loi"><b>Đã duyệt nhưng chưa ghi sổ được.</b><ul>${p.loiGhiSo.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>Xử lý xong thì bấm Ghi sổ lại, không cần duyệt lại.</div>` : ''}
        ${p.trangThai === 'Từ chối' ? `<div class="kg-loi"><b>Lý do từ chối:</b> ${esc(p.lyDoTuChoi || p.lyDo || '-')}</div>` : ''}
        ${b && laDuyet && !d.ok ? `<div class="kg-bao">${esc(d.loi)}</div>` : ''}
        ${b ? `<div class="kg-tin">${cs.soCap === 2 ? `Phiếu cần duyệt 2 lần. ${esc(cs.lyDoCap.join('. '))}. Lần một: ${esc(K.ten(cs.nguoi1))}. Duyệt cuối: ${esc(K.ten(cs.nguoiCuoi))}.` : `Phiếu cần duyệt 1 lần, do ${esc(K.ten(cs.nguoi1))} duyệt.`} Nội dung phiếu bị khóa khi đang chờ duyệt.</div>` : ''}
        <div class="kg-kv">
          <div><span>Người lập</span>${esc(p.tuSinh ? 'Hệ thống Kho' : K.ten(p.nguoiLap))}, ${K.ngayGio(p.ngayLap)}</div><div><span>Kho</span>${esc(K.tenKho(p.kho))}</div>
          <div><span>Từ</span>${esc(p.nguon || '-')}</div><div><span>Đến</span>${esc(p.dich || '-')}</div>
          <div><span>Giá trị cả phiếu</span>${xemGia ? K.tien(p.giaTri) : 'Không có quyền xem giá vốn'}</div><div><span>Ngày ghi sổ</span>${K.ngayGio(p.ngayGhiSo)}</div>
          <div style="grid-column:1/-1;"><span>Nội dung</span>${esc(p.noiDung || '-')}</div>${p.goc && p.lyDo ? `<div style="grid-column:1/-1;"><span>Lý do lập</span>${esc(p.lyDo)}</div>` : ''}
        </div>
        ${rieng.html}
        <h4 class="kg-muc">Dòng hàng</h4>
        <div class="kg-cuon"><table class="kg-bang"><thead><tr><th>SKU</th><th>Tên hàng</th>${nhieuMd ? '<th>Mục đích</th>' : ''}${coChu ? '<th>Chủ sở hữu</th>' : ''}${coCl ? '<th>Kiểm tra</th>' : ''}<th class="so">${p.loai === 'dieuChinh' || p.loai === 'bbKiemKe' ? 'Chênh lệch' : 'Số lượng'}</th>${xemGia ? '<th class="so">Đơn giá</th><th class="so">Thành tiền</th>' : ''}<th>Mã</th></tr></thead><tbody>
          ${p.dong.map((x) => `<tr><td class="kg-ma">${esc(x.sku)}</td><td>${esc(x.ten)}</td>${nhieuMd ? `<td>${mucDich(x.mucDich || p.mucDich)}</td>` : ''}${coChu ? `<td>${esc(K.chuCua(x))}</td>` : ''}${coCl ? `<td>${x.cachLy ? (['baoMat', 'thanhLy'].includes(p.loai) ? 'Đang ở khu cách ly' : 'Không đạt, vào cách ly') : 'Đạt'}</td>` : ''}<td class="so">${(p.loai === 'dieuChinh' || p.loai === 'bbKiemKe') && x.sl > 0 ? '+' : ''}${K.so(x.sl)}${x.daGiao != null ? `<div class="kg-goi">Đã giao ${K.so(x.daGiao)}</div>` : ''}</td>${xemGia ? `<td class="so">${K.tien(x.gia)}</td><td class="so">${K.tien(Math.abs(x.sl) * x.gia)}</td>` : ''}<td class="kg-ma">${gopMa(x)}</td></tr>`).join('')}
        </tbody></table></div>
        <h4 class="kg-muc">Phiếu liên quan</h4>
        ${lk.length ? `<ul class="kg-dong">${lk.map((x) => `<li>${esc(x.quanHe)}: ${lkPhieu(x.ma)} ${x.trangThai ? tt(x.trangThai) : ''}</li>`).join('')}</ul>` : '<div class="kg-goi">Chưa có phiếu liên quan.</div>'}
        <h4 class="kg-muc">Lịch sử phiếu</h4>
        <ul class="kg-dong">${p.lichSu.slice().reverse().map((h) => `<li><b>${esc(h.hanhDong)}</b> <span class="phu">- ${esc(h.nguoi)}, ${K.ngayGio(h.luc)}</span><div>${h.truoc && h.truoc !== h.sau ? `Trước: ${esc(h.truoc)}. Sau: ${esc(h.sau)}` : `Trạng thái: ${esc(h.sau)}`}</div>${h.yKien ? `<div class="phu">${esc(h.yKien)}</div>` : ''}</li>`).join('')}</ul>`,
      chan: `${ghiChu ? `<span class="trai">${esc(ghiChu)}</span>` : ''}${nut.join('')}`
    });
  }
  function xongViec(r, tin, ma) {
    if (!r.ok) { baoLoi(r.loi); return; }
    lamMoi(); if (ma) moPhieu(ma); toast(tin);
  }
  function duyet(ma) {
    const r = K.duyetPhieu(ma, nguoi());
    if (!r.ok) { baoLoi(r.loi); return; }
    lamMoi(); moPhieu(ma);
    if (r.cho) toast(`Đã duyệt lần một ${ma}. Chờ ${K.ten(r.phieu.chinhSach.nguoiCuoi)} duyệt cuối.`);
    else if (r.ghiSo && !r.ghiSo.ok) toast(`Đã duyệt ${ma} nhưng chưa ghi sổ được.`, 'error');
    else if (r.phieu.choNhan) toast(r.phieu.choGiao ? `Đã duyệt ${ma}. Chờ Thủ kho giao vật tư.` : `Đã duyệt ${ma}. Chờ người nhận xác nhận.`);
    else toast(r.ghiSo ? `Đã duyệt và ghi sổ ${ma}.` : `Đã duyệt ${ma}.`);
  }
  const tuChoi = (ma) => hoiLyDo({ tieuDe: `Từ chối ${ma}`, phu: 'Hàng đang giữ cho phiếu sẽ được nhả. Người lập sửa và gửi lại được.', nut: 'Từ chối phiếu', xong: (l) => { const r = K.tuChoi(ma, nguoi(), l); if (r.ok) xongViec(r, `Đã từ chối ${ma}.`, ma); return r; } });
  const huy = (ma) => { const c = K.coTheHuy(K.phieu(ma)); hoiLyDo({ tieuDe: `${c.motPhan ? 'Hủy phần chưa giao của' : 'Hủy'} ${ma}`, phu: c.motPhan ? `Còn ${K.so(c.con)} chưa giao. Phần đã giao giữ nguyên, yêu cầu chuyển sang Hoàn tất.` : 'Phiếu đã hủy không mở lại được. Hàng đang giữ sẽ được nhả.', nut: 'Hủy', xong: (l) => { const r = K.huy(ma, nguoi(), l); if (r.ok) xongViec(r, `Đã hủy ${ma}.`, ma); return r; } }); };
  const gui = (ma) => xongViec(K.guiDuyet(ma, nguoi()), `Đã gửi duyệt ${ma}.`, ma);
  const moLai = (ma) => xongViec(K.moLai(ma, nguoi()), `${ma} đã về bản nháp.`, ma);
  function ghiLai(ma) { const r = K.ghiSo(ma, nguoi()); lamMoi(); moPhieu(ma); toast(r.ok ? `Đã ghi sổ ${ma}.` : 'Vẫn chưa ghi sổ được. Xem lý do ở đầu phiếu.', r.ok ? 'success' : 'error'); }

  function formDao(ma) {
    const p = K.phieu(ma); const dk = K.dieuKienDao(p);
    mo({
      tang: 2, giu: true, tieuDe: `Đảo chứng từ ${ma}`, phu: 'Đảo toàn bộ phiếu gốc. Chứng từ đảo luôn phải duyệt và ghi theo ngày ghi sổ thực tế.',
      than: `<ul class="kg-dk" style="margin:0 0 14px;">${dk.ds.map((x) => `<li><span class="${x.dat ? 'dat' : 'khong'}">${x.dat ? 'Đạt' : 'Không đạt'}</span><span style="grid-column:2/-1;">${esc(x.noiDung)} ${esc(x.cach)}</span></li>`).join('')}</ul>
        ${dk.ok ? `<h4 class="kg-muc">Tồn thay đổi sau khi duyệt</h4><div class="kg-cuon"><table class="kg-bang"><thead><tr><th>SKU</th><th>Phiếu gốc</th><th>Chứng từ đảo</th></tr></thead><tbody>${p.dong.map((d) => { const h = K.huongDong(p, d); const s = (x) => (x ? `${x > 0 ? '+' : '-'}${K.so(Math.abs(d.sl))}` : 'Không đổi tổng tồn'); return `<tr><td class="kg-ma">${esc(d.sku)}</td><td>${s(h)}</td><td>${s(-h)}</td></tr>`; }).join('')}</tbody></table></div><div style="margin-top:12px;">${o('Lý do đảo', '<textarea id="kgLyDoDao" maxlength="500"></textarea>', true)}</div>` : cachSua()}`,
      chan: `<button type="button" class="btn" onclick="KhoGD.dong(2)">Đóng</button>${dk.ok ? `<button type="button" class="btn btn-danger" onclick="KhoGD.guiDao('${ma}')">Gửi duyệt chứng từ đảo</button>` : ''}`
    });
  }
  function guiDao(ma) { const r = K.lapDao(ma, nguoi(), gt('kgLyDoDao')); if (!r.ok) { baoLoi(r.loi, 2); return; } dong(2); lamMoi(); moPhieu(r.phieu.ma); toast(`Đã gửi duyệt chứng từ đảo ${r.phieu.ma}.`); }
  function formDieuChinh(ma) {
    const p = K.phieu(ma);
    mo({
      tang: 2, giu: true, tieuDe: `Lập chứng từ điều chỉnh cho ${ma}`, phu: 'Dùng khi phiếu sai một phần. Chỉ ghi phần chênh lệch và phải duyệt.',
      than: `<div class="kg-cuon"><table class="kg-bang"><thead><tr><th>SKU</th><th class="so">Số trên phiếu</th><th>Số đúng</th></tr></thead><tbody>${p.dong.map((d, i) => `<tr><td><span class="kg-ma">${esc(d.sku)}</span><div>${esc(d.ten)}</div></td><td class="so">${K.so(Math.abs(d.sl))}</td><td class="kg-o"><input type="number" min="0" step="1" id="kgDc${i}" value="${Math.abs(d.sl)}" aria-label="Số đúng của ${esc(d.sku)}" style="width:110px;"></td></tr>`).join('')}</tbody></table></div><div style="margin-top:12px;">${o('Lý do điều chỉnh', '<textarea id="kgLyDoDc" maxlength="500"></textarea>', true)}</div>`,
      chan: `<button type="button" class="btn" onclick="KhoGD.dong(2)">Đóng</button><button type="button" class="btn btn-primary" onclick="KhoGD.guiDieuChinh('${ma}')">Gửi duyệt điều chỉnh</button>`
    });
  }
  function guiDieuChinh(ma) {
    const p = K.phieu(ma);
    if (p.dong.some((_d, i) => gt('kgDc' + i).trim() === '')) { baoLoi('Nhập số đúng cho mọi dòng.', 2); return; }
    const r = K.lapDieuChinh(ma, nguoi(), p.dong.map((d, i) => Number(gt('kgDc' + i)) - Math.abs(d.sl)), gt('kgLyDoDc'));
    if (!r.ok) { baoLoi(r.loi, 2); return; } dong(2); lamMoi(); moPhieu(r.phieu.ma); toast(`Đã gửi duyệt điều chỉnh ${r.phieu.ma}.`);
  }
  const cachSua = () => `<div class="kg-cuon"><table class="kg-bang"><thead><tr><th>Tình huống</th><th>Cách sửa</th></tr></thead><tbody>${K.CACH_SUA.map((x) => `<tr><td>${esc(x[0])}</td><td>${esc(x[1])}</td></tr>`).join('')}</tbody></table></div>`;

  // ---------- Ô quét mã dùng chung ----------
  const quet = {};
  function oQuet(id, ctx, doi) {
    const cu = quet[id];
    quet[id] = { ctx, doi, ls: cu && cu.ctx.phieu === ctx.phieu ? cu.ls : [], tay: cu ? cu.tay : false };
    return `<div class="kg-quet" id="kgQuet-${id}">${veQuet(id)}</div>`;
  }
  function veQuet(id) {
    const q = quet[id]; const c = q.ctx; const cuoi = q.ls[0];
    const thieu = c.dong.findIndex((d) => d.quet.length < d.can);
    const mauLoi = [['Đang cách ly', 'UNT00001103'], ['Hàng quà tặng', 'UNT00001130'], ['Giữ cho đơn khác', 'UNT00001128'], ['Ở kho khác', c.kho === K.KHO0 ? 'UNT00011011' : 'UNT00001101'], ['Mã chưa có', 'UNT99999999']];
    return `
      <label class="kg-nhan" for="kgQuetO-${id}">Quét mã hàng</label>
      <div class="kg-quet-o"><input id="kgQuetO-${id}" autocomplete="off" placeholder="Quét hoặc nhập PRD, UNT, Serial" onkeydown="if(event.key==='Enter'){event.preventDefault();KhoGD.nhanMa('${id}',this.value);}"><button type="button" class="btn btn-primary" onclick="KhoGD.nhanMa('${id}',document.getElementById('kgQuetO-${id}').value)">Kiểm tra mã</button></div>
      <label class="kg-chon" style="margin-top:6px;"><input type="checkbox" ${q.tay ? 'checked' : ''} onchange="KhoGD.datTay('${id}',this.checked)"><span>Nhập tay vì máy quét hỏng hoặc tem mờ. Vẫn kiểm tra như khi quét, lịch sử ghi là nhập tay.</span></label>
      <div class="kg-goi" style="margin:8px 0 4px;">Mã mẫu để thử</div>
      <div class="kg-chip">${thieu >= 0 ? `<button type="button" onclick="KhoGD.quetMau('${id}',${thieu})">Mã đúng của ${esc(c.dong[thieu].sku)}</button>` : ''}${thieu >= 0 && c.dong[thieu].can - c.dong[thieu].quet.length > 1 && !c.khongGioiHan ? `<button type="button" onclick="KhoGD.quetHet('${id}')">Quét đủ các dòng</button>` : ''}${mauLoi.map((x) => `<button type="button" onclick="KhoGD.nhanMa('${id}','${x[1]}')">${x[0]}</button>`).join('')}</div>
      <div aria-live="polite">${cuoi ? `<div class="${cuoi.ok ? 'kg-tin' : cuoi.lap || cuoi.du ? 'kg-bao' : 'kg-loi'}" style="margin:10px 0 0;"><b>${esc(cuoi.thongBao)}</b>${cuoi.dieuKien.length ? `<ul class="kg-dk">${cuoi.dieuKien.map((x) => `<li><span>${esc(x.ten)}</span><span class="${x.dat ? 'dat' : 'khong'}">${x.dat ? 'Đạt' : 'Không'}</span><span>${esc(x.noiDung)}</span></li>`).join('')}</ul>` : ''}${cuoi.chuaCo && cuoi.duocDangKy ? `<div style="margin-top:8px;"><button type="button" class="btn btn-sm" onclick="KhoGD.dangKyMa('${esc(cuoi.ma)}','${id}')">Đăng ký mã này</button></div>` : ''}</div>` : ''}</div>
      <div class="kg-cuon" style="margin-top:10px;background:#fff;"><table class="kg-bang"><thead><tr><th>Dòng hàng</th><th>Mục đích</th><th class="so">Đã quét</th><th>Mã đã nhận</th></tr></thead><tbody>${c.dong.map((d, i) => `<tr><td><span class="kg-ma">${esc(d.sku)}</span><div>${esc((K.sku(d.sku) || {}).name || '')}</div></td><td>${mucDich(d.mucDich)}</td><td class="so"><b>${K.so(d.quet.length)}</b> / ${K.so(d.can)}</td><td>${gomMa(d).map((g) => `<div style="white-space:nowrap;"><span class="kg-ma">${esc(g.ma)}</span>${g.n > 1 ? ` x ${K.so(g.n)}` : ''}${g.tay ? ' <span class="kg-goi">nhập tay</span>' : ''} <button type="button" class="kg-lk" onclick="KhoGD.boMa('${id}',${i},'${esc(g.ma)}')" aria-label="Bỏ mã ${esc(g.ma)}">Bỏ</button></div>`).join('') || '<span class="kg-goi">Chưa quét</span>'}</td></tr>`).join('')}</tbody></table></div>`;
  }
  function gomMa(d) { const m = new Map(); d.quet.forEach((x) => { const g = m.get(x.ma) || { ma: x.ma, n: 0, tay: false }; g.n += 1; g.tay = g.tay || x.nhapTay; m.set(x.ma, g); }); return Array.from(m.values()); }
  function veLaiQuet(id, focus) { const d = el('kgQuet-' + id); if (d) { d.innerHTML = veQuet(id); if (focus) el('kgQuetO-' + id).focus(); } if (quet[id].doi) quet[id].doi(quet[id].ctx, id); }
  function nhanMa(id, ma) {
    const q = quet[id]; const r = K.quetMa(ma, q.ctx, q.tay); q.ls.unshift(r);
    if (r.ok) q.ctx.dong[r.dong].quet.push({ ma: r.ma, nhapTay: q.tay, luc: r.luc });
    veLaiQuet(id, true); return r;
  }
  const quetMau = (id, i) => nhanMa(id, K.maDungTiep(quet[id].ctx, i));
  function quetHet(id) {
    const q = quet[id];
    q.ctx.dong.forEach((d, i) => { while (d.quet.length < d.can) { const r = K.quetMa(K.maDungTiep(q.ctx, i), q.ctx, q.tay); q.ls.unshift(r); if (!r.ok || r.dong !== i) return; d.quet.push({ ma: r.ma, nhapTay: q.tay, luc: r.luc }); } });
    veLaiQuet(id, true);
  }
  function boMa(id, i, ma) { const d = quet[id].ctx.dong[i]; const j = d.quet.map((x) => x.ma).lastIndexOf(ma); if (j >= 0) d.quet.splice(j, 1); veLaiQuet(id, true); }
  const datTay = (id, v) => { quet[id].tay = v; };
  const quetDu = (id) => !!quet[id] && quet[id].ctx.dong.every((d) => d.quet.length >= d.can);
  const maDaQuet = (id) => (quet[id] ? quet[id].ctx.dong.flatMap((d) => d.quet) : []);
  const xoaQuet = (id) => { delete quet[id]; };
  function dangKyMa(ma, idQuet) {
    mo({ tang: 2, co: 'hep', tieuDe: 'Đăng ký mã mới', phu: `Gắn ${esc(ma)} vào một SKU đang dùng.`, than: o('SKU', `<select id="kgDkSku">${luaChon(K.doc().skus.filter((s) => s.status === 'Đang dùng' && s.banChat === 'Vật lý').map((s) => [s.sku, `${s.sku} - ${s.name}`]), '', 'Chọn SKU')}</select>`, true) + '<div class="kg-goi">Hàng theo dõi từng chiếc phải nhập kho rồi mới xuất được.</div>', chan: `<button type="button" class="btn" onclick="KhoGD.dong(2)">Đóng</button><button type="button" class="btn btn-primary" onclick="KhoGD.luuDangKy('${esc(ma)}','${idQuet || ''}')">Đăng ký mã</button>` });
  }
  function luuDangKy(ma, idQuet) {
    if (!gt('kgDkSku')) { baoLoi('Chọn SKU.', 2); return; }
    const r = K.ganMaNsx(gt('kgDkSku'), ma, nguoi()); if (!r.ok) { baoLoi(r.loi, 2); return; }
    dong(2); if (idQuet) nhanMa(idQuet, ma); else lamMoi(); toast(`Đã đăng ký mã ${ma}.`);
  }

  // ---------- In tem ----------
  let tem = null;
  function formInTem(ds) { tem = { ds: ds.slice(), soBan: 1, mau: (K.doc().mauTem.find((m) => m.macDinh) || K.doc().mauTem[0]).id, lyDo: '' }; veInTem(); }
  function oTem(ma, mau) {
    const m = K.timMa(ma); const s = m ? K.sku(m.sku) : null; const ty = 3.4;
    return `<div class="kg-tem-1" style="width:${Math.round(mau.rong * ty)}px;height:${Math.round(mau.cao * ty)}px;">${K.svgCode128(ma, Math.round(mau.cao * ty * 0.5))}<div class="kg-ma">${esc(ma)}</div>${mau.hienTen ? `<small>${esc(s ? s.name : 'Tên SKU')}</small>` : ''}</div>`;
  }
  function veInTem() {
    const st = K.doc(); const mau = st.mauTem.find((m) => m.id === tem.mau); const ds = tem.ds.map(K.timMa).filter(Boolean); const khong = ds.filter((m) => m.hieuLuc !== 'Đang hiệu lực'); const inLai = ds.some((m) => m.hieuLuc === 'Đang hiệu lực' && m.soLanIn > 0);
    const duoc = ds.filter((m) => m.hieuLuc === 'Đang hiệu lực');
    mo({
      co: 'rong', tieuDe: inLai ? 'In lại tem' : 'In tem', phu: `${K.so(duoc.length)} mã`,
      than: `${khong.length ? `<div class="kg-bao">Không in được ${khong.map((m) => `${esc(m.ma)} (${esc(K.chuan(m.hieuLuc))})`).join(', ')}. Chỉ in mã đang hiệu lực.</div>` : ''}
        <div class="kg-luoi">${o('Mẫu tem', `<select onchange="KhoGD.datTem('mau',this.value)">${luaChon(st.mauTem.filter((m) => m.dangDung).map((m) => [m.id, `${m.ten} (${m.rong} x ${m.cao} mm)`]), tem.mau)}</select>`, true)}${o('Số bản mỗi mã', `<input type="number" min="1" max="100" step="1" value="${tem.soBan}" onchange="KhoGD.datTem('soBan',this.value)">`, true)}
        ${inLai ? `<div class="kg-o ca"><label>Lý do in lại<span class="batbuoc">*</span></label><div class="kg-chip" role="radiogroup">${K.LY_DO_IN_LAI.map((l) => `<label class="kg-chon" style="margin-right:14px;"><input type="radio" name="kgLyDoIn" ${tem.lyDo === l ? 'checked' : ''} onchange="KhoGD.datTem('lyDo','${l}')"><span>${l}</span></label>`).join('')}</div></div>` : ''}</div>
        <h4 class="kg-muc">Xem trước</h4><div class="kg-tem" style="grid-template-columns:repeat(${mau.kieu === 'a4' ? Math.min(mau.cot, 4) : 1},max-content);">${duoc.slice(0, 12).map((m) => oTem(m.ma, mau)).join('') || '<div class="kg-goi">Không có mã in được.</div>'}</div>${duoc.length > 12 ? `<div class="kg-goi">Còn ${K.so(duoc.length - 12)} tem không hiện ở đây.</div>` : ''}`,
      chan: `<button type="button" class="btn" onclick="KhoGD.dong(1)">Đóng</button><button type="button" class="btn btn-primary" ${duoc.length ? '' : 'disabled'} onclick="KhoGD.xacNhanIn()">In ${K.so(duoc.length * tem.soBan)} tem</button>`
    });
  }
  function datTem(k, v) { tem[k] = k === 'soBan' ? Number(v) : v; veInTem(); }
  function xacNhanIn() { const r = K.inTem(tem.ds, tem.soBan, tem.mau, tem.lyDo, nguoi()); if (!r.ok) { baoLoi(r.loi); return; } dong(1); lamMoi(); toast(`Đã ghi lệnh in ${K.so(r.daIn * tem.soBan)} tem vào lịch sử in.`); }
  function lichSuIn(tim, kho) {
    const q = K.boDau(tim || ''); const cuaKho = (ma) => { const m = K.timMa(ma); return !kho || !m || !m.kho || m.kho === kho; };
    const ds = K.doc().lichSuIn.filter((x) => cuaKho(x.ma)).filter((x) => !q || K.boDau(`${x.ma} ${x.nguoi} ${x.lyDo}`).includes(q));
    return ds.length ? `<div class="table-wrap"><table class="data-table"><thead><tr><th>Mã</th><th>Tên hàng</th><th class="num">Số bản</th><th>Mẫu tem</th><th>Người in</th><th>Thời gian</th><th>Lý do in lại</th></tr></thead><tbody>${ds.map((x) => `<tr><td class="kg-ma">${esc(x.ma)}</td><td>${esc(((K.sku((K.timMa(x.ma) || {}).sku)) || {}).name || '-')}</td><td class="num">${K.so(x.soBan)}</td><td>${esc(x.mau)}</td><td>${esc(x.nguoi)}</td><td>${K.ngayGio(x.luc)}</td><td>${esc(x.lyDo || 'In lần đầu')}</td></tr>`).join('')}</tbody></table></div>` : '<div class="kg-trong">Chưa có lần in nào theo từ tìm này.</div>';
  }

  // Màn In tem của từng kho: quét một mã hoặc chọn nhiều mã trong danh sách
  const mit = {};
  function manInTem(id, kho) {
    mit[id] = mit[id] || { kho, tab: 'in', tim: '', loai: '', md: '', hl: 'Đang hiệu lực', trang: 1, chon: [], timLs: '' };
    return `<div id="kgIt-${id}">${veManInTem(id)}</div>`;
  }
  function dsMaIn(id) {
    const f = mit[id]; const q = K.boDau(f.tim);
    return K.doc().maVach.filter((m) => m.loai !== 'ENT' && (m.loai === 'PRD' || m.kho === f.kho)
      && (!f.loai || m.loai === f.loai) && (!f.md || m.mucDich === f.md) && (!f.hl || m.hieuLuc === f.hl)
      && (!q || K.boDau([m.ma, m.serial, m.sku, (K.sku(m.sku) || {}).name].join(' ')).includes(q)));
  }
  function bangMaIn(id) {
    const f = mit[id]; const ds = dsMaIn(id); const co = 10; const tong = Math.max(1, Math.ceil(ds.length / co)); f.trang = Math.min(f.trang, tong);
    const hien = ds.slice((f.trang - 1) * co, f.trang * co); const chonHet = hien.length > 0 && hien.every((m) => f.chon.includes(m.ma));
    if (!ds.length) return '<div class="kg-trong">Không có mã theo bộ lọc này.</div>';
    return `<div class="table-wrap"><table class="data-table"><thead><tr><th><input type="checkbox" aria-label="Chọn cả trang" ${chonHet ? 'checked' : ''} onchange="KhoGD.itChonTrang('${id}',this.checked)"></th><th>Mã</th><th>Tên hàng</th><th>Mục đích</th><th>Hiệu lực</th><th>Trạng thái hàng</th><th class="num">Đã in</th><th></th></tr></thead><tbody>
      ${hien.map((m) => `<tr><td><input type="checkbox" aria-label="Chọn ${esc(m.ma)}" ${f.chon.includes(m.ma) ? 'checked' : ''} ${m.hieuLuc === 'Đang hiệu lực' ? '' : 'disabled'} onchange="KhoGD.itChon('${id}','${esc(m.ma)}',this.checked)"></td><td><span class="kg-ma">${esc(m.ma)}</span>${m.serial ? `<div class="small muted">${esc(m.serial)}</div>` : ''}</td><td>${esc((K.sku(m.sku) || {}).name || '')}<div class="small muted">${esc(m.sku)}</div></td><td>${m.loai === 'PRD' ? '<span class="muted">Chung cho SKU</span>' : mucDich(m.mucDich)}</td><td>${tt(m.hieuLuc)}</td><td>${m.loai === 'PRD' ? '-' : esc(m.trangThai)}</td><td class="num">${K.so(m.soLanIn || 0)}</td><td><button type="button" class="btn btn-sm" ${m.hieuLuc === 'Đang hiệu lực' ? '' : 'disabled'} onclick="KhoGD.formInTem(['${esc(m.ma)}'])">${m.soLanIn ? 'In lại' : 'In tem'}</button></td></tr>`).join('')}</tbody></table></div>
      <div class="pagination-bar"><div>${K.so(ds.length)} mã, trang ${f.trang}/${tong}${f.chon.length ? `, đã chọn ${K.so(f.chon.length)}` : ''}</div><div class="pager">
      <button type="button" class="btn btn-sm btn-primary" ${f.chon.length ? '' : 'disabled'} onclick="KhoGD.itIn('${id}')">In mã đã chọn</button>
      <button type="button" class="btn btn-sm" ${f.trang <= 1 ? 'disabled' : ''} onclick="KhoGD.itDat('${id}','trang',${f.trang - 1})">← Trước</button><button type="button" class="btn btn-sm" ${f.trang >= tong ? 'disabled' : ''} onclick="KhoGD.itDat('${id}','trang',${f.trang + 1})">Sau →</button></div></div>`;
  }
  function veManInTem(id) {
    const f = mit[id]; const nut = (k, t) => `<button type="button" class="tab-btn ${f.tab === k ? 'active' : ''}" onclick="KhoGD.itTab('${id}','${k}')">${t}</button>`;
    const chon = (nhan, k, ds, dau) => o(nhan, `<select onchange="KhoGD.itDat('${id}','${k}',this.value)">${luaChon(ds, f[k], dau)}</select>`);
    return `<div class="tabs">${nut('in', 'Chọn mã để in')}${nut('ls', 'Lịch sử in')}</div>${f.tab === 'ls' ? `<div class="card"><div class="kg-loc">${o('Tìm trong lịch sử', `<input value="${esc(f.timLs)}" placeholder="Mã, người in, lý do" oninput="KhoGD.itTimLs('${id}',this.value)">`)}</div><div id="kgItLs-${id}">${lichSuIn(f.timLs, f.kho)}</div></div>`
      : `<div class="card"><div class="card-body"><label class="kg-nhan" for="kgItO-${id}">Quét mã để in ngay</label><div class="kg-quet-o"><input id="kgItO-${id}" autocomplete="off" placeholder="Quét hoặc nhập PRD, UNT, Serial" onkeydown="if(event.key==='Enter'){event.preventDefault();KhoGD.itQuet('${id}');}"><button type="button" class="btn btn-primary" onclick="KhoGD.itQuet('${id}')">In tem</button></div><div id="kgItLoi-${id}" aria-live="polite"></div></div></div>
      <div class="card"><div class="kg-loc">${o('Tìm mã', `<input value="${esc(f.tim)}" placeholder="Mã, Serial, SKU, tên hàng" oninput="KhoGD.itDat('${id}','tim',this.value)">`)}${chon('Loại mã', 'loai', [['PRD', 'Mã chung của SKU'], ['UNT', 'Mã từng chiếc']], 'Tất cả')}${chon('Mục đích', 'md', Object.keys(K.MUC_DICH).map((k) => [k, K.MUC_DICH[k]]), 'Tất cả')}${chon('Hiệu lực', 'hl', ['Đang hiệu lực', 'Dự kiến', 'Ngừng dùng'], 'Tất cả')}</div><div id="kgItBang-${id}">${bangMaIn(id)}</div></div>`}`;
  }
  const itTab = (id, t) => { mit[id].tab = t; el('kgIt-' + id).innerHTML = veManInTem(id); };
  const itDat = (id, k, v) => { mit[id][k] = v; if (k !== 'trang') mit[id].trang = 1; el('kgItBang-' + id).innerHTML = bangMaIn(id); };
  const itTimLs = (id, v) => { mit[id].timLs = v; el('kgItLs-' + id).innerHTML = lichSuIn(v, mit[id].kho); };
  const itChon = (id, ma, v) => { const f = mit[id]; f.chon = f.chon.filter((x) => x !== ma); if (v) f.chon.push(ma); el('kgItBang-' + id).innerHTML = bangMaIn(id); };
  const itChonTrang = (id, v) => { const f = mit[id]; const ds = dsMaIn(id).slice((f.trang - 1) * 10, f.trang * 10).filter((m) => m.hieuLuc === 'Đang hiệu lực').map((m) => m.ma); f.chon = f.chon.filter((x) => !ds.includes(x)); if (v) f.chon = f.chon.concat(ds); el('kgItBang-' + id).innerHTML = bangMaIn(id); };
  const itIn = (id) => { const ds = mit[id].chon.slice(); mit[id].chon = []; formInTem(ds); };
  function itQuet(id) {
    const ma = gt('kgItO-' + id).trim(); const m = ma ? K.timMa(ma) : null; const f = mit[id];
    const loi = !ma ? 'Quét hoặc nhập mã cần in.' : !m ? `Mã ${ma} chưa có trong hệ thống.` : m.loai === 'ENT' ? 'Quyền lợi số không in tem.' : m.loai !== 'PRD' && m.kho !== f.kho ? `Hàng đang ở ${K.tenKho(m.kho)}, không in tại kho này.` : m.hieuLuc !== 'Đang hiệu lực' ? `Mã ${K.chuan(m.hieuLuc)}, chưa in được.` : '';
    el('kgItLoi-' + id).innerHTML = loi ? `<div class="kg-loi" style="margin:10px 0 0;">${esc(loi)}</div>` : ''; if (!loi) formInTem([m.ma]);
  }

  // Menu Kho cấp 0, dùng chung cho hai trang; thứ tự theo sitemap
  const MENU_CAP0 = [
    { group: 'Tồn kho và mã hàng', items: [{ id: 's1', num: 1, title: 'Tồn kho' }, { id: 's2', num: 2, title: 'In tem và tra mã' }] },
    { group: 'Nhập và xuất', items: [{ id: 's3', num: 3, title: 'Nhập kho' }, { id: 's4', num: 4, title: 'Xuất bán' }, { id: 's5', num: 5, title: 'Quà tặng và quyền lợi số' }] },
    { group: 'Tài sản', items: [{ id: 's8', num: 6, title: 'Tài sản, cấp phát và thu hồi' }, { id: 's10', num: 7, title: 'Chuyển đổi mục đích' }] },
    { group: 'Đại lý', items: [{ id: 's6', num: 8, title: 'Cấp hàng, trả hàng và ký gửi' }] },
    { group: 'Xử lý và kiểm soát', items: [{ id: 's7', num: 9, title: 'Sự cố, bảo hành và đổi trả' }, { id: 's9', num: 10, title: 'Kiểm kê' }, { id: 's11', num: 11, title: 'Lịch sử phiếu và sửa sai' }] },
    { group: 'Công việc và theo dõi', items: ['viec', 'nhanh', 'dash', 'bc', 'cb'].map((k, i) => ({ id: 'td_' + k, num: 12 + i, title: ['Trung tâm công việc', 'Quét nhanh', 'Dashboard', 'Báo cáo', 'Cảnh báo'][i] })) },
    { group: 'Bổ sung, đối soát và sau bán', items: ['mm', 'kg', 'th', 'mat', 'bh', 'tong'].map((k, i) => ({ id: 'td_' + k, num: 17 + i, title: ['Đề xuất bổ sung, Min - Max', 'Đối soát ký gửi', 'Trả hàng và nhập hoàn', 'Biên bản mất, hỏng hẳn', 'Sắp hết bảo hành', 'Nghiệp vụ tổng hợp'][i] })) }
  ];
  const menuCap0 = (manCoSan, trangKia) => MENU_CAP0.map((n) => ({ group: n.group, items: n.items.map((m) => Object.assign({ wf: '' }, m, manCoSan.includes(m.id) ? {} : { href: `${trangKia}#${m.id}` })) }));

  // ---------- Form SKU ----------
  let fs = null;
  function formSku(ma, them) {
    const cu = ma ? K.sku(ma) : null; const t = them || {};
    fs = { moi: !cu, nhanh: !!t.nhanh, xong: t.xong, d: cu ? K.saoChep(cu) : { sku: K.maSkuMoi(), name: '', group: '', uom: '', banChat: 'Vật lý', method: '', model: '', ncc: '', crm: [], needSerial: false, warranty: 0 } };
    veSku();
  }
  function docSku() {
    const d = fs.d;
    if (el('kgSkuTen')) Object.assign(d, { sku: gt('kgSkuMa'), name: gt('kgSkuTen'), group: gt('kgSkuNhom'), uom: gt('kgSkuDvt'), banChat: gt('kgSkuBc'), method: gt('kgSkuTd'), model: gt('kgSkuModel').trim(), ncc: gt('kgSkuNcc'), needSerial: !!(el('kgSkuSerial') || {}).checked, warranty: Number(gt('kgSkuBh') || 0) });
    if (el('kgCrm')) d.crm = Array.from(el('kgCrm').querySelectorAll('input:checked')).map((x) => x.value);
    return d;
  }
  function doiSku() { const d = docSku(); const hop = d.banChat === 'Phần mềm' ? ['Theo quyền lợi số'] : ['Theo số lượng', 'Theo từng chiếc']; if (!hop.includes(d.method)) d.method = hop.length === 1 ? hop[0] : ''; if (d.method !== 'Theo từng chiếc') d.needSerial = false; veSku(); }
  function goiY() { const ds = K.skuGanGiong(gt('kgSkuTen'), fs.moi ? '' : fs.d.sku); el('kgGoiY').innerHTML = ds.length && fs.moi ? `<div class="kg-bao" style="margin:6px 0 0;">Đã có hàng gần giống. Dùng lại nếu là cùng một mặt hàng, kể cả khi khác mục đích.<ul>${ds.map((s) => `<li><button type="button" class="kg-lk" onclick="KhoGD.dungSkuCu('${esc(s.sku)}')">${esc(s.sku)} - ${esc(s.name)}</button> (${esc(s.status)})</li>`).join('')}</ul></div>` : ''; }
  function dungSkuCu(ma) { const x = fs.xong; const s = K.sku(ma); if (fs.nhanh && x) { if (s.status === 'Ngừng dùng') { baoLoi(`${ma} đã ngừng dùng. Nhờ Quản trị mở lại trước khi nhập.`); return; } dong(1); x(s); } else formSku(ma, {}); }
  function veSku() {
    const d = fs.d; const st = K.doc(); const khoa = !fs.moi && d.coGiaoDich ? 'disabled' : ''; const dang = (l, v) => st[l].filter((x) => x.trangThai === 'Đang dùng' || x.ten === v).map((x) => x.ten);
    const hop = d.banChat === 'Phần mềm' ? ['Theo quyền lợi số'] : ['Theo số lượng', 'Theo từng chiếc']; const ds = fs.moi ? [] : st.maVach.filter((m) => m.sku === d.sku);
    const hienMa = ds.filter((m) => m.loai === 'PRD' || m.nguon === 'Nhà sản xuất'); const loaiMa = K.loaiMaCua(d.sku);
    mo({
      co: 'rong', giu: true, tieuDe: fs.moi ? (fs.nhanh ? 'Tạo nhanh SKU' : 'Tạo SKU') : `Sửa SKU ${d.sku}`, phu: fs.nhanh ? 'SKU ở trạng thái Chưa hiệu lực đến khi phiếu nhập được ghi sổ.' : 'Một SKU dùng chung cho hàng bán, quà tặng và tài sản nội bộ. Mục đích chọn khi nhập kho.',
      than: `${khoa ? '<div class="kg-bao">SKU đã có giao dịch nên bản chất, cách theo dõi và đơn vị tính bị khóa.</div>' : ''}
      <div class="kg-luoi">${o('Mã SKU', `<input id="kgSkuMa" value="${esc(d.sku)}" ${fs.moi ? '' : 'disabled'}>`, true)}
        <div class="kg-o"><label>Tên hàng<span class="batbuoc">*</span></label><input id="kgSkuTen" value="${esc(d.name)}" oninput="KhoGD.goiY()"></div><div class="ca" id="kgGoiY"></div>
        ${o('Nhóm hàng', `<select id="kgSkuNhom">${luaChon(dang('nhomHang', d.group), d.group, 'Chọn nhóm hàng')}</select>`, true)}${o('Đơn vị tính', `<select id="kgSkuDvt" ${khoa}>${luaChon(dang('donViTinh', d.uom), d.uom, 'Chọn đơn vị tính')}</select>`, true)}
        ${o('Bản chất', `<select id="kgSkuBc" ${khoa} onchange="KhoGD.doiSku()">${luaChon(K.BAN_CHAT, d.banChat)}</select>`, true)}${o('Cách theo dõi', `<select id="kgSkuTd" ${khoa} onchange="KhoGD.doiSku()">${luaChon(hop, d.method, hop.length > 1 ? 'Chọn cách theo dõi' : null)}</select>`, true)}
        ${o('Model', `<input id="kgSkuModel" value="${esc(d.model)}">`)}${o('Nhà cung cấp', `<select id="kgSkuNcc">${luaChon(dang('nhaCungCap', d.ncc), d.ncc, 'Không chọn')}</select>`)}
        ${o('Bảo hành (tháng)', `<input id="kgSkuBh" type="number" min="0" step="1" value="${Number(d.warranty || 0)}">`)}
        ${d.method === 'Theo từng chiếc' ? `<div class="kg-o"><label>Serial</label><label class="kg-chon"><input type="checkbox" id="kgSkuSerial" ${d.needSerial ? 'checked' : ''}><span>Bắt buộc nhập Serial khi nhập kho</span></label></div>` : ''}
        ${fs.nhanh ? '' : `<div class="kg-o ca"><label>Sản phẩm CRM bán bằng SKU này</label><div id="kgCrm" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));">${st.spCrm.map((c) => { const k = st.skus.find((s) => s.sku !== d.sku && (s.crm || []).includes(c.ma)); return `<label class="kg-chon"><input type="checkbox" value="${esc(c.ma)}" ${d.crm.includes(c.ma) ? 'checked' : ''} ${k ? 'disabled' : ''}><span>${esc(c.ten)}${k ? ` <span class="kg-goi">đang liên kết với ${esc(k.sku)}</span>` : ''}</span></label>`; }).join('')}</div><div class="kg-goi">Hàng chỉ dùng làm quà hoặc tài sản thì không cần liên kết.</div></div>`}
      </div>
      ${fs.moi ? '<div class="kg-goi" style="margin-top:12px;">Lưu SKU xong thì gắn mã nhà sản xuất hoặc sinh mã nội bộ.</div>' : `<h4 class="kg-muc">Mã của SKU</h4>${hienMa.length ? `<div class="kg-cuon"><table class="kg-bang"><thead><tr><th>Mã</th><th>Nguồn</th><th>Hiệu lực</th><th></th></tr></thead><tbody>${hienMa.map((m) => `<tr><td class="kg-ma">${esc(m.ma)}</td><td>${esc(m.nguon)}</td><td>${tt(m.hieuLuc)}</td><td>${m.hieuLuc === 'Đang hiệu lực' ? `<button type="button" class="kg-lk" onclick="KhoGD.goMa('${esc(m.ma)}')">${m.soLanIn || d.coGiaoDich ? 'Ngừng dùng' : 'Gỡ mã'}</button>` : ''}</td></tr>`).join('')}</tbody></table></div>` : '<div class="kg-goi">Chưa gắn mã nào.</div>'}
      ${loaiMa === 'UNT' ? `<div class="kg-goi">Có ${K.so(ds.filter((m) => m.loai === 'UNT').length)} mã từng chiếc. Mã từng chiếc sinh khi nhập kho.</div>` : ''}
      <div class="kg-quet-o" style="margin-top:10px;"><input id="kgMaNsx" placeholder="Quét Serial, EAN-13, UPC-A hoặc Code 128" aria-label="Mã nhà sản xuất"><button type="button" class="btn" onclick="KhoGD.ganMa()">Gắn mã</button>${loaiMa === 'PRD' ? '<button type="button" class="btn" onclick="KhoGD.sinhMaNb()">Sinh mã nội bộ</button>' : ''}</div>`}`,
      chan: `<button type="button" class="btn" onclick="KhoGD.dong(1)">Đóng</button><button type="button" class="btn btn-primary" onclick="KhoGD.luuSku()">${fs.moi ? 'Tạo SKU' : 'Lưu thay đổi'}</button>`
    });
  }
  function luuSku() {
    const d = docSku(); if (fs.nhanh) d.status = 'Chưa hiệu lực';
    const r = K.luuSku(K.saoChep(d), nguoi(), fs.moi); if (!r.ok) { baoLoi(r.loi); return; }
    const moi = fs.moi; const x = fs.xong; lamMoi();
    if (fs.nhanh || !moi) dong(1); else formSku(r.sku.sku, { xong: x });
    if (x) x(r.sku); toast(moi ? `Đã tạo ${r.sku.sku}.` : `Đã lưu ${r.sku.sku}.`);
  }
  function ganMa() { const m = gt('kgMaNsx').trim(); if (!m) { baoLoi('Quét hoặc nhập mã nhà sản xuất.'); return; } docSku(); const r = K.ganMaNsx(fs.d.sku, m, nguoi()); if (!r.ok) { baoLoi(r.loi); return; } veSku(); toast(`Đã gắn mã ${m} (${r.kieu}).`); }
  function sinhMaNb() { docSku(); const m = K.sinhMa('PRD', fs.d.sku, 1)[0]; K.ghiNhatKy(nguoi(), 'Sinh mã nội bộ', fs.d.sku, '', m.ma); K.luu(); veSku(); toast(`Đã sinh mã ${m.ma}.`); }
  function goMa(ma) { docSku(); const r = K.goMa(ma, nguoi()); if (!r.ok) { baoLoi(r.loi); return; } veSku(); toast(r.kieu === 'ngung' ? `${ma} đã ngừng dùng.` : `Đã gỡ mã ${ma}.`); }

  // Bộ chọn người dùng để thử quyền
  function chonVai(dsMa, chon, ham) { return `<label class="kg-vai"><span>Đang dùng vai</span><select onchange="${ham}(this.value)">${dsMa.map((m) => { const n = K.nguoi(m); return `<option value="${m}" ${m === chon ? 'selected' : ''}>${esc(n.vaiTro.join(', '))} - ${esc(n.ten)}</option>`; }).join('')}</select></label>`; }

  global.KhoGD = {
    caiDat, el, nguoi: () => nguoi(), lamMoi: () => lamMoi(), mo, dong, baoLoi, toast, esc, tt, mucDich, o, luaChon, gt, hoiLyDo, xongLyDo, chonVai,
    manPhieu, doiLoc, chiaTrang, sangTrang, moPhieu, duyet, tuChoi, huy, gui, moLai, ghiLai, formDao, guiDao, formDieuChinh, guiDieuChinh, cachSua, lkPhieu,
    oQuet, nhanMa, quetMau, quetHet, boMa, datTay, quetDu, maDaQuet, xoaQuet, dangKyMa, luuDangKy,
    formInTem, datTem, xacNhanIn, lichSuIn, oTem, manInTem, itTab, itDat, itTimLs, itChon, itChonTrang, itIn, itQuet, menuCap0,
    formSku, doiSku, goiY, dungSkuCu, luuSku, ganMa, sinhMaNb, goMa
  };
})(window);
