import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const source = read('js/contacts-file.js');
const base = [
  {id: 'c0', nickname: '眉庄', account: '385741845', group_id: 'g1', group: '挥霍，青春。',
   status: 'online', avatar: 'avatar-01.jpg', signature: '旧签名', member: 1, vip_level: 1},
  {id: 'c1', nickname: '夜未央', account: '276419308', group_id: 'g1', group: '挥霍，青春。',
   status: 'away', avatar: 'avatar-02.jpg', signature: '哥抽的不是烟', member: 0, vip_level: 0}
];
function boot() {
  const context = vm.createContext({window: {Q0_CONTACTS: structuredClone(base)}});
  vm.runInContext(source, context);
  return context.window.Q0_CONTACTS_FILE;
}

test('render seeds one human-editable line per friend', () => {
  const api = boot();
  const text = api.render(base);
  assert.match(text, /# 格式：昵称 \| QQ号 \| 分组 \| 状态 \| 签名/);
  assert.match(text, /眉庄 \| 385741845 \| 挥霍，青春。 \| 在线 \| 旧签名/);
  assert.match(text, /夜未央 \| 276419308 \| 挥霍，青春。 \| 离开 \| 哥抽的不是烟/);
});

test('parse + apply edits nickname/signature/group/status, keeps other profile data', () => {
  const api = boot();
  const {rows, error} = api.parse(
    '# 注释\n\n新名字 | 385741845 | 新分组 | 离线 | 新签名\n夜未央 | 276419308 | 挥霍，青春。 | online | 哥抽的不是烟\n');
  assert.equal(error, undefined);
  const out = api.applyRows(base, rows);
  assert.equal(out.length, 2);
  assert.equal(out[0].id, 'c0');
  assert.equal(out[0].nickname, '新名字');
  assert.equal(out[0].signature, '新签名');
  assert.equal(out[0].group, '新分组');
  assert.equal(out[0].status, 'offline');
  assert.equal(out[0].avatar, 'avatar-01.jpg');
  assert.equal(out[0].member, 1);
  assert.equal(out[1].group_id, 'g1');
});

test('new line adds a friend, deleted line removes one', () => {
  const api = boot();
  const {rows} = api.parse('眉庄 | 385741845 | 挥霍，青春。 | 在线 | 旧签名\n新人 | 12345678 | 我的好友 | 在线 | 大家好\n');
  const out = api.applyRows(base, rows);
  assert.equal(out.length, 2);
  assert.equal(out[1].nickname, '新人');
  assert.equal(out[1].account, '12345678');
  assert.match(out[1].avatar, /^avatar-\d\d\.jpg$/);
});

test('bad format reports the line instead of producing rows', () => {
  const api = boot();
  assert.match(api.parse('眉庄 | abc | 组 | 在线 | 签').error, /第 1 行 QQ 号/);
  assert.match(api.parse('眉庄 | 385741845 | 组 | 睡觉 | 签').error, /第 1 行状态/);
  assert.match(api.parse('甲 | 12345678 | 组 | 在线 |\n乙 | 12345678 | 组 | 在线 |').error, /重复/);
  assert.match(api.parse('# 只有注释\n').error, /一个好友都没有/);
});

test('wiring: file seeds into 个人 and QQ re-reads contacts on open', () => {
  const html = read('index.html'), main = read('js/q0-main.js');
  assert.match(html, /js\/contacts-file\.js\?v=2/);
  assert.ok(html.indexOf('contacts-file.js') > html.indexOf('contacts-data.js'));
  assert.ok(html.indexOf('contacts-file.js') < html.indexOf('q0-main.js'));
  assert.match(source, /parent: personal \? 'folder-personal' : 'documents'/);
  assert.match(source, /contactsFileAdded/);
  // 未改过的播种 txt 随名单数据自动刷新，改过的保留+提示
  assert.match(source, /contactsFileSeed/);
  assert.match(source, /f\.content === state\.contactsFileSeed/);
  assert.match(source, /名单有更新，但好友联系人\.txt 是你改过的/);
  assert.match(main, /function refreshContacts\(\)/);
  assert.match(main, /refreshContacts\(\);\n    const st = STATUS/);
});
