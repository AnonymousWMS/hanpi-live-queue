/* 皮肤编辑器：字段定义与内置主题预设（衍生自 hanpi-live-queue/static/overlay.html，原作者：B站UP 一个憨批_，MIT License） */
(function () {
  "use strict";

  // 变量白名单字段定义，与 hanpi-live-queue/static/overlay.html 的 CSS 变量保持一致
  const GROUPS = [
    {
      id: "panel", label: "面板与文字", fields: [
        { key: "--panel-radius", label: "面板圆角", type: "length", min: 0, max: 48, step: 1, unit: "px" },
        { key: "--panel-blur", label: "毛玻璃模糊（预览支持）", type: "length", min: 0, max: 24, step: 1, unit: "px" },
        { key: "--panel-bg", label: "面板背景", type: "gradient" },
        { key: "--panel-border", label: "面板边框", type: "color" },
        { key: "--panel-shadow", label: "面板阴影", type: "shadow" },
        { key: "--text-main", label: "主文字", type: "color" },
        { key: "--empty-color", label: "空状态文字", type: "color" },
        { key: "--divider", label: "分隔线", type: "color" },
      ]
    },
    {
      id: "announce", label: "顶部滚动说明", fields: [
        { key: "--announce-bg", label: "公告背景", type: "gradient" },
        { key: "--announce-border", label: "公告边框", type: "color" },
        { key: "--announce-text", label: "公告文字", type: "color" },
        { key: "--announce-stroke", label: "公告描边", type: "color" },
        { key: "--announce-shadow", label: "公告文字阴影", type: "color" },
      ]
    },
    {
      id: "stats", label: "顶部统计栏", fields: [
        { key: "--stats-accent", label: "强调色", type: "color" },
        { key: "--stats-pink", label: "装饰色（星标）", type: "color" },
      ]
    },
    {
      id: "serving", label: "正在服务位", fields: [
        { key: "--serving-bg", label: "服务位背景", type: "gradient" },
        { key: "--serving-border", label: "服务位边框", type: "color" },
        { key: "--serving-glow", label: "服务位发光", type: "shadow" },
        { key: "--serving-label", label: "服务位标签 / 编号", type: "color" },
        { key: "--serving-dot", label: "呼吸圆点", type: "color" },
        { key: "--number-color", label: "队列编号", type: "color" },
        { key: "--note-color", label: "备注文字", type: "color" },
        { key: "--amount-color", label: "金额 / 备注前缀", type: "color" },
      ]
    },
    {
      id: "identity-bars", label: "身份徽章 · 侧边条统一设置", fields: [
        {
          key: "__identity_bars",
          label: "统一侧边条颜色",
          type: "identityBars",
          targets: ["--governor-bar", "--admiral-bar", "--captain-bar", "--gift-bar"],
          names: ["总督", "提督", "舰长", "礼物插队"],
          hint: "只统一修改 4 个身份的侧边条，徽章背景与徽章文字保持不变。",
        },
      ]
    },
    {
      id: "governor", label: "身份徽章 · 总督", fields: [
        { key: "--governor-badge-bg", label: "徽章背景", type: "gradient" },
        { key: "--governor-badge-fg", label: "徽章文字", type: "color" },
      ]
    },
    {
      id: "admiral", label: "身份徽章 · 提督", fields: [
        { key: "--admiral-badge-bg", label: "徽章背景", type: "gradient" },
        { key: "--admiral-badge-fg", label: "徽章文字", type: "color" },
      ]
    },
    {
      id: "captain", label: "身份徽章 · 舰长", fields: [
        { key: "--captain-badge-bg", label: "徽章背景", type: "gradient" },
        { key: "--captain-badge-fg", label: "徽章文字", type: "color" },
      ]
    },
    {
      id: "gift", label: "身份徽章 · 礼物插队", fields: [
        { key: "--gift-badge-bg", label: "徽章背景", type: "gradient" },
        { key: "--gift-badge-fg", label: "徽章文字", type: "color" },
      ]
    },
    {
      id: "free", label: "身份徽章 · 粉丝", fields: [
        { key: "--free-badge-bg", label: "徽章背景", type: "color" },
        { key: "--free-badge-fg", label: "徽章文字", type: "color" },
      ]
    },
    {
      id: "hold", label: "过号保留区", fields: [
        { key: "--hold-title", label: "标题文字", type: "color" },
        { key: "--hold-row-bg", label: "行背景", type: "color" },
        { key: "--hold-row-border", label: "行边框", type: "color" },
      ]
    },
  ];

  // 星梦冰蓝：默认主题，也是其余内置主题的基底
  const BASE_VARS = {
    "--panel-alpha": "0.90",
    "--panel-radius": "18px",
    "--panel-blur": "0px",
    "--text-main": "#f8fbff",
    "--empty-color": "#dbeafe",
    "--panel-bg": "linear-gradient(135deg, rgba(48, 52, 114, var(--panel-alpha)), rgba(70, 48, 108, var(--panel-alpha)))",
    "--panel-border": "rgba(147, 229, 255, 0.72)",
    "--panel-shadow": "0 8px 26px rgba(20, 18, 58, 0.38), 0 0 14px rgba(147, 229, 255, 0.16), inset 0 1px 0 rgba(224, 247, 255, 0.34)",
    "--announce-bg": "linear-gradient(110deg, rgba(64, 54, 128, var(--panel-alpha)), rgba(132, 62, 112, var(--panel-alpha)))",
    "--announce-border": "rgba(253, 164, 175, 0.80)",
    "--announce-text": "#f0f9ff",
    "--announce-stroke": "rgba(6, 10, 26, 0.90)",
    "--announce-shadow": "rgba(0, 0, 0, 0.80)",
    "--stats-accent": "#93e5ff",
    "--stats-pink": "#fda4af",
    "--serving-bg": "linear-gradient(125deg, rgba(84, 56, 134, var(--panel-alpha)), rgba(124, 62, 104, var(--panel-alpha)) 55%, rgba(138, 96, 56, var(--panel-alpha)))",
    "--serving-border": "rgba(253, 230, 138, 0.95)",
    "--serving-glow": "0 0 24px rgba(253, 230, 138, 0.30), inset 5px 0 0 #fde68a, inset 0 1px 0 rgba(255, 250, 230, 0.35)",
    "--serving-label": "#fde68a",
    "--serving-dot": "#fda4af",
    "--number-color": "#bae6fd",
    "--note-color": "#dbeafe",
    "--amount-color": "#fde68a",
    "--governor-bar": "#fbbf24",
    "--governor-badge-bg": "linear-gradient(135deg, #dc2626, #f59e0b)",
    "--governor-badge-fg": "#fffbeb",
    "--admiral-bar": "#c084fc",
    "--admiral-badge-bg": "linear-gradient(135deg, #7c3aed, #a855f7)",
    "--admiral-badge-fg": "#ffffff",
    "--captain-bar": "#7dd3fc",
    "--captain-badge-bg": "linear-gradient(135deg, #0ea5e9, #6366f1)",
    "--captain-badge-fg": "#ffffff",
    "--gift-bar": "#fb7185",
    "--gift-badge-bg": "linear-gradient(135deg, #f43f5e, #a855f7)",
    "--gift-badge-fg": "#ffffff",
    "--free-badge-bg": "rgba(224, 242, 254, 0.22)",
    "--free-badge-fg": "#e0f2fe",
    "--hold-title": "#fbcfe8",
    "--hold-row-bg": "rgba(30, 32, 76, 0.56)",
    "--hold-row-border": "rgba(186, 230, 253, 0.30)",
    "--divider": "rgba(253, 164, 175, 0.65)",
  };

  const BUILTIN_THEMES = [
    { id: "starlight", name: "星梦冰蓝", colors: ["#93e5ff", "#fda4af", "#fde68a"], overrides: {} },
    {
      id: "glass", name: "雪白毛玻璃", colors: ["#ffffff", "#cbd5e1", "#0284c7"],
      overrides: {
        "--panel-radius": "16px",
        "--panel-blur": "10px",
        "--text-main": "#0f172a",
        "--empty-color": "#475569",
        "--panel-bg": "rgba(248, 250, 252, var(--panel-alpha))",
        "--panel-border": "rgba(148, 163, 184, 0.58)",
        "--panel-shadow": "0 8px 24px rgba(15, 23, 42, 0.16), inset 0 1px 0 rgba(255, 255, 255, 0.95)",
        "--announce-bg": "rgba(241, 245, 249, var(--panel-alpha))",
        "--announce-border": "rgba(14, 165, 233, 0.52)",
        "--announce-text": "#0f172a",
        "--announce-stroke": "rgba(255, 255, 255, 0.62)",
        "--announce-shadow": "rgba(15, 23, 42, 0.16)",
        "--stats-accent": "#0284c7",
        "--stats-pink": "#64748b",
        "--serving-bg": "linear-gradient(125deg, rgba(254, 249, 195, var(--panel-alpha)), rgba(255, 255, 255, var(--panel-alpha)))",
        "--serving-border": "rgba(245, 158, 11, 0.88)",
        "--serving-glow": "0 6px 20px rgba(245, 158, 11, 0.20), inset 5px 0 0 #f59e0b",
        "--serving-label": "#b45309",
        "--serving-dot": "#10b981",
        "--number-color": "#334155",
        "--note-color": "#475569",
        "--amount-color": "#b45309",
        "--captain-bar": "#0284c7",
        "--captain-badge-bg": "linear-gradient(135deg, #0284c7, #2563eb)",
        "--captain-badge-fg": "#ffffff",
        "--gift-bar": "#9333ea",
        "--gift-badge-bg": "linear-gradient(135deg, #9333ea, #db2777)",
        "--gift-badge-fg": "#ffffff",
        "--free-badge-bg": "rgba(15, 23, 42, 0.09)",
        "--free-badge-fg": "#334155",
        "--hold-title": "#334155",
        "--hold-row-bg": "rgba(226, 232, 240, 0.68)",
        "--hold-row-border": "rgba(148, 163, 184, 0.42)",
        "--divider": "rgba(100, 116, 139, 0.45)",
      }
    },
    {
      id: "cyber", name: "暗夜赛博", colors: ["#00f0ff", "#ff2e97", "#050812"],
      overrides: {
        "--panel-radius": "6px",
        "--text-main": "#ecfeff",
        "--empty-color": "#67e8f9",
        "--panel-bg": "rgba(5, 8, 18, var(--panel-alpha))",
        "--panel-border": "rgba(0, 240, 255, 0.78)",
        "--panel-shadow": "0 0 18px rgba(0, 240, 255, 0.18), inset 0 0 12px rgba(0, 240, 255, 0.08)",
        "--announce-bg": "linear-gradient(90deg, rgba(0, 44, 62, var(--panel-alpha)), rgba(58, 8, 52, var(--panel-alpha)))",
        "--announce-border": "rgba(255, 46, 151, 0.88)",
        "--announce-text": "#67e8f9",
        "--stats-accent": "#00f0ff",
        "--stats-pink": "#ff2e97",
        "--serving-bg": "linear-gradient(120deg, rgba(0, 56, 72, var(--panel-alpha)), rgba(64, 10, 56, var(--panel-alpha)))",
        "--serving-border": "#00f0ff",
        "--serving-glow": "0 0 26px rgba(0, 240, 255, 0.36), inset 5px 0 0 #ff2e97",
        "--serving-label": "#00f0ff",
        "--serving-dot": "#ff2e97",
        "--number-color": "#00f0ff",
        "--note-color": "#a5f3fc",
        "--amount-color": "#ff77c8",
        "--captain-bar": "#00f0ff",
        "--captain-badge-bg": "linear-gradient(90deg, #00c6ff, #0072ff)",
        "--captain-badge-fg": "#ffffff",
        "--gift-bar": "#ff2e97",
        "--gift-badge-bg": "linear-gradient(90deg, #ff2e97, #9d00ff)",
        "--gift-badge-fg": "#ffffff",
        "--free-badge-bg": "rgba(0, 240, 255, 0.14)",
        "--free-badge-fg": "#a5f3fc",
        "--hold-title": "#00f0ff",
        "--hold-row-bg": "rgba(0, 24, 42, 0.65)",
        "--hold-row-border": "rgba(0, 240, 255, 0.38)",
        "--divider": "rgba(255, 46, 151, 0.65)",
      }
    },
    {
      id: "gold", name: "暖金电竞", colors: ["#fcd34d", "#b45309", "#1e1810"],
      overrides: {
        "--panel-radius": "10px",
        "--text-main": "#fffbeb",
        "--empty-color": "#fde68a",
        "--panel-bg": "linear-gradient(135deg, rgba(32, 25, 16, var(--panel-alpha)), rgba(15, 12, 9, var(--panel-alpha)))",
        "--panel-border": "rgba(245, 196, 81, 0.72)",
        "--panel-shadow": "0 10px 26px rgba(0, 0, 0, 0.55), inset 0 1px 0 rgba(254, 240, 138, 0.28)",
        "--announce-bg": "linear-gradient(90deg, rgba(78, 54, 16, var(--panel-alpha)), rgba(32, 23, 12, var(--panel-alpha)))",
        "--announce-border": "rgba(251, 191, 36, 0.88)",
        "--announce-text": "#fef08a",
        "--stats-accent": "#fbbf24",
        "--stats-pink": "#f59e0b",
        "--serving-bg": "linear-gradient(125deg, rgba(118, 80, 18, var(--panel-alpha)), rgba(48, 34, 14, var(--panel-alpha)))",
        "--serving-border": "#fcd34d",
        "--serving-glow": "0 0 26px rgba(251, 191, 36, 0.36), inset 5px 0 0 #fcd34d",
        "--serving-label": "#fef08a",
        "--serving-dot": "#fbbf24",
        "--number-color": "#fbbf24",
        "--note-color": "#e7d7b9",
        "--amount-color": "#fef08a",
        "--captain-bar": "#38bdf8",
        "--captain-badge-bg": "linear-gradient(135deg, #0369a1, #0284c7)",
        "--captain-badge-fg": "#ffffff",
        "--gift-bar": "#fbbf24",
        "--gift-badge-bg": "linear-gradient(135deg, #d97706, #b45309)",
        "--gift-badge-fg": "#fffbeb",
        "--free-badge-bg": "rgba(251, 191, 36, 0.16)",
        "--free-badge-fg": "#fde68a",
        "--hold-title": "#fcd34d",
        "--hold-row-bg": "rgba(46, 36, 20, 0.64)",
        "--hold-row-border": "rgba(251, 191, 36, 0.36)",
        "--divider": "rgba(251, 191, 36, 0.55)",
      }
    },
  ];

  function mergeVars(overrides) {
    return Object.assign({}, BASE_VARS, overrides || {});
  }

  window.SKIN_EDITOR_DATA = {
    GROUPS,
    BASE_VARS,
    BUILTIN_THEMES: BUILTIN_THEMES.map(t => ({
      id: t.id,
      name: t.name,
      colors: t.colors,
      readonly: true,
      vars: mergeVars(t.overrides),
    })),
    mergeVars,
  };
})();
