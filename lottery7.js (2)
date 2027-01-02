(function () {
  "use strict";

  var BAL_KEY = "yd245_wallet_balance_v1";
  var HIST_KEY = "yd245_lottery7_history_v1";
  var BET_KEY = "yd245_lottery7_bets_v1";
  var ROUND_SEC = 30;
  var LOCK_SEC = 5;
  var MIN_SPIN_MS = 4000;
  var MAX_SPIN_MS = 5000;
  var CLEAR_GRID_GLOW_MS = 1000;
  var STAKES = [100, 500, 1000, 5000, 10000, 70000, 100000];
  var SVG_NS = "http://www.w3.org/2000/svg";

  var applyingBal = false;
  var lastBalWriteAt = 0;

  var state = {
    period: makePeriod(),
    secLeft: ROUND_SEC,
    selectedType: "NUMBER",
    selectedPick: 7,
    stake: 5000,
    activeTab: "RESULTS",
    wheelAngle: 0,
    spinMs: 4500,
    spinning: false,
    showGridResult: false,
    gridGlowTimer: null,
    timerId: null,
    rounds: loadJson(HIST_KEY, seedRounds()),
    bets: loadJson(BET_KEY, []),
    lastDraw: null
  };

  function pad2(n) { return n < 10 ? "0" + n : String(n); }
  function fmtK(n) {
    return "K" + Number(n || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  function makePeriod() {
    var d = new Date();
    var slot = Math.floor((d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds()) / ROUND_SEC) + 1;
    return "7L" + d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate()) + String(slot).padStart(4, "0");
  }
  function loadJson(k, fallback) {
    try { var v = JSON.parse(localStorage.getItem(k) || "null"); return v || fallback; } catch (e) { return fallback; }
  }
  function saveJson(k, v) {
    try { localStorage.setItem(k, JSON.stringify(v.slice(0, 40))); } catch (e) {}
  }

  function getUid() {
    try {
      var s = JSON.parse(localStorage.getItem("yd245_active_session_v1") || "null");
      if (s && (s.uid || s.userId || s.id)) {
        return String(s.uid || s.userId || s.id).replace(/\D/g, "") || "17651668";
      }
    } catch (e) {}
    if (window.currentUserId) return String(window.currentUserId).trim();
    return "17651668";
  }

  function parseNum(v) {
    if (typeof v === "number") return isFinite(v) ? v : NaN;
    var c = String(v == null ? "" : v).replace(/[^0-9.-]/g, "");
    var n = Number(c);
    return isFinite(n) ? n : NaN;
  }

  function getBal() {
    if (Date.now() - lastBalWriteAt < 1500 && typeof window.currentUserBalance === "number" && !isNaN(window.currentUserBalance)) {
      return Math.max(0, Number(window.currentUserBalance));
    }
    var uid = getUid();
    try {
      var rawScoped = localStorage.getItem(BAL_KEY + "_" + uid);
      if (rawScoped !== null && rawScoped !== "") {
        var ns = parseNum(rawScoped);
        if (!isNaN(ns)) return Math.max(0, ns);
      }
      var raw = localStorage.getItem(BAL_KEY);
      if (raw !== null && raw !== "") {
        var n = parseNum(raw);
        if (!isNaN(n)) return Math.max(0, n);
      }
    } catch (e) {}
    if (typeof window.currentUserBalance === "number" && !isNaN(window.currentUserBalance)) {
      return Math.max(0, Number(window.currentUserBalance));
    }
    return 0;
  }

  function setBal(next) {
    if (applyingBal) return;
    applyingBal = true;
    try {
      var clean = Math.max(0, Number(next || 0));
      lastBalWriteAt = Date.now();
      window.currentUserBalance = clean;
      window.currentUserUnit = clean;

      var uid = getUid();
      try {
        localStorage.setItem(BAL_KEY, String(clean));
        localStorage.setItem(BAL_KEY + "_" + uid, String(clean));
      } catch (e) {}

      try {
        var sRaw = localStorage.getItem("yd245_active_session_v1");
        if (sRaw) {
          var s = JSON.parse(sRaw);
          if (s && typeof s === "object") {
            s.balance = clean;
            localStorage.setItem("yd245_active_session_v1", JSON.stringify(s));
          }
        }
      } catch (e) {}

      var fmt = fmtK(clean);
      ["userUnit", "displayCoins", "userCoins", "meModalCoins", "yd245L7Bal"].forEach(function (id) {
        var el = document.getElementById(id);
        if (el) el.textContent = fmt;
      });
      document.querySelectorAll("div, span, button, p").forEach(function (el) {
        if (el.children.length === 0 && /လက်ကျန်ငွေ\s*:/i.test((el.textContent || "").trim())) {
          el.textContent = "လက်ကျန်ငွေ: " + fmt;
        }
      });

      try {
        window.dispatchEvent(new CustomEvent("yd245:balance-updated", {
          detail: { balance: clean, userId: uid, source: "lottery7" }
        }));
      } catch (e) {}
    } finally {
      setTimeout(function () { applyingBal = false; }, 100);
    }
  }

  window.addEventListener("yd245:balance-updated", function (ev) {
    if (applyingBal) return;
    if (Date.now() - lastBalWriteAt < 1500) return;
    var d = ev && ev.detail ? ev.detail : {};
    if (d.source === "lottery7") return;
    var n = parseNum(d.balance);
    if (!isNaN(n)) {
      var clean = Math.max(0, n);
      window.currentUserBalance = clean;
      window.currentUserUnit = clean;
      var el = document.getElementById("yd245L7Bal");
      if (el) el.textContent = fmtK(clean);
    }
  });

  function drawNum() { return Math.floor(Math.random() * 10); }
  function colorOf(n) {
    if (n === 0) return "RED/VIOLET";
    if (n === 5) return "GREEN/VIOLET";
    return n % 2 === 0 ? "RED" : "GREEN";
  }
  function colorMm(c) {
    if (!c) return "ခရမ်း";
    if (c.indexOf("GREEN") !== -1) return "စိမ်း";
    if (c.indexOf("RED") !== -1) return "နီ";
    return "ခရမ်း";
  }
  function pointerColorAtAngle(deg) {
    var mod = ((deg % 360) + 360) % 360;
    var under = (360 - mod) % 360;
    if (under < 120) return "GREEN";
    if (under < 240) return "RED";
    return "VIOLET";
  }
  function primaryColorsOf(n) {
    if (state.lastDraw && Number(state.lastDraw.num) === Number(n) && state.lastDraw.color) {
      return [state.lastDraw.color];
    }
    if (n === 0) return ["RED", "VIOLET"];
    if (n === 5) return ["GREEN", "VIOLET"];
    return n % 2 === 0 ? ["RED"] : ["GREEN"];
  }
  function sizeOf(n) { return Number(n) >= 5 ? "BIG" : "SMALL"; }
  function sizeMm(s) { return s === "BIG" ? "အကြီး" : "အသေး"; }
  function zoneOf(n) {
    if (n === 7) return "LUCKY_7";
    return n < 7 ? "UNDER_7" : "OVER_7";
  }
  function seedRounds() {
    var arr = [];
    for (var i = 0; i < 6; i++) {
      var n = drawNum();
      arr.push({ period: "7L-SEED-" + (206 - i), num: n, color: colorOf(n), size: sizeOf(n), zone: zoneOf(n) });
    }
    return arr;
  }
  function calcPayout(bet, drawNum) {
    var c = colorOf(drawNum);
    var s = sizeOf(drawNum);
    var z = zoneOf(drawNum);
    if (bet.type === "NUMBER" && Number(bet.pick) === drawNum) return bet.stake + bet.stake * 5;
    if (bet.type === "SIZE" && bet.pick === s) return bet.stake * 1.95;
    if (bet.type === "COLOR") {
      if (bet.pick === "VIOLET" && (drawNum === 0 || drawNum === 5)) return bet.stake * 4.5;
      if (c.indexOf(bet.pick) !== -1) return bet.stake * (drawNum === 0 || drawNum === 5 ? 1.5 : 1.95);
    }
    if (bet.type === "ZONE" && bet.pick === z) {
      return z === "LUCKY_7" ? bet.stake + bet.stake * 5 : bet.stake * 1.95;
    }
    return 0;
  }

  function polar(cx, cy, r, deg) {
    var rad = (deg - 90) * Math.PI / 180;
    return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
  }

  function ringSlicePath(cx, cy, rIn, rOut, a0, a1) {
    var p1 = polar(cx, cy, rOut, a0);
    var p2 = polar(cx, cy, rOut, a1);
    var p3 = polar(cx, cy, rIn, a1);
    var p4 = polar(cx, cy, rIn, a0);
    var large = (a1 - a0) > 180 ? 1 : 0;
    return [
      "M", p1.x.toFixed(2), p1.y.toFixed(2),
      "A", rOut, rOut, 0, large, 1, p2.x.toFixed(2), p2.y.toFixed(2),
      "L", p3.x.toFixed(2), p3.y.toFixed(2),
      "A", rIn, rIn, 0, large, 0, p4.x.toFixed(2), p4.y.toFixed(2),
      "Z"
    ].join(" ");
  }

  function svgEl(tag, attrs) {
    var el = document.createElementNS(SVG_NS, tag);
    Object.keys(attrs || {}).forEach(function (k) { el.setAttribute(k, String(attrs[k])); });
    return el;
  }

  function buildDualRingWheel() {
    var host = document.getElementById("yd245L7WheelHost");
    if (!host) return;
    host.innerHTML = "";

    var winNum = state.lastDraw ? Number(state.lastDraw.num) : null;
    var winColors = state.lastDraw ? primaryColorsOf(winNum) : [];

    var size = 310;
    var cx = size / 2;
    var cy = size / 2;
    var svg = svgEl("svg", {
      viewBox: "0 0 " + size + " " + size,
      style: "width:100%;max-width:268px;height:auto;display:block;margin:0 auto;filter:drop-shadow(0 10px 20px rgba(0,0,0,.45));"
    });

    var defs = svgEl("defs", {});
    var grad = svgEl("radialGradient", { id: "l7CenterGrad", cx: "35%", cy: "30%" });
    grad.appendChild(svgEl("stop", { offset: "0%", "stop-color": "#fef9c3" }));
    grad.appendChild(svgEl("stop", { offset: "45%", "stop-color": "#facc15" }));
    grad.appendChild(svgEl("stop", { offset: "100%", "stop-color": "#b45309" }));
    defs.appendChild(grad);
    svg.appendChild(defs);

    svg.appendChild(svgEl("circle", {
      cx: cx, cy: cy, r: 150,
      fill: "#0b1120", stroke: "#fde047", "stroke-width": "3.5"
    }));

    var rotGroup = svgEl("g", {
      id: "yd245L7WheelRot",
      style: "transform-origin:" + cx + "px " + cy + "px;transition:transform " + (state.spinMs / 1000) + "s cubic-bezier(.08,.94,.16,1);transform:rotate(" + state.wheelAngle + "deg);"
    });

    var outerColors = [
      { pick: "GREEN", label: "GREEN", fill: "#16a34a", a0: 0, a1: 120 },
      { pick: "RED", label: "RED", fill: "#dc2626", a0: 120, a1: 240 },
      { pick: "VIOLET", label: "VIOLET", fill: "#9333ea", a0: 240, a1: 360 }
    ];
    outerColors.forEach(function (seg) {
      var picked = state.selectedType === "COLOR" && state.selectedPick === seg.pick;
      var won = winColors.indexOf(seg.pick) !== -1;
      var path = svgEl("path", {
        d: ringSlicePath(cx, cy, 96, 145, seg.a0, seg.a1),
        fill: seg.fill,
        stroke: won ? "#ffffff" : (picked ? "#fde047" : "#0f172a"),
        "stroke-width": won ? "5" : (picked ? "3.5" : "2.5"),
        style: "cursor:pointer;"
      });
      path.addEventListener("click", function () { window.l7Pick("COLOR", seg.pick); });
      rotGroup.appendChild(path);

      var mid = (seg.a0 + seg.a1) / 2;
      var lp = polar(cx, cy, 121, mid);
      var txt = svgEl("text", {
        x: lp.x, y: lp.y + 4,
        "text-anchor": "middle",
        fill: won ? "#fef08a" : "#ffffff",
        "font-size": "12",
        "font-weight": "900",
        "letter-spacing": "0.6",
        transform: "rotate(" + (mid > 90 && mid < 270 ? mid + 180 : mid) + " " + lp.x + " " + lp.y + ")",
        style: "pointer-events:none;"
      });
      txt.textContent = seg.label;
      rotGroup.appendChild(txt);
    });

    for (var n = 0; n < 10; n++) {
      var a0 = n * 36;
      var a1 = a0 + 36;
      var pickedNum = state.selectedType === "NUMBER" && Number(state.selectedPick) === n;
      var wonNum = winNum === n;
      var baseFill = n === 7 ? "#92400e" : (n % 2 === 0 ? "#1e293b" : "#111827");
      var nPath = svgEl("path", {
        d: ringSlicePath(cx, cy, 46, 95, a0, a1),
        fill: wonNum ? "#fde047" : (pickedNum ? "#f59e0b" : baseFill),
        stroke: wonNum ? "#ffffff" : (pickedNum ? "#fef08a" : "#475569"),
        "stroke-width": wonNum ? "4.5" : (pickedNum ? "3" : "1.8"),
        style: "cursor:pointer;"
      });
      (function (numVal) {
        nPath.addEventListener("click", function () { window.l7Pick("NUMBER", numVal); });
      })(n);
      rotGroup.appendChild(nPath);

      var midN = a0 + 18;
      var np = polar(cx, cy, 71, midN);
      var nTxt = svgEl("text", {
        x: np.x, y: np.y + 5,
        "text-anchor": "middle",
        fill: (wonNum || pickedNum) ? "#0f172a" : "#f8fafc",
        "font-size": "15",
        "font-weight": "900",
        style: "pointer-events:none;"
      });
      nTxt.textContent = String(n);
      rotGroup.appendChild(nTxt);
    }

    svg.appendChild(rotGroup);

    svg.appendChild(svgEl("circle", {
      cx: cx, cy: cy, r: 44,
      fill: "url(#l7CenterGrad)", stroke: "#fef9c3", "stroke-width": "3.5"
    }));
    var cTxt = svgEl("text", {
      x: cx, y: cy + 4,
      "text-anchor": "middle",
      fill: "#111827",
      "font-size": "12.5",
      "font-weight": "900"
    });
    cTxt.textContent = "7 lottery";
    svg.appendChild(cTxt);

    svg.appendChild(svgEl("polygon", {
      points: (cx - 11) + ",2 " + (cx + 11) + ",2 " + cx + ",24",
      fill: "#ef4444", stroke: "#fef08a", "stroke-width": "2"
    }));

    host.appendChild(svg);
  }

  function syncSelectionStyles() {
    var canGlowGrid = state.showGridResult && state.lastDraw && state.secLeft > LOCK_SEC;
    var winNum = canGlowGrid ? Number(state.lastDraw.num) : null;
    var winColors = canGlowGrid ? primaryColorsOf(winNum) : [];
    var winSize = canGlowGrid ? (state.lastDraw.size || sizeOf(winNum)) : null;

    document.querySelectorAll("[data-l7-type]").forEach(function (btn) {
      var t = btn.getAttribute("data-l7-type");
      var p = btn.getAttribute("data-l7-pick");
      var picked = state.selectedType === t && String(state.selectedPick) === String(p);
      var won =
        (t === "NUMBER" && winNum === Number(p)) ||
        (t === "COLOR" && winColors.indexOf(p) !== -1) ||
        (t === "SIZE" && winSize === p);

      if (won) {
        btn.style.border = "2px solid #ffffff";
        btn.style.boxShadow = "0 0 0 2px #fde047, 0 0 18px rgba(254,240,138,.95)";
        btn.style.transform = "scale(1.05)";
      } else if (picked) {
        btn.style.border = "2px solid #fde047";
        btn.style.boxShadow = "0 0 0 2px rgba(253,224,71,.55), 0 0 12px rgba(251,191,36,.45)";
        btn.style.transform = "scale(1.03)";
      } else {
        btn.style.border = "1px solid transparent";
        btn.style.boxShadow = "none";
        btn.style.transform = "scale(1)";
      }
    });

    document.querySelectorAll("[data-l7-stake]").forEach(function (btn) {
      var v = Number(btn.getAttribute("data-l7-stake"));
      var active = Number(state.stake) === v;
      btn.style.borderColor = active ? "#fde047" : "#374151";
      btn.style.boxShadow = active ? "0 0 0 1.5px rgba(253,224,71,.5)" : "none";
    });
  }

  function syncLockUi() {
    var locked = state.secLeft <= LOCK_SEC || state.spinning;
    var overlay = document.getElementById("yd245L7LockOverlay");
    var countEl = document.getElementById("yd245L7LockCount");
    var betBtn = document.getElementById("yd245L7BetBtn");
    if (overlay) overlay.style.display = state.secLeft <= LOCK_SEC ? "flex" : "none";
    if (countEl) countEl.textContent = state.secLeft + "s";
    if (betBtn) {
      betBtn.disabled = locked;
      betBtn.style.opacity = locked ? "0.45" : "1";
      betBtn.style.cursor = locked ? "not-allowed" : "pointer";
      betBtn.textContent = state.spinning ? "ဘီးလှည့်နေသည်..." : (state.secLeft <= LOCK_SEC ? ("ပိတ်ထားသည် (" + state.secLeft + "s)") : "ထိုးမည်");
    }
  }

  function ensureUi() {
    if (document.getElementById("yd245Lottery7Modal")) return;
    var wrap = document.createElement("div");
    wrap.id = "yd245Lottery7Modal";
    wrap.style.cssText = "display:none;position:fixed;inset:0;z-index:2147483647;background:#0b1120;color:#f9fafb;overflow-y:auto;padding:10px 12px 36px;font-family:sans-serif;box-sizing:border-box;";
    wrap.innerHTML =
      '<div style="display:flex;justify-content:space-between;align-items:center;background:#111827;padding:10px 12px;border-radius:12px;border:1px solid #f59e0b;">' +
      '  <strong style="font-size:15px;color:#fbbf24;">7 Lottery Wheel</strong>' +
      '  <button type="button" onclick="window.closeLottery7Game()" style="background:#ef4444;color:#fff;border:none;border-radius:9px;padding:6px 11px;font-weight:900;cursor:pointer;">ပိတ်မည်</button>' +
      '</div>' +
      '<div style="margin-top:8px;background:linear-gradient(135deg,#92400e,#d97706);padding:11px 13px;border-radius:14px;display:flex;justify-content:space-between;align-items:center;">' +
      '  <div><div style="font-size:11px;opacity:.92;">လက်ကျန်ငွေ</div><div id="yd245L7Bal" style="font-size:20px;font-weight:900;">K0.00</div></div>' +
      '  <div style="text-align:right;"><div id="yd245L7Period" style="font-size:11px;opacity:.92;"></div><div id="yd245L7Timer" style="font-size:22px;font-weight:900;color:#fef08a;">00:30</div></div>' +
      '</div>' +
      '<div style="margin-top:8px;background:#111827;padding:10px;border-radius:14px;border:1px solid #1e293b;">' +
      '  <div id="yd245L7WheelHost"></div>' +
      '  <div id="yd245L7WinBanner" style="margin-top:8px;text-align:center;font-size:12px;font-weight:800;color:#fde047;min-height:18px;"></div>' +
      '</div>' +
      '<div id="yd245L7BetGrid" style="position:relative;margin-top:8px;background:#111827;padding:10px;border-radius:14px;border:1px solid #1e293b;overflow:hidden;">' +
      '  <div id="yd245L7LockOverlay" style="display:none;position:absolute;inset:0;z-index:25;background:rgba(2,6,23,.82);backdrop-filter:blur(2px);align-items:center;justify-content:center;flex-direction:column;gap:4px;">' +
      '    <div style="font-size:12px;color:#fde047;font-weight:800;">အကွက်ပိတ်ချိန်</div>' +
      '    <div id="yd245L7LockCount" style="font-size:44px;font-weight:900;color:#fff;line-height:1;">5s</div>' +
      '  </div>' +
      '  <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;">' +
      '    <button type="button" data-l7-type="COLOR" data-l7-pick="GREEN" onclick="window.l7Pick(\'COLOR\',\'GREEN\')" style="background:#16a34a;color:#fff;border-radius:8px;padding:8px;font-weight:900;font-size:12px;transition:.15s;">GREEN</button>' +
      '    <button type="button" data-l7-type="COLOR" data-l7-pick="VIOLET" onclick="window.l7Pick(\'COLOR\',\'VIOLET\')" style="background:#9333ea;color:#fff;border-radius:8px;padding:8px;font-weight:900;font-size:12px;transition:.15s;">VIOLET</button>' +
      '    <button type="button" data-l7-type="COLOR" data-l7-pick="RED" onclick="window.l7Pick(\'COLOR\',\'RED\')" style="background:#dc2626;color:#fff;border-radius:8px;padding:8px;font-weight:900;font-size:12px;transition:.15s;">RED</button>' +
      '  </div>' +
      '  <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:6px;">' +
      '    <button type="button" data-l7-type="SIZE" data-l7-pick="BIG" onclick="window.l7Pick(\'SIZE\',\'BIG\')" style="background:#f59e0b;color:#0f172a;border-radius:8px;padding:8px;font-weight:900;font-size:12px;transition:.15s;">BIG (5-9)</button>' +
      '    <button type="button" data-l7-type="SIZE" data-l7-pick="SMALL" onclick="window.l7Pick(\'SIZE\',\'SMALL\')" style="background:#38bdf8;color:#0f172a;border-radius:8px;padding:8px;font-weight:900;font-size:12px;transition:.15s;">SMALL (0-4)</button>' +
      '  </div>' +
      '  <div id="yd245L7Nums" style="display:grid;grid-template-columns:repeat(5,1fr);gap:5px;margin-top:6px;"></div>' +
      '</div>' +
      '<div style="margin-top:8px;background:#111827;padding:10px;border-radius:14px;border:1px solid #1e293b;">' +
      '  <div id="yd245L7Stakes" style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px;"></div>' +
      '  <div id="yd245L7SelText" style="margin-top:8px;font-size:12px;color:#e5e7eb;"></div>' +
      '  <button id="yd245L7BetBtn" type="button" onclick="window.l7PlaceBet()" style="width:100%;margin-top:8px;background:#22c55e;color:#052e16;border:none;border-radius:11px;padding:11px;font-size:15px;font-weight:900;cursor:pointer;">ထိုးမည်</button>' +
      '</div>' +
      '<div style="margin-top:8px;background:#111827;padding:10px;border-radius:14px;border:1px solid #1e293b;">' +
      '  <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px;">' +
      '    <button id="yd245L7TabRes" type="button" onclick="window.l7Tab(\'RESULTS\')" style="background:#d97706;color:#fff;border:none;border-radius:9px;padding:8px;font-weight:900;cursor:pointer;">ရလဒ်မှတ်တမ်း</button>' +
      '    <button id="yd245L7TabMy" type="button" onclick="window.l7Tab(\'MINE\')" style="background:#374151;color:#fff;border:none;border-radius:9px;padding:8px;font-weight:900;cursor:pointer;">မိမိမှတ်တမ်း</button>' +
      '  </div>' +
      '  <div id="yd245L7TabBody" style="font-size:12px;line-height:1.7;"></div>' +
      '</div>' +
      '<div id="yd245L7Popup" style="display:none;position:fixed;inset:0;z-index:2147483647;background:rgba(3,7,18,.82);align-items:center;justify-content:center;padding:16px;box-sizing:border-box;">' +
      '  <div id="yd245L7PopupCard" style="width:100%;max-width:360px;background:#111827;border-radius:18px;padding:18px;border:2px solid #fbbf24;">' +
      '    <div id="yd245L7PopTitle" style="font-size:20px;font-weight:900;text-align:center;"></div>' +
      '    <div id="yd245L7PopDetails" style="margin-top:12px;font-size:13px;line-height:1.8;color:#f3f4f6;"></div>' +
      '    <button type="button" onclick="window.closeL7Popup()" style="width:100%;margin-top:14px;background:#f59e0b;color:#111827;border:none;border-radius:12px;padding:11px;font-weight:900;cursor:pointer;">အိုကေ</button>' +
      '  </div>' +
      '</div>';
    document.body.appendChild(wrap);

    var numBox = document.getElementById("yd245L7Nums");
    var numHtml = "";
    for (var n = 0; n < 10; n++) {
      numHtml += '<button type="button" data-l7-type="NUMBER" data-l7-pick="' + n + '" onclick="window.l7Pick(\'NUMBER\',' + n + ')" style="background:#1f2937;color:#fff;border-radius:7px;padding:7px;font-weight:900;font-size:12px;transition:.15s;">' + n + '</button>';
    }
    numBox.innerHTML = numHtml;

    var stakeBox = document.getElementById("yd245L7Stakes");
    stakeBox.innerHTML = STAKES.map(function (v) {
      return '<button type="button" data-l7-stake="' + v + '" onclick="window.l7Stake(' + v + ')" style="background:#1f2937;color:#fff;border:1px solid #374151;border-radius:8px;padding:7px 4px;font-size:12px;font-weight:800;cursor:pointer;transition:.15s;">K ' + v.toLocaleString("en-US") + '</button>';
    }).join("");
  }

  function showPopup(rec, roundBets, wonTotal) {
    var pop = document.getElementById("yd245L7Popup");
    var card = document.getElementById("yd245L7PopupCard");
    var title = document.getElementById("yd245L7PopTitle");
    var details = document.getElementById("yd245L7PopDetails");
    if (!pop || !roundBets.length) return;

    var stakeSum = roundBets.reduce(function (s, b) { return s + Number(b.stake || 0); }, 0);
    var isWin = wonTotal > 0;
    var net = wonTotal - stakeSum;
    var sz = rec.size || sizeOf(rec.num);

    card.style.borderColor = isWin ? "#22c55e" : "#ef4444";
    title.style.color = isWin ? "#4ade80" : "#f87171";
    title.textContent = isWin ? "7 Lottery နိုင်ပါပြီ!" : "7 Lottery ရှုံးနိမ့်ပါသည်";

    var rows = roundBets.map(function (b) {
      return "<li>" + b.type + " " + b.pick + " | လောင်းကြေး " + fmtK(b.stake) + " | ရလဒ် " + (b.payout > 0 ? "+" + fmtK(b.payout) : "K0.00") + "</li>";
    }).join("");

    details.innerHTML =
      "<div><strong>Period:</strong> #" + rec.period + "</div>" +
      "<div><strong>ထွက်ရလဒ်:</strong> " + sizeMm(sz) + " · " + colorMm(rec.color) + " · " + rec.num + "</div>" +
      "<div><strong>စုစုပေါင်း လောင်းကြေး:</strong> " + fmtK(stakeSum) + "</div>" +
      "<div><strong>ရရှိငွေ:</strong> " + fmtK(wonTotal) + "</div>" +
      "<div><strong>အသားတင်:</strong> " + (net >= 0 ? "+" : "-") + fmtK(Math.abs(net)) + "</div>" +
      "<div><strong>လက်ကျန်ငွေ:</strong> " + fmtK(getBal()) + "</div>" +
      "<ul style='padding-left:18px;margin:8px 0 0;'>" + rows + "</ul>";
    pop.style.display = "flex";
  }

  function settleRound() {
    if (state.spinning) return;
    state.spinning = true;
    state.showGridResult = false;
    if (state.gridGlowTimer) {
      clearTimeout(state.gridGlowTimer);
      state.gridGlowTimer = null;
    }

    state.spinMs = MIN_SPIN_MS + Math.floor(Math.random() * (MAX_SPIN_MS - MIN_SPIN_MS + 1));
    syncLockUi();

    var n = drawNum();
    var targetSliceCenter = n * 36 + 18;
    var currentMod = ((state.wheelAngle % 360) + 360) % 360;
    var delta = (360 - targetSliceCenter - currentMod + 360) % 360;
    var nextAngle = state.wheelAngle + 360 * 7 + delta;

    var rot = document.getElementById("yd245L7WheelRot");
    if (rot) {
      rot.style.transition = "transform " + (state.spinMs / 1000) + "s cubic-bezier(.08,.94,.16,1)";
      requestAnimationFrame(function () {
        requestAnimationFrame(function () {
          rot.style.transform = "rotate(" + nextAngle + "deg)";
        });
      });
    }
    state.wheelAngle = nextAngle;

    setTimeout(function () {
      var landedColor = pointerColorAtAngle(state.wheelAngle);
      var rec = { period: state.period, num: n, color: landedColor, size: sizeOf(n), zone: zoneOf(n) };
      state.lastDraw = rec;
      state.showGridResult = true;
      state.rounds.unshift(rec);
      saveJson(HIST_KEY, state.rounds);

      var wonTotal = 0;
      var roundBets = [];
      state.bets.forEach(function (b) {
        if (b.period === state.period && !b.settled) {
          b.settled = true;
          b.drawNum = n;
          b.payout = calcPayout(b, n);
          wonTotal += b.payout;
          roundBets.push(b);
        }
      });
      saveJson(BET_KEY, state.bets);
      if (wonTotal > 0) setBal(getBal() + wonTotal);

      var finishedPeriod = state.period;
      state.period = makePeriod();
      state.secLeft = ROUND_SEC;
      state.spinning = false;
      render();

      state.gridGlowTimer = setTimeout(function () {
        state.showGridResult = false;
        syncSelectionStyles();
      }, CLEAR_GRID_GLOW_MS);

      if (roundBets.length) showPopup({ period: finishedPeriod, num: n, color: rec.color, size: rec.size, zone: rec.zone }, roundBets, wonTotal);
    }, state.spinMs + 50);
  }

  function renderTabBody() {
    var body = document.getElementById("yd245L7TabBody");
    var rTab = document.getElementById("yd245L7TabRes");
    var mTab = document.getElementById("yd245L7TabMy");
    if (!body || !rTab || !mTab) return;

    if (state.activeTab === "MINE") {
      rTab.style.background = "#374151";
      mTab.style.background = "#d97706";
      if (!state.bets.length) {
        body.innerHTML = '<div style="color:#9ca3af;text-align:center;padding:8px;">ထိုးထားသော မှတ်တမ်း မရှိသေးပါ။</div>';
        return;
      }
      body.innerHTML = state.bets.slice(0, 12).map(function (b) {
        var st = !b.settled ? '<span style="color:#facc15;">စောင့်ဆိုင်းဆဲ</span>'
          : (b.payout > 0 ? '<span style="color:#4ade80;">နိုင် +' + fmtK(b.payout) + '</span>' : '<span style="color:#f87171;">ရှုံး</span>');
        var drawInfo = b.settled ? (" · " + sizeMm(sizeOf(b.drawNum)) + " · " + colorMm(colorOf(b.drawNum)) + " · " + b.drawNum) : "";
        return "<div style='border-bottom:1px solid #1f2937;padding:6px 0;'>#" + b.period + " · " + b.type + " " + b.pick + " (" + fmtK(b.stake) + ")" + drawInfo + " · " + st + "</div>";
      }).join("");
    } else {
      rTab.style.background = "#d97706";
      mTab.style.background = "#374151";
      body.innerHTML = state.rounds.slice(0, 10).map(function (r) {
        var sz = r.size || sizeOf(r.num);
        var cl = r.color || colorOf(r.num);
        return "<div style='display:flex;justify-content:space-between;gap:8px;border-bottom:1px solid #1f2937;padding:6px 0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;'>" +
          "<span>#" + r.period + "</span>" +
          "<span>" + sizeMm(sz) + "</span>" +
          "<span>" + colorMm(cl) + "</span>" +
          "<strong>" + r.num + "</strong>" +
          "</div>";
      }).join("");
    }
  }

  function render() {
    ensureUi();
    var balNow = getBal();
    window.currentUserBalance = balNow;
    window.currentUserUnit = balNow;
    var el = document.getElementById("yd245L7Bal");
    if (el) el.textContent = fmtK(balNow);

    buildDualRingWheel();
    document.getElementById("yd245L7Period").textContent = "Period: " + state.period;
    document.getElementById("yd245L7Timer").textContent = "00:" + pad2(state.secLeft);
    document.getElementById("yd245L7SelText").textContent =
      "ရွေးချယ်မှု: " + state.selectedType + " " + state.selectedPick + " | ပမာဏ: K" + state.stake.toLocaleString("en-US");
    var banner = document.getElementById("yd245L7WinBanner");
    if (banner) {
      if (state.lastDraw) {
        var sz = state.lastDraw.size || sizeOf(state.lastDraw.num);
        banner.textContent = "နောက်ဆုံးထွက်ရလဒ်: " + sizeMm(sz) + " · " + colorMm(state.lastDraw.color) + " · " + state.lastDraw.num;
      } else {
        banner.textContent = "";
      }
    }
    syncSelectionStyles();
    syncLockUi();
    renderTabBody();
  }

  function startLoop() {
    if (state.timerId) return;
    state.timerId = setInterval(function () {
      if (state.spinning) return;
      state.secLeft -= 1;
      if (state.secLeft <= 0) settleRound();
      else {
        var t = document.getElementById("yd245L7Timer");
        if (t) t.textContent = "00:" + pad2(state.secLeft);
        syncLockUi();
      }
    }, 1000);
  }

  window.openLottery7Game = function () {
    ensureUi();
    var m = document.getElementById("yd245Lottery7Modal");
    m.style.setProperty("display", "block", "important");
    m.style.setProperty("z-index", "2147483647", "important");
    render();
    startLoop();
  };
  window.closeLottery7Game = function () {
    var m = document.getElementById("yd245Lottery7Modal");
    if (m) m.style.display = "none";
  };
  window.closeL7Popup = function () {
    var p = document.getElementById("yd245L7Popup");
    if (p) p.style.display = "none";
  };
  window.l7Pick = function (t, p) { state.selectedType = t; state.selectedPick = p; render(); };
  window.l7Stake = function (v) { state.stake = Number(v || 100); render(); };
  window.l7Tab = function (tab) {
    state.activeTab = tab === "MINE" ? "MINE" : "RESULTS";
    state.bets = loadJson(BET_KEY, state.bets);
    renderTabBody();
  };
  window.l7PlaceBet = function () {
    if (state.spinning) return alert("ဘီးလှည့်နေဆဲ ဖြစ်ပါသည်။");
    if (state.secLeft <= LOCK_SEC) return alert("နောက်ဆုံး 5s အတွင်း ထိုးကြေးပိတ်ထားပါသည်။");
    var bal = getBal();
    if (bal < state.stake) return alert("လက်ကျန်ငွေ မလုံလောက်ပါ။");
    setBal(bal - state.stake);
    state.bets.unshift({ period: state.period, type: state.selectedType, pick: state.selectedPick, stake: state.stake, settled: false, payout: 0 });
    saveJson(BET_KEY, state.bets);
    state.activeTab = "MINE";
    renderTabBody();
    alert("7 Lottery ထိုးပြီးပါပြီ။ Round ပြီးရင် လှည့်ပြီး ရလဒ်တွက်ပေးပါမည်။");
  };

  window.__YD245_LOTTERY_ROUTER__ = true;

  function resolveCardGame(target) {
    if (!target || !target.closest) return null;
    if (target.closest("#yd245LikeGoModal, #yd245Lottery7Modal")) return null;

    var el = target.closest("button, a, [role='button'], .game-card, .lottery-card, div");
    for (var i = 0; i < 4 && el; i++) {
      var txt = (el.textContent || "").replace(/\s+/g, " ").trim();
      var attr = [
        el.getAttribute && el.getAttribute("data-game"),
        el.getAttribute && el.getAttribute("onclick"),
        el.getAttribute && el.getAttribute("id"),
        el.className
      ].join(" ");

      if (txt.length > 0 && txt.length <= 50) {
        if (/\b7\s*lottery\b/i.test(txt) || /lottery[\s_-]*7|l7/i.test(attr)) return "L7";
        if (/^like\s*go(\s*lottery)?$/i.test(txt) || /like[\s_-]*go|likego/i.test(attr)) return "LG";
      }
      el = el.parentElement;
    }
    return null;
  }

  var lastRouteAt = 0;
  function routeGameOpen(ev) {
    var game = resolveCardGame(ev.target);
    if (!game) return;

    ev.preventDefault();
    ev.stopPropagation();
    if (typeof ev.stopImmediatePropagation === "function") ev.stopImmediatePropagation();

    var now = Date.now();
    if (now - lastRouteAt < 250) return;
    lastRouteAt = now;

    if (game === "L7") {
      if (typeof window.closeLikeGoGame === "function") window.closeLikeGoGame();
      window.openLottery7Game();
    } else if (game === "LG") {
      if (typeof window.closeLottery7Game === "function") window.closeLottery7Game();
      if (typeof window.openLikeGoGame === "function") window.openLikeGoGame();
    }
  }

  document.addEventListener("pointerup", routeGameOpen, true);
  document.addEventListener("click", routeGameOpen, true);
})();
