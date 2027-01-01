const express = require("express");
const http = require("http");
const cors = require("cors");
const { Server } = require("socket.io");
const crypto = require("crypto");

const app = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: "*", methods: ["GET", "POST"] }
});

const PORT = process.env.PORT || 3000;
const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN || "9068421591:AAGdIVfge26VtspFddGstSIJ4rqJxNAFy4Q";
const ADMIN_CHAT_ID = process.env.TELEGRAM_ADMIN_CHAT_ID || "";
const TG_API = `https://api.telegram.org/bot${BOT_TOKEN}`;

const GAME_CONFIGS = {
  wingo: { key: "wingo", name: "WinGo", durationSec: 30, salt: "SALT_WG_901" },
  like_go_lottery: { key: "like_go_lottery", name: "Like go lottery", durationSec: 30, salt: "SALT_LG_307" },
  lottery_1: { key: "lottery_1", name: "Lottery 1", durationSec: 60, salt: "SALT_L1_519" },
  lottery_2: { key: "lottery_2", name: "Lottery 2", durationSec: 30, salt: "SALT_L2_843" },
  lottery_7: { key: "lottery_7", name: "7 lottery", durationSec: 60, salt: "SALT_L7_613" },
  lottery: { key: "lottery", name: "ထီဂိမ်း", durationSec: 60, salt: "SALT_LT_197" },
  dragon_tiger: { key: "dragon_tiger", name: "ကျားနဂါး", durationSec: 20, salt: "SALT_DT_401" },
  mini_shan: { key: "mini_shan", name: "မီနီရှမ်း", durationSec: 25, salt: "SALT_MS_733" },
  sicbo: { key: "sicbo", name: "Sicbo", durationSec: 25, salt: "SALT_SB_229" }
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

  if (
    gameKey === "wingo" ||
    gameKey === "like_go_lottery" ||
    gameKey === "lottery_1" ||
    gameKey === "lottery_2"
  ) {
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

  if (gameKey === "dragon_tiger") {
    const ranks = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];
    const suits = ["", "", "", ""];
    const dRankIdx = seed % 13;
    const dSuitIdx = Math.floor(seed / 13) % 4;
    const tRankIdx = Math.floor(seed / 52) % 13;
    const tSuitIdx = Math.floor(seed / 676) % 4;
    const dragonValue = dRankIdx + 1;
    const tigerValue = tRankIdx + 1;
    let winner = "TIE";
    if (dragonValue > tigerValue) winner = "DRAGON";
    else if (tigerValue > dragonValue) winner = "TIGER";
    return {
      game: gameKey,
      periodId,
      dragon: { rank: ranks[dRankIdx], suit: suits[dSuitIdx], value: dragonValue },
      tiger: { rank: ranks[tRankIdx], suit: suits[tSuitIdx], value: tigerValue },
      winner
    };
  }

  if (gameKey === "mini_shan") {
    const ranks = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];
    const suits = ["", "", "", ""];
    const cardPoints = (rIdx) => (rIdx >= 9 ? 0 : rIdx + 1);
    const drawHand = (offset) => {
      const c1r = Math.floor(seed / (1 + offset)) % 13;
      const c1s = Math.floor(seed / (13 + offset)) % 4;
      const c2r = Math.floor(seed / (52 + offset)) % 13;
      const c2s = Math.floor(seed / (208 + offset)) % 4;
      const total = (cardPoints(c1r) + cardPoints(c2r)) % 10;
      const multiplier = c1r === c2r || c1s === c2s ? 2 : 1;
      return {
        cards: [
          { rank: ranks[c1r], suit: suits[c1s] },
          { rank: ranks[c2r], suit: suits[c2s] }
        ],
        points: total,
        multiplier
      };
    };
    const banker = drawHand(3);
    const player = drawHand(19);
    let outcome = "DRAW";
    if (player.points > banker.points) outcome = "PLAYER_WIN";
    else if (banker.points > player.points) outcome = "BANKER_WIN";
    return { game: gameKey, periodId, banker, player, outcome };
  }

  if (gameKey === "sicbo") {
    const d1 = (seed % 6) + 1;
    const d2 = (Math.floor(seed / 6) % 6) + 1;
    const d3 = (Math.floor(seed / 36) % 6) + 1;
    const total = d1 + d2 + d3;
    const isTriple = d1 === d2 && d2 === d3;
    const size = isTriple ? "TRIPLE" : total >= 11 ? "BIG" : "SMALL";
    return { game: gameKey, periodId, dice: [d1, d2, d3], total, isTriple, size };
  }

  return { game: gameKey, periodId };
}

// In-memory user wallet/turnover/deposit/withdraw store (Render free restart ဖြစ်ရင် ပျောက်နိုင်သည်)
const usersStore = new Map();
const depositRequestsStore = new Map();
const withdrawRequestsStore = new Map();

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

function fmtK(n) {
  return "K" + Number(n || 0).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

async function tgRequest(method, body) {
  if (!BOT_TOKEN || typeof fetch !== "function") return null;
  const res = await fetch(`${TG_API}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });
  return res.json().catch(() => null);
}

function buildDepositMessageText(rec) {
  return [
    " <b>ငွေသွင်းတောင်းဆိုချက်အသစ်</b>",
    ` <b>ID နံပါတ်:</b> <code>${rec.userId}</code>`,
    ` <b>နည်းလမ်း:</b> ${rec.methodLabel}`,
    ` <b>ငွေပမာဏ:</b> ${fmtK(rec.amount)}`,
    ` <b>ဘောနပ်:</b> ${fmtK(rec.bonus)}`,
    ` <b>လုပ်ငန်းစဉ် ID (၅ လုံး):</b> <code>${rec.txCode}</code>`,
    ` <b>အချိန်:</b> ${rec.time}`
  ].join("\n");
}

function buildWithdrawMessageText(rec) {
  return [
    " <b>ငွေထုတ်</b>",
    ` <b>ဂိမ်း ID:</b> <code>${rec.userId}</code>`,
    ` <b>ငွေထုတ် ph:</b> <code>${rec.phone || "-"}</code>`,
    ` <b>နည်းလမ်း:</b> ${rec.methodLabel || "-"}`,
    ` <b>ငွေထုတ်ပမာဏ:</b> ${fmtK(rec.amount)}`,
    ` <b>အချိန်:</b> ${rec.time}`
  ].join("\n");
}

async function sendDepositToTelegram(rec) {
  if (!ADMIN_CHAT_ID) return null;
  const tgRes = await tgRequest("sendMessage", {
    chat_id: ADMIN_CHAT_ID,
    text: buildDepositMessageText(rec),
    parse_mode: "HTML",
    reply_markup: {
      inline_keyboard: [
        [
          { text: " အောင်မြင်ပါသည်", callback_data: `approve:${rec.id}` },
          { text: " ပယ်ချလိုက်ပါပြီ", callback_data: `reject:${rec.id}` }
        ]
      ]
    }
  });

  if (tgRes && tgRes.ok && tgRes.result) {
    rec.telegramChatId = tgRes.result.chat.id;
    rec.telegramMessageId = tgRes.result.message_id;
  }
  return tgRes;
}

async function sendWithdrawToTelegram(rec) {
  if (!ADMIN_CHAT_ID) return null;
  const tgRes = await tgRequest("sendMessage", {
    chat_id: ADMIN_CHAT_ID,
    text: buildWithdrawMessageText(rec),
    parse_mode: "HTML",
    reply_markup: {
      inline_keyboard: [
        [
          { text: " ငွေထုတ်အောင်မြင်သည်", callback_data: `wd_approve:${rec.id}` },
          { text: " မအောင်မြင်ပါ", callback_data: `wd_reject:${rec.id}` }
        ]
      ]
    }
  });

  if (tgRes && tgRes.ok && tgRes.result) {
    rec.telegramChatId = tgRes.result.chat.id;
    rec.telegramMessageId = tgRes.result.message_id;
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
  res.json({ ok: true, wallet: { userId: uid, balance: rec.balance, totalDeposit: rec.totalDeposit, updatedAt: nowIso } });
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

        io.emit("withdraw:updated", {
          userId: wd.userId,
          requestId: wd.id,
          status: "approved",
          balance: userRec.balance
        });

        badge = "\n\n <b>အခြေအနေ: ငွေထုတ်အောင်မြင်သည်</b>";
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

        badge = "\n\n <b>အခြေအနေ: မအောင်မြင်ပါ</b>";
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

    const dep = depositRequestsStore.get(requestId);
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
        dep.credited = true;

        io.emit("wallet:updated", {
          userId: dep.userId,
          balance: userRec.balance,
          requestId: dep.id
        });
      }
      badge = "\n\n <b>အခြေအနေ: အောင်မြင်ပါသည် (အကောင့်ထဲ ငွေထည့်ပြီးပါပြီ)</b>";
      await tgRequest("answerCallbackQuery", {
        callback_query_id: cq.id,
        text: "အကောင့်ထဲ ငွေသွင်းထည့်ပြီးပါပြီ။"
      });
    } else if (action === "reject") {
      dep.status = "rejected";
      badge = "\n\n <b>အခြေအနေ: ပယ်ချလိုက်ပါပြီ</b>";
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
    await sendDepositToTelegram(depRecord).catch(() => {});
    return res.json({ ok: true, requestId, status: "pending" });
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
    await sendWithdrawToTelegram(wdRecord).catch(() => {});
    return res.json({ ok: true, requestId, status: "pending", balance: rec.balance });
  }

  if (b.eventType === "deposit") {
    const amt = Number(p.amount || 0);
    if (amt > 0) {
      rec.totalDeposit = Number(rec.totalDeposit || 0) + amt;
      rec.deposits.unshift({ amount: amt, note: p.note || "ငွေသွင်း", time: b.time || nowIso });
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
    const bet = Number(p.betAmount || 0);
    rec.remainingBet = Math.max(0, Number(rec.remainingBet || 0) - bet);
    rec.bets.unshift({ amount: bet, remainingAfter: rec.remainingBet, time: b.time || nowIso });
  }

  rec.updatedAt = nowIso;
  usersStore.set(uid, rec);
  res.json({ ok: true, data: rec });
});

server.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
