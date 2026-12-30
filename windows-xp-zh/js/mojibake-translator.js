'use strict';
(() => {
  // JIS解码器：我的文档/个人（与好友联系人.txt 同路径）有一个「JIS解码器.zip」，右键解压出文件夹，
  // 文件夹里一个「JIS解码器.exe」，右键 exe 发送到桌面快捷方式，
  // 双击快捷方式打开解码器面板。简简单单：日文和乱码互相转换——
  // 日文按 Shift_JIS 编码、字节被 GBK 误读就是乱码，反过来也一样。只中文版。
  const XP = window.XP;
  if (!XP || !XP.zhEdition) return;
  const {$, esc, state} = XP;
  const ZIP_ID = 'zip-mojibake', FOLDER_ID = 'folder-mojibake', EXE_ID = 'exe-mojibake';
  const ZIP_NAME = 'JIS解码器.zip', FOLDER_NAME = 'JIS解码器', EXE_NAME = 'JIS解码器.exe';

  // zip 压缩包播种到 我的文档/个人（与好友联系人.txt 同路径，
  // 个人文件夹不在了就放我的文档），只播种一次，删了不恢复；桌面不再播种。
  // 老存档迁移：zip 还在桌面就挪到个人，只挪一次，之后用户自己挪走不干涉。
  const zipParent = () => state.files.some(f => f.id === 'folder-personal' && !f.deleted)
    ? 'folder-personal' : 'documents';
  if (!state.mojibakeZipAdded) {
    if (!state.files.some(f => f.id === ZIP_ID))
      state.files.push({id: ZIP_ID, name: ZIP_NAME, type: 'archive', parent: zipParent(), modified: Date.now()});
    state.mojibakeZipAdded = true;
    state.mojibakeZipInPersonal = true;
    XP.persist();
    document.dispatchEvent(new CustomEvent('xp-files-changed'));
  } else if (!state.mojibakeZipInPersonal) {
    const zip = state.files.find(f => f.id === ZIP_ID && !f.deleted);
    if (zip && zip.parent === 'desktop') zip.parent = zipParent();
    state.mojibakeZipInPersonal = true;
    XP.persist();
    document.dispatchEvent(new CustomEvent('xp-files-changed'));
  }

  // 示例日文（点示例载入上框并转成乱码，下框乱码也能转回来）
  const EXAMPLES = [
    'こんにちは',
    'さよならを教えて',
    'ゲームを始める',
    'セーブする',
    'ロードする',
    '音量設定',
    '画面設定',
    '文字速度',
    '自動で進む',
    'ゲームを終了する',
    '彼女はもういない',
    'そのファイルを開くな'
  ];

  // TextEncoder 只能编 UTF-8，所以编码表靠 TextDecoder 反查：
  // 把该编码的全部字节序列逐个解码，得到「字符 -> 字节」表。首次转换时建，之后缓存。
  const encoderCache = {};
  function encoderFor(label, singles, leads) {
    if (encoderCache[label]) return encoderCache[label];
    const dec = new TextDecoder(label, {fatal: true});
    const map = new Map();
    const add = bytes => {
      try {
        const ch = dec.decode(new Uint8Array(bytes));
        if ([...ch].length === 1 && !map.has(ch)) map.set(ch, bytes);
      } catch { /* 该字节序列在此编码下不存在 */ }
    };
    for (const b of singles) add([b]);
    for (const [lo, hi] of leads)
      for (let lead = lo; lead <= hi; lead++)
        for (let trail = 0x40; trail <= 0xfc; trail++) {
          if (trail === 0x7f) continue;
          add([lead, trail]);
        }
    encoderCache[label] = map;
    return map;
  }
  const range = (lo, hi) => Array.from({length: hi - lo + 1}, (_, i) => lo + i);
  // 日文 -> Shift_JIS 字节（单字节含半角片假名 A1-DF）
  const sjisEncoder = () => encoderFor('shift_jis', [...range(0x00, 0x7f), ...range(0xa1, 0xdf)],
    [[0x81, 0x9f], [0xe0, 0xfc]]);
  // 乱码 -> GBK 字节（把误读出的字按 GBK 编回去，还原原始字节）
  const gbkEncoder = () => encoderFor('gbk', range(0x00, 0x80), [[0x81, 0xfe]]);
  // 常见日文字形别名：反查表里没有的等价字符
  const SJIS_ALIASES = {'〜': [0x81, 0x60], '—': [0x81, 0x5c]};

  // 通用转换：逐字按 fromEncoder 编成字节，攒一段后按 toLabel 解码；
  // 编不了的字原样保留并记下，界面上提示。
  function convert(input, fromEncoder, toLabel, aliases) {
    const text = String(input || '');
    if (!text) return {text: '', exact: true};
    const map = fromEncoder();
    const dec = new TextDecoder(toLabel);
    let out = '', bytes = [], exact = true;
    const flush = () => {
      if (bytes.length) { out += dec.decode(new Uint8Array(bytes)); bytes = []; }
    };
    for (const ch of text) {
      const encoded = map.get(ch) || aliases?.[ch];
      if (encoded) bytes.push(...encoded);
      else { flush(); out += ch; exact = false; }
    }
    flush();
    if (out.includes('\uFFFD')) exact = false;
    return {text: out, exact};
  }
  // 日文 -> 乱码：Shift_JIS 字节按 GBK 误读
  const japaneseToMojibake = input => convert(input, sjisEncoder, 'gbk', SJIS_ALIASES);
  // 乱码 -> 日文：乱码字按 GBK 编回字节，再按 Shift_JIS 解码
  const mojibakeToJapanese = input => convert(input, gbkEncoder, 'shift_jis');

  // 老存档改名迁移：乱码翻译器 -> JIS解码器（zip/文件夹/exe/桌面快捷方式），exe 补行书图标
  let renamed = false;
  for (const f of state.files) {
    if (f.deleted) continue;
    if (f.id === ZIP_ID && f.name === '乱码翻译器.zip') { f.name = ZIP_NAME; renamed = true; }
    if (f.id === FOLDER_ID && f.name === '乱码翻译器') { f.name = FOLDER_NAME; renamed = true; }
    if (f.id === EXE_ID && f.name === '乱码翻译器.exe') { f.name = EXE_NAME; renamed = true; }
    if (f.type === 'shortcut' && f.target === EXE_ID && f.name.startsWith('乱码翻译器.exe'))
      { f.name = f.name.replace('乱码翻译器.exe', EXE_NAME); renamed = true; }
  }
  const oldExe = state.files.find(f => f.id === EXE_ID && !f.deleted);
  if (oldExe && oldExe.icon !== 'mojibake') { oldExe.icon = 'mojibake'; renamed = true; }
  if (renamed) { XP.persist(); document.dispatchEvent(new CustomEvent('xp-files-changed')); }

  // ---- 解压：zip -> 同目录文件夹 + 里面一个 exe ----
  function extract(zip) {
    const parent = zip?.parent || 'desktop';
    let folder = state.files.find(f => f.id === FOLDER_ID && !f.deleted);
    if (!folder) {
      folder = {id: FOLDER_ID, name: XP.uniqueName(FOLDER_NAME, parent) || FOLDER_NAME,
        type: 'folder', parent, modified: Date.now()};
      state.files.push(folder);
    }
    if (!state.files.some(f => f.id === EXE_ID && !f.deleted))
      state.files.push({id: EXE_ID, name: EXE_NAME, type: 'program', icon: 'mojibake', parent: folder.id, modified: Date.now()});
    XP.persist();
    document.dispatchEvent(new CustomEvent('xp-files-changed'));
    return folder;
  }
  // 解压过程：XP 风进度条窗口，几秒后才出文件夹；可取消
  const EXTRACT_FILES = [EXE_NAME, 'dict.dat', 'readme.txt'];
  XP.register('mojibake-extract', id => {
    if (XP.singleton('mojibake-extract')) return;
    const zip = state.files.find(f => f.id === id && !f.deleted);
    const w = XP.createWindow({title: '正在解压...', icon: 'archive', app: 'mojibake-extract',
      width: 420, height: 210, fixed: true});
    w.body.innerHTML = `<div class="mojibake-extract">
      <div class="mojibake-extract-head"><img src="assets/icons/archive.png" alt="">
        <div><div class="mojibake-extract-from">正在从 <b>${esc(zip?.name || ZIP_NAME)}</b> 解压</div>
        <div class="mojibake-extract-file">准备中...</div></div></div>
      <div class="mojibake-progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0">
        <div class="mojibake-progress-fill"></div></div>
      <div class="mojibake-extract-meta"><span class="mojibake-extract-pct">0%</span>
        <span class="mojibake-extract-left">剩余时间：约 3 秒</span></div>
      <div class="mojibake-extract-row"><button class="xp-button mojibake-extract-cancel">取消</button></div>
    </div>`;
    const fill = $('.mojibake-progress-fill', w.body), bar = $('.mojibake-progress', w.body),
      pct = $('.mojibake-extract-pct', w.body), left = $('.mojibake-extract-left', w.body),
      fileEl = $('.mojibake-extract-file', w.body);
    const total = 2800, started = Date.now();
    let timer = null, done = false;
    const finish = () => {
      if (done) return; done = true; clearInterval(timer);
      const folder = extract(zip);
      XP.close(w);
      XP.notify('解压完成', `已解压到「${folder.name}」文件夹。`);
      XP.open('explorer', folder.id);
    };
    const tick = () => {
      const p = Math.min(1, (Date.now() - started) / total);
      // XP 经典分段绿块：按 4% 一格步进
      const shown = Math.floor(p * 25) / 25;
      fill.style.width = `${shown * 100}%`;
      bar.setAttribute('aria-valuenow', String(Math.round(p * 100)));
      pct.textContent = `${Math.round(p * 100)}%`;
      const idx = Math.min(EXTRACT_FILES.length - 1, Math.floor(p * EXTRACT_FILES.length));
      fileEl.textContent = `正在解压「${EXTRACT_FILES[idx]}」...`;
      left.textContent = p >= 1 ? '剩余时间：0 秒' : `剩余时间：约 ${Math.max(1, Math.ceil((total - (Date.now() - started)) / 1000))} 秒`;
      if (p >= 1) setTimeout(finish, 250);
    };
    timer = setInterval(tick, 90); tick();
    $('.mojibake-extract-cancel', w.body).onclick = () => { done = true; clearInterval(timer); XP.close(w); };
    w.onClose = () => { done = true; clearInterval(timer); };
    w.cleanup.push(() => clearInterval(timer));
    return w;
  });
  // 右键菜单项（桌面图标 / 资源管理器共用）
  XP.mojibakeMenuItems = file => file?.type === 'archive' ? [
    {label: '解压到当前文件夹', action: () => XP.open('mojibake-extract', file.id)},
    {label: `解压到“${FOLDER_NAME}\\”`, action: () => XP.open('mojibake-extract', file.id)}
  ] : [];

  // ---- 解码器面板（双击 exe / 桌面快捷方式打开）：上日文、下乱码，互相转换 ----
  XP.register('mojibake', () => {
    if (XP.singleton('mojibake')) return;
    const w = XP.createWindow({title: 'JIS解码器', icon: 'mojibake', app: 'mojibake',
      width: 520, height: 340, minWidth: 420, minHeight: 300});
    w.body.innerHTML = `<div class="mojibake-panel">
      <label class="mojibake-label">日文：</label>
      <textarea class="mojibake-input" rows="5" placeholder="例如：こんにちは"></textarea>
      <div class="mojibake-row">
        <button class="xp-button primary mojibake-to-moji">日文 → 乱码</button>
        <button class="xp-button mojibake-to-jp">乱码 → 日文</button>
        <button class="xp-button mojibake-clear">清空</button>
        <select class="mojibake-examples" aria-label="示例">
          <option value="">— 示例 —</option>
          ${EXAMPLES.map((jp, i) => `<option value="${i}">${esc(jp)}</option>`).join('')}
        </select>
      </div>
      <label class="mojibake-label">乱码：</label>
      <textarea class="mojibake-output" rows="5" placeholder="例如：偙傫偵偪偼"></textarea>
      <p class="mojibake-note" hidden>※ 有些文字无法转换，已原样保留。</p>
    </div>`;
    const input = $('.mojibake-input', w.body), output = $('.mojibake-output', w.body),
      note = $('.mojibake-note', w.body), select = $('.mojibake-examples', w.body);
    const toMojibake = () => {
      const result = japaneseToMojibake(input.value);
      output.value = result.text;
      note.hidden = result.exact;
    };
    const toJapanese = () => {
      const result = mojibakeToJapanese(output.value);
      input.value = result.text;
      note.hidden = result.exact;
    };
    $('.mojibake-to-moji', w.body).onclick = toMojibake;
    $('.mojibake-to-jp', w.body).onclick = toJapanese;
    $('.mojibake-clear', w.body).onclick = () => {
      input.value = ''; output.value = ''; note.hidden = true; select.value = ''; input.focus();
    };
    select.onchange = () => {
      if (select.value === '') return;
      input.value = EXAMPLES[Number(select.value)];
      toMojibake();
    };
    input.addEventListener('keydown', e => {
      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) toMojibake();
    });
    output.addEventListener('keydown', e => {
      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) toJapanese();
    });
    setTimeout(() => input.focus(), 0);
    return w;
  });

  window.XP_MOJIBAKE = {ZIP_ID, FOLDER_ID, EXE_ID, ZIP_NAME, FOLDER_NAME, EXE_NAME, EXAMPLES, japaneseToMojibake, mojibakeToJapanese, extract};
})();
