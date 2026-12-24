# 羊驼轴（Alpaca）键盘敲击音效 — 来源

## 来源

- 取自仓库：https://github.com/wormforce/battuta （顶层 `audio/alpaca/`，浏览器版音效）
- 音频样本源头：Thomas Lai 的 kbsim（https://github.com/tplai/kbsim）
- 许可证：MIT License（battuta 仓库本体 MIT；其 README 注明浏览器版音频样本来自 kbsim，依照 MIT License 再分发）
- 本地克隆路径：`~/workspace/downloads/battuta/audio/alpaca/`
- 入库日期：2026-12-24（老大试听后选定羊驼轴）

## 状态

- 仅作素材库素材保存，**未接入任何代码**（未改 JS/CSS/HTML），未 commit、未同步空间，等整批确认。
- 复制时保持 `press/`、`release/` 子目录与原文件名，未做转码或剪辑；复制前后文件数、大小、SHA-256 校验一致（`diff -r` 无差异）。

## 文件清单（12 个 MP3，音频文件合计 26,310 字节）

### press/（按下，8 个）

| 文件 | 大小 (B) | SHA-256 |
| --- | ---: | --- |
| `press/GENERIC_R0.mp3` | 2,088 | `a9c99a85e884c567c5480ec1fbb74ec4b3874766f36a994ef327a7f046066e17` |
| `press/GENERIC_R1.mp3` | 2,088 | `4d6ea7c764cd652e2841795630027a6e862fd6a23749f0a48192e8f61c02afe9` |
| `press/GENERIC_R2.mp3` | 2,088 | `ee2d4f2c47c256f11aabbf3284e1ba7f1d70e12ec211b1c7a7c48d58584fbacc` |
| `press/GENERIC_R3.mp3` | 2,088 | `57e29520a382bb45a37f76ba38adb7cfd006b760c98c8d7dba2380efa75777d7` |
| `press/GENERIC_R4.mp3` | 2,088 | `21f13df227df7360dceb168d8b571e3af6cfa310c56a388c068a1b9c0e959775` |
| `press/SPACE.mp3` | 2,506 | `48e48452cad30f7aeaecebe19a7314e77d7cb28fd471b6c30cf81a899542ea7f` |
| `press/ENTER.mp3` | 2,506 | `c0dea75600a9fe288bada040ccfcfd60c9ae0e1563c73e59163f073eef68cf75` |
| `press/BACKSPACE.mp3` | 2,506 | `bcbe69320a16639ebbf487615af4844d98c1431f4ed48e3115aae91931244a94` |

### release/（回弹，4 个）

| 文件 | 大小 (B) | SHA-256 |
| --- | ---: | --- |
| `release/GENERIC.mp3` | 2,088 | `2585ceae9f0aac668bc67c6c3c5ec11e64cf3f8cd6dc6486d8de31bde6751eb6` |
| `release/SPACE.mp3` | 2,088 | `79a95ffc290b935b00e441bebd81d4a05a863a244bca643254144d919b97aedd` |
| `release/ENTER.mp3` | 2,088 | `f18e83f468aaba6daa88ae418e4ad60bf3b0b4be2f56d30901278acf417a3851` |
| `release/BACKSPACE.mp3` | 2,088 | `d06aa6a2dd02a2621a74e14cd23235c142fa31c2ed81ecaac3f09d7084447d44` |

## 用途说明

- `press/GENERIC_R0`–`R4`：普通键按下声 5 个变体，可轮换/随机播放避免重复感。
- `press/SPACE` / `ENTER` / `BACKSPACE`：空格、回车、退格大键按下声。
- `release/*`：对应按键松开的回弹声。
