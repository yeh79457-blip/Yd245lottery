(function () {
  "use strict";

  var USERS_KEY = "yd245_registered_users_v1";
  var SESSION_KEY = "yd245_active_session_v1";
  var COOLDOWN_PREFIX = "yd245_pw_last_changed_v1_";
  var MONTH_MS = 30 * 24 * 60 * 60 * 1000;

  var countdownTimer = null;

  function loadUsers() {
    try {
      var parsed = JSON.parse(localStorage.getItem(USERS_KEY) || "[]");
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      return [];
    }
  }

  function saveUsers(users) {
    try {
      localStorage.setItem(USERS_KEY, JSON.stringify(users));
    } catch (e) {}
  }

  function loadSession() {
    try {
      return JSON.parse(localStorage.getItem(SESSION_KEY) || "null");
    } catch (e) {
      return null;
    }
  }

  function saveSession(sessionData) {
    try {
      localStorage.setItem(SESSION_KEY, JSON.stringify(sessionData));
    } catch (e) {}
  }

  function getAccountKey() {
    var session = loadSession();
    if (session && session.phone) return String(session.phone).trim();
    if (session && session.uid) return String(session.uid).trim();
    if (typeof window.yd245GetAccountProfile === "function") {
      var prof = window.yd245GetAccountProfile();
      if (prof && prof.userId) return String(prof.userId).trim();
    }
    return "default_user";
  }

  function getLastChangedMs() {
    try {
      var raw = localStorage.getItem(COOLDOWN_PREFIX + getAccountKey()) || "0";
      var ts = parseInt(raw, 10);
      return isFinite(ts) && ts > 0 ? ts : 0;
    } catch (e) {
      return 0;
    }
  }

  function setLastChangedMs(ts) {
    try {
      localStorage.setItem(COOLDOWN_PREFIX + getAccountKey(), String(ts));
    } catch (e) {}
  }

  function formatRemaining(ms) {
    var totalSec = Math.max(0, Math.floor(ms / 1000));
    var days = Math.floor(totalSec / 86400);
    var hours = Math.floor((totalSec % 86400) / 3600);
    var mins = Math.floor((totalSec % 3600) / 60);
    var secs = totalSec % 60;
    var pad = function (n) {
      return n < 10 ? "0" + n : String(n);
    };
    return days + " ရက် " + pad(hours) + " နာရီ " + pad(mins) + " မိနစ် " + pad(secs) + " စက္ကန့်";
  }

  function ensureStyle() {
    if (document.getElementById("yd245PwStyle")) return;
    var st = document.createElement("style");
    st.id = "yd245PwStyle";
    st.textContent = [
      "#yd245PwModal{position:fixed;inset:0;z-index:2147483647;display:none;flex-direction:column;background:linear-gradient(180deg,#450a0a 0%,#111827 55%,#0b1120 100%);color:#fff;overflow-y:auto;box-sizing:border-box;font-family:sans-serif;}",
      "#yd245PwModal.is-open{display:flex !important;}",
      ".yd245-pw-topbar{position:sticky;top:0;z-index:10;display:flex;align-items:center;justify-content:space-between;padding:13px 16px;background:#6d1b24;border-bottom:1px solid rgba(254,240,138,.35);}",
      ".yd245-pw-title{font-size:17px;font-weight:900;color:#fef08a;}",
      ".yd245-pw-close{border:none;border-radius:9px;background:#f59e0b;color:#111827;padding:7px 12px;font-size:12.5px;font-weight:900;cursor:pointer;}",
      ".yd245-pw-body{width:100%;max-width:460px;margin:0 auto;padding:16px;box-sizing:border-box;}",
      ".yd245-pw-card{background:#ffffff;color:#111827;border-radius:16px;padding:16px;box-shadow:0 12px 30px rgba(0,0,0,.35);}",
      ".yd245-pw-group{margin-bottom:12px;}",
      ".yd245-pw-label{display:block;font-size:12.5px;font-weight:800;color:#374151;margin-bottom:5px;}",
      ".yd245-pw-input{width:100%;box-sizing:border-box;border:1.5px solid #d1d5db;border-radius:11px;padding:11px 12px;font-size:14px;background:#f9fafb;color:#111827;outline:none;}",
      ".yd245-pw-input:focus{border-color:#dc2626;background:#ffffff;}",
      ".yd245-pw-submit{width:100%;border:none;border-radius:11px;padding:12px;background:#dc2626;color:#ffffff;font-size:14.5px;font-weight:900;cursor:pointer;}",
      ".yd245-pw-submit:disabled{background:#9ca3af;cursor:not-allowed;}",
      ".yd245-pw-msg{margin-top:10px;min-height:20px;font-size:12.5px;font-weight:800;text-align:center;}",
      ".yd245-pw-msg.ok{color:#16a34a;}",
      ".yd245-pw-msg.err{color:#dc2626;}",
      ".yd245-pw-note{margin-top:12px;padding:12px;border-radius:12px;background:#fef2f2;border:1px solid #fecaca;text-align:center;}",
      ".yd245-pw-note-main{font-size:13px;font-weight:900;color:#991b1b;}",
      ".yd245-pw-countdown{margin-top:6px;font-size:12.5px;font-weight:800;color:#1f2937;}"
    ].join("\n");
    (document.head || document.documentElement).appendChild(st);
  }

  function setPwMessage(text, type) {
    var el = document.getElementById("yd245PwMsg");
    if (!el) return;
    el.textContent = text || "";
    el.className = "yd245-pw-msg" + (type ? " " + type : "");
  }

  function updateCooldownUI() {
    var cdEl = document.getElementById("yd245PwCountdown");
    var btn = document.getElementById("yd245PwSubmitBtn");
    var lastTs = getLastChangedMs();
    var elapsed = lastTs ? (Date.now() - lastTs) : MONTH_MS;
    var remaining = MONTH_MS - elapsed;

    if (lastTs > 0 && remaining > 0) {
      if (cdEl) cdEl.textContent = "နောက်တစ်ကြိမ် ပြောင်းရန် ကျန်ချိန်: " + formatRemaining(remaining);
      if (btn) btn.disabled = true;
    } else {
      if (cdEl) cdEl.textContent = "ယခု ပြောင်းလဲနိုင်ပါသည်။";
      if (btn) btn.disabled = false;
    }
  }

  function startCooldownTicker() {
    stopCooldownTicker();
    updateCooldownUI();
    countdownTimer = setInterval(updateCooldownUI, 1000);
  }

  function stopCooldownTicker() {
    if (countdownTimer) {
      clearInterval(countdownTimer);
      countdownTimer = null;
    }
  }

  function ensureModal() {
    if (!document.body) return;
    ensureStyle();
    if (document.getElementById("yd245PwModal")) return;

    var modal = document.createElement("div");
    modal.id = "yd245PwModal";
    modal.innerHTML = [
      '<div class="yd245-pw-topbar">',
      '  <div class="yd245-pw-title">စကားဝှတ်ပြင်ရန်</div>',
      '  <button type="button" class="yd245-pw-close" id="yd245PwCloseBtn">← Back</button>',
      "</div>",
      '<div class="yd245-pw-body">',
      '  <form class="yd245-pw-card" id="yd245PwForm" autocomplete="off">',
      '    <div class="yd245-pw-group">',
      '      <label class="yd245-pw-label" for="yd245CurPwInput">လက်ရှိ စကားဝှတ်</label>',
      '      <input type="password" class="yd245-pw-input" id="yd245CurPwInput" placeholder="အခုလက်ရှိ စကားဝှတ်ထည့်ပါ" required>',
      "    </div>",
      '    <div class="yd245-pw-group">',
      '      <label class="yd245-pw-label" for="yd245NewPwInput">စကားဝှတ်အသစ်</label>',
      '      <input type="password" class="yd245-pw-input" id="yd245NewPwInput" placeholder="စကားဝှတ်အသစ်ထည့်ပါ (အနည်းဆုံး ၄ လုံး)" required>',
      "    </div>",
      '    <div class="yd245-pw-group">',
      '      <label class="yd245-pw-label" for="yd245ConfirmPwInput">အတည်ပြု စကားဝှတ်</label>',
      '      <input type="password" class="yd245-pw-input" id="yd245ConfirmPwInput" placeholder="စကားဝှတ်အသစ်ကို ထပ်ထည့်ပါ" required>',
      "    </div>",
      '    <button type="submit" class="yd245-pw-submit" id="yd245PwSubmitBtn">ပြောင်းရန်</button>',
      '    <div class="yd245-pw-msg" id="yd245PwMsg"></div>',
      '    <div class="yd245-pw-note">',
      '      <div class="yd245-pw-note-main">တစ်လလျှင် တစ်ကြိမ်သာပြောင်းခွင့်ရှိသည်။</div>',
      '      <div class="yd245-pw-countdown" id="yd245PwCountdown"></div>',
      "    </div>",
      "  </form>",
      "</div>"
    ].join("\n");
    document.body.appendChild(modal);

    document.getElementById("yd245PwCloseBtn").addEventListener("click", function (ev) {
      ev.stopPropagation();
      closePasswordChangeModal();
    });

    document.getElementById("yd245PwForm").addEventListener("submit", function (ev) {
      ev.preventDefault();
      handleChangePassword();
    });
  }

  function handleChangePassword() {
    var lastTs = getLastChangedMs();
    if (lastTs > 0 && (Date.now() - lastTs) < MONTH_MS) {
      setPwMessage("တစ်လလျှင် တစ်ကြိမ်သာပြောင်းခွင့်ရှိသည်။", "err");
      updateCooldownUI();
      return;
    }

    var curPw = String((document.getElementById("yd245CurPwInput") || {}).value || "");
    var newPw = String((document.getElementById("yd245NewPwInput") || {}).value || "");
    var confirmPw = String((document.getElementById("yd245ConfirmPwInput") || {}).value || "");

    if (!curPw) {
      setPwMessage("လက်ရှိ စကားဝှတ်ထည့်ပါ။", "err");
      return;
    }
    if (newPw.length < 4) {
      setPwMessage("စကားဝှတ်အသစ်ကို အနည်းဆုံး ၄ လုံး ထည့်ပါ။", "err");
      return;
    }
    if (newPw !== confirmPw) {
      setPwMessage("စကားဝှတ်အသစ်နှင့် အတည်ပြုစကားဝှတ် မတူညီပါ။", "err");
      return;
    }
    if (newPw === curPw) {
      setPwMessage("စကားဝှတ်အသစ်သည် လက်ရှိစကားဝှတ်နှင့် မတူရပါ။", "err");
      return;
    }

    var users = loadUsers();
    var session = loadSession();
    var matchedIndex = -1;

    if (session && session.phone) {
      matchedIndex = users.findIndex(function (u) {
        return String(u.phone) === String(session.phone);
      });
    }

    if (matchedIndex === -1) {
      matchedIndex = users.findIndex(function (u) {
        return String(u.password) === curPw;
      });
    }

    if (matchedIndex !== -1) {
      if (String(users[matchedIndex].password) !== curPw) {
        setPwMessage("လက်ရှိ စကားဝှတ် မှားယွင်းနေပါသည်။", "err");
        return;
      }
      var duplicatePw = users.some(function (u, idx) {
        return idx !== matchedIndex && String(u.password) === newPw;
      });
      if (duplicatePw) {
        setPwMessage("ဤစကားဝှတ်ကို အခြားအကောင့်တွင် အသုံးပြုပြီးသား ဖြစ်နေပါသည်။", "err");
        return;
      }
      users[matchedIndex].password = newPw;
      saveUsers(users);
      if (session) {
        session.password = newPw;
        saveSession(session);
      }
    } else {
      try {
        var localPw = localStorage.getItem("yd245_fallback_pw_" + getAccountKey());
        if (localPw && localPw !== curPw) {
          setPwMessage("လက်ရှိ စကားဝှတ် မှားယွင်းနေပါသည်။", "err");
          return;
        }
        localStorage.setItem("yd245_fallback_pw_" + getAccountKey(), newPw);
      } catch (e) {}
    }

    setLastChangedMs(Date.now());
    document.getElementById("yd245CurPwInput").value = "";
    document.getElementById("yd245NewPwInput").value = "";
    document.getElementById("yd245ConfirmPwInput").value = "";
    setPwMessage("စကားဝှတ် ပြောင်းလဲပြီးပါပြီ။", "ok");
    startCooldownTicker();
  }

  function openPasswordChangeModal() {
    ensureModal();
    setPwMessage("", "");
    var modal = document.getElementById("yd245PwModal");
    if (modal) {
      modal.classList.add("is-open");
      modal.style.setProperty("display", "flex", "important");
      modal.scrollTop = 0;
    }
    startCooldownTicker();
  }

  function closePasswordChangeModal() {
    stopCooldownTicker();
    var modal = document.getElementById("yd245PwModal");
    if (modal) {
      modal.classList.remove("is-open");
      modal.style.setProperty("display", "none", "important");
    }
  }

  var prevAccOnAction = window.yd245AccOnAction;
  window.yd245AccOnAction = function (act) {
    if (act === "password") {
      openPasswordChangeModal();
      return;
    }
    if (typeof prevAccOnAction === "function") {
      return prevAccOnAction(act);
    }
  };

  window.openPasswordChangeModal = openPasswordChangeModal;
  window.closePasswordChangeModal = closePasswordChangeModal;
})();
