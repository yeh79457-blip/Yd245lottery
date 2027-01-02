(function () {
  var BET_OPTIONS = [100, 200, 300, 500, 1000, 1500, 2000, 5000, 10000];
  var HISTORY_KEY = "yd245_cherry_slot_history_v1";
  var BAL_KEYS = [
    "yd245_wallet_balance_v1",
    "yd245_balance",
    "yd245_lottery_balance_v1",
    "yd245_game_balance_v1",
    "yd245_slot_balance_v1",
    "yd245_wingo_balance_v1",
    "walletBalance",
    "userBalance",
    "playerBalance",
    "accountBalance",
    "balance"
  ];

  var SYMBOLS = [
    {
      key: "cheery",
      paths: ["cheery.png/cheery.png", "cheery.png", "slot-images/cheery.png"],
      emoji: "🍒"
    },
    {
      key: "seven",
      paths: ["seven.png/seven.png", "seven.png", "slot-images/seven.png"],
      emoji: "7"
    },
    {
      key: "crown",
      paths: ["crown.png/crown.png", "crown.png", "slot-images/crown.png"],
      emoji: "👑"
    },
    {
      key: "diamond",
      paths: ["diamond.png/diamond.png", "diamond.png", "slot-images/diamond.png"],
      emoji: "💎"
    },
    {
      key: "grapes",
      paths: ["grapes.png/grapes.png", "grapes.png", "slot-images/grapes.png"],
      emoji: "🍇"
    },
    {
      key: "star",
      paths: ["star.png/star.png", "star.png", "slot-images/star.png"],
      emoji: "⭐"
    }
  ];

  var betIndex = 0;
  var isSpinning = false;
  var isEntering = false;
  var screenOpen = false;
  var userClosedScreen = false;
  var lastOpenTs = 0;
  var promoTimer = null;
  var promoIdx = 0;
  var cachedSlides = [];
  var tripleRollRaf = null;
  var tripleHideTimer = null;

  function showFlexImportant(el) {
    if (!el) return;
    el.style.setProperty("display", "flex", "important");
    el.style.setProperty("visibility", "visible", "important");
    el.style.setProperty("opacity", "1", "important");
    el.style.setProperty("pointer-events", "auto", "important");
    el.style.setProperty("z-index", "2147483647", "important");
  }

  function hideImportant(el) {
    if (!el) return;
    el.style.setProperty("display", "none", "important");
  }

  function buildTickerText() {
    var amounts = [500, 1000, 1500, 2500, 3000, 5000, 10000, 15000, 25000, 50000];
    var parts = [];
    for (var i = 0; i < 12; i++) {
      var idNum = Math.floor(100 + Math.random() * 900);
      var amt = amounts[Math.floor(Math.random() * amounts.length)];
      parts.push("Id***" + idNum + ". " + amt.toLocaleString("en-US") + " ရရှိ");
    }
    return parts.join("      ");
  }

  function refreshTicker() {
    var track = document.getElementById("csTickerTrack");
    if (!track) return;
    track.textContent = buildTickerText();
  }

  function loadHistory() {
    try {
      var raw = localStorage.getItem(HISTORY_KEY);
      if (raw) {
        var arr = JSON.parse(raw);
        if (Array.isArray(arr)) return arr;
      }
    } catch (e) {}
    return [];
  }

  function saveHistory(arr) {
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(arr.slice(0, 30)));
    } catch (e) {}
  }

  function formatTimeNow() {
    var d = new Date();
    function p(n) { return n < 10 ? "0" + n : String(n); }
    return p(d.getHours()) + ":" + p(d.getMinutes()) + ":" + p(d.getSeconds());
  }

  function renderHistory() {
    var box = document.getElementById("csHistoryList");
    if (!box) return;
    var list = loadHistory();
    if (!list.length) {
      box.innerHTML = '<div class="cs-hist-empty">မှတ်တမ်း မရှိသေးပါ</div>';
      return;
    }
    box.innerHTML = list.map(function (item) {
      var amt = Number(item.win || 0);
      var label = amt > 0
        ? "+" + amt.toLocaleString("en-US") + " ကျပ်"
        : "ဆုမပေါက်ပါ (" + Number(item.bet || 0).toLocaleString("en-US") + " ကျပ်)";
      var cls = amt > 0 ? "cs-hist-win" : "cs-hist-lose";
      return (
        '<div class="cs-hist-row">' +
        '  <span class="' + cls + '">' + label + '</span>' +
        '  <span class="cs-hist-time">' + String(item.time || "") + '</span>' +
        '</div>'
      );
    }).join("");
  }

  function scanLobbyBanners() {
    var found = [];
    var seen = {};
    var imgs = document.querySelectorAll("img");
    for (var i = 0; i < imgs.length; i++) {
      var im = imgs[i];
      var src = im.currentSrc || im.src || "";
      if (!src || seen[src]) continue;
      if (im.closest && (
        im.closest("#csScreenOverlay") ||
        im.closest("#csLoadingOverlay") ||
        im.closest("#lwScreenOverlay") ||
        im.closest("#lwLoadingOverlay") ||
        im.closest("#yd245SixGamesGrid")
      )) continue;
      if (im.complete && im.naturalWidth === 0) continue;
      var rect = im.getBoundingClientRect ? im.getBoundingClientRect() : null;
      if (!rect || (rect.width >= 140 && rect.height >= 45 && rect.height <= 300)) {
        seen[src] = true;
        found.push(src);
      }
    }
    if (found.length > 0) {
      cachedSlides = found;
    }
    return cachedSlides;
  }

  function renderCurrentPromoSlide() {
    var wrap = document.getElementById("csPromoBanner");
    if (!wrap) return;
    var list = scanLobbyBanners();

    if (list.length > 0) {
      if (promoIdx >= list.length) promoIdx = 0;
      var currentSrc = list[promoIdx];
      wrap.innerHTML =
        '<div class="cs-promo-slide-box">' +
        '  <img src="' + currentSrc + '" alt="ကြော်ငြာ" class="cs-promo-img" />' +
        '  <div class="cs-promo-count">' + (promoIdx + 1) + ' / ' + list.length + '</div>' +
        '</div>';
    } else {
      var fallbacks = [
        '<div class="cs-promo-fallback"><div class="cs-promo-top">YD245 LOTTERY</div><div class="cs-promo-main">နေ့စဉ် ဘောနပ်စ် <span>4%</span> အထိ</div></div>',
        '<div class="cs-promo-fallback cs-promo-alt"><div class="cs-promo-top">CHERRY SLOT</div><div class="cs-promo-main">၃ လုံးတူ <span>5ဆ</span> အထိ ရယူပါ</div></div>'
      ];
      var fIdx = promoIdx % fallbacks.length;
      wrap.innerHTML =
        '<div class="cs-promo-slide-box">' +
        fallbacks[fIdx] +
        '  <div class="cs-promo-count">' + (fIdx + 1) + ' / ' + fallbacks.length + '</div>' +
        '</div>';
    }
  }

  function startPromoSlideshow() {
    if (promoTimer) clearInterval(promoTimer);
    promoIdx = 0;
    renderCurrentPromoSlide();
    promoTimer = setInterval(function () {
      if (!screenOpen || userClosedScreen) return;
      promoIdx++;
      renderCurrentPromoSlide();
    }, 3000);
  }

  function parseBalNum(v) {
    if (v === null || v === undefined || v === "") return NaN;
    var n = Number(String(v).replace(/[^0-9.-]/g, ""));
    return Number.isFinite(n) ? n : NaN;
  }

  function getBalance() {
    if (typeof window.currentUserUnit === "number" && !Number.isNaN(window.currentUserUnit)) {
      return Number(window.currentUserUnit);
    }
    if (typeof window.currentUserBalance === "number" && !Number.isNaN(window.currentUserBalance)) {
      return Number(window.currentUserBalance);
    }
    for (var i = 0; i < BAL_KEYS.length; i++) {
      try {
        var parsed = parseBalNum(localStorage.getItem(BAL_KEYS[i]));
        if (!Number.isNaN(parsed)) return parsed;
      } catch (e) {}
    }
    var uEl = document.getElementById("userUnit");
    if (uEl && uEl.textContent) {
      var n = parseBalNum(uEl.textContent);
      if (!Number.isNaN(n)) return n;
    }
    return 0;
  }

  function setBalance(val) {
    var clean = Math.max(0, Number(Number(val || 0).toFixed(2)));
    window.currentUserUnit = clean;
    window.currentUserBalance = clean;

    for (var i = 0; i < BAL_KEYS.length; i++) {
      try {
        localStorage.setItem(BAL_KEYS[i], String(clean));
      } catch (e) {}
    }

    var fmt = "K" + clean.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    ["userUnit", "wingoBalance", "likegoBalance", "meModalUnit"].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.textContent = fmt;
    });
    var csBal = document.getElementById("csWalletAmount");
    if (csBal) {
      csBal.textContent = clean.toLocaleString("en-US") + " ကျပ်";
    }

    try {
      window.dispatchEvent(new CustomEvent("yd245:balance-updated", { detail: { balance: clean } }));
    } catch (e) {}
  }

  function updateBetUI() {
    var betVal = BET_OPTIONS[betIndex] || 100;
    var el = document.getElementById("csBetAmount");
    if (el) el.textContent = betVal.toLocaleString("en-US") + " ကျပ်";

    var chips = document.querySelectorAll(".cs-chip-btn");
    for (var i = 0; i < chips.length; i++) {
      var idx = Number(chips[i].getAttribute("data-idx"));
      if (idx === betIndex) {
        chips[i].classList.add("active");
      } else {
        chips[i].classList.remove("active");
      }
    }
  }

  function hideTripleWinBox() {
    if (tripleRollRaf) {
      cancelAnimationFrame(tripleRollRaf);
      tripleRollRaf = null;
    }
    if (tripleHideTimer) {
      clearTimeout(tripleHideTimer);
      tripleHideTimer = null;
    }
    var box = document.getElementById("csTripleWinBox");
    if (box) box.style.display = "none";
  }

  function showTripleWinRoll(targetAmount) {
    var box = document.getElementById("csTripleWinBox");
    var numEl = document.getElementById("csTripleWinNum");
    if (!box || !numEl) return;

    hideTripleWinBox();
    box.style.display = "flex";
    numEl.textContent = "0";

    var duration = 1800;
    var start = performance.now();

    function step(now) {
      var elapsed = now - start;
      var p = Math.min(elapsed / duration, 1);
      if (p < 1) {
        var jitter = Math.floor(Math.random() * 90);
        var eased = 1 - Math.pow(1 - p, 2.4);
        var rollingVal = Math.min(targetAmount, Math.round(targetAmount * eased) + jitter);
        numEl.textContent = rollingVal.toLocaleString("en-US");
        tripleRollRaf = requestAnimationFrame(step);
      } else {
        numEl.textContent = targetAmount.toLocaleString("en-US");
        tripleRollRaf = null;
      }
    }

    tripleRollRaf = requestAnimationFrame(step);

    tripleHideTimer = setTimeout(function () {
      hideTripleWinBox();
    }, 3400);
  }

  function symbolHtml(sym) {
    var list = sym.paths || [];
    var first = list[0] || "";
    var rest = list.slice(1).join("|");
    return (
      '<img src="' + first + '" data-fallbacks="' + rest + '" data-fbStep="0" alt="' + sym.key + '" class="cs-sym-img" ' +
      'onerror="' +
      'var arr=(this.dataset.fallbacks||\'\').split(\'|\').filter(Boolean);' +
      'var step=Number(this.dataset.fbStep||0);' +
      'if(step<arr.length){this.dataset.fbStep=String(step+1);this.src=arr[step];}' +
      'else{this.style.display=\'none\';var sp=this.nextElementSibling;if(sp)sp.style.display=\'inline\';}" />' +
      '<span class="cs-sym-emoji" style="display:none;">' + sym.emoji + '</span>'
    );
  }

  function setReelDisplay(reelEl, sym, mode) {
    if (!reelEl) return;
    reelEl.classList.remove("dropping", "landed");

    if (mode === "dropping") {
      reelEl.classList.add("dropping");
      reelEl.innerHTML =
        '<div class="cs-drop-stack">' +
        '  <div class="cs-drop-item">' + symbolHtml(randomSymbol()) + '</div>' +
        '  <div class="cs-drop-item">' + symbolHtml(sym) + '</div>' +
        '</div>';
    } else if (mode === "landed") {
      reelEl.classList.add("landed");
      reelEl.innerHTML = '<div class="cs-land-item">' + symbolHtml(sym) + '</div>';
    } else {
      reelEl.innerHTML = '<div class="cs-idle-item">' + symbolHtml(sym) + '</div>';
    }
  }

  function ensureCherryUI() {
    if (!document.getElementById("csModalStyle")) {
      var st = document.createElement("style");
      st.id = "csModalStyle";
      st.textContent = [
        "#csLoadingOverlay{position:fixed;inset:0;z-index:2147483647;display:none;flex-direction:column;align-items:center;justify-content:center;background:radial-gradient(circle at top,#3b0d1e,#09050d 78%);color:#fff;font-family:sans-serif;}",
        ".cs-load-title{font-size:23px;font-weight:900;color:#fda4af;margin-bottom:8px;letter-spacing:1px;}",
        ".cs-load-sub{font-size:13px;color:#fecdd3;margin-bottom:18px;}",
        ".cs-load-bar{width:76%;max-width:300px;height:12px;background:rgba(255,255,255,0.14);border-radius:999px;overflow:hidden;border:1px solid rgba(251,113,133,0.6);}",
        ".cs-load-fill{height:100%;width:0%;background:linear-gradient(90deg,#fb7185,#facc15);transition:width 0.04s linear;}",
        ".cs-load-pct{margin-top:10px;font-size:18px;font-weight:900;color:#fde047;}",

        "#csScreenOverlay{position:fixed;inset:0;z-index:2147483647;display:none;flex-direction:column;align-items:center;background:radial-gradient(circle at 50% 20%,#4c0519,#1a0612 58%,#07040a 100%);color:#fff;font-family:sans-serif;padding:10px 14px 22px;box-sizing:border-box;overflow-y:auto;gap:10px;}",
        ".cs-topbar{width:100%;max-width:440px;display:flex;align-items:center;justify-content:space-between;flex-shrink:0;}",
        ".cs-top-left{display:flex;align-items:center;gap:10px;}",
        ".cs-back-btn{width:36px;height:36px;border-radius:50%;border:1.5px solid rgba(253,164,175,0.5);background:rgba(30,10,20,0.8);color:#ffe4e6;font-size:20px;font-weight:900;display:flex;align-items:center;justify-content:center;cursor:pointer;}",
        ".cs-title-eng{font-size:10px;font-weight:800;color:#fda4af;letter-spacing:1.2px;}",
        ".cs-title-mm{font-size:19px;font-weight:900;color:#fff1f2;}",
        ".cs-badge{padding:5px 10px;border-radius:999px;background:rgba(225,29,72,0.25);border:1px solid rgba(251,113,133,0.5);color:#fda4af;font-size:11px;font-weight:800;}",

        ".cs-promo-wrap{width:100%;max-width:410px;border-radius:14px;overflow:hidden;border:1.5px solid rgba(250,204,21,0.55);box-shadow:0 8px 20px rgba(0,0,0,0.45);flex-shrink:0;}",
        ".cs-promo-slide-box{position:relative;background:#1b0610;}",
        ".cs-promo-img{width:100%;height:102px;object-fit:cover;display:block;}",
        ".cs-promo-count{position:absolute;right:8px;bottom:6px;background:rgba(0,0,0,0.65);color:#fde047;font-size:10px;font-weight:800;padding:2px 7px;border-radius:999px;}",
        ".cs-promo-fallback{background:linear-gradient(90deg,#065f46,#047857,#0f766e);padding:12px 14px;text-align:center;}",
        ".cs-promo-fallback.cs-promo-alt{background:linear-gradient(90deg,#881337,#be123c,#9f1239);}",
        ".cs-promo-top{font-size:11px;font-weight:800;color:#fde047;letter-spacing:1px;}",
        ".cs-promo-main{font-size:16px;font-weight:900;color:#ffffff;margin-top:2px;}",
        ".cs-promo-main span{color:#fde047;font-size:20px;}",

        ".cs-wallet-card{width:100%;max-width:410px;background:linear-gradient(180deg,#2a0d1b,#140710);border:1.5px solid #fb7185;border-radius:14px;padding:9px 14px;display:flex;align-items:center;gap:12px;box-shadow:0 8px 24px rgba(0,0,0,0.5);flex-shrink:0;}",
        ".cs-wallet-icon{width:40px;height:32px;border-radius:8px;background:linear-gradient(135deg,#e11d48,#881337);border:1.5px solid #fda4af;display:flex;align-items:center;justify-content:center;font-size:17px;flex-shrink:0;}",
        ".cs-wallet-lbl{font-size:12px;color:#fecdd3;font-weight:700;}",
        ".cs-wallet-amt{font-size:20px;font-weight:900;color:#facc15;margin-top:1px;}",

        ".cs-rule-banner{position:relative;width:100%;max-width:410px;height:32px;background:linear-gradient(90deg,rgba(225,29,72,0.25),rgba(250,204,21,0.22),rgba(225,29,72,0.25));border:1px solid rgba(253,224,71,0.55);border-radius:10px;overflow:hidden;display:flex;align-items:center;flex-shrink:0;}",
        ".cs-ticker-track{display:inline-block;white-space:nowrap;font-size:13px;font-weight:900;color:#fde047;letter-spacing:0.4px;will-change:transform;animation:csSlideLeftToRight 16s linear infinite;}",
        "@keyframes csSlideLeftToRight{0%{transform:translateX(-100%);}100%{transform:translateX(100vw);}}",

        ".cs-machine{position:relative;width:100%;max-width:380px;background:linear-gradient(180deg,#290b18,#14060d);border:2px solid #f59e0b;border-radius:20px;padding:10px;box-shadow:0 0 25px rgba(244,63,94,0.25),0 14px 28px rgba(0,0,0,0.65);flex-shrink:0;}",
        ".cs-reels{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;}",
        ".cs-reel{position:relative;height:104px;background:radial-gradient(circle at center,#25111b,#0d060b);border:2px solid #fbbf24;border-radius:14px;display:flex;align-items:center;justify-content:center;box-shadow:inset 0 4px 12px rgba(0,0,0,0.55);user-select:none;overflow:hidden;padding:0;}",
        ".cs-reel.dropping{border-color:#fde047;box-shadow:0 0 14px rgba(250,204,21,0.4),inset 0 4px 12px rgba(0,0,0,0.65);}",
        ".cs-reel.landed{animation:csDropBounce 0.24s cubic-bezier(0.22,1.25,0.36,1);}",
        "@keyframes csDropBounce{0%{transform:translateY(-14px) scale(0.96);}65%{transform:translateY(3px) scale(1.02);}100%{transform:translateY(0) scale(1);}}",

        "#csTripleWinBox{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);z-index:20;display:none;flex-direction:column;align-items:center;justify-content:center;min-width:176px;padding:10px 18px;border-radius:14px;border:2px solid #fff3a1;background:radial-gradient(circle at top,#5c3a04,#211302 80%);animation:csGoldShinePulse 0.85s ease-in-out infinite;pointer-events:none;}",
        ".cs-triple-lbl{font-size:11px;font-weight:900;color:#fde047;letter-spacing:0.8px;}",
        ".cs-triple-num{font-size:28px;font-weight:900;color:#fff7b2;line-height:1.15;text-shadow:0 0 14px rgba(255,230,109,0.95);font-variant-numeric:tabular-nums;}",
        ".cs-triple-unit{font-size:12px;font-weight:900;color:#facc15;margin-top:1px;}",
        "@keyframes csGoldShinePulse{0%,100%{box-shadow:0 0 18px rgba(250,204,21,0.75),0 0 38px rgba(245,158,11,0.55);}50%{box-shadow:0 0 30px rgba(255,243,161,1),0 0 58px rgba(250,204,21,0.85);}}",

        ".cs-drop-stack{position:relative;width:100%;height:100%;overflow:hidden;}",
        ".cs-drop-item{position:absolute;inset:0;width:100%;height:100%;display:flex;align-items:center;justify-content:center;animation:csFullDrop 0.24s linear infinite;}",
        ".cs-drop-item:nth-child(2){animation-delay:-0.12s;}",
        "@keyframes csFullDrop{0%{transform:translateY(-100%);opacity:0.75;}50%{opacity:1;}100%{transform:translateY(100%);opacity:0.75;}}",

        ".cs-land-item,.cs-idle-item{display:flex;align-items:center;justify-content:center;width:100%;height:100%;overflow:hidden;}",
        ".cs-sym-img{width:112%;height:112%;max-width:none;object-fit:cover;display:block;filter:drop-shadow(0 3px 6px rgba(0,0,0,0.55));}",
        ".cs-sym-emoji{font-size:52px;line-height:1;}",

        ".cs-status-txt{display:none;margin-top:10px;text-align:center;font-size:14px;font-weight:900;color:#4ade80;min-height:18px;}",
        ".cs-status-txt.show{display:block;}",
        ".cs-status-txt.lose{color:#fda4af;}",

        ".cs-controls{width:100%;max-width:410px;display:flex;flex-direction:column;gap:8px;flex-shrink:0;}",
        ".cs-bet-bar{display:flex;align-items:center;justify-content:space-between;background:rgba(30,10,20,0.85);border:1px solid rgba(251,113,133,0.4);border-radius:12px;padding:7px 12px;}",
        ".cs-bet-btn{width:34px;height:34px;border-radius:10px;border:1px solid #fda4af;background:#881337;color:#fff;font-size:18px;font-weight:900;cursor:pointer;}",
        ".cs-bet-info{text-align:center;}",
        ".cs-bet-lbl{font-size:11px;color:#fecdd3;}",
        "#csBetAmount{font-size:16px;font-weight:900;color:#fde047;}",

        ".cs-chips-grid{display:grid;grid-template-columns:repeat(5,1fr);gap:5px;}",
        ".cs-chip-btn{padding:6px 2px;border-radius:8px;border:1px solid rgba(251,113,133,0.45);background:rgba(42,13,27,0.9);color:#fecdd3;font-size:11px;font-weight:800;cursor:pointer;}",
        ".cs-chip-btn.active{background:linear-gradient(180deg,#f59e0b,#b45309);color:#fff;border-color:#fde047;}",

        "#csSpinBtn{width:100%;height:48px;border-radius:14px;border:2px solid #fde047;background:linear-gradient(180deg,#f43f5e,#9f1239);color:#fff;font-size:17px;font-weight:900;letter-spacing:1px;cursor:pointer;box-shadow:0 6px 0 #680a24,0 12px 24px rgba(0,0,0,0.5);}",
        "#csSpinBtn:active{transform:translateY(3px);}",
        "#csSpinBtn:disabled{opacity:0.65;cursor:not-allowed;}",

        ".cs-hist-box{width:100%;max-width:410px;background:rgba(24,8,16,0.9);border:1px solid rgba(251,113,133,0.35);border-radius:12px;padding:10px 12px;box-sizing:border-box;flex-shrink:0;}",
        ".cs-hist-title{font-size:13px;font-weight:900;color:#fde047;margin-bottom:8px;border-bottom:1px solid rgba(251,113,133,0.2);padding-bottom:5px;}",
        ".cs-hist-list{max-height:130px;overflow-y:auto;display:flex;flex-direction:column;gap:5px;}",
        ".cs-hist-row{display:flex;justify-content:space-between;align-items:center;background:rgba(59,10,30,0.65);padding:6px 10px;border-radius:8px;font-size:12px;}",
        ".cs-hist-win{font-weight:900;color:#4ade80;}",
        ".cs-hist-lose{font-weight:700;color:#fda4af;}",
        ".cs-hist-time{color:#cbd5e1;font-size:11px;}",
        ".cs-hist-empty{text-align:center;color:#fda4af;font-size:12px;padding:10px 0;}"
      ].join("");
      document.head.appendChild(st);
    }

    if (!document.getElementById("csLoadingOverlay")) {
      var ld = document.createElement("div");
      ld.id = "csLoadingOverlay";
      ld.innerHTML =
        '<div class="cs-load-title">ချယ်ရီSlot</div>' +
        '<div class="cs-load-sub">ဂိမ်းမျက်နှာပြင် ဖွင့်နေပါသည်...</div>' +
        '<div class="cs-load-bar"><div class="cs-load-fill" id="csLoadFill"></div></div>' +
        '<div class="cs-load-pct" id="csLoadPct">1%</div>';
      document.body.appendChild(ld);
    }

    if (!document.getElementById("csScreenOverlay")) {
      var chipsHtml = BET_OPTIONS.map(function (amt, i) {
        return '<button type="button" class="cs-chip-btn" data-idx="' + i + '">' + amt + '</button>';
      }).join("");

      var scr = document.createElement("div");
      scr.id = "csScreenOverlay";
      scr.innerHTML =
        '<div class="cs-topbar">' +
        '  <div class="cs-top-left">' +
        '    <button type="button" class="cs-back-btn" id="csBackBtn">&lt;</button>' +
        '    <div>' +
        '      <div class="cs-title-eng">CHERRY SLOT</div>' +
        '      <div class="cs-title-mm">ချယ်ရီSlot</div>' +
        '    </div>' +
        '  </div>' +
        '  <div class="cs-badge"> 3x REEL</div>' +
        '</div>' +
        '<div class="cs-promo-wrap" id="csPromoBanner"></div>' +
        '<div class="cs-wallet-card">' +
        '  <div class="cs-wallet-icon">🍒</div>' +
        '  <div>' +
        '    <div class="cs-wallet-lbl">လက်ကျန်ငွေ</div>' +
        '    <div class="cs-wallet-amt" id="csWalletAmount">0 ကျပ်</div>' +
        '  </div>' +
        '</div>' +
        '<div class="cs-rule-banner">' +
        '  <span class="cs-ticker-track" id="csTickerTrack"></span>' +
        '</div>' +
        '<div class="cs-machine">' +
        '  <div class="cs-reels">' +
        '    <div class="cs-reel" id="csReel1"></div>' +
        '    <div class="cs-reel" id="csReel2"></div>' +
        '    <div class="cs-reel" id="csReel3"></div>' +
        '  </div>' +
        '  <div id="csTripleWinBox">' +
        '    <div class="cs-triple-lbl">၃ လုံးတူ အထူးဆု</div>' +
        '    <div class="cs-triple-num" id="csTripleWinNum">0</div>' +
        '    <div class="cs-triple-unit">ကျပ်</div>' +
        '  </div>' +
        '  <div class="cs-status-txt" id="csStatusTxt"></div>' +
        '</div>' +
        '<div class="cs-controls">' +
        '  <div class="cs-bet-bar">' +
        '    <button type="button" class="cs-bet-btn" id="csBetMinus">-</button>' +
        '    <div class="cs-bet-info">' +
        '      <div class="cs-bet-lbl">လောင်းကြေး</div>' +
        '      <div id="csBetAmount">100 ကျပ်</div>' +
        '    </div>' +
        '    <button type="button" class="cs-bet-btn" id="csBetPlus">+</button>' +
        '  </div>' +
        '  <div class="cs-chips-grid">' + chipsHtml + '</div>' +
        '  <button type="button" id="csSpinBtn">SPIN</button>' +
        '</div>' +
        '<div class="cs-hist-box">' +
        '  <div class="cs-hist-title">ချယ်ရီSlot မှတ်တမ်းများ</div>' +
        '  <div class="cs-hist-list" id="csHistoryList"></div>' +
        '</div>';
      document.body.appendChild(scr);

      setReelDisplay(document.getElementById("csReel1"), SYMBOLS[0], "idle");
      setReelDisplay(document.getElementById("csReel2"), SYMBOLS[1], "idle");
      setReelDisplay(document.getElementById("csReel3"), SYMBOLS[0], "idle");

      refreshTicker();
      updateBetUI();
      startPromoSlideshow();
      renderHistory();

      document.getElementById("csBackBtn").addEventListener("click", function (e) {
        e.preventDefault();
        e.stopPropagation();
        if (isSpinning) return;
        userClosedScreen = true;
        screenOpen = false;
        isEntering = false;
        hideImportant(scr);
      });

      document.getElementById("csBetMinus").addEventListener("click", function (e) {
        e.preventDefault();
        e.stopPropagation();
        if (isSpinning) return;
        betIndex = (betIndex - 1 + BET_OPTIONS.length) % BET_OPTIONS.length;
        updateBetUI();
      });

      document.getElementById("csBetPlus").addEventListener("click", function (e) {
        e.preventDefault();
        e.stopPropagation();
        if (isSpinning) return;
        betIndex = (betIndex + 1) % BET_OPTIONS.length;
        updateBetUI();
      });

      scr.querySelectorAll(".cs-chip-btn").forEach(function (btn) {
        btn.addEventListener("click", function (e) {
          e.preventDefault();
          e.stopPropagation();
          if (isSpinning) return;
          var idx = Number(btn.getAttribute("data-idx"));
          if (!Number.isNaN(idx) && BET_OPTIONS[idx] !== undefined) {
            betIndex = idx;
            updateBetUI();
          }
        });
      });

      document.getElementById("csSpinBtn").addEventListener("click", function (e) {
        e.preventDefault();
        e.stopPropagation();
        spinCherrySlot();
      });
    }
  }

  function randomSymbol() {
    return SYMBOLS[Math.floor(Math.random() * SYMBOLS.length)];
  }

  function pickDistinctSymbol(excludeKeys) {
    var pool = SYMBOLS.filter(function (s) {
      return excludeKeys.indexOf(s.key) === -1;
    });
    if (!pool.length) return randomSymbol();
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function spinCherrySlot() {
    if (isSpinning) return;
    var bet = BET_OPTIONS[betIndex] || 100;
    var bal = getBalance();
    if (bal < bet) {
      alert("လက်ကျန်ငွေ မလုံလောက်ပါ");
      return;
    }

    isSpinning = true;
    hideTripleWinBox();
    var spinBtn = document.getElementById("csSpinBtn");
    var statusTxt = document.getElementById("csStatusTxt");
    var r1 = document.getElementById("csReel1");
    var r2 = document.getElementById("csReel2");
    var r3 = document.getElementById("csReel3");

    if (spinBtn) spinBtn.disabled = true;
    if (statusTxt) {
      statusTxt.classList.remove("show", "lose");
      statusTxt.style.display = "none";
      statusTxt.textContent = "";
    }
    setBalance(Math.max(0, bal - bet));

    var s1, s2, s3;
    var rollPct = Math.random() * 100;
    if (rollPct >= 90) {
      var tripleSym = randomSymbol();
      s1 = tripleSym;
      s2 = tripleSym;
      s3 = tripleSym;
    } else if (rollPct >= 60) {
      var pairSym = randomSymbol();
      var oddSym = pickDistinctSymbol([pairSym.key]);
      var oddPos = Math.floor(Math.random() * 3);
      var arr = [pairSym, pairSym, pairSym];
      arr[oddPos] = oddSym;
      s1 = arr[0];
      s2 = arr[1];
      s3 = arr[2];
    } else {
      s1 = randomSymbol();
      s2 = pickDistinctSymbol([s1.key]);
      s3 = pickDistinctSymbol([s1.key, s2.key]);
    }

    var reel1Done = false;
    var reel2Done = false;
    var reel3Done = false;

    var dropTimer = setInterval(function () {
      if (statusTxt && statusTxt.textContent !== "") {
        statusTxt.textContent = "";
        statusTxt.style.display = "none";
      }
      if (!reel1Done) setReelDisplay(r1, randomSymbol(), "dropping");
      if (!reel2Done) setReelDisplay(r2, randomSymbol(), "dropping");
      if (!reel3Done) setReelDisplay(r3, randomSymbol(), "dropping");
    }, 120);

    setTimeout(function () {
      reel1Done = true;
      setReelDisplay(r1, s1, "landed");
    }, 650);

    setTimeout(function () {
      reel2Done = true;
      setReelDisplay(r2, s2, "landed");
    }, 1250);

    setTimeout(function () {
      reel3Done = true;
      clearInterval(dropTimer);
      setReelDisplay(r3, s3, "landed");

      var winAmt = 0;
      var isTriple = s1.key === s2.key && s2.key === s3.key;
      if (isTriple) {
        winAmt = bet * 5;
      } else if (s1.key === s2.key || s2.key === s3.key || s1.key === s3.key) {
        winAmt = Math.round(bet * 1.5);
      }

      if (winAmt > 0) {
        setBalance(getBalance() + winAmt);
        if (isTriple) {
          showTripleWinRoll(winAmt);
        }
        if (statusTxt) {
          statusTxt.classList.remove("lose");
          statusTxt.classList.add("show");
          statusTxt.style.display = "block";
          statusTxt.textContent = "ဂုဏ်ယူပါတယ်! +" + winAmt.toLocaleString("en-US") + " ကျပ် ရရှိပါသည်";
        }
      } else {
        if (statusTxt) {
          statusTxt.classList.remove("show");
          statusTxt.classList.add("lose", "show");
          statusTxt.style.display = "block";
          statusTxt.textContent = "ဒီတစ်ကြိမ် ဆုမပေါက်ပါ - ထပ်လှည့်ကြည့်ပါ";
        }
      }

      var list = loadHistory();
      list.unshift({
        bet: bet,
        win: winAmt,
        time: formatTimeNow()
      });
      saveHistory(list);
      renderHistory();

      isSpinning = false;
      if (spinBtn) spinBtn.disabled = false;
    }, 2150);
  }

  function openCherryScreenNow() {
    ensureCherryUI();
    refreshTicker();
    startPromoSlideshow();
    setBalance(getBalance());
    updateBetUI();
    renderHistory();
    userClosedScreen = false;
    screenOpen = true;
    isEntering = false;
    var ld = document.getElementById("csLoadingOverlay");
    var scr = document.getElementById("csScreenOverlay");
    hideImportant(ld);
    showFlexImportant(scr);
  }

  function start1To100ThenOpenCherry() {
    var now = Date.now();
    if (isEntering || (screenOpen && now - lastOpenTs < 600)) return;
    isEntering = true;
    userClosedScreen = false;
    lastOpenTs = now;

    ensureCherryUI();
    refreshTicker();
    startPromoSlideshow();

    var ld = document.getElementById("csLoadingOverlay");
    var fill = document.getElementById("csLoadFill");
    var pct = document.getElementById("csLoadPct");
    var scr = document.getElementById("csScreenOverlay");

    hideImportant(scr);
    if (!ld) {
      openCherryScreenNow();
      return;
    }

    var count = 1;
    if (fill) fill.style.width = "1%";
    if (pct) pct.textContent = "1%";
    showFlexImportant(ld);

    var timer = setInterval(function () {
      count += 2;
      if (count >= 100) count = 100;
      if (fill) fill.style.width = count + "%";
      if (pct) pct.textContent = count + "%";

      if (count >= 100) {
        clearInterval(timer);
        setTimeout(function () {
          openCherryScreenNow();
        }, 180);
      }
    }, 25);
  }

  function bindClickable(el) {
    if (!el || el.dataset.csBound === "1") return;
    el.dataset.csBound = "1";
    el.style.cursor = "pointer";
    el.style.pointerEvents = "auto";
    el.style.position = "relative";
    el.style.zIndex = "25";

    function onTrigger(e) {
      if (e) {
        e.preventDefault();
        e.stopPropagation();
        if (typeof e.stopImmediatePropagation === "function") {
          e.stopImmediatePropagation();
        }
      }
      start1To100ThenOpenCherry();
    }

    el.addEventListener("click", onTrigger, true);
    el.addEventListener("pointerdown", onTrigger, true);
  }

  function applyCard1() {
    var grid = document.getElementById("yd245SixGamesGrid");
    if (grid) {
      var card = grid.querySelector('[data-slot="1"]');
      if (card) {
        var footer = card.querySelector(".yd245-six-footer");
        if (footer && footer.textContent !== "ချယ်ရီSlot") {
          footer.textContent = "ချယ်ရီSlot";
          footer.style.fontSize = "10px";
          footer.style.padding = "5px 3px";
        }
        bindClickable(card);
      }
    }

    var cherryCard = document.getElementById("yd245CherrySlotCard") || document.querySelector('[data-game="cherry-slot"]');
    if (cherryCard) {
      bindClickable(cherryCard);
    }

    var slotGrid = document.getElementById("yd245SlotGamesGrid");
    if (slotGrid) {
      var cards = slotGrid.children;
      if (cards && cards.length > 0) {
        bindClickable(cards[0]);
      }
      for (var i = 0; i < cards.length; i++) {
        var txt = (cards[i].textContent || "").trim();
        if (txt.indexOf("ချယ်ရီ") !== -1 || txt.toLowerCase().indexOf("cherry") !== -1) {
          bindClickable(cards[i]);
        }
      }
    }

    var lobbySlotCards = document.querySelectorAll("#yd245LobbySlotGrid .yd245-10slot-card");
    if (lobbySlotCards && lobbySlotCards.length > 0) {
      bindClickable(lobbySlotCards[0]);
    }

    if (screenOpen && !userClosedScreen) {
      var scr = document.getElementById("csScreenOverlay");
      if (!scr || scr.style.display !== "flex") {
        openCherryScreenNow();
      }
    }
  }

  window.openCherrySlot = start1To100ThenOpenCherry;

  applyCard1();
  setInterval(applyCard1, 200);
})();
