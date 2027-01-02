'use strict';
(() => {
  // QQ2009 主面板（v9 样式收窄 236×600：原 295 减五分之一）：登录成功后关登录窗直接跳出。
  // 素材在 assets/q02008/main/，样式 q0-main.css，只中文系统。
  const BASE = 'assets/q02008/main/';
  const NAV = ['nav_penguin_avatar.png', 'nav_icon_02_globe_folder.svg', 'nav_icon_03_pai.svg',
    'nav_icon_04_chong_coin.svg', 'nav_icon_05_qzone_star.svg', 'nav_icon_06_gu.svg',
    'nav_icon_07_heart_brick.svg', 'nav_icon_08_plus.svg'];
  // 联系人数据表：data/contacts.csv 为唯一数据源，tools/gen-contacts.mjs
  // 生成 js/contacts-data.js（window.Q0_CONTACTS，index.html 在本文件前加载）。
  // 主面板行/资料卡/聊天窗/导演台名单全由表生成；改表后重跑生成脚本。
  // 分组按表内 group_id 首次出现顺序，空分组「陌生人」表里无行、末尾补。
  // 每次打开主面板重读 window.Q0_CONTACTS：个人/好友联系人.txt 编辑
  // 保存后（js/contacts-file.js 更新该表）重开 QQ 即生效，无需刷新。
  let CONTACT_DATA = [], GROUPS = [], DATA_BY_ID = new Map();
  function refreshContacts() {
    CONTACT_DATA = Array.isArray(window.Q0_CONTACTS) ? window.Q0_CONTACTS : [];
    GROUPS = [];
    for (const row of CONTACT_DATA) {
      let g = GROUPS.find(x => x.id === row.group_id);
      if (!g) { g = {id: row.group_id, name: row.group, members: []}; GROUPS.push(g); }
      g.members.push(row.id);
    }
    if (!GROUPS.some(g => g.id === 'g5')) GROUPS.push({id: 'g5', name: '陌生人', members: []});
    DATA_BY_ID = new Map(CONTACT_DATA.map((row, i) => [row.id, {...row, _order: i}]));
  }
  refreshContacts();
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
    '离开': {label: '[离开]', stops: ['#ffffff', '#ffffff', '#ffffff'], ring: '#5f708c', ringWidth: '1',
      glyph: '<path d="M5.5 2.4 V5.5 H8.6" fill="none" stroke="#5f708c" stroke-width="1" stroke-linecap="square" stroke-linejoin="miter" shape-rendering="crispEdges"/>'},
  };
  let seq = 0;

  function openMain({account = '', status = '在线'} = {}) {
    if (!XP.zhEdition) return;
    if (XP.singleton('q0-main')) return;
    refreshContacts();
    const st = STATUS[status] || STATUS['在线'];
    const desktop = document.querySelector('#desktop');
    const dw = desktop ? desktop.clientWidth : 1024;
    const left = Math.max(0, dw - 212 - 24);
    const w = XP.createWindow({title: 'QQ2009', icon: 'q0', app: 'q0-main',
      // 显示尺寸212×540（1024×768基准整体缩约10%）：内部设计面236×600
      // 由 fit() 等比缩放0.898，交互/菜单/资料卡定位按显示rect走
      className: 'q0-main-window', width: 212, height: 540,
      minWidth: 212, minHeight: 540, left, top: 12});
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
        <img class="q0m-avatar" src="assets/q02008/avatars-classic/avatar-12.jpg" alt="" draggable="false">
        <svg class="q0m-dot" width="11" height="11" viewBox="0 0 11 11" aria-label="${status}"><defs>
          <radialGradient id="${gid}" cx=".38" cy=".3" r=".85">
            <stop offset="0" stop-color="${st.stops[0]}"/><stop offset=".55" stop-color="${st.stops[1]}"/>
            <stop offset="1" stop-color="${st.stops[2]}"/></radialGradient></defs>
          <circle cx="5.5" cy="5.5" r="5" fill="url(#${gid})" stroke="${st.ring}" stroke-width="${st.ringWidth || '.6'}"/>${st.glyph}</svg>
        <svg class="q0m-caret" width="7" height="4" viewBox="0 0 7 4"><polygon points="0,0 7,0 3.5,4" fill="#2a6a97"/></svg>
        <div class="q0m-nick">*～雪～*<span>${st.label}</span></div>
        <div class="q0m-sig">每天都是晴天＜（＾－＾）＞</div>
        <img class="q0m-sun" src="${BASE}weather_sun.svg" alt="" draggable="false">
      </div>
      <img class="q0m-topstrip" src="${BASE}top_shortcut_strip.png" alt="" draggable="false">
      <button type="button" class="q0m-qzone" title="QQ空间" aria-label="QQ空间"></button>
      <button type="button" class="q0m-qqmail" title="QQ邮箱" aria-label="QQ邮箱"></button>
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

    // 标题三按钮热区真功能；关闭照 QQ2009 默认最小化到托盘（不退出，
    // 托盘企鹅/来消息头像闪烁都在，单击托盘恢复；真正退出走托盘右键「退出QQ」）。
    $('.q0m-cap-min').onclick = () => XP.minimize(w);
    $('.q0m-cap-max').onclick = () => XP.maximize(w);
    $('.q0m-cap-close').onclick = () => XP.minimize(w);

    // 快捷条第一个黄色星星Z = QQ空间：点击弹出IE打开号主人空间页，
    // 已有IE则聚焦复用/新标签（XP.openIE），其他快捷图标不动。只中文系统（主面板本就限定）。
    $('.q0m-qzone').onclick = () => {
      if (!XP.zhEdition) return;
      if (XP.openIE) XP.openIE('user.qzone.qq.com/836198725');
      else XP.open('ie', 'user.qzone.qq.com/836198725');
    };

    // 快捷条第二个信封 = QQ邮箱：点击以林江雪帐号自动登录直达邮箱界面。
    $('.q0m-qqmail').onclick = () => {
      if (!XP.zhEdition) return;
      if (XP.qqMailAutoLogin) XP.qqMailAutoLogin('836198725');
      if (XP.openIE) XP.openIE('mail.qq.com');
      else XP.open('ie', 'mail.qq.com');
    };

    // 本人头像/签名：双击头像开选头像窗（默认头像+QQ经典头像原包96张），
    // 点选即应用；签名点击原地输入，回车/失焦保存，Esc取消。存 localStorage。
    const PROFILE_KEY = 'q0-profile';
    const AVATAR_GROUPS = [['qq', 3, '企鹅'], ['girl', 26, '女生'],
      ['boy', 29, '男生'], ['animal', 38, '动物']];
    const AVATAR_CHOICES = [{file: 'default', src: BASE + 'profile_avatar.png', label: '默认头像'}]
      .concat(AVATAR_GROUPS.flatMap(([prefix, count, label]) =>
        Array.from({length: count}, (_, i) => {
          const file = prefix + '-' + String(i + 1).padStart(2, '0') + '.jpg';
          return {file, src: 'assets/q02008/avatars-classic/full/' + file,
            label: label + '头像' + (i + 1)};
        })));
    // 旧17张编号→原包编号（老存档头像迁移，图是同一张）
    const LEGACY_AVATAR = {'avatar-01.jpg': 'girl-25.jpg', 'avatar-02.jpg': 'boy-02.jpg',
      'avatar-03.jpg': 'girl-09.jpg', 'avatar-04.jpg': 'girl-12.jpg',
      'avatar-05.jpg': 'animal-06.jpg', 'avatar-06.jpg': 'boy-25.jpg',
      'avatar-07.jpg': 'girl-04.jpg', 'avatar-08.jpg': 'boy-16.jpg',
      'avatar-09.jpg': 'boy-13.jpg', 'avatar-10.jpg': 'animal-17.jpg',
      'avatar-11.jpg': 'boy-05.jpg', 'avatar-12.jpg': 'girl-07.jpg',
      'avatar-13.jpg': 'boy-18.jpg', 'avatar-14.jpg': 'girl-02.jpg',
      'avatar-15.jpg': 'boy-03.jpg', 'avatar-16.jpg': 'animal-37.jpg',
      'avatar-17.jpg': 'qq-01.jpg'};
    const profile = (() => {
      try { return JSON.parse(localStorage.getItem(PROFILE_KEY) || '{}') || {}; }
      catch { return {}; }
    })();
    if (LEGACY_AVATAR[profile.avatar]) profile.avatar = LEGACY_AVATAR[profile.avatar];
    if (!AVATAR_CHOICES.some(a => a.file === profile.avatar)) profile.avatar = 'girl-07.jpg'; // 默认紫头发女孩
    if (typeof profile.nick !== 'string' || !profile.nick.trim()) profile.nick = '*～雪～*';
    if (typeof profile.sig !== 'string') profile.sig = '每天都是晴天＜（＾－＾）＞';
    const saveProfile = () => {
      try { localStorage.setItem(PROFILE_KEY, JSON.stringify(profile)); } catch { /* 忽略 */ }
    };
    const avatarImg = $('.q0m-avatar'), sigEl = $('.q0m-sig'), nickEl = $('.q0m-nick');
    const applyNick = () => { nickEl.firstChild.textContent = profile.nick; };
    const applyAvatar = () => {
      avatarImg.src = AVATAR_CHOICES.find(a => a.file === profile.avatar).src;
    };
    const applySig = () => {
      sigEl.textContent = profile.sig || '点击编辑个性签名';
      sigEl.classList.toggle('q0m-sig-empty', !profile.sig);
    };
    applyNick(); applyAvatar(); applySig();
    avatarImg.title = '双击更换头像';
    avatarImg.addEventListener('dblclick', () => {
      if (XP.singleton('q0-avatar-picker')) return;
      const pw = XP.createWindow({title: '更换头像', icon: 'q0', app: 'q0-avatar-picker',
        className: 'q0-avatar-picker-window', width: 386, height: 368,
        minWidth: 386, minHeight: 368, fixed: true});
      pw.body.innerHTML = `<div class="q0ap">
        <div class="q0ap-head">请选择一个头像：</div>
        <div class="q0ap-grid"></div>
        <div class="q0ap-nick"><label for="q0ap-nick-input">QQ昵称：</label><input id="q0ap-nick-input" class="q0ap-nick-input" type="text" maxlength="20" spellcheck="false"></div>
        <div class="q0ap-foot"><button type="button" class="q0ap-ok">确定</button></div>
      </div>`;
      const nickInput = pw.body.querySelector('.q0ap-nick-input');
      nickInput.value = profile.nick;
      nickInput.addEventListener('input', () => {
        const v = nickInput.value.trim();
        if (!v) return; // 昵称不能为空，清空时保留原昵称
        profile.nick = v;
        saveProfile(); applyNick();
      });
      nickInput.addEventListener('blur', () => { nickInput.value = profile.nick; });
      nickInput.addEventListener('keydown', e => {
        e.stopPropagation();
        if (e.key === 'Enter') XP.close(pw);
      });
      const grid = pw.body.querySelector('.q0ap-grid');
      AVATAR_CHOICES.forEach(a => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'q0ap-item' + (a.file === profile.avatar ? ' sel' : '');
        b.title = a.label;
        b.setAttribute('aria-label', a.label);
        const im = document.createElement('img');
        im.src = a.src; im.alt = ''; im.draggable = false;
        b.appendChild(im);
        b.onclick = () => {
          profile.avatar = a.file;
          saveProfile(); applyAvatar();
          grid.querySelectorAll('.q0ap-item').forEach(el => el.classList.remove('sel'));
          b.classList.add('sel');
        };
        b.ondblclick = () => XP.close(pw);
        grid.appendChild(b);
      });
      pw.body.querySelector('.q0ap-ok').onclick = () => XP.close(pw);
    });
    sigEl.title = '点击编辑个性签名';
    sigEl.addEventListener('click', () => {
      if (sigEl.querySelector('input')) return;
      const input = document.createElement('input');
      input.type = 'text';
      input.className = 'q0m-sig-input';
      input.value = profile.sig;
      input.maxLength = 60;
      input.setAttribute('aria-label', '个性签名');
      sigEl.textContent = '';
      sigEl.appendChild(input);
      input.focus(); input.select();
      let done = false;
      const finish = save => {
        if (done) return; done = true;
        if (save) { profile.sig = input.value.trim(); saveProfile(); }
        applySig();
      };
      input.addEventListener('keydown', e => {
        e.stopPropagation();
        if (e.key === 'Enter') finish(true);
        else if (e.key === 'Escape') finish(false);
      });
      input.addEventListener('blur', () => finish(true));
      input.addEventListener('click', e => e.stopPropagation());
    });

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
    // QQ群列表（群标签页）：data/groups.csv 表驱动，行在好友行之后建好，
    // listMode 切联系人/群两套列表共用同一滚动区与滚动条。
    let listMode = 'contacts';
    let groupSub = 'group'; // 群页子标签：group=QQ群 / discussion=讨论组
    const groupSectionOpen = {group: true, discussion: true};
    const groupRows = [];
    const chatGroups = [];
    let groupSubBar = null;
    const groupSectionHeads = {};
    // 全局单选：分组标题、好友行与群行共用一个选中态，任意时刻最多一行带框。
    const clearListSelection = () => {
      groupEls.forEach(o => o.head.classList.remove('sel'));
      rows.forEach(el => { el.classList.remove('sel'); el.setAttribute('aria-selected', 'false'); });
      groupRows.forEach(el => { el.classList.remove('sel'); el.setAttribute('aria-selected', 'false'); });
    };
    const saveNames = () => {
      try { localStorage.setItem(GROUP_KEY, JSON.stringify(savedNames)); } catch { /* 忽略 */ }
    };
    // 头像在 assets/q02008/avatars-classic/（表 avatar 列），主面板行与
    // 聊天窗顶部共用，在线彩色、离线灰度按 online 切。
    const AVATAR_BASE = 'assets/q02008/avatars-classic/';
    // 好友状态三档 online/away/offline，默认取表 status 列；离开算在线
    // 计数（头像彩色），排序在线>离开>离线。导演台切状态持久化
    // localStorage q0-friend-status 覆盖表 status，刷新保留；未登录排队，
    // 登录后应用+新上线敲门。
    const STATUS_KEY = 'q0-friend-status';
    const statusOverrides = (() => {
      try { return JSON.parse(localStorage.getItem(STATUS_KEY) || '{}') || {}; }
      catch { return {}; }
    })();
    const statusOf = (id, def) =>
      ['online', 'away', 'offline'].includes(statusOverrides[id]) ? statusOverrides[id] : def;
    // 按 CSV 行生成 member：红企鹅是会员标志（member=1），会员昵称红色
    // #e60012（主面板/资料卡/聊天窗顶部）+昵称后小红企鹅；非会员黑/灰。
    const memberOf = id => {
      const row = DATA_BY_ID.get(id);
      const status = statusOf(id, row.status);
      return {id, account: row.account, nick: row.nickname, sig: row.signature,
        avatar: AVATAR_BASE + row.avatar, qqshow: row.qqshow,
        status, online: status !== 'offline',
        pattern: row.reply_pattern || null,
        vip: row.member ? row.vip_level : 0,
        profile: row, order: row._order};
    };
    // 离开白底灰蓝线时钟（线宽1.0）（照老大手画图：白底圆+深蓝细线圆边，一针朝上12点、一针朝右3点；初始渲染与导演台切离开共用）
    const makeAwayClock = () => {
      const clock = document.createElement('span');
      clock.className = 'q0m-away-clock';
      clock.title = '离开';
      clock.setAttribute('aria-label', '离开');
      clock.innerHTML = '<svg width="12.5" height="12.5" viewBox="0 0 12.5 12.5" shape-rendering="crispEdges">' +
        '<circle cx="6.25" cy="6.25" r="5.35" fill="#ffffff" stroke="#5f708c" stroke-width="1"/>' +
        '<path d="M6.25 2.7 V6.25 H9.8" fill="none" stroke="#5f708c" stroke-width="1" ' +
        'stroke-linecap="square" stroke-linejoin="miter"/></svg>';
      return clock;
    };

    // 好友资料卡（照老大参考图，图标全抠图见 assets/q02008/profile/）：
    // 悬停好友头像满1秒弹出（不足1秒移开不出卡，行其他处不弹），贴主面板
    // 侧边、不超屏自动翻边；头像→卡有约300ms桥接宽限不闪断，移到卡上
    // 保持任意久，移开头像（未进卡）或移开卡约300ms消失；滚动列表/折叠分组/搜索/双击
    // 开聊天/主面板最小化关闭时消失。全部字段读 CSV 行（member.profile）：
    // 左QQ秀动图（表 qqshow 列，与聊天窗共用，无LV角标老大定去掉）
    // +城市天气；右昵称(QQ号)/签名/VIP红企鹅/太阳月亮星等级/天数/空间·拍拍
    // 标签/说说/最新日志；底部业务图标逐个抠图，只排该好友有的、左对齐挨着排，无等级角标。
    // 无相册行（老大定先不做）。内部版式560×320，整体等比缩一半
    // 显示280×160（QQ秀/文字/图标/底部热区同比，不裁不重排）。只中文系统。
    const qqshowFor = m => 'assets/q02008/qqshow/' + m.qqshow;
    const esc = s => String(s).replace(/[&<>"']/g,
      c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
    const PROFILE_BASE = 'assets/q02008/profile/';
    // 底部业务图标逐个抠图拼装（非整条死图）：只显示该好友有的图标，
    // 从左到右挨着排、缺的不占位；统一显示高30（箭头18）、同基线居中。
    // 第一个红企鹅是会员标志，只会员好友卡有。无数字等级角标。
    const BIZ = [
      // [抠图文件, 名称, 有无列（null=恒显）]
      ['biz-vip-penguin', 'QQ会员', 'member'],
      ['biz-qzone-star', 'QQ空间', 'qzone'],
      ['biz-pai-orange', '拍拍', 'paipai'], ['biz-pai-blue', '拍拍购物', 'paipai'],
      ['biz-red-diamond2', '红钻', 'red_diamond'],
      ['biz-yellow-diamond2', '黄钻', 'yellow_diamond'],
      ['biz-blue-diamond', '蓝钻', 'blue_diamond'],
      ['biz-pink-diamond', '粉钻', 'pink_diamond'],
      ['biz-green-diamond', '绿钻', 'green_diamond'],
      ['biz-horn', 'QQ喇叭', 'horn'], ['biz-phone', '手机QQ', 'phone'],
      ['biz-penguin-card', 'QQ名片', 'penguin_card'],
      ['biz-globe', 'QQ地球', 'globe'], ['biz-arrow', '更多业务', null],
    ];
    const card = document.createElement('div');
    card.className = 'q0p-card';
    card.hidden = true;
    card.setAttribute('role', 'dialog');
    card.setAttribute('aria-label', '好友资料卡');
    desktop.appendChild(card);
    const pop = document.createElement('div');
    pop.className = 'q0p-pop';
    pop.hidden = true;
    pop.innerHTML = '<div class="q0p-pop-title"><span>提示</span>' +
      '<button type="button" class="q0p-pop-close" aria-label="关闭">×</button></div>' +
      '<div class="q0p-pop-body"></div>' +
      '<div class="q0p-pop-foot"><button type="button" class="q0p-pop-ok">确定</button></div>';
    desktop.appendChild(pop);
    const showProfilePop = text => {
      pop.querySelector('.q0p-pop-body').textContent = text;
      pop.hidden = false;
    };
    pop.querySelector('.q0p-pop-ok').onclick = () => { pop.hidden = true; };
    pop.querySelector('.q0p-pop-close').onclick = () => { pop.hidden = true; };
    let cardTimer = null, cardHideTimer = null, cardMember = null, cardAvatarEl = null, cardPoll = null;
    function hideProfileCard() {
      clearTimeout(cardTimer); clearTimeout(cardHideTimer);
      cardTimer = cardHideTimer = null;
      card.hidden = true;
      cardMember = null; cardAvatarEl = null;
      if (cardPoll) { clearInterval(cardPoll); cardPoll = null; }
    }
    const scheduleHideCard = () => {
      clearTimeout(cardHideTimer);
      cardHideTimer = setTimeout(hideProfileCard, 300);
    };
    function showProfileCard(m, avatarEl) {
      if (!XP.zhEdition || w.minimized) return;
      const p = m.profile;
      if (!p) return;
      cardMember = m; cardAvatarEl = avatarEl;
      const mark = m.status === 'offline' ? '<span class="q0p-mark off">[离线]</span>'
        : m.status === 'away' ? '<span class="q0p-mark away">[离开]</span>' : '';
      const vipHtml = m.vip ? `<img class="q0p-vip-penguin" src="${PROFILE_BASE}vip-penguin.png" alt="QQ会员" draggable="false">` +
        (m.vip === 1
          ? `<img class="q0p-vip-text" src="${PROFILE_BASE}vip-text.png" alt="VIP1" draggable="false">`
          : `<span class="q0p-vip-clip"><img class="q0p-vip-text" src="${PROFILE_BASE}vip-text.png" alt="VIP" draggable="false"></span><b class="q0p-vip-num">${m.vip}</b>`) +
        `<img class="q0p-up" src="${PROFILE_BASE}up-arrow.png" alt="" draggable="false">` : '';
      card.innerHTML = `<div class="q0p-main">
        <div class="q0p-left">
          <div class="q0p-show"><img src="${qqshowFor(m)}" alt="QQ秀" draggable="false"></div>
          <div class="q0p-city">${esc(p.location)}<img class="q0p-wx" src="${PROFILE_BASE}weather-sun.png" alt="${p.weather === 'cloud' ? '多云' : '晴'}" draggable="false"></div>
        </div>
        <div class="q0p-right">
          <div class="q0p-nick${m.vip ? ' vip' : ''}${m.status === 'offline' ? ' off' : ''}"><span class="q0p-nick-name">${esc(m.nick)}</span> <span>(${esc(m.account)})</span>${mark}</div>
          <div class="q0p-sig"><img class="q0p-sig-ico" src="${PROFILE_BASE}sig-icon.png" alt="" draggable="false"><span title="${esc(m.sig)}">${esc(m.sig)}</span></div>
          <div class="q0p-level">${vipHtml}${`<img class="q0p-ico" src="${PROFILE_BASE}level-sun.png" alt="太阳等级" draggable="false">`.repeat(p.level_sun)}${`<img class="q0p-ico" src="${PROFILE_BASE}level-moon.png" alt="月亮等级" draggable="false">`.repeat(p.level_moon)}${`<img class="q0p-ico q0p-ico-star" src="${PROFILE_BASE}shuo-star.png" alt="星星等级" draggable="false">`.repeat(p.level_star)}</div>
          <div class="q0p-days"><img class="q0p-clock" src="${PROFILE_BASE}green-clock.png" alt="" draggable="false"><b>${p.online_days}天</b>${m.vip ? `<img class="q0p-clock" src="${PROFILE_BASE}green-clock.png" alt="" draggable="false"><b>${p.upgrade_days}天</b><span class="q0p-accel">(会员加速中)</span>` : ''}</div>
          <div class="q0p-tabs"><button type="button" class="q0p-tab sel" data-act="qzone">QQ空间</button><button type="button" class="q0p-tab" data-act="paipai">拍拍购物</button></div>
          <div class="q0p-shuo"><img class="q0p-star" src="${PROFILE_BASE}shuo-star.png" alt="" draggable="false"><span title="${esc(p.space_mood)}">${esc(p.space_mood)}</span></div>
          <div class="q0p-log"><span class="q0p-log-title" title="${esc(p.space_log_title)}">${esc(p.space_log_title)}</span><span class="q0p-log-meta">(最新...<br>${esc(p.space_log_time)}</span></div>
        </div>
      </div>
      <div class="q0p-bottom">${BIZ
        .filter(([, , key]) => !key || p[key])
        .map(([file, name, key]) => `<button type="button" class="q0p-biz" data-name="${name}" data-key="${key || ''}" title="${name}" aria-label="${name}"><img src="${PROFILE_BASE}${file}.png" alt="${name}" draggable="false"></button>`).join('')}</div>`;
      // 点QQ空间标签或底排空间星：打开这个人的空间首页（CSV qzone_url 列，
      // user.qzone.qq.com/他的QQ号，号固定唯一）。
      const openFriendQzone = () => {
        const url = p.qzone_url || ('user.qzone.qq.com/' + m.account);
        hideProfileCard();
        if (XP.openIE) XP.openIE(url);
        else XP.open('ie', url);
      };
      card.querySelector('[data-act="qzone"]').onclick = openFriendQzone;
      card.querySelector('[data-act="paipai"]').onclick = () =>
        showProfilePop('拍拍购物暂不支持这个功能。');
      card.querySelectorAll('.q0p-biz').forEach(btn => {
        btn.onclick = btn.dataset.key === 'qzone' ? openFriendQzone
          : () => showProfilePop(`${btn.dataset.name}暂不支持这个功能。`);
      });
      // 定位：紧贴被悬停头像一侧出现（间隙6px，鼠标平滑移进卡不闪断），
      // 优先空间够的一边（左够放左、否则右），两边都不够选空间大的一边
      // 并钳制不超桌面边缘；纵向与头像中心对齐、上下钳制。不同好友行
      // 卡跟随该行头像位置。内部476×320缩一半显示238×160（横轴收约15%），小桌面再等比缩小；
      // transform缩放使底部图标热区随卡同比。
      const scale = XP.uiScale || 1;
      const dr = desktop.getBoundingClientRect();
      const dw = dr.width / scale, dh = dr.height / scale;
      const fit = Math.min(0.5, (dw - 8) / 476, (dh - 8) / 320);
      const cw = 476 * fit, ch = 320 * fit;
      const ar = avatarEl.getBoundingClientRect();
      const aLeft = (ar.left - dr.left) / scale;
      const aRight = (ar.right - dr.left) / scale;
      const aCenterY = (ar.top + ar.height / 2 - dr.top) / scale;
      const gap = 6;
      let left;
      if (aLeft - gap - cw >= 4) left = aLeft - gap - cw;       // 左侧够：贴头像左边
      else if (aRight + gap + cw <= dw - 4) left = aRight + gap; // 右侧够：贴头像右边
      else left = aLeft >= dw - aRight ? aLeft - gap - cw : aRight + gap; // 都不够选宽边
      left = Math.max(4, Math.min(dw - cw - 4, left));
      let top = aCenterY - ch / 2;
      top = Math.max(4, Math.min(dh - ch - 4, top));
      card.style.left = left + 'px';
      card.style.top = top + 'px';
      card.style.transform = `scale(${fit})`;
      card.hidden = false;
      // 主面板最小化/关闭（任务栏/托盘路径）时卡消失
      if (cardPoll) clearInterval(cardPoll);
      cardPoll = setInterval(() => { if (w.minimized || !w.el.isConnected) hideProfileCard(); }, 250);
    }
    card.addEventListener('mouseenter', () => clearTimeout(cardHideTimer));
    // 桥接宽限：鼠标在头像与卡的并集走廊内移动时顺延消失计时，
    // 平滑移进卡不闪断；停在走廊或移出走廊约300ms后消失。
    const cardBridgeMove = e => {
      if (card.hidden || !cardAvatarEl || !cardHideTimer) return;
      if (card.contains(e.target) || e.target === cardAvatarEl) return;
      const cr = card.getBoundingClientRect(), ar = cardAvatarEl.getBoundingClientRect();
      const x1 = Math.min(cr.left, ar.left) - 12, x2 = Math.max(cr.right, ar.right) + 12;
      const y1 = Math.min(cr.top, ar.top) - 12, y2 = Math.max(cr.bottom, ar.bottom) + 12;
      if (e.clientX >= x1 && e.clientX <= x2 && e.clientY >= y1 && e.clientY <= y2)
        scheduleHideCard();
    };
    document.addEventListener('mousemove', cardBridgeMove);
    w.cleanup.push(() => document.removeEventListener('mousemove', cardBridgeMove));
    card.addEventListener('mouseleave', e => {
      if (cardAvatarEl && e.relatedTarget === cardAvatarEl) return;
      scheduleHideCard();
    });
    const bindProfileHover = (img, m) => {
      img.addEventListener('mouseenter', () => {
        clearTimeout(cardHideTimer);
        clearTimeout(cardTimer);
        if (!card.hidden && cardMember === m) return;
        cardTimer = setTimeout(() => showProfileCard(m, img), 1000); // 悬停满1秒才出卡
      });
      img.addEventListener('mouseleave', e => {
        clearTimeout(cardTimer);
        if (card.contains(e.relatedTarget)) return;
        if (!card.hidden) scheduleHideCard();
      });
    };
    list.addEventListener('scroll', () => { if (!card.hidden || cardTimer) hideProfileCard(); },
      {passive: true});
    w.cleanup.push(() => { hideProfileCard(); card.remove(); pop.remove(); });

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
      hideProfileCard(); // 折叠分组/搜索/状态重排时资料卡消失
      const q = search.value.trim().toLowerCase();
      if (listMode === 'groups') {
        // 群页（参考图）：顶部 QQ群/讨论组 子标签+右上+，下方
        // 「我的QQ群 [3]」/「我的讨论组 [1]」三角分组行，群行白底大行距；
        // 藏联系人分组/好友行，搜索按群名/公告/群号过滤（搜索时无视折叠）
        groupEls.forEach(g => {
          g.head.style.display = 'none';
          g.rows.forEach(r => { r.style.display = 'none'; });
        });
        if (groupSubBar) {
          groupSubBar.style.display = '';
          groupSubBar.querySelectorAll('.q0m-subtab').forEach(b =>
            b.classList.toggle('sel', b.dataset.sub === groupSub));
        }
        for (const type of ['group', 'discussion']) {
          const head = groupSectionHeads[type];
          if (!head) continue;
          head.style.display = type === groupSub ? '' : 'none';
          head.classList.toggle('open', !!q || groupSectionOpen[type]);
          head.classList.toggle('q0m-flash', type === groupSub && !q &&
            !groupSectionOpen[type] &&
            groupRows.some(r => r.dataset.type === type &&
              r.classList.contains('q0m-unread')));
        }
        groupRows.forEach(r => {
          const hit = r.dataset.type === groupSub &&
            (!!q || groupSectionOpen[groupSub]) &&
            (!q || r.dataset.search.includes(q));
          r.style.display = hit ? '' : 'none';
          if (!hit) { r.classList.remove('sel'); r.setAttribute('aria-selected', 'false'); }
        });
        queueScrollbar();
        return;
      }
      if (groupSubBar) groupSubBar.style.display = 'none';
      Object.values(groupSectionHeads).forEach(h => { h.style.display = 'none'; });
      groupRows.forEach(r => { r.style.display = 'none'; });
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
        // 折叠组内有未读来消息：标题闪烁；展开（或搜索展开）后停闪、头像跳
        g.head.classList.toggle('q0m-flash',
          !q && !g.expanded && g.rows.some(r => r.classList.contains('q0m-unread')));
      });
      queueScrollbar();
    };

    GROUPS.forEach(def => {
      // 分组内在线排上、离开居中、离线排下：稳定排序，各状态组内保持原
      // 相对顺序；头像/昵称/签名/帐号在 member 对象上跟人走，计数（离开
      // 算在线）与搜索序随之不变/同序。
      const rank = m => m.status === 'online' ? 0 : m.status === 'away' ? 1 : 2;
      const members = def.members.map(memberOf).sort((a, b) => rank(a) - rank(b));
      const g = {id: def.id, expanded: true, editing: false, rows: [], members,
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
      g.head = head; g.nameEl = nameEl; g.countEl = count;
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
        r.dataset.id = m.id;
        r.dataset.nick = m.nick;
        r.dataset.online = m.online ? '1' : '0';
        r.dataset.status = m.status;
        r.dataset.order = m.order;
        if (m.avatar) {
          const im = document.createElement('img');
          im.src = m.avatar; im.alt = ''; im.draggable = false;
          bindProfileHover(im, m); // 悬停头像满1秒出资料卡（悬停行其他处不弹）
          r.appendChild(im);
        } else {
          const star = document.createElement('span');
          star.className = 'q0m-star'; star.textContent = '★';
          r.appendChild(star);
        }
        if (m.status === 'away') r.appendChild(makeAwayClock());
        const n = document.createElement('span');
        n.className = 'q0m-n' + (m.vip ? ' vip' : '');
        n.textContent = m.nick; n.title = m.nick + (m.vip ? `（QQ会员VIP${m.vip}）` : '');
        const sg = document.createElement('span');
        sg.className = 'q0m-s'; sg.textContent = m.sig; sg.title = m.sig;
        r.append(n);
        if (m.vip) { // 会员标志小红企鹅（抠图约14px），签名 flex 让位不溢出
          const badge = document.createElement('img');
          badge.className = 'q0m-vip-badge';
          badge.src = 'assets/q02008/profile/vip-penguin.png';
          badge.alt = 'QQ会员'; badge.title = `QQ会员VIP${m.vip}`; badge.draggable = false;
          r.appendChild(badge);
        }
        r.appendChild(sg);
        r.setAttribute('aria-selected', 'false');
        r.onclick = () => {
          clearListSelection();
          r.classList.add('sel');
          r.setAttribute('aria-selected', 'true');
        };
        // 双击好友打开聊天窗（单击仍只选中、不停跳；同一好友单窗聚焦在 q0-chat 里管）。
        // 打开即已读：头像停跳，折叠组标题闪烁随之重算。
        r.ondblclick = e => {
          e.preventDefault();
          hideProfileCard(); // 双击开聊天时资料卡消失
          clearListSelection();
          r.classList.add('sel');
          r.setAttribute('aria-selected', 'true');
          r.classList.remove('q0m-unread');
          applyList();
          window.Q0Chat?.open(m);
          updateTrayBlink(); // 该好友已读：托盘停闪他的头像（还有别人未读则换下一位继续闪）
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

    // 导演控制台 QQ 来消息：control.html 把 {friendId,text} 写进同源
    // localStorage 队列，本页 storage 事件即时收取（另加1秒轮询兜底同窗注入）。
    // 收到播 msg.mp3；聊天窗开着直接进窗口不跳，没开/最小化则该好友头像
    // 斜跳（.q0m-unread），折叠组标题闪（applyList 里算），双击打开停跳。
    // 只中文系统：主面板本就中文限定，英文不打开也就不会触发。
    const MSG_QUEUE_KEY = 'xp-q0-msg-queue';
    const memberById = new Map();
    groupEls.forEach(g => g.members.forEach(m => memberById.set(m.id, m)));

    // QQ群/讨论组（data/groups.csv type 列 -> window.Q0_GROUPS）：成员引用
    // 与好友行同一 member 对象（状态/红名/pattern 共享，导演台切状态群
    // 计数与成员表同步）。群行照参考图：默认双人头像+皇冠+群名点阵+
    // [在线/总数]小灰字（离开算在线）；单击选中淡黄、双击打开群聊；
    // 群未读群头像斜跳（同好友规则）。
    const GROUP_DATA = Array.isArray(window.Q0_GROUPS) ? window.Q0_GROUPS : [];
    // 群备注名（右键「修改备注名称」行内改名）：localStorage 持久化，
    // 显示名覆盖 CSV 群名（群行/群窗标题/任务栏都走 group.name）
    const REMARK_KEY = 'q0-group-remark';
    const groupRemarks = (() => {
      try { return JSON.parse(localStorage.getItem(REMARK_KEY) || '{}') || {}; }
      catch { return {}; }
    })();
    const saveRemarks = () => {
      try { localStorage.setItem(REMARK_KEY, JSON.stringify(groupRemarks)); }
      catch { /* 忽略 */ }
    };
    const openGroupRow = group => {
      hideProfileCard();
      clearListSelection();
      group.row.classList.add('sel');
      group.row.setAttribute('aria-selected', 'true');
      group.row.classList.remove('q0m-unread');
      applyList();
      window.Q0Chat?.openGroup?.(group);
      updateTrayBlink();
    };
    // 群资料小窗（右键「查看群组资料」）：群头像/群名/群号/成员数/公告
    const infoWin = document.createElement('div');
    infoWin.className = 'q0g-info'; infoWin.hidden = true;
    infoWin.innerHTML = '<div class="q0g-info-title"><span>群组资料</span>' +
      '<button type="button" class="q0g-info-close" aria-label="关闭">×</button></div>' +
      '<div class="q0g-info-body"><img class="q0g-info-avatar" ' +
      'src="assets/q02008/group/group-avatar.png" alt="" draggable="false">' +
      '<div class="q0g-info-fields"></div></div>' +
      '<div class="q0g-info-foot"><button type="button" class="q0g-info-ok">确定</button></div>';
    desktop.appendChild(infoWin);
    infoWin.querySelector('.q0g-info-close').onclick = () => { infoWin.hidden = true; };
    infoWin.querySelector('.q0g-info-ok').onclick = () => { infoWin.hidden = true; };
    w.cleanup.push(() => infoWin.remove());
    const showGroupInfo = group => {
      const online = group.members.filter(m => m.online).length;
      const owner = group.members.find(m => m.id === group.ownerId);
      const fields = infoWin.querySelector('.q0g-info-fields');
      fields.innerHTML = '';
      const add = (k, v) => {
        const row = document.createElement('div');
        const ks = document.createElement('span'); ks.textContent = k;
        const vs = document.createElement('b'); vs.textContent = v;
        row.append(ks, vs); fields.appendChild(row);
      };
      add(group.type === 'discussion' ? '讨论组：' : '群名称：', group.name);
      add('群号码：', group.number);
      add('群成员：', `${group.members.length}人（在线${online}人）`);
      if (owner) add(group.type === 'discussion' ? '创建者：' : '群主：', owner.nick);
      add(group.type === 'discussion' ? '主题说明：' : '群公告：', group.announcement);
      const pr = panel.getBoundingClientRect();
      infoWin.style.left = Math.max(8, pr.left - 292) + 'px';
      infoWin.style.top = Math.max(8, pr.top + 150) + 'px';
      infoWin.hidden = false;
    };
    // 修改备注名称：行内输入框替换群名，Enter/失焦保存持久化，Esc取消，
    // 空名不保存（恢复原名）；搜索串/行title同步新名
    const startGroupRemark = group => {
      if (group.renaming) return;
      group.renaming = true;
      const input = document.createElement('input');
      input.type = 'text'; input.className = 'q0m-group-edit q0m-remark-edit';
      input.value = group.name; input.maxLength = 30;
      input.setAttribute('aria-label', '群备注名称');
      group.nameEl.replaceWith(input);
      input.focus(); input.select();
      let done = false;
      const finish = save => {
        if (done) return; done = true; group.renaming = false;
        const v = input.value.trim();
        if (save && v) {
          group.name = v;
          groupRemarks[group.id] = v; saveRemarks();
          group.row.dataset.search =
            (group.name + ' ' + group.announcement + ' ' + group.number).toLowerCase();
          group.row.title = `${group.name}(${group.number})`;
        }
        group.nameEl.textContent = group.name;
        input.replaceWith(group.nameEl);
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
      input.addEventListener('contextmenu', e => e.stopPropagation());
    };
    // 群行右键菜单（照参考图7项，hover蓝选中同好友分组菜单）：
    // 发送群组消息=打开群窗、查看群组资料=资料小窗、修改备注名称=
    // 行内改名持久化；访问群空间/成员管理/群消息设置/查看消息记录
    // 统一暂不支持弹窗
    const groupMenu = document.createElement('div');
    groupMenu.className = 'q0m-menu q0m-group-menu'; groupMenu.hidden = true;
    panel.appendChild(groupMenu);
    let menuChatGroup = null;
    const hideGroupMenu = () => { groupMenu.hidden = true; menuChatGroup = null; };
    const GROUP_MENU_ITEMS = [
      ['发送群组消息', g => openGroupRow(g)],
      ['访问群空间', null],
      ['查看群组资料', g => showGroupInfo(g)],
      ['成员管理', null],
      ['群消息设置', null],
      ['查看消息记录', null],
      ['修改备注名称', g => startGroupRemark(g)],
    ];
    GROUP_MENU_ITEMS.forEach(([label, action]) => {
      const btn = document.createElement('button');
      btn.type = 'button'; btn.textContent = label; btn.dataset.label = label;
      btn.onclick = () => {
        const g = menuChatGroup; hideGroupMenu();
        if (!g) return;
        if (action) action(g);
        else showProfilePop(`${label}暂不支持这个功能。`);
      };
      groupMenu.appendChild(btn);
    });
    document.addEventListener('pointerdown', e => {
      if (!groupMenu.hidden && !groupMenu.contains(e.target)) hideGroupMenu();
    });
    const showGroupMenu = (group, clientX, clientY) => {
      menuChatGroup = group;
      const pr = panel.getBoundingClientRect();
      const scale = pr.width / 236 || 1;
      groupMenu.hidden = false;
      const mw = 128, mh = GROUP_MENU_ITEMS.length * 24 + 4;
      groupMenu.style.left =
        Math.max(2, Math.min(236 - mw - 2, (clientX - pr.left) / scale)) + 'px';
      groupMenu.style.top =
        Math.max(2, Math.min(600 - mh - 2, (clientY - pr.top) / scale)) + 'px';
    };
    // 群页顶部子标签（参考图）：「QQ群」蓝底白字选中无小尖、文字上下居中、「讨论组」
    // 黑字，右上 + 号点开暂不支持弹窗。栏建在群行之前，联系人模式藏。
    groupSubBar = document.createElement('div');
    groupSubBar.className = 'q0m-subtabs';
    groupSubBar.innerHTML =
      '<button type="button" class="q0m-subtab sel" data-sub="group">QQ群</button>' +
      '<button type="button" class="q0m-subtab" data-sub="discussion">讨论组</button>' +
      '<button type="button" class="q0m-sub-add" title="创建群" aria-label="创建群">+</button>';
    groupSubBar.style.display = 'none';
    list.appendChild(groupSubBar);
    groupSubBar.querySelectorAll('.q0m-subtab').forEach(btn => {
      btn.onclick = () => {
        if (groupSub === btn.dataset.sub) return;
        groupSub = btn.dataset.sub;
        search.placeholder = groupSub === 'discussion' ? '搜索讨论组' : '搜索群';
        list.scrollTop = 0;
        applyList();
      };
    });
    groupSubBar.querySelector('.q0m-sub-add').onclick = () =>
      showProfilePop('创建群暂不支持这个功能。');
    // 「我的QQ群 [3]」/「我的讨论组 [1]」三角分组行：点整行展开折叠，
    // 折叠时组内群未读标题闪（同好友分组规则）
    for (const [type, label] of [['group', '我的QQ群'], ['discussion', '我的讨论组']]) {
      const head = document.createElement('div');
      head.className = 'q0m-group q0m-group-section open';
      head.dataset.section = type;
      head.style.display = 'none';
      const tri = document.createElement('span'); tri.className = 'q0m-tri';
      const nameEl = document.createElement('span');
      nameEl.className = 'q0m-group-name'; nameEl.textContent = label;
      const count = document.createElement('span');
      count.className = 'q0m-group-count';
      count.textContent = `[${GROUP_DATA.filter(d => (d.type || 'group') === type).length}]`;
      head.append(tri, nameEl, count);
      head.onclick = () => {
        clearListSelection();
        head.classList.add('sel');
        groupSectionOpen[type] = !groupSectionOpen[type];
        applyList();
      };
      groupSectionHeads[type] = head;
      list.appendChild(head);
    }
    const updateGroupCounts = () => chatGroups.forEach(group => {
      if (group.countEl) group.countEl.textContent =
        `[${group.members.filter(m => m.online).length}/${group.members.length}]`;
    });
    GROUP_DATA.forEach(def => {
      const members = (def.members || []).map(id => memberById.get(id)).filter(Boolean);
      if (!members.length) return;
      const group = {id: def.id,
        name: typeof groupRemarks[def.id] === 'string' && groupRemarks[def.id].trim()
          ? groupRemarks[def.id] : def.name,
        origName: def.name, number: def.number,
        type: def.type || 'group',
        announcement: def.announcement || '', ownerId: def.owner_id,
        avatar: AVATAR_BASE + def.avatar, members,
        bindHover: bindProfileHover, // 群成员点头像悬停1秒资料卡照常
        onPrivate: m => { // 群成员双击开私聊：清该好友未读停跳停闪
          hideProfileCard();
          rows.find(r => r.dataset.id === m.id)?.classList.remove('q0m-unread');
          applyList();
          window.Q0Chat?.open(m);
          updateTrayBlink();
        }};
      const r = document.createElement('div');
      r.className = 'q0m-group-row';
      r.dataset.gid = group.id;
      r.dataset.type = group.type;
      r.dataset.search = (group.name + ' ' + group.announcement + ' ' + group.number).toLowerCase();
      r.setAttribute('aria-selected', 'false');
      r.title = `${group.name}(${group.number})`;
      // 群行照参考图：默认双人群头像（高清重绘）+灰皇冠图标+群名点阵，
      // 在线数群名后小灰字不破坏长相；公告进群窗群动态，行内不显
      const avatar = document.createElement('img');
      avatar.className = 'q0m-group-avatar';
      avatar.src = 'assets/q02008/group/group-avatar.png';
      avatar.alt = ''; avatar.draggable = false;
      const crown = document.createElement('img');
      crown.className = 'q0m-group-crown';
      crown.src = 'assets/q02008/group/group-crown.png';
      crown.alt = ''; crown.draggable = false;
      const nameEl = document.createElement('span');
      nameEl.className = 'q0m-group-title'; nameEl.textContent = group.name;
      const countEl = document.createElement('span');
      countEl.className = 'q0m-group-online';
      r.append(avatar, crown, nameEl, countEl);
      r.onclick = () => {
        clearListSelection();
        r.classList.add('sel');
        r.setAttribute('aria-selected', 'true');
      };
      r.ondblclick = e => { e.preventDefault(); openGroupRow(group); };
      r.oncontextmenu = e => {
        e.preventDefault(); e.stopPropagation();
        clearListSelection();
        r.classList.add('sel');
        r.setAttribute('aria-selected', 'true');
        showGroupMenu(group, e.clientX, e.clientY);
      };
      group.row = r; group.countEl = countEl; group.nameEl = nameEl;
      chatGroups.push(group);
      groupRows.push(r);
      list.appendChild(r);
    });
    updateGroupCounts();
    applyList(); // 群行初始藏在联系人模式下
    const chatGroupById = new Map(chatGroups.map(g => [g.id, g]));
    // 未读键 -> 行：好友 id 或 group:<群id>
    const rowForKey = key => key && key.startsWith('group:')
      ? groupRows.find(r => r.dataset.gid === key.slice(6))
      : rows.find(r => r.dataset.id === key);

    // 托盘来消息闪烁（经典QQ式）：有未读时右下角托盘图标换成发送者
    // 头像本身闪烁显隐（.q0m-tray-blink，1s一周期：亮0.5s→消失空白
    // 0.5s→亮，灭相位托盘格空白、不切换成企鹅）；多个好友未读时每
    // 1s闪烁周期后轮换到下一位发送者继续闪。头像方形16×16满格彩色
    // 原图，离线好友也不灰、醒目。单击托盘亮/灭相位都可点（按钮格
    // 子点击区保留），打开对应聊天窗即停闪该人，全部已读恢复企鹅
    // 静止。任务栏 QQ2009 按钮图标不动，只托盘。只中文系统（主面板
    // 本就中文限定）。trayBtn 在下方托盘创建处赋值，登录前排队的
    // 未读在托盘出现时由 updateTrayBlink 接上闪烁。
    const PENGUIN_SRC = 'assets/q02008/main/nav_penguin_avatar.png';
    const defaultTrayTitle = account ? `QQ2009 ${account}（${status}）` : 'QQ2009';
    let trayBtn = null, trayRotateTimer = null, trayShownId = null;
    // 未读项统一：好友 {key:id} 与群 {key:group:<id>}，托盘轮换闪发送者/
    // 群头像，单击打开对应私聊/群聊。
    const unreadItems = () => [
      ...rows.filter(r => r.classList.contains('q0m-unread'))
        .map(r => memberById.get(r.dataset.id)).filter(Boolean)
        .map(m => ({key: m.id, avatar: m.avatar, label: m.nick,
          open: () => window.Q0Chat?.open(m)})),
      ...groupRows.filter(r => r.classList.contains('q0m-unread'))
        .map(r => chatGroupById.get(r.dataset.gid)).filter(Boolean)
        .map(g => ({key: 'group:' + g.id, avatar: 'assets/q02008/group/group-avatar.png', label: g.name,
          open: () => window.Q0Chat?.openGroup?.(g)})),
    ];
    const showTrayAvatar = item => {
      const img = trayBtn?.querySelector('img');
      if (!img || !item) return;
      img.src = item.avatar; trayShownId = item.key;
      // 重启动画：每位发送者都从亮相位开始闪（亮0.5s→灭空白0.5s），
      // 轮换与闪烁周期对齐，不会换人正好落在灭相位。
      img.style.animation = 'none'; void img.offsetWidth; img.style.animation = '';
    };
    // 多人未读轮换：每个1s闪烁周期后切到下一位发送者继续闪
    // （单人则同头像重启动画，节奏不变）。
    const trayRotate = () => {
      const unread = unreadItems();
      if (!unread.length) { updateTrayBlink(); return; }
      const i = unread.findIndex(m => m.key === trayShownId);
      showTrayAvatar(unread[(i + 1) % unread.length]);
    };
    const updateTrayBlink = () => {
      if (!trayBtn) return;
      const unread = unreadItems();
      const img = trayBtn.querySelector('img');
      if (!unread.length) {
        if (trayRotateTimer) { clearInterval(trayRotateTimer); trayRotateTimer = null; }
        trayShownId = null;
        trayBtn.classList.remove('q0m-tray-blink');
        if (img) img.src = PENGUIN_SRC;
        trayBtn.title = defaultTrayTitle;
        return;
      }
      trayBtn.classList.add('q0m-tray-blink');
      trayBtn.title = `${unread.map(m => m.label).join('、')} 发来新消息，点击查看`;
      // 当前显示者仍未读就保持他的头像继续闪（新消息进来不打断）；
      // 显示者已读/还没显示则立即换到第一位未读。
      if (!unread.some(m => m.key === trayShownId)) showTrayAvatar(unread[0]);
      if (!trayRotateTimer) trayRotateTimer = setInterval(trayRotate, 1000);
    };
    // 单击托盘：直接打开托盘当前轮换到的那位好友聊天，停闪（亮/灭
    // 相位都可点；还有别人未读则托盘换下一位继续闪）；没未读时照旧
    // 回到主面板。
    const onTrayClick = () => {
      const unread = unreadItems();
      if (!unread.length) { XP.focus(w); return; }
      const item = unread.find(x => x.key === trayShownId) || unread[0];
      rowForKey(item.key)?.classList.remove('q0m-unread');
      applyList();
      XP.focus(w); // 主面板最小化/关到托盘时先恢复，再打开聊天（聊天在最前）
      item.open();
      updateTrayBlink();
    };
    // 聊天窗从任务栏还原/聚焦补看未读时（q0-chat 发事件）同步停闪，
    // 不只双击好友行/单击托盘两条路。
    const onChatRead = e => {
      const row = rowForKey(e.detail?.friendId);
      if (!row || !row.classList.contains('q0m-unread')) return;
      row.classList.remove('q0m-unread');
      applyList();
      updateTrayBlink();
    };
    window.addEventListener('q0-chat-read', onChatRead);
    w.cleanup.push(() => window.removeEventListener('q0-chat-read', onChatRead));
    // 测试人延时回复在聊天窗关闭/最小化期间到达（q0-chat 发事件，消息已存
    // pending）：与导演台来消息同待遇——播 msg.mp3、头像跳、托盘头像闪。
    const onChatIncoming = e => {
      const row = rowForKey(e.detail?.friendId);
      if (!row) return;
      row.classList.add('q0m-unread'); // msg.mp3 已在 receive 里播过
      applyList();
      updateTrayBlink();
    };
    window.addEventListener('q0-incoming', onChatIncoming);
    w.cleanup.push(() => window.removeEventListener('q0-incoming', onChatIncoming));
    w.cleanup.push(() => {
      if (trayRotateTimer) { clearInterval(trayRotateTimer); trayRotateTimer = null; }
    });
    const consumeMsgQueue = () => {
      if (!XP.zhEdition) return;
      let queue;
      try { queue = JSON.parse(localStorage.getItem(MSG_QUEUE_KEY) || '[]'); }
      catch { queue = []; }
      if (!Array.isArray(queue) || !queue.length) return;
      try { localStorage.setItem(MSG_QUEUE_KEY, '[]'); } catch { /* 忽略 */ }
      queue.forEach(item => {
        const m = item && memberById.get(item.friendId);
        const text = item && typeof item.text === 'string' ? item.text.trim() : '';
        if (!m || !text) return;
        const result = window.Q0Chat?.receive(m, text); // msg.mp3 在 receive 里统一播
        const row = rows.find(r => r.dataset.id === m.id);
        if (row && result !== 'open') row.classList.add('q0m-unread');
        if (row && result === 'open') row.classList.remove('q0m-unread');
      });
      applyList();
      updateTrayBlink(); // 未读则托盘换发送者头像闪；聊天开着直达则不闪
    };
    // 导演台群消息：control.html 选群+选成员身份写 xp-q0-group-queue，
    // 群窗开聚焦直达、最小化/失焦/关闭群行头像跳+托盘群头像闪（任务栏
    // 淡橙在 q0-chat receiveGroup 里置），任何状态 msg.mp3 在 receiveGroup 播。
    const GROUP_QUEUE_KEY = 'xp-q0-group-queue';
    const consumeGroupQueue = () => {
      if (!XP.zhEdition) return;
      let queue;
      try { queue = JSON.parse(localStorage.getItem(GROUP_QUEUE_KEY) || '[]'); }
      catch { queue = []; }
      if (!Array.isArray(queue) || !queue.length) return;
      try { localStorage.setItem(GROUP_QUEUE_KEY, '[]'); } catch { /* 忽略 */ }
      queue.forEach(item => {
        const group = item && chatGroupById.get(item.groupId);
        const member = group && group.members.find(m => m.id === item.memberId);
        const text = item && typeof item.text === 'string' ? item.text.trim() : '';
        if (!group || !member || !text) return;
        const result = window.Q0Chat?.receiveGroup?.(group, member, text);
        if (result !== 'open') group.row.classList.add('q0m-unread');
        else group.row.classList.remove('q0m-unread');
      });
      applyList();
      updateTrayBlink();
    };
    // 导演台好友状态：control.html 写 xp-q0-status-queue，本页收取应用。
    // 由离线/离开→在线播敲门声 q0-online-knock.wav（无上线弹窗，老大定版
    // 不要）；切离线头像灰沉底、切离开白底深蓝线时钟，都不响声。头像灰彩/时钟/
    // 组内重排（在线>离开>离线）/分组计数/聊天窗状态标记同步；状态覆盖
    // 持久化 q0-friend-status 刷新保留。未登录排队，登录后应用并对新
    // 上线者敲门；英文版主面板不打开不触发，队列保留切回中文再应用。
    const STATUS_QUEUE_KEY = 'xp-q0-status-queue';
    const rankOf = st => st === 'online' ? 0 : st === 'away' ? 1 : 2;
    const applyStatus = (m, next) => {
      if (!m || !['online', 'away', 'offline'].includes(next) || m.status === next) return;
      const old = m.status;
      m.status = next;
      m.online = next !== 'offline';
      statusOverrides[m.id] = next;
      try { localStorage.setItem(STATUS_KEY, JSON.stringify(statusOverrides)); } catch { /* 忽略 */ }
      const row = rows.find(r => r.dataset.id === m.id);
      if (row) {
        row.classList.toggle('off', !m.online);
        row.dataset.status = next;
        row.dataset.online = m.online ? '1' : '0';
        row.querySelector('.q0m-away-clock')?.remove();
        if (next === 'away') {
          const img = row.querySelector('img');
          if (img) img.after(makeAwayClock()); else row.prepend(makeAwayClock());
        }
      }
      const g = groupEls.find(x => x.members.includes(m));
      if (g) {
        g.rows.sort((a, b) => rankOf(a.dataset.status) - rankOf(b.dataset.status) ||
          Number(a.dataset.order) - Number(b.dataset.order));
        g.head.after(...g.rows);
        g.countEl.textContent =
          `[${g.members.filter(x => x.online).length}/${g.members.length}]`;
      }
      updateGroupCounts(); // 群行[在线/总数]随成员状态同步（群窗成员表听事件重排）
      applyList();
      window.dispatchEvent(new CustomEvent('q0-friend-status',
        {detail: {friendId: m.id, status: next}}));
      if (next === 'online' && old !== 'online') {
        try { new Audio('assets/q02008/q0-online-knock.wav').play().catch(() => {}); }
        catch { /* 无音频忽略 */ }
      }
    };
    const consumeStatusQueue = () => {
      if (!XP.zhEdition) return;
      let queue;
      try { queue = JSON.parse(localStorage.getItem(STATUS_QUEUE_KEY) || '[]'); }
      catch { queue = []; }
      if (!Array.isArray(queue) || !queue.length) return;
      try { localStorage.setItem(STATUS_QUEUE_KEY, '[]'); } catch { /* 忽略 */ }
      queue.forEach(item => {
        const m = item && memberById.get(item.friendId);
        if (m) applyStatus(m, item.status);
      });
    };
    // 导演分段播放器钩子（js/director.js）：与导演队列同一套收取逻辑
    // （msg.mp3/头像跳/托盘闪/任务栏淡橙全复用），只是即时执行不等
    // 1 秒轮询。主面板关闭即摘钩子，播放器回退原队列等下次登录收取。
    const directorHook = {
      receivePrivate: (friendId, text) => {
        const m = memberById.get(friendId);
        if (!m || !String(text || '').trim()) return false;
        const result = window.Q0Chat?.receive(m, String(text).trim());
        const row = rows.find(r => r.dataset.id === m.id);
        if (row) row.classList.toggle('q0m-unread', result !== 'open');
        applyList();
        updateTrayBlink();
        return true;
      },
      receiveGroup: (groupId, memberId, text) => {
        const group = chatGroupById.get(groupId);
        const member = group?.members.find(m => m.id === memberId);
        if (!group || !member || !String(text || '').trim()) return false;
        const result = window.Q0Chat?.receiveGroup?.(group, member, String(text).trim());
        group.row.classList.toggle('q0m-unread', result !== 'open');
        applyList();
        updateTrayBlink();
        return true;
      },
      setStatus: (friendId, status) => {
        const m = memberById.get(friendId);
        if (!m) return false;
        applyStatus(m, status);
        return true;
      },
      openPrivate: friendId => {
        const m = memberById.get(friendId);
        if (!m) return false;
        hideProfileCard();
        rows.find(r => r.dataset.id === m.id)?.classList.remove('q0m-unread');
        applyList();
        window.Q0Chat?.open(m);
        updateTrayBlink();
        return true;
      },
      openGroup: groupId => {
        const group = chatGroupById.get(groupId);
        if (!group) return false;
        openGroupRow(group);
        return true;
      },
    };
    window.__q0Director = directorHook;
    w.cleanup.push(() => {
      if (window.__q0Director === directorHook) delete window.__q0Director;
    });
    const onMsgStorage = e => {
      if (e.key === MSG_QUEUE_KEY) consumeMsgQueue();
      if (e.key === GROUP_QUEUE_KEY) consumeGroupQueue();
      if (e.key === STATUS_QUEUE_KEY) consumeStatusQueue();
    };
    window.addEventListener('storage', onMsgStorage);
    const msgPoll = setInterval(() => {
      consumeMsgQueue(); consumeGroupQueue(); consumeStatusQueue();
    }, 1000);
    w.cleanup.push(() => {
      window.removeEventListener('storage', onMsgStorage);
      clearInterval(msgPoll);
    });
    // 刷新/退出前没看的未读（q0-chat 持久化 pending）：登录后恢复头像跳
    // +托盘头像闪，不重播 msg.mp3；打开对应聊天补消息后清零不复闪。
    (window.Q0Chat?.pendingIds?.() || []).forEach(id =>
      rowForKey(id)?.classList.add('q0m-unread')); // 好友与群未读都恢复跳+闪
    applyList();
    consumeMsgQueue(); // 登录前控制台已排队的消息，登录后立即跳（播声）
    consumeGroupQueue(); // 登录前排队的群消息同理
    consumeStatusQueue(); // 登录前排队的状态变更，登录后应用+新上线敲门

    // 3 标签：联系人标签切好友分组列表、群标签切群列表，第三标签保持
    // 原样（只移选中白标签，不做最近联系人功能，列表内容不变）。
    const selbg = $('.q0m-selbg');
    const tabBox = [[0, 68], [68, 70], [138, 68]];
    w.body.querySelectorAll('.q0m-tab').forEach(btn => {
      btn.onclick = () => {
        const tab = Number(btn.dataset.tab);
        const [l, wd] = tabBox[tab];
        selbg.style.left = l + 'px';
        selbg.style.width = wd + 'px';
        if (tab === 0 || tab === 1) {
          const next = tab === 1 ? 'groups' : 'contacts';
          if (next !== listMode) {
            listMode = next;
            search.placeholder = next === 'groups' ? '搜索群' : '搜索好友及关联信息';
            list.scrollTop = 0;
            applyList();
          }
        }
      };
    });

    // 托盘企鹅：登录后出现，没未读时点它回到主面板，未读头像闪烁中
    // 点它打开对应好友聊天（onTrayClick）；关闭主面板消失并停闪。
    const tray = document.querySelector('.tray');
    if (tray) {
      trayBtn = document.createElement('button');
      trayBtn.type = 'button';
      trayBtn.className = 'tray-q0';
      trayBtn.title = defaultTrayTitle;
      trayBtn.setAttribute('aria-label', 'QQ2009');
      trayBtn.innerHTML = `<img src="${PENGUIN_SRC}" alt="QQ2009">`;
      trayBtn.onclick = onTrayClick;
      // 托盘右键：打开主面板 / 退出QQ（主面板X只是最小化到托盘，
      // 真退出走这里：关全部聊天窗+主面板，托盘消失；未读持久化留待下次登录）。
      trayBtn.oncontextmenu = e => {
        e.preventDefault(); e.stopPropagation();
        XP.menu([
          {label: '打开主面板', action: () => XP.focus(w)},
          null,
          {label: '退出QQ', action: () => { window.Q0Chat?.closeAll?.(); w.close(); }},
        ], e.clientX, e.clientY);
      };
      const clock = tray.querySelector('#clock');
      if (clock) tray.insertBefore(trayBtn, clock); else tray.appendChild(trayBtn);
      updateTrayBlink(); // 登录前控制台排队的未读，托盘一出现就头像闪
    }
    w.onClose = () => {
      if (trayRotateTimer) { clearInterval(trayRotateTimer); trayRotateTimer = null; }
      trayBtn?.remove();
    };
    return w;
  }

  window.Q0Main = {open: openMain};
})();
