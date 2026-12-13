(function () {
  const SPIN_COST = 1500;
  const BIG_WIN_THRESHOLD = 7000;
  const BIG_WIN_DURATION = 3000;

  // Shuffled around the wheel so 19999 sits next to 200.
  const SEGMENTS = [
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

  // Group (Gp) probability table (total = 100%)
  const GP_GROUPS = [
    { id: "GP1", chance: 70, values: [200, 300, 400, 500, 700, 1500] },
    { id: "GP2", chance: 25, values: [3500, 5800, 7000] },
    { id: "GP3", chance: 3,  values: [9999] },
    { id: "GP4", chance: 1,  values: [19999] },
    { id: "GP5", chance: 1,  values: [29999] }
  ];

  const LOW_COOLDOWN_VALUES = [700, 200, 400];

  const WINNER_TICKER = [
    "Id***567  ဆုကြေး 29999 ရရှိခဲ့ပါသည်",
    "Id***812  ဆုကြေး 19999 ရရှိခဲ့ပါသည်",
    "Id***309  ဆုကြေး 9999 ရရှိခဲ့ပါသည်",
    "Id***944  ဆုကြေး 7000 ရရှိခဲ့ပါသည်",
    "Id***218  ဆုကြေး 5800 ရရှိခဲ့ပါသည်"
  ];

  let credit = 125444;
  let spinning = false;
  let currentAngle = 0;
  let cooldownSpinsLeft = 0;
  let loaderTimer = null;
  let loaderHideTimer = null;
  let bigWinRaf = null;
  let bigWinHideTimer = null;
  let spinLogs = [];

  function formatNowTime() {
    const d = new Date();
    const pad = function (n) { return String(n).padStart(2, "0"); };
    return pad(d.getHours()) + ":" + pad(d.getMinutes()) + ":" + pad(d.getSeconds());
  }

  function findSegmentIndexByValue(val) {
    for (let i = 0; i < SEGMENTS.length; i++) {
      if (!SEGMENTS[i].isDisabled && SEGMENTS[i].value === val) return i;
    }
    return 0;
  }

  function pickGroup() {
    const totalChance = GP_GROUPS.reduce(function (sum, g) { return sum + g.chance; }, 0);
    let r = Math.random() * totalChance;
    for (let i = 0; i < GP_GROUPS.length; i++) {
      if (r < GP_GROUPS[i].chance) return GP_GROUPS[i];
      r -= GP_GROUPS[i].chance;
    }
    return GP_GROUPS[0];
  }

  function pickWeightedIndex() {
    // 3500 / 7000 ပေါက်ပြီးနောက် cooldown ကျန်နေရင် 700, 200, 400 ထဲကသာ ရွေးမယ်
    if (cooldownSpinsLeft > 0) {
      cooldownSpinsLeft--;
      const chosenLow = LOW_COOLDOWN_VALUES[Math.floor(Math.random() * LOW_COOLDOWN_VALUES.length)];
      return findSegmentIndexByValue(chosenLow);
    }

    const gp = pickGroup();
    const chosenVal = gp.values[Math.floor(Math.random() * gp.values.length)];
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
    const canvas = document.getElementById("lwWheelCanvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const size = canvas.width;
    const cx = size / 2;
    const cy = size / 2;
    const outerR = size / 2 - 14;
    const innerR = 28;
    const count = SEGMENTS.length;
    const arc = (Math.PI * 2) / count;

    ctx.clearRect(0, 0, size, size);

    const rimGrad = ctx.createLinearGradient(0, 0, size, size);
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

    for (let i = 0; i < count; i++) {
      const seg = SEGMENTS[i];
      const startAngle = -Math.PI / 2 + i * arc - arc / 2;
      const endAngle = startAngle + arc;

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
    const overlay = document.getElementById("lwBigWinOverlay");
    const numEl = document.getElementById("lwBigWinCount");
    if (!overlay || !numEl) return;

    if (bigWinRaf) {
      cancelAnimationFrame(bigWinRaf);
      bigWinRaf = null;
    }
    if (bigWinHideTimer) {
      clearTimeout(bigWinHideTimer);
      bigWinHideTimer = null;
    }

    overlay.style.display = "flex";
    numEl.textContent = "0";

    const startTime = performance.now();
    function tick(now) {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / BIG_WIN_DURATION, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      const currentVal = Math.round(targetAmount * eased);
      numEl.textContent = currentVal.toLocaleString("en-US");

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
    }, BIG_WIN_DURATION);
  }

  function renderHistoryPage() {
    const listEl = document.getElementById("lwHistoryPageList");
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
    const wheelView = document.getElementById("lwWheelMainView");
    const histView = document.getElementById("lwHistoryPage");
    if (wheelView) wheelView.style.display = "none";
    if (histView) histView.style.display = "block";
    renderHistoryPage();
  }

  function closeHistoryPage() {
    const wheelView = document.getElementById("lwWheelMainView");
    const histView = document.getElementById("lwHistoryPage");
    if (histView) histView.style.display = "none";
    if (wheelView) wheelView.style.display = "flex";
  }

  function openExternalGame(mode) {
    const statusEl = document.getElementById("lwStatusText");
    if (mode === "wingo") {
      if (typeof window.openWinGoGame === "function") {
        closeLuckyWheel();
        window.openWinGoGame();
        return;
      }
      const winEl = document.querySelector('[data-game="wingo"], #wingoModal, .wingo-modal');
      if (winEl) {
        closeLuckyWheel();
        winEl.style.display = "block";
        return;
      }
      if (statusEl) statusEl.textContent = "Win go ဂိမ်း ဖွင့်နေပါသည်...";
    } else if (mode === "likego") {
      if (typeof window.openLikeGoGame === "function") {
        closeLuckyWheel();
        window.openLikeGoGame();
        return;
      }
      const likeEl = document.querySelector('[data-game="likego"], #likegoModal, .likego-modal');
      if (likeEl) {
        closeLuckyWheel();
        likeEl.style.display = "block";
        return;
      }
      if (statusEl) statusEl.textContent = "like go ဂိမ်း ဖွင့်နေပါသည်...";
    }
  }

  function renderUI() {
    const creditEl = document.getElementById("lwCreditVal");
    const spinBtn = document.getElementById("lwSpinBtn");

    if (creditEl) {
      creditEl.textContent = credit.toLocaleString("en-US") + " ကျပ်";
    }
    if (spinBtn) {
      spinBtn.disabled = spinning || credit < SPIN_COST;
      spinBtn.style.opacity = spinBtn.disabled ? "0.65" : "1";
    }
    renderHistoryPage();
  }

  function hideEntryLoaderNow() {
    if (loaderTimer) {
      clearInterval(loaderTimer);
      loaderTimer = null;
    }
    if (loaderHideTimer) {
      clearTimeout(loaderHideTimer);
      loaderHideTimer = null;
    }
    const loaderEl = document.getElementById("lwEntryLoader");
    if (loaderEl) {
      loaderEl.style.opacity = "0";
      loaderEl.style.display = "none";
      loaderEl.style.pointerEvents = "none";
    }
  }

  function spinWheel() {
    hideEntryLoaderNow();
    if (spinning) return;
    if (credit < SPIN_COST) {
      const statusEl = document.getElementById("lwStatusText");
      if (statusEl) statusEl.textContent = "လက်ကျန်ငွေ မလုံလောက်ပါ။";
      return;
    }

    spinning = true;
    credit -= SPIN_COST;
    renderUI();

    const statusEl = document.getElementById("lwStatusText");
    if (statusEl) statusEl.textContent = "ဘီးဝိုင်း လှည့်နေပါတယ်...";

    const count = SEGMENTS.length;
    const stepDeg = 360 / count;
    const winIdx = pickWeightedIndex();
    const targetMod = (360 - winIdx * stepDeg) % 360;
    const curMod = ((currentAngle % 360) + 360) % 360;
    const delta = ((targetMod - curMod) + 360) % 360;
    const nextAngle = currentAngle + 360 * 6 + delta;

    const wheelEl = document.getElementById("lwWheelRotate");
    if (wheelEl) {
      wheelEl.style.transition = "transform 4.2s cubic-bezier(0.14, 0.85, 0.22, 1)";
      wheelEl.style.transform = "rotate(" + nextAngle + "deg)";
    }

    currentAngle = nextAngle;

    setTimeout(function () {
      const prize = SEGMENTS[winIdx].value;
      credit += prize;
      applyPostWinCooldown(prize);
      spinLogs.unshift({
        text: "ဆုကြေး +" + prize.toLocaleString("en-US") + " ကျပ်",
        time: formatNowTime()
      });
      spinning = false;
      renderUI();
      if (statusEl) {
        statusEl.textContent = "ဆုကြေး +" + prize.toLocaleString("en-US") + " ကျပ် ရရှိပါသည်";
      }
      if (prize >= BIG_WIN_THRESHOLD) {
        showBigWinCounter(prize);
      }
    }, 4250);
  }

  function runEntryLoading() {
    const loaderEl = document.getElementById("lwEntryLoader");
    const pctEl = document.getElementById("lwLoadPct");
    const barEl = document.getElementById("lwLoadBar");
    if (!loaderEl || !pctEl || !barEl) return;

    hideEntryLoaderNow();

    let pct = 1;
    pctEl.textContent = "1%";
    barEl.style.width = "1%";
    loaderEl.style.pointerEvents = "none";
    loaderEl.style.display = "flex";
    loaderEl.style.opacity = "1";

    loaderTimer = setInterval(function () {
      pct += 8;
      if (pct >= 100) {
        pct = 100;
        pctEl.textContent = "100%";
        barEl.style.width = "100%";
        clearInterval(loaderTimer);
        loaderTimer = null;

        loaderHideTimer = setTimeout(function () {
          hideEntryLoaderNow();
        }, 120);
        return;
      }
      pctEl.textContent = pct + "%";
      barEl.style.width = pct + "%";
    }, 20);

    loaderHideTimer = setTimeout(function () {
      hideEntryLoaderNow();
    }, 700);
  }

  function ensureLuckyWheelModal() {
    if (document.getElementById("yd245LuckyWheelModal")) return;

    if (!document.getElementById("lwAnimStyle")) {
      const style = document.createElement("style");
      style.id = "lwAnimStyle";
      style.textContent =
        "@keyframes lwMarqueeLeftToRight {" +
        "  0% { transform: translateX(-100%); }" +
        "  100% { transform: translateX(100%); }" +
        "}" +
        "@keyframes lwGoldGlowPulse {" +
        "  0%, 100% { box-shadow: 0 0 22px rgba(255, 220, 105, 0.55), 0 0 48px rgba(212, 155, 39, 0.35); transform: scale(1); }" +
        "  50% { box-shadow: 0 0 36px rgba(255, 236, 153, 0.9), 0 0 68px rgba(245, 194, 66, 0.55); transform: scale(1.03); }" +
        "}";
      document.head.appendChild(style);
    }

    const modal = document.createElement("div");
    modal.id = "yd245LuckyWheelModal";
    modal.style.cssText =
      "display:none;position:fixed;inset:0;z-index:99999;background:radial-gradient(circle at top,#1c1408 0%,#090806 100%);" +
      "color:#ffffff;font-family:sans-serif;overflow-y:auto;";

    const winnerLine = WINNER_TICKER.join("   •   ");

    modal.innerHTML =
      '<div id="lwEntryLoader" style="display:none;pointer-events:none;position:fixed;inset:0;z-index:100000;background:#090806;' +
      'flex-direction:column;align-items:center;justify-content:center;gap:12px;transition:opacity 0.2s ease;">' +
        '<div style="font-size:15px;font-weight:900;color:#ffd452;">ရတနာသိုက်ရှာဖွေမယ်</div>' +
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
          '<div style="font-size:12px;font-weight:800;letter-spacing:1px;color:#ffd452;margin-bottom:6px;">ရတနာသိုက် အထူးဆုကြေး</div>' +
          '<div id="lwBigWinCount" style="font-size:36px;font-weight:900;color:#fff0a6;' +
          'text-shadow:0 0 18px rgba(255,224,102,0.85);line-height:1.15;">0</div>' +
          '<div style="font-size:15px;font-weight:900;color:#ffd452;margin-top:6px;">ကျပ်</div>' +
        '</div>' +
      '</div>' +

      '<div id="lwWheelMainView" style="max-width:440px;margin:0 auto;min-height:100%;padding:12px 14px 28px;box-sizing:border-box;display:flex;flex-direction:column;align-items:center;">' +

        '<div style="width:100%;display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;">' +
          '<button id="lwBackBtn" type="button" style="width:32px;height:32px;border-radius:50%;border:1px solid #d49b27;' +
          'background:#1b1408;color:#ffd452;font-size:15px;font-weight:700;cursor:pointer;flex-shrink:0;">&lt;</button>' +
          '<div style="text-align:center;line-height:1.25;">' +
            '<div style="font-size:15px;font-weight:900;color:#ffd452;">ရတနာသိုက်ရှာဖွေမယ်</div>' +
          '</div>' +
          '<button id="lwHistoryBtn" type="button" style="height:30px;padding:0 10px;border-radius:999px;border:1px solid #d49b27;' +
          'background:#1b1408;color:#ffd452;font-size:11px;font-weight:800;cursor:pointer;flex-shrink:0;">မှတ်တမ်း</button>' +
        '</div>' +

        '<div style="width:100%;height:26px;border-radius:999px;border:1px solid rgba(212,155,39,0.65);' +
        'background:linear-gradient(90deg,#1a1206 0%,#2e1e08 50%,#1a1206 100%);' +
        'overflow:hidden;position:relative;display:flex;align-items:center;margin-bottom:8px;box-sizing:border-box;">' +
          '<div style="white-space:nowrap;font-size:10px;font-weight:800;color:#ffe680;' +
          'animation:lwMarqueeLeftToRight 13s linear infinite;">' + winnerLine + '</div>' +
        '</div>' +

        '<div style="width:100%;height:30px;border-radius:8px;border:1px solid #e6b84c;' +
        'background:linear-gradient(90deg,#2b1c06 0%,#472f0b 50%,#2b1c06 100%);' +
        'overflow:hidden;position:relative;display:flex;align-items:center;margin-bottom:10px;box-sizing:border-box;">' +
          '<div style="white-space:nowrap;display:inline-flex;align-items:center;gap:18px;font-size:11px;font-weight:900;' +
          'animation:lwMarqueeLeftToRight 11s linear infinite;">' +
            '<span id="lwPromoWinGo" style="color:#ffe680;cursor:pointer;">Win go ဂိမ်း ကစားရန် • နှိပ်ပါ</span>' +
            '<span id="lwPromoLikeGo" style="color:#ffd452;cursor:pointer;">like go ကစားရန် • နှိပ်ပါ</span>' +
          '</div>' +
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
          'width:0;height:0;border-left:12px solid transparent;border-right:12px solid transparent;border-top:26px solid #ffe066;' +
          'filter:drop-shadow(0 2px 4px rgba(0,0,0,0.8));"></div>' +
        '</div>' +

        '<div style="text-align:center;margin-bottom:10px;line-height:1.45;">' +
          '<div id="lwStatusText" style="font-size:12px;font-weight:800;color:#ffd452;">ကံစမ်းရန် အသင့်ရှိပါသည်</div>' +
        '</div>' +

        '<button id="lwSpinBtn" type="button" style="width:100%;height:48px;border-radius:10px;border:1px solid #ffe066;' +
        'background:linear-gradient(90deg,#b87d14 0%,#eab338 50%,#b87d14 100%);color:#1c1102;' +
        'font-size:13px;font-weight:900;line-height:1.25;cursor:pointer;box-shadow:0 4px 14px rgba(212,155,39,0.35);">' +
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
    document.getElementById("lwPromoWinGo").addEventListener("click", function () {
      openExternalGame("wingo");
    });
    document.getElementById("lwPromoLikeGo").addEventListener("click", function () {
      openExternalGame("likego");
    });
    document.getElementById("lwSpinBtn").addEventListener("click", spinWheel);

    drawWheel();
    renderUI();
  }

  function openLuckyWheel() {
    ensureLuckyWheelModal();
    closeHistoryPage();
    const modal = document.getElementById("yd245LuckyWheelModal");
    if (modal) modal.style.display = "block";
    drawWheel();
    renderUI();
    runEntryLoading();
  }

  function closeLuckyWheel() {
    hideEntryLoaderNow();
    closeHistoryPage();
    const modal = document.getElementById("yd245LuckyWheelModal");
    if (modal) modal.style.display = "none";
  }

  window.openLuckyWheel = openLuckyWheel;
  window.closeLuckyWheel = closeLuckyWheel;

  const origAlert = window.alert ? window.alert.bind(window) : null;
  window.alert = function (msg) {
    if (typeof msg === "string" && /ဂိမ်း\s*၅|lucky\s*wheel|ရတနာသိုက်/i.test(msg)) {
      openLuckyWheel();
      return;
    }
    if (origAlert) origAlert(msg);
  };

  function hideMaintInCard(card) {
    if (!card) return;
    card.style.position = "relative";
    var all = card.querySelectorAll("*");
    for (var i = 0; i < all.length; i++) {
      var el = all[i];
      var txt = (el.textContent || "").trim();
      if (/ပြုပြင်နေပါသည်|maintenance|ပြင်ဆင်နေ/i.test(txt)) {
        el.style.setProperty("display", "none", "important");
        el.style.setProperty("visibility", "hidden", "important");
        el.style.setProperty("pointer-events", "none", "important");
      }
    }
  }

  function bindSlot5() {
    var cards = document.querySelectorAll('[data-slot="5"]');
    for (var i = 0; i < cards.length; i++) {
      var card = cards[i];
      if (!card.getAttribute("data-lw-bound")) {
        card.setAttribute("data-lw-bound", "1");
        card.style.cursor = "pointer";
        card.addEventListener("click", function (e) {
          e.preventDefault();
          e.stopPropagation();
          if (typeof e.stopImmediatePropagation === "function") {
            e.stopImmediatePropagation();
          }
          openLuckyWheel();
        }, true);
      }
      hideMaintInCard(card);
    }
  }

  bindSlot5();
  setInterval(bindSlot5, 400);
})();
