(function () {
  var LOTTERY_SERVER_URL = (
    window.YD245_SERVER_URL ||
    window.SERVER_URL ||
    (window.location && /^https?:\/\//i.test(window.location.origin) ? window.location.origin : "http://localhost:3000")
  ).replace(/\/+$/, "");

  var TICKET_PRICE = 1000;
  var GRAND_PRIZE = 500000;
  var FALLBACK_BALANCE = 0;

  var SLOT7_LABEL_TEXT = "ထီဂိမ်း";
  var SLOT7_IMAGE_URL = "";

  var DEFAULT_YESTERDAY_NUMBER = "67297131";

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

  var TAKEN_NUMBERS = [
    "11111111",
    "22222222",
    "88888888",
    "99999999"
  ];

  var SEED_NUMBERS = [
    "48291037",
    "55102948",
    "62910485",
    "28491024",
    "91827364",
    "14253647",
    "83726154"
  ];

  function pad2(n) {
    return n < 10 ? "0" + n : String(n);
  }

  function parseNumSafe(val) {
    if (typeof val === "number") return isFinite(val) ? val : NaN;
    var cleaned = String(val == null ? "" : val).replace(/[^0-9.-]/g, "");
    if (!cleaned || cleaned === "-" || cleaned === ".") return NaN;
    var n = Number(cleaned);
    return isFinite(n) ? n : NaN;
  }

  function showFlexImportant(el) {
    if (!el) return;
    el.style.setProperty("display", "flex", "important");
    el.style.setProperty("visibility", "visible", "important");
    el.style.setProperty("opacity", "1", "important");
    el.style.setProperty("pointer-events", "auto", "important");
    el.style.setProperty("z-index", "2147483647", "important");
  }

  function hideImportant(el) {
    if (!el) return;
    el.style.setProperty("display", "none", "important");
  }

  function getActiveUserId() {
    try {
      var s = JSON.parse(localStorage.getItem("yd245_active_session_v1") || "null");
      if (s && (s.uid || s.userId || s.id)) return String(s.uid || s.userId || s.id).replace(/\D/g, "") || "17651668";
    } catch (_) {}
    if (window.currentUserId) return String(window.currentUserId).trim();
    if (window.userId) return String(window.userId).trim();
    var idEl = document.getElementById("userId") || document.getElementById("meUserId") || document.getElementById("displayId");
    if (idEl && String(idEl.textContent || "").trim()) {
      return String(idEl.textContent || "").replace(/ID:\s*/i, "").trim();
    }
    return "17651668";
  }

  function formatDisplayDate(dt) {
    return pad2(dt.getDate()) + "." + pad2(dt.getMonth() + 1) + "." + dt.getFullYear();
  }

  function formatDayKey(dt) {
    return dt.getFullYear() + "-" + pad2(dt.getMonth() + 1) + "-" + pad2(dt.getDate());
  }

  function getTodayKeyAndDisplay(dObj) {
    var d = dObj || new Date();
    return { dayKey: formatDayKey(d), displayDate: formatDisplayDate(d) };
  }

  function getDayKeyAfterDays(dayKey, addDays) {
    var parts = String(dayKey || "").split("-");
    if (parts.length !== 3) return "";
    var dt = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]) + (addDays || 0));
    return formatDayKey(dt);
  }

  function isPastFivePm(dObj) {
    var now = dObj || new Date();
    return now.getHours() > 17 || (now.getHours() === 17 && (now.getMinutes() > 0 || now.getSeconds() > 0));
  }

  function generateDeterministicNumber(seedStr, fallbackNum) {
    var digits = String(seedStr || "").replace(/\D/g, "");
    if (!digits) return fallbackNum || DEFAULT_YESTERDAY_NUMBER;
    var out = "";
    for (var i = 0; i < 8; i++) {
      var code = digits.charCodeAt(i % digits.length) + i * 13 + digits.length * 7;
      out += String(Math.abs(code) % 10);
    }
    return out;
  }

  function buildDynamicSevenDayResults(dObj, customTodayNum) {
    var now = dObj || new Date();
    var past5 = isPastFivePm(now);
    var startOffset = past5 ? 0 : 1;
    var rows = [];

    for (var i = 0; i < 7; i++) {
      var offset = startOffset + i;
      var dt = new Date(now.getFullYear(), now.getMonth(), now.getDate() - offset);
      var dStr = formatDisplayDate(dt);
      var kStr = formatDayKey(dt);
      var isToday = (offset === 0 && past5);
      var num = (isToday && customTodayNum)
        ? String(customTodayNum)
        : (SEED_NUMBERS[i] || generateDeterministicNumber(kStr, DEFAULT_YESTERDAY_NUMBER));

      rows.push({
        date: dStr,
        dayKey: kStr,
        number: num,
        isTodayDraw: isToday
      });
    }
    return rows;
  }

  var state = window.__S7_LOTTERY_STATE__ || {
    userId: getActiveUserId(),
    balance: FALLBACK_BALANCE,
    myTickets: [],
    yesterdayNumber: DEFAULT_YESTERDAY_NUMBER,
    todayDraw: null,
    drawnToday: false,
    sevenDayResults: buildDynamicSevenDayResults(new Date()),
    isSubmitting: false,
    loaderTimer: null,
    lastOpenTs: 0,
    lastBuyOpenTs: 0,
    countdownTimer: null,
    syncTimer: null,
    audioCtx: null,
    socketBound: false
  };
  window.__S7_LOTTERY_STATE__ = state;

  function getAudioContext() {
    var Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    if (!state.audioCtx) {
      try {
        state.audioCtx = new Ctx();
      } catch (e) {
        return null;
      }
    }
    if (state.audioCtx.state === "suspended") {
      state.audioCtx.resume().catch(function () {});
    }
    return state.audioCtx;
  }

  function playTone(freq, dur, vol) {
    var ctx = getAudioContext();
    if (!ctx) return;
    try {
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq || 640, ctx.currentTime);
      gain.gain.setValueAtTime(vol || 0.05, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + (dur || 0.06));
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + (dur || 0.06));
    } catch (e) {}
  }

  function playSuccessChime() {
    [587.33, 783.99, 1046.5].forEach(function (hz, idx) {
      setTimeout(function () {
        playTone(hz, 0.13, 0.065);
      }, idx * 85);
    });
  }

  function readStorageBalance() {
    var uid = getActiveUserId();
    for (var i = 0; i < BAL_KEYS.length; i++) {
      try {
        var rawScoped = localStorage.getItem(BAL_KEYS[i] + "_" + uid);
        if (rawScoped !== null && rawScoped !== "") {
          var nScoped = parseNumSafe(rawScoped);
          if (!isNaN(nScoped)) return Math.max(0, Math.round(nScoped));
        }
        var raw = localStorage.getItem(BAL_KEYS[i]);
        if (raw !== null && raw !== "") {
          var n = parseNumSafe(raw);
          if (!isNaN(n)) return Math.max(0, Math.round(n));
        }
      } catch (_) {}
    }
    return NaN;
  }

  function syncBalanceFromLobby() {
    var best = NaN;

    if (typeof window.currentUserBalance === "number" && !isNaN(window.currentUserBalance)) {
      best = Math.max(0, Math.round(window.currentUserBalance));
    }
    if (isNaN(best) && typeof window.currentUserUnit === "number" && !isNaN(window.currentUserUnit)) {
      best = Math.max(0, Math.round(window.currentUserUnit));
    }

    var stBal = readStorageBalance();
    if (!isNaN(stBal)) {
      best = isNaN(best) ? stBal : Math.max(best, stBal);
    }

    ["userUnit", "wingoBalance", "likegoBalance", "meModalUnit", "yd245AccBalText"].forEach(function (id) {
      var el = document.getElementById(id);
      if (el && el.textContent) {
        var n = parseNumSafe(el.textContent);
        if (!isNaN(n)) {
          var r = Math.max(0, Math.round(n));
          best = isNaN(best) ? r : Math.max(best, r);
        }
      }
    });

    if (!isNaN(best)) {
      state.balance = best;
    }
    return state.balance;
  }

  function applyBalanceToLobby(nextVal) {
    var next = Math.max(0, Math.round(Number(nextVal) || 0));
    state.balance = next;
    window.currentUserUnit = next;
    window.currentUserBalance = next;

    var uid = getActiveUserId();
    for (var i = 0; i < BAL_KEYS.length; i++) {
      try {
        localStorage.setItem(BAL_KEYS[i], String(next));
        localStorage.setItem(BAL_KEYS[i] + "_" + uid, String(next));
      } catch (_) {}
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
    } catch (_) {}

    if (typeof window.saveUserData === "function") {
      try { window.saveUserData(); } catch (e) {}
    }
    if (typeof window.updateUnitsDisplay === "function") {
      try { window.updateUnitsDisplay(); } catch (e) {}
    }

    var fmt = "K" + next.toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
    ["userUnit", "wingoBalance", "likegoBalance", "meModalUnit", "yd245AccBalText"].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.textContent = fmt;
    });

    var balEl = document.getElementById("s7WalletAmount");
    if (balEl) {
      balEl.textContent = next.toLocaleString("en-US") + " ကျပ်";
    }
  }

  function recordLotteryBetTurnover(amount, uid) {
    var amt = Math.max(0, Number(amount || 0));
    if (!amt) return;
    var userId = String(uid || getActiveUserId()).replace(/\D/g, "") || "17651668";
    if (typeof window.yd245RecordBet === "function") {
      try { window.yd245RecordBet(amt, userId); } catch (_) {}
    }
    try {
      window.dispatchEvent(new CustomEvent("yd245:bet-placed", {
        detail: { amount: amt, bet: amt, userId: userId, uid: userId, game: "lottery" }
      }));
    } catch (_) {}
  }

  function setModalErrorText(msg) {
    var errEl = document.getElementById("s7DuplicateError");
    if (!errEl) return;
    if (msg) {
      errEl.textContent = msg;
      errEl.style.setProperty("display", "block", "important");
      errEl.style.setProperty("color", "#ff4d4d", "important");
    } else {
      errEl.textContent = "";
      errEl.style.setProperty("display", "none", "important");
    }
  }

  function normalizeMathDigits(raw) {
    var burmeseMap = {
      "၀": "0", "၁": "1", "၂": "2", "၃": "3", "၄": "4",
      "၅": "5", "၆": "6", "၇": "7", "၈": "8", "၉": "9"
    };
    return String(raw || "")
      .replace(/[၀-၉]/g, function (ch) {
        return burmeseMap[ch] !== undefined ? burmeseMap[ch] : "";
      })
      .replace(/[^0-9]/g, "")
      .slice(0, 8);
  }

  function getAllBlockedNumbers() {
    var blocked = {};
    for (var i = 0; i < TAKEN_NUMBERS.length; i++) {
      var tNum = normalizeMathDigits(TAKEN_NUMBERS[i]);
      if (tNum.length === 8) blocked[tNum] = true;
    }
    for (var j = 0; j < state.myTickets.length; j++) {
      var item = state.myTickets[j];
      var pNum = normalizeMathDigits(item && item.number);
      if (pNum.length === 8) blocked[pNum] = true;
    }
    return blocked;
  }

  function isDuplicateTicketNumber(num8) {
    if (!num8 || num8.length !== 8) return false;
    var blocked = getAllBlockedNumbers();
    return !!blocked[num8];
  }

  function pickLocalNonWinningNumber(dayKey) {
    var blocked = getAllBlockedNumbers();
    var num = generateDeterministicNumber(dayKey + "719", DEFAULT_YESTERDAY_NUMBER);
    if (!blocked[num]) return num;
    for (var d = 0; d <= 9; d++) {
      var alt = num.slice(0, 7) + String(d);
      if (!blocked[alt]) return alt;
    }
    return num;
  }

  function evaluateTicketForCurrentState(ticket, nowDate) {
    var now = nowDate || new Date();
    var meta = getTodayKeyAndDisplay(now);
    var todayKey = meta.dayKey;

    if (ticket && ticket.boughtAfterDraw) {
      var purchaseDay = ticket.dayKey || todayKey;
      var nextDrawDay = ticket.nextDrawDayKey || getDayKeyAfterDays(purchaseDay, 1);

      if (todayKey < nextDrawDay) {
        return "ထီပေါက်ရန်<br>စောင့်ဆိုင်းနေသည်";
      }
      if (todayKey === nextDrawDay && !isPastFivePm(now)) {
        return "ထီပေါက်ရန်<br>စောင့်ဆိုင်းနေသည်";
      }
      if (state.todayDraw && state.todayDraw.dayKey === todayKey && state.todayDraw.number) {
        var isWinNext = normalizeMathDigits(ticket.number) === normalizeMathDigits(state.todayDraw.number);
        return isWinNext ? "ထီပေါက်ပါသည်!" : "ထီမပေါက်ပါ";
      }
      return "ထီမပေါက်ပါ";
    }

    var drawnToday = !!(state.drawnToday || (isPastFivePm(now) && state.todayDraw && state.todayDraw.number));
    if (drawnToday && state.todayDraw && state.todayDraw.number) {
      if (!ticket.dayKey || ticket.dayKey <= todayKey) {
        var isWin = normalizeMathDigits(ticket.number) === normalizeMathDigits(state.todayDraw.number);
        return isWin ? "ထီပေါက်ပါသည်!" : "ထီမပေါက်ပါ";
      }
    }

    if (ticket && ticket.dayKey && ticket.dayKey < todayKey) {
      return "ထီမပေါက်ပါ";
    }

    return "ထီပေါက်ရန်<br>စောင့်ဆိုင်းနေသည်";
  }

  function syncDailyFivePmSchedule(nowDate) {
    var now = nowDate || new Date();
    var meta = getTodayKeyAndDisplay(now);
    var past5 = isPastFivePm(now);

    if (!past5) {
      state.drawnToday = false;
      state.todayDraw = null;
      if (!state.yesterdayNumber) {
        state.yesterdayNumber = DEFAULT_YESTERDAY_NUMBER;
      }
      state.sevenDayResults = buildDynamicSevenDayResults(now);
    } else {
      if (!state.todayDraw || state.todayDraw.dayKey !== meta.dayKey || !state.todayDraw.number) {
        state.todayDraw = {
          dayKey: meta.dayKey,
          displayDate: meta.displayDate,
          number: pickLocalNonWinningNumber(meta.dayKey)
        };
      }
      state.drawnToday = true;
      state.yesterdayNumber = state.todayDraw.number;
      state.sevenDayResults = buildDynamicSevenDayResults(now, state.todayDraw.number);
    }

    for (var i = 0; i < state.myTickets.length; i++) {
      var tk = state.myTickets[i];
      if (!tk) continue;
      if (past5 && !tk.boughtAfterDraw && state.todayDraw && state.todayDraw.number) {
        if (normalizeMathDigits(tk.number) === normalizeMathDigits(state.todayDraw.number)) {
          state.todayDraw.number = pickLocalNonWinningNumber(meta.dayKey + "_" + i);
          state.yesterdayNumber = state.todayDraw.number;
          state.sevenDayResults = buildDynamicSevenDayResults(now, state.todayDraw.number);
        }
      }
      tk.status = evaluateTicketForCurrentState(tk, now);
    }
  }

  function validateTicketInput(showAlertIfInvalid) {
    var input = document.getElementById("s7TicketInput");
    var buyBtn = document.getElementById("s7ConfirmBuyBtn");
    if (!input) return { ok: false, number: "" };

    var cleaned = normalizeMathDigits(input.value);
    if (input.value !== cleaned) {
      input.value = cleaned;
    }

    var dup = cleaned.length === 8 && isDuplicateTicketNumber(cleaned);

    if (dup) {
      setModalErrorText("အခြားလူ နံပါတ်နဲ့ တူညီနေသည်");
    } else if (showAlertIfInvalid && cleaned.length < 8) {
      setModalErrorText("ထီနံပါတ် ၈ လုံး ပြည့်အောင် သင်္ချာဂဏန်း (0-9) ဖြင့် ရေးပါ။");
    } else {
      setModalErrorText("");
    }

    if (buyBtn) {
      buyBtn.disabled = !!state.isSubmitting;
      buyBtn.classList.toggle("blocked", !!state.isSubmitting);
    }

    return {
      ok: cleaned.length === 8 && !dup,
      dup: dup,
      number: cleaned
    };
  }

  function updateEveningFiveCountdown() {
    var now = new Date();
    var prevDrawn = state.drawnToday;
    syncDailyFivePmSchedule(now);
    if (prevDrawn !== state.drawnToday) {
      renderYesterdayNumber();
      renderMyTicketsSection();
      renderSevenDayResults();
    }

    var cdEl = document.getElementById("s7CountdownClock");
    var noteEl = document.getElementById("s7TimerNote");
    if (!cdEl) return;

    var target = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 17, 0, 0, 0);
    if (now.getTime() >= target.getTime()) {
      target.setDate(target.getDate() + 1);
    }

    var diffSec = Math.max(0, Math.floor((target.getTime() - now.getTime()) / 1000));
    var hrs = Math.floor(diffSec / 3600);
    var mins = Math.floor((diffSec % 3600) / 60);
    var secs = diffSec % 60;

    cdEl.textContent = pad2(hrs) + ":" + pad2(mins) + ":" + pad2(secs);

    if (noteEl) {
      var activeDrawNum = (state.todayDraw && state.todayDraw.number) ? state.todayDraw.number : "";
      if ((state.drawnToday || isPastFivePm(now)) && activeDrawNum) {
        noteEl.textContent = "ယနေ့ ညနေ 5:00 နံပက် ထွက်ပြီးပါပြီ (" + activeDrawNum + ")";
      } else {
        noteEl.textContent = "ညနေ 5:00 ထီပေါက်ချိန် ရေတွက်နေသည်";
      }
    }
  }

  function startCountdownLoop() {
    if (state.countdownTimer) {
      clearInterval(state.countdownTimer);
      state.countdownTimer = null;
    }
    updateEveningFiveCountdown();
    state.countdownTimer = setInterval(function () {
      var scr = document.getElementById("s7ScreenOverlay");
      if (!scr || scr.style.display === "none") return;
      syncBalanceFromLobby();
      var balEl = document.getElementById("s7WalletAmount");
      if (balEl) balEl.textContent = state.balance.toLocaleString("en-US") + " ကျပ်";
      updateEveningFiveCountdown();
    }, 1000);
  }

  function renderYesterdayNumber() {
    var el = document.getElementById("s7YesterdayNum");
    if (!el) return;
    var shownNum = (state.todayDraw && state.todayDraw.number)
      ? state.todayDraw.number
      : (state.yesterdayNumber || DEFAULT_YESTERDAY_NUMBER);
    el.textContent = escapeHtml(shownNum);
  }

  function getTicketStatusLabel(ticket) {
    return evaluateTicketForCurrentState(ticket, new Date());
  }

  function renderMyTicketsSection() {
    var wrap = document.getElementById("s7MyTicketsBox");
    if (!wrap) return;

    if (!state.myTickets || state.myTickets.length === 0) {
      wrap.innerHTML =
        '<div class="s7-empty-tickets">' +
        '  <div class="s7-empty-icon">🎟️</div>' +
        '  <div class="s7-empty-txt">ထိုးထားသည့် ထီလက်မှတ် မရှိသေးပါ။ အောက်က "ထီလက်မှတ်ဝယ်ရန်" ကို နှိပ်၍ ထီထိုးနိုင်ပါသည်။</div>' +
        '</div>';
      return;
    }

    var drawnToday = !!(state.drawnToday || (isPastFivePm(new Date()) && state.todayDraw && state.todayDraw.number));

    var rowsHtml = state.myTickets.map(function (t) {
      var statusHtml = getTicketStatusLabel(t);
      var plainStatus = statusHtml.replace(/<br\s*\/?>/gi, " ").trim();
      var isNotWon = plainStatus === "ထီမပေါက်ပါ";
      var statusClass = isNotWon ? "s7-ticket-status not-won" : "s7-ticket-status";
      return (
        '<div class="s7-ticket-card">' +
        '  <div class="s7-ticket-col">' +
        '    <div class="s7-ticket-head">ထီထိုးချိန်</div>' +
        '    <div class="s7-ticket-date">' + escapeHtml(t.dateStr || "") + '</div>' +
        '    <div class="s7-ticket-time">' + escapeHtml(t.timeStr || "") + '</div>' +
        '  </div>' +
        '  <div class="s7-ticket-col center">' +
        '    <div class="s7-ticket-head">ထီနံပါတ်</div>' +
        '    <div class="s7-ticket-num">' + escapeHtml(t.number || "") + '</div>' +
        '  </div>' +
        '  <div class="s7-ticket-col right">' +
        '    <div class="' + statusClass + '">' + statusHtml + '</div>' +
        '  </div>' +
        '</div>'
      );
    }).join("");

    wrap.innerHTML =
      '<div class="s7-section-label">ကျွန်ုပ်ထိုးထားသော ထီလက်မှတ်များ (' + state.myTickets.length + ')' + (drawnToday ? ' • ညနေ 5:00 ထွက်ပြီး' : '') + '</div>' +
      '<div class="s7-ticket-list">' + rowsHtml + '</div>';
  }

  function renderSevenDayResults() {
    var listEl = document.getElementById("s7SevenDayList");
    if (!listEl) return;

    var rows = Array.isArray(state.sevenDayResults) && state.sevenDayResults.length > 0
      ? state.sevenDayResults
      : buildDynamicSevenDayResults(new Date());

    listEl.innerHTML = rows.slice(0, 7).map(function (day) {
      var singleNum = day.number || (Array.isArray(day.numbers) ? day.numbers[0] : "");
      var isToday = Boolean(day.isTodayDraw);
      var badgeHtml = isToday ? '<span class="s7-today-tag">5:00 PM</span>' : '';
      return (
        '<div class="s7-day-row' + (isToday ? ' today-row' : '') + '">' +
        '  <div class="s7-day-date">' + escapeHtml(day.date || "") + badgeHtml + '</div>' +
        '  <div class="s7-res-ball">' + escapeHtml(singleNum || "") + '</div>' +
        '</div>'
      );
    }).join("");
  }

  function mergeTicketsPreservingAfterDraw(incomingTickets) {
    var localByNum = {};
    for (var i = 0; i < state.myTickets.length; i++) {
      var lt = state.myTickets[i];
      if (lt && lt.boughtAfterDraw) {
        localByNum[normalizeMathDigits(lt.number)] = lt;
      }
    }
    return (Array.isArray(incomingTickets) ? incomingTickets : []).map(function (tk) {
      var cleanN = normalizeMathDigits(tk && tk.number);
      var prevAfter = localByNum[cleanN];
      if (prevAfter) {
        var merged = Object.assign({}, tk, {
          boughtAfterDraw: true,
          dayKey: prevAfter.dayKey || tk.dayKey,
          nextDrawDayKey: prevAfter.nextDrawDayKey || getDayKeyAfterDays(prevAfter.dayKey || tk.dayKey, 1)
        });
        merged.status = evaluateTicketForCurrentState(merged, new Date());
        return merged;
      }
      return tk;
    });
  }

  function applyServerSnapshot(snap) {
    if (!snap || typeof snap !== "object") return;
    if (snap.userId) state.userId = String(snap.userId);
    if (typeof snap.drawnToday === "boolean") state.drawnToday = snap.drawnToday;
    if (snap.todayDraw !== undefined) state.todayDraw = snap.todayDraw;
    if (snap.yesterdayNumber) state.yesterdayNumber = String(snap.yesterdayNumber);
    if (Array.isArray(snap.sevenDayResults) && snap.sevenDayResults.length > 0) {
      state.sevenDayResults = snap.sevenDayResults.slice(0, 7);
    }
    if (Array.isArray(snap.myTickets)) {
      state.myTickets = mergeTicketsPreservingAfterDraw(snap.myTickets);
    }
    if (typeof snap.balance === "number" && !Number.isNaN(snap.balance)) {
      var localBal = syncBalanceFromLobby();
      applyBalanceToLobby(Math.max(localBal, snap.balance));
    }
    syncDailyFivePmSchedule(new Date());
    renderYesterdayNumber();
    renderMyTicketsSection();
    renderSevenDayResults();
    updateEveningFiveCountdown();
    validateTicketInput(false);
  }

  function fetchLotteryStateFromServer() {
    syncDailyFivePmSchedule(new Date());
    var uid = getActiveUserId();
    state.userId = uid;
    if (!/^https?:\/\//i.test(LOTTERY_SERVER_URL) || /localhost:3000/i.test(LOTTERY_SERVER_URL) && window.location.protocol !== "http:") {
      syncBalanceFromLobby();
      applyBalanceToLobby(state.balance);
      renderYesterdayNumber();
      renderMyTicketsSection();
      renderSevenDayResults();
      updateEveningFiveCountdown();
      return Promise.resolve(null);
    }
    var endpoint = LOTTERY_SERVER_URL + "/api/lottery/state?userId=" + encodeURIComponent(uid);

    if (typeof fetch !== "function") return Promise.resolve(null);
    return fetch(endpoint, { method: "GET", cache: "no-store" })
      .then(function (res) {
        if (!res.ok) throw new Error("HTTP " + res.status);
        return res.json();
      })
      .then(function (data) {
        if (data && data.ok) {
          applyServerSnapshot(data);
        }
        return data;
      })
      .catch(function () {
        syncBalanceFromLobby();
        applyBalanceToLobby(state.balance);
        renderYesterdayNumber();
        renderMyTicketsSection();
        renderSevenDayResults();
        updateEveningFiveCountdown();
        return null;
      });
  }

  function bindRealtimeSocketLottery() {
    if (state.socketBound) return;
    var sock = window.socket || window.ioSocket || null;
    if (!sock || typeof sock.on !== "function") return;

    state.socketBound = true;
    var uid = getActiveUserId();
    try {
      sock.emit("lottery:getState", { userId: uid });
    } catch (e) {}

    sock.on("lottery:state", function (payload) {
      applyServerSnapshot(payload);
    });

    sock.on("lottery:draw", function (drawPayload) {
      if (!drawPayload) return;
      state.drawnToday = Boolean(drawPayload.drawnToday);
      if (drawPayload.todayDraw !== undefined) state.todayDraw = drawPayload.todayDraw;
      if (drawPayload.yesterdayNumber) state.yesterdayNumber = String(drawPayload.yesterdayNumber);
      if (Array.isArray(drawPayload.sevenDayResults) && drawPayload.sevenDayResults.length > 0) {
        state.sevenDayResults = drawPayload.sevenDayResults.slice(0, 7);
      }
      syncDailyFivePmSchedule(new Date());
      renderYesterdayNumber();
      renderSevenDayResults();
      updateEveningFiveCountdown();
      fetchLotteryStateFromServer();
    });

    sock.on("wallet:sync", function (wPayload) {
      if (wPayload && typeof wPayload.balance === "number" && !Number.isNaN(wPayload.balance)) {
        applyBalanceToLobby(wPayload.balance);
      }
    });
  }

  function startBackgroundServerSync() {
    if (state.syncTimer) {
      clearInterval(state.syncTimer);
      state.syncTimer = null;
    }
    syncDailyFivePmSchedule(new Date());
    fetchLotteryStateFromServer();
    bindRealtimeSocketLottery();

    state.syncTimer = setInterval(function () {
      syncDailyFivePmSchedule(new Date());
      bindRealtimeSocketLottery();
      var scr = document.getElementById("s7ScreenOverlay");
      if (!scr || scr.style.display === "none") return;
      syncBalanceFromLobby();
      applyBalanceToLobby(state.balance);
    }, 5000);
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function buildBuyModalHtml() {
    return (
      '<div class="s7-modal-box">' +
      '  <div class="s7-modal-top">' +
      '    <div class="s7-modal-header">ထီလက်မှတ် စည်းကမ်းချက် (၄) ချက်</div>' +
      '    <button type="button" class="s7-modal-close" id="s7CloseBuyBtn">&times;</button>' +
      '  </div>' +
      '  <div class="s7-rules-box">' +
      '    <div>1. ထီပေါက်စဉ် နံပက်များကို ညနေ <span class="s7-rule-hl">5:00</span> တိုင် အမြဲ တင်ပေးနေတာ ဖြစ်ပါတယ်</div>' +
      '    <div>2. ဒီလက်မှတ် ဖိုးကျသင့်ငွေ <span class="s7-rule-hl">1000ks</span></div>' +
      '    <div>3. နံပက် <span class="s7-rule-hl">8</span> လုံးလုံးတူရင် ထီပေါက်ဆု <span class="s7-rule-prize">500000</span> ရပါမည်</div>' +
      '    <div>4. ထီပေါက်သူများကို ညနေ <span class="s7-rule-hl">5:00</span> အချိန်တိုင်းကြော်ငြာပြီး <span class="s7-rule-hl">5:05</span> မှာ ဆုကြေးများကို အကောင့်ထဲ တိုက်ရိုက် ထည့်ပေးပါမည်။</div>' +
      '  </div>' +
      '  <div class="s7-input-wrap">' +
      '    <label class="s7-input-lbl" for="s7TicketInput">ထီထိုးရန် ထီနံပက် (၈ လုံး) ရေးပါ 📃</label>' +
      '    <input type="text" id="s7TicketInput" inputmode="numeric" maxlength="8" placeholder="12345678" autocomplete="off" />' +
      '    <div id="s7DuplicateError"></div>' +
      '  </div>' +
      '  <button type="button" id="s7ConfirmBuyBtn">အတည်ပြု 1000</button>' +
      '</div>'
    );
  }

  function openBuyModal(ev) {
    var nowTs = Date.now();
    if (nowTs - (state.lastBuyOpenTs || 0) < 200) return;
    state.lastBuyOpenTs = nowTs;

    if (ev && typeof ev.preventDefault === "function") ev.preventDefault();
    if (ev && typeof ev.stopPropagation === "function") ev.stopPropagation();

    ensureLotteryUI();
    syncBalanceFromLobby();
    applyBalanceToLobby(state.balance);

    var modal = document.getElementById("s7BuyModal");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "s7BuyModal";
      document.body.appendChild(modal);
    }

    modal.innerHTML = buildBuyModalHtml();
    document.body.appendChild(modal);
    showFlexImportant(modal);
    setModalErrorText("");

    var box = modal.querySelector(".s7-modal-box");
    if (box) {
      box.addEventListener("click", function (e) { e.stopPropagation(); }, true);
    }

    var closeBtn = document.getElementById("s7CloseBuyBtn");
    if (closeBtn) {
      closeBtn.addEventListener("click", function (e) {
        e.preventDefault();
        e.stopPropagation();
        closeBuyModal(e);
      }, true);
    }

    var input = document.getElementById("s7TicketInput");
    if (input) {
      input.value = "";
      input.addEventListener("input", function () {
        validateTicketInput(false);
      }, true);
    }

    var confirmBtn = document.getElementById("s7ConfirmBuyBtn");
    if (confirmBtn) {
      confirmBtn.addEventListener("click", function (e) {
        confirmBuyTicket(e);
      }, true);
    }

    modal.addEventListener("click", function (e) {
      if (e.target === modal) {
        closeBuyModal(e);
      }
    }, true);

    validateTicketInput(false);
  }

  function closeBuyModal(ev) {
    if (ev && typeof ev.preventDefault === "function") ev.preventDefault();
    if (ev && typeof ev.stopPropagation === "function") ev.stopPropagation();
    var modal = document.getElementById("s7BuyModal");
    if (modal) hideImportant(modal);
  }

  window.openS7BuyModal = openBuyModal;
  window.closeS7BuyModal = closeBuyModal;
  window.confirmS7BuyTicket = confirmBuyTicket;

  function createNewTicketRecord(uid, numberStr, nowDate) {
    var now = nowDate || new Date();
    var meta = getTodayKeyAndDisplay(now);
    var hr12 = now.getHours() % 12;
    if (hr12 === 0) hr12 = 12;
    var alreadyDrawnToday = !!(state.drawnToday || isPastFivePm(now));

    return {
      id: "LKT_" + Date.now() + "_" + Math.floor(100 + Math.random() * 900),
      userId: uid,
      number: numberStr,
      dateStr: now.getDate() + "." + (now.getMonth() + 1) + "." + now.getFullYear() + ".",
      timeStr: hr12 + ":" + pad2(now.getMinutes()),
      dayKey: meta.dayKey,
      boughtAfterDraw: alreadyDrawnToday,
      nextDrawDayKey: alreadyDrawnToday ? getDayKeyAfterDays(meta.dayKey, 1) : meta.dayKey,
      status: "ထီပေါက်ရန်<br>စောင့်ဆိုင်းနေသည်"
    };
  }

  function finalizeLocalPurchase(check, currentBalance) {
    var uid = getActiveUserId();
    var nowPurchase = new Date();
    var localTicket = createNewTicketRecord(uid, check.number, nowPurchase);

    applyBalanceToLobby(currentBalance - TICKET_PRICE);
    recordLotteryBetTurnover(TICKET_PRICE, uid);
    state.myTickets.unshift(localTicket);

    syncDailyFivePmSchedule(new Date());
    playSuccessChime();
    closeBuyModal();
    renderYesterdayNumber();
    renderMyTicketsSection();
    renderSevenDayResults();
    validateTicketInput(false);

    var scr = document.getElementById("s7ScreenOverlay");
    if (scr) {
      showFlexImportant(scr);
      scr.scrollTop = 0;
    }
  }

  function confirmBuyTicket(ev) {
    if (ev && typeof ev.preventDefault === "function") ev.preventDefault();
    if (ev && typeof ev.stopPropagation === "function") ev.stopPropagation();
    if (typeof ev !== "undefined" && ev && typeof ev.stopImmediatePropagation === "function") {
      ev.stopImmediatePropagation();
    }
    if (state.isSubmitting) return;

    var check = validateTicketInput(true);
    if (!check.ok) {
      playTone(260, 0.12, 0.06);
      return;
    }

    var currentBal = syncBalanceFromLobby();
    if (currentBal < TICKET_PRICE) {
      playTone(260, 0.12, 0.06);
      setModalErrorText("လက်ကျန်ငွေ မလုံလောက်ပါ");
      alert("လက်ကျန်ငွေ မလုံလောက်ပါ");
      return;
    }

    state.isSubmitting = true;
    validateTicketInput(false);

    var uid = getActiveUserId();

    if (!/^https?:\/\//i.test(LOTTERY_SERVER_URL) || (/localhost:3000/i.test(LOTTERY_SERVER_URL) && window.location.protocol !== "http:")) {
      state.isSubmitting = false;
      finalizeLocalPurchase(check, currentBal);
      return;
    }

    fetch(LOTTERY_SERVER_URL + "/api/lottery/buy", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        userId: uid,
        number: check.number
      })
    })
      .then(function (res) {
        if (!res.ok) throw new Error("HTTP " + res.status);
        return res.json();
      })
      .then(function (data) {
        state.isSubmitting = false;
        validateTicketInput(false);

        if (!data || !data.ok) {
          var msg = (data && data.message) || "လက်ကျန်ငွေ မလုံလောက်ပါ";
          setModalErrorText(msg);
          alert(msg);
          playTone(260, 0.12, 0.06);
          return;
        }

        playSuccessChime();
        closeBuyModal();
        recordLotteryBetTurnover(TICKET_PRICE, uid);

        if (data.snapshot) {
          applyServerSnapshot(data.snapshot);
        } else {
          if (typeof data.balance === "number") applyBalanceToLobby(data.balance);
          else applyBalanceToLobby(currentBal - TICKET_PRICE);
          var nowPurchase = new Date();
          var localTicket = createNewTicketRecord(uid, check.number, nowPurchase);
          state.myTickets.unshift(Object.assign({}, localTicket, data.ticket || {}, {
            boughtAfterDraw: localTicket.boughtAfterDraw,
            dayKey: localTicket.dayKey,
            nextDrawDayKey: localTicket.nextDrawDayKey
          }));
          syncDailyFivePmSchedule(new Date());
          renderMyTicketsSection();
        }

        var scr = document.getElementById("s7ScreenOverlay");
        if (scr) {
          showFlexImportant(scr);
          scr.scrollTop = 0;
        }
      })
      .catch(function () {
        state.isSubmitting = false;
        var recheckBal = syncBalanceFromLobby();
        if (recheckBal < TICKET_PRICE) {
          setModalErrorText("လက်ကျန်ငွေ မလုံလောက်ပါ");
          alert("လက်ကျန်ငွေ မလုံလောက်ပါ");
          playTone(260, 0.12, 0.06);
          return;
        }
        finalizeLocalPurchase(check, recheckBal);
      });
  }

  function ensureLotteryUI() {
    if (!document.getElementById("s7LotteryStyle")) {
      var st = document.createElement("style");
      st.id = "s7LotteryStyle";
      st.textContent = [
        "#s7LoadingOverlay{position:fixed;inset:0;z-index:2147483647;display:none;flex-direction:column;align-items:center;justify-content:center;background:radial-gradient(circle at top,#3b0d1e,#09050d 78%);color:#fff;font-family:sans-serif;}",
        ".s7-load-title{font-size:23px;font-weight:900;color:#fde047;margin-bottom:8px;letter-spacing:0.8px;}",
        ".s7-load-sub{font-size:13px;color:#fecdd3;margin-bottom:18px;}",
        ".s7-load-bar{width:76%;max-width:300px;height:12px;background:rgba(255,255,255,0.14);border-radius:999px;overflow:hidden;border:1px solid rgba(250,204,21,0.65);}",
        ".s7-load-fill{height:100%;width:0%;background:linear-gradient(90deg,#fb7185,#facc15);transition:width 0.04s linear;}",
        ".s7-load-pct{margin-top:10px;font-size:18px;font-weight:900;color:#fde047;}",

        "#s7ScreenOverlay{position:fixed;inset:0;z-index:2147483645;display:none;flex-direction:column;align-items:center;background:radial-gradient(circle at 50% 12%,#4c0519,#1a0612 58%,#07040a 100%);color:#fff;font-family:sans-serif;padding:12px 14px 32px;box-sizing:border-box;overflow-y:auto;gap:11px;pointer-events:auto;}",
        ".s7-topbar{width:100%;max-width:420px;display:flex;align-items:center;justify-content:space-between;flex-shrink:0;}",
        ".s7-top-left{display:flex;align-items:center;gap:10px;}",
        ".s7-back-btn{width:36px;height:36px;border-radius:50%;border:1.5px solid rgba(253,164,175,0.55);background:rgba(30,10,20,0.85);color:#ffe4e6;font-size:20px;font-weight:900;cursor:pointer;display:flex;align-items:center;justify-content:center;touch-action:manipulation;}",
        ".s7-title{font-size:19px;font-weight:900;color:#fde047;}",
        ".s7-wallet-pill{padding:6px 11px;border-radius:999px;background:rgba(24,11,4,0.92);border:1.5px solid #f59e0b;color:#fde047;font-size:12px;font-weight:900;}",

        ".s7-hero-card{width:100%;max-width:400px;background:linear-gradient(180deg,#2a0d1b,#140710);border:2.5px solid #f59e0b;box-shadow:inset 0 0 0 1.5px rgba(254,240,138,0.45),0 12px 26px rgba(0,0,0,0.65);border-radius:20px;padding:14px 13px;box-sizing:border-box;flex-shrink:0;text-align:center;}",
        ".s7-hero-heading{text-align:center;font-size:16px;font-weight:900;color:#fde047;margin-bottom:10px;letter-spacing:0.4px;}",
        "#s7YesterdayNum{background:rgba(12,5,10,0.92);border:2px solid #facc15;border-radius:14px;padding:12px 10px;text-align:center;font-size:24px;font-weight:900;letter-spacing:3px;color:#4ade80;box-shadow:inset 0 2px 10px rgba(0,0,0,0.55),0 0 16px rgba(250,204,21,0.2);}",

        ".s7-timer-card{width:100%;max-width:400px;background:linear-gradient(180deg,#1e0b16,#10060c);border:1.5px solid rgba(251,113,133,0.65);border-radius:16px;padding:12px 14px;text-align:center;box-sizing:border-box;flex-shrink:0;}",
        ".s7-timer-sub{font-size:12.5px;font-weight:800;color:#fecdd3;margin-bottom:6px;}",
        "#s7CountdownClock{font-size:28px;font-weight:900;letter-spacing:2px;color:#4ade80;text-shadow:0 0 14px rgba(74,222,128,0.35);}",
        ".s7-timer-note{margin-top:4px;font-size:11.5px;color:#fde047;font-weight:700;}",

        "#s7OpenBuyBtn{width:100%;max-width:400px;height:50px;border-radius:15px;border:2px solid #fde047;background:linear-gradient(180deg,#f43f5e,#9f1239);color:#ffffff;font-size:17px;font-weight:900;letter-spacing:0.6px;cursor:pointer;box-shadow:0 6px 0 #680a24,0 12px 22px rgba(0,0,0,0.55);flex-shrink:0;touch-action:manipulation;position:relative;z-index:20;}",
        "#s7OpenBuyBtn:active{transform:translateY(3px);}",

        "#s7MyTicketsBox{width:100%;max-width:400px;display:flex;flex-direction:column;gap:8px;flex-shrink:0;}",
        ".s7-section-label{font-size:12.5px;font-weight:900;color:#fde047;padding-left:2px;}",
        ".s7-empty-tickets{background:rgba(24,10,18,0.82);border:1px dashed rgba(251,191,36,0.45);border-radius:15px;padding:14px 12px;text-align:center;}",
        ".s7-empty-icon{font-size:20px;margin-bottom:4px;}",
        ".s7-empty-txt{font-size:12px;color:#fecdd3;line-height:1.45;}",

        ".s7-ticket-list{display:flex;flex-direction:column;gap:8px;}",
        ".s7-ticket-card{background:linear-gradient(135deg,#2d1020,#160811);border:1.5px solid #f59e0b;box-shadow:0 8px 18px rgba(0,0,0,0.5);border-radius:16px;padding:11px 12px;display:grid;grid-template-columns:0.95fr 1.15fr 1.1fr;align-items:center;gap:6px;}",
        ".s7-ticket-col.center{text-align:center;border-left:1px solid rgba(253,164,175,0.22);border-right:1px solid rgba(253,164,175,0.22);padding:0 6px;}",
        ".s7-ticket-col.right{text-align:right;}",
        ".s7-ticket-head{font-size:10.5px;font-weight:800;color:#fecdd3;margin-bottom:3px;}",
        ".s7-ticket-date{font-size:11.5px;font-weight:800;color:#ffffff;}",
        ".s7-ticket-time{font-size:11.5px;font-weight:900;color:#fde047;margin-top:1px;}",
        ".s7-ticket-num{font-size:15px;font-weight:900;letter-spacing:0.8px;color:#4ade80;}",
        ".s7-ticket-status{font-size:11px;font-weight:900;line-height:1.35;color:#fde047;background:rgba(245,158,11,0.14);border:1px solid rgba(250,204,21,0.45);border-radius:10px;padding:5px 6px;display:inline-block;}",
        ".s7-ticket-status.not-won{color:#fda4af;background:rgba(225,29,72,0.18);border-color:rgba(251,113,133,0.55);}",

        ".s7-history-card{width:100%;max-width:400px;background:linear-gradient(180deg,#240c18,#12060c);border:2px solid rgba(251,191,36,0.75);border-radius:18px;padding:12px;box-sizing:border-box;flex-shrink:0;}",
        ".s7-history-title{font-size:14.5px;font-weight:900;color:#fde047;text-align:center;margin-bottom:10px;}",
        ".s7-seven-day-list{display:flex;flex-direction:column;gap:7px;}",
        ".s7-day-row{background:rgba(13,5,10,0.85);border:1px solid rgba(251,113,133,0.35);border-radius:12px;padding:9px 12px;display:flex;align-items:center;justify-content:space-between;gap:8px;}",
        ".s7-day-row.today-row{border-color:#4ade80;background:rgba(20,83,45,0.28);}",
        ".s7-day-date{font-size:12px;font-weight:900;color:#fecdd3;display:flex;align-items:center;gap:6px;}",
        ".s7-today-tag{font-size:10px;font-weight:900;color:#4ade80;background:rgba(74,222,128,0.14);border:1px solid rgba(74,222,128,0.45);border-radius:6px;padding:1px 5px;}",
        ".s7-res-ball{padding:5px 11px;border-radius:9px;background:rgba(245,158,11,0.16);border:1px solid rgba(250,204,21,0.55);color:#fde047;font-size:14px;font-weight:900;letter-spacing:1.4px;}",

        "#s7BuyModal{position:fixed;inset:0;z-index:2147483647;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,0.82);padding:14px;box-sizing:border-box;overflow-y:auto;pointer-events:auto;}",
        ".s7-modal-box{width:100%;max-width:390px;max-height:92vh;overflow-y:auto;border-radius:20px;background:linear-gradient(180deg,#290b18,#13060d);border:2.5px solid #f59e0b;box-shadow:0 18px 40px rgba(0,0,0,0.85);padding:16px 15px 18px;box-sizing:border-box;color:#fff;}",
        ".s7-modal-top{display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;}",
        ".s7-modal-header{font-size:15px;font-weight:900;color:#fde047;line-height:1.35;}",
        ".s7-modal-close{width:30px;height:30px;border-radius:50%;border:1px solid rgba(253,164,175,0.5);background:rgba(255,255,255,0.08);color:#fff;font-size:16px;font-weight:900;cursor:pointer;flex-shrink:0;}",
        ".s7-rules-box{background:rgba(12,5,10,0.82);border:1px solid rgba(251,191,36,0.4);border-radius:14px;padding:11px 12px;font-size:12.5px;line-height:1.58;color:#f8fafc;display:flex;flex-direction:column;gap:6px;}",
        ".s7-rule-hl{color:#fde047;font-weight:900;}",
        ".s7-rule-prize{color:#4ade80;font-weight:900;}",

        ".s7-input-wrap{margin-top:12px;}",
        ".s7-input-lbl{display:block;font-size:13px;font-weight:900;color:#fde047;margin-bottom:6px;}",
        "#s7TicketInput{width:100%;height:46px;border-radius:12px;border:2px solid #f59e0b;background:#0b0509;color:#ffffff;font-size:18px;font-weight:900;letter-spacing:2.5px;text-align:center;box-sizing:border-box;outline:none;}",
        "#s7TicketInput:focus{border-color:#4ade80;box-shadow:0 0 0 2px rgba(74,222,128,0.25);}",
        "#s7DuplicateError{display:none;margin-top:7px;padding:7px 10px;border-radius:10px;background:rgba(220,38,38,0.18);border:1px solid #f87171;color:#ff4d4d;font-size:12.5px;font-weight:900;text-align:center;}",

        "#s7ConfirmBuyBtn{margin-top:14px;width:100%;height:48px;border-radius:14px;border:2px solid #fde047;background:linear-gradient(180deg,#22c55e,#15803d);color:#ffffff;font-size:16px;font-weight:900;cursor:pointer;box-shadow:0 6px 16px rgba(21,128,61,0.45);}",
        "#s7ConfirmBuyBtn.blocked{opacity:0.48;cursor:not-allowed;}"
      ].join("");
      document.head.appendChild(st);
    }

    if (!document.getElementById("s7LoadingOverlay")) {
      var ld = document.createElement("div");
      ld.id = "s7LoadingOverlay";
      ld.innerHTML =
        '<div class="s7-load-title">' + escapeHtml(SLOT7_LABEL_TEXT) + '</div>' +
        '<div class="s7-load-sub">ထီဂိမ်းမျက်နှာပြင် ဖွင့်နေပါသည်...</div>' +
        '<div class="s7-load-bar"><div class="s7-load-fill" id="s7LoadFill"></div></div>' +
        '<div class="s7-load-pct" id="s7LoadPct">1%</div>';
      document.body.appendChild(ld);
    }

    if (!document.getElementById("s7BuyModal")) {
      var bm = document.createElement("div");
      bm.id = "s7BuyModal";
      bm.innerHTML = buildBuyModalHtml();
      document.body.appendChild(bm);
    }

    var scr = document.getElementById("s7ScreenOverlay");
    if (scr && scr.querySelector("#s7OpenBuyBtn")) {
      syncDailyFivePmSchedule(new Date());
      syncBalanceFromLobby();
      applyBalanceToLobby(state.balance);
      renderYesterdayNumber();
      renderMyTicketsSection();
      renderSevenDayResults();
      startCountdownLoop();
      return scr;
    }
    if (scr) scr.remove();

    scr = document.createElement("div");
    scr.id = "s7ScreenOverlay";
    scr.innerHTML =
      '<div class="s7-topbar">' +
      '  <div class="s7-top-left">' +
      '    <button type="button" class="s7-back-btn" id="s7BackBtn">&lt;</button>' +
      '    <div class="s7-title">' + escapeHtml(SLOT7_LABEL_TEXT) + '</div>' +
      '  </div>' +
      '  <div class="s7-wallet-pill" id="s7WalletAmount">0 ကျပ်</div>' +
      '</div>' +

      '<div class="s7-hero-card">' +
      '  <div class="s7-hero-heading">မနေ့က ထွက်တဲ့ ထီနံပက်</div>' +
      '  <div id="s7YesterdayNum">' + escapeHtml(state.yesterdayNumber) + '</div>' +
      '</div>' +

      '<div class="s7-timer-card">' +
      '  <div class="s7-timer-sub">ညနေ 5 နာရီတိုင်း ထီပေါက်တဲ့ နံပက် ပေါ်တယ်</div>' +
      '  <div id="s7CountdownClock">01:45:57</div>' +
      '  <div class="s7-timer-note" id="s7TimerNote">ညနေ 5:00 ထီပေါက်ချိန် ရေတွက်နေသည်</div>' +
      '</div>' +

      '<button type="button" id="s7OpenBuyBtn">ထီလက်မှတ်ဝယ်ရန်</button>' +

      '<div id="s7MyTicketsBox"></div>' +

      '<div class="s7-history-card">' +
      '  <div class="s7-history-title">7ရက် အတွင်း ထီပေါက်စဉ်နံပက် များ</div>' +
      '  <div class="s7-seven-day-list" id="s7SevenDayList"></div>' +
      '</div>';

    document.body.appendChild(scr);

    syncDailyFivePmSchedule(new Date());
    syncBalanceFromLobby();
    applyBalanceToLobby(state.balance);
    renderYesterdayNumber();
    renderMyTicketsSection();
    renderSevenDayResults();
    startCountdownLoop();
    return scr;
  }

  function applySmallFooterLabel(footerEl) {
    if (!footerEl) return;
    footerEl.style.setProperty("height", "26px", "important");
    footerEl.style.setProperty("min-height", "26px", "important");
    footerEl.style.setProperty("max-height", "26px", "important");
    footerEl.style.setProperty("flex", "0 0 26px", "important");
    footerEl.style.setProperty("padding", "0 6px", "important");
    footerEl.style.setProperty("display", "flex", "important");
    footerEl.style.setProperty("align-items", "center", "important");
    footerEl.style.setProperty("justify-content", "center", "important");
    footerEl.style.setProperty("font-size", "12px", "important");
    footerEl.style.setProperty("font-weight", "800", "important");
    footerEl.style.setProperty("line-height", "1", "important");
    footerEl.style.setProperty("overflow", "hidden", "important");

    var innerTextTargets = footerEl.querySelectorAll("span, div, p, strong, b, label");
    if (innerTextTargets.length > 0) {
      for (var k = 0; k < innerTextTargets.length; k++) {
        var tNode = innerTextTargets[k];
        if (!tNode.children || tNode.children.length === 0) {
          if (tNode.textContent !== SLOT7_LABEL_TEXT) {
            tNode.textContent = SLOT7_LABEL_TEXT;
          }
          tNode.style.setProperty("font-size", "12px", "important");
          tNode.style.setProperty("line-height", "1", "important");
          tNode.style.setProperty("margin", "0", "important");
          tNode.style.setProperty("padding", "0", "important");
        }
      }
    } else if (footerEl.textContent !== SLOT7_LABEL_TEXT) {
      footerEl.textContent = SLOT7_LABEL_TEXT;
    }
  }

  function shrinkFooterAndExpandImage(card) {
    if (!card) return;
    card.setAttribute("data-slot", "7");
    card.style.cursor = "pointer";
    card.style.overflow = "hidden";
    card.style.position = "relative";
    card.style.display = "flex";
    card.style.flexDirection = "column";

    var children = Array.prototype.slice.call(card.children || []);
    for (var i = 0; i < children.length; i++) {
      var ch = children[i];
      if (ch.classList && ch.classList.contains("s7-card-label")) {
        ch.style.setProperty("display", "none", "important");
        continue;
      }
      var hasImg = ch.tagName === "IMG" || (ch.querySelector && ch.querySelector("img"));
      if (hasImg) {
        ch.style.setProperty("flex", "1 1 auto", "important");
        ch.style.setProperty("width", "100%", "important");
        ch.style.setProperty("min-height", "0", "important");
        ch.style.setProperty("overflow", "hidden", "important");
        ch.style.setProperty("display", "flex", "important");
        ch.style.setProperty("align-items", "center", "important");
        ch.style.setProperty("justify-content", "center", "important");
      } else {
        applySmallFooterLabel(ch);
      }
    }

    var imgs = card.querySelectorAll("img");
    for (var j = 0; j < imgs.length; j++) {
      var img = imgs[j];
      if (SLOT7_IMAGE_URL && !img.getAttribute("data-s7-img-applied")) {
        img.setAttribute("data-s7-img-applied", "1");
        img.src = SLOT7_IMAGE_URL;
      }
      img.style.setProperty("width", "100%", "important");
      img.style.setProperty("height", "100%", "important");
      img.style.setProperty("max-width", "100%", "important");
      img.style.setProperty("max-height", "100%", "important");
      img.style.setProperty("object-fit", "contain", "important");
      img.style.setProperty("display", "block", "important");
    }
  }

  function resolveEl(target) {
    if (!target) return null;
    if (target.nodeType === 1) return target;
    return target.parentElement || null;
  }

  function isBuyButtonEl(el) {
    if (!el || !el.closest) return false;
    if (el.closest("#s7OpenBuyBtn")) return true;
    var btn = el.closest("button, div, a, span");
    if (btn && !btn.closest("#s7BuyModal")) {
      var txt = String(btn.textContent || "").replace(/\s+/g, " ").trim();
      if (txt === "ထီလက်မှတ်ဝယ်ရန်" || txt === "ထီလက်မှတ်ဝယ်ယူရန်") return true;
    }
    return false;
  }

  function matchesSlot7Card(el) {
    if (!el || !el.closest) return null;
    if (isBuyButtonEl(el)) return null;
    var direct = el.closest('[data-slot="7"], [data-slot-id="7"], [data-slot-name="Slot 7"]');
    if (direct && !direct.closest("#s7ScreenOverlay, #s7BuyModal, #s7LoadingOverlay")) {
      return direct;
    }

    var card = el.closest(".yd245-10slot-card, .game-card-item-v2, .slot-card, .slot-item, .game-card, .card");
    if (card && !card.closest("#s7ScreenOverlay, #s7BuyModal, #s7LoadingOverlay")) {
      var cTxt = String(card.textContent || "").replace(/\s+/g, " ").trim();
      if (cTxt.length <= 45 && (/\bSLOT\s*7\b/i.test(cTxt) || /စလော့ဂိမ်း\s*၇/.test(cTxt) || /ဂိမ်း\s*၇/.test(cTxt) || cTxt.indexOf(SLOT7_LABEL_TEXT) !== -1)) {
        return card;
      }
    }

    var leaf = el.closest("div, span, p, button, a, li");
    if (leaf && !leaf.closest("#s7ScreenOverlay, #s7BuyModal, #s7LoadingOverlay")) {
      var lTxt = String(leaf.textContent || "").replace(/\s+/g, " ").trim();
      if (lTxt.length > 0 && lTxt.length <= 35 && (lTxt === SLOT7_LABEL_TEXT || /\bSLOT\s*7\b/i.test(lTxt) || /စလော့ဂိမ်း\s*၇/.test(lTxt))) {
        return leaf.closest(".yd245-10slot-card, .game-card-item-v2, .slot-card, .slot-item, .game-card, .card") || leaf;
      }
    }
    return null;
  }

  function stopEv(e) {
    if (!e) return;
    e.preventDefault();
    e.stopPropagation();
    if (typeof e.stopImmediatePropagation === "function") {
      e.stopImmediatePropagation();
    }
  }

  function handleClick(e) {
    var el = resolveEl(e.target);
    if (!el || !el.closest) return;

    if (el.closest("#s7ConfirmBuyBtn")) {
      stopEv(e);
      confirmBuyTicket(e);
      return;
    }

    if (el.closest("#s7CloseBuyBtn")) {
      stopEv(e);
      closeBuyModal(e);
      return;
    }

    if (isBuyButtonEl(el)) {
      stopEv(e);
      openBuyModal(e);
      return;
    }

    var scr = document.getElementById("s7ScreenOverlay");
    if (scr && scr.contains(el)) {
      if (el.closest("#s7BackBtn")) {
        stopEv(e);
        closeBuyModal();
        hideImportant(scr);
        return;
      }
    }

    var slot7Target = matchesSlot7Card(el);
    if (slot7Target) {
      stopEv(e);
      openSlot7Lottery();
    }
  }

  function openSlot7Lottery() {
    var now = Date.now();
    if (state.loaderTimer) return;
    if (now - (state.lastOpenTs || 0) < 350) return;
    state.lastOpenTs = now;

    var scr = ensureLotteryUI();
    var ld = document.getElementById("s7LoadingOverlay");
    var fill = document.getElementById("s7LoadFill");
    var pct = document.getElementById("s7LoadPct");

    hideImportant(scr);
    hideImportant(document.getElementById("s7BuyModal"));
    hideImportant(document.getElementById("s6ScreenOverlay"));
    hideImportant(document.getElementById("s6LoadingOverlay"));
    hideImportant(document.getElementById("sicboGameOverlay"));
    hideImportant(document.getElementById("sbLoadingOverlay"));
    if (!ld) {
      if (scr) showFlexImportant(scr);
      return;
    }

    var count = 1;
    if (fill) fill.style.width = "1%";
    if (pct) pct.textContent = "1%";
    showFlexImportant(ld);

    state.loaderTimer = setInterval(function () {
      count += 2;
      if (count >= 100) count = 100;
      if (fill) fill.style.width = count + "%";
      if (pct) pct.textContent = count + "%";

      if (count >= 100) {
        clearInterval(state.loaderTimer);
        state.loaderTimer = null;
        setTimeout(function () {
          hideImportant(ld);
          syncDailyFivePmSchedule(new Date());
          syncBalanceFromLobby();
          applyBalanceToLobby(state.balance);
          renderYesterdayNumber();
          renderMyTicketsSection();
          renderSevenDayResults();
          startCountdownLoop();
          if (scr) {
            showFlexImportant(scr);
            scr.scrollTop = 0;
          }
        }, 160);
      }
    }, 25);
  }

  function bindAndStyleSlot7() {
    var directCards = document.querySelectorAll('[data-slot="7"], [data-slot-id="7"], [data-slot-name="Slot 7"]');
    for (var i = 0; i < directCards.length; i++) {
      var card = directCards[i];
      if (card.closest("#s7ScreenOverlay, #s7BuyModal, #s7LoadingOverlay")) continue;
      shrinkFooterAndExpandImage(card);
      if (!card.getAttribute("data-7slot-bound-full")) {
        card.setAttribute("data-7slot-bound-full", "1");
        card.addEventListener("pointerdown", function (e) {
          stopEv(e);
          openSlot7Lottery();
        }, true);
        card.addEventListener("click", function (e) {
          stopEv(e);
          openSlot7Lottery();
        }, true);
      }
    }
  }

  function installDomObserver() {
    if (window.__S7_LOBBY_OBSERVER__ || typeof MutationObserver !== "function") return;
    window.__S7_LOBBY_OBSERVER__ = new MutationObserver(function () {
      bindAndStyleSlot7();
    });
    window.__S7_LOBBY_OBSERVER__.observe(document.documentElement || document.body, {
      childList: true,
      subtree: true
    });
  }

  window.addEventListener("yd245:balance-updated", function (ev) {
    var d = ev && ev.detail ? ev.detail : {};
    var n = parseNumSafe(d.balance);
    if (!isNaN(n)) {
      state.balance = Math.max(0, Math.round(n));
      var balEl = document.getElementById("s7WalletAmount");
      if (balEl) balEl.textContent = state.balance.toLocaleString("en-US") + " ကျပ်";
    }
  });

  if (!window.__S7_LOTTERY_CLICK_BOUND__) {
    window.__S7_LOTTERY_CLICK_BOUND__ = true;
    window.addEventListener("click", handleClick, true);
  }

  window.YD245LotterySlot7 = {
    open: openSlot7Lottery,
    openBuy: openBuyModal,
    closeBuy: closeBuyModal,
    buy: confirmBuyTicket,
    refresh: fetchLotteryStateFromServer,
    grandPrize: GRAND_PRIZE
  };
  window.openSlot7Lottery = openSlot7Lottery;
  window.openSlot7 = openSlot7Lottery;
  window.startSlot7 = openSlot7Lottery;
  window.launchSlot7 = openSlot7Lottery;
  window.initSlot7 = openSlot7Lottery;

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () {
      ensureLotteryUI();
      bindAndStyleSlot7();
      installDomObserver();
      startBackgroundServerSync();
    });
  } else {
    ensureLotteryUI();
    bindAndStyleSlot7();
    installDomObserver();
    startBackgroundServerSync();
  }

  setInterval(bindAndStyleSlot7, 400);
})();
