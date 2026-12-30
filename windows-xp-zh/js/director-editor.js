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
    wait: {label: '等一等', cat: 'wait', short: '等待', desc: '停一会儿再演下一步', defaults: {ms: 1000},
      fields: [{k: 'ms', label: '等多久（毫秒）', kind: 'number', min: 0, max: 600000}]},
    qq_in: {label: '私聊来消息', cat: 'msg', short: '私聊消息', desc: '好友私聊发来一条消息', defaults: {friendId: 'c12', text: '在吗？'},
      fields: [{k: 'friendId', label: '谁发', kind: 'select', options: friendOptions},
        {k: 'text', label: '说什么', kind: 'text', wide: true}]},
    qq_group_in: {label: '群来消息', cat: 'msg', short: '群消息',
      desc: '群里有人说话', defaults: {groupId: 'grp-anime', memberId: 'c1', text: '今晚补番的举手！'},
      fields: [{k: 'groupId', label: '哪个群', kind: 'select', options: groupOptions},
        {k: 'memberId', label: '谁发', kind: 'member'},
        {k: 'text', label: '说什么', kind: 'text', wide: true}]},
    status: {label: '好友变状态', cat: 'msg', short: '好友状态', desc: '好友上线/离开/离线', defaults: {friendId: 'c2', status: 'online'},
      fields: [{k: 'friendId', label: '谁', kind: 'select', options: friendOptions},
        {k: 'status', label: '变成什么状态', kind: 'select', options: () => [
          {value: 'online', label: '在线'}, {value: 'away', label: '离开'},
          {value: 'offline', label: '离线'}]}]},
    mail_in: {label: '来一封邮件', cat: 'msg', short: '邮件', desc: '收到一封新邮件', defaults: {from: '妈妈', subject: '记得吃晚饭', body: '冰箱里有菜，热一下再吃。'},
      fields: [{k: 'from', label: '谁寄的', kind: 'text'},
        {k: 'subject', label: '邮件标题', kind: 'text'},
        {k: 'body', label: '邮件内容', kind: 'textarea', wide: true}]},
    open_qq: {label: '打开私聊', cat: 'window', short: '打开私聊', desc: '打开和某人的私聊窗口', defaults: {friendId: 'c12'},
      fields: [{k: 'friendId', label: '打开谁的私聊', kind: 'select', options: friendOptions}]},
    open_group: {label: '打开群聊', cat: 'window', short: '打开群聊', desc: '打开某个群聊窗口', defaults: {groupId: 'grp-anime'},
      fields: [{k: 'groupId', label: '打开哪个群', kind: 'select', options: groupOptions}]},
    mouse_move: {label: '鼠标移动', cat: 'op', short: '鼠标移动', desc: '假鼠标慢慢移到某个位置', defaults: {x: 512, y: 384, duration: 700},
      fields: [{k: 'x', label: '横坐标 X（0-1024）', kind: 'number', min: 0, max: 1024},
        {k: 'y', label: '纵坐标 Y（0-768）', kind: 'number', min: 0, max: 768},
        {k: 'duration', label: '慢慢移多久（毫秒）', kind: 'number', min: 0, max: 10000}]},
    click: {label: '鼠标单击', cat: 'op', short: '单击', desc: '在某个位置点一下', defaults: {x: 512, y: 384},
      fields: [{k: 'x', label: '横坐标 X（0-1024）', kind: 'number', min: 0, max: 1024},
        {k: 'y', label: '纵坐标 Y（0-768）', kind: 'number', min: 0, max: 768}]},
    dblclick: {label: '鼠标双击', cat: 'op', short: '双击', desc: '在某个位置双击', defaults: {x: 512, y: 384},
      fields: [{k: 'x', label: '横坐标 X（0-1024）', kind: 'number', min: 0, max: 1024},
        {k: 'y', label: '纵坐标 Y（0-768）', kind: 'number', min: 0, max: 768}]},
    type_text: {label: '自动打字', cat: 'op', short: '打字',
      desc: '真键盘打字，可带输入法选词', defaults: {text: '好呀，你发我看看', speed: 'normal', typo: false, send: true},
      fields: [{k: 'text', label: '打什么字', kind: 'text', wide: true},
        {k: 'speed', label: '打字速度（真键盘+输入法选词）', kind: 'select', options: () => [
          {value: 'slow', label: '慢（犹豫）'}, {value: 'normal', label: '正常'},
          {value: 'fast', label: '快（熟练）'}, {value: 'panic', label: '慌张'}]},
        {k: 'typo', label: '偶尔打错退格重打', kind: 'check'},
        {k: 'send', label: '打完就发送', kind: 'check'}]},
    key: {label: '按一下键', cat: 'op', short: '按键', desc: '按一下回车或 Esc', defaults: {key: 'Enter'},
      fields: [{k: 'key', label: '按哪个键', kind: 'select', options: () => [
        {value: 'Enter', label: 'Enter 回车'}, {value: 'Escape', label: 'Esc'}]}]},
    custom: {label: '自定义动作', cat: 'op', short: '自定义',
      desc: '录制好的鼠标键盘操作回放',
      defaults: {name: '自定义动作', duration: 0, events: []},
      fields: [{k: 'name', label: '动作名', kind: 'text', wide: true}]},
    open_web: {label: '打开网页', cat: 'window', short: '开网页', desc: 'IE 打开某个网址',
      defaults: {url: 'www.baidu.com'},
      fields: [{k: 'url', label: '网址（不用写 http://）', kind: 'text', wide: true}]},
    open_app: {label: '打开程序', cat: 'window', short: '开程序', desc: '打开桌面程序',
      defaults: {app: 'ttplayer'},
      fields: [{k: 'app', label: '哪个程序', kind: 'select', options: () => [
        {value: 'ttplayer', label: '千千静听'}, {value: 'ie', label: 'Internet Explorer'},
        {value: 'q0', label: 'QQ2009'}]}]},
    tt_control: {label: '千千静听控制', cat: 'op', short: '音乐控制', desc: '播放/暂停/停止音乐',
      defaults: {act: 'play'},
      fields: [{k: 'act', label: '做什么', kind: 'select', options: () => [
        {value: 'play', label: '播放'}, {value: 'pause', label: '暂停'},
        {value: 'stop', label: '停止'}]}]},
    popup: {label: '系统弹窗', cat: 'wait', short: '弹窗', desc: '弹出 XP 系统提示框', defaults: {title: '提示', body: '系统检测到异常登录。'},
      fields: [{k: 'title', label: '弹窗标题', kind: 'text'},
        {k: 'body', label: '弹窗说什么', kind: 'textarea', wide: true}]},
  };

  // 添加动作大按钮网格分组：点一下插入到当前选中动作之后
  const ACTION_GROUPS = [
    {name: '消息类', types: ['qq_in', 'qq_group_in', 'mail_in', 'status']},
    {name: '窗口类', types: ['open_qq', 'open_group', 'open_web', 'open_app', 'popup']},
    {name: '操作类', types: ['mouse_move', 'click', 'dblclick', 'type_text', 'key', 'tt_control']},
    {name: '等待', types: ['wait']},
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
  // 自定义动作事件清洗：{t,k,x,y,b,dy,key,code,mod}，上限 8000 条
  const EVENT_KINDS = ['m', 'd', 'u', 'c', 'dc', 'ctx', 'w', 'kd', 'ku'];
  function sanitizeEvents(raw) {
    if (!Array.isArray(raw)) return [];
    return raw.slice(0, 8000).flatMap(e => {
      if (!e || !EVENT_KINDS.includes(e.k)) return [];
      const out = {t: clampNum(e.t, 0, 600000, 0), k: e.k};
      if (['m', 'd', 'u', 'c', 'dc', 'ctx', 'w'].includes(e.k)) {
        out.x = clampNum(e.x, 0, 1024, 0);
        out.y = clampNum(e.y, 0, 768, 0);
      }
      if (['d', 'u', 'c', 'dc', 'ctx'].includes(e.k)) out.b = clampNum(e.b, 0, 2, 0);
      if (e.k === 'w') out.dy = clampNum(e.dy, -5000, 5000, 0);
      if (e.k === 'kd' || e.k === 'ku') {
        out.key = String(e.key || '').slice(0, 24);
        out.code = String(e.code || '').slice(0, 32);
        out.mod = clampNum(e.mod, 0, 15, 0);
        if (!out.key) return [];
      }
      return [out];
    }).sort((a, b) => a.t - b.t);
  }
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
        if (a.type === 'custom') {
          out.name = String(out.name || '自定义动作').slice(0, 60);
          out.events = sanitizeEvents(a.events);
          out.duration = clampNum(a.duration, 0, 600000,
            out.events.at(-1)?.t || 0);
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
  let selActionId = script.segments[0].actions[0]?.id || null; // 右边时间顺序选中的一条，左栏改它的参数
  const selAction = () => selSeg().actions.find(a => a.id === selActionId) || null;
  const selSeg = () => script.segments.find(s => s.id === selSegId) || script.segments[0];
  let rec = null;        // 一键录制状态机（null=空闲），录制中锁编辑防误操作
  let lastRecUrl = null; // 上一份录像的 blob URL，新录像生成时 revoke 旧的

  const estAction = a => (a.delay || 0) +
    (a.type === 'wait' ? a.ms || 0 :
     a.type === 'mouse_move' ? a.duration || 0 :
     a.type === 'type_text' ? String(a.text || '').length *
       ({slow: 225, normal: 170, fast: 132, panic: 102}[a.speed] || 225) :
     a.type === 'custom' ? a.duration || 0 :
     a.type === 'click' || a.type === 'dblclick' ? 700 :
     a.type === 'open_web' || a.type === 'open_app' ? 900 : 0);
  const estimate = seg => seg.actions.reduce((sum, a) => sum + estAction(a), 0);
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
      case 'custom': return `自定义「${trunc(a.name) || '未命名'}」（${(a.events || []).length}个事件，${fmtEst(a.duration || 0)}）`;
      case 'open_web': return `IE 打开 ${trunc(a.url, 34) || '（还没填网址）'}`;
      case 'open_app': return '打开' + ({ttplayer: '千千静听', ie: 'Internet Explorer', q0: 'QQ2009'}[a.app] || a.app);
      case 'tt_control': return '千千静听' + ({play: '播放', pause: '暂停', stop: '停止'}[a.act] || a.act);
      case 'popup': return `弹出提示：${trunc(a.title) || '（无标题）'}`;
      default: return TYPES[a.type]?.label || a.type;
    }
  }
  // 参数校验（只提醒不阻止保存）：返回警告文字或 ''
  function actionWarn(a) {
    const empty = v => !String(v ?? '').trim();
    if (['qq_in', 'qq_group_in', 'type_text'].includes(a.type) && empty(a.text))
      return '还没填文字';
    if (a.type === 'mail_in' && empty(a.subject)) return '邮件还没标题';
    if (a.type === 'popup' && empty(a.body)) return '弹窗还没内容';
    if (a.type === 'open_web' && empty(a.url)) return '还没填网址';
    if (a.type === 'custom' && !(a.events || []).length) return '自定义动作是空的';
    if ('x' in a && (a.x < 0 || a.x > 1024 || a.y < 0 || a.y > 768))
      return '坐标超出 1024×768';
    return '';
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
    $('deSaveState').textContent = '● 已自动保存 ' +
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
  // 右边：动作时间顺序（一二三四五），点一条选中，左栏出它的参数
  function renderActions() {
    const seg = selSeg();
    if (!seg.actions.some(a => a.id === selActionId))
      selActionId = seg.actions[0]?.id || null;
    const selIdx = seg.actions.findIndex(a => a.id === selActionId);
    const fromSel = selIdx > 0
      ? ` · 从选中起${fmtEst(seg.actions.slice(selIdx).reduce((n, a) => n + estAction(a), 0))}` : '';
    $('deActionTitle').innerHTML =
      `动作顺序 <small>「${esc(seg.name)}」· ${seg.actions.length} 个 · 本段总时长${fmtEst(estimate(seg))}${fromSel}，从上往下演，点一条在左栏改参数，可拖拽排序</small>`;
    $('deActionList').innerHTML = seg.actions.length ? seg.actions.map((a, i) => `
      <div class="de-action cat-${TYPES[a.type].cat} ${a.id === selActionId ? 'sel' : ''} ${actionWarn(a) ? 'warn' : ''}"
        data-action="${a.id}" draggable="true" title="点这条在左栏改参数；按住拖拽可排序">
        <span class="de-drag-handle" aria-hidden="true" title="拖拽排序">⠿</span>
        <span class="de-act-num" aria-hidden="true">${i + 1}</span>
        <div class="de-act-main">
          <div class="de-summary">${esc(actionSummary(a))}</div>
          <div class="de-act-sub">
            <span class="de-cat-tag">${esc(TYPES[a.type].label)}</span>
            <span class="de-act-est">${fmtEst(estAction(a))}${a.delay ? `（含等${fmtSec(a.delay)}）` : ''}</span>
            ${a.id === selActionId ? '<span class="de-act-now">正在编辑</span>' : ''}
            ${actionWarn(a) ? `<span class="de-act-warn">⚠ ${esc(actionWarn(a))}</span>` : ''}
          </div>
        </div>
        <div class="de-ops">
          <button type="button" data-act-op="up" data-id="${a.id}" title="把这个动作往上挪，早一点演">↑</button>
          <button type="button" data-act-op="down" data-id="${a.id}" title="把这个动作往下挪，晚一点演">↓</button>
          <button type="button" data-act-op="playfrom" data-id="${a.id}" title="从这个动作开始预览（只播它和后面的）">▶ 从这播</button>
          <button type="button" data-act-op="copy" data-id="${a.id}" title="复制这个动作">复制</button>
          <button type="button" data-act-op="del" data-id="${a.id}" class="de-danger" title="删掉这个动作（会先问你）">删除</button>
        </div>
      </div>`).join('')
      : `<div class="de-empty-card">
           <div class="de-empty-paw" aria-hidden="true"></div>
           <b>这一段还是空的</b>
           <span>点左边按钮加第一个动作</span>
           <small>比如先点「打开私聊」，再点「私聊来消息」。</small>
         </div>`;
    updateSteps();
  }
  // 左栏：当前选中动作的参数编辑（类型可换、延迟档、字段）
  function renderInspector() {
    const a = selAction();
    const seg = selSeg();
    if (!a) {
      $('deInspector').innerHTML =
        '<div class="de-inspector-empty">还没有动作。先在上面「增加动作」里点一个，' +
        '加好后这里就能改它的参数。</div>';
      return;
    }
    const i = seg.actions.indexOf(a);
    $('deInspector').innerHTML = `
      <div class="de-inspector-head">
        <span class="de-act-num" aria-hidden="true">${i + 1}</span>
        <div class="de-act-main">
          <div class="de-summary">${esc(actionSummary(a))}</div>
          <label class="de-type-change">动作类型
            <select data-type-change="${a.id}" title="把这个动作换成另一种（内容会重置）">
              ${Object.entries(TYPES).filter(([v]) => v !== 'custom' || a.type === 'custom').map(([v, t]) =>
                `<option value="${v}" ${v === a.type ? 'selected' : ''}>${esc(t.label)}</option>`).join('')}
            </select>
          </label>
        </div>
      </div>
      ${actionWarn(a) ? `<div class="de-inspector-warn">⚠ ${esc(actionWarn(a))}（不影响保存，播之前记得补）</div>` : ''}
      ${a.type === 'custom' ? `<div class="de-inspector-warn" style="background:#eaf5ff;color:#35658c">⏺ 录制回放：${(a.events || []).length} 个事件 · ${fmtEst(a.duration || 0)}，事件数据随剧本 JSON 一起走。</div>` : ''}
      <div class="de-fields" data-action="${a.id}">
        ${delayHtml(a)}
        ${TYPES[a.type].fields.map(f => fieldHtml(a, f)).join('')}
        ${'x' in a && 'y' in a ? `<button type="button" class="de-pick-coord"
          data-pick-coord="${a.id}" title="在当前开着的 XP 界面上点位置取坐标；没开 XP 页时改用桌面预览">
          🎯 取坐标（在当前 XP 界面上点位置）</button>` : ''}
      </div>`;
  }
  function renderAddGrid() {
    $('deAddGrid').innerHTML = ACTION_GROUPS.map(g => `
      <div class="de-add-group">
        <p>${g.name}</p>
        <div class="de-add-btns">${g.types.map(t => `
          <button type="button" class="de-add-btn cat-${TYPES[t].cat}" data-add-type="${t}"
            title="${esc(TYPES[t].desc)}；插入到当前选中动作之后">＋ ${esc(TYPES[t].label)}</button>`).join('')}
        </div>
      </div>`).join('');
  }
  const renderAll = () => { renderSegments(); renderActions(); renderInspector(); };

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
        selActionId = copy.actions[0]?.id || null;
      } else if (op === 'del') {
        if (!confirm(`删掉分段「${script.segments[i].name}」吗？里面的 ` +
            `${script.segments[i].actions.length} 个动作也会一起删掉。`)) return;
        script.segments.splice(i, 1);
        if (!script.segments.length) script.segments.push(newSegment('分段1'));
        if (!script.segments.some(s => s.id === selSegId)) {
          selSegId = script.segments[Math.min(i, script.segments.length - 1)].id;
          selActionId = selSeg().actions[0]?.id || null;
        }
      }
      saveScript(); renderAll();
      return;
    }
    if (card && !e.target.closest('input')) {
      selSegId = card.dataset.seg;
      selActionId = selSeg().actions[0]?.id || null;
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
    renderActions();
    document.querySelectorAll('.de-seg').forEach(el =>
      el.classList.toggle('sel', el.dataset.seg === selSegId));
  });
  $('deAddSeg').addEventListener('click', () => {
    if (rec) return;
    const seg = newSegment(`分段${script.segments.length + 1}`);
    script.segments.push(seg);
    selSegId = seg.id;
    selActionId = null;
    saveScript(); renderAll();
    const nameInput = document.querySelector(`[data-seg-name="${seg.id}"]`);
    nameInput?.focus(); nameInput?.select();
    setMsg('新分段建好了，改个名字，再点左边大按钮加动作。');
  });

  // 新加的带坐标动作默认继承上一个动作的坐标，保持连贯（移到哪就在哪点）
  const inheritCoord = (action, seg, at) => {
    if (!('x' in action && 'y' in action)) return action;
    for (let i = Math.min(at, seg.actions.length) - 1; i >= 0; i--) {
      const prev = seg.actions[i];
      if (Number.isFinite(prev.x) && Number.isFinite(prev.y)) {
        action.x = prev.x; action.y = prev.y; break;
      }
    }
    return action;
  };
  // ---- 动作列事件 ----
  $('deAddGrid').addEventListener('click', e => {
    if (rec) return;
    const btn = e.target.closest('[data-add-type]');
    if (!btn || !TYPES[btn.dataset.addType]) return;
    const seg = selSeg();
    const at = seg.actions.findIndex(a => a.id === selActionId);
    const insertAt = at >= 0 ? at + 1 : seg.actions.length;
    const action = inheritCoord(newAction(btn.dataset.addType), seg, insertAt);
    seg.actions.splice(insertAt, 0, action);
    selActionId = action.id;
    saveScript(); renderAll();
    setMsg(`已把「${TYPES[action.type].label}」插到第 ${seg.actions.indexOf(action) + 1} 条，` +
      '在左栏「当前动作参数」里改细节就行。');
    document.querySelector(`#deActionList [data-action="${action.id}"]`)
      ?.scrollIntoView({behavior: 'smooth', block: 'nearest'});
    $('deInspector').querySelector('[data-field]')?.focus({preventScroll: true});
  });
  $('deActionList').addEventListener('click', e => {
    if (rec) return;
    const seg = selSeg();
    const opBtn = e.target.closest('[data-act-op]');
    if (!opBtn) {
      const row = e.target.closest('[data-action]');
      if (row && row.dataset.action !== selActionId) {
        selActionId = row.dataset.action;
        renderActions(); renderInspector();
      }
      return;
    }
    const i = seg.actions.findIndex(a => a.id === opBtn.dataset.id);
    if (i < 0) return;
    const op = opBtn.dataset.actOp;
    if (op === 'up') { move(seg.actions, i, -1); selActionId = opBtn.dataset.id; }
    else if (op === 'down') { move(seg.actions, i, 1); selActionId = opBtn.dataset.id; }
    else if (op === 'playfrom') {
      selActionId = opBtn.dataset.id;
      renderActions(); renderInspector();
      dispatchPlay(seg.actions.slice(i),
        `「${seg.name}」从第 ${i + 1} 条开始`);
      return;
    }
    else if (op === 'copy') {
      const copy = structuredClone(seg.actions[i]);
      copy.id = uid('a');
      seg.actions.splice(i + 1, 0, copy);
      selActionId = copy.id;
    } else if (op === 'del') {
      if (!confirm(`删掉这个动作吗？\n「${actionSummary(seg.actions[i])}」`)) return;
      seg.actions.splice(i, 1);
      if (selActionId === opBtn.dataset.id)
        selActionId = seg.actions[Math.min(i, seg.actions.length - 1)]?.id || null;
    }
    saveScript(); renderAll();
  });
  // 右边时间顺序拖拽排序（保留上移/下移按钮）
  let dragActionId = null;
  const clearDropMarks = () => document.querySelectorAll(
    '#deActionList .de-action').forEach(el =>
      el.classList.remove('drop-before', 'drop-after', 'dragging'));
  $('deActionList').addEventListener('dragstart', e => {
    const row = e.target.closest('[data-action]');
    if (!row || rec || e.target.closest('button')) { e.preventDefault(); return; }
    dragActionId = row.dataset.action;
    e.dataTransfer.effectAllowed = 'move';
    try { e.dataTransfer.setData('text/plain', dragActionId); } catch {}
    row.classList.add('dragging');
  });
  $('deActionList').addEventListener('dragover', e => {
    if (!dragActionId) return;
    const row = e.target.closest('[data-action]');
    if (!row) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    const r = row.getBoundingClientRect();
    const after = e.clientY > r.top + r.height / 2;
    document.querySelectorAll('#deActionList .de-action').forEach(el => {
      el.classList.toggle('drop-before', el === row && !after);
      el.classList.toggle('drop-after', el === row && after);
    });
  });
  $('deActionList').addEventListener('drop', e => {
    if (!dragActionId) return;
    e.preventDefault();
    const row = e.target.closest('[data-action]');
    const seg = selSeg();
    const from = seg.actions.findIndex(a => a.id === dragActionId);
    if (row && from >= 0) {
      const r = row.getBoundingClientRect();
      const after = e.clientY > r.top + r.height / 2;
      let to = seg.actions.findIndex(a => a.id === row.dataset.action) + (after ? 1 : 0);
      const [moved] = seg.actions.splice(from, 1);
      if (to > from) to--;
      seg.actions.splice(to, 0, moved);
      selActionId = moved.id;
      saveScript(); renderAll();
      setMsg(`已把「${actionSummary(moved)}」拖到第 ${to + 1} 条。`);
    }
    dragActionId = null; clearDropMarks();
  });
  $('deActionList').addEventListener('dragend', () => {
    dragActionId = null; clearDropMarks();
  });

  // 键盘快捷键：↑/↓ 选动作、Delete 删除、Ctrl/Cmd+D 复制、
  // Ctrl/Cmd+S 保存、Ctrl/Cmd+Enter 预览本段（输入框聚焦时只放行保存）
  document.addEventListener('keydown', e => {
    if (rec) return;
    const mod = e.ctrlKey || e.metaKey;
    const key = e.key.toLowerCase();
    if (mod && key === 's') {
      e.preventDefault(); saveScript(); setMsg('已保存（Ctrl+S）。'); return;
    }
    const t = e.target;
    if (t.closest?.('input, textarea, select, [contenteditable]')) return;
    if (!$('directorEditor').contains(t) && t !== document.body) return;
    const seg = selSeg();
    const i = seg.actions.findIndex(a => a.id === selActionId);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      if (!seg.actions.length) return;
      e.preventDefault();
      const j = Math.min(seg.actions.length - 1,
        Math.max(0, (i < 0 ? 0 : i) + (e.key === 'ArrowDown' ? 1 : -1)));
      selActionId = seg.actions[j].id;
      renderActions(); renderInspector();
      document.querySelector(`#deActionList [data-action="${selActionId}"]`)
        ?.scrollIntoView({block: 'nearest'});
    } else if ((e.key === 'Delete' || e.key === 'Backspace') && i >= 0) {
      e.preventDefault();
      if (!confirm(`删掉这个动作吗？\n「${actionSummary(seg.actions[i])}」`)) return;
      seg.actions.splice(i, 1);
      selActionId = seg.actions[Math.min(i, seg.actions.length - 1)]?.id || null;
      saveScript(); renderAll();
    } else if (mod && key === 'd' && i >= 0) {
      e.preventDefault();
      const copy = structuredClone(seg.actions[i]);
      copy.id = uid('a');
      seg.actions.splice(i + 1, 0, copy);
      selActionId = copy.id;
      saveScript(); renderAll();
    } else if (mod && e.key === 'Enter') {
      e.preventDefault();
      dispatchPlay(seg.actions, `本段「${seg.name}」`);
    }
  });

  // 左栏参数区：延迟档按钮
  $('deInspector').addEventListener('click', e => {
    if (rec) return;
    const chip = e.target.closest('[data-delay-chip]');
    if (!chip) return;
    const action = selSeg().actions.find(a => a.id === chip.dataset.id);
    if (!action) return;
    action.delay = clampNum(chip.dataset.delayChip, 0, 600000, 0);
    saveScript(); renderActions(); renderSegments(); renderInspector();
  });
  $('deInspector').addEventListener('change', e => {
    const sel = e.target.closest('[data-type-change]');
    if (!sel || rec) return;
    const seg = selSeg();
    const i = seg.actions.findIndex(a => a.id === sel.dataset.typeChange);
    if (i < 0 || !TYPES[sel.value] || seg.actions[i].type === sel.value) return;
    const old = seg.actions[i];
    seg.actions[i] = inheritCoord({...newAction(sel.value), id: old.id, delay: old.delay || 0}, seg, i + 1);
    saveScript(); renderAll();
    setMsg(`已换成「${TYPES[sel.value].label}」，延迟保留，内容按新动作填。`);
  });
  $('deInspector').addEventListener('input', e => {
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
      saveScript(); renderAll();
      return;
    }
    saveScript(); renderSegments(); renderActions(); // 右边顺序/估时即时更新，不重渲染左栏参数免丢焦点
    const summaryEl = $('deInspector').querySelector('.de-summary');
    if (summaryEl) summaryEl.textContent = actionSummary(action);
    if (k === 'delay') $('deInspector').querySelectorAll('[data-delay-chip]').forEach(chip =>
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
        selActionId = script.segments[0].actions[0]?.id || null;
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
  $('dePreviewFrom')?.addEventListener('click', () => {
    const seg = selSeg();
    const i = Math.max(0, seg.actions.findIndex(a => a.id === selActionId));
    dispatchPlay(seg.actions.slice(i), `「${seg.name}」从第 ${i + 1} 条开始`);
  });
  $('dePlayAll').addEventListener('click', () =>
    dispatchPlay(script.segments.flatMap(s => s.actions), '整集'));
  $('deStop').addEventListener('click', () => {
    dispatchStop();
    setMsg(rec ? '已下发停止播放，录制会随之收尾。' : '已下发停止。');
  });

  // 键盘声开关（toggle）：mute 老大物理键盘的打字声，状态存
  // localStorage 持久化，XP 页 js/keyboard-sound.js 经 storage 事件
  // 跨窗口同步；遥控上屏/自动打字的合成打字声不受影响。默认开。
  const KB_MUTE_KEY = 'xp-keyboard-sound-muted';
  const kbMuted = () => {
    try { return localStorage.getItem(KB_MUTE_KEY) === '1'; } catch { return false; }
  };
  function renderKbMute() {
    const btn = $('deKbMute');
    if (!btn) return;
    const muted = kbMuted();
    btn.setAttribute('aria-pressed', String(muted));
    btn.textContent = muted ? '🔇 键盘声：关' : '🔊 键盘声：开';
  }
  $('deKbMute')?.addEventListener('click', () => {
    const next = !kbMuted();
    try { localStorage.setItem(KB_MUTE_KEY, next ? '1' : '0'); } catch {}
    renderKbMute();
    setMsg(next
      ? '键盘声已关：你自己按键不响，遥控/自动打字的主角打字声照常。'
      : '键盘声已开：你自己按键恢复打字声。');
  });
  window.addEventListener('storage', e => {
    if (e.key === KB_MUTE_KEY) renderKbMute();
  });
  renderKbMute();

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
    if (e.key === 'Escape') {
      $('deFileMenu')?.removeAttribute('open');
      if (!$('deCoordPicker').hidden) closeCoordPicker();
      if (livePick) livePickCancel();
    }
  });

  // Alt+T 唤醒遥控打字面板（和 XP 页同一快捷键）：已开只聚焦+聚焦其
  // 输入框，不重新导航；面板里再按 Alt+T/Esc 焦点回到唤醒它的窗口，
  // 精确还给唤醒前聚焦的元素（见 xp-remote-return 处理）。
  let remoteWin = null, remoteReturnEl = null, remoteReturnSel = null;
  function wakeRemote() {
    const ae = document.activeElement;
    if (ae && ae !== document.body) {
      remoteReturnEl = ae;
      try { remoteReturnSel = [ae.selectionStart, ae.selectionEnd]; }
      catch { remoteReturnSel = null; }
    }
    try {
      if (remoteWin && !remoteWin.closed) {
        remoteWin.focus();
        remoteWin.postMessage({kind: 'xp-remote-focus'}, location.origin);
        return;
      }
      const rw = window.open('', 'xp-remote-type',
        'width=470,height=620,menubar=no,toolbar=no,location=no,status=no');
      if (!rw) return;
      remoteWin = rw;
      let onRemote = false;
      try {
        onRemote = /\/remote\.html($|\?)/.test(rw.location.pathname + rw.location.search);
      } catch {}
      if (onRemote) {
        rw.focus();
        rw.postMessage({kind: 'xp-remote-focus'}, location.origin);
      } else {
        rw.location.href = 'remote.html?v=4';
        rw.focus();
      }
    } catch { /* 弹窗被拦截时不影响导演台 */ }
  }
  window.addEventListener('message', e => {
    if (e.origin !== location.origin || e.data?.kind !== 'xp-remote-return') return;
    const el = remoteReturnEl;
    if (!el || !el.isConnected) return;
    const restore = () => {
      if (!el.isConnected) return;
      el.focus();
      if (remoteReturnSel) {
        try { el.setSelectionRange(remoteReturnSel[0], remoteReturnSel[1]); } catch {}
      }
    };
    restore();
    requestAnimationFrame(restore);
    setTimeout(restore, 60);
  });
  document.addEventListener('keydown', e => {
    if (!e.altKey || e.ctrlKey || e.metaKey || e.key.toLowerCase() !== 't') return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (!e.repeat) wakeRemote();
  }, true);

  // ---- 取坐标：XP 桌面等比预览（iframe index.html 1024×768 缩放），
  // 透明捕获层只取坐标不操作 XP；移动实时显示坐标+十字线，点击填回 x/y。
  const coordFromRatio = (rx, ry) => ({
    x: clampNum(rx * 1024, 0, 1024, 0),
    y: clampNum(ry * 768, 0, 768, 0),
  });
  let coordTargetId = null;
  function coordStageScale() {
    const stage = $('deCoordStage');
    const w = stage.clientWidth;
    const frame = $('deCoordFrame');
    frame.style.transform = `scale(${w / 1024})`;
    return w / 1024;
  }
  function coordShow(x, y, picked) {
    const stage = $('deCoordStage');
    const px = x / 1024 * stage.clientWidth;
    const py = y / 768 * stage.clientHeight;
    $('deCoordLineV').style.left = px + 'px';
    $('deCoordLineH').style.top = py + 'px';
    const marker = $('deCoordMarker');
    marker.style.left = px + 'px';
    marker.style.top = py + 'px';
    marker.classList.toggle('picked', !!picked);
    const tip = $('deCoordTip');
    tip.textContent = `(${x}, ${y})`;
    tip.style.left = Math.min(px + 14, stage.clientWidth - 92) + 'px';
    tip.style.top = Math.max(py - 34, 4) + 'px';
    $('deCoordNow').textContent = `x ${x}，y ${y}`;
  }
  function openCoordPicker(action) {
    coordTargetId = action.id;
    const picker = $('deCoordPicker');
    picker.hidden = false;
    const frame = $('deCoordFrame');
    if (!frame.src || frame.src.endsWith('about:blank')) frame.src = 'index.html';
    // 预览自动跳过开机/登录进桌面，不然取不到桌面图标的坐标；
    // 只点开机屏和第一个用户，不做其他操作。
    let tries = 0;
    const advance = setInterval(() => {
      if ($('deCoordPicker').hidden || ++tries > 40) { clearInterval(advance); return; }
      try {
        const doc = frame.contentDocument;
        if (!doc) return;
        const boot = doc.querySelector('#boot-screen');
        const user = doc.querySelector('.welcome-user[data-account]');
        if (boot && !boot.hidden) boot.click();
        else if (user && !doc.querySelector('#welcome-screen')?.hidden) user.click();
        else if (boot?.hidden && doc.querySelector('#welcome-screen')?.hidden)
          clearInterval(advance); // 已到桌面
      } catch { clearInterval(advance); }
    }, 450);
    requestAnimationFrame(() => {
      coordStageScale();
      coordShow(action.x || 0, action.y || 0, true);
    });
  }
  function closeCoordPicker() {
    $('deCoordPicker').hidden = true;
    coordTargetId = null;
    renderInspector();
  }
  function coordFromEvent(e) {
    const r = $('deCoordStage').getBoundingClientRect();
    return coordFromRatio((e.clientX - r.left) / r.width,
      (e.clientY - r.top) / r.height);
  }
  // ---- 取坐标（当前界面优先）：先经 BroadcastChannel 找正在开着的
  // XP 页，在它现在的界面（窗口开到哪算哪）上点选；找不到/播放中/
  // 不支持时回退上面的桌面预览。拾取期间导演台小窗自动缩到右上角
  // 让开 XP 界面，取完/取消恢复原大小位置。
  const PICK_CHANNEL = 'xp-director-pick-v1';
  let pickBc = null;
  try {
    if (typeof BroadcastChannel !== 'undefined')
      pickBc = new BroadcastChannel(PICK_CHANNEL);
  } catch { pickBc = null; }
  let livePick = null; // {id, actionId, phase, ackTimer, timeout, geom}
  const findActionAnywhere = id => {
    for (const seg of script.segments) {
      const a = seg.actions.find(v => v.id === id);
      if (a) return a;
    }
    return null;
  };
  function livePickRestoreWindow() {
    const g = livePick?.geom;
    if (!g) return;
    try { window.resizeTo(g.w, g.h); window.moveTo(g.x, g.y); } catch {}
  }
  function livePickEnd() {
    if (!livePick) return;
    clearTimeout(livePick.ackTimer);
    clearTimeout(livePick.timeout);
    livePickRestoreWindow();
    livePick = null;
    $('deLivePickBar').hidden = true;
  }
  function livePickCancel(notify = true) {
    if (!livePick) return;
    if (notify) {
      try { pickBc?.postMessage({kind: 'pick-cancel', id: livePick.id}); }
      catch {}
    }
    livePickEnd();
    setMsg('已取消取坐标。');
  }
  function startLivePick(action) {
    if (!pickBc) { openCoordPicker(action); return; }
    if (livePick) livePickCancel();
    const id = uid('pick');
    livePick = {id, actionId: action.id, phase: 'wait-ack', geom: null,
      ackTimer: null, timeout: null};
    try {
      pickBc.postMessage({kind: 'pick-request', id,
        x: action.x || 0, y: action.y || 0});
    } catch { livePick = null; openCoordPicker(action); return; }
    setMsg('正在找开着的 XP 页…');
    livePick.ackTimer = setTimeout(() => {
      if (livePick?.id !== id || livePick.phase !== 'wait-ack') return;
      livePickEnd();
      setMsg('没找到开着的 XP 页（或 XP 不是中文版），改用桌面预览取坐标。');
      const a = findActionAnywhere(action.id);
      if (a) openCoordPicker(a);
    }, 900);
  }
  if (pickBc) pickBc.onmessage = e => {
    const m = e.data || {};
    if (!livePick || m.id !== livePick.id) return;
    if (m.kind === 'pick-ack' && livePick.phase === 'wait-ack') {
      if (m.busy) {
        const actionId = livePick.actionId;
        livePickEnd();
        setMsg('XP 正在播放片段，先停播再取坐标；这次改用桌面预览。', true);
        const a = findActionAnywhere(actionId);
        if (a) openCoordPicker(a);
        return;
      }
      livePick.phase = 'picking';
      clearTimeout(livePick.ackTimer);
      try {
        pickBc.postMessage({kind: 'pick-go', id: livePick.id,
          instance: m.instance});
      } catch {}
      // 导演台让位：缩成小窗挪到右上角，别挡住要点的 XP 界面
      try {
        if (window.outerWidth < screen.availWidth ||
            window.outerHeight < screen.availHeight) {
          livePick.geom = {w: window.outerWidth, h: window.outerHeight,
            x: window.screenX, y: window.screenY};
          window.resizeTo(380, 200);
          window.moveTo(screen.availWidth - 396, 24);
        }
      } catch {}
      try { window.opener?.focus(); } catch {}
      $('deLivePickBar').hidden = false;
      setMsg('已在当前 XP 界面打开取坐标：点一下位置就填回来，Esc 取消。');
      livePick.timeout = setTimeout(() => livePickCancel(), 90000);
      return;
    }
    if (m.kind === 'pick-result') {
      const actionId = livePick.actionId;
      const picked = m.status === 'picked';
      livePickEnd();
      try { window.focus(); } catch {}
      if (!picked) { setMsg('已取消取坐标。'); return; }
      const action = findActionAnywhere(actionId);
      if (!action) { setMsg('取坐标的动作已经不在了，坐标没填。', true); return; }
      action.x = clampNum(m.x, 0, 1024, 0);
      action.y = clampNum(m.y, 0, 768, 0);
      saveScript(); renderAll();
      setMsg(`坐标已填回：(${action.x}, ${action.y})。`);
    }
  };
  $('deLivePickCancel').addEventListener('click', () => livePickCancel());
  $('deLivePickPreview').addEventListener('click', () => {
    const actionId = livePick?.actionId;
    if (livePick) {
      try { pickBc?.postMessage({kind: 'pick-cancel', id: livePick.id}); }
      catch {}
      livePickEnd();
    }
    const a = actionId && findActionAnywhere(actionId);
    if (a) openCoordPicker(a);
  });
  $('deInspector').addEventListener('click', e => {
    const btn = e.target.closest('[data-pick-coord]');
    if (!btn || rec) return;
    const action = selSeg().actions.find(a => a.id === btn.dataset.pickCoord);
    if (action) startLivePick(action);
  });
  $('deCoordCapture').addEventListener('mousemove', e => {
    const {x, y} = coordFromEvent(e);
    const a = selSeg().actions.find(v => v.id === coordTargetId);
    coordShow(x, y, a && a.x === x && a.y === y);
  });
  $('deCoordCapture').addEventListener('click', e => {
    const action = selSeg().actions.find(v => v.id === coordTargetId);
    if (!action) return;
    const {x, y} = coordFromEvent(e);
    action.x = x; action.y = y;
    saveScript(); renderActions(); renderSegments();
    coordShow(x, y, true);
    setMsg(`坐标已填回：(${x}, ${y})，可继续点微调，点「完成」关闭。`);
  });
  $('deCoordCapture').addEventListener('dblclick', closeCoordPicker);
  $('deCoordDone').addEventListener('click', closeCoordPicker);
  $('deCoordPicker').addEventListener('click', e => {
    if (e.target === $('deCoordPicker')) closeCoordPicker();
  });
  window.addEventListener('resize', () => {
    if (!$('deCoordPicker').hidden) coordStageScale();
  });

  // ---- 自定义动作库 + 录制（真操作 XP 预览，记录鼠标/键盘/时间）----
  const CUSTOM_KEY = 'xp-director-custom-v1';
  let customLib = [];
  try {
    const rawLib = JSON.parse(localStorage.getItem(CUSTOM_KEY) || '[]');
    if (Array.isArray(rawLib)) customLib = rawLib.flatMap(c =>
      c && Array.isArray(c.events) ? [{id: String(c.id || uid('cus')),
        name: String(c.name || '自定义动作').slice(0, 60),
        duration: clampNum(c.duration, 0, 600000, 0),
        events: sanitizeEvents(c.events)}] : []);
  } catch {}
  const saveCustomLib = () => {
    try { localStorage.setItem(CUSTOM_KEY, JSON.stringify(customLib)); } catch {}
  };
  function renderCustomLib() {
    $('deCustomList').innerHTML = customLib.length ? customLib.map(c => `
      <div class="de-custom-item">
        <div class="de-custom-main"><b>⏺ ${esc(c.name)}</b>
          <small>${c.events.length} 个事件 · ${fmtEst(c.duration)}</small></div>
        <button type="button" data-custom-insert="${c.id}"
          title="插入到当前分段选中条之后">插入</button>
        <button type="button" data-custom-del="${c.id}" class="de-danger"
          title="从库里删掉（已插入剧本的不受影响）">删除</button>
      </div>`).join('')
      : '<div class="de-custom-empty">还没有自定义动作，点上面录一个。</div>';
  }
  $('deCustomList').addEventListener('click', e => {
    if (rec) return;
    const ins = e.target.closest('[data-custom-insert]');
    const del = e.target.closest('[data-custom-del]');
    if (ins) {
      const c = customLib.find(v => v.id === ins.dataset.customInsert);
      if (!c) return;
      const action = {...newAction('custom'), name: c.name,
        duration: c.duration, events: structuredClone(c.events)};
      const seg = selSeg();
      const at = seg.actions.findIndex(a => a.id === selActionId);
      seg.actions.splice(at >= 0 ? at + 1 : seg.actions.length, 0, action);
      selActionId = action.id;
      saveScript(); renderAll();
      setMsg(`已把自定义「${c.name}」插到第 ${seg.actions.indexOf(action) + 1} 条。`);
      document.querySelector(`#deActionList [data-action="${action.id}"]`)
        ?.scrollIntoView({behavior: 'smooth', block: 'nearest'});
    } else if (del) {
      const c = customLib.find(v => v.id === del.dataset.customDel);
      if (!c || !confirm(`从库里删掉自定义「${c.name}」吗？已插入剧本的副本不受影响。`)) return;
      customLib = customLib.filter(v => v.id !== c.id);
      saveCustomLib(); renderCustomLib();
    }
  });

  let customRec = null; // {events, startedAt, timer, detach[]}
  function customStageScale() {
    const stage = $('deCustomStage');
    $('deCustomFrame').style.transform = `scale(${stage.clientWidth / 1024})`;
  }
  function openCustomRecorder() {
    if (rec) { setMsg('录像中不能录自定义动作，先停止录像。', true); return; }
    $('deCustomRecorder').hidden = false;
    $('deCustomStart').hidden = false;
    $('deCustomStop').hidden = true;
    const st = $('deCustomState');
    st.textContent = '预览加载中…';
    st.classList.remove('de-rec-live');
    const frame = $('deCustomFrame');
    if (!frame.src || frame.src.endsWith('about:blank')) frame.src = 'index.html';
    let tries = 0;
    const advance = setInterval(() => {
      if ($('deCustomRecorder').hidden || ++tries > 40) {
        clearInterval(advance); return;
      }
      try {
        const doc = frame.contentDocument;
        if (!doc) return;
        const boot = doc.querySelector('#boot-screen');
        const user = doc.querySelector('.welcome-user[data-account]');
        if (boot && !boot.hidden) boot.click();
        else if (user && !doc.querySelector('#welcome-screen')?.hidden) user.click();
        else if (boot?.hidden && doc.querySelector('#welcome-screen')?.hidden) {
          clearInterval(advance);
          if (!customRec) st.textContent = '就绪，点「开始录制」后操作桌面';
        }
      } catch { clearInterval(advance); }
    }, 450);
    requestAnimationFrame(customStageScale);
  }
  function closeCustomRecorder() {
    stopCustomCapture();
    $('deCustomRecorder').hidden = true;
  }
  function stopCustomCapture() {
    if (!customRec) return;
    clearInterval(customRec.timer);
    customRec.detach.forEach(fn => { try { fn(); } catch {} });
    customRec = null;
  }
  function startCustomCapture() {
    const frame = $('deCustomFrame');
    const win = frame.contentWindow, doc = frame.contentDocument;
    if (!win || !doc) { setMsg('XP 预览还没加载好，稍等再开始。', true); return; }
    const events = [];
    const startedAt = performance.now();
    const detach = [];
    let lastMove = 0, lastPos = null;
    const now = () => Math.round(performance.now() - startedAt);
    const toLogical = e => {
      // iframe 内 client 坐标 -> XP 逻辑坐标（舞台 4:3 留边由 XP.stagePoint 处理）
      const xp = win.XP;
      let x, y;
      if (xp?.stagePoint) {
        const p = xp.stagePoint(e.clientX, e.clientY);
        x = p.x * 1024 / (xp.logicalWidth() || 1024);
        y = p.y * 768 / (xp.logicalHeight() || 768);
      } else { x = e.clientX; y = e.clientY; }
      return {x: clampNum(x, 0, 1024, 0), y: clampNum(y, 0, 768, 0)};
    };
    const push = ev => {
      if (events.length >= 8000) return;
      events.push(ev);
    };
    const on = (type, fn, opts) => {
      doc.addEventListener(type, fn, opts);
      detach.push(() => doc.removeEventListener(type, fn, opts));
    };
    on('mousemove', e => {
      const t = now();
      if (t - lastMove < 40) return; // 约 25 次/秒采样
      const p = toLogical(e);
      if (lastPos && Math.hypot(p.x - lastPos.x, p.y - lastPos.y) < 3) return;
      lastMove = t; lastPos = p;
      push({t, k: 'm', ...p});
    }, true);
    const mouse = k => e => push({t: now(), k, ...toLogical(e),
      b: clampNum(e.button, 0, 2, 0)});
    on('mousedown', mouse('d'), true);
    on('mouseup', mouse('u'), true);
    on('click', mouse('c'), true);
    on('dblclick', mouse('dc'), true);
    // 右键菜单靠 contextmenu 事件打开：只录 mousedown/up（b=2）的话，
    // 回放合成的鼠标事件不会自动冒出 contextmenu，菜单就开不出来。
    on('contextmenu', mouse('ctx'), true);
    // deltaMode 归一化成像素：1=行（Firefox 鼠标滚轮一格 3 行）、2=页，
    // 不换算的话回放只滚几像素，看着像没录到。
    on('wheel', e => push({t: now(), k: 'w', ...toLogical(e),
      dy: clampNum(Math.round(e.deltaY *
        (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 600 : 1)),
        -5000, 5000, 0)}), {capture: true, passive: true});
    const modBits = e => (e.shiftKey ? 1 : 0) | (e.ctrlKey ? 2 : 0) |
      (e.altKey ? 4 : 0) | (e.metaKey ? 8 : 0);
    on('keydown', e => push({t: now(), k: 'kd', key: e.key, code: e.code,
      mod: modBits(e)}), true);
    on('keyup', e => push({t: now(), k: 'ku', key: e.key, code: e.code,
      mod: modBits(e)}), true);
    const timer = setInterval(() => {
      const sec = (performance.now() - startedAt) / 1000;
      const st = $('deCustomState');
      st.textContent = `● 录制中 ${fmtClock(sec)} · ${events.length} 个事件`;
      st.classList.add('de-rec-live');
      if (sec >= 600) $('deCustomStop').click(); // 上限 10 分钟
    }, 200);
    customRec = {events, startedAt, timer, detach};
    $('deCustomStart').hidden = true;
    $('deCustomStop').hidden = false;
    $('deCustomState').textContent = '● 录制中 00:00 · 0 个事件';
    $('deCustomState').classList.add('de-rec-live');
    frame.focus();
  }
  // 录完起名保存（预览录制和当前界面录制共用）
  function finishCustomRecording(rawEvents) {
    const events = sanitizeEvents(rawEvents);
    const duration = events.at(-1)?.t || 0;
    if (!events.length) {
      setMsg('没录到任何操作，这次不保存。', true);
      return;
    }
    const name = prompt('给这个自定义动作起个名字：',
      `自定义动作${customLib.length + 1}`);
    if (name === null) { setMsg('已放弃保存这次录制。'); return; }
    const item = {id: uid('cus'),
      name: (name.trim() || '自定义动作').slice(0, 60), duration, events};
    customLib.push(item);
    saveCustomLib(); renderCustomLib();
    setMsg(`已保存自定义「${item.name}」（${events.length} 个事件，${fmtEst(duration)}），` +
      '在左栏点「插入」加进时间顺序。');
  }

  // ---- 当前界面录制（默认）：找开着的 XP 页，在它现在的界面上录，
  // 操作真实生效；找不到/播放中回退预览录制。录制期间导演台缩到
  // 右上角让开，停止/取消后恢复。停止操作本身不录（XP 端排除小条）。
  let liveRec = null; // {id, phase, ackTimer, geom}
  function liveRecRestoreWindow() {
    const g = liveRec?.geom;
    if (!g) return;
    try { window.resizeTo(g.w, g.h); window.moveTo(g.x, g.y); } catch {}
  }
  function liveRecEnd() {
    if (!liveRec) return;
    clearTimeout(liveRec.ackTimer);
    liveRecRestoreWindow();
    liveRec = null;
    $('deLiveRecBar').hidden = true;
  }
  function liveRecSend(kind) {
    if (!liveRec) return;
    try { pickBc?.postMessage({kind, id: liveRec.id}); } catch {}
  }
  function startLiveRecord() {
    if (rec) { setMsg('录像中不能录自定义动作，先停止录像。', true); return; }
    if (!pickBc) { openCustomRecorder(); return; }
    if (liveRec) { liveRecSend('record-cancel'); liveRecEnd(); }
    if (livePick) livePickCancel(false);
    const id = uid('rec');
    liveRec = {id, phase: 'wait-ack', geom: null, ackTimer: null};
    try { pickBc.postMessage({kind: 'record-request', id}); }
    catch { liveRec = null; openCustomRecorder(); return; }
    setMsg('正在找开着的 XP 页…');
    liveRec.ackTimer = setTimeout(() => {
      if (liveRec?.id !== id || liveRec.phase !== 'wait-ack') return;
      liveRecEnd();
      setMsg('没找到开着的 XP 页（或 XP 不是中文版），改用预览录制。');
      openCustomRecorder();
    }, 900);
  }
  if (pickBc) {
    const prevPickOnMessage = pickBc.onmessage;
    pickBc.onmessage = e => {
      const m = e.data || {};
      if (!liveRec || m.id !== liveRec.id) { prevPickOnMessage?.(e); return; }
      if (m.kind === 'record-ack' && liveRec.phase === 'wait-ack') {
        if (m.busy) {
          liveRecEnd();
          setMsg('XP 正在播放或录制，先停下再录；这次改用预览录制。', true);
          openCustomRecorder();
          return;
        }
        liveRec.phase = 'recording';
        clearTimeout(liveRec.ackTimer);
        try {
          pickBc.postMessage({kind: 'record-go', id: liveRec.id,
            instance: m.instance});
        } catch {}
        try {
          if (window.outerWidth < screen.availWidth ||
              window.outerHeight < screen.availHeight) {
            liveRec.geom = {w: window.outerWidth, h: window.outerHeight,
              x: window.screenX, y: window.screenY};
            window.resizeTo(420, 200);
            window.moveTo(screen.availWidth - 436, 24);
          }
        } catch {}
        try { window.opener?.focus(); } catch {}
        $('deLiveRecBar').hidden = false;
        setMsg('已在当前 XP 界面开始录制：照常操作，录完点 XP 上小条的「停止并保存」。');
        return;
      }
      if (m.kind === 'record-result') {
        const done = m.status === 'done';
        const events = m.events || [];
        liveRecEnd();
        try { window.focus(); } catch {}
        if (!done) { setMsg('已取消录制自定义动作。'); return; }
        finishCustomRecording(events);
      }
    };
  }
  $('deLiveRecStop').addEventListener('click', () => liveRecSend('record-stop'));
  $('deLiveRecCancel').addEventListener('click', () => liveRecSend('record-cancel'));
  $('deLiveRecPreview').addEventListener('click', () => {
    liveRecSend('record-cancel');
    liveRecEnd();
    openCustomRecorder();
  });
  $('deRecordCustom').addEventListener('click', startLiveRecord);
  $('deCustomStart').addEventListener('click', startCustomCapture);
  $('deCustomCancel').addEventListener('click', () => {
    closeCustomRecorder();
    setMsg('已取消录制自定义动作。');
  });
  $('deCustomStop').addEventListener('click', () => {
    if (!customRec) return;
    const events = customRec.events;
    closeCustomRecorder();
    finishCustomRecording(events);
  });
  window.addEventListener('resize', () => {
    if (!$('deCustomRecorder').hidden) customStageScale();
  });

  renderAddGrid();
  renderCustomLib();
  document.querySelectorAll('main button:not([title])').forEach(btn => {
    const t = btn.textContent.trim().replace(/\s+/g, ' ');
    if (t) btn.title = t;
  });
  renderAll();
  renderPlayState();
  saveScript();
  // 供 headless 验证读模型（不影响正常使用）
  window.__directorEditor = {get script() { return script; }, normalize, TYPES,
    ACTION_GROUPS, actionSummary, sanitizeEvents, actionWarn,
    get customLib() { return customLib; },
    get recPhase() { return rec?.phase || null; },
    get selActionId() { return selActionId; }, coordFromRatio};
})();
