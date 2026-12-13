(function () {
    if (typeof io !== "function") return;
    var SERVER_URL = window.YD245_WINGO_SERVER_URL || "http://localhost:3000";
    var socket = io(SERVER_URL, { transports: ["websocket", "polling"] });

    var lgPeriod = null;
    var lgSec = 30;
    var lgHistory = [];
    var lgMyHistory = [];
    var lgTab = "all";
    var lgPage = 1;
    var lgPageSize = 10;

    function getUid() {
        var el = document.getElementById("displayId") || document.getElementById("meModalId");
        if (el && el.textContent) {
            var c = el.textContent.replace(/^UID:\s*/i, "").replace(/^ID:\s*/i, "").trim();
            if (c) return c;
        }
        return "17651668";
    }

    function fmtK(n) {
        var v = Number(n) || 0;
        var p = v.toFixed(2).split(".");
        p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, ",");
        return "K" + p.join(".");
    }

    function applyBal(n) {
        if (typeof n !== "number" || isNaN(n)) return;
        ["userUnit", "wingoBalance", "likegoBalance", "meModalUnit"].forEach(function (id) {
            var el = document.getElementById(id);
            if (el) el.textContent = fmtK(n);
        });
    }

    function renderLikeGoClock() {
        var cdEl = document.getElementById("likegoCountdown");
        var pEl = document.getElementById("likegoPeriodNumDisplay");
        var lockBox = document.getElementById("likegoLockOverlay");
        var leftD = document.getElementById("likegoLockDigitLeft");
        var rightD = document.getElementById("likegoLockDigitRight");

        var s = Math.max(0, Math.floor(Number(lgSec) || 0));
        var m = Math.floor(s / 60);
        var r = s % 60;

        if (cdEl) cdEl.textContent = String(m).padStart(2, "0") + " : " + String(r).padStart(2, "0");
        if (pEl && lgPeriod !== null) pEl.textContent = "ပွဲစဉ်အမှတ်- " + String(lgPeriod);

        if (lockBox) {
            if (s > 0 && s <= 5) {
                lockBox.style.display = "flex";
                if (leftD) leftD.textContent = "0";
                if (rightD) rightD.textContent = String(s);
            } else {
                lockBox.style.display = "none";
            }
        }
    }

    function renderLikeGoHistory() {
        var listEl = document.getElementById("likegoHistoryList");
        var indEl = document.getElementById("likegoPageIndicator");
        if (!listEl) return;

        var src = lgTab === "my" ? lgMyHistory : lgHistory;
        var totalPages = Math.max(1, Math.ceil(src.length / lgPageSize));
        if (lgPage > totalPages) lgPage = totalPages;
        if (lgPage < 1) lgPage = 1;

        var start = (lgPage - 1) * lgPageSize;
        var rows = src.slice(start, start + lgPageSize);

        if (lgTab === "my") {
            listEl.innerHTML = rows.length
                ? rows.map(function (m) {
                    return '<div style="display:flex;justify-content:space-between;padding:6px 8px;font-size:11px;border-bottom:1px solid rgba(148,163,184,0.18);">' +
                        '<span>' + m.period + '</span>' +
                        '<span>' + fmtK(m.totalBet) + '</span>' +
                        '<span style="color:' + (m.netProfit >= 0 ? "#4ade80" : "#f87171") + ';">' + (m.netProfit >= 0 ? "+" : "") + fmtK(m.netProfit) + '</span>' +
                        '</div>';
                }).join("")
                : '<div style="padding:12px;text-align:center;color:#94a3b8;font-size:11px;">မှတ်တမ်း မရှိသေးပါ</div>';
        } else {
            listEl.innerHTML = rows.length
                ? rows.map(function (item) {
                    var sz = item.size === "big" ? "အကြီး" : "သေး";
                    return '<div style="display:flex;justify-content:space-between;padding:6px 8px;font-size:11px;border-bottom:1px solid rgba(148,163,184,0.18);">' +
                        '<span>' + item.period + '</span>' +
                        '<strong style="color:#fde047;">' + item.number + '</strong>' +
                        '<span>' + sz + '</span>' +
                        '</div>';
                }).join("")
                : '<div style="padding:12px;text-align:center;color:#94a3b8;font-size:11px;">ရလဒ် စောင့်ဆိုင်းနေပါသည်...</div>';
        }

        if (indEl) indEl.textContent = lgPage + "/" + totalPages;
    }

    window.openLikeGoBet = function (category, selectionText) {
        var code = selectionText === "အကြီး" ? "big" : (selectionText === "သေး" ? "small" : String(selectionText).trim());
        var amtStr = prompt("Like Go (" + selectionText + ") ထိုးမည့်ပမာဏ ထည့်ပါ:", "100");
        if (amtStr === null) return;
        var amount = Math.floor(Number(amtStr) || 0);
        if (amount <= 0) {
            alert("ပမာဏ မှန်ကန်စွာ ထည့်ပါ");
            return;
        }

        socket.emit("likego:bet", {
            userId: getUid(),
            selection: code,
            amount: amount
        }, function (res) {
            if (!res || !res.ok) {
                alert(res && res.message ? res.message : "ထိုး၍ မရပါ");
                return;
            }
            if (typeof res.balance === "number") applyBal(res.balance);
            alert("Like Go ထိုးကြေး အောင်မြင်ပါပြီ (" + selectionText + " - " + fmtK(amount) + ")");
        });
    };

    window.switchLikeGoHistoryTab = function (tab) {
        lgTab = tab === "my" ? "my" : "all";
        lgPage = 1;
        var a = document.getElementById("likegoTabAll");
        var m = document.getElementById("likegoTabMy");
        if (a) a.classList.toggle("active", lgTab === "all");
        if (m) m.classList.toggle("active", lgTab === "my");
        renderLikeGoHistory();
    };

    window.changeLikeGoPage = function (delta) {
        lgPage = Math.max(1, lgPage + delta);
        renderLikeGoHistory();
    };

    socket.on("connect", function () {
        socket.emit("likego:join", { userId: getUid() });
    });

    socket.on("likego:init", function (d) {
        lgPeriod = d.period;
        lgSec = Number(d.remainingSec) || 30;
        if (typeof d.balance === "number") applyBal(d.balance);
        if (Array.isArray(d.history)) {
            lgHistory = d.history;
            renderLikeGoHistory();
        }
        renderLikeGoClock();
    });

    socket.on("likego:tick", function (d) {
        lgPeriod = d.period;
        lgSec = Number(d.remainingSec) || 0;
        renderLikeGoClock();
    });

    socket.on("likego:result", function (p) {
        if (p && Array.isArray(p.history)) {
            lgHistory = p.history;
            renderLikeGoHistory();
        }
    });

    socket.on("likego:settlement", function (s) {
        if (!s) return;
        if (typeof s.balance === "number") applyBal(s.balance);
        if (s.totalBet > 0) {
            lgMyHistory.unshift({
                period: s.period,
                totalBet: s.totalBet,
                netProfit: s.netProfit
            });
            if (lgTab === "my") renderLikeGoHistory();
        }
    });
})();
