(function () {
  const COLS = 4;
  const ROWS = 4;
  const BETS = [10, 20, 40, 80, 100, 200, 500, 1000, 2000, 5000, 10000, 25000, 50000, 100000];
  const IMG_DIRS = [
    "",
    "./",
    "/",
    "slot3.png/",
    "./slot3.png/",
    "/slot3.png/",
    "slot3/",
    "./slot3/",
    "/slot3/"
  ];
  const BIG_WIN_THRESHOLD = 500;
  const BIG_WIN_DURATION = 3000;
  const BAL_KEY = "yd245_wallet_balance_v1";

  const BALANCE_SELECTORS = [
    "#userBalance",
    "#walletBalance",
    "#mainBalance",
    "#yd245Balance",
    ".user-balance",
    ".wallet-balance",
    "[data-balance]"
  ];

  const STOP_DELAYS_MS = [3000, 4000, 5000, 6000];
  const BRAKE_MS = 750;

  const SYMBOL_FILES = {
    BUFFALO:  "bull.png",
    LION:     "lion.png",
    ELEPHANT: "elephant.png",
    ZEBRA:    "zebra.png",
    DEER:     "deer.png",
    A:        "a.png",
    K:        "k.png",
    Q:        "q.png",
    J:        "j.png",
    TEN:      "10.png",
    NINE:     "9.png"
  };

  const SYMBOLS = [
    { id: "BUFFALO",  label: "ကျွဲ",      mult: 18 },
    { id: "LION",     label: "ခြင်္သေ့",  mult: 10 },
    { id: "ELEPHANT", label: "ဆင်",       mult: 8 },
    { id: "ZEBRA",    label: "မြင်းကျား", mult: 6 },
    { id: "DEER",     label: "သမင်",      mult: 5 },
    { id: "A",        label: "A",        mult: 3 },
    { id: "K",        label: "K",        mult: 3 },
    { id: "Q",        label: "Q",        mult: 2 },
    { id: "J",        label: "J",        mult: 2 },
    { id: "TEN",      label: "10",       mult: 1.5 },
    { id: "NINE",     label: "9",        mult: 1 }
  ];

  let resolvedDir = IMG_DIRS[0];
  let betIdx = 3;
  let credit = 0;
  let lastWin = 0;
  let spinning = false;
  let autoSpin = false;
  let soundOn = true;
  let isEntering = false;
  let screenOpen = false;
  let userClosedScreen = false;
  let lastOpenTs = 0;
  let loadTimer = null;
  let autoTimer = null;
  let bigWinRaf = null;
  let bigWinHideTimer = null;
  let spinRafId = null;
  let spinTimeouts = [];
  let activeCols = Array.from({ length: COLS }, function () { return false; });
  let colQueues = Array.from({ length: COLS }, function () { return []; });
  let colStripOffsets = Array.from({ length: COLS }, function () { return 0; });
  let board = createRandomBoard();
  let audioCtx = null;
  let applyingBal = false;
  let lastBalWriteAt = 0;

  function getSymbolCandidates(symId) {
    const file = SYMBOL_FILES[symId];
    if (!file) return [];
    const baseName = file.replace(/\.[^.]+$/, "");
    const exts = [".png", ".PNG", ".webp", ".jpg", ".jpeg"];
    const list = [];
    const dirs = [resolvedDir].concat(IMG_DIRS.filter(function (d) { return d !== resolvedDir; }));
    for (let i = 0; i < dirs.length; i++) {
      for (let e = 0; e < exts.length; e++) {
        list.push(dirs[i] + baseName + exts[e]);
      }
    }
    return list;
  }

  function preloadSymbolImages() {
    Object.keys(SYMBOL_FILES).forEach(function (symId) {
      const cands = getSymbolCandidates(symId);
      let idx = 0;
      const img = new Image();
      img.onload = function () {
        const matched = cands[idx] || "";
        for (let i = 0; i < IMG_DIRS.length; i++) {
          if (IMG_DIRS[i] === "" && matched.indexOf("/") === -1) {
            resolvedDir = "";
            break;
          }
          if (IMG_DIRS[i] !== "" && matched.indexOf(IMG_DIRS[i]) === 0) {
            resolvedDir = IMG_DIRS[i];
            break;
          }
        }
      };
      img.onerror = function () {
        idx++;
        if (idx < cands.length) img.src = cands[idx];
      };
      if (cands[0]) img.src = cands[0];
    });
  }

  function parseAmountText(raw) {
    if (raw == null) return NaN;
    const cleaned = String(raw).replace(/[^0-9.-]/g, "");
    const num = Number(cleaned);
    return Number.isFinite(num) ? Math.floor(num) : NaN;
  }

  function getUid() {
    try {
      const s = JSON.parse(localStorage.getItem("yd245_active_session_v1") || "null");
      if (s && (s.uid || s.userId || s.id)) {
        return String(s.uid || s.userId || s.id).replace(/\D/g, "") || "17651668";
      }
    } catch (e) {}
    if (window.currentUserId) return String(window.currentUserId).trim();
    return "17651668";
  }

  function getBalanceElements() {
    const found = [];
    for (let i = 0; i < BALANCE_SELECTORS.length; i++) {
      const nodes = document.querySelectorAll(BALANCE_SELECTORS[i]);
      for (let j = 0; j < nodes.length; j++) {
        const el = nodes[j];
        if (el.id === "bfCreditVal") continue;
        if (found.indexOf(el) === -1) found.push(el);
      }
    }
    return found;
  }

  function readScreenCredit() {
    const uid = getUid();
    try {
      const scoped = localStorage.getItem(BAL_KEY + "_" + uid);
      if (scoped !== null && scoped !== "") {
        const ns = parseAmountText(scoped);
        if (!Number.isNaN(ns)) return Math.max(0, ns);
      }
      const raw = localStorage.getItem(BAL_KEY);
      if (raw !== null && raw !== "") {
        const n = parseAmountText(raw);
        if (!Number.isNaN(n)) return Math.max(0, n);
      }
    } catch (e) {}

    const els = getBalanceElements();
    for (let i = 0; i < els.length; i++) {
      const val = parseAmountText(els[i].dataset.balance || els[i].textContent);
      if (!Number.isNaN(val)) return Math.max(0, val);
    }
    return 0;
  }

  function writeScreenCredit(nextVal) {
    const safeVal = Math.max(0, Math.floor(nextVal));
    const els = getBalanceElements();
    for (let i = 0; i < els.length; i++) {
      const el = els[i];
      const orig = el.textContent || "";
      el.dataset.balance = String(safeVal);
      if (/ks/i.test(orig)) {
        el.textContent = safeVal.toLocaleString("en-US") + " Ks";
      } else if (/ကျပ်/.test(orig)) {
        el.textContent = safeVal.toLocaleString("en-US") + " ကျပ်";
      } else {
        el.textContent = safeVal.toLocaleString("en-US");
      }
    }
    const bfCreditEl = document.getElementById("bfCreditVal");
    if (bfCreditEl) bfCreditEl.textContent = String(safeVal);
    return safeVal;
  }

  function syncCreditFromScreen() {
    credit = readScreenCredit();
    const bfCreditEl = document.getElementById("bfCreditVal");
    if (bfCreditEl) bfCreditEl.textContent = String(credit);
    return credit;
  }

  function setCredit(nextVal) {
    if (applyingBal) return credit;
    applyingBal = true;
    try {
      credit = writeScreenCredit(nextVal);
      lastBalWriteAt = Date.now();
      window.currentUserBalance = credit;
      window.currentUserUnit = credit;
      const uid = getUid();
      try {
        localStorage.setItem(BAL_KEY, String(credit));
        localStorage.setItem(BAL_KEY + "_" + uid, String(credit));
      } catch (e) {}
      window.dispatchEvent(new CustomEvent("balance:change", { detail: { balance: credit } }));
      window.dispatchEvent(new CustomEvent("yd245:balance-updated", {
        detail: { balance: credit, userId: uid, source: "buffalo" }
      }));
      return credit;
    } finally {
      setTimeout(function () { applyingBal = false; }, 100);
    }
  }

  window.addEventListener("yd245:balance-updated", function (ev) {
    if (applyingBal || spinning) return;
    if (Date.now() - lastBalWriteAt < 1500) return;
    const d = ev && ev.detail ? ev.detail : {};
    if (d.source === "buffalo") return;
    const n = parseAmountText(d.balance);
    if (!Number.isNaN(n)) {
      credit = Math.max(0, n);
      const bfCreditEl = document.getElementById("bfCreditVal");
      if (bfCreditEl) bfCreditEl.textContent = String(credit);
    }
  });

  function showFlexImportant(el) {
    if (!el) return;
    el.style.setProperty("display", "flex", "important");
    el.style.setProperty("visibility", "visible", "important");
    el.style.setProperty("opacity", "1", "important");
    el.style.setProperty("pointer-events", "auto", "important");
    el.style.setProperty("z-index", "2147483647", "important");
  }

  function showBlockImportant(el) {
    if (!el) return;
    el.style.setProperty("display", "block", "important");
    el.style.setProperty("visibility", "visible", "important");
    el.style.setProperty("opacity", "1", "important");
    el.style.setProperty("pointer-events", "auto", "important");
    el.style.setProperty("z-index", "2147483647", "important");
  }

  function hideImportant(el) {
    if (!el) return;
    el.style.setProperty("display", "none", "important");
    el.style.setProperty("pointer-events", "none", "important");
  }

  function getAudioContext() {
    if (!soundOn) return null;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    if (!audioCtx) audioCtx = new Ctx();
    if (audioCtx.state === "suspended") audioCtx.resume().catch(function () {});
    return audioCtx;
  }

  function playTone(freq, endFreq, durationSec, type, volume) {
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type || "triangle";
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq && endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + durationSec);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume || 0.08, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + durationSec + 0.01);
  }

  function playSpinTick(colIdx) {
    const baseFreq = 520 + (colIdx % COLS) * 35;
    playTone(baseFreq, baseFreq * 0.72, 0.035, "triangle", 0.045);
  }

  function playReelStop(colIdx) {
    const pitch = 240 + colIdx * 35;
    playTone(pitch, pitch * 0.55, 0.11, "sine", 0.11);
  }

  function playWinSound() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    for (let i = 0; i < notes.length; i++) {
      setTimeout(function () {
        playTone(notes[i], notes[i] * 1.02, 0.22, "triangle", 0.11);
      }, i * 85);
    }
  }

  function playBigWinSound() {
    const fanfare = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98];
    for (let i = 0; i < fanfare.length; i++) {
      setTimeout(function () {
        playTone(fanfare[i], fanfare[i] * 1.03, 0.34, "sawtooth", 0.085);
        playTone(fanfare[i] * 0.5, fanfare[i] * 0.5, 0.34, "triangle", 0.12);
      }, i * 110);
    }
  }

  function pickRandomSymbol() {
    return SYMBOLS[Math.floor(Math.random() * SYMBOLS.length)];
  }

  function createRandomCol() {
    return Array.from({ length: ROWS }, function () {
      return pickRandomSymbol();
    });
  }

  function createRandomBoard() {
    return Array.from({ length: COLS }, function () {
      return createRandomCol();
    });
  }

  function clearSpinTimers() {
    if (spinRafId) {
      cancelAnimationFrame(spinRafId);
      spinRafId = null;
    }
    for (let j = 0; j < spinTimeouts.length; j++) {
      clearTimeout(spinTimeouts[j]);
    }
    spinTimeouts = [];
  }

  function updateSpinButtonUI() {
    const spinBtn = document.getElementById("bfSpinBtn");
    if (!spinBtn) return;
    if (spinning) {
      spinBtn.innerHTML = '<span style="pointer-events:none;">ရပ်ရန်<div style="font-size:8px;opacity:0.85;pointer-events:none;">STOP</div></span>';
      spinBtn.style.background = "linear-gradient(180deg,#d9534f 0%,#8c1d18 100%)";
      spinBtn.style.borderColor = "#ff9994";
      spinBtn.style.color = "#ffffff";
    } else {
      spinBtn.innerHTML = '<span style="pointer-events:none;">လှည့်ပါ<div style="font-size:8px;opacity:0.85;pointer-events:none;">SPIN</div></span>';
      spinBtn.style.background = "linear-gradient(180deg,#6e5b48 0%,#3c3025 100%)";
      spinBtn.style.borderColor = "#a8772e";
      spinBtn.style.color = "#f3d299";
    }
  }

  function applyStageLayout() {
    const stage = document.getElementById("bfStageBox");
    if (!stage) return;

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const isPortrait = vh >= vw;

    if (isPortrait) {
      stage.style.position = "fixed";
      stage.style.top = "50%";
      stage.style.left = "50%";
      stage.style.width = vh + "px";
      stage.style.height = vw + "px";
      stage.style.transformOrigin = "center center";
      stage.style.transform = "translate(-50%, -50%) rotate(90deg)";
    } else {
      stage.style.position = "relative";
      stage.style.top = "auto";
      stage.style.left = "auto";
      stage.style.width = "100%";
      stage.style.height = "100%";
      stage.style.transformOrigin = "center center";
      stage.style.transform = "none";
    }
  }

  function showBigWinCounter(targetAmount) {
    const overlay = document.getElementById("bfBigWinOverlay");
    const numEl = document.getElementById("bfBigWinCount");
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

  function openRulesModal() {
    const el = document.getElementById("bfRulesModal");
    if (el) el.style.display = "flex";
  }

  function closeRulesModal() {
    const el = document.getElementById("bfRulesModal");
    if (el) el.style.display = "none";
  }

  function createSymbolCellEl(sym, isWin) {
    const cell = document.createElement("div");
    cell.style.cssText =
      "flex:1;min-height:0;width:100%;height:100%;display:flex;align-items:center;justify-content:center;" +
      "padding:0;margin:0;border:none;border-radius:0;box-sizing:border-box;overflow:hidden;" +
      "background:" + (isWin ? "#ffd84d" : "#f3ddb0") + ";";

    const cands = getSymbolCandidates(sym.id);
    if (cands.length > 0) {
      let cIdx = 0;
      const img = document.createElement("img");
      img.src = cands[0];
      img.alt = sym.label;
      img.style.cssText =
        "width:100%;height:100%;object-fit:contain;display:block;pointer-events:none;" +
        "transform:rotate(-90deg) scale(1.18);transform-origin:center center;";
      img.onerror = function () {
        cIdx++;
        if (cIdx < cands.length) {
          img.src = cands[cIdx];
          return;
        }
        img.remove();
        const span = document.createElement("span");
        span.textContent = sym.label;
        span.style.cssText =
          "font-size:14px;font-weight:900;color:#4a2208;transform:rotate(-90deg) scale(1.12);";
        cell.appendChild(span);
      };
      cell.appendChild(img);
    } else {
      const span = document.createElement("span");
      span.textContent = sym.label;
      span.style.cssText =
        "font-size:14px;font-weight:900;color:#4a2208;transform:rotate(-90deg) scale(1.12);";
      cell.appendChild(span);
    }
    return cell;
  }

  function renderColumn(c, winSet) {
    const colEl = document.getElementById("bfCol_" + c);
    if (!colEl) return;
    colEl.innerHTML = "";

    const colHeight = colEl.clientHeight || 240;
    const cellHeight = colHeight / ROWS;

    if (activeCols[c] && colQueues[c] && colQueues[c].length === ROWS + 1) {
      const q = colQueues[c];
      const offPx = colStripOffsets[c] || 0;
      const strip = document.createElement("div");
      strip.style.cssText =
        "position:relative;width:100%;height:100%;will-change:transform;" +
        "transform:translate3d(0," + offPx.toFixed(2) + "px,0);";

      for (let k = 0; k < q.length; k++) {
        const wrapper = document.createElement("div");
        wrapper.style.cssText =
          "position:absolute;left:0;right:0;top:" + ((k - 1) * cellHeight).toFixed(2) + "px;" +
          "height:" + cellHeight.toFixed(2) + "px;";
        wrapper.appendChild(createSymbolCellEl(q[k], false));
        strip.appendChild(wrapper);
      }

      colEl.appendChild(strip);
      return;
    }

    for (let r = 0; r < ROWS; r++) {
      const sym = board[c][r];
      const isWin = winSet.has(c + "-" + r);
      colEl.appendChild(createSymbolCellEl(sym, isWin));
    }
  }

  function renderBoardAndUI(winSet) {
    winSet = winSet || new Set();
    const boardEl = document.getElementById("bfReelGrid");
    const creditEl = document.getElementById("bfCreditVal");
    const betEl = document.getElementById("bfBetVal");
    const winEl = document.getElementById("bfWinVal");
    const betLabelEl = document.getElementById("bfBetLabel");
    if (!boardEl || !creditEl || !betEl || !winEl) return;

    if (boardEl.children.length !== COLS) {
      boardEl.innerHTML = "";
      for (let c = 0; c < COLS; c++) {
        const colEl = document.createElement("div");
        colEl.id = "bfCol_" + c;
        colEl.style.cssText =
          "position:relative;overflow:hidden;flex:1;min-width:0;height:100%;display:flex;flex-direction:column;gap:0;background:#ebd08b;" +
          (c < COLS - 1 ? "border-right:1px solid rgba(150,98,28,0.35);" : "");
        boardEl.appendChild(colEl);
      }
    }

    for (let c = 0; c < COLS; c++) {
      const colEl = document.getElementById("bfCol_" + c);
      if (colEl) {
        colEl.style.borderRight = c < COLS - 1 ? "1px solid rgba(150,98,28,0.35)" : "none";
      }
      renderColumn(c, winSet);
    }

    if (!spinning) credit = readScreenCredit();

    const curBet = BETS[betIdx];
    creditEl.textContent = String(credit);
    betEl.textContent = curBet + " Ks";
    winEl.textContent = lastWin + " Ks";
    if (betLabelEl) betLabelEl.textContent = String(curBet);
    updateSpinButtonUI();
  }

  function evaluateWays(bet) {
    let totalWin = 0;
    const winCells = new Set();

    for (let i = 0; i < SYMBOLS.length; i++) {
      const sym = SYMBOLS[i];
      const counts = [];
      for (let c = 0; c < COLS; c++) {
        let cnt = 0;
        for (let r = 0; r < ROWS; r++) {
          if (board[c][r].id === sym.id) cnt++;
        }
        if (cnt > 0) counts.push(cnt);
        else break;
      }
      if (counts.length >= 3) {
        const ways = counts.reduce(function (a, b) { return a * b; }, 1);
        totalWin += Math.round(ways * sym.mult * (bet / 20));
        for (let c = 0; c < counts.length; c++) {
          for (let r = 0; r < ROWS; r++) {
            if (board[c][r].id === sym.id) winCells.add(c + "-" + r);
          }
        }
      }
    }

    return { totalWin: totalWin, winCells: winCells };
  }

  function stopAuto() {
    autoSpin = false;
    if (autoTimer) {
      clearTimeout(autoTimer);
      autoTimer = null;
    }
    const autoBtn = document.getElementById("bfAutoBtn");
    if (autoBtn) autoBtn.textContent = "အမြန်ဆုံး လောင်းကြေး";
  }

  function toggleAuto() {
    if (autoSpin) {
      stopAuto();
      return;
    }
    autoSpin = true;
    const autoBtn = document.getElementById("bfAutoBtn");
    if (autoBtn) autoBtn.textContent = "AUTO ရပ်ရန်";
    spinSlot();
  }

  function stopSpinImmediately() {
    if (!spinning) return;
    stopAuto();
    clearSpinTimers();
    spinning = false;
    for (let c = 0; c < COLS; c++) {
      activeCols[c] = false;
      colStripOffsets[c] = 0;
    }
    playReelStop(COLS - 1);

    const bet = BETS[betIdx];
    const msgEl = document.getElementById("bfMsgText");
    const res = evaluateWays(bet);
    const latestCredit = syncCreditFromScreen();
    lastWin = res.totalWin;
    setCredit(latestCredit + res.totalWin);
    renderBoardAndUI(res.winCells);

    if (msgEl) {
      msgEl.textContent = res.totalWin > 0 ? ("အနိုင် +" + res.totalWin + " ကျပ်") : "ရပ်လိုက်ပါပြီ";
    }
    if (res.totalWin >= BIG_WIN_THRESHOLD) {
      playBigWinSound();
      showBigWinCounter(res.totalWin);
    } else if (res.totalWin > 0) {
      playWinSound();
    }
  }

  function easeOutQuad(u) {
    return 1 - (1 - u) * (1 - u);
  }

  function spinSlot() {
    if (spinning) {
      stopSpinImmediately();
      return;
    }
    const bet = BETS[betIdx];
    const msgEl = document.getElementById("bfMsgText");
    const currentCredit = syncCreditFromScreen();
    if (currentCredit < bet) {
      stopAuto();
      if (msgEl) msgEl.textContent = "လက်ကျန်ငွေ မလုံလောက်ပါ။";
      return;
    }

    getAudioContext();
    clearSpinTimers();
    spinning = true;
    setCredit(currentCredit - bet);
    lastWin = 0;

    const finalBoard = createRandomBoard();
    const finalFeed = Array.from({ length: COLS }, function (_, c) {
      return [finalBoard[c][3], finalBoard[c][2], finalBoard[c][1], finalBoard[c][0]];
    });
    const finalFeedIdx = Array.from({ length: COLS }, function () { return 0; });
    const colPhase = Array.from({ length: COLS }, function () { return 0; });
    const stepTickCounter = Array.from({ length: COLS }, function () { return 0; });

    for (let c = 0; c < COLS; c++) {
      activeCols[c] = true;
      colStripOffsets[c] = 0;
      colQueues[c] = [
        pickRandomSymbol(),
        board[c][0] || pickRandomSymbol(),
        board[c][1] || pickRandomSymbol(),
        board[c][2] || pickRandomSymbol(),
        board[c][3] || pickRandomSymbol()
      ];
    }

    if (msgEl) msgEl.textContent = "အပေါ်ကနေ တစ်ဆင့်ချင်း ဆင်းနေပါတယ်...";
    renderBoardAndUI();

    function advanceOneStep(c, nextSym) {
      const q = colQueues[c];
      colQueues[c] = [nextSym, q[0], q[1], q[2], q[3]];
      board[c] = [colQueues[c][1], colQueues[c][2], colQueues[c][3], colQueues[c][4]];
      stepTickCounter[c]++;
      if ((c === 0 || c === 2) && stepTickCounter[c] % 2 === 0) {
        playSpinTick(c);
      }
    }

    let lastFrameTime = performance.now();
    const spinStartTime = performance.now();
    let finished = false;

    function tick(now) {
      if (finished) return;
      const dt = Math.min(50, Math.max(0, now - lastFrameTime));
      lastFrameTime = now;
      const elapsed = now - spinStartTime;

      let allStopped = true;

      for (let c = 0; c < COLS; c++) {
        if (colPhase[c] === 2) continue;
        allStopped = false;

        const colEl = document.getElementById("bfCol_" + c);
        const cellPitchPx = ((colEl && colEl.clientHeight) ? colEl.clientHeight : 240) / ROWS;
        const stopAt = STOP_DELAYS_MS[c] !== undefined ? STOP_DELAYS_MS[c] : 4000;
        const brakeStartAt = stopAt - BRAKE_MS;

        if (elapsed >= stopAt) {
          colPhase[c] = 2;
          activeCols[c] = false;
          colStripOffsets[c] = 0;
          board[c] = finalBoard[c].slice();
          playReelStop(c);
          renderColumn(c, new Set());
          continue;
        }

        if (elapsed >= brakeStartAt && colPhase[c] === 0) {
          colPhase[c] = 1;
          finalFeedIdx[c] = 0;
        }

        if (colPhase[c] === 0) {
          const speedPxPerMs = cellPitchPx / 135;
          colStripOffsets[c] += speedPxPerMs * dt;
          while (colStripOffsets[c] >= cellPitchPx) {
            colStripOffsets[c] -= cellPitchPx;
            advanceOneStep(c, pickRandomSymbol());
          }
        } else if (colPhase[c] === 1) {
          const remMs = Math.max(16, stopAt - elapsed);
          const stepsLeft = Math.max(1, ROWS - finalFeedIdx[c]);
          const prog = Math.min(1, Math.max(0, (elapsed - brakeStartAt) / BRAKE_MS));
          const speedFactor = 1 - 0.78 * easeOutQuad(prog);
          const basePxPerMs = (stepsLeft * cellPitchPx) / remMs;
          colStripOffsets[c] += basePxPerMs * speedFactor * dt;

          while (colStripOffsets[c] >= cellPitchPx && finalFeedIdx[c] < ROWS) {
            colStripOffsets[c] -= cellPitchPx;
            const symToFeed = finalFeed[c][finalFeedIdx[c]];
            finalFeedIdx[c]++;
            advanceOneStep(c, symToFeed);
          }

          if (finalFeedIdx[c] >= ROWS && colStripOffsets[c] >= 0) {
            colStripOffsets[c] = 0;
            board[c] = finalBoard[c].slice();
          }
        }

        renderColumn(c, new Set());
      }

      if (allStopped) {
        finished = true;
        spinRafId = null;
        board = finalBoard;
        spinning = false;

        const res = evaluateWays(bet);
        const latestCredit = syncCreditFromScreen();
        lastWin = res.totalWin;
        setCredit(latestCredit + res.totalWin);
        renderBoardAndUI(res.winCells);

        if (msgEl) {
          msgEl.textContent = res.totalWin > 0 ? ("အနိုင် +" + res.totalWin + " ကျပ်") : "ထပ်လှည့်ကြည့်ပါ";
        }
        if (res.totalWin >= BIG_WIN_THRESHOLD) {
          playBigWinSound();
          showBigWinCounter(res.totalWin);
        } else if (res.totalWin > 0) {
          playWinSound();
        }

        if (autoSpin) {
          autoTimer = setTimeout(spinSlot, res.totalWin > 0 ? 1200 : 400);
        }
        return;
      }

      spinRafId = requestAnimationFrame(tick);
    }

    spinRafId = requestAnimationFrame(tick);
  }

  function ensureGameModal() {
    if (!document.getElementById("bfLoadingOverlay")) {
      const ld = document.createElement("div");
      ld.id = "bfLoadingOverlay";
      ld.style.cssText =
        "position:fixed;inset:0;z-index:2147483647;display:none;flex-direction:column;" +
        "align-items:center;justify-content:center;background:radial-gradient(circle at top,#4d1b12,#120704 78%);" +
        "color:#fff;font-family:sans-serif;";
      ld.innerHTML =
        '<div style="font-size:22px;font-weight:900;color:#ffe66d;margin-bottom:8px;">ကျွဲဂိမ်း (BUFFALO)</div>' +
        '<div style="font-size:13px;color:#f7dfb0;margin-bottom:18px;">ဂိမ်းမျက်နှာပြင် ဖွင့်နေပါသည်...</div>' +
        '<div style="width:76%;max-width:300px;height:12px;background:rgba(255,255,255,0.14);border-radius:999px;overflow:hidden;border:1px solid #e6b84c;">' +
        '  <div id="bfLoadFill" style="height:100%;width:1%;background:linear-gradient(90deg,#f5b942,#ffe66d);transition:width 0.04s linear;"></div>' +
        '</div>' +
        '<div id="bfLoadPct" style="margin-top:10px;font-size:18px;font-weight:900;color:#ffe66d;">1%</div>';
      document.body.appendChild(ld);
    }

    if (document.getElementById("yd245BuffaloModal")) return;

    if (!document.getElementById("bfGoldGlowStyle")) {
      const style = document.createElement("style");
      style.id = "bfGoldGlowStyle";
      style.textContent =
        "@keyframes bfGoldPulse {" +
        "  0%, 100% { box-shadow: 0 0 22px rgba(255, 224, 102, 0.6), 0 0 48px rgba(212, 155, 39, 0.4); transform: scale(1); }" +
        "  50% { box-shadow: 0 0 36px rgba(255, 240, 166, 0.95), 0 0 68px rgba(245, 194, 66, 0.6); transform: scale(1.03); }" +
        "}";
      document.head.appendChild(style);
    }

    const modal = document.createElement("div");
    modal.id = "yd245BuffaloModal";
    modal.style.cssText =
      "display:none;position:fixed;inset:0;z-index:2147483647;background:#1b0b07;font-family:sans-serif;overflow:hidden;";

    const cornerGoldStyle =
      "position:absolute;width:18px;height:18px;z-index:6;pointer-events:none;border-color:#ffe680;";

    const payoutRowsHtml = SYMBOLS.map(function (s) {
      return (
        '<div style="display:flex;align-items:center;justify-content:space-between;' +
        'background:rgba(255,221,153,0.08);border:1px solid rgba(212,155,39,0.25);border-radius:6px;padding:4px 8px;font-size:10px;">' +
        '  <span style="color:#ffe680;font-weight:800;">' + s.label + '</span>' +
        '  <span style="color:#ffffff;font-weight:700;">x' + s.mult + ' ဆ</span>' +
        '</div>'
      );
    }).join("");

    modal.innerHTML =
      '<div id="bfRulesModal" style="display:none;position:fixed;inset:0;z-index:2147483647;' +
      'background:rgba(0,0,0,0.78);align-items:center;justify-content:center;padding:12px;box-sizing:border-box;">' +
        '<div style="width:100%;max-width:460px;max-height:88%;overflow-y:auto;background:linear-gradient(180deg,#3a150b 0%,#1c0904 100%);' +
        'border:2px solid #e6b84c;border-radius:14px;padding:12px 14px;color:#fff;box-sizing:border-box;">' +
          '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;">' +
            '<div style="font-size:13px;font-weight:900;color:#ffe680;">ဂိမ်းစည်းမျဉ်းနှင့် အနိုင်ပေးပုံ</div>' +
            '<button id="bfCloseRulesBtn" type="button" style="width:26px;height:26px;border-radius:6px;border:1px solid #f4c46b;' +
            'background:#b86b14;color:#2b1103;font-weight:900;font-size:12px;">✕</button>' +
          '</div>' +
          '<div style="font-size:10px;line-height:1.5;color:#f7dfb0;margin-bottom:10px;">' +
            '<div> တစ်တန်းလျှင် <b>4 ပုံ</b> ပါဝင်သော <b>4 တန်း (16 ကွက်)</b> အတန်းလိုက် လှည့်ကစားနိုင်ပါသည်။</div>' +
            '<div> ပထမတန်းမှစ၍ <b>ဘယ်မှညာ ၃ တန်းဆက်တိုက်</b> ပုံတူကျလျှင် အနိုင်ရပါသည်။</div>' +
            '<div> အနိုင်ရငွေ = <b>Ways × ပုံအဆ × (လောင်းကြေး ÷ 20)</b> ဖြင့် တွက်ချက်ပါသည်။</div>' +
            '<div> လောင်းကြေးကို <b>10</b> မှ <b>100,000</b> ကျပ်အထိ ချိန်ညှိကစားနိုင်ပါသည်။</div>' +
          '</div>' +
          '<div style="font-size:11px;font-weight:800;color:#ffd452;margin-bottom:6px;">ပုံအလိုက် အဆ (Multiplier) ဇယား</div>' +
          '<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px;">' + payoutRowsHtml + '</div>' +
        '</div>' +
      '</div>' +

      '<div id="bfBigWinOverlay" style="display:none;position:fixed;inset:0;z-index:2147483647;' +
      'background:rgba(0,0,0,0.62);align-items:center;justify-content:center;padding:20px;box-sizing:border-box;">' +
        '<div style="width:100%;max-width:300px;padding:20px 16px;border-radius:16px;' +
        'border:2px solid #ffe680;background:radial-gradient(circle at top,#4a3109 0%,#1b1204 75%);' +
        'text-align:center;animation:bfGoldPulse 0.9s ease-in-out infinite;">' +
          '<div style="font-size:12px;font-weight:800;letter-spacing:1px;color:#ffd452;margin-bottom:4px;">BIG WIN</div>' +
          '<div id="bfBigWinCount" style="font-size:34px;font-weight:900;color:#fff0a6;' +
          'text-shadow:0 0 18px rgba(255,224,102,0.85);line-height:1.15;">0</div>' +
          '<div style="font-size:14px;font-weight:900;color:#ffd452;margin-top:4px;">ကျပ်</div>' +
        '</div>' +
      '</div>' +

      '<div id="bfStageBox" style="position:relative;width:100%;height:100%;display:flex;flex-direction:column;justify-content:space-between;' +
      'padding:4px 8px;box-sizing:border-box;background:linear-gradient(180deg,#4d1b12 0%,#250b07 100%);color:#fff;overflow:hidden;">' +

        '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;' +
        'background:linear-gradient(90deg,#3d0e09 0%,#7a1c12 50%,#3d0e09 100%);' +
        'border:2px solid #c8892b;border-radius:10px;padding:4px 10px;box-sizing:border-box;flex-shrink:0;">' +
          '<button id="bfCloseBtn" type="button" style="width:32px;height:32px;border-radius:8px;border:1px solid #f4c46b;' +
          'background:linear-gradient(180deg,#f5b942 0%,#b86b14 100%);color:#2b1103;font-weight:900;font-size:15px;flex-shrink:0;">&lt;</button>' +

          '<div style="display:flex;align-items:center;justify-content:space-around;flex:1;gap:8px;">' +
            '<div style="text-align:center;line-height:1.15;">' +
              '<div style="font-size:9px;font-weight:800;color:#f5c879;">CREDIT</div>' +
              '<div id="bfCreditVal" style="font-size:13px;font-weight:900;color:#ffe66d;">0</div>' +
            '</div>' +
            '<div style="text-align:center;line-height:1.15;">' +
              '<div style="font-size:9px;font-weight:800;color:#f5c879;">BET</div>' +
              '<div id="bfBetVal" style="font-size:13px;font-weight:900;color:#ffffff;">80 Ks</div>' +
            '</div>' +
            '<div style="text-align:center;line-height:1.15;">' +
              '<div style="font-size:9px;font-weight:800;color:#f5c879;">WIN</div>' +
              '<div id="bfWinVal" style="font-size:13px;font-weight:900;color:#ffffff;">0 Ks</div>' +
            '</div>' +
          '</div>' +

          '<div style="display:flex;align-items:center;gap:5px;flex-shrink:0;">' +
            '<button id="bfSoundBtn" type="button" style="width:28px;height:28px;border-radius:7px;border:1px solid #b57c28;background:#3a140d;color:#ffd166;font-size:12px;">🔊</button>' +
            '<button id="bfInfoBtn" type="button" style="width:28px;height:28px;border-radius:7px;border:1px solid #b57c28;background:#3a140d;color:#ffd166;font-size:12px;font-weight:900;">i</button>' +
          '</div>' +
        '</div>' +

        '<div style="flex:1;min-height:0;display:flex;align-items:center;justify-content:center;padding:2px 0;box-sizing:border-box;overflow:hidden;">' +
          '<div style="position:relative;width:82%;height:92%;padding:0;border-radius:10px;' +
          'border:3px solid #d49435;background:#ebd08b;' +
          'box-sizing:border-box;display:flex;align-items:stretch;overflow:hidden;">' +

            '<div style="' + cornerGoldStyle + 'top:0;left:0;border-top:3px solid #ffe680;border-left:3px solid #ffe680;border-top-left-radius:8px;box-shadow:0 0 8px rgba(255,224,102,0.75);"></div>' +
            '<div style="' + cornerGoldStyle + 'top:0;right:0;border-top:3px solid #ffe680;border-right:3px solid #ffe680;border-top-right-radius:8px;box-shadow:0 0 8px rgba(255,224,102,0.75);"></div>' +
            '<div style="' + cornerGoldStyle + 'bottom:0;left:0;border-bottom:3px solid #ffe680;border-left:3px solid #ffe680;border-bottom-left-radius:8px;box-shadow:0 0 8px rgba(255,224,102,0.75);"></div>' +
            '<div style="' + cornerGoldStyle + 'bottom:0;right:0;border-bottom:3px solid #ffe680;border-right:3px solid #ffe680;border-bottom-right-radius:8px;box-shadow:0 0 8px rgba(255,224,102,0.75);"></div>' +

            '<div id="bfReelGrid" style="position:relative;z-index:2;width:100%;height:100%;display:flex;gap:0;border-radius:7px;overflow:hidden;' +
            'background:#ebd08b;box-sizing:border-box;"></div>' +
          '</div>' +
        '</div>' +

        '<div style="display:flex;align-items:center;justify-content:space-between;gap:6px;' +
        'background:linear-gradient(180deg,#2c1209 0%,#160804 100%);border:1px solid #7d4d1b;' +
        'border-radius:10px;padding:4px 8px;box-sizing:border-box;flex-shrink:0;">' +

          '<div style="display:flex;align-items:center;gap:5px;flex-shrink:0;">' +
            '<button id="bfMinusBtn" type="button" style="width:30px;height:34px;border-radius:8px;border:1px solid #9d6822;' +
            'background:linear-gradient(180deg,#593416 0%,#2d1808 100%);color:#ffd166;font-size:17px;font-weight:900;">-</button>' +

            '<div style="text-align:center;line-height:1.1;padding:0 2px;flex-shrink:0;">' +
              '<div style="font-size:8px;color:#d6a962;">လောင်းကြေး</div>' +
              '<div id="bfBetLabel" style="font-size:12px;font-weight:900;color:#ffffff;">80</div>' +
              '<div style="font-size:8px;color:#d6a962;">ကျပ်</div>' +
            '</div>' +

            '<button id="bfPlusBtn" type="button" style="width:30px;height:34px;border-radius:8px;border:1px solid #f5c469;' +
            'background:linear-gradient(180deg,#f5b942 0%,#b86b14 100%);color:#2b1103;font-size:17px;font-weight:900;">+</button>' +

            '<button id="bf1cBtn" type="button" style="height:34px;padding:0 8px;border-radius:8px;border:1px solid #74e08a;' +
            'background:linear-gradient(180deg,#43b85b 0%,#1e6f31 100%);color:#ffffff;font-size:11px;font-weight:900;flex-shrink:0;">1C</button>' +
          '</div>' +

          '<div style="flex:1;min-width:72px;height:34px;border-radius:8px;border:1px solid #8a5a22;' +
          'background:#120704;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:0 6px;overflow:hidden;">' +
            '<div id="bfMsgText" style="font-size:10px;font-weight:800;color:#ffe66d;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%;">SPIN နှိပ်ပါ</div>' +
            '<div style="font-size:8px;color:#b88a48;white-space:nowrap;">BUFFALO × 16 CELLS (4×4)</div>' +
          '</div>' +

          '<div style="display:flex;align-items:center;gap:5px;flex-shrink:0;">' +
            '<button id="bfAutoBtn" type="button" style="height:34px;padding:0 8px;border-radius:8px;border:1px solid #e6b253;' +
            'background:linear-gradient(180deg,#e7b14b 0%,#9e6314 100%);color:#2a1103;font-size:9px;font-weight:900;line-height:1.1;max-width:68px;">အမြန်ဆုံး လောင်းကြေး</button>' +

            '<button id="bfSpinBtn" type="button" style="height:34px;padding:0 14px;border-radius:8px;border:1px solid #a8772e;' +
            'background:linear-gradient(180deg,#6e5b48 0%,#3c3025 100%);color:#f3d299;font-size:11px;font-weight:900;line-height:1.1;flex-shrink:0;position:relative;z-index:20;touch-action:manipulation;"><span style="pointer-events:none;">လှည့်ပါ<div style="font-size:8px;opacity:0.85;pointer-events:none;">SPIN</div></span></button>' +
          '</div>' +
        '</div>' +
      '</div>';

    document.body.appendChild(modal);

    window.addEventListener("resize", function () {
      if (screenOpen && !userClosedScreen && modal.style.display === "block") {
        applyStageLayout();
      }
    });

    document.getElementById("bfCloseBtn").addEventListener("click", function (e) {
      e.preventDefault();
      e.stopPropagation();
      closeBuffaloGame();
    });
    document.getElementById("bfSoundBtn").addEventListener("click", function () {
      soundOn = !soundOn;
      this.textContent = soundOn ? "🔊" : "🔇";
    });
    document.getElementById("bfInfoBtn").addEventListener("click", openRulesModal);
    document.getElementById("bfCloseRulesBtn").addEventListener("click", closeRulesModal);
    document.getElementById("bfMinusBtn").addEventListener("click", function () {
      if (spinning) return;
      betIdx = (betIdx - 1 + BETS.length) % BETS.length;
      renderBoardAndUI();
    });
    document.getElementById("bfPlusBtn").addEventListener("click", function () {
      if (spinning) return;
      betIdx = (betIdx + 1) % BETS.length;
      renderBoardAndUI();
    });
    document.getElementById("bf1cBtn").addEventListener("click", function () {
      if (spinning) return;
      const idx10 = BETS.indexOf(10);
      if (idx10 !== -1) betIdx = idx10;
      renderBoardAndUI();
    });
    document.getElementById("bfAutoBtn").addEventListener("click", toggleAuto);

    const spinBtn = document.getElementById("bfSpinBtn");
    let lastSpinTouchTs = 0;
    spinBtn.addEventListener("pointerdown", function (e) {
      e.preventDefault();
      e.stopPropagation();
      lastSpinTouchTs = Date.now();
      if (spinning) stopSpinImmediately();
      else spinSlot();
    });
    spinBtn.addEventListener("click", function (e) {
      e.preventDefault();
      e.stopPropagation();
      if (Date.now() - lastSpinTouchTs < 350) return;
      if (spinning) stopSpinImmediately();
      else spinSlot();
    });
  }

  function openBuffaloGameNow() {
    ensureGameModal();
    preloadSymbolImages();
    userClosedScreen = false;
    screenOpen = true;
    isEntering = false;
    hideImportant(document.getElementById("bfLoadingOverlay"));
    hideImportant(document.getElementById("csScreenOverlay"));
    hideImportant(document.getElementById("csLoadingOverlay"));

    syncCreditFromScreen();

    const modal = document.getElementById("yd245BuffaloModal");
    showBlockImportant(modal);
    applyStageLayout();
    renderBoardAndUI();
  }

  function start1To100ThenOpenBuffalo() {
    var now = Date.now();
    if (isEntering || (screenOpen && now - lastOpenTs < 600)) return;
    isEntering = true;
    userClosedScreen = false;
    lastOpenTs = now;

    if (loadTimer) {
      clearInterval(loadTimer);
      loadTimer = null;
    }

    ensureGameModal();
    preloadSymbolImages();
    var ld = document.getElementById("bfLoadingOverlay");
    var fill = document.getElementById("bfLoadFill");
    var pct = document.getElementById("bfLoadPct");
    var modal = document.getElementById("yd245BuffaloModal");

    hideImportant(modal);
    if (!ld) {
      openBuffaloGameNow();
      return;
    }

    var count = 1;
    if (fill) fill.style.width = "1%";
    if (pct) pct.textContent = "1%";
    showFlexImportant(ld);

    loadTimer = setInterval(function () {
      count += 5;
      if (count >= 100) count = 100;
      if (fill) fill.style.width = count + "%";
      if (pct) pct.textContent = count + "%";

      if (count >= 100) {
        clearInterval(loadTimer);
        loadTimer = null;
        setTimeout(function () {
          openBuffaloGameNow();
        }, 120);
      }
    }, 25);
  }

  function closeBuffaloGame() {
    userClosedScreen = true;
    screenOpen = false;
    isEntering = false;
    if (loadTimer) {
      clearInterval(loadTimer);
      loadTimer = null;
    }
    stopAuto();
    closeRulesModal();
    clearSpinTimers();
    spinning = false;
    activeCols = Array.from({ length: COLS }, function () { return false; });
    hideImportant(document.getElementById("bfLoadingOverlay"));
    hideImportant(document.getElementById("yd245BuffaloModal"));
  }

  window.openBuffaloGame = start1To100ThenOpenBuffalo;
  window.openBuffaloSlot = start1To100ThenOpenBuffalo;
  window.closeBuffaloGame = closeBuffaloGame;

  function findBuffaloCardTarget(target) {
    if (!target || !target.closest) return null;
    if (target.closest("#yd245BuffaloModal, #bfLoadingOverlay, #bfRulesModal, #bfBigWinOverlay")) return null;

    var selectors = [
      '#yd245SixGamesGrid [data-slot="3"]',
      '#yd245SixGamesGrid [data-slot-index="2"]',
      '[data-game="buffalo-slot"]',
      '[data-slot="3"]',
      '#yd245LobbySlotGrid .yd245-10slot-card:nth-child(3)'
    ];
    for (var s = 0; s < selectors.length; s++) {
      var match = target.closest(selectors[s]);
      if (match) return match;
    }

    var card = target.closest(".game-card-item-v2, .yd245-10slot-card, .slot-card, .game-card, button, a, [role='button'], div");
    for (var i = 0; i < 4 && card; i++) {
      var txt = (card.textContent || "").toLowerCase();
      var img = card.querySelector && card.querySelector("img");
      var src = (img && (img.getAttribute("src") || "")).toLowerCase();
      var attr = [
        card.getAttribute && card.getAttribute("data-game"),
        card.getAttribute && card.getAttribute("data-slot"),
        card.getAttribute && card.getAttribute("onclick"),
        card.className
      ].join(" ").toLowerCase();

      if (
        (txt.length > 0 && txt.length <= 60 && (txt.indexOf("buffalo") !== -1 || txt.indexOf("ကျွဲ") !== -1 || txt.indexOf("slot 3") !== -1)) ||
        src.indexOf("slot3") !== -1 ||
        src.indexOf("buffalo") !== -1 ||
        attr.indexOf("buffalo") !== -1 ||
        attr.indexOf("slot3") !== -1
      ) {
        return card;
      }
      card = card.parentElement;
    }
    return null;
  }

  function bindSlot3Click(el) {
    if (!el || el.dataset.bfSlot3Bound === "1") return;
    el.dataset.bfSlot3Bound = "1";
    el.style.cursor = "pointer";
    el.style.pointerEvents = "auto";
    el.removeAttribute("onclick");
  }

  if (!window.__BUFFALO_DIRECT_OPEN_BOUND__) {
    window.__BUFFALO_DIRECT_OPEN_BOUND__ = true;
    var lastRouteTs = 0;
    function onBuffaloOpen(ev) {
      var hit = findBuffaloCardTarget(ev.target);
      if (!hit) return;
      ev.preventDefault();
      ev.stopPropagation();
      if (typeof ev.stopImmediatePropagation === "function") ev.stopImmediatePropagation();
      var now = Date.now();
      if (now - lastRouteTs < 250) return;
      lastRouteTs = now;
      start1To100ThenOpenBuffalo();
    }
    document.addEventListener("pointerup", onBuffaloOpen, true);
    document.addEventListener("click", onBuffaloOpen, true);
  }

  function initCard3() {
    var selectors = [
      '#yd245SixGamesGrid [data-slot="3"]',
      '#yd245SixGamesGrid [data-slot-index="2"]',
      '[data-game="buffalo-slot"]',
      '[data-slot="3"]',
      '#yd245LobbySlotGrid .yd245-10slot-card:nth-child(3)'
    ];

    for (var s = 0; s < selectors.length; s++) {
      var nodes = document.querySelectorAll(selectors[s]);
      for (var n = 0; n < nodes.length; n++) {
        bindSlot3Click(nodes[n]);
      }
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initCard3);
  } else {
    initCard3();
  }
  setInterval(initCard3, 1200);
})();
