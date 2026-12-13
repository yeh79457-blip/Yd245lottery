(function () {
  var DATES_LIST = [
    "2026-12-08",
    "2026-12-07",
    "2026-12-06",
    "2026-12-05",
    "2026-12-04",
    "2026-11-30"
  ];

  var TIER_OPTIONS = [
    { value: "all", label: "အားလုံး" },
    { value: "1", label: "အဆင့် ၁" },
    { value: "2", label: "အဆင့် ၂" }
  ];

  var agentState = {
    open: false,
    subView: "main", // "main" | "subordinates" | "commission_detail" | "invite_rules"
    tierFilter: "all",
    dateFilter: "2026-12-07",
    searchQuery: "",
    pickerType: null, // null | "tier" | "date"
    tempTier: "all",
    tempDate: "2026-12-07",
    toastMsg: ""
  };

  function getUid() {
    if (window.currentUserId) return String(window.currentUserId).trim();
    var el = document.getElementById("displayId") || document.getElementById("meModalId");
    if (el && el.textContent) {
      var m = String(el.textContent).match(/(\d{5,})/);
      if (m && m[1]) return m[1];
    }
    try {
      var aid = localStorage.getItem("activePlayerId");
      if (aid) return String(aid).trim();
    } catch (e) {}
    return "17651668";
  }

  function getInviteCode() {
    var uid = getUid();
    var digits = uid.replace(/\D/g, "");
    if (!digits) digits = "17651668";
    return ("8212" + digits.slice(-6)).slice(0, 10);
  }

  function getDownlineRecords() {
    var baseUid = getUid();
    var seed = Number(baseUid.replace(/\D/g, "").slice(-3) || "168");
    return [
      {
        uid: String(808824 + (seed % 50)),
        level: 1,
        deposit: 40000,
        bet: 46700,
        commission: 186.8,
        date: "2026-12-07",
        firstDeposit: true
      },
      {
        uid: String(826602 + (seed % 50)),
        level: 1,
        deposit: 10000,
        bet: 41180,
        commission: 164.72,
        date: "2026-12-07",
        firstDeposit: false
      },
      {
        uid: String(839110 + (seed % 50)),
        level: 2,
        deposit: 50000,
        bet: 39240,
        commission: 132.52,
        date: "2026-12-07",
        firstDeposit: false
      },
      {
        uid: String(841205 + (seed % 50)),
        level: 1,
        deposit: 30000,
        bet: 52000,
        commission: 195.0,
        date: "2026-12-08",
        firstDeposit: true
      },
      {
        uid: String(852918 + (seed % 50)),
        level: 2,
        deposit: 25000,
        bet: 28400,
        commission: 88.4,
        date: "2026-12-08",
        firstDeposit: false
      }
    ];
  }

  function getFilteredRecords() {
    var q = String(agentState.searchQuery || "").trim().toLowerCase();
    return getDownlineRecords().filter(function (r) {
      var matchTier = agentState.tierFilter === "all" || String(r.level) === String(agentState.tierFilter);
      var matchDate = !agentState.dateFilter || r.date === agentState.dateFilter;
      var matchQ = !q || r.uid.toLowerCase().indexOf(q) !== -1;
      return matchTier && matchDate && matchQ;
    });
  }

  function showAgentToast(msg) {
    agentState.toastMsg = msg;
    renderAgentOverlay();
    clearTimeout(window.__yd245AgentToastTimer);
    window.__yd245AgentToastTimer = setTimeout(function () {
      agentState.toastMsg = "";
      renderAgentOverlay();
    }, 1800);
  }

  function copyToClipboard(text, label) {
    var str = String(text || "");
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(str).catch(function () {});
    }
    try {
      var ta = document.createElement("textarea");
      ta.value = str;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    } catch (e) {}
    showAgentToast((label || "ကုဒ်") + " ကူးယူပြီးပါပြီ: " + str);
  }

  function ensureAgentStyles() {
    if (document.getElementById("yd245AgentSystemStyle")) return;
    var st = document.createElement("style");
    st.id = "yd245AgentSystemStyle";
    st.textContent =
      "#yd245AgentOverlay {" +
      "  position: fixed;" +
      "  inset: 0;" +
      "  z-index: 2147483645;" +
      "  background: rgba(0,0,0,0.55);" +
      "  display: none;" +
      "  justify-content: center;" +
      "  font-family: sans-serif;" +
      "}" +
      "#yd245AgentSheet {" +
      "  width: 100%;" +
      "  max-width: 480px;" +
      "  height: 100vh;" +
      "  background: #f4f6f8;" +
      "  display: flex;" +
      "  flex-direction: column;" +
      "  overflow: hidden;" +
      "  position: relative;" +
      "}" +
      ".yd245-ag-top {" +
      "  background: #ffffff;" +
      "  padding: 12px 14px;" +
      "  display: flex;" +
      "  align-items: center;" +
      "  justify-content: space-between;" +
      "  border-bottom: 1px solid #e5e7eb;" +
      "  flex-shrink: 0;" +
      "}" +
      ".yd245-ag-body {" +
      "  flex: 1;" +
      "  overflow-y: auto;" +
      "  padding-bottom: 24px;" +
      "}" +
      ".yd245-ag-hero {" +
      "  background: linear-gradient(180deg, #16a34a 0%, #22c55e 68%, #f4f6f8 100%);" +
      "  padding: 16px 12px 6px 12px;" +
      "  text-align: center;" +
      "  color: #ffffff;" +
      "}" +
      ".yd245-ag-comm-num {" +
      "  font-size: 28px;" +
      "  font-weight: 900;" +
      "  line-height: 1.2;" +
      "  margin-bottom: 6px;" +
      "}" +
      ".yd245-ag-pill {" +
      "  display: inline-block;" +
      "  background: rgba(255,255,255,0.22);" +
      "  color: #ffffff;" +
      "  font-size: 12px;" +
      "  font-weight: 800;" +
      "  padding: 3px 12px;" +
      "  border-radius: 999px;" +
      "  margin-bottom: 6px;" +
      "}" +
      ".yd245-ag-subnote {" +
      "  font-size: 11px;" +
      "  opacity: 0.92;" +
      "  margin-bottom: 12px;" +
      "}" +
      ".yd245-ag-matrix {" +
      "  background: #ffffff;" +
      "  border-radius: 14px;" +
      "  overflow: hidden;" +
      "  box-shadow: 0 3px 10px rgba(0,0,0,0.06);" +
      "  color: #111827;" +
      "}" +
      ".yd245-ag-mhead {" +
      "  display: grid;" +
      "  grid-template-columns: 1fr 1fr;" +
      "  background: #16a34a;" +
      "  color: #ffffff;" +
      "  font-size: 13px;" +
      "  font-weight: 800;" +
      "}" +
      ".yd245-ag-mhead div {" +
      "  padding: 9px 6px;" +
      "  text-align: center;" +
      "}" +
      ".yd245-ag-mhead div:first-child {" +
      "  border-right: 1px solid rgba(255,255,255,0.25);" +
      "}" +
      ".yd245-ag-mrow {" +
      "  display: grid;" +
      "  grid-template-columns: 1fr 1fr;" +
      "  padding: 10px 6px;" +
      "  border-bottom: 1px solid #f1f5f9;" +
      "}" +
      ".yd245-ag-mrow:last-child { border-bottom: none; }" +
      ".yd245-ag-mcell {" +
      "  text-align: center;" +
      "  padding: 0 4px;" +
      "}" +
      ".yd245-ag-mcell:first-child { border-right: 1px solid #f1f5f9; }" +
      ".yd245-ag-mval {" +
      "  font-size: 14px;" +
      "  font-weight: 900;" +
      "  color: #111827;" +
      "}" +
      ".yd245-ag-mval.amber { color: #f59e0b; }" +
      ".yd245-ag-mlbl {" +
      "  font-size: 10.5px;" +
      "  color: #6b7280;" +
      "  margin-top: 2px;" +
      "}" +
      ".yd245-ag-cta {" +
      "  margin: 12px;" +
      "  background: linear-gradient(90deg, #16a34a, #22c55e);" +
      "  color: #ffffff;" +
      "  border: none;" +
      "  border-radius: 999px;" +
      "  padding: 12px 16px;" +
      "  width: calc(100% - 24px);" +
      "  font-size: 15px;" +
      "  font-weight: 900;" +
      "  cursor: pointer;" +
      "  box-shadow: 0 5px 14px rgba(22,163,74,0.28);" +
      "}" +
      ".yd245-ag-menu-list {" +
      "  padding: 0 12px 10px 12px;" +
      "  display: flex;" +
      "  flex-direction: column;" +
      "  gap: 8px;" +
      "}" +
      ".yd245-ag-menu-item {" +
      "  background: #ffffff;" +
      "  border: none;" +
      "  border-radius: 12px;" +
      "  padding: 12px 14px;" +
      "  display: flex;" +
      "  align-items: center;" +
      "  justify-content: space-between;" +
      "  font-size: 13.5px;" +
      "  font-weight: 800;" +
      "  color: #1f2937;" +
      "  cursor: pointer;" +
      "  box-shadow: 0 1px 4px rgba(0,0,0,0.04);" +
      "  text-align: left;" +
      "}" +
      ".yd245-ag-card {" +
      "  background: #ffffff;" +
      "  margin: 0 12px 12px 12px;" +
      "  border-radius: 12px;" +
      "  padding: 12px;" +
      "  box-shadow: 0 1px 4px rgba(0,0,0,0.04);" +
      "}" +
      ".yd245-ag-sub-grid {" +
      "  display: grid;" +
      "  grid-template-columns: 1fr 1fr;" +
      "  gap: 10px 8px;" +
      "  text-align: center;" +
      "}" +
      ".yd245-ag-sub-row {" +
      "  display: flex;" +
      "  justify-content: space-between;" +
      "  font-size: 12px;" +
      "  padding: 4px 0;" +
      "  color: #4b5563;" +
      "}" +
      ".yd245-ag-picker-backdrop {" +
      "  position: fixed;" +
      "  inset: 0;" +
      "  z-index: 2147483647;" +
      "  background: rgba(0,0,0,0.45);" +
      "  display: flex;" +
      "  align-items: flex-end;" +
      "  justify-content: center;" +
      "}" +
      ".yd245-ag-picker-sheet {" +
      "  width: 100%;" +
      "  max-width: 480px;" +
      "  background: #ffffff;" +
      "  border-radius: 16px 16px 0 0;" +
      "  overflow: hidden;" +
      "}" +
      ".yd245-ag-picker-head {" +
      "  display: flex;" +
      "  align-items: center;" +
      "  justify-content: space-between;" +
      "  padding: 11px 16px;" +
      "  border-bottom: 1px solid #f1f5f9;" +
      "  font-size: 13.5px;" +
      "  font-weight: 800;" +
      "}" +
      ".yd245-ag-wheel-opt {" +
      "  padding: 9px 14px;" +
      "  text-align: center;" +
      "  font-size: 14px;" +
      "  cursor: pointer;" +
      "  border-radius: 8px;" +
      "}" +
      ".yd245-ag-wheel-opt.active {" +
      "  background: #f3f4f6;" +
      "  font-weight: 900;" +
      "  color: #111827;" +
      "}";
    document.head.appendChild(st);
  }

  function renderMainView() {
    var code = getInviteCode();
    return `
      <div class="yd245-ag-top">
        <span style="width:24px;"></span>
        <strong style="font-size:16px;color:#111827;">အေးဂျင့်စီ</strong>
        <button type="button" onclick="yd245CloseAgentModal()" style="background:none;border:none;font-size:18px;color:#16a34a;font-weight:900;cursor:pointer;">✕</button>
      </div>

      <div class="yd245-ag-body">
        <div class="yd245-ag-hero">
          <div class="yd245-ag-comm-num">484.04</div>
          <div class="yd245-ag-pill">မနေ့ စုစုပေါင်းကော်မရှင်</div>
          <div class="yd245-ag-subnote">ကော်မရှင်ဝင်ငွေတိုးရန် အဆင့်ကို အဆင့်မြှင့်ပါ။</div>

          <div class="yd245-ag-matrix">
            <div class="yd245-ag-mhead">
              <div>တိုက်ရိုက်လက်အောက်</div>
              <div>အဖွဲ့လက်အောက်</div>
            </div>
            <div class="yd245-ag-mrow">
              <div class="yd245-ag-mcell"><div class="yd245-ag-mval">0</div><div class="yd245-ag-mlbl">စာရင်းသွင်းသူအရေအတွက်</div></div>
              <div class="yd245-ag-mcell"><div class="yd245-ag-mval">0</div><div class="yd245-ag-mlbl">စာရင်းသွင်းသူအရေအတွက်</div></div>
            </div>
            <div class="yd245-ag-mrow">
              <div class="yd245-ag-mcell"><div class="yd245-ag-mval" style="color:#16a34a;">3</div><div class="yd245-ag-mlbl">ငွေသွင်းဦးရေ</div></div>
              <div class="yd245-ag-mcell"><div class="yd245-ag-mval" style="color:#16a34a;">0</div><div class="yd245-ag-mlbl">ငွေသွင်းဦးရေ</div></div>
            </div>
            <div class="yd245-ag-mrow">
              <div class="yd245-ag-mcell"><div class="yd245-ag-mval amber">100000</div><div class="yd245-ag-mlbl">ငွေသွင်းပမာဏ</div></div>
              <div class="yd245-ag-mcell"><div class="yd245-ag-mval amber">0</div><div class="yd245-ag-mlbl">ငွေသွင်းပမာဏ</div></div>
            </div>
            <div class="yd245-ag-mrow">
              <div class="yd245-ag-mcell"><div class="yd245-ag-mval">0</div><div class="yd245-ag-mlbl">ပထမဆုံးငွေသွင်းသူအရေအတွက်</div></div>
              <div class="yd245-ag-mcell"><div class="yd245-ag-mval">0</div><div class="yd245-ag-mlbl">ပထမဆုံးငွေသွင်းသူအရေအတွက်</div></div>
            </div>
          </div>
        </div>

        <button type="button" class="yd245-ag-cta" onclick="yd245CopyInviteLink()">ဖိတ်ခေါ် လင့်ခ်</button>

        <div class="yd245-ag-menu-list">
          <button type="button" class="yd245-ag-menu-item" onclick="yd245CopyInviteCode()">
            <span>📋 ဖိတ်ခေါ်ကုဒ်ကို ကူးယူပါ။</span>
            <span style="color:#6b7280;font-size:12.5px;">${code} ❐</span>
          </button>

          <button type="button" class="yd245-ag-menu-item" onclick="yd245OpenSubordinatesView()">
            <span>🗓️ အောက်လက်ငယ်သားဒေတာ</span>
            <span style="color:#9ca3af;">&gt;</span>
          </button>

          <button type="button" class="yd245-ag-menu-item" onclick="yd245SetSubView('commission_detail')">
            <span>💲 ကော်မရှင်အသေးစိတ်</span>
            <span style="color:#9ca3af;">&gt;</span>
          </button>

          <button type="button" class="yd245-ag-menu-item" onclick="yd245SetSubView('invite_rules')">
            <span>📖 ဖိတ်ခေါ်စည်းကမ်း</span>
            <span style="color:#9ca3af;">&gt;</span>
          </button>

          <button type="button" class="yd245-ag-menu-item" onclick="yd245CopyInviteLink()">
            <span>🎧 အေးဂျင့်လိုင်းဖောက်သည်ဝန်ဆောင်မှု</span>
            <span style="color:#9ca3af;">&gt;</span>
          </button>

          <button type="button" class="yd245-ag-menu-item" onclick="yd245SetSubView('commission_detail')">
            <span>💰 ကော်မရှင်အချိုး</span>
            <span style="color:#9ca3af;">&gt;</span>
          </button>
        </div>

        <div class="yd245-ag-card">
          <div style="font-size:13.5px;font-weight:900;color:#111827;margin-bottom:10px;">📊 ပရိုမိုးရှင်းဒေတာ</div>
          <div class="yd245-ag-sub-grid">
            <div>
              <div style="font-size:15px;font-weight:900;color:#111827;">484.04</div>
              <div style="font-size:11px;color:#6b7280;">တစ်ပတ်အတွက် စုစုပေါင်းကော်မရှင်</div>
            </div>
            <div>
              <div style="font-size:15px;font-weight:900;color:#111827;">267000.47</div>
              <div style="font-size:11px;color:#6b7280;">စုစုပေါင်းကော်မရှင်</div>
            </div>
            <div>
              <div style="font-size:15px;font-weight:900;color:#111827;">301</div>
              <div style="font-size:11px;color:#6b7280;">တိုက်ရိုက်လက်အောက်အဖွဲ့ဝင်</div>
            </div>
            <div>
              <div style="font-size:15px;font-weight:900;color:#111827;">19</div>
              <div style="font-size:11px;color:#6b7280;">အဖွဲ့အတွင်း လက်အောက်ဝင် စုစုပေါင်းအရေအတွက်</div>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function renderSubordinatesView() {
    var rows = getFilteredRecords();
    var depSum = rows.reduce(function (a, b) { return a + Number(b.deposit || 0); }, 0);
    var betSum = rows.reduce(function (a, b) { return a + Number(b.bet || 0); }, 0);
    var firstDepCount = rows.filter(function (b) { return b.firstDeposit; }).length;
    var firstDepAmt = rows.filter(function (b) { return b.firstDeposit; }).reduce(function (a, b) { return a + Number(b.deposit || 0); }, 0);

    var tierObj = TIER_OPTIONS.find(function (t) { return t.value === agentState.tierFilter; }) || TIER_OPTIONS[0];

    var cardsHtml = rows.length
      ? rows.map(function (r) {
          return `
            <div class="yd245-ag-card" style="margin-bottom:10px;">
              <div style="display:flex;align-items:center;gap:8px;margin-bottom:8px;padding-bottom:6px;border-bottom:1px solid #f1f5f9;">
                <strong style="font-size:14px;color:#111827;">UID:${r.uid}</strong>
                <button type="button" onclick="yd245CopyUid('${r.uid}')" style="background:none;border:none;font-size:13px;cursor:pointer;">❐</button>
              </div>
              <div class="yd245-ag-sub-row"><span>သူငယ်ချင်းအဆင့်</span><strong style="color:#111827;">${r.level}</strong></div>
              <div class="yd245-ag-sub-row"><span>ငွေသွင်းပမာဏ</span><strong style="color:#f59e0b;">${r.deposit}</strong></div>
              <div class="yd245-ag-sub-row"><span>လောင်းကြေးပမာဏ</span><strong style="color:#f59e0b;">${r.bet}</strong></div>
              <div class="yd245-ag-sub-row"><span>ကော်မရှင်</span><strong style="color:#f59e0b;">${r.commission}</strong></div>
              <div class="yd245-ag-sub-row"><span>အချိန်</span><span>${r.date}</span></div>
            </div>
          `;
        }).join("")
      : `<div class="yd245-ag-card" style="text-align:center;color:#6b7280;font-size:12.5px;">ရွေးချယ်ထားသော အဆင့်/ရက်စွဲအတွက် ဒေတာ မရှိပါ။</div>`;

    return `
      <div class="yd245-ag-top">
        <button type="button" onclick="yd245SetSubView('main')" style="background:none;border:none;font-size:18px;color:#111827;font-weight:900;cursor:pointer;padding:2px 6px;">&lt;</button>
        <strong style="font-size:15.5px;color:#111827;">အောက်လက်ငယ်သားဒေတာ</strong>
        <span style="width:24px;"></span>
      </div>

      <div class="yd245-ag-body" style="padding-top:10px;">
        <div style="margin:0 12px 10px 12px;display:flex;gap:8px;">
          <input id="yd245SubSearchInp" type="text" value="${agentState.searchQuery}"
            oninput="yd245OnSubSearch(this.value)"
            placeholder="လက်အောက် UID များ ရှာဖွေ"
            style="flex:1;background:#ffffff;border:1px solid #e5e7eb;border-radius:8px;padding:8px 12px;font-size:13px;outline:none;">
          <button type="button" onclick="yd245OnSubSearch(document.getElementById('yd245SubSearchInp').value)"
            style="background:#16a34a;color:#fff;border:none;border-radius:8px;padding:0 16px;font-size:15px;font-weight:900;cursor:pointer;">🔍</button>
        </div>

        <div style="margin:0 12px 10px 12px;display:grid;grid-template-columns:1fr 1fr;gap:8px;">
          <button type="button" onclick="yd245OpenPicker('tier')"
            style="background:#ffffff;border:1px solid #e5e7eb;border-radius:8px;padding:9px 12px;display:flex;align-items:center;justify-content:space-between;font-size:13px;font-weight:700;color:#111827;cursor:pointer;">
            <span>${tierObj.label}</span>
            <span style="color:#6b7280;">⌄</span>
          </button>

          <button type="button" onclick="yd245OpenPicker('date')"
            style="background:#ffffff;border:1px solid #e5e7eb;border-radius:8px;padding:9px 12px;display:flex;align-items:center;justify-content:space-between;font-size:13px;font-weight:700;color:#111827;cursor:pointer;">
            <span>${agentState.dateFilter}</span>
            <span style="color:#6b7280;">⌄</span>
          </button>
        </div>

        <div class="yd245-ag-card" style="margin-bottom:10px;">
          <div class="yd245-ag-sub-grid">
            <div>
              <div style="font-size:14.5px;font-weight:900;color:#111827;">${rows.length}</div>
              <div style="font-size:11px;color:#6b7280;">ငွေသွင်းဦးရေ</div>
            </div>
            <div>
              <div style="font-size:14.5px;font-weight:900;color:#111827;">${depSum}</div>
              <div style="font-size:11px;color:#6b7280;">ငွေသွင်းပမာဏ</div>
            </div>
            <div>
              <div style="font-size:14.5px;font-weight:900;color:#111827;">${rows.length * 2}</div>
              <div style="font-size:11px;color:#6b7280;">လက်အောက်လောင်းကစားသူ အရေအတွက်</div>
            </div>
            <div>
              <div style="font-size:14.5px;font-weight:900;color:#111827;">${betSum}</div>
              <div style="font-size:11px;color:#6b7280;">စုစုပေါင်းလောင်းကြေးပမာဏ</div>
            </div>
            <div>
              <div style="font-size:14.5px;font-weight:900;color:#111827;">${firstDepCount}</div>
              <div style="font-size:11px;color:#6b7280;">ပထမဆုံးငွေသွင်းသူအရေအတွက်</div>
            </div>
            <div>
              <div style="font-size:14.5px;font-weight:900;color:#111827;">${firstDepAmt}</div>
              <div style="font-size:11px;color:#6b7280;">ပထမဆုံးသွင်းငွေပမာဏ</div>
            </div>
          </div>
        </div>

        ${cardsHtml}
      </div>
    `;
  }

  function renderSecondaryView(title, lines) {
    return `
      <div class="yd245-ag-top">
        <button type="button" onclick="yd245SetSubView('main')" style="background:none;border:none;font-size:18px;color:#111827;font-weight:900;cursor:pointer;padding:2px 6px;">&lt;</button>
        <strong style="font-size:15.5px;color:#111827;">${title}</strong>
        <span style="width:24px;"></span>
      </div>
      <div class="yd245-ag-body" style="padding-top:12px;">
        <div class="yd245-ag-card">
          ${lines.map(function (l) {
            return `<div style="font-size:12.5px;color:#374151;line-height:1.7;margin-bottom:6px;">• ${l}</div>`;
          }).join("")}
        </div>
      </div>
    `;
  }

  function renderPickerModal() {
    if (!agentState.pickerType) return "";
    if (agentState.pickerType === "tier") {
      return `
        <div class="yd245-ag-picker-backdrop" onclick="yd245ClosePicker()">
          <div class="yd245-ag-picker-sheet" onclick="event.stopPropagation()">
            <div class="yd245-ag-picker-head">
              <button type="button" onclick="yd245ClosePicker()" style="background:none;border:none;color:#6b7280;font-weight:700;cursor:pointer;">ပယ်</button>
              <span style="color:#111827;">အဆင့်ကို ရွေးချယ်ပါ</span>
              <button type="button" onclick="yd245ConfirmPicker()" style="background:none;border:none;color:#16a34a;font-weight:900;cursor:pointer;">အတည်ပြု</button>
            </div>
            <div style="padding:14px 16px;display:flex;flex-direction:column;gap:4px;">
              ${TIER_OPTIONS.map(function (opt) {
                var act = agentState.tempTier === opt.value;
                return `<div class="yd245-ag-wheel-opt ${act ? "active" : ""}" onclick="yd245PickTempTier('${opt.value}')">${opt.label}</div>`;
              }).join("")}
            </div>
          </div>
        </div>
      `;
    }

    // Date wheel picker (ပုံ ၄ ပုံစံ)
    return `
      <div class="yd245-ag-picker-backdrop" onclick="yd245ClosePicker()">
        <div class="yd245-ag-picker-sheet" onclick="event.stopPropagation()">
          <div class="yd245-ag-picker-head">
            <button type="button" onclick="yd245ClosePicker()" style="background:none;border:none;color:#6b7280;font-weight:700;cursor:pointer;">ပယ်</button>
            <span style="color:#111827;">ရက်စွဲကိုရွေးချယ်ပါ။</span>
            <button type="button" onclick="yd245ConfirmPicker()" style="background:none;border:none;color:#16a34a;font-weight:900;cursor:pointer;">အတည်ပြု</button>
          </div>
          <div style="padding:12px 16px;display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;text-align:center;">
            <div style="color:#9ca3af;font-size:13px;padding:6px 0;">2024</div>
            <div style="color:#9ca3af;font-size:13px;padding:6px 0;">10</div>
            <div style="color:#9ca3af;font-size:13px;padding:6px 0;">05</div>

            <div style="color:#6b7280;font-size:14px;padding:6px 0;">2025</div>
            <div style="color:#6b7280;font-size:14px;padding:6px 0;">11</div>
            <div style="color:#6b7280;font-size:14px;padding:6px 0;">06</div>

            <div style="background:#f3f4f6;border-radius:8px;font-size:15px;font-weight:900;color:#111827;padding:8px 0;">2026</div>
            <div style="background:#f3f4f6;border-radius:8px;font-size:15px;font-weight:900;color:#111827;padding:8px 0;">12</div>
            <div style="background:#f3f4f6;border-radius:8px;font-size:15px;font-weight:900;color:#111827;padding:8px 0;">
              ${agentState.tempDate.slice(-2)}
            </div>
          </div>
          <div style="padding:0 12px 14px 12px;display:flex;gap:6px;flex-wrap:wrap;justify-content:center;">
            ${DATES_LIST.map(function (d) {
              var active = agentState.tempDate === d;
              return `<button type="button" onclick="yd245PickTempDate('${d}')" style="border:1px solid ${active ? "#16a34a" : "#e5e7eb"};background:${active ? "#dcfce7" : "#ffffff"};color:${active ? "#15803d" : "#374151"};border-radius:8px;padding:5px 10px;font-size:12px;font-weight:800;cursor:pointer;">${d}</button>`;
            }).join("")}
          </div>
        </div>
      </div>
    `;
  }

  function renderAgentOverlay() {
    ensureAgentStyles();
    var ov = document.getElementById("yd245AgentOverlay");
    if (!ov) {
      ov = document.createElement("div");
      ov.id = "yd245AgentOverlay";
      document.body.appendChild(ov);
    }

    if (!agentState.open) {
      ov.style.display = "none";
      return;
    }

    ov.style.display = "flex";
    var inner = "";
    if (agentState.subView === "subordinates") {
      inner = renderSubordinatesView();
    } else if (agentState.subView === "commission_detail") {
      inner = renderSecondaryView("ကော်မရှင်အသေးစိတ်", [
        "တိုက်ရိုက်လက်အောက်နှင့် အဖွဲ့လက်အောက် လောင်းကြေးများမှ ကော်မရှင် တွက်ချက်ပေးသည်။",
        "နေ့စဉ် ကော်မရှင်ရရှိမှုကို အဆင့်အလိုက် ခွဲခြားကြည့်ရှုနိုင်သည်။"
      ]);
    } else if (agentState.subView === "invite_rules") {
      inner = renderSecondaryView("ဖိတ်ခေါ်စည်းကမ်း", [
        "မိမိ၏ ဖိတ်ခေါ်ကုဒ် သို့မဟုတ် ဖိတ်ခေါ်လင့်ခ်ဖြင့် အကောင့်သစ် ဖိတ်ခေါ်ပါ။",
        "အကောင့်သစ် ဖွင့်ပြီး ငွေသွင်းလောင်းကစားမှုအပေါ် အေးဂျင့်ကော်မရှင် ရရှိမည်။"
      ]);
    } else {
      inner = renderMainView();
    }

    var toastHtml = agentState.toastMsg
      ? `<div style="position:fixed;top:16%;left:50%;transform:translateX(-50%);z-index:2147483647;background:rgba(17,24,39,0.95);color:#fff;padding:8px 14px;border-radius:10px;font-size:12.5px;font-weight:800;">${agentState.toastMsg}</div>`
      : "";

    ov.innerHTML = `
      <div id="yd245AgentSheet" onclick="event.stopPropagation()">
        ${inner}
        ${renderPickerModal()}
        ${toastHtml}
      </div>
    `;
  }

  window.openPromotionModal = function () {
    agentState.open = true;
    agentState.subView = "main";
    agentState.pickerType = null;
    renderAgentOverlay();
  };

  window.yd245CloseAgentModal = function () {
    agentState.open = false;
    agentState.pickerType = null;
    renderAgentOverlay();
  };

  window.yd245SetSubView = function (v) {
    agentState.subView = v;
    agentState.pickerType = null;
    renderAgentOverlay();
  };

  window.yd245OpenSubordinatesView = function () {
    agentState.subView = "subordinates";
    agentState.pickerType = null;
    renderAgentOverlay();
  };

  window.yd245CopyInviteCode = function () {
    copyToClipboard(getInviteCode(), "ဖိတ်ခေါ်ကုဒ်");
  };

  window.yd245CopyInviteLink = function () {
    var code = getInviteCode();
    var link = window.location.origin + window.location.pathname + "?ref=" + code;
    copyToClipboard(link, "ဖိတ်ခေါ်လင့်ခ်");
  };

  window.yd245CopyUid = function (uid) {
    copyToClipboard(uid, "UID");
  };

  window.yd245OnSubSearch = function (val) {
    agentState.searchQuery = String(val || "");
    renderAgentOverlay();
  };

  window.yd245OpenPicker = function (type) {
    agentState.pickerType = type;
    agentState.tempTier = agentState.tierFilter;
    agentState.tempDate = agentState.dateFilter;
    renderAgentOverlay();
  };

  window.yd245ClosePicker = function () {
    agentState.pickerType = null;
    renderAgentOverlay();
  };

  window.yd245PickTempTier = function (val) {
    agentState.tempTier = val;
    renderAgentOverlay();
  };

  window.yd245PickTempDate = function (val) {
    agentState.tempDate = val;
    renderAgentOverlay();
  };

  window.yd245ConfirmPicker = function () {
    if (agentState.pickerType === "tier") {
      agentState.tierFilter = agentState.tempTier;
    } else if (agentState.pickerType === "date") {
      agentState.dateFilter = agentState.tempDate;
    }
    agentState.pickerType = null;
    renderAgentOverlay();
  };

  // Lobby အောက်ခြေက "ပရိုမိုးရှင်း" ခလုတ်ကို ဖမ်းပြီး ဖွင့်ပေးခြင်း
  document.addEventListener(
    "click",
    function (ev) {
      var target = ev.target && ev.target.closest
        ? ev.target.closest("button, div, span, a")
        : ev.target;
      if (!target) return;
      if (target.closest && target.closest("#yd245AgentOverlay")) return;

      var txt = String(target.textContent || "").replace(/\s+/g, " ").trim();
      if (txt === "ပရိုမိုးရှင်း" || txt === "ပရိုမိုးရှင်း:") {
        ev.preventDefault();
        ev.stopPropagation();
        window.openPromotionModal();
      }
    },
    true
  );
})();
  // "ပရိုမိုးရှင်း" ခလုတ်ကို "အေးဂျင့်" ဟု ပြောင်းပြီး နှိပ်လိုက်လျှင် အေးဂျင့်စီ ဖွင့်ပေးခြင်း
  function renamePromoBtnToAgent() {
    var nodes = document.querySelectorAll("button, div, span, a");
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      if (!el || el.children.length > 0) continue;
      if (el.closest && el.closest("#yd245AgentOverlay")) continue;
      var raw = String(el.textContent || "").trim();
      if (raw === "ပရိုမိုးရှင်း" || raw === "ပရိုမိုးရှင်း:") {
        el.textContent = "အေးဂျင့်";
        el.style.cursor = "pointer";
        el.style.pointerEvents = "auto";
      }
    }
  }

  document.addEventListener(
    "pointerdown",
    function (ev) {
      var target = ev.target && ev.target.closest
        ? ev.target.closest("button, div, span, a")
        : ev.target;
      if (!target) return;
      if (target.closest && target.closest("#yd245AgentOverlay")) return;

      var txt = String(target.textContent || "").replace(/\s+/g, " ").trim();
      if (txt === "အေးဂျင့်" || txt === "ပရိုမိုးရှင်း" || txt === "ပရိုမိုးရှင်း:") {
        ev.preventDefault();
        ev.stopPropagation();
        if (typeof ev.stopImmediatePropagation === "function") {
          ev.stopImmediatePropagation();
        }
        window.openPromotionModal();
      }
    },
    true
  );

  if (document.body) {
    renamePromoBtnToAgent();
  } else {
    document.addEventListener("DOMContentLoaded", renamePromoBtnToAgent);
  }
  setInterval(renamePromoBtnToAgent, 600);
