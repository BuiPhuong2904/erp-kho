/* =====================================================================
   ERP CORE — SHARED STATE (OFFLINE WIREFRAME SYNC)
   Phiên bản: v1 · Đồng bộ WF-06, đề xuất REVERSAL & Reset mock
   ===================================================================== */
(function (global) {
  'use strict';

  const STORAGE_KEY = 'ERP_CORE_WIREFRAME_SHARED_V1';
  const listeners = new Set();
  let memoryFallback = null;

  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function createDefaultState() {
    return {
      version: 1,
      updatedAt: new Date().toISOString(),
      wf06: {
        'YC-202612-014': {
          status: 'IN_TRANSIT',
          exStatus: '-',
          issueDoc: 'IS-202612-041',
          issuedQty: 60,
          goodRecvQty: 0,
          dmgQty: 0,
          missQty: 0
        },
        'YC-202612-015': {
          status: 'EXCEPTION_HOLD',
          exStatus: 'OPEN',
          issueDoc: 'IS-202612-039',
          issuedQty: 50,
          goodRecvQty: 45,
          dmgQty: 2,
          missQty: 3
        },
        'YC-202612-010': {
          status: 'EXCEPTION_HOLD',
          exStatus: 'OPEN',
          issueDoc: 'IS-202612-028',
          issuedQty: 30,
          goodRecvQty: 25,
          dmgQty: 2,
          missQty: 3
        }
      },
      reversalProposals: [
        {
          id: 'REV-PROP-001',
          refDoc: 'EXP-MB-044',
          warehouse: 'WH-C1-MB01',
          reason: 'Sai số lượng xuất trên chứng từ gốc (mẫu)',
          status: 'SUBMITTED',
          createdAt: '20/12/2026 09:00'
        }
      ]
    };
  }

  function readStorage() {
    try {
      const raw = global.localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return null;
      return parsed;
    } catch (_err) {
      return memoryFallback;
    }
  }

  function writeStorage(nextState) {
    const normalized = {
      version: 1,
      updatedAt: new Date().toISOString(),
      wf06: Object.assign({}, createDefaultState().wf06, nextState && nextState.wf06 ? nextState.wf06 : {}),
      reversalProposals: Array.isArray(nextState && nextState.reversalProposals)
        ? nextState.reversalProposals
        : []
    };
    memoryFallback = deepClone(normalized);
    try {
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
    } catch (_err) {
      // Bỏ qua nếu trình duyệt chặn localStorage ở chế độ riêng tư / file://
    }
    return normalized;
  }

  function getSharedState() {
    const current = readStorage();
    if (current) return deepClone(current);
    const seeded = writeStorage(createDefaultState());
    return deepClone(seeded);
  }

  function updateWf06Status(reqId, patch) {
    if (!reqId) return getSharedState();
    const cur = getSharedState();
    cur.wf06[reqId] = Object.assign({}, cur.wf06[reqId] || {}, patch || {});
    const saved = writeStorage(cur);
    notifyListeners('wf06', saved);
    return deepClone(saved);
  }

  function addReversalProposal(proposal) {
    const cur = getSharedState();
    const item = Object.assign(
      {
        id: 'REV-PROP-' + Math.random().toString(36).slice(2, 6).toUpperCase(),
        refDoc: '-',
        warehouse: 'WH-C1-MB01',
        reason: '',
        status: 'SUBMITTED',
        createdAt: new Date().toLocaleString('vi-VN')
      },
      proposal || {}
    );
    cur.reversalProposals.unshift(item);
    const saved = writeStorage(cur);
    notifyListeners('reversal', saved);
    return deepClone(item);
  }

  function resetMockState() {
    const fresh = createDefaultState();
    try {
      global.localStorage.removeItem(STORAGE_KEY);
    } catch (_err) {
      // Bỏ qua nếu bị chặn
    }
    const saved = writeStorage(fresh);
    notifyListeners('reset', saved);
    return deepClone(saved);
  }

  function onSharedStateChange(callback) {
    if (typeof callback !== 'function') return function () {};
    listeners.add(callback);
    return function () {
      listeners.delete(callback);
    };
  }

  function notifyListeners(reason, snapshot) {
    const payload = deepClone(snapshot);
    listeners.forEach(function (cb) {
      try {
        cb(payload, reason);
      } catch (_err) {
        // Không để lỗi 1 listener làm hỏng các tab khác
      }
    });
  }

  if (typeof global.addEventListener === 'function') {
    global.addEventListener('storage', function (event) {
      if (event.key !== STORAGE_KEY) return;
      const next = readStorage() || createDefaultState();
      memoryFallback = deepClone(next);
      notifyListeners('storage', next);
    });
  }

  // Khởi tạo sẵn key nếu chưa có
  if (!readStorage()) {
    writeStorage(createDefaultState());
  }

  global.ErpSharedState = {
    key: STORAGE_KEY,
    getState: getSharedState,
    updateWf06Status: updateWf06Status,
    addReversalProposal: addReversalProposal,
    resetMockState: resetMockState,
    onChange: onSharedStateChange
  };
})(typeof window !== 'undefined' ? window : globalThis);