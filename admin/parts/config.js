// SETTINGS: the file to edit for names, stalls and switches. Nothing else needs touching for these.
const CONFIG = {
  brand: "Coffee Lounge CIO",
  instagram: "@coffeeloungecio",      // shown on the winner card  (CHANGE to the real handle)
  api: "/api",                         // only Pandu (the chat bot) lives here, on Vercel
  // YOUR Google Sheet web app link (Apps Script > Deploy > Web app). Menu, orders and game sign-ups go straight to it. No server needed.
  sheetUrl: "https://script.google.com/macros/s/AKfycbx6P140DEZPtHIdz65WYjd8dHEcN9Z4lhX5WwFl9I-j96GBTjyolWUeBjG3dcBYzy3ACQ/exec",

  // The eight stalls, in the order they are dealt on screen.
  // ready:true = has a menu.  ready:false = shows "Opening soon".
  stalls: [
    { id: "continental", name: "Coffee Lounge", sub: "Continental", icon: "☕", ready: true,  bg: "#3A2012", accent: "#FF8FB1" },
    { id: "dosa",        name: "Dosa Corner",   sub: "South Indian", icon: "🥞", ready: true,  bg: "#3F2A07", accent: "#FFCB2E" },
    { id: "chinese",     name: "Chinese",       sub: "Wok & noodles", icon: "🥡", ready: false },
    { id: "biryani",     name: "Biryani",       sub: "Dum cooked",    icon: "🍛", ready: false },
    { id: "desserts",    name: "Desserts",      sub: "Sweet endings", icon: "🍰", ready: false },
    { id: "shawarma",    name: "Shawarma",      sub: "Rolls & wraps", icon: "🌯", ready: false },
    { id: "sweets",      name: "Sweets",        sub: "Mithai",        icon: "🍬", ready: false },
    { id: "chat",        name: "Chat",          sub: "Street snacks", icon: "🥘", ready: false }
  ],

  selling: "gentle",                   // how much Pandu suggests extras: "gentle" | "balanced" | "enthusiastic"
  voice: { on: true, lang: "en-IN" }   // Pandu speaks replies (free browser voice). Guests can mute with the speaker button.
};

// Talk to the Google Sheet. action: "menu" (read), "order", "player" ... Returns the answer, or null if the Sheet is not set up / not reachable.
async function sheetCall(action, data = {}) {
  if (!CONFIG.sheetUrl) return null;
  try {
    const r = await fetch(CONFIG.sheetUrl, { method: "POST", headers: { "Content-Type": "text/plain" }, body: JSON.stringify({ ...data, action }) });   // text/plain = no browser pre-check
    return await r.json();
  } catch (e) { return null; }
}

// Tiny helper: $("name") finds the page element with id="name".
const $ = id => document.getElementById(id);

// LIGHT MODE: older / slow phones get fewer animations automatically. Force it with ?light=1 (or off with ?light=0).
const LIGHT = /[?&]light=1/.test(location.search) ||
  (!/[?&]light=0/.test(location.search) && (
    matchMedia("(prefers-reduced-motion: reduce)").matches ||
    (navigator.deviceMemory && navigator.deviceMemory <= 2) ||
    (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4) ||
    (navigator.connection && navigator.connection.saveData)));
document.documentElement.classList.toggle("light", LIGHT);

// Small shared helpers
const rupee = n => "₹" + n;
function toast(msg) { const t = $("toast"); t.textContent = msg; t.classList.add("show"); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove("show"), 2200); }
function esc(s) { return String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }
