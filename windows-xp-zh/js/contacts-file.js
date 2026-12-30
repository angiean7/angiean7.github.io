'use strict';
(() => {
  // 好友联系人可编辑文件：我的文档/个人/好友联系人.txt，一行一个好友，
  // 记事本编辑保存后重开 QQ（或刷新）生效。格式：
  //   昵称 | QQ号 | 分组 | 状态 | 签名
  // 状态填 在线/离开/离线（也认 online/away/offline）；# 开头是注释，
  // 空行忽略。按 QQ 号匹配原联系人（头像/钻/等级等其余资料保留），
  // 新行新增好友，删行删好友，行序即列表顺序。格式写错整份回退
  // 原数据并气泡提示，不崩。只中文版播种/生效。
  const FILE_ID = 'txt-contacts';
  const FILE_NAME = '好友联系人.txt';
  const STATUS_IN = {'在线': 'online', '离开': 'away', '离线': 'offline',
    online: 'online', away: 'away', offline: 'offline'};
  const STATUS_OUT = {online: '在线', away: '离开', offline: '离线'};

  const render = contacts => [
    '# QQ 好友联系人，一行一个好友，改完保存后重开 QQ 生效。',
    '# 格式：昵称 | QQ号 | 分组 | 状态 | 签名（状态填 在线/离开/离线）',
    '# 新增一行就是新增好友，删掉一行就是删除好友，# 开头是注释。',
    '',
    ...contacts.map(c => [c.nickname, c.account, c.group,
      STATUS_OUT[c.status] || '离线', c.signature || ''].join(' | '))
  ].join('\n') + '\n';

  // 解析文本 -> {rows} 或 {error:'第N行...'}。rows: {nickname,account,group,status,signature}
  function parse(text) {
    const rows = [], seen = new Set();
    const lines = String(text ?? '').split(/\r?\n/);
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line || line.startsWith('#')) continue;
      const parts = line.split('|').map(s => s.trim());
      const [nickname, account = '', group = '', statusRaw = '', ...rest] = parts;
      const signature = rest.join(' | ');
      if (!nickname) return {error: `第 ${i + 1} 行没有昵称`};
      if (account && !/^\d{5,12}$/.test(account))
        return {error: `第 ${i + 1} 行 QQ 号「${account}」不对，应是 5-12 位数字`};
      if (account && seen.has(account))
        return {error: `第 ${i + 1} 行 QQ 号 ${account} 重复了`};
      if (account) seen.add(account);
      const status = statusRaw ? STATUS_IN[statusRaw] : 'offline';
      if (!status) return {error: `第 ${i + 1} 行状态「${statusRaw}」不对，填 在线/离开/离线`};
      rows.push({nickname, account, group: group || '我的好友', status, signature});
    }
    if (!rows.length) return {error: '文件里一个好友都没有'};
    return {rows};
  }

  // 把解析行合并到原联系人表：QQ 号命中保留其余资料只改核心字段；
  // 新行克隆一份默认资料（头像轮换）；分组名沿用原 group_id，新分组新 id。
  function applyRows(base, rows) {
    const byAccount = new Map(base.map(c => [String(c.account), c]));
    const groupIds = new Map(base.map(c => [c.group, c.group_id]));
    let newGroup = 0, newUser = 0;
    return rows.map((row, i) => {
      const old = row.account ? byAccount.get(row.account) : null;
      if (!groupIds.has(row.group)) groupIds.set(row.group, 'g-file-' + (++newGroup));
      const merged = old ? {...old} : {
        ...(base[0] || {}), id: 'u-file-' + (++newUser),
        avatar: 'avatar-' + String((i % 17) + 1).padStart(2, '0') + '.jpg',
        member: 0, vip_level: 0, location: '', space_mood: '',
        space_log_title: '', space_log_time: '', reply_pattern: ''
      };
      merged.nickname = row.nickname;
      if (row.account) merged.account = row.account;
      merged.group = row.group;
      merged.group_id = groupIds.get(row.group);
      merged.status = row.status;
      merged.signature = row.signature;
      merged.qzone_url = 'http://user.qzone.qq.com/' + (merged.account || '');
      return merged;
    });
  }

  window.Q0_CONTACTS_FILE = {FILE_ID, FILE_NAME, render, parse, applyRows};

  const XP = window.XP;
  if (!XP || !XP.zhEdition || !Array.isArray(window.Q0_CONTACTS)) return;
  const base = window.Q0_CONTACTS;
  const state = XP.state;

  // 首次播种到 我的文档/个人（个人文件夹不在了就放我的文档），删了不恢复。
  // 播种内容记在 state.contactsFileSeed：文件与播种一致=没改过，名单
  // 数据更新时自动刷新成新版（不然旧 txt 会盖住新联系人）；改过就保留，
  // 只气泡提示名单有更新。无播种记录的旧存档按未改过处理，刷新一次。
  const fresh = render(base);
  if (!state.contactsFileAdded) {
    if (!state.files.some(f => f.id === FILE_ID)) {
      const personal = state.files.find(f => f.id === 'folder-personal' && !f.deleted);
      state.files.push({id: FILE_ID, name: FILE_NAME, type: 'text',
        parent: personal ? 'folder-personal' : 'documents',
        content: fresh, modified: Date.now()});
    }
    state.contactsFileAdded = true;
    state.contactsFileSeed = fresh;
    XP.persist();
  } else {
    const f = state.files.find(x => x.id === FILE_ID && !x.deleted);
    if (f && f.content !== fresh) {
      if (!state.contactsFileSeed || f.content === state.contactsFileSeed) {
        f.content = fresh;
        f.modified = Date.now();
        state.contactsFileSeed = fresh;
        XP.persist();
      } else if (state.contactsFileSeed !== fresh) {
        state.contactsFileSeed = fresh;
        XP.persist();
        XP.notify('好友联系人', 'QQ 名单有更新，但好友联系人.txt 是你改过的，雪美没动它；想用新名单就删掉这个文件再刷新。');
      }
    } else if (f && state.contactsFileSeed !== fresh) {
      state.contactsFileSeed = fresh;
      XP.persist();
    }
  }

  const file = () => state.files.find(f => f.id === FILE_ID && !f.deleted);
  let lastContent = null, lastError = null;
  function applyFromFile(announce) {
    const f = file();
    if (!f || f.content === lastContent) return;
    lastContent = f.content;
    const {rows, error} = parse(f.content);
    if (error) {
      window.Q0_CONTACTS = base;
      if (announce || error !== lastError)
        XP.notify('好友联系人', `格式有误（${error}），QQ 联系人保持原样，改好保存即可。`);
      lastError = error;
      return;
    }
    lastError = null;
    window.Q0_CONTACTS = applyRows(base, rows);
    if (announce) XP.notify('好友联系人', '已保存，重开 QQ 后联系人按新文件显示。');
  }
  applyFromFile(false);
  // 记事本保存（或任何文件变动）后校验并提示；QQ 主面板数据在打开时
  // 读取 window.Q0_CONTACTS，重开即生效。
  document.addEventListener('xp-files-changed', () => applyFromFile(true));
})();
