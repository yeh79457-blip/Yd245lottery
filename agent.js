(function () {
  "use strict";

  var BASE_GAME_URL = "https://yeh79457-blip.github.io/Yd245lottery/";
  var DEFAULT_SERVER_BASE = "https://yd245lottery.onrender.com";

  var STORAGE_KEY = "yd245_agent_members_v1";
  var BONUS_STORAGE_KEY = "yd245_agent_bonuses_v1";
  var PAYOUT_LOG_KEY = "yd245_agent_midnight_payouts_v1";
  var INVITE_CLAIMS_KEY = "yd245_invite_reward_claims_v1";
  var CHECKIN_STATE_KEY = "yd245_daily_checkin_v1";
  var GIFT_CLAIMS_KEY = "yd245_gift_code_claims_v1";
  var MY_DEPOSITS_KEY = "yd245_my_daily_deposits_v1";
  var COMMISSION_RATE = 0.006;
  var DAILY_CHECKIN_MIN_DEPOSIT = 5000;

  var CHECKIN_REWARDS = [
    { day: 1, amount: 100 },
    { day: 2, amount: 200 },
    { day: 3, amount: 400 },
    { day: 4, amount: 600 },
    { day: 5, amount: 1000 },
    { day: 6, amount: 2000 },
    { day: 7, amount: 4000 }
  ];

  var GIFT_CODES = {
    YD245GIFT: { amount: 500, label: "မင်္ဂလာဘောနပ်" },
    YD245VIP: { amount: 1000, label: "VIP လက်ဆောင်ကုဒ်" },
    LUCKY777: { amount: 300, label: "ကံစမ်းမဲကုဒ်" }
  };

  var INVITE_TIERS = [
    { tier: 1, invites: 1, minDeposit: 5000, reward: 1000 },
    { tier: 2, invites: 2, minDeposit: 5000, reward: 1500 },
    { tier: 3, invites: 3, minDeposit: 10000, reward: 2000 },
    { tier: 4, invites: 4, minDeposit: 15000, reward: 4000 },
    { tier: 5, invites: 5, minDeposit: 20000, reward: 6500 },
    { tier: 6, invites: 10, minDeposit: 20000, reward: 10000 },
    { tier: 7, invites: 15, minDeposit: 20000, reward: 15000 },
    { tier: 8, invites: 20, minDeposit: 30000, reward: 20000 },
    { tier: 9, invites: 30, minDeposit: 30000, reward: 30000 },
    { tier: 10, invites: 40, minDeposit: 30000, reward: 40000 },
    { tier: 11, invites: 50, minDeposit: 40000, reward: 55000 },
    { tier: 12, invites: 70, minDeposit: 40000, reward: 75000 },
    { tier: 13, invites: 100, minDeposit: 50000, reward: 110000 },
    { tier: 14, invites: 130, minDeposit: 50000, reward: 145000 },
    { tier: 15, invites: 160, minDeposit: 50000, reward: 180000 },
    { tier: 16, invites: 200, minDeposit: 60000, reward: 230000 },
    { tier: 17, invites: 250, minDeposit: 60000, reward: 290000 },
    { tier: 18, invites: 300, minDeposit: 60000, reward: 350000 },
    { tier: 19, invites: 400, minDeposit: 80000, reward: 480000 },
    { tier: 20, invites: 500, minDeposit: 80000, reward: 600000 },
    { tier: 21, invites: 650, minDeposit: 80000, reward: 780000 },
    { tier: 22, invites: 800, minDeposit: 100000, reward: 980000 },
    { tier: 23, invites: 1000, minDeposit: 100000, reward: 1250000 },
    { tier: 24, invites: 1250, minDeposit: 100000, reward: 1550000 },
    { tier: 25, invites: 1500, minDeposit: 120000, reward: 1900000 },
    { tier: 26, invites: 1800, minDeposit: 120000, reward: 2300000 },
    { tier: 27, invites: 2200, minDeposit: 120000, reward: 2800000 },
    { tier: 28, invites: 2600, minDeposit: 150000, reward: 3400000 },
    { tier: 29, invites: 3000, minDeposit: 150000, reward: 4000000 },
    { tier: 30, invites: 3500, minDeposit: 150000, reward: 4700000 },
    { tier: 31, invites: 4000, minDeposit: 150000, reward: 5500000 },
    { tier: 32, invites: 4800, minDeposit: 180000, reward: 6600000 },
    { tier: 33, invites: 5600, minDeposit: 180000, reward: 7800000 },
    { tier: 34, invites: 6500, minDeposit: 180000, reward: 9200000 },
    { tier: 35, invites: 7500, minDeposit: 200000, reward: 10800000 },
    { tier: 36, invites: 8500, minDeposit: 200000, reward: 12200000 },
    { tier: 37, invites: 9200, minDeposit: 200000, reward: 13500000 },
    { tier: 38, invites: 10000, minDeposit: 200000, reward: 14500000 },
    { tier: 39, invites: 15000, minDeposit: 200000, reward: 15000000 },
    { tier: 40, invites: 20000, minDeposit: 200000, reward: 31320000 }
  ];

  function pad2(n) {
    return n < 10 ? "0" + n : String(n);
  }

  function formatDotMdy(d) {
    return d.getMonth() + 1 + "." + d.getDate() + "." + d.getFullYear();
  }

  function formatIsoYmd(d) {
    return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate());
  }

  function formatNowStamp() {
    var d = new Date();
    return (
      d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate()) +
      " " + pad2(d.getHours()) + ":" + pad2(d.getMinutes()) + ":" + pad2(d.getSeconds())
    );
  }

  function formatKyat(num) {
    var n = Number(num || 0);
    if (!isFinite(n)) n = 0;
    var parts = n.toFixed(2).split(".");
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    return "K" + parts[0] + "." + parts[1];
  }

  function formatCommNum(val) {
    var num = Number(val || 0);
    if (!isFinite(num) || num <= 0) return 0;
    return Math.round(num * 1000) / 1000;
  }

  function getTodayDateObj() {
    var now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }

  function getYesterdayIso() {
    var t = getTodayDateObj();
    return formatIsoYmd(new Date(t.getFullYear(), t.getMonth(), t.getDate() - 1));
  }

  function getPastDatesList(daysBack) {
    var limit = daysBack || 30;
    var todayObj = getTodayDateObj();
    var list = [];
    for (var i = 1; i <= limit; i++) {
      var dt = new Date(todayObj.getFullYear(), todayObj.getMonth(), todayObj.getDate() - i);
      list.push({
        iso: formatIsoYmd(dt),
        dot: formatDotMdy(dt)
      });
    }
    return list;
  }

  function getCurrentPlayerId() {
    var raw = "";
    try {
      var s = JSON.parse(localStorage.getItem("yd245_active_session_v1") || "null");
      if (s && (s.uid || s.userId || s.id)) raw = String(s.uid || s.userId || s.id);
    } catch (e) {}
    if (!raw) {
      try {
        var p = JSON.parse(localStorage.getItem("yd245_acc_profile_v1") || "null");
        if (p && p.userId) raw = String(p.userId);
      } catch (e) {}
    }
    if (!raw) {
      var el = document.getElementById("displayId") || document.getElementById("meModalId");
      if (el && el.textContent) raw = el.textContent.replace(/ID:\s*/i, "");
    }
    var digits = String(raw || "").replace(/\D/g, "");
    return digits || "11552420";
  }

  function getServerBase() {
    var base = String(window.YD245_SERVER_BASE || "").replace(/\/+$/, "");
    if (base) return base;
    var evUrl = String(window.YD245_SERVER_URL || "");
    if (evUrl.indexOf("/api/events") !== -1) return evUrl.replace(/\/api\/events.*$/, "");
    return DEFAULT_SERVER_BASE;
  }

  function getAgentStorageKey(baseKey) {
    return baseKey + "_" + getCurrentPlayerId();
  }

  function getInviteCode() {
    return "yd245lottery" + getCurrentPlayerId();
  }

  function getInviteLink() {
    return BASE_GAME_URL + "#/register?invitationCode=" + encodeURIComponent(getInviteCode());
  }

  function loadJson(key, fallback) {
    try {
      var raw = localStorage.getItem(getAgentStorageKey(key));
      if (raw === null) return fallback;
      var data = JSON.parse(raw);
      return data !== null && data !== undefined ? data : fallback;
    } catch (e) {}
    return fallback;
  }

  function saveJson(key, val) {
    try {
      localStorage.setItem(getAgentStorageKey(key), JSON.stringify(val));
    } catch (e) {}
  }

  function normalizeMember(item, fallbackDate) {
    if (!item || typeof item !== "object") return null;
    var id = String(item.id || item.uid || item.userId || item.memberId || "").trim();
    if (!id) return null;
    var invStr = String(item.inviteCode || item.invitationCode || "");
    var joinType = item.joinType === "link" || invStr.indexOf("http") === 0 ? "link" : "code";
    var dep = Number(item.deposit != null ? item.deposit : (item.depositAmount != null ? item.depositAmount : 0)) || 0;
    var bet = Number(item.bet != null ? item.bet : (item.betAmount != null ? item.betAmount : 0)) || 0;
    var comm = Number(item.commission != null ? item.commission : (item.commissionAmount != null ? item.commissionAmount : 0)) || 0;
    return {
      id: id,
      phone: String(item.phone || item.mobile || ""),
      name: String(item.name || item.nickname || ""),
      inviteCode: invStr,
      joinType: joinType,
      deposit: dep,
      bet: bet,
      commission: comm,
      firstDeposit: Boolean(item.firstDeposit || dep > 0),
      joinedAt: String(item.joinedAt || item.createdAt || formatNowStamp()),
      date: String(item.date || fallbackDate || formatIsoYmd(getTodayDateObj()))
    };
  }

  function loadMembers() {
    var uid = getCurrentPlayerId();
    var todayIso = formatIsoYmd(getTodayDateObj());
    var map = {};

    function addList(list) {
      if (!Array.isArray(list)) return;
      list.forEach(function (rawItem) {
        var norm = normalizeMember(rawItem, todayIso);
        if (!norm) return;
        var prev = map[norm.id];
        if (!prev) {
          map[norm.id] = norm;
        } else {
          map[norm.id] = {
            id: norm.id,
            phone: norm.phone || prev.phone,
            name: norm.name || prev.name,
            inviteCode: norm.inviteCode || prev.inviteCode,
            joinType: norm.joinType || prev.joinType,
            deposit: Math.max(prev.deposit, norm.deposit),
            bet: Math.max(prev.bet, norm.bet),
            commission: Math.max(prev.commission, norm.commission),
            firstDeposit: Boolean(prev.firstDeposit || norm.firstDeposit),
            joinedAt: prev.joinedAt || norm.joinedAt,
            date: prev.date || norm.date
          };
        }
      });
    }

    addList(loadJson(STORAGE_KEY, []));

    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (!k || k.indexOf(STORAGE_KEY) !== 0) continue;
        var raw = localStorage.getItem(k);
        if (!raw) continue;
        var parsed = JSON.parse(raw);
        if (!Array.isArray(parsed)) continue;
        if (k === STORAGE_KEY) {
          addList(parsed.filter(function (item) {
            if (!item) return false;
            var invDigits = String(item.inviteCode || "").replace(/\D/g, "");
            return !item.agentId || String(item.agentId) === uid || invDigits === uid;
          }));
        } else if (k === STORAGE_KEY + "_" + uid) {
          addList(parsed);
        }
      }
    } catch (e) {}

    return Object.keys(map).map(function (key) { return map[key]; });
  }

  function saveMembers(list) {
    saveJson(STORAGE_KEY, list);
  }

  function extractMembersArray(data) {
    if (!data) return [];
    if (Array.isArray(data)) return data;
    if (Array.isArray(data.members)) return data.members;
    if (Array.isArray(data.referrals)) return data.referrals;
    if (Array.isArray(data.items)) return data.items;
    if (data.data && Array.isArray(data.data.members)) return data.data.members;
    if (Array.isArray(data.data)) return data.data;
    return [];
  }

  var state = {
    open: false,
    view: "main",
    members: [],
    bonuses: [],
    inviteClaims: {},
    checkin: { streakCount: 0, lastClaimDate: "", totalCollected: 0, claimedDays: [] },
    giftClaims: [],
    selectedDateIso: formatIsoYmd(getTodayDateObj()),
    pickerOpen: false,
    tempDateIso: "",
    lastKnownTodayIso: formatIsoYmd(getTodayDateObj()),
    searchId: "",
    toastMsg: "",
    syncInfo: ""
  };

  function updateSyncBanner() {
    var el = document.getElementById("yd245SyncBanner");
    if (el) el.textContent = state.syncInfo || "";
  }

  function syncMembersFromServer() {
    var base = getServerBase();
    var uid = getCurrentPlayerId();
    if (!base || !uid || typeof fetch !== "function") return;
    state.syncInfo = "Server စစ်နေသည်...";
    updateSyncBanner();

    fetch(base + "/api/invites/members?agentId=" + encodeURIComponent(uid))
      .then(function (r) {
        if (!r.ok) throw new Error("HTTP " + r.status);
        return r.json();
      })
      .then(function (data) {
        var serverList = extractMembersArray(data);
        state.syncInfo = "Server: " + serverList.length + " ဦး (ID: " + uid + ")";
        updateSyncBanner();
        if (!serverList.length) return;

        var todayIso = formatIsoYmd(getTodayDateObj());
        var map = {};
        loadMembers().forEach(function (m) {
          if (m && m.id) map[String(m.id)] = m;
        });

        serverList.forEach(function (sm) {
          var norm = normalizeMember(sm, todayIso);
          if (!norm) return;
          var prev = map[norm.id];
          if (!prev) {
            map[norm.id] = norm;
          } else {
            map[norm.id] = {
              id: norm.id,
              phone: norm.phone || prev.phone,
              name: norm.name || prev.name,
              inviteCode: norm.inviteCode || prev.inviteCode,
              joinType: norm.joinType || prev.joinType,
              deposit: Math.max(prev.deposit, norm.deposit),
              bet: Math.max(prev.bet, norm.bet),
              commission: Math.max(prev.commission, norm.commission),
              firstDeposit: Boolean(prev.firstDeposit || norm.firstDeposit),
              joinedAt: prev.joinedAt || norm.joinedAt,
              date: prev.date || norm.date
            };
          }
        });

        var finalList = Object.keys(map).map(function (k) { return map[k]; });
        saveMembers(finalList);
        state.members = finalList;
        if (state.open && state.view === "main") updateMainDynamicSections();
      })
      .catch(function (err) {
        state.syncInfo = "Server sync error: " + (err && err.message ? err.message : "offline");
        updateSyncBanner();
      });
  }

  function loadBonuses() { var d = loadJson(BONUS_STORAGE_KEY, []); return Array.isArray(d) ? d : []; }
  function loadPayoutLog() { var d = loadJson(PAYOUT_LOG_KEY, {}); return d && typeof d === "object" ? d : {}; }
  function savePayoutLog(obj) { saveJson(PAYOUT_LOG_KEY, obj); }
  function loadInviteClaims() { var d = loadJson(INVITE_CLAIMS_KEY, {}); return d && typeof d === "object" ? d : {}; }
  function saveInviteClaims(obj) { saveJson(INVITE_CLAIMS_KEY, obj); }
  function loadMyDeposits() { var d = loadJson(MY_DEPOSITS_KEY, {}); return d && typeof d === "object" ? d : {}; }
  function saveMyDeposits(obj) { saveJson(MY_DEPOSITS_KEY, obj); }
  function getMyDepositForDate(iso) { return Number(loadMyDeposits()[iso] || 0); }

  function recordMyDailyDeposit(amount, dateIso) {
    var amt = Number(amount || 0);
    if (!isFinite(amt) || amt <= 0) return;
    var iso = dateIso || formatIsoYmd(getTodayDateObj());
    var map = loadMyDeposits();
    map[iso] = Number(map[iso] || 0) + amt;
    saveMyDeposits(map);
  }

  function loadCheckinState() {
    var d = loadJson(CHECKIN_STATE_KEY, null);
    if (!d || typeof d !== "object") return { streakCount: 0, lastClaimDate: "", totalCollected: 0, claimedDays: [] };
    return {
      streakCount: Number(d.streakCount || 0),
      lastClaimDate: String(d.lastClaimDate || ""),
      totalCollected: Number(d.totalCollected || 0),
      claimedDays: Array.isArray(d.claimedDays) ? d.claimedDays : []
    };
  }
  function saveCheckinState(obj) { saveJson(CHECKIN_STATE_KEY, obj); }
  function loadGiftClaims() { var d = loadJson(GIFT_CLAIMS_KEY, []); return Array.isArray(d) ? d : []; }
  function saveGiftClaims(list) { saveJson(GIFT_CLAIMS_KEY, list); }

  function creditMyAccountDirect(amount) {
    var amt = formatCommNum(amount);
    if (amt <= 0) return;
    if (window.YD245WalletHook && typeof window.YD245WalletHook.credit === "function") {
      try { window.YD245WalletHook.credit(amt); return; } catch (e) {}
    }
    var uid = getCurrentPlayerId();
    var nextBal = 0;
    try {
      var curRaw = localStorage.getItem("yd245_wallet_balance_v1_" + uid) || localStorage.getItem("yd245_wallet_balance_v1") || window.currentUserBalance || "0";
      var curNum = Number(String(curRaw).replace(/[^0-9.-]/g, ""));
      nextBal = formatCommNum((isNaN(curNum) ? 0 : curNum) + amt);
      window.currentUserBalance = nextBal;
      localStorage.setItem("yd245_wallet_balance_v1", String(nextBal));
      localStorage.setItem("yd245_wallet_balance_v1_" + uid, String(nextBal));
    } catch (e) {}
    try {
      window.dispatchEvent(new CustomEvent("yd245:balance-updated", { detail: { balance: nextBal, userId: uid, source: "agent", skipTurnoverSync: true } }));
    } catch (e) {}
  }

  function processMidnightPayout(forDateIso) {
    var targetIso = forDateIso || getYesterdayIso();
    var log = loadPayoutLog();
    if (log[targetIso]) return;
    var members = loadMembers();
    var betSum = 0;
    for (var i = 0; i < members.length; i++) {
      var m = members[i] || {};
      if (String(m.date || formatIsoYmd(getTodayDateObj())) === targetIso) betSum += Number(m.bet || 0);
    }
    var comm = formatCommNum(betSum * COMMISSION_RATE);
    log[targetIso] = { amount: comm, bet: betSum, paidAt: formatNowStamp() };
    savePayoutLog(log);
    if (comm > 0) creditMyAccountDirect(comm);
  }

  var initialPast = getPastDatesList(30);
  state.tempDateIso = initialPast.length ? initialPast[0].iso : formatIsoYmd(getTodayDateObj());

  function reloadAccountState() {
    state.members = loadMembers();
    state.bonuses = loadBonuses();
    state.inviteClaims = loadInviteClaims();
    state.checkin = loadCheckinState();
    state.giftClaims = loadGiftClaims();
  }
  reloadAccountState();

  window.addEventListener("yd245:deposit-approved", function (ev) {
    var d = ev && ev.detail ? ev.detail : {};
    var amt = Number(d.amount || 0);
    if (amt > 0) recordMyDailyDeposit(amt, d.date || formatIsoYmd(getTodayDateObj()));
    if (state.open && state.view === "myBonuses") renderView();
  });

  window.addEventListener("yd245:invite-joined", function (ev) {
    var d = ev && ev.detail ? ev.detail : {};
    var myUid = getCurrentPlayerId();
    var agentIdDigits = String(d.agentId || "").replace(/\D/g, "");
    var u = d.user || {};
    if (agentIdDigits && agentIdDigits !== myUid) return;
    var targetId = String(u.uid || u.id || "");
    if (!targetId) return;
    var cur = loadMembers();
    if (!cur.some(function (m) { return String(m.id) === targetId; })) {
      cur.unshift({
        id: targetId,
        phone: String(u.phone || ""),
        name: String(u.name || ""),
        inviteCode: String(u.inviteCode || ""),
        joinType: String(u.joinType || "code"),
        deposit: Number(u.deposit || 0),
        bet: Number(u.bet || 0),
        commission: Number(u.commission || 0),
        firstDeposit: Boolean(u.firstDeposit),
        joinedAt: formatNowStamp(),
        date: formatIsoYmd(getTodayDateObj())
      });
      saveMembers(cur);
    }
    reloadAccountState();
    if (state.open) renderView();
  });

  function showToast(msg) {
    state.toastMsg = msg;
    renderView();
    clearTimeout(window.__yd245AgentToastTimer);
    window.__yd245AgentToastTimer = setTimeout(function () {
      state.toastMsg = "";
      renderView();
    }, 2200);
  }

  function copyLinkText(text) {
    var str = String(text || "");
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(str).catch(function () {});
    try {
      var ta = document.createElement("textarea");
      ta.value = str;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    } catch (e) {}
    showToast("ကိုယ်ပိုင် ဖိတ်ခေါ်လင့် ကူးယူပြီးပါပြီ");
  }

  function getDisplayDateLabel(iso) {
    var todayObj = getTodayDateObj();
    var todayIso = formatIsoYmd(todayObj);
    if (!iso || iso === todayIso) return formatDotMdy(todayObj);
    var parts = String(iso).split("-");
    if (parts.length === 3) return parseInt(parts[1], 10) + "." + parseInt(parts[2], 10) + "." + parts[0];
    return formatDotMdy(todayObj);
  }

  function calcSummary(list, chosenIso) {
    var todayIso = formatIsoYmd(getTodayDateObj());
    var targetIso = chosenIso || todayIso;
    var totalMembers = list.length;
    var todayNewMembers = 0, regCount = 0, depositUsers = 0, depositAmount = 0, betUsers = 0, betAmount = 0;
    for (var i = 0; i < list.length; i++) {
      var m = list[i] || {};
      var mDate = String(m.date || todayIso);
      if (mDate === todayIso) todayNewMembers += 1;
      if (mDate !== targetIso) continue;
      regCount += 1;
      var dep = Number(m.deposit || 0);
      var bet = Number(m.bet || 0);
      if (dep > 0) { depositUsers += 1; depositAmount += dep; }
      if (bet > 0) { betUsers += 1; betAmount += bet; }
    }
    return {
      todayCommission: formatCommNum(betAmount * COMMISSION_RATE),
      regCount: regCount,
      depositUsers: depositUsers,
      depositAmount: depositAmount,
      betUsers: betUsers,
      betAmount: betAmount,
      todayNewMembers: todayNewMembers,
      totalMembers: totalMembers
    };
  }

  function ensureStyle() {
    var st = document.getElementById("yd245NewAgentStyle");
    if (!st) { st = document.createElement("style"); st.id = "yd245NewAgentStyle"; document.head.appendChild(st); }
    st.textContent =
      "#yd245NewAgentWrap{position:fixed;inset:0;z-index:2147483647;background:rgba(0,0,0,.55);display:none;justify-content:center;font-family:sans-serif;}" +
      "#yd245NewAgentPanel{width:100%;max-width:480px;height:100vh;background:#f4f6f8;color:#111827;display:flex;flex-direction:column;overflow:hidden;position:relative;}" +
      ".yd245-na-header{display:flex;align-items:center;justify-content:space-between;padding:12px 16px;background:#dc2626;color:#fff;}" +
      ".yd245-na-scroll{flex:1;overflow-y:auto;padding:12px;}" +
      ".yd245-na-comm-box{background:linear-gradient(180deg,#16a34a 0%,#22c55e 100%);color:#fff;border-radius:14px;padding:12px;text-align:center;margin-bottom:10px;}" +
      ".yd245-na-hero-grid{display:grid;grid-template-columns:84px minmax(0,1fr) 84px;align-items:start;gap:8px;}" +
      ".yd245-na-invite-corner-btn{width:100%;background:#fff;color:#15803d;border:none;border-radius:10px;padding:7px 6px;font-size:11px;font-weight:900;cursor:pointer;}" +
      ".yd245-na-comm-title{display:inline-block;background:rgba(255,255,255,.22);font-size:12px;font-weight:800;padding:3px 12px;border-radius:999px;margin-bottom:8px;}" +
      ".yd245-na-comm-val{font-size:28px;font-weight:900;line-height:1.15;margin-bottom:10px;}" +
      ".yd245-na-date-btn{display:inline-flex;align-items:center;gap:6px;background:#fff;color:#16a34a;border:none;border-radius:999px;padding:6px 12px;font-size:12px;font-weight:900;cursor:pointer;}" +
      ".yd245-na-search-row{margin-top:12px;display:flex;align-items:center;gap:6px;background:#fff;border-radius:999px;padding:4px 10px;}" +
      ".yd245-na-search-input{flex:1;border:none;background:transparent;color:#111827;font-size:12px;font-weight:700;padding:4px;outline:none;}" +
      ".yd245-na-action-row{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:10px;}" +
      ".yd245-na-bonus-corner-btn,.yd245-na-inv-reward-btn{background:#fff;color:#15803d;border:1px solid #bbf7d0;border-radius:10px;padding:8px 6px;font-size:11px;font-weight:900;cursor:pointer;}" +
      ".yd245-na-mybonus-btn{background:#fef08a;color:#991b1b;border:1px solid #fde047;border-radius:10px;padding:8px 6px;font-size:11px;font-weight:900;cursor:pointer;}" +
      ".yd245-na-stat-card,.yd245-na-member-box,.yd245-na-member-card,.yd245-na-bonus-card,.yd245-ir-card,.yd245-gc-box{background:#fff;border-radius:12px;padding:12px;margin-bottom:10px;}" +
      ".yd245-na-row-center{text-align:center;padding:6px 0;}" +
      ".yd245-na-row-2col,.yd245-na-member-stats{display:grid;grid-template-columns:1fr 1fr;gap:10px;text-align:center;padding:8px 0;border-top:1px solid #f1f5f9;}" +
      ".yd245-na-num{font-size:17px;font-weight:900;}" +
      ".yd245-na-lbl{font-size:12px;color:#4b5563;font-weight:700;}" +
      ".yd245-na-sub-title{font-size:13px;font-weight:900;margin:12px 0 8px;}" +
      ".yd245-na-member-id{display:flex;justify-content:space-between;font-size:13px;font-weight:900;padding-bottom:6px;margin-bottom:6px;border-bottom:1px solid #f1f5f9;}" +
      ".yd245-na-member-line{display:flex;justify-content:space-between;font-size:12.5px;padding:3px 0;font-weight:700;}" +
      ".yd245-na-empty{background:#fff;border-radius:12px;padding:24px;text-align:center;color:#6b7280;font-weight:800;font-size:13px;}" +
      ".yd245-na-primary-btn,.yd245-ir-btn-on,.yd245-ci-claim-btn{width:100%;border:none;border-radius:999px;padding:11px;background:linear-gradient(90deg,#16a34a,#22c55e);color:#fff;font-size:13.5px;font-weight:900;cursor:pointer;}" +
      ".yd245-ir-btn-off,.yd245-ci-claim-btn:disabled{width:100%;border:none;border-radius:999px;padding:10px;background:#d1d5db;color:#fff;font-size:13px;font-weight:900;}" +
      "#yd245PickerModal{position:fixed;inset:0;z-index:2147483647;background:rgba(0,0,0,.5);display:none;align-items:flex-end;justify-content:center;}" +
      "#yd245PickerSheet{width:100%;max-width:480px;background:#fff;border-radius:16px 16px 0 0;overflow:hidden;}" +
      ".yd245-na-wheel-list{max-height:220px;overflow-y:auto;padding:10px 14px 16px;display:flex;flex-direction:column;gap:6px;}" +
      ".yd245-na-wheel-item{width:100%;border:none;background:transparent;padding:10px 12px;border-radius:10px;display:flex;justify-content:space-between;font-weight:700;cursor:pointer;}" +
      ".yd245-na-wheel-item.active{background:#dcfce7;color:#15803d;font-weight:900;}";
  }

  function ensurePickerModal() {
    var modal = document.getElementById("yd245PickerModal");
    if (modal) return modal;
    modal = document.createElement("div");
    modal.id = "yd245PickerModal";
    modal.innerHTML =
      '<div id="yd245PickerSheet">' +
      '  <div style="display:flex;justify-content:space-between;padding:12px 16px;border-bottom:1px solid #f1f5f9;font-weight:800;">' +
      '    <button id="yd245PickerCancel" type="button" style="background:none;border:none;color:#6b7280;font-weight:700;">ပယ်</button>' +
      '    <span>ရက်စွဲရွေးချယ်ပါ</span>' +
      '    <button id="yd245PickerOk" type="button" style="background:none;border:none;color:#16a34a;font-weight:900;">အတည်ပြု</button>' +
      "  </div>" +
      '  <div id="yd245PickerList" class="yd245-na-wheel-list"></div>' +
      "</div>";
    document.body.appendChild(modal);
    modal.addEventListener("click", function (ev) { if (ev.target === modal) window.yd245CloseDatePicker(); });
    document.getElementById("yd245PickerCancel").addEventListener("click", window.yd245CloseDatePicker);
    document.getElementById("yd245PickerOk").addEventListener("click", window.yd245ConfirmDatePicker);
    return modal;
  }

  function syncPickerModal() {
    var modal = ensurePickerModal();
    if (!state.pickerOpen) { modal.style.display = "none"; return; }
    modal.style.display = "flex";
    var pastDates = getPastDatesList(30);
    var listEl = document.getElementById("yd245PickerList");
    listEl.innerHTML = pastDates.map(function (item) {
      var active = item.iso === state.tempDateIso;
      return '<button type="button" data-iso="' + item.iso + '" class="yd245-na-wheel-item ' + (active ? "active" : "") + '"><span>' + item.dot + "</span></button>";
    }).join("");
    listEl.querySelectorAll(".yd245-na-wheel-item").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.tempDateIso = this.getAttribute("data-iso") || state.tempDateIso;
        syncPickerModal();
      });
    });
  }

  function buildMainDynamicHtml() {
    var s = calcSummary(state.members, state.selectedDateIso);
    var q = String(state.searchId || "").trim().toLowerCase();
    var visible = q ? state.members.filter(function (m) {
      return String(m.id || "").toLowerCase().indexOf(q) >= 0 || String(m.phone || "").toLowerCase().indexOf(q) >= 0;
    }) : state.members;

    var membersHtml = visible.length
      ? visible.map(function (m) {
          return '<div class="yd245-na-member-card"><div class="yd245-na-member-id"><span>ID: ' + m.id + '</span><span>' + (m.joinType === "link" ? "လင့်မှဝင်" : "ကုတ်မှဝင်") + '</span></div><div class="yd245-na-member-line"><span>ငွေသွင်း</span><strong>' + Number(m.deposit || 0) + '</strong></div><div class="yd245-na-member-line"><span>လောင်းကြေး</span><strong>' + Number(m.bet || 0) + '</strong></div><div class="yd245-na-member-line"><span>ကော်မရှင်</span><strong>' + Number(m.commission || 0) + "</strong></div></div>";
        }).join("")
      : '<div class="yd245-na-empty">လက်အောက်ငယ်သား စာရင်း 0 ရှိပါသည်။</div>';

    return {
      commVal: String(s.todayCommission),
      statsHtml:
        '<div class="yd245-na-stat-card"><div class="yd245-na-row-center"><div class="yd245-na-num">' + s.regCount + '</div><div class="yd245-na-lbl">စာရင်းသွင်းသူ</div></div><div class="yd245-na-row-2col"><div><div class="yd245-na-num">' + s.depositUsers + '</div><div class="yd245-na-lbl">ငွေသွင်းဦးရေ</div></div><div><div class="yd245-na-num">' + s.depositAmount + '</div><div class="yd245-na-lbl">ငွေသွင်းပမာဏ</div></div></div><div class="yd245-na-row-2col"><div><div class="yd245-na-num">' + s.betUsers + '</div><div class="yd245-na-lbl">လောင်းသူဦးရေ</div></div><div><div class="yd245-na-num">' + s.betAmount + '</div><div class="yd245-na-lbl">လောင်းကြေးစုစုပေါင်း</div></div></div></div>' +
        '<div class="yd245-na-sub-title">လက်အောက်ငယ်သား စာရင်း</div>' +
        '<div class="yd245-na-member-box"><div class="yd245-na-member-stats"><div><div class="yd245-na-num">' + s.todayNewMembers + '</div><div class="yd245-na-lbl">ဒီနေ့ မန်ဘာသစ်</div></div><div><div class="yd245-na-num">' + s.totalMembers + '</div><div class="yd245-na-lbl">စုစုပေါင်းမန်ဘာ</div></div></div></div>' +
        membersHtml
    };
  }

  function updateMainDynamicSections() {
    var dyn = buildMainDynamicHtml();
    var commEl = document.getElementById("yd245NaCommVal");
    if (commEl) commEl.textContent = dyn.commVal;
    var statsWrap = document.getElementById("yd245NaMainDynamic");
    if (statsWrap) statsWrap.innerHTML = dyn.statsHtml;
  }

  function renderView() {
    ensureStyle();
    var wrap = document.getElementById("yd245NewAgentWrap");
    if (!wrap) { wrap = document.createElement("div"); wrap.id = "yd245NewAgentWrap"; document.body.appendChild(wrap); }
    if (!state.open) { wrap.style.display = "none"; syncPickerModal(); return; }
    wrap.style.display = "flex";

    var toastHtml = state.toastMsg ? '<div style="position:fixed;top:15%;left:50%;transform:translateX(-50%);z-index:2147483647;background:#111827;color:#fff;padding:8px 14px;border-radius:10px;font-size:12.5px;font-weight:800;">' + state.toastMsg + "</div>" : "";

    if (state.view === "invite") {
      var link = getInviteLink();
      wrap.innerHTML = '<div id="yd245NewAgentPanel" onclick="event.stopPropagation()"><div class="yd245-na-header"><button type="button" onclick="yd245BackToMainAgent()" style="background:none;border:none;color:#fff;font-size:18px;font-weight:900;">&lt;</button><strong>ဖိတ်ခေါ်လင့်</strong><button type="button" onclick="yd245CloseAgent()" style="background:none;border:none;color:#fff;font-size:18px;font-weight:900;">&times;</button></div><div class="yd245-na-scroll"><div class="yd245-na-stat-card"><div style="font-weight:900;margin-bottom:8px;">ID: ' + getCurrentPlayerId() + '</div><div style="background:#f4f6f8;padding:10px;border-radius:10px;font-size:12px;word-break:break-all;margin-bottom:10px;">' + link + '</div><button type="button" class="yd245-na-primary-btn" onclick="yd245CopyInviteLinkNow()">လင့်ခ် ကူးယူမည်</button></div></div>' + toastHtml + "</div>";
      return;
    }

    if (state.view === "inviteReward") {
      var totalInvites = state.members.length;
      var cards = INVITE_TIERS.map(function (t) {
        var qualified = state.members.filter(function (m) {
          return Number(m.deposit || 0) >= t.minDeposit;
        }).length;
        var claimed = Boolean(state.inviteClaims[String(t.tier)]);
        var can = !claimed && totalInvites >= t.invites && qualified >= t.invites;
        return (
          '<div class="yd245-ir-card">' +
          '  <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;">' +
          '    <div style="display:inline-flex;align-items:center;gap:6px;background:#16a34a;color:#fff;padding:4px 12px;border-radius:0 999px 999px 0;margin-left:-12px;font-weight:900;font-size:13px;">' +
          '      <span>ဆု</span>' +
          '      <span style="width:18px;height:18px;border-radius:50%;background:#fff;color:#16a34a;display:inline-flex;align-items:center;justify-content:center;font-size:11px;">' + t.tier + '</span>' +
          '    </div>' +
          '    <span style="color:#f59e0b;font-weight:900;font-size:15px;">' + formatKyat(t.reward) + '</span>' +
          '  </div>' +
          '  <div style="background:#f4f6f8;border-radius:8px;padding:8px 10px;display:flex;justify-content:space-between;font-size:13px;font-weight:700;margin-bottom:6px;">' +
          '    <span style="color:#374151;">ဖိတ်ခေါ် ဦးရေ</span>' +
          '    <span style="color:#111827;font-weight:900;">' + t.invites + '</span>' +
          '  </div>' +
          '  <div style="background:#f4f6f8;border-radius:8px;padding:8px 10px;display:flex;justify-content:space-between;font-size:13px;font-weight:700;margin-bottom:10px;">' +
          '    <span style="color:#374151;">ငွေဖြည့်ပမာဏ</span>' +
          '    <span style="color:#dc2626;font-weight:900;">' + formatKyat(t.minDeposit) + '</span>' +
          '  </div>' +
          '  <div style="display:grid;grid-template-columns:1fr 1fr;text-align:center;margin-bottom:10px;">' +
          '    <div><div style="font-weight:900;font-size:14px;color:#111827;">' + totalInvites + '/' + t.invites + '</div><div style="font-size:12px;color:#6b7280;font-weight:700;">ဖိတ်ခေါ်</div></div>' +
          '    <div><div style="font-weight:900;font-size:14px;color:#111827;">' + qualified + '/' + t.invites + '</div><div style="font-size:12px;color:#6b7280;font-weight:700;">ငွေသွင်း</div></div>' +
          '  </div>' +
          (claimed
            ? '<button class="yd245-ir-btn-off" disabled>ရရှိခဲ့သည်</button>'
            : (can
                ? '<button class="yd245-ir-btn-on" onclick="yd245ClaimInviteTier(' + t.tier + ')">ယူမည်</button>'
                : '<button class="yd245-ir-btn-off" disabled>မပြည့်သေးပါ</button>')) +
          '</div>'
        );
      }).join("");

      wrap.innerHTML =
        '<div id="yd245NewAgentPanel" onclick="event.stopPropagation()">' +
        '  <div class="yd245-na-header">' +
        '    <button type="button" onclick="yd245BackToMainAgent()" style="background:none;border:none;color:#fff;font-size:18px;font-weight:900;">&lt;</button>' +
        '    <strong>ဖိတ်ခေါ်ဆုကြေး</strong>' +
        '    <button type="button" onclick="yd245CloseAgent()" style="background:none;border:none;color:#fff;font-size:18px;font-weight:900;">&times;</button>' +
        '  </div>' +
        '  <div class="yd245-na-scroll">' +
        '    <div style="background:linear-gradient(90deg,#f59e0b,#fb923c);color:#fff;border-radius:12px;padding:14px;margin-bottom:10px;font-weight:900;">' +
        '      <div style="font-size:16px;margin-bottom:4px;">သူငယ်ချင်းဖိတ်ခေါ်ပြီး ငွေသွင်းပါ</div>' +
        '      <div style="font-size:11.5px;opacity:.92;">လက်အောက်မန်ဘာ ငွေသွင်းပမာဏ ပြည့်မီပါက အောက်ပါဆုကြေးများ ရယူနိုင်သည်။</div>' +
        '    </div>' +
        cards +
        '  </div>' + toastHtml +
        '</div>';
      return;
    }

    if (state.view === "myBonuses") {
      var todayIso = formatIsoYmd(getTodayDateObj());
      var todayDep = getMyDepositForDate(todayIso);
      var already = state.checkin.lastClaimDate === todayIso;
      var streak = Number(state.checkin.streakCount || 0);
      var nextIdx = Math.min(streak, 6);
      var can = !already && streak < 7 && todayDep >= DAILY_CHECKIN_MIN_DEPOSIT;

      var dayGridHtml = CHECKIN_REWARDS.map(function (r, i) {
        var isDone = i < streak;
        var isToday = !already && i === streak && streak < 7;
        var bg = isDone ? "#dcfce7" : (isToday ? "#fef9c3" : "#f3f4f6");
        var bd = isDone ? "#16a34a" : (isToday ? "#f59e0b" : "#e5e7eb");
        var clr = isDone ? "#15803d" : (isToday ? "#b45309" : "#374151");
        return (
          '<div style="background:' + bg + ';border:1.5px solid ' + bd + ';border-radius:10px;padding:8px 4px;text-align:center;">' +
          '  <div style="font-size:11px;font-weight:800;color:' + clr + ';">' + r.day + ' ရက်</div>' +
          '  <div style="font-size:11.5px;font-weight:900;color:#111827;margin-top:2px;">K' + r.amount + '</div>' +
          '  <div style="font-size:10px;color:' + clr + ';margin-top:2px;">' + (isDone ? "ယူပြီး" : (isToday ? "ယနေ့" : "မရသေး")) + '</div>' +
          '</div>'
        );
      }).join("");

      wrap.innerHTML =
        '<div id="yd245NewAgentPanel" onclick="event.stopPropagation()">' +
        '  <div class="yd245-na-header">' +
        '    <button type="button" onclick="yd245BackToMainAgent()" style="background:none;border:none;color:#fff;font-size:18px;font-weight:900;">&lt;</button>' +
        '    <strong>မိမိဘောနက်များ</strong>' +
        '    <button type="button" onclick="yd245CloseAgent()" style="background:none;border:none;color:#fff;font-size:18px;font-weight:900;">&times;</button>' +
        '  </div>' +
        '  <div class="yd245-na-scroll">' +
        '    <div class="yd245-na-stat-card">' +
        '      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">' +
        '        <strong style="font-size:14px;">နေ့စဉ် Check-in (' + streak + '/7 ရက်)</strong>' +
        '        <span style="font-size:12px;font-weight:800;color:#16a34a;">' + formatKyat(todayDep) + ' / K5,000.00</span>' +
        '      </div>' +
        '      <div style="font-size:12px;color:#4b5563;line-height:1.45;margin-bottom:10px;">' +
        '        တစ်ရက်လျှင် ငွေသွင်း <b>K5,000</b> ပြည့်ပါက အဲဒီနေ့အတွက် <b>၁ ရက်စာ</b> သာ ရယူနိုင်သည်။<br>' +
        '        အဲဒီနေ့တွင် ငွေထပ်သွင်းသော်လည်း နောက်ရက်ဘောနပ် မရပါ။ နောက်နေ့မှ ငွေသွင်း K5,000 ပြည့်လျှင် နောက်တစ်ရက်စာ ဆက်ရယူနိုင်သည်။' +
        '      </div>' +
        '      <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-bottom:12px;">' + dayGridHtml + '</div>' +
        '      <button class="yd245-ci-claim-btn" ' + (can ? "" : "disabled") + ' onclick="yd245ClaimDailyCheckin()">' +
        (already
          ? "ဒီနေ့အတွက် ယူပြီးပါပြီ (မနက်ဖြန်မှ ပြန်ယူပါ)"
          : (streak >= 7 ? "7 ရက်လုံး ယူပြီးပါပြီ" : "Day " + (nextIdx + 1) + " Check-in ဝင်ယူမည်")) +
        '      </button>' +
        '    </div>' +
        '    <div class="yd245-gc-box">' +
        '      <div style="font-weight:900;font-size:13.5px;margin-bottom:8px;">လက်ဆောင်ကုဒ် လဲလှယ်ရန်</div>' +
        '      <input id="yd245GiftCodeInput" type="text" placeholder="လက်ဆောင်ကုဒ် ထည့်ပါ" style="width:100%;padding:10px 12px;border-radius:8px;border:1px solid #d1d5db;background:#fff;color:#111827;margin-bottom:8px;box-sizing:border-box;font-weight:700;" />' +
        '      <button class="yd245-na-primary-btn" onclick="yd245RedeemGiftCode()">လက်ခံသည်</button>' +
        '    </div>' +
        '  </div>' + toastHtml +
        '</div>';
      return;
    }

    if (state.view === "bonus") {
      var listHtml = state.bonuses.length
        ? state.bonuses.map(function (b) {
            return '<div class="yd245-na-bonus-card"><div><strong>' + (b.title || "ဘောနက်") + '</strong><div>K' + Number(b.amount || 0) + '</div></div><span>' + (b.status || "pending") + "</span></div>";
          }).join("")
        : '<div class="yd245-na-empty">ဘောနက် ဒေတာမရှိပါ။</div>';
      wrap.innerHTML = '<div id="yd245NewAgentPanel" onclick="event.stopPropagation()"><div class="yd245-na-header"><button type="button" onclick="yd245BackToMainAgent()" style="background:none;border:none;color:#fff;font-size:18px;font-weight:900;">&lt;</button><strong>အေးဂျင့်ဘောနက်များ</strong><button type="button" onclick="yd245CloseAgent()" style="background:none;border:none;color:#fff;font-size:18px;font-weight:900;">&times;</button></div><div class="yd245-na-scroll">' + listHtml + "</div>" + toastHtml + "</div>";
      return;
    }

    var dyn = buildMainDynamicHtml();
    wrap.innerHTML =
      '<div id="yd245NewAgentPanel" onclick="event.stopPropagation()">' +
      '  <div class="yd245-na-header"><strong>YD245 အေးဂျင့်</strong><button type="button" onclick="yd245CloseAgent()" style="background:none;border:none;color:#fff;font-size:20px;font-weight:900;">&times;</button></div>' +
      '  <div class="yd245-na-scroll">' +
      '    <div id="yd245SyncBanner" style="font-size:11px;color:#4b5563;margin-bottom:6px;text-align:right;">' + (state.syncInfo || "") + '</div>' +
      '    <div class="yd245-na-comm-box"><div class="yd245-na-hero-grid"><button type="button" class="yd245-na-invite-corner-btn" onclick="yd245OpenInviteLink()">ဖိတ်ခေါ်လင့်<br>ကူးမည်</button><div><div class="yd245-na-comm-title">ကော်မရှင်</div><div id="yd245NaCommVal" class="yd245-na-comm-val">' + dyn.commVal + '</div><button type="button" class="yd245-na-date-btn" onclick="yd245OpenDatePicker()"><span>' + getDisplayDateLabel(state.selectedDateIso) + '</span><span>▾</span></button></div><div aria-hidden="true"></div></div><div class="yd245-na-search-row"><input id="yd245AgentIdSearch" type="text" class="yd245-na-search-input" placeholder="ID သို့မဟုတ် ဖုန်း ရိုက်ရှာပါ..." value="' + String(state.searchId || "").replace(/"/g, "&quot;") + '" oninput="yd245OnSearchIdInput(this.value)" /></div></div>' +
      '    <div class="yd245-na-action-row"><button type="button" class="yd245-na-bonus-corner-btn" onclick="yd245OpenAgentBonus()">အေးဂျင့်<br>ဘောနက်များ</button><button type="button" class="yd245-na-inv-reward-btn" onclick="yd245OpenInviteReward()">ဖိတ်ခေါ်ဆုကြေး</button><button type="button" class="yd245-na-mybonus-btn" onclick="yd245OpenMyBonuses()">မိမိဘောနက်များ</button></div>' +
      '    <div id="yd245NaMainDynamic">' + dyn.statsHtml + "</div>" +
      "  </div>" + toastHtml + "</div>";
    syncPickerModal();
  }

  window.yd245OpenAgent = function () {
    state.open = true;
    state.view = "main";
    state.selectedDateIso = formatIsoYmd(getTodayDateObj());
    reloadAccountState();
    renderView();
    syncMembersFromServer();
  };
  window.yd245CloseAgent = function () { state.open = false; state.pickerOpen = false; renderView(); };
  window.yd245BackToMainAgent = function () { state.view = "main"; renderView(); };
  window.yd245OpenInviteLink = function () { copyLinkText(getInviteLink()); state.view = "invite"; renderView(); };
  window.yd245CopyInviteLinkNow = function () { copyLinkText(getInviteLink()); };
  window.yd245OpenAgentBonus = function () { state.view = "bonus"; reloadAccountState(); renderView(); };
  window.yd245OpenInviteReward = function () { state.view = "inviteReward"; renderView(); };
  window.yd245OpenMyBonuses = function () { state.view = "myBonuses"; renderView(); };
  window.yd245OnSearchIdInput = function (v) { state.searchId = String(v || ""); updateMainDynamicSections(); };
  window.yd245OpenDatePicker = function () { state.pickerOpen = true; syncPickerModal(); };
  window.yd245CloseDatePicker = function () { state.pickerOpen = false; syncPickerModal(); };
  window.yd245ConfirmDatePicker = function () { if (state.tempDateIso) state.selectedDateIso = state.tempDateIso; state.pickerOpen = false; renderView(); };
  window.yd245ClaimInviteTier = function (tierNum) {
    var t = INVITE_TIERS.find(function (x) { return Number(x.tier) === Number(tierNum); });
    if (!t || state.inviteClaims[String(t.tier)]) return;
    state.inviteClaims[String(t.tier)] = { claimedAt: formatNowStamp(), reward: t.reward };
    saveInviteClaims(state.inviteClaims);
    creditMyAccountDirect(t.reward);
    showToast("ဆု (" + t.tier + ") ရရှိပြီးပါပြီ");
  };
  window.yd245ClaimDailyCheckin = function () {
    var todayIso = formatIsoYmd(getTodayDateObj());
    var todayDep = getMyDepositForDate(todayIso);
    var ci = loadCheckinState();
    if (ci.lastClaimDate === todayIso || Number(ci.streakCount || 0) >= 7 || todayDep < DAILY_CHECKIN_MIN_DEPOSIT) return;
    var dayObj = CHECKIN_REWARDS[Number(ci.streakCount || 0)];
    ci.streakCount += 1;
    ci.lastClaimDate = todayIso;
    ci.totalCollected += Number(dayObj.amount || 0);
    state.checkin = ci;
    saveCheckinState(ci);
    creditMyAccountDirect(dayObj.amount);
    showToast("Check-in ရရှိပါပြီ!");
  };
  window.yd245RedeemGiftCode = function () {
    var inp = document.getElementById("yd245GiftCodeInput");
    var code = String((inp && inp.value) || "").trim().toUpperCase();
    var cfg = GIFT_CODES[code];
    if (!cfg) return showToast("ကုဒ် မှားယွင်းနေပါသည်။");
    if (state.giftClaims.some(function (x) { return String(x.code).toUpperCase() === code; })) return showToast("ရယူပြီးပါပြီ။");
    state.giftClaims.unshift({ code: code, amount: cfg.amount, claimedAt: formatNowStamp() });
    saveGiftClaims(state.giftClaims);
    creditMyAccountDirect(cfg.amount);
    showToast("လက်ဆောင်ကုဒ် " + formatKyat(cfg.amount) + " ရရှိပါပြီ!");
  };

  window.openAgent = window.yd245OpenAgent;
  window.YD245Agent = {
    open: window.yd245OpenAgent,
    close: window.yd245CloseAgent,
    sync: syncMembersFromServer,
    recordDeposit: recordMyDailyDeposit
  };

  function isAgentTrigger(target) {
    var el = target && target.closest ? target.closest("button, div, span, a, [role='button']") : target;
    if (!el || (el.closest && (el.closest("#yd245NewAgentWrap") || el.closest("#yd245PickerModal")))) return false;
    if (el.getAttribute && (el.getAttribute("data-action") === "open-agent" || el.getAttribute("data-open-agent") === "1")) return true;
    if (el.id === "yd245BottomPromoBtn" || el.id === "agentBtn") return true;
    var txt = String(el.textContent || "").replace(/\s+/g, " ").trim();
    return txt === "အေးဂျင့်" || txt === "ပရိုမိုးရှင်း" || txt === "ပရိုမိုးရှင်း:";
  }

  document.addEventListener("click", function (ev) {
    if (!isAgentTrigger(ev.target)) return;
    ev.preventDefault();
    ev.stopPropagation();
    window.yd245OpenAgent();
  }, true);

  function labelAgentButtons() {
    document.querySelectorAll("button, div, span, a").forEach(function (el) {
      if (!el || el.children.length > 0) return;
      if (el.closest && (el.closest("#yd245NewAgentWrap") || el.closest("#yd245PickerModal"))) return;
      var t = String(el.textContent || "").trim();
      if (t === "ပရိုမိုးရှင်း" || t === "ပရိုမိုးရှင်း:") {
        el.textContent = "အေးဂျင့်";
        el.style.cursor = "pointer";
      }
    });
  }

  setInterval(function () {
    labelAgentButtons();
    var curTodayIso = formatIsoYmd(getTodayDateObj());
    if (curTodayIso !== state.lastKnownTodayIso) {
      var prevTodayIso = state.lastKnownTodayIso;
      state.lastKnownTodayIso = curTodayIso;
      processMidnightPayout(prevTodayIso);
      if (state.selectedDateIso === prevTodayIso) state.selectedDateIso = curTodayIso;
      if (state.open) renderView();
    }
  }, 1000);

  if (document.body) labelAgentButtons();
  else document.addEventListener("DOMContentLoaded", labelAgentButtons);
})();
