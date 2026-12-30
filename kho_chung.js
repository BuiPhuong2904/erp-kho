/* =====================================================================
   KHO - DỮ LIỆU MẪU VÀ QUY TẮC DÙNG CHUNG
   Dùng cho cả 6 vai trò. Không đụng tới giao diện (xem kho_giao_dien.js).
   Nguồn quy tắc: BRD-KHO-01 (danh mục, mã, quét) và BRD-KHO-11 (duyệt, hủy,
   đảo, phân quyền). Dữ liệu lưu ở localStorage để các màn thấy cùng một phiếu.
   ===================================================================== */
(function (global) {
  'use strict';

  const KEY = 'ERP_KHO_CHUNG_V1';
  const PHIEN_BAN = 1;
  let boNho = null;

  const saoChep = (o) => JSON.parse(JSON.stringify(o));
  const chuan = (s) => String(s == null ? '' : s).trim().toLowerCase();
  const boDau = (s) => chuan(s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd');
  const so = (n) => Number(n || 0).toLocaleString('vi-VN');
  const tien = (n) => so(n) + ' ₫';
  const hai = (x) => String(x).padStart(2, '0');
  const bayGio = () => new Date().toISOString();
  const gioTruoc = (h) => new Date(Date.now() - h * 3600000).toISOString();
  function ngayGio(iso) {
    if (!iso) return '-';
    const d = new Date(iso);
    return `${hai(d.getDate())}/${hai(d.getMonth() + 1)}/${d.getFullYear()} ${hai(d.getHours())}:${hai(d.getMinutes())}`;
  }

  // ---------- Hằng số ----------
  const KHO0 = 'WH-ROOT-00';
  const KHO_MB = 'WH-C1-MB01';
  const MUC_DICH = { sale: 'Hàng bán', gift: 'Quà tặng', internal: 'Tài sản nội bộ' };
  const NGUONG_GOC = 30000000;

  const TT_PHIEU = ['Bản nháp', 'Chờ duyệt', 'Đã xác nhận', 'Đã phê duyệt', 'Từ chối', 'Đã ghi sổ', 'Đã hủy'];
  const TT_YEU_CAU = ['Nháp', 'Chờ duyệt', 'Từ chối', 'Đã duyệt', 'Đang thực hiện', 'Hoàn tất', 'Đã hủy'];
  const LY_DO_IN_LAI = ['Tem hỏng', 'Tem mất', 'In lỗi'];
  const BAN_CHAT = ['Vật lý', 'Phần mềm'];
  const THEO_DOI = ['Theo số lượng', 'Theo từng chiếc', 'Theo quyền lợi số'];

  const CACH_DUYET = {
    tuGhiSo: 'Tự ghi sổ khi đủ điều kiện và dưới ngưỡng',
    khiXacNhan: 'Ghi sổ khi kho xác nhận',
    keThua: 'Kế thừa duyệt của yêu cầu nguồn',
    phaiDuyet: 'Phải duyệt'
  };

  // khoa: true là loại không được đổi sang tự ghi sổ
  const LOAI_PHIEU = {
    nhapMua: { ten: 'Nhập mua mới', cach: 'tuGhiSo', huong: 1 },
    nhapQuyen: { ten: 'Tiếp nhận quyền phần mềm', cach: 'tuGhiSo', huong: 0 },
    nhapTang: { ten: 'Nhập hàng tặng, tài trợ', cach: 'phaiDuyet', huong: 1 },
    nhapHoan: { ten: 'Nhập hoàn', cach: 'phaiDuyet', huong: 1 },
    xuatBan: { ten: 'Xuất bán', cach: 'khiXacNhan', huong: -1 },
    xuatQua: { ten: 'Xuất quà', cach: 'khiXacNhan', huong: -1 },
    xuatDieuChuyen: { ten: 'Xuất điều chuyển', cach: 'keThua', huong: -1 },
    nhanDieuChuyen: { ten: 'Nhận hàng điều chuyển', cach: 'khiXacNhan', huong: 1 },
    banGiao: { ten: 'Bàn giao tài sản', cach: 'phaiDuyet', huong: -1 },
    thuHoi: { ten: 'Thu hồi tài sản', cach: 'khiXacNhan', huong: 1 },
    dieuChuyenTs: { ten: 'Điều chuyển người giữ', cach: 'khiXacNhan', huong: 0 },
    kiemTraTs: { ten: 'Kiểm tra tài sản', cach: 'khiXacNhan', huong: 0 },
    guiSua: { ten: 'Gửi sửa, nhận lại sau sửa', cach: 'khiXacNhan', huong: 0 },
    xuatThayThe: { ten: 'Xuất thiết bị thay thế', cach: 'keThua', huong: -1 },
    xuatVatTu: { ten: 'Xuất dùng vật tư tiêu hao', cach: 'tuGhiSo', huong: -1 },
    chuyenMucDich: { ten: 'Chuyển đổi mục đích', cach: 'phaiDuyet', huong: 0, khoa: true },
    dieuChinhKiemKe: { ten: 'Điều chỉnh sau kiểm kê', cach: 'keThua', huong: 0 },
    baoMat: { ten: 'Báo mất', cach: 'phaiDuyet', huong: -1 },
    thanhLy: { ten: 'Thanh lý', cach: 'phaiDuyet', huong: -1 },
    dao: { ten: 'Chứng từ đảo', cach: 'phaiDuyet', huong: 0, khoa: true },
    dieuChinh: { ten: 'Chứng từ điều chỉnh', cach: 'phaiDuyet', huong: 0, khoa: true },
    ycQua: { ten: 'Yêu cầu quà tặng', cach: 'phaiDuyet', yeuCau: true },
    ycCapHang: { ten: 'Yêu cầu cấp hàng', cach: 'phaiDuyet', yeuCau: true },
    ycTraHang: { ten: 'Yêu cầu trả hàng', cach: 'phaiDuyet', yeuCau: true },
    ycCapPhat: { ten: 'Yêu cầu cấp phát', cach: 'phaiDuyet', yeuCau: true },
    ycSuCo: { ten: 'Phiếu sự cố', cach: 'phaiDuyet', yeuCau: true },
    bbKiemKe: { ten: 'Biên bản kiểm kê', cach: 'phaiDuyet', yeuCau: true },
    bbMatHong: { ten: 'Biên bản mất, hỏng hẳn', cach: 'phaiDuyet', yeuCau: true, khoa: true },
    xlNgoaiLe: { ten: 'Xử lý ngoại lệ giao nhận', cach: 'phaiDuyet', yeuCau: true, khoa: true }
  };
  // Loại phiếu có cách duyệt, hủy riêng thì đăng ký tại đây (xem kho_cap_hang.js)
  const RIENG = {};
  const rieng = (p) => RIENG[p.loai] || {};
  const datRieng = (loai, o) => { RIENG[loai] = o; };

  const THAO_TAC = { xem: 'Xem', lap: 'Lập, gửi, hủy', xacNhan: 'Xác nhận, ghi sổ', duyet: 'Duyệt', dao: 'Đề nghị đảo', cauHinh: 'Cấu hình' };
  const NGHIEP_VU = {
    danhMuc: 'Danh mục', maTem: 'Gắn mã, in tem', nhap: 'Nhập kho', xuatBan: 'Xuất bán', qua: 'Quà tặng',
    capHang: 'Cấp hàng, trả hàng', taiSan: 'Tài sản nội bộ', chuyenMucDich: 'Chuyển đổi mục đích',
    kiemKe: 'Kiểm kê', suCo: 'Sự cố, bảo hành', cauHinh: 'Cấu hình, phân quyền'
  };
  const NV_CUA_LOAI = {
    nhapMua: 'nhap', nhapQuyen: 'nhap', nhapTang: 'nhap', nhapHoan: 'nhap', xuatBan: 'xuatBan', xuatQua: 'qua', ycQua: 'qua',
    xuatDieuChuyen: 'capHang', nhanDieuChuyen: 'capHang', ycCapHang: 'capHang', ycTraHang: 'capHang', xlNgoaiLe: 'capHang',
    banGiao: 'taiSan', thuHoi: 'taiSan', dieuChuyenTs: 'taiSan', kiemTraTs: 'taiSan', guiSua: 'suCo', xuatThayThe: 'suCo', xuatVatTu: 'taiSan', baoMat: 'taiSan', thanhLy: 'taiSan', ycCapPhat: 'taiSan',
    chuyenMucDich: 'chuyenMucDich', dieuChinhKiemKe: 'kiemKe', bbKiemKe: 'kiemKe', ycSuCo: 'suCo', bbMatHong: 'suCo'
  };
  const NV_KHO = ['nhap', 'xuatBan', 'qua', 'capHang', 'taiSan', 'chuyenMucDich', 'kiemKe', 'suCo'];

  const BO_QUYEN = {
    'Thủ kho': { thaoTac: ['xem', 'lap', 'xacNhan', 'dao'], nghiepVu: ['maTem'].concat(NV_KHO), mucDich: ['sale', 'gift', 'internal'] },
    'Hành chính': { thaoTac: ['xem', 'lap', 'xacNhan', 'dao'], nghiepVu: ['maTem', 'nhap', 'taiSan', 'suCo', 'kiemKe'], mucDich: ['internal'] },
    'Sale': { thaoTac: ['xem', 'lap'], nghiepVu: ['xuatBan', 'qua', 'suCo'], mucDich: ['sale', 'gift'], chiCuaMinh: true },
    'Nhân viên': { thaoTac: ['xem', 'lap'], nghiepVu: ['taiSan', 'suCo'], mucDich: ['internal'], chiCuaMinh: true },
    'Người duyệt': { thaoTac: ['xem', 'duyet'], nghiepVu: NV_KHO.slice(), mucDich: ['sale', 'gift', 'internal'] },
    'Người duyệt cuối': { thaoTac: ['xem', 'duyet'], nghiepVu: NV_KHO.slice(), mucDich: ['sale', 'gift', 'internal'] },
    'Quản lý trực tiếp': { thaoTac: ['xem', 'duyet'], nghiepVu: ['taiSan'], mucDich: ['internal'] },
    'HR': { thaoTac: ['xem', 'duyet'], nghiepVu: ['taiSan'], mucDich: ['internal'] },
    'Ban Giám đốc': { thaoTac: ['xem', 'duyet'], nghiepVu: ['taiSan'], mucDich: ['internal'] },
    'Kế toán': { thaoTac: ['xem'], nghiepVu: NV_KHO.slice(), mucDich: ['sale', 'gift', 'internal'] },
    'Quản trị': { thaoTac: ['xem', 'cauHinh'], nghiepVu: ['danhMuc', 'cauHinh'], mucDich: [] }
  };

  // Người chỉ có vai Hành chính thì chỉ thấy hàng internal (BRD-KHO-11, BRD-KHO-12)
  const chiNoiBo = (ma) => { const v = (nguoi(ma) || {}).vaiTro || []; return v.length > 0 && v.every((x) => x === 'Hành chính'); };
  const laNoiBo = (p) => ((p.dong || []).length ? p.dong.every((d) => (d.mucDich || p.mucDich) === 'internal') : p.mucDich === 'internal');

  // ---------- Dữ liệu mẫu ----------
  function taoMau() {
    const st = {
      v: PHIEN_BAN,
      nguoiDung: [
        nd('NV-0011', 'Nguyễn Thị Lan', ['Thủ kho'], [KHO0], 'Công ty', {}),
        nd('NV-0012', 'Phạm Quốc Bảo', ['Thủ kho', 'Người duyệt'], [KHO0], 'Công ty', { mucDuyet: 20000000 }),
        nd('NV-0021', 'Lê Thu Hà', ['Hành chính'], [KHO0], 'Công ty', {}),
        nd('NV-0060', 'Bùi Khánh Linh', ['Sale'], [KHO0], 'Công ty', {}),
        nd('NV-0102', 'Lê Hoàng Nam', ['Nhân viên'], [KHO0], 'Công ty', {}),
        nd('NV-0005', 'Trần Văn Minh', ['Người duyệt'], [KHO0, KHO_MB, 'WH-C1-MN01', 'WH-C1-MT01'], 'Công ty', { mucDuyet: 30000000, giaVon: true }),
        nd('NV-0003', 'Vũ Thanh Bình', ['Người duyệt cuối'], [KHO0, KHO_MB, 'WH-C1-MN01', 'WH-C1-MT01'], 'Công ty', { giaVon: true }),
        nd('NV-0007', 'Đặng Thu Hương', ['Kế toán'], [KHO0, KHO_MB, 'WH-C1-MN01', 'WH-C1-MT01'], 'Công ty', { giaVon: true }),
        nd('NV-0009', 'Hoàng Đức Long', ['Quản trị'], [], 'Công ty', {}),
        nd('DL-MB01-02', 'Đỗ Hải Yến', ['Thủ kho'], [KHO_MB], 'ĐL Miền Bắc', { mucDich: ['sale'] })
      ],
      quyenKhoCap1: {
        'WH-C1-MB01': { gift: true, internal: false, chuyenMucDich: false },
        'WH-C1-MN01': { gift: false, internal: false, chuyenMucDich: false },
        'WH-C1-MT01': { gift: false, internal: false, chuyenMucDich: false }
      },
      cauHinhMa: {
        PRD: { ten: 'Barcode sản phẩm', dung: 'Hàng theo dõi theo số lượng', tienTo: 'PRD', chuSo: 8, tiep: 20 },
        UNT: { ten: 'Barcode từng chiếc', dung: 'Hàng theo dõi từng chiếc', tienTo: 'UNT', chuSo: 8, tiep: 90001 },
        ENT: { ten: 'Mã quyền lợi số', dung: 'Gói hoặc quyền phần mềm', tienTo: 'ENT', chuSo: 8, tiep: 90101 }
      },
      mauTem: [
        { id: 'TEM-ROI', ten: 'Tem rời', kieu: 'roi', rong: 50, cao: 30, chuan: 'Code 128', hienTen: true, macDinh: true, dangDung: true },
        { id: 'TEM-A4', ten: 'A4 nhiều tem', kieu: 'a4', rong: 50, cao: 30, cot: 4, hang: 9, chuan: 'Code 128', hienTen: true, macDinh: false, dangDung: true }
      ],
      nhomHang: ['Thiết bị ký số', 'Thiết bị văn phòng', 'Phụ kiện máy tính', 'Vật phẩm thương hiệu', 'Nội thất', 'Gói phần mềm'].map(dm),
      donViTinh: ['Chiếc', 'Bộ', 'Máy', 'Cuốn', 'Gói'].map(dm),
      nhaCungCap: ['Công ty CP Thiết bị An Toàn Số', 'Công ty CP Bảo mật SafeCA', 'Công ty TNHH VnTech', 'Công ty Minh Long', 'Dell Việt Nam'].map(dm),
      spCrm: [
        { ma: 'CRM-CKS-U1', ten: 'Chữ ký số USB 1 năm' }, { ma: 'CRM-CKS-U2', ten: 'Chữ ký số USB 2 năm' }, { ma: 'CRM-CKS-U3', ten: 'Chữ ký số USB 3 năm' },
        { ma: 'CRM-HSM-01', ten: 'Trọn bộ HSM doanh nghiệp' }, { ma: 'CRM-RS-3T', ten: 'Ký số từ xa 3 tháng' }, { ma: 'CRM-HDDT-12', ten: 'Hóa đơn điện tử 12 tháng' },
        { ma: 'CRM-TOK-LE', ten: 'USB Token bán lẻ' }
      ],
      skus: [
        sk('SP-TOK64', 'USB Token 64GB', 'Thiết bị ký số', 'Chiếc', 'Vật lý', 'Theo từng chiếc', 'TK64-G2', 'Công ty CP Thiết bị An Toàn Số', ['CRM-CKS-U1', 'CRM-CKS-U2'], true, { needSerial: true, warranty: 24 }),
        sk('SP-TOK32', 'USB Token 32GB', 'Thiết bị ký số', 'Chiếc', 'Vật lý', 'Theo từng chiếc', 'TK32-G2', 'Công ty CP Bảo mật SafeCA', ['CRM-CKS-U3'], true, { needSerial: true, warranty: 24 }),
        sk('SP-TOK16', 'USB Token 16GB', 'Thiết bị ký số', 'Chiếc', 'Vật lý', 'Theo từng chiếc', 'TK16', 'Công ty CP Bảo mật SafeCA', ['CRM-TOK-LE'], true, { needSerial: true, warranty: 12 }),
        sk('SP-HSM01', 'Thiết bị ký số HSM', 'Thiết bị ký số', 'Bộ', 'Vật lý', 'Theo số lượng', 'HSM-P5', 'Công ty TNHH VnTech', ['CRM-HSM-01'], true, { warranty: 36 }),
        sk('SP-MBH01', 'Mũ bảo hiểm ERP CORE', 'Vật phẩm thương hiệu', 'Chiếc', 'Vật lý', 'Theo số lượng', '', 'Công ty Minh Long', [], true, {}),
        sk('SP-BALO1', 'Balo laptop thương hiệu', 'Vật phẩm thương hiệu', 'Chiếc', 'Vật lý', 'Theo số lượng', '', 'Công ty Minh Long', [], true, { warranty: 6 }),
        sk('SP-CHUOT', 'Chuột không dây Logitech', 'Phụ kiện máy tính', 'Chiếc', 'Vật lý', 'Theo số lượng', 'M185', 'Công ty TNHH VnTech', [], true, { warranty: 12 }),
        sk('SP-LAP01', 'Laptop Dell Latitude 5440', 'Thiết bị văn phòng', 'Máy', 'Vật lý', 'Theo từng chiếc', 'Latitude 5440', 'Dell Việt Nam', [], true, { needSerial: true, warranty: 36 }),
        sk('SP-MON24', 'Màn hình Dell 24 inch UltraSharp', 'Thiết bị văn phòng', 'Chiếc', 'Vật lý', 'Theo từng chiếc', 'U2424H', 'Dell Việt Nam', [], true, { warranty: 36 }),
        sk('SP-GHE01', 'Ghế công thái học Ergonomic', 'Nội thất', 'Chiếc', 'Vật lý', 'Theo từng chiếc', '', 'Công ty Minh Long', [], true, { warranty: 24 }),
        sk('SP-CKSTX3', 'Gói Chữ ký số từ xa 3 tháng', 'Gói phần mềm', 'Gói', 'Phần mềm', 'Theo quyền lợi số', '', '', ['CRM-RS-3T'], true, {}),
        sk('SP-HDDT24', 'Gói Hóa đơn điện tử 24 tháng', 'Gói phần mềm', 'Gói', 'Phần mềm', 'Theo quyền lợi số', '', '', ['CRM-HDDT-24'], true, {}),
        sk('SP-CAP01', 'Cáp chuyển USB-C', 'Phụ kiện máy tính', 'Chiếc', 'Vật lý', 'Theo số lượng', 'UC-A1', 'Công ty TNHH VnTech', [], false, {}),
        Object.assign(sk('SP-SOTAY', 'Sổ tay da 2024', 'Vật phẩm thương hiệu', 'Cuốn', 'Vật lý', 'Theo số lượng', '', 'Công ty Minh Long', [], true, {}), { status: 'Ngừng dùng' })
      ],
      khos: [
        { ma: KHO0, ten: 'Kho cấp 0 - Trung tâm', cap: 0, donVi: 'Công ty', trangThai: 'Đang dùng' },
        { ma: KHO_MB, ten: 'Kho cấp 1 - ĐL Miền Bắc', cap: 1, donVi: 'ĐL Miền Bắc', daiLy: 'DL-MB01', trangThai: 'Đang dùng' },
        { ma: 'WH-C1-MN01', ten: 'Kho cấp 1 - ĐL Miền Nam', cap: 1, donVi: 'ĐL Miền Nam', daiLy: 'DL-MN01', trangThai: 'Đang dùng' },
        { ma: 'WH-C1-MT01', ten: 'Kho cấp 1 - ĐL Miền Trung', cap: 1, donVi: 'ĐL Miền Trung', daiLy: 'DL-MT01', trangThai: 'Đang dùng' },
        { ma: 'WH-C1-HP03', ten: 'Kho cấp 1 - ĐL Hải Phòng', cap: 1, donVi: 'ĐL Hải Phòng', daiLy: 'DL-HP03', trangThai: 'Ngừng dùng' }
      ],
      daiLy: [
        { ma: 'DL-MB01', ten: 'ĐL Miền Bắc', cap: 1, trangThai: 'Đang hoạt động' },
        { ma: 'DL-MN01', ten: 'ĐL Miền Nam', cap: 1, trangThai: 'Đang hoạt động' },
        { ma: 'DL-MT01', ten: 'ĐL Miền Trung', cap: 1, trangThai: 'Đang hoạt động' },
        { ma: 'DL-CT02', ten: 'ĐL Cần Thơ', cap: 1, trangThai: 'Chờ kích hoạt' },
        { ma: 'DL-BN11', ten: 'ĐL Bắc Ninh', cap: 2, trangThai: 'Chờ kích hoạt', thuoc: 'DL-MB01' }
      ],
      ton: [
        tn(KHO0, 'SP-TOK64', 'sale', 420, 85), tn(KHO0, 'SP-TOK32', 'sale', 18, 10), tn(KHO0, 'SP-TOK16', 'sale', 0, 0), tn(KHO0, 'SP-HSM01', 'sale', 14, 3),
        tn(KHO0, 'SP-TOK64', 'gift', 2, 0), tn(KHO0, 'SP-MBH01', 'gift', 36, 8), tn(KHO0, 'SP-BALO1', 'gift', 120, 12), tn(KHO0, 'SP-CHUOT', 'gift', 85, 6),
        tn(KHO0, 'SP-LAP01', 'internal', 11, 0), tn(KHO0, 'SP-MON24', 'internal', 22, 0), tn(KHO0, 'SP-GHE01', 'internal', 4, 0),
        tn(KHO_MB, 'SP-TOK64', 'sale', 42, 10), tn(KHO_MB, 'SP-TOK32', 'sale', 8, 6), tn(KHO_MB, 'SP-MBH01', 'gift', 18, 3), tn(KHO_MB, 'SP-CHUOT', 'gift', 6, 1),
        tn('WH-C1-MN01', 'SP-TOK64', 'sale', 64, 12)
      ],
      maVach: [],
      lichSuIn: [],
      cauHinhDuyet: Object.keys(LOAI_PHIEU).map((loai) => ({
        loai, kho: '*', cach: LOAI_PHIEU[loai].cach, nguong: NGUONG_GOC, nguoiDuyet1: 'NV-0005', nguoiDuyetCuoi: 'NV-0003', han: 2
      })),
      phieu: [],
      nhatKy: []
    };

    // Mã nhà sản xuất và mã nội bộ của SKU
    [['8936001234019', 'SP-TOK64'], ['8936001234095', 'SP-TOK64'], ['8936001234026', 'SP-TOK32'], ['8936001234033', 'SP-TOK16'], ['8936009990016', 'SP-HSM01'],
      ['8938501110015', 'SP-MBH01'], ['6920377910020', 'SP-CHUOT']].forEach(([ma, sku]) => st.maVach.push(mv(ma, 'PRD', sku, { nguon: 'Nhà sản xuất' })));
    [['PRD00000004', 'SP-HSM01'], ['PRD00000005', 'SP-MBH01'], ['PRD00000006', 'SP-BALO1'], ['PRD00000007', 'SP-CHUOT']].forEach(([ma, sku]) => st.maVach.push(mv(ma, 'PRD', sku, { soLanIn: 1 })));
    st.maVach.push(mv('PRD00000003', 'PRD', 'SP-SOTAY', { hieuLuc: 'Ngừng dùng', soLanIn: 2 }));
    st.maVach.push(mv('PRD00000008', 'PRD', 'SP-CAP01', { hieuLuc: 'Dự kiến', phieuNhap: 'PN-202612-022' }));
    st.maVach.push(mv('ENT00000001', 'ENT', 'SP-CKSTX3', { trangThai: 'Khả dụng' }));

    // Mã từng chiếc: kho, mục đích, trạng thái
    const day = (tu, n, sku, kho, mucDich, them) => {
      for (let i = 0; i < n; i++) {
        const ma = 'UNT' + String(tu + i).padStart(8, '0');
        st.maVach.push(mv(ma, 'UNT', sku, Object.assign({ kho, mucDich, trangThai: 'Trong kho', soLanIn: 1, serial: 'SN-' + sku.slice(3) + '-' + (80000 + tu + i) }, them || {})));
      }
    };
    day(1101, 1, 'SP-TOK64', KHO0, 'sale');
    day(1102, 1, 'SP-TOK64', KHO0, 'sale', { trangThai: 'Đang vận chuyển', nguoiGiu: 'Đang chuyển tới ĐL Miền Bắc' });
    day(1103, 1, 'SP-TOK64', KHO0, 'sale', { trangThai: 'Cách ly', soLanIn: 2 });
    day(1104, 24, 'SP-TOK64', KHO0, 'sale');
    day(1128, 2, 'SP-TOK64', KHO0, 'sale', { giuCho: 'DH-2026-0941' });
    day(1130, 2, 'SP-TOK64', KHO0, 'gift');
    day(1099, 1, 'SP-TOK64', KHO0, 'sale', { trangThai: 'Đã bán', nguoiGiu: 'Công ty An Phát' });
    day(2011, 24, 'SP-TOK32', KHO0, 'sale');
    day(2045, 1, 'SP-TOK32', 'WH-C1-MN01', 'sale', { trangThai: 'Đã bán' });
    day(3019, 1, 'SP-TOK16', 'WH-C1-MT01', 'sale', { trangThai: 'Đã mất', hieuLuc: 'Ngừng dùng' });
    day(5012, 1, 'SP-LAP01', KHO0, 'internal', { trangThai: 'Đang sử dụng', nguoiGiu: 'Lê Hoàng Nam (NV-0102)' });
    day(5013, 4, 'SP-LAP01', KHO0, 'internal');
    day(6028, 3, 'SP-MON24', KHO0, 'internal');
    day(11011, 14, 'SP-TOK64', KHO_MB, 'sale');
    day(12001, 8, 'SP-TOK32', KHO_MB, 'sale');

    st.lichSuIn = [
      { ma: 'UNT00001101', soBan: 1, mau: 'Tem rời', nguoi: 'Nguyễn Thị Lan', luc: gioTruoc(390), lyDo: '' },
      { ma: 'UNT00001103', soBan: 1, mau: 'Tem rời', nguoi: 'Nguyễn Thị Lan', luc: gioTruoc(290), lyDo: 'Tem hỏng' },
      { ma: 'PRD00000005', soBan: 1, mau: 'A4 nhiều tem', nguoi: 'Phạm Quốc Bảo', luc: gioTruoc(520), lyDo: '' }
    ];
    st.phieu = phieuMau(st);
    st.nhatKy = [
      { luc: gioTruoc(700), nguoi: 'Hoàng Đức Long', viec: 'Đặt ngưỡng duyệt cuối', doiTuong: 'Mọi loại phiếu', truoc: 'Chưa đặt', sau: tien(NGUONG_GOC) },
      { luc: gioTruoc(600), nguoi: 'Hoàng Đức Long', viec: 'Bật quyền giữ hàng quà tặng', doiTuong: KHO_MB, truoc: 'Tắt', sau: 'Bật' }
    ];
    return st;
  }

  function dm(ten) { return { ten, trangThai: 'Đang dùng' }; }
  function nd(ma, ten, vaiTro, kho, donVi, them) {
    return Object.assign({ ma, ten, vaiTro, kho, donVi: [donVi], mucDich: null, mucDuyet: null, giaVon: false, trangThai: 'Đang dùng' }, them);
  }
  function sk(sku, name, group, uom, banChat, method, model, ncc, crm, coGiaoDich, them) {
    return Object.assign({ sku, name, group, uom, banChat, method, model, ncc, crm, coGiaoDich, status: 'Đang dùng', needSerial: false, warranty: 0 }, them);
  }
  function tn(kho, sku, mucDich, ton, giu) { return { kho, sku, mucDich, ton, giu }; }
  function mv(ma, loai, sku, them) {
    return Object.assign({ ma, loai, sku, serial: '', nguon: 'Nội bộ', hieuLuc: 'Đang hiệu lực', kho: '', mucDich: '', trangThai: '', nguoiGiu: '', giuCho: '', soLanIn: 0 }, them || {});
  }

  function phieuMau(st) {
    const gia = { 'SP-TOK64': 285000, 'SP-TOK32': 210000, 'SP-TOK16': 165000, 'SP-HSM01': 18500000, 'SP-MBH01': 145000, 'SP-BALO1': 260000, 'SP-CHUOT': 190000, 'SP-LAP01': 22400000, 'SP-MON24': 4900000 };
    const ten = (s) => (st.skus.find((x) => x.sku === s) || {}).name || s;
    const d = (sku, sl, them) => Object.assign({ sku, ten: ten(sku), sl, gia: gia[sku] || 0, ma: '' }, them || {});
    const tao = (o) => {
      const p = Object.assign({ kho: KHO0, mucDich: 'sale', noiDung: '', nguon: '', dich: '', chungTuNguon: '', yeuCauNguon: '', goc: '', dong: [], lichSu: [], duyet: [], lyDo: '', loiGhiSo: [], diTiep: [], giuCho: false, ngayGhiSo: '' }, o);
      p.giaTri = p.dong.reduce((s, x) => s + Math.abs(x.sl) * x.gia, 0);
      if (o.giaTri != null) p.giaTri = o.giaTri;
      p.lichSu.push({ luc: p.ngayLap, nguoi: tenNguoi(st, p.nguoiLap), hanhDong: 'Lập phiếu', truoc: '', sau: laYeuCau(p) ? 'Nháp' : 'Bản nháp' });
      if (['Chờ duyệt', 'Đã xác nhận', 'Đã phê duyệt', 'Từ chối', 'Đã duyệt', 'Đang thực hiện'].includes(p.trangThai) || (p.trangThai === 'Đã ghi sổ' && p.qua)) {
        p.guiLuc = p.guiLuc || p.ngayLap;
        p.chinhSach = lapChinhSach(st, p);
        p.lichSu.push({ luc: p.guiLuc, nguoi: tenNguoi(st, p.nguoiLap), hanhDong: 'Gửi duyệt', truoc: laYeuCau(p) ? 'Nháp' : 'Bản nháp', sau: 'Chờ duyệt' });
      }
      return p;
    };
    const duyet = (p, ma, gio, truoc, sau, yKien) => {
      p.duyet.push({ cap: p.duyet.length + 1, nguoi: ma, luc: gioTruoc(gio), yKien: yKien || '' });
      p.lichSu.push({ luc: gioTruoc(gio), nguoi: tenNguoi(st, ma), hanhDong: p.duyet.length > 1 ? 'Duyệt cuối' : (sau === 'Đã xác nhận' ? 'Duyệt lần một' : 'Duyệt'), truoc, sau, yKien: yKien || '' });
      return p;
    };
    const ghi = (p, gio, truoc) => {
      p.ngayGhiSo = gioTruoc(gio);
      p.lichSu.push({ luc: p.ngayGhiSo, nguoi: 'Hệ thống Kho', hanhDong: 'Ghi sổ', truoc, sau: 'Đã ghi sổ' });
      return p;
    };

    const ds = [];
    // Đang chờ duyệt
    ds.push(tao({ ma: 'PN-202612-024', loai: 'nhapMua', nguoiLap: 'NV-0011', ngayLap: gioTruoc(20), trangThai: 'Chờ duyệt', nguon: 'Công ty TNHH VnTech', dich: 'Kho cấp 0', chungTuNguon: 'Hóa đơn 0001284', noiDung: 'Nhập 3 bộ HSM theo hóa đơn 0001284', dong: [d('SP-HSM01', 3)] }));
    ds.push(tao({ ma: 'PN-202612-025', loai: 'nhapTang', nguoiLap: 'NV-0011', ngayLap: gioTruoc(8), trangThai: 'Chờ duyệt', nguon: 'Công ty CP Bảo mật SafeCA', dich: 'Kho cấp 0', chungTuNguon: 'Biên bản tặng 12/2026', noiDung: 'Nhận 20 USB Token 16GB nhà cung cấp tặng', dong: [d('SP-TOK16', 20)] }));
    ds.push(tao({ ma: 'PN-202612-026', loai: 'nhapHoan', nguoiLap: 'NV-0012', ngayLap: gioTruoc(5), trangThai: 'Chờ duyệt', nguon: 'Công ty TNHH An Phát', dich: 'Kho cấp 0', chungTuNguon: 'XB-202612-088', noiDung: 'Nhập hoàn 2 USB Token khách trả', dong: [d('SP-TOK64', 2)] }));
    const cho2 = tao({ ma: 'BG-202612-031', loai: 'banGiao', mucDich: 'internal', nguoiLap: 'NV-0021', ngayLap: gioTruoc(30), trangThai: 'Đã xác nhận', nguon: 'Kho cấp 0', dich: 'Phòng Triển khai', noiDung: 'Bàn giao trực tiếp 2 laptop cho Phòng Triển khai', dong: [d('SP-LAP01', 2, { ma: 'UNT00005013, UNT00005014' })], giuCho: true });
    ds.push(duyet(cho2, 'NV-0005', 22, 'Chờ duyệt', 'Đã xác nhận', 'Đúng danh sách nhân sự dự án.'));
    ds.push(tao({ ma: 'TL-202612-004', loai: 'thanhLy', mucDich: 'internal', nguoiLap: 'NV-0021', ngayLap: gioTruoc(75), trangThai: 'Chờ duyệt', nguon: 'Kho cấp 0', dich: 'Thanh lý', chungTuNguon: 'Biên bản TL-12/2026', noiDung: 'Thanh lý 1 màn hình hỏng tấm nền', dong: [d('SP-MON24', 1)], giuCho: true }));
    ds.push(tao({ ma: 'CD-202612-006', loai: 'chuyenMucDich', nguoiLap: 'NV-0011', ngayLap: gioTruoc(12), trangThai: 'Chờ duyệt', nguon: 'Hàng bán', dich: 'Quà tặng', noiDung: 'Chuyển 10 USB Token từ hàng bán sang quà tặng cho hội nghị khách hàng', dong: [d('SP-TOK64', 10)], lyDo: 'Quà cho hội nghị khách hàng' }));
    ds.push(tao({ ma: 'YQ-202612-017', loai: 'ycQua', mucDich: 'gift', nguoiLap: 'NV-0060', ngayLap: gioTruoc(26), trangThai: 'Chờ duyệt', nguon: 'Kho cấp 0', dich: 'Công ty CP Hoàng Gia', noiDung: 'Tặng 15 balo cho khách hàng Hoàng Gia', dong: [d('SP-BALO1', 15)], giuCho: true }));
    ds.push(tao({ ma: 'YC-202612-018', loai: 'ycCapHang', nguoiLap: 'DL-MB01-02', ngayLap: gioTruoc(50), trangThai: 'Chờ duyệt', nguon: 'Kho cấp 0', dich: 'ĐL Miền Bắc', noiDung: 'ĐL Miền Bắc xin cấp 40 USB Token 64GB', dong: [d('SP-TOK64', 40)] }));
    ds.push(tao({ ma: 'YP-202612-009', loai: 'ycCapPhat', mucDich: 'internal', nguoiLap: 'NV-0102', ngayLap: gioTruoc(6), trangThai: 'Chờ duyệt', nguon: 'Kho cấp 0', dich: 'Lê Hoàng Nam', noiDung: 'Xin cấp 1 màn hình 24 inch', dong: [d('SP-MON24', 1)] }));
    ds.push(tao({ ma: 'KK-202612-015', loai: 'bbKiemKe', mucDich: 'gift', nguoiLap: 'NV-0011', ngayLap: gioTruoc(16), trangThai: 'Chờ duyệt', nguon: 'Kho cấp 0', dich: '', noiDung: 'Kiểm kê quà tặng: thiếu 2 mũ bảo hiểm', dong: [d('SP-MBH01', -2)] }));

    // Đã duyệt nhưng chưa ghi sổ được vì thiếu hàng
    const loi = tao({ ma: 'CD-202612-004', loai: 'chuyenMucDich', nguoiLap: 'NV-0011', ngayLap: gioTruoc(28), trangThai: 'Đã phê duyệt', nguon: 'Hàng bán', dich: 'Tài sản nội bộ', noiDung: 'Chuyển 5 USB Token 16GB sang tài sản nội bộ để thử nghiệm', lyDo: 'Phòng Kỹ thuật cần thiết bị thử nghiệm', dong: [d('SP-TOK16', 5)] });
    duyet(loi, 'NV-0005', 24, 'Chờ duyệt', 'Đã phê duyệt');
    loi.loiGhiSo = ['SP-TOK16 hàng bán tại kho cấp 0: cần 5, khả dụng 0.'];
    loi.lichSu.push({ luc: gioTruoc(24), nguoi: 'Hệ thống Kho', hanhDong: 'Ghi sổ không đạt', truoc: 'Đã phê duyệt', sau: 'Đã phê duyệt', yKien: loi.loiGhiSo[0] });
    ds.push(loi);
    ds.push(tao({ ma: 'PN-202612-022', loai: 'nhapMua', nguoiLap: 'NV-0011', ngayLap: gioTruoc(70), trangThai: 'Bản nháp', nguon: 'Công ty TNHH VnTech', dich: 'Kho cấp 0', noiDung: 'Nhập 30 cáp chuyển USB-C, chưa có hóa đơn', dong: [d('SP-CAP01', 30, { gia: 60000, ma: 'PRD00000008' })] }));

    // Bản nháp, từ chối, đang thực hiện
    const tc = tao({ ma: 'PN-202612-018', loai: 'nhapHoan', nguoiLap: 'NV-0011', ngayLap: gioTruoc(260), trangThai: 'Từ chối', nguon: 'ĐL Miền Trung', dich: 'Kho cấp 0', noiDung: 'Nhập hoàn 10 USB Token 32GB', dong: [d('SP-TOK32', 10)] });
    tc.lyDo = 'Thiếu phiếu xuất gốc của lô hàng trả.';
    tc.lichSu.push({ luc: gioTruoc(250), nguoi: 'Trần Văn Minh', hanhDong: 'Từ chối', truoc: 'Chờ duyệt', sau: 'Từ chối', yKien: tc.lyDo });
    ds.push(tc);
    const th = tao({ ma: 'YC-202612-010', loai: 'ycCapHang', nguoiLap: 'DL-MB01-02', ngayLap: gioTruoc(420), trangThai: 'Đang thực hiện', nguon: 'Kho cấp 0', dich: 'ĐL Miền Bắc', noiDung: 'ĐL Miền Bắc xin cấp 30 USB Token 32GB', dong: [d('SP-TOK32', 30, { daGiao: 20 })] });
    ds.push(duyet(th, 'NV-0005', 410, 'Chờ duyệt', 'Đã duyệt'));

    // Đã ghi sổ
    ds.push(ghi(tao({ ma: 'PN-202612-019', loai: 'nhapMua', nguoiLap: 'NV-0011', ngayLap: gioTruoc(385), trangThai: 'Đã ghi sổ', nguon: 'Công ty CP Thiết bị An Toàn Số', dich: 'Kho cấp 0', chungTuNguon: 'Hóa đơn 0001190', noiDung: 'Nhập 100 USB Token 64GB', dong: [d('SP-TOK64', 100)] }), 384, 'Bản nháp'));
    ds.push(ghi(tao({ ma: 'PN-202612-011', loai: 'nhapMua', nguoiLap: 'NV-0011', ngayLap: gioTruoc(560), trangThai: 'Đã ghi sổ', nguon: 'Công ty CP Bảo mật SafeCA', dich: 'Kho cấp 0', chungTuNguon: 'Hóa đơn 0001101', noiDung: 'Nhập 48 USB Token 32GB', dong: [d('SP-TOK32', 48)], diTiep: ['XB-202612-084', 'XC-202612-028'] }), 559, 'Bản nháp'));
    ds.push(ghi(tao({ ma: 'XB-202612-088', loai: 'xuatBan', nguoiLap: 'NV-0011', ngayLap: gioTruoc(240), trangThai: 'Đã ghi sổ', nguon: 'Kho cấp 0', dich: 'Công ty TNHH An Phát', yeuCauNguon: 'Đơn DH-2026-0941', noiDung: 'Xuất bán theo đơn DH-2026-0941', dong: [d('SP-TOK64', 12)] }), 240, 'Bản nháp'));
    const goc = ghi(tao({ ma: 'XB-202612-071', loai: 'xuatBan', nguoiLap: 'NV-0011', ngayLap: gioTruoc(480), trangThai: 'Đã ghi sổ', nguon: 'Kho cấp 0', dich: 'Khách lẻ', yeuCauNguon: 'Đơn DH-2026-0902', noiDung: 'Xuất bán theo đơn DH-2026-0902', dong: [d('SP-TOK64', 4)] }), 480, 'Bản nháp');
    ds.push(goc);
    const dao = tao({ ma: 'DAO-202612-003', loai: 'dao', goc: goc.ma, nguoiLap: 'NV-0011', ngayLap: gioTruoc(460), trangThai: 'Đã ghi sổ', qua: true, nguon: 'Khách lẻ', dich: 'Kho cấp 0', noiDung: 'Đảo phiếu ' + goc.ma, dong: [d('SP-TOK64', 4, { huong: 1 })] });
    dao.lyDo = 'Xuất nhầm đơn, hàng chưa giao.';
    duyet(dao, 'NV-0005', 458, 'Chờ duyệt', 'Đã phê duyệt');
    ds.push(ghi(dao, 458, 'Đã phê duyệt'));
    ds.push(ghi(tao({ ma: 'XQ-202612-022', loai: 'xuatQua', mucDich: 'gift', nguoiLap: 'NV-0011', ngayLap: gioTruoc(210), trangThai: 'Đã ghi sổ', nguon: 'Kho cấp 0', dich: 'Hội nghị Tri ân quý 4', yeuCauNguon: 'YQ-202612-012', noiDung: 'Xuất 14 mũ bảo hiểm cho hội nghị', dong: [d('SP-MBH01', 14)] }), 210, 'Bản nháp'));
    return ds;
  }

  // ---------- Đọc, ghi ----------
  function doc() {
    if (boNho) return boNho;
    try {
      const raw = global.localStorage && global.localStorage.getItem(KEY);
      const p = raw ? JSON.parse(raw) : null;
      if (p && p.v === PHIEN_BAN) { boNho = p; return p; }
    } catch (_e) { /* trình duyệt chặn localStorage thì giữ dữ liệu trong bộ nhớ */ }
    boNho = taoMau();
    luu();
    return boNho;
  }
  function luu() {
    try { global.localStorage.setItem(KEY, JSON.stringify(boNho)); } catch (_e) { /* giữ trong bộ nhớ */ }
  }
  function datLai() { boNho = taoMau(); luu(); return boNho; }

  // ---------- Tra cứu nhanh ----------
  const nguoi = (ma, st) => (st || doc()).nguoiDung.find((x) => x.ma === ma) || null;
  function tenNguoi(st, ma) { const n = st.nguoiDung.find((x) => x.ma === ma); return n ? n.ten : (ma || '-'); }
  const ten = (ma) => tenNguoi(doc(), ma);
  const kho = (ma) => doc().khos.find((x) => x.ma === ma) || null;
  const tenKho = (ma) => { const k = kho(ma); return k ? k.ten : (ma || '-'); };
  const sku = (ma) => doc().skus.find((x) => x.sku === ma) || null;
  const phieu = (ma) => doc().phieu.find((x) => x.ma === ma) || null;
  const tenLoai = (loai) => (LOAI_PHIEU[loai] || { ten: loai }).ten;
  function laYeuCau(p) { return !!(LOAI_PHIEU[p.loai] || {}).yeuCau; }
  function ghiNhatKy(nguoiMa, viec, doiTuong, truoc, sau) {
    doc().nhatKy.unshift({ luc: bayGio(), nguoi: ten(nguoiMa), viec, doiTuong, truoc: truoc == null ? '' : String(truoc), sau: sau == null ? '' : String(sau) });
  }

  // ---------- Phân quyền ----------
  // Bốn chiều: đơn vị sở hữu, kho, mục đích, nghiệp vụ và thao tác. Thiếu một chiều thì không được làm.
  function kiemQuyen(maNguoi, y) {
    const n = nguoi(maNguoi);
    const loi = [];
    if (!n || n.trangThai !== 'Đang dùng') return { ok: false, loi: ['Tài khoản không còn hiệu lực.'] };
    const bo = n.vaiTro.map((v) => BO_QUYEN[v]).filter(Boolean);
    const hop = bo.filter((b) => (!y.thaoTac || b.thaoTac.includes(y.thaoTac)) && (!y.nghiepVu || b.nghiepVu.includes(y.nghiepVu)));
    if (!hop.length) loi.push(`${n.ten} chưa có quyền ${chuan(THAO_TAC[y.thaoTac] || y.thaoTac)} ở nghiệp vụ ${chuan(NGHIEP_VU[y.nghiepVu] || y.nghiepVu)}.`);
    if (y.kho && !n.kho.includes(y.kho)) loi.push(`${n.ten} không được giao ${tenKho(y.kho)}.`);
    if (y.mucDich) {
      const theoVaiTro = (hop.length ? hop : bo).some((b) => b.mucDich.includes(y.mucDich));
      const rieng = !n.mucDich || n.mucDich.includes(y.mucDich);
      const k = y.kho ? kho(y.kho) : null;
      const cap1 = k && k.cap === 1 && y.mucDich !== 'sale';
      // Quà công ty cấp cho đại lý để tặng tiếp không cần quyền quà riêng (BR-KHO04-037)
      const bat = cap1 ? !!((y.quaCongTy && y.mucDich === 'gift') || (doc().quyenKhoCap1[y.kho] || {})[y.mucDich]) : false;
      if (cap1 && !bat) loi.push(`${tenKho(y.kho)} chưa được bật quyền ${chuan(MUC_DICH[y.mucDich])}.`);
      else if (!theoVaiTro || (!rieng && !(cap1 && bat))) loi.push(`${n.ten} chưa có quyền với ${chuan(MUC_DICH[y.mucDich])}.`);
    }
    if (y.donVi && !n.donVi.includes(y.donVi) && !n.donVi.includes('Công ty')) loi.push(`${n.ten} không thuộc đơn vị ${y.donVi}.`);
    return { ok: !loi.length, loi };
  }

  function luuNguoiDung(maNguoi, moi, nguoiSua) {
    const n = nguoi(maNguoi); if (!n) return { ok: false, loi: ['Không tìm thấy người dùng.'] };
    if (!moi.vaiTro.length) return { ok: false, loi: ['Chọn ít nhất một vai trò.'] };
    const canKho = moi.vaiTro.some((v) => v !== 'Quản trị');
    if (canKho && !moi.kho.length) return { ok: false, loi: ['Chọn ít nhất một kho.'] };
    if (moi.kho.length && moi.donVi.length) {
      const laCongTy = moi.donVi.includes('Công ty');
      const sai = moi.kho.filter((k) => !laCongTy && !moi.donVi.includes((kho(k) || {}).donVi));
      if (sai.length) return { ok: false, loi: [`Người của đại lý chỉ được giao kho của đại lý mình: bỏ ${sai.map(tenKho).join(', ')}.`] };
    } else if (!moi.donVi.length) return { ok: false, loi: ['Chọn đơn vị sở hữu.'] };
    const gon = (x) => `Vai trò: ${x.vaiTro.join(', ')}. Đơn vị: ${x.donVi.join(', ')}. Kho: ${x.kho.map(tenKho).join(', ') || 'không'}. Phòng ban kiểm tài sản: ${(x.phongBan || []).join(', ') || 'theo đơn vị'}. Mục đích: ${x.mucDich ? x.mucDich.map((m) => MUC_DICH[m]).join(', ') : 'theo vai trò'}. Mức duyệt: ${x.mucDuyet ? tien(x.mucDuyet) : 'không đặt'}. Giá vốn: ${x.giaVon ? 'được xem' : 'không'}. ${x.trangThai}`;
    const truoc = gon(n);
    Object.assign(n, moi);
    ghiNhatKy(nguoiSua, 'Đổi quyền', n.ten, truoc, gon(n));
    luu();
    return { ok: true };
  }
  function batQuyenKho(maKho, quyen, bat, nguoiSua) {
    const q = doc().quyenKhoCap1;
    q[maKho] = q[maKho] || { gift: false, internal: false, chuyenMucDich: false };
    const truoc = q[maKho][quyen];
    q[maKho][quyen] = !!bat;
    ghiNhatKy(nguoiSua, `${bat ? 'Bật' : 'Tắt'} quyền ${quyen === 'chuyenMucDich' ? 'chuyển mục đích' : chuan(MUC_DICH[quyen])}`, tenKho(maKho), truoc ? 'Bật' : 'Tắt', bat ? 'Bật' : 'Tắt');
    luu();
  }

  // ---------- Cấu hình và chính sách duyệt ----------
  function cauHinhCho(st, loai, maKho) {
    return st.cauHinhDuyet.find((c) => c.loai === loai && c.kho === maKho) || st.cauHinhDuyet.find((c) => c.loai === loai && c.kho === '*') || null;
  }
  function luuCauHinhDuyet(c, nguoiSua) {
    const st = doc();
    const L = LOAI_PHIEU[c.loai];
    if (!L) return { ok: false, loi: 'Chưa chọn loại phiếu.' };
    if (L.khoa && c.cach !== 'phaiDuyet') return { ok: false, loi: `${L.ten} luôn phải duyệt, không đặt cách khác được.` };
    if (!(c.nguong > 0)) return { ok: false, loi: 'Ngưỡng phải lớn hơn 0.' };
    if (!(c.han > 0)) return { ok: false, loi: 'Hạn duyệt phải từ 1 ngày.' };
    const khoXet = c.kho === '*' ? null : c.kho;
    const n1 = nguoi(c.nguoiDuyet1); const n2 = nguoi(c.nguoiDuyetCuoi);
    if (!n1 || !n2) return { ok: false, loi: 'Phải chọn đủ người duyệt lần một và người duyệt cuối.' };
    if (n1.ma === n2.ma) return { ok: false, loi: 'Người duyệt cuối phải khác người duyệt lần một.' };
    for (const n of [n1, n2]) {
      const q = kiemQuyen(n.ma, { thaoTac: 'duyet', nghiepVu: NV_CUA_LOAI[c.loai], kho: khoXet });
      if (!q.ok) return { ok: false, loi: q.loi[0] };
    }
    const cu = st.cauHinhDuyet.find((x) => x.loai === c.loai && x.kho === c.kho);
    const gon = (x) => x ? `${CACH_DUYET[x.cach]}. Ngưỡng ${tien(x.nguong)}. Lần một: ${ten(x.nguoiDuyet1)}. Duyệt cuối: ${ten(x.nguoiDuyetCuoi)}. Hạn ${x.han} ngày` : 'Chưa có cấu hình riêng';
    const truoc = gon(cu);
    if (cu) Object.assign(cu, c); else st.cauHinhDuyet.push(Object.assign({}, c));
    ghiNhatKy(nguoiSua, 'Đổi cấu hình duyệt', `${L.ten} - ${c.kho === '*' ? 'mọi kho' : tenKho(c.kho)}`, truoc, gon(c));
    luu();
    return { ok: true };
  }

  // Hàng của công ty mất, thiếu ở kho đại lý phải do người duyệt cấp 0 quyết định
  function canCap0(st, p) {
    if ((st.khos.find((k) => k.ma === p.kho) || {}).cap !== 1) return false;
    const cty = p.dong.filter((d) => chuCua(d) === CONG_TY);
    if (p.loai === 'bbKiemKe') return cty.some((d) => d.sl < 0);
    if (p.loai === 'bbMatHong') return !!cty.length && (p.mh || {}).chuLoai !== 'khach';
    return ['thanhLy', 'baoMat'].includes(p.loai) && !!cty.length;
  }
  function chonNguoiDuyet(st, maMacDinh, p, vaiTro) {
    const hop = (n) => n && n.trangThai === 'Đang dùng' && n.ma !== p.nguoiLap && n.vaiTro.includes(vaiTro) && n.kho.includes(p.kho) && (!canCap0(st, p) || n.kho.includes(KHO0));
    const md = st.nguoiDung.find((x) => x.ma === maMacDinh);
    // Hàng riêng của đại lý thì người của đại lý tại cấp 1 duyệt, không đưa về người duyệt cấp 0
    if (p.kho !== KHO0 && p.dong.length && p.dong.every((d) => chuCua(d) !== CONG_TY)) {
      const tai = (n) => hop(n) && !n.kho.includes(KHO0);
      const x = tai(md) ? md : st.nguoiDung.find(tai);
      if (x) return x.ma;
    }
    if (hop(md)) return md.ma;
    const khac = st.nguoiDung.find(hop);
    return khac ? khac.ma : '';
  }

  // Chốt cách duyệt tại lúc gửi. Đổi cấu hình sau đó không ảnh hưởng phiếu đang chờ.
  function lapChinhSach(st, p) {
    if (rieng(p).lapChinhSach) return rieng(p).lapChinhSach(st, p); // yêu cầu cấp phát duyệt theo chuỗi riêng
    const c = cauHinhCho(st, p.goc ? loaiGocCua(st, p) : p.loai, p.kho) || { nguong: NGUONG_GOC, nguoiDuyet1: 'NV-0005', nguoiDuyetCuoi: 'NV-0003', han: 2 };
    const nguoi1 = chonNguoiDuyet(st, c.nguoiDuyet1, p, 'Người duyệt');
    const nguoiCuoi = chonNguoiDuyet(st, c.nguoiDuyetCuoi, p, 'Người duyệt cuối');
    const lyDoCap = [];
    if (p.giaTri >= c.nguong) lyDoCap.push(`Giá trị ${tien(p.giaTri)} từ ngưỡng ${tien(c.nguong)} trở lên`);
    const n1 = st.nguoiDung.find((x) => x.ma === nguoi1);
    if (n1 && n1.mucDuyet && p.giaTri > n1.mucDuyet && !lyDoCap.length) lyDoCap.push(`Vượt mức duyệt ${tien(n1.mucDuyet)} của ${n1.ten}`);
    if (p.canXacNhanThucTe) lyDoCap.push('Cần xác nhận thực tế');
    if (p.lyDoCapThem) lyDoCap.push(p.lyDoCapThem);
    return { nguong: c.nguong, han: c.han, nguoi1, nguoiCuoi, soCap: lyDoCap.length ? 2 : 1, lyDoCap };
  }
  function loaiGocCua(st, p) { const g = st.phieu.find((x) => x.ma === p.goc); return g ? g.loai : p.loai; }

  // ---------- Tồn mẫu ----------
  // Mỗi dòng tồn theo kho, SKU, mục đích và chủ sở hữu. Không ghi chủ sở hữu thì là hàng công ty.
  const CONG_TY = 'Công ty';
  const chuCua = (x) => (x && x.chu) || CONG_TY;
  const laQuaCongTy = (p) => p.loai === 'xuatQua' && p.dong.every((d) => chuCua(d) === CONG_TY);
  function dongTon(maKho, maSku, mucDich, tao, chu) {
    const st = doc(); const c = chu || CONG_TY;
    let t = st.ton.find((x) => x.kho === maKho && x.sku === maSku && x.mucDich === mucDich && chuCua(x) === c);
    if (!t && tao) { t = tn(maKho, maSku, mucDich, 0, 0); if (c !== CONG_TY) t.chu = c; st.ton.push(t); }
    return t || { kho: maKho, sku: maSku, mucDich, chu: c, ton: 0, giu: 0 };
  }
  const maCuaDong = (d) => d.dsMa || String(d.ma || '').split(',').map((x) => x.trim()).filter(Boolean);
  const laPhanMem = (maSku) => (sku(maSku) || {}).banChat === 'Phần mềm';
  // Một phiếu làm tồn thay đổi thế nào: dùng cho kiểm tra, ghi sổ, sổ kho và điều kiện đảo
  function tacDong(p) {
    if (laYeuCau(p)) return [];
    const khoaMd = (tenMd) => Object.keys(MUC_DICH).find((k) => MUC_DICH[k] === tenMd);
    const chuyen = p.loai === 'chuyenMucDich' || (p.loai === 'dao' && loaiGocCua(doc(), p) === 'chuyenMucDich');
    const ra = [];
    p.dong.forEach((d) => {
      if (laPhanMem(d.sku)) return;
      const sl = Math.abs(d.sl); const goc = { sku: d.sku, chu: chuCua(d), cachLy: !!d.cachLy, dong: d };
      if (chuyen) {
        ra.push(Object.assign({ mucDich: khoaMd(p.nguon) || d.mucDich || p.mucDich, sl: -sl }, goc));
        if (khoaMd(p.dich)) ra.push(Object.assign({ mucDich: khoaMd(p.dich), sl }, goc));
        return;
      }
      if (d.doiCl) { ra.push(Object.assign({ mucDich: d.mucDich || p.mucDich, sl: -sl }, goc, { cachLy: d.doiCl < 0 }), Object.assign({ mucDich: d.mucDich || p.mucDich, sl }, goc, { cachLy: d.doiCl > 0 })); return; } // chuyển vào hoặc ra khu cách ly, tổng tồn không đổi
      const h = huongDong(p, d);
      if (h) ra.push(Object.assign({ mucDich: d.mucDich || p.mucDich, sl: h * sl }, goc));
    });
    return ra;
  }
  // Màn khác đăng ký để cập nhật theo khi phiếu ghi sổ, duyệt, từ chối, hủy hoặc mở lại
  const dsNghe = [];
  const nghe = (fn) => { dsNghe.push(fn); };
  const phat = (su, p) => dsNghe.forEach((fn) => fn(su, p));
  const khaDung = (t) => Math.max(0, t.ton - t.giu - (t.cachLy || 0));
  function huongDong(p, d) {
    if (d.khongTon) return 0; // tài sản đang ở người giữ, không nằm trong tồn kho
    if (d.huong) return d.huong;
    if (p.loai === 'dieuChinh') return d.sl < 0 ? -1 : 1;
    return (LOAI_PHIEU[p.loai] || {}).huong || 0;
  }
  function doiGiuCho(p, dau) {
    if (!p.giuCho && dau < 0) return;
    p.dong.filter((d) => !laPhanMem(d.sku)).forEach((d) => { const t = dongTon(p.kho, d.sku, d.mucDich || p.mucDich, true, d.chu); t.giu = Math.max(0, t.giu + dau * Math.abs(d.sl)); });
    p.giuCho = dau > 0;
  }
  const ghiSu = (p, maNguoi, hanhDong, truoc, sau, yKien) => p.lichSu.push({ luc: bayGio(), nguoi: maNguoi ? ten(maNguoi) : 'Hệ thống Kho', hanhDong, truoc, sau, yKien: yKien || '' });

  // Cộng n ngày làm việc (bỏ thứ Bảy, Chủ nhật)
  function congNgayLv(tu, n) { const d = new Date(tu); let k = 0; while (k < n) { d.setDate(d.getDate() + 1); if (d.getDay() % 6) k += 1; } return d; }

  // ---------- Gửi duyệt, duyệt, từ chối ----------
  function guiDuyet(ma, maNguoi) {
    const p = phieu(ma); if (!p) return { ok: false, loi: ['Không tìm thấy phiếu.'] };
    const nhap = laYeuCau(p) ? 'Nháp' : 'Bản nháp';
    if (p.trangThai !== nhap) return { ok: false, loi: [`Chỉ gửi duyệt được phiếu ${nhap}.`] };
    if (maNguoi !== p.nguoiLap) return { ok: false, loi: ['Chỉ người lập được gửi duyệt phiếu này.'] };
    const loi = [];
    if (!p.dong.length) loi.push('Phiếu chưa có dòng hàng.');
    if (['nhapMua', 'nhapQuyen', 'nhapTang', 'nhapHoan'].includes(p.loai) && !p.chungTuNguon) loi.push('Chưa có chứng từ nguồn.');
    if (['dao', 'dieuChinh', 'chuyenMucDich'].includes(p.loai) && !p.lyDo && !p.noiDung) loi.push('Chưa nhập lý do.');
    // Phiếu bị từ chối đã nhả hàng: gửi lại thì kiểm tra và giữ lại từ đầu
    const giuLai = !!p.nhaKhiTuChoi && !p.giuCho;
    if (giuLai && !(p.loai === 'banGiao' && p.yeuCauNguon)) {
      const can = new Map();
      p.dong.filter((d) => !laPhanMem(d.sku)).forEach((d) => { const k = [d.sku, d.mucDich || p.mucDich, chuCua(d)].join('|'); can.set(k, { d, sl: Math.abs(d.sl) + ((can.get(k) || {}).sl || 0) }); });
      can.forEach(({ d, sl }) => { const md = d.mucDich || p.mucDich; const co = khaDung(dongTon(p.kho, d.sku, md, false, d.chu)); if (co < sl) loi.push(`${d.sku} ${chuan(MUC_DICH[md])}: cần giữ ${so(sl)}, khả dụng ${so(co)}. Giảm số lượng hoặc chờ có hàng rồi gửi lại.`); });
    }
    if (loi.length) return { ok: false, loi };
    p.chinhSach = lapChinhSach(doc(), p);
    if (!p.chinhSach.nguoi1 || (p.chinhSach.soCap === 2 && !p.chinhSach.nguoiCuoi) || (p.chinhSach.chuoi || []).some((s) => !s.nguoi)) return { ok: false, loi: ['Kho này chưa có đủ người duyệt khác người lập. Nhờ Quản trị gán người duyệt.'] };
    if (giuLai) { doiGiuCho(p, 1); delete p.nhaKhiTuChoi; }
    p.guiLuc = bayGio(); p.duyet = []; p.loiGhiSo = [];
    p.trangThai = 'Chờ duyệt';
    ghiSu(p, maNguoi, 'Gửi duyệt', nhap, 'Chờ duyệt');
    luu();
    return { ok: true, phieu: p };
  }

  function buocDuyet(p) {
    if (p.choNhan) return 0; // đã đủ duyệt, đang chờ người giữ cũ hoặc người nhận xác nhận
    if (laYeuCau(p)) return p.trangThai === 'Chờ duyệt' || (rieng(p).conCho && ['Đã duyệt', 'Đang thực hiện'].includes(p.trangThai) && rieng(p).conCho(p) > 0) ? p.duyet.length + 1 : 0;
    if (p.trangThai === 'Chờ duyệt') return 1;
    if (p.trangThai === 'Đã xác nhận') return 2;
    return 0;
  }
  function nguoiDuyetHienTai(p) {
    const b = buocDuyet(p); if (!b || !p.chinhSach) return '';
    if (p.chinhSach.chuoi) return (p.chinhSach.chuoi[b - 1] || {}).nguoi || '';
    return b === 1 ? p.chinhSach.nguoi1 : p.chinhSach.nguoiCuoi;
  }
  const laNguoiDuyet = (n) => !!n && n.vaiTro.some((v) => BO_QUYEN[v] && BO_QUYEN[v].thaoTac.includes('duyet'));
  // Tên cấp đang chờ, dùng cho danh sách và nút
  function tenCapDuyet(p) {
    const b = buocDuyet(p); const cs = p.chinhSach;
    if (cs && cs.chuoi) return (cs.chuoi[b - 1] || {}).vai || '';
    return b === 2 ? 'Duyệt cuối' : cs && cs.soCap === 2 ? 'Lần một' : 'Một lần';
  }
  // Người duyệt chưa được gán quyền xem giá thì không thấy số tiền của phiếu người khác
  function anGiaVoi(maNguoi, p) {
    const n = nguoi(maNguoi);
    return !!n && !n.giaVon && laNguoiDuyet(n) && !(p && p.nguoiLap === maNguoi && !p.tuSinh);
  }
  // Giá vốn chỉ tới người có quyền (BR-KHO12-031). Người lập chỉ thấy giá mình nhập trên phiếu nhập.
  function xemGiaVon(maNguoi, p) {
    const n = nguoi(maNguoi); if (!n) return false; if (n.giaVon) return true;
    if (!p || p.nguoiLap !== maNguoi || p.tuSinh) return false;
    const g = p.goc ? phieu(p.goc) : null; return ['nhapMua', 'nhapTang', 'nhapQuyen'].includes(g ? g.loai : p.loai);
  }
  const thayTong = (maNguoi, p) => xemGiaVon(maNguoi, p) || (anGiaVoi(maNguoi, p) && xemTongDuoc(maNguoi, p));
  // Người duyệt được xem tổng giá trị của phiếu mình duyệt hoặc đã duyệt, không xem đơn giá
  function xemTongDuoc(maNguoi, p) {
    if (!anGiaVoi(maNguoi, p)) return true;
    return !!p && (duocDuyet(p, maNguoi).ok || (!!buocDuyet(p) && nguoiDuyetHienTai(p) === maNguoi) || (p.duyet || []).some((d) => d.nguoi === maNguoi));
  }
  const soTienGiu = (p) => [tien(p.giaTri), p.chinhSach ? tien(p.chinhSach.nguong) : ''];
  const cheTien = (s, giu) => String(s).replace(/-?\d[\d.]*\s₫/g, (x) => ((giu || []).includes(x) ? x : '(ẩn)'))
    // Ô chỉ còn chữ (ẩn) thì bỏ cả ô; câu lý do duyệt bỏ con số cho dễ đọc
    .replace(/<div[^<>]*><span>[^<]*<\/span>\(ẩn\)<\/div>/g, '').replace(/Giá trị \(ẩn\) từ ngưỡng .*? trở lên/g, 'Giá trị đạt ngưỡng phải duyệt 2 lần');
  function duocDuyet(p, maNguoi) {
    const b = buocDuyet(p);
    if (!b) return { ok: false, loi: 'Phiếu không còn chờ duyệt.' };
    if (maNguoi === p.nguoiLap) return { ok: false, loi: 'Bạn là người lập phiếu này nên không được duyệt.' };
    const n = nguoi(maNguoi);
    if (p.chinhSach && p.chinhSach.chuoi) {
      const s = p.chinhSach.chuoi[b - 1];
      if (p.duyet.some((d) => d.nguoi === maNguoi)) return { ok: false, loi: 'Bạn đã duyệt một cấp của yêu cầu này.' };
      // Quản lý trực tiếp phải đúng người; HR và Ban Giám đốc thì ai giữ vai cũng duyệt được
      const dung = !!n && (maNguoi === s.nguoi || (s.vai !== 'Quản lý trực tiếp' && n.vaiTro.includes(s.vai)));
      if (!dung) return { ok: false, loi: `Yêu cầu đang chờ ${s.vai} duyệt, do ${ten(s.nguoi)} xử lý.` };
      if (s.uyQuyen) return { ok: true };
      const qc = kiemQuyen(maNguoi, { thaoTac: 'duyet', nghiepVu: NV_CUA_LOAI[p.loai], kho: p.kho });
      return qc.ok ? { ok: true } : { ok: false, loi: qc.loi[0] };
    }
    if (b === 2 && p.duyet.some((d) => d.nguoi === maNguoi)) return { ok: false, loi: 'Bạn đã duyệt lần một nên không được duyệt cuối phiếu này.' };
    const vai = b === 1 ? 'Người duyệt' : 'Người duyệt cuối';
    if (!n || !n.vaiTro.includes(vai)) return { ok: false, loi: `Phiếu đang chờ ${chuan(vai) === 'người duyệt' ? 'duyệt lần một' : 'duyệt cuối'}, do ${ten(nguoiDuyetHienTai(p))} xử lý.` };
    const lg = p.goc ? loaiGocCua(doc(), p) : p.loai;
    const q = kiemQuyen(maNguoi, { thaoTac: 'duyet', nghiepVu: NV_CUA_LOAI[lg], kho: p.kho });
    if (!q.ok) return { ok: false, loi: q.loi[0] };
    if (canCap0(doc(), p) && !n.kho.includes(KHO0)) return { ok: false, loi: 'Hàng của công ty mất hoặc thiếu ở kho đại lý do Người duyệt cấp 0 duyệt.' };
    if (b === 1 && p.chinhSach && p.chinhSach.soCap === 1 && n.mucDuyet && p.giaTri > n.mucDuyet) return { ok: false, loi: `Giá trị phiếu vượt mức duyệt ${tien(n.mucDuyet)} của bạn. Phiếu do ${ten(p.chinhSach.nguoi1)} xử lý.` };
    return { ok: true };
  }

  function duyetPhieu(ma, maNguoi, yKien) {
    const p = phieu(ma); if (!p) return { ok: false, loi: ['Không tìm thấy phiếu.'] };
    const q = duocDuyet(p, maNguoi);
    if (!q.ok) return { ok: false, loi: [q.loi] };
    const b = buocDuyet(p); const truoc = p.trangThai; const yc = laYeuCau(p); const R = rieng(p);
    if (R.truocDuyet) { const l = R.truocDuyet(p, b, maNguoi); if (l.length) return { ok: false, loi: l }; }
    const chuoi = p.chinhSach.chuoi;
    p.duyet.push({ cap: b, nguoi: maNguoi, luc: bayGio(), yKien: yKien || '' });
    if (b < p.chinhSach.soCap) {
      p.trangThai = yc ? truoc : 'Đã xác nhận';
      ghiSu(p, maNguoi, chuoi ? `${chuoi[b - 1].vai} duyệt` : 'Duyệt lần một', truoc, p.trangThai, yKien);
      luu();
      return { ok: true, phieu: p, cho: chuoi ? chuoi[b].vai : 'cuoi' };
    }
    p.trangThai = R.sauDuyet ? R.sauDuyet(p, maNguoi) : yc ? 'Đã duyệt' : 'Đã phê duyệt';
    ghiSu(p, maNguoi, chuoi ? `${chuoi[b - 1].vai} duyệt` : b === 2 ? 'Duyệt cuối' : 'Duyệt', truoc, p.trangThai, yKien);
    if (yc || p.choNhan) { luu(); phat('duyet', p); return { ok: true, phieu: p }; }
    const g = ghiSo(ma);
    return { ok: true, phieu: p, ghiSo: g };
  }

  function tuChoi(ma, maNguoi, lyDo) {
    const p = phieu(ma); if (!p) return { ok: false, loi: ['Không tìm thấy phiếu.'] };
    if (!String(lyDo || '').trim()) return { ok: false, loi: ['Nhập lý do từ chối.'] };
    const q = duocDuyet(p, maNguoi);
    if (!q.ok) return { ok: false, loi: [q.loi] };
    if (p.trangThai !== 'Chờ duyệt' && rieng(p).tuChoiPhanCon) { rieng(p).tuChoiPhanCon(p, maNguoi, lyDo.trim()); luu(); phat('tuChoiPhanCon', p); return { ok: true, phieu: p, phanCon: true }; }
    const truoc = p.trangThai; const daGiu = p.giuCho;
    doiGiuCho(p, -1);
    if (daGiu) p.nhaKhiTuChoi = true;
    p.trangThai = 'Từ chối'; p.lyDo = p.goc ? p.lyDo : lyDo.trim(); p.lyDoTuChoi = lyDo.trim();
    ghiSu(p, maNguoi, 'Từ chối', truoc, 'Từ chối', lyDo.trim() + (daGiu ? ' (đã nhả lượng giữ)' : ''));
    luu(); phat('tuChoi', p);
    return { ok: true, phieu: p };
  }

  // Người duyệt mất quyền hoặc vắng lâu: Quản trị chọn người khác, có lịch sử
  const nguoiDuyetThay = (p) => {
    const s = p.chinhSach && p.chinhSach.chuoi && p.chinhSach.chuoi[buocDuyet(p) - 1];
    return doc().nguoiDung.filter((u) => u.ma !== nguoiDuyetHienTai(p) && (s ? u.trangThai === 'Đang dùng' && u.ma !== p.nguoiLap && u.vaiTro.includes(s.vai) && u.kho.includes(p.kho) && !p.duyet.some((d) => d.nguoi === u.ma) : duocDuyet(p, u.ma).ok));
  };
  function doiNguoiDuyet(ma, moi, lyDo, nguoiSua) {
    const p = phieu(ma); const b = p ? buocDuyet(p) : 0;
    if (!b || !p.chinhSach) return { ok: false, loi: ['Phiếu không còn chờ duyệt.'] };
    if (!((nguoi(nguoiSua) || {}).vaiTro || []).includes('Quản trị')) return { ok: false, loi: ['Chỉ Quản trị đổi được người duyệt.'] };
    if (!String(lyDo || '').trim()) return { ok: false, loi: ['Nhập lý do đổi người duyệt.'] };
    if (!nguoiDuyetThay(p).some((u) => u.ma === moi)) return { ok: false, loi: ['Chọn người đủ quyền duyệt phiếu này.'] };
    const s = p.chinhSach.chuoi && p.chinhSach.chuoi[b - 1];
    const k = b === 1 ? 'nguoi1' : 'nguoiCuoi'; const cu = s ? s.nguoi : p.chinhSach[k];
    if (s) { s.nguoi = moi; delete s.uyQuyen; if (b === 1) p.chinhSach.nguoi1 = moi; if (b === p.chinhSach.soCap) p.chinhSach.nguoiCuoi = moi; } else p.chinhSach[k] = moi;
    ghiSu(p, nguoiSua, 'Đổi người duyệt', p.trangThai, p.trangThai, `${ten(cu)} sang ${ten(moi)}. ${lyDo.trim()}`);
    ghiNhatKy(nguoiSua, 'Đổi người duyệt', ma, ten(cu), ten(moi));
    luu(); return { ok: true, phieu: p };
  }
  // Báo mất, thanh lý, chứng từ đảo, phiếu duyệt hai cấp và phiếu phải chọn khi duyệt thì mở từng cái
  const PHAI_MO = ['baoMat', 'thanhLy', 'dao', 'ycSuCo', 'ycCapHang', 'ycTraHang', 'xlNgoaiLe'];
  const duocDuyetNhieu = (p, maNguoi) => !PHAI_MO.includes(p.loai) && duocDuyet(p, maNguoi).ok && !!p.chinhSach && p.chinhSach.soCap === 1;
  function duyetNhieu(dsMa, maNguoi) {
    const ds = dsMa.map(phieu).filter(Boolean);
    if (!ds.length) return { ok: false, loi: ['Chọn ít nhất một phiếu.'] };
    if (new Set(ds.map((p) => p.loai)).size > 1) return { ok: false, loi: ['Chỉ duyệt nhiều phiếu cùng một loại. Lọc theo Loại phiếu rồi chọn lại.'] };
    const kq = ds.map((p) => {
      if (!duocDuyetNhieu(p, maNguoi)) return { ma: p.ma, ok: false, tin: 'Phiếu này phải mở từng cái để duyệt.' };
      const r = duyetPhieu(p.ma, maNguoi);
      return { ma: p.ma, ok: r.ok && !(r.ghiSo && !r.ghiSo.ok), tin: !r.ok ? r.loi.join(' ') : r.ghiSo && !r.ghiSo.ok ? 'Đã duyệt nhưng chưa ghi sổ được.' : 'Đã duyệt.' };
    });
    return { ok: true, kq };
  }

  function moLai(ma, maNguoi) {
    const p = phieu(ma); if (!p || p.trangThai !== 'Từ chối') return { ok: false, loi: ['Chỉ mở lại được phiếu bị từ chối.'] };
    if (rieng(p).khongMoLai) return { ok: false, loi: [rieng(p).khongMoLai] };
    if (p.nguoiLap !== maNguoi) return { ok: false, loi: ['Chỉ người lập được mở lại phiếu.'] };
    const nhap = laYeuCau(p) ? 'Nháp' : 'Bản nháp';
    p.trangThai = nhap; p.duyet = [];
    ghiSu(p, maNguoi, 'Mở lại để sửa', 'Từ chối', nhap);
    luu(); phat('moLai', p);
    return { ok: true, phieu: p };
  }

  // ---------- Ghi sổ ----------
  const CACH_LY = ['Cách ly', 'Cần kiểm tra', 'Đang sửa chữa'];
  const dungCho = (x, v) => (x.cachLy ? CACH_LY.includes(v.trangThai) : v.trangThai === 'Trong kho');
  const riengGoc = (p) => RIENG[p.goc ? loaiGocCua(doc(), p) : p.loai] || {};
  function kiemTraGhiSo(p) {
    const loi = [];
    const n = nguoi(p.nguoiLap);
    if (!n || n.trangThai !== 'Đang dùng') loi.push(`Người lập ${ten(p.nguoiLap)} không còn quyền.`);
    else if (!n.kho.includes(p.kho)) loi.push(`${n.ten} không còn được giao ${tenKho(p.kho)}.`);
    p.dong.forEach((d) => { const s = sku(d.sku); if (!s || s.status === 'Ngừng dùng') loi.push(`${d.sku} đã ngừng dùng.`); });
    const can = new Map();
    tacDong(p).filter((x) => x.sl < 0).forEach((x) => {
      const k = [x.sku, x.mucDich, x.chu, x.cachLy].join('|');
      can.set(k, Object.assign({}, x, { sl: Math.abs(x.sl) + ((can.get(k) || {}).sl || 0) }));
      maCuaDong(x.dong).forEach((m) => {
        const v = timMa(m);
        if (v && v.loai === 'UNT' && (v.hieuLuc !== 'Đang hiệu lực' || !dungCho(x, v))) loi.push(`Mã ${v.ma} đang ở trạng thái ${v.trangThai}.`);
      });
    });
    can.forEach((x) => {
      const t = dongTon(p.kho, x.sku, x.mucDich, false, x.chu);
      const con = x.cachLy ? (t.cachLy || 0) : khaDung(t) + (p.giuCho ? x.sl : 0);
      if (con < x.sl) loi.push(`${x.sku} ${chuan(MUC_DICH[x.mucDich])}${x.chu !== CONG_TY ? ` của ${x.chu}` : ''} tại ${tenKho(p.kho)}: cần ${so(x.sl)}, khả dụng ${so(con)}.`);
    });
    if (p.loai === 'dao') { const g = phieu(p.goc); if (!g) loi.push('Không tìm thấy phiếu gốc.'); }
    if (riengGoc(p).kiemGhiSo) loi.push(...riengGoc(p).kiemGhiSo(p));
    return loi;
  }

  function ghiSo(ma, maNguoi) {
    const p = phieu(ma); if (!p) return { ok: false, loi: ['Không tìm thấy phiếu.'] };
    if (p.trangThai !== 'Đã phê duyệt') return { ok: false, loi: ['Phiếu chưa được phê duyệt.'] };
    const loi = kiemTraGhiSo(p);
    if (loi.length) {
      p.loiGhiSo = loi;
      ghiSu(p, maNguoi, 'Ghi sổ không đạt', 'Đã phê duyệt', 'Đã phê duyệt', loi.join(' '));
      luu();
      return { ok: false, loi };
    }
    if (p.giuCho) doiGiuCho(p, -1);
    tacDong(p).forEach((x) => { const t = dongTon(p.kho, x.sku, x.mucDich, true, x.chu); t.ton += x.sl; if (x.cachLy) t.cachLy = Math.max(0, (t.cachLy || 0) + x.sl); });
    p.dong.forEach((d) => {
      maCuaDong(d).forEach((m) => { const v = timMa(m); if (v && v.hieuLuc === 'Dự kiến') v.hieuLuc = 'Đang hiệu lực'; });
      const s = sku(d.sku); if (s) { s.coGiaoDich = true; if (s.status === 'Chưa hiệu lực' && /^nhap/.test(p.loai)) s.status = 'Đang dùng'; }
    });
    p.loiGhiSo = []; p.trangThai = 'Đã ghi sổ'; p.ngayGhiSo = bayGio();
    ghiSu(p, maNguoi, 'Ghi sổ', p._tu || 'Đã phê duyệt', 'Đã ghi sổ'); delete p._tu;
    luu(); phat('ghiSo', p);
    return { ok: true, phieu: p };
  }
  // Phiếu không qua duyệt: tự ghi sổ khi đủ điều kiện, hoặc ghi sổ khi kho xác nhận
  function ghiSoNgay(ma, maNguoi) {
    const p = phieu(ma); if (!p) return { ok: false, loi: ['Không tìm thấy phiếu.'] };
    if (p.trangThai !== 'Bản nháp') return { ok: false, loi: [`Phiếu ${ma} đang ở trạng thái ${chuan(p.trangThai)}.`] };
    const loi = kiemTraGhiSo(p); if (loi.length) return { ok: false, loi };
    p.trangThai = 'Đã phê duyệt'; p._tu = 'Bản nháp';
    return ghiSo(ma, maNguoi);
  }

  // ---------- Hủy ----------
  function coTheHuy(p) {
    if (rieng(p).coTheHuy) { const r = rieng(p).coTheHuy(p); if (r) return r; }
    if (laYeuCau(p)) {
      if (p.trangThai === 'Đang thực hiện' && p.loai === 'ycQua') return { ok: false, loi: 'Đã gửi nhà cung cấp cấp quyền nên không hủy được.' };
      if (p.trangThai === 'Đang thực hiện') {
        const con = p.dong.reduce((s, d) => s + Math.max(0, d.sl - (d.daGiao || 0)), 0);
        return con > 0 ? { ok: true, motPhan: true, con } : { ok: false, loi: 'Yêu cầu đã giao đủ.' };
      }
      return ['Nháp', 'Chờ duyệt', 'Đã duyệt', 'Từ chối'].includes(p.trangThai) ? { ok: true } : { ok: false, loi: `Yêu cầu đã ở trạng thái ${p.trangThai}.` };
    }
    if (p.trangThai === 'Đã ghi sổ') return { ok: false, loi: 'Phiếu đã ghi sổ thì không hủy được. Sai thì lập chứng từ đảo hoặc điều chỉnh.' };
    if (p.trangThai === 'Đã hủy') return { ok: false, loi: 'Phiếu đã hủy, không mở lại được.' };
    if (p.tuSinh) return { ok: false, loi: 'Phiếu sinh từ đơn hoặc yêu cầu. Hủy hoặc sửa ở đó thì phiếu tự hủy.' };
    return { ok: true };
  }
  function duocHuy(p, maNguoi) {
    const n = nguoi(maNguoi);
    if (n && n.ma === p.nguoiLap) return { ok: true, loi: [] };
    if (n && n.vaiTro.every((v) => (BO_QUYEN[v] || {}).chiCuaMinh)) return { ok: false, loi: ['Bạn chỉ hủy được phiếu do mình lập.'] };
    return kiemQuyen(maNguoi, { thaoTac: 'lap', nghiepVu: NV_CUA_LOAI[p.goc ? loaiGocCua(doc(), p) : p.loai], kho: p.kho, mucDich: p.mucDich, quaCongTy: laQuaCongTy(p) });
  }
  function huy(ma, maNguoi, lyDo) {
    const p = phieu(ma); if (!p) return { ok: false, loi: ['Không tìm thấy phiếu.'] };
    if (!String(lyDo || '').trim()) return { ok: false, loi: ['Nhập lý do hủy.'] };
    const q = coTheHuy(p); if (!q.ok) return { ok: false, loi: [q.loi] };
    if (q.rieng) return rieng(p).huy(p, maNguoi, lyDo.trim());
    const qh = duocHuy(p, maNguoi); if (!qh.ok) return { ok: false, loi: qh.loi };
    const truoc = p.trangThai; const daGiu = p.giuCho;
    doiGiuCho(p, -1);
    const daGiao = p.dong.reduce((s, d) => s + (d.daGiao || 0), 0);
    if (q.motPhan && daGiao > 0) {
      p.trangThai = 'Hoàn tất';
      ghiSu(p, maNguoi, 'Hủy phần chưa giao', truoc, 'Hoàn tất', `${lyDo.trim()} Đã giao ${so(daGiao)}, hủy ${so(q.con)}.`);
    } else {
      p.trangThai = 'Đã hủy';
      ghiSu(p, maNguoi, 'Hủy', truoc, 'Đã hủy', lyDo.trim() + (daGiu ? ' (đã nhả lượng giữ)' : ''));
      p.dong.forEach((d) => maCuaDong(d).forEach((m) => { const v = timMa(m); if (v && v.hieuLuc === 'Dự kiến') v.hieuLuc = 'Đã hủy'; }));
    }
    luu(); phat('huy', p);
    return { ok: true, phieu: p };
  }

  // ---------- Đảo và điều chỉnh ----------
  const phieuSua = (maGoc, loai) => doc().phieu.filter((x) => x.goc === maGoc && (!loai || x.loai === loai));
  const conHieuLuc = (x) => !['Từ chối', 'Đã hủy'].includes(x.trangThai);
  function dieuKienDao(p) {
    const ds = [];
    const them = (dat, noiDung, cach) => ds.push({ dat, noiDung, cach: cach || '' });
    them(p.trangThai === 'Đã ghi sổ' && !laYeuCau(p), p.trangThai === 'Đã ghi sổ' ? 'Phiếu đã ghi sổ.' : 'Phiếu chưa ghi sổ.', p.trangThai === 'Đã ghi sổ' ? '' : 'Phiếu chưa ghi sổ thì hủy, không cần đảo.');
    if (riengGoc(p).khongDao) them(false, 'Loại phiếu này không đảo.', riengGoc(p).khongDao);
    if (p.dot || p.dotGiao) them(false, 'Phiếu thuộc đợt giao giữa hai kho.', 'Sai lệch khi giao nhận thì xử lý ở ngoại lệ của đợt giao.');
    them(p.loai !== 'dao', p.loai === 'dao' ? 'Đây là chứng từ đảo.' : 'Không phải chứng từ đảo.', p.loai === 'dao' ? 'Không đảo chứng từ đảo. Lập phiếu mới cho đúng.' : '');
    const cu = phieuSua(p.ma, 'dao').find(conHieuLuc);
    them(!cu, cu ? `Đã có chứng từ đảo ${cu.ma} (${cu.trangThai}).` : 'Chưa từng đảo.', cu ? 'Mỗi phiếu gốc chỉ đảo một lần.' : '');
    const diTiep = p.diTiep || [];
    const thieu = tacDong(p).filter((x) => x.sl > 0).map((x) => { const t = dongTon(p.kho, x.sku, x.mucDich, false, x.chu); const con = x.cachLy ? (t.cachLy || 0) : khaDung(t); return con < x.sl ? `${x.sku}: cần ${so(x.sl)}, khả dụng ${so(con)}` : ''; }).filter(Boolean);
    const diRoi = tacDong(p).filter((x) => x.sl > 0).flatMap((x) => maCuaDong(x.dong).map(timMa).filter((v) => v && v.loai === 'UNT' && !dungCho(x, v)));
    if (diRoi.length) thieu.push(`${so(diRoi.length)} mã của phiếu không còn trong kho, ví dụ ${diRoi[0].ma} (${chuan(diRoi[0].trangThai)})`);
    const du = !diTiep.length && !thieu.length;
    them(du, du ? 'Hàng của phiếu còn đủ và chưa đi tiếp.' : (thieu.length ? 'Hàng không còn đủ. ' + thieu.join('; ') + '.' : 'Hàng của phiếu đã đi tiếp.'), du ? '' : (diTiep.length ? `Xử lý trước: ${diTiep.join(', ')}.` : riengGoc(p).chungTuSau && riengGoc(p).chungTuSau(p).length ? `Xử lý trước: ${riengGoc(p).chungTuSau(p).join(', ')}.` : 'Xử lý chứng từ đã xuất hàng trước, hoặc lập chứng từ điều chỉnh.'));
    return { ok: ds.every((x) => x.dat), ds };
  }
  function soPhieuMoi(tienTo) {
    const d = new Date(); const goc = `${tienTo}-${d.getFullYear()}${hai(d.getMonth() + 1)}-`;
    const max = doc().phieu.filter((x) => x.ma.startsWith(goc)).reduce((m, x) => Math.max(m, Number(x.ma.slice(goc.length)) || 0), 0);
    return goc + String(max + 1).padStart(3, '0');
  }
  function taoPhieu(o) {
    const p = Object.assign({ mucDich: 'sale', noiDung: '', nguon: '', dich: '', chungTuNguon: '', yeuCauNguon: '', goc: '', dong: [], lichSu: [], duyet: [], lyDo: '', loiGhiSo: [], diTiep: [], giuCho: false, ngayGhiSo: '', ngayLap: bayGio() }, o);
    p.giaTri = o.giaTri != null ? o.giaTri : p.dong.reduce((s, x) => s + Math.abs(x.sl) * x.gia, 0);
    const nhap = laYeuCau(p) ? 'Nháp' : 'Bản nháp';
    if (!o.trangThai) p.trangThai = nhap;
    if (!p.lichSu.length) p.lichSu.push({ luc: p.ngayLap, nguoi: ten(p.nguoiLap), hanhDong: 'Lập phiếu', truoc: '', sau: p.trangThai });
    doc().phieu.unshift(p);
    return p;
  }
  function lapDao(maGoc, maNguoi, lyDo) {
    const g = phieu(maGoc); if (!g) return { ok: false, loi: ['Không tìm thấy phiếu gốc.'] };
    if (!String(lyDo || '').trim()) return { ok: false, loi: ['Nhập lý do đảo.'] };
    const q = kiemQuyen(maNguoi, { thaoTac: 'dao', nghiepVu: NV_CUA_LOAI[g.goc ? loaiGocCua(doc(), g) : g.loai], kho: g.kho });
    if (!q.ok) return { ok: false, loi: q.loi };
    const dk = dieuKienDao(g);
    if (!dk.ok) return { ok: false, loi: dk.ds.filter((x) => !x.dat).map((x) => `${x.noiDung} ${x.cach}`.trim()) };
    const p = taoPhieu({ ma: soPhieuMoi('DAO'), loai: 'dao', goc: g.ma, kho: g.kho, mucDich: g.mucDich, nguoiLap: maNguoi, nguon: g.dich, dich: g.nguon, noiDung: `Đảo phiếu ${g.ma}`, lyDo: lyDo.trim(), dong: g.dong.map((d) => Object.assign({}, d, { huong: -huongDong(g, d), sl: Math.abs(d.sl) })), giaTri: g.giaTri });
    const r = guiDuyet(p.ma, maNguoi);
    if (!r.ok) { doc().phieu.shift(); return r; }
    ghiSu(g, maNguoi, 'Lập chứng từ đảo ' + p.ma, g.trangThai, g.trangThai, lyDo.trim());
    luu();
    return { ok: true, phieu: p };
  }
  function lapDieuChinh(maGoc, maNguoi, chenhLech, lyDo) {
    const g = phieu(maGoc); if (!g) return { ok: false, loi: ['Không tìm thấy phiếu gốc.'] };
    if (g.trangThai !== 'Đã ghi sổ' || laYeuCau(g)) return { ok: false, loi: ['Chỉ điều chỉnh phiếu đã ghi sổ.'] };
    if (riengGoc(g).khongDao) return { ok: false, loi: [riengGoc(g).khongDao] };
    if (g.loai === 'chuyenMucDich') return { ok: false, loi: ['Phiếu chuyển đổi mục đích sai một phần thì lập phiếu chuyển ngược chiều.'] };
    if (g.dot || g.dotGiao) return { ok: false, loi: ['Sai lệch khi giao nhận thì xử lý ở ngoại lệ của đợt giao.'] };
    if (g.goc) return { ok: false, loi: ['Lập chứng từ điều chỉnh từ phiếu gốc ' + g.goc + '.'] };
    if (phieuSua(g.ma, 'dao').some(conHieuLuc)) return { ok: false, loi: ['Phiếu này đã có chứng từ đảo.'] };
    if (!String(lyDo || '').trim()) return { ok: false, loi: ['Nhập lý do điều chỉnh.'] };
    const q = kiemQuyen(maNguoi, { thaoTac: 'dao', nghiepVu: NV_CUA_LOAI[g.loai], kho: g.kho });
    if (!q.ok) return { ok: false, loi: q.loi };
    // chenhLech: số đúng trừ số đã ghi trên phiếu gốc, theo từng dòng
    const dong = []; const loi = [];
    g.dong.forEach((d, i) => {
      const cl = Number(chenhLech[i] || 0); if (!cl) return;
      if (!Number.isInteger(cl)) loi.push(`${d.sku}: số lượng phải là số nguyên.`);
      if (Math.abs(d.sl) + cl < 0) loi.push(`${d.sku}: không giảm quá số trên phiếu gốc.`);
      dong.push(Object.assign({}, d, { sl: cl * (huongDong(g, d) || 1), huong: 0, ma: '', dsMa: null }));
    });
    if (loi.length) return { ok: false, loi };
    if (!dong.length) return { ok: false, loi: ['Nhập số đúng cho ít nhất một dòng khác với phiếu gốc.'] };
    const p = taoPhieu({ ma: soPhieuMoi('DC'), loai: 'dieuChinh', goc: g.ma, kho: g.kho, mucDich: g.mucDich, nguoiLap: maNguoi, nguon: g.nguon, dich: g.dich, noiDung: `Điều chỉnh phiếu ${g.ma}`, lyDo: lyDo.trim(), dong });
    const r = guiDuyet(p.ma, maNguoi);
    if (!r.ok) { doc().phieu.shift(); return r; }
    ghiSu(g, maNguoi, 'Lập chứng từ điều chỉnh ' + p.ma, g.trangThai, g.trangThai, lyDo.trim());
    luu();
    return { ok: true, phieu: p };
  }
  const CACH_SUA = [
    ['Sai cả phiếu, hàng chưa đi tiếp', 'Đảo toàn bộ, rồi lập phiếu đúng'],
    ['Sai một phần', 'Lập chứng từ điều chỉnh cho phần chênh lệch. Phiếu chuyển đổi thì lập phiếu ngược chiều'],
    ['Hàng đã bán, tặng, chuyển hoặc bàn giao tiếp', 'Xử lý chứng từ sau trước, rồi mới đảo'],
    ['Khách trả hàng đã mua', 'Lập phiếu sự cố, không đảo phiếu xuất'],
    ['Sai số khi giao nhận giữa hai kho', 'Xử lý ngoại lệ nhận hàng'],
    ['Tồn lệch, không rõ phiếu nào sai', 'Kiểm kê'],
    ['Quyền lợi số đã cấp sai', 'Thu hồi quyền'],
    ['Đơn giá nhập sai, hàng đã xuất một phần', 'Chuyển Kế toán điều chỉnh giá trị, số lượng không đổi']
  ];
  function lienKet(p) {
    const ra = [];
    if (p.goc) ra.push({ quanHe: 'Phiếu gốc', ma: p.goc, co: !!phieu(p.goc) });
    if (p.saoTu) ra.push({ quanHe: 'Sao chép từ', ma: p.saoTu, co: !!phieu(p.saoTu) });
    doc().phieu.filter((x) => x.saoTu === p.ma).forEach((x) => ra.push({ quanHe: 'Bản sao', ma: x.ma, co: true, trangThai: x.trangThai }));
    phieuSua(p.ma, 'dao').forEach((x) => ra.push({ quanHe: 'Chứng từ đảo', ma: x.ma, co: true, trangThai: x.trangThai }));
    phieuSua(p.ma, 'dieuChinh').forEach((x) => ra.push({ quanHe: 'Chứng từ điều chỉnh', ma: x.ma, co: true, trangThai: x.trangThai }));
    if (p.yeuCauNguon) ra.push({ quanHe: 'Yêu cầu nguồn', ma: p.yeuCauNguon, co: !!phieu(p.yeuCauNguon) });
    if (p.chungTuNguon) ra.push({ quanHe: 'Chứng từ nguồn', ma: p.chungTuNguon, co: !!phieu(p.chungTuNguon) });
    doc().phieu.filter((x) => x.yeuCauNguon === p.ma || x.chungTuNguon === p.ma).forEach((x) => ra.push({ quanHe: 'Phiếu lập từ phiếu này', ma: x.ma, co: true, trangThai: x.trangThai }));
    return ra;
  }
  function gioCho(p) { return p.guiLuc ? Math.max(0, (Date.now() - new Date(p.guiLuc).getTime()) / 3600000) : 0; }
  const quaHan = (p) => !!buocDuyet(p) && !!p.chinhSach && gioCho(p) > p.chinhSach.han * 24;

  // ---------- SKU ----------
  function skuGanGiong(tenMoi, boQua) {
    const tu = boDau(tenMoi).split(/[^a-z0-9]+/).filter((x) => x.length > 1);
    if (!tu.length) return [];
    return doc().skus.filter((s) => s.sku !== boQua).map((s) => {
      const co = boDau(`${s.name} ${s.model}`).split(/[^a-z0-9]+/);
      return { s, diem: tu.filter((t) => co.some((c) => c === t || (t.length > 2 && c.startsWith(t)))).length / tu.length };
    }).filter((x) => x.diem >= 0.6).sort((a, b) => b.diem - a.diem).slice(0, 4).map((x) => x.s);
  }
  function maSkuMoi() {
    let i = doc().skus.length + 1; let m;
    do { m = 'SP-' + String(i++).padStart(4, '0'); } while (sku(m));
    return m;
  }
  function luuSku(o, maNguoi, laMoi) {
    const st = doc(); const loi = [];
    o.sku = String(o.sku || '').trim().toUpperCase(); o.name = String(o.name || '').trim();
    if (!o.sku) loi.push('Nhập mã SKU.');
    if (!o.name) loi.push('Nhập tên hàng.');
    if (!o.group) loi.push('Chọn nhóm hàng.');
    if (!o.uom) loi.push('Chọn đơn vị tính.');
    if (!BAN_CHAT.includes(o.banChat)) loi.push('Chọn bản chất.');
    if (!THEO_DOI.includes(o.method)) loi.push('Chọn cách theo dõi.');
    if (o.banChat === 'Phần mềm' && o.method !== 'Theo quyền lợi số') loi.push('Hàng phần mềm theo dõi theo quyền lợi số.');
    if (o.banChat === 'Vật lý' && o.method === 'Theo quyền lợi số') loi.push('Hàng vật lý theo dõi theo số lượng hoặc từng chiếc.');
    if (laMoi && sku(o.sku)) loi.push(`Mã ${o.sku} đã có.`);
    (o.crm || []).forEach((c) => { const khac = st.skus.find((s) => s.sku !== o.sku && (s.crm || []).includes(c)); if (khac) loi.push(`Sản phẩm CRM ${c} đang liên kết với ${khac.sku}. Bỏ liên kết ở đó trước.`); });
    const cu = sku(o.sku);
    if (cu && !laMoi && cu.coGiaoDich && (cu.banChat !== o.banChat || cu.method !== o.method || cu.uom !== o.uom)) loi.push('SKU đã có giao dịch nên không đổi bản chất, cách theo dõi và đơn vị tính. Cần đổi thì tạo SKU mới và ngừng dùng SKU này.');
    if (loi.length) return { ok: false, loi };
    const gon = (s) => `${s.name}. ${s.group}, ${s.uom}, ${s.banChat}, ${chuan(s.method)}. Model: ${s.model || '-'}. CRM: ${(s.crm || []).join(', ') || '-'}`;
    if (laMoi) {
      const moi = Object.assign({ coGiaoDich: false, status: 'Đang dùng', needSerial: false, warranty: 0, model: '', ncc: '', crm: [] }, o);
      st.skus.unshift(moi);
      ghiNhatKy(maNguoi, moi.status === 'Chưa hiệu lực' ? 'Tạo nhanh SKU trong phiếu nhập' : 'Tạo SKU', o.sku, '', gon(moi));
      luu();
      return { ok: true, sku: moi };
    }
    const truoc = gon(cu); Object.assign(cu, o);
    ghiNhatKy(maNguoi, 'Sửa SKU', o.sku, truoc, gon(cu)); luu();
    return { ok: true, sku: cu };
  }
  function vuongNgungSku(ma) {
    const loi = [];
    doc().ton.filter((t) => t.sku === ma && t.ton > 0).forEach((t) => loi.push(`${tenKho(t.kho)} còn ${so(t.ton)} (${chuan(MUC_DICH[t.mucDich])}).`));
    const mo = doc().phieu.filter((p) => phieuDangMo(p) && p.dong.some((d) => d.sku === ma));
    if (mo.length) loi.push(`Còn chứng từ mở: ${mo.map((p) => p.ma).join(', ')}.`);
    return loi;
  }
  const phieuDangMo = (p) => !['Đã ghi sổ', 'Đã hủy', 'Hoàn tất'].includes(p.trangThai);
  function doiTrangThaiSku(ma, sau, maNguoi, lyDo) {
    const s = sku(ma); if (!s) return { ok: false, loi: ['Không tìm thấy SKU.'] };
    if (sau === 'Ngừng dùng') { const v = vuongNgungSku(ma); if (v.length) return { ok: false, loi: v }; }
    const truoc = s.status; s.status = sau;
    ghiNhatKy(maNguoi, sau === 'Ngừng dùng' ? 'Ngừng dùng SKU' : 'Mở lại SKU', ma, truoc, sau + (lyDo ? `. ${lyDo}` : ''));
    luu();
    return { ok: true };
  }

  // Danh mục phụ: nhomHang, donViTinh, nhaCungCap
  const TRUONG_DM = { nhomHang: 'group', donViTinh: 'uom', nhaCungCap: 'ncc' };
  const TEN_DM = { nhomHang: 'nhóm hàng', donViTinh: 'đơn vị tính', nhaCungCap: 'nhà cung cấp' };
  const dangDungDm = (loai, tenDm) => doc().skus.filter((s) => s[TRUONG_DM[loai]] === tenDm).length + (loai === 'nhaCungCap' ? doc().phieu.filter((p) => p.nguon === tenDm).length : 0);
  function luuDanhMuc(loai, tenCu, tenMoi, maNguoi) {
    const ds = doc()[loai]; tenMoi = String(tenMoi || '').trim();
    if (!tenMoi) return { ok: false, loi: 'Nhập tên.' };
    if (ds.some((x) => chuan(x.ten) === chuan(tenMoi) && x.ten !== tenCu)) return { ok: false, loi: `${tenMoi} đã có.` };
    if (tenCu) {
      ds.find((x) => x.ten === tenCu).ten = tenMoi;
      doc().skus.forEach((s) => { if (s[TRUONG_DM[loai]] === tenCu) s[TRUONG_DM[loai]] = tenMoi; });
      ghiNhatKy(maNguoi, 'Sửa ' + TEN_DM[loai], tenMoi, tenCu, tenMoi);
    } else { ds.push(dm(tenMoi)); ghiNhatKy(maNguoi, 'Thêm ' + TEN_DM[loai], tenMoi, '', 'Đang dùng'); }
    luu();
    return { ok: true };
  }
  function doiTrangThaiDm(loai, tenDm, sau, maNguoi) {
    const x = doc()[loai].find((y) => y.ten === tenDm); if (!x) return;
    ghiNhatKy(maNguoi, `${sau === 'Ngừng dùng' ? 'Ngừng dùng' : 'Mở lại'} ${TEN_DM[loai]}`, tenDm, x.trangThai, sau);
    x.trangThai = sau; luu();
  }
  function xoaDanhMuc(loai, tenDm, maNguoi) {
    const n = dangDungDm(loai, tenDm);
    if (n) return { ok: false, loi: `${tenDm} đang được ${n} SKU hoặc phiếu dùng nên chỉ ngừng dùng, không xóa.` };
    doc()[loai] = doc()[loai].filter((x) => x.ten !== tenDm);
    ghiNhatKy(maNguoi, 'Xóa ' + TEN_DM[loai], tenDm, 'Chưa dùng ở đâu', 'Đã xóa'); luu();
    return { ok: true };
  }

  // ---------- Kho và đại lý ----------
  // Công ty chỉ có một kho tổng cấp 0, khai báo sẵn: chỉ sửa được tên
  // CRM báo kích hoạt đại lý. Gọi lại cùng đại lý thì trả kho cũ, không tạo thêm.
  function kichHoatDaiLy(maDl) {
    const d = doc().daiLy.find((x) => x.ma === maDl); if (!d) return { ok: false, loi: 'Không tìm thấy đại lý.' };
    if (d.cap !== 1) { d.trangThai = 'Đang hoạt động'; luu(); return { ok: false, loi: `${d.ten} là đại lý cấp ${d.cap}, không được tạo kho. Hàng đi theo kho của đại lý cấp 1 chủ quản.` }; }
    const co = doc().khos.find((k) => k.daiLy === maDl);
    d.trangThai = 'Đang hoạt động';
    if (co) { if (co.trangThai === 'Ngừng dùng') { co.trangThai = 'Đang dùng'; ghiNhatKy('', 'Mở lại kho cấp 1', co.ma, 'Ngừng dùng', 'Đang dùng'); } luu(); return { ok: true, kho: co, daCo: true }; }
    const k = { ma: 'WH-C1-' + maDl.replace(/^DL-/, ''), ten: 'Kho cấp 1 - ' + d.ten, cap: 1, donVi: d.ten, daiLy: maDl, trangThai: 'Đang dùng' };
    doc().khos.push(k); doc().quyenKhoCap1[k.ma] = { gift: false, internal: false, chuyenMucDich: false };
    doc().nhatKy.unshift({ luc: bayGio(), nguoi: 'Hệ thống Kho', viec: 'Tự tạo kho cấp 1', doiTuong: k.ma, truoc: '', sau: k.ten });
    luu();
    return { ok: true, kho: k };
  }
  function vuongDoiCap(maDl) {
    const k = doc().khos.find((x) => x.daiLy === maDl && x.trangThai === 'Đang dùng'); if (!k) return [];
    const loi = [];
    const t = doc().ton.filter((x) => x.kho === k.ma && x.ton > 0);
    if (t.length) loi.push(`Còn tồn: ${t.map((x) => `${x.sku} ${so(x.ton)}`).join(', ')}. Trả về kho cấp 0 trước.`);
    const vc = doc().maVach.filter((m) => m.trangThai === 'Đang vận chuyển' && (m.kho === k.ma || (m.nguoiGiu || '').includes(k.donVi)));
    if (vc.length) loi.push(`Còn ${vc.length} mã đang vận chuyển. Nhận hàng hoặc xử lý ngoại lệ trước.`);
    const mo = doc().phieu.filter((p) => phieuDangMo(p) && (p.kho === k.ma || p.dich === k.donVi || p.nguon === k.donVi));
    if (mo.length) loi.push(`Còn chứng từ mở: ${mo.map((p) => p.ma).join(', ')}.`);
    return loi;
  }
  function doiCapDaiLy(maDl, capMoi) {
    const d = doc().daiLy.find((x) => x.ma === maDl); if (!d) return { ok: false, loi: ['Không tìm thấy đại lý.'] };
    if (d.cap === 1 && capMoi !== 1) {
      const v = vuongDoiCap(maDl); if (v.length) return { ok: false, loi: v };
      const k = doc().khos.find((x) => x.daiLy === maDl); if (k) { k.trangThai = 'Ngừng dùng'; }
    }
    doc().nhatKy.unshift({ luc: bayGio(), nguoi: 'CRM', viec: 'Đổi cấp đại lý', doiTuong: d.ten, truoc: 'Cấp ' + d.cap, sau: 'Cấp ' + capMoi });
    d.cap = capMoi; luu();
    return { ok: true };
  }

  // ---------- Mã vạch Code 128 (bộ B) ----------
  const C128 = '212222,222122,222221,121223,121322,131222,122213,122312,132212,221213,221312,231212,112232,122132,122231,113222,123122,123221,223211,221132,221231,213212,223112,312131,311222,321122,321221,312212,322112,322211,212123,212321,232121,111323,131123,131321,112313,132113,132311,211313,231113,231311,112133,112331,132131,113123,113321,133121,313121,211331,231131,213113,213311,213131,311123,311321,331121,312113,312311,332111,314111,221411,431111,111224,111422,121124,121421,141122,141221,112214,112412,122114,122411,142112,142211,241211,221114,413111,241112,134111,111242,121142,121241,114212,124112,124211,411212,421112,421211,212141,214121,412121,111143,111341,131141,114113,114311,411113,411311,113141,114131,311141,411131,211412,211214,211232,2331112'.split(',');
  function vachCode128(ma) {
    const gt = String(ma).split('').map((c) => c.charCodeAt(0) - 32);
    if (gt.some((x) => x < 0 || x > 94)) return null;
    const kiem = gt.reduce((t, x, i) => t + x * (i + 1), 104) % 103;
    return [104].concat(gt, [kiem, 106]).map((x) => C128[x]).join('').split('').map(Number);
  }
  function svgCode128(ma, cao) {
    const v = vachCode128(ma); if (!v) return '';
    let x = 10; let ra = '';
    v.forEach((w, i) => { if (i % 2 === 0) ra += `<rect x="${x}" y="0" width="${w}" height="40"/>`; x += w; });
    return `<svg viewBox="0 0 ${x + 10} 40" preserveAspectRatio="none" width="100%" height="${cao || 40}" fill="#0F172A" shape-rendering="crispEdges" role="img" aria-label="Mã vạch ${String(ma).replace(/[<>&"]/g, '')}">${ra}</svg>`;
  }
  // Vạch nhỏ nhất 0,25 mm, chừa lề trắng 10 vạch mỗi bên
  const rongToiThieu = (ma) => { const v = vachCode128(ma); return v ? Math.ceil((v.reduce((a, b) => a + b, 0) + 20) * 0.25) : 0; };

  // ---------- Mã và tem ----------
  // Serial của mã đã hủy được dùng lại, nên ưu tiên mã còn hiệu lực
  const timMa = (ma) => { const q = chuan(ma); if (!q) return null; const ds = doc().maVach.filter((m) => chuan(m.ma) === q || (m.serial && chuan(m.serial) === q)); return ds.find((m) => m.hieuLuc !== 'Đã hủy') || ds[0] || null; };
  function sinhMa(loai, maSku, soLuong, them) {
    const c = doc().cauHinhMa[loai]; const ra = [];
    while (ra.length < soLuong) {
      const ma = c.tienTo + String(c.tiep++).padStart(c.chuSo, '0');
      if (timMa(ma)) continue;
      const m = mv(ma, loai, maSku, them); doc().maVach.push(m); ra.push(m);
    }
    luu();
    return ra;
  }
  // Hàng theo số lượng vẫn quản từng chiếc được khi là tài sản nội bộ (xem kho_tai_san.js)
  const rieng1 = (maSku, md) => md === 'internal' && (((doc().nx || {}).taiSan || {}).cachQl || {})[maSku] === 'rieng';
  const loaiMaCua = (maSku, md) => { const s = sku(maSku); if (s && rieng1(maSku, md)) return 'UNT'; return !s ? 'PRD' : s.method === 'Theo từng chiếc' ? 'UNT' : s.method === 'Theo quyền lợi số' ? 'ENT' : 'PRD'; };
  // Nhận dạng mã nhà sản xuất: EAN-13 và UPC-A kiểm tra số cuối; còn lại coi là Code 128
  function loaiMaNsx(ma) {
    const x = String(ma || '').trim();
    if (/^\d{12,13}$/.test(x)) {
      const s = x.padStart(13, '0').split('').map(Number);
      const tong = s.slice(0, 12).reduce((t, n, i) => t + n * (i % 2 ? 3 : 1), 0);
      const dung = (10 - (tong % 10)) % 10 === s[12];
      return dung ? { ok: true, kieu: x.length === 13 ? 'EAN-13' : 'UPC-A' } : { ok: false, loi: `${x} sai số kiểm tra, quét lại mã.` };
    }
    if (/^[\x20-\x7E]{4,48}$/.test(x)) return { ok: true, kieu: 'Code 128' };
    return { ok: false, loi: 'Mã phải từ 4 đến 48 ký tự, không dấu.' };
  }
  function ganMaNsx(maSku, ma, maNguoi) {
    const k = loaiMaNsx(ma); if (!k.ok) return k;
    const co = timMa(ma);
    if (co) return { ok: false, loi: `Mã ${ma} đã thuộc ${co.sku} (${chuan(co.hieuLuc)}). Một mã chỉ dùng cho một SKU và không cấp lại.` };
    const laChiec = loaiMaCua(maSku) === 'UNT' && k.kieu === 'Code 128';
    const m = mv(String(ma).trim(), laChiec ? 'UNT' : 'PRD', maSku, { nguon: 'Nhà sản xuất', trangThai: laChiec ? 'Chưa nhập kho' : '' });
    doc().maVach.push(m); ghiNhatKy(maNguoi, 'Gắn mã nhà sản xuất', maSku, '', `${m.ma} (${k.kieu})`); luu();
    return { ok: true, ma: m, kieu: k.kieu };
  }
  function goMa(ma, maNguoi) {
    const m = timMa(ma); if (!m) return { ok: false, loi: 'Không tìm thấy mã.' };
    const s = sku(m.sku); const daDung = m.soLanIn > 0 || (s && s.coGiaoDich);
    const truoc = m.hieuLuc;
    if (daDung) { m.hieuLuc = 'Ngừng dùng'; ghiNhatKy(maNguoi, 'Ngừng dùng mã', m.ma, truoc, 'Ngừng dùng'); luu(); return { ok: true, kieu: 'ngung' }; }
    if (m.nguon === 'Nhà sản xuất') { doc().maVach = doc().maVach.filter((x) => x !== m); ghiNhatKy(maNguoi, 'Gỡ mã gắn nhầm', m.ma, m.sku, 'Đã gỡ'); luu(); return { ok: true, kieu: 'go' }; }
    m.hieuLuc = 'Đã hủy'; ghiNhatKy(maNguoi, 'Hủy mã', m.ma, truoc, 'Đã hủy'); luu();
    return { ok: true, kieu: 'huy' };
  }
  function luuCauHinhMa(loai, tienTo, chuSo, maNguoi) {
    const c = doc().cauHinhMa[loai]; tienTo = String(tienTo || '').trim().toUpperCase(); chuSo = Number(chuSo);
    if (!/^[A-Z]{2,5}$/.test(tienTo)) return { ok: false, loi: 'Tiền tố gồm 2 đến 5 chữ cái không dấu.' };
    if (!(chuSo >= 6 && chuSo <= 12) || !Number.isInteger(chuSo)) return { ok: false, loi: 'Số chữ số từ 6 đến 12.' };
    if (Object.keys(doc().cauHinhMa).some((k) => k !== loai && doc().cauHinhMa[k].tienTo === tienTo)) return { ok: false, loi: `Tiền tố ${tienTo} đang dùng cho loại mã khác.` };
    ghiNhatKy(maNguoi, 'Đổi mẫu mã', c.ten, `${c.tienTo} + ${c.chuSo} chữ số`, `${tienTo} + ${chuSo} chữ số`);
    c.tienTo = tienTo; c.chuSo = chuSo; luu();
    return { ok: true };
  }
  const mauMa = (loai) => { const c = doc().cauHinhMa[loai]; return c.tienTo + String(c.tiep).padStart(c.chuSo, '0'); };
  function luuMauTem(o, maNguoi) {
    const m = doc().mauTem.find((x) => x.id === o.id); if (!m) return { ok: false, loi: 'Không tìm thấy mẫu tem.' };
    const rongMin = Math.max(...Object.keys(doc().cauHinhMa).map((k) => rongToiThieu(mauMa(k))));
    if (!(o.rong >= rongMin) || !(o.cao >= 20)) return { ok: false, loi: `Khổ nhỏ nhất để mã quét được là ${rongMin} x 20 mm.` };
    if (m.kieu === 'a4' && (o.rong * o.cot > 210 || o.cao * o.hang > 297)) return { ok: false, loi: `${o.cot} cột x ${o.hang} hàng khổ ${o.rong} x ${o.cao} mm vượt trang A4 (210 x 297 mm).` };
    const gon = (x) => `${x.rong} x ${x.cao} mm${x.kieu === 'a4' ? `, ${x.cot} x ${x.hang} tem mỗi trang` : ''}, ${x.hienTen ? 'có' : 'không'} tên SKU`;
    const truoc = gon(m); Object.assign(m, o);
    ghiNhatKy(maNguoi, 'Đổi mẫu tem', m.ten, truoc, gon(m)); luu();
    return { ok: true };
  }
  function inTem(dsMa, soBan, idMau, lyDo, maNguoi) {
    const loi = []; const ds = dsMa.map(timMa).filter(Boolean);
    if (!ds.length) return { ok: false, loi: ['Chọn mã cần in.'] };
    if (!Number.isInteger(soBan) || soBan < 1 || soBan > 100) return { ok: false, loi: ['Số bản từ 1 đến 100.'] };
    ds.filter((m) => m.hieuLuc !== 'Đang hiệu lực').forEach((m) => loi.push(`${m.ma}: ${chuan(m.hieuLuc)}, không in được.`));
    const inDuoc = ds.filter((m) => m.hieuLuc === 'Đang hiệu lực');
    if (!inDuoc.length) return { ok: false, loi };
    if (inDuoc.some((m) => m.soLanIn > 0) && !LY_DO_IN_LAI.includes(lyDo)) return { ok: false, loi: ['Có mã đã in. Chọn lý do in lại.'] };
    const mau = doc().mauTem.find((x) => x.id === idMau) || doc().mauTem[0];
    const vuot = inDuoc.filter((m) => rongToiThieu(m.ma) > mau.rong);
    if (vuot.length) return { ok: false, loi: vuot.map((m) => `${m.ma} không vừa tem ${mau.rong} mm, cần tem rộng từ ${rongToiThieu(m.ma)} mm.`) };
    inDuoc.forEach((m) => { doc().lichSuIn.unshift({ ma: m.ma, soBan, mau: mau.ten, nguoi: ten(maNguoi), luc: bayGio(), lyDo: m.soLanIn > 0 ? lyDo : '' }); m.soLanIn += 1; });
    luu();
    return { ok: true, daIn: inDuoc.length, boQua: loi };
  }

  // ---------- Quét mã trong chứng từ ----------
  // ctx: { nguoi, nghiepVu, thaoTac, kho, phieu, dong: [{ sku, mucDich, can, quet: [] }], trangThaiDuoc, nguoiGiu, moiDong }
  function quetMa(maNhap, ctx, nhapTay) {
    const ma = String(maNhap || '').trim();
    const kq = { luc: bayGio(), ma, nhapTay: !!nhapTay, ok: false, dieuKien: [], thongBao: '' };
    if (!ma) { kq.thongBao = 'Chưa có mã.'; return kq; }
    const m = timMa(ma);
    if (!m) {
      kq.chuaCo = true; kq.thongBao = `Mã ${ma} chưa có trong hệ thống.`;
      kq.duocDangKy = kiemQuyen(ctx.nguoi, { thaoTac: 'lap', nghiepVu: 'maTem' }).ok || kiemQuyen(ctx.nguoi, { thaoTac: 'cauHinh', nghiepVu: 'danhMuc' }).ok;
      return kq;
    }
    kq.ma = m.ma; kq.sku = m.sku; const s = sku(m.sku); kq.tenHang = s ? s.name : '';
    const laChiec = m.loai !== 'PRD';
    const dungSku = ctx.dong.filter((d) => d.sku === m.sku);
    const conThieu = (d) => d.quet.length < d.can;
    const khop = (d) => !laChiec || (d.mucDich === m.mucDich && (!d.chu || d.chu === chuCua(m)));
    const dong = dungSku.find((d) => khop(d) && conThieu(d)) || dungSku.find(khop) || dungSku[0] || null;
    const canMd = dong ? dong.mucDich : (ctx.dong[0] || {}).mucDich;
    const them = (tenDk, dat, noiDung) => kq.dieuKien.push({ ten: tenDk, dat, noiDung });

    const q = kiemQuyen(ctx.nguoi, { thaoTac: ctx.thaoTac || 'xacNhan', nghiepVu: ctx.nghiepVu, kho: ctx.kho, mucDich: canMd, quaCongTy: ctx.nghiepVu === 'qua' && ctx.dong.every((d) => chuCua(d) === CONG_TY) });
    them('Quyền', q.ok, q.ok ? 'Được làm nghiệp vụ này tại kho này' : q.loi.join(' '));
    const skuDung = !!s && s.status === 'Đang dùng' && !!dungSku.length;
    them('SKU', skuDung, skuDung ? 'Đúng dòng hàng của phiếu' : (s && s.status !== 'Đang dùng') ? `${m.sku} đang ở trạng thái ${chuan(s.status)}.` : `Mã này là ${kq.tenHang || m.sku}, phiếu đang cần ${ctx.dong.map((d) => (sku(d.sku) || {}).name || d.sku).join(', ')}.`);
    if (laChiec) {
      const dMd = m.mucDich === canMd;
      them('Mục đích', dMd, dMd ? `Thuộc ${chuan(MUC_DICH[canMd])}` : `Hàng thuộc ${chuan(MUC_DICH[m.mucDich]) || 'mục đích khác'}, phiếu cần ${chuan(MUC_DICH[canMd])}. Cần chuyển mục đích trước.`);
      const dKho = m.kho === ctx.kho;
      them('Kho', dKho, dKho ? 'Đang ở kho của phiếu' : `Hàng đang ở ${tenKho(m.kho)}.`);
      if (ctx.chiMa) { const co = ctx.chiMa.includes(m.ma); them('Đợt giao', co, co ? 'Có trên phiếu xuất của đợt' : 'Không còn chờ nhận ở đợt này. Hàng lạ thì ghi vào phần hàng không có trong đợt.'); }
      if (dong && dong.chu) them('Chủ sở hữu', dong.chu === chuCua(m), dong.chu === chuCua(m) ? `Hàng của ${dong.chu}` : `Hàng của ${chuCua(m)}, dòng này cần hàng của ${dong.chu}.`);
    } else {
      const tonSku = doc().ton.filter((t) => t.sku === m.sku && t.kho === ctx.kho && t.ton > 0);
      const dMd = ctx.boQuaTon || tonSku.some((t) => t.mucDich === canMd);
      them('Mục đích', dMd, dMd ? `Có tồn ${chuan(MUC_DICH[canMd])}` : `${tenKho(ctx.kho)} không có tồn ${chuan(MUC_DICH[canMd])} của mặt hàng này.`);
      const dKho = ctx.boQuaTon || tonSku.length > 0;
      them('Kho', dKho, dKho ? 'Có hàng tại kho của phiếu' : `${tenKho(ctx.kho)} không còn mặt hàng này.`);
    }
    const loiTt = [];
    if (m.hieuLuc !== 'Đang hiệu lực') loiTt.push(`Mã ${chuan(m.hieuLuc)}.`);
    if (laChiec && !(ctx.trangThaiDuoc || ['Trong kho']).includes(m.trangThai)) loiTt.push(`Hàng đang ở trạng thái ${chuan(m.trangThai)}.`);
    if (laChiec && m.giuCho && m.giuCho !== ctx.phieu) loiTt.push(`Hàng đang giữ cho ${m.giuCho}.`);
    them('Trạng thái', !loiTt.length, loiTt.length ? loiTt.join(' ') : 'Dùng được');
    if (ctx.nguoiGiu) them('Người giữ', m.nguoiGiu === ctx.nguoiGiu, m.nguoiGiu === ctx.nguoiGiu ? 'Đúng người đang giữ' : `Người đang giữ theo hồ sơ là ${m.nguoiGiu || 'chưa có'}.`);

    if (laChiec && ctx.dong.some((d) => d.quet.some((x) => (x.ma || x) === m.ma))) { kq.lap = true; kq.thongBao = `Mã ${m.ma} đã quét trong phiếu này, không cộng thêm.`; return kq; }
    if (kq.dieuKien.some((x) => !x.dat)) { kq.thongBao = `Mã ${m.ma} chưa đạt ${kq.dieuKien.filter((x) => !x.dat).length} điều kiện.`; return kq; }
    if (dong && !conThieu(dong) && !ctx.khongGioiHan) { kq.du = true; kq.thongBao = `${dong.sku} đã quét đủ ${so(dong.can)}.`; return kq; }
    kq.ok = true; kq.dong = ctx.dong.indexOf(dong);
    kq.thongBao = laChiec ? `Đã nhận ${m.ma}.` : `Đã nhận ${m.ma}, cộng 1 thành ${so(dong.quet.length + 1)}.`;
    return kq;
  }
  // Mã đúng tiếp theo cho dòng hàng, dùng cho nút quét mẫu. Thiếu mã mẫu thì sinh thêm.
  function maDungTiep(ctx, i) {
    const d = ctx.dong[i]; const loai = loaiMaCua(d.sku, d.mucDich);
    if (loai === 'PRD') { const m = doc().maVach.find((x) => x.sku === d.sku && x.loai === 'PRD' && x.hieuLuc === 'Đang hiệu lực'); return m ? m.ma : sinhMa('PRD', d.sku, 1)[0].ma; }
    const daCo = new Set(ctx.dong.flatMap((x) => x.quet.map((y) => y.ma || y)));
    const m = doc().maVach.find((x) => x.sku === d.sku && x.loai === loai && x.kho === ctx.kho && x.mucDich === d.mucDich && (!d.chu || chuCua(x) === d.chu) && x.hieuLuc === 'Đang hiệu lực' && (ctx.trangThaiDuoc || ['Trong kho']).includes(x.trangThai) && (!ctx.chiMa || ctx.chiMa.includes(x.ma)) && (!x.giuCho || x.giuCho === ctx.phieu) && !daCo.has(x.ma));
    return m ? m.ma : sinhMa(loai, d.sku, 1, { kho: ctx.kho, mucDich: d.mucDich, chu: d.chu || CONG_TY, trangThai: (ctx.trangThaiDuoc || ['Trong kho'])[0] })[0].ma;
  }
  // Mã mẫu hiển thị theo dải của từng SKU, dùng cho dữ liệu cũ chưa gắn vào kho mã chung
  const DAI_MA = { 'SP-TOK64': 1000, 'SP-TOK32': 2000, 'SP-TOK16': 3000, 'SP-LAP01': 5000, 'SP-MON24': 6000 };
  function dayMaMau(maSku, tu, n) {
    if (loaiMaCua(maSku) === 'PRD') { const m = doc().maVach.find((x) => x.sku === maSku && x.loai === 'PRD'); return m ? m.ma : '-'; }
    const goc = (DAI_MA[maSku] || 9000) + tu; const viet = (x) => 'UNT' + String(x).padStart(8, '0');
    return n > 1 ? `${viet(goc)} đến ${viet(goc + n - 1)}` : viet(goc);
  }
  function capNhatMa(dsMa, them) { dsMa.forEach((x) => { const m = timMa(x.ma || x); if (m && m.loai !== 'PRD') Object.assign(m, them); }); luu(); }

  global.KhoChung = {
    anGiaVoi, cheTien, xemTongDuoc, soTienGiu, xemGiaVon, thayTong,
    nguoiDuyetThay, laNguoiDuyet, tenCapDuyet, doiNguoiDuyet, duocDuyetNhieu, duyetNhieu, CACH_SUA,
    KEY, KHO0, KHO_MB, MUC_DICH, NGUONG_GOC, TT_PHIEU, TT_YEU_CAU, LY_DO_IN_LAI, BAN_CHAT, THEO_DOI, CACH_DUYET, LOAI_PHIEU, THAO_TAC, NGHIEP_VU, NV_CUA_LOAI, BO_QUYEN, TEN_DM,
    doc, luu, datLai, so, tien, ngayGio, chuan, boDau,
    nguoi, ten, kho, tenKho, sku, phieu, tenLoai, laYeuCau, ghiNhatKy, chiNoiBo, laNoiBo,
    kiemQuyen, luuNguoiDung, batQuyenKho,
    luuCauHinhDuyet, guiDuyet, buocDuyet, nguoiDuyetHienTai, duocDuyet, duyetPhieu, tuChoi, moLai, ghiSo, kiemTraGhiSo,
    congNgayLv, coTheHuy, duocHuy, huy, dieuKienDao, lapDao, lapDieuChinh, lienKet, phieuSua, taoPhieu, gioCho, quaHan, huongDong, riengGoc, laCachLy: (t) => CACH_LY.includes(t),
    skuGanGiong, maSkuMoi, luuSku, vuongNgungSku, doiTrangThaiSku, dangDungDm, luuDanhMuc, doiTrangThaiDm, xoaDanhMuc,
    kichHoatDaiLy, vuongDoiCap, doiCapDaiLy,
    svgCode128, vachCode128, rongToiThieu, timMa, sinhMa, loaiMaCua, loaiMaNsx, ganMaNsx, goMa, luuCauHinhMa, mauMa, luuMauTem, inTem, quetMa, maDungTiep, dayMaMau, capNhatMa,
    CONG_TY, chuCua, dongTon, khaDung, tacDong, maCuaDong, laPhanMem, nghe, ghiSoNgay, ghiSu, soPhieuMoi, lapChinhSach, cauHinhCho, rieng, datRieng,
    saoChep, laQuaCongTy
  };
})(typeof window !== 'undefined' ? window : globalThis);
