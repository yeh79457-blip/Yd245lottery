(function () {
  "use strict";

  var SESSION_KEY = "yd245_active_session_v1";
  var USERS_KEY = "yd245_registered_users_v1";
  var TX_PREFIX = "yd245_wallet_tx_v1_";
  var BONUS_PREFIX = "yd245_wallet_bonus_claimed_v1_";
  var BRIDGE_CLAIM_KEY = "yd245_claimed_deposit_bonus_v1";
  var FIRST_SEEN_PREFIX = "yd245_wallet_first_seen_v1_";
  var THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;
  var SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

  var BONUS_TIERS = [
    { deposit: 50000, bonus: 5000 },
    { deposit: 100000, bonus: 10000 },
    { deposit: 300000, bonus: 30000 },
    { deposit: 700000, bonus: 70000 },
    { deposit: 1000000, bonus: 100000 }
  ];

  var countdownTimer = null;

  function loadSession() {
    try {
      return JSON.parse(localStorage.getItem(SESSION_KEY) || "null");
    } catch (e) {
      return null;
    }
  }

  function saveSession(s) {
    try {
      localStorage.setItem(SESSION_KEY, JSON.stringify(s));
    } catch (e) {}
  }

  function getAccKey() {
    var s = loadSession();
    if (s && (s.uid || s.userId || s.id)) return String(s.uid || s.userId || s.id).trim();
    if (typeof window.yd245GetAccountProfile === "function") {
      try {
        var p = window.yd245GetAccountProfile();
        if (p && p.userId) return String(p.userId).trim();
      } catch (e) {}
    }
    if (s && s.phone) return String(s.phone).trim();
    return "default_user";
  }

  function findAccountCreatedFromUsers(accKey) {
    try {
      var users = JSON.parse(localStorage.getItem(USERS_KEY) || "[]");
      if (!Array.isArray(users)) return 0;
      for (var i = 0; i < users.length; i++) {
        var u = users[i];
        if (!u) continue;
        if (String(u.phone || "") === accKey || String(u.uid || "") === accKey) {
          var ts = Number(u.createdAt || u.registeredAt || u.loggedInAt || 0);
          if (isFinite(ts) && ts > 0) return ts;
        }
      }
    } catch (e) {}
    return 0;
  }

  function getAccountCreatedMs() {
    var key = FIRST_SEEN_PREFIX + getAccKey();
    try {
      var saved = parseInt(localStorage.getItem(key) || "0", 10);
      if (isFinite(saved) && saved > 0) return saved;
    } catch (e) {}

    var fromUsers = findAccountCreatedFromUsers(getAccKey());
    if (fromUsers > 0) {
      try {
        localStorage.setItem(key, String(fromUsers));
      } catch (e) {}
      return fromUsers;
    }

    var s = loadSession();
    var baseTs = s && s.loggedInAt && isFinite(Number(s.loggedInAt)) ? Number(s.loggedInAt) : Date.now();
    try {
      localStorage.setItem(key, String(baseTs));
    } catch (e) {}
    return baseTs;
  }

  function loadTxList() {
    try {
      var raw = localStorage.getItem(TX_PREFIX + getAccKey()) || "[]";
      var arr = JSON.parse(raw);
      return Array.isArray(arr) ? arr : [];
    } catch (e) {
      return [];
    }
  }

  function saveTxList(arr) {
    try {
      localStorage.setItem(TX_PREFIX + getAccKey(), JSON.stringify(arr));
    } catch (e) {}
  }

  function getEffectiveTotalDeposit(txList) {
    var txDep = 0;
    for (var i = 0; i < (txList || []).length; i++) {
      if (txList[i].type !== "withdraw") txDep += Math.max(0, Number(txList[i].amount) || 0);
    }

    var uid = String(getAccKey() || "").replace(/\D/g, "");
    var keys = ["yd245_total_deposit_v1"];
    if (uid) keys.push("yd245_total_deposit_v1_" + uid);

    var storageDep = 0;
    for (var k = 0; k < keys.length; k++) {
      try {
        var raw = localStorage.getItem(keys[k]);
        var v = Number(String(raw || "0").replace(/[^0-9.-]/g, ""));
        if (isFinite(v) && v > storageDep) storageDep = v;
      } catch (e) {}
    }

    return Math.max(txDep, storageDep);
  }

  function syncTotalDepositStorage(txList) {
    var totalDep = getEffectiveTotalDeposit(txList);
    var uid = String(getAccKey() || "").replace(/\D/g, "");
    try {
      localStorage.setItem("yd245_total_deposit_v1", String(totalDep));
      if (uid) localStorage.setItem("yd245_total_deposit_v1_" + uid, String(totalDep));
    } catch (e) {}
    return totalDep;
  }

  function loadClaimedBonus() {
    var list = [];
    try {
      var raw1 = JSON.parse(localStorage.getItem(BONUS_PREFIX + getAccKey()) || "[]");
      if (Array.isArray(raw1)) list = list.concat(raw1);
    } catch (e) {}
    try {
      var raw2 = JSON.parse(localStorage.getItem(BRIDGE_CLAIM_KEY) || "[]");
      if (Array.isArray(raw2)) list = list.concat(raw2);
    } catch (e) {}

    var uniq = [];
    for (var i = 0; i < list.length; i++) {
      var n = Number(list[i]);
      if (isFinite(n) && uniq.indexOf(n) === -1) uniq.push(n);
    }
    return uniq;
  }

  function saveClaimedBonus(arr) {
    var uniq = [];
    for (var i = 0; i < (arr || []).length; i++) {
      var n = Number(arr[i]);
      if (isFinite(n) && uniq.indexOf(n) === -1) uniq.push(n);
    }
    try {
      localStorage.setItem(BONUS_PREFIX + getAccKey(), JSON.stringify(uniq));
    } catch (e) {}
    try {
      localStorage.setItem(BRIDGE_CLAIM_KEY, JSON.stringify(uniq));
    } catch (e) {}
  }

  function fmtPlain(num) {
    var n = Math.max(0, Number(num) || 0);
    return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  }

  function fmtDec(num) {
    var n = Math.max(0, Number(num) || 0);
    return n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function fmtDateShort(ts) {
    var d = new Date(ts);
    var pad = function (x) {
      return x < 10 ? "0" + x : String(x);
    };
    return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()) + " " + pad(d.getHours()) + ":" + pad(d.getMinutes());
  }

  function formatCountdown(ms) {
    var totalSec = Math.max(0, Math.floor(ms / 1000));
    var days = Math.floor(totalSec / 86400);
    var hours = Math.floor((totalSec % 86400) / 3600);
    var mins = Math.floor((totalSec % 3600) / 60);
    var secs = totalSec % 60;
    var pad = function (x) {
      return x < 10 ? "0" + x : String(x);
    };
    return days + " ရက် " + pad(hours) + " နာရီ " + pad(mins) + " မိနစ် " + pad(secs) + " စက္ကန့်";
  }

  function addBalance(amount) {
    var amt = Math.max(0, Number(amount) || 0);
    if (amt <= 0) return;

    var s = loadSession();
    var nextBal = (s ? Number(s.balance || 0) : 0) + amt;
    if (s) {
      s.balance = nextBal;
      saveSession(s);
    }

    var balIds = ["yd245AccBalText", "userBalance", "walletBalance", "winJsBalance"];
    balIds.forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.textContent = "K" + fmtDec(nextBal);
    });

    if (typeof window.currentUserUnit === "number" && isFinite(window.currentUserUnit)) {
      window.currentUserUnit = Number(window.currentUserUnit) + amt;
      var unitEl = document.getElementById("userUnit");
      if (unitEl) {
        unitEl.textContent = Number(window.currentUserUnit).toLocaleString("en-US", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2
        });
      }
    }

    try {
      window.currentUserBalance = nextBal;
      localStorage.setItem("yd245_wallet_balance_v1", String(nextBal));
      localStorage.setItem("yd245_balance", String(nextBal));
      window.dispatchEvent(new CustomEvent("yd245:balance-updated", { detail: { balance: nextBal } }));
    } catch (e) {}
  }

  function ensureStyle() {
    if (document.getElementById("yd245WalletStyle")) return;
    var st = document.createElement("style");
    st.id = "yd245WalletStyle";
    st.textContent = [
      "#yd245WalletModal{position:fixed;inset:0;z-index:2147483647;display:none;flex-direction:column;background:#f3f4f6;color:#111827;overflow-y:auto;box-sizing:border-box;font-family:sans-serif;}",
      "#yd245WalletModal.is-open{display:flex !important;}",
      ".yd245-w-topbar{position:sticky;top:0;z-index:10;display:flex;align-items:center;justify-content:space-between;padding:13px 16px;background:#6d1b24;color:#fff;}",
      ".yd245-w-title{font-size:17px;font-weight:900;color:#fef08a;}",
      ".yd245-w-close{border:none;border-radius:9px;background:#f59e0b;color:#111827;padding:7px 12px;font-size:12.5px;font-weight:900;cursor:pointer;}",
      ".yd245-w-body{width:100%;max-width:480px;margin:0 auto;padding:12px 12px 34px;box-sizing:border-box;}",
      ".yd245-w-totals{display:grid;grid-template-columns:1fr 1fr;gap:10px;background:linear-gradient(135deg,#7f1d1d,#b91c1c);color:#fff;border-radius:14px;padding:14px;margin-bottom:12px;}",
      ".yd245-w-tot-lbl{font-size:12px;color:#fef08a;font-weight:700;text-align:center;}",
      ".yd245-w-tot-val{font-size:20px;font-weight:900;text-align:center;margin-top:4px;}",
      ".yd245-w-card{background:#fff;border:1px solid #e5e7eb;border-radius:14px;padding:12px;margin-bottom:12px;box-shadow:0 2px 8px rgba(0,0,0,.04);}",
      ".yd245-w-sec-title{font-size:14.5px;font-weight:900;color:#6d1b24;margin-bottom:8px;display:flex;justify-content:space-between;align-items:center;}",
      ".yd245-w-head2{display:grid;grid-template-columns:1fr 1fr;font-size:12.5px;font-weight:800;color:#4b5563;padding:6px 8px;background:#f9fafb;border-radius:8px;margin-bottom:6px;}",
      ".yd245-w-tx-row{display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:8px;border-bottom:1px solid #f3f4f6;font-size:12.5px;font-weight:700;}",
      ".yd245-w-tx-dep{color:#16a34a;}",
      ".yd245-w-tx-wd{color:#dc2626;text-align:right;}",
      ".yd245-w-empty{text-align:center;padding:14px 8px;font-size:12.5px;color:#6b7280;}",
      ".yd245-w-bonus-head{display:grid;grid-template-columns:1.05fr .95fr 112px;gap:6px;font-size:12px;font-weight:900;color:#374151;padding:7px 6px;background:#fef2f2;border-radius:8px;margin-bottom:6px;}",
      ".yd245-w-bonus-row{display:grid;grid-template-columns:1.05fr .95fr 112px;gap:6px;align-items:center;padding:8px 6px;border-bottom:1px solid #f3f4f6;font-size:13px;font-weight:800;}",
      ".yd245-w-claim-btn{border:none;border-radius:8px;padding:7px 6px;font-size:11.5px;font-weight:900;cursor:pointer;background:#16a34a;color:#fff;white-space:nowrap;}",
      ".yd245-w-claim-btn:disabled{background:#9ca3af;cursor:not-allowed;}",
      ".yd245-w-countdown-box{margin-top:10px;padding:9px 10px;border-radius:10px;background:#fff7ed;border:1px solid #fdba74;text-align:center;font-size:12.5px;font-weight:900;color:#9a3412;}",
      ".yd245-w-countdown-box.expired{background:#fef2f2;border-color:#fca5a5;color:#b91c1c;}",
      ".yd245-w-msg{margin-top:8px;min-height:18px;font-size:12.5px;font-weight:800;text-align:center;color:#b91c1c;}",
      ".yd245-w-rules{margin-top:10px;background:#fef2f2;border:1px solid #fecaca;border-radius:12px;padding:12px;font-size:12.5px;font-weight:700;color:#7f1d1d;line-height:1.7;}",
      ".yd245-w-rules div{margin-bottom:4px;}"
    ].join("\n");
    (document.head || document.documentElement).appendChild(st);
  }

  function ensureModal() {
    if (!document.body) return;
    ensureStyle();
    if (document.getElementById("yd245WalletModal")) return;

    var modal = document.createElement("div");
    modal.id = "yd245WalletModal";
    modal.innerHTML = [
      '<div class="yd245-w-topbar">',
      '  <div class="yd245-w-title">ပိုက်ဆံအိတ်</div>',
      '  <button type="button" class="yd245-w-close" id="yd245WalletCloseBtn"> Back</button>',
      "</div>",
      '<div class="yd245-w-body">',
      '  <div class="yd245-w-totals">',
      '    <div><div class="yd245-w-tot-lbl">စုစုပေါင်းသွင်းငွေ</div><div class="yd245-w-tot-val" id="yd245TotalDepVal">0</div></div>',
      '    <div><div class="yd245-w-tot-lbl">စုစုပေါင်းထုတ်ငွေ</div><div class="yd245-w-tot-val" id="yd245TotalWdVal">0</div></div>',
      "  </div>",
      '  <div class="yd245-w-card">',
      '    <div class="yd245-w-sec-title"><span>ဒီအပတ် ငွေသွင်းငွေထုတ်များ (၇ ရက်)</span></div>',
      '    <div class="yd245-w-head2"><span>ငွေသွင်း</span><span style="text-align:right;">ငွေထုတ်</span></div>',
      '    <div id="yd245WeekTxList"></div>',
      "  </div>",
      '  <div class="yd245-w-card">',
      '    <div class="yd245-w-sec-title"><span>ငွေသွင်းဘောနပ်စ်</span><span id="yd245DepBadge">သွင်းငွေ 0.00</span></div>',
      '    <div class="yd245-w-bonus-head"><span>သွင်းငွေ</span><span>ဘောနပ်စ်</span><span style="text-align:center;">ရယူရန်</span></div>',
      '    <div id="yd245BonusRows"></div>',
      '    <div class="yd245-w-countdown-box" id="yd245WalletCountdown">ကျန်ချိန်: 30 ရက် 00 နာရီ 00 မိနစ် 00 စက္ကန့်</div>',
      '    <div class="yd245-w-msg" id="yd245WalletMsg"></div>',
      "  </div>",
      '  <div class="yd245-w-rules">',
      "    <div>အကောင့်ဖွင့်ပြီး 30 ရက် အတွင်းရယူပါ</div>",
      "    <div>တစ်အကောင့်လျှင် ဆုကြေး တစ်ခုစီတိုင်းကို တစ်ခါပဲ ထုတ်ယူနိုင်သည်</div>",
      "    <div>အကောင့်ဖွင့်ပြီး 30 ရက် ကျော်လွန်သွားလျှင် ဆုကြေးများကို နောက်တစ်ခါ ထပ်ယူခွင့်လုံးဝမရရှိတော့ပါ</div>",
      "  </div>",
      "</div>"
    ].join("\n");
    document.body.appendChild(modal);

    document.getElementById("yd245WalletCloseBtn").addEventListener("click", function (ev) {
      ev.stopPropagation();
      closeWalletModal();
    });
  }

  function updateCountdownAndButtons(totalDep, claimed) {
    var createdMs = getAccountCreatedMs();
    var remainingMs = THIRTY_DAYS_MS - (Date.now() - createdMs);
    var expired = remainingMs <= 0;

    var cdEl = document.getElementById("yd245WalletCountdown");
    if (cdEl) {
      if (expired) {
        cdEl.textContent = "သက်တမ်းကုန်ဆုံးပါသည် (30 ရက် ပြည့်ပြီးပါပြီ)";
        cdEl.className = "yd245-w-countdown-box expired";
      } else {
        cdEl.textContent = "30 ရက် ကျန်ချိန်: " + formatCountdown(remainingMs);
        cdEl.className = "yd245-w-countdown-box";
      }
    }

    var bonusContainer = document.getElementById("yd245BonusRows");
    if (!bonusContainer) return;

    bonusContainer.querySelectorAll(".yd245-w-claim-btn").forEach(function (btn) {
      var depReq = Number(btn.getAttribute("data-dep"));
      var already = claimed.indexOf(depReq) !== -1;

      if (already) {
        btn.textContent = "ရယူပြီး";
        btn.disabled = true;
      } else if (expired) {
        btn.textContent = "သက်တမ်းကုန်ဆုံးပါသည်";
        btn.disabled = true;
      } else {
        btn.textContent = "ရယူရန်";
        btn.disabled = totalDep < depReq;
      }
    });
  }

  function renderWallet() {
    ensureModal();
    var txList = loadTxList();
    var totalDep = getEffectiveTotalDeposit(txList);
    var totalWd = 0;
    var weekCutoff = Date.now() - SEVEN_DAYS_MS;
    var weekTx = [];

    for (var i = 0; i < txList.length; i++) {
      var tx = txList[i];
      var amt = Math.max(0, Number(tx.amount) || 0);
      if (tx.type === "withdraw") {
        totalWd += amt;
      }
      if ((tx.time || 0) >= weekCutoff) {
        weekTx.push(tx);
      }
    }

    var depEl = document.getElementById("yd245TotalDepVal");
    var wdEl = document.getElementById("yd245TotalWdVal");
    var badgeEl = document.getElementById("yd245DepBadge");
    if (depEl) depEl.textContent = fmtPlain(totalDep);
    if (wdEl) wdEl.textContent = fmtPlain(totalWd);
    if (badgeEl) badgeEl.textContent = "သွင်းငွေ " + fmtDec(totalDep);

    var weekContainer = document.getElementById("yd245WeekTxList");
    if (weekContainer) {
      if (!weekTx.length) {
        weekContainer.innerHTML = '<div class="yd245-w-empty">၇ ရက်အတွင်း ငွေသွင်းငွေထုတ် မှတ်တမ်း မရှိသေးပါ။</div>';
      } else {
        var rows = [];
        for (var j = weekTx.length - 1; j >= 0; j--) {
          var item = weekTx[j];
          var isWd = item.type === "withdraw";
          rows.push(
            '<div class="yd245-w-tx-row">' +
              '<span class="yd245-w-tx-dep">' + (isWd ? "-" : ("+" + fmtPlain(item.amount) + " (" + fmtDateShort(item.time) + ")")) + "</span>" +
              '<span class="yd245-w-tx-wd">' + (isWd ? ("-" + fmtPlain(item.amount) + " (" + fmtDateShort(item.time) + ")") : "-") + "</span>" +
            "</div>"
          );
        }
        weekContainer.innerHTML = rows.join("");
      }
    }

    var claimed = loadClaimedBonus();
    var bonusContainer = document.getElementById("yd245BonusRows");
    if (bonusContainer) {
      bonusContainer.innerHTML = BONUS_TIERS.map(function (t) {
        var isClaimed = claimed.indexOf(t.deposit) !== -1;
        return (
          '<div class="yd245-w-bonus-row">' +
            "<span>" + fmtPlain(t.deposit) + "</span>" +
            "<span>" + fmtPlain(t.bonus) + "</span>" +
            '<button type="button" class="yd245-w-claim-btn" data-dep="' + t.deposit + '" data-bonus="' + t.bonus + '">' + (isClaimed ? "ရယူပြီး" : "ရယူရန်") + "</button>" +
          "</div>"
        );
      }).join("");

      bonusContainer.querySelectorAll(".yd245-w-claim-btn").forEach(function (btn) {
        btn.addEventListener("click", function (ev) {
          ev.stopPropagation();
          var depReq = Number(btn.getAttribute("data-dep"));
          var bonusAmt = Number(btn.getAttribute("data-bonus"));
          claimDepositBonus(depReq, bonusAmt);
        });
      });
    }

    updateCountdownAndButtons(totalDep, claimed);
  }

  function startCountdownLoop() {
    stopCountdownLoop();
    countdownTimer = setInterval(function () {
      var modal = document.getElementById("yd245WalletModal");
      if (!modal || !modal.classList.contains("is-open")) return;
      var txList = loadTxList();
      var totalDep = getEffectiveTotalDeposit(txList);
      updateCountdownAndButtons(totalDep, loadClaimedBonus());
    }, 1000);
  }

  function stopCountdownLoop() {
    if (countdownTimer) {
      clearInterval(countdownTimer);
      countdownTimer = null;
    }
  }

  function setMsg(text) {
    var el = document.getElementById("yd245WalletMsg");
    if (el) el.textContent = text || "";
  }

  function claimDepositBonus(depReq, bonusAmt) {
    if ((Date.now() - getAccountCreatedMs()) > THIRTY_DAYS_MS) {
      setMsg("သက်တမ်းကုန်ဆုံးပါသည်");
      renderWallet();
      return;
    }
    var txList = loadTxList();
    var totalDep = getEffectiveTotalDeposit(txList);
    if (totalDep < depReq) {
      setMsg("သွင်းငွေ " + fmtPlain(depReq) + " မပြည့်သေးပါ။");
      return;
    }
    var claimed = loadClaimedBonus();
    if (claimed.indexOf(depReq) !== -1) {
      setMsg("ဒီဆုကြေးကို ရယူပြီးသား ဖြစ်ပါသည်။");
      return;
    }
    claimed.push(depReq);
    saveClaimedBonus(claimed);
    addBalance(bonusAmt);
    setMsg("ဘောနပ်စ် +" + fmtPlain(bonusAmt) + " ရရှိပါပြီ။");
    renderWallet();
    if (typeof window.yd245RefreshBonusUI === "function") {
      try { window.yd245RefreshBonusUI(); } catch (e) {}
    }
  }

  function openWalletModal() {
    ensureModal();
    setMsg("");
    renderWallet();
    var modal = document.getElementById("yd245WalletModal");
    if (modal) {
      modal.classList.add("is-open");
      modal.style.setProperty("display", "flex", "important");
      modal.scrollTop = 0;
    }
    startCountdownLoop();
  }

  function closeWalletModal() {
    stopCountdownLoop();
    var modal = document.getElementById("yd245WalletModal");
    if (modal) {
      modal.classList.remove("is-open");
      modal.style.setProperty("display", "none", "important");
    }
  }

  var prevAccOnAction = window.yd245AccOnAction;
  window.yd245AccOnAction = function (act) {
    if (act === "wallet") {
      openWalletModal();
      return;
    }
    if (typeof prevAccOnAction === "function") {
      return prevAccOnAction(act);
    }
  };

  window.yd245RecordWalletTx = function (type, amount) {
    var amt = Math.max(0, Number(amount) || 0);
    if (amt <= 0) return;
    var kind = type === "withdraw" ? "withdraw" : "deposit";
    var list = loadTxList();
    list.push({
      type: kind,
      amount: amt,
      time: Date.now()
    });
    saveTxList(list);
    if (kind === "deposit") {
      syncTotalDepositStorage(list);
    }

    var modal = document.getElementById("yd245WalletModal");
    if (modal && modal.classList.contains("is-open")) {
      renderWallet();
    }

    try {
      window.dispatchEvent(new CustomEvent("yd245:wallet-tx-updated", {
        detail: { type: kind, amount: amt, accKey: getAccKey() }
      }));
    } catch (e) {}
  };

  window.addEventListener("yd245:deposit-approved", function (ev) {
    var amt = ev && ev.detail ? Number(ev.detail.amount || 0) : 0;
    if (amt > 0) window.yd245RecordWalletTx("deposit", amt);
  });

  window.addEventListener("storage", function (ev) {
    if (!ev || !ev.key) return;
    if (
      ev.key.indexOf("yd245_wallet_tx_v1_") === 0 ||
      ev.key.indexOf("yd245_total_deposit_v1") === 0 ||
      ev.key.indexOf("yd245_wallet_bonus_claimed_v1_") === 0
    ) {
      var modal = document.getElementById("yd245WalletModal");
      if (modal && modal.classList.contains("is-open")) {
        renderWallet();
      }
    }
  });

  window.openWalletModal = openWalletModal;
  window.closeWalletModal = closeWalletModal;
})();
