const TelegramBot = require("node-telegram-bot-api");

const BOT_TOKEN = "9068793790:AAH9dDELQf6V-kkTijp-fKy0CYjoIwjFY5c";
const ADMIN_TG_ID = 8282362942;

const SERVER_WP_VERIFY_URL = "http://localhost:3000/api/wp-verify";
const SERVER_WD_RESOLVE_URL = "http://localhost:3000/api/withdraw-resolve";
const SERVER_DEP_RESOLVE_URL = "http://localhost:3000/api/deposit-resolve";

const bot = new TelegramBot(BOT_TOKEN, { polling: true });

function formatDateTime() {
  const now = new Date();
  const pad = (n) => (n < 10 ? "0" + n : String(n));
  return (
    now.getFullYear() +
    "-" +
    pad(now.getMonth() + 1) +
    "-" +
    pad(now.getDate()) +
    " " +
    pad(now.getHours()) +
    ":" +
    pad(now.getMinutes()) +
    ":" +
    pad(now.getSeconds())
  );
}

async function creditDepositToUser(uid, amount, bonus, totalUnit, orderNo) {
  try {
    const resp = await fetch(SERVER_DEP_RESOLVE_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        uid,
        amount,
        bonus,
        total: totalUnit,
        orderNo,
        action: "approve"
      })
    });
    return await resp.json();
  } catch (err) {
    return { ok: true };
  }
}

bot.on("message", async (msg) => {
  const chatId = msg.chat.id;
  const fromId = msg.from && msg.from.id;
  const text = String(msg.text || "").trim();

  if (!text) return;

  if (text === "/start" || text === "/id") {
    return bot.sendMessage(
      chatId,
      "Bot အဆင်သင့် ဖြစ်ပါပြီ bro!\nသင့် Telegram ID: " +
        fromId +
        "\n\nWavePay ငွေဝင်စစ်ရန်:\n/wp 5000 48291\n(သို့မဟုတ်) 5000 48291"
    );
  }

  if (ADMIN_TG_ID && fromId !== ADMIN_TG_ID) {
    return bot.sendMessage(chatId, "ခွင့်ပြုချက် မရှိပါ။");
  }

  if (/^\/wp\b/i.test(text) || /^\d[\d,]*\s+\d{5}$/.test(text)) {
    const clean = text.replace(/^\/wp\b/i, "").trim();
    const parts = clean.split(/[\s,]+/).filter(Boolean);
    const amount = Number(String(parts[0] || "").replace(/,/g, ""));
    const last5 = String(parts[1] || "").replace(/\D/g, "").slice(-5);

    if (!amount || last5.length !== 5) {
      return bot.sendMessage(chatId, "ပုံစံမှားနေပါသည်။ ဥပမာ: /wp 5000 48291");
    }

    try {
      const resp = await fetch(SERVER_WP_VERIFY_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount,
          last5,
          receivedAt: Date.now()
        })
      });
      const data = await resp.json();

      if (data && data.matched) {
        return bot.sendMessage(
          chatId,
          "✅ ကိုက်ညီပါသည်။ ပမာဏ " +
            amount +
            " | နောက်ဆုံး ၅ လုံး: " +
            last5 +
            " — အကောင့်ထဲ Auto ထည့်ပေးပြီးပါပြီ။"
        );
      }
      return bot.sendMessage(
        chatId,
        "⏳ မှတ်သားထားပြီးပါပြီ (" +
          amount +
          " | " +
          last5 +
          ")။ ကစားသမား တင်ထားတာနဲ့ ပမာဏ/နောက်ဆုံး ၅ လုံး/အချိန် ကိုက်ညီတာနဲ့ Auto ထည့်ပေးပါမယ်။"
      );
    } catch (err) {
      return bot.sendMessage(chatId, "❌ Server ချိတ်ဆက်မရပါ။ `server.js` run ထားလား စစ်ပါ။");
    }
  }
});

bot.on("callback_query", async (query) => {
  const dataStr = String(query.data || "");
  const chatId = query.message && query.message.chat && query.message.chat.id;
  const messageId = query.message && query.message.message_id;
  const doneTime = formatDateTime();

  // ငွေသွင်း ခလုတ်များ ("dep_ok|UID|AMOUNT|BONUS|TOTAL|ORDER_NO" / "dep_no|UID|ORDER_NO")
  if (
    dataStr.startsWith("dep_ok|") ||
    dataStr.startsWith("dep_ok:") ||
    dataStr.startsWith("dep_no|") ||
    dataStr.startsWith("dep_no:")
  ) {
    const sep = dataStr.includes("|") ? "|" : ":";
    const parts = dataStr.split(sep);
    const isApprove = parts[0] === "dep_ok";

    if (isApprove) {
      const uid = parts[1];
      const amount = Number(parts[2] || 0);
      const bonus = Number(parts[3] || 0);
      const totalUnit = Number(parts[4] || amount + bonus);
      const orderNo = parts[5] || "";

      await creditDepositToUser(uid, amount, bonus, totalUnit, orderNo);

      await bot.answerCallbackQuery(query.id, {
        text: "✅ ယူနစ်ထည့်ပေးပြီး",
        show_alert: false
      });

      if (chatId && messageId) {
        const nextText =
          (query.message.text || "") +
          "\n━━━━━━━━━━━━━━━\n" +
          "✅ ယူနစ်ထည့်ပေးပြီး\n" +
          "• ထည့်ပေးသည့် ယူနစ်: K" +
          totalUnit.toLocaleString() +
          " (K" +
          amount.toLocaleString() +
          " + Bonus K" +
          bonus.toLocaleString() +
          ")\n" +
          "• Date & Time: " +
          doneTime;

        await bot.editMessageText(nextText, {
          chat_id: chatId,
          message_id: messageId
        });
      }
    } else {
      const orderNo = parts[2] || "";

      try {
        await fetch(SERVER_DEP_RESOLVE_URL, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            orderNo,
            action: "reject"
          })
        });
      } catch (err) {}

      await bot.answerCallbackQuery(query.id, {
        text: "✕ ပယ်ချပြီး",
        show_alert: false
      });

      if (chatId && messageId) {
        const nextText =
          (query.message.text || "") +
          "\n━━━━━━━━━━━━━━━\n" +
          "❌ ပယ်ချပြီး\n" +
          "• Date & Time: " +
          doneTime;

        await bot.editMessageText(nextText, {
          chat_id: chatId,
          message_id: messageId
        });
      }
    }
    return;
  }

  // ငွေထုတ် ခလုတ်များ ("wd_ok:" / "wd_no:")
  if (!dataStr.startsWith("wd_ok:") && !dataStr.startsWith("wd_no:")) return;

  const isApprove = dataStr.startsWith("wd_ok:");
  const requestId = dataStr.replace(/^wd_(ok|no):/, "");
  const action = isApprove ? "approve" : "reject";

  try {
    const resp = await fetch(SERVER_WD_RESOLVE_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ requestId, action })
    });
    const result = await resp.json();

    await bot.answerCallbackQuery(query.id, {
      text:
        result && result.ok
          ? isApprove
            ? "✅ ငွေလွှဲပြီးပါပြီ"
            : "❌ ပယ်ချပြီး"
          : (result && result.message) || "မအောင်မြင်ပါ။"
    });

    if (result && result.ok && chatId && messageId) {
      const statusBadge = isApprove
        ? "✅ *ငွေလွှဲပြီးပါပြီ (Approved)*\n• Date & Time: " + doneTime
        : "❌ *ပယ်ချပြီး (Rejected & Refunded)*\n• Date & Time: " + doneTime;

      await bot.editMessageText((query.message.text || "") + "\n\n" + statusBadge, {
        chat_id: chatId,
        message_id: messageId,
        parse_mode: "Markdown"
      });
    }
  } catch (err) {
    await bot.answerCallbackQuery(query.id, { text: "Server ချိတ်ဆက်မရပါ။" });
  }
});

bot.on("polling_error", (err) => {
  console.error("Polling error:", err.message || err);
});

console.log("YD245 Bot running...");
