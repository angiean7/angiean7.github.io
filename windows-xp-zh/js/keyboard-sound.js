'use strict';
(() => {
  // 羊驼轴键盘打字音效（中文系统专属，我们加的功能；英文系统恢复原样不响）。
  // 全局检测物理键盘动作：keydown 播按下音、keyup 播回弹音，
  // 回车/空格/退格单独分开，其余键普通键 5 个变体轮换不连重复。
  // 只听不拦：capture + passive，不 preventDefault、不 stopPropagation，
  // 输入框/IME 组词/游戏快捷键的原逻辑完全不受影响。
  const BASE = 'assets/keyboard/alpaca/';
  const PRESS = {
    generic: [0, 1, 2, 3, 4].map(i => `${BASE}press/GENERIC_R${i}.mp3`),
    space: `${BASE}press/SPACE.mp3`,
    enter: `${BASE}press/ENTER.mp3`,
    backspace: `${BASE}press/BACKSPACE.mp3`
  };
  const RELEASE = {
    generic: `${BASE}release/GENERIC.mp3`,
    space: `${BASE}release/SPACE.mp3`,
    enter: `${BASE}release/ENTER.mp3`,
    backspace: `${BASE}release/BACKSPACE.mp3`
  };
  const PRESS_VOLUME = 1.0; // 普通键/空格/回车按下（老大觉得有点小，调大）
  const RELEASE_VOLUME = 0.8;
  const BACKSPACE_PRESS_VOLUME = 0.65; // 退格单独调小（老大觉得退格声有点大）
  const BACKSPACE_RELEASE_VOLUME = 0.5;
  const REPEAT_MIN_MS = 50; // 长按 repeat 节流，防爆音

  const zhEdition = () => (window.XP ? XP.zhEdition : window.XP_I18N?.isChinese);

  // 预加载 12 个音效，首击不延迟；播放时 cloneNode 叠音，快速连打不互相截断。
  const cache = new Map();
  let preloaded = false;
  function preload() {
    if (preloaded) return;
    preloaded = true;
    const files = [...PRESS.generic, PRESS.space, PRESS.enter, PRESS.backspace,
      RELEASE.generic, RELEASE.space, RELEASE.enter, RELEASE.backspace];
    for (const src of files) {
      const a = new Audio(src);
      a.preload = 'auto';
      a.load();
      cache.set(src, a);
    }
  }

  function play(src, volume) {
    const base = cache.get(src);
    const a = base ? base.cloneNode() : new Audio(src);
    a.volume = volume;
    // keydown 本身是用户手势，浏览器允许出声；被策略拒绝时静默忽略。
    a.play()?.catch(() => {});
  }

  // 回车/空格/退格单独分开（小键盘回车算回车）；其余一切键都是普通键。
  function classify(e) {
    const code = e.code || '';
    if (code === 'Enter' || code === 'NumpadEnter' || e.key === 'Enter') return 'enter';
    if (code === 'Space' || e.key === ' ' || e.key === 'Spacebar') return 'space';
    if (code === 'Backspace' || e.key === 'Backspace') return 'backspace';
    return 'generic';
  }

  let lastGeneric = -1;
  function genericPressSrc() {
    let i;
    do { i = Math.floor(Math.random() * PRESS.generic.length); } while (i === lastGeneric);
    lastGeneric = i;
    return PRESS.generic[i];
  }

  const held = new Set(); // 按住中的键（code 或 key），keyup 只给真按下过的键播回弹
  let lastRepeatAt = 0;

  window.addEventListener('keydown', e => {
    if (!zhEdition()) return;
    preload();
    const id = e.code || e.key;
    if (e.repeat) {
      const now = performance.now();
      if (now - lastRepeatAt < REPEAT_MIN_MS) return; // 长按节流
      lastRepeatAt = now;
    } else {
      held.add(id);
      lastRepeatAt = performance.now();
    }
    const kind = classify(e);
    play(kind === 'generic' ? genericPressSrc() : PRESS[kind],
      kind === 'backspace' ? BACKSPACE_PRESS_VOLUME : PRESS_VOLUME);
  }, {capture: true, passive: true});

  window.addEventListener('keyup', e => {
    if (!zhEdition()) return;
    const id = e.code || e.key;
    if (!held.delete(id)) return;
    const kind = classify(e);
    play(RELEASE[kind], kind === 'backspace' ? BACKSPACE_RELEASE_VOLUME : RELEASE_VOLUME);
  }, {capture: true, passive: true});

  // 中文系统打开即预加载；英文切回中文时补预加载。
  if (zhEdition()) preload();
  document.addEventListener('xp-language-changed', () => { if (zhEdition()) preload(); });
})();
