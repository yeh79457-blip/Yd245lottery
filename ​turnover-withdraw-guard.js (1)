(function () {
  var TURNOVER_KEY = "yd245_required_turnover_v1";
  var BONUS_SEEDED_KEY = "yd245_bonus_turnover_seeded_v1";
  var BONUS_AMOUNT = 2999;

  var DAILY_MAX_WITHDRAW = 5;
  var W_DAY_KEY = "yd245_withdraw_day_v1";
  var W_LEFT_KEY = "yd245_withdraw_left_v1";

  var lastWarnAt = 0;
  var lastBalNum = null;
  var lastDeductTs = 0;

  function ensureStyle() {
    if (document.getElementById("yd245TurnoverStyle")) return;
    var st = document.createElement("style");
    st.id = "yd245TurnoverStyle";
    st.textContent =
      "#yd245TurnoverToast {" +
      "  position: fixed;" +
      "  top: 22%;" +
      "  left: 50%;" +
      "  transform: translateX(-50%);" +
      "  z-index: 2147483647;" +
      "  max-width: 90vw;" +
      "  background: rgba(15, 23, 42, 0.98);" +
      "  color: #fde047;" +
      "  border: 2px solid #f59e0b;" +
      "  border-radius: 12px;" +
      "  padding: 10px 16px;" +
      "  font-size: 12.5px;" +
      "  font-weight: 900;" +
      "  text-align: center;" +
      "  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.88);" +
      "  pointer-events: none;" +
      "  display: none;" +
      "}";
    document.head.appendChild(st);
  }

  function showTurnoverToast(msg) {
    var now = Date.now();
    if (now - lastWarnAt < 600) return;
    lastWarnAt = now;

    ensureStyle();
    var toast = document.getElementById("yd245TurnoverToast");
    if (!toast) {
      toast = document.createElement("div");
      toast.id = "yd245TurnoverToast";
      document.body.appendChild(toast);
    }
    toast.textContent = msg;
    toast.style.display = "block";

    clearTimeout(window.__yd245TurnoverTimer);
    window.__yd245TurnoverTimer = setTimeout(function () {
      if (toast) toast.style.display = "none";
    }, 2400);
  }

  function pad2(n) {
    return n < 10 ? "0" + n : String(n);
  }

  function getTodayKey() {
    var d = new Date();
    return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate());
  }

  function getSecondsUntilMidnight() {
    var now = new Date();
    var nextMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0, 0);
    return Math.max(0, Math.floor((nextMidnight.getTime() - now.getTime()) / 1000));
  }

  function formatCountdown24h(totalSec) {
    var h = Math.floor(totalSec / 3600);
    var m = Math.floor((totalSec % 3600) / 60);
    var s = totalSec % 60;
    return pad2(h) + ":" + pad2(m) + ":" + pad2(s);
  }

  function getWithdrawLeftToday() {
    var today = getTodayKey();
    try {
      var savedDay = localStorage.getItem(W_DAY_KEY);
      var savedLeft = parseInt(localStorage.getItem(W_LEFT_KEY), 10);
      if (savedDay !== today || isNaN(savedLeft)) {
        localStorage.setItem(W_DAY_KEY, today);
        localStorage.setItem(W_LEFT_KEY, String(DAILY_MAX_WITHDRAW));
        return DAILY_MAX_WITHDRAW;
      }
      return Math.max(0, Math.min(DAILY_MAX_WITHDRAW, savedLeft));
    } catch (e) {}
    return DAILY_MAX_WITHDRAW;
  }

  function consumeWithdrawQuotaToday() {
    var left = getWithdrawLeftToday();
    if (left <= 0) return false;
    try {
      localStorage.setItem(W_DAY_KEY, getTodayKey());
      localStorage.setItem(W_LEFT_KEY, String(left - 1));
    } catch (e) {}
    renderTurnoverDisplay();
    return true;
  }

  function parseAmount(raw) {
    var s = String(raw || "").trim().toLowerCase();
    if (!s) return 0;
    var mult = 1;
    if (/\d\s*k\b/i.test(s) || /k\s*\d/i.test(s)) mult = 1000;
    var cleaned = s.replace(/[^0-9.-]/g, "");
    var n = parseFloat(cleaned);
    if (isNaN(n)) return 0;
    return n * mult;
  }

  function formatK(val) {
    var clean = Math.max(0, Number(Number(val || 0).toFixed(2)));
    var fixed = clean.toFixed(2);
    var parts = fixed.split(".");
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    return "K" + parts.join(".");
  }

  function getRequiredTurnover() {
    try {
      var raw = localStorage.getItem(TURNOVER_KEY);
      if (raw !== null && raw !== "") {
        var n = parseFloat(raw);
        if (!isNaN(n) && n >= 0) return Number(n.toFixed(2));
      }
      if (localStorage.getItem(BONUS_SEEDED_KEY) !== "1") {
        localStorage.setItem(BONUS_SEEDED_KEY, "1");
        localStorage.setItem(TURNOVER_KEY, String(BONUS_AMOUNT));
        return BONUS_AMOUNT;
      }
    } catch (e) {}
    return BONUS_AMOUNT;
  }

  function setRequiredTurnover(val) {
    var nextVal = Math.max(0, Number(val || 0));
    try {
      localStorage.setItem(BONUS_SEEDED_KEY, "1");
      localStorage.setItem(TURNOVER_KEY, String(Number(nextVal.toFixed(2))));
    } catch (e) {}
    renderTurnoverDisplay();
  }

  window.addYd245DepositTurnover = function (depositedAmount) {
    var amt = Math.max(0, Number(depositedAmount || 0));
    if (amt <= 0) return;
    setRequiredTurnover(getRequiredTurnover() + amt);
  };

  window.addYd245BonusTurnover = function (bonusAmount) {
    var bAmt = Math.max(0, Number(bonusAmount || 0));
    if (bAmt <= 0) return;
    setRequiredTurnover(getRequiredTurnover() + bAmt);
  };

  window.consumeYd245BetTurnover = function (betAmount) {
    var stake = Math.max(0, Number(betAmount || 0));
    if (stake <= 0) return;
    var cur = getRequiredTurnover();
    if (cur <= 0) return;
    lastDeductTs = Date.now();
    var next = Math.max(0, Number((cur - stake).toFixed(2)));
    setRequiredTurnover(next);
  };

  window.setYd245RequiredTurnover = function (amount) {
    setRequiredTurnover(amount);
  };

  // လက်ရှိ wallet balance ကို ရှာဖွေခြင်း (ဂိမ်းအားလုံးအတွက်)
  function readCurrentBalance() {
    if (typeof window.currentUserUnit === "number" && !Number.isNaN(window.currentUserUnit)) {
      return Number(window.currentUserUnit);
    }
    var ids = ["userUnit", "wingoBalance", "likegoBalance", "balanceText", "walletBalance", "headerBalance"];
    for (var i = 0; i < ids.length; i++) {
      var el = document.getElementById(ids[i]);
      if (el && el.textContent && /[0-9]/.test(el.textContent)) {
        var v = parseAmount(el.textContent);
        if (v >= 0) return v;
      }
    }
    return null;
  }

  // လက်ကျန်ငွေ လျော့ကျသွားတိုင်း လောင်းကြေးလိုအပ်ချက်ထဲက လျှော့ချခြင်း
  function pollBalanceDrop() {
    var cur = readCurrentBalance();
    if (cur === null) return;
    if (lastBalNum === null) {
      lastBalNum = cur;
      return;
    }
    if (cur < lastBalNum) {
      var diff = Number((lastBalNum - cur).toFixed(2));
      lastBalNum = cur;
      if (diff > 0 && getRequiredTurnover() > 0 && (Date.now() - lastDeductTs > 200)) {
        window.consumeYd245BetTurnover(diff);
      }
    } else if (cur > lastBalNum) {
      lastBalNum = cur;
    }
  }

  // စာသားထဲက "လောင်းကြေးထိုးကြေးရန်လိုအပ်သည်" ဘေးက K... ဂဏန်းကို အစားထိုးခြင်း
  function replaceTurnoverNumberInElement(el, formatted) {
    for (var i = 0; i < el.childNodes.length; i++) {
      var node = el.childNodes[i];
      if (node.nodeType === Node.TEXT_NODE) {
        var txt = String(node.nodeValue || "");
        if (/K\s*[0-9,]+(?:\.[0-9]+)?/i.test(txt)) {
          var updated = txt.replace(/K\s*[0-9,]+(?:\.[0-9]+)?/i, formatted);
          if (updated !== txt) node.nodeValue = updated;
          return true;
        }
      } else if (node.nodeType === Node.ELEMENT_NODE) {
        var ctxt = String(node.textContent || "").trim();
        if (/^K\s*[0-9,]+(?:\.[0-9]+)?$/i.test(ctxt)) {
          if (ctxt !== formatted) node.textContent = formatted;
          return true;
        }
      }
    }
    return false;
  }

  function renderTurnoverDisplay() {
    var rem = getRequiredTurnover();
    var formatted = formatK(rem);
    var leftQuota = getWithdrawLeftToday();
    var countdownStr = formatCountdown24h(getSecondsUntilMidnight());

    var els = document.querySelectorAll("div, span, p, strong, label, li");
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      if (!el || el.children.length > 6) continue;
      var txt = String(el.textContent || "").trim();
      if (!txt) continue;

      if (txt.indexOf("လောင်းကြေးထိုးကြေးရန်လိုအပ်သည်") !== -1) {
        replaceTurnoverNumberInElement(el, formatted);
      } else if (/^K[\d,]+(?:\.\d+)?$/i.test(txt)) {
        var ptxt = String(el.parentElement ? el.parentElement.textContent : "");
        if (ptxt.indexOf("လောင်းကြေးထိုးကြေးရန်လိုအပ်သည်") !== -1 && txt !== formatted) {
          el.textContent = formatted;
        }
      }

      if (el.children.length === 0) {
        if (txt.indexOf("ငွေထုတ်ယူချိန်") !== -1) {
          var nextTimeText = "ငွေထုတ်ယူချိန် " + countdownStr + " (00:00-23:59)";
          if (txt !== nextTimeText) el.textContent = nextTimeText;
        }
        if (txt.indexOf("ယနေ့ငွေထုတ်အကြိမ်လက်ကျန်") !== -1) {
          var nextQuotaText = "ယနေ့ငွေထုတ်အကြိမ်လက်ကျန် " + leftQuota;
          if (txt !== nextQuotaText) el.textContent = nextQuotaText;
        }
      }
    }
  }

  function detectCurrentBetStake() {
    var totalEl = document.getElementById("totalBetPreview");
    if (totalEl) {
      var tv = parseAmount(totalEl.textContent);
      if (tv > 0) return tv;
    }

    var inputs = document.querySelectorAll("input[type='number'], input[type='text']");
    for (var i = 0; i < inputs.length; i++) {
      var inp = inputs[i];
      if (!inp || inp.offsetParent === null) continue;
      var meta = (String(inp.id || "") + " " + String(inp.name || "") + " " + String(inp.className || "")).toLowerCase();
      if (meta.indexOf("bet") !== -1 || meta.indexOf("amt") !== -1 || meta.indexOf("stake") !== -1 || meta.indexOf("amount") !== -1) {
        var iv = parseAmount(inp.value);
        if (iv > 0) return iv;
      }
    }

    var activeChip = document.querySelector(
      "[class*='chip'].active, [class*='chip'].selected, [class*='bet-amt'].active, [class*='stake'].active, .msf-chip.sel, button[aria-pressed='true']"
    );
    if (activeChip) {
      var cv = parseAmount(activeChip.getAttribute("data-v") || activeChip.textContent);
      if (cv > 0) return cv;
    }

    return 0;
  }

  function isWithdrawTrigger(el) {
    if (!el) return false;
    if (el.closest && el.closest(".wingo-action-row")) return false;
    var txt = String(el.textContent || "").replace(/\s+/g, " ").trim();
    if (!txt) return false;
    if (
      txt === "ငွေထုတ်" ||
      (txt.indexOf("ငွေထုတ်") !== -1 &&
        (el.tagName === "BUTTON" ||
          el.onclick ||
          String(el.className || "").indexOf("btn") !== -1 ||
          String(el.className || "").indexOf("withdraw") !== -1))
    ) {
      return true;
    }
    return false;
  }

  document.addEventListener(
    "click",
    function (ev) {
      var target = ev.target && ev.target.closest
        ? ev.target.closest("button, div, td, span, a")
        : ev.target;
      if (!target) return;

      var txt = String(target.textContent || "").replace(/\s+/g, " ").trim();

      var isBetClick =
        (target.closest && target.closest("#betModal") && (txt.indexOf("စုစုပေါင်းပမာဏ") !== -1 || /confirm/i.test(txt) || /submit/i.test(txt))) ||
        (target.closest && target.closest(".msf-spot")) ||
        (/spin|လောင်း|ထိုး/i.test(txt) && target.tagName === "BUTTON");

      if (isBetClick) {
        var stake = detectCurrentBetStake();
        if (stake > 0 && getRequiredTurnover() > 0) {
          setTimeout(function () {
            window.consumeYd245BetTurnover(stake);
          }, 50);
        }
      }

      var taskOrPromoModal = target.closest ? target.closest("#dailyTasksModal, #promoModal, #meModal") : null;
      if (taskOrPromoModal && (txt.indexOf("ရယူ") !== -1 || txt.indexOf("Claim") !== -1 || txt.indexOf("ဘောနပ်") !== -1)) {
        var numMatch = txt.match(/([\d,]+(?:\.\d+)?)/);
        var bonusGain = numMatch ? parseAmount(numMatch[1]) : 0;
        if (bonusGain > 0) {
          window.addYd245BonusTurnover(bonusGain);
        }
      }

      if (isWithdrawTrigger(target)) {
        var remTurnover = getRequiredTurnover();
        if (remTurnover > 0.009) {
          ev.preventDefault();
          ev.stopPropagation();
          if (typeof ev.stopImmediatePropagation === "function") {
            ev.stopImmediatePropagation();
          }
          showTurnoverToast("ထိုးကြေး " + formatK(remTurnover) + " ထိုးပြီး (K0.00 ဖြစ်မှ) ငွေထုတ်ယူနိုင်ပါမည်");
          return;
        }

        var leftQuota = getWithdrawLeftToday();
        if (leftQuota <= 0) {
          ev.preventDefault();
          ev.stopPropagation();
          if (typeof ev.stopImmediatePropagation === "function") {
            ev.stopImmediatePropagation();
          }
          showTurnoverToast("ယနေ့ ငွေထုတ်အကြိမ်ရေ ကုန်သွားပါပြီ။ ည 12 နာရီကျော်မှ နောက်ရက် 5 ကြိမ် ပြန်ရမည်");
          return;
        }

        consumeWithdrawQuotaToday();
      }
    },
    true
  );

  document.addEventListener(
    "click",
    function (ev) {
      var target = ev.target && ev.target.closest
        ? ev.target.closest("button, div, span, a")
        : ev.target;
      if (!target) return;
      var depScreen = target.closest ? target.closest("#yd245DepositScreen, #yd245PayCheckoutScreen, #topupModal") : null;
      if (!depScreen) return;

      var txt = String(target.textContent || "").trim();
      if (/^(500|1k|5k|10k|50k|60k|70k|80k|90k|100k)$/i.test(txt)) {
        window.__yd245LastSelectedDepositAmt = parseAmount(txt);
      }

      if (txt.indexOf("ငွေသွင်း") !== -1 || txt.indexOf("အတည်ပြု") !== -1 || txt.indexOf("Submit") !== -1 || txt.indexOf("Confirm") !== -1) {
        var inp = depScreen.querySelector("input[type='number'], input[type='text']");
        var depAmt = (inp && parseAmount(inp.value)) || window.__yd245LastSelectedDepositAmt || 0;
        if (depAmt > 0) {
          window.addYd245DepositTurnover(depAmt);
        }
      }
    },
    true
  );

  if (document.body) {
    lastBalNum = readCurrentBalance();
    renderTurnoverDisplay();
  } else {
    document.addEventListener("DOMContentLoaded", function () {
      lastBalNum = readCurrentBalance();
      renderTurnoverDisplay();
    });
  }

  setInterval(function () {
    pollBalanceDrop();
    renderTurnoverDisplay();
  }, 350);
})();
