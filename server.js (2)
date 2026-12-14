const express = require("express");
const http = require("http");
const cors = require("cors");
const WebSocket = require("ws");
const { Server } = require("socket.io");

const app = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: "*", methods: ["GET", "POST"] }
});

const wss = new WebSocket.Server({ noServer: true });

server.on("upgrade", (req, socket, head) => {
  const urlPath = (req.url || "").split("?")[0];
  if (urlPath.startsWith("/socket.io")) {
    return;
  }
  wss.handleUpgrade(req, socket, head, (ws) => {
    wss.emit("connection", ws, req);
  });
});

const PORT = process.env.PORT || 3000;

// ==================== CONFIG ====================
const TG_BOT_TOKEN = "9126836561:AAHP1yQ1qOtVaJ9jAfDNIToaTtnpGCTLI2U";
const TG_ADMIN_CHAT_ID = "8282362942";

const MIN_WITHDRAW_AMOUNT = 10000;
const MAX_WITHDRAW_AMOUNT = 1000000;
const MAX_WITHDRAW_DAILY = 5;
const MAX_WP_TIME_DIFF_MS = 30 * 60 * 1000;

const LOTTERY_TICKET_PRICE = 1000;
const LOTTERY_GRAND_PRIZE = 500000;
const DEFAULT_YESTERDAY_LOTTERY_NUMBER = "48291037";
const TAKEN_LOTTERY_NUMBERS = ["11111111", "22222222", "88888888", "99999999"];
const DEFAULT_SEVEN_DAY_LOTTERY = [
  { date: "10.12.2026", number: "48291037" },
  { date: "09.12.2026", number: "55102948" },
  { date: "08.12.2026", number: "62910485" },
  { date: "07.12.2026", number: "28491024" },
  { date: "06.12.2026", number: "91827364" },
  { date: "05.12.2026", number: "14253647" },
  { date: "04.12.2026", number: "83726154" }
];

const WINGO_START_PERIOD = 202512142030509000n;
const WINGO_INITIAL_BALLS = [7, 6, 2, 7, 9, 9, 5, 4];

// ==================== DATA STORES ====================
const wallets = new Map();
const referrers = new Map();
const downlineStats = new Map();
const userLotteryTickets = new Map();

const depositRequests = [];
const wpIncomingPayments = [];
const withdrawRequests = [];

let currentDailyLotteryDraw = null;
let lastBroadcastLotteryDayKey = "";

// ==================== WALLET & REFERRAL HELPERS ====================
function getBalance(userId) {
  const uid = String(userId || "").trim();
  if (!uid) return 0;
  if (!wallets.has(uid)) wallets.set(uid, 0);
  return Number(wallets.get(uid)) || 0;
}

function setBalance(userId, nextAmount) {
  const uid = String(userId || "").trim();
  if (!uid) return 0;
  const clean = Math.max(0, Math.round((Number(nextAmount) || 0) * 100) / 100);
  wallets.set(uid, clean);
  return clean;
}

function emitWalletSync(userId, balance) {
  const uid = String(userId || "").trim();
  if (!uid) return;
  for (const [, sock] of io.sockets.sockets) {
    if (sock.data && sock.data.userId === uid) {
      sock.emit("wallet:sync", { balance });
    }
  }
}

function bindReferrer(userId, referrerId) {
  const uid = String(userId || "").trim();
  const ref = String(referrerId || "").trim();
  if (!uid || !ref || uid === ref) return;
  if (!referrers.has(uid)) {
    referrers.set(uid, ref);
    if (!downlineStats.has(ref)) {
      downlineStats.set(ref, { count: 0, totalDeposit: 0 });
    }
    const st = downlineStats.get(ref);
    st.count += 1;
  }
}

function recordDownlineDeposit(userId, amount, explicitRefId) {
  const uid = String(userId || "").trim();
  const amt = Number(amount) || 0;
  if (!uid || amt <= 0) return;

  const ref = explicitRefId || referrers.get(uid);
  if (!ref) return;

  if (!referrers.has(uid)) {
    referrers.set(uid, ref);
  }
  if (!downlineStats.has(ref)) {
    downlineStats.set(ref, { count: 0, totalDeposit: 0 });
  }
  const st = downlineStats.get(ref);
  st.totalDeposit += amt;
}

// ==================== BONUS & TIME HELPERS ====================
function getDepositBonusAmount(amount) {
  const amt = Number(amount) || 0;
  if (amt === 30000) return 900;
  if (amt === 50000) return 1500;
  if (amt === 100000) return 3000;
  if (amt === 300000) return 9000;
  if (amt === 500000) return 15000;
  if (amt === 800000) return 24000;
  if (amt === 1000000) return 30000;
  return 0;
}

function formatReadableTime(dInput) {
  const d = dInput ? new Date(dInput) : new Date();
  if (isNaN(d.getTime())) return new Date().toLocaleString("en-GB");
  const pad = (n) => String(n).padStart(2, "0");
  return (
    d.getFullYear() +
    "-" +
    pad(d.getMonth() + 1) +
    "-" +
    pad(d.getDate()) +
    " " +
    pad(d.getHours()) +
    ":" +
    pad(d.getMinutes()) +
    ":" +
    pad(d.getSeconds())
  );
}

// ==================== SHARED DAILY 5:00 PM LOTTERY ENGINE ====================
function pad2(n) {
  return n < 10 ? "0" + n : String(n);
}

function getTodayDateMeta(dInput) {
  const d = dInput ? new Date(dInput) : new Date();
  const dayKey = d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate());
  const displayDate = pad2(d.getDate()) + "." + pad2(d.getMonth() + 1) + "." + d.getFullYear();
  return { dayKey, displayDate };
}

function isPastFivePmServer(dInput) {
  const now = dInput ? new Date(dInput) : new Date();
  return now.getHours() > 17 || (now.getHours() === 17 && (now.getMinutes() > 0 || now.getSeconds() > 0));
}

function normalizeEightDigits(raw) {
  const burmeseMap = {
    "၀": "0", "၁": "1", "၂": "2", "၃": "3", "၄": "4",
    "၅": "5", "၆": "6", "၇": "7", "၈": "8", "၉": "9"
  };
  return String(raw || "")
    .replace(/[၀-၉]/g, (ch) => (burmeseMap[ch] !== undefined ? burmeseMap[ch] : ""))
    .replace(/[^0-9]/g, "")
    .slice(0, 8);
}

function getBlockedLotteryNumbersMap() {
  const blocked = {};
  for (const t of TAKEN_LOTTERY_NUMBERS) {
    const clean = normalizeEightDigits(t);
    if (clean.length === 8) blocked[clean] = true;
  }
  for (const [, list] of userLotteryTickets.entries()) {
    if (!Array.isArray(list)) continue;
    for (const item of list) {
      const clean = normalizeEightDigits(item && item.number);
      if (clean.length === 8) blocked[clean] = true;
    }
  }
  return blocked;
}

function pickNonWinningEightDigitLottery() {
  const blocked = getBlockedLotteryNumbersMap();
  let candidate = "";

  for (let i = 0; i < 500; i++) {
    candidate = Array.from({ length: 8 }, () => String(Math.floor(Math.random() * 10))).join("");
    if (!blocked[candidate]) return candidate;
  }

  for (let pos = 7; pos >= 0; pos--) {
    for (let d = 0; d <= 9; d++) {
      const alt = candidate.slice(0, pos) + String(d) + candidate.slice(pos + 1);
      if (!blocked[alt]) return alt;
    }
  }

  return candidate;
}

function settleLotteryTicketsForTodayDraw(drawObj) {
  if (!drawObj || !drawObj.number) return;
  const winNum = normalizeEightDigits(drawObj.number);

  for (const [uid, list] of userLotteryTickets.entries()) {
    if (!Array.isArray(list)) continue;
    let creditedForUser = 0;

    for (const ticket of list) {
      if (ticket.settledForDayKey === drawObj.dayKey) continue;
      const myNum = normalizeEightDigits(ticket.number);
      ticket.settledForDayKey = drawObj.dayKey;

      if (myNum === winNum) {
        ticket.status = "ထီပေါက်ပါသည်!";
        ticket.wonAmount = LOTTERY_GRAND_PRIZE;
        creditedForUser += LOTTERY_GRAND_PRIZE;
      } else {
        ticket.status = "ထီမပေါက်ပါ";
        ticket.wonAmount = 0;
      }
    }

    if (creditedForUser > 0) {
      const nextBal = setBalance(uid, getBalance(uid) + creditedForUser);
      emitWalletSync(uid, nextBal);
    }
  }
}

function ensureDailyLotteryDraw() {
  const now = new Date();
  const meta = getTodayDateMeta(now);
  const pastFive = isPastFivePmServer(now);
  const blocked = getBlockedLotteryNumbersMap();

  if (pastFive) {
    if (
      !currentDailyLotteryDraw ||
      currentDailyLotteryDraw.dayKey !== meta.dayKey ||
      blocked[currentDailyLotteryDraw.number]
    ) {
      currentDailyLotteryDraw = {
        dayKey: meta.dayKey,
        displayDate: meta.displayDate,
        number: pickNonWinningEightDigitLottery(),
        drawnAt: now.toISOString()
      };
    }
    settleLotteryTicketsForTodayDraw(currentDailyLotteryDraw);
  } else {
    currentDailyLotteryDraw = null;
  }

  const sevenDayResults = DEFAULT_SEVEN_DAY_LOTTERY.map((r) => ({
    date: r.date,
    number: r.number,
    isTodayDraw: false
  }));

  if (currentDailyLotteryDraw && currentDailyLotteryDraw.number) {
    const filtered = sevenDayResults.filter((r) => r.date !== currentDailyLotteryDraw.displayDate);
    filtered.unshift({
      date: currentDailyLotteryDraw.displayDate,
      number: currentDailyLotteryDraw.number,
      isTodayDraw: true
    });
    return {
      drawnToday: true,
      todayDraw: currentDailyLotteryDraw,
      yesterdayNumber: currentDailyLotteryDraw.number,
      sevenDayResults: filtered.slice(0, 7)
    };
  }

  return {
    drawnToday: false,
    todayDraw: null,
    yesterdayNumber: DEFAULT_YESTERDAY_LOTTERY_NUMBER,
    sevenDayResults: sevenDayResults.slice(0, 7)
  };
}

function getUserTicketsWithLiveStatus(userId) {
  const uid = String(userId || "17651668").trim();
  const drawState = ensureDailyLotteryDraw();
  const todayKey = getTodayDateMeta(new Date()).dayKey;
  const list = Array.isArray(userLotteryTickets.get(uid)) ? userLotteryTickets.get(uid) : [];

  return list.map((t) => {
    let statusText = t.status || "ထီပေါက်ရန် စောင့်ဆိုင်းနေသည်";
    if (drawState.drawnToday && drawState.todayDraw) {
      const isWin = normalizeEightDigits(t.number) === normalizeEightDigits(drawState.todayDraw.number);
      statusText = isWin ? "ထီပေါက်ပါသည်!" : "ထီမပေါက်ပါ";
    } else if (t.dayKey && t.dayKey < todayKey) {
      statusText = "ထီမပေါက်ပါ";
    }
    return Object.assign({}, t, { status: statusText });
  });
}

function buildLotterySnapshot(userId) {
  const uid = String(userId || "17651668").trim();
  const drawState = ensureDailyLotteryDraw();
  return {
    ok: true,
    userId: uid,
    ticketPrice: LOTTERY_TICKET_PRICE,
    grandPrize: LOTTERY_GRAND_PRIZE,
    drawnToday: drawState.drawnToday,
    todayDraw: drawState.todayDraw,
    yesterdayNumber: drawState.yesterdayNumber,
    sevenDayResults: drawState.sevenDayResults,
    myTickets: getUserTicketsWithLiveStatus(uid),
    balance: getBalance(uid)
  };
}

function purchaseLotteryTicket(payload) {
  const uid = String(payload?.userId || "17651668").trim();
  const cleanNum = normalizeEightDigits(payload?.number);

  if (!uid) return { ok: false, message: "User ID မရှိပါ။" };
  if (cleanNum.length !== 8) {
    return { ok: false, message: "ထီနံပါတ် ၈ လုံး ပြည့်အောင် သင်္ချာဂဏန်း (0-9) ဖြင့် ရေးပါ။" };
  }

  const blocked = getBlockedLotteryNumbersMap();
  if (blocked[cleanNum]) {
    return { ok: false, message: "အခြားလူ နံပါတ်နဲ့ တူညီနေသည်" };
  }

  const curBal = getBalance(uid);
  if (curBal < LOTTERY_TICKET_PRICE) {
    return { ok: false, message: "လက်ကျန်ငွေ မလုံလောက်ပါ (လိုအပ်ငွေ 1000ks)" };
  }

  const nextBal = setBalance(uid, curBal - LOTTERY_TICKET_PRICE);
  const now = new Date();
  const meta = getTodayDateMeta(now);
  let hr12 = now.getHours() % 12;
  if (hr12 === 0) hr12 = 12;

  const drawState = ensureDailyLotteryDraw();
  const isAlreadyDrawn = !!(drawState.drawnToday && drawState.todayDraw);
  const isWinNow = isAlreadyDrawn && cleanNum === normalizeEightDigits(drawState.todayDraw.number);

  const ticket = {
    id: "LKT_" + Date.now() + "_" + Math.floor(100 + Math.random() * 900),
    userId: uid,
    number: cleanNum,
    dateStr: now.getDate() + "." + (now.getMonth() + 1) + "." + now.getFullYear() + ".",
    timeStr: hr12 + ":" + pad2(now.getMinutes()),
    dayKey: meta.dayKey,
    settledForDayKey: isAlreadyDrawn ? drawState.todayDraw.dayKey : null,
    wonAmount: isWinNow ? LOTTERY_GRAND_PRIZE : 0,
    status: isAlreadyDrawn ? (isWinNow ? "ထီပေါက်ပါသည်!" : "ထီမပေါက်ပါ") : "ထီပေါက်ရန် စောင့်ဆိုင်းနေသည်",
    createdAt: now.toISOString()
  };

  if (!userLotteryTickets.has(uid)) {
    userLotteryTickets.set(uid, []);
  }
  userLotteryTickets.get(uid).unshift(ticket);

  if (
    currentDailyLotteryDraw &&
    normalizeEightDigits(currentDailyLotteryDraw.number) === cleanNum
  ) {
    currentDailyLotteryDraw.number = pickNonWinningEightDigitLottery();
    settleLotteryTicketsForTodayDraw(currentDailyLotteryDraw);
    io.emit("lottery:draw", {
      drawnToday: true,
      todayDraw: currentDailyLotteryDraw,
      yesterdayNumber: currentDailyLotteryDraw.number,
      sevenDayResults: ensureDailyLotteryDraw().sevenDayResults
    });
  }

  emitWalletSync(uid, nextBal);

  return {
    ok: true,
    ticket,
    balance: nextBal,
    snapshot: buildLotterySnapshot(uid)
  };
}

// ==================== ROUND GAME ENGINE (WIN GO / LIKE GO / BULL BULL) ====================
function getWingoBurmeseInfo(n) {
  const num = Number(n);
  const size = num >= 5 ? "အကြီး" : "သေး";
  let color = "အနီရောင်";
  let badgeClass = "red";
  let dotsHtml = '<span class="wjs-dot red"></span>';

  if (num === 0) {
    color = "အနီရောင်/ခရမ်းရောင်";
    badgeClass = "red-violet";
    dotsHtml = '<span class="wjs-dot red"></span><span class="wjs-dot violet"></span>';
  } else if (num === 5) {
    color = "အစိမ်းရောင်/ခရမ်းရောင်";
    badgeClass = "green-violet";
    dotsHtml = '<span class="wjs-dot green"></span><span class="wjs-dot violet"></span>';
  } else if (num % 2 === 1) {
    color = "အစိမ်းရောင်";
    badgeClass = "green";
    dotsHtml = '<span class="wjs-dot green"></span>';
  }

  return { num, size, color, badgeClass, dotsHtml };
}

function makePeriodId(room, seq) {
  if (room && room.game === "wingo" && typeof room.periodBig === "bigint") {
    return room.periodBig.toString();
  }
  const prefix = typeof room === "string" ? room : `${room.game}_${room.mode}`;
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}${m}${day}${String(prefix).toUpperCase()}${String(seq).padStart(4, "0")}`;
}

function classifyWingoNumber(num) {
  const n = Number(num);
  const size = n >= 5 ? "Big" : "Small";
  const parity = n % 2 === 0 ? "Even" : "Odd";
  let color = "Red";
  let colors = ["Red"];

  if (n === 0) {
    color = "Red + Violet";
    colors = ["Red", "Violet"];
  } else if (n === 5) {
    color = "Green + Violet";
    colors = ["Green", "Violet"];
  } else if (n % 2 === 1) {
    color = "Green";
    colors = ["Green"];
  }
  return { number: n, color, colors, size, parity };
}

function calcWingoPayout(bet, info) {
  const sel = String(bet.selection || "").trim();
  const stake = Number(bet.amount) || 0;
  if (stake <= 0) return 0;

  if (/^[0-9]$/.test(sel)) {
    return Number(sel) === info.number ? stake * 9 : 0;
  }

  const lower = sel.toLowerCase();
  if (lower === "green" || sel === "အစိမ်းရောင်") {
    if (!info.colors.includes("Green")) return 0;
    return info.number === 5 ? stake * 1.5 : stake * 2;
  }
  if (lower === "red" || sel === "အနီရောင်") {
    if (!info.colors.includes("Red")) return 0;
    return info.number === 0 ? stake * 1.5 : stake * 2;
  }
  if (lower === "violet" || sel === "ခရမ်းရောင်") {
    return info.colors.includes("Violet") ? stake * 4.5 : 0;
  }
  if (lower === "big" || sel === "အကြီး") return info.size === "Big" ? stake * 2 : 0;
  if (lower === "small" || sel === "သေး") return info.size === "Small" ? stake * 2 : 0;

  return 0;
}

function createRoundRoom(gameType, modeKey, duration) {
  const isWingo = gameType === "wingo";
  const initialWingoHistory = [];
  if (isWingo) {
    for (let i = 1; i <= 10; i++) {
      const ball = WINGO_INITIAL_BALLS[(i - 1) % WINGO_INITIAL_BALLS.length];
      const info = getWingoBurmeseInfo(ball);
      initialWingoHistory.push({
        game: "wingo",
        mode: modeKey,
        modeSec: duration,
        period: (WINGO_START_PERIOD - BigInt(i)).toString(),
        number: info.num,
        num: info.num,
        size: info.size,
        color: info.color,
        badgeClass: info.badgeClass,
        dotsHtml: info.dotsHtml
      });
    }
  }

  return {
    game: gameType,
    mode: modeKey,
    duration,
    remain: duration,
    periodSeq: 1,
    periodBig: isWingo ? WINGO_START_PERIOD : null,
    recentBalls: isWingo ? WINGO_INITIAL_BALLS.slice() : [],
    bets: [],
    history: isWingo ? initialWingoHistory : []
  };
}

const ROUND_ROOMS = {
  "wingo:30s": createRoundRoom("wingo", "30s", 30),
  "wingo:1m": createRoundRoom("wingo", "1m", 60),
  "wingo:3m": createRoundRoom("wingo", "3m", 180),
  "wingo:5m": createRoundRoom("wingo", "5m", 300),
  "likego:30s": createRoundRoom("likego", "30s", 30),
  "likego:1m": createRoundRoom("likego", "1m", 60),
  "bullbull:30s": createRoundRoom("bullbull", "30s", 30),
  "bullbull:1m": createRoundRoom("bullbull", "1m", 60)
};

function getRoomKey(game, mode) {
  const g = String(game || "wingo").toLowerCase().trim();
  const m = String(mode || "30s").toLowerCase().trim();
  const direct = `${g}:${m}`;
  if (ROUND_ROOMS[direct]) return direct;
  if (g === "likego") return ROUND_ROOMS[`likego:${m}`] ? `likego:${m}` : "likego:30s";
  if (g === "bullbull") return ROUND_ROOMS[`bullbull:${m}`] ? `bullbull:${m}` : "bullbull:30s";
  return ROUND_ROOMS[`wingo:${m}`] ? `wingo:${m}` : "wingo:30s";
}

function buildWingoModesSnapshot() {
  const mapModes = {
    30: ROUND_ROOMS["wingo:30s"],
    60: ROUND_ROOMS["wingo:1m"],
    180: ROUND_ROOMS["wingo:3m"],
    300: ROUND_ROOMS["wingo:5m"]
  };

  const modes = {};
  for (const [sec, r] of Object.entries(mapModes)) {
    if (!r) continue;
    modes[sec] = {
      period: makePeriodId(r, r.periodSeq),
      remain: r.remain,
      remaining: r.remain,
      duration: r.duration,
      recentBalls: r.recentBalls ? r.recentBalls.slice() : [],
      history: r.history ? r.history.slice() : []
    };
  }

  return {
    ok: true,
    serverTime: Date.now(),
    modes
  };
}

function broadcastRawWs(payload) {
  const raw = JSON.stringify(payload);
  wss.clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(raw);
    }
  });
}

wss.on("connection", (ws) => {
  ws.send(
    JSON.stringify({
      type: "snapshot",
      data: buildWingoModesSnapshot()
    })
  );
});

function generateRoundResult(room) {
  const periodId = makePeriodId(room, room.periodSeq);

  if (room.game === "bullbull") {
    const bullLevels = [
      "No Bull", "Bull 1", "Bull 2", "Bull 3", "Bull 4",
      "Bull 5", "Bull 6", "Bull 7", "Bull 8", "Bull 9", "Bull Bull"
    ];
    const bankerIdx = Math.floor(Math.random() * bullLevels.length);
    const playerIdx = Math.floor(Math.random() * bullLevels.length);
    const winner = playerIdx > bankerIdx ? "player" : playerIdx < bankerIdx ? "banker" : "tie";

    return {
      period: periodId,
      bankerHand: bullLevels[bankerIdx],
      playerHand: bullLevels[playerIdx],
      bankerScore: bankerIdx,
      playerScore: playerIdx,
      winner,
      settledAt: new Date().toISOString()
    };
  }

  const winningNumber = Math.floor(Math.random() * 10);
  const info = classifyWingoNumber(winningNumber);
  const mmInfo = getWingoBurmeseInfo(winningNumber);

  if (room.game === "wingo") {
    room.recentBalls.unshift(mmInfo.num);
    if (room.recentBalls.length > 8) room.recentBalls.pop();
  }

  return {
    period: periodId,
    number: info.number,
    num: mmInfo.num,
    size: mmInfo.size,
    color: mmInfo.color,
    badgeClass: mmInfo.badgeClass,
    dotsHtml: mmInfo.dotsHtml,
    enColor: info.color,
    enSize: info.size,
    parity: info.parity,
    settledAt: new Date().toISOString()
  };
}

function calcRoomBetPayout(room, bet, resultObj) {
  const sel = String(bet.selection || "").trim().toLowerCase();
  const stake = Number(bet.amount) || 0;
  if (stake <= 0) return 0;

  if (room.game === "bullbull") {
    if (sel === "player" || sel === "p") {
      if (resultObj.winner === "player") return stake * 2;
      if (resultObj.winner === "tie") return stake;
      return 0;
    }
    if (sel === "banker" || sel === "b") {
      if (resultObj.winner === "banker") return stake * 2;
      if (resultObj.winner === "tie") return stake;
      return 0;
    }
    if (sel === "tie" || sel === "t") {
      return resultObj.winner === "tie" ? stake * 8 : 0;
    }
    if (sel === "bullbull" || sel === "bull") {
      return resultObj.playerScore === 10 || resultObj.bankerScore === 10 ? stake * 5 : 0;
    }
    return 0;
  }

  const info = classifyWingoNumber(resultObj.number);
  return calcWingoPayout(bet, info);
}

function settleRoomRound(roomKey) {
  const room = ROUND_ROOMS[roomKey];
  if (!room) return;

  const resultObj = generateRoundResult(room);
  const roundRecord = Object.assign({ game: room.game, mode: room.mode }, resultObj);

  room.history.unshift(roundRecord);
  if (room.history.length > 30) {
    room.history.length = 30;
  }

  const userPayouts = new Map();
  for (const bet of room.bets) {
    const winAmt = calcRoomBetPayout(room, bet, resultObj);
    bet.winAmount = winAmt;
    bet.status = winAmt > 0 ? "win" : "lose";
    if (winAmt > 0) {
      userPayouts.set(bet.userId, (userPayouts.get(bet.userId) || 0) + winAmt);
    }
  }

  for (const [uid, payout] of userPayouts.entries()) {
    const nextBal = setBalance(uid, getBalance(uid) + payout);
    emitWalletSync(uid, nextBal);

    for (const [, sock] of io.sockets.sockets) {
      if (sock.data && sock.data.userId === uid) {
        const payPayload = {
          game: room.game,
          mode: room.mode,
          period: resultObj.period,
          winAmount: payout,
          balance: nextBal
        };
        sock.emit("game:payout", payPayload);
        if (room.game === "wingo") sock.emit("wingo:payout", payPayload);
        if (room.game === "likego") sock.emit("likego:payout", payPayload);
        if (room.game === "bullbull") sock.emit("bullbull:payout", payPayload);
      }
    }
  }

  const broadcastPayload = {
    game: room.game,
    mode: room.mode,
    round: roundRecord,
    history: room.history,
    recentBalls: room.recentBalls
  };

  io.emit("game:result", broadcastPayload);
  if (room.game === "wingo") io.emit("wingo:result", broadcastPayload);
  if (room.game === "likego") io.emit("likego:result", broadcastPayload);
  if (room.game === "bullbull") io.emit("bullbull:result", broadcastPayload);

  room.bets = [];
  room.periodSeq += 1;
  if (room.game === "wingo" && typeof room.periodBig === "bigint") {
    room.periodBig = room.periodBig + 1n;
  }
  room.remain = room.duration;
}

setInterval(() => {
  const drawState = ensureDailyLotteryDraw();
  if (
    drawState.drawnToday &&
    drawState.todayDraw &&
    drawState.todayDraw.dayKey !== lastBroadcastLotteryDayKey
  ) {
    lastBroadcastLotteryDayKey = drawState.todayDraw.dayKey;
    io.emit("lottery:draw", {
      drawnToday: true,
      todayDraw: drawState.todayDraw,
      yesterdayNumber: drawState.yesterdayNumber,
      sevenDayResults: drawState.sevenDayResults
    });
  }

  const settledWingoRounds = [];

  for (const roomKey of Object.keys(ROUND_ROOMS)) {
    const room = ROUND_ROOMS[roomKey];
    const periodId = makePeriodId(room, room.periodSeq);

    const tickPayload = {
      game: room.game,
      mode: room.mode,
      period: periodId,
      remain: room.remain,
      remaining: room.remain,
      duration: room.duration
    };

    io.emit("game:tick", tickPayload);
    if (room.game === "wingo") io.emit("wingo:tick", tickPayload);
    if (room.game === "likego") io.emit("likego:tick", tickPayload);
    if (room.game === "bullbull") io.emit("bullbull:tick", tickPayload);

    if (room.remain <= 1) {
      const finishedPeriodStr = periodId;
      const beforeHistoryTop = room.history[0];
      settleRoomRound(roomKey);
      if (room.game === "wingo") {
        const latestEntry = room.history[0] || beforeHistoryTop;
        const secMap = { "30s": 30, "1m": 60, "3m": 180, "5m": 300 };
        settledWingoRounds.push({
          modeSec: secMap[room.mode] || room.duration,
          period: finishedPeriodStr,
          resInfo: latestEntry
            ? getWingoBurmeseInfo(latestEntry.num !== undefined ? latestEntry.num : latestEntry.number)
            : getWingoBurmeseInfo(0)
        });
      }
    } else {
      room.remain -= 1;
    }
  }

  broadcastRawWs({
    type: "tick",
    data: buildWingoModesSnapshot(),
    settledRounds: settledWingoRounds
  });
}, 1000);

// ==================== DEPOSIT & TG ALERT + AUTO CREDIT ====================
function emitPendingDepositsToAdmins() {
  io.emit(
    "deposit:adminList",
    depositRequests.filter((r) => r.status === "pending")
  );
}

async function notifyTelegramDeposit(reqItem) {
  if (!TG_BOT_TOKEN || !TG_ADMIN_CHAT_ID || !reqItem) return;

  const bonusText = reqItem.bonusAmount > 0
    ? `\n• *ဘောနပ်စ်:* *+K ${Number(reqItem.bonusAmount).toLocaleString("en-US")}*`
    : "";

  const text =
    "💰 *ငွေသွင်း တောင်းဆိုမှု အသစ်ဝင်လာသည်*\n\n" +
    "• *UID:* `" + reqItem.userId + "`\n" +
    "• *နည်းလမ်း:* *" + reqItem.method + "*\n" +
    "• *ငွေသွင်းပမာဏ:* *K " + Number(reqItem.amount || 0).toLocaleString("en-US") + "*" +
    bonusText + "\n" +
    "• *နောက်ဆုံး ၅ လုံး:* `" + (reqItem.last5 || "") + "`\n" +
    "• *အချိန်:* `" + (reqItem.timeText || formatReadableTime(reqItem.createdAt)) + "`\n" +
    "• *Order ID:* `" + reqItem.id + "`";

  try {
    await fetch("https://api.telegram.org/bot" + TG_BOT_TOKEN + "/sendMessage", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: TG_ADMIN_CHAT_ID,
        text,
        parse_mode: "Markdown",
        reply_markup: {
          inline_keyboard: [
            [
              { text: "ခနစောင့်ဆိုင်းပေးပါ", callback_data: `dep_wait|${reqItem.userId}|${reqItem.id}` },
              { text: "ငွေသွင်းရောက်ရှိပါသည်", callback_data: `dep_ok|${reqItem.userId}|${(Number(reqItem.amount) || 0) + (Number(reqItem.bonusAmount) || 0)}|${reqItem.id}` }
            ]
          ]
        }
      })
    });
  } catch (err) {
    console.error("TG deposit notify error:", err);
  }
}

function creditApprovedDeposit(reqItem, isAuto) {
  if (!reqItem || reqItem.status !== "pending") return null;
  reqItem.status = "approved";
  if (isAuto) reqItem.autoVerified = true;

  const baseAmt = Number(reqItem.amount) || 0;
  const bonusAmt =
    typeof reqItem.bonusAmount === "number" && reqItem.bonusAmount >= 0
      ? reqItem.bonusAmount
      : getDepositBonusAmount(baseAmt);
  const totalCredit = baseAmt + bonusAmt;

  const currentBal = getBalance(reqItem.userId);
  const nextBal = setBalance(reqItem.userId, currentBal + totalCredit);

  recordDownlineDeposit(reqItem.userId, baseAmt, reqItem.referrerId || null);
  emitWalletSync(reqItem.userId, nextBal);

  const statusPayload = {
    id: reqItem.id,
    requestId: reqItem.id,
    userId: reqItem.userId,
    method: reqItem.method,
    status: "approved",
    auto: Boolean(isAuto),
    amount: baseAmt,
    bonusAmount: bonusAmt,
    totalCredit,
    balance: nextBal
  };

  io.emit("deposit:approved", statusPayload);

  for (const [, sock] of io.sockets.sockets) {
    if (sock.data && sock.data.userId === reqItem.userId) {
      sock.emit("deposit:status", statusPayload);
    }
  }

  emitPendingDepositsToAdmins();
  return { nextBal, bonusAmt, totalCredit };
}

function rejectDepositRequest(reqItem, reasonText) {
  if (!reqItem || reqItem.status !== "pending") return null;
  reqItem.status = "rejected";
  if (reasonText) reqItem.rejectReason = reasonText;
  emitPendingDepositsToAdmins();

  const statusPayload = {
    id: reqItem.id,
    requestId: reqItem.id,
    userId: reqItem.userId,
    method: reqItem.method,
    amount: Number(reqItem.amount) || 0,
    status: "rejected",
    reason: reasonText || "ခနစောင့်ဆိုင်းပေးပါ"
  };

  io.emit("deposit:approved", statusPayload);

  for (const [, sock] of io.sockets.sockets) {
    if (sock.data && sock.data.userId === reqItem.userId) {
      sock.emit("deposit:status", statusPayload);
    }
  }

  return statusPayload;
}

function tryAutoApproveDeposit(reqItem) {
  if (!reqItem || reqItem.status !== "pending") return false;
  const reqTime = new Date(reqItem.createdAt).getTime();

  const matchIdx = wpIncomingPayments.findIndex((wp) => {
    if (wp.used) return false;
    const sameLast5 = String(wp.last5) === String(reqItem.last5);
    const sameAmount = Number(wp.amount) === Number(reqItem.amount);
    const timeDiff = Math.abs(Number(wp.receivedAt) - reqTime);
    return sameLast5 && sameAmount && timeDiff <= MAX_WP_TIME_DIFF_MS;
  });

  if (matchIdx === -1) return false;

  wpIncomingPayments[matchIdx].used = true;
  creditApprovedDeposit(reqItem, true);
  return true;
}

function handleIncomingWpPayment(wpData) {
  const amount = Math.floor(Number(wpData?.amount) || 0);
  const last5 = String(wpData?.last5 || wpData?.txId || "")
    .replace(/\D/g, "")
    .slice(-5);
  const receivedAt = Number(wpData?.receivedAt) || Date.now();

  if (amount <= 0 || last5.length !== 5) {
    return { ok: false, reason: "invalid_wp_data" };
  }

  const entry = {
    id: "WP_" + Date.now() + "_" + Math.floor(100 + Math.random() * 900),
    amount,
    last5,
    receivedAt,
    used: false
  };
  wpIncomingPayments.unshift(entry);

  for (const reqItem of depositRequests) {
    if (reqItem.status === "pending" && tryAutoApproveDeposit(reqItem)) {
      return { ok: true, matched: true, requestId: reqItem.id };
    }
  }

  return { ok: true, matched: false, wpId: entry.id };
}

// ==================== WITHDRAW & TG ALERT ====================
async function notifyTelegramWithdraw(item) {
  if (!TG_BOT_TOKEN || !TG_ADMIN_CHAT_ID || !item) return;

  const text =
    "💸 *ငွေထုတ် တောင်းဆိုမှု အသစ်ဝင်လာသည်*\n\n" +
    "• *UID:* `" + item.userId + "`\n" +
    "• *နည်းလမ်း:* *" + item.method + "*\n" +
    "• *ဖုန်းနံပါတ်:* `" + item.phone + "`\n" +
    (item.holderName ? "• *အကောင့်နာမည်:* " + item.holderName + "\n" : "") +
    "• *ငွေထုတ်ပမာဏ:* *K " + Number(item.amount || 0).toLocaleString("en-US") + "*\n" +
    "• *အချိန်:* `" + item.timeText + "`\n" +
    "• *Order ID:* `" + item.id + "`";

  try {
    await fetch("https://api.telegram.org/bot" + TG_BOT_TOKEN + "/sendMessage", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: TG_ADMIN_CHAT_ID,
        text,
        parse_mode: "Markdown",
        reply_markup: {
          inline_keyboard: [
            [
              { text: "ခနစောင့်ဆိုင်းပေးပါ", callback_data: `wd_wait|${item.userId}|${item.id}` },
              { text: "ငွေသွင်းရောက်ရှိပါသည်", callback_data: `wd_ok|${item.userId}|${item.id}` }
            ]
          ]
        }
      })
    });
  } catch (err) {
    console.error("TG withdraw notify error:", err);
  }
}

function resolveWithdrawRequest(reqId, action) {
  const item = withdrawRequests.find((w) => w.id === reqId);
  if (!item) return { ok: false, message: "တောင်းဆိုမှု မတွေ့ပါ။" };
  if (item.status !== "pending") {
    return { ok: false, message: "ပြီးစီးပြီးသား ဖြစ်ပါသည် (" + item.status + ")။" };
  }

  if (action === "approve") {
    item.status = "approved";
    for (const [, sock] of io.sockets.sockets) {
      if (sock.data && sock.data.userId === item.userId) {
        sock.emit("withdraw:status", { id: item.id, status: "approved", amount: item.amount });
      }
    }
    return { ok: true, status: "approved", request: item };
  }

  if (action === "reject" || action === "wait") {
    item.status = "rejected";
    const refundBal = setBalance(item.userId, getBalance(item.userId) + item.amount);
    emitWalletSync(item.userId, refundBal);

    for (const [, sock] of io.sockets.sockets) {
      if (sock.data && sock.data.userId === item.userId) {
        sock.emit("withdraw:status", {
          id: item.id,
          status: "rejected",
          amount: item.amount,
          balance: refundBal
        });
      }
    }
    return { ok: true, status: "rejected", request: item, balance: refundBal };
  }

  return { ok: false, message: "လုပ်ဆောင်ချက် မမှန်ကန်ပါ။" };
}

// ==================== HTTP ROUTES ====================
app.get("/health", (_, res) => {
  res.json({ ok: true, time: new Date().toISOString() });
});

app.get("/api/wingo/state", (_, res) => {
  return res.json(buildWingoModesSnapshot());
});

app.get("/api/lottery/state", (req, res) => {
  const uid = String(req.query?.userId || "17651668").trim();
  return res.json(buildLotterySnapshot(uid));
});

app.post("/api/lottery/buy", (req, res) => {
  const result = purchaseLotteryTicket(req.body || {});
  return res.json(result);
});

app.post("/api/wp-verify", (req, res) => {
  const { amount, last5, receivedAt } = req.body || {};
  const result = handleIncomingWpPayment({
    amount,
    last5,
    receivedAt: receivedAt || Date.now()
  });
  return res.json(result);
});

app.post("/api/deposit-create", (req, res) => {
  const b = req.body || {};
  const uid = String(b.uid || b.userId || "17651668").trim();
  const amount = Math.floor(Number(b.amount) || 0);
  const bonusAmount = typeof b.bonus === "number" ? Number(b.bonus) : getDepositBonusAmount(amount);
  const nowIso = new Date().toISOString();
  const item = {
    id: String(b.orderNo || b.id || ("DEP_" + Date.now())),
    userId: uid,
    amount,
    bonusAmount,
    last5: String(b.last5 || uid).replace(/\D/g, "").slice(-5),
    method: b.method === "WavePay" || b.method === "WAVEPAY" ? "WAVEPAY" : "KPAY",
    status: "pending",
    autoVerified: false,
    timeText: String(b.dateTime || b.timeText || formatReadableTime(nowIso)),
    createdAt: nowIso
  };
  const exists = depositRequests.some((r) => r.id === item.id);
  if (!exists) depositRequests.unshift(item);
  emitPendingDepositsToAdmins();
  return res.json({ ok: true, request: item });
});

app.post("/api/deposit-resolve", (req, res) => {
  const body = req.body || {};
  const action = String(body.action || "approve").trim().toLowerCase();
  const uid = String(body.uid || body.userId || "").trim();
  const orderNo = String(body.orderNo || body.requestId || "").trim();

  const item = orderNo
    ? depositRequests.find((r) => String(r.id).trim() === orderNo)
    : null;

  if (action === "reject" || action === "wait") {
    if (item && item.status === "pending") {
      rejectDepositRequest(item, "ခနစောင့်ဆိုင်းပေးပါ");
    }
    return res.json({ ok: true, status: "rejected", request: item || null });
  }

  if (item && item.status === "pending") {
    const credited = creditApprovedDeposit(item, false);
    return res.json({
      ok: true,
      status: "approved",
      balance: credited ? credited.nextBal : getBalance(item.userId)
    });
  }

  const amt = Number(body.total ?? body.amount) || 0;
  if (uid && amt > 0) {
    const nextBal = setBalance(uid, getBalance(uid) + amt);
    emitWalletSync(uid, nextBal);
    const statusPayload = {
      id: orderNo || "DEP_" + Date.now(),
      requestId: orderNo || "DEP_" + Date.now(),
      userId: uid,
      status: "approved",
      amount: Number(body.amount) || amt,
      bonusAmount: Number(body.bonus) || 0,
      totalCredit: amt,
      balance: nextBal
    };
    io.emit("deposit:approved", statusPayload);
    for (const [, sock] of io.sockets.sockets) {
      if (sock.data && sock.data.userId === uid) {
        sock.emit("deposit:status", statusPayload);
      }
    }
    return res.json({ ok: true, status: "approved", balance: nextBal });
  }

  return res.json({ ok: false, message: "UID သို့မဟုတ် ပမာဏ မပြည့်စုံပါ။" });
});

app.post("/api/withdraw-resolve", (req, res) => {
  const { requestId, action } = req.body || {};
  return res.json(
    resolveWithdrawRequest(String(requestId || "").trim(), String(action || "").trim())
  );
});

// ==================== SOCKET.IO EVENTS ====================
io.on("connection", (socket) => {
  socket.emit("wingo:snapshot", buildWingoModesSnapshot());

  socket.on("auth:login", (payload, ack) => {
    const uid = String(payload?.userId || "17651668").trim();
    socket.data.userId = uid;
    if (payload?.referrerId) {
      bindReferrer(uid, payload.referrerId);
    }
    const bal = getBalance(uid);
    socket.emit("wallet:sync", { balance: bal });
    if (typeof ack === "function") ack({ ok: true, userId: uid, balance: bal });
  });

  socket.on("wallet:get", (payload, ack) => {
    const uid = String(payload?.userId || socket.data.userId || "17651668").trim();
    socket.data.userId = uid;
    const bal = getBalance(uid);
    socket.emit("wallet:sync", { balance: bal });
    if (typeof ack === "function") ack({ ok: true, balance: bal });
  });

  socket.on("lottery:getState", (payload, ack) => {
    const uid = String(payload?.userId || socket.data.userId || "17651668").trim();
    socket.data.userId = uid;
    const snap = buildLotterySnapshot(uid);
    socket.emit("lottery:state", snap);
    if (typeof ack === "function") ack(snap);
  });

  socket.on("lottery:buy", (payload, ack) => {
    const uid = String(payload?.userId || socket.data.userId || "17651668").trim();
    socket.data.userId = uid;
    const resObj = purchaseLotteryTicket(Object.assign({}, payload, { userId: uid }));
    if (resObj.ok && resObj.snapshot) {
      socket.emit("lottery:state", resObj.snapshot);
    }
    if (typeof ack === "function") ack(resObj);
  });

  function handleGetRoomState(payload, ack) {
    const roomKey = getRoomKey(payload?.game, payload?.mode);
    const room = ROUND_ROOMS[roomKey];
    const stateObj = {
      game: room.game,
      mode: room.mode,
      period: makePeriodId(room, room.periodSeq),
      remain: room.remain,
      remaining: room.remain,
      duration: room.duration,
      recentBalls: room.recentBalls,
      history: room.history
    };
    socket.emit("game:state", stateObj);
    if (room.game === "wingo") socket.emit("wingo:state", stateObj);
    if (room.game === "likego") socket.emit("likego:state", stateObj);
    if (room.game === "bullbull") socket.emit("bullbull:state", stateObj);
    if (typeof ack === "function") ack({ ok: true, stateObj });
  }

  function handlePlaceRoomBet(payload, ack) {
    const uid = String(payload?.userId || socket.data.userId || "17651668").trim();
    socket.data.userId = uid;

    const roomKey = getRoomKey(payload?.game, payload?.mode);
    const room = ROUND_ROOMS[roomKey];
    const selection = String(payload?.selection || "").trim();
    const amount = Math.floor(Number(payload?.amount) || 0);

    if (!selection || amount <= 0) {
      if (typeof ack === "function") ack({ ok: false, message: "ဘက်ပမာဏ နဲ့ ရွေးချယ်မှု မှန်ကန်စွာ ထည့်ပါ။" });
      return;
    }

    if (room.remain <= 3) {
      if (typeof ack === "function") ack({ ok: false, message: "ဒီဝိုင်း ဘက်ပိတ်သွားပါပြီ။ နောက်ဝိုင်းကို စောင့်ပါ။" });
      return;
    }

    const curBal = getBalance(uid);
    if (curBal < amount) {
      if (typeof ack === "function") ack({ ok: false, message: "လက်ကျန်ငွေ မလုံလောက်ပါ။" });
      return;
    }

    const nextBal = setBalance(uid, curBal - amount);
    const betRecord = {
      id: "BET_" + Date.now() + "_" + Math.floor(100 + Math.random() * 900),
      userId: uid,
      game: room.game,
      mode: room.mode,
      period: makePeriodId(room, room.periodSeq),
      selection,
      amount,
      status: "pending",
      winAmount: 0,
      createdAt: new Date().toISOString()
    };

    room.bets.push(betRecord);
    emitWalletSync(uid, nextBal);

    if (typeof ack === "function") {
      ack({ ok: true, bet: betRecord, balance: nextBal });
    }
  }

  socket.on("game:spin", (payload, ack) => {
    const uid = String(payload?.userId || socket.data.userId || "17651668").trim();
    socket.data.userId = uid;

    const betAmt = Math.floor(Number(payload?.betAmount ?? payload?.amount) || 0);
    const winAmt = Math.max(0, Math.round((Number(payload?.winAmount) || 0) * 100) / 100);

    if (betAmt <= 0) {
      if (typeof ack === "function") ack({ ok: false, message: "လောင်းကြေးပမာဏ မမှန်ကန်ပါ။" });
      return;
    }

    const curBal = getBalance(uid);
    if (curBal < betAmt) {
      if (typeof ack === "function") ack({ ok: false, message: "လက်ကျန်ငွေ မလုံလောက်ပါ။" });
      return;
    }

    const nextBal = setBalance(uid, curBal - betAmt + winAmt);
    emitWalletSync(uid, nextBal);

    if (typeof ack === "function") {
      ack({ ok: true, betAmount: betAmt, winAmount: winAmt, balance: nextBal });
    }
  });

  socket.on("game:getState", handleGetRoomState);
  socket.on("game:bet", handlePlaceRoomBet);
  socket.on("wingo:getState", (p, a) => handleGetRoomState(Object.assign({}, p, { game: "wingo" }), a));
  socket.on("wingo:bet", (p, a) => handlePlaceRoomBet(Object.assign({}, p, { game: "wingo" }), a));
  socket.on("likego:getState", (p, a) => handleGetRoomState(Object.assign({}, p, { game: "likego" }), a));
  socket.on("likego:bet", (p, a) => handlePlaceRoomBet(Object.assign({}, p, { game: "likego" }), a));
  socket.on("bullbull:getState", (p, a) => handleGetRoomState(Object.assign({}, p, { game: "bullbull" }), a));
  socket.on("bullbull:bet", (p, a) => handlePlaceRoomBet(Object.assign({}, p, { game: "bullbull" }), a));

  socket.on("deposit:submit", async (payload, ack) => {
    const uid = String(payload?.userId || socket.data.userId || "17651668").trim();
    socket.data.userId = uid;

    const amount = Math.floor(Number(payload?.amount) || 0);
    const last5 = String(payload?.last5 || uid).replace(/\D/g, "").slice(-5);
    const method = payload?.method === "WAVEPAY" ? "WAVEPAY" : "KPAY";
    const referrerId = payload?.referrerId ? String(payload.referrerId).trim() : null;
    const bonusAmount = getDepositBonusAmount(amount);

    if (!uid || amount <= 0 || last5.length !== 5) {
      if (typeof ack === "function") {
        ack({ ok: false, message: "ပမာဏ နဲ့ ID ၅ လုံး မှန်ကန်စွာ ထည့်ပါ။" });
      }
      return;
    }

    if (referrerId) {
      bindReferrer(uid, referrerId);
    }

    const nowIso = new Date().toISOString();
    const reqItem = {
      id: payload?.id || ("DEP_" + Date.now() + "_" + Math.floor(100 + Math.random() * 900)),
      userId: uid,
      amount,
      bonusAmount,
      last5,
      method,
      referrerId,
      status: "pending",
      autoVerified: false,
      timeText: payload?.timeText || formatReadableTime(nowIso),
      createdAt: nowIso
    };

    depositRequests.unshift(reqItem);
    const autoMatched = tryAutoApproveDeposit(reqItem);
    emitPendingDepositsToAdmins();

    if (!autoMatched) {
      await notifyTelegramDeposit(reqItem);
    }

    if (typeof ack === "function") {
      ack({
        ok: true,
        autoMatched,
        request: reqItem,
        message: autoMatched
          ? "ကိုက်ညီ၍ ငွေသွင်းအတည်ပြုပြီး ပိုက်ဆံထည့်ပေးပြီးပါပြီ။"
          : "တင်ပြပြီးပါပြီ။ အတည်ပြုပေးရန် စောင့်ဆိုင်းပါ။"
      });
    }
  });

  socket.on("deposit:approve", (payload, ack) => {
    const reqId = String(payload?.requestId || "").trim();
    const item = depositRequests.find((r) => r.id === reqId);
    if (!item || item.status !== "pending") {
      if (typeof ack === "function") ack({ ok: false, message: "တောင်းဆိုမှု မတွေ့ပါ သို့မဟုတ် ပြီးစီးပြီးပါပြီ။" });
      return;
    }
    const resInfo = creditApprovedDeposit(item, false);
    if (typeof ack === "function") {
      ack({ ok: true, request: item, balance: resInfo ? resInfo.nextBal : undefined });
    }
  });

  socket.on("deposit:reject", (payload, ack) => {
    const reqId = String(payload?.requestId || "").trim();
    const item = depositRequests.find((r) => r.id === reqId);
    if (!item || item.status !== "pending") {
      if (typeof ack === "function") ack({ ok: false, message: "ပယ်ချ၍ မရပါ။" });
      return;
    }
    rejectDepositRequest(item);
    if (typeof ack === "function") ack({ ok: true, request: item });
  });

  socket.on("deposit:getPending", (_, ack) => {
    const list = depositRequests.filter((r) => r.status === "pending");
    if (typeof ack === "function") ack({ ok: true, list });
    socket.emit("deposit:adminList", list);
  });

  socket.on("withdraw:submit", async (payload, ack) => {
    const uid = String(payload?.userId || socket.data.userId || "17651668").trim();
    socket.data.userId = uid;

    const amount = Math.floor(Number(payload?.amount) || 0);
    const method = payload?.method === "WAVEPAY" ? "WAVEPAY" : "KPAY";
    const phone = String(payload?.phone || "").trim();
    const holderName = String(payload?.holderName || "").trim();

    if (!uid || !phone) {
      if (typeof ack === "function") ack({ ok: false, message: "ဖုန်းနံပါတ် မှန်ကန်စွာ ထည့်ပါ။" });
      return;
    }

    if (amount < MIN_WITHDRAW_AMOUNT) {
      if (typeof ack === "function") {
        ack({ ok: false, message: "ငွေထုတ်ရန် 10000 မှအနည်းဆုံးထုပ်လို့ ရမည်" });
      }
      return;
    }

    if (amount > MAX_WITHDRAW_AMOUNT) {
      if (typeof ack === "function") {
        ack({ ok: false, message: "တစ်ကြိမ်လျှင် အများဆုံး K1,000,000.00 သာ ထုတ်ယူနိုင်ပါသည်။" });
      }
      return;
    }

    const todayStr = new Date().toISOString().slice(0, 10);
    const todayCount = withdrawRequests.filter(
      (w) =>
        w.userId === uid &&
        w.status !== "rejected" &&
        String(w.createdAt || "").slice(0, 10) === todayStr
    ).length;

    if (todayCount >= MAX_WITHDRAW_DAILY) {
      if (typeof ack === "function") {
        ack({ ok: false, message: "တစ်ရက်လျှင် အများဆုံး ၅ ကြိမ်သာ ငွေထုတ်ယူနိုင်ပါသည်။" });
      }
      return;
    }

    const curBal = getBalance(uid);
    if (curBal < amount) {
      if (typeof ack === "function") ack({ ok: false, message: "လက်ကျန်ငွေ မလုံလောက်ပါ။" });
      return;
    }

    const nextBal = setBalance(uid, curBal - amount);
    const nowIso = new Date().toISOString();
    const item = {
      id: payload?.id || ("WD_" + Date.now() + "_" + Math.floor(100 + Math.random() * 900)),
      userId: uid,
      method,
      phone,
      holderName,
      amount,
      status: "pending",
      timeText: formatReadableTime(nowIso),
      createdAt: nowIso
    };

    withdrawRequests.unshift(item);
    emitWalletSync(uid, nextBal);

    await notifyTelegramWithdraw(item);

    if (typeof ack === "function") {
      ack({ ok: true, request: item, balance: nextBal });
    }
  });

  socket.on("withdraw:approve", (payload, ack) => {
    const reqId = String(payload?.requestId || "").trim();
    const res = resolveWithdrawRequest(reqId, "approve");
    if (typeof ack === "function") ack(res);
  });

  socket.on("withdraw:reject", (payload, ack) => {
    const reqId = String(payload?.requestId || "").trim();
    const res = resolveWithdrawRequest(reqId, "reject");
    if (typeof ack === "function") ack(res);
  });
});

server.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});
