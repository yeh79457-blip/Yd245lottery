export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const BOT_TOKEN = env.TG_BOT_TOKEN || "9126836561:AAHP1yQ1qOtVaJ9jAfDNIToaTtnpGCTLI2U";
    const ADMIN_CHAT_ID = String(env.TG_ADMIN_CHAT_ID || "8282362942");

    const cors = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type"
    };
    if (request.method === "OPTIONS") return new Response(null, { headers: cors });

    if (request.method === "GET" && url.pathname === "/status") {
      const orderId = url.searchParams.get("orderId") || "";
      const raw = await env.YD245_ORDERS.get("ORDER:" + orderId);
      return new Response(raw || JSON.stringify({ status: "pending" }), {
        headers: { ...cors, "Content-Type": "application/json" }
      });
    }

    if (request.method === "POST" && url.pathname === "/create-order") {
      const body = await request.json();
      const amount = Number(body.amount || 0);
      const bonus = Number(body.bonus || 0);
      const order = {
        orderId: String(body.orderId || ""),
        uid: String(body.uid || ""),
        method: String(body.method || "KPAY"),
        phone: String(body.phone || ""),
        amount,
        bonus,
        total: amount + bonus,
        last5: String(body.last5 || ""),
        dateTime: String(body.dateTime || ""),
        status: "pending"
      };

      await env.YD245_ORDERS.put("ORDER:" + order.orderId, JSON.stringify(order));

      const text =
        "💰 ငွေသွင်းတောင်းဆိုမှုအသစ်\n" +
        "• UID: " + order.uid + "\n" +
        "• နည်းလမ်း: " + order.method + "\n" +
        "• လက်ခံဖုန်း: " + order.phone + "\n" +
        "• သွင်းငွေ: K" + amount.toLocaleString("en-US") + "\n" +
        "• ဘောနပ်စ်: +K" + bonus.toLocaleString("en-US") + "\n" +
        "• စုစုပေါင်း: K" + order.total.toLocaleString("en-US") + "\n" +
        "• နောက်ဆုံး ၅ လုံး: " + order.last5 + "\n" +
        "• Order ID: " + order.orderId + "\n" +
        "• Date & Time: " + order.dateTime;

      await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: ADMIN_CHAT_ID,
          text,
          reply_markup: {
            inline_keyboard: [[
              { text: "✓ ယူနစ်ထည့်ပေးပြီး", callback_data: "DEP_OK:" + order.orderId },
              { text: "✕ ပယ်ချပြီး", callback_data: "DEP_NO:" + order.orderId }
            ]]
          }
        })
      });

      return new Response(JSON.stringify({ ok: true, order }), {
        headers: { ...cors, "Content-Type": "application/json" }
      });
    }

    if (request.method === "POST" && url.pathname === "/webhook") {
      const update = await request.json();
      const cb = update.callback_query;
      if (!cb) return new Response("OK");

      const data = String(cb.data || "");
      const chatId = cb.message?.chat?.id;
      const msgId = cb.message?.message_id;
      const origText = cb.message?.text || "";

      if (data.startsWith("DEP_OK:") || data.startsWith("DEP_NO:")) {
        const isApprove = data.startsWith("DEP_OK:");
        const orderId = data.split(":")[1];
        const raw = await env.YD245_ORDERS.get("ORDER:" + orderId);
        const order = raw ? JSON.parse(raw) : { orderId, total: 0 };

        order.status = isApprove ? "approved" : "rejected";
        order.decidedAt = new Date().toISOString();
        await env.YD245_ORDERS.put("ORDER:" + orderId, JSON.stringify(order));

        const badge = isApprove
          ? "\n\n✅ ယူနစ်ထည့်ပေးပြီး (+" + Number(order.total || 0).toLocaleString("en-US") + " K)"
          : "\n\n❌ ပယ်ချပြီး";

        await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/editMessageText`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            chat_id: chatId,
            message_id: msgId,
            text: origText + badge
          })
        });

        await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/answerCallbackQuery`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            callback_query_id: cb.id,
            text: isApprove ? "ယူနစ်ထည့်ပေးပြီးပါပြီ ✓" : "ပယ်ချပြီးပါပြီ ✕"
          })
        });
      }

      return new Response("OK");
    }

    return new Response("Not Found", { status: 404 });
  }
};
