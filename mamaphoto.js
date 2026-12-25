window.MEMORY_MODULES = window.MEMORY_MODULES || {};
window.MEMORY_MODULES.mamaphoto = {
  title: "မမနဲ့ မောင်မောင်ပုံလေးတွေကြည့်မယ်",
  subtitle: "mama1.png – mama10.png အမှတ်တရ ဓာတ်ပုံများ 💖",
  render(container) {
    const photos = Array.from({ length: 10 }, (_, i) => ({
      num: i + 1,
      src: `./mama${i + 1}.png`,
      caption: `အမှတ်တရ #${i + 1} 💕`
    }));

    const styleId = "mamaphoto-styles";
    if (!document.getElementById(styleId)) {
      const style = document.createElement("style");
      style.id = styleId;
      style.textContent = `
        .mama-gallery {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 12px;
        }
        .mama-card {
          position: relative;
          border-radius: 18px;
          overflow: hidden;
          background: linear-gradient(160deg, rgba(255, 77, 148, 0.22), rgba(28, 10, 22, 0.85));
          border: 1px solid rgba(255, 194, 224, 0.35);
          box-shadow: 0 10px 24px rgba(0, 0, 0, 0.38);
          cursor: pointer;
          transition: transform 0.2s ease, border-color 0.2s ease;
        }
        .mama-card:active {
          transform: scale(0.97);
        }
        .mama-frame {
          position: relative;
          width: 100%;
          aspect-ratio: 3 / 4;
          background: radial-gradient(circle at top, rgba(255, 133, 192, 0.25), rgba(20, 7, 15, 0.9));
          overflow: hidden;
        }
        .mama-frame img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          display: block;
        }
        .mama-badge {
          position: absolute;
          top: 8px;
          left: 8px;
          padding: 3px 9px;
          border-radius: 999px;
          font-size: 11px;
          font-weight: 800;
          color: #fff;
          background: rgba(24, 8, 18, 0.72);
          border: 1px solid rgba(255, 194, 224, 0.45);
          backdrop-filter: blur(6px);
        }
        .mama-caption {
          padding: 9px 10px;
          font-size: 12.5px;
          font-weight: 700;
          color: #ffeaf4;
          text-align: center;
          background: rgba(20, 7, 15, 0.75);
          border-top: 1px solid rgba(255, 194, 224, 0.18);
        }
        .mama-fallback {
          display: none;
          position: absolute;
          inset: 0;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: 12px;
          text-align: center;
          color: #ffd6ea;
          font-size: 12px;
          gap: 6px;
        }
        .mama-card.is-missing .mama-fallback {
          display: flex;
        }
        .mama-card.is-missing img {
          opacity: 0;
        }
        .mama-lightbox {
          position: fixed;
          inset: 0;
          z-index: 999;
          display: none;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: 18px;
          background: rgba(10, 3, 8, 0.92);
          backdrop-filter: blur(10px);
        }
        .mama-lightbox.open {
          display: flex;
        }
        .mama-lightbox img {
          max-width: 100%;
          max-height: 76vh;
          border-radius: 18px;
          border: 1px solid rgba(255, 194, 224, 0.45);
          box-shadow: 0 20px 50px rgba(0, 0, 0, 0.65);
        }
        .mama-lb-caption {
          margin-top: 12px;
          font-size: 14px;
          font-weight: 700;
          color: #ffe4f1;
        }
        .mama-lb-close {
          margin-top: 14px;
          padding: 9px 22px;
          border-radius: 999px;
          border: 1px solid rgba(255, 194, 224, 0.55);
          background: linear-gradient(135deg, #ff4d94, #c92a6d);
          color: #fff;
          font-size: 13.5px;
          font-weight: 700;
          cursor: pointer;
        }
      `;
      document.head.appendChild(style);
    }

    container.innerHTML = `
      <div class="mama-gallery">
        ${photos.map(p => `
          <div class="mama-card" data-src="${p.src}" data-caption="${p.caption}">
            <div class="mama-frame">
              <img src="${p.src}" alt="${p.caption}" loading="lazy" />
              <span class="mama-badge">#${p.num}</span>
              <div class="mama-fallback">
                <span>🖼️</span>
                <span>mama${p.num}.png မတွေ့သေးပါ</span>
              </div>
            </div>
            <div class="mama-caption">${p.caption}</div>
          </div>
        `).join("")}
      </div>
    `;

    let lightbox = document.getElementById("mamaLightbox");
    if (!lightbox) {
      lightbox = document.createElement("div");
      lightbox.id = "mamaLightbox";
      lightbox.className = "mama-lightbox";
      lightbox.innerHTML = `
        <img id="mamaLbImg" alt="" />
        <div class="mama-lb-caption" id="mamaLbCaption"></div>
        <button type="button" class="mama-lb-close" id="mamaLbClose">ပိတ်မယ် ✕</button>
      `;
      document.body.appendChild(lightbox);

      const closeLb = () => lightbox.classList.remove("open");
      lightbox.addEventListener("click", (e) => {
        if (e.target === lightbox) closeLb();
      });
      document.getElementById("mamaLbClose").addEventListener("click", closeLb);
    }

    const lbImg = document.getElementById("mamaLbImg");
    const lbCaption = document.getElementById("mamaLbCaption");

    container.querySelectorAll(".mama-card").forEach(card => {
      const img = card.querySelector("img");
      img.addEventListener("error", () => card.classList.add("is-missing"));
      card.addEventListener("click", () => {
        if (card.classList.contains("is-missing")) return;
        lbImg.src = card.dataset.src;
        lbCaption.textContent = card.dataset.caption;
        lightbox.classList.add("open");
      });
    });
  }
};
