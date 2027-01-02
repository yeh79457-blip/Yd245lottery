(function () {
  var SCREEN_ID = "yd245MoneyPotScreen";
  var LOADING_ID = "yd245MoneyPotLoading";
  var TOP_IMG_KEY = "yd245_moneypot_top_img_v1";
  var SLOT8_CARD_LABEL = "Golden City";
  var EXTRA_CARD_IMG = "1to8slot/8.png";

  var TOP_IMG_CANDIDATES = [
    "glod.png/allgold.png",
    "allgold.png",
    "./glod.png/allgold.png",
    "./allgold.png",
    "glod.png/allglod.png",
    "allglod.png"
  ];

  var SYMBOL_IMG_BASES = [
    "glod.png/",
    "./glod.png/"
  ];

  var CELL_BG_CANDIDATES = [
    "glod.png/cl.png",
    "./glod.png/cl.png"
  ];

  var BET_VALUES = [100, 200, 300, 400, 500, 1000, 2000, 3000, 4000, 5000, 6000, 7000, 8000, 9000, 10000];

  var SYMBOLS = [
    { id: "15glod", icon: "👑", label: "15GLOD", file: "15glod.png", mult: 15 },
    { id: "10xglod", icon: "💎", label: "10XGLOD", file: "10xglod.png", mult: 10 },
    { id: "5xglod", icon: "🪙", label: "5XGLOD", file: "5xglod.png", mult: 5 },
    { id: "2xglod", icon: "🥇", label: "2XGLOD", file: "2xglod.png", mult: 2 },
    { id: "1xglod", icon: "✨", label: "1XGLOD", file: "1xglod.png", mult: 1 },
    { id: "1_dash_xglod", icon: "🧧", label: "1-XGLOD", file: "1-xglod.png", mult: 1 },
    { id: "noglod", icon: "⚪", label: "NOGLOD", file: "noglod.png", mult: 0 }
  ];

  var state = {
    betIdx: 0,
    spinning: false,
    autoSpin: false,
    turbo: false,
    lastWin: 0,
    displayWin: 0,
    grid: [],
    colSpinning: [false, false, false],
    colQueues: [[], [], []],
    colStripOffset: [0, 0, 0],
    tickerMsg: "Id ***742 သည် 1500 ရရှိခဲ့သည်။",
    tickerSeq: 1,
    winAnimTimer: null,
    autoSpinTimer: null,
    loadTimer: null,
    isLoading: false
  };

  function clearAllTimers() {
    if (state.winAnimTimer) {
      clearInterval(state.winAnimTimer);
      state.winAnimTimer = null;
    }
    if (state.autoSpinTimer) {
      clearTimeout(state.autoSpinTimer);
      state.autoSpinTimer = null;
    }
    if (state.loadTimer) {
      clearInterval(state.loadTimer);
      state.loadTimer = null;
    }
  }

  function getBal() {
    if (typeof window.currentUserUnit === "number" && isFinite(window.currentUserUnit)) {
      return Number(window.currentUserUnit);
    }
    var el = document.getElementById("userUnit");
    if (el) {
      var n = parseFloat(String(el.textContent || "").replace(/[^0-9.-]/g, ""));
      if (isFinite(n)) return n;
    }
    return 0;
  }

  function setBal(val) {
    var clean = Math.max(0, Number(Number(val || 0).toFixed(2)));
    window.currentUserUnit = clean;
    if (typeof window.saveUserUnit === "function") {
      try { window.saveUserUnit(clean); } catch (e) {}
    }
    if (typeof window.updateUnitDisplay === "function") {
      try { window.updateUnitDisplay(); } catch (e) {}
    }
    var el = document.getElementById("userUnit");
    if (el) {
      el.textContent = clean.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    }
    var topBal = document.getElementById("mpTopBalanceText");
    if (topBal) {
      topBal.textContent = clean.toFixed(2);
    }
  }

  function applyTurnoverDeduction(stake) {
    if (typeof window.consumeYd245BetTurnover === "function") {
      window.consumeYd245BetTurnover(stake);
    }
    if (typeof window.deductTurnoverAmount === "function") {
      window.deductTurnoverAmount(stake);
    }
    if (typeof window.yd245DeductTurnover === "function") {
      window.yd245DeductTurnover(stake);
    }
  }

  function nextUniqueTickerMsg() {
    if (state.tickerSeq === 1) {
      state.tickerSeq++;
      return "Id ***742 သည် 1500 ရရှိခဲ့သည်။";
    }
    var n = state.tickerSeq++;
    var lastThree = String((742 + n * 37) % 1000).padStart(3, "0");
    var rewards = [1500, 2500, 5000, 600, 1200, 3000, 900];
    var amt = rewards[(n * 13) % rewards.length];
    return "Id ***" + lastThree + " သည် " + amt + " ရရှိခဲ့သည်။";
  }

  function injectStyles() {
    var oldSt = document.getElementById("yd245MoneyPotStyle");
    if (oldSt) oldSt.remove();

    var st = document.createElement("style");
    st.id = "yd245MoneyPotStyle";
    st.textContent = [
      "#" + LOADING_ID + " {",
      "  position: fixed; inset: 0; z-index: 2147483647;",
      "  background: radial-gradient(circle at top, #7f1d1d 0%, #3b0707 60%, #140202 100%);",
      "  color: #fff; font-family: sans-serif; display: none; flex-direction: column;",
      "  align-items: center; justify-content: center; padding: 20px; box-sizing: border-box;",
      "}",
      ".mp-load-box {",
      "  width: 100%; max-width: 340px; background: rgba(24, 6, 6, 0.94);",
      "  border: 2px solid #f59e0b; border-radius: 18px; padding: 22px 18px; text-align: center;",
      "  box-shadow: 0 12px 30px rgba(0,0,0,0.75);",
      "}",
      ".mp-load-title { font-size: 20px; font-weight: 900; color: #fde047; margin-bottom: 6px; }",
      ".mp-load-sub { font-size: 12px; color: #fecaca; }",
      ".mp-load-pct { font-size: 32px; font-weight: 900; color: #4ade80; margin: 12px 0; }",
      ".mp-load-track {",
      "  width: 100%; height: 12px; background: #2b0a0a; border-radius: 999px;",
      "  overflow: hidden; border: 1px solid rgba(251, 191, 36, 0.55);",
      "}",
      ".mp-load-fill {",
      "  width: 1%; height: 100%;",
      "  background: linear-gradient(90deg, #f59e0b, #ef4444, #fde047);",
      "}",

      "#" + SCREEN_ID + " {",
      "  position: fixed; inset: 0; z-index: 2147483646;",
      "  background: linear-gradient(180deg, #991b1b 0%, #5c0f0f 45%, #2b0606 78%, #160202 100%);",
      "  color: #fff; font-family: sans-serif; display: none; flex-direction: column;",
      "  justify-content: space-between; overflow-y: auto; user-select: none;",
      "}",
      ".mp-topbar {",
      "  display: flex; align-items: center; justify-content: space-between;",
      "  padding: 8px 12px; gap: 8px;",
      "}",
      ".mp-back-btn {",
      "  width: 40px; height: 40px; border-radius: 50%;",
      "  background: radial-gradient(circle at 30% 30%, #ff9a3c, #d9480f);",
      "  border: 2px solid #ffe066; color: #fff; font-size: 19px; font-weight: 900;",
      "  display: flex; align-items: center; justify-content: center; cursor: pointer;",
      "  box-shadow: 0 4px 10px rgba(0,0,0,0.35);",
      "}",
      ".mp-back-wrap { display: flex; flex-direction: column; align-items: center; gap: 2px; }",
      ".mp-back-lbl { font-size: 10px; font-weight: 800; color: #fff; text-shadow: 0 1px 3px rgba(0,0,0,0.6); }",
      ".mp-top-bal-badge {",
      "  background: rgba(0, 0, 0, 0.55); border: 2px solid #fbbf24;",
      "  border-radius: 999px; padding: 5px 11px; font-size: 12px; font-weight: 900;",
      "  color: #fde047; white-space: nowrap; box-shadow: 0 3px 8px rgba(0,0,0,0.4);",
      "}",
      ".mp-top-slot {",
      "  margin: 0 auto 5px; width: 92%; max-width: 420px; height: 120px;",
      "  border: 2px solid rgba(255, 224, 102, 0.75); border-radius: 14px;",
      "  background: linear-gradient(135deg, rgba(127, 29, 29, 0.75), rgba(69, 10, 10, 0.85));",
      "  display: flex; align-items: center; justify-content: center; overflow: hidden;",
      "  position: relative;",
      "}",
      ".mp-top-slot img { width: 100%; height: 100%; object-fit: cover; display: block; }",
      ".mp-top-fallback {",
      "  width: 100%; height: 100%; display: flex; flex-direction: column;",
      "  align-items: center; justify-content: center; gap: 3px;",
      "  font-weight: 900; color: #fde047; text-shadow: 0 2px 6px rgba(0,0,0,0.75);",
      "}",
      ".mp-ticker-wrap {",
      "  margin: 0 10px 5px; height: 28px; border-radius: 12px;",
      "  background: linear-gradient(90deg, #7f1d1d, #b91c1c, #7f1d1d);",
      "  border: 2px solid #f59e0b; overflow: hidden; position: relative;",
      "  display: flex; align-items: center;",
      "}",
      ".mp-ticker-track {",
      "  position: absolute; left: 0; white-space: nowrap; font-size: 12px; font-weight: 900;",
      "  color: #fde047; text-shadow: 0 1px 3px rgba(0,0,0,0.75);",
      "  will-change: transform;",
      "}",
      "@keyframes mpLeftToRightRun {",
      "  0% { transform: translateX(-100%); }",
      "  100% { transform: translateX(100vw); }",
      "}",
      ".mp-ticker-track.running {",
      "  animation: mpLeftToRightRun 6.5s linear 1 forwards;",
      "}",
      ".mp-board-wrap {",
      "  margin: 0 10px; padding: 7px; border-radius: 14px;",
      "  background: linear-gradient(180deg, #991b1b, #5c0f0f);",
      "  border: 2px solid #f59e0b; box-shadow: 0 6px 18px rgba(0,0,0,0.5);",
      "  position: relative; transition: box-shadow 0.25s ease, border-color 0.25s ease;",
      "}",
      ".mp-board-wrap.big-gold-mode {",
      "  border-color: #fffbeb;",
      "  animation: mpBoardGoldPulse 0.45s ease-in-out infinite alternate;",
      "}",
      "@keyframes mpBoardGoldPulse {",
      "  0% { box-shadow: 0 0 18px #f59e0b, 0 0 32px rgba(253, 224, 71, 0.65); }",
      "  100% { box-shadow: 0 0 30px #fde047, 0 0 52px rgba(255, 251, 235, 0.95); }",
      "}",
      ".mp-grid-row-wrap { display: flex; align-items: center; gap: 6px; position: relative; }",
      ".mp-row-nums { display: flex; flex-direction: column; justify-content: space-around; height: 246px; z-index: 3; }",
      ".mp-row-num {",
      "  width: 18px; height: 18px; border-radius: 50%; background: rgba(0,0,0,0.55);",
      "  border: 1px solid rgba(255,255,255,0.55); font-size: 10px; font-weight: 800;",
      "  display: flex; align-items: center; justify-content: center; color: #fde68a;",
      "}",
      ".mp-cols {",
      "  flex: 1; display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; position: relative;",
      "}",
      ".mp-col-window {",
      "  height: 246px; overflow: hidden; position: relative; border-radius: 10px;",
      "}",
      ".mp-col-strip {",
      "  display: flex; flex-direction: column; gap: 6px; width: 100%;",
      "  transform: translate3d(0, 0, 0); will-change: transform;",
      "}",
      ".mp-mid-lines {",
      "  position: absolute; left: 24px; right: 0; top: 82px; height: 82px;",
      "  border-top: 5px solid #050505; border-bottom: 5px solid #050505;",
      "  pointer-events: none; z-index: 5; box-sizing: border-box;",
      "  box-shadow: 0 0 6px rgba(0,0,0,0.9); transition: border-color 0.25s ease, box-shadow 0.25s ease;",
      "}",
      ".mp-board-wrap.big-gold-mode .mp-mid-lines {",
      "  border-top-color: #fde047; border-bottom-color: #fde047;",
      "  box-shadow: 0 0 18px #fde047, inset 0 0 14px rgba(253, 224, 71, 0.75);",
      "}",
      ".mp-cell {",
      "  height: 78px; border-radius: 10px;",
      "  background: #d8a979;",
      "  border: 2px solid #d97706; display: flex; flex-direction: column;",
      "  align-items: center; justify-content: center; position: relative;",
      "  overflow: hidden; padding: 0; box-sizing: border-box;",
      "  box-shadow: inset 0 0 8px rgba(180,83,9,0.25);",
      "}",
      ".mp-cell-bg {",
      "  position: absolute; inset: 0; width: 100%; height: 100%;",
      "  object-fit: cover; display: block; z-index: 1; pointer-events: none;",
      "}",
      ".mp-cell.win-hit {",
      "  animation: mpMidGlow 0.55s ease-in-out infinite alternate;",
      "  box-shadow: 0 0 18px #fde047, inset 0 0 12px #fffbeb;",
      "  border-color: #ffffff; z-index: 4;",
      "}",
      ".mp-cell.big-5plus-hit {",
      "  animation: mpBigGoldFlash 0.35s ease-in-out infinite alternate;",
      "  box-shadow: 0 0 26px #fde047, 0 0 42px #f59e0b, inset 0 0 18px #ffffff;",
      "  border: 3px solid #fffbeb; z-index: 6;",
      "}",
      "@keyframes mpMidGlow {",
      "  0% { transform: scale(1); filter: brightness(1.1); }",
      "  100% { transform: scale(1.05); filter: brightness(1.45); }",
      "}",
      "@keyframes mpBigGoldFlash {",
      "  0% { transform: scale(1.02); filter: brightness(1.25) saturate(1.2); }",
      "  100% { transform: scale(1.09); filter: brightness(1.75) saturate(1.5); }",
      "}",
      ".mp-cell-inner {",
      "  position: relative; z-index: 2; width: 100%; height: 100%;",
      "  display: flex; align-items: center; justify-content: center;",
      "}",
      ".mp-cell-img {",
      "  width: 100%; height: 100%; object-fit: cover; display: block;",
      "}",
      ".mp-sym-icon { font-size: 30px; line-height: 1.1; }",
      ".mp-bottom {",
      "  background: linear-gradient(180deg, #4a0e0e, #1c0404);",
      "  border-top: 2px solid #f59e0b; padding: 6px 12px 12px;",
      "}",
      ".mp-win-line {",
      "  display: flex; align-items: center; justify-content: center; gap: 8px;",
      "  font-size: 14px; font-weight: 900; color: #fde047; margin-bottom: 5px;",
      "}",
      ".mp-win-line.counting #mpWinVal {",
      "  color: #fffbeb; font-size: 17px;",
      "  text-shadow: 0 0 14px #fde047, 0 0 24px #f59e0b;",
      "  transform: scale(1.12); transition: transform 0.12s ease;",
      "}",
      ".mp-ctrl-row {",
      "  display: flex; align-items: flex-end; justify-content: space-between; gap: 8px;",
      "}",
      ".mp-step-col {",
      "  display: flex; flex-direction: column; align-items: center; gap: 3px;",
      "}",
      ".mp-above-plus-bet {",
      "  font-size: 11px; font-weight: 900; color: #fde047;",
      "  background: rgba(0, 0, 0, 0.55); border: 1px solid rgba(251, 191, 36, 0.55);",
      "  border-radius: 999px; padding: 2px 8px; white-space: nowrap;",
      "}",
      ".mp-icon-btn {",
      "  width: 38px; height: 38px; border-radius: 50%; border: 2px solid #fbbf24;",
      "  background: #451a03; color: #fde047; font-size: 16px; font-weight: 900; cursor: pointer;",
      "}",
      ".mp-icon-btn.active { background: #ea580c; color: #fff; }",
      ".mp-spin-main {",
      "  width: 66px; height: 66px; border-radius: 50%;",
      "  background: radial-gradient(circle at 35% 30%, #fde047, #ea580c 70%, #7c2d12);",
      "  border: 3px solid #fff3bf; color: #450a0a; font-size: 14px; font-weight: 900;",
      "  cursor: pointer; box-shadow: 0 4px 16px rgba(245,158,11,0.65);",
      "}",
      ".mp-spin-main:disabled { opacity: 0.55; }",
      ".mp-bet-info {",
      "  display: flex; align-items: center; justify-content: space-between;",
      "  margin-top: 6px; font-size: 12px; font-weight: 800; color: #fef3c7;",
      "}",
      ".mp-bet-select {",
      "  background: #451a03; color: #fde047; border: 1px solid #f59e0b;",
      "  border-radius: 8px; padding: 3px 8px; font-weight: 900; font-size: 12px;",
      "}"
    ].join("\n");
    document.head.appendChild(st);
  }

  function pickSymbol() {
    var r = Math.random();
    if (r < 0.65) return SYMBOLS[6];
    var rem = (r - 0.65) / 0.35;
    if (rem < 0.08) return SYMBOLS[0];
    if (rem < 0.20) return SYMBOLS[1];
    if (rem < 0.40) return SYMBOLS[2];
    if (rem < 0.62) return SYMBOLS[3];
    if (rem < 0.84) return SYMBOLS[4];
    return SYMBOLS[5];
  }

  function genMidRowPattern() {
    return [pickSymbol(), pickSymbol(), pickSymbol()];
  }

  function genGrid() {
    var midRow = genMidRowPattern();
    return [
      pickSymbol(), pickSymbol(), pickSymbol(),
      midRow[0],    midRow[1],    midRow[2],
      pickSymbol(), pickSymbol(), pickSymbol()
    ];
  }

  function hasFivePlusInMidRow() {
    for (var idx = 3; idx <= 5; idx++) {
      var s = state.grid[idx];
      if (s && s.mult >= 5) return true;
    }
    return false;
  }

  function buildCellBgHtml() {
    return (
      '<img class="mp-cell-bg" src="' + CELL_BG_CANDIDATES[0] + '" alt="" ' +
      'data-try="1" data-alt="' + CELL_BG_CANDIDATES[1] + '" ' +
      'onerror="if(this.dataset.try===\'1\'){this.dataset.try=\'2\';this.src=this.dataset.alt;}' +
      'else{this.style.display=\'none\';}" />'
    );
  }

  function buildSymbolImgHtml(s) {
    var primary = SYMBOL_IMG_BASES[0] + s.file;
    var secondary = SYMBOL_IMG_BASES[1] + s.file;
    return (
      '<img class="mp-cell-img" src="' + primary + '" alt="' + s.label + '" ' +
      'data-try="1" data-alt="' + secondary + '" ' +
      'onerror="if(this.dataset.try===\'1\'){this.dataset.try=\'2\';this.src=this.dataset.alt;}' +
      'else{this.style.display=\'none\';if(this.nextElementSibling)this.nextElementSibling.style.display=\'block\';}" />' +
      '<div class="mp-sym-icon" style="display:none;">' + s.icon + "</div>"
    );
  }

  function buildSingleCellHtml(s, isWin, isBigFivePlus) {
    var cls = "mp-cell";
    if (isBigFivePlus) cls += " big-5plus-hit";
    else if (isWin) cls += " win-hit";
    return (
      '<div class="' + cls + '">' +
      buildCellBgHtml() +
      '<div class="mp-cell-inner">' +
      buildSymbolImgHtml(s) +
      "</div>" +
      "</div>"
    );
  }

  function renderGrid(winIndices) {
    var el = document.getElementById("mpGrid");
    var board = document.getElementById("mpBoardWrap");
    if (!el) return;
    var winSet = {};
    (winIndices || []).forEach(function (idx) { winSet[idx] = true; });

    var anySpinning = state.colSpinning[0] || state.colSpinning[1] || state.colSpinning[2];
    var bigGoldActive = !anySpinning && hasFivePlusInMidRow();
    if (board) {
      board.classList.toggle("big-gold-mode", bigGoldActive);
    }

    var cellPitchPx = 84;
    var html = "";

    for (var c = 0; c < 3; c++) {
      var isFalling = !!state.colSpinning[c];
      var colIdxs = [c, c + 3, c + 6];

      html += '<div class="mp-col-window">';
      if (isFalling && state.colQueues[c] && state.colQueues[c].length === 4) {
        var q = state.colQueues[c];
        var off = state.colStripOffset[c] || 0;
        html += '<div class="mp-col-strip" style="transform: translate3d(0, ' + off.toFixed(2) + 'px, 0);">';
        for (var k = 0; k < 4; k++) {
          var topPos = (k - 1) * cellPitchPx;
          html += '<div style="position:absolute;left:0;right:0;top:' + topPos + 'px;">';
          html += buildSingleCellHtml(q[k], false, false);
          html += "</div>";
        }
        html += "</div>";
      } else {
        var colSyms = [
          state.grid[c],
          state.grid[c + 3],
          state.grid[c + 6]
        ];
        html += '<div class="mp-col-strip">';
        for (var r = 0; r < 3; r++) {
          var cellIdx = colIdxs[r];
          var isMidWin = (cellIdx >= 3 && cellIdx <= 5) && !!winSet[cellIdx];
          var isBigFivePlus = isMidWin && colSyms[r] && colSyms[r].mult >= 5;
          html += buildSingleCellHtml(colSyms[r], isMidWin, isBigFivePlus);
        }
        html += "</div>";
      }
      html += "</div>";
    }
    el.innerHTML = html;
  }

  function calcMidRowPayout(bet) {
    var midIndices = [3, 4, 5];
    var totalMult = 0;
    var hits = [];

    midIndices.forEach(function (idx) {
      var sym = state.grid[idx];
      if (sym && sym.id !== "noglod" && sym.mult > 0) {
        totalMult += sym.mult;
        hits.push(idx);
      }
    });

    var win = totalMult > 0 ? bet * totalMult : 0;
    return { win: win, hits: hits };
  }

  function animateWinCounter(targetWin, isBigFivePlus) {
    if (state.winAnimTimer) {
      clearInterval(state.winAnimTimer);
      state.winAnimTimer = null;
    }

    var winEl = document.getElementById("mpWinVal");
    var winLine = document.getElementById("mpWinLine");
    state.lastWin = targetWin;

    if (!targetWin || targetWin <= 0) {
      state.displayWin = 0;
      if (winLine) winLine.classList.remove("counting");
      if (winEl) winEl.textContent = "0.00";
      return;
    }

    if (!isBigFivePlus) {
      state.displayWin = targetWin;
      if (winLine) winLine.classList.remove("counting");
      if (winEl) winEl.textContent = targetWin.toFixed(2);
      return;
    }

    if (winLine) winLine.classList.add("counting");
    var steps = 22;
    var curStep = 0;
    var startVal = 0;

    state.winAnimTimer = setInterval(function () {
      curStep++;
      var prog = Math.min(1, curStep / steps);
      var val = startVal + (targetWin - startVal) * prog;
      state.displayWin = val;
      if (winEl) {
        winEl.textContent = (curStep >= steps ? targetWin : val).toFixed(2);
      }
      if (curStep >= steps) {
        clearInterval(state.winAnimTimer);
        state.winAnimTimer = null;
        state.displayWin = targetWin;
        if (winLine) winLine.classList.remove("counting");
      }
    }, 45);
  }

  function renderTopImageSlot() {
    var slot = document.getElementById("mpTopSlot");
    if (!slot) return;
    var savedSrc = "";
    try { savedSrc = localStorage.getItem(TOP_IMG_KEY) || ""; } catch (e) {}

    var list = savedSrc ? [savedSrc].concat(TOP_IMG_CANDIDATES) : TOP_IMG_CANDIDATES.slice();
    var firstSrc = list[0];
    var restEncoded = encodeURIComponent(JSON.stringify(list.slice(1)));

    slot.innerHTML =
      '<img id="mpTopImgEl" src="' + firstSrc + '" alt="Golden City Top Banner" ' +
      'data-fallbacks="' + restEncoded + '" ' +
      'onerror="(function(img){' +
      'try{' +
      'var arr=JSON.parse(decodeURIComponent(img.dataset.fallbacks||\'[]\'));' +
      'if(arr.length>0){var nxt=arr.shift();img.dataset.fallbacks=encodeURIComponent(JSON.stringify(arr));img.src=nxt;return;}' +
      '}catch(e){}' +
      'img.style.display=\'none\';' +
      'var fb=img.nextElementSibling;if(fb)fb.style.display=\'flex\';' +
      '})(this)" />' +
      '<div class="mp-top-fallback" style="display:none;">' +
      '<div style="font-size:22px;">🏆 👑 🏆</div>' +
      '<div style="font-size:14px;">GOLDEN CITY</div>' +
      "</div>";
  }

  function startOnePassTicker() {
    var track = document.getElementById("mpTickerTrack");
    if (!track) return;
    track.classList.remove("running");
    track.textContent = state.tickerMsg;
    void track.offsetWidth;
    track.classList.add("running");

    track.onanimationend = function () {
      state.tickerMsg = nextUniqueTickerMsg();
      startOnePassTicker();
    };
  }

  function syncHUD() {
    var bet = BET_VALUES[state.betIdx] || 100;
    var sel = document.getElementById("mpBetSelect");
    if (sel && Number(sel.value) !== bet) sel.value = String(bet);

    var abovePlus = document.getElementById("mpAbovePlusBet");
    if (abovePlus) abovePlus.textContent = "လောင်းကြေး: " + bet;

    var winEl = document.getElementById("mpWinVal");
    if (winEl && !state.winAnimTimer && winEl.textContent !== "လက်ကျန်ငွေမလုံလောက်ပါ") {
      winEl.textContent = Number(state.lastWin || 0).toFixed(2);
    }

    var bal = getBal().toFixed(2);
    var topBalEl = document.getElementById("mpTopBalanceText");
    if (topBalEl) topBalEl.textContent = bal;

    var spinBtn = document.getElementById("mpSpinBtn");
    if (spinBtn) spinBtn.disabled = state.spinning;

    var autoBtn = document.getElementById("mpAutoBtn");
    if (autoBtn) autoBtn.classList.toggle("active", state.autoSpin);

    var turboBtn = document.getElementById("mpTurboBtn");
    if (turboBtn) turboBtn.classList.toggle("active", state.turbo);
  }

  function runSpin() {
    if (state.spinning) return;
    var bet = BET_VALUES[state.betIdx] || 100;
    var bal = getBal();
    if (bal < bet) {
      state.autoSpin = false;
      syncHUD();
      var w = document.getElementById("mpWinVal");
      if (w) w.textContent = "လက်ကျန်ငွေမလုံလောက်ပါ";
      return;
    }

    state.spinning = true;
    setBal(bal - bet);
    applyTurnoverDeduction(bet);

    var stopTimes = state.turbo ? [950, 1400, 1850] : [2000, 3000, 4000];
    var brakeMs = state.turbo ? 420 : 750;
    var cellPitchPx = 84;

    var finalGrid = genGrid();
    var finalCols = [
      [finalGrid[0], finalGrid[3], finalGrid[6]],
      [finalGrid[1], finalGrid[4], finalGrid[7]],
      [finalGrid[2], finalGrid[5], finalGrid[8]]
    ];

    var finalFeed = [
      [finalCols[0][2], finalCols[0][1], finalCols[0][0]],
      [finalCols[1][2], finalCols[1][1], finalCols[1][0]],
      [finalCols[2][2], finalCols[2][1], finalCols[2][0]]
    ];
    var finalFeedIdx = [0, 0, 0];

    state.colSpinning = [true, true, true];
    state.colStripOffset = [0, 0, 0];
    state.colQueues = [0, 1, 2].map(function (c) {
      return [
        pickSymbol(),
        state.grid[c] || pickSymbol(),
        state.grid[c + 3] || pickSymbol(),
        state.grid[c + 6] || pickSymbol()
      ];
    });

    var colPhase = [0, 0, 0];
    var lastFrameTime = performance.now();
    var spinStartTime = performance.now();
    var finished = false;

    syncHUD();

    function easeOutQuad(u) {
      return 1 - (1 - u) * (1 - u);
    }

    function advanceOneStep(c, nextSym) {
      var q = state.colQueues[c];
      state.colQueues[c] = [nextSym, q[0], q[1], q[2]];
      state.grid[c] = state.colQueues[c][1];
      state.grid[c + 3] = state.colQueues[c][2];
      state.grid[c + 6] = state.colQueues[c][3];
    }

    function tick(now) {
      if (finished) return;
      var dt = Math.min(50, Math.max(0, now - lastFrameTime));
      lastFrameTime = now;
      var elapsed = now - spinStartTime;

      var allStopped = true;

      for (var c = 0; c < 3; c++) {
        if (colPhase[c] === 2) continue;
        allStopped = false;

        var stopAt = stopTimes[c];
        var brakeStartAt = stopAt - brakeMs;

        if (elapsed >= stopAt) {
          colPhase[c] = 2;
          state.colSpinning[c] = false;
          state.colStripOffset[c] = 0;
          state.grid[c] = finalCols[c][0];
          state.grid[c + 3] = finalCols[c][1];
          state.grid[c + 6] = finalCols[c][2];
          continue;
        }

        if (elapsed >= brakeStartAt && colPhase[c] === 0) {
          colPhase[c] = 1;
          finalFeedIdx[c] = 0;
        }

        if (colPhase[c] === 0) {
          var speedPx = state.turbo ? 0.56 : 0.36;
          state.colStripOffset[c] += speedPx * dt;
          while (state.colStripOffset[c] >= cellPitchPx) {
            state.colStripOffset[c] -= cellPitchPx;
            advanceOneStep(c, pickSymbol());
          }
        } else if (colPhase[c] === 1) {
          var remMs = Math.max(16, stopAt - elapsed);
          var stepsLeft = Math.max(1, 3 - finalFeedIdx[c]);
          var prog = Math.min(1, Math.max(0, (elapsed - brakeStartAt) / brakeMs));
          var speedFactor = 1 - 0.75 * easeOutQuad(prog);
          var basePxPerMs = (stepsLeft * cellPitchPx) / remMs;
          state.colStripOffset[c] += basePxPerMs * speedFactor * dt;

          while (state.colStripOffset[c] >= cellPitchPx && finalFeedIdx[c] < 3) {
            state.colStripOffset[c] -= cellPitchPx;
            var symToFeed = finalFeed[c][finalFeedIdx[c]];
            finalFeedIdx[c]++;
            advanceOneStep(c, symToFeed);
          }

          if (finalFeedIdx[c] >= 3 && state.colStripOffset[c] >= 0) {
            state.colStripOffset[c] = 0;
            state.grid[c] = finalCols[c][0];
            state.grid[c + 3] = finalCols[c][1];
            state.grid[c + 6] = finalCols[c][2];
          }
        }
      }

      renderGrid([]);

      if (allStopped) {
        finished = true;
        state.grid = finalGrid;
        state.colSpinning = [false, false, false];
        state.colStripOffset = [0, 0, 0];

        var res = calcMidRowPayout(bet);
        var bigFivePlus = hasFivePlusInMidRow();
        if (res.win > 0) {
          setBal(getBal() + res.win);
        }
        renderGrid(res.hits);
        animateWinCounter(res.win, bigFivePlus);
        state.spinning = false;
        syncHUD();

        if (state.autoSpin) {
          clearTimeout(state.autoSpinTimer);
          state.autoSpinTimer = setTimeout(function () {
            var scr = document.getElementById(SCREEN_ID);
            if (scr && scr.style.display === "flex" && state.autoSpin) runSpin();
          }, bigFivePlus ? 1400 : (state.turbo ? 300 : 650));
        }
        return;
      }

      requestAnimationFrame(tick);
    }

    requestAnimationFrame(tick);
  }

  function hideGenericSlot8Modal() {
    var all = document.querySelectorAll("div, section, dialog, modal");
    for (var i = 0; i < all.length; i++) {
      var el = all[i];
      if (!el || el.id === SCREEN_ID || el.id === LOADING_ID || (el.closest && (el.closest("#" + SCREEN_ID) || el.closest("#" + LOADING_ID)))) continue;
      var txt = String(el.textContent || "");
      if (
        (txt.indexOf("YD245 Slot 8 Spin") !== -1 || (txt.indexOf("Spin ခလုတ်ကို နှိပ်ပါ") !== -1 && txt.indexOf("YD245 Slot 8") !== -1)) &&
        el.offsetHeight > 160
      ) {
        el.style.setProperty("display", "none", "important");
      }
    }
  }

  function hideSlotsLobbyOverlays() {
    hideGenericSlot8Modal();
    var candidates = document.querySelectorAll("div, section, aside");
    for (var i = 0; i < candidates.length; i++) {
      var el = candidates[i];
      if (!el || el.id === SCREEN_ID || el.id === LOADING_ID || (el.closest && (el.closest("#" + SCREEN_ID) || el.closest("#" + LOADING_ID)))) continue;
      var txt = String(el.textContent || "");
      if (txt.indexOf("စလော့ဂိမ်းများ") !== -1 && (txt.indexOf("SLOT 8") !== -1 || txt.indexOf("SLOT 08") !== -1 || txt.indexOf(SLOT8_CARD_LABEL) !== -1 || txt.indexOf("ရွှေမြို့တော်") !== -1) && el.offsetHeight > 250) {
        el.dataset.mpHiddenLobby = "1";
        el.style.setProperty("display", "none", "important");
      }
    }
  }

  function restoreSlotsLobbyOverlays() {
    var hidden = document.querySelectorAll('[data-mp-hidden-lobby="1"]');
    for (var i = 0; i < hidden.length; i++) {
      hidden[i].style.removeProperty("display");
      hidden[i].removeAttribute("data-mp-hidden-lobby");
    }
  }

  function closeMoneyPotScreen() {
    clearAllTimers();
    state.isLoading = false;
    state.autoSpin = false;
    state.spinning = false;
    state.colSpinning = [false, false, false];

    var ld = document.getElementById(LOADING_ID);
    if (ld) ld.style.setProperty("display", "none", "important");

    var wrap = document.getElementById(SCREEN_ID);
    if (wrap) wrap.style.setProperty("display", "none", "important");

    restoreSlotsLobbyOverlays();
  }

  function buildScreen() {
    injectStyles();

    if (!document.getElementById(LOADING_ID)) {
      var ld = document.createElement("div");
      ld.id = LOADING_ID;
      ld.innerHTML =
        '<div class="mp-load-box">' +
        '  <div class="mp-load-title">ရွှေမြို့တော်</div>' +
        '  <div class="mp-load-sub">စလော့ဂိမ်း ဖွင့်နေပါသည်...</div>' +
        '  <div class="mp-load-pct" id="mpLoadPct">1%</div>' +
        '  <div class="mp-load-track"><div class="mp-load-fill" id="mpLoadFill"></div></div>' +
        "</div>";
      document.body.appendChild(ld);
    }

    var oldScr = document.getElementById(SCREEN_ID);
    if (oldScr) oldScr.remove();

    var opts = BET_VALUES.map(function (v) {
      return '<option value="' + v + '"' + (v === 100 ? " selected" : "") + ">" + v + "</option>";
    }).join("");

    var wrap = document.createElement("div");
    wrap.id = SCREEN_ID;
    wrap.innerHTML = [
      "<div>",
      '  <div class="mp-topbar">',
      '    <div class="mp-back-wrap"><button type="button" class="mp-back-btn" id="mpBackBtn">↩</button><span class="mp-back-lbl">နောက်သို့</span></div>',
      '    <div style="font-size:17px;font-weight:900;color:#fff;text-shadow:0 2px 6px rgba(0,0,0,0.5);">ရွှေမြို့တော်</div>',
      '    <div class="mp-top-bal-badge">လက်ကျန် <span id="mpTopBalanceText">0.00</span></div>',
      "  </div>",
      '  <div class="mp-top-slot" id="mpTopSlot"></div>',
      '  <div class="mp-ticker-wrap">',
      '    <div class="mp-ticker-track" id="mpTickerTrack">Id ***742 သည် 1500 ရရှိခဲ့သည်။</div>',
      "  </div>",
      '  <div class="mp-board-wrap" id="mpBoardWrap">',
      '    <div class="mp-grid-row-wrap">',
      '      <div class="mp-mid-lines"></div>',
      '      <div class="mp-row-nums"><div class="mp-row-num">1</div><div class="mp-row-num">2</div><div class="mp-row-num">3</div></div>',
      '      <div class="mp-cols" id="mpGrid"></div>',
      "    </div>",
      "  </div>",
      "</div>",
      '<div class="mp-bottom">',
      '  <div class="mp-win-line" id="mpWinLine"><span>နိုင်ငွေ</span><span id="mpWinVal">0.00</span></div>',
      '  <div class="mp-ctrl-row">',
      '    <div class="mp-step-col"><button type="button" class="mp-icon-btn" id="mpBetMinusBtn">-</button></div>',
      '    <div class="mp-step-col"><span class="mp-above-plus-bet" id="mpAbovePlusBet">လောင်းကြေး: 100</span><button type="button" class="mp-icon-btn" id="mpBetPlusBtn">+</button></div>',
      '    <div class="mp-step-col"><button type="button" class="mp-spin-main" id="mpSpinBtn">SPIN</button></div>',
      '    <div class="mp-step-col"><button type="button" class="mp-icon-btn" id="mpAutoBtn">A</button></div>',
      '    <div class="mp-step-col"><button type="button" class="mp-icon-btn" id="mpTurboBtn">⚡</button></div>',
      "  </div>",
      '  <div class="mp-bet-info">',
      '    <span>လောင်းကစား:</span>',
      '    <select class="mp-bet-select" id="mpBetSelect">' + opts + "</select>",
      "  </div>",
      "</div>"
    ].join("");

    document.body.appendChild(wrap);
    state.grid = genGrid();
    renderTopImageSlot();
    renderGrid([]);
    syncHUD();
    startOnePassTicker();

    document.getElementById("mpBackBtn").onclick = closeMoneyPotScreen;
    document.getElementById("mpBetMinusBtn").onclick = function () {
      if (state.spinning) return;
      state.betIdx = Math.max(0, state.betIdx - 1);
      syncHUD();
    };
    document.getElementById("mpBetPlusBtn").onclick = function () {
      if (state.spinning) return;
      state.betIdx = Math.min(BET_VALUES.length - 1, state.betIdx + 1);
      syncHUD();
    };
    document.getElementById("mpBetSelect").onchange = function (ev) {
      if (state.spinning) return;
      var v = parseInt(ev.target.value, 10);
      var idx = BET_VALUES.indexOf(v);
      if (idx !== -1) {
        state.betIdx = idx;
        syncHUD();
      }
    };
    document.getElementById("mpSpinBtn").onclick = runSpin;
    document.getElementById("mpAutoBtn").onclick = function () {
      state.autoSpin = !state.autoSpin;
      syncHUD();
      if (state.autoSpin && !state.spinning) runSpin();
    };
    document.getElementById("mpTurboBtn").onclick = function () {
      state.turbo = !state.turbo;
      syncHUD();
    };
  }

  function showGameTableImmediately() {
    state.isLoading = false;
    var ld = document.getElementById(LOADING_ID);
    if (ld) ld.style.setProperty("display", "none", "important");

    renderTopImageSlot();
    renderGrid([]);
    syncHUD();
    startOnePassTicker();
    hideSlotsLobbyOverlays();
    hideGenericSlot8Modal();

    var scr = document.getElementById(SCREEN_ID);
    if (scr) {
      scr.style.zIndex = "2147483646";
      scr.style.setProperty("display", "flex", "important");
      scr.scrollTop = 0;
    }
  }

  function ensureGoldenCityCard() {
    var grid = document.getElementById("yd245LobbySlotGrid");
    if (!grid) return;
    if (document.getElementById("yd245GoldenCityCard")) return;

    var card = document.createElement("div");
    card.id = "yd245GoldenCityCard";
    card.className = "yd245-10slot-card";
    card.setAttribute("data-slot", "8");
    card.setAttribute("data-slot-idx", "7");
    card.style.cursor = "pointer";
    card.innerHTML =
      '<div class="yd245-10slot-thumb">' +
      '  <img src="' + EXTRA_CARD_IMG + '" alt="' + SLOT8_CARD_LABEL + '" loading="lazy" ' +
      '       onerror="this.style.display=\'none\';if(this.nextElementSibling)this.nextElementSibling.style.display=\'flex\';">' +
      '  <div style="display:none;width:100%;height:100%;align-items:center;justify-content:center;font-size:28px;background:rgba(0,0,0,0.25);">👑</div>' +
      "</div>" +
      '<div class="yd245-10slot-foot">' + SLOT8_CARD_LABEL + "</div>";

    grid.appendChild(card);
  }

  window.setMoneyPotTopImage = function (src) {
    try {
      if (src) localStorage.setItem(TOP_IMG_KEY, String(src));
      else localStorage.removeItem(TOP_IMG_KEY);
    } catch (e) {}
    renderTopImageSlot();
  };

  window.openMoneyPotGame = function () {
    clearAllTimers();
    state.spinning = false;
    state.autoSpin = false;
    state.colSpinning = [false, false, false];
    state.isLoading = true;

    buildScreen();

    var scr = document.getElementById(SCREEN_ID);
    if (scr) scr.style.setProperty("display", "none", "important");

    var ld = document.getElementById(LOADING_ID);
    var pctEl = document.getElementById("mpLoadPct");
    var fillEl = document.getElementById("mpLoadFill");

    var pct = 1;
    if (pctEl) pctEl.textContent = "1%";
    if (fillEl) fillEl.style.width = "1%";
    if (ld) {
      ld.style.zIndex = "2147483647";
      ld.style.setProperty("display", "flex", "important");
    }

    state.loadTimer = setInterval(function () {
      pct += 2;
      if (pct >= 100) pct = 100;
      if (pctEl) pctEl.textContent = pct + "%";
      if (fillEl) fillEl.style.width = pct + "%";

      if (pct >= 100) {
        clearInterval(state.loadTimer);
        state.loadTimer = null;
        showGameTableImmediately();
      }
    }, 18);
  };

  window.closeMoneyPotGame = closeMoneyPotScreen;

  function findSlot8Card(target) {
    var el = target && target.nodeType === 1 ? target : (target && target.parentElement);
    if (!el || !el.closest) return null;
    if (el.closest("#" + SCREEN_ID + ", #" + LOADING_ID)) return null;

    var card = el.closest('[data-slot="8"], #yd245GoldenCityCard, .yd245-10slot-card, .game-card-item-v2');
    if (card) {
      var cTxt = String(card.textContent || "").replace(/\s+/g, " ").trim();
      if (
        card.getAttribute("data-slot") === "8" ||
        card.id === "yd245GoldenCityCard" ||
        cTxt.indexOf("ရွှေမြို့တော်") !== -1 ||
        cTxt.indexOf(SLOT8_CARD_LABEL) !== -1 ||
        /\bSLOT\s*0?8\b/i.test(cTxt) ||
        /စလော့ဂိမ်း\s*၈/.test(cTxt) ||
        /money\s*pot|golden\s*city/i.test(cTxt)
      ) {
        return card;
      }
    }

    var leaf = el.closest("button, div, a, span, p, li");
    if (leaf) {
      var lTxt = String(leaf.textContent || "").replace(/\s+/g, " ").trim();
      if (
        lTxt.length > 0 &&
        lTxt.length <= 40 &&
        (lTxt.indexOf("ရွှေမြို့တော်") !== -1 ||
          lTxt.indexOf(SLOT8_CARD_LABEL) !== -1 ||
          /\bSLOT\s*0?8\b/i.test(lTxt) ||
          /စလော့ဂိမ်း\s*၈/.test(lTxt))
      ) {
        return leaf;
      }
    }
    return null;
  }

  if (!window.__YD245_GOLD_CITY_CLICK_BOUND__) {
    window.__YD245_GOLD_CITY_CLICK_BOUND__ = true;
    document.addEventListener("click", function (e) {
      if (findSlot8Card(e.target)) {
        e.preventDefault();
        e.stopPropagation();
        if (typeof e.stopImmediatePropagation === "function") {
          e.stopImmediatePropagation();
        }
        window.openMoneyPotGame();
      }
    }, true);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", ensureGoldenCityCard);
  } else {
    ensureGoldenCityCard();
  }
  setInterval(ensureGoldenCityCard, 500);

  window.openSlot8 = window.openMoneyPotGame;
  window.openSlot8Game = window.openMoneyPotGame;
})();
