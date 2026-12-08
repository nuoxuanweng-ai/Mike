// Demo companies for the dashboard, and the ONE setting that picks which one everyone sees.
//
//   DEFAULT_COMPANY = "loftie"      class demo only (real brand, illustrative numbers)
//   DEFAULT_COMPANY = "brightpath"  the fictional sample company: use this before any public pitch
//
// The Settings page can also switch it for one browser (saved in that browser only).
(function () {
  var DEFAULT_COMPANY = "loftie";
  var CHOICE_KEY = "landit.demoCompany.v1";

  // ---------------- Loftie (class demonstration only) ----------------
  // Real, checked facts: product names and retail prices (loftie.com product list, read Dec 7, 2026),
  // the clock's HS code and one shipment (importkey.com, a third-party aggregator of public US customs
  // records, not a government source), and the official HTS lines and Section 301 lists in content/.
  // Everything else (monthly units, unit costs, freight, landed costs, revenue) is ILLUSTRATIVE:
  // made up for the demo, not Loftie's actual data.
  var LOFTIE_NAME = "Loftie";
  var ILLUSTRATIVE = "Illustrative, not Loftie's actual data";
  var CREDIT = "Images © Loftie, used for class demonstration only.";
  var PRICES_CHECKED = "loftie.com, Dec 7, 2026";
  var DESCRIPTIONS_FROM = "loftie.com product list, read Dec 8, 2026 (shortened)";
  var IMPORTKEY = { label: "importkey.com: public US customs records for Loftie Inc. (third-party source, not official)", url: "https://importkey.com/i/loftie-inc" };

  var LOFTIE_SKUS = [
    { sku: "LF-CLOCK", product: "Loftie Clock", hts: "9105.11.40", origin: "China",
      supplier: "Victory Concept Electronics Ltd, Hong Kong (per public shipment records)",
      desc: "Keeps your phone out of the bedroom, so you can wind down, sleep deeper and wake up calm.",
      fob: 38, freight: 2.4, price: 199.99, base: 1500, growth: 0.014, lead: 70, image: "assets/loftie/clock.jpg",
      htsNote: "Public US customs records list the “Loftie Smart WiFi Clock” under HS 9105.11.40.40 (one May 2026 shipment: 1,350 Black, 504 Red Shell, 252 Sage, 252 Rose Steel, shipped from Yantian, China to Los Angeles). The official HTS lists this line at 8 digits, 9105.11.40, which carries the rate; the last two digits are a statistical suffix.",
      htsSource: IMPORTKEY },
    { sku: "LF-LAMP", product: "Loftie Lamp", hts: "9405.21.80.10", origin: "China", supplier: "Not in public records (illustrative)",
      desc: "A minimalist bedside lamp and sunrise wake-up light for warm evenings and brighter mornings.",
      fob: 62, freight: 4.6, price: 279.99, base: 520, growth: 0.02, lead: 75, image: "assets/loftie/lamp.png",
      htsTodo: "Code is our reading of the official HTS for an LED bedside lamp with a polycarbonate shell and steel shade (loftie.com). If the steel shade gives the lamp its essential character, 9405.21.60 (6%) may apply instead. TODO: verify." },
    { sku: "LF-NIGHT", product: "Night Lights (Amber)", hts: "9405.42.84.40", origin: "China",
      supplier: "Ningbo Zhaolong Optoelectronic Tech, China (per public shipment records)",
      desc: "Warm-glow night lights that won't disrupt your sleep. They turn on at dusk and off at dawn.",
      fob: 6.2, freight: 0.7, price: 39.99, base: 820, growth: 0.012, lead: 60, image: null,
      htsTodo: "Public shipment records show “NIGHT LIGHT” under 9405.42.90.00, which is not a line in the current HTS. 9405.42.84.40 (other LED luminaires) is the closest current line. TODO: verify.",
      htsSource: IMPORTKEY },
    { sku: "LF-MASK", product: "Loftie Sleep Mask", hts: "6307.90.98.91", origin: "China", supplier: "Not in public records (illustrative)",
      desc: "A synthetic-silk sleep mask that blocks out light and doesn't pill in the wash.",
      fob: 3.4, freight: 0.3, price: 25.99, base: 640, growth: 0.016, lead: 55, image: null,
      htsTodo: "Synthetic-silk sleep mask (loftie.com). 6307.90.98.91 (other made up textile articles) is a common reading; CBP rulings for eye masks vary. Country of origin is assumed. TODO: verify." }
  ];
  // A Clock + Lamp set; imported as a separate Clock and Lamp, so it has no import line of its own.
  var LOFTIE_BUNDLE = { product: "Sunrise Set (Clock + Lamp)", image: "assets/loftie/sunrise-set.png",
    note: "Sold as a set and imported as a separate Clock and Lamp, so its units are counted under those two. Not in loftie.com's product list on Dec 7, 2026, so its price isn't shown. TODO: verify." };

  // Holiday peaks in Nov–Dec (Jan..Dec), steady growth.
  var SEASON = [0.8, 0.85, 0.9, 0.85, 0.95, 0.9, 0.85, 0.9, 0.95, 1.05, 1.55, 1.9];

  function rng(seed) {
    return function () {
      seed |= 0; seed = seed + 0x6D2B79F5 | 0;
      var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function digits(s) { return String(s || "").replace(/\D/g, ""); }

  // Duty assumptions for codes whose official rate isn't one plain percentage.
  var LOFTIE_DUTY_ASSUMPTIONS = {
    "9105.11.40": { rate: 0.039, note: "The clock's official rate is 3.9% on the movement and case + 5.3% on the battery. For this illustration the whole value is treated as movement and case (3.9%)." }
  };

  // General rate (or the assumption above) + Section 301 when the code is fully on a list.
  function dutyParts(code, origin) {
    var H = window.MikeHTS, out = { general: 0, s301: 0, s301Name: null, s301Notice: null };
    var a = LOFTIE_DUTY_ASSUMPTIONS[code];
    var row = H && H.lookup(digits(code));
    if (a) out.general = a.rate;
    else if (row) {
      var r = H.generalRate(row);
      var m = r.verified && r.text.match(/^([\d.]+)%$/);
      out.general = m ? +m[1] / 100 : 0;
    }
    if (row && String(origin).toLowerCase() === "china" && H.section301) {
      var info = H.section301(row);
      (info ? info.lists : []).forEach(function (l) {
        var p = parseFloat(String(l.rate).replace(/[^\d.]/g, ""));
        if (l.scope === "all" && isFinite(p) && p / 100 > out.s301) { out.s301 = p / 100; out.s301Name = l.name; out.s301Notice = l.notice; out.s301Heading = l.heading; }
      });
    }
    return out;
  }

  function generateLoftie() {
    var rand = rng(20261207), rows = [];
    var START = { y: 2024, m: 6 }, MONTHS = 30;        // Jun 2024 through Nov 2026
    LOFTIE_SKUS.forEach(function (s) {
      var mean = SEASON.reduce(function (a, b) { return a + b; }, 0) / 12;
      var d = dutyParts(s.hts, s.origin);
      for (var i = 0; i < MONTHS; i++) {
        var y = START.y + Math.floor((START.m - 1 + i) / 12);
        var mo = (START.m - 1 + i) % 12;
        var noise = 1 + (rand() - 0.5) * 0.14;
        var units = Math.max(0, Math.round(s.base * Math.pow(1 + s.growth, i) * (SEASON[mo] / mean) * noise));
        var discount = mo === 10 ? 0.85 : mo === 11 ? 0.9 : 1 - rand() * 0.04;   // Black Friday and holiday promotions
        var fob = +(s.fob * (1 + 0.0015 * i)).toFixed(2);
        var landed = +(fob * (1 + d.general + d.s301) + s.freight).toFixed(2);
        rows.push({
          month: y + "-" + ("0" + (mo + 1)).slice(-2),
          sku: s.sku, product: s.product, hts: s.hts, origin: s.origin, supplier: s.supplier,
          units: units, revenue: +(units * s.price * discount).toFixed(2),
          fob: fob, landed: landed, leadTime: s.lead
        });
      }
    });
    return { source: "sample", company: "loftie", name: LOFTIE_NAME + " (class demo)", rows: rows, savedAt: new Date().toISOString() };
  }

  // Start dates checked in the notice itself (83 FR 47974, DATES: "September 24, 2018").
  // Other lists have no checked date here, so none is shown for them.
  var S301_START = { "9903.88.03": "2018-09-24" };

  // The real changes Mike tracks, as they touch Loftie's products. Built from the official data in content/.
  function loftieScenarios() {
    var list = [];
    // Section 301: one alert per list that fully covers one of the products (read from content/section301.json).
    var byList = {};
    LOFTIE_SKUS.forEach(function (s) {
      var d = dutyParts(s.hts, s.origin);
      if (!d.s301) return;
      var k = d.s301Heading + "|" + d.s301Name;
      (byList[k] = byList[k] || { d: d, skus: [] }).skus.push(s.sku);
    });
    Object.keys(byList).forEach(function (k) {
      var g = byList[k], pts = +(g.d.s301 * 100).toFixed(1);
      list.push({
        id: "t-s301-" + digits(k), kind: "tracked", type: "duty", inEffect: true,
        title: "Section 301 " + g.d.s301Name + " tariff on goods from China (+" + pts + "%)",
        short: "Section 301 " + g.d.s301Name + ", +" + pts + "%",
        skus: g.skus, points: pts, effective: null, startedOn: S301_START[g.d.s301Heading] || null,
        impactText: "Already in your landed cost",
        what: "An extra " + pts + "% duty on top of the general rate, for these codes when the goods are from China. It is in force now, so it's part of what you pay today, not a future rise.",
        link: g.d.s301Notice ? g.d.s301Notice.url : null, linkLabel: g.d.s301Notice ? g.d.s301Notice.label : null,
        sources: ["cbp-trade-remedies"],
        plan: {
          headline: "Section 301 adds " + pts + "% to the duty on these products. Ways to lower it:",
          steps: [
            { title: "Check for a product exclusion", text: "USTR has granted exclusions for some products on the lists. Open each code's page in Mike to see whether any exclusion is in force for it.", link: "#/hts/" },
            { title: "Confirm the classification", text: "Ask a licensed customs broker to confirm each code. A different correct code can mean a different list, or none (the clock's code isn't on a list). You can request a CBP binding ruling.", source: "19cfr177" },
            { title: "Look at other countries of origin", text: "Section 301 applies to goods of Chinese origin. Origin is where a product is made or substantially transformed, not where it's packed. Public shipment records list Laem Chabang, Thailand once among Loftie's ports (importkey.com, third-party), so a non-China supplier may be worth pricing.", source: "19cfr134-11" }
          ]
        }
      });
    });
    list.push({
      id: "t-cpsc-efiling", kind: "tracked", type: "paperwork", effective: "2026-07-08",
      title: "CPSC eFiling: certificate data filed with each entry",
      short: "CPSC eFiling", skus: ["LF-MASK"], maybe: true, points: 0,
      impactText: "Paperwork, no added duty",
      what: "Since Jul 8, 2026, products that need a CPSC certificate must have its data eFiled with CBP at entry. It only applies to products covered by a CPSC rule that requires a certificate.",
      todo: "Which Loftie products need a CPSC certificate isn't confirmed. The sleep mask may fall under the textile flammability rule; products with button or coin batteries fall under another. TODO: verify with a broker or the CPSC.",
      sources: ["fr-2024-30826", "16cfr1110-13", "cpsc-efiling"],
      plan: {
        headline: "Find out which products need a certificate, then make sure its data reaches your broker.",
        steps: [
          { title: "List which products need a CPSC certificate", text: "Check each product against CPSC's rules, or ask a broker. TODO: verify for the sleep mask and for any product with a button or coin battery.", source: "cpsc-efiling" },
          { title: "Give your broker the certificate data", text: "For each product that needs one, the certificate data is eFiled with the entry.", source: "16cfr1110-13" }
        ]
      }
    });
    list.push({
      id: "t-cbp-ior", kind: "tracked", type: "paperwork", effective: "2027-01-05",
      title: "CBP: declare U.S. importer of record status on every entry",
      short: "CBP importer-of-record rule", all: true, points: 0,
      impactText: "Small paperwork change, no added cost",
      what: "From Jan 5, 2027, every entry and entry summary must declare Yes or No: does the importer qualify as a U.S. importer of record. The rule's heavier requirements are for foreign importers of record; for a U.S. company like Loftie it's a declaration on each entry.",
      sources: ["fr-2026-22735"],
      plan: {
        headline: "A small paperwork change from Jan 5, 2027. No added duty or fee.",
        steps: [
          { title: "Confirm Loftie qualifies as a U.S. importer of record", text: "Check the criteria in the new 19 CFR 110.2 with your broker.", source: "fr-2026-22735" },
          { title: "Make sure the declaration is on every entry", text: "From Jan 5, 2027 your broker answers Yes or No on CBP Forms 3461 and 7501 (or their electronic versions) for each entry.", source: "fr-2026-22735" }
        ]
      }
    });
    return list;
  }

  var COMPANIES = {
    loftie: {
      id: "loftie", label: "Loftie (class demo)", realBrand: true,
      tag: ILLUSTRATIVE, credit: CREDIT, pricesChecked: PRICES_CHECKED, descriptionsFrom: DESCRIPTIONS_FROM,
      generate: generateLoftie, scenarios: loftieScenarios, featured: "LF-LAMP",
      skus: LOFTIE_SKUS, bundle: LOFTIE_BUNDLE, dutyAssumptions: LOFTIE_DUTY_ASSUMPTIONS,
      blurb: "NYC-based sleep-wellness brand selling smart bedside products."
    },
    brightpath: {
      id: "brightpath", label: "Brightpath Goods Co. (fictional)",
      tag: "Sample / illustrative data",
      generate: function () { return window.MikeSampleCompany.generate(); },
      scenarios: null,     // uses the sample notices from the illustrative product pages
      featured: "BP-EAR-02"
    }
  };

  function currentId() {
    var id = null;
    try { id = localStorage.getItem(CHOICE_KEY); } catch (e) { /* ignore */ }
    return COMPANIES[id] ? id : DEFAULT_COMPANY;
  }
  function current() { return COMPANIES[currentId()]; }
  function choose(id) {
    try {
      if (id === DEFAULT_COMPANY || !COMPANIES[id]) localStorage.removeItem(CHOICE_KEY);
      else localStorage.setItem(CHOICE_KEY, id);
    } catch (e) { /* ignore */ }
    showCredit();
  }

  // Footer image credit, only while Loftie is the demo company.
  function showCredit() {
    var c = document.getElementById("image-credit");
    if (!c) return;
    var co = current();
    c.textContent = co.credit || "";
    c.hidden = !co.credit;
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", showCredit); else showCredit();

  window.MikeDemo = {
    companies: COMPANIES, current: current, currentId: currentId, choose: choose,
    defaultId: DEFAULT_COMPANY, dutyParts: dutyParts
  };
})();
