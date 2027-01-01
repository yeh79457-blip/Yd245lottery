(function () {
    const PROMO_SLIDES = [
        { img: "promo1.png", tag: "PROMO 1/8", title: "နေ့စဉ် ငွေသွင်းဘောနပ်စ်", sub: "ပထမဆုံး ငွေသွင်းမှုအတွက် ဆုကြေးရယူပါ", btn: "ငွေသွင်း", action: "open-topup" },
        { img: "promo2.png", tag: "PROMO 2/8", title: "VIP အဆင့်တိုး ဆုလဒ်", sub: "အဆင့်မြင့်လေ ဆုကြေးကြီးလေ", btn: "ရယူမည်", action: "open-bonus" },
        { img: "promo3.png", tag: "PROMO 3/8", title: "အေးဂျင့် ဖိတ်ခေါ်ဆုကြေး", sub: "သူငယ်ချင်းဖိတ်ပြီး ကော်မရှင်ရယူပါ", btn: "ဖိတ်ခေါ်", action: "open-agent" },
        { img: "promo4.png", tag: "PROMO 4/8", title: "WinGo 30s - 5min", sub: "အမြန်ကစား အမြန်နိုင်", btn: "Wingo", game: "wingo" },
        { img: "promo5.png", tag: "PROMO 5/8", title: "ချယ်ရီစလော့ Jackpot", sub: "Free Spin ဆုလဒ်များ", btn: "ကစားမည်", game: "cherry-slot" },
        { img: "promo6.png", tag: "PROMO 6/8", title: "ပစ်ဂိမ်း ပြိုင်ပွဲ", sub: "အမှတ်အများဆုံး ဆုကြေး", btn: "ကြည့်မည်", panel: "panel-shoot" },
        { img: "promo7.png", tag: "PROMO 7/8", title: "နေ့စဉ် Rebate", sub: "ကစားသမျှ ပြန်အမ်းငွေ", btn: "အကောင့်", action: "open-me" },
        { img: "promo8.png", tag: "PROMO 8/8", title: "Telegram VIP ချန်နယ်", sub: "လက်ဆောင်ကုဒ်များ ရယူပါ", btn: "Join TG", href: "https://t.me/ct000642" }
    ];

    window.yd245InitPromoSlider = function () {
        const track = document.getElementById("yd245PromoTrack");
        const dotsWrap = document.getElementById("yd245PromoDots");
        if (!track || !dotsWrap) return;

        track.innerHTML = PROMO_SLIDES.map((s) => {
            const btnHtml = s.href
                ? `<a class="yd245-promo-btn" href="${s.href}" target="_blank" rel="noopener noreferrer">${s.btn}</a>`
                : s.game
                    ? `<button type="button" class="yd245-promo-btn" data-game="${s.game}">${s.btn}</button>`
                    : s.panel
                        ? `<button type="button" class="yd245-promo-btn" data-cat-panel="${s.panel}">${s.btn}</button>`
                        : `<button type="button" class="yd245-promo-btn" data-action="${s.action}">${s.btn}</button>`;

            return `
                <div class="yd245-promo-slide">
                    <img class="yd245-promo-img" src="${s.img}" alt="${s.tag}" onerror="this.style.display='none'">
                    <div class="yd245-promo-text">
                        <div class="yd245-promo-tag">${s.tag}</div>
                        <div class="yd245-promo-title">${s.title}</div>
                        <div class="yd245-promo-sub">${s.sub}</div>
                    </div>
                    ${btnHtml}
                </div>
            `;
        }).join("");

        let currentIdx = 0;
        dotsWrap.innerHTML = PROMO_SLIDES.map((_, idx) =>
            `<button type="button" class="yd245-promo-dot${idx === 0 ? " active" : ""}" data-slide="${idx}"></button>`
        ).join("");

        function goSlide(i) {
            currentIdx = (i + PROMO_SLIDES.length) % PROMO_SLIDES.length;
            track.style.transform = `translateX(-${currentIdx * 100}%)`;
            dotsWrap.querySelectorAll(".yd245-promo-dot").forEach((d, idx) => {
                d.classList.toggle("active", idx === currentIdx);
            });
        }

        dotsWrap.addEventListener("click", (e) => {
            const dot = e.target.closest("[data-slide]");
            if (dot) goSlide(Number(dot.getAttribute("data-slide")));
        });

        setInterval(() => goSlide(currentIdx + 1), 3500);
    };

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", window.yd245InitPromoSlider);
    } else {
        window.yd245InitPromoSlider();
    }
})();
