(function () {
  "use strict";

  var ADMIN_IDS = ["11552420", "837974"];
  var ADMIN_PIN = "2122009";
  var ADMIN_AUTH_KEY = "yd245_admin_unlocked_v1";

  var STORAGE_MEMBERS = "yd245_agent_members_v1";
  var STORAGE_BONUSES = "yd245_agent_bonuses_v1";
  var STORAGE_DEPOSITS = "yd245_my_daily_deposits_v1";
  var STORAGE_PAYOUTS = "yd245_agent_midnight_payouts_v1";
  var STORAGE_LOGS = "yd245_admin_logs_v1";
  var STORAGE_TURNOVER = "yd245_turnover_records_v1";
  var STORAGE_PLAYER_SERVER = "yd245_player_server_v1";
  var STORAGE_PROFILES = "yd245_player_profiles_v1";

  var BAL_KEYS = [
    "yd245_wallet_balance_v1",
    "yd245_balance",
    "yd245_lottery_balance_v1",
    "yd245_game_balance_v1",
    "yd245_slot_balance_v1",
    "yd245_wingo_balance_v1",
    "walletBalance",
    "userBalance",
    "playerBalance",
    "accountBalance",
    "lotteryBalance",
    "gameBalance",
    "slotBalance",
    "wingoBalance",
    "balance"
  ];

  var DEP_KEYS = [
    "yd245_my_daily_deposits_v1",
    "yd245_deposits_v1",
    "yd245_deposit_history_v1",
    "yd245_total_deposit_v1",
    "yd245_daily_deposit_v1",
    "totalDeposit",
    "depositTotal"
  ];

  var hookingBalance = false;
  var suppressDeductBetHook = false;
  var lastSeenBalance = null;
  var isSubmittingAdmin = false;
  var submitLockTimer = null;

  function clearSubmitLock() {
    isSubmittingAdmin = false;
    if (submitLockTimer) {
      clearTimeout(submitLockTimer);
      submitLockTimer = null;
    }
    var ids = ["yd245AddMemberBtn", "yd245SetDepBtn", "yd245DeductBalBtn", "yd245AddBalBtn", "yd245SendBonusBtn"];
    for (var i = 0; i < ids.length; i++) {
      var el = document.getElementById(ids[i]);
      if (el) el.disabled = false;
    }
  }

  function armSubmitLock() {
    clearSubmitLock();
    isSubmittingAdmin = true;
    var ids = ["yd245AddMemberBtn", "yd245SetDepBtn", "yd245DeductBalBtn", "yd245AddBalBtn", "yd245SendBonusBtn"];
    for (var i = 0; i < ids.length; i++) {
      var el = document.getElementById(ids[i]);
      if (el) el.disabled = true;
    }
    submitLockTimer = setTimeout(clearSubmitLock, 3500);
  }

  function pad2(n) { return n < 10 ? "0" + n : String(n); }
  function todayIso() {
    var d = new Date();
    return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate());
  }
  function nowStamp() {
    var d = new Date();
    return todayIso() + " " + pad2(d.getHours()) + ":" + pad2(d.getMinutes()) + ":" + pad2(d.getSeconds());
  }
  function cleanId(v) { return String(v || "").replace(/\D/g, ""); }

  function getPlayerId() {
    var raw = "";
    try {
      var s = JSON.parse(localStorage.getItem("yd245_active_session_v1") || "null");
      if (s && (s.uid || s.userId || s.id)) raw = String(s.uid || s.userId || s.id);
    } catch (_) {}
    if (!raw) {
      try {
        var p = JSON.parse(localStorage.getItem("yd245_acc_profile_v1") || "null");
        if (p && p.userId) raw = String(p.userId);
      } catch (_) {}
    }
    if (!raw) {
      var el = document.getElementById("displayId") || document.getElementById("meModalId");
      if (el && el.textContent) raw = el.textContent.replace(/ID:\s*/i, "");
    }
    return cleanId(raw) || "11552420";
  }

  function scopedKey(base, uid) { return base + "_" + (cleanId(uid) || getPlayerId()); }
  function isAdminAccount() { return ADMIN_IDS.indexOf(getPlayerId()) !== -1; }
  function isUnlocked() {
    try { return isAdminAccount() && sessionStorage.getItem(ADMIN_AUTH_KEY) === "1"; } catch (_) { return false; }
  }

  function readJson(base, fallback, uid) {
    try {
      var raw = localStorage.getItem(scopedKey(base, uid));
      if (raw === null) raw = localStorage.getItem(base);
      if (raw) return JSON.parse(raw);
    } catch (_) {}
    return fallback;
  }
  function writeJson(base, val, uid) {
    try { localStorage.setItem(scopedKey(base, uid), JSON.stringify(val)); } catch (_) {}
  }
  function readGlobalJson(key, fallback) {
    try { var raw = localStorage.getItem(key); if (raw) return JSON.parse(raw); } catch (_) {}
    return fallback;
  }
  function writeGlobalJson(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (_) {}
  }

  function fmtAmt(n) {
    var num = Number(n || 0);
    if (!isFinite(num) || num < 0) num = 0;
    return "K" + num.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  function fmtPlain(n) {
    var num = Number(n || 0);
    if (!isFinite(num) || num < 0) num = 0;
    return num.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  function fmtInt(n) {
    var num = Math.max(0, Number(n || 0));
    if (!isFinite(num)) num = 0;
    return Math.round(num).toLocaleString("en-US");
  }
  function parseAmt(val) {
    var n = Number(String(val == null ? "" : val).replace(/[^0-9.-]/g, ""));
    return isFinite(n) ? n : NaN;
  }
  function setTextClean(id, text) {
    var el = document.getElementById(id);
    if (el && el.textContent !== text) el.textContent = text;
  }

  function cleanSingleBalanceBox() {
    var box = document.getElementById("yd245SingleBalanceBox");
    if (!box) return;
    Array.prototype.slice.call(box.childNodes).forEach(function (node) {
      if (node.nodeType === 3 && /K[\d,]+/.test(node.textContent || "")) node.textContent = "";
      if (node.nodeType === 1 && node.id !== "userUnit" && node.tagName !== "SPAN") {
        if (/^\s*K[\d,]+/.test(node.textContent || "")) node.remove();
      }
    });
  }

  function esc(str) {
    return String(str || "")
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function getServerBase() {
    var base = String(window.YD245_SERVER_BASE || "").replace(/\/+$/, "");
    if (base) return base;
    var evUrl = String(window.YD245_SERVER_URL || "");
    if (evUrl.indexOf("/api/events") !== -1) return evUrl.replace(/\/api\/events.*$/, "");
    return "";
  }
  function getEventsUrl() {
    if (window.YD245_SERVER_URL) return String(window.YD245_SERVER_URL);
    var base = getServerBase();
    return base ? base + "/api/events" : "";
  }

  function getTurnoverMap() {
    var m = readGlobalJson(STORAGE_TURNOVER, {});
    return m && typeof m === "object" ? m : {};
  }
  function saveTurnoverMap(m) { writeGlobalJson(STORAGE_TURNOVER, m); }
  function getProfilesMap() {
    var m = readGlobalJson(STORAGE_PROFILES, {});
    return m && typeof m === "object" ? m : {};
  }
  function saveProfileSnapshot(uid, info) {
    var id = cleanId(uid);
    if (!id) return;
    var map = getProfilesMap();
    var prev = map[id] || { userId: id };
    map[id] = {
      userId: id,
      phone: info && info.phone ? String(info.phone) : (prev.phone || "-"),
      hasPassword: !!(info && info.password) || !!prev.hasPassword,
      createdAt: prev.createdAt || nowStamp(),
      updatedAt: nowStamp()
    };
    writeGlobalJson(STORAGE_PROFILES, map);
  }

  function pushPlayerServerEvent(eventType, payload, skipRemote) {
    var snap = readGlobalJson(STORAGE_PLAYER_SERVER, { players: {}, events: [] });
    if (!snap.players) snap.players = {};
    if (!snap.events) snap.events = [];

    var uid = cleanId((payload && payload.userId) || getPlayerId()) || "11552420";
    var cur = snap.players[uid] || { userId: uid, balance: 0, lastBet: 0, deposit: 0, updatedAt: nowStamp() };
    if (typeof payload.balance === "number" && isFinite(payload.balance)) cur.balance = payload.balance;
    if (typeof payload.betAmount === "number" && isFinite(payload.betAmount)) cur.lastBet = payload.betAmount;
    if (eventType === "deposit" && typeof payload.amount === "number") cur.deposit = payload.amount;
    cur.updatedAt = nowStamp();
    snap.players[uid] = cur;

    snap.events.unshift({
      id: "ps_" + Date.now() + "_" + Math.floor(Math.random() * 999),
      type: eventType,
      userId: uid,
      data: payload || {},
      time: nowStamp()
    });
    if (snap.events.length > 150) snap.events = snap.events.slice(0, 150);
    writeGlobalJson(STORAGE_PLAYER_SERVER, snap);

    if (skipRemote) return;
    var endpoint = getEventsUrl();
    if (endpoint && typeof fetch === "function") {
      try {
        fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ eventType: eventType, userId: uid, payload: payload, time: nowStamp() })
        }).catch(function () {});
      } catch (_) {}
    }
  }

  function postServerDeposit(targetUserId, amount, note) {
    var uid = cleanId(targetUserId);
    var amt = Number(amount || 0);
    var base = getServerBase();
    if (!uid || !isFinite(amt) || amt <= 0 || !base || typeof fetch !== "function") {
      return Promise.resolve({ ok: false, reason: "missing_base_or_id" });
    }
    var controller = typeof AbortController !== "undefined" ? new AbortController() : null;
    var timer = controller ? setTimeout(function () { controller.abort(); }, 3000) : null;
    return fetch(base + "/api/deposit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: controller ? controller.signal : undefined,
      body: JSON.stringify({ userId: uid, amount: amt, note: note || "Admin Deposit", time: nowStamp() })
    })
      .then(function (r) {
        if (!r.ok) return { ok: false, status: r.status };
        return r.json().then(function (d) { return { ok: true, data: d }; });
      })
      .catch(function () { return { ok: false, reason: "network_error" }; })
      .finally(function () { if (timer) clearTimeout(timer); });
  }

  function postServerDeduct(targetUserId, amount, note) {
    var uid = cleanId(targetUserId);
    var amt = Number(amount || 0);
    var base = getServerBase();
    if (!uid || !isFinite(amt) || amt <= 0 || !base || typeof fetch !== "function") {
      return Promise.resolve({ ok: false, reason: "missing_base_or_id" });
    }
    var controller = typeof AbortController !== "undefined" ? new AbortController() : null;
    var timer = controller ? setTimeout(function () { controller.abort(); }, 3000) : null;
    return fetch(base + "/api/balance/deduct", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: controller ? controller.signal : undefined,
      body: JSON.stringify({ userId: uid, amount: amt, note: note || "Admin Deduct", time: nowStamp() })
    })
      .then(function (r) {
        if (!r.ok) return { ok: false, status: r.status };
        return r.json().then(function (d) { return { ok: true, data: d }; });
      })
      .catch(function () { return { ok: false, reason: "network_error" }; })
      .finally(function () { if (timer) clearTimeout(timer); });
  }

  function getSavedDepositAmount(uid) {
    var id = cleanId(uid || getPlayerId()) || "11552420";
    var totalRaw = localStorage.getItem("yd245_total_deposit_v1_" + id) || localStorage.getItem("yd245_total_deposit_v1");
    if (totalRaw !== null && totalRaw !== "") return Number(totalRaw || 0);
    var day = todayIso();
    var map = readJson(STORAGE_DEPOSITS, {}, id);
    if (map && typeof map[day] !== "undefined") return Number(map[day] || 0);
    return 0;
  }

  function applySavedDepositUi() {
    var pid = getPlayerId();
    var amt = getSavedDepositAmount(pid);
    if (!isFinite(amt) || amt <= 0) return;
    var formattedNum = fmtPlain(amt);
    ["yd245TotalDepositText", "walletTotalDeposit", "totalDepositText"].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.textContent = formattedNum;
    });
  }

  function syncDepositEverywhereForId(targetUid, addAmount, note, skipRemoteEvent) {
    var addAmt = Math.max(0, Number(addAmount || 0));
    var pid = cleanId(targetUid) || getPlayerId();
    if (!isFinite(addAmt) || addAmt <= 0) return 0;

    var day = todayIso();
    var nextTotal = getSavedDepositAmount(pid) + addAmt;
    var mapKey = STORAGE_DEPOSITS + "_" + pid;
    var map = readGlobalJson(mapKey, {});
    map[day] = Number(map[day] || 0) + addAmt;
    writeGlobalJson(mapKey, map);

    for (var i = 0; i < DEP_KEYS.length; i++) {
      var k = DEP_KEYS[i];
      try {
        if (k.indexOf("total") !== -1 || k.indexOf("Total") !== -1 || k.indexOf("daily_deposit") !== -1) {
          localStorage.setItem(k + "_" + pid, String(nextTotal));
          if (pid === getPlayerId()) localStorage.setItem(k, String(nextTotal));
        } else {
          var curRaw = localStorage.getItem(k + "_" + pid) || localStorage.getItem(k);
          var arr = curRaw ? JSON.parse(curRaw) : [];
          if (Array.isArray(arr)) {
            arr.unshift({ id: "adm_dep_" + Date.now(), userId: pid, amount: addAmt, date: day, time: nowStamp(), status: "approved" });
            localStorage.setItem(k + "_" + pid, JSON.stringify(arr.slice(0, 50)));
            if (pid === getPlayerId()) localStorage.setItem(k, JSON.stringify(arr.slice(0, 50)));
          }
        }
      } catch (_) {}
    }

    try {
      localStorage.setItem("yd245_total_deposit_v1_" + pid, String(nextTotal));
      if (pid === getPlayerId()) localStorage.setItem("yd245_total_deposit_v1", String(nextTotal));
    } catch (_) {}

    if (pid === getPlayerId()) applySavedDepositUi();
    pushPlayerServerEvent("deposit", { userId: pid, amount: addAmt, totalDeposit: nextTotal, date: day, note: note || "Admin Deposit" }, !!skipRemoteEvent);
    return nextTotal;
  }

  function syncBalanceDomAllGames(next) {
    var formatted = fmtAmt(next);
    var formattedKyat = fmtInt(next) + " ကျပ်";
    setTextClean("userUnit", formatted);
    setTextClean("meModalUnit", formatted);
    setTextClean("yd245AccBalText", formatted);

    ["lotteryBalance", "gameBalance", "slotBalance", "wingoBalance", "walletBalanceText", "yd245GameBalText"].forEach(function (id) {
      var el = document.getElementById(id);
      if (!el) return;
      el.textContent = /ကျပ်/.test(el.textContent || "") ? formattedKyat : formatted;
    });
    cleanSingleBalanceBox();
  }

  function readCurrentBalance(uid) {
    var id = cleanId(uid) || getPlayerId();
    for (var k = 0; k < BAL_KEYS.length; k++) {
      try {
        var raw = localStorage.getItem(BAL_KEYS[k] + "_" + id);
        if (raw === null || raw === "") raw = localStorage.getItem(BAL_KEYS[k]);
        if (raw !== null && raw !== "") {
          var v = parseAmt(raw);
          if (!isNaN(v) && v >= 0) return v;
        }
      } catch (_) {}
    }
    return 0;
  }

  function syncAllBalances(amount) {
    var next = Math.max(0, Number(amount || 0));
    if (!isFinite(next)) return;
    hookingBalance = true;
    suppressDeductBetHook = true;
    try {
      window.currentUserBalance = next;
      lastSeenBalance = next;
      var uid = getPlayerId();
      for (var i = 0; i < BAL_KEYS.length; i++) {
        try {
          localStorage.setItem(BAL_KEYS[i], String(next));
          localStorage.setItem(BAL_KEYS[i] + "_" + uid, String(next));
        } catch (_) {}
      }
      syncBalanceDomAllGames(next);
      window.dispatchEvent(new CustomEvent("yd245:balance-updated", { detail: { userId: uid, balance: next, skipTurnoverSync: true } }));
    } finally {
      hookingBalance = false;
      setTimeout(function () { suppressDeductBetHook = false; }, 0);
    }
  }

  function creditBalanceForId(targetUid, amount, skipRemoteEvent) {
    var uid = cleanId(targetUid) || getPlayerId();
    var amt = Number(amount || 0);
    if (!isFinite(amt) || amt === 0) return 0;
    var next = Math.max(0, readCurrentBalance(uid) + amt);
    suppressDeductBetHook = true;
    for (var i = 0; i < BAL_KEYS.length; i++) {
      try {
        localStorage.setItem(BAL_KEYS[i] + "_" + uid, String(next));
        if (uid === getPlayerId()) localStorage.setItem(BAL_KEYS[i], String(next));
      } catch (_) {}
    }
    if (uid === getPlayerId()) syncAllBalances(next);
    setTimeout(function () { suppressDeductBetHook = false; }, 0);
    pushPlayerServerEvent("balance_credit", { userId: uid, amount: amt, balance: next }, !!skipRemoteEvent);
    return next;
  }

  function deductBalanceForId(targetUid, amount, note, skipRemoteEvent) {
    var uid = cleanId(targetUid) || getPlayerId();
    var amt = Math.max(0, Number(amount || 0));
    if (!isFinite(amt) || amt <= 0) return { ok: false, balance: readCurrentBalance(uid) };
    var cur = readCurrentBalance(uid);
    if (cur < amt) return { ok: false, reason: "insufficient", balance: cur };
    var next = Math.max(0, cur - amt);
    suppressDeductBetHook = true;
    for (var i = 0; i < BAL_KEYS.length; i++) {
      try {
        localStorage.setItem(BAL_KEYS[i] + "_" + uid, String(next));
        if (uid === getPlayerId()) localStorage.setItem(BAL_KEYS[i], String(next));
      } catch (_) {}
    }
    if (uid === getPlayerId()) syncAllBalances(next);
    setTimeout(function () { suppressDeductBetHook = false; }, 0);
    pushPlayerServerEvent("balance_deduct", { userId: uid, amount: amt, balance: next, note: note || "Admin Deduct" }, !!skipRemoteEvent);
    return { ok: true, balance: next };
  }

  function addLog(type, title, detail) {
    var logs = readJson(STORAGE_LOGS, []);
    logs.unshift({ id: "log_" + Date.now() + "_" + Math.floor(Math.random() * 1000), type: type, title: title, detail: detail, time: nowStamp() });
    if (logs.length > 120) logs = logs.slice(0, 120);
    writeJson(STORAGE_LOGS, logs);
  }

  function addTurnoverDeposit(userId, amount, note) {
    var amt = Number(amount || 0);
    if (!isFinite(amt) || amt <= 0) return;
    var uid = cleanId(userId) || getPlayerId();
    var map = getTurnoverMap();
    var rec = map[uid] || { userId: uid, requiredBet: 0, remainingBet: 0, deposits: [], bonuses: [], bets: [] };
    rec.deposits.unshift({ id: "dep_" + Date.now(), amount: amt, note: note || "ငွေသွင်း", time: nowStamp() });
    rec.updatedAt = nowStamp();
    map[uid] = rec;
    saveTurnoverMap(map);
  }

  function addTurnoverBonus(userId, amount, title, requiredBet, gameName) {
    var amt = Number(amount || 0);
    var req = Number(requiredBet || 0);
    var uid = cleanId(userId) || getPlayerId();
    var map = getTurnoverMap();
    var rec = map[uid] || { userId: uid, requiredBet: 0, remainingBet: 0, deposits: [], bonuses: [], bets: [] };
    rec.bonuses.unshift({ id: "bon_" + Date.now(), title: title || "Admin ဘောနပ်", amount: amt || 0, requiredBet: req || 0, game: gameName || "Admin", time: nowStamp() });
    if (req > 0) {
      rec.requiredBet = Number(rec.requiredBet || 0) + req;
      rec.remainingBet = Number(rec.remainingBet || 0) + req;
    }
    rec.updatedAt = nowStamp();
    map[uid] = rec;
    saveTurnoverMap(map);
    pushPlayerServerEvent("bonus", { userId: uid, amount: amt, title: title, requiredBet: req });
  }

  window.yd245RecordBet = function (betAmount, userId, gameName) {
    var bet = Number(betAmount || 0);
    if (!isFinite(bet) || bet <= 0) return;
    var uid = cleanId(userId) || getPlayerId();
    var map = getTurnoverMap();
    var rec = map[uid] || { userId: uid, requiredBet: 0, remainingBet: 0, deposits: [], bonuses: [], bets: [] };
    var nextRem = Math.max(0, Number(rec.remainingBet || 0) - bet);
    rec.remainingBet = nextRem;
    rec.bets.unshift({ id: "bet_" + Date.now(), game: gameName || "Game", amount: bet, remainingAfter: nextRem, time: nowStamp() });
    if (rec.bets.length > 100) rec.bets = rec.bets.slice(0, 100);
    rec.updatedAt = nowStamp();
    map[uid] = rec;
    saveTurnoverMap(map);
    pushPlayerServerEvent("player_bet", { userId: uid, betAmount: bet, remainingBet: nextRem, game: gameName || "Game" });
    if (state.open) renderAdmin();
  };

  function pullWalletBalanceFromServer() {
    var base = getServerBase();
    if (!base || typeof fetch !== "function") return;
    var uid = getPlayerId();
    fetch(base + "/api/wallet/" + encodeURIComponent(uid), { method: "GET" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) {
        if (!data || typeof data.balance === "undefined") return;
        var srvBal = Number(data.balance);
        if (isFinite(srvBal) && srvBal >= 0) syncAllBalances(srvBal);
      })
      .catch(function () {});
  }

  var state = { open: false, lookupId: "", msg: "" };

  function ensureStyle() {
    if (document.getElementById("yd245AdminStyle")) return;
    var st = document.createElement("style");
    st.id = "yd245AdminStyle";
    st.textContent =
      "#yd245AdminWrap{position:fixed;inset:0;width:100vw;height:100dvh;z-index:2147483647;background:#111827;display:none;flex-direction:column;font-family:sans-serif;}" +
      "#yd245AdminBox{width:100%;height:100%;overflow-y:auto;-webkit-overflow-scrolling:touch;background:#111827;color:#f9fafb;padding:14px 14px 40px;box-sizing:border-box;}" +
      ".yd245-adm-head{position:sticky;top:-14px;z-index:5;background:#111827;display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #374151;padding:12px 0;margin-bottom:12px;}" +
      ".yd245-adm-sec{background:#1f2937;border:1px solid rgba(250,204,21,.22);border-radius:12px;padding:12px;margin-bottom:10px;}" +
      ".yd245-adm-sec h4{margin:0 0 8px;font-size:13.5px;color:#fde047;}" +
      ".yd245-adm-row{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px;}" +
      ".yd245-adm-inp{width:100%;box-sizing:border-box;background:#0f172a;color:#fff;border:1px solid #4b5563;border-radius:9px;padding:10px;font-size:13px;outline:none;}" +
      ".yd245-adm-btn{width:100%;border:none;border-radius:10px;padding:10px 12px;font-size:12.5px;font-weight:900;cursor:pointer;background:#16a34a;color:#fff;}" +
      ".yd245-adm-btn.warn{background:#eab308;color:#0f172a;}" +
      ".yd245-adm-btn.danger{background:#dc2626;color:#fff;}" +
      ".yd245-adm-btn.indigo{background:#2563eb;color:#fff;}" +
      ".yd245-adm-msg{font-size:12.5px;color:#4ade80;min-height:18px;margin:8px 0;font-weight:700;}" +
      ".yd245-kpi-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-bottom:8px;}" +
      ".yd245-kpi{background:#0f172a;border:1px solid #334155;border-radius:10px;padding:9px;}" +
      ".yd245-kpi-lbl{font-size:11px;color:#9ca3af;}" +
      ".yd245-kpi-val{font-size:13.5px;color:#fde047;font-weight:900;margin-top:2px;}" +
      ".yd245-mini-item{background:#0f172a;border:1px solid #334155;border-radius:9px;padding:8px;margin-bottom:6px;font-size:12px;}";
    document.head.appendChild(st);
  }

  function ensureAdminButton() {
    if (!isAdminAccount()) return;
    var btn = document.getElementById("yd245LobbyAdminBtn");
    if (!btn) {
      btn = document.createElement("button");
      btn.id = "yd245LobbyAdminBtn";
      btn.type = "button";
      btn.setAttribute("data-action", "open-admin");
      btn.textContent = "Admin";
      btn.style.cssText =
        "position:fixed;right:12px;bottom:126px;z-index:2147483646;" +
        "background:#eab308;color:#111827;border:none;border-radius:999px;" +
        "padding:9px 14px;font-weight:900;font-size:12px;box-shadow:0 4px 12px rgba(0,0,0,.35);cursor:pointer;";
      btn.addEventListener("click", function (e) { e.preventDefault(); e.stopPropagation(); window.yd245OpenAdmin(); });
      document.body.appendChild(btn);
    }
  }

  function syncAdminVisibility() {
    var show = isAdminAccount();
    if (show) ensureAdminButton();
    var btn = document.getElementById("yd245LobbyAdminBtn");
    if (btn) btn.style.display = show ? "" : "none";
    cleanSingleBalanceBox();
    applySavedDepositUi();
  }

  function renderLookupHtml(uid) {
    var id = cleanId(uid) || getPlayerId();
    var prof = getProfilesMap()[id] || { userId: id, phone: "-", hasPassword: false };
    var rec = getTurnoverMap()[id] || { requiredBet: 0, remainingBet: 0, deposits: [], bonuses: [], bets: [] };
    var members = readJson(STORAGE_MEMBERS, [], id);
    var today = todayIso();
    var targetBal = readCurrentBalance(id);

    var todayMemberDep = 0, totalMemberDep = 0;
    for (var i = 0; i < members.length; i++) {
      var dAmt = Number(members[i].deposit || 0);
      totalMemberDep += dAmt;
      if (members[i].date === today) todayMemberDep += dAmt;
    }

    var depTotal = (rec.deposits || []).reduce(function (s, x) { return s + Number(x.amount || 0); }, 0);
    var betTotal = (rec.bets || []).reduce(function (s, x) { return s + Number(x.amount || 0); }, 0);

    var betsHtml = (rec.bets || []).slice(0, 8).map(function (b) {
      return '<div class="yd245-mini-item"><strong>' + esc(b.game || "Game") + "</strong> · " + fmtAmt(b.amount) + ' <span style="color:#9ca3af;">(' + esc(b.time || "") + ")</span></div>";
    }).join("") || '<div style="font-size:12px;color:#9ca3af;">လောင်းကြေးမှတ်တမ်း မရှိပါ။</div>';

    var depsHtml = (rec.deposits || []).slice(0, 6).map(function (d) {
      return '<div class="yd245-mini-item">+' + fmtAmt(d.amount) + " · " + esc(d.note || "ငွေသွင်း") + ' <span style="color:#9ca3af;">(' + esc(d.time || "") + ")</span></div>";
    }).join("") || '<div style="font-size:12px;color:#9ca3af;">ငွေသွင်းမှတ်တမ်း မရှိပါ။</div>';

    return (
      '<div class="yd245-adm-sec">' +
      "  <h4>ID ရိုက်ရှာပြီး အကုန်ကြည့်ရန်</h4>" +
      '  <div class="yd245-adm-row">' +
      '    <input id="yd245LookupIdInp" type="text" class="yd245-adm-inp" value="' + esc(id) + '" placeholder="Player ID ထည့်ပါ">' +
      '    <button type="button" class="yd245-adm-btn indigo" onclick="yd245AdminLookup()">ရှာမည်</button>' +
      "  </div>" +
      '  <div class="yd245-kpi-grid">' +
      '    <div class="yd245-kpi"><div class="yd245-kpi-lbl">လက်ကျန်ငွေ (Balance)</div><div class="yd245-kpi-val">' + fmtAmt(targetBal) + "</div></div>" +
      '    <div class="yd245-kpi"><div class="yd245-kpi-lbl">ဖုန်း (Phone)</div><div class="yd245-kpi-val">' + esc(prof.phone || "-") + "</div></div>" +
      '    <div class="yd245-kpi"><div class="yd245-kpi-lbl">စုစုပေါင်း ငွေသွင်း</div><div class="yd245-kpi-val">' + fmtAmt(depTotal) + "</div></div>" +
      '    <div class="yd245-kpi"><div class="yd245-kpi-lbl">စုစုပေါင်း လောင်းကြေး</div><div class="yd245-kpi-val">' + fmtAmt(betTotal) + "</div></div>" +
      '    <div class="yd245-kpi"><div class="yd245-kpi-lbl">ယနေ့ Member ငွေသွင်း</div><div class="yd245-kpi-val">' + fmtAmt(todayMemberDep) + "</div></div>" +
      '    <div class="yd245-kpi"><div class="yd245-kpi-lbl">Password</div><div class="yd245-kpi-val">' + (prof.hasPassword ? "•••••• (Hidden)" : "မသိမ်းထားပါ") + "</div></div>" +
      "  </div>" +
      '  <div style="font-size:12px;color:#fde047;margin:6px 0 4px;">လောင်းကြေး / အချိန် မှတ်တမ်း</div>' + betsHtml +
      '  <div style="font-size:12px;color:#fde047;margin:8px 0 4px;">ငွေသွင်း မှတ်တမ်း</div>' + depsHtml +
      "</div>"
    );
  }

  function renderAdmin() {
    ensureStyle();
    var wrap = document.getElementById("yd245AdminWrap");
    if (!wrap) {
      wrap = document.createElement("div");
      wrap.id = "yd245AdminWrap";
      document.body.appendChild(wrap);
    }
    if (!state.open || !isAdminAccount()) { wrap.style.display = "none"; return; }
    wrap.style.display = "flex";

    if (!isUnlocked()) {
      wrap.innerHTML =
        '<div id="yd245AdminBox">' +
        '  <div class="yd245-adm-head"><strong>Admin Lock</strong><button type="button" class="yd245-adm-btn danger" style="width:auto;padding:6px 12px;" onclick="yd245CloseAdmin()">ပိတ်မည်</button></div>' +
        '  <div class="yd245-adm-sec">' +
        '    <input id="yd245AdminPinInp" type="password" class="yd245-adm-inp" placeholder="PW" style="margin-bottom:10px;">' +
        '    <button type="button" class="yd245-adm-btn warn" onclick="yd245UnlockAdmin()">Unlock</button>' +
        '    <div id="yd245AdminMsg" class="yd245-adm-msg">' + esc(state.msg) + "</div>" +
        "  </div></div>";
      return;
    }

    var lookupId = cleanId(state.lookupId) || getPlayerId();
    var bonuses = readJson(STORAGE_BONUSES, []);

    wrap.innerHTML =
      '<div id="yd245AdminBox">' +
      '  <div class="yd245-adm-head"><strong>Admin Panel (ID: ' + esc(getPlayerId()) + ')</strong><button type="button" class="yd245-adm-btn danger" style="width:auto;padding:6px 12px;" onclick="yd245CloseAdmin()">ပိတ်မည်</button></div>' +
      renderLookupHtml(lookupId) +
      '  <div class="yd245-adm-sec">' +
      "    <h4>ID ထည့်ပြီး ငွေသွင်း / Deposit</h4>" +
      '    <div class="yd245-adm-row">' +
      '      <input id="yd245DepUserId" type="text" class="yd245-adm-inp" value="' + esc(lookupId) + '" placeholder="Player ID">' +
      '      <input id="yd245DepAmt" type="number" class="yd245-adm-inp" placeholder="ပမာဏ">' +
      "    </div>" +
      '    <button id="yd245SetDepBtn" type="button" class="yd245-adm-btn warn" onclick="yd245AdminSetDep()">ငွေသွင်း အတည်ပြုမည်</button>' +
      "  </div>" +
      '  <div class="yd245-adm-sec">' +
      "    <h4>ID ထည့်ပြီး ငွေနုတ် / Deduct Balance</h4>" +
      '    <div class="yd245-adm-row">' +
      '      <input id="yd245DeductUserId" type="text" class="yd245-adm-inp" value="' + esc(lookupId) + '" placeholder="Player ID">' +
      '      <input id="yd245DeductAmt" type="number" class="yd245-adm-inp" placeholder="နုတ်မည့်ပမာဏ">' +
      "    </div>" +
      '    <input id="yd245DeductNote" type="text" class="yd245-adm-inp" placeholder="အကြောင်းရင်း (Optional)" style="margin-bottom:8px;">' +
      '    <button id="yd245DeductBalBtn" type="button" class="yd245-adm-btn danger" onclick="yd245AdminDeductBal()">ငွေနုတ် အတည်ပြုမည်</button>' +
      "  </div>" +
      '  <div class="yd245-adm-sec">' +
      "    <h4>ဘောနပ် ထည့်ပေးရန် (စုစုပေါင်း: " + bonuses.length + ")</h4>" +
      '    <div class="yd245-adm-row">' +
      '      <input id="yd245AdminBonusUserId" type="text" class="yd245-adm-inp" value="' + esc(lookupId) + '" placeholder="Player ID">' +
      '      <input id="yd245AdminBonusAmt" type="number" class="yd245-adm-inp" placeholder="ဘောနပ်ပမာဏ">' +
      "    </div>" +
      '    <div class="yd245-adm-row">' +
      '      <input id="yd245AdminBonusReqBet" type="number" class="yd245-adm-inp" placeholder="ထိုးကြေး (Optional)">' +
      '      <input id="yd245AdminBonusTitle" type="text" class="yd245-adm-inp" placeholder="ခေါင်းစဉ်">' +
      "    </div>" +
      '    <label style="display:flex;align-items:center;gap:6px;font-size:12px;margin-bottom:8px;color:#fde68a;"><input id="yd245AdminBonusCreditBal" type="checkbox" checked> Balance ထဲပါ တစ်ခါတည်း ပေါင်းထည့်မည်</label>' +
      '    <button id="yd245SendBonusBtn" type="button" class="yd245-adm-btn" onclick="yd245AdminSendBonusNow()">ဘောနပ် ထည့်ပေးမည်</button>' +
      "  </div>" +
      '  <div class="yd245-adm-row">' +
      '    <button type="button" class="yd245-adm-btn danger" onclick="yd245AdminLock()">Lock</button>' +
      '    <button type="button" class="yd245-adm-btn danger" onclick="yd245AdminClearPayouts()">Payout Log Reset</button>' +
      "  </div>" +
      '  <div id="yd245AdminMsg" class="yd245-adm-msg">' + esc(state.msg) + "</div>" +
      "</div>";
  }

  window.yd245OpenAdmin = function () { if (isAdminAccount()) { state.open = true; state.msg = ""; renderAdmin(); } };
  window.yd245CloseAdmin = function () { clearSubmitLock(); state.open = false; renderAdmin(); };
  window.yd245UnlockAdmin = function () {
    var pin = ((document.getElementById("yd245AdminPinInp") || {}).value || "").trim();
    if (pin !== ADMIN_PIN) { state.msg = "PW မှားနေပါတယ်"; return renderAdmin(); }
    try { sessionStorage.setItem(ADMIN_AUTH_KEY, "1"); } catch (_) {}
    state.msg = "Unlocked";
    renderAdmin();
  };
  window.yd245AdminLock = function () {
    clearSubmitLock();
    try { sessionStorage.removeItem(ADMIN_AUTH_KEY); } catch (_) {}
    state.msg = "Locked";
    renderAdmin();
  };
  window.yd245AdminLookup = function () {
    var inp = document.getElementById("yd245LookupIdInp");
    state.lookupId = cleanId(inp && inp.value) || getPlayerId();
    state.msg = "ID " + state.lookupId + " စာရင်းပြနေပါတယ်";
    renderAdmin();
  };
  window.yd245AdminSetDep = function () {
    if (!isUnlocked()) return;
    var targetId = cleanId((document.getElementById("yd245DepUserId") || {}).value) || getPlayerId();
    var amt = Number((document.getElementById("yd245DepAmt") || {}).value || 0);
    if (!isFinite(amt) || amt <= 0) { state.msg = "Deposit ပမာဏ ထည့်ပါ"; return renderAdmin(); }
    armSubmitLock();
    var nextTotal = syncDepositEverywhereForId(targetId, amt, "Admin Deposit", true);
    addTurnoverDeposit(targetId, amt, "Admin Deposit");
    addLog("DEPOSIT", "ငွေသွင်း အတည်ပြုခြင်း", "ID: " + targetId + " | +" + fmtAmt(amt) + " | စုစုပေါင်း: " + fmtAmt(nextTotal));
    state.lookupId = targetId;
    state.msg = "ID " + targetId + " အတွက် +" + fmtPlain(amt) + " သိမ်းပြီးပါပြီ";
    renderAdmin();
    postServerDeposit(targetId, amt, "Admin Deposit")
      .then(function (res) {
        if (res && res.ok) {
          var w = res.data && res.data.wallet;
          if (w && typeof w.balance === "number" && targetId === getPlayerId()) syncAllBalances(w.balance);
        } else {
          creditBalanceForId(targetId, amt, true);
        }
      })
      .finally(clearSubmitLock);
  };
  window.yd245AdminDeductBal = function () {
    if (!isUnlocked()) return;
    var targetId = cleanId((document.getElementById("yd245DeductUserId") || {}).value) || getPlayerId();
    var amt = Number((document.getElementById("yd245DeductAmt") || {}).value || 0);
    var note = ((document.getElementById("yd245DeductNote") || {}).value || "Admin Deduct").trim();
    if (!isFinite(amt) || amt <= 0) { state.msg = "နုတ်မည့်ပမာဏ မှန်ကန်စွာထည့်ပါ"; return renderAdmin(); }

    armSubmitLock();
    var localRes = deductBalanceForId(targetId, amt, note, true);
    if (!localRes.ok) {
      clearSubmitLock();
      state.msg = "ID " + targetId + " လက်ကျန်ငွေ မလောက်ပါ (လက်ကျန်: " + fmtAmt(localRes.balance) + ")";
      return renderAdmin();
    }

    addLog("DEDUCT", "ငွေပမာဏ နုတ်ယူခြင်း", "ID: " + targetId + " | -" + fmtAmt(amt) + " | လက်ကျန်: " + fmtAmt(localRes.balance));
    state.lookupId = targetId;
    state.msg = "ID " + targetId + " ထံမှ -" + fmtPlain(amt) + " နုတ်ပြီးပါပြီ";
    renderAdmin();

    postServerDeduct(targetId, amt, note)
      .then(function (res) {
        if (res && res.ok) {
          var w = res.data && res.data.wallet;
          if (w && typeof w.balance === "number" && targetId === getPlayerId()) syncAllBalances(w.balance);
        }
      })
      .finally(clearSubmitLock);
  };
  window.yd245AdminSendBonusNow = function () {
    if (!isUnlocked()) return;
    var uid = cleanId((document.getElementById("yd245AdminBonusUserId") || {}).value) || getPlayerId();
    var amt = Number((document.getElementById("yd245AdminBonusAmt") || {}).value || 0);
    var reqBet = Number((document.getElementById("yd245AdminBonusReqBet") || {}).value || 0);
    var title = ((document.getElementById("yd245AdminBonusTitle") || {}).value || "Admin ဘောနပ်").trim();
    var creditBal = !!(document.getElementById("yd245AdminBonusCreditBal") || {}).checked;
    if (!isFinite(amt) || amt <= 0) { state.msg = "ဘောနပ်ပမာဏ မှန်ကန်စွာထည့်ပါ"; return renderAdmin(); }
    armSubmitLock();
    try {
      var list = readJson(STORAGE_BONUSES, []);
      list.unshift({ id: "adm_bon_" + Date.now(), userId: uid, title: title, amount: amt, requiredBet: reqBet, status: "approved", time: nowStamp() });
      writeJson(STORAGE_BONUSES, list);
      addTurnoverBonus(uid, amt, title, reqBet, "Admin Bonus");
      if (creditBal) creditBalanceForId(uid, amt, false);
      addLog("BONUS", title, "ID: " + uid + " | +" + fmtAmt(amt));
      state.lookupId = uid;
      state.msg = "ID " + uid + " အတွက် ဘောနပ် +" + fmtPlain(amt) + " ထည့်ပြီးပါပြီ";
      renderAdmin();
    } finally {
      clearSubmitLock();
    }
  };
  window.yd245AdminClearPayouts = function () {
    if (!isUnlocked()) return;
    writeJson(STORAGE_PAYOUTS, {});
    addLog("RESET", "Payout Log Reset", "ID: " + getPlayerId());
    state.msg = "Payout Log Reset ပြီးပါပြီ";
    renderAdmin();
  };

  (function hookBalanceStorage() {
    if (window.__yd245AdmBalHooked) return;
    window.__yd245AdmBalHooked = true;
    lastSeenBalance = readCurrentBalance();
    var origSet = localStorage.setItem.bind(localStorage);
    var watching = {};
    for (var i = 0; i < BAL_KEYS.length; i++) watching[BAL_KEYS[i]] = 1;

    localStorage.setItem = function (k, v) {
      origSet(k, v);
      if (hookingBalance) return;
      var baseKey = String(k || "").replace(/_\d+$/, "");
      if (!watching[k] && !watching[baseKey]) return;
      var num = parseAmt(v);
      if (isNaN(num) || num < 0) return;
      if (!suppressDeductBetHook && lastSeenBalance !== null && num < lastSeenBalance) {
        window.yd245RecordBet(lastSeenBalance - num, getPlayerId(), "Game");
      }
      lastSeenBalance = num;
      window.currentUserBalance = num;
      syncBalanceDomAllGames(num);
    };
  })();

  document.addEventListener("click", function (e) {
    if (e.target.closest('[data-action="open-admin"]')) {
      e.preventDefault(); e.stopPropagation(); window.yd245OpenAdmin();
    }
  }, true);

  window.yd245RegisterPlayerSnapshot = function (info) {
    if (!info || !info.userId) return;
    saveProfileSnapshot(info.userId, { phone: info.phone || "-", password: "" });
  };

  if (document.body) { syncAdminVisibility(); pullWalletBalanceFromServer(); }
  else document.addEventListener("DOMContentLoaded", function () { syncAdminVisibility(); pullWalletBalanceFromServer(); });
  setInterval(function () { syncAdminVisibility(); pullWalletBalanceFromServer(); }, 4000);
})();
