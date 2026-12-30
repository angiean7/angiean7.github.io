# 联系人数据表 contacts.csv + QQ群表 groups.csv

QQ 好友的唯一数据源（17 人含测试 4 人）：主面板每行、资料卡全部字段、
聊天窗（头像/QQ秀/红名/离开标记/测试回复 pattern）、导演台好友名单
都由这张表生成。QQ群由 `groups.csv`（3 群+1 讨论组）生成：主面板群标签列表、
群聊窗成员表、导演台群消息名单都读它，成员引用 contacts.csv 的 id。

## 改表后生效流程

1. 编辑 `contacts.csv` / `groups.csv`（UTF-8，签名等含逗号字段用双引号包住，Excel/Numbers 可直接改存 CSV UTF-8）。
2. 在项目根目录跑生成脚本：`node tools/gen-contacts.mjs`
   - 生成 `js/contacts-data.js`（`window.Q0_CONTACTS` + `window.Q0_GROUPS`，运行时读它，本地/空间/github.io 都不用 fetch，file:// 也能开）；
   - 同步 `control.html` 导演台好友下拉名单 + 群消息区群/成员名单；
   - 校验列数、id 与 account(QQ号) 重复、status 合法、member 与 vip_level 一致、
   qzone_url 与 account 逐行一致、location 非空；群表校验成员/群主 id 存在、
   群主在成员里、群号固定唯一纯数字、群 id 不与联系人 id 撞，不合格报错不生成。
3. 刷新页面即生效。`js/contacts-data.js` 是生成文件，不要手改。

运行时覆盖（不改表）：导演台切好友状态存 localStorage `q0-friend-status`，
覆盖表里 `status` 列，刷新保留；分组改名存 `q0-main-groups`，覆盖 `group` 列显示名。
空分组「陌生人」表里没有行，由代码在末尾补（改名同样持久化）。

## 列说明

- `id` 唯一键（c0…c15、star），导演台/未读/状态覆盖都按它对人，改名别改 id。
- `nickname/account`（QQ号，固定唯一、纯数字，生成与导演台都不改号）
  `/group_id/group/status`（online/away/offline）/`avatar`
  （assets/q02008/avatars-classic/ 下文件名）/`signature`/`qqshow`
  （assets/q02008/qqshow/ 下 GIF 文件名，资料卡与聊天窗共用）。
- `member` 1=QQ会员（红企鹅标志+红名），`vip_level` 会员等级（非会员 0）。
  样例会员 3 人：眉庄VIP1、-恋☆梦-VIP2、秒回小雪 VIP1。
- 钻石：`red/yellow/blue/pink/green_diamond` 1/0 有无，`*_level` 等级 1-3（无钻 0）。
  资料卡底部图标按列逐个显隐（只排有的、左对齐挨着排，无数字等级角标）。
- 业务图标显隐：`paipai`（拍橙+拍蓝两图标）/`qzone`（空间星）/`horn`（喇叭）/
  `phone`（手机QQ）/`penguin_card`（企鹅名片）/`globe`（地球）；`qq_music` 预留列（暂无对应底部图标）。
  底部第一个红企鹅只看 `member`，末尾右箭头恒显示。
- `location` 所在地（省+市，如「河北 石家庄」，直辖市写「北京市」；资料卡城市行读它）
  `/weather`（sun/cloud）/`level_sun/level_moon/level_star`（等级太阳月亮星星个数）/
  `online_days` 总天数/`upgrade_days` 会员加速天数（只会员显示）/
  `space_mood` 空间说说/`space_log_title` 最新日志标题/`space_log_time` 日志时间。
- `qzone_url` 个人空间首页链接，固定 `http://user.qzone.qq.com/`+该行 account，
  资料卡点 QQ空间标签/底排空间星、IE 输此地址都打开该好友空间首页。
- `reply_pattern` 测试人延时回复：fast 秒回 / slow 慢回 / pig 连发三条 /
  away-test 离开自动回复测试；普通好友留空不自动回复（离开状态的自动回复看 status=away）。

## 群表 groups.csv 列说明

- `id` 群唯一键（grp-anime/grp-class/grp-game），未读 pending 键为 `group:<id>`，
  不与联系人 id 撞；`name` 群名；`number` 群号（固定唯一、纯数字）。
- `avatar` 群头像文件名（assets/q02008/avatars-classic/ 下，托盘闪烁用它；
  主面板群行与群窗顶部显示前 4 位成员头像 2×2 拼图）。
- `members` 成员联系人 id 分号分隔（如 `c0;c1;c6`），顺序即成员表同状态内序；
  群主由 `owner_id` 指定（须在 members 里），成员表群主置顶带「群主」标记。
- `announcement` 群公告（群窗右栏「群动态」白框读它；讨论组为主题说明）。
- `type` group=普通群 / discussion=讨论组：主面板群页顶部「QQ群/讨论组」
  子标签分开列（我的QQ群[3]/我的讨论组[1]），双击同开群聊窗，讨论组
  标题「讨论组：主题-××讨论组」、右栏只有讨论成员。
- 样例 3 群：动漫交流群 20 人（群主( ´Д`)玉･~~）、老同学群 5 人（群主乖乖猪╭⌒☆）、
  游戏开黑群 5 人含测试人（群主88886666）；讨论组 1 个：周末补番讨论组
  6 人（在线含离开 4 人）。群[在线/总数]按成员 status 算，
  离开算在线；自己发群消息后测试 pattern 成员按 pattern 回复，
  普通群随机一位在线成员延时日常回复。群行头像为照参考图高清重绘的默认双人头像（左男生米黄衣/右女生粉红衣，
  assets/q02008/group/group-avatar.png 256px，托盘未读/任务栏/群窗标题头
  统一用它，讨论组同款）+灰皇冠抠图；`avatar` 列保留作经典头像记录。
  群行右键菜单：发送群组消息/查看群组资料/修改备注名称（行内改名存
  localStorage `q0-group-remark`）真功能，其余暂不支持弹窗。
