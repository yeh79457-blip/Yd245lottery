(function () {
  "use strict";

  var BG_IMAGE = "minigamephoto.png";
  var COMMISSION_RATE = 0.05;
  var LOW_STAKE_BIAS_CHANCE = 0.45;
  var audioCtx = null;
  var lastOpenTs = 0;
  var lastChipGuardTs = 0;
  var lastBetGuardTs = 0;
  var lastCloseTs = 0;

  var BAL_KEYS = [
    "minigameBalance",
    "yd245_wallet_balance_v1",
    "yd245_balance",
    "yd245_lottery_balance_v1",
    "walletBalance",
    "userBalance",
    "playerBalance",
    "accountBalance",
    "balance"
  ];

  var state = {
    isOpen: false,
    phase: "betting",
    timeLeft: 10,
    roundSeq: 979,
    selectedChip: 200,
    customAmount: null,
    sessionBal: null,
    userBets: {},
    botBets: {},
    cards: [],
    flippedCount: 0,
    timerId: null,
    phaseTimeoutId: null
  };

  var spots = [
    { key: "nine_do", label: "၉ ဒို", oddsText: "1:9", mult: 9, area: "top" },
    { key: "eight_do", label: "၈ ဒို", oddsText: "1:9", mult: 9, area: "top" },

    { key: "sum_0", label: "ဘူ", oddsText: "1:9", mult: 9, area: "mid" },
    { key: "sum_1", label: "၁", oddsText: "1:10", mult: 10, area: "mid" },
    { key: "sum_2", label: "၂", oddsText: "1:10", mult: 10, area: "mid" },
    { key: "sum_3", label: "၃", oddsText: "1:10", mult: 10, area: "mid" },
    { key: "sum_4", label: "၄", oddsText: "1:10", mult: 10, area: "mid" },
    { key: "sum_5", label: "၅", oddsText: "1:10", mult: 10, area: "mid" },
    { key: "sum_6", label: "၆", oddsText: "1:10", mult: 10, area: "mid" },
    { key: "sum_7", label: "၇", oddsText: "1:14", mult: 14, area: "mid" },
    { key: "sum_8", label: "၈", oddsText: "1:14", mult: 14, area: "mid" },
    { key: "sum_9", label: "၉", oddsText: "1:14", mult: 14, area: "mid" },

    { key: "small", label: "အသေး", oddsText: "1:1", mult: 1, area: "bottom" },
    { key: "big", label: "အကြီး", oddsText: "1:1", mult: 1, area: "bottom" }
  ];

  function tryLockLandscape() {}

  function tryUnlockOrientation() {
    try {
      if (document.fullscreenElement && document.exitFullscreen) {
        var p = document.exitFullscreen();
        if (p && typeof p.catch === "function") p.catch(function () {});
      }
    } catch (e) {}
  }

  function clearTimers() {
    if (state.timerId) {
      clearInterval(state.timerId);
      state.timerId = null;
    }
    if (state.phaseTimeoutId) {
      clearTimeout(state.phaseTimeoutId);
      state.phaseTimeoutId = null;
    }
  }

  function unlockAudio() {
    try {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      if (!audioCtx) audioCtx = new Ctx();
      if (audioCtx.state === "suspended") {
        audioCtx.resume().catch(function () {});
      }
      return audioCtx;
    } catch (e) {
      return null;
    }
  }

  function playTuTuTu() {
    var ctx = unlockAudio();
    if (!ctx) return;
    try {
      var now = ctx.currentTime;
      [0, 0.22, 0.44].forEach(function (off) {
        var osc = ctx.createOscillator();
        var gain = ctx.createGain();
        osc.type = "square";
        osc.frequency.setValueAtTime(880, now + off);
        gain.gain.setValueAtTime(0.001, now + off);
        gain.gain.exponentialRampToValueAtTime(0.16, now + off + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + off + 0.14);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + off);
        osc.stop(now + off + 0.15);
      });
    } catch (e) {}
  }

  function fmtMoney(n) {
    var num = Number(n || 0);
    return num.toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 2 });
  }

  function parseBalNum(raw) {
    var cleaned = String(raw == null ? "" : raw).replace(/[^0-9.-]/g, "");
    if (!cleaned || cleaned === "-" || cleaned === ".") return NaN;
    var n = Number(cleaned);
    return isFinite(n) ? n : NaN;
  }

  function readInitialBal() {
    try {
      var mgSaved = parseBalNum(localStorage.getItem("minigameBalance"));
      if (!isNaN(mgSaved) && mgSaved >= 0) return mgSaved;
    } catch (e) {}

    if (typeof window.currentUserUnit === "number" && !isNaN(window.currentUserUnit)) {
      return Math.max(0, window.currentUserUnit);
    }

    var uEl = document.getElementById("userUnit");
    if (uEl) {
      var n = parseBalNum(uEl.textContent);
      if (!isNaN(n)) return Math.max(0, n);
    }
    return 75000;
  }

  function getBal() {
    if (typeof state.sessionBal === "number" && !isNaN(state.sessionBal)) {
      return Math.max(0, state.sessionBal);
    }
    state.sessionBal = readInitialBal();
    return state.sessionBal;
  }

  function setBal(val) {
    var clean = Math.max(0, Number(Number(val || 0).toFixed(2)));
    state.sessionBal = clean;
    window.currentUserUnit = clean;
    window.currentUserBalance = clean;

    for (var i = 0; i < BAL_KEYS.length; i++) {
      try {
        localStorage.setItem(BAL_KEYS[i], String(clean));
      } catch (e) {}
    }

    var fmt2 = "K" + clean.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    ["userUnit", "wingoBalance", "likegoBalance", "meModalUnit"].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.textContent = fmt2;
    });

    var box = document.getElementById("mgBal");
    if (box) box.textContent = "K" + fmtMoney(clean);

    try {
      window.dispatchEvent(new CustomEvent("yd245:balance-updated", {
        detail: { balance: clean, source: "minishan" }
      }));
    } catch (e) {}
  }

  function showBanner(msg, ms) {
    if (!state.isOpen) return;
    var b = document.getElementById("mgBanner");
    if (!b) return;
    b.textContent = msg;
    b.style.display = "inline-flex";
    clearTimeout(b._timer);
    b._timer = setTimeout(function () {
      if (b) b.style.display = "none";
    }, ms || 1600);
  }

  function setFiveSecNotice(show) {
    var el = document.getElementById("mgFiveNotice");
    if (!el) return;
    el.textContent = "5s";
    el.style.display = show ? "inline-flex" : "none";
  }

  function cardPts(v) {
    return v >= 10 ? 0 : v;
  }

  function calcPoints(cardList) {
    var sum = 0;
    (cardList || []).forEach(function (c) {
      sum += cardPts(Number(c.val));
    });
    return ((sum % 10) + 10) % 10;
  }

  function drawOneCard(targetPoints) {
    var suits = ["♠", "♥", "♦", "♣"];
    var suit = suits[Math.floor(Math.random() * suits.length)];
    if (typeof targetPoints === "number" && state.cards.length > 0) {
      var cur = calcPoints(state.cards);
      var need = ((targetPoints - cur) % 10 + 10) % 10;
      var candidates = need === 0 ? [10, 11, 12, 13] : [need, need + 10 <= 13 ? need + 10 : need];
      var val = candidates[Math.floor(Math.random() * candidates.length)];
      return { val: val, suit: suit };
    }
    return {
      val: 1 + Math.floor(Math.random() * 13),
      suit: suit
    };
  }

  function getLowestStakeSpotKey() {
    var sums = {};
    spots.forEach(function (s) {
      sums[s.key] = Number(state.userBets[s.key] || 0) + Number(state.botBets[s.key] || 0);
    });
    var midKeys = ["sum_0", "sum_1", "sum_2", "sum_3", "sum_4", "sum_5", "sum_6", "sum_7", "sum_8", "sum_9"];
    var bestKey = midKeys[0];
    var bestAmt = sums[bestKey];
    for (var i = 1; i < midKeys.length; i++) {
      var k = midKeys[i];
      if (sums[k] < bestAmt) {
        bestAmt = sums[k];
        bestKey = k;
      }
    }
    return bestKey;
  }

  function dealInitialCards() {
    var useBias = Math.random() < LOW_STAKE_BIAS_CHANCE;
    if (!useBias) {
      state.cards = [drawOneCard(), drawOneCard()];
      return;
    }

    var lowKey = getLowestStakeSpotKey();
    var suits = ["♠", "♥", "♦", "♣"];
    if (lowKey === "nine_do") {
      state.cards = [
        { val: 9, suit: suits[Math.floor(Math.random() * suits.length)] },
        { val: 10, suit: suits[Math.floor(Math.random() * suits.length)] }
      ];
      return;
    }
    if (lowKey === "eight_do") {
      state.cards = [
        { val: 8, suit: suits[Math.floor(Math.random() * suits.length)] },
        { val: 10, suit: suits[Math.floor(Math.random() * suits.length)] }
      ];
      return;
    }

    var targetSum = lowKey.indexOf("sum_") === 0 ? Number(lowKey.replace("sum_", "")) : Math.floor(Math.random() * 10);
    var a = 1 + Math.floor(Math.random() * 13);
    var need = ((targetSum - cardPts(a)) % 10 + 10) % 10;
    var b = need === 0 ? 10 : need;
    state.cards = [
      { val: a, suit: suits[Math.floor(Math.random() * suits.length)] },
      { val: b, suit: suits[Math.floor(Math.random() * suits.length)] }
    ];
  }

  function renderCards(flippedCount) {
    var area = document.getElementById("mgCards");
    if (!area) return;
    var count = typeof flippedCount === "number" ? flippedCount : state.flippedCount;
    var total = Math.max(2, state.cards.length);
    var html = "";
    for (var i = 0; i < total; i++) {
      var c = state.cards[i] || { val: 0, suit: "♠" };
      var isFlipped = i < count;
      var isRed = c.suit === "♥" || c.suit === "♦";
      var rank =
        c.val === 1 ? "A" : c.val === 11 ? "J" : c.val === 12 ? "Q" : c.val === 13 ? "K" : String(c.val);
      html +=
        '<div class="mg-card-wrap">' +
        '  <div class="mg-card-inner' + (isFlipped ? " flipped" : "") + '">' +
        '    <div class="mg-card down"></div>' +
        '    <div class="mg-card up ' + (isRed ? "red" : "") + '">' +
        "      <span>" + rank + "</span><span>" + c.suit + "</span>" +
        "    </div>" +
        "  </div>" +
        "</div>";
    }
    area.innerHTML = html;
  }

  function flipCardsStepByStep(fromIdx, toIdx, stepMs, done) {
    if (!state.isOpen) return;
    if (fromIdx >= toIdx) {
      if (typeof done === "function") done();
      return;
    }
    state.flippedCount = fromIdx + 1;
    renderCards(state.flippedCount);
    state.phaseTimeoutId = setTimeout(function () {
      flipCardsStepByStep(fromIdx + 1, toIdx, stepMs, done);
    }, stepMs || 260);
  }

  function formatTagAmt(amt) {
    if (amt >= 1000) {
      return (amt / 1000).toFixed(1).replace(/\.0$/, "") + "K";
    }
    return String(amt);
  }

  function renderChips() {
    spots.forEach(function (s) {
      var tg = document.getElementById("mgTg-" + s.key);
      var sp = document.getElementById("mgSp-" + s.key);
      if (!tg || !sp) return;
      var bAmt = Number(state.botBets[s.key] || 0);
      var uAmt = Number(state.userBets[s.key] || 0);
      sp.classList.toggle("active-bet", uAmt > 0);
      var html = "";
      if (bAmt > 0) {
        html += '<span class="mg-tag bot">' + formatTagAmt(bAmt) + "</span>";
      }
      if (uAmt > 0) {
        html += '<span class="mg-tag user">' + formatTagAmt(uAmt) + "</span>";
      }
      tg.innerHTML = html;
    });
  }

  function getActiveStake() {
    if (state.customAmount !== null && !isNaN(Number(state.customAmount))) {
      return Math.round(Number(state.customAmount));
    }
    return Number(state.selectedChip || 200);
  }

  function syncChipUI() {
    var wrap = document.getElementById("mgScreen");
    if (!wrap) return;
    var activeVal = state.customAmount !== null ? null : Number(state.selectedChip || 200);
    wrap.querySelectorAll(".mg-chip").forEach(function (btn) {
      var v = Number(btn.getAttribute("data-v"));
      btn.classList.toggle("sel", activeVal !== null && v === activeVal);
    });
    var el = document.getElementById("mgStakeInfo");
    if (el) el.textContent = "ထိုးမယ်: K" + fmtMoney(getActiveStake());
  }

  function selectChip(val) {
    var now = Date.now();
    if (now - lastChipGuardTs < 100) return;
    lastChipGuardTs = now;

    unlockAudio();
    state.customAmount = null;
    state.selectedChip = Number(val) || 200;
    var inp = document.getElementById("mgInp");
    if (inp) inp.value = "";
    syncChipUI();
    showBanner("ရွေးထား: K" + fmtMoney(state.selectedChip), 900);
  }

  function stepBots() {
    if (!state.isOpen || state.phase !== "betting") return;
    var vals = [200, 1000, 2000, 3000, 4000];
    var picks = 1 + Math.floor(Math.random() * 2);
    for (var i = 0; i < picks; i++) {
      var s = spots[Math.floor(Math.random() * spots.length)];
      var addVal = vals[Math.floor(Math.random() * vals.length)];
      state.botBets[s.key] = Number(state.botBets[s.key] || 0) + addVal;
    }
    renderChips();
  }

  function placeBet(key) {
    if (!state.isOpen || !key) return;
    var now = Date.now();
    if (now - lastBetGuardTs < 140) return;
    lastBetGuardTs = now;

    unlockAudio();
    if (state.phase !== "betting" || state.timeLeft <= 0) {
      showBanner("လောင်းချိန်ကုန်သွားပါပြီ");
      return;
    }
    var stake = getActiveStake();
    if (stake < 200 || stake > 1000000) {
      showBanner("200 - 1000000 ထိပဲ ထိုးလို့ရမယ်");
      return;
    }
    var bal = getBal();
    if (bal < stake) {
      showBanner("လက်ကျန်ငွေ မလုံလောက်ပါ");
      return;
    }
    setBal(bal - stake);
    state.userBets[key] = Number(state.userBets[key] || 0) + stake;
    renderChips();
    showBanner("ထိုးပြီး: K" + fmtMoney(stake), 1000);
  }

  function getWinners() {
    var finalPts = calcPoints(state.cards);
    var wins = ["sum_" + finalPts];

    if (state.cards.length === 2 && finalPts === 9) wins.push("nine_do");
    if (state.cards.length === 2 && finalPts === 8) wins.push("eight_do");

    if (finalPts <= 4) wins.push("small");
    if (finalPts >= 5) wins.push("big");
    return wins;
  }

  function getSpotMultiplier(key) {
    var obj = spots.find(function (s) {
      return s.key === key;
    });
    return obj ? Number(obj.mult || 1) : 1;
  }

  function finishSettlement() {
    if (!state.isOpen) return;
    state.phase = "settled";

    var finalPts = calcPoints(state.cards);
    var wins = getWinners();
    wins.forEach(function (k) {
      var sp = document.getElementById("mgSp-" + k);
      if (sp) sp.classList.add("win-spot");
    });

    var stakeSum = 0;
    var grossReturn = 0;

    Object.keys(state.userBets).forEach(function (k) {
      var amt = Number(state.userBets[k] || 0);
      if (amt <= 0) return;
      stakeSum += amt;
      if (wins.indexOf(k) !== -1) {
        var mult = getSpotMultiplier(k);
        grossReturn += amt * (1 + mult);
      }
    });

    var cardModeLabel = state.cards.length === 2 && (finalPts === 8 || finalPts === 9)
      ? (finalPts === 9 ? "၉ ဒို" : "၈ ဒို")
      : (finalPts === 0 ? "ဘူ" : finalPts + " ပေါက်") + " (" + state.cards.length + " ကတ်)";

    if (grossReturn > 0) {
      var netReturn = Number((grossReturn * (1 - COMMISSION_RATE)).toFixed(2));
      setBal(getBal() + netReturn);
      showBanner(cardModeLabel + " | -5% | +K" + fmtMoney(netReturn), 2400);
    } else if (stakeSum > 0) {
      showBanner(cardModeLabel + " | -K" + fmtMoney(stakeSum), 2200);
    } else {
      showBanner(cardModeLabel + " | မလောင်းကြေး", 1800);
    }

    state.roundSeq += 1;
    state.phaseTimeoutId = setTimeout(function () {
      if (state.isOpen) startRound();
    }, 2400);
  }

  function settleRound() {
    if (!state.isOpen) return;
    state.phase = "revealing";

    flipCardsStepByStep(0, 2, 280, function () {
      if (!state.isOpen) return;
      var twoCardPts = calcPoints(state.cards);

      if (state.cards.length === 2 && twoCardPts === 9) {
        showBanner("၉ ပေါက် (၉ ဒို) — ၂ ကတ်ချည်း", 1400);
        state.phaseTimeoutId = setTimeout(function () {
          finishSettlement();
        }, 1000);
        return;
      }

      if (state.cards.length === 2 && twoCardPts === 8) {
        showBanner("၈ ဒို — ၂ ကတ်ချည်း", 1400);
        state.phaseTimeoutId = setTimeout(function () {
          finishSettlement();
        }, 1000);
        return;
      }

      if (twoCardPts >= 0 && twoCardPts <= 4 && state.cards.length < 3) {
        var ptsLabel = twoCardPts === 0 ? "ဘူ" : twoCardPts + " ပေါက်";
        showBanner(ptsLabel + " (0-4) — ၃ ကတ်ဆွဲနေသည်", 1200);

        state.phaseTimeoutId = setTimeout(function () {
          if (!state.isOpen) return;
          var targetFor3rd =
            Math.random() < LOW_STAKE_BIAS_CHANCE
              ? Number(getLowestStakeSpotKey().replace("sum_", ""))
              : undefined;
          state.cards.push(drawOneCard(targetFor3rd));
          renderCards(2);

          state.phaseTimeoutId = setTimeout(function () {
            flipCardsStepByStep(2, 3, 240, function () {
              if (!state.isOpen) return;
              var after3Pts = calcPoints(state.cards);
              var afterLabel = after3Pts === 0 ? "ဘူ" : after3Pts + " ပေါက်";
              showBanner("၃ ကတ်: " + afterLabel, 1400);

              state.phaseTimeoutId = setTimeout(function () {
                finishSettlement();
              }, 1000);
            });
          }, 180);
        }, 550);
        return;
      }

      var label = twoCardPts === 0 ? "ဘူ" : twoCardPts + " ပေါက်";
      showBanner(label + " — ရလဒ်တွက်နေသည်", 1200);
      state.phaseTimeoutId = setTimeout(function () {
        finishSettlement();
      }, 900);
    });
  }

  function startRound() {
    if (!state.isOpen) return;
    clearTimers();

    state.phase = "betting";
    state.timeLeft = 10;
    state.userBets = {};
    state.botBets = {};
    state.flippedCount = 0;
    setFiveSecNotice(false);
    dealInitialCards();

    document.querySelectorAll(".mg-spot").forEach(function (el) {
      el.classList.remove("win-spot");
    });

    var mEl = document.getElementById("mgMatch");
    if (mEl) mEl.textContent = "#" + state.roundSeq;

    setBal(getBal());
    syncChipUI();
    renderCards(0);
    renderChips();

    var clk = document.getElementById("mgClock");
    if (clk) clk.textContent = "10";
    showBanner("လောင်းကြေးစထိုးနိုင်ပြီ", 1800);

    state.timerId = setInterval(function () {
      if (!state.isOpen) {
        clearTimers();
        return;
      }
      state.timeLeft -= 1;
      if (clk) clk.textContent = String(Math.max(0, state.timeLeft));

      if (state.timeLeft === 5) {
        playTuTuTu();
        setFiveSecNotice(true);
      } else if (state.timeLeft > 5) {
        setFiveSecNotice(false);
      }

      if (state.timeLeft > 0) {
        stepBots();
      }

      if (state.timeLeft <= 0) {
        clearInterval(state.timerId);
        state.timerId = null;
        setFiveSecNotice(false);
        settleRound();
      }
    }, 1000);
  }

  function unlockPage() {
    document.documentElement.style.pointerEvents = "auto";
    document.documentElement.style.overflow = "";
    document.documentElement.style.userSelect = "auto";
    document.body.style.pointerEvents = "auto";
    document.body.style.overflow = "";
    document.body.style.userSelect = "auto";

    var selectors = [
      "#lobbyScreen",
      ".lobby-container",
      "#cardGamesScreen",
      "#cardGamesPage",
      "#gamesLobby",
      '[data-page="card-games"]',
      '[data-section="card-games"]'
    ];
    selectors.forEach(function (sel) {
      document.querySelectorAll(sel).forEach(function (el) {
        el.classList.remove("hidden", "hide", "d-none", "is-hidden");
        el.style.removeProperty("display");
        if (getComputedStyle(el).display === "none") {
          el.style.display = "block";
        }
        el.style.visibility = "visible";
        el.style.opacity = "1";
        el.style.pointerEvents = "auto";
      });
    });
  }

  function closeMiniGame() {
    lastCloseTs = Date.now();
    state.isOpen = false;
    clearTimers();
    setFiveSecNotice(false);

    var banner = document.getElementById("mgBanner");
    if (banner) {
      clearTimeout(banner._timer);
      if (banner.parentNode) banner.parentNode.removeChild(banner);
    }
    var scr = document.getElementById("mgScreen");
    if (scr && scr.parentNode) {
      scr.parentNode.removeChild(scr);
    }
    var st = document.getElementById("mgStyle");
    if (st && st.parentNode) {
      st.parentNode.removeChild(st);
    }

    tryUnlockOrientation();
    unlockPage();

    try {
      window.dispatchEvent(new CustomEvent("yd245:back-to-card-games"));
      if (typeof window.showLobby === "function") window.showLobby();
      if (typeof window.openCardGames === "function") window.openCardGames();
    } catch (e) {}

    // မူလ lobby/router က hash သို့မဟုတ် history နဲ့ ပြောင်းနေရင် အနောက်တစ်ဆင့် ပြန်ထွက်
    try {
      if (window.location.hash && /minishan|game/i.test(window.location.hash)) {
        window.history.back();
      }
    } catch (e) {}
  }

  function buildUI() {
    unlockPage();

    var oldSt = document.getElementById("mgStyle");
    if (oldSt) oldSt.remove();

    var st = document.createElement("style");
    st.id = "mgStyle";
    st.textContent = [
      "#mgScreen{position:fixed;inset:0;width:100vw;height:100dvh;z-index:2147483646;display:flex;flex-direction:column;justify-content:space-between;background:#1b0d08;color:#fff;font-family:sans-serif;padding:6px 7px;box-sizing:border-box;overflow:hidden;pointer-events:auto !important;}",
      "#mgBg{position:fixed;inset:0;width:100%;height:100%;object-fit:cover;z-index:0;pointer-events:none !important;}",
      "#mgScreen>*:not(#mgBg){position:relative;z-index:2;pointer-events:auto !important;}",
      ".mg-top{display:flex;align-items:center;justify-content:space-between;gap:6px;flex-shrink:0;min-height:34px;}",
      ".mg-left{display:flex;align-items:center;gap:6px;min-width:0;}",
      ".mg-match{background:rgba(15,23,42,0.88);border:1.5px solid #facc15;border-radius:8px;padding:3px 7px;font-size:10px;font-weight:900;color:#fef08a;white-space:nowrap;}",
      "#mgBackBtn{position:relative;z-index:20;padding:4px 10px;border-radius:999px;border:1.5px solid #fde047;background:linear-gradient(180deg,#fb923c,#ea580c);color:#fff;font-size:10px;font-weight:900;cursor:pointer;white-space:nowrap;touch-action:manipulation;pointer-events:auto !important;}",
      ".mg-center{display:flex;align-items:center;gap:6px;}",
      ".mg-title{font-size:14px;font-weight:900;font-style:italic;color:#fde047;text-shadow:0 2px 6px #000;white-space:nowrap;}",
      ".mg-clock{width:28px;height:28px;border-radius:50%;background:linear-gradient(180deg,#fef08a,#d97706);border:2px solid #fff;color:#1e1b4b;font-size:12px;font-weight:900;display:flex;align-items:center;justify-content:center;flex-shrink:0;}",
      "#mgFiveNotice{display:none;align-items:center;justify-content:center;background:rgba(153,27,27,0.94);border:1.5px solid #fde047;color:#fef08a;border-radius:999px;padding:3px 8px;font-size:10px;font-weight:900;white-space:nowrap;}",
      ".mg-board{flex:1;min-height:0;background:rgba(90,16,20,0.48);border:2px solid rgba(250,204,21,0.75);border-radius:16px;padding:5px;margin:4px 0;display:flex;flex-direction:column;justify-content:space-between;gap:4px;pointer-events:auto !important;}",
      ".mg-cards{display:flex;align-items:center;justify-content:center;gap:6px;min-height:42px;max-height:46px;pointer-events:none;perspective:420px;}",
      ".mg-card-wrap{width:30px;height:40px;perspective:420px;}",
      ".mg-card-inner{position:relative;width:100%;height:100%;transform-style:preserve-3d;transition:transform 0.42s cubic-bezier(0.22,0.8,0.36,1);}",
      ".mg-card-inner.flipped{transform:rotateY(180deg);}",
      ".mg-card{position:absolute;inset:0;width:30px;height:40px;border-radius:6px;display:flex;flex-direction:column;align-items:center;justify-content:center;font-weight:900;font-size:11px;line-height:1.05;box-shadow:0 2px 6px rgba(0,0,0,0.55);backface-visibility:hidden;-webkit-backface-visibility:hidden;}",
      ".mg-card.down{background:linear-gradient(135deg,#2563eb,#1e3a8a);border:1.5px solid #93c5fd;}",
      ".mg-card.up{background:#fff;color:#0f172a;border:1px solid #e2e8f0;transform:rotateY(180deg);}",
      ".mg-card.up.red{color:#dc2626;}",
      ".mg-row-2{display:grid;grid-template-columns:1fr 1fr;gap:5px;pointer-events:auto !important;}",
      ".mg-row-5{display:grid;grid-template-columns:repeat(5,1fr);gap:4px;pointer-events:auto !important;}",
      ".mg-spot{position:relative;z-index:5;background:rgba(20,8,8,0.62);border:1.5px solid rgba(251,191,36,0.7);border-radius:8px;padding:4px 2px;min-height:42px;display:flex;flex-direction:column;align-items:center;justify-content:center;cursor:pointer;touch-action:manipulation;user-select:none;pointer-events:auto !important;}",
      ".mg-spot *,.mg-chip *,.mg-btn *,#mgBackBtn *{pointer-events:none !important;}",
      ".mg-spot:active{transform:scale(0.97);}",
      ".mg-spot.active-bet{background:rgba(250,204,21,0.36);border-color:#fde047;box-shadow:0 0 0 1px #fde047 inset;}",
      ".mg-spot.win-spot{background:rgba(34,197,94,0.48);border-color:#4ade80;}",
      ".mg-spot-lbl{font-size:11px;font-weight:900;color:#fef3c7;line-height:1.15;white-space:nowrap;}",
      ".mg-spot-odds{font-size:9px;color:#fcd34d;line-height:1.1;white-space:nowrap;}",
      ".mg-spot-tags{display:flex;flex-wrap:wrap;gap:2px;justify-content:center;margin-top:2px;}",
      ".mg-tag{font-size:8px;font-weight:900;padding:1px 4px;border-radius:999px;line-height:1;}",
      ".mg-tag.bot{background:#38bdf8;color:#082f49;}",
      ".mg-tag.user{background:#facc15;color:#0f172a;border:1px solid #fff;}",
      ".mg-controls{background:rgba(15,23,42,0.95);border:1.5px solid rgba(250,204,21,0.55);border-radius:12px;padding:5px 6px;display:flex;flex-direction:column;gap:4px;flex-shrink:0;}",
      ".mg-ctrl-top{display:flex;align-items:center;justify-content:space-between;gap:4px;}",
      ".mg-bal{background:rgba(0,0,0,0.55);border:1px solid #facc15;border-radius:999px;padding:3px 8px;font-size:10px;font-weight:900;color:#fde047;white-space:nowrap;}",
      ".mg-chips{display:flex;align-items:center;gap:4px;}",
      ".mg-chip{min-width:30px;height:26px;padding:0 5px;border-radius:999px;border:1.5px dashed #fff;font-size:9.5px;font-weight:900;color:#fff;cursor:pointer;touch-action:manipulation;transition:transform 0.12s ease;}",
      '.mg-chip[data-v="200"]{background:#16a34a;}.mg-chip[data-v="1000"]{background:#2563eb;}.mg-chip[data-v="2000"]{background:#9333ea;}.mg-chip[data-v="3000"]{background:#ea580c;}.mg-chip[data-v="4000"]{background:#dc2626;}',
      ".mg-chip.sel{background:linear-gradient(180deg,#fef08a,#eab308) !important;color:#0f172a !important;border:2px solid #fff !important;transform:scale(1.1);box-shadow:0 0 12px rgba(250,204,21,0.95);}",
      ".mg-custom{display:flex;align-items:center;gap:4px;}",
      ".mg-stake-info{background:rgba(250,204,21,0.16);border:1px solid #facc15;border-radius:7px;padding:0 7px;height:26px;display:inline-flex;align-items:center;font-size:10px;font-weight:900;color:#fde047;white-space:nowrap;}",
      ".mg-inp{flex:1;min-width:0;height:26px;border-radius:7px;border:1.5px solid #facc15;background:#0f172a;color:#fef08a;font-size:11px;font-weight:800;padding:0 6px;}",
      ".mg-btn{height:26px;padding:0 10px;border-radius:7px;border:none;background:#facc15;color:#0f172a;font-size:10.5px;font-weight:900;cursor:pointer;white-space:nowrap;}",
      "#mgBanner{position:fixed;top:52px;right:12px;left:auto;transform:none;max-width:58vw;z-index:2147483647;background:linear-gradient(90deg,#7e22ce,#4c1d95);border:1.5px solid #fde047;color:#fff;padding:4px 10px;border-radius:999px;font-size:10px;font-weight:900;display:none;align-items:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;pointer-events:none;box-shadow:0 4px 12px rgba(0,0,0,0.5);}"
    ].join("");
    document.head.appendChild(st);

    var oldScr = document.getElementById("mgScreen");
    if (oldScr) oldScr.remove();
    var oldBanner = document.getElementById("mgBanner");
    if (oldBanner) oldBanner.remove();

    function makeSpot(s) {
      return (
        '<button type="button" class="mg-spot" data-k="' +
        s.key +
        '" id="mgSp-' +
        s.key +
        '">' +
        '<span class="mg-spot-lbl">' +
        s.label +
        "</span>" +
        '<span class="mg-spot-odds">' +
        s.oddsText +
        "</span>" +
        '<span class="mg-spot-tags" id="mgTg-' +
        s.key +
        '"></span>' +
        "</button>"
      );
    }

    var wrap = document.createElement("div");
    wrap.id = "mgScreen";
    wrap.innerHTML =
      '<img id="mgBg" src="' +
      BG_IMAGE +
      '" alt="bg" onerror="this.style.display=\'none\';">' +
      '<div class="mg-top">' +
      '  <div class="mg-left">' +
      '    <div class="mg-match" id="mgMatch">#979</div>' +
      '    <button type="button" id="mgBackBtn">‹ နောက်သို့</button>' +
      "  </div>" +
      '  <div class="mg-center">' +
      '    <div class="mg-title">MiniShan</div>' +
      '    <div class="mg-clock" id="mgClock">10</div>' +
      "  </div>" +
      '  <div id="mgFiveNotice">5s</div>' +
      "</div>" +
      '<div class="mg-board">' +
      '  <div class="mg-cards" id="mgCards"></div>' +
      '  <div class="mg-row-2">' +
      spots
        .filter(function (s) {
          return s.area === "top";
        })
        .map(makeSpot)
        .join("") +
      "</div>" +
      '  <div class="mg-row-5">' +
      spots
        .filter(function (s) {
          return s.area === "mid";
        })
        .map(makeSpot)
        .join("") +
      "</div>" +
      '  <div class="mg-row-2">' +
      spots
        .filter(function (s) {
          return s.area === "bottom";
        })
        .map(makeSpot)
        .join("") +
      "</div>" +
      "</div>" +
      '<div class="mg-controls">' +
      '  <div class="mg-ctrl-top">' +
      '    <div class="mg-bal" id="mgBal">K' +
      fmtMoney(getBal()) +
      "</div>" +
      '    <div class="mg-chips">' +
      '      <button type="button" class="mg-chip sel" data-v="200">200</button>' +
      '      <button type="button" class="mg-chip" data-v="1000">1K</button>' +
      '      <button type="button" class="mg-chip" data-v="2000">2K</button>' +
      '      <button type="button" class="mg-chip" data-v="3000">3K</button>' +
      '      <button type="button" class="mg-chip" data-v="4000">4K</button>' +
      "    </div>" +
      "  </div>" +
      '  <div class="mg-custom">' +
      '    <div class="mg-stake-info" id="mgStakeInfo">ထိုးမယ်: K200</div>' +
      '    <input type="number" id="mgInp" class="mg-inp" min="200" max="1000000" placeholder="200 - 1,000,000">' +
      '    <button type="button" id="mgBtn" class="mg-btn">ထည့်</button>' +
      "  </div>" +
      "</div>";

    document.body.appendChild(wrap);

    var bannerEl = document.createElement("div");
    bannerEl.id = "mgBanner";
    document.body.appendChild(bannerEl);

    var backBtn = document.getElementById("mgBackBtn");
    if (backBtn) {
      var onBack = function (e) {
        e.preventDefault();
        e.stopPropagation();
        if (typeof e.stopImmediatePropagation === "function") e.stopImmediatePropagation();
        closeMiniGame();
      };
      backBtn.addEventListener("pointerdown", onBack, true);
      backBtn.addEventListener("touchstart", onBack, { capture: true, passive: false });
      backBtn.addEventListener("click", onBack, true);
    }

    function applyCustom() {
      var inp = document.getElementById("mgInp");
      if (!inp) return;
      var v = Number(inp.value);
      if (!v || isNaN(v)) {
        showBanner("200 မှ 1000000 အတွင်း ရေးပါ");
        return;
      }
      if (v < 200 || v > 1000000) {
        showBanner("200 - 1000000 ထိပဲ ရမယ်");
        inp.value = Math.min(1000000, Math.max(200, Math.round(v)));
        return;
      }
      state.customAmount = Math.round(v);
      syncChipUI();
      showBanner("ထိုးကြေး: " + fmtMoney(state.customAmount));
    }

    document.getElementById("mgBtn").addEventListener("click", function (e) {
      e.preventDefault();
      e.stopPropagation();
      applyCustom();
    });
    document.getElementById("mgInp").addEventListener("keydown", function (e) {
      if (e.key === "Enter") applyCustom();
    });

    function handleScreenTrigger(e) {
      if (!state.isOpen || !e.target || !e.target.closest) return;

      if (e.target.closest("#mgBackBtn")) {
        e.preventDefault();
        e.stopPropagation();
        if (typeof e.stopImmediatePropagation === "function") e.stopImmediatePropagation();
        closeMiniGame();
        return;
      }

      var chip = e.target.closest(".mg-chip");
      if (chip) {
        e.preventDefault();
        e.stopPropagation();
        if (typeof e.stopImmediatePropagation === "function") e.stopImmediatePropagation();
        selectChip(chip.getAttribute("data-v"));
        return;
      }

      var sp = e.target.closest(".mg-spot");
      if (sp) {
        e.preventDefault();
        e.stopPropagation();
        if (typeof e.stopImmediatePropagation === "function") e.stopImmediatePropagation();
        placeBet(sp.getAttribute("data-k"));
      }
    }

    wrap.addEventListener("pointerdown", handleScreenTrigger, true);
    wrap.addEventListener("click", handleScreenTrigger, true);
    syncChipUI();
  }

  function openMiniGame() {
    var now = Date.now();
    if (now - lastCloseTs < 1200) return;
    if (now - lastOpenTs < 250) return;
    lastOpenTs = now;

    unlockAudio();
    clearTimers();
    state.isOpen = true;
    state.sessionBal = readInitialBal();
    tryLockLandscape();
    buildUI();
    startRound();
  }

  function getMiniShanCard(target) {
    if (!target || !target.closest) return null;
    var slotCard = target.closest('.yd245-10slot-card[data-game="minishan"], .game-card-item-v2');
    if (slotCard && /minishan|မီနီရှမ်း/i.test((slotCard.getAttribute("data-game") || "") + " " + (slotCard.textContent || ""))) {
      return slotCard;
    }
    var el = target;
    for (var depth = 0; depth < 6 && el && el !== document.body; depth++) {
      var txt = (el.textContent || "").trim();
      if (/မီနီရှမ်း|minishan/i.test(txt) && txt.length < 60 && el.offsetWidth > 50 && el.offsetHeight > 50) {
        return el;
      }
      el = el.parentElement;
    }
    return null;
  }

  document.addEventListener(
    "click",
    function (e) {
      if (Date.now() - lastCloseTs < 1200) return;
      var t = e.target;
      if (!t || !t.closest) return;
      if (t.closest("#mgScreen") || t.closest("#mgBanner") || t.closest("#mgBackBtn")) return;
      if (getMiniShanCard(t)) {
        openMiniGame();
      }
    },
    true
  );

  window.MiniGame = window.MiniGame || {};
  window.MiniGame.open = openMiniGame;
  window.MiniGame.close = closeMiniGame;
  window.openMiniGame = openMiniGame;
  window.closeMiniGame = closeMiniGame;
})();
