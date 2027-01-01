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
    return String(raw || "").replace(/\D/g, "") || "11552420";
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

  function pushPlayerServerEvent(eventType, payload) {
    var snap = readGlobalJson(STORAGE_PLAYER_SERVER, { players: {}, events: [] });
    if (!snap.players) snap.players = {};
    if (!snap.events) snap.events = [];

    var uid = String((payload && payload.userId) || getPlayerId()).replace(/\D/g, "") || "11552420";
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

  function getSavedDepositAmount(uid) {
    var id = String(uid || getPlayerId()).replace(/\D/g, "") || "11552420";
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

  function syncDepositEverywhere(addAmount) {
    var addAmt = Math.max(0, Number(addAmount || 0));
    if (!isFinite(addAmt) || addAmt <= 0) return 0;

    var day = todayIso();
    var pid = getPlayerId();
    var prevTotal = getSavedDepositAmount(pid);
    var nextTotal = prevTotal + addAmt;
    var formattedNum = fmtPlain(nextTotal);

    var map = readJson(STORAGE_DEPOSITS, {});
    map[day] = Number(map[day] || 0) + addAmt;
    writeJson(STORAGE_DEPOSITS, map);
    try {
      var rawBase = JSON.parse(localStorage.getItem(STORAGE_DEPOSITS) || "{}");
      rawBase[day] = Number(rawBase[day] || 0) + addAmt;
      localStorage.setItem(STORAGE_DEPOSITS, JSON.stringify(rawBase));
    } catch (_) {}

    for (var i = 0; i < DEP_KEYS.length; i++) {
      var k = DEP_KEYS[i];
      try {
        var curRaw = localStorage.getItem(k);
        if (k.indexOf("total") !== -1 || k.indexOf("Total") !== -1 || k.indexOf("daily_deposit") !== -1) {
          localStorage.setItem(k, String(nextTotal));
          localStorage.setItem(k + "_" + pid, String(nextTotal));
        } else {
          var arr = curRaw ? JSON.parse(curRaw) : [];
          if (Array.isArray(arr)) {
            var item = {
              id: "adm_dep_" + Date.now(),
              userId: pid,
              amount: addAmt,
              date: day,
              time: nowStamp(),
              status: "approved"
            };
            arr.unshift(item);
            localStorage.setItem(k, JSON.stringify(arr.slice(0, 50)));
            localStorage.setItem(k + "_" + pid, JSON.stringify(arr.slice(0, 50)));
          }
        }
      } catch (_) {}
    }

    try {
      localStorage.setItem("yd245_total_deposit_v1", String(nextTotal));
      localStorage.setItem("yd245_total_deposit_v1_" + pid, String(nextTotal));
    } catch (_) {}

    var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null, false);
    var n;
    while ((n = walker.nextNode())) {
      var txt = (n.nodeValue || "").trim();
      if (/^သွင်းငွေ\s*[\d,]+(\.\d+)?$/.test(txt)) {
        n.nodeValue = "သွင်းငွေ " + formattedNum;
      }
    }

    applySavedDepositUi();
    pushPlayerServerEvent("deposit", { userId: pid, amount: addAmt, totalDeposit: nextTotal, date: day, note: "Admin Deposit" });

    try {
      document.dispatchEvent(
        new CustomEvent("yd245:deposit-approved", {
          detail: { userId: pid, amount: addAmt, totalDeposit: nextTotal, date: day }
        })
      );
    } catch (_) {}

    try {
      window.dispatchEvent(
        new CustomEvent("yd245:deposit-updated", {
          detail: { userId: pid, amount: addAmt, totalDeposit: nextTotal, date: day }
        })
      );
    } catch (_) {}

    if (typeof window.yd245RefreshBonusUI === "function") {
      try { window.yd245RefreshBonusUI(); } catch (_) {}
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
    var nodes = document.querySelectorAll("div, span, button");
    for (var j = 0; j < nodes.length; j++) {
      var nd = nodes[j];
      if (nd.children.length === 0 && /လက်ကျန်ငွေ:\s*K/i.test((nd.textContent || "").trim())) {
        var ln = parseAmt(nd.textContent);
        if (!isNaN(ln) && ln > 0) return ln;
      }
    }
    if (typeof window.yd245GetBalance === "function") {
      try {
        var gb = Number(window.yd245GetBalance() || 0);
        if (isFinite(gb) && gb > 0) return gb;
      } catch (_) {}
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

  function creditBalance(amount) {
    var amt = Number(amount || 0);
    if (!isFinite(amt) || amt === 0) return;
    var next = Math.max(0, readCurrentBalance() + amt);
    syncAllBalances(next);
    pushPlayerServerEvent("balance_credit", { userId: getPlayerId(), amount: amt, balance: next });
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
    var uid = String(userId || getPlayerId()).replace(/\D/g, "") || "11552420";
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
    var uid = String(userId || getPlayerId()).replace(/\D/g, "") || "11552420";
    var map = getTurnoverMap();
    var rec = map[uid] || {
      userId: uid,
      requiredBet: 0,
      remainingBet: 0,
      deposits: [],
      bonuses: [],
      bets: []
    };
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
    if (!isFinite(amt) && !isFinite(req)) return;
    var uid = String(userId || getPlayerId()).replace(/\D/g, "") || "11552420";
    var map = getTurnoverMap();
    var rec = map[uid] || {
      userId: uid,
      requiredBet: 0,
      remainingBet: 0,
      deposits: [],
      bonuses: [],
      bets: []
    };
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
    var uid = String(userId || getPlayerId()).replace(/\D/g, "") || "11552420";
    var map = getTurnoverMap();
    var rec = map[uid] || {
      userId: uid,
      requiredBet: 0,
      remainingBet: 0,
      deposits: [],
      bonuses: [],
      bets: []
    };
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

    var uid = String(userId || getPlayerId()).replace(/\D/g, "") || "11552420";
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

  window.yd245RecordBet = function (betAmount, userId) {
    var bet = Number(betAmount || 0);
    if (!isFinite(bet) || bet <= 0) return;
    var uid = String(userId || getPlayerId()).replace(/\D/g, "") || "11552420";
    var map = getTurnoverMap();
    var rec = map[uid] || {
      userId: uid,
      requiredBet: 0,
      remainingBet: 0,
      deposits: [],
      bonuses: [],
      bets: []
    };
    var prevRem = Number(rec.remainingBet || 0);
    var nextRem = Math.max(0, prevRem - bet);
    rec.remainingBet = nextRem;
    rec.bets.unshift({
      id: "bet_" + Date.now() + "_" + Math.floor(Math.random() * 999),
      amount: bet,
      remainingAfter: nextRem,
      time: nowStamp()
    });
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
      ".yd245-adm-btn{width:100%;border:none;border-radius:10px;padding:10px 12px;font-size:12.5px;font-weight:900;cursor:pointer;background:#16a34a;color:#fff;}" +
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

    var balBox = null;
    var nodes = document.querySelectorAll("div, span, button");
    for (var i = 0; i < nodes.length; i++) {
      if (nodes[i].children.length === 0 && /လက်ကျန်ငွေ:\s*K/i.test((nodes[i].textContent || "").trim())) {
        balBox = nodes[i].parentElement || nodes[i];
        break;
      }
    }

    if (balBox && balBox.parentElement) {
      btn.style.cssText =
        "background:#eab308;color:#0f172a;border:none;border-radius:10px;" +
        "padding:7px 14px;font-size:12.5px;font-weight:900;cursor:pointer;" +
        "margin:6px 0 8px auto;display:block;position:relative;z-index:50;";
      if (btn.nextSibling !== balBox.nextSibling) {
        balBox.insertAdjacentElement("afterend", btn);
      }
    } else {
      btn.style.cssText =
        "background:#eab308;color:#0f172a;border:none;border-radius:10px;" +
        "padding:8px 14px;font-size:12.5px;font-weight:900;cursor:pointer;" +
        "position:fixed;right:12px;bottom:78px;z-index:2147483640;" +
        "box-shadow:0 4px 14px rgba(0,0,0,.45);display:block;";
    }
  }

  var state = {
    open: false,
    turnoverOpen: false,
    searchId: "",
    msg: "",
    tMsg: ""
  };

  function setMsg(m) {
    state.msg = m;
    renderAdmin();
  }

  function setTMsg(m) {
    state.tMsg = m;
    renderAdmin();
  }

  function renderLogsHtml(logs) {
    if (!logs || !logs.length) {
      return '<div style="font-size:12px;color:#9ca3af;padding:6px 0;">မှတ်တမ်း မရှိသေးပါ။</div>';
    }
    return logs
      .map(function (item) {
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
      })
      .join("");
  }

  function renderInlineTurnoverHtml() {
    if (!state.turnoverOpen) return "";

    var queryId = (state.searchId || getPlayerId()).replace(/\D/g, "") || getPlayerId();
    var map = getTurnoverMap();
    var rec = map[queryId] || {
      userId: queryId,
      requiredBet: 0,
      remainingBet: 0,
      deposits: [],
      bonuses: [],
      bets: []
    };

    var rem = Number(rec.remainingBet || 0);
    var req = Number(rec.requiredBet || 0);
    var isCleared = rem <= 0;

    var depTotal = (rec.deposits || []).reduce(function (s, x) { return s + Number(x.amount || 0); }, 0);
    var bonTotal = (rec.bonuses || []).reduce(function (s, x) { return s + Number(x.amount || 0); }, 0);
    var betTotal = (rec.bets || []).reduce(function (s, x) { return s + Number(x.amount || 0); }, 0);

    var psSnap = readGlobalJson(STORAGE_PLAYER_SERVER, { players: {} });
    var psInfo = (psSnap.players && psSnap.players[queryId]) || null;
    var serverBase = getServerBase();

    var combinedRows = [];
    (rec.deposits || []).forEach(function (d) {
      combinedRows.push({ kind: "ငွေသွင်း", tagClass: "ok", title: esc(d.note || "ငွေသွင်း"), amt: fmtAmt(d.amount), time: d.time || "" });
    });
    (rec.bonuses || []).forEach(function (b) {
      combinedRows.push({
        kind: "ဘောနပ်",
        tagClass: "wait",
        title: esc(b.title || "ဘောနပ်") + (b.requiredBet ? " (ထိုးကြေး +" + fmtAmt(b.requiredBet) + ")" : ""),
        amt: fmtAmt(b.amount),
        time: b.time || ""
      });
    });
    (rec.bets || []).forEach(function (bt) {
      combinedRows.push({
        kind: "ထိုးကြေး",
        tagClass: "",
        title: "လောင်းကြေး -" + fmtAmt(bt.amount) + " (ကျန်: " + fmtAmt(bt.remainingAfter) + ")",
        amt: "-" + fmtAmt(bt.amount),
        time: bt.time || ""
      });
    });
    combinedRows.sort(function (a, b) { return String(b.time).localeCompare(String(a.time)); });

    var rowsHtml = combinedRows.length
      ? combinedRows.map(function (r) {
          return (
            '<div class="yd245-log-item">' +
            '  <div class="yd245-log-top">' +
            '    <span class="yd245-log-tag ' + r.tagClass + '">' + r.kind + "</span>" +
            '    <span class="yd245-log-time">' + esc(r.time) + "</span>" +
            "  </div>" +
            '  <div class="yd245-log-title">' + r.title + "</div>" +
            '  <div class="yd245-log-detail">ပမာဏ: ' + esc(r.amt) + "</div>" +
            "</div>"
          );
        }).join("")
      : '<div style="font-size:12px;color:#9ca3af;padding:6px 0;">ဒီ ID အတွက် ငွေသွင်း / ဘောနပ် / ထိုးကြေး မှတ်တမ်း မရှိသေးပါ။</div>';

    return (
      '<div id="yd245InlineTurnoverPanel" class="yd245-turn-box">' +
      '  <div class="yd245-adm-row">' +
      '    <input id="yd245SearchIdInp" type="text" class="yd245-adm-inp" value="' + esc(queryId) + '" placeholder="Player ID ရှာရန်">' +
      '    <button type="button" class="yd245-adm-btn indigo" onclick="yd245SearchTurnoverId()">ရှာမည်</button>' +
      "  </div>" +
      '  <div class="yd245-adm-row">' +
      '    <input id="yd245SetReqBetInp" type="number" class="yd245-adm-inp" placeholder="ထိုးကြေးသတ်မှတ် (ဥပမာ 5000)">' +
      '    <button type="button" class="yd245-adm-btn warn" onclick="yd245SaveTurnoverTarget()">သတ်မှတ်မည်</button>' +
      "  </div>" +
      '  <div class="yd245-adm-msg">' + esc(state.tMsg) + "</div>" +
      '  <div class="yd245-kpi-grid">' +
      '    <div class="yd245-kpi"><div class="yd245-kpi-lbl">လက်ကျန်ထိုးကြေး</div><div class="yd245-kpi-val">' + (isCleared ? "0.00 (ပြီးပြီ)" : fmtAmt(rem)) + "</div></div>" +
      '    <div class="yd245-kpi"><div class="yd245-kpi-lbl">သတ်မှတ်ထိုးကြေး</div><div class="yd245-kpi-val">' + fmtAmt(req) + "</div></div>" +
      '    <div class="yd245-kpi"><div class="yd245-kpi-lbl">စုစုပေါင်း ငွေသွင်း</div><div class="yd245-kpi-val">' + fmtAmt(depTotal) + "</div></div>" +
      '    <div class="yd245-kpi"><div class="yd245-kpi-lbl">စုစုပေါင်း ဘောနပ်</div><div class="yd245-kpi-val">' + fmtAmt(bonTotal) + "</div></div>" +
      "  </div>" +
      '  <div style="font-size:11.5px;color:#93c5fd;margin-bottom:6px;">Player Server Sync: ' +
      (serverBase ? "Railway Connected (" + esc(serverBase) + ")" : "Local Bridge Only") +
      (psInfo ? " | LastBet " + fmtAmt(psInfo.lastBet) : "") +
      "</div>" +
      '  <div style="font-size:12px;color:#fde68a;margin-bottom:6px;">ငွေသွင်း / ဘောနပ် / ထိုးကြေး (စုစုပေါင်း လောင်းပြီး: ' + fmtAmt(betTotal) + ")</div>" +
      '  <div class="yd245-log-list">' + rowsHtml + "</div>" +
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
        '  <div class="yd245-adm-head"><strong>pw က မင်းမွေးနေ့ (ID: ' + esc(getPlayerId()) + ')</strong><button type="button" class="yd245-adm-btn danger" style="width:auto;padding:6px 12px;" onclick="yd245CloseAdmin()">ပိတ်မည်</button></div>' +
        '  <div class="yd245-adm-sec">' +
        '    <h4>pw က မင်းမွေးနေ့</h4>' +
        '    <input id="yd245AdminPinInp" type="password" class="yd245-adm-inp" placeholder="PW ထည့်ပါ" style="margin-bottom:10px;">' +
        '    <button type="button" class="yd245-adm-btn warn" onclick="yd245UnlockAdmin()">Unlock</button>' +
        '    <div class="yd245-adm-msg">' + esc(state.msg) + "</div>" +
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
      "    <h4>လက်ကျန်ငွေ ချိန်ညှိရန် (ကိုယ့်အကောင့်)</h4>" +
      '    <div class="yd245-adm-row"><input id="yd245BalAmt" type="number" class="yd245-adm-inp" placeholder="ပမာဏ (ဥပမာ 5000)"><button type="button" class="yd245-adm-btn" onclick="yd245AdminAddBal()">ငွေထည့်မည်</button></div>' +
      "  </div>" +
      '  <div class="yd245-adm-sec">' +
      "    <h4>ဒီနေ့ Deposit မှတ်ရန် (Check-in အတွက်)</h4>" +
      '    <div class="yd245-adm-row"><input id="yd245DepAmt" type="number" class="yd245-adm-inp" placeholder="Deposit (ဥပမာ 50000)"><button type="button" class="yd245-adm-btn warn" onclick="yd245AdminSetDep()">သိမ်းမည်</button></div>' +
      "  </div>" +
      '  <div class="yd245-adm-sec">' +
      "    <h4>အေးဂျင့် ဘောနက် ပို့ရန် (စုစုပေါင်း: " + bonuses.length + ")</h4>" +
      '    <div class="yd245-adm-row"><input id="yd245BonusUserId" type="text" class="yd245-adm-inp" placeholder="Player ID"><input id="yd245BonusBet" type="number" class="yd245-adm-inp" placeholder="ထိုးကြေး"></div>' +
      '    <input id="yd245BonusTitle" type="text" class="yd245-adm-inp" placeholder="ခေါင်းစဉ်" style="margin-bottom:8px;">' +
      '    <div class="yd245-adm-row"><input id="yd245BonusAmt" type="number" class="yd245-adm-inp" placeholder="ဘောနက်ပမာဏ"><button type="button" class="yd245-adm-btn" onclick="yd245AdminSendBonus()">ပို့မည်</button></div>' +
      "  </div>" +
      '  <div class="yd245-adm-sec">' +
      "    <h4>လက်အောက်ငယ်သား ထည့်ရန် (စုစုပေါင်း: " + members.length + ")</h4>" +
      '    <div class="yd245-adm-row"><input id="yd245MemId" type="text" class="yd245-adm-inp" placeholder="Member ID"><input id="yd245MemDep" type="number" class="yd245-adm-inp" placeholder="ငွေသွင်း"></div>' +
      '    <div class="yd245-adm-row"><input id="yd245MemBet" type="number" class="yd245-adm-inp" placeholder="လောင်းကြေး"><button type="button" class="yd245-adm-btn warn" onclick="yd245AdminAddMember()">ထည့်မည်</button></div>' +
      "  </div>" +
      '  <div class="yd245-adm-row">' +
      '    <button type="button" class="yd245-adm-btn danger" onclick="yd245AdminLock()">Lock</button>' +
      '    <button type="button" class="yd245-adm-btn danger" onclick="yd245AdminClearPayouts()">Payout Log Reset</button>' +
      "  </div>" +
      '  <div class="yd245-adm-msg">' + esc(state.msg) + "</div>" +
      '  <div class="yd245-adm-sec" id="yd245AdminLogSec">' +
      '    <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:6px;flex-wrap:wrap;">' +
      '      <h4 style="margin:0;">မှတ်တမ်း (' + logs.length + ")</h4>" +
      '      <div style="display:flex;gap:6px;">' +
      '        <button type="button" id="yd245OpenTurnoverBtn" class="yd245-adm-btn indigo" style="width:auto;padding:5px 10px;font-size:11.5px;" onclick="yd245ToggleTurnover()">' + (state.turnoverOpen ? "ပိတ်မည်" : "ထိုးကြေးစစ်ရန်") + "</button>" +
      '        <button type="button" class="yd245-adm-btn muted" style="width:auto;padding:5px 10px;font-size:11.5px;" onclick="yd245AdminClearLogs()">မှတ်တမ်းရှင်းမည်</button>' +
      "      </div>" +
      "    </div>" +
      renderInlineTurnoverHtml() +
      '    <div class="yd245-log-list">' + renderLogsHtml(logs) + "</div>" +
      "  </div>" +
      "</div>";
  }

  function syncAdminVisibility() {
    var show = isAdminAccount();
    if (show) ensureAdminButton();

    var card = document.getElementById("yd245AdminCard");
    var lobbyBtn = document.getElementById("yd245LobbyAdminBtn");
    if (card) card.style.display = show ? "" : "none";
    if (lobbyBtn) lobbyBtn.style.display = show ? "" : "none";
    cleanSingleBalanceBox();
    applySavedDepositUi();
    var curBal = readCurrentBalance();
    if (curBal > 0) syncBalanceDomAllGames(curBal);
  }

  window.yd245OpenAdmin = function () {
    if (!isAdminAccount()) return;
    state.msg = "";
    state.open = true;
    renderAdmin();
  };

  window.yd245CloseAdmin = function () {
    state.open = false;
    state.turnoverOpen = false;
    state.msg = "";
    renderAdmin();
  };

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
    var q = inp ? inp.value.replace(/\D/g, "") : "";
    state.searchId = q || getPlayerId();
    ensurePlayerTurnover(state.searchId);
    state.tMsg = "ID " + state.searchId + " မှတ်တမ်းပြနေပါတယ်";
    renderAdmin();
    pullPlayerServerState(state.searchId, true);
  };

  window.yd245SaveTurnoverTarget = function () {
    var inp = document.getElementById("yd245SetReqBetInp");
    var amt = Number(inp ? inp.value : 0);
    if (!isFinite(amt) || amt < 0) return setTMsg("ထိုးကြေးပမာဏ မှန်ကန်စွာထည့်ပါ");
    var q = state.searchId || getPlayerId();
    setTurnoverTarget(q, amt);
    addLog("TURNOVER", "ထိုးကြေးသတ်မှတ်ခြင်း", "ID: " + q + " | Target: " + fmtAmt(amt));
    state.tMsg = "ID " + q + " အတွက် ထိုးကြေး " + fmtAmt(amt) + " သတ်မှတ်ပြီးပါပြီ";
    renderAdmin();
  };

  window.yd245UnlockAdmin = function () {
    var inp = document.getElementById("yd245AdminPinInp");
    var pin = inp ? inp.value.trim() : "";
    if (pin !== ADMIN_PIN) return setMsg("PW မှားနေပါတယ်");
    try { sessionStorage.setItem(ADMIN_AUTH_KEY, "1"); } catch (_) {}
    setMsg("Unlocked");
  };

  window.yd245AdminLock = function () {
    try { sessionStorage.removeItem(ADMIN_AUTH_KEY); } catch (_) {}
    state.turnoverOpen = false;
    setMsg("Locked");
  };

  window.yd245AdminAddBal = function () {
    if (!isUnlocked()) return;
    var amt = Number((document.getElementById("yd245BalAmt") || {}).value || 0);
    if (!amt) return setMsg("ပမာဏ ထည့်ပါ");
    creditBalance(amt);
    addLog("BALANCE", "လက်ကျန်ငွေ ထည့်ခြင်း", "ID: " + getPlayerId() + " | ပမာဏ: +" + fmtAmt(amt));
    setMsg("လက်ကျန်ငွေ +" + amt + " ထည့်ပြီးပါပြီ");
  };

  window.yd245AdminSetDep = function () {
    if (!isUnlocked()) return;
    var amt = Number((document.getElementById("yd245DepAmt") || {}).value || 0);
    if (!isFinite(amt) || amt <= 0) return setMsg("Deposit ပမာဏ ထည့်ပါ");
    var nextTotal = syncDepositEverywhere(amt);
    creditBalance(amt);
    addTurnoverDeposit(getPlayerId(), amt, "Admin Deposit");
    addLog("DEPOSIT", "ဒီနေ့ Deposit မှတ်ခြင်း", "ID: " + getPlayerId() + " | +" + fmtAmt(amt) + " | စုစုပေါင်း: " + fmtAmt(nextTotal));
    setMsg("Deposit +" + amt + " သိမ်းပြီးပါပြီ (စုစုပေါင်း: " + fmtPlain(nextTotal) + ")");
  };

  window.yd245AdminSendBonus = function () {
    if (!isUnlocked()) return;
    var userId = ((document.getElementById("yd245BonusUserId") || {}).value || getPlayerId()).trim();
    var bet = Number((document.getElementById("yd245BonusBet") || {}).value || 0);
    var title = ((document.getElementById("yd245BonusTitle") || {}).value || "Admin ဘောနက်").trim();
    var amt = Number((document.getElementById("yd245BonusAmt") || {}).value || 0);
    if (!userId) return setMsg("ID ထည့်ပါ");
    if (!amt) return setMsg("ဘောနက်ပမာဏ ထည့်ပါ");
    var list = readJson(STORAGE_BONUSES, []);
    list.unshift({
      id: "adm_" + Date.now(),
      userId: userId,
      bet: bet,
      title: title,
      amount: amt,
      status: "pending",
      time: nowStamp()
    });
    writeJson(STORAGE_BONUSES, list);
    addTurnoverBonus(userId, amt, title, bet);
    addLog(
      "BONUS",
      title,
      "ID: " + userId + " | ထိုးကြေး: " + fmtAmt(bet) + " | ဘောနက်: " + fmtAmt(amt)
    );
    setMsg("ID " + userId + " အတွက် ဘောနက် ပို့ပြီးပါပြီ");
  };

  window.yd245AdminAddMember = function () {
    if (!isUnlocked()) return;
    var id = ((document.getElementById("yd245MemId") || {}).value || "").trim();
    var dep = Number((document.getElementById("yd245MemDep") || {}).value || 0);
    var bet = Number((document.getElementById("yd245MemBet") || {}).value || 0);
    if (!id) return setMsg("Member ID ထည့်ပါ");
    var commission = Math.round(bet * 0.006 * 1000) / 1000;
    var list = readJson(STORAGE_MEMBERS, []);
    list.unshift({
      id: id,
      deposit: dep,
      bet: bet,
      commission: commission,
      firstDeposit: dep > 0,
      date: todayIso()
    });
    writeJson(STORAGE_MEMBERS, list);
    if (dep > 0) {
      addTurnoverDeposit(id, dep, "Member ငွေသွင်း");
      if (id.replace(/\D/g, "") === getPlayerId()) {
        creditBalance(dep);
      }
    }
    if (bet > 0) addTurnoverBonus(id, 0, "Member ထိုးကြေး", bet);
    addLog(
      "MEMBER",
      "လက်အောက်ငယ်သား ထည့်ခြင်း",
      "ID: " + id + " | ငွေသွင်း: " + fmtAmt(dep) + " | လောင်းကြေး: " + fmtAmt(bet) + " | ကော်မရှင်: " + fmtAmt(commission)
    );
    setMsg("Member " + id + " ထည့်ပြီးပါပြီ");
  };

  window.yd245AdminClearPayouts = function () {
    if (!isUnlocked()) return;
    writeJson(STORAGE_PAYOUTS, {});
    addLog("RESET", "Payout Log Reset", "ID: " + getPlayerId() + " | Payout log ရှင်းလင်းပြီး");
    setMsg("Payout Log Reset ပြီးပါပြီ");
  };

  window.yd245AdminDeleteLog = function (id) {
    if (!isUnlocked()) return;
    var logs = readJson(STORAGE_LOGS, []).filter(function (x) {
      return x.id !== id;
    });
    writeJson(STORAGE_LOGS, logs);
    setMsg("မှတ်တမ်းတစ်ခု ဖျက်ပြီးပါပြီ");
  };

  window.yd245AdminClearLogs = function () {
    if (!isUnlocked()) return;
    writeJson(STORAGE_LOGS, []);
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
        var diff = lastSeenBalance - num;
        window.yd245RecordBet(diff, getPlayerId());
      }
      syncAllBalances(num);
    };

    window.addEventListener("yd245:bet-placed", function (ev) {
      var d = ev && ev.detail ? ev.detail : {};
      var amt = Number(d.amount || d.bet || 0);
      var uid = String(d.userId || d.uid || getPlayerId()).replace(/\D/g, "");
      if (amt > 0) window.yd245RecordBet(amt, uid);
    });

    window.addEventListener("yd245:balance-sync", function (ev) {
      var d = ev && ev.detail ? ev.detail : {};
      var num = parseAmt(d.balance);
      if (!isNaN(num)) syncAllBalances(num);
    });

    window.addEventListener("storage", function (ev) {
      if (!ev || !ev.key) return;
      if (ev.key === STORAGE_TURNOVER && state.open && state.turnoverOpen) {
        renderAdmin();
        return;
      }
      var baseKey = String(ev.key).replace(/_\d+$/, "");
      if (watching[ev.key] || watching[baseKey]) {
        var num = parseAmt(ev.newValue);
        if (!isNaN(num)) syncBalanceDomAllGames(num);
      }
    });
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
    if (state.open && state.turnoverOpen) {
      pullPlayerServerState(state.searchId || getPlayerId(), false);
    }
  }, 1000);

  if (document.body) syncAdminVisibility();
  else document.addEventListener("DOMContentLoaded", syncAdminVisibility);
})();
