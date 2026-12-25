'use strict';
(() => {
  // QQ2009 聊天窗口（620×540）：主面板双击好友打开，同一好友单窗聚焦，
  // 不同好友各开一窗。图标/QQ秀切图在 assets/q02008/chat/，窗体 CSS 绘制，
  // 颜色与主面板同一套 QQ 青蓝皮肤。只中文系统。
  const BASE = 'assets/q02008/chat/';
  const MAIN_BASE = 'assets/q02008/main/';
  const QQSHOW_BASE = 'assets/q02008/qqshow/';
  // 20套动画QQ秀（男10女10，qqshow2000的GIF部件逐帧合成，循环播放，见 qqshow/README-来源.md）：
  // 按好友帐号+昵称哈希稳定分配，同好友每次同一套，不同好友尽量不同。
  const QQSHOWS = [
    ...Array.from({length: 10}, (_, i) => `male-${String(i + 1).padStart(2, '0')}.gif`),
    ...Array.from({length: 10}, (_, i) => `female-${String(i + 1).padStart(2, '0')}.gif`),
  ];
  const qqshowFor = friend => {
    if (friend.qqshow) return QQSHOW_BASE + friend.qqshow; // CSV qqshow 列
    let h = 5381;
    for (const ch of `${friend.account}:${friend.nick}`) h = ((h * 33) ^ ch.codePointAt(0)) >>> 0;
    return QQSHOW_BASE + QQSHOWS[h % QQSHOWS.length];
  };
  const TOOLS = [
    ['tool-camera', '视频聊天', true], ['tool-mic', '语音聊天', true],
    ['tool-folder', '传送文件', true], ['tool-mail', '发送邮件', false],
    ['tool-bubble', '多方聊天', false], ['tool-remote', '远程协助', false],
    ['tool-cards', '游戏', true],
  ];
  const FORMATS = [
    ['fmt-font', '字体', false], ['fmt-face', '表情', false],
    ['fmt-magic', '魔法表情', false], ['fmt-clock', '聊天记录', false],
    ['fmt-image', '发送图片', false], ['fmt-music', '音乐', false],
    ['fmt-gift', '礼物', false], ['fmt-shot', '截图', true],
  ];
  // 底部一行短讯：约3秒上下滚动更新，2009年味（据贴吧时代话题自拟，非网友原话）。
  const AD_LINES = [
    '抢鲜看！快女十强超赞装扮',
    '贾君鹏，你妈妈喊你回家吃饭',
    '开心农场：半夜起来偷菜啦',
    '3G上网来啦，手机也能冲浪',
    '甲流防控：勤洗手，多通风',
    '国庆六十周年，举国同庆',
    '植物大战僵尸，你种豌豆了吗',
    'QQ秀上新，夏日装扮抢先穿',
    '校内网改名人人网，老同学快来',
    '贴吧热帖：沙发板凳前排占座',
  ];
  // 表情面板顺序（位置→assets/q0-emoticons/old/文件名编号）：严格按老大参考图
  // 网格左→右、上→下。2026-12-24 把参考图105格逐格裁出与各GIF全部帧做
  // 模板匹配+全局最优分配核对，结果恰为0…104经典顺序（第一行微笑/撇嘴/色/
  // 发呆/得意/流泪/害羞/闭嘴/睡/大哭/尴尬/发怒/调皮/呲牙/惊讶），105个不重不漏。
  const EMO_ORDER = [
    0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14,
    15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29,
    30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44,
    45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59,
    60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 70, 71, 72, 73, 74,
    75, 76, 77, 78, 79, 80, 81, 82, 83, 84, 85, 86, 87, 88, 89,
    90, 91, 92, 93, 94, 95, 96, 97, 98, 99, 100, 101, 102, 103, 104,
  ];
  const openChats = new Map();
  // 导演控制台来消息：聊天窗开着（未最小化）直接进窗口；没开/最小化先存
  // pending，双击打开（或还原聚焦）时在种子消息后依次补上。主面板据
  // receive 返回值决定头像跳不跳（'open'=不跳，'pending'=跳）。
  // 未读 pending 持久化到 localStorage：刷新页面/退出QQ后重新登录，
  // 主面板据 pendingIds 恢复头像跳+托盘闪，打开聊天补消息后清掉；
  // 已读聊天记录本身不持久化（与现状一致，刷新回种子消息）。
  const PENDING_KEY = 'xp-q0-unread';
  const pendingMsgs = new Map();   // friendId -> [{text, time}]
  try {
    const saved = JSON.parse(localStorage.getItem(PENDING_KEY) || '{}');
    if (saved && typeof saved === 'object') {
      for (const [id, list] of Object.entries(saved)) {
        if (!Array.isArray(list)) continue;
        const clean = list.filter(m => m && typeof m.text === 'string' && m.text)
          .map(m => ({text: m.text, time: m.time || '', kind: m.kind || undefined}));
        if (clean.length) pendingMsgs.set(id, clean);
      }
    }
  } catch { /* 存档损坏忽略 */ }
  const savePending = () => {
    try { localStorage.setItem(PENDING_KEY, JSON.stringify(Object.fromEntries(pendingMsgs))); }
    catch { /* 忽略 */ }
  };
  // 聊天窗真正看到未读（打开/任务栏还原聚焦补消息）时通知主面板停跳停闪。
  const notifyRead = id =>
    window.dispatchEvent(new CustomEvent('q0-chat-read', {detail: {friendId: id}}));
  const msgHandlers = new Map();   // friendId -> (text, time) => appendMsg
  let cascade = 0;

  const timeNow = () => {
    const d = new Date();
    const p = n => String(n).padStart(2, '0');
    return `${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
  };

  function drainPending(friend) {
    const list = pendingMsgs.get(friend.id);
    const handler = msgHandlers.get(friend.id);
    if (!list || !list.length || !handler) return;
    pendingMsgs.delete(friend.id);
    savePending();
    // 显示时间用打开时刻，免得未读消息时间早于种子问候倒挂
    list.forEach(m => handler(m.text, undefined, m.kind));
    notifyRead(friend.id);
  }

  function receiveMsg(friend, text, kind) {
    if (!XP.zhEdition || !friend || !text) return null;
    // 无论什么状态收到消息都响 msg.mp3：聚焦直达/最小化/未聚焦/关闭、
    // 测试人延时回复每条（话痨连发三条响三次）、离开自动回复、导演台
    // 来消息都在这里统一播一次；自己发出的不走这里不响；未读 pending
    // 打开补看不重播（drainPending 不经 receiveMsg）。
    try { new Audio('assets/q02008/sounds-qq2006/msg.mp3').play().catch(() => {}); }
    catch { /* 无音频忽略 */ }
    const existing = openChats.get(friend.id);
    // 窗口状态规则：可见且聚焦直达（不跳不闪、任务栏不变色）；最小化或
    // 可见未聚焦存 pending，该窗任务栏按钮静态淡橙黄（主面板头像跳+托盘闪
    // 由调用方按 'pending' 处理），点任务栏/点窗口聚焦时补消息并清橙黄；
    // 窗口关闭无任务栏按钮，只托盘闪+头像跳。主面板最小化不影响判定
    // （只看聊天窗自己的聚焦态 XP.active）。
    if (existing && !existing.minimized && XP.active === existing.id) {
      msgHandlers.get(friend.id)?.(text, undefined, kind);
      return 'open';
    }
    if (existing) XP.setTaskAlert?.(existing, true);
    const list = pendingMsgs.get(friend.id) || [];
    list.push({text, time: timeNow(), kind});
    pendingMsgs.set(friend.id, list);
    savePending();
    return 'pending';
  }

  // ---- 测试人延时回复 pattern（老大要的在线聊天测试人，普通好友不触发）----
  // 秒回小雪 fast：约1s，关键词应答+日常句轮换；慢回阿夜 slow：约5s高冷短句
  // 轮换；话痨小猪 pig：约1.5s后连发3条间隔约1s；离开测试员 away-test 与
  // 离开样例同走深灰自动回复。每位好友一条回复队列：连发多条逐轮排队执行
  // 不重叠刷屏；延时中昵称旁显示「对方正在输入…」，回复到齐消失；聊天窗
  // 开着直达不跳不闪，延时中关窗/最小化则回复存 pending 并发 q0-incoming
  // 事件让主面板头像跳+托盘闪+msg.mp3（与导演台来消息同待遇）。
  const sleepMs = ms => new Promise(r => setTimeout(r, ms));
  const replyQueues = new Map();   // friendId -> Promise 链尾
  const typingCount = new Map();   // friendId -> 正在延时/连发的轮数
  const typingEls = new Map();     // friendId -> 当前聊天窗的「正在输入」元素
  const rotateIdx = new Map();     // pattern -> 上次轮换下标（不连发同一句）
  const refreshTyping = id => {
    const el = typingEls.get(id);
    if (el) el.hidden = !(typingCount.get(id) > 0);
  };
  const setTyping = (id, delta) => {
    typingCount.set(id, Math.max(0, (typingCount.get(id) || 0) + delta));
    refreshTyping(id);
  };
  const rotate = (key, lines) => {
    let i = ((rotateIdx.get(key) ?? -1) + 1) % lines.length;
    rotateIdx.set(key, i);
    return lines[i];
  };
  const KEYWORD_REPLIES = [
    [/在吗|在么|在不在/, '在的在的'],
    [/你好|hi|hello/i, '你好呀'],
    [/哈哈|呵呵|笑死/, '哈哈哈哈'],
    [/再见|拜拜|晚安/, '拜拜~'],
  ];
  const keywordReply = text => {
    for (const [re, reply] of KEYWORD_REPLIES) if (re.test(text)) return reply;
    return null;
  };
  const FAST_DAILY = ['嗯嗯，然后呢？', '真的假的？', '我刚在看空间呢，你踩我空间没',
    '今天作业好多啊…', '你空间背景音乐换的啥？', '等下我去偷个菜先', '你头像新换的？好看'];
  const SLOW_LINES = ['嗯。', '刚看到', '…', '说吧', '哦', '知道了'];
  const PIG_OPENERS = [
    [/在吗|在么|在不在/, '在在在！我刚上线'],
    [/你好|hi|hello/i, '你好你好！'],
    [/哈哈|呵呵|笑死/, '哈哈哈哈笑死我了'],
    [/再见|拜拜|晚安/, '别走啊再聊会儿'],
  ];
  const PIG_FOLLOWUPS = [
    ['我刚吃完饭，撑死了', '你吃饭了没啊？'],
    ['我空间踩踩回踩哦', '记得给我留言，嘿嘿'],
    ['今天开心农场被偷菜了，气死', '等我半夜去偷回来！'],
    ['你说我换个QQ秀好看不', '我攒Q币攒好久了'],
  ];
  // 一轮回复计划：{delay 首条延时, gap 条间隔, texts[], kind}
  function planReply(friend, userText) {
    switch (friend.pattern) {
      case 'fast':
        return {delay: 1000, gap: 0, typing: true,
          texts: [keywordReply(userText) || rotate('fast', FAST_DAILY)]};
      case 'slow':
        return {delay: 5000, gap: 0, typing: true,
          texts: [rotate('slow', SLOW_LINES)]};
      case 'pig': {
        let opener = '哎哎哎我跟你说';
        for (const [re, reply] of PIG_OPENERS) if (re.test(userText)) { opener = reply; break; }
        const pair = PIG_FOLLOWUPS[((rotateIdx.get('pig') ?? -1) + 1) % PIG_FOLLOWUPS.length];
        rotateIdx.set('pig', PIG_FOLLOWUPS.indexOf(pair));
        return {delay: 1500, gap: 1000, typing: true, texts: [opener, ...pair]};
      }
      default:
        return null;
    }
  }
  const deliverReply = (friend, text, kind) => {
    const result = receiveMsg(friend, text, kind);
    if (result === 'pending') {
      window.dispatchEvent(new CustomEvent('q0-incoming', {detail: {friendId: friend.id}}));
    }
  };
  // 排队执行一轮：正在输入从排队起显示（连发多条时持续），全部发完消失。
  function queueReply(friend, plan) {
    if (!plan) return;
    if (plan.typing) setTyping(friend.id, 1);
    const run = async () => {
      try {
        await sleepMs(plan.delay);
        for (let i = 0; i < plan.texts.length; i++) {
          if (i > 0) await sleepMs(plan.gap);
          deliverReply(friend, plan.texts[i], plan.kind);
        }
      } finally {
        if (plan.typing) setTyping(friend.id, -1);
        plan.onDone?.();
      }
    };
    const tail = (replyQueues.get(friend.id) || Promise.resolve()).then(run, run);
    replyQueues.set(friend.id, tail);
  }

  function openChat(friend) {
    if (!XP.zhEdition || !friend) return null;
    const existing = openChats.get(friend.id);
    if (existing) { XP.focus(existing); drainPending(friend); return existing; }

    const desktop = document.querySelector('#desktop');
    const dw = desktop ? desktop.clientWidth : 1024;
    const dh = desktop ? desktop.clientHeight : 768;
    const off = (cascade++ % 5) * 26;
    const left = Math.max(4, Math.min(dw - 624, 64 + off));
    const top = Math.max(4, Math.min(dh - 544, 30 + off));
    const w = XP.createWindow({
      title: `${friend.nick} - QQ2009`, icon: 'q0', app: 'q0-chat-' + friend.id,
      className: 'q0-chat-window', width: 620, height: 540,
      minWidth: 460, minHeight: 420, left, top,
    });
    openChats.set(friend.id, w);

    const toolBtns = TOOLS.map(([img, label, caret]) =>
      `<button type="button" class="q0c-tool${caret ? ' has-caret' : ''}" title="${label}" aria-label="${label}">` +
      `<img src="${BASE}${img}.png" alt="" draggable="false">${caret ? '<i></i>' : ''}</button>`).join('');
    const fmtBtns = FORMATS.map(([img, label, caret]) =>
      `<button type="button" class="q0c-fmt${caret ? ' wide' : ''}${img === 'fmt-font' ? ' fmt-font-btn' : ''}" data-img="${img}" title="${label}" aria-label="${label}">` +
      `<img src="${BASE}${img}.png" alt="" draggable="false">${caret ? '<i></i>' : ''}</button>`).join('');
    // 聊天窗顶部头像与主面板同一张经典头像；离线好友加 off 灰度（q0-chat.css）。
    const avatarHtml = friend.avatar
      ? `<img class="q0c-avatar${friend.online ? '' : ' off'}" src="${friend.avatar}" alt="" draggable="false">`
      : '<div class="q0c-avatar q0c-avatar-star" aria-hidden="true">★</div>';

    w.body.innerHTML = `<div class="q0c-stage"><div class="q0c">
      <div class="q0c-head">
        ${avatarHtml}
        <div class="q0c-nick"></div>
        <div class="q0c-sig"><img src="${BASE}star.png" alt="" draggable="false"><span></span></div>
        <img class="q0c-capimg" src="${MAIN_BASE}cap_buttons.png" alt="" draggable="false">
        <button type="button" class="q0c-cap q0c-cap-min" aria-label="最小化" title="最小化"></button>
        <button type="button" class="q0c-cap q0c-cap-max" aria-label="最大化" title="最大化"></button>
        <button type="button" class="q0c-cap q0c-cap-close" aria-label="关闭" title="关闭"></button>
      </div>
      <div class="q0c-body">
        <div class="q0c-main">
          <div class="q0c-tools">${toolBtns}<button type="button" class="q0c-more" title="更多" aria-label="更多">&gt;&gt;</button></div>
          <div class="q0c-notice"><img src="${BASE}info.png" alt="" draggable="false">交谈中请勿轻信汇款、中奖信息，勿轻易拨打陌生电话。</div>
          <div class="q0c-msgs" aria-live="polite"></div>
          <div class="q0c-format">${fmtBtns}
            <button type="button" class="q0c-history" title="消息记录"><img src="${BASE}fmt-history.png" alt="" draggable="false">消息记录<i></i></button>
          </div>
          <div class="q0c-input" contenteditable="true" role="textbox" aria-label="输入消息" spellcheck="false"></div>
          <div class="q0c-foot">
            <div class="q0c-ad"><div class="q0c-ad-track"><span></span></div></div>
            <button type="button" class="q0c-btn q0c-close-btn">关闭(C)</button>
            <div class="q0c-send">
              <button type="button" class="q0c-btn q0c-send-btn">发送(S)</button>
              <button type="button" class="q0c-btn q0c-send-arrow" title="发送选项" aria-label="发送选项"><i></i></button>
            </div>
          </div>
        </div>
        <div class="q0c-emo-panel" role="dialog" aria-label="选择表情" hidden>
          <div class="q0c-emo-grid">${EMO_ORDER.map(i =>
            `<button type="button" class="q0c-emo-cell" data-emo="${i}" title="表情${i}" aria-label="表情${i}"><img src="assets/q0-emoticons/old/${i}.gif" alt="" draggable="false"></button>`).join('')}</div>
          <div class="q0c-emo-foot">
            <span class="q0c-emo-tab sel">默认</span><span class="q0c-emo-sep">|</span>
            <button type="button" class="q0c-emo-tab q0c-emo-custom">自定义表情</button>
            <span class="q0c-emo-spacer"></span>
            <button type="button" class="q0c-emo-add"><i>+</i>添加表情</button>
          </div>
        </div>
        <div class="q0c-side">
          <img class="q0c-ad-top" src="${BASE}ad-top.png" alt="" draggable="false">
          <img class="q0c-qqshow" src="${qqshowFor(friend)}" alt="QQ秀" draggable="false">
          <img class="q0c-promo" src="${BASE}promo.png" alt="" draggable="false">
        </div>
        <button type="button" class="q0c-side-toggle" title="收起QQ秀栏" aria-label="收起QQ秀栏"><i></i></button>
      </div>
      <div class="q0c-pop" role="alertdialog" aria-label="提示" hidden>
        <div class="q0c-pop-title"><span>提示</span>
          <button type="button" class="q0c-pop-close" aria-label="关闭" title="关闭">×</button></div>
        <div class="q0c-pop-body">
          <img src="${BASE}info.png" alt="" draggable="false">
          <p class="q0c-pop-text"></p>
        </div>
        <div class="q0c-pop-foot"><button type="button" class="q0c-btn q0c-pop-ok">确定</button></div>
      </div>
    </div></div>`;

    const $ = s => w.body.querySelector(s);
    const panel = $('.q0c'), stage = $('.q0c-stage');
    // QQ会员昵称红色#e60012（帐号保持黑），离线会员暗红灰；friend.vip 由主面板传入
    const nickName = document.createElement('span');
    nickName.className = 'q0c-nick-name' + (friend.vip ? ' vip' : '') +
      (friend.vip && friend.status === 'offline' ? ' off' : '');
    nickName.textContent = friend.nick;
    $('.q0c-nick').append(nickName, document.createTextNode(`(${friend.account})`));
    if (friend.status === 'away') {
      const tag = document.createElement('span');
      tag.className = 'q0c-away-tag'; tag.textContent = '[离开]';
      $('.q0c-nick').appendChild(tag);
    }
    // 测试人延时回复期间昵称旁「对方正在输入…」小字（队列状态驱动，
    // 延时中关窗重开也恢复显示，回复到齐消失）。
    const typingEl = document.createElement('span');
    typingEl.className = 'q0c-typing';
    typingEl.textContent = '对方正在输入…';
    typingEl.hidden = true;
    $('.q0c-nick').appendChild(typingEl);
    typingEls.set(friend.id, typingEl);
    refreshTyping(friend.id);
    // 导演台切状态同步聊天窗顶部：头像灰彩、[离开]标记、标题状态；
    // friend 对象与主面板共用同一引用，自动回复判定随新状态走。
    const onFriendStatus = e => {
      if (e.detail?.friendId !== friend.id) return;
      friend.status = e.detail.status;
      friend.online = e.detail.status !== 'offline';
      $('.q0c-avatar')?.classList.toggle('off', !friend.online);
      nickName.classList.toggle('off', !!friend.vip && friend.status === 'offline');
      $('.q0c-nick .q0c-away-tag')?.remove();
      if (friend.status === 'away') {
        const tag = document.createElement('span');
        tag.className = 'q0c-away-tag'; tag.textContent = '[离开]';
        typingEl.before(tag);
      }
      $('.q0c-nick').title = `${friend.nick}(${friend.account})` +
        (friend.status === 'away' ? ' - 离开' : friend.online ? '' : ' - 离线');
    };
    window.addEventListener('q0-friend-status', onFriendStatus);
    w.cleanup.push(() => window.removeEventListener('q0-friend-status', onFriendStatus));
    $('.q0c-nick').title = `${friend.nick}(${friend.account})` +
      (friend.status === 'away' ? ' - 离开' : friend.online ? '' : ' - 离线');
    $('.q0c-sig span').textContent = friend.sig;
    $('.q0c-sig').title = friend.sig;

    // 窗口放大/最大化时 620×540 面板等比缩放居中，还原原样。
    const fit = () => {
      const s = Math.min(stage.clientWidth / 620, stage.clientHeight / 540);
      panel.style.transform = s && Math.abs(s - 1) > 0.001 ? `scale(${s})` : '';
    };
    if (window.ResizeObserver) {
      const ro = new ResizeObserver(fit);
      ro.observe(stage);
      w.cleanup.push(() => ro.disconnect());
    }
    fit();

    $('.q0c-cap-min').onclick = () => XP.minimize(w);
    $('.q0c-cap-max').onclick = () => XP.maximize(w);
    $('.q0c-cap-close').onclick = () => w.close();
    $('.q0c-close-btn').onclick = () => w.close();

    // 拖标题头移动，双击最大化/还原（按钮不拖）。
    const head = $('.q0c-head');
    head.addEventListener('pointerdown', e => {
      if (e.button !== 0 || e.target.closest('button') || w.maximized) return;
      XP.focus(w);
      e.preventDefault();
      const el = w.el, area = document.querySelector('#desktop');
      const sx = e.clientX, sy = e.clientY, sl = el.offsetLeft, stop = el.offsetTop;
      head.setPointerCapture(e.pointerId);
      head.onpointermove = ev => {
        const scale = XP.uiScale || 1;
        el.style.left = `${Math.max(-el.offsetWidth + 120, Math.min(area.clientWidth - 90, sl + (ev.clientX - sx) / scale))}px`;
        el.style.top = `${Math.max(0, Math.min(area.clientHeight - 29, stop + (ev.clientY - sy) / scale))}px`;
      };
      head.onpointerup = () => { head.onpointermove = null; };
      head.onlostpointercapture = () => { head.onpointermove = null; };
    });
    head.addEventListener('dblclick', e => {
      if (!e.target.closest('button')) XP.maximize(w);
    });

    // 消息区：种子好友一句，发送以「雪美 时间」追加并滚到底。
    const msgs = $('.q0c-msgs');
    const appendMsg = (who, text, own, atTime, kind) => {
      const box = document.createElement('div');
      box.className = 'q0c-msg' + (own ? ' own' : '') + (kind === 'auto' ? ' auto' : '');
      const hd = document.createElement('div');
      hd.className = 'q0c-msg-head';
      const name = document.createElement('span');
      name.textContent = who;
      hd.appendChild(name);
      const time = document.createElement('span');
      time.textContent = atTime || timeNow();
      hd.appendChild(time);
      const body = document.createElement('div');
      body.className = 'q0c-msg-text';
      if (typeof text === 'string') body.textContent = text;
      else body.appendChild(text);
      box.append(hd, body);
      msgs.appendChild(box);
      msgs.scrollTop = msgs.scrollHeight;
    };
    appendMsg(friend.nick, '很高兴和你做朋友', false);
    // 导演来消息入口：开着直达，未读 pending 打开时补上（见 receiveMsg）。
    msgHandlers.set(friend.id, (text, atTime, kind) => appendMsg(friend.nick, text, false, atTime, kind));
    drainPending(friend);

    const input = $('.q0c-input');
    // 输入区 contenteditable：文字与表情 GIF 行内混排，搜狗 IME 直接上屏。
    // 发送时把子节点（文字/换行/表情 img）整体搬进消息区，GIF 继续原生循环播放。
    const inputEmpty = () =>
      !input.querySelector('img') && !input.textContent.trim();
    // 离开状态自动回复：给离开好友发消息后约1秒，对方回一条深灰自动回复
    // （昵称/时间/正文整条 #555，q0-chat.css .q0c-msg.auto）；同一聊天窗
    // 只回一次防刷屏，关窗重开（新闭包）再发会再回；在线/离线不触发。
    // 与测试人延时回复共用队列：延时中关窗/最小化，回复到达存 pending
    // 并触发头像跳+托盘闪（msg音收到必响，不再清定时器丢回复）。
    let autoReplied = false;
    const send = () => {
      if (inputEmpty()) { input.focus(); return; }
      const plain = input.textContent.trim();
      const frag = document.createDocumentFragment();
      while (input.firstChild) frag.appendChild(input.firstChild);
      appendMsg('雪美', frag, true);
      input.focus();
      if (friend.pattern && friend.pattern !== 'away-test') {
        queueReply(friend, planReply(friend, plain));
      } else if (friend.status === 'away' && !autoReplied) {
        autoReplied = true;
        queueReply(friend, {delay: 1000, gap: 0, typing: false, kind: 'auto',
          texts: ['[自动回复]您好，我现在有事不在，一会再和您联系。']});
      }
    };
    $('.q0c-send-btn').onclick = send;
    input.addEventListener('keydown', e => {
      if (e.key !== 'Enter' || e.isComposing) return;
      e.preventDefault();
      if (e.shiftKey || e.ctrlKey) { // Shift/Ctrl+Enter 换行
        document.execCommand('insertLineBreak');
        return;
      }
      send();
    });
    // 粘贴只进纯文本，不带外部富文本/图片进来。
    input.addEventListener('paste', e => {
      e.preventDefault();
      const text = (e.clipboardData || window.clipboardData)?.getData('text/plain') || '';
      if (text) document.execCommand('insertText', false, text);
    });

    // 右侧 QQ 秀栏折叠/展开，收起后消息区变宽。
    const toggle = $('.q0c-side-toggle');
    toggle.onclick = () => {
      const collapsed = panel.classList.toggle('side-collapsed');
      // 箭头方向由 CSS 三角形切换：展开态指向右（收起），折叠态指向左（展开）
      toggle.title = collapsed ? '展开QQ秀栏' : '收起QQ秀栏';
      toggle.setAttribute('aria-label', toggle.title);
      msgs.scrollTop = msgs.scrollHeight;
    };

    // 工具栏/格式栏每个图标都是功能按钮：hover 淡蓝渐变边框（CSS），
    // 点击选中并弹出 QQ 青蓝风「提示」窗（暂不支持），单弹窗切换不叠加，
    // 确定/关闭/Esc 关窗并清选中态，标题可拖。
    const pop = $('.q0c-pop'), popText = $('.q0c-pop-text');
    const iconBtns = [...w.body.querySelectorAll('.q0c-tool,.q0c-fmt,.q0c-history')];
    const faceBtn = $('.q0c-fmt[data-img="fmt-face"]');
    const emoPanel = $('.q0c-emo-panel');
    const closePop = () => {
      pop.hidden = true;
      iconBtns.forEach(b => b.classList.remove('sel'));
    };
    const closeEmo = () => {
      emoPanel.hidden = true;
      faceBtn.classList.remove('sel');
    };
    const showPop = text => {
      closeEmo();
      popText.textContent = text;
      pop.hidden = false;
      pop.style.left = ''; pop.style.top = ''; pop.style.transform = ''; // 回到聊天窗居中
    };
    iconBtns.forEach(btn => {
      if (btn === faceBtn) return; // 表情图标走表情面板，不弹不支持窗
      btn.addEventListener('click', () => {
        iconBtns.forEach(b => b.classList.toggle('sel', b === btn));
        showPop(`${btn.title}暂不支持这个功能。`);
        btn.classList.add('sel');
      });
    });
    // 表情面板：105 个经典 QQ 表情 GIF 直接 <img> 网格播放（浏览器原生循环）。
    // 点表情关面板并把 GIF 插到输入区光标处；再点图标/点窗外/Esc 关闭不插入。
    // mousedown preventDefault 保住输入区焦点与光标位置。
    faceBtn.addEventListener('mousedown', e => e.preventDefault());
    faceBtn.addEventListener('click', () => {
      if (emoPanel.hidden) {
        closePop();
        emoPanel.hidden = false;
        faceBtn.classList.add('sel');
      } else closeEmo();
      input.focus();
    });
    emoPanel.addEventListener('mousedown', e => e.preventDefault());
    emoPanel.querySelectorAll('.q0c-emo-cell').forEach(cell => {
      cell.addEventListener('click', () => {
        const img = document.createElement('img');
        img.className = 'q0c-emo';
        img.src = `assets/q0-emoticons/old/${cell.dataset.emo}.gif`;
        img.alt = `[表情${cell.dataset.emo}]`;
        img.draggable = false;
        input.focus();
        const sel = window.getSelection();
        let range = sel && sel.rangeCount ? sel.getRangeAt(0) : null;
        if (!range || !input.contains(range.commonAncestorContainer)) {
          range = document.createRange();
          range.selectNodeContents(input);
          range.collapse(false);
        }
        range.deleteContents();
        range.insertNode(img);
        range.setStartAfter(img);
        range.collapse(true);
        sel.removeAllRanges();
        sel.addRange(range);
        closeEmo();
      });
    });
    $('.q0c-emo-custom').addEventListener('click', () => showPop('自定义表情暂不支持这个功能。'));
    $('.q0c-emo-add').addEventListener('click', () => showPop('添加表情暂不支持这个功能。'));
    const emoOutside = e => {
      if (!emoPanel.hidden && !emoPanel.contains(e.target) && !faceBtn.contains(e.target)) closeEmo();
    };
    document.addEventListener('pointerdown', emoOutside, true);
    w.cleanup.push(() => document.removeEventListener('pointerdown', emoOutside, true));
    $('.q0c-pop-ok').onclick = closePop;
    $('.q0c-pop-close').onclick = closePop;
    const popEsc = e => {
      if (e.key !== 'Escape') return;
      if (!emoPanel.hidden) closeEmo();
      else if (!pop.hidden) closePop();
    };
    document.addEventListener('keydown', popEsc);
    w.cleanup.push(() => document.removeEventListener('keydown', popEsc));
    const popTitle = $('.q0c-pop-title');
    popTitle.addEventListener('pointerdown', e => {
      if (e.button !== 0 || e.target.closest('button')) return;
      e.preventDefault();
      const pr = panel.getBoundingClientRect(), r = pop.getBoundingClientRect();
      const scale = pr.width / 620 || 1;
      const sx = e.clientX, sy = e.clientY;
      const sl = (r.left - pr.left) / scale, st = (r.top - pr.top) / scale;
      popTitle.setPointerCapture(e.pointerId);
      popTitle.onpointermove = ev => {
        pop.style.left = `${Math.max(0, Math.min(620 - pop.offsetWidth, sl + (ev.clientX - sx) / scale))}px`;
        pop.style.top = `${Math.max(0, Math.min(540 - pop.offsetHeight, st + (ev.clientY - sy) / scale))}px`;
        pop.style.transform = 'none';
      };
      popTitle.onpointerup = () => { popTitle.onpointermove = null; };
      popTitle.onlostpointercapture = () => { popTitle.onpointermove = null; };
    });

    // 底部一行短讯上下滚动：每3秒旧行上滚出、新行下滚入（0.4秒动画），循环。
    // 每窗独立索引/定时器，关窗清理。不看 prefers-reduced-motion：老大明确要
    // 这行新闻滚动，手机开了「减弱动态效果」时之前整行静态不滚（2026-12-24）。
    const adTrack = $('.q0c-ad-track');
    adTrack.firstElementChild.textContent = AD_LINES[0];
    {
      let adIdx = 0, adTimer = 0;
      const rollAd = () => {
        adIdx = (adIdx + 1) % AD_LINES.length;
        const next = document.createElement('span');
        next.textContent = AD_LINES[adIdx];
        adTrack.appendChild(next);
        adTrack.classList.add('rolling');
        adTimer = setTimeout(() => {
          adTrack.classList.remove('rolling');
          adTrack.firstElementChild.remove();
        }, 420);
      };
      const adInterval = setInterval(rollAd, 3000);
      w.cleanup.push(() => { clearInterval(adInterval); clearTimeout(adTimer); });
    }

    w.onClose = () => {
      openChats.delete(friend.id); msgHandlers.delete(friend.id);
      if (typingEls.get(friend.id) === typingEl) typingEls.delete(friend.id);
    };
    // 聊天窗最小化期间来的消息，从任务栏还原/点窗聚焦时补进窗口并通知
    // 主面板已读停跳停闪（不只双击好友行这一条路）。
    w.onFocus = () => drainPending(friend);
    setTimeout(() => input.focus(), 60);
    return w;
  }

  window.Q0Chat = {open: openChat, receive: receiveMsg,
    pendingIds: () => [...pendingMsgs.keys()].filter(id => pendingMsgs.get(id)?.length),
    closeAll: () => [...openChats.values()].forEach(win => win.close())};
})();
