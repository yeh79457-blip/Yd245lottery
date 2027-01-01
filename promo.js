(function () {
    const PROMO_SLIDES = [
        { img: "promo1.png", label: "1 / 8" },
        { img: "promo2.png", label: "2 / 8" },
        { img: "promo3.png", label: "3 / 8" },
        { img: "promo4.png", label: "4 / 8" },
        { img: "promo5.png", label: "5 / 8" },
        { img: "promo6.png", label: "6 / 8" },
        { img: "promo7.png", label: "7 / 8" },
        { img: "promo8.png", label: "8 / 8" }
    ];

    window.yd245InitPromoSlider = function () {
        const slider = document.getElementById("yd245PromoSlider");
        const track = document.getElementById("yd245PromoTrack");
        const dotsWrap = document.getElementById("yd245PromoDots");
        if (!track || !dotsWrap) return;

        track.style.display = "flex";
        track.style.width = "100%";
        track.style.height = "100%";

        track.innerHTML = PROMO_SLIDES.map((s, idx) => `
            <div class="yd245-promo-slide" data-idx="${idx}" style="flex:0 0 100%;width:100%;height:100%;padding:0;position:relative;display:flex;align-items:center;justify-content:center;background:linear-gradient(135deg,#581c87,#991b1b);">
                <img class="yd245-promo-img" src="${s.img}" alt="promo ${idx + 1}"
                     style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block;z-index:1;"
                     onload="this.dataset.loaded='1';var fb=this.nextElementSibling;if(fb)fb.style.display='none';"
                     onerror="this.style.display='none';">
                <span class="yd245-promo-missing" style="position:relative;z-index:2;font-size:12px;font-weight:800;color:rgba(254,240,138,0.85);letter-spacing:1px;">${s.img} (${s.label})</span>
            </div>
        `).join("");

        let currentIdx = 0;
        dotsWrap.innerHTML = PROMO_SLIDES.map((_, idx) =>
            `<button type="button" class="yd245-promo-dot${idx === 0 ? " active" : ""}" data-slide="${idx}"></button>`
        ).join("");

        function goSlide(i) {
            currentIdx = (i + PROMO_SLIDES.length) % PROMO_SLIDES.length;
            track.style.transform = `translate3d(-${currentIdx * 100}%,0,0)`;
            dotsWrap.querySelectorAll(".yd245-promo-dot").forEach((d, idx) => {
                d.classList.toggle("active", idx === currentIdx);
            });
        }

        dotsWrap.onclick = (e) => {
            const dot = e.target.closest("[data-slide]");
            if (dot) goSlide(Number(dot.getAttribute("data-slide")));
        };

        if (slider && !slider.dataset.swipeBound) {
            slider.dataset.swipeBound = "1";
            let startX = 0;
            slider.addEventListener("touchstart", (e) => {
                if (e.touches && e.touches[0]) startX = e.touches[0].clientX;
            }, { passive: true });
            slider.addEventListener("touchend", (e) => {
                if (!e.changedTouches || !e.changedTouches[0]) return;
                const dx = e.changedTouches[0].clientX - startX;
                if (Math.abs(dx) > 35) goSlide(currentIdx + (dx < 0 ? 1 : -1));
            }, { passive: true });
        }

        if (window.__yd245PromoTimer) clearInterval(window.__yd245PromoTimer);
        window.__yd245PromoTimer = setInterval(() => goSlide(currentIdx + 1), 3000);
    };

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", window.yd245InitPromoSlider);
    } else {
        window.yd245InitPromoSlider();
    }
})();
