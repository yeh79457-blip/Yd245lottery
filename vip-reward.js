(function () {
  var VIP_TIERS = [
    { level: 1, name: "Vip 1", reqDeposit: 200000, monthly: 2000, reward: 1500 },
    { level: 2, name: "Vip 2", reqDeposit: 700000, monthly: 5000, reward: 3000 },
    { level: 3, name: "Vip 3", reqDeposit: 1500000, monthly: 7000, reward: 5000 },
    { level: 4, name: "Vip 4", reqDeposit: 2500000, monthly: 15000, reward: 10000 },
    { level: 5, name: "Vip 5", reqDeposit: 5000000, monthly: 25000, reward: 39999 },
    { level: 6, name: "Vip 6", reqDeposit: 10000000, monthly: 50000, reward: 99999 }
  ];

  var MONTH_MS = 30 * 24 * 60 * 60 * 1000;

  function getAccKey() {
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

  function getDepositedAmount() {
    var g = window.yd245BonusGate;
    if (g && typeof g.getDepositBal === "function") {
      var d = Number(g.getDepositBal() || 0);
      if (!isNaN(d) && d > 0) return d;
    }
    try {
      var raw = parseFloat(localStorage.getItem("yd245_acc_deposited_total_" + getAccKey()) || "0");
      if (!isNaN(raw) && raw > 0) return raw;
    } catch (e) {}
    return 0;
  }

  function getCurrentVipLevel(depAmt) {
    var lvl = 0;
    for (var i = 0; i < VIP_TIERS.length; i++) {
      if (depAmt >= VIP_TIERS[i].reqDeposit) {
        lvl = VIP_TIERS[i].level;
      }
    }
    return lvl;
  }

  function getAccountCycleStartMs() {
    var key = "yd245_vip_cycle_start_" + getAccKey();
    try {
      var saved = parseInt(localStorage.getItem(key) || "0", 10);
      if (saved && !isNaN(saved) && saved > 0) return saved;
      var now = Date.now();
      localStorage.setItem(key, String(now));
      return now;
    } catch (e) {
      return Date.now();
    }
  }

  function isOneMonthElapsed() {
    var startMs = getAccountCycleStartMs();
    return (Date.now() - startMs) >= MONTH_MS;
  }

  function vipRewardClaimedKey(level) {
    return "yd245_vip_reward_once_" + getAccKey() + "_lv" + level;
  }

  function monthlyClaimedKey(level) {
    return "yd245_vip_monthly_once_" + getAccKey() + "_lv" + level;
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

  function isMonthlyClaimed(level) {
    try {
      return localStorage.getItem(monthlyClaimedKey(level)) === "1";
    } catch (e) {
      return false;
    }
  }

  function markMonthlyClaimed(level) {
    try {
      localStorage.setItem(monthlyClaimedKey(level), "1");
    } catch (e) {}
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
    var depAmt = getDepositedAmount();
    var reachedLvl = getCurrentVipLevel(depAmt);
    var newlyGranted = [];

    for (var i = 0; i < VIP_TIERS.length; i++) {
      var t = VIP_TIERS[i];
      if (depAmt >= t.reqDeposit && !isVipRewardClaimed(t.level)) {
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
        "  position: fixed;" +
        "  inset: 0;" +
        "  width: 100vw;" +
        "  height: 100vh;" +
        "  z-index: 2147483646;" +
        "  display: none;" +
        "  flex-direction: column;" +
        "  background: linear-gradient(180deg, #7f1d1d 0%, #450a0a 100%);" +
        "  color: #ffffff;" +
        "  overflow-y: auto;" +
        "  padding: 12px;" +
        "}" +
        ".yd245-vf-topbar {" +
        "  display: flex;" +
        "  justify-content: space-between;" +
        "  align-items: center;" +
        "  background: rgba(0, 0, 0, 0.45);" +
        "  border: 1px solid #f59e0b;" +
        "  border-radius: 12px;" +
        "  padding: 10px 14px;" +
        "  margin-bottom: 10px;" +
        "}" +
        ".yd245-vf-title {" +
        "  font-size: 18px;" +
        "  font-weight: 900;" +
        "  color: #fde047;" +
        "}" +
        ".yd245-vf-back {" +
        "  background: #f59e0b;" +
        "  color: #000000;" +
        "  border: none;" +
        "  border-radius: 8px;" +
        "  padding: 6px 12px;" +
        "  font-size: 12px;" +
        "  font-weight: 900;" +
        "  cursor: pointer;" +
        "}" +
        ".yd245-vf-dep-box {" +
        "  background: rgba(0, 0, 0, 0.45);" +
        "  border: 1px solid #fde047;" +
        "  border-radius: 12px;" +
        "  padding: 12px;" +
        "  margin-bottom: 12px;" +
        "  display: flex;" +
        "  justify-content: space-between;" +
        "  align-items: center;" +
        "}" +
        ".yd245-vf-dep-label {" +
        "  font-size: 13px;" +
        "  color: #fef08a;" +
        "  font-weight: 700;" +
        "}" +
        ".yd245-vf-dep-val {" +
        "  font-size: 18px;" +
        "  color: #4ade80;" +
        "  font-weight: 900;" +
        "}" +
        ".yd245-vf-card {" +
        "  background: rgba(0, 0, 0, 0.48);" +
        "  border: 1px solid rgba(253, 224, 71, 0.45);" +
        "  border-radius: 14px;" +
        "  padding: 12px;" +
        "  margin-bottom: 10px;" +
        "}" +
        ".yd245-vf-card-head {" +
        "  display: flex;" +
        "  justify-content: space-between;" +
        "  align-items: center;" +
        "  margin-bottom: 8px;" +
        "}" +
        ".yd245-vf-lv-name {" +
        "  font-size: 16px;" +
        "  font-weight: 900;" +
        "  color: #fde047;" +
        "}" +
        ".yd245-vf-lv-status {" +
        "  font-size: 11px;" +
        "  font-weight: 800;" +
        "  padding: 3px 8px;" +
        "  border-radius: 999px;" +
        "  background: rgba(255, 255, 255, 0.12);" +
        "  color: #f8fafc;" +
        "}" +
        ".yd245-vf-grid {" +
        "  display: grid;" +
        "  grid-template-columns: repeat(3, 1fr);" +
        "  gap: 6px;" +
        "  background: rgba(0, 0, 0, 0.35);" +
        "  border-radius: 10px;" +
        "  padding: 8px;" +
        "  margin-bottom: 8px;" +
        "  text-align: center;" +
        "}" +
        ".yd245-vf-col-title {" +
        "  font-size: 11px;" +
        "  color: #cbd5e1;" +
        "  margin-bottom: 3px;" +
        "}" +
        ".yd245-vf-col-val {" +
        "  font-size: 13px;" +
        "  font-weight: 900;" +
        "  color: #ffffff;" +
        "}" +
        ".yd245-vf-note {" +
        "  font-size: 11px;" +
        "  color: #fde68a;" +
        "  margin-bottom: 8px;" +
        "}" +
        ".yd245-vf-actions {" +
        "  display: flex;" +
        "  gap: 8px;" +
        "}" +
        ".yd245-vf-btn {" +
        "  flex: 1;" +
        "  border: none;" +
        "  border-radius: 9px;" +
        "  padding: 9px 10px;" +
        "  font-size: 12px;" +
        "  font-weight: 900;" +
        "  cursor: pointer;" +
        "}" +
        ".yd245-vf-btn-claim {" +
        "  background: linear-gradient(135deg, #22c55e, #15803d);" +
        "  color: #ffffff;" +
        "}" +
        ".yd245-vf-btn-disabled {" +
        "  background: #475569;" +
        "  color: #cbd5e1;" +
        "  cursor: not-allowed;" +
        "}";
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
        '<div class="yd245-vf-dep-box">' +
        '  <div class="yd245-vf-dep-label">ငွေသွင်းပမာဏ</div>' +
        '  <div class="yd245-vf-dep-val" id="yd245VipTotalDepText">0</div>' +
        "</div>" +
        '<div id="yd245VipCardsContainer"></div>';
      document.body.appendChild(screen);

      document.getElementById("yd245VipBackBtn").addEventListener("click", function () {
        screen.style.display = "none";
      });
    }

    autoGrantReachedVipRewards();
    renderVipFullScreen();
    screen.style.display = "flex";
  }

  function renderVipFullScreen() {
    var depAmt = getDepositedAmount();
    var curLvl = getCurrentVipLevel(depAmt);
    var monthReady = isOneMonthElapsed();
    syncVipBadgeText(curLvl);

    var depTextEl = document.getElementById("yd245VipTotalDepText");
    if (depTextEl) depTextEl.textContent = fmtNum(depAmt);

    var container = document.getElementById("yd245VipCardsContainer");
    if (!container) return;

    container.innerHTML = VIP_TIERS.map(function (t) {
      var unlocked = depAmt >= t.reqDeposit;
      var rewardDone = isVipRewardClaimed(t.level);
      var monthlyDone = isMonthlyClaimed(t.level);

      var statusText = unlocked ? ("ရောက်ရှိပြီး (Vip " + t.level + ")") : "မပြည့်သေးပါ";
      var rewardBtnText = rewardDone
        ? "Vip ဆုကြေး ရယူပြီး"
        : (unlocked ? ("ဆုကြေးယူရန် (" + fmtNum(t.reward) + ")") : "ငွေသွင်းမပြည့်သေး");
      var rewardCls = (!unlocked || rewardDone) ? "yd245-vf-btn-disabled" : "yd245-vf-btn-claim";
      var rewardDis = (!unlocked || rewardDone) ? " disabled" : "";

      var canClaimMonthlyNow = (curLvl === t.level) && monthReady && !monthlyDone;
      var monthlyBtnText;
      if (monthlyDone) {
        monthlyBtnText = "လစဉ်ကြေး ထုတ်ပြီး (နောက်လ ထပ်မရပါ)";
      } else if (curLvl !== t.level) {
        monthlyBtnText = "လက်ရှိ Vip လစဉ်ကြေးသာ ထုတ်ယူနိုင်";
      } else if (!monthReady) {
        monthlyBtnText = "၁ လပြည့်မှ လစဉ်ကြေး ထုတ်နိုင်မည်";
      } else {
        monthlyBtnText = "လစဉ်ကြေးယူရန် (" + fmtNum(t.monthly) + ")";
      }
      var monthlyCls = canClaimMonthlyNow ? "yd245-vf-btn-claim" : "yd245-vf-btn-disabled";
      var monthlyDis = canClaimMonthlyNow ? "" : " disabled";

      return (
        '<div class="yd245-vf-card">' +
        '  <div class="yd245-vf-card-head">' +
        '    <div class="yd245-vf-lv-name">' + t.name + "</div>" +
        '    <div class="yd245-vf-lv-status">' + statusText + "</div>" +
        "  </div>" +
        '  <div class="yd245-vf-grid">' +
        '    <div><div class="yd245-vf-col-title">ငွေသွင်း</div><div class="yd245-vf-col-val">' + fmtNum(t.reqDeposit) + "</div></div>" +
        '    <div><div class="yd245-vf-col-title">လစဉ်ကြေး</div><div class="yd245-vf-col-val">' + fmtNum(t.monthly) + "</div></div>" +
        '    <div><div class="yd245-vf-col-title">vipဆုကြေး</div><div class="yd245-vf-col-val">' + fmtNum(t.reward) + "</div></div>" +
        "  </div>" +
        '  <div class="yd245-vf-note">တစ်အကောင့်လျှင် Vip ဆုကြေး တစ်ခါသာရမည် / လစဉ်ကြေး တစ်လတစ်ခါသာ (နောက်လ Vip ထပ်မတက်လျှင် ထပ်မရပါ)</div>' +
        '  <div class="yd245-vf-actions">' +
        '    <button type="button" class="yd245-vf-btn ' + rewardCls + '" data-action="reward" data-lv="' + t.level + '"' + rewardDis + ">" + rewardBtnText + "</button>" +
        '    <button type="button" class="yd245-vf-btn ' + monthlyCls + '" data-action="monthly" data-lv="' + t.level + '"' + monthlyDis + ">" + monthlyBtnText + "</button>" +
        "  </div>" +
        "</div>"
      );
    }).join("");

    var btns = container.querySelectorAll(".yd245-vf-btn");
    for (var i = 0; i < btns.length; i++) {
      btns[i].addEventListener("click", function () {
        var act = this.getAttribute("data-action");
        var lv = parseInt(this.getAttribute("data-lv"), 10);
        if (act === "reward") window.claimVipOneTimeReward(lv);
        if (act === "monthly") window.claimVipMonthlyReward(lv);
      });
    }
  }

  window.claimVipOneTimeReward = function (level) {
    var tier = null;
    for (var i = 0; i < VIP_TIERS.length; i++) {
      if (VIP_TIERS[i].level === Number(level)) {
        tier = VIP_TIERS[i];
        break;
      }
    }
    if (!tier) return;

    var depAmt = getDepositedAmount();
    if (depAmt < tier.reqDeposit) {
      notify(tier.name + " အတွက် ငွေသွင်း " + fmtNum(tier.reqDeposit) + " လိုအပ်ပါသည်");
      return;
    }
    if (isVipRewardClaimed(tier.level)) {
      notify(tier.name + " ဆုကြေး ရယူပြီးသား ဖြစ်ပါသည်");
      return;
    }

    markVipRewardClaimed(tier.level);
    addBalanceToAccount(tier.reward);
    notify(tier.name + " ဆုကြေး " + fmtNum(tier.reward) + " ရရှိပါပြီ");
    renderVipFullScreen();
  };

  window.claimVipMonthlyReward = function (level) {
    var tier = null;
    for (var i = 0; i < VIP_TIERS.length; i++) {
      if (VIP_TIERS[i].level === Number(level)) {
        tier = VIP_TIERS[i];
        break;
      }
    }
    if (!tier) return;

    var depAmt = getDepositedAmount();
    var curLvl = getCurrentVipLevel(depAmt);
    if (curLvl !== tier.level) {
      notify("လက်ရှိရောက်နေသော Vip အဆင့်၏ လစဉ်ကြေးကိုသာ ထုတ်ယူနိုင်ပါသည်");
      return;
    }
    if (!isOneMonthElapsed()) {
      notify("တစ်လပြည့်မှသာ လစဉ်ကြေး ထုတ်ယူနိုင်ပါမည်");
      return;
    }
    if (isMonthlyClaimed(tier.level)) {
      notify(tier.name + " လစဉ်ကြေး ထုတ်ပြီးသား ဖြစ်ပါသည် (နောက်လ Vip ထပ်မတက်လျှင် ထပ်မရပါ)");
      return;
    }

    markMonthlyClaimed(tier.level);
    addBalanceToAccount(tier.monthly);
    notify(tier.name + " လစဉ်ကြေး " + fmtNum(tier.monthly) + " ရရှိပါပြီ");
    renderVipFullScreen();
  };

  window.openVipRewardModal = function () {
    ensureVipFullScreen();
  };

  document.addEventListener("click", function (ev) {
    var card = ev.target && ev.target.closest ? ev.target.closest(".me-card, button, div") : null;
    if (!card) return;
    var txt = String(card.textContent || "").replace(/\s+/g, " ").trim();
    if (txt.indexOf("Vip ဆုကြေး") !== -1 || txt.indexOf("VIP ဆုကြေး") !== -1) {
      ev.preventDefault();
      ev.stopPropagation();
      window.openVipRewardModal();
    }
  }, true);

  setInterval(function () {
    autoGrantReachedVipRewards();
  }, 1500);
})();
