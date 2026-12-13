(function () {
    if (typeof io !== "function") return;
    var SERVER_URL = window.YD245_WINGO_SERVER_URL || "http://localhost:3000";
    var socket = io(SERVER_URL, { transports: ["websocket", "polling"] });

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
        ["userUnit", "wingoBalance", "likegoBalance", "meModalUnit", "bbUserUnit"].forEach(function (id) {
            var el = document.getElementById(id);
            if (el) el.textContent = id === "bbUserUnit" ? Number(n).toFixed(2) : fmtK(n);
        });
    }

    socket.on("wallet:sync", function (d) {
        if (d && typeof d.balance === "number") applyBal(d.balance);
    });

    socket.on("tournament:state", function (st) {
        if (!st || typeof st.pool !== "number") return;
        var count = Math.floor(st.pool / (st.entryFee || 10000));
        if (typeof window.setYd245RealRegistrations === "function") {
            window.setYd245RealRegistrations(count);
        }
    });

    socket.on("tournament:refunded", function (info) {
        if (typeof window.pushYd245EnvelopeMessage === "function") {
            window.pushYd245EnvelopeMessage({
                category: "ပြိုင်ပွဲ ဝင်ကြေး ပြန်အမ်းငွေ",
                title: "ပြိုင်ပွဲ ဝင်ကြေး ပြန်အမ်းငွေ",
                amount: info && info.amount ? info.amount : 10000,
                message: (info && info.message) || "ပြိုင်ပွဲ ဆုကြေး 5 သိန်းမပြည့်သဖြင့် ဝင်ကြေး 10,000 ပြန်အမ်းပေးလိုက်ပါသည်။"
            });
        }
    });

    var prevEnterBB = window.enterBullBullRoom;
    window.enterBullBullRoom = function (tier, admittance, ante) {
        socket.emit("bull:join", {
            userId: getUid(),
            tier: tier,
            admittance: admittance,
            ante: ante
        }, function (res) {
            if (res && typeof res.balance === "number") applyBal(res.balance);
            window.dispatchEvent(new CustomEvent("bull:serverJoined", { detail: res }));
        });
        if (typeof prevEnterBB === "function") {
            return prevEnterBB.apply(this, arguments);
        }
    };

    var prevConfirmReg = window.confirmYd245TournamentReg;
    window.confirmYd245TournamentReg = function () {
        socket.emit("tournament:register", { userId: getUid() }, function (res) {
            if (res && res.ok && typeof res.balance === "number") {
                applyBal(res.balance);
            }
        });
        if (typeof prevConfirmReg === "function") {
            return prevConfirmReg.apply(this, arguments);
        }
    };
})();
