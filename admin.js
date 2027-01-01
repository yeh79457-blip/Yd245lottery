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
  var lastSeenBalance = null;
  var lastServerPullAt = 0;
  var isSubmittingAdmin = false;
  var submitLockTimer = null;

  function clearSubmitLock() {
    isSubmittingAdmin = false;
    if (submitLockTimer) {
      clearTimeout(submitLockTimer);
      submitLockTimer = null;
    }
    var ids = ["yd245AddMemberBtn", "yd245SetDepBtn", "yd245AddBalBtn"];
    for (var i = 0; i < ids.length; i++) {
      var el = document.getElementById(ids[i]);
      if (el) el.disabled = false;
    }
  }

  function armSubmitLock() {
    clearSubmitLock();
    isSubmittingAdmin = true;
    var ids = ["yd245AddMemberBtn", "yd245SetDepBtn", "yd245AddBalBtn"];
    for (var i = 0; i < ids.length; i++) {
      var el = document.getElementById(ids[i]);
      if (el) el.disabled = true;
    }
    submitLockTimer = setTimeout(clearSubmitLock, 3500);
  }

  function pad2(n) {
    return n < 10 ? "0" + n : String(n);
  }

  function todayIso() {
    var d = new Date();
    return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate());
  }

  function nowStamp() {
    var d = new Date();
    return (
      todayIso() +
      " " +
      pad2(d.getHours()) +
      ":" +
      pad2(d.getMinutes()) +
      ":" +
      pad2(d.getSeconds())
    );
  }

  function cleanId(v) {
    return String(v || "").replace(/\D/g, "");
  }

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

  function scopedKey(base) {
    return base + "_" + getPlayerId();
  }

  function isAdminAccount() {
    return ADMIN_IDS.indexOf(getPlayerId()) !== -1;
  }

  function isUnlocked() {
    try {
      return isAdminAccount() && sessionStorage.getItem(ADMIN_AUTH_KEY) === "1";
    } catch (_) {
      return false;
    }
  }

  function readJson(base, fallback) {
    try {
      var raw = localStorage.getItem(scopedKey(base));
      if (raw === null) raw = localStorage.getItem(base);
      if (raw) return JSON.parse(raw);
    } catch (_) {}
    return fallback;
  }

  function writeJson(base, val) {
    try {
      localStorage.setItem(scopedKey(base), JSON.stringify(val));
    } catch (_) {}
  }

  function readGlobalJson(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      if (raw) return JSON.parse(raw);
    } catch (_) {}
    return fallback;
  }

  function writeGlobalJson(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch (_) {}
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
      if (node.nodeType === 3 && /K[\d,]+/.test(node.textContent || "")) {
        node.textContent = "";
      }
      if (node.nodeType === 1 && node.id !== "userUnit" && node.tagName !== "SPAN") {
        if (/^\s*K[\d,]+/.test(node.textContent || "")) node.remove();
      }
    });
  }

  function getServerBase() {
    var base = String(window.YD245_SERVER_BASE || "").replace(/\/+$/, "");
    if (base) return base;
    var evUrl = String(window.YD245_SERVER_URL || "");
    if (evUrl.indexOf("/api/events") !== -1) {
      return evUrl.replace(/\/api\/events.*$/, "");
    }
    return "";
  }

  function getEventsUrl() {
    if (window.YD245_SERVER_URL) return String(window.YD245_SERVER_URL);
    var base = getServerBase();
    return base ? base + "/api/events" : "";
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
    if (snap.events.length > 120) snap.events = snap.events.slice(0, 120);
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
      body: JSON.stringify({
        userId: uid,
        amount: amt,
        note: note || "Admin Deposit",
        time: nowStamp()
      })
    })
      .then(function (r) {
        if (!r.ok) return { ok: false, status: r.status };
        return r.json().then(function (d) {
          return { ok: true, data: d };
        });
      })
      .catch(function () {
        return { ok: false, reason: "network_error" };
      })
      .finally(function () {
        if (timer) clearTimeout(timer);
      });
  }

  function getSavedDepositAmount(uid) {
    var id = cleanId(uid || getPlayerId()) || "11552420";
    var totalRaw = localStorage.getItem("yd245_total_deposit_v1_" + id) || localStorage.getItem("yd245_total_deposit_v1");
    if (totalRaw !== null && totalRaw !== "") return Number(totalRaw || 0);
    var day = todayIso();
    var map = readJson(STORAGE_DEPOSITS, {});
    if (map && typeof map[day] !== "undefined") return Number(map[day] || 0);
    try {
      var rawBase = JSON.parse(localStorage.getItem(STORAGE_DEPOSITS) || "{}");
      if (rawBase && typeof rawBase[day] !== "undefined") return Number(rawBase[day] || 0);
    } catch (_) {}
    return 0;
  }

  function applySavedDepositUi() {
    var pid = getPlayerId();
    var amt = getSavedDepositAmount(pid);
    if (!isFinite(amt) || amt <= 0) return;

    var formattedNum = fmtPlain(amt);
    var totalIds = ["yd245TotalDepositText", "walletTotalDeposit", "totalDepositText"];
    for (var i = 0; i < totalIds.length; i++) {
      var el = document.getElementById(totalIds[i]);
      if (el) el.textContent = formattedNum;
    }

    var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null, false);
    var n;
    while ((n = walker.nextNode())) {
      var txt = (n.nodeValue || "").trim();
      if (/^သွင်းငွေ\s*[\d,]+(\.\d+)?$/.test(txt)) {
        n.nodeValue = "သွင်းငွေ " + formattedNum;
      }
    }

    var blocks = document.querySelectorAll("div, span, p, strong, h2, h3");
    for (var b = 0; b < blocks.length; b++) {
      var box = blocks[b];
      if (box.children.length > 0) continue;
      var t = (box.textContent || "").trim();
      if (/^[\d,]+(\.\d+)?$/.test(t) && box.parentElement && /စုစုပေါင်းသွင်းငွေ/.test(box.parentElement.textContent || "")) {
        box.textContent = formattedNum;
      }
    }
  }

  function syncDepositEverywhereForId(targetUid, addAmount, note, skipRemoteEvent) {
    var addAmt = Math.max(0, Number(addAmount || 0));
    var pid = cleanId(targetUid) || getPlayerId();
    if (!isFinite(addAmt) || addAmt <= 0) return 0;

    var day = todayIso();
    var prevTotal = getSavedDepositAmount(pid);
    var nextTotal = prevTotal + addAmt;
    var formattedNum = fmtPlain(nextTotal);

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
            arr.unshift({
              id: "adm_dep_" + Date.now(),
              userId: pid,
              amount: addAmt,
              date: day,
              time: nowStamp(),
              status: "approved"
            });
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

    if (pid === getPlayerId()) {
      var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null, false);
      var n;
      while ((n = walker.nextNode())) {
        var txt = (n.nodeValue || "").trim();
        if (/^သွင်းငွေ\s*[\d,]+(\.\d+)?$/.test(txt)) {
          n.nodeValue = "သွင်းငွေ " + formattedNum;
        }
      }
      applySavedDepositUi();
    }

    pushPlayerServerEvent("deposit", {
      userId: pid,
      amount: addAmt,
      totalDeposit: nextTotal,
      date: day,
      note: note || "Admin Deposit"
    }, !!skipRemoteEvent);

    if (pid === getPlayerId()) {
      try {
        document.dispatchEvent(
          new CustomEvent("yd245:deposit-approved", {
            detail: { userId: pid, amount: addAmt, totalDeposit: nextTotal, date: day }
          })
        );
        window.dispatchEvent(
          new CustomEvent("yd245:deposit-updated", {
            detail: { userId: pid, amount: addAmt, totalDeposit: nextTotal, date: day }
          })
        );
      } catch (_) {}
      if (typeof window.yd245RefreshBonusUI === "function") {
        try { window.yd245RefreshBonusUI(); } catch (_) {}
      }
    }

    return nextTotal;
  }

  function syncBalanceDomAllGames(next) {
    var formatted = fmtAmt(next);
    var formattedKyat = fmtInt(next) + " ကျပ်";

    setTextClean("userUnit", formatted);
    setTextClean("meModalUnit", formatted);
    setTextClean("yd245AccBalText", formatted);

    var idCands = [
      "lotteryBalance",
      "gameBalance",
      "slotBalance",
      "wingoBalance",
      "walletBalanceText",
      "yd245GameBalText"
    ];
    for (var i = 0; i < idCands.length; i++) {
      var el = document.getElementById(idCands[i]);
      if (!el) continue;
      if (/ကျပ်/.test(el.textContent || "")) el.textContent = formattedKyat;
      else el.textContent = formatted;
    }

    var badges = document.querySelectorAll("button, span, div, a, strong");
    for (var b = 0; b < badges.length; b++) {
      var box = badges[b];
      if (box.children.length > 0) continue;
      if (box.id === "userUnit" || box.id === "meModalUnit" || box.id === "yd245AccBalText") continue;
      if (box.closest && box.closest("#yd245AdminWrap")) continue;
      var t = (box.textContent || "").trim();
      if (/^[\d,]+(\.\d+)?\s*ကျပ်$/.test(t)) {
        if (t !== formattedKyat) box.textContent = formattedKyat;
      } else if (/^လက်ကျန်ငွေ:\s*K[\d,]+(\.\d+)?$/.test(t)) {
        var nextLbl = "လက်ကျန်ငွေ: " + formatted;
        if (t !== nextLbl) box.textContent = nextLbl;
      }
    }

    cleanSingleBalanceBox();
  }

  function syncAllBalances(amount) {
    var next = Math.max(0, Number(amount || 0));
    if (!isFinite(next)) return;

    hookingBalance = true;
    try {
      window.currentUserBalance = next;
      window.lotteryBalance = next;
      window.gameBalance = next;
      window.slotBalance = next;
      window.wingoBalance = next;
      lastSeenBalance = next;

      var uid = getPlayerId();
      try {
        var sRaw = localStorage.getItem("yd245_active_session_v1");
        if (sRaw) {
          var s = JSON.parse(sRaw);
          if (s && typeof s === "object") {
            s.balance = next;
            localStorage.setItem("yd245_active_session_v1", JSON.stringify(s));
          }
        }
      } catch (_) {}

      for (var i = 0; i < BAL_KEYS.length; i++) {
        try {
          localStorage.setItem(BAL_KEYS[i], String(next));
          localStorage.setItem(BAL_KEYS[i] + "_" + uid, String(next));
        } catch (_) {}
      }

      syncBalanceDomAllGames(next);

      if (typeof window.yd245SetBalance === "function") {
        try { window.yd245SetBalance(next); } catch (_) {}
      }
      try {
        window.dispatchEvent(
          new CustomEvent("yd245:balance-updated", {
            detail: { userId: uid, balance: next }
          })
        );
      } catch (_) {}
    } finally {
      hookingBalance = false;
    }
  }

  function readCurrentBalance() {
    var cands = ["yd245AccBalText", "meModalUnit", "userUnit"];
    for (var i = 0; i < cands.length; i++) {
      var el = document.getElementById(cands[i]);
      if (el && el.textContent) {
        var n = parseAmt(el.textContent);
        if (!isNaN(n) && n > 0) return n;
      }
    }
    var uid = getPlayerId();
    for (var k = 0; k < BAL_KEYS.length; k++) {
      try {
        var raw = localStorage.getItem(BAL_KEYS[k] + "_" + uid);
        if (raw === null || raw === "") raw = localStorage.getItem(BAL_KEYS[k]);
        if (raw !== null && raw !== "") {
          var v = parseAmt(raw);
          if (!isNaN(v) && v > 0) return v;
        }
      } catch (_) {}
    }
    return 0;
  }

  function creditBalanceForId(targetUid, amount, skipRemoteEvent) {
    var uid = cleanId(targetUid) || getPlayerId();
    var amt = Number(amount || 0);
    if (!isFinite(amt) || amt === 0) return 0;

    var cur = 0;
    try {
      var raw = localStorage.getItem("yd245_wallet_balance_v1_" + uid);
      cur = parseAmt(raw);
      if (isNaN(cur)) cur = uid === getPlayerId() ? readCurrentBalance() : 0;
    } catch (_) {
      cur = 0;
    }
    var next = Math.max(0, cur + amt);

    for (var i = 0; i < BAL_KEYS.length; i++) {
      try {
        localStorage.setItem(BAL_KEYS[i] + "_" + uid, String(next));
      } catch (_) {}
    }

    if (uid === getPlayerId()) {
      syncAllBalances(next);
    }
    pushPlayerServerEvent("balance_credit", { userId: uid, amount: amt, balance: next }, !!skipRemoteEvent);
    return next;
  }

  function addLog(type, title, detail) {
    var logs = readJson(STORAGE_LOGS, []);
    logs.unshift({
      id: "log_" + Date.now() + "_" + Math.floor(Math.random() * 1000),
      type: type,
      title: title,
      detail: detail,
      time: nowStamp()
    });
    if (logs.length > 100) logs = logs.slice(0, 100);
    writeJson(STORAGE_LOGS, logs);
  }

  function esc(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function getTurnoverMap() {
    var m = readGlobalJson(STORAGE_TURNOVER, {});
    return m && typeof m === "object" ? m : {};
  }

  function saveTurnoverMap(m) {
    writeGlobalJson(STORAGE_TURNOVER, m);
  }

  function ensurePlayerTurnover(userId) {
    var uid = cleanId(userId) || getPlayerId();
    var map = getTurnoverMap();
    if (!map[uid]) {
      map[uid] = {
        userId: uid,
        requiredBet: 0,
        remainingBet: 0,
        deposits: [],
        bonuses: [],
        bets: [],
        updatedAt: nowStamp()
      };
      saveTurnoverMap(map);
    }
    return map[uid];
  }

  function addTurnoverDeposit(userId, amount, note) {
    var amt = Number(amount || 0);
    if (!isFinite(amt) || amt <= 0) return;
    var uid = cleanId(userId) || getPlayerId();
    var map = getTurnoverMap();
    var rec = map[uid] || { userId: uid, requiredBet: 0, remainingBet: 0, deposits: [], bonuses: [], bets: [] };
    rec.deposits.unshift({
      id: "dep_" + Date.now() + "_" + Math.floor(Math.random() * 999),
      amount: amt,
      note: note || "ငွေသွင်း",
      time: nowStamp()
    });
    rec.updatedAt = nowStamp();
    map[uid] = rec;
    saveTurnoverMap(map);
  }

  function addTurnoverBonus(userId, amount, title, requiredBet) {
    var amt = Number(amount || 0);
    var req = Number(requiredBet || 0);
    var uid = cleanId(userId) || getPlayerId();
    var map = getTurnoverMap();
    var rec = map[uid] || { userId: uid, requiredBet: 0, remainingBet: 0, deposits: [], bonuses: [], bets: [] };
    rec.bonuses.unshift({
      id: "bon_" + Date.now() + "_" + Math.floor(Math.random() * 999),
      title: title || "ဘောနပ်",
      amount: amt || 0,
      requiredBet: req || 0,
      time: nowStamp()
    });
    if (req > 0) {
      rec.requiredBet = Number(rec.requiredBet || 0) + req;
      rec.remainingBet = Number(rec.remainingBet || 0) + req;
    }
    rec.updatedAt = nowStamp();
    map[uid] = rec;
    saveTurnoverMap(map);
    pushPlayerServerEvent("bonus", { userId: uid, amount: amt, title: title, requiredBet: req });
  }

  function setTurnoverTarget(userId, targetBet) {
    var req = Math.max(0, Number(targetBet || 0));
    var uid = cleanId(userId) || getPlayerId();
    var map = getTurnoverMap();
    var rec = map[uid] || { userId: uid, requiredBet: 0, remainingBet: 0, deposits: [], bonuses: [], bets: [] };
    rec.requiredBet = req;
    rec.remainingBet = req;
    rec.updatedAt = nowStamp();
    map[uid] = rec;
    saveTurnoverMap(map);

    var base = getServerBase();
    if (base && typeof fetch === "function") {
      try {
        fetch(base + "/api/turnover/target", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ userId: uid, requiredBet: req, remainingBet: req })
        }).catch(function () {});
      } catch (_) {}
    }
  }

  function pullPlayerServerState(userId, force) {
    var base = getServerBase();
    if (!base || typeof fetch !== "function") return;
    var now = Date.now();
    if (!force && now - lastServerPullAt < 5000) return;
    lastServerPullAt = now;

    var uid = cleanId(userId) || getPlayerId();
    fetch(base + "/api/turnover/" + encodeURIComponent(uid), { method: "GET" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) {
        if (!data || typeof data !== "object") return;
        var map = getTurnoverMap();
        map[uid] = {
          userId: uid,
          requiredBet: Number(data.requiredBet || 0),
          remainingBet: Number(data.remainingBet || 0),
          deposits: Array.isArray(data.deposits) ? data.deposits : [],
          bonuses: Array.isArray(data.bonuses) ? data.bonuses : [],
          bets: Array.isArray(data.bets) ? data.bets : [],
          updatedAt: data.updatedAt || nowStamp()
        };
        saveTurnoverMap(map);
        if (state.open && state.turnoverOpen) renderAdmin();
      })
      .catch(function () {});
  }

  function pullWalletBalanceFromServer() {
    var base = getServerBase();
    if (!base || typeof fetch !== "function") return;
    var uid = getPlayerId();
    fetch(base + "/api/wallet/" + encodeURIComponent(uid), { method: "GET" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) {
        if (!data || typeof data.balance === "undefined") return;
        var srvBal = Number(data.balance);
        if (isFinite(srvBal) && srvBal >= 0) {
          syncAllBalances(srvBal);
        }
      })
      .catch(function () {});
  }

  window.yd245RecordBet = function (betAmount, userId) {
    var bet = Number(betAmount || 0);
    if (!isFinite(bet) || bet <= 0) return;
    var uid = cleanId(userId) || getPlayerId();
    var map = getTurnoverMap();
    var rec = map[uid] || { userId: uid, requiredBet: 0, remainingBet: 0, deposits: [], bonuses: [], bets: [] };
    var nextRem = Math.max(0, Number(rec.remainingBet || 0) - bet);
    rec.remainingBet = nextRem;
    rec.bets.unshift({ id: "bet_" + Date.now(), amount: bet, remainingAfter: nextRem, time: nowStamp() });
    if (rec.bets.length > 80) rec.bets = rec.bets.slice(0, 80);
    rec.updatedAt = nowStamp();
    map[uid] = rec;
    saveTurnoverMap(map);
    pushPlayerServerEvent("player_bet", { userId: uid, betAmount: bet, remainingBet: nextRem });
    if (state.turnoverOpen) renderAdmin();
  };

  function ensureStyle() {
    if (document.getElementById("yd245AdminStyle")) return;
    var st = document.createElement("style");
    st.id = "yd245AdminStyle";
    st.textContent =
      "#yd245AdminWrap{position:fixed;inset:0;width:100vw;height:100vh;height:100dvh;z-index:2147483647;background:#111827;display:none;flex-direction:column;font-family:sans-serif;}" +
      "#yd245AdminBox{width:100%;max-width:100%;height:100%;max-height:100dvh;overflow-y:auto;-webkit-overflow-scrolling:touch;background:#111827;color:#f9fafb;border-radius:0;padding:14px 14px 34px 14px;box-sizing:border-box;}" +
      ".yd245-adm-head{position:sticky;top:-14px;z-index:5;background:#111827;display:flex;justify-content:space-between;align-items:center;gap:8px;border-bottom:1px solid #374151;padding:12px 0;margin-bottom:12px;}" +
      ".yd245-adm-sec{background:#1f2937;border:1px solid rgba(250,204,21,.22);border-radius:12px;padding:12px;margin-bottom:10px;}" +
      ".yd245-adm-sec h4{margin:0 0 8px;font-size:13.5px;color:#fde047;}" +
      ".yd245-adm-row{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px;}" +
      ".yd245-adm-inp{width:100%;box-sizing:border-box;background:#0f172a;color:#fff;border:1px solid #4b5563;border-radius:9px;padding:10px;font-size:13px;outline:none;}" +
      ".yd245-adm-btn{width:100%;border:none;border-radius:10px;padding:10px 12px;font-size:12.5px;font-weight:900;cursor:pointer;background:#16a34a;color:#fff;white-space:nowrap;}" +
      ".yd245-adm-btn:disabled{opacity:.55;cursor:not-allowed;}" +
      ".yd245-adm-btn.warn{background:#eab308;color:#0f172a;}" +
      ".yd245-adm-btn.danger{background:#dc2626;color:#fff;}" +
      ".yd245-adm-btn.muted{background:#374151;color:#f3f4f6;}" +
      ".yd245-adm-btn.indigo{background:#2563eb;color:#fff;}" +
      ".yd245-adm-msg{font-size:12.5px;color:#4ade80;min-height:18px;margin:8px 0;font-weight:700;}" +
      ".yd245-log-list{display:flex;flex-direction:column;gap:8px;margin-top:8px;}" +
      ".yd245-log-item{background:#0f172a;border:1px solid #334155;border-radius:10px;padding:10px;}" +
      ".yd245-log-top{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:4px;}" +
      ".yd245-log-tag{font-size:11px;font-weight:900;padding:2px 8px;border-radius:999px;background:#facc15;color:#0f172a;}" +
      ".yd245-log-tag.ok{background:#22c55e;color:#052e16;}" +
      ".yd245-log-tag.wait{background:#f97316;color:#fff;}" +
      ".yd245-log-time{font-size:11px;color:#9ca3af;}" +
      ".yd245-log-title{font-size:13px;font-weight:800;color:#fff;margin-bottom:2px;}" +
      ".yd245-log-detail{font-size:12px;color:#fde68a;line-height:1.45;}" +
      ".yd245-log-del{background:transparent;border:1px solid #ef4444;color:#fca5a5;border-radius:7px;padding:2px 8px;font-size:11px;cursor:pointer;}" +
      ".yd245-kpi-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-bottom:10px;}" +
      ".yd245-kpi{background:#0f172a;border:1px solid #334155;border-radius:11px;padding:10px;}" +
      ".yd245-kpi-lbl{font-size:11px;color:#9ca3af;font-weight:700;}" +
      ".yd245-kpi-val{font-size:14.5px;color:#fde047;font-weight:900;margin-top:3px;}" +
      ".yd245-turn-box{background:#0f172a;border:1px solid #3b82f6;border-radius:12px;padding:10px;margin:8px 0 10px;}" +
      "#lobbyScreen .lobby-header{flex-direction:column !important;align-items:stretch !important;}" +
      "#lobbyScreen .unit-box{width:100% !important;justify-content:space-between !important;}" +
      "#userUnit{white-space:nowrap !important;overflow:hidden !important;text-overflow:ellipsis !important;}";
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
      btn.addEventListener("click", function (e) {
        e.preventDefault();
        e.stopPropagation();
        window.yd245OpenAdmin();
      });
      document.body.appendChild(btn);
    }
  }

  var state = { open: false, turnoverOpen: false, searchId: "", msg: "", tMsg: "" };

  function setMsg(m) {
    state.msg = m;
    var msgEl = document.getElementById("yd245AdminMsg");
    if (msgEl) {
      msgEl.textContent = m;
      return;
    }
    renderAdmin();
  }

  function setTMsg(m) {
    state.tMsg = m;
    renderAdmin();
  }

  function renderLogsHtml(logs) {
    if (!logs || !logs.length) return '<div style="font-size:12px;color:#9ca3af;padding:6px 0;">မှတ်တမ်း မရှိသေးပါ။</div>';
    return logs.map(function (item) {
      return (
        '<div class="yd245-log-item">' +
        '  <div class="yd245-log-top">' +
        '    <span class="yd245-log-tag">' + esc(item.type || "LOG") + "</span>" +
        '    <div style="display:flex;align-items:center;gap:6px;">' +
        '      <span class="yd245-log-time">' + esc(item.time || "") + "</span>" +
        '      <button type="button" class="yd245-log-del" onclick="yd245AdminDeleteLog(\'' + esc(item.id) + "')\">ဖျက်</button>" +
        "    </div>" +
        "  </div>" +
        '  <div class="yd245-log-title">' + esc(item.title || "") + "</div>" +
        '  <div class="yd245-log-detail">' + esc(item.detail || "") + "</div>" +
        "</div>"
      );
    }).join("");
  }

  function renderInlineTurnoverHtml() {
    if (!state.turnoverOpen) return "";
    var queryId = cleanId(state.searchId) || getPlayerId();
    var rec = getTurnoverMap()[queryId] || { userId: queryId, requiredBet: 0, remainingBet: 0, deposits: [], bonuses: [], bets: [] };
    var rem = Number(rec.remainingBet || 0);
    var req = Number(rec.requiredBet || 0);
    var depTotal = (rec.deposits || []).reduce(function (s, x) { return s + Number(x.amount || 0); }, 0);
    var bonTotal = (rec.bonuses || []).reduce(function (s, x) { return s + Number(x.amount || 0); }, 0);
    var betTotal = (rec.bets || []).reduce(function (s, x) { return s + Number(x.amount || 0); }, 0);

    return (
      '<div id="yd245InlineTurnoverPanel" class="yd245-turn-box">' +
      '  <div class="yd245-adm-row">' +
      '    <input id="yd245SearchIdInp" type="text" class="yd245-adm-inp" value="' + esc(queryId) + '" placeholder="Player ID ရှာရန်">' +
      '    <button type="button" class="yd245-adm-btn indigo" onclick="yd245SearchTurnoverId()">ရှာမည်</button>' +
      "  </div>" +
      '  <div class="yd245-adm-row">' +
      '    <input id="yd245SetReqBetInp" type="number" class="yd245-adm-inp" placeholder="ထိုးကြေးသတ်မှတ်">' +
      '    <button type="button" class="yd245-adm-btn warn" onclick="yd245SaveTurnoverTarget()">သတ်မှတ်မည်</button>' +
      "  </div>" +
      '  <div class="yd245-adm-msg">' + esc(state.tMsg) + "</div>" +
      '  <div class="yd245-kpi-grid">' +
      '    <div class="yd245-kpi"><div class="yd245-kpi-lbl">လက်ကျန်ထိုးကြေး</div><div class="yd245-kpi-val">' + (rem <= 0 ? "0.00 (ပြီးပြီ)" : fmtAmt(rem)) + "</div></div>" +
      '    <div class="yd245-kpi"><div class="yd245-kpi-lbl">သတ်မှတ်ထိုးကြေး</div><div class="yd245-kpi-val">' + fmtAmt(req) + "</div></div>" +
      '    <div class="yd245-kpi"><div class="yd245-kpi-lbl">စုစုပေါင်း ငွေသွင်း</div><div class="yd245-kpi-val">' + fmtAmt(depTotal) + "</div></div>" +
      '    <div class="yd245-kpi"><div class="yd245-kpi-lbl">စုစုပေါင်း ဘောနပ်</div><div class="yd245-kpi-val">' + fmtAmt(bonTotal) + "</div></div>" +
      "  </div>" +
      '  <div style="font-size:12px;color:#fde68a;">စုစုပေါင်း လောင်းပြီး: ' + fmtAmt(betTotal) + "</div>" +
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
    if (!state.open || !isAdminAccount()) {
      wrap.style.display = "none";
      return;
    }
    wrap.style.display = "flex";

    if (!isUnlocked()) {
      wrap.innerHTML =
        '<div id="yd245AdminBox">' +
        '  <div class="yd245-adm-head"><strong>Admin Lock (ID: ' + esc(getPlayerId()) + ')</strong><button type="button" class="yd245-adm-btn danger" style="width:auto;padding:6px 12px;" onclick="yd245CloseAdmin()">ပိတ်မည်</button></div>' +
        '  <div class="yd245-adm-sec">' +
        '    <h4>PW ထည့်ပါ</h4>' +
        '    <input id="yd245AdminPinInp" type="password" class="yd245-adm-inp" placeholder="PW" style="margin-bottom:10px;">' +
        '    <button type="button" class="yd245-adm-btn warn" onclick="yd245UnlockAdmin()">Unlock</button>' +
        '    <div id="yd245AdminMsg" class="yd245-adm-msg">' + esc(state.msg) + "</div>" +
        "  </div>" +
        "</div>";
      return;
    }

    var members = readJson(STORAGE_MEMBERS, []);
    var bonuses = readJson(STORAGE_BONUSES, []);
    var logs = readJson(STORAGE_LOGS, []);

    wrap.innerHTML =
      '<div id="yd245AdminBox">' +
      '  <div class="yd245-adm-head"><strong>Admin Panel (ID: ' + esc(getPlayerId()) + ')</strong><button type="button" class="yd245-adm-btn danger" style="width:auto;padding:6px 12px;" onclick="yd245CloseAdmin()">ပိတ်မည်</button></div>' +
      '  <div class="yd245-adm-sec">' +
      "    <h4>ID ထည့်ပြီး ငွေသွင်း / Deposit (Server Sync)</h4>" +
      '    <div class="yd245-adm-row">' +
      '      <input id="yd245DepUserId" type="text" class="yd245-adm-inp" placeholder="Player ID (ဥပမာ 11552420)" value="' + esc(getPlayerId()) + '">' +
      '      <input id="yd245DepAmt" type="number" class="yd245-adm-inp" placeholder="ပမာဏ (ဥပမာ 5000)">' +
      "    </div>" +
      '    <button id="yd245SetDepBtn" type="button" class="yd245-adm-btn warn" onclick="yd245AdminSetDep()">ငွေသွင်း အတည်ပြုမည်</button>' +
      "  </div>" +
      '  <div class="yd245-adm-sec">' +
      "    <h4>လက်ကျန်ငွေ ချိန်ညှိရန် (ကိုယ့်အကောင့်)</h4>" +
      '    <div class="yd245-adm-row"><input id="yd245BalAmt" type="number" class="yd245-adm-inp" placeholder="ပမာဏ"><button id="yd245AddBalBtn" type="button" class="yd245-adm-btn" onclick="yd245AdminAddBal()">ငွေထည့်မည်</button></div>' +
      "  </div>" +
      '  <div class="yd245-adm-sec">' +
      "    <h4>အေးဂျင့် ဘောနက် ပို့ရန် (စုစုပေါင်း: " + bonuses.length + ")</h4>" +
      '    <div class="yd245-adm-row"><input id="yd245BonusUserId" type="text" class="yd245-adm-inp" placeholder="Player ID"><input id="yd245BonusBet" type="number" class="yd245-adm-inp" placeholder="ထိုးကြေး"></div>' +
      '    <input id="yd245BonusTitle" type="text" class="yd245-adm-inp" placeholder="ခေါင်းစဉ်" style="margin-bottom:8px;">' +
      '    <div class="yd245-adm-row"><input id="yd245BonusAmt" type="number" class="yd245-adm-inp" placeholder="ဘောနက်ပမာဏ"><button type="button" class="yd245-adm-btn" onclick="yd245AdminSendBonus()">ပို့မည်</button></div>' +
      "  </div>" +
      '  <div class="yd245-adm-sec">' +
      '    <h4 id="yd245MemHdr">လက်အောက်ငယ်သား ထည့်ရန် (စုစုပေါင်း: ' + members.length + ")</h4>" +
      '    <div class="yd245-adm-row"><input id="yd245MemId" type="text" class="yd245-adm-inp" placeholder="Member ID"><input id="yd245MemDep" type="number" class="yd245-adm-inp" placeholder="ငွေသွင်း"></div>' +
      '    <div class="yd245-adm-row"><input id="yd245MemBet" type="number" class="yd245-adm-inp" placeholder="လောင်းကြေး"><button id="yd245AddMemberBtn" type="button" class="yd245-adm-btn warn" onclick="yd245AdminAddMember()">ထည့်မည်</button></div>' +
      "  </div>" +
      '  <div class="yd245-adm-row">' +
      '    <button type="button" class="yd245-adm-btn danger" onclick="yd245AdminLock()">Lock</button>' +
      '    <button type="button" class="yd245-adm-btn danger" onclick="yd245AdminClearPayouts()">Payout Log Reset</button>' +
      "  </div>" +
      '  <div id="yd245AdminMsg" class="yd245-adm-msg">' + esc(state.msg) + "</div>" +
      '  <div class="yd245-adm-sec" id="yd245AdminLogSec">' +
      '    <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:6px;flex-wrap:wrap;">' +
      '      <h4 id="yd245LogHdr" style="margin:0;">မှတ်တမ်း (' + logs.length + ")</h4>" +
      '      <div style="display:flex;gap:6px;flex-wrap:wrap;">' +
      '        <button type="button" id="yd245OpenTurnoverBtn" class="yd245-adm-btn indigo" style="width:auto;padding:5px 10px;font-size:11.5px;" onclick="yd245ToggleTurnover()">' + (state.turnoverOpen ? "ပိတ်မည်" : "ထိုးကြေးစစ်ရန်") + "</button>" +
      '        <button type="button" class="yd245-adm-btn muted" style="width:auto;padding:5px 10px;font-size:11.5px;" onclick="yd245AdminClearLogs()">မှတ်တမ်းရှင်းမည်</button>' +
      "      </div>" +
      "    </div>" +
      renderInlineTurnoverHtml() +
      '    <div id="yd245AdminLogList" class="yd245-log-list">' + renderLogsHtml(logs) + "</div>" +
      "  </div>" +
      "</div>";
  }

  function refreshLogsOnly() {
    var logs = readJson(STORAGE_LOGS, []);
    var listEl = document.getElementById("yd245AdminLogList");
    if (listEl) listEl.innerHTML = renderLogsHtml(logs);
    var hdrEl = document.getElementById("yd245LogHdr");
    if (hdrEl) hdrEl.textContent = "မှတ်တမ်း (" + logs.length + ")";
    var mems = readJson(STORAGE_MEMBERS, []);
    var memHdr = document.getElementById("yd245MemHdr");
    if (memHdr) memHdr.textContent = "လက်အောက်ငယ်သား ထည့်ရန် (စုစုပေါင်း: " + mems.length + ")";
  }

  function syncAdminVisibility() {
    var show = isAdminAccount();
    if (show) ensureAdminButton();
    var lobbyBtn = document.getElementById("yd245LobbyAdminBtn");
    if (lobbyBtn) lobbyBtn.style.display = show ? "" : "none";
    cleanSingleBalanceBox();
    applySavedDepositUi();
    var curBal = readCurrentBalance();
    if (curBal > 0) syncBalanceDomAllGames(curBal);
  }

  window.yd245OpenAdmin = function () { if (isAdminAccount()) { state.msg = ""; state.open = true; renderAdmin(); } };
  window.yd245CloseAdmin = function () { clearSubmitLock(); state.open = false; state.turnoverOpen = false; state.msg = ""; renderAdmin(); };
  window.yd245ToggleTurnover = function () {
    if (!isAdminAccount() || !isUnlocked()) return;
    if (!state.searchId) state.searchId = getPlayerId();
    ensurePlayerTurnover(state.searchId);
    state.turnoverOpen = !state.turnoverOpen;
    state.tMsg = "";
    renderAdmin();
    if (state.turnoverOpen) pullPlayerServerState(state.searchId, true);
  };
  window.yd245SearchTurnoverId = function () {
    var inp = document.getElementById("yd245SearchIdInp");
    state.searchId = cleanId(inp && inp.value) || getPlayerId();
    ensurePlayerTurnover(state.searchId);
    state.tMsg = "ID " + state.searchId + " မှတ်တမ်းပြနေပါတယ်";
    renderAdmin();
    pullPlayerServerState(state.searchId, true);
  };
  window.yd245SaveTurnoverTarget = function () {
    var amt = Number((document.getElementById("yd245SetReqBetInp") || {}).value || 0);
    if (!isFinite(amt) || amt < 0) return setTMsg("ထိုးကြေးပမာဏ မှန်ကန်စွာထည့်ပါ");
    var q = state.searchId || getPlayerId();
    setTurnoverTarget(q, amt);
    addLog("TURNOVER", "ထိုးကြေးသတ်မှတ်ခြင်း", "ID: " + q + " | Target: " + fmtAmt(amt));
    state.tMsg = "ID " + q + " အတွက် ထိုးကြေး " + fmtAmt(amt) + " သတ်မှတ်ပြီးပါပြီ";
    renderAdmin();
  };
  window.yd245UnlockAdmin = function () {
    var pin = ((document.getElementById("yd245AdminPinInp") || {}).value || "").trim();
    if (pin !== ADMIN_PIN) return setMsg("PW မှားနေပါတယ်");
    try { sessionStorage.setItem(ADMIN_AUTH_KEY, "1"); } catch (_) {}
    state.msg = "Unlocked";
    renderAdmin();
  };
  window.yd245AdminLock = function () {
    clearSubmitLock();
    try { sessionStorage.removeItem(ADMIN_AUTH_KEY); } catch (_) {}
    state.turnoverOpen = false;
    state.msg = "Locked";
    renderAdmin();
  };
  window.yd245AdminAddBal = function () {
    if (!isUnlocked()) return;
    if (isSubmittingAdmin) clearSubmitLock();
    var amt = Number((document.getElementById("yd245BalAmt") || {}).value || 0);
    if (!amt) return setMsg("ပမာဏ ထည့်ပါ");
    armSubmitLock();
    try {
      creditBalanceForId(getPlayerId(), amt, false);
      addLog("BALANCE", "လက်ကျန်ငွေ ထည့်ခြင်း", "ID: " + getPlayerId() + " | +" + fmtAmt(amt));
      refreshLogsOnly();
      setMsg("လက်ကျန်ငွေ +" + amt + " ထည့်ပြီးပါပြီ");
    } finally {
      clearSubmitLock();
    }
  };
  window.yd245AdminSetDep = function () {
    if (!isUnlocked()) return;
    if (isSubmittingAdmin) clearSubmitLock();
    var targetId = cleanId((document.getElementById("yd245DepUserId") || {}).value) || getPlayerId();
    var amt = Number((document.getElementById("yd245DepAmt") || {}).value || 0);
    if (!isFinite(amt) || amt <= 0) return setMsg("Deposit ပမာဏ ထည့်ပါ");

    armSubmitLock();
    var nextTotal = syncDepositEverywhereForId(targetId, amt, "Admin Deposit", true);
    addTurnoverDeposit(targetId, amt, "Admin Deposit");
    addLog("DEPOSIT", "ငွေသွင်း အတည်ပြုခြင်း", "ID: " + targetId + " | +" + fmtAmt(amt) + " | စုစုပေါင်း: " + fmtAmt(nextTotal));
    refreshLogsOnly();
    setMsg("ID " + targetId + " အတွက် +" + fmtPlain(amt) + " သိမ်းပြီးပါပြီ");

    postServerDeposit(targetId, amt, "Admin Deposit")
      .then(function (res) {
        if (res && res.ok) {
          var w = res.data && res.data.wallet;
          if (w && typeof w.balance === "number" && targetId === getPlayerId()) {
            syncAllBalances(w.balance);
          }
          setMsg("ID " + targetId + " အတွက် +" + fmtPlain(amt) + " Server မှာ တက်သွားပါပြီ");
        } else {
          creditBalanceForId(targetId, amt, true);
        }
      })
      .finally(clearSubmitLock);
  };
  window.yd245AdminSendBonus = function () {
    if (!isUnlocked()) return;
    var userId = cleanId((document.getElementById("yd245BonusUserId") || {}).value) || getPlayerId();
    var bet = Number((document.getElementById("yd245BonusBet") || {}).value || 0);
    var title = ((document.getElementById("yd245BonusTitle") || {}).value || "Admin ဘောနက်").trim();
    var amt = Number((document.getElementById("yd245BonusAmt") || {}).value || 0);
    if (!amt) return setMsg("ဘောနက်ပမာဏ ထည့်ပါ");
    var list = readJson(STORAGE_BONUSES, []);
    list.unshift({ id: "adm_" + Date.now(), userId: userId, bet: bet, title: title, amount: amt, status: "pending", time: nowStamp() });
    writeJson(STORAGE_BONUSES, list);
    addTurnoverBonus(userId, amt, title, bet);
    addLog("BONUS", title, "ID: " + userId + " | ထိုးကြေး: " + fmtAmt(bet) + " | ဘောနက်: " + fmtAmt(amt));
    refreshLogsOnly();
    setMsg("ID " + userId + " အတွက် ဘောနက် ပို့ပြီးပါပြီ");
  };
  window.yd245AdminAddMember = function () {
    if (!isUnlocked()) return;
    if (isSubmittingAdmin) clearSubmitLock();
    var id = cleanId((document.getElementById("yd245MemId") || {}).value);
    var dep = Number((document.getElementById("yd245MemDep") || {}).value || 0);
    var bet = Number((document.getElementById("yd245MemBet") || {}).value || 0);
    if (!id) return setMsg("Member ID ထည့်ပါ");

    armSubmitLock();
    try {
      var commission = Math.round(bet * 0.006 * 1000) / 1000;
      var list = readJson(STORAGE_MEMBERS, []);
      list.unshift({ id: id, deposit: dep, bet: bet, commission: commission, firstDeposit: dep > 0, date: todayIso() });
      writeJson(STORAGE_MEMBERS, list);

      if (dep > 0) {
        syncDepositEverywhereForId(id, dep, "Member ငွေသွင်း", true);
        addTurnoverDeposit(id, dep, "Member ငွေသွင်း");
        addLog("MEMBER", "လက်အောက်ငယ်သား ထည့်ခြင်း", "ID: " + id + " | ငွေသွင်း: " + fmtAmt(dep) + " | လောင်းကြေး: " + fmtAmt(bet));
        refreshLogsOnly();
        setMsg("Member " + id + " အတွက် +" + fmtPlain(dep) + " သိမ်းပြီးပါပြီ");

        postServerDeposit(id, dep, "Member Deposit")
          .then(function (res) {
            if (res && res.ok) {
              var w = res.data && res.data.wallet;
              if (w && typeof w.balance === "number" && id === getPlayerId()) {
                syncAllBalances(w.balance);
              }
              setMsg("Member " + id + " အတွက် +" + fmtPlain(dep) + " Server မှာ တက်သွားပါပြီ");
            } else {
              creditBalanceForId(id, dep, true);
            }
          })
          .finally(clearSubmitLock);
      } else {
        addLog("MEMBER", "လက်အောက်ငယ်သား ထည့်ခြင်း", "ID: " + id + " | ငွေသွင်း: " + fmtAmt(dep) + " | လောင်းကြေး: " + fmtAmt(bet));
        refreshLogsOnly();
        setMsg("Member " + id + " ထည့်ပြီးပါပြီ");
        clearSubmitLock();
      }

      if (bet > 0) addTurnoverBonus(id, 0, "Member ထိုးကြေး", bet);
    } catch (_) {
      clearSubmitLock();
    }
  };
  window.yd245AdminClearPayouts = function () {
    if (!isUnlocked()) return;
    writeJson(STORAGE_PAYOUTS, {});
    addLog("RESET", "Payout Log Reset", "ID: " + getPlayerId());
    refreshLogsOnly();
    setMsg("Payout Log Reset ပြီးပါပြီ");
  };
  window.yd245AdminDeleteLog = function (id) {
    if (!isUnlocked()) return;
    writeJson(STORAGE_LOGS, readJson(STORAGE_LOGS, []).filter(function (x) { return x.id !== id; }));
    refreshLogsOnly();
    setMsg("မှတ်တမ်းတစ်ခု ဖျက်ပြီးပါပြီ");
  };
  window.yd245AdminClearLogs = function () {
    if (!isUnlocked()) return;
    writeJson(STORAGE_LOGS, []);
    refreshLogsOnly();
    setMsg("မှတ်တမ်းအားလုံး ရှင်းပြီးပါပြီ");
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
      if (isNaN(num)) return;
      if (lastSeenBalance !== null && num < lastSeenBalance) {
        window.yd245RecordBet(lastSeenBalance - num, getPlayerId());
      }
      syncAllBalances(num);
    };
  })();

  document.addEventListener("click", function (e) {
    if (e.target.closest('[data-action="open-admin"]')) {
      e.preventDefault();
      e.stopPropagation();
      window.yd245OpenAdmin();
    }
  }, true);

  setInterval(function () {
    syncAdminVisibility();
    pullWalletBalanceFromServer();
    if (state.open && state.turnoverOpen) pullPlayerServerState(state.searchId || getPlayerId(), false);
  }, 4000);

  if (document.body) {
    syncAdminVisibility();
    pullWalletBalanceFromServer();
  } else {
    document.addEventListener("DOMContentLoaded", function () {
      syncAdminVisibility();
      pullWalletBalanceFromServer();
    });
  }
})();
