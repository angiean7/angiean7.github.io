'use strict';
(() => {
  // 羊驼轴键盘打字音效（中文系统专属，我们加的功能；英文系统恢复原样不响）。
  // 全局检测物理键盘动作：keydown 播按下音、keyup 播回弹音，
  // 回车/空格/退格单独分开，其余键普通键 5 个变体轮换不连重复。
  // 快捷键操作不响：Alt/Ctrl/Meta 组合（如 Alt+T 唤醒遥控打字面板）和
  // Esc 收起面板都是导演操作，主角没在打字，响了穿帮；正常打字、
  // 遥控打字上屏的合成按键（无 Alt/Ctrl/Meta）照常响。
  // 导演台「键盘声」开关（localStorage xp-keyboard-sound-muted）mute 后，
  // 老大物理键盘（isTrusted）完全不响；遥控上屏/导演台自动打字是
  // dispatchEvent 合成按键（isTrusted=false），那是主角打字声，照常响。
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
  // HTMLAudio volume 已顶格1.0，老大要明显放大：Web Audio 总增益+45%，
  // 等效按下1.45/松开1.16/退格按下0.9425/退格松开0.725，键别比例不变。
  const MASTER_GAIN = 1.45;
  const LIMITER = {knee: 0.7, ceiling: 0.98}; // WaveShaper软限幅：0.7以下线性直通，以上渐近0.98
  const REPEAT_MIN_MS = 50; // 长按 repeat 节流，防爆音

  const zhEdition = () => (window.XP ? XP.zhEdition : window.XP_I18N?.isChinese);

  // 预加载并解码 12 个音效，首击不延迟；每次新建 BufferSource 叠音，
  // 快速连打不互相截断。链路：source -> GainNode(键别音量×1.45)
  // -> WaveShaper 软限幅 -> destination，单键线性放大1.45倍、叠音峰值不削波。
  // （试过DynamicsCompressor，其makeup增益会把低电平键盘样本反而压小，弃用。）
  const buffers = new Map();
  const fallbackCache = new Map();
  let preloaded = false;
  let audioCtx = null;
  let limiter = null;
  function ensureAudio() {
    if (audioCtx) return audioCtx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    audioCtx = new AC();
    limiter = audioCtx.createWaveShaper();
    const curve = new Float32Array(2048);
    for (let i = 0; i < curve.length; i++) {
      const x = i / (curve.length - 1) * 2 - 1;
      const a = Math.abs(x);
      curve[i] = a <= LIMITER.knee ? x
        : Math.sign(x) * (LIMITER.knee + (LIMITER.ceiling - LIMITER.knee) *
          Math.tanh((a - LIMITER.knee) / (LIMITER.ceiling - LIMITER.knee)));
    }
    limiter.curve = curve;
    limiter.oversample = '4x';
    limiter.connect(audioCtx.destination);
    // 供验证读取增益/限幅参数，不参与播放逻辑
    window.__q0KeyboardAudio = {
      masterGain: MASTER_GAIN,
      effective: {
        press: PRESS_VOLUME * MASTER_GAIN,
        release: RELEASE_VOLUME * MASTER_GAIN,
        backspacePress: BACKSPACE_PRESS_VOLUME * MASTER_GAIN,
        backspaceRelease: BACKSPACE_RELEASE_VOLUME * MASTER_GAIN
      },
      limiter: {...LIMITER},
      contextState: () => audioCtx.state
    };
    return audioCtx;
  }
  function preload() {
    if (preloaded) return;
    preloaded = true;
    const files = [...PRESS.generic, PRESS.space, PRESS.enter, PRESS.backspace,
      RELEASE.generic, RELEASE.space, RELEASE.enter, RELEASE.backspace];
    const ctx = ensureAudio();
    for (const src of files) {
      const a = new Audio(src);
      a.preload = 'auto';
      a.load();
      fallbackCache.set(src, a);
      if (ctx) {
        fetch(src).then(r => r.arrayBuffer())
          .then(data => ctx.decodeAudioData(data))
          .then(buffer => buffers.set(src, buffer))
          .catch(() => {}); // 解码失败走 HTMLAudio 兜底
      }
    }
  }

  function play(src, volume) {
    const ctx = ensureAudio();
    const buffer = buffers.get(src);
    if (ctx && buffer && limiter) {
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      const gain = ctx.createGain();
      gain.gain.value = volume * MASTER_GAIN;
      source.connect(gain);
      gain.connect(limiter);
      source.start();
      return;
    }
    // Web Audio 不可用/尚未解码完：HTMLAudio 兜底，音量封顶1.0不报错
    const base = fallbackCache.get(src);
    const a = base ? base.cloneNode() : new Audio(src);
    a.volume = Math.min(1, volume * MASTER_GAIN);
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
  const silentHeld = new Set(); // 静默按下的快捷键，松开时也不播回弹
  let lastRepeatAt = 0;

  // Alt/Ctrl/Meta 本身及其组合、Esc 都是快捷键操作，不发打字声。
  // Shift 不算：打大写/标点要按 Shift，那是真打字。
  function isSilentShortcut(e) {
    return e.altKey || e.ctrlKey || e.metaKey || e.key === 'Escape';
  }

  // 导演台 mute 开关：状态存 localStorage，storage 事件跨窗口同步
  // （导演台和 XP 页是不同窗口）；默认开，不改变原有行为。
  const MUTE_KEY = 'xp-keyboard-sound-muted';
  const readMuted = () => {
    try { return localStorage.getItem(MUTE_KEY) === '1'; } catch { return false; }
  };
  let physicalMuted = readMuted();
  window.addEventListener('storage', e => {
    if (e.key === MUTE_KEY) physicalMuted = e.newValue === '1';
  });
  // mute 只管物理键盘；合成按键（遥控上屏/自动打字）是主角打字声，不 mute
  const isMutedPhysical = e => physicalMuted && e.isTrusted;

  window.addEventListener('keydown', e => {
    if (!zhEdition()) return;
    const id = e.code || e.key;
    if (isSilentShortcut(e) || isMutedPhysical(e)) { silentHeld.add(id); return; }
    preload();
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
    // 快捷键松开不响（Alt 松开时 altKey 已是 false，靠 silentHeld 认）
    if (silentHeld.delete(id)) return;
    // 按下时没 mute、松开前被 mute 的物理键，回弹也不响
    if (isMutedPhysical(e)) { held.delete(id); return; }
    if (!held.delete(id)) return;
    const kind = classify(e);
    play(RELEASE[kind], kind === 'backspace' ? BACKSPACE_RELEASE_VOLUME : RELEASE_VOLUME);
  }, {capture: true, passive: true});

  // 中文系统打开即预加载；英文切回中文时补预加载。
  if (zhEdition()) preload();
  document.addEventListener('xp-language-changed', () => { if (zhEdition()) preload(); });
})();
