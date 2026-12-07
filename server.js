import express from "express";
import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";

dotenv.config();
const app = express();
const root = path.dirname(fileURLToPath(import.meta.url));
const port = Number(process.env.PORT || 3000);
const host = process.env.HOST || "0.0.0.0";
app.use(express.json());
app.use(express.static(path.join(root, "public")));

let received = 0, sent = 0, lastActivity = null;

const ready = () => Boolean(process.env.WHATSAPP_TOKEN && process.env.PHONE_NUMBER_ID && process.env.VERIFY_TOKEN);

app.get("/api/status", (req, res) => res.json({
  configured: ready(), received, sent, lastActivity,
  botName: process.env.BOT_NAME || "RAES_ARAB-MD"
}));

app.post("/api/send", async (req, res) => {
  if (!ready()) return res.status(400).json({ ok:false, error:"اتصال رسمی Meta هنوز تنظیم نشده است." });
  const to = String(req.body?.to || "").replace(/\D/g, "");
  const message = String(req.body?.message || "").trim();
  if (to.length < 8 || to.length > 15 || !message || message.length > 4000)
    return res.status(400).json({ ok:false, error:"شماره یا متن پیام درست نیست." });
  try {
    const r = await fetch(`https://graph.facebook.com/${process.env.GRAPH_API_VERSION || "v23.0"}/${process.env.PHONE_NUMBER_ID}/messages`, {
      method:"POST",
      headers:{ Authorization:`Bearer ${process.env.WHATSAPP_TOKEN}`, "Content-Type":"application/json" },
      body:JSON.stringify({ messaging_product:"whatsapp", to, type:"text", text:{ body:message } })
    });
    const data = await r.json();
    if (!r.ok) return res.status(r.status).json({ ok:false, error:data?.error?.message || "ارسال ناموفق بود." });
    sent++; lastActivity = new Date().toISOString();
    res.json({ ok:true });
  } catch { res.status(502).json({ ok:false, error:"ارتباط با Meta برقرار نشد." }); }
});

app.get("/webhook", (req,res) => {
  if (req.query["hub.mode"] === "subscribe" &&
      req.query["hub.verify_token"] === process.env.VERIFY_TOKEN)
    return res.status(200).send(String(req.query["hub.challenge"] || ""));
  res.sendStatus(403);
});

app.post("/webhook", (req,res) => {
  res.sendStatus(200);
  if (req.body?.object !== "whatsapp_business_account") return;
  for (const entry of req.body.entry || [])
    for (const change of entry.changes || [])
      for (const msg of change.value?.messages || []) {
        received++; lastActivity = new Date().toISOString();
        // Incoming events are counted. Add approved business reply logic after Meta webhook setup.
      }
});

app.listen(port, host, () => console.log(`RAES_ARAB-MD: http://${host}:${port}`));
