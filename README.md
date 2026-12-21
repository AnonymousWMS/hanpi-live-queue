# 憨批排队机 · 二创分支（自定义皮肤 + OBS 皮肤编辑器）

> **本项目是 [hanpi-live-queue](https://github.com/Axcxz1/hanpi-live-queue) 的第三方二创分支，并非官方版本。**
>
> 原项目作者：**B站UP 一个憨批_**  
> - B 站主页：<https://space.bilibili.com/3690970075891954>  
> - 原项目仓库：<https://github.com/Axcxz1/hanpi-live-queue>  
> - 原项目协议：[MIT License](https://github.com/Axcxz1/hanpi-live-queue/blob/main/LICENSE)（Copyright (c) 2026 B站UP 一个憨批_ / Live Queue contributors）
>
> 排队机的核心功能、协议适配、OBS 展示页、控制台、规则设计与文档均来自原作者及上游贡献者。本仓库仅在其基础上追加「自定义皮肤」与「独立皮肤编辑器」相关改动，所有二创改动同样以 MIT 协议发布，并保留原作者版权声明。若喜欢本项目，请优先支持原作者与原项目。
>
> 本仓库地址：<https://gitee.com/AnonymousWMS/hanpi-live-queue>

---

## 分支说明

本仓库包含 3 个分支，其中两个为二创分支，二者**配套使用**，并非同一条代码线的先后版本：

| 分支 | 用途 | 与上游 main 的关系 |
| --- | --- | --- |
| `main` | 上游原版代码（用于同步与对照） | 与原作者主线保持一致 |
| `hanpi-live-queue-AnoWMS` | 排队机本体：新增自定义皮肤、主题管理接口、皮肤编辑器本机握手与自动同步 | 基于 `main` 增量修改，保留原项目全部功能 |
| `skin-editor` | 独立的 OBS 皮肤可视化编辑器（本地网页应用） | 基于 `main` 提交，但**整棵目录树被替换为编辑器文件** |

> [!IMPORTANT]
> `skin-editor` 分支不是 `main` 的子目录，而是一个独立项目树。**请不要将其直接 merge 进 `main`**，否则会删除排队机原有文件。使用时请分别检出两个分支到不同目录，或按下方说明独立启动。

---

## 一、`hanpi-live-queue-AnoWMS` 分支：排队机侧改动

在完整保留原排队机功能的基础上新增：

### 1. 自定义皮肤存储

- 新增 SQLite 表 `overlay_themes`（`id` / `name` / `base_theme` / `vars_json` / 时间戳）。
- 新增 `app_state.overlay_custom_theme_id` 字段。
- 启动时自动迁移旧数据库，不影响既有排队数据与配置。

### 2. 主题管理接口

| 方法 | 路径 | 鉴权 | 说明 |
| --- | --- | --- | --- |
| `GET` | `/api/admin/themes` | 管理令牌 | 获取已安装的自定义皮肤列表 |
| `POST` | `/api/admin/themes/install` | 管理令牌 | 安装或更新皮肤（同名覆盖），安装后立即应用到 OBS |
| `POST` | `/api/admin/themes/delete` | 管理令牌 | 删除自定义皮肤；若正在使用则自动回退到「星梦冰蓝」 |

- 皮肤变量按白名单与字符规则校验，拒绝任意 CSS 注入。
- 皮肤以 `custom-` 前缀 ID 存储；`base_theme` 可为 `starlight` / `glass` / `cyber` / `gold`。

### 3. 管理台增强

- 主题网格展示已安装的自定义皮肤，点击即可切换。
- 自定义皮肤右上角提供删除按钮。
- 新增「安装皮肤 JSON（来自皮肤编辑器）」入口。

### 4. OBS 展示页增强

- 将当前自定义皮肤的 CSS 变量注入 `.overlay` 内联样式。
- 支持 `--panel-blur` 毛玻璃效果。
- 快照接口新增 `display.theme_id` 与 `display.custom_theme`。

### 5. 本机自动握手

- 新增 `GET /api/local/handshake`：
  - 仅允许本机回环地址访问；
  - 要求不携带 `Origin` 请求头，且携带 `X-Local-Handshake: skin-editor`；
  - 返回排队机端口、地址与管理令牌，供皮肤编辑器自动发现并连接。
- 为皮肤编辑器本地页面开放必要的跨域访问。

### 6. 快速开始

要求 Python 3.10+。

```bash
git clone -b hanpi-live-queue-AnoWMS https://gitee.com/AnonymousWMS/hanpi-live-queue.git
cd hanpi-live-queue
python -m pip install -r requirements.txt
cp config.example.json config.json   # 按需填写端口与固定令牌
python app.py
```

Windows 下也可使用 `启动憨批排队机.vbs` 启动，或双击 `进入后台.bat` 直接打开管理台。

默认配置示例监听 `127.0.0.1:8000`（以 `config.json` 为准）：

- 管理台：`http://127.0.0.1:<port>/admin?token=<admin_token>`
- OBS 展示页：`http://127.0.0.1:<port>/overlay?token=<overlay_token>`

其余配置、B 站接入、OBS 使用、规则与 Docker 部署请参考上游 `main` 分支的完整文档。

### 7. 主要改动文件

- `app.py`：主题接口、本机握手接口、跨域支持
- `queue_core.py`：`overlay_themes` 表迁移、皮肤变量校验、安装 / 删除 / 列表逻辑、快照返回皮肤信息
- `schema.sql`：新增 `overlay_themes` 表与 `overlay_custom_theme_id` 字段
- `static/overlay.html`：注入自定义皮肤变量与毛玻璃
- `static/admin.html`：自定义皮肤列表、删除按钮、皮肤 JSON 安装入口
- `README.md`：本分支说明
- `进入后台.bat`：Windows 快速打开管理台

---

## 二、`skin-editor` 分支：OBS 皮肤编辑器

独立的本地可视化皮肤编辑器，用于为排队机的 OBS 展示页创建、调整、预览和安装皮肤。编辑器与排队机主项目解耦，皮肤列表保存在本地 `skins.json` 中。

> 编辑器中的预览页样式、CSS 变量白名单与 4 套内置主题衍生自上游 `static/overlay.html`，遵循原项目 MIT 协议并保留原作者署名（B站UP 一个憨批_）。

> 该分支自带截图：`docs/screenshots/editor-main.jpg`

### 1. 功能

- **可视化编辑**：颜色取色器 + HEX / 透明度输入、渐变角度、圆角与模糊滑块、分层阴影 / 发光编辑器（支持多层外阴影与内阴影）。
- **统一侧边条**：总督 / 提督 / 舰长 / 礼物插队四个身份的侧边条可一键统一设置，徽章本身保持独立。
- **实时预览**：右侧 iframe 复刻 OBS 展示页，支持 380 / 540 / 720 宽度与棋盘格透明背景，修改任意变量立即生效。
- **布局参数预览**：整体字号、紧凑度、不透明度、可见人数、滚动速度、公告滚动方式、统计栏、徽章、备注前缀、保留区开关等；提供「紧凑窄框 / 标准竖栏 / 宽屏大字」预设。
- **本地皮肤列表**：皮肤保存在 `skins.json`，支持新建、复制、重命名、保存、删除，内置 4 套主题只读。
- **导入导出**：导入 / 导出皮肤 JSON，一键复制 `.overlay[data-theme="..."]` CSS 片段。
- **自动握手与自动同步**：打开「安装到排队机」会自动发现本机排队机并填入地址与令牌；当排队机与编辑器使用同名主题时，编辑皮肤变量会自动保存到 `skins.json`、自动同步并应用到 OBS（仅同步皮肤变量，不同步布局参数）。
- **真实队列数据**：可填写排队机地址与令牌只读拉取 `/api/snapshot`，也可粘贴快照 JSON 应用。

### 2. 目录结构

```text
（skin-editor 分支根目录）
├─ index.html              # 编辑器主页面
├─ editor.css              # 编辑器界面样式
├─ editor.js               # 皮肤管理、实时预览、自动同步、导入导出
├─ editor-ui.js            # 颜色 / 渐变 / 长度 / 阴影 / 布局控件
├─ presets.js              # 变量白名单与 4 套内置主题
├─ preview.html            # OBS 展示页预览 iframe
├─ preview.css             # 预览页样式
├─ preview.js              # 预览页渲染与模拟数据
├─ server.py               # 本地静态服务 + /api/skins + /api/queue/discover
├─ skins.json              # 本地皮肤列表
├─ 启动皮肤编辑器.bat       # Windows 启动脚本
└─ docs/screenshots/       # README 截图
```

### 3. 启动

要求 Python 3.10+，仅使用标准库。

```bash
git clone -b skin-editor https://gitee.com/AnonymousWMS/hanpi-live-queue.git skin-editor
cd skin-editor
python server.py
```

然后打开：<http://127.0.0.1:8766/index.html>

- 默认监听 `127.0.0.1:8766`，可通过命令行参数调整端口：`python server.py 8767`。
- Windows 可直接双击 `启动皮肤编辑器.bat`。

### 4. 与排队机配合

排队机需运行 `hanpi-live-queue-AnoWMS` 分支，提供以下接口并允许编辑器跨域访问：

- `GET /api/local/handshake`（仅本机、携带 `X-Local-Handshake: skin-editor` 头）
- `GET /api/admin/themes`
- `POST /api/admin/themes/install`
- `POST /api/admin/themes/delete`
- `GET /api/snapshot`

使用流程：

1. 同时启动 `hanpi-live-queue-AnoWMS` 分支的排队机与 `skin-editor` 分支的编辑器。
2. 在编辑器中点击「安装到排队机」，编辑器会自动握手本机排队机并填入地址与令牌，点击「安装并应用」即可。
3. 当排队机当前主题与编辑器当前皮肤同名时，编辑器顶部会显示「自动同步已开启」，之后修改皮肤变量会自动保存、同步并应用到 OBS。
4. 自动同步仅同步皮肤 CSS 变量；字号、可见人数、滚动速度等布局参数不会同步。

### 5. 皮肤变量白名单

变量名与排队机 `static/overlay.html` 的 CSS 变量保持一致，包括：

- 面板：`--panel-radius`、`--panel-blur`、`--panel-bg`、`--panel-border`、`--panel-shadow`、`--text-main`、`--empty-color`、`--divider`
- 公告栏：`--announce-bg`、`--announce-border`、`--announce-text`、`--announce-stroke`、`--announce-shadow`
- 统计栏：`--stats-accent`、`--stats-pink`
- 服务位：`--serving-bg`、`--serving-border`、`--serving-glow`、`--serving-label`、`--serving-dot`、`--number-color`、`--note-color`、`--amount-color`
- 身份徽章：`--governor-*`、`--admiral-*`、`--captain-*`、`--gift-*`、`--free-badge-bg`、`--free-badge-fg`
- 保留区：`--hold-title`、`--hold-row-bg`、`--hold-row-border`

---

## 三、两分支联调示意

```text
┌────────────────────────────┐        GET /api/local/handshake        ┌──────────────────────────────┐
│  skin-editor (8766)        │ ─────────────────────────────────────▶ │ hanpi-live-queue-AnoWMS      │
│  index.html / editor.js    │ ◀───────────────────────────────────── │ app.py / queue_core.py       │
│  server.py                 │        返回端口 + admin_token          │ OBS 展示页 / 管理台           │
│  skins.json                │                                        │ overlay_themes 表            │
│                            │  POST /api/admin/themes/install        │                              │
│                            │ ─────────────────────────────────────▶ │ 校验变量 → 写库 → 应用到 OBS  │
└────────────────────────────┘                                        └──────────────────────────────┘
```

---

## 四、注意事项

- 本项目为个人二创，改动主要围绕皮肤与编辑器，**未对上游全部功能与测试做系统性回归验证**；正式开播前请自行测试。
- 皮肤编辑器的 `/api/skins` 接口目前未校验请求来源，建议仅在本机使用，不要将 `8766` 端口暴露到公网或局域网。
- 排队机二创分支的跨域配置较宽松（`allow_origins=["*"]`），请妥善保管 `admin_token` / `overlay_token`，不要公开 `config.json` 或带令牌的完整 URL。
- `/api/local/handshake` 会向本机请求方返回管理令牌，请确保运行环境可信。
- 二创分支的版本更新检查仍指向上游 GitHub 仓库；上游新版本不包含本分支的自定义皮肤与握手改动，升级前请自行备份或合并。
- 发现安全问题请勿在公开 Issue 中披露利用细节、真实令牌或 `config.json`；请先通过本仓库 Gitee Issues 联系维护者。若漏洞同时存在于上游原版代码，也请按上游 `SECURITY.md` 反馈给原作者。
- 使用中如遇上游功能问题，请先对照上游 `main` 分支与原作者文档；与皮肤 / 编辑器相关的改动问题可在本仓库反馈。

---

## 五、版权与致谢

- **原项目**：[hanpi-live-queue](https://github.com/Axcxz1/hanpi-live-queue)  
- **原作者**：B站UP 一个憨批_（<https://space.bilibili.com/3690970075891954>）及上游贡献者  
- **开源协议**：MIT License，Copyright (c) 2026 B站UP 一个憨批_ (Live Queue contributors)  
- 本仓库的二创改动（自定义皮肤、主题接口、本机握手、OBS 皮肤编辑器）基于原项目衍生，同样遵循 MIT License 发布；原始版权声明与许可条款应随代码一并保留。
- 感谢原作者开源并持续维护排队机项目。如果本项目对你有帮助，请优先给原项目点 Star 并关注原作者。
