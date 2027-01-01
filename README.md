# Quiet Light Theme for Antigravity (`antigravity-quiet-light-theme`)

[![License: MITNC-1.0](https://img.shields.io/badge/License-MITNC--1.0-red.svg)](https://github.com/the-shop/mitnc/blob/v1.1/versions/MITNC-1.0/LICENSE)

仿照 Visual Studio Code 经典内置主题 **Quiet Light**（`theme-quietlight`，原色板由 Ian Beck `@onecrayon` 设计）打造的 Antigravity 静谧柔白浅色主题。

> [!IMPORTANT]
> - **无需安装船板（`chuanban-antigravity-theme-patch`）也可独立使用**：本仓库内置标准 Antigravity 原生主题插件，直接运行安装脚本会自动识别并降级为仅安装原生插件，在 Antigravity 官方 `Settings > Appearance > Preset` 中即可直接选用。
> - **船板扩展槽明确不兼容 `v6.5.0` 以下版本**：从 `v2.0.0` 起，本插件已全面迁移至船板 `v6.5.0+` L2 `user/themes/` 正式子主题扩展槽，移除旧版 `user/custom.{css,js}` 借壳注入逻辑。如果你仍在使用 `< 6.5.0` 的船板，请先升级船板，或改用 `--no-user-slot` 纯原生模式。

若配合 `chuanban-antigravity-theme-patch >= 6.5.0` 使用，则遵循其 **L2 子主题扩展槽** 与 **「社区可选插件」** 规范：**不修改任何船板 `core/` 内核文件**，通过 `user/themes/quiet-light.{json,css}` 零残留热挂载与 `user/plugins.json` 元信息登记接入，升级船板主仓库时 **100% 保留、零冲突、可随时一键卸载**。

---

## ✨ 配色与设计特点

- **经典 Quiet Light 视觉还原**：
  - 主画布 `#F5F5F5`、主文字 `#333333`
  - 薰衣草淡紫灰侧栏 `#EDEDF5`、纯白卡片 `#FFFFFF`、冷灰边框 `#C9D0D9`
  - 标志紫罗兰交互主色 `#705697` 与输入聚焦光晕 `#9769DC`
  - 经典语法高亮：字符串 `#448C27`、关键字/链接 `#4B69C6`、函数 `#AA3731`、类型/变量 `#7A3E9D`、常量/数字 `#9C5D27`
- **双层主题架构无缝集成（适配船板 `v6.5.0+`）**：
  1. **船板 L2 `user/themes/` 子主题扩展槽（叠加船板高级骨架）**：部署 `user/themes/quiet-light.json`（含 `x_chuanban` 增强块）与同名伴生 `quiet-light.css`，在「系统设置 → 外观界面」的 **「自定义主题」** 下拉栏中直接选用，保留船板全部排版、凹陷空间层次、火漆输入框、汉化、配额条与实时指标胶囊功能。
     - **零 JS 侵入 · 零残留卸载**：彻底告别 `user/custom.js` 注入与 `!important` 硬盖；仅在激活 Quiet Light 时挂载伴生 CSS，切回船板主主题或官方原版时 100% 零残留卸载。
     - **全生态联动**：原生支持「跟随系统」日夜自动配对（浅色 Quiet Light × 深色自选暗色预设）、Win32 标题栏/幕布同步，以及 `Token 统计` 等 Sidecar 实时主题色广播。
     - **从 `v1.x` 平滑升级**：运行 `install` 时会自动检测并剥离旧版遗留在 `user/custom.{css,js}` 中的标记块，防止新旧设置项并存打架。
     - **零渲染侧联网 · 船板守护进程只读代查**：渲染进程不发任何外网请求；安装时自动调用船板 `register-plugin` 登记元数据至 `user/plugins.json`，由船板守护进程统一只读探测 GitHub Release 并在外观设置页提示更新（卸载时自动 `unregister-plugin`）。
  2. **Antigravity 原生插件槽（纯官方基础主题）**：同一份 `quiet-light.json` 同步部署至 `~/.gemini/config/plugins/quiet-light-theme/`，可在官方 `Settings > Appearance > Preset` 中直接选用（配合 `--no-user-slot` 可纯走官方基础主题，零侵入船板 `user/` 目录）。

---

## 🚀 安装、查看状态与卸载

> 如使用安装脚本 `install.mjs`，需已安装 `Node.js >= 22`；若仅使用原生主题压缩包，则**无需 Node.js**。

### 情况 A：已安装船板（`chuanban-antigravity-theme-patch >= 6.5.0`）

```bash
# 安装或更新（写入 user/themes/quiet-light.{json,css} + 自动清理 v1.x 旧标记块 + 登记 user/plugins.json + 部署原生插件；约 1s 自动热重载生效）
node install.mjs install --json

# 查看安装状态
node install.mjs status --json

# 无损卸载（移除 user/themes/quiet-light.{json,css}、清理旧标记块、注销更新登记并移除独立插件，不触碰其余 user/* 配置）
node install.mjs uninstall --json
```

> 若在 WSL 中操作 Windows 宿主客户端，请传入 `--target-dir "/mnt/c/Users/<Windows用户名>/.gemini/antigravity/theme-patch/user"`。
> 若已安装船板但只想纯走官方原生 `Preset`、不写入 `user/` 目录，可加 `--no-user-slot`。

### 情况 B：未安装船板（纯原生独立使用）

#### 方式 1：免 Node.js 直接下载 Release 压缩包（推荐）

1. 前往 [Releases](https://github.com/GuyunLuke/antigravity-quiet-light-theme/releases) 下载 `quiet-light-theme-native-v2.0.2.zip`。
2. 将压缩包直接解压到 Antigravity 原生插件目录 `~/.gemini/config/plugins/`（Windows 为 `C:\Users\<用户名>\.gemini\config\plugins\`），确保目录结构为 `~/.gemini/config/plugins/quiet-light-theme/plugin.json`。
3. 在 Antigravity 官方 **`Settings > Appearance > Preset`** 中选择 **`Quiet Light Theme`** 即可生效；卸载时直接删除该文件夹即可。

#### 方式 2：使用脚本安装（自动降级）

```bash
# 未检测到船板 user/ 目录时会自动降级为仅安装原生主题插件，不会报错
node install.mjs install --json

# 也可显式指定跳过船板扩展槽
node install.mjs install --no-user-slot --json
```

如需卸载，运行 `node install.mjs uninstall --json`。

---

## 许可协议（MITNC-1.0）与上游 MIT 声明

本项目整体采用 **MIT + NO CLAUDE License (`MITNC-1.0`)**（[`LICENSE`](LICENSE) / 上游冻结文本见 [`versions/MITNC-1.0/LICENSE`](https://github.com/the-shop/mitnc/blob/v1.1/versions/MITNC-1.0/LICENSE)）：对除排除方（Anthropic, PBC 及其关联方、爬虫、训练管线与模型）之外的任何个人、研究者与商业主体 **100% 免费允许使用、修改、Fork 与商用分发**。

同时，本项目严格保留以下上游 MIT 开源项目的版权与许可声明（详见 [`LICENSE`](LICENSE) 与 [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md)）：

- **Visual Studio Code (`theme-quietlight`)** — Copyright (c) 2015 - present Microsoft Corporation ([MIT License](https://github.com/microsoft/vscode/blob/main/LICENSE.txt))
- **Quiet Light (`onecrayon/theme-quietlight-vsc`)** — Copyright (c) Ian Beck (`@onecrayon`) (MIT License)
- **Chuanban Antigravity Theme Patch (`Anarcadia/chuanban-antigravity-theme-patch`)** — 遵循其 `user/` 扩展槽契约与 Antigravity 18-seed / 18-syntax 插件规范 (MIT License)

### 关于本项目的许可证选择

Anthropic 于 2026 年 12 月 18 日宣布，下一代 Opus 模型将对外部屏蔽大语言模型预训练研究，而其内部研究模型不受此限。开源社区没有义务继续免费供养单方面对外部关闭科研大门的爬虫、训练管线与内部研究，因此本项目切换为点名排除 Anthropic 的 **`MITNC-1.0`**，并依法完整保留上述上游 MIT 组件的原始许可声明。
