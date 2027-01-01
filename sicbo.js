(function () {
  var MAX_BET = 100000;
  var COMMISSION_RATE = 0.03;
  var LOW_BAL_MSG = "လက်ကျန်ငွေ မလုံလောက်ပါ";
  var BONUS_LOCK_MSG = "ငွေသွင်းပြီးမှ ဘောနပ်စ် 2999 ကို လောင်းနိုင်ပါမည်";

  var CHIP_LEVELS = [500, 1000, 5000, 10000, 50000, 60000, 70000, 80000, 90000, 100000];
  var NUM_PAYOUTS = { 2: 26, 3: 12, 4: 8, 5: 6, 6: 5, 8: 5, 9: 6, 10: 8, 11: 12, 12: 26 };
  var BOT_IDS = [
    "***586", "***214", "***739", "***902", "***445", "***817", "***361", "***694",
    "***128", "***503", "***640", "***971", "***284", "***752", "***319", "***865"
  ];
  var BOT_CELLS = [
    "DOWN_2_6", "DOWN_2_6", "SUM_7", "UP_8_12", "UP_8_12",
    "EXACT_2", "EXACT_3", "EXACT_4", "EXACT_5", "EXACT_6",
    "EXACT_8", "EXACT_9", "EXACT_10", "EXACT_11", "EXACT_12"
  ];
  var BOT_WEIGHTED_CHIPS = [
    500, 500, 500, 500, 500, 500,
    1000, 1000, 1000, 1000, 1000,
    5000, 5000, 5000, 5000,
    10000, 10000,
    50000,
    70000,
    80000,
    100000
  ];

  var CHIP_STYLES = {
    500:    { bg: "#2563eb", border: "#93c5fd", text: "#ffffff" },
    1000:   { bg: "#16a34a", border: "#86efac", text: "#ffffff" },
    5000:   { bg: "#dc2626", border: "#fca5a5", text: "#ffffff" },
    10000:  { bg: "#9333ea", border: "#d8b4fe", text: "#ffffff" },
    50000:  { bg: "#ea580c", border: "#fdba74", text: "#ffffff" },
    60000:  { bg: "#0891b2", border: "#67e8f9", text: "#ffffff" },
    70000:  { bg: "#db2777", border: "#f9a8d4", text: "#ffffff" },
    80000:  { bg: "#4f46e5", border: "#a5b4fc", text: "#ffffff" },
    90000:  { bg: "#ca8a04", border: "#fde047", text: "#111827" },
    100000: { bg: "#334155", border: "#e2e8f0", text: "#ffffff" }
  };

  var PIP_COORDS = {
    1: [[50, 50]],
    2: [[28, 28], [72, 72]],
    3: [[28, 28], [50, 50], [72, 72]],
    4: [[28, 28], [72, 28], [28, 72], [72, 72]],
    5: [[28, 28], [72, 28], [50, 50], [28, 72], [72, 72]],
    6: [[28, 24], [72, 24], [28, 50], [72, 50], [28, 76], [72, 76]]
  };

  var state = {
    matchId: 1000000089,
    secondsLeft: 12,
    chipAmount: 500,
    bets: {},
    myChipStack: {},
    botChipStack: {},
    phase: "BETTING",
    activeHistoryTab: "all",
    lastDice: [4, 1],
    lastSummary: "Down / 5",
    history: [],
    myHistory: [],
    botActivity: []
  };

  var loopTimer = null;
  var botTimer = null;
  var revealTimeout = null;
  var startDropTimeout = null;
  var loaderTimer = null;
  var isEntering = false;
  var screenOpen = false;
  var userClosedScreen = false;
  var lastOpenTs = 0;
  var audioCtx = null;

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

  function getAccKey() {
    try {
      var p = localStorage.getItem("yd245_phone");
      if (p && String(p).trim()) return String(p).trim();
      var aid = localStorage.getItem("activePlayerId");
      if (aid && String(aid).trim()) return String(aid).trim();
    } catch (e) {}
    return window.currentUserId ? String(window.currentUserId).trim() : "17651668";
  }

  function hasDepositedNow() {
    if (typeof window.yd245GetSpendableBalance === "function") {
      if (window.yd245GetSpendableBalance() > 0) return true;
    }
    try {
      var acc = getAccKey();
      var depTotal = parseFloat(localStorage.getItem("yd245_acc_deposited_total_" + acc) || "0");
      if (!isNaN(depTotal) && depTotal > 0) return true;
      if (localStorage.getItem("yd245_acc_has_deposit_" + acc) === "1") return true;
    } catch (e) {}
    var el = document.getElementById("userUnit");
    if (el) {
      var num = parseFloat((el.textContent || "0").replace(/[^0-9.]/g, ""));
      if (!isNaN(num) && num > 0) return true;
    }
    return false;
  }

  function showLockOrLowAlert(msgText) {
    var msg = msgText || LOW_BAL_MSG;
    var h = document.getElementById("sbChipHint");
    if (h) {
      h.textContent = msg;
      h.style.color = "#f87171";
      setTimeout(function () {
        if (h) h.style.color = "#f8fafc";
      }, 2200);
    }

    var toast = document.getElementById("yd245GuardToast") || document.getElementById("sbLowBalToast");
    if (!toast) {
      toast = document.createElement("div");
      toast.id = "sbLowBalToast";
      toast.style.cssText =
        "position:fixed;top:22%;left:50%;transform:translateX(-50%);z-index:2147483647;" +
        "max-width:90vw;background:rgba(15,23,42,0.98);color:#fecaca;border:2px solid #ef4444;" +
        "border-radius:12px;padding:10px 16px;font-size:13px;font-weight:900;text-align:center;" +
        "box-shadow:0 8px 24px rgba(0,0,0,0.88);pointer-events:none;";
      document.body.appendChild(toast);
    }
    toast.textContent = msg;
    toast.style.display = "block";
    clearTimeout(window.__sbLowBalToastTimer);
    window.__sbLowBalToastTimer = setTimeout(function () {
      if (toast) toast.style.display = "none";
    }, 2200);
  }

  function ensureAudioContext() {
    try {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      if (!audioCtx) audioCtx = new Ctx();
      if (audioCtx.state === "suspended") audioCtx.resume();
      return audioCtx;
    } catch (e) {
      return null;
    }
  }

  function playTukTukTukSound() {
    var ctx = ensureAudioContext();
    if (!ctx) return;
    var now = ctx.currentTime;
    var offsets = [0, 0.11, 0.22];
    for (var i = 0; i < offsets.length; i++) {
      var t = now + offsets[i];
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(520 + i * 45, t);
      osc.frequency.exponentialRampToValueAtTime(210, t + 0.075);

      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.22, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.08);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.085);
    }
  }

  function normalizeChipLevel(amt) {
    var num = Number(amt) || CHIP_LEVELS[0];
    if (CHIP_LEVELS.indexOf(num) !== -1) return num;
    if (num <= CHIP_LEVELS[0]) return CHIP_LEVELS[0];
    if (num >= CHIP_LEVELS[CHIP_LEVELS.length - 1]) return CHIP_LEVELS[CHIP_LEVELS.length - 1];
    for (var i = 0; i < CHIP_LEVELS.length; i++) {
      if (CHIP_LEVELS[i] >= num) return CHIP_LEVELS[i];
    }
    return CHIP_LEVELS[0];
  }

  function stepChipLevel(delta) {
    var cur = normalizeChipLevel(state.chipAmount);
    var idx = CHIP_LEVELS.indexOf(cur);
    if (idx === -1) idx = 0;
    var nextIdx = Math.max(0, Math.min(CHIP_LEVELS.length - 1, idx + delta));
    return CHIP_LEVELS[nextIdx];
  }

  function getChipStyle(amt) {
    var validAmt = normalizeChipLevel(amt);
    if (CHIP_STYLES[validAmt]) return CHIP_STYLES[validAmt];
    return CHIP_STYLES[500];
  }

  function renderDieFace(val, dotColor) {
    var face = Math.max(1, Math.min(6, parseInt(val, 10) || 1));
    var coords = PIP_COORDS[face];
    var circles = "";
    for (var i = 0; i < coords.length; i++) {
      circles += '<circle cx="' + coords[i][0] + '" cy="' + coords[i][1] + '" r="10.5" fill="' + dotColor + '"/>';
    }
    return (
      '<svg viewBox="0 0 100 100" width="52" height="52" style="display:block;">' +
      '<rect x="4" y="4" width="92" height="92" rx="18" ry="18" fill="#ffffff" stroke="#cbd5e1" stroke-width="3"/>' +
      circles +
      "</svg>"
    );
  }

  function setDiceFaces(d1, d2) {
    var d1El = document.getElementById("sbDie1");
    var d2El = document.getElementById("sbDie2");
    if (d1El) d1El.innerHTML = renderDieFace(d1, "#0f172a");
    if (d2El) d2El.innerHTML = renderDieFace(d2, "#dc2626");
  }

  function parseBalance() {
    if (typeof window.yd245GetSpendableBalance === "function") {
      var sp = Number(window.yd245GetSpendableBalance());
      if (!isNaN(sp) && sp > 0) return sp;
    }
    var el = document.getElementById("userUnit") || document.getElementById("sbBalanceDisplay");
    if (!el) return 0;
    var num = parseFloat((el.textContent || "0").replace(/[^0-9.]/g, ""));
    return isNaN(num) ? 0 : num;
  }

  function refreshSicBoBalanceDisplay() {
    var el = document.getElementById("userUnit");
    var sbBal = document.getElementById("sbBalanceDisplay");
    if (el && sbBal && el.textContent) {
      sbBal.textContent = el.textContent;
    }
  }

  function setBalance(num) {
    var formatted = "K" + Math.max(0, Number(num) || 0).toFixed(2);
    var ids = ["userUnit", "wingoBalance", "likegoBalance", "meModalUnit", "sbBalanceDisplay"];
    for (var i = 0; i < ids.length; i++) {
      var el = document.getElementById(ids[i]);
      if (el) el.textContent = formatted;
    }
  }

  function formatK(num) {
    if (num >= 1000 && num % 1000 === 0) return (num / 1000) + "k";
    return String(num);
  }

  function getBetShortName(code) {
    if (code === "DOWN_2_6") return "Down";
    if (code === "SUM_7") return "7";
    if (code === "UP_8_12") return "Up";
    if (code && code.indexOf("EXACT_") === 0) return code.replace("EXACT_", "");
    return code;
  }

  function getResultLabel(sum) {
    if (sum >= 2 && sum <= 6) return "Down / " + sum;
    if (sum === 7) return "7 / " + sum;
    return "Up / " + sum;
  }

  function triggerStartDropBanner() {
    var banner = document.getElementById("sbDropBanner");
    if (!banner) return;
    if (startDropTimeout) { clearTimeout(startDropTimeout); startDropTimeout = null; }
    banner.style.top = "-60px";
    void banner.offsetWidth;
    banner.style.top = "68px";
    startDropTimeout = setTimeout(function () {
      if (banner) banner.style.top = "-60px";
    }, 1000);
  }

  function updateChipDisplay(newAmt) {
    state.chipAmount = normalizeChipLevel(newAmt);
    var hint = document.getElementById("sbChipHint");
    if (hint) hint.textContent = "လောင်းကြေး: K" + state.chipAmount;
    var stepVal = document.getElementById("sbStepVal");
    if (stepVal) stepVal.textContent = formatK(state.chipAmount);

    var chipBtns = document.querySelectorAll("#sicboGameOverlay [data-amt]");
    for (var i = 0; i < chipBtns.length; i++) {
      var cAmt = parseInt(chipBtns[i].getAttribute("data-amt"), 10);
      if (cAmt === state.chipAmount) {
        chipBtns[i].style.background = "#f59e0b";
        chipBtns[i].style.color = "#000";
        chipBtns[i].style.borderColor = "#fef08a";
      } else {
        chipBtns[i].style.background = "#1e293b";
        chipBtns[i].style.color = "#f8fafc";
        chipBtns[i].style.borderColor = "#475569";
      }
    }
  }

  function buildCoinHtml(amt, isMine) {
    var validAmt = normalizeChipLevel(amt);
    var st = getChipStyle(validAmt);
    var ring = isMine ? "box-shadow:0 0 0 1.5px #fde047,0 2px 4px rgba(0,0,0,0.45);" : "box-shadow:0 1px 3px rgba(0,0,0,0.45);";
    return (
      '<span style="display:inline-flex;align-items:center;justify-content:center;width:20px;height:20px;border-radius:999px;' +
      "background:" + st.bg + ";border:1.5px dashed " + st.border + ";color:" + st.text + ";" + ring +
      'font-size:7px;font-weight:900;line-height:1;letter-spacing:-0.3px;">' +
      formatK(validAmt) +
      "</span>"
    );
  }

  function syncBetTags() {
    var cells = document.querySelectorAll("#sicboGameOverlay [data-bet]");
    for (var i = 0; i < cells.length; i++) {
      var code = cells[i].getAttribute("data-bet");
      var myAmt = state.bets[code] || 0;
      var myList = state.myChipStack[code] || [];
      var botList = state.botChipStack[code] || [];

      var myTag = document.getElementById("sbMyAmtTag_" + code);
      if (myTag) {
        if (myAmt > 0) {
          myTag.textContent = "K" + myAmt;
          myTag.style.display = "inline-block";
        } else {
          myTag.textContent = "";
          myTag.style.display = "none";
        }
      }

      var tray = document.getElementById("sbCoinTray_" + code);
      if (tray) {
        var visibleBot = botList.slice(-4);
        var visibleMy = myList.slice(-3);
        var coinsHtml = "";
        for (var b = 0; b < visibleBot.length; b++) {
          coinsHtml += buildCoinHtml(visibleBot[b], false);
        }
        for (var m = 0; m < visibleMy.length; m++) {
          coinsHtml += buildCoinHtml(visibleMy[m], true);
        }
        tray.innerHTML = coinsHtml;
        tray.style.display = coinsHtml ? "flex" : "none";
      }
    }
  }

  function clearBetHighlights() {
    var cells = document.querySelectorAll("#sicboGameOverlay [data-bet]");
    for (var i = 0; i < cells.length; i++) {
      cells[i].style.opacity = "1";
      cells[i].style.boxShadow = "none";
      cells[i].style.transform = "none";
    }
  }

  function highlightWinningCells(sum) {
    var winCodes = [];
    if (sum >= 2 && sum <= 6) winCodes.push("DOWN_2_6");
    if (sum === 7) winCodes.push("SUM_7");
    if (sum >= 8 && sum <= 12) winCodes.push("UP_8_12");
    if (NUM_PAYOUTS[sum]) winCodes.push("EXACT_" + sum);

    var cells = document.querySelectorAll("#sicboGameOverlay [data-bet]");
    for (var i = 0; i < cells.length; i++) {
      var code = cells[i].getAttribute("data-bet");
      if (winCodes.indexOf(code) !== -1) {
        cells[i].style.opacity = "1";
        cells[i].style.boxShadow = "0 0 14px #fde047, 0 0 0 2px #fde047 inset";
        cells[i].style.transform = "scale(1.02)";
      } else {
        cells[i].style.opacity = "0.32";
        cells[i].style.boxShadow = "none";
        cells[i].style.transform = "none";
      }
    }
    return winCodes;
  }

  function renderBotFeed() {
    var feed = document.getElementById("sbBotFeed");
    if (!feed) return;
    if (!state.botActivity.length) {
      feed.innerHTML = '<div style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">***586 → Down (K500)</div>';
      return;
    }
    var html = "";
    for (var i = 0; i < state.botActivity.length; i++) {
      html += '<div style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + state.botActivity[i] + "</div>";
    }
    feed.innerHTML = html;
  }

  function pushSingleBotBet() {
    var botId = BOT_IDS[Math.floor(Math.random() * BOT_IDS.length)];
    var cellCode = BOT_CELLS[Math.floor(Math.random() * BOT_CELLS.length)];
    var rawAmt = BOT_WEIGHTED_CHIPS[Math.floor(Math.random() * BOT_WEIGHTED_CHIPS.length)];
    var amt = normalizeChipLevel(rawAmt);

    if (!state.botChipStack[cellCode]) state.botChipStack[cellCode] = [];
    state.botChipStack[cellCode].push(amt);

    state.botActivity.unshift(botId + " → " + getBetShortName(cellCode) + " (K" + amt + ")");
    if (state.botActivity.length > 2) state.botActivity.pop();
  }

  function startBotBets() {
    stopBotBets();
    pushSingleBotBet();
    syncBetTags();
    renderBotFeed();

    botTimer = setInterval(function () {
      if (!document.getElementById("sicboGameOverlay")) { stopBotBets(); return; }
      if (state.phase !== "BETTING") return;

      pushSingleBotBet();
      if (Math.random() < 0.45) pushSingleBotBet();

      syncBetTags();
      renderBotFeed();
    }, 650);
  }

  function stopBotBets() {
    if (botTimer) { clearInterval(botTimer); botTimer = null; }
  }

  function renderHistorySection() {
    var container = document.getElementById("sbHistoryContent");
    if (!container) return;

    var tabAll = document.getElementById("sbTabAll");
    var tabMy = document.getElementById("sbTabMy");
    if (tabAll) {
      tabAll.style.background = state.activeHistoryTab === "all" ? "#eab308" : "#1e293b";
      tabAll.style.color = state.activeHistoryTab === "all" ? "#000" : "#cbd5e1";
    }
    if (tabMy) {
      tabMy.style.background = state.activeHistoryTab === "my" ? "#eab308" : "#1e293b";
      tabMy.style.color = state.activeHistoryTab === "my" ? "#000" : "#cbd5e1";
    }

    if (state.activeHistoryTab === "all") {
      var rows = "";
      if (!state.history.length) {
        rows = '<div style="display:grid;grid-template-columns:1.4fr 1.6fr;gap:4px;background:rgba(255,255,255,0.06);padding:5px 6px;border-radius:6px;font-size:11px;"><span>-</span><span>မှတ်တမ်း မရှိသေးပါ</span></div>';
      } else {
        for (var i = 0; i < state.history.length; i++) {
          rows += '<div style="display:grid;grid-template-columns:1.4fr 1.6fr;gap:4px;background:rgba(255,255,255,0.06);padding:5px 6px;border-radius:6px;font-size:11px;"><span>' + state.history[i].id + "</span><span>" + state.history[i].resultText + "</span></div>";
        }
      }
      container.innerHTML =
        '<div style="display:grid;grid-template-columns:1.4fr 1.6fr;gap:4px;font-size:11px;font-weight:bold;color:#fde68a;padding:4px 6px;border-bottom:1px solid rgba(255,255,255,0.12);"><span>ပွဲစဉ်အမှတ်</span><span>ထွက်လာတဲ့ရလဒ်</span></div>' +
        '<div style="display:flex;flex-direction:column;gap:4px;max-height:135px;overflow-y:auto;margin-top:4px;">' + rows + "</div>";
    } else {
      var myRows = "";
      if (!state.myHistory.length) {
        myRows = '<div style="display:grid;grid-template-columns:1.3fr 1.2fr 1fr;gap:4px;background:rgba(255,255,255,0.06);padding:5px 6px;border-radius:6px;font-size:11px;"><span>-</span><span>ထိုးထားသော မှတ်တမ်းမရှိပါ</span><span>-</span></div>';
      } else {
        for (var j = 0; j < state.myHistory.length; j++) {
          var m = state.myHistory[j];
          var isWinRow = m.isWin;
          var col = isWinRow ? "#4ade80" : "#f87171";
          var txt = isWinRow ? ("+" + Math.round(m.payoutAfterFee)) : ("-" + Math.round(m.staked));
          myRows += '<div style="display:grid;grid-template-columns:1.3fr 1.2fr 1fr;gap:4px;background:rgba(255,255,255,0.06);padding:5px 6px;border-radius:6px;font-size:11px;"><span>' + m.id + "</span><span>" + m.resultText + '</span><span style="color:' + col + ';font-weight:bold;">' + txt + "</span></div>";
        }
      }
      container.innerHTML =
        '<div style="display:grid;grid-template-columns:1.3fr 1.2fr 1fr;gap:4px;font-size:11px;font-weight:bold;color:#fde68a;padding:4px 6px;border-bottom:1px solid rgba(255,255,255,0.12);"><span>ပွဲစဉ်အမှတ်</span><span>ရလဒ်</span><span>အနိုင်အရှုံး</span></div>' +
        '<div style="display:flex;flex-direction:column;gap:4px;max-height:135px;overflow-y:auto;margin-top:4px;">' + myRows + "</div>";
    }
  }

  function placeBetOnCell(code) {
    ensureAudioContext();
    if (state.phase !== "BETTING") {
      var hw = document.getElementById("sbChipHint");
      if (hw) hw.textContent = "ရလဒ်များအရင်စောင့်ဆိုင်းပေးပါ";
      return;
    }

    var addAmt = normalizeChipLevel(state.chipAmount);
    var bal = parseBalance();
    if (bal < addAmt) {
      showLockOrLowAlert(!hasDepositedNow() && bal <= 0 ? BONUS_LOCK_MSG : LOW_BAL_MSG);
      return;
    }

    var cur = state.bets[code] || 0;
    if (cur + addAmt > MAX_BET) {
      var hm = document.getElementById("sbChipHint");
      if (hm) hm.textContent = "တစ်ကွက်လျှင် အမြင့်ဆုံး K" + MAX_BET + " သာ လောင်းနိုင်ပါသည်";
      return;
    }

    if (typeof window.applyYd245BetLoss === "function") {
      window.applyYd245BetLoss(addAmt);
      refreshSicBoBalanceDisplay();
    } else {
      setBalance(Math.max(0, bal - addAmt));
    }

    state.bets[code] = cur + addAmt;
    if (!state.myChipStack[code]) state.myChipStack[code] = [];
    state.myChipStack[code].push(addAmt);
    syncBetTags();
    var h = document.getElementById("sbChipHint");
    if (h) h.textContent = getBetShortName(code) + " တွင် K" + state.bets[code] + " လောင်းထားပါသည်";
  }

  function showWinPopup(matchId, grossReturn, netPayout, sum, d1, d2) {
    var oldM = document.getElementById("sbWinModal");
    if (oldM) oldM.remove();

    var backdrop = document.createElement("div");
    backdrop.id = "sbWinModal";
    backdrop.style.cssText = "position:fixed;inset:0;z-index:2147483645;background:rgba(0,0,0,0.65);display:flex;align-items:center;justify-content:center;padding:16px;";
    backdrop.innerHTML =
      '<div style="width:100%;max-width:320px;background:linear-gradient(180deg,#451a03,#1c1917);border:2px solid #facc15;border-radius:16px;padding:16px;text-align:center;color:#fff;">' +
      '<div style="font-size:19px;font-weight:900;color:#fde047;margin-bottom:4px;">မင်းအနိုင်ရသည်</div>' +
      '<div style="font-size:14px;font-weight:900;color:#4ade80;margin-bottom:10px;">Sicbo Win</div>' +
      '<div style="display:flex;justify-content:space-between;font-size:12px;padding:5px 8px;background:rgba(255,255,255,0.07);border-radius:8px;margin-bottom:6px;"><span>ပွဲစဉ်</span><strong>#' + matchId + "</strong></div>" +
      '<div style="display:flex;justify-content:space-between;font-size:12px;padding:5px 8px;background:rgba(255,255,255,0.07);border-radius:8px;margin-bottom:6px;"><span>ထိုးကြေး+နိုင်ကြေး</span><strong>K' + Math.round(grossReturn) + "</strong></div>" +
      '<div style="display:flex;justify-content:space-between;font-size:12px;padding:5px 8px;background:rgba(255,255,255,0.07);border-radius:8px;margin-bottom:6px;"><span>ရရှိငွေ</span><strong style="color:#4ade80;">+K' + Math.round(netPayout) + "</strong></div>" +
      '<div style="display:flex;justify-content:space-between;font-size:12px;padding:5px 8px;background:rgba(255,255,255,0.07);border-radius:8px;margin-bottom:6px;"><span>ကျသည့်ရလဒ်များ</span><strong>' + getResultLabel(sum) + " (" + d1 + "+" + d2 + ")</strong></div>" +
      '<button type="button" id="sbWinCloseBtn" style="margin-top:8px;width:100%;background:#eab308;color:#000;border:none;border-radius:8px;padding:8px;font-weight:900;cursor:pointer;">ဆက်သွားမည်</button>' +
      "</div>";

    document.body.appendChild(backdrop);
    var closeFn = function () { var m = document.getElementById("sbWinModal"); if (m) m.remove(); };
    var btn = document.getElementById("sbWinCloseBtn");
    if (btn) btn.onclick = closeFn;
    backdrop.onclick = function (e) { if (e.target === backdrop) closeFn(); };
  }

  function executeAutoRoll() {
    if (state.phase !== "BETTING") return;
    state.phase = "ROLLING";
    stopAutoTimer();

    var roundMatchId = state.matchId;
    var roundBets = state.bets;
    state.bets = {};

    var totalStaked = 0;
    var betKeys = Object.keys(roundBets);
    for (var b = 0; b < betKeys.length; b++) totalStaked += roundBets[betKeys[b]] || 0;

    var banner = document.getElementById("sbStatusBanner");
    if (banner) banner.textContent = "အန်စာတုံး ခေါက်နေပါသည်...";

    var rollStart = Date.now();
    var rollDuration = 2500;
    var anim = setInterval(function () {
      var r1 = Math.floor(Math.random() * 6) + 1;
      var r2 = Math.floor(Math.random() * 6) + 1;
      setDiceFaces(r1, r2);

      if (Date.now() - rollStart >= rollDuration) {
        clearInterval(anim);
        var d1 = Math.floor(Math.random() * 6) + 1;
        var d2 = Math.floor(Math.random() * 6) + 1;
        var sum = d1 + d2;
        state.lastDice = [d1, d2];
        setDiceFaces(d1, d2);

        state.phase = "REVEAL";
        var winCodes = highlightWinningCells(sum);

        var grossReturn = 0;
        var wonAny = false;
        for (var k = 0; k < betKeys.length; k++) {
          var code = betKeys[k];
          var stake = roundBets[code] || 0;
          if (winCodes.indexOf(code) !== -1) {
            wonAny = true;
            if (code === "DOWN_2_6" || code === "UP_8_12") {
              grossReturn += stake + (stake * 1);
            } else if (code === "SUM_7") {
              grossReturn += stake + (stake * 4);
            } else if (code.indexOf("EXACT_") === 0) {
              var n = parseInt(code.replace("EXACT_", ""), 10);
              var rate = NUM_PAYOUTS[n] || 1;
              grossReturn += stake + (stake * rate);
            }
          }
        }

        var commissionAmt = wonAny ? (grossReturn * COMMISSION_RATE) : 0;
        var netPayout = wonAny ? (grossReturn - commissionAmt) : 0;

        if (netPayout > 0) {
          if (typeof window.applyYd245BetWin === "function") {
            window.applyYd245BetWin(netPayout);
            refreshSicBoBalanceDisplay();
          } else {
            setBalance(parseBalance() + netPayout);
          }
        }

        var resultLabel = getResultLabel(sum);
        state.lastSummary = resultLabel + " [" + d1 + "+" + d2 + "]";

        var resEl = document.getElementById("sbPickedResult");
        if (resEl) resEl.textContent = "ရလဒ်: " + state.lastSummary;
        if (banner) banner.textContent = "ရလဒ်များအရင်စောင့်ဆိုင်းပေးပါ";

        state.history.unshift({ id: roundMatchId, resultText: resultLabel });
        if (state.history.length > 25) state.history.pop();

        if (totalStaked > 0) {
          state.myHistory.unshift({
            id: roundMatchId,
            resultText: resultLabel,
            isWin: wonAny,
            staked: totalStaked,
            grossReturn: grossReturn,
            commissionAmt: commissionAmt,
            payoutAfterFee: netPayout
          });
          if (state.myHistory.length > 25) state.myHistory.pop();
        }

        renderHistorySection();
        if (wonAny && netPayout > 0) {
          showWinPopup(roundMatchId, grossReturn, netPayout, sum, d1, d2);
        }

        revealTimeout = setTimeout(function () {
          if (!document.getElementById("sicboGameOverlay")) return;
          var winModal = document.getElementById("sbWinModal");
          if (winModal) winModal.remove();

          state.myChipStack = {};
          state.botChipStack = {};
          clearBetHighlights();
          syncBetTags();

          state.matchId += 1;
          state.secondsLeft = 12;
          state.phase = "BETTING";

          var idEl = document.getElementById("sbMatchIdDisplay");
          if (idEl) idEl.textContent = String(state.matchId);
          var tEl = document.getElementById("sbTimerBadge");
          if (tEl) tEl.textContent = state.secondsLeft + "s";
          var bEl = document.getElementById("sbStatusBanner");
          if (bEl) bEl.textContent = "လောင်းကြေးထိုးရန်စတင်ပါသည်";

          updateChipDisplay(state.chipAmount);
          triggerStartDropBanner();
          startAutoTimer();
        }, 2500);
      }
    }, 80);
  }

  function startAutoTimer() {
    stopAutoTimer();
    var tEl = document.getElementById("sbTimerBadge");
    if (tEl) tEl.textContent = state.secondsLeft + "s";

    loopTimer = setInterval(function () {
      if (!document.getElementById("sicboGameOverlay")) { stopAutoTimer(); return; }
      if (state.phase !== "BETTING") return;
      state.secondsLeft -= 1;
      var displaySec = Math.max(0, state.secondsLeft);
      var badge = document.getElementById("sbTimerBadge");
      if (badge) badge.textContent = displaySec + "s";
      if (state.secondsLeft <= 5 && state.secondsLeft >= 1) {
        playTukTukTukSound();
      }
      if (state.secondsLeft <= 0) executeAutoRoll();
    }, 1000);
  }

  function stopAutoTimer() {
    if (loopTimer) { clearInterval(loopTimer); loopTimer = null; }
    if (revealTimeout) { clearTimeout(revealTimeout); revealTimeout = null; }
  }

  function ensureSicBoLoader() {
    if (document.getElementById("sbLoadingOverlay")) return;
    var ld = document.createElement("div");
    ld.id = "sbLoadingOverlay";
    ld.style.cssText =
      "position:fixed;inset:0;z-index:2147483647;display:none;flex-direction:column;" +
      "align-items:center;justify-content:center;background:radial-gradient(circle at top,#1f3b2c,#08120c 82%);" +
      "color:#fff;font-family:sans-serif;";
    ld.innerHTML =
      '<div style="font-size:22px;font-weight:900;color:#fde047;margin-bottom:8px;">🎲 SIC BO</div>' +
      '<div style="font-size:13px;color:#bbf7d0;margin-bottom:18px;">ဂိမ်းမျက်နှာပြင် ဖွင့်နေပါသည်...</div>' +
      '<div style="width:76%;max-width:300px;height:12px;background:rgba(255,255,255,0.14);border-radius:999px;overflow:hidden;border:1px solid #eab308;">' +
      '  <div id="sbLoadFill" style="height:100%;width:1%;background:linear-gradient(90deg,#eab308,#fde047);transition:width 0.04s linear;"></div>' +
      '</div>' +
      '<div id="sbLoadPct" style="margin-top:10px;font-size:18px;font-weight:900;color:#fde047;">1%</div>';
    document.body.appendChild(ld);
  }

  function renderUI() {
    var old = document.getElementById("sicboGameOverlay");
    if (old) old.remove();

    var dropBanner = document.getElementById("sbDropBanner");
    if (!dropBanner) {
      dropBanner = document.createElement("div");
      dropBanner.id = "sbDropBanner";
      dropBanner.style.cssText = "position:fixed;top:-60px;left:50%;transform:translateX(-50%);z-index:2147483646;background:linear-gradient(90deg,#15803d,#22c55e);color:#fff;border:2px solid #fde047;border-radius:999px;padding:8px 18px;font-size:13px;font-weight:900;transition:top 0.35s ease;pointer-events:none;white-space:nowrap;";
      dropBanner.textContent = "လောင်းကြေးများ တင်သွင်းနိုင်ပါပြီရှင့်";
      document.body.appendChild(dropBanner);
    }

    var tenNums = [2, 3, 4, 5, 6, 8, 9, 10, 11, 12];
    var tenHtml = "";
    for (var i = 0; i < tenNums.length; i++) {
      var n = tenNums[i];
      var code = "EXACT_" + n;
      tenHtml +=
        '<button type="button" data-bet="' + code + '" style="position:relative;background:rgba(6,78,59,0.88);border:1px solid rgba(167,243,208,0.32);border-radius:6px;padding:5px 2px;text-align:center;color:#ecfdf5;cursor:pointer;">' +
        '<span style="display:block;font-size:15px;font-weight:900;color:#fef08a;">' + n + "</span>" +
        '<span style="display:block;font-size:10px;color:#a7f3d0;">1:' + NUM_PAYOUTS[n] + "</span>" +
        '<span id="sbMyAmtTag_' + code + '" style="display:none;margin-top:2px;background:#facc15;color:#000;font-weight:900;font-size:9px;border-radius:999px;padding:1px 5px;"></span>' +
        '<span id="sbCoinTray_' + code + '" style="display:none;flex-wrap:wrap;justify-content:center;gap:2px;margin-top:3px;"></span>' +
        "</button>";
    }

    var chips = CHIP_LEVELS;
    var chipsHtml = "";
    for (var c = 0; c < chips.length; c++) {
      var amt = chips[c];
      var active = state.chipAmount === amt;
      chipsHtml +=
        '<button type="button" data-amt="' + amt + '" style="background:' + (active ? "#f59e0b" : "#1e293b") +
        ";color:" + (active ? "#000" : "#f8fafc") +
        ";border:1px solid " + (active ? "#fef08a" : "#475569") +
        ';border-radius:6px;padding:6px 2px;font-size:11px;font-weight:bold;cursor:pointer;">' + formatK(amt) + "</button>";
    }

    var box = document.createElement("div");
    box.id = "sicboGameOverlay";
    box.style.cssText = "position:fixed;inset:0;width:100vw;height:100vh;z-index:2147483647;background:radial-gradient(circle at top,#1f3b2c,#08120c 82%);color:#fff;font-family:sans-serif;display:flex;flex-direction:column;overflow-y:auto;padding:10px;box-sizing:border-box;gap:8px;";

    var unitEl = document.getElementById("userUnit");
    var initBalText = (unitEl && unitEl.textContent) ? unitEl.textContent : "K0.00";

    box.innerHTML =
      '<div style="display:flex;align-items:center;justify-content:space-between;background:rgba(0,0,0,0.45);border:1px solid rgba(250,204,21,0.4);border-radius:10px;padding:8px 10px;">' +
      '<button type="button" id="sbExitBtn" style="background:#dc2626;color:#fff;border:none;border-radius:7px;padding:6px 12px;font-weight:bold;cursor:pointer;font-size:12px;">← ထွက်ရန်</button>' +
      '<div style="font-size:15px;font-weight:900;color:#fde047;">🎲 SIC BO</div>' +
      '<div id="sbBalanceDisplay" style="background:rgba(250,204,21,0.16);border:1px solid #facc15;color:#fef08a;padding:4px 9px;border-radius:999px;font-size:12px;font-weight:bold;">' + initBalText + "</div>" +
      "</div>" +
      '<div style="position:relative;background:linear-gradient(180deg,rgba(20,83,45,0.72),rgba(6,24,14,0.94));border:1.5px solid #eab308;border-radius:14px;padding:10px;text-align:center;">' +
      '<div id="sbTimerBadge" style="position:absolute;top:8px;left:10px;background:#b91c1c;border:1.5px solid #fde047;color:#fff;font-weight:900;font-size:13px;padding:4px 9px;border-radius:8px;">' + state.secondsLeft + "s</div>" +
      '<div style="font-size:12px;color:#fde68a;font-weight:bold;">ပွဲ ID: <strong id="sbMatchIdDisplay">' + state.matchId + "</strong></div>" +
      '<div id="sbPickedResult" style="font-size:12px;font-weight:bold;color:#fef08a;background:rgba(0,0,0,0.36);border-radius:8px;padding:5px 8px;margin:6px auto;max-width:94%;">နောက်ဆုံးရလဒ်: ' + state.lastSummary + "</div>" +
      '<div style="display:flex;justify-content:center;gap:16px;margin:6px 0;">' +
      '<div id="sbDie1" style="width:56px;height:56px;background:#fff;border-radius:12px;display:flex;align-items:center;justify-content:center;box-shadow:0 4px 10px rgba(0,0,0,0.4);">' + renderDieFace(state.lastDice[0], "#0f172a") + "</div>" +
      '<div id="sbDie2" style="width:56px;height:56px;background:#fff;border-radius:12px;display:flex;align-items:center;justify-content:center;box-shadow:0 4px 10px rgba(0,0,0,0.4);">' + renderDieFace(state.lastDice[1], "#dc2626") + "</div>" +
      "</div>" +
      '<div id="sbStatusBanner" style="font-size:12px;color:#fef08a;min-height:18px;font-weight:900;">လောင်းကြေးထိုးရန်စတင်ပါသည်</div>' +
      "</div>" +
      '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;">' +
      '<button type="button" data-bet="DOWN_2_6" style="background:#15803d;border:1.5px solid rgba(255,255,255,0.22);border-radius:8px;padding:7px 4px;text-align:center;color:#fff;cursor:pointer;font-weight:900;"><span style="font-size:16px;display:block;">2–6</span><span style="font-size:11px;display:block;">1:1 · DOWN</span><span id="sbMyAmtTag_DOWN_2_6" style="display:none;margin-top:2px;background:#facc15;color:#000;font-weight:900;font-size:9px;border-radius:999px;padding:1px 5px;"></span><span id="sbCoinTray_DOWN_2_6" style="display:none;flex-wrap:wrap;justify-content:center;gap:2px;margin-top:3px;"></span></button>' +
      '<button type="button" data-bet="SUM_7" style="background:#0284c7;border:1.5px solid rgba(255,255,255,0.22);border-radius:8px;padding:7px 4px;text-align:center;color:#fff;cursor:pointer;font-weight:900;"><span style="font-size:16px;display:block;">7</span><span style="font-size:11px;display:block;">1:4</span><span id="sbMyAmtTag_SUM_7" style="display:none;margin-top:2px;background:#facc15;color:#000;font-weight:900;font-size:9px;border-radius:999px;padding:1px 5px;"></span><span id="sbCoinTray_SUM_7" style="display:none;flex-wrap:wrap;justify-content:center;gap:2px;margin-top:3px;"></span></button>' +
      '<button type="button" data-bet="UP_8_12" style="background:#b91c1c;border:1.5px solid rgba(255,255,255,0.22);border-radius:8px;padding:7px 4px;text-align:center;color:#fff;cursor:pointer;font-weight:900;"><span style="font-size:16px;display:block;">8–12</span><span style="font-size:11px;display:block;">1:1 · UP</span><span id="sbMyAmtTag_UP_8_12" style="display:none;margin-top:2px;background:#facc15;color:#000;font-weight:900;font-size:9px;border-radius:999px;padding:1px 5px;"></span><span id="sbCoinTray_UP_8_12" style="display:none;flex-wrap:wrap;justify-content:center;gap:2px;margin-top:3px;"></span></button>' +
      "</div>" +
      '<div style="display:grid;grid-template-columns:repeat(5,1fr);gap:5px;">' + tenHtml + "</div>" +
      '<div style="background:rgba(0,0,0,0.45);border:1px solid rgba(250,204,21,0.3);border-radius:10px;padding:8px;display:flex;flex-direction:column;gap:6px;">' +
      '<div style="display:grid;grid-template-columns:repeat(5,1fr);gap:5px;">' + chipsHtml + "</div>" +
      '<div style="display:flex;align-items:center;justify-content:space-between;background:rgba(15,23,42,0.85);border:1px solid rgba(250,204,21,0.25);border-radius:8px;padding:5px 8px;font-size:12px;">' +
      '<span id="sbChipHint">လောင်းကြေး: K' + state.chipAmount + "</span>" +
      '<div style="display:flex;align-items:center;gap:6px;">' +
      '<button type="button" id="sbMinusBtn" style="background:#334155;color:#fff;border:1px solid #64748b;border-radius:6px;width:30px;height:26px;font-weight:900;font-size:14px;cursor:pointer;">-</button>' +
      '<strong id="sbStepVal">' + formatK(state.chipAmount) + "</strong>" +
      '<button type="button" id="sbPlusBtn" style="background:#334155;color:#fff;border:1px solid #64748b;border-radius:6px;width:30px;height:26px;font-weight:900;font-size:14px;cursor:pointer;">+</button>' +
      "</div>" +
      "</div>" +
      '<div id="sbBotFeed" style="background:rgba(15,23,42,0.75);border-radius:8px;padding:6px 8px;font-size:11px;color:#cbd5e1;display:flex;flex-direction:column;gap:3px;max-height:58px;overflow:hidden;"></div>' +
      "</div>" +
      '<div style="background:rgba(0,0,0,0.42);border:1px solid rgba(255,255,255,0.12);border-radius:10px;padding:8px;font-size:12px;">' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:8px;">' +
      '<button type="button" id="sbTabAll" style="background:#eab308;color:#000;border:1px solid #fde047;border-radius:7px;padding:6px;font-size:12px;font-weight:900;cursor:pointer;">ရလဒ်များ</button>' +
      '<button type="button" id="sbTabMy" style="background:#1e293b;color:#cbd5e1;border:1px solid #475569;border-radius:7px;padding:6px;font-size:12px;font-weight:bold;cursor:pointer;">My History</button>' +
      "</div>" +
      '<div id="sbHistoryContent"></div>' +
      "</div>";

    document.body.appendChild(box);
    ensureAudioContext();
    syncBetTags();
    renderBotFeed();
    renderHistorySection();
    bindEvents();
    triggerStartDropBanner();
    startAutoTimer();
    startBotBets();
  }

  function bindEvents() {
    var exitBtn = document.getElementById("sbExitBtn");
    if (exitBtn) exitBtn.onclick = function () { closeSicBo(); };

    var chips = document.querySelectorAll("#sicboGameOverlay [data-amt]");
    for (var i = 0; i < chips.length; i++) {
      chips[i].onclick = function () {
        ensureAudioContext();
        if (state.phase !== "BETTING") {
          var hw = document.getElementById("sbChipHint");
          if (hw) hw.textContent = "ရလဒ်များအရင်စောင့်ဆိုင်းပေးပါ";
          return;
        }
        updateChipDisplay(parseInt(this.getAttribute("data-amt"), 10) || 500);
      };
    }

    var minusBtn = document.getElementById("sbMinusBtn");
    if (minusBtn) minusBtn.onclick = function () {
      ensureAudioContext();
      if (state.phase === "BETTING") updateChipDisplay(stepChipLevel(-1));
    };

    var plusBtn = document.getElementById("sbPlusBtn");
    if (plusBtn) plusBtn.onclick = function () {
      ensureAudioContext();
      if (state.phase === "BETTING") updateChipDisplay(stepChipLevel(1));
    };

    var betCells = document.querySelectorAll("#sicboGameOverlay [data-bet]");
    for (var j = 0; j < betCells.length; j++) {
      betCells[j].onclick = function () { placeBetOnCell(this.getAttribute("data-bet")); };
    }

    var tabAll = document.getElementById("sbTabAll");
    if (tabAll) tabAll.onclick = function () {
      ensureAudioContext();
      state.activeHistoryTab = "all";
      renderHistorySection();
    };

    var tabMy = document.getElementById("sbTabMy");
    if (tabMy) tabMy.onclick = function () {
      ensureAudioContext();
      state.activeHistoryTab = "my";
      renderHistorySection();
    };
  }

  function openSicBoNow() {
    if (loaderTimer) { clearInterval(loaderTimer); loaderTimer = null; }
    userClosedScreen = false;
    screenOpen = true;
    isEntering = false;
    hideImportant(document.getElementById("sbLoadingOverlay"));
    hideImportant(document.getElementById("csScreenOverlay"));
    hideImportant(document.getElementById("csLoadingOverlay"));
    hideImportant(document.getElementById("yd245BuffaloModal"));
    hideImportant(document.getElementById("bfLoadingOverlay"));
    renderUI();
  }

  function start1To100ThenOpenSicBo() {
    var now = Date.now();
    if (isEntering || (screenOpen && now - lastOpenTs < 600)) return;
    isEntering = true;
    userClosedScreen = false;
    lastOpenTs = now;

    ensureSicBoLoader();
    var ld = document.getElementById("sbLoadingOverlay");
    var fill = document.getElementById("sbLoadFill");
    var pct = document.getElementById("sbLoadPct");
    var oldBox = document.getElementById("sicboGameOverlay");
    if (oldBox) oldBox.remove();

    if (!ld) {
      openSicBoNow();
      return;
    }

    var count = 1;
    if (fill) fill.style.width = "1%";
    if (pct) pct.textContent = "1%";
    showFlexImportant(ld);

    if (loaderTimer) clearInterval(loaderTimer);
    loaderTimer = setInterval(function () {
      count += 2;
      if (count >= 100) count = 100;
      if (fill) fill.style.width = count + "%";
      if (pct) pct.textContent = count + "%";

      if (count >= 100) {
        clearInterval(loaderTimer);
        loaderTimer = null;
        setTimeout(function () {
          openSicBoNow();
        }, 180);
      }
    }, 25);
  }

  function closeSicBo() {
    userClosedScreen = true;
    screenOpen = false;
    isEntering = false;
    if (loaderTimer) { clearInterval(loaderTimer); loaderTimer = null; }
    stopAutoTimer();
    stopBotBets();
    if (startDropTimeout) { clearTimeout(startDropTimeout); startDropTimeout = null; }
    hideImportant(document.getElementById("sbLoadingOverlay"));
    var banner = document.getElementById("sbDropBanner");
    if (banner) banner.remove();
    var winModal = document.getElementById("sbWinModal");
    if (winModal) winModal.remove();
    var overlay = document.getElementById("sicboGameOverlay");
    if (overlay) overlay.remove();
    var cardScreen = document.getElementById("cardGameScreen");
    if (cardScreen) cardScreen.style.display = "block";
  }

  function bindSicBoLobbyCard() {
    var directCards = document.querySelectorAll('[data-game="sicbo"]');
    for (var d = 0; d < directCards.length; d++) {
      var dc = directCards[d];
      if (dc && dc.dataset.sbBound !== "1") {
        dc.dataset.sbBound = "1";
        dc.style.cursor = "pointer";
        dc.style.pointerEvents = "auto";
        dc.addEventListener("click", function (ev) {
          if (ev) {
            ev.preventDefault();
            ev.stopPropagation();
            if (typeof ev.stopImmediatePropagation === "function") {
              ev.stopImmediatePropagation();
            }
          }
          start1To100ThenOpenSicBo();
        }, true);
        dc.addEventListener("pointerdown", function (ev) {
          if (ev) {
            ev.preventDefault();
            ev.stopPropagation();
            if (typeof ev.stopImmediatePropagation === "function") {
              ev.stopImmediatePropagation();
            }
          }
          start1To100ThenOpenSicBo();
        }, true);
      }
    }

    var nodes = document.querySelectorAll("div, span, p, button, a");
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      if (!el || el.children.length > 0) continue;
      if (el.closest("#sicboGameOverlay") || el.closest("#sbLoadingOverlay") || el.closest("#winJsRedScreen")) continue;
      var t = (el.textContent || "").trim().toLowerCase();
      if (t === "sicbo" || t === "sic bo") {
        var card = el.closest(".yd245-10slot-card") || el.closest(".game-card-item-v2") || el.closest("[class*='card']") || el.parentElement;
        if (card && card.dataset.sbBound !== "1") {
          card.dataset.sbBound = "1";
          card.style.cursor = "pointer";
          card.style.pointerEvents = "auto";
          card.addEventListener("click", function (ev) {
            if (ev) {
              ev.preventDefault();
              ev.stopPropagation();
              if (typeof ev.stopImmediatePropagation === "function") {
                ev.stopImmediatePropagation();
              }
            }
            start1To100ThenOpenSicBo();
          }, true);
          card.addEventListener("pointerdown", function (ev) {
            if (ev) {
              ev.preventDefault();
              ev.stopPropagation();
              if (typeof ev.stopImmediatePropagation === "function") {
                ev.stopImmediatePropagation();
              }
            }
            start1To100ThenOpenSicBo();
          }, true);
        }
      }
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bindSicBoLobbyCard);
  } else {
    bindSicBoLobbyCard();
  }
  setInterval(bindSicBoLobbyCard, 400);

  window.openSicBo = start1To100ThenOpenSicBo;
  window.closeSicBo = closeSicBo;
  window.SicBoGame = function () { start1To100ThenOpenSicBo(); };
})();
