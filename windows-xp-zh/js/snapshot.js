'use strict';
/* 状态快照（中文版）：PPS网络电视双击打开。存档框 + 保存/读取。
   保存 = 把当前 localStorage 状态（桌面文件、QQ、服务器、设置等）
   整份存进一个存档；读取 = 写回并刷新页面回到那个状态。
   导演台的片段/规则/自定义动作不进快照，读取也不会动它们。 */
(() => {
  const {$, esc, register, singleton} = XP;
  const KEY = 'xp-snapshots-v1';
  const skip = k => k === KEY || k.startsWith('xp-director-');

  const loadAll = () => {
    try {
      const raw = JSON.parse(localStorage.getItem(KEY));
      if (Array.isArray(raw)) return raw;
    } catch { /* 损坏当空 */ }
    return [];
  };
  const saveAll = list => {
    try { localStorage.setItem(KEY, JSON.stringify(list)); return true; }
    catch { return false; }
  };
  const capture = () => {
    const data = {};
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && !skip(k)) data[k] = localStorage.getItem(k);
    }
    return data;
  };
  const restore = data => {
    const drop = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && !skip(k) && !(k in data)) drop.push(k);
    }
    drop.forEach(k => localStorage.removeItem(k));
    Object.entries(data).forEach(([k, v]) => localStorage.setItem(k, v));
  };
  const stamp = ts => {
    const d = new Date(ts), p = n => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ` +
      `${p(d.getHours())}:${p(d.getMinutes())}`;
  };

  register('pps-snapshot', () => { if (singleton('pps-snapshot')) return;
    const w = XP.createWindow({title: 'PPS网络电视', icon: 'pps',
      app: 'pps-snapshot', width: 320, height: 300, fixed: true});
    w.body.innerHTML = `
      <div style="display:flex;flex-direction:column;gap:8px;padding:12px;height:100%;box-sizing:border-box">
        <input class="snap-name" type="text" style="height:23px">
        <select class="snap-list" size="8" style="flex:1;min-height:0"></select>
        <div style="display:flex;justify-content:flex-end;gap:8px">
          <button class="xp-button snap-save">保存</button>
          <button class="xp-button snap-load">读取</button>
        </div>
      </div>`;
    const nameEl = $('.snap-name', w.body);
    const listEl = $('.snap-list', w.body);
    const loadBtn = $('.snap-load', w.body);
    const render = selectId => {
      const list = loadAll();
      listEl.innerHTML = list.map(s =>
        `<option value="${esc(s.id)}">${esc(s.name)}　${stamp(s.ts)}</option>`).join('');
      if (selectId) listEl.value = selectId;
      loadBtn.disabled = !listEl.value;
    };
    listEl.onchange = () => { loadBtn.disabled = !listEl.value; };
    listEl.ondblclick = () => loadBtn.click();
    $('.snap-save', w.body).onclick = () => {
      XP.flushPersist?.();
      const list = loadAll();
      const id = 'snap-' + Date.now().toString(36);
      const name = nameEl.value.trim() || ('存档' + (list.length + 1));
      list.push({id, name, ts: Date.now(), data: capture()});
      if (!saveAll(list)) { XP.sound?.('critical-stop'); return; }
      nameEl.value = '';
      render(id);
    };
    loadBtn.onclick = () => {
      const snap = loadAll().find(s => s.id === listEl.value);
      if (!snap) return;
      restore(snap.data || {});
      location.reload();
    };
    render();
    nameEl.focus();
    return w;
  });
})();
