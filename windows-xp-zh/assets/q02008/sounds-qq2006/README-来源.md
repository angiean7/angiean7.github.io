# QQ2006 音效素材

来源：GitHub 仓库 [mengkunsoft/QQ2006](https://github.com/mengkunsoft/QQ2006) 的 `sound/` 目录。
该仓库 README 说明素材全部从原版 QQ2006 安装包提取，版权归腾讯公司所有，仅供学习交流，请勿用于商业用途。

老大 2026-12-25 指示存入本仓库备用，暂未接线到功能（计划 QQ 新消息头像跳动提醒时用 `msg.mp3`）。

## 清单

| 文件 | 时长 | 大小 | 用途猜测 |
| --- | --- | --- | --- |
| Global.mp3 | 0.45s | 7,233 B | 全局提示音 |
| InputAlert.mp3 | 0.27s | 4,307 B | 输入提醒 |
| call.mp3 | 1.86s | 29,803 B | 语音/视频呼叫 |
| folder.mp3 | 0.66s | 10,577 B | 文件夹/分组展开 |
| msg.mp3 | 0.87s | 13,920 B | 新消息提醒（滴滴） |
| ring.mp3 | 1.86s | 29,803 B | 来电铃声 |
| security.mp3 | 1.63s | 26,041 B | 安全中心提示 |
| system.mp3 | 0.66s | 10,577 B | 系统提示 |

全部 MP3 128kbps。`call.mp3` 与 `ring.mp3`、`folder.mp3` 与 `system.mp3` 大小和时长相同，但 SHA-256 与解码音频哈希均不同，是不同录音，不是重复文件。
