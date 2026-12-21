# 憨批排队机 · 自定义皮肤二创分支

> 基于 [hanpi-live-queue](https://github.com/Axcxz1/hanpi-live-queue) 的第三方二创分支，非官方版本。
> 原项目作者：**B站UP 一个憨批_**（[B站主页](https://space.bilibili.com/3690970075891954)），原项目与本分支均遵循 MIT License。
>
> 本分支为 AI 辅助生成的二创版本：在原版代码基础上，由使用者以自然语言提出修改需求、AI 完成实现，并非原作者官方维护。
>
> 仓库：<https://github.com/AnonymousWMS/hanpi-live-queue>

## 原版核心功能

- 面向互动直播间的排队机：弹幕 / 礼物排队、大航海与礼物插队优先、粉丝团与灯牌门槛、SC 累计。
- 主播控制台与房管弹幕控队：下一位、过号、恢复、置顶、踢出、暂停排队、一键撤销。
- 拖拽调序、指定名次、取消置顶，队列持久化与并发安全。
- OBS 透明展示页与防白屏引导页，4 套内置主题与布局参数调节。
- 支持 B 站官方开放平台、B 站网页直连（扫码）与离线模拟适配器。

## 相对原版的改动

- **自定义皮肤存储**：新增 `overlay_themes` 表与 `app_state.overlay_custom_theme_id` 字段，启动时自动迁移旧数据库。
- **主题管理接口**：
  - `GET /api/admin/themes`：获取自定义皮肤列表；
  - `POST /api/admin/themes/install`：安装 / 更新皮肤（同名覆盖）并立即应用到 OBS；
  - `POST /api/admin/themes/delete`：删除皮肤，正在使用时回退到「星梦冰蓝」。
- **皮肤变量校验**：按变量白名单与字符规则校验，拒绝任意 CSS 注入。
- **管理台**：展示与切换自定义皮肤、删除自定义皮肤、上传皮肤 JSON 安装。
- **OBS 展示页**：注入自定义皮肤 CSS 变量，支持 `--panel-blur` 毛玻璃。
- **本机握手**：新增 `GET /api/local/handshake`，仅允许本机回环地址且携带 `X-Local-Handshake: skin-editor` 的请求访问，供皮肤编辑器自动发现并连接。
- **跨域与自动同步支持**：为皮肤编辑器开放必要跨域访问；当排队机与编辑器使用同名皮肤时，支持编辑器自动同步皮肤变量（不同步布局参数）。

## 快速开始

要求 Python 3.10+。

```bash
git clone -b hanpi-live-queue-AnoWMS https://github.com/AnonymousWMS/hanpi-live-queue.git
cd hanpi-live-queue
python -m pip install -r requirements.txt
cp config.example.json config.json   # 按需填写端口与固定令牌
python app.py
```

Windows 可使用 `启动憨批排队机.vbs`，或双击 `进入后台.bat` 打开管理台。

默认监听 `127.0.0.1:8000`（以 `config.json` 为准）：

- 管理台：`http://127.0.0.1:<port>/admin?token=<admin_token>`
- OBS 展示页：`http://127.0.0.1:<port>/overlay?token=<overlay_token>`

## 配合皮肤编辑器

皮肤编辑器位于同仓库的 [`skin-editor` 分支](https://github.com/AnonymousWMS/hanpi-live-queue/tree/skin-editor)。同时启动排队机与编辑器后，在编辑器点击「安装到排队机」即可自动握手并安装皮肤。

## 说明

- 本分支为 AI 辅助生成的二创版本，正式开播前请自行测试。
- 版本更新检查仍指向上游仓库；上游新版本不包含本分支的自定义皮肤改动，升级前请备份或合并。
- 问题与安全反馈请通过本仓库 [Issues](https://github.com/AnonymousWMS/hanpi-live-queue/issues) 联系维护者，请勿公开真实令牌或 `config.json`；若问题属于上游原版，也请反馈原作者。
- 原项目版权归 B站UP 一个憨批_（[@Axcxz1](https://github.com/Axcxz1)）及上游贡献者所有，原仓库：[Axcxz1/hanpi-live-queue](https://github.com/Axcxz1/hanpi-live-queue)。MIT License 与版权声明见 [LICENSE](LICENSE)。
- 本分支为个人非官方修改，原作者无需回应、背书或承担维护责任；如认为内容不妥，可通过 Issue 告知，我会配合调整或移除。