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

const GAME_CONFIGS = {
  wingo: { key: "wingo", name: "WinGo", durationSec: 30 },
  like_go_lottery: { key: "like_go_lottery", name: "Like go lottery", durationSec: 30 },
  lottery_7: { key: "lottery_7", name: "7 lottery", durationSec: 60 },
  lottery: { key: "lottery", name: "ထီဂိမ်း", durationSec: 60 },
  dragon_tiger: { key: "dragon_tiger", name: "ကျားနဂါး", durationSec: 20 },
  mini_shan: { key: "mini_shan", name: "မီနီရှမ်း", durationSec: 25 },
  sicbo: { key: "sicbo", name: "Sicbo", durationSec: 25 }
};

function hashSeed(input) {
  const hex = crypto.createHash("sha256").update(String(input)).digest("hex");
  return parseInt(hex.slice(0, 8), 16);
}

function generateDeterministicResult(gameKey, periodId) {
  const seed = hashSeed(`${gameKey}:${periodId}`);

  if (gameKey === "wingo" || gameKey === "like_go_lottery") {
    const number = seed % 10;
    const size = number >= 5 ? "BIG" : "SMALL";
    let color = "VIOLET";
    if (number === 0) color = "RED_VIOLET";
    else if (number === 5) color = "GREEN_VIOLET";
    else if ([1, 3, 7, 9].includes(number)) color = "GREEN";
    else color = "RED";
    return { game: gameKey, periodId, number, size, color };
  }

  if (gameKey === "lottery_7") {
    const drawNumbers = [];
    for (let i = 0; i < 7; i++) {
      drawNumbers.push((hashSeed(`${gameKey}:${periodId}:${i}`) % 49) + 1);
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

// In-memory user wallet/turnover/deposit store (Render free restart ဖြစ်ရင် ပျောက်နိုင်သည်)
const usersStore = new Map();
function emptyUser(uid) {
  return {
    userId: uid,
    balance: 0,
    totalDeposit: 0,
    requiredBet: 0,
    remainingBet: 0,
    deposits: [],
    bonuses: [],
    bets: [],
    updatedAt: null
  };
}

const rooms = {};

function buildPeriodId(gameKey, bucket, startedAt) {
  const datePart = new Date(startedAt).toISOString().slice(0, 10).replace(/-/g, "");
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
    const remainingSec = Math.max(0, Math.ceil((round.endsAt - now) / 1000));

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
      endsAt: round.endsAt,
      serverNow: now
    });
  });
}, 1000);

io.on("connection", (socket) => {
  socket.on("game:join", ({ game }) => {
    const validGames = GAME_CONFIGS[game] ? [game] : Object.keys(GAME_CONFIGS);
    validGames.forEach((gKey) => {
      socket.join(gKey);
      const room = rooms[gKey];
      const now = Date.now();
      socket.emit("game:state", {
        game: gKey,
        round: room.currentRound,
        remainingSec: Math.max(0, Math.ceil((room.currentRound.endsAt - now) / 1000)),
        history: room.history.slice(0, 15),
        serverNow: now
      });
    });
  });

  socket.on("game:get_state", ({ game }) => {
    if (!GAME_CONFIGS[game]) return;
    const room = rooms[game];
    const now = Date.now();
    socket.emit("game:state", {
      game,
      round: room.currentRound,
      remainingSec: Math.max(0, Math.ceil((room.currentRound.endsAt - now) / 1000)),
      history: room.history.slice(0, 15),
      serverNow: now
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

app.post("/api/events", (req, res) => {
  const b = req.body || {};
  const uid = String(b.userId || "").replace(/\D/g, "");
  if (!uid) return res.status(400).json({ ok: false });
  const rec = usersStore.get(uid) || emptyUser(uid);
  const p = b.payload || {};
  const nowIso = new Date().toISOString();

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
