(function () {
    var TARGET_CARD_NAME = "တိုက်လေယာဉ်";
    var ENTRY_FEE = 5000;
    var KILL_BONUS = 5000;
    var MAX_PLAYERS = 70;
    var BOT_COUNT = 5;
    var MATCH_DURATION_SEC = 45 * 60;
    var LOBBY_QUEUE_DURATION_SEC = 15 * 60;
    var START_HP = 5000;
    var HIT_HEAL = 100;

    var WORLD_W = 8400;
    var WORLD_H = 5400;

    var RAPID_BURST_COUNT = 100;
    var RAPID_COOLDOWN_SEC = 5 * 60;
    var BOOST_DURATION_SEC = 15;
    var BOOST_COOLDOWN_SEC = 2 * 60;
    var TOP3_INTERVAL_SEC = 5 * 60;

    var PLANE_PALETTE = [
        { name: "အပြာရောင်", body: "#0284c7", wing: "#38bdf8", trim: "#e0f2fe", hp: "#38bdf8" },
        { name: "အစိမ်းရောင်", body: "#15803d", wing: "#22c55e", trim: "#dcfce7", hp: "#4ade80" },
        { name: "အနီရောင်", body: "#b91c1c", wing: "#ef4444", trim: "#fee2e2", hp: "#f87171" },
        { name: "အဝါရောင်", body: "#ca8a04", wing: "#facc15", trim: "#fef9c3", hp: "#fde047" },
        { name: "လိမ္မော်ရောင်", body: "#c2410c", wing: "#fb923c", trim: "#ffedd5", hp: "#fdba74" },
        { name: "ခရမ်းရောင်", body: "#7e22ce", wing: "#a855f7", trim: "#f3e8ff", hp: "#c084fc" },
        { name: "ပန်းရောင်", body: "#be185d", wing: "#f472b6", trim: "#fce7f3", hp: "#f9a8d4" },
        { name: "စိမ်းပြာရောင်", body: "#0f766e", wing: "#2dd4bf", trim: "#ccfbf1", hp: "#5eead4" },
        { name: "အဖြူရောင်", body: "#cbd5e1", wing: "#f8fafc", trim: "#ffffff", hp: "#f1f5f9" },
        { name: "ရွှေရောင်", body: "#a16207", wing: "#eab308", trim: "#fef08a", hp: "#facc15" }
    ];

    function getPlanePalette(index) {
        var base = PLANE_PALETTE[index % PLANE_PALETTE.length];
        var cycle = Math.floor(index / PLANE_PALETTE.length);
        if (cycle === 0) return base;
        var hueShift = (cycle * 37) % 360;
        return {
            name: base.name + " #" + (cycle + 1),
            body: base.body,
            wing: base.wing,
            trim: base.trim,
            hp: base.hp,
            hueShift: hueShift
        };
    }

    function formatNum(n) {
        return String(Math.floor(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    }

    function pad2(n) {
        var s = String(Math.max(0, Math.floor(Number(n) || 0)));
        return s.length < 2 ? "0" + s : s;
    }

    function formatClockMMSS(sec) {
        var s = Math.max(0, Math.floor(Number(sec) || 0));
        var mm = Math.floor(s / 60);
        var ss = s % 60;
        return pad2(mm) + ":" + pad2(ss);
    }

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
            if (found.indexOf(attrEls[j]) === -1) found.push(attrEls[j]);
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
            var n = parseNumberLoose(el.textContent || "");
            if (isNaN(n) && typeof el.value !== "undefined") n = parseNumberLoose(String(el.value));
            if (!isNaN(n)) return Math.max(0, n);
        }
        var keys = ["yd245_coins", "yd245_balance", "userCoins", "coins", "balance", "walletCoins"];
        for (var k = 0; k < keys.length; k++) {
            try {
                var sv = localStorage.getItem(keys[k]);
                if (sv !== null) {
                    var sn = parseNumberLoose(sv);
                    if (!isNaN(sn)) return Math.max(0, sn);
                }
            } catch (e) {}
        }
        return 0;
    }

    function updateBalanceOnUi(delta) {
        var change = Math.floor(Number(delta) || 0);
        if (change === 0) return true;
        var cur = getBalanceValue();
        if (change < 0 && cur < Math.abs(change)) return false;

        var next = Math.max(0, cur + change);
        var handled = false;

        if (change < 0 && typeof window.yd245DeductAccountCoins === "function") {
            try {
                if (window.yd245DeductAccountCoins(Math.abs(change), "mg5_entry") === false) return false;
                handled = true;
            } catch (e) {}
        } else if (change > 0 && typeof window.yd245CreditAccountCoins === "function") {
            try {
                window.yd245CreditAccountCoins(change, "mg5_reward");
                handled = true;
            } catch (e) {}
        }

        if (!handled) {
            var els = findBalanceElements();
            for (var i = 0; i < els.length; i++) {
                var el = els[i];
                if (typeof el.value !== "undefined" && (el.tagName === "INPUT" || el.tagName === "TEXTAREA")) {
                    el.value = String(next);
                } else {
                    el.textContent = formatNum(next);
                }
            }
        }

        var keys = ["yd245_coins", "yd245_balance", "userCoins", "coins", "balance"];
        for (var k = 0; k < keys.length; k++) {
            try {
                if (localStorage.getItem(keys[k]) !== null) {
                    localStorage.setItem(keys[k], String(next));
                }
            } catch (e) {}
        }
        return true;
    }

    function loadMatchHistory() {
        try {
            var raw = localStorage.getItem("yd245_mg5_history");
            var arr = raw ? JSON.parse(raw) : [];
            return Array.isArray(arr) ? arr : [];
        } catch (e) {
            return [];
        }
    }

    function saveMatchHistoryEntry(entry) {
        var list = loadMatchHistory();
        list.unshift(entry);
        if (list.length > 30) list = list.slice(0, 30);
        try {
            localStorage.setItem("yd245_mg5_history", JSON.stringify(list));
        } catch (e) {}
    }

    var roomState = {
        phase: "active_room",
        activeRemainingSec: 39 * 60 + 12,
        queueRemainingSec: LOBBY_QUEUE_DURATION_SEC,
        registeredPlayer: false,
        registeredBotsCount: 0
    };

    var state = {
        lobbyOpen: false,
        inMatch: false,
        matchOver: false,
        testMode: false,
        endReason: "",
        timeLeftSec: MATCH_DURATION_SEC,
        nextTop3UpdateSec: MATCH_DURATION_SEC - TOP3_INTERVAL_SEC,
        matchMoney: 0,
        kills: 0,
        player: null,
        bots: [],
        remotePlayers: [],
        bullets: [],
        explosions: [],
        clouds: [],
        obstacles: [],
        shelters: [],
        potions: [],
        potionSpawnTimer: 0,
        burstQueue: [],
        burstIntervalTimer: 0,
        rapidCdEndMs: 0,
        boostActiveUntilMs: 0,
        boostCdEndMs: 0,
        stopped: false,
        wheel: {
            active: false,
            pointerId: null,
            angleDeg: 0,
            steerNorm: 0,
            throttleNorm: 0
        },
        keyInput: {
            tiltLeft: false,
            tiltRight: false,
            aimUp: false,
            aimDown: false
        },
        lastFireMs: 0,
        lastCardOpenMs: 0,
        lastBumpToastMs: 0,
        rafId: null,
        secondTimerId: null,
        roomTickerId: null,
        lastFrameMs: 0,
        toastTimerId: null
    };

    function isHostBottomBar(el) {
        if (!el) return false;
        if (
            el.id === "mg5Loader" ||
            el.id === "mg5LobbyScreen" ||
            el.id === "mg5MatchScreen" ||
            el.id === "mg5Toast" ||
            el.id === "mg5HistoryModal" ||
            (el.closest && (
                el.closest("#mg5Loader") ||
                el.closest("#mg5LobbyScreen") ||
                el.closest("#mg5MatchScreen") ||
                el.closest("#mg5Toast") ||
                el.closest("#mg5HistoryModal")
            ))
        ) return false;

        var txt = (el.textContent || "").replace(/\s+/g, "").trim();
        if (txt === "Appဒေါင်းရန်") return true;
        if (txt.indexOf("ထွက်ရန်") !== -1 && txt.indexOf("ငွေသွင်း") !== -1 && txt.indexOf("အေးဂျင့်") !== -1 && txt.length < 130) {
            return true;
        }
        var cs = window.getComputedStyle ? window.getComputedStyle(el) : null;
        if (cs && (cs.position === "fixed" || cs.position === "sticky")) {
            var rect = el.getBoundingClientRect();
            if (rect.top > window.innerHeight * 0.70 && rect.height > 26 && rect.height < 180) return true;
        }
        return false;
    }

    function setHostBottomBarVisible(visible) {
        if (!document.body) return;
        var nodes = document.querySelectorAll("div, nav, footer, section, button, a");
        for (var i = 0; i < nodes.length; i++) {
            var el = nodes[i];
            if (!isHostBottomBar(el)) continue;
            if (!visible) {
                if (!el.hasAttribute("data-mg5-orig-disp")) {
                    el.setAttribute("data-mg5-orig-disp", el.style.display || "");
                }
                el.style.setProperty("display", "none", "important");
            } else if (el.hasAttribute("data-mg5-orig-disp")) {
                var orig = el.getAttribute("data-mg5-orig-disp");
                el.style.display = orig;
                el.removeAttribute("data-mg5-orig-disp");
            }
        }
    }

    function showToast(msg) {
        var el = document.getElementById("mg5Toast");
        if (!el) return;
        el.textContent = msg;
        el.classList.add("show");
        if (state.toastTimerId) clearTimeout(state.toastTimerId);
        state.toastTimerId = setTimeout(function () {
            el.classList.remove("show");
        }, 2400);
    }

    function ensureStyles() {
        if (document.getElementById("mg5Style")) return;
        var st = document.createElement("style");
        st.id = "mg5Style";
        st.textContent = [
            "body.mg5-active .bottom-nav,",
            "body.mg5-active .footer-bar,",
            "body.mg5-active .floating-download-btn,",
            "body.mg5-active #bottomBar,",
            "body.mg5-active #footerNav,",
            "body.mg5-active #downloadAppBtn,",
            "body.mg5-active #appDownloadBtn {",
            "  display: none !important;",
            "  visibility: hidden !important;",
            "  pointer-events: none !important;",
            "}",
            "#mg5Loader {",
            "  display: none;",
            "  position: fixed;",
            "  inset: 0;",
            "  z-index: 2147483210;",
            "  background: radial-gradient(circle at top, #1e3a8a 0%, #0f172a 65%, #020617 100%);",
            "  align-items: center;",
            "  justify-content: center;",
            "  padding: 20px;",
            "}",
            ".mg5-loader-box { width: 100%; max-width: 320px; text-align: center; }",
            ".mg5-loader-title { font-size: 16px; font-weight: 900; color: #fde047; margin-bottom: 10px; }",
            ".mg5-loader-track { width: 100%; height: 16px; border-radius: 999px; background: rgba(2, 6, 23, 0.92); border: 2px solid #facc15; overflow: hidden; }",
            ".mg5-loader-fill { width: 1%; height: 100%; background: linear-gradient(90deg, #2563eb, #f59e0b, #22c55e); transition: width 0.04s linear; }",
            ".mg5-loader-pct { margin-top: 8px; font-size: 15px; font-weight: 900; color: #ffffff; }",
            "#mg5LobbyScreen {",
            "  display: none;",
            "  position: fixed;",
            "  inset: 0;",
            "  z-index: 2147483160;",
            "  background: radial-gradient(circle at top, #1e3a8a 0%, #0f172a 65%, #020617 100%);",
            "  color: #ffffff;",
            "  flex-direction: column;",
            "  justify-content: space-between;",
            "  padding: 12px;",
            "  box-sizing: border-box;",
            "  overflow-y: auto;",
            "}",
            ".mg5-top-row { display: flex; align-items: flex-start; justify-content: space-between; gap: 8px; }",
            ".mg5-right-stack { display: flex; flex-direction: column; align-items: flex-end; gap: 6px; }",
            ".mg5-btn-dark { background: rgba(15, 23, 42, 0.9); color: #fde047; border: 1.5px solid #facc15; border-radius: 10px; padding: 6px 12px; font-size: 12px; font-weight: 900; cursor: pointer; }",
            ".mg5-history-btn { background: rgba(30, 58, 138, 0.9); color: #93c5fd; border: 1.5px solid #60a5fa; border-radius: 10px; padding: 5px 10px; font-size: 11px; font-weight: 900; cursor: pointer; }",
            ".mg5-wallet-pill { background: rgba(15, 23, 42, 0.92); color: #4ade80; border: 1.5px solid #4ade80; border-radius: 10px; padding: 6px 12px; font-size: 12px; font-weight: 900; }",
            ".mg5-room-banner {",
            "  margin: 10px auto 4px;",
            "  width: 100%;",
            "  max-width: 420px;",
            "  background: rgba(15, 23, 42, 0.92);",
            "  border: 1.5px solid #38bdf8;",
            "  border-radius: 12px;",
            "  padding: 8px 12px;",
            "  text-align: center;",
            "  font-size: 12px;",
            "  font-weight: 900;",
            "  color: #fde047;",
            "  box-sizing: border-box;",
            "}",
            ".mg5-lobby-card { margin: 6px auto 12px; width: 100%; max-width: 420px; background: rgba(15, 23, 42, 0.85); border: 1.5px solid rgba(250, 204, 21, 0.55); border-radius: 16px; padding: 14px; box-sizing: border-box; }",
            ".mg5-lobby-title { text-align: center; font-size: 18px; font-weight: 900; color: #fde047; margin-bottom: 10px; }",
            ".mg5-rules-box { font-size: 12px; line-height: 1.55; color: #e2e8f0; background: rgba(2, 6, 23, 0.65); border-radius: 12px; padding: 10px 12px; margin-bottom: 14px; }",
            ".mg5-rules-box b { color: #fde047; }",
            ".mg5-start-wrap { display: flex; flex-direction: column; align-items: center; gap: 8px; }",
            ".mg5-start-btn { width: 100%; max-width: 280px; padding: 12px 16px; border-radius: 12px; border: 2px solid #fef08a; background: linear-gradient(180deg, #22c55e, #15803d); color: #ffffff; font-size: 15px; font-weight: 900; cursor: pointer; box-shadow: 0 6px 18px rgba(34, 197, 94, 0.35); line-height: 1.35; }",
            ".mg5-start-btn.waiting-mode { background: linear-gradient(180deg, #0284c7, #1d4ed8); border-color: #bae6fd; cursor: default; }",
            "#mg5HistoryModal {",
            "  display: none;",
            "  position: fixed;",
            "  inset: 0;",
            "  z-index: 2147483240;",
            "  background: rgba(2, 6, 23, 0.85);",
            "  align-items: center;",
            "  justify-content: center;",
            "  padding: 16px;",
            "}",
            ".mg5-history-card {",
            "  width: 100%;",
            "  max-width: 360px;",
            "  max-height: 75vh;",
            "  overflow-y: auto;",
            "  background: #0f172a;",
            "  border: 2px solid #38bdf8;",
            "  border-radius: 16px;",
            "  padding: 14px;",
            "  color: #ffffff;",
            "}",
            ".mg5-history-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; color: #fde047; font-size: 15px; font-weight: 900; }",
            ".mg5-history-item { background: rgba(2, 6, 23, 0.7); border: 1px solid rgba(148, 163, 184, 0.25); border-radius: 10px; padding: 8px 10px; margin-bottom: 8px; font-size: 11.5px; line-height: 1.45; }",
            "#mg5MatchScreen {",
            "  display: none;",
            "  position: fixed;",
            "  inset: 0;",
            "  width: 100vw;",
            "  height: 100vh;",
            "  z-index: 2147483180;",
            "  background: #0b192c;",
            "  overflow: hidden;",
            "  user-select: none;",
            "  touch-action: none;",
            "}",
            "#mg5Canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }",
            ".mg5-hud-top {",
            "  position: absolute;",
            "  top: 8px;",
            "  left: 8px;",
            "  right: 112px;",
            "  z-index: 5;",
            "  display: flex;",
            "  align-items: flex-start;",
            "  justify-content: space-between;",
            "  gap: 5px;",
            "  pointer-events: none;",
            "}",
            ".mg5-left-stack { flex: 1; max-width: 190px; display: flex; flex-direction: column; gap: 4px; }",
            ".mg5-hp-box { background: rgba(15, 23, 42, 0.86); border: 1.5px solid #facc15; border-radius: 9px; padding: 4px 7px; }",
            ".mg5-hp-label { font-size: 9.5px; font-weight: 900; color: #fde047; display: flex; justify-content: space-between; }",
            ".mg5-hp-track { margin-top: 2px; width: 100%; height: 7px; border-radius: 999px; background: rgba(51, 65, 85, 0.9); overflow: hidden; }",
            ".mg5-hp-fill { width: 100%; height: 100%; background: linear-gradient(90deg, #38bdf8, #4ade80); transition: width 0.12s linear; }",
            ".mg5-top3-box { background: rgba(15, 23, 42, 0.86); border: 1.2px solid rgba(250, 204, 21, 0.7); border-radius: 9px; padding: 4px 6px; font-size: 8.5px; line-height: 1.35; color: #f8fafc; }",
            ".mg5-top3-head { color: #fde047; font-weight: 900; font-size: 9px; margin-bottom: 1px; }",
            ".mg5-hud-mid { display: flex; flex-direction: column; align-items: center; gap: 2px; background: rgba(15, 23, 42, 0.86); border: 1.5px solid #38bdf8; border-radius: 9px; padding: 4px 7px; }",
            ".mg5-timer-txt { font-size: 11.5px; font-weight: 900; color: #4ade80; }",
            ".mg5-alive-txt { font-size: 8.5px; font-weight: 800; color: #e2e8f0; }",
            ".mg5-hud-right { display: flex; flex-direction: column; align-items: flex-end; gap: 2px; background: rgba(15, 23, 42, 0.86); border: 1.5px solid #facc15; border-radius: 9px; padding: 4px 7px; }",
            ".mg5-money-txt { font-size: 10px; font-weight: 900; color: #fde047; }",
            ".mg5-kill-txt { font-size: 8.5px; font-weight: 800; color: #93c5fd; }",
            ".mg5-radar-box {",
            "  position: absolute;",
            "  top: 8px;",
            "  right: 8px;",
            "  width: 96px;",
            "  height: 96px;",
            "  border-radius: 50%;",
            "  border: 2px solid #38bdf8;",
            "  background: rgba(2, 6, 23, 0.88);",
            "  overflow: hidden;",
            "  z-index: 6;",
            "  pointer-events: none;",
            "  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.5);",
            "}",
            "#mg5RadarCanvas { width: 100%; height: 100%; display: block; }",
            ".mg5-bottom-left {",
            "  position: absolute;",
            "  left: 8px;",
            "  bottom: 10px;",
            "  z-index: 6;",
            "  display: flex;",
            "  align-items: flex-end;",
            "  gap: 6px;",
            "}",
            ".mg5-wheel-wrap {",
            "  width: 134px;",
            "  height: 134px;",
            "  display: flex;",
            "  align-items: center;",
            "  justify-content: center;",
            "  touch-action: none;",
            "}",
            "#mg5SteeringWheel {",
            "  width: 128px;",
            "  height: 128px;",
            "  border-radius: 50%;",
            "  display: block;",
            "  transform: rotate(0deg);",
            "  transition: transform 0.05s linear;",
            "  filter: drop-shadow(0 5px 12px rgba(0, 0, 0, 0.65));",
            "}",
            ".mg5-move-side-btns { display: flex; flex-direction: column; gap: 6px; margin-bottom: 6px; }",
            ".mg5-mini-btn {",
            "  min-width: 58px;",
            "  height: 40px;",
            "  border-radius: 10px;",
            "  border: 1.5px solid #fde047;",
            "  background: rgba(15, 23, 42, 0.88);",
            "  color: #fde047;",
            "  font-size: 10.5px;",
            "  font-weight: 900;",
            "  cursor: pointer;",
            "  padding: 0 6px;",
            "  line-height: 1.15;",
            "}",
            ".mg5-mini-btn.active { background: rgba(34, 197, 94, 0.35); border-color: #4ade80; color: #ffffff; }",
            ".mg5-mini-btn.cooling { opacity: 0.55; }",
            ".mg5-fire-right {",
            "  position: absolute;",
            "  right: 8px;",
            "  bottom: 12px;",
            "  z-index: 6;",
            "  display: flex;",
            "  align-items: center;",
            "  gap: 7px;",
            "}",
            ".mg5-shoot-btn {",
            "  width: 60px;",
            "  height: 60px;",
            "  border-radius: 50%;",
            "  border: 2px solid #fecaca;",
            "  background: linear-gradient(160deg, #ef4444, #991b1b);",
            "  color: #ffffff;",
            "  font-size: 11.5px;",
            "  font-weight: 900;",
            "  cursor: pointer;",
            "  box-shadow: 0 4px 14px rgba(239, 68, 68, 0.45);",
            "}",
            ".mg5-rapid-btn {",
            "  width: 62px;",
            "  height: 62px;",
            "  border-radius: 50%;",
            "  border: 2px solid #fde047;",
            "  background: linear-gradient(160deg, #f97316, #b45309);",
            "  color: #ffffff;",
            "  font-size: 10px;",
            "  font-weight: 900;",
            "  cursor: pointer;",
            "  box-shadow: 0 4px 14px rgba(249, 115, 22, 0.45);",
            "  line-height: 1.15;",
            "}",
            ".mg5-rapid-btn.cooling { opacity: 0.55; }",
            "#mg5EndOverlay {",
            "  display: none;",
            "  position: absolute;",
            "  inset: 0;",
            "  z-index: 10;",
            "  background: rgba(2, 6, 23, 0.85);",
            "  align-items: center;",
            "  justify-content: center;",
            "  padding: 16px;",
            "}",
            ".mg5-end-card {",
            "  width: 100%;",
            "  max-width: 340px;",
            "  background: #0f172a;",
            "  border: 2px solid #facc15;",
            "  border-radius: 16px;",
            "  padding: 16px;",
            "  text-align: center;",
            "  color: #ffffff;",
            "}",
            ".mg5-end-title { font-size: 18px; font-weight: 900; color: #fde047; margin-bottom: 8px; }",
            ".mg5-end-stat { font-size: 13px; line-height: 1.6; margin-bottom: 14px; color: #e2e8f0; }",
            "#mg5Toast {",
            "  position: fixed;",
            "  top: 112px;",
            "  left: 50%;",
            "  transform: translateX(-50%);",
            "  z-index: 2147483260;",
            "  background: rgba(15, 23, 42, 0.94);",
            "  color: #fde047;",
            "  border: 1.5px solid #facc15;",
            "  border-radius: 10px;",
            "  padding: 6px 14px;",
            "  font-size: 11.5px;",
            "  font-weight: 900;",
            "  opacity: 0;",
            "  pointer-events: none;",
            "  transition: opacity 0.2s ease;",
            "  white-space: nowrap;",
            "}",
            "#mg5Toast.show { opacity: 1; }"
        ].join("\n");
        if (document.head) document.head.appendChild(st);
    }

    function renderSteeringWheelSvg() {
        var svg = document.getElementById("mg5SteeringWheel");
        if (!svg) return;
        svg.innerHTML = [
            '<circle cx="64" cy="64" r="55" fill="rgba(15,23,42,0.85)" stroke="#e2e8f0" stroke-width="8"/>',
            '<circle cx="64" cy="64" r="55" fill="none" stroke="#facc15" stroke-width="2" stroke-dasharray="7 7"/>',
            '<line x1="14" y1="66" x2="114" y2="66" stroke="#cbd5e1" stroke-width="7" stroke-linecap="round"/>',
            '<line x1="64" y1="66" x2="64" y2="114" stroke="#cbd5e1" stroke-width="7" stroke-linecap="round"/>',
            '<circle cx="64" cy="66" r="16" fill="#1e293b" stroke="#facc15" stroke-width="3"/>',
            '<circle cx="64" cy="13" r="5" fill="#ef4444"/>'
        ].join("");
    }

    function setWheelVisualAngle(deg) {
        var svg = document.getElementById("mg5SteeringWheel");
        if (!svg) return;
        svg.style.transform = "rotate(" + deg.toFixed(1) + "deg)";
    }

    function ensureDom() {
        ensureStyles();
        if (!document.body) return;

        if (!document.getElementById("mg5Toast")) {
            var toast = document.createElement("div");
            toast.id = "mg5Toast";
            document.body.appendChild(toast);
        }

        if (!document.getElementById("mg5Loader")) {
            var loader = document.createElement("div");
            loader.id = "mg5Loader";
            loader.innerHTML = [
                '<div class="mg5-loader-box">',
                '  <div class="mg5-loader-title">တိုက်လေယာဉ် ဝင်ရောက်နေပါသည်...</div>',
                '  <div class="mg5-loader-track"><div id="mg5LoaderFill" class="mg5-loader-fill"></div></div>',
                '  <div id="mg5LoaderPct" class="mg5-loader-pct">1%</div>',
                '</div>'
            ].join("\n");
            document.body.appendChild(loader);
        }

        if (!document.getElementById("mg5LobbyScreen")) {
            var lobby = document.createElement("div");
            lobby.id = "mg5LobbyScreen";
            lobby.innerHTML = [
                '<div class="mg5-top-row">',
                '  <button type="button" class="mg5-btn-dark" onclick="window.closeMinigame5Lobby()">Back</button>',
                '  <div class="mg5-right-stack">',
                '    <div id="mg5LobbyBal" class="mg5-wallet-pill">လက်ကျန်ငွေ: 0</div>',
                '    <button type="button" class="mg5-history-btn" onclick="window.openMinigame5History()">ကစားပွဲ မှတ်တမ်း</button>',
                '  </div>',
                '</div>',
                '<div id="mg5RoomBanner" class="mg5-room-banner">ယခု 70 ယောက် ကစားနေသော ပွဲကျန်ချိန်: 39:12</div>',
                '<div class="mg5-lobby-card">',
                '  <div class="mg5-lobby-title">တိုက်လေယာဉ်</div>',
                '  <div class="mg5-rules-box">',
                '    <b>စည်းမျဉ်း:</b> Player အချင်းချင်း အပြန်အလှန် ပစ်ခတ်ရမည်။<br>',
                '    <b>ဝင်ကြေး:</b> 5,000 ks (5,000 အောက်ဆို ဝင်မရပါ)။<br>',
                '    <b>Player:</b> အများဆုံး 70 ယောက် · စတင် HP 5000။<br>',
                '    <b>ပွဲချိန်:</b> 45:00 (အချိန်ပြည့် သို့မဟုတ် 1 ယောက်ကျန်ရင် ပြီးမည်)။<br>',
                '    <b>ဆုကြေး:</b> Player တစ်ယောက်သတ်နိုင်တိုင်း သူ့အနိုင်ငွေနှင့် 5,000 ks ရရှိမည်။',
                '  </div>',
                '  <div class="mg5-start-wrap">',
                '    <button type="button" id="mg5MainPlayBtn" class="mg5-start-btn" onclick="window.startMinigame5Match()">5000 ကစားရန်</button>',
                '  </div>',
                '</div>',
                '<div></div>'
            ].join("\n");
            document.body.appendChild(lobby);
        }

        if (!document.getElementById("mg5HistoryModal")) {
            var hist = document.createElement("div");
            hist.id = "mg5HistoryModal";
            hist.innerHTML = [
                '<div class="mg5-history-card">',
                '  <div class="mg5-history-head">',
                '    <span>ကစားပွဲ မှတ်တမ်း</span>',
                '    <button type="button" class="mg5-btn-dark" onclick="window.closeMinigame5History()">ပိတ်ရန်</button>',
                '  </div>',
                '  <div id="mg5HistoryList"></div>',
                '</div>'
            ].join("\n");
            document.body.appendChild(hist);
        }

        if (!document.getElementById("mg5MatchScreen")) {
            var match = document.createElement("div");
            match.id = "mg5MatchScreen";
            match.innerHTML = [
                '<canvas id="mg5Canvas"></canvas>',
                '<div class="mg5-hud-top">',
                '  <div class="mg5-left-stack">',
                '    <div class="mg5-hp-box">',
                '      <div class="mg5-hp-label"><span>HP</span><span id="mg5HpVal">5000 / 5000</span></div>',
                '      <div class="mg5-hp-track"><div id="mg5HpFill" class="mg5-hp-fill"></div></div>',
                '    </div>',
                '    <div id="mg5Top3Box" class="mg5-top3-box"></div>',
                '  </div>',
                '  <div class="mg5-hud-mid">',
                '    <div id="mg5TimerVal" class="mg5-timer-txt">45:00</div>',
                '    <div id="mg5AliveVal" class="mg5-alive-txt">ကျန်: 6 / 6</div>',
                '  </div>',
                '  <div class="mg5-hud-right">',
                '    <div id="mg5MatchMoneyVal" class="mg5-money-txt">ငွေ: 5,000</div>',
                '    <div id="mg5KillsVal" class="mg5-kill-txt">သတ်: 0</div>',
                '  </div>',
                '</div>',
                '<div class="mg5-radar-box"><canvas id="mg5RadarCanvas" width="96" height="96"></canvas></div>',
                '<div class="mg5-bottom-left">',
                '  <div class="mg5-wheel-wrap" id="mg5WheelWrap">',
                '    <svg id="mg5SteeringWheel" viewBox="0 0 128 128" aria-label="Steering Wheel"></svg>',
                '  </div>',
                '  <div class="mg5-move-side-btns">',
                '    <button type="button" id="mg5BoostBtn" class="mg5-mini-btn" onclick="window.mg5TriggerBoost()">အရှိန်<br>တင်ရန်</button>',
                '    <button type="button" id="mg5StopBtn" class="mg5-mini-btn" onclick="window.mg5ToggleStop()">ရပ်ရန်</button>',
                '  </div>',
                '</div>',
                '<div class="mg5-fire-right">',
                '  <button type="button" class="mg5-shoot-btn" onclick="window.mg5TriggerShoot()">ပစ်ရန်</button>',
                '  <button type="button" id="mg5RapidBtn" class="mg5-rapid-btn" onclick="window.mg5TriggerRapid()">အမြန်<br>ပစ်</button>',
                '</div>',
                '<div id="mg5EndOverlay">',
                '  <div class="mg5-end-card">',
                '    <div id="mg5EndTitle" class="mg5-end-title">ပွဲပြီးဆုံးပါပြီ</div>',
                '    <div id="mg5EndStat" class="mg5-end-stat"></div>',
                '    <button type="button" class="mg5-start-btn" onclick="window.exitMinigame5ToLobby()">Lobby ပြန်သွားရန်</button>',
                '  </div>',
                '</div>'
            ].join("\n");
            document.body.appendChild(match);
            renderSteeringWheelSvg();
            bindControls();
        }
    }

    window.openMinigame5History = function () {
        ensureDom();
        var listEl = document.getElementById("mg5HistoryList");
        var modal = document.getElementById("mg5HistoryModal");
        if (!listEl || !modal) return;
        var rows = loadMatchHistory();
        if (!rows.length) {
            listEl.innerHTML = '<div class="mg5-history-item">မှတ်တမ်း မရှိသေးပါ။</div>';
        } else {
            listEl.innerHTML = rows.map(function (r) {
                return (
                    '<div class="mg5-history-item">' +
                    '<div><b>' + (r.time || "") + '</b> · ' + (r.status || "") + '</div>' +
                    '<div>သတ်: <b>' + (r.kills || 0) + '</b> · ရလဒ်ငွေ: <b>' + formatNum(r.netDelta || 0) + ' ks</b></div>' +
                    '</div>'
                );
            }).join("");
        }
        modal.style.display = "flex";
    };

    window.closeMinigame5History = function () {
        var modal = document.getElementById("mg5HistoryModal");
        if (modal) modal.style.display = "none";
    };

    function syncLobbyRoomUi() {
        var banner = document.getElementById("mg5RoomBanner");
        var playBtn = document.getElementById("mg5MainPlayBtn");
        syncLobbyBal();

        if (banner) {
            if (roomState.phase === "active_room") {
                banner.textContent = "ယခု 70 ယောက် ကစားနေသော ပွဲကျန်ချိန်: " + formatClockMMSS(roomState.activeRemainingSec);
            } else {
                var totalReg = (roomState.registeredPlayer ? 1 : 0) + roomState.registeredBotsCount;
                banner.textContent =
                    "နောက်ပွဲ စာရင်းသွင်းချိန်: " + formatClockMMSS(roomState.queueRemainingSec) +
                    " · စာရင်းသွင်းပြီး: " + totalReg + " ယောက်";
            }
        }

        if (playBtn) {
            if (roomState.phase === "active_room" && roomState.registeredPlayer) {
                playBtn.classList.add("waiting-mode");
                playBtn.textContent = "စောင့်ဆိုင်းပေးပါ ကစားပွဲ စတင်နေသည်";
            } else if (roomState.phase === "queue_room" && roomState.registeredPlayer) {
                playBtn.classList.add("waiting-mode");
                playBtn.textContent = "စာရင်းသွင်းပြီးပါပြီ (" + formatClockMMSS(roomState.queueRemainingSec) + ")";
            } else {
                playBtn.classList.remove("waiting-mode");
                playBtn.textContent = "5000 ကစားရန်";
            }
        }
    }

    function ensureRoomTicker() {
        if (state.roomTickerId) return;
        state.roomTickerId = setInterval(function () {
            if (roomState.phase === "active_room") {
                roomState.activeRemainingSec -= 1;
                if (roomState.activeRemainingSec <= 0) {
                    roomState.phase = "queue_room";
                    roomState.queueRemainingSec = LOBBY_QUEUE_DURATION_SEC;
                    roomState.registeredBotsCount = Math.random() < 0.65 ? 1 : 0;
                    showToast("ပွဲပြီးသွားပါပြီ! နောက်ပွဲအတွက် 15 မိနစ် စာရင်းသွင်းနိုင်ပါပြီ");
                }
            } else {
                roomState.queueRemainingSec -= 1;
                if (roomState.queueRemainingSec <= 0) {
                    var totalPlayers = (roomState.registeredPlayer ? 1 : 0) + roomState.registeredBotsCount;
                    if (roomState.registeredPlayer && totalPlayers >= 2) {
                        roomState.registeredPlayer = false;
                        roomState.registeredBotsCount = 0;
                        roomState.phase = "active_room";
                        roomState.activeRemainingSec = MATCH_DURATION_SEC;
                        showToast("15 မိနစ် ပြည့်ပါပြီ! ကစားပွဲထဲ ဝင်ရောက်နေသည်");
                        enterMatchScreenCommon(false);
                    } else if (roomState.registeredPlayer && totalPlayers < 2) {
                        updateBalanceOnUi(ENTRY_FEE);
                        saveMatchHistoryEntry({
                            time: new Date().toLocaleTimeString(),
                            status: "1 ယောက်တည်းဖြစ်၍ 5,000 ks ပြန်အမ်းသည်",
                            kills: 0,
                            netDelta: 0
                        });
                        roomState.registeredPlayer = false;
                        roomState.registeredBotsCount = 0;
                        roomState.phase = "queue_room";
                        roomState.queueRemainingSec = LOBBY_QUEUE_DURATION_SEC;
                        showToast("1 ယောက်တည်းဖြစ်၍ 5,000 ks ပြန်ရောက်ပါပြီ");
                    } else {
                        roomState.phase = "active_room";
                        roomState.activeRemainingSec = MATCH_DURATION_SEC;
                        roomState.registeredBotsCount = 0;
                    }
                }
            }
            if (state.lobbyOpen) {
                syncLobbyRoomUi();
            }
        }, 1000);
    }

    function updateWheelFromPointer(clientX, clientY) {
        var wrap = document.getElementById("mg5WheelWrap");
        if (!wrap) return;
        var rect = wrap.getBoundingClientRect();
        var cx = rect.left + rect.width / 2;
        var cy = rect.top + rect.height / 2;
        var dx = clientX - cx;
        var dy = clientY - cy;
        var radius = rect.width / 2;

        var rawDeg = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
        if (rawDeg > 180) rawDeg -= 360;
        if (rawDeg < -180) rawDeg += 360;

        var clampedDeg = Math.max(-75, Math.min(75, rawDeg));
        state.wheel.angleDeg = clampedDeg;
        state.wheel.steerNorm = clampedDeg / 75;
        state.wheel.throttleNorm = Math.max(-1, Math.min(1, -dy / Math.max(1, radius * 0.7)));
        setWheelVisualAngle(clampedDeg);
    }

    function resetWheel() {
        state.wheel.active = false;
        state.wheel.pointerId = null;
        state.wheel.angleDeg = 0;
        state.wheel.steerNorm = 0;
        state.wheel.throttleNorm = 0;
        setWheelVisualAngle(0);
    }

    function bindControls() {
        var wrap = document.getElementById("mg5WheelWrap");
        if (wrap) {
            wrap.addEventListener("pointerdown", function (e) {
                e.preventDefault();
                state.wheel.active = true;
                state.wheel.pointerId = e.pointerId;
                if (wrap.setPointerCapture) {
                    try { wrap.setPointerCapture(e.pointerId); } catch (err) {}
                }
                updateWheelFromPointer(e.clientX, e.clientY);
            });

            wrap.addEventListener("pointermove", function (e) {
                if (!state.wheel.active) return;
                if (state.wheel.pointerId !== null && e.pointerId !== state.wheel.pointerId) return;
                e.preventDefault();
                updateWheelFromPointer(e.clientX, e.clientY);
            });

            var releaseWheel = function (e) {
                if (!state.wheel.active) return;
                if (e && state.wheel.pointerId !== null && e.pointerId !== state.wheel.pointerId) return;
                resetWheel();
            };
            wrap.addEventListener("pointerup", releaseWheel);
            wrap.addEventListener("pointercancel", releaseWheel);
        }

        window.addEventListener("keydown", function (e) {
            if (!state.inMatch || state.matchOver) return;
            if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") state.keyInput.tiltLeft = true;
            if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") state.keyInput.tiltRight = true;
            if (e.key === "ArrowUp" || e.key === "w" || e.key === "W") state.keyInput.aimUp = true;
            if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") state.keyInput.aimDown = true;
            if (e.key === " ") window.mg5TriggerShoot();
            if (e.key === "r" || e.key === "R") window.mg5TriggerRapid();
            if (e.key === "f" || e.key === "F") window.mg5TriggerBoost();
            if (e.key === "x" || e.key === "X") window.mg5ToggleStop();
        });

        window.addEventListener("keyup", function (e) {
            if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") state.keyInput.tiltLeft = false;
            if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") state.keyInput.tiltRight = false;
            if (e.key === "ArrowUp" || e.key === "w" || e.key === "W") state.keyInput.aimUp = false;
            if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") state.keyInput.aimDown = false;
        });
    }

    function syncLobbyBal() {
        var el = document.getElementById("mg5LobbyBal");
        if (el) el.textContent = "လက်ကျန်ငွေ: " + formatNum(getBalanceValue());
    }

    function showLobbyDirect() {
        ensureDom();
        ensureRoomTicker();
        state.lobbyOpen = true;
        if (document.body) document.body.classList.add("mg5-active");
        setHostBottomBarVisible(false);
        syncLobbyRoomUi();
        var l = document.getElementById("mg5LobbyScreen");
        if (l) l.style.display = "flex";
    }

    window.openMinigame5Lobby = function () {
        var now = performance.now();
        if (now - state.lastCardOpenMs < 250) return;
        state.lastCardOpenMs = now;

        ensureDom();
        ensureRoomTicker();
        if (document.body) document.body.classList.add("mg5-active");
        setHostBottomBarVisible(false);

        var loader = document.getElementById("mg5Loader");
        var fill = document.getElementById("mg5LoaderFill");
        var pctEl = document.getElementById("mg5LoaderPct");
        if (!loader || !fill || !pctEl) {
            showLobbyDirect();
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
                    showLobbyDirect();
                }, 120);
            }
        }, 40);
    };

    window.closeMinigame5Lobby = function () {
        state.lobbyOpen = false;
        var l = document.getElementById("mg5LobbyScreen");
        if (l) l.style.display = "none";
        if (!state.inMatch) {
            if (document.body) document.body.classList.remove("mg5-active");
            setHostBottomBarVisible(true);
        }
    };

    function createPlaneEntity(id, name, isPlayer, isRemote, x, y, angle) {
        var pal = getPlanePalette(id);
        return {
            id: id,
            name: name,
            isPlayer: Boolean(isPlayer),
            isRemote: Boolean(isRemote),
            palette: pal,
            x: x,
            y: y,
            angle: angle || 0,
            speed: isPlayer ? 255 : 165 + Math.random() * 55,
            hp: START_HP,
            maxHp: START_HP,
            money: ENTRY_FEE,
            alive: true,
            stopped: false,
            unlimitedBoost: false,
            boostUntilMs: 0,
            shieldUntilMs: 0,
            powerDmgUntilMs: 0,
            cloakUntilMs: 0,
            aiDirTimer: 0,
            aiTurn: 0,
            aiShootTimer: 0.8 + Math.random() * 1.4
        };
    }

    window.mg5SyncServerPlayers = function (list) {
        if (!Array.isArray(list)) return;
        var mapped = [];
        for (var i = 0; i < list.length; i++) {
            var item = list[i];
            if (!item || item.id === undefined || item.id === null) continue;
            var rp = createPlaneEntity(
                item.id,
                item.name || ("Player_" + item.id),
                false,
                true,
                Number(item.x) || WORLD_W * 0.5,
                Number(item.y) || WORLD_H * 0.5,
                Number(item.angle) || 0
            );
            rp.hp = typeof item.hp === "number" ? item.hp : START_HP;
            rp.maxHp = typeof item.maxHp === "number" ? item.maxHp : START_HP;
            rp.money = typeof item.money === "number" ? item.money : ENTRY_FEE;
            rp.alive = item.alive !== false;
            rp.stopped = Boolean(item.stopped);
            rp.shieldUntilMs = item.shield ? performance.now() + 5000 : 0;
            rp.cloakUntilMs = item.cloaked ? performance.now() + 5000 : 0;
            mapped.push(rp);
        }
        state.remotePlayers = mapped;
    };

    function buildMapProps() {
        state.obstacles = [];
        state.shelters = [];
        state.potions = [];

        for (var i = 0; i < 38; i++) {
            var isWood = i % 2 === 0;
            var w = isWood ? 86 + Math.random() * 44 : 0;
            var h = isWood ? 64 + Math.random() * 34 : 0;
            var r = isWood ? 0 : 42 + Math.random() * 26;
            state.obstacles.push({
                kind: isWood ? "wood" : "rock",
                x: 350 + Math.random() * (WORLD_W - 700),
                y: 350 + Math.random() * (WORLD_H - 700),
                w: w,
                h: h,
                r: r
            });
        }

        var doorSides = ["bottom", "top", "left", "right"];
        for (var s = 0; s < 22; s++) {
            state.shelters.push({
                x: 450 + Math.random() * (WORLD_W - 900),
                y: 450 + Math.random() * (WORLD_H - 900),
                w: 190,
                h: 144,
                wallThick: 12,
                doorSide: doorSides[s % doorSides.length],
                doorHalfW: 34
            });
        }

        for (var p = 0; p < 16; p++) {
            spawnRandomPotion(p < 6 ? "heal" : null);
        }
    }

    function getShelterWallSegments(sh) {
        var halfW = sh.w / 2;
        var halfH = sh.h / 2;
        var t = sh.wallThick || 12;
        var dHalf = sh.doorHalfW || 34;
        var left = sh.x - halfW;
        var right = sh.x + halfW;
        var top = sh.y - halfH;
        var bottom = sh.y + halfH;
        var segs = [];

        if (sh.doorSide === "top") {
            segs.push({ x1: left, y1: top, x2: sh.x - dHalf, y2: top, t: t });
            segs.push({ x1: sh.x + dHalf, y1: top, x2: right, y2: top, t: t });
        } else {
            segs.push({ x1: left, y1: top, x2: right, y2: top, t: t });
        }

        if (sh.doorSide === "bottom") {
            segs.push({ x1: left, y1: bottom, x2: sh.x - dHalf, y2: bottom, t: t });
            segs.push({ x1: sh.x + dHalf, y1: bottom, x2: right, y2: bottom, t: t });
        } else {
            segs.push({ x1: left, y1: bottom, x2: right, y2: bottom, t: t });
        }

        if (sh.doorSide === "left") {
            segs.push({ x1: left, y1: top, x2: left, y2: sh.y - dHalf, t: t });
            segs.push({ x1: left, y1: sh.y + dHalf, x2: left, y2: bottom, t: t });
        } else {
            segs.push({ x1: left, y1: top, x2: left, y2: bottom, t: t });
        }

        if (sh.doorSide === "right") {
            segs.push({ x1: right, y1: top, x2: right, y2: sh.y - dHalf, t: t });
            segs.push({ x1: right, y1: sh.y + dHalf, x2: right, y2: bottom, t: t });
        } else {
            segs.push({ x1: right, y1: top, x2: right, y2: bottom, t: t });
        }

        return segs;
    }

    var POTION_TYPES = [
        { type: "heal", label: "သွေးဆေး", color: "#22c55e", border: "#bbf7d0" },
        { type: "super_boost", label: "အရှိန်ဆေး", color: "#ef4444", border: "#fecaca" },
        { type: "shield", label: "ကာကွယ်ဆေး", color: "#facc15", border: "#fef9c3" },
        { type: "power_dmg", label: "ဒိုင်းမစ်တိုး", color: "#f59e0b", border: "#fde68a" },
        { type: "cloak", label: "ကိုယ်ပျောက်", color: "#f8fafc", border: "#94a3b8" }
    ];

    function spawnRandomPotion(forcedType) {
        var chosen = null;
        if (forcedType) {
            for (var i = 0; i < POTION_TYPES.length; i++) {
                if (POTION_TYPES[i].type === forcedType) chosen = POTION_TYPES[i];
            }
        }
        if (!chosen) {
            var roll = Math.random();
            if (roll < 0.34) chosen = POTION_TYPES[0];
            else if (roll < 0.44) chosen = POTION_TYPES[1];
            else if (roll < 0.63) chosen = POTION_TYPES[2];
            else if (roll < 0.82) chosen = POTION_TYPES[3];
            else chosen = POTION_TYPES[4];
        }
        state.potions.push({
            type: chosen.type,
            label: chosen.label,
            color: chosen.color,
            border: chosen.border,
            x: 220 + Math.random() * (WORLD_W - 440),
            y: 220 + Math.random() * (WORLD_H - 440),
            r: 16
        });
    }

    function computeTop3List() {
        var all = getAllPlanes().filter(function (pl) { return pl.alive; });
        all.sort(function (a, b) {
            if ((b.money || 0) !== (a.money || 0)) return (b.money || 0) - (a.money || 0);
            return (b.hp || 0) - (a.hp || 0);
        });
        return all.slice(0, 3);
    }

    function renderTop3Board(forceList) {
        var box = document.getElementById("mg5Top3Box");
        if (!box) return;
        var list = forceList || computeTop3List();
        var lines = ['<div class="mg5-top3-head">Top 3 (5 မိနစ်တိုင်း)</div>'];
        var medals = ["Top 1", "Top 2", "Top 3"];
        for (var i = 0; i < 3; i++) {
            var item = list[i];
            if (item) {
                lines.push(
                    "<div><b>" + medals[i] + ":</b> လေယာဉ် " +
                    item.palette.name + "သည် လက်ရှိ " +
                    formatNum(item.money || 0) + " ks ရှိသည်</div>"
                );
            } else {
                lines.push("<div><b>" + medals[i] + ":</b> -</div>");
            }
        }
        box.innerHTML = lines.join("");
    }

    function initWorldEntities() {
        resetWheel();
        state.burstQueue = [];
        state.burstIntervalTimer = 0;
        state.rapidCdEndMs = 0;
        state.boostActiveUntilMs = 0;
        state.boostCdEndMs = 0;
        state.stopped = false;
        state.potionSpawnTimer = 0;
        state.nextTop3UpdateSec = MATCH_DURATION_SEC - TOP3_INTERVAL_SEC;

        state.player = createPlaneEntity(
            0,
            "You",
            true,
            false,
            WORLD_W * 0.5,
            WORLD_H * 0.5,
            -Math.PI / 2
        );

        state.bots = [];
        for (var i = 1; i <= BOT_COUNT; i++) {
            var bx = 260 + Math.random() * (WORLD_W - 520);
            var by = 260 + Math.random() * (WORLD_H - 520);
            var ang = Math.random() * Math.PI * 2;
            state.bots.push(createPlaneEntity(i, "Player_" + pad2(i), false, false, bx, by, ang));
        }

        state.bullets = [];
        state.explosions = [];
        state.clouds = [];
        for (var c = 0; c < 95; c++) {
            state.clouds.push({
                x: Math.random() * WORLD_W,
                y: Math.random() * WORLD_H,
                r: 36 + Math.random() * 64,
                alpha: 0.07 + Math.random() * 0.09
            });
        }

        buildMapProps();
        renderTop3Board();
    }

    function enterMatchScreenCommon(isTryMode) {
        state.testMode = Boolean(isTryMode);
        state.lobbyOpen = false;
        state.inMatch = true;
        state.matchOver = false;
        state.endReason = "";
        state.timeLeftSec = MATCH_DURATION_SEC;
        state.matchMoney = ENTRY_FEE;
        state.kills = 0;
        state.lastFrameMs = performance.now();

        if (document.body) document.body.classList.add("mg5-active");
        setHostBottomBarVisible(false);
        initWorldEntities();

        var lobby = document.getElementById("mg5LobbyScreen");
        if (lobby) lobby.style.display = "none";
        var endOv = document.getElementById("mg5EndOverlay");
        if (endOv) endOv.style.display = "none";
        var match = document.getElementById("mg5MatchScreen");
        if (match) match.style.display = "block";

        resizeCanvas();
        syncHud();
        startTimers();
    }

    window.startMinigame5Match = function () {
        ensureDom();
        ensureRoomTicker();

        if (roomState.registeredPlayer) {
            if (roomState.phase === "active_room") {
                showToast("စောင့်ဆိုင်းပေးပါ ကစားပွဲ စတင်နေသည်");
            } else {
                showToast("နောက်ပွဲအတွက် စာရင်းသွင်းထားပြီးပါပြီ");
            }
            syncLobbyRoomUi();
            return;
        }

        var bal = getBalanceValue();
        if (bal < ENTRY_FEE) {
            showToast("လက်ကျန်ငွေ မလုံလောက်ပါ");
            return;
        }

        if (!updateBalanceOnUi(-ENTRY_FEE)) {
            showToast("လက်ကျန်ငွေ မလုံလောက်ပါ");
            return;
        }

        roomState.registeredPlayer = true;
        if (roomState.phase === "queue_room" && roomState.registeredBotsCount < 1) {
            roomState.registeredBotsCount = 1;
        }

        syncLobbyRoomUi();
        if (roomState.phase === "active_room") {
            showToast("5,000 ks နှုတ်ယူပြီး စာရင်းသွင်းလိုက်ပါပြီ! စောင့်ဆိုင်းပေးပါ ကစားပွဲ စတင်နေသည်");
        } else {
            showToast("5,000 ks နှုတ်ယူပြီး 15 မိနစ် ပွဲစာရင်းသွင်းလိုက်ပါပြီ");
        }
    };

    function resizeCanvas() {
        var canvas = document.getElementById("mg5Canvas");
        if (!canvas) return;
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
    }

    window.addEventListener("resize", function () {
        if (state.inMatch) resizeCanvas();
    });

    function getOwnerDamage(owner) {
        if (!owner) return 350;
        if (owner.powerDmgUntilMs && performance.now() < owner.powerDmgUntilMs) {
            return 900;
        }
        return 350;
    }

    function spawnBullet(owner, angle, spreadOffset) {
        var speed = 780;
        var ang = angle + (spreadOffset || 0);
        state.bullets.push({
            ownerId: owner.id,
            ownerIsPlayer: owner.isPlayer,
            x: owner.x + Math.cos(ang) * 28,
            y: owner.y + Math.sin(ang) * 28,
            vx: Math.cos(ang) * speed,
            vy: Math.sin(ang) * speed,
            angle: ang,
            dmg: getOwnerDamage(owner),
            life: 1.45
        });
    }

    window.mg5TriggerShoot = function () {
        if (!state.inMatch || state.matchOver || !state.player || !state.player.alive) return;
        var now = performance.now();
        if (now - state.lastFireMs < 170) return;
        state.lastFireMs = now;
        spawnBullet(state.player, state.player.angle, 0);
    };

    window.mg5TriggerRapid = function () {
        if (!state.inMatch || state.matchOver || !state.player || !state.player.alive) return;
        var now = performance.now();
        if (now < state.rapidCdEndMs) return;

        state.rapidCdEndMs = now + RAPID_COOLDOWN_SEC * 1000;
        var baseAngle = state.player.angle;
        state.burstQueue = [];
        for (var i = 0; i < RAPID_BURST_COUNT; i++) {
            var jitter = (Math.random() - 0.5) * 0.06;
            state.burstQueue.push({ angle: baseAngle + jitter });
        }
        state.burstIntervalTimer = 0;
        showToast("အမြန်ပစ် 100 ချက် စတင်ပြီ!");
    };

    window.mg5TriggerBoost = function () {
        if (!state.inMatch || state.matchOver || !state.player || !state.player.alive) return;
        var now = performance.now();
        state.stopped = false;
        state.player.stopped = false;

        if (state.player.unlimitedBoost) {
            state.boostActiveUntilMs = now + BOOST_DURATION_SEC * 1000;
            state.player.boostUntilMs = state.boostActiveUntilMs;
            showToast("အရှိန်တင်မောင်းနေသည် (15s)");
            return;
        }

        if (now < state.boostCdEndMs) return;
        state.boostActiveUntilMs = now + BOOST_DURATION_SEC * 1000;
        state.player.boostUntilMs = state.boostActiveUntilMs;
        state.boostCdEndMs = now + BOOST_COOLDOWN_SEC * 1000;
        showToast("အရှိန်တင် 15s စတင်ပြီ!");
    };

    window.mg5ToggleStop = function () {
        if (!state.inMatch || state.matchOver || !state.player || !state.player.alive) return;
        state.stopped = !state.stopped;
        state.player.stopped = state.stopped;
        if (state.stopped) {
            showToast("လေယာဉ် ရပ်ထားသည် (Radar တွင် ပျောက်နေမည်)");
        } else {
            showToast("ပြန်လည် မောင်းနှင်နေသည်");
        }
        syncHud();
    };

    function getAllPlanes() {
        var list = [];
        if (state.player) list.push(state.player);
        for (var i = 0; i < state.bots.length; i++) {
            list.push(state.bots[i]);
        }
        for (var r = 0; r < state.remotePlayers.length; r++) {
            list.push(state.remotePlayers[r]);
        }
        return list;
    }

    function countAlivePlanes() {
        var all = getAllPlanes();
        var alive = 0;
        for (var i = 0; i < all.length; i++) {
            if (all[i].alive) alive++;
        }
        return alive;
    }

    function handlePlaneKilled(victim, killer) {
        if (!victim || !victim.alive) return;
        victim.alive = false;
        victim.hp = 0;

        state.explosions.push({
            x: victim.x,
            y: victim.y,
            r: 14,
            maxR: 72,
            alpha: 1
        });

        var loot = (Number(victim.money) || 0) + KILL_BONUS;
        victim.money = 0;

        if (killer && killer.alive) {
            killer.money = (Number(killer.money) || 0) + loot;
            if (killer.isPlayer) {
                state.kills += 1;
                state.matchMoney = killer.money;
                showToast("သတ်ဖြတ်နိုင်သည်! +" + formatNum(loot) + " ks");
            }
        }

        if (victim.isPlayer) {
            finishMatch("သင့်လေယာဉ် ပျက်စီးသွားပါပြီ");
            return;
        }

        if (countAlivePlanes() <= 1) {
            finishMatch("ပြိုင်ဘက်များ ကုန်သွားသဖြင့် ပွဲပြီးဆုံးပါပြီ");
        }
    }

    function finishMatch(reasonText) {
        if (state.matchOver) return;
        state.matchOver = true;
        state.endReason = reasonText || "ပွဲပြီးဆုံးပါပြီ";

        if (state.secondTimerId) {
            clearInterval(state.secondTimerId);
            state.secondTimerId = null;
        }

        var finalReward = state.player && state.player.alive ? state.matchMoney : 0;
        if (!state.testMode && finalReward > 0) {
            updateBalanceOnUi(finalReward);
        }

        if (!state.testMode) {
            saveMatchHistoryEntry({
                time: new Date().toLocaleTimeString(),
                status: state.endReason,
                kills: state.kills,
                netDelta: finalReward - ENTRY_FEE
            });
        }

        syncLobbyRoomUi();

        var ov = document.getElementById("mg5EndOverlay");
        var tEl = document.getElementById("mg5EndTitle");
        var sEl = document.getElementById("mg5EndStat");
        if (tEl) tEl.textContent = state.endReason;
        if (sEl) {
            sEl.innerHTML =
                "သတ်ဖြတ်မှု: <b>" + state.kills + "</b><br>" +
                "ရရှိငွေ: <b>" + formatNum(finalReward) + " ks</b>";
        }
        if (ov) ov.style.display = "flex";
    }

    window.exitMinigame5ToLobby = function () {
        state.inMatch = false;
        state.matchOver = false;
        state.testMode = false;
        resetWheel();
        if (state.rafId) {
            cancelAnimationFrame(state.rafId);
            state.rafId = null;
        }
        if (state.secondTimerId) {
            clearInterval(state.secondTimerId);
            state.secondTimerId = null;
        }
        var m = document.getElementById("mg5MatchScreen");
        if (m) m.style.display = "none";
        showLobbyDirect();
    };

    function startTimers() {
        if (state.secondTimerId) clearInterval(state.secondTimerId);
        state.secondTimerId = setInterval(function () {
            if (!state.inMatch || state.matchOver) return;
            state.timeLeftSec -= 1;

            if (state.timeLeftSec <= state.nextTop3UpdateSec) {
                renderTop3Board();
                state.nextTop3UpdateSec -= TOP3_INTERVAL_SEC;
            }

            if (state.timeLeftSec <= 0) {
                state.timeLeftSec = 0;
                syncHud();
                finishMatch("ပွဲချိန် 45:00 ပြည့်သွားပါပြီ");
                return;
            }
            syncHud();
        }, 1000);

        if (state.rafId) cancelAnimationFrame(state.rafId);
        state.rafId = requestAnimationFrame(loopFrame);
    }

    function applyPotionEffect(plane, potion) {
        var now = performance.now();
        if (potion.type === "heal") {
            plane.hp = Math.min(plane.maxHp, plane.hp + 2000);
            if (plane.isPlayer) showToast("သွေးဆေးပုလင်း! HP +2000");
        } else if (potion.type === "super_boost") {
            plane.unlimitedBoost = true;
            plane.boostUntilMs = now + BOOST_DURATION_SEC * 1000;
            if (plane.isPlayer) {
                state.boostActiveUntilMs = plane.boostUntilMs;
                showToast("ရှားပါး အနီဆေးပုလင်း! အရှိန်တင် cooldown မလိုတော့ပါ");
            }
        } else if (potion.type === "shield") {
            plane.shieldUntilMs = now + 10000;
            if (plane.isPlayer) showToast("ကာကွယ်ဆေးပုလင်း! 10s ရွှေကာကွယ်ဝိုင်းရပြီ");
        } else if (potion.type === "power_dmg") {
            plane.powerDmgUntilMs = now + 60000;
            if (plane.isPlayer) showToast("ဒိုင်းမစ်တိုးဆေးပုလင်း! 1m တစ်ချက် HP 900 လျော့မယ်");
        } else if (potion.type === "cloak") {
            plane.cloakUntilMs = now + 40000;
            if (plane.isPlayer) showToast("ကိုယ်ပျောက်ဆေးပုလင်း! 40s ကိုယ်ပျောက်နေမယ်");
        }
    }

    function updatePotions(dt, allPlanes) {
        state.potionSpawnTimer += dt;
        if (state.potionSpawnTimer >= 8 && state.potions.length < 22) {
            state.potionSpawnTimer = 0;
            spawnRandomPotion(null);
        }

        for (var i = state.potions.length - 1; i >= 0; i--) {
            var pot = state.potions[i];
            var taken = false;
            for (var pIdx = 0; pIdx < allPlanes.length; pIdx++) {
                var pl = allPlanes[pIdx];
                if (!pl.alive) continue;
                if (Math.hypot(pl.x - pot.x, pl.y - pot.y) < pot.r + 22) {
                    applyPotionEffect(pl, pot);
                    taken = true;
                    break;
                }
            }
            if (taken) state.potions.splice(i, 1);
        }
    }

    function pushCircleOutOfBox(plane, radius, minX, maxX, minY, maxY) {
        var nearX = Math.max(minX, Math.min(plane.x, maxX));
        var nearY = Math.max(minY, Math.min(plane.y, maxY));
        var dx = plane.x - nearX;
        var dy = plane.y - nearY;
        var distSq = dx * dx + dy * dy;
        if (distSq < radius * radius) {
            var dist = Math.sqrt(distSq);
            if (dist > 0.0001) {
                var ov = radius - dist;
                plane.x += (dx / dist) * ov;
                plane.y += (dy / dist) * ov;
            } else {
                plane.x += radius;
            }
            return true;
        }
        return false;
    }

    function resolveSolidObstaclesForPlane(plane, radius, isPlayer) {
        var collided = false;

        for (var i = 0; i < state.obstacles.length; i++) {
            var ob = state.obstacles[i];
            if (ob.kind === "wood") {
                if (pushCircleOutOfBox(plane, radius, ob.x - ob.w / 2, ob.x + ob.w / 2, ob.y - ob.h / 2, ob.y + ob.h / 2)) {
                    collided = true;
                }
            } else {
                var cdx = plane.x - ob.x;
                var cdy = plane.y - ob.y;
                var cdist = Math.hypot(cdx, cdy);
                var minDist = radius + ob.r;
                if (cdist < minDist) {
                    if (cdist > 0.0001) {
                        var cov = minDist - cdist;
                        plane.x += (cdx / cdist) * cov;
                        plane.y += (cdy / cdist) * cov;
                    } else {
                        plane.x += minDist;
                    }
                    collided = true;
                }
            }
        }

        for (var s = 0; s < state.shelters.length; s++) {
            var sh = state.shelters[s];
            var segs = getShelterWallSegments(sh);
            for (var g = 0; g < segs.length; g++) {
                var seg = segs[g];
                var segMinX = Math.min(seg.x1, seg.x2) - seg.t / 2;
                var segMaxX = Math.max(seg.x1, seg.x2) + seg.t / 2;
                var segMinY = Math.min(seg.y1, seg.y2) - seg.t / 2;
                var segMaxY = Math.max(seg.y1, seg.y2) + seg.t / 2;
                if (pushCircleOutOfBox(plane, radius, segMinX, segMaxX, segMinY, segMaxY)) {
                    collided = true;
                }
            }
        }

        if (collided && isPlayer) {
            var now = performance.now();
            if (now - state.lastBumpToastMs > 1200) {
                state.lastBumpToastMs = now;
                showToast("နံရံ/အဝိုင်းနှင့် တိုက်မိသည်! ဖျက်မောင်းမရပါ");
            }
        }
        return collided;
    }

    function isPlaneInsideShelter(plane) {
        if (!plane) return false;
        for (var s = 0; s < state.shelters.length; s++) {
            var sh = state.shelters[s];
            if (
                plane.x > sh.x - sh.w / 2 + 8 &&
                plane.x < sh.x + sh.w / 2 - 8 &&
                plane.y > sh.y - sh.h / 2 + 8 &&
                plane.y < sh.y + sh.h / 2 - 8
            ) {
                return true;
            }
        }
        return false;
    }

    function updatePlayer(dt) {
        var p = state.player;
        if (!p || !p.alive) return;

        if (state.burstQueue.length > 0) {
            state.burstIntervalTimer -= dt;
            while (state.burstQueue.length > 0 && state.burstIntervalTimer <= 0) {
                var shot = state.burstQueue.shift();
                spawnBullet(p, p.angle, shot.angle - p.angle);
                state.burstIntervalTimer += 0.022;
            }
        }

        var turnRate = 3.25;
        var steer = state.wheel.active ? state.wheel.steerNorm : 0;
        if (state.keyInput.tiltLeft) steer -= 1;
        if (state.keyInput.tiltRight) steer += 1;
        steer = Math.max(-1, Math.min(1, steer));

        p.angle += steer * turnRate * dt;

        if (state.stopped) return;

        var now = performance.now();
        var isBoosting = now < (p.boostUntilMs || 0);
        var throttle = state.wheel.active ? state.wheel.throttleNorm : 0;
        if (state.keyInput.aimUp) throttle += 0.8;
        if (state.keyInput.aimDown) throttle -= 0.7;
        throttle = Math.max(-1, Math.min(1, throttle));

        var spd = p.speed + throttle * 95;
        if (isBoosting) spd += 185;
        spd = Math.max(150, Math.min(540, spd));

        p.x += Math.cos(p.angle) * spd * dt;
        p.y += Math.sin(p.angle) * spd * dt;

        resolveSolidObstaclesForPlane(p, 18, true);

        if (p.x < 45) p.x = 45;
        if (p.x > WORLD_W - 45) p.x = WORLD_W - 45;
        if (p.y < 45) p.y = 45;
        if (p.y > WORLD_H - 45) p.y = WORLD_H - 45;
    }

    function updateBots(dt) {
        var all = getAllPlanes();
        var now = performance.now();
        for (var i = 0; i < state.bots.length; i++) {
            var b = state.bots[i];
            if (!b.alive) continue;

            b.aiDirTimer -= dt;
            if (b.aiDirTimer <= 0) {
                b.aiDirTimer = 0.6 + Math.random() * 1.4;
                b.aiTurn = (Math.random() - 0.5) * 2.4;
            }

            if (b.x < 240 || b.x > WORLD_W - 240 || b.y < 240 || b.y > WORLD_H - 240) {
                var toCenter = Math.atan2(WORLD_H * 0.5 - b.y, WORLD_W * 0.5 - b.x);
                b.angle = toCenter;
            } else {
                b.angle += b.aiTurn * dt;
            }

            var spd = b.speed + (now < (b.boostUntilMs || 0) ? 140 : 0);
            b.x += Math.cos(b.angle) * spd * dt;
            b.y += Math.sin(b.angle) * spd * dt;

            if (resolveSolidObstaclesForPlane(b, 17, false)) {
                b.angle += 0.9;
            }

            b.aiShootTimer -= dt;
            if (b.aiShootTimer <= 0) {
                b.aiShootTimer = 1.2 + Math.random() * 1.8;
                for (var j = 0; j < all.length; j++) {
                    var target = all[j];
                    if (!target.alive || target.id === b.id) continue;
                    if (now < (target.cloakUntilMs || 0)) continue;
                    if (isPlaneInsideShelter(target) && !isPlaneInsideShelter(b)) continue;
                    var dx = target.x - b.x;
                    var dy = target.y - b.y;
                    var dist = Math.hypot(dx, dy);
                    if (dist < 480) {
                        var aimAng = Math.atan2(dy, dx);
                        b.angle = aimAng;
                        spawnBullet(b, aimAng, 0);
                        break;
                    }
                }
            }
        }
    }

    function findPlaneById(id) {
        if (state.player && state.player.id === id) return state.player;
        for (var i = 0; i < state.bots.length; i++) {
            if (state.bots[i].id === id) return state.bots[i];
        }
        for (var r = 0; r < state.remotePlayers.length; r++) {
            if (state.remotePlayers[r].id === id) return state.remotePlayers[r];
        }
        return null;
    }

    function pointHitsObstacle(x, y) {
        for (var i = 0; i < state.obstacles.length; i++) {
            var ob = state.obstacles[i];
            if (ob.kind === "wood") {
                if (
                    x >= ob.x - ob.w / 2 &&
                    x <= ob.x + ob.w / 2 &&
                    y >= ob.y - ob.h / 2 &&
                    y <= ob.y + ob.h / 2
                ) return true;
            } else {
                if (Math.hypot(x - ob.x, y - ob.y) <= ob.r) return true;
            }
        }

        for (var s = 0; s < state.shelters.length; s++) {
            var sh = state.shelters[s];
            var segs = getShelterWallSegments(sh);
            for (var g = 0; g < segs.length; g++) {
                var seg = segs[g];
                if (
                    x >= Math.min(seg.x1, seg.x2) - seg.t / 2 &&
                    x <= Math.max(seg.x1, seg.x2) + seg.t / 2 &&
                    y >= Math.min(seg.y1, seg.y2) - seg.t / 2 &&
                    y <= Math.max(seg.y1, seg.y2) + seg.t / 2
                ) return true;
            }
        }

        return false;
    }

    function updateProjectiles(dt) {
        var all = getAllPlanes();
        var now = performance.now();

        for (var i = state.bullets.length - 1; i >= 0; i--) {
            var bl = state.bullets[i];
            bl.x += bl.vx * dt;
            bl.y += bl.vy * dt;
            bl.life -= dt;

            if (pointHitsObstacle(bl.x, bl.y)) {
                state.bullets.splice(i, 1);
                continue;
            }

            var hit = false;
            for (var pIdx = 0; pIdx < all.length; pIdx++) {
                var pl = all[pIdx];
                if (!pl.alive || pl.id === bl.ownerId) continue;
                if (Math.hypot(pl.x - bl.x, pl.y - bl.y) < 23) {
                    var attacker = findPlaneById(bl.ownerId);
                    var shielded = now < (pl.shieldUntilMs || 0);
                    if (!shielded) {
                        pl.hp -= bl.dmg;
                        if (attacker && attacker.isPlayer) {
                            attacker.hp = Math.min(attacker.maxHp, attacker.hp + HIT_HEAL);
                        }
                        if (pl.hp <= 0) {
                            handlePlaneKilled(pl, attacker);
                        }
                    }
                    hit = true;
                    break;
                }
            }

            if (hit || bl.life <= 0) {
                state.bullets.splice(i, 1);
            }
        }

        for (var eIdx = state.explosions.length - 1; eIdx >= 0; eIdx--) {
            var ex = state.explosions[eIdx];
            ex.r += 220 * dt;
            ex.alpha -= 2.2 * dt;
            if (ex.alpha <= 0) {
                state.explosions.splice(eIdx, 1);
            }
        }
    }

    function drawPlane(ctx, plane, camX, camY) {
        var now = performance.now();
        var isCloaked = now < (plane.cloakUntilMs || 0);
        if (isCloaked) return;

        if (!plane.isPlayer && isPlaneInsideShelter(plane) && !isPlaneInsideShelter(state.player)) {
            return;
        }

        var sx = plane.x - camX;
        var sy = plane.y - camY;
        var pal = plane.palette || PLANE_PALETTE[0];

        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(plane.angle);
        if (pal.hueShift) {
            ctx.filter = "hue-rotate(" + pal.hueShift + "deg)";
        }

        ctx.fillStyle = "rgba(2, 6, 23, 0.35)";
        ctx.beginPath();
        ctx.ellipse(-2, 4, 22, 7, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = pal.wing;
        ctx.strokeStyle = pal.trim;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(6, -3);
        ctx.lineTo(-10, -21);
        ctx.lineTo(-17, -20);
        ctx.lineTo(-12, -3);
        ctx.lineTo(-12, 3);
        ctx.lineTo(-17, 20);
        ctx.lineTo(-10, 21);
        ctx.lineTo(6, 3);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = pal.body;
        ctx.beginPath();
        ctx.moveTo(-16, -2);
        ctx.lineTo(-24, -11);
        ctx.lineTo(-27, -10);
        ctx.lineTo(-21, 0);
        ctx.lineTo(-27, 10);
        ctx.lineTo(-24, 11);
        ctx.lineTo(-16, 2);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = pal.body;
        ctx.beginPath();
        ctx.moveTo(25, 0);
        ctx.quadraticCurveTo(10, -6.5, -22, -5.5);
        ctx.lineTo(-25, 0);
        ctx.lineTo(-22, 5.5);
        ctx.quadraticCurveTo(10, 6.5, 25, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "#fde047";
        ctx.beginPath();
        ctx.ellipse(6, 0, 7.5, 3.2, 0, 0, Math.PI * 2);
        ctx.fill();

        if (now < (plane.shieldUntilMs || 0)) {
            ctx.strokeStyle = "#facc15";
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.arc(0, 0, 31, 0, Math.PI * 2);
            ctx.stroke();
        }

        ctx.restore();

        var bw = 38;
        var bh = 4.5;
        var ratio = Math.max(0, Math.min(1, plane.hp / plane.maxHp));
        ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
        ctx.fillRect(sx - bw / 2, sy - 28, bw, bh);
        ctx.fillStyle = pal.hp;
        ctx.fillRect(sx - bw / 2, sy - 28, bw * ratio, bh);
    }

    function drawMapPropsAndPotions(ctx, camX, camY, w, h) {
        for (var i = 0; i < state.obstacles.length; i++) {
            var ob = state.obstacles[i];
            if (ob.kind === "wood") {
                var rx = ob.x - ob.w / 2 - camX;
                var ry = ob.y - ob.h / 2 - camY;
                if (rx + ob.w < -40 || rx > w + 40 || ry + ob.h < -40 || ry > h + 40) continue;
                ctx.fillStyle = "#78350f";
                ctx.strokeStyle = "#f59e0b";
                ctx.lineWidth = 2.5;
                ctx.fillRect(rx, ry, ob.w, ob.h);
                ctx.strokeRect(rx, ry, ob.w, ob.h);
            } else {
                var cx = ob.x - camX;
                var cy = ob.y - camY;
                if (cx + ob.r < -40 || cx - ob.r > w + 40 || cy + ob.r < -40 || cy - ob.r > h + 40) continue;
                ctx.fillStyle = "#475569";
                ctx.strokeStyle = "#cbd5e1";
                ctx.lineWidth = 2.5;
                ctx.beginPath();
                ctx.arc(cx, cy, ob.r, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();
            }
        }

        for (var p = 0; p < state.potions.length; p++) {
            var pot = state.potions[p];
            var px = pot.x - camX;
            var py = pot.y - camY;
            if (px < -40 || px > w + 40 || py < -40 || py > h + 40) continue;
            ctx.fillStyle = pot.color;
            ctx.strokeStyle = pot.border;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(px, py, pot.r * 0.72, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
        }
    }

    function drawSheltersOverlay(ctx, camX, camY, w, h) {
        for (var s = 0; s < state.shelters.length; s++) {
            var sh = state.shelters[s];
            var sx = sh.x - sh.w / 2 - camX;
            var sy = sh.y - sh.h / 2 - camY;
            if (sx + sh.w < -60 || sx > w + 60 || sy + sh.h < -60 || sy > h + 60) continue;

            var thisInside =
                state.player &&
                state.player.x > sh.x - sh.w / 2 + 8 &&
                state.player.x < sh.x + sh.w / 2 - 8 &&
                state.player.y > sh.y - sh.h / 2 + 8 &&
                state.player.y < sh.y + sh.h / 2 - 8;

            ctx.fillStyle = thisInside ? "rgba(15, 23, 42, 0.35)" : "rgba(30, 41, 59, 0.94)";
            ctx.fillRect(sx, sy, sh.w, sh.h);

            var segs = getShelterWallSegments(sh);
            ctx.strokeStyle = "#38bdf8";
            ctx.lineWidth = sh.wallThick || 12;
            ctx.lineCap = "butt";
            for (var g = 0; g < segs.length; g++) {
                var seg = segs[g];
                ctx.beginPath();
                ctx.moveTo(seg.x1 - camX, seg.y1 - camY);
                ctx.lineTo(seg.x2 - camX, seg.y2 - camY);
                ctx.stroke();
            }

            ctx.strokeStyle = "#4ade80";
            ctx.lineWidth = 2;
            ctx.setLineDash([5, 4]);
            ctx.strokeRect(sx + 4, sy + 4, sh.w - 8, sh.h - 8);
            ctx.setLineDash([]);

            ctx.fillStyle = "#e0f2fe";
            ctx.font = "bold 11px sans-serif";
            ctx.fillText(thisInside ? "အိမ်အုံဆံ (အတွင်း)" : "အိမ်အုံဆံ (ဝင်ပေါက်ပါ)", sx + 10, sy + 18);
        }
    }

    function renderRadar() {
        var rCanvas = document.getElementById("mg5RadarCanvas");
        if (!rCanvas || !state.player) return;
        var rCtx = rCanvas.getContext("2d");
        var rw = rCanvas.width;
        var rh = rCanvas.height;
        rCtx.clearRect(0, 0, rw, rh);

        rCtx.fillStyle = "rgba(15, 23, 42, 0.92)";
        rCtx.fillRect(0, 0, rw, rh);

        var others = state.bots.concat(state.remotePlayers);
        for (var i = 0; i < others.length; i++) {
            var b = others[i];
            if (!b.alive) continue;
            if (isPlaneInsideShelter(b) && !isPlaneInsideShelter(state.player)) continue;
            var bx = (b.x / WORLD_W) * rw;
            var by = (b.y / WORLD_H) * rh;
            rCtx.fillStyle = b.isRemote ? "#facc15" : "#ef4444";
            rCtx.beginPath();
            rCtx.arc(bx, by, 2.3, 0, Math.PI * 2);
            rCtx.fill();
        }

        if (state.player.alive && !state.stopped) {
            var px = (state.player.x / WORLD_W) * rw;
            var py = (state.player.y / WORLD_H) * rh;
            rCtx.fillStyle = "#38bdf8";
            rCtx.beginPath();
            rCtx.arc(px, py, 3.6, 0, Math.PI * 2);
            rCtx.fill();
        }
    }

    function renderCanvas() {
        var canvas = document.getElementById("mg5Canvas");
        if (!canvas || !state.player) return;
        var ctx = canvas.getContext("2d");
        var w = canvas.width;
        var h = canvas.height;

        var camX = state.player.x - w / 2;
        var camY = state.player.y - h / 2;
        camX = Math.max(0, Math.min(WORLD_W - w, camX));
        camY = Math.max(0, Math.min(WORLD_H - h, camY));

        ctx.fillStyle = "#0b192c";
        ctx.fillRect(0, 0, w, h);

        ctx.strokeStyle = "rgba(56, 189, 248, 0.12)";
        ctx.lineWidth = 1;
        var step = 150;
        var startX = Math.floor(camX / step) * step;
        var startY = Math.floor(camY / step) * step;
        for (var gx = startX; gx <= camX + w; gx += step) {
            ctx.beginPath();
            ctx.moveTo(gx - camX, 0);
            ctx.lineTo(gx - camX, h);
            ctx.stroke();
        }
        for (var gy = startY; gy <= camY + h; gy += step) {
            ctx.beginPath();
            ctx.moveTo(0, gy - camY);
            ctx.lineTo(w, gy - camY);
            ctx.stroke();
        }

        for (var c = 0; c < state.clouds.length; c++) {
            var cl = state.clouds[c];
            ctx.fillStyle = "rgba(226, 232, 240," + cl.alpha + ")";
            ctx.beginPath();
            ctx.arc(cl.x - camX, cl.y - camY, cl.r, 0, Math.PI * 2);
            ctx.fill();
        }

        drawMapPropsAndPotions(ctx, camX, camY, w, h);

        ctx.strokeStyle = "#ef4444";
        ctx.lineWidth = 3;
        ctx.strokeRect(-camX, -camY, WORLD_W, WORLD_H);

        var others = state.bots.concat(state.remotePlayers);
        for (var i = 0; i < others.length; i++) {
            if (others[i].alive) drawPlane(ctx, others[i], camX, camY);
        }
        if (state.player.alive) {
            drawPlane(ctx, state.player, camX, camY);
        }

        drawSheltersOverlay(ctx, camX, camY, w, h);

        for (var b = 0; b < state.bullets.length; b++) {
            var bl = state.bullets[b];
            var bx = bl.x - camX;
            var by = bl.y - camY;
            var ang = bl.angle || Math.atan2(bl.vy, bl.vx);
            ctx.save();
            ctx.translate(bx, by);
            ctx.rotate(ang);
            ctx.strokeStyle = bl.ownerIsPlayer ? "#fde047" : "#fb923c";
            ctx.lineWidth = 3.2;
            ctx.lineCap = "round";
            ctx.beginPath();
            ctx.moveTo(-11, 0);
            ctx.lineTo(6, 0);
            ctx.stroke();

            ctx.fillStyle = "#ffffff";
            ctx.beginPath();
            ctx.ellipse(5.5, 0, 3.2, 1.5, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }

        for (var exIdx = 0; exIdx < state.explosions.length; exIdx++) {
            var ex = state.explosions[exIdx];
            ctx.strokeStyle = "rgba(250, 204, 21," + Math.max(0, ex.alpha) + ")";
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.arc(ex.x - camX, ex.y - camY, ex.r, 0, Math.PI * 2);
            ctx.stroke();
        }

        renderRadar();
    }

    function syncHud() {
        var now = performance.now();
        var hpCur = state.player ? Math.max(0, Math.ceil(state.player.hp)) : 0;
        var hpPct = Math.max(0, Math.min(100, (hpCur / START_HP) * 100));

        var hpVal = document.getElementById("mg5HpVal");
        var hpFill = document.getElementById("mg5HpFill");
        if (hpVal) hpVal.textContent = hpCur + " / " + START_HP;
        if (hpFill) hpFill.style.width = hpPct + "%";

        var tVal = document.getElementById("mg5TimerVal");
        if (tVal) tVal.textContent = formatClockMMSS(state.timeLeftSec);

        var totalInMatch = 1 + state.bots.length + state.remotePlayers.length;
        var aVal = document.getElementById("mg5AliveVal");
        if (aVal) aVal.textContent = "ကျန်: " + countAlivePlanes() + " / " + totalInMatch;

        var mVal = document.getElementById("mg5MatchMoneyVal");
        if (mVal) mVal.textContent = "ငွေ: " + formatNum(state.matchMoney);

        var kVal = document.getElementById("mg5KillsVal");
        if (kVal) kVal.textContent = "သတ်: " + state.kills;

        var rapidBtn = document.getElementById("mg5RapidBtn");
        if (rapidBtn) {
            var rRem = Math.ceil((state.rapidCdEndMs - now) / 1000);
            if (rRem > 0) {
                rapidBtn.classList.add("cooling");
                rapidBtn.innerHTML = "အမြန်<br>" + formatClockMMSS(rRem);
            } else {
                rapidBtn.classList.remove("cooling");
                rapidBtn.innerHTML = "အမြန်<br>ပစ်";
            }
        }

        var boostBtn = document.getElementById("mg5BoostBtn");
        if (boostBtn) {
            var activeRem = Math.ceil((((state.player && state.player.boostUntilMs) || 0) - now) / 1000);
            var cdRem = Math.ceil((state.boostCdEndMs - now) / 1000);
            if (activeRem > 0) {
                boostBtn.classList.add("active");
                boostBtn.classList.remove("cooling");
                boostBtn.innerHTML = "တင်နေ<br>" + Math.ceil(activeRem) + "s";
            } else if (!(state.player && state.player.unlimitedBoost) && cdRem > 0) {
                boostBtn.classList.remove("active");
                boostBtn.classList.add("cooling");
                boostBtn.innerHTML = "စောင့်<br>" + formatClockMMSS(cdRem);
            } else {
                boostBtn.classList.remove("active");
                boostBtn.classList.remove("cooling");
                boostBtn.innerHTML = "အရှိန်<br>တင်ရန်";
            }
        }

        var stopBtn = document.getElementById("mg5StopBtn");
        if (stopBtn) {
            if (state.stopped) {
                stopBtn.classList.add("active");
                stopBtn.textContent = "ရပ်ထား";
            } else {
                stopBtn.classList.remove("active");
                stopBtn.textContent = "ရပ်ရန်";
            }
        }
    }

    function loopFrame(nowMs) {
        if (!state.inMatch) return;
        var dt = Math.min(0.05, Math.max(0.001, (nowMs - state.lastFrameMs) / 1000));
        state.lastFrameMs = nowMs;

        if (!state.matchOver) {
            updatePlayer(dt);
            updateBots(dt);
            updatePotions(dt, getAllPlanes());
            updateProjectiles(dt);
            syncHud();
        }
        renderCanvas();
        state.rafId = requestAnimationFrame(loopFrame);
    }

    setInterval(function () {
        if (state.lobbyOpen || state.inMatch) {
            setHostBottomBarVisible(false);
        }
    }, 400);

    function findTargetCard(el) {
        var targetPhrase = TARGET_CARD_NAME.replace(/\s+/g, "");
        var cur = el;
        var steps = 0;
        while (cur && cur !== document.body && steps < 9) {
            var txt = (cur.textContent || "").replace(/\s+/g, "").trim();
            if (txt && txt.indexOf(targetPhrase) !== -1 && txt.length <= targetPhrase.length + 14) {
                return cur;
            }
            cur = cur.parentElement;
            steps++;
        }
        return null;
    }

    function handleCardTrigger(ev) {
        var target = ev && ev.target;
        if (!target) return;
        if (target.closest && (
            target.closest("#mg5Loader") ||
            target.closest("#mg5LobbyScreen") ||
            target.closest("#mg5MatchScreen") ||
            target.closest("#mg5HistoryModal")
        )) return;

        var card = findTargetCard(target);
        if (card) {
            if (ev.preventDefault) ev.preventDefault();
            if (ev.stopImmediatePropagation) ev.stopImmediatePropagation();
            if (ev.stopPropagation) ev.stopPropagation();
            window.openMinigame5Lobby();
        }
    }

    function bindLobbyCard() {
        if (!document.body || document.body.getAttribute("data-yd245-mg5-bound")) return;
        document.body.setAttribute("data-yd245-mg5-bound", "1");

        document.addEventListener("click", handleCardTrigger, true);
        document.addEventListener("pointerup", handleCardTrigger, true);
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", bindLobbyCard);
    }
    bindLobbyCard();
})();
