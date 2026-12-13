(function () {
  function isBundleCollectionClick(target) {
    if (!target || !target.closest) return false;
    if (target.closest("#yd245BundleGamesCard") || target.closest("#open-slot-btn")) {
      return true;
    }
    const sixCard = target.closest(".yd245-six-card");
    if (sixCard && /ဂိမ်းများစုစည်း|slot\s*game\s*စုစည်း|8\s*SLOTS/i.test(sixCard.textContent || "")) {
      return true;
    }
    return false;
  }

  function runSlot6Or7(slotNum, targetEl) {
    const fnCandidates = [
      "openSlot" + slotNum + "Game",
      "openSlot" + slotNum,
      "openGame" + slotNum,
      slotNum === 7 ? "openLotteryGame" : "openFortuneGemsGame",
      slotNum === 7 ? "openHtiPaukGame" : "openOlympusGame"
    ];

    for (let i = 0; i < fnCandidates.length; i++) {
      if (typeof window[fnCandidates[i]] === "function") {
        window[fnCandidates[i]](targetEl);
        return true;
      }
    }

    const modalIds = [
      "yd245Slot" + slotNum + "Modal",
      "slot" + slotNum + "Modal",
      "yd245Game" + slotNum + "Modal"
    ];

    for (let i = 0; i < modalIds.length; i++) {
      const m = document.getElementById(modalIds[i]);
      if (m) {
        m.style.display = "block";
        return true;
      }
    }

    return false;
  }

  function installAlertInterceptor() {
    if (window.alert && window.alert.__yd245Slot67Guarded) return;
    const baseAlert = (window.alert || function () {}).bind(window);
    const wrapped = function (msg) {
      if (typeof msg === "string" && /(စလော့\s*ဂိမ်း\s*[၆၇]|ဂိမ်း\s*[၆၇]|slot\s*[67]|ထီဂိမ်း)/i.test(msg)) {
        const slotNum = /(၇|7|ထီဂိမ်း)/i.test(msg) ? 7 : 6;
        runSlot6Or7(slotNum, null);
        return;
      }
      return baseAlert(msg);
    };
    wrapped.__yd245Slot67Guarded = true;
    window.alert = wrapped;
  }

  installAlertInterceptor();
  setInterval(installAlertInterceptor, 300);

  function detectSlot6Or7(el) {
    if (!el) return null;
    if (el.closest && (el.closest("#yd245BundleGamesCard") || el.closest("#open-slot-btn"))) {
      return null;
    }

    const ds = el.getAttribute && el.getAttribute("data-slot");
    if (ds === "6" || ds === "7") return Number(ds);

    const t = (el.textContent || "").replace(/\s+/g, " ").trim();
    if (!t || t.length > 60) return null;
    if (/ဂိမ်းများစုစည်း|slot\s*game\s*စုစည်း|8\s*SLOTS/i.test(t)) return null;
    if (/စလော့\s*ဂိမ်း\s*၇|slot\s*7|ထီဂိမ်း/i.test(t)) return 7;
    if (/စလော့\s*ဂိမ်း\s*၆|slot\s*6/i.test(t)) return 6;
    return null;
  }

  function resolveSlotCard(target) {
    let cur = target;
    while (cur && cur !== document.body && cur !== document.documentElement) {
      const num = detectSlot6Or7(cur);
      if (num === 6 || num === 7) {
        return { slotNum: num, card: cur };
      }
      cur = cur.parentElement;
    }
    return null;
  }

  function cleanMaintBadge(el) {
    if (!el) return;
    const nodes = el.querySelectorAll("*");
    for (let i = 0; i < nodes.length; i++) {
      const n = nodes[i];
      const txt = (n.textContent || "").trim();
      if (/ပြုပြင်နေပါသည်|maintenance|ပြင်ဆင်နေ/i.test(txt)) {
        n.style.setProperty("display", "none", "important");
        n.style.setProperty("visibility", "hidden", "important");
        n.style.setProperty("pointer-events", "none", "important");
      }
    }
  }

  function interceptEvent(e) {
    if (isBundleCollectionClick(e.target)) {
      return;
    }

    const found = resolveSlotCard(e.target);
    if (!found) return;

    cleanMaintBadge(found.card);
    if (found.card.hasAttribute("onclick")) {
      found.card.removeAttribute("onclick");
    }

    e.preventDefault();
    e.stopPropagation();
    if (typeof e.stopImmediatePropagation === "function") {
      e.stopImmediatePropagation();
    }

    if (e.type === "click") {
      runSlot6Or7(found.slotNum, found.card);
    }
  }

  document.addEventListener("pointerdown", interceptEvent, true);
  document.addEventListener("click", interceptEvent, true);

  function markSlotCards() {
    installAlertInterceptor();
    const items = document.querySelectorAll('[data-slot="6"], [data-slot="7"], div, button, a, li');
    for (let i = 0; i < items.length; i++) {
      const el = items[i];
      const num = detectSlot6Or7(el);
      if (num !== 6 && num !== 7) continue;
      cleanMaintBadge(el);
      el.style.cursor = "pointer";
      el.style.pointerEvents = "auto";
      if (el.hasAttribute("onclick")) {
        el.removeAttribute("onclick");
      }
    }
  }

  markSlotCards();
  setInterval(markSlotCards, 500);
})();
