# Fusion Pixel 12px 子集（QQ2009 点阵黑体只留联系人和分组）

- 来源：缝合像素字体 / Fusion Pixel Font，https://github.com/TakWolf/fusion-pixel-font
  Release `2026.09.01` 的 `fusion-pixel-font-12px-proportional-ttf-v2026.09.01.zip`，
  取其中 `fusion-pixel-12px-proportional-zh_hans.ttf`（12px、比例模式、简体中文、黑体风格）。
- 授权：SIL Open Font License 1.1（OFL-1.1），Copyright (c) 2022, TakWolf。
  允许使用、修改、再分发（含商用），字体本身不得单独出售。授权全文见
  `licenses-fusion-pixel/OFL.txt`；该字体由 Ark Pixel、Cubic 11、Galmuri 等拼合，
  各上游授权一并保留在 `licenses-fusion-pixel/` 下。
- 本文件 `fusion-pixel-12px-zh-hans-subset.woff2` 是子集化修改版（29,520 字节，855 字形）：
  只保留 QQ 主面板 13 位好友昵称+签名、5 个分组名与 [在线/总数] 用字、ASCII、常用汉字与常用符号，
  用 fontTools subset 转 woff2。原字体 7,001,608 字节。
- 缺字回退：∮、⊙、伱 三字原字体没有，CSS 字体栈回退到系统黑体显示。
- 用途：仅 QQ2009 主面板好友行昵称与签名（`.q0m-row .q0m-n/.q0m-s`）、分组名/计数/改名框（`.q0m-group-name/.q0m-group-count/.q0m-group-edit`），12px。分组字挥/霍/奈/珍/惜原在子集外，已扩子集补入，5 组名无缺字。
  未选用 Zpix：其授权禁止对字体修改、转换、拆分（含子集化），不适合本项目公开仓库。
