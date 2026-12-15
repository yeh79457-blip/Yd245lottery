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
    { label: "7000",     value: 7000,     gp: 2, color: "#1c7545" },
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

  var credit = 125444;
  var wheelSpinning = false;
  var currentAngle = 0;
  var cooldownSpinsLeft = 0;
  var loaderTimer = null;
  var loaderHideTimer = null;
  var bigWinRaf = null;
  var bigWinHideTimer = null;
  var spinLogs = [];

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
      "display:none;position:fixed;inset:0;z-index:2147483647;background:radial-gradient(circle at top,#1c1408 0%,#090806 100%);" +
      "color:#ffffff;font-family:sans-serif;overflow-y:auto;";

    var winnerLine = WINNER_TICKER.join("   •   ");

    modal.innerHTML =
      '<div id="lwEntryLoader" style="display:none;pointer-events:none;position:fixed;inset:0;z-index:2147483647;background:#090806;' +
      'flex-direction:column;align-items:center;justify-content:center;gap:12px;transition:opacity 0.2s ease;">' +
        '<div style="font-size:15px;font-weight:900;color:#ffd452;">ကံကောင်းခြင်းဆုလဒ်</div>' +
        '<div id="lwLoadPct" style="font-size:22px;font-weight:900;color:#ffe680;">1%</div>' +
        '<div style="width:220px;height:10px;border-radius:999px;background:rgba(255,212,82,0.18);' +
        'border:1px solid #d49b27;overflow:hidden;">' +
          '<div id="lwLoadBar" style="width:1%;height:100%;background:linear-gradient(90deg,#d49b27 0%,#ffe680 100%);"></div>' +
        '</div>' +
      '</div>' +

      '<div id="lwBigWinOverlay" style="display:none;position:fixed;inset:0;z-index:2147483647;' +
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

  function hideOtherModals() {
    var allFixed = document.querySelectorAll("div, section");
    for (var i = 0; i < allFixed.length; i++) {
      var el = allFixed[i];
      if (!el || el.id === "yd245LuckyWheelModal" || el.id === "yd245FruitSlotModal") continue;
      var txt = String(el.textContent || "");
      if (/YD245 Slot\s*\d+|GOLDEN REEL|ရွှေစင်Slot/i.test(txt)) {
        var st = window.getComputedStyle(el);
        if (st.position === "fixed" || st.position === "absolute") {
          el.style.setProperty("display", "none", "important");
        }
      }
    }
  }

  function openLuckyWheel() {
    var fs = document.getElementById("yd245FruitSlotModal");
    if (fs) fs.style.display = "none";
    ensureLuckyWheelModal();
    closeHistoryPage();
    syncCreditFromPage();
    applyCredit(credit);
    var modal = document.getElementById("yd245LuckyWheelModal");
    if (modal) {
      modal.style.setProperty("display", "block", "important");
      modal.style.setProperty("z-index", "2147483647", "important");
    }
    drawWheel();
    renderWheelUI();
    runEntryLoading();
    hideOtherModals();
    setTimeout(hideOtherModals, 80);
    setTimeout(hideOtherModals, 250);
  }

  function closeLuckyWheel() {
    hideEntryLoaderNow();
    closeHistoryPage();
    var modal = document.getElementById("yd245LuckyWheelModal");
    if (modal) modal.style.display = "none";
  }

  function isWheelCardTarget(target) {
    if (!target || !target.closest) return false;
    if (target.closest("#yd245LuckyWheelModal, #yd245FruitSlotModal")) return false;
    var card = target.closest('[data-slot="4"], [data-slot="5"], .yd245-10slot-card, .slot-card, button, div, a, li');
    if (!card) return false;
    var txt = String(card.textContent || "").replace(/\s+/g, " ").trim();
    var html = String(card.innerHTML || "");
    if (!txt && !html) return false;
    if (txt.length > 60) return false;
    return (
      txt.indexOf("ကံကောင်းခြင်းဆုလဒ်") !== -1 ||
      txt.indexOf("ကံကောင်းခြင်း ဆုလဒ်") !== -1 ||
      html.indexOf("1to8slot/2.png") !== -1
    );
  }

  function bindWheelCardClick(e) {
    if (!isWheelCardTarget(e.target)) return;
    if (e.type === "click") {
      e.preventDefault();
      e.stopPropagation();
      if (typeof e.stopImmediatePropagation === "function") e.stopImmediatePropagation();
    }
    openLuckyWheel();
  }

  document.addEventListener("pointerdown", bindWheelCardClick, true);
  document.addEventListener("click", bindWheelCardClick, true);

  window.openLuckyWheel = openLuckyWheel;
  window.closeLuckyWheel = closeLuckyWheel;
})();
