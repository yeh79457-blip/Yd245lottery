(function () {
  function hideMaintInCard(card) {
    if (!card) return;
    card.style.position = "relative";

    var all = card.querySelectorAll("*");
    for (var i = 0; i < all.length; i++) {
      var el = all[i];
      if (el.closest && el.closest(".yd245-six-thumb")) continue;
      if (el.classList && el.classList.contains("yd245-six-footer")) continue;
      var txt = (el.textContent || "").trim();
      if (/ပြုပြင်နေပါသည်|maintenance|ပြင်ဆင်နေ/i.test(txt) || el.style.position === "absolute" || el.style.position === "fixed" || Number(el.style.zIndex || 0) > 5) {
        el.style.setProperty("display", "none", "important");
        el.style.setProperty("visibility", "hidden", "important");
        el.style.setProperty("pointer-events", "none", "important");
      }
    }
  }

  function initCard2() {
    var grid = document.getElementById("yd245SixGamesGrid");
    if (!grid) return;
    var card = grid.querySelector('[data-slot="2"]');
    if (!card) return;

    if (!card.getAttribute("data-custom-ready")) {
      card.setAttribute("data-custom-ready", "1");
      card.innerHTML =
        '<div class="yd245-six-thumb" style="padding:0;height:82px;overflow:hidden;position:relative;">' +
        '  <img src="lu.png" data-fb="lu.png/lu.png" alt="ကံကောင်းခြင်းဆုလဒ်" ' +
        '       onerror="if(!this.dataset.f){this.dataset.f=1;this.src=this.dataset.fb;}" ' +
        '       style="width:100%;height:82px;object-fit:cover;display:block;" />' +
        '</div>' +
        '<div class="yd245-six-footer" style="font-size:10px;padding:5px 3px;">ကံကောင်းခြင်းဆုလဒ်</div>';

      card.addEventListener("click", function (e) {
        e.preventDefault();
        e.stopPropagation();
        if (typeof window.openLuckyReward === "function") {
          window.openLuckyReward();
        }
      });
    }

    hideMaintInCard(card);
  }

  initCard2();
  setInterval(initCard2, 500);
})();
