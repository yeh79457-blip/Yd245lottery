(function () {
  var YD245_CARD_GAMES = [
    {
      id: "bull_bull",
      img: "bullbull.png",
      label: "Bull-Bull",
      onClick: function () {
        if (typeof window.startBullBullLoading === "function") {
          window.startBullBullLoading();
        }
      }
    },
    {
      id: "baccarat",
      img: "shan-koe-mee.png",
      label: "Baccarat",
      onClick: function () {
        if (typeof window.openBaccaratGame === "function") {
          window.openBaccaratGame();
        }
      }
    },
    {
      id: "black_jack",
      img: "bull1.png",
      label: "အလယ်ပုံဘူကြီး",
      onClick: function () {
        if (typeof window.openBlackJackGame === "function") {
          window.openBlackJackGame();
        }
      }
    },
    {
      id: "sic_bo",
      img: "sicbo1.png/sic-bo.png",
      label: "Sic Bo",
      onClick: function () {
        if (typeof window.startSicBoGame === "function") {
          window.startSicBoGame();
        } else if (typeof window.openSicBo === "function") {
          window.openSicBo();
        }
      }
    },
    {
      id: "prize_25_lakh",
      img: "2500000.png/2500000.png",
      label: "၂၅ သိန်းပြိုင်ပွဲ",
      onClick: function () {
        if (typeof window.openYd245PrizeScreen === "function") {
          window.openYd245PrizeScreen();
        }
      }
    },
    {
      id: "one_card",
      img: "onecard.png/onecard.png",
      label: "ONE CARD",
      onClick: function () {
        if (typeof window.openOneCardGame === "function") {
          window.openOneCardGame();
        }
      }
    },
    {
      id: "mega_game",
      img: "megame.png/megame.png",
      label: "မီနီရှမ်း",
      onClick: function () {
        if (typeof window.openMegaGame === "function") {
          window.openMegaGame();
        }
      }
    },
    {
      id: "one_vs_one",
      img: "1vs1.png/1vs1.png",
      label: "ကျားနဂါး 1 Vs 1",
      onClick: function () {
        if (typeof window.open1vs1Game === "function") {
          window.open1vs1Game();
        }
      }
    },
    {
      id: "two_vs_two",
      img: "2vs2.png/2vs2.png",
      label: "ထိုးမယ် 1 Vs 1",
      onClick: function () {
        if (typeof window.open2vs2Game === "function") {
          window.open2vs2Game();
        }
      }
    },
    {
      id: "killer_13",
      img: "https://images.unsplash.com/photo-1534447677768-be436bb09401?w=200&auto=format&fit=crop&q=80",
      label: "Killer 13",
      onClick: function () {
        if (typeof window.openKiller13Game === "function") {
          window.openKiller13Game();
        }
      }
    },
    {
      id: "ta_la_pham",
      img: "https://images.unsplash.com/photo-1511193311914-0346f16efe90?w=100&auto=format&fit=crop&q=80",
      label: "Ta La Pham",
      onClick: function () {
        if (typeof window.openTaLaPhamGame === "function") {
          window.openTaLaPhamGame();
        }
      }
    },
    {
      id: "fish_shooting",
      img: "https://images.unsplash.com/photo-1541271696563-3bb2f57749ea?w=200&auto=format&fit=crop&q=80",
      label: "Fish Shooting",
      onClick: function () {
        if (typeof window.openFishShootingGame === "function") {
          window.openFishShootingGame();
        }
      }
    }
  ];

  function lockLandscapeOrientation() {
    try {
      if (screen.orientation && typeof screen.orientation.lock === "function") {
        screen.orientation.lock("landscape").catch(function () {});
      } else if (screen.lockOrientation) {
        screen.lockOrientation("landscape");
      } else if (screen.mozLockOrientation) {
        screen.mozLockOrientation("landscape");
      } else if (screen.msLockOrientation) {
        screen.msLockOrientation("landscape");
      }
    } catch (e) {}
  }

  function unlockPortraitOrientation() {
    try {
      if (screen.orientation && typeof screen.orientation.unlock === "function") {
        screen.orientation.unlock();
      } else if (screen.orientation && typeof screen.orientation.lock === "function") {
        screen.orientation.lock("portrait").catch(function () {});
      }
    } catch (e) {}
  }

  function buildFullScreenPrizeView() {
    var existing = document.getElementById("yd245PrizeScreen");
    if (existing) {
      existing.remove();
    }

    var wrap = document.createElement("div");
    wrap.id = "yd245PrizeScreen";
    wrap.style.display = "none";
    wrap.style.position = "fixed";
    wrap.style.inset = "0";
    wrap.style.width = "100vw";
    wrap.style.height = "100vh";
    wrap.style.zIndex = "999999";
    wrap.style.background = "#000000";
    wrap.style.padding = "0";
    wrap.style.margin = "0";
    wrap.style.border = "none";
    wrap.style.borderRadius = "0";
    wrap.style.overflow = "hidden";

    var img = document.createElement("img");
    img.id = "yd245PrizeImg";
    img.src = "yd245-25.png/yd245.png";
    img.alt = "yd245.png";
    img.style.width = "100%";
    img.style.height = "100%";
    img.style.objectFit = "cover";
    img.style.display = "block";
    img.style.border = "none";
    img.style.borderRadius = "0";

    var backBtn = document.createElement("button");
    backBtn.textContent = "← Back";
    backBtn.style.position = "fixed";
    backBtn.style.top = "12px";
    backBtn.style.left = "12px";
    backBtn.style.zIndex = "1000000";
    backBtn.style.background = "rgba(0,0,0,0.65)";
    backBtn.style.color = "#facc15";
    backBtn.style.border = "1px solid rgba(250,204,21,0.7)";
    backBtn.style.padding = "6px 12px";
    backBtn.style.borderRadius = "8px";
    backBtn.style.fontWeight = "900";
    backBtn.style.cursor = "pointer";
    backBtn.onclick = function () {
      window.closeYd245PrizeScreen();
    };

    wrap.appendChild(img);
    wrap.appendChild(backBtn);
    document.body.appendChild(wrap);

    return wrap;
  }

  window.openYd245PrizeScreen = function () {
    var cardScreen = document.getElementById("cardGameScreen");
    if (cardScreen) {
      cardScreen.style.display = "none";
    }

    var prizeScreen = buildFullScreenPrizeView();
    var prizeImg = document.getElementById("yd245PrizeImg");
    if (prizeImg) {
      prizeImg.src = "yd245-25.png/yd245.png";
      prizeImg.alt = "yd245.png";
    }

    prizeScreen.style.display = "block";
    lockLandscapeOrientation();
  };

  window.closeYd245PrizeScreen = function () {
    unlockPortraitOrientation();
    var prizeScreen = document.getElementById("yd245PrizeScreen");
    if (prizeScreen) {
      prizeScreen.style.display = "none";
    }
    var cardScreen = document.getElementById("cardGameScreen");
    if (cardScreen) {
      cardScreen.style.display = "block";
    }
  };

  function renderYd245CardGrid() {
    var grid = document.querySelector("#cardGameScreen .card-games-grid-12");
    if (!grid) return;

    grid.innerHTML = "";

    for (var i = 0; i < YD245_CARD_GAMES.length; i++) {
      (function (item) {
        var card = document.createElement("div");
        card.className = "game-card-item-v2";
        card.style.display = "flex";
        card.style.flexDirection = "column";
        card.style.justifyContent = "space-between";
        card.style.overflow = "hidden";

        var sphereBox = document.createElement("div");
        sphereBox.className = "game-sphere-box";
        sphereBox.style.flex = "1";
        sphereBox.style.width = "100%";
        sphereBox.style.height = "100%";
        sphereBox.style.padding = "0";
        sphereBox.style.margin = "0";
        sphereBox.style.overflow = "hidden";
        sphereBox.style.position = "relative";

        var img = document.createElement("img");
        img.src = item.img;
        img.alt = item.label;
        img.style.width = "100%";
        img.style.height = "100%";
        img.style.objectFit = "cover";
        img.style.display = "block";

        var bottomLabel = document.createElement("div");
        bottomLabel.className = "game-name-bottom";
        bottomLabel.style.margin = "0";
        bottomLabel.style.width = "100%";
        bottomLabel.textContent = item.label;

        sphereBox.appendChild(img);
        card.appendChild(sphereBox);
        card.appendChild(bottomLabel);

        card.onclick = function () {
          if (typeof item.onClick === "function") {
            item.onClick();
          }
        };

        grid.appendChild(card);
      })(YD245_CARD_GAMES[i]);
    }
  }

  window.YD245_CARD_GAMES = YD245_CARD_GAMES;
  window.renderYd245CardGrid = renderYd245CardGrid;

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", renderYd245CardGrid);
  } else {
    renderYd245CardGrid();
  }
})();
