// THE DISHES (sample). When the Google Sheet is connected, its rows override these (price, name, available...).
// One dish per line:
//   stall, id (unique), name, price, veg?, spice 0-3, serves, cat (menu tab), desc
//   hero:"file-name"  -> has a photo in /images and also appears in the big hero carousel
//   icon:"🍔"         -> no photo yet, shows an icon (replace later by adding  img:"file-name")
//   tags: 3 words floating around the hero plate     pair: ids that go well with it (Pandu uses this)
//   bg: hero background colour                        word: giant faded word behind the plate
const MENU = [
  // ---------- COFFEE LOUNGE · pizzas (hero) ----------
  { stall:"continental", id:"CL-P1", name:"Margherita Pizza",      price:199, veg:true,  spice:0, serves:"1 to 2", cat:"Pizza", hero:"hero-margherita-pizza",
    desc:"Fresh basil, melted mozzarella, slow tomato sauce.", tags:["Classic","Cheesy","Basil"], bg:"#7A2E14", word:"PIZZA", pair:["CL-S2","CL-F1"] },
  { stall:"continental", id:"CL-P2", name:"Veg Supreme Pizza",     price:229, veg:true,  spice:1, serves:"1 to 2", cat:"Pizza", hero:"hero-veg-supreme-pizza",
    desc:"Olives, mushroom, peppers, corn and onion. A garden on a crust.", tags:["Loaded","Colourful","Popular"], bg:"#6B3A12", word:"PIZZA", pair:["CL-S1","CL-F1"] },
  { stall:"continental", id:"CL-P3", name:"Paneer Tikka Pizza",    price:239, veg:true,  spice:2, serves:"1 to 2", cat:"Pizza", hero:"hero-paneer-tikka-pizza",
    desc:"Charred tandoori paneer cubes with onion and capsicum.", tags:["Smoky","Spicy-ish","Desi"], bg:"#7C3B0F", word:"PIZZA", pair:["CL-S2","CL-D1"] },
  { stall:"continental", id:"CL-P4", name:"Peri Peri Chicken Pizza", price:269, veg:false, spice:3, serves:"1 to 2", cat:"Pizza", hero:"hero-peri-peri-chicken-pizza",
    desc:"Peri peri grilled chicken, peppers and a proper kick.", tags:["Hot","Juicy","Bold"], bg:"#8A2B12", word:"PIZZA", pair:["CL-S2","CL-S1"] },
  { stall:"continental", id:"CL-P5", name:"BBQ Chicken Pizza",     price:289, veg:false, spice:1, serves:"1 to 2", cat:"Pizza", hero:"hero-bbq-chicken-pizza",
    desc:"Sticky BBQ glaze over smoky chicken and red onion.", tags:["Sticky","Smoky","Bestseller"], bg:"#5E2410", word:"PIZZA", pair:["CL-S2","CL-D1"] },
  // ---------- COFFEE LOUNGE · everything else (icons for now) ----------
  { stall:"continental", id:"CL-C1", name:"Cappuccino",            price:120, veg:true,  spice:0, serves:"1", cat:"Coffee", icon:"☕", desc:"Rich espresso with silky steamed milk foam.", pair:["CL-D1"] },
  { stall:"continental", id:"CL-C2", name:"Hazelnut Latte",        price:140, veg:true,  spice:0, serves:"1", cat:"Coffee", icon:"☕", desc:"Smooth latte with a toasty hazelnut note.", pair:["CL-D1"] },
  { stall:"continental", id:"CL-S1", name:"Cold Coffee with Ice Cream", price:150, veg:true, spice:0, serves:"1", cat:"Cold & Shakes", icon:"🥤", desc:"Chilled coffee blended thick, topped with ice cream." },
  { stall:"continental", id:"CL-S2", name:"Chocolate Thick Shake", price:160, veg:true,  spice:0, serves:"1", cat:"Cold & Shakes", icon:"🥤", desc:"Dense, creamy chocolate shake. Very thick.", tags:["Popular"] },
  { stall:"continental", id:"CL-S3", name:"Oreo Shake",            price:170, veg:true,  spice:0, serves:"1", cat:"Cold & Shakes", icon:"🥤", desc:"Crushed Oreo blended with vanilla ice cream. Cookies in every sip." },
  { stall:"continental", id:"CL-S4", name:"Strawberry Shake",      price:160, veg:true,  spice:0, serves:"1", cat:"Cold & Shakes", icon:"🍓", desc:"Fresh strawberry, cold milk and a scoop of ice cream." },
  { stall:"continental", id:"CL-S5", name:"Mango Shake",           price:150, veg:true,  spice:0, serves:"1", cat:"Cold & Shakes", icon:"🥭", desc:"Thick mango shake made with ripe, sweet mangoes." },
  { stall:"continental", id:"CL-B1", name:"Veg Club Sandwich",     price:139, veg:true,  spice:0, serves:"1", cat:"Bites", icon:"🥪", desc:"Triple-decker toasted sandwich with fresh veggies.", pair:["CL-F1","CL-S1"] },
  { stall:"continental", id:"CL-B2", name:"Grilled Chicken Burger", price:189, veg:false, spice:1, serves:"1", cat:"Bites", icon:"🍔", desc:"Juicy grilled chicken, lettuce and house sauce.", pair:["CL-F1","CL-S2"] },
  { stall:"continental", id:"CL-F1", name:"Loaded French Fries",   price:119, veg:true,  spice:1, serves:"2", cat:"Bites", icon:"🍟", desc:"Crisp fries with cheese sauce and seasoning. Great to share.", tags:["Popular"] },
  { stall:"continental", id:"CL-D1", name:"Chocolate Brownie with Ice Cream", price:149, veg:true, spice:0, serves:"1 to 2", cat:"Dessert", icon:"🍫", desc:"Warm fudgy brownie, cold vanilla scoop." },

  // ---------- DOSA CORNER · dosas (hero) ----------
  { stall:"dosa", id:"DC-1", name:"Masala Dosa",      price:80,  veg:true,  spice:1, serves:"1", cat:"Dosas", hero:"hero-masala-dosa",
    desc:"Crisp golden dosa folded around spiced potato. Sambar and two chutneys.", tags:["Crispy","Classic","Bestseller"], bg:"#6B4309", word:"DOSA", pair:["DC-D1","DC-T2"] },
  { stall:"dosa", id:"DC-2", name:"Plain Dosa",       price:60,  veg:true,  spice:0, serves:"1", cat:"Dosas", hero:"hero-plain-dosa",
    desc:"Thin, crisp and simple. Let the chutneys do the talking.", tags:["Light","Crisp","Simple"], bg:"#5E4510", word:"DOSA", pair:["DC-T1","DC-D1"] },
  { stall:"dosa", id:"DC-3", name:"Ghee Roast Dosa",  price:100, veg:true,  spice:0, serves:"1", cat:"Dosas", hero:"hero-ghee-roast-dosa",
    desc:"Roasted till it shatters, brushed with a melting dot of ghee.", tags:["Buttery","Shatter-crisp","Rich"], bg:"#704009", word:"DOSA", pair:["DC-D1","DC-T2"] },
  { stall:"dosa", id:"DC-4", name:"Paneer Dosa",      price:120, veg:true,  spice:2, serves:"1", cat:"Dosas", hero:"hero-paneer-dosa",
    desc:"Masala paneer with peppers tucked inside a crisp dosa.", tags:["Filling","Spiced","Protein"], bg:"#6A3A0C", word:"DOSA", pair:["DC-D1"] },
  { stall:"dosa", id:"DC-5", name:"Egg Dosa",         price:90,  veg:false, spice:1, serves:"1", cat:"Dosas", hero:"hero-egg-dosa",
    desc:"Egg spread on the tawa with onion and green chilli, folded and crisped.", tags:["Eggy","Peppery","Hearty"], bg:"#684810", word:"DOSA", pair:["DC-D1"] },
  // ---------- DOSA CORNER · everything else (icons for now) ----------
  { stall:"dosa", id:"DC-T1", name:"Idli (3 pcs)",    price:50,  veg:true,  spice:0, serves:"1", cat:"Tiffins", icon:"🍚", desc:"Three soft steamed idlis with sambar and chutneys.", pair:["DC-D1"] },
  { stall:"dosa", id:"DC-T2", name:"Medu Vada (2 pcs)", price:60, veg:true, spice:0, serves:"1", cat:"Tiffins", icon:"🍩", desc:"Crunchy outside, fluffy inside. Wonderful with sambar.", tags:["Popular"] },
  { stall:"dosa", id:"DC-T3", name:"Pesarattu",       price:70,  veg:true,  spice:1, serves:"1", cat:"Tiffins", icon:"🥞", desc:"Green gram dosa with ginger chutney. Light and healthy." },
  { stall:"dosa", id:"DC-T4", name:"Set Dosa (3 pcs)", price:80, veg:true,  spice:0, serves:"1", cat:"Tiffins", icon:"🥞", desc:"Three fluffy sponge dosas with sagu and chutney." },
  { stall:"dosa", id:"DC-T5", name:"Onion Uttapam",   price:80,  veg:true,  spice:1, serves:"1", cat:"Tiffins", icon:"🥞", desc:"Thick, soft uttapam topped with onion and green chilli." },
  { stall:"dosa", id:"DC-D1", name:"Filter Coffee",   price:30,  veg:true,  spice:0, serves:"1", cat:"Drinks", icon:"☕", desc:"Strong South Indian filter coffee in a steel tumbler.", tags:["Popular"] }
];

// Stall names, dish lookup
const stallOf = id => CONFIG.stalls.find(s => s.id === id);
const dishOf  = id => MENU.find(d => d.id === id);
// Every dish shows an ICON in lists. The photos are used only in the hero ring.
MENU.forEach(d => { d.icon = d.icon || (d.stall === "dosa" ? "🥞" : "🍕"); });

// Ask the server (Google Sheet) for the live menu. If it is not connected yet, the sample above is used.
async function loadMenu() {
  try {
    if (!CONFIG.sheetUrl) return;
    const r = await fetch(CONFIG.sheetUrl + "?action=menu"); if (!r.ok) return;
    const rows = (await r.json()).rows || [];
    if (!rows.length) return;                        // empty Sheet tab: keep the sample menu
    const ids = new Set(rows.map(x => x.id));
    for (let i = MENU.length - 1; i >= 0; i--) if (!ids.has(MENU[i].id)) MENU.splice(i, 1);   // the Sheet is the boss: dishes deleted there disappear here
    const yes = v => !["no", "false", "0"].includes(String(v).toLowerCase());
    for (const row of rows) {                        // a row with a known id updates that dish; a new id becomes a new dish
      const f = { name: row.name, price: +row.price, desc: row.desc, cat: row.cat || undefined, veg: yes(row.veg), spice: +row.spice || 0, serves: String(row.serves || "1"), avail: String(row.avail).toLowerCase() !== "no" };
      const d = dishOf(row.id);
      if (d) Object.assign(d, f, { icon: row.icon || d.icon });
      else if (row.id && row.stall) MENU.push({ cat: "More", icon: row.icon || "🍽️", tags: [], pair: [], ...f, id: row.id, stall: row.stall });
    }
  } catch (e) { /* demo mode: keep the sample menu */ }
}
