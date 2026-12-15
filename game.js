let currentUnit = 54.20;
let selectedTimer = 30;
let globalTimers = { 30: 30, 60: 60, 180: 180, 300: 300 };
let timerIntervals = {};

let currentPeriodNums = {
    30: 2026111522026000,
    60: 2026111522027000,
    180: 2026111522028000,
    300: 2026111522029000
};

let winGoHistoryData = [];
let myBetsHistory = [];
let historyTabType = 'all';
let currentPage = 1;
const itemsPerPage = 13;

let pendingBet = {
    type: '',
    value: '',
    baseAmount: 10,
    multiplier: 1
};

let placedBetsPerPeriod = {};

let bgmSoundActive = true;
let gameSfxActive = true;
let audioCtx = null;

function toggleBgmSound() {
    bgmSoundActive = !bgmSoundActive;
    const btn = document.getElementById("bbBgmToggleBtn");
    if (btn) btn.textContent = bgmSoundActive ? "" : "";
}

function toggleGameSfx() {
    gameSfxActive = !gameSfxActive;
    const btn = document.getElementById("bbSfxToggleBtn");
    if (btn) btn.textContent = gameSfxActive ? "" : "";
}

function playBeepSound(isFinal = false) {
    if (!gameSfxActive) return;

    try {
        if (!audioCtx) {
            audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        }

        if (audioCtx.state === 'suspended') audioCtx.resume();

        const oscillator = audioCtx.createOscillator();
        const gainNode = audioCtx.createGain();

        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(
            isFinal ? 1200 : 880,
            audioCtx.currentTime
        );

        gainNode.gain.setValueAtTime(0.3, audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(
            0.001,
            audioCtx.currentTime + (isFinal ? 0.4 : 0.15)
        );

        oscillator.connect(gainNode);
        gainNode.connect(audioCtx.destination);

        oscillator.start();
        oscillator.stop(audioCtx.currentTime + (isFinal ? 0.4 : 0.15));
    } catch (e) {}
}

function calculateCommission(amount) {
    if (amount >= 10 && amount <= 50) return 1;
    if (amount >= 60 && amount <= 100) return 2;
    if (amount >= 110 && amount <= 500) return 5;
    if (amount >= 510 && amount <= 1000) return 8;
    if (amount >= 1010 && amount <= 3000) return 12;
    if (amount >= 3010 && amount <= 5000) return 27;
    if (amount >= 5010 && amount <= 10000) return 48;
    if (amount >= 10010 && amount <= 15000) return 95;
    if (amount >= 15010 && amount <= 30000) return 150;
    if (amount >= 30010 && amount <= 50000) return 380;
    if (amount >= 50010 && amount <= 100000) return 888;
    if (amount >= 100010 && amount <= 1000000) return 1600;
    return Math.floor(amount * 0.01);
}

const avatarList = [
    "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=100&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=100&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=100&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80",
    "https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?w=100&auto=format&fit=crop&q=80"
];

let selectedAvatarUrl = avatarList[0];

let userTasksProgress = {
    1: { current: 1500, target: 5000, claimed: false, reward: 1200 },
    2: { current: 45000, target: 300000, claimed: false, reward: 4600 },
    3: { current: 120000, target: 500000, claimed: false, reward: 9200 },
    4: { current: 1, target: 5, claimed: false, reward: 2500 },
    5: { current: 2, target: 10, claimed: false, reward: 5000 },
    6: { current: 5000, target: 20000, claimed: false, reward: 3000 },
    7: { current: 1, target: 3, claimed: false, reward: 4000 },
    8: { current: 0, target: 1, claimed: false, reward: 6000 },
    9: { current: 2, target: 5, claimed: false, reward: 3500 }
};

function isLoggedOutManual() {
    try {
        return localStorage.getItem("yd245_auto_login") === "0";
    } catch (e) {
        return false;
    }
}

function hideAuthCompletely() {
    const authScr = document.getElementById("authScreen");
    if (authScr) {
        authScr.style.setProperty("display", "none", "important");
        authScr.style.setProperty("visibility", "hidden", "important");
        authScr.style.setProperty("pointer-events", "none", "important");
        authScr.style.setProperty("opacity", "0", "important");
    }
}

function hideAuthShowLobby() {
    hideAuthCompletely();
    const lobbyScr = document.getElementById("lobbyScreen");
    if (lobbyScr) {
        lobbyScr.style.setProperty("display", "flex", "important");
        lobbyScr.style.setProperty("visibility", "visible", "important");
        lobbyScr.style.setProperty("pointer-events", "auto", "important");
        lobbyScr.style.setProperty("opacity", "1", "important");
    }
}

function showAuthScreenOnly() {
    const lobbyScr = document.getElementById("lobbyScreen");
    const cardScr = document.getElementById("cardGameScreen");
    const wingoScr = document.getElementById("wingoScreen");
    const likeScr = document.getElementById("likeGoScreen");
    const bullScr = document.getElementById("bullBullGameScreen");
    const loadingScr = document.getElementById("bullBullLoadingScreen");
    const exitMod = document.getElementById("exitModal");
    const authScr = document.getElementById("authScreen");

    if (exitMod) exitMod.style.setProperty("display", "none", "important");
    if (lobbyScr) lobbyScr.style.setProperty("display", "none", "important");
    if (cardScr) cardScr.style.setProperty("display", "none", "important");
    if (wingoScr) wingoScr.style.setProperty("display", "none", "important");
    if (likeScr) likeScr.style.setProperty("display", "none", "important");
    if (bullScr) bullScr.style.setProperty("display", "none", "important");
    if (loadingScr) loadingScr.style.setProperty("display", "none", "important");

    if (authScr) {
        authScr.style.setProperty("display", "block", "important");
        authScr.style.setProperty("visibility", "visible", "important");
        authScr.style.setProperty("pointer-events", "auto", "important");
        authScr.style.setProperty("opacity", "1", "important");
    }
}

function enterLobbyDirectly(phone) {
    const cleanPhone = (phone || localStorage.getItem("yd245_phone") || "09000000000").trim();
    try {
        localStorage.setItem("yd245_phone", cleanPhone);
        localStorage.setItem("yd245_auto_login", "1");
    } catch (e) {}

    loadUserData(cleanPhone);
    hideAuthShowLobby();

    if (typeof updateUnitsDisplay === "function") updateUnitsDisplay();
    if (typeof updateLikeGoBalance === "function") updateLikeGoBalance();
}

function tryAutoEnterSavedSession() {
    if (isLoggedOutManual()) {
        showAuthScreenOnly();
        return false;
    }

    let savedPhone = "";
    try {
        savedPhone = (localStorage.getItem("yd245_phone") || "").trim();
    } catch (e) {}

    if (!savedPhone) {
        savedPhone = "09000000000";
    }
    enterLobbyDirectly(savedPhone);
    return true;
}

window.onload = function() {
    tryAutoEnterSavedSession();
    startAllAutoTimers();
    checkTaskRedDot();
};

function loadUserData(phone) {
    const savedName = localStorage.getItem("yd245_name_" + phone);
    const savedAvatar = localStorage.getItem("yd245_avatar_" + phone);
    const savedId = localStorage.getItem("yd245_id_" + phone);
    const savedUnit = parseFloat(localStorage.getItem("yd245_unit_" + phone));

    if (!isNaN(savedUnit)) {
        currentUnit = savedUnit;
    } else if (typeof currentUnit !== "number" || isNaN(currentUnit)) {
        currentUnit = 2999.00;
    }
    updateUnitsDisplay();

    const nameStr = (savedName || "Rrrrsdfxx") + " ";

    const dId = document.getElementById("displayId");
    const dName = document.getElementById("displayName");
    const mId = document.getElementById("meModalId");
    const mName = document.getElementById("meModalName");

    if (dId) dId.textContent = "ID: " + (savedId || "17651668");
    if (dName) dName.textContent = nameStr;
    if (mId) mId.textContent = "UID: " + (savedId || "17651668");
    if (mName) mName.textContent = nameStr;

    if (savedAvatar) {
        selectedAvatarUrl = savedAvatar;
        const dAv = document.getElementById("displayAvatar");
        const mAv = document.getElementById("meModalAvatar");
        if (dAv) dAv.src = savedAvatar;
        if (mAv) mAv.src = savedAvatar;
    }
}

function updateUnitsDisplay() {
    const formattedUnit = "K" + currentUnit.toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });

    const userUnit = document.getElementById("userUnit");
    if (userUnit) userUnit.textContent = formattedUnit;

    const meUnit = document.getElementById("meModalUnit");
    if (meUnit) meUnit.textContent = formattedUnit;

    const wBal = document.getElementById("wingoBalance");
    if (wBal) wBal.textContent = formattedUnit;

    const bBal = document.getElementById("bbUserUnit");
    if (bBal) {
        bBal.textContent = currentUnit.toLocaleString('en-US', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        });
    }
}

function saveUserData() {
    const phone = localStorage.getItem("yd245_phone");
    if (!phone) return;

    localStorage.setItem("yd245_unit_" + phone, currentUnit.toFixed(2));
    updateUnitsDisplay();
}

function showLoginTab() {
    document.getElementById("loginForm").style.display = "block";
    document.getElementById("registerForm").style.display = "none";
    document.getElementById("loginTabBtn").classList.add("active");
    document.getElementById("regTabBtn").classList.remove("active");
}

function showRegisterTab() {
    document.getElementById("loginForm").style.display = "none";
    document.getElementById("registerForm").style.display = "block";
    document.getElementById("regTabBtn").classList.add("active");
    document.getElementById("loginTabBtn").classList.remove("active");
}

function handleRegister(event) {
    if (event) event.preventDefault();

    const phone = document.getElementById("regPhone").value.trim();
    const pass = document.getElementById("regPass").value.trim();
    const confirmPass = document.getElementById("regConfirmPass").value.trim();
    const errorMsg = document.getElementById("regErrorMsg");

    if (!phone.startsWith("09")) {
        if (errorMsg) errorMsg.textContent = "ဖုန်းနံပါတ် 09 ဖြင့်စရပါမည်";
        return;
    }

    if (pass !== confirmPass) {
        if (errorMsg) errorMsg.textContent = "စကားဝှက်နှစ်ခု တူညီရပါမည်";
        return;
    }

    let uniqueId = "17" + phone.slice(-4) + Math.floor(10 + Math.random() * 90);

    localStorage.setItem("yd245_reg_pass_" + phone, pass);
    localStorage.setItem("yd245_phone", phone);
    localStorage.setItem("yd245_auto_login", "1");
    localStorage.setItem("yd245_id_" + phone, uniqueId);
    localStorage.setItem("yd245_name_" + phone, "Rrrrsdfxx");
    localStorage.setItem("yd245_unit_" + phone, "2999.00");

    enterLobbyDirectly(phone);
}

function handleLogin(event) {
    if (event) event.preventDefault();

    const phone = document.getElementById("loginPhone").value.trim();
    const pass = document.getElementById("loginPass").value.trim();
    const errorMsg = document.getElementById("loginErrorMsg");

    const savedPass = localStorage.getItem("yd245_reg_pass_" + phone);

    if (!savedPass || savedPass !== pass) {
        if (errorMsg) errorMsg.textContent = "ဖုန်းနံပါတ် သို့မဟုတ် စကားဝှက် မှားယွင်းနေပါသည်";
        return;
    }

    localStorage.setItem("yd245_phone", phone);
    localStorage.setItem("yd245_auto_login", "1");

    enterLobbyDirectly(phone);
}

function openTopupModal() {
    document.getElementById("topupModal").style.display = "flex";
}

function closeTopupModal() {
    document.getElementById("topupModal").style.display = "none";
}

function openWithdrawModal() {
    document.getElementById("withdrawModal").style.display = "flex";
}

function closeWithdrawModal() {
    document.getElementById("withdrawModal").style.display = "none";
}

function goToTelegram() {
    window.open("https://t.me/Ye0006", "_blank");
    closeTopupModal();
    closeWithdrawModal();
}

function openMeModal() {
    document.getElementById("meModal").style.display = "flex";
}

function closeMeModal() {
    document.getElementById("meModal").style.display = "none";
}

function openPromoModal() {
    document.getElementById("promoModal").style.display = "flex";
}

function closePromoModal() {
    document.getElementById("promoModal").style.display = "none";
}

function openProfileModal() {
    renderAvatarPicker();
    document.getElementById("profileModal").style.display = "flex";
}

function closeProfileModal() {
    document.getElementById("profileModal").style.display = "none";
}

function openChangePasswordModal() {
    document.getElementById("currentPassInput").value = "";
    document.getElementById("newPassInput").value = "";
    document.getElementById("confirmNewPassInput").value = "";
    document.getElementById("changePasswordModal").style.display = "flex";
}

function closeChangePasswordModal() {
    document.getElementById("changePasswordModal").style.display = "none";
}

function submitChangePassword() {
    const curPass = document.getElementById("currentPassInput").value.trim();
    const newPass = document.getElementById("newPassInput").value.trim();
    const confPass = document.getElementById("confirmNewPassInput").value.trim();
    const phone = localStorage.getItem("yd245_phone");

    if (!curPass || !newPass || !confPass) {
        alert("အချက်အလက်များကို အပြည့်အစုံ ဖြည့်စွက်ပါ။");
        return;
    }

    const savedPass = localStorage.getItem("yd245_reg_pass_" + phone);

    if (curPass !== savedPass) {
        alert("လက်ရှိစကားဝှက် မှားယွင်းနေပါသည်။");
        return;
    }

    if (newPass !== confPass) {
        alert("စကားဝှက်အသစ်နှစ်ခု တူညီမှု မရှိပါ။");
        return;
    }

    localStorage.setItem("yd245_reg_pass_" + phone, newPass);
    alert("စကားဝှက် အောင်မြင်စွာ ပြောင်းလဲပြီးပါပြီ!");
    closeChangePasswordModal();
}

function renderAvatarPicker() {
    const grid = document.getElementById("avatarGridPicker");
    if (!grid) return;

    let html = "";

    avatarList.forEach((url) => {
        let isSel = (url === selectedAvatarUrl) ? "selected" : "";
        html += `<img src="${url}" class="avatar-option-item ${isSel}" onclick="selectAvatarOption('${url}')" alt="avatar">`;
    });

    grid.innerHTML = html;
}

function selectAvatarOption(url) {
    selectedAvatarUrl = url;
    renderAvatarPicker();
}

function saveProfile() {
    const phone = localStorage.getItem("yd245_phone");
    const newName = document.getElementById("newNameInput").value.trim();

    if (phone) {
        if (newName) {
            localStorage.setItem("yd245_name_" + phone, newName);
            document.getElementById("displayName").textContent = newName + " ";
            document.getElementById("meModalName").textContent = newName + " ";
        }

        localStorage.setItem("yd245_avatar_" + phone, selectedAvatarUrl);

        document.getElementById("displayAvatar").src = selectedAvatarUrl;
        document.getElementById("meModalAvatar").src = selectedAvatarUrl;

        const bbAv = document.getElementById("bbUserAvatar");
        if (bbAv) bbAv.src = selectedAvatarUrl;
    }

    closeProfileModal();
}

function openDailyTasksModal() {
    renderTasksList();
    document.getElementById("dailyTasksModal").style.display = "flex";
}

function closeDailyTasksModal() {
    document.getElementById("dailyTasksModal").style.display = "none";
}

function renderTasksList() {
    const container = document.getElementById("tasksListContainer");
    if (!container) return;

    const taskTitles = [
        "1. ငွေသွင်း ဆုလဒ်",
        "2. လှုပ်ရှားမှု ဆုလဒ်",
        "3. ၃ရက်ငွေသွင်းပမာဏ",
        "4. WinGo ကစားခြင်း",
        "5. မှတ်တမ်းရယူရန်",
        "6. VIP အဆင့်မြှင့်တင်မှု",
        "7. မိတ်ဆွေဖိတ်ခေါ်မှု",
        "8. ဘောနပ်စ်ကုဒ်",
        "9. ကံစမ်းမဲ လှည့်ပတ်ခြင်း"
    ];

    let html = "";

    for (let id in userTasksProgress) {
        let t = userTasksProgress[id];
        let percent = Math.min(100, Math.floor((t.current / t.target) * 100));
        let canClaim = (t.current >= t.target && !t.claimed);
        let btnText = t.claimed ? "ယူပြီးပါပြီ" : (canClaim ? "ရယူရန်" : "ပြီးမြောက်ရန်");
        let btnClass = t.claimed ? "task-claim-btn claimed" : "task-claim-btn";

        html += `
            <div class="task-item-card">
                <div class="task-title-row">
                    <span>${taskTitles[id - 1]}</span>
                    <span style="font-size:10px;color:${t.claimed ? '#22c55e' : '#f59e0b'};">
                        ${t.claimed ? 'ပြီးဆုံးပါပြီ' : 'မပြီးသေးပါ'}
                    </span>
                </div>

                <p style="font-size:11px;color:#cbd5e1;margin-bottom:6px;">
                    ပန်းတိုင်: ${t.current} / ${t.target}
                </p>

                <div class="task-progress-track">
                    <div class="task-progress-fill" style="width:${percent}%;"></div>
                </div>

                <div class="task-sub-row">
                    <span>တိုးတက်မှု: ${percent}%</span>
                    <button class="${btnClass}" ${t.claimed ? 'disabled' : ''}
                        onclick="claimTaskReward(${id})">${btnText}</button>
                </div>
            </div>
        `;
    }

    container.innerHTML = html;
}

function claimTaskReward(taskId) {
    let t = userTasksProgress[taskId];

    if (t.current >= t.target && !t.claimed) {
        t.claimed = true;
        currentUnit += t.reward;

        saveUserData();
        renderTasksList();
        checkTaskRedDot();

        alert(`ဆုကြေး ယူနစ် ${t.reward} အောင်မြင်စွာ ရရှိသွားပါပြီ!`);
    } else {
        alert("တာဝန် မပြီးမြောက်သေးပါ သို့မဟုတ် ယူပြီးသား ဖြစ်ပါသည်။");
    }
}

function checkTaskRedDot() {
    let hasAvailable = false;

    for (let id in userTasksProgress) {
        let t = userTasksProgress[id];

        if (t.current >= t.target && !t.claimed) {
            hasAvailable = true;
            break;
        }
    }

    const dot = document.getElementById("taskRedDot");
    if (dot) dot.style.display = hasAvailable ? "block" : "none";
}

function performLogoutToAuth() {
    try {
        localStorage.removeItem("yd245_phone");
        localStorage.removeItem("activePlayerId");
        localStorage.setItem("yd245_auto_login", "0");
    } catch (e) {}

    closeExitModal();
    showAuthScreenOnly();
    if (typeof showLoginTab === "function") {
        try { showLoginTab(); } catch (e) {}
    }
}

function openExitModal() {
    const ex = document.getElementById("exitModal");
    if (ex) {
        ex.style.display = "flex";
    } else {
        performLogoutToAuth();
    }
}

function closeExitModal() {
    const ex = document.getElementById("exitModal");
    if (ex) ex.style.display = "none";
}

function confirmExit() {
    performLogoutToAuth();
}

/* CARD GAMES LOBBY */

function openCardGameLobby() {
    hideAuthCompletely();
    const lobby = document.getElementById("lobbyScreen");
    const cardScreen = document.getElementById("cardGameScreen");

    if (!cardScreen) {
        console.warn("cardGameScreen element ကို HTML ထဲမှာ ရှာမတွေ့ပါ။");
        alert("Card Game screen (#cardGameScreen) မရှိသေးပါ။");
        return;
    }

    if (lobby) lobby.style.setProperty("display", "none", "important");
    cardScreen.style.setProperty("display", "flex", "important");
    cardScreen.style.setProperty("visibility", "visible", "important");

    if (typeof updateUnitsDisplay === "function") {
        updateUnitsDisplay();
    }
    if (typeof pinMaintOnTwoCards === "function") {
        setTimeout(pinMaintOnTwoCards, 150);
    }
}

function closeCardGameScreen() {
    const cardScreen = document.getElementById("cardGameScreen");
    if (cardScreen) cardScreen.style.setProperty("display", "none", "important");
    hideAuthShowLobby();
}

/* BULL-BULL LOADING SCREEN & LANDSCAPE */

function startBullBullLoading() {
    hideAuthCompletely();
    document.getElementById("cardGameScreen").style.setProperty("display", "none", "important");

    const loadingScreen = document.getElementById("bullBullLoadingScreen");
    loadingScreen.style.display = "flex";

    try {
        if (screen.orientation && screen.orientation.lock) {
            screen.orientation.lock('landscape').catch(() => {});
        }
    } catch (e) {}

    let progress = 0;

    const fillBar = document.getElementById("bullProgressBarFill");
    const percentText = document.getElementById("bullProgressPercent");

    let loadingInterval = setInterval(() => {
        progress += 2;

        if (progress > 100) progress = 100;

        fillBar.style.width = progress + "%";
        percentText.textContent = progress + "%";

        if (progress >= 100) {
            clearInterval(loadingInterval);

            loadingScreen.style.display = "none";
            document.getElementById("bullBullGameScreen").style.display = "flex";

            updateUnitsDisplay();
        }
    }, 30);
}

function exitBullBullGame() {
    document.getElementById("bullBullGameScreen").style.display = "none";
    document.getElementById("cardGameScreen").style.setProperty("display", "flex", "important");

    try {
        if (screen.orientation && screen.orientation.unlock) {
            screen.orientation.unlock();
        }
    } catch (e) {}
}

function enterBullBullRoom(roomName, admittanceAmt, anteAmt) {
    if (currentUnit < admittanceAmt) {
        document.getElementById("insufficientTextMsg").textContent =
            `လက်ကျန်ငွေ မလုံလောက်ပါ (${roomName} အခန်းအတွက် အနည်းဆုံး ${admittanceAmt} လိုအပ်သည်)`;

        document.getElementById("insufficientModal").style.display = "flex";
    } else {
        alert(`${roomName} အခန်းသို့ အောင်မြင်စွာ ဝင်ရောက်ပါပြီ။ (အာမခံငွေ: ${admittanceAmt}၊ အန်တီ: ${anteAmt})`);
    }
}

function closeInsufficientModal() {
    document.getElementById("insufficientModal").style.display = "none";
}

/* =====================================================
WIN GO GAME LOGIC
===================================================== */

function startAllAutoTimers() {
    [30, 60, 180, 300].forEach(duration => {
        if (timerIntervals[duration]) return;

        timerIntervals[duration] = setInterval(() => {
            globalTimers[duration]--;

            if (globalTimers[duration] <= 0) {
                globalTimers[duration] = duration;
                triggerDrawResult(duration);
            }

            if (selectedTimer === duration) {
                updateTimerUI(duration);
            }
        }, 1000);
    });
}

function openWingoGame() {
    hideAuthCompletely();
    document.getElementById("lobbyScreen").style.setProperty("display", "none", "important");
    document.getElementById("wingoScreen").style.display = "flex";

    updateUnitsDisplay();
    updateTimerUI(selectedTimer);
    renderWinGoHistory();
}

function closeWingoGame() {
    document.getElementById("wingoScreen").style.display = "none";
    hideAuthShowLobby();

    updateUnitsDisplay();
}

function switchWingoTab(seconds, btnEl) {
    selectedTimer = seconds;

    document.querySelectorAll('.wingo-mode-item').forEach(el => {
        el.classList.remove('active');
    });

    if (btnEl) btnEl.classList.add('active');

    updateTimerUI(seconds);
    renderWinGoHistory();
}

function updateTimerUI(duration) {
    let left = globalTimers[duration];

    const min = Math.floor(left / 60);
    const sec = left % 60;

    const secStr = sec < 10 ? "0" + sec : sec;
    const minStr = min < 10 ? "0" + min : min;

    const countdown = document.getElementById("wingoCountdown");
    const periodDisplay = document.getElementById("wingoPeriodNumDisplay");

    if (countdown) {
        countdown.textContent = `${minStr} : ${secStr}`;
    }

    if (periodDisplay) {
        periodDisplay.textContent =
            `ပွဲစဉ်အမှတ်- ${currentPeriodNums[duration]}`;
    }

    updateRecentBallsPreview();

    const overlay = document.getElementById("fiveSecLockOverlay");
    const isWinGoActive =
        document.getElementById("wingoScreen")?.style.display === "flex";

    if (left <= 5 && left >= 1) {
        if (overlay) overlay.style.display = "flex";

        const leftDigit = document.getElementById("lockDigitLeft");
        const rightDigit = document.getElementById("lockDigitRight");

        if (leftDigit) leftDigit.textContent = "0";
        if (rightDigit) rightDigit.textContent = left.toString();

        closeBetPanel();

        if (isWinGoActive) playBeepSound(left === 1);
    } else {
        if (overlay) overlay.style.display = "none";
    }

    if (
        left === duration &&
        pendingBet.active &&
        pendingBet.duration === duration
    ) {
        resolveBet(duration);
    }
}

function triggerDrawResult(duration) {
    const randomNum = Math.floor(Math.random() * 10);
    const isBig = randomNum >= 5;
    const sizeStr = isBig ? "အကြီး" : "သေး";

    let colorName = "အစိမ်းရောင်";
    let colorDot = "";

    if (randomNum === 0) {
        colorName = "အနီရောင်/ခရမ်းရောင်";

        colorDot = `
            <span style="display:inline-block;width:13px;height:13px;border-radius:50%;background:#ef4444;margin:0 2px;"></span>
            <span style="display:inline-block;width:13px;height:13px;border-radius:50%;background:#a855f7;margin:0 2px;"></span>
        `;
    } else if (randomNum === 5) {
        colorName = "အစိမ်းရောင်/ခရမ်းရောင်";

        colorDot = `
            <span style="display:inline-block;width:13px;height:13px;border-radius:50%;background:#22c55e;margin:0 2px;"></span>
            <span style="display:inline-block;width:13px;height:13px;border-radius:50%;background:#a855f7;margin:0 2px;"></span>
        `;
    } else if (randomNum % 2 === 0) {
        colorName = "အနီရောင်";

        colorDot = `
            <span style="display:inline-block;width:13px;height:13px;border-radius:50%;background:#ef4444;margin:0 2px;"></span>
        `;
    } else {
        colorName = "အစိမ်းရောင်";

        colorDot = `
            <span style="display:inline-block;width:13px;height:13px;border-radius:50%;background:#22c55e;margin:0 2px;"></span>
        `;
    }

    let drawnPeriod = currentPeriodNums[duration];

    winGoHistoryData.unshift({
        period: drawnPeriod,
        number: randomNum,
        size: sizeStr,
        color: colorDot,
        colorText: colorName,
        duration: duration
    });

    if (winGoHistoryData.length > 300) {
        winGoHistoryData.pop();
    }

    currentPeriodNums[duration]++;

    if (selectedTimer === duration) {
        renderWinGoHistory();
        updateRecentBallsPreview();
    }
}

function openBetPanel(type, value) {
    if (globalTimers[selectedTimer] <= 5) return;

    let activePeriod = currentPeriodNums[selectedTimer];
    let key = `${selectedTimer}_${activePeriod}`;

    if (placedBetsPerPeriod[key]) {
        alert("ပွဲစဉ်တစ်ခုထဲတွင် လောင်းကြေး နှစ်ခါ ထိုးမရပါ");
        return;
    }

    pendingBet.type = type;
    pendingBet.value = value;
    pendingBet.baseAmount = 10;
    pendingBet.multiplier = 1;
    pendingBet.duration = selectedTimer;
    pendingBet.targetPeriod = activePeriod;

    let labelMode = selectedTimer === 30 ? "30s" :
        (selectedTimer === 60 ? "1Min" :
        (selectedTimer === 180 ? "3Min" : "5Min"));

    document.getElementById("betPanelGameTitle").textContent =
        `Win Go ${labelMode}`;

    document.getElementById("betPanelSelectionBadge").textContent =
        `ရွေးချယ်ပါ။ ${value}`;

    document.getElementById("betMultiplierInput").value = 1;

    document.querySelectorAll('.bp-amt-btn').forEach(b => {
        b.classList.remove('active');
    });

    const firstAmountBtn = document.querySelector('.bp-amt-btn');
    if (firstAmountBtn) firstAmountBtn.classList.add('active');

    document.querySelectorAll('.bp-mult-btn').forEach(b => {
        b.classList.remove('active');
    });

    const firstMultBtn = document.querySelector('.bp-mult-btn');
    if (firstMultBtn) firstMultBtn.classList.add('active');

    updateTotalBetPreview();

    document.getElementById("betModal").style.display = "flex";
}

function closeBetPanel() {
    const modal = document.getElementById("betModal");
    if (modal) modal.style.display = "none";
}

function setBaseAmount(amt, btnEl) {
    pendingBet.baseAmount = amt;

    document.querySelectorAll('.bp-amt-btn').forEach(b => {
        b.classList.remove('active');
    });

    if (btnEl) btnEl.classList.add('active');

    updateTotalBetPreview();
}

function adjustMultiplier(change) {
    pendingBet.multiplier += change;

    if (pendingBet.multiplier < 1) {
        pendingBet.multiplier = 1;
    }

    document.getElementById("betMultiplierInput").value =
        pendingBet.multiplier;

    updateTotalBetPreview();
}

function manualMultiplierChange(val) {
    let parsed = parseInt(val);

    if (isNaN(parsed) || parsed < 1) {
        parsed = 1;
    }

    pendingBet.multiplier = parsed;
    document.getElementById("betMultiplierInput").value = parsed;

    updateTotalBetPreview();
}

function selectMultMultiplier(val, btnEl) {
    pendingBet.multiplier = val;

    document.getElementById("betMultiplierInput").value = val;

    document.querySelectorAll('.bp-mult-btn').forEach(b => {
        b.classList.remove('active');
    });

    if (btnEl) btnEl.classList.add('active');

    updateTotalBetPreview();
}

function updateTotalBetPreview() {
    let total = pendingBet.baseAmount * pendingBet.multiplier;
    let prev = document.getElementById("totalBetPreview");

    if (prev) {
        prev.textContent = `K${total.toFixed(2)}`;
    }
}

function confirmPlaceBet() {
    if (globalTimers[selectedTimer] <= 5) {
        closeBetPanel();
        return;
    }

    let totalBet = pendingBet.baseAmount * pendingBet.multiplier;

    if (totalBet < 10) {
        alert("အနည်းဆုံး 10 ကျပ်မှ စတင်ထိုးနိုင်ပါသည်။");
        return;
    }

    if (currentUnit < totalBet) {
        alert("ယူနစ် လက်ကျန် မလုံလောက်ပါ။ ကျေးဇူးပြု၍ ငွေသွင်းပါ။");
        return;
    }

    currentUnit -= totalBet;
    saveUserData();

    closeBetPanel();

    let key = `${pendingBet.duration}_${pendingBet.targetPeriod}`;
    placedBetsPerPeriod[key] = true;

    pendingBet.active = true;
    pendingBet.totalBet = totalBet;

    if (userTasksProgress[4]) {
        userTasksProgress[4].current = Math.min(
            userTasksProgress[4].target,
            userTasksProgress[4].current + 1
        );

        checkTaskRedDot();
    }

    alert(
        `လောင်းကြေးတင်ခြင်း အောင်မြင်ပါသည်။ ပွဲစဉ် ${pendingBet.targetPeriod} တွင် ရလဒ်စောင့်ဆိုင်းနေပါသည်။`
    );
}

function resolveBet(duration) {
    if (!pendingBet.active || pendingBet.duration !== duration) return;

    let targetResult = winGoHistoryData.find(d =>
        d.duration === duration &&
        d.period === pendingBet.targetPeriod
    );

    if (!targetResult) return;

    let won = false;

    if (
        pendingBet.type === 'Number' &&
        parseInt(pendingBet.value) === targetResult.number
    ) {
        won = true;
    }

    if (
        pendingBet.type === 'Size' &&
        pendingBet.value === targetResult.size
    ) {
        won = true;
    }

    if (
        pendingBet.type === 'Color' &&
        targetResult.colorText.includes(pendingBet.value)
    ) {
        won = true;
    }

    let commission = calculateCommission(pendingBet.totalBet);
    let netBet = Math.max(0, pendingBet.totalBet - commission);

    let multiplierReturn = (pendingBet.type === 'Number') ? 9 : 2;
    let finalReturn = won ? (netBet * multiplierReturn) : 0;

    if (won) {
        currentUnit += finalReturn;
        saveUserData();
    }

    myBetsHistory.unshift({
        period: targetResult.period,
        number: targetResult.number,
        size: targetResult.size,
        amount: pendingBet.totalBet,
        won: won,
        returnAmount: finalReturn,
        date: new Date().toLocaleTimeString()
    });

    if (userTasksProgress[5]) {
        userTasksProgress[5].current = Math.min(
            userTasksProgress[5].target,
            userTasksProgress[5].current + 1
        );

        checkTaskRedDot();
    }

    showResultModal(won, finalReturn, targetResult);

    pendingBet.active = false;
}

/* RESULT POPUP + AUTO CLOSE */

let resultModalTimer = null;

function scheduleResultModalAutoClose() {
    if (resultModalTimer !== null) {
        clearTimeout(resultModalTimer);
        resultModalTimer = null;
    }

    const checkbox = document.getElementById("autoCloseChk");
    const modal = document.getElementById("resultModal");

    if (!checkbox || !modal) return;

    if (checkbox.checked && modal.style.display === "flex") {
        resultModalTimer = setTimeout(() => {
            closeResultModal();
        }, 3000);
    }
}

function toggleResultAutoClose() {
    scheduleResultModalAutoClose();
}

function showResultModal(won, finalReturn, resultObj) {
    const modal = document.getElementById("resultModal");
    const box = document.getElementById("resultTicketBox");
    const title = document.getElementById("ticketStatusTitle");
    const amountBox = document.getElementById("ticketAmountResult");
    const periodText = document.getElementById("tTicketPeriod");
    const checkbox = document.getElementById("autoCloseChk");

    if (!modal || !box || !title || !amountBox || !periodText) return;

    document.getElementById("tTicketBadgeSelection").textContent =
        resultObj.colorText;

    document.getElementById("tTicketNumSelection").textContent =
        resultObj.number;

    document.getElementById("tTicketSizeSelection").textContent =
        resultObj.size;

    periodText.innerHTML =
        `ပွဲအမှတ်စဉ် Win Go<br>${resultObj.period}`;

    if (won) {
        box.classList.remove("lose-theme");
        title.textContent = "ဂုဏ်ယူပါတယ်";
        amountBox.textContent = `K${finalReturn.toFixed(2)}`;
    } else {
        box.classList.add("lose-theme");
        title.textContent = "ကံမကောင်းပါ";
        amountBox.textContent = "မနိုင်ပါ";
    }

    if (checkbox) {
        checkbox.checked = false;
    }

    modal.style.display = "flex";

    scheduleResultModalAutoClose();
}

function checkCloseModal(event) {
    if (event.target.id === "resultModal") {
        closeResultModal();
    }
}

function closeResultModal() {
    if (resultModalTimer !== null) {
        clearTimeout(resultModalTimer);
        resultModalTimer = null;
    }

    const modal = document.getElementById("resultModal");
    if (modal) modal.style.display = "none";
}

function updateRecentBallsPreview() {
    const previewContainer = document.getElementById("recentBallsPreview");

    if (!previewContainer) return;

    let html = "";

    const filtered = winGoHistoryData.filter(d =>
        d.duration === selectedTimer
    );

    filtered.slice(0, 5).forEach(item => {
        let bgClass =
            (item.number === 0 || item.number === 5 || item.number % 2 === 0)
                ? "red"
                : "green";

        html += `<div class="mini-prev-ball ${bgClass}">${item.number}</div>`;
    });

    previewContainer.innerHTML = html;
}

function switchHistoryTab(type) {
    historyTabType = type;
    currentPage = 1;

    document.getElementById("tabAll").classList.toggle("active", type === 'all');
    document.getElementById("tabMy").classList.toggle("active", type === 'my');

    renderWinGoHistory();
}

function formatHistoryAmount(value) {
    return Number(Number(value).toFixed(2)).toString();
}

function renderWinGoHistory() {
    const listEl = document.getElementById("wingoHistoryList");

    if (!listEl) return;

    const pageIndicator = document.getElementById("pageIndicator");

    if (historyTabType === 'all') {
        const filtered = winGoHistoryData.filter(d =>
            d.duration === selectedTimer
        );

        if (filtered.length === 0) {
            listEl.innerHTML =
                `<div class="empty-history">ပွဲစဉ်မှတ်တမ်းများ မရှိသေးပါ။</div>`;

            if (pageIndicator) pageIndicator.textContent = "1/1";
            return;
        }

        let totalPages = Math.ceil(filtered.length / itemsPerPage) || 1;

        if (currentPage > totalPages) currentPage = totalPages;
        if (currentPage < 1) currentPage = 1;

        if (pageIndicator) {
            pageIndicator.textContent = `${currentPage}/${totalPages}`;
        }

        let startIdx = (currentPage - 1) * itemsPerPage;
        let html = "";

        filtered.slice(startIdx, startIdx + itemsPerPage).forEach(item => {
            let numColorColor = (item.number === 0 || item.number === 5)
                ? "#c084fc"
                : (item.number % 2 === 0 ? "#fb7185" : "#4ade80");

            html += `
                <div class="h-row">
                    <span>${item.period}</span>

                    <strong style="color:${numColorColor};font-size:16px;font-weight:900;">
                        ${item.number}
                    </strong>

                    <span style="font-weight:bold;color:${item.size === 'အကြီး' ? '#f59e0b' : '#3b82f6'};">
                        ${item.size}
                    </span>

                    <span style="font-size:16px;display:flex;align-items:center;justify-content:center;">
                        ${item.color}
                    </span>
                </div>
            `;
        });

        listEl.innerHTML = html;

    } else {
        if (myBetsHistory.length === 0) {
            listEl.innerHTML =
                `<div class="empty-history">သင်၏ လောင်းကြေးမှတ်တမ်းများ မရှိသေးပါ။</div>`;

            if (pageIndicator) pageIndicator.textContent = "1/1";
            return;
        }

        let totalPages = Math.ceil(myBetsHistory.length / itemsPerPage) || 1;

        if (currentPage > totalPages) currentPage = totalPages;
        if (currentPage < 1) currentPage = 1;

        if (pageIndicator) {
            pageIndicator.textContent = `${currentPage}/${totalPages}`;
        }

        let startIdx = (currentPage - 1) * itemsPerPage;
        let html = "";

        html += `
            <div class="h-row" style="font-weight:bold;color:#fbbf24;font-size:11px;">
                <span>ပွဲစဉ်အမှတ်</span>
                <span>နံပါတ်</span>
                <span>ကြီး/သေး</span>
                <span>အမြတ်/အရှုံး</span>
            </div>
        `;

        myBetsHistory.slice(startIdx, startIdx + itemsPerPage).forEach(item => {
            let statusColor = item.won ? "#22c55e" : "#ef4444";

            let statusText = item.won
                ? `+k${formatHistoryAmount(item.returnAmount)}`
                : `-k${formatHistoryAmount(item.amount)}`;

            html += `
                <div class="h-row">
                    <span style="font-size:10px;">
                        ${item.period}
                    </span>

                    <strong style="font-size:15px;">
                        ${item.number ?? "-"}
                    </strong>

                    <strong style="color:${item.size === 'အကြီး' ? '#f59e0b' : '#3b82f6'};">
                        ${item.size ?? "-"}
                    </strong>

                    <strong style="color:${statusColor};font-size:12px;">
                        ${statusText}
                    </strong>
                </div>
            `;
        });

        listEl.innerHTML = html;
    }
}

function changePage(direction) {
    let totalItems = historyTabType === 'all'
        ? winGoHistoryData.filter(d => d.duration === selectedTimer).length
        : myBetsHistory.length;

    let totalPages = Math.ceil(totalItems / itemsPerPage) || 1;

    currentPage += direction;

    if (currentPage > totalPages) currentPage = totalPages;
    if (currentPage < 1) currentPage = 1;

    renderWinGoHistory();
}

/* =====================================================
YD245 LIKE GO SYSTEM
===================================================== */

let likeGoSelectedTimer = 30;

let likeGoTimers = {
    30: 30,
    60: 60,
    180: 180,
    300: 300
};

let likeGoPeriodNums = {
    30: 2026112100010000,
    60: 2026112100020000,
    180: 2026112100030000,
    300: 2026112100040000
};

let likeGoIntervals = {};
let likeGoHistoryData = [];
let likeGoMyBetsHistory = [];
let likeGoPendingBet = null;
let likeGoPlacedPeriods = {};
let likeGoHistoryTab = "all";
let likeGoCurrentPage = 1;
let likeGoScreenCreated = false;
let likeGoSelected = null;

const likeGoPageSize = 13;

function createLikeGoScreen() {
    if (likeGoScreenCreated) return;

    const style = document.createElement("style");
    style.id = "likeGoStyle";

    style.textContent = `
        #likeGoScreen {
            position:fixed;
            inset:0;
            z-index:900;
            display:none;
            flex-direction:column;
            overflow-y:auto;
            background:#101827;
            color:#fff;
            font-family:Arial,sans-serif;
            padding-bottom:25px;
        }

        .lg-header {
            display:flex;
            align-items:center;
            justify-content:space-between;
            padding:13px;
            background:#17243a;
        }

        .lg-header-title {
            font-size:19px;
            font-weight:900;
            color:#fbbf24;
        }

        .lg-back {
            background:#334155;
            color:white;
            border:0;
            padding:9px 14px;
            border-radius:7px;
        }

        .lg-balance {
            margin:12px;
            padding:16px;
            border-radius:12px;
            background:linear-gradient(120deg,#263f68,#17243a);
        }

        .lg-balance-label {
            font-size:12px;
            color:#cbd5e1;
        }

        #likeGoBalance {
            font-size:25px;
            font-weight:bold;
            color:#fbbf24;
            margin:8px 0;
        }

        .lg-money-buttons {
            display:flex;
            gap:8px;
        }

        .lg-money-buttons button {
            flex:1;
            padding:9px;
            border:0;
            border-radius:7px;
            background:#eab308;
            font-weight:bold;
        }

        .lg-period {
            margin:0 12px 12px;
            padding:15px;
            background:#1e293b;
            border-radius:12px;
            text-align:center;
        }

        .lg-label {
            font-size:12px;
            color:#94a3b8;
        }

        #likeGoPeriod {
            margin:8px 0;
            font-size:14px;
            color:#fbbf24;
            font-weight:bold;
            overflow-wrap:anywhere;
        }

        #likeGoCountdown {
            font-size:34px;
            font-weight:900;
            letter-spacing:3px;
        }

        #likeGoLock {
            color:#fb7185;
            font-size:12px;
            margin-top:5px;
            display:none;
        }

        .lg-timers {
            display:grid;
            grid-template-columns:repeat(4,1fr);
            gap:6px;
            margin:0 12px 12px;
        }

        .lg-timers button {
            padding:11px 2px;
            border:1px solid #475569;
            border-radius:7px;
            background:#1e293b;
            color:#cbd5e1;
            font-weight:bold;
            font-size:12px;
        }

        .lg-timers button.active {
            background:#eab308;
            color:#111827;
            border-color:#eab308;
        }

        .lg-section {
            margin:0 12px 12px;
            padding:14px;
            background:#1e293b;
            border-radius:12px;
        }

        .lg-section-title {
            font-weight:bold;
            font-size:14px;
            margin-bottom:13px;
        }

        .lg-number-grid {
            display:grid;
            grid-template-columns:repeat(5,1fr);
            gap:12px 8px;
        }

        .lg-number-ball {
            aspect-ratio:1;
            border-radius:50%;
            border:3px solid #475569;
            background:linear-gradient(145deg,#334155,#0f172a);
            color:white;
            font-size:21px;
            font-weight:900;
            cursor:pointer;
        }

        .lg-number-ball.selected {
            border-color:#facc15;
            background:linear-gradient(145deg,#eab308,#92400e);
            color:#111827;
            box-shadow:0 0 12px #eab308;
        }

        .lg-number-ball:disabled,
        .lg-big-small button:disabled {
            opacity:.4;
            cursor:not-allowed;
        }

        .lg-big-small {
            display:grid;
            grid-template-columns:1fr 1fr;
            gap:10px;
            margin-top:15px;
        }

        .lg-big-small button {
            padding:15px 5px;
            border:0;
            border-radius:8px;
            color:white;
            font-weight:900;
            font-size:16px;
        }

        .lg-big {
            background:#f59e0b;
        }

        .lg-small {
            background:#3b82f6;
        }

        .lg-tabs {
            display:flex;
            gap:8px;
            margin-bottom:12px;
        }

        .lg-tabs button {
            flex:1;
            padding:10px;
            border:0;
            border-radius:7px;
            background:#334155;
            color:white;
            font-weight:bold;
        }

        .lg-tabs button.active {
            background:#eab308;
            color:#111827;
        }

        .lg-history-head,
        .lg-history-row {
            display:grid;
            grid-template-columns:1.3fr .6fr .8fr 1fr;
            align-items:center;
            text-align:center;
            gap:4px;
            padding:11px 2px;
            border-bottom:1px solid #334155;
            font-size:11px;
        }

        .lg-history-head.all,
        .lg-history-row.all {
            grid-template-columns:1.4fr .6fr .8fr;
        }

        .lg-history-head {
            color:#94a3b8;
            font-weight:bold;
        }

        .lg-empty {
            padding:25px 5px;
            text-align:center;
            color:#94a3b8;
            font-size:12px;
        }

        .lg-pagination {
            display:flex;
            align-items:center;
            justify-content:center;
            gap:20px;
            padding-top:14px;
        }

        .lg-pagination button {
            border:0;
            background:#334155;
            color:white;
            padding:8px 15px;
            border-radius:6px;
        }

        #likeGoPage {
            color:#fbbf24;
            font-size:12px;
        }

        .lg-result-win {
            color:#22c55e;
            font-weight:bold;
        }

        .lg-result-lose {
            color:#fb7185;
            font-weight:bold;
        }
    `;

    document.head.appendChild(style);

    const screen = document.createElement("div");
    screen.id = "likeGoScreen";

    screen.innerHTML = `
        <div class="lg-header">
            <button class="lg-back" onclick="closeLikeGoGame()">‹ Back</button>
            <div class="lg-header-title">YD245 Like Go</div>
            <div style="color:#fbbf24;font-weight:bold;">MD</div>
        </div>

        <div class="lg-balance">
            <div class="lg-balance-label">လက်ကျန်ငွေ</div>
            <div id="likeGoBalance">K0.00</div>
            <div class="lg-money-buttons">
                <button onclick="openTopupModal()">ငွေသွင်း</button>
                <button onclick="openWithdrawModal()">ငွေထုတ်</button>
            </div>
        </div>

        <div class="lg-period">
            <div class="lg-label">လက်ရှိပွဲစဉ်</div>
            <div id="likeGoPeriod">-</div>
            <div id="likeGoCountdown">00 : 30</div>
            <div id="likeGoLock">လောင်းကြေးပိတ်ထားပါသည်</div>
        </div>

        <div class="lg-timers">
            <button id="lgTimer30" onclick="switchLikeGoTimer(30)">30s</button>
            <button id="lgTimer60" onclick="switchLikeGoTimer(60)">1Min</button>
            <button id="lgTimer180" onclick="switchLikeGoTimer(180)">3Min</button>
            <button id="lgTimer300" onclick="switchLikeGoTimer(300)">5Min</button>
        </div>

        <div class="lg-section">
            <div class="lg-section-title">နံပါတ်ရွေးချယ်ပါ</div>

            <div class="lg-number-grid" id="likeGoNumbers">
                ${Array.from({length:10},(_,i) =>
                    `<button class="lg-number-ball" id="lgNum${i}"
                    onclick="openLikeGoBet('Number','${i}')">${i}</button>`
                ).join("")}
            </div>

            <div class="lg-big-small">
                <button class="lg-big"
                    onclick="openLikeGoBet('Size','အကြီး')">အကြီး</button>
                <button class="lg-small"
                    onclick="openLikeGoBet('Size','သေး')">သေး</button>
            </div>
        </div>

        <div class="lg-section">
            <div class="lg-section-title">မှတ်တမ်း</div>

            <div class="lg-tabs">
                <button id="lgTabAll" class="active"
                    onclick="switchLikeGoHistory('all')">All History</button>
                <button id="lgTabMy"
                    onclick="switchLikeGoHistory('my')">My History</button>
            </div>

            <div id="likeGoHistoryList"></div>

            <div class="lg-pagination">
                <button onclick="changeLikeGoPage(-1)">‹</button>
                <span id="likeGoPage">1/1</span>
                <button onclick="changeLikeGoPage(1)">›</button>
            </div>
        </div>
    `;

    document.body.appendChild(screen);
    likeGoScreenCreated = true;
}

function getActivePlayerId() {
    if (window.currentUserId) return String(window.currentUserId);
    if (window.currentUser && window.currentUser.id) return String(window.currentUser.id);
    if (typeof currentPlayerId !== "undefined" && currentPlayerId) return String(currentPlayerId);
    const idEl = document.querySelector("[data-player-id], #playerId, #userId");
    if (idEl && (idEl.value || idEl.textContent)) {
        const raw = String(idEl.value || idEl.textContent).replace(/ID\s*:/i, "").trim();
        if (raw) return raw;
    }
    return localStorage.getItem("activePlayerId") || "17651668";
}

function getIdBalanceStorageKey(playerId = getActivePlayerId()) {
    return "game_id_balance_" + playerId;
}

function loadBalanceForCurrentId() {
    const pid = getActivePlayerId();
    const saved = localStorage.getItem(getIdBalanceStorageKey(pid));
    if (saved !== null && !Number.isNaN(Number(saved))) {
        currentUnit = Number(saved);
    } else {
        currentUnit = 0;
        localStorage.setItem(getIdBalanceStorageKey(pid), "0");
    }
    return Number(currentUnit || 0);
}

function saveBalanceForCurrentId() {
    const pid = getActivePlayerId();
    localStorage.setItem(getIdBalanceStorageKey(pid), String(Number(currentUnit || 0)));
    if (typeof saveUserData === "function") {
        saveUserData();
    }
}

function refreshAllGameBalanceDisplays() {
    if (typeof updateLikeGoBalance === "function") {
        updateLikeGoBalance();
    }
    if (typeof updateUnitsDisplay === "function") {
        updateUnitsDisplay();
    }
    const el = document.getElementById("userUnit");
    if (el) {
        el.textContent = "K" + Number(currentUnit || 0).toLocaleString("en-US", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        });
    }
    if (window.BullTableGame && typeof BullTableGame.syncUserWallet === "function") {
        BullTableGame.lockedOutLowBalance = false;
        BullTableGame.syncUserWallet();
        BullTableGame.renderAllPlayers();
        BullTableGame.renderCenterControls();
    }
}

function addBalanceForCurrentId(amount) {
    const addAmt = Number(amount || 0);
    if (addAmt <= 0) return;
    loadBalanceForCurrentId();
    currentUnit = Number(currentUnit || 0) + addAmt;
    saveBalanceForCurrentId();
    refreshAllGameBalanceDisplays();
}

function add100MToCurrentId() {
    addBalanceForCurrentId(100000000);
}

function updateLikeGoBalance() {
    const el = document.getElementById("likeGoBalance");

    if (el) {
        el.textContent = "K" + currentUnit.toLocaleString("en-US", {
            minimumFractionDigits:2,
            maximumFractionDigits:2
        });
    }
}

function openLikeGoGame() {
    createLikeGoScreen();
    hideAuthCompletely();

    document.getElementById("lobbyScreen").style.setProperty("display", "none", "important");
    document.getElementById("likeGoScreen").style.display = "flex";

    updateLikeGoBalance();
    updateLikeGoTimerUI();
    renderLikeGoHistory();
    startLikeGoAutoTimers();
}

function closeLikeGoGame() {
    const screen = document.getElementById("likeGoScreen");

    if (screen) screen.style.display = "none";

    hideAuthShowLobby();

    updateUnitsDisplay();
}

function startLikeGoAutoTimers() {
    [30,60,180,300].forEach(duration => {
        if (likeGoIntervals[duration]) return;

        likeGoIntervals[duration] = setInterval(() => {
            likeGoTimers[duration]--;

            if (likeGoTimers[duration] <= 0) {
                likeGoTimers[duration] = duration;
                triggerLikeGoResult(duration);
            }

            if (likeGoSelectedTimer === duration) {
                updateLikeGoTimerUI();
            }
        },1000);
    });
}

function switchLikeGoTimer(seconds) {
    likeGoSelectedTimer = seconds;

    document.querySelectorAll(".lg-timers button").forEach(btn => {
        btn.classList.remove("active");
    });

    const btn = document.getElementById("lgTimer" + seconds);

    if (btn) btn.classList.add("active");

    likeGoCurrentPage = 1;
    updateLikeGoTimerUI();
    renderLikeGoHistory();
}

function updateLikeGoTimerUI() {
    const duration = likeGoSelectedTimer;
    const left = likeGoTimers[duration];

    const countdown = document.getElementById("likeGoCountdown");
    const period = document.getElementById("likeGoPeriod");
    const lock = document.getElementById("likeGoLock");

    if (!countdown || !period || !lock) return;

    countdown.textContent =
        String(Math.floor(left / 60)).padStart(2,"0") + " : " +
        String(left % 60).padStart(2,"0");

    period.textContent = "ပွဲစဉ်အမှတ် - " +
        likeGoPeriodNums[duration];

    const locked = left <= 5;

    lock.style.display = locked ? "block" : "none";

    document.querySelectorAll(".lg-number-ball,.lg-big-small button")
        .forEach(btn => {
            btn.disabled = locked;
        });

    updateLikeGoBalance();
}

function openLikeGoBet(type,value) {
    const duration = likeGoSelectedTimer;

    if (likeGoTimers[duration] <= 5) {
        alert("နောက်ဆုံး ၅ စက္ကန့်တွင် လောင်းကြေးပိတ်ထားပါသည်။");
        return;
    }

    const period = likeGoPeriodNums[duration];
    const key = duration + "_" + period;

    if (likeGoPlacedPeriods[key]) {
        alert("ဒီပွဲစဉ်တွင် လောင်းကြေးတင်ပြီးပါပြီ။ နောက်ပွဲစဉ်မှ ထပ်မံလောင်းနိုင်ပါသည်။");
        return;
    }

    if (likeGoPendingBet &&
        likeGoPendingBet.duration === duration &&
        likeGoPendingBet.period === period) {
        alert("ဒီပွဲစဉ်တွင် လောင်းကြေးတင်ပြီးပါပြီ။");
        return;
    }

    likeGoSelected = {
        type:type,
        value:value,
        duration:duration,
        period:period
    };

    pendingBet.game = "likego";
    pendingBet.type = type;
    pendingBet.value = value;
    pendingBet.baseAmount = 10;
    pendingBet.multiplier = 1;
    pendingBet.duration = duration;
    pendingBet.targetPeriod = period;

    const labelMode = duration === 30 ? "30s" :
        duration === 60 ? "1Min" :
        duration === 180 ? "3Min" : "5Min";

    const title = document.getElementById("betPanelGameTitle");
    const badge = document.getElementById("betPanelSelectionBadge");
    const input = document.getElementById("betMultiplierInput");
    const modal = document.getElementById("betModal");

    if (!title || !badge || !input || !modal) {
        alert("လောင်းကြေး Popup ကို ရှာမတွေ့ပါ။ WinGo betModal ကို စစ်ဆေးပါ။");
        return;
    }

    title.textContent = "Like Go " + labelMode;
    badge.textContent = "ရွေးချယ်ပါ။ " + value;
    input.value = 1;

    document.querySelectorAll(".bp-amt-btn").forEach(btn => {
        btn.classList.remove("active");
    });

    const firstAmount = document.querySelector(".bp-amt-btn");
    if (firstAmount) firstAmount.classList.add("active");

    document.querySelectorAll(".bp-mult-btn").forEach(btn => {
        btn.classList.remove("active");
    });

    const firstMult = document.querySelector(".bp-mult-btn");
    if (firstMult) firstMult.classList.add("active");

    updateTotalBetPreview();

    modal.style.display = "flex";
}

function triggerLikeGoResult(duration) {
    const number = Math.floor(Math.random() * 10);
    const size = number >= 5 ? "အကြီး" : "သေး";
    const period = likeGoPeriodNums[duration];

    const result = {
        period:period,
        number:number,
        size:size,
        duration:duration,
        colorText:"Like Go"
    };

    likeGoHistoryData.unshift(result);

    if (likeGoHistoryData.length > 300) {
        likeGoHistoryData.pop();
    }

    likeGoPeriodNums[duration]++;

    if (
        likeGoPendingBet &&
        likeGoPendingBet.duration === duration &&
        likeGoPendingBet.period === period
    ) {
        resolveLikeGoBet(result);
    }

    if (likeGoSelectedTimer === duration) {
        renderLikeGoHistory();
        updateLikeGoTimerUI();
    }
}

function resolveLikeGoBet(result) {
    const bet = likeGoPendingBet;

    if (!bet) return;

    let won = false;

    if (bet.type === "Number") {
        won = parseInt(bet.value) === result.number;
    }

    if (bet.type === "Size") {
        won = bet.value === result.size;
    }

    const commission = calculateCommission(bet.totalBet);
    const netBet = Math.max(0,bet.totalBet - commission);

    const multiplierReturn = bet.type === "Number" ? 9 : 2;
    const finalReturn = won ? netBet * multiplierReturn : 0;

    if (won) {
        currentUnit += finalReturn;
        saveUserData();
    }

    likeGoMyBetsHistory.unshift({
        period:result.period,
        number:result.number,
        size:result.size,
        selection:bet.type + " (" + bet.value + ")",
        amount:bet.totalBet,
        won:won,
        returnAmount:finalReturn,
        date:new Date().toLocaleTimeString()
    });

    showResultModal(won,finalReturn,{
        period:result.period,
        number:result.number,
        size:result.size,
        colorText:"Like Go"
    });

    likeGoPendingBet = null;
    updateLikeGoBalance();
    renderLikeGoHistory();
}

function switchLikeGoHistory(type) {
    likeGoHistoryTab = type;
    likeGoCurrentPage = 1;

    document.getElementById("lgTabAll")
        .classList.toggle("active",type === "all");

    document.getElementById("lgTabMy")
        .classList.toggle("active",type === "my");

    renderLikeGoHistory();
}

function renderLikeGoHistory() {
    const list = document.getElementById("likeGoHistoryList");

    if (!list) return;

    const data = likeGoHistoryTab === "all"
        ? likeGoHistoryData.filter(item =>
            item.duration === likeGoSelectedTimer)
        : likeGoMyBetsHistory;

    const totalPages = Math.max(
        1,
        Math.ceil(data.length / likeGoPageSize)
    );

    likeGoCurrentPage = Math.min(
        totalPages,
        Math.max(1,likeGoCurrentPage)
    );

    const page = document.getElementById("likeGoPage");

    if (page) {
        page.textContent = likeGoCurrentPage + "/" + totalPages;
    }

    let headerHTML = "";

    if (likeGoHistoryTab === "all") {
        headerHTML = `
            <div class="lg-history-head all">
                <span>ပွဲစဉ်အမှတ်</span>
                <span>နံပါတ်</span>
                <span>ကြီး/သေး</span>
            </div>
        `;
    } else {
        headerHTML = `
            <div class="lg-history-head">
                <span>ပွဲစဉ်အမှတ်</span>
                <span>နံပါတ်</span>
                <span>ကြီး/သေး</span>
                <span>အမြတ်/အရှုံး</span>
            </div>
        `;
    }

    if (data.length === 0) {
        list.innerHTML = headerHTML +
            '<div class="lg-empty">မှတ်တမ်း မရှိသေးပါ။</div>';
        return;
    }

    const start = (likeGoCurrentPage - 1) * likeGoPageSize;
    const rows = data.slice(start,start + likeGoPageSize);

    if (likeGoHistoryTab === "all") {
        list.innerHTML = headerHTML + rows.map(item => `
            <div class="lg-history-row all">
                <span>${item.period}</span>

                <strong style="font-size:15px;">
                    ${item.number}
                </strong>

                <strong style="color:${item.size === "အကြီး" ? "#f59e0b" : "#60a5fa"}">
                    ${item.size}
                </strong>
            </div>
        `).join("");

    } else {
        list.innerHTML = headerHTML + rows.map(item => {
            const statusColor = item.won ? "#22c55e" : "#ef4444";

            const statusText = item.won
                ? "+K" + Number(item.returnAmount).toFixed(2)
                : "-K" + Number(item.amount).toFixed(2);

            return `
                <div class="lg-history-row">
                    <span style="font-size:10px;">
                        ${item.period}
                    </span>

                    <strong style="font-size:15px;">
                        ${item.number ?? "-"}
                    </strong>

                    <strong style="color:${item.size === "အကြီး" ? "#f59e0b" : "#60a5fa"}">
                        ${item.size ?? "-"}
                    </strong>

                    <strong style="color:${statusColor};font-size:11px;">
                        ${statusText}
                    </strong>
                </div>
            `;
        }).join("");
    }
}

function changeLikeGoPage(direction) {
    likeGoCurrentPage += direction;
    renderLikeGoHistory();
}

const originalConfirmPlaceBet = confirmPlaceBet;

confirmPlaceBet = function() {
    if (!pendingBet || pendingBet.game !== "likego") {
        originalConfirmPlaceBet();
        return;
    }

    const bet = likeGoSelected;

    if (!bet) {
        closeBetPanel();
        return;
    }

    const currentPeriod = likeGoPeriodNums[bet.duration];
    const key = bet.duration + "_" + bet.period;

    if (currentPeriod !== bet.period) {
        closeBetPanel();
        alert("ပွဲစဉ်အသစ် ပြောင်းသွားပါပြီ။ ပြန်လည်ရွေးချယ်ပေးပါ။");
        likeGoSelected = null;
        pendingBet.game = "wingo";
        return;
    }

    if (likeGoTimers[bet.duration] <= 5) {
        closeBetPanel();
        alert("လောင်းကြေးပိတ်ထားပါသည်။");
        return;
    }

    if (likeGoPlacedPeriods[key]) {
        closeBetPanel();
        alert("ဒီပွဲစဉ်တွင် လောင်းကြေးတင်ပြီးပါပြီ။ နောက်ပွဲစဉ်မှ ထပ်မံလောင်းနိုင်ပါသည်။");
        return;
    }

    const totalBet =
        pendingBet.baseAmount * pendingBet.multiplier;

    if (totalBet < 10) {
        alert("အနည်းဆုံး 10 ကျပ်မှ စတင်ထိုးနိုင်ပါသည်။");
        return;
    }

    if (currentUnit < totalBet) {
        alert("ယူနစ် လက်ကျန် မလုံလောက်ပါ။");
        return;
    }

    currentUnit -= totalBet;
    saveUserData();

    likeGoPlacedPeriods[key] = true;

    likeGoPendingBet = {
        type:bet.type,
        value:bet.value,
        duration:bet.duration,
        period:bet.period,
        totalBet:totalBet
    };

    pendingBet.active = false;
    pendingBet.game = "wingo";
    likeGoSelected = null;

    closeBetPanel();
    updateLikeGoBalance();

    if (userTasksProgress[4]) {
        userTasksProgress[4].current = Math.min(
            userTasksProgress[4].target,
            userTasksProgress[4].current + 1
        );

        checkTaskRedDot();
    }

    alert(
        "LikeGo လောင်းကြေးတင်ခြင်း အောင်မြင်ပါသည်။ ပွဲစဉ် " +
        bet.period + " တွင် ရလဒ်စောင့်ဆိုင်းနေပါသည်။"
    );
};

const originalOpenBetPanel = openBetPanel;

openBetPanel = function(type,value) {
    pendingBet.game = "wingo";
    originalOpenBetPanel(type,value);
};

const originalUpdateUnitsDisplay = updateUnitsDisplay;

updateUnitsDisplay = function() {
    originalUpdateUnitsDisplay();
    updateLikeGoBalance();
};

const previousLikeGoOnload = window.onload;

window.onload = function() {
    if (typeof previousLikeGoOnload === "function") {
        previousLikeGoOnload();
    }

    createLikeGoScreen();
    startLikeGoAutoTimers();
    updateLikeGoBalance();
    tryAutoEnterSavedSession();
};

(function () {
  var baseWinGoConfirm = confirmPlaceBet;
  confirmPlaceBet = function () {
    var totalBet = Number(
      (pendingBet && pendingBet.baseAmount ? pendingBet.baseAmount : 10) *
      (pendingBet && pendingBet.multiplier ? pendingBet.multiplier : 1)
    );

    var spendable = 0;
    if (typeof window.yd245GetSpendableBalance === "function") {
      spendable = Number(window.yd245GetSpendableBalance() || 0);
    }

    if (spendable >= totalBet && currentUnit < totalBet) {
      currentUnit = spendable;
      window.currentUserUnit = currentUnit;
    }

    var prevUnit = currentUnit;
    var res = baseWinGoConfirm.apply(this, arguments);

    if (currentUnit < prevUnit) {
      var spent = Number((prevUnit - currentUnit).toFixed(2));
      if (typeof window.applyYd245BetLoss === "function" && spent > 0) {
        window.applyYd245BetLoss(spent);
      }
      if (typeof updateUnitsDisplay === "function") updateUnitsDisplay();
      if (typeof updateLikeGoBalance === "function") updateLikeGoBalance();
    }
    return res;
  };
})();

(function () {
  var SIGNUP_BONUS = 2999;

  function applyAccountToUI(phone, uid, name, unitVal) {
    var cleanPhone = String(phone || "").trim();
    var cleanUid = String(uid || "17651668").trim();
    var cleanName = String(name || "NewPlayer").trim();
    var numUnit = Number(unitVal);
    if (isNaN(numUnit) || numUnit < 0) numUnit = 0;

    currentUnit = numUnit;
    window.currentUserUnit = currentUnit;
    window.currentUserId = cleanUid;

    var dId = document.getElementById("displayId");
    var mId = document.getElementById("meModalId");
    var dName = document.getElementById("displayName");
    var mName = document.getElementById("meModalName");

    if (dId) dId.textContent = "ID: " + cleanUid;
    if (mId) mId.textContent = "UID: " + cleanUid;
    if (dName) dName.textContent = cleanName + " ";
    if (mName) mName.textContent = cleanName + " ";

    try {
      localStorage.setItem("yd245_phone", cleanPhone);
      localStorage.setItem("yd245_auto_login", "1");
      localStorage.setItem("activePlayerId", cleanUid);
      localStorage.setItem("yd245_id_" + cleanPhone, cleanUid);
      localStorage.setItem("yd245_name_" + cleanPhone, cleanName);
      localStorage.setItem("yd245_unit_" + cleanPhone, numUnit.toFixed(2));
      localStorage.setItem("game_id_balance_" + cleanUid, numUnit.toFixed(2));
    } catch (e) {}

    if (typeof updateUnitsDisplay === "function") updateUnitsDisplay();
    if (typeof updateLikeGoBalance === "function") updateLikeGoBalance();
  }

  window.handleRegister = function (event) {
    if (event && typeof event.preventDefault === "function") {
      event.preventDefault();
    }

    var phoneEl = document.getElementById("regPhone");
    var passEl = document.getElementById("regPass");
    var confEl = document.getElementById("regConfirmPass");
    var errEl = document.getElementById("regErrorMsg");

    var phone = phoneEl ? String(phoneEl.value || "").trim() : "";
    var pass = passEl ? String(passEl.value || "").trim() : "";
    var confirmPass = confEl ? String(confEl.value || "").trim() : "";

    if (!phone || !phone.startsWith("09") || phone.length < 7) {
      if (errEl) errEl.textContent = "ဖုန်းနံပါတ် 09 ဖြင့်စရပါမည်";
      return false;
    }

    if (!pass || pass !== confirmPass) {
      if (errEl) errEl.textContent = "စကားဝှက်နှစ်ခု တူညီရပါမည်";
      return false;
    }

    if (errEl) errEl.textContent = "";

    var newUid = "18" + phone.slice(-4) + Math.floor(100 + Math.random() * 900);
    var defaultName = "User_" + phone.slice(-4);

    var bonusClaimedKey = "yd245_signup_claimed_" + phone;
    var bonusAmtKey = "yd245_acc_bonus_2999_" + phone;
    var depTotalKey = "yd245_acc_deposited_total_" + phone;
    var hasDepKey = "yd245_acc_has_deposit_" + phone;
    var turnoverKey = "yd245_acc_turnover_" + phone;

    var startBalance = 0;
    try {
      localStorage.setItem("yd245_reg_pass_" + phone, pass);
      if (localStorage.getItem(bonusClaimedKey) !== "1") {
        localStorage.setItem(bonusClaimedKey, "1");
        localStorage.setItem(bonusAmtKey, String(SIGNUP_BONUS));
        localStorage.setItem(depTotalKey, "0");
        localStorage.setItem(hasDepKey, "0");
        localStorage.setItem(turnoverKey, String(SIGNUP_BONUS));
        startBalance = SIGNUP_BONUS;
      } else {
        var bVal = parseFloat(localStorage.getItem(bonusAmtKey) || "0");
        var dVal = parseFloat(localStorage.getItem(depTotalKey) || "0");
        startBalance = (isNaN(bVal) ? 0 : bVal) + (isNaN(dVal) ? 0 : dVal);
      }
    } catch (e) {
      startBalance = SIGNUP_BONUS;
    }

    try {
      localStorage.removeItem("yd245_withdraw_history_v1");
      localStorage.removeItem("yd245_bound_withdraw_accounts_v1");
    } catch (e) {}

    applyAccountToUI(phone, newUid, defaultName, startBalance);
    enterLobbyDirectly(phone);

    return false;
  };

  var origLogin = typeof handleLogin === "function" ? handleLogin : null;
  window.handleLogin = function (event) {
    var res = origLogin ? origLogin.apply(this, arguments) : undefined;
    var loginPhoneEl = document.getElementById("loginPhone");
    var p = loginPhoneEl ? String(loginPhoneEl.value || "").trim() : "";
    if (p && localStorage.getItem("yd245_phone") === p) {
      enterLobbyDirectly(p);
    }
    return res;
  };

  var regForm = document.getElementById("registerForm");
  if (regForm) {
    regForm.addEventListener("submit", function (ev) {
      ev.preventDefault();
      window.handleRegister(ev);
    }, true);
  }

  window.confirmExit = function () {
    performLogoutToAuth();
  };
})();

(function () {
  window.yd245SyncDepositToGame = function (addedAmount) {
    var addVal = Number(addedAmount || 0);
    if (addVal <= 0) return;

    currentUnit = Number((Number(currentUnit || 0) + addVal).toFixed(2));
    window.currentUserUnit = currentUnit;

    try {
      if (typeof saveUserData === "function") saveUserData();
    } catch (e) {}

    if (typeof updateUnitsDisplay === "function") updateUnitsDisplay();
    if (typeof updateLikeGoBalance === "function") updateLikeGoBalance();
  };
})();

function pinMaintOnTwoCards() {
    document.querySelectorAll(
        "#csScreenOverlay .yd-final-maint-tag, .cs-reel .yd-final-maint-tag, #yd245SixGamesGrid .yd-final-maint-tag"
    ).forEach(el => el.remove());

    const cardScr = document.getElementById("cardGameScreen");
    if (!cardScr) return;

    const imgs = Array.from(cardScr.querySelectorAll("img")).filter(img => {
        if (
            img.closest("#bullBullGameScreen") ||
            img.closest("#bullTableScreen") ||
            img.closest("#ydCircledTwoMaintModal") ||
            img.closest("#csScreenOverlay") ||
            img.closest(".cs-reel")
        ) {
            return false;
        }
        const r = img.getBoundingClientRect();
        return r.width >= 65 && r.width <= 160 && r.height >= 80 && r.height <= 200;
    });

    const topRowImgs = imgs
        .sort((a, b) => {
            const ra = a.getBoundingClientRect();
            const rb = b.getBoundingClientRect();
            if (Math.abs(ra.top - rb.top) > 20) return ra.top - rb.top;
            return ra.left - rb.left;
        })
        .slice(0, 3);

    [topRowImgs[1], topRowImgs[2]].forEach((img, idx) => {
        if (!img || !img.parentElement) return;
        const box = img.parentElement;
        if (box.closest("#csScreenOverlay") || box.closest(".cs-reel")) return;

        const gameLabel = idx === 0 ? "SHAN KOE MEE" : "BLACK JACK";

        box.style.position = "relative";
        box.style.overflow = "hidden";

        if (!box.querySelector(".yd-final-maint-tag")) {
            const tag = document.createElement("div");
            tag.className = "yd-final-maint-tag";
            tag.style.cssText = [
                "position:absolute",
                "inset:0",
                "z-index:30",
                "background:rgba(8,12,24,0.78)",
                "display:flex",
                "flex-direction:column",
                "align-items:center",
                "justify-content:center",
                "gap:4px",
                "pointer-events:none"
            ].join(";");
            tag.innerHTML = `
                <div style="font-size:22px;line-height:1;">🛠️</div>
                <div style="font-size:11px;font-weight:900;color:#ffffff;text-shadow:0 1px 4px #000;">ပြုပြင်နေပါသည်</div>
            `;
            box.appendChild(tag);
        }

        const clickTarget = box.parentElement || box;
        if (clickTarget.dataset.ydFinalMaint !== "1") {
            clickTarget.dataset.ydFinalMaint = "1";
            clickTarget.addEventListener("click", function(ev) {
                ev.preventDefault();
                ev.stopPropagation();
                ev.stopImmediatePropagation();
                if (typeof showCircledTwoMaintModal === "function") {
                    showCircledTwoMaintModal(gameLabel);
                }
            }, true);
        }
    });
}

setInterval(pinMaintOnTwoCards, 400);
pinMaintOnTwoCards();

/* =====================================================
SAFE CARD GAME LOBBY OPENER + BUTTON BINDING
===================================================== */
(function () {
    function openCardLobbySafe() {
        hideAuthCompletely();
        const lobby = document.getElementById("lobbyScreen");
        const cardScreen = document.getElementById("cardGameScreen");

        if (!cardScreen) {
            console.warn("cardGameScreen element ကို HTML ထဲမှာ ရှာမတွေ့ပါ။");
            alert("Card Game screen (#cardGameScreen) မရှိသေးပါ။");
            return;
        }

        if (lobby) lobby.style.setProperty("display", "none", "important");
        cardScreen.style.setProperty("display", "flex", "important");
        cardScreen.style.setProperty("visibility", "visible", "important");

        if (typeof updateUnitsDisplay === "function") {
            updateUnitsDisplay();
        }
        if (typeof pinMaintOnTwoCards === "function") {
            setTimeout(pinMaintOnTwoCards, 150);
        }
    }

    window.openCardGameLobby = openCardLobbySafe;

    function bindCardGameButton() {
        const candidates = document.querySelectorAll("button, a, div, span");
        candidates.forEach((el) => {
            const text = (el.textContent || "").replace(/\s+/g, " ").trim();
            if (text.includes("ဖဲဂိမ်း") && !el.closest("#cardGameScreen")) {
                const target = el.closest("button, a, div") || el;
                if (target.dataset.cardBtnBound === "1") return;
                target.dataset.cardBtnBound = "1";
                target.style.cursor = "pointer";

                target.addEventListener("click", function (e) {
                    e.preventDefault();
                    e.stopPropagation();
                    openCardLobbySafe();
                });
            }
        });
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", bindCardGameButton);
    } else {
        bindCardGameButton();
    }

    setInterval(bindCardGameButton, 1000);
})();

/* =====================================================
AUTO-ENTER LOBBY (RESPECTS MANUAL LOGOUT)
===================================================== */
(function () {
    function enforceAutoLobby() {
        if (isLoggedOutManual()) {
            showAuthScreenOnly();
            return;
        }

        hideAuthCompletely();

        const lobbyScr = document.getElementById("lobbyScreen");
        const cardScr = document.getElementById("cardGameScreen");
        const wingoScr = document.getElementById("wingoScreen");
        const likeScr = document.getElementById("likeGoScreen");
        const bullScr = document.getElementById("bullBullGameScreen");
        const loadingScr = document.getElementById("bullBullLoadingScreen");

        const anyScreenOpen =
            (cardScr && getComputedStyle(cardScr).display !== "none") ||
            (wingoScr && getComputedStyle(wingoScr).display !== "none") ||
            (likeScr && getComputedStyle(likeScr).display !== "none") ||
            (bullScr && getComputedStyle(bullScr).display !== "none") ||
            (loadingScr && getComputedStyle(loadingScr).display !== "none");

        if (!anyScreenOpen && lobbyScr) {
            lobbyScr.style.setProperty("display", "flex", "important");
            lobbyScr.style.setProperty("visibility", "visible", "important");
        }
    }

    if (document.readyState !== "loading") {
        enforceAutoLobby();
    } else {
        document.addEventListener("DOMContentLoaded", enforceAutoLobby);
    }

    setInterval(enforceAutoLobby, 500);
})();
 
