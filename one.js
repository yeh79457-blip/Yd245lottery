(function () {
  var WHEEL_SPIN_COST = 1500;
  var WHEEL_BIG_WIN_THRESHOLD = 7000;
  var WHEEL_BIG_WIN_DURATION = 3000;

  var WHEEL_SEGMENTS = [
    { label: "200",      value: 200,      gp: "GP1", color: "#128c7e" },
    { label: "19999",    value: 19999,    gp: "GP4", color: "#4a236b" },
    { label: "700",      value: 700,      gp: "GP1", color: "#22457a" },
    { label: "29999",    value: 29999,    gp: "GP5", color: "#7a183b" },
    { label: "400",      value: 400,      gp: "GP1", color: "#1b5e63" },
    { label: "5800",     value: 5800,     gp: "GP2", color: "#2f5e24" },
    { label: "39999",    value: 39999,    gp: "NONE", isDisabled: true, color: "#5c1b5e" },
    { label: "300",      value: 300,      gp: "GP1", color: "#2d3275" },
    { label: "9999",     value: 9999,     gp: "GP3", color: "#7a1c4b" },
    { label: "1500",     value: 1500,     gp: "GP1", color: "#6b1b32" },
    { label: "iphone 7", value: 0,        gp: "NONE", isPhone: true, isDisabled: true, color: "#166953" },
    { label: "500",      value: 500,      gp: "GP1", color: "#522512" },
    { label: "7000",     value: 7000,     gp: "GP2", color: "#1c7545" },
    { label: "3500",     value: 3500,     gp: "GP2", color: "#1a4f6e" }
  ];

  var GP_GROUPS = [
    { id: "GP1", chance: 70, values: [200, 300, 400, 500, 700, 1500] },
    { id: "GP2", chance: 25, values: [3500, 5800, 7000] },
    { id: "GP3", chance: 3,  values: [9999] },
    { id: "GP4", chance: 1,  values: [19999] },
    { id: "GP5", chance: 1,  values: [29999] }
  ];

  var LOW_COOLDOWN_VALUES = [700, 200, 400];

  var WINNER_TICKER = [
    "Id***567  ဆုကြေး 29999 ရရှိခဲ့ပါသည်",
    "Id***812  ဆုကြေး 19999 ရရှိခဲ့ပါသည်",
    "Id***309  ဆုကြေး 9999 ရရှိခဲ့ပါသည်",
    "Id***944  ဆုကြေး 7000 ရရှိခဲ့ပါသည်",
    "Id***218  ဆုကြေး 5800 ရရှိခဲ့ပါသည်"
  ];

  var FRUIT_BETS = [100, 200, 500, 1000, 2000, 5000];
  var FRUIT_SYMBOLS = [
    { key: "cherry",     emoji: "🍒", mult: 3 },
    { key: "orange",     emoji: "🍊", mult: 4 },
    { key: "lemon",      emoji: "🍋", mult: 5 },
    { key: "grape",      emoji: "🍇", mult: 6 },
    { key: "watermelon", emoji: "🍉", mult: 8 },
    { key: "strawberry", emoji: "🍓", mult: 10 }
  ];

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

  var G4_MULTIPLIERS = [
    { id: "x2", mult: 2, src: "./game4img.png/x2.png" },
    { id: "x3", mult: 3, src: "./game4img.png/x3.png" },
    { id: "x6", mult: 6, src: "./game4img.png/x6.png" }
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

  var credit = 125444;
  var wheelSpinning = false;
  var currentAngle = 0;
  var cooldownSpinsLeft = 0;
  var loaderTimer = null;
  var loaderHideTimer = null;
  var bigWinRaf = null;
  var bigWinHideTimer = null;
  var spinLogs = [];

  var fruitBetIdx = 0;
  var fruitSpinning = false;
  var fruitAuto = false;
  var fruitTimers = [];
  var fruitAutoTimer = null;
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

  function formatNowTime() {
    var d = new Date();
    var pad = function (n) { return String(n).padStart(2, "0"); };
    return pad(d.getHours()) + ":" + pad(d.getMinutes()) + ":" + pad(d.getSeconds());
  }

  function syncCreditFromPage() {
    if (typeof window.currentUserUnit === "number" && !Number.isNaN(window.currentUserUnit)) {
      credit = Math.max(0, Math.round(window.currentUserUnit));
      return credit;
    }
    var uEl = document.getElementById("userUnit");
    if (uEl && uEl.textContent) {
      var n = parseFloat(String(uEl.textContent).replace(/[^0-9.-]/g, ""));
      if (!Number.isNaN(n)) {
        credit = Math.max(0, Math.round(n));
        return credit;
      }
    }
    return credit;
  }

  function applyCredit(nextVal) {
    credit = Math.max(0, Math.round(Number(nextVal) || 0));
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
    var lwEl = document.getElementById("lwCreditVal");
    if (lwEl) lwEl.textContent = credit.toLocaleString("en-US") + " ကျပ်";
    var fsEl = document.getElementById("fsBalanceVal");
    if (fsEl) fsEl.textContent = credit.toLocaleString("en-US") + " ကျပ်";
    var g4Bal = document.getElementById("g4BalVal");
    if (g4Bal) g4Bal.textContent = fmt;
  }

  function findSegmentIndexByValue(val) {
    for (var i = 0; i < WHEEL_SEGMENTS.length; i++) {
      if (!WHEEL_SEGMENTS[i].isDisabled && WHEEL_SEGMENTS[i].value === val) return i;
    }
    return 0;
  }

  function pickGroup() {
    var totalChance = GP_GROUPS.reduce(function (sum, g) { return sum + g.chance; }, 0);
    var r = Math.random() * totalChance;
    for (var i = 0; i < GP_GROUPS.length; i++) {
      if (r < GP_GROUPS[i].chance) return GP_GROUPS[i];
      r -= GP_GROUPS[i].chance;
    }
    return GP_GROUPS[0];
  }

  function pickWeightedIndex() {
    if (cooldownSpinsLeft > 0) {
      cooldownSpinsLeft--;
      var chosenLow = LOW_COOLDOWN_VALUES[Math.floor(Math.random() * LOW_COOLDOWN_VALUES.length)];
      return findSegmentIndexByValue(chosenLow);
    }
    var gp = pickGroup();
    var chosenVal = gp.values[Math.floor(Math.random() * gp.values.length)];
    return findSegmentIndexByValue(chosenVal);
  }

  function applyPostWinCooldown(prize) {
    if (prize >= 7000 && !(prize >= 19999 && prize <= 29999)) {
      cooldownSpinsLeft = Math.max(cooldownSpinsLeft, 7 + Math.floor(Math.random() * 2));
    } else if (prize >= 3500 && !(prize >= 19999 && prize <= 29999)) {
      cooldownSpinsLeft = Math.max(cooldownSpinsLeft, 4 + Math.floor(Math.random() * 2));
    }
  }

  function drawWheel() {
    var canvas = document.getElementById("lwWheelCanvas");
    if (!canvas) return;
    var ctx = canvas.getContext("2d");
    var size = canvas.width;
    var cx = size / 2;
    var cy = size / 2;
    var outerR = size / 2 - 14;
    var innerR = 28;
    var count = WHEEL_SEGMENTS.length;
    var arc = (Math.PI * 2) / count;

    ctx.clearRect(0, 0, size, size);

    var rimGrad = ctx.createLinearGradient(0, 0, size, size);
    rimGrad.addColorStop(0, "#fff0a6");
    rimGrad.addColorStop(0.5, "#d49b27");
    rimGrad.addColorStop(1, "#7c5209");

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, outerR + 9, 0, Math.PI * 2);
    ctx.fillStyle = rimGrad;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#ffe680";
    ctx.stroke();
    ctx.restore();

    for (var i = 0; i < count; i++) {
      var seg = WHEEL_SEGMENTS[i];
      var startAngle = -Math.PI / 2 + i * arc - arc / 2;
      var endAngle = startAngle + arc;

      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, outerR, startAngle, endAngle);
      ctx.closePath();
      ctx.fillStyle = seg.color;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = "#f2cf66";
      ctx.stroke();

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(startAngle + arc / 2 + Math.PI / 2);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#ffffff";
      ctx.font = seg.isPhone ? "900 12px sans-serif" : "900 14px sans-serif";
      ctx.fillText(seg.label, 0, -outerR * 0.72);
      ctx.restore();
    }

    ctx.beginPath();
    ctx.arc(cx, cy, innerR, 0, Math.PI * 2);
    ctx.fillStyle = rimGrad;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#5c3a04";
    ctx.stroke();
  }

  function showBigWinCounter(targetAmount) {
    var overlay = document.getElementById("lwBigWinOverlay");
    var numEl = document.getElementById("lwBigWinCount");
    if (!overlay || !numEl) return;

    if (bigWinRaf) { cancelAnimationFrame(bigWinRaf); bigWinRaf = null; }
    if (bigWinHideTimer) { clearTimeout(bigWinHideTimer); bigWinHideTimer = null; }

    overlay.style.display = "flex";
    numEl.textContent = "0";

    var startTime = performance.now();
    function tick(now) {
      var progress = Math.min((now - startTime) / WHEEL_BIG_WIN_DURATION, 1);
      var eased = 1 - Math.pow(1 - progress, 3);
      numEl.textContent = Math.round(targetAmount * eased).toLocaleString("en-US");
      if (progress < 1) {
        bigWinRaf = requestAnimationFrame(tick);
      } else {
        numEl.textContent = targetAmount.toLocaleString("en-US");
        bigWinRaf = null;
      }
    }
    bigWinRaf = requestAnimationFrame(tick);
    bigWinHideTimer = setTimeout(function () {
      overlay.style.display = "none";
      bigWinHideTimer = null;
    }, WHEEL_BIG_WIN_DURATION);
  }

  function renderHistoryPage() {
    var listEl = document.getElementById("lwHistoryPageList");
    if (!listEl) return;
    if (spinLogs.length === 0) {
      listEl.innerHTML =
        '<div style="background:#181209;border:1px solid rgba(212,155,39,0.35);border-radius:10px;' +
        'padding:14px;text-align:center;font-size:12px;color:#cbb27a;">လှည့်ပြီးသမျှ မှတ်တမ်း မရှိသေးပါ။</div>';
      return;
    }
    listEl.innerHTML = spinLogs.map(function (item) {
      return (
        '<div style="display:flex;align-items:center;justify-content:space-between;' +
        'background:#181209;border:1px solid rgba(212,155,39,0.35);border-radius:10px;' +
        'padding:10px 12px;font-size:12px;">' +
        '  <span style="color:#ffd452;font-weight:900;">' + item.text + '</span>' +
        '  <span style="color:#b89e66;font-size:11px;">' + item.time + '</span>' +
        '</div>'
      );
    }).join("");
  }

  function openHistoryPage() {
    var wheelView = document.getElementById("lwWheelMainView");
    var histView = document.getElementById("lwHistoryPage");
    if (wheelView) wheelView.style.display = "none";
    if (histView) histView.style.display = "block";
    renderHistoryPage();
  }

  function closeHistoryPage() {
    var wheelView = document.getElementById("lwWheelMainView");
    var histView = document.getElementById("lwHistoryPage");
    if (histView) histView.style.display = "none";
    if (wheelView) wheelView.style.display = "flex";
  }

  function renderWheelUI() {
    var creditEl = document.getElementById("lwCreditVal");
    var spinBtn = document.getElementById("lwSpinBtn");
    if (creditEl) creditEl.textContent = credit.toLocaleString("en-US") + " ကျပ်";
    if (spinBtn) {
      spinBtn.disabled = wheelSpinning || credit < WHEEL_SPIN_COST;
      spinBtn.style.opacity = spinBtn.disabled ? "0.65" : "1";
    }
    renderHistoryPage();
  }

  function hideEntryLoaderNow() {
    if (loaderTimer) { clearInterval(loaderTimer); loaderTimer = null; }
    if (loaderHideTimer) { clearTimeout(loaderHideTimer); loaderHideTimer = null; }
    var loaderEl = document.getElementById("lwEntryLoader");
    if (loaderEl) {
      loaderEl.style.opacity = "0";
      loaderEl.style.display = "none";
      loaderEl.style.pointerEvents = "none";
    }
  }

  function spinWheel() {
    hideEntryLoaderNow();
    if (wheelSpinning) return;
    syncCreditFromPage();
    if (credit < WHEEL_SPIN_COST) {
      var st = document.getElementById("lwStatusText");
      if (st) st.textContent = "လက်ကျန်ငွေ မလုံလောက်ပါ။";
      return;
    }

    wheelSpinning = true;
    applyCredit(credit - WHEEL_SPIN_COST);
    renderWheelUI();

    var statusEl = document.getElementById("lwStatusText");
    if (statusEl) statusEl.textContent = "ဘီးဝိုင်း လှည့်နေပါတယ်...";

    var count = WHEEL_SEGMENTS.length;
    var stepDeg = 360 / count;
    var winIdx = pickWeightedIndex();
    var targetMod = (360 - winIdx * stepDeg) % 360;
    var curMod = ((currentAngle % 360) + 360) % 360;
    var delta = ((targetMod - curMod) + 360) % 360;
    var nextAngle = currentAngle + 360 * 6 + delta;

    var wheelEl = document.getElementById("lwWheelRotate");
    if (wheelEl) {
      wheelEl.style.transition = "transform 4.2s cubic-bezier(0.14, 0.85, 0.22, 1)";
      wheelEl.style.transform = "rotate(" + nextAngle + "deg)";
    }
    currentAngle = nextAngle;

    setTimeout(function () {
      var prize = WHEEL_SEGMENTS[winIdx].value;
      applyCredit(credit + prize);
      applyPostWinCooldown(prize);
      spinLogs.unshift({
        text: "ဆုကြေး +" + prize.toLocaleString("en-US") + " ကျပ်",
        time: formatNowTime()
      });
      wheelSpinning = false;
      renderWheelUI();
      if (statusEl) statusEl.textContent = "ဆုကြေး +" + prize.toLocaleString("en-US") + " ကျပ် ရရှိပါသည်";
      if (prize >= WHEEL_BIG_WIN_THRESHOLD) showBigWinCounter(prize);
    }, 4250);
  }

  function runEntryLoading() {
    var loaderEl = document.getElementById("lwEntryLoader");
    var pctEl = document.getElementById("lwLoadPct");
    var barEl = document.getElementById("lwLoadBar");
    if (!loaderEl || !pctEl || !barEl) return;

    hideEntryLoaderNow();
    var pct = 1;
    pctEl.textContent = "1%";
    barEl.style.width = "1%";
    loaderEl.style.pointerEvents = "none";
    loaderEl.style.display = "flex";
    loaderEl.style.opacity = "1";

    loaderTimer = setInterval(function () {
      pct += 10;
      if (pct >= 100) {
        pct = 100;
        pctEl.textContent = "100%";
        barEl.style.width = "100%";
        clearInterval(loaderTimer);
        loaderTimer = null;
        loaderHideTimer = setTimeout(hideEntryLoaderNow, 100);
        return;
      }
      pctEl.textContent = pct + "%";
      barEl.style.width = pct + "%";
    }, 20);

    loaderHideTimer = setTimeout(hideEntryLoaderNow, 650);
  }

  function ensureLuckyWheelModal() {
    if (document.getElementById("yd245LuckyWheelModal")) return;

    if (!document.getElementById("lwAnimStyle")) {
      var style = document.createElement("style");
      style.id = "lwAnimStyle";
      style.textContent =
        "@keyframes lwMarqueeLeftToRight {0% { transform: translateX(-100%); } 100% { transform: translateX(100%); }}" +
        "@keyframes lwGoldGlowPulse {0%, 100% { box-shadow: 0 0 22px rgba(255, 220, 105, 0.55); transform: scale(1); } 50% { box-shadow: 0 0 36px rgba(255, 236, 153, 0.9); transform: scale(1.03); }}";
      document.head.appendChild(style);
    }

    var modal = document.createElement("div");
    modal.id = "yd245LuckyWheelModal";
    modal.style.cssText =
      "display:none;position:fixed;inset:0;z-index:99999;background:radial-gradient(circle at top,#1c1408 0%,#090806 100%);" +
      "color:#ffffff;font-family:sans-serif;overflow-y:auto;";

    var winnerLine = WINNER_TICKER.join("   •   ");

    modal.innerHTML =
      '<div id="lwEntryLoader" style="display:none;pointer-events:none;position:fixed;inset:0;z-index:100000;background:#090806;' +
      'flex-direction:column;align-items:center;justify-content:center;gap:12px;transition:opacity 0.2s ease;">' +
        '<div style="font-size:15px;font-weight:900;color:#ffd452;">ကံကောင်းခြင်းဆုလဒ်</div>' +
        '<div id="lwLoadPct" style="font-size:22px;font-weight:900;color:#ffe680;">1%</div>' +
        '<div style="width:220px;height:10px;border-radius:999px;background:rgba(255,212,82,0.18);' +
        'border:1px solid #d49b27;overflow:hidden;">' +
          '<div id="lwLoadBar" style="width:1%;height:100%;background:linear-gradient(90deg,#d49b27 0%,#ffe680 100%);"></div>' +
        '</div>' +
      '</div>' +

      '<div id="lwBigWinOverlay" style="display:none;position:fixed;inset:0;z-index:100001;' +
      'background:rgba(0,0,0,0.68);align-items:center;justify-content:center;padding:20px;box-sizing:border-box;">' +
        '<div style="width:100%;max-width:320px;padding:24px 18px;border-radius:18px;' +
        'border:2px solid #ffe680;background:radial-gradient(circle at top,#4a3109 0%,#1b1204 75%);' +
        'text-align:center;animation:lwGoldGlowPulse 0.9s ease-in-out infinite;">' +
          '<div style="font-size:12px;font-weight:800;letter-spacing:1px;color:#ffd452;margin-bottom:6px;">အထူးဆုကြေး</div>' +
          '<div id="lwBigWinCount" style="font-size:36px;font-weight:900;color:#fff0a6;line-height:1.15;">0</div>' +
          '<div style="font-size:15px;font-weight:900;color:#ffd452;margin-top:6px;">ကျပ်</div>' +
        '</div>' +
      '</div>' +

      '<div id="lwWheelMainView" style="max-width:440px;margin:0 auto;min-height:100%;padding:12px 14px 28px;box-sizing:border-box;display:flex;flex-direction:column;align-items:center;">' +
        '<div style="width:100%;display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;">' +
          '<button id="lwBackBtn" type="button" style="width:32px;height:32px;border-radius:50%;border:1px solid #d49b27;' +
          'background:#1b1408;color:#ffd452;font-size:15px;font-weight:700;cursor:pointer;">&lt;</button>' +
          '<div style="font-size:15px;font-weight:900;color:#ffd452;">ကံကောင်းခြင်းဆုလဒ်</div>' +
          '<button id="lwHistoryBtn" type="button" style="height:30px;padding:0 10px;border-radius:999px;border:1px solid #d49b27;' +
          'background:#1b1408;color:#ffd452;font-size:11px;font-weight:800;cursor:pointer;">မှတ်တမ်း</button>' +
        '</div>' +

        '<div style="width:100%;height:26px;border-radius:999px;border:1px solid rgba(212,155,39,0.65);' +
        'background:linear-gradient(90deg,#1a1206 0%,#2e1e08 50%,#1a1206 100%);' +
        'overflow:hidden;position:relative;display:flex;align-items:center;margin-bottom:10px;box-sizing:border-box;">' +
          '<div style="white-space:nowrap;font-size:10px;font-weight:800;color:#ffe680;' +
          'animation:lwMarqueeLeftToRight 13s linear infinite;">' + winnerLine + '</div>' +
        '</div>' +

        '<div style="width:100%;background:linear-gradient(180deg,#1f1709 0%,#120e07 100%);' +
        'border:1px solid #d49b27;border-radius:12px;padding:11px 14px;margin-bottom:16px;box-sizing:border-box;">' +
          '<div style="font-size:11px;color:#d6b872;margin-bottom:4px;">လက်ကျန်ငွေ</div>' +
          '<div style="display:flex;align-items:center;gap:8px;">' +
            '<span style="font-size:18px;">👜</span>' +
            '<span id="lwCreditVal" style="font-size:20px;font-weight:900;color:#ffd452;">125,444 ကျပ်</span>' +
          '</div>' +
        '</div>' +

        '<div style="position:relative;width:280px;height:280px;display:flex;align-items:center;justify-content:center;margin-bottom:12px;">' +
          '<div id="lwWheelRotate" style="width:266px;height:266px;border-radius:50%;will-change:transform;' +
          'box-shadow:0 0 0 3px #e6b84c,0 0 18px rgba(230,184,76,0.35);">' +
            '<canvas id="lwWheelCanvas" width="532" height="532" style="width:100%;height:100%;display:block;"></canvas>' +
          '</div>' +
          '<div style="position:absolute;top:0;left:50%;transform:translateX(-50%);z-index:5;pointer-events:none;' +
          'width:0;height:0;border-left:12px solid transparent;border-right:12px solid transparent;border-top:26px solid #ffe066;"></div>' +
        '</div>' +

        '<div style="text-align:center;margin-bottom:10px;">' +
          '<div id="lwStatusText" style="font-size:12px;font-weight:800;color:#ffd452;">ကံစမ်းရန် အသင့်ရှိပါသည်</div>' +
        '</div>' +

        '<button id="lwSpinBtn" type="button" style="width:100%;height:48px;border-radius:10px;border:1px solid #ffe066;' +
        'background:linear-gradient(90deg,#b87d14 0%,#eab338 50%,#b87d14 100%);color:#1c1102;' +
        'font-size:13px;font-weight:900;line-height:1.25;cursor:pointer;">' +
          'ဆုကြေးကံစမ်းရန်<div style="font-size:11px;font-weight:800;">တစ်ကြိမ် 1500</div>' +
        '</button>' +
      '</div>' +

      '<div id="lwHistoryPage" style="display:none;max-width:440px;margin:0 auto;min-height:100%;padding:12px 14px 28px;box-sizing:border-box;">' +
        '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:14px;">' +
          '<button id="lwHistoryBackBtn" type="button" style="width:32px;height:32px;border-radius:50%;border:1px solid #d49b27;' +
          'background:#1b1408;color:#ffd452;font-size:15px;font-weight:700;cursor:pointer;">&lt;</button>' +
          '<div style="font-size:15px;font-weight:900;color:#ffd452;">မှတ်တမ်း</div>' +
          '<div style="width:32px;"></div>' +
        '</div>' +
        '<div id="lwHistoryPageList" style="display:flex;flex-direction:column;gap:8px;"></div>' +
      '</div>';

    document.body.appendChild(modal);
    document.getElementById("lwBackBtn").addEventListener("click", closeLuckyWheel);
    document.getElementById("lwHistoryBtn").addEventListener("click", openHistoryPage);
    document.getElementById("lwHistoryBackBtn").addEventListener("click", closeHistoryPage);
    document.getElementById("lwSpinBtn").addEventListener("click", spinWheel);
    drawWheel();
    renderWheelUI();
  }

  function openLuckyWheel() {
    closeFruitSlot();
    closeGame4();
    ensureLuckyWheelModal();
    closeHistoryPage();
    syncCreditFromPage();
    applyCredit(credit);
    var modal = document.getElementById("yd245LuckyWheelModal");
    if (modal) modal.style.display = "block";
    drawWheel();
    renderWheelUI();
    runEntryLoading();
  }

  function closeLuckyWheel() {
    navGuardUntil = Date.now() + 260;
    hideEntryLoaderNow();
    closeHistoryPage();
    var modal = document.getElementById("yd245LuckyWheelModal");
    if (modal) modal.style.display = "none";
  }

  function pickFruitSym(excludeKeys) {
    var blocked = excludeKeys || [];
    var pool = FRUIT_SYMBOLS.filter(function (s) { return blocked.indexOf(s.key) === -1; });
    var list = pool.length ? pool : FRUIT_SYMBOLS;
    return list[Math.floor(Math.random() * list.length)];
  }

  function updateFruitBetUI() {
    var bet = FRUIT_BETS[fruitBetIdx] || 100;
    var valEl = document.getElementById("fsBetVal");
    if (valEl) valEl.textContent = bet.toLocaleString("en-US") + " ကျပ်";
    var chips = document.querySelectorAll(".fs-bet-chip");
    for (var i = 0; i < chips.length; i++) {
      chips[i].classList.toggle("active", Number(chips[i].getAttribute("data-idx")) === fruitBetIdx);
    }
  }

  function updateFruitControls() {
    var spinBtn = document.getElementById("fsSpinBtn");
    var autoBtn = document.getElementById("fsAutoBtn");
    var minusBtn = document.getElementById("fsBetMinus");
    var plusBtn = document.getElementById("fsBetPlus");
    if (spinBtn) spinBtn.disabled = fruitSpinning;
    if (minusBtn) minusBtn.disabled = fruitSpinning;
    if (plusBtn) plusBtn.disabled = fruitSpinning;
    if (autoBtn) {
      autoBtn.classList.toggle("active", fruitAuto);
      autoBtn.textContent = fruitAuto ? "AUTO: ON" : "AUTO";
    }
  }

  function clearFruitTimers() {
    for (var i = 0; i < fruitTimers.length; i++) clearTimeout(fruitTimers[i]);
    fruitTimers = [];
    if (fruitAutoTimer) { clearTimeout(fruitAutoTimer); fruitAutoTimer = null; }
  }

  function closeFruitSlot(e) {
    if (e) blockEvent(e);
    navGuardUntil = Date.now() + 260;
    fruitAuto = false;
    fruitSpinning = false;
    clearFruitTimers();
    updateFruitControls();
    var fs = document.getElementById("yd245FruitSlotModal");
    if (fs) fs.style.display = "none";
  }

  function spinFruitSlot(fromAuto) {
    if (fruitSpinning) return;
    syncCreditFromPage();
    var bet = FRUIT_BETS[fruitBetIdx] || 100;
    if (credit < bet) {
      fruitAuto = false;
      updateFruitControls();
      alert("လက်ကျန်ငွေ မလုံလောက်ပါ");
      return;
    }

    fruitSpinning = true;
    updateFruitControls();
    applyCredit(credit - bet);

    var r1 = document.getElementById("fsReel1");
    var r2 = document.getElementById("fsReel2");
    var r3 = document.getElementById("fsReel3");
    var stEl = document.getElementById("fsStatusText");
    if (stEl) stEl.textContent = "သစ်သီး reels လှည့်နေပါသည်...";

    var roll = Math.random();
    var finalSyms;
    if (roll < 0.22) {
      var triple = pickFruitSym();
      finalSyms = [triple, triple, triple];
    } else if (roll < 0.48) {
      var pair = pickFruitSym();
      var third = pickFruitSym([pair.key]);
      finalSyms = [pair, pair, third];
    } else {
      var a = pickFruitSym();
      var b = pickFruitSym([a.key]);
      var c = pickFruitSym([a.key, b.key]);
      finalSyms = [a, b, c];
    }

    var reelTick = setInterval(function () {
      if (r1) r1.textContent = pickFruitSym().emoji;
      if (r2) r2.textContent = pickFruitSym().emoji;
      if (r3) r3.textContent = pickFruitSym().emoji;
    }, 90);

    fruitTimers.push(setTimeout(function () {
      if (r1) r1.textContent = finalSyms[0].emoji;
    }, 700));

    fruitTimers.push(setTimeout(function () {
      if (r2) r2.textContent = finalSyms[1].emoji;
    }, 1150));

    fruitTimers.push(setTimeout(function () {
      clearInterval(reelTick);
      if (r3) r3.textContent = finalSyms[2].emoji;

      var s1 = finalSyms[0], s2 = finalSyms[1], s3 = finalSyms[2];
      var winAmt = 0;
      if (s1.key === s2.key && s2.key === s3.key) {
        winAmt = bet * s1.mult;
        applyCredit(credit + winAmt);
        if (stEl) stEl.textContent = "၃ လုံးတူပေါက်! +" + winAmt.toLocaleString("en-US") + " ကျပ် ရရှိပါသည်";
      } else if (s1.key === s2.key || s2.key === s3.key || s1.key === s3.key) {
        winAmt = Math.round(bet * 1.5);
        applyCredit(credit + winAmt);
        if (stEl) stEl.textContent = "၂ လုံးတူပေါက်! +" + winAmt.toLocaleString("en-US") + " ကျပ် ရရှိပါသည်";
      } else if (stEl) {
        stEl.textContent = "မပေါက်ပါ - ထပ်လှည့်ကြည့်ပါ";
      }

      fruitSpinning = false;
      updateFruitControls();

      if (fruitAuto) {
        fruitAutoTimer = setTimeout(function () {
          if (fruitAuto && !fruitSpinning) spinFruitSlot(true);
        }, 700);
      }
    }, 1600));
  }

  function ensureFruitSlotModal() {
    if (document.getElementById("yd245FruitSlotModal")) return;

    if (!document.getElementById("fsStyle")) {
      var st = document.createElement("style");
      st.id = "fsStyle";
      st.textContent = [
        "#yd245FruitSlotModal{display:none;position:fixed;inset:0;z-index:99999;background:radial-gradient(circle at top,#3b0d1e,#0c050d 80%);color:#fff;font-family:sans-serif;padding:14px;box-sizing:border-box;overflow-y:auto;}",
        ".fs-wrap{max-width:420px;margin:0 auto;display:flex;flex-direction:column;gap:12px;}",
        ".fs-top{display:flex;align-items:center;justify-content:space-between;}",
        ".fs-back{width:34px;height:34px;border-radius:50%;border:1px solid #fb7185;background:#240814;color:#ffe4e6;font-size:18px;font-weight:900;cursor:pointer;}",
        ".fs-title{font-size:16px;font-weight:900;color:#fde047;}",
        ".fs-wallet{background:rgba(36,8,20,0.9);border:1.5px solid #fb7185;border-radius:12px;padding:10px 14px;}",
        ".fs-wallet-lbl{font-size:11px;color:#fecdd3;}",
        ".fs-wallet-amt{font-size:20px;font-weight:900;color:#facc15;}",
        ".fs-machine{background:linear-gradient(180deg,#2b0918,#14040b);border:2.5px solid #f59e0b;border-radius:18px;padding:14px;}",
        ".fs-reels{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;}",
        ".fs-reel{height:105px;border-radius:12px;background:#1c0711;border:2px solid #fbbf24;display:flex;align-items:center;justify-content:center;font-size:48px;}",
        ".fs-status{margin-top:10px;text-align:center;font-size:13px;font-weight:800;color:#4ade80;min-height:18px;}",
        ".fs-bet-row{display:flex;align-items:center;justify-content:space-between;background:rgba(36,8,20,0.9);border:1px solid rgba(251,113,133,0.45);border-radius:12px;padding:8px 12px;}",
        ".fs-bet-btn{width:36px;height:36px;border-radius:10px;border:1px solid #fda4af;background:#881337;color:#fff;font-size:18px;font-weight:900;cursor:pointer;}",
        ".fs-chips{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;}",
        ".fs-bet-chip{padding:7px 4px;border-radius:8px;border:1px solid rgba(251,113,133,0.5);background:#240814;color:#ffe4e6;font-size:12px;font-weight:800;cursor:pointer;}",
        ".fs-bet-chip.active{background:linear-gradient(180deg,#f59e0b,#b45309);color:#fff;border-color:#fde047;}",
        ".fs-actions{display:grid;grid-template-columns:1fr 1.6fr;gap:8px;}",
        "#fsAutoBtn{height:46px;border-radius:12px;border:1.5px solid #f59e0b;background:#240814;color:#fde047;font-size:13px;font-weight:900;cursor:pointer;}",
        "#fsAutoBtn.active{background:linear-gradient(180deg,#f59e0b,#b45309);color:#111827;}",
        "#fsSpinBtn{height:46px;border-radius:12px;border:2px solid #fde047;background:linear-gradient(180deg,#f43f5e,#9f1239);color:#fff;font-size:16px;font-weight:900;cursor:pointer;}"
      ].join("");
      document.head.appendChild(st);
    }

    var chipsHtml = FRUIT_BETS.map(function (b, idx) {
      return '<button type="button" class="fs-bet-chip' + (idx === 0 ? " active" : "") + '" data-idx="' + idx + '">' + b + '</button>';
    }).join("");

    var modal = document.createElement("div");
    modal.id = "yd245FruitSlotModal";
    modal.innerHTML =
      '<div class="fs-wrap">' +
      '  <div class="fs-top">' +
      '    <button type="button" class="fs-back" id="fsBackBtn">&lt;</button>' +
      '    <div class="fs-title">သစ်သီးစလော့</div>' +
      '    <div style="width:34px;"></div>' +
      '  </div>' +
      '  <div class="fs-wallet">' +
      '    <div class="fs-wallet-lbl">လက်ကျန်ငွေ</div>' +
      '    <div class="fs-wallet-amt" id="fsBalanceVal">125,444 ကျပ်</div>' +
      '  </div>' +
      '  <div class="fs-machine">' +
      '    <div class="fs-reels">' +
      '      <div class="fs-reel" id="fsReel1">🍒</div>' +
      '      <div class="fs-reel" id="fsReel2">🍉</div>' +
      '      <div class="fs-reel" id="fsReel3">🍇</div>' +
      '    </div>' +
      '    <div class="fs-status" id="fsStatusText">လှည့်ရန် အသင့်ရှိပါသည်</div>' +
      '  </div>' +
      '  <div class="fs-bet-row">' +
      '    <button type="button" class="fs-bet-btn" id="fsBetMinus">-</button>' +
      '    <div style="text-align:center;"><div style="font-size:11px;color:#fecdd3;">လောင်းကြေး</div><div id="fsBetVal" style="font-size:16px;font-weight:900;color:#fde047;">100 ကျပ်</div></div>' +
      '    <button type="button" class="fs-bet-btn" id="fsBetPlus">+</button>' +
      '  </div>' +
      '  <div class="fs-chips">' + chipsHtml + '</div>' +
      '  <div class="fs-actions">' +
      '    <button type="button" id="fsAutoBtn">AUTO</button>' +
      '    <button type="button" id="fsSpinBtn">SPIN</button>' +
      '  </div>' +
      '</div>';

    document.body.appendChild(modal);

    var fsBack = document.getElementById("fsBackBtn");
    fsBack.addEventListener("pointerdown", closeFruitSlot, true);
    fsBack.addEventListener("click", closeFruitSlot, true);

    document.getElementById("fsBetMinus").addEventListener("click", function () {
      if (fruitSpinning) return;
      fruitBetIdx = (fruitBetIdx - 1 + FRUIT_BETS.length) % FRUIT_BETS.length;
      updateFruitBetUI();
    });
    document.getElementById("fsBetPlus").addEventListener("click", function () {
      if (fruitSpinning) return;
      fruitBetIdx = (fruitBetIdx + 1) % FRUIT_BETS.length;
      updateFruitBetUI();
    });
    document.querySelectorAll(".fs-bet-chip").forEach(function (ch) {
      ch.addEventListener("click", function () {
        if (fruitSpinning) return;
        fruitBetIdx = Number(ch.getAttribute("data-idx")) || 0;
        updateFruitBetUI();
      });
    });
    document.getElementById("fsAutoBtn").addEventListener("click", function () {
      fruitAuto = !fruitAuto;
      updateFruitControls();
      if (fruitAuto && !fruitSpinning) spinFruitSlot(true);
    });
    document.getElementById("fsSpinBtn").addEventListener("click", function () {
      spinFruitSlot(false);
    });
  }

  function openFruitSlot() {
    closeLuckyWheel();
    closeGame4();
    ensureFruitSlotModal();
    syncCreditFromPage();
    applyCredit(credit);
    updateFruitBetUI();
    updateFruitControls();
    var fs = document.getElementById("yd245FruitSlotModal");
    if (fs) fs.style.display = "block";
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
      'onerror="this.style.display=\'none\';">'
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
    g4Back.addEventListener("pointerdown", closeGame4, true);
    g4Back.addEventListener("click", closeGame4, true);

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
        g4State.isLoading = false;
        return;
      }

      pct += 10;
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
    }, 20);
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
      g4HideWinBanner();
      g4AddHistoryEntry(betAmt, 0, "လက်ကျန်ငွေမလောက်");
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
    closeLuckyWheel();
    closeFruitSlot();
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
    navGuardUntil = Date.now() + 260;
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

  function handleSlot4AndFruitClick(e) {
    if (!e || !e.target || !e.target.closest) return;
    if (Date.now() < navGuardUntil) return;
    if (e.target.closest("#yd245LuckyWheelModal, #yd245FruitSlotModal, #yd245Game4Screen")) return;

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

    var isFruit = txt.indexOf("သစ်သီးစလော့") !== -1 || txt.indexOf("သစ်သီးစုံဂိမ်း") !== -1;

    var isOnePiece =
      !isFruit &&
      (card.getAttribute("data-slot") === "3" ||
        card.getAttribute("data-slot-idx") === "3" ||
        card.getAttribute("data-new-slot-id") === "new-slot-4" ||
        card.getAttribute("data-10slot-id") === "s4" ||
        /one\s*piece/i.test(txt));

    var isWheel =
      !isFruit &&
      !isOnePiece &&
      (card.getAttribute("data-slot") === "4" ||
        card.getAttribute("data-slot") === "5" ||
        txt.indexOf("ကံကောင်းခြင်းဆုလဒ်") !== -1 ||
        txt.indexOf("ကံကောင်းခြင်း ဆုလဒ်") !== -1);

    if (!isOnePiece && !isFruit && !isWheel) return;

    if (e.type === "click") {
      blockEvent(e);
    }

    if (isOnePiece) {
      openGame4();
    } else if (isFruit) {
      openFruitSlot();
    } else {
      openLuckyWheel();
    }
  }

  document.addEventListener("pointerdown", handleSlot4AndFruitClick, true);
  document.addEventListener("click", handleSlot4AndFruitClick, true);

  window.openLuckyWheel = openLuckyWheel;
  window.closeLuckyWheel = closeLuckyWheel;
  window.openFruitSlot = openFruitSlot;
  window.closeFruitSlot = closeFruitSlot;
  window.openGame4 = openGame4;
  window.closeGame4 = closeGame4;
})();
