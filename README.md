# OBS 皮肤编辑器（skin-editor）

> 作者：[AnonymousWMS](https://github.com/AnonymousWMS)

独立的本地可视化皮肤编辑器，用于为 [hanpi-live-queue](https://github.com/AnonymousWMS/hanpi-live-queue) 的 OBS 展示页创建、调整、预览和安装皮肤。编辑器与排队机主项目解耦，皮肤列表直接保存在本地 `skins.json` 文件中。

![OBS 皮肤编辑器主界面](docs/screenshots/editor-main.jpg)

## 功能

- **可视化编辑**：颜色取色器 + HEX/透明度输入、渐变角度、圆角与模糊滑块、分层阴影/发光编辑器（支持多层外阴影与内阴影）。
- **统一侧边条**：总督 / 提督 / 舰长 / 礼物插队四个身份的侧边条可一键统一设置，徽章本身保持独立。
- **实时预览**：右侧 iframe 复刻 OBS 展示页，支持 380 / 540 / 720 宽度与棋盘格透明背景，修改任意变量立即生效。
- **布局参数预览**：整体字号、紧凑度、不透明度、可见人数、滚动速度、公告滚动方式、统计栏、徽章、备注前缀、保留区开关等；提供「紧凑窄框 / 标准竖栏 / 宽屏大字」预设。
- **本地皮肤列表**：皮肤保存在 `skins.json`，支持新建、复制、重命名、保存、删除，内置 4 套主题只读。
- **导入导出**：导入/导出皮肤 JSON，一键复制 `.overlay[data-theme="..."]` CSS 片段。
- **自动握手与自动同步**：打开「安装到排队机」会自动发现本机排队机并填入地址与令牌；当排队机与编辑器使用同名主题时，编辑皮肤变量会自动保存到 `skins.json`、自动同步并应用到 OBS（仅同步皮肤变量，不同步布局参数）。
- **真实队列数据**：可填写排队机地址与令牌只读拉取 `/api/snapshot`，也可粘贴快照 JSON 应用。

## 目录结构

```text
skin-editor/
├─ index.html              # 编辑器主页面
├─ editor.css              # 编辑器界面样式
├─ editor.js               # 皮肤管理、实时预览、自动同步、导入导出
├─ editor-ui.js            # 颜色/渐变/长度/阴影/布局控件
├─ presets.js              # 变量白名单与 4 套内置主题
├─ preview.html            # OBS 展示页预览 iframe
├─ preview.css             # 预览页样式
├─ preview.js              # 预览页渲染与模拟数据
├─ server.py               # 本地静态服务 + /api/skins + /api/queue/discover
├─ skins.json              # 本地皮肤列表
├─ 启动皮肤编辑器.bat       # Windows 启动脚本
└─ docs/screenshots/       # README 截图
```

## 启动

要求 Python 3.10+，仅使用标准库。

Windows 双击 `启动皮肤编辑器.bat`，或在目录中执行：

```bash
python server.py
```

然后打开：<http://127.0.0.1:8766/index.html>

默认监听 `127.0.0.1:8766`，可通过环境变量 `PORT` 调整端口。

## 与排队机配合

- 排队机需提供 `/api/local/handshake`（仅本机、携带 `X-Local-Handshake: skin-editor` 头）、`/api/admin/themes`、`/api/admin/themes/install`、`/api/admin/themes/delete`、`/api/snapshot`，并允许编辑器跨域访问。
- 编辑器启动后会探测本机 `6200–6230`、`8000`、`8080` 端口，自动发现并连接排队机。
- 安装皮肤时按名称更新同名皮肤，并立即应用到 OBS。
- 自动同步仅同步皮肤 CSS 变量；字号、可见人数、滚动速度等布局参数不会同步。

## 皮肤变量白名单

变量名与 `hanpi-live-queue/static/overlay.html` 的 CSS 变量保持一致，包括：

- 面板：`--panel-radius`、`--panel-blur`、`--panel-bg`、`--panel-border`、`--panel-shadow`、`--text-main`、`--empty-color`、`--divider`
- 公告栏：`--announce-bg`、`--announce-border`、`--announce-text`、`--announce-stroke`、`--announce-shadow`
- 统计栏：`--stats-accent`、`--stats-pink`
- 服务位：`--serving-bg`、`--serving-border`、`--serving-glow`、`--serving-label`、`--serving-dot`、`--number-color`、`--note-color`、`--amount-color`
- 身份徽章：`--governor-*`、`--admiral-*`、`--captain-*`、`--gift-*`、`--free-badge-bg`、`--free-badge-fg`
- 保留区：`--hold-title`、`--hold-row-bg`、`--hold-row-border`
