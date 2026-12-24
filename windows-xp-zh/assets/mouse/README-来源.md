# 真实办公鼠标录音（鼠标 click 音效）— 来源

## 来源

- 原始录音：Freesound 用户 Pixeliota 的真实办公鼠标录音
  https://freesound.org/people/Pixeliota/sounds/678248/
- 许可证：CC0（可商用，无需署名；此处仍记录出处）
- 入库日期：2026-12-24（老大在 6 组鼠标 click 候选中选定第 4 组「真实办公鼠标录音」）

## 处理

- 取 Freesound 预览 mp3 中一次完整 click，拆成按下（down）/ 松开（up）两段。
- 裁剪版峰值统一约 -3 dB（实测 down 峰值 -2.9 dB、up 峰值 -1.8 dB），方便与其它候选公平对比后直接入库。
- 入库时由候选裁剪版 `~/workspace/downloads/mouse-click-candidates/trimmed/g4-{down,up}.mp3`
  原样复制改名，未再转码；复制前后 SHA-256 一致（`cmp` 无差异）。

## 文件清单（2 个 MP3，合计 2,596 字节）

| 文件 | 大小 (B) | 时长 | SHA-256 |
| --- | ---: | ---: | --- |
| `mouse-down.mp3`（按下） | 1,298 | 0.045 s | `2320270d333689f111a0a752d043e809352b3d0d87d597301599a46dea45d316` |
| `mouse-up.mp3`（松开） | 1,298 | 0.050 s | `c2778957aa57e769551f4a28e1c8c7895c9c608b739b93322e1f2e80937bb69c` |

两文件均为 MP3、44.1 kHz、单声道，ffprobe 解码正常。

## 接入

- `js/mouse-sound.js` 全局检测鼠标活动：按下播 `mouse-down.mp3`、松开播 `mouse-up.mp3`，
  左/中/右键都响，拖拽移动不连响，触摸点屏不响；只中文系统生效，默认开启、无设置开关。
