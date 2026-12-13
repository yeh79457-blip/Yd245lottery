/* =========================================================
   SHAN KOE MEE (Face-Up Both Cards + Status Beside Seat +
   Action Buttons Next to Cards - shankoemee.js)
========================================================= */

(function () {
    var BG_IMAGE_PATH = "yd245bg.png/yd245bg.png";

    var roomConfig = {
        minBet: 200,
        maxBet: 10000,
        sliderMax: 30000,
        betPills: [200, 500, 1000, 2500, 5000, 10000]
    };

    var SUITS = [
        { key: "H", symbol: "♥", color: "#ef4444", name: "အသည်း" },
        { key: "D", symbol: "♦", color: "#ef4444", name: "ဒိုင်း" },
        { key: "C", symbol: "♣", color: "#0f172a", name: "ပန်း" },
        { key: "S", symbol: "♠", color: "#0f172a", name: "စပိတ်" }
    ];

    var RANKS = [
        { rank: 1, label: "A", val: 1 },
        { rank: 2, label: "2", val: 2 },
        { rank: 3, label: "3", val: 3 },
        { rank: 4, label: "4", val: 4 },
        { rank: 5, label: "5", val: 5 },
        { rank: 6, label: "6", val: 6 },
        { rank: 7, label: "7", val: 7 },
        { rank: 8, label: "8", val: 8 },
        { rank: 9, label: "9", val: 9 },
        { rank: 10, label: "10", val: 0 },
        { rank: 11, label: "J", val: 0 },
        { rank: 12, label: "Q", val: 0 },
        { rank: 13, label: "K", val: 0 }
    ];

    var game = {
        active: false,
        timerId: null,
        settleTimeoutId: null,
        phase: "idle", // dealer_claim | betting | player_turn | settle
        secondsLeft: 0,
        dealerClaimedBadge: false,
        selectedBet: roomConfig.minBet,
        betPlaced: false,
        cardsDealt: false,
        playerStatusText: "", // "ဖဲကြည့်နေတုန်း" | "တော်ထားသည်" | "ဆွဲထားသည်"
        pnlText: "",
        coins: 234900,
        playerHand: null,
        dealerHand: null
    };

    function formatNum(n) {
        return Math.max(0, Math.floor(Number(n) || 0)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    }

    function formatK(amt, isPos) {
        var abs = Math.abs(Math.floor(Number(amt) || 0));
        if (abs === 0) return "0";
        var k = abs / 1000;
        var s = (abs % 1000 === 0) ? String(k) : k.toFixed(1).replace(/\.0$/, "");
        return (isPos ? "+" : "-") + "k" + s;
    }

    function clampCustomBet(val) {
        var minB = Math.max(50, Number(roomConfig.minBet) || 200);
        var maxCustom = Math.max(minB, Number(roomConfig.sliderMax) || 30000);
        var num = Math.floor(Number(val) || minB);
        return Math.max(minB, Math.min(maxCustom, num));
    }

    function createShuffledDeck() {
        var deck = [];
        for (var s = 0; s < SUITS.length; s++) {
            for (var r = 0; r < RANKS.length; r++) {
                deck.push({
                    rank: RANKS[r].rank,
                    label: RANKS[r].label,
                    val: RANKS[r].val,
                    suitKey: SUITS[s].key,
                    symbol: SUITS[s].symbol,
                    color: SUITS[s].color
                });
            }
        }
        for (var i = deck.length - 1; i > 0; i--) {
            var j = Math.floor(Math.random() * (i + 1));
            var tmp = deck[i];
            deck[i] = deck[j];
            deck[j] = tmp;
        }
        return deck;
    }

    function dealRoundHands() {
        var deck = createShuffledDeck();
        var pHand = {
            cards: [deck.pop(), deck.pop()],
            extraCard: deck.pop(),
            drawn: false
        };
        var dHand = {
            cards: [deck.pop(), deck.pop()],
            extraCard: deck.pop(),
            drawn: false
        };
        if (calcScore(dHand.cards) <= 3) {
            dHand.drawn = true;
            dHand.cards.push(dHand.extraCard);
        }
        return { player: pHand, dealer: dHand };
    }

    function calcScore(cards) {
        if (!cards || !cards.length) return 0;
        var sum = 0;
        for (var i = 0; i < cards.length; i++) {
            sum += (cards[i].val || 0);
        }
        return sum % 10;
    }

    function isDo(hand) {
        if (!hand || !Array.isArray(hand.cards) || hand.cards.length !== 2 || hand.drawn) return false;
        var sc = calcScore(hand.cards);
        return sc === 8 || sc === 9;
    }

    function getScoreLabel(cards, drawn) {
        var sc = calcScore(cards);
        if (!drawn && Array.isArray(cards) && cards.length === 2 && (sc === 8 || sc === 9)) {
            return String(sc) + " ဒို";
        }
        return String(sc) + " ပေါက်";
    }

    function getMult(cards) {
        if (!Array.isArray(cards) || cards.length < 2) return 1;
        var first = cards[0].suitKey;
        for (var i = 1; i < cards.length; i++) {
            if (cards[i].suitKey !== first) return 1;
        }
        return cards.length >= 3 ? 3 : 2;
    }

    function ensureStyle() {
        var old = document.getElementById("skmBaseCleanStyle");
        if (old && old.parentNode) old.parentNode.removeChild(old);

        var st = document.createElement("style");
        st.id = "skmBaseCleanStyle";
        st.textContent = [
            "#skmBaseScreen {",
            "  display: none; position: fixed; inset: 0; z-index: 999980;",
            "  background-color: #060b19; background-image: url('" + BG_IMAGE_PATH + "');",
            "  background-size: 100% 100%; background-position: center; background-repeat: no-repeat;",
            "  color: #ffffff; overflow: hidden; user-select: none;",
            "}",
            ".skm-b-top { position: fixed; top: 8px; left: 10px; right: 10px; z-index: 999990; display: flex; justify-content: space-between; pointer-events: none; }",
            ".skm-b-back {",
            "  pointer-events: auto; background: rgba(15, 23, 42, 0.9); color: #fde047;",
            "  border: 1.5px solid #facc15; border-radius: 9px; padding: 4px 10px; font-weight: 900; font-size: 11px; cursor: pointer;",
            "}",
            "#skmBaseTimer {",
            "  position: fixed; top: 47%; left: 65%; transform: translate(-50%, -50%); z-index: 999990;",
            "  width: 50px; height: 50px; border-radius: 50%; background: rgba(15, 23, 42, 0.96); border: 2.5px solid #facc15;",
            "  display: none; flex-direction: column; align-items: center; justify-content: center; pointer-events: none;",
            "}",
            "#skmBaseTimerNum { font-size: 14px; font-weight: 900; color: #4ade80; line-height: 1.05; }",
            "#skmBaseTimerLbl { font-size: 7px; font-weight: 800; color: #fde047; margin-top: 1px; }",
            "#skmBaseClaimBox { display: none; position: fixed; top: 40%; left: 50%; transform: translate(-50%, -50%); z-index: 999990; gap: 8px; }",
            ".skm-b-claim-yes { background: #16a34a; color: #fff; border: 1.5px solid #bbf7d0; border-radius: 9px; padding: 5px 11px; font-size: 11px; font-weight: 900; cursor: pointer; }",
            ".skm-b-claim-no { background: #64748b; color: #f8fafc; border: 1.5px solid #cbd5e1; border-radius: 9px; padding: 5px 11px; font-size: 11px; font-weight: 900; cursor: pointer; }",
            "#skmBaseBetArea { display: none; position: fixed; top: 57%; left: 39%; transform: translate(-50%, -50%); z-index: 999990; align-items: center; gap: 6px; }",
            ".skm-b-bet-pills { display: flex; gap: 5px; flex-wrap: nowrap; }",
            ".skm-b-bet-pill { background: #facc15; color: #0f172a; border: 2px solid #fef08a; border-radius: 9px; padding: 5px 8px; font-size: 11px; font-weight: 900; cursor: pointer; }",
            ".skm-b-bet-pill.active { background: #22c55e; color: #fff; border-color: #fff; }",
            "#skmBaseSideBetAdjust {",
            "  display: none; position: fixed; right: 10px; bottom: 18px; z-index: 999992;",
            "  background: rgba(9, 17, 38, 0.94); border: 1.5px solid #facc15; border-radius: 11px;",
            "  padding: 5px 7px; width: 92px; flex-direction: column; align-items: center; gap: 3px; box-shadow: 0 6px 16px rgba(0, 0, 0, 0.82);",
            "}",
            ".skm-b-side-title { font-size: 8.5px; font-weight: 900; color: #fde047; text-align: center; }",
            ".skm-b-side-val { font-size: 10.5px; font-weight: 900; color: #4ade80; }",
            ".skm-b-side-slider { width: 78px; height: 14px; accent-color: #facc15; cursor: pointer; margin: 0; }",
            ".skm-b-side-row { display: flex; gap: 5px; align-items: center; }",
            ".skm-b-side-step { background: #1e293b; color: #fde047; border: 1px solid #facc15; border-radius: 6px; padding: 1px 7px; font-size: 11px; font-weight: 900; cursor: pointer; }",
            ".skm-b-side-ok { background: #16a34a; color: #fff; border: 1px solid #bbf7d0; border-radius: 6px; padding: 1px 7px; font-size: 10px; font-weight: 900; cursor: pointer; }",
            "#skmBaseCardStage {",
            "  position: fixed; top: 53%; left: 50%; transform: translate(-50%, -50%);",
            "  z-index: 999995; display: none; align-items: center; gap: 10px;",
            "}",
            "#skmBaseSmallCards {",
            "  display: flex; flex-direction: column; align-items: center; gap: 4px;",
            "}",
            ".skm-b-small-row { display: flex; gap: 6px; align-items: center; justify-content: center; }",
            ".skm-b-mini-card {",
            "  width: 38px; height: 54px; border-radius: 7px; border: 1.8px solid #facc15;",
            "  background: #ffffff; display: inline-flex; flex-direction: column; align-items: center; justify-content: center;",
            "  font-size: 13px; font-weight: 900; line-height: 1.05;",
            "  box-shadow: 0 4px 10px rgba(0, 0, 0, 0.65);",
            "}",
            ".skm-b-score-pill {",
            "  padding: 2px 9px; border-radius: 999px;",
            "  background: linear-gradient(135deg, #7c3aed, #5b21b6); color: #ffffff; font-size: 9.5px; font-weight: 900;",
            "}",
            "#skmBaseActions {",
            "  display: none; flex-direction: column; gap: 5px;",
            "}",
            ".skm-b-act {",
            "  border-radius: 8px; padding: 5px 10px; font-size: 10.5px; font-weight: 900;",
            "  cursor: pointer; border: 1.5px solid #fef08a; box-shadow: 0 4px 10px rgba(0,0,0,0.65);",
            "}",
            ".skm-b-act.draw { background: #16a34a; color: #fff; }",
            ".skm-b-act.stay { background: #eab308; color: #0f172a; }",
            "#skmBaseSeatRow {",
            "  position: fixed; top: 79%; left: 48%; transform: translate(-50%, -50%);",
            "  z-index: 999984; display: flex; align-items: center; gap: 8px; pointer-events: none;",
            "}",
            "#skmBaseSeat { display: flex; flex-direction: column; align-items: center; gap: 2px; }",
            ".skm-b-av-wrap { position: relative; width: 48px; height: 48px; border-radius: 50%; border: 2px solid #38bdf8; background: rgba(15,23,42,0.92); }",
            ".skm-b-av-wrap img { width: 100%; height: 100%; border-radius: 50%; object-fit: cover; }",
            ".skm-b-coin { padding: 2px 7px; border-radius: 7px; background: rgba(15,23,42,0.94); border: 1.5px solid #facc15; color: #fde047; font-size: 9.5px; font-weight: 900; }",
            ".skm-b-pnl { padding: 1px 7px; border-radius: 999px; font-size: 9.5px; font-weight: 900; background: linear-gradient(135deg, #facc15, #eab308); color: #1e1b4b; }",
            ".skm-b-pnl.loss { background: linear-gradient(135deg, #ef4444, #b91c1c); color: #ffffff; }",
            ".skm-b-beside-box { display: flex; flex-direction: column; align-items: flex-start; gap: 3px; }",
            ".skm-b-claim-badge { padding: 2px 8px; border-radius: 7px; background: rgba(146, 64, 14, 0.96); border: 1.5px solid #facc15; color: #fef08a; font-size: 10px; font-weight: 900; }",
            ".skm-b-bet-badge { padding: 2px 8px; border-radius: 7px; background: rgba(15, 23, 42, 0.94); border: 1.5px solid #4ade80; color: #fde047; font-size: 10px; font-weight: 900; }",
            ".skm-b-status-badge { padding: 2px 8px; border-radius: 7px; background: rgba(30, 27, 75, 0.96); border: 1.5px solid #38bdf8; color: #ffffff; font-size: 9.5px; font-weight: 900; }"
        ].join("\n");
        document.head.appendChild(st);
    }

    function syncBetControlsUi() {
        var val = clampCustomBet(game.selectedBet);
        game.selectedBet = val;

        var sideTitle = document.getElementById("skmBaseSideBetTitle");
        if (sideTitle) {
            sideTitle.textContent = "ထိုးကြေး (" + formatNum(roomConfig.minBet) + "-" + formatNum(roomConfig.sliderMax) + ")";
        }
        var sideVal = document.getElementById("skmBaseSideBetVal");
        if (sideVal) sideVal.textContent = formatNum(val);

        var slider = document.getElementById("skmBaseSideBetSlider");
        if (slider) {
            slider.min = String(roomConfig.minBet);
            slider.max = String(roomConfig.sliderMax);
            slider.value = String(val);
        }

        var pills = document.querySelectorAll("#skmBaseBetArea .skm-b-bet-pill");
        for (var i = 0; i < pills.length; i++) {
            var pVal = Number(pills[i].getAttribute("data-bet") || 0);
            if (pVal === val && game.betPlaced) pills[i].classList.add("active");
            else pills[i].classList.remove("active");
        }
        renderSeat();
    }

    function rebuildBetPillsDom() {
        var pillsWrap = document.getElementById("skmBaseBetPills");
        if (!pillsWrap) return;
        var html = "";
        for (var i = 0; i < roomConfig.betPills.length; i++) {
            var b = roomConfig.betPills[i];
            html += '<button type="button" class="skm-b-bet-pill" data-bet="' + b + '">' + formatNum(b) + "</button>";
        }
        pillsWrap.innerHTML = html;

        var pills = pillsWrap.querySelectorAll(".skm-b-bet-pill");
        for (var p = 0; p < pills.length; p++) {
            pills[p].onclick = function () {
                var amt = clampCustomBet(this.getAttribute("data-bet"));
                game.selectedBet = amt;
                game.betPlaced = true;
                syncBetControlsUi();
                if (game.phase === "betting") {
                    startPlayerTurnAfterBet();
                }
            };
        }
    }

    function updateSideBetVisibility() {
        var sideBox = document.getElementById("skmBaseSideBetAdjust");
        if (!sideBox) return;
        var show = (game.active && game.phase === "betting" && !game.betPlaced);
        sideBox.style.setProperty("display", show ? "flex" : "none", "important");
    }

    function ensureDom() {
        ensureStyle();
        var old = document.getElementById("skmBaseScreen");
        if (old && old.parentNode) old.parentNode.removeChild(old);

        var screen = document.createElement("div");
        screen.id = "skmBaseScreen";
        screen.innerHTML = [
            '<div class="skm-b-top">',
            '  <button type="button" class="skm-b-back" id="skmBaseBackBtn">← Back</button>',
            "  <div></div>",
            "</div>",
            '<div id="skmBaseTimer">',
            '  <div id="skmBaseTimerNum">5</div>',
            '  <div id="skmBaseTimerLbl">ဒိုင်ရွေး</div>',
            "</div>",
            '<div id="skmBaseClaimBox">',
            '  <button type="button" class="skm-b-claim-yes" id="skmBaseClaimYes">ဒိုင်လုမည်</button>',
            '  <button type="button" class="skm-b-claim-no" id="skmBaseClaimNo">ဒိုင်မလုပါ</button>',
            "</div>",
            '<div id="skmBaseBetArea">',
            '  <div class="skm-b-bet-pills" id="skmBaseBetPills"></div>',
            "</div>",
            '<div id="skmBaseSideBetAdjust">',
            '  <div class="skm-b-side-title" id="skmBaseSideBetTitle">ထိုးကြေး</div>',
            '  <div class="skm-b-side-val" id="skmBaseSideBetVal">200</div>',
            '  <input type="range" id="skmBaseSideBetSlider" class="skm-b-side-slider" min="' + roomConfig.minBet + '" max="' + roomConfig.sliderMax + '" step="100" value="' + game.selectedBet + '" />',
            '  <div class="skm-b-side-row">',
            '    <button type="button" class="skm-b-side-step" id="skmBaseBetMinus">-</button>',
            '    <button type="button" class="skm-b-side-step" id="skmBaseBetPlus">+</button>',
            '    <button type="button" class="skm-b-side-ok" id="skmBaseBetConfirm">ထိုး</button>',
            "  </div>",
            "</div>",
            '<div id="skmBaseCardStage">',
            '  <div id="skmBaseSmallCards"></div>',
            '  <div id="skmBaseActions"></div>',
            "</div>",
            '<div id="skmBaseSeatRow"></div>'
        ].join("\n");
        document.body.appendChild(screen);

        rebuildBetPillsDom();
        syncBetControlsUi();

        document.getElementById("skmBaseBackBtn").onclick = function () {
            window.stopShanKoeMee();
        };

        document.getElementById("skmBaseClaimYes").onclick = function () {
            game.dealerClaimedBadge = true;
            renderSeat();
        };

        document.getElementById("skmBaseClaimNo").onclick = function () {
            game.dealerClaimedBadge = false;
            var claimBox = document.getElementById("skmBaseClaimBox");
            if (claimBox) claimBox.style.setProperty("display", "none", "important");
            renderSeat();
            enterBetting();
        };

        var slider = document.getElementById("skmBaseSideBetSlider");
        if (slider) {
            slider.oninput = function () {
                game.selectedBet = clampCustomBet(slider.value);
                syncBetControlsUi();
            };
        }

        document.getElementById("skmBaseBetMinus").onclick = function () {
            game.selectedBet = clampCustomBet(game.selectedBet - 100);
            syncBetControlsUi();
        };

        document.getElementById("skmBaseBetPlus").onclick = function () {
            game.selectedBet = clampCustomBet(game.selectedBet + 100);
            syncBetControlsUi();
        };

        document.getElementById("skmBaseBetConfirm").onclick = function () {
            game.selectedBet = clampCustomBet(game.selectedBet);
            game.betPlaced = true;
            syncBetControlsUi();
            if (game.phase === "betting") {
                startPlayerTurnAfterBet();
            }
        };
    }

    function updateTimer() {
        var box = document.getElementById("skmBaseTimer");
        var num = document.getElementById("skmBaseTimerNum");
        var lbl = document.getElementById("skmBaseTimerLbl");
        if (!box || !num || !lbl) return;

        var map = {
            dealer_claim: "ဒိုင်ရွေး",
            betting: "ထိုးကြေး",
            player_turn: "ဖဲကြည့်",
            settle: "ရလဒ်"
        };
        if (game.active && game.secondsLeft > 0 && map[game.phase]) {
            box.style.setProperty("display", "flex", "important");
            num.textContent = String(game.secondsLeft);
            lbl.textContent = map[game.phase];
        } else {
            box.style.setProperty("display", "none", "important");
        }
    }

    function renderSeat() {
        var seatRow = document.getElementById("skmBaseSeatRow");
        if (!seatRow) return;

        var av = "https://cdn-icons-png.flaticon.com/512/616/616430.png";
        var avImg = document.getElementById("displayAvatar") || document.getElementById("meModalAvatar");
        if (avImg && (avImg.getAttribute("src") || avImg.src)) {
            av = avImg.getAttribute("src") || avImg.src;
        }

        var besideHtml = '<div class="skm-b-beside-box">';
        if (game.phase === "dealer_claim" && game.dealerClaimedBadge) {
            besideHtml += '<div class="skm-b-claim-badge">ဒိုင်လုပြီ</div>';
        }
        if (game.betPlaced) {
            besideHtml += '<div class="skm-b-bet-badge">ထိုး: ' + formatNum(game.selectedBet) + "</div>";
        }
        if (game.playerStatusText) {
            besideHtml += '<div class="skm-b-status-badge">' + game.playerStatusText + "</div>";
        }
        besideHtml += "</div>";

        var pnlClass = game.pnlText && game.pnlText.indexOf("-") === 0 ? "skm-b-pnl loss" : "skm-b-pnl";

        seatRow.innerHTML = [
            '<div id="skmBaseSeat">',
            game.pnlText ? '<div class="' + pnlClass + '">' + game.pnlText + "</div>" : "",
            '  <div class="skm-b-av-wrap">',
            '    <img src="' + av + '" alt="Player">',
            "  </div>",
            '  <div class="skm-b-coin">' + formatNum(game.coins) + "</div>",
            "</div>",
            besideHtml
        ].join("\n");
    }

    function renderSmallCards() {
        var stage = document.getElementById("skmBaseCardStage");
        var box = document.getElementById("skmBaseSmallCards");
        if (!stage || !box) return;

        var hand = game.playerHand;
        if (!game.active || !game.cardsDealt || !hand || !hand.cards || !hand.cards.length) {
            stage.style.setProperty("display", "none", "important");
            return;
        }

        var cards = hand.cards;
        var rowHtml = '<div class="skm-b-small-row">';
        for (var i = 0; i < cards.length; i++) {
            var cd = cards[i];
            rowHtml += '<div class="skm-b-mini-card" style="color:' + cd.color + ';">' + cd.label + "<span>" + cd.symbol + "</span></div>";
        }
        rowHtml += "</div>";

        var scorePill = '<div class="skm-b-score-pill">' + getScoreLabel(cards, !!hand.drawn) + "</div>";
        box.innerHTML = rowHtml + scorePill;

        stage.style.setProperty("z-index", "999996", "important");
        stage.style.setProperty("display", "flex", "important");
    }

    function renderActions() {
        var panel = document.getElementById("skmBaseActions");
        if (!panel) return;

        var hand = game.playerHand;
        if (game.phase !== "player_turn" || !hand || isDo(hand) || hand.drawn || game.playerStatusText === "တော်ထားသည်") {
            panel.style.setProperty("display", "none", "important");
            return;
        }

        var sc = calcScore(hand.cards);
        var btns = [];
        btns.push('<button type="button" class="skm-b-act draw" id="skmBaseDrawBtn">ဆွဲရန်</button>');
        if (sc > 3) {
            btns.push('<button type="button" class="skm-b-act stay" id="skmBaseStayBtn">တော်ရန်</button>');
        }

        panel.innerHTML = btns.join("\n");
        panel.style.setProperty("z-index", "999999", "important");
        panel.style.setProperty("display", "flex", "important");

        var drawBtn = document.getElementById("skmBaseDrawBtn");
        if (drawBtn) {
            drawBtn.onclick = function (e) {
                e.stopPropagation();
                if (hand.drawn) return;
                hand.drawn = true;
                hand.cards.push(hand.extraCard);
                game.playerStatusText = "ဆွဲထားသည်";
                renderSmallCards();
                renderActions();
                renderSeat();
            };
        }

        var stayBtn = document.getElementById("skmBaseStayBtn");
        if (stayBtn) {
            stayBtn.onclick = function (e) {
                e.stopPropagation();
                game.playerStatusText = "တော်ထားသည်";
                renderActions();
                renderSeat();
                settleRound();
            };
        }
    }

    function enterBetting() {
        game.dealerClaimedBadge = false;
        game.phase = "betting";
        game.secondsLeft = 6;
        game.betPlaced = false;
        syncBetControlsUi();

        var betArea = document.getElementById("skmBaseBetArea");
        if (betArea) betArea.style.setProperty("display", "flex", "important");
        updateSideBetVisibility();

        updateTimer();
        renderSeat();
    }

    function startPlayerTurnAfterBet() {
        if (game.phase !== "betting") return;

        var betArea = document.getElementById("skmBaseBetArea");
        if (betArea) betArea.style.setProperty("display", "none", "important");
        updateSideBetVisibility();

        var dealt = dealRoundHands();
        game.playerHand = dealt.player;
        game.dealerHand = dealt.dealer;
        game.cardsDealt = true;

        if (isDo(game.playerHand)) {
            game.playerStatusText = getScoreLabel(game.playerHand.cards, false);
            renderSeat();
            renderSmallCards();
            renderActions();
            settleRound();
            return;
        }

        game.playerStatusText = "ဖဲကြည့်နေတုန်း";
        game.phase = "player_turn";
        game.secondsLeft = 12;

        renderSeat();
        renderSmallCards();
        renderActions();
        updateTimer();
    }

    function settleRound() {
        if (game.phase === "settle") return;
        game.phase = "settle";
        game.secondsLeft = 0;

        var panel = document.getElementById("skmBaseActions");
        if (panel) panel.style.setProperty("display", "none", "important");
        updateSideBetVisibility();

        var betAmt = game.betPlaced ? clampCustomBet(game.selectedBet) : roomConfig.minBet;
        var pHand = game.playerHand;
        var dHand = game.dealerHand;

        var pDo = isDo(pHand);
        var dDo = isDo(dHand);
        var pScore = calcScore(pHand ? pHand.cards : []);
        var dScore = calcScore(dHand ? dHand.cards : []);

        var outcome = 0; // 1 = win, -1 = lose, 0 = draw
        if (pDo && !dDo) {
            outcome = 1;
        } else if (!pDo && dDo) {
            outcome = -1;
        } else if (pScore > dScore) {
            outcome = 1;
        } else if (pScore < dScore) {
            outcome = -1;
        } else {
            outcome = 0;
        }

        if (outcome === 1) {
            var winMult = getMult(pHand ? pHand.cards : []);
            var winAmt = betAmt * winMult;
            game.coins += winAmt;
            game.pnlText = formatK(winAmt, true);
        } else if (outcome === -1) {
            var loseMult = getMult(dHand ? dHand.cards : []);
            var loseAmt = Math.min(game.coins, betAmt * loseMult);
            game.coins -= loseAmt;
            game.pnlText = loseAmt > 0 ? formatK(loseAmt, false) : "0";
        } else {
            game.pnlText = "0";
        }

        renderSeat();
        renderSmallCards();
        updateTimer();

        if (game.settleTimeoutId) clearTimeout(game.settleTimeoutId);
        game.settleTimeoutId = setTimeout(function () {
            if (!game.active) return;
            startRound();
        }, 1600);
    }

    function startRound() {
        if (game.settleTimeoutId) {
            clearTimeout(game.settleTimeoutId);
            game.settleTimeoutId = null;
        }

        game.phase = "dealer_claim";
        game.secondsLeft = 5;
        game.dealerClaimedBadge = false;
        game.betPlaced = false;
        game.cardsDealt = false;
        game.playerStatusText = "";
        game.pnlText = "";
        game.playerHand = null;
        game.dealerHand = null;

        var betArea = document.getElementById("skmBaseBetArea");
        if (betArea) betArea.style.setProperty("display", "none", "important");
        var stage = document.getElementById("skmBaseCardStage");
        if (stage) stage.style.setProperty("display", "none", "important");
        var panel = document.getElementById("skmBaseActions");
        if (panel) panel.style.setProperty("display", "none", "important");
        updateSideBetVisibility();

        var claimBox = document.getElementById("skmBaseClaimBox");
        if (claimBox) claimBox.style.setProperty("display", "flex", "important");

        renderSeat();
        updateTimer();

        if (game.timerId) clearInterval(game.timerId);
        game.timerId = setInterval(function () {
            if (!game.active) return;
            if (game.secondsLeft <= 0) return;
            game.secondsLeft -= 1;
            updateTimer();

            if (game.secondsLeft <= 0) {
                if (game.phase === "dealer_claim") {
                    if (claimBox) claimBox.style.setProperty("display", "none", "important");
                    enterBetting();
                } else if (game.phase === "betting") {
                    startPlayerTurnAfterBet();
                } else if (game.phase === "player_turn") {
                    settleRound();
                }
            }
        }, 1000);
    }

    window.setShanKoeMeeRoom = function (cfg) {
        if (!cfg || typeof cfg !== "object") return;
        if (typeof cfg.minBet === "number") roomConfig.minBet = Math.max(50, Math.floor(cfg.minBet));
        if (typeof cfg.maxBet === "number") roomConfig.maxBet = Math.max(roomConfig.minBet, Math.floor(cfg.maxBet));
        if (typeof cfg.sliderMax === "number") {
            roomConfig.sliderMax = Math.max(roomConfig.maxBet, Math.floor(cfg.sliderMax));
        } else {
            roomConfig.sliderMax = roomConfig.maxBet * 3;
        }
        if (Array.isArray(cfg.betPills) && cfg.betPills.length) {
            roomConfig.betPills = cfg.betPills.slice();
        }
        game.selectedBet = roomConfig.minBet;
        if (document.getElementById("skmBaseScreen")) {
            rebuildBetPillsDom();
            syncBetControlsUi();
        }
    };

    window.startShanKoeMee = function () {
        game.active = false;
        if (game.timerId) {
            clearInterval(game.timerId);
            game.timerId = null;
        }
        if (game.settleTimeoutId) {
            clearTimeout(game.settleTimeoutId);
            game.settleTimeoutId = null;
        }

        ensureDom();
        game.active = true;
        var el = document.getElementById("skmBaseScreen");
        if (el) el.style.setProperty("display", "block", "important");
        startRound();
    };

    window.stopShanKoeMee = function () {
        game.active = false;
        if (game.timerId) {
            clearInterval(game.timerId);
            game.timerId = null;
        }
        if (game.settleTimeoutId) {
            clearTimeout(game.settleTimeoutId);
            game.settleTimeoutId = null;
        }
        updateSideBetVisibility();
        var el = document.getElementById("skmBaseScreen");
        if (el) el.style.setProperty("display", "none", "important");
    };
})();
