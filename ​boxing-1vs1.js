(function () {
  var CHIPS = [200, 300, 400, 500, 1000, 5000, 10000];
  var BOTS = ["Ko Htet", "Ma Su", "Aung Aung", "Kyaw Zin", "Nandar"];

  var state = {
    balance: 100000,
    selectedChip: 500,
    myBets: { red: 0, blue: 0, tie: 0 },
    botBets: { red: 0, blue: 0, tie: 0 },
    roundTimer: 8,
    phase: "betting",
    redCard: null,
    blueCard: null,
    statusText: "လောင်းကြေးရွေးပြီး အကွက်တစ်ခုခုကို နှိပ်ပါ",
    intervalId: null,
    nextRoundTimerId: null
  };

  function fmt(n) {
    return Number(n || 0).toLocaleString("en-US");
  }

  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function generateBotBets() {
    var pools = ["red", "blue", "red", "blue", "tie"];
    var botTotals = { red: 0, blue: 0, tie: 0 };
    for (var i = 0; i < BOTS.length; i++) {
      var zone = pools[randInt(0, pools.length - 1)];
      var amt = CHIPS[randInt(0, 4)];
      botTotals[zone] += amt;
    }
    state.botBets = botTotals;
  }

  function ensureUI() {
    if (document.getElementById("bx1v1Overlay")) return;

    var style = document.createElement("style");
    style.id = "bx1v1Style";
    style.textContent =
      "#bx1v1Overlay{position:fixed;inset:0;z-index:2147483647;background:radial-gradient(circle at top,#2b1055,#12091d 75%);color:#fff;font-family:sans-serif;display:none;flex-direction:column;justify-content:space-between;padding:12px;box-sizing:border-box;overflow-y:auto;}" +
      "#bx1v1Overlay.open{display:flex !important;}" +
      ".bx-top{display:flex;align-items:center;justify-content:space-between;background:rgba(255,255,255,0.08);padding:8px 12px;border-radius:12px;}" +
      ".bx-close{background:#ef4444;color:#fff;border:none;border-radius:8px;padding:6px 12px;font-weight:bold;cursor:pointer;}" +
      ".bx-cards-stage{display:flex;align-items:center;justify-content:space-around;margin:10px 0;gap:10px;}" +
      ".bx-fighter-col{flex:1;text-align:center;}" +
      ".bx-fighter-badge{display:inline-block;padding:4px 10px;border-radius:999px;font-size:12px;font-weight:bold;margin-bottom:6px;}" +
      ".bx-red-badge{background:#dc2626;}" +
      ".bx-blue-badge{background:#2563eb;}" +
      ".bx-card-box{width:96px;height:132px;margin:0 auto;border-radius:14px;background:linear-gradient(145deg,#fffbeb,#fde68a);color:#111827;display:flex;flex-direction:column;align-items:center;justify-content:center;box-shadow:0 8px 20px rgba(0,0,0,0.45);border:3px solid #f59e0b;}" +
      ".bx-card-num{font-size:38px;font-weight:900;line-height:1;}" +
      ".bx-card-sub{font-size:11px;opacity:0.7;margin-top:4px;}" +
      ".bx-vs{font-size:20px;font-weight:900;color:#facc15;}" +
      ".bx-status{text-align:center;font-size:13px;color:#fde68a;background:rgba(0,0,0,0.35);padding:6px 10px;border-radius:10px;margin-bottom:8px;}" +
      ".bx-zones-2col{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:10px;}" +
      ".bx-zone{border-radius:14px;padding:12px;text-align:center;cursor:pointer;border:2px solid transparent;user-select:none;}" +
      ".bx-zone-red{background:linear-gradient(180deg,rgba(220,38,38,0.35),rgba(127,29,29,0.55));border-color:#f87171;}" +
      ".bx-zone-blue{background:linear-gradient(180deg,rgba(37,99,235,0.35),rgba(30,58,138,0.55));border-color:#60a5fa;}" +
      ".bx-zone-tie{background:linear-gradient(180deg,rgba(217,119,6,0.35),rgba(120,53,15,0.55));border-color:#fbbf24;margin-bottom:10px;}" +
      ".bx-zone-title{font-size:15px;font-weight:800;}" +
      ".bx-zone-meta{font-size:12px;margin-top:4px;color:#f3f4f6;}" +
      ".bx-my-bet{font-size:13px;font-weight:700;color:#fde047;margin-top:4px;}" +
      ".bx-chips{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;}" +
      ".bx-chip{padding:7px 10px;border-radius:10px;border:1px solid #f59e0b;background:#1f2937;color:#fff;font-weight:700;font-size:12px;cursor:pointer;}" +
      ".bx-chip.active{background:#f59e0b;color:#111827;}" +
      ".bx-actions{display:flex;gap:8px;margin-top:8px;}" +
      ".bx-btn-clear{flex:1;padding:8px;border-radius:10px;border:none;background:#374151;color:#fff;font-weight:700;cursor:pointer;}" +
      ".bx-btn-deal{flex:2;padding:8px;border-radius:10px;border:none;background:#16a34a;color:#fff;font-weight:800;cursor:pointer;}";
    document.head.appendChild(style);

    var overlay = document.createElement("div");
    overlay.id = "bx1v1Overlay";
    overlay.innerHTML =
      "<div>" +
        '<div class="bx-top">' +
          "<div>" +
            '<div style="font-weight:800;font-size:15px;">🥊 ထိုးမယ် 1 Vs 1 (1-100)</div>' +
            '<div id="bxBalanceText" style="font-size:12px;color:#86efac;">လက်ကျန်: ' + fmt(state.balance) + "</div>" +
          "</div>" +
          '<div style="display:flex;align-items:center;gap:8px;">' +
            '<span id="bxTimerBadge" style="background:#f59e0b;color:#111;padding:4px 9px;border-radius:8px;font-weight:800;font-size:12px;">8s</span>' +
            '<button type="button" class="bx-close" id="bxCloseBtn">ထွက်ရန်</button>' +
          "</div>" +
        "</div>" +
        '<div class="bx-cards-stage">' +
          '<div class="bx-fighter-col">' +
            '<div class="bx-fighter-badge bx-red-badge">🔴 အနီလက်ဝှေ့</div>' +
            '<div class="bx-card-box" id="bxRedCard"><div class="bx-card-num">?</div><div class="bx-card-sub">1 - 100</div></div>' +
          "</div>" +
          '<div class="bx-vs">VS</div>' +
          '<div class="bx-fighter-col">' +
            '<div class="bx-fighter-badge bx-blue-badge">🔵 အပြာလက်ဝှေ့</div>' +
            '<div class="bx-card-box" id="bxBlueCard"><div class="bx-card-num">?</div><div class="bx-card-sub">1 - 100</div></div>' +
          "</div>" +
        "</div>" +
        '<div class="bx-status" id="bxStatusText">' + state.statusText + "</div>" +
        '<div class="bx-zones-2col">' +
          '<div class="bx-zone bx-zone-red" data-zone="red">' +
            '<div class="bx-zone-title">🔴 အနီရောင်လက်ဝှေ့</div>' +
            '<div class="bx-zone-meta" id="bxBotRed">Bot ထိုးကြေး: 0</div>' +
            '<div class="bx-my-bet" id="bxMyRed">သင်ထိုး: 0</div>' +
          "</div>" +
          '<div class="bx-zone bx-zone-blue" data-zone="blue">' +
            '<div class="bx-zone-title">🔵 အပြာရောင်လက်ဝှေ့</div>' +
            '<div class="bx-zone-meta" id="bxBotBlue">Bot ထိုးကြေး: 0</div>' +
            '<div class="bx-my-bet" id="bxMyBlue">သင်ထိုး: 0</div>' +
          "</div>" +
        "</div>" +
        '<div class="bx-zone bx-zone-tie" data-zone="tie">' +
          '<div class="bx-zone-title">⚡ ဖဲကတ်နှစ်ချပ် တူညီ (SAME / TIE)</div>' +
          '<div class="bx-zone-meta" id="bxBotTie">Bot ထိုးကြေး: 0</div>' +
          '<div class="bx-my-bet" id="bxMyTie">သင်ထိုး: 0</div>' +
        "</div>" +
      "</div>" +
      "<div>" +
        '<div class="bx-chips" id="bxChipsRow"></div>' +
        '<div class="bx-actions">' +
          '<button type="button" class="bx-btn-clear" id="bxClearBtn">ပြန်ဖျက်</button>' +
          '<button type="button" class="bx-btn-deal" id="bxDealNowBtn">ဖဲလှန်မည်</button>' +
        "</div>" +
      "</div>";
    document.body.appendChild(overlay);

    var chipsRow = document.getElementById("bxChipsRow");
    for (var i = 0; i < CHIPS.length; i++) {
      (function (amt) {
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "bx-chip" + (amt === state.selectedChip ? " active" : "");
        btn.textContent = fmt(amt);
        btn.addEventListener("click", function () {
          state.selectedChip = amt;
          renderChips();
        });
        chipsRow.appendChild(btn);
      })(CHIPS[i]);
    }

    var zones = overlay.querySelectorAll(".bx-zone");
    for (var j = 0; j < zones.length; j++) {
      (function (z) {
        z.addEventListener("click", function () {
          placeBet(z.getAttribute("data-zone"));
        });
      })(zones[j]);
    }

    document.getElementById("bxClearBtn").addEventListener("click", clearMyBets);
    document.getElementById("bxDealNowBtn").addEventListener("click", revealCards);
    document.getElementById("bxCloseBtn").addEventListener("click", closeGame);
  }

  function renderChips() {
    var btns = document.querySelectorAll("#bxChipsRow .bx-chip");
    for (var i = 0; i < btns.length; i++) {
      if (CHIPS[i] === state.selectedChip) btns[i].classList.add("active");
      else btns[i].classList.remove("active");
    }
  }

  function renderUI() {
    document.getElementById("bxBalanceText").textContent = "လက်ကျန်: " + fmt(state.balance);
    document.getElementById("bxTimerBadge").textContent = state.roundTimer + "s";
    document.getElementById("bxStatusText").textContent = state.statusText;

    document.getElementById("bxBotRed").textContent = "Bot ထိုးကြေး: " + fmt(state.botBets.red);
    document.getElementById("bxBotBlue").textContent = "Bot ထိုးကြေး: " + fmt(state.botBets.blue);
    document.getElementById("bxBotTie").textContent = "Bot ထိုးကြေး: " + fmt(state.botBets.tie);

    document.getElementById("bxMyRed").textContent = "သင်ထိုး: " + fmt(state.myBets.red);
    document.getElementById("bxMyBlue").textContent = "သင်ထိုး: " + fmt(state.myBets.blue);
    document.getElementById("bxMyTie").textContent = "သင်ထိုး: " + fmt(state.myBets.tie);

    var redNum = document.querySelector("#bxRedCard .bx-card-num");
    var blueNum = document.querySelector("#bxBlueCard .bx-card-num");
    redNum.textContent = state.redCard === null ? "?" : String(state.redCard);
    blueNum.textContent = state.blueCard === null ? "?" : String(state.blueCard);
  }

  function placeBet(zone) {
    if (state.phase !== "betting") return;
    var amt = state.selectedChip;
    if (state.balance < amt) {
      state.statusText = "လက်ကျန်ငွေ မလုံလောက်ပါ";
      renderUI();
      return;
    }
    state.balance -= amt;
    state.myBets[zone] += amt;
    state.statusText = "သင် " + fmt(amt) + " ထိုးပြီးပါပြီ";
    renderUI();
  }

  function clearMyBets() {
    if (state.phase !== "betting") return;
    state.balance += state.myBets.red + state.myBets.blue + state.myBets.tie;
    state.myBets = { red: 0, blue: 0, tie: 0 };
    state.statusText = "လောင်းကြေး ပြန်ဖျက်လိုက်ပါပြီ";
    renderUI();
  }

  function revealCards() {
    if (state.phase !== "betting") return;
    state.phase = "revealing";

    state.redCard = randInt(1, 100);
    state.blueCard = randInt(1, 100);

    var winner = "tie";
    if (state.redCard > state.blueCard) winner = "red";
    else if (state.blueCard > state.redCard) winner = "blue";

    var payout = 0;
    if (winner === "red" && state.myBets.red > 0) payout = state.myBets.red * 2;
    else if (winner === "blue" && state.myBets.blue > 0) payout = state.myBets.blue * 2;
    else if (winner === "tie" && state.myBets.tie > 0) payout = state.myBets.tie * 8;

    state.balance += payout;

    var winLabel =
      winner === "red"
        ? "🔴 အနီရောင် (" + state.redCard + ") အနိုင်!"
        : winner === "blue"
        ? "🔵 အပြာရောင် (" + state.blueCard + ") အနိုင်!"
        : "⚡ ဖဲတူညီ (" + state.redCard + ") အနိုင်!";

    state.statusText =
      payout > 0
        ? winLabel + " — သင် " + fmt(payout) + " ပြန်ရပါသည်"
        : winLabel + " — နောက်တစ်ကြိမ် ထပ်စမ်းပါ";

    renderUI();

    if (state.nextRoundTimerId) clearTimeout(state.nextRoundTimerId);
    state.nextRoundTimerId = setTimeout(function () {
      var ov = document.getElementById("bx1v1Overlay");
      if (!ov || !ov.classList.contains("open")) return;
      startNewRound();
    }, 2600);
  }

  function startNewRound() {
    state.phase = "betting";
    state.roundTimer = 8;
    state.redCard = null;
    state.blueCard = null;
    state.myBets = { red: 0, blue: 0, tie: 0 };
    generateBotBets();
    state.statusText = "Bot များ ထိုးကြေးလောင်းနေသည် — သင်လည်း ထိုးပါ";
    renderUI();
  }

  function startLoop() {
    stopLoop();
    state.intervalId = setInterval(function () {
      if (state.phase !== "betting") return;
      state.roundTimer -= 1;
      if (state.roundTimer <= 0) {
        revealCards();
      } else {
        renderUI();
      }
    }, 1000);
  }

  function stopLoop() {
    if (state.intervalId) {
      clearInterval(state.intervalId);
      state.intervalId = null;
    }
    if (state.nextRoundTimerId) {
      clearTimeout(state.nextRoundTimerId);
      state.nextRoundTimerId = null;
    }
  }

  function openGame() {
    ensureUI();
    var ov = document.getElementById("bx1v1Overlay");
    if (ov) ov.classList.add("open");
    startNewRound();
    startLoop();
  }

  function closeGame() {
    stopLoop();
    var el = document.getElementById("bx1v1Overlay");
    if (el) {
      el.classList.remove("open");
      el.style.display = "none";
    }
  }

  window.openBoxing1v1Game = openGame;
})();
