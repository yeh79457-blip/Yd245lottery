/* =========================================
BULL-BULL ROOM TIER BOT BALANCES + ADMITTANCE GUARD
========================================= */

const BullSound = {
    enabled: true,
    ctx: null,
    init() {
        if (!this.ctx) {
            const AC = window.AudioContext || window.webkitAudioContext;
            if (AC) this.ctx = new AC();
        }
        if (this.ctx && this.ctx.state === "suspended") {
            this.ctx.resume().catch(() => {});
        }
    },
    tone(freq, type, dur, vol = 0.2) {
        if (!this.enabled || (window.BullTableGame && BullTableGame.isOutsideTable)) return;
        try {
            this.init();
            if (!this.ctx) return;
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = type;
            osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
            gain.gain.setValueAtTime(vol, this.ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + dur);
            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start();
            osc.stop(this.ctx.currentTime + dur);
        } catch (e) {}
    },
    tick() { this.tone(900, "sine", 0.09, 0.16); },
    deal() { this.tone(420, "triangle", 0.06, 0.16); },
    flip() { this.tone(540, "triangle", 0.08, 0.22); },
    next() { this.tone(660, "sine", 0.15, 0.2); },
    buzz() { this.tone(150, "sawtooth", 0.2, 0.22); },
    win() {
        this.tone(523.25, "sine", 0.13, 0.24);
        setTimeout(() => this.tone(659.25, "sine", 0.13, 0.24), 100);
        setTimeout(() => this.tone(783.99, "sine", 0.26, 0.24), 200);
    },
    lose() {
        this.tone(300, "sawtooth", 0.16, 0.18);
        setTimeout(() => this.tone(210, "sawtooth", 0.28, 0.18), 150);
    },
    shoutBull(label) {
        if (!this.enabled || (window.BullTableGame && BullTableGame.isOutsideTable)) return;
        const raw = String(label || "").trim().toLowerCase().replace(/\s+/g, "");
        let sayText = label || "";
        if (raw === "nobull" || raw === "0bull" || raw === "0") {
            sayText = "Nobull";
        } else if (raw === "bullbull" || raw === "10bull") {
            sayText = "Bull bull";
        } else if (/^[1-9]bull$/.test(raw)) {
            sayText = raw; // 9bull, 8bull ... 1bull
        }

        try {
            if ("speechSynthesis" in window) {
                window.speechSynthesis.cancel();
                const utter = new SpeechSynthesisUtterance(sayText);
                utter.lang = "en-US";
                utter.rate = 1.05;
                utter.pitch = 1.1;
                utter.volume = 1;
                window.speechSynthesis.speak(utter);
            }
        } catch (e) {}
        this.tone(sayText === "Bull bull" ? 880 : 640, "sine", 0.18, 0.22);
    }
};

function autoRotatePhoneLandscape() {
    try {
        if (screen.orientation && typeof screen.orientation.lock === "function") {
            screen.orientation.lock("landscape").catch(() => {});
        }
    } catch (e) {}
}

document.addEventListener("click", function(ev) {
    const target = ev.target;
    if (!target) return;
    const text = (target.innerText || "").toLowerCase();
    const id = target.id || "";
    if (text.includes("bull") || id.toLowerCase().includes("bull")) {
        autoRotatePhoneLandscape();
    }
}, true);

const BullTableGame = {
    created: false,
    myPlayerId: "****007", // Player ID နောက်ဆုံး 3 လုံး
    walletBalance: null,
    roomName: "Rookie",
    admittance: 1200,
    ante: 200,
    roundCounter: 1000,
    phase: "snatch", // snatch (7s) -> bet (7s) -> dealing (4s) -> peek (9s) -> showdown
    timeLeft: 7,
    timerId: null,
    botTimers: [],
    autoTimerId: null,
    autoBotTimers: [],
    isOutsideTable: false,
    autoFinishingRound: false,
    bankerIndex: 0,
    bankerMult: 1,
    revealedPlayers: [],
    showPayouts: false,
    lockedOutLowBalance: false,
    usedBotNames: [],
    usedBotAvatars: [],

    botAvatarPool: [
        "https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=100&auto=format&fit=crop&q=80",
        "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&auto=format&fit=crop&q=80",
        "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=100&auto=format&fit=crop&q=80",
        "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&auto=format&fit=crop&q=80",
        "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=100&auto=format&fit=crop&q=80",
        "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80",
        "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=100&auto=format&fit=crop&q=80",
        "https://images.unsplash.com/photo-1527980965255-d3b416303d12?w=100&auto=format&fit=crop&q=80",
        "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=100&auto=format&fit=crop&q=80",
        "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=100&auto=format&fit=crop&q=80",
        "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=100&auto=format&fit=crop&q=80",
        "https://images.unsplash.com/photo-1488426862026-3ee34a7d66df?w=100&auto=format&fit=crop&q=80"
    ],

    players: [
        {
            id: "top",
            name: "****576",
            balance: 48500,
            avatar: "https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=100&auto=format&fit=crop&q=80",
            snatchMult: null,
            betMult: null,
            completed: false,
            dealtCount: 0,
            cards: [],
            bull: { rank: 0, label: "No Bull", orderedCards: null },
            pnl: null
        },
        {
            id: "left",
            name: "****829",
            balance: 92400,
            avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&auto=format&fit=crop&q=80",
            snatchMult: null,
            betMult: null,
            completed: false,
            dealtCount: 0,
            cards: [],
            bull: { rank: 0, label: "No Bull", orderedCards: null },
            pnl: null
        },
        {
            id: "right",
            name: "****314",
            balance: 138000,
            avatar: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=100&auto=format&fit=crop&q=80",
            snatchMult: null,
            betMult: null,
            completed: false,
            dealtCount: 0,
            cards: [],
            bull: { rank: 0, label: "No Bull", orderedCards: null },
            pnl: null
        },
        {
            id: "bottom",
            name: "****007",
            balance: 11350,
            avatar: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&auto=format&fit=crop&q=80",
            snatchMult: null,
            betMult: null,
            completed: false,
            dealtCount: 0,
            cards: [],
            bull: { rank: 0, label: "No Bull", orderedCards: null },
            pnl: null
        }
    ],

    formatLastThreeId(rawId) {
        const clean = String(rawId || "").replace(/\s+/g, "").trim();
        if (!clean) return "****007";
        if (clean.startsWith("****") && clean.length === 7) return clean;
        const digitsOnly = clean.replace(/\D/g, "");
        if (digitsOnly.length >= 3) {
            return "****" + digitsOnly.slice(-3);
        }
        const suffix = clean.slice(-3).padStart(3, "0");
        return "****" + suffix;
    },

    getCurrentBalanceValue() {
        const globalBal = (typeof currentUnit !== "undefined" && currentUnit !== null && !Number.isNaN(Number(currentUnit)))
            ? Number(currentUnit)
            : null;

        if (this.walletBalance === null || this.walletBalance === undefined) {
            this.walletBalance = globalBal !== null ? globalBal : 0;
        } else if (globalBal !== null && globalBal > 0 && Math.abs(globalBal - this.walletBalance) > 0.001) {
            this.walletBalance = globalBal;
        }

        return Number(this.walletBalance || 0);
    },

    setCurrentBalanceValue(nextVal) {
        const cleanVal = Math.max(0, Number(nextVal || 0));
        this.walletBalance = cleanVal;
        if (typeof currentUnit !== "undefined") {
            currentUnit = cleanVal;
        }
        return cleanVal;
    },

    getMyDisplayId() {
        const storedId =
            (window.currentUserId) ||
            (window.userId) ||
            (window.playerId) ||
            (localStorage.getItem("bullMyId")) ||
            this.myPlayerId;
        return this.formatLastThreeId(storedId || "007");
    },

    setMyPlayerId(newId) {
        if (!newId) return;
        const formatted = this.formatLastThreeId(newId);
        this.myPlayerId = formatted;
        try {
            localStorage.setItem("bullMyId", formatted);
        } catch (e) {}
        if (this.players && this.players[3]) {
            this.players[3].name = formatted;
        }
        this.renderAllPlayers();
    },

    generateUniqueBotName(roundPickedNames) {
        const digits = "0123456789";
        let candidate = "";
        let guard = 0;
        do {
            let suffix = "";
            for (let i = 0; i < 3; i++) {
                suffix += digits[Math.floor(Math.random() * digits.length)];
            }
            candidate = `****${suffix}`;
            guard++;
        } while (
            (roundPickedNames.includes(candidate) || this.usedBotNames.includes(candidate)) &&
            guard < 80
        );

        roundPickedNames.push(candidate);
        this.usedBotNames.push(candidate);
        if (this.usedBotNames.length > 36) {
            this.usedBotNames = this.usedBotNames.slice(-18);
        }
        return candidate;
    },

    generateUniqueBotAvatar(roundPickedAvatars) {
        const myAvatar = this.players[3] ? this.players[3].avatar : "";
        let candidates = this.botAvatarPool.filter(
            url => url !== myAvatar && !roundPickedAvatars.includes(url) && !this.usedBotAvatars.includes(url)
        );

        if (candidates.length === 0) {
            candidates = this.botAvatarPool.filter(
                url => url !== myAvatar && !roundPickedAvatars.includes(url)
            );
            if (candidates.length === 0) {
                candidates = this.botAvatarPool.filter(url => url !== myAvatar);
            }
            this.usedBotAvatars = [...roundPickedAvatars];
        }

        const picked = candidates[Math.floor(Math.random() * candidates.length)] || this.botAvatarPool[0];
        roundPickedAvatars.push(picked);
        this.usedBotAvatars.push(picked);
        return picked;
    },

    spawnFreshBotsForRound() {
        const range = this.getBotBalanceRange();
        const minFloor = Math.max(Number(this.admittance || 0), range.min);
        const span = Math.max(2000, range.max - range.min);
        const stepSize = Math.max(300, Math.floor(span / 4));

        const roundPickedNames = [];
        const roundPickedAvatars = [];
        const usedDistinctBalances = [];

        [0, 1, 2].forEach((idx, slotIdx) => {
            const bot = this.players[idx];
            bot.name = this.generateUniqueBotName(roundPickedNames);
            bot.avatar = this.generateUniqueBotAvatar(roundPickedAvatars);

            const bandStart = range.min + slotIdx * stepSize;
            const bandEnd = slotIdx === 2 ? range.max : Math.min(range.max, bandStart + stepSize);
            let bal = minFloor;
            let attempts = 0;

            do {
                const raw = bandStart + Math.floor(Math.random() * Math.max(500, bandEnd - bandStart + 1));
                bal = Math.min(range.max, Math.max(minFloor, Math.round(raw / 10) * 10 + (slotIdx * 30 + Math.floor(Math.random() * 90))));
                attempts++;
            } while (usedDistinctBalances.includes(bal) && attempts < 20);

            if (usedDistinctBalances.includes(bal)) {
                bal = Math.min(range.max, bal + (slotIdx + 1) * 170);
            }
            usedDistinctBalances.push(bal);
            bot.balance = bal;
        });

        if (this.players[3]) {
            this.players[3].name = this.getMyDisplayId();
        }
    },

    createScreen() {
        if (this.created) return;

        const el = document.createElement("div");
        el.id = "bullTableScreen";
        el.className = "force-landscape-rotate";

        el.innerHTML = `
            <div class="bt-header-strip">
                <div class="bt-header-left">
                    <button class="bt-back-circle" onclick="BullTableGame.leaveTable()">‹</button>
                    <button class="bt-sound-pill" id="btSoundToggle" onclick="BullTableGame.toggleSound()">🔊 ON</button>
                </div>
                <div class="bt-header-right">
                    <div class="bt-table-no" id="btTableNo">Table Number: 50-1794693674-1000</div>
                    <div class="bt-wallet-pill">
                        <span>🪙</span>
                        <span id="btTopWallet">K0.00</span>
                    </div>
                </div>
            </div>

            <div class="bt-arena-table" id="btArenaTable">
                <div class="bt-player-node bt-pos-top" id="btNode-top"></div>
                <div class="bt-player-node bt-pos-left" id="btNode-left"></div>

                <div class="bt-center-stage" id="btCenterStage"></div>

                <div class="bt-player-node bt-pos-right" id="btNode-right"></div>
                <div class="bt-player-node bt-pos-bottom" id="btNode-bottom"></div>

                <button class="bt-find-match-btn" id="btFindMatchBtn" style="display:none;" onclick="BullTableGame.findNewMatch()">ပွဲရှာရန်</button>
            </div>
        `;

        document.body.appendChild(el);
        this.created = true;
    },

    isRoundInProgress() {
        if (this.lockedOutLowBalance) return false;
        if (this.phase === "showdown" && this.showPayouts) return false;
        return true;
    },

    showRoundNotFinishedModal() {
        BullSound.buzz();
        let modal = document.getElementById("btRoundNotFinishedModal");
        if (!modal) {
            modal = document.createElement("div");
            modal.id = "btRoundNotFinishedModal";
            modal.style.cssText = [
                "position:fixed",
                "inset:0",
                "z-index:999999",
                "display:flex",
                "align-items:center",
                "justify-content:center",
                "background:rgba(0,0,0,0.45)",
                "padding:16px"
            ].join(";");
            modal.innerHTML = `
                <div id="btRoundNotFinishedBox" style="background:linear-gradient(160deg,#1e293b,#0f172a);border:1.5px solid #facc15;border-radius:14px;padding:14px 22px;max-width:300px;text-align:center;color:#fde047;font-size:15px;font-weight:700;box-shadow:0 10px 26px rgba(0,0,0,0.6);">ကစားပွဲမပြီးသေးပါ</div>
            `;
            document.body.appendChild(modal);

            modal.addEventListener("click", function(e) {
                const box = modal.querySelector("#btRoundNotFinishedBox");
                if (box && box.contains(e.target)) {
                    return;
                }
                modal.style.display = "none";
            });
        }
        modal.style.display = "flex";
    },

    getBotBalanceRange() {
        const adm = Number(this.admittance || 0);
        const safeAnte = Math.max(100, Number(this.ante || 200));
        if (adm === 1200 || safeAnte <= 200) {
            return { min: 5000, max: 160000 };
        }
        const tierFactor = safeAnte / 200;
        const minBal = Math.round(160000 * (1 + (tierFactor - 1) * 0.65));
        const maxBal = Math.round(160000 * (1.8 + (tierFactor - 1) * 1.1));
        return { min: minBal, max: maxBal };
    },

    assignRoomBotBalances(forceAll = false) {
        if (forceAll) {
            this.spawnFreshBotsForRound();
            return;
        }
        const range = this.getBotBalanceRange();
        const minFloor = Math.max(Number(this.admittance || 0), range.min);
        [0, 1, 2].forEach(idx => {
            const bot = this.players[idx];
            if (bot.balance < minFloor || bot.balance > range.max) {
                const span = Math.max(1000, range.max - range.min);
                const raw = range.min + Math.floor(Math.random() * (span + 1));
                bot.balance = Math.min(range.max, Math.max(minFloor, Math.round(raw / 100) * 100));
            }
        });
    },

    hasEnoughAdmittance() {
        const bal = this.getCurrentBalanceValue();
        const minReq = Number(this.admittance || 0);
        return bal >= minReq;
    },

    getAllowedSnatchMultipliers() {
        const bal = this.getCurrentBalanceValue();
        const baseReq = Math.max(0, Number(this.admittance || 0));
        const allowed = [];

        [1, 2, 3].forEach(mult => {
            const needed = baseReq * (mult * 3);
            if (bal >= needed) {
                allowed.push(mult);
            }
        });

        return allowed;
    },

    triggerInsufficientBalanceLock() {
        clearInterval(this.timerId);
        this.clearBotTimers();
        this.lockedOutLowBalance = true;
        if (this.isOutsideTable) {
            this.stopBackgroundAutoPlay();
            return;
        }
        BullSound.buzz();

        const msg = document.getElementById("insufficientTextMsg");
        const modal = document.getElementById("insufficientModal");
        if (msg) {
            msg.textContent = `လက်ကျန်ငွေမလုံလောက်ပါ (${this.roomName} အခန်းအတွက် အနည်းဆုံး ${this.admittance} လိုအပ်သည်)`;
        }
        if (modal) {
            modal.style.display = "flex";
        }

        const center = document.getElementById("btCenterStage");
        if (center) {
            center.innerHTML = `<div class="bt-matchmaking-box">လက်ကျန်ငွေမလုံလောက်ပါ</div>`;
        }

        const findBtn = document.getElementById("btFindMatchBtn");
        if (findBtn) findBtn.style.display = "none";
    },

    clearBotTimers() {
        this.botTimers.forEach(id => clearTimeout(id));
        this.botTimers = [];
    },

    clearAutoTimers() {
        if (this.autoTimerId) {
            clearInterval(this.autoTimerId);
            this.autoTimerId = null;
        }
        this.autoBotTimers.forEach(id => clearTimeout(id));
        this.autoBotTimers = [];
    },

    stopBackgroundAutoPlay() {
        this.autoFinishingRound = false;
        this.clearAutoTimers();
    },

    toggleSound() {
        BullSound.enabled = !BullSound.enabled;
        const btn = document.getElementById("btSoundToggle");
        if (btn) btn.textContent = BullSound.enabled ? "🔊 ON" : "🔇 OFF";
    },

    formatK(num) {
        return Number(num || 0).toLocaleString("en-US", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        });
    },

    formatShortK(num) {
        const val = Number(num || 0);
        if (val >= 1000) {
            const kVal = Math.floor((val / 1000) * 100) / 100;
            const str = String(kVal);
            if (str.includes(".")) {
                return str.replace(/0+$/, "") + "k";
            }
            return str + ".k";
        }
        return String(Math.round(val));
    },

    syncUserWallet() {
        const me = this.players[3];
        me.name = this.getMyDisplayId();
        const bal = this.getCurrentBalanceValue();
        me.balance = bal;
        const topWallet = document.getElementById("btTopWallet");
        if (topWallet) topWallet.textContent = "K" + this.formatK(bal);
    },

    showDropBanner(text, durationSec = 2) {
        if (this.isOutsideTable) return;
        const arena = document.getElementById("btArenaTable");
        if (!arena) return;

        const old = arena.querySelector(".bt-top-drop-banner");
        if (old) old.remove();

        const banner = document.createElement("div");
        banner.className = "bt-top-drop-banner";
        banner.style.setProperty("--banner-dur", `${durationSec}s`);
        banner.textContent = text;
        arena.appendChild(banner);

        const tId = setTimeout(() => {
            banner.remove();
        }, durationSec * 1000 + 80);
        this.botTimers.push(tId);
    },

    prepareDeck() {
        const suits = ["♠", "♥", "♦", "♣"];
        const deck = [];
        for (let v = 1; v <= 13; v++) {
            for (let s of suits) deck.push({ val: v, suit: s });
        }
        for (let i = deck.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [deck[i], deck[j]] = [deck[j], deck[i]];
        }
        this.players.forEach((p, idx) => {
            p.cards = deck.slice(idx * 5, idx * 5 + 5);
            p.bull = this.evaluateHand(p.cards);
            p.dealtCount = 0;
        });

        this.applyWinRateBias(0.7);
    },

    applyWinRateBias(botWinProb = 0.7) {
        const me = this.players[3];
        const bots = [this.players[0], this.players[1], this.players[2]];
        const botWinsThisRound = Math.random() < botWinProb;

        const scoreHand = (p) => {
            const top = this.getTopCard(p.cards);
            return (p.bull.rank * 1000) + (top.val * 10) + this.getSuitScore(top.suit);
        };

        const myScore = scoreHand(me);
        const bestBot = [...bots].sort((a, b) => scoreHand(b) - scoreHand(a))[0];
        const bestBotScore = scoreHand(bestBot);

        if (botWinsThisRound) {
            if (myScore >= bestBotScore) {
                const lowerBots = bots.filter(b => scoreHand(b) < myScore);
                const targetBot = lowerBots.length > 0
                    ? lowerBots[Math.floor(Math.random() * lowerBots.length)]
                    : bots[0];
                [me.cards, targetBot.cards] = [targetBot.cards, me.cards];
                me.bull = this.evaluateHand(me.cards);
                targetBot.bull = this.evaluateHand(targetBot.cards);
            }
        } else {
            if (bestBotScore >= myScore) {
                const higherBots = bots.filter(b => scoreHand(b) > myScore);
                const targetBot = higherBots.length > 0
                    ? higherBots[Math.floor(Math.random() * higherBots.length)]
                    : bestBot;
                [me.cards, targetBot.cards] = [targetBot.cards, me.cards];
                me.bull = this.evaluateHand(me.cards);
                targetBot.bull = this.evaluateHand(targetBot.cards);
            }
        }
    },

    chooseBotSnatch(bot) {
        const bal = Number(bot.balance || 0);
        const stakeFloor = Math.max(400, this.ante * 6);
        if (bal < stakeFloor) return 0;

        const roll = Math.random();
        if (bal >= 80000) {
            if (roll < 0.30) return 3;
            if (roll < 0.70) return 2;
            if (roll < 0.90) return 1;
            return 0;
        }
        if (bal <= 12000) {
            if (roll < 0.55) return 0;
            if (roll < 0.90) return 1;
            return 2;
        }
        if (roll < 0.30) return 0;
        if (roll < 0.72) return 1;
        if (roll < 0.92) return 2;
        return 3;
    },

    chooseBotBet(bot) {
        const bal = Number(bot.balance || 0);
        const betOpts = [1, 3, 4, 7, 9, 11, 15];
        const riskyMax = bal < 12000 ? 7 : (this.bankerMult >= 3 ? 11 : 15);
        const eligible = betOpts.filter(m => m <= riskyMax);
        const pool = eligible.length > 0 ? eligible : [1, 3];

        const roll = Math.random();
        if (roll < 0.45) {
            return pool[Math.min(pool.length - 1, Math.floor(Math.random() * Math.max(2, Math.ceil(pool.length / 2))))];
        }
        return pool[Math.floor(Math.random() * pool.length)];
    },

    cardRankText(v) {
        if (v === 1) return "A";
        if (v === 11) return "J";
        if (v === 12) return "Q";
        if (v === 13) return "K";
        return String(v);
    },

    getSuitScore(suit) {
        const suitOrder = { "♠": 4, "♥": 3, "♦": 2, "♣": 1 };
        return suitOrder[suit] || 0;
    },

    getTopCard(cards) {
        if (!cards || cards.length === 0) return { val: 0, suit: "" };
        return [...cards].sort((a, b) => {
            if (b.val !== a.val) return b.val - a.val;
            return this.getSuitScore(b.suit) - this.getSuitScore(a.suit);
        })[0];
    },

    doesPlayerBeatBanker(player, banker) {
        if (player.bull.rank !== banker.bull.rank) {
            return player.bull.rank > banker.bull.rank;
        }
        const pTop = this.getTopCard(player.cards);
        const bTop = this.getTopCard(banker.cards);
        if (pTop.val !== bTop.val) {
            return pTop.val > bTop.val;
        }
        return this.getSuitScore(pTop.suit) > this.getSuitScore(bTop.suit);
    },

    evaluateHand(cards) {
        const pts = cards.map(c => (c.val > 10 ? 10 : c.val));
        const sum = pts.reduce((a, b) => a + b, 0);

        for (let i = 0; i < 3; i++) {
            for (let j = i + 1; j < 4; j++) {
                for (let k = j + 1; k < 5; k++) {
                    const three = pts[i] + pts[j] + pts[k];
                    if (three % 10 === 0) {
                        const rem = (sum - three) % 10;
                        const rank = rem === 0 ? 10 : rem;
                        const usedIndices = new Set([i, j, k]);
                        const bullThree = [cards[i], cards[j], cards[k]];
                        const bullRem = cards.filter((_, idx) => !usedIndices.has(idx));
                        return {
                            rank: rank,
                            label: rank === 10 ? "Bull Bull" : `${rank} Bull`,
                            orderedCards: [...bullThree, ...bullRem]
                        };
                    }
                }
            }
        }
        return { rank: 0, label: "No Bull", orderedCards: [...cards] };
    },

    getBullMultiplier(rank) {
        if (rank === 10) return 3;
        if (rank === 9 || rank === 8 || rank === 7) return 2;
        return 1;
    },

    animateSevenCoinsRow(fromPlayerId, toPlayerId, laneOffset = 0, durationMs = 2000) {
        if (this.isOutsideTable) return;
        const arena = document.getElementById("btArenaTable");
        const fromRing = document.querySelector(`#btNode-${fromPlayerId} .bt-avatar-ring`);
        const toRing = document.querySelector(`#btNode-${toPlayerId} .bt-avatar-ring`);
        if (!arena || !fromRing || !toRing) return;

        const aRect = arena.getBoundingClientRect();
        const fRect = fromRing.getBoundingClientRect();
        const tRect = toRing.getBoundingClientRect();

        const startX = fRect.left - aRect.left + fRect.width / 2 - 6.5;
        const startY = fRect.top - aRect.top + fRect.height / 2 - 6.5 + laneOffset;
        const endX = tRect.left - aRect.left + tRect.width / 2 - 6.5;
        const endY = tRect.top - aRect.top + tRect.height / 2 - 6.5 + laneOffset;

        const coinCount = 7;
        const totalMs = Math.max(800, Number(durationMs || 2000));
        const stepGap = Math.floor((totalMs * 0.45) / coinCount);
        const travelMs = Math.max(450, totalMs - stepGap * (coinCount - 1));

        for (let i = 0; i < coinCount; i++) {
            const tId = setTimeout(() => {
                const coin = document.createElement("div");
                coin.className = "bt-flying-coin";
                coin.style.left = startX + "px";
                coin.style.top = startY + "px";
                coin.style.transition = `left ${travelMs}ms ease-out, top ${travelMs}ms ease-out, opacity 0.2s ease`;
                arena.appendChild(coin);

                requestAnimationFrame(() => {
                    coin.style.left = endX + "px";
                    coin.style.top = endY + "px";
                });

                const fadeId = setTimeout(() => {
                    coin.style.opacity = "0";
                    const rmId = setTimeout(() => coin.remove(), 220);
                    this.botTimers.push(rmId);
                }, Math.max(200, travelMs - 200));

                this.botTimers.push(fadeId);
            }, i * stepGap);

            this.botTimers.push(tId);
        }
    },

    findNewMatch() {
        this.isOutsideTable = false;
        this.stopBackgroundAutoPlay();
        this.syncUserWallet();
        if (!this.hasEnoughAdmittance()) {
            this.triggerInsufficientBalanceLock();
            return;
        }

        BullSound.next();
        clearInterval(this.timerId);
        this.clearBotTimers();

        const findBtn = document.getElementById("btFindMatchBtn");
        if (findBtn) findBtn.style.display = "none";

        const arena = document.getElementById("btArenaTable");
        if (arena) {
            const oldOverlay = arena.querySelector(".bt-matchmaking-overlay");
            if (oldOverlay) oldOverlay.remove();

            const mmBox = document.createElement("div");
            mmBox.className = "bt-matchmaking-overlay";
            mmBox.textContent = "ကစားပွဲရှာဖွေနေပါသည်";
            arena.appendChild(mmBox);
        }

        const waitChoices = [2000, 3000, 5000];
        const waitMs = waitChoices[Math.floor(Math.random() * waitChoices.length)];

        const tId = setTimeout(() => {
            const arenaEl = document.getElementById("btArenaTable");
            if (arenaEl) {
                const mmBox = arenaEl.querySelector(".bt-matchmaking-overlay");
                if (mmBox) mmBox.remove();
            }

            this.syncUserWallet();
            if (!this.hasEnoughAdmittance()) {
                this.triggerInsufficientBalanceLock();
                return;
            }

            this.roundCounter += 4;
            const tableNo = document.getElementById("btTableNo");
            if (tableNo) {
                tableNo.textContent = `Table Number: 50-1794693674-${this.roundCounter}`;
            }

            this.spawnFreshBotsForRound();
            this.startSnatchPhase(true);
        }, waitMs);

        this.botTimers.push(tId);
    },

    startSnatchPhase(showStartBanner = false) {
        this.isOutsideTable = false;
        this.stopBackgroundAutoPlay();
        this.syncUserWallet();
        if (!this.hasEnoughAdmittance()) {
            this.triggerInsufficientBalanceLock();
            return;
        }

        clearInterval(this.timerId);
        this.clearBotTimers();

        this.lockedOutLowBalance = false;
        this.phase = "snatch";
        this.timeLeft = 7;
        this.revealedPlayers = [];
        this.showPayouts = false;

        const findBtn = document.getElementById("btFindMatchBtn");
        if (findBtn) findBtn.style.display = "none";

        this.players.forEach(p => {
            p.snatchMult = null;
            p.betMult = null;
            p.completed = false;
            p.dealtCount = 0;
            p.cards = [];
            p.pnl = null;
        });

        this.renderAllPlayers();
        this.renderCenterControls();

        if (showStartBanner) {
            this.showDropBanner("ကစားပွဲစတင်ပါပြီ", 1);
        }

        [0, 1, 2].forEach(idx => {
            const humanLikeDelay = 900 + Math.floor(Math.random() * 4800);
            const tId = setTimeout(() => {
                if (this.phase !== "snatch") return;
                if (this.players[idx].snatchMult === null) {
                    this.players[idx].snatchMult = this.chooseBotSnatch(this.players[idx]);
                    this.renderAllPlayers();
                    this.checkSnatchAllDone();
                }
            }, humanLikeDelay);
            this.botTimers.push(tId);
        });

        this.timerId = setInterval(() => {
            this.timeLeft--;
            if (this.timeLeft > 0 && this.timeLeft <= 4) BullSound.tick();

            if (this.timeLeft <= 0) {
                clearInterval(this.timerId);
                this.players.forEach(p => {
                    if (p.snatchMult === null) p.snatchMult = 0;
                });
                this.finalizeBanker();
            } else {
                this.renderCenterControls();
            }
        }, 1000);
    },

    selectMySnatch(mult) {
        if (this.phase !== "snatch" || this.lockedOutLowBalance) return;
        if (mult > 0) {
            const allowedMults = this.getAllowedSnatchMultipliers();
            if (!allowedMults.includes(mult)) return;
        }
        this.players[3].snatchMult = mult;
        this.renderAllPlayers();
        this.renderCenterControls();
        this.checkSnatchAllDone();
    },

    checkSnatchAllDone() {
        if (this.players.every(p => p.snatchMult !== null)) {
            clearInterval(this.timerId);
            const tId = setTimeout(() => this.finalizeBanker(), 450);
            this.botTimers.push(tId);
        }
    },

    finalizeBanker(skipStartBet = false) {
        let maxSnatch = Math.max(...this.players.map(p => p.snatchMult));
        let candidates = this.players
            .map((p, idx) => ({ p, idx }))
            .filter(item => item.p.snatchMult === maxSnatch);

        candidates.sort((a, b) => b.p.balance - a.p.balance);
        this.bankerIndex = candidates[0].idx;
        this.bankerMult = maxSnatch > 0 ? maxSnatch : 1;
        this.players[this.bankerIndex].snatchMult = this.bankerMult;

        if (!skipStartBet) {
            this.startBetPhase();
        }
    },

    startBetPhase() {
        clearInterval(this.timerId);
        this.clearBotTimers();

        this.phase = "bet";
        this.timeLeft = 7;

        this.renderAllPlayers();
        this.renderCenterControls();

        [0, 1, 2].forEach(idx => {
            if (idx === this.bankerIndex) return;
            const humanLikeDelay = 850 + Math.floor(Math.random() * 4800);
            const tId = setTimeout(() => {
                if (this.phase !== "bet") return;
                if (this.players[idx].betMult === null) {
                    this.players[idx].betMult = this.chooseBotBet(this.players[idx]);
                    this.renderAllPlayers();
                    this.checkBetAllDone();
                }
            }, humanLikeDelay);
            this.botTimers.push(tId);
        });

        this.timerId = setInterval(() => {
            this.timeLeft--;
            if (this.timeLeft > 0 && this.timeLeft <= 4) BullSound.tick();

            if (this.timeLeft <= 0) {
                clearInterval(this.timerId);
                this.players.forEach((p, idx) => {
                    if (idx !== this.bankerIndex && p.betMult === null) {
                        p.betMult = 1;
                    }
                });
                this.startDealingPhase();
            } else {
                this.renderCenterControls();
            }
        }, 1000);
    },

    selectMyBet(mult) {
        if (this.phase !== "bet" || this.bankerIndex === 3 || this.lockedOutLowBalance) return;
        this.players[3].betMult = mult;
        this.renderAllPlayers();
        this.renderCenterControls();
        this.checkBetAllDone();
    },

    checkBetAllDone() {
        const nonBankers = this.players.filter((_, idx) => idx !== this.bankerIndex);
        if (nonBankers.every(p => p.betMult !== null)) {
            clearInterval(this.timerId);
            const tId = setTimeout(() => this.startDealingPhase(), 450);
            this.botTimers.push(tId);
        }
    },

    startDealingPhase() {
        clearInterval(this.timerId);
        this.clearBotTimers();

        this.phase = "dealing";
        this.prepareDeck();
        this.renderAllPlayers();
        this.renderCenterControls();

        const totalSteps = 20;
        const stepInterval = 4000 / totalSteps;

        for (let s = 0; s < totalSteps; s++) {
            const tId = setTimeout(() => {
                if (this.phase !== "dealing") return;
                const pIdx = s % 4;
                if (this.players[pIdx].dealtCount < 5) {
                    this.players[pIdx].dealtCount++;
                    BullSound.deal();
                    this.renderAllPlayers();
                }

                if (s === totalSteps - 1) {
                    const nextId = setTimeout(() => {
                        this.startPeekPhase();
                    }, 220);
                    this.botTimers.push(nextId);
                }
            }, s * stepInterval);

            this.botTimers.push(tId);
        }
    },

    startPeekPhase() {
        clearInterval(this.timerId);
        this.clearBotTimers();

        this.phase = "peek";
        this.timeLeft = 9;
        BullSound.flip();

        this.renderAllPlayers();
        this.renderCenterControls();

        [0, 1, 2].forEach(idx => {
            const randomDoneMs = 1200 + Math.floor(Math.random() * 6300);
            const tId = setTimeout(() => {
                if (this.phase !== "peek") return;
                this.players[idx].completed = true;
                this.renderAllPlayers();
                this.checkPeekAllDone();
            }, randomDoneMs);
            this.botTimers.push(tId);
        });

        this.timerId = setInterval(() => {
            this.timeLeft--;
            if (this.timeLeft > 0 && this.timeLeft <= 4) BullSound.tick();

            if (this.timeLeft <= 0) {
                clearInterval(this.timerId);
                this.players.forEach(p => { p.completed = true; });
                this.startShowdown();
            } else {
                this.renderCenterControls();
            }
        }, 1000);
    },

    confirmMyCards() {
        if (this.phase !== "peek" || this.lockedOutLowBalance) return;
        BullSound.flip();
        this.players[3].completed = true;
        this.renderAllPlayers();
        this.renderCenterControls();
        this.checkPeekAllDone();
    },

    tryOkCards() {
        if (this.phase !== "peek" || this.lockedOutLowBalance) return;
        const me = this.players[3];
        if (!me.bull || me.bull.rank <= 0) {
            BullSound.buzz();
            if (navigator.vibrate) {
                try { navigator.vibrate(220); } catch (e) {}
            }
            const node = document.getElementById("btNode-bottom");
            if (node) {
                node.classList.remove("bt-shake-error");
                void node.offsetWidth;
                node.classList.add("bt-shake-error");
            }
            return;
        }
        this.confirmMyCards();
    },

    checkPeekAllDone() {
        if (this.players.every(p => p.completed)) {
            clearInterval(this.timerId);
            const tId = setTimeout(() => this.startShowdown(), 450);
            this.botTimers.push(tId);
        }
    },

    startShowdown(instantAuto = false) {
        clearInterval(this.timerId);
        this.clearBotTimers();

        this.phase = "showdown";
        this.revealedPlayers = [];
        this.showPayouts = false;

        const banker = this.players[this.bankerIndex];
        let bankerNet = 0;
        let bankerWonAll = true;
        const winners = [];
        const losers = [];

        this.players.forEach((p, idx) => {
            if (idx === this.bankerIndex) return;

            const playerBetMult = p.betMult || 1;
            const baseStake = this.ante * this.bankerMult * playerBetMult;

            if (this.doesPlayerBeatBanker(p, banker)) {
                bankerWonAll = false;
                const bullMult = this.getBullMultiplier(p.bull.rank);
                const grossWin = baseStake * bullMult;
                const netWin = Math.round(grossWin * 0.95);
                p.pnl = netWin;
                bankerNet -= grossWin;
                winners.push(p);
            } else {
                const bullMult = this.getBullMultiplier(banker.bull.rank);
                const grossLoss = baseStake * bullMult;
                p.pnl = -grossLoss;
                bankerNet += Math.round(grossLoss * 0.95);
                losers.push(p);
            }
        });

        banker.pnl = bankerNet;

        const nonBankerIndices = [0, 1, 2, 3].filter(idx => idx !== this.bankerIndex);
        for (let i = nonBankerIndices.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [nonBankerIndices[i], nonBankerIndices[j]] = [nonBankerIndices[j], nonBankerIndices[i]];
        }

        const revealOrder = [...nonBankerIndices, this.bankerIndex];

        if (instantAuto) {
            this.revealedPlayers = [...revealOrder];
            this.finishSettlement(banker, bankerNet, bankerWonAll, winners, losers);
            return;
        }

        this.renderAllPlayers();
        this.renderCenterControls();

        revealOrder.forEach((pIdx, step) => {
            const tId = setTimeout(() => {
                BullSound.flip();
                this.revealedPlayers.push(pIdx);
                this.renderAllPlayers();
                BullSound.shoutBull(this.players[pIdx].bull.label);

                if (step === revealOrder.length - 1) {
                    const settleId = setTimeout(() => {
                        this.finishSettlement(banker, bankerNet, bankerWonAll, winners, losers);
                    }, 420);
                    this.botTimers.push(settleId);
                }
            }, step * 620);
            this.botTimers.push(tId);
        });
    },

    finishSettlement(banker, bankerNet, bankerWonAll, winners, losers) {
        this.showPayouts = true;

        this.players.forEach(p => {
            if (p.pnl !== null) {
                p.balance = Math.max(0, p.balance + p.pnl);
            }
        });

        const me = this.players[3];
        const prevBal = this.getCurrentBalanceValue();
        const updatedBal = this.setCurrentBalanceValue(prevBal + (me.pnl || 0));
        me.balance = updatedBal;
        if (typeof saveUserData === "function") {
            try { saveUserData(); } catch (e) {}
        }
        if (typeof updateUnitsDisplay === "function") {
            try { updateUnitsDisplay(); } catch (e) {}
        }
        this.syncUserWallet();

        const bankerLostAll = winners.length === 3;

        if (bankerLostAll) {
            const lanes = [-14, 0, 14];
            winners.forEach((wPlayer, idx) => {
                this.animateSevenCoinsRow(banker.id, wPlayer.id, lanes[idx % lanes.length], 2000);
            });
        } else {
            const loseLanes = [-10, 0, 10];
            losers.forEach((lPlayer, idx) => {
                this.animateSevenCoinsRow(lPlayer.id, banker.id, loseLanes[idx % loseLanes.length], 2000);
            });

            winners.forEach((wPlayer, idx) => {
                const delayAfterLose = losers.length > 0 ? 350 : 0;
                const tId = setTimeout(() => {
                    this.animateSevenCoinsRow(banker.id, wPlayer.id, (idx - 1) * 12, 2000);
                }, delayAfterLose);
                this.botTimers.push(tId);
            });
        }

        const iWonRound = (this.bankerIndex === 3 && bankerNet > 0) || (this.bankerIndex !== 3 && (me.pnl || 0) > 0);

        if (iWonRound) {
            BullSound.win();
            this.showDropBanner("သင်အနိုင်ရရှိပါသည်", 2);
        } else if (bankerWonAll && this.bankerIndex !== 3) {
            BullSound.lose();
            this.showDropBanner("လုပ်ငန်းရှင်များအားလုံးကို အနိုင်ယူလိုက်ပါပြီ", 2);
        } else if ((me.pnl || 0) < 0) {
            BullSound.lose();
        }

        this.renderAllPlayers();
        this.renderCenterControls();

        if (!this.hasEnoughAdmittance()) {
            const lockId = setTimeout(() => {
                this.triggerInsufficientBalanceLock();
            }, 900);
            this.botTimers.push(lockId);
            return;
        }

        const findBtn = document.getElementById("btFindMatchBtn");
        if (findBtn) findBtn.style.display = "block";
    },

    renderCenterControls() {
        const center = document.getElementById("btCenterStage");
        if (!center) return;

        if (this.lockedOutLowBalance) {
            center.innerHTML = `<div class="bt-matchmaking-box">လက်ကျန်ငွေမလုံလောက်ပါ</div>`;
            return;
        }

        if (this.phase === "dealing") {
            center.innerHTML = `<div class="bt-wait-pill">ဖဲဝေနေပါသည်...</div>`;
            return;
        }

        if (this.phase === "snatch") {
            const alreadySnatched = this.players[3].snatchMult !== null;
            const allowedMults = this.getAllowedSnatchMultipliers();
            const multButtonsHtml = allowedMults
                .map(m => `<button class="bt-btn-gold" onclick="BullTableGame.selectMySnatch(${m})">${m}x</button>`)
                .join("");

            const btnsHtml = alreadySnatched
                ? `<div class="bt-wait-pill">အခြားကစားသမားများ ဒိုင်လုနေသည်ကို စောင့်ပါ...</div>`
                : `
                    <div class="bt-action-row">
                        <button class="bt-btn-nonsnatch" onclick="BullTableGame.selectMySnatch(0)">Nobull</button>
                        ${multButtonsHtml}
                    </div>
                `;
            center.innerHTML = `
                <div class="bt-alarm-clock">${this.timeLeft}</div>
                <div class="bt-ante-label">Ante : ${this.ante}</div>
                ${btnsHtml}
            `;
        } else if (this.phase === "bet") {
            const isBanker = this.bankerIndex === 3;
            const alreadyBet = this.players[3].betMult !== null;
            let bodyHtml = "";

            if (isBanker) {
                bodyHtml = "";
            } else if (alreadyBet) {
                bodyHtml = `<div class="bt-wait-pill">ထိုးကြေး ${this.players[3].betMult}x</div>`;
            } else {
                const mults = [1, 3, 4, 7, 9, 11, 15];
                bodyHtml = `
                    <div class="bt-action-row">
                        ${mults.map(m => `<button class="bt-btn-orange-bet" onclick="BullTableGame.selectMyBet(${m})">${m}x</button>`).join("")}
                    </div>
                `;
            }

            center.innerHTML = `
                <div class="bt-alarm-clock">${this.timeLeft}</div>
                <div class="bt-ante-label">Ante : ${this.ante} (ဒိုင် ${this.bankerMult}x)</div>
                ${bodyHtml}
            `;
        } else if (this.phase === "peek") {
            const waitMsg = this.players[3].completed
                ? `<div class="bt-wait-pill">! အခြားကစားသမားများ စောင့်နေပါသည်</div>`
                : `<div class="bt-wait-pill">ပြီးပြီ / ဖြစ်တယ် ရွေးပါ</div>`;

            center.innerHTML = `
                <div class="bt-alarm-clock">${this.timeLeft}</div>
                <div class="bt-ante-label">Ante : ${this.ante}</div>
                ${waitMsg}
            `;
        } else if (this.phase === "showdown") {
            center.innerHTML = `
                <div class="bt-ante-label" style="font-size:13px;">Ante : ${this.ante}</div>
            `;
        }
    },

    renderAllPlayers() {
        this.players.forEach((p, idx) => {
            const node = document.getElementById(`btNode-${p.id}`);
            if (!node) return;

            const isMe = idx === 3;
            const displayId = isMe ? this.getMyDisplayId() : p.name;
            const displayBal = isMe ? this.getCurrentBalanceValue() : p.balance;
            const isBanker = (this.phase === "bet" || this.phase === "dealing" || this.phase === "peek" || this.phase === "showdown") && idx === this.bankerIndex;
            const isRevealed = this.phase === "showdown" && this.revealedPlayers.includes(idx);

            let statusText = "";
            if (this.phase === "snatch" && p.snatchMult !== null) {
                statusText = p.snatchMult === 0 ? "Nobull" : `Claim ${p.snatchMult}x`;
            } else if (this.phase === "bet" || this.phase === "dealing" || this.phase === "peek" || this.phase === "showdown") {
                if (isBanker) {
                    statusText = `Claim ${this.bankerMult}x`;
                } else if (p.betMult !== null) {
                    statusText = `Bet ${p.betMult}x`;
                }
            }

            let pnlHtml = "";
            if (this.phase === "showdown" && this.showPayouts && p.pnl !== null) {
                if (p.pnl >= 0) {
                    pnlHtml = `<div class="bt-float-pnl win-gold">+K${p.pnl.toLocaleString()}</div>`;
                } else {
                    pnlHtml = `<div class="bt-float-pnl lose-silver">-K${Math.abs(p.pnl).toLocaleString()}</div>`;
                }
            }

            let handHtml = "";
            if (this.phase === "dealing") {
                const dealtCards = p.cards.slice(0, p.dealtCount).map(() => `<div class="bt-poker-card back"></div>`).join("");
                handHtml = `
                    <div class="bt-hand-wrapper">
                        <div class="bt-cards-strip">${dealtCards}</div>
                    </div>
                `;
            } else if (this.phase === "peek" || this.phase === "showdown") {
                const showFace = isRevealed || (this.phase === "peek" && isMe && !p.completed);
                const displayCards = (isRevealed && p.bull && p.bull.rank > 0 && Array.isArray(p.bull.orderedCards))
                    ? p.bull.orderedCards
                    : p.cards;

                const cardsStr = displayCards.map(c => {
                    if (!showFace) return `<div class="bt-poker-card back"></div>`;
                    const isRed = c.suit === "♥" || c.suit === "♦";
                    return `<div class="bt-poker-card ${isRed ? "red" : ""}"><span>${this.cardRankText(c.val)}</span><span>${c.suit}</span></div>`;
                }).join("");

                let overlayStr = "";
                if (this.phase === "peek" && p.completed) {
                    overlayStr = `<div class="bt-complete-pill">ပြီးပြီ</div>`;
                } else if (isRevealed) {
                    overlayStr = `<div class="bt-purple-bull-ribbon">${p.bull.label}</div>`;
                }

                const sideBtns = (isMe && this.phase === "peek" && !p.completed)
                    ? `
                        <div class="bt-my-side-btns">
                            <button class="bt-btn-done" onclick="BullTableGame.confirmMyCards()">ပြီးပြီ</button>
                            <button class="bt-btn-ok" onclick="BullTableGame.tryOkCards()">ဖြစ်တယ်</button>
                        </div>
                    `
                    : "";

                handHtml = `
                    <div class="bt-hand-wrapper">
                        <div class="bt-cards-strip">${cardsStr}</div>
                        ${overlayStr}
                    </div>
                    ${sideBtns}
                `;
            }

            const avatarHtml = `
                <div class="bt-avatar-box">
                    ${pnlHtml}
                    <div class="bt-avatar-ring">
                        <img src="${p.avatar}" alt="${displayId}">
                        ${isBanker ? `<div class="bt-banker-crown">B</div>` : ""}
                    </div>
                    <div class="bt-player-plate">
                        <div class="bt-p-name">${displayId}</div>
                        <div class="bt-p-bal">${this.formatShortK(displayBal)}</div>
                    </div>
                    <div class="bt-p-status-tag">${statusText}</div>
                </div>
            `;

            if (p.id === "right") {
                node.innerHTML = handHtml + avatarHtml;
            } else {
                node.innerHTML = avatarHtml + handHtml;
            }
        });
    },

    openTable(roomName, admittanceAmt, anteAmt) {
        this.isOutsideTable = false;
        this.stopBackgroundAutoPlay();
        autoRotatePhoneLandscape();
        this.createScreen();
        this.roomName = roomName;
        this.admittance = Number(admittanceAmt || 0);
        this.ante = Number(anteAmt || 200);
        this.lockedOutLowBalance = false;

        this.syncUserWallet();
        if (!this.hasEnoughAdmittance()) {
            this.triggerInsufficientBalanceLock();
            return;
        }

        this.assignRoomBotBalances(true);

        const lobbyScreen = document.getElementById("bullBullGameScreen");
        if (lobbyScreen) lobbyScreen.style.display = "none";

        const tableScreen = document.getElementById("bullTableScreen");
        if (tableScreen) tableScreen.style.display = "flex";

        this.startSnatchPhase(true);
    },

    leaveTable() {
        if (this.isRoundInProgress()) {
            this.showRoundNotFinishedModal();
            return;
        }

        clearInterval(this.timerId);
        this.clearBotTimers();
        this.stopBackgroundAutoPlay();
        this.isOutsideTable = true;

        const tableScreen = document.getElementById("bullTableScreen");
        if (tableScreen) tableScreen.style.display = "none";

        const lobbyScreen = document.getElementById("bullBullGameScreen");
        if (lobbyScreen) lobbyScreen.style.display = "flex";

        if (typeof updateUnitsDisplay === "function") {
            try { updateUnitsDisplay(); } catch (e) {}
        }
    }
};

enterBullBullRoom = function(roomName, admittanceAmt, anteAmt) {
    BullTableGame.isOutsideTable = false;
    BullTableGame.stopBackgroundAutoPlay();
    autoRotatePhoneLandscape();
    const bal = BullTableGame.getCurrentBalanceValue();
    if (bal < admittanceAmt) {
        const msg = document.getElementById("insufficientTextMsg");
        const modal = document.getElementById("insufficientModal");
        if (msg) {
            msg.textContent = `လက်ကျန်ငွေမလုံလောက်ပါ (${roomName} အခန်းအတွက် အနည်းဆုံး ${admittanceAmt} လိုအပ်သည်)`;
        }
        if (modal) {
            modal.style.display = "flex";
        }
        return;
    }
    BullTableGame.openTable(roomName, admittanceAmt, anteAmt);
};

/* =========================================================
   BULL BULL LOBBY FIX: BACK BUTTON + BULL1.PNG ROOM IMAGES + ROUND FIT
========================================================= */

function backToMainGamesLobby() {
    try {
        if (window.BullTableGame && BullTableGame.isRoundInProgress()) {
            BullTableGame.showRoundNotFinishedModal();
            return;
        }
        if (window.BullTableGame) {
            clearInterval(BullTableGame.timerId);
            BullTableGame.clearBotTimers();
            BullTableGame.stopBackgroundAutoPlay();
            BullTableGame.isOutsideTable = true;
        }
    } catch (e) {}

    const tableScreen = document.getElementById("bullTableScreen");
    if (tableScreen) tableScreen.style.display = "none";

    const bullLobby = document.getElementById("bullBullGameScreen");
    if (bullLobby) bullLobby.style.display = "none";

    const mainCandidates = [
        "mainLobbyScreen",
        "gameLobbyScreen",
        "lobbyScreen",
        "homeScreen",
        "mainScreen"
    ];
    let shown = false;
    for (const id of mainCandidates) {
        const el = document.getElementById(id);
        if (el) {
            el.style.display = el.dataset.origDisplay || "block";
            shown = true;
            break;
        }
    }

    if (!shown) {
        document.querySelectorAll("body > div").forEach(div => {
            const id = (div.id || "").toLowerCase();
            if (
                !id.includes("bull") &&
                !id.includes("modal") &&
                !id.includes("auth") &&
                div.style.display === "none"
            ) {
                div.style.display = "";
            }
        });
    }

    try {
        if (screen.orientation && typeof screen.orientation.unlock === "function") {
            screen.orientation.unlock();
        }
    } catch (e) {}

    if (typeof updateUnitsDisplay === "function") {
        try { updateUnitsDisplay(); } catch (e) {}
    }
}

function getBullRoomImageByCard(card, idx) {
    const mapByName = {
        rookie: "bull1.png/rookie.png",
        amateur: "bull1.png/amateur.png",
        pro: "bull1.png/pro.png",
        star: "bull1.png/star.png",
        winner: "bull1.png/winner.png",
        master: "bull1.png/master.png"
    };
    const orderedPaths = [
        "bull1.png/rookie.png",
        "bull1.png/amateur.png",
        "bull1.png/pro.png",
        "bull1.png/star.png",
        "bull1.png/winner.png",
        "bull1.png/master.png"
    ];

    const rawText = (card.textContent || "").toLowerCase();
    const rawAttr = (card.getAttribute("onclick") || "").toLowerCase();
    const combined = rawText + " " + rawAttr;

    for (const key of Object.keys(mapByName)) {
        if (combined.includes(key)) {
            return mapByName[key];
        }
    }
    return orderedPaths[idx] || "bull1.png/rookie.png";
}

function enhanceBullBullLobbyUI() {
    const bullLobby = document.getElementById("bullBullGameScreen");
    if (!bullLobby) return;

    if (!document.getElementById("bullLobbyFixStyles")) {
        const style = document.createElement("style");
        style.id = "bullLobbyFixStyles";
        style.textContent = `
            #bullBullGameScreen {
                overflow-y: auto !important;
                overflow-x: hidden !important;
                box-sizing: border-box !important;
                padding-bottom: 14px !important;
            }
            #bullBullGameScreen .bb-rooms-grid,
            #bullBullGameScreen [class*="room-grid"],
            #bullBullGameScreen [class*="rooms"] {
                row-gap: 6px !important;
                column-gap: 14px !important;
                align-items: start !important;
                padding-top: 2px !important;
                padding-bottom: 10px !important;
            }
            #bullBullGameScreen [onclick*="enterBullBullRoom"] {
                display: flex !important;
                flex-direction: column !important;
                align-items: center !important;
                justify-content: flex-start !important;
                margin-bottom: 2px !important;
                line-height: 1.15 !important;
            }
            #bullBullGameScreen [onclick*="enterBullBullRoom"] [class*="circle"],
            #bullBullGameScreen [onclick*="enterBullBullRoom"] [class*="avatar"],
            #bullBullGameScreen [onclick*="enterBullBullRoom"] [class*="ring"],
            #bullBullGameScreen [onclick*="enterBullBullRoom"] [class*="icon"],
            #bullBullGameScreen [onclick*="enterBullBullRoom"] > div:first-child {
                border-radius: 50% !important;
                overflow: hidden !important;
            }
            #bullBullGameScreen [onclick*="enterBullBullRoom"] img {
                width: 100% !important;
                height: 100% !important;
                min-width: 64px !important;
                min-height: 64px !important;
                object-fit: cover !important;
                border-radius: 50% !important;
                display: block !important;
            }
            #bullBullGameScreen [onclick*="enterBullBullRoom"] * {
                line-height: 1.15 !important;
            }
        `;
        document.head.appendChild(style);
    }

    Array.from(bullLobby.querySelectorAll("button, div, span, a")).forEach(el => {
        const txt = (el.textContent || "").trim().toLowerCase();
        const id = (el.id || "").toLowerCase();
        const cls = (el.className || "").toString().toLowerCase();
        if (txt === "log" || id.includes("log") || cls.includes("log-btn") || cls.includes("btn-log")) {
            el.style.setProperty("display", "none", "important");
        }
    });

    const roomCards = bullLobby.querySelectorAll('[onclick*="enterBullBullRoom"]');
    roomCards.forEach((card, idx) => {
        const targetImg = getBullRoomImageByCard(card, idx);
        const img = card.querySelector("img");
        if (img && targetImg) {
            if (img.getAttribute("src") !== targetImg) {
                img.src = targetImg;
            }
            img.alt = "Bull Bull Room";
            img.style.width = "100%";
            img.style.height = "100%";
            img.style.minWidth = "64px";
            img.style.minHeight = "64px";
            img.style.objectFit = "cover";
            img.style.borderRadius = "50%";
            img.style.display = "block";

            if (img.parentElement) {
                img.parentElement.style.borderRadius = "50%";
                img.parentElement.style.overflow = "hidden";
            }
        }
    });

    const allCandidates = Array.from(bullLobby.querySelectorAll("button, div, span, a, i, img"));
    allCandidates.forEach(el => {
        const rect = el.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) return;

        const txt = (el.textContent || "").trim().toLowerCase();
        const oc = (el.getAttribute("onclick") || "").toLowerCase();
        const cls = (el.className || "").toString().toLowerCase();

        const isLeftLowerCorner =
            rect.left < window.innerWidth * 0.45 &&
            rect.top > window.innerHeight * 0.45;

        const isBackLike =
            txt === "back" ||
            txt === "‹" ||
            txt === "<" ||
            txt === "←" ||
            cls.includes("back") ||
            oc.includes("back") ||
            oc.includes("lobby") ||
            oc.includes("leave");

        if (isBackLike || (isLeftLowerCorner && rect.width <= 90 && rect.height <= 65 && txt !== "log")) {
            el.style.cursor = "pointer";
            el.onclick = function(e) {
                e.preventDefault();
                e.stopPropagation();
                backToMainGamesLobby();
            };
        }
    });

    let cornerBackBtn = document.getElementById("bullLeftCornerBackBtn");
    if (!cornerBackBtn) {
        cornerBackBtn = document.createElement("button");
        cornerBackBtn.id = "bullLeftCornerBackBtn";
        cornerBackBtn.type = "button";
        cornerBackBtn.textContent = "‹ Back";
        cornerBackBtn.style.cssText = [
            "position:fixed",
            "left:14px",
            "bottom:12px",
            "z-index:999",
            "padding:6px 14px",
            "border-radius:999px",
            "border:1.5px solid rgba(255, 215, 100, 0.85)",
            "background:rgba(15,23,42,0.88)",
            "color:#ffd86b",
            "font-size:13px",
            "font-weight:700",
            "cursor:pointer",
            "box-shadow:0 4px 12px rgba(0,0,0,0.45)"
        ].join(";");
        cornerBackBtn.onclick = function(e) {
            e.preventDefault();
            e.stopPropagation();
            backToMainGamesLobby();
        };
        bullLobby.appendChild(cornerBackBtn);
    }
    cornerBackBtn.style.display = "inline-flex";
    cornerBackBtn.style.alignItems = "center";
    cornerBackBtn.style.justifyContent = "center";
}

const bullLobbyObserver = new MutationObserver(() => {
    const bullLobby = document.getElementById("bullBullGameScreen");
    if (bullLobby && bullLobby.style.display !== "none") {
        enhanceBullBullLobbyUI();
    }
});

if (document.body) {
    bullLobbyObserver.observe(document.body, {
        attributes: true,
        subtree: true,
        attributeFilter: ["style", "class"]
    });
    enhanceBullBullLobbyUI();
}

/* =========================================================
   YD 245 ဖဲဂိမ်းများ FIX: BAR BACK + PURPLE LABEL + SHANKOE MEE
========================================================= */

function openShanKoeMeeGame() {
    try {
        if (window.BullTableGame) {
            clearInterval(BullTableGame.timerId);
            BullTableGame.clearBotTimers();
            BullTableGame.stopBackgroundAutoPlay();
            BullTableGame.isOutsideTable = true;
        }
    } catch (e) {}

    const hideIds = ["bullTableScreen", "bullBullGameScreen", "yd245CardLobby", "cardGameLobby"];
    hideIds.forEach(id => {
        const el = document.getElementById(id);
        if (el) el.style.display = "none";
    });

    const backBtn = document.getElementById("yd245BarBackBtn");
    if (backBtn) backBtn.style.display = "none";

    // shankoemee.js ထဲမှာ ရှိနိုင်တဲ့ entry function / screen name များကို အစီအစဉ်လိုက် စမ်းဖွင့်ခြင်း
    const fnCandidates = [
        "openShanKoeMeeTable",
        "startShanKoeMeeGame",
        "enterShanKoeMeeRoom",
        "openShanKoeMee",
        "startShanKoeMee",
        "initShanKoeMee"
    ];

    for (const fnName of fnCandidates) {
        if (typeof window[fnName] === "function") {
            window[fnName]();
            return;
        }
    }

    if (window.ShanKoeMeeGame) {
        const obj = window.ShanKoeMeeGame;
        for (const m of ["openTable", "startGame", "open", "init", "show"]) {
            if (typeof obj[m] === "function") {
                obj[m]();
                return;
            }
        }
    }

    const screenCandidates = [
        "shanKoeMeeScreen",
        "shanKoeMeeTableScreen",
        "shanKoeMeeGameScreen",
        "skmGameScreen",
        "skmTableScreen"
    ];

    for (const id of screenCandidates) {
        const el = document.getElementById(id);
        if (el) {
            el.style.display = "flex";
            return;
        }
    }

    // အကယ်၍ shankoemee.js ထဲမှာ ဖွင့်တဲ့ function/screen အမည် ကိုယ်ပိုင်နာမည်ဖြစ်နေရင် အသိပေးရန်
    console.warn("shankoemee.js entry function/screen not found. Hook your start function inside openShanKoeMeeGame().");
}

function goToGamesMainScreen() {
    try {
        if (window.BullTableGame && BullTableGame.isRoundInProgress()) {
            BullTableGame.showRoundNotFinishedModal();
            return;
        }
        if (window.BullTableGame) {
            clearInterval(BullTableGame.timerId);
            BullTableGame.clearBotTimers();
            BullTableGame.stopBackgroundAutoPlay();
            BullTableGame.isOutsideTable = true;
        }
    } catch (e) {}

    const hideIds = [
        "bullTableScreen",
        "bullBullGameScreen",
        "yd245CardLobby",
        "cardGameLobby",
        "shanKoeMeeScreen",
        "shanKoeMeeTableScreen",
        "shanKoeMeeGameScreen",
        "skmGameScreen",
        "skmTableScreen"
    ];
    hideIds.forEach(id => {
        const el = document.getElementById(id);
        if (el) el.style.display = "none";
    });

    const mainScreenIds = [
        "mainGamesScreen",
        "gamesMainScreen",
        "mainLobbyScreen",
        "gameLobbyScreen",
        "lobbyScreen",
        "homeScreen",
        "mainScreen"
    ];

    let opened = false;
    for (const id of mainScreenIds) {
        const el = document.getElementById(id);
        if (el) {
            el.style.display = el.dataset.origDisplay || "block";
            opened = true;
            break;
        }
    }

    if (!opened) {
        document.querySelectorAll("body > div").forEach(div => {
            const idLower = (div.id || "").toLowerCase();
            if (
                !idLower.includes("bull") &&
                !idLower.includes("shan") &&
                !idLower.includes("skm") &&
                !idLower.includes("modal") &&
                !idLower.includes("auth") &&
                !idLower.includes("login") &&
                div.style.display === "none"
            ) {
                div.style.display = "";
            }
        });
    }

    try {
        if (screen.orientation && typeof screen.orientation.unlock === "function") {
            screen.orientation.unlock();
        }
    } catch (e) {}

    if (typeof updateUnitsDisplay === "function") {
        try { updateUnitsDisplay(); } catch (e) {}
    }
}

function isCardLobbyVisible() {
    const all = Array.from(document.querySelectorAll("div, header, section, span, p, h1, h2, h3"));
    return all.some(el => {
        if (el.id === "bullTableScreen") return false;
        const st = window.getComputedStyle(el);
        if (st.display === "none" || st.visibility === "hidden") return false;
        const r = el.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) return false;
        const t = (el.textContent || "").trim();
        return t === "YD 245 ဖဲဂိမ်းများ" || (t.includes("YD 245") && t.includes("ဖဲဂိမ်း"));
    });
}

function applyExactImagePath(cardEl, titleText, imgPath, onCardClick) {
    if (!cardEl || !imgPath) return;

    const img = cardEl.querySelector("img");
    if (img) {
        img.alt = titleText;
        img.style.width = "100%";
        img.style.height = "100%";
        img.style.objectFit = "cover";
        img.style.display = "block";
        img.style.visibility = "visible";
        img.style.opacity = "1";

        if (img.dataset.ydAppliedPath !== imgPath) {
            img.dataset.ydAppliedPath = imgPath;
            img.src = imgPath;
        }

        const parent = img.parentElement;
        if (parent) {
            parent.style.position = "relative";
            parent.style.overflow = "hidden";

            let badge = parent.querySelector(".yd-card-badge");
            if (!badge) {
                badge = document.createElement("div");
                badge.className = "yd-card-badge";
                parent.appendChild(badge);
            }
            if (badge.textContent !== titleText) {
                badge.textContent = titleText;
            }
        }
    }

    if (typeof onCardClick === "function" && cardEl.dataset.ydClickBound !== "1") {
        cardEl.dataset.ydClickBound = "1";
        cardEl.style.cursor = "pointer";
        cardEl.addEventListener("click", function(e) {
            e.preventDefault();
            e.stopPropagation();
            onCardClick();
        }, true);
    }
}

function syncYD245CardLobby() {
    if (!document.getElementById("yd245CardLobbyFixCSS")) {
        const style = document.createElement("style");
        style.id = "yd245CardLobbyFixCSS";
        style.textContent = `
            .yd-card-badge {
                position: absolute;
                left: 0;
                right: 0;
                bottom: 0;
                width: 100%;
                background: linear-gradient(180deg, #6d28d9 0%, #4c1d95 100%);
                color: #ffffff;
                border-top: 1px solid rgba(250, 204, 21, 0.7);
                border-radius: 0 0 8px 8px;
                padding: 4px 4px;
                font-size: 11px;
                font-weight: 700;
                text-align: center;
                letter-spacing: 0.2px;
                white-space: nowrap;
                overflow: hidden;
                text-overflow: ellipsis;
                pointer-events: none;
                z-index: 6;
                box-shadow: 0 -2px 6px rgba(0, 0, 0, 0.45);
            }
            #yd245BarBackBtn {
                position: fixed;
                top: 46px;
                left: 8px;
                z-index: 99999;
                display: inline-flex;
                align-items: center;
                justify-content: center;
                padding: 4px 9px;
                border-radius: 8px;
                border: 1.5px solid rgba(253, 224, 71, 0.95);
                background: rgba(15, 23, 42, 0.92);
                color: #fde047;
                font-size: 11px;
                font-weight: 800;
                cursor: pointer;
                box-shadow: 0 3px 10px rgba(0, 0, 0, 0.55);
            }
        `;
        document.head.appendChild(style);
    }

    const activeLobby = isCardLobbyVisible();
    let backBtn = document.getElementById("yd245BarBackBtn");

    if (!activeLobby) {
        if (backBtn) backBtn.style.display = "none";
        return;
    }

    if (!backBtn) {
        backBtn = document.createElement("button");
        backBtn.id = "yd245BarBackBtn";
        backBtn.type = "button";
        backBtn.textContent = "Back ⏪";
        backBtn.onclick = function(e) {
            e.preventDefault();
            e.stopPropagation();
            goToGamesMainScreen();
        };
        document.body.appendChild(backBtn);
    }
    backBtn.style.display = "inline-flex";

    const bullBullImg = "bullbull1.png/bullbull1.png";
    const shanKoeMeeImg = "shankoemee1.png/shankoemee1.png";
    const winBullImg = "bull3.png/bull3.png";

    const allCards = Array.from(document.querySelectorAll("div, button, a")).filter(el => {
        if (el.id === "bullTableScreen" || el.id === "yd245BarBackBtn") return false;
        const st = window.getComputedStyle(el);
        if (st.display === "none" || st.visibility === "hidden") return false;
        if (!el.querySelector("img")) return false;
        const r = el.getBoundingClientRect();
        return r.width >= 60 && r.width <= 250 && r.height >= 75 && r.height <= 300;
    });

    const leafCards = allCards.filter(el => {
        return !allCards.some(other => other !== el && el.contains(other));
    });

    leafCards.forEach(card => {
        const t = (card.textContent || "").toLowerCase();
        if (t.includes("bull-bull") || t.includes("bull bull")) {
            applyExactImagePath(card, "Bull-Bull", bullBullImg);
        } else if (t.includes("baccarat") || t.includes("shan koe mee")) {
            applyExactImagePath(card, "Shan Koe Mee", shanKoeMeeImg, openShanKoeMeeGame);
        } else if (t.includes("black jack") || t.includes("blackjack") || t.includes("win bull") || t.includes("အလယ်ပုံဘူကြီး")) {
            applyExactImagePath(card, "Win Bull", winBullImg);
        }
    });
}

const ydCardLobbyObserver = new MutationObserver(() => {
    syncYD245CardLobby();
});

if (document.body) {
    ydCardLobbyObserver.observe(document.body, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ["style", "class"]
    });
    syncYD245CardLobby();
}
  
