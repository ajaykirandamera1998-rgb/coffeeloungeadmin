// VOICE: Pandu speaks his replies (free browser voice) and guests can talk to him with the mic.
let voiceOn = CONFIG.voice.on;
try { if (localStorage.getItem("voiceOn") !== null) voiceOn = localStorage.getItem("voiceOn") === "1"; } catch (e) {}

function speak(text) {
  if (!voiceOn || !("speechSynthesis" in window)) return;
  speechSynthesis.cancel();
  const clean = text.replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}️]/gu, "").replace(/₹\s?(\d+)/g, "$1 rupees").replace(/[*_#]/g, "");
  const u = new SpeechSynthesisUtterance(clean); u.lang = CONFIG.voice.lang; u.rate = 1.02; u.pitch = 1.05;
  const v = speechSynthesis.getVoices().find(v => v.lang === CONFIG.voice.lang) || speechSynthesis.getVoices().find(v => v.lang.startsWith("en"));
  if (v) u.voice = v;
  speechSynthesis.speak(u);
}
function setVoice(on) {
  voiceOn = on; $("voiceBtn").textContent = on ? "🔊" : "🔇"; if (!on && "speechSynthesis" in window) speechSynthesis.cancel();
  try { localStorage.setItem("voiceOn", on ? "1" : "0"); } catch (e) {}
}
$("voiceBtn").onclick = () => setVoice(!voiceOn);
setVoice(voiceOn);

// Mic: the browser turns speech into text, then we send it like a typed message
function listen() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) return toast("Voice typing is not supported on this browser. Please type.");
  const r = new SR(); r.lang = CONFIG.voice.lang; r.interimResults = false;
  $("micBtn").classList.add("rec");
  r.onresult = e => { openPandu(true); sendChat(e.results[0][0].transcript); };
  r.onend = () => $("micBtn").classList.remove("rec");
  r.onerror = () => toast("Could not hear that. Try again?");
  r.start();
}
$("micBtn").onclick = listen;
