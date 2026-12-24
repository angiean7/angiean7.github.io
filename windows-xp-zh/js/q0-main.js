'use strict';
(() => {
  // QQ2009 主面板（v9 样式收窄 236×600：原 295 减五分之一）：登录成功后关登录窗直接跳出。
  // 素材在 assets/q02008/main/，样式 q0-main.css，只中文系统。
  const BASE = 'assets/q02008/main/';
  const NAV = ['nav_penguin_avatar.png', 'nav_icon_02_globe_folder.svg', 'nav_icon_03_pai.svg',
    'nav_icon_04_chong_coin.svg', 'nav_icon_05_qzone_star.svg', 'nav_icon_06_gu.svg',
    'nav_icon_07_heart_brick.svg', 'nav_icon_08_plus.svg'];
  const CONTACTS = [
    ['淡莣、', '♪ 听着歌，假装不难过', 1],
    ['★彡夜未央彡★', '哥抽的不是烟，是寂寞', 1],
    ['Miss丶小样°', '〃莪吥媞伱想象中那样的女孩', 0],
    ['无心╰☆╮', '嗯哼…作业写完了吗', 1],
    ['乖乖猪╭⌒☆', '早起的鸟儿有虫吃，早起的虫儿被鸟吃', 1],
    ['Ever丶seen', '在线隐身中，勿扰', 0],
    ['.小情绪°', '。感冒了，谁借我抄作业', 1],
    ['@心碎★神话&', '爱过，痛过，才懂', 0],
    ['『烟圈缭绕』', '【迈克尔·杰克逊】永远的King of Pop', 1],
    ['∮bear…', '树欲静而风不止，子欲养而亲不待', 1],
    ['⊙◎:⊙◎', '带她去看雪……', 0],
    ['-恋☆梦-', '当你受到困扰或遇到困难时，第一个想到谁', 1],
  ];
  // 好友分组（照参考图）：登录后默认全展开，点标题收起/再展开；会话内手动状态有效，重新登录再全展开。
  // members 为 CONTACTS 下标，'star' 为星标行；计数按在线标记实算。
  const GROUPS = [
    {id: 'g1', name: '挥霍，青春。', members: [0, 1, 2, 3]},
    {id: 'g2', name: 'の━━━＞', members: [4, 5, 6]},
    {id: 'g3', name: '我们，无奈。', members: [7, 8, 9]},
    {id: 'g4', name: '珍惜，那情。', members: [10, 11, 'star']},
    {id: 'g5', name: '陌生人', members: []},
  ];
  const GROUP_KEY = 'q0-main-groups';
  const savedNames = (() => {
    try { return JSON.parse(localStorage.getItem(GROUP_KEY) || '{}') || {}; }
    catch { return {}; }
  })();
  // 状态文字与绿圆颜色随登录选择，图标同尺寸同位置 (59,31) 11×11。
  const STATUS = {
    '在线': {label: '[我在线上]', stops: ['#d9f7a3', '#8fd94a', '#57a51e'], ring: '#4e9a1f',
      glyph: '<path d="M2.6 6 L4.6 8 L8.4 3.2" fill="none" stroke="#1c6e12" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>'},
    '隐身': {label: '[隐身]', stops: ['#f2f2f2', '#c9c9c9', '#9a9a9a'], ring: '#8a8a8a', glyph: ''},
    '忙碌': {label: '[忙碌]', stops: ['#ffc9b8', '#f2795c', '#d63c1e'], ring: '#b02e14',
      glyph: '<path d="M2.8 5.5 H8.2" fill="none" stroke="#ffffff" stroke-width="1.8" stroke-linecap="round"/>'},
    '离开': {label: '[离开]', stops: ['#fff3b0', '#ffd94a', '#e8a812'], ring: '#c78d0a',
      glyph: '<path d="M5.5 2.8 V5.5 L7.4 6.8" fill="none" stroke="#7a5500" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>'},
  };
  let seq = 0;

  function openMain({account = '', status = '在线'} = {}) {
    if (!XP.zhEdition) return;
    if (XP.singleton('q0-main')) return;
    const st = STATUS[status] || STATUS['在线'];
    const desktop = document.querySelector('#desktop');
    const dw = desktop ? desktop.clientWidth : 1024;
    const left = Math.max(0, dw - 236 - 24);
    const w = XP.createWindow({title: 'QQ2009', icon: 'q0', app: 'q0-main',
      className: 'q0-main-window', width: 236, height: 600,
      minWidth: 236, minHeight: 600, left, top: 12});
    const gid = 'q0m-stg-' + (++seq);
    w.body.innerHTML = `<div class="q0m-stage"><div class="q0m">
      <div class="q0m-title">
        <svg class="q0m-tglass" viewBox="0 0 64 18" aria-label="QQ2009"><defs>
          <linearGradient id="q0m-tglass-${seq}" gradientUnits="userSpaceOnUse" x1="0" y1="1" x2="0" y2="16">
            <stop offset="0" stop-color="#ffffff"/><stop offset=".2" stop-color="#e6faff"/>
            <stop offset=".4" stop-color="#a8e7fc"/><stop offset=".52" stop-color="#7fd2f6"/>
            <stop offset=".63" stop-color="#38a9de"/><stop offset=".8" stop-color="#8fdcf8"/>
            <stop offset="1" stop-color="#f2feff"/></linearGradient>
          <linearGradient id="q0m-tspec-${seq}" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="#ffffff" stop-opacity=".98"/>
            <stop offset=".55" stop-color="#ffffff" stop-opacity=".55"/>
            <stop offset="1" stop-color="#ffffff" stop-opacity="0"/></linearGradient>
          <linearGradient id="q0m-tbot-${seq}" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="#d8f7ff" stop-opacity="0"/>
            <stop offset="1" stop-color="#eafcff" stop-opacity=".85"/></linearGradient>
          <clipPath id="q0m-tclip-${seq}"><text x="0" y="14.5" font-family="Tahoma,'Noto Sans CJK SC',sans-serif" font-size="14" font-weight="700" letter-spacing=".2">QQ2009</text></clipPath>
          <clipPath id="q0m-ttop-${seq}"><rect x="-2" y="0" width="68" height="7.5"/></clipPath>
          <filter id="q0m-tsh-${seq}" x="-20%" y="-20%" width="140%" height="160%"><feGaussianBlur stdDeviation=".45"/></filter>
        </defs>
        <text x=".7" y="15.4" font-family="Tahoma,'Noto Sans CJK SC',sans-serif" font-size="14" font-weight="700" letter-spacing=".2" fill="rgba(0,74,120,.55)" filter="url(#q0m-tsh-${seq})">QQ2009</text>
        <text x="0" y="14.5" font-family="Tahoma,'Noto Sans CJK SC',sans-serif" font-size="14" font-weight="700" letter-spacing=".2" fill="url(#q0m-tglass-${seq})" stroke="#0873ad" stroke-width=".7" paint-order="stroke" stroke-linejoin="round">QQ2009</text>
        <g clip-path="url(#q0m-tclip-${seq})">
          <ellipse cx="17" cy=".5" rx="36" ry="9.5" transform="rotate(-7 17 .5)" fill="url(#q0m-tspec-${seq})"/>
          <ellipse cx="46" cy="2.5" rx="17" ry="5.5" transform="rotate(-10 46 2.5)" fill="url(#q0m-tspec-${seq})" opacity=".75"/>
          <rect x="0" y="11" width="64" height="7" fill="url(#q0m-tbot-${seq})"/>
          <ellipse cx="30" cy="17.5" rx="34" ry="4.5" fill="#ffffff" opacity=".35"/>
        </g>
        <g clip-path="url(#q0m-ttop-${seq})"><text x="0" y="14.5" font-family="Tahoma,'Noto Sans CJK SC',sans-serif" font-size="14" font-weight="700" letter-spacing=".2" fill="none" stroke="rgba(255,255,255,.9)" stroke-width=".45">QQ2009</text></g>
        </svg>
        <img class="q0m-capimg" src="${BASE}cap_buttons.png" alt="" draggable="false">
        <button type="button" class="q0m-cap q0m-cap-min" aria-label="最小化" title="最小化"></button>
        <button type="button" class="q0m-cap q0m-cap-max" aria-label="最大化" title="最大化"></button>
        <button type="button" class="q0m-cap q0m-cap-close" aria-label="关闭" title="关闭"></button>
      </div>
      <div class="q0m-profile">
        <img class="q0m-avatar" src="${BASE}profile_avatar.png" alt="" draggable="false">
        <svg class="q0m-dot" width="11" height="11" viewBox="0 0 11 11" aria-label="${status}"><defs>
          <radialGradient id="${gid}" cx=".38" cy=".3" r=".85">
            <stop offset="0" stop-color="${st.stops[0]}"/><stop offset=".55" stop-color="${st.stops[1]}"/>
            <stop offset="1" stop-color="${st.stops[2]}"/></radialGradient></defs>
          <circle cx="5.5" cy="5.5" r="5" fill="url(#${gid})" stroke="${st.ring}" stroke-width=".6"/>${st.glyph}</svg>
        <svg class="q0m-caret" width="7" height="4" viewBox="0 0 7 4"><polygon points="0,0 7,0 3.5,4" fill="#2a6a97"/></svg>
        <div class="q0m-nick">雪美<span>${st.label}</span></div>
        <div class="q0m-sig">🐹 今天也要可爱一点，对呀</div>
        <img class="q0m-sun" src="${BASE}weather_sun.svg" alt="" draggable="false">
      </div>
      <img class="q0m-topstrip" src="${BASE}top_shortcut_strip.png" alt="" draggable="false">
      <button type="button" class="q0m-qzone" title="QQ空间" aria-label="QQ空间"></button>
      <div class="q0m-search"><div class="q0m-pill"></div>
        <input type="text" placeholder="搜索好友及关联信息" aria-label="搜索好友及关联信息" spellcheck="false">
        <img src="${BASE}search_icon_orig.png" alt="" draggable="false"></div>
      <div class="q0m-tabs"><div class="q0m-selbg"></div>
        <img class="q0m-ti1" src="${BASE}tab_icon1_clean.png" alt="" draggable="false">
        <img class="q0m-ti2" src="${BASE}tab_icon2_clean.png" alt="" draggable="false">
        <img class="q0m-ti3" src="${BASE}tab_icon3_clean.png" alt="" draggable="false">
        <button type="button" class="q0m-tab" data-tab="0" style="left:0;width:68px" aria-label="联系人"></button>
        <button type="button" class="q0m-tab" data-tab="1" style="left:68px;width:70px" aria-label="群"></button>
        <button type="button" class="q0m-tab" data-tab="2" style="left:138px;width:68px" aria-label="最近联系人"></button>
      </div>
      <div class="q0m-rail"></div>
      <div class="q0m-list"></div>
      <div class="q0m-scrollbar" aria-label="好友列表滚动条">
        <button type="button" class="q0m-scroll-btn q0m-scroll-up" aria-label="向上滚动"><span></span></button>
        <div class="q0m-scroll-track"><div class="q0m-scroll-thumb"></div></div>
        <button type="button" class="q0m-scroll-btn q0m-scroll-down" aria-label="向下滚动"><span></span></button>
      </div>
      <img class="q0m-bottom" src="${BASE}bottom_toolbar.png" alt="" draggable="false">
    </div></div>`;

    const $ = s => w.body.querySelector(s);
    const panel = $('.q0m'), stage = $('.q0m-stage');

    // 最大化时面板等比放大居中，还原回 236×600 原样。
    const fit = () => {
      const s = Math.min(stage.clientWidth / 236, stage.clientHeight / 600);
      panel.style.transform = s && Math.abs(s - 1) > 0.001 ? `scale(${s})` : '';
    };
    if (window.ResizeObserver) {
      const ro = new ResizeObserver(fit);
      ro.observe(stage);
      w.cleanup.push(() => ro.disconnect());
    }
    fit();

    // 标题三按钮热区真功能；关闭 = 退出 QQ（托盘企鹅一并消失）。
    $('.q0m-cap-min').onclick = () => XP.minimize(w);
    $('.q0m-cap-max').onclick = () => XP.maximize(w);
    $('.q0m-cap-close').onclick = () => w.close();

    // 快捷条第一个黄色星星Z = QQ空间：点击弹出IE打开号主人空间页，
    // 已有IE则聚焦复用/新标签（XP.openIE），其他快捷图标不动。只中文系统（主面板本就限定）。
    $('.q0m-qzone').onclick = () => {
      if (!XP.zhEdition) return;
      if (XP.openIE) XP.openIE('qzone.qq.com');
      else XP.open('ie', 'qzone.qq.com');
    };

    // 拖 QQ 标题移动窗口（按钮热区不拖）。
    const title = $('.q0m-title');
    title.addEventListener('pointerdown', e => {
      if (e.button !== 0 || e.target.closest('button') || w.maximized) return;
      XP.focus(w);
      e.preventDefault();
      const el = w.el, area = document.querySelector('#desktop');
      const sx = e.clientX, sy = e.clientY, sl = el.offsetLeft, stop = el.offsetTop;
      title.setPointerCapture(e.pointerId);
      title.onpointermove = ev => {
        const scale = XP.uiScale || 1;
        el.style.left = `${Math.max(-el.offsetWidth + 100, Math.min(area.clientWidth - 90, sl + (ev.clientX - sx) / scale))}px`;
        el.style.top = `${Math.max(0, Math.min(area.clientHeight - 29, stop + (ev.clientY - sy) / scale))}px`;
      };
      title.onpointerup = () => { title.onpointermove = null; };
      title.onlostpointercapture = () => { title.onpointermove = null; };
    });
    title.addEventListener('dblclick', e => {
      if (!e.target.closest('button')) XP.maximize(w);
    });

    // 侧栏 8 图标点击切换浅选中阴影。
    const rail = $('.q0m-rail');
    NAV.forEach((n, i) => {
      const item = document.createElement('button');
      item.type = 'button';
      item.className = 'q0m-navitem' + (i === 0 ? ' sel' : '');
      item.style.top = (1 + i * 30) + 'px';
      item.setAttribute('aria-label', '侧栏图标' + (i + 1));
      const im = document.createElement('img');
      im.src = BASE + n; im.alt = ''; im.draggable = false;
      item.appendChild(im);
      item.onclick = () => {
        rail.querySelectorAll('.q0m-navitem').forEach(el => el.classList.remove('sel'));
        item.classList.add('sel');
      };
      rail.appendChild(item);
    });

    // 好友分组列表：分组行左小三角+黑名+[在线/总数]，点标题展开/收起，
    // 双击或右键「重命名分组」原地改名（IME 可用），名字存 localStorage。
    const list = $('.q0m-list');
    // 真滚动条（外观照原切图：淡轨道、小方箭头、玻璃滑块）：
    // 原来右侧只是一张滚动条切图、列表原生滚动条又被隐藏，
    // 所以滑块拖不动；现在滑块按可见比例大小、与 scrollTop 双向同步。
    const scrollbar = $('.q0m-scrollbar');
    const scrollTrack = $('.q0m-scroll-track');
    const scrollThumb = $('.q0m-scroll-thumb');
    const scrollUpBtn = $('.q0m-scroll-up');
    const scrollDownBtn = $('.q0m-scroll-down');
    function updateScrollbar() {
      const trackH = scrollTrack.clientHeight;
      const max = list.scrollHeight - list.clientHeight;
      if (!trackH || max <= 0) {
        scrollbar.classList.add('disabled');
        scrollThumb.style.height = trackH + 'px';
        scrollThumb.style.top = '0px';
        if (list.scrollTop !== 0) list.scrollTop = 0;
        return;
      }
      scrollbar.classList.remove('disabled');
      const thumbH = Math.max(28, Math.round(trackH * list.clientHeight / list.scrollHeight));
      const travel = Math.max(0, trackH - thumbH);
      scrollThumb.style.height = thumbH + 'px';
      scrollThumb.style.top = Math.round(travel * list.scrollTop / max) + 'px';
    }
    const queueScrollbar = () => requestAnimationFrame(updateScrollbar);
    list.addEventListener('scroll', updateScrollbar, {passive: true});
    // 滚轮只滚好友列表：拦下默认冒泡，不缩放桌面、不拖窗；
    // deltaMode 行/页模式换算成像素，触控板细滚照常。
    const onListWheel = e => {
      if (e.ctrlKey) return;
      const max = list.scrollHeight - list.clientHeight;
      if (max <= 0) return;
      e.preventDefault();
      e.stopPropagation();
      const unit = e.deltaMode === 1 ? 30 : e.deltaMode === 2 ? list.clientHeight : 1;
      list.scrollTop += e.deltaY * unit;
      updateScrollbar();
    };
    list.addEventListener('wheel', onListWheel, {passive: false});
    scrollbar.addEventListener('wheel', onListWheel, {passive: false});
    // 拖滑块：按面板实际缩放把屏幕位移换算回逻辑像素。
    scrollThumb.addEventListener('pointerdown', e => {
      if (e.button !== 0 || scrollbar.classList.contains('disabled')) return;
      e.preventDefault(); e.stopPropagation();
      XP.focus(w);
      const max = list.scrollHeight - list.clientHeight;
      const travel = scrollTrack.clientHeight - scrollThumb.offsetHeight;
      if (max <= 0 || travel <= 0) return;
      const scale = panel.getBoundingClientRect().height / 600 || 1;
      const startY = e.clientY, startTop = list.scrollTop;
      scrollThumb.setPointerCapture(e.pointerId);
      scrollbar.classList.add('dragging');
      scrollThumb.onpointermove = ev => {
        list.scrollTop = startTop + (ev.clientY - startY) / scale * max / travel;
        updateScrollbar();
      };
      const end = () => {
        scrollThumb.onpointermove = null;
        scrollbar.classList.remove('dragging');
        updateScrollbar();
      };
      scrollThumb.onpointerup = end;
      scrollThumb.onlostpointercapture = end;
    });
    // 点轨道空白：朝点击方向翻一页（约一屏）。
    scrollTrack.addEventListener('pointerdown', e => {
      if (e.button !== 0 || e.target === scrollThumb ||
          scrollbar.classList.contains('disabled')) return;
      e.preventDefault(); e.stopPropagation();
      const thumbRect = scrollThumb.getBoundingClientRect();
      list.scrollTop += (e.clientY < thumbRect.top ? -1 : 1) * list.clientHeight * 0.9;
      updateScrollbar();
    });
    // 上下小箭头：点按滚一行，长按连滚。
    const bindArrow = (btn, dir) => {
      let delay = null, repeat = null;
      const stop = () => { clearTimeout(delay); clearInterval(repeat); delay = repeat = null; };
      btn.addEventListener('pointerdown', e => {
        if (e.button !== 0 || scrollbar.classList.contains('disabled')) return;
        e.preventDefault(); e.stopPropagation();
        const step = () => { list.scrollTop += dir * 30; updateScrollbar(); };
        step();
        delay = setTimeout(() => { repeat = setInterval(step, 60); }, 350);
        btn.setPointerCapture(e.pointerId);
      });
      btn.addEventListener('pointerup', stop);
      btn.addEventListener('pointercancel', stop);
      btn.addEventListener('lostpointercapture', stop);
      w.cleanup.push(stop);
    };
    bindArrow(scrollUpBtn, -1);
    bindArrow(scrollDownBtn, 1);
    const rows = [];
    const groupEls = [];
    // 全局单选：分组标题与好友行共用一个选中态，任意时刻最多一行带框。
    const clearListSelection = () => {
      groupEls.forEach(o => o.head.classList.remove('sel'));
      rows.forEach(el => { el.classList.remove('sel'); el.setAttribute('aria-selected', 'false'); });
    };
    const saveNames = () => {
      try { localStorage.setItem(GROUP_KEY, JSON.stringify(savedNames)); } catch { /* 忽略 */ }
    };
    const ACCOUNTS = ['385741845', '276419308', '512884730', '64920715', '308815462',
      '471926583', '205739184', '593820417', '764105928', '318496205', '827364190', '459281736'];
    // 13位好友经典头像（老大选定的96张包里按昵称气质挑，见
    // assets/q02008/avatars-classic/README-来源.md）：主面板行与聊天窗顶部共用，
    // 在线彩色、离线灰度在 q0-main.css / q0-chat.css 里按 online 切。
    const AVATAR_BASE = 'assets/q02008/avatars-classic/';
    const memberOf = m => m === 'star'
      ? {id: 'star', account: '88886666', nick: '88886666', sig: '充Q币、买QQ秀，找我准没错',
         avatar: `${AVATAR_BASE}avatar-13.jpg`, online: true}
      : {id: 'c' + m, account: ACCOUNTS[m], nick: CONTACTS[m][0], sig: CONTACTS[m][1],
         avatar: `${AVATAR_BASE}avatar-${String(m + 1).padStart(2, '0')}.jpg`, online: !!CONTACTS[m][2]};

    // 右键菜单：只「重命名分组」一项。
    const menu = document.createElement('div');
    menu.className = 'q0m-menu'; menu.hidden = true;
    const menuItem = document.createElement('button');
    menuItem.type = 'button'; menuItem.textContent = '重命名分组';
    menu.appendChild(menuItem);
    panel.appendChild(menu);
    let menuGroup = null;
    const hideMenu = () => { menu.hidden = true; menuGroup = null; };
    document.addEventListener('pointerdown', e => {
      if (!menu.hidden && !menu.contains(e.target)) hideMenu();
    });
    w.cleanup.push(() => document.removeEventListener('pointerdown', hideMenu));

    function startRename(g) {
      if (g.editing) return;
      g.editing = true;
      const input = document.createElement('input');
      input.type = 'text'; input.className = 'q0m-group-edit';
      input.value = g.name; input.maxLength = 30;
      input.setAttribute('aria-label', '分组名称');
      g.nameEl.replaceWith(input);
      input.focus(); input.select();
      let done = false;
      const finish = save => {
        if (done) return; done = true; g.editing = false;
        const v = input.value.trim();
        if (save && v) { g.name = v; savedNames[g.id] = v; saveNames(); }
        g.nameEl.textContent = g.name;
        input.replaceWith(g.nameEl);
        queueScrollbar();
      };
      input.addEventListener('keydown', e => {
        if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); finish(true); }
        else if (e.key === 'Escape') { e.preventDefault(); finish(false); }
        e.stopPropagation();
      });
      input.addEventListener('blur', () => finish(true));
      input.addEventListener('click', e => e.stopPropagation());
      input.addEventListener('dblclick', e => e.stopPropagation());
    }
    menuItem.onclick = () => { const g = menuGroup; hideMenu(); if (g) startRename(g); };

    const applyList = () => {
      const q = search.value.trim().toLowerCase();
      groupEls.forEach(g => {
        let anyMatch = false;
        g.rows.forEach(r => {
          const hit = !q || r.dataset.search.includes(q);
          if (q && hit) anyMatch = true;
          r.style.display = (q ? hit : g.expanded) ? '' : 'none';
          if (r.style.display === 'none') { r.classList.remove('sel'); r.setAttribute('aria-selected', 'false'); }
        });
        g.head.style.display = (!q || anyMatch) ? '' : 'none';
        if (g.head.style.display === 'none') g.head.classList.remove('sel');
        g.head.classList.toggle('open', q ? anyMatch : g.expanded);
      });
      queueScrollbar();
    };

    GROUPS.forEach(def => {
      // 分组内在线排上、离线排下：稳定排序，在线/离线组内各保持原相对顺序；
      // 头像/昵称/签名/帐号在 member 对象上跟人走，计数与搜索序随之不变/同序。
      const members = def.members.map(memberOf)
        .sort((a, b) => (b.online ? 1 : 0) - (a.online ? 1 : 0));
      const g = {id: def.id, expanded: true, editing: false, rows: [],
        name: typeof savedNames[def.id] === 'string' && savedNames[def.id].trim()
          ? savedNames[def.id] : def.name};
      const head = document.createElement('div');
      head.className = 'q0m-group';
      head.dataset.group = def.id;
      const tri = document.createElement('span'); tri.className = 'q0m-tri';
      const nameEl = document.createElement('span');
      nameEl.className = 'q0m-group-name'; nameEl.textContent = g.name; nameEl.title = g.name;
      const count = document.createElement('span');
      count.className = 'q0m-group-count';
      count.textContent = `[${members.filter(m => m.online).length}/${members.length}]`;
      head.append(tri, nameEl, count);
      g.head = head; g.nameEl = nameEl;
      let clickTimer = null;
      head.addEventListener('click', () => {
        if (g.editing) return;
        clearTimeout(clickTimer);
        clickTimer = setTimeout(() => {
          clearListSelection();
          head.classList.add('sel');
          g.expanded = !g.expanded;
          applyList();
        }, 220);
      });
      head.addEventListener('dblclick', e => {
        e.preventDefault(); clearTimeout(clickTimer); startRename(g);
      });
      head.addEventListener('contextmenu', e => {
        e.preventDefault(); e.stopPropagation();
        menuGroup = g;
        const pr = panel.getBoundingClientRect();
        const scale = pr.width / 236 || 1;
        menu.hidden = false;
        menu.style.left = Math.min(236 - 104, Math.max(30, (e.clientX - pr.left) / scale)) + 'px';
        menu.style.top = Math.min(600 - 34, Math.max(0, (e.clientY - pr.top) / scale)) + 'px';
      });
      list.appendChild(head);
      members.forEach(m => {
        const r = document.createElement('div');
        r.className = 'q0m-row' + (m.online ? '' : ' off');
        r.dataset.search = (m.nick + ' ' + m.sig).toLowerCase();
        r.dataset.nick = m.nick;
        r.dataset.online = m.online ? '1' : '0';
        if (m.avatar) {
          const im = document.createElement('img');
          im.src = m.avatar; im.alt = ''; im.draggable = false;
          r.appendChild(im);
        } else {
          const star = document.createElement('span');
          star.className = 'q0m-star'; star.textContent = '★';
          r.appendChild(star);
        }
        const n = document.createElement('span');
        n.className = 'q0m-n'; n.textContent = m.nick; n.title = m.nick;
        const sg = document.createElement('span');
        sg.className = 'q0m-s'; sg.textContent = m.sig; sg.title = m.sig;
        r.append(n, sg);
        r.setAttribute('aria-selected', 'false');
        r.onclick = () => {
          clearListSelection();
          r.classList.add('sel');
          r.setAttribute('aria-selected', 'true');
        };
        // 双击好友打开聊天窗（单击仍只选中；同一好友单窗聚焦在 q0-chat 里管）。
        r.ondblclick = e => {
          e.preventDefault();
          clearListSelection();
          r.classList.add('sel');
          r.setAttribute('aria-selected', 'true');
          window.Q0Chat?.open(m);
        };
        list.appendChild(r);
        rows.push(r); g.rows.push(r);
      });
      groupEls.push(g);
    });

    // 搜索框真输入过滤昵称签名（IME 组词照常）；搜索时自动展开有匹配的
    // 分组、无匹配组隐藏，清空恢复原收起/展开状态。
    const search = $('.q0m-search input');
    search.addEventListener('input', applyList);
    applyList();

    // 3 标签点击切换选中白标签，列表内容保持联系人列表。
    const selbg = $('.q0m-selbg');
    const tabBox = [[0, 68], [68, 70], [138, 68]];
    w.body.querySelectorAll('.q0m-tab').forEach(btn => {
      btn.onclick = () => {
        const [l, wd] = tabBox[Number(btn.dataset.tab)];
        selbg.style.left = l + 'px';
        selbg.style.width = wd + 'px';
      };
    });

    // 托盘企鹅：登录后出现，点它回到主面板；关闭主面板消失。
    const tray = document.querySelector('.tray');
    let trayBtn = null;
    if (tray) {
      trayBtn = document.createElement('button');
      trayBtn.type = 'button';
      trayBtn.className = 'tray-q0';
      trayBtn.title = account ? `QQ2009 ${account}（${status}）` : 'QQ2009';
      trayBtn.setAttribute('aria-label', 'QQ2009');
      trayBtn.innerHTML = '<img src="assets/q02008/main/nav_penguin_avatar.png" alt="QQ2009">';
      trayBtn.onclick = () => XP.focus(w);
      const clock = tray.querySelector('#clock');
      if (clock) tray.insertBefore(trayBtn, clock); else tray.appendChild(trayBtn);
    }
    w.onClose = () => { trayBtn?.remove(); };
    return w;
  }

  window.Q0Main = {open: openMain};
})();
