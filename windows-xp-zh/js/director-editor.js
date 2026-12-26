'use strict';
/* 导演分段编辑器（control.html）：分段/动作编排，localStorage 自动保存
   xp-director-script-v1，导出/导入 JSON，预览本段/播放整集经
   xp-director-play 下发给 XP 端 js/director.js，停止写 xp-director-stop，
   播放状态读 xp-director-state。数据模型：
   {version:1, episode, segments:[{id,name,actions:[{id,type,delay,...}]}]}
   好友/群名单复用本页已有下拉（contacts/groups 表生成），成员身份
   复用 GROUP_MEMBERS。坐标按 1024×768 逻辑桌面。 */
(() => {
  const SCRIPT_KEY = 'xp-director-script-v1';
  const PLAY_KEY = 'xp-director-play';
  const STOP_KEY = 'xp-director-stop';
  const STATE_KEY = 'xp-director-state';
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"']/g,
    c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const uid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const clampNum = (v, lo, hi, dflt) => {
    const n = Number(v);
    return Number.isFinite(n) ? Math.min(hi, Math.max(lo, Math.round(n))) : dflt;
  };

  const friendOptions = () => [...$('qqFriend').options]
    .map(o => ({value: o.value, label: o.textContent}));
  const groupOptions = () => [...$('groupId').options]
    .map(o => ({value: o.value, label: o.textContent}));
  const memberOptions = groupId =>
    ((typeof GROUP_MEMBERS !== 'undefined' && GROUP_MEMBERS[groupId]) || [])
      .map(m => ({value: m.id, label: m.nick}));

  // 动作类型定义：label 显示名，fields 字段规格，defaults 新建默认值
  const TYPES = {
    wait: {label: '等一等', cat: 'wait', short: '等待', defaults: {ms: 1000},
      fields: [{k: 'ms', label: '等多久（毫秒）', kind: 'number', min: 0, max: 600000}]},
    qq_in: {label: '私聊来消息', cat: 'msg', short: '私聊消息', defaults: {friendId: 'c12', text: '在吗？'},
      fields: [{k: 'friendId', label: '谁发', kind: 'select', options: friendOptions},
        {k: 'text', label: '说什么', kind: 'text', wide: true}]},
    qq_group_in: {label: '群来消息', cat: 'msg', short: '群消息',
      defaults: {groupId: 'grp-anime', memberId: 'c1', text: '今晚补番的举手！'},
      fields: [{k: 'groupId', label: '哪个群', kind: 'select', options: groupOptions},
        {k: 'memberId', label: '谁发', kind: 'member'},
        {k: 'text', label: '说什么', kind: 'text', wide: true}]},
    status: {label: '好友变状态', cat: 'msg', short: '好友状态', defaults: {friendId: 'c2', status: 'online'},
      fields: [{k: 'friendId', label: '谁', kind: 'select', options: friendOptions},
        {k: 'status', label: '变成什么状态', kind: 'select', options: () => [
          {value: 'online', label: '在线'}, {value: 'away', label: '离开'},
          {value: 'offline', label: '离线'}]}]},
    mail_in: {label: '来一封邮件', cat: 'msg', short: '邮件', defaults: {from: '妈妈', subject: '记得吃晚饭', body: '冰箱里有菜，热一下再吃。'},
      fields: [{k: 'from', label: '谁寄的', kind: 'text'},
        {k: 'subject', label: '邮件标题', kind: 'text'},
        {k: 'body', label: '邮件内容', kind: 'textarea', wide: true}]},
    open_qq: {label: '打开私聊', cat: 'window', short: '打开私聊', defaults: {friendId: 'c12'},
      fields: [{k: 'friendId', label: '打开谁的私聊', kind: 'select', options: friendOptions}]},
    open_group: {label: '打开群聊', cat: 'window', short: '打开群聊', defaults: {groupId: 'grp-anime'},
      fields: [{k: 'groupId', label: '打开哪个群', kind: 'select', options: groupOptions}]},
    mouse_move: {label: '鼠标移动', cat: 'op', short: '鼠标移动', defaults: {x: 512, y: 384, duration: 700},
      fields: [{k: 'x', label: '横坐标 X（0-1024）', kind: 'number', min: 0, max: 1024},
        {k: 'y', label: '纵坐标 Y（0-768）', kind: 'number', min: 0, max: 768},
        {k: 'duration', label: '慢慢移多久（毫秒）', kind: 'number', min: 0, max: 10000}]},
    click: {label: '鼠标单击', cat: 'op', short: '单击', defaults: {x: 512, y: 384},
      fields: [{k: 'x', label: '横坐标 X（0-1024）', kind: 'number', min: 0, max: 1024},
        {k: 'y', label: '纵坐标 Y（0-768）', kind: 'number', min: 0, max: 768}]},
    dblclick: {label: '鼠标双击', cat: 'op', short: '双击', defaults: {x: 512, y: 384},
      fields: [{k: 'x', label: '横坐标 X（0-1024）', kind: 'number', min: 0, max: 1024},
        {k: 'y', label: '纵坐标 Y（0-768）', kind: 'number', min: 0, max: 768}]},
    type_text: {label: '自动打字', cat: 'op', short: '打字',
      defaults: {text: '好呀，你发我看看', speed: 'normal', typo: false, send: true},
      fields: [{k: 'text', label: '打什么字', kind: 'text', wide: true},
        {k: 'speed', label: '打字速度（真键盘+输入法选词）', kind: 'select', options: () => [
          {value: 'slow', label: '慢（犹豫）'}, {value: 'normal', label: '正常'},
          {value: 'fast', label: '快（熟练）'}, {value: 'panic', label: '慌张'}]},
        {k: 'typo', label: '偶尔打错退格重打', kind: 'check'},
        {k: 'send', label: '打完就发送', kind: 'check'}]},
    key: {label: '按一下键', cat: 'op', short: '按键', defaults: {key: 'Enter'},
      fields: [{k: 'key', label: '按哪个键', kind: 'select', options: () => [
        {value: 'Enter', label: 'Enter 回车'}, {value: 'Escape', label: 'Esc'}]}]},
    popup: {label: '系统弹窗', cat: 'wait', short: '弹窗', defaults: {title: '提示', body: '系统检测到异常登录。'},
      fields: [{k: 'title', label: '弹窗标题', kind: 'text'},
        {k: 'body', label: '弹窗说什么', kind: 'textarea', wide: true}]},
  };

  // 添加动作大按钮网格分组：点一下直接加到本段末尾
  const ACTION_GROUPS = [
    {name: '💬 消息类', types: ['qq_in', 'qq_group_in', 'mail_in', 'status']},
    {name: '🪟 窗口类', types: ['open_qq', 'open_group', 'popup']},
    {name: '🖱 操作类', types: ['mouse_move', 'click', 'dblclick', 'type_text', 'key']},
    {name: '⏱ 等待', types: ['wait']},
  ];
  const CAT_LABEL = {msg: '消息', window: '窗口', op: '操作', wait: '等待 / 弹窗'};
  const DELAY_CHIPS = [0, 500, 1000, 2000, 5000];

  const newAction = type => ({id: uid('a'), type, delay: 0,
    ...structuredClone(TYPES[type].defaults)});
  const newSegment = (name, actions = []) =>
    ({id: uid('seg'), name: name || '新分段', actions});

  function sampleScript() {
    const seg = newSegment('示例段', [
      {...newAction('open_qq'), friendId: 'c12', delay: 300},
      {...newAction('qq_in'), friendId: 'c12', text: '在吗？给你看个东西', delay: 800},
      {...newAction('mouse_move'), x: 300, y: 430, duration: 700, delay: 200},
      {...newAction('type_text'), text: '好呀，你发我看看', speed: 'normal', send: true, delay: 300},
      {...newAction('qq_group_in'), groupId: 'grp-anime', memberId: 'c1',
        text: '今晚补番的举手！', delay: 1200},
      {...newAction('wait'), ms: 1500, delay: 0},
    ]);
    return {version: 1, episode: '第一集（示例）', segments: [seg]};
  }

  // 校验/清洗一份剧本（导入与读存档共用）：坏结构抛错，未知动作跳过计数
  function normalize(raw) {
    if (!raw || typeof raw !== 'object' || raw.version !== 1 ||
        !Array.isArray(raw.segments))
      throw new Error('不是 version:1 的导演剧本 JSON');
    let skipped = 0;
    const segments = raw.segments.map((s, si) => {
      const actions = (Array.isArray(s?.actions) ? s.actions : []).flatMap(a => {
        if (!a || !TYPES[a.type]) { skipped++; return []; }
        const out = {...structuredClone(TYPES[a.type].defaults), ...a,
          id: typeof a.id === 'string' && a.id ? a.id : uid('a'),
          type: a.type, delay: clampNum(a.delay, 0, 600000, 0)};
        for (const f of TYPES[a.type].fields) {
          if (f.kind === 'number')
            out[f.k] = clampNum(out[f.k], f.min ?? 0, f.max ?? 999999, TYPES[a.type].defaults[f.k] ?? 0);
          else if (f.kind === 'check') out[f.k] = !!out[f.k];
          else out[f.k] = String(out[f.k] ?? '');
        }
        // 群成员身份与群对不上时落到该群第一位成员
        if (a.type === 'qq_group_in' &&
            !memberOptions(out.groupId).some(m => m.value === out.memberId))
          out.memberId = memberOptions(out.groupId)[0]?.value || '';
        return [out];
      });
      return {id: typeof s?.id === 'string' && s.id ? s.id : uid('seg'),
        name: String(s?.name || `分段${si + 1}`), actions};
    });
    if (!segments.length) segments.push(newSegment('分段1'));
    return {script: {version: 1, episode: String(raw.episode || '未命名集'), segments},
      skipped};
  }

  let script;
  try {
    const saved = JSON.parse(localStorage.getItem(SCRIPT_KEY) || 'null');
    script = saved ? normalize(saved).script : sampleScript();
  } catch { script = sampleScript(); }
  let selSegId = script.segments[0].id;
  const selSeg = () => script.segments.find(s => s.id === selSegId) || script.segments[0];
  let rec = null;        // 一键录制状态机（null=空闲），录制中锁编辑防误操作
  let lastRecUrl = null; // 上一份录像的 blob URL，新录像生成时 revoke 旧的

  const estimate = seg => seg.actions.reduce((sum, a) => sum + (a.delay || 0) +
    (a.type === 'wait' ? a.ms || 0 :
     a.type === 'mouse_move' ? a.duration || 0 :
     a.type === 'type_text' ? String(a.text || '').length *
       ({slow: 680, normal: 450, fast: 300, panic: 200}[a.speed] || 450) :
     a.type === 'click' || a.type === 'dblclick' ? 700 : 0), 0);
  const fmtEst = ms => ms >= 1000 ? `约${(ms / 1000).toFixed(1)}秒` : `约${ms}毫秒`;
  const fmtSec = ms => {
    const sec = ms / 1000;
    return (Number.isInteger(sec) ? sec : sec.toFixed(1)) + '秒';
  };
  const trunc = (t, n = 18) => {
    t = String(t ?? '').trim();
    return t.length > n ? t.slice(0, n) + '…' : t;
  };
  const optLabel = (opts, v) => opts.find(o => o.value === v)?.label || v || '';
  const shortName = label => String(label || '')
    .replace(/（测试）$/, '').replace(/（\d+）$/, '');
  const friendName = id => shortName(optLabel(friendOptions(), id));
  const groupName = id => shortName(optLabel(groupOptions(), id));
  const memberName = a => optLabel(memberOptions(a.groupId), a.memberId);
  // 动作卡标题：人话一句话看懂这一步演什么
  function actionSummary(a) {
    switch (a.type) {
      case 'wait': return `等${fmtSec(a.ms || 0)}`;
      case 'qq_in': return `${friendName(a.friendId)}发来：${trunc(a.text) || '（还没填消息）'}`;
      case 'qq_group_in':
        return `${groupName(a.groupId)}里${memberName(a)}说：${trunc(a.text) || '（还没填消息）'}`;
      case 'status': return `${friendName(a.friendId)}变成` +
        ({online: '在线', away: '离开', offline: '离线'}[a.status] || a.status);
      case 'mail_in': return `${a.from || '有人'}寄来邮件：${trunc(a.subject) || '（无标题）'}`;
      case 'open_qq': return `打开${friendName(a.friendId)}的私聊`;
      case 'open_group': return `打开「${groupName(a.groupId)}」群聊`;
      case 'mouse_move': return `鼠标慢慢移到 (${a.x}, ${a.y})`;
      case 'click': return `在 (${a.x}, ${a.y}) 点一下`;
      case 'dblclick': return `在 (${a.x}, ${a.y}) 双击`;
      case 'type_text': return `${a.send ? '打字发送' : '打字'}：${trunc(a.text) || '（还没填字）'}` +
        `${a.speed && a.speed !== 'normal' ? '（' + optLabel(TYPES.type_text.fields[1].options(), a.speed) + '）' : ''}${a.typo ? '（会打错）' : ''}`;
      case 'key': return a.key === 'Escape' ? '按一下 Esc' : '按一下回车';
      case 'popup': return `弹出提示：${trunc(a.title) || '（无标题）'}`;
      default: return TYPES[a.type]?.label || a.type;
    }
  }
  // 三步引导：选好段=第1步完成；段里没动作=第2步当前；有动作=第3步当前
  function updateSteps() {
    const has = selSeg().actions.length > 0;
    document.querySelectorAll('#deSteps li').forEach(li => {
      const n = Number(li.dataset.step);
      li.classList.toggle('done', n === 1 || (n === 2 && has));
      li.classList.toggle('current', has ? n === 3 : n === 2);
    });
  }

  function setMsg(text, isErr = false) {
    const el = $('deMsg');
    el.textContent = text;
    el.classList.toggle('err', isErr);
  }
  function saveScript() {
    try { localStorage.setItem(SCRIPT_KEY, JSON.stringify(script)); } catch {}
    const d = new Date();
    $('deSaveState').textContent = '已自动保存 ' +
      [d.getHours(), d.getMinutes(), d.getSeconds()]
        .map(n => String(n).padStart(2, '0')).join(':');
  }

  function fieldHtml(action, f) {
    const v = action[f.k];
    const attrs = `data-field="${f.k}" data-kind="${f.kind}" title="${esc(f.label)}"`;
    if (f.kind === 'check')
      return `<label class="de-check"><input type="checkbox" ${attrs} ${v ? 'checked' : ''}>${esc(f.label)}</label>`;
    let control;
    if (f.kind === 'select' || f.kind === 'member') {
      const opts = f.kind === 'member' ? memberOptions(action.groupId) : f.options();
      control = `<select ${attrs}>${opts.map(o =>
        `<option value="${esc(o.value)}" ${o.value === v ? 'selected' : ''}>${esc(o.label)}</option>`).join('')}</select>`;
    } else if (f.kind === 'textarea') {
      control = `<textarea ${attrs}>${esc(v)}</textarea>`;
    } else if (f.kind === 'number') {
      control = `<input type="number" ${attrs} min="${f.min ?? 0}" max="${f.max ?? ''}" step="10" value="${esc(v)}">`;
    } else {
      control = `<input type="text" ${attrs} value="${esc(v)}" autocomplete="off">`;
    }
    return `<label class="${f.wide ? 'de-wide' : ''}">${esc(f.label)}${control}</label>`;
  }

  function renderSegments() {
    $('deSegList').innerHTML = script.segments.map((s, i) => `
      <div class="de-seg ${s.id === selSegId ? 'sel' : ''}" data-seg="${s.id}"
        title="点这张卡，右边就编辑这一段">
        <div class="de-seg-top">
          <span class="de-seg-num" aria-hidden="true">${i + 1}</span>
          <input class="de-seg-name" data-seg-name="${s.id}" value="${esc(s.name)}"
            aria-label="分段名" autocomplete="off" title="段名，点这里改名">
        </div>
        <div class="de-seg-meta">
          <span>${s.actions.length} 个动作</span><span>${fmtEst(estimate(s))}</span>
          ${s.id === selSegId ? '<span class="de-seg-now">正在编辑</span>' : ''}
        </div>
        <div class="de-ops">
          <button type="button" data-seg-op="up" data-id="${s.id}" title="把这一段往上挪">↑ 上移</button>
          <button type="button" data-seg-op="down" data-id="${s.id}" title="把这一段往下挪">↓ 下移</button>
          <button type="button" data-seg-op="copy" data-id="${s.id}" title="复制这一段，连动作一起复制">复制</button>
          <button type="button" data-seg-op="del" data-id="${s.id}" class="de-danger" title="删掉这一段（会先问你）">删除</button>
        </div>
      </div>`).join('');
    updateSteps();
  }

  function delayHtml(a) {
    return `<div class="de-delay de-wide">
      <span class="de-delay-label">等多久再做</span>
      <span class="de-chips">${DELAY_CHIPS.map(ms => `
        <button type="button" data-delay-chip="${ms}" data-id="${a.id}"
          class="${(a.delay || 0) === ms ? 'sel' : ''}"
          title="做这个动作前先等${ms ? fmtSec(ms) : '0秒，马上做'}">${ms ? fmtSec(ms) : '马上'}</button>`).join('')}
      </span>
      <label class="de-delay-custom">自定义
        <input type="number" data-field="delay" data-kind="number" min="0" max="600000"
          step="100" value="${a.delay || 0}" title="自己填毫秒数，1000毫秒=1秒"> 毫秒
      </label>
    </div>`;
  }
  function renderActions() {
    const seg = selSeg();
    $('deActionTitle').innerHTML =
      `动作顺序 <small>「${esc(seg.name)}」· ${seg.actions.length} 个 · ${fmtEst(estimate(seg))}，从上往下演</small>`;
    $('deActionList').innerHTML = seg.actions.length ? seg.actions.map((a, i) => `
      <div class="de-action cat-${TYPES[a.type].cat}" data-action="${a.id}">
        <div class="de-action-head">
          <span class="de-act-num" aria-hidden="true">${i + 1}</span>
          <div class="de-act-main">
            <div class="de-summary">${esc(actionSummary(a))}</div>
            <div class="de-act-sub">
              <span class="de-cat-tag">${CAT_LABEL[TYPES[a.type].cat]}</span>
              <label class="de-type-change">换成
                <select data-type-change="${a.id}" title="把这个动作换成另一种（内容会重置）">
                  ${Object.entries(TYPES).map(([v, t]) =>
                    `<option value="${v}" ${v === a.type ? 'selected' : ''}>${esc(t.label)}</option>`).join('')}
                </select>
              </label>
            </div>
          </div>
          <div class="de-ops">
            <button type="button" data-act-op="up" data-id="${a.id}" title="把这个动作往上挪，早一点演">↑</button>
            <button type="button" data-act-op="down" data-id="${a.id}" title="把这个动作往下挪，晚一点演">↓</button>
            <button type="button" data-act-op="copy" data-id="${a.id}" title="复制这个动作">复制</button>
            <button type="button" data-act-op="del" data-id="${a.id}" class="de-danger" title="删掉这个动作（会先问你）">删除</button>
          </div>
        </div>
        <div class="de-fields">
          ${delayHtml(a)}
          ${TYPES[a.type].fields.map(f => fieldHtml(a, f)).join('')}
        </div>
      </div>`).join('')
      : `<div class="de-empty-card">
           <div class="de-empty-paw" aria-hidden="true"></div>
           <b>这一段还是空的</b>
           <span>点右边按钮加第一个动作</span>
           <small>比如先点「打开私聊」，再点「私聊来消息」。</small>
         </div>`;
    updateSteps();
  }
  function renderAddGrid() {
    $('deAddGrid').innerHTML = ACTION_GROUPS.map(g => `
      <div class="de-add-group">
        <p>${g.name}</p>
        <div class="de-add-btns">${g.types.map(t => `
          <button type="button" class="de-add-btn cat-${TYPES[t].cat}" data-add-type="${t}"
            title="加一个「${esc(TYPES[t].label)}」到本段末尾">＋ ${esc(TYPES[t].label)}</button>`).join('')}
        </div>
      </div>`).join('');
  }
  const renderAll = () => { renderSegments(); renderActions(); };

  const deepCopyNewIds = seg => {
    const copy = structuredClone(seg);
    copy.id = uid('seg');
    copy.actions.forEach(a => { a.id = uid('a'); });
    return copy;
  };
  const move = (arr, i, dir) => {
    const j = i + dir;
    if (j < 0 || j >= arr.length) return false;
    [arr[i], arr[j]] = [arr[j], arr[i]];
    return true;
  };

  // ---- 分段列事件 ----
  $('deSegList').addEventListener('click', e => {
    if (rec) { setMsg('录制中不能切段/改分段，先停止录制。', true); return; }
    const opBtn = e.target.closest('[data-seg-op]');
    const card = e.target.closest('[data-seg]');
    if (opBtn) {
      const i = script.segments.findIndex(s => s.id === opBtn.dataset.id);
      if (i < 0) return;
      const op = opBtn.dataset.segOp;
      if (op === 'up') move(script.segments, i, -1);
      else if (op === 'down') move(script.segments, i, 1);
      else if (op === 'copy') {
        const copy = deepCopyNewIds(script.segments[i]);
        copy.name += '（副本）';
        script.segments.splice(i + 1, 0, copy);
        selSegId = copy.id;
      } else if (op === 'del') {
        if (!confirm(`删掉分段「${script.segments[i].name}」吗？里面的 ` +
            `${script.segments[i].actions.length} 个动作也会一起删掉。`)) return;
        script.segments.splice(i, 1);
        if (!script.segments.length) script.segments.push(newSegment('分段1'));
        if (!script.segments.some(s => s.id === selSegId))
          selSegId = script.segments[Math.min(i, script.segments.length - 1)].id;
      }
      saveScript(); renderAll();
      return;
    }
    if (card && !e.target.closest('input')) {
      selSegId = card.dataset.seg;
      renderAll();
    }
  });
  $('deSegList').addEventListener('input', e => {
    const input = e.target.closest('[data-seg-name]');
    if (!input) return;
    const seg = script.segments.find(s => s.id === input.dataset.segName);
    if (!seg) return;
    selSegId = seg.id;
    seg.name = input.value;
    saveScript();
    $('deActionTitle').textContent = `动作（${seg.name}）`;
    document.querySelectorAll('.de-seg').forEach(el =>
      el.classList.toggle('sel', el.dataset.seg === selSegId));
  });
  $('deAddSeg').addEventListener('click', () => {
    if (rec) return;
    const seg = newSegment(`分段${script.segments.length + 1}`);
    script.segments.push(seg);
    selSegId = seg.id;
    saveScript(); renderAll();
    const nameInput = document.querySelector(`[data-seg-name="${seg.id}"]`);
    nameInput?.focus(); nameInput?.select();
    setMsg('新分段建好了，改个名字，再点右边大按钮加动作。');
  });

  // ---- 动作列事件 ----
  $('deAddGrid').addEventListener('click', e => {
    if (rec) return;
    const btn = e.target.closest('[data-add-type]');
    if (!btn || !TYPES[btn.dataset.addType]) return;
    const action = newAction(btn.dataset.addType);
    selSeg().actions.push(action);
    saveScript(); renderAll();
    setMsg(`已加「${TYPES[action.type].label}」到「${selSeg().name}」末尾，` +
      '在卡片里改细节就行。');
    const card = document.querySelector(`[data-action="${action.id}"]`);
    card?.scrollIntoView({behavior: 'smooth', block: 'nearest'});
    card?.querySelector('[data-field]')?.focus({preventScroll: true});
  });
  $('deActionList').addEventListener('click', e => {
    if (rec) return;
    const chip = e.target.closest('[data-delay-chip]');
    if (chip) {
      const action = selSeg().actions.find(a => a.id === chip.dataset.id);
      if (!action) return;
      action.delay = clampNum(chip.dataset.delayChip, 0, 600000, 0);
      saveScript(); renderActions(); renderSegments();
      return;
    }
    const opBtn = e.target.closest('[data-act-op]');
    if (!opBtn) return;
    const seg = selSeg();
    const i = seg.actions.findIndex(a => a.id === opBtn.dataset.id);
    if (i < 0) return;
    const op = opBtn.dataset.actOp;
    if (op === 'up') move(seg.actions, i, -1);
    else if (op === 'down') move(seg.actions, i, 1);
    else if (op === 'copy') {
      const copy = structuredClone(seg.actions[i]);
      copy.id = uid('a');
      seg.actions.splice(i + 1, 0, copy);
    } else if (op === 'del') {
      if (!confirm(`删掉这个动作吗？\n「${actionSummary(seg.actions[i])}」`)) return;
      seg.actions.splice(i, 1);
    }
    saveScript(); renderAll();
  });
  $('deActionList').addEventListener('change', e => {
    const sel = e.target.closest('[data-type-change]');
    if (!sel || rec) return;
    const seg = selSeg();
    const i = seg.actions.findIndex(a => a.id === sel.dataset.typeChange);
    if (i < 0 || !TYPES[sel.value] || seg.actions[i].type === sel.value) return;
    const old = seg.actions[i];
    seg.actions[i] = {...newAction(sel.value), id: old.id, delay: old.delay || 0};
    saveScript(); renderAll();
    setMsg(`已换成「${TYPES[sel.value].label}」，延迟保留，内容按新动作填。`);
  });
  $('deActionList').addEventListener('input', e => {
    const input = e.target.closest('[data-field]');
    const card = e.target.closest('[data-action]');
    if (!input || !card) return;
    const action = selSeg().actions.find(a => a.id === card.dataset.action);
    if (!action) return;
    const k = input.dataset.field, kind = input.dataset.kind;
    if (kind === 'check') action[k] = input.checked;
    else if (kind === 'number') {
      const spec = TYPES[action.type].fields.find(f => f.k === k);
      action[k] = clampNum(input.value, spec?.min ?? 0,
        spec?.max ?? (k === 'delay' ? 600000 : 999999), 0);
    } else action[k] = input.value;
    // 换群后成员身份下拉要跟着换
    if (action.type === 'qq_group_in' && k === 'groupId') {
      if (!memberOptions(action.groupId).some(m => m.value === action.memberId))
        action.memberId = memberOptions(action.groupId)[0]?.value || '';
      saveScript(); renderActions(); renderSegments();
      return;
    }
    saveScript(); renderSegments(); // 估时/动作数即时更新，不重渲染动作列免丢焦点
    const summaryEl = card.querySelector('.de-summary');
    if (summaryEl) summaryEl.textContent = actionSummary(action);
    if (k === 'delay') card.querySelectorAll('[data-delay-chip]').forEach(chip =>
      chip.classList.toggle('sel', Number(chip.dataset.delayChip) === action.delay));
  });

  // ---- 顶部工具栏 ----
  $('deEpisode').value = script.episode;
  $('deEpisode').addEventListener('input', e => {
    script.episode = e.target.value;
    saveScript();
  });
  $('deExport').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(script, null, 2)],
      {type: 'application/json'});
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = (script.episode || '导演剧本').replace(/[\\/:*?"<>|]/g, '_') + '.json';
    a.click();
    $('deFileMenu')?.removeAttribute('open');
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    setMsg('已导出 JSON，文件名就是集名。');
  });
  $('deImportFile').addEventListener('change', e => {
    const file = e.target.files[0];
    e.target.value = '';
    $('deFileMenu')?.removeAttribute('open');
    if (!file) return;
    file.text().then(text => {
      let parsed;
      try { parsed = JSON.parse(text); }
      catch { setMsg('导入失败：文件不是合法 JSON，当前剧本没动。', true); return; }
      try {
        const {script: imported, skipped} = normalize(parsed);
        script = imported;
        selSegId = script.segments[0].id;
        $('deEpisode').value = script.episode;
        saveScript(); renderAll();
        setMsg(`已导入「${script.episode}」${script.segments.length}段` +
          (skipped ? `，跳过${skipped}个未知动作。` : '。'));
      } catch (err) {
        setMsg('导入失败：' + err.message + '，当前剧本没动。', true);
      }
    }).catch(() => setMsg('导入失败：文件读不出来，当前剧本没动。', true));
  });

  // 返回本次播放 nonce（录制靠它认领 xp-director-state），失败返回 null
  function dispatchPlay(actions, label) {
    if (!actions.length) {
      setMsg(label + '没有动作，先加几个动作再播。', true);
      return null;
    }
    const nonce = uid('play');
    try {
      localStorage.setItem(PLAY_KEY, JSON.stringify({
        nonce, at: Date.now(), episode: script.episode,
        actions: structuredClone(actions),
      }));
    } catch { setMsg('下发失败：localStorage 写不进去。', true); return null; }
    setMsg(`已下发${label}（${actions.length}个动作），XP 页同浏览器同站点就会开始播。`);
    return nonce;
  }
  function dispatchStop() {
    try {
      localStorage.setItem(STOP_KEY,
        JSON.stringify({nonce: uid('stop'), at: Date.now()}));
    } catch {}
  }
  $('dePreview').addEventListener('click', () =>
    dispatchPlay(selSeg().actions, `本段「${selSeg().name}」`));
  $('dePlayAll').addEventListener('click', () =>
    dispatchPlay(script.segments.flatMap(s => s.actions), '整集'));
  $('deStop').addEventListener('click', () => {
    dispatchStop();
    setMsg(rec ? '已下发停止播放，录制会随之收尾。' : '已下发停止。');
  });

  // ---- 一键录制：选 XP 标签页 -> 3 秒倒计时 -> MediaRecorder 与播放同时起
  // -> xp-director-state 认领 nonce 播完/停止后多录 1.5 秒尾巴自动停 ->
  // 生成 webm 自动下载 + 留下载链接。取消选屏不播放；无音频轨提示后继续。
  const fmtClock = sec => [Math.floor(sec / 60), Math.floor(sec % 60)]
    .map(n => String(n).padStart(2, '0')).join(':');
  const fmtSize = b => b >= 1048576 ? (b / 1048576).toFixed(2) + ' MB'
    : Math.max(1, Math.round(b / 1024)) + ' KB';
  const sanitizeName = s => String(s || '').replace(/[\\/:*?"<>|\s]+/g, '_') || '未命名';
  const stamp = d => [d.getFullYear(), d.getMonth() + 1, d.getDate()]
      .map((n, i) => i ? String(n).padStart(2, '0') : n).join('') + '-' +
    [d.getHours(), d.getMinutes(), d.getSeconds()]
      .map(n => String(n).padStart(2, '0')).join('');

  function setRecUi() {
    const busy = !!rec;
    $('directorEditor').classList.toggle('de-recording', busy);
    for (const id of ['deRecSeg', 'deRecAll', 'dePreview', 'dePlayAll', 'deExport'])
      $(id).disabled = busy;
    $('deEpisode').disabled = busy;
    $('deImportFile').disabled = busy;
    document.querySelector('.de-file-btn').style.pointerEvents = busy ? 'none' : '';
    document.querySelector('.de-file-btn').style.opacity = busy ? '.45' : '';
    const fileMenu = $('deFileMenu');
    if (fileMenu) {
      fileMenu.classList.toggle('de-locked', busy);
      if (busy) fileMenu.removeAttribute('open');
    }
    const stopBtn = $('deRecStop');
    stopBtn.hidden = !rec || rec.phase === 'picking';
    stopBtn.textContent = rec?.phase === 'countdown' ? '■ 取消录制' : '■ 停止录制';
    stopBtn.disabled = rec?.phase === 'stopping';
    $('deStop').disabled = rec?.phase === 'countdown' || rec?.phase === 'picking';
    if (!rec) $('deRecState').textContent = '';
  }
  function setRecState(text, dot = false) {
    $('deRecState').innerHTML =
      (dot ? '<span class="de-rec-dot"></span>' : '') + esc(text);
  }
  function clearRecTimers(r) {
    for (const k of ['countdownTimer', 'watchTimer', 'finishTimer'])
      if (r[k]) { clearInterval(r[k]); clearTimeout(r[k]); r[k] = null; }
  }
  function stopStreamTracks(r) {
    r.stream?.getTracks().forEach(t => { try { t.stop(); } catch {} });
  }
  // 选屏/倒计时阶段放弃：没开始播也没开始录，直接收摊
  function abortRec(msg, isErr = false) {
    if (!rec) return;
    const r = rec;
    rec = null;
    clearRecTimers(r);
    $('deCountdown').hidden = true;
    stopStreamTracks(r);
    setRecUi();
    setMsg(msg, isErr);
  }
  function finishRecording() {
    if (!rec || rec.phase === 'stopping') return;
    rec.phase = 'stopping';
    clearRecTimers(rec);
    setRecState('收尾生成录像…');
    setRecUi();
    if (rec.recorder && rec.recorder.state !== 'inactive') {
      try { rec.recorder.stop(); return; } catch {}
    }
    finalizeRecording();
  }
  function scheduleFinish(delayMs) {
    if (!rec || rec.finishTimer || rec.phase !== 'recording') return;
    if (delayMs > 0) setRecState('播放结束，多录 1.5 秒尾巴…', true);
    rec.finishTimer = setTimeout(() => { rec.finishTimer = null; finishRecording(); },
      delayMs);
  }
  function finalizeRecording() {
    const r = rec;
    if (!r) return;
    rec = null;
    clearRecTimers(r);
    $('deCountdown').hidden = true;
    const mime = r.recorder?.mimeType || 'video/webm';
    const blob = new Blob(r.chunks, {type: mime});
    const durationSec = r.startedAt ? (Date.now() - r.startedAt) / 1000 : 0;
    stopStreamTracks(r);
    setRecUi();
    if (!blob.size) {
      setMsg('录制失败：没录到画面数据（大小 0），确认选的是 XP 标签页再试。', true);
      return;
    }
    const ext = mime.includes('mp4') ? 'mp4' : 'webm';
    const filename = `${sanitizeName(script.episode)}-${sanitizeName(r.fileLabel)}-` +
      `${stamp(new Date())}.${ext}`;
    if (lastRecUrl) URL.revokeObjectURL(lastRecUrl);
    lastRecUrl = URL.createObjectURL(blob);
    const result = $('deRecResult');
    result.hidden = false;
    result.innerHTML = `🎬 录好了：<a id="deRecDownload" href="${lastRecUrl}" ` +
      `download="${esc(filename)}">⬇ ${esc(filename)}</a> · ${fmtSize(blob.size)} · ` +
      `时长 ${durationSec.toFixed(1)} 秒 · ${r.hasAudio ? '有音频' : '无音频'}` +
      (r.endNote ? ` · ${esc(r.endNote)}` : '') +
      '<br>已自动开始下载；没下下来的话点上面文件名手动下。';
    document.getElementById('deRecDownload').click();
    setMsg(`录制完成 ${filename}（${fmtSize(blob.size)}，${durationSec.toFixed(1)} 秒` +
      `${r.hasAudio ? '' : '，无音频'}），已自动下载。` +
      (r.endNote ? r.endNote : ''));
  }
  function watchRecording() {
    const r = rec;
    if (!r || r.phase !== 'recording') return;
    const now = Date.now();
    if (!r.finishTimer)
      setRecState(`录制中 ${fmtClock((now - r.startedAt) / 1000)} · ${r.label}` +
        (r.hasAudio ? '' : ' · 无音频（没勾分享标签页音频）'), true);
    let st = null;
    try { st = JSON.parse(localStorage.getItem(STATE_KEY) || 'null'); } catch {}
    if (st?.nonce === r.playNonce) {
      if (st.status === 'playing') r.sawPlaying = true;
      else if (st.status === 'done' || st.status === 'stopped') {
        if (st.status === 'stopped') r.endNote = '播放被停止，录像提前收尾。';
        scheduleFinish(1500);
        return;
      }
    } else if (st?.status === 'stopped' && r.sawPlaying && (st.at || 0) >= r.playAt) {
      r.endNote = '播放被停止，录像提前收尾。';
      scheduleFinish(1500);
      return;
    }
    if (!r.sawPlaying && now - r.playAt > 15000) {
      r.endNote = 'XP 页 15 秒没响应（确认同浏览器同站点开着 XP 中文版），已停录。';
      scheduleFinish(0);
    } else if (now - r.startedAt > r.maxMs) {
      r.endNote = '录制超时自动停录。';
      dispatchStop();
      scheduleFinish(0);
    }
  }
  function pickMime() {
    if (typeof MediaRecorder === 'undefined') return '';
    return ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus',
      'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm']
      .find(m => { try { return MediaRecorder.isTypeSupported(m); } catch { return false; } }) || '';
  }
  async function startRecord(scope) {
    if (rec) { setMsg('正在录制，先停止当前录制。', true); return; }
    const seg = selSeg();
    const actions = scope === 'all'
      ? script.segments.flatMap(s => s.actions) : seg.actions;
    const label = scope === 'all' ? '整集' : `本段「${seg.name}」`;
    if (!actions.length) {
      setMsg(label + '没有动作，先加几个动作再录。', true);
      return;
    }
    if (!navigator.mediaDevices?.getDisplayMedia ||
        typeof MediaRecorder === 'undefined') {
      setMsg('当前浏览器不支持录屏（iPhone Safari 不能这样录）。' +
        '请用电脑 Chrome 打开导演台和 XP 两个标签页再录' +
        (window.isSecureContext ? '。' : '，且要在 https 或 localhost 下打开。'), true);
      return;
    }
    const estMs = scope === 'all'
      ? script.segments.reduce((sum, s) => sum + estimate(s), 0) : estimate(seg);
    rec = {phase: 'picking', scope, label,
      fileLabel: scope === 'all' ? '整集' : seg.name,
      actions: structuredClone(actions), chunks: [], hasAudio: false,
      sawPlaying: false, endNote: '', maxMs: Math.max(60000, estMs + 180000)};
    const r = rec;
    setRecUi();
    setRecState('等待选屏：选 XP 桌面标签页，勾「分享标签页音频」…');
    setMsg('在弹窗里选 XP 桌面那个标签页，并勾选「分享标签页音频」才有消息音/键盘音。');
    let stream;
    try {
      try {
        stream = await navigator.mediaDevices.getDisplayMedia({
          video: {displaySurface: 'browser', width: {ideal: 1024},
            height: {ideal: 768}, frameRate: {ideal: 30, max: 30}},
          audio: {suppressLocalAudioPlayback: false},
          preferCurrentTab: false, selfBrowserSurface: 'exclude',
        });
      } catch (err) {
        if (!['OverconstrainedError', 'TypeError', 'NotSupportedError']
            .includes(err?.name)) throw err;
        stream = await navigator.mediaDevices.getDisplayMedia(
          {video: true, audio: true});
      }
    } catch (err) {
      rec = null;
      setRecUi();
      setMsg(['NotAllowedError', 'AbortError'].includes(err?.name)
        ? '已取消选屏，未播放、未录制。'
        : `选屏失败（${err?.name || err}），未播放、未录制。`, true);
      return;
    }
    if (rec !== r) { stream.getTracks().forEach(t => t.stop()); return; }
    r.stream = stream;
    r.hasAudio = stream.getAudioTracks().length > 0;
    const videoTrack = stream.getVideoTracks()[0];
    if (!videoTrack) { abortRec('选到的分享没有画面轨，未播放、未录制。', true); return; }
    videoTrack.addEventListener('ended', () => {
      if (rec !== r) return;
      if (r.phase === 'recording') {
        r.endNote = '分享被结束，录像提前收尾。';
        dispatchStop();
        scheduleFinish(0);
      } else abortRec('分享已结束，未播放、未录制。', true);
    });
    // 3 秒倒计时（时间戳驱动，切到 XP 标签页后后台计时也不漂）
    r.phase = 'countdown';
    setRecUi();
    setRecState(r.hasAudio ? '倒计时中，快切到 XP 标签页…'
      : '倒计时中（无音频轨，这次录出来没声音），快切到 XP 标签页…');
    if (!r.hasAudio)
      setMsg('没分享到标签页音频，这次录出来没声音，画面继续录。' +
        '想要声音下次选屏时勾「分享标签页音频」。', true);
    $('deCountdown').hidden = false;
    const endAt = Date.now() + 3000;
    await new Promise(resolve => {
      const tick = () => {
        if (rec !== r) { resolve(); return; }
        const left = endAt - Date.now();
        if (left <= 0) { resolve(); return; }
        $('deCountdownNum').textContent = String(Math.ceil(left / 1000));
        r.countdownTimer = setTimeout(tick, 100);
      };
      tick();
    });
    $('deCountdown').hidden = true;
    if (rec !== r) return; // 倒计时被取消，abortRec 已收摊
    // 先起录像机再下发播放，第一帧动作不会漏
    try {
      const mimeType = pickMime();
      r.recorder = new MediaRecorder(stream, {
        ...(mimeType ? {mimeType} : {}),
        videoBitsPerSecond: 8000000, audioBitsPerSecond: 128000,
      });
    } catch (err) {
      abortRec(`录像机启动失败（${err?.name || err}），未播放。`, true);
      return;
    }
    r.recorder.ondataavailable = e => { if (e.data?.size) r.chunks.push(e.data); };
    r.recorder.onerror = () => {
      if (rec !== r) return;
      r.endNote = '录像机出错，提前收尾。';
      scheduleFinish(0);
    };
    r.recorder.onstop = () => { if (rec === r) finalizeRecording(); };
    r.phase = 'recording';
    r.startedAt = Date.now();
    try { r.recorder.start(250); }
    catch (err) { abortRec(`录像机启动失败（${err?.name || err}），未播放。`, true); return; }
    setRecUi();
    r.playAt = Date.now();
    r.playNonce = dispatchPlay(r.actions, label);
    if (!r.playNonce) {
      r.endNote = '播放下发失败，录像提前收尾。';
      scheduleFinish(0);
      return;
    }
    setRecState(`录制中 00:00 · ${label}` + (r.hasAudio ? '' : ' · 无音频'), true);
    r.watchTimer = setInterval(watchRecording, 250);
  }
  $('deRecSeg').addEventListener('click', () => startRecord('seg'));
  $('deRecAll').addEventListener('click', () => startRecord('all'));
  const cancelOrStopRec = () => {
    if (!rec) return;
    if (rec.phase === 'countdown') abortRec('已取消倒计时，未播放、未录制。');
    else if (rec.phase === 'recording') {
      rec.endNote = '手动停止录制。';
      dispatchStop();
      scheduleFinish(300);
    }
  };
  $('deRecStop').addEventListener('click', cancelOrStopRec);
  $('deCountdownCancel').addEventListener('click', cancelOrStopRec);
  window.addEventListener('beforeunload', e => {
    if (rec && rec.phase !== 'picking') { e.preventDefault(); e.returnValue = ''; }
  });

  // 播放状态：storage 事件 + 1 秒轮询（同窗时 storage 不触发）
  function renderPlayState() {
    let st = null;
    try { st = JSON.parse(localStorage.getItem(STATE_KEY) || 'null'); } catch {}
    const el = $('dePlayState');
    if (!st) { el.textContent = '未播放'; return; }
    el.textContent = st.status === 'playing'
      ? `播放中 ${st.index || 0}/${st.total || 0}`
      : st.status === 'done' ? '播放完成' : '已停止';
  }
  window.addEventListener('storage', e => {
    if (e.key === STATE_KEY) renderPlayState();
  });
  setInterval(renderPlayState, 1000);

  // 剧本文件小菜单：点外面或按 Esc 收起，免得盖住粘性条按钮
  document.addEventListener('click', e => {
    const menu = $('deFileMenu');
    if (menu?.open && !menu.contains(e.target)) menu.removeAttribute('open');
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') $('deFileMenu')?.removeAttribute('open');
  });
  renderAddGrid();
  document.querySelectorAll('main button:not([title])').forEach(btn => {
    const t = btn.textContent.trim().replace(/\s+/g, ' ');
    if (t) btn.title = t;
  });
  renderAll();
  renderPlayState();
  saveScript();
  // 供 headless 验证读模型（不影响正常使用）
  window.__directorEditor = {get script() { return script; }, normalize, TYPES,
    ACTION_GROUPS, actionSummary,
    get recPhase() { return rec?.phase || null; }};
})();
