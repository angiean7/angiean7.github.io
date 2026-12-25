'use strict';
/* 导演分段播放器（XP 端）：control.html「分段编辑器」把
   {nonce, episode, actions:[...]} 写进同源 localStorage xp-director-play，
   本页 storage 事件即时收取（另加 500ms 轮询兜底同窗注入），顺序执行：
   假鼠标平滑移动/点击涟漪+真实派发、自动打字逐字上屏、来消息/群消息/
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

  // 逻辑坐标 -> 视口坐标（1024×768 基准等比映射，越界钳制）
  const toView = (x, y) => ({
    x: clamp(x, 0, 1024) / 1024 * window.innerWidth,
    y: clamp(y, 0, 768) / 768 * window.innerHeight,
  });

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
    const v = toView(pos.x, pos.y);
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

  async function moveMouse(x, y, duration, tk) {
    const from = {...pos};
    const to = {x: clamp(x, 0, 1024), y: clamp(y, 0, 768)};
    showCursor();
    const dur = clamp(duration ?? 600, 0, 10000);
    if (!dur) { pos = to; showCursor(); return tk === token; }
    const start = performance.now();
    return new Promise(resolve => {
      const frame = now => {
        if (tk !== token) return resolve(false);
        const t = Math.min(1, (now - start) / dur);
        const e = t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; // easeInOut
        pos = {x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e};
        showCursor();
        if (t < 1) requestAnimationFrame(frame); else resolve(true);
      };
      requestAnimationFrame(frame);
    });
  }

  function ripple(x, y) {
    const v = toView(x, y);
    const r = document.createElement('div');
    r.className = 'xp-director-ripple';
    r.style.left = v.x + 'px'; r.style.top = v.y + 'px';
    document.body.appendChild(r);
    setTimeout(() => r.remove(), 500);
  }

  function dispatchClick(x, y, dbl) {
    const v = toView(x, y);
    ripple(x, y);
    const el = document.elementFromPoint(v.x, v.y);
    if (!el) return;
    const opts = {bubbles: true, cancelable: true, view: window,
      clientX: v.x, clientY: v.y, button: 0, buttons: 1};
    const once = () => {
      el.dispatchEvent(new PointerEvent('pointerdown', {...opts, pointerId: 1, pointerType: 'mouse'}));
      el.dispatchEvent(new MouseEvent('mousedown', opts));
      el.dispatchEvent(new PointerEvent('pointerup', {...opts, buttons: 0, pointerId: 1, pointerType: 'mouse'}));
      el.dispatchEvent(new MouseEvent('mouseup', {...opts, buttons: 0}));
      el.dispatchEvent(new MouseEvent('click', {...opts, buttons: 0}));
    };
    once();
    if (dbl) { once(); el.dispatchEvent(new MouseEvent('dblclick', {...opts, buttons: 0, detail: 2})); }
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

  async function typeText(action, tk) {
    const target = typeTarget();
    if (!target) return; // 打字目标不存在：跳过该动作继续播
    target.focus();
    const text = String(action.text || '');
    const perChar = clamp(action.perChar ?? 90, 0, 2000);
    for (const ch of text) {
      if (tk !== token) return;
      if (target.isContentEditable) {
        if (!document.execCommand('insertText', false, ch)) {
          target.appendChild(document.createTextNode(ch));
          const sel = getSelection(), range = document.createRange();
          range.selectNodeContents(target); range.collapse(false);
          sel.removeAllRanges(); sel.addRange(range);
        }
      } else {
        const s = target.selectionStart ?? target.value.length;
        const e = target.selectionEnd ?? s;
        target.setRangeText(ch, s, e, 'end');
      }
      target.dispatchEvent(new InputEvent('input', {bubbles: true, data: ch, inputType: 'insertText'}));
      if (perChar && !await sleep(perChar, tk)) return;
    }
    if (action.send) {
      target.dispatchEvent(new KeyboardEvent('keydown',
        {key: 'Enter', code: 'Enter', bubbles: true, cancelable: true}));
      target.dispatchEvent(new KeyboardEvent('keyup',
        {key: 'Enter', code: 'Enter', bubbles: true, cancelable: true}));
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
            {id: uid('q'), friendId: action.friendId, text, time: Date.now()});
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
          threadId: id, inReplyTo: '',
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
        if (await moveMouse(action.x, action.y, 280, tk))
          dispatchClick(action.x, action.y, false);
        break;
      case 'dblclick':
        if (await moveMouse(action.x, action.y, 280, tk))
          dispatchClick(action.x, action.y, true);
        break;
      case 'type_text':
        await typeText(action, tk);
        break;
      case 'key': {
        const key = action.key === 'Escape' ? 'Escape' : 'Enter';
        const el = document.activeElement || document.body;
        el.dispatchEvent(new KeyboardEvent('keydown',
          {key, code: key, bubbles: true, cancelable: true}));
        el.dispatchEvent(new KeyboardEvent('keyup',
          {key, code: key, bubbles: true, cancelable: true}));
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

  async function play(payload) {
    if (!payload || !Array.isArray(payload.actions)) return;
    if (!window.XP?.zhEdition) { // 英文版不执行
      writeState('stopped', {nonce: payload.nonce, reason: 'non-zh'});
      return;
    }
    const tk = ++token; // 新播放先停旧的
    playing = true;
    pos = {x: 512, y: 384};
    const actions = payload.actions;
    writeState('playing', {nonce: payload.nonce, episode: payload.episode || '',
      index: 0, total: actions.length});
    for (let i = 0; i < actions.length; i++) {
      const action = actions[i] || {};
      if (action.delay && !await sleep(clamp(action.delay, 0, 600000), tk)) break;
      if (tk !== token) break;
      writeState('playing', {nonce: payload.nonce, episode: payload.episode || '',
        index: i + 1, total: actions.length});
      try { await runAction(action, tk); } catch { /* 单个动作出错不中断整集 */ }
      if (tk !== token) break;
    }
    if (tk === token) {
      playing = false;
      hideCursor();
      writeState('done', {nonce: payload.nonce, episode: payload.episode || '',
        index: actions.length, total: actions.length});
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

  window.addEventListener('storage', e => {
    if (e.key === PLAY_KEY) checkPlay();
    if (e.key === STOP_KEY) checkStop();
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
  window.__xpDirectorPlayer = {play, stop, get playing() { return playing; }};
})();
