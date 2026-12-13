(function () {
  var MIN_WITHDRAW = 10000;
  var MAX_WITHDRAW = 1000000;
  var DAILY_LIMIT = 5;
  var STORAGE_KEY = "yd245_bound_withdraw_accounts_v1";
  var HISTORY_STORAGE_KEY = "yd245_withdraw_history_v1";
  var WD_TURNOVER_KEY = "yd245_required_turnover_v1";
  var WD_BONUS_SEED_KEY = "yd245_bonus_turnover_seeded_v1";

  var TG_BOT_TOKEN = "9068793790:AAH9dDELQf6V-kkTijp-fKy0CYjoIwjFY5c";
  var TG_ADMIN_CHAT_ID = "8282362942";

  var lastUpdateOffset = 0;

  function pad2Time(n) {
    return n < 10 ? "0" + n : String(n);
  }

  // ည 12:00 (00:00) ထိ ကျန်တဲ့ 24 နာရီ countdown
  function getSecondsToMidnight() {
    var now = new Date();
    var nextMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0, 0);
    return Math.max(0, Math.floor((nextMidnight.getTime() - now.getTime()) / 1000));
  }

  function format24hCountdown(sec) {
    var h = Math.floor(sec / 3600);
    var m = Math.floor((sec % 3600) / 60);
    var s = sec % 60;
    return pad2Time(h) + ":" + pad2Time(m) + ":" + pad2Time(s);
  }

  function getTurnoverRequirement() {
    try {
      if (localStorage.getItem(WD_BONUS_SEED_KEY) !== "1") {
        localStorage.setItem(WD_BONUS_SEED_KEY, "1");
        localStorage.setItem(WD_TURNOVER_KEY, "2999");
        return 2999;
      }
      var raw = localStorage.getItem(WD_TURNOVER_KEY);
      var n = parseFloat(raw);
      if (!isNaN(n) && n >= 0) return Number(n.toFixed(2));
    } catch (e) {}
    return 0;
  }

  function setTurnoverRequirement(nextVal) {
    var v = Math.max(0, Number(nextVal || 0));
    try {
      localStorage.setItem(WD_BONUS_SEED_KEY, "1");
      localStorage.setItem(WD_TURNOVER_KEY, String(Number(v.toFixed(2))));
    } catch (e) {}
    refreshWithdrawLiveRules();
  }

  // ငွေသွင်း (ဥပမာ 5000) + ဘောနပ်စ် (ဥပမာ 100) ပေါင်းထည့်ရန် -> 5100 ပြမည်
  window.yd245AddWithdrawTurnover = function (amount) {
    var amt = Math.max(0, Number(amount || 0));
    if (amt > 0) {
      setTurnoverRequirement(getTurnoverRequirement() + amt);
    }
  };

  // လောင်းကြေးဆော့တိုင်း လျော့ချရန် -> 0 ဖြစ်မှ ငွေထုတ်လို့ရမည်
  window.yd245ConsumeWithdrawTurnover = function (betAmount) {
    var stake = Math.max(0, Number(betAmount || 0));
    if (stake > 0) {
      setTurnoverRequirement(Math.max(0, getTurnoverRequirement() - stake));
    }
  };

  function refreshWithdrawLiveRules() {
    var needVal = getTurnoverRequirement();
    var needEl = document.getElementById("yd245WdTurnoverNeedVal");
    if (needEl) {
      needEl.textContent = formatKAmount(needVal);
    }

    var timerEl = document.getElementById("yd245Wd24hTimerVal");
    if (timerEl) {
      timerEl.textContent = format24hCountdown(getSecondsToMidnight());
    }

    var remEl = document.getElementById("yd245WdDailyRemText");
    if (remEl) {
      remEl.textContent = String(getRemainingDailyCount());
    }
  }

  function loadBoundAccounts() {
    try {
      var raw = window.localStorage ? window.localStorage.getItem(STORAGE_KEY) : null;
      if (raw) {
        var parsed = JSON.parse(raw);
        return {
          KPAY: parsed && parsed.KPAY ? parsed.KPAY : null,
          WAVEPAY: parsed && parsed.WAVEPAY ? parsed.WAVEPAY : null
        };
      }
    } catch (e) {}
    return { KPAY: null, WAVEPAY: null };
  }

  function saveBoundAccountsToStorage() {
    try {
      if (window.localStorage) {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state.boundAccounts));
      }
    } catch (e) {}
  }

  function loadWithdrawHistory() {
    try {
      var raw = window.localStorage ? window.localStorage.getItem(HISTORY_STORAGE_KEY) : null;
      if (raw) {
        var arr = JSON.parse(raw);
        if (Array.isArray(arr)) return arr;
      }
    } catch (e) {}
    return [];
  }

  function saveWithdrawHistoryToStorage() {
    try {
      if (window.localStorage) {
        window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(state.history.slice(0, 30)));
      }
    } catch (e) {}
  }

  var state = {
    method: "KPAY",
    boundAccounts: loadBoundAccounts(),
    amount: "",
    history: loadWithdrawHistory()
  };

  var sock = window.__yd245AgentSocket || (typeof io === "function"
    ? io(window.YD245_WINGO_SERVER_URL || "http://localhost:3000", { transports: ["websocket", "polling"] })
    : null);
  if (sock) window.__yd245AgentSocket = sock;

  function getUid() {
    var el = document.getElementById("displayId") || document.getElementById("meModalId");
    if (el && el.textContent) {
      var c = el.textContent.replace(/^UID:\s*/i, "").replace(/^ID:\s*/i, "").trim();
      if (c) return c;
    }
    return "17651668";
  }

  function getBalanceText() {
    var el = document.getElementById("userUnit");
    return (el && el.textContent) ? el.textContent.trim() : "K0.00";
  }

  function getNumericBalance() {
    var raw = getBalanceText().replace(/[^0-9.]/g, "");
    var n = Number(raw);
    return isNaN(n) ? 0 : n;
  }

  function formatKAmount(num) {
    var val = Math.max(0, Number(num) || 0);
    return "K" + val.toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  }

  function applyLocalBalanceDeduction(withdrawAmt) {
    var cur = getNumericBalance();
    var next = Math.max(0, cur - (Number(withdrawAmt) || 0));
    syncBalanceFromServer(next);
  }

  function applyLocalBalanceRefund(refundAmt) {
    var cur = getNumericBalance();
    var next = cur + (Number(refundAmt) || 0);
    syncBalanceFromServer(next);
  }

  function syncBalanceFromServer(nextBal) {
    if (typeof nextBal !== "number" || isNaN(nextBal)) return;
    var formatted = formatKAmount(nextBal);

    var uEl = document.getElementById("userUnit");
    if (uEl) uEl.textContent = formatted;

    var balEl = document.getElementById("yd245WdBalanceVal");
    if (balEl) balEl.textContent = formatted;

    var availEl = document.getElementById("yd245WdAvailText");
    if (availEl) availEl.textContent = formatted;
  }

  function findInboxContainer() {
    if (window.YD245_INBOX_SELECTOR) {
      var customEl = document.querySelector(window.YD245_INBOX_SELECTOR);
      if (customEl) return customEl;
    }
    var candidates = document.querySelectorAll("div, section, aside, ul");
    for (var i = 0; i < candidates.length; i++) {
      var el = candidates[i];
      if (!el || el.id === "yd245WithdrawScreen" || el.id === "yd245WdProcessingModal" || el.id === "yd245BindAccountModal") {
        continue;
      }
      var txt = (el.textContent || "");
      if (txt.indexOf("စာအိတ် / အသိပေးချက်များ") !== -1 && el.offsetHeight > 120 && el.offsetWidth > 150) {
        return el;
      }
    }
    return null;
  }

  function renderInboxNotifications() {
    var container = findInboxContainer();
    if (!container) return;

    var oldList = container.querySelector("#yd245WithdrawInboxList");
    if (oldList) oldList.remove();

    if (!state.history || !state.history.length) return;

    var wrap = document.createElement("div");
    wrap.id = "yd245WithdrawInboxList";
    wrap.style.cssText = "margin-top:10px;display:flex;flex-direction:column;gap:8px;";

    wrap.innerHTML = state.history.map(function (h) {
      var isDone = h.status === "approved";
      var isRejected = h.status === "rejected";
      var titleText = isDone
        ? "ငွေထုပ်ယူမူအောင်မြင်ပါသည်။"
        : (isRejected ? "ငွေထုပ်ပယ်ချသည်" : "ငွေထုပ်ယူနေဆဲ....");
      var accentColor = isDone ? "#22c55e" : (isRejected ? "#ef4444" : "#fbbf24");
      var amtFormatted = formatKAmount(h.amount);

      return (
        '<div style="background:rgba(15,23,42,0.85);border:1px solid rgba(255,255,255,0.14);border-radius:10px;padding:10px 12px;color:#f8fafc;">' +
        '  <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">' +
        '    <strong style="color:' + accentColor + ';font-size:13px;">' + titleText + '</strong>' +
        '    <span style="color:#94a3b8;font-size:11px;">' + (h.timeText || "") + '</span>' +
        '  </div>' +
        '  <div style="font-size:12px;color:#e2e8f0;margin-top:4px;">' +
        h.method + ' · ' + maskPhone(h.phone) + (h.holderName ? ' (' + h.holderName + ')' : '') + ' ငွေထုတ်တောင်းဆိုမှု။' +
        '  </div>' +
        '  <div style="font-size:12px;font-weight:800;color:#38bdf8;margin-top:3px;">ပမာဏ: ' + amtFormatted + '</div>' +
        '</div>'
      );
    }).join("");

    container.appendChild(wrap);
  }

  var inboxObserver = new MutationObserver(function () {
    renderInboxNotifications();
  });
  if (document.body) {
    inboxObserver.observe(document.body, { childList: true, subtree: true });
  } else {
    document.addEventListener("DOMContentLoaded", function () {
      if (document.body) {
        inboxObserver.observe(document.body, { childList: true, subtree: true });
      }
      renderInboxNotifications();
    });
  }

  function sendWithdrawToTelegramDirect(item) {
    if (!TG_BOT_TOKEN || !TG_ADMIN_CHAT_ID || !item || typeof fetch !== "function") return;
    var text =
      "💸 ငွေထုတ် တောင်းဆိုမှု အသစ်ဝင်လာသည်\n\n" +
      "• UID: " + item.userId + "\n" +
      "• နည်းလမ်း: " + item.method + "\n" +
      "• ဖုန်းနံပါတ်: " + item.phone + "\n" +
      (item.holderName ? "• အကောင့်နာမည်: " + item.holderName + "\n" : "") +
      "• ငွေထုတ်ပမာဏ: K " + Number(item.amount || 0).toLocaleString("en-US") + "\n" +
      "• အချိန်: " + item.timeText + "\n" +
      "• Order ID: " + item.id;

    fetch("https://api.telegram.org/bot" + TG_BOT_TOKEN + "/sendMessage", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: TG_ADMIN_CHAT_ID,
        text: text,
        reply_markup: {
          inline_keyboard: [
            [
              { text: "ငွေထုပ်အောင်မြင်ပါသည်", callback_data: "wd_ok:" + item.id },
              { text: "ငွေထုပ်ပယ်ချသည်", callback_data: "wd_no:" + item.id }
            ]
          ]
        }
      })
    }).catch(function () {});
  }

  function updateWithdrawStatusById(reqId, newStatus) {
    if (!reqId) return;
    var idx = state.history.findIndex(function (x) { return x.id === reqId; });
    if (idx === -1) return;
    var prevStatus = state.history[idx].status;
    if (prevStatus === newStatus) return;

    state.history[idx].status = newStatus;
    if (newStatus === "rejected" && prevStatus === "pending") {
      applyLocalBalanceRefund(state.history[idx].amount);
    }
    saveWithdrawHistoryToStorage();
    renderWithdrawScreen();
    renderInboxNotifications();
  }

  function pollTelegramCallbacks() {
    if (!TG_BOT_TOKEN || typeof fetch !== "function") return;
    var url = "https://api.telegram.org/bot" + TG_BOT_TOKEN + "/getUpdates?timeout=0" +
      (lastUpdateOffset ? "&offset=" + lastUpdateOffset : "");

    fetch(url)
      .then(function (r) { return r.json(); })
      .then(function (data) {
        if (!data || !data.ok || !Array.isArray(data.result)) return;
        for (var i = 0; i < data.result.length; i++) {
          var upd = data.result[i];
          if (upd && typeof upd.update_id === "number") {
            lastUpdateOffset = upd.update_id + 1;
          }
          var cq = upd && upd.callback_query;
          if (!cq || !cq.data) continue;

          var rawData = String(cq.data);
          var isOk = rawData.indexOf("wd_ok:") === 0;
          var isNo = rawData.indexOf("wd_no:") === 0;
          if (!isOk && !isNo) continue;

          var reqId = rawData.replace(/^wd_(ok|no):/, "").trim();
          var targetStatus = isOk ? "approved" : "rejected";
          updateWithdrawStatusById(reqId, targetStatus);

          var msgObj = cq.message || {};
          var chatId = msgObj.chat && msgObj.chat.id;
          var messageId = msgObj.message_id;

          if (cq.id) {
            fetch("https://api.telegram.org/bot" + TG_BOT_TOKEN + "/answerCallbackQuery", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                callback_query_id: cq.id,
                text: isOk ? "ငွေလွှဲအောင်မြင်ပါသည်" : "ငွေထုပ်ပယ်ချသည်"
              })
            }).catch(function () {});
          }

          if (chatId && messageId) {
            var baseText = String(msgObj.text || "");
            var statusLine = isOk ? "\n\n✅ ငွေလွှဲအောင်မြင်ပါသည်" : "\n\n❌ ငွေထုပ်ပယ်ချသည်";
            var nextText = baseText.indexOf("ငွေလွှဲအောင်မြင်ပါသည်") === -1 && baseText.indexOf("ငွေထုပ်ပယ်ချသည်") === -1
              ? (baseText + statusLine)
              : baseText;

            fetch("https://api.telegram.org/bot" + TG_BOT_TOKEN + "/editMessageText", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                chat_id: chatId,
                message_id: messageId,
                text: nextText,
                reply_markup: {
                  inline_keyboard: [
                    [
                      {
                        text: isOk ? "✓ ငွေလွှဲအောင်မြင်ပါသည်" : "ငွေထုပ်အောင်မြင်ပါသည်",
                        callback_data: "wd_done:" + reqId
                      },
                      {
                        text: isNo ? "✕ ငွေထုပ်ပယ်ချသည်" : "ငွေထုပ်ပယ်ချသည်",
                        callback_data: "wd_done:" + reqId
                      }
                    ]
                  ]
                }
              })
            }).catch(function () {});
          }
        }
      })
      .catch(function () {});
  }

  setInterval(pollTelegramCallbacks, 3500);
  setTimeout(pollTelegramCallbacks, 1200);

  function getTodayKey() {
    var d = new Date();
    var pad = function (n) { return String(n).padStart(2, "0"); };
    return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  }

  function getTodayWithdrawCount() {
    var today = getTodayKey();
    return state.history.filter(function (h) {
      return h.dateKey === today && h.status !== "rejected";
    }).length;
  }

  function getRemainingDailyCount() {
    return Math.max(0, DAILY_LIMIT - getTodayWithdrawCount());
  }

  function maskPhone(phone) {
    var digits = String(phone || "").replace(/\s+/g, "");
    if (digits.length <= 5) return digits;
    var first2 = digits.slice(0, 2);
    var last3 = digits.slice(-3);
    return first2 + "****" + last3;
  }

  function formatNowTime(isoOrMs) {
    var d = isoOrMs ? new Date(isoOrMs) : new Date();
    if (isNaN(d.getTime())) d = new Date();
    var pad = function (n) { return String(n).padStart(2, "0"); };
    return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()) +
      " " + pad(d.getHours()) + ":" + pad(d.getMinutes()) + ":" + pad(d.getSeconds());
  }

  function ensureStyles() {
    if (document.getElementById("yd245WithdrawStyle")) return;
    var st = document.createElement("style");
    st.id = "yd245WithdrawStyle";
    st.textContent =
      "#yd245WithdrawScreen {" +
      "  display:none;position:fixed;inset:0;width:100vw;height:100vh;z-index:2147483644;" +
      "  overflow-y:auto;background:#f8fafc;color:#0f172a;padding-bottom:60px;box-sizing:border-box;" +
      "}" +
      ".yd245-wd-topbar {" +
      "  position:sticky;top:0;z-index:10;background:#ffffff;padding:12px 14px;" +
      "  display:flex;align-items:center;justify-content:space-between;box-shadow:0 2px 8px rgba(0,0,0,0.06);" +
      "}" +
      ".yd245-wd-bal-card {" +
      "  margin:12px;border-radius:14px;padding:16px;color:#ffffff;" +
      "  background:linear-gradient(135deg,#34d399 0%,#10b981 100%);" +
      "  box-shadow:0 8px 18px rgba(16,185,129,0.22);" +
      "}" +
      ".yd245-wd-method-grid {" +
      "  margin:0 12px;display:grid;grid-template-columns:1fr 1fr;gap:10px;" +
      "}" +
      ".yd245-wd-method-btn {" +
      "  background:#ffffff;border:2px solid #e2e8f0;border-radius:12px;padding:12px 10px;" +
      "  display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;" +
      "  font-weight:900;font-size:13px;cursor:pointer;color:#0f172a;" +
      "}" +
      ".yd245-wd-method-btn.active {" +
      "  border-color:#10b981;background:#ecfdf5;color:#047857;" +
      "}" +
      ".yd245-wd-card {" +
      "  margin:12px;background:#ffffff;border-radius:14px;padding:14px;box-shadow:0 2px 10px rgba(0,0,0,0.05);" +
      "}" +
      ".yd245-wd-add-box {" +
      "  border:1.5px dashed #cbd5e1;border-radius:12px;padding:18px 12px;" +
      "  display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;" +
      "  cursor:pointer;background:#f8fafc;" +
      "}" +
      ".yd245-wd-plus-icon {" +
      "  width:38px;height:38px;border:2px dashed #94a3b8;border-radius:8px;" +
      "  display:flex;align-items:center;justify-content:center;font-size:22px;color:#64748b;font-weight:700;" +
      "}" +
      ".yd245-wd-bound-card {" +
      "  border-radius:12px;padding:12px 14px;color:#ffffff;" +
      "  background:linear-gradient(90deg,#22c55e 0%,#16a34a 100%);" +
      "  display:flex;align-items:center;justify-content:space-between;gap:10px;" +
      "}" +
      ".yd245-wd-amt-row {" +
      "  display:flex;align-items:center;background:#f1f5f9;border-radius:999px;padding:6px 12px;gap:8px;" +
      "}" +
      "#yd245WdAmountInput {" +
      "  flex:1;border:none;background:transparent;font-size:13px;font-weight:900;color:#dc2626;outline:none;" +
      "}" +
      ".yd245-wd-min-warn {" +
      "  color:#dc2626;font-size:11.5px;font-weight:800;margin-top:6px;display:none;" +
      "}" +
      ".yd245-wd-meta-row {" +
      "  display:flex;justify-content:space-between;align-items:center;font-size:12px;margin-top:10px;color:#475569;" +
      "}" +
      ".yd245-wd-submit-btn {" +
      "  width:100%;margin-top:14px;border:none;border-radius:999px;padding:11px;" +
      "  background:#16a34a;color:#ffffff;font-size:14px;font-weight:900;cursor:pointer;" +
      "}" +
      ".yd245-wd-rules-box {" +
      "  margin:12px;background:#f1f5f9;border-radius:14px;padding:14px;" +
      "}" +
      ".yd245-wd-rule-item {" +
      "  display:flex;align-items:flex-start;gap:7px;font-size:11.5px;color:#475569;line-height:1.55;margin-top:8px;" +
      "}" +
      ".yd245-wd-rule-diamond { color:#10b981;font-size:10px;line-height:1.55;flex-shrink:0; }" +
      ".yd245-wd-modal-backdrop {" +
      "  display:none;position:fixed;inset:0;z-index:2147483646;background:rgba(0,0,0,0.65);" +
      "  align-items:center;justify-content:center;padding:16px;box-sizing:border-box;" +
      "}" +
      ".yd245-wd-modal-card {" +
      "  width:100%;max-width:350px;background:#ffffff;border-radius:14px;padding:16px;box-sizing:border-box;" +
      "}" +
      ".yd245-wd-modal-input {" +
      "  width:100%;box-sizing:border-box;border:1px solid #cbd5e1;border-radius:8px;" +
      "  padding:9px 10px;font-size:13px;font-weight:800;margin-top:4px;margin-bottom:10px;outline:none;" +
      "}" +
      ".yd245-wd-hist-card {" +
      "  border:1px solid #e2e8f0;border-radius:10px;padding:10px;margin-top:8px;background:#f8fafc;font-size:11.5px;" +
      "}";
    document.head.appendChild(st);
  }

  function updateMinWarning() {
    var warnEl = document.getElementById("yd245WdMinWarn");
    var inp = document.getElementById("yd245WdAmountInput");
    if (!warnEl || !inp) return;
    var rawStr = String(inp.value || "").trim();
    var num = Number(rawStr);
    if (rawStr !== "" && !isNaN(num) && num < MIN_WITHDRAW) {
      warnEl.textContent = "ငွေထုတ်ရန် 10000 မှအနည်းဆုံးထုပ်လို့ ရမည်";
      warnEl.style.display = "block";
    } else {
      warnEl.style.display = "none";
    }
  }

  function renderBoundSection() {
    var box = document.getElementById("yd245WdAccountSlot");
    if (!box) return;

    var methodTitle = state.method === "WAVEPAY" ? "WavePay" : "KPay";
    var bound = state.boundAccounts[state.method];

    if (!bound || !bound.phone) {
      box.innerHTML =
        '<div class="yd245-wd-add-box" onclick="window.openYd245BindAccountModal()">' +
        '  <div class="yd245-wd-plus-icon">+</div>' +
        '  <div style="font-size:12px;color:#475569;font-weight:700;">ငွေထုတ် နည်းလမ်းကို ထည့်ပါ (' + methodTitle + ')</div>' +
        '</div>' +
        '<div style="text-align:center;color:#e11d48;font-size:11px;font-weight:700;margin-top:8px;">' +
        'ငွေထုတ်ယူရန်အတွက် သက်ဆိုင်ရာအချက်အလက်များကို ထည့်သွင်းရန် လိုအပ်ပါသည်။' +
        '</div>';
      return;
    }

    box.innerHTML =
      '<div class="yd245-wd-bound-card">' +
      '  <div>' +
      '    <div style="font-size:14px;font-weight:900;">' + methodTitle + '</div>' +
      '    <div style="font-size:13px;font-weight:800;margin-top:3px;letter-spacing:0.4px;">' + maskPhone(bound.phone) + '</div>' +
      (bound.name ? '<div style="font-size:11.5px;font-weight:700;opacity:0.96;margin-top:2px;">' + bound.name + '</div>' : '') +
      '  </div>' +
      '  <button type="button" onclick="window.openYd245BindAccountModal()" style="background:rgba(255,255,255,0.22);color:#fff;border:1px solid rgba(255,255,255,0.5);border-radius:8px;padding:6px 10px;font-size:11px;font-weight:800;cursor:pointer;">ပြင်ရန်</button>' +
      '</div>';
  }

  function renderWithdrawHistory() {
    var box = document.getElementById("yd245WithdrawHistoryCards");
    if (!box) return;
    if (!state.history || !state.history.length) {
      box.innerHTML = '<div style="text-align:center;color:#94a3b8;font-size:12px;padding:12px;">ငွေထုတ်မှတ်တမ်း မရှိသေးပါ။</div>';
      return;
    }
    box.innerHTML = state.history.map(function (h) {
      var isDone = h.status === "approved";
      var isRejected = h.status === "rejected";
      var stLabel = isDone
        ? "ငွေထုပ်ယူမူအောင်မြင်ပါသည်။"
        : (isRejected ? "ငွေထုပ်ပယ်ချသည်" : "ငွေထုပ်ယူနေဆဲ....");
      var stColor = isDone ? "#16a34a" : (isRejected ? "#dc2626" : "#f59e0b");

      return '<div class="yd245-wd-hist-card">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;font-weight:900;">' +
        '<span>' + h.method + ' · ' + maskPhone(h.phone) + (h.holderName ? ' (' + h.holderName + ')' : '') + '</span>' +
        '<span style="color:' + stColor + ';text-align:right;">' + stLabel + '</span>' +
        '</div>' +
        '<div style="display:flex;justify-content:space-between;margin-top:5px;color:#475569;">' +
        '<span>ပမာဏ</span>' +
        '<strong style="color:#f59e0b;">K' + Number(h.amount || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + '</strong>' +
        '</div>' +
        '<div style="display:flex;justify-content:space-between;margin-top:3px;color:#64748b;font-size:10.5px;">' +
        '<span>အချိန်</span>' +
        '<span>' + (h.timeText || formatNowTime()) + '</span>' +
        '</div>' +
        '</div>';
    }).join("");
  }

  function renderWithdrawScreen() {
    var balEl = document.getElementById("yd245WdBalanceVal");
    if (balEl) balEl.textContent = getBalanceText();

    var availEl = document.getElementById("yd245WdAvailText");
    if (availEl) availEl.textContent = getBalanceText();

    var remEl = document.getElementById("yd245WdDailyRemText");
    if (remEl) remEl.textContent = String(getRemainingDailyCount());

    var kpBtn = document.getElementById("yd245WdBtnKpay");
    var wpBtn = document.getElementById("yd245WdBtnWavepay");
    if (kpBtn) kpBtn.className = "yd245-wd-method-btn" + (state.method === "KPAY" ? " active" : "");
    if (wpBtn) wpBtn.className = "yd245-wd-method-btn" + (state.method === "WAVEPAY" ? " active" : "");

    renderBoundSection();
    updateMinWarning();
    renderWithdrawHistory();
    refreshWithdrawLiveRules();
  }

  function openProcessingBox() {
    ensureDom();
    var box = document.getElementById("yd245WdProcessingModal");
    if (box) box.style.display = "flex";
  }

  window.closeYd245ProcessingBox = function () {
    var box = document.getElementById("yd245WdProcessingModal");
    if (box) box.style.display = "none";
  };

  function ensureDom() {
    ensureStyles();
    if (!document.getElementById("yd245WithdrawScreen")) {
      var scr = document.createElement("div");
      scr.id = "yd245WithdrawScreen";
      scr.innerHTML =
        '<div class="yd245-wd-topbar">' +
        '  <button type="button" onclick="window.closeYd245WithdrawScreen()" style="background:none;border:none;font-size:20px;font-weight:900;cursor:pointer;">‹</button>' +
        '  <strong style="font-size:15px;">ငွေထုတ်</strong>' +
        '  <button type="button" onclick="window.scrollToYd245WithdrawHistory()" style="background:none;border:none;font-size:12px;font-weight:800;color:#334155;cursor:pointer;">ငွေထုတ်မှတ်တမ်း</button>' +
        '</div>' +

        '<div class="yd245-wd-bal-card">' +
        '  <div style="font-size:12px;opacity:0.95;">💰 သုံးနိုင်သောလက်ကျန်</div>' +
        '  <div id="yd245WdBalanceVal" style="font-size:22px;font-weight:900;margin-top:6px;">K0.00</div>' +
        '</div>' +

        '<div class="yd245-wd-method-grid">' +
        '  <button id="yd245WdBtnKpay" type="button" class="yd245-wd-method-btn active" onclick="window.selectYd245WdMethod(\'KPAY\')">' +
        '    <span style="display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:8px;background:#0066b2;color:#fff;font-weight:900;font-size:13px;">K</span><span>KPAY</span>' +
        '  </button>' +
        '  <button id="yd245WdBtnWavepay" type="button" class="yd245-wd-method-btn" onclick="window.selectYd245WdMethod(\'WAVEPAY\')">' +
        '    <span style="display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:8px;background:#ffcc00;color:#111827;font-weight:900;font-size:13px;">W</span><span>WAVEPAY</span>' +
        '  </button>' +
        '</div>' +

        '<div class="yd245-wd-card">' +
        '  <div id="yd245WdAccountSlot"></div>' +
        '  <div style="margin-top:14px;">' +
        '    <div class="yd245-wd-amt-row">' +
        '      <strong style="color:#10b981;font-size:14px;">K</strong>' +
        '      <input id="yd245WdAmountInput" type="number" oninput="window.onYd245WdAmountInput(this.value)" placeholder="ပမာဏကို ထည့်ပါ။">' +
        '    </div>' +
        '    <div id="yd245WdMinWarn" class="yd245-wd-min-warn">ငွေထုတ်ရန် 10000 မှအနည်းဆုံးထုပ်လို့ ရမည်</div>' +
        '  </div>' +
        '  <div class="yd245-wd-meta-row">' +
        '    <span>ထုတ်ယူနိုင်သော လက်ကျန် <strong id="yd245WdAvailText" style="color:#f59e0b;">K0.00</strong></span>' +
        '    <button type="button" onclick="window.fillAllYd245WithdrawAmount()" style="background:none;border:1px solid #10b981;color:#10b981;border-radius:6px;padding:2px 10px;font-size:11px;font-weight:800;cursor:pointer;">အားလုံး</button>' +
        '  </div>' +
        '  <div class="yd245-wd-meta-row" style="margin-top:6px;">' +
        '    <span>ငွေထုတ်ယူသည့်ပမာဏလက်ခံရှိပါသည်။</span>' +
        '    <strong style="color:#f59e0b;">K0.00</strong>' +
        '  </div>' +
        '  <button type="button" class="yd245-wd-submit-btn" onclick="window.submitYd245Withdraw()">ငွေထုတ်</button>' +
        '</div>' +

        '<div class="yd245-wd-rules-box">' +
        '  <div class="yd245-wd-rule-item" style="margin-top:0;"><span class="yd245-wd-rule-diamond">♦</span><span>လောင်းကြေးထိုးရန်လိုအပ်သည် <strong id="yd245WdTurnoverNeedVal" style="color:#dc2626;">K0.00</strong> လောင်းကစားပြီးနောက် ငွေထုတ်ယူနိုင်သည်</span></div>' +
        '  <div class="yd245-wd-rule-item"><span class="yd245-wd-rule-diamond">♦</span><span>ငွေထုတ်ယူချိန် <strong id="yd245Wd24hTimerVal" style="color:#0f172a;">24:00:00</strong> (00:00-23:59)</span></div>' +
        '  <div class="yd245-wd-rule-item"><span class="yd245-wd-rule-diamond">♦</span><span>ယနေ့ငွေထုတ်အကြိမ်လက်ကျန်<strong id="yd245WdDailyRemText" style="color:#0f172a;margin-left:3px;">5</strong></span></div>' +
        '  <div class="yd245-wd-rule-item"><span class="yd245-wd-rule-diamond">♦</span><span>ငွေထုတ်မှုအနည်း:အများပမာဏ K10,000.00-K1,000,000.00</span></div>' +
        '  <div class="yd245-wd-rule-item"><span class="yd245-wd-rule-diamond">♦</span><span>ငွေထုတ်ခြင်းမပြုမီ သင့်ငွေပေးချေမှုအကောင့် အချက်အလက်ကို စစ်ဆေးပါ။ သင့်အချက်အလက်များ မှားယွင်းနေပါက သင့်ငွေပေးချေမှုကို အတည်မပြုနိုင်ပါ။</span></div>' +
        '  <div class="yd245-wd-rule-item"><span class="yd245-wd-rule-diamond">♦</span><span>သင့်ငွေပေးချေမှုအချက်အလက် မှားယွင်းပါက ဖောက်သည်ဝန်ဆောင်မှုကို ဆက်သွယ်ပါ။</span></div>' +
        '</div>' +

        '<div id="yd245WithdrawHistorySection" class="yd245-wd-card">' +
        '  <div style="font-size:13px;font-weight:900;color:#0f172a;">🧾 ငွေထုတ်မှတ်တမ်း</div>' +
        '  <div id="yd245WithdrawHistoryCards"></div>' +
        '</div>';

      document.body.appendChild(scr);
    }

    if (!document.getElementById("yd245BindAccountModal")) {
      var mod = document.createElement("div");
      mod.id = "yd245BindAccountModal";
      mod.className = "yd245-wd-modal-backdrop";
      mod.innerHTML =
        '<div class="yd245-wd-modal-card">' +
        '  <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">' +
        '    <strong id="yd245BindModalTitle" style="font-size:14px;color:#0f172a;">အကောင့် ချိတ်ဆက်ရန်</strong>' +
        '    <button type="button" onclick="window.closeYd245BindAccountModal()" style="background:#e2e8f0;color:#0f172a;border:none;border-radius:8px;padding:4px 10px;cursor:pointer;">✕</button>' +
        '  </div>' +
        '  <label style="font-size:12px;font-weight:800;color:#334155;">ဖုန်းနံပါတ်</label>' +
        '  <input id="yd245BindPhoneInput" type="tel" class="yd245-wd-modal-input" placeholder="09xxxxxxxxx">' +
        '  <label style="font-size:12px;font-weight:800;color:#334155;">အကောင့်ပိုင်ရှင် နာမည်</label>' +
        '  <input id="yd245BindNameInput" type="text" class="yd245-wd-modal-input" placeholder="နာမည် ထည့်ပါ">' +
        '  <button type="button" onclick="window.saveYd245BoundAccount()" style="width:100%;background:#16a34a;color:#fff;border:none;border-radius:10px;padding:10px;font-size:13px;font-weight:900;cursor:pointer;">သိမ်းဆည်းမည်</button>' +
        '</div>';
      document.body.appendChild(mod);
    }

    if (!document.getElementById("yd245WdProcessingModal")) {
      var proc = document.createElement("div");
      proc.id = "yd245WdProcessingModal";
      proc.className = "yd245-wd-modal-backdrop";
      proc.innerHTML =
        '<div class="yd245-wd-modal-card" style="text-align:center;">' +
        '  <div style="font-size:15px;font-weight:900;color:#16a34a;">ငွေထုတ်ယူခြင်းပြုလုပ်နေ.....</div>' +
        '  <div style="font-size:12.5px;font-weight:800;color:#334155;margin-top:8px;">ပါသည်..အများဆုံးကြာချိန်</div>' +
        '  <div style="font-size:14px;margin-top:4px;letter-spacing:2px;">🕰🕰🕰🕰</div>' +
        '  <div style="font-size:12.5px;font-weight:900;color:#f59e0b;margin-top:6px;">10 min 25 min 🕰🕰</div>' +
        '  <div style="font-size:12.5px;font-weight:800;color:#15803d;margin-top:10px;line-height:1.5;">ငွေထုပ်ယူရန် တင်ပြလိုက်ပါပြီ။📩📩</div>' +
        '  <button type="button" onclick="window.closeYd245ProcessingBox()" style="margin-top:14px;width:100%;background:#16a34a;color:#fff;border:none;border-radius:10px;padding:9px;font-size:13px;font-weight:900;cursor:pointer;">ကောင်းပြီ</button>' +
        '</div>';
      document.body.appendChild(proc);
    }

    renderWithdrawScreen();
    renderInboxNotifications();
  }

  window.openYd245WithdrawScreen = function () {
    ensureDom();
    renderWithdrawScreen();
    var el = document.getElementById("yd245WithdrawScreen");
    if (el) el.style.display = "block";
  };

  window.closeYd245WithdrawScreen = function () {
    var el = document.getElementById("yd245WithdrawScreen");
    if (el) el.style.display = "none";
  };

  window.scrollToYd245WithdrawHistory = function () {
    ensureDom();
    var sec = document.getElementById("yd245WithdrawHistorySection");
    if (sec && typeof sec.scrollIntoView === "function") {
      sec.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  window.selectYd245WdMethod = function (m) {
    state.method = m === "WAVEPAY" ? "WAVEPAY" : "KPAY";
    renderWithdrawScreen();
  };

  window.openYd245BindAccountModal = function () {
    ensureDom();
    var mName = state.method === "WAVEPAY" ? "WavePay" : "KPay";
    var titleEl = document.getElementById("yd245BindModalTitle");
    if (titleEl) titleEl.textContent = mName + " ဖုန်းနံပါတ်နှင့် နာမည် ချိတ်ဆက်ရန်";

    var cur = state.boundAccounts[state.method] || { phone: "", name: "" };
    var pInp = document.getElementById("yd245BindPhoneInput");
    var nInp = document.getElementById("yd245BindNameInput");
    if (pInp) pInp.value = cur.phone || "";
    if (nInp) nInp.value = cur.name || "";

    var mod = document.getElementById("yd245BindAccountModal");
    if (mod) mod.style.display = "flex";
  };

  window.closeYd245BindAccountModal = function () {
    var mod = document.getElementById("yd245BindAccountModal");
    if (mod) mod.style.display = "none";
  };

  window.saveYd245BoundAccount = function () {
    var phone = String((document.getElementById("yd245BindPhoneInput") || {}).value || "").trim();
    var holderName = String((document.getElementById("yd245BindNameInput") || {}).value || "").trim();

    if (!phone || phone.length < 7) {
      alert("ဖုန်းနံပါတ် မှန်ကန်စွာ ထည့်ပါ။");
      return;
    }
    if (!holderName) {
      alert("အကောင့်ပိုင်ရှင် နာမည် ထည့်ပါ။");
      return;
    }

    state.boundAccounts[state.method] = { phone: phone, name: holderName };
    saveBoundAccountsToStorage();
    window.closeYd245BindAccountModal();
    renderBoundSection();
  };

  window.onYd245WdAmountInput = function (val) {
    state.amount = val;
    updateMinWarning();
  };

  window.fillAllYd245WithdrawAmount = function () {
    var bal = Math.floor(getNumericBalance());
    var inp = document.getElementById("yd245WdAmountInput");
    if (inp) inp.value = bal > 0 ? String(bal) : "";
    state.amount = inp ? inp.value : "";
    updateMinWarning();
  };

  window.submitYd245Withdraw = function () {
    updateMinWarning();

    var needVal = getTurnoverRequirement();
    if (needVal > 0.009) {
      alert("လောင်းကြေး " + formatKAmount(needVal) + " လောင်းကစားပြီး (K0.00 ဖြစ်မှ) ငွေထုတ်ယူနိုင်ပါမည်။");
      return;
    }

    if (getRemainingDailyCount() <= 0) {
      alert("ယနေ့ ငွေထုတ်အကြိမ်ရေ ကုန်သွားပါပြီ။ ည 12 နာရီကျော်မှ နောက်ရက် 5 ကြိမ် ပြန်ရမည်။");
      return;
    }

    var bound = state.boundAccounts[state.method];
    if (!bound || !bound.phone) {
      alert("ပထမဦးစွာ (+) ခလုတ်ကို နှိပ်ပြီး ဖုန်းနံပါတ်နှင့် နာမည် ချိတ်ဆက်ပါ။");
      window.openYd245BindAccountModal();
      return;
    }

    var amount = Math.floor(Number((document.getElementById("yd245WdAmountInput") || {}).value || 0));
    if (!amount || amount < MIN_WITHDRAW) {
      var warnEl = document.getElementById("yd245WdMinWarn");
      if (warnEl) {
        warnEl.textContent = "ငွေထုတ်ရန် 10000 မှအနည်းဆုံးထုပ်လို့ ရမည်";
        warnEl.style.display = "block";
      }
      alert("ငွေထုတ်ရန် 10000 မှအနည်းဆုံးထုပ်လို့ ရမည်");
      return;
    }

    if (amount > MAX_WITHDRAW) {
      alert("တစ်ကြိမ်လျှင် အများဆုံး K1,000,000.00 သာ ထုတ်ယူနိုင်ပါသည်။");
      return;
    }

    if (amount > getNumericBalance()) {
      alert("လက်ကျန်ငွေ မလုံလောက်ပါ။");
      return;
    }

    var item = {
      id: "WD_" + Date.now(),
      userId: getUid(),
      method: state.method,
      phone: bound.phone,
      holderName: bound.name,
      amount: amount,
      status: "pending",
      dateKey: getTodayKey(),
      timeText: formatNowTime()
    };

    applyLocalBalanceDeduction(amount);
    state.history.unshift(item);
    saveWithdrawHistoryToStorage();
    var amtInp = document.getElementById("yd245WdAmountInput");
    if (amtInp) amtInp.value = "";
    state.amount = "";
    renderWithdrawScreen();
    renderInboxNotifications();
    openProcessingBox();

    sendWithdrawToTelegramDirect(item);

    if (sock) {
      sock.emit("withdraw:submit", item, function (res) {
        if (res && res.ok === false) {
          alert(res.message || "ငွေထုတ် တောင်းဆို၍ မရပါ။");
          return;
        }
        if (res && typeof res.balance === "number") {
          syncBalanceFromServer(res.balance);
        }
      });
    }
  };

  function interceptWithdrawButton(ev) {
    var rawTarget = ev.target;
    if (!rawTarget) return;
    if (
      rawTarget.closest &&
      (rawTarget.closest("#yd245WithdrawScreen") ||
        rawTarget.closest("#yd245BindAccountModal") ||
        rawTarget.closest("#yd245WdProcessingModal"))
    ) {
      return;
    }

    var el = rawTarget.closest
      ? rawTarget.closest("button, a, div, span, td, li")
      : rawTarget;

    var cur = el;
    for (var i = 0; i < 4 && cur; i++) {
      var txt = String(cur.textContent || "").replace(/\s+/g, "").trim();
      if (txt === "ငွေထုတ်ရန်" || txt === "ငွေထုတ်" || txt === "ထုတ်ရန်") {
        ev.preventDefault();
        ev.stopPropagation();
        if (typeof ev.stopImmediatePropagation === "function") {
          ev.stopImmediatePropagation();
        }
        window.openYd245WithdrawScreen();
        return;
      }
      cur = cur.parentElement;
    }
  }

  window.addEventListener("click", interceptWithdrawButton, true);
  window.addEventListener("pointerdown", interceptWithdrawButton, true);

  if (sock) {
    sock.on("wallet:sync", function (data) {
      if (data && typeof data.balance === "number") {
        syncBalanceFromServer(data.balance);
      }
    });

    sock.on("withdraw:status", function (st) {
      if (!st || !st.id) return;
      updateWithdrawStatusById(st.id, st.status);
      if (st && typeof st.balance === "number") {
        syncBalanceFromServer(st.balance);
      }
    });
  }

  setInterval(refreshWithdrawLiveRules, 1000);
  setTimeout(refreshWithdrawLiveRules, 300);
})();
