(function () {
    var TG_BOT_TOKEN = "9126836561:AAHP1yQ1qOtVaJ9jAfDNIToaTtnpGCTLI2U";
    var TG_ADMIN_CHAT_ID = "8282362942";
    var SERVER_BASE_URL = "http://localhost:3000";

    var DEP_PHONES = {
        KBZPay: "09422625620",
        WavePay: "09755246516"
    };

    var DEP_TIERS = [
        { amount: 5000, label: "5K", bonus: 0, bonusText: "" },
        { amount: 10000, label: "10K", bonus: 0, bonusText: "" },
        { amount: 30000, label: "30K", bonus: 900, bonusText: "ဘောနပ်စ် + K 900" },
        { amount: 50000, label: "50K", bonus: 1500, bonusText: "ဘောနပ်စ် + K 1.5K" },
        { amount: 100000, label: "100K", bonus: 3000, bonusText: "ဘောနပ်စ် + K 3K" },
        { amount: 300000, label: "300K", bonus: 9000, bonusText: "ဘောနပ်စ် + K 9K" },
        { amount: 500000, label: "500K", bonus: 15000, bonusText: "ဘောနပ်စ် + K 15K" },
        { amount: 800000, label: "800K", bonus: 24000, bonusText: "ဘောနပ်စ် + K 24K" },
        { amount: 1000000, label: "1M", bonus: 30000, bonusText: "ဘောနပ်စ် + K 30K" }
    ];

    function buildMsgInlineKeyboard(uid, amount, bonus, total, orderNo) {
        return {
            inline_keyboard: [[
                {
                    text: "ငွေသွင်းရောက်ရှိပါသည်",
                    callback_data: "dep_ok|" + uid + "|" + amount + "|" + bonus + "|" + total + "|" + orderNo
                },
                {
                    text: "ပယ်ချလိုက်သည်",
                    callback_data: "dep_no|" + uid + "|" + orderNo
                }
            ]]
        };
    }

    var depState = {
        method: "KBZPay",
        amount: 5000,
        bonus: 0,
        step: 1,
        timerSec: 1800,
        timerId: null,
        syncId: null
    };

    var appliedOrderIds = {};

    function calcBonusForAmount(amt) {
        var n = Number(amt) || 0;
        if (n < 30000) return 0;

        for (var i = 0; i < DEP_TIERS.length; i++) {
            if (DEP_TIERS[i].amount === n) {
                return Number(DEP_TIERS[i].bonus || 0);
            }
        }

        return Math.round(n * 0.03);
    }

    function fmtNum(n) {
        return Number(n || 0).toLocaleString("en-US");
    }

    function fmtMoney2(n) {
        var num = Number(n || 0);
        return num.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    }

    function getNowDateTime() {
        var now = new Date();
        var pad = function (x) { return x < 10 ? "0" + x : String(x); };
        return (
            now.getFullYear() + "-" +
            pad(now.getMonth() + 1) + "-" +
            pad(now.getDate()) + " " +
            pad(now.getHours()) + ":" +
            pad(now.getMinutes()) + ":" +
            pad(now.getSeconds())
        );
    }

    function getUserUid() {
        var el = document.getElementById("displayId") || document.getElementById("meModalId");
        if (el && el.textContent) {
            var clean = String(el.textContent).replace(/^UID:\s*/i, "").replace(/^ID:\s*/i, "").trim();
            if (clean) return clean;
        }
        return "17651668";
    }

    function getCurrentBalance() {
        if (typeof window.yd245GetSpendableBalance === "function") {
            var sp = Number(window.yd245GetSpendableBalance() || 0);
            if (sp > 0) return sp;
        }
        if (typeof window.currentUserUnit === "number") return window.currentUserUnit;
        var el = document.getElementById("userUnit");
        if (el) {
            var v = parseFloat(String(el.textContent || "").replace(/[^0-9.-]/g, ""));
            if (!isNaN(v)) return v;
        }
        return 0;
    }

    function syncAllBalanceElements(newVal) {
        var clean = Math.max(0, Number(newVal || 0));
        var formatted = "K" + fmtMoney2(clean);
        if (typeof window.currentUserUnit === "number") {
            window.currentUserUnit = Number(clean.toFixed(2));
        }
        var ids = ["userUnit", "wingoBalance", "likeGoBalance", "likegoBalance", "meModalUnit", "bbUserUnit", "sicboBalance"];
        ids.forEach(function (id) {
            var el = document.getElementById(id);
            if (el) el.textContent = formatted;
        });
        if (typeof window.saveUserData === "function") {
            try { window.saveUserData(); } catch (e) {}
        }
        if (typeof window.updateUnitsDisplay === "function") {
            try { window.updateUnitsDisplay(); } catch (e) {}
        }
    }

    function addBalanceWithBonus(baseAmt, bonusAmt, orderKey) {
        var amt = Math.max(0, Number(baseAmt || 0));
        var exactBonus = amt > 0 ? calcBonusForAmount(amt) : Math.max(0, Number(bonusAmt || 0));
        var totalAdd = Number((amt + exactBonus).toFixed(2));
        if (totalAdd <= 0) return;

        if (orderKey) {
            if (appliedOrderIds[orderKey]) return;
            try {
                if (localStorage.getItem("yd245_dep_applied_" + orderKey) === "1") {
                    appliedOrderIds[orderKey] = true;
                    return;
                }
                localStorage.setItem("yd245_dep_applied_" + orderKey, "1");
            } catch (e) {}
            appliedOrderIds[orderKey] = true;
        }

        var beforeBal = getCurrentBalance();

        if (typeof window.markYd245RealDepositSuccess === "function") {
            window.markYd245RealDepositSuccess(amt, exactBonus);
            if (typeof window.yd245GetSpendableBalance === "function") {
                var synced = Number(window.yd245GetSpendableBalance() || 0);
                if (synced > 0) {
                    syncAllBalanceElements(synced);
                    return;
                }
            }
        }

        syncAllBalanceElements(beforeBal + totalAdd);
    }

    function loadDepositHistory() {
        try {
            var arr = JSON.parse(localStorage.getItem("yd245_deposit_history") || "[]");
            return Array.isArray(arr) ? arr : [];
        } catch (e) {
            return [];
        }
    }

    function saveDepositHistory(arr) {
        try {
            localStorage.setItem("yd245_deposit_history", JSON.stringify(arr));
        } catch (e) {}
    }

    function markOrderApproved(orderNo, amountOverride, bonusOverride, totalOverride) {
        var hist = loadDepositHistory();
        var changed = false;
        for (var i = 0; i < hist.length; i++) {
            if (hist[i].orderNo === orderNo && hist[i].status !== "✅ ငွေသွင်းရောက်ရှိပါသည်") {
                var baseAmt = typeof amountOverride === "number" && amountOverride > 0
                    ? amountOverride
                    : Number(hist[i].amount || 0);
                var bonusAmt = baseAmt > 0
                    ? calcBonusForAmount(baseAmt)
                    : (typeof bonusOverride === "number" && bonusOverride >= 0 ? bonusOverride : Number(hist[i].bonus || 0));
                var totAmt = baseAmt > 0
                    ? (baseAmt + bonusAmt)
                    : (typeof totalOverride === "number" && totalOverride > 0 ? totalOverride : 0);

                if (baseAmt <= 0 && totAmt > 0) {
                    baseAmt = totAmt;
                    bonusAmt = calcBonusForAmount(baseAmt);
                }

                addBalanceWithBonus(baseAmt, bonusAmt, orderNo);
                hist[i].amount = baseAmt;
                hist[i].bonus = bonusAmt;
                hist[i].total = baseAmt + bonusAmt;
                hist[i].status = "✅ ငွေသွင်းရောက်ရှိပါသည်";
                hist[i].approvedAt = getNowDateTime();
                changed = true;
            }
        }
        if (changed) {
            saveDepositHistory(hist);
            if (depState.step === 1) renderDepositPage();
        }
        return changed;
    }

    function markOrderRejected(orderNo) {
        var hist = loadDepositHistory();
        var changed = false;
        for (var i = 0; i < hist.length; i++) {
            if (hist[i].orderNo === orderNo && hist[i].status !== "❌ ပယ်ချလိုက်သည်") {
                hist[i].status = "❌ ပယ်ချလိုက်သည်";
                changed = true;
            }
        }
        if (changed) {
            saveDepositHistory(hist);
            if (depState.step === 1) renderDepositPage();
        }
    }

    window.yd245ApproveDepositByOrder = function (orderNo, totalOverride) {
        return markOrderApproved(orderNo, undefined, undefined, totalOverride);
    };

    function pollTelegramCallbacksDirectly() {
        var lastOffset = Number(localStorage.getItem("yd245_tg_offset") || "0");
        var url = "https://api.telegram.org/bot" + TG_BOT_TOKEN + "/getUpdates?timeout=1" + (lastOffset > 0 ? "&offset=" + lastOffset : "");

        fetch(url)
            .then(function (r) {
                if (r.status === 409) {
                    localStorage.setItem("yd245_tg_offset", "0");
                    return null;
                }
                return r.json();
            })
            .then(function (data) {
                if (!data || !data.ok || !Array.isArray(data.result)) return;
                data.result.forEach(function (upd) {
                    if (upd.update_id >= lastOffset) {
                        lastOffset = upd.update_id + 1;
                        localStorage.setItem("yd245_tg_offset", String(lastOffset));
                    }
                    if (upd.callback_query) {
                        var cq = upd.callback_query;
                        var cdata = String(cq.data || "");
                        var parts = cdata.split("|");
                        var act = parts[0];
                        var nowStr = getNowDateTime();

                        if (act === "dep_ok") {
                            var baseAmt = Number(parts[2] || 0);
                            var bonusAmt = baseAmt > 0 ? calcBonusForAmount(baseAmt) : Number(parts[3] || 0);
                            var totalUnit = baseAmt > 0 ? (baseAmt + bonusAmt) : Number(parts[4] || 0);
                            var ordNo = parts[5] || ("cb_" + (cq.id || upd.update_id));

                            var matched = markOrderApproved(ordNo, baseAmt, bonusAmt, totalUnit);
                            if (!matched && totalUnit > 0) {
                                addBalanceWithBonus(baseAmt > 0 ? baseAmt : totalUnit, baseAmt > 0 ? bonusAmt : 0, ordNo);
                            }

                            fetch("https://api.telegram.org/bot" + TG_BOT_TOKEN + "/answerCallbackQuery", {
                                method: "POST",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({
                                    callback_query_id: cq.id,
                                    text: "✅ ငွေသွင်းရောက်ရှိပါသည်",
                                    show_alert: false
                                })
                            }).catch(function () {});

                            if (cq.message && cq.message.chat && cq.message.message_id) {
                                var edited =
                                    (cq.message.text || "") +
                                    "\n━━━━━━━━━━━━━━━\n" +
                                    "✅ ငွေသွင်းရောက်ရှိပါသည်\n" +
                                    "• Date & Time: " + nowStr;

                                fetch("https://api.telegram.org/bot" + TG_BOT_TOKEN + "/editMessageText", {
                                    method: "POST",
                                    headers: { "Content-Type": "application/json" },
                                    body: JSON.stringify({
                                        chat_id: cq.message.chat.id,
                                        message_id: cq.message.message_id,
                                        text: edited
                                    })
                                }).catch(function () {});
                            }
                        } else if (act === "dep_no") {
                            var rOrd = parts[2] || "";
                            if (rOrd) markOrderRejected(rOrd);

                            fetch("https://api.telegram.org/bot" + TG_BOT_TOKEN + "/answerCallbackQuery", {
                                method: "POST",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({
                                    callback_query_id: cq.id,
                                    text: "❌ ပယ်ချလိုက်သည်",
                                    show_alert: false
                                })
                            }).catch(function () {});

                            if (cq.message && cq.message.chat && cq.message.message_id) {
                                var rejText =
                                    (cq.message.text || "") +
                                    "\n━━━━━━━━━━━━━━━\n" +
                                    "❌ ပယ်ချလိုက်သည်\n" +
                                    "• Date & Time: " + nowStr;

                                fetch("https://api.telegram.org/bot" + TG_BOT_TOKEN + "/editMessageText", {
                                    method: "POST",
                                    headers: { "Content-Type": "application/json" },
                                    body: JSON.stringify({
                                        chat_id: cq.message.chat.id,
                                        message_id: cq.message.message_id,
                                        text: rejText
                                    })
                                }).catch(function () {});
                            }
                        }
                    }
                });
            })
            .catch(function () {});
    }

    function startBackgroundSync() {
        stopBackgroundSync();
        pollTelegramCallbacksDirectly();
        depState.syncId = setInterval(pollTelegramCallbacksDirectly, 3000);
    }

    function stopBackgroundSync() {
        if (depState.syncId) {
            clearInterval(depState.syncId);
            depState.syncId = null;
        }
    }

    function startPayTimer() {
        stopPayTimer();
        depState.timerSec = 1800;
        updateTimerText();
        depState.timerId = setInterval(function () {
            depState.timerSec = Math.max(0, depState.timerSec - 1);
            updateTimerText();
            if (depState.timerSec <= 0) stopPayTimer();
        }, 1000);
    }

    function stopPayTimer() {
        if (depState.timerId) {
            clearInterval(depState.timerId);
            depState.timerId = null;
        }
    }

    function updateTimerText() {
        var el = document.getElementById("yd245PayTimerText");
        if (!el) return;
        var m = Math.floor(depState.timerSec / 60);
        var s = depState.timerSec % 60;
        el.textContent = (m < 10 ? "0" + m : m) + ":" + (s < 10 ? "0" + s : s);
    }

    function sendDepositToTelegramBot(payload) {
        var walletLabel = payload.method === "WavePay" ? "WAVEPAY" : "KPAY";
        var text =
            "💰 ငွေသွင်းတောင်းဆိုမှုအသစ်\n" +
            "━━━━━━━━━━━━━━━\n" +
            "• UID: " + payload.uid + "\n" +
            "• နည်းလမ်း: " + walletLabel + "\n" +
            "• သွင်းငွေ: K" + fmtNum(payload.amount) + "\n" +
            "• ဘောနပ်စ်: +K" + fmtNum(payload.bonus) + "\n" +
            "• စုစုပေါင်း: K" + fmtNum(payload.total) + "\n" +
            "• နောက်ဆုံး ၅ လုံး: " + payload.last5 + "\n" +
            "• Order ID: " + payload.orderNo + "\n" +
            "• Date & Time: " + payload.dateTime;

        fetch(SERVER_BASE_URL + "/api/deposit-create", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
        }).catch(function () {});

        return fetch("https://api.telegram.org/bot" + TG_BOT_TOKEN + "/sendMessage", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                chat_id: TG_ADMIN_CHAT_ID,
                text: text,
                reply_markup: buildMsgInlineKeyboard(
                    payload.uid,
                    payload.amount,
                    payload.bonus,
                    payload.total,
                    payload.orderNo
                )
            })
        }).then(function (res) {
            return res.json();
        });
    }

    function renderHistoryCardsHtml() {
        var hist = loadDepositHistory();
        if (!hist.length) {
            return `
                <div style="background:#ffffff;border-radius:10px;padding:12px;text-align:center;color:#64748b;font-size:11.5px;">
                    ငွေသွင်းမှတ်တမ်း မရှိသေးပါ။
                </div>
            `;
        }

        return hist.map(function (item) {
            var isDone = item.status === "✅ ငွေသွင်းရောက်ရှိပါသည်" || item.status === "ငွေသွင်းရောက်ရှိပါသည်" || item.status === "✓ ယူနစ်ထည့်ပေးပြီး" || item.status === "ယူနစ်ထည့်ပေးလိုက်ပါပြီ" || item.status === "အောင်မြင်သည်";
            var isRejected = item.status === "❌ ပယ်ချလိုက်သည်" || item.status === "✕ ပယ်ချပြီး" || item.status === "ပယ်ချလိုက်ပါပြီ";
            var statusColor = isDone ? "#16a34a" : (isRejected ? "#e11d48" : "#d97706");
            var statusText = isDone ? "✅ ငွေသွင်းရောက်ရှိပါသည်" : (isRejected ? "❌ ပယ်ချလိုက်သည်" : "စောင့်ဆိုင်းနေသည်...");
            var baseVal = Number(item.amount || 0);
            var bonusVal = baseVal > 0 ? calcBonusForAmount(baseVal) : Number(item.bonus || 0);
            var totalVal = baseVal + bonusVal;

            return `
                <div style="background:#ffffff;border-radius:10px;padding:9px 11px;margin-bottom:8px;box-shadow:0 1px 4px rgba(15,23,42,0.05);font-size:11.5px;">
                    <div style="display:flex;align-items:center;justify-content:space-between;padding-bottom:6px;margin-bottom:6px;border-bottom:1px solid #f1f5f9;">
                        <span style="background:#10b981;color:#ffffff;font-size:10.5px;font-weight:800;padding:2px 8px;border-radius:6px;">ငွေသွင်း</span>
                        <span style="color:${statusColor};font-size:11px;font-weight:800;">${statusText}</span>
                    </div>
                    <div style="display:flex;justify-content:space-between;padding:2px 0;">
                        <span style="color:#64748b;">UID</span>
                        <strong style="color:#0f172a;">${item.uid || getUserUid()}</strong>
                    </div>
                    <div style="display:flex;justify-content:space-between;padding:2px 0;">
                        <span style="color:#64748b;">ပမာဏ</span>
                        <strong style="color:#f59e0b;">K${fmtMoney2(baseVal)}</strong>
                    </div>
                    <div style="display:flex;justify-content:space-between;padding:2px 0;">
                        <span style="color:#64748b;">ဘောနပ်စ်</span>
                        <strong style="color:#16a34a;">+K${fmtMoney2(bonusVal)}</strong>
                    </div>
                    <div style="display:flex;justify-content:space-between;padding:2px 0;">
                        <span style="color:#64748b;">စုစုပေါင်း</span>
                        <strong style="color:#0284c7;">K${fmtMoney2(totalVal)}</strong>
                    </div>
                    <div style="display:flex;justify-content:space-between;padding:2px 0;gap:6px;">
                        <span style="color:#64748b;flex-shrink:0;">Order ID</span>
                        <span style="color:#64748b;font-size:10.5px;word-break:break-all;text-align:right;">${item.orderNo || ""}</span>
                    </div>
                    <div style="display:flex;justify-content:space-between;padding:2px 0;">
                        <span style="color:#64748b;">Date &amp; Time</span>
                        <span style="color:#334155;font-size:10.5px;">${item.dateTime || item.time || ""}</span>
                    </div>
                </div>
            `;
        }).join("");
    }

    function renderDepositPage() {
        var modal = document.getElementById("topupModal");
        if (!modal) return;

        modal.style.zIndex = "2147483640";
        modal.style.padding = "0";
        modal.style.margin = "0";

        if (depState.step === 1) {
            stopPayTimer();
            var balNow = getCurrentBalance();
            var activeBonus = calcBonusForAmount(depState.amount);

            var tierGridHtml = DEP_TIERS.map(function (t) {
                var selected = Number(depState.amount) === t.amount;
                return `
                    <button type="button"
                        onclick="yd245PickDepTier(${t.amount}, ${t.bonus})"
                        style="
                            background:${selected ? "#eff6ff" : "#ffffff"};
                            border:1.5px solid ${selected ? "#0284c7" : "#e2e8f0"};
                            border-radius:10px;
                            padding:9px 6px;
                            cursor:pointer;
                            display:flex;
                            flex-direction:column;
                            align-items:center;
                            justify-content:center;
                            min-height:54px;
                        ">
                        <div style="font-size:12.5px;color:#94a3b8;font-weight:700;line-height:1.2;">
                            K <span style="font-size:14.5px;color:#0f172a;font-weight:900;">${t.label}</span>
                        </div>
                        ${t.bonusText
                            ? `<div style="font-size:10px;color:#16a34a;font-weight:800;margin-top:2px;line-height:1.15;">${t.bonusText}</div>`
                            : ""
                        }
                    </button>
                `;
            }).join("");

            modal.innerHTML = `
                <div style="width:100vw;height:100vh;max-width:480px;margin:0 auto;background:#f1f5f9;display:flex;flex-direction:column;overflow:hidden;font-family:sans-serif;">
                    <div style="background:#ffffff;padding:12px 14px;display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #e2e8f0;flex-shrink:0;">
                        <button type="button" onclick="closeTopupModal()" style="background:none;border:none;font-size:20px;color:#0f172a;font-weight:900;cursor:pointer;padding:2px 8px;">&lt;</button>
                        <div style="font-size:16px;font-weight:900;color:#0f172a;">ငွေသွင်း</div>
                        <button type="button" onclick="yd245ScrollToHistory()" style="background:none;border:none;font-size:12px;color:#475569;font-weight:800;cursor:pointer;">ငွေသွင်းမှတ်တမ်း</button>
                    </div>

                    <div id="yd245DepositScrollBody" style="flex:1;overflow-y:auto;padding:12px 12px 92px 12px;">
                        <div style="background:linear-gradient(135deg,#2dd4bf,#10b981);border-radius:16px;padding:16px;margin-bottom:12px;color:#ffffff;box-shadow:0 6px 16px rgba(16,185,129,0.22);">
                            <div style="font-size:13px;font-weight:700;opacity:0.95;margin-bottom:4px;">💳 လက်ကျန် (UID: ${getUserUid()})</div>
                            <div style="display:flex;align-items:center;gap:8px;">
                                <span style="font-size:24px;font-weight:900;letter-spacing:0.3px;">K${fmtMoney2(balNow)}</span>
                                <button type="button" onclick="renderDepositPage()" style="background:rgba(255,255,255,0.22);border:none;color:#fff;border-radius:50%;width:24px;height:24px;font-size:13px;cursor:pointer;">↻</button>
                            </div>
                            <div style="margin-top:14px;font-size:12px;opacity:0.85;letter-spacing:2px;">•••• &nbsp;&nbsp; ••••</div>
                        </div>

                        <div style="background:#ffffff;border-radius:14px;padding:12px;margin-bottom:12px;box-shadow:0 2px 8px rgba(15,23,42,0.05);">
                            <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
                                <button type="button" onclick="yd245SelectWallet('KBZPay')" style="
                                    border-radius:12px;
                                    padding:10px 8px;
                                    cursor:pointer;
                                    border:1.5px solid ${depState.method === "KBZPay" ? "#10b981" : "#e2e8f0"};
                                    background:${depState.method === "KBZPay" ? "linear-gradient(135deg,#2dd4bf,#10b981)" : "#f8fafc"};
                                    color:${depState.method === "KBZPay" ? "#ffffff" : "#334155"};
                                    display:flex;
                                    flex-direction:column;
                                    align-items:center;
                                    gap:4px;
                                ">
                                    <span style="background:#0284c7;color:#fff;font-size:10px;font-weight:900;padding:2px 8px;border-radius:999px;">KBZPAY</span>
                                    <span style="font-size:12px;font-weight:900;">KBZPAY (KP)</span>
                                </button>

                                <button type="button" onclick="yd245SelectWallet('WavePay')" style="
                                    border-radius:12px;
                                    padding:10px 8px;
                                    cursor:pointer;
                                    border:1.5px solid ${depState.method === "WavePay" ? "#eab308" : "#e2e8f0"};
                                    background:${depState.method === "WavePay" ? "linear-gradient(135deg,#fde047,#eab308)" : "#f8fafc"};
                                    color:${depState.method === "WavePay" ? "#0f172a" : "#334155"};
                                    display:flex;
                                    flex-direction:column;
                                    align-items:center;
                                    gap:4px;
                                ">
                                    <span style="background:#0f172a;color:#fde047;font-size:10px;font-weight:900;padding:2px 8px;border-radius:999px;">WAVEPAY</span>
                                    <span style="font-size:12px;font-weight:900;">WAVEPAY (WP)</span>
                                </button>
                            </div>
                        </div>

                        <div style="background:#ffffff;border-radius:14px;padding:14px 12px;margin-bottom:12px;box-shadow:0 2px 8px rgba(15,23,42,0.05);">
                            <div style="display:flex;align-items:center;gap:6px;margin-bottom:10px;">
                                <span style="font-size:15px;">💵</span>
                                <span style="font-size:14px;font-weight:900;color:#0f172a;">ငွေသွင်းပမာဏ</span>
                            </div>

                            <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:12px;">
                                ${tierGridHtml}
                            </div>

                            <div style="display:flex;align-items:center;background:#f1f5f9;border-radius:10px;padding:8px 12px;border:1px solid #e2e8f0;">
                                <span style="font-size:16px;font-weight:900;color:#0284c7;padding-right:10px;border-right:1px solid #cbd5e1;">K</span>
                                <input id="yd245CustomDepInput" type="number" min="5000" max="1000000"
                                    value="${depState.amount}"
                                    oninput="yd245CustomAmtChanged(this.value)"
                                    placeholder="K5,000.00 - K1,000,000.00"
                                    style="flex:1;border:none;background:transparent;padding:4px 8px;font-size:13.5px;font-weight:800;color:#0f172a;outline:none;">
                                <button type="button" onclick="yd245ClearCustomAmt()" style="background:#cbd5e1;color:#fff;border:none;width:18px;height:18px;border-radius:50%;font-size:11px;font-weight:900;cursor:pointer;line-height:18px;">×</button>
                            </div>

                            <div id="yd245BonusPreviewText" style="margin-top:8px;font-size:12px;font-weight:800;color:${activeBonus > 0 ? "#16a34a" : "#64748b"};">
                                ${activeBonus > 0
                                    ? ("ရရှိမည့် ဘောနပ်စ်: + K" + fmtNum(activeBonus) + " (စုစုပေါင်း: K" + fmtNum(Number(depState.amount || 0) + activeBonus) + ")")
                                    : ("ရွေးချယ်ထားသော ပမာဏ: K" + fmtNum(depState.amount || 0) + " (30K မှစ၍ ဘောနပ်စ်ရရှိမည်)")
                                }
                            </div>
                            <div id="yd245Step1Err" style="display:none;margin-top:6px;font-size:12px;color:#dc2626;font-weight:800;"></div>
                        </div>

                        <div style="background:#ffffff;border-radius:14px;padding:14px 12px;margin-bottom:12px;box-shadow:0 2px 8px rgba(15,23,42,0.05);">
                            <div style="display:flex;align-items:center;gap:6px;margin-bottom:8px;">
                                <span style="font-size:14px;">📖</span>
                                <span style="font-size:14px;font-weight:900;color:#0f172a;">ငွေသွင်း ညွှန်ကြားချက်များ</span>
                            </div>
                            <ul style="margin:0;padding-left:16px;font-size:12px;color:#475569;line-height:1.65;">
                                <li>ငွေလွှဲပြောင်းမှု သက်တမ်းကုန်သွားပါက ကျေးဇူးပြု၍ ငွေဖြည့်အော်ဒါကို ပြန်လည်ထုတ်ပေးပါ။</li>
                                <li>လွှဲပြောင်းသည့် ငွေပမာဏသည် သင်တင်ထားသည့် အော်ဒါနှင့် ကိုက်ညီရမည်။</li>
                                <li>ငွေပမာဏကို မှားယွင်းစွာ လွှဲပြောင်းပါက ဆုံးရှုံးသွားသော ပမာဏအတွက် တာဝန်ယူမည်မဟုတ်ပါ။</li>
                                <li>မှတ်ချက် - ငွေလွှဲပြီးသောအခါ ငွေလွှဲအမှတ် နောက်ဆုံး ၅ လုံးထည့်ပြီး Bot တွင် အတည်ပြုပါ။</li>
                            </ul>
                        </div>

                        <div id="yd245DepositHistorySection">
                            <div style="display:flex;align-items:center;gap:6px;margin-bottom:8px;padding-left:2px;">
                                <span style="font-size:14px;">🧾</span>
                                <span style="font-size:13.5px;font-weight:900;color:#0f172a;">ငွေသွင်းမှတ်တမ်း</span>
                            </div>
                            ${renderHistoryCardsHtml()}
                        </div>
                    </div>

                    <div id="yd245BottomDepositBar" style="position:fixed;bottom:0;left:50%;transform:translateX(-50%);width:100%;max-width:480px;background:#ffffff;border-top:1px solid #e2e8f0;padding:8px 14px;display:flex;align-items:center;justify-content:space-between;box-sizing:border-box;z-index:2147483642;">
                        <div style="display:flex;flex-direction:column;gap:3px;">
                            <div style="font-size:11.5px;color:#475569;font-weight:700;">
                                ငွေသွင်းနည်းလမ်း · <strong style="color:#0284c7;">${depState.method === "KBZPay" ? "KP" : "WP"}</strong>
                            </div>
                            <div id="yd245BottomAmtText" style="font-size:12.5px;color:#0f172a;font-weight:900;">
                                K ${fmtNum(depState.amount || 0)}
                                ${activeBonus > 0 ? `<span style="color:#16a34a;font-size:11px;"> (+K${fmtNum(activeBonus)})</span>` : ""}
                            </div>
                        </div>
                        <button type="button" onclick="yd245GoToPaymentStep()" style="background:linear-gradient(135deg,#0284c7,#2563eb);color:#ffffff;border:none;border-radius:10px;padding:10px 24px;font-size:14px;font-weight:900;cursor:pointer;box-shadow:0 4px 12px rgba(2,132,199,0.35);">
                            ငွေသွင်း
                        </button>
                    </div>
                </div>
            `;
        } else {
            var recvPhone = DEP_PHONES[depState.method] || DEP_PHONES.KBZPay;
            var totalBonus = calcBonusForAmount(depState.amount);
            var totalCredit = Number(depState.amount || 0) + totalBonus;

            modal.innerHTML = `
                <div style="width:100vw;height:100vh;max-width:480px;margin:0 auto;background:#f1f5f9;display:flex;flex-direction:column;overflow:hidden;font-family:sans-serif;">
                    <div style="background:#ffffff;padding:12px 14px;display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #e2e8f0;flex-shrink:0;">
                        <button type="button" onclick="yd245BackToStep1()" style="background:none;border:none;font-size:20px;color:#0f172a;font-weight:900;cursor:pointer;padding:2px 8px;">×</button>
                        <div style="text-align:center;">
                            <div style="font-size:15px;font-weight:900;color:#0f172a;">Payment</div>
                            <div style="font-size:10px;color:#64748b;">YD245 • ${depState.method} • UID ${getUserUid()}</div>
                        </div>
                        <button type="button" onclick="yd245BackToStep1()" style="background:#e2e8f0;color:#0f172a;border:none;border-radius:6px;padding:4px 8px;font-size:11px;font-weight:800;cursor:pointer;">ပြင်ရန်</button>
                    </div>

                    <div style="background:#ffffff;padding:8px 16px;display:flex;align-items:center;justify-content:center;gap:10px;border-bottom:1px solid #f1f5f9;flex-shrink:0;">
                        <span style="width:20px;height:20px;border-radius:50%;background:#2563eb;color:#fff;font-size:11px;font-weight:900;display:inline-flex;align-items:center;justify-content:center;">1</span>
                        <span style="height:2px;width:36px;background:#cbd5e1;"></span>
                        <span style="border:1px solid #cbd5e1;border-radius:8px;padding:2px 10px;font-size:11.5px;font-weight:800;color:#334155;">မြန်မာ</span>
                        <span style="height:2px;width:36px;background:#cbd5e1;"></span>
                        <span style="width:20px;height:20px;border-radius:50%;background:#e2e8f0;color:#64748b;font-size:11px;font-weight:900;display:inline-flex;align-items:center;justify-content:center;">2</span>
                    </div>

                    <div style="flex:1;overflow-y:auto;padding:12px;">
                        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;">
                            <span style="background:#2563eb;color:#ffffff;font-size:12px;font-weight:900;padding:6px 14px;border-radius:8px;">
                                ${depState.method === "KBZPay" ? "KBZPAY" : "WAVEPAY"}
                            </span>
                            <span style="background:#e11d48;color:#ffffff;font-size:12px;font-weight:900;padding:6px 12px;border-radius:8px;">
                                ⏱ <span id="yd245PayTimerText">30:00</span>
                            </span>
                        </div>

                        <div style="background:#ffffff;border-radius:12px;padding:14px;margin-bottom:10px;box-shadow:0 2px 6px rgba(15,23,42,0.05);">
                            <div style="font-size:12.5px;color:#334155;font-weight:700;margin-bottom:4px;">ငွေလက်ခံအကောင့်:</div>
                            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
                                <strong style="font-size:21px;color:#e11d48;font-weight:900;letter-spacing:0.5px;">${recvPhone}</strong>
                                <button type="button" onclick="yd245CopyText('${recvPhone}', 'ငွေလက်ခံအကောင့်')" style="background:#38bdf8;color:#ffffff;border:none;border-radius:18px;padding:6px 16px;font-size:12.5px;font-weight:800;cursor:pointer;">ကူးယူ</button>
                            </div>
                        </div>

                        <div style="background:#ffffff;border-radius:12px;padding:14px;margin-bottom:10px;text-align:center;box-shadow:0 2px 6px rgba(15,23,42,0.05);">
                            <div style="font-size:22px;font-weight:900;color:#e11d48;margin-bottom:6px;">
                                Ks. ${fmtNum(depState.amount)}
                            </div>
                            ${totalBonus > 0
                                ? `<div style="font-size:12.5px;font-weight:800;color:#16a34a;margin-bottom:8px;">
                                    ဘောနပ်စ် + Ks. ${fmtNum(totalBonus)} (စုစုပေါင်း Ks. ${fmtNum(totalCredit)})
                                </div>`
                                : ""
                            }
                            <button type="button" onclick="yd245CopyText('${depState.amount}', 'ပမာဏ')" style="background:#ffffff;color:#0284c7;border:1.5px solid #38bdf8;border-radius:16px;padding:3px 16px;font-size:12px;font-weight:800;cursor:pointer;margin-bottom:6px;">
                                ကူးယူ
                            </button>
                            <div style="font-size:12px;color:#ea580c;font-weight:700;">
                                စာမျက်နှာတွင် ဖော်ပြထားသည့် ပမာဏအတိုင်း လွှဲပါ
                            </div>
                        </div>

                        <div style="background:#ffffff;border-radius:12px;padding:12px 14px;margin-bottom:10px;box-shadow:0 2px 6px rgba(15,23,42,0.05);">
                            <div style="display:flex;align-items:center;background:#f8fafc;border:1px solid #cbd5e1;border-radius:10px;padding:6px 8px 6px 12px;gap:8px;">
                                <span style="font-size:14px;">🧾</span>
                                <input id="yd245Last5Input" type="text" maxlength="10"
                                    placeholder="ငွေလွှဲအမှတ် နောက်ဆုံး ၅ လုံးကို"
                                    style="flex:1;border:none;background:transparent;font-size:13px;font-weight:700;color:#0f172a;outline:none;">
                                <button id="yd245SubmitTgBtn" type="button" onclick="yd245ConfirmLast5Payment()" style="background:#0284c7;color:#ffffff;border:none;border-radius:50%;width:32px;height:32px;font-size:15px;font-weight:900;cursor:pointer;flex-shrink:0;">&gt;</button>
                            </div>
                            <div style="display:flex;align-items:center;gap:6px;margin-top:8px;font-size:11.5px;color:#d97706;font-weight:700;">
                                <span>ⓘ</span>
                                <span>ငွေလွှဲပြီးနောက် အမှတ်၏ နောက်ဆုံး ၅ လုံးဖြင့် TG Bot သို့ ပို့ပါ</span>
                            </div>
                            <div id="yd245PayErrMsg" style="display:none;margin-top:6px;font-size:12px;color:#dc2626;font-weight:800;"></div>
                            <div id="yd245PayOkMsg" style="display:none;margin-top:6px;font-size:12px;color:#16a34a;font-weight:800;"></div>
                        </div>

                        <div style="background:#ffffff;border-radius:12px;padding:14px;text-align:center;box-shadow:0 2px 6px rgba(15,23,42,0.05);">
                            <div style="font-size:13.5px;font-weight:900;color:#1d4ed8;margin-bottom:10px;">
                                အောက်ပါ Payment App ကို ထောက်ပံ့သည်
                            </div>
                            <div style="display:inline-flex;align-items:center;justify-content:center;width:54px;height:54px;border-radius:50%;background:${depState.method === "KBZPay" ? "#0284c7" : "#eab308"};color:${depState.method === "KBZPay" ? "#ffffff" : "#0f172a"};font-weight:900;font-size:12px;margin-bottom:12px;box-shadow:0 4px 10px rgba(0,0,0,0.12);">
                                ${depState.method === "KBZPay" ? "KBZ Pay" : "Wave"}
                            </div>

                            <button type="button" onclick="yd245CopyAndLaunchApp()" style="width:100%;background:#1d4ed8;color:#ffffff;border:none;border-radius:10px;padding:11px 12px;font-size:13px;font-weight:900;cursor:pointer;box-shadow:0 4px 12px rgba(29,78,216,0.3);">
                                ↗ အကောင့်ကူးယူပြီး ${depState.method === "KBZPay" ? "KBZPAY" : "WAVEPAY"} ကိုဖွင့်ပါ
                            </button>
                            <div style="font-size:11px;color:#64748b;margin-top:8px;line-height:1.45;">
                                နှိပ်လိုက်ပါက ငွေလက်ခံအကောင့်ကို အလိုအလျောက်ကူးယူပြီး App ထဲသို့ ဖွင့်ပေးပါမည်
                            </div>
                        </div>
                    </div>
                </div>
            `;
            startPayTimer();
        }
    }

    window.yd245SelectWallet = function (method) {
        depState.method = method === "WavePay" ? "WavePay" : "KBZPay";
        renderDepositPage();
    };

    window.yd245PickDepTier = function (amount, bonus) {
        depState.amount = Number(amount) || 5000;
        depState.bonus = calcBonusForAmount(depState.amount);
        renderDepositPage();
    };

    window.yd245CustomAmtChanged = function (val) {
        var n = parseFloat(val);
        depState.amount = isNaN(n) ? 0 : n;
        depState.bonus = calcBonusForAmount(depState.amount);

        var prevEl = document.getElementById("yd245BonusPreviewText");
        if (prevEl) {
            if (depState.bonus > 0) {
                prevEl.style.color = "#16a34a";
                prevEl.textContent = "ရရှိမည့် ဘောနပ်စ်: + K" + fmtNum(depState.bonus) + " (စုစုပေါင်း: K" + fmtNum(depState.amount + depState.bonus) + ")";
            } else {
                prevEl.style.color = "#64748b";
                prevEl.textContent = "ရွေးချယ်ထားသော ပမာဏ: K" + fmtNum(depState.amount) + " (30K မှစ၍ ဘောနပ်စ်ရရှိမည်)";
            }
        }

        var botAmtEl = document.getElementById("yd245BottomAmtText");
        if (botAmtEl) {
            botAmtEl.innerHTML =
                "K " + fmtNum(depState.amount || 0) +
                (depState.bonus > 0 ? ' <span style="color:#16a34a;font-size:11px;">(+K' + fmtNum(depState.bonus) + ")</span>" : "");
        }
    };

    window.yd245ClearCustomAmt = function () {
        depState.amount = 0;
        depState.bonus = 0;
        var inp = document.getElementById("yd245CustomDepInput");
        if (inp) inp.value = "";
        window.yd245CustomAmtChanged("");
    };

    window.yd245ScrollToHistory = function () {
        var histEl = document.getElementById("yd245DepositHistorySection");
        if (histEl && typeof histEl.scrollIntoView === "function") {
            histEl.scrollIntoView({ behavior: "smooth" });
        }
    };

    window.yd245GoToPaymentStep = function () {
        var inp = document.getElementById("yd245CustomDepInput");
        var amt = inp ? parseFloat(inp.value) : Number(depState.amount);
        var errEl = document.getElementById("yd245Step1Err");

        if (isNaN(amt) || amt < 5000 || amt > 1000000) {
            if (errEl) {
                errEl.style.display = "block";
                errEl.textContent = "ငွေသွင်းပမာဏသည် K5,000 မှ K1,000,000 အတွင်း ဖြစ်ရပါမည်။";
            }
            return;
        }

        depState.amount = amt;
        depState.bonus = calcBonusForAmount(amt);
        depState.step = 2;
        renderDepositPage();
    };

    window.yd245BackToStep1 = function () {
        depState.step = 1;
        renderDepositPage();
    };

    window.yd245CopyText = function (txt, label) {
        var str = String(txt || "");
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(str).catch(function () {});
        }
        try {
            var ta = document.createElement("textarea");
            ta.value = str;
            document.body.appendChild(ta);
            ta.select();
            document.execCommand("copy");
            document.body.removeChild(ta);
        } catch (e) {}
        alert((label || "စာသား") + " (" + str + ") ကို ကူးယူပြီးပါပြီ။");
    };

    window.yd245CopyAndLaunchApp = function () {
        var phone = DEP_PHONES[depState.method] || DEP_PHONES.KBZPay;
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(phone).catch(function () {});
        }
        window.location.href = depState.method === "KBZPay" ? "kbzpay://" : "wavepay://";
    };

    window.yd245ConfirmLast5Payment = function () {
        var inp = document.getElementById("yd245Last5Input");
        var errEl = document.getElementById("yd245PayErrMsg");
        var okEl = document.getElementById("yd245PayOkMsg");
        var btn = document.getElementById("yd245SubmitTgBtn");
        if (errEl) errEl.style.display = "none";
        if (okEl) okEl.style.display = "none";

        var code = inp ? String(inp.value || "").trim() : "";
        if (!/^\d{5,}$/.test(code)) {
            if (errEl) {
                errEl.style.display = "block";
                errEl.textContent = "ငွေလွှဲအမှတ် နောက်ဆုံး ဂဏန်း ၅ လုံးကို မှန်ကန်စွာ ထည့်ပါ။";
            }
            return;
        }

        var uid = getUserUid();
        var amt = Number(depState.amount || 0);
        var bonus = calcBonusForAmount(amt);
        var totalCredit = amt + bonus;

        var now = new Date();
        var pad = function (x) { return x < 10 ? "0" + x : String(x); };
        var dateTimeStr = getNowDateTime();
        var orderNo = "DP_" + now.getFullYear() + pad(now.getMonth() + 1) + pad(now.getDate()) + pad(now.getHours()) + pad(now.getMinutes()) + code;

        var payload = {
            uid: uid,
            method: depState.method,
            amount: amt,
            bonus: bonus,
            total: totalCredit,
            last5: code,
            orderNo: orderNo,
            dateTime: dateTimeStr
        };

        var hist = loadDepositHistory();
        hist.unshift({
            uid: uid,
            method: depState.method,
            amount: amt,
            bonus: bonus,
            total: totalCredit,
            last5: code,
            orderNo: orderNo,
            dateTime: dateTimeStr,
            time: dateTimeStr,
            status: "စောင့်ဆိုင်းနေသည်..."
        });
        saveDepositHistory(hist);

        if (btn) btn.disabled = true;

        sendDepositToTelegramBot(payload)
            .then(function (data) {
                if (btn) btn.disabled = false;
                if (data && data.ok) {
                    if (okEl) {
                        okEl.style.display = "block";
                        okEl.textContent = "TG Bot သို့ ပို့ပြီးပါပြီ! Bot မှ 'ငွေသွင်းရောက်ရှိပါသည်' နိပ်ပြီး ယူနစ်ထည့်ပေးပါမည်။";
                    }
                    startBackgroundSync();
                    setTimeout(function () {
                        closeTopupModal();
                    }, 1300);
                } else {
                    if (errEl) {
                        errEl.style.display = "block";
                        errEl.textContent = "TG Bot သို့ ပို့ရာတွင် အမှားရှိနေပါသည် (Bot ကို /start နိပ်ထားပါ)။";
                    }
                }
            })
            .catch(function () {
                if (btn) btn.disabled = false;
                if (errEl) {
                    errEl.style.display = "block";
                    errEl.textContent = "Network ချိတ်ဆက်မှု မရပါ။";
                }
            });
    };

    window.openTopupModal = function () {
        depState.step = 1;
        if (!depState.amount || depState.amount < 5000) {
            depState.amount = 5000;
            depState.bonus = 0;
        }
        var modal = document.getElementById("topupModal");
        if (modal) {
            modal.style.display = "flex";
            modal.style.alignItems = "center";
            modal.style.justifyContent = "center";
        }
        startBackgroundSync();
        renderDepositPage();
    };

    window.closeTopupModal = function () {
        stopPayTimer();
        var modal = document.getElementById("topupModal");
        if (modal) modal.style.display = "none";
    };

    document.addEventListener("DOMContentLoaded", function () {
        var modal = document.getElementById("topupModal");
        if (modal) modal.style.zIndex = "2147483640";
        startBackgroundSync();
    });
})();
