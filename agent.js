(function () {
  "use strict";

  var BASE_GAME_URL = "https://yeh79457-blip.github.io/Yd245lottery/";
  var DEFAULT_SERVER_BASE = "https://yd245lottery.onrender.com";
  var STORAGE_PREFIX = "yd245_simple_agent_v1_";
  var COMMISSION_RATE = 0.006;
  var DAILY_CHECKIN_MIN_DEPOSIT = 5000;

  var CHECKIN_REWARDS = [
    { day: 1, amount: 100 },
    { day: 2, amount: 200 },
    { day: 3, amount: 400 },
    { day: 4, amount: 600 },
    { day: 5, amount: 1000 },
    { day: 6, amount: 2000 },
    { day: 7, amount: 4000 }
  ];

  var GIFT_CODES = {
    YD245GIFT: 500,
    YD245VIP: 1000,
    LUCKY777: 300
  };

  var INVITE_TIERS = [
    { tier: 1, invites: 1, minDeposit: 5000, reward: 1000 },
    { tier: 2, invites: 2, minDeposit: 5000, reward: 1500 },
    { tier: 3, invites: 3, minDeposit: 10000, reward: 2000 },
    { tier: 4, invites: 4, minDeposit: 15000, reward: 4000 },
    { tier: 5, invites: 5, minDeposit: 20000, reward: 6500 },
    { tier: 6, invites: 10, minDeposit: 20000, reward: 10000 },
    { tier: 7, invites: 15, minDeposit: 20000, reward: 15000 },
    { tier: 8, invites: 20, minDeposit: 30000, reward: 20000 },
    { tier: 9, invites: 30, minDeposit: 30000, reward: 30000 },
    { tier: 10, invites: 40, minDeposit: 30000, reward: 40000 },
    { tier: 11, invites: 50, minDeposit: 40000, reward: 55000 },
    { tier: 12, invites: 70, minDeposit: 40000, reward: 75000 },
    { tier: 13, invites: 100, minDeposit: 50000, reward: 110000 },
    { tier: 14, invites: 130, minDeposit: 50000, reward: 145000 },
    { tier: 15, invites: 160, minDeposit: 50000, reward: 180000 },
    { tier: 16, invites: 200, minDeposit: 60000, reward: 230000 },
    { tier: 17, invites: 250, minDeposit: 60000, reward: 290000 },
    { tier: 18, invites: 300, minDeposit: 60000, reward: 350000 },
    { tier: 19, invites: 400, minDeposit: 80000, reward: 480000 },
    { tier: 20, invites: 500, minDeposit: 80000, reward: 600000 },
    { tier: 21, invites: 650, minDeposit: 80000, reward: 780000 },
    { tier: 22, invites: 800, minDeposit: 100000, reward: 980000 },
    { tier: 23, invites: 1000, minDeposit: 100000, reward: 1250000 },
    { tier: 24, invites: 1250, minDeposit: 100000, reward: 1550000 },
    { tier: 25, invites: 1500, minDeposit: 120000, reward: 1900000 },
    { tier: 26, invites: 1800, minDeposit: 120000, reward: 2300000 },
    { tier: 27, invites: 2200, minDeposit: 120000, reward: 2800000 },
    { tier: 28, invites: 2600, minDeposit: 150000, reward: 3400000 },
    { tier: 29, invites: 3000, minDeposit: 150000, reward: 4000000 },
    { tier: 30, invites: 3500, minDeposit: 150000, reward: 4700000 },
    { tier: 31, invites: 4000, minDeposit: 150000, reward: 5500000 },
    { tier: 32, invites: 4800, minDeposit: 180000, reward: 6600000 },
    { tier: 33, invites: 5600, minDeposit: 180000, reward: 7800000 },
    { tier: 34, invites: 6500, minDeposit: 180000, reward: 9200000 },
    { tier: 35, invites: 7500, minDeposit: 200000, reward: 10800000 },
    { tier: 36, invites: 8500, minDeposit: 200000, reward: 12200000 },
    { tier: 37, invites: 9200, minDeposit: 200000, reward: 13500000 },
    { tier: 38, invites: 10000, minDeposit: 200000, reward: 14500000 },
    { tier: 39, invites: 15000, minDeposit: 200000, reward: 15000000 },
    { tier: 40, invites: 20000, minDeposit: 200000, reward: 31320000 }
  ];

  var TG_ICON = '<svg viewBox="0 0 24 24" width="24" height="24" fill="#fff" aria-label="Telegram"><path d="M9.78 18.65l.28-4.23 7.68-6.92c.34-.31-.07-.46-.52-.19L7.74 13.3 3.64 12c-.88-.25-.89-.86.2-1.3l15.97-6.16c.73-.33 1.43.18 1.15 1.3l-2.72 12.81c-.19.91-.74 1.13-1.5.71L12.6 16.3l-1.99 1.93c-.23.23-.42.42-.83.42z"/></svg>';
  var VIBER_ICON = '<svg viewBox="0 0 24 24" width="24" height="24" fill="#fff" aria-label="Viber"><path d="M17.7 3.2C15.5 2 10.6 1.9 7.5 3.6 4.7 5.1 3.7 8.1 3.6 11.7c-.1 3 .4 5.9 2.9 7.2v3.1l2.7-1.5c1.1.3 2.2.4 3.3.4 4.9 0 8.6-2.4 9.3-7.6.6-4.4-.5-8.7-3.3-10.1zm-1.1 11.8c-.4.9-1.4 1.6-2.3 1.7-.7.1-1.3-.2-2.2-.6-2.1-.9-4.1-2.6-5.5-4.7-.5-.8-.8-1.5-.7-2.2.1-.9.8-1.9 1.7-2.3.4-.2.8-.1 1.1.2l1.2 1.7c.2.3.2.7 0 1l-.5.7c-.1.2-.1.5 0 .7.6.9 1.4 1.7 2.3 2.3.2.1.5.1.7 0l.7-.5c.3-.2.7-.2 1 0l1.7 1.2c.3.2.4.7.2 1.1z"/></svg>';
  var MESSENGER_ICON = '<svg viewBox="0 0 24 24" width="24" height="24" fill="#fff" aria-label="Messenger"><path d="M12 2C6.48 2 2 6.15 2 11.27c0 2.92 1.45 5.52 3.72 7.22V22l3.4-1.87c.9.25 1.87.39 2.88.39 5.52 0 10-4.15 10-9.27S17.52 2 12 2zm1.07 12.48l-2.54-2.71-4.96 2.71 5.46-5.79 2.6 2.71 4.9-2.71-5.46 5.79z"/></svg>';

  function pad2(n) { return n < 10 ? "0" + n : String(n); }
  function isoFromDate(d) {
    return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate());
  }
  function dotFromIso(iso) {
    var p = String(iso || "").split("-");
    if (p.length !== 3) return iso;
    return Number(p[1]) + "." + Number(p[2]) + "." + p[0];
  }
  function todayIso() { return isoFromDate(new Date()); }
  function prevIsoDate(iso) {
    var p = String(iso || "").split("-");
    if (p.length !== 3) return todayIso();
    var dt = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]) - 1);
    return isoFromDate(dt);
  }
  function nowStamp() {
    var d = new Date();
    return isoFromDate(d) + " " + pad2(d.getHours()) + ":" + pad2(d.getMinutes()) + ":" + pad2(d.getSeconds());
  }
  function getRecentDates(days) {
    var out = [];
    var now = new Date();
    for (var i = 0; i < days; i++) {
      var dt = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      out.push(isoFromDate(dt));
    }
    return out;
  }
  function formatKyat(num) {
    var n = Number(num || 0);
    if (!isFinite(n)) n = 0;
    var parts = n.toFixed(2).split(".");
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    return "K" + parts[0] + "." + parts[1];
  }

  function normalizeAgentId(raw) {
    var digits = String(raw || "").replace(/\D/g, "");
    if (!digits) return "";
    var m245 = digits.match(/^(\d{5,12})245\1$/);
    if (m245 && m245[1]) return m245[1];
    if (digits.length > 12 && digits.length % 2 === 0) {
      var half = digits.slice(0, digits.length / 2);
      if (digits === half + half) return half;
    }
    return digits;
  }

  function getAgentId() {
    try {
      var s = JSON.parse(localStorage.getItem("yd245_active_session_v1") || "null");
      if (s && (s.uid || s.userId || s.id)) {
        var d = normalizeAgentId(s.uid || s.userId || s.id);
        if (d) return d;
      }
    } catch (e) {}
    var el = document.getElementById("displayId") || document.getElementById("meModalId");
    if (el && el.textContent) {
      var m = normalizeAgentId(el.textContent);
      if (m) return m;
    }
    return "54287614";
  }

  function getServerBase() {
    var base = String(window.YD245_SERVER_BASE || "").replace(/\/+$/, "");
    if (base) return base;
    var evUrl = String(window.YD245_SERVER_URL || "");
    if (evUrl.indexOf("/api/events") !== -1) return evUrl.replace(/\/api\/events.*$/, "");
    return DEFAULT_SERVER_BASE;
  }

  function loadData() {
    var key = STORAGE_PREFIX + getAgentId();
    var fallback = {
      members: [],
      dailyDeposits: {},
      checkinDay: 0,
      lastCheckinDate: "",
      claimedTiers: [],
      claimedGifts: [],
      bonuses: []
    };
    try {
      var raw = JSON.parse(localStorage.getItem(key) || "null");
      if (!raw || typeof raw !== "object") return fallback;
      return {
        members: Array.isArray(raw.members) ? raw.members : [],
        dailyDeposits: raw.dailyDeposits && typeof raw.dailyDeposits === "object" ? raw.dailyDeposits : {},
        checkinDay: Number(raw.checkinDay || 0),
        lastCheckinDate: String(raw.lastCheckinDate || ""),
        claimedTiers: Array.isArray(raw.claimedTiers) ? raw.claimedTiers : [],
        claimedGifts: Array.isArray(raw.claimedGifts) ? raw.claimedGifts : [],
        bonuses: Array.isArray(raw.bonuses) ? raw.bonuses : []
      };
    } catch (e) {
      return fallback;
    }
  }

  function saveData(data) {
    try {
      localStorage.setItem(STORAGE_PREFIX + getAgentId(), JSON.stringify(data));
    } catch (e) {}
  }

  function mergeMembers(localList, serverList) {
    var map = {};
    function put(item) {
      if (!item || typeof item !== "object") return;
      var id = String(item.id || item.uid || item.userId || "").trim();
      if (!id) return;
      var dep = Number(item.deposit || 0);
      var bet = Number(item.bet || 0);
      var prev = map[id];
      if (!prev) {
        map[id] = {
          id: id,
          phone: String(item.phone || ""),
          deposit: dep,
          firstDeposit: Boolean(item.firstDeposit || dep > 0),
          firstDepositAmount: Number(item.firstDepositAmount != null ? item.firstDepositAmount : (dep > 0 ? dep : 0)),
          bet: bet,
          date: String(item.date || todayIso()),
          joinedAt: String(item.joinedAt || nowStamp())
        };
      } else {
        var maxDep = Math.max(prev.deposit, dep);
        map[id] = {
          id: id,
          phone: prev.phone || String(item.phone || ""),
          deposit: maxDep,
          firstDeposit: Boolean(prev.firstDeposit || item.firstDeposit || maxDep > 0),
          firstDepositAmount: Math.max(prev.firstDepositAmount || 0, Number(item.firstDepositAmount || 0), maxDep > 0 ? maxDep : 0),
          bet: Math.max(prev.bet, bet),
          date: prev.date || String(item.date || todayIso()),
          joinedAt: prev.joinedAt || String(item.joinedAt || nowStamp())
        };
      }
    }
    (Array.isArray(serverList) ? serverList : []).forEach(put);
    (Array.isArray(localList) ? localList : []).forEach(put);
    return Object.keys(map).map(function (k) { return map[k]; });
  }

  function syncFromServer() {
    var base = getServerBase();
    var agentId = getAgentId();
    if (!base || !agentId || typeof fetch !== "function") return;
    state.syncText = "Syncing...";
    updateSyncLabel();
    fetch(base + "/api/invites/members?agentId=" + encodeURIComponent(agentId))
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(function (res) {
        var list = (res && Array.isArray(res.members)) ? res.members : [];
        var data = loadData();
        data.members = mergeMembers(data.members, list);
        saveData(data);
        state.data = data;
        state.syncText = "Server: " + list.length + " ဦး";
        updateSyncLabel();
        if (state.open && state.view === "main") render();
      })
      .catch(function () {
        state.syncText = "Local mode";
        updateSyncLabel();
      });
  }

  function bindMemberOnServer(agentId, user) {
    var base = getServerBase();
    var aid = normalizeAgentId(agentId);
    if (!base || !aid || !user || !user.uid || typeof fetch !== "function") return;
    fetch(base + "/api/invites/bind", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        agentId: aid,
        inviteCode: String(user.inviteCode || aid),
        joinType: "code",
        member: {
          id: String(user.uid),
          phone: String(user.phone || ""),
          name: String(user.name || ""),
          deposit: Number(user.deposit || 0),
          bet: Number(user.bet || 0),
          firstDeposit: Number(user.deposit || 0) > 0,
          joinedAt: nowStamp(),
          date: todayIso()
        }
      })
    }).then(function () {
      if (getAgentId() === aid) syncFromServer();
    }).catch(function () {});
  }

  function creditWallet(amount) {
    var amt = Number(amount || 0);
    if (!isFinite(amt) || amt <= 0) return;
    var uid = getAgentId();
    var nextBal = 0;
    try {
      var raw = localStorage.getItem("yd245_wallet_balance_v1_" + uid) ||
        localStorage.getItem("yd245_wallet_balance_v1") ||
        window.currentUserBalance || "0";
      var cur = Number(String(raw).replace(/[^0-9.-]/g, ""));
      nextBal = Math.round(((isNaN(cur) ? 0 : cur) + amt) * 100) / 100;
      window.currentUserBalance = nextBal;
      localStorage.setItem("yd245_wallet_balance_v1", String(nextBal));
      localStorage.setItem("yd245_wallet_balance_v1_" + uid, String(nextBal));
    } catch (e) {}
    try {
      window.dispatchEvent(new CustomEvent("yd245:balance-updated", {
        detail: { balance: nextBal, userId: uid, source: "agent", skipTurnoverSync: true }
      }));
    } catch (e) {}
  }

  var state = {
    open: false,
    view: "main",
    selectedDate: todayIso(),
    search: "",
    toast: "",
    syncText: "",
    data: loadData()
  };

  function updateSyncLabel() {
    var el = document.getElementById("yd245AgentSyncLbl");
    if (el) el.textContent = state.syncText || "";
  }

  function toast(msg) {
    state.toast = msg;
    render();
    clearTimeout(window.__yd245SimpleAgentToast);
    window.__yd245SimpleAgentToast = setTimeout(function () {
      state.toast = "";
      render();
    }, 2000);
  }

  function getInviteLink() {
    return BASE_GAME_URL + "#/register?invitationCode=" + encodeURIComponent(getAgentId());
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).catch(function () {});
    }
    try {
      var ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    } catch (e) {}
    toast("ဖိတ်ခေါ်လင့် ကူးယူပြီးပါပြီ");
  }

  function ensureStyle() {
    if (document.getElementById("yd245SimpleAgentStyle")) return;
    var st = document.createElement("style");
    st.id = "yd245SimpleAgentStyle";
    st.textContent =
      "#yd245AgentWrap{position:fixed;inset:0;z-index:2147483647;background:rgba(0,0,0,.55);display:none;justify-content:center;font-family:sans-serif;}" +
      "#yd245AgentPanel{width:100%;max-width:480px;height:100vh;background:#f4f6f8;color:#111827;display:flex;flex-direction:column;overflow:hidden;}" +
      ".yd245-ah{display:flex;align-items:center;justify-content:space-between;padding:12px 16px;background:#dc2626;color:#fff;}" +
      ".yd245-as{flex:1;overflow-y:auto;padding:12px;}" +
      ".yd245-abox{background:linear-gradient(180deg,#16a34a 0%,#22c55e 100%);color:#fff;border-radius:14px;padding:14px;text-align:center;margin-bottom:10px;}" +
      ".yd245-date-row{display:flex;justify-content:center;align-items:center;gap:6px;margin-bottom:8px;}" +
      ".yd245-date-sel{background:#fff;color:#15803d;border:none;border-radius:999px;padding:4px 12px;font-size:12px;font-weight:800;cursor:pointer;}" +
      ".yd245-arow{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:10px;}" +
      ".yd245-abtn{background:#fff;color:#15803d;border:1px solid #bbf7d0;border-radius:10px;padding:9px 6px;font-size:11.5px;font-weight:800;cursor:pointer;}" +
      ".yd245-abtn-y{background:#fef08a;color:#991b1b;border:1px solid #fde047;border-radius:10px;padding:9px 6px;font-size:11.5px;font-weight:800;cursor:pointer;}" +
      ".yd245-acard{background:#fff;border-radius:12px;padding:12px;margin-bottom:10px;}" +
      ".yd245-a2{display:grid;grid-template-columns:1fr 1fr;gap:10px;text-align:center;padding-top:8px;border-top:1px solid #f1f5f9;}" +
      ".yd245-anum{font-size:17px;font-weight:900;}" +
      ".yd245-albl{font-size:12px;color:#4b5563;font-weight:700;}" +
      ".yd245-apri{width:100%;border:none;border-radius:999px;padding:10px;background:#16a34a;color:#fff;font-weight:800;cursor:pointer;}" +
      ".yd245-ainp{width:100%;padding:9px 12px;border-radius:8px;border:1px solid #d1d5db;background:#fff;color:#111827;box-sizing:border-box;margin-bottom:8px;font-weight:700;}" +
      ".yd245-share-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-top:12px;}" +
      ".yd245-share-btn{border:none;border-radius:12px;padding:12px 6px;color:#fff;display:flex;align-items:center;justify-content:center;cursor:pointer;}" +
      ".yd245-rule-title{font-weight:900;font-size:13.5px;margin-bottom:8px;color:#111827;}" +
      ".yd245-rule-list{margin:0;padding-left:18px;font-size:12.5px;line-height:1.7;color:#374151;}";
    document.head.appendChild(st);
  }

  function render() {
    ensureStyle();
    var wrap = document.getElementById("yd245AgentWrap");
    if (!wrap) {
      wrap = document.createElement("div");
      wrap.id = "yd245AgentWrap";
      document.body.appendChild(wrap);
    }
    if (!state.open) {
      wrap.style.display = "none";
      return;
    }
    wrap.style.display = "flex";

    var id = getAgentId();
    var d = state.data;
    var toastHtml = state.toast
      ? '<div style="position:fixed;top:14%;left:50%;transform:translateX(-50%);z-index:2147483647;background:#111827;color:#fff;padding:8px 14px;border-radius:10px;font-size:12.5px;font-weight:800;">' + state.toast + "</div>"
      : "";

    if (state.view === "invite") {
      wrap.innerHTML =
        '<div id="yd245AgentPanel" onclick="event.stopPropagation()">' +
        '<div class="yd245-ah"><button type="button" onclick="yd245AgentBack()" style="background:none;border:none;color:#fff;font-size:18px;">&lt;</button><strong>ဖိတ်ခေါ်လင့်</strong><button type="button" onclick="yd245AgentClose()" style="background:none;border:none;color:#fff;font-size:20px;">&times;</button></div>' +
        '<div class="yd245-as">' +
        '<div class="yd245-acard">' +
        '<div style="font-weight:900;margin-bottom:6px;">အေးဂျင့် ID: ' + id + '</div>' +
        '<div style="background:#f4f6f8;padding:10px;border-radius:8px;font-size:12px;word-break:break-all;margin-bottom:10px;">' + getInviteLink() + '</div>' +
        '<button type="button" class="yd245-apri" onclick="yd245AgentCopy()">လင့်ခ် ကူးယူမည်</button>' +
        '<div class="yd245-share-grid">' +
        '<button type="button" class="yd245-share-btn" style="background:#0088cc;" onclick="yd245AgentShare(\'tg\')">' + TG_ICON + '</button>' +
        '<button type="button" class="yd245-share-btn" style="background:#7360f2;" onclick="yd245AgentShare(\'viber\')">' + VIBER_ICON + '</button>' +
        '<button type="button" class="yd245-share-btn" style="background:#0084ff;" onclick="yd245AgentShare(\'messenger\')">' + MESSENGER_ICON + '</button>' +
        '</div>' +
        '</div>' +
        '<div class="yd245-acard">' +
        '<div class="yd245-rule-title">အေးဂျင့် လမ်းညွှန်ချက်နှင့် စည်းကမ်းချက်များ</div>' +
        '<ul class="yd245-rule-list">' +
        '<li>မိမိ၏ ဖိတ်ခေါ်လင့်မှတစ်ဆင့် စာရင်းသွင်းပြီး ငွေဖြည့်ကစားသော မန်ဘာများအတွက် ဖိတ်ခေါ်ဆုကြေးနှင့် ကော်မရှင် ရရှိမည်။</li>' +
        '<li>လက်အောက်မန်ဘာများ၏ လောင်းကြေးအပေါ် ကော်မရှင် 0.6% တွက်ချက်ပေးမည် (ည 12:00 ကျော်မှ T+1 ပေါ်မည်)။</li>' +
        '<li>နေ့စဉ် Check-in ဆုကြေးရယူရန် တစ်ရက် ငွေသွင်း K5,000 ပြည့်မီရမည်။</li>' +
        '<li>အကောင့်ပွားခြင်း၊ ကိုယ့်အကောင့်ကိုယ် ပြန်ဖိတ်ခြင်း သို့မဟုတ် လိမ်လည်မှုပြုလုပ်ပါက ဆုကြေးများ ပယ်ဖျက်ခံရနိုင်သည်။</li>' +
        '</ul>' +
        '</div>' +
        '</div>' +
        toastHtml + "</div>";
      return;
    }

    if (state.view === "reward") {
      var totalInv = d.members.length;
      var tierHtml = INVITE_TIERS.map(function (t) {
        var qualified = d.members.filter(function (m) {
          return Number(m.deposit || 0) >= t.minDeposit;
        }).length;
        var claimed = d.claimedTiers.indexOf(t.tier) !== -1;
        var ok = !claimed && totalInv >= t.invites && qualified >= t.invites;
        return (
          '<div class="yd245-acard">' +
          '<div style="display:flex;justify-content:space-between;margin-bottom:6px;"><strong>ဆု ' + t.tier + ' (' + t.invites + ' ဦး)</strong><span style="color:#d97706;font-weight:900;">' + formatKyat(t.reward) + '</span></div>' +
          '<div style="font-size:12px;color:#4b5563;margin-bottom:8px;">ငွေဖြည့်ပမာဏ: <strong style="color:#dc2626;">' + formatKyat(t.minDeposit) + '</strong> | ဖိတ်ခေါ် ' + totalInv + '/' + t.invites + ' | ငွေသွင်း ' + qualified + '/' + t.invites + '</div>' +
          (claimed
            ? '<button class="yd245-apri" style="background:#9ca3af;" disabled>ရယူပြီး</button>'
            : (ok
                ? '<button class="yd245-apri" onclick="yd245AgentClaimTier(' + t.tier + ')">ယူမည်</button>'
                : '<button class="yd245-apri" style="background:#d1d5db;" disabled>မပြည့်သေးပါ</button>')) +
          "</div>"
        );
      }).join("");

      wrap.innerHTML =
        '<div id="yd245AgentPanel" onclick="event.stopPropagation()">' +
        '<div class="yd245-ah"><button type="button" onclick="yd245AgentBack()" style="background:none;border:none;color:#fff;font-size:18px;">&lt;</button><strong>ဖိတ်ခေါ်ဆုကြေး</strong><button type="button" onclick="yd245AgentClose()" style="background:none;border:none;color:#fff;font-size:20px;">&times;</button></div>' +
        '<div class="yd245-as">' + tierHtml + "</div>" + toastHtml + "</div>";
      return;
    }

    if (state.view === "bonus") {
      var tIso = todayIso();
      var todayDep = Number((d.dailyDeposits && d.dailyDeposits[tIso]) || 0);
      var canCheckin = d.lastCheckinDate !== tIso && d.checkinDay < 7 && todayDep >= DAILY_CHECKIN_MIN_DEPOSIT;
      var nextObj = CHECKIN_REWARDS[Math.min(d.checkinDay, 6)];

      var dayGrid = CHECKIN_REWARDS.map(function (r, idx) {
        var done = idx < d.checkinDay;
        var isToday = d.lastCheckinDate !== tIso && idx === d.checkinDay;
        return (
          '<div style="background:' + (done ? "#dcfce7" : (isToday ? "#fef9c3" : "#f3f4f6")) + ';border:1px solid ' + (done ? "#16a34a" : (isToday ? "#f59e0b" : "#e5e7eb")) + ';border-radius:8px;padding:6px 4px;text-align:center;">' +
          '<div style="font-size:11px;font-weight:800;">' + r.day + ' ရက်</div>' +
          '<div style="font-size:11.5px;font-weight:900;">K' + r.amount + '</div>' +
          '<div style="font-size:10px;color:#4b5563;">' + (done ? "ယူပြီး" : (isToday ? "ယနေ့" : "မရသေး")) + "</div>" +
          "</div>"
        );
      }).join("");

      var logs = d.bonuses.length
        ? d.bonuses.map(function (b) {
            return '<div class="yd245-acard" style="display:flex;justify-content:space-between;"><span>' + b.title + '</span><strong>+K' + b.amount + '</strong></div>';
          }).join("")
        : '<div class="yd245-acard" style="text-align:center;color:#6b7280;">ဘောနက်မှတ်တမ်း မရှိသေးပါ။</div>';

      wrap.innerHTML =
        '<div id="yd245AgentPanel" onclick="event.stopPropagation()">' +
        '<div class="yd245-ah"><button type="button" onclick="yd245AgentBack()" style="background:none;border:none;color:#fff;font-size:18px;">&lt;</button><strong>ဘောနက်များ</strong><button type="button" onclick="yd245AgentClose()" style="background:none;border:none;color:#fff;font-size:20px;">&times;</button></div>' +
        '<div class="yd245-as">' +
        '<div class="yd245-acard">' +
        '<div style="display:flex;justify-content:space-between;margin-bottom:6px;"><strong>နေ့စဉ် Check-in (' + d.checkinDay + '/7)</strong><span style="font-size:12px;color:#16a34a;font-weight:800;">' + formatKyat(todayDep) + ' / K5,000.00</span></div>' +
        '<div style="font-size:12px;color:#4b5563;margin-bottom:8px;">တစ်ရက် ငွေသွင်း K5,000 ပြည့်ပါက ၁ ရက်စာ ရယူနိုင်သည်။</div>' +
        '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-bottom:10px;">' + dayGrid + '</div>' +
        '<button type="button" class="yd245-apri" ' + (canCheckin ? "" : "disabled style='background:#9ca3af;'") + ' onclick="yd245AgentCheckin()">' +
        (d.lastCheckinDate === tIso ? "ဒီနေ့ယူပြီးပါပြီ" : "ယူမည် (+K" + nextObj.amount + ")") +
        "</button></div>" +
        '<div class="yd245-acard"><div style="font-weight:900;margin-bottom:6px;">လက်ဆောင်ကုဒ်</div><input id="yd245GiftInp" class="yd245-ainp" placeholder="YD245GIFT / YD245VIP / LUCKY777" /><button type="button" class="yd245-apri" onclick="yd245AgentGift()">လက်ခံသည်</button></div>' +
        logs + "</div>" + toastHtml + "</div>";
      return;
    }

    var selDate = state.selectedDate || todayIso();
    var settledDate = prevIsoDate(selDate);
    var isSettled = selDate !== todayIso();

    var dateOptions = getRecentDates(15).map(function (iso) {
      var sel = iso === selDate ? " selected" : "";
      return '<option value="' + iso + '"' + sel + '>' + dotFromIso(iso) + "</option>";
    }).join("");

    var settledMembers = isSettled
      ? d.members.filter(function (m) {
          return String(m.date || todayIso()) <= settledDate;
        })
      : [];

    var q = state.search.trim().toLowerCase();
    var filtered = q
      ? settledMembers.filter(function (m) {
          return String(m.id).toLowerCase().indexOf(q) !== -1 || String(m.phone || "").toLowerCase().indexOf(q) !== -1;
        })
      : settledMembers;

    var depSum = 0, betSum = 0, dayNew = 0;
    var firstDepositors = [];
    settledMembers.forEach(function (m) {
      var dep = Number(m.deposit || 0);
      var bet = Number(m.bet || 0);
      depSum += dep;
      betSum += bet;
      if (String(m.date || "") === settledDate) dayNew += 1;
      if (dep > 0 || m.firstDeposit) firstDepositors.push(m);
    });

    var commRaw = Math.round(betSum * COMMISSION_RATE * 1000) / 1000;
    var commDisplay = isSettled ? formatKyat(commRaw) : "K0.00";

    var firstDepListHtml = firstDepositors.length
      ? firstDepositors.map(function (m) {
          var amt = Number(m.firstDepositAmount != null ? m.firstDepositAmount : (m.deposit || 0));
          return (
            '<div style="display:flex;justify-content:space-between;align-items:center;padding:7px 0;border-top:1px solid #f1f5f9;font-size:12.5px;">' +
            '<div><strong>ID: ' + m.id + '</strong> <span style="color:#6b7280;">(' + (m.phone || "-") + ')</span></div>' +
            '<strong style="color:#16a34a;">' + formatKyat(amt) + '</strong>' +
            '</div>'
          );
        }).join("")
      : '<div style="text-align:center;color:#6b7280;font-size:12px;padding:8px 0;">မနက်ဖြန် 00:00 ကျော်မှ ပေါ်မည်။</div>';

    var memHtml = filtered.length
      ? filtered.map(function (m) {
          return '<div class="yd245-acard"><div style="display:flex;justify-content:space-between;font-weight:900;margin-bottom:4px;"><span>ID: ' + m.id + '</span><span>' + (m.phone || "-") + '</span></div><div style="display:flex;justify-content:space-between;font-size:12.5px;"><span>ငွေသွင်း: ' + formatKyat(m.deposit || 0) + '</span><span>လောင်းကြေး: ' + formatKyat(m.bet || 0) + '</span></div></div>';
        }).join("")
      : '<div class="yd245-acard" style="text-align:center;color:#6b7280;">လက်အောက်ငယ်သား စာရင်း 0 ရှိပါသည်။</div>';

    wrap.innerHTML =
      '<div id="yd245AgentPanel" onclick="event.stopPropagation()">' +
      '<div class="yd245-ah"><strong>YD245 အေးဂျင့်</strong><button type="button" onclick="yd245AgentClose()" style="background:none;border:none;color:#fff;font-size:20px;">&times;</button></div>' +
      '<div class="yd245-as">' +
      '<div style="display:flex;justify-content:space-between;font-size:11px;color:#6b7280;margin-bottom:6px;"><span>ID: ' + id + '</span><span id="yd245AgentSyncLbl">' + (state.syncText || "") + '</span></div>' +
      '<div class="yd245-abox">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;"><button type="button" class="yd245-abtn" onclick="yd245AgentOpenInvite()">ဖိတ်ခေါ်လင့်</button><button type="button" class="yd245-abtn" style="padding:5px 8px;" onclick="yd245AgentSync()">Refresh</button></div>' +
      '<div style="font-size:12px;font-weight:800;">ကော်မရှင်</div>' +
      '<div style="font-size:28px;font-weight:900;margin:4px 0;">' + commDisplay + '</div>' +
      '<div class="yd245-date-row"><select class="yd245-date-sel" onchange="yd245AgentSetDate(this.value)">' + dateOptions + '</select></div>' +
      '<input class="yd245-ainp" style="margin:0;" placeholder="ID သို့မဟုတ် ဖုန်း ရိုက်ရှာပါ..." value="' + state.search.replace(/"/g, "&quot;") + '" oninput="yd245AgentSearch(this.value)" />' +
      '</div>' +
      '<div class="yd245-arow">' +
      '<button type="button" class="yd245-abtn" onclick="yd245AgentOpenBonus()">ဘောနက်များ</button>' +
      '<button type="button" class="yd245-abtn-y" onclick="yd245AgentOpenReward()">ဖိတ်ခေါ်ဆုကြေး</button>' +
      '</div>' +
      '<div class="yd245-acard">' +
      '<div style="text-align:center;margin-bottom:8px;"><div class="yd245-anum">' + settledMembers.length + '</div><div class="yd245-albl">စုစုပေါင်းမန်ဘာ</div></div>' +
      '<div class="yd245-a2">' +
      '<div><div class="yd245-anum">' + dayNew + '</div><div class="yd245-albl">စာရင်းပိတ်ရက် မန်ဘာသစ်</div></div>' +
      '<div><div class="yd245-anum">' + formatKyat(depSum) + '</div><div class="yd245-albl">ငွေသွင်းစုစုပေါင်း</div></div>' +
      '</div>' +
      '<div class="yd245-a2">' +
      '<div><div class="yd245-anum">' + formatKyat(betSum) + '</div><div class="yd245-albl">လောင်းကြေးစုစုပေါင်း</div></div>' +
      '<div><div class="yd245-anum">' + firstDepositors.length + '</div><div class="yd245-albl">ပထမဆုံးငွေသွင်းသူ</div></div>' +
      '</div>' +
      '</div>' +
      '<div class="yd245-acard">' +
      '<div style="font-weight:900;font-size:13px;margin-bottom:4px;">ပထမဆုံးငွေသွင်းသူ စာရင်း</div>' +
      firstDepListHtml +
      '</div>' +
      memHtml +
      "</div>" + toastHtml + "</div>";
  }

  window.yd245OpenAgent = function () { state.data = loadData(); state.selectedDate = todayIso(); state.open = true; state.view = "main"; render(); syncFromServer(); };
  window.yd245AgentSetDate = function (iso) { state.selectedDate = String(iso || todayIso()); render(); };
  window.yd245AgentSync = function () { syncFromServer(); };
  window.yd245AgentClose = function () { state.open = false; render(); };
  window.yd245AgentBack = function () { state.view = "main"; render(); };
  window.yd245AgentOpenInvite = function () { state.view = "invite"; render(); };
  window.yd245AgentCopy = function () { copyText(getInviteLink()); };
  window.yd245AgentShare = function (platform) {
    var link = getInviteLink();
    var text = "YD245 ဖိတ်ခေါ်လင့်: " + link;
    if (platform === "tg") {
      window.open("https://t.me/share/url?url=" + encodeURIComponent(link) + "&text=" + encodeURIComponent("YD245 ဖိတ်ခေါ်လင့်"), "_blank");
      return;
    }
    if (platform === "viber") {
      window.location.href = "viber://forward?text=" + encodeURIComponent(text);
      return;
    }
    if (platform === "messenger") {
      if (navigator.share) {
        navigator.share({ title: "YD245", text: text, url: link }).catch(function () {});
        return;
      }
      window.open("https://www.facebook.com/dialog/send?link=" + encodeURIComponent(link) + "&redirect_uri=" + encodeURIComponent(BASE_GAME_URL), "_blank");
      return;
    }
  };
  window.yd245AgentOpenReward = function () { state.view = "reward"; render(); };
  window.yd245AgentOpenBonus = function () { state.view = "bonus"; render(); };
  window.yd245AgentSearch = function (v) { state.search = String(v || ""); render(); };

  window.yd245AgentClaimTier = function (tierNum) {
    var t = INVITE_TIERS.find(function (x) { return x.tier === tierNum; });
    if (!t || state.data.claimedTiers.indexOf(tierNum) !== -1) return;
    var qualified = state.data.members.filter(function (m) { return Number(m.deposit || 0) >= t.minDeposit; }).length;
    if (state.data.members.length < t.invites || qualified < t.invites) return;
    state.data.claimedTiers.push(tierNum);
    state.data.bonuses.unshift({ title: "ဖိတ်ခေါ်ဆု " + tierNum, amount: t.reward, time: nowStamp() });
    saveData(state.data);
    creditWallet(t.reward);
    toast("ဆုကြေး K" + t.reward + " ရရှိပါပြီ");
  };

  window.yd245AgentCheckin = function () {
    var tIso = todayIso();
    var todayDep = Number((state.data.dailyDeposits && state.data.dailyDeposits[tIso]) || 0);
    if (state.data.lastCheckinDate === tIso || state.data.checkinDay >= 7 || todayDep < DAILY_CHECKIN_MIN_DEPOSIT) return;
    var amt = CHECKIN_REWARDS[state.data.checkinDay].amount;
    state.data.checkinDay += 1;
    state.data.lastCheckinDate = tIso;
    state.data.bonuses.unshift({ title: "Check-in Day " + state.data.checkinDay, amount: amt, time: nowStamp() });
    saveData(state.data);
    creditWallet(amt);
    toast("Check-in +K" + amt + " ရရှိပါပြီ");
  };

  window.yd245AgentGift = function () {
    var inp = document.getElementById("yd245GiftInp");
    var code = String((inp && inp.value) || "").trim().toUpperCase();
    var amt = GIFT_CODES[code];
    if (!amt) return toast("ကုဒ် မှားယွင်းနေပါတယ်");
    if (state.data.claimedGifts.indexOf(code) !== -1) return toast("ယူပြီးသား ကုဒ်ဖြစ်ပါတယ်");
    state.data.claimedGifts.push(code);
    state.data.bonuses.unshift({ title: "လက်ဆောင်ကုဒ် " + code, amount: amt, time: nowStamp() });
    saveData(state.data);
    creditWallet(amt);
    toast("လက်ဆောင် +K" + amt + " ရရှိပါပြီ");
  };

  window.openAgent = window.yd245OpenAgent;

  window.addEventListener("yd245:deposit-approved", function (ev) {
    var d = ev && ev.detail ? ev.detail : {};
    var amt = Number(d.amount || 0);
    if (amt <= 0) return;
    var iso = d.date || todayIso();
    var data = loadData();
    data.dailyDeposits[iso] = Number(data.dailyDeposits[iso] || 0) + amt;
    if (d.memberId) {
      var target = data.members.find(function (m) { return String(m.id) === String(d.memberId); });
      if (target) {
        if (!target.firstDeposit) {
          target.firstDeposit = true;
          target.firstDepositAmount = amt;
        }
        target.deposit = Number(target.deposit || 0) + amt;
      }
    }
    saveData(data);
    state.data = data;
    if (state.open) render();
  });

  window.addEventListener("yd245:player-bet", function (ev) {
    var d = ev && ev.detail ? ev.detail : {};
    var amt = Number(d.amount || d.betAmount || 0);
    var mid = String(d.memberId || d.userId || "");
    if (amt <= 0 || !mid) return;
    var data = loadData();
    var target = data.members.find(function (m) { return String(m.id) === mid; });
    if (target) {
      target.bet = Number(target.bet || 0) + amt;
      saveData(data);
      state.data = data;
      if (state.open) render();
    }
  });

  window.addEventListener("yd245:invite-joined", function (ev) {
    var detail = ev && ev.detail ? ev.detail : {};
    var u = detail.user;
    if (!u || !u.uid) return;
    var agentId = normalizeAgentId(detail.agentId || u.inviteCode || "");
    bindMemberOnServer(agentId, u);
    if (agentId && agentId === getAgentId()) {
      var d = loadData();
      if (!d.members.some(function (m) { return String(m.id) === String(u.uid); })) {
        var dep = Number(u.deposit || 0);
        d.members.unshift({
          id: String(u.uid),
          phone: String(u.phone || ""),
          deposit: dep,
          firstDeposit: dep > 0,
          firstDepositAmount: dep > 0 ? dep : 0,
          bet: Number(u.bet || 0),
          date: todayIso(),
          joinedAt: nowStamp()
        });
        saveData(d);
        state.data = d;
        if (state.open) render();
      }
    }
  });

  document.addEventListener("click", function (ev) {
    var el = ev.target && ev.target.closest ? ev.target.closest("button, div, span, a, [role='button']") : null;
    if (!el || (el.closest && el.closest("#yd245AgentWrap"))) return;
    var txt = String(el.textContent || "").replace(/\s+/g, " ").trim();
    if (el.id === "yd245BottomPromoBtn" || el.id === "agentBtn" || txt === "အေးဂျင့်" || txt === "ပရိုမိုးရှင်း") {
      ev.preventDefault();
      ev.stopPropagation();
      window.yd245OpenAgent();
    }
  }, true);
})();
