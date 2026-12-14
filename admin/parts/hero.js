// HERO: a 3D ring of showcase plates that turns by itself in a loop: each dish stays a few seconds, then the ring rolls to the next.
// Guests can also swipe, use the arrows, or wait. It pauses while a finger is down or the hero is off screen.
const DWELL = 2.5;                                  // seconds each dish stays before the ring turns (change this number to go faster / slower)
let heroList = [], heroActive = -1, ringR = 0, ringStep = 72, ring = { th: 0 }, autoCall = null, heroIO = null;

function killHero() { stopAuto(); if (heroIO) heroIO.disconnect(); ScrollTrigger.getAll().forEach(t => t.kill(true)); heroActive = -1; }

function buildHero(stall) {
  killHero();
  heroList = MENU.filter(d => d.stall === stall.id && d.hero);
  $("hero").hidden = !heroList.length; if (!heroList.length) return;
  const n = heroList.length; ringStep = 360 / n; ring.th = 0;
  const W = Math.min(innerWidth * .62, innerHeight * (innerWidth >= 900 ? .5 : .42), 480);     // size of one plate
  ringR = W / (2 * Math.tan(Math.PI / n)) * 1.12;                                              // radius so plates sit side by side
  $("hero").innerHTML = `
   <div class="pin" id="pin" style="--W:${W}px">
     <div class="word"><div id="hWord"></div></div>
     <div class="stk price" id="sPrice"></div><div class="stk veg" id="sVeg"></div><div class="stk smile">:)</div><div class="stk hot" id="sHot"></div>
     <div class="scene"><div class="ring" id="ring">
       ${heroList.map(d => `<div class="slot"><img src="images/${d.hero}.webp" alt="${esc(d.name)}" draggable="false"></div>`).join("")}
     </div></div>
     <button class="arrow l mag" id="hPrev" aria-label="Previous">‹</button><button class="arrow r mag" id="hNext" aria-label="Next">›</button>
     <div class="hbar"><i id="hBar"></i></div>
     <p class="hint2" id="hHint">Swipe to change dish ↔</p>
     <div class="copy">
       <small id="hCount"></small>
       <h2 id="hName"></h2>
       <p id="hDesc"></p>
       <div class="chips" id="hTags"></div>
       <div class="row"><span id="hMeta"></span><b id="hPrice"></b></div>
       <button class="big mag" id="hAdd">+ Grab it</button>
     </div>
   </div>`;
  setAngle(0);                                                     // also shows the first dish
  $("hAdd").onclick = () => addToCart(heroList[heroActive].id, $("hAdd"));
  $("hPrev").onclick = () => goBy(-1);
  $("hNext").onclick = () => goBy(1);

  // DRAG the ring with a finger or mouse: it follows you, then snaps to the nearest dish (a quick flick spins one more)
  let x0 = null, th0 = 0, t0 = 0, moved = false;
  const pin = $("pin");
  pin.onpointerdown = e => { if (e.target.closest("button")) return; x0 = e.clientX; th0 = ring.th; t0 = performance.now(); moved = false; stopAuto(); gsap.killTweensOf(ring); try { pin.setPointerCapture(e.pointerId); } catch (_) {} $("hHint").classList.add("gone"); };
  pin.onpointermove = e => {
    if (x0 === null) {                                                  // not dragging: on computers the ring leans towards the mouse (depth)
      if (FINE && !LIGHT) { const bb = pin.getBoundingClientRect(); gsap.to(ring, { tx: -((e.clientY - bb.top) / bb.height - .5) * 9, ty: ((e.clientX - bb.left) / bb.width - .5) * 16, duration: .8, ease: "power2.out", overwrite: "auto", onUpdate: () => setAngle(ring.th) }); }
      return;
    }
    const dx = e.clientX - x0; if (Math.abs(dx) > 6) moved = true;
    if (moved) { ring.th = th0 - dx / (parseFloat(pin.style.getPropertyValue("--W")) || 300) * ringStep; setAngle(ring.th); }
  };
  const release = e => {
    if (x0 === null) return;
    const dx = e.clientX - x0, v = dx / Math.max(1, performance.now() - t0), was = moved; x0 = null;
    if (!was) return startAuto();
    const flick = Math.abs(v) > 1.1 ? (v < 0 ? 1 : -1) : 0;               // fast swipe = one extra dish
    const target = (Math.round(ring.th / ringStep) + flick) * ringStep;
    gsap.to(ring, { th: target, duration: LIGHT ? .3 : .7, ease: "power3.out", onUpdate: () => setAngle(ring.th), onComplete: startAuto });
  };
  pin.onpointerup = release; pin.onpointercancel = release;

  // pause when the hero is scrolled away, resume when it is back
  heroIO = new IntersectionObserver(es => es[0].isIntersecting ? startAuto() : stopAuto(), { threshold: .35 });
  heroIO.observe($("hero"));
}

// ---- the loop ----
function startAuto() {                                             // fill the little progress bar over DWELL seconds, then turn to the next dish
  stopAuto(); if (heroList.length < 2 || !$("hBar")) return;
  gsap.fromTo("#hBar", { scaleX: 0 }, { scaleX: 1, duration: DWELL, ease: "none" });
  autoCall = gsap.delayedCall(DWELL, () => goBy(1));
}
function stopAuto() { if (autoCall) autoCall.kill(); autoCall = null; if ($("hBar")) gsap.killTweensOf("#hBar"); }

// turn the ring one dish forward (+1) or back (-1)
function goBy(dir) {
  stopAuto(); gsap.set("#hBar", { scaleX: 0 });
  const target = Math.round(ring.th / ringStep) * ringStep + dir * ringStep;
  gsap.to(ring, { th: target, duration: LIGHT ? .4 : .8, ease: "power3.inOut", overwrite: "auto", onUpdate: () => setAngle(ring.th), onComplete: startAuto });
}

// turn the ring to an angle, fade the plates that are turning away
function setAngle(th) {
  const n = heroList.length;
  $("ring").style.transform = `rotateX(${ring.tx || 0}deg) translateZ(${-ringR}px) rotateY(${-th + (ring.ty || 0)}deg)`;
  $("ring").querySelectorAll(".slot").forEach((s, i) => {
    const diff = th - i * ringStep, d = ((diff + 180) % 360 + 360) % 360 - 180;               // -180..180 = how far this plate is from the front
    s.style.transform = `rotateY(${i * ringStep}deg) translateZ(${ringR}px) rotateY(${d * .62}deg)`;   // plates turn back towards the guest
    const f = Math.cos(d * Math.PI / 180);                                                     // 1 = facing us, -1 = at the back
    s.style.opacity = f > 0 ? .25 + .75 * f : Math.max(0, .25 + f);
    s.classList.toggle("on", f > .9);
  });
  $("hWord").style.transform = `translateX(${-(((th % 360) + 360) % 360) / 360 * (100 / 6)}%)`;   // the outline word glides along, looping forever
  const i = ((Math.round(th / ringStep) % n) + n) % n;
  if (i !== heroActive) showDish(i);
}

// change the text + colour for the dish now at the front
function showDish(i) {
  heroActive = i; const d = heroList[i];
  $("hero").style.setProperty("--c", POP[i % 5]);            // flat sticker colour per dish
  $("hWord").textContent = (d.word + " · ").repeat(6);
  $("hCount").textContent = `${String(i + 1).padStart(2, "0")} / ${String(heroList.length).padStart(2, "0")}  ·  ${stallOf(d.stall).sub.toUpperCase()}`;
  flipText($("hName"), d.name);
  $("hDesc").textContent = d.desc; $("hPrice").textContent = rupee(d.price);
  $("sPrice").textContent = rupee(d.price); $("sVeg").textContent = d.veg ? "Green Flag" : "Meat Lover"; $("sHot").hidden = !d.spice; $("sHot").textContent = "🔥 ".repeat(d.spice).trim() + " Too Hot";
  if (!LIGHT) gsap.fromTo(".stk", { scale: 0, rotation: -40 }, { scale: 1, rotation: (k, el) => [12, -8, 6][k], duration: .5, ease: "back.out(2.4)", stagger: .06, overwrite: "auto" });
  $("hTags").innerHTML = (d.tags || []).map(t => `<span>${esc(t)}</span>`).join("");
  $("hMeta").innerHTML = `<i class="vd ${d.veg ? "veg" : "non"}"></i>${d.veg ? "Veg" : "Non-veg"}${d.spice ? " · " + "🌶️".repeat(d.spice) : ""} · Serves ${d.serves}`;
  if (!LIGHT) gsap.fromTo(["#hDesc", "#hTags span", "#hMeta", "#hPrice", "#hAdd"], { y: 22, opacity: 0 }, { y: 0, opacity: 1, duration: .45, ease: "power3.out", stagger: .04, delay: .1, overwrite: true });
}
