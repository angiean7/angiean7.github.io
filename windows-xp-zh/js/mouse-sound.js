'use strict';
(() => {
  // 真实办公鼠标录音 click 音效（中文系统专属，我们加的功能；英文系统恢复原样不响）。
  // 全局检测鼠标活动：pointerdown 播按下音、pointerup 播松开音，左/中/右键都响；
  // 拖拽移动不连响，只按下、松开各一次；快速连点 clone 叠音不互相截断。
  // 只听不拦：capture + passive，不 preventDefault、不 stopPropagation，
  // 右键菜单/拖拽/双击等原点击逻辑完全不受影响。
  // 只认 pointerType 为 mouse/pen，触摸 tap 不响（避免手机点屏冒充鼠标声；
  // 用 Pointer Events 而非 mousedown，也天然避开触摸合成的鼠标事件）。
  const DOWN = 'assets/mouse/mouse-down.mp3';
  const UP = 'assets/mouse/mouse-up.mp3';
  const DOWN_VOLUME = 0.75; // 按下音量（原 0.5 放大 50%）
  const UP_VOLUME = 0.6;    // 松开音量（原 0.4 放大 50%）

  const zhEdition = () => (window.XP ? XP.zhEdition : window.XP_I18N?.isChinese);
  const isMouseLike = e => e.pointerType === 'mouse' || e.pointerType === 'pen';

  // 预加载按下/松开两段，首击不延迟；播放时 cloneNode 叠音。
  const cache = new Map();
  let preloaded = false;
  function preload() {
    if (preloaded) return;
    preloaded = true;
    for (const src of [DOWN, UP]) {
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
    // pointerdown 本身是用户手势，浏览器允许出声；被策略拒绝时静默忽略。
    a.play()?.catch(() => {});
  }

  const held = new Set(); // 按住中的键（button 0左/1中/2右），松开只给真按下过的键播 up

  window.addEventListener('pointerdown', e => {
    if (!zhEdition() || !isMouseLike(e)) return;
    preload();
    held.add(e.button);
    play(DOWN, DOWN_VOLUME);
  }, {capture: true, passive: true});

  window.addEventListener('pointerup', e => {
    if (!isMouseLike(e)) return;
    if (!held.delete(e.button)) return;
    if (!zhEdition()) return;
    play(UP, UP_VOLUME);
  }, {capture: true, passive: true});

  // 按住拖出窗口外松开等异常结束：清掉按住状态，不补播松开音，
  // 免得下一次正常松开被误吞或凭空多响一声。
  window.addEventListener('pointercancel', e => { held.delete(e.button); }, {capture: true, passive: true});
  window.addEventListener('blur', () => held.clear());

  // 中文系统打开即预加载；英文切回中文时补预加载。
  if (zhEdition()) preload();
  document.addEventListener('xp-language-changed', () => { if (zhEdition()) preload(); });
})();
