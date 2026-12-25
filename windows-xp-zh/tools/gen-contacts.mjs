// 由 data/contacts.csv 生成 js/contacts-data.js（运行时数据源），并同步
// control.html 导演台好友下拉名单。改表后跑：node tools/gen-contacts.mjs
// 机制选型：构建生成而非运行时 fetch——本地 file://、空间、github.io
// 都直接读生成的 JS，不依赖网络/CORS；CSV 是唯一数据源，生成文件勿手改。
import {readFileSync, writeFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const csvText = readFileSync(join(root, 'data/contacts.csv'), 'utf8').replace(/^\uFEFF/, '');

// 标准 CSV 解析（引号转义、字段内逗号/换行）
function parseCsv(text) {
  const rows = [];
  let row = [], field = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"') {
        if (text[i + 1] === '"') { field += '"'; i++; }
        else quoted = false;
      } else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') { row.push(field); field = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(field); field = '';
      if (row.length > 1 || row[0] !== '') rows.push(row);
      row = [];
    } else field += c;
  }
  if (field !== '' || row.length) { row.push(field); rows.push(row); }
  return rows;
}

const NUMERIC = new Set(['member', 'vip_level',
  'red_diamond', 'red_diamond_level', 'yellow_diamond', 'yellow_diamond_level',
  'blue_diamond', 'blue_diamond_level', 'pink_diamond', 'pink_diamond_level',
  'green_diamond', 'green_diamond_level',
  'paipai', 'qzone', 'horn', 'phone', 'penguin_card', 'globe', 'qq_music',
  'level_sun', 'level_moon', 'level_star', 'online_days', 'upgrade_days']);

const [header, ...lines] = parseCsv(csvText);
const contacts = lines.map((cells, i) => {
  if (cells.length !== header.length)
    throw new Error(`contacts.csv 第${i + 2}行列数 ${cells.length} != 表头 ${header.length}`);
  const obj = {};
  header.forEach((key, j) => {
    obj[key] = NUMERIC.has(key) ? Number(cells[j] || 0) : cells[j];
  });
  return obj;
});
const ids = new Set(contacts.map(c => c.id));
if (ids.size !== contacts.length) throw new Error('contacts.csv id 有重复');
// QQ号固定唯一：account 纯数字且不重复，qzone_url 必须与 account 逐行一致，
// location（所在地，省+市）必填——生成/导演台都不改号。
const accounts = new Set(contacts.map(c => String(c.account)));
if (accounts.size !== contacts.length) throw new Error('contacts.csv account(QQ号) 有重复');
for (const c of contacts) {
  if (!['online', 'away', 'offline'].includes(c.status))
    throw new Error(`${c.id} status 非法：${c.status}`);
  if (c.member && !c.vip_level) throw new Error(`${c.id} member=1 但 vip_level=0`);
  if (!c.member && c.vip_level) throw new Error(`${c.id} member=0 但 vip_level=${c.vip_level}`);
  if (!/^\d+$/.test(String(c.account))) throw new Error(`${c.id} account 不是纯数字QQ号：${c.account}`);
  if (c.qzone_url !== `http://user.qzone.qq.com/${c.account}`)
    throw new Error(`${c.id} qzone_url 与 account 不一致：${c.qzone_url}`);
  if (!String(c.location || '').trim()) throw new Error(`${c.id} location(所在地) 为空`);
}

const out = `'use strict';
// 本文件由 tools/gen-contacts.mjs 从 data/contacts.csv 生成，勿手改。
// 改联系人数据请改 CSV 后重跑：node tools/gen-contacts.mjs
window.Q0_CONTACTS = ${JSON.stringify(contacts, null, 1)};
`;
writeFileSync(join(root, 'js/contacts-data.js'), out);

// 导演台下拉名单与 CSV 同步（测试人加（测试）后缀，与原名单一致）
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const options = contacts.map(c =>
  `      <option value="${c.id}">${esc(c.nickname)}${c.reply_pattern ? '（测试）' : ''}</option>`).join('\n');
const controlPath = join(root, 'control.html');
let control = readFileSync(controlPath, 'utf8');
for (const id of ['qqFriend', 'statusFriend']) {
  const re = new RegExp(`(<select id="${id}">)[\\s\\S]*?(</select>)`);
  if (!re.test(control)) throw new Error(`control.html 找不到 select#${id}`);
  control = control.replace(re, `$1\n${options}\n    $2`);
}
writeFileSync(controlPath, control);
console.log(`contacts-data.js 已生成：${contacts.length} 人，control.html 名单已同步`);
