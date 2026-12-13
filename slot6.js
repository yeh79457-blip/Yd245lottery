(function () {
  var BET_OPTIONS = [100, 200, 300, 400, 500, 1000, 2000, 5000, 10000];
  var FALLBACK_BALANCE = 117299;
  var BASE_WHEEL_PRIZES = [300, 400, 500, 800, 1500, 2800, 3200];

  var SLOT6_CARD_LABEL = "Money Coming";
  var SLOT6_CARD_IMAGE_URL = ""; // လိုပါက "./6slot.png/cover.png" စသဖြင့် ထည့်နိုင်သည်

  // ဆုနည်းတဲ့ ပထမ 5 ခု = 95% (0.95), ဆုအကြီးဆုံး နောက်ဆုံး 2 ခု = 5% (0.05)
  var WHEEL_WEIGHTS = [0.28, 0.24, 0.20, 0.14, 0.09, 0.03, 0.02];

  var SYMBOLS = [
    { key: "img1", paths: ["./6slot.png/1.png", "6slot.png/1.png"], emoji: "🍒" },
    { key: "img2", paths: ["./6slot.png/2.png", "6slot.png/2.png"], emoji: "🍊" },
    { key: "img3", paths: ["./6slot.png/3.png", "6slot.png/3.png"], emoji: "🍋" },
    { key: "img4", paths: ["./6slot.png/4.png", "6slot.png/4.png"], emoji: "🍇" },
    { key: "img5", paths: ["./6slot.png/5.png", "6slot.png/5.png"], emoji: "💎" },
    { key: "img6", paths: ["./6slot.png/6.png", "6slot.png/6.png"], emoji: "7️⃣" }
  ];

  var state = window.__MC_SLOT6_STATE__ || {
    betIndex: 0,
    isSpinning: false,
    isWheelSpinning: false,
    autoSpin: false,
    balance: FALLBACK_BALANCE,
    wheelAngle: 0,
    lastTickerKey: "",
    currentTickerMsg: "",
    loaderTimer: null,
    dropTimer: null,
    tickerTimer: null,
    stopTimeouts: [],
    autoTimer: null,
    wheelAnimFrame: null,
    lastSpinTs: 0,
    audioCtx: null
  };
  window.__MC_SLOT6_STATE__ = state;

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

  function playTickSound(freq, durationSec, gainVal) {
    var ctx = getAudioContext();
    if (!ctx) return;
    try {
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq || 520, ctx.currentTime);
      gain.gain.setValueAtTime(gainVal || 0.05, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + (durationSec || 0.05));
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + (durationSec || 0.05));
    } catch (e) {}
  }

  function playWinFanfare() {
    [587.33, 783.99, 1046.5].forEach(function (hz, idx) {
      setTimeout(function () {
        playTickSound(hz, 0.14, 0.07);
      }, idx * 95);
    });
  }

  function syncBalanceFromLobby() {
    if (typeof window.currentUserUnit === "number" && !Number.isNaN(window.currentUserUnit)) {
      state.balance = Math.max(0, Math.round(window.currentUserUnit));
      return state.balance;
    }
    var uEl = document.getElementById("userUnit");
    if (uEl && uEl.textContent) {
      var n = parseFloat(String(uEl.textContent).replace(/[^0-9.-]/g, ""));
      if (!Number.isNaN(n)) {
        state.balance = Math.max(0, Math.round(n));
        return state.balance;
      }
    }
    return state.balance;
  }

  function applyBalanceToLobby(nextVal) {
    state.balance = Math.max(0, Math.round(Number(nextVal) || 0));
    window.currentUserUnit = state.balance;

    if (typeof window.saveUserData === "function") {
      try { window.saveUserData(); } catch (e) {}
    }
    if (typeof window.updateUnitsDisplay === "function") {
      try { window.updateUnitsDisplay(); } catch (e) {}
    }

    var fmt = "K" + state.balance.toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
    ["userUnit", "wingoBalance", "likegoBalance", "meModalUnit"].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.textContent = fmt;
    });

    var mcBal = document.getElementById("mcWalletAmount");
    if (mcBal) {
      mcBal.textContent = state.balance.toLocaleString("en-US") + " ကျပ်";
    }
  }

  function getWheelPrizesForBet(bet) {
    var scale = Math.max(1, Number(bet || 100) / 100);
    return BASE_WHEEL_PRIZES.map(function (p) {
      return Math.round(p * scale);
    });
  }

  function pickWeightedWheelIndex() {
    var r = Math.random();
    var cum = 0;
    for (var i = 0; i < WHEEL_WEIGHTS.length; i++) {
      cum += WHEEL_WEIGHTS[i];
      if (r < cum) return i;
    }
    return WHEEL_WEIGHTS.length - 1;
  }

  function hideCenterWinModal() {
    var modal = document.getElementById("mcCenterWinModal");
    if (modal) modal.style.display = "none";
  }

  function showCenterWinModal(prize, bet) {
    var modal = document.getElementById("mcCenterWinModal");
    var amtEl = document.getElementById("mcCenterWinAmt");
    var subEl = document.getElementById("mcCenterWinSub");
    if (!modal) return;

    var pVal = Number(prize || 0);
    var bVal = Number(bet || 100);
    var mult = (pVal / Math.max(1, bVal)).toFixed(1).replace(/\.0$/, "");

    if (amtEl) amtEl.textContent = "+" + pVal.toLocaleString("en-US") + " ကျပ်";
    if (subEl) subEl.textContent = "လောင်းကြေးထက် " + mult + " ဆ အနိုင်ရရှိပါသည်။";
    modal.style.display = "flex";
  }

  function generateNonRepeatingAnnouncement(customPrize) {
    var bet = BET_OPTIONS[state.betIndex] || 100;
    var prizes = getWheelPrizesForBet(bet);
    var attempts = 0;
    var idNum = 0;
    var prizeVal = customPrize || prizes[0];
    var key = "";

    while (attempts < 25) {
      attempts++;
      idNum = Math.floor(100 + Math.random() * 900);
      if (!customPrize) {
        prizeVal = prizes[pickWeightedWheelIndex()];
      }
      key = String(idNum) + "_" + String(prizeVal);
      if (key !== state.lastTickerKey) break;
    }

    state.lastTickerKey = key;
    state.currentTickerMsg = "Id***" + idNum + " ဆုကြေး " + prizeVal.toLocaleString("en-US") + " ရရှိခဲ့ပါသည်။";

    var track = document.getElementById("mcTickerTrack");
    if (track) track.textContent = state.currentTickerMsg;
  }

  function startTickerRotation() {
    if (state.tickerTimer) {
      clearInterval(state.tickerTimer);
      state.tickerTimer = null;
    }
    if (!state.currentTickerMsg) {
      generateNonRepeatingAnnouncement();
    }
    state.tickerTimer = setInterval(function () {
      var scr = document.getElementById("mcScreenOverlay");
      if (!scr || scr.style.display === "none") return;
      generateNonRepeatingAnnouncement();
    }, 4500);
  }

  function randomSymbol(excludeKeys) {
    var blocked = excludeKeys || [];
    var pool = SYMBOLS.filter(function (s) {
      return blocked.indexOf(s.key) === -1;
    });
    var list = pool.length > 0 ? pool : SYMBOLS;
    return list[Math.floor(Math.random() * list.length)];
  }

  function symbolHtml(sym) {
    var list = sym.paths || [];
    var first = list[0] || "";
    var rest = list.slice(1).join("|");
    return (
      '<img src="' + first + '" data-fallbacks="' + rest + '" data-fbStep="0" alt="' + sym.key + '" class="mc-sym-img" ' +
      'onerror="' +
      'var arr=(this.dataset.fallbacks||\'\').split(\'|\').filter(Boolean);' +
      'var step=Number(this.dataset.fbStep||0);' +
      'if(step<arr.length){this.dataset.fbStep=String(step+1);this.src=arr[step];}' +
      'else{this.style.display=\'none\';var sp=this.nextElementSibling;if(sp)sp.style.display=\'inline\';}" />' +
      '<span class="mc-sym-emoji" style="display:none;">' + sym.emoji + '</span>'
    );
  }

  function setReelDisplay(reelEl, sym, mode) {
    if (!reelEl) return;
    reelEl.classList.remove("dropping", "landed");

    if (mode === "dropping") {
      reelEl.classList.add("dropping");
      reelEl.innerHTML =
        '<div class="mc-drop-stack">' +
        '  <div class="mc-drop-item">' + symbolHtml(randomSymbol()) + '</div>' +
        '  <div class="mc-drop-item">' + symbolHtml(sym) + '</div>' +
        '</div>';
    } else if (mode === "landed") {
      reelEl.classList.add("landed");
      reelEl.innerHTML = '<div class="mc-land-item">' + symbolHtml(sym) + '</div>';
    } else {
      reelEl.innerHTML = '<div class="mc-idle-item">' + symbolHtml(sym) + '</div>';
    }
  }

  function renderTopWheel() {
    var canvas = document.getElementById("mcTopWheelCanvas");
    if (!canvas) return;
    var ctx = canvas.getContext("2d");
    if (!ctx) return;

    var bet = BET_OPTIONS[state.betIndex] || 100;
    var prizes = getWheelPrizesForBet(bet);
    var w = canvas.width;
    var h = canvas.height;
    var cx = w / 2;
    var cy = h / 2;
    var radius = Math.min(cx, cy) - 10;
    var count = prizes.length;
    var arc = (Math.PI * 2) / count;
    var palette = ["#15803d", "#eab308", "#dc2626", "#0284c7", "#d97706", "#059669", "#b91c1c"];

    ctx.clearRect(0, 0, w, h);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((state.wheelAngle * Math.PI) / 180);

    for (var i = 0; i < count; i++) {
      var startAng = i * arc;
      var endAng = startAng + arc;

      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, radius, startAng, endAng);
      ctx.closePath();
      ctx.fillStyle = palette[i % palette.length];
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(startAng) * radius, Math.sin(startAng) * radius);
      ctx.strokeStyle = "#e2e8f0";
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.save();
      ctx.rotate(startAng + arc / 2);
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#ffffff";
      ctx.font = "900 12px sans-serif";
      ctx.shadowColor = "rgba(0,0,0,0.85)";
      ctx.shadowBlur = 3;
      ctx.fillText(String(prizes[i]), radius - 10, 0);
      ctx.restore();
    }

    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.lineWidth = 7;
    ctx.strokeStyle = "#f59e0b";
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, radius + 2, 0, Math.PI * 2);
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#fef08a";
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, 24, 0, Math.PI * 2);
    ctx.fillStyle = "#facc15";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#78350f";
    ctx.stroke();

    ctx.fillStyle = "#1c1917";
    ctx.font = "900 13px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("WIN", 0, 0);

    ctx.restore();
  }

  function updateBetUI() {
    var betVal = BET_OPTIONS[state.betIndex] || 100;
    var el = document.getElementById("mcBetAmount");
    if (el) el.textContent = betVal.toLocaleString("en-US") + " ကျပ်";

    var chips = document.querySelectorAll(".mc-chip-btn");
    for (var i = 0; i < chips.length; i++) {
      var idx = Number(chips[i].getAttribute("data-idx"));
      if (idx === state.betIndex) {
        chips[i].classList.add("active");
      } else {
        chips[i].classList.remove("active");
      }
    }
    renderTopWheel();
  }

  function setBetByIndex(nextIdx) {
    if (state.isSpinning || state.isWheelSpinning) return;
    var len = BET_OPTIONS.length;
    state.betIndex = ((nextIdx % len) + len) % len;
    playTickSound(620, 0.04, 0.04);
    updateBetUI();
  }

  function updateControlsState() {
    var busy = !!(state.isSpinning || state.isWheelSpinning);
    var spinBtn = document.getElementById("mcSpinBtn");
    var autoBtn = document.getElementById("mcAutoBtn");
    var minusBtn = document.getElementById("mcBetMinus");
    var plusBtn = document.getElementById("mcBetPlus");
    var chips = document.querySelectorAll(".mc-chip-btn");

    if (spinBtn) { spinBtn.disabled = busy; spinBtn.style.pointerEvents = "auto"; }
    if (minusBtn) { minusBtn.disabled = busy; minusBtn.style.pointerEvents = "auto"; }
    if (plusBtn) { plusBtn.disabled = busy; plusBtn.style.pointerEvents = "auto"; }
    for (var i = 0; i < chips.length; i++) {
      chips[i].disabled = busy;
      chips[i].style.pointerEvents = "auto";
    }
    if (autoBtn) {
      autoBtn.style.pointerEvents = "auto";
      autoBtn.classList.toggle("active", !!state.autoSpin);
      autoBtn.textContent = state.autoSpin ? "AUTO: ON" : "AUTO";
    }
  }

  function stopTimersOnly() {
    if (state.dropTimer) { clearInterval(state.dropTimer); state.dropTimer = null; }
    for (var i = 0; i < state.stopTimeouts.length; i++) { clearTimeout(state.stopTimeouts[i]); }
    state.stopTimeouts = [];
    if (state.autoTimer) { clearTimeout(state.autoTimer); state.autoTimer = null; }
    if (state.wheelAnimFrame) { cancelAnimationFrame(state.wheelAnimFrame); state.wheelAnimFrame = null; }
    state.isSpinning = false;
    state.isWheelSpinning = false;
  }

  function spinTopWheel(onComplete) {
    if (state.isWheelSpinning) return;
    state.isWheelSpinning = true;
    updateControlsState();
    hideCenterWinModal();

    var bet = BET_OPTIONS[state.betIndex] || 100;
    var prizes = getWheelPrizesForBet(bet);
    var count = prizes.length;
    var sliceDeg = 360 / count;
    var chosenIndex = pickWeightedWheelIndex();
    var prize = prizes[chosenIndex];

    var statusTxt = document.getElementById("mcStatusTxt");
    if (statusTxt) {
      statusTxt.classList.remove("lose");
      statusTxt.classList.add("show");
      statusTxt.style.display = "block";
      statusTxt.textContent = "၃ လုံးတူပေါက်! အပေါ်ဘီး လှည့်နေသည်...";
    }

    var startAngle = state.wheelAngle % 360;
    var centerOfChosen = chosenIndex * sliceDeg + sliceDeg / 2;
    var desiredFinalMod = (270 - centerOfChosen + 360) % 360;
    var deltaMod = (desiredFinalMod - startAngle + 360) % 360;
    var totalDelta = 360 * 6 + deltaMod;
    var duration = 2500;
    var startTime = null;
    var lastTickBucket = -1;

    function step(timestamp) {
      if (!startTime) startTime = timestamp;
      var elapsed = timestamp - startTime;
      var progress = Math.min(1, elapsed / duration);
      var eased = 1 - Math.pow(1 - progress, 3.2);
      state.wheelAngle = startAngle + totalDelta * eased;
      renderTopWheel();

      var bucket = Math.floor(state.wheelAngle / sliceDeg);
      if (bucket !== lastTickBucket) {
        lastTickBucket = bucket;
        playTickSound(680 + (bucket % 5) * 70, 0.045, 0.06);
      }

      if (progress < 1) {
        state.wheelAnimFrame = requestAnimationFrame(step);
      } else {
        state.wheelAnimFrame = null;
        state.isWheelSpinning = false;
        applyBalanceToLobby(syncBalanceFromLobby() + prize);
        playWinFanfare();

        if (prize > bet * 10) showCenterWinModal(prize, bet);

        if (statusTxt) {
          statusTxt.classList.remove("lose");
          statusTxt.classList.add("show");
          statusTxt.style.display = "block";
          statusTxt.textContent = "ဂုဏ်ယူပါတယ်! ဘီးဆုကြေး +" + prize.toLocaleString("en-US") + " ကျပ် ရရှိပါသည်";
        }
        generateNonRepeatingAnnouncement(prize);
        updateControlsState();
        if (typeof onComplete === "function") onComplete(prize);
      }
    }

    state.wheelAnimFrame = requestAnimationFrame(step);
  }

  function scheduleNextAutoSpin() {
    if (state.autoTimer) { clearTimeout(state.autoTimer); state.autoTimer = null; }
    if (!state.autoSpin || state.isSpinning || state.isWheelSpinning) return;
    var modal = document.getElementById("mcCenterWinModal");
    if (modal && modal.style.display !== "none") return;

    state.autoTimer = setTimeout(function () {
      var m = document.getElementById("mcCenterWinModal");
      if (m && m.style.display !== "none") return;
      if (state.autoSpin && !state.isSpinning && !state.isWheelSpinning) spinSlot6(true);
    }, 750);
  }

  function rollThreeReelsByOdds() {
    var roll = Math.random();
    if (roll < 0.16) {
      var tripleSym = randomSymbol();
      return [tripleSym, tripleSym, tripleSym];
    }
    if (roll < 0.42) {
      var pairSym = randomSymbol();
      var thirdSym = randomSymbol([pairSym.key]);
      var arr = [pairSym, pairSym, thirdSym];
      for (var i = arr.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1));
        var tmp = arr[i]; arr[i] = arr[j]; arr[j] = tmp;
      }
      return arr;
    }
    var sA = randomSymbol();
    var sB = randomSymbol([sA.key]);
    var sC = randomSymbol([sA.key, sB.key]);
    return [sA, sB, sC];
  }

  function spinSlot6(fromAuto) {
    var now = Date.now();
    if (!fromAuto && now - state.lastSpinTs < 180) return;
    if (state.isSpinning || state.isWheelSpinning) return;
    state.lastSpinTs = now;

    syncBalanceFromLobby();
    var bet = BET_OPTIONS[state.betIndex] || 100;
    var bal = state.balance;

    if (bal < bet) {
      state.autoSpin = false;
      updateControlsState();
      alert("လက်ကျန်ငွေ မလုံလောက်ပါ");
      return;
    }

    hideCenterWinModal();
    stopTimersOnly();
    state.isSpinning = true;
    updateControlsState();

    var statusTxt = document.getElementById("mcStatusTxt");
    var r1 = document.getElementById("mcReel1");
    var r2 = document.getElementById("mcReel2");
    var r3 = document.getElementById("mcReel3");

    if (statusTxt) {
      statusTxt.classList.remove("show", "lose");
      statusTxt.style.display = "none";
      statusTxt.textContent = "";
    }
    applyBalanceToLobby(bal - bet);

    var rolled = rollThreeReelsByOdds();
    var s1 = rolled[0], s2 = rolled[1], s3 = rolled[2];
    var reel1Done = false, reel2Done = false, reel3Done = false;

    state.dropTimer = setInterval(function () {
      if (!reel1Done) { setReelDisplay(r1, randomSymbol(), "dropping"); playTickSound(440, 0.035, 0.04); }
      if (!reel2Done) { setReelDisplay(r2, randomSymbol(), "dropping"); playTickSound(520, 0.035, 0.04); }
      if (!reel3Done) { setReelDisplay(r3, randomSymbol(), "dropping"); playTickSound(600, 0.035, 0.04); }
    }, 120);

    state.stopTimeouts.push(setTimeout(function () {
      reel1Done = true; setReelDisplay(r1, s1, "landed"); playTickSound(780, 0.08, 0.07);
    }, 2000));

    state.stopTimeouts.push(setTimeout(function () {
      reel2Done = true; setReelDisplay(r2, s2, "landed"); playTickSound(860, 0.08, 0.07);
    }, 3000));

    state.stopTimeouts.push(setTimeout(function () {
      reel3Done = true;
      if (state.dropTimer) { clearInterval(state.dropTimer); state.dropTimer = null; }
      setReelDisplay(r3, s3, "landed"); playTickSound(960, 0.09, 0.07);

      var isThreeSame = (s1.key === s2.key && s2.key === s3.key);
      var isTwoSame = (!isThreeSame && (s1.key === s2.key || s2.key === s3.key || s1.key === s3.key));

      if (isThreeSame) {
        state.isSpinning = false;
        updateControlsState();
        spinTopWheel(function () { scheduleNextAutoSpin(); });
        return;
      }

      if (isTwoSame) {
        var winAmt = Math.round(bet * 1.5);
        applyBalanceToLobby(syncBalanceFromLobby() + winAmt);
        playWinFanfare();
        if (statusTxt) {
          statusTxt.classList.remove("lose"); statusTxt.classList.add("show");
          statusTxt.style.display = "block";
          statusTxt.textContent = "၂ လုံးတူပေါက်! +" + winAmt.toLocaleString("en-US") + " ကျပ် ရရှိပါသည်";
        }
        generateNonRepeatingAnnouncement(winAmt);
      } else {
        if (statusTxt) {
          statusTxt.classList.remove("show"); statusTxt.classList.add("lose", "show");
          statusTxt.style.display = "block";
          statusTxt.textContent = "တစ်လုံးမှ မတူပါ - ထပ်လှည့်ကြည့်ပါ";
        }
      }

      state.isSpinning = false;
      updateControlsState();
      scheduleNextAutoSpin();
    }, 5000));
  }

  function ensureSlot6UI() {
    var existingScr = document.getElementById("mcScreenOverlay");
    if (existingScr && existingScr.querySelector("#mcSpinBtn")) {
      updateBetUI();
      updateControlsState();
      startTickerRotation();
      return existingScr;
    }
    if (existingScr) existingScr.remove();

    if (!document.getElementById("mcSlot6Style")) {
      var st = document.createElement("style");
      st.id = "mcSlot6Style";
      st.textContent = [
        "#mcLoadingOverlay{position:fixed;inset:0;z-index:2147483647;display:none;flex-direction:column;align-items:center;justify-content:center;background:radial-gradient(circle at top,#3b0d1e,#09050d 78%);color:#fff;font-family:sans-serif;}",
        ".mc-load-title{font-size:23px;font-weight:900;color:#fde047;margin-bottom:8px;letter-spacing:1px;}",
        ".mc-load-sub{font-size:13px;color:#fecdd3;margin-bottom:18px;}",
        ".mc-load-bar{width:76%;max-width:300px;height:12px;background:rgba(255,255,255,0.14);border-radius:999px;overflow:hidden;border:1px solid rgba(250,204,21,0.6);}",
        ".mc-load-fill{height:100%;width:0%;background:linear-gradient(90deg,#fb7185,#facc15);transition:width 0.04s linear;}",
        ".mc-load-pct{margin-top:10px;font-size:18px;font-weight:900;color:#fde047;}",

        "#mcScreenOverlay{position:fixed;inset:0;z-index:2147483646;display:none;flex-direction:column;align-items:center;background:radial-gradient(circle at 50% 20%,#4c0519,#1a0612 58%,#07040a 100%);color:#fff;font-family:sans-serif;padding:10px 14px 22px;box-sizing:border-box;overflow-y:auto;gap:9px;pointer-events:auto;}",
        ".mc-topbar{width:100%;max-width:440px;display:flex;align-items:center;justify-content:space-between;flex-shrink:0;}",
        ".mc-top-left{display:flex;align-items:center;gap:10px;}",
        ".mc-back-btn{width:36px;height:36px;border-radius:50%;border:1.5px solid rgba(253,164,175,0.5);background:rgba(30,10,20,0.8);color:#ffe4e6;font-size:20px;font-weight:900;display:flex;align-items:center;justify-content:center;cursor:pointer;}",
        ".mc-title-main{font-size:19px;font-weight:900;color:#fde047;letter-spacing:0.6px;}",
        ".mc-badge{padding:5px 10px;border-radius:999px;background:rgba(225,29,72,0.25);border:1px solid rgba(251,113,133,0.5);color:#fde047;font-size:11px;font-weight:800;}",

        ".mc-wheel-card{width:100%;max-width:390px;background:linear-gradient(180deg,#14532d,#052e16);border:3px solid #f59e0b;box-shadow:inset 0 0 0 2px #fef08a,0 8px 22px rgba(0,0,0,0.55);border-radius:18px;padding:10px;text-align:center;flex-shrink:0;}",
        ".mc-wheel-title{font-size:12px;font-weight:900;color:#fef08a;margin-bottom:2px;}",
        ".mc-wheel-pointer{width:0;height:0;margin:0 auto -4px;position:relative;z-index:5;border-left:11px solid transparent;border-right:11px solid transparent;border-top:18px solid #facc15;filter:drop-shadow(0 2px 3px rgba(0,0,0,0.75));}",

        ".mc-ticker-wrap{width:100%;max-width:390px;height:30px;border-radius:999px;overflow:hidden;background:rgba(24,11,4,0.95);border:1.5px solid #f59e0b;display:flex;align-items:center;justify-content:center;padding:0 12px;box-sizing:border-box;flex-shrink:0;}",
        ".mc-ticker-track{white-space:nowrap;font-size:12px;font-weight:800;color:#fde047;}",

        ".mc-wallet-card{width:100%;max-width:390px;background:linear-gradient(180deg,#2a0d1b,#140710);border:1.5px solid #fb7185;border-radius:14px;padding:7px 12px;display:flex;align-items:center;gap:10px;box-shadow:0 8px 20px rgba(0,0,0,0.45);flex-shrink:0;}",
        ".mc-wallet-icon{width:36px;height:30px;border-radius:8px;background:linear-gradient(135deg,#e11d48,#881337);border:1.5px solid #fda4af;display:flex;align-items:center;justify-content:center;font-size:16px;flex-shrink:0;}",
        ".mc-wallet-lbl{font-size:11px;color:#fecdd3;font-weight:700;}",
        ".mc-wallet-amt{font-size:18px;font-weight:900;color:#facc15;}",

        ".mc-machine{width:100%;max-width:380px;background:linear-gradient(180deg,#290b18,#14060d);border:3px solid #f59e0b;box-shadow:inset 0 0 0 2px #fef08a,0 14px 28px rgba(0,0,0,0.65);border-radius:20px;padding:10px;flex-shrink:0;}",
        ".mc-reels{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;}",
        ".mc-reel{position:relative;height:112px;background:radial-gradient(circle at center,#25111b,#0d060b);border:2px solid #fbbf24;border-radius:14px;display:flex;align-items:center;justify-content:center;box-shadow:inset 0 4px 12px rgba(0,0,0,0.55);user-select:none;overflow:hidden;padding:0;}",
        ".mc-reel.dropping{border-color:#fde047;box-shadow:0 0 14px rgba(250,204,21,0.4),inset 0 4px 12px rgba(0,0,0,0.65);}",
        ".mc-reel.landed{animation:mcDropBounce 0.24s cubic-bezier(0.22,1.25,0.36,1);}",
        "@keyframes mcDropBounce{0%{transform:translateY(-14px) scale(0.96);}65%{transform:translateY(3px) scale(1.02);}100%{transform:translateY(0) scale(1);}}",

        ".mc-drop-stack{position:relative;width:100%;height:100%;overflow:hidden;}",
        ".mc-drop-item{position:absolute;inset:0;width:100%;height:100%;display:flex;align-items:center;justify-content:center;animation:mcFullDrop 0.24s linear infinite;}",
        ".mc-drop-item:nth-child(2){animation-delay:-0.12s;}",
        "@keyframes mcFullDrop{0%{transform:translateY(-100%);opacity:0.75;}50%{opacity:1;}100%{transform:translateY(100%);opacity:0.75;}}",

        ".mc-land-item,.mc-idle-item{display:flex;align-items:center;justify-content:center;width:100%;height:100%;overflow:hidden;}",
        ".mc-sym-img{width:145%;height:145%;max-width:none;object-fit:cover;display:block;filter:drop-shadow(0 3px 6px rgba(0,0,0,0.55));}",
        ".mc-sym-emoji{font-size:64px;line-height:1;}",

        ".mc-status-txt{display:none;margin-top:8px;text-align:center;font-size:13.5px;font-weight:900;color:#4ade80;min-height:18px;}",
        ".mc-status-txt.show{display:block;}",
        ".mc-status-txt.lose{color:#fda4af;}",

        ".mc-controls{width:100%;max-width:390px;display:flex;flex-direction:column;gap:8px;flex-shrink:0;position:relative;z-index:12;}",
        ".mc-bet-bar{display:flex;align-items:center;justify-content:space-between;background:rgba(30,10,20,0.85);border:1px solid rgba(251,113,133,0.4);border-radius:12px;padding:7px 12px;}",
        ".mc-bet-btn{width:36px;height:36px;border-radius:10px;border:1px solid #fda4af;background:#881337;color:#fff;font-size:18px;font-weight:900;cursor:pointer;touch-action:manipulation;}",
        ".mc-bet-info{text-align:center;}",
        ".mc-bet-lbl{font-size:11px;color:#fecdd3;}",
        "#mcBetAmount{font-size:16px;font-weight:900;color:#fde047;}",

        ".mc-chips-grid{display:grid;grid-template-columns:repeat(5,1fr);gap:6px;position:relative;z-index:15;}",
        ".mc-chip-btn{min-height:32px;padding:6px 4px;border-radius:8px;border:1px solid rgba(251,113,133,0.55);background:rgba(42,13,27,0.95);color:#ffe4e6;font-size:11px;font-weight:900;cursor:pointer;touch-action:manipulation;white-space:nowrap;}",
        ".mc-chip-btn.active{background:linear-gradient(180deg,#f59e0b,#b45309);color:#fff;border-color:#fde047;}",

        ".mc-action-row{display:grid;grid-template-columns:1fr 1.6fr;gap:8px;position:relative;z-index:12;}",
        "#mcAutoBtn{height:48px;border-radius:14px;border:1.5px solid #f59e0b;background:#24111a;color:#fde047;font-size:13px;font-weight:900;cursor:pointer;touch-action:manipulation;}",
        "#mcAutoBtn.active{background:linear-gradient(180deg,#f59e0b,#b45309);color:#111827;}",
        "#mcSpinBtn{width:100%;height:48px;border-radius:14px;border:2px solid #fde047;background:linear-gradient(180deg,#f43f5e,#9f1239);color:#fff;font-size:17px;font-weight:900;letter-spacing:1px;cursor:pointer;box-shadow:0 6px 0 #680a24,0 12px 24px rgba(0,0,0,0.5);touch-action:manipulation;}",
        "#mcSpinBtn:active{transform:translateY(3px);}",
        "#mcSpinBtn:disabled{opacity:0.65;cursor:not-allowed;}",

        "#mcCenterWinModal{position:fixed;inset:0;z-index:2147483647;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,0.68);padding:18px;box-sizing:border-box;}",
        ".mc-win-box{width:100%;max-width:340px;border-radius:22px;background:linear-gradient(180deg,#182620,#0d1512);border:2.5px solid #facc15;box-shadow:0 0 0 1px rgba(254,240,138,0.45),0 18px 36px rgba(0,0,0,0.85);padding:22px 18px 18px;text-align:center;color:#fff;animation:mcBoxPop 0.24s cubic-bezier(0.22,1.3,0.36,1);}",
        "@keyframes mcBoxPop{0%{transform:scale(0.8);opacity:0;}100%{transform:scale(1);opacity:1;}}",
        ".mc-win-check{width:54px;height:54px;margin:0 auto 12px;border-radius:50%;border:2.5px solid #4ade80;color:#4ade80;font-size:28px;font-weight:900;display:flex;align-items:center;justify-content:center;}",
        ".mc-win-tag{font-size:11px;font-weight:800;letter-spacing:1.2px;color:#fde047;opacity:0.9;}",
        ".mc-win-title{margin-top:4px;font-size:22px;font-weight:900;color:#ffffff;}",
        ".mc-win-amt{margin-top:8px;font-size:26px;font-weight:900;color:#4ade80;}",
        ".mc-win-sub{margin-top:8px;font-size:12.5px;color:#cbd5e1;line-height:1.45;}",
        "#mcWinContinueBtn{margin-top:16px;width:100%;height:44px;border-radius:12px;border:none;background:linear-gradient(180deg,#22c55e,#15803d);color:#ffffff;font-size:15px;font-weight:900;cursor:pointer;box-shadow:0 6px 16px rgba(34,197,94,0.35);}",

        /* Slot 6 Card ကိုပဲ သီးသန့် ညှိသည့် CSS (၁၀ ကွက်စာ slot lobby အတွင်းသာ) */
        '[data-slot="6"] { display: flex !important; flex-direction: column !important; overflow: hidden !important; }',
        '[data-slot="6"] > *:first-child:not(:last-child) { flex: 1 1 auto !important; min-height: 0 !important; width: 100% !important; overflow: hidden !important; }',
        '[data-slot="6"] img { width: 100% !important; height: 100% !important; min-height: 0 !important; object-fit: cover !important; display: block !important; }',
        '[data-slot="6"] > *:last-child:not(:first-child) { flex: 0 0 22px !important; height: 22px !important; min-height: 22px !important; max-height: 22px !important; line-height: 22px !important; padding: 0 4px !important; font-size: 11px !important; overflow: hidden !important; white-space: nowrap !important; text-overflow: ellipsis !important; box-sizing: border-box !important; }'
      ].join("");
      document.head.appendChild(st);
    }

    if (!document.getElementById("mcLoadingOverlay")) {
      var ld = document.createElement("div");
      ld.id = "mcLoadingOverlay";
      ld.innerHTML =
        '<div class="mc-load-title">MONEY COMING</div>' +
        '<div class="mc-load-sub">ဂိမ်းမျက်နှာပြင် ဖွင့်နေပါသည်...</div>' +
        '<div class="mc-load-bar"><div class="mc-load-fill" id="mcLoadFill"></div></div>' +
        '<div class="mc-load-pct" id="mcLoadPct">1%</div>';
      document.body.appendChild(ld);
    }

    if (!document.getElementById("mcCenterWinModal")) {
      var cModal = document.createElement("div");
      cModal.id = "mcCenterWinModal";
      cModal.innerHTML =
        '<div class="mc-win-box">' +
        '  <div class="mc-win-check">✓</div>' +
        '  <div class="mc-win-tag">OVER 10X WHEEL WIN</div>' +
        '  <div class="mc-win-title">WIN</div>' +
        '  <div class="mc-win-amt" id="mcCenterWinAmt">+0 ကျပ်</div>' +
        '  <div class="mc-win-sub" id="mcCenterWinSub"></div>' +
        '  <button type="button" id="mcWinContinueBtn">ဆက်လက်ကစားမည်</button>' +
        '</div>';
      document.body.appendChild(cModal);
    }

    var chipsHtml = BET_OPTIONS.map(function (amt, i) {
      return '<button type="button" class="mc-chip-btn" data-idx="' + i + '">' + amt + '</button>';
    }).join("");

    var scr = document.createElement("div");
    scr.id = "mcScreenOverlay";
    scr.innerHTML =
      '<div class="mc-topbar">' +
      '  <div class="mc-top-left">' +
      '    <button type="button" class="mc-back-btn" id="mcBackBtn">&lt;</button>' +
      '    <div class="mc-title-main">MONEY COMING</div>' +
      '  </div>' +
      '  <div class="mc-badge">3x REEL</div>' +
      '</div>' +

      '<div class="mc-wheel-card">' +
      '  <div class="mc-wheel-title">၃ လုံးတူ ဘီးဆုကြေး</div>' +
      '  <div class="mc-wheel-pointer"></div>' +
      '  <canvas id="mcTopWheelCanvas" width="184" height="184" style="display:block;margin:0 auto;max-width:184px;height:auto;"></canvas>' +
      '</div>' +

      '<div class="mc-ticker-wrap">' +
      '  <div class="mc-ticker-track" id="mcTickerTrack"></div>' +
      '</div>' +

      '<div class="mc-wallet-card">' +
      '  <div class="mc-wallet-icon">💰</div>' +
      '  <div>' +
      '    <div class="mc-wallet-lbl">လက်ကျန်ငွေ</div>' +
      '    <div class="mc-wallet-amt" id="mcWalletAmount">0 ကျပ်</div>' +
      '  </div>' +
      '</div>' +

      '<div class="mc-machine">' +
      '  <div class="mc-reels">' +
      '    <div class="mc-reel" id="mcReel1"></div>' +
      '    <div class="mc-reel" id="mcReel2"></div>' +
      '    <div class="mc-reel" id="mcReel3"></div>' +
      '  </div>' +
      '  <div class="mc-status-txt" id="mcStatusTxt"></div>' +
      '</div>' +

      '<div class="mc-controls">' +
      '  <div class="mc-bet-bar">' +
      '    <button type="button" class="mc-bet-btn" id="mcBetMinus">-</button>' +
      '    <div class="mc-bet-info">' +
      '      <div class="mc-bet-lbl">လောင်းကြေး</div>' +
      '      <div id="mcBetAmount">100 ကျပ်</div>' +
      '    </div>' +
      '    <button type="button" class="mc-bet-btn" id="mcBetPlus">+</button>' +
      '  </div>' +
      '  <div class="mc-chips-grid">' + chipsHtml + '</div>' +
      '  <div class="mc-action-row">' +
      '    <button type="button" id="mcAutoBtn">AUTO</button>' +
      '    <button type="button" id="mcSpinBtn">SPIN</button>' +
      '  </div>' +
      '</div>';

    document.body.appendChild(scr);

    setReelDisplay(document.getElementById("mcReel1"), SYMBOLS[0], "idle");
    setReelDisplay(document.getElementById("mcReel2"), SYMBOLS[1], "idle");
    setReelDisplay(document.getElementById("mcReel3"), SYMBOLS[2], "idle");

    generateNonRepeatingAnnouncement();
    startTickerRotation();
    updateBetUI();
    updateControlsState();
    return scr;
  }

  function applyExactSlot6CardStyle(card) {
    if (!card || card.getAttribute("data-slot") !== "6") return;
    var rawWholeText = String(card.textContent || "");
    if (/ဂိမ်းများစုစည်း|10\s*SLOTS/i.test(rawWholeText)) return;

    var imgs = card.querySelectorAll("img");
    for (var i = 0; i < imgs.length; i++) {
      var img = imgs[i];
      if (SLOT6_CARD_IMAGE_URL && !img.getAttribute("data-mc-card-img")) {
        img.setAttribute("data-mc-card-img", "1");
        img.src = SLOT6_CARD_IMAGE_URL;
      }
      img.style.setProperty("width", "100%", "important");
      img.style.setProperty("height", "100%", "important");
      img.style.setProperty("min-height", "0", "important");
      img.style.setProperty("object-fit", "cover", "important");
      img.style.setProperty("display", "block", "important");
    }

    var children = Array.prototype.slice.call(card.children || []);
    if (children.length >= 2) {
      var topBox = children[0];
      var bottomBox = children[children.length - 1];

      topBox.style.setProperty("flex", "1 1 auto", "important");
      topBox.style.setProperty("min-height", "0", "important");
      topBox.style.setProperty("width", "100%", "important");
      topBox.style.setProperty("overflow", "hidden", "important");

      bottomBox.style.setProperty("flex", "0 0 22px", "important");
      bottomBox.style.setProperty("height", "22px", "important");
      bottomBox.style.setProperty("min-height", "22px", "important");
      bottomBox.style.setProperty("max-height", "22px", "important");
      bottomBox.style.setProperty("line-height", "22px", "important");
      bottomBox.style.setProperty("padding", "0 4px", "important");
      bottomBox.style.setProperty("font-size", "11px", "important");
      bottomBox.style.setProperty("overflow", "hidden", "important");
      bottomBox.style.setProperty("white-space", "nowrap", "important");
      bottomBox.style.setProperty("text-overflow", "ellipsis", "important");
      bottomBox.style.setProperty("box-sizing", "border-box", "important");

      if (bottomBox.children && bottomBox.children.length > 0) {
        var innerLbl = bottomBox.children[bottomBox.children.length - 1];
        if (innerLbl.textContent !== SLOT6_CARD_LABEL) {
          innerLbl.textContent = SLOT6_CARD_LABEL;
        }
      } else if (bottomBox.textContent !== SLOT6_CARD_LABEL) {
        bottomBox.textContent = SLOT6_CARD_LABEL;
      }
    }
  }

  function resolveElement(rawTarget) {
    if (!rawTarget) return null;
    if (rawTarget.nodeType === 1) return rawTarget;
    return rawTarget.parentElement || null;
  }

  function handleGlobalClick(e) {
    var el = resolveElement(e.target);
    if (!el || !el.closest) return;

    var centerModal = document.getElementById("mcCenterWinModal");
    if (centerModal && centerModal.style.display !== "none" && centerModal.contains(el)) {
      e.preventDefault();
      e.stopPropagation();
      if (typeof e.stopImmediatePropagation === "function") e.stopImmediatePropagation();
      if (el.closest("#mcWinContinueBtn") || el === centerModal) {
        hideCenterWinModal();
        scheduleNextAutoSpin();
      }
      return;
    }

    var scr = document.getElementById("mcScreenOverlay");
    if (!scr || !scr.contains(el)) return;

    var spinBtn = el.closest("#mcSpinBtn");
    if (spinBtn) {
      e.preventDefault(); e.stopPropagation();
      if (typeof e.stopImmediatePropagation === "function") e.stopImmediatePropagation();
      spinSlot6(false);
      return;
    }

    var autoBtn = el.closest("#mcAutoBtn");
    if (autoBtn) {
      e.preventDefault(); e.stopPropagation();
      if (typeof e.stopImmediatePropagation === "function") e.stopImmediatePropagation();
      state.autoSpin = !state.autoSpin;
      updateControlsState();
      if (state.autoSpin && !state.isSpinning && !state.isWheelSpinning) spinSlot6(true);
      return;
    }

    var minusBtn = el.closest("#mcBetMinus");
    if (minusBtn) {
      e.preventDefault(); e.stopPropagation();
      if (typeof e.stopImmediatePropagation === "function") e.stopImmediatePropagation();
      setBetByIndex(state.betIndex - 1);
      return;
    }

    var plusBtn = el.closest("#mcBetPlus");
    if (plusBtn) {
      e.preventDefault(); e.stopPropagation();
      if (typeof e.stopImmediatePropagation === "function") e.stopImmediatePropagation();
      setBetByIndex(state.betIndex + 1);
      return;
    }

    var chipBtn = el.closest(".mc-chip-btn");
    if (chipBtn) {
      e.preventDefault(); e.stopPropagation();
      if (typeof e.stopImmediatePropagation === "function") e.stopImmediatePropagation();
      var idx = Number(chipBtn.getAttribute("data-idx"));
      if (!Number.isNaN(idx) && BET_OPTIONS[idx] !== undefined) setBetByIndex(idx);
      return;
    }

    var backBtn = el.closest("#mcBackBtn");
    if (backBtn) {
      e.preventDefault(); e.stopPropagation();
      if (typeof e.stopImmediatePropagation === "function") e.stopImmediatePropagation();
      state.autoSpin = false;
      hideCenterWinModal();
      stopTimersOnly();
      updateControlsState();
      scr.style.display = "none";
    }
  }

  function start1To100ThenOpenSlot6() {
    var scr = ensureSlot6UI();
    var ld = document.getElementById("mcLoadingOverlay");
    var fill = document.getElementById("mcLoadFill");
    var pct = document.getElementById("mcLoadPct");

    if (scr) scr.style.display = "none";
    if (!ld) return;

    if (state.loaderTimer) { clearInterval(state.loaderTimer); state.loaderTimer = null; }

    var count = 1;
    if (fill) fill.style.width = "1%";
    if (pct) pct.textContent = "1%";
    ld.style.display = "flex";

    state.loaderTimer = setInterval(function () {
      count += 2;
      if (count >= 100) count = 100;
      if (fill) fill.style.width = count + "%";
      if (pct) pct.textContent = count + "%";

      if (count >= 100) {
        clearInterval(state.loaderTimer);
        state.loaderTimer = null;
        setTimeout(function () {
          ld.style.display = "none";
          state.isSpinning = false;
          state.isWheelSpinning = false;
          syncBalanceFromLobby();
          applyBalanceToLobby(state.balance);
          updateBetUI();
          updateControlsState();
          startTickerRotation();
          if (scr) scr.style.display = "flex";
        }, 180);
      }
    }, 25);
  }

  function bindSlot6ExactOnly() {
    var slot6Cards = document.querySelectorAll('[data-slot="6"]');
    for (var i = 0; i < slot6Cards.length; i++) {
      var card = slot6Cards[i];
      if (card.closest("#mcScreenOverlay, #mcLoadingOverlay, #mcCenterWinModal")) continue;
      applyExactSlot6CardStyle(card);
      if (!card.getAttribute("data-6slot-mc-bound-v10")) {
        card.setAttribute("data-6slot-mc-bound-v10", "1");
        card.style.cursor = "pointer";
        card.addEventListener("click", function (e) {
          var clickedCard = e.currentTarget;
          if (!clickedCard || clickedCard.getAttribute("data-slot") !== "6") return;
          e.preventDefault();
          e.stopPropagation();
          if (typeof e.stopImmediatePropagation === "function") e.stopImmediatePropagation();
          start1To100ThenOpenSlot6();
        }, true);
      }
    }
  }

  if (!window.__MC_SLOT6_CLICK_BOUND__) {
    window.__MC_SLOT6_CLICK_BOUND__ = true;
    window.addEventListener("click", handleGlobalClick, true);
  }

  window.YD245MoneyComingSlot6 = {
    open: start1To100ThenOpenSlot6,
    spinTopWheel: spinTopWheel,
    spin: function () { spinSlot6(false); }
  };
  window.start1To100ThenOpenSlot6 = start1To100ThenOpenSlot6;
  window.openSlot6ThreeSlotGame = start1To100ThenOpenSlot6;
  window.openGame6 = start1To100ThenOpenSlot6;

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () {
      ensureSlot6UI();
      bindSlot6ExactOnly();
    });
  } else {
    ensureSlot6UI();
    bindSlot6ExactOnly();
  }

  setInterval(bindSlot6ExactOnly, 400);
})();
