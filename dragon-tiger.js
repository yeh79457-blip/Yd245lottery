(function () {
    var LOADING_STEP_MS = 35;
    var BET_SECONDS = 14;
    var COMMISSION_RATE = 0.03; // ကော်မရှင်ကြေး 3%
    var DEALER_IMG_CANDIDATES = [
        "dee.png/dee.png",
        "./dee.png/dee.png",
        "dee.png",
        "./dee.png",
        "dee.PNG/dee.PNG",
        "dee.PNG"
    ];

    var CHIPS = [100, 200, 300, 400, 500, 1000, 2000, 3000, 5000, 10000];

    var loadTimer = null;
    var roundTimer = null;
    var botTimer = null;
    var nextRoundTimer = null;
    var roundCycleId = 0;
    var isLoading = false;
    var isGameOpen = false;
    var isLockedOrDealing = false;

    var timeLeft = BET_SECONDS;
    var selectedChip = 200;
    var lastWinAmount = 0;
    var roundBets = {}; // { betKey: amount }
    var botBets = {};  // { betKey: amount }
    var lastRoundBets = null;
    var roadmap = ["D", "T", "T", "D", "D", "D", "T", "T", "D", "T"]; // နောက်ဆုံး 10 ပွဲ

    var SUITS = ["♠", "♥", "♦", "♣"];
    var RANKS = [
        { label: "A", val: 1 },
        { label: "2", val: 2 },
        { label: "3", val: 3 },
        { label: "4", val: 4 },
        { label: "5", val: 5 },
        { label: "6", val: 6 },
        { label: "7", val: 7 },
        { label: "8", val: 8 },
        { label: "9", val: 9 },
        { label: "10", val: 10 },
        { label: "J", val: 11 },
        { label: "Q", val: 12 },
        { label: "K", val: 13 }
    ];

    var BET_KEYS = [
        "dragon", "tiger", "tie",
        "d_black", "d_red", "t_black", "t_red",
        "sum_2_26", "sum_3_6", "sum_7_11",
        "sum_12_16", "sum_17_21", "sum_22_25"
    ];

    var BET_SPOTS = {
        dragon: { label: "DRAGON", mult: 2 },
        tiger: { label: "TIGER", mult: 2 },
        tie: { label: "TIE", mult: 9 },
        d_black: { label: "နဂါး ♠♣", mult: 1.8 },
        d_red: { label: "နဂါး ♥♦", mult: 1.8 },
        t_black: { label: "ကျား ♠♣", mult: 1.8 },
        t_red: { label: "ကျား ♥♦", mult: 1.8 },
        sum_2_26: { label: "2,26", mult: 79 },
        sum_3_6: { label: "3-6", mult: 11 },
        sum_7_11: { label: "7-11", mult: 3.8 },
        sum_12_16: { label: "12-16", mult: 2.6 },
        sum_17_21: { label: "17-21", mult: 3.8 },
        sum_22_25: { label: "22-25", mult: 11 }
    };

    function clearAllRoundTimers() {
        roundCycleId += 1;
        clearInterval(roundTimer);
        clearInterval(botTimer);
        clearTimeout(nextRoundTimer);
        roundTimer = null;
        botTimer = null;
        nextRoundTimer = null;
    }

    function getBalance() {
        if (typeof window.currentUserUnit === "number" && !isNaN(window.currentUserUnit)) {
            return Number(window.currentUserUnit);
        }
        var el = document.getElementById("userUnit");
        if (el && el.textContent) {
            var n = parseFloat(String(el.textContent).replace(/[^0-9.-]/g, ""));
            if (!isNaN(n)) return n;
        }
        return 0;
    }

    function setBalance(val) {
        var clean = Math.max(0, Number(Number(val || 0).toFixed(2)));
        window.currentUserUnit = clean;
        if (typeof window.saveUserData === "function") {
            try { window.saveUserData(); } catch (e) {}
        }
        if (typeof window.updateUnitsDisplay === "function") {
            try { window.updateUnitsDisplay(); } catch (e) {}
        }
        var fmt = "K" + clean.toLocaleString("en-US", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        });
        ["userUnit", "wingoBalance", "likegoBalance", "meModalUnit"].forEach(function (id) {
            var el = document.getElementById(id);
            if (el) el.textContent = fmt;
        });
        var dtBal = document.getElementById("dtKsBal");
        if (dtBal) dtBal.textContent = "Ks" + fmtNum(clean);
    }

    function fmtNum(n) {
        var num = Number(n || 0);
        return Math.abs(num % 1) > 0
            ? num.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
            : Math.round(num).toLocaleString("en-US");
    }

    function fmtShort(amt) {
        var n = Number(amt || 0);
        if (n >= 1000) {
            var k = n / 1000;
            return (Number.isInteger(k) ? k : k.toFixed(1)) + "K";
        }
        return String(Math.round(n));
    }

    function getTotalBet() {
        var sum = 0;
        Object.keys(roundBets).forEach(function (k) {
            sum += Number(roundBets[k] || 0);
        });
        return sum;
    }

    function updateHud() {
        var balEl = document.getElementById("dtKsBal");
        var betEl = document.getElementById("dtKsBet");
        var winEl = document.getElementById("dtWinAmountText");
        var timerEl = document.getElementById("dtTimerCircle");

        if (balEl) balEl.textContent = "Ks" + fmtNum(getBalance());
        if (betEl) betEl.textContent = "Ks" + fmtNum(getTotalBet());
        if (winEl) winEl.textContent = "Ks" + fmtNum(lastWinAmount);
        if (timerEl) timerEl.textContent = String(Math.max(0, timeLeft));

        BET_KEYS.forEach(function (key) {
            var badge = document.getElementById("dtBadge-" + key);
            var myTag = document.getElementById("dtMy-" + key);
            var userAmt = Number(roundBets[key] || 0);
            var botAmt = Number(botBets[key] || 0);
            var combinedAmt = userAmt + botAmt;

            if (badge) {
                if (combinedAmt > 0) {
                    badge.style.display = "inline-block";
                    badge.className = userAmt > 0 ? "dt-bet-pill user-pill" : "dt-bet-pill bot-pill";
                    badge.textContent = fmtShort(combinedAmt);
                } else {
                    badge.style.display = "none";
                    badge.textContent = "";
                }
            }

            if (myTag) {
                if (userAmt > 0) {
                    myTag.style.display = "inline-block";
                    myTag.textContent = "👤 " + fmtShort(userAmt);
                } else {
                    myTag.style.display = "none";
                    myTag.textContent = "";
                }
            }
        });
    }

    function loadDealerImageWithFallback() {
        var img = document.getElementById("dtDealerImg");
        var fb = document.getElementById("dtDealerFallback");
        if (!img) return;
        var idx = 0;
        img.style.display = "block";
        if (fb) fb.style.display = "none";

        function tryNext() {
            if (idx >= DEALER_IMG_CANDIDATES.length) {
                img.style.display = "none";
                if (fb) fb.style.display = "flex";
                return;
            }
            var src = DEALER_IMG_CANDIDATES[idx++];
            img.src = src;
        }

        img.onerror = tryNext;
        img.onload = function () {
            img.style.display = "block";
            if (fb) fb.style.display = "none";
        };
        tryNext();
    }

    function clearSpotLights() {
        var scr = document.getElementById("dtTableScreen");
        if (!scr) return;
        scr.querySelectorAll("[data-bet]").forEach(function (cell) {
            cell.classList.remove("dt-spot-win", "dt-spot-dim");
        });
    }

    function applySpotLights(winKeys) {
        var scr = document.getElementById("dtTableScreen");
        if (!scr) return;
        scr.querySelectorAll("[data-bet]").forEach(function (cell) {
            var k = cell.getAttribute("data-bet");
            var isWin = winKeys.indexOf(k) !== -1;
            cell.classList.toggle("dt-spot-win", isWin);
            cell.classList.toggle("dt-spot-dim", !isWin);
        });
    }

    function renderRoadmap10() {
        var strip = document.getElementById("dtRoadStrip");
        if (!strip) return;
        var last10 = roadmap.slice(-10);
        var items = last10.map(function (ch) {
            var cls = ch === "D" ? "d" : ch === "T" ? "t" : "e";
            return '<span class="dt-road-dot ' + cls + '">' + ch + '</span>';
        }).join("");
        strip.innerHTML = items + '<span class="dt-road-arrow">➔</span>';
    }

    function resetCards() {
        ["dtDragonCard", "dtTigerCard"].forEach(function (id) {
            var el = document.getElementById(id);
            if (!el) return;
            el.className = "dt-card-face red-back";
            el.innerHTML = '<div class="dt-card-pattern"></div>';
        });
    }

    function drawCard() {
        var r = RANKS[Math.floor(Math.random() * RANKS.length)];
        var s = SUITS[Math.floor(Math.random() * SUITS.length)];
        return {
            label: r.label,
            val: r.val,
            suit: s,
            isRed: s === "♥" || s === "♦"
        };
    }

    function revealCard(elId, card) {
        var el = document.getElementById(elId);
        if (!el) return;
        el.className = "dt-card-face up" + (card.isRed ? " red" : "");
        el.innerHTML =
            '<div class="dt-c-top">' + card.label + '<span>' + card.suit + '</span></div>' +
            '<div class="dt-c-mid">' + card.suit + '</div>';
    }

    function setToast(msg, durationMs) {
        var t = document.getElementById("dtToastMsg");
        if (!t) return;
        t.textContent = msg;
        t.style.display = "block";
        clearTimeout(setToast._timer);
        setToast._timer = setTimeout(function () {
            t.style.display = "none";
        }, durationMs || 1800);
    }

    function syncChipButtons() {
        var scr = document.getElementById("dtTableScreen");
        if (!scr) return;
        scr.querySelectorAll(".dt-chip-pill").forEach(function (btn) {
            var val = Number(btn.getAttribute("data-chip"));
            btn.classList.toggle("active", val === selectedChip);
        });
        var mainChip = document.getElementById("dtMainChipBtn");
        if (mainChip) {
            mainChip.textContent = selectedChip >= 1000 ? (selectedChip / 1000) + "K" : String(selectedChip);
        }
    }

    function placeBetOnKey(key, amount) {
        if (isLockedOrDealing) {
            setToast("ဖဲချနေချိန် လောင်းကြေးထည့်မရပါ");
            return false;
        }
        if (timeLeft <= 0) {
            setToast("လောင်းချိန်ကုန်ပါပြီ");
            return false;
        }
        var addAmt = Number(amount || selectedChip || 200);
        if (addAmt < 100) {
            setToast("အနည်းဆုံး Min: Ks100 ဖြစ်ပါသည်");
            return false;
        }
        var currentSpotAmt = Number(roundBets[key] || 0);
        if (currentSpotAmt + addAmt > 10000) {
            setToast("တစ်ကွက်လျှင် အများဆုံး Max: Ks10K ထိသာ");
            return false;
        }
        var bal = getBalance();
        if (bal < addAmt) {
            setToast("လက်ကျန်ငွေ မလုံလောက်ပါ");
            return false;
        }
        setBalance(bal - addAmt);
        roundBets[key] = currentSpotAmt + addAmt;
        updateHud();
        return true;
    }

    function repeatLastBets() {
        if (isLockedOrDealing) return;
        if (!lastRoundBets || !Object.keys(lastRoundBets).length) {
            setToast("ယခင်ပွဲ လောင်းကြေးမှတ်တမ်း မရှိပါ");
            return;
        }
        var keys = Object.keys(lastRoundBets);
        for (var i = 0; i < keys.length; i++) {
            var k = keys[i];
            var amt = Number(lastRoundBets[k] || 0);
            if (amt > 0 && !placeBetOnKey(k, amt)) {
                break;
            }
        }
    }

    function doubleBets() {
        if (isLockedOrDealing) return;
        var keys = Object.keys(roundBets);
        if (!keys.length) {
            setToast("အရင်ဆုံး လောင်းကြေးတင်ပါ");
            return;
        }
        for (var i = 0; i < keys.length; i++) {
            var k = keys[i];
            var cur = Number(roundBets[k] || 0);
            if (cur > 0 && !placeBetOnKey(k, cur)) {
                break;
            }
        }
    }

    function runBotsBetWave() {
        if (!isGameOpen || isLockedOrDealing || timeLeft <= 0) return;
        var botPool = [100, 200, 300, 500, 1000, 2000, 3000, 5000];
        var hits = 4 + Math.floor(Math.random() * 5);
        for (var i = 0; i < hits; i++) {
            var key = BET_KEYS[Math.floor(Math.random() * BET_KEYS.length)];
            var amt = botPool[Math.floor(Math.random() * botPool.length)];
            botBets[key] = Number(botBets[key] || 0) + amt;
        }
        updateHud();
    }

    function settleRound() {
        var currentCycle = roundCycleId;
        isLockedOrDealing = true;
        clearInterval(roundTimer);
        clearInterval(botTimer);
        roundTimer = null;
        botTimer = null;

        var dCard = drawCard();
        var tCard = drawCard();
        revealCard("dtDragonCard", dCard);
        revealCard("dtTigerCard", tCard);

        var sumPts = dCard.val + tCard.val;
        var winKeys = [];
        var roadMark = "T";

        if (dCard.val > tCard.val) {
            winKeys.push("dragon");
            roadMark = "D";
        } else if (tCard.val > dCard.val) {
            winKeys.push("tiger");
            roadMark = "T";
        } else {
            winKeys.push("tie");
            roadMark = "E";
        }

        if (dCard.isRed) winKeys.push("d_red");
        else winKeys.push("d_black");

        if (tCard.isRed) winKeys.push("t_red");
        else winKeys.push("t_black");

        if (sumPts === 2 || sumPts === 26) winKeys.push("sum_2_26");
        else if (sumPts >= 3 && sumPts <= 6) winKeys.push("sum_3_6");
        else if (sumPts >= 7 && sumPts <= 11) winKeys.push("sum_7_11");
        else if (sumPts >= 12 && sumPts <= 16) winKeys.push("sum_12_16");
        else if (sumPts >= 17 && sumPts <= 21) winKeys.push("sum_17_21");
        else if (sumPts >= 22 && sumPts <= 25) winKeys.push("sum_22_25");

        applySpotLights(winKeys);

        roadmap.push(roadMark);
        renderRoadmap10();

        var totalStaked = getTotalBet();
        var grossPayout = 0;
        var commissionFee = 0;
        var netPayout = 0;

        Object.keys(roundBets).forEach(function (k) {
            var staked = Number(roundBets[k] || 0);
            if (staked <= 0) return;
            if (winKeys.indexOf(k) !== -1) {
                var spot = BET_SPOTS[k];
                grossPayout += staked * (spot ? spot.mult : 2);
            }
        });

        if (grossPayout > 0) {
            commissionFee = Number((grossPayout * COMMISSION_RATE).toFixed(2));
            netPayout = Number((grossPayout - commissionFee).toFixed(2));
            setBalance(getBalance() + netPayout);
            lastWinAmount = netPayout;
        } else if (totalStaked > 0) {
            lastWinAmount = 0;
        }

        if (totalStaked > 0) {
            lastRoundBets = Object.assign({}, roundBets);
        }

        updateHud();

        clearTimeout(nextRoundTimer);
        nextRoundTimer = setTimeout(function () {
            if (!isGameOpen || currentCycle !== roundCycleId) return;
            startNewRound();
        }, 2600);
    }

    function startNewRound() {
        clearAllRoundTimers();
        var currentCycle = roundCycleId;
        isLockedOrDealing = false;
        timeLeft = BET_SECONDS;
        roundBets = {};
        botBets = {};
        clearSpotLights();
        resetCards();

        runBotsBetWave();
        botTimer = setInterval(function () {
            if (!isGameOpen || currentCycle !== roundCycleId || isLockedOrDealing) return;
            runBotsBetWave();
        }, 1800);

        updateHud();

        roundTimer = setInterval(function () {
            if (!isGameOpen || currentCycle !== roundCycleId) {
                clearInterval(roundTimer);
                clearInterval(botTimer);
                return;
            }
            timeLeft -= 1;
            updateHud();
            if (timeLeft <= 0) {
                settleRound();
            }
        }, 1000);
    }

    function ensureUi() {
        if (!document.getElementById("dtExactStyle")) {
            var st = document.createElement("style");
            st.id = "dtExactStyle";
            st.textContent = [
                "#dtLoadingOverlay{position:fixed;inset:0;z-index:2147483647;display:none;flex-direction:column;align-items:center;justify-content:center;background:radial-gradient(circle at top,#3b0712 0%,#170914 60%,#07080d 100%);color:#fff;font-family:sans-serif;padding:20px;box-sizing:border-box;}",
                ".dt-load-box{width:100%;max-width:340px;background:rgba(15,23,42,0.92);border:2px solid #f59e0b;border-radius:18px;padding:22px 18px;text-align:center;}",
                ".dt-load-h{font-size:20px;font-weight:900;color:#fde047;margin-bottom:6px;}",
                ".dt-load-p{font-size:32px;font-weight:900;color:#4ade80;margin:10px 0;}",
                ".dt-load-track{width:100%;height:12px;background:#1e293b;border-radius:999px;overflow:hidden;border:1px solid rgba(250,204,21,0.45);}",
                ".dt-load-fill{width:1%;height:100%;background:linear-gradient(90deg,#f59e0b,#ef4444,#22c55e);}",

                "#dtTableScreen{position:fixed;inset:0;z-index:2147483646;display:none;flex-direction:column;justify-content:space-between;background:linear-gradient(180deg,#261218 0%,#3a1019 42%,#190a10 100%);color:#fff;font-family:sans-serif;padding:6px 7px 6px;box-sizing:border-box;overflow-y:auto;user-select:none;}",

                ".dt-top-banner{position:relative;width:100%;height:152px;border-radius:14px;overflow:hidden;border:2px solid rgba(250,204,21,0.55);background:#14090e;box-shadow:0 6px 16px rgba(0,0,0,0.55);flex-shrink:0;}",
                ".dt-dealer-full-img{width:100%;height:100%;object-fit:cover;object-position:center 48%;display:block;}",
                ".dt-dealer-full-fb{width:100%;height:100%;display:none;align-items:center;justify-content:center;font-size:13px;font-weight:900;color:#fde68a;background:linear-gradient(180deg,#27111a,#12070c);}",
                ".dt-top-overlay{position:absolute;inset:0;padding:8px 8px 6px;display:flex;align-items:flex-start;justify-content:space-between;pointer-events:none;background:linear-gradient(180deg,rgba(0,0,0,0.36) 0%,rgba(0,0,0,0.04) 55%,rgba(0,0,0,0.42) 100%);}",
                ".dt-back-wrap{display:flex;flex-direction:column;align-items:center;pointer-events:auto;}",
                ".dt-back-circle{width:42px;height:42px;border-radius:50%;background:radial-gradient(circle at 30% 30%,#fde047,#ea580c);border:2px solid #fff7ed;color:#fff;font-size:20px;font-weight:900;cursor:pointer;box-shadow:0 4px 10px rgba(0,0,0,0.5);}",
                ".dt-back-lbl{font-size:11px;font-weight:800;color:#fde68a;margin-top:2px;text-shadow:0 1px 3px rgba(0,0,0,0.9);}",
                ".dt-ping-box{text-align:center;font-size:9px;font-weight:900;color:#4ade80;background:rgba(15,23,42,0.72);padding:3px 6px;border-radius:8px;border:1px solid rgba(74,222,128,0.35);}",

                ".dt-felt{background:linear-gradient(180deg,#1b6ca8 0%,#145384 100%);border:3px solid #2b2623;border-radius:24px 24px 16px 16px;padding:7px 7px 8px;box-shadow:inset 0 0 18px rgba(0,0,0,0.35),0 8px 20px rgba(0,0,0,0.6);position:relative;margin-top:-12px;z-index:2;}",
                ".dt-cards-stage{display:flex;align-items:center;justify-content:center;gap:28px;position:relative;margin-bottom:6px;}",
                ".dt-card-face{width:44px;height:62px;border-radius:6px;border:1.5px solid #fde68a;box-shadow:0 4px 8px rgba(0,0,0,0.45);display:flex;flex-direction:column;justify-content:space-between;padding:4px;box-sizing:border-box;}",
                ".dt-card-face.red-back{background:repeating-linear-gradient(45deg,#dc2626,#dc2626 5px,#b91c1c 5px,#b91c1c 10px);}",
                ".dt-card-face.up{background:#ffffff;color:#0f172a;border-color:#cbd5e1;}",
                ".dt-card-face.up.red{color:#dc2626;}",
                ".dt-c-top{font-size:12px;font-weight:900;line-height:1;}",
                ".dt-c-mid{font-size:19px;text-align:center;line-height:1;}",
                ".dt-timer-circle{position:absolute;right:8px;top:8px;width:42px;height:42px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fef08a,#d97706);border:2px solid #fff;color:#451a03;font-size:17px;font-weight:900;display:flex;align-items:center;justify-content:center;box-shadow:0 4px 10px rgba(0,0,0,0.45);}",

                ".dt-road-row{display:flex;align-items:center;gap:5px;margin-bottom:6px;padding:0 2px;}",
                ".dt-players-pill{background:#92400e;border:1px solid #fbbf24;border-radius:999px;padding:2px 8px;font-size:10px;font-weight:900;color:#fef08a;flex-shrink:0;}",
                ".dt-road-strip{flex:1;display:flex;align-items:center;justify-content:space-between;background:rgba(15,23,42,0.58);border-radius:999px;padding:2px 6px;gap:2px;overflow:hidden;}",
                ".dt-road-dot{width:17px;height:17px;border-radius:50%;font-size:9px;font-weight:900;display:inline-flex;align-items:center;justify-content:center;color:#fff;flex-shrink:0;}",
                ".dt-road-dot.d{background:#2563eb;}",
                ".dt-road-dot.t{background:#dc2626;}",
                ".dt-road-dot.e{background:#16a34a;}",
                ".dt-road-arrow{font-size:12px;color:#fbbf24;font-weight:900;flex-shrink:0;}",

                ".dt-main-dt-grid{display:grid;grid-template-columns:1fr 1fr;border:1.5px solid rgba(186,230,253,0.45);border-radius:8px;overflow:hidden;margin-bottom:5px;}",
                ".dt-dt-cell{padding:7px 8px 5px;min-height:82px;position:relative;cursor:pointer;display:flex;flex-direction:column;justify-content:space-between;transition:opacity 0.2s ease,box-shadow 0.2s ease,background 0.2s ease;}",
                ".dt-dt-cell:first-child{border-right:1.5px solid rgba(186,230,253,0.45);}",
                ".dt-dt-title{font-size:13px;font-weight:900;letter-spacing:0.5px;color:#e0f2fe;}",
                ".dt-dt-title.right{text-align:right;}",
                ".dt-dt-art{text-align:center;font-size:25px;opacity:0.35;line-height:1.1;}",
                ".dt-dt-odds{text-align:center;font-size:11px;font-weight:900;color:#fde047;}",

                ".dt-sub-grid{display:grid;grid-template-columns:1fr 1fr 0.72fr 1fr 1fr;border:1.5px solid rgba(186,230,253,0.45);border-radius:8px;overflow:hidden;margin-bottom:5px;text-align:center;}",
                ".dt-sub-cell{padding:5px 2px;border-right:1px solid rgba(186,230,253,0.35);cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;position:relative;min-height:50px;transition:opacity 0.2s ease,box-shadow 0.2s ease,background 0.2s ease;}",
                ".dt-sub-cell:last-child{border-right:none;}",
                ".dt-sub-suits{font-size:12px;line-height:1.2;font-weight:900;}",
                ".dt-sub-suits.red{color:#ef4444;}",
                ".dt-sub-suits.blk{color:#0f172a;}",
                ".dt-sub-odds{font-size:10px;font-weight:800;color:#e2e8f0;margin-top:2px;}",
                ".dt-tie-lbl{font-size:13px;font-weight:900;color:#fde047;}",

                ".dt-sum-hdr{text-align:center;font-size:11px;font-weight:800;color:#bae6fd;margin:2px 0 3px;}",
                ".dt-sum-grid{display:grid;grid-template-columns:repeat(3,1fr);border:1.5px solid rgba(186,230,253,0.45);border-radius:8px;overflow:hidden;text-align:center;}",
                ".dt-sum-cell{padding:5px 4px;border-right:1px solid rgba(186,230,253,0.35);border-bottom:1px solid rgba(186,230,253,0.35);cursor:pointer;position:relative;min-height:46px;transition:opacity 0.2s ease,box-shadow 0.2s ease,background 0.2s ease;}",
                ".dt-sum-cell:nth-child(3n){border-right:none;}",
                ".dt-sum-cell:nth-last-child(-n+3){border-bottom:none;}",
                ".dt-sum-val{font-size:13px;font-weight:900;color:#f8fafc;}",
                ".dt-sum-odds{font-size:10px;font-weight:800;color:#cbd5e1;}",

                ".dt-spot-win{background:rgba(250,204,21,0.34) !important;box-shadow:inset 0 0 16px rgba(254,240,138,0.88),0 0 12px rgba(250,204,21,0.78) !important;opacity:1 !important;}",
                ".dt-spot-dim{opacity:0.32 !important;}",

                ".dt-bet-pill{display:none;position:absolute;top:2px;right:2px;font-size:9px;font-weight:900;padding:1px 5px;border-radius:999px;box-shadow:0 2px 6px rgba(0,0,0,0.45);z-index:2;}",
                ".dt-bet-pill.bot-pill{background:rgba(15,23,42,0.88);color:#fde047;border:1px solid rgba(250,204,21,0.55);}",
                ".dt-bet-pill.user-pill{background:#facc15;color:#0f172a;border:1px solid #fff;}",

                ".dt-my-tag{display:none;position:absolute;bottom:2px;left:3px;font-size:9px;font-weight:900;padding:1px 5px;border-radius:999px;background:#16a34a;color:#ffffff;border:1px solid #bbf7d0;box-shadow:0 2px 5px rgba(0,0,0,0.45);z-index:2;}",

                ".dt-win-banner{margin:5px 0 3px;background:linear-gradient(90deg,rgba(15,23,42,0.92),rgba(120,53,15,0.88),rgba(15,23,42,0.92));border:1.5px solid rgba(250,204,21,0.75);border-radius:999px;padding:4px 12px;text-align:center;font-size:12px;font-weight:900;color:#4ade80;box-shadow:0 3px 10px rgba(0,0,0,0.4);}",

                ".dt-info-strip{display:grid;grid-template-columns:1fr 1fr 1.25fr;gap:5px;margin:4px 0;}",
                ".dt-info-box{background:rgba(15,23,42,0.85);border:1px solid rgba(250,204,21,0.35);border-radius:999px;padding:4px 7px;font-size:11px;font-weight:800;color:#fde68a;display:flex;align-items:center;justify-content:center;gap:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}",

                ".dt-chips-bar{display:flex;align-items:center;gap:5px;overflow-x:auto;padding:2px 2px 5px;scrollbar-width:none;}",
                ".dt-chips-bar::-webkit-scrollbar{display:none;}",
                ".dt-chip-pill{padding:4px 9px;border-radius:999px;border:1.5px solid rgba(250,204,21,0.55);background:rgba(30,41,59,0.92);color:#fef08a;font-size:11px;font-weight:900;cursor:pointer;flex-shrink:0;}",
                ".dt-chip-pill.active{background:linear-gradient(180deg,#fde047,#eab308);color:#0f172a;border-color:#ffffff;box-shadow:0 0 8px rgba(250,204,21,0.65);}",

                ".dt-bottom-dock{display:flex;align-items:center;justify-content:space-between;gap:6px;padding-top:1px;}",
                ".dt-mini-avatar{width:44px;height:44px;border-radius:50%;border:2px solid #f59e0b;background:#1e293b;display:flex;align-items:center;justify-content:center;font-size:21px;flex-shrink:0;}",
                ".dt-action-round-btn{display:flex;flex-direction:column;align-items:center;background:none;border:none;color:#fde68a;font-size:10px;font-weight:800;cursor:pointer;padding:0 2px;}",
                ".dt-round-ico{width:35px;height:35px;border-radius:50%;background:rgba(30,41,59,0.95);border:1.5px solid #f59e0b;color:#fde047;font-size:14px;font-weight:900;display:flex;align-items:center;justify-content:center;margin-bottom:2px;}",
                ".dt-chip-200{width:54px;height:54px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#60a5fa,#1d4ed8);border:3.5px dashed #eff6ff;color:#ffffff;font-size:14px;font-weight:900;cursor:pointer;box-shadow:0 5px 14px rgba(0,0,0,0.55);flex-shrink:0;}",
                ".dt-menu-btn{width:46px;height:42px;border-radius:10px;background:linear-gradient(180deg,#fde047,#d97706);border:1.5px solid #fef9c3;color:#451a03;font-size:18px;font-weight:900;cursor:pointer;flex-shrink:0;}",

                "#dtToastMsg{display:none;position:fixed;top:18%;left:50%;transform:translateX(-50%);z-index:2147483647;background:rgba(15,23,42,0.95);border:1.5px solid #facc15;color:#fef08a;padding:7px 14px;border-radius:999px;font-size:12px;font-weight:900;box-shadow:0 6px 18px rgba(0,0,0,0.6);white-space:nowrap;}"
            ].join("");
            document.head.appendChild(st);
        }

        if (!document.getElementById("dtLoadingOverlay")) {
            var ov = document.createElement("div");
            ov.id = "dtLoadingOverlay";
            ov.innerHTML =
                '<div class="dt-load-box">' +
                '  <div class="dt-load-h">ကျားနဂါး 1 Vs 1</div>' +
                '  <div style="font-size:12px;color:#cbd5e1;">စားပွဲသို့ ဝင်ရောက်နေပါသည်...</div>' +
                '  <div class="dt-load-p" id="dtLoadPct">1%</div>' +
                '  <div class="dt-load-track"><div class="dt-load-fill" id="dtLoadBar"></div></div>' +
                '</div>';
            document.body.appendChild(ov);
        }

        if (!document.getElementById("dtTableScreen")) {
            var scr = document.createElement("div");
            scr.id = "dtTableScreen";
            scr.innerHTML =
                '<div class="dt-top-banner">' +
                '  <img id="dtDealerImg" alt="Dealer Banner" class="dt-dealer-full-img" />' +
                '  <div id="dtDealerFallback" class="dt-dealer-full-fb">dee.png/dee.png</div>' +
                '  <div class="dt-top-overlay">' +
                '    <div class="dt-back-wrap">' +
                '      <button type="button" class="dt-back-circle" id="dtBackCircleBtn">↩</button>' +
                '      <span class="dt-back-lbl">နောက်သို့</span>' +
                '    </div>' +
                '    <div class="dt-ping-box">📶<br>81ms</div>' +
                '  </div>' +
                '</div>' +

                '<div class="dt-felt">' +
                '  <div class="dt-cards-stage">' +
                '    <div class="dt-card-face red-back" id="dtDragonCard"><div class="dt-card-pattern"></div></div>' +
                '    <div class="dt-card-face red-back" id="dtTigerCard"><div class="dt-card-pattern"></div></div>' +
                '    <div class="dt-timer-circle" id="dtTimerCircle">14</div>' +
                '  </div>' +

                '  <div class="dt-road-row">' +
                '    <div class="dt-players-pill">👥 34</div>' +
                '    <div class="dt-road-strip" id="dtRoadStrip"></div>' +
                '  </div>' +

                '  <div class="dt-main-dt-grid">' +
                '    <div class="dt-dt-cell" data-bet="dragon">' +
                '      <span class="dt-bet-pill" id="dtBadge-dragon"></span>' +
                '      <div class="dt-dt-title">DRAGON</div>' +
                '      <div class="dt-dt-art">🐉</div>' +
                '      <div class="dt-dt-odds">1:1</div>' +
                '      <span class="dt-my-tag" id="dtMy-dragon"></span>' +
                '    </div>' +
                '    <div class="dt-dt-cell" data-bet="tiger">' +
                '      <span class="dt-bet-pill" id="dtBadge-tiger"></span>' +
                '      <div class="dt-dt-title right">TIGER</div>' +
                '      <div class="dt-dt-art">🐅</div>' +
                '      <div class="dt-dt-odds">1:1</div>' +
                '      <span class="dt-my-tag" id="dtMy-tiger"></span>' +
                '    </div>' +
                '  </div>' +

                '  <div class="dt-sub-grid">' +
                '    <div class="dt-sub-cell" data-bet="d_black">' +
                '      <span class="dt-bet-pill" id="dtBadge-d_black"></span>' +
                '      <div class="dt-sub-suits blk">♠ ♣</div>' +
                '      <div class="dt-sub-odds">1:0.8</div>' +
                '      <span class="dt-my-tag" id="dtMy-d_black"></span>' +
                '    </div>' +
                '    <div class="dt-sub-cell" data-bet="d_red">' +
                '      <span class="dt-bet-pill" id="dtBadge-d_red"></span>' +
                '      <div class="dt-sub-suits red">♥ ♦</div>' +
                '      <div class="dt-sub-odds">1:0.8</div>' +
                '      <span class="dt-my-tag" id="dtMy-d_red"></span>' +
                '    </div>' +
                '    <div class="dt-sub-cell" data-bet="tie">' +
                '      <span class="dt-bet-pill" id="dtBadge-tie"></span>' +
                '      <div class="dt-tie-lbl">TIE</div>' +
                '      <div class="dt-sub-odds">1:8</div>' +
                '      <span class="dt-my-tag" id="dtMy-tie"></span>' +
                '    </div>' +
                '    <div class="dt-sub-cell" data-bet="t_black">' +
                '      <span class="dt-bet-pill" id="dtBadge-t_black"></span>' +
                '      <div class="dt-sub-suits blk">♠ ♣</div>' +
                '      <div class="dt-sub-odds">1:0.8</div>' +
                '      <span class="dt-my-tag" id="dtMy-t_black"></span>' +
                '    </div>' +
                '    <div class="dt-sub-cell" data-bet="t_red">' +
                '      <span class="dt-bet-pill" id="dtBadge-t_red"></span>' +
                '      <div class="dt-sub-suits red">♥ ♦</div>' +
                '      <div class="dt-sub-odds">1:0.8</div>' +
                '      <span class="dt-my-tag" id="dtMy-t_red"></span>' +
                '    </div>' +
                '  </div>' +

                '  <div class="dt-sum-hdr">✦ အမှတ်=နဂါး+ကျား ✦</div>' +
                '  <div class="dt-sum-grid">' +
                '    <div class="dt-sum-cell" data-bet="sum_2_26"><span class="dt-bet-pill" id="dtBadge-sum_2_26"></span><div class="dt-sum-val">2,26</div><div class="dt-sum-odds">1:78</div><span class="dt-my-tag" id="dtMy-sum_2_26"></span></div>' +
                '    <div class="dt-sum-cell" data-bet="sum_3_6"><span class="dt-bet-pill" id="dtBadge-sum_3_6"></span><div class="dt-sum-val">3-6</div><div class="dt-sum-odds">1:10</div><span class="dt-my-tag" id="dtMy-sum_3_6"></span></div>' +
                '    <div class="dt-sum-cell" data-bet="sum_7_11"><span class="dt-bet-pill" id="dtBadge-sum_7_11"></span><div class="dt-sum-val">7-11</div><div class="dt-sum-odds">1:2.8</div><span class="dt-my-tag" id="dtMy-sum_7_11"></span></div>' +
                '    <div class="dt-sum-cell" data-bet="sum_12_16"><span class="dt-bet-pill" id="dtBadge-sum_12_16"></span><div class="dt-sum-val">12-16</div><div class="dt-sum-odds">1:1.6</div><span class="dt-my-tag" id="dtMy-sum_12_16"></span></div>' +
                '    <div class="dt-sum-cell" data-bet="sum_17_21"><span class="dt-bet-pill" id="dtBadge-sum_17_21"></span><div class="dt-sum-val">17-21</div><div class="dt-sum-odds">1:2.8</div><span class="dt-my-tag" id="dtMy-sum_17_21"></span></div>' +
                '    <div class="dt-sum-cell" data-bet="sum_22_25"><span class="dt-bet-pill" id="dtBadge-sum_22_25"></span><div class="dt-sum-val">22-25</div><div class="dt-sum-odds">1:10</div><span class="dt-my-tag" id="dtMy-sum_22_25"></span></div>' +
                '  </div>' +
                '</div>' +

                '<div>' +
                '  <div class="dt-win-banner">🏆 အနိုင်ငွေ: <span id="dtWinAmountText">Ks0</span></div>' +
                '  <div class="dt-info-strip">' +
                '    <div class="dt-info-box">👛 <span id="dtKsBal">Ks0</span></div>' +
                '    <div class="dt-info-box">🪙 <span id="dtKsBet">Ks0</span></div>' +
                '    <div class="dt-info-box">🃏 Min:Ks100 Max:Ks10K</div>' +
                '  </div>' +
                '  <div class="dt-chips-bar" id="dtChipsBar">' +
                CHIPS.map(function (c) {
                    return '<button type="button" class="dt-chip-pill' + (c === selectedChip ? ' active' : '') + '" data-chip="' + c + '">' + c + '</button>';
                }).join("") +
                '  </div>' +
                '  <div class="dt-bottom-dock">' +
                '    <div class="dt-mini-avatar">💀</div>' +
                '    <button type="button" class="dt-action-round-btn" id="dtRepeatBtn"><span class="dt-round-ico">↻</span><span>ထပ်မံ</span></button>' +
                '    <button type="button" class="dt-chip-200" id="dtMainChipBtn">200</button>' +
                '    <button type="button" class="dt-action-round-btn" id="dtDoubleBtn"><span class="dt-round-ico">x2</span><span>နှစ်ချက်</span></button>' +
                '    <button type="button" class="dt-menu-btn" id="dtMenuBtn">☰</button>' +
                '  </div>' +
                '</div>';
            document.body.appendChild(scr);

            document.getElementById("dtBackCircleBtn").addEventListener("click", closeDragonTiger);

            scr.querySelectorAll("[data-bet]").forEach(function (cell) {
                cell.addEventListener("click", function () {
                    var k = cell.getAttribute("data-bet");
                    if (k) placeBetOnKey(k, selectedChip);
                });
            });

            scr.querySelectorAll(".dt-chip-pill").forEach(function (btn) {
                btn.addEventListener("click", function () {
                    if (isLockedOrDealing) return;
                    selectedChip = Number(btn.getAttribute("data-chip")) || 200;
                    syncChipButtons();
                });
            });

            document.getElementById("dtRepeatBtn").addEventListener("click", repeatLastBets);
            document.getElementById("dtDoubleBtn").addEventListener("click", doubleBets);

            document.getElementById("dtMainChipBtn").addEventListener("click", function () {
                if (isLockedOrDealing) return;
                var idx = CHIPS.indexOf(selectedChip);
                selectedChip = CHIPS[(idx + 1) % CHIPS.length];
                syncChipButtons();
                setToast("လောင်းကြေး ချစ်ပ်: " + selectedChip, 1100);
            });

            document.getElementById("dtMenuBtn").addEventListener("click", function () {
                setToast("Dragon vs Tiger 1v1 — 3% Commission", 1600);
            });
        }

        if (!document.getElementById("dtToastMsg")) {
            var toast = document.createElement("div");
            toast.id = "dtToastMsg";
            document.body.appendChild(toast);
        }

        loadDealerImageWithFallback();
    }

    function openTableScreen() {
        ensureUi();
        isGameOpen = true;
        isLoading = false;
        var ov = document.getElementById("dtLoadingOverlay");
        if (ov) ov.style.display = "none";
        syncChipButtons();
        renderRoadmap10();
        var scr = document.getElementById("dtTableScreen");
        if (scr) scr.style.display = "flex";
        startNewRound();
    }

    function closeDragonTiger() {
        isGameOpen = false;
        isLoading = false;
        isLockedOrDealing = false;
        clearInterval(loadTimer);
        loadTimer = null;
        clearAllRoundTimers();

        var ov = document.getElementById("dtLoadingOverlay");
        if (ov) ov.style.display = "none";
        var scr = document.getElementById("dtTableScreen");
        if (scr) scr.style.display = "none";

        if (typeof window.openCardGameLobby === "function") {
            try { window.openCardGameLobby(); } catch (e) {}
        }
    }

    function startDragonTigerWithLoading() {
        var ov = document.getElementById("dtLoadingOverlay");
        if (isLoading && (!ov || ov.style.display === "none")) {
            isLoading = false;
        }
        if (isLoading) return;

        ensureUi();
        clearInterval(loadTimer);
        loadTimer = null;
        clearAllRoundTimers();
        isGameOpen = false;
        isLoading = true;

        ov = document.getElementById("dtLoadingOverlay");
        var pctEl = document.getElementById("dtLoadPct");
        var barEl = document.getElementById("dtLoadBar");
        var scr = document.getElementById("dtTableScreen");
        if (scr) scr.style.display = "none";

        var pct = 1;
        if (pctEl) pctEl.textContent = "1%";
        if (barEl) barEl.style.width = "1%";
        if (ov) ov.style.display = "flex";

        loadTimer = setInterval(function () {
            pct += 2;
            if (pct >= 100) pct = 100;
            if (pctEl) pctEl.textContent = pct + "%";
            if (barEl) barEl.style.width = pct + "%";

            if (pct >= 100) {
                clearInterval(loadTimer);
                loadTimer = null;
                isLoading = false;
                openTableScreen();
            }
        }, LOADING_STEP_MS);
    }

    window.openDragonTigerGame = startDragonTigerWithLoading;
    window.openDragonTiger = startDragonTigerWithLoading;
    window.startDragonTiger = startDragonTigerWithLoading;
    window.closeDragonTigerGame = closeDragonTiger;

    document.addEventListener("click", function (e) {
        var target = e.target && e.target.closest ? e.target.closest(".yd245-10slot-card, .game-card-item-v2, button, div, span, a") : null;
        if (!target) return;
        if (target.closest("#dtTableScreen, #dtLoadingOverlay")) return;
        var card = target.closest(".yd245-10slot-card, .game-card-item-v2") || target;
        var txt = (card.textContent || "").replace(/\s+/g, " ").trim();
        var gameAttr = (card.getAttribute && card.getAttribute("data-game")) || "";
        if (gameAttr === "dragontiger" || txt.indexOf("ကျားနဂါး") !== -1 || /dragon\s*(vs|x)?\s*tiger/i.test(txt)) {
            e.preventDefault();
            e.stopPropagation();
            if (typeof e.stopImmediatePropagation === "function") {
                e.stopImmediatePropagation();
            }
            startDragonTigerWithLoading();
        }
    }, true);
})();
