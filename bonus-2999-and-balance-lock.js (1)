(function () {
  var SIGNUP_BONUS_AMOUNT = 2999;
  var MIN_UNLOCK_DEPOSIT = 1;

  var TG_DEP_BOT_TOKEN = "9068793790:AAH9dDELQf6V-kkTijp-fKy0CYjoIwjFY5c";
  var tgDepOffset = 0;
  var processedKeys = {};

  var lastAlertAt = 0;

  function getCurrentPhone() {
    try {
      var p = localStorage.getItem("yd245_phone");
      if (p && String(p).trim()) return String(p).trim();
    } catch (e) {}
    return "";
  }

  function getCurrentUid() {
    if (window.currentUserId) return String(window.currentUserId).trim();
    try {
      var aid = localStorage.getItem("activePlayerId");
      if (aid && String(aid).trim()) return String(aid).trim();
      var phone = getCurrentPhone();
      if (phone) {
        var pid = localStorage.getItem("yd245_id_" + phone);
        if (pid && String(pid).trim()) return String(pid).trim();
      }
    } catch (e) {}
    return "17651668";
  }

  function getAccKey() {
    var phone = getCurrentPhone();
    return phone || getCurrentUid() || "default";
  }

  function k(name, accOverride) {
    var acc = accOverride || getAccKey();
    return "yd245_acc_" + name + "_" + acc;
  }

  function ensureAccountSeeded(accOverride) {
    var acc = accOverride || getAccKey();
    var claimedKey = k("signup_bonus_claimed", acc);
    var bonusKey = k("bonus_2999", acc);
    var depTotalKey = k("deposited_total", acc);
    var realDepKey = k("has_deposit", acc);
    var turnoverKey = k("turnover", acc);

    try {
      if (localStorage.getItem(claimedKey) !== "1") {
        localStorage.setItem(claimedKey, "1");
        localStorage.setItem(bonusKey, String(SIGNUP_BONUS_AMOUNT));
        localStorage.setItem(depTotalKey, "0");
        localStorage.setItem(realDepKey, "0");
        localStorage.setItem(turnoverKey, String(SIGNUP_BONUS_AMOUNT));
      }
    } catch (e) {}
  }

  function ensureStyle() {
    if (document.getElementById("yd245BonusLockStyle")) return;
    var st = document.createElement("style");
    st.id = "yd245BonusLockStyle";
    st.textContent =
      "#yd245GuardToast {" +
      "  position: fixed;" +
      "  top: 20%;" +
      "  left: 50%;" +
      "  transform: translateX(-50%);" +
      "  z-index: 2147483647;" +
      "  max-width: 90vw;" +
      "  background: rgba(15, 23, 42, 0.98);" +
      "  color: #fecaca;" +
      "  border: 2px solid #ef4444;" +
      "  border-radius: 12px;" +
      "  padding: 10px 16px;" +
      "  font-size: 13px;" +
      "  font-weight: 900;" +
      "  text-align: center;" +
      "  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.88);" +
      "  pointer-events: none;" +
      "  display: none;" +
      "}";
    document.head.appendChild(st);
  }

  function showLockToast(msg) {
    var now = Date.now();
    if (now - lastAlertAt < 500) return;
    lastAlertAt = now;

    ensureStyle();
    var toast = document.getElementById("yd245GuardToast");
    if (!toast) {
      toast = document.createElement("div");
      toast.id = "yd245GuardToast";
      document.body.appendChild(toast);
    }
    toast.textContent = msg;
    toast.style.display = "block";

    clearTimeout(window.__yd245GuardToastTimer);
    window.__yd245GuardToastTimer = setTimeout(function () {
      if (toast) toast.style.display = "none";
    }, 2300);
  }

  function parseAmount(raw) {
    var s = String(raw || "").trim().toLowerCase().replace(/,/g, "");
    if (!s) return 0;

    var mMatch = s.match(/(?:^|[^a-z0-9.])(\d+(?:\.\d+)?)\s*m(?=$|[^a-z0-9])/i);
    if (mMatch && mMatch[1]) {
      return parseFloat(mMatch[1]) * 1000000;
    }

    var kMatch = s.match(/(?:^|[^a-z0-9.])(\d+(?:\.\d+)?)\s*k(?=$|[^a-z0-9])/i);
    if (kMatch && kMatch[1]) {
      return parseFloat(kMatch[1]) * 1000;
    }

    var num = parseFloat(s.replace(/[^0-9.-]/g, ""));
    return isNaN(num) ? 0 : num;
  }

  function formatK(val) {
    var fixed = Math.max(0, Number(val || 0)).toFixed(2);
    var parts = fixed.split(".");
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    return "K" + parts.join(".");
  }

  function getDepositedTotal(accOverride) {
    ensureAccountSeeded(accOverride);
    try {
      var raw = parseFloat(localStorage.getItem(k("deposited_total", accOverride)) || "0");
      if (!isNaN(raw) && raw > 0) return raw;
      if (localStorage.getItem(k("has_deposit", accOverride)) === "1") return MIN_UNLOCK_DEPOSIT;
    } catch (e) {}
    return 0;
  }

  function hasDepositedForBetting() {
    return getDepositedTotal() >= MIN_UNLOCK_DEPOSIT;
  }

  function getBonusBalance(accOverride) {
    ensureAccountSeeded(accOverride);
    try {
      var raw = parseFloat(localStorage.getItem(k("bonus_2999", accOverride)) || "0");
      if (!isNaN(raw) && raw >= 0) return Number(raw.toFixed(2));
    } catch (e) {}
    return 0;
  }

  function setBonusBalance(val, accOverride) {
    ensureAccountSeeded(accOverride);
    try {
      localStorage.setItem(k("bonus_2999", accOverride), String(Math.max(0, Number(val || 0))));
    } catch (e) {}
  }

  function getRealDepositBalance(accOverride) {
    return Number(getDepositedTotal(accOverride).toFixed(2));
  }

  function setRealDepositBalance(val, accOverride) {
    ensureAccountSeeded(accOverride);
    var clamped = Math.max(0, Number(val || 0));
    try {
      localStorage.setItem(k("deposited_total", accOverride), String(Number(clamped.toFixed(2))));
      localStorage.setItem(k("has_deposit", accOverride), clamped >= MIN_UNLOCK_DEPOSIT ? "1" : "0");
    } catch (e) {}
  }

  function addTurnover(amt, accOverride) {
    ensureAccountSeeded(accOverride);
    var addVal = Math.max(0, Number(amt || 0));
    if (addVal <= 0) return;
    try {
      var cur = parseFloat(localStorage.getItem(k("turnover", accOverride)) || "0");
      if (isNaN(cur) || cur < 0) cur = 0;
      localStorage.setItem(k("turnover", accOverride), String(Number((cur + addVal).toFixed(2))));
    } catch (e) {}
  }

  function consumeTurnover(stake) {
    ensureAccountSeeded();
    var s = Math.max(0, Number(stake || 0));
    if (s <= 0) return;
    try {
      var cur = parseFloat(localStorage.getItem(k("turnover")) || "0");
      if (!isNaN(cur) && cur > 0) {
        localStorage.setItem(k("turnover"), String(Number(Math.max(0, cur - s).toFixed(2))));
      }
    } catch (e) {}
  }

  function getCombinedDisplayBalance(accOverride) {
    return Number((getRealDepositBalance(accOverride) + getBonusBalance(accOverride)).toFixed(2));
  }

  function getSpendableBalance() {
    if (!hasDepositedForBetting()) {
      return 0;
    }
    return getCombinedDisplayBalance();
  }

  window.yd245GetSpendableBalance = getSpendableBalance;

  function creditAccountFromTgBot(targetUid, depositedAmount, bonusGiven, dedupKey) {
    var amt = Math.max(0, Number(depositedAmount || 0));
    var bonus = Math.max(0, Number(bonusGiven || 0));
    if (amt <= 0 && bonus <= 0) return;

    if (dedupKey) {
      if (processedKeys[dedupKey]) return;
      try {
        if (localStorage.getItem("yd245_tg_done_" + dedupKey) === "1") {
          processedKeys[dedupKey] = true;
          return;
        }
        localStorage.setItem("yd245_tg_done_" + dedupKey, "1");
      } catch (e) {}
      processedKeys[dedupKey] = true;
    }

    var cleanUid = String(targetUid || "").trim();
    var curUid = getCurrentUid();
    var curPhone = getCurrentPhone();

    var targetAcc = getAccKey();
    var isCurrentAccount = true;

    if (cleanUid && cleanUid !== curUid && cleanUid !== curPhone) {
      isCurrentAccount = false;
      targetAcc = cleanUid;
      try {
        for (var i = 0; i < localStorage.length; i++) {
          var lsKey = localStorage.key(i);
          if (lsKey && lsKey.indexOf("yd245_id_") === 0) {
            if (String(localStorage.getItem(lsKey) || "").trim() === cleanUid) {
              var matchedPhone = lsKey.replace("yd245_id_", "");
              targetAcc = matchedPhone;
              if (matchedPhone === curPhone) isCurrentAccount = true;
              break;
            }
          }
        }
      } catch (e) {}
    }

    ensureAccountSeeded(targetAcc);
    var effectiveDep = amt > 0 ? amt : MIN_UNLOCK_DEPOSIT;
    setRealDepositBalance(getRealDepositBalance(targetAcc) + effectiveDep, targetAcc);

    if (amt > 0) addTurnover(amt, targetAcc);
    if (bonus > 0) {
      setBonusBalance(getBonusBalance(targetAcc) + bonus, targetAcc);
      addTurnover(bonus, targetAcc);
    }

    var newCombined = getCombinedDisplayBalance(targetAcc);
    try {
      localStorage.setItem("game_id_balance_" + (cleanUid || curUid), newCombined.toFixed(2));
      if (targetAcc) {
        localStorage.setItem("yd245_unit_" + targetAcc, newCombined.toFixed(2));
      }
    } catch (e) {}

    if (isCurrentAccount) {
      if (typeof window.currentUserUnit === "number") {
        window.currentUserUnit = newCombined;
      }
      if (typeof window.yd245SetGameUnit === "function") {
        window.yd245SetGameUnit(newCombined);
      } else if (typeof window.yd245SyncDepositToGame === "function") {
        window.yd245SyncDepositToGame(amt + bonus);
      }
      applyCombinedBalanceToUI();
    }
  }

  window.yd245ApproveTelegramDeposit = function (uid, amount, bonus, orderId) {
    creditAccountFromTgBot(uid, amount, bonus || 0, orderId || "");
  };

  window.yd245ForceAddDeposit = function (amount, bonus, uid) {
    creditAccountFromTgBot(uid || getCurrentUid(), amount, bonus || 0, "");
  };

  window.markYd245RealDepositSuccess = function (depositedAmount, bonusGiven) {
    creditAccountFromTgBot(getCurrentUid(), depositedAmount, bonusGiven || 0, "");
  };

  window.applyYd245BetLoss = function (betAmount) {
    var stake = Math.max(0, Number(betAmount || 0));
    if (stake <= 0) return;

    var depBal = getRealDepositBalance();
    var bonusBal = getBonusBalance();

    if (depBal >= stake) {
      setRealDepositBalance(depBal - stake);
    } else {
      var rem = stake - depBal;
      setRealDepositBalance(0);
      setBonusBalance(Math.max(0, bonusBal - rem));
    }
    consumeTurnover(stake);
    applyCombinedBalanceToUI();
  };

  window.applyYd245BetWin = function (payoutAmount) {
    var winAmt = Math.max(0, Number(payoutAmount || 0));
    if (winAmt <= 0) return;
    setRealDepositBalance(getRealDepositBalance() + winAmt);
    applyCombinedBalanceToUI();
  };

  function applyCombinedBalanceToUI() {
    var combinedStr = formatK(getCombinedDisplayBalance());
    var balIds = [
      "userUnit",
      "wingoBalance",
      "likeGoBalance",
      "likegoBalance",
      "meModalUnit",
      "bbUserUnit",
      "sicboBalance",
      "yd245WdBalanceVal",
      "yd245WdAvailText"
    ];
    for (var i = 0; i < balIds.length; i++) {
      var el = document.getElementById(balIds[i]);
      if (el && el.textContent !== combinedStr) {
        el.textContent = combinedStr;
      }
    }
  }

  function getWinGoModalBetAmount() {
    var multInput = document.getElementById("betMultiplierInput");
    var mult = multInput ? parseFloat(multInput.value) || 1 : 1;
    var activeAmtBtn = document.querySelector("#betModal .bp-amt-btn.active");
    var baseAmt = activeAmtBtn ? parseAmount(activeAmtBtn.textContent) : 10;
    if (baseAmt > 0 && mult > 0) return baseAmt * mult;
    var totalEl = document.getElementById("totalBetPreview");
    if (totalEl) {
      var tVal = parseAmount(totalEl.textContent);
      if (tVal > 0) return tVal;
    }
    return 10;
  }

  function detectBetAction(el) {
    if (!el) return null;
    var txt = String(el.textContent || "").replace(/\s+/g, " ").trim();
    if (!txt) return null;
    if (/^(500|1k|5k|10k|50k|60k|70k|80k|90k|100k)$/i.test(txt)) return null;

    if (el.closest && el.closest("#betModal")) {
      if (txt.indexOf("စုစုပေါင်းပမာဏ") !== -1 || /confirm/i.test(txt) || /submit/i.test(txt)) {
        return { kind: "wingo", amount: getWinGoModalBetAmount() };
      }
      return null;
    }
    return null;
  }

  function interceptBet(ev) {
    var target = ev.target && ev.target.closest
      ? ev.target.closest("button, div, td, span, a")
      : ev.target;
    if (!target) return;

    var betAct = detectBetAction(target);
    if (!betAct) return;

    if (!hasDepositedForBetting()) {
      ev.preventDefault();
      ev.stopPropagation();
      if (typeof ev.stopImmediatePropagation === "function") ev.stopImmediatePropagation();
      showLockToast("ငွေသွင်းပြီးမှ ဘောနပ်စ် 2999 ကို လောင်းနိုင်ပါမည်");
      return;
    }

    var spendable = getSpendableBalance();
    if (spendable <= 0 || betAct.amount > spendable) {
      ev.preventDefault();
      ev.stopPropagation();
      if (typeof ev.stopImmediatePropagation === "function") ev.stopImmediatePropagation();
      showLockToast("လက်ကျန်ငွေ မလုံလောက်ပါ");
    }
  }

  function parseDepositMessageText(text) {
    var s = String(text || "");
    if (!s) return null;
    if (s.indexOf("ငွေသွင်းတောင်းဆိုမှုအသစ်") === -1 && s.indexOf("ယူနစ်ထည့်ပေးပြီး") === -1) {
      return null;
    }

    var uidMatch = s.match(/UID\s*:\s*([0-9A-Za-z_-]+)/i);
    var depMatch = s.match(/သွင်းငွေ\s*:\s*K?\s*([\d,]+(?:\.\d+)?)/i);
    var bonusMatch = s.match(/ဘောနပ်စ်\s*:\s*\+?\s*K?\s*([\d,]+(?:\.\d+)?)/i);
    var totalMatch = s.match(/စုစုပေါင်း\s*:\s*K?\s*([\d,]+(?:\.\d+)?)/i);
    var orderMatch = s.match(/Order ID\s*:\s*([0-9A-Za-z_-]+)/i);

    var uid = uidMatch ? uidMatch[1].trim() : getCurrentUid();
    var depAmt = depMatch ? parseAmount(depMatch[1]) : 0;
    var bonusAmt = bonusMatch ? parseAmount(bonusMatch[1]) : 0;
    var totalAmt = totalMatch ? parseAmount(totalMatch[1]) : 0;

    if (depAmt <= 0 && totalAmt > 0) {
      depAmt = totalAmt;
    }
    if (depAmt <= 0) return null;

    var orderId = orderMatch ? orderMatch[1].trim() : "";
    return {
      uid: uid,
      amount: depAmt,
      bonus: bonusAmt,
      orderId: orderId
    };
  }

  function pollTgDepositCallbacks() {
    if (!TG_DEP_BOT_TOKEN || typeof fetch !== "function") return;
    var url =
      "https://api.telegram.org/bot" +
      TG_DEP_BOT_TOKEN +
      "/getUpdates?timeout=0" +
      (tgDepOffset ? "&offset=" + tgDepOffset : "");

    fetch(url)
      .then(function (r) {
        return r.json();
      })
      .then(function (data) {
        if (!data || !data.ok || !Array.isArray(data.result)) return;
        for (var i = 0; i < data.result.length; i++) {
          var upd = data.result[i];
          if (upd && typeof upd.update_id === "number") {
            tgDepOffset = Math.max(tgDepOffset, upd.update_id + 1);
          }

          var cq = upd && upd.callback_query;
          if (cq && cq.data) {
            var rawData = String(cq.data).trim();
            if (rawData.indexOf("dep_ok:") === 0) {
              var parts = rawData.replace(/^dep_ok:/, "").split(":");
              var uid = parts.length >= 2 ? parts[0] : getCurrentUid();
              var amt = parts.length >= 2 ? parseAmount(parts[1]) : parseAmount(parts[0]);
              var bonus = parts.length >= 3 ? parseAmount(parts[2]) : 0;
              if (!isNaN(amt) && amt > 0) {
                creditAccountFromTgBot(uid, amt, isNaN(bonus) ? 0 : bonus, "cb_" + (cq.id || upd.update_id));
              }
            }
          }

          var msg = upd && (upd.message || upd.channel_post);
          if (msg && msg.text && String(msg.text).indexOf("ယူနစ်ထည့်ပေးပြီး") !== -1) {
            var sourceTxt = (msg.reply_to_message && msg.reply_to_message.text) ? msg.reply_to_message.text : msg.text;
            var parsed = parseDepositMessageText(sourceTxt);
            if (parsed && parsed.amount > 0) {
              var dedup = parsed.orderId ? parsed.orderId : ("msg_" + (msg.message_id || upd.update_id));
              creditAccountFromTgBot(parsed.uid, parsed.amount, parsed.bonus, dedup);
            }
          }
        }
      })
      .catch(function () {});
  }

  setInterval(pollTgDepositCallbacks, 3500);

  document.addEventListener("pointerdown", interceptBet, true);
  document.addEventListener("touchstart", interceptBet, { capture: true, passive: false });
  document.addEventListener("click", interceptBet, true);

  function runLoop() {
    ensureAccountSeeded();
    ensureStyle();
    applyCombinedBalanceToUI();
  }

  if (document.body) {
    runLoop();
  } else {
    document.addEventListener("DOMContentLoaded", runLoop);
  }
  setInterval(runLoop, 500);
})();
