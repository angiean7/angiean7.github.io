import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const root = new URL('../', import.meta.url);
const read = name => readFileSync(new URL(name, root), 'utf8');

const ACTION_TYPES = ['wait', 'qq_in', 'qq_group_in', 'status', 'mail_in',
  'open_qq', 'open_group', 'mouse_move', 'click', 'dblclick', 'type_text',
  'key', 'popup'];

test('导演分段编辑器：control 区/工具栏/双列齐全，原功能保留', () => {
  const control = read('control.html');
  for (const id of ['directorEditor', 'deEpisode', 'deSaveState', 'dePlayState',
    'deExport', 'deImportFile', 'dePreview', 'dePlayAll', 'deStop',
    'deSegList', 'deAddSeg', 'deAddGrid', 'deStickyBar',
    'deFileMenu', 'deActionList', 'deMsg', 'deInspector'])
    assert.ok(control.includes(`id="${id}"`), id);
  assert.ok(control.includes('director-editor.css'));
  assert.ok(control.includes('js/director-editor.js'));
  // 原导演台功能不推翻
  for (const id of ['qqFriend', 'qqSend', 'statusFriend', 'groupId', 'groupSend', 'inboxList'])
    assert.ok(control.includes(`id="${id}"`), id);
});

test('导演编辑器逻辑：模型键/13种动作/导入校验/示例段', () => {
  const editor = read('js/director-editor.js');
  assert.ok(editor.includes("'xp-director-script-v1'"));
  assert.ok(editor.includes("'xp-director-play'"));
  assert.ok(editor.includes("'xp-director-stop'"));
  assert.ok(editor.includes("'xp-director-state'"));
  for (const type of ACTION_TYPES)
    assert.ok(editor.includes(`${type}: {label:`), type);
  assert.ok(editor.includes('version: 1'));
  assert.ok(editor.includes('示例段'));
  assert.ok(editor.includes('未知动作')); // 导入跳过未知类型并提示
  assert.ok(editor.includes('structuredClone')); // 复制深拷贝
});

test('XP 端播放器：中文门控/打字/停止/状态回写/队列复用', () => {
  const player = read('js/director.js');
  const index = read('index.html');
  const main = read('js/q0-main.js');
  assert.ok(index.includes('director.css'));
  assert.ok(index.includes('js/director.js'));
  assert.ok(player.includes('XP?.zhEdition')); // 英文版不执行
  assert.ok(player.includes('xp-director-cursor'));
  assert.ok(player.includes('elementFromPoint'));
  assert.ok(player.includes("'dblclick'"));
  assert.ok(player.includes('.q0c-input')); // 打字落已打开聊天输入框
  assert.ok(player.includes('__q0Director')); // 复用主面板导演钩子
  for (const q of ['xp-q0-msg-queue', 'xp-q0-group-queue',
    'xp-q0-status-queue', 'xp-mail-inject-queue'])
    assert.ok(player.includes(q), q); // 没登录回退原导演队列
  assert.ok(player.includes("'xp-director-state'"));
  assert.ok(player.includes('XP?.dialog')); // 系统弹窗
  // 主面板钩子五件套
  for (const fn of ['receivePrivate', 'receiveGroup', 'setStatus',
    'openPrivate', 'openGroup'])
    assert.ok(main.includes(fn), fn);
  assert.ok(main.includes('window.__q0Director = directorHook'));
});

test('一键录制：按钮/倒计时/结果区齐全，选屏参数与收尾逻辑', () => {
  const control = read('control.html');
  const editor = read('js/director-editor.js');
  const css = read('director-editor.css');
  for (const id of ['deRecSeg', 'deRecAll', 'deRecStop', 'deRecState',
    'deRecResult', 'deCountdown', 'deCountdownNum', 'deCountdownCancel'])
    assert.ok(control.includes(`id="${id}"`), id);
  assert.ok(control.includes('● 录制本段') && control.includes('● 录制整集'));
  assert.ok(control.includes('分享标签页音频')); // 选屏勾音频提示
  assert.ok(editor.includes('getDisplayMedia'));
  assert.ok(editor.includes('width: {ideal: 1024}'));
  assert.ok(editor.includes('height: {ideal: 768}'));
  assert.ok(editor.includes('frameRate: {ideal: 30, max: 30}'));
  assert.ok(editor.includes('suppressLocalAudioPlayback: false'));
  assert.ok(editor.includes('Date.now() + 3000')); // 3 秒倒计时
  assert.ok(editor.includes('scheduleFinish(1500)')); // 播完多录 1.5 秒尾巴
  assert.ok(editor.includes('st?.nonce === r.playNonce')); // 认领本次播放状态
  assert.ok(editor.includes('video/webm;codecs=vp9,opus')); // mime 优先序
  assert.ok(editor.includes('video/webm;codecs=vp8'));
  assert.ok(editor.includes('isTypeSupported'));
  assert.ok(editor.includes('URL.revokeObjectURL(lastRecUrl)')); // 旧链接回收
  assert.ok(editor.includes("scope === 'all' ? '整集' : seg.name")); // 文件名段名/整集
  assert.ok(editor.includes('已取消选屏，未播放、未录制')); // 取消选屏不播放
  assert.ok(editor.includes('iPhone Safari 不能这样录')); // 不支持明确提示
  assert.ok(editor.includes('电脑 Chrome'));
  assert.ok(editor.includes('没分享到标签页音频')); // 无音频提示继续录
  assert.ok(editor.includes('录制中不能切段')); // 防切段误操作
  assert.ok(css.includes('.de-recording .de-right')); // 录制中锁编辑区
  assert.ok(css.includes('.de-countdown-num')); // 大字倒计时
});

test('导演编辑器易用：分组按钮/人话摘要/延迟档/粘性条', () => {
  const control = read('control.html');
  const editor = read('js/director-editor.js');
  const css = read('director-editor.css');
  assert.ok(control.includes('剧本文件')); // 导出导入收进小菜单
  assert.ok(!control.includes('deNewType')); // 不再下拉+添加
  for (const g of ['消息类', '窗口类', '操作类', '等待'])
    assert.ok(editor.includes(g), g);
  assert.ok(editor.includes('data-add-type')); // 点大按钮直接加
  assert.ok(editor.includes('data-type-change')); // 卡内可换类型
  assert.ok(editor.includes('actionSummary')); // 人话摘要
  assert.ok(editor.includes('发来：') && editor.includes('打字发送'));
  assert.ok(editor.includes('等多久再做'));
  assert.ok(editor.includes('DELAY_CHIPS = [0, 500, 1000, 2000, 5000]'));
  assert.ok(editor.includes('点左边按钮加第一个动作')); // 空段大提示
  assert.ok(editor.includes('confirm(')); // 删除二次确认
  assert.ok(css.includes('position: sticky')); // 粘性大按钮条
  for (const cat of ['cat-msg', 'cat-window', 'cat-op', 'cat-wait'])
    assert.ok(css.includes(cat), cat);
  assert.ok(css.includes('border-style: dashed') || css.includes('dashed')); // 新增分段虚线
});

test('导演打字走真键盘+输入法选词，鼠标弧线人性化', () => {
  const player = read('js/director.js');
  const editor = read('js/director-editor.js');
  assert.ok(player.includes('XP_IME_DICT'));       // 拼音反查词库
  assert.ok(player.includes("getElementById('ime-cand')")); // 读候选框选词
  assert.ok(player.includes('segmentText'));       // 按词分段打拼音
  assert.ok(player.includes("pressKey(target, idx === 0 ? ' '")); // 空格选首选
  assert.ok(player.includes('多音字主读音'));       // 呀/有不打错拼音
  assert.ok(player.includes('二次贝塞尔弧线'));     // 鼠标不走死直线
  assert.ok(player.includes('到目标先悬停一瞬'));   // 点击悬停+按下间隔
  assert.ok(editor.includes("speed: 'normal'"));   // 速度预设
  assert.ok(editor.includes('偶尔打错退格重打'));   // 打错选项
  assert.ok(!editor.includes('perChar'));          // 旧固定间隔已退役
});

test('导演控制台 XP 风格：蓝标题栏/米色面板/像素宋体统一字号/侧边页', () => {
  const control = read('control.html');
  const editor = read('js/director-editor.js');
  const css = read('director-editor.css');
  assert.ok(control.includes('class="de-left"')); // 左边固定栏
  assert.ok(control.includes('class="de-right"')); // 右边时间顺序
  assert.ok(control.includes('当前动作参数')); // 参数编辑在左栏
  assert.ok(control.includes('增加动作'));
  assert.ok(css.includes('height: 100dvh')); // 全屏 XP 窗口
  assert.ok(css.includes('grid-template-columns: 340px 1fr')); // 片段页左栏固定宽
  assert.ok(css.includes('grid-template-columns: 168px 1fr')); // 侧边页栏
  for (const page of ['segment', 'mail', 'qq'])
    assert.ok(control.includes(`data-page="${page}"`) && control.includes(`id="page-${page}"`), page);
  assert.ok(control.includes('收发邮件') && control.includes('发 QQ')); // 侧边页名
  assert.ok(css.includes('.xp-titlebar') && css.includes('#ece9d8')); // 蓝标题栏+米色面板
  assert.ok(css.includes('font: 12px/1.5 "Fusion Pixel Latin", "WinXP SimSun Pixel"')); // 像素宋体字号统一
  assert.ok(!css.includes('-apple-system') && !control.includes('SF Pro Text')); // 现代字体退役
  assert.ok(editor.includes('renderInspector')); // 选中动作左栏出参数
  assert.ok(editor.includes('selActionId'));
  assert.ok(editor.includes('estAction')); // 每条动作时长估计
});

test('取坐标：mouse_move 动作 + XP 预览点选填回 1024×768 坐标', () => {
  const control = read('control.html');
  const editor = read('js/director-editor.js');
  const player = read('js/director.js');
  const css = read('director-editor.css');
  assert.ok(editor.includes("mouse_move: {label: '鼠标移动'")); // 左栏可加
  assert.ok(player.includes("case 'mouse_move':")); // 播放端假鼠标曲线移动不点击
  assert.ok(control.includes('id="deCoordPicker"'));
  assert.ok(control.includes('id="deCoordFrame"'));
  assert.ok(control.includes('取坐标'));
  assert.ok(editor.includes('data-pick-coord')); // 参数区取坐标按钮
  assert.ok(editor.includes("frame.src = 'index.html'")); // 真 XP 预览
  assert.ok(editor.includes('coordFromRatio')); // 等比换算回 1024×768
  assert.ok(editor.includes('rx * 1024') && editor.includes('ry * 768'));
  assert.ok(css.includes('.de-coord-capture')); // 透明捕获层只取坐标
  assert.ok(css.includes('aspect-ratio: 1024 / 768'));
});

test('取坐标（当前界面）：导演台请求、XP 当前界面捕获层点选回填', () => {
  const control = read('control.html');
  const editor = read('js/director-editor.js');
  const player = read('js/director.js');
  const playerCss = read('director.css');
  // 同源频道握手：请求/应答/指定/结果/取消
  for (const src of [editor, player])
    assert.ok(src.includes("'xp-director-pick-v1'"));
  for (const kind of ['pick-request', 'pick-ack', 'pick-go',
    'pick-result', 'pick-cancel'])
    assert.ok(editor.includes(kind) && player.includes(kind), kind);
  // XP 端在当前界面盖捕获层，十字线+读数，Esc/右键取消，拦截点击
  assert.ok(player.includes('xp-director-pick-banner'));
  assert.ok(player.includes("e.key === 'Escape'"));
  assert.ok(player.includes('pickLogical')); // 视口->1024×768 换算
  assert.ok(player.includes('xp.stagePoint'));
  assert.ok(playerCss.includes('.xp-director-pick {'));
  assert.ok(playerCss.includes('cursor: crosshair'));
  // 预览 iframe 不抢应答；播放中应答 busy
  assert.ok(player.includes("'deCoordFrame'"));
  assert.ok(player.includes('busy: true'));
  // 导演台：找不到 XP 页回退预览，等待条可取消/改预览
  assert.ok(control.includes('id="deLivePickBar"'));
  assert.ok(editor.includes('没找到开着的 XP 页'));
  assert.ok(editor.includes('startLivePick'));
  assert.ok(editor.includes('在当前 XP 界面上点位置'));
});

test('自定义动作当前界面录制：XP 真实操作录制、悬浮条停止、回退预览', () => {
  const control = read('control.html');
  const editor = read('js/director-editor.js');
  const player = read('js/director.js');
  const playerCss = read('director.css');
  for (const kind of ['record-request', 'record-ack', 'record-go',
    'record-result', 'record-stop', 'record-cancel'])
    assert.ok(editor.includes(kind) && player.includes(kind), kind);
  // XP 端悬浮小条停止/取消，小条自身点击不录，事件格式与预览一致
  assert.ok(player.includes('xp-director-rec-bar'));
  assert.ok(player.includes('data-rec-stop'));
  assert.ok(player.includes("closest?.('.xp-director-rec-bar')"));
  assert.ok(playerCss.includes('.xp-director-rec-bar {'));
  for (const k of ["k: 'm'", "mouse('d')", "mouse('dc')", "mouse('ctx')",
    "k: 'w'", "k: 'kd'", "k: 'ku'"])
    assert.ok(player.includes(k), k);
  // 导演台默认当前界面录，找不到 XP 页回退预览，录完共用保存
  assert.ok(control.includes('id="deLiveRecBar"'));
  assert.ok(editor.includes('startLiveRecord'));
  assert.ok(editor.includes('finishCustomRecording'));
  assert.ok(editor.includes("addEventListener('click', startLiveRecord)"));
  assert.ok(control.includes('在当前开着的 XP 界面上录'));
});

test('打字速度整体提速：demo 后再提速约三成', () => {
  const player = read('js/director.js');
  const editor = read('js/director-editor.js');
  assert.ok(player.includes('slow:   {key: 54, select: 205, think: 260}'));
  assert.ok(player.includes('normal: {key: 42, select: 155, think: 195}'));
  assert.ok(player.includes('fast:   {key: 34, select: 118, think: 152}'));
  assert.ok(player.includes('panic:  {key: 28, select: 100, think: 122}'));
  assert.ok(editor.includes('{slow: 225, normal: 170, fast: 132, panic: 102}')); // 估时同步
});

test('XP 舞台固定 4:3：居中留边、逻辑坐标与窗口比例无关', () => {
  const core = read('js/core.js');
  const css = read('styles.css');
  const player = read('js/director.js');
  assert.ok(core.includes("stage-43")); // 4:3 舞台类
  assert.ok(core.includes('iw/width,ih/height')); // 等比 fit 不拉伸
  assert.ok(core.includes('stagePoint')); // 指针->逻辑坐标换算
  assert.ok(css.includes('html:has(>body.stage-43){background:#000}')); // 黑边
  assert.ok(player.includes('document.body.getBoundingClientRect()')); // 假鼠标按舞台矩形映射
});

test('导演台易用性：插入选中后/拖拽/快捷键/从选中播/警告', () => {
  const control = read('control.html');
  const editor = read('js/director-editor.js');
  const css = read('director-editor.css');
  assert.ok(editor.includes('seg.actions.splice(at >= 0 ? at + 1')); // 插入选中后
  assert.ok(editor.includes("addEventListener('dragstart'")); // 拖拽排序
  assert.ok(editor.includes('drop-before') && css.includes('.drop-after')); // 插入提示
  assert.ok(editor.includes("e.key === 'ArrowDown'")); // 快捷键选动作
  assert.ok(editor.includes("key === 's'") && editor.includes("key === 'd'"));
  assert.ok(control.includes('id="dePreviewFrom"')); // 从选中播
  assert.ok(editor.includes('seg.actions.slice(i)'));
  assert.ok(editor.includes('function actionWarn')); // 参数校验警告
  assert.ok(editor.includes('desc:')); // 动作类型人话说明
});

test('自定义动作：录制数据结构、库、JSON 往返与回放组装', () => {
  const control = read('control.html');
  const editor = read('js/director-editor.js');
  const player = read('js/director.js');
  assert.ok(control.includes('id="deRecordCustom"'));
  assert.ok(control.includes('id="deCustomRecorder"'));
  assert.ok(editor.includes('xp-director-custom-v1')); // 自定义动作库
  assert.ok(editor.includes('function sanitizeEvents')); // 事件清洗/上限
  assert.ok(editor.includes("on('mousemove'") && editor.includes("on('keydown'"));
  assert.ok(editor.includes('data-custom-insert')); // 插入时间顺序
  assert.ok(player.includes("case 'custom':")); // 播放端回放
  assert.ok(player.includes('async function playCustom'));
  assert.ok(player.includes("e.k === 'kd'")); // 按时间轴派发键盘
  assert.ok(editor.includes("on('wheel'")); // 滚轮也录（相对时间/坐标/dy）
  assert.ok(editor.includes('deltaMode === 1')); // 行/页模式归一化成像素
  assert.ok(player.includes("e.k === 'w'")); // 回放滚轮事件
  // 合成 wheel 不触发原生滚动，回放端手动滚可滚祖先
  assert.ok(player.includes('!ev.defaultPrevented'));
  assert.ok(player.includes('n.scrollTop = before + dy'));
  // 右键也录：contextmenu 单独成事件，回放派发 contextmenu 开菜单；
  // 旧录制没 ctx 时靠右键抬起补发，不用重录
  assert.ok(editor.includes("on('contextmenu', mouse('ctx')"));
  assert.ok(editor.includes("'ctx'"));
  assert.ok(player.includes("e.k === 'ctx'"));
  assert.ok(player.includes("mouseAt(e, 'contextmenu', 0)"));
  assert.ok(player.includes('e.b === 2 && !hasCtx'));
});

test('自动化规则 IF→THEN：侧边页/表单/列表/持久化/XP端引擎', () => {
  const control = read('control.html');
  const player = read('js/director.js');
  assert.ok(control.includes('data-page="auto"'));
  assert.ok(control.includes('id="page-auto"'));
  // 自动化侧边页只一份，不重复
  assert.equal(control.split('data-page="auto"').length - 1, 1);
  assert.equal(control.split('id="page-auto"').length - 1, 1);
  // 按钮上不要说明小字：侧边页与增加动作按钮只留名字
  for (const desc of ['分段 / 动作 / 预览录制', '写信 / 收件箱 / 已发送',
    'IF 触发 → THEN 动作', '好友消息 / 状态 / 群消息'])
    assert.ok(!control.includes(desc), desc);
  const editor = read('js/director-editor.js');
  assert.ok(!editor.includes('<small>${esc(TYPES[t].desc)}</small>'));
  for (const id of ['ruleTrigger', 'ruleKeyword', 'ruleThen', 'ruleAdd', 'ruleList'])
    assert.ok(control.includes(`id="${id}"`), id);
  assert.ok(control.includes("'xp-director-rules-v1'"));
  for (const t of ['qq_msg', 'mail_in', 'action', 'open_app', 'open_web', 'play_start', 'play_done'])
    assert.ok(control.includes(`value="${t}"`), t);
  assert.ok(player.includes("'xp-director-rules-v1'"));
  assert.ok(player.includes('fireRules'));
  assert.ok(player.includes('_rule')); // 规则自引发不回触发防死循环
  assert.ok(player.includes('ruleExecuting'));
});

test('副屏遥控打字：黄金矿工入口/remote 页/BroadcastChannel/XP 端排队打字', () => {
  const remote = read('remote.html');
  const player = read('js/director.js');
  const start = read('js/start.js');
  const index = read('index.html');
  assert.ok(start.includes("fake:'remote'")); // 黄金矿工不再是静默假图标
  assert.ok(start.includes("window.open('','xp-remote-type'")); // 同名复用已开面板不重导航
  assert.ok(start.includes("'remote.html?v=6'"));
  // Alt+T 唤醒面板，记住原聚焦元素，收起时精确还回（如 QQ 输入框）
  assert.ok(start.includes("e.altKey") && start.includes("wakeRemote"));
  assert.ok(start.includes('remoteReturnEl') && start.includes("'xp-remote-return'"));
  assert.ok(remote.includes("'xp-remote-focus'") && remote.includes("'xp-remote-return'"));
  assert.ok(remote.includes('Alt+T')); // 面板里 Alt+T/Esc 收起还焦点
  for (const id of ['remoteText', 'remoteSpeed', 'remoteSend', 'remoteTypo',
    'remoteGo', 'remoteStop', 'remoteClear', 'remoteStatus', 'remoteHistory'])
    assert.ok(remote.includes(`id="${id}"`), id);
  assert.ok(remote.includes('执行打字') && remote.includes('打完按回车发送'));
  assert.ok(remote.includes("new BroadcastChannel(CHANNEL)"));
  assert.ok(remote.includes("'xp-remote-type-v1'"));
  assert.ok(remote.includes("kind: 'type'") && remote.includes("kind: 'ping'"));
  assert.ok(remote.includes('xp-remote-history-v1')); // 最近打过可回填
  assert.ok(!remote.includes('F8')); // F 键老大不能用，执行靠回车
  assert.ok(remote.includes('回车执行')); // 输入框回车执行
  assert.ok(remote.includes('presetLines')); // 预设台词上下键选、回车执行
  assert.ok(remote.includes('xp-remote-preset-v1')); // 台词 txt 导入后持久化
  assert.ok(remote.includes('focusLinesOrText')); // Alt+T 唤醒焦点落台词列表，全键盘不用鼠标
  assert.ok(!start.includes('showFakeCaret') && !start.includes('xp-fake-caret')); // 假光标已撤（位置不对，老大不要了）
  assert.ok(player.includes("'xp-remote-type-v1'"));
  assert.ok(player.includes('remotePump')); // 排队顺序打
  assert.ok(player.includes('remoteInstance')); // 多 XP 页锁定一个
  assert.ok(player.includes('await typeText({text: job.text')); // 复用拼音打字模拟
  // 连按两下 Ctrl 执行下一条台词：物理按键才触发、进度共享同步面板，
  // 打进当前聚焦的任意输入框（QQ/百度搜索/地址栏等），双击已撤
  assert.ok(player.includes('execNextPresetLine'));
  assert.ok(player.includes("'xp-remote-preset-sel-v1'"));
  assert.ok(remote.includes("'xp-remote-preset-sel-v1'"));
  assert.ok(player.includes("e.key !== 'Control'")); // 双击 Ctrl 检测
  assert.ok(player.includes('focusedInput')); // 目标=当前聚焦输入框
  assert.ok(!player.includes("closest?.('.q0c-input')")); // 双击触发已撤
  assert.ok(!player.includes('e.detail !== 2')); // 不再拦双击选词
  assert.ok(player.includes('remoteTyping || playing || remoteQueue.length')); // 打字中不叠加
  assert.ok(remote.includes("e.key === PRESET_SEL_KEY")); // 面板同步选中行
  assert.ok(remote.includes('连按两下 Ctrl')); // 面板用法说明同步
  assert.ok(index.includes('js/director.js?v=15'));
  assert.ok(index.includes('js/start.js?v=104'));
});
