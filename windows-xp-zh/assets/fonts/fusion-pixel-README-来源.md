# Fusion Pixel 12px 子集（QQ2009 点阵黑体：联系人/分组/资料卡）

- 来源：缝合像素字体 / Fusion Pixel Font，https://github.com/TakWolf/fusion-pixel-font
  Release `2026.09.01` 的 `fusion-pixel-font-12px-proportional-ttf-v2026.09.01.zip`，
  取其中 `fusion-pixel-12px-proportional-zh_hans.ttf`（12px、比例模式、简体中文、黑体风格）。
- 授权：SIL Open Font License 1.1（OFL-1.1），Copyright (c) 2022, TakWolf。
  允许使用、修改、再分发（含商用），字体本身不得单独出售。授权全文见
  `licenses-fusion-pixel/OFL.txt`；该字体由 Ark Pixel、Cubic 11、Galmuri 等拼合，
  各上游授权一并保留在 `licenses-fusion-pixel/` 下。
- 本文件 `fusion-pixel-12px-zh-hans-subset.woff2` 是子集化修改版（30,904 字节，892 字形）：
  保留 QQ 主面板好友昵称+签名、分组名与 [在线/总数] 用字、ASCII、常用汉字与常用符号，
  2026-12-25 扩子集补入资料卡全部卡面用字（17 位联系人昵称/签名/城市/空间说说/日志标题与时间、
  QQ空间/拍拍购物/会员加速中/离线/离开等固定文案），用 fontTools subset 转 woff2。原字体 7,001,608 字节。
- 缺字回退：∮、⊙、伱 三字原字体没有，CSS 字体栈回退到系统黑体显示，不乱码。
- 用途：QQ2009 主面板好友行昵称与签名（`.q0m-row .q0m-n/.q0m-s`）、分组名/计数/改名框
  （`.q0m-group-name/.q0m-group-count/.q0m-group-edit`）12px；好友资料卡全部文字（`.q0p-card`，
  内部 24px 等比缩一半显示 12px 点阵，昵称 24px 粗一档同点阵）。
  未选用 Zpix：其授权禁止对字体修改、转换、拆分（含子集化），不适合本项目公开仓库。
