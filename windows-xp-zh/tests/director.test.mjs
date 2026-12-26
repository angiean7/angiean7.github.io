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
    'deSegList', 'deAddSeg', 'deSteps', 'deAddGrid', 'deStickyBar',
    'deFileMenu', 'deActionList', 'deMsg'])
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

test('XP 端播放器：中文门控/假光标/打字/停止/状态回写/队列复用', () => {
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
  assert.ok(css.includes('.de-recording .de-grid')); // 录制中锁编辑区
  assert.ok(css.includes('.de-countdown-num')); // 大字倒计时
});

test('导演编辑器可爱易用：三步/分组大按钮/人话摘要/延迟档/粘性条', () => {
  const control = read('control.html');
  const editor = read('js/director-editor.js');
  const css = read('director-editor.css');
  assert.ok(control.includes('选 / 建分段') && control.includes('往段里加动作'));
  assert.ok(control.includes('预览或一键录制'));
  assert.ok(control.includes('剧本文件')); // 导出导入收进小菜单
  assert.ok(!control.includes('deNewType')); // 不再下拉+添加
  for (const g of ['💬 消息类', '🪟 窗口类', '🖱 操作类', '⏱ 等待'])
    assert.ok(editor.includes(g), g);
  assert.ok(editor.includes('data-add-type')); // 点大按钮直接加
  assert.ok(editor.includes('data-type-change')); // 卡内可换类型
  assert.ok(editor.includes('actionSummary')); // 人话摘要
  assert.ok(editor.includes('发来：') && editor.includes('打字发送'));
  assert.ok(editor.includes('等多久再做'));
  assert.ok(editor.includes('DELAY_CHIPS = [0, 500, 1000, 2000, 5000]'));
  assert.ok(editor.includes('点右边按钮加第一个动作')); // 空段大提示
  assert.ok(editor.includes('confirm(')); // 删除二次确认
  assert.ok(css.includes('position: sticky')); // 粘性大按钮条
  for (const cat of ['cat-msg', 'cat-window', 'cat-op', 'cat-wait'])
    assert.ok(css.includes(cat), cat);
  assert.ok(css.includes('.de-paw')); // 小爪印点缀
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
