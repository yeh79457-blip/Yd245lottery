(function () {
  var G4_IMG_PREFIX = "./"; // ပုံတွေကို root ထဲ တစ်ပုံချင်း တင်ထားရင် "./" (folder ထဲဆို "./images/" လို့ပြောင်းပါ)

  var G4_IMAGES = [
    { id: "1", src: G4_IMG_PREFIX + "slot1.png" },
    { id: "1ks", src: G4_IMG_PREFIX + "slot1ks.png" },
    { id: "2", src: G4_IMG_PREFIX + "slot2.png" },
    { id: "2ks", src: G4_IMG_PREFIX + "slot2ks.png" },
    { id: "3", src: G4_IMG_PREFIX + "slot3.png" },
    { id: "4", src: G4_IMG_PREFIX + "slot4.png" },
    { id: "4ks", src: G4_IMG_PREFIX + "slot4ks.png" },
    { id: "4kss", src: G4_IMG_PREFIX + "slot4kss.png" },
    { id: "5", src: G4_IMG_PREFIX + "slot5.png" },
    { id: "5ks", src: G4_IMG_PREFIX + "slot5ks.png" },
    { id: "5kss", src: G4_IMG_PREFIX + "slot5kss.png" },
    { id: "20", src: G4_IMG_PREFIX + "slot20.png" },
    { id: "21", src: G4_IMG_PREFIX + "slot21.png" },
    { id: "23", src: G4_IMG_PREFIX + "slot23.png" },
    { id: "24", src: G4_IMG_PREFIX + "slot24.png" },
    { id: "25", src: G4_IMG_PREFIX + "slot25.png" },
    { id: "26", src: G4_IMG_PREFIX + "slot26.png" },
    { id: "27", src: G4_IMG_PREFIX + "slot27.png" },
    { id: "28", src: G4_IMG_PREFIX + "slot28.png" },
    { id: "29", src: G4_IMG_PREFIX + "slot29.png" },
    { id: "30", src: G4_IMG_PREFIX + "slot30.png" }
  ];

  var G4_MULTIPLIERS = [
    { id: "x2", mult: 2, src: G4_IMG_PREFIX + "slotx2.png" },
    { id: "x3", mult: 3, src: G4_IMG_PREFIX + "slotx3.png" },
    { id: "x6", mult: 6, src: G4_IMG_PREFIX + "slotx6.png" }
  ];

  var SPIN_MULTIPLIER_CHANCE = 0.075;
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

  var credit = 0;
  var navGuardUntil = 0;

  var g4State = {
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

  function blockEvent(e) {
    if (!e) return;
    e.preventDefault();
    e.stopPropagation();
    if (typeof e.stopImmediatePropagation === "function") {
      e.stopImmediatePropagation();
    }
  }

  function syncCreditFromPage() {
    if (typeof window.currentUserUnit === "number" && !Number.isNaN(window.currentUserUnit)) {
      credit = Math.max(0, Number(Number(window.currentUserUnit).toFixed(2)));
      return credit;
    }
    var uEl = document.getElementById("userUnit");
    if (uEl && uEl.textContent) {
      var n = parseFloat(String(uEl.textContent).replace(/[^0-9.-]/g, ""));
      if (!Number.isNaN(n)) {
        credit = Math.max(0, Number(n.toFixed(2)));
        return credit;
      }
    }
    return credit;
  }

  function applyCredit(nextVal) {
    credit = Math.max(0, Number(Number(nextVal || 0).toFixed(2)));
    window.currentUserUnit = credit;
    if (typeof window.saveUserData === "function") {
      try { window.saveUserData(); } catch (e) {}
    }
    if (typeof window.updateUnitsDisplay === "function") {
      try { window.updateUnitsDisplay(); } catch (e) {}
    }
    var fmt = "K" + credit.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    ["userUnit", "wingoBalance", "likegoBalance", "meModalUnit"].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.textContent = fmt;
    });
    var g4Bal = document.getElementById("g4BalVal");
    if (g4Bal) g4Bal.textContent = fmt;
  }

  function g4IsMultiplierCell(cellVal) {
    return typeof cellVal === "number" && cellVal < 0;
  }

  function g4GetMultiplierItem(cellVal) {
    if (!g4IsMultiplierCell(cellVal)) return null;
    var mIdx = Math.abs(cellVal) - 1;
    return G4_MULTIPLIERS[mIdx] || null;
  }

  function g4GetCellEntry(cellVal) {
    if (g4IsMultiplierCell(cellVal)) {
      var mItem = g4GetMultiplierItem(cellVal);
      return {
        isMult: true,
        id: mItem ? mItem.id : "x2",
        mult: mItem ? mItem.mult : 2,
        src: mItem ? mItem.src : G4_MULTIPLIERS[0].src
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

  function g4GetDateKey(d) {
    var dt = d || new Date();
    var y = dt.getFullYear();
    var m = String(dt.getMonth() + 1).padStart(2, "0");
    var day = String(dt.getDate()).padStart(2, "0");
    return y + "-" + m + "-" + day;
  }

  function g4FormatSecondsToHMS(totalSec) {
    var s = ((Math.round(totalSec) % 86400) + 86400) % 86400;
    var hh = String(Math.floor(s / 3600)).padStart(2, "0");
    var mm = String(Math.floor((s % 3600) / 60)).padStart(2, "0");
    var ss = String(s % 60).padStart(2, "0");
    return hh + ":" + mm + ":" + ss;
  }

  function g4PickScheduledMode() {
    var r = Math.random();
    if (r < 0.08) return "full";
    if (r < 0.25) return "line3";
    if (r < 0.55) return "line2";
    return "line1";
  }

  function g4GenerateDailySchedule(dateStr) {
    var bucketSize = Math.floor(86400 / DAILY_TRIGGER_COUNT);
    var slots = [];
    for (var i = 0; i < DAILY_TRIGGER_COUNT; i++) {
      var startSec = i * bucketSize + 5;
      var endSec = Math.min(86395, (i + 1) * bucketSize - 5);
      var chosenSec = startSec + Math.floor(Math.random() * Math.max(1, endSec - startSec + 1));
      slots.push({
        id: dateStr + "_" + i,
        secOfDay: chosenSec,
        timeStr: g4FormatSecondsToHMS(chosenSec),
        mode: g4PickScheduledMode(),
        used: false
      });
    }
    return {
      date: dateStr,
      slots: slots
    };
  }

  function g4GetTodaySchedule() {
    var todayKey = g4GetDateKey(new Date());
    try {
      var raw = localStorage.getItem(SCHEDULE_STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && parsed.date === todayKey && Array.isArray(parsed.slots) && parsed.slots.length === DAILY_TRIGGER_COUNT) {
          return parsed;
        }
      }
    } catch (e) {}

    var fresh = g4GenerateDailySchedule(todayKey);
    try {
      localStorage.setItem(SCHEDULE_STORAGE_KEY, JSON.stringify(fresh));
    } catch (e) {}
    return fresh;
  }

  function g4SaveSchedule(sched) {
    try {
      localStorage.setItem(SCHEDULE_STORAGE_KEY, JSON.stringify(sched));
    } catch (e) {}
  }

  function g4ConsumeScheduledSlotIfMatched(nowDate) {
    var dt = nowDate || new Date();
    var sched = g4GetTodaySchedule();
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
    g4SaveSchedule(sched);
    return bestSlot;
  }

  function g4BuildControlledGridForMode(mode) {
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

  function g4ClearAutoTimer() {
    if (g4State.autoNextTimer) {
      clearTimeout(g4State.autoNextTimer);
      g4State.autoNextTimer = null;
    }
  }

  function g4SyncAutoUI() {
    var autoBtn = document.getElementById("g4AutoBtn");
    if (!autoBtn) return;
    if (g4State.isAuto) {
      autoBtn.classList.add("active");
      autoBtn.textContent = "AUTO · ON";
    } else {
      autoBtn.classList.remove("active");
      autoBtn.textContent = "AUTO";
    }
  }

  function g4StopAutoSpin() {
    g4State.isAuto = false;
    g4ClearAutoTimer();
    g4SyncAutoUI();
  }

  function g4ClearDropTimers() {
    g4State.dropTimers.forEach(function (t) {
      clearInterval(t);
      clearTimeout(t);
    });
    g4State.dropTimers = [];
  }

  function g4ClearBigWinTimers() {
    if (g4State.bigWinAutoTimer) {
      clearTimeout(g4State.bigWinAutoTimer);
      g4State.bigWinAutoTimer = null;
    }
    if (g4State.bigWinCountTimer) {
      clearInterval(g4State.bigWinCountTimer);
      g4State.bigWinCountTimer = null;
    }
  }

  function g4PickNormalImageIndex() {
    return Math.floor(Math.random() * G4_IMAGES.length);
  }

  function g4PickMultiplierToken() {
    var r = Math.random();
    if (r < 0.10) return -3;
    if (r < 0.35) return -2;
    return -1;
  }

  function g4BuildSpinOutcomeGrid(allowMultiplierThisSpin) {
    var g = [];
    for (var i = 0; i < 16; i++) {
      g.push(g4PickNormalImageIndex());
    }

    if (allowMultiplierThisSpin && Math.random() < SPIN_MULTIPLIER_CHANCE) {
      var multPos = Math.floor(Math.random() * 16);
      g[multPos] = g4PickMultiplierToken();
    }

    return g;
  }

  function g4GetBetAmount() {
    return BET_STEPS[g4State.betIdx] || 100;
  }

  function g4FormatK(val) {
    var n = Math.max(0, Number(val || 0));
    return "K" + n.toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  }

  function g4FormatKsPlain(val) {
    var n = Math.max(0, Math.round(Number(val || 0)));
    return n + "ks";
  }

  function g4HideWinBanner() {
    var box = document.getElementById("g4WinBanner");
    if (!box) return;
    box.className = "g4-win-banner";
    box.innerHTML = "";
  }

  function g4ShowNoticeBanner(msg) {
    var box = document.getElementById("g4WinBanner");
    if (!box) return;
    box.className = "g4-win-banner show tier-purple";
    box.innerHTML = '<div class="g4-wb-line2">' + msg + "</div>";
  }

  function g4HideBigWinCenter() {
    g4ClearBigWinTimers();
    var overlay = document.getElementById("g4BigWinOverlay");
    if (overlay) {
      overlay.classList.remove("show");
    }
  }

  function g4ShowBigWinCenter(finalWin) {
    g4ClearBigWinTimers();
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

    g4State.bigWinCountTimer = setInterval(function () {
      currentNum += stepVal;
      if (currentNum >= targetNum) {
        currentNum = targetNum;
        clearInterval(g4State.bigWinCountTimer);
        g4State.bigWinCountTimer = null;
      }
      numEl.textContent = currentNum.toLocaleString("en-US");
    }, 55);

    g4State.bigWinAutoTimer = setTimeout(function () {
      g4HideBigWinCenter();
    }, 3000);
  }

  function g4ShowWinTierBanner(winAmt, multRatio) {
    g4HideWinBanner();
    var box = document.getElementById("g4WinBanner");
    if (!box) return;

    var tierClass = "tier-green";
    var line2 = g4FormatKsPlain(winAmt) + " win အနိုင်ရရှိပါသည်။";

    if (multRatio > 10) {
      tierClass = "tier-gold";
      line2 = g4FormatKsPlain(winAmt) + " အနိုင်ရရှိပါသည်။";
    } else if (multRatio > 4) {
      tierClass = "tier-purple";
      line2 = "Win " + g4FormatKsPlain(winAmt) + " အနိုင်ရရှိပါသည်။";
    }

    box.className = "g4-win-banner show " + tierClass;
    box.innerHTML =
      '<div class="g4-wb-line1">ဂုဏ်ယူပါတယ်ရှင့်</div>' +
      '<div class="g4-wb-line2">' + line2 + "</div>";
  }

  function g4SyncBetUI() {
    var betAmt = g4GetBetAmount();
    var betEl = document.getElementById("g4BetVal");
    if (betEl) betEl.textContent = g4FormatK(betAmt);

    var spinBtn = document.getElementById("g4SpinBtn");
    if (spinBtn) spinBtn.textContent = "SPIN · " + g4FormatK(betAmt);
  }

  function g4AddHistoryEntry(betAmt, winAmt, summaryText) {
    var now = new Date();
    var hh = String(now.getHours()).padStart(2, "0");
    var mm = String(now.getMinutes()).padStart(2, "0");
    var ss = String(now.getSeconds()).padStart(2, "0");

    g4State.history.unshift({
      time: hh + ":" + mm + ":" + ss,
      bet: betAmt,
      win: winAmt,
      summary: summaryText
    });

    if (g4State.history.length > 20) {
      g4State.history.length = 20;
    }

    g4RenderHistory();
  }

  function g4RenderHistory() {
    var listEl = document.getElementById("g4HistoryList");
    if (!listEl) return;

    if (!g4State.history.length) {
      listEl.innerHTML = '<div class="g4-hist-empty">မှတ်တမ်း မရှိသေးပါ</div>';
      return;
    }

    listEl.innerHTML = g4State.history.map(function (h) {
      var isWin = h.win > 0;
      var amtClass = isWin ? "g4-hist-win" : "g4-hist-loss";
      var amtText = isWin ? ("+" + g4FormatK(h.win)) : ("-" + g4FormatK(h.bet));
      return [
        '<div class="g4-hist-item">',
        '  <span class="g4-hist-time">[' + h.time + "] ထိုး " + g4FormatK(h.bet) + " · " + h.summary + "</span>",
        '  <span class="' + amtClass + '">' + amtText + "</span>",
        "</div>"
      ].join("");
    }).join("");
  }

  function g4BuildCellMarkup(cellVal) {
    var entry = g4GetCellEntry(cellVal);
    return (
      '<img src="' + entry.src + '" alt="' + entry.id + '" ' +
      'onerror="' +
        'var p=this.parentNode;' +
        'this.remove();' +
        'if(p){p.innerHTML=\'<span style=&quot;font-size:12px;font-weight:900;color:#fde047;&quot;>' + entry.id + '</span>\';}' +
      '">'
    );
  }

  function g4RenderCell(idx, dropAnim) {
    var cell = document.getElementById("g4Cell" + idx);
    if (!cell) return;
    cell.innerHTML = g4BuildCellMarkup(g4State.grid[idx]);
    cell.classList.remove("drop-in");
    if (dropAnim) {
      void cell.offsetWidth;
      cell.classList.add("drop-in");
    }
  }

  function g4RenderAllCells(dropAnim) {
    for (var i = 0; i < 16; i++) {
      g4RenderCell(i, Boolean(dropAnim));
    }
  }

  function g4EnsureStyle() {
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

  function g4EnsureScreen() {
    g4EnsureStyle();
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

    syncCreditFromPage();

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
      '    <div class="g4-bal" id="g4BalVal">' + g4FormatK(credit) + "</div>",
      "  </div>",
      '  <div class="g4-stage">',
      '    <div class="g4-win-banner" id="g4WinBanner"></div>',
      '    <div class="g4-reels-board">' + boardHtml + "</div>",
      "  </div>",
      '  <div class="g4-controls">',
      '    <div class="g4-bet-row">',
      '      <button type="button" class="g4-step-btn" id="g4BetMinus">-</button>',
      '      <div class="g4-bet-box">ထိုးကြေး: <span id="g4BetVal">' + g4FormatK(g4GetBetAmount()) + "</span></div>",
      '      <button type="button" class="g4-step-btn" id="g4BetPlus">+</button>',
      "    </div>",
      '    <div class="g4-action-row">',
      '      <button type="button" class="g4-spin-btn" id="g4SpinBtn">SPIN · ' + g4FormatK(g4GetBetAmount()) + "</button>",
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

    var g4Back = document.getElementById("g4BackBtn");
    g4Back.addEventListener("pointerdown", function (e) {
      navGuardUntil = Date.now() + 800;
      closeGame4(e);
    }, true);
    g4Back.addEventListener("touchstart", function (e) {
      navGuardUntil = Date.now() + 800;
      closeGame4(e);
    }, true);
    g4Back.addEventListener("click", function (e) {
      navGuardUntil = Date.now() + 800;
      closeGame4(e);
    }, true);

    document.getElementById("g4WinBanner").addEventListener("click", function () {
      g4HideWinBanner();
    });

    var bigOverlay = document.getElementById("g4BigWinOverlay");
    bigOverlay.addEventListener("click", function (e) {
      blockEvent(e);
      g4HideBigWinCenter();
    });

    document.getElementById("g4BetMinus").addEventListener("click", function () {
      if (g4State.isSpinning || g4State.isLoading) return;
      g4State.betIdx = Math.max(0, g4State.betIdx - 1);
      g4SyncBetUI();
    });

    document.getElementById("g4BetPlus").addEventListener("click", function () {
      if (g4State.isSpinning || g4State.isLoading) return;
      g4State.betIdx = Math.min(BET_STEPS.length - 1, g4State.betIdx + 1);
      g4SyncBetUI();
    });

    document.getElementById("g4SpinBtn").addEventListener("click", function () {
      g4SpinSixteenColumnDrop();
    });

    document.getElementById("g4AutoBtn").addEventListener("click", function () {
      if (g4State.isLoading) return;
      if (g4State.isAuto) {
        g4StopAutoSpin();
      } else {
        g4State.isAuto = true;
        g4SyncAutoUI();
        if (!g4State.isSpinning) {
          g4SpinSixteenColumnDrop();
        }
      }
    });

    g4GetTodaySchedule();
    g4RenderAllCells(false);
    g4SyncBetUI();
    g4SyncAutoUI();
    g4RenderHistory();
  }

  function g4RunOneToHundredLoading() {
    clearInterval(g4State.loadTimer);
    g4State.isLoading = true;

    var loadView = document.getElementById("g4LoadView");
    var mainView = document.getElementById("g4MainView");
    var pctEl = document.getElementById("g4LoadPct");
    var fillEl = document.getElementById("g4LoadFill");

    if (loadView) loadView.style.display = "flex";
    if (mainView) mainView.classList.remove("show");

    var pct = 1;
    if (pctEl) pctEl.textContent = pct + "%";
    if (fillEl) fillEl.style.width = pct + "%";

    g4State.loadTimer = setInterval(function () {
      if (!g4State.isOpen) {
        clearInterval(g4State.loadTimer);
        g4State.loadTimer = null;
        g4State.isLoading = false;
        return;
      }

      pct += 2;
      if (pct >= 100) {
        pct = 100;
        if (pctEl) pctEl.textContent = pct + "%";
        if (fillEl) fillEl.style.width = pct + "%";
        clearInterval(g4State.loadTimer);
        g4State.loadTimer = null;
        g4State.isLoading = false;
        if (loadView) loadView.style.display = "none";
        if (mainView) mainView.classList.add("show");
        syncCreditFromPage();
        applyCredit(credit);
        g4SyncBetUI();
        g4RenderAllCells(false);
      } else {
        if (pctEl) pctEl.textContent = pct + "%";
        if (fillEl) fillEl.style.width = pct + "%";
      }
    }, 18);
  }

  function g4FindExactAdjacentMatches(gridIndices) {
    var used = {};
    var matches = [];

    function sameExactImage(a, b) {
      if (g4IsMultiplierCell(gridIndices[a]) || g4IsMultiplierCell(gridIndices[b])) return false;
      return g4GetCellEntry(gridIndices[a]).id === g4GetCellEntry(gridIndices[b]).id;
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
        var item = g4GetCellEntry(gridIndices[t[0]]);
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
        var item = g4GetCellEntry(gridIndices[p[0]]);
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

  function g4FindCornerMatches(gridIndices) {
    var countsById = {};
    var cellsById = {};

    CORNER_CELLS.forEach(function (cIdx) {
      if (g4IsMultiplierCell(gridIndices[cIdx])) return;
      var itemId = g4GetCellEntry(gridIndices[cIdx]).id;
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

  function g4CollectBoardMultipliers(gridIndices) {
    var multCells = [];
    var totalMult = 1;
    var labels = [];

    for (var i = 0; i < gridIndices.length; i++) {
      if (g4IsMultiplierCell(gridIndices[i])) {
        var mEntry = g4GetCellEntry(gridIndices[i]);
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

  function g4CheckFifteenPlusMultiplierFullBoard(gridIndices) {
    var multIndices = [];
    var normalCounts = {};

    for (var i = 0; i < gridIndices.length; i++) {
      if (g4IsMultiplierCell(gridIndices[i])) {
        multIndices.push(i);
      } else {
        var nid = g4GetCellEntry(gridIndices[i]).id;
        normalCounts[nid] = (normalCounts[nid] || 0) + 1;
      }
    }

    if (multIndices.length !== 1) return null;

    var matchedIds = Object.keys(normalCounts).filter(function (k) {
      return normalCounts[k] === 15;
    });

    if (matchedIds.length !== 1) return null;

    var mEntry = g4GetCellEntry(gridIndices[multIndices[0]]);
    return {
      id: matchedIds[0],
      multCell: multIndices[0],
      multFactor: mEntry.mult,
      multLabel: mEntry.id
    };
  }

  function g4GetLineCountMultiplier(lineCount) {
    if (lineCount >= 3) return 200;
    if (lineCount === 2) return 100;
    if (lineCount === 1) return 50;
    return 0;
  }

  function g4ScheduleNextAutoSpinIfNeeded() {
    g4ClearAutoTimer();
    if (!g4State.isAuto || !g4State.isOpen || g4State.isLoading || g4State.isSpinning) return;
    var betAmt = g4GetBetAmount();
    syncCreditFromPage();
    if (credit < betAmt) {
      g4StopAutoSpin();
      g4ShowNoticeBanner("လက်ကျန်ငွေမလုံလောက်ပါ");
      return;
    }
    g4State.autoNextTimer = setTimeout(function () {
      g4State.autoNextTimer = null;
      if (g4State.isAuto && g4State.isOpen && !g4State.isLoading && !g4State.isSpinning) {
        g4SpinSixteenColumnDrop();
      }
    }, 650);
  }

  function g4ApplySixteenSlotRules(gridIndices, betAmt) {
    var baseWin = 0;
    var hitCounts = {};
    var winTags = [];
    var isFifteenPlusMult = false;

    function markCells(cells) {
      cells.forEach(function (cIdx) {
        hitCounts[cIdx] = (hitCounts[cIdx] || 0) + 1;
      });
    }

    var firstAllEntry = g4GetCellEntry(gridIndices[0]);
    var isFullBoardMatch = !firstAllEntry.isMult && gridIndices.every(function (gIdx) {
      var e = g4GetCellEntry(gIdx);
      return !e.isMult && e.id === firstAllEntry.id;
    });

    var fifteenPlusMult = !isFullBoardMatch ? g4CheckFifteenPlusMultiplierFullBoard(gridIndices) : null;

    if (isFullBoardMatch) {
      baseWin = Number((betAmt * 678).toFixed(2));
      for (var k = 0; k < 16; k++) {
        markCells([k]);
      }
      winTags.push("16 ကွက် အပြည့် " + g4FormatKsPlain(baseWin));
    } else if (fifteenPlusMult) {
      isFifteenPlusMult = true;
      baseWin = Number((betAmt * 678).toFixed(2));
      for (var m = 0; m < 16; m++) {
        markCells([m]);
      }
      winTags.push("16 ကွက် အပြည့် (" + fifteenPlusMult.multLabel + ") " + g4FormatKsPlain(Number((baseWin * fifteenPlusMult.multFactor).toFixed(2))));
    } else {
      var cornerMatches = g4FindCornerMatches(gridIndices);
      cornerMatches.forEach(function (cm) {
        var cWin = Number((betAmt * cm.mult).toFixed(2));
        baseWin += cWin;
        markCells(cm.cells);
        winTags.push("ဘေးထောင့် " + cm.count + " ထောင့်တူ " + g4FormatKsPlain(cWin));
      });

      var matchedLines = [];
      WIN_LINES_4.forEach(function (line) {
        var firstItem = g4GetCellEntry(gridIndices[line[0]]);
        if (firstItem.isMult) return;
        var targetId = firstItem.id;
        var allExactMatch = line.every(function (cellIdx) {
          var ce = g4GetCellEntry(gridIndices[cellIdx]);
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
        var lineMult = g4GetLineCountMultiplier(matchedLines.length);
        var lineWin = Number((betAmt * lineMult).toFixed(2));
        baseWin += lineWin;
        matchedLines.forEach(function (m) {
          markCells(m.cells);
        });
        winTags.push(matchedLines.length + " တန်း " + g4FormatKsPlain(lineWin));
      }

      var adjMatches = g4FindExactAdjacentMatches(gridIndices);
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
        winTags.push("3 ပုံတူ " + g4FormatKsPlain(tripleWin));
      }
      if (pairCount > 0) {
        winTags.push("2 ပုံတူ " + g4FormatKsPlain(pairWin));
      }
    }

    var totalWin = Number(baseWin.toFixed(2));
    var boardMult = g4CollectBoardMultipliers(gridIndices);

    if (totalWin > 0 && boardMult.cells.length > 0) {
      markCells(boardMult.cells);
      totalWin = Number((totalWin * boardMult.factor).toFixed(2));
      if (!isFifteenPlusMult) {
        winTags.push(boardMult.labels.join("×") + " -> " + g4FormatKsPlain(totalWin));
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
      syncCreditFromPage();
      applyCredit(credit + totalWin);
      var multRatio = betAmt > 0 ? (totalWin / betAmt) : 0;

      if (multRatio > 20) {
        g4HideWinBanner();
        g4ShowBigWinCenter(totalWin);
      } else {
        g4HideBigWinCenter();
        g4ShowWinTierBanner(totalWin, multRatio);
      }

      var summaryLabel = "အနိုင် " + (winTags.join(", ") || g4FormatKsPlain(totalWin));
      g4AddHistoryEntry(betAmt, totalWin, summaryLabel);
    } else {
      g4HideWinBanner();
      g4HideBigWinCenter();
      g4AddHistoryEntry(betAmt, 0, "မပေါက်ပါ");
    }

    g4ScheduleNextAutoSpinIfNeeded();
  }

  function g4SpinSixteenColumnDrop() {
    if (g4State.isSpinning || g4State.isLoading) return;
    g4ClearAutoTimer();
    var betAmt = g4GetBetAmount();
    syncCreditFromPage();

    if (credit < betAmt) {
      g4StopAutoSpin();
      g4ShowNoticeBanner("လက်ကျန်ငွေမလုံလောက်ပါ");
      g4AddHistoryEntry(betAmt, 0, "လက်ကျန်ငွေမလုံလောက်ပါ");
      return;
    }

    g4ClearDropTimers();
    g4HideWinBanner();
    g4HideBigWinCenter();
    g4State.isSpinning = true;

    var spinBtn = document.getElementById("g4SpinBtn");
    if (spinBtn) spinBtn.disabled = true;

    applyCredit(credit - betAmt);

    var matchedSlot = g4ConsumeScheduledSlotIfMatched(new Date());
    var finalGrid = matchedSlot
      ? g4BuildControlledGridForMode(matchedSlot.mode)
      : g4BuildSpinOutcomeGrid(true);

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
          if (!g4State.isOpen) return;

          var tickTimer = setInterval(function () {
            if (!g4State.isOpen) {
              clearInterval(tickTimer);
              return;
            }

            if (Date.now() >= cellStopAt) {
              clearInterval(tickTimer);
              g4State.grid[cellIdx] = finalGrid[cellIdx];
              g4RenderCell(cellIdx, true);

              var cellEl = document.getElementById("g4Cell" + cellIdx);
              if (cellEl) {
                cellEl.classList.remove("spinning");
                cellEl.classList.add("locked");
              }

              colSettledCells += 1;
              if (colSettledCells === colCells.length) {
                settledColumns += 1;
                if (settledColumns === columns.length) {
                  g4ClearDropTimers();
                  g4State.isSpinning = false;
                  var btn = document.getElementById("g4SpinBtn");
                  if (btn) btn.disabled = false;

                  g4State.grid = finalGrid.slice();
                  g4RenderAllCells(false);
                  g4ApplySixteenSlotRules(g4State.grid.slice(), betAmt);
                }
              }
            } else {
              g4State.grid[cellIdx] = g4PickNormalImageIndex();
              g4RenderCell(cellIdx, true);
            }
          }, 70);

          g4State.dropTimers.push(tickTimer);
        }, cellStartDelay);

        g4State.dropTimers.push(startTimer);
      });
    });
  }

  function openGame4() {
    if (Date.now() < navGuardUntil) return;
    g4EnsureScreen();
    g4StopAutoSpin();
    g4ClearDropTimers();
    g4HideWinBanner();
    g4HideBigWinCenter();
    g4State.isSpinning = false;
    g4State.isOpen = true;

    var scr = document.getElementById("yd245Game4Screen");
    if (scr) scr.classList.add("open");

    g4RunOneToHundredLoading();
  }

  function closeGame4(e) {
    if (e) blockEvent(e);
    navGuardUntil = Date.now() + 800;
    g4StopAutoSpin();
    clearInterval(g4State.loadTimer);
    g4ClearDropTimers();
    g4HideBigWinCenter();
    g4State.loadTimer = null;
    g4State.isLoading = false;
    g4State.isSpinning = false;
    g4State.isOpen = false;

    var scr = document.getElementById("yd245Game4Screen");
    if (scr) scr.classList.remove("open");
  }

  function handleNavGuard(e) {
    if (Date.now() < navGuardUntil) {
      if (e && e.target && e.target.closest && e.target.closest("#yd245Game4Screen")) {
        return;
      }
      blockEvent(e);
    }
  }

  function handleOnePieceClick(e) {
    if (!e || !e.target || !e.target.closest) return;
    if (Date.now() < navGuardUntil) {
      blockEvent(e);
      return;
    }
    if (e.target.closest("#yd245Game4Screen")) return;

    var card = e.target.closest('[data-slot], [data-slot-idx], [data-new-slot-id], [data-10slot-id], .yd245-10slot-card, .slot-card');
    if (!card) {
      var candidate = e.target.closest("button, a, div");
      if (!candidate) return;
      var cTxt = String(candidate.textContent || "").replace(/\s+/g, " ").trim();
      if (!cTxt || cTxt.length > 35) return;
      card = candidate;
    }

    var txt = String(card.textContent || "").replace(/\s+/g, " ").trim();
    if (!txt || txt.length > 45) return;

    var isOnePiece =
      card.getAttribute("data-slot") === "3" ||
      card.getAttribute("data-slot-idx") === "3" ||
      card.getAttribute("data-new-slot-id") === "new-slot-4" ||
      card.getAttribute("data-10slot-id") === "s4" ||
      /one\s*piece/i.test(txt);

    if (!isOnePiece) return;

    blockEvent(e);
    openGame4();
  }

  document.addEventListener("pointerdown", handleNavGuard, true);
  document.addEventListener("touchstart", handleNavGuard, true);
  document.addEventListener("touchend", handleNavGuard, true);
  document.addEventListener("click", handleOnePieceClick, true);

  window.openGame4 = openGame4;
  window.closeGame4 = closeGame4;
})();
