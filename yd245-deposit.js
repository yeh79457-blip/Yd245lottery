(function () {
  "use strict";

  var PAY_METHODS = {
    KP: {
      code: "KP",
      label: "KBZ pay",
      phone: "09422625620",
      logoUrl: "./kp.png",
      fallbackSvg:
        "data:image/svg+xml;utf8," +
        encodeURIComponent(
          '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64">' +
            '<rect rx="14" width="64" height="64" fill="#0056b3"/>' +
            '<text x="32" y="39" text-anchor="middle" fill="#ffffff" font-family="Arial,sans-serif" font-size="22" font-weight="900">KBZ</text>' +
          "</svg>"
        )
    },
    WP: {
      code: "WP",
      label: "Wave pay",
      phone: "09755246516",
      logoUrl: "./wp.png",
      fallbackSvg:
        "data:image/svg+xml;utf8," +
        encodeURIComponent(
          '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64">' +
            '<rect rx="14" width="64" height="64" fill="#ffd100"/>' +
            '<text x="32" y="39" text-anchor="middle" fill="#111827" font-family="Arial,sans-serif" font-size="18" font-weight="900">WAVE</text>' +
          "</svg>"
        )
    }
  };

  var PRESETS = [5000, 10000, 30000, 50000, 100000, 300000, 500000, 800000, 1000000];
  var BAL_KEYS = [
    "yd245_wallet_balance_v1",
    "yd245_balance",
    "walletBalance",
    "userBalance",
    "balance"
  ];
  var HIST_KEY = "yd245_deposit_records_v1";
  var MY_DEPOSITS_KEY = "yd245_my_daily_deposits_v1";

  var state = {
    open: false,
    step: 1,
    method: "KP",
    amount: 5000,
    secondsLeft: 30 * 60,
    timerId: null,
    msg: "",
    syncing: false
  };

  function cleanDigits(v) {
    return String(v || "").replace(/\D/g, "");
  }

  function todayKey() {
    var d = new Date();
    var p = function (x) { return x < 10 ? "0" + x : String(x); };
    return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate());
  }

  function getPlayerId() {
    try {
      var s = JSON.parse(localStorage.getItem("yd245_active_session_v1") || "null");
      if (s && (s.uid || s.userId || s.id)) return cleanDigits(s.uid || s.userId || s.id) || "11552420";
    } catch (_) {}
    var el = document.getElementById("displayId") || document.getElementById("meModalId");
    if (el && el.textContent) {
      var d = cleanDigits(el.textContent);
      if (d) return d;
    }
    return "11552420";
  }

  function readBalance() {
    var uid = getPlayerId();
    for (var i = 0; i < BAL_KEYS.length; i++) {
      var raw = localStorage.getItem(BAL_KEYS[i] + "_" + uid);
      if (raw === null || raw === "") raw = localStorage.getItem(BAL_KEYS[i]);
      var n = Number(String(raw || "").replace(/[^0-9.-]/g, ""));
      if (isFinite(n) && n >= 0 && raw !== null && raw !== "") return n;
    }
    var domIds = ["yd245AccBalText", "meModalUnit", "userUnit"];
    for (var j = 0; j < domIds.length; j++) {
      var el = document.getElementById(domIds[j]);
      if (el && el.textContent) {
        var m = Number(String(el.textContent).replace(/[^0-9.-]/g, ""));
        if (isFinite(m) && m >= 0) return m;
      }
    }
    return 0;
  }

  function calcBonus(amt) {
    var n = Number(amt || 0);
    if (!isFinite(n) || n < 30000 || n > 1000000) return 0;
    return Math.round(n * 0.05);
  }

  function fmtK(n) {
    var v = Math.max(0, Number(n || 0));
    return "K" + v.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function fmtPresetLabel(n) {
    if (n >= 1000000) return "K 1M";
    return "K " + (n / 1000) + "K";
  }

  function fmtTimer(sec) {
    var s = Math.max(0, Number(sec || 0));
    var m = Math.floor(s / 60);
    var r = s % 60;
    return (m < 10 ? "0" + m : m) + ":" + (r < 10 ? "0" + r : r);
  }

  function nowText() {
    var d = new Date();
    var p = function (x) { return x < 10 ? "0" + x : String(x); };
    return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()) + " " + p(d.getHours()) + ":" + p(d.getMinutes());
  }

  function readRecords() {
    try {
      var raw = localStorage.getItem(HIST_KEY + "_" + getPlayerId()) || localStorage.getItem(HIST_KEY);
      var arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (_) {
      return [];
    }
  }

  function saveRecord(rec) {
    var uid = rec.userId || getPlayerId();
    var arr = readRecords();
    var exists = arr.some(function (x) { return String(x.id) === String(rec.id); });
    if (!exists) arr.unshift(rec);
    arr = arr.slice(0, 50);
    try {
      localStorage.setItem(HIST_KEY + "_" + uid, JSON.stringify(arr));
      localStorage.setItem(HIST_KEY, JSON.stringify(arr));
    } catch (_) {}
  }

  function writeRecordsForUser(uid, arr) {
    try {
      localStorage.setItem(HIST_KEY + "_" + uid, JSON.stringify(arr.slice(0, 50)));
      localStorage.setItem(HIST_KEY, JSON.stringify(arr.slice(0, 50)));
    } catch (_) {}
  }

  function addDailyDepositForCheckin(uid, amount) {
    var amt = Number(amount || 0);
    if (!amt || amt <= 0) return;
    var key = MY_DEPOSITS_KEY + "_" + uid;
    var map = {};
    try {
      map = JSON.parse(localStorage.getItem(key) || "{}") || {};
    } catch (_) {}
    var dKey = todayKey();
    map[dKey] = Number(map[dKey] || 0) + amt;
    try {
      localStorage.setItem(key, JSON.stringify(map));
    } catch (_) {}
  }

  function getServerBase() {
    var base = String(window.YD245_SERVER_BASE || "").replace(/\/+$/, "");
    if (base) return base;
    var evUrl = String(window.YD245_SERVER_URL || "");
    if (evUrl.indexOf("/api/events") !== -1) return evUrl.replace(/\/api\/events.*$/, "");
    return "";
  }

  function applyBalanceSync(uid, nextBal) {
    var val = Math.max(0, Number(nextBal || 0));
    try {
      for (var i = 0; i < BAL_KEYS.length; i++) {
        localStorage.setItem(BAL_KEYS[i] + "_" + uid, String(val));
        localStorage.setItem(BAL_KEYS[i], String(val));
      }
    } catch (_) {}

    window.currentUserBalance = val;
    var unitEl = document.getElementById("userUnit");
    if (unitEl) unitEl.textContent = fmtK(val);
    var meUnitEl = document.getElementById("meModalUnit");
    if (meUnitEl) meUnitEl.textContent = fmtK(val);

    ["yd245SetBalance", "setBalance", "updateBalance", "renderBalance", "syncBalance"].forEach(function (fn) {
      if (typeof window[fn] === "function") {
        try { window[fn](val); } catch (_) {}
      }
    });

    window.dispatchEvent(new CustomEvent("yd245:balance-updated", { detail: { balance: val, userId: uid } }));
  }

  function mapDepositStatus(status) {
    if (status === "approved") return "အောင်မြင်ပါသည်";
    if (status === "rejected") return "ပယ်ချလိုက်ပါပြီ";
    return "စောင့်ဆိုင်းဆဲ";
  }

  function syncDepositHistoryFromServer() {
    var base = getServerBase();
    var uid = getPlayerId();
    if (!base || !uid || typeof fetch !== "function" || state.syncing) return;
    state.syncing = true;

    fetch(base + "/api/deposit/status?userId=" + encodeURIComponent(uid))
      .then(function (r) {
        if (!r.ok) throw new Error("HTTP " + r.status);
        return r.json();
      })
      .then(function (data) {
        var list = data && Array.isArray(data.deposits) ? data.deposits : [];
        if (!list.length) return;

        var byId = {};
        readRecords().forEach(function (r) { byId[String(r.id)] = r; });

        list.forEach(function (d) {
          var id = String(d.id || "");
          if (!id) return;
          var prev = byId[id] || {};
          var nextStatus = mapDepositStatus(d.status);
          byId[id] = {
            id: id,
            userId: uid,
            method: d.method || prev.method || "KP",
            methodLabel: d.methodLabel || prev.methodLabel || "KBZ pay",
            phone: d.phone || prev.phone || "",
            amount: Number(d.amount || prev.amount || 0),
            bonus: Number(d.bonus || prev.bonus || 0),
            totalAmount: Number(d.totalCredit || prev.totalAmount || Number(d.amount || 0) + Number(d.bonus || 0)),
            txCode: d.txCode || prev.txCode || "-",
            statusText: nextStatus,
            time: d.time || prev.time || nowText()
          };
        });

        var merged = Object.keys(byId)
          .map(function (k) { return byId[k]; })
          .sort(function (a, b) { return String(b.id).localeCompare(String(a.id)); });
        writeRecordsForUser(uid, merged);
        if (state.open && state.step === 1) render();
      })
      .catch(function () {})
      .finally(function () {
        state.syncing = false;
      });
  }

  function startDepositStatusWatcher(userId, requestId) {
    var base = getServerBase();
    if (!base || !userId || !requestId || typeof fetch !== "function") return;

    var attempts = 0;
    var pollId = setInterval(function () {
      attempts += 1;
      if (attempts > 120) {
        clearInterval(pollId);
        return;
      }

      fetch(base + "/api/deposit/status?userId=" + encodeURIComponent(userId))
        .then(function (r) { return r.json(); })
        .then(function (data) {
          if (!data || !Array.isArray(data.deposits)) return;
          var found = data.deposits.find(function (d) { return String(d.id) === String(requestId); });
          if (!found || found.status === "pending") return;

          clearInterval(pollId);

          var recs = readRecords();
          var updated = false;
          recs = recs.map(function (item) {
            if (String(item.id) === String(requestId)) {
              updated = true;
              item.statusText = mapDepositStatus(found.status);
            }
            return item;
          });
          if (updated) writeRecordsForUser(userId, recs);

          if (found.status === "approved") {
            var depAmt = Number(found.amount || 0);
            var credit = Number(found.totalCredit || (depAmt + Number(found.bonus || 0)));
            var curBal = readBalance();
            // လက်ရှိလက်ကျန်ပေါ်မှာ credit ကို တိုက်ရိုက်ပေါင်းမယ် (server balance မှားနေလို့ overwrite မလုပ်တော့ဘူး)
            var nextBal = curBal + credit;
            applyBalanceSync(userId, nextBal);

            var recordAmt = depAmt > 0 ? depAmt : credit;
            addDailyDepositForCheckin(userId, recordAmt);
            if (typeof window.yd245RecordWalletTx === "function" && recordAmt > 0) {
              try { window.yd245RecordWalletTx("deposit", recordAmt); } catch (_) {}
            }

            var approveDetail = { amount: recordAmt, credit: credit, requestId: requestId, userId: userId };
            document.dispatchEvent(new CustomEvent("yd245:deposit-approved", { detail: approveDetail }));
            window.dispatchEvent(new CustomEvent("yd245:deposit-approved", { detail: approveDetail }));

            setMsg("ငွေသွင်းအောင်မြင်ပါသည် (" + fmtK(credit) + " ဝင်ပြီးပါပြီ)");
          } else {
            setMsg("ငွေသွင်းတောင်းဆိုချက်ကို ပယ်ချလိုက်ပါပြီ။");
          }

          if (state.open && state.step === 1) render();
        })
        .catch(function () {});
    }, 3000);
  }

  function copyText(text, doneMsg) {
    var val = String(text || "");
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(val).catch(function () {});
    }
    var ta = document.createElement("textarea");
    ta.value = val;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); } catch (_) {}
    ta.remove();
    setMsg(doneMsg || "ကူးယူပြီးပါပြီ");
  }

  function setMsg(m) {
    state.msg = m || "";
    var el = document.getElementById("yd245DepMsg");
    if (el) el.textContent = state.msg;
  }

  function stopTimer() {
    if (state.timerId) {
      clearInterval(state.timerId);
      state.timerId = null;
    }
  }

  function startTimer() {
    stopTimer();
    state.secondsLeft = 30 * 60;
    state.timerId = setInterval(function () {
      state.secondsLeft -= 1;
      var el = document.getElementById("yd245DepTimer");
      if (el) el.textContent = fmtTimer(state.secondsLeft);
      if (state.secondsLeft <= 0) {
        stopTimer();
        setMsg("အချိန်ကုန်သွားပါပြီ။ ပြန်လည်စတင်ပါ။");
      }
    }, 1000);
  }

  function methodLogoHtml(pm, size) {
    var px = size || 34;
    return (
      '<img src="' + pm.logoUrl + '" alt="' + pm.label +
      '" style="width:' + px + "px;height:" + px +
      'px;border-radius:10px;object-fit:cover;flex-shrink:0;background:#fff;" ' +
      'onerror="this.onerror=null;this.src=\'' + pm.fallbackSvg + '\';">'
    );
  }

  function updateBonusPreview() {
    var inp = document.getElementById("yd245DepAmtInp");
    var amt = Number(inp ? inp.value : state.amount);
    if (!isFinite(amt) || amt < 0) amt = 0;
    state.amount = amt;
    var bonus = calcBonus(amt);
    var total = amt + bonus;

    var bEl = document.getElementById("yd245BonusAmtTxt");
    var tEl = document.getElementById("yd245TotalRecvTxt");
    if (bEl) bEl.textContent = "+" + fmtK(bonus);
    if (tEl) tEl.textContent = fmtK(total);
  }

  function ensureStyle() {
    if (document.getElementById("yd245DepStyle")) return;
    var st = document.createElement("style");
    st.id = "yd245DepStyle";
    st.textContent = [
      "#yd245DepOverlay{position:fixed;inset:0;z-index:2147483647;display:none;flex-direction:column;background:#f3f4f6;color:#111827;font-family:sans-serif;}",
      ".yd245-dep-top{position:sticky;top:0;z-index:5;background:#ffffff;border-bottom:1px solid #e5e7eb;display:flex;align-items:center;justify-content:space-between;padding:12px 14px;}",
      ".yd245-dep-back{border:none;background:transparent;font-size:22px;font-weight:900;color:#111827;cursor:pointer;padding:0 6px;}",
      ".yd245-dep-title{font-size:16px;font-weight:900;color:#111827;}",
      ".yd245-dep-scroll{flex:1;overflow-y:auto;-webkit-overflow-scrolling:touch;padding:12px 12px 96px 12px;max-width:520px;width:100%;margin:0 auto;box-sizing:border-box;}",
      ".yd245-dep-bal{background:linear-gradient(135deg,#1d4ed8,#2563eb);color:#ffffff;border-radius:14px;padding:14px 16px;margin-bottom:12px;}",
      ".yd245-dep-bal-lbl{font-size:12px;opacity:.9;}",
      ".yd245-dep-bal-val{font-size:26px;font-weight:900;margin-top:4px;}",
      ".yd245-dep-card{background:#ffffff;border-radius:14px;padding:14px;margin-bottom:12px;box-shadow:0 2px 8px rgba(0,0,0,.05);}",
      ".yd245-dep-sec-ttl{font-size:14px;font-weight:900;color:#111827;margin-bottom:10px;}",
      ".yd245-dep-methods{display:grid;grid-template-columns:1fr 1fr;gap:10px;}",
      ".yd245-dep-method{border:2px solid #e5e7eb;background:#ffffff;border-radius:12px;padding:11px;display:flex;align-items:center;justify-content:center;gap:8px;font-weight:900;font-size:14px;color:#111827;cursor:pointer;}",
      ".yd245-dep-method.active{border-color:#2563eb;background:#eff6ff;color:#1d4ed8;}",
      ".yd245-dep-presets{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:10px;}",
      ".yd245-dep-preset{border:1px solid #d1d5db;background:#ffffff;color:#111827;border-radius:10px;padding:10px 6px;font-weight:800;font-size:13px;cursor:pointer;}",
      ".yd245-dep-preset.active{border-color:#2563eb;background:#eff6ff;color:#1d4ed8;}",
      ".yd245-dep-inp-wrap{display:flex;align-items:center;gap:8px;background:#f9fafb;border:1px solid #d1d5db;border-radius:12px;padding:10px 12px;}",
      ".yd245-dep-inp{flex:1;border:none;background:transparent;font-size:15px;font-weight:800;color:#111827;outline:none;min-width:0;}",
      ".yd245-bonus-box{margin-top:10px;background:#f8fafc;border:1px solid #dbeafe;border-radius:12px;padding:10px 12px;font-size:13px;}",
      ".yd245-bonus-row{display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;}",
      ".yd245-bonus-row:last-child{margin-bottom:0;border-top:1px dashed #cbd5e1;padding-top:6px;margin-top:6px;font-weight:900;}",
      ".yd245-rule-box{margin-top:10px;background:#fffbeb;border:1px solid #fde68a;border-radius:12px;padding:10px 12px;font-size:12.5px;color:#78350f;line-height:1.65;}",
      ".yd245-dep-hist-item{display:flex;justify-content:space-between;align-items:center;padding:10px 0;border-bottom:1px solid #f3f4f6;font-size:13px;}",
      ".yd245-dep-hist-item:last-child{border-bottom:none;}",
      ".yd245-dep-tag{font-size:11px;font-weight:800;padding:2px 8px;border-radius:999px;background:#fef3c7;color:#92400e;}",
      ".yd245-dep-tag.ok{background:#dcfce7;color:#166534;}",
      ".yd245-dep-tag.no{background:#fee2e2;color:#991b1b;}",
      ".yd245-dep-bar{position:fixed;left:0;right:0;bottom:0;z-index:6;background:#ffffff;border-top:1px solid #e5e7eb;padding:10px 14px;display:flex;justify-content:center;}",
      ".yd245-dep-cta{width:100%;max-width:520px;border:none;border-radius:12px;padding:13px;background:#2563eb;color:#ffffff;font-size:15px;font-weight:900;cursor:pointer;}",
      ".yd245-step2-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:12px;}",
      ".yd245-timer-pill{background:#e11d48;color:#ffffff;border-radius:999px;padding:6px 12px;font-weight:900;font-size:14px;}",
      ".yd245-copy-btn{border:none;border-radius:9px;padding:8px 14px;background:#2563eb;color:#ffffff;font-weight:800;font-size:13px;cursor:pointer;white-space:nowrap;}",
      ".yd245-dep-msg{text-align:center;font-size:13px;font-weight:800;color:#1d4ed8;min-height:18px;margin:8px 0;}"
    ].join("\n");
    document.head.appendChild(st);
  }

  function renderRecordsHtml() {
    var recs = readRecords();
    if (!recs.length) {
      return '<div style="font-size:12.5px;color:#6b7280;padding:6px 0;">မှတ်တမ်း မရှိသေးပါ။</div>';
    }
    return recs.map(function (r) {
      var m = PAY_METHODS[r.method] || PAY_METHODS.KP;
      var bonusTxt = r.bonus > 0 ? " (+ဘောနပ် " + fmtK(r.bonus) + ")" : "";
      var stText = r.statusText || "စောင့်ဆိုင်းဆဲ";
      var tagCls = "yd245-dep-tag";
      if (stText.indexOf("အောင်မြင်") !== -1) tagCls += " ok";
      else if (stText.indexOf("ပယ်ချ") !== -1) tagCls += " no";
      return (
        '<div class="yd245-dep-hist-item">' +
        "  <div>" +
        "    <strong>" + m.label + " · " + fmtK(r.amount) + bonusTxt + "</strong>" +
        '    <div style="font-size:11.5px;color:#6b7280;">ကုဒ်: ' + (r.txCode || "-") + " · " + (r.time || "") + "</div>" +
        "  </div>" +
        '  <span class="' + tagCls + '">' + stText + "</span>" +
        "</div>"
      );
    }).join("");
  }

  function render() {
    ensureStyle();
    var overlay = document.getElementById("yd245DepOverlay");
    if (!overlay) {
      overlay = document.createElement("div");
      overlay.id = "yd245DepOverlay";
      document.body.appendChild(overlay);
    }
    if (!state.open) { overlay.style.display = "none"; return; }
    overlay.style.display = "flex";

    var bal = readBalance();
    var pm = PAY_METHODS[state.method] || PAY_METHODS.KP;
    var bonus = calcBonus(state.amount);
    var totalRecv = Number(state.amount || 0) + bonus;

    if (state.step === 1) {
      var presetsHtml = PRESETS.map(function (amt) {
        var active = Number(state.amount) === amt ? " active" : "";
        return '<button type="button" class="yd245-dep-preset' + active + '" data-amt="' + amt + '">' + fmtPresetLabel(amt) + "</button>";
      }).join("");

      overlay.innerHTML =
        '<div class="yd245-dep-top"><button type="button" class="yd245-dep-back" onclick="yd245CloseDeposit()">‹</button><div class="yd245-dep-title">ငွေသွင်း</div><div style="width:28px;"></div></div>' +
        '<div class="yd245-dep-scroll">' +
        '  <div class="yd245-dep-bal"><div class="yd245-dep-bal-lbl">လက်ကျန်ငွေ</div><div class="yd245-dep-bal-val">' + fmtK(bal) + "</div></div>" +
        '  <div class="yd245-dep-card"><div class="yd245-dep-sec-ttl">ငွေသွင်းနည်းလမ်း</div><div class="yd245-dep-methods" id="yd245DepMethods">' +
        '    <button type="button" class="yd245-dep-method' + (state.method === "KP" ? " active" : "") + '" data-method="KP">' + methodLogoHtml(PAY_METHODS.KP, 32) + "<span>KBZ pay</span></button>" +
        '    <button type="button" class="yd245-dep-method' + (state.method === "WP" ? " active" : "") + '" data-method="WP">' + methodLogoHtml(PAY_METHODS.WP, 32) + "<span>Wave pay</span></button>" +
        "  </div></div>" +
        '  <div class="yd245-dep-card"><div class="yd245-dep-sec-ttl">သွင်းငွေ</div><div class="yd245-dep-presets" id="yd245DepPresets">' + presetsHtml + "</div>" +
        '    <div class="yd245-dep-inp-wrap"><strong style="color:#2563eb;">K</strong><input id="yd245DepAmtInp" type="number" min="5000" max="1000000" step="100" class="yd245-dep-inp" value="' + Number(state.amount || 0) + '" placeholder="ပမာဏ ရေးထည့်ပါ (5,000 - 1,000,000)"></div>' +
        '    <div class="yd245-bonus-box"><div class="yd245-bonus-row"><span>ဘောနပ်+</span><strong id="yd245BonusAmtTxt" style="color:#16a34a;">+' + fmtK(bonus) + '</strong></div><div class="yd245-bonus-row"><span>စုစုပေါင်းရရှိမည်</span><strong id="yd245TotalRecvTxt" style="color:#1d4ed8;">' + fmtK(totalRecv) + "</strong></div></div>" +
        '    <div class="yd245-rule-box"><strong>ငွေသွင်း ညွှန်ကြားချက်များ</strong><br>• ငွေလွှဲပြောင်းမှုသက်တမ်းကုန်သွားပါက ကျေးဇူးပြု၍ ငွေဖြည့်အော်ဒါကို ပြန်လည်ထုတ်ပေးပါ။<br>• လွှဲပြောင်းသည့်ငွေပမာဏသည် သင်တင်ထားသည့်အော်ဒါနှင့် ကိုက်ညီရမည်။<br>• ငွေပမာဏကို မှားယွင်းစွာ လွှဲပြောင်းပါက တာဝန်မယူပါ။<br>• မှတ်ချက် - ငွေလွှဲပြီးသောအခါ ငွေလွှဲအော်ဒါကို မပယ်ဖျက်ပါနှင့်။</div>' +
        "  </div>" +
        '  <div id="yd245DepMsg" class="yd245-dep-msg">' + state.msg + "</div>" +
        '  <div class="yd245-dep-card"><div class="yd245-dep-sec-ttl">မှတ်တမ်း</div><div id="yd245DepHist">' + renderRecordsHtml() + "</div></div>" +
        '</div><div class="yd245-dep-bar"><button type="button" class="yd245-dep-cta" onclick="yd245ProceedDepositStep2()">ငွေသွင်း</button></div>';

      document.getElementById("yd245DepPresets").addEventListener("click", function (e) {
        var b = e.target.closest(".yd245-dep-preset");
        if (!b) return;
        state.amount = Number(b.getAttribute("data-amt") || 0);
        state.msg = "";
        render();
      });
      document.getElementById("yd245DepMethods").addEventListener("click", function (e) {
        var b = e.target.closest(".yd245-dep-method");
        if (!b) return;
        state.method = b.getAttribute("data-method") === "WP" ? "WP" : "KP";
        state.msg = "";
        render();
      });
      document.getElementById("yd245DepAmtInp").addEventListener("input", updateBonusPreview);
    } else {
      overlay.innerHTML =
        '<div class="yd245-dep-top"><button type="button" class="yd245-dep-back" onclick="yd245BackDepositStep1()">‹</button><div class="yd245-dep-title">ငွေလွှဲအတည်ပြု</div><div style="width:28px;"></div></div>' +
        '<div class="yd245-dep-scroll"><div class="yd245-dep-card"><div class="yd245-step2-head"><div style="display:flex;align-items:center;gap:10px;">' + methodLogoHtml(pm, 38) + '<strong style="font-size:16px;">' + pm.label + '</strong></div><div id="yd245DepTimer" class="yd245-timer-pill">' + fmtTimer(state.secondsLeft) + "</div></div>" +
        '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10px 0;border-top:1px solid #f3f4f6;"><div><div style="font-size:12px;color:#6b7280;">ငွေသွင်းဖုန်း</div><div style="font-size:19px;font-weight:900;color:#111827;margin-top:2px;">' + pm.phone + '</div></div><button type="button" class="yd245-copy-btn" onclick="yd245CopyDepPhone()">ကူးယူ</button></div>' +
        '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:12px 0 4px;border-top:1px solid #f3f4f6;"><div><div style="font-size:12px;color:#6b7280;">သွင်းငွေ</div><div style="font-size:22px;font-weight:900;color:#dc2626;margin-top:2px;">' + fmtK(state.amount) + "</div>" +
        (bonus > 0 ? '<div style="font-size:12px;font-weight:800;color:#16a34a;margin-top:2px;">ဘောနပ်+: +' + fmtK(bonus) + " · စုစုပေါင်း " + fmtK(totalRecv) + "</div>" : "") +
        '</div><button type="button" class="yd245-copy-btn" onclick="yd245CopyDepAmt()">ကူးယူ</button></div></div>' +
        '<div class="yd245-dep-card"><div class="yd245-dep-sec-ttl">လုပ်ငန်းစဉ် ID နောက်ဆုံး ၅ လုံး</div><div class="yd245-dep-inp-wrap"><input id="yd245TxDigitsInp" type="tel" inputmode="numeric" maxlength="5" class="yd245-dep-inp" placeholder="၅ လုံးထည့်ပါ"></div>' +
        '<div class="yd245-rule-box"><strong>ငွေထည့်လမ်းညွှန်နှင့် စည်းကမ်း</strong><br>• အပေါ်ရှိ ' + pm.label + ' ဖုန်းနံပါတ်သို့ သတ်မှတ်ပမာဏအတိုင်း ငွေလွှဲပါ။<br>• ငွေလွှဲပြီးနောက် လုပ်ငန်းစဉ် ID နောက်ဆုံး ၅ လုံးကို မှန်ကန်စွာ ထည့်သွင်းပါ။<br>• အချိန်ကန့်သတ်ချက်မှာ မိနစ် ၃၀ ဖြစ်သည်။</div></div>' +
        '<div id="yd245DepMsg" class="yd245-dep-msg">' + state.msg + '</div></div><div class="yd245-dep-bar"><button type="button" class="yd245-dep-cta" onclick="yd245ConfirmDepositStep2()">အတည်ပြုမည်</button></div>';
    }
  }

  window.yd245OpenDeposit = function () { state.open = true; state.step = 1; state.msg = ""; render(); syncDepositHistoryFromServer(); };
  window.yd245CloseDeposit = function () { stopTimer(); state.open = false; state.step = 1; state.msg = ""; render(); };
  window.yd245BackDepositStep1 = function () { stopTimer(); state.step = 1; state.msg = ""; render(); };
  window.yd245ProceedDepositStep2 = function () {
    var inp = document.getElementById("yd245DepAmtInp");
    var amt = Number(inp ? inp.value : state.amount);
    if (!isFinite(amt) || amt < 5000 || amt > 1000000) return setMsg("5,000 ကျပ် မှ 1,000,000 ကျပ် အတွင်း ထည့်ပါ");
    state.amount = amt; state.step = 2; state.msg = ""; render(); startTimer();
  };
  window.yd245CopyDepPhone = function () { copyText((PAY_METHODS[state.method] || PAY_METHODS.KP).phone, "ဖုန်းနံပါတ် ကူးယူပြီးပါပြီ"); };
  window.yd245CopyDepAmt = function () { copyText(String(state.amount), "ပမာဏ ကူးယူပြီးပါပြီ"); };

  window.yd245ConfirmDepositStep2 = function () {
    var code = cleanDigits((document.getElementById("yd245TxDigitsInp") || {}).value || "");
    if (code.length !== 5) return setMsg("လုပ်ငန်းစဉ် ID နောက်ဆုံး ၅ လုံး ထည့်ပါ");

    var uid = getPlayerId();
    var bonus = calcBonus(state.amount);
    var rec = {
      id: "dep_" + Date.now(),
      userId: uid,
      method: state.method,
      methodLabel: PAY_METHODS[state.method].label,
      phone: PAY_METHODS[state.method].phone,
      amount: state.amount,
      bonus: bonus,
      totalAmount: state.amount + bonus,
      txCode: code,
      statusText: "စောင့်ဆိုင်းဆဲ",
      time: nowText()
    };
    saveRecord(rec);

    stopTimer();
    state.step = 1;
    state.msg = "ငွေသွင်းတောင်းဆိုချက် ပို့ပြီးပါပြီ (" + code + ")";
    render();

    var base = getServerBase();
    if (!base || typeof fetch !== "function") {
      setMsg("Server URL မသတ်မှတ်ရသေးပါ (စက်ထဲမှာသာ မှတ်ထားသည်)။");
      return;
    }

    fetch(base + "/api/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ eventType: "deposit_request", userId: uid, payload: rec, time: nowText() })
    })
      .then(function (r) {
        if (!r.ok) throw new Error("HTTP " + r.status);
        return r.json().catch(function () { return {}; });
      })
      .then(function () {
        startDepositStatusWatcher(uid, rec.id);
      })
      .catch(function (err) {
        setMsg("Server သို့ ပို့မရပါ (" + (err && err.message ? err.message : "network error") + ")။");
      });
  };

  function isDepositTrigger(el) {
    if (!el || !el.closest) return false;
    if (el.closest("#yd245DepOverlay")) return false;
    if (el.closest('[data-action="open-topup"], [data-action="open-deposit"], #openDepositBtn, .btn-deposit, .topup-btn')) return true;
    var btn = el.closest("button, a, [role='button'], .nav-task-container");
    if (!btn) return false;
    var txt = (btn.textContent || "").replace(/\s+/g, " ").trim();
    return txt === "ငွေသွင်း" || txt === "ငွေသွင်းရန်";
  }

  document.addEventListener("click", function (e) {
    if (!isDepositTrigger(e.target)) return;
    e.preventDefault(); e.stopPropagation();
    if (typeof e.stopImmediatePropagation === "function") e.stopImmediatePropagation();
    window.yd245OpenDeposit();
  }, true);
})();
