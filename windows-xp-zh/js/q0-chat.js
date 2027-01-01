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
  // 本人昵称读主面板 profile（默认 *～雪～*），聊天/记录里自己那行跟随
  const ownNick = () => {
    try {
      const p = JSON.parse(localStorage.getItem('q0-profile') || '{}');
      if (typeof p.nick === 'string' && p.nick.trim()) return p.nick;
    } catch {}
    return '*～雪～*';
  };
  // 导演控制台来消息：聊天窗开着（未最小化）直接进窗口；没开/最小化先存
  // pending，双击打开（或还原聚焦）时在种子消息后依次补上。主面板据
  // receive 返回值决定头像跳不跳（'open'=不跳，'pending'=跳）。
  // 未读 pending 持久化到 localStorage：刷新页面/退出QQ后重新登录，
  // 主面板据 pendingIds 恢复头像跳+托盘闪，打开聊天补消息后清掉。
  // 聊天记录另行持久化（见下方 history store）：关窗/刷新/退出重登录
  // 都还在，种子消息只在该会话第一次且无记录时出现一次。
  const PENDING_KEY = 'xp-q0-unread';
  const pendingMsgs = new Map();   // friendId -> [{text, time}]
  try {
    const saved = JSON.parse(localStorage.getItem(PENDING_KEY) || '{}');
    if (saved && typeof saved === 'object') {
      for (const [id, list] of Object.entries(saved)) {
        if (!Array.isArray(list)) continue;
        const clean = list.filter(m => m && typeof m.text === 'string' && m.text)
          .map(m => ({text: m.text, time: m.time || '', kind: m.kind || undefined,
            memberId: m.memberId || undefined,
            saved: m.saved || undefined})); // 群未读带成员id；saved=已入聊天记录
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
    const d = XP.now();
    const p = n => String(n).padStart(2, '0');
    return `${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
  };

  // ---- 聊天记录持久化：每会话一份 localStorage
  // key xp-q0-history-v1:<好友id> / xp-q0-history-v1:group:<群id>，
  // 值结构化数组（不存任意HTML防XSS）：[{from:'me'|'peer', senderId?,
  // parts:[{t:'text',v}|{t:'emo',id}], time, kind?}]，表情恢复为本地
  // GIF（id校验0-104）。每会话只留最近500条。清除浏览器数据才没。
  const HISTORY_PREFIX = 'xp-q0-history-v1:';
  const HISTORY_MAX = 500;
  const cleanParts = parts => (Array.isArray(parts) ? parts : [])
    .filter(x => x && ((x.t === 'text' && typeof x.v === 'string') ||
      (x.t === 'emo' && Number.isInteger(x.id) && x.id >= 0 && x.id <= 104)))
    .map(x => x.t === 'text' ? {t: 'text', v: x.v} : {t: 'emo', id: x.id});
  const loadHistory = conv => {
    try {
      const list = JSON.parse(localStorage.getItem(HISTORY_PREFIX + conv) || '[]');
      if (!Array.isArray(list)) return [];
      return list.filter(r => r && (r.from === 'me' || r.from === 'peer'))
        .map(r => ({from: r.from,
          senderId: typeof r.senderId === 'string' ? r.senderId : undefined,
          parts: cleanParts(r.parts),
          time: typeof r.time === 'string' ? r.time : '',
          date: typeof r.date === 'string' ? r.date : '',
          kind: r.kind === 'auto' ? 'auto' : undefined}))
        .filter(r => r.parts.length);
    } catch { return []; }
  };
  const saveHistory = (conv, rec) => {
    try {
      const list = loadHistory(conv);
      const d = XP.now();
      list.push({...rec, parts: cleanParts(rec.parts),
        date: rec.date || `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`});
      localStorage.setItem(HISTORY_PREFIX + conv,
        JSON.stringify(list.slice(-HISTORY_MAX)));
      if (rec.from === 'me') document.dispatchEvent(new CustomEvent('xp-qq-sent',
        {detail: {conv, text: cleanParts(rec.parts).filter(p => p.t === 'text').map(p => p.v).join('')}}));
    } catch { /* 存储满/禁用忽略，不挡聊天 */ }
  };
  // 消息记录面板：点「消息记录」后右侧 QQ秀/成员栏消失、换成记录框（比 QQ秀宽），
  // 不是单独窗口；记录按日期分组，底部搜索栏带放大镜，关键词命中高亮只显示命中条。
  const buildHistoryPanel = (w, conv, nameOf) => {
    const root = document.createElement('div');
    root.className = 'q0h-panel';
    root.hidden = true;
    root.innerHTML = `<div class="q0h-head">消息记录<span class="q0h-count"></span></div>
      <div class="q0h-list-wrap"><div class="q0h-list"></div>
      <div class="q0c-scrollbar" aria-label="记录滚动条">
      <button type="button" class="q0c-scroll-btn q0c-scroll-up" title="向上滚动" aria-label="向上滚动"><span></span></button>
      <div class="q0c-scroll-track"><div class="q0c-scroll-thumb"></div></div>
      <button type="button" class="q0c-scroll-btn q0c-scroll-down" title="向下滚动" aria-label="向下滚动"><span></span></button>
      </div></div>
      <div class="q0h-bar"><span class="q0h-mag" aria-hidden="true"></span>
        <input class="q0h-search" type="text" placeholder="搜索聊天记录"></div>`;
    const listEl = root.querySelector('.q0h-list');
    const searchEl = root.querySelector('.q0h-search');
    const countEl = root.querySelector('.q0h-count');
    const textOf = r => r.parts.filter(p => p.t === 'text').map(p => p.v).join('');
    function render() {
      const kw = searchEl.value.trim();
      const all = loadHistory(conv);
      const rows = kw ? all.filter(r => textOf(r).includes(kw)) : all;
      countEl.textContent = kw ? `${rows.length} 条` : `共 ${all.length} 条`;
      listEl.replaceChildren();
      if (!rows.length) {
        const e = document.createElement('div');
        e.className = 'q0h-empty';
        e.textContent = kw ? '没有找到相关记录。' : '还没有聊天记录。';
        listEl.append(e);
        return;
      }
      let lastDate = '';
      for (const r of rows) {
        const recIndex = all.indexOf(r);
        if (r.date && r.date !== lastDate) {
          lastDate = r.date;
          const dh = document.createElement('div');
          dh.className = 'q0h-date';
          dh.textContent = r.date;
          listEl.append(dh);
        }
        const box = document.createElement('div');
        box.className = 'q0h-msg' + (r.from === 'me' ? ' own' : '');
        const head = document.createElement('div');
        head.className = 'q0h-head';
        head.textContent = `${nameOf(r)} ${r.time || ''}`;
        const body = document.createElement('div');
        body.className = 'q0h-text';
        const text = textOf(r);
        if (kw && text.includes(kw)) {
          text.split(kw).forEach((seg, i, arr) => {
            body.append(document.createTextNode(seg));
            if (i < arr.length - 1) {
              const m = document.createElement('mark');
              m.textContent = kw;
              body.append(m);
            }
          });
        } else body.textContent = text;
        box.append(head, body);
        box.dataset.recIndex = recIndex;
        if (kw) {
          box.classList.add('q0h-hit');
          box.title = '点击跳到这条记录的位置';
          box.addEventListener('click', () => {
            searchEl.value = '';
            render();
            const target = listEl.querySelector(
              `[data-rec-index="${recIndex}"]`);
            if (target) {
              listEl.scrollTop = target.offsetTop - listEl.clientHeight / 2 + target.offsetHeight / 2;
              target.classList.add('q0h-flash');
              setTimeout(() => target.classList.remove('q0h-flash'), 1600);
            }
          });
        }
        listEl.append(box);
      }
      listEl.scrollTop = kw ? 0 : listEl.scrollHeight;
    }
    searchEl.addEventListener('input', render);
    root._renderHistory = render;
    root._focusSearch = () => searchEl.focus();
    return root;
  };
  // 切换记录面板：开则藏 QQ秀/成员栏，关则恢复
  const wireHistoryPanel = (w, conv, nameOf) => {
    const panel = buildHistoryPanel(w, conv, nameOf);
    w.body.querySelector('.q0c-body').append(panel);
    attachMsgScrollbar(w, panel.querySelector('.q0h-list'));
    const btn = w.body.querySelector('.q0c-history');
    btn.addEventListener('click', () => {
      const open = panel.hidden;
      panel.hidden = !open;
      w.body.querySelector('.q0c').classList.toggle('history-open', open);
      // 左侧聊天/输入区宽度不变：窗体向右加宽记录框多出的 108 设计px（按当前缩放）
      if (!w.maximized) {
        const stage = w.body.querySelector('.q0c-stage');
        const scale = Math.min(stage.clientHeight / 540, 1) || 0.9;
        const delta = Math.round(108 * scale) * (open ? 1 : -1);
        const desktop = document.querySelector('#desktop');
        const dw = desktop ? desktop.clientWidth : 1024;
        let width = w.el.offsetWidth + delta;
        let left = w.el.offsetLeft;
        if (left + width > dw - 4) left = Math.max(0, dw - 4 - width);
        w.el.style.width = width + 'px';
        w.el.style.left = left + 'px';
      }
      btn.classList.toggle('sel', open);
      if (open) {
        // 记录框上边与左边白色区（提示条）齐平，下边到底，搜索栏与关闭/发送行对齐
        const body = w.body.querySelector('.q0c-body');
        const notice = w.body.querySelector('.q0c-notice') || w.body.querySelector('.q0c-msgs');
        const br = body.getBoundingClientRect(), nr = notice.getBoundingClientRect();
        const scale = br.height / body.offsetHeight || 1;
        panel.style.marginTop = Math.max(0, (nr.top - br.top) / scale) + 'px';
        panel.style.marginBottom = '0px';
        panel._renderHistory(); panel._focusSearch();
      }
    });
  };
  // 内容归一化为 parts：字符串/输入区fragment（文字+换行+表情img）/parts数组
  const toParts = content => {
    if (typeof content === 'string') return [{t: 'text', v: content}];
    if (Array.isArray(content)) return cleanParts(content);
    const parts = [];
    const walk = node => {
      node.childNodes.forEach(n => {
        if (n.nodeType === 3) parts.push({t: 'text', v: n.textContent});
        else if (n.nodeName === 'BR') parts.push({t: 'text', v: '\n'});
        else if (n.nodeName === 'IMG') {
          const m = /(\d+)\.gif/.exec(n.getAttribute('src') || '');
          if (m) parts.push({t: 'emo', id: Number(m[1])});
        } else if (n.childNodes) walk(n);
      });
    };
    if (content) walk(content);
    return cleanParts(parts);
  };
  // parts 渲染进消息体：文字走 textContent，表情只拼本地GIF路径（无HTML注入）
  const renderParts = (body, parts) => {
    parts.forEach(x => {
      if (x.t === 'text') {
        // 消息里的网址可点：蓝字下划线，点击在 IE 打开（QQ2009 式）
        String(x.v).split(/(https?:\/\/[^\s]+|www\.[^\s]+|[a-z0-9-]+(?:\.[a-z0-9-]+)+\.(?:com|cn|net|org|gov|edu)(?:\.[a-z]{2})?(?:\/[^\s]*)?)/gi).forEach(seg => {
          if (!seg) return;
          if (/^(https?:\/\/|www\.)/i.test(seg) || /^[a-z0-9-]+(?:\.[a-z0-9-]+)+\.(?:com|cn|net|org|gov|edu)/i.test(seg)) {
            const a = document.createElement('a');
            a.className = 'q0c-link'; a.href = '#'; a.textContent = seg;
            a.addEventListener('click', e => {
              e.preventDefault();
              window.XP?.openIE?.(seg.replace(/^https?:\/\//i, ''));
            });
            body.appendChild(a);
          } else body.appendChild(document.createTextNode(seg));
        });
      }
      else {
        const im = document.createElement('img');
        im.className = 'q0c-emo';
        im.src = `assets/q0-emoticons/old/${x.id}.gif`;
        im.alt = `[表情${x.id}]`; im.draggable = false;
        body.appendChild(im);
      }
    });
  };
  // 滚动规则（QQ式简单版）：打开/自己发送必滚到底；收到时若已在底部
  // 附近（80px内）跟到底，正上翻看旧记录不强拽
  const nearBottom = msgs =>
    msgs.scrollHeight - msgs.scrollTop - msgs.clientHeight < 80;
  const scrollBottom = msgs => { msgs.scrollTop = msgs.scrollHeight; };

  // 消息框自绘滚动条（私聊/群聊/讨论组统一，照参考图QQ2009浅蓝玻璃）：
  // 藏原生条，只留上下两个箭头块，滑块高按可见比例、拖滑块/点轨道
  // 翻页/上下钮步进长按连滚；滚轮触摸走原生滚动，scroll事件同步滑块；
  // 内容增减（MutationObserver）/窗体缩放（ResizeObserver）/表情图载入
  // 都重算；不溢出时轨道箭头仍在、滑块占满淡显。
  const MSGS_HTML = `<div class="q0c-msgs-wrap"><div class="q0c-msgs" aria-live="polite"></div>` +
    `<div class="q0c-scrollbar" aria-label="消息滚动条">` +
    `<button type="button" class="q0c-scroll-btn q0c-scroll-up" title="向上滚动" aria-label="向上滚动"><span></span></button>` +
    `<div class="q0c-scroll-track"><div class="q0c-scroll-thumb"></div></div>` +
    `<button type="button" class="q0c-scroll-btn q0c-scroll-down" title="向下滚动" aria-label="向下滚动"><span></span></button>` +
    `</div></div>`;
  function attachMsgScrollbar(w, msgs) {
    const bar = msgs.parentElement.querySelector('.q0c-scrollbar');
    if (!bar) return;
    const track = bar.querySelector('.q0c-scroll-track');
    const thumb = bar.querySelector('.q0c-scroll-thumb');
    const upBtn = bar.querySelector('.q0c-scroll-up');
    const downBtn = bar.querySelector('.q0c-scroll-down');
    function update() {
      const trackH = track.clientHeight;
      const max = msgs.scrollHeight - msgs.clientHeight;
      if (!trackH || max <= 0) {
        bar.classList.add('disabled');
        thumb.style.height = trackH + 'px';
        thumb.style.top = '0px';
        return;
      }
      bar.classList.remove('disabled');
      // 滑块高严格按比例=轨道高×可视高/内容总高（消息少长、消息多短）；
      // 最小16内部px（显示约14.4px≤24）只在极长内容时兜底防抓不住
      const thumbH = Math.max(16, Math.round(trackH * msgs.clientHeight / msgs.scrollHeight));
      const travel = Math.max(0, trackH - thumbH);
      thumb.style.height = thumbH + 'px';
      thumb.style.top = Math.round(travel * msgs.scrollTop / max) + 'px';
    }
    const queue = () => requestAnimationFrame(update);
    msgs.addEventListener('scroll', update, {passive: true});
    const mo = new MutationObserver(queue);
    mo.observe(msgs, {childList: true, subtree: true, characterData: true});
    const ro = new ResizeObserver(queue);
    ro.observe(msgs); ro.observe(track);
    msgs.addEventListener('load', queue, true); // 表情图片载入后内容高变，重算
    // 字体载入后行高可能变：fonts ready/loadingdone 都重算滑块高与位置
    if (document.fonts) {
      document.fonts.ready.then(queue);
      document.fonts.addEventListener?.('loadingdone', queue);
    }
    w.cleanup.push(() => { mo.disconnect(); ro.disconnect();
      document.fonts?.removeEventListener?.('loadingdone', queue); });
    bar.addEventListener('wheel', e => {
      if (e.ctrlKey) return;
      const max = msgs.scrollHeight - msgs.clientHeight;
      if (max <= 0) return;
      e.preventDefault(); e.stopPropagation();
      const unit = e.deltaMode === 1 ? 54 : e.deltaMode === 2 ? msgs.clientHeight : 1;
      msgs.scrollTop += e.deltaY * unit;
      update();
    }, {passive: false});
    thumb.addEventListener('pointerdown', e => {
      if (e.button !== 0 || bar.classList.contains('disabled')) return;
      e.preventDefault(); e.stopPropagation();
      XP.focus(w);
      const max = msgs.scrollHeight - msgs.clientHeight;
      const travel = track.clientHeight - thumb.offsetHeight;
      if (max <= 0 || travel <= 0) return;
      const root = msgs.closest('.q0c');
      const scale = (root ? root.getBoundingClientRect().height / 540 : 1) || 1;
      const startY = e.clientY, startTop = msgs.scrollTop;
      thumb.setPointerCapture(e.pointerId);
      bar.classList.add('dragging');
      thumb.onpointermove = ev => {
        msgs.scrollTop = startTop + (ev.clientY - startY) / scale * max / travel;
        update();
      };
      const end = () => {
        thumb.onpointermove = null;
        bar.classList.remove('dragging');
        update();
      };
      thumb.onpointerup = end;
      thumb.onlostpointercapture = end;
    });
    track.addEventListener('pointerdown', e => {
      if (e.button !== 0 || e.target === thumb ||
          bar.classList.contains('disabled')) return;
      e.preventDefault(); e.stopPropagation();
      XP.focus(w);
      const r = thumb.getBoundingClientRect();
      msgs.scrollTop += (e.clientY < r.top ? -1 : 1) * msgs.clientHeight * 0.9;
      update();
    });
    const bindArrow = (btn, dir) => {
      let delay = null, repeat = null;
      const stop = () => { clearTimeout(delay); clearInterval(repeat); delay = repeat = null; };
      btn.addEventListener('pointerdown', e => {
        if (e.button !== 0 || bar.classList.contains('disabled')) return;
        e.preventDefault(); e.stopPropagation();
        XP.focus(w);
        const step = () => { msgs.scrollTop += dir * 54; update(); };
        step();
        delay = setTimeout(() => { repeat = setInterval(step, 60); }, 350);
        btn.setPointerCapture(e.pointerId);
      });
      btn.addEventListener('pointerup', stop);
      btn.addEventListener('pointercancel', stop);
      btn.addEventListener('lostpointercapture', stop);
      w.cleanup.push(stop);
    };
    bindArrow(upBtn, -1);
    bindArrow(downBtn, 1);
    queue();
  }

  // skipSaved：新开窗已从聊天记录恢复（含关窗时入记录的未读），
  // drain 只清pending不重复渲染；已开窗聚焦补消息则正常渲染
  function drainPending(friend, skipSaved) {
    const list = pendingMsgs.get(friend.id);
    const handler = msgHandlers.get(friend.id);
    if (!list || !list.length || !handler) return;
    pendingMsgs.delete(friend.id);
    savePending();
    // 未读补进窗口：时间用收到时刻（与聊天记录一致），saved 的已入
    // 记录、恢复渲染不重复存
    list.forEach(m => { if (!(skipSaved && m.saved))
      handler(m.text, m.time || undefined, m.kind, {restore: !!m.saved}); });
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
    const at = timeNow();
    // 关窗/最小化/失焦收到也立刻入聊天记录，打开时只恢复渲染不重复存
    saveHistory(friend.id, {from: 'peer', senderId: friend.id,
      parts: toParts(text), time: at, kind});
    const list = pendingMsgs.get(friend.id) || [];
    list.push({text, time: at, kind, saved: true});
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
    const left = Math.max(4, Math.min(dw - 562, 64 + off));
    const top = Math.max(4, Math.min(dh - 490, 30 + off));
    const w = XP.createWindow({
      title: `${friend.nick} - QQ2009`, icon: 'q0', app: 'q0-chat-' + friend.id,
      // 显示558×486（设计面620×540等比缩0.9，1024×768基准）
      className: 'q0-chat-window', width: 558, height: 486,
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
          ${MSGS_HTML}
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
      const s = Math.min(stage.clientWidth / panel.offsetWidth, stage.clientHeight / 540);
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

    // 消息区：有聊天记录先按时间旧上新下恢复并滚到底看最新；无记录
    // 第一次才塞种子一句（种子也入记录，之后不重复）。发送/收到追加
    // 底部并入记录（restore 的只渲染不重复存）。
    const msgs = $('.q0c-msgs');
    attachMsgScrollbar(w, msgs);
    msgs.addEventListener('contextmenu', e => e.stopPropagation()); // 聊天文字可选中，右键走浏览器复制菜单
    const appendMsg = (who, text, own, atTime, kind, opts = {}) => {
      const wasNear = nearBottom(msgs);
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
      const parts = toParts(text);
      renderParts(body, parts);
      box.append(hd, body);
      msgs.appendChild(box);
      if (!opts.restore)
        saveHistory(friend.id, {from: own ? 'me' : 'peer',
          senderId: own ? undefined : friend.id, parts,
          time: time.textContent, kind});
      if (!opts.deferScroll && (own || opts.forceScroll || wasNear))
        scrollBottom(msgs);
    };
    // 小玉预制记录：首次打开种入（已有记录不覆盖，删空后刷新会重新种入）
    if (friend.id === 'c0' && !loadHistory('c0').length &&
        Array.isArray(window.Q0_SEED_HISTORY_C0)) {
      try { localStorage.setItem(HISTORY_PREFIX + 'c0',
        JSON.stringify(window.Q0_SEED_HISTORY_C0)); } catch {}
    }
    const history = loadHistory(friend.id);
    if (history.length) {
      history.forEach(r => appendMsg(r.from === 'me' ? ownNick() : friend.nick,
        r.parts, r.from === 'me', r.time || undefined, r.kind,
        {restore: true, deferScroll: true}));
      scrollBottom(msgs); // 打开滚到底看最新，往上滚看旧记录
    }
    // 导演来消息入口：开着直达，未读 pending 打开时补上（见 receiveMsg）。
    msgHandlers.set(friend.id, (text, atTime, kind, opts) =>
      appendMsg(friend.nick, text, false, atTime, kind, opts));
    drainPending(friend, true);
    scrollBottom(msgs);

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
      appendMsg(ownNick(), frag, true);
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
    wireHistoryPanel(w, friend.id,
      r => r.from === 'me' ? ownNick() : friend.nick);
    iconBtns.forEach(btn => {
      if (btn === faceBtn || btn.classList.contains('q0c-history')) return;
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

  // ---- QQ群聊（680×540 青色皮肤同私聊）：群数据 data/groups.csv 表驱动，
  // 主面板组装 group{members:[好友对象共享引用],bindHover,onPrivate} 传入。
  // 未读 pending 键 group:<群id>（带 memberId），与好友未读同一持久化；
  // 窗开聚焦直达、最小化/失焦任务栏静态淡橙+pending、关闭只 pending，
  // 主面板据返回值/事件做群头像跳+托盘群头像闪。收到必响 msg.mp3。----
  const openGroupChats = new Map();
  const groupMsgHandlers = new Map(); // groupId -> (member, text) => append
  const groupKey = group => 'group:' + group.id;
  const playMsgSound = () => {
    try { new Audio('assets/q02008/sounds-qq2006/msg.mp3').play().catch(() => {}); }
    catch { /* 无音频忽略 */ }
  };
  function drainGroupPending(group, skipSaved) {
    const key = groupKey(group);
    const list = pendingMsgs.get(key);
    const handler = groupMsgHandlers.get(group.id);
    if (!list || !list.length || !handler) return;
    pendingMsgs.delete(key);
    savePending();
    list.forEach(m => {
      if (skipSaved && m.saved) return; // 已随群记录恢复，不重复渲染
      const member = group.members.find(x => x.id === m.memberId) || group.members[0];
      if (member) handler(member, m.text,
        {atTime: m.time || undefined, restore: !!m.saved});
    });
    notifyRead(key);
  }
  function receiveGroup(group, member, text) {
    if (!XP.zhEdition || !group || !member || !text) return null;
    playMsgSound(); // 无论什么状态收到群消息都响
    const existing = openGroupChats.get(group.id);
    if (existing && !existing.minimized && XP.active === existing.id) {
      groupMsgHandlers.get(group.id)?.(member, text);
      return 'open';
    }
    if (existing) XP.setTaskAlert?.(existing, true);
    const key = groupKey(group);
    const at = timeNow();
    saveHistory(key, {from: 'peer', senderId: member.id,
      parts: toParts(text), time: at}); // 关窗收到也入群聊天记录
    const list = pendingMsgs.get(key) || [];
    list.push({text, time: at, memberId: member.id, saved: true});
    pendingMsgs.set(key, list);
    savePending();
    return 'pending';
  }
  function openGroup(group) {
    if (!XP.zhEdition || !group) return null;
    const existing = openGroupChats.get(group.id);
    if (existing) { XP.focus(existing); drainGroupPending(group); return existing; }
    const desktop = document.querySelector('#desktop');
    const dw = desktop ? desktop.clientWidth : 1024;
    const dh = desktop ? desktop.clientHeight : 768;
    const off = (cascade++ % 5) * 26;
    const left = Math.max(4, Math.min(dw - 616, 40 + off));
    const top = Math.max(4, Math.min(dh - 490, 24 + off));
    const isDisc = group.type === 'discussion';
    const w = XP.createWindow({
      title: isDisc ? `讨论组：主题-${group.name} - QQ2009`
        : `${group.name}(${group.members.length}) - QQ2009`, icon: 'q0-group',
      app: 'q0-group-' + group.id, className: 'q0-chat-window q0-group-window',
      width: 612, height: 486, minWidth: 520, minHeight: 420, left, top, // 显示612×486，设计面680×540缩0.9
    });
    openGroupChats.set(group.id, w);
    const toolBtns = TOOLS.map(([img, label, caret]) =>
      `<button type="button" class="q0c-tool${caret ? ' has-caret' : ''}" data-img="${img}" title="${label}" aria-label="${label}">` +
      `<img src="${BASE}${img}.png" alt="" draggable="false">${caret ? '<i></i>' : ''}</button>`).join('');
    // 群窗底部格式行照参考图只留 A/表情/图片 + 消息记录下拉
    const fmtBtns = FORMATS.filter(([img]) =>
      ['fmt-font', 'fmt-face', 'fmt-image'].includes(img)).map(([img, label, caret]) =>
      `<button type="button" class="q0c-fmt${caret ? ' wide' : ''}${img === 'fmt-font' ? ' fmt-font-btn' : ''}" data-img="${img}" title="${label}" aria-label="${label}">` +
      `<img src="${BASE}${img}.png" alt="" draggable="false">${caret ? '<i></i>' : ''}</button>`).join('');
    w.body.innerHTML = `<div class="q0c-stage"><div class="q0c q0c-group">
      <div class="q0c-head">
        <img class="q0c-avatar q0g-avatar" src="assets/q02008/group/group-avatar.png" alt="" draggable="false">
        <div class="q0c-nick"><span class="q0g-title"></span></div>
        <div class="q0c-sig"><span class="q0g-sub"></span></div>
        <img class="q0c-capimg" src="${MAIN_BASE}cap_buttons.png" alt="" draggable="false">
        <button type="button" class="q0c-cap q0c-cap-min" aria-label="最小化" title="最小化"></button>
        <button type="button" class="q0c-cap q0c-cap-max" aria-label="最大化" title="最大化"></button>
        <button type="button" class="q0c-cap q0c-cap-close" aria-label="关闭" title="关闭"></button>
      </div>
      <div class="q0c-body">
        <div class="q0c-main">
          <div class="q0c-tools q0g-tools">${toolBtns}<button type="button" class="q0c-more" title="更多" aria-label="更多">&gt;&gt;</button></div>
          ${MSGS_HTML}
          <div class="q0c-format">${fmtBtns}
            <button type="button" class="q0c-history" title="消息记录"><img src="${BASE}fmt-history.png" alt="" draggable="false">消息记录<i></i></button>
          </div>
          <div class="q0c-input" contenteditable="true" role="textbox" aria-label="输入群消息" spellcheck="false"></div>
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
        <div class="q0g-side${isDisc ? ' discussion' : '' }">
          ${isDisc ? '' : `<div class="q0g-dynamic"><div class="q0g-dynamic-head">群动态</div>
            <div class="q0g-dynamic-body"></div></div>`}
          <div class="q0g-side-head"></div>
          ${isDisc ? '' : '<input type="text" class="q0g-member-search" placeholder="搜索群成员" aria-label="搜索群成员" spellcheck="false">'}
          <div class="q0g-members"></div>
        </div>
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
    // 标题头两行照参考图：普通群 群名+（普通群）小字；讨论组
    // 「讨论组：」/「主题-××讨论组」。公告进右栏群动态白框。
    $('.q0g-title').textContent = isDisc ? '讨论组：' : group.name;
    $('.q0c-nick').title = isDisc ? `讨论组：主题-${group.name}`
      : `${group.name} 群号${group.number}`;
    $('.q0g-sub').textContent = isDisc ? `主题-${group.name}` : '（普通群）';
    $('.q0c-sig').title = group.announcement;
    const dynBody = $('.q0g-dynamic-body');
    if (dynBody) dynBody.textContent = `群公告：${group.announcement}`;
    const fit = () => {
      const s = Math.min(stage.clientWidth / panel.offsetWidth, stage.clientHeight / 540);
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

    // 多人消息：不带头像，「昵称(QQ号) 时间」一行（昵称不分会员
    // 统一深蓝、括号QQ号链接蓝下划线只样式不跳转、时间深蓝），下一行消息体点阵宋体同私聊；自己无固定
    // QQ号，只写「雪美 时间」。表情 GIF 行内混排原生循环。
    const msgs = $('.q0c-msgs');
    attachMsgScrollbar(w, msgs);
    msgs.addEventListener('contextmenu', e => e.stopPropagation()); // 聊天文字可选中，右键走浏览器复制菜单
    const appendGroupMsg = (member, text, own, opts = {}) => {
      const wasNear = nearBottom(msgs);
      const box = document.createElement('div');
      box.className = 'q0c-msg q0g-msg' + (own ? ' own' : '');
      const hd = document.createElement('div');
      hd.className = 'q0c-msg-head';
      const name = document.createElement('span');
      name.textContent = own ? ownNick() : member.nick;
      hd.appendChild(name);
      if (!own && member) {
        const account = document.createElement('span');
        account.className = 'q0g-msg-account';
        account.textContent = `(${member.account})`;
        hd.appendChild(account);
      }
      const time = document.createElement('span');
      time.className = 'q0g-msg-time';
      time.textContent = opts.atTime || timeNow();
      hd.appendChild(time);
      const body = document.createElement('div');
      body.className = 'q0c-msg-text q0g-msg-text';
      const parts = toParts(text);
      renderParts(body, parts);
      box.append(hd, body);
      msgs.appendChild(box);
      if (!opts.restore)
        saveHistory(groupKey(group), {from: own ? 'me' : 'peer',
          senderId: own ? undefined : member?.id, parts,
          time: time.textContent});
      if (!opts.deferScroll && (own || opts.forceScroll || wasNear))
        scrollBottom(msgs);
    };
    groupMsgHandlers.set(group.id, (member, text, opts) =>
      appendGroupMsg(member, text, false, opts));
    // 有群聊天记录先恢复（发送者/会员红名/时间/表情按记录还原）滚到底；
    // 无记录第一次才塞种子几条2009味（种子入记录，之后不重复），
    // 未读 pending 随后补上
    const groupHistory = loadHistory(groupKey(group));
    if (groupHistory.length) {
      groupHistory.forEach(r => {
        const m = r.from === 'me' ? null
          : group.members.find(x => x.id === r.senderId) || group.members[0];
        appendGroupMsg(m, r.parts, r.from === 'me',
          {atTime: r.time || undefined, restore: true, deferScroll: true});
      });
      scrollBottom(msgs);
    }
    drainGroupPending(group, true);
    scrollBottom(msgs); // 打开群窗滚到底看最新

    // 右侧成员列表：群主置顶，其余在线>离开>离线；会员红名+红企鹅、
    // 离开灰蓝时钟、离线头像灰；点头像悬停1秒资料卡（主面板 bindHover），
    // 双击成员开私聊。导演台切状态即时重排重数。
    const membersEl = $('.q0g-members');
    const awayClockHtml = '<span class="q0g-away-clock" title="离开"><svg width="12.5" height="12.5" viewBox="0 0 12.5 12.5" shape-rendering="crispEdges">' +
      '<circle cx="6.25" cy="6.25" r="5.35" fill="#ffffff" stroke="#5f708c" stroke-width="1"/>' +
      '<path d="M6.25 2.7 V6.25 H9.8" fill="none" stroke="#5f708c" stroke-width="1" stroke-linecap="square" stroke-linejoin="miter"/></svg></span>';
    let memberQuery = '';
    const renderMembers = () => {
      const rank = m => m.status === 'online' ? 0 : m.status === 'away' ? 1 : 2;
      const sorted = [...group.members].sort((a, b) =>
        (b.id === group.ownerId) - (a.id === group.ownerId) ||
        rank(a) - rank(b) || (a.order ?? 0) - (b.order ?? 0));
      const onlineN = group.members.filter(m => m.online).length;
      $('.q0g-side-head').textContent =
        `${isDisc ? '讨论成员' : '群成员'}(${onlineN}/${group.members.length})`;
      membersEl.innerHTML = '';
      sorted.filter(m => !memberQuery ||
        m.nick.toLowerCase().includes(memberQuery) ||
        String(m.account).includes(memberQuery)).forEach(m => {
        const row = document.createElement('div');
        row.className = 'q0g-member' + (m.online ? '' : ' off');
        row.dataset.id = m.id;
        row.dataset.status = m.status;
        row.title = `${m.nick}(${m.account})` +
          (m.id === group.ownerId ? ' 群主' : '') +
          (m.status === 'away' ? ' - 离开' : m.online ? '' : ' - 离线') + '，双击私聊';
        const avWrap = document.createElement('span');
        avWrap.className = 'q0g-member-av';
        const im = document.createElement('img');
        im.src = m.avatar; im.alt = ''; im.draggable = false;
        if (group.bindHover) group.bindHover(im, m); // 悬停成员头像1秒资料卡照常
        avWrap.appendChild(im);
        if (m.status === 'away') avWrap.insertAdjacentHTML('beforeend', awayClockHtml);
        const nick = document.createElement('span');
        nick.className = 'q0g-member-nick' + (m.vip ? ' vip' : '') +
          (m.vip && m.status === 'offline' ? ' off' : '');
        nick.textContent = m.nick;
        row.append(avWrap, nick);
        if (m.vip) {
          const badge = document.createElement('img');
          badge.className = 'q0g-vip-badge';
          badge.src = 'assets/q02008/profile/vip-penguin.png';
          badge.alt = 'QQ会员'; badge.title = `QQ会员VIP${m.vip}`; badge.draggable = false;
          row.appendChild(badge);
        }
        if (m.id === group.ownerId) {
          // 群主不挂黄色小牌，昵称后跟普通括号文字（会员红名时仍灰黑）
          const tag = document.createElement('span');
          tag.className = 'q0g-owner-note'; tag.textContent = '（群主）';
          row.appendChild(tag);
        }
        row.onclick = () => {
          membersEl.querySelectorAll('.q0g-member').forEach(el => el.classList.remove('sel'));
          row.classList.add('sel');
        };
        row.ondblclick = e => {
          e.preventDefault();
          group.onPrivate?.(m); // 双击成员开私聊（主面板清未读/停闪）
        };
        membersEl.appendChild(row);
      });
    };
    renderMembers();
    const memberSearch = $('.q0g-member-search');
    if (memberSearch) memberSearch.addEventListener('input', () => {
      memberQuery = memberSearch.value.trim().toLowerCase();
      renderMembers(); // 真过滤成员（昵称/QQ号）
    });
    const onGroupStatus = e => {
      if (group.members.some(m => m.id === e.detail?.friendId)) renderMembers();
    };
    window.addEventListener('q0-friend-status', onGroupStatus);
    w.cleanup.push(() => window.removeEventListener('q0-friend-status', onGroupStatus));

    const input = $('.q0c-input');
    const inputEmpty = () => !input.querySelector('img') && !input.textContent.trim();
    const send = () => {
      if (inputEmpty()) { input.focus(); return; }
      const frag = document.createDocumentFragment();
      while (input.firstChild) frag.appendChild(input.firstChild);
      appendGroupMsg(null, frag, true);
      input.focus();
    };
    $('.q0c-send-btn').onclick = send;
    input.addEventListener('keydown', e => {
      if (e.key !== 'Enter' || e.isComposing) return;
      e.preventDefault();
      if (e.shiftKey || e.ctrlKey) {
        document.execCommand('insertLineBreak');
        return;
      }
      send();
    });
    input.addEventListener('paste', e => {
      e.preventDefault();
      const text = (e.clipboardData || window.clipboardData)?.getData('text/plain') || '';
      if (text) document.execCommand('insertText', false, text);
    });

    // 格式栏/表情面板复用私聊样式与105表情顺序；表情外图标暂不支持弹窗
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
      pop.style.left = ''; pop.style.top = ''; pop.style.transform = '';
    };
    wireHistoryPanel(w, groupKey(group),
      r => r.from === 'me' ? ownNick()
        : (group.members.find(x => x.id === r.senderId)?.nick || '群成员'));
    iconBtns.forEach(btn => {
      if (btn === faceBtn || btn.classList.contains('q0c-history')) return;
      btn.addEventListener('click', () => {
        iconBtns.forEach(b => b.classList.toggle('sel', b === btn));
        showPop(`${btn.title}暂不支持这个功能。`);
        btn.classList.add('sel');
      });
    });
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

    // 底部滚动新闻条保留（同私聊10条3秒滚动）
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
      openGroupChats.delete(group.id);
      groupMsgHandlers.delete(group.id);
    };
    w.onFocus = () => drainGroupPending(group);
    setTimeout(() => input.focus(), 60);
    return w;
  }

  window.Q0Chat = {open: openChat, receive: receiveMsg,
    openGroup, receiveGroup,
    pendingIds: () => [...pendingMsgs.keys()].filter(id => pendingMsgs.get(id)?.length),
    closeAll: () => [...openChats.values(), ...openGroupChats.values()]
      .forEach(win => win.close())};
})();
