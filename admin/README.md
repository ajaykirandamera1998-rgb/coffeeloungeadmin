# Coffee Lounge CIO · guest ordering site

Open it as-is for a **demo** (works with no accounts). Connect Google Sheet + Gemini to make it live.

## Design v2 (front end only)
The AI and server parts are optional. Without them the site runs in demo mode (Pandu answers with simple rules, orders stay on the phone). Photos appear only in the hero; menu lists use icons.

## Try it now
- Upload this folder to Vercel (or open with VS Code "Live Server"). Table QR: `https://your-site/?table=12`
- Quick look without the intro: `/?skip=1` · Force the light (old-phone) version: `/?light=1`
- Admin page: `/admin.html`

## What each file does (edit only the one you need)
| File | Job |
|---|---|
| `index.html` | the page layout (screens) |
| `parts/config.js` | brand, **the 8 stalls**, Instagram handle, Pandu's "selling" level, voice |
| `parts/menu-data.js` | the dishes (sample). The Google Sheet overrides price / name / sold-out |
| `parts/intro.html` | the intro animation (edit this file alone) |
| `parts/start.js` | intro → Open Menu → stalls |
| `parts/stalls.js` | the 8 kitchens as a big typographic list + stall switching |
| `parts/hero.js` | the 3D ring of showcase plates (turns by itself, each dish stays `DWELL` seconds; swipe/arrows too) |
| `parts/fx.js` | shared effects: scroll line, news ticker (`ticker()`, edit its words), curtain wipe, headline reveals, embers, cursor, magnetic buttons |
| `parts/vendor/` | GSAP + ScrollTrigger (the motion library, already included, nothing to install) |
| `parts/menu.js` | the restaurant-menu-card list (icons only), hold-and-drag to tray |
| `parts/cart.js` | the tray and placing the order |
| `parts/pandu.js` · `voice.js` | Pandu chat · voice and mic |
| `parts/pandu-brain.txt` | **Pandu's training**: plain English, edit freely |
| `parts/game.html` · `winner-card.js` | 4×4 selfie puzzle · 1:1 Instagram winner card with the solved photo (stays on the phone) |
| `parts/style.css` | colours and sizes |
| `api/chat.js` | Pandu (Gemini). The only server file |
| `apps-script/Code.gs` | the Google Sheet connector |
| `sheet/menu.csv` | the sample menu, ready to import into the Sheet |

## Go live (about 15 minutes)
1. **Google Sheet:** create a Sheet. Extensions → Apps Script → paste `apps-script/Code.gs`. Change `ADMIN_PASSWORD` and `STAFF_KEY`. Run `setup` once, then Deploy → Web app → Execute as: Me → Who has access: Anyone. Copy the web app URL.
2. **Website:** put the URL in `parts/config.js` → `sheetUrl`. The menu, orders, game sign-ups and the staff page all talk straight to the Sheet. No server needed for them.
3. **Vercel (only for Pandu, the chat bot):** import the folder, add one setting `GEMINI_API_KEY`, deploy.
4. Open `/admin.html` → Menu → **Load current menu into Sheet** (once).
Changing Code.gs later: Deploy → Manage deployments → Edit → New version (the URL stays the same).

## Staff page and Admin page
- **`/staff.html`** (no password): the owner gives staff a link `staff.html?k=THE-WORD` (the word is `STAFF_KEY` in Code.gs). Open it once on the tablet; it is remembered. New orders appear by themselves with a beep, tap **Done** when handled. Add-on orders from the same table show an **ADD-ON** tag. A second tab switches dishes sold out.
- **`/admin.html`** (owner password): Dashboard (sales, orders, busy hours, top dishes, by stall), Orders (filter, search, CSV), Menu (add / edit / price / remove / sold out), Players (search, birthdays, CSV), Reports (daily + monthly, CSV), Tools (staff link, table links for NFC tags).
- Guests can **add more to their table** after ordering; the new items arrive as an add-on linked to the first order.
- Passwords and the staff word live only inside `Code.gs`, never in the website files. First time: Admin → Menu → **Load current menu into Sheet**.
