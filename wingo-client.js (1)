(function () {
    if (typeof io !== "function") return;

    var SERVER_URL = window.YD245_WINGO_SERVER_URL || "http://localhost:3000";
    var socket = io(SERVER_URL, {
        transports: ["websocket", "polling"]
    });

    var pendingBet = {
        category: "Size",
        selectionLabel: "အကြီး",
        serverCode: "big",
        baseAmount: 10,
        multiplier: 1
    };

    var currentPeriod = null;
    var currentRemainingSec = 30;
    var historyItems = [];
    var myHistoryItems = [];
    var activeHistoryTab = "all";
    var currentPage = 1;
    var pageSize = 10;

    function normalizeSelectionCode(rawSel) {
        var s = String(rawSel || "").trim().toLowerCase();
        if (s === "အကြီး" || s === "big") return "big";
        if (s === "သေး" || s === "small") return "small";
        if (s === "အစိမ်းရောင်" || s === "green") return "green";
        if (s === "ခရမ်းရောင်" || s === "violet") return "violet";
        if (s === "အနီရောင်" || s === "red") return "red";
        return s;
    }

    function formatDisplayBalance(num) {
        var val = Number(num) || 0;
        var fixed = val.toFixed(2).split(".");
        fixed[0] = fixed[0].replace(/\B(?=(\d{3})+(?!\d))/g, ",");
        return "K" + fixed.join(".");
    }

    function getUserIdForServer() {
        var el = document.getElementById("displayId") || document.getElementById("meModalId");
        if (el && el.textContent) {
            var clean = el.textContent.replace(/^UID:\s*/i, "").replace(/^ID:\s*/i, "").trim();
            if (clean) return clean;
        }
        return "17651668";
    }

    function syncBalancesAcrossUi(amountNum) {
        if (typeof amountNum !== "number" || isNaN(amountNum)) return;
        var text = formatDisplayBalance(amountNum);
        ["userUnit", "wingoBalance", "likegoBalance", "meModalUnit"].forEach(function (id) {
            var el = document.getElementById(id);
            if (el) el.textContent = text;
        });
        if (typeof window.currentUserUnit === "number") {
            window.currentUserUnit = Number(amountNum.toFixed(2));
        }
    }

    function renderTimerAndPeriod() {
        var cdEl = document.getElementById("wingoCountdown");
        var pEl = document.getElementById("wingoPeriodNumDisplay");
        var lockOverlay = document.getElementById("fiveSecLockOverlay");
        var leftD = document.getElementById("lockDigitLeft");
        var rightD = document.getElementById("lockDigitRight");

        var sec = Math.max(0, Math.floor(Number(currentRemainingSec) || 0));
        var mins = Math.floor(sec / 60);
        var remS = sec % 60;

        if (cdEl) {
            cdEl.textContent = String(mins).padStart(2, "0") + " : " + String(remS).padStart(2, "0");
        }
        if (pEl && currentPeriod !== null) {
            pEl.textContent = "ပွဲစဉ်အမှတ်- " + String(currentPeriod);
        }

        if (lockOverlay) {
            if (sec > 0 && sec <= 5) {
                lockOverlay.style.display = "flex";
                if (leftD) leftD.textContent = "0";
                if (rightD) rightD.textContent = String(sec);
            } else {
                lockOverlay.style.display = "none";
            }
        }
    }

    function renderRecentBalls(list) {
        var box = document.getElementById("recentBallsPreview");
        if (!box) return;
        var top5 = (Array.isArray(list) ? list : []).slice(0, 5);
        box.innerHTML = top5.map(function (item) {
            var colors = Array.isArray(item.colors) ? item.colors : [];
            var cls = "w-ball ";
            if (colors.indexOf("red") !== -1 && colors.indexOf("violet") !== -1) cls += "red-violet";
            else if (colors.indexOf("green") !== -1 && colors.indexOf("violet") !== -1) cls += "green-violet";
            else if (colors.indexOf("green") !== -1) cls += "green";
            else cls += "red";
            return '<span class="' + cls + '" style="width:20px;height:20px;font-size:10px;display:inline-flex;align-items:center;justify-content:center;border-radius:50%;margin-right:3px;">' + item.number + '</span>';
        }).join("");
    }

    function renderHistoryTable() {
        var listEl = document.getElementById("wingoHistoryList");
        var indEl = document.getElementById("pageIndicator");
        if (!listEl) return;

        var source = activeHistoryTab === "my" ? myHistoryItems : historyItems;
        var totalPages = Math.max(1, Math.ceil(source.length / pageSize));
        if (currentPage > totalPages) currentPage = totalPages;
        if (currentPage < 1) currentPage = 1;

        var start = (currentPage - 1) * pageSize;
        var slice = source.slice(start, start + pageSize);

        if (activeHistoryTab === "my") {
            listEl.innerHTML = slice.length
                ? slice.map(function (m) {
                    var profitTxt = (m.netProfit >= 0 ? "+" : "") + formatDisplayBalance(m.netProfit);
                    return '<div class="wingo-history-row">' +
                        '<span>' + m.period + '</span>' +
                        '<span>' + m.selection + '</span>' +
                        '<span>' + formatDisplayBalance(m.totalBet) + '</span>' +
                        '<span style="color:' + (m.netProfit >= 0 ? "#4ade80" : "#f87171") + ';font-weight:800;">' + profitTxt + '</span>' +
                        '</div>';
                }).join("")
                : '<div style="padding:12px;text-align:center;color:#94a3b8;font-size:11px;">မှတ်တမ်း မရှိသေးပါ</div>';
        } else {
            listEl.innerHTML = slice.length
                ? slice.map(function (r) {
                    var sizeMy = r.size === "big" ? "အကြီး" : "သေး";
                    var colorMy = (Array.isArray(r.colors) ? r.colors : []).map(function (c) {
                        if (c === "green") return "အစိမ်း";
                        if (c === "red") return "အနီ";
                        if (c === "violet") return "ခရမ်း";
                        return c;
                    }).join(", ");
                    return '<div class="wingo-history-row">' +
                        '<span>' + r.period + '</span>' +
                        '<strong style="color:#fde047;">' + r.number + '</strong>' +
                        '<span>' + sizeMy + '</span>' +
                        '<span>' + colorMy + '</span>' +
                        '</div>';
                }).join("")
                : '<div style="padding:12px;text-align:center;color:#94a3b8;font-size:11px;">ရလဒ် စောင့်ဆိုင်းနေပါသည်...</div>';
        }

        if (indEl) indEl.textContent = currentPage + "/" + totalPages;
    }

    function updateBetTotalPreview() {
        var total = (Number(pendingBet.baseAmount) || 10) * Math.max(1, parseInt(pendingBet.multiplier, 10) || 1);
        var prevEl = document.getElementById("totalBetPreview");
        if (prevEl) prevEl.textContent = formatDisplayBalance(total);
    }

    window.openBetPanel = function (category, selectionText) {
        pendingBet.category = category;
        pendingBet.selectionLabel = selectionText;
        pendingBet.serverCode = normalizeSelectionCode(selectionText);
        pendingBet.baseAmount = 10;
        pendingBet.multiplier = 1;

        var badgeEl = document.getElementById("betPanelSelectionBadge");
        var multInput = document.getElementById("betMultiplierInput");
        var modal = document.getElementById("betModal");

        if (badgeEl) badgeEl.textContent = "ရွေးချယ်ပါ။ " + selectionText;
        if (multInput) multInput.value = "1";
        updateBetTotalPreview();
        if (modal) modal.style.display = "flex";
    };

    window.closeBetPanel = function () {
        var modal = document.getElementById("betModal");
        if (modal) modal.style.display = "none";
    };

    window.setBaseAmount = function (amt, btnEl) {
        pendingBet.baseAmount = Number(amt) || 10;
        document.querySelectorAll(".bp-amt-btn").forEach(function (b) { b.classList.remove("active"); });
        if (btnEl) btnEl.classList.add("active");
        updateBetTotalPreview();
    };

    window.adjustMultiplier = function (delta) {
        var inp = document.getElementById("betMultiplierInput");
        var cur = Math.max(1, parseInt(inp && inp.value ? inp.value : pendingBet.multiplier, 10) || 1);
        var next = Math.max(1, cur + delta);
        pendingBet.multiplier = next;
        if (inp) inp.value = String(next);
        updateBetTotalPreview();
    };

    window.manualMultiplierChange = function (val) {
        var next = Math.max(1, parseInt(val, 10) || 1);
        pendingBet.multiplier = next;
        updateBetTotalPreview();
    };

    window.selectMultMultiplier = function (mult, btnEl) {
        pendingBet.multiplier = Math.max(1, parseInt(mult, 10) || 1);
        var inp = document.getElementById("betMultiplierInput");
        if (inp) inp.value = String(pendingBet.multiplier);
        document.querySelectorAll(".bp-mult-btn").forEach(function (b) { b.classList.remove("active"); });
        if (btnEl) btnEl.classList.add("active");
        updateBetTotalPreview();
    };

    window.confirmPlaceBet = function () {
        var totalAmount = (Number(pendingBet.baseAmount) || 10) * Math.max(1, parseInt(pendingBet.multiplier, 10) || 1);
        socket.emit("wingo:bet", {
            userId: getUserIdForServer(),
            selection: pendingBet.serverCode,
            amount: totalAmount
        }, function (res) {
            if (!res || !res.ok) {
                alert(res && res.message ? res.message : "ထိုး၍ မရပါ");
                return;
            }
            if (typeof res.balance === "number") {
                syncBalancesAcrossUi(res.balance);
            }
            window.closeBetPanel();
            alert("ထိုးကြေး အောင်မြင်ပါပြီ (" + pendingBet.selectionLabel + " - " + formatDisplayBalance(totalAmount) + ")");
        });
    };

    window.switchHistoryTab = function (tab) {
        activeHistoryTab = tab === "my" ? "my" : "all";
        currentPage = 1;
        var tAll = document.getElementById("tabAll");
        var tMy = document.getElementById("tabMy");
        if (tAll) tAll.classList.toggle("active", activeHistoryTab === "all");
        if (tMy) tMy.classList.toggle("active", activeHistoryTab === "my");
        renderHistoryTable();
    };

    window.changePage = function (delta) {
        currentPage = Math.max(1, currentPage + delta);
        renderHistoryTable();
    };

    socket.on("connect", function () {
        socket.emit("wingo:join", { userId: getUserIdForServer() });
    });

    socket.on("wingo:init", function (data) {
        currentPeriod = data.period;
        currentRemainingSec = Number(data.remainingSec) || 60;
        if (typeof data.balance === "number") syncBalancesAcrossUi(data.balance);
        if (Array.isArray(data.history)) {
            historyItems = data.history;
            renderRecentBalls(historyItems);
            renderHistoryTable();
        }
        renderTimerAndPeriod();
    });

    socket.on("wingo:tick", function (data) {
        currentPeriod = data.period;
        currentRemainingSec = Number(data.remainingSec) || 0;
        renderTimerAndPeriod();
    });

    socket.on("wingo:result", function (payload) {
        if (Array.isArray(payload.history)) {
            historyItems = payload.history;
            renderRecentBalls(historyItems);
            renderHistoryTable();
        }
    });

    socket.on("wingo:settlement", function (settle) {
        if (typeof settle.balance === "number") {
            syncBalancesAcrossUi(settle.balance);
        }
        if (settle.totalBet > 0) {
            myHistoryItems.unshift({
                period: settle.period,
                selection: settle.userId,
                totalBet: settle.totalBet,
                totalPayout: settle.totalPayout,
                netProfit: settle.netProfit
            });
            if (activeHistoryTab === "my") renderHistoryTable();
        }
    });
})();
