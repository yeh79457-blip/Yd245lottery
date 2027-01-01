(function () {
  "use strict";

  var STORAGE_KEY = "yd245_gift_code_claims_v1";

  var GIFT_CODES = {
    "5326632466": { min: 100, max: 800, maxClaims: 20 },
    "4246633447": { min: 200, max: 400, maxClaims: 50 },
    "4264574543": { min: 500, max: 1000, maxClaims: 20 },
    "25522477363": { min: 100, max: 200, maxClaims: 100 },
    "53566288469": { min: 250, max: 450, maxClaims: 50 }
  };

  var slideRafId = null;
  var nextIdTimer = null;
  var isSlideRunning = false;

  function loadClaimStore() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      var parsed = raw ? JSON.parse(raw) : null;
      if (parsed && typeof parsed === "object") {
        parsed.counts = parsed.counts || {};
        parsed.claimedCodes = Array.isArray(parsed.claimedCodes) ? parsed.claimedCodes : [];
        parsed.records = Array.isArray(parsed.records) ? parsed.records : [];
        return parsed;
      }
    } catch (e) {}
    return { counts: {}, claimedCodes: [], records: [] };
  }

  function saveClaimStore(store) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    } catch (e) {}
  }

  function randomIntBetween(minVal, maxVal) {
    var min = Math.ceil(Number(minVal));
    var max = Math.floor(Number(maxVal));
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function generateSingleClaimLine() {
    var prefixDigits = String(randomIntBetween(10, 99));
    var suffixDigits = String(randomIntBetween(100, 999));
    var amounts = [100, 120, 150, 180, 200, 250, 300, 350, 400, 450, 480, 500, 650, 750, 800, 1000];
    var amt = amounts[randomIntBetween(0, amounts.length - 1)];
    return "Id" + prefixDigits + "***" + suffixDigits + " သည် လက်ဆောင် " + amt + " ရရှိခဲ့ပါသည်။";
  }

  function formatKyat(amount) {
    var n = Number(amount) || 0;
    return "K" + n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function formatTimeNow() {
    var d = new Date();
    var pad = function (x) {
      return x < 10 ? "0" + x : String(x);
    };
    return (
      d.getFullYear() +
      "-" +
      pad(d.getMonth() + 1) +
      "-" +
      pad(d.getDate()) +
      " " +
      pad(d.getHours()) +
      ":" +
      pad(d.getMinutes())
    );
  }

  function parseNumericMoney(text) {
    if (!text) return null;
    var cleaned = String(text).replace(/[^0-9.]/g, "");
    var val = parseFloat(cleaned);
    return isNaN(val) ? null : val;
  }

  function addRewardToBalance(rewardAmount) {
    var amt = Number(rewardAmount) || 0;
    if (amt <= 0) return null;

    var updatedBalance = null;

    if (window.state && typeof window.state.balance === "number") {
      window.state.balance = Number(window.state.balance) + amt;
      updatedBalance = window.state.balance;
    }

    try {
      var sRaw = localStorage.getItem("yd245_active_session_v1");
      if (sRaw) {
        var s = JSON.parse(sRaw);
        var curSess = Number((s && s.balance) || 0);
        var nextSess = (updatedBalance !== null ? updatedBalance : curSess + amt);
        s.balance = nextSess;
        updatedBalance = nextSess;
        localStorage.setItem("yd245_active_session_v1", JSON.stringify(s));
      }
    } catch (e) {}

    var knownBalIds = ["winJsBalance", "userBalance", "walletBalance", "balanceAmount", "balance", "yd245AccBalText"];
    knownBalIds.forEach(function (id) {
      var el = document.getElementById(id);
      if (el) {
        var cur = updatedBalance !== null ? updatedBalance : parseNumericMoney(el.textContent);
        if (cur !== null) {
          if (updatedBalance === null) {
            cur = cur + amt;
            updatedBalance = cur;
          }
          el.textContent = formatKyat(cur);
        }
      }
    });

    if (updatedBalance === null) {
      var nodes = document.querySelectorAll("div, span, p, strong, h1, h2, h3");
      for (var i = 0; i < nodes.length; i++) {
        var node = nodes[i];
        if (!node || node.children.length > 0) continue;
        var txt = (node.textContent || "").trim();
        if (/^K[\d,]+(\.\d{1,2})?$/.test(txt)) {
          var parsedCur = parseNumericMoney(txt);
          if (parsedCur !== null) {
            updatedBalance = parsedCur + amt;
            node.textContent = formatKyat(updatedBalance);
            break;
          }
        }
      }
    }

    if (typeof window.renderWinGoUI === "function") {
      try {
        window.renderWinGoUI();
      } catch (e) {}
    }

    return updatedBalance;
  }

  function stopSlowTicker() {
    isSlideRunning = false;
    if (slideRafId) {
      cancelAnimationFrame(slideRafId);
      slideRafId = null;
    }
    if (nextIdTimer) {
      clearTimeout(nextIdTimer);
      nextIdTimer = null;
    }
  }

  function animateOneIdLeftToRight() {
    var modal = document.getElementById("gcmGiftModal");
    var track = document.getElementById("gcmTickerTrack");
    var textEl = document.getElementById("gcmTickerText");
    if (!modal || getComputedStyle(modal).display !== "flex" || !track || !textEl) {
      stopSlowTicker();
      return;
    }

    if (slideRafId) {
      cancelAnimationFrame(slideRafId);
      slideRafId = null;
    }
    if (nextIdTimer) {
      clearTimeout(nextIdTimer);
      nextIdTimer = null;
    }

    textEl.textContent = generateSingleClaimLine();

    var trackWidth = track.clientWidth || 320;
    var textWidth = textEl.scrollWidth || textEl.offsetWidth || 240;

    var startX = -textWidth - 10;
    var endX = trackWidth + 10;
    var currentX = startX;
    var speedPxPerMs = 0.065;
    var lastTime = null;

    textEl.style.transform = "translate3d(" + currentX + "px, -50%, 0)";

    function step(now) {
      if (!isSlideRunning) return;
      var m = document.getElementById("gcmGiftModal");
      if (!m || getComputedStyle(m).display !== "flex") {
        stopSlowTicker();
        return;
      }

      if (lastTime === null) {
        lastTime = now;
      }
      var dt = Math.min(now - lastTime, 50);
      lastTime = now;

      currentX += speedPxPerMs * dt;
      textEl.style.transform = "translate3d(" + currentX + "px, -50%, 0)";

      if (currentX >= endX) {
        slideRafId = null;
        nextIdTimer = setTimeout(function () {
          if (isSlideRunning) {
            animateOneIdLeftToRight();
          }
        }, 250);
        return;
      }

      slideRafId = requestAnimationFrame(step);
    }

    slideRafId = requestAnimationFrame(step);
  }

  function startSlowTicker() {
    stopSlowTicker();
    isSlideRunning = true;
    setTimeout(function () {
      if (isSlideRunning) {
        animateOneIdLeftToRight();
      }
    }, 60);
  }

  function renderClaimHistory() {
    var listEl = document.getElementById("gcmHistoryList");
    var totalEl = document.getElementById("gcmTotalClaimed");
    if (!listEl) return;

    var store = loadClaimStore();
    var records = store.records || [];

    var totalAmount = 0;
    for (var i = 0; i < records.length; i++) {
      totalAmount += Number(records[i].amount) || 0;
    }
    if (totalEl) {
      totalEl.textContent = "စုစုပေါင်း: +" + formatKyat(totalAmount);
    }

    if (!records.length) {
      listEl.innerHTML = '<div class="gcm-empty">ရရှိခဲ့တဲ့ လက်ဆောင်မှတ်တမ်း မရှိသေးပါ။</div>';
      return;
    }

    var html = [];
    for (var j = records.length - 1; j >= 0; j--) {
      var rec = records[j];
      html.push(
        '<div class="gcm-rec-item">' +
          '<div class="gcm-rec-left">' +
            '<div class="gcm-rec-code">ကုတ်: ' + String(rec.code || "") + "</div>" +
            '<div class="gcm-rec-time">' + String(rec.time || "") + "</div>" +
          "</div>" +
          '<div class="gcm-rec-amt">+' + formatKyat(rec.amount || 0) + "</div>" +
        "</div>"
      );
    }
    listEl.innerHTML = html.join("");
  }

  function closeGiftCodeModal(ev) {
    if (ev) {
      if (typeof ev.preventDefault === "function") ev.preventDefault();
      if (typeof ev.stopPropagation === "function") ev.stopPropagation();
      if (typeof ev.stopImmediatePropagation === "function") ev.stopImmediatePropagation();
    }
    stopSlowTicker();
    var modal = document.getElementById("gcmGiftModal");
    if (modal) {
      modal.style.setProperty("display", "none", "important");
    }
  }

  function ensureGiftModal() {
    if (document.getElementById("gcmGiftModal")) return;

    var style = document.createElement("style");
    style.id = "gcmGiftStyles";
    style.textContent = [
      "#gcmGiftModal{position:fixed;inset:0;width:100vw;height:100vh;background:linear-gradient(180deg,#24111c 0%,#12080e 100%);z-index:2147483647;display:none;flex-direction:column;overflow-y:auto;-webkit-overflow-scrolling:touch;box-sizing:border-box;color:#fff;font-family:inherit;}",
      ".gcm-topbar{position:sticky;top:0;z-index:20;display:flex;align-items:center;justify-content:space-between;padding:14px 16px;background:#180a12;border-bottom:1px solid rgba(251,191,36,0.35);}",
      ".gcm-title{font-size:18px;font-weight:900;color:#fde047;}",
      ".gcm-close{position:relative;z-index:30;width:40px;height:40px;border:1px solid rgba(255,255,255,0.22);border-radius:10px;background:rgba(255,255,255,0.16);color:#fff;font-size:24px;line-height:1;font-weight:bold;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent;}",
      ".gcm-body{flex:1;width:100%;max-width:520px;margin:0 auto;padding:18px 16px 36px;box-sizing:border-box;}",
      ".gcm-box{background:rgba(255,255,255,0.04);border:1px solid rgba(251,191,36,0.45);border-radius:14px;padding:16px;margin-bottom:14px;box-sizing:border-box;}",
      ".gcm-label{font-size:13px;font-weight:700;color:#fde68a;margin-bottom:8px;display:block;}",
      ".gcm-input{width:100%;padding:12px 14px;border-radius:10px;border:1px solid #fbbf24;background:#0d060a;color:#fff;font-size:16px;font-weight:700;letter-spacing:1px;box-sizing:border-box;margin-bottom:12px;outline:none;}",
      ".gcm-btn{width:100%;padding:12px;border:none;border-radius:10px;background:linear-gradient(135deg,#f59e0b,#d97706);color:#1e1435;font-size:15px;font-weight:900;cursor:pointer;}",
      ".gcm-status{margin-top:12px;min-height:20px;font-size:13px;line-height:1.5;text-align:center;color:#fde68a;word-break:break-word;}",
      ".gcm-status.ok{color:#4ade80;font-weight:700;}",
      ".gcm-status.err{color:#f87171;font-weight:700;}",
      ".gcm-ticker-box{position:relative;width:100%;height:46px;margin-bottom:14px;border-radius:12px;border:1px solid rgba(251,191,36,0.45);background:rgba(245,158,11,0.1);box-sizing:border-box;overflow:hidden;}",
      ".gcm-ticker-track{position:relative;width:100%;height:100%;overflow:hidden;}",
      ".gcm-ticker-text{position:absolute;top:50%;left:0;font-size:13px;font-weight:800;line-height:1.4;color:#fde047;white-space:nowrap;will-change:transform;pointer-events:none;}",
      ".gcm-hist-head{display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;}",
      ".gcm-hist-title{font-size:15px;font-weight:900;color:#fde047;}",
      ".gcm-hist-total{font-size:12px;font-weight:800;color:#4ade80;}",
      ".gcm-hist-list{display:flex;flex-direction:column;gap:8px;max-height:280px;overflow-y:auto;}",
      ".gcm-rec-item{display:flex;align-items:center;justify-content:space-between;padding:11px 12px;border-radius:10px;background:rgba(0,0,0,0.35);border:1px solid rgba(255,255,255,0.08);}",
      ".gcm-rec-code{font-size:13px;font-weight:800;color:#fff;}",
      ".gcm-rec-time{font-size:11px;color:#94a3b8;margin-top:2px;}",
      ".gcm-rec-amt{font-size:14px;font-weight:900;color:#4ade80;}",
      ".gcm-empty{padding:18px 10px;text-align:center;font-size:13px;color:#94a3b8;}"
    ].join("\n");
    document.head.appendChild(style);

    var modal = document.createElement("div");
    modal.id = "gcmGiftModal";
    modal.innerHTML = [
      '<div class="gcm-topbar">',
      '  <div class="gcm-title">🎁 လက်ဆောင်ကုတ် (Gift Code)</div>',
      '  <button type="button" class="gcm-close" id="gcmCloseBtn" aria-label="Close">×</button>',
      "</div>",
      '<div class="gcm-body">',
      '  <div class="gcm-box">',
      '    <label class="gcm-label" for="gcmCodeInput">လက်ဆောင်ကုတ် နံပါတ် ထည့်သွင်းပါ</label>',
      '    <input type="text" inputmode="numeric" class="gcm-input" id="gcmCodeInput" placeholder="ဥပမာ - 5326632466">',
      '    <button type="button" class="gcm-btn" id="gcmClaimBtn">ကုတ်ရယူမည်</button>',
      '    <div class="gcm-status" id="gcmStatusText"></div>',
      "  </div>",
      '  <div class="gcm-ticker-box">',
      '    <div class="gcm-ticker-track" id="gcmTickerTrack">',
      '      <div class="gcm-ticker-text" id="gcmTickerText"></div>',
      "    </div>",
      "  </div>",
      '  <div class="gcm-box">',
      '    <div class="gcm-hist-head">',
      '      <div class="gcm-hist-title">📜 မှတ်တမ်း (ရရှိခဲ့သော လက်ဆောင်များ)</div>',
      '      <div class="gcm-hist-total" id="gcmTotalClaimed">စုစုပေါင်း: +K0.00</div>',
      "    </div>",
      '    <div class="gcm-hist-list" id="gcmHistoryList"></div>',
      "  </div>",
      "</div>"
    ].join("\n");
    document.body.appendChild(modal);

    var closeBtn = document.getElementById("gcmCloseBtn");
    if (closeBtn) {
      closeBtn.addEventListener("pointerdown", closeGiftCodeModal, true);
      closeBtn.addEventListener("click", closeGiftCodeModal, true);
    }

    document.getElementById("gcmClaimBtn").onclick = handleClaimGiftCode;

    document.getElementById("gcmCodeInput").addEventListener("keydown", function (ev) {
      if (ev.key === "Enter") {
        ev.preventDefault();
        handleClaimGiftCode();
      }
    });

    renderClaimHistory();
  }

  function setStatusMessage(msg, typeClass) {
    var el = document.getElementById("gcmStatusText");
    if (!el) return;
    el.textContent = msg || "";
    el.className = "gcm-status" + (typeClass ? " " + typeClass : "");
  }

  function handleClaimGiftCode() {
    var inputEl = document.getElementById("gcmCodeInput");
    if (!inputEl) return;

    var code = String(inputEl.value || "").trim();
    if (!code) {
      setStatusMessage("လက်ဆောင်ကုတ် ထည့်သွင်းပါဦး။", "err");
      return;
    }

    var cfg = GIFT_CODES[code];
    if (!cfg) {
      setStatusMessage("လက်ဆောင်ကုတ် မှားယွင်းနေပါသည် (သို့မဟုတ်) မရှိပါ။", "err");
      return;
    }

    var store = loadClaimStore();
    if (store.claimedCodes.indexOf(code) !== -1) {
      setStatusMessage("ဒီလက်ဆောင်ကုတ်ကို ရယူပြီးသား ဖြစ်နေပါသည်။", "err");
      return;
    }

    var usedCount = Number(store.counts[code] || 0);
    if (usedCount >= cfg.maxClaims) {
      setStatusMessage("ဒီလက်ဆောင်ကုတ် အယောက်ရေ (" + cfg.maxClaims + " ယောက်) ပြည့်သွားပါပြီ။", "err");
      return;
    }

    var reward = randomIntBetween(cfg.min, cfg.max);
    store.counts[code] = usedCount + 1;
    store.claimedCodes.push(code);
    store.records.push({
      code: code,
      amount: reward,
      time: formatTimeNow()
    });
    saveClaimStore(store);

    addRewardToBalance(reward);
    renderClaimHistory();

    var remainingSlots = cfg.maxClaims - store.counts[code];
    inputEl.value = "";
    setStatusMessage(
      "အောင်မြင်ပါသည်! +" + formatKyat(reward) + " ရရှိပါပြီ။ (ကျန်ရှိ အယောက်ရေ: " + remainingSlots + "/" + cfg.maxClaims + ")",
      "ok"
    );
  }

  function openGiftCodeModal() {
    ensureGiftModal();
    setStatusMessage("", "");
    renderClaimHistory();
    var modal = document.getElementById("gcmGiftModal");
    var inputEl = document.getElementById("gcmCodeInput");
    if (modal) {
      modal.style.setProperty("display", "flex", "important");
      modal.scrollTop = 0;
    }
    startSlowTicker();
    if (inputEl) {
      setTimeout(function () {
        inputEl.focus();
      }, 50);
    }
  }

  var nativeAlert = window.alert ? window.alert.bind(window) : null;
  window.alert = function (msg) {
    var text = String(msg || "");
    if (text.indexOf("လက်ဆောင်ကုတ်") !== -1 || text.indexOf("လက်ဆောင်ကုဒ်") !== -1) {
      openGiftCodeModal();
      return;
    }
    if (nativeAlert) {
      return nativeAlert(msg);
    }
  };

  function onGiftTriggerClick(ev) {
    ev.preventDefault();
    ev.stopPropagation();
    if (typeof ev.stopImmediatePropagation === "function") {
      ev.stopImmediatePropagation();
    }
    openGiftCodeModal();
  }

  function bindGiftCardTriggers() {
    var nodes = document.querySelectorAll("div, span, p, button, a, li");
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      if (!el || el.dataset.gcmGiftBound === "1") continue;

      var directText = (el.textContent || "").replace(/\s+/g, " ").trim();
      if ((directText.indexOf("လက်ဆောင်ကုတ်") !== -1 || directText.indexOf("လက်ဆောင်ကုဒ်") !== -1) && directText.length <= 40) {
        var targetCard =
          el.closest("[data-acc-action='gift']") ||
          el.closest("[class*='card']") ||
          el.closest("[class*='item']") ||
          el.closest("button") ||
          el.closest("a") ||
          el;

        if (targetCard && targetCard.dataset.gcmGiftBound !== "1") {
          targetCard.dataset.gcmGiftBound = "1";
          targetCard.style.cursor = "pointer";
          targetCard.addEventListener("click", onGiftTriggerClick, true);
        }
      }
    }
  }

  // acc.js / Vip.js action hook ကို မပျက်စေဘဲ chain ချိတ်ခြင်း
  var prevAccOnAction = window.yd245AccOnAction;
  window.yd245AccOnAction = function (act) {
    if (act === "gift") {
      openGiftCodeModal();
      return;
    }
    if (typeof prevAccOnAction === "function") {
      return prevAccOnAction(act);
    }
  };

  window.openGiftCodeModal = openGiftCodeModal;
  window.closeGiftCodeModal = closeGiftCodeModal;

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () {
      ensureGiftModal();
      bindGiftCardTriggers();
    });
  } else {
    ensureGiftModal();
    bindGiftCardTriggers();
  }

  setInterval(bindGiftCardTriggers, 500);
})();
