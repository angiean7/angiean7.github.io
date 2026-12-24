'use strict';
(() => {
  // QQ2009 主面板（v9 定版 295×600）：登录成功后关登录窗直接跳出。
  // 素材在 assets/q02008/main/，样式 q0-main.css，只中文系统。
  const BASE = 'assets/q02008/main/';
  const NAV = ['nav_penguin_avatar.png', 'nav_icon_02_globe_folder.svg', 'nav_icon_03_pai.svg',
    'nav_icon_04_chong_coin.svg', 'nav_icon_05_qzone_star.svg', 'nav_icon_06_gu.svg',
    'nav_icon_07_heart_brick.svg', 'nav_icon_08_plus.svg'];
  const CONTACTS = [
    ['淡莣、', '♪ 听着歌，假装不难过'],
    ['★彡夜未央彡★', '哥抽的不是烟，是寂寞'],
    ['Miss丶小样°', '〃莪吥媞伱想象中那样的女孩'],
    ['无心╰☆╮', '嗯哼…作业写完了吗'],
    ['乖乖猪╭⌒☆', '早起的鸟儿有虫吃，早起的虫儿被鸟吃'],
    ['Ever丶seen', '在线隐身中，勿扰'],
    ['.小情绪°', '。感冒了，谁借我抄作业'],
    ['@心碎★神话&', '爱过，痛过，才懂'],
    ['『烟圈缭绕』', '【迈克尔·杰克逊】永远的King of Pop'],
    ['∮bear…', '树欲静而风不止，子欲养而亲不待'],
    ['⊙◎:⊙◎', '带她去看雪……'],
    ['-恋☆梦-', '当你受到困扰或遇到困难时，第一个想到谁'],
  ];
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
    const left = Math.max(0, dw - 295 - 24);
    const w = XP.createWindow({title: 'QQ2009', icon: 'q0', app: 'q0-main',
      className: 'q0-main-window', width: 295, height: 600,
      minWidth: 295, minHeight: 600, left, top: 12});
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
      <div class="q0m-search"><div class="q0m-pill"></div>
        <input type="text" placeholder="搜索好友及关联信息" aria-label="搜索好友及关联信息" spellcheck="false">
        <img src="${BASE}search_icon_orig.png" alt="" draggable="false"></div>
      <div class="q0m-tabs"><div class="q0m-selbg"></div>
        <img class="q0m-ti1" src="${BASE}tab_icon1_clean.png" alt="" draggable="false">
        <img class="q0m-ti2" src="${BASE}tab_icon2_clean.png" alt="" draggable="false">
        <img class="q0m-ti3" src="${BASE}tab_icon3_clean.png" alt="" draggable="false">
        <button type="button" class="q0m-tab" data-tab="0" style="left:0;width:87px" aria-label="联系人"></button>
        <button type="button" class="q0m-tab" data-tab="1" style="left:87px;width:90px" aria-label="群"></button>
        <button type="button" class="q0m-tab" data-tab="2" style="left:177px;width:85px" aria-label="最近联系人"></button>
      </div>
      <div class="q0m-rail"></div>
      <div class="q0m-list"></div>
      <img class="q0m-scrollimg" src="${BASE}scrollbar_orig.png" alt="" draggable="false">
      <img class="q0m-bottom" src="${BASE}bottom_toolbar.png" alt="" draggable="false">
    </div></div>`;

    const $ = s => w.body.querySelector(s);
    const panel = $('.q0m'), stage = $('.q0m-stage');

    // 最大化时面板等比放大居中，还原回 295×600 原样。
    const fit = () => {
      const s = Math.min(stage.clientWidth / 295, stage.clientHeight / 600);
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

    // 联系人列表：hover 高亮、单击选中行、双击无动作（聊天窗未做，不 invent）。
    const list = $('.q0m-list');
    const rows = [];
    const addRow = (nick, sig, avatar) => {
      const r = document.createElement('div');
      r.className = 'q0m-row';
      r.dataset.search = (nick + ' ' + sig).toLowerCase();
      if (avatar) {
        const im = document.createElement('img');
        im.src = avatar; im.alt = ''; im.draggable = false;
        r.appendChild(im);
      } else {
        const star = document.createElement('span');
        star.className = 'q0m-star'; star.textContent = '★';
        r.appendChild(star);
      }
      const n = document.createElement('span');
      n.className = 'q0m-n'; n.textContent = nick; n.title = nick;
      const s = document.createElement('span');
      s.className = 'q0m-s'; s.textContent = sig; s.title = sig;
      r.append(n, s);
      r.onclick = () => {
        rows.forEach(el => el.classList.remove('sel'));
        r.classList.add('sel');
      };
      list.appendChild(r);
      rows.push(r);
    };
    CONTACTS.forEach((c, i) =>
      addRow(c[0], c[1], `${BASE}avatar_${String(i + 1).padStart(2, '0')}.png`));
    addRow('88886666', '充Q币、买QQ秀，找我准没错', null);

    // 搜索框真输入过滤昵称签名（IME 组词照常走全局输入法）。
    const search = $('.q0m-search input');
    search.addEventListener('input', () => {
      const q = search.value.trim().toLowerCase();
      rows.forEach(r => { r.style.display = !q || r.dataset.search.includes(q) ? '' : 'none'; });
    });

    // 3 标签点击切换选中白标签，列表内容保持联系人列表。
    const selbg = $('.q0m-selbg');
    const tabBox = [[0, 87], [87, 90], [177, 85]];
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
