const TelegramBot = require("node-telegram-bot-api");

const BOT_TOKEN = "9126836561:AAHP1yQ1qOtVaJ9jAfDNIToaTtnpGCTLI2U";
const ADMIN_TG_ID = 8282362942;
const SERVER_URL = `http://127.0.0.1:${process.env.PORT || 3000}`;

const bot = new TelegramBot(BOT_TOKEN, { polling: true });

const TWO_BTN_KEYBOARD = {
  keyboard: [
    [
      { text: "ခနစောင့်ဆိုင်းပေးပါ" },
      { text: "ငွေသွင်းရောက်ရှိပါသည်" }
    ]
  ],
  resize_keyboard: true
};

function buildInlineTwoButtons(orderId, uid, totalUnit) {
  const safeOrder = String(orderId || "").trim();
  const safeUid = String(uid || "").trim();
  const safeTotal = Number(totalUnit) || 0;
  return {
    inline_keyboard: [
      [
        {
          text: "ခနစောင့်ဆိုင်းပေးပါ",
          callback_data: `dep_wait|${safeUid}|${safeOrder}`
        },
        {
          text: "ငွေသွင်းရောက်ရှိပါသည်",
          callback_data: `dep_ok|${safeUid}|${safeTotal}|${safeOrder}`
        }
      ]
    ]
  };
}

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

function parseDepositInfo(msgText) {
  const txt = String(msgText || "");
  const uidMatch = txt.match(/UID[:\s*`]*([0-9A-Za-z_-]+)/i);
  const id5Match = txt.match(/ID\s*\(၅\s*လုံး\)[:\s*`]*([0-9A-Za-z_-]+)/i);
  const amtMatch = txt.match(/(?:သွင်းငွေ|စုစုပေါင်း|ငွေသွင်းပမာဏ|ငွေထုတ်ပမာဏ)[:\s*`]*K?\s*([0-9,]+)/i);
  const bonusMatch = txt.match(/(?:ဘောနပ်စ်|Bonus)[:\s*`]*\+?K?\s*([0-9,]+)/i);
  const orderMatch = txt.match(/Order\s*ID[:\s*`]*([0-9A-Za-z_-]+)/i);

  const uid = uidMatch ? uidMatch[1].trim() : (id5Match ? id5Match[1].trim() : "");
  const amount = amtMatch ? Number(amtMatch[1].replace(/,/g, "")) || 0 : 0;
  const bonus = bonusMatch ? Number(bonusMatch[1].replace(/,/g, "")) || 0 : 0;
  const totalUnit = amount + bonus;
  const orderNo = orderMatch ? orderMatch[1].trim() : "";

  return { uid, amount, bonus, totalUnit, orderNo };
}

async function postJson(path, body) {
  const resp = await fetch(`${SERVER_URL}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });
  return await resp.json();
}

bot.on("callback_query", async (cq) => {
  const fromId = cq.from && cq.from.id;
  if (ADMIN_TG_ID && fromId !== ADMIN_TG_ID) {
    return bot.answerCallbackQuery(cq.id, { text: "ခွင့်ပြုချက် မရှိပါ။", show_alert: true }).catch(() => {});
  }

  const data = String(cq.data || "");
  const parts = data.split("|");
  const actionType = parts[0];
  const msgObj = cq.message || {};
  const chatId = msgObj.chat && msgObj.chat.id;
  const messageId = msgObj.message_id;
  const parsed = parseDepositInfo(msgObj.text || "");
  const uid = parsed.uid || parts[1] || "";
  const orderNo = parsed.orderNo || parts[parts.length - 1] || "";
  const totalUnit = parsed.totalUnit || Number(parts[2] || 0) || 0;
  const doneTime = formatDateTime();

  if (actionType === "dep_ok") {
    let balText = "";
    try {
      const res = await postJson("/api/deposit-resolve", {
        uid,
        amount: parsed.amount || totalUnit,
        bonus: parsed.bonus || 0,
        total: totalUnit,
        orderNo,
        action: "approve"
      });
      if (res && typeof res.balance === "number") {
        balText = `\n• လက်ကျန်ယူနစ်: K${Number(res.balance).toLocaleString()}`;
      }
    } catch (err) {}

    await bot.answerCallbackQuery(cq.id, { text: "ငွေသွင်းရောက်ရှိပါသည်" }).catch(() => {});
    if (chatId && messageId) {
      const baseText = String(msgObj.text || "");
      const appendLine = `\n━━━━━━━━━━━━━━━\n✅ ငွေသွင်းရောက်ရှိပါသည်${balText}\n• Date & Time: ${doneTime}`;
      await bot.editMessageText(
        baseText.includes("ငွေသွင်းရောက်ရှိပါသည်") ? baseText : baseText + appendLine,
        {
          chat_id: chatId,
          message_id: messageId,
          reply_markup: buildInlineTwoButtons(orderNo, uid, totalUnit)
        }
      ).catch(() => {});
    }
    return;
  }

  if (actionType === "dep_wait") {
    try {
      await postJson("/api/deposit-resolve", {
        uid,
        amount: parsed.amount || totalUnit,
        orderNo,
        action: "wait"
      });
    } catch (err) {}

    await bot.answerCallbackQuery(cq.id, { text: "ခနစောင့်ဆိုင်းပေးပါ" }).catch(() => {});
    if (chatId && messageId) {
      const baseText = String(msgObj.text || "");
      const appendLine = `\n━━━━━━━━━━━━━━━\n⏳ ခနစောင့်ဆိုင်းပေးပါ\n• Date & Time: ${doneTime}`;
      await bot.editMessageText(
        baseText.includes("ခနစောင့်ဆိုင်းပေးပါ") ? baseText : baseText + appendLine,
        {
          chat_id: chatId,
          message_id: messageId,
          reply_markup: buildInlineTwoButtons(orderNo, uid, totalUnit)
        }
      ).catch(() => {});
    }
  }
});

bot.on("message", async (msg) => {
  const chatId = msg.chat.id;
  const fromId = msg.from && msg.from.id;
  const text = String(msg.text || "").trim();
  if (!text) return;

  if (text === "/start" || text === "/id") {
    return bot.sendMessage(
      chatId,
      `Bot အသစ် အဆင်သင့် ဖြစ်ပါပြီ bro!\nTelegram ID: ${fromId}\n\nWavePay စစ်ရန်: /wp 5000 48291`,
      { reply_markup: TWO_BTN_KEYBOARD }
    );
  }

  if (ADMIN_TG_ID && fromId !== ADMIN_TG_ID) {
    return bot.sendMessage(chatId, "ခွင့်ပြုချက် မရှိပါ။");
  }

  if (text === "ငွေသွင်းရောက်ရှိပါသည်" || text === "ခနစောင့်ဆိုင်းပေးပါ") {
    const replyText = String((msg.reply_to_message && msg.reply_to_message.text) || "");
    const info = parseDepositInfo(replyText);
    const doneTime = formatDateTime();

    if (text === "ငွေသွင်းရောက်ရှိပါသည်") {
      if (info.uid && info.totalUnit > 0) {
        try {
          const res = await postJson("/api/deposit-resolve", {
            uid: info.uid,
            amount: info.amount,
            bonus: info.bonus,
            total: info.totalUnit,
            orderNo: info.orderNo,
            action: "approve"
          });
          return bot.sendMessage(
            chatId,
            `✅ ငွေသွင်းရောက်ရှိပါသည်\n• UID: ${info.uid}\n• ယူနစ်: K${info.totalUnit.toLocaleString()}` +
              (res && typeof res.balance === "number"
                ? `\n• လက်ကျန်ယူနစ်: K${Number(res.balance).toLocaleString()}`
                : "") +
              `\n• Date & Time: ${doneTime}`,
            { reply_markup: buildInlineTwoButtons(info.orderNo, info.uid, info.totalUnit) }
          );
        } catch (err) {
          return bot.sendMessage(chatId, "❌ Server ချိတ်ဆက်မရပါ။", {
            reply_markup: TWO_BTN_KEYBOARD
          });
        }
      }
      return bot.sendMessage(
        chatId,
        `✅ ငွေသွင်းရောက်ရှိပါသည်\n(ငွေသွင်းမက်ဆေ့ချ်ကို Reply လုပ်ပြီး နှိပ်ရင် UID နဲ့ ယူနစ် ထည့်ပေးပါမည်)\n• Date & Time: ${doneTime}`,
        { reply_markup: TWO_BTN_KEYBOARD }
      );
    }

    if (text === "ခနစောင့်ဆိုင်းပေးပါ") {
      if (info.uid || info.orderNo) {
        await postJson("/api/deposit-resolve", {
          uid: info.uid,
          amount: info.amount,
          orderNo: info.orderNo,
          action: "wait"
        }).catch(() => {});
      }
      return bot.sendMessage(
        chatId,
        `⏳ ခနစောင့်ဆိုင်းပေးပါ${info.uid ? `\n• UID: ${info.uid}` : ""}\n• Date & Time: ${doneTime}`,
        { reply_markup: buildInlineTwoButtons(info.orderNo, info.uid, info.totalUnit) }
      );
    }
  }

  if (/^\/wp\b/i.test(text) || /^\d[\d,]*\s+\d{5}$/.test(text)) {
    const clean = text.replace(/^\/wp\b/i, "").trim();
    const parts = clean.split(/[\s,]+/).filter(Boolean);
    const amount = Number(String(parts[0] || "").replace(/,/g, ""));
    const last5 = String(parts[1] || "").replace(/\D/g, "").slice(-5);

    if (!amount || last5.length !== 5) {
      return bot.sendMessage(chatId, "ပုံစံမှားနေပါသည်။ ဥပမာ: /wp 5000 48291", {
        reply_markup: TWO_BTN_KEYBOARD
      });
    }

    try {
      const data = await postJson("/api/wp-verify", {
        amount,
        last5,
        receivedAt: Date.now()
      });
      if (data && data.matched) {
        return bot.sendMessage(
          chatId,
          `✅ ကိုက်ညီပါသည်။ ပမာဏ ${amount} | နောက်ဆုံး ၅ လုံး: ${last5} — Auto ထည့်ပေးပြီးပါပြီ။`,
          { reply_markup: TWO_BTN_KEYBOARD }
        );
      }
      return bot.sendMessage(
        chatId,
        `⏳ မှတ်သားထားပြီးပါပြီ (${amount} | ${last5})။ ကိုက်ညီတာနဲ့ Auto ထည့်ပေးပါမယ်။`,
        { reply_markup: TWO_BTN_KEYBOARD }
      );
    } catch (err) {
      return bot.sendMessage(chatId, "❌ Server ချိတ်ဆက်မရပါ။", {
        reply_markup: TWO_BTN_KEYBOARD
      });
    }
  }
});

bot.on("polling_error", (err) => {
  console.error("Polling error:", err.message || err);
});

console.log("Clean New Bot running...");
