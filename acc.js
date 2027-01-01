(function () {
  "use strict";

  var BAL_KEYS = [
    "yd245_wallet_balance_v1",
    "yd245_balance",
    "walletBalance",
    "userBalance",
    "playerBalance",
    "accountBalance",
    "balance"
  ];

  var ACC_STORE_KEY = "yd245_acc_profile_v1";
  var USED_IDS_KEY = "yd245_used_6digit_ids_v1";

  var REAL_PORTRAITS = [
    { name: "လူပုံ ၁", src: "avatars/1.jpg", fallback: "https://randomuser.me/api/portraits/men/32.jpg" },
    { name: "လူပုံ ၂", src: "avatars/2.jpg", fallback: "https://randomuser.me/api/portraits/women/44.jpg" },
    { name: "လူပုံ ၃", src: "avatars/3.jpg", fallback: "https://randomuser.me/api/portraits/men/75.jpg" },
    { name: "လူပုံ ၄", src: "avatars/4.jpg", fallback: "https://randomuser.me/api/portraits/women/68.jpg" },
    { name: "ခွေးပုံ ၁", src: "avatars/5.jpg", fallback: "https://images.dog.ceo/breeds/retriever-golden/n02099601_3004.jpg" },
    { name: "ခွေးပုံ ၂", src: "avatars/6.jpg", fallback: "https://images.dog.ceo/breeds/husky/n02110185_1469.jpg" },
    { name: "လူပုံ ၅", src: "avatars/7.jpg", fallback: "https://randomuser.me/api/portraits/men/18.jpg" }
  ];

  function bindPhotoFallback(imgEl, idx) {
    if (!imgEl) return;
    var item = REAL_PORTRAITS[idx] || REAL_PORTRAITS[0];
    imgEl.dataset.fbApplied = "";
    imgEl.onerror = function () {
      if (item.fallback && imgEl.dataset.fbApplied !== "1") {
        imgEl.dataset.fbApplied = "1";
        imgEl.src = item.fallback;
      }
    };
  }

  function loadUsedIds() {
    try {
      var raw = localStorage.getItem(USED_IDS_KEY);
      var arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (e) {
      return [];
    }
  }

  function saveUsedIds(arr) {
    try {
      localStorage.setItem(USED_IDS_KEY, JSON.stringify(arr));
    } catch (e) {}
  }

  function generateUnique6DigitId() {
    var used = loadUsedIds();
    var id = "";
    var guard = 0;
    do {
      id = String(Math.floor(100000 + Math.random() * 900000));
      guard++;
    } while (used.indexOf(id) !== -1 && guard < 200);
    if (used.indexOf(id) === -1) {
      used.push(id);
      saveUsedIds(used);
    }
    return id;
  }

  function normalizeId(rawId) {
    var digits = String(rawId || "").replace(/\D/g, "");
    if (/^\d{6,8}$/.test(digits)) return digits;
    if (digits.length > 8) return digits.slice(-8);
    return generateUnique6DigitId();
  }

  function loadProfile() {
    var avatarIdx = 0;
    try {
      var rawPrev = localStorage.getItem(ACC_STORE_KEY);
      if (rawPrev) {
        var prev = JSON.parse(rawPrev);
        if (prev && typeof prev.avatarIndex === "number") {
          avatarIdx = Math.max(0, Math.min(REAL_PORTRAITS.length - 1, prev.avatarIndex));
        }
      }
    } catch (e) {}

    try {
      var sessionRaw = localStorage.getItem("yd245_active_session_v1");
      if (sessionRaw) {
        var s = JSON.parse(sessionRaw);
        var suid = s && (s.uid || s.userId || s.id);
        if (suid) {
          var sid = normalizeId(suid);
          return {
            userId: sid,
            userName: String(s.name || ("Player_" + sid.slice(-4))),
            avatarIndex: avatarIdx,
            loggedIn: true
          };
        }
      }
    } catch (e) {}

    try {
      var raw = localStorage.getItem(ACC_STORE_KEY);
      if (raw) {
        var p = JSON.parse(raw);
        if (p && p.userId) {
          var pid = normalizeId(p.userId);
          return {
            userId: pid,
            userName: String(p.userName || ("Player_" + pid.slice(-4))),
            avatarIndex: typeof p.avatarIndex === "number" ? p.avatarIndex : avatarIdx,
            loggedIn: p.loggedIn !== false
          };
        }
      }
    } catch (e) {}

    var freshId = generateUnique6DigitId();
    var prof = {
      userId: freshId,
      userName: "Player_" + freshId.slice(-4),
      avatarIndex: 0,
      loggedIn: true
    };
    saveProfile(prof);
    return prof;
  }

  function saveProfile(prof) {
    try {
      localStorage.setItem(ACC_STORE_KEY, JSON.stringify({
        userId: normalizeId(prof.userId),
        userName: prof.userName,
        avatarIndex: prof.avatarIndex || 0,
        loggedIn: prof.loggedIn !== false
      }));
    } catch (e) {}
  }

  var profile = loadProfile();

  var state = {
    open: false,
    confirmLogoutOpen: false,
    editOpen: false
  };

  var lockUntil = 0;

  function fmtK(num) {
    var n = Number(num || 0);
    if (!isFinite(n) || n < 0) n = 0;
    var parts = n.toFixed(2).split(".");
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    return "K" + parts[0] + "." + parts[1];
  }

  function parseAmt(val) {
    var v = parseFloat(String(val == null ? "" : val).replace(/[^0-9.-]/g, ""));
    return isFinite(v) ? v : NaN;
  }

  function readBalance() {
    try {
      var sessionRaw = localStorage.getItem("yd245_active_session_v1");
      if (sessionRaw) {
        var s = JSON.parse(sessionRaw);
        if (s && s.balance !== undefined && s.balance !== null && s.balance !== "") {
          var sb = parseAmt(s.balance);
          if (!isNaN(sb)) return Math.max(0, sb);
        }
      }
    } catch (e) {}

    if (typeof window.currentUserBalance === "number" && isFinite(window.currentUserBalance)) {
      return Math.max(0, window.currentUserBalance);
    }

    for (var i = 0; i < BAL_KEYS.length; i++) {
      try {
        var raw = localStorage.getItem(BAL_KEYS[i]);
        if (raw !== null && raw !== "") {
          var v = parseAmt(raw);
          if (!isNaN(v)) return Math.max(0, v);
        }
      } catch (e) {}
    }

    var domCands = ["yd245AccBalText", "meModalUnit", "userUnit"];
    for (var d = 0; d < domCands.length; d++) {
      var el = document.getElementById(domCands[d]);
      if (el && el.textContent) {
        var dv = parseAmt(el.textContent);
        if (!isNaN(dv) && dv > 0) return dv;
      }
    }
    return 0;
  }

  function applyBalanceEverywhere(amount) {
    var next = Math.max(0, Number(amount || 0));
    if (!isFinite(next)) return 0;

    window.currentUserBalance = next;

    try {
      var sessionRaw = localStorage.getItem("yd245_active_session_v1");
      if (sessionRaw) {
        var s = JSON.parse(sessionRaw);
        if (s && typeof s === "object") {
          s.balance = next;
          localStorage.setItem("yd245_active_session_v1", JSON.stringify(s));
        }
      }
    } catch (e) {}

    for (var i = 0; i < BAL_KEYS.length; i++) {
      try {
        localStorage.setItem(BAL_KEYS[i], String(next));
      } catch (e) {}
    }

    var formatted = fmtK(next);
    var accBal = document.getElementById("yd245AccBalText");
    var userUnit = document.getElementById("userUnit");
    var meUnit = document.getElementById("meModalUnit");
    if (accBal && accBal.textContent !== formatted) accBal.textContent = formatted;
    if (userUnit && userUnit.textContent !== formatted) userUnit.textContent = formatted;
    if (meUnit && meUnit.textContent !== formatted) meUnit.textContent = formatted;
    return next;
  }

  window.yd245GetBalance = function () {
    return readBalance();
  };

  window.yd245SetBalance = function (amount) {
    return applyBalanceEverywhere(amount);
  };

  window.yd245CreditAccountBalance = function (delta) {
    var d = parseAmt(delta);
    if (isNaN(d)) return readBalance();
    return applyBalanceEverywhere(readBalance() + d);
  };

  function triggerLobbyModal(kind) {
    var fnNames =
      kind === "withdraw"
        ? ["openWithdrawModal", "openWithdrawPage", "openWithdraw", "showWithdrawModal", "toggleWithdraw"]
        : ["openDepositModal", "openDepositPage", "openDeposit", "showDepositModal", "toggleDeposit"];

    for (var i = 0; i < fnNames.length; i++) {
      if (typeof window[fnNames[i]] === "function") {
        window[fnNames[i]]();
        return true;
      }
    }

    var labels = kind === "withdraw" ? ["ငွေထုတ်ရန်", "ငွေထုတ်"] : ["ငွေသွင်းရန်", "ငွေသွင်း"];
    var els = document.querySelectorAll("button, a, div, span, [role='button']");
    for (var j = 0; j < els.length; j++) {
      var el = els[j];
      if (!el || (el.closest && el.closest("#yd245AccPage, #yd245AccConfirmModal, #yd245AccEditModal, #yd245AuthBox, #yd245NewAgentWrap, #yd245PickerModal"))) continue;
      var txt = String(el.textContent || "").replace(/\s+/g, " ").trim();
      if (labels.indexOf(txt) !== -1) {
        el.click();
        return true;
      }
    }
    return false;
  }

  function ensureStyle() {
    if (document.getElementById("yd245AccStyle")) return;
    var st = document.createElement("style");
    st.id = "yd245AccStyle";
    st.textContent =
      "#yd245AccPage{position:fixed;inset:0;z-index:2147483640;display:none;background:#f3f4f6;color:#111827;overflow-y:auto;padding:0 0 28px;font-family:sans-serif;box-sizing:border-box;}" +
      "#yd245AccPage.is-open{display:block !important;}" +
      ".yd245-acc-topbar{position:sticky;top:0;z-index:10;background:#6d1b24;color:#ffffff;padding:13px 14px;text-align:center;font-size:17px;font-weight:900;letter-spacing:.4px;box-shadow:0 3px 10px rgba(0,0,0,.22);}" +
      "#yd245AccInner{max-width:480px;margin:0 auto;padding:12px;}" +
      ".yd245-acc-hero{position:relative;background:linear-gradient(135deg,#991b1b 0%,#dc2626 55%,#f59e0b 100%);border-radius:16px;padding:16px 14px;text-align:center;box-shadow:0 8px 20px rgba(0,0,0,.18);}" +
      ".yd245-acc-edit-btn{position:absolute;top:12px;right:12px;width:36px;height:36px;border-radius:999px;border:2px solid rgba(255,255,255,.85);background:rgba(15,23,42,.55);color:#fef08a;font-size:16px;font-weight:900;cursor:pointer;display:flex;align-items:center;justify-content:center;}" +
      ".yd245-acc-avatar-wrap{position:relative;width:74px;height:74px;margin:0 auto 8px;cursor:pointer;}" +
      ".yd245-acc-avatar{width:74px;height:74px;border-radius:999px;border:3px solid #ffffff;object-fit:cover;background:#ffffff;box-shadow:0 4px 12px rgba(0,0,0,.25);display:block;}" +
      ".yd245-acc-id{font-size:16px;font-weight:900;color:#ffffff;letter-spacing:.3px;}" +
      ".yd245-acc-sub{font-size:12px;color:#fef9c3;margin-top:2px;font-weight:700;}" +
      ".yd245-acc-bal{margin-top:10px;display:inline-block;background:rgba(15,23,42,.58);border:1px solid rgba(254,240,138,.65);border-radius:999px;padding:6px 16px;font-size:18px;font-weight:900;color:#fef08a;}" +
      ".yd245-acc-card{margin-top:10px;background:#ffffff;border:1px solid #e5e7eb;border-radius:14px;padding:10px;box-shadow:0 2px 8px rgba(0,0,0,.05);}" +
      ".yd245-acc-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;}" +
      ".yd245-acc-row3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;}" +
      ".yd245-acc-btn{background:#ffffff;color:#111827;border:1.5px solid #d1d5db;border-radius:11px;padding:11px 8px;font-size:13px;font-weight:800;cursor:pointer;text-align:center;}" +
      ".yd245-acc-btn.wide{grid-column:1 / -1;}" +
      ".yd245-acc-btn:active{transform:scale(.98);border-color:#dc2626;background:#fef2f2;}" +
      ".yd245-acc-foot{margin-top:12px;display:grid;grid-template-columns:1fr 1.35fr;gap:8px;}" +
      ".yd245-acc-logout{background:#dc2626;color:#ffffff;border:none;border-radius:10px;padding:10px 10px;font-size:12.5px;font-weight:800;cursor:pointer;white-space:nowrap;}" +
      ".yd245-acc-home{background:#16a34a;color:#ffffff;border:none;border-radius:10px;padding:10px 10px;font-size:12.5px;font-weight:800;cursor:pointer;white-space:nowrap;}" +
      "#yd245AccConfirmModal,#yd245AccEditModal{position:fixed;inset:0;z-index:2147483645;display:none;align-items:center;justify-content:center;background:rgba(15,23,42,.72);padding:16px;box-sizing:border-box;}" +
      "#yd245AccConfirmModal.is-open,#yd245AccEditModal.is-open{display:flex !important;}" +
      ".yd245-confirm-box{width:100%;max-width:360px;background:#ffffff;color:#111827;border-radius:16px;padding:18px 16px;box-shadow:0 14px 36px rgba(0,0,0,.35);}" +
      ".yd245-confirm-title{font-size:16px;font-weight:900;color:#6d1b24;margin-bottom:6px;text-align:center;}" +
      ".yd245-confirm-desc{font-size:12.5px;color:#4b5563;margin-bottom:12px;text-align:center;}" +
      ".yd245-edit-label{display:block;font-size:12px;font-weight:800;color:#374151;margin:8px 0 4px;}" +
      ".yd245-edit-input{width:100%;padding:10px;border-radius:10px;border:1px solid #cbd5e1;font-size:14px;box-sizing:border-box;}" +
      ".yd245-edit-input[readonly]{background:#f1f5f9;color:#64748b;}" +
      ".yd245-avatar-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-top:6px;}" +
      ".yd245-avatar-opt{border:2px solid #e5e7eb;border-radius:999px;padding:2px;background:#fff;cursor:pointer;}" +
      ".yd245-avatar-opt.active{border-color:#dc2626;box-shadow:0 0 0 2px rgba(220,38,38,.25);}" +
      ".yd245-avatar-opt img{width:100%;aspect-ratio:1/1;border-radius:999px;display:block;object-fit:cover;}" +
      ".yd245-confirm-actions{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:14px;}" +
      ".yd245-confirm-cancel{background:#f3f4f6;color:#111827;border:1px solid #d1d5db;border-radius:10px;padding:10px;font-size:13px;font-weight:800;cursor:pointer;}" +
      ".yd245-confirm-ok{background:#dc2626;color:#ffffff;border:none;border-radius:10px;padding:10px;font-size:13px;font-weight:900;cursor:pointer;}" +
      "#yd245AccToast{position:fixed;left:50%;bottom:20px;transform:translateX(-50%);z-index:2147483647;background:rgba(17,24,39,.95);color:#fef08a;border:1px solid #facc15;padding:8px 15px;border-radius:999px;font-size:12.5px;font-weight:800;display:none;}";
    (document.head || document.documentElement).appendChild(st);
  }

  function showToast(msg) {
    var t = document.getElementById("yd245AccToast");
    if (!t) return;
    t.textContent = msg;
    t.style.display = "block";
    clearTimeout(window.__yd245AccToastTimer);
    window.__yd245AccToastTimer = setTimeout(function () {
      t.style.display = "none";
    }, 1800);
  }

  function renderAvatarPicker(selectedIdx) {
    var wrap = document.getElementById("yd245AvatarPicker");
    if (!wrap) return;
    wrap.innerHTML = REAL_PORTRAITS.map(function (p, i) {
      var active = i === selectedIdx ? "active" : "";
      return '<button type="button" class="yd245-avatar-opt ' + active + '" data-av-idx="' + i + '" title="' + p.name + '">' +
        '<img src="' + p.src + '" alt="' + p.name + '" />' +
        "</button>";
    }).join("");
    wrap.querySelectorAll("[data-av-idx]").forEach(function (btn) {
      var idx = Number(btn.getAttribute("data-av-idx"));
      bindPhotoFallback(btn.querySelector("img"), idx);
      btn.addEventListener("click", function (ev) {
        ev.stopPropagation();
        profile.avatarIndex = idx;
        saveProfile(profile);
        refreshAccPage();
        renderAvatarPicker(idx);
      });
    });
  }

  function ensurePage() {
    if (!document.body) return;
    ensureStyle();
    if (document.getElementById("yd245AccPage")) return;

    var initIdx = profile.avatarIndex || 0;
    var page = document.createElement("div");
    page.id = "yd245AccPage";
    page.innerHTML =
      '<div class="yd245-acc-topbar">Yd245 lottery</div>' +
      '<div id="yd245AccInner">' +
      '  <div class="yd245-acc-hero">' +
      '    <button type="button" id="yd245AccEditBtn" class="yd245-acc-edit-btn" title="နာမည်နှင့် ပုံပြင်ရန်">✏️</button>' +
      '    <div id="yd245AccAvatarWrap" class="yd245-acc-avatar-wrap" title="ပုံပြောင်းရန် နှိပ်ပါ">' +
      '      <img id="yd245AccAvatarImg" class="yd245-acc-avatar" src="' + REAL_PORTRAITS[initIdx].src + '" alt="Avatar" />' +
      "    </div>" +
      '    <div id="yd245AccIdText" class="yd245-acc-id">ID: ' + profile.userId + '</div>' +
      '    <div id="yd245AccNameText" class="yd245-acc-sub">' + profile.userName + '</div>' +
      '    <div id="yd245AccBalText" class="yd245-acc-bal">K0.00</div>' +
      "  </div>" +
      '  <div class="yd245-acc-card">' +
      '    <div class="yd245-acc-grid">' +
      '      <button type="button" class="yd245-acc-btn" data-acc-action="vip">VIP ဆုကြေး</button>' +
      '      <button type="button" class="yd245-acc-btn" data-acc-action="gift">လက်ဆောင်ကုဒ်</button>' +
      '      <button type="button" class="yd245-acc-btn" data-acc-action="deposit">ငွေသွင်း</button>' +
      '      <button type="button" class="yd245-acc-btn" data-acc-action="withdraw">ငွေထုတ်</button>' +
      '      <button type="button" class="yd245-acc-btn wide" data-acc-action="support">ဖောက်သည်ဝန်ဆောင်မှု</button>' +
      '      <button type="button" class="yd245-acc-btn" data-acc-action="password">စကားဝှတ်ပြင်ရန်</button>' +
      '      <button type="button" class="yd245-acc-btn" data-acc-action="envelope">စာအိတ်</button>' +
      "    </div>" +
      "  </div>" +
      '  <div class="yd245-acc-card">' +
      '    <div class="yd245-acc-row3">' +
      '      <button type="button" class="yd245-acc-btn" data-acc-action="code_check">ကုဒ်ဆေး</button>' +
      '      <button type="button" class="yd245-acc-btn" data-acc-action="tasks">တာဝန်များ</button>' +
      '      <button type="button" class="yd245-acc-btn" data-acc-action="wallet">ပိုက်ဆံအိတ်</button>' +
      "    </div>" +
      "  </div>" +
      '  <div class="yd245-acc-foot">' +
      '    <button type="button" id="yd245AccLogoutBtn" class="yd245-acc-logout">ထွက်ရန်</button>' +
      '    <button type="button" id="yd245AccHomeBtn" class="yd245-acc-home">ပင်မမျက်နှာပြင်ပြန်သွားမည်</button>' +
      "  </div>" +
      "</div>";

    var editModal = document.createElement("div");
    editModal.id = "yd245AccEditModal";
    editModal.innerHTML =
      '<div class="yd245-confirm-box" onclick="event.stopPropagation()">' +
      '  <div class="yd245-confirm-title">အကောင့်ပြင်ဆင်ရန်</div>' +
      '  <label class="yd245-edit-label">ID (ပြောင်းလို့မရပါ)</label>' +
      '  <input id="yd245EditIdInput" class="yd245-edit-input" type="text" readonly />' +
      '  <label class="yd245-edit-label">နာမည်</label>' +
      '  <input id="yd245EditNameInput" class="yd245-edit-input" type="text" maxlength="24" placeholder="နာမည်ရိုက်ထည့်ပါ" />' +
      '  <label class="yd245-edit-label">ပုံပြောင်းရန်</label>' +
      '  <div id="yd245AvatarPicker" class="yd245-avatar-grid"></div>' +
      '  <div class="yd245-confirm-actions">' +
      '    <button type="button" id="yd245EditCancelBtn" class="yd245-confirm-cancel">မလုပ်တော့ပါ</button>' +
      '    <button type="button" id="yd245EditSaveBtn" class="yd245-confirm-ok" style="background:#16a34a;">သိမ်းမည်</button>' +
      "  </div>" +
      "</div>";

    var confirmModal = document.createElement("div");
    confirmModal.id = "yd245AccConfirmModal";
    confirmModal.innerHTML =
      '<div class="yd245-confirm-box" onclick="event.stopPropagation()">' +
      '  <div class="yd245-confirm-title">အကောင့်မှ ထွက်မည်လား?</div>' +
      '  <div class="yd245-confirm-desc">အတည်ပြုပါက လော့အင်နှင့် အကောင့်သစ်ဖွင့်ရန် မျက်နှာပြင်သို့ ပြန်သွားပါမည်။</div>' +
      '  <div class="yd245-confirm-actions">' +
      '    <button type="button" id="yd245ConfirmCancelBtn" class="yd245-confirm-cancel">မလုပ်တော့ပါ</button>' +
      '    <button type="button" id="yd245ConfirmOkBtn" class="yd245-confirm-ok">အတည်ပြု</button>' +
      "  </div>" +
      "</div>";

    var toast = document.createElement("div");
    toast.id = "yd245AccToast";

    document.body.appendChild(page);
    document.body.appendChild(editModal);
    document.body.appendChild(confirmModal);
    document.body.appendChild(toast);

    bindPhotoFallback(document.getElementById("yd245AccAvatarImg"), initIdx);

    document.getElementById("yd245AccEditBtn").addEventListener("click", function (ev) {
      ev.stopPropagation();
      openEditModal();
    });

    document.getElementById("yd245AccAvatarWrap").addEventListener("click", function (ev) {
      ev.stopPropagation();
      profile.avatarIndex = ((profile.avatarIndex || 0) + 1) % REAL_PORTRAITS.length;
      saveProfile(profile);
      refreshAccPage();
      showToast("ပုံပြောင်းပြီးပါပြီ (" + (profile.avatarIndex + 1) + "/7)");
    });

    document.getElementById("yd245EditCancelBtn").addEventListener("click", function (ev) {
      ev.stopPropagation();
      closeEditModal();
    });

    document.getElementById("yd245EditSaveBtn").addEventListener("click", function (ev) {
      ev.stopPropagation();
      var nextName = String(document.getElementById("yd245EditNameInput").value || "").trim();
      if (nextName) profile.userName = nextName;
      saveProfile(profile);
      refreshAccPage();
      closeEditModal();
      showToast("နာမည်နှင့် ပုံ သိမ်းပြီးပါပြီ");
    });

    editModal.addEventListener("click", function () {
      closeEditModal();
    });

    page.querySelectorAll("[data-acc-action]").forEach(function (btn) {
      btn.addEventListener("click", function (ev) {
        ev.stopPropagation();
        var act = btn.getAttribute("data-acc-action");
        if (typeof window.yd245AccOnAction === "function") {
          window.yd245AccOnAction(act);
          return;
        }
        if (act === "withdraw" || act === "deposit") {
          forceCloseAccPage();
          var opened = triggerLobbyModal(act);
          if (!opened) showToast(btn.textContent + " (JS ချိတ်ရန် အသင့်)");
          return;
        }
        showToast(btn.textContent + " (JS ချိတ်ရန် အသင့်)");
      });
    });

    document.getElementById("yd245AccLogoutBtn").addEventListener("click", function (ev) {
      ev.stopPropagation();
      openConfirmLogout();
    });

    document.getElementById("yd245AccHomeBtn").addEventListener("click", function (ev) {
      ev.stopPropagation();
      forceCloseAccPage();
    });

    document.getElementById("yd245ConfirmCancelBtn").addEventListener("click", function (ev) {
      ev.stopPropagation();
      closeConfirmLogout();
    });

    document.getElementById("yd245ConfirmOkBtn").addEventListener("click", function (ev) {
      ev.stopPropagation();
      closeConfirmLogout();
      forceCloseAccPage();
      if (window.YD245Login && typeof window.YD245Login.logout === "function") {
        window.YD245Login.logout();
      } else {
        try {
          localStorage.removeItem("yd245_active_session_v1");
        } catch (e) {}
        var authBox = document.getElementById("yd245AuthBox");
        if (authBox) authBox.style.display = "flex";
      }
    });

    confirmModal.addEventListener("click", function () {
      closeConfirmLogout();
    });
  }

  function openEditModal() {
    ensurePage();
    state.editOpen = true;
    document.getElementById("yd245EditIdInput").value = profile.userId;
    document.getElementById("yd245EditNameInput").value = profile.userName;
    renderAvatarPicker(profile.avatarIndex || 0);
    document.getElementById("yd245AccEditModal").classList.add("is-open");
  }

  function closeEditModal() {
    state.editOpen = false;
    var m = document.getElementById("yd245AccEditModal");
    if (m) m.classList.remove("is-open");
  }

  function openConfirmLogout() {
    ensurePage();
    state.confirmLogoutOpen = true;
    var m = document.getElementById("yd245AccConfirmModal");
    if (m) m.classList.add("is-open");
  }

  function closeConfirmLogout() {
    state.confirmLogoutOpen = false;
    var m = document.getElementById("yd245AccConfirmModal");
    if (m) m.classList.remove("is-open");
  }

  function refreshAccPage() {
    ensurePage();
    profile = loadProfile();
    var p = document.getElementById("yd245AccPage");
    if (!p) return;
    var idx = profile.avatarIndex || 0;
    var img = document.getElementById("yd245AccAvatarImg");
    if (img) {
      bindPhotoFallback(img, idx);
      img.src = REAL_PORTRAITS[idx].src;
    }
    document.getElementById("yd245AccIdText").textContent = "ID: " + profile.userId;
    document.getElementById("yd245AccNameText").textContent = profile.userName;
    applyBalanceEverywhere(readBalance());
  }

  function forceCloseAccPage() {
    lockUntil = 0;
    state.open = false;
    closeConfirmLogout();
    closeEditModal();
    var p = document.getElementById("yd245AccPage");
    if (p) {
      p.classList.remove("is-open");
      p.style.setProperty("display", "none", "important");
    }
  }

  window.openAccPage = function () {
    lockUntil = Date.now() + 800;
    state.open = true;
    refreshAccPage();
    var p = document.getElementById("yd245AccPage");
    if (p) {
      p.classList.add("is-open");
      p.style.setProperty("display", "block", "important");
      p.style.setProperty("z-index", "2147483640", "important");
      p.scrollTop = 0;
    }
  };

  window.closeAccPage = function () {
    if (Date.now() < lockUntil) return;
    forceCloseAccPage();
  };

  window.yd245GetAccountProfile = function () {
    profile = loadProfile();
    return { userId: profile.userId, userName: profile.userName };
  };

  function isAccTrigger(ev) {
    var target = ev && ev.target;
    var el = target && target.closest ? target.closest("button, div, span, a, [role='button']") : target;
    if (el && !(el.closest && el.closest("#yd245AccPage, #yd245AccConfirmModal, #yd245AccEditModal, #yd245AuthBox, #yd245NewAgentWrap, #yd245PickerModal"))) {
      var txt = String(el.textContent || "").replace(/\s+/g, " ").trim();
      if (/ID:\s*\d+/i.test(txt) || /Player_\d+/i.test(txt)) return true;
    }

    var x = typeof ev.clientX === "number" ? ev.clientX : -1;
    var y = typeof ev.clientY === "number" ? ev.clientY : -1;
    var vw = window.innerWidth || document.documentElement.clientWidth || 0;
    var vh = window.innerHeight || document.documentElement.clientHeight || 0;
    if (x >= vw * 0.72 && y >= vh * 0.90) {
      if (!target || !(target.closest && target.closest("#yd245AccPage, #yd245AccConfirmModal, #yd245AccEditModal, #yd245AuthBox, #yd245NewAgentWrap, #yd245PickerModal"))) {
        return true;
      }
    }
    return false;
  }

  document.addEventListener(
    "click",
    function (ev) {
      if (state.open) return;
      var authBox = document.getElementById("yd245AuthBox");
      if (authBox && getComputedStyle(authBox).display !== "none") return;
      if (!isAccTrigger(ev)) return;
      ev.preventDefault();
      ev.stopPropagation();
      if (typeof ev.stopImmediatePropagation === "function") {
        ev.stopImmediatePropagation();
      }
      window.openAccPage();
    },
    true
  );

  setInterval(function () {
    applyBalanceEverywhere(readBalance());
    if (!state.open) return;
    var p = document.getElementById("yd245AccPage");
    if (p && getComputedStyle(p).display === "none") {
      p.classList.add("is-open");
      p.style.setProperty("display", "block", "important");
    }
  }, 400);

  if (document.body) {
    ensurePage();
    applyBalanceEverywhere(readBalance());
  } else {
    document.addEventListener("DOMContentLoaded", function () {
      ensurePage();
      applyBalanceEverywhere(readBalance());
    });
  }
})();
