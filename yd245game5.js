(function () {
    var BG_IMAGE_PATH = "yd245bg.png/yd245bg.png";
    var STAGE1_START_COINS = 5000;
    var STAGE2_START_COINS = 30000;
    var MAX_ROUNDS = 6;
    var STAGE1_AUTO_BONUS = 1000;
    var STAGE1_QUEUE_ROUNDS = 30;
    var STAGE2_QUEUE_ROUNDS = 6;
    var MIN_REGISTERED_PLAYERS = 50;
    var ENTRY_FEE_PER_PLAYER = 10000;
    var REFUND_AMOUNT_PER_PLAYER = 10000;

    var LOBBY_STATE_KEY = "yd245_tournament_lobby_state_v1";
    var MAIL_STORAGE_KEY = "yd245_player_mail_inbox_v1";

    var SEAT_LAYOUTS = [
        { posClass: "seat-bot-left", top: "78%", left: "39%" }
    ];

    var REVEAL_CARD_ANCHORS = [
        { top: "70%", left: "55%" }
    ];

    var GALLERY_PROFILES = [
        "https://cdn-icons-png.flaticon.com/512/616/616430.png"
    ];

    var SUITS = [
        { key: "H", symbol: "", color: "#ef4444", name: "အသည်း" },
        { key: "D", symbol: "", color: "#ef4444", name: "ဒိုင်း" },
        { key: "C", symbol: "", color: "#0f172a", name: "ပန်း" },
        { key: "S", symbol: "", color: "#0f172a", name: "စပိတ်" }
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

    var BET_AMOUNTS = [300, 600, 900, 1100, 1500];
    var regNoticeTimer = null;
    var regNoticeMessage = "";
    var rulesModalOpen = false;
    var rulesModalFeedback = "";
    var rulesModalFeedbackType = ""; // "ok" | "err"

    function computePoolFromCount(count) {
        var c = Math.max(0, Math.floor(Number(count) || 0));
        return c * ENTRY_FEE_PER_PLAYER;
    }

    function loadLobbyState() {
        try {
            var raw = localStorage.getItem(LOBBY_STATE_KEY);
            if (raw) {
                var parsed = JSON.parse(raw);
                if (parsed && typeof parsed === "object") {
                    var regCount = typeof parsed.registeredCount === "number"
                        ? Math.max(0, Math.floor(parsed.registeredCount))
                        : 0;
                    return {
                        prizePool: computePoolFromCount(regCount),
                        registeredCount: regCount,
                        selfRegistered: !!parsed.selfRegistered,
                        matchStarted: !!parsed.matchStarted,
                        matchFinished: !!parsed.matchFinished,
                        winnerId: parsed.winnerId || "**",
                        winnerPrizeK: parsed.winnerPrizeK || "***",
                        winnerRank: parsed.winnerRank || "***",
                        selfId: parsed.selfId || "**",
                        selfPrizeK: parsed.selfPrizeK || "***",
                        selfRank: parsed.selfRank || "***",
                        nextScheduleTime: parsed.nextScheduleTime || "6:30 pm",
                        insufficientExpiresAt: typeof parsed.insufficientExpiresAt === "number" ? parsed.insufficientExpiresAt : 0,
                        refundPendingOnExpire: !!parsed.refundPendingOnExpire,
                        lastCheckedCycleKey: parsed.lastCheckedCycleKey || ""
                    };
                }
            }
        } catch (e) {}
        return {
            prizePool: 0,
            registeredCount: 0,
            selfRegistered: false,
            matchStarted: false,
            matchFinished: false,
            winnerId: "**",
            winnerPrizeK: "***",
            winnerRank: "***",
            selfId: "**",
            selfPrizeK: "***",
            selfRank: "***",
            nextScheduleTime: "6:30 pm",
            insufficientExpiresAt: 0,
            refundPendingOnExpire: false,
            lastCheckedCycleKey: ""
        };
    }

    var lobbyState = loadLobbyState();

    function saveLobbyState() {
        try {
            lobbyState.registeredCount = Math.max(0, Math.floor(Number(lobbyState.registeredCount) || 0));
            lobbyState.prizePool = computePoolFromCount(lobbyState.registeredCount);
            localStorage.setItem(LOBBY_STATE_KEY, JSON.stringify(lobbyState));
        } catch (e) {}
    }

    function addBalanceToUi(amount) {
        var addVal = Math.max(0, Math.floor(Number(amount) || 0));
        if (addVal <= 0) return;
        if (typeof window.yd245CreditAccountCoins === "function") {
            try {
                window.yd245CreditAccountCoins(addVal, "tournament_reward");
            } catch (e) {}
        }
        var balIds = ["displayCoins", "userCoins", "meModalCoins", "accountBalance", "headerBalance"];
        for (var i = 0; i < balIds.length; i++) {
            var el = document.getElementById(balIds[i]);
            if (el && el.textContent) {
                var currentNum = parseInt(el.textContent.replace(/[^\d-]/g, ""), 10);
                if (!isNaN(currentNum)) {
                    var nextNum = currentNum + addVal;
                    el.textContent = nextNum.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
                }
            }
        }
    }

    function appendPlayerMail(titleText, bodyText, amount) {
        try {
            var raw = localStorage.getItem(MAIL_STORAGE_KEY);
            var list = raw ? JSON.parse(raw) : [];
            if (!Array.isArray(list)) list = [];
            list.unshift({
                id: "mail_" + Date.now() + "_" + Math.floor(Math.random() * 1000),
                title: titleText || "ပြိုင်ပွဲ ဆုကြေး",
                body: bodyText || "",
                amount: Number(amount) || 0,
                read: false,
                createdAt: new Date().toISOString()
            });
            localStorage.setItem(MAIL_STORAGE_KEY, JSON.stringify(list));
        } catch (e) {}
    }

    function creditAccountBalanceAndMail(amount, rankOrLabel, customTitle, customBody) {
        var amt = Math.max(0, Math.floor(Number(amount) || 0));
        addBalanceToUi(amt);
        var title = customTitle || ("ပြိုင်ပွဲ အဆင့် " + String(rankOrLabel || 1) + " ဆုကြေး");
        var body = customBody || ("ပြိုင်ပွဲဆုကြေးငွေ လက်ခံရရှိပါသည်။\n\nဆုကြေး     " + formatKAmountNoSign(amt));
        appendPlayerMail(title, body, amt);
    }

    function removeFloatingLobbyButton() {
        var floatingBtn = document.getElementById("yd245LobbyStatusActionBtn");
        if (floatingBtn && floatingBtn.parentNode) {
            floatingBtn.parentNode.removeChild(floatingBtn);
        }
    }

    function removeYellowPlayButton() {
        var candidates = document.querySelectorAll("button, a, div, span");
        for (var i = 0; i < candidates.length; i++) {
            var el = candidates[i];
            if (!el || !el.parentNode) continue;
            if (
                el.id === "yd245LobbyRegActionBtn" ||
                el.id === "yd245TournamentArenaScreen" ||
                el.id === "yd245TournamentRegModal" ||
                el.id === "yd245TournamentRulesConfirmModal" ||
                el.id === "yd245TournamentLoadingOverlay"
            ) continue;
            var txt = (el.textContent || "").replace(/\s+/g, "").trim();
            if (txt === "ကစားမည်") {
                el.parentNode.removeChild(el);
            }
        }
    }

    function findTournamentLobbyCard(el) {
        var cur = el;
        var steps = 0;
        while (cur && cur !== document.body && steps < 5) {
            var txt = (cur.textContent || "").replace(/\s+/g, "").trim();
            if (txt === "ပြိုင်ပွဲ") {
                return cur;
            }
            cur = cur.parentElement;
            steps++;
        }
        return null;
    }

    function bindTournamentCardClick() {
        if (!document.body || document.body.getAttribute("data-yd245-tourney-card-bound")) return;
        document.body.setAttribute("data-yd245-tourney-card-bound", "1");

        document.addEventListener("click", function (ev) {
            var target = ev.target;
            if (!target) return;
            if (target.closest && (
                target.closest("#yd245TournamentArenaScreen") ||
                target.closest("#yd245TournamentRegModal") ||
                target.closest("#yd245TournamentRulesConfirmModal") ||
                target.closest("#yd245TournamentLoadingOverlay")
            )) return;

            var card = findTournamentLobbyCard(target);
            if (card && typeof window.openYd245TournamentWithLoader === "function") {
                window.openYd245TournamentWithLoader();
            }
        }, false);
    }

    function isWithin630To635(nowDate) {
        var d = nowDate || new Date();
        var secOfDay = d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds();
        var start630 = 18 * 3600 + 30 * 60;
        var end635 = 18 * 3600 + 35 * 60;
        return secOfDay >= start630 && secOfDay < end635;
    }

    function getSecondsUntilNext630PM(nowDate) {
        var d = nowDate || new Date();
        var target = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 18, 30, 0, 0);
        if (d.getTime() >= target.getTime()) {
            target.setDate(target.getDate() + 1);
        }
        return Math.max(0, Math.floor((target.getTime() - d.getTime()) / 1000));
    }

    function formatHMS(totalSec) {
        var s = Math.max(0, Math.floor(Number(totalSec) || 0));
        var hrs = Math.floor(s / 3600);
        var mins = Math.floor((s % 3600) / 60);
        var secs = s % 60;
        var hStr = (hrs < 10 ? "0" : "") + String(hrs);
        var mStr = (mins < 10 ? "0" : "") + String(mins);
        var sStr = (secs < 10 ? "0" : "") + String(secs);
        return hStr + ":" + mStr + ":" + sStr;
    }

    function formatPoolNum(n) {
        var val = Math.max(0, Math.floor(Number(n) || 0));
        return String(val);
    }

    function formatKAmountNoSign(rawAmount) {
        var absVal = Math.abs(Math.floor(Number(rawAmount) || 0));
        if (absVal <= 0) return "k0";
        var kVal = absVal / 1000;
        var numStr = (absVal % 1000 === 0) ? String(kVal) : kVal.toFixed(1).replace(/\.0$/, "");
        return "k" + numStr;
    }

    function formatLowerK(rawAmount, isPositive) {
        var absVal = Math.abs(Number(rawAmount) || 0);
        var kVal = absVal / 1000;
        var numStr = (absVal % 1000 === 0) ? String(kVal) : kVal.toFixed(1).replace(/\.0$/, "");
        var sign = isPositive ? "+" : "-";
        return sign + "k" + numStr;
    }

    function maskIdLast3(rawId) {
        var str = String(rawId || "").replace(/\s+/g, "");
        if (!str || str === "**") return "**";
        var last3 = str.slice(-3);
        if (last3.length < 3) last3 = ("000" + last3).slice(-3);
        return "***" + last3;
    }

    function resolveGameAccountId() {
        var idEls = ["displayId", "meModalId", "bbUserId", "lobbySelfId"];
        for (var i = 0; i < idEls.length; i++) {
            var el = document.getElementById(idEls[i]);
            if (el && el.textContent) {
                var clean = el.textContent.replace(/^UID:\s*/i, "").replace(/^ID:\s*/i, "").trim();
                if (clean && clean !== "**") return clean;
            }
        }
        return "17651668";
    }

    function resolveSelfAvatar() {
        var imgIds = ["displayAvatar", "meModalAvatar", "bbUserAvatar"];
        for (var i = 0; i < imgIds.length; i++) {
            var el = document.getElementById(imgIds[i]);
            if (el) {
                var src = (el.getAttribute("src") || el.src || "").trim();
                if (src) return src;
            }
        }
        return GALLERY_PROFILES[0];
    }

    function getAccountBalanceValue() {
        if (typeof window.yd245GetAccountCoins === "function") {
            try {
                var v = parseInt(String(window.yd245GetAccountCoins()).replace(/[^\d-]/g, ""), 10);
                if (!isNaN(v)) return v;
            } catch (e) {}
        }
        var balIds = ["displayCoins", "userCoins", "meModalCoins", "accountBalance", "headerBalance"];
        for (var i = 0; i < balIds.length; i++) {
            var el = document.getElementById(balIds[i]);
            if (el && el.textContent) {
                var currentNum = parseInt(el.textContent.replace(/[^\d-]/g, ""), 10);
                if (!isNaN(currentNum)) return currentNum;
            }
        }
        return null;
    }

    function deductAccountBalanceForEntry(feeAmt) {
        var amt = Math.max(0, Math.floor(Number(feeAmt) || 0));
        if (amt <= 0) return { ok: true, balance: 0 };

        var knownBal = getAccountBalanceValue();
        if (typeof knownBal === "number" && knownBal < amt) {
            return { ok: false, balance: knownBal };
        }

        if (typeof window.yd245DeductAccountCoins === "function") {
            var customOk = !!window.yd245DeductAccountCoins(amt, "tournament_register");
            return { ok: customOk };
        }

        var balIds = ["displayCoins", "userCoins", "meModalCoins", "accountBalance", "headerBalance"];
        for (var i = 0; i < balIds.length; i++) {
            var el = document.getElementById(balIds[i]);
            if (el && el.textContent) {
                var currentNum = parseInt(el.textContent.replace(/[^\d-]/g, ""), 10);
                if (!isNaN(currentNum)) {
                    if (currentNum < amt) {
                        return { ok: false, balance: currentNum };
                    }
                    var nextNum = currentNum - amt;
                    el.textContent = nextNum.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
                    return { ok: true, balance: nextNum };
                }
            }
        }
        return { ok: true, balance: 0 };
    }

    function showRegNotice(msg) {
        regNoticeMessage = msg || "";
        if (regNoticeTimer) {
            clearTimeout(regNoticeTimer);
            regNoticeTimer = null;
        }
        renderTournamentRegModal();
        if (regNoticeMessage) {
            regNoticeTimer = setTimeout(function () {
                regNoticeMessage = "";
                renderTournamentRegModal();
            }, 3500);
        }
    }

    window.yd245OpenRulesConfirmModal = function () {
        if (lobbyState.selfRegistered) {
            renderTournamentRegModal();
            syncLobbyUi();
            return;
        }
        if (lobbyState.matchStarted && !lobbyState.matchFinished) {
            renderTournamentRegModal();
            syncLobbyUi();
            return;
        }
        rulesModalOpen = true;
        rulesModalFeedback = "";
        rulesModalFeedbackType = "";
        renderRulesConfirmModal();
    };

    window.yd245CloseRulesConfirmModal = function () {
        rulesModalOpen = false;
        rulesModalFeedback = "";
        rulesModalFeedbackType = "";
        renderRulesConfirmModal();
    };

    window.yd245ConfirmEntryFromRulesModal = function () {
        if (lobbyState.selfRegistered) {
            rulesModalFeedback = "စရင်းသွင်းပြီးပါပြီ";
            rulesModalFeedbackType = "ok";
            renderRulesConfirmModal();
            return;
        }

        var res = deductAccountBalanceForEntry(ENTRY_FEE_PER_PLAYER);
        if (!res.ok) {
            rulesModalFeedback = "လက်ကျန်ငွေမလောက်ပါ";
            rulesModalFeedbackType = "err";
            renderRulesConfirmModal();
            return;
        }

        regNoticeMessage = "";
        lobbyState.selfRegistered = true;
        lobbyState.matchFinished = false;
        lobbyState.registeredCount = Math.max(0, Math.floor(Number(lobbyState.registeredCount) || 0)) + 1;
        lobbyState.prizePool = computePoolFromCount(lobbyState.registeredCount);
        lobbyState.selfId = maskIdLast3(resolveGameAccountId());

        saveLobbyState();
        rulesModalFeedback = "စရင်းသွင်းပြီးပါပြီ";
        rulesModalFeedbackType = "ok";
        renderRulesConfirmModal();
        renderTournamentRegModal();
        syncLobbyUi();

        setTimeout(function () {
            if (rulesModalOpen) {
                rulesModalOpen = false;
                rulesModalFeedback = "";
                rulesModalFeedbackType = "";
                renderRulesConfirmModal();
            }
        }, 1100);
    };

    window.yd245RegisterTournament = function () {
        window.yd245OpenRulesConfirmModal();
    };

    function ensureRegModalDom() {
        ensureRegModalStyles();
        if (!document.getElementById("yd245TournamentLoadingOverlay")) {
            var loader = document.createElement("div");
            loader.id = "yd245TournamentLoadingOverlay";
            loader.innerHTML = [
                '<div class="yd245-loader-card">',
                '  <div class="yd245-loader-title">ပြိုင်ပွဲ Lobby ဝင်ရောက်နေပါသည်...</div>',
                '  <div class="yd245-loader-track"><div id="yd245LoaderFill" class="yd245-loader-fill"></div></div>',
                '  <div id="yd245LoaderPct" class="yd245-loader-pct">1%</div>',
                '</div>'
            ].join("\n");
            document.body.appendChild(loader);
        }
        if (!document.getElementById("yd245TournamentRegModal")) {
            var modal = document.createElement("div");
            modal.id = "yd245TournamentRegModal";
            document.body.appendChild(modal);
        }
        if (!document.getElementById("yd245TournamentRulesConfirmModal")) {
            var rulesModal = document.createElement("div");
            rulesModal.id = "yd245TournamentRulesConfirmModal";
            document.body.appendChild(rulesModal);
        }
    }

    function renderRulesConfirmModal() {
        ensureRegModalDom();
        var el = document.getElementById("yd245TournamentRulesConfirmModal");
        if (!el) return;
        if (!rulesModalOpen) {
            el.style.display = "none";
            return;
        }

        var balVal = getAccountBalanceValue();
        var balText = (typeof balVal === "number") ? formatNum(balVal) : "-";

        var fbHtml = "";
        if (rulesModalFeedback) {
            var fbCls = rulesModalFeedbackType === "ok" ? "yd245-rules-fb ok" : "yd245-rules-fb err";
            fbHtml = '<div class="' + fbCls + '">' + rulesModalFeedback + '</div>';
        }

        var actionBtnHtml = lobbyState.selfRegistered
            ? '<button type="button" class="yd245-rules-submit-btn done" disabled>စရင်းသွင်းပြီးပါပြီ</button>'
            : '<button type="button" class="yd245-rules-submit-btn" onclick="window.yd245ConfirmEntryFromRulesModal()">စရင်းသွင်းရန် 10000</button>';

        el.innerHTML = [
            '<div class="yd245-rules-card">',
            '  <div class="yd245-rules-top">',
            '    <div class="yd245-rules-main-title">ပြိုင်ပွဲ စည်းမျဉ်း</div>',
            '    <button type="button" class="yd245-rules-close" onclick="window.yd245CloseRulesConfirmModal()">ပိတ်ရန်</button>',
            '  </div>',
            '  <div class="yd245-rules-sec-title">ပြိုင်ပွဲ ကစားပုံ</div>',
            '  <div class="yd245-rules-sec-text">လူကြီးမင်းများသည် ကစားပွဲ 18 ပွဲကစားရမာဖြစ်ပြီး ကစားပွဲ 6ပွဲ ပြီးတိုင်း အဆင့် တက်ပါမည် အဆင့် 3ဆင့် ကစားရပါမည်။</div>',
            '  <div class="yd245-rules-sec-title">ဆုကြေးငွေ</div>',
            '  <div class="yd245-rules-sec-text">လူကြီးမင်း နံပက် 1 ဆုကြေးငွေ တစ်ဦးထဲသာ အပြည့်အဝ ပေးထားသည် ပြိုင်ပွဲ ဤ စရင်းသွင်းငွေ 90% တိတိ ကို ပြန်လည်ပေးသွားပါမည်။ ပြိုင်ပွဲ ပြီးချိန် နောက် 5မိနစ်အတွင်း ဆုကြေးငွေကို တိုက်ရိုက်ထည့်ပေးမည်</div>',
            '  <div class="yd245-rules-sec-title">ကစားချိန်</div>',
            '  <div class="yd245-rules-sec-text">ကစားပွဲစတင်ချိန်သည် ညနေ 6:30 သာဖြစ်သည် ကစားပွဲ မစခင် 5မိနစ် အလို ဂိမ်းထဲမှာ ကြိုစောင့်နေပေးမို့ မေတ္တာရပ်ခံပါတယ်</div>',
            '  <div class="yd245-rules-bal-row"><span>လက်ကျန်ငွေ</span><strong>' + balText + '</strong></div>',
            fbHtml,
            actionBtnHtml,
            '</div>'
        ].join("\n");
        el.style.display = "flex";
    }

    function renderTournamentRegModal() {
        ensureRegModalDom();
        var modal = document.getElementById("yd245TournamentRegModal");
        if (!modal) return;
        if (!isRegModalOpen()) return;

        var regCount = Math.max(0, Math.floor(Number(lobbyState.registeredCount) || 0));
        var poolAmt = computePoolFromCount(regCount);

        var errHtml = regNoticeMessage
            ? '<div class="yd245-reg-error-box">' + regNoticeMessage + '</div>'
            : "";

        var btnHtml = "";
        if (lobbyState.matchStarted && !lobbyState.matchFinished && lobbyState.selfRegistered) {
            btnHtml = '<button type="button" class="yd245-reg-primary-btn btn-join" onclick="window.closeYd245TournamentRegister(); window.openYd245TournamentArena();">ပြိုင်ပွဲဝင်ရန်</button>';
        } else if (lobbyState.selfRegistered) {
            btnHtml = '<button type="button" class="yd245-reg-primary-btn btn-registered" disabled>စရင်းသွင်းပြီးပါပြီ</button>';
        } else {
            btnHtml = '<button type="button" class="yd245-reg-primary-btn btn-register" onclick="window.yd245OpenRulesConfirmModal()">စရင်းသွင်းရန် (10,000)</button>';
        }

        modal.innerHTML = [
            '<div class="yd245-reg-card">',
            '  <div class="yd245-reg-header">',
            '    <div class="yd245-reg-title">YD245 ပြိုင်ပွဲ</div>',
            '    <button type="button" class="yd245-reg-close" onclick="window.closeYd245TournamentRegister()">ပိတ်ရန်</button>',
            '  </div>',
            '  <div class="yd245-reg-stats">',
            '    <div class="yd245-reg-stat-box">',
            '      <div class="yd245-reg-stat-label">ဆုကြေး Pool</div>',
            '      <div class="yd245-reg-stat-val">' + formatPoolNum(poolAmt) + '</div>',
            '    </div>',
            '    <div class="yd245-reg-stat-box">',
            '      <div class="yd245-reg-stat-label">စရင်းသွင်းသူ</div>',
            '      <div class="yd245-reg-stat-val">' + String(regCount) + '</div>',
            '    </div>',
            '    <div class="yd245-reg-stat-box">',
            '      <div class="yd245-reg-stat-label">မိမိ ID</div>',
            '      <div class="yd245-reg-stat-val">' + (lobbyState.selfId || "**") + '</div>',
            '    </div>',
            '    <div class="yd245-reg-stat-box">',
            '      <div class="yd245-reg-stat-label">မိမိ အဆင့် / ဆု</div>',
            '      <div class="yd245-reg-stat-val">' + (lobbyState.selfRank || "***") + ' / ' + (lobbyState.selfPrizeK || "***") + '</div>',
            '    </div>',
            '  </div>',
            '  <div class="yd245-reg-winner-panel">',
            '    <div class="yd245-reg-winner-heading">ယခင် အဆင့် (1) ချန်ပီယံ</div>',
            '    <div class="yd245-reg-winner-row">',
            '      <span>ID: ' + (lobbyState.winnerId || "**") + ' (' + (lobbyState.winnerRank || "***") + ')</span>',
            '      <span class="yd245-reg-winner-prize">' + (lobbyState.winnerPrizeK || "***") + '</span>',
            '    </div>',
            '  </div>',
            errHtml,
            btnHtml,
            '</div>'
        ].join("\n");

        if (rulesModalOpen) {
            renderRulesConfirmModal();
        }
    }

    window.openYd245TournamentRegister = function () {
        ensureRegModalDom();
        var modal = document.getElementById("yd245TournamentRegModal");
        if (!modal) return;
        modal.style.display = "flex";
        if (document.body) document.body.classList.add("yd245-tourney-modal-open");
        setHostBottomBarsVisible(false);
        renderTournamentRegModal();
        evaluateSixThirtySchedule(new Date());
    };

    window.closeYd245TournamentRegister = function () {
        rulesModalOpen = false;
        rulesModalFeedback = "";
        rulesModalFeedbackType = "";
        var rulesEl = document.getElementById("yd245TournamentRulesConfirmModal");
        if (rulesEl) rulesEl.style.display = "none";

        var modal = document.getElementById("yd245TournamentRegModal");
        if (modal) modal.style.display = "none";
        if (document.body) document.body.classList.remove("yd245-tourney-modal-open");
        if (!tournamentState.active) {
            setHostBottomBarsVisible(true);
        }
        evaluateSixThirtySchedule(new Date());
    };

    window.openYd245TournamentWithLoader = function () {
        ensureRegModalDom();
        var loader = document.getElementById("yd245TournamentLoadingOverlay");
        var fill = document.getElementById("yd245LoaderFill");
        var pctEl = document.getElementById("yd245LoaderPct");
        if (!loader || !fill || !pctEl) {
            window.openYd245TournamentRegister();
            return;
        }
        setHostBottomBarsVisible(false);
        loader.style.display = "flex";
        var pct = 1;
        fill.style.width = "1%";
        pctEl.textContent = "1%";

        var stepTimer = setInterval(function () {
            pct += 14;
            if (pct >= 100) pct = 100;
            fill.style.width = pct + "%";
            pctEl.textContent = pct + "%";
            if (pct >= 100) {
                clearInterval(stepTimer);
                setTimeout(function () {
                    loader.style.display = "none";
                    window.openYd245TournamentRegister();
                }, 120);
            }
        }, 45);
    };

    function isHostBottomBarElement(el) {
        if (!el) return false;
        if (
            el.id === "yd245TournamentArenaScreen" ||
            el.id === "yd245TournamentRegModal" ||
            el.id === "yd245TournamentRulesConfirmModal" ||
            el.id === "yd245TournamentLoadingOverlay" ||
            (el.closest && (
                el.closest("#yd245TournamentArenaScreen") ||
                el.closest("#yd245TournamentRegModal") ||
                el.closest("#yd245TournamentRulesConfirmModal") ||
                el.closest("#yd245TournamentLoadingOverlay")
            ))
        ) return false;

        var txt = (el.textContent || "").replace(/\s+/g, "").trim();
        if (txt === "Appဒေါင်းရန်") return true;
        if (txt.indexOf("ထွက်ရန်") !== -1 && txt.indexOf("ငွေသွင်း") !== -1 && txt.indexOf("အေးဂျင့်") !== -1 && txt.length < 90) {
            return true;
        }

        var style = window.getComputedStyle ? window.getComputedStyle(el) : null;
        if (style && (style.position === "fixed" || style.position === "sticky")) {
            var rect = el.getBoundingClientRect();
            if (rect.top > window.innerHeight * 0.72 && rect.height > 28 && rect.height < 150) {
                return true;
            }
        }
        return false;
    }

    function setHostBottomBarsVisible(visible) {
        var nodes = document.querySelectorAll("div, nav, footer, section, button, a");
        for (var i = 0; i < nodes.length; i++) {
            var el = nodes[i];
            if (!isHostBottomBarElement(el)) continue;
            if (!visible) {
                if (!el.hasAttribute("data-yd245-orig-display")) {
                    el.setAttribute("data-yd245-orig-display", el.style.display || "");
                }
                el.style.setProperty("display", "none", "important");
            } else if (el.hasAttribute("data-yd245-orig-display")) {
                var orig = el.getAttribute("data-yd245-orig-display");
                el.style.display = orig;
                el.removeAttribute("data-yd245-orig-display");
            }
        }
    }

    function ensureRegModalStyles() {
        if (document.getElementById("yd245RegModalStyle")) return;
        var st = document.createElement("style");
        st.id = "yd245RegModalStyle";
        st.textContent = [
            "body.yd245-tourney-modal-open .bottom-nav,",
            "body.yd245-tourney-modal-open .footer-bar,",
            "body.yd245-tourney-modal-open .floating-download-btn,",
            "body.yd245-tourney-modal-open #bottomBar,",
            "body.yd245-tourney-modal-open #footerNav,",
            "body.yd245-tourney-modal-open #downloadAppBtn,",
            "body.yd245-tourney-modal-open #appDownloadBtn,",
            "body.yd245-arena-open .bottom-nav,",
            "body.yd245-arena-open .footer-bar,",
            "body.yd245-arena-open .floating-download-btn,",
            "body.yd245-arena-open #bottomBar,",
            "body.yd245-arena-open #footerNav,",
            "body.yd245-arena-open #downloadAppBtn,",
            "body.yd245-arena-open #appDownloadBtn,",
            "body.yd245-arena-open [data-arena-hide] {",
            "  display: none !important;",
            "  visibility: hidden !important;",
            "  pointer-events: none !important;",
            "}",
            "#yd245TournamentLoadingOverlay {",
            "  display: none;",
            "  position: fixed;",
            "  inset: 0;",
            "  z-index: 2147482900;",
            "  background: radial-gradient(circle at top, #991b1b, #450a0a 62%, #180404);",
            "  align-items: center;",
            "  justify-content: center;",
            "  padding: 20px;",
            "  pointer-events: auto;",
            "}",
            ".yd245-loader-card {",
            "  width: 100%;",
            "  max-width: 320px;",
            "  text-align: center;",
            "}",
            ".yd245-loader-title {",
            "  font-size: 15px;",
            "  font-weight: 900;",
            "  color: #fde047;",
            "  margin-bottom: 10px;",
            "}",
            ".yd245-loader-track {",
            "  width: 100%;",
            "  height: 16px;",
            "  border-radius: 999px;",
            "  background: rgba(24, 4, 4, 0.92);",
            "  border: 1.5px solid #facc15;",
            "  overflow: hidden;",
            "  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.8);",
            "}",
            ".yd245-loader-fill {",
            "  width: 1%;",
            "  height: 100%;",
            "  background: linear-gradient(90deg, #dc2626, #f97316, #facc15);",
            "  transition: width 0.05s linear;",
            "}",
            ".yd245-loader-pct {",
            "  margin-top: 8px;",
            "  font-size: 14px;",
            "  font-weight: 900;",
            "  color: #ffffff;",
            "}",
            "#yd245TournamentRegModal {",
            "  display: none;",
            "  position: fixed;",
            "  inset: 0;",
            "  width: 100vw;",
            "  height: 100vh;",
            "  z-index: 2147482850;",
            "  background: radial-gradient(circle at top, #991b1b, #450a0a 62%, #180404);",
            "  align-items: center;",
            "  justify-content: center;",
            "  padding: 12px 12px 68px 12px;",
            "  overflow-y: auto;",
            "  pointer-events: auto;",
            "}",
            ".yd245-reg-card {",
            "  position: relative;",
            "  width: 100%;",
            "  max-width: 360px;",
            "  max-height: 88vh;",
            "  overflow-y: auto;",
            "  background: linear-gradient(165deg, #b91c1c 0%, #6b0f0f 48%, #260606 100%);",
            "  border: 2px solid #facc15;",
            "  border-radius: 20px;",
            "  padding: 14px 15px;",
            "  color: #ffffff;",
            "  box-shadow: 0 18px 44px rgba(0, 0, 0, 0.92), inset 0 1px 0 rgba(254, 240, 138, 0.35);",
            "}",
            ".yd245-reg-header {",
            "  display: flex;",
            "  align-items: center;",
            "  justify-content: space-between;",
            "  margin-bottom: 10px;",
            "}",
            ".yd245-reg-title {",
            "  font-size: 15.5px;",
            "  font-weight: 900;",
            "  color: #fde047;",
            "}",
            ".yd245-reg-close {",
            "  background: rgba(69, 10, 10, 0.95);",
            "  color: #fef08a;",
            "  border: 1px solid #facc15;",
            "  border-radius: 9px;",
            "  padding: 4px 11px;",
            "  font-size: 11px;",
            "  font-weight: 800;",
            "  cursor: pointer;",
            "}",
            ".yd245-reg-stats {",
            "  display: grid;",
            "  grid-template-columns: 1fr 1fr;",
            "  gap: 7px;",
            "  margin-bottom: 8px;",
            "}",
            ".yd245-reg-stat-box {",
            "  background: linear-gradient(155deg, rgba(127, 29, 29, 0.85), rgba(28, 5, 5, 0.92));",
            "  border: 1px solid rgba(250, 204, 21, 0.65);",
            "  border-radius: 12px;",
            "  padding: 7px 8px;",
            "  text-align: center;",
            "}",
            ".yd245-reg-stat-label {",
            "  font-size: 9.5px;",
            "  color: #fecaca;",
            "  font-weight: 700;",
            "}",
            ".yd245-reg-stat-val {",
            "  margin-top: 2px;",
            "  font-size: 13px;",
            "  font-weight: 900;",
            "  color: #fde047;",
            "}",
            ".yd245-reg-winner-panel {",
            "  background: linear-gradient(155deg, rgba(127, 29, 29, 0.85), rgba(28, 5, 5, 0.92));",
            "  border: 1px solid rgba(250, 204, 21, 0.7);",
            "  border-radius: 13px;",
            "  padding: 8px 10px;",
            "  margin-bottom: 10px;",
            "}",
            ".yd245-reg-winner-heading {",
            "  font-size: 10.5px;",
            "  font-weight: 900;",
            "  color: #fde047;",
            "  margin-bottom: 5px;",
            "  text-align: center;",
            "}",
            ".yd245-reg-winner-row {",
            "  display: flex;",
            "  align-items: center;",
            "  justify-content: space-between;",
            "  font-size: 11px;",
            "  font-weight: 800;",
            "  color: #fff1f2;",
            "  background: rgba(69, 10, 10, 0.82);",
            "  border: 1px solid rgba(250, 204, 21, 0.35);",
            "  border-radius: 9px;",
            "  padding: 5px 8px;",
            "}",
            ".yd245-reg-winner-prize {",
            "  color: #4ade80;",
            "  font-weight: 900;",
            "}",
            ".yd245-reg-error-box {",
            "  margin-bottom: 10px;",
            "  padding: 8px 10px;",
            "  border-radius: 10px;",
            "  background: rgba(153, 27, 27, 0.96);",
            "  border: 1.5px solid #fef08a;",
            "  color: #ffffff;",
            "  font-size: 11.5px;",
            "  font-weight: 900;",
            "  text-align: center;",
            "}",
            ".yd245-reg-primary-btn {",
            "  width: 100%;",
            "  padding: 10px 14px;",
            "  border-radius: 13px;",
            "  font-size: 13px;",
            "  font-weight: 900;",
            "  cursor: pointer;",
            "  border: 2px solid #fef08a;",
            "}",
            ".yd245-reg-primary-btn.btn-register {",
            "  background: linear-gradient(135deg, #ca8a04, #facc15);",
            "  color: #1c0505;",
            "}",
            ".yd245-reg-primary-btn.btn-registered {",
            "  background: linear-gradient(135deg, #7f1d1d, #450a0a);",
            "  color: #fde047;",
            "  border-color: #facc15;",
            "  cursor: default;",
            "}",
            ".yd245-reg-primary-btn.btn-join {",
            "  background: linear-gradient(135deg, #15803d, #22c55e);",
            "  color: #ffffff;",
            "  border-color: #bbf7d0;",
            "}",
            "#yd245TournamentRulesConfirmModal {",
            "  display: none;",
            "  position: fixed;",
            "  inset: 0;",
            "  z-index: 2147482890;",
            "  background: rgba(10, 2, 2, 0.78);",
            "  align-items: center;",
            "  justify-content: center;",
            "  padding: 14px;",
            "  pointer-events: auto;",
            "}",
            ".yd245-rules-card {",
            "  width: 100%;",
            "  max-width: 318px;",
            "  max-height: 84vh;",
            "  overflow-y: auto;",
            "  background: linear-gradient(165deg, #991b1b 0%, #4c0909 55%, #1d0404 100%);",
            "  border: 2px solid #facc15;",
            "  border-radius: 16px;",
            "  padding: 12px 13px;",
            "  color: #ffffff;",
            "  box-shadow: 0 16px 38px rgba(0, 0, 0, 0.94);",
            "  text-align: left;",
            "}",
            ".yd245-rules-top {",
            "  display: flex;",
            "  align-items: center;",
            "  justify-content: space-between;",
            "  margin-bottom: 8px;",
            "  padding-bottom: 6px;",
            "  border-bottom: 1px solid rgba(250, 204, 21, 0.35);",
            "}",
            ".yd245-rules-main-title {",
            "  font-size: 13.5px;",
            "  font-weight: 900;",
            "  color: #fde047;",
            "}",
            ".yd245-rules-close {",
            "  background: rgba(69, 10, 10, 0.95);",
            "  color: #fef08a;",
            "  border: 1px solid #facc15;",
            "  border-radius: 8px;",
            "  padding: 3px 9px;",
            "  font-size: 10.5px;",
            "  font-weight: 800;",
            "  cursor: pointer;",
            "}",
            ".yd245-rules-sec-title {",
            "  font-size: 11px;",
            "  font-weight: 900;",
            "  color: #fde047;",
            "  margin-top: 6px;",
            "  margin-bottom: 2px;",
            "}",
            ".yd245-rules-sec-text {",
            "  font-size: 10.5px;",
            "  font-weight: 700;",
            "  color: #fff1f2;",
            "  line-height: 1.45;",
            "}",
            ".yd245-rules-bal-row {",
            "  margin-top: 9px;",
            "  padding: 6px 10px;",
            "  border-radius: 10px;",
            "  background: rgba(24, 4, 4, 0.85);",
            "  border: 1px solid rgba(250, 204, 21, 0.55);",
            "  display: flex;",
            "  align-items: center;",
            "  justify-content: space-between;",
            "  font-size: 11px;",
            "  font-weight: 900;",
            "  color: #fecaca;",
            "}",
            ".yd245-rules-bal-row strong {",
            "  color: #4ade80;",
            "  font-size: 12px;",
            "}",
            ".yd245-rules-fb {",
            "  margin-top: 8px;",
            "  padding: 7px 10px;",
            "  border-radius: 9px;",
            "  font-size: 11.5px;",
            "  font-weight: 900;",
            "  text-align: center;",
            "}",
            ".yd245-rules-fb.ok {",
            "  background: rgba(21, 128, 61, 0.95);",
            "  border: 1.5px solid #bbf7d0;",
            "  color: #ffffff;",
            "}",
            ".yd245-rules-fb.err {",
            "  background: rgba(153, 27, 27, 0.96);",
            "  border: 1.5px solid #fef08a;",
            "  color: #fef08a;",
            "}",
            ".yd245-rules-submit-btn {",
            "  margin-top: 9px;",
            "  width: 100%;",
            "  padding: 9px 12px;",
            "  border-radius: 11px;",
            "  font-size: 12.5px;",
            "  font-weight: 900;",
            "  cursor: pointer;",
            "  border: 2px solid #fef08a;",
            "  background: linear-gradient(135deg, #ca8a04, #facc15);",
            "  color: #1c0505;",
            "}",
            ".yd245-rules-submit-btn.done {",
            "  background: linear-gradient(135deg, #15803d, #22c55e);",
            "  color: #ffffff;",
            "  border-color: #bbf7d0;",
            "  cursor: default;",
            "}",
            "#yd245BottomLeftScheduleCorner {",
            "  display: none;",
            "  position: fixed;",
            "  bottom: 8px;",
            "  left: 8px;",
            "  z-index: 2147482920;",
            "  background: rgba(24, 4, 4, 0.95);",
            "  border: 1.5px solid #facc15;",
            "  border-radius: 10px;",
            "  padding: 5px 9px;",
            "  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.85);",
            "  pointer-events: none;",
            "  text-align: left;",
            "}",
            "#yd245BottomLeftScheduleTitle {",
            "  font-size: 8.5px;",
            "  font-weight: 800;",
            "  color: #fecaca;",
            "  line-height: 1.2;",
            "}",
            "#yd245BottomLeftScheduleClock {",
            "  margin-top: 1px;",
            "  font-size: 12px;",
            "  font-weight: 900;",
            "  color: #4ade80;",
            "  font-variant-numeric: tabular-nums;",
            "  line-height: 1.2;",
            "}",
            "#yd245BottomLeftScheduleClock.started {",
            "  color: #fde047;",
            "}",
            "#yd245BottomRightRulesCorner {",
            "  display: none;",
            "  position: fixed;",
            "  bottom: 8px;",
            "  right: 8px;",
            "  z-index: 2147482920;",
            "  max-width: 215px;",
            "  background: rgba(24, 4, 4, 0.95);",
            "  border: 1.5px solid #facc15;",
            "  border-radius: 10px;",
            "  padding: 6px 8px;",
            "  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.85);",
            "  pointer-events: none;",
            "  font-size: 9px;",
            "  font-weight: 800;",
            "  line-height: 1.38;",
            "  color: #ffe4e6;",
            "  text-align: left;",
            "}",
            "#yd245BottomRightRulesCorner strong {",
            "  color: #fde047;",
            "}",
            "#yd245CenterAlertCountdownBox {",
            "  display: none;",
            "  position: fixed;",
            "  top: 50%;",
            "  left: 50%;",
            "  transform: translate(-50%, -50%);",
            "  z-index: 2147482950;",
            "  padding: 12px 22px;",
            "  border-radius: 16px;",
            "  background: radial-gradient(circle at top, rgba(153, 27, 27, 0.97), rgba(28, 5, 5, 0.99));",
            "  border: 2.5px solid #facc15;",
            "  box-shadow: 0 14px 34px rgba(0, 0, 0, 0.92);",
            "  text-align: center;",
            "  pointer-events: none;",
            "}",
            "#yd245CenterAlertTitle {",
            "  font-size: 13px;",
            "  font-weight: 900;",
            "  color: #fde047;",
            "  margin-bottom: 4px;",
            "}",
            "#yd245CenterAlertDigits {",
            "  font-size: 32px;",
            "  font-weight: 900;",
            "  color: #4ade80;",
            "  line-height: 1.1;",
            "  font-variant-numeric: tabular-nums;",
            "}",
            "#yd245InsufficientPlayersNotice {",
            "  display: none;",
            "  position: fixed;",
            "  top: 50%;",
            "  left: 50%;",
            "  transform: translate(-50%, -50%);",
            "  z-index: 2147483050;",
            "  width: 82%;",
            "  max-width: 340px;",
            "  padding: 16px 18px;",
            "  border-radius: 16px;",
            "  background: linear-gradient(155deg, rgba(127, 29, 29, 0.98), rgba(28, 5, 5, 0.98));",
            "  border: 2px solid #facc15;",
            "  box-shadow: 0 16px 40px rgba(0, 0, 0, 0.92);",
            "  text-align: center;",
            "  color: #ffffff;",
            "  font-size: 13px;",
            "  font-weight: 900;",
            "  line-height: 1.55;",
            "  pointer-events: none;",
            "}"
        ].join("\n");
        document.head.appendChild(st);
    }

    function ensureLobbyOverlaysDom() {
        ensureRegModalStyles();
        if (!document.getElementById("yd245BottomLeftScheduleCorner")) {
            var leftCorner = document.createElement("div");
            leftCorner.id = "yd245BottomLeftScheduleCorner";
            leftCorner.innerHTML = [
                '<div id="yd245BottomLeftScheduleTitle">6:30 pm ပြိုင်ပွဲ ကျန်ချိန်</div>',
                '<div id="yd245BottomLeftScheduleClock">23:59:59</div>'
            ].join("\n");
            document.body.appendChild(leftCorner);
        }
        if (!document.getElementById("yd245BottomRightRulesCorner")) {
            var rightCorner = document.createElement("div");
            rightCorner.id = "yd245BottomRightRulesCorner";
            rightCorner.innerHTML = [
                '<div>• ပြိုင်ပွဲ စတင်ချိန် : <strong>6:30 pm</strong></div>',
                '<div>• <strong>50</strong> ယောက် နှင့်အထက် ရှိမှ ပွဲစမည်</div>',
                '<div>• <strong>50</strong> အောက်ဆို ဝင်ကြေးပြန်အမ်းမည်</div>',
                '<div>• အဆင့် (1) ဆုကြေး : Pool ၏ <strong>90%</strong></div>'
            ].join("\n");
            document.body.appendChild(rightCorner);
        }
        if (!document.getElementById("yd245CenterAlertCountdownBox")) {
            var alertBox = document.createElement("div");
            alertBox.id = "yd245CenterAlertCountdownBox";
            alertBox.innerHTML = [
                '<div id="yd245CenterAlertTitle">ပြိုင်ပွဲ စတင်တော့ပါမည်</div>',
                '<div id="yd245CenterAlertDigits">05:00</div>'
            ].join("\n");
            document.body.appendChild(alertBox);
        }
        if (!document.getElementById("yd245InsufficientPlayersNotice")) {
            var msgBox = document.createElement("div");
            msgBox.id = "yd245InsufficientPlayersNotice";
            msgBox.innerHTML = [
                "စရင်းသွင်းသူ အယောက် 50 အောက် ဖြစ်နေပါသဖြင့် ပြိုင်ပွဲ စတင်၍ မရပါ",
                "<br>",
                "စရင်းသွင်းထားသူ များ ကို ငွေများပြန်လည် အမ်းပေးပါမယ်"
            ].join("");
            document.body.appendChild(msgBox);
        }
    }

    function formatMMSS(totalSec) {
        var s = Math.max(0, Math.floor(totalSec));
        var mins = Math.floor(s / 60);
        var secs = s % 60;
        var mStr = (mins < 10 ? "0" : "") + String(mins);
        var sStr = (secs < 10 ? "0" : "") + String(secs);
        return mStr + ":" + sStr;
    }

    function executeRefundForRegisteredPlayers() {
        lobbyState.insufficientExpiresAt = 0;
        lobbyState.refundPendingOnExpire = false;
        lobbyState.matchStarted = false;
        lobbyState.matchFinished = false;

        if (lobbyState.selfRegistered) {
            creditAccountBalanceAndMail(
                REFUND_AMOUNT_PER_PLAYER,
                "-",
                "ပြိုင်ပွဲ ဝင်ကြေး ပြန်လည်အမ်းငွေ",
                "စရင်းသွင်းသူ အယောက် 50 အောက် ဖြစ်နေသောကြောင့် ဝင်ကြေးငွေကို ပြန်လည်ထည့်သွင်းပေးလိုက်ပါသည်။\n\nပြန်အမ်းငွေ     " + formatKAmountNoSign(REFUND_AMOUNT_PER_PLAYER)
            );
            lobbyState.selfRegistered = false;
        }
        lobbyState.registeredCount = 0;
        lobbyState.prizePool = 0;
        saveLobbyState();
        renderTournamentRegModal();
        syncLobbyUi();
    }

    function shouldShowInsufficientNoticeNow(nowDate) {
        var d = nowDate || new Date();
        if (!isWithin630To635(d)) return false;
        if (!tournamentState.active) return false;
        if ((Number(lobbyState.registeredCount) || 0) >= MIN_REGISTERED_PLAYERS) return false;
        if (lobbyState.insufficientExpiresAt > 0 && Date.now() >= lobbyState.insufficientExpiresAt) return false;
        return true;
    }

    function isRegModalOpen() {
        var modal = document.getElementById("yd245TournamentRegModal");
        return !!(modal && modal.style.display && modal.style.display !== "none");
    }

    function evaluateSixThirtySchedule(nowDate) {
        var d = nowDate || new Date();
        var year = d.getFullYear();
        var month = d.getMonth();
        var day = d.getDate();
        var hour = d.getHours();
        var minute = d.getMinutes();
        var second = d.getSeconds();

        var secOfDay = hour * 3600 + minute * 60 + second;
        var start625 = 18 * 3600 + 25 * 60;
        var start630 = 18 * 3600 + 30 * 60;
        var end635 = 18 * 3600 + 35 * 60;

        var leftCorner = document.getElementById("yd245BottomLeftScheduleCorner");
        var leftTitle = document.getElementById("yd245BottomLeftScheduleTitle");
        var leftClock = document.getElementById("yd245BottomLeftScheduleClock");
        var rightCorner = document.getElementById("yd245BottomRightRulesCorner");
        var alertBox = document.getElementById("yd245CenterAlertCountdownBox");
        var alertDigits = document.getElementById("yd245CenterAlertDigits");
        var msgBox = document.getElementById("yd245InsufficientPlayersNotice");

        var showCorners = isRegModalOpen() || tournamentState.active;
        if (leftCorner) leftCorner.style.display = showCorners ? "block" : "none";
        if (rightCorner) rightCorner.style.display = showCorners ? "block" : "none";

        if (leftTitle && leftClock) {
            if (isWithin630To635(d)) {
                leftTitle.textContent = "ပြိုင်ပွဲ အခြေအနေ";
                leftClock.textContent = "ပြိုင်ပွဲစတင်ပါပြီ";
                leftClock.classList.add("started");
            } else {
                leftTitle.textContent = "6:30 pm ပြိုင်ပွဲ ကျန်ချိန်";
                leftClock.textContent = formatHMS(getSecondsUntilNext630PM(d));
                leftClock.classList.remove("started");
            }
        }

        if (alertBox && alertDigits) {
            if (secOfDay >= start625 && secOfDay < start630) {
                alertDigits.textContent = formatMMSS(start630 - secOfDay);
                alertBox.style.display = "block";
            } else {
                alertBox.style.display = "none";
            }
        }

        var cycleKey = year + "-" + (month + 1) + "-" + day + "_1830";
        if (secOfDay >= start630 && secOfDay < end635 && lobbyState.lastCheckedCycleKey !== cycleKey) {
            lobbyState.lastCheckedCycleKey = cycleKey;
            var regCount = Number(lobbyState.registeredCount) || 0;
            if (regCount >= MIN_REGISTERED_PLAYERS) {
                lobbyState.matchStarted = true;
                lobbyState.matchFinished = false;
                saveLobbyState();
                renderTournamentRegModal();
                syncLobbyUi();
                if (lobbyState.selfRegistered && !tournamentState.active) {
                    window.closeYd245TournamentRegister();
                    window.openYd245TournamentArena();
                }
            } else {
                lobbyState.matchStarted = false;
                lobbyState.insufficientExpiresAt = Date.now() + 5 * 60 * 1000;
                lobbyState.refundPendingOnExpire = true;
                saveLobbyState();
                renderTournamentRegModal();
                syncLobbyUi();
            }
        }

        if (msgBox) {
            if (shouldShowInsufficientNoticeNow(d)) {
                msgBox.style.display = "block";
            } else {
                msgBox.style.display = "none";
            }
        }

        if (lobbyState.refundPendingOnExpire && lobbyState.insufficientExpiresAt > 0 && Date.now() >= lobbyState.insufficientExpiresAt) {
            executeRefundForRegisteredPlayers();
        }
    }

    function syncLobbyUi() {
        ensureLobbyOverlaysDom();
        removeFloatingLobbyButton();
        removeYellowPlayButton();
        bindTournamentCardClick();
        saveLobbyState();

        var poolEl = document.getElementById("yd245LobbyPrizePool") || document.querySelector("[data-lobby-prize-pool]");
        if (poolEl) {
            poolEl.textContent = formatPoolNum(lobbyState.prizePool);
        }

        var winIdEl = document.getElementById("yd245LobbyWinnerId") || document.querySelector("[data-lobby-winner-id]");
        var winPrizeEl = document.getElementById("yd245LobbyWinnerPrize") || document.querySelector("[data-lobby-winner-prize]");
        var winRankEl = document.getElementById("yd245LobbyWinnerRank") || document.querySelector("[data-lobby-winner-rank]");
        if (winIdEl) winIdEl.textContent = lobbyState.winnerId || "**";
        if (winPrizeEl) winPrizeEl.textContent = lobbyState.winnerPrizeK || "***";
        if (winRankEl) winRankEl.textContent = lobbyState.winnerRank || "***";

        var selfIdEl = document.getElementById("yd245LobbySelfId") || document.querySelector("[data-lobby-self-id]");
        var selfPrizeEl = document.getElementById("yd245LobbySelfPrize") || document.querySelector("[data-lobby-self-prize]");
        var selfRankEl = document.getElementById("yd245LobbySelfRank") || document.querySelector("[data-lobby-self-rank]");
        if (selfIdEl) selfIdEl.textContent = lobbyState.selfId || "**";
        if (selfPrizeEl) selfPrizeEl.textContent = lobbyState.selfPrizeK || "***";
        if (selfRankEl) selfRankEl.textContent = lobbyState.selfRank || "***";

        var timeEl = document.getElementById("yd245LobbyScheduleTime") || document.querySelector("[data-lobby-schedule-time]");
        if (timeEl) {
            timeEl.textContent = lobbyState.nextScheduleTime || "6:30 pm";
        }
        evaluateSixThirtySchedule(new Date());
    }

    var arenaLoop = {
        timerId: null,
        revealTimerId: null,
        lotusTimerId: null,
        queueCountdownId: null,
        phase: "idle",
        secondsLeft: 0,
        stageNo: 1,
        dealerIdx: 0,
        dealerConfirmed: false,
        humanClaimedDealer: null,
        claimChoices: {},
        lotusSeatIdx: null,
        lotusFinalizing: false,
        humanBet: 300,
        humanBetConfirmed: false,
        roundNo: 1,
        selfRank: null,
        seatPnlBadges: [null],
        pausedAtSixRounds: false,
        eliminatedInStage2: false,
        finalCompleted: false,
        finalChampionSeatIdx: null,
        finalChampionPrizeAmount: 0,
        finalSelfPrizeAmount: 0,
        showingRoundSummary: false,
        remainingQueueRounds: 0,
        roundSummaryRows: [],
        dealerHandMode: null,
        dealerSubStep: "initial",
        cardsDealt: false,
        selfCardHidden: false,
        justDrewCard: false,
        dealerLockedByTwoCardDo: false,
        revealedSeats: {},
        revealedCardCount: {}
    };

    function createCard(rankObj, suitObj) {
        return {
            rank: rankObj.rank,
            label: rankObj.label,
            val: rankObj.val,
            suitKey: suitObj.key,
            symbol: suitObj.symbol,
            color: suitObj.color,
            suitName: suitObj.name
        };
    }

    function dealFreshHands() {
        var deck = [];
        for (var s = 0; s < SUITS.length; s++) {
            for (var r = 0; r < RANKS.length; r++) {
                deck.push(createCard(RANKS[r], SUITS[s]));
            }
        }
        for (var i = deck.length - 1; i > 0; i--) {
            var j = Math.floor(Math.random() * (i + 1));
            var tmp = deck[i];
            deck[i] = deck[j];
            deck[j] = tmp;
        }

        var c1 = deck.pop() || createCard(RANKS[0], SUITS[0]);
        var c2 = deck.pop() || createCard(RANKS[1], SUITS[1]);
        var c3 = deck.pop() || createCard(RANKS[2], SUITS[2]);

        return [{
            cards: [c1, c2],
            extraCard: c3,
            drawn: false,
            acted: false,
            bet: null
        }];
    }

    function calcShanScore(cards) {
        if (!cards || !cards.length) return 0;
        var sum = 0;
        for (var i = 0; i < cards.length; i++) {
            sum += (cards[i].val || 0);
        }
        return sum % 10;
    }

    function isTwoCardEightOrNine(handObj) {
        if (!handObj || !Array.isArray(handObj.cards)) return false;
        if (handObj.cards.length !== 2 || handObj.drawn) return false;
        var score = calcShanScore(handObj.cards);
        return score === 8 || score === 9;
    }

    function getScoreLabelText(cards, isDrawn) {
        var score = calcShanScore(cards);
        if (!isDrawn && Array.isArray(cards) && cards.length === 2 && (score === 8 || score === 9)) {
            return String(score) + " ဒို";
        }
        return String(score) + " ပေါက်";
    }

    function getSuitedMultiplier(cards) {
        if (!Array.isArray(cards) || cards.length < 2) return 1;
        var firstSuit = cards[0].suitKey;
        for (var i = 1; i < cards.length; i++) {
            if (cards[i].suitKey !== firstSuit) return 1;
        }
        return cards.length >= 3 ? 3 : 2;
    }

    function buildPlayersForStage(stageNum, startCoins) {
        var selfId = resolveGameAccountId();
        var hands = dealFreshHands();
        return [
            { id: selfId, coins: startCoins, isSelf: true, turn: true, avatar: resolveSelfAvatar(), hand: hands[0] }
        ];
    }

    var tournamentState = {
        active: false,
        players: buildPlayersForStage(1, STAGE1_START_COINS)
    };

    function formatNum(n) {
        var num = Number(n) || 0;
        return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    }

    function computeSelfRankFromCoins() {
        var selfP = tournamentState.players[0];
        if (!selfP) return 1;
        if (arenaLoop.stageNo === 2) {
            return selfP.coins >= 30000 ? 1 : 2;
        }
        if (selfP.coins >= 8000) return 1;
        if (selfP.coins >= 6000) return 5;
        return 12;
    }

    function isInTopSix() {
        return typeof arenaLoop.selfRank === "number" && arenaLoop.selfRank >= 1 && arenaLoop.selfRank <= 6;
    }

    function renderFinalTopBanner() {
        var topBanner = document.getElementById("yd245FinalTopBanner");
        if (!topBanner) return;

        var showFinalBanner = (arenaLoop.stageNo === 2) || isInTopSix();
        if (!showFinalBanner || arenaLoop.finalCompleted) {
            topBanner.style.display = "none";
            return;
        }

        topBanner.innerHTML = "Final Version  အဆင့်( 1 ) ကို ဆုကြေးငွေ များမှ စောင့်မျှော်နေပါပြီး";
        topBanner.style.display = "block";
    }

    function renderBottomLeftStatusBox() {
        renderFinalTopBanner();
        var box = document.getElementById("yd245BottomLeftStatusBox");
        if (!box) return;

        var rankText = (typeof arenaLoop.selfRank === "number")
            ? ("အဆင့် " + String(arenaLoop.selfRank))
            : "အဆင့် -";

        var qualifyRuleText = (arenaLoop.stageNo === 2)
            ? "ပထမ ဆု ရယူရန် အဆင့် 1 ဖြစ်အောင် လုပ်ကြနော် "
            : (isInTopSix()
                ? "ပထမ ဆု ရယူရန် အဆင့် 1 ဖြစ်အောင် လုပ်ကြနော် "
                : "အဆင့်ဝင်ရန်. အဆင့်36 မှ အဆင့်ဝင်မည်");

        box.innerHTML = [
            '<div class="yd245-status-row"><span>ပွဲရေ.</span><strong>' + String(arenaLoop.roundNo) + '</strong></div>',
            '<div class="yd245-status-row"><span>မိမိ အဆင့်.</span><strong>' + rankText + '</strong></div>',
            '<div class="yd245-status-sub">' + qualifyRuleText + '</div>'
        ].join("\n");
    }

    function renderRoundSummaryModal() {
        var modal = document.getElementById("yd245RoundSummaryModal");
        if (!modal) return;

        if (!arenaLoop.showingRoundSummary || arenaLoop.pausedAtSixRounds || arenaLoop.eliminatedInStage2 || arenaLoop.finalCompleted) {
            modal.style.display = "none";
            return;
        }

        var rowsHtml = "";
        for (var i = 0; i < arenaLoop.roundSummaryRows.length; i++) {
            var row = arenaLoop.roundSummaryRows[i];
            var pnlClass = row.net > 0 ? "win" : (row.net < 0 ? "lose" : "even");
            var pnlText = row.net > 0
                ? formatLowerK(row.net, true)
                : (row.net < 0 ? formatLowerK(row.net, false) : "k0");
            rowsHtml += '<div class="yd245-summary-row' + (row.isSelf ? ' self-row' : '') + '">';
            rowsHtml += '  <span class="yd245-summary-id">' + row.idMasked + (row.isDealer ? ' (ဒိုင်)' : '') + '</span>';
            rowsHtml += '  <span class="yd245-summary-pnl ' + pnlClass + '">' + pnlText + '</span>';
            rowsHtml += '</div>';
        }

        modal.innerHTML = [
            '<div class="yd245-summary-card">',
            '  <div class="yd245-summary-title">လူကြီးမင်းတို့ရဲ့ အနိုင်အရှုံး<br>စရင်းများကို တွက်ချက်ပြီးပါပြီ။</div>',
            '  <div class="yd245-summary-list">' + rowsHtml + '</div>',
            '  <div class="yd245-summary-wait-title">ကစားပွဲ စောင့်ဆိုင်းနေပါတယ်..</div>',
            '  <div class="yd245-summary-wait-count">ကျန်ရှိပွဲရေ : <strong>' + String(arenaLoop.remainingQueueRounds) + '</strong> ဝိုင်း</div>',
            '</div>'
        ].join("\n");
        modal.style.display = "flex";
    }

    function renderSixRoundEliminationModal() {
        var modal = document.getElementById("yd245SixRoundRankModal");
        if (!modal) return;

        if (!arenaLoop.pausedAtSixRounds && !arenaLoop.eliminatedInStage2 && !arenaLoop.finalCompleted) {
            modal.style.display = "none";
            return;
        }

        var rankVal = (typeof arenaLoop.selfRank === "number") ? arenaLoop.selfRank : computeSelfRankFromCoins();

        if (arenaLoop.finalCompleted && rankVal === 1) {
            var winPrizeK = formatKAmountNoSign(arenaLoop.finalSelfPrizeAmount);
            modal.innerHTML = [
                '<div class="yd245-rank-modal-card yd245-champion-card">',
                '  <div class="yd245-champion-greet">ဂုဏ်ယူပါတယ်ရှင့်</div>',
                '  <div class="yd245-champion-sub">လူကြီးမင်းသည် ယနေ့ရဲ့ အဆင့် 1 ကစားသမားဖြစ်ပါသည် </div>',
                '  <div class="yd245-champion-prize-label">ဆုကြေး ငွေ </div>',
                '  <div class="yd245-champion-prize-val">' + winPrizeK + '</div>',
                '  <button type="button" class="yd245-rank-modal-btn" onclick="window.yd245ExitToTournamentRegistration()">ထွက်ရန်</button>',
                '</div>'
            ].join("\n");
            modal.style.display = "flex";
            return;
        }

        modal.innerHTML = [
            '<div class="yd245-rank-modal-card">',
            '  <div class="yd245-rank-modal-title">ဝမ်းနည်းပါတယ် လူကြီးမင်းဤ အဆင့်ဟာ</div>',
            '  <div class="yd245-rank-modal-value">အဆင့် ' + String(rankVal) + '</div>',
            '  <button type="button" class="yd245-rank-modal-btn" onclick="window.yd245ExitToTournamentRegistration()">ထွက်ရန်</button>',
            '</div>'
        ].join("\n");
        modal.style.display = "flex";
    }

    window.yd245ExitToTournamentRegistration = function () {
        var wasFinal = !!arenaLoop.finalCompleted;
        tournamentState.active = false;
        clearArenaTimer();
        arenaLoop.pausedAtSixRounds = false;
        arenaLoop.eliminatedInStage2 = false;
        arenaLoop.finalCompleted = false;
        arenaLoop.showingRoundSummary = false;

        if (wasFinal) {
            lobbyState.prizePool = 0;
            lobbyState.matchStarted = false;
            lobbyState.matchFinished = true;
            lobbyState.nextScheduleTime = "6:30 pm";
            syncLobbyUi();
        }

        var modal = document.getElementById("yd245SixRoundRankModal");
        if (modal) modal.style.display = "none";
        var summaryModal = document.getElementById("yd245RoundSummaryModal");
        if (summaryModal) summaryModal.style.display = "none";
        var overlay = document.getElementById("yd245CardInspectorOverlay");
        if (overlay) overlay.style.display = "none";
        var screen = document.getElementById("yd245TournamentArenaScreen");
        if (screen) screen.style.display = "none";

        if (document.body) document.body.classList.remove("yd245-arena-open");
        setHostBottomBarsVisible(true);

        evaluateSixThirtySchedule(new Date());
        window.openYd245TournamentRegister();
    };

    function clearArenaTimer() {
        if (arenaLoop.timerId) {
            clearInterval(arenaLoop.timerId);
            arenaLoop.timerId = null;
        }
        if (arenaLoop.revealTimerId) {
            clearInterval(arenaLoop.revealTimerId);
            arenaLoop.revealTimerId = null;
        }
        if (arenaLoop.lotusTimerId) {
            clearInterval(arenaLoop.lotusTimerId);
            arenaLoop.lotusTimerId = null;
        }
        if (arenaLoop.queueCountdownId) {
            clearInterval(arenaLoop.queueCountdownId);
            arenaLoop.queueCountdownId = null;
        }
    }

    function ensureStyles() {
        if (document.getElementById("yd245TournamentArenaStyle")) return;
        var style = document.createElement("style");
        style.id = "yd245TournamentArenaStyle";
        style.textContent = [
            "#yd245TournamentArenaScreen {",
            "  display: none;",
            "  position: fixed;",
            "  inset: 0;",
            "  width: 100vw;",
            "  height: 100vh;",
            "  z-index: 2147483000;",
            "  pointer-events: auto;",
            "  background-color: #450a0a;",
            "  background-image: radial-gradient(circle at top, rgba(153, 27, 27, 0.92), rgba(28, 5, 5, 0.96)), url('" + BG_IMAGE_PATH + "');",
            "  background-size: cover;",
            "  background-position: center;",
            "  background-repeat: no-repeat;",
            "  color: #ffffff;",
            "  overflow: hidden;",
            "  user-select: none;",
            "}",
            ".yd245-arena-top {",
            "  position: fixed;",
            "  top: 8px;",
            "  left: 10px;",
            "  right: 10px;",
            "  z-index: 2147483015;",
            "  display: flex;",
            "  align-items: center;",
            "  justify-content: space-between;",
            "  pointer-events: none;",
            "}",
            ".yd245-arena-back {",
            "  pointer-events: auto;",
            "  background: rgba(69, 10, 10, 0.94);",
            "  color: #fde047;",
            "  border: 1.5px solid rgba(250, 204, 21, 0.95);",
            "  border-radius: 9px;",
            "  padding: 5px 12px;",
            "  font-weight: 900;",
            "  font-size: 11.5px;",
            "  cursor: pointer;",
            "}",
            "#yd245FinalTopBanner {",
            "  display: none;",
            "  position: fixed;",
            "  bottom: 92px;",
            "  left: 10px;",
            "  z-index: 2147483016;",
            "  max-width: 220px;",
            "  background: linear-gradient(135deg, rgba(120, 53, 15, 0.95), rgba(180, 83, 9, 0.95));",
            "  color: #fef08a;",
            "  border: 1.5px solid #facc15;",
            "  border-radius: 9px;",
            "  padding: 5px 8px;",
            "  font-size: 9px;",
            "  font-weight: 900;",
            "  line-height: 1.35;",
            "  box-shadow: 0 6px 16px rgba(0, 0, 0, 0.82);",
            "  pointer-events: none;",
            "}",
            "#yd245BottomLeftStatusBox {",
            "  position: fixed;",
            "  bottom: 58px;",
            "  left: 8px;",
            "  z-index: 2147483016;",
            "  background: rgba(28, 5, 5, 0.94);",
            "  border: 1.5px solid rgba(250, 204, 21, 0.88);",
            "  border-radius: 10px;",
            "  padding: 5px 8px;",
            "  min-width: 142px;",
            "  max-width: 215px;",
            "  box-shadow: 0 6px 16px rgba(0, 0, 0, 0.78);",
            "  pointer-events: none;",
            "  line-height: 1.32;",
            "}",
            ".yd245-status-row {",
            "  display: flex;",
            "  align-items: center;",
            "  justify-content: space-between;",
            "  gap: 8px;",
            "  font-size: 9.5px;",
            "  color: #ffe4e6;",
            "  font-weight: 800;",
            "}",
            ".yd245-status-row strong {",
            "  color: #fde047;",
            "  font-weight: 900;",
            "  font-size: 10px;",
            "}",
            ".yd245-status-sub {",
            "  margin-top: 2px;",
            "  font-size: 8px;",
            "  color: #facc15;",
            "  font-weight: 800;",
            "  line-height: 1.28;",
            "}",
            "#yd245RoundSummaryModal {",
            "  display: none;",
            "  position: fixed;",
            "  inset: 0;",
            "  z-index: 2147483040;",
            "  background: rgba(28, 5, 5, 0.72);",
            "  align-items: center;",
            "  justify-content: center;",
            "  pointer-events: none;",
            "}",
            ".yd245-summary-card {",
            "  width: 248px;",
            "  background: linear-gradient(160deg, rgba(127, 29, 29, 0.97), rgba(28, 5, 5, 0.98));",
            "  border: 2px solid #facc15;",
            "  border-radius: 14px;",
            "  padding: 10px 12px;",
            "  box-shadow: 0 14px 34px rgba(0, 0, 0, 0.92);",
            "  text-align: center;",
            "}",
            ".yd245-summary-title {",
            "  font-size: 11px;",
            "  font-weight: 900;",
            "  color: #fde047;",
            "  line-height: 1.35;",
            "  margin-bottom: 6px;",
            "}",
            ".yd245-summary-list {",
            "  display: flex;",
            "  flex-direction: column;",
            "  gap: 3px;",
            "  margin-bottom: 8px;",
            "}",
            ".yd245-summary-row {",
            "  display: flex;",
            "  align-items: center;",
            "  justify-content: space-between;",
            "  padding: 3px 8px;",
            "  border-radius: 7px;",
            "  background: rgba(24, 4, 4, 0.75);",
            "  font-size: 10.5px;",
            "  font-weight: 900;",
            "}",
            ".yd245-summary-row.self-row {",
            "  border: 1px solid rgba(250, 204, 21, 0.85);",
            "}",
            ".yd245-summary-id {",
            "  color: #ffe4e6;",
            "}",
            ".yd245-summary-pnl.win {",
            "  color: #facc15;",
            "}",
            ".yd245-summary-pnl.lose {",
            "  color: #fecaca;",
            "}",
            ".yd245-summary-pnl.even {",
            "  color: #fda4af;",
            "}",
            ".yd245-summary-wait-title {",
            "  font-size: 10.5px;",
            "  font-weight: 900;",
            "  color: #fde047;",
            "  line-height: 1.3;",
            "}",
            ".yd245-summary-wait-count {",
            "  margin-top: 2px;",
            "  font-size: 11.5px;",
            "  font-weight: 900;",
            "  color: #ffffff;",
            "}",
            ".yd245-summary-wait-count strong {",
            "  color: #4ade80;",
            "  font-size: 13px;",
            "}",
            "#yd245SixRoundRankModal {",
            "  display: none;",
            "  position: fixed;",
            "  inset: 0;",
            "  z-index: 2147483045;",
            "  background: rgba(28, 5, 5, 0.78);",
            "  align-items: center;",
            "  justify-content: center;",
            "  pointer-events: auto;",
            "}",
            ".yd245-rank-modal-card {",
            "  background: linear-gradient(155deg, rgba(127, 29, 29, 0.98), rgba(28, 5, 5, 0.98));",
            "  border: 2px solid #facc15;",
            "  border-radius: 16px;",
            "  padding: 18px 24px;",
            "  max-width: 300px;",
            "  text-align: center;",
            "  box-shadow: 0 14px 36px rgba(0, 0, 0, 0.9);",
            "}",
            ".yd245-champion-card {",
            "  border-color: #4ade80;",
            "  background: linear-gradient(155deg, rgba(153, 27, 27, 0.98), rgba(28, 5, 5, 0.98));",
            "}",
            ".yd245-champion-greet {",
            "  font-size: 16px;",
            "  font-weight: 900;",
            "  color: #fef08a;",
            "  margin-bottom: 4px;",
            "}",
            ".yd245-champion-sub {",
            "  font-size: 12px;",
            "  font-weight: 800;",
            "  color: #ffffff;",
            "  line-height: 1.4;",
            "  margin-bottom: 10px;",
            "}",
            ".yd245-champion-prize-label {",
            "  font-size: 12px;",
            "  font-weight: 900;",
            "  color: #fde047;",
            "}",
            ".yd245-champion-prize-val {",
            "  font-size: 22px;",
            "  font-weight: 900;",
            "  color: #4ade80;",
            "  margin: 4px 0 14px;",
            "}",
            ".yd245-rank-modal-title {",
            "  font-size: 15px;",
            "  font-weight: 900;",
            "  color: #fde047;",
            "  margin-bottom: 6px;",
            "  line-height: 1.35;",
            "}",
            ".yd245-rank-modal-value {",
            "  font-size: 20px;",
            "  font-weight: 900;",
            "  color: #ffffff;",
            "  margin-bottom: 12px;",
            "}",
            ".yd245-rank-modal-btn {",
            "  background: linear-gradient(135deg, #16a34a, #22c55e);",
            "  color: #ffffff;",
            "  border: 1.5px solid #bbf7d0;",
            "  border-radius: 10px;",
            "  padding: 6px 16px;",
            "  font-size: 12px;",
            "  font-weight: 900;",
            "  cursor: pointer;",
            "  pointer-events: auto;",
            "}",
            "#yd245StartBanner {",
            "  display: none;",
            "  position: fixed;",
            "  top: 12%;",
            "  left: 50%;",
            "  transform: translateX(-50%);",
            "  z-index: 2147483020;",
            "  background: linear-gradient(135deg, #dc2626, #991b1b);",
            "  color: #fef08a;",
            "  border: 2px solid #facc15;",
            "  border-radius: 14px;",
            "  padding: 7px 22px;",
            "  font-size: 15px;",
            "  font-weight: 900;",
            "  letter-spacing: 0.5px;",
            "  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.75);",
            "  pointer-events: none;",
            "}",
            "#yd245StartBanner.slide-in {",
            "  display: block;",
            "  animation: yd245BannerDrop 0.98s cubic-bezier(0.22, 1, 0.36, 1) forwards;",
            "}",
            "@keyframes yd245BannerDrop {",
            "  0% { opacity: 0; transform: translate(-50%, -65px) scale(0.92); }",
            "  20% { opacity: 1; transform: translate(-50%, 0px) scale(1.03); }",
            "  78% { opacity: 1; transform: translate(-50%, 0px) scale(1); }",
            "  100% { opacity: 0; transform: translate(-50%, 14px) scale(0.96); }",
            "}",
            "#yd245CenterTimerCircle {",
            "  position: fixed;",
            "  top: 47%;",
            "  left: 65%;",
            "  transform: translate(-50%, -50%);",
            "  z-index: 2147483016;",
            "  width: 50px;",
            "  height: 50px;",
            "  border-radius: 50%;",
            "  background: rgba(69, 10, 10, 0.96);",
            "  border: 2.5px solid #facc15;",
            "  box-shadow: 0 0 16px rgba(250, 204, 21, 0.65);",
            "  display: none;",
            "  flex-direction: column;",
            "  align-items: center;",
            "  justify-content: center;",
            "  text-align: center;",
            "  pointer-events: none;",
            "}",
            "#yd245CenterTimerNum {",
            "  font-size: 14px;",
            "  font-weight: 900;",
            "  color: #4ade80;",
            "  line-height: 1.05;",
            "}",
            "#yd245CenterTimerPhase {",
            "  font-size: 7px;",
            "  font-weight: 800;",
            "  color: #fde047;",
            "  line-height: 1.1;",
            "  margin-top: 1px;",
            "}",
            ".yd245-flying-card {",
            "  position: fixed;",
            "  top: 52%;",
            "  left: 50%;",
            "  width: 42px;",
            "  height: 58px;",
            "  border-radius: 7px;",
            "  background: linear-gradient(135deg, #dc2626, #991b1b);",
            "  border: 1.5px solid #fef08a;",
            "  z-index: 2147483018;",
            "  pointer-events: none;",
            "  box-shadow: 0 6px 14px rgba(0, 0, 0, 0.75);",
            "  display: flex;",
            "  align-items: center;",
            "  justify-content: center;",
            "  color: #fef08a;",
            "  font-size: 14px;",
            "  font-weight: 900;",
            "  transform: translate(-50%, -50%);",
            "  transition: top 0.42s cubic-bezier(0.22, 1, 0.36, 1), left 0.42s cubic-bezier(0.22, 1, 0.36, 1), transform 0.42s ease, opacity 0.42s ease;",
            "}",
            "#yd245DealerClaimBox {",
            "  display: none;",
            "  position: fixed;",
            "  top: 40%;",
            "  left: 50%;",
            "  transform: translate(-50%, -50%);",
            "  z-index: 2147483025;",
            "  gap: 8px;",
            "  pointer-events: auto;",
            "}",
            ".yd245-claim-yes {",
            "  background: #16a34a;",
            "  color: #ffffff;",
            "  border: 1.5px solid #bbf7d0;",
            "  border-radius: 9px;",
            "  padding: 6px 12px;",
            "  font-size: 11px;",
            "  font-weight: 900;",
            "  cursor: pointer;",
            "  pointer-events: auto;",
            "  box-shadow: 0 4px 12px rgba(22, 163, 74, 0.55);",
            "}",
            ".yd245-claim-no {",
            "  background: #64748b;",
            "  color: #f8fafc;",
            "  border: 1.5px solid #cbd5e1;",
            "  border-radius: 9px;",
            "  padding: 6px 12px;",
            "  font-size: 11px;",
            "  font-weight: 900;",
            "  cursor: pointer;",
            "  pointer-events: auto;",
            "  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.55);",
            "}",
            "#yd245BetBar {",
            "  display: none;",
            "  position: fixed;",
            "  top: 57%;",
            "  left: 39%;",
            "  transform: translate(-50%, -50%);",
            "  z-index: 2147483025;",
            "  gap: 6px;",
            "  flex-wrap: nowrap;",
            "  pointer-events: auto;",
            "}",
            ".yd245-bet-pill {",
            "  background: #facc15;",
            "  color: #1c0505;",
            "  border: 2px solid #fef08a;",
            "  border-radius: 10px;",
            "  padding: 6px 10px;",
            "  font-size: 12px;",
            "  font-weight: 900;",
            "  cursor: pointer;",
            "  pointer-events: auto;",
            "  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.72);",
            "}",
            ".yd245-bet-pill.active {",
            "  background: #22c55e;",
            "  color: #ffffff;",
            "  border-color: #ffffff;",
            "}",
            "#yd245CardInspectorOverlay {",
            "  display: none;",
            "  position: fixed;",
            "  top: 44%;",
            "  left: 39%;",
            "  transform: translate(-50%, -50%);",
            "  z-index: 2147483030;",
            "  pointer-events: auto;",
            "}",
            ".yd245-stacked-cards-stage {",
            "  position: relative;",
            "  width: 144px;",
            "  height: 196px;",
            "  border-radius: 14px;",
            "  overflow: hidden;",
            "  box-shadow: 0 14px 32px rgba(0, 0, 0, 0.92);",
            "}",
            ".yd245-playing-card {",
            "  position: absolute;",
            "  top: 0;",
            "  left: 0;",
            "  width: 144px;",
            "  height: 196px;",
            "  border-radius: 14px;",
            "  background: #ffffff;",
            "  border: 2px solid #cbd5e1;",
            "  box-shadow: 0 10px 24px rgba(0, 0, 0, 0.78);",
            "  overflow: hidden;",
            "}",
            ".yd245-card-top-corner {",
            "  position: absolute;",
            "  top: 7px;",
            "  left: 9px;",
            "  font-size: 18px;",
            "  font-weight: 900;",
            "  line-height: 1.05;",
            "  text-align: center;",
            "  z-index: 3;",
            "}",
            ".yd245-card-body-pips {",
            "  position: absolute;",
            "  inset: 16px 10px 18px 26px;",
            "  display: flex;",
            "  flex-direction: column;",
            "  justify-content: space-between;",
            "  align-items: center;",
            "  z-index: 2;",
            "}",
            ".yd245-pip-row {",
            "  width: 100%;",
            "  display: flex;",
            "  justify-content: space-around;",
            "  align-items: center;",
            "  font-size: 18px;",
            "  line-height: 1;",
            "}",
            ".yd245-top-draggable-card {",
            "  cursor: grab;",
            "  touch-action: none;",
            "  will-change: transform;",
            "}",
            ".yd245-top-draggable-card:active {",
            "  cursor: grabbing;",
            "}",
            "#yd245ActionPanel {",
            "  display: none;",
            "  position: fixed;",
            "  top: 64%;",
            "  left: 67%;",
            "  transform: translate(-50%, -50%);",
            "  z-index: 2147483035;",
            "  flex-direction: row;",
            "  flex-wrap: nowrap;",
            "  justify-content: center;",
            "  gap: 5px;",
            "  pointer-events: auto;",
            "}",
            ".yd245-act-btn {",
            "  border-radius: 9px;",
            "  padding: 6px 10px;",
            "  font-size: 10.5px;",
            "  font-weight: 900;",
            "  cursor: pointer;",
            "  pointer-events: auto;",
            "  border: 1.5px solid #fef08a;",
            "  box-shadow: 0 4px 10px rgba(0, 0, 0, 0.7);",
            "  white-space: nowrap;",
            "}",
            ".yd245-act-draw { background: #16a34a; color: #fff; }",
            ".yd245-act-stay { background: #eab308; color: #1c0505; }",
            ".yd245-act-done { background: #dc2626; color: #fff; }",
            ".yd245-seat-slot {",
            "  position: fixed;",
            "  transform: translate(-50%, -50%);",
            "  z-index: 2147483002;",
            "  display: flex;",
            "  flex-direction: column;",
            "  align-items: center;",
            "  gap: 2px;",
            "  pointer-events: none;",
            "}",
            ".yd245-seat-pnl-badge {",
            "  padding: 1px 7px;",
            "  border-radius: 999px;",
            "  font-size: 9.5px;",
            "  font-weight: 900;",
            "  line-height: 1.2;",
            "  margin-bottom: 1px;",
            "  box-shadow: 0 3px 10px rgba(0, 0, 0, 0.75);",
            "}",
            ".yd245-seat-pnl-badge.win {",
            "  background: linear-gradient(135deg, #facc15, #eab308);",
            "  color: #1c0505;",
            "  border: 1.2px solid #fef9c3;",
            "}",
            ".yd245-claim-status-tag {",
            "  padding: 1px 6px;",
            "  border-radius: 6px;",
            "  font-size: 8px;",
            "  font-weight: 900;",
            "  line-height: 1.15;",
            "  margin-bottom: 1px;",
            "  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.65);",
            "}",
            ".yd245-claim-status-tag.want {",
            "  background: rgba(69, 10, 10, 0.92);",
            "  color: #facc15;",
            "  border: 1px solid #facc15;",
            "}",
            ".yd245-claim-status-tag.pass {",
            "  background: rgba(51, 65, 85, 0.92);",
            "  color: #cbd5e1;",
            "  border: 1px solid #94a3b8;",
            "}",
            ".yd245-lotus-badge {",
            "  position: absolute;",
            "  top: -7px;",
            "  right: -7px;",
            "  width: 21px;",
            "  height: 21px;",
            "  border-radius: 50%;",
            "  background: radial-gradient(circle, #fbcfe8, #ec4899);",
            "  border: 1.5px solid #ffffff;",
            "  display: flex;",
            "  align-items: center;",
            "  justify-content: center;",
            "  font-size: 11.5px;",
            "  z-index: 8;",
            "  box-shadow: 0 0 10px rgba(244, 114, 182, 0.95);",
            "}",
            ".yd245-seat-avatar-wrap {",
            "  position: relative;",
            "  width: 48px;",
            "  height: 48px;",
            "  border-radius: 50%;",
            "  overflow: visible;",
            "  border: 2px solid #facc15;",
            "  background: rgba(69, 10, 10, 0.92);",
            "  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.78);",
            "}",
            ".yd245-seat-slot.dealer .yd245-seat-avatar-wrap {",
            "  border-color: #f97316;",
            "  box-shadow: 0 0 14px rgba(249, 115, 22, 0.95);",
            "}",
            ".yd245-seat-avatar {",
            "  width: 100%;",
            "  height: 100%;",
            "  object-fit: cover;",
            "  display: block;",
            "  border-radius: 50%;",
            "}",
            ".yd245-seat-id-box {",
            "  min-width: 54px;",
            "  padding: 1px 6px;",
            "  border-radius: 6px;",
            "  background: rgba(24, 4, 4, 0.92);",
            "  border: 1px solid rgba(250, 204, 21, 0.65);",
            "  color: #ffe4e6;",
            "  font-size: 8.5px;",
            "  font-weight: 800;",
            "  letter-spacing: 0.4px;",
            "  text-align: center;",
            "  line-height: 1.2;",
            "}",
            ".yd245-seat-coin-box {",
            "  min-width: 58px;",
            "  padding: 2px 7px;",
            "  border-radius: 7px;",
            "  background: rgba(69, 10, 10, 0.94);",
            "  border: 1.5px solid rgba(250, 204, 21, 0.92);",
            "  color: #fde047;",
            "  font-size: 9.5px;",
            "  font-weight: 900;",
            "  text-align: center;",
            "  line-height: 1.15;",
            "}",
            ".yd245-seat-bet-tag {",
            "  padding: 1px 6px;",
            "  border-radius: 6px;",
            "  background: rgba(202, 138, 4, 0.92);",
            "  color: #ffffff;",
            "  font-size: 8px;",
            "  font-weight: 900;",
            "  border: 1px solid #fef08a;",
            "}",
            ".yd245-mini-cards {",
            "  display: flex;",
            "  gap: 3px;",
            "  margin-top: 2px;",
            "}",
            ".yd245-mini-card.back {",
            "  width: 18px;",
            "  height: 25px;",
            "  border-radius: 4px;",
            "  background: linear-gradient(145deg, #dc2626, #7f1d1d);",
            "  color: #fde047;",
            "  font-size: 9px;",
            "  font-weight: 900;",
            "  border: 1.2px solid #facc15;",
            "  display: inline-flex;",
            "  align-items: center;",
            "  justify-content: center;",
            "  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.7);",
            "}",
            ".yd245-revealed-cluster {",
            "  position: fixed;",
            "  transform: translate(-50%, -50%);",
            "  z-index: 2147483008;",
            "  display: flex;",
            "  flex-direction: column;",
            "  align-items: center;",
            "  gap: 3px;",
            "  pointer-events: none;",
            "}",
            ".yd245-revealed-cards-row {",
            "  position: relative;",
            "  display: flex;",
            "  gap: 3px;",
            "  align-items: center;",
            "}",
            ".yd245-z-badge {",
            "  position: absolute;",
            "  top: -8px;",
            "  right: -8px;",
            "  min-width: 21px;",
            "  height: 21px;",
            "  padding: 0 4px;",
            "  border-radius: 50%;",
            "  background: radial-gradient(circle at 35% 35%, #fef08a, #eab308 70%, #a16207);",
            "  color: #1c0505;",
            "  border: 1.5px solid #ffffff;",
            "  font-size: 9.5px;",
            "  font-weight: 900;",
            "  display: inline-flex;",
            "  align-items: center;",
            "  justify-content: center;",
            "  z-index: 5;",
            "  box-shadow: 0 3px 10px rgba(250, 204, 21, 0.9);",
            "}",
            ".yd245-reveal-face-card {",
            "  min-width: 31px;",
            "  height: 44px;",
            "  padding: 0 4px;",
            "  border-radius: 6px;",
            "  background: #ffffff;",
            "  border: 1.6px solid #facc15;",
            "  box-shadow: 0 6px 14px rgba(0, 0, 0, 0.82);",
            "  display: inline-flex;",
            "  align-items: center;",
            "  justify-content: center;",
            "  font-size: 13px;",
            "  font-weight: 900;",
            "  line-height: 1;",
            "}",
            ".yd245-reveal-score-label {",
            "  padding: 2px 9px;",
            "  border-radius: 999px;",
            "  background: linear-gradient(135deg, #dc2626, #991b1b);",
            "  color: #fef08a;",
            "  border: 1.2px solid #facc15;",
            "  font-size: 9.5px;",
            "  font-weight: 900;",
            "  line-height: 1.2;",
            "  box-shadow: 0 4px 10px rgba(153, 27, 27, 0.75);",
            "}"
        ].join("\n");
        document.head.appendChild(style);
    }

    function syncPlayersData() {
        var selfId = resolveGameAccountId();
        var selfAv = resolveSelfAvatar();
        if (!tournamentState.players.length) {
            tournamentState.players = buildPlayersForStage(arenaLoop.stageNo || 1, STAGE1_START_COINS);
        }
        tournamentState.players[0].id = selfId;
        tournamentState.players[0].avatar = selfAv;
        tournamentState.players[0].isSelf = true;
    }

    function renderPlayers() {
        var container = document.getElementById("yd245ArenaSeatsLayer");
        if (!container) return;
        syncPlayersData();

        var seat = SEAT_LAYOUTS[0];
        var p = tournamentState.players[0];
        var isDealer = (arenaLoop.dealerConfirmed && arenaLoop.dealerIdx === 0);
        var cls = "yd245-seat-slot " + seat.posClass + " self" + (isDealer ? " dealer" : "");
        var html = '<div class="' + cls + '" style="top:' + seat.top + ';left:' + seat.left + ';">';

        var pnlBadge = arenaLoop.seatPnlBadges[0];
        if (pnlBadge) {
            html += '<div class="yd245-seat-pnl-badge ' + pnlBadge.type + '">' + pnlBadge.text + '</div>';
        }

        if (arenaLoop.phase === "dealer_claim" && typeof arenaLoop.claimChoices[0] === "boolean") {
            if (arenaLoop.claimChoices[0] === true) {
                html += '<div class="yd245-claim-status-tag want">ဒိုင်လုမည်</div>';
            } else {
                html += '<div class="yd245-claim-status-tag pass">ဒိုင်မလုပါ</div>';
            }
        }

        html += '<div class="yd245-seat-avatar-wrap">';
        html += '<img class="yd245-seat-avatar" src="' + p.avatar + '" alt="Player">';
        if (arenaLoop.lotusSeatIdx === 0 || isDealer) {
            html += '<span class="yd245-lotus-badge"></span>';
        }
        html += '</div>';
        html += '<div class="yd245-seat-id-box">' + maskIdLast3(p.id) + (isDealer ? ' (ဒိုင်)' : '') + '</div>';
        html += '<div class="yd245-seat-coin-box">' + formatNum(p.coins) + '</div>';

        if (!isDealer && p.hand && typeof p.hand.bet === "number" && (arenaLoop.phase === "betting" || arenaLoop.cardsDealt)) {
            html += '<div class="yd245-seat-bet-tag">ထိုး ' + formatNum(p.hand.bet) + '</div>';
        }

        var revCount = arenaLoop.revealedCardCount[0] || 0;
        var totalCards = (p.hand && p.hand.cards) ? p.hand.cards.length : 0;
        var hiddenCount = Math.max(0, totalCards - revCount);

        if (arenaLoop.cardsDealt && p.hand && hiddenCount > 0) {
            html += '<div class="yd245-mini-cards">';
            for (var c = 0; c < hiddenCount; c++) {
                html += '<span class="yd245-mini-card back"></span>';
            }
            html += '</div>';
        }
        html += '</div>';

        if (arenaLoop.cardsDealt && p.hand && revCount > 0) {
            var anchor = REVEAL_CARD_ANCHORS[0] || seat;
            var shownCards = p.hand.cards.slice(0, Math.min(revCount, totalCards));
            var shownLabel = getScoreLabelText(shownCards, !!p.hand.drawn);
            var mult = getSuitedMultiplier(shownCards);
            html += '<div class="yd245-revealed-cluster" style="top:' + anchor.top + ';left:' + anchor.left + ';">';
            html += '  <div class="yd245-revealed-cards-row">';
            if (mult > 1) {
                html += '<span class="yd245-z-badge">' + mult + 'x</span>';
            }
            for (var r = 0; r < shownCards.length; r++) {
                var cd = shownCards[r];
                html += '<span class="yd245-reveal-face-card" style="color:' + cd.color + ';">' + cd.label + cd.symbol + '</span>';
            }
            html += '  </div>';
            html += '  <div class="yd245-reveal-score-label">' + shownLabel + '</div>';
            html += '</div>';
        }

        container.innerHTML = html;
    }

    function animateCardFromCenterToSeat(seatIndex, badgeText) {
        var screen = document.getElementById("yd245TournamentArenaScreen");
        var seat = SEAT_LAYOUTS[seatIndex] || SEAT_LAYOUTS[0];
        if (!screen || !seat) return;

        var fly = document.createElement("div");
        fly.className = "yd245-flying-card";
        fly.textContent = badgeText || "";
        screen.appendChild(fly);

        void fly.offsetWidth;
        fly.style.top = seat.top;
        fly.style.left = seat.left;
        fly.style.transform = "translate(-50%, -50%) scale(0.75) rotate(12deg)";
        fly.style.opacity = "0.2";

        setTimeout(function () {
            if (fly && fly.parentNode) fly.parentNode.removeChild(fly);
        }, 450);
    }

    function updateCenterTimerUi() {
        var box = document.getElementById("yd245CenterTimerCircle");
        var numEl = document.getElementById("yd245CenterTimerNum");
        var phaseEl = document.getElementById("yd245CenterTimerPhase");
        if (!box || !numEl || !phaseEl) return;

        var labelMap = {
            dealer_claim: "ဒိုင်လု",
            betting: "ထိုးကြေး",
            inspect_cards: "ထိုးသားဆွဲ",
            dealer_turn: "ဒိုင်ဆွဲချိန်",
            revealing_one_by_one: "ကတ်လှန်",
            settle: "ရလဒ်"
        };

        if (!arenaLoop.pausedAtSixRounds && !arenaLoop.eliminatedInStage2 && !arenaLoop.finalCompleted && !arenaLoop.showingRoundSummary && arenaLoop.secondsLeft > 0 && labelMap[arenaLoop.phase]) {
            box.style.display = "flex";
            numEl.textContent = String(arenaLoop.secondsLeft);
            phaseEl.textContent = labelMap[arenaLoop.phase];
        } else {
            box.style.display = "none";
        }
    }

    function hideAllInteractiveControls() {
        var claimBox = document.getElementById("yd245DealerClaimBox");
        var betBar = document.getElementById("yd245BetBar");
        var actPanel = document.getElementById("yd245ActionPanel");
        if (claimBox) claimBox.style.display = "none";
        if (betBar) betBar.style.display = "none";
        if (actPanel) actPanel.style.display = "none";
    }

    function buildSuitPipRows(card) {
        var sym = card.symbol;
        var col = card.color;
        var n = card.rank;

        function row(items) {
            var s = '<div class="yd245-pip-row" style="color:' + col + ';">';
            for (var i = 0; i < items.length; i++) {
                s += '<span>' + items[i] + '</span>';
            }
            s += '</div>';
            return s;
        }

        if (n === 5) return row([sym, sym]) + row([sym]) + row([sym, sym]);
        if (n === 4) return row([sym, sym]) + row([sym, sym]);
        if (n === 3) return row([sym]) + row([sym]) + row([sym]);
        if (n === 2) return row([sym]) + row([sym]);
        if (n === 1) return row([]) + row(['<span style="font-size:24px;">' + sym + '</span>']) + row([]);
        if (n >= 6 && n <= 8) return row([sym, sym]) + row([sym, sym]) + row([sym, sym]);
        if (n === 9) return row([sym, sym, sym]) + row([sym, sym, sym]) + row([sym, sym, sym]);
        return row([]) + row(['<span style="font-size:21px;font-weight:900;">' + card.label + ' ' + sym + '</span>']) + row([]);
    }

    function attachOmniDirectionDrag(cardEl) {
        if (!cardEl) return;
        var dragging = false;
        var startX = 0;
        var startY = 0;
        var curX = parseFloat(cardEl.getAttribute("data-dx") || "0") || 0;
        var curY = parseFloat(cardEl.getAttribute("data-dy") || "0") || 0;
        var rafId = null;

        function applyXY(dx, dy) {
            var cx = Math.max(-155, Math.min(155, dx));
            var cy = Math.max(-155, Math.min(155, dy));
            curX = cx;
            curY = cy;
            cardEl.setAttribute("data-dx", String(cx));
            cardEl.setAttribute("data-dy", String(cy));
            if (rafId) cancelAnimationFrame(rafId);
            rafId = requestAnimationFrame(function () {
                cardEl.style.transform = "translate3d(" + cx + "px, " + cy + "px, 0)";
            });
        }

        function getPoint(ev) {
            if (ev.touches && ev.touches.length) return { x: ev.touches[0].clientX, y: ev.touches[0].clientY };
            if (ev.changedTouches && ev.changedTouches.length) return { x: ev.changedTouches[0].clientX, y: ev.changedTouches[0].clientY };
            return { x: ev.clientX, y: ev.clientY };
        }

        function onDown(ev) {
            dragging = true;
            var pt = getPoint(ev);
            startX = pt.x - curX;
            startY = pt.y - curY;
            cardEl.style.transition = "none";
            if (ev.cancelable) ev.preventDefault();
        }

        function onMove(ev) {
            if (!dragging) return;
            var pt = getPoint(ev);
            applyXY(pt.x - startX, pt.y - startY);
            if (ev.cancelable) ev.preventDefault();
        }

        function onUp() {
            if (!dragging) return;
            dragging = false;
            cardEl.style.transition = "transform 0.14s ease-out";
        }

        cardEl.addEventListener("pointerdown", onDown, { passive: false });
        window.addEventListener("pointermove", onMove, { passive: false });
        window.addEventListener("pointerup", onUp);
        window.addEventListener("pointercancel", onUp);

        cardEl.addEventListener("touchstart", onDown, { passive: false });
        window.addEventListener("touchmove", onMove, { passive: false });
        window.addEventListener("touchend", onUp);
    }

    function hideSelfCardAndControlsImmediately() {
        arenaLoop.selfCardHidden = true;
        var overlay = document.getElementById("yd245CardInspectorOverlay");
        if (overlay) overlay.style.display = "none";
        var panel = document.getElementById("yd245ActionPanel");
        if (panel) panel.style.display = "none";
    }

    function renderStackedCardsView() {
        var overlay = document.getElementById("yd245CardInspectorOverlay");
        var stage = document.getElementById("yd245StackedCardsStage");
        if (!overlay || !stage) return;

        var selfP = tournamentState.players[0];
        if (!selfP || !selfP.hand || !selfP.hand.cards.length) return;

        if (isTwoCardEightOrNine(selfP.hand)) {
            hideSelfCardAndControlsImmediately();
            return;
        }

        if (arenaLoop.selfCardHidden || arenaLoop.pausedAtSixRounds || arenaLoop.eliminatedInStage2 || arenaLoop.finalCompleted || arenaLoop.showingRoundSummary) {
            overlay.style.display = "none";
            return;
        }

        var cards = selfP.hand.cards;
        var orderedLayers = (selfP.hand.drawn && cards.length >= 3)
            ? [cards[0], cards[cards.length - 1], cards[1]]
            : cards.slice();

        var layersHtml = "";
        var topIdx = orderedLayers.length - 1;

        for (var i = 0; i < orderedLayers.length; i++) {
            var cd = orderedLayers[i];
            var isTop = (i === topIdx);
            var zIdx = 2 + i;
            if (isTop) {
                layersHtml += [
                    '<div id="yd245TopOverlayCard" class="yd245-playing-card yd245-top-draggable-card" style="z-index:' + (zIdx + 25) + ';" data-dx="0" data-dy="0">',
                    '  <div class="yd245-card-top-corner" style="color:' + cd.color + ';">' + cd.label + '<br>' + cd.symbol + '</div>',
                    '  <div class="yd245-card-body-pips">' + buildSuitPipRows(cd) + '</div>',
                    '</div>'
                ].join("\n");
            } else {
                layersHtml += [
                    '<div class="yd245-playing-card" style="z-index:' + zIdx + ';">',
                    '  <div class="yd245-card-top-corner" style="color:' + cd.color + ';">' + cd.label + '<br>' + cd.symbol + '</div>',
                    '  <div class="yd245-card-body-pips">' + buildSuitPipRows(cd) + '</div>',
                    '</div>'
                ].join("\n");
            }
        }

        stage.innerHTML = layersHtml;
        overlay.style.display = "block";

        var topEl = document.getElementById("yd245TopOverlayCard");
        if (topEl) attachOmniDirectionDrag(topEl);
    }

    function bindBackdropTapToHideCard() {
        var screen = document.getElementById("yd245TournamentArenaScreen");
        if (!screen || screen.getAttribute("data-backdrop-bound")) return;
        screen.setAttribute("data-backdrop-bound", "1");

        screen.addEventListener("click", function (ev) {
            if (arenaLoop.justDrewCard) {
                arenaLoop.justDrewCard = false;
                return;
            }
            if (arenaLoop.phase !== "inspect_cards" || arenaLoop.selfCardHidden) return;
            var target = ev.target;
            if (!target) return;
            if (target.closest && (target.closest("#yd245CardInspectorOverlay") || target.closest("#yd245ActionPanel") || target.closest(".yd245-arena-back"))) {
                return;
            }
            window.yd245FinishCardInspect();
        });
    }

    function enterDealerClaimPhase() {
        if (arenaLoop.pausedAtSixRounds || arenaLoop.eliminatedInStage2 || arenaLoop.finalCompleted || arenaLoop.showingRoundSummary) return;
        clearArenaTimer();
        arenaLoop.phase = "dealer_claim";
        arenaLoop.secondsLeft = 7;
        arenaLoop.dealerConfirmed = false;
        arenaLoop.humanClaimedDealer = null;
        arenaLoop.claimChoices = {};
        arenaLoop.lotusSeatIdx = null;
        arenaLoop.lotusFinalizing = false;
        arenaLoop.cardsDealt = false;
        arenaLoop.selfCardHidden = false;
        arenaLoop.justDrewCard = false;
        arenaLoop.dealerLockedByTwoCardDo = false;
        arenaLoop.revealedSeats = {};
        arenaLoop.revealedCardCount = {};
        arenaLoop.dealerSubStep = "initial";
        hideAllInteractiveControls();
        renderBottomLeftStatusBox();
        renderRoundSummaryModal();
        renderSixRoundEliminationModal();

        var overlay = document.getElementById("yd245CardInspectorOverlay");
        if (overlay) overlay.style.display = "none";

        var claimBox = document.getElementById("yd245DealerClaimBox");
        if (claimBox) claimBox.style.display = "flex";
        updateCenterTimerUi();
        renderPlayers();
        restartMainCountdownInterval();
    }

    function pickDealerWithLotusAndProceed() {
        if (arenaLoop.lotusFinalizing || arenaLoop.pausedAtSixRounds || arenaLoop.eliminatedInStage2 || arenaLoop.finalCompleted) return;
        arenaLoop.lotusFinalizing = true;

        var claimBox = document.getElementById("yd245DealerClaimBox");
        if (claimBox) claimBox.style.display = "none";

        arenaLoop.lotusSeatIdx = 0;
        arenaLoop.dealerIdx = 0;
        arenaLoop.dealerConfirmed = true;
        arenaLoop.secondsLeft = 0;
        updateCenterTimerUi();
        renderPlayers();

        setTimeout(function () {
            if (!tournamentState.active || arenaLoop.pausedAtSixRounds || arenaLoop.eliminatedInStage2 || arenaLoop.finalCompleted) return;
            arenaLoop.lotusSeatIdx = null;
            enterBettingPhase();
        }, 450);
    }

    window.yd245ClaimDealer = function (wantDealer) {
        if (arenaLoop.lotusFinalizing) return;
        arenaLoop.humanClaimedDealer = !!wantDealer;
        arenaLoop.claimChoices[0] = !!wantDealer;
        var claimBox = document.getElementById("yd245DealerClaimBox");
        if (claimBox) claimBox.style.display = "none";
        renderPlayers();
        pickDealerWithLotusAndProceed();
    };

    function enterBettingPhase() {
        if (arenaLoop.pausedAtSixRounds || arenaLoop.eliminatedInStage2 || arenaLoop.finalCompleted) return;
        arenaLoop.phase = "betting";
        arenaLoop.secondsLeft = 6;
        arenaLoop.humanBetConfirmed = false;
        hideAllInteractiveControls();

        if (tournamentState.players[0] && tournamentState.players[0].hand) {
            tournamentState.players[0].hand.bet = null;
        }

        var betBar = document.getElementById("yd245BetBar");
        if (betBar) {
            betBar.style.display = "flex";
        }
        updateCenterTimerUi();
        renderPlayers();
    }

    window.yd245SelectBetAmount = function (amt) {
        if (arenaLoop.pausedAtSixRounds || arenaLoop.eliminatedInStage2 || arenaLoop.finalCompleted) return;
        var val = Number(amt) || 300;
        arenaLoop.humanBet = val;
        arenaLoop.humanBetConfirmed = true;
        if (tournamentState.players[0] && tournamentState.players[0].hand) {
            tournamentState.players[0].hand.bet = val;
        }
        var pills = document.querySelectorAll(".yd245-bet-pill");
        for (var i = 0; i < pills.length; i++) {
            var v = parseInt(pills[i].getAttribute("data-amt") || "0", 10);
            if (v === val) pills[i].classList.add("active");
            else pills[i].classList.remove("active");
        }
        arenaLoop.secondsLeft = 0;
        updateCenterTimerUi();
        dealCardsAndInspectPhase();
    };

    function dealCardsAndInspectPhase() {
        arenaLoop.phase = "inspect_cards";
        arenaLoop.secondsLeft = 10;
        arenaLoop.dealerHandMode = null;
        arenaLoop.dealerSubStep = "initial";
        arenaLoop.selfCardHidden = false;
        arenaLoop.justDrewCard = false;
        arenaLoop.dealerLockedByTwoCardDo = false;
        hideAllInteractiveControls();

        animateCardFromCenterToSeat(0, "");

        setTimeout(function () {
            if (!tournamentState.active || arenaLoop.pausedAtSixRounds || arenaLoop.eliminatedInStage2 || arenaLoop.finalCompleted) return;
            arenaLoop.cardsDealt = true;

            var selfP = tournamentState.players[0];
            if (selfP && selfP.hand && isTwoCardEightOrNine(selfP.hand)) {
                hideSelfCardAndControlsImmediately();
                arenaLoop.revealedSeats[0] = true;
                arenaLoop.revealedCardCount[0] = 2;
                renderPlayers();
                setTimeout(function () {
                    if (tournamentState.active) settleRoundAndNextStage();
                }, 500);
                return;
            }

            renderPlayers();
            renderStackedCardsView();
            renderActionPanel();
            updateCenterTimerUi();
        }, 320);
    }

    function renderActionPanel() {
        var panel = document.getElementById("yd245ActionPanel");
        if (!panel) return;

        var selfP = tournamentState.players[0];
        var selfIsDo = !!(selfP && selfP.hand && isTwoCardEightOrNine(selfP.hand));

        if (selfIsDo || arenaLoop.dealerLockedByTwoCardDo || arenaLoop.pausedAtSixRounds || arenaLoop.eliminatedInStage2 || arenaLoop.finalCompleted || arenaLoop.showingRoundSummary) {
            panel.style.display = "none";
            return;
        }

        var selfScore = calcShanScore(selfP && selfP.hand ? selfP.hand.cards : []);
        var btns = [];
        if (!selfP.hand.drawn) {
            btns.push('<button type="button" class="yd245-act-btn yd245-act-draw" onclick="event.stopPropagation(); window.yd245PlayerDraw()">ဆွဲရန်</button>');
        }
        if (selfScore >= 4) {
            btns.push('<button type="button" class="yd245-act-btn yd245-act-stay" onclick="event.stopPropagation(); window.yd245PlayerStay()">တော်ရန်</button>');
        }
        btns.push('<button type="button" class="yd245-act-btn yd245-act-done" onclick="event.stopPropagation(); window.yd245FinishCardInspect()">ကတ်လှန်ရန်</button>');

        panel.innerHTML = btns.join("\n");
        panel.style.display = "flex";
    }

    window.yd245PlayerDraw = function () {
        if (arenaLoop.dealerLockedByTwoCardDo) return;
        var selfP = tournamentState.players[0];
        if (!selfP || !selfP.hand || selfP.hand.drawn || isTwoCardEightOrNine(selfP.hand)) return;
        selfP.hand.drawn = true;
        selfP.hand.acted = true;

        var drawnCard = selfP.hand.extraCard;
        selfP.hand.cards.push(drawnCard);

        arenaLoop.selfCardHidden = false;
        arenaLoop.justDrewCard = true;
        if (arenaLoop.secondsLeft < 9) {
            arenaLoop.secondsLeft = 9;
            updateCenterTimerUi();
        }
        animateCardFromCenterToSeat(0, drawnCard.label + drawnCard.symbol);
        renderPlayers();
        renderStackedCardsView();
        renderActionPanel();

        setTimeout(function () {
            arenaLoop.justDrewCard = false;
        }, 120);
    };

    window.yd245PlayerStay = function () {
        var selfP = tournamentState.players[0];
        if (selfP && selfP.hand) selfP.hand.acted = true;
        arenaLoop.selfCardHidden = true;
        var overlay = document.getElementById("yd245CardInspectorOverlay");
        if (overlay) overlay.style.display = "none";
        hideAllInteractiveControls();
        renderPlayers();
        settleRoundAndNextStage();
    };

    window.yd245FinishCardInspect = function () {
        var selfP = tournamentState.players[0];
        if (selfP && selfP.hand) selfP.hand.acted = true;
        arenaLoop.selfCardHidden = true;
        var overlay = document.getElementById("yd245CardInspectorOverlay");
        if (overlay) overlay.style.display = "none";
        hideAllInteractiveControls();
        arenaLoop.revealedSeats[0] = true;
        arenaLoop.revealedCardCount[0] = (selfP && selfP.hand && selfP.hand.cards) ? selfP.hand.cards.length : 2;
        renderPlayers();
        settleRoundAndNextStage();
    };

    function finalizeStage2Champion() {
        var selfP = tournamentState.players[0];
        var selfRankNo = 1;
        arenaLoop.selfRank = selfRankNo;

        var totalPool = computePoolFromCount(lobbyState.registeredCount);
        var ninetyPercentPrize = Math.floor(totalPool * 0.9);
        var ninetyPercentK = formatKAmountNoSign(ninetyPercentPrize);

        arenaLoop.finalChampionPrizeAmount = ninetyPercentPrize;
        arenaLoop.finalSelfPrizeAmount = ninetyPercentPrize;
        arenaLoop.finalCompleted = true;

        lobbyState.winnerId = maskIdLast3(selfP ? selfP.id : "**");
        lobbyState.winnerPrizeK = ninetyPercentK;
        lobbyState.winnerRank = "အဆင့် 1";

        lobbyState.selfId = maskIdLast3(selfP ? selfP.id : "**");
        lobbyState.selfPrizeK = ninetyPercentK;
        lobbyState.selfRank = "အဆင့် 1";

        if (ninetyPercentPrize > 0) {
            creditAccountBalanceAndMail(ninetyPercentPrize, 1);
        }
        lobbyState.prizePool = 0;
        lobbyState.registeredCount = 0;
        lobbyState.selfRegistered = false;
        lobbyState.matchStarted = false;
        lobbyState.matchFinished = true;

        renderTournamentRegModal();
        syncLobbyUi();
        renderBottomLeftStatusBox();
        renderSixRoundEliminationModal();
    }

    function settleRoundAndNextStage() {
        arenaLoop.phase = "settle";
        arenaLoop.secondsLeft = 0;
        hideAllInteractiveControls();
        updateCenterTimerUi();

        var p = tournamentState.players[0];
        var pCards = (p && p.hand && p.hand.cards) ? p.hand.cards : [];
        var pMult = getSuitedMultiplier(pCards);
        var betAmt = (p && p.hand && typeof p.hand.bet === "number") ? p.hand.bet : 300;
        var netVal = betAmt * pMult;

        if (p) p.coins += netVal;
        if (arenaLoop.stageNo === 1 && arenaLoop.roundNo >= 2 && p) {
            p.coins += STAGE1_AUTO_BONUS;
            netVal += STAGE1_AUTO_BONUS;
        }

        arenaLoop.seatPnlBadges = [{ text: formatLowerK(netVal, true), type: "win" }];
        arenaLoop.roundSummaryRows = [{
            idMasked: maskIdLast3(p ? p.id : "**"),
            net: netVal,
            isSelf: true,
            isDealer: false
        }];

        renderPlayers();

        var completedRound = arenaLoop.roundNo;

        setTimeout(function () {
            if (!tournamentState.active) return;

            var overlay = document.getElementById("yd245CardInspectorOverlay");
            if (overlay) overlay.style.display = "none";
            hideAllInteractiveControls();

            arenaLoop.showingRoundSummary = true;
            arenaLoop.remainingQueueRounds = (arenaLoop.stageNo === 2) ? STAGE2_QUEUE_ROUNDS : STAGE1_QUEUE_ROUNDS;
            renderRoundSummaryModal();

            if (arenaLoop.queueCountdownId) {
                clearInterval(arenaLoop.queueCountdownId);
                arenaLoop.queueCountdownId = null;
            }

            arenaLoop.queueCountdownId = setInterval(function () {
                if (!tournamentState.active) {
                    clearInterval(arenaLoop.queueCountdownId);
                    return;
                }
                if (arenaLoop.remainingQueueRounds > 1) {
                    arenaLoop.remainingQueueRounds -= 1;
                    renderRoundSummaryModal();
                } else {
                    clearInterval(arenaLoop.queueCountdownId);
                    arenaLoop.queueCountdownId = null;
                    arenaLoop.remainingQueueRounds = 0;
                    arenaLoop.showingRoundSummary = false;
                    renderRoundSummaryModal();

                    arenaLoop.selfRank = computeSelfRankFromCoins();
                    lobbyState.selfRank = "အဆင့် " + String(arenaLoop.selfRank);
                    saveLobbyState();
                    renderTournamentRegModal();
                    renderBottomLeftStatusBox();

                    if (completedRound >= MAX_ROUNDS) {
                        if (arenaLoop.stageNo === 1) {
                            arenaLoop.stageNo = 2;
                            arenaLoop.roundNo = 1;
                            arenaLoop.seatPnlBadges = [null];
                            tournamentState.players = buildPlayersForStage(2, STAGE2_START_COINS);
                            arenaLoop.selfRank = computeSelfRankFromCoins();
                            lobbyState.selfRank = "အဆင့် " + String(arenaLoop.selfRank);
                            saveLobbyState();
                            renderTournamentRegModal();
                            renderBottomLeftStatusBox();
                            renderPlayers();
                            enterDealerClaimPhase();
                            return;
                        } else {
                            finalizeStage2Champion();
                            return;
                        }
                    }

                    arenaLoop.roundNo += 1;
                    arenaLoop.seatPnlBadges = [null];
                    renderBottomLeftStatusBox();

                    var nextHands = dealFreshHands();
                    tournamentState.players[0].hand = nextHands[0];
                    enterDealerClaimPhase();
                }
            }, 120);
        }, 1400);
    }

    function restartMainCountdownInterval() {
        if (arenaLoop.timerId) {
            clearInterval(arenaLoop.timerId);
            arenaLoop.timerId = null;
        }
        arenaLoop.timerId = setInterval(function () {
            if (!tournamentState.active || arenaLoop.pausedAtSixRounds || arenaLoop.eliminatedInStage2 || arenaLoop.finalCompleted || arenaLoop.showingRoundSummary) return;
            if (arenaLoop.secondsLeft <= 0) return;

            arenaLoop.secondsLeft -= 1;
            updateCenterTimerUi();

            if (arenaLoop.secondsLeft <= 0) {
                if (arenaLoop.phase === "dealer_claim") {
                    pickDealerWithLotusAndProceed();
                } else if (arenaLoop.phase === "betting") {
                    window.yd245SelectBetAmount(arenaLoop.humanBet || 300);
                } else if (arenaLoop.phase === "inspect_cards") {
                    window.yd245FinishCardInspect();
                }
            }
        }, 1000);
    }

    function startArenaLoop() {
        clearArenaTimer();
        arenaLoop.pausedAtSixRounds = false;
        arenaLoop.eliminatedInStage2 = false;
        arenaLoop.finalCompleted = false;
        arenaLoop.finalChampionSeatIdx = null;
        arenaLoop.finalChampionPrizeAmount = 0;
        arenaLoop.finalSelfPrizeAmount = 0;
        arenaLoop.showingRoundSummary = false;
        arenaLoop.remainingQueueRounds = 0;
        arenaLoop.dealerConfirmed = false;
        arenaLoop.cardsDealt = false;
        arenaLoop.selfCardHidden = false;
        arenaLoop.justDrewCard = false;
        arenaLoop.dealerLockedByTwoCardDo = false;
        arenaLoop.revealedSeats = {};
        arenaLoop.revealedCardCount = {};
        arenaLoop.dealerSubStep = "initial";
        arenaLoop.lotusSeatIdx = null;
        arenaLoop.lotusFinalizing = false;
        renderBottomLeftStatusBox();
        renderRoundSummaryModal();
        renderSixRoundEliminationModal();

        var banner = document.getElementById("yd245StartBanner");
        if (banner) {
            banner.classList.remove("slide-in");
            void banner.offsetWidth;
            banner.classList.add("slide-in");
        }

        arenaLoop.phase = "start_banner";
        arenaLoop.secondsLeft = 1;
        hideAllInteractiveControls();
        updateCenterTimerUi();
        renderPlayers();

        setTimeout(function () {
            if (!tournamentState.active || arenaLoop.pausedAtSixRounds || arenaLoop.eliminatedInStage2 || arenaLoop.finalCompleted || arenaLoop.showingRoundSummary) return;
            enterDealerClaimPhase();
        }, 1000);
    }

    function ensureArenaDom() {
        ensureStyles();
        if (document.getElementById("yd245TournamentArenaScreen")) return;

        var betButtonsHtml = "";
        for (var b = 0; b < BET_AMOUNTS.length; b++) {
            var amt = BET_AMOUNTS[b];
            betButtonsHtml += '<button type="button" class="yd245-bet-pill' + (amt === 300 ? ' active' : '') + '" data-amt="' + amt + '" onclick="window.yd245SelectBetAmount(' + amt + ')">' + amt + '</button>';
        }

        var screen = document.createElement("div");
        screen.id = "yd245TournamentArenaScreen";
        screen.innerHTML = [
            '<div class="yd245-arena-top">',
            '  <button type="button" class="yd245-arena-back" onclick="window.closeYd245TournamentArena()"> Back</button>',
            '  <div></div>',
            '</div>',
            '<div id="yd245StartBanner">ပြိုင်ပွဲစတင်ပါပြီ</div>',
            '<div id="yd245CenterTimerCircle">',
            '  <div id="yd245CenterTimerNum">7</div>',
            '  <div id="yd245CenterTimerPhase">ဒိုင်လု</div>',
            '</div>',
            '<div id="yd245DealerClaimBox">',
            '  <button type="button" class="yd245-claim-yes" onclick="window.yd245ClaimDealer(true)">ဒိုင်လုမည်</button>',
            '  <button type="button" class="yd245-claim-no" onclick="window.yd245ClaimDealer(false)">ဒိုင်မလုပါ</button>',
            '</div>',
            '<div id="yd245BetBar">' + betButtonsHtml + '</div>',
            '<div id="yd245CardInspectorOverlay">',
            '  <div id="yd245StackedCardsStage" class="yd245-stacked-cards-stage"></div>',
            '</div>',
            '<div id="yd245ActionPanel"></div>',
            '<div id="yd245ArenaSeatsLayer"></div>',
            '<div id="yd245FinalTopBanner"></div>',
            '<div id="yd245BottomLeftStatusBox"></div>',
            '<div id="yd245RoundSummaryModal"></div>',
            '<div id="yd245SixRoundRankModal"></div>'
        ].join("\n");
        document.body.appendChild(screen);
        bindBackdropTapToHideCard();
        renderBottomLeftStatusBox();
        renderRoundSummaryModal();
        renderSixRoundEliminationModal();
        renderPlayers();
    }

    window.openYd245TournamentArena = function () {
        var nowD = new Date();
        var regCount = Number(lobbyState.registeredCount) || 0;
        var blockedNonRegistrant = isWithin630To635(nowD) && regCount >= MIN_REGISTERED_PLAYERS && !lobbyState.selfRegistered;
        if (blockedNonRegistrant) {
            showRegNotice("စာရင်းသွင်းထားသူများသီးသန့် ဝင်ခွင့်ရှိပါသည်");
            window.openYd245TournamentRegister();
            return;
        }

        ensureArenaDom();
        syncLobbyUi();

        arenaLoop.stageNo = 1;
        tournamentState.players = buildPlayersForStage(1, STAGE1_START_COINS);
        arenaLoop.roundNo = 1;
        arenaLoop.selfRank = null;
        arenaLoop.dealerConfirmed = false;
        arenaLoop.seatPnlBadges = [null];
        arenaLoop.pausedAtSixRounds = false;
        arenaLoop.eliminatedInStage2 = false;
        arenaLoop.finalCompleted = false;
        arenaLoop.finalChampionSeatIdx = null;
        arenaLoop.finalChampionPrizeAmount = 0;
        arenaLoop.finalSelfPrizeAmount = 0;
        arenaLoop.showingRoundSummary = false;
        arenaLoop.remainingQueueRounds = 0;
        arenaLoop.cardsDealt = false;
        arenaLoop.selfCardHidden = false;
        arenaLoop.justDrewCard = false;
        arenaLoop.dealerLockedByTwoCardDo = false;
        arenaLoop.revealedSeats = {};
        arenaLoop.revealedCardCount = {};
        arenaLoop.dealerSubStep = "initial";
        arenaLoop.lotusSeatIdx = null;
        arenaLoop.lotusFinalizing = false;
        renderBottomLeftStatusBox();
        renderRoundSummaryModal();
        renderSixRoundEliminationModal();
        renderPlayers();
        tournamentState.active = true;

        if (document.body) {
            document.body.classList.add("yd245-arena-open");
            document.body.classList.add("yd245-tourney-modal-open");
        }
        setHostBottomBarsVisible(false);

        var el = document.getElementById("yd245TournamentArenaScreen");
        if (el) el.style.display = "block";
        evaluateSixThirtySchedule(new Date());
        startArenaLoop();
    };

    window.closeYd245TournamentArena = function () {
        tournamentState.active = false;
        clearArenaTimer();
        var overlay = document.getElementById("yd245CardInspectorOverlay");
        if (overlay) overlay.style.display = "none";
        var el = document.getElementById("yd245TournamentArenaScreen");
        if (el) el.style.display = "none";

        if (document.body) {
            document.body.classList.remove("yd245-arena-open");
            document.body.classList.remove("yd245-tourney-modal-open");
        }
        setHostBottomBarsVisible(true);

        evaluateSixThirtySchedule(new Date());
        syncLobbyUi();
    };

    window.yd245SetLobbyState = function (opts) {
        if (!opts || typeof opts !== "object") return;
        if (typeof opts.selfRegistered === "boolean") lobbyState.selfRegistered = opts.selfRegistered;
        if (typeof opts.registeredCount === "number") {
            lobbyState.registeredCount = Math.max(0, Math.floor(opts.registeredCount));
        }
        if (typeof opts.matchStarted === "boolean") lobbyState.matchStarted = opts.matchStarted;
        if (typeof opts.matchFinished === "boolean") lobbyState.matchFinished = opts.matchFinished;
        lobbyState.prizePool = computePoolFromCount(lobbyState.registeredCount);
        saveLobbyState();
        renderTournamentRegModal();
        syncLobbyUi();
        evaluateSixThirtySchedule(new Date());
    };

    window.yd245TriggerSixThirtyCheck = function () {
        var fake630 = new Date();
        fake630.setHours(18, 30, 5, 0);
        lobbyState.lastCheckedCycleKey = "";
        evaluateSixThirtySchedule(fake630);
    };

    window.yd245SyncLobbyDisplay = function () {
        renderTournamentRegModal();
        syncLobbyUi();
    };

    function safeRunAll() {
        try {
            evaluateSixThirtySchedule(new Date());
            removeFloatingLobbyButton();
            removeYellowPlayButton();
            bindTournamentCardClick();
        } catch (e) {}
    }

    setInterval(safeRunAll, 1000);

    document.addEventListener("DOMContentLoaded", function () {
        safeRunAll();
        try {
            renderTournamentRegModal();
            syncLobbyUi();
        } catch (e) {}
    });

    safeRunAll();
    try {
        renderTournamentRegModal();
        syncLobbyUi();
    } catch (e) {}
})();
 