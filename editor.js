/* 皮肤编辑器主逻辑：衍生自 hanpi-live-queue 的展示页变量体系（原作者：B站UP 一个憨批_，MIT License） */
(function () {
  "use strict";

  const DATA = window.SKIN_EDITOR_DATA;
  const UI = window.SkinEditorUI;
  const STORAGE_KEY = "hanpi-skin-editor-v1";
  const LAYOUT_STORAGE_KEY = "hanpi-skin-editor-layout-v1";
  const LAYOUT_PRESETS = {
    compact: {
      ui_scale: 72, font_size: 16, name_font_size: 18, badge_font_size: 11,
      stats_font_size: 14, visible_count: 6, hold_visible_count: 3,
      announcement_font_size: 16, width: 380,
    },
    standard: {
      ui_scale: 100, font_size: 22, name_font_size: 23, badge_font_size: 14,
      stats_font_size: 20, visible_count: 10, hold_visible_count: 4,
      announcement_font_size: 22, width: 540,
    },
    large: {
      ui_scale: 112, font_size: 28, name_font_size: 30, badge_font_size: 18,
      stats_font_size: 25, visible_count: 8, hold_visible_count: 4,
      announcement_font_size: 28, width: 720,
    },
  };

  const DEFAULT_DISPLAY = {
    font_size: 23,
    name_font_size: 23,
    badge_font_size: 14,
    stats_font_size: 22,
    announcement_font_size: 22,
    announcement_scroll: "auto",
    show_stats: true,
    show_badge: true,
    show_note_prefix: false,
    ui_scale: 100,
    visible_count: 12,
    hold_visible_count: 4,
    scroll_speed: 24,
    opacity: 90,
    show_hold_queue_on_overlay: true,
    hold_title: "过号保留区",
  };

  const $ = id => document.getElementById(id);
  const clamp = (value, low, high) => Math.min(high, Math.max(low, value));

  let customSkins = [];
  let activeId = "starlight";
  let draftVars = {};
  let draftName = "";
  let dirty = false;
  let display = Object.assign({}, DEFAULT_DISPLAY);
  let scenario = "normal";
  let realSnapshot = null;
  let previewWidth = 540;
  let backdrop = "checker";
  let previewCounts = { main: 0, hold: 0 };
  let layoutRows = {};
  let storageMode = "local";
  let saveChain = Promise.resolve();
  let toastTimer = null;
  let autoSync = {
    enabled: false, base: "", token: "", themeName: "", statusKey: "",
    busy: false, pending: false, timer: null, refreshing: false,
  };
  const BUILTIN_THEME_NAMES = {
    starlight: "星梦冰蓝", glass: "雪白毛玻璃", cyber: "暗夜赛博", gold: "暖金电竞",
  };

  const esc = value => String(value == null ? "" : value)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");

  function uid() {
    return "custom-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  }

  function toast(message, isError) {
    const el = $("toast");
    el.textContent = message;
    el.classList.toggle("error", Boolean(isError));
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 2600);
  }

  function allSkins() {
    return DATA.BUILTIN_THEMES.concat(customSkins);
  }

  function findSkin(id) {
    return allSkins().find(skin => skin.id === id);
  }

  function sanitizeVars(vars) {
    const out = {};
    Object.keys(vars || {}).forEach(key => {
      if (key.indexOf("--") === 0 && typeof vars[key] === "string") out[key] = vars[key];
    });
    return out;
  }

  function uniqueName(base) {
    const names = new Set(allSkins().map(skin => skin.name));
    let name = base;
    let index = 2;
    while (names.has(name)) { name = base + " " + index; index++; }
    return name;
  }

  function skinColors(skin) {
    if (skin.colors && skin.colors.length) return skin.colors;
    const vars = skin.vars || {};
    const keys = ["--stats-accent", "--panel-border", "--text-main"];
    return keys.map(key => UI.parseColor(vars[key] || "#93e5ff").hex);
  }

  function applyStoredData(data) {
    if (!data || typeof data !== "object") return;
    const list = Array.isArray(data.skins) ? data.skins
      : (Array.isArray(data.customSkins) ? data.customSkins : []);
    customSkins = list
      .filter(skin => skin && typeof skin.id === "string" && typeof skin.name === "string"
        && skin.vars && typeof skin.vars === "object")
      .map(skin => ({
        id: skin.id,
        name: String(skin.name).slice(0, 24),
        readonly: false,
        vars: Object.assign({}, DATA.BASE_VARS, sanitizeVars(skin.vars)),
      }));
    if (typeof data.activeId === "string" && findSkin(data.activeId)) activeId = data.activeId;
  }

  function updateStorageInfo() {
    const el = $("storageInfo");
    if (!el) return;
    if (storageMode === "file") {
      el.textContent = "存储方式：本地文件 skins.json（修改即时写入）";
      el.className = "storage-info file";
    } else {
      el.textContent = "存储方式：浏览器 localStorage（请用启动脚本打开以写入本地 skins.json）";
      el.className = "storage-info local";
    }
  }

  async function loadStorage() {
    let data = null;
    try {
      const response = await fetch("/api/skins", { cache: "no-store" });
      const type = response.headers.get("content-type") || "";
      if (response.ok && type.indexOf("application/json") !== -1) {
        data = await response.json();
        storageMode = "file";
      }
    } catch (_) { /* 非本地服务模式，回退浏览器存储 */ }
    if (!data) {
      storageMode = "local";
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) data = JSON.parse(raw);
      } catch (_) { data = null; }
    }
    applyStoredData(data);
    updateStorageInfo();
  }

  function saveStorage() {
    const payload = { version: 1, activeId, skins: customSkins };
    if (storageMode === "file") {
      const body = JSON.stringify(payload);
      saveChain = saveChain.then(async () => {
        try {
          const response = await fetch("/api/skins", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body,
          });
          if (!response.ok) throw new Error("HTTP " + response.status);
        } catch (error) {
          toast("写入本地 skins.json 失败：" + (error.message || "未知错误"), true);
        }
      });
      return;
    }
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch (_) { toast("本地存储不可用，请使用导出 JSON 备份", true); }
  }

  function renderSkinList() {
    $("skinList").innerHTML = allSkins().map(skin => {
      const dots = skinColors(skin).map(color =>
        '<i style="background:' + esc(color) + '"></i>').join("");
      const copyBtn = skin.readonly
        ? '<button type="button" class="mini" data-copy="' + esc(skin.id) + '">复制</button>' : "";
      return '<div class="skin-item' + (skin.id === activeId ? " active" : "") +
        '" data-id="' + esc(skin.id) + '">' +
        '<span class="skin-dots">' + dots + "</span>" +
        '<span class="skin-name">' + esc(skin.name) + "</span>" +
        '<span class="tag">' + (skin.readonly ? "内置" : "自定义") + "</span>" +
        copyBtn + "</div>";
    }).join("");
  }

  function renderNameRow() {
    const skin = findSkin(activeId);
    $("skinName").value = draftName;
    $("btnDelete").hidden = !skin || skin.readonly;
    $("btnSave").textContent = (skin && skin.readonly) ? "另存为自定义皮肤" : "保存";
  }

  function updateDirtyUI() {
    $("dirtyBadge").hidden = !dirty;
  }

  function markDirty() {
    if (!dirty) {
      dirty = true;
      updateDirtyUI();
    }
  }

  function renderControls() {
    const container = $("controls");
    const openStates = {};
    Array.from(container.querySelectorAll("details.group")).forEach(details => {
      const id = details.getAttribute("data-group-id");
      if (id) openStates[id] = details.open;
    });
    container.innerHTML = "";
    DATA.GROUPS.forEach((group, index) => {
      const details = document.createElement("details");
      details.className = "group";
      details.setAttribute("data-group-id", group.id);
      details.open = openStates[group.id] !== undefined
        ? openStates[group.id]
        : (index < 3 || group.id === "identity-bars");
      const summary = document.createElement("summary");
      summary.textContent = group.label;
      details.appendChild(summary);
      const body = document.createElement("div");
      body.className = "group-body";
      group.fields.forEach(field => {
        if (field.type === "identityBars") {
          const currentValues = Object.assign({}, DATA.BASE_VARS, draftVars);
          const row = UI.buildIdentityBarsRow(
            field,
            currentValues,
            value => {
              field.targets.forEach(key => { draftVars[key] = value; });
              markDirty();
              sendPreview();
              scheduleAutoSync();
            },
            () => {
              field.targets.forEach(key => { draftVars[key] = DATA.BASE_VARS[key] || ""; });
              markDirty();
              renderControls();
              sendPreview();
              scheduleAutoSync();
              toast("已恢复各身份默认侧边条");
            }
          );
          body.appendChild(row);
          return;
        }
        const current = draftVars[field.key] != null
          ? draftVars[field.key] : (DATA.BASE_VARS[field.key] || "");
        const row = UI.buildFieldRow(
          field,
          current,
          value => {
            draftVars[field.key] = value;
            markDirty();
            sendPreview();
            scheduleAutoSync();
          },
          () => {
            draftVars[field.key] = DATA.BASE_VARS[field.key] || "";
            markDirty();
            renderControls();
            sendPreview();
            scheduleAutoSync();
            toast("已恢复默认：" + field.label);
          }
        );
        body.appendChild(row);
      });
      details.appendChild(body);
      container.appendChild(details);
    });
  }

  function loadLayoutSettings() {
    try {
      const raw = localStorage.getItem(LAYOUT_STORAGE_KEY);
      if (!raw) return;
      const data = JSON.parse(raw);
      if (data && data.display && typeof data.display === "object") {
        Object.keys(DEFAULT_DISPLAY).forEach(key => {
          if (data.display[key] !== undefined) display[key] = data.display[key];
        });
      }
      if (typeof data.scenario === "string") scenario = data.scenario;
      if ([380, 540, 720].includes(data.previewWidth)) previewWidth = data.previewWidth;
      if (["checker", "dark", "light"].includes(data.backdrop)) backdrop = data.backdrop;
    } catch (_) { /* 忽略损坏的布局设置 */ }
  }

  function saveLayoutSettings() {
    try {
      localStorage.setItem(LAYOUT_STORAGE_KEY, JSON.stringify({
        display, scenario, previewWidth, backdrop,
      }));
    } catch (_) { /* 本地存储不可用时仅本次预览生效 */ }
  }

  function syncLayoutRow(field, value) {
    const row = layoutRows[field.key];
    if (!row) return;
    const range = row.querySelector('input[type="range"]');
    const number = row.querySelector('input[type="number"]');
    const select = row.querySelector("select");
    const check = row.querySelector('input[type="checkbox"]');
    const text = row.querySelector('input[type="text"]');
    if (range) range.value = String(value);
    if (number) number.value = String(value);
    if (select) select.value = value;
    if (check) check.checked = Boolean(value);
    if (text && document.activeElement !== text) text.value = value == null ? "" : String(value);
  }

  function updateSpeedHint() {
    const warn = $("speedWarning");
    if (!warn) return;
    const speed = Number(display.scroll_speed) || 0;
    const mainLimit = Number(display.visible_count) || 12;
    const holdLimit = Number(display.hold_visible_count) || 4;
    const hiddenMain = Math.max(0, previewCounts.main - mainLimit);
    const hiddenHold = display.show_hold_queue_on_overlay !== false
      ? Math.max(0, previewCounts.hold - holdLimit) : 0;
    if (speed === 0 && (hiddenMain || hiddenHold)) {
      const parts = [];
      if (hiddenMain) parts.push("主等待区有 " + hiddenMain + " 人被隐藏");
      if (hiddenHold) parts.push((display.hold_title || "过号保留区") + "有 " + hiddenHold + " 人被隐藏");
      warn.textContent = "注意：当前滚动速度为 0，OBS 中 " + parts.join("、")
        + "（网页源无滚轮，无法查看超出人数）。";
      warn.hidden = false;
    } else {
      warn.hidden = true;
      warn.textContent = "";
    }
  }

  function handleLayoutChange(field, value) {
    if (field.key === "font_size") {
      const base = clamp(Number(value) || 23, 12, 48);
      display.font_size = base;
      display.name_font_size = clamp(Math.round(base * 1.05), 14, 60);
      display.badge_font_size = clamp(Math.round(base * 0.62), 10, 40);
      display.stats_font_size = clamp(Math.round(base * 0.88), 12, 48);
      ["name_font_size", "badge_font_size", "stats_font_size"].forEach(key => {
        const target = UI.DISPLAY_FIELDS.find(item => item.key === key);
        if (target) syncLayoutRow(target, display[key]);
      });
    } else {
      display[field.key] = value;
    }
    updateSpeedHint();
    saveLayoutSettings();
    sendPreview();
  }

  function renderLayoutControls() {
    const container = $("layoutControls");
    container.innerHTML = "";
    layoutRows = {};
    const basic = document.createElement("div");
    const advancedFields = UI.DISPLAY_FIELDS.filter(field => field.advanced);
    UI.DISPLAY_FIELDS.filter(field => !field.advanced).forEach(field => {
      const row = UI.buildLayoutRow(field, display[field.key], value => handleLayoutChange(field, value));
      layoutRows[field.key] = row;
      basic.appendChild(row);
    });
    container.appendChild(basic);
    if (advancedFields.length) {
      const details = document.createElement("details");
      details.className = "layout-advanced";
      const summary = document.createElement("summary");
      summary.textContent = "高级单独微调（一般无需修改）";
      details.appendChild(summary);
      const body = document.createElement("div");
      body.className = "layout-advanced-body";
      advancedFields.forEach(field => {
        const row = UI.buildLayoutRow(field, display[field.key], value => handleLayoutChange(field, value));
        layoutRows[field.key] = row;
        body.appendChild(row);
      });
      details.appendChild(body);
      container.appendChild(details);
    }
  }

  function setPreviewWidth(width) {
    previewWidth = [380, 540, 720].includes(Number(width)) ? Number(width) : 540;
    $("previewFrameWrap").style.width = previewWidth + "px";
    Array.from($("widthSeg").querySelectorAll("button")).forEach(item => {
      item.classList.toggle("active", Number(item.getAttribute("data-width")) === previewWidth);
    });
  }

  function applyLayoutPreset(mode) {
    const preset = LAYOUT_PRESETS[mode];
    if (!preset) return;
    Object.keys(preset).forEach(key => {
      if (key !== "width") display[key] = preset[key];
    });
    setPreviewWidth(preset.width);
    UI.DISPLAY_FIELDS.forEach(field => syncLayoutRow(field, display[field.key]));
    updateSpeedHint();
    saveLayoutSettings();
    sendPreview();
    const names = { compact: "紧凑窄框", standard: "标准竖栏", large: "宽屏大字" };
    toast("已应用布局预设：" + names[mode]);
  }

  function buildPreviewDisplay() {
    return Object.assign({}, display, {
      hold_title: display.hold_title
        || (realSnapshot && realSnapshot.display && realSnapshot.display.hold_title)
        || "过号保留区",
    });
  }

  function sendPreview() {
    const frame = $("previewFrame");
    if (!frame || !frame.contentWindow) return;
    frame.contentWindow.postMessage({
      type: "skin-preview",
      vars: draftVars,
      display: buildPreviewDisplay(),
      scenario,
      snapshot: realSnapshot,
    }, "*");
  }

  function loadSkin(id, force) {
    const skin = findSkin(id);
    if (!skin) return;
    if (!force && dirty && !confirm("当前皮肤有未保存修改，切换将丢弃修改，是否继续？")) return;
    activeId = id;
    draftVars = Object.assign({}, skin.vars);
    draftName = skin.name;
    dirty = false;
    renderSkinList();
    renderNameRow();
    renderControls();
    updateDirtyUI();
    sendPreview();
    if (autoSync.base) refreshAutoSync();
  }

  function duplicateSkin(sourceId) {
    const source = findSkin(sourceId);
    if (!source) return;
    const skin = {
      id: uid(),
      name: uniqueName(source.name + " 副本"),
      readonly: false,
      vars: Object.assign({}, source.vars),
    };
    customSkins.push(skin);
    activeId = skin.id;
    saveStorage();
    loadSkin(skin.id, true);
    toast("已复制为自定义皮肤：" + skin.name);
  }

  function newSkin() {
    const skin = {
      id: uid(),
      name: uniqueName("新皮肤"),
      readonly: false,
      vars: Object.assign({}, draftVars),
    };
    customSkins.push(skin);
    activeId = skin.id;
    saveStorage();
    loadSkin(skin.id, true);
    toast("已新建皮肤：" + skin.name);
  }

  function saveSkin() {
    const skin = findSkin(activeId);
    let name = ($("skinName").value || "").trim().slice(0, 24);
    if (!name) {
      toast("请先填写皮肤名称", true);
      $("skinName").focus();
      return;
    }
    if (skin && !skin.readonly) {
      skin.name = name;
      skin.vars = Object.assign({}, draftVars);
      draftName = name;
      dirty = false;
      saveStorage();
      renderSkinList();
      renderNameRow();
      updateDirtyUI();
      toast(storageMode === "file" ? "皮肤已保存到 skins.json" : "皮肤已保存到浏览器本地");
      refreshAutoSync();
      return;
    }
    if (skin && skin.readonly && name === skin.name) name = uniqueName(skin.name + " 副本");
    const created = {
      id: uid(),
      name,
      readonly: false,
      vars: Object.assign({}, draftVars),
    };
    customSkins.push(created);
    activeId = created.id;
    draftName = name;
    dirty = false;
    saveStorage();
    renderSkinList();
    renderNameRow();
    renderControls();
    updateDirtyUI();
    sendPreview();
    toast("已另存为自定义皮肤：" + name);
    refreshAutoSync();
  }

  function deleteSkin() {
    const skin = findSkin(activeId);
    if (!skin || skin.readonly) return;
    if (!confirm("确定删除皮肤「" + skin.name + "」？")) return;
    customSkins = customSkins.filter(item => item.id !== skin.id);
    activeId = "starlight";
    saveStorage();
    loadSkin("starlight", true);
    toast("已删除皮肤");
  }

  function exportableVars() {
    const vars = {};
    Object.keys(draftVars).forEach(key => {
      if (key !== "--panel-alpha") vars[key] = draftVars[key];
    });
    return vars;
  }

  function exportSkin() {
    const payload = {
      format: "hanpi-overlay-skin",
      version: 1,
      name: draftName || "未命名皮肤",
      exported_at: new Date().toISOString(),
      vars: exportableVars(),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = (payload.name.replace(/[\\/:*?"<>|]+/g, "_") || "skin") + ".skin.json";
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast("已导出皮肤 JSON");
  }

  function importSkin(file) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(String(reader.result || ""));
        const vars = sanitizeVars(data && (data.vars || data));
        if (!Object.keys(vars).length) throw new Error("未找到有效的 vars 字段");
        const skin = {
          id: uid(),
          name: String((data && data.name) || file.name.replace(/\.(skin\.)?json$/i, "") || "导入皮肤").slice(0, 24),
          readonly: false,
          vars: Object.assign({}, DATA.BASE_VARS, vars),
        };
        customSkins.push(skin);
        activeId = skin.id;
        saveStorage();
        loadSkin(skin.id, true);
        toast("已导入皮肤：" + skin.name);
      } catch (error) {
        toast("导入失败：" + (error.message || "JSON 格式无效"), true);
      }
    };
    reader.onerror = () => toast("读取文件失败", true);
    reader.readAsText(file);
  }

  async function copyText(text) {
    try {
      if (navigator.clipboard && window.isSecureContext !== false) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (_) { /* 尝试降级方案 */ }
    try {
      const area = document.createElement("textarea");
      area.value = text;
      area.style.cssText = "position:fixed;left:-9999px;top:0";
      document.body.appendChild(area);
      area.select();
      const ok = document.execCommand("copy");
      area.remove();
      return ok;
    } catch (_) { return false; }
  }

  async function copyCss() {
    const skin = findSkin(activeId);
    const slug = (draftName || "skin").replace(/[^a-zA-Z0-9\u4e00-\u9fa5_-]+/g, "-");
    const themeId = skin && !skin.readonly ? skin.id : "custom-" + slug;
    const vars = exportableVars();
    const css = '.overlay[data-theme="' + themeId + '"] {\n' +
      Object.keys(vars).map(key => "  " + key + ": " + vars[key] + ";").join("\n") +
      "\n}";
    const ok = await copyText(css);
    if (ok) toast("CSS 片段已复制到剪贴板");
    else toast("复制失败，请检查浏览器剪贴板权限", true);
  }

  function setRealStatus(text, isError) {
    const el = $("realStatus");
    el.textContent = text;
    el.style.color = isError ? "#fca5a5" : "";
  }

  function setInstallStatus(text, isError) {
    const el = $("installStatus");
    el.textContent = text;
    el.style.color = isError ? "#fca5a5" : "";
  }

  function setAutoConnectStatus(text, state) {
    const el = $("installAutoStatus");
    if (!el) return;
    el.textContent = text;
    el.className = "install-auto-status" + (state ? " " + state : "");
  }

  async function autoDetectQueue() {
    setAutoConnectStatus("正在自动握手本地排队机…", "");
    try {
      const response = await fetch("/api/queue/discover", { cache: "no-store" });
      const data = await response.json();
      if (data && data.found && data.url && data.admin_token) {
        $("installBase").value = data.url;
        $("installToken").value = data.admin_token;
        setAutoConnectStatus("已自动连接本地排队机：" + data.url, "ok");
        setInstallStatus("自动握手成功，可直接点击「安装并应用」");
        refreshAutoSync();
        return true;
      }
      setAutoConnectStatus("未检测到运行中的本地排队机，请先启动排队机，或手动填写下方信息", "warn");
      setInstallStatus("");
      return false;
    } catch (_) {
      setAutoConnectStatus("自动握手不可用（请通过启动脚本打开编辑器），可手动填写下方信息", "warn");
      setInstallStatus("");
      return false;
    }
  }

  async function installSkin() {
    const base = ($("installBase").value || "").trim().replace(/\/+$/, "");
    const token = ($("installToken").value || "").trim();
    const name = ($("skinName").value || draftName || "").trim().slice(0, 24);
    if (!base || !token) {
      setInstallStatus("请填写服务地址和管理令牌", true);
      return;
    }
    if (!name) {
      setInstallStatus("请先填写皮肤名称", true);
      return;
    }
    setInstallStatus("正在安装…");
    $("btnInstallConfirm").disabled = true;
    try {
      const response = await fetch(base + "/api/admin/themes/install", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": "Bearer " + token,
        },
        body: JSON.stringify({ name, vars: exportableVars() }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        const detail = Array.isArray(data.detail)
          ? data.detail.map(item => item.msg).join("；")
          : (data.detail || ("HTTP " + response.status));
        throw new Error(detail);
      }
      setInstallStatus("安装成功，已应用到 OBS：" + name);
      toast("皮肤已安装到排队机：" + name);
      refreshAutoSync();
    } catch (error) {
      setInstallStatus("安装失败：" + (error.message || "网络错误")
        + "（请确认服务已启动、地址正确且允许跨域）", true);
    } finally {
      $("btnInstallConfirm").disabled = false;
    }
  }

  function setAutoSyncStatus(text, state) {
    const el = $("autoSyncStatus");
    if (!el) return;
    el.textContent = text;
    el.className = "auto-sync-status" + (state ? " " + state : "");
  }

  async function fetchQueueThemeState(base, token) {
    const response = await fetch(base + "/api/snapshot?token=" + encodeURIComponent(token), {
      cache: "no-store",
    });
    if (!response.ok) throw new Error("HTTP " + response.status);
    const snapshot = await response.json();
    const display = (snapshot && snapshot.display) || {};
    const custom = display.custom_theme;
    if (custom && custom.name) {
      return {
        isCustom: true,
        customName: String(custom.name),
        themeId: custom.id || display.theme_id || "",
      };
    }
    const id = String(display.theme_id || display.theme || "");
    return {
      isCustom: false,
      customName: "",
      themeId: id,
      builtinName: BUILTIN_THEME_NAMES[id] || id,
    };
  }

  async function discoverQueueConnection() {
    try {
      const response = await fetch("/api/queue/discover", { cache: "no-store" });
      const data = await response.json();
      if (data && data.found && data.url && data.admin_token) {
        autoSync.base = data.url;
        autoSync.token = data.admin_token;
        return data;
      }
    } catch (_) { /* 忽略发现失败 */ }
    autoSync.base = "";
    autoSync.token = "";
    return null;
  }

  async function refreshAutoSync() {
    if (autoSync.refreshing) return;
    autoSync.refreshing = true;
    try {
      let connection = autoSync.base && autoSync.token
        ? { url: autoSync.base, admin_token: autoSync.token }
        : await discoverQueueConnection();
      if (!connection) {
        autoSync.enabled = false;
        if (autoSync.statusKey !== "disconnected") {
          autoSync.statusKey = "disconnected";
          setAutoSyncStatus("自动同步：未检测到本地排队机", "idle");
        }
        return;
      }
      let queueState;
      try {
        queueState = await fetchQueueThemeState(connection.url, connection.admin_token);
      } catch (_) {
        autoSync.base = "";
        autoSync.token = "";
        connection = await discoverQueueConnection();
        if (!connection) {
          autoSync.enabled = false;
          if (autoSync.statusKey !== "disconnected") {
            autoSync.statusKey = "disconnected";
            setAutoSyncStatus("自动同步：未检测到本地排队机", "idle");
          }
          return;
        }
        queueState = await fetchQueueThemeState(connection.url, connection.admin_token);
      }
      const skin = findSkin(activeId);
      if (!skin) return;
      if (skin.readonly) {
        autoSync.enabled = false;
        const key = "builtin:" + skin.id;
        if (autoSync.statusKey !== key) {
          autoSync.statusKey = key;
          setAutoSyncStatus("自动同步：内置主题只读，另存为自定义皮肤并安装后可自动同步", "idle");
        }
        return;
      }
      if (!queueState.isCustom || queueState.customName !== skin.name) {
        autoSync.enabled = false;
        const queueLabel = queueState.isCustom
          ? queueState.customName
          : (queueState.builtinName || queueState.themeId || "未知主题");
        const key = "mismatch:" + queueLabel + "|" + skin.name;
        if (autoSync.statusKey !== key) {
          autoSync.statusKey = key;
          setAutoSyncStatus("自动同步：排队机主题「" + queueLabel + "」与编辑器「" + skin.name + "」不同", "idle");
        }
        return;
      }
      autoSync.enabled = true;
      autoSync.themeName = skin.name;
      const key = "enabled:" + skin.name;
      if (autoSync.statusKey !== key) {
        autoSync.statusKey = key;
        setAutoSyncStatus("自动同步已开启：排队机与编辑器均为「" + skin.name + "」", "ok");
      }
    } catch (_) {
      autoSync.enabled = false;
      autoSync.statusKey = "";
      setAutoSyncStatus("自动同步：连接排队机失败", "warn");
    } finally {
      autoSync.refreshing = false;
    }
  }

  function scheduleAutoSync(delay) {
    if (!autoSync.enabled) return;
    clearTimeout(autoSync.timer);
    autoSync.timer = setTimeout(performAutoSync, delay == null ? 450 : delay);
  }

  async function performAutoSync() {
    if (!autoSync.enabled) return;
    const skin = findSkin(activeId);
    if (!skin || skin.readonly) return;
    if (autoSync.busy) {
      autoSync.pending = true;
      return;
    }
    const typedName = ($("skinName").value || "").trim().slice(0, 24);
    if (typedName && typedName !== skin.name) {
      setAutoSyncStatus("自动同步：皮肤名称已修改，保存后恢复自动同步", "warn");
      return;
    }
    autoSync.busy = true;
    try {
      const queueState = await fetchQueueThemeState(autoSync.base, autoSync.token);
      if (!queueState.isCustom || queueState.customName !== skin.name) {
        autoSync.enabled = false;
        autoSync.statusKey = "";
        setAutoSyncStatus("自动同步：排队机已切换主题，自动同步已暂停", "warn");
        return;
      }
      skin.vars = Object.assign({}, draftVars);
      dirty = false;
      saveStorage();
      renderSkinList();
      updateDirtyUI();
      const response = await fetch(autoSync.base + "/api/admin/themes/install", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": "Bearer " + autoSync.token,
        },
        body: JSON.stringify({ name: skin.name, vars: exportableVars() }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        const detail = Array.isArray(data.detail)
          ? data.detail.map(item => item.msg).join("；")
          : (data.detail || ("HTTP " + response.status));
        throw new Error(detail);
      }
      const now = new Date();
      const stamp = [now.getHours(), now.getMinutes(), now.getSeconds()]
        .map(value => String(value).padStart(2, "0")).join(":");
      autoSync.statusKey = "enabled:" + skin.name;
      setAutoSyncStatus("已自动保存、同步并应用「" + skin.name + "」 " + stamp, "ok");
    } catch (error) {
      autoSync.statusKey = "";
      setAutoSyncStatus("自动同步失败：" + (error.message || "网络错误"), "error");
    } finally {
      autoSync.busy = false;
      if (autoSync.pending) {
        autoSync.pending = false;
        scheduleAutoSync(120);
      }
    }
  }

  function applyRealSnapshot(data, message) {
    if (!data || typeof data !== "object" || !("main" in data || "serving" in data)) {
      setRealStatus("快照 JSON 格式无效（缺少 main / serving）", true);
      return false;
    }
    realSnapshot = data;
    if (data.display && typeof data.display === "object") {
      const source = data.display;
      const keys = ["font_size", "name_font_size", "badge_font_size", "stats_font_size",
        "announcement_font_size", "announcement_scroll", "show_stats", "show_badge",
        "show_note_prefix", "ui_scale", "visible_count", "hold_visible_count",
        "scroll_speed", "opacity", "show_hold_queue_on_overlay", "hold_title"];
      keys.forEach(key => {
        if (source[key] !== undefined && source[key] !== null) display[key] = source[key];
      });
      renderLayoutControls();
    }
    setRealStatus(message || "已使用真实队列快照");
    updateSpeedHint();
    sendPreview();
    return true;
  }

  async function fetchReal() {
    const base = ($("realBase").value || "").trim().replace(/\/+$/, "");
    const token = ($("realToken").value || "").trim();
    if (!base || !token) {
      setRealStatus("请填写服务地址和展示令牌", true);
      return;
    }
    setRealStatus("正在拉取快照…");
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const response = await fetch(base + "/api/snapshot?token=" + encodeURIComponent(token), {
        cache: "no-store", signal: controller.signal,
      });
      if (!response.ok) throw new Error("HTTP " + response.status);
      const data = await response.json();
      applyRealSnapshot(data, "已使用真实队列快照");
    } catch (error) {
      const reason = error && error.name === "AbortError"
        ? "请求超时" : (error && error.message ? error.message : "网络错误");
      setRealStatus("拉取失败（" + reason + "）。若为浏览器跨域限制，可打开 " + base +
        "/api/snapshot?token=... 复制 JSON 粘贴到下方应用。", true);
    } finally {
      clearTimeout(timer);
    }
  }

  function wireEvents() {
    $("skinList").addEventListener("click", event => {
      const copyBtn = event.target.closest("[data-copy]");
      if (copyBtn) {
        event.stopPropagation();
        duplicateSkin(copyBtn.getAttribute("data-copy"));
        return;
      }
      const item = event.target.closest(".skin-item");
      if (item) loadSkin(item.getAttribute("data-id"));
    });
    $("skinName").addEventListener("input", () => {
      draftName = $("skinName").value;
      markDirty();
    });
    $("btnSave").addEventListener("click", saveSkin);
    $("btnDelete").addEventListener("click", deleteSkin);
    $("btnNew").addEventListener("click", newSkin);
    $("btnExport").addEventListener("click", exportSkin);
    $("btnCopyCss").addEventListener("click", copyCss);
    $("btnImport").addEventListener("click", () => $("fileImport").click());
    $("fileImport").addEventListener("change", () => {
      const file = $("fileImport").files && $("fileImport").files[0];
      if (file) importSkin(file);
      $("fileImport").value = "";
    });

    $("widthSeg").addEventListener("click", event => {
      const btn = event.target.closest("button[data-width]");
      if (!btn) return;
      setPreviewWidth(Number(btn.getAttribute("data-width")) || 540);
      saveLayoutSettings();
      sendPreview();
    });
    Array.from($("layoutPresets").querySelectorAll("button[data-preset]")).forEach(btn => {
      btn.addEventListener("click", () => applyLayoutPreset(btn.getAttribute("data-preset")));
    });
    $("scenarioSelect").addEventListener("change", () => {
      scenario = $("scenarioSelect").value;
      if (realSnapshot) {
        realSnapshot = null;
        setRealStatus("已切回模拟数据");
      }
      updateSpeedHint();
      saveLayoutSettings();
      sendPreview();
    });
    $("backdropSelect").addEventListener("change", () => {
      backdrop = $("backdropSelect").value;
      const wrap = $("previewFrameWrap");
      wrap.className = "preview-frame-wrap backdrop-" + backdrop;
      saveLayoutSettings();
    });

    $("btnInstall").addEventListener("click", () => {
      setInstallStatus("");
      $("installDialog").showModal();
      autoDetectQueue();
    });
    $("btnInstallCancel").addEventListener("click", () => $("installDialog").close());
    $("btnInstallConfirm").addEventListener("click", installSkin);
    $("btnInstallDetect").addEventListener("click", autoDetectQueue);

    $("btnFetchReal").addEventListener("click", fetchReal);
    $("btnApplyJson").addEventListener("click", () => {
      const text = ($("realJson").value || "").trim();
      if (!text) { setRealStatus("请先粘贴快照 JSON", true); return; }
      try {
        applyRealSnapshot(JSON.parse(text), "已应用粘贴的快照 JSON");
      } catch (error) {
        setRealStatus("JSON 解析失败：" + error.message, true);
      }
    });
    $("btnUseMock").addEventListener("click", () => {
      realSnapshot = null;
      setRealStatus("已切回模拟数据");
      sendPreview();
    });

    window.addEventListener("message", event => {
      const msg = event.data;
      if (!msg) return;
      if (msg.type === "skin-preview-ready") {
        sendPreview();
      } else if (msg.type === "skin-preview-counts") {
        previewCounts = { main: Number(msg.main) || 0, hold: Number(msg.hold) || 0 };
        updateSpeedHint();
      }
    });
    $("previewFrame").addEventListener("load", sendPreview);
  }

  async function init() {
    await loadStorage();
    loadLayoutSettings();
    if (!findSkin(activeId)) activeId = "starlight";
    if (!$("scenarioSelect").querySelector('option[value="' + scenario + '"]')) scenario = "normal";
    wireEvents();
    setPreviewWidth(previewWidth);
    $("previewFrameWrap").className = "preview-frame-wrap backdrop-" + backdrop;
    $("scenarioSelect").value = scenario;
    $("backdropSelect").value = backdrop;
    renderSkinList();
    renderLayoutControls();
    loadSkin(activeId, true);
    updateSpeedHint();
    setRealStatus("默认使用模拟数据");
    refreshAutoSync();
    setInterval(refreshAutoSync, 3000);
  }

  init();
})();
