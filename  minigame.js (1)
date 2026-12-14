(function () {
    var BG_IMAGE = "mini.png/mini.png";
    var audioCtx = null;

    function lockLandscapeAuto() {
        try {
            var docEl = document.documentElement;
            if (docEl && docEl.requestFullscreen && !document.fullscreenElement) {
                docEl.requestFullscreen().catch(function () {});
            }
        } catch (e) {}
        try {
            if (screen && screen.orientation && typeof screen.orientation.lock === "function") {
                screen.orientation.lock("landscape").catch(function () {});
            }
        } catch (e) {}
        try {
            if (typeof window.screenOrientation === "function") {
                window.screenOrientation("landscape");
            }
        } catch (e) {}
    }

    function unlockPortraitAuto() {
        try {
            if (screen && screen.orientation) {
                if (typeof screen.orientation.unlock === "function") {
                    screen.orientation.unlock();
                }
                if (typeof screen.orientation.lock === "function") {
                    screen.orientation.lock("portrait").catch(function () {});
                }
            }
        } catch (e) {}
        try {
            if (document.fullscreenElement && document.exitFullscreen) {
                document.exitFullscreen().catch(function () {});
            }
        } catch (e) {}
    }

    function playTuTuTu() {
        try {
            var Ctx = window.AudioContext || window.webkitAudioContext;
            if (!Ctx) return;
            if (!audioCtx) audioCtx = new Ctx();
            if (audioCtx.state === "suspended") {
                audioCtx.resume().catch(function () {});
            }
            var now = audioCtx.currentTime;
            [0, 0.22, 0.44].forEach(function (off) {
                var osc = audioCtx.createOscillator();
                var gain = audioCtx.createGain();
                osc.type = "square";
                osc.frequency.setValueAtTime(880, now + off);
                gain.gain.setValueAtTime(0.001, now + off);
                gain.gain.exponentialRampToValueAtTime(0.18, now + off + 0.02);
                gain.gain.exponentialRampToValueAtTime(0.001, now + off + 0.14);
                osc.connect(gain);
                gain.connect(audioCtx.destination);
                osc.start(now + off);
                osc.stop(now + off + 0.15);
            });
        } catch (e) {}
    }

    function setFiveSecNotice(show) {
        var el = document.getElementById("msFullFiveNotice");
        if (!el) return;
        el.textContent = "အချိန်ပြည့်ခါနီးပါပြီ";
        el.style.display = show ? "block" : "none";
    }

    function getBal() {
        if (typeof window.currentUserUnit === "number" && !Number.isNaN(window.currentUserUnit)) {
            return window.currentUserUnit;
        }
        var uEl = document.getElementById("userUnit");
        if (uEl) {
            var n = parseFloat(String(uEl.textContent || "").replace(/[^0-9.-]/g, ""));
            if (!Number.isNaN(n)) return n;
        }
        var s = Number(localStorage.getItem("minishanBalance"));
        return (!Number.isNaN(s) && s > 0) ? s : 10000;
    }

    function setBal(val) {
        var clean = Math.max(0, Number(Number(val || 0).toFixed(2)));
        window.currentUserUnit = clean;
        try { localStorage.setItem("minishanBalance", String(clean)); } catch (e) {}
        var fmt = "K" + clean.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        ["userUnit", "wingoBalance", "likegoBalance", "meModalUnit"].forEach(function (id) {
            var el = document.getElementById(id);
            if (el) el.textContent = fmt;
        });
        var box = document.getElementById("msFullBal");
        if (box) box.textContent = "K" + clean.toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 2 });
    }

    function fmtMoney(n) {
        var num = Number(n || 0);
        return num.toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 2 });
    }

    var state = {
        isOpen: false,
        phase: "betting",
        timeLeft: 10,
        roundSeq: 976,
        selectedChip: 200,
        customAmount: null,
        userBets: {},
        botBets: {},
        cards: [],
        timerId: null,
        phaseTimeoutId: null
    };

    var spots = [
        { key: "nine_do", label: "၉ ဒို", oddsText: "1:9", mult: 9, area: "top" },
        { key: "eight_do", label: "၈ ဒို", oddsText: "1:9", mult: 9, area: "top" },

        { key: "sum_0", label: "ဘူ", oddsText: "1:9", mult: 9, area: "mid" },
        { key: "sum_1", label: "၁", oddsText: "1:10", mult: 10, area: "mid" },
        { key: "sum_2", label: "၂", oddsText: "1:10", mult: 10, area: "mid" },
        { key: "sum_3", label: "၃", oddsText: "1:10", mult: 10, area: "mid" },
        { key: "sum_4", label: "၄", oddsText: "1:10", mult: 10, area: "mid" },
        { key: "sum_5", label: "၅", oddsText: "1:10", mult: 10, area: "mid" },
        { key: "sum_6", label: "၆", oddsText: "1:10", mult: 10, area: "mid" },
        { key: "sum_7", label: "၇", oddsText: "1:14", mult: 14, area: "mid" },
        { key: "sum_8", label: "၈", oddsText: "1:14", mult: 14, area: "mid" },
        { key: "sum_9", label: "၉", oddsText: "1:14", mult: 14, area: "mid" },

        { key: "small", label: "အသေး", oddsText: "1:1", mult: 1, area: "bottom" },
        { key: "big", label: "အကြီး", oddsText: "1:1", mult: 1, area: "bottom" }
    ];

    function banner(msg, ms) {
        ms = ms || 1800;
        var b = document.getElementById("msFullBanner");
        if (!b) return;
        b.textContent = msg;
        b.style.display = "block";
        clearTimeout(banner._t);
        banner._t = setTimeout(function () {
            b.style.display = "none";
        }, ms);
    }

    function clearTimers() {
        clearInterval(state.timerId);
        clearTimeout(state.phaseTimeoutId);
        state.timerId = null;
        state.phaseTimeoutId = null;
    }

    function cardPts(v) {
        return v >= 10 ? 0 : v;
    }

    function calcPoints(cardList) {
        var sum = 0;
        (cardList || []).forEach(function (c) {
            sum += cardPts(Number(c.val));
        });
        return ((sum % 10) + 10) % 10;
    }

    function drawOneCard() {
        var suits = ["♠", "♥", "♦", "♣"];
        return {
            val: 1 + Math.floor(Math.random() * 13),
            suit: suits[Math.floor(Math.random() * suits.length)]
        };
    }

    function renderCards(openFace) {
        var area = document.getElementById("msFullCards");
        if (!area) return;
        if (!openFace) {
            area.innerHTML = '<div class="msf-card down"></div><div class="msf-card down"></div>';
            return;
        }
        area.innerHTML = state.cards.map(function (c) {
            var red = c.suit === "♥" || c.suit === "♦";
            var rank = c.val === 1 ? "A" : c.val === 11 ? "J" : c.val === 12 ? "Q" : c.val === 13 ? "K" : String(c.val);
            return '<div class="msf-card up ' + (red ? "red" : "") + '"><span>' + rank + '</span><span>' + c.suit + '</span></div>';
        }).join("");
    }

    function renderChips() {
        spots.forEach(function (s) {
            var tg = document.getElementById("msfTg-" + s.key);
            var sp = document.getElementById("msfSp-" + s.key);
            if (!tg || !sp) return;
            var bAmt = Number(state.botBets[s.key] || 0);
            var uAmt = Number(state.userBets[s.key] || 0);
            sp.classList.toggle("active-bet", uAmt > 0);
            var out = "";
            if (bAmt > 0) out += '<span class="msf-tag bot">' + (bAmt >= 1000 ? (bAmt / 1000) + "K" : bAmt) + '</span>';
            if (uAmt > 0) out += '<span class="msf-tag user">' + (uAmt >= 1000 ? (uAmt / 1000) + "K" : uAmt) + '</span>';
            tg.innerHTML = out;
        });
    }

    function stepBots() {
        if (state.phase !== "betting") return;
        var vals = [200, 1000, 2000, 3000, 4000];
        var picks = 1 + Math.floor(Math.random() * 2);
        for (var i = 0; i < picks; i++) {
            var s = spots[Math.floor(Math.random() * spots.length)];
            var addVal = vals[Math.floor(Math.random() * vals.length)];
            state.botBets[s.key] = Number(state.botBets[s.key] || 0) + addVal;
        }
        renderChips();
    }

    function getActiveStake() {
        if (state.customAmount !== null && !Number.isNaN(Number(state.customAmount))) {
            return Math.round(Number(state.customAmount));
        }
        return Number(state.selectedChip || 200);
    }

    function placeBet(key) {
        if (state.phase !== "betting") {
            banner("လောင်းချိန်ကုန်သွားပါပြီ");
            return;
        }
        var stake = getActiveStake();
        if (stake < 200 || stake > 1000000) {
            banner("200 - 1000000 ထိပဲ ထိုးလို့ရမယ်");
            return;
        }
        var bal = getBal();
        if (bal < stake) {
            banner("လက်ကျန်ငွေ မလုံလောက်ပါ");
            return;
        }
        setBal(bal - stake);
        state.userBets[key] = Number(state.userBets[key] || 0) + stake;
        renderChips();
    }

    function dealInitialCards() {
        state.cards = [drawOneCard(), drawOneCard()];
    }

    function getWinners() {
        var finalPts = calcPoints(state.cards);
        var wins = ["sum_" + finalPts];
        if (finalPts === 9) wins.push("nine_do");
        if (finalPts === 8) wins.push("eight_do");
        if (finalPts <= 4) wins.push("small");
        if (finalPts >= 5) wins.push("big");
        return wins;
    }

    function getSpotMultiplier(key) {
        var obj = spots.find(function (s) { return s.key === key; });
        return obj ? Number(obj.mult || 1) : 1;
    }

    function finishSettlement() {
        if (!state.isOpen) return;
        state.phase = "settled";

        var finalPts = calcPoints(state.cards);
        var wins = getWinners();
        wins.forEach(function (k) {
            var sp = document.getElementById("msfSp-" + k);
            if (sp) sp.classList.add("win-spot");
        });

        var stakeSum = 0;
        var grossReturn = 0;

        Object.keys(state.userBets).forEach(function (k) {
            var amt = Number(state.userBets[k] || 0);
            if (amt <= 0) return;
            stakeSum += amt;
            if (wins.indexOf(k) !== -1) {
                var mult = getSpotMultiplier(k);
                grossReturn += amt * (1 + mult);
            }
        });

        var pLabel = finalPts === 0 ? "ဘူ" : (finalPts + " ပေါက်");

        if (grossReturn > 0) {
            var netReturn = Number((grossReturn * 0.95).toFixed(2));
            setBal(getBal() + netReturn);
            banner(pLabel + " | ပြန်ရ +K" + fmtMoney(netReturn) + " (ထိုးကြေးပါဝင်·5% ဖြတ်)", 2400);
        } else if (stakeSum > 0) {
            banner(pLabel + " | အရှုံး -K" + fmtMoney(stakeSum), 2200);
        } else {
            banner(pLabel + " | မလောင်းကြေး", 1800);
        }

        state.roundSeq += 1;
        state.phaseTimeoutId = setTimeout(function () {
            if (state.isOpen) startRound();
        }, 2400);
    }

    function settleRound() {
        if (!state.isOpen) return;
        state.phase = "revealing";
        renderCards(true);

        var twoCardPts = calcPoints(state.cards);

        if (twoCardPts >= 1 && twoCardPts <= 4 && state.cards.length < 3) {
            banner(twoCardPts + " ပေါက် — နောက်တစ်ကတ် ဆွဲနေသည်...", 1400);
            state.phaseTimeoutId = setTimeout(function () {
                if (!state.isOpen) return;
                state.cards.push(drawOneCard());
                renderCards(true);

                var after3Pts = calcPoints(state.cards);
                var afterLabel = after3Pts === 0 ? "ဘူ" : (after3Pts + " ပေါက်");
                banner("၃ ချပ်ဆွဲပြီး ရလဒ်: " + afterLabel, 1400);

                state.phaseTimeoutId = setTimeout(function () {
                    finishSettlement();
                }, 1200);
            }, 1100);
            return;
        }

        state.phaseTimeoutId = setTimeout(function () {
            finishSettlement();
        }, 1200);
    }

    function startRound() {
        if (!state.isOpen) return;
        clearInterval(state.timerId);
        clearTimeout(state.phaseTimeoutId);

        state.phase = "betting";
        state.timeLeft = 10;
        state.userBets = {};
        state.botBets = {};
        setFiveSecNotice(false);
        dealInitialCards();

        document.querySelectorAll(".msf-spot").forEach(function (el) { el.classList.remove("win-spot"); });
        var mEl = document.getElementById("msFullMatch");
        if (mEl) mEl.textContent = "ပွဲစဉ်အမှတ် 1984278944-" + state.roundSeq;
        setBal(getBal());
        renderCards(false);
        renderChips();

        var clk = document.getElementById("msFullClock");
        if (clk) clk.textContent = "10";
        banner("လောင်းကြေးစားထိုးနိုင်ပါပြီ", 1800);

        state.timerId = setInterval(function () {
            if (!state.isOpen) {
                clearTimers();
                return;
            }
            state.timeLeft -= 1;
            if (clk) clk.textContent = String(Math.max(0, state.timeLeft));

            if (state.timeLeft === 5) {
                playTuTuTu();
                setFiveSecNotice(true);
            } else if (state.timeLeft > 5) {
                setFiveSecNotice(false);
            }

            if (state.timeLeft > 0) {
                stepBots();
            }

            if (state.timeLeft <= 0) {
                clearInterval(state.timerId);
                setFiveSecNotice(false);
                settleRound();
            }
        }, 1000);
    }

    function ensureFullUI() {
        var oldSt = document.getElementById("msFullStyle");
        if (oldSt) oldSt.remove();

        var st = document.createElement("style");
        st.id = "msFullStyle";
        st.textContent = [
            "#msFullScreen{position:fixed;inset:0;width:100vw;height:100vh;z-index:2147483647;display:none;flex-direction:column;justify-content:space-between;background:#1b0d08;color:#fff;font-family:sans-serif;padding:6px 8px;box-sizing:border-box;overflow:hidden;pointer-events:auto;}",
            "#msFullBg{position:fixed;inset:0;width:100%;height:100%;object-fit:cover;z-index:0;pointer-events:none;}",
            "#msFullScreen>*:not(#msFullBg){position:relative;z-index:2;}",
            ".msf-top{display:flex;align-items:center;justify-content:space-between;gap:6px;flex-shrink:0;}",
            ".msf-left{display:flex;align-items:center;gap:6px;}",
            ".msf-back{padding:4px 10px;border-radius:999px;border:1.5px solid #fde047;background:linear-gradient(180deg,#fb923c,#ea580c);color:#fff;font-size:11px;font-weight:900;cursor:pointer;}",
            ".msf-match{background:rgba(15,23,42,0.88);border:1.5px solid #facc15;border-radius:8px;padding:2px 7px;font-size:10px;font-weight:900;color:#fef08a;}",
            ".msf-center{display:flex;align-items:center;gap:8px;}",
            ".msf-title{font-size:16px;font-weight:900;font-style:italic;color:#fde047;text-shadow:0 2px 6px #000;}",
            ".msf-clock{width:32px;height:32px;border-radius:50%;background:linear-gradient(180deg,#fef08a,#d97706);border:2px solid #fff;color:#1e1b4b;font-size:14px;font-weight:900;display:flex;align-items:center;justify-content:center;}",
            "#msFullFiveNotice{display:none;background:rgba(153,27,27,0.92);border:1.5px solid #fde047;color:#fef08a;border-radius:999px;padding:3px 10px;font-size:10px;font-weight:900;white-space:nowrap;}",
            ".msf-board{flex:1;min-height:0;background:rgba(90,16,20,0.42);border:2px solid rgba(250,204,21,0.75);border-radius:18px;padding:5px 6px;margin:4px 0;display:flex;flex-direction:column;justify-content:space-between;gap:4px;}",
            ".msf-cards{display:flex;align-items:center;justify-content:center;gap:6px;min-height:42px;max-height:46px;}",
            ".msf-card{width:32px;height:42px;border-radius:6px;display:flex;flex-direction:column;align-items:center;justify-content:center;font-weight:900;font-size:11px;line-height:1.05;box-shadow:0 2px 6px rgba(0,0,0,0.55);}",
            ".msf-card.down{background:linear-gradient(135deg,#2563eb,#1e3a8a);border:1.5px solid #93c5fd;}",
            ".msf-card.up{background:#fff;color:#0f172a;border:1px solid #e2e8f0;}",
            ".msf-card.up.red{color:#dc2626;}",
            ".msf-row-2{display:grid;grid-template-columns:1fr 1fr;gap:5px;}",
            ".msf-row-5{display:grid;grid-template-columns:repeat(5,1fr);gap:4px;}",
            ".msf-spot{background:rgba(20,8,8,0.48);border:1px solid rgba(251,191,36,0.55);border-radius:7px;padding:3px 2px;min-height:32px;display:flex;flex-direction:column;align-items:center;justify-content:center;cursor:pointer;}",
            ".msf-spot.active-bet{background:rgba(250,204,21,0.28);border-color:#fde047;}",
            ".msf-spot.win-spot{background:rgba(34,197,94,0.45);border-color:#4ade80;}",
            ".msf-spot-lbl{font-size:10px;font-weight:800;color:#fef3c7;line-height:1.1;}",
            ".msf-spot-odds{font-size:8.5px;color:#fcd34d;line-height:1.05;}",
            ".msf-spot-tags{display:flex;flex-wrap:wrap;gap:2px;justify-content:center;margin-top:1px;}",
            ".msf-tag{font-size:8px;font-weight:900;padding:0.5px 3.5px;border-radius:999px;}",
            ".msf-tag.bot{background:#38bdf8;color:#082f49;}",
            ".msf-tag.user{background:#facc15;color:#0f172a;border:1px solid #fff;}",
            ".msf-controls{background:rgba(15,23,42,0.92);border:1.5px solid rgba(250,204,21,0.5);border-radius:12px;padding:4px 7px;display:flex;align-items:center;justify-content:space-between;gap:5px;flex-wrap:nowrap;overflow-x:auto;flex-shrink:0;}",
            ".msf-bal{background:rgba(0,0,0,0.55);border:1px solid #facc15;border-radius:999px;padding:3px 8px;font-size:11px;font-weight:900;color:#fde047;white-space:nowrap;}",
            ".msf-chips{display:flex;align-items:center;gap:4px;flex-shrink:0;}",
            ".msf-chip{min-width:30px;height:28px;padding:0 5px;border-radius:50%;border:1.5px dashed #fff;font-size:10px;font-weight:900;color:#fff;cursor:pointer;}",
            ".msf-chip[data-v=\"200\"]{background:#16a34a;}.msf-chip[data-v=\"1000\"]{background:#2563eb;}.msf-chip[data-v=\"2000\"]{background:#9333ea;}.msf-chip[data-v=\"3000\"]{background:#ea580c;}.msf-chip[data-v=\"4000\"]{background:#dc2626;}",
            ".msf-chip.sel{transform:scale(1.08);border-style:solid;border-color:#fde047;}",
            ".msf-custom{display:flex;align-items:center;gap:3px;flex-shrink:0;}",
            ".msf-inp{width:64px;height:26px;border-radius:7px;border:1.5px solid #facc15;background:#0f172a;color:#fef08a;font-size:10px;font-weight:800;padding:0 4px;}",
            ".msf-btn{height:26px;padding:0 7px;border-radius:7px;border:none;background:#facc15;color:#0f172a;font-size:10px;font-weight:900;cursor:pointer;}",
            "#msFullBanner{position:fixed;top:48px;right:10px;left:auto;transform:none;z-index:2147483647;background:linear-gradient(90deg,#7e22ce,#4c1d95);border:2px solid #fde047;color:#fff;padding:5px 12px;border-radius:999px;font-size:11px;font-weight:900;display:none;white-space:nowrap;}"
        ].join("");
        document.head.appendChild(st);

        var oldScr = document.getElementById("msFullScreen");
        if (oldScr) oldScr.remove();

        function makeSpot(s) {
            return '<div class="msf-spot" data-k="' + s.key + '" id="msfSp-' + s.key + '">' +
                '<div class="msf-spot-lbl">' + s.label + '</div>' +
                '<div class="msf-spot-odds">' + s.oddsText + '</div>' +
                '<div class="msf-spot-tags" id="msfTg-' + s.key + '"></div>' +
                '</div>';
        }

        var wrap = document.createElement("div");
        wrap.id = "msFullScreen";
        wrap.innerHTML =
            '<img id="msFullBg" src="' + BG_IMAGE + '" alt="bg" onerror="if(this.src.indexOf(\'mini.png/mini.png\')!==-1){this.src=\'mini.png\';}else{this.style.display=\'none\';}">' +
            '<div class="msf-top">' +
            '  <div class="msf-left">' +
            '    <button type="button" class="msf-back" id="msFullCloseBtn">‹ နောက်သို့</button>' +
            '    <div class="msf-match" id="msFullMatch">ပွဲစဉ်အမှတ် 1984278944-976</div>' +
            '  </div>' +
            '  <div class="msf-center">' +
            '    <div class="msf-title">MiniShan</div>' +
            '    <div class="msf-clock" id="msFullClock">10</div>' +
            '  </div>' +
            '  <div id="msFullFiveNotice">အချိန်ပြည့်ခါနီးပါပြီ</div>' +
            '</div>' +
            '<div class="msf-board">' +
            '  <div class="msf-cards" id="msFullCards"><div class="msf-card down"></div><div class="msf-card down"></div></div>' +
            '  <div class="msf-row-2">' + spots.filter(function (s) { return s.area === "top"; }).map(makeSpot).join("") + '</div>' +
            '  <div class="msf-row-5">' + spots.filter(function (s) { return s.area === "mid"; }).map(makeSpot).join("") + '</div>' +
            '  <div class="msf-row-2">' + spots.filter(function (s) { return s.area === "bottom"; }).map(makeSpot).join("") + '</div>' +
            '</div>' +
            '<div class="msf-controls">' +
            '  <div class="msf-bal" id="msFullBal">K' + fmtMoney(getBal()) + '</div>' +
            '  <div class="msf-chips">' +
            '    <button type="button" class="msf-chip sel" data-v="200">200</button>' +
            '    <button type="button" class="msf-chip" data-v="1000">1K</button>' +
            '    <button type="button" class="msf-chip" data-v="2000">2K</button>' +
            '    <button type="button" class="msf-chip" data-v="3000">3K</button>' +
            '    <button type="button" class="msf-chip" data-v="4000">4K</button>' +
            '  </div>' +
            '  <div class="msf-custom">' +
            '    <input type="number" id="msFullInp" class="msf-inp" min="200" max="1000000" placeholder="200-1M">' +
            '    <button type="button" id="msFullBtn" class="msf-btn">ထည့်</button>' +
            '  </div>' +
            '</div>';

        document.body.appendChild(wrap);

        document.getElementById("msFullCloseBtn").addEventListener("click", function (e) {
            e.preventDefault();
            e.stopPropagation();
            state.isOpen = false;
            clearTimers();
            setFiveSecNotice(false);
            wrap.style.setProperty("display", "none", "important");
            unlockPortraitAuto();
        });

        wrap.querySelectorAll(".msf-chip").forEach(function (btn) {
            btn.addEventListener("click", function () {
                wrap.querySelectorAll(".msf-chip").forEach(function (b) { b.classList.remove("sel"); });
                btn.classList.add("sel");
                state.customAmount = null;
                state.selectedChip = Number(btn.getAttribute("data-v")) || 200;
                var inp = document.getElementById("msFullInp");
                if (inp) inp.value = "";
            });
        });

        function applyCustom() {
            var inp = document.getElementById("msFullInp");
            if (!inp) return;
            var v = Number(inp.value);
            if (!v || Number.isNaN(v)) {
                banner("200 မှ 1000000 အတွင်း လောင်းကြေးရေးပါ");
                return;
            }
            if (v < 200 || v > 1000000) {
                banner("200 - 1000000 ထိပဲ ရေးလို့ရမယ်");
                inp.value = Math.min(1000000, Math.max(200, Math.round(v)));
                return;
            }
            state.customAmount = Math.round(v);
            wrap.querySelectorAll(".msf-chip").forEach(function (b) { b.classList.remove("sel"); });
            banner("ထိုးကြေး: " + fmtMoney(state.customAmount));
        }

        document.getElementById("msFullBtn").addEventListener("click", applyCustom);
        document.getElementById("msFullInp").addEventListener("keydown", function (e) {
            if (e.key === "Enter") applyCustom();
        });

        wrap.querySelectorAll(".msf-spot").forEach(function (sp) {
            sp.addEventListener("click", function () {
                placeBet(sp.getAttribute("data-k"));
            });
        });

        if (!document.getElementById("msFullBanner")) {
            var b = document.createElement("div");
            b.id = "msFullBanner";
            document.body.appendChild(b);
        }
    }

    function openFullMiniShan() {
        var oldDirect = document.getElementById("msDirectScreen");
        if (oldDirect) oldDirect.style.setProperty("display", "none", "important");

        ensureFullUI();
        clearTimers();
        state.isOpen = true;
        var scr = document.getElementById("msFullScreen");
        if (scr) {
            scr.style.setProperty("display", "flex", "important");
            scr.style.setProperty("visibility", "visible", "important");
            scr.style.setProperty("opacity", "1", "important");
        }
        lockLandscapeAuto();
        startRound();
    }

    window.MiniShanGame = window.MiniShanGame || {};
    window.MiniShanGame.openScreen = openFullMiniShan;

    document.addEventListener("click", function (e) {
        var t = e.target;
        if (!t || !t.closest) return;
        if (t.closest("#msFullScreen")) return;
        var card = t.closest(".game-card-item-v2");
        if (card && /မီနီရှမ်း|minishan/i.test(card.textContent || "")) {
            e.preventDefault();
            e.stopPropagation();
            if (typeof e.stopImmediatePropagation === "function") e.stopImmediatePropagation();
            openFullMiniShan();
        }
    }, true);
})();
