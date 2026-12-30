/* =====================================================================
   THANH MÔ PHỎNG: đổi vai trò, giả lập giờ, trạng thái dữ liệu.
   Nạp TRƯỚC mọi file .js khác để giờ giả lập áp dụng cho cả dữ liệu mẫu.
   ===================================================================== */
(function (global) {
  'use strict';

  const K_LECH = 'ERP_KHO_MO_PHONG_LECH';
  const K_AN = 'ERP_KHO_MO_PHONG_AN';
  const KHOA_DU_LIEU = ['ERP_KHO_CHUNG_V1', 'ERP_CORE_WIREFRAME_SHARED_V1', 'ERP_KHO_VAI_CAP0'];

  const luuTru = {
    lay: (k) => { try { return global.localStorage.getItem(k); } catch (_e) { return null; } },
    ghi: (k, v) => { try { global.localStorage.setItem(k, v); } catch (_e) { /* trình duyệt chặn */ } },
    xoa: (k) => { try { global.localStorage.removeItem(k); } catch (_e) { /* trình duyệt chặn */ } }
  };

  // ---------- Giờ giả lập ----------
  const GioThat = global.Date;
  const lech = Number(luuTru.lay(K_LECH)) || 0;
  function GioGia(...a) {
    if (!new.target) return new GioGia().toString();
    return Reflect.construct(GioThat, a.length ? a : [GioThat.now() + lech], new.target);
  }
  GioGia.prototype = GioThat.prototype;
  GioGia.now = () => GioThat.now() + lech;
  GioGia.parse = GioThat.parse;
  GioGia.UTC = GioThat.UTC;
  if (lech) global.Date = GioGia;

  const datLech = (ms) => {
    if (ms) luuTru.ghi(K_LECH, String(ms)); else luuTru.xoa(K_LECH);
    global.location.reload();
  };

  // ---------- Trạng thái hiển thị (bình thường, lỗi tải) ----------
  let cheDo = 'normal';
  const hop = () => {
    if (cheDo === 'normal') return '';
    return `<div class="card"><div class="mp-hop"><strong>Không thể tải dữ liệu</strong><p>Không kết nối được máy chủ.</p><button class="btn" onclick="setViewMode('normal')">Thử lại</button></div></div>`;
  };
  const ghiCheDo = (m) => { cheDo = m; capNhat(); };

  global.KhoMP = { hop, ghiCheDo };

  // Trang nằm trong khung "2 vai trò song song" thì không vẽ thanh, thu thấp menu để thấy nội dung
  if (global.self !== global.top) {
    global.document.addEventListener('DOMContentLoaded', () => {
      const s = global.document.createElement('style');
      s.textContent = 'img.brand-logo { background: none; box-shadow: none; border-radius: 0; object-fit: contain; } @media (max-width: 1024px) { body .sidebar { max-height: 210px; overflow-y: auto; border-bottom: 2px solid #C7D2FE; } }';
      global.document.head.appendChild(s);
    });
    return;
  }

  // ---------- Vai trò ----------
  const VAI = [
    { id: 'cap0', ten: 'Kho cấp 0', url: 'cap0_part_b_wireframe.html#td_viec' },
    { id: 'cap1', ten: 'Kho cấp 1', url: 'cap1_wireframe.html#c1' },
    { id: 'nv', ten: 'Nhân viên nội bộ', url: 'nv_pheduyet_ketoan_wireframe.html#e1' },
    { id: 'sale', ten: 'Sale', url: 'sale_wireframe.html#viec' },
    { id: 'duyet', ten: 'Người duyệt, Kế toán, Quản lý', url: 'nv_pheduyet_ketoan_wireframe.html#a1' },
    { id: 'quantri', ten: 'Quản trị', url: 'quan_tri_wireframe.html#sku' }
  ];
  const tenTrang = () => decodeURIComponent(global.location.pathname.split('/').pop() || 'index.html');
  function vaiHienTai() {
    const t = tenTrang();
    if (t.startsWith('cap0')) return 'cap0';
    if (t.startsWith('cap1')) return 'cap1';
    if (t.startsWith('nv_')) return /^#(a|td)/.test(global.location.hash) ? 'duyet' : 'nv';
    if (t.startsWith('sale')) return 'sale';
    if (t.startsWith('quan_tri')) return 'quantri';
    return '';
  }
  const toiTrang = (url) => { global.location.href = './' + url; };

  // ---------- Kiểu hiển thị ----------
  const CSS = `
  :root { --mp-h: 0px; }
  .mp-bar { position: sticky; top: 0; z-index: 40; background: #FFFFFF; border-bottom: 1px solid #C7D2FE; padding: 8px 16px; font-size: 12px; color: #0F172A; box-shadow: 0 2px 10px -4px rgba(15,23,42,.12); }
  .mp-dong { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
  .mp-nhan { background: var(--primary-gradient, linear-gradient(135deg,#4F46E5,#2563EB)); color: #fff; border-radius: 8px; padding: 5px 9px; font-weight: 700; font-size: 11px; }
  .mp-bar select, .mp-bar input[type=datetime-local] { font: inherit; border: 1px solid #CBD5E1; border-radius: 8px; padding: 4px 8px; background: #fff; color: #0F172A; }
  .mp-nut { font: inherit; font-weight: 500; border: 1px solid #C7D2FE; background: #EEF2FF; color: #4338CA; border-radius: 8px; padding: 5px 10px; cursor: pointer; white-space: nowrap; }
  .mp-nut:hover { background: #E0E7FF; }
  .mp-nut.bat { background: #FFF1F2; border-color: #FDA4AF; color: #BE123C; }
  .mp-gio { font-weight: 600; margin: 0 4px; white-space: nowrap; }
  .mp-gio.lech { color: #D97706; }
  .mp-gian { flex: 1; }
  .mp-hopchon { position: relative; }
  .mp-menu { display: none; position: absolute; left: 0; top: calc(100% + 4px); min-width: 220px; background: #fff; border: 1px solid #CBD5E1; border-radius: 12px; box-shadow: 0 20px 50px -12px rgba(15,23,42,.22); padding: 6px; z-index: 41; }
  .mp-menu.mo { display: block; }
  .mp-menu button, .mp-menu label { display: flex; gap: 8px; align-items: center; width: 100%; font: inherit; text-align: left; border: 0; background: transparent; color: #0F172A; border-radius: 8px; padding: 7px 10px; cursor: pointer; }
  .mp-menu button:hover, .mp-menu label:hover { background: #F1F5F9; }
  .mp-menu form { display: flex; gap: 6px; padding: 4px; }
  .mp-hien { position: fixed; right: 14px; bottom: 14px; z-index: 40; }
  .mp-hop { padding: 40px 16px; text-align: center; }
  img.brand-logo { background: none; box-shadow: none; border-radius: 0; object-fit: contain; }
  @media (min-width: 821px) {
    body .sidebar { top: var(--mp-h); }
    body .topbar, body .glass-bar { top: var(--mp-h); }
    body .app-shell { min-height: calc(100vh - var(--mp-h)); }
  }
  @media (max-width: 820px) { .mp-bar { position: static; } }
  `;

  // ---------- Vẽ thanh ----------
  const hai = (n) => String(n).padStart(2, '0');
  const chuGio = () => {
    const d = new Date();
    const thu = d.getDay() === 0 ? 'Chủ nhật' : 'Thứ ' + (d.getDay() + 1);
    return `${thu} ${hai(d.getDate())}/${hai(d.getMonth() + 1)}/${d.getFullYear()} ${hai(d.getHours())}:${hai(d.getMinutes())}`;
  };
  const oNhap = () => { const d = new Date(); return `${d.getFullYear()}-${hai(d.getMonth() + 1)}-${hai(d.getDate())}T${hai(d.getHours())}:${hai(d.getMinutes())}`; };

  let thanh = null;
  const $ = (id) => global.document.getElementById(id);
  const coCheDo = () => typeof global.setViewMode === 'function';
  const coSoSanh = () => typeof global.toggleSmTags === 'function';

  function capNhat() {
    if (!thanh) return;
    $('mpGio').textContent = chuGio();
    const chon = $('mpVai');
    if (global.document.activeElement !== chon) chon.value = vaiHienTai();
    const loi = $('mpLoi');
    loi.classList.toggle('bat', cheDo === 'error');
    loi.textContent = cheDo === 'error' ? 'Đang giả lập lỗi tải' : 'Giả lập lỗi tải';
  }

  function dongMenu(tru) {
    if (!thanh) return;
    thanh.querySelectorAll('.mp-menu').forEach((m) => { if (m !== tru) m.classList.remove('mo'); });
  }

  const VIEC = {
    ngay: () => datLech(lech + 86400000),
    thang: () => datLech(lech + 30 * 86400000),
    daiLy: () => global.moDaiLyCrm(),
    gioThat: () => datLech(0),
    moGio: () => { $('mpDatGio').value = oNhap(); batMenu('mpMenuGio'); },
    moDuLieu: () => batMenu('mpMenuDuLieu'),
    loi: () => global.setViewMode(cheDo === 'error' ? 'normal' : 'error'),
    songSong: () => toiTrang('song_song.html'),
    huongDan: () => {
      if (global.KhoHD) { global.KhoHD.mo(); return; }
      const s = global.document.createElement('script');
      s.src = './kho_huong_dan.js';
      s.onload = () => global.KhoHD.mo();
      global.document.head.appendChild(s);
    },
    datLai: () => {
      if (!global.confirm('Đặt lại dữ liệu mẫu và giờ thật? Mọi phiếu đã lập thử trên trình duyệt này sẽ mất.')) return;
      KHOA_DU_LIEU.forEach(luuTru.xoa);
      datLech(0);
    },
    an: () => { luuTru.ghi(K_AN, '1'); ve(); }
  };
  function batMenu(id) { const m = $(id); dongMenu(m); m.classList.toggle('mo'); }

  function ve() {
    const doc = global.document;
    if (thanh) { thanh.remove(); thanh = null; }
    const cu = $('mpHien'); if (cu) cu.remove();
    if (luuTru.lay(K_AN)) {
      doc.documentElement.style.setProperty('--mp-h', '0px');
      const b = doc.createElement('button');
      b.id = 'mpHien'; b.type = 'button'; b.className = 'mp-nut mp-hien'; b.textContent = 'Hiện thanh mô phỏng';
      b.onclick = () => { luuTru.xoa(K_AN); ve(); };
      doc.body.appendChild(b);
      return;
    }
    const nut = (viec, chu, id) => `<button type="button" class="mp-nut" data-viec="${viec}"${id ? ` id="${id}"` : ''}>${chu}</button>`;
    thanh = doc.createElement('div');
    thanh.className = 'mp-bar';
    thanh.setAttribute('role', 'region');
    thanh.setAttribute('aria-label', 'Thanh mô phỏng');
    thanh.innerHTML = `
      <div class="mp-dong">
        <span class="mp-nhan">MÔ PHỎNG</span>
        <label>Vai trò: <select id="mpVai">${vaiHienTai() ? '' : '<option value="">Chọn vai trò</option>'}${VAI.map((v) => `<option value="${v.id}">${v.ten}</option>`).join('')}</select></label>
        <span class="mp-gio${lech ? ' lech' : ''}" id="mpGio"></span>
        ${nut('ngay', '+1 ngày')}${nut('thang', '+30 ngày')}
        <span class="mp-hopchon">${nut('moGio', 'Đặt giờ')}
          <div class="mp-menu" id="mpMenuGio"><form id="mpFormGio"><input type="datetime-local" id="mpDatGio" aria-label="Ngày giờ giả lập" required><button type="submit" class="mp-nut">Đặt</button></form></div>
        </span>
        ${lech ? nut('gioThat', 'Về giờ thật') : ''}
        <span class="mp-gian"></span>
        ${global.moDaiLyCrm ? nut('daiLy', 'Giả lập CRM') : ''}
        ${coCheDo() ? nut('loi', 'Giả lập lỗi tải', 'mpLoi') : '<span id="mpLoi" hidden></span>'}
        ${tenTrang() === 'song_song.html' ? '' : nut('songSong', '2 vai trò song song')}
        <span class="mp-hopchon">${nut('moDuLieu', 'Dữ liệu ▾')}
          <div class="mp-menu" id="mpMenuDuLieu">
            <button type="button" data-viec="datLai">Đặt lại dữ liệu mẫu</button>
            ${coSoSanh() ? `<label title="Hiện nhãn Kế thừa, Sửa, Mới so với bản đang dùng"><input type="checkbox" id="mpSoSanh"${doc.body.classList.contains('hide-sm-tags') ? '' : ' checked'}> So sánh bản cũ</label>` : ''}
          </div>
        </span>
        ${nut('huongDan', 'Hướng dẫn')}${nut('an', 'Ẩn thanh này')}
      </div>`;
    doc.body.insertBefore(thanh, doc.body.firstChild);

    thanh.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.viec) VIEC[b.dataset.viec]();
    });
    $('mpVai').addEventListener('change', (e) => { const v = VAI.find((x) => x.id === e.target.value); e.target.blur(); if (v) toiTrang(v.url); });
    $('mpFormGio').addEventListener('submit', (e) => {
      e.preventDefault();
      const moi = new GioThat($('mpDatGio').value).getTime();
      if (!Number.isNaN(moi)) datLech(moi - GioThat.now());
    });
    if (coSoSanh()) $('mpSoSanh').addEventListener('change', (e) => global.toggleSmTags(e.target.checked));

    const doCao = () => { if (thanh) doc.documentElement.style.setProperty('--mp-h', thanh.offsetHeight + 'px'); };
    if (global.ResizeObserver) new global.ResizeObserver(doCao).observe(thanh);
    capNhat();
    doCao();
  }

  global.document.addEventListener('DOMContentLoaded', () => {
    const s = global.document.createElement('style');
    s.textContent = CSS;
    global.document.head.appendChild(s);
    ve();
    global.document.addEventListener('click', (e) => { if (!e.target.closest('.mp-hopchon')) dongMenu(); });
    global.document.addEventListener('keydown', (e) => { if (e.key === 'Escape') dongMenu(); });
    global.addEventListener('hashchange', capNhat);
    global.setInterval(capNhat, 1000);
  });
})(window);
