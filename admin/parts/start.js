// START: intro (plays alone) -> Open Menu -> eight stalls -> a stall.
// The intro file tells us when it is finished by sending the message "intro:done".
let introDone = false;
function introFinished() {
  if (introDone) return; introDone = true;
  $("openMenu").hidden = false;                       // the single entry button fades in over the logo
}
addEventListener("message", e => { if (e.data === "intro:done") introFinished(); });
setTimeout(introFinished, 11000);                      // safety: never leave a guest stuck

// LOADER: logo fills with colour 0 -> 100% while the intro file downloads, then slides away
(function () {
  const L = $("loader"), fill = $("lFill"), pct = $("lPct"); let p = 0, ready = false, t0 = Date.now();
  if (/[?&]skip=1/.test(location.search)) return L.remove();
  const show = v => { fill.style.clipPath = `inset(0 ${100 - v}% 0 0)`; pct.textContent = Math.round(v) + "%"; };
  const tick = setInterval(() => {
    p += (ready ? 100 : 92) > p ? (ready ? 6 : Math.max(.4, (92 - p) * .04)) : 0; show(Math.min(p, 100));
    if (p >= 100 && Date.now() - t0 > 1100) { clearInterval(tick); L.classList.add("out"); setTimeout(() => L.remove(), 700); }   // stay at least 1.1s so it can be seen
  }, 30);
  $("introFrame").addEventListener("load", () => { ready = true; });
  setTimeout(() => { ready = true; }, 6000);                                                          // never wait forever
})();
$("introFrame").src = "parts/intro.html";

$("openMenu").onclick = () => {
  loadMenu();                                          // fetch the live menu while the curtain moves (demo mode keeps the sample menu)
  wipe(() => { $("intro").hidden = true; $("introFrame").src = "about:blank"; $("stalls").hidden = false; showStalls(); });
};

// A QR for one table opens   index.html?table=12   and the table number is filled in for the guest.
// For a quick look at the menu without the intro:  index.html?skip=1
if (/[?&]skip=1/.test(location.search)) { introDone = true; $("intro").hidden = true; showStalls(); $("stalls").hidden = false; loadMenu(); }
