(function () {
  var BET_OPTIONS = [100, 200, 300, 500, 1000, 1500, 2000, 5000, 10000];
  var HISTORY_KEY = "yd245_slot2_history_v1";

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
    var box = document.getElementById("s2HistoryList");
    if (!box) return;
    var list = loadHistory();
    if (!list.length) {
      box.innerHTML = '<div class="s2-hist-empty">မှတ်တမ်း မရှိသေးပါ</div>';
      return;
    }
    box.innerHTML = list.map(function (item) {
      var amt = Number(item.win || 0);
      var label = amt > 0
        ? "+" + amt.toLocaleString("en-US") + " ကျပ်"
        : "ဆုမပေါက်ပါ (" + Number(item.bet || 0).toLocaleString("en-US") + " ကျပ်)";
      var cls = amt > 0 ? "s2-hist-win" : "s2-hist-lose";
      return (
        '<div class="s2-hist-row">' +
        '  <span class="' + cls + '">' + label + '</span>' +
        '  <span class="s2-hist-time">' + String(item.time || "") + '</span>' +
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
        im.closest("#s2ScreenOverlay") ||
        im.closest("#s2LoadingOverlay") ||
        im.closest("#csScreenOverlay") ||
        im.closest("#csLoadingOverlay") ||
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
    var wrap = document.getElementById("s2PromoBanner");
    if (!wrap) return;
    var list = scanLobbyBanners();

    if (list.length > 0) {
      if (promoIdx >= list.length) promoIdx = 0;
      var currentSrc = list[promoIdx];
      wrap.innerHTML =
        '<div class="s2-promo-slide-box">' +
        '  <img src="' + currentSrc + '" alt="ကြော်ငြာ" class="s2-promo-img" />' +
        '  <div class="s2-promo-count">' + (promoIdx + 1) + ' / ' + list.length + '</div>' +
        '</div>';
    } else {
      var fallbacks = [
        '<div class="s2-promo-fallback"><div class="s2-promo-top">YD245 SLOT 02</div><div class="s2-promo-main">ရွှေစင်ဘောနပ်စ် <span>5ဆ</span> အထိ</div></div>',
        '<div class="s2-promo-fallback s2-promo-alt"><div class="s2-promo-top">GOLDEN REEL</div><div class="s2-promo-main">၂ လုံးတူ <span>1.5ဆ</span> • ၃ လုံးတူ <span>5ဆ</span></div></div>'
      ];
      var fIdx = promoIdx % fallbacks.length;
      wrap.innerHTML =
        '<div class="s2-promo-slide-box">' +
        fallbacks[fIdx] +
        '  <div class="s2-promo-count">' + (fIdx + 1) + ' / ' + fallbacks.length + '</div>' +
        '</div>';
    }
  }

  function startPromoSlideshow() {
    if (promoTimer) clearInterval(promoTimer);
    promoIdx = 0;
    renderCurrentPromoSlide();
    promoTimer = setInterval(function () {
      var scr = document.getElementById("s2ScreenOverlay");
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
    var s2Bal = document.getElementById("s2WalletAmount");
    if (s2Bal) {
      s2Bal.textContent = clean.toLocaleString("en-US") + " ကျပ်";
    }
  }

  function updateBetUI() {
    var betVal = BET_OPTIONS[betIndex] || 100;
    var el = document.getElementById("s2BetAmount");
    if (el) el.textContent = betVal.toLocaleString("en-US") + " ကျပ်";

    var chips = document.querySelectorAll(".s2-chip-btn");
    for (var i = 0; i < chips.length; i++) {
      var idx = Number(chips[i].getAttribute("data-idx"));
      if (idx === betIndex) {
        chips[i].classList.add("active");
      } else {
        chips[i].classList.remove("active");
      }
    }
  }

  function symbolHtml(sym) {
    var list = sym.paths || [];
    var first = list[0] || "";
    var rest = list.slice(1).join("|");
    return (
      '<img src="' + first + '" data-fallbacks="' + rest + '" data-fbStep="0" alt="' + sym.key + '" class="s2-sym-img" ' +
      'onerror="' +
      'var arr=(this.dataset.fallbacks||\'\').split(\'|\').filter(Boolean);' +
      'var step=Number(this.dataset.fbStep||0);' +
      'if(step<arr.length){this.dataset.fbStep=String(step+1);this.src=arr[step];}' +
      'else{this.style.display=\'none\';var sp=this.nextElementSibling;if(sp)sp.style.display=\'inline\';}" />' +
      '<span class="s2-sym-emoji" style="display:none;">' + sym.emoji + '</span>'
    );
  }

  function setReelDisplay(reelEl, sym, mode) {
    if (!reelEl) return;
    reelEl.classList.remove("dropping", "landed");

    if (mode === "dropping") {
      reelEl.classList.add("dropping");
      reelEl.innerHTML =
        '<div class="s2-drop-stack">' +
        '  <div class="s2-drop-item">' + symbolHtml(randomSymbol()) + '</div>' +
        '  <div class="s2-drop-item">' + symbolHtml(sym) + '</div>' +
        '</div>';
    } else if (mode === "landed") {
      reelEl.classList.add("landed");
      reelEl.innerHTML = '<div class="s2-land-item">' + symbolHtml(sym) + '</div>';
    } else {
      reelEl.innerHTML = '<div class="s2-idle-item">' + symbolHtml(sym) + '</div>';
    }
  }

  function ensureSlot2UI() {
    if (!document.getElementById("s2ModalStyle")) {
      var st = document.createElement("style");
      st.id = "s2ModalStyle";
      st.textContent = [
        "#s2LoadingOverlay{position:fixed;inset:0;z-index:2147483647;display:none;flex-direction:column;align-items:center;justify-content:center;background:radial-gradient(circle at top,#581c87,#0d0618 78%);color:#fff;font-family:sans-serif;}",
        ".s2-load-title{font-size:23px;font-weight:900;color:#fde047;margin-bottom:8px;letter-spacing:1px;}",
        ".s2-load-sub{font-size:13px;color:#f3e8ff;margin-bottom:18px;}",
        ".s2-load-bar{width:76%;max-width:300px;height:12px;background:rgba(255,255,255,0.14);border-radius:999px;overflow:hidden;border:1px solid rgba(250,204,21,0.65);}",
        ".s2-load-fill{height:100%;width:0%;background:linear-gradient(90deg,#f59e0b,#fde047);transition:width 0.04s linear;}",
        ".s2-load-pct{margin-top:10px;font-size:18px;font-weight:900;color:#fde047;}",

        "#s2ScreenOverlay{position:fixed;inset:0;z-index:2147483647;display:none;flex-direction:column;align-items:center;background:radial-gradient(circle at 50% 18%,#4c1d95,#1e0b36 58%,#090412 100%);color:#fff;font-family:sans-serif;padding:10px 14px 22px;box-sizing:border-box;overflow-y:auto;gap:10px;}",
        ".s2-topbar{width:100%;max-width:440px;display:flex;align-items:center;justify-content:space-between;flex-shrink:0;}",
        ".s2-top-left{display:flex;align-items:center;gap:10px;}",
        ".s2-back-btn{width:36px;height:36px;border-radius:50%;border:1.5px solid rgba(253,224,71,0.6);background:rgba(46,16,101,0.85);color:#fef08a;font-size:20px;font-weight:900;display:flex;align-items:center;justify-content:center;cursor:pointer;}",
        ".s2-title-eng{font-size:10px;font-weight:800;color:#facc15;letter-spacing:1.2px;}",
        ".s2-title-mm{font-size:19px;font-weight:900;color:#fffbeb;}",
        ".s2-badge{padding:5px 10px;border-radius:999px;background:rgba(245,158,11,0.22);border:1px solid rgba(250,204,21,0.65);color:#fde047;font-size:11px;font-weight:800;}",

        ".s2-promo-wrap{width:100%;max-width:410px;border-radius:14px;overflow:hidden;border:1.5px solid rgba(250,204,21,0.65);box-shadow:0 8px 20px rgba(0,0,0,0.45);flex-shrink:0;}",
        ".s2-promo-slide-box{position:relative;background:#1e0b36;}",
        ".s2-promo-img{width:100%;height:102px;object-fit:cover;display:block;}",
        ".s2-promo-count{position:absolute;right:8px;bottom:6px;background:rgba(0,0,0,0.7);color:#fde047;font-size:10px;font-weight:800;padding:2px 7px;border-radius:999px;}",
        ".s2-promo-fallback{background:linear-gradient(90deg,#78350f,#b45309,#92400e);padding:12px 14px;text-align:center;}",
        ".s2-promo-fallback.s2-promo-alt{background:linear-gradient(90deg,#4c1d95,#6d28d9,#5b21b6);}",
        ".s2-promo-top{font-size:11px;font-weight:800;color:#fde047;letter-spacing:1px;}",
        ".s2-promo-main{font-size:16px;font-weight:900;color:#ffffff;margin-top:2px;}",
        ".s2-promo-main span{color:#fde047;font-size:20px;}",

        ".s2-wallet-card{width:100%;max-width:410px;background:linear-gradient(180deg,#2e1065,#16072b);border:1.5px solid #f59e0b;border-radius:14px;padding:9px 14px;display:flex;align-items:center;gap:12px;box-shadow:0 8px 24px rgba(0,0,0,0.5);flex-shrink:0;}",
        ".s2-wallet-icon{width:40px;height:32px;border-radius:8px;background:linear-gradient(135deg,#f59e0b,#b45309);border:1.5px solid #fef08a;display:flex;align-items:center;justify-content:center;font-size:17px;flex-shrink:0;}",
        ".s2-wallet-lbl{font-size:12px;color:#e9d5ff;font-weight:700;}",
        ".s2-wallet-amt{font-size:20px;font-weight:900;color:#fde047;margin-top:1px;}",

        ".s2-rule-banner{width:100%;max-width:410px;text-align:center;background:linear-gradient(90deg,rgba(245,158,11,0.22),rgba(139,92,246,0.25),rgba(245,158,11,0.22));border:1px solid rgba(253,224,71,0.6);border-radius:10px;padding:6px 10px;font-size:14px;font-weight:900;color:#fde047;letter-spacing:0.5px;flex-shrink:0;}",

        ".s2-machine{width:100%;max-width:380px;background:linear-gradient(180deg,#2e1065,#150629);border:2px solid #facc15;border-radius:20px;padding:10px;box-shadow:0 0 25px rgba(250,204,21,0.22),0 14px 28px rgba(0,0,0,0.65);flex-shrink:0;}",
        ".s2-reels{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;}",
        ".s2-reel{position:relative;height:112px;background:radial-gradient(circle at center,#2e1065,#0e051d);border:2px solid #f59e0b;border-radius:14px;display:flex;align-items:center;justify-content:center;box-shadow:inset 0 4px 12px rgba(0,0,0,0.55);user-select:none;overflow:hidden;padding:0;}",
        ".s2-reel.dropping{border-color:#fde047;box-shadow:0 0 14px rgba(250,204,21,0.45),inset 0 4px 12px rgba(0,0,0,0.65);}",
        ".s2-reel.landed{animation:s2DropBounce 0.24s cubic-bezier(0.22,1.25,0.36,1);}",
        "@keyframes s2DropBounce{0%{transform:translateY(-14px) scale(0.96);}65%{transform:translateY(3px) scale(1.02);}100%{transform:translateY(0) scale(1);}}",

        ".s2-drop-stack{position:relative;width:100%;height:100%;overflow:hidden;}",
        ".s2-drop-item{position:absolute;inset:0;width:100%;height:100%;display:flex;align-items:center;justify-content:center;animation:s2FullDrop 0.24s linear infinite;}",
        ".s2-drop-item:nth-child(2){animation-delay:-0.12s;}",
        "@keyframes s2FullDrop{0%{transform:translateY(-100%);opacity:0.75;}50%{opacity:1;}100%{transform:translateY(100%);opacity:0.75;}}",

        ".s2-land-item,.s2-idle-item{display:flex;align-items:center;justify-content:center;width:100%;height:100%;overflow:hidden;}",
        ".s2-sym-img{width:145%;height:145%;max-width:none;object-fit:cover;display:block;filter:drop-shadow(0 3px 6px rgba(0,0,0,0.55));}",
        ".s2-sym-emoji{font-size:64px;line-height:1;}",

        ".s2-status-txt{display:none;margin-top:10px;text-align:center;font-size:14px;font-weight:900;color:#4ade80;min-height:18px;}",
        ".s2-status-txt.show{display:block;}",
        ".s2-status-txt.lose{color:#fde68a;}",

        ".s2-controls{width:100%;max-width:410px;display:flex;flex-direction:column;gap:8px;flex-shrink:0;}",
        ".s2-bet-bar{display:flex;align-items:center;justify-content:space-between;background:rgba(46,16,101,0.75);border:1px solid rgba(250,204,21,0.45);border-radius:12px;padding:7px 12px;}",
        ".s2-bet-btn{width:34px;height:34px;border-radius:10px;border:1px solid #fde047;background:#78350f;color:#fff;font-size:18px;font-weight:900;cursor:pointer;}",
        ".s2-bet-info{text-align:center;}",
        ".s2-bet-lbl{font-size:11px;color:#f3e8ff;}",
        "#s2BetAmount{font-size:16px;font-weight:900;color:#fde047;}",

        ".s2-chips-grid{display:grid;grid-template-columns:repeat(5,1fr);gap:5px;}",
        ".s2-chip-btn{padding:6px 2px;border-radius:8px;border:1px solid rgba(250,204,21,0.45);background:rgba(30,11,54,0.9);color:#f3e8ff;font-size:11px;font-weight:800;cursor:pointer;}",
        ".s2-chip-btn.active{background:linear-gradient(180deg,#f59e0b,#b45309);color:#fff;border-color:#fde047;}",

        "#s2SpinBtn{width:100%;height:48px;border-radius:14px;border:2px solid #fde047;background:linear-gradient(180deg,#d97706,#78350f);color:#fff;font-size:17px;font-weight:900;letter-spacing:1px;cursor:pointer;box-shadow:0 6px 0 #451a03,0 12px 24px rgba(0,0,0,0.5);}",
        "#s2SpinBtn:active{transform:translateY(3px);}",
        "#s2SpinBtn:disabled{opacity:0.65;cursor:not-allowed;}",

        ".s2-hist-box{width:100%;max-width:410px;background:rgba(24,9,43,0.92);border:1px solid rgba(250,204,21,0.4);border-radius:12px;padding:10px 12px;box-sizing:border-box;flex-shrink:0;}",
        ".s2-hist-title{font-size:13px;font-weight:900;color:#fde047;margin-bottom:8px;border-bottom:1px solid rgba(250,204,21,0.22);padding-bottom:5px;}",
        ".s2-hist-list{max-height:130px;overflow-y:auto;display:flex;flex-direction:column;gap:5px;}",
        ".s2-hist-row{display:flex;justify-content:space-between;align-items:center;background:rgba(76,29,149,0.5);padding:6px 10px;border-radius:8px;font-size:12px;}",
        ".s2-hist-win{font-weight:900;color:#4ade80;}",
        ".s2-hist-lose{font-weight:700;color:#fde68a;}",
        ".s2-hist-time{color:#cbd5e1;font-size:11px;}",
        ".s2-hist-empty{text-align:center;color:#fde68a;font-size:12px;padding:10px 0;}"
      ].join("");
      document.head.appendChild(st);
    }

    if (!document.getElementById("s2LoadingOverlay")) {
      var ld = document.createElement("div");
      ld.id = "s2LoadingOverlay";
      ld.innerHTML =
        '<div class="s2-load-title">ရွှေစင်Slot</div>' +
        '<div class="s2-load-sub">SLOT 02 မျက်နှာပြင် ဖွင့်နေပါသည်...</div>' +
        '<div class="s2-load-bar"><div class="s2-load-fill" id="s2LoadFill"></div></div>' +
        '<div class="s2-load-pct" id="s2LoadPct">1%</div>';
      document.body.appendChild(ld);
    }

    if (!document.getElementById("s2ScreenOverlay")) {
      var chipsHtml = BET_OPTIONS.map(function (amt, i) {
        return '<button type="button" class="s2-chip-btn" data-idx="' + i + '">' + amt + '</button>';
      }).join("");

      var scr = document.createElement("div");
      scr.id = "s2ScreenOverlay";
      scr.innerHTML =
        '<div class="s2-topbar">' +
        '  <div class="s2-top-left">' +
        '    <button type="button" class="s2-back-btn" id="s2BackBtn">&lt;</button>' +
        '    <div>' +
        '      <div class="s2-title-eng">SLOT 02 • GOLDEN REEL</div>' +
        '      <div class="s2-title-mm">ရွှေစင်Slot</div>' +
        '    </div>' +
        '  </div>' +
        '  <div class="s2-badge">👑 SLOT 02</div>' +
        '</div>' +
        '<div class="s2-promo-wrap" id="s2PromoBanner"></div>' +
        '<div class="s2-wallet-card">' +
        '  <div class="s2-wallet-icon">👑</div>' +
        '  <div>' +
        '    <div class="s2-wallet-lbl">လက်ကျန်ငွေ</div>' +
        '    <div class="s2-wallet-amt" id="s2WalletAmount">0 ကျပ်</div>' +
        '  </div>' +
        '</div>' +
        '<div class="s2-rule-banner">၃ လုံးတူ ၅ဆ ရ</div>' +
        '<div class="s2-machine">' +
        '  <div class="s2-reels">' +
        '    <div class="s2-reel" id="s2Reel1"></div>' +
        '    <div class="s2-reel" id="s2Reel2"></div>' +
        '    <div class="s2-reel" id="s2Reel3"></div>' +
        '  </div>' +
        '  <div class="s2-status-txt" id="s2StatusTxt"></div>' +
        '</div>' +
        '<div class="s2-controls">' +
        '  <div class="s2-bet-bar">' +
        '    <button type="button" class="s2-bet-btn" id="s2BetMinus">-</button>' +
        '    <div class="s2-bet-info">' +
        '      <div class="s2-bet-lbl">လောင်းကြေး</div>' +
        '      <div id="s2BetAmount">100 ကျပ်</div>' +
        '    </div>' +
        '    <button type="button" class="s2-bet-btn" id="s2BetPlus">+</button>' +
        '  </div>' +
        '  <div class="s2-chips-grid">' + chipsHtml + '</div>' +
        '  <button type="button" id="s2SpinBtn">SPIN</button>' +
        '</div>' +
        '<div class="s2-hist-box">' +
        '  <div class="s2-hist-title">ရွှေစင်Slot မှတ်တမ်းများ</div>' +
        '  <div class="s2-hist-list" id="s2HistoryList"></div>' +
        '</div>';
      document.body.appendChild(scr);

      setReelDisplay(document.getElementById("s2Reel1"), SYMBOLS[1], "idle");
      setReelDisplay(document.getElementById("s2Reel2"), SYMBOLS[2], "idle");
      setReelDisplay(document.getElementById("s2Reel3"), SYMBOLS[3], "idle");

      updateBetUI();
      startPromoSlideshow();
      renderHistory();

      document.getElementById("s2BackBtn").addEventListener("click", function (e) {
        e.preventDefault();
        e.stopPropagation();
        if (isSpinning) return;
        scr.style.display = "none";
      });

      document.getElementById("s2BetMinus").addEventListener("click", function (e) {
        e.preventDefault();
        e.stopPropagation();
        if (isSpinning) return;
        betIndex = (betIndex - 1 + BET_OPTIONS.length) % BET_OPTIONS.length;
        updateBetUI();
      });

      document.getElementById("s2BetPlus").addEventListener("click", function (e) {
        e.preventDefault();
        e.stopPropagation();
        if (isSpinning) return;
        betIndex = (betIndex + 1) % BET_OPTIONS.length;
        updateBetUI();
      });

      scr.querySelectorAll(".s2-chip-btn").forEach(function (btn) {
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

      document.getElementById("s2SpinBtn").addEventListener("click", function (e) {
        e.preventDefault();
        e.stopPropagation();
        spinSlot2();
      });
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

  function spinSlot2() {
    if (isSpinning) return;
    var bet = BET_OPTIONS[betIndex] || 100;
    var bal = getBalance();
    if (bal < bet) {
      alert("လက်ကျန်ငွေ မလုံလောက်ပါ");
      return;
    }

    isSpinning = true;
    var spinBtn = document.getElementById("s2SpinBtn");
    var statusTxt = document.getElementById("s2StatusTxt");
    var r1 = document.getElementById("s2Reel1");
    var r2 = document.getElementById("s2Reel2");
    var r3 = document.getElementById("s2Reel3");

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

  function start1To100ThenOpenSlot2() {
    ensureSlot2UI();
    startPromoSlideshow();
    var ld = document.getElementById("s2LoadingOverlay");
    var fill = document.getElementById("s2LoadFill");
    var pct = document.getElementById("s2LoadPct");
    var scr = document.getElementById("s2ScreenOverlay");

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

  function bindSlot2Click(el) {
    if (!el || el.dataset.s2Bound === "1") return;
    el.dataset.s2Bound = "1";
    el.style.cursor = "pointer";
    el.style.pointerEvents = "auto";
    el.style.position = "relative";
    el.style.zIndex = "20";

    el.addEventListener("click", function (e) {
      e.preventDefault();
      e.stopPropagation();
      if (typeof e.stopImmediatePropagation === "function") {
        e.stopImmediatePropagation();
      }
      start1To100ThenOpenSlot2();
    }, true);
  }

  function applySlot2() {
    var grid = document.getElementById("yd245SixGamesGrid");
    if (grid) {
      var card = grid.querySelector('[data-slot="2"]');
      if (card) {
        bindSlot2Click(card);
      }
    }

    var lobbyCards = document.querySelectorAll("#yd245LobbySlotGrid .yd245-10slot-card");
    if (lobbyCards && lobbyCards.length > 1) {
      bindSlot2Click(lobbyCards[1]);
    }
  }

  window.openSlot2Game = start1To100ThenOpenSlot2;

  applySlot2();
  setInterval(applySlot2, 400);
})();
