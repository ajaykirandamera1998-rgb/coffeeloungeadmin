// PANDU MAMA CHAT. The real brain is on the server (api/chat.js + parts/pandu-brain.txt).
// If the server is not connected yet, a very simple demo brain answers so the page still works.
const session = (() => { try { return localStorage.sid || (localStorage.sid = Math.random().toString(36).slice(2, 10)); } catch (e) { return "anon"; } })();
let history = [], started = false;

function openPandu(open) {
  $("chat").hidden = !open; $("dock").classList.toggle("hide", open);
  if (!open && "speechSynthesis" in window) speechSynthesis.cancel();
  if (open && !started) {
    started = true;
    say("Namaste! Pandu Mama here 🐼 What brings you in today — a quick bite, or settling in with friends? Tell me veg or non-veg and how many of you, and I'll pick for you.");
    showQuick(["Just me, quick bite", "2 of us", "A group of 4+", "Veg only", "Surprise me!"]);
  }
}
$("chatBtn").onclick = () => openPandu(true);
$("dock").onclick = e => { if (!e.target.closest("button")) openPandu(true); };
$("chatClose").onclick = () => openPandu(false);

function showQuick(list) { $("quick").innerHTML = list.map(q => `<button class="chip" data-q="${esc(q)}">${esc(q)}</button>`).join(""); }
$("quick").onclick = e => { const b = e.target.closest("[data-q]"); if (b) sendChat(b.dataset.q); };

// Print a chat bubble; `dishes` become little cards with a + button
function say(text, who = "pandu", dishes = []) {
  const cards = dishes.map(d => `<div class="sug"><span>${d.icon}</span>
    <b>${esc(d.name)}</b><small>${rupee(d.price)}</small><button class="add" data-add="${d.id}">+</button></div>`).join("");
  $("chatLog").insertAdjacentHTML("beforeend", `<div class="b ${who === "me" ? "me" : ""}">${esc(text)}</div>${cards}`);
  $("chatLog").scrollTop = 1e6;
}
$("chatLog").onclick = e => { const b = e.target.closest("[data-add]"); if (b) { addToCart(b.dataset.add, b); b.textContent = "✓"; b.disabled = true; } };

$("chatForm").onsubmit = e => { e.preventDefault(); const t = $("chatText").value.trim(); if (t) { $("chatText").value = ""; sendChat(t); } };

async function sendChat(text) {
  say(text, "me"); $("quick").innerHTML = "";
  $("chatLog").insertAdjacentHTML("beforeend", `<div class="b typing" id="typing"><i></i><i></i><i></i></div>`); $("chatLog").scrollTop = 1e6;
  const r = await askPandu(text);
  $("typing") && $("typing").remove();
  // things Pandu asked us to do to the tray
  (r.add || []).forEach(a => addToCart(a.id, null, a.qty || 1));
  (r.remove || []).forEach(id => { delete cart[id]; showTray(); });
  const added = (r.add || []).map(a => dishOf(a.id)).filter(Boolean);
  say(r.reply, "pandu", (r.suggest || []).map(dishOf).filter(Boolean));
  if (added.length) say("Added to your tray: " + added.map(d => d.name).join(", ") + " ✅", "pandu");
  history.push({ role: "user", text }, { role: "model", text: r.reply }); history = history.slice(-8);
  speak(r.reply);
}

async function askPandu(text) {
  // Pandu may use every open stall's menu
  const menu = MENU.filter(d => stallOf(d.stall).ready).map(d => ({ id: d.id, stall: stallOf(d.stall).name, name: d.name, price: d.price, veg: d.veg, spice: d.spice, serves: d.serves, desc: d.desc, tags: d.tags || [], avail: d.avail !== false }));
  try {
    const r = await fetch(CONFIG.api + "/chat", { method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: text, history, menu, cart: lines().map(l => ({ id: l.id, name: l.name, qty: l.qty, price: l.price })), session, selling: CONFIG.selling, stall: curStall && curStall.name }) });
    if (r.ok) return await r.json();
  } catch (e) { /* fall through to demo */ }
  return demoBrain(text);
}

// DEMO BRAIN (only used when the server / Gemini is not connected): simple rules, no AI.
function demoBrain(text) {
  const t = text.toLowerCase(), budget = (t.match(/(\d{2,4})/) || [])[1];
  const nonveg = /non|chicken|egg|meat/.test(t), veg = /veg/.test(t) && !nonveg, spicy = /spic|hot|kick/.test(t);
  let pool = MENU.filter(d => stallOf(d.stall).ready && d.avail !== false && !/Coffee|Cold|Drinks|Dessert/.test(d.cat));
  if (veg) pool = pool.filter(d => d.veg); if (nonveg) pool = pool.filter(d => !d.veg);
  if (spicy) pool = pool.filter(d => d.spice >= 2); if (budget) pool = pool.filter(d => d.price <= +budget);
  const picks = pool.sort(() => Math.random() - .5).slice(0, 2);
  if (!picks.length) return { reply: "Hmm, nothing matches that exactly. Tell me veg or non-veg and a budget, and I'll try again!" };
  const drink = MENU.find(d => d.id === (picks[0].pair || [])[0]);
  return { reply: `Try ${picks.map(p => p.name).join(" or ")}. ${drink ? "And " + drink.name + " goes really well with it." : ""} Want me to add one?`, suggest: [...picks.map(p => p.id), ...(drink ? [drink.id] : [])] };
}

// After 12 quiet seconds on the menu, the dock waves hello once (not in light mode)
if (!LIGHT) setTimeout(() => { if ($("chat").hidden && !started) $("dock").classList.add("wave"); }, 12000);
