(function () {
  "use strict";

  var LABEL_TEXT = "wingo";
  var IMAGE_SRC = "win.png";
  var SERVER_ORIGIN =
    window.location.origin && window.location.origin.startsWith("http")
      ? window.location.origin
      : "https://YOUR_RAILWAY_DOMAIN";

  var BAL_KEYS = [
    "yd245_wallet_balance_v1",
    "yd245_balance",
    "yd245_lottery_balance_v1",
    "walletBalance",
    "userBalance",
    "playerBalance",
    "accountBalance",
    "balance"
  ];

  var lockedCard = null;
  var originalImgSrc = "";
  var imageAppliedDone = false;
  var labelAppliedDone = false;
  var clickBoundCard = null;
  var pollTimer = null;
  var localClockTimer = null;
  var wsInstance = null;
  var wsReconnectTimer = null;
  var syncPollTimer = null;
  var applyingBalance = false;
  var lastLocalBetAt = 0;
  var toastTimer = null;

  var audioCtx = null;
  var lastBeepKey = "";

  var START_PERIOD = BigInt("202512142030509000");

  function showCenterToast(message) {
    var el = document.getElementById("winJsCenterToast");
    if (!el) {
      el = document.createElement("div");
      el.id = "winJsCenterToast";
      el.style.cssText = [
        "position:fixed",
        "left:50%",
        "top:50%",
        "transform:translate(-50%,-50%)",
        "z-index:2147483647",
        "background:rgba(15,23,42,0.92)",
        "color:#fde047",
        "border:1.5px solid #facc15",
        "border-radius:12px",
        "padding:11px 18px",
        "font-size:14px",
        "font-weight:900",
        "box-shadow:0 10px 28px rgba(0,0,0,0.55)",
        "pointer-events:none",
        "opacity:0",
        "transition:opacity 0.18s ease",
        "white-space:nowrap"
      ].join(";");
      document.body.appendChild(el);
    }
    el.textContent = message || "လောင်းကြေးထိုးလိုက်ပါပြီ";
    el.style.opacity = "1";
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.style.opacity = "0";
    }, 1300);
  }

  function clearLobbyOverlays() {
    var nodes = document.querySelectorAll("div, section");
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      if (
        !el ||
        el.id === "winJsRedScreen" ||
        el.id === "winJsBetSheet" ||
        el.id === "winJsResultModal" ||
        el.id === "winJsCenterToast"
      ) {
        continue;
      }
      var cs = window.getComputedStyle(el);
      var isFixedOverlay = cs.position === "fixed" && parseInt(cs.zIndex || "0", 10) >= 50;
      var txt = el.textContent || "";
      if (
        isFixedOverlay &&
        (txt.indexOf("ဂိမ်းထဲဝင်ခြင်တာ") !== -1 ||
          (txt.indexOf("အတည်ပြုသည်") !== -1 && txt.indexOf("wingo") !== -1))
      ) {
        el.style.setProperty("display", "none", "important");
        el.style.setProperty("pointer-events", "none", "important");
      }
    }
  }

  function parseNumSafe(val) {
    if (typeof val === "number") return isFinite(val) ? val : NaN;
    var cleaned = String(val == null ? "" : val).replace(/[^0-9.-]/g, "");
    if (!cleaned || cleaned === "-" || cleaned === ".") return NaN;
    var n = Number(cleaned);
    return isFinite(n) ? n : NaN;
  }

  function getActiveUserId() {
    try {
      var s = JSON.parse(localStorage.getItem("yd245_active_session_v1") || "null");
      if (s && (s.uid || s.userId || s.id)) {
        return String(s.uid || s.userId || s.id).replace(/\D/g, "") || "17651668";
      }
    } catch (e) {}
    if (window.currentUserId) return String(window.currentUserId).trim();
    if (window.userId) return String(window.userId).trim();
    return "17651668";
  }

  function readLobbyBalance() {
    if (typeof window.currentUserBalance === "number" && !isNaN(window.currentUserBalance)) {
      return Math.max(0, Number(window.currentUserBalance));
    }
    if (typeof window.currentUserUnit === "number" && !isNaN(window.currentUserUnit)) {
      return Math.max(0, Number(window.currentUserUnit));
    }
    var uid = getActiveUserId();
    for (var i = 0; i < BAL_KEYS.length; i++) {
      try {
        var rawScoped = localStorage.getItem(BAL_KEYS[i] + "_" + uid);
        if (rawScoped !== null && rawScoped !== "") {
          var nScoped = parseNumSafe(rawScoped);
          if (!isNaN(nScoped)) return Math.max(0, nScoped);
        }
        var raw = localStorage.getItem(BAL_KEYS[i]);
        if (raw !== null && raw !== "") {
          var n = parseNumSafe(raw);
          if (!isNaN(n)) return Math.max(0, n);
        }
      } catch (e) {}
    }
    var el = document.getElementById("userUnit") || document.getElementById("wingoBalance");
    if (el && el.textContent) {
      var nEl = parseNumSafe(el.textContent);
      if (!isNaN(nEl)) return Math.max(0, nEl);
    }
    return 116049.0;
  }

  function syncBalanceToLobby(nextVal) {
    if (applyingBalance) return;
    applyingBalance = true;
    try {
      var next = Math.max(0, Number(nextVal) || 0);
      state.balance = next;
      window.currentUserBalance = next;
      window.currentUserUnit = next;
      lastLocalBetAt = Date.now();

      var uid = getActiveUserId();
      for (var i = 0; i < BAL_KEYS.length; i++) {
        try {
          localStorage.setItem(BAL_KEYS[i], String(next));
          localStorage.setItem(BAL_KEYS[i] + "_" + uid, String(next));
        } catch (e) {}
      }

      try {
        var sRaw = localStorage.getItem("yd245_active_session_v1");
        if (sRaw) {
          var s = JSON.parse(sRaw);
          if (s && typeof s === "object") {
            s.balance = next;
            localStorage.setItem("yd245_active_session_v1", JSON.stringify(s));
          }
        }
      } catch (e) {}

      var fmt = formatMoney(next);
      ["userUnit", "wingoBalance", "likegoBalance", "meModalUnit", "yd245AccBalText"].forEach(function (id) {
        var el = document.getElementById(id);
        if (el) el.textContent = fmt;
      });

      try {
        window.dispatchEvent(new CustomEvent("yd245:balance-updated", {
          detail: { balance: next, userId: uid, source: "wingo" }
        }));
      } catch (e) {}
    } finally {
      setTimeout(function () {
        applyingBalance = false;
      }, 100);
    }
  }

  function recordWinGoBetTurnover(amount) {
    var amt = Math.max(0, Number(amount) || 0);
    if (!amt) return;
    var uid = getActiveUserId();
    if (typeof window.yd245RecordBet === "function") {
      try { window.yd245RecordBet(amt, uid); } catch (e) {}
    }
    try {
      window.dispatchEvent(new CustomEvent("yd245:bet-placed", {
        detail: { amount: amt, bet: amt, userId: uid, uid: uid, game: "wingo" }
      }));
    } catch (e) {}
  }

  function unlockAudioContext() {
    try {
      var AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return null;
      if (!audioCtx) {
        audioCtx = new AudioContextClass();
      }
      if (audioCtx.state === "suspended") {
        audioCtx.resume().catch(function () {});
      }
      return audioCtx;
    } catch (e) {
      return null;
    }
  }

  function playFiveSecBeep(secLeft) {
    var ctx = unlockAudioContext();
    if (!ctx) return;

    try {
      var now = ctx.currentTime;
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();

      osc.type = "triangle";
      var baseFreq = secLeft === 1 ? 1040 : 880;
      osc.frequency.setValueAtTime(baseFreq, now);
      osc.frequency.exponentialRampToValueAtTime(520, now + 0.085);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.32, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + 0.1);
    } catch (e) {}
  }

  function getDeterministicNumber(sec, roundIndex) {
    var x = Number((BigInt(sec) * BigInt(1000003) + BigInt(roundIndex) * BigInt(2654435761)) & BigInt("0xFFFFFFFF"));
    x = Math.imul(x ^ (x >>> 15), 2246822507);
    x = Math.imul(x ^ (x >>> 13), 3266489909);
    x = (x ^ (x >>> 16)) >>> 0;
    return x % 10;
  }

  function getClockStateForMode(sec) {
    var modeSec = Number(sec) || 30;
    var nowEpochSec = Math.floor(Date.now() / 1000);
    var elapsedInCycle = nowEpochSec % modeSec;
    var remaining = modeSec - elapsedInCycle;
    if (remaining <= 0) remaining = modeSec;

    var roundIndex = Math.floor(nowEpochSec / modeSec);
    var periodStr = (START_PERIOD + BigInt(roundIndex)).toString();

    return {
      roundIndex: roundIndex,
      remaining: remaining,
      period: periodStr
    };
  }

  function buildSyncedHistoryForMode(sec, currentRoundIndex, count) {
    var hist = [];
    var balls = [];
    var total = count || 60;

    for (var i = 1; i <= total; i++) {
      var rIdx = currentRoundIndex - i;
      var pStr = (START_PERIOD + BigInt(rIdx)).toString();
      var num = getDeterministicNumber(sec, rIdx);
      var info = getNumberInfo(num);

      if (i <= 10) balls.push(num);
      hist.push({
        period: pStr,
        modeSec: sec,
        num: info.num,
        size: info.size,
        color: info.color,
        badgeClass: info.badgeClass,
        dotsHtml: info.dotsHtml
      });
    }

    return { history: hist, recentBalls: balls };
  }

  function makeInitialModes() {
    var modes = {};
    [30, 60, 180, 300].forEach(function (sec) {
      var clock = getClockStateForMode(sec);
      var built = buildSyncedHistoryForMode(sec, clock.roundIndex, 60);
      modes[sec] = {
        roundIndex: clock.roundIndex,
        remaining: clock.remaining,
        period: clock.period,
        recentBalls: built.recentBalls,
        history: built.history
      };
    });
    return modes;
  }

  var state = {
    balance: readLobbyBalance(),
    modeSec: 30,
    modes: makeInitialModes(),
    historyTab: "all",
    page: 1,
    perPage: 10,
    bets: [],
    pendingBet: { category: "Size", selection: "အကြီး", baseAmt: 10, qty: 1, mult: 1 },
    serverSynced: false
  };

  function getActiveModeObj() {
    return state.modes[state.modeSec] || state.modes[30];
  }

  function getModeLabel(secKey) {
    if (secKey === 30) return "30s Win Go";
    if (secKey === 60) return "1Min Win Go";
    if (secKey === 180) return "3Min Win Go";
    if (secKey === 300) return "5Min Win Go";
    return secKey + "s Win Go";
  }

  function getTotalBetAmount() {
    var base = Number(state.pendingBet.baseAmt) || 10;
    var qty = Math.max(1, Number(state.pendingBet.qty) || 1);
    var mult = Math.max(1, Number(state.pendingBet.mult) || 1);
    return base * qty * mult;
  }

  function formatMoney(val) {
    var num = Number(val) || 0;
    return "K" + num.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function getNumberInfo(n) {
    var num = Number(n);
    var size = num >= 5 ? "အကြီး" : "သေး";
    var color = "အနီရောင်";
    var badgeClass = "red";
    var dotsHtml = '<span class="wjs-dot red"></span>';

    if (num === 0) {
      color = "အနီရောင်/ခရမ်းရောင်";
      badgeClass = "red-violet";
      dotsHtml = '<span class="wjs-dot red"></span><span class="wjs-dot violet"></span>';
    } else if (num === 5) {
      color = "အစိမ်းရောင်/ခရမ်းရောင်";
      badgeClass = "green-violet";
      dotsHtml = '<span class="wjs-dot green"></span><span class="wjs-dot violet"></span>';
    } else if (num % 2 === 1) {
      color = "အစိမ်းရောင်";
      badgeClass = "green";
      dotsHtml = '<span class="wjs-dot green"></span>';
    } else {
      color = "အနီရောင်";
      badgeClass = "red";
      dotsHtml = '<span class="wjs-dot red"></span>';
    }
    return { num: num, size: size, color: color, badgeClass: badgeClass, dotsHtml: dotsHtml };
  }

  function isBetWinning(bet, resultInfo) {
    if (bet.category === "Size") return bet.selection === resultInfo.size;
    if (bet.category === "Number") return String(bet.selection) === String(resultInfo.num);
    if (bet.category === "Color") {
      if (bet.selection === "အစိမ်းရောင်") {
        return resultInfo.num === 1 || resultInfo.num === 3 || resultInfo.num === 7 || resultInfo.num === 9 || resultInfo.num === 5;
      }
      if (bet.selection === "အနီရောင်") {
        return resultInfo.num === 2 || resultInfo.num === 4 || resultInfo.num === 6 || resultInfo.num === 8 || resultInfo.num === 0;
      }
      if (bet.selection === "ခရမ်းရောင်") {
        return resultInfo.num === 0 || resultInfo.num === 5;
      }
    }
    return false;
  }

  function getPayoutMultiplier(category) {
    return category === "Number" ? 9 : 2;
  }

  function settleBetsForRound(secKey, finishedPeriodStr, resInfo, showPopup) {
    var totalStake = 0;
    var totalNetPayout = 0;
    var grouped = {};
    var matchedAny = false;

    for (var i = 0; i < state.bets.length; i++) {
      var b = state.bets[i];
      if (!b.settled && String(b.period) === String(finishedPeriodStr) && Number(b.modeSec) === Number(secKey)) {
        matchedAny = true;
        b.settled = true;
        var wonSingle = isBetWinning(b, resInfo);
        b.outcome = wonSingle ? "အနိုင်" : "အရှုံး";

        var key = b.category + "|" + b.selection;
        if (!grouped[key]) {
          grouped[key] = { category: b.category, selection: b.selection, amount: 0 };
        }
        grouped[key].amount += b.amount;
        totalStake += b.amount;
      }
    }

    if (!matchedAny) return;

    Object.keys(grouped).forEach(function (k) {
      var g = grouped[k];
      if (isBetWinning(g, resInfo)) {
        var mult = getPayoutMultiplier(g.category);
        var winProfitGross = g.amount * (mult - 1);
        var commission = winProfitGross * 0.05; // 5% ကော်မရှင် (UI မှာ မပြ)
        var netProfit = winProfitGross - commission;
        totalNetPayout += g.amount + netProfit;
      }
    });

    if (totalNetPayout > 0) {
      syncBalanceToLobby(state.balance + totalNetPayout);
    }

    if (showPopup && Number(secKey) === Number(state.modeSec)) {
      showRoundResultPopup({
        won: totalNetPayout > 0,
        period: finishedPeriodStr,
        modeSec: Number(secKey),
        resInfo: resInfo,
        totalStake: totalStake,
        payout: totalNetPayout
      });
    }
  }

  function stepLocalModeTick(sec) {
    var mObj = state.modes[sec];
    if (!mObj) return;

    var clock = getClockStateForMode(sec);
    var prevRoundIdx = typeof mObj.roundIndex === "number" ? mObj.roundIndex : clock.roundIndex;

    if (prevRoundIdx < clock.roundIndex) {
      var missed = Math.min(clock.roundIndex - prevRoundIdx, 60);
      var startIdx = clock.roundIndex - missed;
      for (var r = startIdx; r < clock.roundIndex; r++) {
        var fPeriod = (START_PERIOD + BigInt(r)).toString();
        var drawnNum = getDeterministicNumber(sec, r);
        var resInfo = getNumberInfo(drawnNum);
        settleBetsForRound(sec, fPeriod, resInfo, r === clock.roundIndex - 1);
      }

      if (!state.serverSynced) {
        var built = buildSyncedHistoryForMode(sec, clock.roundIndex, 60);
        mObj.recentBalls = built.recentBalls;
        mObj.history = built.history;
      }
    }

    mObj.roundIndex = clock.roundIndex;
    mObj.period = clock.period;
    mObj.remaining = clock.remaining;
  }

  function refreshAllModesNow() {
    [30, 60, 180, 300].forEach(function (sec) {
      stepLocalModeTick(sec);
    });
  }

  function startLocalClockFallback() {
    refreshAllModesNow();
    if (localClockTimer) return;
    localClockTimer = setInterval(function () {
      refreshAllModesNow();
      var screen = document.getElementById("winJsRedScreen");
      if (screen && screen.style.display === "flex") {
        renderWinGoUI();
      } else {
        updateTimerOnly();
      }
    }, 1000);
  }

  function applyServerSnapshot(snapshotData) {
    if (!snapshotData || !snapshotData.modes) return;
    state.serverSynced = true;

    [30, 60, 180, 300].forEach(function (sec) {
      var incoming = snapshotData.modes[sec] || snapshotData.modes[String(sec)];
      if (!incoming) return;

      var clock = getClockStateForMode(sec);
      var remVal = incoming.remaining !== undefined ? incoming.remaining : incoming.remain;
      var parsedRem = Number(remVal);

      state.modes[sec] = {
        roundIndex: clock.roundIndex,
        remaining: !isNaN(parsedRem) && parsedRem > 0 ? parsedRem : clock.remaining,
        period: String(incoming.period || clock.period),
        recentBalls: Array.isArray(incoming.recentBalls) && incoming.recentBalls.length ? incoming.recentBalls.slice() : state.modes[sec].recentBalls,
        history: Array.isArray(incoming.history) && incoming.history.length ? incoming.history.slice() : state.modes[sec].history
      };
    });

    var screen = document.getElementById("winJsRedScreen");
    if (screen && screen.style.display === "flex") {
      renderWinGoUI();
    } else {
      updateTimerOnly();
    }
  }

  function handleServerMessage(msg) {
    if (!msg || !msg.data) return;
    if (Array.isArray(msg.settledRounds) && msg.settledRounds.length > 0) {
      msg.settledRounds.forEach(function (sr) {
        settleBetsForRound(sr.modeSec, sr.period, sr.resInfo, true);
      });
    }
    applyServerSnapshot(msg.data);
  }

  function fetchServerStateOnce() {
    if (!SERVER_ORIGIN || SERVER_ORIGIN.indexOf("YOUR_RAILWAY_DOMAIN") !== -1) return;
    fetch(SERVER_ORIGIN + "/api/wingo/state", { cache: "no-store" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) {
        if (data && data.modes) applyServerSnapshot(data);
      })
      .catch(function () {});
  }

  function connectServerSync() {
    startLocalClockFallback();
    if (!SERVER_ORIGIN || SERVER_ORIGIN.indexOf("YOUR_RAILWAY_DOMAIN") !== -1) return;
    fetchServerStateOnce();

    if (!syncPollTimer) {
      syncPollTimer = setInterval(fetchServerStateOnce, 2000);
    }

    if (typeof WebSocket === "undefined") return;
    if (wsInstance && (wsInstance.readyState === WebSocket.OPEN || wsInstance.readyState === WebSocket.CONNECTING)) {
      return;
    }

    try {
      var wsUrl = SERVER_ORIGIN.replace(/^http:\/\//i, "ws://").replace(/^https:\/\//i, "wss://");
      wsInstance = new WebSocket(wsUrl);

      wsInstance.onmessage = function (ev) {
        try {
          handleServerMessage(JSON.parse(ev.data));
        } catch (e) {}
      };

      wsInstance.onclose = function () {
        wsInstance = null;
        if (!wsReconnectTimer) {
          wsReconnectTimer = setTimeout(function () {
            wsReconnectTimer = null;
            connectServerSync();
          }, 2500);
        }
      };

      wsInstance.onerror = function () {
        try { wsInstance.close(); } catch (e) {}
      };
    } catch (e) {}
  }

  function showRoundResultPopup(info) {
    var modal = document.getElementById("winJsResultModal");
    if (!modal) return;

    var box = document.getElementById("winJsResultBox");
    var titleEl = document.getElementById("winJsResultTitle");
    var mainAmtEl = document.getElementById("winJsResultMainAmount");
    var detailEl = document.getElementById("winJsResultDetail");
    var flowersEl = document.getElementById("winJsWinFlowers");
    var modeTxt = getModeLabel(info.modeSec);

    if (info.won) {
      box.style.background = "linear-gradient(180deg, #16a34a 0%, #14532d 100%)";
      box.style.borderColor = "#fde047";
      if (flowersEl) flowersEl.style.display = "block";
      titleEl.textContent = "အနိုင်ရရှိပါသည် (Win)";
      mainAmtEl.textContent = "+" + formatMoney(info.payout);
      mainAmtEl.style.color = "#fde047";
      detailEl.innerHTML =
        '<div style="font-size:13px;font-weight:900;margin-bottom:6px;letter-spacing:0.3px;">' +
        "နံပါတ် &nbsp;" + info.resInfo.num + "&nbsp;&nbsp; " + info.resInfo.size + "&nbsp;&nbsp; " + info.resInfo.color +
        "</div>" +
        '<div style="font-size:12px;color:#dcfce7;margin-bottom:4px;">ပွဲစဉ်အမှတ် &nbsp;<b>' + info.period + "</b></div>" +
        '<div style="font-size:12px;color:#fef08a;font-weight:900;">' + modeTxt + "</div>";
    } else {
      box.style.background = "linear-gradient(180deg, #64748b 0%, #334155 100%)";
      box.style.borderColor = "#cbd5e1";
      if (flowersEl) flowersEl.style.display = "none";
      titleEl.textContent = "Lose ရှုံးသည်";
      mainAmtEl.textContent = "-" + formatMoney(info.totalStake);
      mainAmtEl.style.color = "#e2e8f0";
      detailEl.innerHTML =
        '<div style="font-size:13px;font-weight:900;margin-bottom:6px;letter-spacing:0.3px;">' +
        "နံပါတ် &nbsp;" + info.resInfo.num + "&nbsp;&nbsp; " + info.resInfo.size + "&nbsp;&nbsp; " + info.resInfo.color +
        "</div>" +
        '<div style="font-size:12px;color:#e2e8f0;margin-bottom:4px;">ပွဲစဉ်အမှတ် &nbsp;<b>' + info.period + "</b></div>" +
        '<div style="font-size:12px;color:#cbd5e1;font-weight:900;">' + modeTxt + "</div>";
    }

    modal.style.display = "flex";
  }

  function triggerGameAction(fnNames, elementIds) {
    for (var i = 0; i < fnNames.length; i++) {
      var fn = window[fnNames[i]];
      if (typeof fn === "function") {
        try { fn(); return; } catch (e) {}
      }
    }
    for (var j = 0; j < elementIds.length; j++) {
      var el = document.getElementById(elementIds[j]);
      if (el) {
        el.style.setProperty("display", "flex", "important");
        el.style.setProperty("z-index", "2147483647", "important");
        return;
      }
    }
  }

  function updateTimerOnly() {
    refreshAllModesNow();
    var modeObj = getActiveModeObj();
    var cdEl = document.getElementById("winJsCountdown");
    var periodEl = document.getElementById("winJsPeriodNum");
    var lockEl = document.getElementById("winJsFiveSecLock");
    var bigNumEl = document.getElementById("winJsBigCountdownNum");
    var betWrap = document.getElementById("winJsBetWrap");
    var betSheet = document.getElementById("winJsBetSheet");
    var screenEl = document.getElementById("winJsRedScreen");

    var safeRemaining = Math.max(0, Number(modeObj.remaining) || 0);

    if (cdEl) {
      var mins = String(Math.floor(safeRemaining / 60)).padStart(2, "0");
      var secs = String(safeRemaining % 60).padStart(2, "0");
      cdEl.textContent = mins + " : " + secs;
    }
    if (periodEl) {
      periodEl.textContent = "ပွဲစဉ်အမှတ်- " + String(modeObj.period);
    }

    var isLocked = safeRemaining <= 5 && safeRemaining > 0;
    if (isLocked && screenEl && screenEl.style.display === "flex") {
      var beepKey = state.modeSec + "|" + String(modeObj.period) + "|" + safeRemaining;
      if (lastBeepKey !== beepKey) {
        lastBeepKey = beepKey;
        playFiveSecBeep(safeRemaining);
      }
    }

    if (lockEl && bigNumEl) {
      if (isLocked) {
        bigNumEl.textContent = String(safeRemaining);
        lockEl.style.display = "flex";
        if (betWrap) betWrap.classList.add("wjs-locked-state");
        if (betSheet) betSheet.style.display = "none";
      } else {
        lockEl.style.display = "none";
        if (betWrap) betWrap.classList.remove("wjs-locked-state");
      }
    }
  }

  function renderWinGoUI() {
    refreshAllModesNow();
    if (Date.now() - lastLocalBetAt >= 1500) {
      state.balance = readLobbyBalance();
    }
    var modeObj = getActiveModeObj();
    var balEl = document.getElementById("winJsBalance");
    if (balEl) balEl.textContent = formatMoney(state.balance);

    updateTimerOnly();

    var recentEl = document.getElementById("winJsRecentBalls");
    if (recentEl) {
      recentEl.innerHTML = "";
      var balls = modeObj.recentBalls || [];
      for (var i = 0; i < Math.min(6, balls.length); i++) {
        var bInfo = getNumberInfo(balls[i]);
        var span = document.createElement("span");
        span.className = "wjs-mini-ball " + bInfo.badgeClass;
        span.textContent = String(bInfo.num);
        recentEl.appendChild(span);
      }
    }

    var listEl = document.getElementById("winJsHistoryList");
    var headEl = document.getElementById("winJsHistHead");
    var pageEl = document.getElementById("winJsPageIndicator");
    if (!listEl) return;

    var isMyTab = state.historyTab === "my";
    if (headEl) {
      if (isMyTab) {
        headEl.innerHTML = '<span>ပွဲအမှတ်စဉ်</span><span>ရလဒ်</span>';
        headEl.style.gridTemplateColumns = "2fr 1fr";
      } else {
        headEl.innerHTML = '<span>ပွဲအမှတ်စဉ်</span><span>နံပါတ်</span><span>ကြီး:သေး</span><span>အရောင်</span>';
        headEl.style.gridTemplateColumns = "1.8fr 0.8fr 1fr 1fr";
      }
    }

    var sourceRows = [];
    if (!isMyTab) {
      var hist = modeObj.history || [];
      sourceRows = hist.map(function (h) {
        var nVal = h.num !== undefined ? h.num : h.number;
        var info = getNumberInfo(nVal);
        return {
          period: h.period,
          numText: String(info.num),
          numClass: h.badgeClass || info.badgeClass,
          sizeText: h.size || info.size,
          colorHtml: h.dotsHtml || info.dotsHtml
        };
      });
    } else {
      sourceRows = state.bets.slice().reverse().map(function (b) {
        var statusText = b.settled ? b.outcome : "စောင့်ဆိုင်း";
        var statusClass = b.outcome === "အနိုင်" ? "win" : (b.outcome === "အရှုံး" ? "lose" : "wait");
        return {
          period: b.period,
          numText: b.selection,
          sizeText: "K" + b.amount,
          colorHtml: '<span class="wjs-my-status ' + statusClass + '">' + statusText + "</span>"
        };
      });
    }

    var totalPages = Math.max(1, Math.ceil(sourceRows.length / state.perPage));
    if (state.page > totalPages) state.page = totalPages;
    var start = (state.page - 1) * state.perPage;
    var pageRows = sourceRows.slice(start, start + state.perPage);

    listEl.innerHTML = "";
    if (pageRows.length === 0) {
      var emptyDiv = document.createElement("div");
      emptyDiv.className = "wjs-empty";
      emptyDiv.textContent = "မှတ်တမ်း မရှိသေးပါ";
      listEl.appendChild(emptyDiv);
    } else {
      pageRows.forEach(function (r) {
        var row = document.createElement("div");
        if (isMyTab) {
          row.className = "wjs-h-row my-mode";
          row.innerHTML =
            '<span class="wjs-h-period">' + r.period + " (" + r.numText + " • " + r.sizeText + ")</span>" +
            '<span class="wjs-h-color">' + r.colorHtml + "</span>";
        } else {
          row.className = "wjs-h-row";
          row.innerHTML =
            '<span class="wjs-h-period">' + r.period + "</span>" +
            '<span class="wjs-h-num ' + r.numClass + '">' + r.numText + "</span>" +
            '<span class="wjs-h-size">' + r.sizeText + "</span>" +
            '<span class="wjs-h-color">' + r.colorHtml + "</span>";
        }
        listEl.appendChild(row);
      });
    }

    if (pageEl) {
      pageEl.textContent = state.page + "/" + totalPages;
    }
  }

  function openBetPanel(category, selection) {
    unlockAudioContext();
    refreshAllModesNow();
    if (Number(getActiveModeObj().remaining) <= 5) return;

    state.pendingBet.category = category;
    state.pendingBet.selection = selection;
    if (!state.pendingBet.baseAmt) state.pendingBet.baseAmt = 10;
    if (!state.pendingBet.qty || state.pendingBet.qty < 1) state.pendingBet.qty = 1;
    if (!state.pendingBet.mult || state.pendingBet.mult < 1) state.pendingBet.mult = 1;

    var panel = document.getElementById("winJsBetSheet");
    var selLabel = document.getElementById("winJsBetSelection");
    if (selLabel) {
      selLabel.textContent = "ရွေးချယ်ပါ။ " + selection;
    }
    syncBetSheetControls();
    if (panel) panel.style.display = "flex";
  }

  function syncBetSheetControls() {
    document.querySelectorAll(".wjs-amt-btn").forEach(function (btn) {
      var val = Number(btn.getAttribute("data-amt"));
      btn.classList.toggle("active", val === state.pendingBet.baseAmt);
    });

    document.querySelectorAll(".wjs-mult-btn, .wjs-bar-mult-btn").forEach(function (btn) {
      var mVal = Number(btn.getAttribute("data-mult"));
      btn.classList.toggle("active", mVal === state.pendingBet.mult);
    });

    var qtyValEl = document.getElementById("winJsQtyVal");
    if (qtyValEl) qtyValEl.textContent = String(state.pendingBet.qty);

    var totalAmt = getTotalBetAmount();
    var submitBtn = document.getElementById("winJsConfirmBetBtn");
    if (submitBtn) {
      submitBtn.textContent = "စုစုပေါင်းပမာဏ " + formatMoney(totalAmt);
    }
  }

  function confirmPlaceBet() {
    unlockAudioContext();
    refreshAllModesNow();
    var modeObj = getActiveModeObj();
    if (Number(modeObj.remaining) <= 5) {
      var panelLock = document.getElementById("winJsBetSheet");
      if (panelLock) panelLock.style.display = "none";
      return;
    }
    var agreeEl = document.getElementById("winJsAgreeCheck");
    if (agreeEl && !agreeEl.checked) {
      alert("စည်းမျဉ်းကို သဘောတူကြောင်း အမှန်ခြစ်ပါ။");
      return;
    }

    var amt = getTotalBetAmount();
    if (amt <= 0) return;

    var currentBal = readLobbyBalance();
    if (currentBal < amt) {
      alert("လက်ကျန်ငွေ မလုံလောက်ပါ။");
      return;
    }

    syncBalanceToLobby(currentBal - amt);
    recordWinGoBetTurnover(amt);

    state.bets.push({
      period: String(modeObj.period),
      modeSec: state.modeSec,
      category: state.pendingBet.category,
      selection: state.pendingBet.selection,
      amount: amt,
      settled: false,
      outcome: "စောင့်ဆိုင်း"
    });

    var panel = document.getElementById("winJsBetSheet");
    if (panel) panel.style.display = "none";

    showCenterToast("လောင်းကြေးထိုးလိုက်ပါပြီ");
    renderWinGoUI();
  }

  function ensureRedWinGoScreen() {
    if (document.getElementById("winJsRedScreen")) return;

    var styleTag = document.createElement("style");
    styleTag.id = "winJsRedScreenStyles";
    styleTag.textContent = [
      "html,body,.lobby-container{overflow-y:auto !important;height:auto !important;min-height:100vh !important;}",
      "#winJsRedScreen{position:fixed;inset:0;width:100vw;height:100vh;background:linear-gradient(180deg,#1e1435 0%,#120d26 55%,#0b081a 100%);z-index:2147483645;display:none;flex-direction:column;align-items:stretch;justify-content:flex-start;overflow-y:auto !important;-webkit-overflow-scrolling:touch;padding:10px 10px 140px 10px;color:#fff;box-sizing:border-box;}",
      "#winJsRedScreen > *{flex-shrink:0 !important;width:100% !important;box-sizing:border-box;}",
      ".wjs-topbar{display:flex;justify-content:space-between;align-items:center;background:linear-gradient(135deg,#dc2626,#b91c1c);border:1px solid #f87171;border-radius:12px;padding:10px 14px;margin-bottom:10px;position:sticky;top:0;z-index:40;}",
      ".wjs-back{width:34px;height:34px;border-radius:8px;border:1px solid #fecaca;background:rgba(0,0,0,0.22);color:#fff;font-size:20px;font-weight:bold;cursor:pointer;flex-shrink:0;}",
      ".wjs-title{font-size:16px;font-weight:900;color:#fff;text-align:center;}",
      ".wjs-bal-card{background:linear-gradient(135deg,#2d1f47,#1c1330);border:1px solid rgba(167,139,250,0.35);border-radius:14px;padding:14px;text-align:center;margin-bottom:10px;}",
      ".wjs-bal-amt{font-size:26px;font-weight:900;color:#fde047;margin-bottom:4px;}",
      ".wjs-bal-sub{font-size:11px;color:#cbd5e1;margin-bottom:10px;text-align:left;padding-left:6px;}",
      ".wjs-act-row{display:flex;gap:10px;justify-content:center;}",
      ".wjs-btn-red{flex:1;padding:10px;border:none;border-radius:9px;background:linear-gradient(135deg,#e11d48,#be123c);color:#fff;font-weight:900;font-size:14px;cursor:pointer;}",
      ".wjs-btn-green{flex:1;padding:10px;border:none;border-radius:9px;background:linear-gradient(135deg,#22c55e,#15803d);color:#fff;font-weight:900;font-size:14px;cursor:pointer;}",
      ".wjs-tabs{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-bottom:10px;}",
      ".wjs-tab{background:#1f1636;border:1px solid rgba(255,255,255,0.12);border-radius:9px;padding:8px 4px;text-align:center;color:#e2e8f0;font-size:11px;font-weight:bold;cursor:pointer;}",
      ".wjs-tab.active{background:linear-gradient(135deg,#f59e0b,#d97706);color:#1e1435;border-color:#fde047;}",
      ".wjs-tab strong{display:block;font-size:13px;margin-top:2px;}",
      ".wjs-timer-card{background:linear-gradient(135deg,#dc2626,#b91c1c);border:1px solid #f87171;border-radius:12px;padding:12px;margin-bottom:10px;position:relative;}",
      ".wjs-timer-top{display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:8px;}",
      ".wjs-period-btn{background:rgba(30,20,53,0.45);color:#fef08a;border:1px solid rgba(255,255,255,0.28);padding:5px 10px;border-radius:7px;font-size:11px;font-weight:bold;}",
      ".wjs-cd-box{text-align:right;}",
      ".wjs-cd-box span{display:block;font-size:10px;color:#fee2e2;}",
      ".wjs-cd-box strong{display:block;font-size:22px;color:#fff;line-height:1.15;}",
      ".wjs-period-txt{font-size:11px;color:#fef08a;font-weight:bold;margin-top:4px;text-align:right;}",
      ".wjs-timer-bot{display:flex;justify-content:flex-start;align-items:center;gap:6px;flex-wrap:wrap;}",
      ".wjs-recent{display:flex;gap:5px;}",
      ".wjs-mini-ball{width:22px;height:22px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;font-size:11px;font-weight:bold;color:#fff;border:1px solid #fff;flex-shrink:0;}",
      ".wjs-mini-ball.green{background:#16a34a;}.wjs-mini-ball.red{background:#dc2626;}.wjs-mini-ball.red-violet{background:linear-gradient(135deg,#ef4444,#9333ea);}.wjs-mini-ball.green-violet{background:linear-gradient(135deg,#22c55e,#9333ea);}",
      ".wjs-bet-wrap{position:relative;min-height:245px;background:transparent;border:none;border-radius:12px;padding:0;margin-bottom:12px;overflow:visible;}",
      ".wjs-bet-inner{display:block;width:100%;transition:opacity 0.2s ease;}",
      ".wjs-bet-wrap.wjs-locked-state .wjs-bet-inner{opacity:0.65;pointer-events:none;user-select:none;}",
      ".wjs-lock{position:absolute;inset:0;background:rgba(15,10,30,0.32);border-radius:12px;z-index:25;display:none;justify-content:center;align-items:center;}",
      ".wjs-big-cd-box{width:126px;height:136px;border-radius:18px;background:linear-gradient(145deg,#fef08a,#d97706);border:3px solid #ffffff;color:#1e1435;font-size:86px;font-weight:900;display:flex;align-items:center;justify-content:center;line-height:1;box-shadow:0 10px 28px rgba(0,0,0,0.55);}",
      ".wjs-colors{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:10px;}",
      ".wjs-c-green{padding:11px 4px;border:none;border-radius:9px;background:linear-gradient(135deg,#16a34a,#15803d);color:#fff;font-weight:bold;font-size:12px;cursor:pointer;}",
      ".wjs-c-violet{padding:11px 4px;border:none;border-radius:9px;background:linear-gradient(135deg,#9333ea,#7e22ce);color:#fff;font-weight:bold;font-size:12px;cursor:pointer;}",
      ".wjs-c-red{padding:11px 4px;border:none;border-radius:9px;background:linear-gradient(135deg,#f43f5e,#be123c);color:#fff;font-weight:bold;font-size:12px;cursor:pointer;}",
      ".wjs-balls-panel{background:#9ca3af;padding:12px;border-radius:14px;margin-bottom:10px;box-shadow:inset 0 2px 6px rgba(0,0,0,0.2);}",
      ".wjs-balls{display:grid;grid-template-columns:repeat(5,1fr);gap:8px;}",
      ".wjs-ball{width:100%;height:56px;border-radius:999px;border:2px solid #fff;color:#fff;font-size:21px;font-weight:900;cursor:pointer;text-shadow:0 2px 3px rgba(0,0,0,0.45);display:flex;align-items:center;justify-content:center;}",
      ".wjs-ball.green{background:linear-gradient(145deg,#4ade80,#15803d);}.wjs-ball.red{background:linear-gradient(145deg,#fb7185,#e11d48);}.wjs-ball.red-violet{background:linear-gradient(145deg,#f43f5e,#9333ea);}.wjs-ball.green-violet{background:linear-gradient(145deg,#22c55e,#9333ea);}",
      ".wjs-bs-row{display:grid;grid-template-columns:1fr 1fr;gap:10px;}",
      ".wjs-big{padding:13px;border:none;border-radius:9px;background:linear-gradient(135deg,#f59e0b,#d97706);color:#fff;font-size:15px;font-weight:900;cursor:pointer;}",
      ".wjs-small{padding:13px;border:none;border-radius:9px;background:linear-gradient(135deg,#60a5fa,#3b82f6);color:#fff;font-size:15px;font-weight:900;cursor:pointer;}",
      ".wjs-hist{background:#ffffff;border:1px solid #e2e8f0;color:#1e293b;border-radius:12px;padding:10px;margin-bottom:24px;overflow:visible;}",
      ".wjs-htabs{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:10px;}",
      ".wjs-htab{padding:9px 6px;border:1px solid #cbd5e1;border-radius:8px;background:#f1f5f9;color:#475569;font-weight:bold;font-size:12px;cursor:pointer;}",
      ".wjs-htab.active{background:linear-gradient(135deg,#dc2626,#b91c1c);border-color:#dc2626;color:#fff;}",
      ".wjs-hhead{display:grid;grid-template-columns:1.8fr 0.8fr 1fr 1fr;font-size:11px;font-weight:900;color:#fff;background:#dc2626;border-radius:8px 8px 0 0;padding:8px 6px;text-align:center;}",
      ".wjs-h-row{display:grid;grid-template-columns:1.8fr 0.8fr 1fr 1fr;font-size:12px;text-align:center;align-items:center;padding:8px 6px;border-bottom:1px solid #e2e8f0;background:#ffffff;}",
      ".wjs-h-row.my-mode{grid-template-columns:2fr 1fr;text-align:left;}",
      ".wjs-h-row.my-mode .wjs-h-color{justify-content:flex-end;}",
      ".wjs-h-period{color:#334155;font-size:11px;font-weight:600;}",
      ".wjs-h-num{font-size:16px;font-weight:900;}",
      ".wjs-h-num.green{color:#16a34a;}.wjs-h-num.red{color:#dc2626;}.wjs-h-num.red-violet{color:#e11d48;}.wjs-h-num.green-violet{color:#9333ea;}",
      ".wjs-h-size{color:#1e293b;font-size:12px;font-weight:700;}",
      ".wjs-h-color{display:inline-flex;align-items:center;justify-content:center;gap:4px;}",
      ".wjs-dot{width:10px;height:10px;border-radius:50%;display:inline-block;}",
      ".wjs-dot.green{background:#16a34a;}.wjs-dot.red{background:#dc2626;}.wjs-dot.violet{background:#9333ea;}",
      ".wjs-my-status{font-size:11px;font-weight:900;padding:3px 9px;border-radius:999px;display:inline-block;}",
      ".wjs-my-status.win{background:#16a34a;color:#fff;}",
      ".wjs-my-status.lose{background:#dc2626;color:#fff;}",
      ".wjs-my-status.wait{background:#f59e0b;color:#fff;}",
      ".wjs-empty{text-align:center;padding:16px;font-size:12px;color:#64748b;}",
      ".wjs-pager{display:flex;justify-content:center;align-items:center;gap:12px;margin-top:10px;font-size:12px;font-weight:bold;color:#1e293b;}",
      ".wjs-pbtn{background:#dc2626;border:none;color:#fff;border-radius:6px;padding:5px 12px;font-weight:bold;cursor:pointer;}",
      "#winJsBetSheet{position:fixed;inset:0;background:rgba(0,0,0,0.68);z-index:2147483646;display:none;align-items:flex-end;justify-content:center;}",
      ".wjs-sheet-box{width:100%;max-width:430px;background:#fff;color:#1e293b;border-radius:16px 16px 0 0;overflow:hidden;box-shadow:0 -6px 24px rgba(0,0,0,0.45);}",
      ".wjs-sheet-top{background:linear-gradient(180deg,#dc2626 0%,#b91c1c 100%);color:#fff;padding:12px 14px 18px;text-align:center;clip-path:polygon(0 0,100% 0,100% 82%,50% 100%,0 82%);}",
      ".wjs-sheet-sel{background:#fff;color:#991b1b;border-radius:6px;padding:5px 18px;font-size:13px;font-weight:900;margin-top:6px;display:inline-block;min-width:75%;}",
      ".wjs-sheet-body{padding:12px 14px;}",
      ".wjs-bp-line{display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;gap:8px;}",
      ".wjs-bp-lbl{font-size:13px;font-weight:bold;color:#334155;flex-shrink:0;}",
      ".wjs-amt-row{display:flex;gap:5px;flex-wrap:wrap;justify-content:flex-end;}",
      ".wjs-amt-btn{padding:6px 9px;border:none;border-radius:6px;background:#f1f5f9;color:#334155;font-size:12px;font-weight:bold;cursor:pointer;}",
      ".wjs-amt-btn.active{background:#dc2626;color:#fff;}",
      ".wjs-qty-box{display:flex;align-items:center;gap:6px;}",
      ".wjs-step-btn{width:28px;height:28px;border:none;border-radius:6px;background:#dc2626;color:#fff;font-size:16px;font-weight:bold;cursor:pointer;}",
      ".wjs-qty-num{min-width:48px;text-align:center;background:#f1f5f9;border:1px solid #cbd5e1;border-radius:6px;padding:4px 8px;font-weight:900;color:#0f172a;font-size:13px;}",
      ".wjs-mult-row{display:flex;justify-content:flex-end;gap:5px;flex-wrap:wrap;margin-bottom:10px;}",
      ".wjs-mult-btn{padding:6px 9px;border:none;border-radius:6px;background:#f1f5f9;color:#475569;font-size:11px;font-weight:bold;cursor:pointer;}",
      ".wjs-mult-btn.active{background:#dc2626;color:#fff;}",
      ".wjs-agree-line{display:flex;align-items:center;gap:8px;font-size:11px;color:#334155;}",
      ".wjs-agree-line input{width:16px;height:16px;accent-color:#dc2626;}",
      ".wjs-sheet-foot{display:flex;height:44px;}",
      ".wjs-cancel{flex:1;border:none;background:#e2e8f0;color:#475569;font-size:13px;font-weight:bold;cursor:pointer;}",
      ".wjs-submit{flex:2;border:none;background:#dc2626;color:#fff;font-size:14px;font-weight:900;cursor:pointer;}",
      "#winJsResultModal{position:fixed;inset:0;background:rgba(0,0,0,0.75);z-index:2147483647;display:none;align-items:center;justify-content:center;padding:16px;}",
      "#winJsResultBox{position:relative;width:248px;min-height:290px;border-radius:18px;border:2px solid #fde047;padding:24px 16px 20px;text-align:center;color:#fff;display:flex;flex-direction:column;justify-content:space-between;align-items:center;box-shadow:0 14px 36px rgba(0,0,0,0.65);box-sizing:border-box;}",
      ".wjs-flower{position:absolute;font-size:20px;line-height:1;pointer-events:none;filter:drop-shadow(0 2px 4px rgba(0,0,0,0.35));}",
      ".wjs-flower.tl{top:-10px;left:-10px;}",
      ".wjs-flower.tc{top:-12px;left:50%;transform:translateX(-50%);}",
      ".wjs-flower.tr{top:-10px;right:-10px;}",
      ".wjs-flower.bl{bottom:-10px;left:-10px;}",
      ".wjs-flower.bc{bottom:-12px;left:50%;transform:translateX(-50%);}",
      ".wjs-flower.br{bottom:-10px;right:-10px;}"
    ].join("\n");
    document.head.appendChild(styleTag);

    var wrap = document.createElement("div");
    wrap.id = "winJsRedScreen";
    wrap.innerHTML = [
      '<div class="wjs-topbar">',
      '  <button type="button" class="wjs-back" id="winJsCloseBtn">‹</button>',
      '  <div class="wjs-title">YD245 lottery</div>',
      '  <div style="font-size:12px;font-weight:bold;color:#fff;">MD</div>',
      "</div>",
      '<div class="wjs-bal-card">',
      '  <div class="wjs-bal-amt" id="winJsBalance">K116,049.00</div>',
      '  <div class="wjs-bal-sub">ပိုက်ဆံအိတ်လက်ကျန်</div>',
      '  <div class="wjs-act-row">',
      '    <button type="button" class="wjs-btn-red" id="winJsWithdrawBtn">ငွေထုတ်</button>',
      '    <button type="button" class="wjs-btn-green" id="winJsTopupBtn">ငွေသွင်း</button>',
      "</div>",
      "</div>",
      '<div class="wjs-tabs">',
      '  <div class="wjs-tab active" data-sec="30"><span>WinGo</span><strong>30s</strong></div>',
      '  <div class="wjs-tab" data-sec="60"><span>WinGo</span><strong>1Min</strong></div>',
      '  <div class="wjs-tab" data-sec="180"><span>WinGo</span><strong>3Min</strong></div>',
      '  <div class="wjs-tab" data-sec="300"><span>WinGo</span><strong>5Min</strong></div>',
      "</div>",
      '<div class="wjs-timer-card">',
      '  <div class="wjs-timer-top">',
      '    <span class="wjs-period-btn">ပွဲအမှတ်စဉ်</span>',
      '    <div class="wjs-cd-box">',
      '      <span>ဝယ်ရန်ကျန်ချိန်</span>',
      '      <strong id="winJsCountdown">00 : 30</strong>',
      '      <div class="wjs-period-txt" id="winJsPeriodNum">ပွဲစဉ်အမှတ်- 202512142030509000</div>',
      "</div>",
      "</div>",
      '  <div class="wjs-timer-bot">',
      '    <div class="wjs-recent" id="winJsRecentBalls"></div>',
      "</div>",
      "</div>",
      '<div class="wjs-bet-wrap" id="winJsBetWrap">',
      '  <div class="wjs-bet-inner">',
      '    <div class="wjs-colors">',
      '      <button type="button" class="wjs-c-green" data-cat="Color" data-sel="အစိမ်းရောင်">အစိမ်းရောင်</button>',
      '      <button type="button" class="wjs-c-violet" data-cat="Color" data-sel="ခရမ်းရောင်">ခရမ်းရောင်</button>',
      '      <button type="button" class="wjs-c-red" data-cat="Color" data-sel="အနီရောင်">အနီရောင်</button>',
      "</div>",
      '    <div class="wjs-balls-panel">',
      '      <div class="wjs-balls">',
      '        <button type="button" class="wjs-ball red-violet" data-cat="Number" data-sel="0">0</button>',
      '        <button type="button" class="wjs-ball green" data-cat="Number" data-sel="1">1</button>',
      '        <button type="button" class="wjs-ball red" data-cat="Number" data-sel="2">2</button>',
      '        <button type="button" class="wjs-ball green" data-cat="Number" data-sel="3">3</button>',
      '        <button type="button" class="wjs-ball red" data-cat="Number" data-sel="4">4</button>',
      '        <button type="button" class="wjs-ball green-violet" data-cat="Number" data-sel="5">5</button>',
      '        <button type="button" class="wjs-ball red" data-cat="Number" data-sel="6">6</button>',
      '        <button type="button" class="wjs-ball green" data-cat="Number" data-sel="7">7</button>',
      '        <button type="button" class="wjs-ball red" data-cat="Number" data-sel="8">8</button>',
      '        <button type="button" class="wjs-ball green" data-cat="Number" data-sel="9">9</button>',
      "</div>",
      "</div>",
      '    <div class="wjs-bs-row">',
      '      <button type="button" class="wjs-big" data-cat="Size" data-sel="အကြီး">အကြီး</button>',
      '      <button type="button" class="wjs-small" data-cat="Size" data-sel="သေး">သေး</button>',
      "</div>",
      "</div>",
      '  <div class="wjs-lock" id="winJsFiveSecLock">',
      '    <div class="wjs-big-cd-box" id="winJsBigCountdownNum">5</div>',
      "</div>",
      "</div>",
      '<div class="wjs-hist">',
      '  <div class="wjs-htabs">',
      '    <button type="button" class="wjs-htab active" id="winJsTabAll">ဂိမ်းမှတ်တမ်း</button>',
      '    <button type="button" class="wjs-htab" id="winJsTabMy">ငါ့ဂိမ်းမှတ်တမ်း</button>',
      "</div>",
      '  <div class="wjs-hhead" id="winJsHistHead"><span>ပွဲအမှတ်စဉ်</span><span>နံပါတ်</span><span>ကြီး:သေး</span><span>အရောင်</span></div>',
      '  <div id="winJsHistoryList"></div>',
      '  <div class="wjs-pager">',
      '    <button type="button" class="wjs-pbtn" id="winJsPrevPage">‹</button>',
      '    <span id="winJsPageIndicator">1/1</span>',
      '    <button type="button" class="wjs-pbtn" id="winJsNextPage">›</button>',
      "</div>",
      "</div>"
    ].join("\n");
    document.body.appendChild(wrap);

    var sheet = document.createElement("div");
    sheet.id = "winJsBetSheet";
    sheet.innerHTML = [
      '<div class="wjs-sheet-box">',
      '  <div class="wjs-sheet-top">',
      '    <div style="font-size:15px;font-weight:900;">WinGo</div>',
      '    <div class="wjs-sheet-sel" id="winJsBetSelection">ရွေးချယ်ပါ။ အကြီး</div>',
      "</div>",
      '  <div class="wjs-sheet-body">',
      '    <div class="wjs-bp-line">',
      '      <span class="wjs-bp-lbl">ပမာဏ</span>',
      '      <div class="wjs-amt-row">',
      '        <button type="button" class="wjs-amt-btn active" data-amt="10">10</button>',
      '        <button type="button" class="wjs-amt-btn" data-amt="100">100</button>',
      '        <button type="button" class="wjs-amt-btn" data-amt="1000">1000</button>',
      '        <button type="button" class="wjs-amt-btn" data-amt="10000">10000</button>',
      "</div>",
      "</div>",
      '    <div class="wjs-bp-line">',
      '      <span class="wjs-bp-lbl">အရေအတွက်</span>',
      '      <div class="wjs-qty-box">',
      '        <button type="button" class="wjs-step-btn" id="winJsQtyMinus">-</button>',
      '        <span class="wjs-qty-num" id="winJsQtyVal">1</span>',
      '        <button type="button" class="wjs-step-btn" id="winJsQtyPlus">+</button>',
      "</div>",
      "</div>",
      '    <div class="wjs-mult-row">',
      '      <button type="button" class="wjs-mult-btn active" data-mult="1">X1</button>',
      '      <button type="button" class="wjs-mult-btn" data-mult="5">X5</button>',
      '      <button type="button" class="wjs-mult-btn" data-mult="10">X10</button>',
      '      <button type="button" class="wjs-mult-btn" data-mult="20">X20</button>',
      '      <button type="button" class="wjs-mult-btn" data-mult="50">X50</button>',
      '      <button type="button" class="wjs-mult-btn" data-mult="100">X100</button>',
      "</div>",
      '    <label class="wjs-agree-line">',
      '      <input type="checkbox" id="winJsAgreeCheck" checked>',
      '      <span>ကျွန်တော်သဘောတူသည် ကြိုတင်ရောင်းချမှု စည်းမျဉ်းများ</span>',
      "</label>",
      "</div>",
      '  <div class="wjs-sheet-foot">',
      '    <button type="button" class="wjs-cancel" id="winJsCancelBetBtn">မလုပ်တော့</button>',
      '    <button type="button" class="wjs-submit" id="winJsConfirmBetBtn">စုစုပေါင်းပမာဏ K10.00</button>',
      "</div>",
      "</div>"
    ].join("\n");
    document.body.appendChild(sheet);

    var resModal = document.createElement("div");
    resModal.id = "winJsResultModal";
    resModal.innerHTML = [
      '<div id="winJsResultBox">',
      '  <div id="winJsWinFlowers" style="display:none;">',
      '    <span class="wjs-flower tl">🌸</span>',
      '    <span class="wjs-flower tc">🌸</span>',
      '    <span class="wjs-flower tr">🌸</span>',
      '    <span class="wjs-flower bl">🌸</span>',
      '    <span class="wjs-flower bc">🌸</span>',
      '    <span class="wjs-flower br">🌸</span>',
      '  </div>',
      '  <div id="winJsResultTitle" style="font-size:18px;font-weight:900;margin-bottom:8px;"></div>',
      '  <div id="winJsResultMainAmount" style="font-size:26px;font-weight:900;margin-bottom:12px;"></div>',
      '  <div id="winJsResultDetail" style="width:100%;font-size:12px;line-height:1.65;background:rgba(0,0,0,0.22);padding:12px 10px;border-radius:12px;margin-bottom:16px;box-sizing:border-box;"></div>',
      '  <button type="button" id="winJsCloseResultBtn" style="width:120px;padding:9px 0;border:none;border-radius:10px;background:#fde047;color:#1e1435;font-size:14px;font-weight:900;cursor:pointer;">အိုကေ</button>',
      "</div>"
    ].join("\n");
    document.body.appendChild(resModal);

    document.getElementById("winJsCloseBtn").onclick = function () {
      unlockAudioContext();
      wrap.style.display = "none";
    };
    document.getElementById("winJsWithdrawBtn").onclick = function () {
      unlockAudioContext();
      triggerGameAction(["openWithdrawModal", "showWithdrawModal", "openWithdrawScreen"], ["withdrawModal", "withdrawScreen"]);
    };
    document.getElementById("winJsTopupBtn").onclick = function () {
      unlockAudioContext();
      triggerGameAction(["openTopupModal", "openDepositModal", "showTopupModal", "openTopupScreen"], ["topupModal", "depositModal", "topupScreen"]);
    };
    document.querySelectorAll(".wjs-tab").forEach(function (tab) {
      tab.onclick = function () {
        unlockAudioContext();
        document.querySelectorAll(".wjs-tab").forEach(function (t) { t.classList.remove("active"); });
        tab.classList.add("active");
        state.modeSec = Number(tab.getAttribute("data-sec")) || 30;
        state.page = 1;
        renderWinGoUI();
      };
    });
    wrap.querySelectorAll("[data-cat][data-sel]").forEach(function (btn) {
      btn.onclick = function () { openBetPanel(btn.getAttribute("data-cat"), btn.getAttribute("data-sel")); };
    });
    sheet.querySelectorAll(".wjs-amt-btn").forEach(function (btn) {
      btn.onclick = function () {
        unlockAudioContext();
        state.pendingBet.baseAmt = Number(btn.getAttribute("data-amt")) || 10;
        syncBetSheetControls();
      };
    });
    document.querySelectorAll(".wjs-mult-btn, .wjs-bar-mult-btn").forEach(function (btn) {
      btn.onclick = function () {
        unlockAudioContext();
        state.pendingBet.mult = Number(btn.getAttribute("data-mult")) || 1;
        syncBetSheetControls();
      };
    });
    document.getElementById("winJsQtyMinus").onclick = function () {
      unlockAudioContext();
      if (state.pendingBet.qty > 1) { state.pendingBet.qty -= 1; syncBetSheetControls(); }
    };
    document.getElementById("winJsQtyPlus").onclick = function () {
      unlockAudioContext();
      state.pendingBet.qty += 1;
      syncBetSheetControls();
    };
    document.getElementById("winJsCancelBetBtn").onclick = function () {
      unlockAudioContext();
      sheet.style.display = "none";
    };
    document.getElementById("winJsConfirmBetBtn").onclick = confirmPlaceBet;
    document.getElementById("winJsCloseResultBtn").onclick = function () {
      unlockAudioContext();
      resModal.style.display = "none";
    };
    document.getElementById("winJsTabAll").onclick = function () {
      unlockAudioContext();
      state.historyTab = "all"; state.page = 1;
      document.getElementById("winJsTabAll").classList.add("active");
      document.getElementById("winJsTabMy").classList.remove("active");
      renderWinGoUI();
    };
    document.getElementById("winJsTabMy").onclick = function () {
      unlockAudioContext();
      state.historyTab = "my"; state.page = 1;
      document.getElementById("winJsTabMy").classList.add("active");
      document.getElementById("winJsTabAll").classList.remove("active");
      renderWinGoUI();
    };
    document.getElementById("winJsPrevPage").onclick = function () {
      unlockAudioContext();
      if (state.page > 1) { state.page -= 1; renderWinGoUI(); }
    };
    document.getElementById("winJsNextPage").onclick = function () {
      unlockAudioContext();
      state.page += 1; renderWinGoUI();
    };
  }

  function openRedWinGoScreen() {
    unlockAudioContext();
    clearLobbyOverlays();
    ensureRedWinGoScreen();
    connectServerSync();
    var screen = document.getElementById("winJsRedScreen");
    if (screen) {
      screen.style.display = "flex";
      renderWinGoUI();
    }
  }

  window.openRedWinGoScreen = openRedWinGoScreen;
  window.openWinGoGame = openRedWinGoScreen;

  function findOneCardWrapper() {
    if (lockedCard && document.body.contains(lockedCard)) return lockedCard;
    var targets = ["ONE CARD", "WIN GO", "WINGO"];
    var nodes = document.querySelectorAll("div, span, p, button, a");
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      if (!el || el.children.length > 0) continue;
      if (el.closest("#winJsRedScreen") || el.closest("#winJsBetSheet") || el.closest("#winJsResultModal")) continue;
      var txt = (el.textContent || "").trim().toUpperCase().replace(/\s+/g, " ");
      if (targets.indexOf(txt) !== -1) {
        lockedCard = el.closest(".game-card-item-v2") || el.closest("[class*='card']") || el.parentElement;
        if (lockedCard) {
          var firstImg = lockedCard.querySelector("img");
          if (firstImg && !originalImgSrc) originalImgSrc = firstImg.getAttribute("src") || "";
          return lockedCard;
        }
      }
    }
    return null;
  }

  function findWinGoCardFromTarget(target) {
    if (!target || !target.closest) return null;
    if (target.closest("#winJsRedScreen, #winJsBetSheet, #winJsResultModal, #winJsCenterToast")) return null;

    var card = target.closest(".game-card-item-v2, .yd245-10slot-card, .slot-card, .game-card, [class*='card']");
    if (card) {
      var txt = (card.textContent || "").toLowerCase();
      if (txt.indexOf("wingo") !== -1 || txt.indexOf("win go") !== -1 || txt.indexOf("one card") !== -1) {
        return card;
      }
    }

    var allCards = document.querySelectorAll(".game-card-item-v2, .yd245-10slot-card, .slot-card, .game-card, [class*='card']");
    for (var i = 0; i < allCards.length; i++) {
      var c = allCards[i];
      if (c.contains(target) && (c.textContent || "").toLowerCase().indexOf("wingo") !== -1) {
        return c;
      }
    }
    return null;
  }

  function lockStillStyle(el) {
    if (!el) return;
    el.style.setProperty("animation", "none", "important");
    el.style.setProperty("transition", "none", "important");
    el.style.setProperty("transform", "none", "important");
  }

  function bindWinGoClick(cardWrap) {
    if (!cardWrap) return;
    cardWrap.style.setProperty("cursor", "pointer", "important");
    cardWrap.style.setProperty("pointer-events", "auto", "important");
    if (clickBoundCard === cardWrap) return;
    clickBoundCard = cardWrap;
    cardWrap.removeAttribute("onclick");
  }

  if (!window.__WINGO_DIRECT_OPEN_BOUND__) {
    window.__WINGO_DIRECT_OPEN_BOUND__ = true;
    document.addEventListener("click", function (ev) {
      var hit = findWinGoCardFromTarget(ev.target);
      if (!hit) return;
      ev.preventDefault();
      ev.stopPropagation();
      if (typeof ev.stopImmediatePropagation === "function") ev.stopImmediatePropagation();
      clearLobbyOverlays();
      openRedWinGoScreen();
    }, true);
  }

  function syncWinGoCard() {
    clearLobbyOverlays();
    var cardWrap = findOneCardWrapper();
    if (!cardWrap) return;
    lockStillStyle(cardWrap);
    bindWinGoClick(cardWrap);

    var imgEl = cardWrap.querySelector("img");
    if (imgEl) {
      lockStillStyle(imgEl);
      imgEl.style.setProperty("width", "100%", "important");
      imgEl.style.setProperty("height", "100%", "important");
      imgEl.style.setProperty("object-fit", "cover", "important");
      imgEl.style.setProperty("pointer-events", "none", "important");
      if (!imageAppliedDone) {
        imgEl.onload = function () { imageAppliedDone = true; };
        imgEl.onerror = function () {
          this.onerror = null; imageAppliedDone = false;
          if (originalImgSrc) this.src = originalImgSrc;
        };
        var currentAttr = imgEl.getAttribute("src") || "";
        if (currentAttr !== IMAGE_SRC && !currentAttr.endsWith("/" + IMAGE_SRC)) imgEl.src = IMAGE_SRC;
        else if (imgEl.complete && imgEl.naturalWidth > 0) imageAppliedDone = true;
      }
    }

    var labelEl = cardWrap.querySelector(".game-name-bottom") || cardWrap.querySelector("[class*='name']") || cardWrap.querySelector("[class*='title']") || cardWrap.querySelector("[class*='label']");
    if (labelEl && !labelAppliedDone && labelEl.textContent !== LABEL_TEXT) {
      labelEl.textContent = LABEL_TEXT;
      labelAppliedDone = true;
    }

    if (imageAppliedDone && labelAppliedDone && pollTimer) {
      clearInterval(pollTimer);
      pollTimer = null;
    }
  }

  window.addEventListener("yd245:balance-updated", function (ev) {
    if (applyingBalance) return;
    if (Date.now() - lastLocalBetAt < 1500) return;
    var d = ev && ev.detail ? ev.detail : {};
    if (d.source === "wingo") return;
    var n = parseNumSafe(d.balance);
    if (!isNaN(n)) {
      state.balance = Math.max(0, n);
      window.currentUserBalance = state.balance;
      window.currentUserUnit = state.balance;
      var balEl = document.getElementById("winJsBalance");
      if (balEl) balEl.textContent = formatMoney(state.balance);
    }
  });

  connectServerSync();

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", syncWinGoCard);
  } else {
    syncWinGoCard();
  }

  pollTimer = setInterval(syncWinGoCard, 500);
})();
