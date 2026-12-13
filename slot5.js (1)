(function () {
  function initCard5() {
    var grid = document.getElementById("yd245SixGamesGrid");
    if (!grid) return;
    var card = grid.querySelector('[data-slot="5"]');
    if (!card || card.getAttribute("data-custom-ready")) return;

    card.setAttribute("data-custom-ready", "1");
    card.innerHTML =
      '<div class="yd245-six-thumb" style="padding:0;height:82px;overflow:hidden;position:relative;">' +
      '  <img src="yd1.png" data-fb="yd1.png/yd1.png" alt="ကျွဲဂိမ်း" ' +
      '       onerror="if(!this.dataset.f){this.dataset.f=1;this.src=this.dataset.fb;}" ' +
      '       style="width:100%;height:82px;object-fit:cover;display:block;" />' +
      '</div>' +
      '<div class="yd245-six-footer" style="font-size:10px;padding:5px 3px;">ကျွဲဂိမ်း</div>';

    card.addEventListener("click", function (e) {
      e.preventDefault();
      e.stopPropagation();
      if (typeof window.openBuffaloGame === "function") {
        window.openBuffaloGame();
      }
    });
  }

  initCard5();
  setInterval(initCard5, 1000);
})();
