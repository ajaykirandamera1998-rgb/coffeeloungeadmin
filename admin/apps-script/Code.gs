/**
 * COFFEE LOUNGE CIO · Google Sheet brain (Apps Script)
 * The website talks to this script. The script keeps the Sheet tidy and builds the daily + monthly numbers by itself.
 *
 * SET UP (once, about 10 minutes)
 *  1. Make a new Google Sheet. Open  Extensions > Apps Script. Delete what is there and paste this whole file.
 *  2. Change ADMIN_PASSWORD (owner) and STAFF_KEY (a long random word for the staff link) below. They live ONLY here, never in the website files.
 *  3. Choose the function  setup  in the top bar and press Run (allow access when Google asks). It creates all the tabs.
 *  4. Run  installTimers  once. It makes the summaries update every night around 1 AM.
 *  5. Menu tab: paste your dishes under the headings (or File > Import the menu.csv).
 *  6. Deploy > New deployment > type "Web app" > Execute as: Me > Who has access: Anyone > Deploy. Copy the Web app URL.
 *  7. Put the URL in parts/config.js (sheetUrl). Later code changes: Deploy > Manage deployments > Edit > New version (the URL stays the same).
 *
 * TABS
 *  Menu     edit it here OR in the website's admin page (admin.html > Menu). avail "no" = SOLD OUT
 *  Orders   every order. Status: New > Preparing > Ready > Served   (or Cancelled)
 *  Steps    one row every time an order changes status (time stamps, so you can see how long a stall takes)
 *  Chats    what guests asked Pandu (no names, no phone numbers)
 *  Players  people who played the table puzzle: name, birthday, phone, email, table, time taken (one row per game)
 *  Logs     small diary: errors, admin changes
 *  Daily    one row per day, filled automatically
 *  Monthly  one row per month, filled automatically
 */
const ADMIN_PASSWORD = "CHANGE-ME-OWNER";   // owner: orders, menu editing, players, everything
const STAFF_KEY = "CHANGE-ME-STAFF-KEY";   // staff open  staff.html?k=THIS-WORD  once on their tablet (no password to type). Orders + sold-out switch only.
const PUBLIC_ACTIONS = ["menu", "order", "player"];          // guests may do only these (no password)
const STAFF_ACTIONS  = ["menu", "orders", "status", "menuset"];

const TABS = {
  Menu:    ["stall", "id", "name", "price", "veg", "spice", "serves", "cat", "desc", "avail", "icon"],
  Orders:  ["id", "time", "table", "stalls", "items", "total", "status", "json", "note"],
  Steps:   ["time", "order", "status", "by"],
  Chats:   ["time", "session", "guest said", "pandu replied"],
  Players: ["time", "name", "birthday", "phone", "email", "table", "game", "result", "agreed"],
  Logs:    ["time", "type", "detail"],
  Daily:   ["date", "orders", "items sold", "revenue", "avg order", "top dish", "busiest hour", "by stall"],
  Monthly: ["month", "orders", "items sold", "revenue", "avg order", "top dish", "best day", "by stall"]
};
const STATUSES = ["New", "Preparing", "Ready", "Served", "Cancelled"];

// ---------------------------------------------------------------- setup (run once)
function setup() {
  const ss = SpreadsheetApp.getActive();
  Object.keys(TABS).forEach(n => {
    const sh = ss.getSheetByName(n) || ss.insertSheet(n);
    if (sh.getLastRow() === 0) sh.appendRow(TABS[n]);
    sh.setFrozenRows(1); sh.getRange(1, 1, 1, TABS[n].length).setFontWeight("bold").setBackground("#FFCB2E");
    if (n === "Players") sh.getRange("D:D").setNumberFormat("@");                           // keep phone numbers as text (no lost leading zero)
    if (n === "Daily" || n === "Monthly") sh.getRange("A:A").setNumberFormat("@");        // keep dates as plain text so rows can be matched
  });
  const blank = ss.getSheetByName("Sheet1"); if (blank && ss.getSheets().length > 1) ss.deleteSheet(blank);
}
function installTimers() {                               // run once: every night around 1 AM the Daily + Monthly rows are updated
  ScriptApp.getProjectTriggers().forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger("nightly").timeBased().everyDays(1).atHour(1).create();
}

// ---------------------------------------------------------------- the website calls this
function doGet(e) {                                      // the guest menu is read with a plain link:  <web app url>?action=menu
  if (e && e.parameter && e.parameter.action === "menu") return out({ rows: rows(SpreadsheetApp.getActive().getSheetByName("Menu")) });
  return out({ ok: true, note: "Coffee Lounge sheet is live. Use POST." });
}

function doPost(e) {
  const lock = LockService.getScriptLock(); lock.waitLock(20000);          // one request at a time, so order numbers never clash
  try {
    const d = JSON.parse(e.postData.contents);
    let role = "guest";
    if (PUBLIC_ACTIONS.indexOf(d.action) < 0) {                          // everything else needs the owner password or the staff key
      const adminOn = ADMIN_PASSWORD !== "CHANGE-ME-OWNER", staffOn = STAFF_KEY !== "CHANGE-ME-STAFF-KEY";
      if (d.password && adminOn && d.password === ADMIN_PASSWORD) role = "admin";
      else if (d.key && staffOn && d.key === STAFF_KEY) role = "staff";
      if (role === "guest") {
        if (!adminOn && !staffOn) return out({ error: "Set ADMIN_PASSWORD and STAFF_KEY in Code.gs first" });
        Utilities.sleep(700); return out({ error: d.key ? "This staff link is not valid. Ask the owner for the link." : "Wrong password" });
      }
      if (role === "staff" && STAFF_ACTIONS.indexOf(d.action) < 0) return out({ error: "Owner password needed for this" });
    }
    if (d.action === "whoami") return out({ role: role });
    const ss = SpreadsheetApp.getActive(), tab = n => ss.getSheetByName(n);
    if (d.action === "staffkey") return out({ key: STAFF_KEY });                      // owner only: lets admin.html show the staff link
    if (d.action === "ordersall") return out({ rows: rows(tab("Orders")).reverse().slice(0, 3000) });   // owner only: for the dashboard + reports

    // ---- reading
    if (d.action === "menu")   return out({ rows: rows(tab("Menu")) });
    if (d.action === "orders") return out({ rows: rows(tab("Orders")).reverse().slice(0, 150) });
    if (d.action === "chats")  return out({ rows: rows(tab("Chats")).reverse().slice(0, 100) });
    if (d.action === "players") return out({ rows: rows(tab("Players")).reverse().slice(0, 500) });
    if (d.action === "daily")  return out({ rows: rows(tab("Daily")).reverse().slice(0, 62) });
    if (d.action === "monthly") return out({ rows: rows(tab("Monthly")).reverse().slice(0, 24) });

    // ---- a guest places an order. Names, prices and the total are taken from the Menu tab here, never trusted from the phone.
    if (d.action === "order") {
      const table = String(d.table || "").trim().slice(0, 10), list = Array.isArray(d.items) ? d.items.slice(0, 40) : [];
      if (!table || !list.length) return out({ error: "bad order" });
      const menu = rows(tab("Menu")), byId = {}; menu.forEach(m => { byId[String(m.id)] = m; });
      const items = [];
      for (const i of list) {
        const qty = Math.min(Math.max(+i.qty | 0, 1), 20), m = byId[String(i.id)];
        if (menu.length) {                                                // Menu tab filled in: it decides
          if (!m) return out({ error: "unknown dish" });
          if (String(m.avail).toLowerCase() === "no") return out({ error: "soldout", name: m.name });
          items.push({ id: String(m.id), name: String(m.name), stall: String(m.stall), qty: qty, price: +m.price || 0 });
        } else items.push({ id: String(i.id).slice(0, 20), name: String(i.name).slice(0, 60), stall: String(i.stall).slice(0, 20), qty: qty, price: Math.min(Math.max(+i.price | 0, 0), 99999) });
      }
      const sh = tab("Orders");
      if (sh.getRange(1, 9).getValue() !== "note") sh.getRange(1, 9).setValue("note").setFontWeight("bold").setBackground("#FFCB2E");       // older Sheets: add the heading
      let note = "";
      if (d.addTo) {                                                      // a guest adding more to the same table: link it to the first order
        const all = rows(sh).filter(r => String(r.id) === String(d.addTo) && String(r.table) === table && r.status !== "Cancelled");
        if (all.length) note = "ADD-ON to " + d.addTo;
      }
      const last = Math.max(sh.getLastRow() - 10, 2), recent = sh.getLastRow() > 1 ? sh.getRange(last, 1, sh.getLastRow() - last + 1, 3).getValues() : [];
      if (recent.filter(r => String(r[2]) === table && Date.now() - new Date(r[1]).getTime() < 60000).length >= 5) return out({ error: "Too many orders from this table. Please wait a minute." });
      const id = "A-" + (100 + sh.getLastRow()), total = items.reduce((t, i) => t + i.qty * i.price, 0);          // A-101, A-102 ...
      sh.appendRow([id, new Date(), table, [...new Set(items.map(i => i.stall))].join(", "), items.map(i => i.qty + "x " + i.name).join("; "), total, "New", JSON.stringify(items), note]);
      tab("Steps").appendRow([new Date(), id, "New", "guest"]);
      return out({ id: id, total: total, note: note });
    }
    // ---- the kitchen / admin changes an order status
    if (d.action === "status") {
      if (STATUSES.indexOf(d.status) < 0) return out({ error: "bad status" });
      const sh = tab("Orders"), n = sh.getLastRow() - 1; if (n < 1) return out({ error: "order not found" });
      const ids = sh.getRange(2, 1, n, 1).getValues();
      for (let i = 0; i < n; i++) if (ids[i][0] === d.id) {
        sh.getRange(i + 2, 7).setValue(d.status); tab("Steps").appendRow([new Date(), d.id, d.status, role]); return out({ ok: true });
      }
      return out({ error: "order not found" });
    }
    // ---- admin edits a dish: sold out / new price
    if (d.action === "menuset") {
      const sh = menuSheet(), n = sh.getLastRow() - 1, ids = sh.getRange(2, 2, Math.max(n, 1), 1).getValues();
      for (let i = 0; i < n; i++) if (ids[i][0] === d.id) {
        if (d.avail !== undefined) sh.getRange(i + 2, 10).setValue(d.avail ? "yes" : "no");
        if (d.price !== undefined && role === "admin") sh.getRange(i + 2, 4).setValue(+d.price);
        log("menu", d.id + " " + JSON.stringify({ avail: d.avail, price: d.price })); return out({ ok: true });
      }
      return out({ error: "dish not found" });
    }
    // ---- admin: add / edit a dish (one whole row), delete a dish, or load the starter menu once
    if (d.action === "menusave") {
      const sh = menuSheet(), it = d.item || {}, cols = TABS.Menu;
      if (!String(it.name || "").trim() || !(+it.price >= 0) || !String(it.stall || "").trim()) return out({ error: "stall, name and price needed" });
      const n = sh.getLastRow() - 1, ids = n > 0 ? sh.getRange(2, 2, n, 1).getValues().map(r => String(r[0])) : [];
      let id = String(it.id || "").trim();
      if (!id) {                                         // new dish: make an id like CL-23 (stall prefix + next number)
        const pre = ({ continental: "CL", dosa: "DC" })[it.stall] || String(it.stall).slice(0, 2).toUpperCase();
        const top = ids.filter(x => x.indexOf(pre + "-") === 0).map(x => parseInt(x.split("-")[1], 10) || 0);
        id = pre + "-" + ((top.length ? Math.max.apply(null, top) : 0) + 1);
      }
      const rowv = cols.map(k => k === "id" ? id : k === "price" ? Math.round(+it.price) : k === "spice" ? Math.min(Math.max(+it.spice || 0, 0), 3) : k === "veg" ? (it.veg === false || it.veg === "no" ? "no" : "yes") : k === "avail" ? (it.avail === false || it.avail === "no" ? "no" : "yes") : String(it[k] == null ? "" : it[k]).slice(0, 300));
      const at = ids.indexOf(id);
      if (at >= 0) sh.getRange(at + 2, 1, 1, cols.length).setValues([rowv]); else sh.appendRow(rowv);
      log("menu", (at >= 0 ? "edit " : "add ") + id + " " + it.name + " Rs" + it.price);
      return out({ ok: true, id: id });
    }
    if (d.action === "menudelete") {
      const sh = menuSheet(), n = sh.getLastRow() - 1, ids = n > 0 ? sh.getRange(2, 2, n, 1).getValues() : [];
      for (let i = 0; i < n; i++) if (ids[i][0] === d.id) { sh.deleteRow(i + 2); log("menu", "delete " + d.id); return out({ ok: true }); }
      return out({ error: "dish not found" });
    }
    if (d.action === "menuseed") {                       // first time only: copy the starter menu into an empty Menu tab
      const sh = menuSheet(); if (sh.getLastRow() > 1) return out({ error: "Menu tab is not empty" });
      const list = (d.items || []).slice(0, 300).map(it => TABS.Menu.map(k => k === "veg" || k === "avail" ? (it[k] === false || it[k] === "no" ? "no" : "yes") : String(it[k] == null ? "" : it[k]).slice(0, 300)));
      if (list.length) sh.getRange(2, 1, list.length, TABS.Menu.length).setValues(list);
      log("menu", "seeded " + list.length + " dishes"); return out({ ok: true, count: list.length });
    }
    if (d.action === "player") {                           // game sign-up: needs a name and a phone or email
      const nm = String(d.name || "").trim().slice(0, 60), ph = String(d.phone || "").replace(/[^\d+]/g, "").slice(0, 15), em = String(d.email || "").trim().slice(0, 80);
      if (!nm || (!ph && !em)) return out({ error: "name and phone or email needed" });
      tab("Players").appendRow([new Date(), nm, String(d.birthday || "").slice(0, 10), ph, em, d.table || "", d.game || "table puzzle", d.result || "", d.agreed ? "yes" : "no"]);
      return out({ ok: true });
    }
    if (d.action === "rebuild") { rebuildAll(); return out({ ok: true }); }
    return out({ error: "unknown action" });
  } catch (err) { log("error", String(err)); return out({ error: "script error" }); }
  finally { lock.releaseLock(); }
}

// ---------------------------------------------------------------- Daily + Monthly numbers
function nightly() {                                     // runs by itself every night: yesterday's row + this month's row
  const y = new Date(Date.now() - 864e5);
  buildDaily(day(y)); buildMonthly(day(y).slice(0, 7)); buildMonthly(day(new Date()).slice(0, 7));
}
function rebuildAll() {                                  // run by hand to (re)build every day and month that has orders
  const days = {}; liveOrders().forEach(o => { days[o.day] = 1; });
  Object.keys(days).forEach(buildDaily); [...new Set(Object.keys(days).map(x => x.slice(0, 7)))].forEach(buildMonthly);
}
function buildDaily(date) {
  const os = liveOrders().filter(o => o.day === date); if (!os.length) return;
  const t = totals(os), hours = {}; os.forEach(o => { hours[o.hour] = (hours[o.hour] || 0) + 1; });
  upsert("Daily", date, [date, os.length, t.items, t.revenue, Math.round(t.revenue / os.length), t.top, best(hours) + ":00", t.byStall]);
}
function buildMonthly(month) {
  const os = liveOrders().filter(o => o.day.slice(0, 7) === month); if (!os.length) return;
  const t = totals(os), days = {}; os.forEach(o => { days[o.day] = (days[o.day] || 0) + o.total; });
  upsert("Monthly", month, [month, os.length, t.items, t.revenue, Math.round(t.revenue / os.length), t.top, best(days), t.byStall]);
}
function liveOrders() {                                  // orders that were not cancelled, with their day and hour
  const tz = SpreadsheetApp.getActive().getSpreadsheetTimeZone();
  return rows(SpreadsheetApp.getActive().getSheetByName("Orders")).filter(r => r.status !== "Cancelled").map(r => {
    const t = new Date(r.time); let items = []; try { items = JSON.parse(r.json); } catch (e) {}
    return { day: Utilities.formatDate(t, tz, "yyyy-MM-dd"), hour: Utilities.formatDate(t, tz, "HH"), total: +r.total || 0, items: items };
  });
}
function totals(os) {
  let items = 0, revenue = 0; const dish = {}, stall = {};
  os.forEach(o => { revenue += o.total; o.items.forEach(i => {
    items += i.qty; dish[i.name] = (dish[i.name] || 0) + i.qty; stall[i.stall] = stall[i.stall] || { n: 0, rs: 0 };
    stall[i.stall].n += i.qty; stall[i.stall].rs += i.qty * i.price; }); });
  return { items: items, revenue: revenue, top: best(dish), byStall: Object.keys(stall).map(k => k + ": " + stall[k].n + " items, Rs " + stall[k].rs).join(" | ") };
}
function best(obj) { return Object.keys(obj).sort((a, b) => obj[b] - obj[a])[0] || ""; }

// ---------------------------------------------------------------- small helpers
function upsert(tabName, key, row) {                     // replace the row whose first cell is `key`, or add a new row
  const sh = SpreadsheetApp.getActive().getSheetByName(tabName), n = sh.getLastRow() - 1;
  const keys = n > 0 ? sh.getRange(2, 1, n, 1).getDisplayValues().map(r => r[0]) : [];
  const at = keys.indexOf(key);
  if (at >= 0) sh.getRange(at + 2, 1, 1, row.length).setValues([row]); else sh.appendRow(row);
}
function menuSheet() {                                  // the Menu tab, with an "icon" heading added if an older Sheet lacks it
  const sh = SpreadsheetApp.getActive().getSheetByName("Menu");
  if (sh.getRange(1, 11).getValue() !== "icon") sh.getRange(1, 11).setValue("icon").setFontWeight("bold").setBackground("#FFCB2E");
  return sh;
}
function log(type, detail) { SpreadsheetApp.getActive().getSheetByName("Logs").appendRow([new Date(), type, detail]); }
function day(d) { return Utilities.formatDate(d, SpreadsheetApp.getActive().getSpreadsheetTimeZone(), "yyyy-MM-dd"); }
function rows(sh) {                                      // sheet rows -> list of objects keyed by the heading row
  const v = sh.getDataRange().getValues(), h = v.shift();
  return v.filter(r => r[0] !== "").map(r => Object.fromEntries(h.map((k, i) => [k, r[i] instanceof Date ? r[i].toISOString() : r[i]])));
}
function out(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
