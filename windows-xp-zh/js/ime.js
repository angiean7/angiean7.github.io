'use strict';
// 老版本搜狗拼音输入法：状态条 + 候选框 + 四款皮肤（默认蓝/初音未来/凉宫春日/
// 美少女战士），中英文切换、中文标点、全角/半角，词库见 js/ime-dict.js。
window.XP_IME = (() => {
  const t = (key) => (window.XP_I18N ? window.XP_I18N.t(key) : key);
  const dict = window.XP_IME_DICT || {chars: {}, words: {}};
  const SKINS = ['default', 'miku', 'haruhi', 'usagi'];
  const STORE_KEY = 'windows-xp-ime';
  const CAND_WIDTH = 340; // 候选框固定宽度（约 5 个两字词），候选词按宽度铺满一整行
  let pageSize = 5;       // 每页实际显示个数，renderCand 里按宽度算

  const state = {enabled: true, mode: 'zh', skin: 'miku', fullWidth: false, cnPunct: true};
  try {
    const saved = JSON.parse(localStorage.getItem(STORE_KEY) || '{}');
    if (typeof saved.enabled === 'boolean') state.enabled = saved.enabled;
    if (saved.mode === 'zh' || saved.mode === 'en') state.mode = saved.mode;
    if (SKINS.includes(saved.skin)) state.skin = saved.skin;
    if (typeof saved.fullWidth === 'boolean') state.fullWidth = saved.fullWidth;
    if (typeof saved.cnPunct === 'boolean') state.cnPunct = saved.cnPunct;
  } catch { /* 私密模式 */ }
  function persist() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch { /* 忽略 */ }
  }

  // ---------- DOM ----------
  const bar = document.createElement('div');
  bar.id = 'ime-bar';
  bar.hidden = true;
  const cand = document.createElement('div');
  cand.id = 'ime-cand';
  cand.hidden = true;
  const menu = document.createElement('div');
  menu.id = 'ime-menu';
  menu.className = 'popup-menu';
  menu.setAttribute('role', 'menu');
  menu.hidden = true;
  document.body.append(bar, cand, menu);

  const langBtn = document.createElement('button');
  langBtn.id = 'ime-lang';
  langBtn.type = 'button';
  const tray = document.querySelector('.tray');
  const clock = document.getElementById('clock');
  if (tray) tray.insertBefore(langBtn, clock || null);

  function skinImg(cls) {
    return state.skin === 'default' ? '' :
      `<img class="${cls}" src="assets/ime/${state.skin}.png" alt="">`;
  }
  function renderBar() {
    bar.dataset.skin = state.skin;
    bar.innerHTML = `${skinImg('ime-mini')}<span class="ime-logo">搜狗拼音</span>` +
      `<button type="button" data-ime="mode" title="中/英文 (Shift)">${state.mode === 'zh' ? '中' : '英'}</button>` +
      `<button type="button" data-ime="width" title="半角/全角">${state.fullWidth ? '全' : '半'}</button>` +
      `<button type="button" data-ime="punct" title="中/英文标点">${state.cnPunct ? '。' : '.'}</button>` +
      `<button type="button" data-ime="menu" title="${t('text_ime_change_skin')}">▾</button>`;
    langBtn.textContent = state.enabled && state.mode === 'zh' ? 'CH' : 'EN';
    langBtn.title = t('text_ime_language_bar');
    updateVisibility();
  }
  function onDesktop() {
    try { return typeof bootPhase === 'undefined' || bootPhase === 'desktop'; }
    catch { return true; }
  }
  function updateVisibility() {
    bar.hidden = !state.enabled || !onDesktop();
    if (bar.hidden) { hideMenu(); cancelComp(); }
  }
  setInterval(updateVisibility, 500);

  // ---------- 组字 ----------
  let comp = '';          // 当前拼音串
  let compEl = null;      // 组字目标元素
  let candidates = [];    // [{text, consume}]
  let page = 0;
  let sel = 0;

  function syllableSplit(py) {
    // 贪心切分音节用于显示 ni'hao，切不干净就原样显示。
    const parts = [];
    let rest = py;
    while (rest) {
      let hit = '';
      for (let len = Math.min(6, rest.length); len >= 1; len--) {
        if (dict.chars[rest.slice(0, len)]) { hit = rest.slice(0, len); break; }
      }
      if (!hit) return py;
      parts.push(hit);
      rest = rest.slice(hit.length);
    }
    return parts.join("'");
  }
  // ---------- 联想 ----------
  // 全部词组索引：给任意已上屏/候选词找能接在后面的后缀。
  const allWords = [];
  for (const v of Object.values(dict.words)) v.split(' ').forEach(w => allWords.push(w));
  const FOLLOW = ['的', '了', '吗', '呢', '啊', '吧', '是', '在', '有', '和', '也',
    '都', '就', '还', '很', '不', '没', '要', '会', '能', '里', '中', '上', '下',
    '可以', '没有', '谢谢', '你好', '我们', '你们', '他们', '什么', '怎么'];
  function assocSuffixes(text) {
    const out = [];
    const seen = new Set();
    const hits = allWords.filter(w => w.length > text.length && w.startsWith(text));
    hits.sort((a, b) => a.length - b.length);
    for (const w of hits) {
      const suf = w.slice(text.length);
      if (!seen.has(suf)) { seen.add(suf); out.push(suf); }
      if (out.length >= 24) break;
    }
    // 词库里接不上的，用常用后续词补齐，保证联想行不空。
    for (const f of FOLLOW) {
      if (!seen.has(f) && f !== text) { seen.add(f); out.push(f); }
    }
    return out;
  }
  function computeCandidates(py) {
    const out = [];
    const seen = new Set();
    const push = (text, consume) => {
      if (!seen.has(text)) { seen.add(text); out.push({text, consume}); }
    };
    if (dict.words[py]) dict.words[py].split(' ').forEach(w => push(w, py.length));
    if (dict.chars[py]) [...dict.chars[py]].forEach(c => push(c, py.length));
    // 联想：拼音还没打完时，按前缀预测词组（如 nih -> 你好、dongm -> 动漫），
    // 短词优先；打一个音节时排在单字后面，继续打下去自然浮到前面。
    const prefixWords = [];
    for (const key of Object.keys(dict.words)) {
      if (key.length > py.length && key.startsWith(py)) {
        dict.words[key].split(' ').forEach(w => prefixWords.push([key.length, w]));
      }
    }
    prefixWords.sort((a, b) => a[0] - b[0]);
    prefixWords.slice(0, 40).forEach(([, w]) => push(w, py.length));
    if (!out.length) {
      // 整串无匹配：退到最长可匹配前缀，选中后剩余拼音继续组字。
      for (let len = py.length - 1; len >= 2; len--) {
        const pre = py.slice(0, len);
        if (dict.words[pre] || dict.chars[pre]) {
          if (dict.words[pre]) dict.words[pre].split(' ').forEach(w => push(w, len));
          if (dict.chars[pre]) [...dict.chars[pre]].forEach(c => push(c, len));
          break;
        }
      }
    }
    // 候选太少时用首选词的联想补满（文件夹 -> 文件夹的/文件夹里…），
    // 保证五行字以内联想行铺满整个候选框宽度，不显得词少。
    if (out.length && out.length < 16) {
      const top = out[0];
      for (const suf of assocSuffixes(top.text)) {
        push(top.text + suf, top.consume);
        if (out.length >= 16) break;
      }
    }
    return out;
  }
  let assoc = null; // 上屏后联想 {base, el}
  function itemWidth(text) {
    // 15px 字号：数字序号约 14px，每字约 15px，内边距+间距约 18px。
    return 8 + [...text].length * 15 + 12;
  }
  function renderCand() {
    if (!comp && !assoc) { cand.hidden = true; return; }
    cand.dataset.skin = state.skin;
    // 按候选框宽度铺满一行：从当前页起点往后塞，塞满为止（最多 9 个）。
    const avail = CAND_WIDTH - 28 - 40; // 内边距 + 翻页指示
    let used = 0;
    pageSize = 0;
    for (let i = page * 9; i < candidates.length && pageSize < 9; i++) {
      const w = itemWidth(candidates[i].text);
      if (pageSize >= 3 && used + w > avail) break;
      used += w;
      pageSize++;
    }
    pageSize = Math.max(1, pageSize);
    const pages = Math.max(1, Math.ceil(candidates.length / pageSize));
    page = Math.min(page, pages - 1);
    const slice = candidates.slice(page * pageSize, page * pageSize + pageSize);
    const head = comp ? syllableSplit(comp) : `${assoc.base}…`;
    cand.innerHTML = `${skinImg('ime-chara')}<span class="ime-py">${head}</span>` +
      `<span class="ime-list">` +
      slice.map((c, i) =>
        `<span class="ime-item${i === sel ? ' sel' : ''}" data-idx="${i}">${i + 1}.${c.text}</span>`).join('') +
      (pages > 1 ? `<span class="ime-page">◀ ${page + 1}/${pages} ▶</span>` : '') +
      `</span>`;
    cand.hidden = false;
    positionCand();
  }
  function caretPoint(el) {
    const rect = el.getBoundingClientRect();
    if (el.isContentEditable) {
      const s = window.getSelection();
      if (s && s.rangeCount) {
        const r = s.getRangeAt(0).getBoundingClientRect();
        if (r.height || r.width) return {x: r.left, y: r.bottom};
      }
      return {x: rect.left + 4, y: rect.bottom};
    }
    // input/textarea：镜像 div 量光标位置。
    const cs = getComputedStyle(el);
    const mirror = document.createElement('div');
    mirror.className = 'ime-mirror';
    const props = ['fontFamily', 'fontSize', 'fontWeight', 'fontStyle', 'letterSpacing',
      'lineHeight', 'textTransform', 'wordSpacing', 'textIndent'];
    props.forEach(p => { mirror.style[p] = cs[p]; });
    const padL = parseFloat(cs.paddingLeft) || 0;
    const padT = parseFloat(cs.paddingTop) || 0;
    const borderL = parseFloat(cs.borderLeftWidth) || 0;
    const borderT = parseFloat(cs.borderTopWidth) || 0;
    const isArea = el.tagName === 'TEXTAREA';
    mirror.style.width = isArea ? `${el.clientWidth - padL - (parseFloat(cs.paddingRight) || 0)}px` : 'auto';
    mirror.style.whiteSpace = isArea ? 'pre-wrap' : 'pre';
    const before = el.value.slice(0, el.selectionStart ?? el.value.length);
    mirror.textContent = before;
    const marker = document.createElement('span');
    marker.textContent = '​';
    mirror.appendChild(marker);
    document.body.appendChild(mirror);
    const mx = marker.offsetLeft;
    const my = marker.offsetTop;
    const lineH = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.2 || 16;
    mirror.remove();
    return {
      x: rect.left + borderL + padL + mx - (el.scrollLeft || 0),
      y: rect.top + borderT + padT + my - (el.scrollTop || 0) + lineH
    };
  }
  function positionCand() {
    if (!compEl) return;
    const p = caretPoint(compEl);
    const w = cand.offsetWidth;
    const h = cand.offsetHeight;
    let x = p.x;
    let y = p.y + 4;
    x = Math.max(4, Math.min(x, window.innerWidth - w - 90)); // 给人物图留边
    if (y + h > window.innerHeight - 34) y = Math.max(4, p.y - h - 22);
    cand.style.left = `${x}px`;
    cand.style.top = `${y}px`;
  }
  function setComp(py, el) {
    assoc = null;
    comp = py;
    compEl = el || compEl;
    page = 0;
    sel = 0;
    candidates = comp ? computeCandidates(comp) : [];
    renderCand();
  }
  function cancelComp() {
    assoc = null;
    comp = '';
    candidates = [];
    cand.hidden = true;
  }
  function insertText(el, text) {
    if (!el || !text) return;
    el.focus();
    if (el.isContentEditable) {
      if (!document.execCommand('insertText', false, text)) {
        const s = window.getSelection();
        if (s && s.rangeCount) {
          const r = s.getRangeAt(0);
          r.deleteContents();
          const node = document.createTextNode(text);
          r.insertNode(node);
          r.setStartAfter(node);
          r.collapse(true);
          s.removeAllRanges();
          s.addRange(r);
        }
      }
    } else {
      const start = el.selectionStart ?? el.value.length;
      const end = el.selectionEnd ?? start;
      el.setRangeText(text, start, end, 'end');
      el.dispatchEvent(new Event('input', {bubbles: true}));
    }
  }
  function showAssoc(base, el) {
    // 上屏后联想：五个字以内的词都给联想，铺满候选框宽度。
    assoc = {base, el};
    comp = '';
    compEl = el;
    page = 0;
    sel = 0;
    candidates = assocSuffixes(base).slice(0, 27)
      .map(text => ({text, consume: 0}));
    renderCand();
  }
  function pick(idx) {
    const c = candidates[page * pageSize + idx];
    if (!c || !compEl) return;
    if (assoc) {
      const base = assoc.base + c.text;
      const el = assoc.el;
      insertText(el, c.text);
      if ([...base].length <= 8) showAssoc(base, el);
      else cancelComp();
      return;
    }
    const rest = comp.slice(c.consume);
    insertText(compEl, c.text);
    if (rest) setComp(rest, compEl);
    else if ([...c.text].length <= 5 && state.mode === 'zh') showAssoc(c.text, compEl);
    else cancelComp();
  }

  // ---------- 标点与全角 ----------
  let quoteOpen = true;
  let squoteOpen = true;
  const PUNCT = {',': '，', '.': '。', '?': '？', '!': '！', ':': '：', ';': '；',
    '(': '（', ')': '）', '[': '【', ']': '】', '<': '《', '>': '》', '\\': '、',
    '^': '……', '_': '——', '~': '～', '$': '￥', '@': '·'};
  function mapPunct(key) {
    if (key === '"') { const q = quoteOpen ? '“' : '”'; quoteOpen = !quoteOpen; return q; }
    if (key === "'") { const q = squoteOpen ? '‘' : '’'; squoteOpen = !squoteOpen; return q; }
    return PUNCT[key] || null;
  }
  function toFullWidth(text) {
    return [...text].map(ch => {
      const code = ch.charCodeAt(0);
      if (ch === ' ') return '　';
      if (code >= 33 && code <= 126) return String.fromCharCode(code + 0xFEE0);
      return ch;
    }).join('');
  }

  // ---------- 键盘 ----------
  function editable(el) {
    if (!el || el.disabled || el.readOnly) return false;
    if (el.isContentEditable) return true;
    if (el.tagName === 'TEXTAREA') return true;
    if (el.tagName === 'INPUT') {
      return ['', 'text', 'search', 'url', 'tel', 'email'].includes((el.type || '').toLowerCase());
    }
    return false;
  }
  let shiftAlone = false;
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Shift') { shiftAlone = true; return; }
    shiftAlone = false;
    // Ctrl+空格：开关输入法
    if (e.ctrlKey && (e.key === ' ' || e.code === 'Space')) {
      e.preventDefault();
      e.stopPropagation();
      state.enabled = !state.enabled;
      if (!state.enabled) cancelComp();
      persist();
      renderBar();
      return;
    }
    if (!state.enabled || e.ctrlKey || e.metaKey || e.altKey) return;
    const el = document.activeElement;
    if (!editable(el)) { if (comp) cancelComp(); return; }
    if (!onDesktop()) return;

    if (assoc) {
      const pages = Math.max(1, Math.ceil(candidates.length / pageSize));
      const eat = () => { e.preventDefault(); e.stopPropagation(); };
      if (/^[1-9]$/.test(e.key)) {
        eat();
        const idx = Number(e.key) - 1;
        if (idx < pageSize && candidates[page * pageSize + idx]) pick(idx);
        return;
      }
      if (e.key === ' ') { eat(); pick(sel); return; }
      if (e.key === '-' || e.key === ',' || e.key === 'PageUp') {
        eat(); if (page > 0) { page--; sel = 0; renderCand(); } return;
      }
      if (e.key === '=' || e.key === '.' || e.key === 'PageDown') {
        eat(); if (page < pages - 1) { page++; sel = 0; renderCand(); } return;
      }
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        eat(); sel = Math.min(sel + 1, Math.min(pageSize, candidates.length - page * pageSize) - 1);
        renderCand(); return;
      }
      if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        eat(); sel = Math.max(sel - 1, 0); renderCand(); return;
      }
      if (e.key === 'Escape' || e.key === 'Enter') { eat(); cancelComp(); return; }
      // 继续打字/标点/退格：联想消失，该键照常处理。
      cancelComp();
    }
    if (comp) {
      const pages = Math.max(1, Math.ceil(candidates.length / pageSize));
      const eat = () => { e.preventDefault(); e.stopPropagation(); };
      if (/^[a-zA-Z]$/.test(e.key)) { eat(); setComp(comp + e.key.toLowerCase(), el); return; }
      if (e.key === "'") { eat(); return; }
      if (/^[1-9]$/.test(e.key)) {
        eat();
        const idx = Number(e.key) - 1;
        if (idx < pageSize && candidates[page * pageSize + idx]) pick(idx);
        return;
      }
      if (e.key === ' ') { eat(); if (candidates.length) pick(sel); return; }
      if (e.key === 'Enter') { eat(); insertText(el, comp); cancelComp(); return; }
      if (e.key === 'Backspace') {
        eat();
        if (comp.length > 1) setComp(comp.slice(0, -1), el); else cancelComp();
        return;
      }
      if (e.key === 'Escape') { eat(); cancelComp(); return; }
      if (e.key === '-' || e.key === ',' || e.key === 'PageUp') {
        eat(); if (page > 0) { page--; sel = 0; renderCand(); } return;
      }
      if (e.key === '=' || e.key === '.' || e.key === 'PageDown') {
        eat(); if (page < pages - 1) { page++; sel = 0; renderCand(); } return;
      }
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        eat(); sel = Math.min(sel + 1, Math.min(pageSize, candidates.length - page * pageSize) - 1);
        renderCand(); return;
      }
      if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        eat(); sel = Math.max(sel - 1, 0); renderCand(); return;
      }
      // 其他键：先把拼音原样上屏，再放行该键。
      insertText(el, comp);
      cancelComp();
      return;
    }

    if (state.mode === 'zh') {
      if (/^[a-zA-Z]$/.test(e.key)) {
        e.preventDefault(); e.stopPropagation();
        setComp(e.key.toLowerCase(), el);
        return;
      }
      if (state.cnPunct && e.key.length === 1) {
        const mapped = mapPunct(e.key);
        if (mapped) {
          e.preventDefault(); e.stopPropagation();
          insertText(el, mapped);
          return;
        }
      }
    }
    if (state.fullWidth && e.key.length === 1) {
      e.preventDefault(); e.stopPropagation();
      insertText(el, toFullWidth(e.key));
    }
  }, true);
  document.addEventListener('keyup', (e) => {
    if (e.key === 'Shift' && shiftAlone && state.enabled && onDesktop()) {
      if (comp) { insertText(compEl, comp); cancelComp(); }
      state.mode = state.mode === 'zh' ? 'en' : 'zh';
      persist();
      renderBar();
    }
    shiftAlone = false;
  }, true);
  document.addEventListener('focusin', (e) => {
    if (comp && e.target !== compEl) cancelComp();
  });
  window.addEventListener('resize', () => { if (comp) positionCand(); });

  cand.addEventListener('mousedown', (e) => {
    e.preventDefault(); // 保住编辑器焦点
    const item = e.target.closest('.ime-item');
    if (item) pick(Number(item.dataset.idx));
  });

  // ---------- 状态条按钮、拖动、菜单 ----------
  bar.addEventListener('mousedown', (e) => e.preventDefault());
  bar.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-ime]');
    if (!btn) return;
    const act = btn.dataset.ime;
    if (act === 'mode') {
      if (comp) cancelComp();
      state.mode = state.mode === 'zh' ? 'en' : 'zh';
    } else if (act === 'width') state.fullWidth = !state.fullWidth;
    else if (act === 'punct') state.cnPunct = !state.cnPunct;
    else if (act === 'menu') { toggleMenu(); return; }
    persist();
    renderBar();
  });
  bar.addEventListener('contextmenu', (e) => { e.preventDefault(); toggleMenu(true); });
  langBtn.addEventListener('mousedown', (e) => e.preventDefault());
  langBtn.addEventListener('click', () => {
    if (!state.enabled) state.enabled = true;
    else state.mode = state.mode === 'zh' ? 'en' : 'zh';
    if (comp) cancelComp();
    persist();
    renderBar();
  });

  let drag = null;
  bar.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button')) return;
    const r = bar.getBoundingClientRect();
    drag = {dx: e.clientX - r.left, dy: e.clientY - r.top};
    bar.setPointerCapture(e.pointerId);
  });
  bar.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const x = Math.max(0, Math.min(e.clientX - drag.dx, window.innerWidth - bar.offsetWidth));
    const y = Math.max(0, Math.min(e.clientY - drag.dy, window.innerHeight - 34 - bar.offsetHeight));
    bar.style.left = `${x}px`;
    bar.style.top = `${y}px`;
    bar.style.right = 'auto';
    bar.style.bottom = 'auto';
  });
  bar.addEventListener('pointerup', () => { drag = null; });

  function hideMenu() { menu.hidden = true; }
  function toggleMenu(force) {
    if (!menu.hidden && !force) { hideMenu(); return; }
    const skinLabel = {default: 'text_ime_skin_default', miku: 'text_ime_skin_miku',
      haruhi: 'text_ime_skin_haruhi', usagi: 'text_ime_skin_usagi'};
    menu.innerHTML =
      `<button type="button" disabled><span></span>${t('text_ime_change_skin')}</button>` +
      SKINS.map(s =>
        `<button type="button" data-skin="${s}"><span>${state.skin === s ? '✓' : ''}</span>${t(skinLabel[s])}</button>`).join('') +
      `<hr><button type="button" data-close-ime="1"><span></span>${t('text_ime_close')}</button>`;
    menu.hidden = false;
    const r = bar.getBoundingClientRect();
    menu.style.left = `${Math.max(4, Math.min(r.left, window.innerWidth - menu.offsetWidth - 4))}px`;
    menu.style.top = `${Math.max(4, r.top - menu.offsetHeight - 4)}px`;
  }
  menu.addEventListener('mousedown', (e) => e.preventDefault());
  menu.addEventListener('click', (e) => {
    const skinBtn = e.target.closest('button[data-skin]');
    if (skinBtn) {
      state.skin = skinBtn.dataset.skin;
      persist();
      renderBar();
      if (comp) renderCand();
      hideMenu();
      return;
    }
    if (e.target.closest('button[data-close-ime]')) {
      state.enabled = false;
      cancelComp();
      persist();
      renderBar();
      hideMenu();
    }
  });
  document.addEventListener('pointerdown', (e) => {
    if (!menu.hidden && !menu.contains(e.target) && !bar.contains(e.target)) hideMenu();
  }, true);
  document.addEventListener('xp-language-changed', renderBar);

  renderBar();
  return {
    get state() { return {...state}; },
    setSkin(skin) {
      if (!SKINS.includes(skin)) return false;
      state.skin = skin; persist(); renderBar();
      if (comp) renderCand();
      return true;
    },
    setEnabled(on) {
      state.enabled = !!on;
      if (!state.enabled) cancelComp();
      persist(); renderBar();
    },
    setMode(mode) {
      if (mode !== 'zh' && mode !== 'en') return;
      state.mode = mode; persist(); renderBar();
    }
  };
})();
