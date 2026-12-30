'use strict';
(() => {
  // QQ2009 登录窗：桌面快捷方式点开，定版登录图 (340×250) 裁掉自身标题栏，
  // 真控件按图面坐标叠在对应位置（帐号/密码/状态/勾选/三个按钮）。
  // 坐标系：图面 340×221（原图 y29 起），百分比定位随窗口缩放。
  XP.register('q0', () => {
    if (!XP.zhEdition) return; // 只在中文系统
    if (XP.singleton('q0-main')) return; // 已登录主面板在，点快捷方式回主面板
    if (XP.singleton('q0')) return;
    // 固定尺寸：346×253 正好贴合 340×221 登录面板（边框 3px×2 + 标题栏 29px），
    // fixed 让最大化按钮禁用、无拉伸边，真 QQ 登录窗就是固定大小。
    const w = XP.createWindow({title: 'QQ2009', icon: 'q0', app: 'q0', className: 'q0-window', width: 346, height: 253, minWidth: 346, minHeight: 253, fixed: true});
    w.body.innerHTML = `<div class="q0-login"><div class="q0-login-frame">
      <img src="assets/q02008/q0-login.svg?v=3" alt="QQ2009 登录界面" draggable="false">
      <input class="q0-field q0-account" type="text" value="836198725" autocomplete="username" aria-label="帐号" spellcheck="false">
      <span class="q0-kbd" aria-hidden="true"><img src="assets/q02008/q0-keyboard.png" alt=""></span>
      <input class="q0-field q0-password" type="password" autocomplete="current-password" aria-label="密码">
      <span class="q0-password-dots" aria-hidden="true"></span><span class="q0-password-caret" aria-hidden="true"></span>
      <button type="button" class="q0-status" aria-label="状态：在线" aria-haspopup="listbox" aria-expanded="false" title="在线"></button>
      <div class="q0-status-list" role="listbox" hidden>
        ${['在线', '隐身', '忙碌', '离开'].map(s => `<button type="button" role="option" data-status="${s}">${s}</button>`).join('')}
      </div>
      <input class="q0-check q0-remember" id="q0-remember" type="checkbox" aria-label="记住密码">
      <label class="q0-check-label q0-remember-label" for="q0-remember" aria-hidden="true"></label>
      <input class="q0-check q0-auto" id="q0-auto" type="checkbox" aria-label="自动登录">
      <label class="q0-check-label q0-auto-label" for="q0-auto" aria-hidden="true"></label>
      <button type="button" class="q0-btn q0-trojan" aria-label="查杀木马"></button>
      <button type="button" class="q0-btn q0-settings" aria-label="设置"></button>
      <button type="button" class="q0-btn q0-submit" aria-label="登录"><span class="q0-submit-text" hidden>登录中…</span></button>
      <div class="q0-tip" role="status" hidden></div>
    </div></div>`;

    const $ = s => w.body.querySelector(s);
    const account = $('.q0-account'), password = $('.q0-password');
    const remember = $('.q0-remember'), auto = $('.q0-auto');
    const statusBtn = $('.q0-status'), statusList = $('.q0-status-list');
    const submit = $('.q0-submit'), submitText = $('.q0-submit-text');
    const tip = $('.q0-tip');
    let status = '在线', busy = false, tipTimer = 0;

    function setStatus(s) {
      status = s;
      statusBtn.title = s;
      statusBtn.setAttribute('aria-label', '状态：' + s);
      statusList.querySelectorAll('[data-status]').forEach(b =>
        b.setAttribute('aria-selected', b.dataset.status === s ? 'true' : 'false'));
    }
    // 记住密码只记帐号与勾选状态，密码不落盘（不明文存密码）。
    try {
      const saved = JSON.parse(localStorage.getItem('q0-login') || 'null');
      if (saved) {
        if (saved.remember) { if (saved.account) account.value = saved.account; remember.checked = true; }
        auto.checked = !!saved.auto;
        if (saved.status) setStatus(saved.status);
      }
    } catch { /* 私密模式忽略 */ }
    function persist() {
      try {
        localStorage.setItem('q0-login', JSON.stringify({
          remember: remember.checked, account: remember.checked ? account.value.trim() : '',
          auto: auto.checked, status,
        }));
      } catch { /* 忽略 */ }
    }
    function showTip(text, focusEl) {
      tip.textContent = text;
      tip.hidden = false;
      clearTimeout(tipTimer);
      tipTimer = setTimeout(() => { tip.hidden = true; }, 2600);
      if (focusEl) {
        focusEl.focus();
        focusEl.classList.remove('q0-shake');
        void focusEl.offsetWidth;
        focusEl.classList.add('q0-shake');
      }
    }

    statusBtn.onclick = e => {
      e.stopPropagation();
      const open = statusList.hidden;
      statusList.hidden = !open;
      statusBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    };
    statusList.onclick = e => {
      const b = e.target.closest('[data-status]');
      if (!b) return;
      setStatus(b.dataset.status);
      statusList.hidden = true;
      statusBtn.setAttribute('aria-expanded', 'false');
      persist();
      showTip('状态：' + status);
    };
    w.body.addEventListener('click', e => {
      if (!e.target.closest('.q0-status,.q0-status-list')) statusList.hidden = true;
    });
    [account, password].forEach(el => el.addEventListener('input', () => { tip.hidden = true; }));
    // 密码圆点覆盖层同步个数（导演打字等程序化输入也靠定时同步兜底）
    const dots = $('.q0-password-dots'), caret = $('.q0-password-caret');
    const syncDots = () => { dots.style.setProperty('--n', password.value.length);
      caret.style.setProperty('--pos', password.selectionStart ?? password.value.length);
      caret.classList.toggle('on', document.activeElement === password); };
    password.addEventListener('input', syncDots);
    const dotsTimer = setInterval(syncDots, 120);
    w.cleanup.push(() => clearInterval(dotsTimer));
    remember.onchange = persist;
    auto.onchange = persist;

    $('.q0-trojan').onclick = () => {
      showTip('正在查杀木马…');
      setTimeout(() => showTip('查杀完成，未发现木马'), 900);
    };
    $('.q0-settings').onclick = () => showTip('设置功能暂未开放');

    function setBusy(on) {
      busy = on;
      [account, password, remember, auto, statusBtn, submit,
       $('.q0-trojan'), $('.q0-settings')].forEach(el => { el.disabled = on; });
      submitText.hidden = !on;
    }
    function login() {
      if (busy) return;
      const name = account.value.trim();
      if (!name) return showTip('请输入帐号', account);
      if (!password.value) return showTip('请输入密码', password);
      persist();
      setBusy(true);
      // 点登录：短暂登录中约1秒 + 敲门声，直接跳出主面板并关登录窗，
      // 不停在登录成功/退出登录中间页。
      setTimeout(() => {
        try { new Audio('assets/q02008/q0-online-knock.wav').play().catch(() => {}); } catch { /* 无音频忽略 */ }
        const st = status;
        w.close();
        window.Q0Main?.open({account: name, status: st});
      }, 1000);
    }
    submit.onclick = login;
    [account, password].forEach(el => el.addEventListener('keydown', e => {
      if (e.key === 'Enter' && !e.isComposing && e.keyCode !== 229) login();
    }));
    (account.value ? password : account).focus();
  });
})();
