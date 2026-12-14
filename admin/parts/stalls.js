// STALLS: the eight kitchens as a big typographic list, and switching between stalls (with a curtain wipe).
function showStalls() {
  $("stallGrid").innerHTML = CONFIG.stalls.map((s, i) => `
    <button class="srow ${s.ready ? "" : "soon"}" data-s="${s.id}" style="--p:${POP[i % 5]}">
      <span class="n">0${i + 1}</span>
      <span class="nm"><span class="mk"><span>${esc(s.name)}</span></span></span>
      <span class="sb">${s.ready ? '<i class="dot"></i>Now serving · ' : "Opening soon · "}${esc(s.sub)}</span>
      <span class="ic">${s.icon}</span>
    </button>`).join("");
  revealText($("stallsTitle"), "Eight kitchens. One table. Zero chill.");
  if (!LIGHT) {
    gsap.from(".srow", { opacity: 0, y: 80, rotation: 6, scale: .9, duration: .8, ease: "back.out(1.6)", stagger: .08, delay: .3 });
    gsap.from(".srow .nm .mk>span", { yPercent: 110, duration: .9, ease: "power4.out", stagger: .08, delay: .4 });
  }
}
// a soft spotlight follows the finger / cursor across each row
$("stallGrid").addEventListener("pointermove", e => {
  const r = e.target.closest(".srow"); if (!r) return; const b = r.getBoundingClientRect();
  r.style.setProperty("--mx", e.clientX - b.left + "px"); r.style.setProperty("--my", e.clientY - b.top + "px");
});
$("stallGrid").onclick = e => { const b = e.target.closest("[data-s]"); if (b) openStall(b.dataset.s); };

function openStall(id) {
  const s = stallOf(id);
  if (!s.ready) return toast(s.name + " is opening soon! 🐼");
  wipe(() => {
    $("stalls").hidden = true; $("app").hidden = false; scrollTo(0, 0);
    $("app").style.setProperty("--bg", s.bg); $("app").style.setProperty("--accent", s.accent);
    $("tableTag").textContent = tableNo ? "Table " + tableNo : "";
    showStallBar(s); buildHero(s); ticker($("ticker")); buildStrips(s); showMenu(s);
  });
}
// small row of stall names at the top, so guests can hop between stalls
function showStallBar(cur) {
  $("stallBar").innerHTML = CONFIG.stalls.map(s => `<button class="chip ${s.id === cur.id ? "on" : ""} ${s.ready ? "" : "dim"}" data-s="${s.id}">${s.icon} ${esc(s.name)}</button>`).join("");
}
$("stallBar").onclick = e => { const b = e.target.closest("[data-s]"); if (b && b.dataset.s !== curStall.id) openStall(b.dataset.s); };
$("backStalls").onclick = () => wipe(() => {
  killHero(); $("app").hidden = true; $("stalls").hidden = false; scrollTo(0, 0); showStalls();
});
