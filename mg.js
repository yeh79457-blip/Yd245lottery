window.MEMORY_MODULES = window.MEMORY_MODULES || {};
window.MEMORY_MODULES.mg = {
  title: "မောင်မောင်ရတနာလေးတွေ",
  subtitle: "မမ ပေးထားတဲ့ လက်ဆောင်လေး 🎁💖",
  render(container) {
    const giftSrc = "./mg1.png";
    const giftCaption = "မမ ပေးတဲ့အရာလေးတွေတိုင်းကိုမောင်တန်ဖိုးထားပြီးမြတ်မြတ်နိုးနိုးသိမ်ထားပါတယ်နော်🥺";

    const styleId = "mg-gift-styles";
    if (!document.getElementById(styleId)) {
      const style = document.createElement("style");
      style.id = styleId;
      style.textContent = `
        .mg-gift-wrap {
          display: flex;
          justify-content: center;
        }
        .mg-gift-card {
          width: 100%;
          max-width: 440px;
          border-radius: 22px;
          overflow: hidden;
          background: linear-gradient(165deg, rgba(255, 77, 148, 0.24), rgba(26, 9, 20, 0.92));
          border: 1px solid rgba(255, 194, 224, 0.38);
          box-shadow: 0 16px 38px rgba(0, 0, 0, 0.45);
        }
        .mg-gift-frame {
          position: relative;
          width: 100%;
          aspect-ratio: 4 / 5;
          background: radial-gradient(circle at top, rgba(255, 133, 192, 0.22), rgba(18, 6, 13, 0.95));
          cursor: pointer;
          overflow: hidden;
        }
        .mg-gift-frame img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          display: block;
        }
        .mg-gift-badge {
          position: absolute;
          top: 12px;
          left: 12px;
          padding: 5px 12px;
          border-radius: 999px;
          font-size: 12px;
          font-weight: 800;
          color: #fff;
          background: rgba(24, 8, 18, 0.75);
          border: 1px solid rgba(255, 194, 224, 0.45);
          backdrop-filter: blur(6px);
        }
        .mg-gift-fallback {
          display: none;
          position: absolute;
          inset: 0;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 8px;
          padding: 18px;
          text-align: center;
          color: #ffd6ea;
          font-size: 13.5px;
        }
        .mg-gift-card.is-missing .mg-gift-fallback {
          display: flex;
        }
        .mg-gift-card.is-missing img {
          opacity: 0;
        }
        .mg-gift-caption {
          padding: 18px 16px 20px;
          font-size: 15px;
          line-height: 1.9;
          color: #fff4f9;
          text-align: center;
          background: rgba(18, 6, 13, 0.82);
          border-top: 1px solid rgba(255, 194, 224, 0.2);
        }
        .mg-lightbox {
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
        .mg-lightbox.open {
          display: flex;
        }
        .mg-lightbox img {
          max-width: 100%;
          max-height: 76vh;
          border-radius: 18px;
          border: 1px solid rgba(255, 194, 224, 0.45);
          box-shadow: 0 20px 50px rgba(0, 0, 0, 0.65);
        }
        .mg-lb-caption {
          margin-top: 12px;
          padding: 0 10px;
          font-size: 14px;
          line-height: 1.75;
          color: #ffe4f1;
          text-align: center;
        }
        .mg-lb-close {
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
      <div class="mg-gift-wrap">
        <div class="mg-gift-card" id="mgGiftCard">
          <div class="mg-gift-frame" id="mgGiftFrame">
            <img src="${giftSrc}" alt="မမ ပေးထားတဲ့ လက်ဆောင်" />
            <span class="mg-gift-badge">🎁 လက်ဆောင်</span>
            <div class="mg-gift-fallback">
              <span>🎁</span>
              <span>mg1.png မတွေ့သေးပါ</span>
            </div>
          </div>
          <div class="mg-gift-caption">${giftCaption}</div>
        </div>
      </div>
    `;

    let lightbox = document.getElementById("mgLightbox");
    if (!lightbox) {
      lightbox = document.createElement("div");
      lightbox.id = "mgLightbox";
      lightbox.className = "mg-lightbox";
      lightbox.innerHTML = `
        <img id="mgLbImg" alt="မမ ပေးထားတဲ့ လက်ဆောင်" />
        <div class="mg-lb-caption">${giftCaption}</div>
        <button type="button" class="mg-lb-close" id="mgLbClose">ပိတ်မယ် ✕</button>
      `;
      document.body.appendChild(lightbox);

      const closeLb = () => lightbox.classList.remove("open");
      lightbox.addEventListener("click", (e) => {
        if (e.target === lightbox) closeLb();
      });
      document.getElementById("mgLbClose").addEventListener("click", closeLb);
    }

    const card = document.getElementById("mgGiftCard");
    const frame = document.getElementById("mgGiftFrame");
    const img = frame.querySelector("img");
    const lbImg = document.getElementById("mgLbImg");

    img.addEventListener("error", () => card.classList.add("is-missing"));
    frame.addEventListener("click", () => {
      if (card.classList.contains("is-missing")) return;
      lbImg.src = giftSrc;
      lightbox.classList.add("open");
    });
  }
};
