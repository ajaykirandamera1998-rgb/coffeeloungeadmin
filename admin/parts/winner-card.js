// WINNER CARD: draws a poster-style 1080x1080 (Instagram square) card with the guest's solved photo, and lets them save or share it.
// Opened from the game (game.html tells us "card" or "won" through postMessage).
let wonSeconds = 0, wonPhoto = null;                  // the photo stays on the phone: it is only used to draw the card, never uploaded

function openGame(open) {
  $("game").hidden = !open;
  $("gameFrame").src = open ? "parts/game.html?table=" + encodeURIComponent(tableNo || "") : "about:blank";
}
$("playBtn").onclick = () => { $("done").hidden = true; openGame(true); };
$("gameBack").onclick = () => openGame(false);

addEventListener("message", e => {
  if (e.data === "intro:done") return;
  if (e.data && (e.data.type === "won" || e.data.type === "card")) { wonSeconds = e.data.seconds; wonPhoto = e.data.photo || wonPhoto; }
  if (e.data && e.data.type === "card") showCard();
});


// ---- small drawing helpers (own rounded-rectangle, so it works on every phone) ----
function rr(x, px, py, w, h, r) { x.beginPath(); x.moveTo(px + r, py); x.arcTo(px + w, py, px + w, py + h, r); x.arcTo(px + w, py + h, px, py + h, r); x.arcTo(px, py + h, px, py, r); x.arcTo(px, py, px + w, py, r); x.closePath(); }
const loadImg = src => new Promise(r => { if (!src) return r(null); const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = src; });
const rankOf = s => s < 30 ? "Lightning Fast" : s < 60 ? "Speedy Panda" : s < 120 ? "Sharp Solver" : "Puzzle Pro";

async function showCard() {
  $("card").hidden = false; $("cardImg").removeAttribute("src");
  await Promise.all([document.fonts.load("120px Bungee"), document.fonts.load("40px 'Rozha One'"), document.fonts.load("800 30px Figtree")]).catch(() => {});
  const [logo, panda, photo] = await Promise.all([loadImg("images/logo.webp"), loadImg("images/panda.webp"), loadImg(wonPhoto)]);
  const c = $("cardCanvas"), x = c.getContext("2d"), W = 1080, time = Math.floor(wonSeconds / 60) + ":" + String(wonSeconds % 60).padStart(2, "0");
  const BUNGEE = "Bungee, Impact, 'Arial Black', sans-serif", ROZHA = "'Rozha One', Georgia, serif", BODY = "Figtree, Arial, sans-serif";
  const YEL = "#FFCB2E", PINK = "#FF8FB1", CREAM = "#FFF3DC", INK = "#1B0F08";
  const track = (px, f) => { try { x.letterSpacing = px + "px"; } catch (e) {} f(); try { x.letterSpacing = "0px"; } catch (e) {} };   // letter-spacing where supported
  const fit = (txt, size, max, font) => { do { x.font = font(size); size -= 4; } while (x.measureText(txt).width > max && size > 30); return size + 4; };
  x.textAlign = "center";

  // 1 background: sticker-pop. Sky blue with sunburst rays, halftone dots, ink frame (same look as the intro and menu)
  x.fillStyle = "#6EC3F2"; x.fillRect(0, 0, W, W);
  x.save(); x.translate(540, 520); for (let i = 0; i < 26; i++) { x.rotate(Math.PI * 2 / 26); x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, 1000, 0, Math.PI / 26); x.closePath(); x.fillStyle = "rgba(255,255,255,.26)"; x.fill(); } x.restore();
  x.fillStyle = "rgba(27,15,8,.10)"; for (let yy = 12; yy < W; yy += 24) for (let xx = 12; xx < W; xx += 24) { x.beginPath(); x.arc(xx, yy, 2.4, 0, 7); x.fill(); }
  x.strokeStyle = INK; x.lineWidth = 8; rr(x, 22, 22, W - 44, W - 44, 30); x.stroke();                // ink frame
  x.lineWidth = 2; rr(x, 38, 38, W - 76, W - 76, 20); x.stroke();

  // 2 header: logo, small title, WINNER (yellow with a thick ink outline, like HAMARA WARANGAL)
  if (logo) { const lw = 280; x.save(); x.shadowColor = "rgba(27,15,8,.35)"; x.shadowOffsetY = 6; x.drawImage(logo, 540 - lw / 2, 50, lw, lw * logo.height / logo.width); x.restore(); }
  x.fillStyle = INK; x.font = `800 26px ${BODY}`; track(9, () => x.fillText("PUZZLE CHAMPION", 540 + 4, 252));
  const fs = fit("WINNER", 170, 820, s => `${s}px ${BUNGEE}`); x.font = `${fs}px ${BUNGEE}`;
  x.lineJoin = "round"; x.lineWidth = 22; x.strokeStyle = INK; x.strokeText("WINNER", 548, 412); x.strokeText("WINNER", 540, 404);            // hard shadow + outline
  x.fillStyle = YEL; x.fillText("WINNER", 540, 404);

  const spark = (cx, cy, r) => { x.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, d = i % 2 ? r * .22 : r; x[i ? "lineTo" : "moveTo"](cx + d * Math.cos(a), cy + d * Math.sin(a)); } x.closePath(); x.fillStyle = "#fff"; x.fill(); x.lineWidth = 3; x.strokeStyle = INK; x.stroke(); };
  spark(86, 330, 30); spark(1000, 300, 38); spark(150, 250, 16); spark(940, 380, 18);                // sparkles

  // 3 photo as a sticker: cream border, hard ink shadow, small tilt
  const PX = 110, PY = 436, PS = 380;
  x.save(); x.translate(PX + PS / 2, PY + PS / 2); x.rotate(-.03); x.translate(-PX - PS / 2, -PY - PS / 2);
  x.fillStyle = INK; rr(x, PX - 14 + 10, PY - 14 + 12, PS + 28, PS + 28, 22); x.fill();
  x.fillStyle = CREAM; x.strokeStyle = INK; x.lineWidth = 6; rr(x, PX - 14, PY - 14, PS + 28, PS + 28, 22); x.fill(); x.stroke();
  x.save(); rr(x, PX, PY, PS, PS, 10); x.clip();
  if (photo) { const m = Math.min(photo.width, photo.height); x.drawImage(photo, (photo.width - m) / 2, (photo.height - m) / 2, m, m, PX, PY, PS, PS); }
  else { x.fillStyle = PINK; x.fillRect(PX, PY, PS, PS); if (logo) x.drawImage(logo, PX + 40, PY + 110, PS - 80, (PS - 80) * logo.height / logo.width); }
  x.restore(); x.restore();
  if (panda) {                                                                                   // panda badge on the corner of the photo
    const bx = PX + PS - 10, by = PY + PS - 14;
    x.beginPath(); x.arc(bx + 6, by + 8, 70, 0, 7); x.fillStyle = INK; x.fill();
    x.save(); x.beginPath(); x.arc(bx, by, 70, 0, 7); x.fillStyle = CREAM; x.fill(); x.clip(); x.drawImage(panda, bx - 84, by - 78, 168, 168 * panda.height / panda.width); x.restore();
    x.beginPath(); x.arc(bx, by, 70, 0, 7); x.lineWidth = 6; x.strokeStyle = INK; x.stroke();
  }

  // 4 right side: the time and the rank
  const RX = 765;
  x.fillStyle = INK; x.font = `800 24px ${BODY}`; track(7, () => x.fillText("SOLVED IN", RX + 3, 510));
  const ts = fit(time, 170, 400, s => `${s}px ${BUNGEE}`); x.font = `${ts}px ${BUNGEE}`;
  x.lineWidth = 16; x.strokeStyle = INK; x.strokeText(time, RX + 6, 516 + ts * .82 + 6); x.strokeText(time, RX, 516 + ts * .82); x.fillStyle = "#fff"; x.fillText(time, RX, 516 + ts * .82);
  const ly = 516 + ts * .82 + 40; x.fillStyle = INK; x.fillRect(RX - 60, ly, 120, 5);
  x.font = `800 22px ${BODY}`; x.fillStyle = INK; track(6, () => x.fillText("YOUR RANK", RX + 3, ly + 52));
  const rs = fit(rankOf(wonSeconds), 46, 360, s => `${s}px ${BUNGEE}`); x.font = `${rs}px ${BUNGEE}`;
  x.fillStyle = PINK; x.strokeStyle = INK; x.lineWidth = 6; const rw = Math.min(x.measureText(rankOf(wonSeconds)).width + 44, 400); rr(x, RX - rw / 2, ly + 62, rw, rs + 34, 18); x.fill(); x.stroke();
  x.fillStyle = INK; x.fillText(rankOf(wonSeconds), RX, ly + 62 + rs + 4);

  // 5 the challenge bar
  x.fillStyle = INK; rr(x, 80 + 8, 876 + 10, 920, 100, 26); x.fill();
  x.fillStyle = YEL; x.strokeStyle = INK; x.lineWidth = 6; rr(x, 80, 876, 920, 100, 26); x.fill(); x.stroke();
  const msg = "CAN YOU BEAT " + time + "?", ms = fit(msg, 62, 820, s => `${s}px ${BUNGEE}`); x.font = `${ms}px ${BUNGEE}`; x.fillStyle = INK; x.fillText(msg, 540, 876 + 50 + ms * .36);

  // 6 footer
  x.fillStyle = INK; x.font = `800 21px ${BODY}`; track(6, () => x.fillText("COFFEE LOUNGE CIO  ·  " + new Date().toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }).toUpperCase(), 540 + 3, 1018));

  $("cardImg").src = c.toDataURL("image/png");                       // shown as a normal picture: press and hold to save on any phone
  const probe = new File([""], "a.png", { type: "image/png" });
  $("cardShare").hidden = !(navigator.canShare && navigator.canShare({ files: [probe] }));
  $("cardImg").dataset.time = time;
}
$("cardClose").onclick = () => { $("card").hidden = true; };

// Download button (computers and most phones). If a phone refuses (some in-app browsers do), press and hold the card instead.
$("cardSave").onclick = async () => {
  const blob = await new Promise(r => $("cardCanvas").toBlob(r, "image/png"));
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "coffee-lounge-cio-winner.png";
  document.body.appendChild(a); a.click(); a.remove();
  toast("Saving… if nothing happens, press and hold the card");
};
// Share button: opens the phone's share sheet (Instagram, WhatsApp, Save image...)
$("cardShare").onclick = async () => {
  const blob = await new Promise(r => $("cardCanvas").toBlob(r, "image/png"));
  try { await navigator.share({ files: [new File([blob], "coffee-lounge-cio-winner.png", { type: "image/png" })], text: "Can you beat " + $("cardImg").dataset.time + "? No cap. Coffee Lounge CIO" }); } catch (e) {}
};
