(() => {
  const TG_URL = "https://t.me/Yd245lotteryOwner";

  function goWithdrawTg() {
    const text = encodeURIComponent("YD245 - ငွေထုတ်ရန် ဆက်သွယ်ပါတယ်");
    const url = `${TG_URL}?text=${text}`;
    const win = window.open(url, "_blank", "noopener,noreferrer");
    if (!win) window.location.href = url;
  }

  function bindWithdraw() {
    document.querySelectorAll("button, a, div, span").forEach((el) => {
      if (el.dataset.ydWithBound === "1") return;
      if (el.children.length > 0 && el.tagName !== "BUTTON" && el.tagName !== "A") return;
      const txt = (el.textContent || "").trim();
      if (txt === "ငွေထုတ်ရန်" || txt === "ငွေထုတ်") {
        el.dataset.ydWithBound = "1";
        el.addEventListener("click", (e) => {
          e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();
          goWithdrawTg();
        }, true);
      }
    });
  }

  window.YD245_WITHDRAW = { open: goWithdrawTg, bind: bindWithdraw };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bindWithdraw);
  } else {
    bindWithdraw();
  }
  new MutationObserver(bindWithdraw).observe(document.documentElement, { childList: true, subtree: true });
})();
