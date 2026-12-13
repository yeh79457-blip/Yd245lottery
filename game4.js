(function () {
  // ပုံအားလုံး တန်းတူ (equal probability) ကျမည် (group မခွဲတော့ပါ)
  // ဇ ပုံကျနှုန်း: ပွဲ 20 လောက်မှ 1-2 ကြိမ်ခန့် (~7.5% per spin) | ကျန်ပွဲများ ဇ လုံးဝမကျပါ
  // ဇ ကျသည့်ပွဲတွင်လည်း ဇ ပုံ ၁ ပုံသာ ကျမည် (X2 ~4.9%, X3 ~1.9%, X6 ~0.7% အချိုး)
  // 2ပုံတူ = 70% (0.70x), 3ပုံတူ = 11x, ဘေးထောင့် 3ထောင့်တူ = 4x, ဘေးထောင့် 4ထောင့်တူ = 8x,
  // 1တန်း = 50x, 2တန်း = 100x, 3တန်း = 200x, အပြည့် (16ကွက်) = 678x (15ကွက်တူ + 1ကွက် ဇ ပါလျှင် 678x * ဇ)
  var G4_IMAGES = [
    { id: "1", src: "./game4img.png/1.png" },
    { id: "1ks", src: "./game4img.png/1ks.png" },

    { id: "2", src: "./game4img.png/2.png" },
    { id: "2ks", src: "./game4img.png/2ks.png" },

    { id: "3", src: "./game4img.png/3.png" },

    { id: "4", src: "./game4img.png/4.png" },
    { id: "4ks", src: "./game4img.png/4ks.png" },
    { id: "4kss", src: "./game4img.png/4kss.png" },

    { id: "5", src: "./game4img.png/5.png" },
    { id: "5ks", src: "./game4img.png/5ks.png" },
    { id: "5kss", src: "./game4img.png/5kss.png" },

    { id: "20", src: "./game4img.png/20.png" },
    { id: "21", src: "./game4img.png/21.png" },
    { id: "23", src: "./game4img.png/23.png" },
    { id: "24", src: "./game4img.png/24.png" },
    { id: "25", src: "./game4img.png/25.png" },
    { id: "26", src: "./game4img.png/26.png" },
    { id: "27", src: "./game4img.png/27.png" },
    { id: "28", src: "./game4img.png/28.png" },
    { id: "29", src: "./game4img.png/29.png" },
    { id: "30", src: "./game4img.png/30.png" }
  ];

  // ဇ ပုံများ (x2, x3, x6)
  var G4_MULTIPLIERS = [
    { id: "x2", mult: 2, src: "./game4img.png/x2.png" },
    { id: "x3", mult: 3, src: "./game4img.png/x3.png" },
    { id: "x6", mult: 6, src: "./game4img.png/x6.png" }
  ];

  // တစ်ပွဲတွင် ဇ ပါမည့် ဖြစ်နိုင်ခြေ = 7.5% (ပွဲ 20 တွင် ပျမ်းမျှ 1.5 ကြိမ်ခန့်)
  var SPIN_MULTIPLIER_CHANCE = 0.075;

  // အရှေ့ ၂ တန်း = 3s, နောက်တစ်တန်း = 4s, နောက်ဆုံးအတန်း = 6s
  var COLUMN_DURATIONS_MS = [3000, 3000, 4000, 6000];
  var BET_STEPS = [100, 200, 500, 1000, 5000];
  var DAILY_TRIGGER_COUNT = 7;
  var SCHEDULE_STORAGE_KEY = "yd245_g4_daily_schedule_v1";

  var CORNER_CELLS = [0, 3, 12, 15];

  var WIN_LINES_4 = [
    [0, 1, 2, 3],
    [4, 5, 6, 7],
    [8, 9, 10, 11],
    [12, 13, 14, 15],
    [0, 4, 8, 12],
    [1, 5, 9, 13],
    [2, 6, 10, 14],
    [3, 7, 11, 15],
    [0, 5, 10, 15],
    [3, 6, 9, 12]
  ];

  var state = {
    isOpen: false,
    isLoading: false,
    isSpinning: false,
    isAuto: false,
    betIdx: 0,
    grid: [4, 5, 6, 7, 4, 8, 5, 6, 4, 7, 8, 5, 6, 4, 7, 8],
    history: [],
    loadTimer: null,
    dropTimers: [],
    autoNextTimer: null,
    bigWinAutoTimer: null,
    bigWinCountTimer: null
  };

  function isMultiplierCell(cellVal) {
    return typeof cellVal === "number" && cellVal < 0;
  }

  function getMultiplierItem(cellVal) {
    if (!isMultiplierCell(cellVal)) return null;
    var mIdx = Math.abs(cellVal) - 1;
    return G4_MULTIPLIERS[mIdx] || null;
  }

  function getCellEntry(cellVal) {
    if (isMultiplierCell(cellVal)) {
      var mItem = getMultiplierItem(cellVal);
      return {
        isMult: true,
        id: mItem ? mItem.id : "x2",
        mult: mItem ? mItem.mult : 2,
        src: mItem ? mItem.src : "./game4img.png/x2.png"
      };
    }
    var safeIdx = ((cellVal % G4_IMAGES.length) + G4_IMAGES.length) % G4_IMAGES.length;
    var imgItem = G4_IMAGES[safeIdx];
    return {
      isMult: false,
      id: imgItem.id,
      mult: 1,
      src: imgItem.src
    };
  }

  function getDateKey(d) {
    var dt = d || new Date();
    var y = dt.getFullYear();
    var m = String(dt.getMonth() + 1).padStart(2, "0");
    var day = String(dt.getDate()).padStart(2, "0");
    return y + "-" + m + "-" + day;
  }

  function formatSecondsToHMS(totalSec) {
    var s = ((Math.round(totalSec) % 86400) + 86400) % 86400;
    var hh = String(Math.floor(s / 3600)).padStart(2, "0");
    var mm = String(Math.floor((s % 3600) / 60)).padStart(2, "0");
    var ss = String(s % 60).padStart(2, "0");
    return hh + ":" + mm + ":" + ss;
  }

  function pickScheduledMode() {
    var r = Math.random();
    if (r < 0.08) return "full";
    if (r < 0.25) return "line3";
    if (r < 0.55) return "line2";
    return "line1";
  }

  function generateDailySchedule(dateStr) {
    var bucketSize = Math.floor(86400 / DAILY_TRIGGER_COUNT);
    var slots = [];
    for (var i = 0; i < DAILY_TRIGGER_COUNT; i++) {
      var startSec = i * bucketSize + 5;
      var endSec = Math.min(86395, (i + 1) * bucketSize - 5);
      var chosenSec = startSec + Math.floor(Math.random() * Math.max(1, endSec - startSec + 1));
      slots.push({
        id: dateStr + "_" + i,
        secOfDay: chosenSec,
        timeStr: formatSecondsToHMS(chosenSec),
        mode: pickScheduledMode(),
        used: false
      });
    }
    return {
      date: dateStr,
      slots: slots
    };
  }

  function getTodaySchedule() {
    var todayKey = getDateKey(new Date());
    try {
      var raw = localStorage.getItem(SCHEDULE_STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && parsed.date === todayKey && Array.isArray(parsed.slots) && parsed.slots.length === DAILY_TRIGGER_COUNT) {
          return parsed;
        }
      }
    } catch (e) {}

    var fresh = generateDailySchedule(todayKey);
    try {
      localStorage.setItem(SCHEDULE_STORAGE_KEY, JSON.stringify(fresh));
    } catch (e) {}
    return fresh;
  }

  function saveSchedule(sched) {
    try {
      localStorage.setItem(SCHEDULE_STORAGE_KEY, JSON.stringify(sched));
    } catch (e) {}
  }

  function consumeScheduledSlotIfMatched(nowDate) {
    var dt = nowDate || new Date();
    var sched = getTodaySchedule();
    var nowSec = dt.getHours() * 3600 + dt.getMinutes() * 60 + dt.getSeconds();

    var bestSlot = null;
    var bestDiff = 3;

    for (var i = 0; i < sched.slots.length; i++) {
      var sl = sched.slots[i];
      if (sl.used) continue;
      var diff = Math.abs(nowSec - sl.secOfDay);
      if (diff <= 2 && diff < bestDiff) {
        bestDiff = diff;
        bestSlot = sl;
      }
    }

    if (!bestSlot) return null;
    bestSlot.used = true;
    saveSchedule(sched);
    return bestSlot;
  }

  function buildControlledGridForMode(mode) {
    var imgIdx = Math.floor(Math.random() * G4_IMAGES.length);
    var otherIdx = (imgIdx + 1 + Math.floor(Math.random() * Math.max(1, G4_IMAGES.length - 1))) % G4_IMAGES.length;

    var g = [];
    for (var i = 0; i < 16; i++) {
      g.push(otherIdx);
    }

    if (mode === "full") {
      for (var a = 0; a < 16; a++) {
        g[a] = imgIdx;
      }
      return g;
    }

    var lineCount = mode === "line3" ? 3 : (mode === "line2" ? 2 : 1);
    var horizontalRows = [
      [0, 1, 2, 3],
      [4, 5, 6, 7],
      [8, 9, 10, 11],
      [12, 13, 14, 15]
    ];

    var rowOrder = [0, 1, 2, 3].sort(function () {
      return Math.random() - 0.5;
    });

    for (var r = 0; r < lineCount; r++) {
      var cells = horizontalRows[rowOrder[r]];
      for (var c = 0; c < cells.length; c++) {
        g[cells[c]] = imgIdx;
      }
    }

    return g;
  }

  function clearAutoTimer() {
    if (state.autoNextTimer) {
      clearTimeout(state.autoNextTimer);
      state.autoNextTimer = null;
    }
  }

  function syncAutoUI() {
    var autoBtn = document.getElementById("g4AutoBtn");
    if (!autoBtn) return;
    if (state.isAuto) {
      autoBtn.classList.add("active");
      autoBtn.textContent = "AUTO · ON";
    } else {
      autoBtn.classList.remove("active");
      autoBtn.textContent = "AUTO";
    }
  }

  function stopAutoSpin() {
    state.isAuto = false;
    clearAutoTimer();
    syncAutoUI();
  }

  function clearDropTimers() {
    state.dropTimers.forEach(function (t) {
      clearInterval(t);
      clearTimeout(t);
    });
    state.dropTimers = [];
  }

  function clearBigWinTimers() {
    if (state.bigWinAutoTimer) {
      clearTimeout(state.bigWinAutoTimer);
      state.bigWinAutoTimer = null;
    }
    if (state.bigWinCountTimer) {
      clearInterval(state.bigWinCountTimer);
      state.bigWinCountTimer = null;
    }
  }

  function pickNormalImageIndex() {
    return Math.floor(Math.random() * G4_IMAGES.length);
  }

  function pickMultiplierToken() {
    var r = Math.random();
    if (r < 0.10) return -3;
    if (r < 0.35) return -2;
    return -1;
  }

  function buildSpinOutcomeGrid(allowMultiplierThisSpin) {
    var g = [];
    for (var i = 0; i < 16; i++) {
      g.push(pickNormalImageIndex());
    }

    if (allowMultiplierThisSpin && Math.random() < SPIN_MULTIPLIER_CHANCE) {
      var multPos = Math.floor(Math.random() * 16);
      g[multPos] = pickMultiplierToken();
    }

    return g;
  }

  function getBetAmount() {
    return BET_STEPS[state.betIdx] || 100;
  }

  function parseBalText(txt) {
    var n = parseFloat(String(txt || "").replace(/[^0-9.-]/g, ""));
    return isNaN(n) ? null : n;
  }

  function formatK(val) {
    var n = Math.max(0, Number(val || 0));
    return "K" + n.toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  }

  function formatKsPlain(val) {
    var n = Math.max(0, Math.round(Number(val || 0)));
    return n + "ks";
  }

  function getBalance() {
    if (typeof window.currentUserUnit === "number" && !isNaN(window.currentUserUnit)) {
      return Number(window.currentUserUnit);
    }
    var el = document.getElementById("userUnit");
    if (el) {
      var parsed = parseBalText(el.textContent);
      if (parsed !== null) return parsed;
    }
    try {
      var saved = parseFloat(localStorage.getItem("yd245_slot4_bal_v1") || "10000");
      if (!isNaN(saved)) return saved;
    } catch (e) {}
    return 10000;
  }

  function setBalance(nextVal) {
    var clean = Math.max(0, Number(Number(nextVal || 0).toFixed(2)));
    window.currentUserUnit = clean;
    try {
      localStorage.setItem("yd245_slot4_bal_v1", String(clean));
    } catch (e) {}

    if (typeof window.saveUserData === "function") {
      try { window.saveUserData(); } catch (e) {}
    }
    if (typeof window.updateUnitsDisplay === "function") {
      try { window.updateUnitsDisplay(); } catch (e) {}
    }

    ["userUnit", "wingoBalance", "likegoBalance", "meModalUnit"].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.textContent = formatK(clean);
    });

    var g4Bal = document.getElementById("g4BalVal");
    if (g4Bal) g4Bal.textContent = formatK(clean);
  }

  function hideWinBanner() {
    var box = document.getElementById("g4WinBanner");
    if (!box) return;
    box.className = "g4-win-banner";
    box.innerHTML = "";
  }

  function hideBigWinCenter() {
    clearBigWinTimers();
    var overlay = document.getElementById("g4BigWinOverlay");
    if (overlay) {
      overlay.classList.remove("show");
    }
  }

  function showBigWinCenter(finalWin) {
    clearBigWinTimers();
    var overlay = document.getElementById("g4BigWinOverlay");
    var titleEl = document.getElementById("g4BigWinTitle");
    var numEl = document.getElementById("g4BigWinAmount");
    if (!overlay || !titleEl || !numEl) return;

    var targetNum = Math.max(2100, Math.round(Number(finalWin || 2100)));
    var startNum = Math.min(2100, Math.floor(targetNum * 0.25));
    var currentNum = startNum;

    titleEl.textContent = "Win " + targetNum.toLocaleString("en-US");
    numEl.textContent = "0";
    overlay.classList.add("show");

    var steps = 36;
    var stepVal = Math.max(1, Math.ceil((targetNum - startNum) / steps));

    state.bigWinCountTimer = setInterval(function () {
      currentNum += stepVal;
      if (currentNum >= targetNum) {
        currentNum = targetNum;
        clearInterval(state.bigWinCountTimer);
        state.bigWinCountTimer = null;
      }
      numEl.textContent = currentNum.toLocaleString("en-US");
    }, 55);

    state.bigWinAutoTimer = setTimeout(function () {
      hideBigWinCenter();
    }, 3000);
  }

  function showWinTierBanner(winAmt, multRatio) {
    hideWinBanner();
    var box = document.getElementById("g4WinBanner");
    if (!box) return;

    var tierClass = "tier-green";
    var line2 = formatKsPlain(winAmt) + " win အနိုင်ရရှိပါသည်။";

    if (multRatio > 10) {
      tierClass = "tier-gold";
      line2 = formatKsPlain(winAmt) + " အနိုင်ရရှိပါသည်။";
    } else if (multRatio > 4) {
      tierClass = "tier-purple";
      line2 = "Win " + formatKsPlain(winAmt) + " အနိုင်ရရှိပါသည်။";
    }

    box.className = "g4-win-banner show " + tierClass;
    box.innerHTML =
      '<div class="g4-wb-line1">ဂုဏ်ယူပါတယ်ရှင့်</div>' +
      '<div class="g4-wb-line2">' + line2 + "</div>";
  }

  function syncBetUI() {
    var betAmt = getBetAmount();
    var betEl = document.getElementById("g4BetVal");
    if (betEl) betEl.textContent = formatK(betAmt);

    var spinBtn = document.getElementById("g4SpinBtn");
    if (spinBtn) spinBtn.textContent = "SPIN · " + formatK(betAmt);
  }

  function addHistoryEntry(betAmt, winAmt, summaryText) {
    var now = new Date();
    var hh = String(now.getHours()).padStart(2, "0");
    var mm = String(now.getMinutes()).padStart(2, "0");
    var ss = String(now.getSeconds()).padStart(2, "0");

    state.history.unshift({
      time: hh + ":" + mm + ":" + ss,
      bet: betAmt,
      win: winAmt,
      summary: summaryText
    });

    if (state.history.length > 20) {
      state.history.length = 20;
    }

    renderHistory();
  }

  function renderHistory() {
    var listEl = document.getElementById("g4HistoryList");
    if (!listEl) return;

    if (!state.history.length) {
      listEl.innerHTML = '<div class="g4-hist-empty">မှတ်တမ်း မရှိသေးပါ</div>';
      return;
    }

    listEl.innerHTML = state.history.map(function (h) {
      var isWin = h.win > 0;
      var amtClass = isWin ? "g4-hist-win" : "g4-hist-loss";
      var amtText = isWin ? ("+" + formatK(h.win)) : ("-" + formatK(h.bet));
      return [
        '<div class="g4-hist-item">',
        '  <span class="g4-hist-time">[' + h.time + "] ထိုး " + formatK(h.bet) + " · " + h.summary + "</span>",
        '  <span class="' + amtClass + '">' + amtText + "</span>",
        "</div>"
      ].join("");
    }).join("");
  }

  function buildCellMarkup(cellVal) {
    var entry = getCellEntry(cellVal);
    return (
      '<img src="' + entry.src + '" alt="' + entry.id + '" ' +
      'onerror="this.style.display=\'none\';">'
    );
  }

  function renderCell(idx, dropAnim) {
    var cell = document.getElementById("g4Cell" + idx);
    if (!cell) return;
    cell.innerHTML = buildCellMarkup(state.grid[idx]);
    cell.classList.remove("drop-in");
    if (dropAnim) {
      void cell.offsetWidth;
      cell.classList.add("drop-in");
    }
  }

  function renderAllCells(dropAnim) {
    for (var i = 0; i < 16; i++) {
      renderCell(i, Boolean(dropAnim));
    }
  }

  function ensureStyle() {
    if (document.getElementById("yd245Game4Style")) return;
    var st = document.createElement("style");
    st.id = "yd245Game4Style";
    st.textContent = [
      "#yd245Game4Screen{position:fixed;inset:0;z-index:2147483647;display:none;flex-direction:column;background:radial-gradient(circle at top,#3b1228 0%,#160814 65%,#09050d 100%);color:#fff;font-family:sans-serif;padding:10px 12px;box-sizing:border-box;overflow-y:auto;}",
      "#yd245Game4Screen.open{display:flex;}",
      "#g4LoadView{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;text-align:center;}",
      ".g4-load-title{font-size:19px;font-weight:900;color:#fde047;}",
      ".g4-load-pct{font-size:28px;font-weight:900;color:#4ade80;}",
      ".g4-load-track{width:min(82vw,340px);height:16px;background:rgba(15,23,42,0.9);border:2px solid #facc15;border-radius:999px;overflow:hidden;padding:2px;box-sizing:border-box;}",
      ".g4-load-fill{height:100%;width:1%;background:linear-gradient(90deg,#f59e0b,#22c55e);border-radius:999px;transition:width 0.04s linear;}",
      "#g4MainView{flex:1;display:none;flex-direction:column;gap:8px;position:relative;}",
      "#g4MainView.show{display:flex;}",
      ".g4-top{display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:nowrap;}",
      ".g4-back{border:1.5px solid #facc15;background:#1e293b;color:#fde047;border-radius:9px;padding:6px 10px;font-size:11.5px;font-weight:900;cursor:pointer;white-space:nowrap;flex-shrink:0;}",
      ".g4-title{font-size:14.5px;font-weight:900;color:#fde047;text-align:center;line-height:1.15;flex:1;min-width:0;}",
      ".g4-bal{background:rgba(15,23,42,0.9);border:1.5px solid #facc15;border-radius:999px;padding:6px 10px;font-size:11.5px;font-weight:900;color:#4ade80;white-space:nowrap;flex-shrink:0;}",
      ".g4-stage{position:relative;background:rgba(24,10,24,0.92);border:2px solid rgba(250,204,21,0.75);border-radius:18px;padding:8px 10px;box-shadow:0 10px 24px rgba(0,0,0,0.55);text-align:center;display:flex;flex-direction:column;gap:6px;}",
      ".g4-win-banner{display:none;border-radius:11px;padding:6px 10px;text-align:center;font-weight:900;cursor:pointer;line-height:1.3;max-width:100%;box-sizing:border-box;}",
      ".g4-win-banner.show{display:block;}",
      ".g4-win-banner.tier-green{background:linear-gradient(90deg,#15803d,#22c55e);border:2px solid #86efac;color:#ffffff;box-shadow:0 0 14px rgba(34,197,94,0.75);}",
      ".g4-win-banner.tier-purple{background:linear-gradient(90deg,#6b21a8,#9333ea);border:2px solid #e9d5ff;color:#ffffff;box-shadow:0 0 16px rgba(168,85,247,0.85);}",
      ".g4-win-banner.tier-gold{background:linear-gradient(135deg,#eab308,#f59e0b,#ca8a04);border:2px solid #fef08a;color:#1e1b4b;box-shadow:0 0 22px rgba(253,224,71,1),0 0 12px rgba(245,158,11,0.9);animation:g4GoldPulse 0.9s infinite alternate;}",
      "@keyframes g4GoldPulse{0%{box-shadow:0 0 14px rgba(253,224,71,0.8);}100%{box-shadow:0 0 26px rgba(254,240,138,1);}}",
      ".g4-wb-line1{font-size:12px;font-weight:900;line-height:1.25;}",
      ".g4-wb-line2{font-size:12.5px;font-weight:900;line-height:1.25;}",
      ".g4-reels-board{position:relative;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:7px;overflow:hidden;padding:5px;background:rgba(9,13,22,0.78);border-radius:14px;border:1.5px solid rgba(250,204,21,0.45);}",
      ".g4-col{position:relative;display:flex;flex-direction:column;gap:6px;}",
      ".g4-col:not(:last-child)::after{content:'';position:absolute;top:2px;bottom:2px;right:-4.5px;width:2.5px;border-radius:999px;background:linear-gradient(180deg,rgba(250,204,21,0.18),rgba(250,204,21,0.95) 50%,rgba(250,204,21,0.18));box-shadow:0 0 8px rgba(250,204,21,0.55);pointer-events:none;}",
      ".g4-cell{height:62px;border-radius:10px;border:2px solid rgba(250,204,21,0.45);background:linear-gradient(180deg,#1e293b,#0f172a);display:flex;align-items:center;justify-content:center;padding:3px;box-sizing:border-box;overflow:hidden;box-shadow:inset 0 2px 6px rgba(0,0,0,0.45);transition:transform 0.14s ease,box-shadow 0.14s ease,border-color 0.14s ease;}",
      ".g4-cell img{width:100%;height:100%;object-fit:contain;display:block;}",
      ".g4-cell.spinning{border-color:#f59e0b;}",
      ".g4-cell.locked{border-color:#22c55e;background:linear-gradient(180deg,#14532d,#052e16);}",
      ".g4-cell.win-hit{border-color:#fde047;background:linear-gradient(180deg,#ca8a04,#713f12);box-shadow:0 0 15px rgba(253,224,71,0.95),inset 0 0 8px rgba(254,240,138,0.8);transform:scale(1.04);z-index:2;}",
      ".g4-cell.win-hit.multi-hit{border-color:#4ade80;box-shadow:0 0 20px rgba(74,222,128,1),0 0 10px rgba(253,224,71,0.95);transform:scale(1.06);}",
      ".g4-cell.drop-in{animation:g4DropDown 0.16s ease-out;}",
      "@keyframes g4DropDown{0%{transform:translateY(-30px);opacity:0.3;}100%{transform:translateY(0);opacity:1;}}",
      "#g4BigWinOverlay{position:fixed;inset:0;z-index:2147483647;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,0.62);backdrop-filter:blur(2px);cursor:pointer;padding:16px;box-sizing:border-box;}",
      "#g4BigWinOverlay.show{display:flex;}",
      ".g4-bigwin-card{width:min(88vw,330px);border-radius:22px;padding:22px 18px;text-align:center;background:radial-gradient(circle at top,#fef08a 0%,#eab308 38%,#854d0e 85%,#422006 100%);border:3px solid #fef9c3;box-shadow:0 0 36px rgba(253,224,71,0.95),0 0 65px rgba(245,158,11,0.85);animation:g4BigGlow 0.75s infinite alternate;}",
      "@keyframes g4BigGlow{0%{transform:scale(0.98);box-shadow:0 0 24px rgba(253,224,71,0.8);}100%{transform:scale(1.03);box-shadow:0 0 44px rgba(254,240,138,1);}}",
      ".g4-bigwin-title{font-size:26px;font-weight:900;color:#1e1b4b;text-shadow:0 1px 0 #fef9c3;margin-bottom:8px;}",
      ".g4-bigwin-amt{font-size:34px;font-weight:900;color:#ffffff;text-shadow:0 2px 10px rgba(0,0,0,0.75);letter-spacing:0.5px;}",
      ".g4-bigwin-sub{margin-top:8px;font-size:11.5px;font-weight:800;color:#fef9c3;}",
      ".g4-controls{background:rgba(15,23,42,0.95);border:1.5px solid rgba(250,204,21,0.55);border-radius:16px;padding:10px;display:flex;flex-direction:column;gap:8px;}",
      ".g4-bet-row{display:flex;align-items:center;justify-content:space-between;gap:8px;}",
      ".g4-step-btn{width:36px;height:34px;border-radius:10px;border:1.5px solid #facc15;background:#1e293b;color:#fde047;font-size:18px;font-weight:900;cursor:pointer;}",
      ".g4-bet-box{flex:1;text-align:center;background:#090d16;border:1px solid rgba(250,204,21,0.4);border-radius:10px;padding:6px;font-size:13.5px;font-weight:900;color:#fef08a;}",
      ".g4-action-row{display:grid;grid-template-columns:minmax(0,1fr) 88px;gap:8px;align-items:stretch;}",
      ".g4-spin-btn{width:100%;padding:11px;border:none;border-radius:12px;background:linear-gradient(90deg,#16a34a,#22c55e);color:#fff;font-size:14.5px;font-weight:900;cursor:pointer;box-shadow:0 6px 16px rgba(22,163,74,0.45);}",
      ".g4-spin-btn:disabled{opacity:0.55;cursor:not-allowed;}",
      ".g4-auto-btn{border:1.5px solid #facc15;border-radius:12px;background:#1e293b;color:#fde047;font-size:12px;font-weight:900;cursor:pointer;padding:0 8px;white-space:nowrap;}",
      ".g4-auto-btn.active{background:linear-gradient(90deg,#eab308,#f59e0b);color:#1e1b4b;border-color:#fef08a;box-shadow:0 0 12px rgba(250,204,21,0.75);}",
      ".g4-history{background:rgba(15,23,42,0.92);border:1.5px solid rgba(250,204,21,0.4);border-radius:14px;padding:8px 10px;display:flex;flex-direction:column;gap:6px;}",
      ".g4-hist-title{font-size:12px;font-weight:900;color:#fde047;}",
      ".g4-hist-list{max-height:110px;overflow-y:auto;display:flex;flex-direction:column;gap:4px;}",
      ".g4-hist-item{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:11.5px;padding:4px 6px;border-radius:8px;background:rgba(30,41,59,0.75);}",
      ".g4-hist-time{color:#cbd5e1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}",
      ".g4-hist-win{color:#4ade80;font-weight:900;white-space:nowrap;}",
      ".g4-hist-loss{color:#fca5a5;font-weight:800;white-space:nowrap;}",
      ".g4-hist-empty{font-size:11.5px;color:#94a3b8;text-align:center;padding:6px 0;}"
    ].join("");
    document.head.appendChild(st);
  }

  function ensureScreen() {
    ensureStyle();
    if (document.getElementById("yd245Game4Screen")) return;

    var cols = [
      [0, 4, 8, 12],
      [1, 5, 9, 13],
      [2, 6, 10, 14],
      [3, 7, 11, 15]
    ];

    var boardHtml = cols.map(function (colCells, cIdx) {
      var cellsInCol = colCells.map(function (cellIdx) {
        return '<div class="g4-cell" id="g4Cell' + cellIdx + '"></div>';
      }).join("");
      return '<div class="g4-col" id="g4Col' + cIdx + '">' + cellsInCol + "</div>";
    }).join("");

    var scr = document.createElement("div");
    scr.id = "yd245Game4Screen";
    scr.innerHTML = [
      '<div id="g4LoadView">',
      '  <div class="g4-load-title">One piece Slot game ဝင်ရောက်နေပါသည်...</div>',
      '  <div class="g4-load-pct" id="g4LoadPct">1%</div>',
      '  <div class="g4-load-track"><div class="g4-load-fill" id="g4LoadFill"></div></div>',
      "</div>",
      '<div id="g4MainView">',
      '  <div class="g4-top">',
      '    <button type="button" class="g4-back" id="g4BackBtn">‹ နောက်သို့</button>',
      '    <div class="g4-title">One piece Slot game</div>',
      '    <div class="g4-bal" id="g4BalVal">' + formatK(getBalance()) + "</div>",
      "  </div>",
      '  <div class="g4-stage">',
      '    <div class="g4-win-banner" id="g4WinBanner"></div>',
      '    <div class="g4-reels-board">' + boardHtml + "</div>",
      "  </div>",
      '  <div class="g4-controls">',
      '    <div class="g4-bet-row">',
      '      <button type="button" class="g4-step-btn" id="g4BetMinus">-</button>',
      '      <div class="g4-bet-box">ထိုးကြေး: <span id="g4BetVal">' + formatK(getBetAmount()) + "</span></div>",
      '      <button type="button" class="g4-step-btn" id="g4BetPlus">+</button>',
      "    </div>",
      '    <div class="g4-action-row">',
      '      <button type="button" class="g4-spin-btn" id="g4SpinBtn">SPIN · ' + formatK(getBetAmount()) + "</button>",
      '      <button type="button" class="g4-auto-btn" id="g4AutoBtn">AUTO</button>',
      "    </div>",
      "  </div>",
      '  <div class="g4-history">',
      '    <div class="g4-hist-title">မှတ်တမ်း</div>',
      '    <div class="g4-hist-list" id="g4HistoryList"><div class="g4-hist-empty">မှတ်တမ်း မရှိသေးပါ</div></div>',
      "  </div>",
      "</div>",
      '<div id="g4BigWinOverlay">',
      '  <div class="g4-bigwin-card" id="g4BigWinCard">',
      '    <div class="g4-bigwin-title" id="g4BigWinTitle">Win 2100</div>',
      '    <div class="g4-bigwin-amt" id="g4BigWinAmount">0</div>',
      '    <div class="g4-bigwin-sub">နှိပ်၍ ပိတ်နိုင်သည်</div>',
      "  </div>",
      "</div>"
    ].join("");

    document.body.appendChild(scr);

    document.getElementById("g4BackBtn").addEventListener("click", function (e) {
      e.preventDefault();
      e.stopPropagation();
      closeGame4();
    });

    document.getElementById("g4WinBanner").addEventListener("click", function () {
      hideWinBanner();
    });

    var bigOverlay = document.getElementById("g4BigWinOverlay");
    bigOverlay.addEventListener("click", function (e) {
      e.preventDefault();
      e.stopPropagation();
      hideBigWinCenter();
    });

    document.getElementById("g4BetMinus").addEventListener("click", function () {
      if (state.isSpinning || state.isLoading) return;
      state.betIdx = Math.max(0, state.betIdx - 1);
      syncBetUI();
    });

    document.getElementById("g4BetPlus").addEventListener("click", function () {
      if (state.isSpinning || state.isLoading) return;
      state.betIdx = Math.min(BET_STEPS.length - 1, state.betIdx + 1);
      syncBetUI();
    });

    document.getElementById("g4SpinBtn").addEventListener("click", function () {
      spinSixteenColumnDrop();
    });

    document.getElementById("g4AutoBtn").addEventListener("click", function () {
      if (state.isLoading) return;
      if (state.isAuto) {
        stopAutoSpin();
      } else {
        state.isAuto = true;
        syncAutoUI();
        if (!state.isSpinning) {
          spinSixteenColumnDrop();
        }
      }
    });

    getTodaySchedule();
    renderAllCells(false);
    syncBetUI();
    syncAutoUI();
    renderHistory();
  }

  function runOneToHundredLoading() {
    clearInterval(state.loadTimer);
    state.isLoading = true;

    var loadView = document.getElementById("g4LoadView");
    var mainView = document.getElementById("g4MainView");
    var pctEl = document.getElementById("g4LoadPct");
    var fillEl = document.getElementById("g4LoadFill");

    if (loadView) loadView.style.display = "flex";
    if (mainView) mainView.classList.remove("show");

    var pct = 1;
    if (pctEl) pctEl.textContent = pct + "%";
    if (fillEl) fillEl.style.width = pct + "%";

    state.loadTimer = setInterval(function () {
      if (!state.isOpen) {
        clearInterval(state.loadTimer);
        state.isLoading = false;
        return;
      }

      pct += 1;
      if (pctEl) pctEl.textContent = pct + "%";
      if (fillEl) fillEl.style.width = pct + "%";

      if (pct >= 100) {
        clearInterval(state.loadTimer);
        state.loadTimer = null;
        state.isLoading = false;
        if (loadView) loadView.style.display = "none";
        if (mainView) mainView.classList.add("show");
        setBalance(getBalance());
        syncBetUI();
        renderAllCells(false);
      }
    }, 25);
  }

  function findExactAdjacentMatches(gridIndices) {
    var used = {};
    var matches = [];

    function sameExactImage(a, b) {
      if (isMultiplierCell(gridIndices[a]) || isMultiplierCell(gridIndices[b])) return false;
      return getCellEntry(gridIndices[a]).id === getCellEntry(gridIndices[b]).id;
    }

    var triples = [
      [0, 1, 2], [1, 2, 3],
      [4, 5, 6], [5, 6, 7],
      [8, 9, 10], [9, 10, 11],
      [12, 13, 14], [13, 14, 15],
      [0, 4, 8], [4, 8, 12],
      [1, 5, 9], [5, 9, 13],
      [2, 6, 10], [6, 10, 14],
      [3, 7, 11], [7, 11, 15]
    ];

    triples.forEach(function (t) {
      if (used[t[0]] || used[t[1]] || used[t[2]]) return;
      if (sameExactImage(t[0], t[1]) && sameExactImage(t[1], t[2])) {
        var item = getCellEntry(gridIndices[t[0]]);
        used[t[0]] = true;
        used[t[1]] = true;
        used[t[2]] = true;
        matches.push({
          cells: t,
          id: item.id,
          size: 3,
          mult: 11
        });
      }
    });

    var pairs = [
      [0, 1], [1, 2], [2, 3],
      [4, 5], [5, 6], [6, 7],
      [8, 9], [9, 10], [10, 11],
      [12, 13], [13, 14], [14, 15],
      [0, 4], [4, 8], [8, 12],
      [1, 5], [5, 9], [9, 13],
      [2, 6], [6, 10], [10, 14],
      [3, 7], [7, 11], [11, 15]
    ];

    pairs.forEach(function (p) {
      if (used[p[0]] || used[p[1]]) return;
      if (sameExactImage(p[0], p[1])) {
        var item = getCellEntry(gridIndices[p[0]]);
        used[p[0]] = true;
        used[p[1]] = true;
        matches.push({
          cells: p,
          id: item.id,
          size: 2,
          mult: 0.70
        });
      }
    });

    return matches;
  }

  function findCornerMatches(gridIndices) {
    var countsById = {};
    var cellsById = {};

    CORNER_CELLS.forEach(function (cIdx) {
      if (isMultiplierCell(gridIndices[cIdx])) return;
      var itemId = getCellEntry(gridIndices[cIdx]).id;
      countsById[itemId] = (countsById[itemId] || 0) + 1;
      if (!cellsById[itemId]) cellsById[itemId] = [];
      cellsById[itemId].push(cIdx);
    });

    var results = [];
    Object.keys(countsById).forEach(function (itemId) {
      var cnt = countsById[itemId];
      if (cnt === 4) {
        results.push({
          id: itemId,
          count: 4,
          mult: 8,
          cells: cellsById[itemId]
        });
      } else if (cnt === 3) {
        results.push({
          id: itemId,
          count: 3,
          mult: 4,
          cells: cellsById[itemId]
        });
      }
    });

    return results;
  }

  function collectBoardMultipliers(gridIndices) {
    var multCells = [];
    var totalMult = 1;
    var labels = [];

    for (var i = 0; i < gridIndices.length; i++) {
      if (isMultiplierCell(gridIndices[i])) {
        var mEntry = getCellEntry(gridIndices[i]);
        multCells.push(i);
        totalMult = totalMult * mEntry.mult;
        labels.push(mEntry.id);
      }
    }

    return {
      cells: multCells,
      factor: totalMult,
      labels: labels
    };
  }

  function checkFifteenPlusMultiplierFullBoard(gridIndices) {
    var multIndices = [];
    var normalCounts = {};
    var normalCellsById = {};

    for (var i = 0; i < gridIndices.length; i++) {
      if (isMultiplierCell(gridIndices[i])) {
        multIndices.push(i);
      } else {
        var nid = getCellEntry(gridIndices[i]).id;
        normalCounts[nid] = (normalCounts[nid] || 0) + 1;
        if (!normalCellsById[nid]) normalCellsById[nid] = [];
        normalCellsById[nid].push(i);
      }
    }

    if (multIndices.length !== 1) return null;

    var matchedIds = Object.keys(normalCounts).filter(function (k) {
      return normalCounts[k] === 15;
    });

    if (matchedIds.length !== 1) return null;

    var mEntry = getCellEntry(gridIndices[multIndices[0]]);
    return {
      id: matchedIds[0],
      multCell: multIndices[0],
      multFactor: mEntry.mult,
      multLabel: mEntry.id
    };
  }

  function getLineCountMultiplier(lineCount) {
    if (lineCount >= 3) return 200;
    if (lineCount === 2) return 100;
    if (lineCount === 1) return 50;
    return 0;
  }

  function scheduleNextAutoSpinIfNeeded() {
    clearAutoTimer();
    if (!state.isAuto || !state.isOpen || state.isLoading || state.isSpinning) return;
    var betAmt = getBetAmount();
    if (getBalance() < betAmt) {
      stopAutoSpin();
      return;
    }
    state.autoNextTimer = setTimeout(function () {
      state.autoNextTimer = null;
      if (state.isAuto && state.isOpen && !state.isLoading && !state.isSpinning) {
        spinSixteenColumnDrop();
      }
    }, 650);
  }

  function applySixteenSlotRules(gridIndices, betAmt) {
    var baseWin = 0;
    var hitCounts = {};
    var winTags = [];
    var isFifteenPlusMult = false;

    function markCells(cells) {
      cells.forEach(function (cIdx) {
        hitCounts[cIdx] = (hitCounts[cIdx] || 0) + 1;
      });
    }

    var firstAllEntry = getCellEntry(gridIndices[0]);
    var isFullBoardMatch = !firstAllEntry.isMult && gridIndices.every(function (gIdx) {
      var e = getCellEntry(gIdx);
      return !e.isMult && e.id === firstAllEntry.id;
    });

    var fifteenPlusMult = !isFullBoardMatch ? checkFifteenPlusMultiplierFullBoard(gridIndices) : null;

    if (isFullBoardMatch) {
      baseWin = Number((betAmt * 678).toFixed(2));
      for (var k = 0; k < 16; k++) {
        markCells([k]);
      }
      winTags.push("16 ကွက် အပြည့် " + formatKsPlain(baseWin));
    } else if (fifteenPlusMult) {
      isFifteenPlusMult = true;
      baseWin = Number((betAmt * 678).toFixed(2));
      for (var m = 0; m < 16; m++) {
        markCells([m]);
      }
      winTags.push("16 ကွက် အပြည့် (" + fifteenPlusMult.multLabel + ") " + formatKsPlain(Number((baseWin * fifteenPlusMult.multFactor).toFixed(2))));
    } else {
      var cornerMatches = findCornerMatches(gridIndices);
      cornerMatches.forEach(function (cm) {
        var cWin = Number((betAmt * cm.mult).toFixed(2));
        baseWin += cWin;
        markCells(cm.cells);
        winTags.push("ဘေးထောင့် " + cm.count + " ထောင့်တူ " + formatKsPlain(cWin));
      });

      var matchedLines = [];
      WIN_LINES_4.forEach(function (line) {
        var firstItem = getCellEntry(gridIndices[line[0]]);
        if (firstItem.isMult) return;
        var targetId = firstItem.id;
        var allExactMatch = line.every(function (cellIdx) {
          var ce = getCellEntry(gridIndices[cellIdx]);
          return !ce.isMult && ce.id === targetId;
        });
        if (allExactMatch) {
          matchedLines.push({
            cells: line,
            id: targetId
          });
        }
      });

      if (matchedLines.length > 0) {
        var lineMult = getLineCountMultiplier(matchedLines.length);
        var lineWin = Number((betAmt * lineMult).toFixed(2));
        baseWin += lineWin;
        matchedLines.forEach(function (m) {
          markCells(m.cells);
        });
        winTags.push(matchedLines.length + " တန်း " + formatKsPlain(lineWin));
      }

      var adjMatches = findExactAdjacentMatches(gridIndices);
      var pairCount = 0;
      var pairWin = 0;
      var tripleCount = 0;
      var tripleWin = 0;

      adjMatches.forEach(function (m) {
        var cWin = Number((betAmt * m.mult).toFixed(2));
        baseWin += cWin;
        markCells(m.cells);
        if (m.size === 2) {
          pairCount += 1;
          pairWin = Number((pairWin + cWin).toFixed(2));
        } else {
          tripleCount += 1;
          tripleWin = Number((tripleWin + cWin).toFixed(2));
        }
      });

      if (tripleCount > 0) {
        winTags.push("3 ပုံတူ " + formatKsPlain(tripleWin));
      }
      if (pairCount > 0) {
        winTags.push("2 ပုံတူ " + formatKsPlain(pairWin));
      }
    }

    var totalWin = Number(baseWin.toFixed(2));
    var boardMult = collectBoardMultipliers(gridIndices);

    if (totalWin > 0 && boardMult.cells.length > 0) {
      markCells(boardMult.cells);
      totalWin = Number((totalWin * boardMult.factor).toFixed(2));
      if (!isFifteenPlusMult) {
        winTags.push(boardMult.labels.join("×") + " -> " + formatKsPlain(totalWin));
      }
    }

    Object.keys(hitCounts).forEach(function (key) {
      var idx = Number(key);
      var el = document.getElementById("g4Cell" + idx);
      if (!el) return;
      el.classList.add("win-hit");
      if (hitCounts[idx] > 1) {
        el.classList.add("multi-hit");
      }
    });

    if (totalWin > 0) {
      setBalance(getBalance() + totalWin);
      var multRatio = betAmt > 0 ? (totalWin / betAmt) : 0;

      if (multRatio > 20) {
        hideWinBanner();
        showBigWinCenter(totalWin);
      } else {
        hideBigWinCenter();
        showWinTierBanner(totalWin, multRatio);
      }

      var summaryLabel = "အနိုင် " + (winTags.join(", ") || formatKsPlain(totalWin));
      addHistoryEntry(betAmt, totalWin, summaryLabel);
    } else {
      hideWinBanner();
      hideBigWinCenter();
      addHistoryEntry(betAmt, 0, "မပေါက်ပါ");
    }

    scheduleNextAutoSpinIfNeeded();
  }

  function spinSixteenColumnDrop() {
    if (state.isSpinning || state.isLoading) return;
    clearAutoTimer();
    var betAmt = getBetAmount();
    var bal = getBalance();

    if (bal < betAmt) {
      stopAutoSpin();
      hideWinBanner();
      addHistoryEntry(betAmt, 0, "လက်ကျန်ငွေမလောက်");
      return;
    }

    clearDropTimers();
    hideWinBanner();
    hideBigWinCenter();
    state.isSpinning = true;

    var spinBtn = document.getElementById("g4SpinBtn");
    if (spinBtn) spinBtn.disabled = true;

    setBalance(bal - betAmt);

    var matchedSlot = consumeScheduledSlotIfMatched(new Date());
    var finalGrid = matchedSlot
      ? buildControlledGridForMode(matchedSlot.mode)
      : buildSpinOutcomeGrid(true);

    for (var i = 0; i < 16; i++) {
      var c = document.getElementById("g4Cell" + i);
      if (c) {
        c.classList.remove("locked", "win-hit", "multi-hit");
        c.classList.add("spinning");
      }
    }

    var columns = [
      [0, 4, 8, 12],
      [1, 5, 9, 13],
      [2, 6, 10, 14],
      [3, 7, 11, 15]
    ];

    var settledColumns = 0;

    columns.forEach(function (colCells, colIdx) {
      var colDuration = COLUMN_DURATIONS_MS[colIdx] || 3000;
      var colStartTime = Date.now();
      var colSettledCells = 0;

      colCells.forEach(function (cellIdx, rowPos) {
        var cellStartDelay = rowPos * 110;
        var cellStopAt = colStartTime + colDuration - (colCells.length - 1 - rowPos) * 110;

        var startTimer = setTimeout(function () {
          if (!state.isOpen) return;

          var tickTimer = setInterval(function () {
            if (!state.isOpen) {
              clearInterval(tickTimer);
              return;
            }

            if (Date.now() >= cellStopAt) {
              clearInterval(tickTimer);
              state.grid[cellIdx] = finalGrid[cellIdx];
              renderCell(cellIdx, true);

              var cellEl = document.getElementById("g4Cell" + cellIdx);
              if (cellEl) {
                cellEl.classList.remove("spinning");
                cellEl.classList.add("locked");
              }

              colSettledCells += 1;
              if (colSettledCells === colCells.length) {
                settledColumns += 1;
                if (settledColumns === columns.length) {
                  clearDropTimers();
                  state.isSpinning = false;
                  var btn = document.getElementById("g4SpinBtn");
                  if (btn) btn.disabled = false;

                  state.grid = finalGrid.slice();
                  renderAllCells(false);
                  applySixteenSlotRules(state.grid.slice(), betAmt);
                }
              }
            } else {
              state.grid[cellIdx] = pickNormalImageIndex();
              renderCell(cellIdx, true);
            }
          }, 70);

          state.dropTimers.push(tickTimer);
        }, cellStartDelay);

        state.dropTimers.push(startTimer);
      });
    });
  }

  function openGame4() {
    ensureScreen();
    stopAutoSpin();
    clearDropTimers();
    hideWinBanner();
    hideBigWinCenter();
    state.isSpinning = false;
    state.isOpen = true;

    var tenScr = document.getElementById("yd245NewSlotScreen");
    if (tenScr) tenScr.classList.remove("open");

    var scr = document.getElementById("yd245Game4Screen");
    if (scr) scr.classList.add("open");

    runOneToHundredLoading();
  }

  function closeGame4() {
    stopAutoSpin();
    clearInterval(state.loadTimer);
    clearDropTimers();
    hideBigWinCenter();
    state.loadTimer = null;
    state.isLoading = false;
    state.isSpinning = false;
    state.isOpen = false;

    var scr = document.getElementById("yd245Game4Screen");
    if (scr) scr.classList.remove("open");

    if (typeof window.openNewSlotScreen === "function") {
      window.openNewSlotScreen();
    }
    syncSlot4LobbyCard();
  }

  function syncSlot4LobbyCard() {
    var cards = document.querySelectorAll('[data-new-slot-id="new-slot-4"], [data-10slot-id="s4"]');
    cards.forEach(function (card) {
      if (!card.dataset.g4Bound) {
        card.dataset.g4Bound = "1";
        card.addEventListener("click", function (e) {
          e.preventDefault();
          e.stopPropagation();
          if (typeof e.stopImmediatePropagation === "function") {
            e.stopImmediatePropagation();
          }
          openGame4();
        }, true);
      }

      if (card.matches('[data-new-slot-id="new-slot-4"]') && card.dataset.g4Styled !== "1") {
        card.dataset.g4Styled = "1";
        card.innerHTML =
          '<div class="yd245-ns-body" style="padding:0;display:flex;align-items:center;justify-content:center;overflow:hidden;background:#1a0b18;">' +
          '  <img src="./one.png/one.png" alt="One piece slot game" ' +
          'style="width:100%;height:100%;min-height:110px;max-height:135px;object-fit:cover;display:block;" ' +
          'onerror="this.style.display=\'none\';">' +
          "</div>" +
          '<div class="yd245-ns-foot">One piece slot game</div>';
      }
    });
  }

  window.openGame4 = openGame4;
  window.closeGame4 = closeGame4;

  function boot() {
    ensureScreen();
    syncSlot4LobbyCard();
    if (document.body && typeof MutationObserver !== "undefined") {
      var obs = new MutationObserver(function () {
        syncSlot4LobbyCard();
      });
      obs.observe(document.body, { childList: true, subtree: true });
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
  setInterval(syncSlot4LobbyCard, 1200);
})();
