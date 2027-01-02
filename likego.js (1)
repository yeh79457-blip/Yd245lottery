(function () {
  "use strict";

  var BAL_KEY = "yd245_wallet_balance_v1";
  var HIST_KEY = "yd245_likego_history_v1";
  var BET_KEY = "yd245_likego_bets_v1";
  var ROUND_SEC = 30;
  var LOCK_SEC = 5;
  var STAKES = [100, 500, 1000, 5000, 10000, 70000, 100000];

  var applyingBal = false;
  var lastBalWriteAt = 0;

  var state = {
    period: makePeriod(),
    secLeft: ROUND_SEC,
    selectedType: "NUMBER",
    selectedPick: 8,
    stake: 5000,
    activeTab: "RESULTS",
    timerId: null,
    rounds: loadJson(HIST_KEY, seedRounds()),
    bets: loadJson(BET_KEY, [])
  };

  function pad2(n) { return n < 10 ? "0" + n : String(n); }
  function fmtK(n) {
    return "K" + Number(n || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  function makePeriod() {
    var d = new Date();
    var slot = Math.floor((d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds()) / ROUND_SEC) + 1;
    return d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate()) + String(slot).padStart(4, "0");
  }
  function loadJson(k, fallback) {
    try { var v = JSON.parse(localStorage.getItem(k) || "null"); return v || fallback; } catch (e) { return fallback; }
  }
  function saveJson(k, v) {
    try { localStorage.setItem(k, JSON.stringify(v.slice(0, 40))); } catch (e) {}
  }

  function getUid() {
    try {
      var s = JSON.parse(localStorage.getItem("yd245_active_session_v1") || "null");
      if (s && (s.uid || s.userId || s.id)) {
        return String(s.uid || s.userId || s.id).replace(/\D/g, "") || "17651668";
      }
    } catch (e) {}
    if (window.currentUserId) return String(window.currentUserId).trim();
    return "17651668";
  }

  function parseNum(v) {
    if (typeof v === "number") return isFinite(v) ? v : NaN;
    var c = String(v == null ? "" : v).replace(/[^0-9.-]/g, "");
    var n = Number(c);
    return isFinite(n) ? n : NaN;
  }

  function getBal() {
    if (Date.now() - lastBalWriteAt < 1500 && typeof window.currentUserBalance === "number" && !isNaN(window.currentUserBalance)) {
      return Math.max(0, Number(window.currentUserBalance));
    }
    var uid = getUid();
    try {
      var rawScoped = localStorage.getItem(BAL_KEY + "_" + uid);
      if (rawScoped !== null && rawScoped !== "") {
        var ns = parseNum(rawScoped);
        if (!isNaN(ns)) return Math.max(0, ns);
      }
      var raw = localStorage.getItem(BAL_KEY);
      if (raw !== null && raw !== "") {
        var n = parseNum(raw);
        if (!isNaN(n)) return Math.max(0, n);
      }
    } catch (e) {}
    if (typeof window.currentUserBalance === "number" && !isNaN(window.currentUserBalance)) {
      return Math.max(0, Number(window.currentUserBalance));
    }
    return 0;
  }

  function setBal(next) {
    if (applyingBal) return;
    applyingBal = true;
    try {
      var clean = Math.max(0, Number(next || 0));
      lastBalWriteAt = Date.now();
      window.currentUserBalance = clean;
      window.currentUserUnit = clean;

      var uid = getUid();
      try {
        localStorage.setItem(BAL_KEY, String(clean));
        localStorage.setItem(BAL_KEY + "_" + uid, String(clean));
      } catch (e) {}

      try {
        var sRaw = localStorage.getItem("yd245_active_session_v1");
        if (sRaw) {
          var s = JSON.parse(sRaw);
          if (s && typeof s === "object") {
            s.balance = clean;
            localStorage.setItem("yd245_active_session_v1", JSON.stringify(s));
          }
        }
      } catch (e) {}

      var fmt = fmtK(clean);
      ["userUnit", "displayCoins", "userCoins", "meModalCoins", "yd245LgBal"].forEach(function (id) {
        var el = document.getElementById(id);
        if (el) el.textContent = fmt;
      });
      document.querySelectorAll("div, span, button, p").forEach(function (el) {
        if (el.children.length === 0 && /လက်ကျန်ငွေ\s*:/i.test((el.textContent || "").trim())) {
          el.textContent = "လက်ကျန်ငွေ: " + fmt;
        }
      });

      try {
        window.dispatchEvent(new CustomEvent("yd245:balance-updated", {
          detail: { balance: clean, userId: uid, source: "likego" }
        }));
      } catch (e) {}
    } finally {
      setTimeout(function () { applyingBal = false; }, 100);
    }
  }

  window.addEventListener("yd245:balance-updated", function (ev) {
    if (applyingBal) return;
    if (Date.now() - lastBalWriteAt < 1500) return;
    var d = ev && ev.detail ? ev.detail : {};
    if (d.source === "likego") return;
    var n = parseNum(d.balance);
    if (!isNaN(n)) {
      var clean = Math.max(0, n);
      window.currentUserBalance = clean;
      window.currentUserUnit = clean;
      var el = document.getElementById("yd245LgBal");
      if (el) el.textContent = fmtK(clean);
    }
  });

  function drawNumber() { return Math.floor(Math.random() * 10); }
  function colorOf(n) {
    if (n === 0) return "RED/VIOLET";
    if (n === 5) return "GREEN/VIOLET";
    return n % 2 === 0 ? "RED" : "GREEN";
  }
  function sizeOf(n) { return n >= 5 ? "BIG" : "SMALL"; }
  function seedRounds() {
    var arr = [];
    for (var i = 0; i < 6; i++) {
      var num = drawNumber();
      arr.push({ period: "SEED-" + (106 - i), num: num, color: colorOf(num), size: sizeOf(num) });
    }
    return arr;
  }
  function calcPayout(bet, drawNum) {
    var c = colorOf(drawNum);
    var s = sizeOf(drawNum);
    if (bet.type === "NUMBER" && Number(bet.pick) === drawNum) {
      return bet.stake + bet.stake * 5;
    }
    if (bet.type === "SIZE" && bet.pick === s) return bet.stake * 1.95;
    if (bet.type === "COLOR") {
      if (bet.pick === "VIOLET" && (drawNum === 0 || drawNum === 5)) return bet.stake * 4.5;
      if (c.indexOf(bet.pick) !== -1) return bet.stake * (drawNum === 0 || drawNum === 5 ? 1.5 : 1.95);
    }
    return 0;
  }

  function syncLockUi() {
    var locked = state.secLeft <= LOCK_SEC;
    var overlay = document.getElementById("yd245LgLockOverlay");
    var countEl = document.getElementById("yd245LgLockCount");
    var betBtn = document.getElementById("yd245LgBetBtn");
    if (overlay) overlay.style.display = locked ? "flex" : "none";
    if (countEl) countEl.textContent = state.secLeft + "s";
    if (betBtn) {
      betBtn.disabled = locked;
      betBtn.style.opacity = locked ? "0.45" : "1";
      betBtn.style.cursor = locked ? "not-allowed" : "pointer";
      betBtn.textContent = locked ? ("ပိတ်ထားသည် (" + state.secLeft + "s)") : "ထိုးမည်";
    }
  }

  function ensureUi() {
    if (document.getElementById("yd245LikeGoModal")) return;
    var wrap = document.createElement("div");
    wrap.id = "yd245LikeGoModal";
    wrap.style.cssText = "display:none;position:fixed;inset:0;z-index:2147483647;background:#0f172a;color:#f8fafc;overflow-y:auto;padding:14px 14px 44px;font-family:sans-serif;box-sizing:border-box;";
    wrap.innerHTML =
      '<div style="display:flex;justify-content:space-between;align-items:center;background:#1e293b;padding:12px 14px;border-radius:14px;">' +
      '  <strong style="font-size:16px;">Like Go Lottery</strong>' +
      '  <button type="button" onclick="window.closeLikeGoGame()" style="background:#ef4444;color:#fff;border:none;border-radius:10px;padding:6px 12px;font-weight:900;cursor:pointer;">ပိတ်မည်</button>' +
      '</div>' +
      '<div style="margin-top:12px;background:linear-gradient(135deg,#0284c7,#2563eb);padding:14px;border-radius:16px;display:flex;justify-content:space-between;align-items:center;">' +
      '  <div><div style="font-size:12px;opacity:.9;">လက်ကျန်ငွေ</div><div id="yd245LgBal" style="font-size:22px;font-weight:900;">K0.00</div></div>' +
      '  <div style="text-align:right;"><div id="yd245LgPeriod" style="font-size:12px;opacity:.9;"></div><div id="yd245LgTimer" style="font-size:24px;font-weight:900;color:#fde047;">00:30</div></div>' +
      '</div>' +
      '<div style="position:relative;margin-top:12px;background:#1e293b;padding:12px;border-radius:14px;overflow:hidden;">' +
      '  <div id="yd245LgLockOverlay" style="display:none;position:absolute;inset:0;z-index:20;background:rgba(2,6,23,.78);backdrop-filter:blur(2px);align-items:center;justify-content:center;flex-direction:column;gap:4px;">' +
      '    <div style="font-size:12px;color:#fde047;font-weight:800;">ထိုးကြေးပိတ်ချိန်</div>' +
      '    <div id="yd245LgLockCount" style="font-size:44px;font-weight:900;color:#fff;line-height:1;">5s</div>' +
      '  </div>' +
      '  <div style="font-size:13px;font-weight:800;margin-bottom:8px;">အရောင် / အရွယ်အစား ရွေးပါ</div>' +
      '  <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;">' +
      '    <button type="button" onclick="window.lgPick(\'COLOR\',\'GREEN\')" style="background:#16a34a;color:#fff;border:none;border-radius:10px;padding:10px;font-weight:900;">GREEN</button>' +
      '    <button type="button" onclick="window.lgPick(\'COLOR\',\'VIOLET\')" style="background:#9333ea;color:#fff;border:none;border-radius:10px;padding:10px;font-weight:900;">VIOLET</button>' +
      '    <button type="button" onclick="window.lgPick(\'COLOR\',\'RED\')" style="background:#dc2626;color:#fff;border:none;border-radius:10px;padding:10px;font-weight:900;">RED</button>' +
      '  </div>' +
      '  <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px;">' +
      '    <button type="button" onclick="window.lgPick(\'SIZE\',\'BIG\')" style="background:#f59e0b;color:#0f172a;border:none;border-radius:10px;padding:10px;font-weight:900;">BIG (5-9)</button>' +
      '    <button type="button" onclick="window.lgPick(\'SIZE\',\'SMALL\')" style="background:#38bdf8;color:#0f172a;border:none;border-radius:10px;padding:10px;font-weight:900;">SMALL (0-4)</button>' +
      '  </div>' +
      '  <div id="yd245LgNums" style="display:grid;grid-template-columns:repeat(5,1fr);gap:6px;margin-top:10px;"></div>' +
      '</div>' +
      '<div style="margin-top:12px;background:#1e293b;padding:12px;border-radius:14px;">' +
      '  <div id="yd245LgStakes" style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px;"></div>' +
      '  <div id="yd245LgSelText" style="margin-top:10px;font-size:13px;color:#cbd5e1;"></div>' +
      '  <button id="yd245LgBetBtn" type="button" onclick="window.lgPlaceBet()" style="width:100%;margin-top:10px;background:#22c55e;color:#052e16;border:none;border-radius:12px;padding:12px;font-size:15px;font-weight:900;cursor:pointer;">ထိုးမည်</button>' +
      '</div>' +
      '<div style="margin-top:12px;background:#1e293b;padding:12px;border-radius:14px;">' +
      '  <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:10px;">' +
      '    <button id="yd245LgTabRes" type="button" onclick="window.lgTab(\'RESULTS\')" style="background:#2563eb;color:#fff;border:none;border-radius:10px;padding:9px;font-weight:900;cursor:pointer;">ရလဒ်မှတ်တမ်း</button>' +
      '    <button id="yd245LgTabMy" type="button" onclick="window.lgTab(\'MINE\')" style="background:#334155;color:#fff;border:none;border-radius:10px;padding:9px;font-weight:900;cursor:pointer;">မိမိမှတ်တမ်း</button>' +
      '  </div>' +
      '  <div id="yd245LgTabBody" style="font-size:12px;line-height:1.7;"></div>' +
      '</div>' +
      '<div id="yd245LgResultPopup" style="display:none;position:fixed;inset:0;z-index:2147483647;background:rgba(2,6,23,.78);align-items:center;justify-content:center;padding:16px;box-sizing:border-box;">' +
      '  <div id="yd245LgPopupCard" style="width:100%;max-width:360px;background:#1e293b;border-radius:18px;padding:18px;border:2px solid #38bdf8;box-shadow:0 16px 40px rgba(0,0,0,.5);">' +
      '    <div id="yd245LgPopTitle" style="font-size:20px;font-weight:900;text-align:center;"></div>' +
      '    <div id="yd245LgPopDetails" style="margin-top:12px;font-size:13px;line-height:1.8;color:#e2e8f0;"></div>' +
      '    <button type="button" onclick="window.closeLgPopup()" style="width:100%;margin-top:14px;background:#0ea5e9;color:#fff;border:none;border-radius:12px;padding:11px;font-weight:900;cursor:pointer;">အိုကေ</button>' +
      '  </div>' +
      '</div>';
    document.body.appendChild(wrap);

    var numBox = document.getElementById("yd245LgNums");
    for (var n = 0; n < 10; n++) {
      numBox.innerHTML += '<button type="button" onclick="window.lgPick(\'NUMBER\',' + n + ')" style="background:#0f172a;color:#fff;border:1px solid #475569;border-radius:8px;padding:8px;font-weight:900;">' + n + '</button>';
    }

    var stakeBox = document.getElementById("yd245LgStakes");
    stakeBox.innerHTML = STAKES.map(function (v) {
      return '<button type="button" onclick="window.lgStake(' + v + ')" style="background:#334155;color:#fff;border:none;border-radius:8px;padding:8px 4px;font-size:12px;font-weight:800;cursor:pointer;">K ' + v.toLocaleString("en-US") + '</button>';
    }).join("");
  }

  function showRoundPopup(rec, roundBets, wonTotal) {
    var pop = document.getElementById("yd245LgResultPopup");
    var card = document.getElementById("yd245LgPopupCard");
    var title = document.getElementById("yd245LgPopTitle");
    var details = document.getElementById("yd245LgPopDetails");
    if (!pop || !roundBets.length) return;

    var stakeSum = roundBets.reduce(function (s, b) { return s + Number(b.stake || 0); }, 0);
    var isWin = wonTotal > 0;
    var net = wonTotal - stakeSum;

    card.style.borderColor = isWin ? "#22c55e" : "#ef4444";
    title.style.color = isWin ? "#4ade80" : "#f87171";
    title.textContent = isWin ? "🎉 နိုင်ပါပြီ!" : "😢 ရှုံးနိမ့်ပါသည်";

    var rows = roundBets.map(function (b) {
      return "<li>" + b.type + " → <strong>" + b.pick + "</strong> | လောင်းကြေး " + fmtK(b.stake) + " | ရလဒ် " + (b.payout > 0 ? "+" + fmtK(b.payout) : "K0.00") + "</li>";
    }).join("");

    details.innerHTML =
      "<div><strong>Period:</strong> #" + rec.period + "</div>" +
      "<div><strong>ထွက်ရလဒ်:</strong> " + rec.num + " (" + rec.color + " / " + rec.size + ")</div>" +
      "<div><strong>စုစုပေါင်း လောင်းကြေး:</strong> " + fmtK(stakeSum) + "</div>" +
      "<div><strong>ရရှိငွေ (Payout):</strong> " + fmtK(wonTotal) + "</div>" +
      "<div><strong>အသားတင် (Net):</strong> " + (net >= 0 ? "+" : "-") + fmtK(Math.abs(net)) + "</div>" +
      "<div><strong>လက်ကျန်ငွေအသစ်:</strong> " + fmtK(getBal()) + "</div>" +
      "<ul style='padding-left:18px;margin:8px 0 0;'>" + rows + "</ul>";

    pop.style.display = "flex";
  }

  function settleRound() {
    var drawNum = drawNumber();
    var rec = { period: state.period, num: drawNum, color: colorOf(drawNum), size: sizeOf(drawNum) };
    state.rounds.unshift(rec);
    saveJson(HIST_KEY, state.rounds);

    var wonTotal = 0;
    var roundBets = [];
    state.bets.forEach(function (b) {
      if (b.period === state.period && !b.settled) {
        b.settled = true;
        b.drawNum = drawNum;
        b.payout = calcPayout(b, drawNum);
        wonTotal += b.payout;
        roundBets.push(b);
      }
    });
    saveJson(BET_KEY, state.bets);
    if (wonTotal > 0) setBal(getBal() + wonTotal);

    var finishedPeriod = state.period;
    state.period = makePeriod();
    state.secLeft = ROUND_SEC;
    render();
    if (roundBets.length) showRoundPopup(Object.assign({}, rec, { period: finishedPeriod }), roundBets, wonTotal);
  }

  function renderTabBody() {
    var body = document.getElementById("yd245LgTabBody");
    var rTab = document.getElementById("yd245LgTabRes");
    var mTab = document.getElementById("yd245LgTabMy");
    if (!body || !rTab || !mTab) return;

    if (state.activeTab === "MINE") {
      rTab.style.background = "#334155";
      mTab.style.background = "#2563eb";
      if (!state.bets.length) {
        body.innerHTML = '<div style="color:#94a3b8;text-align:center;padding:8px;">ထိုးထားသော မှတ်တမ်း မရှိသေးပါ။</div>';
        return;
      }
      body.innerHTML = state.bets.slice(0, 12).map(function (b) {
        var st = !b.settled ? '<span style="color:#facc15;">စောင့်ဆိုင်းဆဲ</span>'
          : (b.payout > 0 ? '<span style="color:#4ade80;">နိုင် +' + fmtK(b.payout) + '</span>' : '<span style="color:#f87171;">ရှုံး</span>');
        return "<div style='border-bottom:1px solid #334155;padding:6px 0;'>#" + b.period + " — <strong>" + b.type + " " + b.pick + "</strong> (" + fmtK(b.stake) + ") → " + st + "</div>";
      }).join("");
    } else {
      rTab.style.background = "#2563eb";
      mTab.style.background = "#334155";
      body.innerHTML = state.rounds.slice(0, 10).map(function (r) {
        return "<div>#" + r.period + " — <strong>" + r.num + "</strong> (" + r.color + " / " + r.size + ")</div>";
      }).join("");
    }
  }

  function render() {
    ensureUi();
    var balNow = getBal();
    window.currentUserBalance = balNow;
    window.currentUserUnit = balNow;
    var el = document.getElementById("yd245LgBal");
    if (el) el.textContent = fmtK(balNow);

    document.getElementById("yd245LgPeriod").textContent = "Period: " + state.period;
    document.getElementById("yd245LgTimer").textContent = "00:" + pad2(state.secLeft);
    document.getElementById("yd245LgSelText").textContent =
      "ရွေးချယ်မှု: " + state.selectedType + " → " + state.selectedPick + " | ပမာဏ: K" + state.stake.toLocaleString("en-US");
    syncLockUi();
    renderTabBody();
  }

  function startLoop() {
    if (state.timerId) return;
    state.timerId = setInterval(function () {
      state.secLeft -= 1;
      if (state.secLeft <= 0) settleRound();
      else {
        var t = document.getElementById("yd245LgTimer");
        if (t) t.textContent = "00:" + pad2(state.secLeft);
        syncLockUi();
      }
    }, 1000);
  }

  window.openLikeGoGame = function () {
    ensureUi();
    var modal = document.getElementById("yd245LikeGoModal");
    modal.style.setProperty("display", "block", "important");
    modal.style.setProperty("z-index", "2147483647", "important");
    render();
    startLoop();
  };
  window.closeLikeGoGame = function () {
    var el = document.getElementById("yd245LikeGoModal");
    if (el) el.style.display = "none";
  };
  window.closeLgPopup = function () {
    var pop = document.getElementById("yd245LgResultPopup");
    if (pop) pop.style.display = "none";
  };
  window.lgPick = function (type, pick) { state.selectedType = type; state.selectedPick = pick; render(); };
  window.lgStake = function (v) { state.stake = Number(v || 100); render(); };
  window.lgTab = function (tab) { state.activeTab = tab === "MINE" ? "MINE" : "RESULTS"; renderTabBody(); };
  window.lgPlaceBet = function () {
    if (state.secLeft <= LOCK_SEC) return alert("နောက်ဆုံး 5s အတွင်း ထိုးကြေးပိတ်ထားပါသည်။");
    var bal = getBal();
    if (bal < state.stake) return alert("လက်ကျန်ငွေ မလုံလောက်ပါ။");
    setBal(bal - state.stake);
    state.bets.unshift({
      period: state.period,
      type: state.selectedType,
      pick: state.selectedPick,
      stake: state.stake,
      settled: false,
      payout: 0
    });
    saveJson(BET_KEY, state.bets);
    renderTabBody();
    alert("ထိုးပြီးပါပြီ။ Round ပြီးရင် ရလဒ်တွက်ပေးပါမည်။");
  };

  if (!window.__YD245_LOTTERY_ROUTER__) {
    function isLikeGoTarget(target) {
      if (!target || (target.closest && target.closest("#yd245LikeGoModal"))) return false;
      var el = target.closest ? target.closest("button, a, div, span, [role='button']") : target;
      for (var i = 0; i < 3 && el; i++) {
        var attr = (el.getAttribute && (el.getAttribute("data-game") || el.getAttribute("onclick") || "")) || "";
        var txt = (el.textContent || "").replace(/\s+/g, " ").trim();
        if (txt.length > 0 && txt.length <= 45 && (/^like\s*go\s*lottery$/i.test(txt) || /likego/i.test(attr))) return true;
        el = el.parentElement;
      }
      return false;
    }

    var lastOpenAt = 0;
    function onLikeGoTrigger(ev) {
      if (window.__YD245_LOTTERY_ROUTER__ || !isLikeGoTarget(ev.target)) return;
      ev.preventDefault();
      ev.stopPropagation();
      if (typeof ev.stopImmediatePropagation === "function") ev.stopImmediatePropagation();
      var now = Date.now();
      if (now - lastOpenAt < 250) return;
      lastOpenAt = now;
      window.openLikeGoGame();
    }

    document.addEventListener("pointerup", onLikeGoTrigger, true);
    document.addEventListener("click", onLikeGoTrigger, true);
  }
})();
