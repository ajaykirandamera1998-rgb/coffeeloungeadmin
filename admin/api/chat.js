// POST /api/chat -> Pandu Mama's brain (Gemini). The API key stays here on the server, never in the website.
// Teach him by editing  parts/pandu-brain.txt  (plain English). Change the model with the GEMINI_MODEL setting.
const fs = require("fs"), path = require("path");

let BRAIN = "You are Pandu Mama, a friendly food court waiter. Reply with JSON {reply, add, remove, suggest}.";
try { BRAIN = fs.readFileSync(path.join(process.cwd(), "parts", "pandu-brain.txt"), "utf8"); } catch (e) { /* use the short default */ }

// Models are tried in this order (free ones). Put a new name in GEMINI_MODEL to try it first.
const MODELS = [process.env.GEMINI_MODEL, "gemini-flash-latest", "gemini-flash-lite-latest"].filter(Boolean);

const SCHEMA = { type: "OBJECT", properties: {
  reply: { type: "STRING" },
  add: { type: "ARRAY", items: { type: "OBJECT", properties: { id: { type: "STRING" }, qty: { type: "INTEGER" } }, required: ["id", "qty"] } },
  remove: { type: "ARRAY", items: { type: "STRING" } },
  suggest: { type: "ARRAY", items: { type: "STRING" } } }, required: ["reply"] };

module.exports = async (req, res) => {
  if (req.method !== "POST") return res.status(405).json({ error: "POST only" });
  if (!process.env.GEMINI_API_KEY) return res.status(503).json({ error: "no key yet" });     // the website then uses its demo brain
  const { message = "", history = [], menu = [], cart = [], selling = "gentle", stall = "", session = "" } = req.body || {};
  const ids = new Set(menu.map(d => d.id));

  const menuText = menu.map(d => `- id "${d.id}" | ${d.stall} | ${d.name} | ₹${d.price} | ${d.veg ? "veg" : "non-veg"} | spice ${d.spice}/3 | serves ${d.serves} | ${d.avail ? "available" : "SOLD OUT"} | ${d.tags.join("/")} | ${d.desc}`).join("\n");
  const cartText = cart.length ? cart.map(l => `${l.qty}x ${l.name} (₹${l.price})`).join(", ") + " | total ₹" + cart.reduce((t, l) => t + l.qty * l.price, 0) : "empty";
  const system = `${BRAIN}\n\n=== SETTINGS ===\nselling: ${selling}\nGuest is currently looking at: ${stall || "the stall list"}\n\n=== MENU ===\n${menuText}\n\n=== GUEST'S TRAY ===\n${cartText}`;
  const contents = [...history.slice(-8).map(h => ({ role: h.role === "user" ? "user" : "model", parts: [{ text: String(h.text).slice(0, 500) }] })),
                    { role: "user", parts: [{ text: String(message).slice(0, 500) }] }];

  let lastErr;
  for (const model of MODELS) {
    try {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY },
        body: JSON.stringify({ systemInstruction: { parts: [{ text: system }] }, contents,
          generationConfig: { temperature: 0.7, maxOutputTokens: 600, responseMimeType: "application/json", responseSchema: SCHEMA } }) });
      if (!r.ok) throw new Error(model + " " + r.status);
      const j = await r.json();
      const out = JSON.parse(j.candidates[0].content.parts[0].text);
      // safety: only dishes that really exist on the menu may be added or suggested
      out.add = (out.add || []).filter(a => ids.has(a.id)); out.suggest = (out.suggest || []).filter(id => ids.has(id)).slice(0, 3);
      out.remove = (out.remove || []).filter(id => ids.has(id));
      return res.status(200).json(out);
    } catch (e) { lastErr = e; }
  }
  console.error("Gemini failed:", lastErr && lastErr.message);
  res.status(502).json({ error: "brain unavailable" });                                      // the website falls back to its demo brain
};
