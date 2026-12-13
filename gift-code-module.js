(() => {
  if (window.YD245GiftModule) return;

  const STORAGE_KEY = "yd245_gift_codes_v2";

  // Gift code rules:
  // maxClaims: total number of users who can claim this code
  // min / max: random reward range per claim
  const GIFT_RULES = {
    "77484403962825": { maxClaims: 50, min: 200, max: 1000 },
    "825293293639430": { maxClaims: 10, min: 500, max: 1500 },
    "2572429253949353": { maxClaims: 70, min: 150, max: 1100 }
  };

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    return {
      claimsByCode: {}, // { [code]: number of times claimed }
      usedByCurrentUser: [], // codes already claimed on this device/browser
      history: []
    };
  }

  let state = loadState();

  function save() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    renderHistory();
  }

  function randomBetween(min, max) {
    const lo = Math.ceil(Number(min));
    const hi = Math.floor(Number(max));
    return Math.floor(Math.random() * (hi - lo + 1)) + lo;
  }

  function fmtK(n) {
    return "K" + Number(n || 0).toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  }

  function normalizeCode(rawCode) {
    return String(rawCode || "")
      .trim()
      .replace(/^["'“”‘’]+|["'“”‘’]+$/g, "")
      .trim();
  }

  function findGiftInput(claimBtn) {
    const scope = claimBtn ? claimBtn.closest("div, section, form, .modal, .card") || document : document;
    return (
      scope.querySelector('input[type="text"], input:not([type]), textarea') ||
      document.querySelector("#ydGiftInput, #giftCodeInput, .gift-code-input")
    );
  }

  function findHistoryContainer(claimBtn) {
    const scope = claimBtn ? claimBtn.closest("div, section, .modal") || document : document;
    const direct = scope.querySelector("#ydGiftHistory, #giftHistoryList, .gift-history-list");
    if (direct) return direct;

    const nodes = Array.from(scope.querySelectorAll("*"));
    const label = nodes.find(
      el => el.children.length === 0 && /မှတ်တမ်း/.test((el.textContent || "").trim())
    );
    return label && label.nextElementSibling ? label.nextElementSibling : null;
  }

  function renderHistory(anchorBtn = null) {
    const box = findHistoryContainer(anchorBtn);
    if (!box) return;
    if (!state.history.length) {
      box.innerHTML = `<div style="text-align:center;color:#9ca3af;padding:12px 0;">မရှိတော့ပါ။</div>`;
      return;
    }
    box.innerHTML = state.history
      .map(item => `
        <div style="display:flex;justify-content:space-between;align-items:center;padding:8px 0;border-bottom:1px solid #f1f5f9;font-size:13px;">
          <div>
            <strong>${item.code}</strong>
            <div style="font-size:11px;color:#6b7280;">${item.time}</div>
          </div>
          <strong style="color:#16a34a;">+${fmtK(item.amount)}</strong>
        </div>
      `)
      .join("");
  }

  function redeemCode(rawCode, anchorBtn = null) {
    const code = normalizeCode(rawCode);
    if (!code) {
      alert("ကျေးဇူးပြု၍ လက်ဆောင်ကုဒ်ကို ထည့်ပါ။");
      return { ok: false, reason: "empty" };
    }

    const rule = GIFT_RULES[code];
    if (!rule) {
      alert("လက်ဆောင်ကုဒ် မမှန်ကန်ပါ။");
      return { ok: false, reason: "invalid" };
    }

    if (state.usedByCurrentUser.includes(code)) {
      alert("ဤလက်ဆောင်ကုဒ်ကို အသုံးပြုပြီးပါပြီ။");
      return { ok: false, reason: "already_claimed" };
    }

    const currentClaims = Number(state.claimsByCode[code] || 0);
    if (currentClaims >= rule.maxClaims) {
      alert("ဤလက်ဆောင်ကုဒ် ရယူနိုင်သည့် အရေအတွက် ပြည့်သွားပါပြီ။");
      return { ok: false, reason: "limit_reached" };
    }

    const amount = randomBetween(rule.min, rule.max);
    state.claimsByCode[code] = currentClaims + 1;
    state.usedByCurrentUser.push(code);
    state.history.unshift({
      code,
      amount,
      time: new Date().toLocaleString()
    });

    save();
    renderHistory(anchorBtn);

    if (typeof window.onGiftCodeRedeemed === "function") {
      window.onGiftCodeRedeemed({
        code,
        amount,
        claimedCount: state.claimsByCode[code],
        maxClaims: rule.maxClaims
      });
    }

    alert(`လက်ဆောင်ကုဒ် ${code} မှ ${fmtK(amount)} ကျပန်းရရှိပါပြီ!`);
    return {
      ok: true,
      code,
      amount,
      claimedCount: state.claimsByCode[code],
      maxClaims: rule.maxClaims
    };
  }

  function handleClaimTrigger(e) {
    const btn = e.target.closest("button");
    if (!btn) return;
    const txt = (btn.textContent || "").trim();
    const isGiftClaimBtn =
      txt === "လက်ခံသည်။" ||
      txt === "လက်ခံသည်" ||
      btn.id === "ydGiftClaimBtn" ||
      btn.id === "redeemGiftBtn" ||
      Boolean(btn.closest("#ydGiftScreen, #giftScreen, [data-gift-modal], .gift-code-wrap"));

    if (!isGiftClaimBtn) return;

    e.preventDefault();
    e.stopPropagation();
    if (typeof e.stopImmediatePropagation === "function") {
      e.stopImmediatePropagation();
    }

    const inp = findGiftInput(btn);
    const res = redeemCode(inp ? inp.value : "", btn);
    if (res.ok && inp) inp.value = "";
  }

  document.addEventListener("click", handleClaimTrigger, true);

  window.YD245GiftModule = {
    redeem(code) {
      return redeemCode(code);
    },
    getRemaining(code) {
      const cleanCode = normalizeCode(code);
      const rule = GIFT_RULES[cleanCode];
      if (!rule) return 0;
      const used = Number(state.claimsByCode[cleanCode] || 0);
      return Math.max(0, rule.maxClaims - used);
    },
    getHistory() {
      return [...state.history];
    },
    refresh() {
      renderHistory();
    }
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => renderHistory());
  } else {
    renderHistory();
  }
})();
