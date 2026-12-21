/* 皮肤编辑器控件层：颜色 / 渐变 / 长度 / 文本与布局参数控件 */
(function () {
  "use strict";

  const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
  const toHex = (r, g, b) => "#" + [r, g, b].map(v =>
    clamp(Math.round(v), 0, 255).toString(16).padStart(2, "0")).join("");

  function attachNumberSync(number, range, min, max, apply) {
    number.addEventListener("input", () => {
      const raw = number.value.trim();
      if (raw === "" || raw === "-" || raw === "." || raw === "-.") return;
      const parsed = Number(raw);
      if (!Number.isFinite(parsed)) return;
      const next = clamp(parsed, min, max);
      range.value = String(next);
      apply(next);
    });
    number.addEventListener("change", () => {
      const raw = number.value.trim();
      const parsed = Number(raw);
      const next = clamp(raw === "" || !Number.isFinite(parsed) ? min : parsed, min, max);
      number.value = String(next);
      range.value = String(next);
      apply(next);
    });
  }

  function parseColor(value) {
    const raw = String(value == null ? "" : value).trim();
    let match = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(raw);
    if (match) {
      let hex = match[1].toLowerCase();
      if (hex.length === 3) hex = hex.split("").map(c => c + c).join("");
      return {
        r: parseInt(hex.slice(0, 2), 16),
        g: parseInt(hex.slice(2, 4), 16),
        b: parseInt(hex.slice(4, 6), 16),
        a: 1, panelAlpha: false, hex: "#" + hex,
      };
    }
    match = /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*(var\(--panel-alpha\)|[\d.]+))?\s*\)$/i.exec(raw);
    if (match) {
      const r = clamp(Math.round(Number(match[1])), 0, 255);
      const g = clamp(Math.round(Number(match[2])), 0, 255);
      const b = clamp(Math.round(Number(match[3])), 0, 255);
      const alphaRaw = match[4];
      const panelAlpha = Boolean(alphaRaw && alphaRaw.indexOf("--panel-alpha") !== -1);
      const a = panelAlpha ? 1 : (alphaRaw == null ? 1 : clamp(Number(alphaRaw), 0, 1));
      return { r, g, b, a, panelAlpha, hex: toHex(r, g, b) };
    }
    return { r: 255, g: 255, b: 255, a: 1, panelAlpha: false, hex: "#ffffff" };
  }

  function formatColor(color) {
    const c = color || { r: 255, g: 255, b: 255, a: 1, panelAlpha: false };
    if (c.panelAlpha) return "rgba(" + c.r + ", " + c.g + ", " + c.b + ", var(--panel-alpha))";
    if (c.a < 0.999) return "rgba(" + c.r + ", " + c.g + ", " + c.b + ", " + Number(c.a.toFixed(3)) + ")";
    return c.hex || toHex(c.r, c.g, c.b);
  }

  function splitTopLevel(text) {
    const parts = [];
    let depth = 0;
    let current = "";
    for (const ch of String(text || "")) {
      if (ch === "(") depth++;
      else if (ch === ")") depth--;
      if (ch === "," && depth === 0) {
        parts.push(current.trim());
        current = "";
      } else {
        current += ch;
      }
    }
    if (current.trim()) parts.push(current.trim());
    return parts;
  }

  function parseGradient(value) {
    const raw = String(value == null ? "" : value).trim();
    const match = /^linear-gradient\(\s*(-?[\d.]+)deg\s*,\s*(.+)\)$/i.exec(raw);
    if (match) {
      const angle = clamp(Number(match[1]) || 135, 0, 360);
      const stops = splitTopLevel(match[2]).map(stop => stop.replace(/\s+\d+%\s*$/, "").trim());
      const from = parseColor(stops[0]);
      const to = parseColor(stops[1] || stops[0]);
      return { angle, from, to };
    }
    const solid = parseColor(raw);
    return { angle: 135, from: solid, to: Object.assign({}, solid) };
  }

  function formatGradient(gradient) {
    const g = gradient || {};
    const angle = clamp(Number(g.angle) || 0, 0, 360);
    return "linear-gradient(" + angle + "deg, " + formatColor(g.from) + ", " + formatColor(g.to) + ")";
  }

  function splitShadowTokens(text) {
    const tokens = [];
    let depth = 0;
    let current = "";
    for (const ch of String(text || "")) {
      if (ch === "(") depth++;
      else if (ch === ")") depth = Math.max(0, depth - 1);
      if (/\s/.test(ch) && depth === 0) {
        if (current) { tokens.push(current); current = ""; }
      } else {
        current += ch;
      }
    }
    if (current) tokens.push(current);
    return tokens;
  }

  function parsePxToken(token) {
    const match = /^(-?\d+(?:\.\d+)?)(?:px)?$/i.exec(token);
    return match ? Number(match[1]) : null;
  }

  function parseBoxShadow(value) {
    const raw = String(value == null ? "" : value).trim();
    if (!raw || raw.toLowerCase() === "none") return [];
    const layers = [];
    for (const part of splitTopLevel(raw)) {
      const tokens = splitShadowTokens(part);
      let inset = false;
      const lengths = [];
      const colors = [];
      for (const token of tokens) {
        if (token.toLowerCase() === "inset") { inset = true; continue; }
        const px = parsePxToken(token);
        if (px !== null) lengths.push(px);
        else colors.push(token);
      }
      if (lengths.length < 2) return null;
      layers.push({
        inset,
        x: lengths[0] || 0,
        y: lengths[1] || 0,
        blur: lengths[2] || 0,
        spread: lengths[3] || 0,
        color: parseColor(colors.join(" ") || "#000000"),
      });
    }
    return layers;
  }

  function formatPx(value) {
    const num = Math.round((Number(value) || 0) * 100) / 100;
    return (Math.abs(num) < 1e-6 ? 0 : num) + "px";
  }

  function formatBoxShadow(layers) {
    if (!Array.isArray(layers) || !layers.length) return "none";
    return layers.map(layer => {
      const parts = [];
      if (layer.inset) parts.push("inset");
      parts.push(formatPx(layer.x), formatPx(layer.y), formatPx(layer.blur));
      if (Number(layer.spread)) parts.push(formatPx(layer.spread));
      parts.push(formatColor(layer.color));
      return parts.join(" ");
    }).join(", ");
  }

  function createShadowControl(initialValue, onChange) {
    const wrap = document.createElement("div");
    wrap.className = "shadow-ctl";
    const details = document.createElement("details");
    details.className = "shadow-details";
    const summary = document.createElement("summary");
    summary.className = "shadow-summary";
    details.appendChild(summary);
    const body = document.createElement("div");
    body.className = "shadow-body";
    details.appendChild(body);
    wrap.appendChild(details);

    const layers = parseBoxShadow(initialValue);
    if (!layers) {
      summary.textContent = "非标准阴影值 · 点击展开编辑";
      const fallback = document.createElement("div");
      fallback.className = "shadow-fallback";
      const input = document.createElement("input");
      input.type = "text";
      input.className = "text-input";
      input.value = initialValue == null ? "" : String(initialValue);
      input.addEventListener("input", () => onChange(input.value));
      const note = document.createElement("span");
      note.className = "mini-label";
      note.textContent = "当前值不是标准分层阴影，暂时使用 CSS 文本编辑。";
      fallback.appendChild(input);
      fallback.appendChild(note);
      body.appendChild(fallback);
      return wrap;
    }

    const updateSummary = () => {
      const outer = layers.filter(layer => !layer.inset).length;
      const inset = layers.length - outer;
      const parts = [];
      if (outer) parts.push(outer + " 层外阴影");
      if (inset) parts.push(inset + " 层内阴影");
      summary.textContent = (parts.join(" + ") || "无阴影") + " · " + (details.open ? "点击收起" : "点击展开编辑");
    };
    details.addEventListener("toggle", updateSummary);

    const emit = () => onChange(formatBoxShadow(layers));
    const render = () => {
      body.innerHTML = "";
      layers.forEach((layer, index) => {
        const card = document.createElement("div");
        card.className = "shadow-layer";

        const head = document.createElement("div");
        head.className = "shadow-layer-head";
        const title = document.createElement("span");
        title.className = "shadow-layer-title";
        title.textContent = "阴影层 " + (index + 1);
        const type = document.createElement("select");
        type.className = "shadow-type";
        [["outer", "外阴影"], ["inset", "内阴影"]].forEach(([val, text]) => {
          const opt = document.createElement("option");
          opt.value = val;
          opt.textContent = text;
          type.appendChild(opt);
        });
        type.value = layer.inset ? "inset" : "outer";
        type.addEventListener("change", () => {
          layer.inset = type.value === "inset";
          emit();
        });
        const remove = document.createElement("button");
        remove.type = "button";
        remove.className = "shadow-remove";
        remove.textContent = "移除";
        remove.disabled = layers.length <= 1;
        remove.addEventListener("click", () => {
          if (layers.length <= 1) return;
          layers.splice(index, 1);
          render();
          emit();
        });
        head.appendChild(title);
        head.appendChild(type);
        head.appendChild(remove);
        card.appendChild(head);

        const params = document.createElement("div");
        params.className = "shadow-params";
        [
          ["x", "X 偏移", -100, 100],
          ["y", "Y 偏移", -100, 100],
          ["blur", "模糊", 0, 100],
          ["spread", "扩散", -50, 100],
        ].forEach(([key, text, min, max]) => {
          const item = document.createElement("div");
          item.className = "shadow-param";
          const label = document.createElement("span");
          label.className = "mini-label";
          label.textContent = text;
          const ctl = document.createElement("div");
          ctl.className = "length-ctl";
          const range = document.createElement("input");
          range.type = "range";
          range.min = String(min);
          range.max = String(max);
          range.step = "1";
          range.value = String(layer[key]);
          const number = document.createElement("input");
          number.type = "number";
          number.className = "length-number";
          number.min = String(min);
          number.max = String(max);
          number.step = "1";
          number.value = String(layer[key]);
          const unit = document.createElement("span");
          unit.className = "unit";
          unit.textContent = "px";
          const applyValue = (raw, syncNumber) => {
            const next = clamp(Number(raw) || 0, min, max);
            layer[key] = next;
            range.value = String(next);
            if (syncNumber) number.value = String(next);
            emit();
          };
          range.addEventListener("input", () => applyValue(range.value, true));
          attachNumberSync(number, range, min, max, next => applyValue(next, false));
          ctl.appendChild(range);
          ctl.appendChild(number);
          ctl.appendChild(unit);
          item.appendChild(label);
          item.appendChild(ctl);
          params.appendChild(item);
        });
        card.appendChild(params);

        const colorRow = document.createElement("div");
        colorRow.className = "shadow-color-row";
        const colorLabel = document.createElement("span");
        colorLabel.className = "mini-label";
        colorLabel.textContent = "颜色";
        colorRow.appendChild(colorLabel);
        colorRow.appendChild(createColorControl(layer.color, color => {
          layer.color = color;
          emit();
        }));
        card.appendChild(colorRow);
        body.appendChild(card);
      });

      const actions = document.createElement("div");
      actions.className = "shadow-actions";
      const addOuter = document.createElement("button");
      addOuter.type = "button";
      addOuter.className = "mini";
      addOuter.textContent = "＋ 外阴影";
      addOuter.addEventListener("click", () => {
        layers.push({ inset: false, x: 0, y: 4, blur: 12, spread: 0, color: parseColor("rgba(0, 0, 0, 0.45)") });
        render();
        emit();
      });
      const addInset = document.createElement("button");
      addInset.type = "button";
      addInset.className = "mini";
      addInset.textContent = "＋ 内阴影";
      addInset.addEventListener("click", () => {
        layers.push({ inset: true, x: 0, y: 0, blur: 0, spread: 4, color: parseColor("#ffffff") });
        render();
        emit();
      });
      actions.appendChild(addOuter);
      actions.appendChild(addInset);
      body.appendChild(actions);
      updateSummary();
    };
    render();
    return wrap;
  }

  function createColorControl(initial, onChange) {
    let color = Object.assign({}, initial);
    const wrap = document.createElement("div");
    wrap.className = "color-ctl";

    const picker = document.createElement("input");
    picker.type = "color";
    picker.className = "color-picker";
    picker.value = color.hex;
    picker.setAttribute("aria-label", "选择颜色");

    const hexInput = document.createElement("input");
    hexInput.type = "text";
    hexInput.className = "hex-input";
    hexInput.value = color.hex;
    hexInput.maxLength = 7;
    hexInput.setAttribute("aria-label", "HEX 颜色值");

    const applyColor = (next, syncPicker) => {
      color = Object.assign({}, color, next);
      color.hex = toHex(color.r, color.g, color.b);
      if (syncPicker) picker.value = color.hex;
      hexInput.value = color.hex;
      onChange(Object.assign({}, color));
    };

    picker.addEventListener("input", () => {
      const parsed = parseColor(picker.value);
      applyColor({ r: parsed.r, g: parsed.g, b: parsed.b }, false);
    });
    hexInput.addEventListener("change", () => {
      const raw = hexInput.value.trim();
      if (/^#[0-9a-f]{6}$/i.test(raw)) {
        const parsed = parseColor(raw);
        applyColor({ r: parsed.r, g: parsed.g, b: parsed.b }, true);
      } else {
        hexInput.value = color.hex;
      }
    });

    wrap.appendChild(picker);
    wrap.appendChild(hexInput);

    if (color.panelAlpha) {
      const tag = document.createElement("span");
      tag.className = "alpha-tag";
      tag.textContent = "透明度随整体不透明度";
      wrap.appendChild(tag);
    } else {
      const alphaWrap = document.createElement("span");
      alphaWrap.className = "alpha-ctl";
      const alpha = document.createElement("input");
      alpha.type = "range";
      alpha.min = "0";
      alpha.max = "100";
      alpha.step = "1";
      alpha.value = String(Math.round(color.a * 100));
      const alphaNumber = document.createElement("input");
      alphaNumber.type = "number";
      alphaNumber.className = "alpha-number";
      alphaNumber.min = "0";
      alphaNumber.max = "100";
      alphaNumber.step = "1";
      alphaNumber.value = String(Math.round(color.a * 100));
      alphaNumber.setAttribute("aria-label", "透明度百分比");
      const alphaUnit = document.createElement("span");
      alphaUnit.className = "unit";
      alphaUnit.textContent = "%";
      const applyAlpha = (raw, syncNumber) => {
        const percent = clamp(Math.round(Number(raw) || 0), 0, 100);
        alpha.value = String(percent);
        if (syncNumber) alphaNumber.value = String(percent);
        applyColor({ a: percent / 100 }, true);
      };
      alpha.addEventListener("input", () => applyAlpha(alpha.value, true));
      attachNumberSync(alphaNumber, alpha, 0, 100, next => applyAlpha(next, false));
      alphaWrap.appendChild(alpha);
      alphaWrap.appendChild(alphaNumber);
      alphaWrap.appendChild(alphaUnit);
      wrap.appendChild(alphaWrap);
    }
    return wrap;
  }

  function buildIdentityBarsRow(field, currentValues, onChange, onReset) {
    const row = document.createElement("div");
    row.className = "field-row identity-bars-row";

    const label = document.createElement("label");
    label.className = "field-label";
    label.textContent = field.label;

    const ctl = document.createElement("div");
    ctl.className = "field-ctl identity-bars-ctl";

    const values = field.targets.map(key => {
      const raw = currentValues && currentValues[key] != null ? currentValues[key] : "#ffffff";
      return formatColor(parseColor(raw));
    });
    const mixed = new Set(values).size > 1;

    const preview = document.createElement("div");
    preview.className = "bars-preview";
    const chips = field.targets.map((key, index) => {
      const chip = document.createElement("span");
      chip.className = "bar-chip";
      const dot = document.createElement("i");
      dot.style.background = values[index];
      const text = document.createElement("span");
      text.textContent = (field.names && field.names[index]) || key;
      chip.appendChild(dot);
      chip.appendChild(text);
      preview.appendChild(chip);
      return dot;
    });

    const status = document.createElement("span");
    status.className = "bars-status" + (mixed ? " mixed" : "");
    status.textContent = mixed
      ? "各身份当前侧边条不同，修改后将统一为同一颜色"
      : "已统一应用到 " + field.targets.length + " 个身份";

    const control = createColorControl(parseColor(values[0]), color => {
      const formatted = formatColor(color);
      chips.forEach(dot => { dot.style.background = formatted; });
      status.className = "bars-status";
      status.textContent = "已统一应用到 " + field.targets.length + " 个身份";
      onChange(formatted);
    });

    ctl.appendChild(control);
    ctl.appendChild(preview);
    ctl.appendChild(status);
    if (field.hint) {
      const hint = document.createElement("span");
      hint.className = "bars-hint";
      hint.textContent = field.hint;
      ctl.appendChild(hint);
    }

    const resetBtn = document.createElement("button");
    resetBtn.type = "button";
    resetBtn.className = "reset-btn";
    resetBtn.title = "恢复各身份默认侧边条";
    resetBtn.textContent = "↺";
    resetBtn.addEventListener("click", onReset);

    row.appendChild(label);
    row.appendChild(ctl);
    row.appendChild(resetBtn);
    return row;
  }

  function buildFieldRow(field, currentValue, onChange, onReset) {
    const row = document.createElement("div");
    row.className = "field-row";

    const label = document.createElement("label");
    label.className = "field-label";
    label.textContent = field.label;

    const ctl = document.createElement("div");
    ctl.className = "field-ctl";

    if (field.type === "color") {
      const control = createColorControl(parseColor(currentValue), color => {
        onChange(formatColor(color));
      });
      ctl.appendChild(control);
    } else if (field.type === "gradient") {
      const gradient = parseGradient(currentValue);
      const gradWrap = document.createElement("div");
      gradWrap.className = "grad-ctl";

      const angleRow = document.createElement("div");
      angleRow.className = "angle-row";
      const angleLabel = document.createElement("span");
      angleLabel.className = "mini-label";
      angleLabel.textContent = "角度";
      const angleRange = document.createElement("input");
      angleRange.type = "range";
      angleRange.min = "0";
      angleRange.max = "360";
      angleRange.step = "5";
      angleRange.value = String(gradient.angle);
      const angleNumber = document.createElement("input");
      angleNumber.type = "number";
      angleNumber.className = "angle-number";
      angleNumber.min = "0";
      angleNumber.max = "360";
      angleNumber.step = "1";
      angleNumber.value = String(gradient.angle);
      angleNumber.setAttribute("aria-label", "渐变角度");
      const angleUnit = document.createElement("span");
      angleUnit.className = "unit";
      angleUnit.textContent = "°";
      const applyAngle = (raw, syncNumber) => {
        const next = clamp(Math.round(Number(raw) || 0), 0, 360);
        gradient.angle = next;
        angleRange.value = String(next);
        if (syncNumber) angleNumber.value = String(next);
        onChange(formatGradient(gradient));
      };
      angleRange.addEventListener("input", () => applyAngle(angleRange.value, true));
      attachNumberSync(angleNumber, angleRange, 0, 360, next => applyAngle(next, false));
      angleRow.appendChild(angleLabel);
      angleRow.appendChild(angleRange);
      angleRow.appendChild(angleNumber);
      angleRow.appendChild(angleUnit);
      gradWrap.appendChild(angleRow);

      const stopRow = document.createElement("div");
      stopRow.className = "stop-row";
      const fromWrap = document.createElement("div");
      fromWrap.className = "stop-item";
      const fromLabel = document.createElement("span");
      fromLabel.className = "mini-label";
      fromLabel.textContent = "起始";
      fromWrap.appendChild(fromLabel);
      fromWrap.appendChild(createColorControl(gradient.from, color => {
        gradient.from = color;
        onChange(formatGradient(gradient));
      }));
      const toWrap = document.createElement("div");
      toWrap.className = "stop-item";
      const toLabel = document.createElement("span");
      toLabel.className = "mini-label";
      toLabel.textContent = "结束";
      toWrap.appendChild(toLabel);
      toWrap.appendChild(createColorControl(gradient.to, color => {
        gradient.to = color;
        onChange(formatGradient(gradient));
      }));
      stopRow.appendChild(fromWrap);
      stopRow.appendChild(toWrap);
      gradWrap.appendChild(stopRow);
      ctl.appendChild(gradWrap);
    } else if (field.type === "shadow") {
      if (field.type === "shadow") row.classList.add("shadow-row");
      ctl.appendChild(createShadowControl(currentValue, value => onChange(value)));
    } else if (field.type === "length") {
      const lengthWrap = document.createElement("div");
      lengthWrap.className = "length-ctl";
      const min = Number(field.min) || 0;
      const max = Number(field.max) || 100;
      const step = Number(field.step) || 1;
      const current = clamp(parseFloat(currentValue) || 0, min, max);
      const range = document.createElement("input");
      range.type = "range";
      range.min = String(min);
      range.max = String(max);
      range.step = String(step);
      range.value = String(current);
      const number = document.createElement("input");
      number.type = "number";
      number.className = "length-number";
      number.min = String(min);
      number.max = String(max);
      number.step = String(step);
      number.value = String(current);
      const unit = document.createElement("span");
      unit.className = "unit";
      unit.textContent = field.unit || "";
      const apply = (raw, syncNumber) => {
        const next = clamp(Number(raw) || 0, min, max);
        range.value = String(next);
        if (syncNumber) number.value = String(next);
        onChange(next + (field.unit || ""));
      };
      range.addEventListener("input", () => apply(range.value, true));
      attachNumberSync(number, range, min, max, next => apply(next, false));
      lengthWrap.appendChild(range);
      lengthWrap.appendChild(number);
      lengthWrap.appendChild(unit);
      ctl.appendChild(lengthWrap);
    } else {
      const textInput = document.createElement("input");
      textInput.type = "text";
      textInput.className = "text-input";
      textInput.value = currentValue == null ? "" : String(currentValue);
      textInput.addEventListener("input", () => onChange(textInput.value));
      ctl.appendChild(textInput);
    }

    const resetBtn = document.createElement("button");
    resetBtn.type = "button";
    resetBtn.className = "reset-btn";
    resetBtn.title = "恢复默认值";
    resetBtn.textContent = "↺";
    resetBtn.addEventListener("click", onReset);

    row.appendChild(label);
    row.appendChild(ctl);
    row.appendChild(resetBtn);
    return row;
  }

  const DISPLAY_FIELDS = [
    { key: "font_size", label: "整体字号（12–48 px，自动按黄金比例同步 ID / 徽章 / 备注 / 统计）", type: "range", min: 12, max: 48, step: 1, unit: "px" },
    { key: "ui_scale", label: "紧凑度", type: "range", min: 50, max: 150, step: 1, unit: "%" },
    { key: "opacity", label: "背景不透明度", type: "range", min: 30, max: 100, step: 1, unit: "%" },
    { key: "visible_count", label: "主队列可见人数", type: "range", min: 1, max: 50, step: 1 },
    { key: "hold_visible_count", label: "保留区可见人数", type: "range", min: 1, max: 50, step: 1 },
    { key: "scroll_speed", label: "滚动速度（0 为不滚动）", type: "range", min: 0, max: 200, step: 1 },
    { key: "announcement_font_size", label: "公告字号", type: "range", min: 12, max: 60, step: 1, unit: "px" },
    {
      key: "announcement_scroll", label: "公告滚动方式", type: "select",
      options: [["auto", "智能判断（放得下不滚）"], ["always", "始终滚动"], ["off", "关闭滚动（静态换行）"]],
    },
    { key: "hold_title", label: "保留区标题", type: "text" },
    { key: "show_stats", label: "显示顶部统计栏", type: "checkbox" },
    { key: "show_badge", label: "显示身份徽章", type: "checkbox" },
    { key: "show_note_prefix", label: "备注前显示「备注：」", type: "checkbox" },
    { key: "show_hold_queue_on_overlay", label: "显示过号保留区", type: "checkbox" },
    { key: "name_font_size", label: "队列内 ID 字号", type: "range", min: 14, max: 60, step: 1, unit: "px", advanced: true },
    { key: "badge_font_size", label: "身份标签 / 金额 / 正在服务字号", type: "range", min: 10, max: 40, step: 1, unit: "px", advanced: true },
    { key: "stats_font_size", label: "顶部统计栏字号", type: "range", min: 12, max: 48, step: 1, unit: "px", advanced: true },
  ];

  function buildLayoutRow(field, value, onChange) {
    const row = document.createElement("div");
    row.className = "field-row layout-row";
    const label = document.createElement("label");
    label.className = "field-label";
    label.textContent = field.label;
    const ctl = document.createElement("div");
    ctl.className = "field-ctl";

    if (field.type === "range") {
      const wrap = document.createElement("div");
      wrap.className = "length-ctl";
      const range = document.createElement("input");
      range.type = "range";
      range.min = String(field.min);
      range.max = String(field.max);
      range.step = String(field.step);
      range.value = String(value);
      const number = document.createElement("input");
      number.type = "number";
      number.className = "length-number";
      number.min = String(field.min);
      number.max = String(field.max);
      number.step = String(field.step);
      number.value = String(value);
      const unit = document.createElement("span");
      unit.className = "unit";
      unit.textContent = field.unit || "";
      const apply = (raw, syncNumber) => {
        const next = clamp(Number(raw) || 0, field.min, field.max);
        range.value = String(next);
        if (syncNumber) number.value = String(next);
        onChange(next);
      };
      range.addEventListener("input", () => apply(range.value, true));
      attachNumberSync(number, range, field.min, field.max, next => apply(next, false));
      wrap.appendChild(range);
      wrap.appendChild(number);
      wrap.appendChild(unit);
      ctl.appendChild(wrap);
    } else if (field.type === "select") {
      const select = document.createElement("select");
      field.options.forEach(([val, text]) => {
        const opt = document.createElement("option");
        opt.value = val;
        opt.textContent = text;
        select.appendChild(opt);
      });
      select.value = value;
      select.addEventListener("change", () => onChange(select.value));
      ctl.appendChild(select);
    } else if (field.type === "checkbox") {
      const check = document.createElement("input");
      check.type = "checkbox";
      check.checked = Boolean(value);
      check.addEventListener("change", () => onChange(check.checked));
      ctl.appendChild(check);
    } else {
      const textInput = document.createElement("input");
      textInput.type = "text";
      textInput.className = "text-input";
      textInput.maxLength = 24;
      textInput.value = value == null ? "" : String(value);
      textInput.addEventListener("input", () => onChange(textInput.value));
      ctl.appendChild(textInput);
    }
    row.appendChild(label);
    row.appendChild(ctl);
    return row;
  }

  window.SkinEditorUI = {
    parseColor, formatColor, parseGradient, formatGradient,
    parseBoxShadow, formatBoxShadow,
    buildIdentityBarsRow,
    buildFieldRow, buildLayoutRow, DISPLAY_FIELDS,
  };
})();
