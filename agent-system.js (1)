(function () {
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

  // လက်ဆောင်ကုဒ်များ (ကိုယ်ကြိုက်တဲ့ ကုဒ်နဲ့ ဆုကြေး ထပ်တိုး/ပြင်လို့ရတယ်)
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
    return (
      d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate())
    );
  }

  function formatNowStamp() {
    var d = new Date();
    return (
      d.getFullYear() +
      "-" +
      pad2(d.getMonth() + 1) +
      "-" +
      pad2(d.getDate()) +
      " " +
      pad2(d.getHours()) +
      ":" +
      pad2(d.getMinutes()) +
      ":" +
      pad2(d.getSeconds())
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
    var y = new Date(t.getFullYear(), t.getMonth(), t.getDate() - 1);
    return formatIsoYmd(y);
  }

  function getPastDatesList(daysBack) {
    var limit = daysBack || 30;
    var todayObj = getTodayDateObj();
    var list = [];
    for (var i = 1; i <= limit; i++) {
      var dt = new Date(
        todayObj.getFullYear(),
        todayObj.getMonth(),
        todayObj.getDate() - i
      );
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

  function getInviteCode() {
    return "yd245lottery77357252937494";
  }

  function getInviteLink() {
    var code = getInviteCode();
    var origin =
      window.location.protocol === "http:" ||
      window.location.protocol === "https:"
        ? window.location.origin
        : "http://localhost:7700";
    return (
      origin + "/#/register?invitationCode=" + encodeURIComponent(code)
    );
  }

  function loadJson(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      if (raw) {
        var data = JSON.parse(raw);
        if (data !== null && data !== undefined) return data;
      }
    } catch (e) {}
    return fallback;
  }

  function saveJson(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch (e) {}
  }

  function loadMembers() {
    var d = loadJson(STORAGE_KEY, []);
    return Array.isArray(d) ? d : [];
  }

  function saveMembers(list) {
    saveJson(STORAGE_KEY, list);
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

  function saveMyDeposits(obj) {
    saveJson(MY_DEPOSITS_KEY, obj);
  }

  function getMyDepositForDate(iso) {
    var map = loadMyDeposits();
    return Number(map[iso] || 0);
  }

  function loadCheckinState() {
    var d = loadJson(CHECKIN_STATE_KEY, null);
    if (!d || typeof d !== "object") {
      return {
        streakCount: 0,
        lastClaimDate: "",
        totalCollected: 0,
        claimedDays: []
      };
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

    if (typeof window.yd245CreditAccountBalance === "function") {
      try {
        window.yd245CreditAccountBalance(amt);
      } catch (e) {}
    }

    if (typeof window.currentUserBalance === "number") {
      window.currentUserBalance = formatCommNum(window.currentUserBalance + amt);
    }

    var keys = [
      "playerBalance",
      "userBalance",
      "walletBalance",
      "accountBalance",
      "balance",
      "yd245_balance"
    ];
    for (var k = 0; k < keys.length; k++) {
      try {
        var raw = localStorage.getItem(keys[k]);
        if (raw !== null && raw !== "") {
          var num = Number(String(raw).replace(/[^0-9.-]/g, ""));
          if (!isNaN(num)) {
            localStorage.setItem(keys[k], String(formatCommNum(num + amt)));
          }
        }
      } catch (e) {}
    }

    var sels = [
      "#userBalance",
      "#playerBalance",
      "#walletBalance",
      "#balance",
      "#headerBalance",
      ".user-balance",
      ".player-balance",
      ".wallet-balance",
      "[data-balance]"
    ];
    for (var s = 0; s < sels.length; s++) {
      var els = document.querySelectorAll(sels[s]);
      for (var i = 0; i < els.length; i++) {
        var el = els[i];
        if (!el || el.closest("#yd245NewAgentWrap")) continue;
        var txt = String(el.textContent || "").trim();
        var m = txt.match(/(-?\d+(?:\.\d+)?)/);
        if (m) {
          el.textContent = txt.replace(
            m[1],
            String(formatCommNum(Number(m[1]) + amt))
          );
        }
      }
    }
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
  var defaultPastIso = initialPast.length
    ? initialPast[0].iso
    : formatIsoYmd(getTodayDateObj());

  var state = {
    open: false,
    view: "main", // "main" | "bonus" | "invite" | "inviteReward" | "myBonuses" | "giftCode"
    inviteSubModal: "", // "" | "rules" | "records"
    bonusTab: "pending", // "pending" | "claimed" | "expired"
    members: loadMembers(),
    bonuses: loadBonuses(),
    inviteClaims: loadInviteClaims(),
    checkin: loadCheckinState(),
    giftClaims: loadGiftClaims(),
    giftInput: "",
    selectedDateIso: formatIsoYmd(getTodayDateObj()),
    pickerOpen: false,
    tempDateIso: defaultPastIso,
    lastKnownTodayIso: formatIsoYmd(getTodayDateObj()),
    searchId: "",
    toastMsg: ""
  };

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
    showToast("ဖိတ်ခေါ်လင့် ကူးယူပြီးပါပြီ");
  }

  function getDisplayDateLabel(iso) {
    var todayObj = getTodayDateObj();
    var todayIso = formatIsoYmd(todayObj);
    if (!iso || iso === todayIso) {
      return formatDotMdy(todayObj);
    }
    var parts = String(iso).split("-");
    if (parts.length === 3) {
      return (
        parseInt(parts[1], 10) + "." + parseInt(parts[2], 10) + "." + parts[0]
      );
    }
    return formatDotMdy(todayObj);
  }

  function calcSummary(list, chosenIso) {
    var todayIso = formatIsoYmd(getTodayDateObj());
    var yesterdayIso = getYesterdayIso();
    var targetIso = chosenIso || todayIso;

    var totalMembers = list.length;
    var todayNewMembers = 0;

    for (var k = 0; k < list.length; k++) {
      var mk = list[k] || {};
      if (String(mk.date || todayIso) === todayIso) {
        todayNewMembers += 1;
      }
    }

    var effectiveIso = targetIso === todayIso ? yesterdayIso : targetIso;
    var regCount = 0;
    var depositUsers = 0;
    var depositAmount = 0;
    var betUsers = 0;
    var betAmount = 0;
    var firstDepositUsers = 0;
    var firstDepositAmount = 0;

    if (targetIso !== todayIso) {
      for (var i = 0; i < list.length; i++) {
        var m = list[i] || {};
        if (String(m.date || todayIso) !== effectiveIso) continue;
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
    }

    var totalCommission = formatCommNum(betAmount * COMMISSION_RATE);

    return {
      todayCommission: totalCommission,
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
      "#yd245NewAgentWrap {" +
      "  position: fixed;" +
      "  inset: 0;" +
      "  z-index: 2147483645;" +
      "  background: rgba(0, 0, 0, 0.55);" +
      "  display: none;" +
      "  justify-content: center;" +
      "  font-family: sans-serif;" +
      "}" +
      "#yd245NewAgentPanel {" +
      "  width: 100%;" +
      "  max-width: 480px;" +
      "  height: 100vh;" +
      "  background: #f4f6f8;" +
      "  color: #111827;" +
      "  display: flex;" +
      "  flex-direction: column;" +
      "  overflow: hidden;" +
      "  position: relative;" +
      "}" +
      ".yd245-na-header {" +
      "  display: flex;" +
      "  align-items: center;" +
      "  justify-content: space-between;" +
      "  padding: 12px 16px;" +
      "  background: #dc2626;" +
      "  color: #ffffff;" +
      "  border-bottom: 1px solid #b91c1c;" +
      "}" +
      ".yd245-na-scroll {" +
      "  flex: 1;" +
      "  overflow-y: auto;" +
      "  padding: 12px;" +
      "  background: #f4f6f8;" +
      "}" +
      ".yd245-na-comm-box {" +
      "  background: linear-gradient(180deg, #16a34a 0%, #22c55e 100%);" +
      "  color: #ffffff;" +
      "  border-radius: 14px;" +
      "  padding: 12px 12px 14px;" +
      "  text-align: center;" +
      "  margin-bottom: 10px;" +
      "  box-shadow: 0 3px 10px rgba(22, 163, 74, 0.22);" +
      "}" +
      ".yd245-na-hero-grid {" +
      "  display: grid;" +
      "  grid-template-columns: 84px minmax(0, 1fr) 84px;" +
      "  align-items: start;" +
      "  gap: 8px;" +
      "}" +
      ".yd245-na-hero-center {" +
      "  min-width: 0;" +
      "  display: flex;" +
      "  flex-direction: column;" +
      "  align-items: center;" +
      "  padding-top: 2px;" +
      "}" +
      ".yd245-na-invite-corner-btn {" +
      "  width: 100%;" +
      "  background: #ffffff;" +
      "  color: #15803d;" +
      "  border: none;" +
      "  border-radius: 10px;" +
      "  padding: 7px 6px;" +
      "  font-size: 11px;" +
      "  font-weight: 900;" +
      "  line-height: 1.25;" +
      "  cursor: pointer;" +
      "  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.12);" +
      "}" +
      ".yd245-na-action-row {" +
      "  display: grid;" +
      "  grid-template-columns: repeat(3, minmax(0, 1fr));" +
      "  gap: 8px;" +
      "  margin-bottom: 10px;" +
      "}" +
      ".yd245-na-bonus-corner-btn {" +
      "  width: 100%;" +
      "  background: #ffffff;" +
      "  color: #15803d;" +
      "  border: 1px solid #bbf7d0;" +
      "  border-radius: 10px;" +
      "  padding: 8px 6px;" +
      "  font-size: 11px;" +
      "  font-weight: 900;" +
      "  line-height: 1.25;" +
      "  cursor: pointer;" +
      "  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.06);" +
      "}" +
      ".yd245-na-inv-reward-btn {" +
      "  width: 100%;" +
      "  background: #ffffff;" +
      "  color: #15803d;" +
      "  border: 1px solid #bbf7d0;" +
      "  border-radius: 10px;" +
      "  padding: 8px 6px;" +
      "  font-size: 11px;" +
      "  font-weight: 900;" +
      "  line-height: 1.25;" +
      "  cursor: pointer;" +
      "  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.06);" +
      "}" +
      ".yd245-na-mybonus-btn {" +
      "  width: 100%;" +
      "  background: #fef08a;" +
      "  color: #991b1b;" +
      "  border: 1px solid #fde047;" +
      "  border-radius: 10px;" +
      "  padding: 8px 6px;" +
      "  font-size: 11px;" +
      "  font-weight: 900;" +
      "  line-height: 1.25;" +
      "  text-align: center;" +
      "  cursor: pointer;" +
      "  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.08);" +
      "}" +
      ".yd245-na-comm-title {" +
      "  display: inline-block;" +
      "  background: rgba(255, 255, 255, 0.22);" +
      "  font-size: 12px;" +
      "  font-weight: 800;" +
      "  color: #ffffff;" +
      "  padding: 3px 12px;" +
      "  border-radius: 999px;" +
      "  margin-bottom: 8px;" +
      "  white-space: nowrap;" +
      "}" +
      ".yd245-na-comm-val {" +
      "  width: 100%;" +
      "  max-width: 100%;" +
      "  font-size: clamp(20px, 6.8vw, 30px);" +
      "  font-weight: 900;" +
      "  color: #ffffff;" +
      "  line-height: 1.15;" +
      "  margin-bottom: 10px;" +
      "  overflow-wrap: anywhere;" +
      "  word-break: break-word;" +
      "}" +
      ".yd245-na-date-btn {" +
      "  display: inline-flex;" +
      "  align-items: center;" +
      "  justify-content: center;" +
      "  gap: 6px;" +
      "  background: #ffffff;" +
      "  color: #16a34a;" +
      "  border: none;" +
      "  border-radius: 999px;" +
      "  padding: 6px 12px;" +
      "  font-size: 12px;" +
      "  font-weight: 900;" +
      "  cursor: pointer;" +
      "  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.08);" +
      "  max-width: 100%;" +
      "}" +
      ".yd245-na-search-row {" +
      "  margin-top: 12px;" +
      "  display: flex;" +
      "  align-items: center;" +
      "  gap: 6px;" +
      "  background: rgba(255, 255, 255, 0.96);" +
      "  border-radius: 999px;" +
      "  padding: 4px 10px;" +
      "  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.12);" +
      "}" +
      ".yd245-na-search-input {" +
      "  flex: 1;" +
      "  min-width: 0;" +
      "  border: none;" +
      "  background: transparent;" +
      "  color: #111827;" +
      "  font-size: 12px;" +
      "  font-weight: 700;" +
      "  padding: 4px 4px;" +
      "  outline: none;" +
      "}" +
      ".yd245-na-search-clear {" +
      "  border: none;" +
      "  background: #e5e7eb;" +
      "  color: #374151;" +
      "  border-radius: 999px;" +
      "  padding: 2px 7px;" +
      "  font-size: 11px;" +
      "  font-weight: 800;" +
      "  cursor: pointer;" +
      "}" +
      ".yd245-na-stat-card {" +
      "  background: #ffffff;" +
      "  color: #111827;" +
      "  border-radius: 12px;" +
      "  padding: 12px;" +
      "  margin-bottom: 10px;" +
      "  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);" +
      "}" +
      ".yd245-na-row-center {" +
      "  text-align: center;" +
      "  padding: 6px 0;" +
      "}" +
      ".yd245-na-row-2col {" +
      "  display: grid;" +
      "  grid-template-columns: 1fr 1fr;" +
      "  gap: 10px;" +
      "  text-align: center;" +
      "  padding: 8px 0;" +
      "  border-top: 1px solid #f1f5f9;" +
      "}" +
      ".yd245-na-num {" +
      "  font-size: 17px;" +
      "  font-weight: 900;" +
      "  color: #111827;" +
      "}" +
      ".yd245-na-lbl {" +
      "  font-size: 12px;" +
      "  color: #4b5563;" +
      "  font-weight: 700;" +
      "  margin-top: 2px;" +
      "  line-height: 1.35;" +
      "}" +
      ".yd245-na-sub-title {" +
      "  font-size: 13px;" +
      "  font-weight: 900;" +
      "  color: #111827;" +
      "  margin: 12px 0 8px;" +
      "}" +
      ".yd245-na-member-box," +
      ".yd245-na-member-card {" +
      "  background: #ffffff;" +
      "  color: #111827;" +
      "  border-radius: 12px;" +
      "  padding: 12px;" +
      "  margin-bottom: 10px;" +
      "  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);" +
      "}" +
      ".yd245-na-member-stats {" +
      "  display: grid;" +
      "  grid-template-columns: 1fr 1fr;" +
      "  gap: 10px;" +
      "  text-align: center;" +
      "}" +
      ".yd245-na-member-id {" +
      "  font-size: 14px;" +
      "  font-weight: 900;" +
      "  color: #111827;" +
      "  padding-bottom: 8px;" +
      "  margin-bottom: 8px;" +
      "  border-bottom: 1px solid #f1f5f9;" +
      "}" +
      ".yd245-na-member-line {" +
      "  display: flex;" +
      "  justify-content: space-between;" +
      "  font-size: 12.5px;" +
      "  padding: 4px 0;" +
      "  color: #111827;" +
      "  font-weight: 700;" +
      "}" +
      ".yd245-na-empty {" +
      "  background: #ffffff;" +
      "  border-radius: 12px;" +
      "  padding: 28px 18px;" +
      "  text-align: center;" +
      "  color: #6b7280;" +
      "  font-weight: 800;" +
      "  font-size: 13px;" +
      "  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);" +
      "}" +
      ".yd245-mb-top-switch {" +
      "  display: grid;" +
      "  grid-template-columns: 1fr 1fr;" +
      "  gap: 8px;" +
      "  margin-bottom: 10px;" +
      "}" +
      ".yd245-mb-switch-btn {" +
      "  border: 1.5px solid #dc2626;" +
      "  border-radius: 10px;" +
      "  padding: 9px 10px;" +
      "  font-size: 12.5px;" +
      "  font-weight: 900;" +
      "  cursor: pointer;" +
      "  background: #ffffff;" +
      "  color: #dc2626;" +
      "}" +
      ".yd245-mb-switch-btn.active {" +
      "  background: #dc2626;" +
      "  color: #ffffff;" +
      "}" +
      ".yd245-mb-hero {" +
      "  background: linear-gradient(135deg, #16a34a 0%, #22c55e 100%);" +
      "  color: #ffffff;" +
      "  border-radius: 14px;" +
      "  padding: 14px;" +
      "  margin-bottom: 10px;" +
      "  box-shadow: 0 3px 10px rgba(22, 163, 74, 0.2);" +
      "}" +
      ".yd245-ci-banner {" +
      "  background: linear-gradient(135deg, #ef4444 0%, #f97316 100%);" +
      "  color: #ffffff;" +
      "  border-radius: 14px;" +
      "  padding: 14px;" +
      "  margin-bottom: 10px;" +
      "  box-shadow: 0 3px 10px rgba(239, 68, 68, 0.22);" +
      "}" +
      ".yd245-ci-grid {" +
      "  display: grid;" +
      "  grid-template-columns: repeat(3, 1fr);" +
      "  gap: 8px;" +
      "  margin-bottom: 8px;" +
      "}" +
      ".yd245-ci-day {" +
      "  background: #ffffff;" +
      "  border-radius: 12px;" +
      "  padding: 10px 6px;" +
      "  text-align: center;" +
      "  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.05);" +
      "  border: 1.5px solid transparent;" +
      "}" +
      ".yd245-ci-day.claimed {" +
      "  border-color: #16a34a;" +
      "  background: #f0fdf4;" +
      "}" +
      ".yd245-ci-day.next {" +
      "  border-color: #f59e0b;" +
      "}" +
      ".yd245-ci-coin {" +
      "  width: 34px;" +
      "  height: 34px;" +
      "  line-height: 34px;" +
      "  border-radius: 999px;" +
      "  background: #facc15;" +
      "  color: #92400e;" +
      "  font-weight: 900;" +
      "  font-size: 15px;" +
      "  margin: 6px auto;" +
      "}" +
      ".yd245-ci-day7 {" +
      "  background: #ffffff;" +
      "  border-radius: 12px;" +
      "  padding: 12px;" +
      "  display: flex;" +
      "  align-items: center;" +
      "  justify-content: space-between;" +
      "  margin-bottom: 12px;" +
      "  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.05);" +
      "}" +
      ".yd245-ci-claim-btn {" +
      "  width: 100%;" +
      "  border: none;" +
      "  border-radius: 999px;" +
      "  padding: 12px 16px;" +
      "  font-size: 14px;" +
      "  font-weight: 900;" +
      "  cursor: pointer;" +
      "  background: linear-gradient(90deg, #16a34a, #22c55e);" +
      "  color: #ffffff;" +
      "  margin-bottom: 12px;" +
      "}" +
      ".yd245-ci-claim-btn:disabled {" +
      "  background: #d1d5db;" +
      "  cursor: default;" +
      "}" +
      ".yd245-gc-hero {" +
      "  background: linear-gradient(135deg, #16a34a 0%, #22c55e 100%);" +
      "  color: #ffffff;" +
      "  border-radius: 14px 14px 0 0;" +
      "  padding: 14px 16px;" +
      "  font-size: 14px;" +
      "  font-weight: 900;" +
      "  line-height: 1.5;" +
      "}" +
      ".yd245-gc-box {" +
      "  background: #ffffff;" +
      "  border-radius: 0 0 14px 14px;" +
      "  padding: 14px 16px 16px;" +
      "  margin-bottom: 12px;" +
      "  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);" +
      "}" +
      ".yd245-gc-input {" +
      "  width: 100%;" +
      "  box-sizing: border-box;" +
      "  border: 1px solid #e5e7eb;" +
      "  background: #f3f4f6;" +
      "  color: #111827;" +
      "  border-radius: 10px;" +
      "  padding: 11px 12px;" +
      "  font-size: 13.5px;" +
      "  font-weight: 700;" +
      "  margin: 10px 0 12px;" +
      "  outline: none;" +
      "}" +
      ".yd245-ir-banner {" +
      "  background: linear-gradient(135deg, #f97316 0%, #fb923c 55%, #fdba74 100%);" +
      "  border-radius: 14px;" +
      "  padding: 16px;" +
      "  color: #ffffff;" +
      "  position: relative;" +
      "  overflow: hidden;" +
      "  margin-bottom: 10px;" +
      "  box-shadow: 0 3px 10px rgba(249, 115, 22, 0.22);" +
      "}" +
      ".yd245-ir-banner-title {" +
      "  font-size: 17px;" +
      "  font-weight: 900;" +
      "  margin-bottom: 6px;" +
      "  max-width: 72%;" +
      "}" +
      ".yd245-ir-banner-desc {" +
      "  font-size: 12px;" +
      "  line-height: 1.4;" +
      "  opacity: 0.96;" +
      "  max-width: 72%;" +
      "  margin-bottom: 8px;" +
      "}" +
      ".yd245-ir-banner-date {" +
      "  font-size: 12.5px;" +
      "  font-weight: 800;" +
      "}" +
      ".yd245-ir-gift-art {" +
      "  position: absolute;" +
      "  right: 12px;" +
      "  bottom: 8px;" +
      "  font-size: 42px;" +
      "  line-height: 1;" +
      "}" +
      ".yd245-ir-quick-row {" +
      "  background: #ffffff;" +
      "  border-radius: 14px;" +
      "  padding: 12px 10px;" +
      "  display: grid;" +
      "  grid-template-columns: 1fr 1fr;" +
      "  gap: 10px;" +
      "  margin-bottom: 12px;" +
      "  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);" +
      "}" +
      ".yd245-ir-quick-btn {" +
      "  border: none;" +
      "  background: transparent;" +
      "  display: flex;" +
      "  flex-direction: column;" +
      "  align-items: center;" +
      "  gap: 6px;" +
      "  cursor: pointer;" +
      "  color: #374151;" +
      "  font-size: 12.5px;" +
      "  font-weight: 800;" +
      "}" +
      ".yd245-ir-quick-icon {" +
      "  width: 44px;" +
      "  height: 44px;" +
      "  border-radius: 12px;" +
      "  display: flex;" +
      "  align-items: center;" +
      "  justify-content: center;" +
      "  font-size: 22px;" +
      "}" +
      ".yd245-ir-card {" +
      "  background: #ffffff;" +
      "  border-radius: 14px;" +
      "  overflow: hidden;" +
      "  margin-bottom: 12px;" +
      "  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);" +
      "}" +
      ".yd245-ir-top {" +
      "  display: flex;" +
      "  align-items: center;" +
      "  justify-content: space-between;" +
      "  padding-right: 14px;" +
      "}" +
      ".yd245-ir-ribbon {" +
      "  background: linear-gradient(90deg, #16a34a, #22c55e);" +
      "  color: #ffffff;" +
      "  display: inline-flex;" +
      "  align-items: center;" +
      "  gap: 8px;" +
      "  padding: 7px 14px 7px 12px;" +
      "  border-bottom-right-radius: 14px;" +
      "  font-size: 13px;" +
      "  font-weight: 900;" +
      "}" +
      ".yd245-ir-badge {" +
      "  display: inline-flex;" +
      "  align-items: center;" +
      "  justify-content: center;" +
      "  min-width: 20px;" +
      "  height: 20px;" +
      "  padding: 0 5px;" +
      "  border-radius: 999px;" +
      "  background: #ffffff;" +
      "  color: #16a34a;" +
      "  font-size: 11px;" +
      "  font-weight: 900;" +
      "}" +
      ".yd245-ir-check {" +
      "  display: inline-flex;" +
      "  align-items: center;" +
      "  justify-content: center;" +
      "  width: 20px;" +
      "  height: 20px;" +
      "  border-radius: 999px;" +
      "  background: #ffffff;" +
      "  font-size: 12px;" +
      "  font-weight: 900;" +
      "}" +
      ".yd245-ir-amt {" +
      "  font-size: 14.5px;" +
      "  font-weight: 900;" +
      "  color: #f59e0b;" +
      "}" +
      ".yd245-ir-body {" +
      "  padding: 10px 14px 14px;" +
      "}" +
      ".yd245-ir-line {" +
      "  display: flex;" +
      "  align-items: center;" +
      "  justify-content: space-between;" +
      "  background: #f1f5f9;" +
      "  border-radius: 6px;" +
      "  padding: 7px 12px;" +
      "  margin-bottom: 6px;" +
      "  font-size: 12.5px;" +
      "  font-weight: 700;" +
      "  color: #374151;" +
      "}" +
      ".yd245-ir-prog {" +
      "  display: grid;" +
      "  grid-template-columns: 1fr 1fr;" +
      "  text-align: center;" +
      "  padding: 10px 0 12px;" +
      "  position: relative;" +
      "}" +
      ".yd245-ir-prog::after {" +
      "  content: '';" +
      "  position: absolute;" +
      "  top: 12px;" +
      "  bottom: 12px;" +
      "  left: 50%;" +
      "  width: 1px;" +
      "  background: #e5e7eb;" +
      "}" +
      ".yd245-ir-btn-on {" +
      "  width: 100%;" +
      "  border: none;" +
      "  border-radius: 999px;" +
      "  padding: 10px 14px;" +
      "  background: linear-gradient(90deg, #16a34a, #22c55e);" +
      "  color: #ffffff;" +
      "  font-size: 14px;" +
      "  font-weight: 900;" +
      "  cursor: pointer;" +
      "}" +
      ".yd245-ir-btn-off {" +
      "  width: 100%;" +
      "  border: none;" +
      "  border-radius: 999px;" +
      "  padding: 10px 14px;" +
      "  background: #d1d5db;" +
      "  color: #ffffff;" +
      "  font-size: 14px;" +
      "  font-weight: 900;" +
      "  cursor: default;" +
      "}" +
      ".yd245-na-bonus-tabs {" +
      "  display: grid;" +
      "  grid-template-columns: 1fr 1fr 1fr;" +
      "  background: #ffffff;" +
      "  border-bottom: 1px solid #e5e7eb;" +
      "}" +
      ".yd245-na-bonus-tab {" +
      "  border: none;" +
      "  background: transparent;" +
      "  padding: 11px 6px;" +
      "  font-size: 12.5px;" +
      "  font-weight: 800;" +
      "  color: #4b5563;" +
      "  cursor: pointer;" +
      "  border-bottom: 2px solid transparent;" +
      "}" +
      ".yd245-na-bonus-tab.active {" +
      "  color: #16a34a;" +
      "  border-bottom-color: #16a34a;" +
      "  font-weight: 900;" +
      "}" +
      ".yd245-na-bonus-card {" +
      "  background: #ffffff;" +
      "  border-radius: 12px;" +
      "  padding: 12px 14px;" +
      "  margin-bottom: 10px;" +
      "  display: flex;" +
      "  align-items: center;" +
      "  justify-content: space-between;" +
      "  gap: 10px;" +
      "  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);" +
      "}" +
      ".yd245-na-claim-btn {" +
      "  background: #16a34a;" +
      "  color: #ffffff;" +
      "  border: none;" +
      "  border-radius: 999px;" +
      "  padding: 7px 14px;" +
      "  font-size: 12px;" +
      "  font-weight: 900;" +
      "  cursor: pointer;" +
      "  flex-shrink: 0;" +
      "}" +
      ".yd245-na-badge-done {" +
      "  background: #f3f4f6;" +
      "  color: #9ca3af;" +
      "  border-radius: 999px;" +
      "  padding: 6px 12px;" +
      "  font-size: 12px;" +
      "  font-weight: 800;" +
      "  flex-shrink: 0;" +
      "}" +
      ".yd245-na-link-box {" +
      "  background: #f4f6f8;" +
      "  border: 1px solid #e5e7eb;" +
      "  border-radius: 10px;" +
      "  padding: 10px 12px;" +
      "  font-size: 12px;" +
      "  color: #111827;" +
      "  word-break: break-all;" +
      "  margin: 10px 0 12px;" +
      "}" +
      ".yd245-na-primary-btn {" +
      "  width: 100%;" +
      "  background: linear-gradient(90deg, #16a34a, #22c55e);" +
      "  color: #ffffff;" +
      "  border: none;" +
      "  border-radius: 999px;" +
      "  padding: 11px 16px;" +
      "  font-size: 13.5px;" +
      "  font-weight: 900;" +
      "  cursor: pointer;" +
      "}" +
      ".yd245-na-tg-btn {" +
      "  display: block;" +
      "  width: 100%;" +
      "  text-align: center;" +
      "  text-decoration: none;" +
      "  background: #0284c7;" +
      "  color: #ffffff;" +
      "  border-radius: 999px;" +
      "  padding: 11px 16px;" +
      "  font-size: 13.5px;" +
      "  font-weight: 900;" +
      "  margin-top: 8px;" +
      "}" +
      "#yd245PickerModal {" +
      "  position: fixed;" +
      "  inset: 0;" +
      "  z-index: 2147483647;" +
      "  background: rgba(0, 0, 0, 0.5);" +
      "  display: none;" +
      "  align-items: flex-end;" +
      "  justify-content: center;" +
      "}" +
      "#yd245PickerSheet {" +
      "  width: 100%;" +
      "  max-width: 480px;" +
      "  background: #ffffff;" +
      "  color: #111827;" +
      "  border-radius: 16px 16px 0 0;" +
      "  overflow: hidden;" +
      "}" +
      ".yd245-na-picker-head {" +
      "  display: flex;" +
      "  align-items: center;" +
      "  justify-content: space-between;" +
      "  padding: 12px 16px;" +
      "  border-bottom: 1px solid #f1f5f9;" +
      "  font-size: 14px;" +
      "  font-weight: 800;" +
      "}" +
      ".yd245-na-wheel-list {" +
      "  max-height: 220px;" +
      "  overflow-y: auto;" +
      "  padding: 10px 14px 16px;" +
      "  display: flex;" +
      "  flex-direction: column;" +
      "  gap: 6px;" +
      "  -webkit-overflow-scrolling: touch;" +
      "}" +
      ".yd245-na-wheel-item {" +
      "  width: 100%;" +
      "  border: none;" +
      "  background: transparent;" +
      "  padding: 11px 12px;" +
      "  border-radius: 10px;" +
      "  display: flex;" +
      "  align-items: center;" +
      "  justify-content: space-between;" +
      "  font-size: 15px;" +
      "  font-weight: 700;" +
      "  color: #111827;" +
      "  cursor: pointer;" +
      "  pointer-events: auto;" +
      "}" +
      ".yd245-na-wheel-item.active {" +
      "  background: #dcfce7;" +
      "  color: #15803d;" +
      "  font-weight: 900;" +
      "}";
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
      '    <span style="color:#111827;">ရက်စွဲကိုရွေးချယ်ပါ။</span>' +
      '    <button id="yd245PickerOk" type="button" style="background:none;border:none;color:#16a34a;font-weight:900;font-size:14px;padding:4px 8px;cursor:pointer;">အတည်ပြု</button>' +
      "  </div>" +
      '  <div id="yd245PickerList" class="yd245-na-wheel-list"></div>' +
      "</div>";
    document.body.appendChild(modal);

    modal.addEventListener("click", function (ev) {
      if (ev.target === modal) {
        window.yd245CloseDatePicker();
      }
    });

    document
      .getElementById("yd245PickerCancel")
      .addEventListener("click", function (ev) {
        ev.stopPropagation();
        window.yd245CloseDatePicker();
      });

    document
      .getElementById("yd245PickerOk")
      .addEventListener("click", function (ev) {
        ev.stopPropagation();
        window.yd245ConfirmDatePicker();
      });

    return modal;
  }

  function syncPickerModal() {
    var modal = ensurePickerModal();
    if (!state.pickerOpen) {
      modal.style.display = "none";
      return;
    }

    modal.style.display = "flex";
    var listEl = document.getElementById("yd245PickerList");
    var pastDates = getPastDatesList(30);
    var selectedObj =
      pastDates.find(function (item) {
        return item.iso === state.tempDateIso;
      }) || pastDates[0];

    listEl.innerHTML = pastDates
      .map(function (item) {
        var active = item.iso === (selectedObj && selectedObj.iso);
        return (
          '<button type="button" data-iso="' +
          item.iso +
          '" class="yd245-na-wheel-item ' +
          (active ? "active" : "") +
          '">' +
          "<span>" +
          item.year +
          "</span>" +
          "<span>" +
          item.month +
          "</span>" +
          "<span>" +
          item.day +
          "</span>" +
          '<span style="font-size:12px;color:#111827;">(' +
          item.dot +
          ")</span>" +
          "</button>"
        );
      })
      .join("");

    var btns = listEl.querySelectorAll(".yd245-na-wheel-item");
    for (var i = 0; i < btns.length; i++) {
      btns[i].addEventListener("click", function (ev) {
        ev.stopPropagation();
        var pickedIso = this.getAttribute("data-iso");
        if (pickedIso) {
          state.tempDateIso = pickedIso;
          syncPickerModal();
        }
      });
    }
  }

  function getEarnedBonusList() {
    var items = [];
    for (var i = 0; i < state.bonuses.length; i++) {
      var b = state.bonuses[i] || {};
      if ((b.status || "pending") === "claimed") {
        items.push({
          title: String(b.title || "အေးဂျင့်ဘောနက်"),
          amount: Number(b.amount || 0),
          time: String(b.claimedTime || b.time || "")
        });
      }
    }
    var invKeys = Object.keys(state.inviteClaims || {});
    for (var k = 0; k < invKeys.length; k++) {
      var rec = state.inviteClaims[invKeys[k]] || {};
      items.push({
        title: "ဖိတ်ခေါ်ဆုကြေး - ဆု (" + invKeys[k] + ")",
        amount: Number(rec.reward || 0),
        time: String(rec.claimedAt || "")
      });
    }
    for (var g = 0; g < state.giftClaims.length; g++) {
      var gr = state.giftClaims[g] || {};
      items.push({
        title: "လက်ဆောင်ကုဒ် (" + String(gr.code || "") + ")",
        amount: Number(gr.amount || 0),
        time: String(gr.claimedAt || "")
      });
    }
    return items;
  }

  function renderMyBonusesAndCheckinView(isGiftTab) {
    var todayIso = formatIsoYmd(getTodayDateObj());
    var todayDep = getMyDepositForDate(todayIso);
    var alreadyClaimedToday = state.checkin.lastClaimDate === todayIso;
    var nextDayIndex = Math.min(Number(state.checkin.streakCount || 0), 6);
    var nextRewardObj = CHECKIN_REWARDS[nextDayIndex];
    var canCheckinToday =
      !alreadyClaimedToday &&
      nextDayIndex < 7 &&
      todayDep >= DAILY_CHECKIN_MIN_DEPOSIT;

    var earnedList = getEarnedBonusList();
    var totalEarnedFromCards = earnedList.reduce(function (acc, x) {
      return acc + Number(x.amount || 0);
    }, 0);
    var grandTotalBonus =
      totalEarnedFromCards + Number(state.checkin.totalCollected || 0);

    var earnedHtml = earnedList.length
      ? earnedList
          .slice(0, 6)
          .map(function (it) {
            return (
              '<div class="yd245-na-member-line">' +
              "<span>" +
              it.title +
              "</span>" +
              '<strong style="color:#16a34a;">' +
              formatKyat(it.amount) +
              "</strong>" +
              "</div>"
            );
          })
          .join("")
      : '<div style="font-size:12px;color:#6b7280;text-align:center;padding:6px 0;">ရရှိထားသော ဘောနက်စာရင်း ရှိပါသည်။</div>';

    var topSwitchHtml =
      '<div class="yd245-mb-top-switch">' +
      '  <button type="button" class="yd245-mb-switch-btn ' +
      (!isGiftTab ? "active" : "") +
      '" onclick="yd245OpenMyBonuses()">နေ့စဉ် ဘောနက် (Check-in)</button>' +
      '  <button type="button" class="yd245-mb-switch-btn ' +
      (isGiftTab ? "active" : "") +
      '" onclick="yd245OpenGiftCode()">လက်ဆောင်ကုဒ် ထည့်ရန်</button>' +
      "</div>";

    if (isGiftTab) {
      var giftHistHtml = state.giftClaims.length
        ? state.giftClaims
            .map(function (gr) {
              return (
                '<div class="yd245-na-bonus-card">' +
                "  <div>" +
                '    <div style="font-size:13.5px;font-weight:900;color:#16a34a;">အောင်မြင်စွာရယူသည်</div>' +
                '    <div style="font-size:12px;color:#4b5563;margin-top:2px;">ကုဒ်: <strong>' +
                String(gr.code || "") +
                "</strong> • " +
                String(gr.claimedAt || "") +
                "</div>" +
                "  </div>" +
                '  <strong style="font-size:14px;color:#f59e0b;">' +
                formatKyat(gr.amount || 0) +
                "</strong>" +
                "</div>"
              );
            })
            .join("")
        : '<div class="yd245-na-empty">မရှိတော့ပါ။</div>';

      return (
        '<div class="yd245-na-header">' +
        '  <button type="button" onclick="yd245BackToMainAgent()" style="background:none;border:none;color:#ffffff;font-size:18px;font-weight:900;cursor:pointer;padding:2px 6px;">&lt;</button>' +
        '  <strong style="font-size:15px;color:#ffffff;">လက်ဆောင်ကုဒ်</strong>' +
        '  <button type="button" onclick="yd245CloseAgent()" style="background:none;border:none;color:#ffffff;font-size:18px;font-weight:900;cursor:pointer;">✕</button>' +
        "</div>" +
        '<div class="yd245-na-scroll">' +
        topSwitchHtml +
        '  <div class="yd245-gc-hero">မင်္ဂလာပါ လေးစားအပ်ပါသော အဖွဲ့ဝင်များ။</div>' +
        '  <div class="yd245-gc-box">' +
        '    <div style="font-size:13.5px;font-weight:900;color:#111827;">ကျေးဇူးပြု၍ အောက်တွင် ပေးထားသော လက်ဆောင်လဲလှယ်ကုဒ်ကို ထည့်ပါ။</div>' +
        '    <input id="yd245GiftCodeInput" type="text" class="yd245-gc-input" placeholder="ကျေးဇူးပြု၍ လက်ဆောင်ကုဒ်ကို ထည့်ပါ။" value="' +
        String(state.giftInput || "").replace(/"/g, "&quot;") +
        '" oninput="yd245OnGiftCodeInput(this.value)" />' +
        '    <button type="button" class="yd245-na-primary-btn" onclick="yd245RedeemGiftCode()">လက်ခံသည်။</button>' +
        "  </div>" +
        '  <div class="yd245-na-sub-title">📋 မှတ်တမ်း:</div>' +
        giftHistHtml +
        "</div>"
      );
    }

    var days6Html = CHECKIN_REWARDS.slice(0, 6)
      .map(function (item) {
        var idx = item.day - 1;
        var isClaimed = idx < Number(state.checkin.streakCount || 0);
        var isNext = !isClaimed && idx === nextDayIndex;
        var cls =
          "yd245-ci-day" +
          (isClaimed ? " claimed" : "") +
          (isNext ? " next" : "");
        return (
          '<div class="' +
          cls +
          '">' +
          '  <div style="font-size:13px;font-weight:900;color:#111827;">' +
          formatKyat(item.amount) +
          "</div>" +
          '  <div class="yd245-ci-coin">' +
          (isClaimed ? "✓" : "★") +
          "</div>" +
          '  <div style="font-size:12px;font-weight:800;color:#4b5563;">' +
          item.day +
          " နေ့</div>" +
          "</div>"
        );
      })
      .join("");

    var day7Item = CHECKIN_REWARDS[6];
    var day7Claimed = Number(state.checkin.streakCount || 0) >= 7;

    var statusNote = alreadyClaimedToday
      ? '<div style="font-size:12px;font-weight:800;color:#16a34a;text-align:center;margin-bottom:8px;">✓ ဒီနေ့ နေ့စဉ်ဘောနက် ဝင်ယူပြီးပါပြီ (ယနေ့ ငွေသွင်း: K' +
        todayDep +
        ")</div>"
      : todayDep >= DAILY_CHECKIN_MIN_DEPOSIT
      ? '<div style="font-size:12px;font-weight:800;color:#16a34a;text-align:center;margin-bottom:8px;">✓ ယနေ့ ငွေသွင်း K' +
        todayDep +
        " ပြည့်မီပါပြီ — " +
        nextRewardObj.day +
        " နေ့ ဘောနက် (" +
        formatKyat(nextRewardObj.amount) +
        ") ယူလို့ရပါပြီ</div>"
      : '<div style="font-size:12px;font-weight:800;color:#dc2626;text-align:center;margin-bottom:8px;">! ယနေ့ ငွေသွင်း K5,000 ရှိမှသာ နေ့စဉ်ဘောနက် ဝင်ယူလို့ရမည် (လက်ရှိ ငွေသွင်း: K' +
        todayDep +
        ")</div>";

    return (
      '<div class="yd245-na-header">' +
      '  <button type="button" onclick="yd245BackToMainAgent()" style="background:none;border:none;color:#ffffff;font-size:18px;font-weight:900;cursor:pointer;padding:2px 6px;">&lt;</button>' +
      '  <strong style="font-size:15px;color:#ffffff;">မိမိဘောနက်များ</strong>' +
      '  <button type="button" onclick="yd245CloseAgent()" style="background:none;border:none;color:#ffffff;font-size:18px;font-weight:900;cursor:pointer;">✕</button>' +
      "</div>" +
      '<div class="yd245-na-scroll">' +
      topSwitchHtml +
      '  <div class="yd245-mb-hero">' +
      '    <div style="font-size:12px;opacity:0.92;font-weight:700;">ကိုယ်ရထားတဲ့ စုစုပေါင်းဘောနက်</div>' +
      '    <div style="font-size:24px;font-weight:900;margin-top:4px;">' +
      formatKyat(grandTotalBonus) +
      "</div>" +
      '    <div style="margin-top:8px;background:rgba(255,255,255,0.18);border-radius:10px;padding:8px 10px;color:#ffffff;">' +
      earnedHtml +
      "    </div>" +
      "  </div>" +
      '  <div class="yd245-ci-banner">' +
      '    <div style="font-size:16px;font-weight:900;">နေ့စဉ် လော့အင်ဝင်ပြီး ဘောနက်ဝင်ယူရန်</div>' +
      '    <div style="font-size:12px;line-height:1.45;margin-top:4px;opacity:0.96;">ဝင်ယူတဲ့နေ့ ငွေသွင်း 5,000 ရှိမှသာ ဝင်ယူလို့ရမည်။ ၇ ရက်လုံး ငွေသွင်းရင် ၇ ရက်လုံး ယူလို့ရပါသည်။</div>' +
      '    <div style="margin-top:8px;font-size:12.5px;font-weight:900;">ဆက်တိုက် ဝင်ရောက်ခဲ့သည်: ' +
      Number(state.checkin.streakCount || 0) +
      " / 7 ရက် • စုဆောင်းရရှိ: " +
      formatKyat(state.checkin.totalCollected || 0) +
      "</div>" +
      "  </div>" +
      '  <div class="yd245-ci-grid">' +
      days6Html +
      "  </div>" +
      '  <div class="yd245-ci-day7" style="' +
      (day7Claimed ? "border:1.5px solid #16a34a;background:#f0fdf4;" : "") +
      '">' +
      '    <div style="font-size:32px;">🎁</div>' +
      '    <div style="text-align:right;">' +
      '      <div style="font-size:15px;font-weight:900;color:#111827;">' +
      formatKyat(day7Item.amount) +
      "</div>" +
      '      <div style="font-size:12px;font-weight:800;color:#4b5563;">7 နေ့ ' +
      (day7Claimed ? "(ရရှိပြီး)" : "") +
      "</div>" +
      "    </div>" +
      "  </div>" +
      statusNote +
      '  <button type="button" class="yd245-ci-claim-btn" ' +
      (canCheckinToday ? "" : "disabled") +
      ' onclick="yd245ClaimDailyCheckin()">' +
      (alreadyClaimedToday
        ? "ဒီနေ့ Check-in ယူပြီးပါပြီ"
        : day7Claimed
        ? "၇ ရက်လုံး ပြီးဆုံးပါပြီ"
        : canCheckinToday
        ? "Check-in ဝင်ယူမည် (" + formatKyat(nextRewardObj.amount) + ")"
        : "Check-in (ယနေ့ ငွေသွင်း 5,000 လိုအပ်သည်)") +
      "</button>" +
      "</div>"
    );
  }

  function renderInviteRewardView() {
    var totalInvites = state.members.length;

    var subModalHtml = "";
    if (state.inviteSubModal === "rules") {
      subModalHtml =
        '<div style="position:fixed;inset:0;z-index:2147483647;background:rgba(0,0,0,0.55);display:flex;align-items:center;justify-content:center;padding:16px;" onclick="yd245CloseInviteSubModal()">' +
        '  <div style="background:#fff;border-radius:14px;max-width:420px;width:100%;padding:16px;color:#111827;" onclick="event.stopPropagation()">' +
        '    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">' +
        '      <strong style="font-size:15px;">ဖိတ်ခေါ်ဆုကြေးစည်းမျဉ်း</strong>' +
        '      <button type="button" onclick="yd245CloseInviteSubModal()" style="background:none;border:none;font-size:18px;font-weight:900;color:#dc2626;cursor:pointer;">✕</button>' +
        "    </div>" +
        '    <div style="font-size:13px;line-height:1.65;color:#374151;">' +
        "      ၁။ မိမိဖိတ်ခေါ်လင့်မှတစ်ဆင့် မာန်ဘာအသစ်များ ဖိတ်ခေါ်ပါ။<br>" +
        "      ၂။ ဖိတ်ခေါ်ထားသူများက သတ်မှတ်ထားသော တစ်ဦးချင်းငွေဖြည့်ပမာဏ ပြည့်မီစွာ ငွေသွင်းပါက အဆင့်အလိုက် ဆုကြေးရယူနိုင်ပါသည်။<br>" +
        "      ၃။ ဖိတ်ခေါ်ဦးရေနှင့် ငွေသွင်းဦးရေ ပြည့်သွားသောအခါ ခလုတ်ကိုနှိပ်၍ ဆုကြေးထုတ်ယူနိုင်ပါသည်။" +
        "    </div>" +
        "  </div>" +
        "</div>";
    } else if (state.inviteSubModal === "records") {
      var claimedKeys = Object.keys(state.inviteClaims || {});
      var recHtml = claimedKeys.length
        ? claimedKeys
            .map(function (k) {
              var rec = state.inviteClaims[k] || {};
              return (
                '<div style="padding:8px 0;border-bottom:1px solid #f1f5f9;font-size:13px;display:flex;justify-content:space-between;">' +
                "<span>ဆု (" +
                k +
                ") - " +
                String(rec.claimedAt || "") +
                "</span>" +
                '<strong style="color:#16a34a;">' +
                formatKyat(rec.reward || 0) +
                "</strong>" +
                "</div>"
              );
            })
            .join("")
        : '<div style="padding:18px 0;text-align:center;color:#6b7280;font-size:13px;">ဖိတ်ခေါ်ဆုကြေး မှတ်တမ်းမရှိသေးပါ။</div>';

      subModalHtml =
        '<div style="position:fixed;inset:0;z-index:2147483647;background:rgba(0,0,0,0.55);display:flex;align-items:center;justify-content:center;padding:16px;" onclick="yd245CloseInviteSubModal()">' +
        '  <div style="background:#fff;border-radius:14px;max-width:420px;width:100%;padding:16px;color:#111827;" onclick="event.stopPropagation()">' +
        '    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">' +
        '      <strong style="font-size:15px;">ဖိတ်မှတ်တမ်း</strong>' +
        '      <button type="button" onclick="yd245CloseInviteSubModal()" style="background:none;border:none;font-size:18px;font-weight:900;color:#dc2626;cursor:pointer;">✕</button>' +
        "    </div>" +
        recHtml +
        "  </div>" +
        "</div>";
    }

    var cardsHtml = INVITE_TIERS.map(function (t) {
      var qualifiedDepUsers = 0;
      for (var i = 0; i < state.members.length; i++) {
        var dep = Number((state.members[i] && state.members[i].deposit) || 0);
        if (dep >= t.minDeposit) {
          qualifiedDepUsers += 1;
        }
      }

      var curInv = Math.min(totalInvites, t.invites);
      var curDep = Math.min(qualifiedDepUsers, t.invites);
      var isClaimed = Boolean(state.inviteClaims[String(t.tier)]);
      var canClaim =
        !isClaimed &&
        totalInvites >= t.invites &&
        qualifiedDepUsers >= t.invites;
      var isDone = isClaimed || canClaim;

      var checkIcon = isDone
        ? '<span class="yd245-ir-check" style="color:#16a34a;">✓</span>'
        : '<span class="yd245-ir-check" style="color:#9ca3af;">✕</span>';

      var btnHtml = isClaimed
        ? '<button type="button" class="yd245-ir-btn-off" disabled>ရရှိခဲ့သည်။</button>'
        : canClaim
        ? '<button type="button" class="yd245-ir-btn-on" onclick="yd245ClaimInviteTier(' +
          t.tier +
          ')">ယူမည်</button>'
        : '<button type="button" class="yd245-ir-btn-off" disabled>မပြီးဆုံးသေးသော</button>';

      return (
        '<div class="yd245-ir-card">' +
        '  <div class="yd245-ir-top">' +
        '    <div class="yd245-ir-ribbon">' +
        "      <span>ဆု</span>" +
        '      <span class="yd245-ir-badge">' +
        t.tier +
        "</span>" +
        checkIcon +
        "    </div>" +
        '    <div class="yd245-ir-amt">' +
        formatKyat(t.reward) +
        "</div>" +
        "  </div>" +
        '  <div class="yd245-ir-body">' +
        '    <div class="yd245-ir-line"><span>ဖိတ်ခေါ်ဦးရေများ</span><strong style="color:#111827;">' +
        t.invites +
        "</strong></div>" +
        '    <div class="yd245-ir-line"><span>တစ်ဦးချင်းငွေဖြည့်ပမာဏ</span><strong style="color:#ef4444;">' +
        formatKyat(t.minDeposit) +
        "</strong></div>" +
        '    <div class="yd245-ir-prog">' +
        '      <div><div style="font-size:14px;font-weight:900;color:#f59e0b;">' +
        curInv +
        " / " +
        t.invites +
        '</div><div style="font-size:12px;color:#6b7280;margin-top:3px;">ဖိတ်ခေါ်ဦးရေများ</div></div>' +
        '      <div><div style="font-size:14px;font-weight:900;color:#ef4444;">' +
        curDep +
        " / " +
        t.invites +
        '</div><div style="font-size:12px;color:#6b7280;margin-top:3px;">ငွေသွင်းဦးရေ</div></div>' +
        "    </div>" +
        btnHtml +
        "  </div>" +
        "</div>"
      );
    }).join("");

    return (
      '<div class="yd245-na-header">' +
      '  <button type="button" onclick="yd245BackToMainAgent()" style="background:none;border:none;color:#ffffff;font-size:18px;font-weight:900;cursor:pointer;padding:2px 6px;">&lt;</button>' +
      '  <strong style="font-size:16px;color:#ffffff;">ဖိတ်ခေါ်ဆုကြေး</strong>' +
      '  <button type="button" onclick="yd245CloseAgent()" style="background:none;border:none;color:#ffffff;font-size:18px;font-weight:900;cursor:pointer;">✕</button>' +
      "</div>" +
      '<div class="yd245-na-scroll">' +
      '  <div class="yd245-ir-banner">' +
      '    <div class="yd245-ir-banner-title">သူငယ်ချင်းဖိတ်ခေါ်ပြီးငွေသွင်းပါ</div>' +
      '    <div class="yd245-ir-banner-desc">နှစ်ဦးနှစ်ဘက်စလုံး ဆုလာဘ်များ ရရှိနိုင်သည်။ ဆုလက်ဆောင်များရယူရန် သူငယ်ချင်းများကို စာရင်းသွင်းပြီး ငွေသွင်းရန် ဖိတ်ခေါ်ပါ။</div>' +
      '    <div class="yd245-ir-banner-date">ပွဲရက်စွဲ- 2025-10-15 - 2030-10-16</div>' +
      '    <div class="yd245-ir-gift-art">🧧🎁</div>' +
      "  </div>" +
      '  <div class="yd245-ir-quick-row">' +
      '    <button type="button" class="yd245-ir-quick-btn" onclick="yd245OpenInviteSubModal(\'rules\')">' +
      '      <span class="yd245-ir-quick-icon" style="background:#dbeafe;">📄</span>' +
      "      <span>ဖိတ်ခေါ်ဆုကြေးစည်းမျဉ်း</span>" +
      "    </button>" +
      '    <button type="button" class="yd245-ir-quick-btn" onclick="yd245OpenInviteSubModal(\'records\')">' +
      '      <span class="yd245-ir-quick-icon" style="background:#dcfce7;">📗</span>' +
      "      <span>ဖိတ်ခေါ်မှတ်တမ်း</span>" +
      "    </button>" +
      "  </div>" +
      cardsHtml +
      "</div>" +
      subModalHtml
    );
  }

  function renderInviteView() {
    var link = getInviteLink();
    var code = getInviteCode();
    var tgUrl =
      "https://t.me/share/url?url=" +
      encodeURIComponent(link) +
      "&text=" +
      encodeURIComponent("yd245lottery ဖိတ်ခေါ်လင့်");

    return (
      '<div class="yd245-na-header">' +
      '  <button type="button" onclick="yd245BackToMainAgent()" style="background:none;border:none;color:#ffffff;font-size:18px;font-weight:900;cursor:pointer;padding:2px 6px;">&lt;</button>' +
      '  <strong style="font-size:15px;color:#ffffff;">ဖိတ်ခေါ်လင့်</strong>' +
      '  <button type="button" onclick="yd245CloseAgent()" style="background:none;border:none;color:#ffffff;font-size:18px;font-weight:900;cursor:pointer;">✕</button>' +
      "</div>" +
      '<div class="yd245-na-scroll">' +
      '  <div class="yd245-na-stat-card">' +
      '    <div style="font-size:13.5px;font-weight:900;color:#111827;">ကိုယ်ပိုင် ဖိတ်ခေါ်လင့်</div>' +
      '    <div class="yd245-na-link-box">' +
      link +
      "</div>" +
      '    <div style="font-size:12px;color:#4b5563;font-weight:700;margin-bottom:10px;">ဖိတ်ခေါ်ကုဒ်: <strong style="color:#111827;">' +
      code +
      "</strong></div>" +
      '    <button type="button" class="yd245-na-primary-btn" onclick="yd245CopyInviteLinkNow()">လင့်ခ် ကူးယူမည်</button>' +
      '    <a class="yd245-na-tg-btn" href="' +
      tgUrl +
      '" target="_blank" rel="noopener noreferrer">Telegram တွင် မျှဝေရန်</a>' +
      "  </div>" +
      "</div>"
    );
  }

  function renderBonusView() {
    var filtered = state.bonuses.filter(function (b) {
      return (b.status || "pending") === state.bonusTab;
    });

    var listHtml = filtered.length
      ? filtered
          .map(function (b) {
            var amt = Number(b.amount || 0);
            var title = String(b.title || "ဘောနက်");
            var timeStr = String(b.time || formatNowStamp());
            var status = b.status || "pending";

            var rightAction = "";
            if (status === "pending") {
              rightAction =
                '<button type="button" class="yd245-na-claim-btn" onclick="yd245ClaimBonus(\'' +
                String(b.id) +
                "')\">ယူမယ်</button>";
            } else if (status === "claimed") {
              rightAction =
                '<span class="yd245-na-badge-done">ရရှိခဲ့သည်။</span>';
            } else {
              rightAction =
                '<span class="yd245-na-badge-done">သက်တမ်းကုန်ပြီ။</span>';
            }

            return (
              '<div class="yd245-na-bonus-card">' +
              "  <div>" +
              '    <div style="font-size:15px;font-weight:900;color:#16a34a;">K' +
              amt +
              "</div>" +
              '    <div style="font-size:13px;font-weight:800;color:#111827;margin-top:3px;">' +
              title +
              "</div>" +
              '    <div style="font-size:11px;color:#6b7280;margin-top:3px;">' +
              timeStr +
              "</div>" +
              "  </div>" +
              rightAction +
              "</div>"
            );
          })
          .join("")
      : '<div class="yd245-na-empty">ဒေတာမရှိပါ။</div>';

    return (
      '<div class="yd245-na-header">' +
      '  <button type="button" onclick="yd245BackToMainAgent()" style="background:none;border:none;color:#ffffff;font-size:18px;font-weight:900;cursor:pointer;padding:2px 6px;">&lt;</button>' +
      '  <strong style="font-size:15px;color:#ffffff;">အေးဂျင့်ဘောနက်များ</strong>' +
      '  <button type="button" onclick="yd245CloseAgent()" style="background:none;border:none;color:#ffffff;font-size:18px;font-weight:900;cursor:pointer;">✕</button>' +
      "</div>" +
      '<div class="yd245-na-bonus-tabs">' +
      '  <button type="button" class="yd245-na-bonus-tab ' +
      (state.bonusTab === "pending" ? "active" : "") +
      '" onclick="yd245SetBonusTab(\'pending\')">ရယူရန်စောင့်နေ</button>' +
      '  <button type="button" class="yd245-na-bonus-tab ' +
      (state.bonusTab === "claimed" ? "active" : "") +
      '" onclick="yd245SetBonusTab(\'claimed\')">ရရှိခဲ့သည်။</button>' +
      '  <button type="button" class="yd245-na-bonus-tab ' +
      (state.bonusTab === "expired" ? "active" : "") +
      '" onclick="yd245SetBonusTab(\'expired\')">သက်တမ်းကုန်ပြီ။</button>' +
      "</div>" +
      '<div class="yd245-na-scroll">' +
      listHtml +
      "</div>"
    );
  }

  function getFilteredMembers() {
    var q = String(state.searchId || "")
      .trim()
      .toLowerCase();
    if (!q) return state.members;
    return state.members.filter(function (m) {
      return (
        String((m && m.id) || "")
          .toLowerCase()
          .indexOf(q) >= 0
      );
    });
  }

  function renderView() {
    ensureStyle();
    var wrap = document.getElementById("yd245NewAgentWrap");
    if (!wrap) {
      wrap = document.createElement("div");
      wrap.id = "yd245NewAgentWrap";
      document.body.appendChild(wrap);
    }

    if (!state.open) {
      wrap.style.display = "none";
      syncPickerModal();
      return;
    }

    wrap.style.display = "flex";

    var toastHtml = state.toastMsg
      ? '<div style="position:fixed;top:15%;left:50%;transform:translateX(-50%);z-index:2147483647;background:rgba(17,24,39,0.94);color:#fff;padding:8px 14px;border-radius:10px;font-size:12.5px;font-weight:800;">' +
        state.toastMsg +
        "</div>"
      : "";

    if (state.view === "bonus") {
      wrap.innerHTML =
        '<div id="yd245NewAgentPanel" onclick="event.stopPropagation()">' +
        renderBonusView() +
        toastHtml +
        "</div>";
      syncPickerModal();
      return;
    }

    if (state.view === "invite") {
      wrap.innerHTML =
        '<div id="yd245NewAgentPanel" onclick="event.stopPropagation()">' +
        renderInviteView() +
        toastHtml +
        "</div>";
      syncPickerModal();
      return;
    }

    if (state.view === "inviteReward") {
      wrap.innerHTML =
        '<div id="yd245NewAgentPanel" onclick="event.stopPropagation()">' +
        renderInviteRewardView() +
        toastHtml +
        "</div>";
      syncPickerModal();
      return;
    }

    if (state.view === "myBonuses" || state.view === "giftCode") {
      wrap.innerHTML =
        '<div id="yd245NewAgentPanel" onclick="event.stopPropagation()">' +
        renderMyBonusesAndCheckinView(state.view === "giftCode") +
        toastHtml +
        "</div>";
      syncPickerModal();
      if (state.view === "giftCode" && state.giftInput) {
        var gInp = document.getElementById("yd245GiftCodeInput");
        if (gInp && document.activeElement !== gInp) {
          gInp.focus();
          try {
            gInp.setSelectionRange(gInp.value.length, gInp.value.length);
          } catch (e) {}
        }
      }
      return;
    }

    var s = calcSummary(state.members, state.selectedDateIso);
    var dateBtnText = getDisplayDateLabel(state.selectedDateIso);
    var visibleMembers = getFilteredMembers();

    var membersHtml = visibleMembers.length
      ? visibleMembers
          .map(function (m) {
            return (
              '<div class="yd245-na-member-card">' +
              '  <div class="yd245-na-member-id">ID: ' +
              String(m.id || "-") +
              "</div>" +
              '  <div class="yd245-na-member-line"><span>ငွေသွင်းတာ</span><strong>' +
              Number(m.deposit || 0) +
              "</strong></div>" +
              '  <div class="yd245-na-member-line"><span>လောင်းတာ</span><strong>' +
              Number(m.bet || 0) +
              "</strong></div>" +
              '  <div class="yd245-na-member-line"><span>ကော်မရှင် ပြန်ရတာ</span><strong>' +
              Number(m.commission || 0) +
              "</strong></div>" +
              "</div>"
            );
          })
          .join("")
      : state.searchId
      ? '<div class="yd245-na-empty">"' +
        String(state.searchId) +
        '" ID မှတ်တမ်း မတွေ့ပါ။</div>'
      : '<div class="yd245-na-empty">လက်အောက်ငယ်သား စာရင်း 0 ရှိပါသည်။</div>';

    var clearBtn = state.searchId
      ? '<button type="button" class="yd245-na-search-clear" onclick="yd245ClearSearchId()">✕</button>'
      : "";

    wrap.innerHTML =
      '<div id="yd245NewAgentPanel" onclick="event.stopPropagation()">' +
      '  <div class="yd245-na-header">' +
      '    <strong style="font-size:15px;color:#ffffff;">YD245 အင်ဂျေစီ</strong>' +
      '    <button type="button" onclick="yd245CloseAgent()" style="background:none;border:none;color:#ffffff;font-size:18px;font-weight:900;cursor:pointer;">✕</button>' +
      "  </div>" +
      '  <div class="yd245-na-scroll">' +
      '    <div class="yd245-na-comm-box">' +
      '      <div class="yd245-na-hero-grid">' +
      '        <button type="button" class="yd245-na-invite-corner-btn" onclick="yd245OpenInviteLink()">ဖိတ်ခေါ်လင့်<br>ကူးမည်</button>' +
      '        <div class="yd245-na-hero-center">' +
      '          <div class="yd245-na-comm-title">ဒီနေ့ ကော်မရှင်</div>' +
      '          <div class="yd245-na-comm-val">' +
      s.todayCommission +
      "</div>" +
      '          <button type="button" class="yd245-na-date-btn" onclick="yd245OpenDatePicker()">' +
      "            <span>" +
      dateBtnText +
      "</span>" +
      "            <span>⌄</span>" +
      "          </button>" +
      "        </div>" +
      '        <div aria-hidden="true"></div>' +
      "      </div>" +
      '      <div class="yd245-na-search-row">' +
      '        <span style="font-size:13px;color:#15803d;">🔍</span>' +
      '        <input id="yd245AgentIdSearch" type="text" class="yd245-na-search-input" placeholder="ID ရိုက်ရှာပါ..." value="' +
      String(state.searchId || "").replace(/"/g, "&quot;") +
      '" oninput="yd245OnSearchIdInput(this.value)" />' +
      clearBtn +
      "      </div>" +
      "    </div>" +
      '    <div class="yd245-na-action-row">' +
      '      <button type="button" class="yd245-na-bonus-corner-btn" onclick="yd245OpenAgentBonus()">အေးဂျင့်<br>ဘောနက်များ</button>' +
      '      <button type="button" class="yd245-na-inv-reward-btn" onclick="yd245OpenInviteReward()">ဖိတ်ခေါ်ဆုကြေး</button>' +
      '      <button type="button" class="yd245-na-mybonus-btn" onclick="yd245OpenMyBonuses()">မိမိဘောနက်များ<br>ကြည့်ရန်</button>' +
      "    </div>" +
      '    <div class="yd245-na-stat-card">' +
      '      <div class="yd245-na-row-center">' +
      '        <div class="yd245-na-num">' +
      s.regCount +
      "</div>" +
      '        <div class="yd245-na-lbl">စရင်းသွင်းသူအရေအတွက်</div>' +
      "      </div>" +
      '      <div class="yd245-na-row-2col">' +
      '        <div><div class="yd245-na-num">' +
      s.depositUsers +
      '</div><div class="yd245-na-lbl">ငွေသွင်းဉီးရေ</div></div>' +
      '        <div><div class="yd245-na-num">' +
      s.depositAmount +
      '</div><div class="yd245-na-lbl">ငွေသွင်းပမာန</div></div>' +
      "      </div>" +
      '      <div class="yd245-na-row-2col">' +
      '        <div><div class="yd245-na-num">' +
      s.betUsers +
      '</div><div class="yd245-na-lbl">လောင်းကစားလုပ်သူ<br>ဉီးရေ</div></div>' +
      '        <div><div class="yd245-na-num">' +
      s.betAmount +
      '</div><div class="yd245-na-lbl">စုစုပေါင်း<br>ပမာန</div></div>' +
      "      </div>" +
      '      <div class="yd245-na-row-2col">' +
      '        <div><div class="yd245-na-num">' +
      s.firstDepositUsers +
      '</div><div class="yd245-na-lbl">ပထမဆုံးငွေ<br>ဖြည့်ဉီးရေ</div></div>' +
      '        <div><div class="yd245-na-num">' +
      s.firstDepositAmount +
      '</div><div class="yd245-na-lbl">စုစုပေါင်း<br>ငွေဖြည့်ပမာန</div></div>' +
      "      </div>" +
      "    </div>" +
      '    <div class="yd245-na-sub-title">လက်အောက်ငယ်သား စာရင်း</div>' +
      '    <div class="yd245-na-member-box">' +
      '      <div class="yd245-na-member-stats">' +
      '        <div><div class="yd245-na-num">' +
      s.todayNewMembers +
      '</div><div class="yd245-na-lbl">ဒီနေ့ မာန်ဘာသစ်ဉီးရေ</div></div>' +
      '        <div><div class="yd245-na-num">' +
      s.totalMembers +
      '</div><div class="yd245-na-lbl">စုစုပေါင်းမာန်ဘာ</div></div>' +
      "      </div>" +
      "    </div>" +
      membersHtml +
      "  </div>" +
      toastHtml +
      "</div>";

    syncPickerModal();

    if (state.searchId) {
      var inp = document.getElementById("yd245AgentIdSearch");
      if (inp && document.activeElement !== inp) {
        inp.focus();
        var len = inp.value.length;
        try {
          inp.setSelectionRange(len, len);
        } catch (e) {}
      }
    }
  }

  window.yd245OnSearchIdInput = function (val) {
    state.searchId = String(val || "");
    renderView();
  };

  window.yd245ClearSearchId = function () {
    state.searchId = "";
    renderView();
  };

  window.yd245OpenAgent = function () {
    state.open = true;
    state.view = "main";
    state.inviteSubModal = "";
    state.members = loadMembers();
    state.bonuses = loadBonuses();
    state.inviteClaims = loadInviteClaims();
    state.checkin = loadCheckinState();
    state.giftClaims = loadGiftClaims();
    renderView();
  };

  window.yd245CloseAgent = function () {
    state.open = false;
    state.pickerOpen = false;
    state.inviteSubModal = "";
    renderView();
  };

  window.yd245OpenInviteLink = function () {
    copyLinkText(getInviteLink());
    state.view = "invite";
    renderView();
  };

  window.yd245CopyInviteLinkNow = function () {
    copyLinkText(getInviteLink());
  };

  window.yd245OpenAgentBonus = function () {
    state.view = "bonus";
    state.bonusTab = "pending";
    state.bonuses = loadBonuses();
    renderView();
  };

  window.yd245OpenMyBonuses = function () {
    state.view = "myBonuses";
    state.members = loadMembers();
    state.bonuses = loadBonuses();
    state.inviteClaims = loadInviteClaims();
    state.checkin = loadCheckinState();
    state.giftClaims = loadGiftClaims();
    renderView();
  };

  window.yd245OpenGiftCode = function () {
    state.view = "giftCode";
    state.giftClaims = loadGiftClaims();
    renderView();
  };

  window.yd245OnGiftCodeInput = function (val) {
    state.giftInput = String(val || "");
  };

  window.yd245RedeemGiftCode = function () {
    var inpEl = document.getElementById("yd245GiftCodeInput");
    var rawCode = inpEl ? inpEl.value : state.giftInput;
    var code = String(rawCode || "")
      .trim()
      .toUpperCase();
    state.giftInput = code;

    if (!code) {
      showToast("ကျေးဇူးပြု၍ လက်ဆောင်ကုဒ်ကို ထည့်ပါ။");
      return;
    }

    var already = state.giftClaims.some(function (x) {
      return String(x.code || "").toUpperCase() === code;
    });
    if (already) {
      showToast("ဤလက်ဆောင်ကုဒ် ရယူပြီးပါပြီ။");
      return;
    }

    var cfg = GIFT_CODES[code];
    if (!cfg || Number(cfg.amount || 0) <= 0) {
      showToast("လက်ဆောင်ကုဒ် မှားယွင်းနေပါသည်။");
      return;
    }

    var amt = Number(cfg.amount);
    var rec = {
      code: code,
      amount: amt,
      label: cfg.label || "လက်ဆောင်ကုဒ်",
      claimedAt: formatNowStamp()
    };
    state.giftClaims.unshift(rec);
    saveGiftClaims(state.giftClaims);
    creditMyAccountDirect(amt);
    state.giftInput = "";
    showToast("လက်ဆောင်ကုဒ် " + formatKyat(amt) + " ရရှိပြီးပါပြီ!");
    renderView();
  };

  window.yd245ClaimDailyCheckin = function () {
    var todayIso = formatIsoYmd(getTodayDateObj());
    var todayDep = getMyDepositForDate(todayIso);
    var ci = loadCheckinState();

    if (ci.lastClaimDate === todayIso) {
      showToast("ဒီနေ့ Check-in ယူပြီးပါပြီ။");
      return;
    }
    if (Number(ci.streakCount || 0) >= 7) {
      showToast("၇ ရက်လုံး ယူပြီးပါပြီ။");
      return;
    }
    if (todayDep < DAILY_CHECKIN_MIN_DEPOSIT) {
      showToast("ယနေ့ ငွေသွင်း 5,000 ရှိမှသာ ဝင်ယူလို့ရမည်။");
      return;
    }

    var dayObj = CHECKIN_REWARDS[Number(ci.streakCount || 0)];
    var rewardAmt = Number((dayObj && dayObj.amount) || 0);
    ci.streakCount = Number(ci.streakCount || 0) + 1;
    ci.lastClaimDate = todayIso;
    ci.totalCollected = Number(ci.totalCollected || 0) + rewardAmt;
    ci.claimedDays.push({
      day: dayObj.day,
      amount: rewardAmt,
      date: todayIso,
      time: formatNowStamp()
    });

    state.checkin = ci;
    saveCheckinState(ci);
    creditMyAccountDirect(rewardAmt);
    showToast(dayObj.day + " နေ့ ဘောနက် " + formatKyat(rewardAmt) + " ရရှိပါပြီ!");
    renderView();
  };

  window.yd245RecordMyDeposit = function (amount, dateIso) {
    var dIso = String(dateIso || formatIsoYmd(getTodayDateObj()));
    var addAmt = Number(amount || 0);
    if (addAmt <= 0) return;
    var map = loadMyDeposits();
    map[dIso] = Number(map[dIso] || 0) + addAmt;
    saveMyDeposits(map);
    if (state.open && (state.view === "myBonuses" || state.view === "giftCode")) {
      renderView();
    }
  };

  window.yd245AddGiftCode = function (codeStr, amountNum, labelStr) {
    var c = String(codeStr || "")
      .trim()
      .toUpperCase();
    var a = Number(amountNum || 0);
    if (!c || a <= 0) return;
    GIFT_CODES[c] = { amount: a, label: String(labelStr || "လက်ဆောင်ကုဒ်") };
  };

  window.yd245OpenInviteReward = function () {
    state.view = "inviteReward";
    state.inviteSubModal = "";
    state.members = loadMembers();
    state.inviteClaims = loadInviteClaims();
    renderView();
  };

  window.yd245OpenInviteSubModal = function (kind) {
    state.inviteSubModal = kind || "";
    renderView();
  };

  window.yd245CloseInviteSubModal = function () {
    state.inviteSubModal = "";
    renderView();
  };

  window.yd245ClaimInviteTier = function (tierNum) {
    var t = INVITE_TIERS.find(function (x) {
      return Number(x.tier) === Number(tierNum);
    });
    if (!t || state.inviteClaims[String(t.tier)]) return;

    var qualified = 0;
    for (var i = 0; i < state.members.length; i++) {
      if (Number((state.members[i] && state.members[i].deposit) || 0) >= t.minDeposit) {
        qualified += 1;
      }
    }
    if (state.members.length < t.invites || qualified < t.invites) {
      showToast("သတ်မှတ်ချက် မပြည့်သေးပါ");
      return;
    }

    state.inviteClaims[String(t.tier)] = {
      claimedAt: formatNowStamp(),
      reward: t.reward
    };
    saveInviteClaims(state.inviteClaims);
    creditMyAccountDirect(t.reward);
    showToast("ဆု (" + t.tier + ") " + formatKyat(t.reward) + " ရရှိပြီးပါပြီ");
    renderView();
  };

  window.yd245BackToMainAgent = function () {
    state.view = "main";
    state.inviteSubModal = "";
    renderView();
  };

  window.yd245SetBonusTab = function (tab) {
    state.bonusTab = tab;
    renderView();
  };

  window.yd245ClaimBonus = function (id) {
    for (var i = 0; i < state.bonuses.length; i++) {
      if (String(state.bonuses[i].id) === String(id)) {
        state.bonuses[i].status = "claimed";
        state.bonuses[i].claimedTime = formatNowStamp();
        break;
      }
    }
    saveBonuses(state.bonuses);
    state.bonusTab = "claimed";
    renderView();
  };

  window.yd245SendBonus = function (opts) {
    if (!opts) return;
    var item = {
      id: "b_" + Date.now() + "_" + Math.floor(Math.random() * 1000),
      title: String(opts.title || "ကော်မရှင်ဆုကြေး"),
      amount: Number(opts.amount || 0),
      toUid: opts.toUid ? String(opts.toUid) : "",
      time: String(opts.time || formatNowStamp()),
      status: opts.status || "pending"
    };
    state.bonuses.unshift(item);
    saveBonuses(state.bonuses);
    if (state.open && state.view === "bonus") {
      renderView();
    }
    return item;
  };

  window.yd245OpenDatePicker = function () {
    var past = getPastDatesList(30);
    var exists = past.some(function (d) {
      return d.iso === state.selectedDateIso;
    });
    state.tempDateIso = exists
      ? state.selectedDateIso
      : past[0]
      ? past[0].iso
      : formatIsoYmd(getTodayDateObj());
    state.pickerOpen = true;
    syncPickerModal();
  };

  window.yd245CloseDatePicker = function () {
    state.pickerOpen = false;
    syncPickerModal();
  };

  window.yd245PickTempDate = function (iso) {
    state.tempDateIso = iso;
    syncPickerModal();
  };

  window.yd245ConfirmDatePicker = function () {
    if (state.tempDateIso) {
      state.selectedDateIso = state.tempDateIso;
    }
    state.pickerOpen = false;
    renderView();
  };

  window.yd245AddSubordinate = function (member) {
    if (!member) return;
    var rawId =
      member.id ||
      member.uid ||
      member.userId ||
      member.account ||
      member.phone ||
      "U" + String(Date.now()).slice(-6);
    var todayIso = formatIsoYmd(getTodayDateObj());
    var idx = state.members.findIndex(function (x) {
      return String(x.id) === String(rawId);
    });
    var prev = idx >= 0 ? state.members[idx] : null;
    var depVal =
      member.deposit !== undefined
        ? Number(member.deposit || 0)
        : Number((prev && prev.deposit) || 0);
    var betVal =
      member.bet !== undefined
        ? Number(member.bet || 0)
        : Number((prev && prev.bet) || 0);
    var commVal =
      member.commission !== undefined
        ? Number(member.commission || 0)
        : formatCommNum(betVal * COMMISSION_RATE);

    var item = {
      id: String(rawId),
      deposit: depVal,
      bet: betVal,
      commission: commVal,
      firstDeposit: Boolean(
        member.firstDeposit || (prev && prev.firstDeposit) || depVal > 0
      ),
      date: String(member.date || (prev && prev.date) || todayIso)
    };
    if (idx >= 0) {
      state.members[idx] = item;
    } else {
      state.members.push(item);
    }
    saveMembers(state.members);
    if (state.open) {
      renderView();
    }
  };

  window.yd245RecordSubordinateDeposit = function (memberId, addAmount) {
    if (!memberId) return;
    var idx = state.members.findIndex(function (x) {
      return String(x.id) === String(memberId);
    });
    var curDep = idx >= 0 ? Number(state.members[idx].deposit || 0) : 0;
    window.yd245AddSubordinate({
      id: String(memberId),
      deposit: curDep + Number(addAmount || 0),
      firstDeposit: true
    });
  };

  function labelAgentButtons() {
    var els = document.querySelectorAll("button, div, span, a");
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      if (!el || el.children.length > 0) continue;
      if (
        el.closest &&
        (el.closest("#yd245NewAgentWrap") || el.closest("#yd245PickerModal"))
      )
        continue;
      var t = String(el.textContent || "").trim();
      if (t === "ပရိုမိုးရှင်း" || t === "ပရိုမိုးရှင်း:") {
        el.textContent = "အေးဂျင့်";
        el.style.cursor = "pointer";
        el.style.pointerEvents = "auto";
      }
    }
  }

  document.addEventListener(
    "pointerdown",
    function (ev) {
      var target =
        ev.target && ev.target.closest
          ? ev.target.closest("button, div, span, a")
          : ev.target;
      if (!target) return;
      if (
        target.closest &&
        (target.closest("#yd245NewAgentWrap") ||
          target.closest("#yd245PickerModal"))
      )
        return;
      var txt = String(target.textContent || "")
        .replace(/\s+/g, " ")
        .trim();
      if (
        txt === "အေးဂျင့်" ||
        txt === "ပရိုမိုးရှင်း" ||
        txt === "ပရိုမိုးရှင်း:"
      ) {
        ev.preventDefault();
        ev.stopPropagation();
        if (typeof ev.stopImmediatePropagation === "function") {
          ev.stopImmediatePropagation();
        }
        window.yd245OpenAgent();
      }
    },
    true
  );

  setInterval(function () {
    labelAgentButtons();
    var curTodayIso = formatIsoYmd(getTodayDateObj());
    if (curTodayIso !== state.lastKnownTodayIso) {
      var prevTodayIso = state.lastKnownTodayIso;
      state.lastKnownTodayIso = curTodayIso;
      processMidnightPayout(prevTodayIso);
      if (state.selectedDateIso === prevTodayIso) {
        state.selectedDateIso = curTodayIso;
      }
      if (state.open) {
        renderView();
      }
    }
  }, 1000);

  if (document.body) {
    labelAgentButtons();
  } else {
    document.addEventListener("DOMContentLoaded", labelAgentButtons);
  }
})();
