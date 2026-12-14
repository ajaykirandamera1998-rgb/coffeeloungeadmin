// FX: small effects shared by every screen. Needs GSAP (parts/vendor). All of it switches off in light mode.
gsap.registerPlugin(ScrollTrigger);
const FINE = matchMedia("(pointer:fine)").matches;

// 1. Thin copper line at the top that fills as you scroll
addEventListener("scroll", () => {
  $("progress").style.transform = `scaleX(${scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight)})`;
}, { passive: true });

// 2. Curtain wipe between screens: the curtain rises, change() runs while it covers the screen, then it leaves.
function wipe(change) {
  if (LIGHT) return change();
  const w = $("wipe");
  gsap.timeline()
    .set(w, { yPercent: 100, display: "grid" })
    .to(w, { yPercent: 0, duration: .55, ease: "power3.inOut" })
    .add(change)
    .to(w, { yPercent: -100, duration: .65, ease: "power3.inOut", delay: .12 })
    .set(w, { display: "none" });
}

// 3. Words rise out of a mask (premium headline reveal). Usage: revealText($("title"), "Hello world")
function revealText(el, text, delay = 0) {
  el.innerHTML = text.split(" ").map(w => `<span class="mk"><span>${esc(w)}</span></span>`).join(" ");
  if (!LIGHT) gsap.fromTo(el.querySelectorAll(".mk>span"), { yPercent: 115 }, { yPercent: 0, duration: .9, ease: "power4.out", stagger: .07, delay });
}

// 4. Embers: tiny glowing sparks floating up behind the hero (draws into a <canvas>)
function embers(cv) {
  if (LIGHT) return;
  const x = cv.getContext("2d"); let W, H; const ps = [];
  const size = () => { W = cv.width = cv.offsetWidth; H = cv.height = cv.offsetHeight; }; size();
  for (let i = 0; i < 26; i++) ps.push({ x: Math.random() * W, y: Math.random() * H, r: 1 + Math.random() * 2.4, v: .25 + Math.random() * .6, p: Math.random() * 6 });
  (function loop(t) {
    if (!cv.isConnected) return;                              // stops by itself when the hero is replaced
    x.clearRect(0, 0, W, H);
    for (const p of ps) {
      p.y -= p.v; p.x += Math.sin(t / 900 + p.p) * .35;
      if (p.y < -10) { p.y = H + 10; p.x = Math.random() * W; }
      x.globalAlpha = .2 + .5 * Math.abs(Math.sin(t / 700 + p.p)); x.fillStyle = "#FFB347";
      x.beginPath(); x.arc(p.x, p.y, p.r, 0, 7); x.fill();
    }
    requestAnimationFrame(loop);
  })(0);
}

// 5. Desktop only: custom cursor (dot + ring) and magnetic buttons (any element with class "mag" leans towards the cursor)
if (FINE && !LIGHT) {
  document.body.classList.add("fine");
  const a = $("curA"), b = $("curB"); let mx = 0, my = 0, bx = 0, by = 0;
  addEventListener("pointermove", e => { mx = e.clientX; my = e.clientY; a.style.transform = `translate(${mx}px,${my}px)`; });
  (function follow() { bx += (mx - bx) * .16; by += (my - by) * .16; b.style.transform = `translate(${bx}px,${by}px)`; requestAnimationFrame(follow); })();
  document.addEventListener("pointerover", e => b.classList.toggle("big", !!e.target.closest("button,a,input,.mag")));
  let mag = null;
  document.addEventListener("pointermove", e => {
    const m = e.target.closest(".mag");
    if (m !== mag) { if (mag) gsap.to(mag, { x: 0, y: 0, duration: .6, ease: "elastic.out(1,.4)" }); mag = m; }
    if (m) { const r = m.getBoundingClientRect(); gsap.to(m, { x: (e.clientX - r.left - r.width / 2) * .3, y: (e.clientY - r.top - r.height / 2) * .3, duration: .3 }); }
  });
}

// 6. Confetti burst at a point (add-to-tray, puzzle win). Usage: burst(x, y)
const POP = ["#FFCB2E", "#FF8FB1", "#37D6A0", "#8FB8FF", "#FFE27A"];          // the sticker colours used everywhere
function burst(x, y, n = 16) {
  if (LIGHT) return;
  for (let i = 0; i < n; i++) {
    const p = document.createElement("i"); p.className = "burst"; p.style.background = POP[i % 5]; p.style.left = x + "px"; p.style.top = y + "px";
    document.body.appendChild(p); const a = Math.random() * 6.28, d = 50 + Math.random() * 90;
    gsap.to(p, { x: Math.cos(a) * d, y: Math.sin(a) * d + 30, rotation: Math.random() * 540, opacity: 0, scale: .5, duration: .8 + Math.random() * .4, ease: "power2.out", onComplete: () => p.remove() });
  }
}

// 7. Split-flap text: every letter flips in like a departure board. Usage: flipText($("title"), "Hello")
function flipText(el, text) {
  el.innerHTML = text.split(" ").map(w => `<span style="display:inline-block;white-space:nowrap">${[...w].map(c => `<span class="fl">${esc(c)}</span>`).join("")}</span>`).join(" ");
  if (!LIGHT) gsap.fromTo(el.querySelectorAll(".fl"), { rotationX: -95, opacity: 0, y: 14 }, { rotationX: 0, opacity: 1, y: 0, duration: .45, ease: "back.out(2)", stagger: .025 });
}

// 8. News-style ticker: one line of text scrolls right to left, forever, with no jump. Edit the words in `items`.
function ticker(el) {
  const items = ["Feed the vibe", "Coffee Lounge CIO", "No cap", "Stuffed with Games", "Eat. Play. Repeat.", "Hanamkonda hits different", "Eight kitchens, one table"];
  const one = items.map(t => `<span class="it">${esc(t)}</span><i class="sep"></i>`).join("");
  el.innerHTML = `<div class="track"><div class="half">${one}</div></div>`;
  const half = el.querySelector(".half"), reps = Math.ceil(innerWidth * 1.3 / (half.offsetWidth || 500)) + 1;
  half.innerHTML = one.repeat(reps);
  el.querySelector(".track").insertAdjacentHTML("beforeend", `<div class="half">${one.repeat(reps)}</div>`);   // second identical half = seamless loop
  el.style.setProperty("--dur", Math.round(half.offsetWidth / 70) + "s");                                      // speed: 70 pixels per second
  const b2 = $("ticker2"); if (b2) { b2.innerHTML = el.innerHTML; b2.style.setProperty("--dur", el.style.getPropertyValue("--dur")); }   // second band, runs the other way
}
