(function () {
  var BET_OPTIONS = [100, 200, 300, 500, 1000, 1500, 2000, 5000, 10000];
  var HISTORY_KEY = "yd245_slot6_history_v1";

  var TEN_SLOTS = [
    { slot: 1,  title: "ချယ်ရီSlot",          sub: "စလော့ဂိမ်း ၁" },
    { slot: 2,  title: "ကံကောင်းခြင်းဆုလဒ်",  sub: "စလော့ဂိမ်း ၂" },
    { slot: 3,  title: "ကျွဲဂိမ်း",            sub: "စလော့ဂိမ်း ၃" },
    { slot: 4,  title: "စလော့ဂိမ်း ၄",        sub: "ဂိမ်း ၄" },
    { slot: 5,  title: "စလော့ဂိမ်း ၅",        sub: "ဂိမ်း ၅" },
    { slot: 6,  title: "၃ လုံးတူ စလော့",       sub: "စလော့ဂိမ်း ၆" },
    { slot: 7,  title: "စလော့ဂိမ်း ၇",        sub: "ဂိမ်း ၇" },
    { slot: 8,  title: "စလော့ဂိမ်း ၈",        sub: "ဂိမ်း ၈" },
    { slot: 9,  title: "စလော့ဂိမ်း ၉",        sub: "ဂိမ်း ၉" },
    { slot: 10, title: "စလော့ဂိမ်း ၁၀",       sub: "ဂိမ်း ၁၀" }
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
      emoji: "7️⃣"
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
  var promoTimer = null;
  var promoIdx = 0;
  var cachedSlides = [];
  var lockedHubCard = null;
  var kaLoadedSrc = "";
  var kaLoadFailed = false;

  function killFishOverlay() {
    ["s6FuFishModal", "s6OneToHundredLoader"].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) {
        el.style.setProperty("display", "none", "important");
      }
    });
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
    var box = document.getElementById("s6HistoryList");
    if (!box) return;
    var list = loadHistory();
    if (!list.length) {
      box.innerHTML = '<div class="s6-hist-empty">မှတ်တမ်း မရှိသေးပါ</div>';
      return;
    }
    box.innerHTML = list.map(function (item) {
      var amt = Number(item.win || 0);
      var label = amt > 0
        ? "+" + amt.toLocaleString("en-US") + " ကျပ်"
        : "ဆုမပေါက်ပါ (" + Number(item.bet || 0).toLocaleString("en-US") + " ကျပ်)";
      var cls = amt > 0 ? "s6-hist-win" : "s6-hist-lose";
      return (
        '<div class="s6-hist-row">' +
        '  <span class="' + cls + '">' + label + '</span>' +
        '  <span class="s6-hist-time">' + String(item.time || "") + '</span>' +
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
        im.closest("#s6ScreenOverlay") ||
        im.closest("#s6LoadingOverlay") ||
        im.closest("#csScreenOverlay") ||
        im.closest("#csLoadingOverlay") ||
        im.closest("#lwScreenOverlay") ||
        im.closest("#lwLoadingOverlay") ||
        im.closest("#yd245SixGamesGrid") ||
        im.closest("#yd245TenSlotScreen")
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
    var wrap = document.getElementById("s6PromoBanner");
    if (!wrap) return;
    var list = scanLobbyBanners();

    if (list.length > 0) {
      if (promoIdx >= list.length) promoIdx = 0;
      var currentSrc = list[promoIdx];
      wrap.innerHTML =
        '<div class="s6-promo-slide-box">' +
        '  <img src="' + currentSrc + '" alt="ကြော်ငြာ" class="s6-promo-img" />' +
        '  <div class="s6-promo-count">' + (promoIdx + 1) + ' / ' + list.length + '</div>' +
        '</div>';
    } else {
      var fallbacks = [
        '<div class="s6-promo-fallback"><div class="s6-promo-top">YD245 LOTTERY</div><div class="s6-promo-main">နေ့စဉ် ဘောနပ်စ် <span>4%</span> အထိ</div></div>',
        '<div class="s6-promo-fallback s6-promo-alt"><div class="s6-promo-top">SLOT GAME စုစည်း</div><div class="s6-promo-main">၃ လုံးတူ <span>5ဆ</span> အထိ ရယူပါ</div></div>'
      ];
      var fIdx = promoIdx % fallbacks.length;
      wrap.innerHTML =
        '<div class="s6-promo-slide-box">' +
        fallbacks[fIdx] +
        '  <div class="s6-promo-count">' + (fIdx + 1) + ' / ' + fallbacks.length + '</div>' +
        '</div>';
    }
  }

  function startPromoSlideshow() {
    if (promoTimer) clearInterval(promoTimer);
    promoIdx = 0;
    renderCurrentPromoSlide();
    promoTimer = setInterval(function () {
      var scr = document.getElementById("s6ScreenOverlay");
      if (!scr || scr.style.display === "none") return;
      promoIdx++;
      renderCurrentPromoSlide();
    }, 3000);
  }

  function getBalance() {
    if (typeof window.currentUserUnit === "number" && !Number.isNaN(window.currentUserUnit)) {
      return Number(window.currentUserUnit);
    }
    var uEl = document.getElementById("userUnit");
    if (uEl && uEl.textContent) {
      var n = parseFloat(String(uEl.textContent).replace(/[^0-9.-]/g, ""));
      if (!Number.isNaN(n)) return n;
    }
    return 0;
  }

  function setBalance(val) {
    var clean = Math.max(0, Number(Number(val || 0).toFixed(2)));
    window.currentUserUnit = clean;
    if (typeof window.saveUserData === "function") {
      try { window.saveUserData(); } catch (e) {}
    }
    if (typeof window.updateUnitsDisplay === "function") {
      try { window.updateUnitsDisplay(); } catch (e) {}
    }
    var fmt = "K" + clean.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    ["userUnit", "wingoBalance", "likegoBalance", "meModalUnit"].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.textContent = fmt;
    });
    var s6Bal = document.getElementById("s6WalletAmount");
    if (s6Bal) {
      s6Bal.textContent = clean.toLocaleString("en-US") + " ကျပ်";
    }
  }

  function updateBetUI() {
    var betVal = BET_OPTIONS[betIndex] || 100;
    var el = document.getElementById("s6BetAmount");
    if (el) el.textContent = betVal.toLocaleString("en-US") + " ကျပ်";

    var chips = document.querySelectorAll(".s6-chip-btn");
    for (var i = 0; i < chips.length; i++) {
      var idx = Number(chips[i].getAttribute("data-idx"));
      if (idx === betIndex) {
        chips[i].classList.add("active");
      } else {
        chips[i].classList.remove("active");
      }
    }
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
      '<img src="' + first + '" data-fallbacks="' + rest + '" data-fbStep="0" alt="' + sym.key + '" class="s6-sym-img" ' +
      'onerror="' +
      'var arr=(this.dataset.fallbacks||\'\').split(\'|\').filter(Boolean);' +
      'var step=Number(this.dataset.fbStep||0);' +
      'if(step<arr.length){this.dataset.fbStep=String(step+1);this.src=arr[step];}' +
      'else{this.style.display=\'none\';var sp=this.nextElementSibling;if(sp)sp.style.display=\'inline\';}" />' +
      '<span class="s6-sym-emoji" style="display:none;">' + sym.emoji + '</span>'
    );
  }

  function setReelDisplay(reelEl, sym, mode) {
    if (!reelEl) return;
    reelEl.classList.remove("dropping", "landed");

    if (mode === "dropping") {
      reelEl.classList.add("dropping");
      reelEl.innerHTML =
        '<div class="s6-drop-stack">' +
        '  <div class="s6-drop-item">' + symbolHtml(randomSymbol()) + '</div>' +
        '  <div class="s6-drop-item">' + symbolHtml(sym) + '</div>' +
        '</div>';
    } else if (mode === "landed") {
      reelEl.classList.add("landed");
      reelEl.innerHTML = '<div class="s6-land-item">' + symbolHtml(sym) + '</div>';
    } else {
      reelEl.innerHTML = '<div class="s6-idle-item">' + symbolHtml(sym) + '</div>';
    }
  }

  function ensureSlot6UI() {
    if (!document.getElementById("s6ModalStyle")) {
      var st = document.createElement("style");
      st.id = "s6ModalStyle";
      st.textContent = [
        "#s6LoadingOverlay{position:fixed;inset:0;z-index:2147483647;display:none;flex-direction:column;align-items:center;justify-content:center;background:radial-gradient(circle at top,#3b0d1e,#09050d 78%);color:#fff;font-family:sans-serif;}",
        ".s6-load-title{font-size:23px;font-weight:900;color:#fda4af;margin-bottom:8px;letter-spacing:1px;}",
        ".s6-load-sub{font-size:13px;color:#fecdd3;margin-bottom:18px;}",
        ".s6-load-bar{width:76%;max-width:300px;height:12px;background:rgba(255,255,255,0.14);border-radius:999px;overflow:hidden;border:1px solid rgba(251,113,133,0.6);}",
        ".s6-load-fill{height:100%;width:0%;background:linear-gradient(90deg,#fb7185,#facc15);transition:width 0.04s linear;}",
        ".s6-load-pct{margin-top:10px;font-size:18px;font-weight:900;color:#fde047;}",

        "#s6ScreenOverlay{position:fixed;inset:0;z-index:2147483646;display:none;flex-direction:column;align-items:center;background:radial-gradient(circle at 50% 20%,#4c0519,#1a0612 58%,#07040a 100%);color:#fff;font-family:sans-serif;padding:10px 14px 22px;box-sizing:border-box;overflow-y:auto;gap:10px;}",
        ".s6-topbar{width:100%;max-width:440px;display:flex;align-items:center;justify-content:space-between;flex-shrink:0;}",
        ".s6-top-left{display:flex;align-items:center;gap:10px;}",
        ".s6-back-btn{width:36px;height:36px;border-radius:50%;border:1.5px solid rgba(253,164,175,0.5);background:rgba(30,10,20,0.8);color:#ffe4e6;font-size:20px;font-weight:900;display:flex;align-items:center;justify-content:center;cursor:pointer;}",
        ".s6-title-eng{font-size:10px;font-weight:800;color:#fda4af;letter-spacing:1.2px;}",
        ".s6-title-mm{font-size:19px;font-weight:900;color:#fff1f2;}",
        ".s6-badge{padding:5px 10px;border-radius:999px;background:rgba(225,29,72,0.25);border:1px solid rgba(251,113,133,0.5);color:#fda4af;font-size:11px;font-weight:800;}",

        ".s6-promo-wrap{width:100%;max-width:410px;border-radius:14px;overflow:hidden;border:1.5px solid rgba(250,204,21,0.55);box-shadow:0 8px 20px rgba(0,0,0,0.45);flex-shrink:0;}",
        ".s6-promo-slide-box{position:relative;background:#1b0610;}",
        ".s6-promo-img{width:100%;height:102px;object-fit:cover;display:block;}",
        ".s6-promo-count{position:absolute;right:8px;bottom:6px;background:rgba(0,0,0,0.65);color:#fde047;font-size:10px;font-weight:800;padding:2px 7px;border-radius:999px;}",
        ".s6-promo-fallback{background:linear-gradient(90deg,#065f46,#047857,#0f766e);padding:12px 14px;text-align:center;}",
        ".s6-promo-fallback.s6-promo-alt{background:linear-gradient(90deg,#881337,#be123c,#9f1239);}",
        ".s6-promo-top{font-size:11px;font-weight:800;color:#fde047;letter-spacing:1px;}",
        ".s6-promo-main{font-size:16px;font-weight:900;color:#ffffff;margin-top:2px;}",
        ".s6-promo-main span{color:#fde047;font-size:20px;}",

        ".s6-wallet-card{width:100%;max-width:410px;background:linear-gradient(180deg,#2a0d1b,#140710);border:1.5px solid #fb7185;border-radius:14px;padding:9px 14px;display:flex;align-items:center;gap:12px;box-shadow:0 8px 24px rgba(0,0,0,0.5);flex-shrink:0;}",
        ".s6-wallet-icon{width:40px;height:32px;border-radius:8px;background:linear-gradient(135deg,#e11d48,#881337);border:1.5px solid #fda4af;display:flex;align-items:center;justify-content:center;font-size:17px;flex-shrink:0;}",
        ".s6-wallet-lbl{font-size:12px;color:#fecdd3;font-weight:700;}",
        ".s6-wallet-amt{font-size:20px;font-weight:900;color:#facc15;margin-top:1px;}",

        ".s6-rule-banner{width:100%;max-width:410px;text-align:center;background:linear-gradient(90deg,rgba(225,29,72,0.25),rgba(250,204,21,0.22),rgba(225,29,72,0.25));border:1px solid rgba(253,224,71,0.55);border-radius:10px;padding:6px 10px;font-size:14px;font-weight:900;color:#fde047;letter-spacing:0.5px;flex-shrink:0;}",

        ".s6-machine{width:100%;max-width:380px;background:linear-gradient(180deg,#290b18,#14060d);border:2px solid #f59e0b;border-radius:20px;padding:10px;box-shadow:0 0 25px rgba(244,63,94,0.25),0 14px 28px rgba(0,0,0,0.65);flex-shrink:0;}",
        ".s6-reels{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;}",
        ".s6-reel{position:relative;height:112px;background:radial-gradient(circle at center,#25111b,#0d060b);border:2px solid #fbbf24;border-radius:14px;display:flex;align-items:center;justify-content:center;box-shadow:inset 0 4px 12px rgba(0,0,0,0.55);user-select:none;overflow:hidden;padding:0;}",
        ".s6-reel.dropping{border-color:#fde047;box-shadow:0 0 14px rgba(250,204,21,0.4),inset 0 4px 12px rgba(0,0,0,0.65);}",
        ".s6-reel.landed{animation:s6DropBounce 0.24s cubic-bezier(0.22,1.25,0.36,1);}",
        "@keyframes s6DropBounce{0%{transform:translateY(-14px) scale(0.96);}65%{transform:translateY(3px) scale(1.02);}100%{transform:translateY(0) scale(1);}}",

        ".s6-drop-stack{position:relative;width:100%;height:100%;overflow:hidden;}",
        ".s6-drop-item{position:absolute;inset:0;width:100%;height:100%;display:flex;align-items:center;justify-content:center;animation:s6FullDrop 0.24s linear infinite;}",
        ".s6-drop-item:nth-child(2){animation-delay:-0.12s;}",
        "@keyframes s6FullDrop{0%{transform:translateY(-100%);opacity:0.75;}50%{opacity:1;}100%{transform:translateY(100%);opacity:0.75;}}",

        ".s6-land-item,.s6-idle-item{display:flex;align-items:center;justify-content:center;width:100%;height:100%;overflow:hidden;}",
        ".s6-sym-img{width:145%;height:145%;max-width:none;object-fit:cover;display:block;filter:drop-shadow(0 3px 6px rgba(0,0,0,0.55));}",
        ".s6-sym-emoji{font-size:64px;line-height:1;}",

        ".s6-status-txt{display:none;margin-top:10px;text-align:center;font-size:14px;font-weight:900;color:#4ade80;min-height:18px;}",
        ".s6-status-txt.show{display:block;}",
        ".s6-status-txt.lose{color:#fda4af;}",

        ".s6-controls{width:100%;max-width:410px;display:flex;flex-direction:column;gap:8px;flex-shrink:0;}",
        ".s6-bet-bar{display:flex;align-items:center;justify-content:space-between;background:rgba(30,10,20,0.85);border:1px solid rgba(251,113,133,0.4);border-radius:12px;padding:7px 12px;}",
        ".s6-bet-btn{width:34px;height:34px;border-radius:10px;border:1px solid #fda4af;background:#881337;color:#fff;font-size:18px;font-weight:900;cursor:pointer;}",
        ".s6-bet-info{text-align:center;}",
        ".s6-bet-lbl{font-size:11px;color:#fecdd3;}",
        "#s6BetAmount{font-size:16px;font-weight:900;color:#fde047;}",

        ".s6-chips-grid{display:grid;grid-template-columns:repeat(5,1fr);gap:5px;}",
        ".s6-chip-btn{padding:6px 2px;border-radius:8px;border:1px solid rgba(251,113,133,0.45);background:rgba(42,13,27,0.9);color:#fecdd3;font-size:11px;font-weight:800;cursor:pointer;}",
        ".s6-chip-btn.active{background:linear-gradient(180deg,#f59e0b,#b45309);color:#fff;border-color:#fde047;}",

        "#s6SpinBtn{width:100%;height:48px;border-radius:14px;border:2px solid #fde047;background:linear-gradient(180deg,#f43f5e,#9f1239);color:#fff;font-size:17px;font-weight:900;letter-spacing:1px;cursor:pointer;box-shadow:0 6px 0 #680a24,0 12px 24px rgba(0,0,0,0.5);}",
        "#s6SpinBtn:active{transform:translateY(3px);}",
        "#s6SpinBtn:disabled{opacity:0.65;cursor:not-allowed;}",

        ".s6-hist-box{width:100%;max-width:410px;background:rgba(24,8,16,0.9);border:1px solid rgba(251,113,133,0.35);border-radius:12px;padding:10px 12px;box-sizing:border-box;flex-shrink:0;}",
        ".s6-hist-title{font-size:13px;font-weight:900;color:#fde047;margin-bottom:8px;border-bottom:1px solid rgba(251,113,133,0.2);padding-bottom:5px;}",
        ".s6-hist-list{max-height:130px;overflow-y:auto;display:flex;flex-direction:column;gap:5px;}",
        ".s6-hist-row{display:flex;justify-content:space-between;align-items:center;background:rgba(59,10,30,0.65);padding:6px 10px;border-radius:8px;font-size:12px;}",
        ".s6-hist-win{font-weight:900;color:#4ade80;}",
        ".s6-hist-lose{font-weight:700;color:#fda4af;}",
        ".s6-hist-time{color:#cbd5e1;font-size:11px;}",
        ".s6-hist-empty{text-align:center;color:#fda4af;font-size:12px;padding:10px 0;}"
      ].join("");
      document.head.appendChild(st);
    }

    if (!document.getElementById("s6LoadingOverlay")) {
      var ld = document.createElement("div");
      ld.id = "s6LoadingOverlay";
      ld.innerHTML =
        '<div class="s6-load-title">၃ လုံးတူ စလော့</div>' +
        '<div class="s6-load-sub">ဂိမ်းမျက်နှာပြင် ဖွင့်နေပါသည်...</div>' +
        '<div class="s6-load-bar"><div class="s6-load-fill" id="s6LoadFill"></div></div>' +
        '<div class="s6-load-pct" id="s6LoadPct">1%</div>';
      document.body.appendChild(ld);
    }

    if (!document.getElementById("s6ScreenOverlay")) {
      var chipsHtml = BET_OPTIONS.map(function (amt, i) {
        return '<button type="button" class="s6-chip-btn" data-idx="' + i + '">' + amt + '</button>';
      }).join("");

      var scr = document.createElement("div");
      scr.id = "s6ScreenOverlay";
      scr.innerHTML =
        '<div class="s6-topbar">' +
        '  <div class="s6-top-left">' +
        '    <button type="button" class="s6-back-btn" id="s6BackBtn">&lt;</button>' +
        '    <div>' +
        '      <div class="s6-title-eng">THREE SLOT • SLOT 6</div>' +
        '      <div class="s6-title-mm">၃ လုံးတူ စလော့</div>' +
        '    </div>' +
        '  </div>' +
        '  <div class="s6-badge">🎰 3x REEL</div>' +
        '</div>' +
        '<div class="s6-promo-wrap" id="s6PromoBanner"></div>' +
        '<div class="s6-wallet-card">' +
        '  <div class="s6-wallet-icon">🎰</div>' +
        '  <div>' +
        '    <div class="s6-wallet-lbl">လက်ကျန်ငွေ</div>' +
        '    <div class="s6-wallet-amt" id="s6WalletAmount">0 ကျပ်</div>' +
        '  </div>' +
        '</div>' +
        '<div class="s6-rule-banner">၃ လုံးတူ ၅ဆ ရ</div>' +
        '<div class="s6-machine">' +
        '  <div class="s6-reels">' +
        '    <div class="s6-reel" id="s6Reel1"></div>' +
        '    <div class="s6-reel" id="s6Reel2"></div>' +
        '    <div class="s6-reel" id="s6Reel3"></div>' +
        '  </div>' +
        '  <div class="s6-status-txt" id="s6StatusTxt"></div>' +
        '</div>' +
        '<div class="s6-controls">' +
        '  <div class="s6-bet-bar">' +
        '    <button type="button" class="s6-bet-btn" id="s6BetMinus">-</button>' +
        '    <div class="s6-bet-info">' +
        '      <div class="s6-bet-lbl">လောင်းကြေး</div>' +
        '      <div id="s6BetAmount">100 ကျပ်</div>' +
        '    </div>' +
        '    <button type="button" class="s6-bet-btn" id="s6BetPlus">+</button>' +
        '  </div>' +
        '  <div class="s6-chips-grid">' + chipsHtml + '</div>' +
        '  <button type="button" id="s6SpinBtn">SPIN</button>' +
        '</div>' +
        '<div class="s6-hist-box">' +
        '  <div class="s6-hist-title">၃ လုံးတူ စလော့ မှတ်တမ်းများ</div>' +
        '  <div class="s6-hist-list" id="s6HistoryList"></div>' +
        '</div>';
      document.body.appendChild(scr);

      setReelDisplay(document.getElementById("s6Reel1"), SYMBOLS[0], "idle");
      setReelDisplay(document.getElementById("s6Reel2"), SYMBOLS[1], "idle");
      setReelDisplay(document.getElementById("s6Reel3"), SYMBOLS[0], "idle");

      updateBetUI();
      startPromoSlideshow();
      renderHistory();

      document.getElementById("s6BackBtn").addEventListener("click", function (e) {
        e.preventDefault();
        e.stopPropagation();
        if (isSpinning) return;
        scr.style.display = "none";
      });

      document.getElementById("s6BetMinus").addEventListener("click", function (e) {
        e.preventDefault();
        e.stopPropagation();
        if (isSpinning) return;
        betIndex = (betIndex - 1 + BET_OPTIONS.length) % BET_OPTIONS.length;
        updateBetUI();
      });

      document.getElementById("s6BetPlus").addEventListener("click", function (e) {
        e.preventDefault();
        e.stopPropagation();
        if (isSpinning) return;
        betIndex = (betIndex + 1) % BET_OPTIONS.length;
        updateBetUI();
      });

      scr.querySelectorAll(".s6-chip-btn").forEach(function (btn) {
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

      document.getElementById("s6SpinBtn").addEventListener("click", function (e) {
        e.preventDefault();
        e.stopPropagation();
        spinSlot6();
      });
    }
  }

  // အနိုင်/အရှုံး ရာခိုင်နှုန်း စနစ်:
  // 3 လုံးတူ = 7% (roll < 0.07)
  // 2 လုံးတူ = 23% (0.07 <= roll < 0.30)
  // မနိုင်ဘူး (တစ်လုံးမှ မတူဘူး) = 70% (roll >= 0.30)
  function rollThreeReelsByOdds() {
    var roll = Math.random();

    if (roll < 0.07) {
      var tripleSym = randomSymbol();
      return [tripleSym, tripleSym, tripleSym];
    }

    if (roll < 0.30) {
      var pairSym = randomSymbol();
      var thirdSym = randomSymbol([pairSym.key]);
      var arr = [pairSym, pairSym, thirdSym];
      for (var i = arr.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1));
        var tmp = arr[i];
        arr[i] = arr[j];
        arr[j] = tmp;
      }
      return arr;
    }

    var firstSym = randomSymbol();
    var secondSym = randomSymbol([firstSym.key]);
    var thirdDistinctSym = randomSymbol([firstSym.key, secondSym.key]);
    return [firstSym, secondSym, thirdDistinctSym];
  }

  function spinSlot6() {
    if (isSpinning) return;
    var bet = BET_OPTIONS[betIndex] || 100;
    var bal = getBalance();
    if (bal < bet) {
      alert("လက်ကျန်ငွေ မလုံလောက်ပါ");
      return;
    }

    isSpinning = true;
    var spinBtn = document.getElementById("s6SpinBtn");
    var statusTxt = document.getElementById("s6StatusTxt");
    var r1 = document.getElementById("s6Reel1");
    var r2 = document.getElementById("s6Reel2");
    var r3 = document.getElementById("s6Reel3");

    if (spinBtn) spinBtn.disabled = true;
    if (statusTxt) {
      statusTxt.classList.remove("show", "lose");
      statusTxt.style.display = "none";
      statusTxt.textContent = "";
    }
    setBalance(bal - bet);

    var rolled = rollThreeReelsByOdds();
    var s1 = rolled[0];
    var s2 = rolled[1];
    var s3 = rolled[2];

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
      if (s1.key === s2.key && s2.key === s3.key) {
        winAmt = bet * 5;
      } else if (s1.key === s2.key || s2.key === s3.key || s1.key === s3.key) {
        winAmt = Math.round(bet * 1.5);
      }

      if (winAmt > 0) {
        setBalance(getBalance() + winAmt);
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

  function start1To100ThenOpenSlot6() {
    killFishOverlay();
    ensureSlot6UI();
    startPromoSlideshow();
    var ld = document.getElementById("s6LoadingOverlay");
    var fill = document.getElementById("s6LoadFill");
    var pct = document.getElementById("s6LoadPct");
    var scr = document.getElementById("s6ScreenOverlay");

    if (scr) scr.style.display = "none";
    if (!ld) return;

    var count = 1;
    if (fill) fill.style.width = "1%";
    if (pct) pct.textContent = "1%";
    ld.style.display = "flex";

    var timer = setInterval(function () {
      count += 2;
      if (count >= 100) count = 100;
      if (fill) fill.style.width = count + "%";
      if (pct) pct.textContent = count + "%";

      if (count >= 100) {
        clearInterval(timer);
        setTimeout(function () {
          ld.style.display = "none";
          setBalance(getBalance());
          updateBetUI();
          renderHistory();
          if (scr) scr.style.display = "flex";
        }, 180);
      }
    }, 25);
  }

  function ensureTenSlotScreen() {
    var wrap = document.getElementById("yd245TenSlotScreen");
    if (!wrap) {
      wrap = document.createElement("div");
      wrap.id = "yd245TenSlotScreen";
      wrap.style.cssText =
        "display:none;position:fixed;inset:0;z-index:2147483642;" +
        "background:radial-gradient(circle at top,#241807 0%,#0b0906 100%);" +
        "color:#ffffff;font-family:sans-serif;overflow-y:auto;padding:14px 12px 28px;box-sizing:border-box;";

      var cardsHtml = TEN_SLOTS.map(function (item) {
        return (
          '<button type="button" data-slot="' + item.slot + '" ' +
          'style="display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;' +
          'min-height:84px;padding:10px 8px;border-radius:12px;border:1px solid #eab308;' +
          'background:linear-gradient(180deg,#eab308 0%,#b45309 100%);color:#1a1003;' +
          'font-weight:900;cursor:pointer;box-shadow:0 4px 12px rgba(0,0,0,0.45);text-align:center;">' +
            '<span style="font-size:10px;padding:2px 7px;border-radius:999px;background:rgba(0,0,0,0.22);color:#fef08a;">SLOT ' + item.slot + '</span>' +
            '<span style="font-size:13px;line-height:1.25;">' + item.title + '</span>' +
            '<span style="font-size:10px;opacity:0.85;">' + item.sub + '</span>' +
          '</button>'
        );
      }).join("");

      wrap.innerHTML =
        '<div style="max-width:440px;margin:0 auto;">' +
          '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:14px;">' +
            '<button id="tsBackBtn" type="button" style="width:34px;height:34px;border-radius:50%;' +
            'border:1px solid #facc15;background:#1c1408;color:#fde047;font-size:16px;font-weight:900;cursor:pointer;">&lt;</button>' +
            '<div style="font-size:15px;font-weight:900;color:#fde047;">စလော့ဂိမ်းများ (၁၀ ကွက်)</div>' +
            '<div style="width:34px;"></div>' +
          '</div>' +
          '<div id="yd245TenSlotGrid" style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;">' +
            cardsHtml +
          '</div>' +
        '</div>';

      document.body.appendChild(wrap);

      document.getElementById("tsBackBtn").addEventListener("click", function () {
        wrap.style.setProperty("display", "none", "important");
      });
    }

    if (!wrap.getAttribute("data-ts-slot6-bound")) {
      wrap.setAttribute("data-ts-slot6-bound", "1");
      wrap.addEventListener("click", function (e) {
        var btn = e.target.closest("[data-slot]");
        if (!btn) return;
        var slotNum = Number(btn.getAttribute("data-slot"));
        if (slotNum === 6) {
          e.preventDefault();
          e.stopPropagation();
          if (typeof e.stopImmediatePropagation === "function") {
            e.stopImmediatePropagation();
          }
          start1To100ThenOpenSlot6();
        }
      }, true);
    }

    return wrap;
  }

  function openSlotHubScreen() {
    killFishOverlay();
    var scr = ensureTenSlotScreen();
    scr.style.setProperty("display", "block", "important");
    scr.style.setProperty("z-index", "2147483644", "important");
  }

  function applyKaSrc(img) {
    if (!img) return;
    if (kaLoadedSrc) {
      if (img.getAttribute("src") !== kaLoadedSrc) {
        img.src = kaLoadedSrc;
      }
      img.style.setProperty("display", "block", "important");
      return;
    }
    if (kaLoadFailed) {
      img.style.setProperty("display", "none", "important");
      return;
    }
    if (img.getAttribute("data-ka-loading") === "1") return;
    img.setAttribute("data-ka-loading", "1");

    var paths = ["ka.png/ka.png", "ka.png", "./ka.png"];
    var idx = 0;

    function tryNext() {
      if (idx >= paths.length) {
        img.removeAttribute("data-ka-loading");
        kaLoadFailed = true;
        img.style.setProperty("display", "none", "important");
        return;
      }
      var candidate = paths[idx++];
      img.onerror = function () {
        tryNext();
      };
      img.onload = function () {
        img.removeAttribute("data-ka-loading");
        kaLoadedSrc = candidate;
        img.style.setProperty("display", "block", "important");
      };
      img.src = candidate;
    }

    tryNext();
  }

  function styleAndBindBottomRightSlotHub(card) {
    if (!card) return;
    card.setAttribute("data-slot-hub-card", "1");
    card.removeAttribute("aria-disabled");

    var built = card.querySelector('[data-s6-hub-inner="1"]');
    if (!built) {
      while (card.firstChild) {
        card.removeChild(card.firstChild);
      }

      card.style.setProperty("position", "relative", "important");
      card.style.setProperty("overflow", "hidden", "important");
      card.style.setProperty("background-image", "none", "important");
      card.style.setProperty("background", "rgba(26, 15, 6, 0.95)", "important");
      card.style.setProperty("border", "1.5px solid #facc15", "important");
      card.style.setProperty("opacity", "1", "important");
      card.style.setProperty("cursor", "pointer", "important");
      card.style.setProperty("pointer-events", "auto", "important");
      card.style.setProperty("box-sizing", "border-box", "important");

      var wrap = document.createElement("div");
      wrap.setAttribute("data-s6-hub-inner", "1");
      wrap.style.cssText =
        "width:100%;height:100%;display:flex;flex-direction:column;" +
        "justify-content:space-between;pointer-events:none;font-family:sans-serif;" +
        "text-align:center;box-sizing:border-box;overflow:hidden;";

      var imgBox = document.createElement("div");
      imgBox.style.cssText =
        "flex:1 1 auto;min-height:0;width:100%;overflow:hidden;" +
        "display:flex;align-items:center;justify-content:center;background:#1c1106;";

      var img = document.createElement("img");
      img.setAttribute("data-s6-ka-img", "1");
      img.alt = "Slot game စုစည်း";
      img.style.cssText = "width:100%;height:100%;max-width:100%;max-height:100%;object-fit:cover;display:none;";
      imgBox.appendChild(img);
      applyKaSrc(img);

      var footer = document.createElement("div");
      footer.style.cssText =
        "flex:0 0 auto;padding:4px 4px;background:rgba(120, 53, 15, 0.96);color:#fef08a;" +
        "font-size:10px;font-weight:900;line-height:1.15;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;";
      footer.textContent = "Slot game စုစည်း";

      wrap.appendChild(imgBox);
      wrap.appendChild(footer);
      card.appendChild(wrap);
    } else {
      var existingImg = built.querySelector('[data-s6-ka-img="1"]');
      if (existingImg) applyKaSrc(existingImg);
    }

    if (!card.getAttribute("data-slot-hub-bound")) {
      card.setAttribute("data-slot-hub-bound", "1");
      ["click", "pointerdown", "mousedown", "touchstart"].forEach(function (evtName) {
        card.addEventListener(evtName, function (e) {
          if (evtName === "click") {
            e.preventDefault();
            e.stopPropagation();
            if (typeof e.stopImmediatePropagation === "function") {
              e.stopImmediatePropagation();
            }
            openSlotHubScreen();
          } else {
            e.stopPropagation();
            if (typeof e.stopImmediatePropagation === "function") {
              e.stopImmediatePropagation();
            }
          }
        }, true);
      });
    }
  }

  function syncBottomRightHubCard() {
    ensureTenSlotScreen();

    if (lockedHubCard && document.body.contains(lockedHubCard)) {
      styleAndBindBottomRightSlotHub(lockedHubCard);
      return;
    }

    var allEls = Array.from(document.querySelectorAll("button, div, a, li"));
    var candidates = [];

    allEls.forEach(function (el) {
      if (el.closest("#yd245TenSlotScreen, #yd245FiveSlotScreen, #yd245FiveFishScreen, #s6FuFishModal, #s6ScreenOverlay, #s6LoadingOverlay, #csScreenOverlay, #csLoadingOverlay")) {
        return;
      }
      if (el.getAttribute("data-fish-hub-card") || el.getAttribute("data-empty-slot")) {
        return;
      }
      var txt = (el.textContent || "").replace(/\s+/g, " ").trim();
      if (!/စလော့ဂိမ်း\s*၆|Slot game စုစည်း|10 SLOTS|ဂိမ်းများစုစည်း/i.test(txt)) return;

      var r = el.getBoundingClientRect();
      if (r.width < 55 || r.width > 240 || r.height < 60 || r.height > 230) return;

      var hasNestedMatch = Array.from(el.children || []).some(function (ch) {
        var ct = (ch.textContent || "").replace(/\s+/g, " ").trim();
        var cr = ch.getBoundingClientRect();
        return /စလော့ဂိမ်း\s*၆|Slot game စုစည်း|10 SLOTS|ဂိမ်းများစုစည်း/i.test(ct) && cr.width >= 55 && cr.height >= 60;
      });
      if (!hasNestedMatch) {
        candidates.push(el);
      }
    });

    candidates.sort(function (a, b) {
      var ra = a.getBoundingClientRect();
      var rb = b.getBoundingClientRect();
      if (Math.abs(ra.top - rb.top) > 35) return rb.top - ra.top;
      return rb.left - ra.left;
    });

    if (candidates[0]) {
      lockedHubCard = candidates[0];
      styleAndBindBottomRightSlotHub(lockedHubCard);
    }
  }

  window.openThreeSlot = start1To100ThenOpenSlot6;
  window.start1To100ThenOpenSlot6 = start1To100ThenOpenSlot6;
  window.openSlot6ThreeSlotGame = start1To100ThenOpenSlot6;
  window.openGame6 = start1To100ThenOpenSlot6;
  window.openTenSlotScreen = openSlotHubScreen;
  window.ensureTenSlotScreen = openSlotHubScreen;

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", syncBottomRightHubCard);
  } else {
    syncBottomRightHubCard();
  }
  setInterval(syncBottomRightHubCard, 120);
})();
