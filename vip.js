(function () {
  var VIP_TIERS = [
    { level: 1, name: "Vip 1🏆", reqExp: 1000000, monthly: 500, reward: 1000 },
    { level: 2, name: "Vip 2🏆", reqExp: 2500000, monthly: 1500, reward: 2500 },
    { level: 3, name: "Vip 3🏆", reqExp: 5000000, monthly: 4000, reward: 5999 },
    { level: 4, name: "Vip 4🏆", reqExp: 10000000, monthly: 6999, reward: 19999 },
    { level: 5, name: "Vip 5🏆", reqExp: 50000000, monthly: 19999, reward: 39999 },
    { level: 6, name: "Vip 6🏆", reqExp: 150000000, monthly: 39999, reward: 79999 },
    { level: 7, name: "Vip 7🏆", reqExp: 500000000, monthly: 59999, reward: 199999 },
    { level: 8, name: "Vip 8🏆", reqExp: 1000000000, monthly: 199999, reward: 450000 }
  ];

  var EXP_KEYS = [
    "yd245_total_bet_exp_",
    "yd245_bet_total_",
    "yd245_turnover_"
  ];

  function getAccKey() {
    try {
      var sRaw = localStorage.getItem("yd245_active_session_v1");
      if (sRaw) {
        var s = JSON.parse(sRaw);
        if (s && (s.uid || s.phone)) return String(s.uid || s.phone).trim();
      }
    } catch (e) {}
    try {
      var p = localStorage.getItem("yd245_phone");
      if (p && String(p).trim()) return String(p).trim();
    } catch (e) {}
    var el = document.getElementById("displayId") || document.getElementById("meModalId");
    if (el && el.textContent) {
      var clean = el.textContent.replace(/^UID:\s*/i, "").replace(/^ID:\s*/i, "").trim();
      if (clean) return clean;
    }
    return "17651668";
  }

  function expStoreKey() {
    return "yd245_vip_exp_" + getAccKey();
  }

  function getBetExp() {
    var acc = getAccKey();
    var total = 0;

    try {
      var raw = parseFloat(localStorage.getItem(expStoreKey()) || "0");
      if (!isNaN(raw) && raw > total) total = raw;
    } catch (e) {}

    for (var i = 0; i < EXP_KEYS.length; i++) {
      try {
        var v = parseFloat(localStorage.getItem(EXP_KEYS[i] + acc) || "0");
        if (!isNaN(v) && v > total) total = v;
      } catch (e) {}
    }

    if (typeof window.yd245TotalBetExp === "number" && isFinite(window.yd245TotalBetExp) && window.yd245TotalBetExp > total) {
      total = window.yd245TotalBetExp;
    }

    return Math.max(0, total);
  }

  function setBetExp(val) {
    var n = Math.max(0, Number(val) || 0);
    try {
      localStorage.setItem(expStoreKey(), String(n));
    } catch (e) {}
    window.yd245TotalBetExp = n;
    return n;
  }

  // 100 ထိုးရင် 100 exp တက်မယ် (ပြင်ပ bet hook တွေက ခေါ်သုံးနိုင်တယ်)
  window.yd245AddBetExp = function (betAmount) {
    var amt = Math.max(0, Number(betAmount) || 0);
    if (amt <= 0) return getBetExp();
    var next = setBetExp(getBetExp() + amt);
    autoGrantReachedVipRewards();
    if (document.getElementById("yd245VipFullScreen") && document.getElementById("yd245VipFullScreen").classList.contains("is-open")) {
      renderVipFullScreen();
    }
    return next;
  };

  // window.yd245RecordBet ရှိနေရင် wrapping လုပ်ပြီး exp ထည့်မယ်
  function hookBetRecorder() {
    if (window.__yd245VipBetHooked) return;
    if (typeof window.yd245RecordBet === "function") {
      window.__yd245VipBetHooked = true;
      var orig = window.yd245RecordBet;
      window.yd245RecordBet = function () {
        var res = orig.apply(this, arguments);
        var arg0 = arguments[0];
        var amt = 0;
        if (typeof arg0 === "number") amt = arg0;
        else if (arg0 && typeof arg0 === "object") amt = Number(arg0.amount || arg0.bet || arg0.stake || 0);
        if (amt > 0) window.yd245AddBetExp(amt);
        return res;
      };
    }
  }

  function getCurrentVipLevel(exp) {
    var lvl = 0;
    for (var i = 0; i < VIP_TIERS.length; i++) {
      if (exp >= VIP_TIERS[i].reqExp) lvl = VIP_TIERS[i].level;
    }
    return lvl;
  }

  function vipRewardClaimedKey(level) {
    return "yd245_vip_reward_once_" + getAccKey() + "_lv" + level;
  }

  function isVipRewardClaimed(level) {
    try {
      return localStorage.getItem(vipRewardClaimedKey(level)) === "1";
    } catch (e) {
      return false;
    }
  }

  function markVipRewardClaimed(level) {
    try {
      localStorage.setItem(vipRewardClaimedKey(level), "1");
    } catch (e) {}
  }

  // လကုန်ပြီး ၁ ရက်နေ့ မနက် ၉ နာရီ (YYYY-MM) key
  function getCurrentCycleStamp() {
    var now = new Date();
    var y = now.getFullYear();
    var m = now.getMonth() + 1;
    var d = now.getDate();
    var h = now.getHours();

    // ၁ ရက်နေ့ မနက် ၉ နာရီ မကျော်သေးရင် ပြီးခဲ့တဲ့ လ cycle ကို ယူမယ်
    if (d === 1 && h < 9) {
      m -= 1;
      if (m < 1) {
        m = 12;
        y -= 1;
      }
    }
    return y + "-" + String(m).padStart(2, "0");
  }

  function isMonthlyAutoDue() {
    var now = new Date();
    return now.getDate() >= 1 && (now.getDate() > 1 || now.getHours() >= 9);
  }

  function monthlyAutoKey(level, stamp) {
    return "yd245_vip_monthly_auto_" + getAccKey() + "_lv" + level + "_" + stamp;
  }

  function fmtNum(num) {
    var v = Math.max(0, Number(num) || 0);
    return String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  }

  function notify(msg) {
    if (window.yd245BonusGate && typeof window.yd245BonusGate.showToast === "function") {
      window.yd245BonusGate.showToast(msg);
      return;
    }
    alert(msg);
  }

  function addBalanceToAccount(amount) {
    var amt = Math.max(0, Number(amount || 0));
    if (amt <= 0) return;

    var g = window.yd245BonusGate;
    if (g && typeof g.setBonusBal === "function" && typeof g.getBonusBal === "function") {
      g.setBonusBal(g.getBonusBal() + amt);
      if (typeof window.yd245SyncBalanceUI === "function" && typeof g.getCombined === "function") {
        window.yd245SyncBalanceUI(g.getCombined());
        return;
      }
    }

    if (typeof window.applyYd245BetWin === "function") {
      window.applyYd245BetWin(amt);
      return;
    }

    var cur = typeof window.currentUserUnit === "number" ? window.currentUserUnit : 0;
    var next = cur + amt;
    window.currentUserUnit = next;
    if (typeof window.yd245SyncBalanceUI === "function") {
      window.yd245SyncBalanceUI(next);
    }
  }

  function autoGrantReachedVipRewards() {
    hookBetRecorder();
    var exp = getBetExp();
    var reachedLvl = getCurrentVipLevel(exp);
    var newlyGranted = [];

    for (var i = 0; i < VIP_TIERS.length; i++) {
      var t = VIP_TIERS[i];
      if (exp >= t.reqExp && !isVipRewardClaimed(t.level)) {
        markVipRewardClaimed(t.level);
        addBalanceToAccount(t.reward);
        newlyGranted.push(t);
      }
    }

    syncVipBadgeText(reachedLvl);

    if (newlyGranted.length > 0) {
      var lastTier = newlyGranted[newlyGranted.length - 1];
      notify(lastTier.name + " တက်သွားပါပြီ! Vip ဆုကြေး " + fmtNum(lastTier.reward) + " ရရှိပါသည်");
    }
  }

  function autoGrantMonthlyIfDue() {
    if (!isMonthlyAutoDue()) return;
    var exp = getBetExp();
    var curLvl = getCurrentVipLevel(exp);
    if (curLvl <= 0) return;

    var tier = VIP_TIERS[curLvl - 1];
    var stamp = getCurrentCycleStamp();
    var key = monthlyAutoKey(tier.level, stamp);

    try {
      if (localStorage.getItem(key) === "1") return;
      localStorage.setItem(key, "1");
    } catch (e) {}

    addBalanceToAccount(tier.monthly);
    notify(tier.name + " လစဉ်ကြေး " + fmtNum(tier.monthly) + " ကို အလိုအလျောက် ထည့်သွင်းပေးပြီးပါပြီ");
  }

  function syncVipBadgeText(lvl) {
    var badges = document.querySelectorAll(".vip-badge, [id*='vipBadge'], [id*='VipBadge']");
    for (var i = 0; i < badges.length; i++) {
      badges[i].textContent = "Vip " + lvl;
    }
  }

  function ensureVipFullScreen() {
    if (!document.getElementById("yd245VipFullStyle")) {
      var st = document.createElement("style");
      st.id = "yd245VipFullStyle";
      st.textContent =
        "#yd245VipFullScreen {" +
        "  position: fixed; inset: 0; width: 100vw; height: 100vh;" +
        "  z-index: 2147483647; display: none; flex-direction: column;" +
        "  background: linear-gradient(180deg, #7f1d1d 0%, #450a0a 100%);" +
        "  color: #ffffff; overflow-y: auto; padding: 12px; box-sizing: border-box;" +
        "}" +
        "#yd245VipFullScreen.is-open { display: flex !important; }" +
        ".yd245-vf-topbar { display:flex; justify-content:space-between; align-items:center; background:rgba(0,0,0,0.45); border:1px solid #f59e0b; border-radius:12px; padding:10px 14px; margin-bottom:10px; }" +
        ".yd245-vf-title { font-size:18px; font-weight:900; color:#fde047; }" +
        ".yd245-vf-back { background:#f59e0b; color:#000000; border:none; border-radius:8px; padding:6px 12px; font-size:12px; font-weight:900; cursor:pointer; }" +
        ".yd245-vf-exp-box { background:rgba(0,0,0,0.45); border:1px solid #fde047; border-radius:12px; padding:12px; margin-bottom:12px; display:flex; justify-content:space-between; align-items:center; }" +
        ".yd245-vf-exp-label { font-size:13px; color:#fef08a; font-weight:700; }" +
        ".yd245-vf-exp-val { font-size:18px; color:#4ade80; font-weight:900; }" +
        ".yd245-vf-card { background:rgba(0,0,0,0.48); border:1px solid rgba(253,224,71,0.45); border-radius:14px; padding:12px; margin-bottom:10px; }" +
        ".yd245-vf-card-head { display:flex; justify-content:space-between; align-items:center; margin-bottom:8px; }" +
        ".yd245-vf-lv-name { font-size:16px; font-weight:900; color:#fde047; }" +
        ".yd245-vf-lv-status { font-size:11px; font-weight:800; padding:3px 8px; border-radius:999px; background:rgba(255,255,255,0.12); color:#f8fafc; }" +
        ".yd245-vf-grid { display:grid; grid-template-columns:repeat(3,1fr); gap:6px; background:rgba(0,0,0,0.35); border-radius:10px; padding:8px; text-align:center; }" +
        ".yd245-vf-col-title { font-size:11px; color:#cbd5e1; margin-bottom:3px; }" +
        ".yd245-vf-col-val { font-size:13px; font-weight:900; color:#ffffff; }" +
        ".yd245-vf-card-note { margin-top:8px; font-size:11px; color:#fde68a; text-align:center; }" +
        ".yd245-vf-footer-note { margin-top:6px; margin-bottom:18px; padding:12px; border-radius:12px; background:rgba(0,0,0,0.45); border:1px solid rgba(253,224,71,0.35); font-size:12px; color:#fef08a; text-align:center; line-height:1.6; }";
      document.head.appendChild(st);
    }

    var screen = document.getElementById("yd245VipFullScreen");
    if (!screen) {
      screen = document.createElement("div");
      screen.id = "yd245VipFullScreen";
      screen.innerHTML =
        '<div class="yd245-vf-topbar">' +
        '  <div class="yd245-vf-title">Vip ဆုကြေးများ</div>' +
        '  <button type="button" class="yd245-vf-back" id="yd245VipBackBtn">← Back</button>' +
        "</div>" +
        '<div class="yd245-vf-exp-box">' +
        '  <div class="yd245-vf-exp-label">exp</div>' +
        '  <div class="yd245-vf-exp-val" id="yd245VipTotalExpText">0</div>' +
        "</div>" +
        '<div id="yd245VipCardsContainer"></div>' +
        '<div class="yd245-vf-footer-note">Vipဆုကြေးများကို လကုန်ပြီး 1ရက်နေ့ မနတ် 9နာရီမှာ တိုက်ရိုတ်ထည့်သွင်းပေးပါမည်။</div>';
      document.body.appendChild(screen);

      document.getElementById("yd245VipBackBtn").addEventListener("click", function (ev) {
        ev.stopPropagation();
        screen.classList.remove("is-open");
        screen.style.setProperty("display", "none", "important");
      });
    }

    autoGrantReachedVipRewards();
    autoGrantMonthlyIfDue();
    renderVipFullScreen();
    screen.classList.add("is-open");
    screen.style.setProperty("display", "flex", "important");
    screen.scrollTop = 0;
  }

  function renderVipFullScreen() {
    var exp = getBetExp();
    var curLvl = getCurrentVipLevel(exp);
    syncVipBadgeText(curLvl);

    var expTextEl = document.getElementById("yd245VipTotalExpText");
    if (expTextEl) expTextEl.textContent = fmtNum(exp);

    var container = document.getElementById("yd245VipCardsContainer");
    if (!container) return;

    container.innerHTML = VIP_TIERS.map(function (t) {
      var unlocked = exp >= t.reqExp;
      var rewardDone = isVipRewardClaimed(t.level);
      var statusText = unlocked
        ? (rewardDone ? "ရရှိပြီး (တစ်ခါသာ)" : "ရောက်ရှိပြီး")
        : "မပြည့်သေးပါ";

      return (
        '<div class="yd245-vf-card">' +
        '  <div class="yd245-vf-card-head">' +
        '    <div class="yd245-vf-lv-name">' + t.name + "</div>" +
        '    <div class="yd245-vf-lv-status">' + statusText + "</div>" +
        "  </div>" +
        '  <div class="yd245-vf-grid">' +
        '    <div><div class="yd245-vf-col-title">ထိုးကြေးပမာဏ exp</div><div class="yd245-vf-col-val">' + fmtNum(t.reqExp) + "</div></div>" +
        '    <div><div class="yd245-vf-col-title">လစဉ်ကြေး</div><div class="yd245-vf-col-val">' + fmtNum(t.monthly) + "</div></div>" +
        '    <div><div class="yd245-vf-col-title">vipဆုကြေး</div><div class="yd245-vf-col-val">' + fmtNum(t.reward) + "</div></div>" +
        "  </div>" +
        '  <div class="yd245-vf-card-note">အကောင့်တစ်ကောင့်လျှင် Vip ဆုကြေးများ တစ်ခါပဲရယူနိုင်သည်။</div>' +
        "</div>"
      );
    }).join("");
  }

  window.openVipRewardModal = function () {
    ensureVipFullScreen();
  };

  var prevAccOnAction = window.yd245AccOnAction;
  window.yd245AccOnAction = function (act) {
    if (act === "vip") {
      window.openVipRewardModal();
      return;
    }
    if (typeof prevAccOnAction === "function") {
      return prevAccOnAction(act);
    }
  };

  document.addEventListener("click", function (ev) {
    var card = ev.target && ev.target.closest ? ev.target.closest("[data-acc-action='vip'], .me-card, button, div") : null;
    if (!card) return;
    if (card.closest && card.closest("#yd245VipFullScreen")) return;
    var txt = String(card.textContent || "").replace(/\s+/g, " ").trim();
    if (txt === "VIP ဆုကြေး" || txt === "Vip ဆုကြေး") {
      ev.preventDefault();
      ev.stopPropagation();
      window.openVipRewardModal();
    }
  }, true);

  setInterval(function () {
    autoGrantReachedVipRewards();
    autoGrantMonthlyIfDue();
  }, 1500);
})();
