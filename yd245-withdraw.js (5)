(function () {
  "use strict";

  var PAY_METHODS = {
    KP: {
      code: "KP",
      label: "KBZ Pay",
      logoUrl: "./kp.png",
      fallbackSvg:
        "data:image/svg+xml;utf8," +
        encodeURIComponent(
          '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64">' +
            '<rect rx="14" width="64" height="64" fill="#0056b3"/>' +
            '<text x="32" y="39" text-anchor="middle" fill="#ffffff" font-family="Arial,sans-serif" font-size="22" font-weight="900">KBZ</text>' +
          "</svg>"
        )
    },
    WP: {
      code: "WP",
      label: "Wave Pay",
      logoUrl: "./wp.png",
      fallbackSvg:
        "data:image/svg+xml;utf8," +
        encodeURIComponent(
          '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64">' +
            '<rect rx="14" width="64" height="64" fill="#ffd100"/>' +
            '<text x="32" y="39" text-anchor="middle" fill="#111827" font-family="Arial,sans-serif" font-size="18" font-weight="900">WAVE</text>' +
          "</svg>"
        )
    }
  };

  var BAL_KEYS = [
    "yd245_wallet_balance_v1",
    "yd245_balance",
    "walletBalance",
    "userBalance",
    "balance"
  ];
  var ACCT_KEY = "yd245_withdraw_accounts_v1";
  var TURNOVER_KEY = "yd245_turnover_v1";
  var DAILY_KEY = "yd245_withdraw_daily_v1";
  var HIST_KEY = "yd245_withdraw_records_v1";

  var MIN_WITHDRAW = 10000;
  var MAX_WITHDRAW = 1000000;
  var DAILY_LIMIT = 5;

  var state = {
    open: false,
    view: "main",
    method: "KP",
    amount: "",
    msg: "",
    error: "",
    resetTimerId: null,
    activeDate: null,
    lastKnownBal: null,
    suppressBalTurnoverSync: false,
    syncingHist: false
  };

  function cleanDigits(v) {
    return String(v || "").replace(/\D/g, "");
  }

  function todayKey() {
    var d = new Date();
    var p = function (x) { return x < 10 ? "0" + x : String(x); };
    return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate());
  }

  function nowText() {
    var d = new Date();
    var p = function (x) { return x < 10 ? "0" + x : String(x); };
    return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()) + " " + p(d.getHours()) + ":" + p(d.getMinutes());
  }

  function getMidnightCountdown() {
    var now = new Date();
    var nextMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0, 0);
    var diffSec = Math.max(0, Math.floor((nextMidnight.getTime() - now.getTime()) / 1000));
    var h = Math.floor(diffSec / 3600);
    var m = Math.floor((diffSec % 3600) / 60);
    var s = diffSec % 60;
    var pad = function (x) { return x < 10 ? "0" + x : String(x); };
    return pad(h) + ":" + pad(m) + ":" + pad(s);
  }

  function fmtK(n) {
    var v = Math.max(0, Number(n || 0));
    return "K" + v.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function maskPhone(phone) {
    var d = cleanDigits(phone);
    if (d.length <= 5) return d;
    return d.slice(0, 3) + "****" + d.slice(-3);
  }

  function getPlayerId() {
    try {
      var s = JSON.parse(localStorage.getItem("yd245_active_session_v1") || "null");
      if (s && (s.uid || s.userId || s.id)) return cleanDigits(s.uid || s.userId || s.id) || "11552420";
    } catch (_) {}
    var el = document.getElementById("displayId") || document.getElementById("meModalId");
    if (el && el.textContent) {
      var d = cleanDigits(el.textContent);
      if (d) return d;
    }
    return "11552420";
  }

  function getServerBase() {
    var base = String(window.YD245_SERVER_BASE || "").replace(/\/+$/, "");
    if (base) return base;
    var evUrl = String(window.YD245_SERVER_URL || "");
    if (evUrl.indexOf("/api/events") !== -1) return evUrl.replace(/\/api\/events.*$/, "");
    return "";
  }

  function readBalance() {
    var uid = getPlayerId();
    for (var i = 0; i < BAL_KEYS.length; i++) {
      var raw = localStorage.getItem(BAL_KEYS[i] + "_" + uid);
      if (raw === null || raw === "") raw = localStorage.getItem(BAL_KEYS[i]);
      var n = Number(String(raw || "").replace(/[^0-9.-]/g, ""));
      if (isFinite(n) && n >= 0 && raw !== null && raw !== "") return n;
    }
    var domIds = ["yd245AccBalText", "meModalUnit", "userUnit"];
    for (var j = 0; j < domIds.length; j++) {
      var el = document.getElementById(domIds[j]);
      if (el && el.textContent) {
        var m = Number(String(el.textContent).replace(/[^0-9.-]/g, ""));
        if (isFinite(m) && m >= 0) return m;
      }
    }
    return 0;
  }

  function writeBalance(nextBal, opts) {
    var uid = getPlayerId();
    var val = Math.max(0, Number(nextBal || 0));
    var skipSync = !!(opts && opts.skipTurnoverSync);
    var reason = (opts && opts.reason) || "withdraw_update";
    state.suppressBalTurnoverSync = true;
    try {
      for (var i = 0; i < BAL_KEYS.length; i++) {
        localStorage.setItem(BAL_KEYS[i] + "_" + uid, String(val));
        localStorage.setItem(BAL_KEYS[i], String(val));
      }
    } catch (_) {}
    window.currentUserBalance = val;
    state.lastKnownBal = val;

    var meUnitEl = document.getElementById("meModalUnit");
    if (meUnitEl) meUnitEl.textContent = fmtK(val);

    window.dispatchEvent(
      new CustomEvent("yd245:balance-updated", {
        detail: { balance: val, userId: uid, skipTurnoverSync: skipSync, reason: reason }
      })
    );
    setTimeout(function () {
      state.suppressBalTurnoverSync = false;
    }, 0);
  }

  function readAccounts() {
    var uid = getPlayerId();
    try {
      var raw = localStorage.getItem(ACCT_KEY + "_" + uid) || localStorage.getItem(ACCT_KEY);
      var obj = raw ? JSON.parse(raw) : {};
      return obj && typeof obj === "object" ? obj : {};
    } catch (_) {
      return {};
    }
  }

  function saveAccountLocked(method, holderName, phone) {
    var uid = getPlayerId();
    var all = readAccounts();
    if (all[method] && all[method].phone) return false;
    all[method] = {
      method: method,
      holderName: String(holderName || "").trim(),
      phone: cleanDigits(phone),
      locked: true
    };
    try {
      localStorage.setItem(ACCT_KEY + "_" + uid, JSON.stringify(all));
      localStorage.setItem(ACCT_KEY, JSON.stringify(all));
    } catch (_) {}
    return true;
  }

  function readTurnover() {
    var uid = getPlayerId();
    try {
      var raw = localStorage.getItem(TURNOVER_KEY + "_" + uid) || localStorage.getItem(TURNOVER_KEY);
      var obj = raw ? JSON.parse(raw) : null;
      if (obj && typeof obj === "object") {
        return {
          requiredBet: Math.max(0, Number(obj.requiredBet || 0)),
          remainingBet: Math.max(0, Number(obj.remainingBet || 0))
        };
      }
    } catch (_) {}
    return { requiredBet: 0, remainingBet: 0 };
  }

  function writeTurnover(obj) {
    var uid = getPlayerId();
    var clean = {
      requiredBet: Math.max(0, Number(obj.requiredBet || 0)),
      remainingBet: Math.max(0, Number(obj.remainingBet || 0))
    };
    try {
      localStorage.setItem(TURNOVER_KEY + "_" + uid, JSON.stringify(clean));
      localStorage.setItem(TURNOVER_KEY, JSON.stringify(clean));
    } catch (_) {}
    window.dispatchEvent(new CustomEvent("yd245:turnover-updated", { detail: clean }));
  }

  function addTurnoverRequirement(amount) {
    var add = Math.max(0, Number(amount || 0));
    if (!add) return;
    var cur = readTurnover();
    writeTurnover({ requiredBet: cur.requiredBet + add, remainingBet: cur.remainingBet + add });
    if (state.open) render();
  }

  function deductTurnoverOnBet(betAmount) {
    var bet = Math.max(0, Number(betAmount || 0));
    if (!bet) return;
    var cur = readTurnover();
    writeTurnover({ requiredBet: cur.requiredBet, remainingBet: Math.max(0, cur.remainingBet - bet) });
    if (state.open) render();
  }

  function readDailyCount() {
    var uid = getPlayerId();
    var today = todayKey();
    try {
      var raw = localStorage.getItem(DAILY_KEY + "_" + uid) || localStorage.getItem(DAILY_KEY);
      var obj = raw ? JSON.parse(raw) : null;
      if (!obj || obj.date !== today) {
        var fresh = { date: today, used: 0 };
        localStorage.setItem(DAILY_KEY + "_" + uid, JSON.stringify(fresh));
        localStorage.setItem(DAILY_KEY, JSON.stringify(fresh));
        return fresh;
      }
      return { date: today, used: Math.max(0, Number(obj.used || 0)) };
    } catch (_) {
      return { date: today, used: 0 };
    }
  }

  function incrementDailyCount() {
    var uid = getPlayerId();
    var d = readDailyCount();
    var next = { date: todayKey(), used: d.used + 1 };
    try {
      localStorage.setItem(DAILY_KEY + "_" + uid, JSON.stringify(next));
      localStorage.setItem(DAILY_KEY, JSON.stringify(next));
    } catch (_) {}
    return next;
  }

  function ensureDailyResetWatcher() {
    state.activeDate = todayKey();
    if (state.resetTimerId) return;
    state.resetTimerId = setInterval(function () {
      var nowKey = todayKey();
      if (state.activeDate && nowKey !== state.activeDate) {
        state.activeDate = nowKey;
        readDailyCount();
        state.error = "";
        state.msg = "ည ၁၂ နာရီ ရီပြီးပါပြီ။ ယနေ့ငွေထုတ်အကြိမ် ၅ / ၅ ပြန်ရပါပြီ။";
        if (state.open) render();
        return;
      }
      var cdEl = document.getElementById("yd245WdMidnightCd");
      if (cdEl) cdEl.textContent = getMidnightCountdown();
    }, 1000);
  }

  function readRecords() {
    var uid = getPlayerId();
    try {
      var raw = localStorage.getItem(HIST_KEY + "_" + uid) || localStorage.getItem(HIST_KEY);
      var arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (_) {
      return [];
    }
  }

  function saveRecord(rec) {
    var uid = rec.userId || getPlayerId();
    var arr = readRecords();
    var exists = arr.some(function (x) { return String(x.id) === String(rec.id); });
    if (!exists) arr.unshift(rec);
    arr = arr.slice(0, 50);
    try {
      localStorage.setItem(HIST_KEY + "_" + uid, JSON.stringify(arr));
      localStorage.setItem(HIST_KEY, JSON.stringify(arr));
    } catch (_) {}
  }

  function writeRecords(arr) {
    var uid = getPlayerId();
    try {
      localStorage.setItem(HIST_KEY + "_" + uid, JSON.stringify(arr.slice(0, 50)));
      localStorage.setItem(HIST_KEY, JSON.stringify(arr.slice(0, 50)));
    } catch (_) {}
  }

  function mapServerStatus(status) {
    if (status === "approved") return "ငွေထုတ်အောင်မြင်သည်";
    if (status === "rejected") return "မအောင်မြင်ပါ";
    return "စောင့်ဆိုင်းဆဲ";
  }

  function syncWithdrawHistoryFromServer() {
    var base = getServerBase();
    var uid = getPlayerId();
    if (!base || !uid || typeof fetch !== "function" || state.syncingHist) return;
    state.syncingHist = true;

    fetch(base + "/api/withdraw/status?userId=" + encodeURIComponent(uid))
      .then(function (r) {
        if (!r.ok) throw new Error("HTTP " + r.status);
        return r.json();
      })
      .then(function (data) {
        var list = data && Array.isArray(data.withdraws) ? data.withdraws : [];
        if (!list.length) return;

        var localRecs = readRecords();
        var byId = {};
        localRecs.forEach(function (item) {
          byId[String(item.id)] = item;
        });

        list.forEach(function (w) {
          var id = String(w.id || "");
          if (!id) return;
          var prev = byId[id] || {};
          var prevStatus = prev.statusText || "စောင့်ဆိုင်းဆဲ";
          var nextStatus = mapServerStatus(w.status);

          if (w.status === "rejected" && w.refunded && !prev.refundApplied) {
            writeBalance(readBalance() + Number(w.amount || prev.amount || 0), {
              skipTurnoverSync: true,
              reason: "withdraw_refund"
            });
            prev.refundApplied = true;
          }

          byId[id] = {
            id: id,
            userId: uid,
            method: w.method || prev.method || "KP",
            methodLabel: w.methodLabel || prev.methodLabel || "KBZ Pay",
            holderName: w.holderName || prev.holderName || "",
            phone: w.phone || prev.phone || "",
            amount: Number(w.amount || prev.amount || 0),
            statusText: nextStatus,
            refundApplied: !!prev.refundApplied,
            time: w.time || prev.time || nowText()
          };

          if (prevStatus !== nextStatus && w.status === "approved") {
            state.msg = "ငွေထုတ်အောင်မြင်သည် (" + fmtK(w.amount || prev.amount || 0) + ")";
          }
        });

        var merged = Object.keys(byId)
          .map(function (k) { return byId[k]; })
          .sort(function (a, b) { return String(b.id).localeCompare(String(a.id)); });
        writeRecords(merged);
        if (state.open) render();
      })
      .catch(function () {})
      .finally(function () {
        state.syncingHist = false;
      });
  }

  function methodLogoHtml(pm, size) {
    var px = size || 34;
    return (
      '<img src="' + pm.logoUrl + '" alt="' + pm.label +
      '" style="width:' + px + "px;height:" + px +
      'px;border-radius:10px;object-fit:cover;flex-shrink:0;background:#fff;" ' +
      'onerror="this.onerror=null;this.src=\'' + pm.fallbackSvg + '\';">'
    );
  }

  function startWithdrawWatcher(uid, requestId, amount) {
    var base = getServerBase();
    if (!base || !uid || !requestId || typeof fetch !== "function") return;
    var tries = 0;
    var timer = setInterval(function () {
      tries += 1;
      if (tries > 120) {
        clearInterval(timer);
        return;
      }
      fetch(base + "/api/withdraw/status?userId=" + encodeURIComponent(uid))
        .then(function (r) { return r.json(); })
        .then(function (data) {
          if (!data || !Array.isArray(data.withdraws)) return;
          var found = data.withdraws.find(function (w) { return String(w.id) === String(requestId); });
          if (!found || found.status === "pending") return;
          clearInterval(timer);

          var recs = readRecords();
          recs = recs.map(function (item) {
            if (String(item.id) === String(requestId)) {
              item.statusText = mapServerStatus(found.status);
              if (found.status === "rejected" && found.refunded && !item.refundApplied) {
                item.refundApplied = true;
                writeBalance(readBalance() + Number(amount || 0), {
                  skipTurnoverSync: true,
                  reason: "withdraw_refund"
                });
                state.error = "ငွေထုတ် မအောင်မြင်ပါ။ လက်ကျန်ငွေ ပြန်ထည့်ပြီးပါပြီ။";
              } else if (found.status === "approved") {
                state.msg = "ငွေထုတ်အောင်မြင်သည် (" + fmtK(amount) + ")";
              }
            }
            return item;
          });
          writeRecords(recs);
          if (state.open) render();
        })
        .catch(function () {});
    }, 3000);
  }

  function ensureStyle() {
    if (document.getElementById("yd245WdStyle")) return;
    var st = document.createElement("style");
    st.id = "yd245WdStyle";
    st.textContent = [
      "#yd245WdOverlay{position:fixed;inset:0;z-index:2147483647;display:none;flex-direction:column;background:#3b0712;color:#ffffff;font-family:sans-serif;}",
      ".yd245-wd-top{position:sticky;top:0;z-index:5;background:#4c0519;border-bottom:1px solid rgba(255,255,255,.12);display:flex;align-items:center;justify-content:space-between;padding:12px 14px;}",
      ".yd245-wd-back{border:none;background:transparent;color:#fff;font-size:24px;font-weight:900;cursor:pointer;padding:0 6px;}",
      ".yd245-wd-title{font-size:16px;font-weight:900;}",
      ".yd245-wd-scroll{flex:1;overflow-y:auto;-webkit-overflow-scrolling:touch;padding:12px 12px 96px 12px;max-width:520px;width:100%;margin:0 auto;box-sizing:border-box;}",
      ".yd245-wd-bal{background:linear-gradient(135deg,#e11d48,#fb7185);border-radius:16px;padding:16px;margin-bottom:12px;box-shadow:0 8px 20px rgba(0,0,0,.25);}",
      ".yd245-wd-methods{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:12px;}",
      ".yd245-wd-method{border:2px solid rgba(255,255,255,.16);background:#580c1f;color:#fff;border-radius:14px;padding:12px;display:flex;align-items:center;justify-content:center;gap:8px;font-weight:900;font-size:14px;cursor:pointer;}",
      ".yd245-wd-method.active{border-color:#fda4af;background:#881337;}",
      ".yd245-wd-acct-box{border:2px dashed rgba(253,164,175,.55);background:#580c1f;border-radius:16px;padding:15px;margin-bottom:12px;display:flex;align-items:center;justify-content:space-between;gap:10px;}",
      ".yd245-wd-acct-box.bindable{cursor:pointer;}",
      ".yd245-wd-acct-box.locked{border-style:solid;border-color:rgba(255,255,255,.22);cursor:default;}",
      ".yd245-wd-card{background:#4c0519;border:1px solid rgba(255,255,255,.12);border-radius:16px;padding:14px;margin-bottom:12px;}",
      ".yd245-wd-inp-row{display:flex;align-items:center;gap:8px;background:#2a040c;border:1px solid rgba(255,255,255,.18);border-radius:12px;padding:10px 12px;}",
      ".yd245-wd-inp{flex:1;border:none;background:transparent;color:#fff;font-size:14px;font-weight:700;outline:none;min-width:0;}",
      ".yd245-wd-all-btn{border:none;border-radius:9px;padding:6px 11px;background:#e11d48;color:#fff;font-weight:800;font-size:12px;cursor:pointer;white-space:nowrap;}",
      ".yd245-wd-cta{width:100%;border:none;border-radius:14px;padding:14px;background:linear-gradient(90deg,#e11d48,#f43f5e);color:#fff;font-size:16px;font-weight:900;cursor:pointer;}",
      ".yd245-wd-rules{background:#2a040c;border:1px solid rgba(255,255,255,.12);border-radius:14px;padding:12px 14px;font-size:13px;line-height:1.65;color:#ffe4e6;}",
      ".yd245-wd-hist-item{display:flex;justify-content:space-between;align-items:center;padding:10px 0;border-bottom:1px solid rgba(255,255,255,.1);font-size:13px;}",
      ".yd245-wd-hist-item:last-child{border-bottom:none;}",
      ".yd245-wd-tag{font-size:11px;font-weight:800;padding:3px 9px;border-radius:999px;background:#fef3c7;color:#92400e;}",
      ".yd245-wd-tag.ok{background:#dcfce7;color:#166534;}",
      ".yd245-wd-tag.no{background:#fee2e2;color:#991b1b;}",
      ".yd245-wd-lbl{font-size:13px;font-weight:800;color:#fecdd3;margin:10px 0 6px;}",
      ".yd245-wd-msg{font-size:12.5px;font-weight:800;color:#86efac;text-align:center;margin:8px 0;}",
      ".yd245-wd-err{font-size:12.5px;font-weight:800;color:#fda4af;text-align:center;margin:8px 0;}"
    ].join("\n");
    document.head.appendChild(st);
  }

  function renderHistHtml() {
    var recs = readRecords();
    if (!recs.length) return '<div style="font-size:12.5px;color:#fda4af;">ငွေထုတ်မှတ်တမ်း မရှိသေးပါ။</div>';
    return recs.map(function (r) {
      var st = r.statusText || "စောင့်ဆိုင်းဆဲ";
      var cls = "yd245-wd-tag";
      if (st.indexOf("အောင်မြင်") !== -1) cls += " ok";
      else if (st.indexOf("မအောင်မြင်") !== -1 || st.indexOf("ပယ်ချ") !== -1) cls += " no";
      return (
        '<div class="yd245-wd-hist-item">' +
        "  <div>" +
        "    <strong>" + (r.methodLabel || r.method) + "  " + fmtK(r.amount) + "</strong>" +
        '    <div style="font-size:11.5px;color:#fecdd3;">' + maskPhone(r.phone) + "  " + (r.time || "") + "</div>" +
        "  </div>" +
        '  <span class="' + cls + '">' + st + "</span>" +
        "</div>"
      );
    }).join("");
  }

  function setErrorText(text) {
    state.error = text || "";
    var errEl = document.getElementById("yd245WdErr");
    if (errEl) errEl.textContent = state.error;
  }

  function render() {
    ensureStyle();
    ensureDailyResetWatcher();
    var overlay = document.getElementById("yd245WdOverlay");
    if (!overlay) {
      overlay = document.createElement("div");
      overlay.id = "yd245WdOverlay";
      document.body.appendChild(overlay);
    }
    if (!state.open) {
      overlay.style.display = "none";
      return;
    }
    overlay.style.display = "flex";

    var pm = PAY_METHODS[state.method] || PAY_METHODS.KP;
    var bal = readBalance();
    var accounts = readAccounts();
    var boundAcct = accounts[state.method] || null;
    var turnover = readTurnover();
    var daily = readDailyCount();
    var leftTimes = Math.max(0, DAILY_LIMIT - daily.used);

    if (state.view === "bind") {
      if (boundAcct && boundAcct.phone) {
        state.view = "main";
        state.error = pm.label + " အကောင့် ချိတ်ပြီးသားဖြစ်၍ ပြန်ပြင်လို့မရပါ။";
      } else {
        overlay.innerHTML =
          '<div class="yd245-wd-top">' +
          '  <button type="button" class="yd245-wd-back" onclick="yd245WdBackMain()">‹</button>' +
          '  <div class="yd245-wd-title">ထည့်သွင်းမည် ' + pm.label + "</div>" +
          '  <div style="width:28px;"></div>' +
          "</div>" +
          '<div class="yd245-wd-scroll">' +
          '  <div class="yd245-wd-card" style="background:linear-gradient(135deg,#be123c,#fb7185);border:none;">' +
          "    အကောင့်ချိတ်ပြီးပါက ပြန်ပြင်လို့မရပါ။ မှန်ကန်စွာ ထည့်ပါ။" +
          "  </div>" +
          '  <div class="yd245-wd-card">' +
          '    <div class="yd245-wd-lbl">ဘဏ်အမည်</div>' +
          '    <div class="yd245-wd-inp-row" style="background:linear-gradient(90deg,#e11d48,#fb7185);">' +
          methodLogoHtml(pm, 26) + "<strong>" + pm.label + "</strong></div>" +
          '    <div class="yd245-wd-lbl">နာမည်</div>' +
          '    <div class="yd245-wd-inp-row"><input id="yd245WdNameInp" type="text" class="yd245-wd-inp" placeholder="အကောင့်ပိုင်ရှင် နာမည်"></div>' +
          '    <div class="yd245-wd-lbl">ဖုန်းနံပါတ်</div>' +
          '    <div class="yd245-wd-inp-row"><input id="yd245WdPhoneInp" type="tel" inputmode="numeric" class="yd245-wd-inp" placeholder="သင့်ဖုန်းနံပါတ်ကို ထည့်ပါ။"></div>' +
          '    <div id="yd245WdErr" class="yd245-wd-err">' + state.error + "</div>" +
          '    <button type="button" class="yd245-wd-cta" style="margin-top:12px;" onclick="yd245WdSaveAccount()">သိမ်းဆည်းသည်</button>' +
          "  </div></div>";
        return;
      }
    }

    var acctHtml = boundAcct && boundAcct.phone
      ? '<div class="yd245-wd-acct-box locked"><div style="display:flex;align-items:center;gap:12px;">' +
        methodLogoHtml(pm, 40) +
        '<div><div style="font-size:15.5px;font-weight:900;">' + pm.label + '</div><div style="font-size:13px;color:#ffe4e6;">' +
        maskPhone(boundAcct.phone) + (boundAcct.holderName ? "  " + boundAcct.holderName : "") +
        '</div></div></div><span style="font-size:12px;font-weight:800;color:#fecdd3;">ချိတ်ပြီး</span></div>'
      : '<div class="yd245-wd-acct-box bindable" onclick="yd245WdOpenBind()"><div style="font-size:15px;font-weight:900;">+ ' +
        pm.label + ' အကောင့်ချိတ်ရန်</div><span style="font-size:26px;font-weight:900;color:#fda4af;">+</span></div>';

    overlay.innerHTML =
      '<div class="yd245-wd-top"><button type="button" class="yd245-wd-back" onclick="yd245CloseWithdraw()">‹</button><div class="yd245-wd-title">ငွေထုတ်</div><div style="width:28px;"></div></div>' +
      '<div class="yd245-wd-scroll">' +
      '  <div class="yd245-wd-bal"><div style="font-size:12px;opacity:.92;">သုံးနိုင်သောလက်ကျန်</div><div style="font-size:28px;font-weight:900;margin-top:4px;">' + fmtK(bal) + "</div></div>" +
      '  <div class="yd245-wd-methods" id="yd245WdMethods">' +
      '    <button type="button" class="yd245-wd-method' + (state.method === "KP" ? " active" : "") + '" data-method="KP">' + methodLogoHtml(PAY_METHODS.KP, 28) + "<span>KBZ Pay</span></button>" +
      '    <button type="button" class="yd245-wd-method' + (state.method === "WP" ? " active" : "") + '" data-method="WP">' + methodLogoHtml(PAY_METHODS.WP, 28) + "<span>Wave Pay</span></button>" +
      "  </div>" +
      acctHtml +
      '  <div class="yd245-wd-card">' +
      '    <div class="yd245-wd-inp-row"><strong style="color:#fda4af;">K</strong><input id="yd245WdAmtInp" type="number" min="10000" max="1000000" step="100" class="yd245-wd-inp" value="' + state.amount + '" placeholder="ပမာဏကို ထည့်ပါ။"><button type="button" class="yd245-wd-all-btn" onclick="yd245WdFillAll()">အားလုံး</button></div>' +
      '    <div style="display:flex;justify-content:space-between;font-size:12.5px;color:#fecdd3;margin-top:10px;"><span>ထုတ်ယူနိုင်သော လက်ကျန်</span><strong>' + (turnover.remainingBet <= 0 ? fmtK(bal) : fmtK(0)) + "</strong></div>" +
      '    <div id="yd245WdErr" class="yd245-wd-err">' + state.error + "</div>" +
      '    <div id="yd245WdMsg" class="yd245-wd-msg">' + state.msg + "</div>" +
      '    <button type="button" class="yd245-wd-cta" style="margin-top:10px;" onclick="yd245WdSubmit()">ငွေထုတ်</button>' +
      "  </div>" +
      '  <div class="yd245-wd-rules">' +
      "    • လောင်းကြေးထိုးရန်လိုအပ်သော ငွေပမာဏ <strong>" + fmtK(turnover.remainingBet) + "</strong><br>" +
      '    • ည ၁၂ နာရီ ရီရန်ကျန်ချိန် <strong id="yd245WdMidnightCd">' + getMidnightCountdown() + "</strong><br>" +
      "    • ယနေ့ငွေထုတ်အကြိမ် လက်ကျန် <strong>" + leftTimes + " / " + DAILY_LIMIT + "</strong><br>" +
      "    • အနည်းဆုံး ငွေထုတ်ပမာဏ <strong>" + fmtK(MIN_WITHDRAW) + "</strong> - " + fmtK(MAX_WITHDRAW) + "<br>" +
      "    • KBZ Pay / Wave Pay ချိတ်ပြီးပါက ပြန်ပြင်လို့မရပါ။" +
      "  </div>" +
      '  <div class="yd245-wd-card" style="margin-top:12px;"><div style="font-size:14px;font-weight:900;margin-bottom:8px;">ငွေထုတ်မှတ်တမ်း</div><div>' + renderHistHtml() + "</div></div>" +
      "</div>";

    document.getElementById("yd245WdMethods").addEventListener("click", function (e) {
      var b = e.target.closest(".yd245-wd-method");
      if (!b) return;
      state.method = b.getAttribute("data-method") === "WP" ? "WP" : "KP";
      state.error = "";
      state.msg = "";
      render();
    });

    document.getElementById("yd245WdAmtInp").addEventListener("input", function (e) {
      var raw = String(e.target.value || "").trim();
      state.amount = raw;
      state.msg = "";
      if (!raw) return setErrorText("");
      var num = Number(raw);
      setErrorText((!isFinite(num) || num < MIN_WITHDRAW) ? "ငွေထုတ်ပမာဏ အနည်းဆုံး 10000" : "");
    });
  }

  window.yd245OpenWithdraw = function () {
    state.open = true;
    state.view = "main";
    state.error = "";
    state.msg = "";
    state.lastKnownBal = readBalance();
    render();
    syncWithdrawHistoryFromServer();
  };

  window.yd245CloseWithdraw = function () {
    state.open = false;
    state.view = "main";
    render();
  };

  window.yd245WdOpenBind = function () {
    var accounts = readAccounts();
    if (accounts[state.method] && accounts[state.method].phone) {
      state.error = PAY_METHODS[state.method].label + " အကောင့် ချိတ်ပြီးသားဖြစ်၍ ပြန်ပြင်လို့မရပါ။";
      render();
      return;
    }
    state.view = "bind";
    state.error = "";
    render();
  };

  window.yd245WdBackMain = function () { state.view = "main"; state.error = ""; render(); };

  window.yd245WdSaveAccount = function () {
    var holderName = String((document.getElementById("yd245WdNameInp") || {}).value || "").trim();
    var phone = cleanDigits((document.getElementById("yd245WdPhoneInp") || {}).value || "");
    if (!holderName) { state.error = "နာမည် ထည့်ပါ။"; render(); return; }
    if (phone.length < 7) { state.error = "မှန်ကန်သော ဖုန်းနံပါတ် ထည့်ပါ။"; render(); return; }
    var ok = saveAccountLocked(state.method, holderName, phone);
    state.view = "main";
    state.error = ok ? "" : PAY_METHODS[state.method].label + " အကောင့် ချိတ်ပြီးသားဖြစ်၍ ပြန်ပြင်လို့မရပါ။";
    state.msg = ok ? PAY_METHODS[state.method].label + " အကောင့် ချိတ်ပြီးပါပြီ (ပြန်ပြင်လို့မရပါ)။" : "";
    render();
  };

  window.yd245WdFillAll = function () {
    var allVal = String(Math.floor(readBalance()));
    state.amount = allVal;
    var num = Number(allVal);
    state.error = (!isFinite(num) || num < MIN_WITHDRAW) ? "ငွေထုတ်ပမာဏ အနည်းဆုံး 10000" : "";
    render();
  };

  window.yd245WdSubmit = function () {
    state.error = "";
    state.msg = "";

    var pm = PAY_METHODS[state.method] || PAY_METHODS.KP;
    var acct = readAccounts()[state.method];
    if (!acct || !acct.phone) { state.error = pm.label + " အကောင့် အရင်ချိတ်ပါ။"; render(); return; }

    var bal = readBalance();
    var amt = Number(state.amount || 0);
    if (!isFinite(amt) || amt < MIN_WITHDRAW) { state.error = "ငွေထုတ်ပမာဏ အနည်းဆုံး 10000"; render(); return; }
    if (bal < MIN_WITHDRAW || amt > bal) { state.error = "လက်ကျန်ငွေ မလောက်ပါပြီ။"; render(); return; }

    var turnover = readTurnover();
    if (turnover.remainingBet > 0) {
      state.error = "လောင်းကြေး " + fmtK(turnover.remainingBet) + " ထိုးပြီးမှ ငွေထုတ်ရမည်။";
      render();
      return;
    }

    var daily = readDailyCount();
    if (daily.used >= DAILY_LIMIT) {
      state.error = "ယနေ့ ငွေထုတ်အကြိမ် ၅ ကြိမ် ပြည့်သွားပါပြီ။ ည ၁၂ နာရီနောက်ပိုင်း ပြန်ရမည်။";
      render();
      return;
    }
    if (amt > MAX_WITHDRAW) { state.error = "အများဆုံး ငွေထုတ်ပမာဏမှာ 1,000,000 ဖြစ်ပါသည်။"; render(); return; }

    var uid = getPlayerId();
    var rec = {
      id: "wd_" + Date.now(),
      userId: uid,
      method: state.method,
      methodLabel: pm.label,
      holderName: acct.holderName,
      phone: acct.phone,
      amount: amt,
      statusText: "စောင့်ဆိုင်းဆဲ",
      refundApplied: false,
      time: nowText()
    };

    writeBalance(bal - amt, { skipTurnoverSync: true, reason: "withdraw_request" });
    var nextDaily = incrementDailyCount();
    saveRecord(rec);
    state.amount = "";
    state.msg = "ငွေထုတ်တောင်းဆိုချက် ပို့ပြီးပါပြီ။ (လက်ကျန် " + Math.max(0, DAILY_LIMIT - nextDaily.used) + " ကြိမ်)";
    render();

    var base = getServerBase();
    if (!base || typeof fetch !== "function") {
      state.error = "Server URL မသတ်မှတ်ရသေးပါ (စက်ထဲမှာသာ မှတ်ထားသည်)။";
      render();
      return;
    }

    fetch(base + "/api/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        eventType: "withdraw_request",
        userId: uid,
        time: rec.time,
        payload: {
          id: rec.id,
          method: rec.method,
          methodLabel: rec.methodLabel,
          holderName: rec.holderName,
          phone: rec.phone,
          amount: rec.amount,
          deducted: true
        }
      })
    })
      .then(function (r) {
        if (!r.ok) throw new Error("HTTP " + r.status);
        return r.json().catch(function () { return {}; });
      })
      .then(function () {
        startWithdrawWatcher(uid, rec.id, rec.amount);
      })
      .catch(function (err) {
        state.error = "Server သို့ ပို့မရပါ (" + (err && err.message ? err.message : "network error") + ")။";
        render();
      });
  };

  function onBetPlaced(e) {
    var d = (e && e.detail) || {};
    var bet = Number(d.amount || d.betAmount || 0);
    if (bet > 0) deductTurnoverOnBet(bet);
  }

  document.addEventListener("yd245:deposit-approved", function (e) {
    var amt = Number((e.detail || {}).amount || 0);
    if (amt > 0) addTurnoverRequirement(amt);
  });

  window.addEventListener("yd245:bonus-added", function (e) {
    var amt = Number((e.detail || {}).amount || 0);
    if (amt > 0) addTurnoverRequirement(amt);
  });

  window.addEventListener("yd245:bet-placed", onBetPlaced);
  document.addEventListener("yd245:bet-placed", onBetPlaced);

  window.addEventListener("yd245:balance-updated", function (e) {
    var d = e && e.detail ? e.detail : {};
    var nextBal = Number(d.balance);
    if (!isFinite(nextBal) || nextBal < 0) return;

    if (state.lastKnownBal === null) {
      state.lastKnownBal = nextBal;
      return;
    }

    var delta = nextBal - state.lastKnownBal;
    state.lastKnownBal = nextBal;

    if (state.suppressBalTurnoverSync || d.skipTurnoverSync) return;

    if (d.reason === "bet_debit") {
      if (delta < 0) deductTurnoverOnBet(Math.abs(delta));
      return;
    }
    if (
      d.reason === "bet_payout" ||
      d.reason === "withdraw_request" ||
      d.reason === "withdraw_refund" ||
      d.reason === "withdraw_update"
    ) {
      return;
    }

    if (delta < 0) {
      deductTurnoverOnBet(Math.abs(delta));
      return;
    }

    if (delta > 0 && d.reason === "deposit") {
      addTurnoverRequirement(delta);
    }
  });

  window.yd245AddTurnover = addTurnoverRequirement;
  window.yd245DeductTurnover = deductTurnoverOnBet;
  window.yd245SyncAdminTurnover = addTurnoverRequirement;

  function isWithdrawTrigger(el) {
    if (!el || !el.closest) return false;
    if (el.closest("#yd245WdOverlay")) return false;
    if (el.closest('[data-action="open-withdraw"], #openWithdrawBtn, .btn-withdraw, .withdraw-btn')) return true;
    var btn = el.closest("button, a, [role='button'], .nav-task-container");
    if (!btn) return false;
    var txt = (btn.textContent || "").replace(/\s+/g, " ").trim();
    return txt === "ငွေထုတ်" || txt === "ငွေထုတ်ရန်";
  }

  document.addEventListener(
    "click",
    function (e) {
      if (!isWithdrawTrigger(e.target)) return;
      e.preventDefault();
      e.stopPropagation();
      if (typeof e.stopImmediatePropagation === "function") e.stopImmediatePropagation();
      window.yd245OpenWithdraw();
    },
    true
  );
})();
