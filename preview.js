/* 预览页渲染：使用模拟数据或真实快照，复刻 OBS 展示页（衍生自 hanpi-live-queue/static/overlay.html，原作者：B站UP 一个憨批_，MIT License） */
(function () {
  "use strict";

  const root = document.getElementById("overlay");
  const state = {
    vars: {},
    display: {},
    scenario: "normal",
    snapshot: null,
    cleanups: [],
    appliedVars: [],
  };
  let scrollSeq = 0;

  const esc = value => String(value == null ? "" : value)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");

  const tierName = (tier, guardLevel = 0) => {
    if (tier === "captain") {
      if (guardLevel === 1) return "总督";
      if (guardLevel === 2) return "提督";
      return "舰长";
    }
    return { gift: "礼物插队", free: "粉丝" }[tier] || tier;
  };
  const tierClass = (tier, guardLevel = 0) => {
    if (tier === "captain") {
      if (guardLevel === 1) return "governor";
      if (guardLevel === 2) return "admiral";
      return "captain";
    }
    return tier;
  };

  function entry(number, nickname, note, tier, guardLevel, amount) {
    return {
      cycle_id: "mock-" + number,
      number,
      nickname,
      note,
      tier,
      guard_level: guardLevel || 0,
      effective_amount: amount || "0",
    };
  }

  function withStats(data) {
    const all = [data.serving].concat(data.main, data.hold).filter(Boolean);
    data.stats = {
      captain: all.filter(item => item.tier === "captain").length,
      gift: all.filter(item => item.tier === "gift").length,
    };
    data.guard_stats = {
      governor: all.filter(item => item.tier === "captain" && item.guard_level === 1).length,
      admiral: all.filter(item => item.tier === "captain" && item.guard_level === 2).length,
      captain: all.filter(item => item.tier === "captain" && item.guard_level !== 1 && item.guard_level !== 2).length,
    };
    return data;
  }

  function buildMock(scenario) {
    const announcement = "发送「排队 游戏ID」加入队列，暂离回来请联系主播恢复～";
    if (scenario === "idle") {
      return withStats({ announcement: "", serving: null, main: [], hold: [] });
    }
    if (scenario === "hold") {
      return withStats({
        announcement,
        serving: null,
        main: [
          entry(1, "阿狸今天早睡", "官服 2048", "free", 0, "0"),
          entry(2, "一只咸鱼", "b服 778899", "gift", 0, "15.00"),
          entry(3, "小橘不想睡", "", "captain", 3, "30.00"),
        ],
        hold: [
          entry(4, "夜空中的猫", "官服 123456", "captain", 2, "198.00"),
          entry(5, "摸鱼大王", "官服 996", "gift", 0, "9.90"),
          entry(6, "桃子汽水", "", "free", 0, "0"),
          entry(7, "咕咕咕", "b服 4321", "free", 0, "0"),
          entry(8, "星野", "官服 1024", "captain", 3, "30.00"),
        ],
      });
    }
    if (scenario === "long") {
      const longText = "发送「排队 游戏ID」加入队列，暂离回来请联系主播恢复；舰长与礼物/SC 达标可插队，过号请及时联系主播恢复。";
      const main = [];
      const names = ["小橘不想睡", "一只咸鱼", "阿狸今天早睡", "夜空中的猫", "摸鱼大王", "桃子汽水",
        "咕咕咕", "星野", "橘子汽水", "白桃乌龙", "雨落长安", "风铃", "半夏", "青柠"];
      names.forEach((name, index) => {
        const n = index + 2;
        const kind = index % 5;
        if (kind === 0) main.push(entry(n, name, "官服 " + (1000 + n), "captain", 3, "30.00"));
        else if (kind === 1) main.push(entry(n, name, "b服 " + (2000 + n), "gift", 0, "15.00"));
        else main.push(entry(n, name, index % 3 === 0 ? "官服 " + (3000 + n) : "", "free", 0, "0"));
      });
      return withStats({
        announcement: longText,
        serving: entry(1, "夜空中的猫", "官服 123456", "captain", 2, "198.00"),
        main,
        hold: [entry(20, "摸鱼大王", "官服 996", "gift", 0, "9.90"), entry(21, "桃子汽水", "", "free", 0, "0")],
      });
    }
    if (scenario === "mixed") {
      return withStats({
        announcement,
        serving: entry(1, "夜空中的猫", "官服 123456", "captain", 1, "1998.00"),
        main: [
          entry(2, "深海提督", "官服 1001", "captain", 2, "198.00"),
          entry(3, "小橘不想睡", "b服 778899", "captain", 3, "30.00"),
          entry(4, "一只咸鱼", "官服 2048", "gift", 0, "15.00"),
          entry(5, "阿狸今天早睡", "官服 2048", "gift", 0, "5.00"),
          entry(6, "摸鱼大王", "", "free", 0, "0"),
          entry(7, "桃子汽水", "", "free", 0, "0"),
        ],
        hold: [
          entry(8, "星野", "官服 1024", "captain", 3, "30.00"),
          entry(9, "咕咕咕", "b服 4321", "free", 0, "0"),
        ],
      });
    }
    // normal
    return withStats({
      announcement,
      serving: entry(1, "夜空中的猫", "官服 123456", "captain", 2, "198.00"),
      main: [
        entry(2, "小橘不想睡", "b服 778899", "captain", 3, "30.00"),
        entry(3, "一只咸鱼", "官服 2048", "gift", 0, "15.00"),
        entry(4, "阿狸今天早睡", "官服 2048", "free", 0, "0"),
        entry(5, "摸鱼大王", "官服 996", "gift", 0, "9.90"),
        entry(6, "桃子汽水", "", "free", 0, "0"),
        entry(7, "咕咕咕", "b服 4321", "free", 0, "0"),
        entry(8, "星野", "官服 1024", "captain", 3, "30.00"),
      ],
      hold: [
        entry(9, "橘子汽水", "官服 3001", "free", 0, "0"),
        entry(10, "白桃乌龙", "", "gift", 0, "6.00"),
      ],
    });
  }

  function rowHtml(item, inHold, d) {
    const showBadge = d.show_badge !== false;
    const prefix = d.show_note_prefix
      ? '<span class="note-prefix">备注：</span>' : "";
    const cls = (inHold ? "row" : "panel row") + " tier-" + tierClass(item.tier, item.guard_level);
    const amount = item.effective_amount && item.effective_amount !== "0"
      ? '<span class="amount">¥' + esc(item.effective_amount) + "</span>" : "";
    const badge = showBadge
      ? '<span class="badge ' + tierClass(item.tier, item.guard_level) + '">' +
        esc(tierName(item.tier, item.guard_level)) + "</span>" : "";
    const note = item.note
      ? '<p class="note">' + prefix + esc(item.note) + "</p>" : "";
    return '<article class="' + cls + '">' +
      '<div class="number">' + esc(item.number) + "</div>" +
      '<div class="min-w-0">' +
        '<div class="identity">' + badge + amount +
          '<span class="nickname">' + esc(item.nickname) + "</span></div>" + note +
      "</div></article>";
  }

  function applyVars() {
    state.appliedVars.forEach(key => root.style.removeProperty(key));
    const vars = state.vars || {};
    Object.keys(vars).forEach(key => {
      if (typeof vars[key] === "string") root.style.setProperty(key, vars[key]);
    });
    state.appliedVars = Object.keys(vars);
    const d = state.display || {};
    const baseFont = Number(d.font_size) || 23;
    root.style.setProperty("--font-scale", String(baseFont / 23));
    root.style.setProperty("--ui-scale", String((Number(d.ui_scale) || 100) / 100));
    root.style.setProperty("--name-font-size", (Number(d.name_font_size) || baseFont) + "px");
    root.style.setProperty("--badge-font-size", (Number(d.badge_font_size) || 14) + "px");
    root.style.setProperty("--stats-font-size", (Number(d.stats_font_size) || 22) + "px");
    root.style.setProperty("--announce-font-size", (Number(d.announcement_font_size) || 22) + "px");
    root.style.setProperty("--panel-alpha", String((Number(d.opacity) || 90) / 100));
  }

  function setupAutoScroll(el, visibleCount, speed) {
    const track = el.firstElementChild;
    const style = document.createElement("style");
    document.head.appendChild(style);
    const name = "preview-scroll-" + (++scrollSeq);
    let signature = "";
    const layout = () => {
      const row = track.firstElementChild;
      if (!row) {
        el.style.maxHeight = "";
        track.style.animation = "none";
        el.classList.remove("is-scrolling");
        signature = "";
        return;
      }
      const count = Math.max(1, Number(visibleCount) || 1);
      const rows = track.children;
      let maxHeight = 0;
      const sample = Math.min(count, rows.length);
      for (let i = 0; i < sample; i++) maxHeight += rows[i].getBoundingClientRect().height;
      if (sample < count) maxHeight += row.getBoundingClientRect().height * (count - sample);
      maxHeight += 7 * (count - 1);
      el.style.maxHeight = maxHeight + "px";
      const rawDistance = track.offsetHeight - el.clientHeight;
      const distance = rawDistance > 1 ? rawDistance : 0;
      const spd = Number(speed) || 0;
      const sig = distance + ":" + spd + ":" + Math.round(maxHeight);
      if (sig === signature) return;
      signature = sig;
      track.style.animation = "none";
      el.scrollTop = 0;
      const scrolling = distance > 0 && spd > 0;
      el.style.overflowY = scrolling ? "hidden" : "auto";
      el.classList.toggle("is-scrolling", scrolling);
      if (!scrolling) { style.textContent = ""; return; }
      const duration = 2 * distance / spd + 3;
      const pause = 150 / duration;
      style.textContent = "@keyframes " + name + "{0%," + pause +
        "%{transform:translateY(0)}50%," + (50 + pause) +
        "%{transform:translateY(-" + distance + "px)}100%{transform:translateY(0)}}";
      void track.offsetHeight;
      track.style.animation = name + " " + duration + "s linear infinite";
    };
    layout();
    let observer;
    if (typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(layout);
      observer.observe(track);
      observer.observe(el);
    }
    const timer = setInterval(layout, 1000);
    state.cleanups.push(() => {
      clearInterval(timer);
      if (observer) observer.disconnect();
      style.remove();
    });
  }

  function setupAnnouncement(el, mode) {
    const layout = () => {
      const track = el.firstElementChild;
      const copyEl = track ? track.firstElementChild : null;
      const textEl = copyEl ? copyEl.firstElementChild : null;
      const resolved = mode === "always" || mode === "off" ? mode : "auto";
      if (resolved === "off") {
        el.classList.add("is-static", "is-wrapped");
        return;
      }
      el.classList.remove("is-wrapped");
      if (resolved === "always") { el.classList.remove("is-static"); return; }
      const textWidth = textEl ? textEl.getBoundingClientRect().width : 0;
      const boxWidth = Math.max(0, (el.clientWidth || 0) - 28);
      const fits = boxWidth > 0 && textWidth > 0 && textWidth <= boxWidth + 1;
      el.classList.toggle("is-static", fits);
    };
    layout();
    let observer;
    if (typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(layout);
      observer.observe(el);
      const textEl = el.firstElementChild?.firstElementChild?.firstElementChild;
      if (textEl) observer.observe(textEl);
    }
    const timer = setInterval(layout, 1000);
    state.cleanups.push(() => {
      clearInterval(timer);
      if (observer) observer.disconnect();
    });
  }

  function render() {
    state.cleanups.forEach(fn => { try { fn(); } catch (_) {} });
    state.cleanups = [];
    applyVars();

    const d = state.display || {};
    let data;
    if (state.snapshot && typeof state.snapshot === "object") {
      const snap = state.snapshot;
      data = withStats({
        announcement: snap.announcement || "",
        serving: snap.serving || null,
        main: Array.isArray(snap.main) ? snap.main : [],
        hold: Array.isArray(snap.hold) ? snap.hold : [],
      });
      if (snap.stats) data.stats = snap.stats;
      if (snap.guard_stats) data.guard_stats = snap.guard_stats;
    } else {
      data = buildMock(state.scenario);
    }

    const holdTitle = d.hold_title || (state.snapshot && state.snapshot.display && state.snapshot.display.hold_title) || "过号保留区";
    const gs = data.guard_stats || {};
    const statsHtml = (d.show_stats !== false)
      ? '<header class="panel stats">' +
        '<span class="stats-star" aria-hidden="true">✦</span>' +
        ((gs.governor || gs.admiral)
          ? (gs.governor ? '<span>总督：<b>' + esc(gs.governor) + "</b></span>" : "") +
            (gs.admiral ? '<span>提督：<b>' + esc(gs.admiral) + "</b></span>" : "") +
            '<span>舰长：<b>' + esc(gs.captain || 0) + "</b></span>"
          : '<span>舰长：<b>' + esc(data.stats.captain || 0) + "</b> 人</span>") +
        '<span class="divider">|</span>' +
        '<span>礼物/SC：<b>' + esc(data.stats.gift || 0) + "</b> 人</span>" +
        "</header>"
      : "";

    const announcementHtml = data.announcement
      ? '<section class="panel announcement" aria-label="排队说明">' +
        '<div class="ticker-track" style="--duration:' + Math.max(24, data.announcement.length * 0.4) + 's">' +
          '<span class="ticker-copy"><span class="ticker-text">' + esc(data.announcement) + "</span></span>" +
          '<span class="ticker-copy" aria-hidden="true">' + esc(data.announcement) + "</span>" +
        "</div></section>"
      : "";

    const servingHtml = data.serving
      ? '<article class="panel row serving">' +
          '<div class="number">1</div><div class="min-w-0">' +
            '<div class="label"><span class="live-dot" aria-hidden="true"></span>正在服务</div>' +
            '<div class="identity">' +
              (d.show_badge !== false
                ? '<span class="badge ' + tierClass(data.serving.tier, data.serving.guard_level) + '">' +
                  esc(tierName(data.serving.tier, data.serving.guard_level)) + "</span>" : "") +
              (data.serving.effective_amount && data.serving.effective_amount !== "0"
                ? '<span class="amount">¥' + esc(data.serving.effective_amount) + "</span>" : "") +
              '<span class="nickname">' + esc(data.serving.nickname) + "</span>" +
            "</div>" +
            (data.serving.note
              ? '<p class="note">' + (d.show_note_prefix ? '<span class="note-prefix">备注：</span>' : "") +
                esc(data.serving.note) + "</p>" : "") +
          "</div></article>"
      : (data.main.length ? '<div class="panel empty">等待主播开始服务</div>' : "");

    const mainRows = data.main.map(item => rowHtml(item, false, d)).join("");
    const mainHtml = '<div class="queue-viewport" data-scroll="main"><div class="queue-track">' +
      mainRows + "</div></div>";

    const emptyHtml = (!data.serving && !data.main.length)
      ? '<div class="panel empty">当前暂无排队</div>' : "";

    const showHold = d.show_hold_queue_on_overlay !== false && data.hold.length;
    const holdRows = data.hold.map(item => rowHtml(item, true, d)).join("");
    const holdHtml = showHold
      ? '<section class="panel hold">' +
        '<h2><span class="stats-star" aria-hidden="true">✦</span>' + esc(holdTitle) +
        "（" + data.hold.length + " 人）</h2>" +
        '<div class="queue-viewport" data-scroll="hold"><div class="queue-track">' +
        holdRows + "</div></div></section>"
      : "";

    root.innerHTML = announcementHtml + statsHtml + servingHtml + mainHtml + emptyHtml + holdHtml;

    const ann = root.querySelector(".announcement");
    if (ann) setupAnnouncement(ann, d.announcement_scroll || "auto");
    root.querySelectorAll(".queue-viewport").forEach(el => {
      const isHold = el.getAttribute("data-scroll") === "hold";
      const visible = isHold
        ? (Number(d.hold_visible_count) || Number(d.visible_count) || 4)
        : (Number(d.visible_count) || 12);
      setupAutoScroll(el, visible, d.scroll_speed == null ? 24 : d.scroll_speed);
    });
    if (window.parent) {
      window.parent.postMessage({
        type: "skin-preview-counts",
        main: data.main.length,
        hold: data.hold.length,
      }, "*");
    }
  }

  window.addEventListener("message", event => {
    const msg = event.data;
    if (!msg || msg.type !== "skin-preview") return;
    state.vars = msg.vars || {};
    state.display = msg.display || {};
    state.scenario = msg.scenario || "normal";
    state.snapshot = msg.snapshot || null;
    render();
  });

  render();
  if (window.parent) window.parent.postMessage({ type: "skin-preview-ready" }, "*");
})();
