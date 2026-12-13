(function () {
  var SPIN_COST = 700;
  var HISTORY_KEY = "yd245_lucky_wheel_history_v1";
  var isSpinning = false;
  var currentDeg = 0;

  // စုစုပေါင်း weight = 10000 (100% ကို တိတိကျကျ ခွဲထားသည်)
  // 100, 300, 500        -> 90%  (3000 + 3000 + 3000 = 9000)
  // 1100                 -> 9%   (900)
  // 2000, 4500           -> 5%   (250 + 250 = 500) -> စုစုပေါင်း 99% + 5% = 104% ဖြစ်နေ၍
  // ရာခိုင်နှုန်းအတိအကျ ညီအောင် weight ကို 10000 ပေါ်တွင် အချိုးကျ ချိန်ထားသည်:
  // - 50, 150, 800, 1400, 1900 (5 ခုပေါင်း 15% -> တစ်ခုချင်း 300 / 10000)
  // - 2100, 3800, 4700, 5100 (4 ခုပေါင်း 3% -> တစ်ခုချင်း 75 / 10000)
  // - 100, 300, 500 (3 ခုပေါင်း 72% -> တစ်ခုချင်း 2400 / 10000)
  // - 1100 (9% -> 900 / 10000)
  // - 2000, 4500 (2 ခုပေါင်း 1% -> တစ်ခုချင်း 50 / 10000)
  // - 57000, 80200, 100000 -> weight: 0 (လုံးဝ မပေါက်)
  var SEGMENTS = [
    { label: "100", prize: 100, weight: 2400 },
    { label: "300", prize: 300, weight: 2400 },
    { label: "500", prize: 500, weight: 2400 },
    { label: "1100", prize: 1100, weight: 900 },
    { label: "2000", prize: 2000, weight: 50 },
    { label: "4500", prize: 4500, weight: 50 },
    { label: "50", prize: 50, weight: 300 },
    { label: "150", prize: 150, weight: 300 },
    { label: "800", prize: 800, weight: 300 },
    { label: "1400", prize: 1400, weight: 300 },
    { label: "1900", prize: 1900, weight: 300 },
    { label: "2100", prize: 2100, weight: 75 },
    { label: "3800", prize: 3800, weight: 75 },
    { label: "4700", prize: 4700, weight: 75 },
    { label: "5100", prize: 5100, weight: 75 },
    { label: "57000", prize: 57000, weight: 0 },
    { label: "80200", prize: 80200, weight: 0 },
    { label: "100000", prize: 100000, weight: 0 }
  ];

  function pickWeightedIndex() {
    var total = 0;
    for (var i = 0; i < SEGMENTS.length; i++) {
      total += Number(SEGMENTS[i].weight || 0);
    }
    if (total <= 0) return 0;

    var r = Math.random() * total;
    var acc = 0;
    for (var j = 0; j < SEGMENTS.length; j++) {
      var w = Number(SEGMENTS[j].weight || 0);
      if (w <= 0) continue;
      acc += w;
      if (r < acc) return j;
    }
    return 0;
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
    var box = document.getElementById("lwHistoryList");
    if (!box) return;
    var list = loadHistory();
    if (!list.length) {
      box.innerHTML = '<div class="lw-hist-empty">မှတ်တမ်း မရှိသေးပါ</div>';
      return;
    }
    box.innerHTML = list.map(function (item) {
      return (
        '<div class="lw-hist-row">' +
        '  <span class="lw-hist-prize">+' + Number(item.prize || 0).toLocaleString("en-US") + ' ကျပ်</span>' +
        '  <span class="lw-hist-time">' + String(item.time || "") + '</span>' +
        '</div>'
      );
    }).join("");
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
    var lwBal = document.getElementById("lwWalletAmount");
    if (lwBal) {
      lwBal.textContent = clean.toLocaleString("en-US") + " ကျပ်";
    }
    var lwStatus = document.getElementById("lwBalanceStatus");
    if (lwStatus) {
      lwStatus.textContent = clean < SPIN_COST ? "လက်ကျန်ငွေ မလုံလောက်ပါ" : "ကံစမ်းရန် အသင့်ရှိပါသည်";
      lwStatus.style.color = clean < SPIN_COST ? "#f87171" : "#4ade80";
    }
  }

  function ensureWheelUI() {
    if (!document.getElementById("lwModalStyle")) {
      var st = document.createElement("style");
      st.id = "lwModalStyle";
      st.textContent = [
        "#lwLoadingOverlay{position:fixed;inset:0;z-index:2147483647;display:none;flex-direction:column;align-items:center;justify-content:center;background:radial-gradient(circle at top,#1e293b,#050816 75%);color:#fff;font-family:sans-serif;}",
        ".lw-load-title{font-size:22px;font-weight:900;color:#fde047;margin-bottom:8px;letter-spacing:1px;}",
        ".lw-load-sub{font-size:13px;color:#cbd5e1;margin-bottom:18px;}",
        ".lw-load-bar{width:76%;max-width:300px;height:12px;background:rgba(255,255,255,0.14);border-radius:999px;overflow:hidden;border:1px solid rgba(250,204,21,0.5);}",
        ".lw-load-fill{height:100%;width:0%;background:linear-gradient(90deg,#14b8a6,#facc15);transition:width 0.04s linear;}",
        ".lw-load-pct{margin-top:10px;font-size:18px;font-weight:900;color:#4ade80;}",

        "#lwScreenOverlay{position:fixed;inset:0;z-index:2147483646;display:none;flex-direction:column;align-items:center;background:radial-gradient(circle at 50% 25%,#132a3a,#050914 78%);color:#fff;font-family:sans-serif;padding:10px 14px 20px;box-sizing:border-box;overflow-y:auto;gap:10px;}",
        ".lw-topbar{width:100%;max-width:440px;display:flex;align-items:center;justify-content:space-between;flex-shrink:0;}",
        ".lw-top-left{display:flex;align-items:center;gap:10px;}",
        ".lw-back-btn{width:36px;height:36px;border-radius:50%;border:1.5px solid rgba(148,163,184,0.45);background:rgba(15,23,42,0.75);color:#e2e8f0;font-size:20px;font-weight:900;display:flex;align-items:center;justify-content:center;cursor:pointer;}",
        ".lw-title-grp{line-height:1.15;}",
        ".lw-eng{font-size:10px;font-weight:800;color:#94a3b8;letter-spacing:1px;}",
        ".lw-mm{font-size:19px;font-weight:900;color:#f8fafc;}",
        ".lw-hist-btn{width:34px;height:34px;border-radius:50%;border:1px solid rgba(148,163,184,0.35);background:rgba(15,23,42,0.7);color:#cbd5e1;font-size:15px;font-weight:800;cursor:pointer;}",

        ".lw-wallet-card{width:100%;max-width:410px;background:linear-gradient(180deg,#162636,#0c1522);border:1.5px solid #2dd4bf;border-radius:14px;padding:9px 14px;display:flex;align-items:center;gap:12px;box-shadow:0 8px 24px rgba(0,0,0,0.45);flex-shrink:0;}",
        ".lw-wallet-icon{width:40px;height:32px;border-radius:8px;background:linear-gradient(135deg,#d97706,#92400e);border:1.5px solid #fcd34d;display:flex;align-items:center;justify-content:center;font-size:17px;flex-shrink:0;}",
        ".lw-wallet-lbl{font-size:12px;color:#cbd5e1;font-weight:700;}",
        ".lw-wallet-amt{font-size:20px;font-weight:900;color:#facc15;margin-top:1px;}",

        ".lw-wheel-wrap{position:relative;width:276px;height:276px;max-width:75vw;max-height:75vw;display:flex;align-items:center;justify-content:center;margin:2px auto;flex-shrink:0;}",
        "#lwCanvas{width:100%;height:100%;border-radius:50%;box-shadow:0 0 0 6px #1e293b,0 0 0 8px rgba(250,204,21,0.55),0 14px 30px rgba(0,0,0,0.65);transition:transform 3.4s cubic-bezier(0.16,0.88,0.22,1);}",

        ".lw-center-stick{position:absolute;top:50%;left:50%;transform:translate(-50%,-100%);width:6px;height:68px;background:linear-gradient(180deg,#fef08a,#f59e0b);border:1.5px solid #fff;border-radius:999px;z-index:6;pointer-events:none;box-shadow:0 0 10px rgba(250,204,21,0.85);}",
        ".lw-center-stick::before{content:'';position:absolute;top:-11px;left:50%;transform:translateX(-50%);width:0;height:0;border-left:8px solid transparent;border-right:8px solid transparent;border-bottom:13px solid #fef08a;}",
        ".lw-center-cap{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);width:22px;height:22px;border-radius:50%;background:radial-gradient(circle,#fef08a,#d97706);border:2px solid #fff;z-index:7;pointer-events:none;box-shadow:0 2px 8px rgba(0,0,0,0.7);}",

        ".lw-status-box{text-align:center;line-height:1.4;flex-shrink:0;}",
        "#lwBalanceStatus{font-size:15px;font-weight:900;color:#f87171;}",
        ".lw-cost-txt{font-size:14px;font-weight:800;color:#f1f5f9;}",

        ".lw-spin-wrap{position:relative;width:100%;max-width:340px;margin:2px auto;flex-shrink:0;}",
        "#lwSpinBtn{width:100%;height:48px;border-radius:14px;border:2px solid #5eead4;background:linear-gradient(180deg,#2dd4bf,#0f766e);color:#fff;font-size:17px;font-weight:900;letter-spacing:1px;cursor:pointer;box-shadow:0 6px 0 #115e59,0 12px 24px rgba(0,0,0,0.5);}",
        "#lwSpinBtn:active{transform:translateY(3px);}",
        "#lwSpinBtn:disabled{opacity:0.65;cursor:not-allowed;}",
        ".lw-star-l,.lw-star-r{position:absolute;top:-10px;font-size:21px;color:#fbbf24;pointer-events:none;}",
        ".lw-star-l{left:-6px;transform:rotate(-18deg);}",
        ".lw-star-r{right:-6px;transform:rotate(18deg);}",

        ".lw-note-txt{max-width:410px;text-align:center;font-size:11px;color:#94a3b8;line-height:1.45;flex-shrink:0;}",

        ".lw-hist-box{width:100%;max-width:410px;background:rgba(15,23,42,0.88);border:1px solid rgba(148,163,184,0.3);border-radius:12px;padding:10px 12px;box-sizing:border-box;flex-shrink:0;}",
        ".lw-hist-title{font-size:13px;font-weight:900;color:#fde047;margin-bottom:8px;border-bottom:1px solid rgba(148,163,184,0.2);padding-bottom:5px;}",
        ".lw-hist-list{max-height:130px;overflow-y:auto;display:flex;flex-direction:column;gap:5px;}",
        ".lw-hist-row{display:flex;justify-content:space-between;align-items:center;background:rgba(30,41,59,0.75);padding:6px 10px;border-radius:8px;font-size:12px;}",
        ".lw-hist-prize{font-weight:900;color:#4ade80;}",
        ".lw-hist-time{color:#94a3b8;font-size:11px;}",
        ".lw-hist-empty{text-align:center;color:#94a3b8;font-size:12px;padding:10px 0;}"
      ].join("");
      document.head.appendChild(st);
    }

    if (!document.getElementById("lwLoadingOverlay")) {
      var ld = document.createElement("div");
      ld.id = "lwLoadingOverlay";
      ld.innerHTML =
        '<div class="lw-load-title">ကံကောင်းခြင်း ဆုလဒ်</div>' +
        '<div class="lw-load-sub">မျက်နှာပြင် ဖွင့်နေပါသည်...</div>' +
        '<div class="lw-load-bar"><div class="lw-load-fill" id="lwLoadFill"></div></div>' +
        '<div class="lw-load-pct" id="lwLoadPct">1%</div>';
      document.body.appendChild(ld);
    }

    if (!document.getElementById("lwScreenOverlay")) {
      var scr = document.createElement("div");
      scr.id = "lwScreenOverlay";
      scr.innerHTML =
        '<div class="lw-topbar">' +
        '  <div class="lw-top-left">' +
        '    <button type="button" class="lw-back-btn" id="lwBackBtn">&lt;</button>' +
        '    <div class="lw-title-grp">' +
        '      <div class="lw-eng">LUCKY WHEEL</div>' +
        '      <div class="lw-mm">ကံကောင်းခြင်း ဆုလဒ်</div>' +
        '    </div>' +
        '  </div>' +
        '  <button type="button" class="lw-hist-btn" id="lwHistBtn">◷</button>' +
        '</div>' +
        '<div class="lw-wallet-card">' +
        '  <div class="lw-wallet-icon">👛</div>' +
        '  <div>' +
        '    <div class="lw-wallet-lbl">လက်ကျန်ငွေ</div>' +
        '    <div class="lw-wallet-amt" id="lwWalletAmount">0 ကျပ်</div>' +
        '  </div>' +
        '</div>' +
        '<div class="lw-wheel-wrap">' +
        '  <canvas id="lwCanvas" width="320" height="320"></canvas>' +
        '  <div class="lw-center-stick"></div>' +
        '  <div class="lw-center-cap"></div>' +
        '</div>' +
        '<div class="lw-status-box">' +
        '  <div id="lwBalanceStatus">လက်ကျန်ငွေ မလုံလောက်ပါ</div>' +
        '  <div class="lw-cost-txt">တစ်ကြိမ်လှည့်ခ 700 ကျပ်</div>' +
        '</div>' +
        '<div class="lw-spin-wrap">' +
        '  <span class="lw-star-l">★</span>' +
        '  <button type="button" id="lwSpinBtn">SPIN IT</button>' +
        '  <span class="lw-star-r">★</span>' +
        '</div>' +
        '<div class="lw-note-txt">ငွေဆုကို လက်ကျန်ထဲ တန်းထည့်ပေးပါမည်။<br>Phone Bill ဆုကို ဖုန်းနံပါတ်ဖြည့်ပြီး ထုတ်ယူနိုင်ပါသည်။</div>' +
        '<div class="lw-hist-box">' +
        '  <div class="lw-hist-title">ကံစမ်းမဲ မှတ်တမ်းများ</div>' +
        '  <div class="lw-hist-list" id="lwHistoryList"></div>' +
        '</div>';
      document.body.appendChild(scr);

      drawWheel();
      renderHistory();

      document.getElementById("lwBackBtn").addEventListener("click", function (e) {
        e.preventDefault();
        e.stopPropagation();
        if (isSpinning) return;
        scr.style.display = "none";
      });

      document.getElementById("lwHistBtn").addEventListener("click", function (e) {
        e.preventDefault();
        e.stopPropagation();
        var hb = document.querySelector(".lw-hist-box");
        if (hb) hb.scrollIntoView({ behavior: "smooth" });
      });

      document.getElementById("lwSpinBtn").addEventListener("click", function (e) {
        e.preventDefault();
        e.stopPropagation();
        handleSpinClick();
      });
    }
  }

  function drawWheel() {
    var canvas = document.getElementById("lwCanvas");
    if (!canvas) return;
    var ctx = canvas.getContext("2d");
    var cx = canvas.width / 2;
    var cy = canvas.height / 2;
    var r = cx - 4;
    var n = SEGMENTS.length;
    var arc = (Math.PI * 2) / n;
    var colors = ["#175c68", "#1d7a69", "#153d5c", "#1e3a5f", "#24527a", "#2a2359", "#3b1d5e", "#4a1942", "#5c162e"];

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    for (var i = 0; i < n; i++) {
      var startAngle = i * arc - Math.PI / 2;
      var endAngle = startAngle + arc;

      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, r, startAngle, endAngle);
      ctx.closePath();
      ctx.fillStyle = colors[i % colors.length];
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = "#eab308";
      ctx.stroke();

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(startAngle + arc / 2);
      ctx.textAlign = "right";
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 11px sans-serif";
      ctx.fillText(SEGMENTS[i].label, r - 10, 4);
      ctx.restore();
    }

    ctx.beginPath();
    ctx.arc(cx, cy, 22, 0, Math.PI * 2);
    ctx.fillStyle = "#0f172a";
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = "#facc15";
    ctx.stroke();
  }

  function handleSpinClick() {
    if (isSpinning) return;
    var bal = getBalance();
    if (bal < SPIN_COST) {
      alert("လက်ကျန်ငွေ မလုံလောက်ပါ (တစ်ကြိမ်လှည့်ခ 700 ကျပ်)");
      return;
    }

    isSpinning = true;
    var spinBtn = document.getElementById("lwSpinBtn");
    if (spinBtn) spinBtn.disabled = true;

    setBalance(bal - SPIN_COST);

    var winIndex = pickWeightedIndex();
    var segDeg = 360 / SEGMENTS.length;
    var targetOffset = (360 - (winIndex * segDeg + segDeg / 2)) % 360;
    var currentMod = ((currentDeg % 360) + 360) % 360;
    var delta = (targetOffset - currentMod + 360) % 360;
    currentDeg += 360 * 6 + delta;

    var canvas = document.getElementById("lwCanvas");
    if (canvas) {
      canvas.style.transform = "rotate(" + currentDeg + "deg)";
    }

    setTimeout(function () {
      var won = SEGMENTS[winIndex];
      var prizeAmt = Number(won.prize || 0);
      setBalance(getBalance() + prizeAmt);

      var list = loadHistory();
      list.unshift({
        prize: prizeAmt,
        time: formatTimeNow()
      });
      saveHistory(list);
      renderHistory();

      alert("ဂုဏ်ယူပါတယ်! " + won.label + " ကျပ် ပေါက်ပါသည်။");
      isSpinning = false;
      if (spinBtn) spinBtn.disabled = false;
    }, 3500);
  }

  function start1To100ThenOpenWheel() {
    ensureWheelUI();
    var ld = document.getElementById("lwLoadingOverlay");
    var fill = document.getElementById("lwLoadFill");
    var pct = document.getElementById("lwLoadPct");
    var scr = document.getElementById("lwScreenOverlay");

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
          renderHistory();
          if (scr) scr.style.display = "flex";
        }, 180);
      }
    }, 25);
  }

  function applyCard4() {
    var grid = document.getElementById("yd245SixGamesGrid");
    if (!grid) return;
    var card = grid.querySelector('[data-slot="4"]');
    if (!card) return;

    var footer = card.querySelector(".yd245-six-footer");
    if (footer && footer.textContent !== "ကံကောင်းခြင်းဆုလဒ်") {
      footer.textContent = "ကံကောင်းခြင်းဆုလဒ်";
      footer.style.fontSize = "10px";
      footer.style.padding = "5px 3px";
    }

    var img = card.querySelector("img");
    if (!img) {
      card.innerHTML =
        '<div class="yd245-six-thumb" style="padding:0;height:82px;overflow:hidden;position:relative;">' +
        '  <img src="lu.png" data-fb="lu.png/lu.png" alt="ကံကောင်းခြင်းဆုလဒ်" ' +
        '       onerror="if(!this.dataset.f){this.dataset.f=1;this.src=this.dataset.fb;}" ' +
        '       style="width:100%;height:82px;object-fit:cover;display:block;" />' +
        '</div>' +
        '<div class="yd245-six-footer" style="font-size:10px;padding:5px 3px;">ကံကောင်းခြင်းဆုလဒ်</div>';
    }

    if (!card.dataset.lwBound) {
      card.dataset.lwBound = "1";
      card.addEventListener("click", function (e) {
        e.preventDefault();
        e.stopPropagation();
        start1To100ThenOpenWheel();
      });
    }
  }

  window.openLuckyReward = start1To100ThenOpenWheel;

  applyCard4();
  setInterval(applyCard4, 500);
})();
