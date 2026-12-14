// STRIPS: an expanding menu bar that sits in the middle of the menu. Tall strips side by side: one is open (big), the others are thin.
// They open one after another by themselves (a thin bar shows the timer). Hover or tap a strip to open it yourself.
// To change what a stall shows: edit STRIPS below. Pictures go in images/strips/<dish id>.webp (until a picture exists, a coloured block with the icon shows).
const STRIPS = {
  continental: { eyebrow: "Cold & Shakes", title: "Shake it up", ids: ["CL-S1", "CL-S2", "CL-S3", "CL-S4", "CL-S5"] },
  dosa:        { eyebrow: "Tiffins",       title: "Tiffin time", ids: ["DC-T1", "DC-T2", "DC-T3", "DC-T4", "DC-T5"] },
};
let stripTimer = null;
function buildStrips(stall) {
  clearInterval(stripTimer);
  const box = $("strips"), cfg = STRIPS[stall.id]; if (!box || !cfg) return;
  const list = cfg.ids.map(dishOf).filter(Boolean);
  box.innerHTML = `
    <div class="shead"><small class="eyebrow">${esc(cfg.eyebrow)}</small><h3>${esc(cfg.title)}</h3></div>
    <div class="strips" id="stripRow">${list.map((d, i) => `
      <article class="strip ${i ? "" : "open"}" data-i="${i}" style="--p:${POP[i % 5]}">
        <span class="ph">${d.icon}</span><img src="images/strips/${d.id}.webp" alt="" loading="lazy" onerror="this.remove()">
        <b class="vl">${esc(d.name)}</b>
        <div class="so"><h4>${esc(d.name)}</h4><div class="sr"><span class="pr">${rupee(d.price)}</span><button class="add" data-id="${d.id}" aria-label="Add ${esc(d.name)}">+</button></div></div>
      </article>`).join("")}
    </div>
    <div class="sbar"><i id="sbarFill"></i></div>`;
  const row = $("stripRow"), items = [...row.children], DELAY = 2600;
  let cur = 0, hold = 0, seen = false;
  const restartBar = () => { const f = $("sbarFill"); if (!f) return; f.style.animation = "none"; void f.offsetWidth; f.style.animation = LIGHT ? "none" : `fillbar ${DELAY}ms linear`; };
  const open = i => { cur = (i + items.length) % items.length; items.forEach((s, k) => s.classList.toggle("open", k === cur)); restartBar(); };
  row.onclick = e => {
    const b = e.target.closest(".add"); if (b) return addToCart(b.dataset.id, b);
    const s = e.target.closest(".strip"); if (s) { open(+s.dataset.i); hold = Date.now() + 7000; }                       // you took over: pause the auto-play for 7 seconds
  };
  if (FINE) row.addEventListener("pointerover", e => { const s = e.target.closest(".strip"); if (s && +s.dataset.i !== cur) { open(+s.dataset.i); hold = Date.now() + 5000; } });
  new IntersectionObserver(en => { seen = en[0].isIntersecting; if (seen) restartBar(); }, { threshold: .35 }).observe(box);   // only plays while on screen
  if (!LIGHT) stripTimer = setInterval(() => { if (!seen || !box.isConnected || Date.now() < hold) return; open(cur + 1); }, DELAY);
}
