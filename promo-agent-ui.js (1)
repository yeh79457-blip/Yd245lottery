(function () {
  var STORAGE_KEY = "yd245_agent_members_v1";
  var BONUS_STORAGE_KEY = "yd245_agent_bonuses_v1";

  function pad2(n) {
    return n < 10 ? "0" + n : String(n);
  }

  function formatDotMdy(d) {
    return d.getMonth() + 1 + "." + d.getDate() + "." + d.getFullYear();
  }

  function formatIsoYmd(d) {
    return (
      d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate())
    );
  }

  function formatNowStamp() {
    var d = new Date();
    return (
      d.getFullYear() +
      "-" +
      pad2(d.getMonth() + 1) +
      "-" +
      pad2(d.getDate()) +
      " " +
      pad2(d.getHours()) +
      ":" +
      pad2(d.getMinutes()) +
      ":" +
      pad2(d.getSeconds())
    );
  }

  function getTodayDateObj() {
    var now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }

  function getPastDatesList(daysBack) {
    var limit = daysBack || 30;
    var todayObj = getTodayDateObj();
    var list = [];
    for (var i = 1; i <= limit; i++) {
      var dt = new Date(
        todayObj.getFullYear(),
        todayObj.getMonth(),
        todayObj.getDate() - i
      );
      list.push({
        iso: formatIsoYmd(dt),
        dot: formatDotMdy(dt),
        year: String(dt.getFullYear()),
        month: pad2(dt.getMonth() + 1),
        day: pad2(dt.getDate())
      });
    }
    return list;
  }

  function getInviteCode() {
    return "yd245lottery77357252937494";
  }

  function getInviteLink() {
    var code = getInviteCode();
    var origin =
      window.location.protocol === "http:" ||
      window.location.protocol === "https:"
        ? window.location.origin
        : "http://localhost:7700";
    return (
      origin + "/#/register?invitationCode=" + encodeURIComponent(code)
    );
  }

  function loadMembers() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var data = JSON.parse(raw);
        if (Array.isArray(data)) return data;
      }
    } catch (e) {}
    return [];
  }

  function saveMembers(list) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    } catch (e) {}
  }

  function loadBonuses() {
    try {
      var raw = localStorage.getItem(BONUS_STORAGE_KEY);
      if (raw) {
        var data = JSON.parse(raw);
        if (Array.isArray(data)) return data;
      }
    } catch (e) {}
    return [];
  }

  function saveBonuses(list) {
    try {
      localStorage.setItem(BONUS_STORAGE_KEY, JSON.stringify(list));
    } catch (e) {}
  }

  var initialPast = getPastDatesList(30);
  var defaultPastIso = initialPast.length
    ? initialPast[0].iso
    : formatIsoYmd(getTodayDateObj());

  var state = {
    open: false,
    view: "main", // "main" | "bonus" | "invite"
    bonusTab: "pending", // "pending" | "claimed" | "expired"
    members: loadMembers(),
    bonuses: loadBonuses(),
    selectedDateIso: formatIsoYmd(getTodayDateObj()),
    pickerOpen: false,
    tempDateIso: defaultPastIso,
    lastKnownTodayIso: formatIsoYmd(getTodayDateObj()),
    toastMsg: ""
  };

  function showToast(msg) {
    state.toastMsg = msg;
    renderView();
    clearTimeout(window.__yd245AgentToastTimer);
    window.__yd245AgentToastTimer = setTimeout(function () {
      state.toastMsg = "";
      renderView();
    }, 1800);
  }

  function copyLinkText(text) {
    var str = String(text || "");
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(str).catch(function () {});
    }
    try {
      var ta = document.createElement("textarea");
      ta.value = str;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    } catch (e) {}
    showToast("ဖိတ်ခေါ်လင့် ကူးယူပြီးပါပြီ");
  }

  function getDisplayDateLabel(iso) {
    var todayObj = getTodayDateObj();
    var todayIso = formatIsoYmd(todayObj);
    if (!iso || iso === todayIso) {
      return formatDotMdy(todayObj);
    }
    var parts = String(iso).split("-");
    if (parts.length === 3) {
      return (
        parseInt(parts[1], 10) + "." + parseInt(parts[2], 10) + "." + parts[0]
      );
    }
    return formatDotMdy(todayObj);
  }

  function calcSummary(list, chosenIso) {
    var todayIso = formatIsoYmd(getTodayDateObj());
    var targetIso = chosenIso || todayIso;

    var totalMembers = list.length;
    var todayNewMembers = 0;
    var depositUsers = 0;
    var depositAmount = 0;
    var betUsers = 0;
    var betAmount = 0;
    var firstDepositUsers = 0;
    var firstDepositAmount = 0;
    var totalCommission = 0;

    for (var i = 0; i < list.length; i++) {
      var m = list[i] || {};
      var mDate = String(m.date || todayIso);
      var dep = Number(m.deposit || 0);
      var bet = Number(m.bet || 0);
      var comm = Number(m.commission || 0);
      var isFirst = Boolean(m.firstDeposit);

      if (mDate === todayIso) {
        todayNewMembers += 1;
      }

      if (mDate === targetIso) {
        if (dep > 0) {
          depositUsers += 1;
          depositAmount += dep;
        }
        if (bet > 0) {
          betUsers += 1;
          betAmount += bet;
        }
        if (isFirst || dep > 0) {
          firstDepositUsers += 1;
          firstDepositAmount += dep;
        }
        totalCommission += comm;
      }
    }

    return {
      todayCommission: totalCommission,
      regCount: targetIso === todayIso ? totalMembers : 0,
      depositUsers: depositUsers,
      depositAmount: depositAmount,
      betUsers: betUsers,
      betAmount: betAmount,
      firstDepositUsers: firstDepositUsers,
      firstDepositAmount: firstDepositAmount,
      todayNewMembers: todayNewMembers,
      totalMembers: totalMembers
    };
  }

  function ensureStyle() {
    var st = document.getElementById("yd245NewAgentStyle");
    if (!st) {
      st = document.createElement("style");
      st.id = "yd245NewAgentStyle";
      document.head.appendChild(st);
    }
    st.textContent =
      "#yd245NewAgentWrap {" +
      "  position: fixed;" +
      "  inset: 0;" +
      "  z-index: 2147483645;" +
      "  background: rgba(0, 0, 0, 0.55);" +
      "  display: none;" +
      "  justify-content: center;" +
      "  font-family: sans-serif;" +
      "}" +
      "#yd245NewAgentPanel {" +
      "  width: 100%;" +
      "  max-width: 480px;" +
      "  height: 100vh;" +
      "  background: #f4f6f8;" +
      "  color: #111827;" +
      "  display: flex;" +
      "  flex-direction: column;" +
      "  overflow: hidden;" +
      "  position: relative;" +
      "}" +
      ".yd245-na-header {" +
      "  display: flex;" +
      "  align-items: center;" +
      "  justify-content: space-between;" +
      "  padding: 12px 16px;" +
      "  background: #ffffff;" +
      "  color: #111827;" +
      "  border-bottom: 1px solid #e5e7eb;" +
      "}" +
      ".yd245-na-scroll {" +
      "  flex: 1;" +
      "  overflow-y: auto;" +
      "  padding: 12px;" +
      "  background: #f4f6f8;" +
      "}" +
      ".yd245-na-comm-box {" +
      "  position: relative;" +
      "  background: linear-gradient(180deg, #16a34a 0%, #22c55e 100%);" +
      "  color: #ffffff;" +
      "  border-radius: 14px;" +
      "  padding: 18px 14px 16px;" +
      "  text-align: center;" +
      "  margin-bottom: 10px;" +
      "  box-shadow: 0 3px 10px rgba(22, 163, 74, 0.22);" +
      "}" +
      ".yd245-na-invite-corner-btn {" +
      "  position: absolute;" +
      "  top: 10px;" +
      "  left: 10px;" +
      "  background: #ffffff;" +
      "  color: #15803d;" +
      "  border: none;" +
      "  border-radius: 10px;" +
      "  padding: 6px 9px;" +
      "  font-size: 11px;" +
      "  font-weight: 900;" +
      "  line-height: 1.2;" +
      "  cursor: pointer;" +
      "  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.12);" +
      "}" +
      ".yd245-na-bonus-corner-btn {" +
      "  position: absolute;" +
      "  top: 10px;" +
      "  right: 10px;" +
      "  background: #ffffff;" +
      "  color: #15803d;" +
      "  border: none;" +
      "  border-radius: 10px;" +
      "  padding: 6px 9px;" +
      "  font-size: 11px;" +
      "  font-weight: 900;" +
      "  line-height: 1.2;" +
      "  cursor: pointer;" +
      "  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.12);" +
      "}" +
      ".yd245-na-comm-title {" +
      "  display: inline-block;" +
      "  background: rgba(255, 255, 255, 0.22);" +
      "  font-size: 13px;" +
      "  font-weight: 800;" +
      "  color: #ffffff;" +
      "  padding: 3px 12px;" +
      "  border-radius: 999px;" +
      "  margin-bottom: 8px;" +
      "}" +
      ".yd245-na-comm-val {" +
      "  font-size: 30px;" +
      "  font-weight: 900;" +
      "  color: #ffffff;" +
      "  margin-bottom: 10px;" +
      "}" +
      ".yd245-na-date-btn {" +
      "  display: inline-flex;" +
      "  align-items: center;" +
      "  gap: 8px;" +
      "  background: #ffffff;" +
      "  color: #16a34a;" +
      "  border: none;" +
      "  border-radius: 999px;" +
      "  padding: 6px 16px;" +
      "  font-size: 13px;" +
      "  font-weight: 900;" +
      "  cursor: pointer;" +
      "  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.08);" +
      "}" +
      ".yd245-na-stat-card {" +
      "  background: #ffffff;" +
      "  color: #111827;" +
      "  border-radius: 12px;" +
      "  padding: 12px;" +
      "  margin-bottom: 10px;" +
      "  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);" +
      "}" +
      ".yd245-na-row-center {" +
      "  text-align: center;" +
      "  padding: 6px 0;" +
      "}" +
      ".yd245-na-row-2col {" +
      "  display: grid;" +
      "  grid-template-columns: 1fr 1fr;" +
      "  gap: 10px;" +
      "  text-align: center;" +
      "  padding: 8px 0;" +
      "  border-top: 1px solid #f1f5f9;" +
      "}" +
      ".yd245-na-num {" +
      "  font-size: 17px;" +
      "  font-weight: 900;" +
      "  color: #111827;" +
      "}" +
      ".yd245-na-lbl {" +
      "  font-size: 12px;" +
      "  color: #4b5563;" +
      "  font-weight: 700;" +
      "  margin-top: 2px;" +
      "  line-height: 1.35;" +
      "}" +
      ".yd245-na-sub-title {" +
      "  font-size: 13px;" +
      "  font-weight: 900;" +
      "  color: #111827;" +
      "  margin: 12px 0 8px;" +
      "}" +
      ".yd245-na-member-box," +
      ".yd245-na-member-card {" +
      "  background: #ffffff;" +
      "  color: #111827;" +
      "  border-radius: 12px;" +
      "  padding: 12px;" +
      "  margin-bottom: 10px;" +
      "  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);" +
      "}" +
      ".yd245-na-member-stats {" +
      "  display: grid;" +
      "  grid-template-columns: 1fr 1fr;" +
      "  gap: 10px;" +
      "  text-align: center;" +
      "}" +
      ".yd245-na-member-id {" +
      "  font-size: 14px;" +
      "  font-weight: 900;" +
      "  color: #111827;" +
      "  padding-bottom: 8px;" +
      "  margin-bottom: 8px;" +
      "  border-bottom: 1px solid #f1f5f9;" +
      "}" +
      ".yd245-na-member-line {" +
      "  display: flex;" +
      "  justify-content: space-between;" +
      "  font-size: 12.5px;" +
      "  padding: 4px 0;" +
      "  color: #111827;" +
      "  font-weight: 700;" +
      "}" +
      ".yd245-na-empty {" +
      "  background: #ffffff;" +
      "  border-radius: 12px;" +
      "  padding: 28px 18px;" +
      "  text-align: center;" +
      "  color: #6b7280;" +
      "  font-weight: 800;" +
      "  font-size: 13px;" +
      "  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);" +
      "}" +
      ".yd245-na-bonus-tabs {" +
      "  display: grid;" +
      "  grid-template-columns: 1fr 1fr 1fr;" +
      "  background: #ffffff;" +
      "  border-bottom: 1px solid #e5e7eb;" +
      "}" +
      ".yd245-na-bonus-tab {" +
      "  border: none;" +
      "  background: transparent;" +
      "  padding: 11px 6px;" +
      "  font-size: 12.5px;" +
      "  font-weight: 800;" +
      "  color: #4b5563;" +
      "  cursor: pointer;" +
      "  border-bottom: 2px solid transparent;" +
      "}" +
      ".yd245-na-bonus-tab.active {" +
      "  color: #16a34a;" +
      "  border-bottom-color: #16a34a;" +
      "  font-weight: 900;" +
      "}" +
      ".yd245-na-bonus-card {" +
      "  background: #ffffff;" +
      "  border-radius: 12px;" +
      "  padding: 12px 14px;" +
      "  margin-bottom: 10px;" +
      "  display: flex;" +
      "  align-items: center;" +
      "  justify-content: space-between;" +
      "  gap: 10px;" +
      "  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);" +
      "}" +
      ".yd245-na-claim-btn {" +
      "  background: #16a34a;" +
      "  color: #ffffff;" +
      "  border: none;" +
      "  border-radius: 999px;" +
      "  padding: 7px 14px;" +
      "  font-size: 12px;" +
      "  font-weight: 900;" +
      "  cursor: pointer;" +
      "  flex-shrink: 0;" +
      "}" +
      ".yd245-na-badge-done {" +
      "  background: #f3f4f6;" +
      "  color: #9ca3af;" +
      "  border-radius: 999px;" +
      "  padding: 6px 12px;" +
      "  font-size: 12px;" +
      "  font-weight: 800;" +
      "  flex-shrink: 0;" +
      "}" +
      ".yd245-na-link-box {" +
      "  background: #f4f6f8;" +
      "  border: 1px solid #e5e7eb;" +
      "  border-radius: 10px;" +
      "  padding: 10px 12px;" +
      "  font-size: 12px;" +
      "  color: #111827;" +
      "  word-break: break-all;" +
      "  margin: 10px 0 12px;" +
      "}" +
      ".yd245-na-primary-btn {" +
      "  width: 100%;" +
      "  background: linear-gradient(90deg, #16a34a, #22c55e);" +
      "  color: #ffffff;" +
      "  border: none;" +
      "  border-radius: 999px;" +
      "  padding: 11px 16px;" +
      "  font-size: 13.5px;" +
      "  font-weight: 900;" +
      "  cursor: pointer;" +
      "}" +
      ".yd245-na-tg-btn {" +
      "  display: block;" +
      "  width: 100%;" +
      "  text-align: center;" +
      "  text-decoration: none;" +
      "  background: #0284c7;" +
      "  color: #ffffff;" +
      "  border-radius: 999px;" +
      "  padding: 11px 16px;" +
      "  font-size: 13.5px;" +
      "  font-weight: 900;" +
      "  margin-top: 8px;" +
      "}" +
      "#yd245PickerModal {" +
      "  position: fixed;" +
      "  inset: 0;" +
      "  z-index: 2147483647;" +
      "  background: rgba(0, 0, 0, 0.5);" +
      "  display: none;" +
      "  align-items: flex-end;" +
      "  justify-content: center;" +
      "}" +
      "#yd245PickerSheet {" +
      "  width: 100%;" +
      "  max-width: 480px;" +
      "  background: #ffffff;" +
      "  color: #111827;" +
      "  border-radius: 16px 16px 0 0;" +
      "  overflow: hidden;" +
      "}" +
      ".yd245-na-picker-head {" +
      "  display: flex;" +
      "  align-items: center;" +
      "  justify-content: space-between;" +
      "  padding: 12px 16px;" +
      "  border-bottom: 1px solid #f1f5f9;" +
      "  font-size: 14px;" +
      "  font-weight: 800;" +
      "}" +
      ".yd245-na-wheel-list {" +
      "  max-height: 220px;" +
      "  overflow-y: auto;" +
      "  padding: 10px 14px 16px;" +
      "  display: flex;" +
      "  flex-direction: column;" +
      "  gap: 6px;" +
      "  -webkit-overflow-scrolling: touch;" +
      "}" +
      ".yd245-na-wheel-item {" +
      "  width: 100%;" +
      "  border: none;" +
      "  background: transparent;" +
      "  padding: 11px 12px;" +
      "  border-radius: 10px;" +
      "  display: flex;" +
      "  align-items: center;" +
      "  justify-content: space-between;" +
      "  font-size: 15px;" +
      "  font-weight: 700;" +
      "  color: #111827;" +
      "  cursor: pointer;" +
      "  pointer-events: auto;" +
      "}" +
      ".yd245-na-wheel-item.active {" +
      "  background: #dcfce7;" +
      "  color: #15803d;" +
      "  font-weight: 900;" +
      "}";
  }

  function ensurePickerModal() {
    var modal = document.getElementById("yd245PickerModal");
    if (modal) return modal;

    modal = document.createElement("div");
    modal.id = "yd245PickerModal";
    modal.innerHTML =
      '<div id="yd245PickerSheet">' +
      '  <div class="yd245-na-picker-head">' +
      '    <button id="yd245PickerCancel" type="button" style="background:none;border:none;color:#6b7280;font-weight:700;font-size:14px;padding:4px 8px;cursor:pointer;">ပယ်</button>' +
      '    <span style="color:#111827;">ရက်စွဲကိုရွေးချယ်ပါ။</span>' +
      '    <button id="yd245PickerOk" type="button" style="background:none;border:none;color:#16a34a;font-weight:900;font-size:14px;padding:4px 8px;cursor:pointer;">အတည်ပြု</button>' +
      "  </div>" +
      '  <div id="yd245PickerList" class="yd245-na-wheel-list"></div>' +
      "</div>";
    document.body.appendChild(modal);

    modal.addEventListener("click", function (ev) {
      if (ev.target === modal) {
        window.yd245CloseDatePicker();
      }
    });

    document
      .getElementById("yd245PickerCancel")
      .addEventListener("click", function (ev) {
        ev.stopPropagation();
        window.yd245CloseDatePicker();
      });

    document
      .getElementById("yd245PickerOk")
      .addEventListener("click", function (ev) {
        ev.stopPropagation();
        window.yd245ConfirmDatePicker();
      });

    return modal;
  }

  function syncPickerModal() {
    var modal = ensurePickerModal();
    if (!state.pickerOpen) {
      modal.style.display = "none";
      return;
    }

    modal.style.display = "flex";
    var listEl = document.getElementById("yd245PickerList");
    var pastDates = getPastDatesList(30);
    var selectedObj =
      pastDates.find(function (item) {
        return item.iso === state.tempDateIso;
      }) || pastDates[0];

    listEl.innerHTML = pastDates
      .map(function (item) {
        var active = item.iso === (selectedObj && selectedObj.iso);
        return (
          '<button type="button" data-iso="' +
          item.iso +
          '" class="yd245-na-wheel-item ' +
          (active ? "active" : "") +
          '">' +
          "<span>" +
          item.year +
          "</span>" +
          "<span>" +
          item.month +
          "</span>" +
          "<span>" +
          item.day +
          "</span>" +
          '<span style="font-size:12px;color:#111827;">(' +
          item.dot +
          ")</span>" +
          "</button>"
        );
      })
      .join("");

    var btns = listEl.querySelectorAll(".yd245-na-wheel-item");
    for (var i = 0; i < btns.length; i++) {
      btns[i].addEventListener("click", function (ev) {
        ev.stopPropagation();
        var pickedIso = this.getAttribute("data-iso");
        if (pickedIso) {
          state.tempDateIso = pickedIso;
          syncPickerModal();
        }
      });
    }
  }

  function renderInviteView() {
    var link = getInviteLink();
    var code = getInviteCode();
    var tgUrl =
      "https://t.me/share/url?url=" +
      encodeURIComponent(link) +
      "&text=" +
      encodeURIComponent("yd245lottery ဖိတ်ခေါ်လင့်");

    return (
      '<div class="yd245-na-header">' +
      '  <button type="button" onclick="yd245BackToMainAgent()" style="background:none;border:none;color:#111827;font-size:18px;font-weight:900;cursor:pointer;padding:2px 6px;">&lt;</button>' +
      '  <strong style="font-size:15px;color:#111827;">ဖိတ်ခေါ်လင့်</strong>' +
      '  <button type="button" onclick="yd245CloseAgent()" style="background:none;border:none;color:#16a34a;font-size:18px;font-weight:900;cursor:pointer;">✕</button>' +
      "</div>" +
      '<div class="yd245-na-scroll">' +
      '  <div class="yd245-na-stat-card">' +
      '    <div style="font-size:13.5px;font-weight:900;color:#111827;">ကိုယ်ပိုင် ဖိတ်ခေါ်လင့်</div>' +
      '    <div class="yd245-na-link-box">' +
      link +
      "</div>" +
      '    <div style="font-size:12px;color:#4b5563;font-weight:700;margin-bottom:10px;">ဖိတ်ခေါ်ကုဒ်: <strong style="color:#111827;">' +
      code +
      "</strong></div>" +
      '    <button type="button" class="yd245-na-primary-btn" onclick="yd245CopyInviteLinkNow()">လင့်ခ် ကူးယူမည်</button>' +
      '    <a class="yd245-na-tg-btn" href="' +
      tgUrl +
      '" target="_blank" rel="noopener noreferrer">Telegram တွင် မျှဝေရန်</a>' +
      "  </div>" +
      "</div>"
    );
  }

  function renderBonusView() {
    var filtered = state.bonuses.filter(function (b) {
      return (b.status || "pending") === state.bonusTab;
    });

    var listHtml = filtered.length
      ? filtered
          .map(function (b) {
            var amt = Number(b.amount || 0);
            var title = String(b.title || "ဘောနက်");
            var timeStr = String(b.time || formatNowStamp());
            var status = b.status || "pending";

            var rightAction = "";
            if (status === "pending") {
              rightAction =
                '<button type="button" class="yd245-na-claim-btn" onclick="yd245ClaimBonus(\'' +
                String(b.id) +
                "')\">ယူမယ်</button>";
            } else if (status === "claimed") {
              rightAction =
                '<span class="yd245-na-badge-done">ရရှိခဲ့သည်။</span>';
            } else {
              rightAction =
                '<span class="yd245-na-badge-done">သက်တမ်းကုန်ပြီ။</span>';
            }

            return (
              '<div class="yd245-na-bonus-card">' +
              "  <div>" +
              '    <div style="font-size:15px;font-weight:900;color:#16a34a;">K' +
              amt +
              "</div>" +
              '    <div style="font-size:13px;font-weight:800;color:#111827;margin-top:3px;">' +
              title +
              "</div>" +
              '    <div style="font-size:11px;color:#6b7280;margin-top:3px;">' +
              timeStr +
              "</div>" +
              "  </div>" +
              rightAction +
              "</div>"
            );
          })
          .join("")
      : '<div class="yd245-na-empty">ဒေတာမရှိပါ။</div>';

    return (
      '<div class="yd245-na-header">' +
      '  <button type="button" onclick="yd245BackToMainAgent()" style="background:none;border:none;color:#111827;font-size:18px;font-weight:900;cursor:pointer;padding:2px 6px;">&lt;</button>' +
      '  <strong style="font-size:15px;color:#111827;">အေးဂျင့်ဘောနက်များ</strong>' +
      '  <button type="button" onclick="yd245CloseAgent()" style="background:none;border:none;color:#16a34a;font-size:18px;font-weight:900;cursor:pointer;">✕</button>' +
      "</div>" +
      '<div class="yd245-na-bonus-tabs">' +
      '  <button type="button" class="yd245-na-bonus-tab ' +
      (state.bonusTab === "pending" ? "active" : "") +
      '" onclick="yd245SetBonusTab(\'pending\')">ရယူရန်စောင့်နေ</button>' +
      '  <button type="button" class="yd245-na-bonus-tab ' +
      (state.bonusTab === "claimed" ? "active" : "") +
      '" onclick="yd245SetBonusTab(\'claimed\')">ရရှိခဲ့သည်။</button>' +
      '  <button type="button" class="yd245-na-bonus-tab ' +
      (state.bonusTab === "expired" ? "active" : "") +
      '" onclick="yd245SetBonusTab(\'expired\')">သက်တမ်းကုန်ပြီ။</button>' +
      "</div>" +
      '<div class="yd245-na-scroll">' +
      listHtml +
      "</div>"
    );
  }

  function renderView() {
    ensureStyle();
    var wrap = document.getElementById("yd245NewAgentWrap");
    if (!wrap) {
      wrap = document.createElement("div");
      wrap.id = "yd245NewAgentWrap";
      document.body.appendChild(wrap);
    }

    if (!state.open) {
      wrap.style.display = "none";
      syncPickerModal();
      return;
    }

    wrap.style.display = "flex";

    var toastHtml = state.toastMsg
      ? '<div style="position:fixed;top:15%;left:50%;transform:translateX(-50%);z-index:2147483647;background:rgba(17,24,39,0.94);color:#fff;padding:8px 14px;border-radius:10px;font-size:12.5px;font-weight:800;">' +
        state.toastMsg +
        "</div>"
      : "";

    if (state.view === "bonus") {
      wrap.innerHTML =
        '<div id="yd245NewAgentPanel" onclick="event.stopPropagation()">' +
        renderBonusView() +
        toastHtml +
        "</div>";
      syncPickerModal();
      return;
    }

    if (state.view === "invite") {
      wrap.innerHTML =
        '<div id="yd245NewAgentPanel" onclick="event.stopPropagation()">' +
        renderInviteView() +
        toastHtml +
        "</div>";
      syncPickerModal();
      return;
    }

    var s = calcSummary(state.members, state.selectedDateIso);
    var dateBtnText = getDisplayDateLabel(state.selectedDateIso);

    var membersHtml = state.members.length
      ? state.members
          .map(function (m) {
            return (
              '<div class="yd245-na-member-card">' +
              '  <div class="yd245-na-member-id">ID: ' +
              String(m.id || "-") +
              "</div>" +
              '  <div class="yd245-na-member-line"><span>ငွေသွင်းတာ</span><strong>' +
              Number(m.deposit || 0) +
              "</strong></div>" +
              '  <div class="yd245-na-member-line"><span>လောင်းတာ</span><strong>' +
              Number(m.bet || 0) +
              "</strong></div>" +
              '  <div class="yd245-na-member-line"><span>ကော်မရှင် ပြန်ရတာ</span><strong>' +
              Number(m.commission || 0) +
              "</strong></div>" +
              "</div>"
            );
          })
          .join("")
      : '<div class="yd245-na-empty">လက်အောက်ငယ်သား စာရင်း 0 ရှိပါသည်။</div>';

    wrap.innerHTML =
      '<div id="yd245NewAgentPanel" onclick="event.stopPropagation()">' +
      '  <div class="yd245-na-header">' +
      '    <strong style="font-size:15px;color:#111827;">YD245 အင်ဂျေစီ</strong>' +
      '    <button type="button" onclick="yd245CloseAgent()" style="background:none;border:none;color:#16a34a;font-size:18px;font-weight:900;cursor:pointer;">✕</button>' +
      "  </div>" +
      '  <div class="yd245-na-scroll">' +
      '    <div class="yd245-na-comm-box">' +
      '      <button type="button" class="yd245-na-invite-corner-btn" onclick="yd245OpenInviteLink()">ဖိတ်ခေါ်လင့်<br>ကူးမည်</button>' +
      '      <button type="button" class="yd245-na-bonus-corner-btn" onclick="yd245OpenAgentBonus()">အေးဂျင့်<br>ဘောနက်များ</button>' +
      '      <div class="yd245-na-comm-title">ဒီနေ့ ကော်မရှင်</div>' +
      '      <div class="yd245-na-comm-val">' +
      s.todayCommission +
      "</div>" +
      '      <button type="button" class="yd245-na-date-btn" onclick="yd245OpenDatePicker()">' +
      "        <span>" +
      dateBtnText +
      "</span>" +
      "        <span>⌄</span>" +
      "      </button>" +
      "    </div>" +
      '    <div class="yd245-na-stat-card">' +
      '      <div class="yd245-na-row-center">' +
      '        <div class="yd245-na-num">' +
      s.regCount +
      "</div>" +
      '        <div class="yd245-na-lbl">စရင်းသွင်းသူအရေအတွက်</div>' +
      "      </div>" +
      '      <div class="yd245-na-row-2col">' +
      '        <div><div class="yd245-na-num">' +
      s.depositUsers +
      '</div><div class="yd245-na-lbl">ငွေသွင်းဉီးရေ</div></div>' +
      '        <div><div class="yd245-na-num">' +
      s.depositAmount +
      '</div><div class="yd245-na-lbl">ငွေသွင်းပမာန</div></div>' +
      "      </div>" +
      '      <div class="yd245-na-row-2col">' +
      '        <div><div class="yd245-na-num">' +
      s.betUsers +
      '</div><div class="yd245-na-lbl">လောင်းကစားလုပ်သူ<br>ဉီးရေ</div></div>' +
      '        <div><div class="yd245-na-num">' +
      s.betAmount +
      '</div><div class="yd245-na-lbl">စုစုပေါင်း<br>ပမာန</div></div>' +
      "      </div>" +
      '      <div class="yd245-na-row-2col">' +
      '        <div><div class="yd245-na-num">' +
      s.firstDepositUsers +
      '</div><div class="yd245-na-lbl">ပထမဆုံးငွေ<br>ဖြည့်ဉီးရေ</div></div>' +
      '        <div><div class="yd245-na-num">' +
      s.firstDepositAmount +
      '</div><div class="yd245-na-lbl">စုစုပေါင်း<br>ငွေဖြည့်ပမာန</div></div>' +
      "      </div>" +
      "    </div>" +
      '    <div class="yd245-na-sub-title">လက်အောက်ငယ်သား စာရင်း</div>' +
      '    <div class="yd245-na-member-box">' +
      '      <div class="yd245-na-member-stats">' +
      '        <div><div class="yd245-na-num">' +
      s.todayNewMembers +
      '</div><div class="yd245-na-lbl">ဒီနေ့ မာန်ဘာသစ်ဉီးရေ</div></div>' +
      '        <div><div class="yd245-na-num">' +
      s.totalMembers +
      '</div><div class="yd245-na-lbl">စုစုပေါင်းမာန်ဘာ</div></div>' +
      "      </div>" +
      "    </div>" +
      membersHtml +
      "  </div>" +
      toastHtml +
      "</div>";

    syncPickerModal();
  }

  window.yd245OpenAgent = function () {
    state.open = true;
    state.view = "main";
    state.members = loadMembers();
    state.bonuses = loadBonuses();
    renderView();
  };

  window.yd245CloseAgent = function () {
    state.open = false;
    state.pickerOpen = false;
    renderView();
  };

  window.yd245OpenInviteLink = function () {
    copyLinkText(getInviteLink());
    state.view = "invite";
    renderView();
  };

  window.yd245CopyInviteLinkNow = function () {
    copyLinkText(getInviteLink());
  };

  window.yd245OpenAgentBonus = function () {
    state.view = "bonus";
    state.bonusTab = "pending";
    state.bonuses = loadBonuses();
    renderView();
  };

  window.yd245BackToMainAgent = function () {
    state.view = "main";
    renderView();
  };

  window.yd245SetBonusTab = function (tab) {
    state.bonusTab = tab;
    renderView();
  };

  window.yd245ClaimBonus = function (id) {
    for (var i = 0; i < state.bonuses.length; i++) {
      if (String(state.bonuses[i].id) === String(id)) {
        state.bonuses[i].status = "claimed";
        state.bonuses[i].claimedTime = formatNowStamp();
        break;
      }
    }
    saveBonuses(state.bonuses);
    state.bonusTab = "claimed";
    renderView();
  };

  window.yd245SendBonus = function (opts) {
    if (!opts) return;
    var item = {
      id: "b_" + Date.now() + "_" + Math.floor(Math.random() * 1000),
      title: String(opts.title || "ကော်မရှင်ဆုကြေး"),
      amount: Number(opts.amount || 0),
      toUid: opts.toUid ? String(opts.toUid) : "",
      time: String(opts.time || formatNowStamp()),
      status: opts.status || "pending"
    };
    state.bonuses.unshift(item);
    saveBonuses(state.bonuses);
    if (state.open && state.view === "bonus") {
      renderView();
    }
    return item;
  };

  window.yd245OpenDatePicker = function () {
    var past = getPastDatesList(30);
    var exists = past.some(function (d) {
      return d.iso === state.selectedDateIso;
    });
    state.tempDateIso = exists
      ? state.selectedDateIso
      : past[0]
      ? past[0].iso
      : formatIsoYmd(getTodayDateObj());
    state.pickerOpen = true;
    syncPickerModal();
  };

  window.yd245CloseDatePicker = function () {
    state.pickerOpen = false;
    syncPickerModal();
  };

  window.yd245PickTempDate = function (iso) {
    state.tempDateIso = iso;
    syncPickerModal();
  };

  window.yd245ConfirmDatePicker = function () {
    if (state.tempDateIso) {
      state.selectedDateIso = state.tempDateIso;
    }
    state.pickerOpen = false;
    renderView();
  };

  window.yd245AddSubordinate = function (member) {
    if (!member || !member.id) return;
    var todayIso = formatIsoYmd(getTodayDateObj());
    var idx = state.members.findIndex(function (x) {
      return String(x.id) === String(member.id);
    });
    var item = {
      id: String(member.id),
      deposit: Number(member.deposit || 0),
      bet: Number(member.bet || 0),
      commission: Number(member.commission || 0),
      firstDeposit: Boolean(member.firstDeposit),
      date: String(member.date || todayIso)
    };
    if (idx >= 0) {
      state.members[idx] = item;
    } else {
      state.members.push(item);
    }
    saveMembers(state.members);
    renderView();
  };

  function labelAgentButtons() {
    var els = document.querySelectorAll("button, div, span, a");
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      if (!el || el.children.length > 0) continue;
      if (
        el.closest &&
        (el.closest("#yd245NewAgentWrap") || el.closest("#yd245PickerModal"))
      )
        continue;
      var t = String(el.textContent || "").trim();
      if (t === "ပရိုမိုးရှင်း" || t === "ပရိုမိုးရှင်း:") {
        el.textContent = "အေးဂျင့်";
        el.style.cursor = "pointer";
        el.style.pointerEvents = "auto";
      }
    }
  }

  document.addEventListener(
    "pointerdown",
    function (ev) {
      var target =
        ev.target && ev.target.closest
          ? ev.target.closest("button, div, span, a")
          : ev.target;
      if (!target) return;
      if (
        target.closest &&
        (target.closest("#yd245NewAgentWrap") ||
          target.closest("#yd245PickerModal"))
      )
        return;
      var txt = String(target.textContent || "")
        .replace(/\s+/g, " ")
        .trim();
      if (
        txt === "အေးဂျင့်" ||
        txt === "ပရိုမိုးရှင်း" ||
        txt === "ပရိုမိုးရှင်း:"
      ) {
        ev.preventDefault();
        ev.stopPropagation();
        if (typeof ev.stopImmediatePropagation === "function") {
          ev.stopImmediatePropagation();
        }
        window.yd245OpenAgent();
      }
    },
    true
  );

  setInterval(function () {
    labelAgentButtons();
    var curTodayIso = formatIsoYmd(getTodayDateObj());
    if (curTodayIso !== state.lastKnownTodayIso) {
      var prevTodayIso = state.lastKnownTodayIso;
      state.lastKnownTodayIso = curTodayIso;
      if (state.selectedDateIso === prevTodayIso) {
        state.selectedDateIso = curTodayIso;
      }
      if (state.open) {
        renderView();
      }
    }
  }, 1000);

  if (document.body) {
    labelAgentButtons();
  } else {
    document.addEventListener("DOMContentLoaded", labelAgentButtons);
  }
})();
