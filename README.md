# OBS 皮肤编辑器（skin-editor）

> 衍生自 [hanpi-live-queue](https://github.com/Axcxz1/hanpi-live-queue) 的 OBS 展示页样式与 CSS 变量体系，非官方项目。
> 原作者：**B站UP 一个憨批_**（[B站主页](https://space.bilibili.com/3690970075891954)），遵循 MIT License。
>
> 本分支为 AI 辅助生成的二创版本：基于原版展示页变量，由使用者以自然语言提出需求、AI 完成编辑器实现，并非原作者官方维护。
>
> 仓库：<https://github.com/AnonymousWMS/hanpi-live-queue>

## 核心功能

- **可视化编辑**：颜色、渐变、圆角、模糊、分层阴影 / 发光、四个身份侧边条，覆盖原版 OBS 展示页的 CSS 变量。
- **实时预览**：380 / 540 / 720 宽度、透明棋盘格背景、多种模拟场景，修改变量立即生效。
- **布局参数预览**：字号、紧凑度、不透明度、可见人数、滚动速度、公告滚动方式、统计栏与徽章开关等，支持三套布局预设。
- **皮肤管理**：保存到本地 `skins.json`，支持新建、复制、重命名、保存、删除；内置 4 套只读主题；支持导入 / 导出 JSON 与复制 CSS 片段。
- **安装到排队机**：自动发现本机排队机并填入地址与令牌，一键安装或更新同名皮肤并立即应用到 OBS。
- **自动同步**：排队机与编辑器使用同名皮肤时，修改变量自动保存、同步并应用（仅同步皮肤变量，不同步布局参数）。
- **真实队列数据**：可只读拉取排队机 `/api/snapshot`，或粘贴快照 JSON 预览。

## 相对原版新增

- 原版仅提供 4 套固定主题，本分支新增独立的本地皮肤编辑器，可自定义并保存皮肤。
- 配套的排队机侧改动位于同仓库 [`hanpi-live-queue-AnoWMS` 分支](https://github.com/AnonymousWMS/hanpi-live-queue/tree/hanpi-live-queue-AnoWMS)。
- 本分支不包含排队机核心逻辑，也不修改原版排队功能。

## 启动

要求 Python 3.10+，仅使用标准库。

```bash
git clone -b skin-editor https://github.com/AnonymousWMS/hanpi-live-queue.git skin-editor
cd skin-editor
python server.py
```

打开 <http://127.0.0.1:8766/index.html>。默认监听 `127.0.0.1:8766`，可通过命令行参数调整端口，例如 `python server.py 8767`。Windows 可双击 `启动皮肤编辑器.bat`。

## 与排队机配合

需要运行 `hanpi-live-queue-AnoWMS` 分支的排队机，其提供以下接口并允许跨域访问：

- `GET /api/local/handshake`
- `GET /api/admin/themes`
- `POST /api/admin/themes/install`
- `POST /api/admin/themes/delete`
- `GET /api/snapshot`

编辑器会探测本机 `6200–6230`、`8000`、`8080` 端口自动发现排队机。仅当排队机当前自定义皮肤与编辑器当前皮肤同名时开启自动同步。


## 说明

- 本分支为 AI 辅助生成的二创版本，正式开播前请自行测试。
- 建议仅在本机使用，不要将 `8766` 端口暴露到公网或局域网。
- 版本更新检查仍指向上游仓库；上游新版本不包含本分支的自定义皮肤改动，升级前请备份或合并。
- 问题与安全反馈请通过本仓库 [Issues](https://github.com/AnonymousWMS/hanpi-live-queue/issues) 联系维护者，请勿公开真实令牌或 `config.json`；若问题属于上游原版，也请反馈原作者。
- 原项目版权归 B站UP 一个憨批_（[@Axcxz1](https://github.com/Axcxz1)）及上游贡献者所有，原仓库：[Axcxz1/hanpi-live-queue](https://github.com/Axcxz1/hanpi-live-queue)。MIT License 与版权声明见 [LICENSE](LICENSE)。
- 本分支为个人非官方修改，原作者无需回应、背书或承担维护责任；如认为内容不妥，可通过 Issue 告知，我会配合调整或移除。
