'use strict';
(() => {
  // 真实办公鼠标录音 click 音效（中文系统专属，我们加的功能；英文系统恢复原样不响）。
  // 全局检测鼠标活动：只在 pointerdown 播按下音，松开不播（按下+松开连起来太久，
  // 老大定的：单击一声按下、双击自然两次按下两声，不另加双击音）；左/中/右键都响，
  // 拖拽移动不连响只一声，快速连点 clone 叠音不互相截断。
  // 松开音素材文件保留在素材库，只是不再调用。
  // 只听不拦：capture + passive，不 preventDefault、不 stopPropagation，
  // 右键菜单/拖拽/双击等原点击逻辑完全不受影响。
  // 只认 pointerType 为 mouse/pen，触摸 tap 不响（避免手机点屏冒充鼠标声；
  // 用 Pointer Events 而非 mousedown，也天然避开触摸合成的鼠标事件）。
  const DOWN = 'assets/mouse/mouse-down.mp3';
  const DOWN_VOLUME = 0.6; // 按下音量（老大觉得 0.75 有点大，调小）

  const zhEdition = () => (window.XP ? XP.zhEdition : window.XP_I18N?.isChinese);
  const isMouseLike = e => e.pointerType === 'mouse' || e.pointerType === 'pen';

  // 预加载按下音，首击不延迟；播放时 cloneNode 叠音。
  let base = null;
  function preload() {
    if (base) return;
    base = new Audio(DOWN);
    base.preload = 'auto';
    base.load();
  }

  function play() {
    const a = base ? base.cloneNode() : new Audio(DOWN);
    a.volume = DOWN_VOLUME;
    // pointerdown 本身是用户手势，浏览器允许出声；被策略拒绝时静默忽略。
    a.play()?.catch(() => {});
  }

  window.addEventListener('pointerdown', e => {
    if (!zhEdition() || !isMouseLike(e)) return;
    preload();
    play();
  }, {capture: true, passive: true});

  // 中文系统打开即预加载；英文切回中文时补预加载。
  if (zhEdition()) preload();
  document.addEventListener('xp-language-changed', () => { if (zhEdition()) preload(); });
})();
