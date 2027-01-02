(function () {
    "use strict";

    const USERS_KEY = "yd245_registered_users_v1";
    const SESSION_KEY = "yd245_active_session_v1";
    const STORAGE_MEMBERS = "yd245_agent_members_v1";
    const STORAGE_LOGS = "yd245_admin_logs_v1";
    const INVITE_API_URL =
        window.YD245_INVITE_API_URL || "https://yd245lottery.onrender.com/api/invites/bind";
    const BAL_KEYS = [
        "yd245_wallet_balance_v1",
        "yd245_balance",
        "walletBalance",
        "userBalance",
        "balance"
    ];

    function normalizePhone(rawPhone) {
        return String(rawPhone || "").replace(/[\s\-().+]/g, "").trim();
    }

    function isValidMyanmarPhone(phone) {
        return /^09\d{7,9}$/.test(phone);
    }

    function cleanDigits(val) {
        return String(val || "").replace(/\D/g, "").trim();
    }

    function todayIso() {
        const d = new Date();
        const p = (n) => (n < 10 ? "0" + n : String(n));
        return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate());
    }

    function nowStamp() {
        const d = new Date();
        const p = (n) => (n < 10 ? "0" + n : String(n));
        return (
            todayIso() +
            " " +
            p(d.getHours()) +
            ":" +
            p(d.getMinutes()) +
            ":" +
            p(d.getSeconds())
        );
    }

    function extractInviteFromUrl() {
        try {
            const href = String(window.location.href || "");
            const url = new URL(href);
            const params = url.searchParams;
            const keys = ["invitationCode", "ref", "invite", "inviteCode", "code", "agent", "u"];
            for (const k of keys) {
                const v = (params.get(k) || "").trim();
                if (v) return v;
            }
            const hash = String(window.location.hash || "");
            const m = hash.match(/(?:invitationCode|ref|invite|inviteCode|code|agent)=([^&]+)/i);
            if (m && m[1]) return decodeURIComponent(m[1]).trim();
        } catch (_) {}
        return "";
    }

    function syncInviteToServer(payload) {
        if (!INVITE_API_URL || typeof fetch !== "function") return;
        try {
            fetch(INVITE_API_URL, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
                keepalive: true
            }).catch(() => {});
        } catch (_) {}
    }

    function bindInviteToAgent(newUser, joinType) {
        const rawInvite = String((newUser && newUser.inviteCode) || "").trim();
        const agentId = cleanDigits(rawInvite);
        if (!agentId) return;

        const resolvedJoinType = joinType === "link" ? "link" : "code";
        const memberKey = `${STORAGE_MEMBERS}_${agentId}`;
        let members = [];
        try {
            const parsed = JSON.parse(localStorage.getItem(memberKey) || "null");
            if (Array.isArray(parsed)) {
                members = parsed;
            } else {
                const fallback = JSON.parse(localStorage.getItem(STORAGE_MEMBERS) || "[]");
                members = Array.isArray(fallback) ? fallback : [];
            }
        } catch (_) {
            members = [];
        }

        const memberRecord = {
            id: String(newUser.uid),
            agentId: agentId,
            phone: newUser.phone,
            name: newUser.name,
            inviteCode: rawInvite,
            joinType: resolvedJoinType,
            deposit: 0,
            bet: 0,
            commission: 0,
            firstDeposit: false,
            joinedAt: nowStamp(),
            date: todayIso()
        };

        const exists = members.some((m) => String(m.id) === String(newUser.uid));
        if (!exists) {
            members.unshift(memberRecord);
            localStorage.setItem(memberKey, JSON.stringify(members));
        }

        try {
            const logKey = `${STORAGE_LOGS}_${agentId}`;
            const logs = JSON.parse(localStorage.getItem(logKey) || "[]");
            if (Array.isArray(logs)) {
                logs.unshift({
                    id: "inv_" + Date.now() + "_" + Math.floor(Math.random() * 1000),
                    type: "INVITE",
                    title: resolvedJoinType === "link" ? "အင်ဗိုက်လင့်မှ ဝင်ရောက်သူ" : "ကုတ်မှ ဝင်ရောက်သူ",
                    detail: `ID: ${newUser.uid} | Ph: ${newUser.phone} | Code: ${rawInvite}`,
                    time: nowStamp()
                });
                localStorage.setItem(logKey, JSON.stringify(logs.slice(0, 100)));
            }
        } catch (_) {}

        syncInviteToServer({
            agentId: agentId,
            inviteCode: rawInvite,
            joinType: resolvedJoinType,
            member: memberRecord
        });

        try {
            const enrichedUser = Object.assign({}, newUser, { joinType: resolvedJoinType });
            window.dispatchEvent(
                new CustomEvent("yd245:invite-joined", {
                    detail: { agentId, user: enrichedUser, joinType: resolvedJoinType }
                })
            );
        } catch (_) {}
    }

    function loadUsers() {
        try {
            const parsed = JSON.parse(localStorage.getItem(USERS_KEY) || "[]");
            return Array.isArray(parsed) ? parsed : [];
        } catch (err) {
            return [];
        }
    }

    function saveUsers(users) {
        localStorage.setItem(USERS_KEY, JSON.stringify(users));
    }

    function loadSession() {
        try {
            return JSON.parse(localStorage.getItem(SESSION_KEY) || "null");
        } catch (err) {
            return null;
        }
    }

    function readUserBalance(uid, fallbackBal) {
        const cleanUid = cleanDigits(uid);
        for (let i = 0; i < BAL_KEYS.length; i++) {
            const raw = localStorage.getItem(`${BAL_KEYS[i]}_${cleanUid}`);
            if (raw !== null && raw !== "") {
                const n = Number(String(raw).replace(/[^0-9.-]/g, ""));
                if (isFinite(n) && n >= 0) return n;
            }
        }
        const fb = Number(fallbackBal || 0);
        return isFinite(fb) && fb >= 0 ? fb : 0;
    }

    function syncUserBalanceToStorage(uid, bal, opts) {
        const cleanUid = cleanDigits(uid);
        const val = Math.max(0, Number(bal || 0));
        if (!cleanUid) return;

        try {
            for (let i = 0; i < BAL_KEYS.length; i++) {
                localStorage.setItem(`${BAL_KEYS[i]}_${cleanUid}`, String(val));
                localStorage.setItem(BAL_KEYS[i], String(val));
            }
        } catch (_) {}

        const users = loadUsers();
        let changed = false;
        const nextUsers = users.map((u) => {
            if (String(u.uid) === cleanUid) {
                changed = true;
                return Object.assign({}, u, { balance: val });
            }
            return u;
        });
        if (changed) saveUsers(nextUsers);

        const sess = loadSession();
        if (sess && String(sess.uid) === cleanUid) {
            localStorage.setItem(SESSION_KEY, JSON.stringify(Object.assign({}, sess, { balance: val })));
        }

        window.currentUserBalance = val;
        if (!(opts && opts.silentEvent)) {
            window.dispatchEvent(
                new CustomEvent("yd245:balance-updated", {
                    detail: { balance: val, userId: cleanUid, skipTurnoverSync: true }
                })
            );
        }
    }

    function saveSession(user) {
        if (!user) return;
        const bal = readUserBalance(user.uid, user.balance);
        const sessionData = {
            uid: user.uid,
            phone: user.phone,
            name: user.name || `Player_${user.phone.slice(-4)}`,
            inviteCode: user.inviteCode || "",
            balance: bal,
            loggedInAt: Date.now()
        };
        localStorage.setItem(SESSION_KEY, JSON.stringify(sessionData));
    }

    function clearSession() {
        const sess = loadSession();
        if (sess && sess.uid) {
            const curBal = readUserBalance(sess.uid, sess.balance);
            syncUserBalanceToStorage(sess.uid, curBal, { silentEvent: true });
        }
        localStorage.removeItem(SESSION_KEY);
    }

    function formatBalance(amount) {
        const num = Number(amount || 0);
        return "K" + num.toFixed(2);
    }

    function applyUserToLobby(user) {
        if (!user) return;

        const nameTargets = [
            document.getElementById("displayName"),
            document.getElementById("meModalName")
        ];
        nameTargets.forEach((el) => {
            if (el) el.textContent = user.name || `Player_${user.phone.slice(-4)}`;
        });

        const idEl = document.getElementById("displayId");
        if (idEl) idEl.textContent = `ID: ${user.uid}`;

        const meIdEl = document.getElementById("meModalId");
        if (meIdEl) meIdEl.textContent = `UID: ${user.uid}`;

        const bal = readUserBalance(user.uid, user.balance);
        syncUserBalanceToStorage(user.uid, bal, { silentEvent: true });

        const balTargets = [
            document.getElementById("userUnit"),
            document.getElementById("meModalUnit")
        ];
        balTargets.forEach((el) => {
            if (el) el.textContent = formatBalance(bal);
        });
    }

    function setTab(mode) {
        const loginTab = document.getElementById("yd245LoginTab");
        const regTab = document.getElementById("yd245RegTab");
        const loginForm = document.getElementById("yd245LoginForm");
        const regForm = document.getElementById("yd245RegisterForm");
        const loginErr = document.getElementById("yd245LoginError");
        const regErr = document.getElementById("yd245RegError");

        if (loginErr) loginErr.textContent = "";
        if (regErr) regErr.textContent = "";

        if (mode === "register") {
            const regInviteEl = document.getElementById("yd245RegInvite");
            const freshUrlInvite = extractInviteFromUrl();
            if (regInviteEl && freshUrlInvite && !regInviteEl.value.trim()) {
                regInviteEl.value = freshUrlInvite;
            }
            if (regTab) regTab.classList.add("active");
            if (loginTab) loginTab.classList.remove("active");
            if (regForm) regForm.style.display = "block";
            if (loginForm) loginForm.style.display = "none";
        } else {
            if (loginTab) loginTab.classList.add("active");
            if (regTab) regTab.classList.remove("active");
            if (loginForm) loginForm.style.display = "block";
            if (regForm) regForm.style.display = "none";
        }
    }

    function showLobbyScreen(user) {
        const authBox = document.getElementById("yd245AuthBox");
        const oldAuth = document.getElementById("authScreen");
        const lobby = document.getElementById("lobbyScreen");

        if (user) {
            const bal = readUserBalance(user.uid, user.balance);
            const mergedUser = Object.assign({}, user, { balance: bal });
            saveSession(mergedUser);
            applyUserToLobby(mergedUser);
        }

        if (authBox) authBox.style.display = "none";
        if (oldAuth) oldAuth.style.display = "none";
        if (lobby) {
            lobby.style.display = "flex";
        }
    }

    function showAuthScreen(mode = "login") {
        const authBox = document.getElementById("yd245AuthBox");
        const oldAuth = document.getElementById("authScreen");
        const lobby = document.getElementById("lobbyScreen");

        if (oldAuth) oldAuth.style.display = "none";
        if (lobby) lobby.style.display = "none";
        if (authBox) {
            authBox.style.display = "block";
        }
        setTab(mode);
    }

    function bindLogoutTriggers() {
        if (window.__yd245LogoutBound) return;
        window.__yd245LogoutBound = true;

        document.addEventListener("click", function (e) {
            const target = e.target && e.target.closest
                ? e.target.closest('button, a, [role="button"], [data-action="logout"], #logoutBtn, #yd245LogoutBtn')
                : null;
            if (!target) return;

            const action = (target.getAttribute("data-action") || target.id || "").toLowerCase();
            const txt = (target.textContent || "").trim();
            if (
                action.indexOf("logout") !== -1 ||
                txt === "ထွက်ရန်" ||
                txt === "Logout" ||
                txt === "Log out"
            ) {
                e.preventDefault();
                e.stopPropagation();
                clearSession();
                showAuthScreen("login");
            }
        }, true);
    }

    function bindBalanceSyncListener() {
        if (window.__yd245AuthBalSyncBound) return;
        window.__yd245AuthBalSyncBound = true;

        window.addEventListener("yd245:balance-updated", function (e) {
            const d = e && e.detail ? e.detail : {};
            const sess = loadSession();
            const uid = cleanDigits(d.userId || (sess && sess.uid));
            const bal = Number(d.balance);
            if (!uid || !isFinite(bal) || bal < 0) return;

            const users = loadUsers();
            let changed = false;
            const nextUsers = users.map((u) => {
                if (String(u.uid) === uid) {
                    changed = true;
                    return Object.assign({}, u, { balance: bal });
                }
                return u;
            });
            if (changed) saveUsers(nextUsers);

            if (sess && String(sess.uid) === uid) {
                localStorage.setItem(SESSION_KEY, JSON.stringify(Object.assign({}, sess, { balance: bal })));
            }

            const balTargets = [
                document.getElementById("userUnit"),
                document.getElementById("meModalUnit")
            ];
            balTargets.forEach((el) => {
                if (el) el.textContent = formatBalance(bal);
            });
        });
    }

    function buildAuthUI() {
        if (document.getElementById("yd245AuthBox")) return;

        const oldAuth = document.getElementById("authScreen");
        if (oldAuth) oldAuth.remove();

        const urlInvite = extractInviteFromUrl();

        const box = document.createElement("div");
        box.id = "yd245AuthBox";
        box.className = "auth-container";
        box.innerHTML = `
            <h2>YD245 Game</h2>
            <p>ကစားရန် အကောင့်ဝင်ပါ သို့မဟုတ် အကောင့်အသစ်ဖွင့်ပါ</p>

            <div class="auth-buttons-switch">
                <button type="button" id="yd245LoginTab" class="switch-btn active">အကောင့်လော့အင်</button>
                <button type="button" id="yd245RegTab" class="switch-btn">အကောင့်အသစ်ဖွင့်ရန်</button>
            </div>

            <form id="yd245LoginForm" autocomplete="on">
                <div class="input-group">
                    <label for="yd245LoginPh">ဖုန်းနံပါတ် (Ph)</label>
                    <input type="tel" id="yd245LoginPh" placeholder="09xxxxxxxxx" required>
                </div>
                <div class="input-group">
                    <label for="yd245LoginPw">စကားဝှတ် (Pw)</label>
                    <input type="password" id="yd245LoginPw" placeholder="စကားဝှတ်ထည့်ပါ" required>
                </div>
                <button type="submit" class="confirm-btn">လော့အင်ဝင်မည်</button>
                <p id="yd245LoginError" class="error-text"></p>
            </form>

            <form id="yd245RegisterForm" style="display:none;" autocomplete="off">
                <div class="input-group">
                    <label for="yd245RegPh">ဖုန်းနံပါတ် (Ph)</label>
                    <input type="tel" id="yd245RegPh" placeholder="09xxxxxxxxx" required>
                </div>
                <div class="input-group">
                    <label for="yd245RegPw">စကားဝှတ် (Pw)</label>
                    <input type="password" id="yd245RegPw" placeholder="စကားဝှတ်ထည့်ပါ" required>
                </div>
                <div class="input-group">
                    <label for="yd245RegConfirmPw" style="line-height:1.4;margin-bottom:8px;">အတည်ပြု Pw</label>
                    <input type="password" id="yd245RegConfirmPw" placeholder="စကားဝှတ်ကို ထပ်ထည့်ပါ" required>
                </div>
                <div class="input-group">
                    <label for="yd245RegInvite">ဖိတ်ခေါ်ကုတ်</label>
                    <input type="text" id="yd245RegInvite" placeholder="ဖိတ်ခေါ်ကုတ် ထည့်ပါ" value="${urlInvite.replace(/"/g, "&quot;")}">
                </div>
                <button type="submit" class="confirm-btn">အကောင့်ဖွင့်မည်</button>
                <p id="yd245RegError" class="error-text"></p>
            </form>
        `;

        document.body.appendChild(box);

        document.getElementById("yd245LoginTab").addEventListener("click", () => setTab("login"));
        document.getElementById("yd245RegTab").addEventListener("click", () => setTab("register"));

        document.getElementById("yd245RegisterForm").addEventListener("submit", (e) => {
            e.preventDefault();

            const rawPh = document.getElementById("yd245RegPh").value;
            const phone = normalizePhone(rawPh);
            const pw = document.getElementById("yd245RegPw").value;
            const confirmPw = document.getElementById("yd245RegConfirmPw").value;
            const currentUrlInvite = extractInviteFromUrl() || urlInvite;
            const rawInviteInput = document.getElementById("yd245RegInvite").value.trim();
            const inviteCode = rawInviteInput || currentUrlInvite;
            const joinType = !rawInviteInput && currentUrlInvite ? "link" : "code";
            const errEl = document.getElementById("yd245RegError");

            if (!isValidMyanmarPhone(phone)) {
                if (errEl) errEl.textContent = "ဖုန်းနံပါတ် မှန်ကန်စွာ ထည့်ပါ (ဥပမာ- 09xxxxxxxxx)။";
                return;
            }

            if (!pw || pw.length < 4) {
                if (errEl) errEl.textContent = "Pw ကို အနည်းဆုံး ၄ လုံး ထည့်ပါ။";
                return;
            }

            if (pw !== confirmPw) {
                if (errEl) errEl.textContent = "Pw နှင့် အတည်ပြု Pw မတူညီပါ။";
                return;
            }

            const users = loadUsers();

            if (users.some((u) => u.phone === phone)) {
                if (errEl) errEl.textContent = "ဤဖုန်းနံပါတ်ဖြင့် အကောင့်ဖွင့်ပြီးသား ဖြစ်နေပါသည်။";
                return;
            }

            const newUser = {
                uid: String(Math.floor(10000000 + Math.random() * 90000000)),
                phone: phone,
                password: pw,
                inviteCode: inviteCode,
                name: `Player_${phone.slice(-4)}`,
                balance: 0
            };

            users.push(newUser);
            saveUsers(users);
            syncUserBalanceToStorage(newUser.uid, 0, { silentEvent: true });
            bindInviteToAgent(newUser, joinType);

            if (errEl) errEl.textContent = "";
            showLobbyScreen(newUser);
        });

        document.getElementById("yd245LoginForm").addEventListener("submit", (e) => {
            e.preventDefault();

            const rawPh = document.getElementById("yd245LoginPh").value;
            const phone = normalizePhone(rawPh);
            const pw = document.getElementById("yd245LoginPw").value;
            const errEl = document.getElementById("yd245LoginError");

            if (!isValidMyanmarPhone(phone)) {
                if (errEl) errEl.textContent = "ဖုန်းနံပါတ် မှန်ကန်စွာ ထည့်ပါ (ဥပမာ- 09xxxxxxxxx)။";
                return;
            }

            const users = loadUsers();
            const matchedUser = users.find((u) => u.phone === phone && u.password === pw);

            if (!matchedUser) {
                if (errEl) {
                    errEl.textContent = "Ph သို့မဟုတ် Pw မှားယွင်းနေပါသည်။ အကောင့်မရှိသေးပါက အပေါ်မှ 'အကောင့်အသစ်ဖွင့်ရန်' ကို နှိပ်ပါ။";
                }
                return;
            }

            if (errEl) errEl.textContent = "";
            showLobbyScreen(matchedUser);
        });
    }

    function initAuthSystem() {
        buildAuthUI();
        bindLogoutTriggers();
        bindBalanceSyncListener();

        const urlInvite = extractInviteFromUrl();
        const existingSession = loadSession();
        if (existingSession && isValidMyanmarPhone(existingSession.phone)) {
            const users = loadUsers();
            const freshUser = users.find((u) => u.phone === existingSession.phone) || existingSession;
            showLobbyScreen(freshUser);
        } else {
            showAuthScreen(urlInvite ? "register" : "login");
        }
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", initAuthSystem);
    } else {
        initAuthSystem();
    }

    window.YD245Login = {
        showAuthScreen,
        showLobbyScreen,
        logout: function () {
            clearSession();
            showAuthScreen("login");
        },
        getSession: loadSession
    };
})();
