# 憨批排队机 · 自定义皮肤分支（hanpi-live-queue-AnoWMS）

> 请支持原作者：[一个憨批_]( https://github.com/Axcxz1)

这是基于 [hanpi-live-queue main 分支](https://github.com/AnonymousWMS/hanpi-live-queue/tree/main) 的副本分支。在保留原项目排队、OBS 展示、控制台等功能的基础上，新增了**自定义皮肤**、**皮肤 JSON 安装/删除**，以及与独立皮肤编辑器（`skin-editor` 分支）的**本机自动握手与自动同步**能力。（使用DeepSeek制作， **AI大人神了有感觉吗** ）

![管理台 OBS 展示布局与皮肤区域](docs/screenshots/copy-admin.jpg)


## 本分支新增功能

- **自定义皮肤存储**：新增 `overlay_themes` 表与 `app_state.overlay_custom_theme_id` 字段，启动时自动迁移旧数据库，不影响原有排队数据。
- **主题管理接口**
  - `GET /api/admin/themes`：获取自定义皮肤列表
  - `POST /api/admin/themes/install`：安装/更新皮肤（同名更新）并立即应用到 OBS
  - `POST /api/admin/themes/delete`：删除自定义皮肤；若正在使用则自动回退到「星梦冰蓝」
  - 皮肤变量按白名单与字符规则校验，拒绝任意 CSS 注入
- **管理台增强**
  - 主题网格展示已安装的自定义皮肤，点击即可切换
  - 自定义皮肤右上角提供 `×` 删除按钮
  - 新增「安装皮肤 JSON（来自皮肤编辑器）」入口
- **OBS 展示页增强**
  - 将自定义皮肤变量注入 `.overlay` 内联 CSS 变量
  - 支持毛玻璃 `--panel-blur`
- **本机自动握手**
  - 新增 `GET /api/local/handshake`，仅允许本机回环地址且携带 `X-Local-Handshake: skin-editor` 请求头的程序访问，返回端口与管理令牌
  - 皮肤编辑器可自动发现并连接本机排队机，无需手动填写地址和令牌
- **自动同步（配合编辑器）**
  - 当排队机与编辑器使用同名自定义皮肤时，编辑器修改皮肤变量会自动保存到本地 `skins.json`、自动安装到排队机并立即应用到 OBS
  - 仅同步皮肤变量，不同步字号、可见人数、滚动速度等布局参数
- **跨域支持**：为皮肤编辑器本地页面开放必要的跨域访问

## 快速开始

要求 Python 3.10+。

1. 安装依赖：

   ```bash
   pip install -r requirements.txt
   ```

2. 准备配置：复制 `config.example.json` 为 `config.json`，按需填写端口、`admin_token`、`overlay_token` 等（`config.json` 与数据库文件不会提交到仓库）。

3. 启动服务：

   ```bash
   python app.py
   ```

   Windows 也可以使用 `启动憨批排队机.vbs`。

4. 访问管理台与 OBS 展示页（端口以 `config.json` 为准，默认示例端口为 `6214`）：

   - 管理台：`http://127.0.0.1:6214/admin?token=<admin_token>`
   - OBS 展示页：`http://127.0.0.1:6214/overlay?token=<overlay_token>`

## 与皮肤编辑器联调

1. 同时启动本分支排队机与 `skin-editor` 分支的编辑器（默认 `http://127.0.0.1:8766/index.html`）。
2. 在编辑器中点击「安装到排队机」，编辑器会自动握手本机排队机并填入地址与令牌，点击「安装并应用」即可。
3. 当排队机当前主题与编辑器当前皮肤同名时，编辑器顶部会显示「自动同步已开启」，之后修改皮肤变量会自动保存、同步并应用到 OBS。

## 主要改动文件

- `app.py`：主题接口、本机握手接口、跨域支持
- `queue_core.py`：`overlay_themes` 表迁移、皮肤变量校验、安装/删除/列表逻辑、快照返回 `theme_id` 与 `custom_theme`
- `schema.sql`：新增 `overlay_themes` 表与 `overlay_custom_theme_id` 字段
- `static/overlay.html`：注入自定义皮肤变量与毛玻璃
- `static/admin.html`：自定义皮肤列表、删除按钮、皮肤 JSON 安装入口

## 说明

- 本分支的完整上游功能与文档请参考 [main 分支](https://github.com/AnonymousWMS/hanpi-live-queue/tree/main)。
- 皮肤编辑器位于同一仓库的 [skin-editor 分支](https://github.com/AnonymousWMS/hanpi-live-queue/tree/skin-editor)。
