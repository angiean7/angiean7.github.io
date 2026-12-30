'use strict';
/* 导演分段播放器（XP 端）：control.html「分段编辑器」把
   {nonce, episode, actions:[...]} 写进同源 localStorage xp-director-play，
   本页 storage 事件即时收取（另加 500ms 轮询兜底同窗注入），顺序执行：
   假鼠标弧线移动/点击涟漪+真实派发、自动打字走真键盘事件
   （拼音字母进搜狗输入法、空格/数字选候选上屏，键盘音效随事件响）、来消息/群消息/
   好友状态复用主面板导演钩子 window.__q0Director（没登录 QQ 时回退原
   导演队列，登录后收取）、来邮件进原邮件注入队列、系统弹窗走 XP.dialog。
   停止：control 写 xp-director-stop，中断后续动作并清光标。
   播放状态回写 xp-director-state 供 control 显示。只中文版执行，
   英文版收到也不播（语言门控，不动原仓库原样）。坐标按 1024×768
   逻辑桌面，映射到当前视口并钳制越界。 */
(() => {
  const PLAY_KEY = 'xp-director-play';
  const STOP_KEY = 'xp-director-stop';
  const STATE_KEY = 'xp-director-state';
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, Number(v) || 0));
  const load = (k, d) => {
    try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; }
  };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
  const queuePush = (key, item) => {
    const q = load(key, []);
    if (Array.isArray(q)) { q.push(item); save(key, q); }
  };
  const uid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

  let token = 0;          // 每次新播放/停止递增，旧播放的 sleep/动作随即失效
  let playing = false;
  let lastNonce = null;
  let cursor = null;
  let pos = {x: 512, y: 384};   // 假鼠标当前逻辑坐标（1024×768 基准）

  const writeState = (status, extra = {}) =>
    save(STATE_KEY, {status, at: Date.now(), ...extra});

  // 逻辑坐标 -> 视口坐标：XP 舞台固定 4:3 居中留边，按舞台实际矩形映射
  // （1024×768 基准等比，越界钳制），与窗口比例无关。
  const toView = (x, y) => {
    const r = document.body.getBoundingClientRect();
    return {
      x: r.left + clamp(x, 0, 1024) / 1024 * r.width,
      y: r.top + clamp(y, 0, 768) / 768 * r.height,
    };
  };

  // 逻辑坐标 -> 舞台內定位坐标（光标/涟漪是 body 內 absolute，随 zoom 缩放）
  const toStage = (x, y) => {
    const w = window.XP?.logicalWidth?.() || 1024;
    const h = window.XP?.logicalHeight?.() || 768;
    return {x: clamp(x, 0, 1024) / 1024 * w, y: clamp(y, 0, 768) / 768 * h};
  };

  function showCursor() {
    if (!cursor) {
      cursor = document.createElement('div');
      cursor.className = 'xp-director-cursor';
      cursor.setAttribute('aria-hidden', 'true');
      cursor.innerHTML = '<svg width="22" height="30" viewBox="0 0 22 30">' +
        '<path d="M2 1 L2 24 L8.5 18.5 L12 27 L15.5 25.5 L12.2 17 L20 17 Z" ' +
        'fill="#fff" stroke="#111" stroke-width="1.6" stroke-linejoin="round"/></svg>';
      document.body.appendChild(cursor);
    }
    const v = toStage(pos.x, pos.y);
    cursor.style.transform = `translate(${v.x}px, ${v.y}px)`;
    return cursor;
  }
  function hideCursor() { cursor?.remove(); cursor = null; }

  const sleep = (ms, tk) => new Promise(resolve => {
    const end = Date.now() + Math.max(0, ms);
    const tick = () => {
      if (tk !== token || Date.now() >= end) return resolve(tk === token);
      setTimeout(tick, Math.min(30, end - Date.now()));
    };
    tick();
  });

  const rand = (a, b) => a + Math.random() * (b - a);
  const jitter = base => base * (0.55 + Math.random() * 0.95) *
    (Math.random() < 0.05 ? 1.8 : 1);

  async function moveMouse(x, y, duration, tk) {
    const from = {...pos};
    const to = {x: clamp(x, 0, 1024), y: clamp(y, 0, 768)};
    showCursor();
    const dist = Math.hypot(to.x - from.x, to.y - from.y);
    // 没指定时长就按距离算：远的快、近的慢，像真人甩鼠标
    const dur = duration == null
      ? clamp((240 + dist * 0.55) * rand(0.85, 1.2), 260, 1150)
      : clamp(duration, 0, 10000);
    if (!dur || dist < 1) { pos = to; showCursor(); return tk === token; }
    // 二次贝塞尔弧线：控制点在中点垂直方向随机偏移，不走死直线
    const mx = (from.x + to.x) / 2, my = (from.y + to.y) / 2;
    const off = (Math.random() - 0.5) * 0.22 * dist;
    const cx = clamp(mx - (to.y - from.y) / dist * off, 0, 1024);
    const cy = clamp(my + (to.x - from.x) / dist * off, 0, 768);
    const start = performance.now();
    return new Promise(resolve => {
      const frame = now => {
        if (tk !== token) return resolve(false);
        const t = Math.min(1, (now - start) / dur);
        const e = t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
        const u = 1 - e;
        pos = {
          x: u * u * from.x + 2 * u * e * cx + e * e * to.x,
          y: u * u * from.y + 2 * u * e * cy + e * e * to.y,
        };
        showCursor();
        if (t < 1) requestAnimationFrame(frame); else resolve(true);
      };
      requestAnimationFrame(frame);
    });
  }


  async function dispatchClick(x, y, dbl, tk) {
    const v = toView(x, y);
    const el = document.elementFromPoint(v.x, v.y);
    if (!el) return;
    const opts = {bubbles: true, cancelable: true, view: window,
      clientX: v.x, clientY: v.y, button: 0, buttons: 1};
    const down = () => { // 单击/双击都不要圈圈动画
      el.dispatchEvent(new PointerEvent('pointerdown', {...opts, pointerId: 1, pointerType: 'mouse'}));
      el.dispatchEvent(new MouseEvent('mousedown', opts));
    };
    const up = () => {
      el.dispatchEvent(new PointerEvent('pointerup', {...opts, buttons: 0, pointerId: 1, pointerType: 'mouse'}));
      el.dispatchEvent(new MouseEvent('mouseup', {...opts, buttons: 0}));
      el.dispatchEvent(new MouseEvent('click', {...opts, buttons: 0}));
    };
    if (!await sleep(rand(90, 230), tk)) return;      // 到目标先悬停一瞬
    down();
    if (!await sleep(rand(55, 120), tk)) return;      // 按住再松开
    up();
    if (dbl) {
      if (!await sleep(rand(90, 170), tk)) return;    // 双击间隔
      down();
      if (!await sleep(rand(55, 110), tk)) return;
      up();
      el.dispatchEvent(new MouseEvent('dblclick', {...opts, buttons: 0, detail: 2}));
    }
    // 合成事件不会自动聚焦输入框，点到输入区时手动聚焦，方便接自动打字
    const input = el.closest?.('input, textarea, [contenteditable="true"]');
    if (input) input.focus();
  }

  function typeTarget() {
    const ae = document.activeElement;
    const usable = el => el && el.offsetParent !== null &&
      (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable);
    if (usable(ae) && ae.tagName !== 'INPUT' ||
        usable(ae) && !['checkbox', 'radio', 'button', 'submit', 'file'].includes(ae.type))
      return ae;
    // 已打开聊天窗的输入框（DOM 靠后=较新/在上层），取最后一个可见的
    const inputs = [...document.querySelectorAll('.q0c-input')]
      .filter(el => el.getBoundingClientRect().width > 0);
    return inputs[inputs.length - 1] || null;
  }

  // ---------- 真键盘打字 ----------
  // 不直接塞字：逐键派发 keydown/keyup，拼音字母进搜狗输入法组字，
  // 候选框出现后读候选 DOM，空格/数字选词上屏，候选框随即消失；
  // 键盘音效监听 window 键盘事件，普通键/空格/回车/退格自动分开响。
  // 合成事件没有浏览器默认上屏，所以输入法没吃掉的键（英文/数字等）
  // 由 pressKey 按 defaultPrevented 判断后手动补上默认动作。
  // 整体提速（用户 2026-12-26）：慢速=原「快（熟练）」档，正常/快/慌张逐级再快，
  // 慌张选词停顿仍留 130ms，候选框看得清。
  const SPEED = {
    slow:   {key: 72, select: 270, think: 340},
    normal: {key: 56, select: 205, think: 260},
    fast:   {key: 44, select: 155, think: 200},
    panic:  {key: 36, select: 130, think: 160},
  };
  let pyMaps = null;
  function buildPyMaps() {
    if (pyMaps) return pyMaps;
    const dict = window.XP_IME_DICT || {chars: {}, words: {}};
    const word = new Map(), chr = new Map();
    let maxWord = 2;
    for (const [py, ws] of Object.entries(dict.words || {}))
      for (const w of ws.split(' '))
        if (w.length >= 2 && !word.has(w)) {
          word.set(w, py);
          if (w.length > maxWord) maxWord = Math.min(6, w.length);
        }
    for (const [py, cs] of Object.entries(dict.chars || {}))
      [...cs].forEach((c, i) => {
        const old = chr.get(c);
        if (!old || i < old.rank) chr.set(c, {py, rank: i});
      });
    // 多音字主读音：词库按字频排序，呀/有这类字在多个音节都排第一，
    // 只看排名会选错拼音（组字框里看得见），常用字手工钉主读音。
    const OVERRIDE = {呀:'ya',有:'you',还:'hai',行:'xing',长:'chang',乐:'le',
      重:'zhong',没:'mei',和:'he',都:'dou',说:'shuo',觉:'jue',得:'de',地:'di',
      调:'tiao',传:'chuan',曾:'ceng',差:'cha',参:'can',藏:'cang',朝:'chao',
      担:'dan',弹:'tan',读:'du',恶:'e',干:'gan',号:'hao',喝:'he',划:'hua',
      会:'hui',混:'hun',假:'jia',将:'jiang',角:'jiao',解:'jie',劲:'jin',
      卷:'juan',卡:'ka',累:'lei',露:'lu',落:'luo',埋:'mai',脉:'mai',秘:'mi',
      模:'mo',宁:'ning',迫:'po',期:'qi',奇:'qi',强:'qiang',切:'qie',圈:'quan',
      色:'se',折:'zhe',识:'shi',似:'si',熟:'shu',数:'shu',宿:'su',挑:'tiao',
      尾:'wei',削:'xiao',血:'xue',咽:'yan',钥:'yao',叶:'ye',扎:'zha',占:'zhan',
      转:'zhuan',甄:'zhen',嬛:'huan',为:'wei',着:'zhe',了:'le',的:'de',
      过:'guo',看:'kan',好:'hao',场:'chang',空:'kong',间:'jian',结:'jie',
      载:'zai',处:'chu',创:'chuang',当:'dang',倒:'dao',分:'fen',更:'geng',
      供:'gong',观:'guan',冠:'guan',汗:'han',应:'ying',与:'yu',脏:'zang',
      炸:'zha',正:'zheng',只:'zhi',中:'zhong',轴:'zhou',钻:'zuan',作:'zuo',
      兴:'xing',相:'xiang',鲜:'xian',佣:'yong',遗:'yi',压:'ya',旋:'xuan',
      同:'tong',吐:'tu',瓦:'wa',扇:'shan',厦:'sha',扫:'sao',丧:'sang',
      散:'san',曲:'qu',亲:'qin',悄:'qiao',朴:'pu',难:'nan',蒙:'meng',
      量:'liang',系:'xi',发:'fa',便:'bian'};
    for (const [c, py] of Object.entries(OVERRIDE))
      if (c.length === 1 && dict.chars[py]?.includes(c)) chr.set(c, {py, rank: 0});
    pyMaps = {word, chr, maxWord};
    return pyMaps;
  }
  const PUNCT_KEY = {'，': ',', '。': '.', '？': '?', '！': '!', '：': ':',
    '；': ';', '、': '\\', '（': '(', '）': ')', '【': '[', '】': ']',
    '《': '<', '》': '>', '“': '"', '”': '"', '‘': "'", '’': "'",
    '～': '~', '￥': '$', '·': '@'};
  function segmentText(text) {
    const {word, chr, maxWord} = buildPyMaps();
    const segs = [];
    let i = 0;
    while (i < text.length) {
      const rest = text.slice(i);
      const ascii = rest.match(/^[A-Za-z0-9]+/);
      if (ascii) { segs.push({kind: 'ascii', text: ascii[0]}); i += ascii[0].length; continue; }
      if (rest.startsWith('——')) { segs.push({kind: 'punct', text: '——', key: '_'}); i += 2; continue; }
      if (rest.startsWith('……')) { segs.push({kind: 'punct', text: '……', key: '^'}); i += 2; continue; }
      let hit = null;
      for (let len = Math.min(maxWord, rest.length); len >= 2; len--) {
        const w = rest.slice(0, len);
        if (word.has(w)) { hit = {kind: 'zh', text: w, py: word.get(w)}; break; }
      }
      if (hit) { segs.push(hit); i += hit.text.length; continue; }
      const ch = rest[0];
      if (chr.has(ch)) segs.push({kind: 'zh', text: ch, py: chr.get(ch).py});
      else if (PUNCT_KEY[ch]) segs.push({kind: 'punct', text: ch, key: PUNCT_KEY[ch]});
      else segs.push({kind: 'raw', text: ch});
      i += 1;
    }
    return segs;
  }
  function keyCode(key) {
    if (/^[a-zA-Z]$/.test(key)) return 'Key' + key.toUpperCase();
    if (/^[0-9]$/.test(key)) return 'Digit' + key;
    return {' ': 'Space', ',': 'Comma', '.': 'Period', '/': 'Slash',
      ';': 'Semicolon', "'": 'Quote', '[': 'BracketLeft', ']': 'BracketRight',
      '\\': 'Backslash', '-': 'Minus', '=': 'Equal', '`': 'Backquote',
      '!': 'Digit1', '@': 'Digit2', '#': 'Digit3', '$': 'Digit4', '%': 'Digit5',
      '^': 'Digit6', '&': 'Digit7', '*': 'Digit8', '(': 'Digit9', ')': 'Digit0',
      '_': 'Minus', '+': 'Equal', '{': 'BracketLeft', '}': 'BracketRight',
      '|': 'Backslash', ':': 'Semicolon', '"': 'Quote', '<': 'Comma',
      '>': 'Period', '?': 'Slash', '~': 'Backquote'}[key] || key;
  }
  function insertDirect(target, text) {
    if (target.isContentEditable) {
      if (!document.execCommand('insertText', false, text)) {
        target.appendChild(document.createTextNode(text));
        const sel = getSelection(), range = document.createRange();
        range.selectNodeContents(target); range.collapse(false);
        sel.removeAllRanges(); sel.addRange(range);
      }
    } else {
      const s = target.selectionStart ?? target.value.length;
      const e = target.selectionEnd ?? s;
      target.setRangeText(text, s, e, 'end');
    }
    target.dispatchEvent(new InputEvent('input',
      {bubbles: true, data: text, inputType: 'insertText'}));
  }
  function deleteDirect(target) {
    if (target.isContentEditable) { document.execCommand('delete'); return; }
    const s = target.selectionStart ?? target.value.length;
    const e = target.selectionEnd ?? s;
    if (s === e && s > 0) target.setRangeText('', s - 1, s, 'end');
    else if (s !== e) target.setRangeText('', s, e, 'end');
    else return;
    target.dispatchEvent(new InputEvent('input',
      {bubbles: true, inputType: 'deleteContentBackward'}));
  }
  async function pressKey(target, key, tk, opts = {}) {
    const code = opts.code || keyCode(key);
    const down = new KeyboardEvent('keydown',
      {key, code, bubbles: true, cancelable: true, shiftKey: !!opts.shift});
    target.dispatchEvent(down);
    if (!down.defaultPrevented && !opts.noDefault) {
      if (key.length === 1) insertDirect(target, key);
      else if (key === 'Backspace') deleteDirect(target);
      else if (key === 'Enter' && opts.newline) insertDirect(target, '\n');
    }
    if (!await sleep(opts.hold ?? rand(35, 85), tk)) return false;
    target.dispatchEvent(new KeyboardEvent('keyup',
      {key, code, bubbles: true, cancelable: true, shiftKey: !!opts.shift}));
    return tk === token;
  }
  const candItems = () => {
    const cand = document.getElementById('ime-cand');
    if (!cand || cand.hidden) return [];
    return [...cand.querySelectorAll('.ime-item')]
      .map(el => el.textContent.replace(/^\d+\./, ''));
  };
  const candPageInfo = () => {
    const el = document.querySelector('#ime-cand .ime-page');
    const m = el && el.textContent.match(/(\d+)\s*\/\s*(\d+)/);
    return m ? {page: +m[1], pages: +m[2]} : {page: 1, pages: 1};
  };

  async function typeText(action, tk) {
    // action.target 指定时只打那个框（连按 Ctrl 触发时锁定的聚焦框），
    // 不回退到别的输入框，避免焦点漂移打错地方。
    const target = action.target || typeTarget();
    if (!target) return; // 打字目标不存在：跳过该动作继续播
    target.focus();
    const text = String(action.text || '');
    const sp = SPEED[action.speed] || SPEED.normal;
    try { window.XP_IME?.setEnabled(true); } catch {}
    let imeMode = window.XP_IME?.state?.mode || 'zh';
    const ensureMode = async want => {
      if (imeMode === want) return true;
      // 单按 Shift 切换中/英，和真人一样（状态条会变，带键盘音）
      if (!await pressKey(target, 'Shift', tk, {code: 'ShiftLeft', noDefault: true}))
        return false;
      imeMode = want;
      return sleep(jitter(sp.key), tk);
    };
    if (!await sleep(jitter(sp.think), tk)) return; // 开打前先想一下
    for (const seg of segmentText(text)) {
      if (tk !== token) return;
      if (seg.kind === 'zh') {
        if (!await ensureMode('zh')) return;
        const typoAt = action.typo && seg.py.length >= 3 && Math.random() < 0.22
          ? 1 + Math.floor(Math.random() * (seg.py.length - 1)) : -1;
        for (let k = 0; k < seg.py.length; k++) {
          if (k === typoAt) { // 打错一个字母，停顿后退格重打
            let wrong;
            do { wrong = 'abcdefghijklmnopqrstuvwxyz'[Math.floor(Math.random() * 26)]; }
            while (wrong === seg.py[k]);
            if (!await pressKey(target, wrong, tk)) return;
            if (!await sleep(rand(170, 360), tk)) return;
            if (!await pressKey(target, 'Backspace', tk)) return;
            if (!await sleep(jitter(sp.key * 1.4), tk)) return;
          }
          if (!await pressKey(target, seg.py[k], tk)) return;
          if (!await sleep(jitter(sp.key * 0.82), tk)) return; // 音节内连打快
        }
        if (!await sleep(jitter(sp.select), tk)) return; // 看候选、选词
        let picked = false;
        for (let pg = 0; pg < 20; pg++) {
          const idx = candItems().indexOf(seg.text);
          if (idx >= 0) {
            if (!await pressKey(target, idx === 0 ? ' ' : String(idx + 1), tk)) return;
            picked = true;
            break;
          }
          const info = candPageInfo();
          if (info.page >= info.pages) break;
          if (!await pressKey(target, '=', tk)) return; // 翻页找词
          if (!await sleep(jitter(sp.key * 1.7), tk)) return;
        }
        if (!picked) { // 词库外生僻字：取消组字直接上屏兜底
          if (!await pressKey(target, 'Escape', tk, {noDefault: true})) return;
          insertDirect(target, seg.text);
        }
        if (!await sleep(jitter(sp.key * 0.9), tk)) return;
      } else if (seg.kind === 'ascii') {
        if (!await ensureMode('en')) return;
        for (const ch of seg.text) {
          if (!await pressKey(target, ch, tk, {shift: /[A-Z]/.test(ch)})) return;
          if (!await sleep(jitter(sp.key * 0.85), tk)) return;
        }
      } else if (seg.kind === 'punct') {
        if (!await ensureMode('zh')) return;
        const shift = '"<>?|:{}_+~!@#$%^&*()'.includes(seg.key);
        if (!await pressKey(target, seg.key, tk, {shift})) return;
        if (!await sleep(jitter(sp.select * 0.75), tk)) return; // 标点后喘口气
      } else if (seg.text === '\n') {
        if (!await pressKey(target, 'Enter', tk, {newline: true})) return;
        if (!await sleep(jitter(sp.select), tk)) return;
      } else if (seg.text === ' ') {
        if (!await pressKey(target, ' ', tk)) return;
        if (!await sleep(jitter(sp.key), tk)) return;
      } else { // 假名/emoji 等词库外字符：直接上屏
        insertDirect(target, seg.text);
        if (!await sleep(jitter(sp.key * 2), tk)) return;
      }
    }
    if (action.send) {
      if (!await sleep(jitter(sp.select), tk)) return; // 打完停一下再回车发送
      await pressKey(target, 'Enter', tk, {noDefault: true, hold: rand(60, 115)});
    }
  }

  async function ensureHook(tk) {
    if (window.__q0Director) return window.__q0Director;
    // QQ 没登录/主面板没开：先开主面板（中文版），等钩子挂上
    try { window.Q0Main?.open({}); } catch {}
    for (let i = 0; i < 20 && tk === token; i++) {
      if (window.__q0Director) return window.__q0Director;
      if (!await sleep(100, tk)) return null;
    }
    return window.__q0Director || null;
  }

  // 自定义动作回放：按记录时间轴移动假鼠标、在记录点派发鼠标/滚轮/键盘事件。
  // 键盘走真事件（IME/键盘音自然触发），合成事件没默认上屏的由这里补。
  async function playCustom(action, tk) {
    const events = (Array.isArray(action.events) ? action.events : [])
      .slice(0, 8000);
    if (!events.length) return;
    showCursor();
    const start = performance.now();
    // 旧录制没有 ctx 事件：靠右键抬起补发 contextmenu，老动作不用重录
    const hasCtx = events.some(e => e.k === 'ctx');
    const buttonsFor = b => [1, 4, 2][b] || 1; // button 0/1/2 -> buttons 位掩码
    const mouseAt = (e, type, buttons) => {
      const v = toView(e.x, e.y);
      const el = document.elementFromPoint(v.x, v.y) || document.body;
      const opts = {bubbles: true, cancelable: true, view: window,
        clientX: v.x, clientY: v.y, button: e.b || 0, buttons};
      if (type === 'pointerdown' || type === 'pointerup')
        el.dispatchEvent(new PointerEvent(type,
          {...opts, pointerId: 1, pointerType: 'mouse'}));
      else if (type === 'wheel') {
        const dy = e.dy || 0;
        const ev = new WheelEvent('wheel',
          {...opts, deltaY: dy, deltaMode: 0});
        el.dispatchEvent(ev);
        // 合成 wheel 事件不会触发浏览器原生滚动：没被页面自己的
        // wheel 处理器接管（preventDefault）时，手动滚最近的可滚祖先，
        // 滚不动（到顶/到底）就往外层冒泡，跟真滚轮一致。
        if (!ev.defaultPrevented && dy) {
          for (let n = el; n; n = n.parentElement) {
            const oy = getComputedStyle(n).overflowY;
            if ((oy === 'auto' || oy === 'scroll') &&
                n.scrollHeight > n.clientHeight) {
              const before = n.scrollTop;
              n.scrollTop = before + dy;
              if (n.scrollTop !== before) break;
            }
          }
        }
      }
      else el.dispatchEvent(new MouseEvent(type, opts));
      return el;
    };
    for (const e of events) {
      if (tk !== token) return;
      const wait = start + clamp(e.t, 0, 600000) - performance.now();
      if (wait > 0 && !await sleep(wait, tk)) return;
      if (e.k === 'm') {
        pos = {x: clamp(e.x, 0, 1024), y: clamp(e.y, 0, 768)};
        showCursor();
      } else if (e.k === 'd') {
        pos = {x: clamp(e.x, 0, 1024), y: clamp(e.y, 0, 768)};
        showCursor();
        mouseAt(e, 'pointerdown', buttonsFor(e.b));
        mouseAt(e, 'mousedown', buttonsFor(e.b));
      } else if (e.k === 'u') {
        pos = {x: clamp(e.x, 0, 1024), y: clamp(e.y, 0, 768)};
        showCursor();
        mouseAt(e, 'pointerup', 0); mouseAt(e, 'mouseup', 0);
        if (e.b === 2 && !hasCtx) mouseAt(e, 'contextmenu', 0);
      } else if (e.k === 'ctx') {
        pos = {x: clamp(e.x, 0, 1024), y: clamp(e.y, 0, 768)};
        showCursor();
        mouseAt(e, 'contextmenu', 0);
      } else if (e.k === 'c' || e.k === 'dc') {
        const el = mouseAt(e, e.k === 'c' ? 'click' : 'dblclick', 0);
        const input = el.closest?.('input, textarea, [contenteditable="true"]');
        if (input) input.focus();
      } else if (e.k === 'w') {
        mouseAt(e, 'wheel', 0);
      } else if (e.k === 'kd' || e.k === 'ku') {
        const target = document.activeElement || document.body;
        const mod = e.mod || 0;
        const ev = new KeyboardEvent(e.k === 'kd' ? 'keydown' : 'keyup', {
          key: e.key, code: e.code || keyCode(e.key), bubbles: true,
          cancelable: true, shiftKey: !!(mod & 1), ctrlKey: !!(mod & 2),
          altKey: !!(mod & 4), metaKey: !!(mod & 8)});
        target.dispatchEvent(ev);
        if (e.k === 'kd' && !ev.defaultPrevented && !(mod & 14) &&
            (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' ||
             target.isContentEditable)) {
          if (e.key.length === 1) insertDirect(target, e.key);
          else if (e.key === 'Backspace') deleteDirect(target);
          else if (e.key === 'Enter' && target.tagName !== 'INPUT')
            insertDirect(target, '\n');
        }
      }
    }
    const tail = start + clamp(action.duration ?? events.at(-1)?.t ?? 0,
      0, 600000) - performance.now();
    if (tail > 0) await sleep(tail, tk);
  }

  async function runAction(action, tk) {
    const hook = window.__q0Director;
    switch (action.type) {
      case 'wait':
        await sleep(clamp(action.ms ?? 1000, 0, 600000), tk);
        break;
      case 'qq_in': {
        const text = String(action.text || '').trim();
        if (!text) break;
        if (!hook?.receivePrivate?.(action.friendId, text))
          queuePush('xp-q0-msg-queue',
            {id: uid('q'), friendId: action.friendId, text, time: Date.now(), _rule: !!action._rule});
        break;
      }
      case 'qq_group_in': {
        const text = String(action.text || '').trim();
        if (!text) break;
        if (!hook?.receiveGroup?.(action.groupId, action.memberId, text))
          queuePush('xp-q0-group-queue',
            {id: uid('g'), groupId: action.groupId, memberId: action.memberId, text, time: Date.now()});
        break;
      }
      case 'status':
        if (!hook?.setStatus?.(action.friendId, action.status))
          queuePush('xp-q0-status-queue',
            {id: uid('s'), friendId: action.friendId, status: action.status, time: Date.now()});
        break;
      case 'mail_in': {
        const id = uid('c');
        queuePush('xp-mail-inject-queue', {
          id, from: String(action.from || '导演台'), fromAddr: '',
          to: 'annie@qq.com', dest: 'qq',
          subject: String(action.subject || ''), body: String(action.body || ''),
          bodyHtml: '', attachments: [], time: Date.now(),
          threadId: id, inReplyTo: '', _rule: !!action._rule,
        });
        break;
      }
      case 'open_qq': {
        const h = hook || await ensureHook(tk);
        h?.openPrivate?.(action.friendId);
        break;
      }
      case 'open_group': {
        const h = hook || await ensureHook(tk);
        h?.openGroup?.(action.groupId);
        break;
      }
      case 'mouse_move':
        await moveMouse(action.x, action.y, action.duration, tk);
        break;
      case 'click':
        if (await moveMouse(action.x, action.y, null, tk))
          await dispatchClick(action.x, action.y, false, tk);
        break;
      case 'dblclick':
        if (await moveMouse(action.x, action.y, null, tk))
          await dispatchClick(action.x, action.y, true, tk);
        break;
      case 'type_text':
        await typeText(action, tk);
        break;
      case 'key': {
        const key = action.key === 'Escape' ? 'Escape' : 'Enter';
        const el = document.activeElement || document.body;
        await pressKey(el, key, tk, {code: key, noDefault: true, hold: rand(50, 105)});
        break;
      }
      case 'custom':
        await playCustom(action, tk);
        break;
      case 'open_web': {
        const url = String(action.url || '').trim().replace(/^https?:\/\//i, '');
        if (url) window.XP?.openIE?.(url);
        await sleep(650, tk); // 等白闪+页面出来
        break;
      }
      case 'open_app':
        window.XP?.open?.(action.app || 'ttplayer');
        await sleep(650, tk);
        break;
      case 'tt_control': {
        const btn = document.querySelector('.tt-window [data-act="play"]');
        const status = document.querySelector('.tt-window [data-status]')?.textContent || '';
        const playing = status.includes('播放');
        if (action.act === 'stop')
          document.querySelector('.tt-window [data-act="stop"]')?.click();
        else if (btn && ((action.act === 'play' && !playing) ||
                 (action.act === 'pause' && playing))) btn.click();
        await sleep(350, tk);
        break;
      }
      case 'popup':
        // 不 await：弹窗留在桌面等手动关，剧本继续走
        try {
          window.XP?.dialog(String(action.title || '提示'),
            String(action.body || ''), {buttons: ['确定']});
        } catch {}
        break;
      default:
        break; // 未知动作类型跳过
    }
  }


  // ---------- 自动化规则 IF→THEN ----------
  // control.html「自动化」页把规则存 xp-director-rules-v1：
  // {enabled, trigger, actionType, keyword, then:{type,...}, delaySec}
  // XP 页监听：片段动作完成/收到QQ/收到邮件/打开程序/打开网页/片段开始播完，
  // 命中就延迟执行 THEN（复用 runAction）。规则自己引发的 QQ/邮件带 _rule
  // 标记不再触发，避免死循环；每条规则 1 秒冷却。
  const RULES_KEY = 'xp-director-rules-v1';
  let rules = [];
  const ruleLastFire = new Map();
  let ruleExecuting = 0; // 规则自己打开程序/网页不算触发，防自循环
  const loadRules = () => {
    const v = load(RULES_KEY, []);
    rules = Array.isArray(v) ? v.filter(r => r && r.enabled && r.then) : [];
  };
  loadRules();
  function fireRules(trigger, detail = {}) {
    if (!window.XP?.zhEdition || !rules.length) return;
    for (const r of rules) {
      if (r.trigger !== trigger) continue;
      if (trigger === 'action' && r.actionType && r.actionType !== detail.actionType) continue;
      if (r.keyword && !String(detail.text || '').includes(r.keyword)) continue;
      const now = Date.now();
      if (now - (ruleLastFire.get(r.id) || 0) < 1000) continue;
      ruleLastFire.set(r.id, now);
      const delay = clamp((Number(r.delaySec) || 0) * 1000, 0, 600000);
      setTimeout(async () => {
        ruleExecuting++;
        try { await runAction({...r.then, _rule: true}, token); } catch {}
        ruleExecuting--;
      }, delay);
    }
  }
  // 打开程序/网页：包装 XP.open / XP.openIE（用户手动打开也算）
  const wrapOpeners = () => {
    if (window.XP?.open && !window.XP.open._ruleWrapped) {
      const orig = window.XP.open;
      window.XP.open = function (...args) {
        const out = orig.apply(this, args);
        if (!ruleExecuting) fireRules('open_app', {text: String(args[0] || '')});
        return out;
      };
      window.XP.open._ruleWrapped = true;
    }
    if (window.XP?.openIE && !window.XP.openIE._ruleWrapped) {
      const orig = window.XP.openIE;
      window.XP.openIE = function (url) {
        const out = orig.call(this, url);
        if (!ruleExecuting) fireRules('open_web', {text: String(url || '')});
        return out;
      };
      window.XP.openIE._ruleWrapped = true;
    }
  };
  wrapOpeners();
  setInterval(wrapOpeners, 1000);
  // 自己发出 QQ 消息（q0-chat 广播）：剧本流程 IF 我发出「x」THEN 对方回复
  document.addEventListener('xp-qq-sent', e => {
    if (ruleExecuting) return;
    fireRules('qq_sent', {text: e.detail?.text || ''});
  });
  // 收到 QQ/邮件：队列新增条目（storage 事件带新旧值，条目被收取删除也不漏）
  const seenQueueIds = new Set();
  function queueArrivals(key, trigger, textOf) {
    return e => {
      let arr = [];
      try { arr = JSON.parse(e.newValue || '[]'); } catch {}
      if (!Array.isArray(arr)) return;
      for (const item of arr) {
        if (!item?.id || seenQueueIds.has(key + item.id)) continue;
        seenQueueIds.add(key + item.id);
        if (item._rule) continue;
        fireRules(trigger, {text: textOf(item)});
      }
    };
  }

  async function play(payload) {
    if (!payload || !Array.isArray(payload.actions)) return;
    if (!window.XP?.zhEdition) { // 英文版不执行
      writeState('stopped', {nonce: payload.nonce, reason: 'non-zh'});
      return;
    }
    endPick('cancelled'); // 播放开始先收起取坐标捕获层
    endRecord('cancelled'); // 录制中开始播放则丢弃这段录制
    const tk = ++token; // 新播放先停旧的
    playing = true;
    pos = {x: 512, y: 384};
    const actions = payload.actions;
    writeState('playing', {nonce: payload.nonce, episode: payload.episode || '',
      index: 0, total: actions.length});
    fireRules('play_start', {text: payload.episode || ''});
    for (let i = 0; i < actions.length; i++) {
      const action = actions[i] || {};
      if (action.delay && !await sleep(clamp(action.delay, 0, 600000), tk)) break;
      if (tk !== token) break;
      writeState('playing', {nonce: payload.nonce, episode: payload.episode || '',
        index: i + 1, total: actions.length});
      try { await runAction(action, tk); } catch { /* 单个动作出错不中断整集 */ }
      if (tk === token) fireRules('action', {actionType: action.type,
        text: [action.text, action.subject, action.body, action.url, action.app]
          .filter(Boolean).join(' ')});
      if (tk !== token) break;
    }
    if (tk === token) {
      playing = false;
      hideCursor();
      writeState('done', {nonce: payload.nonce, episode: payload.episode || '',
        index: actions.length, total: actions.length});
      fireRules('play_done', {text: payload.episode || ''});
    }
  }

  function stop() {
    if (!playing) { hideCursor(); return; }
    token++;
    playing = false;
    hideCursor();
    writeState('stopped', {});
  }

  function checkPlay() {
    const payload = load(PLAY_KEY, null);
    if (!payload || !payload.nonce || payload.nonce === lastNonce) return;
    lastNonce = payload.nonce;
    play(payload);
  }
  let lastStop = load(STOP_KEY, null)?.nonce || null;
  function checkStop() {
    const s = load(STOP_KEY, null);
    if (!s || !s.nonce || s.nonce === lastStop) return;
    lastStop = s.nonce;
    stop();
  }

  const onQqQueue = queueArrivals('xp-q0-msg-queue', 'qq_msg', m => m.text || '');
  const onMailQueue = queueArrivals('xp-mail-inject-queue', 'mail_in',
    m => [m.subject, m.body, m.from].filter(Boolean).join(' '));
  window.addEventListener('storage', e => {
    if (e.key === PLAY_KEY) checkPlay();
    if (e.key === STOP_KEY) checkStop();
    if (e.key === RULES_KEY) loadRules();
    if (e.key === 'xp-q0-msg-queue') onQqQueue(e);
    if (e.key === 'xp-mail-inject-queue') onMailQueue(e);
  });
  // 同窗注入 storage 事件不触发，轮询兜底（与导演队列 1s 轮询同思路）
  setInterval(() => { checkPlay(); checkStop(); }, 500);
  // XP 页刚打开时，只播 15 秒内刚下发的（避免刷新重播旧剧本）
  const pending = load(PLAY_KEY, null);
  if (pending?.nonce && Date.now() - (pending.at || 0) < 15000) {
    lastNonce = pending.nonce;
    setTimeout(() => play(pending), 600);
  } else if (pending?.nonce) {
    lastNonce = pending.nonce;
  }
  // ---------- 在当前 XP 界面取坐标（control.html 导演台 -> 本页） ----------
  // 导演台点「取坐标」先经 BroadcastChannel 问哪张 XP 页在开，
  // 本页应答后等它指定（多张 XP 页只选第一张），再在当前界面上
  // 盖透明捕获层：移动看十字线+坐标，点一下把 1024×768 逻辑坐标
  // 回传导演台填回动作；Esc/右键取消。捕获层拦截全部点击，
  // 不会误触发桌面图标/窗口按钮。预览 iframe（deCoordFrame/
  // deCustomFrame）不参与，免得和真桌面抢应答。
  const PICK_CHANNEL = 'xp-director-pick-v1';
  const pickInstance = uid('p');
  let pickBc = null;
  let pendingPick = null;   // 已应答、等导演台指定本页 {id, x, y, timer}
  let activePick = null;    // 捕获层已打开 {id, el, detach[]}
  const pickSay = msg => { try { pickBc?.postMessage(msg); } catch {} };
  const pickEligible = () => !!window.XP?.zhEdition &&
    !['deCoordFrame', 'deCustomFrame'].includes(window.frameElement?.id);
  // 视口指针 -> 1024×768 逻辑坐标：stagePoint 已处理舞台留边/缩放，
  // 再按逻辑分辨率等比折回 1024×768（与自定义录制同一换算）。
  const pickLogical = (clientX, clientY) => {
    const xp = window.XP;
    if (xp?.stagePoint) {
      const p = xp.stagePoint(clientX, clientY);
      return {
        x: Math.round(clamp(p.x * 1024 / (xp.logicalWidth() || 1024), 0, 1024)),
        y: Math.round(clamp(p.y * 768 / (xp.logicalHeight() || 768), 0, 768)),
      };
    }
    const r = document.body.getBoundingClientRect();
    return {
      x: Math.round(clamp((clientX - r.left) / r.width * 1024, 0, 1024)),
      y: Math.round(clamp((clientY - r.top) / r.height * 768, 0, 768)),
    };
  };
  function endPick(status, point) {
    if (!activePick) return;
    const {id, el, detach} = activePick;
    activePick = null;
    detach.forEach(fn => { try { fn(); } catch {} });
    el.remove();
    pickSay({kind: 'pick-result', id, instance: pickInstance, status,
      ...(point || {})});
  }
  function openPick(id, startX, startY) {
    if (activePick) endPick('cancelled');
    const el = document.createElement('div');
    el.className = 'xp-director-pick';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-label', '取坐标');
    el.innerHTML =
      '<div class="xp-director-pick-banner">取坐标：移动鼠标看坐标，' +
      '点一下填回导演台，Esc 取消（点击只取坐标，不会操作 XP）</div>' +
      '<div class="xp-director-pick-line-v"></div>' +
      '<div class="xp-director-pick-line-h"></div>' +
      '<div class="xp-director-pick-marker"></div>' +
      '<div class="xp-director-pick-tip"></div>';
    // 挂在 html 上，避开 body 舞台 zoom，fixed 坐标就是视口坐标
    document.documentElement.appendChild(el);
    const lineV = el.querySelector('.xp-director-pick-line-v');
    const lineH = el.querySelector('.xp-director-pick-line-h');
    const marker = el.querySelector('.xp-director-pick-marker');
    const tip = el.querySelector('.xp-director-pick-tip');
    const show = (clientX, clientY) => {
      const p = pickLogical(clientX, clientY);
      lineV.style.left = clientX + 'px';
      lineH.style.top = clientY + 'px';
      marker.style.left = clientX + 'px';
      marker.style.top = clientY + 'px';
      tip.textContent = `(${p.x}, ${p.y})`;
      tip.style.left = Math.min(clientX + 16,
        window.innerWidth - 96) + 'px';
      tip.style.top = Math.max(clientY - 36, 44) + 'px';
      return p;
    };
    // 初始标记落在动作当前坐标上，先有个参照
    const v = toView(startX || 0, startY || 0);
    show(v.x, v.y);
    const detach = [];
    const on = (type, fn, opts) => {
      el.addEventListener(type, fn, opts);
      detach.push(() => el.removeEventListener(type, fn, opts));
    };
    const onKey = e => {
      e.preventDefault(); e.stopPropagation();
      if (e.key === 'Escape') endPick('cancelled');
    };
    window.addEventListener('keydown', onKey, true);
    detach.push(() => window.removeEventListener('keydown', onKey, true));
    on('mousemove', e => show(e.clientX, e.clientY));
    on('touchmove', e => {
      e.preventDefault();
      const t = e.touches[0];
      if (t) show(t.clientX, t.clientY);
    }, {passive: false});
    // 只认左键点选；右键取消。mousedown 就拦截，桌面收不到任何点击
    on('mousedown', e => {
      e.preventDefault(); e.stopPropagation();
      if (e.button === 2) endPick('cancelled');
    });
    on('click', e => {
      e.preventDefault(); e.stopPropagation();
      endPick('picked', show(e.clientX, e.clientY));
    });
    on('touchend', e => {
      e.preventDefault(); e.stopPropagation();
      const t = e.changedTouches[0];
      if (t) endPick('picked', show(t.clientX, t.clientY));
    });
    on('contextmenu', e => { e.preventDefault(); e.stopPropagation(); });
    on('wheel', e => { e.preventDefault(); e.stopPropagation(); },
      {passive: false});
    on('dblclick', e => { e.preventDefault(); e.stopPropagation(); });
    activePick = {id, el, detach};
    try { window.focus(); } catch {}
  }
  if (typeof BroadcastChannel !== 'undefined') {
    try {
      pickBc = new BroadcastChannel(PICK_CHANNEL);
      pickBc.onmessage = e => {
        const m = e.data || {};
        if (m.kind === 'pick-request' && m.id) {
          if (!pickEligible()) return;
          if (playing || activeRecord) {
            pickSay({kind: 'pick-ack', id: m.id,
              instance: pickInstance, busy: true});
            return;
          }
          clearTimeout(pendingPick?.timer);
          pendingPick = {id: m.id, x: m.x, y: m.y,
            timer: setTimeout(() => { pendingPick = null; }, 6000)};
          pickSay({kind: 'pick-ack', id: m.id, instance: pickInstance});
          return;
        }
        if (m.kind === 'pick-go' && m.id) {
          if (m.instance === pickInstance && pendingPick?.id === m.id) {
            const {x, y} = pendingPick;
            clearTimeout(pendingPick.timer);
            pendingPick = null;
            openPick(m.id, x, y);
          } else if (pendingPick?.id === m.id) {
            clearTimeout(pendingPick.timer);
            pendingPick = null; // 选了别的 XP 页，本页不打开
          }
          return;
        }
        if (m.kind === 'pick-cancel' && m.id) {
          if (pendingPick?.id === m.id) {
            clearTimeout(pendingPick.timer);
            pendingPick = null;
          }
          if (activePick?.id === m.id) endPick('cancelled');
        }
      };
    } catch { pickBc = null; }
  }

  // ---------- 在当前 XP 界面录自定义动作（control.html -> 本页） ----------
  // 与取坐标同一频道握手。录制时只监听不拦截：老大在真实桌面/窗口
  // 上操作，窗口真的打开、按钮真的按下，鼠标/滚轮/键盘事件同时按
  // 1024×768 逻辑坐标记录（格式与预览录制一致，回放同一套）。
  // 悬浮小条显示计时和事件数，点「停止并保存」或导演台那边停止；
  // 小条自身的点击不录进去。取消则整段丢弃。
  let pendingRecord = null;
  let activeRecord = null;
  function endRecord(status) {
    if (!activeRecord) return;
    const rec = activeRecord;
    activeRecord = null;
    clearInterval(rec.timer);
    rec.detach.forEach(fn => { try { fn(); } catch {} });
    rec.bar.remove();
    pickSay({kind: 'record-result', id: rec.id, instance: pickInstance,
      status, events: status === 'done' ? rec.events : [],
      duration: rec.events.at(-1)?.t || 0});
  }
  function openRecord(id) {
    if (activePick) endPick('cancelled');
    if (activeRecord) endRecord('cancelled');
    const bar = document.createElement('div');
    bar.className = 'xp-director-rec-bar';
    bar.setAttribute('role', 'status');
    bar.innerHTML =
      '<span class="xp-director-rec-dot">● 录制中</span>' +
      '<span class="xp-director-rec-state">00:00 · 0 个事件</span>' +
      '<button type="button" data-rec-stop>停止并保存</button>' +
      '<button type="button" data-rec-cancel>取消</button>';
    document.documentElement.appendChild(bar);
    const stateEl = bar.querySelector('.xp-director-rec-state');
    const events = [];
    const startedAt = performance.now();
    const detach = [];
    let lastMove = 0, lastPos = null;
    const now = () => Math.round(performance.now() - startedAt);
    const push = ev => { if (events.length < 8000) events.push(ev); };
    const inBar = e => e.target?.closest?.('.xp-director-rec-bar');
    const on = (type, fn, opts) => {
      document.addEventListener(type, fn, opts);
      detach.push(() => document.removeEventListener(type, fn, opts));
    };
    on('mousemove', e => {
      if (inBar(e)) return;
      const t = now();
      if (t - lastMove < 40) return;
      const p = pickLogical(e.clientX, e.clientY);
      if (lastPos && Math.hypot(p.x - lastPos.x, p.y - lastPos.y) < 3) return;
      lastMove = t; lastPos = p;
      push({t, k: 'm', ...p});
    }, true);
    const mouse = k => e => {
      if (inBar(e)) return;
      push({t: now(), k, ...pickLogical(e.clientX, e.clientY),
        b: clamp(e.button, 0, 2)});
    };
    on('mousedown', mouse('d'), true);
    on('mouseup', mouse('u'), true);
    on('click', mouse('c'), true);
    on('dblclick', mouse('dc'), true);
    on('contextmenu', mouse('ctx'), true);
    on('wheel', e => {
      if (inBar(e)) return;
      push({t: now(), k: 'w', ...pickLogical(e.clientX, e.clientY),
        dy: Math.round(clamp(e.deltaY *
          (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 600 : 1),
          -5000, 5000))});
    }, {capture: true, passive: true});
    const modBits = e => (e.shiftKey ? 1 : 0) | (e.ctrlKey ? 2 : 0) |
      (e.altKey ? 4 : 0) | (e.metaKey ? 8 : 0);
    on('keydown', e => push({t: now(), k: 'kd', key: e.key,
      code: e.code, mod: modBits(e)}), true);
    on('keyup', e => push({t: now(), k: 'ku', key: e.key,
      code: e.code, mod: modBits(e)}), true);
    bar.querySelector('[data-rec-stop]')
      .addEventListener('click', () => endRecord('done'));
    bar.querySelector('[data-rec-cancel]')
      .addEventListener('click', () => endRecord('cancelled'));
    const timer = setInterval(() => {
      const sec = Math.floor((performance.now() - startedAt) / 1000);
      const mm = String(Math.floor(sec / 60)).padStart(2, '0');
      const ss = String(sec % 60).padStart(2, '0');
      stateEl.textContent = `${mm}:${ss} · ${events.length} 个事件`;
      if (sec >= 600) endRecord('done'); // 上限 10 分钟
    }, 200);
    activeRecord = {id, bar, events, detach, timer};
    try { window.focus(); } catch {}
  }
  if (pickBc) {
    const prevOnMessage = pickBc.onmessage;
    pickBc.onmessage = e => {
      const m = e.data || {};
      if (m.kind === 'record-request' && m.id) {
        if (!pickEligible()) return;
        if (playing || activeRecord) {
          pickSay({kind: 'record-ack', id: m.id,
            instance: pickInstance, busy: true});
          return;
        }
        clearTimeout(pendingRecord?.timer);
        pendingRecord = {id: m.id,
          timer: setTimeout(() => { pendingRecord = null; }, 6000)};
        pickSay({kind: 'record-ack', id: m.id, instance: pickInstance});
        return;
      }
      if (m.kind === 'record-go' && m.id) {
        if (m.instance === pickInstance && pendingRecord?.id === m.id) {
          clearTimeout(pendingRecord.timer);
          pendingRecord = null;
          openRecord(m.id);
        } else if (pendingRecord?.id === m.id) {
          clearTimeout(pendingRecord.timer);
          pendingRecord = null;
        }
        return;
      }
      if ((m.kind === 'record-stop' || m.kind === 'record-cancel') && m.id) {
        if (pendingRecord?.id === m.id) {
          clearTimeout(pendingRecord.timer);
          pendingRecord = null;
        }
        if (activeRecord?.id === m.id)
          endRecord(m.kind === 'record-stop' ? 'done' : 'cancelled');
        return;
      }
      prevOnMessage?.(e);
    };
  }

  // ---------- 副屏遥控打字（黄金矿工 -> remote.html） ----------
  // 同一浏览器同源 BroadcastChannel：遥控页发 {kind:'type', text, speed,
  // send, typo}，本页在当前聚焦输入框（QQ 聊天框优先）复用 typeText 走
  // 拼音输入法逐字打出，不动假鼠标/真光标。ping/pong 回连接状态与打字
  // 目标；多个 XP 页时遥控页锁定第一个回 pong 的 instance，只打一个。
  // 排队顺序打；片段播放中先等播完不插队；停止只停遥控打字。
  const REMOTE_CHANNEL = 'xp-remote-type-v1';
  const remoteInstance = uid('x');
  const remoteQueue = [];
  const remoteSeen = new Set();
  let remoteTyping = false;
  let remoteBc = null;
  const remoteSay = msg => { try { remoteBc?.postMessage(msg); } catch {} };
  const remoteTargetName = (t = typeTarget()) => {
    if (!t) return '';
    if (t.classList?.contains('q0c-input')) return 'QQ 聊天输入框';
    return t.placeholder || t.getAttribute?.('aria-label') || '当前输入框';
  };
  async function remotePump() {
    if (remoteTyping) return;
    const job = remoteQueue.shift();
    if (!job) return;
    remoteTyping = true;
    // 片段在播就等它播完，遥控打字不和片段抢输入框
    while (playing) await new Promise(r => setTimeout(r, 200));
    const tk = token;
    remoteSay({kind: 'status', instance: remoteInstance, id: job.id,
      state: 'typing', message: '主屏正在打字（' +
        (remoteTargetName(job.target) || '无目标') + '）'});
    let ok = true;
    try {
      if (job.target ? !job.target.isConnected : !typeTarget()) {
        ok = false;
        remoteSay({kind: 'status', instance: remoteInstance, id: job.id,
          state: 'error', message: '主屏没有可打字的输入框：先点一下要打字的输入框（QQ 聊天框、百度搜索框等）。'});
      } else {
        await typeText({text: job.text, speed: job.speed,
          send: !!job.send, typo: !!job.typo, target: job.target}, tk);
      }
    } catch { ok = false; }
    remoteTyping = false;
    if (ok) remoteSay({kind: 'status', instance: remoteInstance, id: job.id,
      state: tk === token ? 'done' : 'stopped',
      message: tk === token ? '打完了' : '已停止'});
    remotePump();
  }
  if (typeof BroadcastChannel !== 'undefined') {
    try {
      remoteBc = new BroadcastChannel(REMOTE_CHANNEL);
      remoteBc.onmessage = e => {
        const m = e.data || {};
        if (m.kind === 'ping') {
          remoteSay({kind: 'pong', instance: remoteInstance,
            zh: !!window.XP?.zhEdition, target: remoteTargetName(),
            typing: remoteTyping || playing});
          return;
        }
        if (m.instance && m.instance !== remoteInstance) return;
        if (m.kind === 'stop') {
          remoteQueue.length = 0;
          // 只停遥控打字：片段在播时遥控还在排队等，清队列即可，不动 token
          if (remoteTyping && !playing) token++;
          remoteSay({kind: 'status', instance: remoteInstance,
            state: 'stopped', message: '已停止'});
          return;
        }
        if (m.kind !== 'type' || !m.id || remoteSeen.has(m.id)) return;
        remoteSeen.add(m.id);
        if (!window.XP?.zhEdition) {
          remoteSay({kind: 'status', instance: remoteInstance, id: m.id,
            state: 'error', message: '主屏不是中文版，遥控打字只在中文版执行。'});
          return;
        }
        const text = String(m.text || '').slice(0, 2000);
        if (!text.trim()) return;
        remoteQueue.push({id: m.id, text,
          speed: SPEED[m.speed] ? m.speed : 'normal',
          send: m.send, typo: m.typo});
        remoteSay({kind: 'status', instance: remoteInstance, id: m.id,
          state: remoteTyping || playing ? 'queued' : 'typing',
          message: remoteTyping || playing ? '已排队' : '主屏正在打字'});
        remotePump();
      };
    } catch { remoteBc = null; }
  }
  // 连按两下 Ctrl = 执行遥控打字下一条预设台词（拍时不用切副屏）：
  // 台词/进度/设置与 remote.html 共用 localStorage，执行后进度+1 写回，
  // 面板经 storage 事件同步选中行；走同一 remoteQueue/typeText 上屏
  // （拼音逐字+键盘声，Ctrl 本身键盘声已静默）。打进当前聚焦的输入框，
  // 不限 QQ 聊天框：百度搜索框、IE 地址栏、记事本、邮箱等都算；
  // 没有输入框聚焦/没台词/已用完/打字中/播放中/录制取坐标中无动作。
  // 只认物理按键（合成回放不触发）。
  const PRESET_KEY = 'xp-remote-preset-v1';
  const PRESET_SEL_KEY = 'xp-remote-preset-sel-v1';
  const REMOTE_SETTINGS_KEY = 'xp-remote-settings-v1';
  function presetState() {
    let lines = [], sel = 0, settings = {};
    try {
      lines = String(localStorage.getItem(PRESET_KEY) || '')
        .split(/\r?\n/).map(l => l.trim()).filter(Boolean);
      sel = parseInt(localStorage.getItem(PRESET_SEL_KEY), 10) || 0;
      settings = JSON.parse(localStorage.getItem(REMOTE_SETTINGS_KEY) || '{}');
    } catch {}
    return {lines, sel: Math.max(0, sel), settings};
  }
  // 当前聚焦且能打字的输入框；没聚焦返回 null（不回退 QQ 框乱打）
  function focusedInput() {
    const el = document.activeElement;
    if (!el || el.disabled || el.readOnly) return null;
    const ok = el.isContentEditable || el.tagName === 'TEXTAREA' ||
      (el.tagName === 'INPUT' &&
        ['', 'text', 'search', 'url', 'email', 'password', 'tel']
          .includes(el.type));
    return ok && el.getClientRects().length ? el : null;
  }
  function execNextPresetLine(input) {
    if (!window.XP?.zhEdition || !input) return false;
    if (remoteTyping || playing || remoteQueue.length) return false;
    if (typeof activePick !== 'undefined' && activePick) return false;
    if (typeof activeRecord !== 'undefined' && activeRecord) return false;
    const {lines, sel, settings} = presetState();
    if (sel >= lines.length) return false; // 没台词/已用完
    input.focus();
    try { // 光标收到末尾，台词接在已有文字后面打
      if (input.isContentEditable) {
        const range = document.createRange();
        range.selectNodeContents(input);
        range.collapse(false);
        const s = getSelection();
        s.removeAllRanges();
        s.addRange(range);
      } else {
        const end = input.value.length;
        input.setSelectionRange(end, end);
      }
    } catch {}
    remoteQueue.push({id: uid('t'), text: lines[sel].slice(0, 2000),
      speed: SPEED[settings.speed] ? settings.speed : 'normal',
      send: !!settings.send, typo: !!settings.typo, target: input});
    try { localStorage.setItem(PRESET_SEL_KEY, String(sel + 1)); } catch {}
    remoteSay({kind: 'status', instance: remoteInstance,
      state: 'typing',
      message: '主屏正在打字（' + remoteTargetName(input) + '）'});
    remotePump();
    return true;
  }
  // 双击 Ctrl 检测：两次干净的 Ctrl 点按（按下-松开，中间没按别的键），
  // 第二下松开时触发——这样 Ctrl+C/V 等组合在第二下按住期间按了别的键
  // 就作废，不误触；按住不放只算一下（repeat 忽略、长按超 500ms 不算
  // 点按）；两次点按间隔超 450ms 不算连按。
  let ctrlDownAt = 0;      // 当前 Ctrl 按下的时刻，0=没按住
  let ctrlTapClean = false; // 本次按住期间没按过别的键
  let lastCtrlTapAt = 0;   // 上一次干净点按松开的时刻
  document.addEventListener('keydown', e => {
    if (!e.isTrusted) return;
    if (e.key !== 'Control') { // 别的键：本次按住作废，连按序列清零
      ctrlTapClean = false;
      lastCtrlTapAt = 0;
      return;
    }
    if (e.repeat || ctrlDownAt) return; // 按住不放只算一下
    ctrlDownAt = performance.now();
    ctrlTapClean = !e.altKey && !e.metaKey && !e.shiftKey;
  }, true);
  document.addEventListener('keyup', e => {
    if (!e.isTrusted || e.key !== 'Control' || !ctrlDownAt) return;
    const now = performance.now();
    const cleanTap = ctrlTapClean && now - ctrlDownAt <= 500;
    ctrlDownAt = 0;
    ctrlTapClean = false;
    if (!cleanTap) { lastCtrlTapAt = 0; return; }
    if (now - lastCtrlTapAt <= 450) {
      lastCtrlTapAt = 0; // 触发后清零，第三下重新起算
      execNextPresetLine(focusedInput());
    } else {
      lastCtrlTapAt = now;
    }
  }, true);
  // 切走窗口时 Ctrl 松开事件可能丢，回来别误判成连按
  window.addEventListener('blur', () => {
    ctrlDownAt = 0;
    ctrlTapClean = false;
    lastCtrlTapAt = 0;
  });
  window.__xpDirectorPlayer = {play, stop, segmentText, playCustom, fireRules, loadRules,
    remoteInstance, pickLogical, get playing() { return playing; },
    get picking() { return !!activePick; },
    get recording() { return !!activeRecord; },
    get remoteTyping() { return remoteTyping; }};
})();
