# Quiet Light Theme for Antigravity (`antigravity-quiet-light-theme`)

仿照 Visual Studio Code 经典内置主题 **Quiet Light**（`theme-quietlight`，原色板由 Ian Beck `@onecrayon` 设计）打造的 Antigravity 静谧柔白浅色插件。

遵循 `chuanban-antigravity-theme-patch` 官方推荐的 **「社区可选插件」** 规范实现：**不修改任何船板 `core/` 内核文件**，通过 `user/` 标记块热挂载与独立原生主题插件部署，升级船板主仓库时 **100% 保留、零冲突、可随时一键卸载**。

---

## ✨ 配色与设计特点

- **经典 Quiet Light 视觉还原**：
  - 主画布 `#F5F5F5`、主文字 `#333333`
  - 薰衣草淡紫灰侧栏 `#EDEDF5`、纯白卡片 `#FFFFFF`、冷灰边框 `#C9D0D9`
  - 标志紫罗兰交互主色 `#705697` 与输入聚焦光晕 `#9769DC`
  - 经典语法高亮：字符串 `#448C27`、关键字/链接 `#4B69C6`、函数 `#AA3731`、类型/变量 `#7A3E9D`、常量/数字 `#9C5D27`
- **双模式无缝集成**：
  1. **船板 `user/` 扩展槽（推荐）**：在「系统设置 → 外观界面」的扩展设置框内新增独立的 **`QL` Quiet Light 配色** 开关与当前版本标识，保留船板全部字体、汉化、配额条与实时指标胶囊功能。
     - 开启后仅作用于**浅色模式**，夜间模式可继续自由搭配 `深色 / 暖纸深色 / 幽林深色`。
     - 点击船板顶部 7 格胶囊中的任意其他浅色预设（如 `🌱 草墨石砚`、`MO 莫兰迪`、`✳️ Absolutely！`、`A 原版配色`）时自动退出 Quiet Light，毫不打架。
     - **零静默联网 · 手动检查更新**：平时没有任何后台网络请求；仅在手动点击设置行旁的「检查更新」按钮时，只读拉取一次 GitHub 公开仓库 `plugin.json` 比对版本号（如网络或 CSP 受限，可直接点击提示打开 GitHub 仓库）。
  2. **Antigravity 原生插件槽**：同步部署至 `~/.gemini/config/plugins/quiet-light-theme/`，也可直接在原生主题列表选择。

---

## 🚀 安装、查看状态与卸载

前提：已安装 `Node.js >= 22`，并建议已安装 [`chuanban-antigravity-theme-patch`](https://github.com/Anarcadia/chuanban-antigravity-theme-patch) `>= 6.0.0`。

```bash
# 安装或更新（幂等写入 user/custom.{css,js} 标记块 + 部署原生插件；约 2.5s 自动热重载生效）
node install.mjs install --json

# 查看安装状态
node install.mjs status --json

# 无损卸载（仅剥离标记块并移除独立插件，不触碰其余 user/* 配置）
node install.mjs uninstall --json
```

> 若在 WSL 中操作 Windows 宿主客户端，请传入 `--target-dir "/mnt/c/Users/<Windows用户名>/.gemini/antigravity/theme-patch/user"`。
> 若仅想安装 Antigravity 原生插件而不写入船板 `user/` 目录，可加 `--no-user-slot`。

---

## 📜 开源协议与上游许可声明（MIT）

本项目整体以 **MIT License** 开源，并严格保留以下上游 MIT 开源项目的版权与许可声明（详见 [`LICENSE`](LICENSE) 与 [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md)）：

- **Visual Studio Code (`theme-quietlight`)** — Copyright (c) 2015 - present Microsoft Corporation ([MIT License](https://github.com/microsoft/vscode/blob/main/LICENSE.txt))
- **Quiet Light (`onecrayon/theme-quietlight-vsc`)** — Copyright (c) Ian Beck (`@onecrayon`) (MIT License)
- **Chuanban Antigravity Theme Patch (`Anarcadia/chuanban-antigravity-theme-patch`)** — 遵循其 `user/` 扩展槽契约与 Antigravity 18-seed / 18-syntax 插件规范 (MIT License)
