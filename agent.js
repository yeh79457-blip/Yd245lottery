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
        dot: formatDotMdy(dt),
        year: String(dt.getFullYear()),
        month: pad2(dt.getMonth() + 1),
        day: pad2(dt.getDate())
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

  function captureIncomingInvite() {
    try {
      var href = window.location.href || "";
      var m = href.match(/[?&](?:invitationCode|invite|ref|code)=([^&#]+)/i);
      if (m && m[1]) {
        var refCode = decodeURIComponent(m[1]).trim();
        var myCode = getInviteCode();
        if (refCode && refCode !== myCode) {
          localStorage.setItem("yd245_referred_by", refCode);
          localStorage.setItem("yd245_invite_source", href.indexOf("invitationCode=") !== -1 ? "link" : "code");
        }
      }
    } catch (e) {}
  }

  captureIncomingInvite();

  function loadJson(key, fallback) {
    try {
      var scopedKey = getAgentStorageKey(key);
      var raw = localStorage.getItem(scopedKey);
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
          var filtered = parsed.filter(function (item) {
            if (!item) return false;
            var invDigits = String(item.inviteCode || "").replace(/\D/g, "");
            return !item.agentId || String(item.agentId) === uid || invDigits === uid;
          });
          addList(filtered);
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

  function syncMembersFromServer() {
    var base = getServerBase();
    var uid = getCurrentPlayerId();
    if (!base || !uid || typeof fetch !== "function") return;

    fetch(base + "/api/invites/members?agentId=" + encodeURIComponent(uid))
      .then(function (r) {
        if (!r.ok) throw new Error("HTTP " + r.status);
        return r.json();
      })
      .then(function (data) {
        var serverList = extractMembersArray(data);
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
              joinedAt: norm.joinedAt || prev.joinedAt,
              date: norm.date || prev.date
            };
          }
        });

        var finalList = Object.keys(map).map(function (k) { return map[k]; });
        saveMembers(finalList);
        state.members = finalList;
        if (state.open && state.view === "main") updateMainDynamicSections();
      })
      .catch(function () {});
  }

  function loadBonuses() {
    var d = loadJson(BONUS_STORAGE_KEY, []);
    return Array.isArray(d) ? d : [];
  }

  function saveBonuses(list) {
    saveJson(BONUS_STORAGE_KEY, list);
  }

  function loadPayoutLog() {
    var d = loadJson(PAYOUT_LOG_KEY, {});
    return d && typeof d === "object" ? d : {};
  }

  function savePayoutLog(obj) {
    saveJson(PAYOUT_LOG_KEY, obj);
  }

  function loadInviteClaims() {
    var d = loadJson(INVITE_CLAIMS_KEY, {});
    return d && typeof d === "object" ? d : {};
  }

  function saveInviteClaims(obj) {
    saveJson(INVITE_CLAIMS_KEY, obj);
  }

  function loadMyDeposits() {
    var d = loadJson(MY_DEPOSITS_KEY, {});
    return d && typeof d === "object" ? d : {};
  }

  function getMyDepositForDate(iso) {
    var map = loadMyDeposits();
    return Number(map[iso] || 0);
  }

  function loadCheckinState() {
    var d = loadJson(CHECKIN_STATE_KEY, null);
    if (!d || typeof d !== "object") {
      return { streakCount: 0, lastClaimDate: "", totalCollected: 0, claimedDays: [] };
    }
    return {
      streakCount: Number(d.streakCount || 0),
      lastClaimDate: String(d.lastClaimDate || ""),
      totalCollected: Number(d.totalCollected || 0),
      claimedDays: Array.isArray(d.claimedDays) ? d.claimedDays : []
    };
  }

  function saveCheckinState(obj) {
    saveJson(CHECKIN_STATE_KEY, obj);
  }

  function loadGiftClaims() {
    var d = loadJson(GIFT_CLAIMS_KEY, []);
    return Array.isArray(d) ? d : [];
  }

  function saveGiftClaims(list) {
    saveJson(GIFT_CLAIMS_KEY, list);
  }

  function creditMyAccountDirect(amount) {
    var amt = formatCommNum(amount);
    if (amt <= 0) return;

    if (window.YD245WalletHook && typeof window.YD245WalletHook.credit === "function") {
      try {
        window.YD245WalletHook.credit(amt);
        return;
      } catch (e) {}
    }

    if (typeof window.yd245CreditAccountBalance === "function") {
      try { window.yd245CreditAccountBalance(amt); } catch (e) {}
    }

    var uid = getCurrentPlayerId();
    var nextBal = 0;
    try {
      var curRaw = localStorage.getItem("yd245_wallet_balance_v1_" + uid) ||
        localStorage.getItem("yd245_wallet_balance_v1") ||
        window.currentUserBalance || "0";
      var curNum = Number(String(curRaw).replace(/[^0-9.-]/g, ""));
      nextBal = formatCommNum((isNaN(curNum) ? 0 : curNum) + amt);
      window.currentUserBalance = nextBal;
      localStorage.setItem("yd245_wallet_balance_v1", String(nextBal));
      localStorage.setItem("yd245_wallet_balance_v1_" + uid, String(nextBal));
    } catch (e) {}

    try {
      window.dispatchEvent(new CustomEvent("yd245:balance-updated", {
        detail: { balance: nextBal, userId: uid, source: "agent", skipTurnoverSync: true }
      }));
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
      if (String(m.date || formatIsoYmd(getTodayDateObj())) === targetIso) {
        betSum += Number(m.bet || 0);
      }
    }
    var comm = formatCommNum(betSum * COMMISSION_RATE);
    log[targetIso] = { amount: comm, bet: betSum, paidAt: formatNowStamp() };
    savePayoutLog(log);
    if (comm > 0) creditMyAccountDirect(comm);
  }

  var initialPast = getPastDatesList(30);
  var defaultPastIso = initialPast.length ? initialPast[0].iso : formatIsoYmd(getTodayDateObj());

  var state = {
    open: false,
    view: "main",
    inviteSubModal: "",
    bonusTab: "pending",
    members: [],
    bonuses: [],
    inviteClaims: {},
    checkin: { streakCount: 0, lastClaimDate: "", totalCollected: 0, claimedDays: [] },
    giftClaims: [],
    giftInput: "",
    selectedDateIso: formatIsoYmd(getTodayDateObj()),
    pickerOpen: false,
    tempDateIso: defaultPastIso,
    lastKnownTodayIso: formatIsoYmd(getTodayDateObj()),
    searchId: "",
    toastMsg: ""
  };

  function reloadAccountState() {
    state.members = loadMembers();
    state.bonuses = loadBonuses();
    state.inviteClaims = loadInviteClaims();
    state.checkin = loadCheckinState();
    state.giftClaims = loadGiftClaims();
  }

  reloadAccountState();

  window.addEventListener("yd245:invite-joined", function (ev) {
    var d = ev && ev.detail ? ev.detail : {};
    var myUid = getCurrentPlayerId();
    var agentIdDigits = String(d.agentId || "").replace(/\D/g, "");
    var u = d.user || {};
    if (agentIdDigits && agentIdDigits !== myUid) return;
    if (!u.uid && !u.id) return;

    var cur = loadMembers();
    var targetId = String(u.uid || u.id);
    var exists = cur.some(function (m) { return String(m.id) === targetId; });
    if (!exists) {
      cur.unshift({
        id: targetId,
        phone: String(u.phone || ""),
        name: String(u.name || ""),
        inviteCode: String(u.inviteCode || ""),
        joinType: String(u.joinType || (String(u.inviteCode || "").indexOf("http") === 0 ? "link" : "code")),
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

  window.addEventListener("storage", function () {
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
    }, 2000);
  }

  function copyLinkText(text) {
    var str = String(text || "");
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(str).catch(function () {});
    }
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
    if (parts.length === 3) {
      return parseInt(parts[1], 10) + "." + parseInt(parts[2], 10) + "." + parts[0];
    }
    return formatDotMdy(todayObj);
  }

  function calcSummary(list, chosenIso) {
    var todayIso = formatIsoYmd(getTodayDateObj());
    var targetIso = chosenIso || todayIso;

    var totalMembers = list.length;
    var todayNewMembers = 0;
    var regCount = 0;
    var depositUsers = 0;
    var depositAmount = 0;
    var betUsers = 0;
    var betAmount = 0;
    var firstDepositUsers = 0;
    var firstDepositAmount = 0;

    for (var i = 0; i < list.length; i++) {
      var m = list[i] || {};
      var mDate = String(m.date || todayIso);
      if (mDate === todayIso) todayNewMembers += 1;
      if (mDate !== targetIso) continue;

      regCount += 1;
      var dep = Number(m.deposit || 0);
      var bet = Number(m.bet || 0);
      var isFirst = Boolean(m.firstDeposit);
      if (dep > 0) {
        depositUsers += 1;
        depositAmount += dep;
      }
      if (bet > 0) {
        betUsers += 1;
        betAmount += bet;
      }
      if (isFirst || dep > 0) {
        firstDepositUsers += 1;
        firstDepositAmount += dep;
      }
    }

    return {
      todayCommission: formatCommNum(betAmount * COMMISSION_RATE),
      regCount: regCount,
      depositUsers: depositUsers,
      depositAmount: depositAmount,
      betUsers: betUsers,
      betAmount: betAmount,
      firstDepositUsers: firstDepositUsers,
      firstDepositAmount: firstDepositAmount,
      todayNewMembers: todayNewMembers,
      totalMembers: totalMembers
    };
  }

  function ensureStyle() {
    var st = document.getElementById("yd245NewAgentStyle");
    if (!st) {
      st = document.createElement("style");
      st.id = "yd245NewAgentStyle";
      document.head.appendChild(st);
    }
    st.textContent =
      "#yd245NewAgentWrap{position:fixed;inset:0;z-index:2147483647;background:rgba(0,0,0,.55);display:none;justify-content:center;font-family:sans-serif;}" +
      "#yd245NewAgentPanel{width:100%;max-width:480px;height:100vh;background:#f4f6f8;color:#111827;display:flex;flex-direction:column;overflow:hidden;position:relative;}" +
      ".yd245-na-header{display:flex;align-items:center;justify-content:space-between;padding:12px 16px;background:#dc2626;color:#fff;border-bottom:1px solid #b91c1c;}" +
      ".yd245-na-scroll{flex:1;overflow-y:auto;padding:12px;background:#f4f6f8;}" +
      ".yd245-na-comm-box{background:linear-gradient(180deg,#16a34a 0%,#22c55e 100%);color:#fff;border-radius:14px;padding:12px 12px 14px;text-align:center;margin-bottom:10px;box-shadow:0 3px 10px rgba(22,163,74,.22);}" +
      ".yd245-na-hero-grid{display:grid;grid-template-columns:84px minmax(0,1fr) 84px;align-items:start;gap:8px;}" +
      ".yd245-na-hero-center{min-width:0;display:flex;flex-direction:column;align-items:center;padding-top:2px;}" +
      ".yd245-na-invite-corner-btn{width:100%;background:#fff;color:#15803d;border:none;border-radius:10px;padding:7px 6px;font-size:11px;font-weight:900;line-height:1.25;cursor:pointer;}" +
      ".yd245-na-action-row{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-bottom:10px;}" +
      ".yd245-na-bonus-corner-btn,.yd245-na-inv-reward-btn{width:100%;background:#fff;color:#15803d;border:1px solid #bbf7d0;border-radius:10px;padding:8px 6px;font-size:11px;font-weight:900;line-height:1.25;cursor:pointer;}" +
      ".yd245-na-mybonus-btn{width:100%;background:#fef08a;color:#991b1b;border:1px solid #fde047;border-radius:10px;padding:8px 6px;font-size:11px;font-weight:900;line-height:1.25;text-align:center;cursor:pointer;}" +
      ".yd245-na-comm-title{display:inline-block;background:rgba(255,255,255,.22);font-size:12px;font-weight:800;color:#fff;padding:3px 12px;border-radius:999px;margin-bottom:8px;}" +
      ".yd245-na-comm-val{width:100%;font-size:clamp(20px,6.8vw,30px);font-weight:900;color:#fff;line-height:1.15;margin-bottom:10px;}" +
      ".yd245-na-date-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;background:#fff;color:#16a34a;border:none;border-radius:999px;padding:6px 12px;font-size:12px;font-weight:900;cursor:pointer;}" +
      ".yd245-na-search-row{margin-top:12px;display:flex;align-items:center;gap:6px;background:rgba(255,255,255,.96);border-radius:999px;padding:4px 10px;}" +
      ".yd245-na-search-input{flex:1;min-width:0;border:none;background:transparent;color:#111827;font-size:12px;font-weight:700;padding:4px;outline:none;}" +
      ".yd245-na-search-clear{border:none;background:#e5e7eb;color:#374151;border-radius:999px;padding:2px 7px;font-size:11px;font-weight:800;cursor:pointer;}" +
      ".yd245-na-stat-card,.yd245-na-member-box,.yd245-na-member-card,.yd245-na-bonus-card,.yd245-ir-card,.yd245-ir-quick-row,.yd245-gc-box{background:#fff;color:#111827;border-radius:12px;padding:12px;margin-bottom:10px;box-shadow:0 2px 8px rgba(0,0,0,.05);}" +
      ".yd245-na-row-center{text-align:center;padding:6px 0;}" +
      ".yd245-na-row-2col,.yd245-na-member-stats{display:grid;grid-template-columns:1fr 1fr;gap:10px;text-align:center;padding:8px 0;border-top:1px solid #f1f5f9;}" +
      ".yd245-na-num{font-size:17px;font-weight:900;color:#111827;}" +
      ".yd245-na-lbl{font-size:12px;color:#4b5563;font-weight:700;margin-top:2px;}" +
      ".yd245-na-sub-title{font-size:13px;font-weight:900;color:#111827;margin:12px 0 8px;}" +
      ".yd245-na-member-id{display:flex;align-items:center;justify-content:space-between;font-size:13.5px;font-weight:900;padding-bottom:8px;margin-bottom:8px;border-bottom:1px solid #f1f5f9;}" +
      ".yd245-na-member-badge{font-size:11px;font-weight:800;padding:2px 8px;border-radius:999px;background:#dcfce7;color:#166534;}" +
      ".yd245-na-member-line{display:flex;justify-content:space-between;font-size:12.5px;padding:4px 0;font-weight:700;}" +
      ".yd245-na-empty{background:#fff;border-radius:12px;padding:28px 18px;text-align:center;color:#6b7280;font-weight:800;font-size:13px;}" +
      ".yd245-mb-top-switch{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:10px;}" +
      ".yd245-mb-switch-btn{border:1.5px solid #dc2626;border-radius:10px;padding:9px 10px;font-size:12.5px;font-weight:900;cursor:pointer;background:#fff;color:#dc2626;}" +
      ".yd245-mb-switch-btn.active{background:#dc2626;color:#fff;}" +
      ".yd245-mb-hero{background:linear-gradient(135deg,#16a34a 0%,#22c55e 100%);color:#fff;border-radius:14px;padding:14px;margin-bottom:10px;}" +
      ".yd245-ci-banner{background:linear-gradient(135deg,#ef4444 0%,#f97316 100%);color:#fff;border-radius:14px;padding:14px;margin-bottom:10px;}" +
      ".yd245-ci-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:8px;}" +
      ".yd245-ci-day{background:#fff;border-radius:12px;padding:10px 6px;text-align:center;border:1.5px solid transparent;}" +
      ".yd245-ci-day.claimed{border-color:#16a34a;background:#f0fdf4;}" +
      ".yd245-ci-day.next{border-color:#f59e0b;}" +
      ".yd245-ci-coin{width:34px;height:34px;line-height:34px;border-radius:999px;background:#facc15;color:#92400e;font-weight:900;margin:6px auto;}" +
      ".yd245-ci-day7{background:#fff;border-radius:12px;padding:12px;display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;}" +
      ".yd245-ci-claim-btn,.yd245-na-primary-btn,.yd245-ir-btn-on{width:100%;border:none;border-radius:999px;padding:11px 14px;background:linear-gradient(90deg,#16a34a,#22c55e);color:#fff;font-size:13.5px;font-weight:900;cursor:pointer;}" +
      ".yd245-ci-claim-btn:disabled,.yd245-ir-btn-off{width:100%;border:none;border-radius:999px;padding:10px 14px;background:#d1d5db;color:#fff;font-size:13.5px;font-weight:900;}" +
      ".yd245-gc-hero{background:linear-gradient(135deg,#16a34a 0%,#22c55e 100%);color:#fff;border-radius:14px 14px 0 0;padding:14px 16px;font-size:14px;font-weight:900;}" +
      ".yd245-gc-box{border-radius:0 0 14px 14px;}" +
      ".yd245-gc-input{width:100%;box-sizing:border-box;border:1px solid #e5e7eb;background:#f3f4f6;color:#111827;border-radius:10px;padding:11px 12px;font-size:13.5px;margin:10px 0 12px;outline:none;}" +
      ".yd245-ir-banner{background:linear-gradient(135deg,#f97316 0%,#fb923c 55%,#fdba74 100%);border-radius:14px;padding:16px;color:#fff;margin-bottom:10px;}" +
      ".yd245-ir-banner-title{font-size:17px;font-weight:900;margin-bottom:6px;}" +
      ".yd245-ir-banner-date{font-size:12.5px;font-weight:800;}" +
      ".yd245-ir-quick-row{display:grid;grid-template-columns:1fr 1fr;gap:10px;}" +
      ".yd245-ir-quick-btn{border:none;background:transparent;display:flex;flex-direction:column;align-items:center;gap:6px;cursor:pointer;color:#374151;font-size:12.5px;font-weight:800;}" +
      ".yd245-ir-quick-icon{width:44px;height:44px;border-radius:12px;display:flex;align-items:center;justify-content:center;font-size:20px;}" +
      ".yd245-ir-card{padding:0;overflow:hidden;}" +
      ".yd245-ir-top{display:flex;align-items:center;justify-content:space-between;padding-right:14px;}" +
      ".yd245-ir-ribbon{background:linear-gradient(90deg,#16a34a,#22c55e);color:#fff;display:inline-flex;align-items:center;gap:8px;padding:7px 14px 7px 12px;border-bottom-right-radius:14px;font-size:13px;font-weight:900;}" +
      ".yd245-ir-badge{display:inline-flex;align-items:center;justify-content:center;min-width:20px;height:20px;padding:0 5px;border-radius:999px;background:#fff;color:#16a34a;font-size:11px;font-weight:900;}" +
      ".yd245-ir-amt{font-size:14.5px;font-weight:900;color:#f59e0b;}" +
      ".yd245-ir-body{padding:10px 14px 14px;}" +
      ".yd245-ir-line{display:flex;align-items:center;justify-content:space-between;background:#f1f5f9;border-radius:6px;padding:7px 12px;margin-bottom:6px;font-size:12.5px;font-weight:700;}" +
      ".yd245-ir-prog{display:grid;grid-template-columns:1fr 1fr;text-align:center;padding:10px 0 12px;}" +
      ".yd245-na-bonus-tabs{display:grid;grid-template-columns:1fr 1fr 1fr;background:#fff;border-bottom:1px solid #e5e7eb;}" +
      ".yd245-na-bonus-tab{border:none;background:transparent;padding:11px 6px;font-size:12.5px;font-weight:800;color:#4b5563;cursor:pointer;border-bottom:2px solid transparent;}" +
      ".yd245-na-bonus-tab.active{color:#16a34a;border-bottom-color:#16a34a;font-weight:900;}" +
      ".yd245-na-bonus-card{display:flex;align-items:center;justify-content:space-between;gap:10px;}" +
      ".yd245-na-claim-btn{background:#16a34a;color:#fff;border:none;border-radius:999px;padding:7px 14px;font-size:12px;font-weight:900;cursor:pointer;}" +
      ".yd245-na-badge-done{background:#f3f4f6;color:#9ca3af;border-radius:999px;padding:6px 12px;font-size:12px;font-weight:800;}" +
      ".yd245-na-link-box{background:#f4f6f8;border:1px solid #e5e7eb;border-radius:10px;padding:10px 12px;font-size:12px;word-break:break-all;margin:10px 0 12px;}" +
      ".yd245-na-tg-btn{display:block;width:100%;text-align:center;text-decoration:none;background:#0284c7;color:#fff;border-radius:999px;padding:11px 16px;font-size:13.5px;font-weight:900;margin-top:8px;}" +
      "#yd245PickerModal{position:fixed;inset:0;z-index:2147483647;background:rgba(0,0,0,.5);display:none;align-items:flex-end;justify-content:center;}" +
      "#yd245PickerSheet{width:100%;max-width:480px;background:#fff;color:#111827;border-radius:16px 16px 0 0;overflow:hidden;}" +
      ".yd245-na-picker-head{display:flex;align-items:center;justify-content:space-between;padding:12px 16px;border-bottom:1px solid #f1f5f9;font-size:14px;font-weight:800;}" +
      ".yd245-na-wheel-list{max-height:220px;overflow-y:auto;padding:10px 14px 16px;display:flex;flex-direction:column;gap:6px;}" +
      ".yd245-na-wheel-item{width:100%;border:none;background:transparent;padding:11px 12px;border-radius:10px;display:flex;align-items:center;justify-content:space-between;font-size:15px;font-weight:700;color:#111827;cursor:pointer;}" +
      ".yd245-na-wheel-item.active{background:#dcfce7;color:#15803d;font-weight:900;}";
  }

  function ensurePickerModal() {
    var modal = document.getElementById("yd245PickerModal");
    if (modal) return modal;
    modal = document.createElement("div");
    modal.id = "yd245PickerModal";
    modal.innerHTML =
      '<div id="yd245PickerSheet">' +
      '  <div class="yd245-na-picker-head">' +
      '    <button id="yd245PickerCancel" type="button" style="background:none;border:none;color:#6b7280;font-weight:700;font-size:14px;padding:4px 8px;cursor:pointer;">ပယ်</button>' +
      '    <span>ရက်စွဲကိုရွေးချယ်ပါ။</span>' +
      '    <button id="yd245PickerOk" type="button" style="background:none;border:none;color:#16a34a;font-weight:900;font-size:14px;padding:4px 8px;cursor:pointer;">အတည်ပြု</button>' +
      "  </div>" +
      '  <div id="yd245PickerList" class="yd245-na-wheel-list"></div>' +
      "</div>";
    document.body.appendChild(modal);
    modal.addEventListener("click", function (ev) { if (ev.target === modal) window.yd245CloseDatePicker(); });
    document.getElementById("yd245PickerCancel").addEventListener("click", function (ev) { ev.stopPropagation(); window.yd245CloseDatePicker(); });
    document.getElementById("yd245PickerOk").addEventListener("click", function (ev) { ev.stopPropagation(); window.yd245ConfirmDatePicker(); });
    return modal;
  }

  function syncPickerModal() {
    var modal = ensurePickerModal();
    if (!state.pickerOpen) { modal.style.display = "none"; return; }
    modal.style.display = "flex";
    var listEl = document.getElementById("yd245PickerList");
    var pastDates = getPastDatesList(30);
    var selectedObj = pastDates.find(function (item) { return item.iso === state.tempDateIso; }) || pastDates[0];
    listEl.innerHTML = pastDates.map(function (item) {
      var active = item.iso === (selectedObj && selectedObj.iso);
      return '<button type="button" data-iso="' + item.iso + '" class="yd245-na-wheel-item ' + (active ? "active" : "") + '"><span>' + item.year + "</span><span>" + item.month + "</span><span>" + item.day + "</span><span>(" + item.dot + ")</span></button>";
    }).join("");
    listEl.querySelectorAll(".yd245-na-wheel-item").forEach(function (btn) {
      btn.addEventListener("click", function (ev) {
        ev.stopPropagation();
        state.tempDateIso = this.getAttribute("data-iso") || state.tempDateIso;
        syncPickerModal();
      });
    });
  }

  function getEarnedBonusList() {
    var items = [];
    state.bonuses.forEach(function (b) {
      if ((b.status || "pending") === "claimed") {
        items.push({ title: String(b.title || "အေးဂျင့်ဘောနက်"), amount: Number(b.amount || 0) });
      }
    });
    Object.keys(state.inviteClaims || {}).forEach(function (k) {
      var rec = state.inviteClaims[k] || {};
      items.push({ title: "ဖိတ်ခေါ်ဆုကြေး - ဆု (" + k + ")", amount: Number(rec.reward || 0) });
    });
    state.giftClaims.forEach(function (gr) {
      items.push({ title: "လက်ဆောင်ကုဒ် (" + String(gr.code || "") + ")", amount: Number(gr.amount || 0) });
    });
    return items;
  }

  function renderMyBonusesAndCheckinView(isGiftTab) {
    var todayIso = formatIsoYmd(getTodayDateObj());
    var todayDep = getMyDepositForDate(todayIso);
    var alreadyClaimedToday = state.checkin.lastClaimDate === todayIso;
    var nextDayIndex = Math.min(Number(state.checkin.streakCount || 0), 6);
    var nextRewardObj = CHECKIN_REWARDS[nextDayIndex];
    var canCheckinToday = !alreadyClaimedToday && nextDayIndex < 7 && todayDep >= DAILY_CHECKIN_MIN_DEPOSIT;
    var earnedList = getEarnedBonusList();
    var grandTotalBonus = earnedList.reduce(function (a, x) { return a + Number(x.amount || 0); }, 0) + Number(state.checkin.totalCollected || 0);
    var earnedHtml = earnedList.length
      ? earnedList.slice(0, 6).map(function (it) { return '<div class="yd245-na-member-line"><span>' + it.title + '</span><strong style="color:#16a34a;">' + formatKyat(it.amount) + "</strong></div>"; }).join("")
      : '<div style="font-size:12px;text-align:center;">ရရှိထားသော ဘောနက်စာရင်း မရှိသေးပါ။</div>';
    var topSwitchHtml = '<div class="yd245-mb-top-switch"><button type="button" class="yd245-mb-switch-btn ' + (!isGiftTab ? "active" : "") + '" onclick="yd245OpenMyBonuses()">နေ့စဉ် ဘောနက်</button><button type="button" class="yd245-mb-switch-btn ' + (isGiftTab ? "active" : "") + '" onclick="yd245OpenGiftCode()">လက်ဆောင်ကုဒ်</button></div>';

    if (isGiftTab) {
      var giftHistHtml = state.giftClaims.length
        ? state.giftClaims.map(function (gr) { return '<div class="yd245-na-bonus-card"><div><div style="font-size:13.5px;font-weight:900;color:#16a34a;">အောင်မြင်စွာရယူသည်</div><div style="font-size:12px;color:#4b5563;">ကုဒ်: <strong>' + String(gr.code || "") + "</strong> " + String(gr.claimedAt || "") + '</div></div><strong style="color:#f59e0b;">' + formatKyat(gr.amount || 0) + "</strong></div>"; }).join("")
        : '<div class="yd245-na-empty">မရှိတော့ပါ။</div>';
      return (
        '<div class="yd245-na-header"><button type="button" onclick="yd245BackToMainAgent()" style="background:none;border:none;color:#fff;font-size:18px;font-weight:900;cursor:pointer;">&lt;</button><strong>လက်ဆောင်ကုဒ်</strong><button type="button" onclick="yd245CloseAgent()" style="background:none;border:none;color:#fff;font-size:18px;font-weight:900;cursor:pointer;">&times;</button></div>' +
        '<div class="yd245-na-scroll">' + topSwitchHtml +
        '<div class="yd245-gc-hero">မင်္ဂလာပါ လေးစားအပ်ပါသော အဖွဲ့ဝင်များ။</div>' +
        '<div class="yd245-gc-box"><div style="font-size:13.5px;font-weight:900;">လက်ဆောင်လဲလှယ်ကုဒ် ထည့်ပါ။</div><input id="yd245GiftCodeInput" type="text" class="yd245-gc-input" value="' + String(state.giftInput || "").replace(/"/g, "&quot;") + '" oninput="yd245OnGiftCodeInput(this.value)" /><button type="button" class="yd245-na-primary-btn" onclick="yd245RedeemGiftCode()">လက်ခံသည်။</button></div>' +
        '<div class="yd245-na-sub-title">မှတ်တမ်း</div>' + giftHistHtml + "</div>"
      );
    }

    var days6Html = CHECKIN_REWARDS.slice(0, 6).map(function (item) {
      var idx = item.day - 1;
      var isClaimed = idx < Number(state.checkin.streakCount || 0);
      var isNext = !isClaimed && idx === nextDayIndex;
      return '<div class="yd245-ci-day ' + (isClaimed ? "claimed" : (isNext ? "next" : "")) + '"><div style="font-size:13px;font-weight:900;">' + formatKyat(item.amount) + '</div><div class="yd245-ci-coin">' + (isClaimed ? "✓" : item.day) + '</div><div style="font-size:12px;font-weight:800;color:#4b5563;">' + item.day + " နေ့</div></div>";
    }).join("");
    var day7Item = CHECKIN_REWARDS[6];
    var day7Claimed = Number(state.checkin.streakCount || 0) >= 7;

    return (
      '<div class="yd245-na-header"><button type="button" onclick="yd245BackToMainAgent()" style="background:none;border:none;color:#fff;font-size:18px;font-weight:900;cursor:pointer;">&lt;</button><strong>မိမိဘောနက်များ</strong><button type="button" onclick="yd245CloseAgent()" style="background:none;border:none;color:#fff;font-size:18px;font-weight:900;cursor:pointer;">&times;</button></div>' +
      '<div class="yd245-na-scroll">' + topSwitchHtml +
      '<div class="yd245-mb-hero"><div style="font-size:12px;font-weight:700;">စုစုပေါင်းဘောနက်</div><div style="font-size:24px;font-weight:900;margin-top:4px;">' + formatKyat(grandTotalBonus) + '</div><div style="margin-top:8px;background:rgba(255,255,255,.18);border-radius:10px;padding:8px 10px;">' + earnedHtml + "</div></div>" +
      '<div class="yd245-ci-banner"><div style="font-size:16px;font-weight:900;">နေ့စဉ် Check-in ဘောနက်</div><div style="font-size:12px;margin-top:4px;">ယနေ့ ငွေသွင်း K5,000 ရှိမှ ဝင်ယူနိုင်သည်။ (' + Number(state.checkin.streakCount || 0) + "/7 ရက်)</div></div>" +
      '<div class="yd245-ci-grid">' + days6Html + "</div>" +
      '<div class="yd245-ci-day7"><strong>7 နေ့ ' + (day7Claimed ? "(ရရှိပြီး)" : "") + "</strong><strong>" + formatKyat(day7Item.amount) + "</strong></div>" +
      '<button type="button" class="yd245-ci-claim-btn" ' + (canCheckinToday ? "" : "disabled") + ' onclick="yd245ClaimDailyCheckin()">' +
      (alreadyClaimedToday ? "ဒီနေ့ Check-in ယူပြီးပါပြီ" : (day7Claimed ? "ပြီးဆုံးပါပြီ" : (canCheckinToday ? "Check-in ဝင်ယူမည် (" + formatKyat(nextRewardObj.amount) + ")" : "ယနေ့ ငွေသွင်း 5,000 လိုအပ်သည်"))) +
      "</button></div>"
    );
  }

  function renderInviteRewardView() {
    var totalInvites = state.members.length;
    var subModalHtml = "";
    if (state.inviteSubModal === "rules" || state.inviteSubModal === "records") {
      var body = state.inviteSubModal === "rules"
        ? "၁။ ဖိတ်ခေါ်လင့်မှ မန်ဘာသစ် ဖိတ်ပါ။<br>၂။ သတ်မှတ် ငွေသွင်းပြည့်ပါက ဆုကြေးယူနိုင်သည်။"
        : (Object.keys(state.inviteClaims || {}).map(function (k) {
            var r = state.inviteClaims[k] || {};
            return '<div style="padding:6px 0;border-bottom:1px solid #f1f5f9;display:flex;justify-content:space-between;"><span>ဆု (' + k + ")</span><strong>" + formatKyat(r.reward || 0) + "</strong></div>";
          }).join("") || '<div style="text-align:center;color:#6b7280;">မှတ်တမ်းမရှိသေးပါ။</div>');
      subModalHtml = '<div style="position:fixed;inset:0;z-index:2147483647;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;padding:16px;" onclick="yd245CloseInviteSubModal()"><div style="background:#fff;border-radius:14px;max-width:420px;width:100%;padding:16px;color:#111827;" onclick="event.stopPropagation()"><div style="display:flex;justify-content:space-between;margin-bottom:10px;"><strong>အသေးစိတ်</strong><button type="button" onclick="yd245CloseInviteSubModal()" style="background:none;border:none;font-size:18px;font-weight:900;color:#dc2626;cursor:pointer;">&times;</button></div><div style="font-size:13px;">' + body + "</div></div></div>";
    }
    var cardsHtml = INVITE_TIERS.map(function (t) {
      var qualified = state.members.filter(function (m) { return Number((m && m.deposit) || 0) >= t.minDeposit; }).length;
      var isClaimed = Boolean(state.inviteClaims[String(t.tier)]);
      var canClaim = !isClaimed && totalInvites >= t.invites && qualified >= t.invites;
      return (
        '<div class="yd245-ir-card"><div class="yd245-ir-top"><div class="yd245-ir-ribbon"><span>ဆု</span><span class="yd245-ir-badge">' + t.tier + '</span></div><div class="yd245-ir-amt">' + formatKyat(t.reward) + "</div></div>" +
        '<div class="yd245-ir-body"><div class="yd245-ir-line"><span>ဖိတ်ခေါ်ဦးရေ</span><strong>' + t.invites + '</strong></div><div class="yd245-ir-line"><span>ငွေဖြည့်ပမာဏ</span><strong style="color:#ef4444;">' + formatKyat(t.minDeposit) + "</strong></div>" +
        '<div class="yd245-ir-prog"><div><strong>' + Math.min(totalInvites, t.invites) + "/" + t.invites + '</strong><div style="font-size:12px;color:#6b7280;">ဖိတ်ခေါ်</div></div><div><strong>' + Math.min(qualified, t.invites) + "/" + t.invites + '</strong><div style="font-size:12px;color:#6b7280;">ငွေသွင်း</div></div></div>' +
        (isClaimed ? '<button type="button" class="yd245-ir-btn-off" disabled>ရရှိခဲ့သည်။</button>' : (canClaim ? '<button type="button" class="yd245-ir-btn-on" onclick="yd245ClaimInviteTier(' + t.tier + ')">ယူမည်</button>' : '<button type="button" class="yd245-ir-btn-off" disabled>မပြည့်သေးပါ</button>')) +
        "</div></div>"
      );
    }).join("");
    return (
      '<div class="yd245-na-header"><button type="button" onclick="yd245BackToMainAgent()" style="background:none;border:none;color:#fff;font-size:18px;font-weight:900;cursor:pointer;">&lt;</button><strong>ဖိတ်ခေါ်ဆုကြေး</strong><button type="button" onclick="yd245CloseAgent()" style="background:none;border:none;color:#fff;font-size:18px;font-weight:900;cursor:pointer;">&times;</button></div>' +
      '<div class="yd245-na-scroll"><div class="yd245-ir-banner"><div class="yd245-ir-banner-title">သူငယ်ချင်းဖိတ်ခေါ်ပြီးငွေသွင်းပါ</div><div class="yd245-ir-banner-date">2025-10-15 - 2030-10-16</div></div>' +
      '<div class="yd245-ir-quick-row"><button type="button" class="yd245-ir-quick-btn" onclick="yd245OpenInviteSubModal(\'rules\')"><span class="yd245-ir-quick-icon" style="background:#dbeafe;">📜</span><span>စည်းမျဉ်း</span></button><button type="button" class="yd245-ir-quick-btn" onclick="yd245OpenInviteSubModal(\'records\')"><span class="yd245-ir-quick-icon" style="background:#dcfce7;">🧾</span><span>မှတ်တမ်း</span></button></div>' +
      cardsHtml + "</div>" + subModalHtml
    );
  }

  function renderInviteView() {
    var link = getInviteLink();
    var code = getInviteCode();
    var playerId = getCurrentPlayerId();
    var tgUrl = "https://t.me/share/url?url=" + encodeURIComponent(link) + "&text=" + encodeURIComponent("YD245 lottery ဖိတ်ခေါ်လင့် (ID: " + playerId + ")");
    return (
      '<div class="yd245-na-header"><button type="button" onclick="yd245BackToMainAgent()" style="background:none;border:none;color:#fff;font-size:18px;font-weight:900;cursor:pointer;">&lt;</button><strong>ဖိတ်ခေါ်လင့်</strong><button type="button" onclick="yd245CloseAgent()" style="background:none;border:none;color:#fff;font-size:18px;font-weight:900;cursor:pointer;">&times;</button></div>' +
      '<div class="yd245-na-scroll">' +
      '<div class="yd245-na-stat-card"><div style="font-size:13.5px;font-weight:900;">ကိုယ်ပိုင် ဖိတ်ခေါ်လင့် (ID: ' + playerId + ')</div><div class="yd245-na-link-box">' + link + '</div><div style="font-size:12px;margin-bottom:10px;">ကုဒ်: <strong>' + code + '</strong></div><button type="button" class="yd245-na-primary-btn" onclick="yd245CopyInviteLinkNow()">လင့်ခ် ကူးယူမည်</button><a class="yd245-na-tg-btn" href="' + tgUrl + '" target="_blank" rel="noopener noreferrer">Telegram တွင် မျှဝေရန်</a></div>' +
      '</div>'
    );
  }

  function renderBonusView() {
    var filtered = state.bonuses.filter(function (b) { return (b.status || "pending") === state.bonusTab; });
    var listHtml = filtered.length
      ? filtered.map(function (b) {
          var status = b.status || "pending";
          var act = status === "pending"
            ? '<button type="button" class="yd245-na-claim-btn" onclick="yd245ClaimBonus(\'' + String(b.id) + '\')">ယူမယ်</button>'
            : '<span class="yd245-na-badge-done">' + (status === "claimed" ? "ရရှိခဲ့သည်။" : "သက်တမ်းကုန်ပြီ။") + "</span>";
          return '<div class="yd245-na-bonus-card"><div><div style="font-size:15px;font-weight:900;color:#16a34a;">K' + Number(b.amount || 0) + '</div><div style="font-size:13px;font-weight:800;">' + String(b.title || "ဘောနက်") + '</div><div style="font-size:11px;color:#6b7280;">' + String(b.time || formatNowStamp()) + "</div></div>" + act + "</div>";
        }).join("")
      : '<div class="yd245-na-empty">ဒေတာမရှိပါ။</div>';
    return (
      '<div class="yd245-na-header"><button type="button" onclick="yd245BackToMainAgent()" style="background:none;border:none;color:#fff;font-size:18px;font-weight:900;cursor:pointer;">&lt;</button><strong>အေးဂျင့်ဘောနက်များ</strong><button type="button" onclick="yd245CloseAgent()" style="background:none;border:none;color:#fff;font-size:18px;font-weight:900;cursor:pointer;">&times;</button></div>' +
      '<div class="yd245-na-bonus-tabs"><button type="button" class="yd245-na-bonus-tab ' + (state.bonusTab === "pending" ? "active" : "") + '" onclick="yd245SetBonusTab(\'pending\')">စောင့်ဆိုင်း</button><button type="button" class="yd245-na-bonus-tab ' + (state.bonusTab === "claimed" ? "active" : "") + '" onclick="yd245SetBonusTab(\'claimed\')">ရရှိပြီး</button><button type="button" class="yd245-na-bonus-tab ' + (state.bonusTab === "expired" ? "active" : "") + '" onclick="yd245SetBonusTab(\'expired\')">ကုန်ဆုံး</button></div>' +
      '<div class="yd245-na-scroll">' + listHtml + "</div>"
    );
  }

  function getFilteredMembers() {
    var q = String(state.searchId || "").trim().toLowerCase();
    if (!q) return state.members;
    return state.members.filter(function (m) {
      var idTxt = String((m && m.id) || "").toLowerCase();
      var phTxt = String((m && m.phone) || "").toLowerCase();
      return idTxt.indexOf(q) >= 0 || phTxt.indexOf(q) >= 0;
    });
  }

  function buildMainDynamicHtml() {
    var s = calcSummary(state.members, state.selectedDateIso);
    var visibleMembers = getFilteredMembers();
    var membersHtml = visibleMembers.length
      ? visibleMembers.map(function (m) {
          var viaLabel = m.joinType === "link" ? "လင့်မှဝင်" : "ကုတ်မှဝင်";
          var phLabel = m.phone ? " (" + String(m.phone) + ")" : "";
          return '<div class="yd245-na-member-card"><div class="yd245-na-member-id"><span>ID: ' + String(m.id || "-") + phLabel + '</span><span class="yd245-na-member-badge">' + viaLabel + '</span></div><div class="yd245-na-member-line"><span>ငွေသွင်း</span><strong>' + Number(m.deposit || 0) + '</strong></div><div class="yd245-na-member-line"><span>လောင်းကြေး</span><strong>' + Number(m.bet || 0) + '</strong></div><div class="yd245-na-member-line"><span>ကော်မရှင်</span><strong>' + Number(m.commission || 0) + "</strong></div></div>";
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

    var toastHtml = state.toastMsg ? '<div style="position:fixed;top:15%;left:50%;transform:translateX(-50%);z-index:2147483647;background:rgba(17,24,39,.94);color:#fff;padding:8px 14px;border-radius:10px;font-size:12.5px;font-weight:800;">' + state.toastMsg + "</div>" : "";
    if (state.view === "bonus") { wrap.innerHTML = '<div id="yd245NewAgentPanel" onclick="event.stopPropagation()">' + renderBonusView() + toastHtml + "</div>"; syncPickerModal(); return; }
    if (state.view === "invite") { wrap.innerHTML = '<div id="yd245NewAgentPanel" onclick="event.stopPropagation()">' + renderInviteView() + toastHtml + "</div>"; syncPickerModal(); return; }
    if (state.view === "inviteReward") { wrap.innerHTML = '<div id="yd245NewAgentPanel" onclick="event.stopPropagation()">' + renderInviteRewardView() + toastHtml + "</div>"; syncPickerModal(); return; }
    if (state.view === "myBonuses" || state.view === "giftCode") {
      wrap.innerHTML = '<div id="yd245NewAgentPanel" onclick="event.stopPropagation()">' + renderMyBonusesAndCheckinView(state.view === "giftCode") + toastHtml + "</div>";
      syncPickerModal();
      return;
    }

    var dateBtnText = getDisplayDateLabel(state.selectedDateIso);
    var dyn = buildMainDynamicHtml();

    wrap.innerHTML =
      '<div id="yd245NewAgentPanel" onclick="event.stopPropagation()">' +
      '  <div class="yd245-na-header"><strong>YD245 အေးဂျင့်</strong><button type="button" onclick="yd245CloseAgent()" style="background:none;border:none;color:#fff;font-size:20px;font-weight:900;cursor:pointer;">&times;</button></div>' +
      '  <div class="yd245-na-scroll">' +
      '    <div class="yd245-na-comm-box"><div class="yd245-na-hero-grid"><button type="button" class="yd245-na-invite-corner-btn" onclick="yd245OpenInviteLink()">ဖိတ်ခေါ်လင့်<br>ကူးမည်</button><div class="yd245-na-hero-center"><div class="yd245-na-comm-title">ကော်မရှင်</div><div id="yd245NaCommVal" class="yd245-na-comm-val">' + dyn.commVal + '</div><button type="button" class="yd245-na-date-btn" onclick="yd245OpenDatePicker()"><span>' + dateBtnText + '</span><span>▾</span></button></div><div aria-hidden="true"></div></div>' +
      '      <div class="yd245-na-search-row"><input id="yd245AgentIdSearch" type="text" class="yd245-na-search-input" placeholder="ID သို့မဟုတ် ဖုန်း ရိုက်ရှာပါ..." value="' + String(state.searchId || "").replace(/"/g, "&quot;") + '" oninput="yd245OnSearchIdInput(this.value)" />' + (state.searchId ? '<button type="button" class="yd245-na-search-clear" onclick="yd245ClearSearchId()">&times;</button>' : "") + "</div></div>" +
      '    <div class="yd245-na-action-row"><button type="button" class="yd245-na-bonus-corner-btn" onclick="yd245OpenAgentBonus()">အေးဂျင့်<br>ဘောနက်များ</button><button type="button" class="yd245-na-inv-reward-btn" onclick="yd245OpenInviteReward()">ဖိတ်ခေါ်ဆုကြေး</button><button type="button" class="yd245-na-mybonus-btn" onclick="yd245OpenMyBonuses()">မိမိဘောနက်များ</button></div>' +
      '    <div id="yd245NaMainDynamic">' + dyn.statsHtml + "</div>" +
      "  </div>" + toastHtml + "</div>";
    syncPickerModal();
  }

  window.yd245GetInviteLink = getInviteLink;
  window.yd245SyncAgentMembers = syncMembersFromServer;
  window.yd245SetAgentMembers = function (list) {
    var todayIso = formatIsoYmd(getTodayDateObj());
    var clean = (Array.isArray(list) ? list : []).map(function (x) { return normalizeMember(x, todayIso); }).filter(Boolean);
    saveMembers(clean);
    state.members = clean;
    if (state.open && state.view === "main") updateMainDynamicSections();
  };
  window.yd245OnSearchIdInput = function (v) {
    state.searchId = String(v || "");
    updateMainDynamicSections();
  };
  window.yd245ClearSearchId = function () {
    state.searchId = "";
    renderView();
  };
  window.yd245OpenAgent = function () {
    state.open = true;
    state.view = "main";
    state.inviteSubModal = "";
    state.selectedDateIso = formatIsoYmd(getTodayDateObj());
    reloadAccountState();
    renderView();
    syncMembersFromServer();
  };
  window.yd245CloseAgent = function () { state.open = false; state.pickerOpen = false; state.inviteSubModal = ""; renderView(); };
  window.yd245OpenInviteLink = function () { copyLinkText(getInviteLink()); state.view = "invite"; renderView(); };
  window.yd245CopyInviteLinkNow = function () { copyLinkText(getInviteLink()); };
  window.yd245OpenAgentBonus = function () { state.view = "bonus"; state.bonusTab = "pending"; reloadAccountState(); renderView(); };
  window.yd245OpenMyBonuses = function () { state.view = "myBonuses"; renderView(); };
  window.yd245OpenGiftCode = function () { state.view = "giftCode"; renderView(); };
  window.yd245OnGiftCodeInput = function (v) { state.giftInput = String(v || ""); };
  window.yd245RedeemGiftCode = function () {
    var inp = document.getElementById("yd245GiftCodeInput");
    var code = String((inp ? inp.value : state.giftInput) || "").trim().toUpperCase();
    if (!code) return showToast("လက်ဆောင်ကုဒ် ထည့်ပါ။");
    if (state.giftClaims.some(function (x) { return String(x.code || "").toUpperCase() === code; })) return showToast("ရယူပြီးပါပြီ။");
    var cfg = GIFT_CODES[code];
    if (!cfg || Number(cfg.amount || 0) <= 0) return showToast("ကုဒ် မှားယွင်းနေပါသည်။");
    state.giftClaims.unshift({ code: code, amount: Number(cfg.amount), claimedAt: formatNowStamp() });
    saveGiftClaims(state.giftClaims);
    creditMyAccountDirect(cfg.amount);
    state.giftInput = "";
    showToast("လက်ဆောင်ကုဒ် " + formatKyat(cfg.amount) + " ရရှိပါပြီ!");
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
    showToast(dayObj.day + " နေ့ ဘောနက် ရရှိပါပြီ!");
  };
  window.yd245OpenInviteReward = function () { state.view = "inviteReward"; state.inviteSubModal = ""; renderView(); };
  window.yd245OpenInviteSubModal = function (k) { state.inviteSubModal = k || ""; renderView(); };
  window.yd245CloseInviteSubModal = function () { state.inviteSubModal = ""; renderView(); };
  window.yd245ClaimInviteTier = function (tierNum) {
    var t = INVITE_TIERS.find(function (x) { return Number(x.tier) === Number(tierNum); });
    if (!t || state.inviteClaims[String(t.tier)]) return;
    var qualified = state.members.filter(function (m) { return Number((m && m.deposit) || 0) >= t.minDeposit; }).length;
    if (state.members.length < t.invites || qualified < t.invites) return showToast("သတ်မှတ်ချက် မပြည့်သေးပါ");
    state.inviteClaims[String(t.tier)] = { claimedAt: formatNowStamp(), reward: t.reward };
    saveInviteClaims(state.inviteClaims);
    creditMyAccountDirect(t.reward);
    showToast("ဆု (" + t.tier + ") ရရှိပြီးပါပြီ");
  };
  window.yd245BackToMainAgent = function () { state.view = "main"; state.inviteSubModal = ""; renderView(); };
  window.yd245SetBonusTab = function (tab) { state.bonusTab = tab; renderView(); };
  window.yd245ClaimBonus = function (id) {
    var credited = 0;
    state.bonuses.forEach(function (b) {
      if (String(b.id) === String(id) && (b.status || "pending") === "pending") {
        b.status = "claimed";
        b.claimedTime = formatNowStamp();
        credited += Number(b.amount || 0);
      }
    });
    saveBonuses(state.bonuses);
    if (credited > 0) creditMyAccountDirect(credited);
    state.bonusTab = "claimed";
    renderView();
  };
  window.yd245OpenDatePicker = function () { state.pickerOpen = true; syncPickerModal(); };
  window.yd245CloseDatePicker = function () { state.pickerOpen = false; syncPickerModal(); };
  window.yd245ConfirmDatePicker = function () { if (state.tempDateIso) state.selectedDateIso = state.tempDateIso; state.pickerOpen = false; renderView(); };

  function isAgentTrigger(target) {
    var el = target && target.closest ? target.closest("button, div, span, a, [role='button']") : target;
    if (!el || (el.closest && (el.closest("#yd245NewAgentWrap") || el.closest("#yd245PickerModal")))) return false;
    if (el.getAttribute && el.getAttribute("data-action") === "open-agent") return true;
    if (el.id === "yd245BottomPromoBtn") return true;
    var txt = String(el.textContent || "").replace(/\s+/g, " ").trim();
    return txt === "အေးဂျင့်" || txt === "ပရိုမိုးရှင်း" || txt === "ပရိုမိုးရှင်း:";
  }

  var lastAgentOpenAt = 0;
  function handleAgentTrigger(ev) {
    if (!isAgentTrigger(ev.target)) return;
    ev.preventDefault();
    ev.stopPropagation();
    if (typeof ev.stopImmediatePropagation === "function") ev.stopImmediatePropagation();
    var now = Date.now();
    if (now - lastAgentOpenAt < 250) return;
    lastAgentOpenAt = now;
    window.yd245OpenAgent();
  }

  document.addEventListener("click", handleAgentTrigger, true);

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
