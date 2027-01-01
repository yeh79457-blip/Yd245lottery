(function () {
    var SPIN_COST = 1500;
    var TARGET_CARD_NAME = "ရတနာသိုက်";
    var HISTORY_STORAGE_KEY = "yd245_slotgame3_history_v1";

    var WHEEL_ITEMS = [
        { value: 800,    label: "800",    group: "gp1",  color: "#7f1d1d" },
        { value: 36000,  label: "36000",  group: "gp0",  color: "#450a0a" },
        { value: 1500,   label: "1500",   group: "gp2",  color: "#991b1b" },
        { value: 11000,  label: "11000",  group: "gp4",  color: "#5c0f0f" },
        { value: 300,    label: "300",    group: "gp1",  color: "#7f1d1d" },
        { value: 7000,   label: "7000",   group: "gp3",  color: "#991b1b" },
        { value: 100000, label: "100000", group: "gp0",  color: "#3b0707" },
        { value: 4600,   label: "4600",   group: "gp2b", color: "#7f1d1d" },
        { value: 2200,   label: "2200",   group: "gp2",  color: "#5c0f0f" },
        { value: 22000,  label: "22000",  group: "gp5",  color: "#991b1b" },
        { value: 500,    label: "500",    group: "gp1",  color: "#7f1d1d" },
        { value: 59000,  label: "59000",  group: "gp0",  color: "#450a0a" },
        { value: 6000,   label: "6000",   group: "gp3",  color: "#991b1b" },
        { value: 17000,  label: "17000",  group: "gp4",  color: "#5c0f0f" },
        { value: 8900,   label: "8900",   group: "gp3",  color: "#7f1d1d" }
    ];

    var GROUP_RATES = [
        { group: "gp1",  weight: 60 },
        { group: "gp2",  weight: 15 },
        { group: "gp2b", weight: 10 },
        { group: "gp3",  weight: 8  },
        { group: "gp4",  weight: 5  },
        { group: "gp5",  weight: 2  }
    ];

    var TICKER_WIN_AMOUNTS = [300, 500, 800, 1500, 2200, 4600, 6000, 7000, 8900, 11000, 17000, 22000];
    var tickerIndex = 0;

    function nextTickerMessage() {
        var digits = String(Math.floor(100 + Math.random() * 900));
        var amt = TICKER_WIN_AMOUNTS[tickerIndex % TICKER_WIN_AMOUNTS.length];
        tickerIndex++;
        return "Id ***" + digits + " သည် " + amt + " ရရှိခဲ့ပါသည်";
    }

    function loadHistory() {
        try {
            var raw = localStorage.getItem(HISTORY_STORAGE_KEY);
            var list = raw ? JSON.parse(raw) : [];
            return Array.isArray(list) ? list : [];
        } catch (e) {
            return [];
        }
    }

    function appendHistoryRecord(winAmount, costAmount) {
        var d = new Date();
        var pad = function (n) { return (n < 10 ? "0" : "") + String(n); };
        var timeStr = pad(d.getHours()) + ":" + pad(d.getMinutes()) + ":" + pad(d.getSeconds());
        var list = loadHistory();
        list.unshift({
            time: timeStr,
            cost: Number(costAmount) || SPIN_COST,
            win: Number(winAmount) || 0,
            net: (Number(winAmount) || 0) - (Number(costAmount) || SPIN_COST)
        });
        if (list.length > 50) list = list.slice(0, 50);
        try {
            localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(list));
        } catch (e) {}
    }

    var state = {
        open: false,
        spinning: false,
        historyOpen: false,
        currentRotation: 0,
        tickerTimer: null
    };

    function parseNumberLoose(raw) {
        if (typeof raw === "number") return isFinite(raw) ? Math.floor(raw) : NaN;
        if (typeof raw !== "string") return NaN;
        var cleaned = raw.replace(/[^\d.-]/g, "");
        if (!cleaned || cleaned === "-" || cleaned === ".") return NaN;
        var n = Number(cleaned);
        return isFinite(n) ? Math.floor(n) : NaN;
    }

    function findBalanceElements() {
        var ids = [
            "displayCoins", "userCoins", "meModalCoins", "accountBalance",
            "headerBalance", "playerCoins", "walletCoins", "balanceValue"
        ];
        var found = [];
        var seen = {};
        for (var i = 0; i < ids.length; i++) {
            var el = document.getElementById(ids[i]);
            if (el && !seen[ids[i]]) {
                seen[ids[i]] = true;
                found.push(el);
            }
        }
        var attrEls = document.querySelectorAll("[data-coins], [data-balance], [data-wallet]");
        for (var j = 0; j < attrEls.length; j++) {
            var ae = attrEls[j];
            if (found.indexOf(ae) === -1) found.push(ae);
        }
        return found;
    }

    function getBalanceValue() {
        var fns = ["yd245GetAccountCoins", "getAccountCoins", "getUserCoins", "getBalance"];
        for (var f = 0; f < fns.length; f++) {
            if (typeof window[fns[f]] === "function") {
                try {
                    var v = parseNumberLoose(window[fns[f]]());
                    if (!isNaN(v)) return Math.max(0, v);
                } catch (e) {}
            }
        }

        var els = findBalanceElements();
        for (var i = 0; i < els.length; i++) {
            var el = els[i];
            var rawText = (el.textContent || "").trim();
            var rawVal = el.value;
            var n = parseNumberLoose(rawText);
            if (isNaN(n) && typeof rawVal !== "undefined") {
                n = parseNumberLoose(String(rawVal));
            }
            if (!isNaN(n)) return Math.max(0, n);
        }

        var storageKeys = [
            "yd245_coins", "yd245_balance", "userCoins", "coins", "balance", "walletCoins"
        ];
        for (var k = 0; k < storageKeys.length; k++) {
            try {
                var sVal = localStorage.getItem(storageKeys[k]);
                if (sVal !== null) {
                    var sn = parseNumberLoose(sVal);
                    if (!isNaN(sn)) return Math.max(0, sn);
                }
            } catch (e) {}
        }

        return 0;
    }

    function updateBalanceOnUi(delta) {
        var change = Math.floor(Number(delta) || 0);
        if (change === 0) return true;

        var curBal = getBalanceValue();
        if (change < 0 && curBal < Math.abs(change)) {
            return false;
        }

        var nextBal = Math.max(0, curBal + change);
        var handledByCustomFn = false;

        if (change < 0 && typeof window.yd245DeductAccountCoins === "function") {
            try {
                var ok = window.yd245DeductAccountCoins(Math.abs(change), "slotgame3_spin");
                if (ok === false) return false;
                handledByCustomFn = true;
            } catch (e) {}
        } else if (change > 0 && typeof window.yd245CreditAccountCoins === "function") {
            try {
                window.yd245CreditAccountCoins(change, "slotgame3_win");
                handledByCustomFn = true;
            } catch (e) {}
        }

        if (!handledByCustomFn) {
            var els = findBalanceElements();
            for (var i = 0; i < els.length; i++) {
                var el = els[i];
                if (typeof el.value !== "undefined" && (el.tagName === "INPUT" || el.tagName === "TEXTAREA")) {
                    el.value = String(nextBal);
                } else {
                    el.textContent = formatNum(nextBal);
                }
            }
        }

        var storageKeys = ["yd245_coins", "yd245_balance", "userCoins", "coins", "balance"];
        for (var k = 0; k < storageKeys.length; k++) {
            try {
                if (localStorage.getItem(storageKeys[k]) !== null) {
                    localStorage.setItem(storageKeys[k], String(nextBal));
                }
            } catch (e) {}
        }

        return true;
    }

    function formatNum(n) {
        return String(Math.floor(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    }

    function pickWinningIndexByGroup() {
        var roll = Math.random() * 100;
        var acc = 0;
        var chosenGroup = "gp1";

        for (var i = 0; i < GROUP_RATES.length; i++) {
            acc += GROUP_RATES[i].weight;
            if (roll < acc) {
                chosenGroup = GROUP_RATES[i].group;
                break;
            }
        }

        var candidateIndices = [];
        for (var j = 0; j < WHEEL_ITEMS.length; j++) {
            if (WHEEL_ITEMS[j].group === chosenGroup) {
                candidateIndices.push(j);
            }
        }
        if (!candidateIndices.length) return 0;
        return candidateIndices[Math.floor(Math.random() * candidateIndices.length)];
    }

    function isHostBottomBar(el) {
        if (!el) return false;
        if (
            el.id === "yd245Slot3Screen" ||
            el.id === "yd245Slot3Loader" ||
            el.id === "yd245Slot3HistoryModal" ||
            (el.closest && (
                el.closest("#yd245Slot3Screen") ||
                el.closest("#yd245Slot3Loader") ||
                el.closest("#yd245Slot3HistoryModal")
            ))
        ) return false;

        var txt = (el.textContent || "").replace(/\s+/g, "").trim();
        if (txt === "Appဒေါင်းရန်") return true;
        if (txt.indexOf("ထွက်ရန်") !== -1 && txt.indexOf("ငွေသွင်း") !== -1 && txt.indexOf("အေးဂျင့်") !== -1 && txt.length < 110) {
            return true;
        }

        var cs = window.getComputedStyle ? window.getComputedStyle(el) : null;
        if (cs && (cs.position === "fixed" || cs.position === "sticky")) {
            var rect = el.getBoundingClientRect();
            if (rect.top > window.innerHeight * 0.72 && rect.height > 28 && rect.height < 160) {
                return true;
            }
        }
        return false;
    }

    function setHostBottomBarVisible(visible) {
        var nodes = document.querySelectorAll("div, nav, footer, section, button, a");
        for (var i = 0; i < nodes.length; i++) {
            var el = nodes[i];
            if (!isHostBottomBar(el)) continue;
            if (!visible) {
                if (!el.hasAttribute("data-sg3-orig-disp")) {
                    el.setAttribute("data-sg3-orig-disp", el.style.display || "");
                }
                el.style.setProperty("display", "none", "important");
            } else if (el.hasAttribute("data-sg3-orig-disp")) {
                var orig = el.getAttribute("data-sg3-orig-disp");
                el.style.display = orig;
                el.removeAttribute("data-sg3-orig-disp");
            }
        }
    }

    function ensureStyles() {
        if (document.getElementById("yd245SlotGame3Style")) return;
        var st = document.createElement("style");
        st.id = "yd245SlotGame3Style";
        st.textContent = [
            "body.sg3-active .bottom-nav,",
            "body.sg3-active .footer-bar,",
            "body.sg3-active .floating-download-btn,",
            "body.sg3-active #bottomBar,",
            "body.sg3-active #footerNav,",
            "body.sg3-active #downloadAppBtn,",
            "body.sg3-active #appDownloadBtn {",
            "  display: none !important;",
            "  visibility: hidden !important;",
            "  pointer-events: none !important;",
            "}",
            "#yd245Slot3Loader {",
            "  display: none;",
            "  position: fixed;",
            "  inset: 0;",
            "  z-index: 2147483200;",
            "  background: radial-gradient(circle at top, #991b1b, #450a0a 60%, #160303);",
            "  align-items: center;",
            "  justify-content: center;",
            "  padding: 20px;",
            "  pointer-events: auto;",
            "}",
            ".sg3-loader-box {",
            "  width: 100%;",
            "  max-width: 320px;",
            "  text-align: center;",
            "}",
            ".sg3-loader-title {",
            "  font-size: 16px;",
            "  font-weight: 900;",
            "  color: #fde047;",
            "  margin-bottom: 10px;",
            "}",
            ".sg3-loader-track {",
            "  width: 100%;",
            "  height: 16px;",
            "  border-radius: 999px;",
            "  background: rgba(20, 3, 3, 0.92);",
            "  border: 2px solid #facc15;",
            "  overflow: hidden;",
            "  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.8);",
            "}",
            ".sg3-loader-fill {",
            "  width: 1%;",
            "  height: 100%;",
            "  background: linear-gradient(90deg, #b91c1c, #f59e0b, #fde047);",
            "  transition: width 0.04s linear;",
            "}",
            ".sg3-loader-pct {",
            "  margin-top: 8px;",
            "  font-size: 15px;",
            "  font-weight: 900;",
            "  color: #ffffff;",
            "}",
            "#yd245Slot3Screen {",
            "  display: none;",
            "  position: fixed;",
            "  inset: 0;",
            "  width: 100vw;",
            "  height: 100vh;",
            "  z-index: 2147483150;",
            "  background: radial-gradient(circle at top, #7f1d1d 0%, #450a0a 58%, #180303 100%);",
            "  flex-direction: column;",
            "  align-items: center;",
            "  justify-content: space-between;",
            "  padding: 10px 14px 18px 14px;",
            "  box-sizing: border-box;",
            "  color: #ffffff;",
            "  overflow: hidden;",
            "  user-select: none;",
            "  pointer-events: auto;",
            "}",
            ".sg3-top-stack {",
            "  width: 100%;",
            "  max-width: 400px;",
            "  display: flex;",
            "  flex-direction: column;",
            "  gap: 8px;",
            "}",
            ".sg3-ticker-wrap {",
            "  width: 100%;",
            "  height: 24px;",
            "  overflow: hidden;",
            "  position: relative;",
            "  background: rgba(24, 4, 4, 0.78);",
            "  border: 1px solid rgba(250, 204, 21, 0.55);",
            "  border-radius: 999px;",
            "  display: flex;",
            "  align-items: center;",
            "}",
            "#sg3TickerText {",
            "  position: absolute;",
            "  white-space: nowrap;",
            "  font-size: 11.5px;",
            "  font-weight: 900;",
            "  color: #fde047;",
            "  will-change: transform;",
            "}",
            ".sg3-top-bar {",
            "  width: 100%;",
            "  display: flex;",
            "  align-items: center;",
            "  justify-content: space-between;",
            "  gap: 8px;",
            "}",
            ".sg3-back-btn {",
            "  background: rgba(69, 10, 10, 0.95);",
            "  color: #fde047;",
            "  border: 1.5px solid #facc15;",
            "  border-radius: 10px;",
            "  padding: 6px 12px;",
            "  font-size: 12px;",
            "  font-weight: 900;",
            "  cursor: pointer;",
            "}",
            ".sg3-bal-pill {",
            "  background: rgba(24, 4, 4, 0.92);",
            "  border: 1.5px solid #facc15;",
            "  border-radius: 999px;",
            "  padding: 5px 14px;",
            "  font-size: 12px;",
            "  font-weight: 900;",
            "  color: #fde047;",
            "}",
            ".sg3-title {",
            "  margin-top: 0;",
            "  font-size: 20px;",
            "  font-weight: 900;",
            "  color: #fde047;",
            "  text-shadow: 0 2px 10px rgba(0, 0, 0, 0.85);",
            "  letter-spacing: 0.5px;",
            "}",
            ".sg3-wheel-wrap {",
            "  position: relative;",
            "  width: 298px;",
            "  height: 298px;",
            "  display: flex;",
            "  align-items: center;",
            "  justify-content: center;",
            "  margin: 2px 0;",
            "}",
            ".sg3-pointer {",
            "  position: absolute;",
            "  top: -12px;",
            "  left: 50%;",
            "  transform: translateX(-50%);",
            "  z-index: 12;",
            "  width: 0;",
            "  height: 0;",
            "  border-left: 14px solid transparent;",
            "  border-right: 14px solid transparent;",
            "  border-top: 26px solid #fde047;",
            "  filter: drop-shadow(0 3px 6px rgba(0, 0, 0, 0.85));",
            "}",
            ".sg3-wheel-rim {",
            "  position: relative;",
            "  width: 294px;",
            "  height: 294px;",
            "  border-radius: 50%;",
            "  padding: 10px;",
            "  box-sizing: border-box;",
            "  background: conic-gradient(from 0deg, #fde047, #b45309, #fef08a, #ca8a04, #fde047, #92400e, #fef08a, #fde047);",
            "  box-shadow: 0 12px 34px rgba(0, 0, 0, 0.9), 0 0 22px rgba(250, 204, 21, 0.45);",
            "  display: flex;",
            "  align-items: center;",
            "  justify-content: center;",
            "}",
            "#sg3WheelRotor {",
            "  width: 100%;",
            "  height: 100%;",
            "  border-radius: 50%;",
            "  overflow: hidden;",
            "  transform: rotate(0deg);",
            "  transition: transform 4.6s cubic-bezier(0.14, 0.88, 0.22, 1);",
            "  will-change: transform;",
            "}",
            ".sg3-center-hub {",
            "  position: absolute;",
            "  top: 50%;",
            "  left: 50%;",
            "  transform: translate(-50%, -50%);",
            "  width: 62px;",
            "  height: 62px;",
            "  border-radius: 50%;",
            "  background: radial-gradient(circle at 35% 30%, #991b1b, #450a0a 70%, #1c0303);",
            "  border: 4px solid #facc15;",
            "  box-shadow: 0 0 16px rgba(0, 0, 0, 0.9), inset 0 1px 6px rgba(254, 240, 138, 0.45);",
            "  z-index: 8;",
            "  display: flex;",
            "  align-items: center;",
            "  justify-content: center;",
            "  font-size: 11px;",
            "  font-weight: 900;",
            "  color: #fde047;",
            "  text-align: center;",
            "}",
            ".sg3-bottom-area {",
            "  width: 100%;",
            "  max-width: 340px;",
            "  display: flex;",
            "  flex-direction: column;",
            "  align-items: center;",
            "  gap: 8px;",
            "}",
            "#sg3ResultBox {",
            "  min-height: 26px;",
            "  padding: 4px 12px;",
            "  border-radius: 10px;",
            "  font-size: 12.5px;",
            "  font-weight: 900;",
            "  text-align: center;",
            "  opacity: 0;",
            "  transition: opacity 0.2s ease;",
            "}",
            "#sg3ResultBox.show {",
            "  opacity: 1;",
            "}",
            "#sg3ResultBox.win {",
            "  background: rgba(21, 128, 61, 0.92);",
            "  border: 1.5px solid #bbf7d0;",
            "  color: #fef08a;",
            "}",
            "#sg3ResultBox.err {",
            "  background: rgba(153, 27, 27, 0.96);",
            "  border: 1.5px solid #fef08a;",
            "  color: #fef08a;",
            "}",
            "#sg3SpinBtn {",
            "  width: 100%;",
            "  padding: 12px 18px;",
            "  border-radius: 15px;",
            "  border: 2.5px solid #fef08a;",
            "  background: linear-gradient(180deg, #facc15 0%, #ca8a04 100%);",
            "  color: #1c0404;",
            "  font-size: 16.5px;",
            "  font-weight: 900;",
            "  cursor: pointer;",
            "  box-shadow: 0 8px 22px rgba(0, 0, 0, 0.85);",
            "}",
            "#sg3SpinBtn:disabled {",
            "  opacity: 0.65;",
            "  cursor: default;",
            "}",
            "#sg3HistoryBtn {",
            "  width: 100%;",
            "  padding: 9px 14px;",
            "  border-radius: 12px;",
            "  border: 1.5px solid #facc15;",
            "  background: rgba(69, 10, 10, 0.95);",
            "  color: #fde047;",
            "  font-size: 13.5px;",
            "  font-weight: 900;",
            "  cursor: pointer;",
            "}",
            "#yd245Slot3HistoryModal {",
            "  display: none;",
            "  position: fixed;",
            "  inset: 0;",
            "  z-index: 2147483250;",
            "  background: rgba(12, 2, 2, 0.82);",
            "  align-items: center;",
            "  justify-content: center;",
            "  padding: 16px;",
            "  pointer-events: auto;",
            "}",
            ".sg3-hist-card {",
            "  width: 100%;",
            "  max-width: 340px;",
            "  max-height: 76vh;",
            "  display: flex;",
            "  flex-direction: column;",
            "  background: linear-gradient(165deg, #991b1b 0%, #450a0a 60%, #1a0303 100%);",
            "  border: 2px solid #facc15;",
            "  border-radius: 16px;",
            "  padding: 12px 14px;",
            "  color: #ffffff;",
            "  box-shadow: 0 16px 38px rgba(0, 0, 0, 0.94);",
            "}",
            ".sg3-hist-head {",
            "  display: flex;",
            "  align-items: center;",
            "  justify-content: space-between;",
            "  padding-bottom: 8px;",
            "  border-bottom: 1px solid rgba(250, 204, 21, 0.4);",
            "  margin-bottom: 8px;",
            "}",
            ".sg3-hist-title {",
            "  font-size: 14.5px;",
            "  font-weight: 900;",
            "  color: #fde047;",
            "}",
            ".sg3-hist-close {",
            "  background: rgba(24, 4, 4, 0.95);",
            "  color: #fef08a;",
            "  border: 1px solid #facc15;",
            "  border-radius: 8px;",
            "  padding: 4px 10px;",
            "  font-size: 11px;",
            "  font-weight: 800;",
            "  cursor: pointer;",
            "}",
            ".sg3-hist-list {",
            "  overflow-y: auto;",
            "  display: flex;",
            "  flex-direction: column;",
            "  gap: 6px;",
            "}",
            ".sg3-hist-empty {",
            "  padding: 20px 10px;",
            "  text-align: center;",
            "  font-size: 12px;",
            "  font-weight: 800;",
            "  color: #fecaca;",
            "}",
            ".sg3-hist-row {",
            "  display: flex;",
            "  align-items: center;",
            "  justify-content: space-between;",
            "  background: rgba(24, 4, 4, 0.78);",
            "  border: 1px solid rgba(250, 204, 21, 0.35);",
            "  border-radius: 10px;",
            "  padding: 7px 10px;",
            "  font-size: 11.5px;",
            "  font-weight: 800;",
            "}",
            ".sg3-hist-time {",
            "  color: #fecaca;",
            "  font-size: 10.5px;",
            "}",
            ".sg3-hist-win {",
            "  color: #4ade80;",
            "  font-weight: 900;",
            "}"
        ].join("\n");
        document.head.appendChild(st);
    }

    function runLeftToRightCycle() {
        var wrap = document.querySelector(".sg3-ticker-wrap");
        var el = document.getElementById("sg3TickerText");
        if (!wrap || !el || !state.open) return;

        el.textContent = nextTickerMessage();
        var wrapW = wrap.clientWidth || 340;
        var textW = el.offsetWidth || 180;
        var startX = -textW - 10;
        var endX = wrapW + 10;
        var distance = endX - startX;
        var durationMs = Math.max(4500, Math.round((distance / 65) * 1000));

        el.style.transition = "none";
        el.style.transform = "translateX(" + startX + "px)";

        requestAnimationFrame(function () {
            requestAnimationFrame(function () {
                if (!state.open) return;
                el.style.transition = "transform " + durationMs + "ms linear";
                el.style.transform = "translateX(" + endX + "px)";
            });
        });

        clearTimeout(state.tickerTimer);
        state.tickerTimer = setTimeout(function () {
            if (state.open) runLeftToRightCycle();
        }, durationMs);
    }

    function startTicker() {
        clearTimeout(state.tickerTimer);
        runLeftToRightCycle();
    }

    function stopTicker() {
        clearTimeout(state.tickerTimer);
        state.tickerTimer = null;
    }

    function buildWheelSvg() {
        var count = WHEEL_ITEMS.length;
        var anglePer = 360 / count;
        var cx = 150;
        var cy = 150;
        var r = 148;
        var parts = ['<svg viewBox="0 0 300 300" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">'];

        for (var i = 0; i < count; i++) {
            var startDeg = -90 + i * anglePer;
            var endDeg = startDeg + anglePer;
            var startRad = (startDeg * Math.PI) / 180;
            var endRad = (endDeg * Math.PI) / 180;

            var x1 = cx + r * Math.cos(startRad);
            var y1 = cy + r * Math.sin(startRad);
            var x2 = cx + r * Math.cos(endRad);
            var y2 = cy + r * Math.sin(endRad);

            var item = WHEEL_ITEMS[i];
            parts.push(
                '<path d="M ' + cx + ' ' + cy + ' L ' + x1.toFixed(2) + ' ' + y1.toFixed(2) +
                ' A ' + r + ' ' + r + ' 0 0 1 ' + x2.toFixed(2) + ' ' + y2.toFixed(2) +
                ' Z" fill="' + item.color + '" stroke="#facc15" stroke-width="1.6"/>'
            );

            var midDeg = startDeg + anglePer / 2;
            var midRad = (midDeg * Math.PI) / 180;
            var tx = cx + 102 * Math.cos(midRad);
            var ty = cy + 102 * Math.sin(midRad);

            parts.push(
                '<text x="' + tx.toFixed(2) + '" y="' + ty.toFixed(2) + '" fill="#fef08a" ' +
                'font-size="11.5" font-weight="900" text-anchor="middle" dominant-baseline="middle" ' +
                'transform="rotate(' + midDeg.toFixed(2) + ' ' + tx.toFixed(2) + ' ' + ty.toFixed(2) + ')">' +
                item.label + '</text>'
            );
        }

        parts.push('<circle cx="150" cy="150" r="147" fill="none" stroke="#fde047" stroke-width="3"/>');
        parts.push("</svg>");
        return parts.join("");
    }

    function renderHistoryModal() {
        var modal = document.getElementById("yd245Slot3HistoryModal");
        if (!modal) return;
        if (!state.historyOpen) {
            modal.style.display = "none";
            return;
        }

        var list = loadHistory();
        var rowsHtml = "";
        if (!list.length) {
            rowsHtml = '<div class="sg3-hist-empty">မှတ်တမ်း မရှိသေးပါ</div>';
        } else {
            for (var i = 0; i < list.length; i++) {
                var r = list[i];
                rowsHtml += [
                    '<div class="sg3-hist-row">',
                    '  <span class="sg3-hist-time">' + r.time + '</span>',
                    '  <span>ရရှိ: <strong class="sg3-hist-win">' + formatNum(r.win) + '</strong></span>',
                    '</div>'
                ].join("\n");
            }
        }

        modal.innerHTML = [
            '<div class="sg3-hist-card">',
            '  <div class="sg3-hist-head">',
            '    <div class="sg3-hist-title">မှတ်တမ်း</div>',
            '    <button type="button" class="sg3-hist-close" onclick="window.closeSlotGame3History()">ပိတ်ရန်</button>',
            '  </div>',
            '  <div class="sg3-hist-list">' + rowsHtml + '</div>',
            '</div>'
        ].join("\n");
        modal.style.display = "flex";
    }

    window.openSlotGame3History = function () {
        state.historyOpen = true;
        renderHistoryModal();
    };

    window.closeSlotGame3History = function () {
        state.historyOpen = false;
        renderHistoryModal();
    };

    function ensureDom() {
        ensureStyles();
        if (!document.getElementById("yd245Slot3Loader")) {
            var loader = document.createElement("div");
            loader.id = "yd245Slot3Loader";
            loader.innerHTML = [
                '<div class="sg3-loader-box">',
                '  <div class="sg3-loader-title">ရတနာသိုက် ဝင်ရောက်နေပါသည်...</div>',
                '  <div class="sg3-loader-track"><div id="sg3LoaderFill" class="sg3-loader-fill"></div></div>',
                '  <div id="sg3LoaderPct" class="sg3-loader-pct">1%</div>',
                '</div>'
            ].join("\n");
            document.body.appendChild(loader);
        }

        if (!document.getElementById("yd245Slot3Screen")) {
            var scr = document.createElement("div");
            scr.id = "yd245Slot3Screen";
            scr.innerHTML = [
                '<div class="sg3-top-stack">',
                '  <div class="sg3-ticker-wrap"><div id="sg3TickerText"></div></div>',
                '  <div class="sg3-top-bar">',
                '    <button type="button" class="sg3-back-btn" onclick="window.closeSlotGame3()">ထွက်ရန်</button>',
                '    <div id="sg3BalPill" class="sg3-bal-pill">လက်ကျန်ငွေ: 0</div>',
                '  </div>',
                '</div>',
                '<div class="sg3-title">ရတနာသိုက်</div>',
                '<div class="sg3-wheel-wrap">',
                '  <div class="sg3-pointer"></div>',
                '  <div class="sg3-wheel-rim">',
                '    <div id="sg3WheelRotor">' + buildWheelSvg() + '</div>',
                '    <div class="sg3-center-hub">YD245</div>',
                '  </div>',
                '</div>',
                '<div class="sg3-bottom-area">',
                '  <div id="sg3ResultBox"></div>',
                '  <button id="sg3SpinBtn" type="button" onclick="window.spinSlotGame3()">ကံစမ်းရန် 1500</button>',
                '  <button id="sg3HistoryBtn" type="button" onclick="window.openSlotGame3History()">မှတ်တမ်း</button>',
                '</div>'
            ].join("\n");
            document.body.appendChild(scr);
        }

        if (!document.getElementById("yd245Slot3HistoryModal")) {
            var histModal = document.createElement("div");
            histModal.id = "yd245Slot3HistoryModal";
            document.body.appendChild(histModal);
        }
    }

    function syncBalanceDisplay() {
        var el = document.getElementById("sg3BalPill");
        if (!el) return;
        el.textContent = "လက်ကျန်ငွေ: " + formatNum(getBalanceValue());
    }

    function showResult(text, type) {
        var box = document.getElementById("sg3ResultBox");
        if (!box) return;
        if (!text) {
            box.textContent = "";
            box.className = "";
            return;
        }
        box.textContent = text;
        box.className = "show " + (type || "win");
    }

    window.spinSlotGame3 = function () {
        if (state.spinning) return;

        var curBal = getBalanceValue();
        if (curBal < SPIN_COST) {
            syncBalanceDisplay();
            showResult("လက်ကျန်ငွေ မလုံလောက်ပါ", "err");
            return;
        }

        var deducted = updateBalanceOnUi(-SPIN_COST);
        if (!deducted) {
            syncBalanceDisplay();
            showResult("လက်ကျန်ငွေ မလုံလောက်ပါ", "err");
            return;
        }

        syncBalanceDisplay();
        showResult("", "");
        state.spinning = true;

        var btn = document.getElementById("sg3SpinBtn");
        if (btn) btn.disabled = true;

        var winIdx = pickWinningIndexByGroup();
        var winItem = WHEEL_ITEMS[winIdx];
        var sliceDeg = 360 / WHEEL_ITEMS.length;

        var targetSliceCenter = winIdx * sliceDeg + sliceDeg / 2;
        var desiredMod = (360 - targetSliceCenter) % 360;
        var currentMod = ((state.currentRotation % 360) + 360) % 360;
        var deltaDeg = (desiredMod - currentMod + 360) % 360;
        var extraSpins = (5 + Math.floor(Math.random() * 2)) * 360;

        state.currentRotation += extraSpins + deltaDeg;

        var rotor = document.getElementById("sg3WheelRotor");
        if (rotor) {
            rotor.style.transform = "rotate(" + state.currentRotation + "deg)";
        }

        setTimeout(function () {
            updateBalanceOnUi(winItem.value);
            appendHistoryRecord(winItem.value, SPIN_COST);
            if (state.historyOpen) renderHistoryModal();
            syncBalanceDisplay();
            showResult("ဂုဏ်ယူပါတယ် " + formatNum(winItem.value) + " ရရှိပါသည်", "win");
            state.spinning = false;
            if (btn) btn.disabled = false;
        }, 4700);
    };

    window.openSlotGame3 = function () {
        ensureDom();
        state.open = true;
        if (document.body) document.body.classList.add("sg3-active");
        setHostBottomBarVisible(false);
        var scr = document.getElementById("yd245Slot3Screen");
        if (scr) scr.style.display = "flex";
        showResult("", "");
        syncBalanceDisplay();
        startTicker();
    };

    window.openSlotGame3WithLoader = function () {
        ensureDom();
        if (document.body) document.body.classList.add("sg3-active");
        setHostBottomBarVisible(false);
        var loader = document.getElementById("yd245Slot3Loader");
        var fill = document.getElementById("sg3LoaderFill");
        var pctEl = document.getElementById("sg3LoaderPct");
        if (!loader || !fill || !pctEl) {
            window.openSlotGame3();
            return;
        }
        loader.style.display = "flex";
        var pct = 1;
        fill.style.width = "1%";
        pctEl.textContent = "1%";

        var timer = setInterval(function () {
            pct += 11;
            if (pct >= 100) pct = 100;
            fill.style.width = pct + "%";
            pctEl.textContent = pct + "%";
            if (pct >= 100) {
                clearInterval(timer);
                setTimeout(function () {
                    loader.style.display = "none";
                    window.openSlotGame3();
                }, 120);
            }
        }, 40);
    };

    window.closeSlotGame3 = function () {
        state.open = false;
        state.historyOpen = false;
        stopTicker();
        renderHistoryModal();
        var scr = document.getElementById("yd245Slot3Screen");
        if (scr) scr.style.display = "none";
        if (document.body) document.body.classList.remove("sg3-active");
        setHostBottomBarVisible(true);
    };

    function findTargetCard(el) {
        var cur = el;
        var steps = 0;
        while (cur && cur !== document.body && steps < 5) {
            var txt = (cur.textContent || "").replace(/\s+/g, "").trim();
            if (txt === TARGET_CARD_NAME) return cur;
            cur = cur.parentElement;
            steps++;
        }
        return null;
    }

    function bindLobbyCard() {
        if (!document.body || document.body.getAttribute("data-yd245-slot3-bound")) return;
        document.body.setAttribute("data-yd245-slot3-bound", "1");

        document.addEventListener("click", function (ev) {
            var target = ev.target;
            if (!target) return;
            if (target.closest && (
                target.closest("#yd245Slot3Screen") ||
                target.closest("#yd245Slot3Loader") ||
                target.closest("#yd245Slot3HistoryModal")
            )) return;

            var card = findTargetCard(target);
            if (card) {
                window.openSlotGame3WithLoader();
            }
        }, false);
    }

    setInterval(function () {
        if (state.open) {
            setHostBottomBarVisible(false);
            if (!state.spinning) syncBalanceDisplay();
        }
    }, 500);

    document.addEventListener("DOMContentLoaded", bindLobbyCard);
    bindLobbyCard();
})();
