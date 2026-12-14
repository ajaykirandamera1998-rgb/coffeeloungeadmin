// MENU: an editorial restaurant menu card: icon · name ........ price · [+]. Hold an icon and drag it onto the tray, or tap +.
let curStall = null, activeCat = "All";

function showMenu(stall) {
  curStall = stall; activeCat = "All";
  revealText($("mTitle"), stall.name + " menu");
  showCats(); showDishes();
}
function showCats() {
  const cats = ["All", ...new Set(MENU.filter(d => d.stall === curStall.id).map(d => d.cat))];
  $("cats").innerHTML = cats.map(c => `<button class="chip ${c === activeCat ? "on" : ""}" data-c="${esc(c)}">${esc(c)}</button>`).join("");
}
$("cats").onclick = e => { const b = e.target.closest("[data-c]"); if (b) { activeCat = b.dataset.c; showCats(); showDishes(); } };

function showDishes() {
  const dishes = MENU.filter(d => d.stall === curStall.id && (activeCat === "All" || d.cat === activeCat));
  const rows = dishes.map((d, i) => `
    <article class="mrow ${d.avail === false ? "sold" : ""}" style="--i:${i}">
      <div class="mq" aria-hidden="true"><div class="track">${(`<span>${esc(d.name)} · ${rupee(d.price)} · </span>`.repeat(4)).repeat(2)}</div></div>
      <div class="ico" data-id="${d.id}">${d.icon}</div>
      <div class="mm">
        <div class="top"><h4><i class="vd ${d.veg ? "veg" : "non"}"></i>${esc(d.name)}</h4><i class="lead"></i><b class="pr">${rupee(d.price)}</b></div>
        <p>${esc(d.desc)}</p>
        <small>${d.spice ? "🌶️".repeat(d.spice) + " · " : ""}Serves ${d.serves}${(d.tags || []).includes("Popular") ? " · ⭐ Popular" : ""}</small>
      </div>
      <button class="add mag" data-add="${d.id}" aria-label="Add ${esc(d.name)}" ${d.avail === false ? "disabled" : ""}>${d.avail === false ? "×" : "+"}</button>
    </article>`);
  // the expanding strips sit in the middle of the menu (after the 3rd dish), only on the "All" view
  const mid = activeCat === "All" && typeof STRIPS !== "undefined" && STRIPS[curStall.id] ? '<section id="strips"></section>' : "";
  $("list").innerHTML = rows.slice(0, 3).join("") + mid + rows.slice(3).join("");
  buildStrips(curStall);
  reveal();
}
$("list").onclick = e => { const b = e.target.closest("[data-add]"); if (b && !b.disabled) addToCart(b.dataset.add, b.closest(".mrow").querySelector(".ico")); };

// Rows rise into view as you scroll to them (skipped in light mode)
function reveal() {
  const rows = gsap.utils.toArray(".mrow");
  if (LIGHT) return;
  gsap.set(rows, { opacity: 0, y: 44 });
  ScrollTrigger.batch(rows, { start: "top 94%", once: true,
    onEnter: els => gsap.to(els, { opacity: 1, y: 0, duration: .8, ease: "power3.out", stagger: .09 }) });
  setTimeout(() => ScrollTrigger.refresh(), 150);
}

// HOLD & DRAG an icon onto the tray (a quick press-and-hold keeps normal scrolling working)
let drag = null;
$("list").addEventListener("pointerdown", e => {
  const th = e.target.closest(".ico"); if (!th) return;
  const x0 = e.clientX, y0 = e.clientY;
  const timer = setTimeout(() => startDrag(th, e), 260);
  const cancel = ev => { if (Math.hypot(ev.clientX - x0, ev.clientY - y0) > 10) { clearTimeout(timer); removeEventListener("pointermove", cancel); } };
  addEventListener("pointermove", cancel);
  addEventListener("pointerup", () => { clearTimeout(timer); removeEventListener("pointermove", cancel); }, { once: true });
});
function startDrag(th, e) {
  const d = dishOf(th.dataset.id); if (!d || d.avail === false) return;
  const el = th.cloneNode(true); el.className = "ico ghosting"; document.body.appendChild(el);
  $("tray").hidden = false; $("trayBtn").classList.add("target"); navigator.vibrate && navigator.vibrate(15);
  drag = { el, d }; move(e);
}
function move(e) { if (drag) drag.el.style.transform = `translate(${e.clientX - 40}px,${e.clientY - 40}px) scale(1.15) rotate(-6deg)`; }
addEventListener("pointermove", move);
addEventListener("touchmove", e => { if (drag) e.preventDefault(); }, { passive: false });
addEventListener("pointerup", e => {
  if (!drag) return;
  const r = $("trayBtn").getBoundingClientRect();
  if (e.clientY > r.top - 40 && e.clientY < r.bottom + 40) addToCart(drag.d.id); else toast("Drop it on the tray to add");
  drag.el.remove(); drag = null; $("trayBtn").classList.remove("target"); showTray();
});

// Desktop only: rows tilt towards the mouse and a soft shine follows it (the name marquee on hover is pure CSS)
if (FINE && !LIGHT) {
  const rowOf = e => e.target.closest && e.target.closest(".mrow");
  $("list").addEventListener("pointermove", e => {
    const r = rowOf(e); if (!r) return; const b = r.getBoundingClientRect(), px = (e.clientX - b.left) / b.width, py = (e.clientY - b.top) / b.height;
    r.style.setProperty("--rx", (.5 - py) * 7 + "deg"); r.style.setProperty("--ry", (px - .5) * 9 + "deg"); r.style.setProperty("--gx", px * 100 + "%"); r.style.setProperty("--gy", py * 100 + "%");
  });
  $("list").addEventListener("pointerout", e => { const r = rowOf(e); if (r && !r.contains(e.relatedTarget)) { r.style.setProperty("--rx", "0deg"); r.style.setProperty("--ry", "0deg"); } });
}
