'use strict';
/* 文件交换服务器 SSH 会话（中文版）：没有桌面图标，在 cmd 里输入
   ssh guest@exchange-server 进入，模拟连到一台 2009 年的文件交换服务器，
   ls/get/put 真的和「我的文档」交换文件，服务器文件列表存 localStorage。
   复用 cmd 的输入框（真 input）：导演台打字（真 keydown+搜狗输入法）能
   直接打 ssh 命令、英文命令和中文文件名；密码阶段 data-ime=off 不走
   输入法，随便输什么回车都通过。exit 断开回到 cmd 提示符。scp 一条命令双向传文件，不进会话。 */
(() => {
  const {state} = XP;
  const HOST = 'exchange-server', USER = 'guest', IP = '192.168.1.88';
  const KEY = 'xp-ssh-server-v1';
  const HOME = '/home/guest';

  // 示例下载文件：ls 第一眼能看到，照着里面写的操作就能下载/上传
  const SAMPLE_NAME = '示例文件.txt';
  const SAMPLE_CONTENT =
    '这是一个示例文件，下载成功啦！\r\n\r\n' +
    '下载方法：在 ssh 里输入  get 示例文件.txt  回车，' +
    '文件就会保存到「我的文档」。\r\n' +
    '上传方法：输入  put 文件名  回车，就能把「我的文档」里的文件传到服务器。\r\n' +
    '输入 ls 看看服务器上有什么文件，输入 help 看全部命令。\r\n\r\n' +
    '——文件交换服务器 2009.9\r\n';
  const sampleFile = () => ({name: SAMPLE_NAME, dir: HOME,
    size: new TextEncoder().encode(SAMPLE_CONTENT).length,
    date: '2009-09-10', content: SAMPLE_CONTENT});
  const README_EXAMPLES =
    '例子：get 示例文件.txt   把示例文件下载到我的文档\r\n' +
    '      put 我的文件.txt   把我的文档里的「我的文件.txt」传上来\r\n';

  // 服务器预置文件（2009 年感）：dir 为所在目录，size 字节，date 修改日期
  const seed = () => ({
    dirs: [HOME, HOME + '/照片', HOME + '/音乐'],
    sampleV1: true, // 示例文件已播种，删掉后不再自动补回
    files: [
      sampleFile(),
      {name: '说明.txt', dir: HOME, size: 486, date: '2009-09-10',
       content: '文件交换服务器使用说明\r\n\r\n' +
         'get 文件名   下载到我的文档\r\nput 文件名   把我的文档里的文件传上来\r\n' +
         'ls           看看服务器上有什么\r\n\r\n' + README_EXAMPLES + '\r\n' +
         '传上来的东西别乱删，大家都要用的。\r\n——管理员 2009.9.10\r\n'},
      {name: '歌词.txt', dir: HOME, size: 2134, date: '2009-08-27',
       content: '（歌词）\r\n\r\n风吹过山坡 吹过旧操场\r\n' +
         '那年夏天的蝉鸣 还在耳边响\r\n你说毕业以后 还要常联系\r\n' +
         '可QQ头像灰了 就再没亮起\r\n\r\n——手抄于 2009 年夏天\r\n'},
      {name: '照片.rar', dir: HOME, size: 18432000, date: '2009-09-05'},
      {name: '游戏存档.zip', dir: HOME, size: 356352, date: '2009-09-12'},
      {name: '毕业照.jpg', dir: HOME + '/照片', size: 2457600, date: '2009-06-28'},
      {name: '春游合影.jpg', dir: HOME + '/照片', size: 1984512, date: '2009-04-18'},
      {name: '青花瓷.mp3', dir: HOME + '/音乐', size: 3981312, date: '2009-07-03'},
      {name: '千里之外.mp3', dir: HOME + '/音乐', size: 3670016, date: '2009-07-03'},
    ],
  });
  const saveServer = srv => {
    try { localStorage.setItem(KEY, JSON.stringify(srv)); } catch { /* 满了就算了 */ }
  };
  function loadServer() {
    try {
      const raw = JSON.parse(localStorage.getItem(KEY));
      if (raw && Array.isArray(raw.files) && Array.isArray(raw.dirs)) {
        // 老存档迁移：补上示例文件和说明里的例子，不动用户已传/已改的文件
        let changed = false;
        if (!raw.sampleV1) {
          if (!raw.dirs.includes(HOME)) raw.dirs.unshift(HOME);
          if (!raw.files.some(f => f.dir === HOME && f.name === SAMPLE_NAME))
            raw.files.unshift(sampleFile());
          const readme = raw.files.find(f => f.dir === HOME && f.name === '说明.txt');
          if (readme && typeof readme.content === 'string' &&
              !readme.content.includes('get ' + SAMPLE_NAME))
            readme.content += '\r\n' + README_EXAMPLES;
          raw.sampleV1 = true; changed = true;
        }
        if (changed) saveServer(raw);
        return raw;
      }
    } catch { /* 损坏就重新播种 */ }
    return seed();
  }

  const fmtSize = n => n >= 1048576 ? (n / 1048576).toFixed(1) + 'MB'
    : n >= 1024 ? Math.round(n / 1024) + 'KB' : n + 'B';
  const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const fmtDate = iso => {
    const [y, m, d] = String(iso).split('-').map(Number);
    return `${MONTHS[(m || 1) - 1]} ${String(d || 1).padStart(2)}  ${y || 2009}`;
  };
  const today = () => {
    const d = XP.now();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };
  // 命令行拆分：支持 "带 空格的名字" 引号
  const splitArgs = text => {
    const out = []; let cur = '', quoted = false;
    for (const ch of text) {
      if (ch === '"') quoted = !quoted;
      else if (/\s/.test(ch) && !quoted) { if (cur) out.push(cur); cur = ''; }
      else cur += ch;
    }
    if (cur) out.push(cur);
    return out;
  };

  // 解析 ssh 参数：ssh [user@]exchange-server / [user@]192.168.1.88，
  // 可带 -p 端口；返回 {user} 或 {error}。裸 ssh 给用法提示。
  function parseTarget(arg) {
    const args = splitArgs(arg || '').filter((a, i, all) =>
      a !== '-p' && all[i - 1] !== '-p' && !a.startsWith('-'));
    const target = args[0] || '';
    if (!target) return {error: 'usage: ssh guest@' + HOST};
    const at = target.lastIndexOf('@');
    const user = at > 0 ? target.slice(0, at) : USER;
    const host = (at >= 0 ? target.slice(at + 1) : target).toLowerCase();
    if (host !== HOST && host !== IP)
      return {error: `ssh: Could not resolve hostname ${host}: ` +
        'Name or service not known'};
    return {user};
  }


  // ---------- 服务器文件系统（ssh 会话和 scp 共用） ----------
  function resolveServerDir(srv, cwd, arg) {
    if (!arg || arg === '~') return HOME;
    let p = arg.startsWith('~/') ? HOME + arg.slice(1)
      : arg.startsWith('/') ? arg : cwd + '/' + arg;
    const parts = [];
    for (const part of p.split('/')) {
      if (!part || part === '.') continue;
      if (part === '..') parts.pop(); else parts.push(part);
    }
    p = '/' + parts.join('/');
    return srv.dirs.includes(p) ? p : null;
  }
  const findServerFile = (srv, dir, name) =>
    srv.files.find(f => f.dir === dir && f.name === name);
  // 下载落到「我的文档」（同名覆盖，txt 带内容）
  function downloadToDocuments(file, saveName) {
    const name = saveName || file.name;
    const isText = /\.(txt|md|log|ini)$/i.test(name);
    const existing = state.files.find(f => f.parent === 'documents' &&
      !f.deleted && f.name === name);
    XP.saveFile({id: existing?.id || XP.uniqueId(), name,
      type: isText ? 'text' : 'file', parent: 'documents',
      content: file.content ??
        `（从文件交换服务器下载的文件：${file.name}，${fmtSize(file.size)}）`});
  }
  // 上传进服务器目录（同名覆盖），返回字节数，调用方负责 saveServer
  function uploadToServer(srv, dir, file, saveName) {
    const name = saveName || file.name;
    const size = Math.max(1, new Blob([file.content || '']).size);
    const old = findServerFile(srv, dir, name);
    const entry = {name, dir, size, date: today(),
      content: file.type === 'text' ? file.content : undefined};
    if (old) Object.assign(old, entry); else srv.files.push(entry);
    return size;
  }
  const documentsFiles = () => state.files.filter(f =>
    f.parent === 'documents' && !f.deleted && f.type !== 'folder');
  // 传输进度：同一行不断刷新，速度随文件大小，2009 年宽带感
  function transferProgress(io, label, size, done, later, isClosed) {
    const row = io.line('');
    const speed = 120 + Math.random() * 160; // KB/s
    const totalMs = Math.max(700, Math.min(3200, size / 1024 / speed * 1000));
    const start = performance.now();
    const tick = () => {
      if (isClosed()) return;
      const t = Math.min(1, (performance.now() - start) / totalMs);
      const pct = Math.floor(t * 100);
      const bar = '#'.repeat(Math.floor(pct / 4)).padEnd(25, ' ');
      row.set(`${label}  ${String(pct).padStart(3)}% |${bar}| ` +
        `${fmtSize(size * t)}/${fmtSize(size)}  ${speed.toFixed(1)}KB/s`);
      io.scroll();
      if (t < 1) later(tick, 90); else done();
    };
    tick();
  }

  // 在 cmd 窗口里开 SSH 会话。io 由 cmd 提供：
  // {input, promptEl, line(text)->{set(text)}, clear(), scroll(), onExit(), onCleanup(fn)}
  // 返回 true 表示会话已接管输入；目标不对返回 false，错误行已写好。
  XP.sshConnect = (arg, io) => {
    if (!XP.zhEdition) return false; // 文件交换只在中文系统
    const parsed = parseTarget(arg);
    if (parsed.error) { io.line(parsed.error); return false; }
    const user = parsed.user;
    const srv = loadServer();
    const {input, promptEl} = io;

    let phase = 'connecting'; // connecting | password | shell
    let cwd = HOME, busy = false, secretLen = 0, closed = false;
    const history = []; let histIdx = 0;
    const queue = [];
    const timers = new Set();
    const later = (fn, ms) => { const id = setTimeout(() => { timers.delete(id); if (!closed) fn(); }, ms); timers.add(id); };
    io.onCleanup?.(() => { closed = true; timers.forEach(clearTimeout); });

    const scroll = () => io.scroll();
    const line = (text = '') => io.line(text);
    const promptText = () => phase === 'password' ? `${user}@${HOST}'s password: `
      : phase === 'shell' ? `${user}@${HOST}:${cwd === HOME ? '~' : cwd.replace(HOME, '~')}$ `
      : '';
    function renderPrompt() {
      promptEl.textContent = promptText();
      input.dataset.ime = phase === 'password' ? 'off' : '';
      placeCursor();
    }
    const placeCursor = () => {}; // cmd 里用原生光标，不再画块光标
    const onInput = () => {
      if (phase === 'password') { // 掩码显示，随便输什么都行
        secretLen = input.value.length;
        input.value = '•'.repeat(secretLen);
      }
      placeCursor(); scroll();
    };
    input.addEventListener('input', onInput);

    // ---------- 服务器文件系统 ----------
    const dirsIn = dir => srv.dirs.filter(d => d !== dir &&
      d.slice(0, d.lastIndexOf('/')) === dir);
    const filesIn = dir => srv.files.filter(f => f.dir === dir);
    const resolveDir = arg => resolveServerDir(srv, cwd, arg);
    const findFile = (dir, name) => findServerFile(srv, dir, name);

    function transfer(label, size, done) {
      busy = true;
      transferProgress({line, scroll}, label, size,
        () => { busy = false; done(); runQueue(); }, later, () => closed);
    }

    function doGet(arg) {
      if (!arg) { line('用法：get <文件名>    下载到我的文档'); return; }
      const cut = arg.lastIndexOf('/');
      const dir = cut >= 0 ? resolveDir(arg.slice(0, cut) || '/') : cwd;
      const name = cut >= 0 ? arg.slice(cut + 1) : arg;
      const file = dir && findFile(dir, name);
      if (!file) { line(`get: ${arg}: 服务器上没有这个文件`); return; }
      transfer(name, file.size, () => {
        downloadToDocuments(file);
        line(`下载完成，已保存到「我的文档」：${name}`);
        renderPrompt();
      });
    }
    function doPut(arg) {
      const docs = documentsFiles();
      if (!arg) {
        line('用法：put <文件名>    把我的文档里的文件传到服务器');
        line(docs.length ? '我的文档里可以传的：' + docs.map(f => f.name).join('  ')
          : '我的文档里还没有文件。');
        return;
      }
      const file = docs.find(f => f.name === arg);
      if (!file) { line(`put: ${arg}: 我的文档里没有这个文件`); return; }
      const size = Math.max(1, new Blob([file.content || '']).size);
      transfer(file.name, Math.max(size, 2048), () => {
        uploadToServer(srv, cwd, file);
        saveServer(srv);
        line(`上传完成：${file.name}（${fmtSize(size)}），ls 可以看到。`);
        renderPrompt();
      });
    }

    const HELP = [
      '可用命令：',
      '  ls [-l] [目录]   列出服务器上的文件',
      '  cd <目录>        切换目录（cd .. 上一级，cd ~ 回家目录）',
      '  pwd              显示当前目录',
      '  get <文件名>     下载到我的文档',
      '  put <文件名>     把我的文档里的文件传上来',
      '  cat <文件名>     查看文本文件',
      '  mkdir <目录>     新建目录',
      '  rm <文件名>      删除服务器上的文件',
      '  clear            清屏',
      '  exit             断开连接',
    ];
    function execute(raw) {
      const args = splitArgs(raw);
      const cmd = (args[0] || '').toLowerCase();
      const arg = args.slice(1).join(' ');
      if (!cmd) return;
      switch (cmd) {
        case 'help': HELP.forEach(l => line(l)); break;
        case 'ls': case 'dir': {
          const long = args.includes('-l') || args.includes('-la');
          const target = args.slice(1).find(a => !a.startsWith('-'));
          const dir = resolveDir(target);
          if (!dir) { line(`ls: ${target}: 没有这个目录`); break; }
          const dirs = dirsIn(dir), files = filesIn(dir);
          if (!dirs.length && !files.length) { line('（空目录）'); break; }
          if (long) {
            dirs.forEach(d => line(`drwxr-xr-x 2 ${user} ${user}     4096 ${fmtDate('2009-09-01')} ${d.split('/').at(-1)}/`));
            files.forEach(f => line(`-rw-r--r-- 1 ${user} ${user} ${String(f.size).padStart(8)} ${fmtDate(f.date)} ${f.name}`));
          } else {
            line([...dirs.map(d => d.split('/').at(-1) + '/'),
              ...files.map(f => f.name)].join('  '));
          }
          break;
        }
        case 'cd': {
          const dir = resolveDir(arg);
          if (dir) cwd = dir; else line(`cd: ${arg}: 没有这个目录`);
          break;
        }
        case 'pwd': line(cwd); break;
        case 'get': doGet(arg); break;
        case 'put': doPut(arg); break;
        case 'cat': {
          const file = findFile(cwd, arg);
          if (!file) line(`cat: ${arg}: 没有这个文件`);
          else if (file.content) file.content.replace(/\r\n/g, '\n').split('\n').forEach(l => line(l));
          else line(`cat: ${arg}: 不是文本文件`);
          break;
        }
        case 'mkdir': {
          const name = arg.replace(/\/$/, '');
          if (!name || name.includes('/')) line('用法：mkdir <目录名>');
          else if (srv.dirs.includes(cwd + '/' + name) || findFile(cwd, name))
            line(`mkdir: ${name}: 已经存在了`);
          else { srv.dirs.push(cwd + '/' + name); saveServer(srv); }
          break;
        }
        case 'rm': {
          const i = srv.files.findIndex(f => f.dir === cwd && f.name === arg);
          if (i < 0) line(`rm: ${arg}: 没有这个文件`);
          else { srv.files.splice(i, 1); saveServer(srv); line(`已删除 ${arg}`); }
          break;
        }
        case 'clear': case 'cls': io.clear(); break;
        case 'whoami': line(user); break;
        case 'date': line(XP.now().toLocaleString('zh-CN')); break;
        case 'echo': line(arg); break;
        case 'exit': case 'logout': case 'quit':
          line('logout');
          line(`Connection to ${HOST} closed.`);
          finish();
          return;
        default:
          line(`-bash: ${cmd}: command not found（输入 help 看可用命令）`);
      }
      renderPrompt();
    }
    function runQueue() {
      if (busy || phase !== 'shell' || !queue.length) return;
      execute(queue.shift());
    }

    function connect() {
      phase = 'connecting'; cwd = HOME; secretLen = 0;
      renderPrompt();
      later(() => line(`Connecting to ${HOST} (${IP}) port 22...`), 350);
      later(() => {
        line(`The authenticity of host '${HOST} (${IP})' can't be established.`);
        line('RSA key fingerprint is 9f:2c:41:aa:07:d3:5e:18:b6:90:cc:34:71:fe:02:6d.');
        line("Warning: Permanently added '" + HOST + "' (RSA) to the list of known hosts.");
        phase = 'password';
        renderPrompt(); input.focus();
      }, 950);
    }
    function login() {
      phase = 'shell';
      line('');
      line('==================================================');
      line('  文件交换服务器  （2009 年 9 月）');
      line('  欢迎回来，' + user + '。输入 help 看可用命令，');
      line('  get 下载、put 上传，文件都放在家目录里。');
      line('==================================================');
      line(`Last login: ${fmtDate(today())} from 192.168.1.101`);
      renderPrompt();
    }

    function submit() {
      const value = input.value;
      input.value = '';
      if (phase === 'connecting') return;
      if (phase === 'password') {
        line(`${promptText()}${'•'.repeat(secretLen)}`);
        secretLen = 0;
        later(login, 450);
        phase = 'connecting'; renderPrompt();
        return;
      }
      line(promptText() + value);
      const raw = value.trim();
      if (raw) { history.push(raw); histIdx = history.length; }
      if (busy) { queue.push(raw); return; }
      execute(raw);
      scroll();
    }
    // 回车自己监听：导演台合成 keydown 不会触发 form 的默认提交
    const onKeydown = e => {
      if (e.key === 'Enter') { e.preventDefault(); submit(); return; }
      if (phase !== 'shell') return;
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (histIdx > 0) input.value = history[--histIdx] || '';
        placeCursor();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        input.value = history[Math.min(history.length, ++histIdx)] || '';
        placeCursor();
      } else if (e.key === 'Tab') {
        e.preventDefault();
        const parts = input.value.split(/\s+/), last = parts.at(-1) || '';
        const pool = parts.length <= 1
          ? ['help','ls','cd','pwd','get','put','cat','mkdir','rm','clear','exit']
          : [...dirsIn(cwd).map(d => d.split('/').at(-1) + '/'),
             ...filesIn(cwd).map(f => f.name)];
        const hits = pool.filter(n => n.startsWith(last));
        if (hits.length === 1) {
          parts[parts.length - 1] = hits[0];
          input.value = parts.join(' ') + (parts.length <= 1 ? ' ' : '');
        } else if (hits.length > 1) line(hits.join('  '));
        placeCursor();
      } else if (e.ctrlKey && e.key.toLowerCase() === 'l') {
        e.preventDefault(); io.clear();
      } else if (e.ctrlKey && e.key.toLowerCase() === 'c') {
        e.preventDefault();
        line(promptText() + input.value + '^C');
        input.value = '';
      }
    };
    input.addEventListener('keydown', onKeydown);
    // exit：摘掉会话监听，把输入还给 cmd（提示符由 cmd 恢复）
    function finish() {
      closed = true; timers.forEach(clearTimeout);
      input.removeEventListener('input', onInput);
      input.removeEventListener('keydown', onKeydown);
      input.dataset.ime = '';
      io.onExit();
    }

    connect();
    setTimeout(() => input.focus(), 0);
    return true;
  };

  // ---------- scp：cmd 里一条命令传文件，不进 ssh 会话 ----------
  // 下载 scp guest@exchange-server:示例文件.txt .
  // 上传 scp 我的文件.txt guest@exchange-server:
  const SCP_USAGE = [
    'usage: scp [[user@]host:]file ... [[user@]host:]file',
    '  下载：scp guest@' + HOST + ':示例文件.txt .',
    '  上传：scp 我的文件.txt guest@' + HOST + ':',
  ];
  // 解析 [user@]host:path；不是远程写法返回 null，主机不对返回 {error}
  function parseRemote(spec) {
    const cut = spec.indexOf(':');
    if (cut <= 1) return null; // 无冒号或 C: 盘符，都是本地路径
    const hostPart = spec.slice(0, cut);
    if (hostPart.includes('/') || hostPart.includes('\\')) return null;
    const at = hostPart.lastIndexOf('@');
    const user = at > 0 ? hostPart.slice(0, at) : USER;
    const host = (at >= 0 ? hostPart.slice(at + 1) : hostPart).toLowerCase();
    if (host !== HOST && host !== IP)
      return {error: `ssh: Could not resolve hostname ${host}: ` +
        'Name or service not known'};
    return {user, path: spec.slice(cut + 1)};
  }
  // 远程路径拆成目录+文件名（相对家目录，支持 ~/、子目录/、绝对路径）
  function splitRemotePath(srv, path) {
    const clean = String(path || '').replace(/\/+$/, '');
    if (!clean || clean === '~') return {dir: HOME, name: ''};
    const cut = clean.lastIndexOf('/');
    if (cut < 0) return {dir: HOME, name: clean};
    const dir = resolveServerDir(srv, HOME, clean.slice(0, cut) || '/');
    return {dir, name: clean.slice(cut + 1)};
  }

  // io 同 sshConnect；返回 true 表示已接管输入（等密码/传输中）
  XP.scpRun = (arg, io) => {
    if (!XP.zhEdition) return false;
    const args = splitArgs(arg || '').filter((a, i, all) =>
      a !== '-P' && all[i - 1] !== '-P' && !a.startsWith('-'));
    const line = (text = '') => io.line(text);
    if (!args.length) { SCP_USAGE.forEach(l => line(l)); return false; }
    const srcRemote = parseRemote(args[0]);
    const dstRemote = args[1] ? parseRemote(args[1]) : null;
    if (srcRemote?.error) { line(srcRemote.error); return false; }
    if (dstRemote?.error) { line(dstRemote.error); return false; }
    if (srcRemote && dstRemote) {
      line('scp: 服务器到服务器传输不支持'); return false;
    }
    if (!srcRemote && !dstRemote) { SCP_USAGE.forEach(l => line(l)); return false; }

    const srv = loadServer();
    const {input, promptEl} = io;
    const user = (srcRemote || dstRemote).user;
    let closed = false, secretLen = 0;
    const timers = new Set();
    const later = (fn, ms) => { const id = setTimeout(() => { timers.delete(id); if (!closed) fn(); }, ms); timers.add(id); };
    io.onCleanup?.(() => { closed = true; timers.forEach(clearTimeout); });

    // 上传先确认本地文件在「我的文档」里（真 scp 也是先报本地错误）
    let localFile = null;
    if (dstRemote) {
      const localName = args[0].replace(/\\/g, '/').split('/').at(-1);
      localFile = documentsFiles().find(f => f.name === localName);
      if (!localFile) {
        line(`scp: ${args[0]}: No such file or directory`);
        return false;
      }
    }

    const promptText = () => `${user}@${HOST}'s password: `;
    const onInput = () => { // 掩码显示，随便输什么都行
      secretLen = input.value.length;
      input.value = '•'.repeat(secretLen);
      io.scroll();
    };
    function finish() {
      closed = true; timers.forEach(clearTimeout);
      input.removeEventListener('input', onInput);
      input.removeEventListener('keydown', onKeydown);
      input.dataset.ime = '';
      io.onExit();
    }
    function run() {
      if (srcRemote) { // 下载：目标 . / 我的文档 / 省略都落我的文档
        const {dir, name} = splitRemotePath(srv, srcRemote.path);
        const file = dir && name && findServerFile(srv, dir, name);
        if (!file) {
          line(dir && resolveServerDir(srv, HOME, srcRemote.path)
            ? `scp: ${srcRemote.path}: not a regular file`
            : `scp: ${srcRemote.path}: No such file or directory`);
          finish(); return;
        }
        const dest = args[1] || '.';
        const saveName = ['.', './', '我的文档', 'documents'].includes(dest)
          ? file.name : dest.replace(/\\/g, '/').split('/').at(-1) || file.name;
        transferProgress(io, file.name, file.size, () => {
          downloadToDocuments(file, saveName);
          line(`下载完成，已保存到「我的文档」：${saveName}`);
          finish();
        }, later, () => closed);
      } else { // 上传：目标空/~/ 是家目录，子目录/ 进子目录，也可带新文件名
        const target = dstRemote.path;
        let dir = resolveServerDir(srv, HOME, target.replace(/\/+$/, '') || '~');
        let saveName = localFile.name;
        if (!dir && !target.endsWith('/')) { // 带 / 结尾是目录，不当新文件名
          const split = splitRemotePath(srv, target);
          if (split.dir && split.name) { dir = split.dir; saveName = split.name; }
        }
        if (!dir) {
          line(`scp: ${target}: No such file or directory`);
          finish(); return;
        }
        const size = Math.max(1, new Blob([localFile.content || '']).size);
        transferProgress(io, saveName, Math.max(size, 2048), () => {
          uploadToServer(srv, dir, localFile, saveName);
          saveServer(srv);
          line(`上传完成：${saveName}（${fmtSize(size)}），ssh 进去 ls 可以看到。`);
          finish();
        }, later, () => closed);
      }
    }
    const onKeydown = e => {
      if (e.key !== 'Enter') return;
      e.preventDefault();
      line(promptText() + '•'.repeat(secretLen));
      secretLen = 0; input.value = '';
      promptEl.textContent = '';
      input.dataset.ime = '';
      input.removeEventListener('input', onInput);
      input.removeEventListener('keydown', onKeydown);
      later(run, 350);
    };
    promptEl.textContent = promptText();
    input.dataset.ime = 'off'; // 密码不走输入法
    input.addEventListener('input', onInput);
    input.addEventListener('keydown', onKeydown);
    setTimeout(() => input.focus(), 0);
    return true;
  };
})();
