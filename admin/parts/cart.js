// CART ("the tray"): what the guest picked, and placing the order. One tray for all stalls.
const cart = {};                                   // { dishId: how many }
let tableNo = new URLSearchParams(location.search).get("table") || "";   // QR code: index.html?table=12
let lastOrder = null;                              // the table's current order, so guests can ADD MORE to it later
try { const v = JSON.parse(sessionStorage.getItem("clcio_last") || "null"); if (v && Date.now() - v.at < 4 * 3600e3) lastOrder = v; } catch (e) {}
const addBase = () => lastOrder && lastOrder.table === tableNo ? (lastOrder.base || lastOrder.id) : "";   // first order's number if this table already ordered
function placeLabel() { const sp = $("placeBtn").querySelector("span"); if (sp) sp.textContent = addBase() ? "Hold to add this to your table's order · pay at counter" : "Hold to lock in your order · pay at counter"; }

const lines = () => Object.keys(cart).map(id => ({ ...dishOf(id), qty: cart[id] }));
const total = () => lines().reduce((t, l) => t + l.price * l.qty, 0);
const count = () => lines().reduce((t, l) => t + l.qty, 0);

// Add a dish. `fromEl` (optional) = the element the little photo flies out of.
function addToCart(id, fromEl, qty = 1) {
  const d = dishOf(id); if (!d || d.avail === false) return;
  cart[id] = (cart[id] || 0) + qty;
  showTray(); if (fromEl) { fly(fromEl, d); const r = fromEl.getBoundingClientRect(); burst(r.left + r.width / 2, r.top + r.height / 2); }
  if ($("cart").hidden === false) showCart();
}
function setQty(id, n) { if (n <= 0) delete cart[id]; else cart[id] = n; showTray(); showCart(); }

// The small bar above Pandu's dock
function showTray() {
  $("tray").hidden = !count();
  $("trayBtn").innerHTML = `🧺 <b>${count()} item${count() > 1 ? "s" : ""}</b> · ${rupee(total())} <span>View tray ›</span>`;
  $("trayBtn").classList.remove("pop"); void $("trayBtn").offsetWidth; $("trayBtn").classList.add("pop");
}

// A tiny copy of the dish flies into the tray (skipped in light mode)
function fly(fromEl, d) {
  if (LIGHT) return;
  const a = fromEl.getBoundingClientRect(), b = $("trayBtn").getBoundingClientRect();
  const el = document.createElement("div"); el.className = "flyer";
  el.innerHTML = `<span>${d.icon}</span>`;
  Object.assign(el.style, { left: a.left + a.width / 2 - 28 + "px", top: a.top + a.height / 2 - 28 + "px" });
  document.body.appendChild(el);
  el.animate([{ transform: "scale(1)", opacity: 1 },
              { transform: `translate(${b.left + 40 - a.left - a.width / 2}px,${b.top - a.top - a.height / 2}px) scale(.25)`, opacity: .3 }],
             { duration: 600, easing: "cubic-bezier(.5,-.2,.8,.5)" }).onfinish = () => el.remove();
}

function openCart(open) { if (open) showCart(); $("cart").hidden = !open; }
$("trayBtn").onclick = () => openCart(true);
$("cartClose").onclick = () => openCart(false);

function showCart() {
  let html = "";
  for (const s of CONFIG.stalls) {                              // one block per stall
    const ls = lines().filter(l => l.stall === s.id); if (!ls.length) continue;
    html += `<h4>${esc(s.name)}</h4>` + ls.map(l => `<div class="line"><span>${esc(l.name)}</span>
      <span class="qty"><button data-q="${l.id}" data-n="${l.qty - 1}">−</button> ${l.qty} <button data-q="${l.id}" data-n="${l.qty + 1}">+</button></span>
      <b>${rupee(l.price * l.qty)}</b></div>`).join("");
  }
  $("cartLines").innerHTML = html || "<p class='empty'>Your tray is empty.</p>";
  $("cartTotal").textContent = rupee(total());
  placeLabel();
  $("table").value = tableNo;
  // Pandu's one gentle idea: something that goes well with what is already in the tray
  const have = Object.keys(cart);
  const ideaId = [...new Set(have.flatMap(id => dishOf(id).pair || []))].find(id => !cart[id] && dishOf(id) && dishOf(id).avail !== false);
  const i = ideaId && dishOf(ideaId);
  $("cartPair").innerHTML = i ? `<div class="idea"><img src="images/panda.webp" alt=""><span>Pandu says: goes well with this, <b>${esc(i.name)}</b> (${rupee(i.price)})</span>
    <button class="add" data-add="${i.id}">+</button></div>` : "";
}
$("cartLines").onclick = e => { const b = e.target.closest("[data-q]"); if (b) setQty(b.dataset.q, +b.dataset.n); };
$("cartPair").onclick = e => { const b = e.target.closest("[data-add]"); if (b) addToCart(b.dataset.add); };

async function placeOrder() {
  tableNo = $("table").value.trim();
  $("tableErr").hidden = !!tableNo;
  if (!tableNo || !count()) return;
  const order = { table: tableNo, total: total(), items: lines().map(l => ({ id: l.id, name: l.name, stall: l.stall, qty: l.qty, price: l.price })) };
  let id = "D-" + Math.floor(100 + Math.random() * 900);                      // demo number if the Sheet is not connected
  if (CONFIG.sheetUrl) {
    const out = await sheetCall("order", { ...order, addTo: addBase() });
    if (!out) return toast("Could not send the order. Please tell the counter.");
    if (out.error === "soldout") return toast(out.name + " just sold out. Please remove it.");
    if (out.error) return toast(out.error);
    id = out.id || id;
  }
  const base = addBase() || id, isAdd = base !== id;
  lastOrder = { ...order, id, base, at: Date.now() };
  try { sessionStorage.setItem("clcio_last", JSON.stringify(lastOrder)); } catch (e) {}
  $("doneInfo").textContent = isAdd ? `Added to your table! Add-on ${id} (with order ${base}) · Table ${tableNo}. Please pay ${rupee(order.total)} more at the counter.`
    : `Order ${id} · Table ${tableNo}. Please pay ${rupee(order.total)} at the counter. Your food will come to your table.`;
  for (const k in cart) delete cart[k];
  showTray(); openCart(false); $("done").hidden = false;
}
// HOLD to place the order: press and hold the button until the bar fills (a plain tap just reminds the guest)
(() => {
  const b = $("placeBtn"); let t = null, fired = false;
  const stop = () => { clearTimeout(t); b.classList.remove("holding"); };
  b.addEventListener("pointerdown", () => { fired = false; b.classList.add("holding"); t = setTimeout(() => {
    fired = true; b.classList.remove("holding"); b.classList.add("locked"); const s = b.querySelector("span"), old = s.textContent; s.textContent = "Locked in!";
    const r = b.getBoundingClientRect(); burst(r.left + r.width / 2, r.top + r.height / 2, 24);
    setTimeout(() => { placeOrder(); b.classList.remove("locked"); s.textContent = old; }, LIGHT ? 0 : 650);        // short celebration, then the order goes
  }, LIGHT ? 600 : 900); });
  ["pointerup", "pointerleave", "pointercancel"].forEach(ev => b.addEventListener(ev, stop));
  b.addEventListener("contextmenu", e => e.preventDefault());
  b.addEventListener("click", e => { if (e.detail === 0) placeOrder(); else if (!fired) toast("Keep holding to place your order"); });   // detail 0 = keyboard
})();
$("moreBtn").textContent = "Add more to my table";
$("moreBtn").onclick = () => { $("done").hidden = true; };
