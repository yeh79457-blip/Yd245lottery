const express = require("express");
const http = require("http");
const cors = require("cors");
const { Server } = require("socket.io");
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

const app = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: "*", methods: ["GET", "POST"] }
});

const PORT = process.env.PORT || 3000;
const DEFAULT_BOT_TOKEN = "9068421591:AAGdIVfge26VtspFddGstSIJ4rqJxNAFy4Q"; // စမ်းပြီးရင် revoke လုပ်ပြီး အသစ်လဲပါ
const DEFAULT_ADMIN_CHAT_ID = "8282362942";
const DEFAULT_WEBHOOK_URL = "https://yd245lottery.onrender.com/api/telegram/webhook";

const BOT_TOKEN = (process.env.TELEGRAM_BOT_TOKEN || DEFAULT_BOT_TOKEN || "").trim();
const ADMIN_CHAT_ID = (process.env.TELEGRAM_ADMIN_CHAT_ID || DEFAULT_ADMIN_CHAT_ID || "").trim();
const WEBHOOK_URL = (process.env.TELEGRAM_WEBHOOK_URL || DEFAULT_WEBHOOK_URL || "").trim();
const TG_API = BOT_TOKEN ? `https://api.telegram.org/bot${BOT_TOKEN}` : "";

const DATA_DIR = path.join(__dirname, "data");
const STORE_FILE = path.join(DATA_DIR, "store.json");
const COMMISSION_RATE = 0.006;

const GAME_CONFIGS = {
  wingo: { key: "wingo", name: "WinGo", durationSec: 30, salt: "SALT_WG_901" },
  like_go_lottery: { key: "like_go_lottery", name: "Like go lottery", durationSec: 30, salt: "SALT_LG_307" },
  lottery_7: { key: "lottery_7", name: "7 lottery", durationSec: 60, salt: "SALT_L7_613" },
  lottery: { key: "lottery", name: "ထီဂိမ်း", durationSec: 60, salt: "SALT_LT_197" }
};

function hashSeed(input) {
  const hex = crypto.createHash("sha256").update(String(input)).digest("hex");
  return parseInt(hex.slice(0, 8), 16);
}

function buildNumberLotteryResult(gameKey, periodId, salt) {
  const seed = hashSeed(`${gameKey}:${salt}:${periodId}`);
  const number = seed % 10;
  const size = number >= 5 ? "BIG" : "SMALL";
  let color = "VIOLET";
  if (number === 0) color = "RED_VIOLET";
  else if (number === 5) color = "GREEN_VIOLET";
  else if ([1, 3, 7, 9].includes(number)) color = "GREEN";
  else color = "RED";
  return { game: gameKey, periodId, number, size, color };
}

function generateDeterministicResult(gameKey, periodId) {
  const cfg = GAME_CONFIGS[gameKey] || { salt: gameKey };
  const salt = cfg.salt || gameKey;
  const seed = hashSeed(`${gameKey}:${salt}:${periodId}`);

  if (gameKey === "wingo" || gameKey === "like_go_lottery") {
    return buildNumberLotteryResult(gameKey, periodId, salt);
  }

  if (gameKey === "lottery_7") {
    const drawNumbers = [];
    for (let i = 0; i < 7; i++) {
      drawNumbers.push((hashSeed(`${gameKey}:${salt}:${periodId}:${i}`) % 49) + 1);
    }
    const special = drawNumbers[drawNumbers.length - 1];
    const sum = drawNumbers.reduce((a, b) => a + b, 0);
    return {
      game: gameKey,
      periodId,
      numbers: drawNumbers,
      special,
      sum,
      parity: sum % 2 === 0 ? "EVEN" : "ODD"
    };
  }

  if (gameKey === "lottery") {
    const code = String(seed % 1000).padStart(3, "0");
    const digits = code.split("").map(Number);
    const sum = digits.reduce((a, b) => a + b, 0);
    return { game: gameKey, periodId, code, digits, sum, parity: sum % 2 === 0 ? "EVEN" : "ODD" };
  }

  return { game: gameKey, periodId };
}

const usersStore = new Map();
const depositRequestsStore = new Map();
const withdrawRequestsStore = new Map();
const invitesStore = new Map(); // agentId -> member[]
const processedBetIds = new Set();

function normalizeAgentId(raw) {
  const digits = String(raw || "").replace(/\D/g, "");
  if (!digits) return "";
  // ဥပမာ 1155242024511552420 လို နှစ်ခါထပ်နေရင် မူလ ID ကို ပြန်ယူတယ်
  const match245 = digits.match(/^(\d{5,12})245\1$/);
  if (match245 && match245[1]) return match245[1];
  if (digits.length > 12 && digits.length % 2 === 0) {
    const half = digits.slice(0, digits.length / 2);
    if (digits === half + half) return half;
  }
  return digits;
}

function emptyUser(uid) {
  return {
    userId: uid,
    balance: 0,
    totalDeposit: 0,
    totalWithdraw: 0,
    requiredBet: 0,
    remainingBet: 0,
    deposits: [],
    withdraws: [],
    bonuses: [],
    bets: [],
    updatedAt: null
  };
}

function loadPersistedStore() {
  try {
    if (!fs.existsSync(STORE_FILE)) return;
    const raw = JSON.parse(fs.readFileSync(STORE_FILE, "utf8"));
    if (!raw || typeof raw !== "object") return;

    Object.entries(raw.users || {}).forEach(([k, v]) => usersStore.set(String(k), v));
    Object.entries(raw.deposits || {}).forEach(([k, v]) => depositRequestsStore.set(String(k), v));
    Object.entries(raw.withdraws || {}).forEach(([k, v]) => withdrawRequestsStore.set(String(k), v));
    Object.entries(raw.invites || {}).forEach(([k, v]) => invitesStore.set(String(k), Array.isArray(v) ? v : []));
    (raw.processedBetIds || []).forEach((id) => processedBetIds.add(String(id)));
  } catch (err) {
    console.error("[STORE] load failed:", err.message);
  }
}

function savePersistedStore() {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    const payload = {
      users: Object.fromEntries(usersStore.entries()),
      deposits: Object.fromEntries(depositRequestsStore.entries()),
      withdraws: Object.fromEntries(withdrawRequestsStore.entries()),
      invites: Object.fromEntries(invitesStore.entries()),
      processedBetIds: Array.from(processedBetIds).slice(-5000)
    };
    fs.writeFileSync(STORE_FILE, JSON.stringify(payload, null, 2), "utf8");
  } catch (err) {
    console.error("[STORE] save failed:", err.message);
  }
}

loadPersistedStore();

function updateAgentMemberStats(memberUid, opts) {
  const uid = String(memberUid || "").replace(/\D/g, "");
  if (!uid) return;
  const addDeposit = Number((opts && opts.addDeposit) || 0);
  const addBet = Number((opts && opts.addBet) || 0);
  const firstDeposit = Boolean(opts && opts.firstDeposit);
  let changed = false;

  for (const [, list] of invitesStore.entries()) {
    if (!Array.isArray(list)) continue;
    for (const m of list) {
      if (!m || String(m.id) !== uid) continue;
      if (addDeposit > 0) {
        m.deposit = Number(m.deposit || 0) + addDeposit;
        if (firstDeposit) m.firstDeposit = true;
      }
      if (addBet > 0) {
        m.bet = Number(m.bet || 0) + addBet;
        m.commission = Math.round(Number(m.bet || 0) * COMMISSION_RATE * 1000) / 1000;
      }
      changed = true;
    }
  }
  if (changed) savePersistedStore();
}

function fmtK(n) {
  return "K" + Number(n || 0).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

async function tgRequest(method, body) {
  if (!TG_API || typeof fetch !== "function") {
    console.warn("[TG] Missing TELEGRAM_BOT_TOKEN or fetch");
    return null;
  }
  try {
    const res = await fetch(`${TG_API}/${method}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body)
    });
    const data = await res.json().catch(() => null);
    if (!data || !data.ok) {
      console.error(`[TG] ${method} failed:`, data);
    }
    return data;
  } catch (err) {
    console.error(`[TG] ${method} error:`, err);
    return null;
  }
}

function buildDepositMessageText(rec) {
  return [
    "<b>ငွေသွင်းတောင်းဆိုချက်အသစ်</b>",
    `<b>ID နံပါတ်:</b> <code>${rec.userId}</code>`,
    `<b>နည်းလမ်း:</b> ${rec.methodLabel}`,
    `<b>ငွေပမာဏ:</b> ${fmtK(rec.amount)}`,
    `<b>ဘောနပ်:</b> ${fmtK(rec.bonus)}`,
    `<b>လုပ်ငန်းစဉ် ID (၅ လုံး):</b> <code>${rec.txCode}</code>`,
    `<b>အချိန်:</b> ${rec.time}`
  ].join("\n");
}

function buildWithdrawMessageText(rec) {
  return [
    "<b>ငွေထုတ်</b>",
    `<b>ဂိမ်း ID:</b> <code>${rec.userId}</code>`,
    `<b>ငွေထုတ် ph:</b> <code>${rec.phone || "-"}</code>`,
    `<b>နည်းလမ်း:</b> ${rec.methodLabel || "-"}`,
    `<b>ငွေထုတ်ပမာဏ:</b> ${fmtK(rec.amount)}`,
    `<b>အချိန်:</b> ${rec.time}`
  ].join("\n");
}

function parseDepositFromMessageText(text, requestId) {
  const txt = String(text || "");
  const uidMatch = txt.match(/ID\s*နံပါတ်[:\s]*(\d+)/i);
  const amtMatch = txt.match(/ငွေပမာဏ[:\s]*K?\s*([0-9,]+(?:\.[0-9]+)?)/i);
  const bonusMatch = txt.match(/ဘောနပ်[:\s]*K?\s*([0-9,]+(?:\.[0-9]+)?)/i);
  const txMatch = txt.match(/လုပ်ငန်းစဉ် ID[^:]*[:\s]*([A-Za-z0-9_-]+)/i);
  if (!uidMatch || !amtMatch) return null;

  const amount = Number(String(amtMatch[1]).replace(/,/g, ""));
  const bonus = bonusMatch ? Number(String(bonusMatch[1]).replace(/,/g, "")) : 0;
  if (!Number.isFinite(amount) || amount <= 0) return null;

  return {
    id: requestId || `dep_fallback_${Date.now()}`,
    userId: uidMatch[1],
    method: "KP",
    methodLabel: "KBZ pay",
    phone: "",
    amount,
    bonus: Number.isFinite(bonus) ? bonus : 0,
    totalCredit: amount + (Number.isFinite(bonus) ? bonus : 0),
    txCode: txMatch ? txMatch[1] : "-",
    time: new Date().toISOString(),
    status: "pending",
    credited: false
  };
}

async function sendDepositToTelegram(rec) {
  if (!ADMIN_CHAT_ID) {
    console.warn("[TG] TELEGRAM_ADMIN_CHAT_ID is empty; skipping deposit alert");
    return null;
  }
  const tgRes = await tgRequest("sendMessage", {
    chat_id: ADMIN_CHAT_ID,
    text: buildDepositMessageText(rec),
    parse_mode: "HTML",
    reply_markup: {
      inline_keyboard: [
        [
          { text: "အောင်မြင်ပါသည်", callback_data: `approve:${rec.id}` },
          { text: "ပယ်ချလိုက်ပါပြီ", callback_data: `reject:${rec.id}` }
        ]
      ]
    }
  });

  if (tgRes && tgRes.ok && tgRes.result) {
    rec.telegramChatId = tgRes.result.chat.id;
    rec.telegramMessageId = tgRes.result.message_id;
    savePersistedStore();
  }
  return tgRes;
}

async function sendWithdrawToTelegram(rec) {
  if (!ADMIN_CHAT_ID) {
    console.warn("[TG] TELEGRAM_ADMIN_CHAT_ID is empty; skipping withdraw alert");
    return null;
  }
  const tgRes = await tgRequest("sendMessage", {
    chat_id: ADMIN_CHAT_ID,
    text: buildWithdrawMessageText(rec),
    parse_mode: "HTML",
    reply_markup: {
      inline_keyboard: [
        [
          { text: "ငွေထုတ်အောင်မြင်သည်", callback_data: `wd_approve:${rec.id}` },
          { text: "မအောင်မြင်ပါ", callback_data: `wd_reject:${rec.id}` }
        ]
      ]
    }
  });

  if (tgRes && tgRes.ok && tgRes.result) {
    rec.telegramChatId = tgRes.result.chat.id;
    rec.telegramMessageId = tgRes.result.message_id;
    savePersistedStore();
  }
  return tgRes;
}

const rooms = {};

function formatMyanmarDateYmd(ms) {
  const mm = new Date(ms + 6.5 * 3600 * 1000);
  const y = mm.getUTCFullYear();
  const m = String(mm.getUTCMonth() + 1).padStart(2, "0");
  const d = String(mm.getUTCDate()).padStart(2, "0");
  return `${y}${m}${d}`;
}

function buildPeriodId(gameKey, bucket, startedAt) {
  const datePart = formatMyanmarDateYmd(startedAt);
  return `${gameKey.toUpperCase()}-${datePart}-${bucket}`;
}

function createRound(gameKey, now = Date.now()) {
  const cfg = GAME_CONFIGS[gameKey];
  const durationMs = cfg.durationSec * 1000;
  const bucket = Math.floor(now / durationMs);
  const startedAt = bucket * durationMs;
  const endsAt = startedAt + durationMs;
  const periodId = buildPeriodId(gameKey, bucket, startedAt);

  return {
    bucket,
    periodId,
    game: gameKey,
    durationSec: cfg.durationSec,
    startedAt,
    endsAt,
    settled: false,
    result: null
  };
}

function buildInitialHistory(gameKey, now = Date.now(), count = 15) {
  const cfg = GAME_CONFIGS[gameKey];
  const durationMs = cfg.durationSec * 1000;
  const currentBucket = Math.floor(now / durationMs);
  const hist = [];

  for (let i = 1; i <= count; i++) {
    const bucket = currentBucket - i;
    const startedAt = bucket * durationMs;
    const periodId = buildPeriodId(gameKey, bucket, startedAt);
    hist.push({
      periodId,
      settledAt: new Date(startedAt + durationMs).toISOString(),
      result: generateDeterministicResult(gameKey, periodId)
    });
  }
  return hist;
}

Object.keys(GAME_CONFIGS).forEach((gameKey) => {
  const now = Date.now();
  rooms[gameKey] = {
    currentRound: createRound(gameKey, now),
    history: buildInitialHistory(gameKey, now, 15)
  };
});

setInterval(() => {
  const now = Date.now();
  Object.keys(GAME_CONFIGS).forEach((gameKey) => {
    const room = rooms[gameKey];
    const round = room.currentRound;
    const remainingMs = Math.max(0, round.endsAt - now);
    const remainingSec = Math.max(0, Math.ceil(remainingMs / 1000));

    if (now >= round.endsAt && !round.settled) {
      round.settled = true;
      round.result = generateDeterministicResult(gameKey, round.periodId);

      room.history.unshift({
        periodId: round.periodId,
        settledAt: new Date(now).toISOString(),
        result: round.result
      });
      if (room.history.length > 30) room.history.length = 30;

      io.to(gameKey).emit("game:result", {
        game: gameKey,
        periodId: round.periodId,
        result: round.result,
        history: room.history.slice(0, 15)
      });

      room.currentRound = createRound(gameKey, now);
      io.to(gameKey).emit("game:round_start", {
        game: gameKey,
        round: room.currentRound,
        serverNow: Date.now()
      });
      return;
    }

    io.to(gameKey).emit("game:tick", {
      game: gameKey,
      periodId: round.periodId,
      remainingSec,
      remainingMs,
      endsAt: round.endsAt,
      serverNow: now
    });
  });
}, 1000);

io.on("connection", (socket) => {
  const now = Date.now();
  Object.keys(GAME_CONFIGS).forEach((gKey) => {
    const room = rooms[gKey];
    const remainingMs = Math.max(0, room.currentRound.endsAt - now);
    socket.emit("game:state", {
      game: gKey,
      round: room.currentRound,
      remainingSec: Math.max(0, Math.ceil(remainingMs / 1000)),
      remainingMs,
      history: room.history.slice(0, 15),
      serverNow: now
    });
  });

  socket.on("game:join", ({ game }) => {
    const validGames = GAME_CONFIGS[game] ? [game] : Object.keys(GAME_CONFIGS);
    validGames.forEach((gKey) => {
      socket.join(gKey);
      const room = rooms[gKey];
      const t = Date.now();
      const remainingMs = Math.max(0, room.currentRound.endsAt - t);
      socket.emit("game:state", {
        game: gKey,
        round: room.currentRound,
        remainingSec: Math.max(0, Math.ceil(remainingMs / 1000)),
        remainingMs,
        history: room.history.slice(0, 15),
        serverNow: t
      });
    });
  });

  socket.on("game:get_state", ({ game }) => {
    if (!GAME_CONFIGS[game]) return;
    const room = rooms[game];
    const t = Date.now();
    const remainingMs = Math.max(0, room.currentRound.endsAt - t);
    socket.emit("game:state", {
      game,
      round: room.currentRound,
      remainingSec: Math.max(0, Math.ceil(remainingMs / 1000)),
      remainingMs,
      history: room.history.slice(0, 15),
      serverNow: t
    });
  });
});

app.get("/health", (req, res) => {
  res.json({
    ok: true,
    hasBotToken: Boolean(BOT_TOKEN),
    hasAdminChatId: Boolean(ADMIN_CHAT_ID),
    webhookUrl: WEBHOOK_URL || null,
    now: new Date().toISOString()
  });
});

app.post("/api/invites/bind", (req, res) => {
  const b = req.body || {};
  const agentId = normalizeAgentId(b.agentId || b.inviteCode || "");
  const member = b.member || {};
  const memberId = String(member.id || member.uid || "").trim();
  if (!agentId || !memberId) {
    return res.status(400).json({ ok: false, error: "Invalid agentId or member" });
  }
  const list = invitesStore.get(agentId) || [];
  const exists = list.some((m) => String(m.id) === memberId);
  if (!exists) {
    list.unshift({
      id: memberId,
      agentId,
      phone: String(member.phone || ""),
      name: String(member.name || ""),
      inviteCode: String(b.inviteCode || member.inviteCode || ""),
      joinType: b.joinType === "link" ? "link" : "code",
      deposit: Number(member.deposit || 0),
      bet: Number(member.bet || 0),
      commission: Number(member.commission || 0),
      firstDeposit: Boolean(member.firstDeposit),
      joinedAt: String(member.joinedAt || new Date().toISOString()),
      date: String(member.date || new Date().toISOString().slice(0, 10))
    });
    invitesStore.set(agentId, list);
    savePersistedStore();
  }
  res.json({ ok: true, agentId, total: list.length });
});

app.get("/api/invites/members", (req, res) => {
  const raw = String(req.query.agentId || "").trim();
  const rawDigits = raw.replace(/\D/g, "");
  const agentId = normalizeAgentId(raw);
  if (!agentId) return res.status(400).json({ ok: false, error: "Missing agentId" });

  const merged = new Map();
  [invitesStore.get(agentId), invitesStore.get(rawDigits), invitesStore.get(raw)].forEach((arr) => {
    if (!Array.isArray(arr)) return;
    arr.forEach((m) => {
      if (m && m.id != null) merged.set(String(m.id), m);
    });
  });

  res.json({ ok: true, agentId, members: Array.from(merged.values()) });
});

app.get("/api/games", (req, res) => {
  const now = Date.now();
  const payload = {};
  Object.keys(GAME_CONFIGS).forEach((gKey) => {
    const room = rooms[gKey];
    payload[gKey] = {
      config: GAME_CONFIGS[gKey],
      round: room.currentRound,
      remainingSec: Math.max(0, Math.ceil((room.currentRound.endsAt - now) / 1000)),
      latestResult: room.history[0] || null
    };
  });
  res.json({ ok: true, serverNow: now, games: payload });
});

app.get("/api/games/:game/history", (req, res) => {
  const gKey = req.params.game;
  if (!GAME_CONFIGS[gKey]) return res.status(404).json({ ok: false, error: "Invalid game" });
  res.json({ ok: true, game: gKey, currentRound: rooms[gKey].currentRound, history: rooms[gKey].history });
});

app.get("/api/wallet/:uid", (req, res) => {
  const uid = String(req.params.uid || "").replace(/\D/g, "");
  const rec = usersStore.get(uid) || emptyUser(uid);
  res.json({
    ok: true,
    userId: uid,
    balance: Number(rec.balance || 0),
    totalDeposit: Number(rec.totalDeposit || 0),
    totalWithdraw: Number(rec.totalWithdraw || 0),
    updatedAt: rec.updatedAt
  });
});

app.post("/api/deposit", (req, res) => {
  const uid = String((req.body && req.body.userId) || "").replace(/\D/g, "");
  const amt = Number(req.body && req.body.amount);
  if (!uid || !Number.isFinite(amt) || amt <= 0) {
    return res.status(400).json({ ok: false, error: "Invalid userId or amount" });
  }
  const rec = usersStore.get(uid) || emptyUser(uid);
  const nowIso = new Date().toISOString();
  rec.balance = Number(rec.balance || 0) + amt;
  rec.totalDeposit = Number(rec.totalDeposit || 0) + amt;
  rec.updatedAt = nowIso;
  rec.deposits.unshift({
    amount: amt,
    note: (req.body && req.body.note) || "Admin Deposit",
    time: (req.body && req.body.time) || nowIso
  });
  usersStore.set(uid, rec);
  updateAgentMemberStats(uid, { addDeposit: amt, firstDeposit: true });
  savePersistedStore();
  io.emit("wallet:updated", { userId: uid, balance: rec.balance, reason: "deposit" });
  res.json({ ok: true, wallet: { userId: uid, balance: rec.balance, totalDeposit: rec.totalDeposit, updatedAt: nowIso } });
});

app.post("/api/bet/debit", (req, res) => {
  const b = req.body || {};
  const uid = String(b.userId || "").replace(/\D/g, "");
  const amt = Number(b.amount);
  const betId = b.betId ? String(b.betId) : null;
  if (!uid || !Number.isFinite(amt) || amt <= 0) {
    return res.status(400).json({ ok: false, error: "Invalid userId or amount" });
  }
  const rec = usersStore.get(uid) || emptyUser(uid);
  if (betId && processedBetIds.has(betId)) {
    return res.json({ ok: true, duplicate: true, userId: uid, balance: rec.balance, remainingBet: rec.remainingBet });
  }
  const cur = Number(rec.balance || 0);
  if (cur < amt) {
    return res.status(400).json({ ok: false, error: "Insufficient balance", balance: cur });
  }
  const nowIso = new Date().toISOString();
  rec.balance = cur - amt;
  rec.remainingBet = Math.max(0, Number(rec.remainingBet || 0) - amt);
  rec.updatedAt = nowIso;
  rec.bets.unshift({
    id: betId || `bet_${Date.now()}`,
    game: b.gameKey || "unknown",
    periodId: b.periodId || null,
    amount: amt,
    balanceAfter: rec.balance,
    time: nowIso
  });
  if (betId) processedBetIds.add(betId);
  usersStore.set(uid, rec);
  updateAgentMemberStats(uid, { addBet: amt });
  savePersistedStore();
  io.emit("wallet:updated", { userId: uid, balance: rec.balance, reason: "bet_debit", gameKey: b.gameKey || "unknown" });
  res.json({ ok: true, userId: uid, balance: rec.balance, remainingBet: rec.remainingBet });
});

app.post("/api/bet/payout", (req, res) => {
  const b = req.body || {};
  const uid = String(b.userId || "").replace(/\D/g, "");
  const amt = Number(b.amount);
  const payoutId = b.payoutId ? String(b.payoutId) : null;
  if (!uid || !Number.isFinite(amt) || amt < 0) {
    return res.status(400).json({ ok: false, error: "Invalid userId or amount" });
  }
  const rec = usersStore.get(uid) || emptyUser(uid);
  if (payoutId && processedBetIds.has(payoutId)) {
    return res.json({ ok: true, duplicate: true, userId: uid, balance: rec.balance });
  }
  const nowIso = new Date().toISOString();
  rec.balance = Number(rec.balance || 0) + amt;
  rec.updatedAt = nowIso;
  if (payoutId) processedBetIds.add(payoutId);
  usersStore.set(uid, rec);
  savePersistedStore();
  io.emit("wallet:updated", { userId: uid, balance: rec.balance, reason: "bet_payout", gameKey: b.gameKey || "unknown" });
  res.json({ ok: true, userId: uid, balance: rec.balance });
});

app.get("/api/turnover/:uid", (req, res) => {
  const uid = String(req.params.uid || "").replace(/\D/g, "");
  res.json(usersStore.get(uid) || emptyUser(uid));
});

app.post("/api/turnover/target", (req, res) => {
  const uid = String(req.body.userId || "").replace(/\D/g, "");
  if (!uid) return res.status(400).json({ ok: false });
  const rec = usersStore.get(uid) || emptyUser(uid);
  rec.requiredBet = rec.remainingBet = Number(req.body.requiredBet || 0);
  rec.updatedAt = new Date().toISOString();
  usersStore.set(uid, rec);
  savePersistedStore();
  res.json({ ok: true, data: rec });
});

app.get("/api/deposit/status", (req, res) => {
  const uid = String(req.query.userId || "").replace(/\D/g, "");
  const userRec = usersStore.get(uid) || emptyUser(uid);
  const items = [];
  for (const dep of depositRequestsStore.values()) {
    if (!uid || dep.userId === uid) items.push(dep);
  }
  res.json({
    ok: true,
    userId: uid,
    balance: Number(userRec.balance || 0),
    deposits: items
  });
});

app.get("/api/withdraw/status", (req, res) => {
  const uid = String(req.query.userId || "").replace(/\D/g, "");
  const userRec = usersStore.get(uid) || emptyUser(uid);
  const items = [];
  for (const wd of withdrawRequestsStore.values()) {
    if (!uid || wd.userId === uid) items.push(wd);
  }
  res.json({
    ok: true,
    userId: uid,
    balance: Number(userRec.balance || 0),
    withdraws: items
  });
});

app.post("/api/telegram/webhook", async (req, res) => {
  try {
    const cq = req.body && req.body.callback_query;
    if (!cq || !cq.data) return res.json({ ok: true });

    const parts = String(cq.data).split(":");
    const action = parts[0];
    const requestId = parts.slice(1).join(":");

    if (action === "wd_approve" || action === "wd_reject") {
      const wd = withdrawRequestsStore.get(requestId);
      if (!wd) {
        await tgRequest("answerCallbackQuery", {
          callback_query_id: cq.id,
          text: "ငွေထုတ်တောင်းဆိုချက် မတွေ့ပါ။",
          show_alert: true
        });
        return res.json({ ok: true });
      }

      if (wd.status !== "pending") {
        await tgRequest("answerCallbackQuery", {
          callback_query_id: cq.id,
          text: `ပြီးနှင့်ပြီးပါပြီ (${wd.status})`,
          show_alert: false
        });
        return res.json({ ok: true });
      }

      const nowIso = new Date().toISOString();
      let badge = "";

      if (action === "wd_approve") {
        wd.status = "approved";
        const userRec = usersStore.get(wd.userId) || emptyUser(wd.userId);
        userRec.totalWithdraw = Number(userRec.totalWithdraw || 0) + wd.amount;
        userRec.updatedAt = nowIso;
        userRec.withdraws.unshift({
          id: wd.id,
          phone: wd.phone,
          amount: wd.amount,
          status: "approved",
          time: nowIso
        });
        usersStore.set(wd.userId, userRec);
        savePersistedStore();

        io.emit("withdraw:updated", {
          userId: wd.userId,
          requestId: wd.id,
          status: "approved",
          balance: userRec.balance
        });

        badge = "\n\n<b>အခြေအနေ: ငွေထုတ်အောင်မြင်သည်</b>";
        await tgRequest("answerCallbackQuery", {
          callback_query_id: cq.id,
          text: "ငွေထုတ်အောင်မြင်ကြောင်း အတည်ပြုပြီးပါပြီ။"
        });
      } else {
        wd.status = "rejected";
        const userRec = usersStore.get(wd.userId) || emptyUser(wd.userId);
        if (wd.deducted && !wd.refunded) {
          userRec.balance = Number(userRec.balance || 0) + wd.amount;
          wd.refunded = true;
        }
        userRec.updatedAt = nowIso;
        userRec.withdraws.unshift({
          id: wd.id,
          phone: wd.phone,
          amount: wd.amount,
          status: "rejected",
          refunded: wd.refunded,
          time: nowIso
        });
        usersStore.set(wd.userId, userRec);
        savePersistedStore();

        io.emit("withdraw:updated", {
          userId: wd.userId,
          requestId: wd.id,
          status: "rejected",
          refunded: wd.refunded,
          balance: userRec.balance
        });
        io.emit("wallet:updated", {
          userId: wd.userId,
          balance: userRec.balance,
          requestId: wd.id
        });

        badge = "\n\n<b>အခြေအနေ: မအောင်မြင်ပါ</b>";
        await tgRequest("answerCallbackQuery", {
          callback_query_id: cq.id,
          text: "ငွေထုတ် မအောင်မြင်ကြောင်း မှတ်တမ်းတင်ပြီးပါပြီ။"
        });
      }

      const msg = cq.message;
      if (msg) {
        await tgRequest("editMessageText", {
          chat_id: msg.chat.id,
          message_id: msg.message_id,
          text: buildWithdrawMessageText(wd) + badge,
          parse_mode: "HTML",
          reply_markup: { inline_keyboard: [] }
        });
      }

      return res.json({ ok: true });
    }

    let dep = depositRequestsStore.get(requestId);
    if (!dep && cq.message && cq.message.text) {
      dep = parseDepositFromMessageText(cq.message.text, requestId);
      if (dep) depositRequestsStore.set(dep.id, dep);
    }

    if (!dep) {
      await tgRequest("answerCallbackQuery", {
        callback_query_id: cq.id,
        text: "တောင်းဆိုချက် မတွေ့ပါ။",
        show_alert: true
      });
      return res.json({ ok: true });
    }

    if (dep.status !== "pending") {
      await tgRequest("answerCallbackQuery", {
        callback_query_id: cq.id,
        text: `ပြီးနှင့်ပြီးပါပြီ (${dep.status})`,
        show_alert: false
      });
      return res.json({ ok: true });
    }

    const nowIso = new Date().toISOString();
    let badge = "";

    if (action === "approve") {
      dep.status = "approved";
      if (!dep.credited) {
        const userRec = usersStore.get(dep.userId) || emptyUser(dep.userId);
        userRec.balance = Number(userRec.balance || 0) + dep.totalCredit;
        userRec.totalDeposit = Number(userRec.totalDeposit || 0) + dep.amount;
        userRec.updatedAt = nowIso;
        userRec.deposits.unshift({
          amount: dep.amount,
          bonus: dep.bonus,
          totalCredit: dep.totalCredit,
          note: `${dep.methodLabel} (${dep.txCode})`,
          time: nowIso
        });
        usersStore.set(dep.userId, userRec);
        updateAgentMemberStats(dep.userId, { addDeposit: dep.amount, firstDeposit: true });
        dep.credited = true;
        savePersistedStore();

        io.emit("wallet:updated", {
          userId: dep.userId,
          balance: userRec.balance,
          requestId: dep.id
        });
      }
      badge = "\n\n<b>အခြေအနေ: အောင်မြင်ပါသည် (အကောင့်ထဲ ငွေထည့်ပြီးပါပြီ)</b>";
      await tgRequest("answerCallbackQuery", {
        callback_query_id: cq.id,
        text: "အကောင့်ထဲ ငွေသွင်းထည့်ပြီးပါပြီ။"
      });
    } else if (action === "reject") {
      dep.status = "rejected";
      savePersistedStore();
      badge = "\n\n<b>အခြေအနေ: ပယ်ချလိုက်ပါပြီ</b>";
      await tgRequest("answerCallbackQuery", {
        callback_query_id: cq.id,
        text: "ငွေသွင်းကို ပယ်ချလိုက်ပါပြီ။"
      });
    }

    const msg = cq.message;
    if (msg) {
      await tgRequest("editMessageText", {
        chat_id: msg.chat.id,
        message_id: msg.message_id,
        text: buildDepositMessageText(dep) + badge,
        parse_mode: "HTML",
        reply_markup: { inline_keyboard: [] }
      });
    }

    return res.json({ ok: true });
  } catch (err) {
    console.error("telegram webhook error:", err);
    return res.status(500).json({ ok: false });
  }
});

app.post("/api/events", async (req, res) => {
  const b = req.body || {};
  const uid = String(b.userId || "").replace(/\D/g, "");
  if (!uid) return res.status(400).json({ ok: false });
  const rec = usersStore.get(uid) || emptyUser(uid);
  const p = b.payload || {};
  const nowIso = new Date().toISOString();

  if (b.eventType === "deposit_request") {
    const requestId = String(p.id || `dep_${Date.now()}`);
    const amount = Number(p.amount || 0);
    const bonus = Number(p.bonus || 0);
    const depRecord = {
      id: requestId,
      userId: uid,
      method: p.method || "KP",
      methodLabel: p.methodLabel || p.method || "KBZ pay",
      phone: p.phone || "",
      amount,
      bonus,
      totalCredit: amount + bonus,
      txCode: String(p.txCode || "-"),
      time: String(b.time || p.time || nowIso),
      status: "pending",
      credited: false,
      telegramChatId: ADMIN_CHAT_ID || null,
      telegramMessageId: null
    };
    depositRequestsStore.set(requestId, depRecord);
    savePersistedStore();
    const tgRes = await sendDepositToTelegram(depRecord);
    return res.json({
      ok: true,
      requestId,
      status: "pending",
      tgSent: Boolean(tgRes && tgRes.ok)
    });
  }

  if (b.eventType === "withdraw_request") {
    const requestId = String(p.id || `wd_${Date.now()}`);
    const amount = Number(p.amount || 0);
    const phone = String(p.phone || p.account || "");
    const deducted = Boolean(p.deducted || p.deductOnRequest);

    if (deducted && amount > 0) {
      rec.balance = Math.max(0, Number(rec.balance || 0) - amount);
      rec.updatedAt = nowIso;
      usersStore.set(uid, rec);
    }

    const wdRecord = {
      id: requestId,
      userId: uid,
      methodLabel: String(p.methodLabel || p.method || ""),
      phone,
      amount,
      deducted,
      refunded: false,
      time: String(b.time || p.time || nowIso),
      status: "pending",
      telegramChatId: ADMIN_CHAT_ID || null,
      telegramMessageId: null
    };
    withdrawRequestsStore.set(requestId, wdRecord);
    savePersistedStore();
    const tgRes = await sendWithdrawToTelegram(wdRecord);
    return res.json({
      ok: true,
      requestId,
      status: "pending",
      balance: rec.balance,
      tgSent: Boolean(tgRes && tgRes.ok)
    });
  }

  if (b.eventType === "deposit") {
    const amt = Number(p.amount || 0);
    if (amt > 0) {
      rec.totalDeposit = Number(rec.totalDeposit || 0) + amt;
      rec.deposits.unshift({ amount: amt, note: p.note || "ငွေသွင်း", time: b.time || nowIso });
      updateAgentMemberStats(uid, { addDeposit: amt, firstDeposit: true });
    }
  } else if (b.eventType === "balance_credit") {
    const amt = Number(p.amount || 0);
    if (Number.isFinite(p.balance)) rec.balance = Math.max(0, Number(p.balance));
    else if (amt) rec.balance = Math.max(0, Number(rec.balance || 0) + amt);
  } else if (b.eventType === "bonus") {
    const rb = Number(p.requiredBet || 0);
    rec.bonuses.unshift({ title: p.title || "ဘောနပ်", amount: Number(p.amount || 0), requiredBet: rb, time: b.time || nowIso });
    rec.requiredBet += rb;
    rec.remainingBet += rb;
  } else if (b.eventType === "player_bet") {
    const bet = Number(p.betAmount || p.amount || 0);
    if (bet > 0) {
      if (p.deductBalance) {
        rec.balance = Math.max(0, Number(rec.balance || 0) - bet);
      }
      rec.remainingBet = Math.max(0, Number(rec.remainingBet || 0) - bet);
      rec.bets.unshift({ amount: bet, remainingAfter: rec.remainingBet, time: b.time || nowIso });
      updateAgentMemberStats(uid, { addBet: bet });
    }
  }

  rec.updatedAt = nowIso;
  usersStore.set(uid, rec);
  savePersistedStore();
  res.json({ ok: true, data: rec });
});

server.listen(PORT, async () => {
  console.log(`Server running on http://localhost:${PORT}`);
  if (WEBHOOK_URL && TG_API) {
    await tgRequest("setWebhook", { url: WEBHOOK_URL });
  }
});
