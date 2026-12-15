(function () {
  var LOW_BAL_MSG = "လက်ကျန်ငွေမလုံလောက်ပါ ငွေထက်မံဖြည့်သွင်းပေးပါ";
  var lastToastAt = 0;

  function ensureGuardStyle() {
    if (document.getElementById("yd245SicBoGuardStyle")) return;
    var st = document.createElement("style");
    st.id = "yd245SicBoGuardStyle";
    st.textContent =
      "#yd245SicBoLowBalToast {" +
      "  position: fixed;" +
      "  top: 22%;" +
      "  left: 50%;" +
      "  transform: translateX(-50%);" +
      "  z-index: 2147483647;" +
      "  max-width: 88vw;" +
      "  background: rgba(15, 23, 42, 0.96);" +
      "  color: #fecaca;" +
      "  border: 2px solid #ef4444;" +
      "  border-radius: 12px;" +
      "  padding: 10px 14px;" +
      "  font-size: 12.5px;" +
      "  font-weight: 900;" +
      "  text-align: center;" +
      "  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.8);" +
      "  pointer-events: none;" +
      "  display: none;" +
      "}";
    document.head.appendChild(st);
  }

  function showLowBalanceWarning() {
    var now = Date.now();
    if (now - lastToastAt < 650) return;
    lastToastAt = now;

    ensureGuardStyle();

    var insModal = document.getElementById("insufficientModal");
    var insText = document.getElementById("insufficientTextMsg");
    if (insModal && insText) {
      insText.textContent = LOW_BAL_MSG;
      insModal.style.display = "block";
    }

    var toast = document.getElementById("yd245SicBoLowBalToast");
    if (!toast) {
      toast = document.createElement("div");
      toast.id = "yd245SicBoLowBalToast";
      document.body.appendChild(toast);
    }
    toast.textContent = LOW_BAL_MSG;
    toast.style.display = "block";

    clearTimeout(window.__yd245SicBoToastTimer);
    window.__yd245SicBoToastTimer = setTimeout(function () {
      if (toast) toast.style.display = "none";
    }, 2400);
  }

  function parseNum(val) {
    if (typeof val === "number") return isFinite(val) ? val : 0;
    var s = String(val || "").trim().toLowerCase();
    if (!s) return 0;
    var mult = 1;
    if (s.indexOf("k") !== -1) mult = 1000;
    var num = parseFloat(s.replace(/[^0-9.-]/g, ""));
    if (isNaN(num)) return 0;
    return num * mult;
  }

  function formatBalanceText(rawText, nextVal) {
    var safeVal = Math.max(0, Math.round(nextVal * 100) / 100);
    var formatted = safeVal.toLocaleString("en-US", {
      minimumFractionDigits: String(rawText || "").indexOf(".") !== -1 ? 2 : 0,
      maximumFractionDigits: 2
    });
    if (/k/i.test(String(rawText || ""))) {
      return "K" + formatted;
    }
    return formatted;
  }

  function getBalanceElement() {
    var ids = ["sicboBalance", "userUnit", "wingoBalance", "likegoBalance", "meModalUnit"];
    for (var i = 0; i < ids.length; i++) {
      var el = document.getElementById(ids[i]);
      if (el && el.textContent && el.textContent.trim()) {
        return el;
      }
    }
    // ညာဘက်အပေါ်ထောင့်မှာ K နဲ့ ပြနေတဲ့ balance badge ကို ရှာခြင်း
    var all = document.querySelectorAll("div, span, button");
    for (var j = 0; j < all.length; j++) {
      var node = all[j];
      if (node.children.length === 0) {
        var txt = String(node.textContent || "").trim();
        if (/^k?\s*[0-9,]+(\.[0-9]+)?$/i.test(txt)) {
          var rect = node.getBoundingClientRect();
          if (rect.top >= 0 && rect.top < 120 && rect.left > window.innerWidth * 0.6) {
            return node;
          }
        }
      }
    }
    return null;
  }

  function getCurrentSicBoBalance() {
    if (typeof window.currentUserUnit === "number" && isFinite(window.currentUserUnit)) {
      return window.currentUserUnit;
    }
    var el = getBalanceElement();
    if (el && el.textContent && el.textContent.trim()) {
      var n = parseFloat(String(el.textContent).replace(/[^0-9.-]/g, ""));
      if (!isNaN(n)) return n;
    }
    return 0;
  }

  function deductSicBoBalance(amount) {
    var amt = Number(amount || 0);
    if (!isFinite(amt) || amt <= 0) return getCurrentSicBoBalance();

    var current = getCurrentSicBoBalance();
    var nextVal = Math.max(0, current - amt);

    if (typeof window.currentUserUnit === "number") {
      window.currentUserUnit = nextVal;
    }
    if (typeof currentUnit !== "undefined") {
      try {
        currentUnit = nextVal;
      } catch (e) {}
    }

    var balEl = getBalanceElement();
    if (balEl) {
      balEl.textContent = formatBalanceText(balEl.textContent, nextVal);
    }

    return nextVal;
  }

  function isInsideSicBoScreen(el) {
    if (!el) return false;
    var txt = String(document.body ? document.body.innerText : "");
    return txt.indexOf("SIC BO") !== -1 && (txt.indexOf("2-6") !== -1 || txt.indexOf("8-12") !== -1);
  }

  function getSelectedChipAmount() {
    var activeChip = document.querySelector(
      "[class*='chip'].active, [class*='chip'].selected, [class*='bet-amt'].active, [class*='stake'].active, button[class*='chip'][aria-pressed='true']"
    );
    if (activeChip) {
      var v = parseNum(activeChip.textContent || activeChip.dataset.amount || activeChip.dataset.value);
      if (v > 0) return v;
    }
    var amtInput = document.querySelector("input[id*='sicbo'][id*='bet'], input[id*='betAmount'], input[id*='stake']");
    if (amtInput && amtInput.value) {
      var iv = parseNum(amtInput.value);
      if (iv > 0) return iv;
    }
    // ညာဘက်အောက်ဘက်မှာ (-) ပမာဏ (+) ဘေးက ဂဏန်းကို ရှာခြင်း (ဥပမာ 500)
    var stepContainers = document.querySelectorAll("div");
    for (var i = 0; i < stepContainers.length; i++) {
      var c = stepContainers[i];
      var cTxt = String(c.textContent || "").replace(/\s+/g, " ").trim();
      if (cTxt.indexOf("-") !== -1 && cTxt.indexOf("+") !== -1 && c.children.length >= 2 && c.children.length <= 4) {
        var stepVal = parseNum(c.textContent);
        if (stepVal > 0 && stepVal < 10000000) return stepVal;
      }
    }
    return 500;
  }

  function isBetActionTarget(el) {
    if (!el) return false;
    var t = String(el.textContent || "").replace(/\s+/g, " ").trim();
    if (!t) return false;

    if (
      t.indexOf("2-6") !== -1 ||
      t.indexOf("8-12") !== -1 ||
      /^(2|3|4|5|6|7|8|9|10|11|12)(\s|$)/.test(t) ||
      t.indexOf("လောင်း") !== -1 ||
      t.indexOf("Bet") !== -1 ||
      t.indexOf("Confirm") !== -1
    ) {
      return true;
    }
    return false;
  }

  document.addEventListener(
    "click",
    function (ev) {
      if (!isInsideSicBoScreen(ev.target)) return;
      var btn = ev.target.closest ? ev.target.closest("button, div, td, span") : ev.target;
      if (!btn) return;

      var rawBtnText = String(btn.textContent || "").trim();
      var isChipButton = /^(500|1k|5k|10k|50k|60k|70k|80k|90k|100k)$/i.test(rawBtnText);
      var isBetCell = isBetActionTarget(btn);

      if (!isChipButton && !isBetCell) return;

      var bal = getCurrentSicBoBalance();
      var needed = isChipButton ? parseNum(rawBtnText) : getSelectedChipAmount();

      if (bal < needed) {
        ev.preventDefault();
        ev.stopPropagation();
        if (typeof ev.stopImmediatePropagation === "function") {
          ev.stopImmediatePropagation();
        }
        showLowBalanceWarning();
        return;
      }

      if (isBetCell) {
        setTimeout(function () {
          deductSicBoBalance(needed);
        }, 30);
      }
    },
    true
  );
})();
