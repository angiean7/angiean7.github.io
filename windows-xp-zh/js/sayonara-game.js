'use strict';
(() => {
  // 《对你说再见》游戏窗口：双击桌面图标打开，标题/右键菜单是 GBK 乱码
  // （中文 GBK 字节按西欧编码显示，如 对你说再见 -> ¶ÔÄãËµÔÙ¼û）。
  // 游戏画面是用户自己录制的视频：上传入口在 我的文档/个人 的
  // 「对你说再见-游戏录像.mp4」文件位（与好友联系人.txt 同目录），
  // 双击该文件选视频（或把视频拖到上传窗口/游戏窗口）即存入 IndexedDB
  // （视频太大不进 localStorage 存档），之后双击游戏图标窗口内立即播放；
  // 没上传时窗口全黑。只中文版。
  const XP = window.XP;
  if (!XP || !XP.zhEdition) return;
  const {$, esc, state} = XP;
  const FILE_ID = 'video-sayonara';
  const FILE_NAME = '对你说再见-游戏录像.mp4';
  const TITLE = '¶ÔÄãËµÔÙ¼ûSayonara wo oshiete';
  // 右键菜单 11 项（对照桌面「右键备忘录.txt」顺序，乱码为 GBK->cp1252）
  const MENU = [
    'ÂÔ¹ýÎÄ×Ö',      // 略过文字
    'Ïû³ýÎÄ×Ö',      // 消除文字
    '±£´æµµ°¸',      // 保存档案 >
    '¶ÁÈ¡µµ°¸',      // 读取档案 >
    'ÒôÁ¿Éè¶¨',      // 音量设定 >
    'ÓïÒôÉè¶¨',      // 语音设定 >
    '»­ÃæÉè¶¨',      // 画面设定 >
    'Ñ¡ÔñÉè¶¨',      // 选择设定
    'ÎÄ×ÖËÙ¶È',      // 文字速度 >
    '×Ô¶¯Ç°½ø',      // 自动前进 >
    '½áÊøÓÎÏ·'       // 结束游戏
  ];

  // 首次播种视频文件位到 我的文档/个人，删了不恢复。
  if (!state.sayonaraVideoAdded) {
    if (!state.files.some(f => f.id === FILE_ID)) {
      const personal = state.files.find(f => f.id === 'folder-personal' && !f.deleted);
      state.files.push({id: FILE_ID, name: FILE_NAME, type: 'video',
        parent: personal ? 'folder-personal' : 'documents', modified: Date.now()});
    }
    state.sayonaraVideoAdded = true;
    XP.persist();
  }

  // ---- IndexedDB 存视频 Blob ----
  const DB_NAME = 'xp-sayonara-game', STORE = 'video', KEY = 'game-video';
  const openDb = () => new Promise((resolve, reject) => {
    if (!window.indexedDB) { reject(new Error('no indexedDB')); return; }
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  const idb = (mode, run) => openDb().then(db => new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const req = run(tx.objectStore(STORE));
    tx.oncomplete = () => { db.close(); resolve(req?.result); };
    tx.onerror = () => { db.close(); reject(tx.error); };
  }));
  const loadVideo = () => idb('readonly', store => store.get(KEY)).catch(() => null);
  const saveVideo = record => idb('readwrite', store => store.put(record, KEY));

  const isVideoFile = file => !!file && (/^video\//.test(file.type || '') ||
    /\.(mp4|webm|mov|m4v)$/i.test(file.name || ''));

  async function acceptVideo(file) {
    if (!isVideoFile(file)) {
      XP.notify('对你说再见', '请选择视频文件（mp4 / webm / mov）。');
      return false;
    }
    try {
      await saveVideo({blob: file, name: file.name, type: file.type, size: file.size, savedAt: Date.now()});
    } catch {
      XP.notify('对你说再见', '视频保存失败，浏览器存储空间可能不足。');
      return false;
    }
    const entry = state.files.find(f => f.id === FILE_ID);
    if (entry) { entry.modified = Date.now(); XP.persist(); }
    document.dispatchEvent(new CustomEvent('xp-files-changed'));
    XP.notify('对你说再见', `游戏录像已上传（${file.name}），双击桌面图标即可播放。`);
    return true;
  }

  // ---- 上传窗口（双击 个人 里的视频文件位打开） ----
  XP.register('sayonara-upload', () => {
    if (XP.singleton('sayonara-upload')) return;
    const w = XP.createWindow({title: FILE_NAME, icon: 'sayonara', app: 'sayonara-upload', width: 460, height: 300});
    w.body.innerHTML = `<div class="sayonara-upload">
      <p>把录制好的游戏视频上传到这里，之后双击桌面「对你说再见」图标，窗口里就会立即播放这段视频。没有上传时游戏窗口是黑的。</p>
      <p class="sayonara-upload-status" data-status>正在读取…</p>
      <label class="settings-field"><span>选择视频文件（mp4 / webm / mov）</span>
      <input type="file" accept="video/*,.mp4,.webm,.mov,.m4v" data-video-file></label>
      <p class="sayonara-upload-hint">也可以把视频文件直接拖到这个窗口里。视频保存在浏览器本地，不会上传到任何服务器。</p>
    </div>`;
    const status = $('[data-status]', w.body), input = $('[data-video-file]', w.body);
    const refresh = async () => {
      const record = await loadVideo();
      status.textContent = record
        ? `已上传：${record.name}（${(record.size / 1048576).toFixed(1)} MB），重新选择可替换。`
        : '还没有上传视频，游戏窗口打开是黑的。';
    };
    refresh();
    input.onchange = async () => { if (input.files[0] && await acceptVideo(input.files[0])) refresh(); input.value = ''; };
    w.body.addEventListener('dragover', e => e.preventDefault());
    w.body.addEventListener('drop', async e => {
      e.preventDefault();
      const file = e.dataTransfer?.files?.[0];
      if (file && await acceptVideo(file)) refresh();
    });
    return w;
  });

  // ---- 游戏窗口 ----
  XP.register('sayonara', () => {
    if (XP.singleton('sayonara')) return;
    const w = XP.createWindow({title: TITLE, icon: 'sayonara', app: 'sayonara',
      width: 646, height: 509, minWidth: 326, minHeight: 269});
    w.body.innerHTML = `<div class="sayonara-stage">
      <video class="sayonara-video" playsinline preload="auto"></video>
      <div class="sayonara-saved" hidden>±£´æÍê³É</div>
    </div>`;
    const stage = $('.sayonara-stage', w.body);
    const video = $('.sayonara-video', w.body);
    const savedTip = $('.sayonara-saved', w.body);
    let objectUrl = null, savedTimer = null;
    const settings = {volume: 1, voice: true, textSpeed: 'ÆÕÍ¨', auto: false};

    const showSaved = () => {
      savedTip.hidden = false;
      clearTimeout(savedTimer);
      savedTimer = setTimeout(() => { savedTip.hidden = true; }, 1200);
    };
    // 上传录像音量放大一倍：video.volume 上限 1，走 WebAudio 增益 2x，
    // 音量菜单大/中/小相应为 2 / 1.2 / 0.6，语音关为 0；
    // WebAudio 不可用时退回 video.volume（最大 1）。
    const VOLUME_BOOST = 2;
    let audioCtx = null, gainNode = null;
    const ensureAudio = () => {
      if (gainNode) return true;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      try {
        audioCtx = new AC();
        const source = audioCtx.createMediaElementSource(video);
        gainNode = audioCtx.createGain();
        source.connect(gainNode);
        gainNode.connect(audioCtx.destination);
        return true;
      } catch { audioCtx = null; gainNode = null; return false; }
    };
    const applyVolume = () => {
      const level = settings.voice ? settings.volume : 0;
      if (ensureAudio()) {
        video.volume = 1;
        gainNode.gain.value = level * VOLUME_BOOST;
        if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
      } else {
        video.volume = Math.min(1, level);
      }
    };
    video.addEventListener('play', applyVolume);

    loadVideo().then(record => {
      if (!record?.blob || !w.el.isConnected) return; // 没上传：窗口保持全黑
      objectUrl = URL.createObjectURL(record.blob);
      video.src = objectUrl;
      applyVolume();
      video.play().catch(() => { /* 自动播放被拦时等用户点一下画面 */ });
    });
    w.cleanup.push(() => {
      clearTimeout(savedTimer);
      video.pause();
      if (audioCtx) audioCtx.close().catch(() => {});
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    });
    // 左键点画面暂停/继续（没视频时无动作）
    stage.addEventListener('click', () => {
      if (!video.src) return;
      applyVolume(); // 用户手势里恢复 AudioContext，避免增益链静音
      if (video.paused) video.play().catch(() => {}); else video.pause();
    });
    // 把视频拖进游戏窗口也可直接换上
    stage.addEventListener('dragover', e => e.preventDefault());
    stage.addEventListener('drop', async e => {
      e.preventDefault();
      const file = e.dataTransfer?.files?.[0];
      if (!file || !await acceptVideo(file)) return;
      const record = await loadVideo();
      if (!record?.blob) return;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      objectUrl = URL.createObjectURL(record.blob);
      video.src = objectUrl;
      applyVolume();
      video.play().catch(() => {});
    });

    // 保存/读取档案：15 个槽位，默认全没数据（0000/00/00(00:00) £-£-…），
    // 点槽位保存现在系统时间 + 随便编的乱码进度，有数据的排在上面，持久化。
    const SLOT_COUNT = 15;
    const EMPTY_LABEL = '0000/00/00(00:00) £-£-£-£-£-£-£-£-£-£-';
    const saves = () => {
      if (!Array.isArray(state.sayonaraSaves)) state.sayonaraSaves = [];
      return state.sayonaraSaves;
    };
    const pad = n => String(n).padStart(2, '0');
    const slotLabel = save => {
      if (!save) return EMPTY_LABEL;
      const d = new Date(save.time);
      return `${d.getFullYear()}/${pad(d.getMonth() + 1)}/${pad(d.getDate())}(${pad(d.getHours())}:${pad(d.getMinutes())}) ${save.progress}`;
    };
    const fakeProgress = () => {
      const chars = 'µÚÈýÕÂµÄ»ØÒäÑ§Ð£ÎÝ¶¥·Å¿ÎºóµÄÔ¼¶¨É£µº';
      let text = '';
      for (let i = 0; i < 10; i++) text += chars[Math.floor(Math.random() * chars.length)];
      return text;
    };
    const saveSlots = () => Array.from({length: SLOT_COUNT}, (_, i) => ({
      label: slotLabel(saves()[i]),
      action: () => {
        saves()[i] = {time: XP.nowMs(), progress: fakeProgress()};
        // 有数据的排上面：已存槽位按时间新到旧在前，空槽位在后
        state.sayonaraSaves = saves().filter(Boolean).sort((a, b) => b.time - a.time);
        XP.persist();
        showSaved();
      }
    }));
    const loadSlots = () => Array.from({length: SLOT_COUNT}, (_, i) => ({
      label: slotLabel(saves()[i]),
      action: () => {
        if (!saves()[i]) return; // 没数据的槽位点了没反应
        if (video.src) { video.currentTime = 0; video.play().catch(() => {}); }
      }
    }));
    const pick = (options, current, apply) => options.map(([label, value]) => ({
      label, checked: current() === value, action: () => apply(value)
    }));
    stage.addEventListener('contextmenu', e => {
      e.preventDefault();
      e.stopPropagation();
      XP.menu([
        {label: MENU[0], action: () => { if (video.src) video.currentTime = Math.min(video.duration || 0, video.currentTime + 10); }},
        null,
        {label: MENU[1], action: () => { /* 消除文字：录像画面不变，菜单收起即是效果 */ }},
        null,
        {label: MENU[2], items: saveSlots()},
        {label: MENU[3], items: loadSlots()},
        {label: MENU[4], items: pick([['´ó', 1], ['ÖÐ', 0.6], ['Ð¡', 0.3]],
          () => settings.volume, v => { settings.volume = v; applyVolume(); })},
        {label: MENU[5], items: pick([['¿ª', true], ['¹Ø', false]],
          () => settings.voice, v => { settings.voice = v; applyVolume(); })},
        {label: MENU[6], items: [
          {label: '´°¿Ú»¯', checked: !w.maximized, action: () => { if (w.maximized) XP.maximize(w); }},
          {label: 'È«ÆÁ', checked: !!w.maximized, action: () => { if (!w.maximized) XP.maximize(w); }}
        ]},
        {label: MENU[7], action: () => {}},
        {label: MENU[8], items: pick([['¿ì', '¿ì'], ['ÆÕÍ¨', 'ÆÕÍ¨'], ['Âý', 'Âý']],
          () => settings.textSpeed, v => { settings.textSpeed = v; })},
        {label: MENU[9], items: pick([['¿ª', true], ['¹Ø', false]],
          () => settings.auto, v => { settings.auto = v; })},
        {label: MENU[10], action: () => w.close()}
      ], e.clientX, e.clientY, 'sayonara-menu');
    });
    return w;
  });

  window.XP_SAYONARA = {FILE_ID, FILE_NAME, TITLE, MENU, isVideoFile};
})();
