// More sample products, across 4 categories.
// Product types and HTS headings were checked against real CBP rulings (rulings.cbp.gov).
// Brands, rates, dates, costs and sales are made up for the demo.
(function () {
  var S = window.SOURCES;
  function add(id, src) { S[id] = src; }

  add("fdaReg", { name: "Registration of food facilities", by: "FDA", url: "https://www.fda.gov/food/guidance-regulation-food-and-dietary-supplements/registration-food-facilities-and-other-submissions", what: "Factories that make food for the US must register with FDA." });
  add("priorNotice", { name: "21 CFR Part 1, Subpart I: Prior notice of imported food", by: "eCFR", url: "https://www.ecfr.gov/current/title-21/chapter-I/subchapter-A/part-1/subpart-I", what: "FDA must be told before each food shipment arrives." });
  add("fsvp", { name: "Foreign Supplier Verification Programs (FSVP)", by: "FDA", url: "https://www.fda.gov/food/food-safety-modernization-act-fsma/fsma-final-rule-foreign-supplier-verification-programs-fsvp-importers-food-humans-and-animals", what: "Importers must check that overseas suppliers make food safely." });
  add("label101", { name: "21 CFR Part 101: Food labeling", by: "eCFR", url: "https://www.ecfr.gov/current/title-21/chapter-I/subchapter-B/part-101", what: "Rules for food and supplement labels, including Supplement Facts." });
  add("gmp111", { name: "21 CFR Part 111: Supplement manufacturing", by: "eCFR", url: "https://www.ecfr.gov/current/title-21/chapter-I/subchapter-B/part-111", what: "Quality rules for making, packing and labeling supplements." });
  add("fdaSupp", { name: "Dietary supplements", by: "FDA", url: "https://www.fda.gov/food/dietary-supplements", what: "FDA's main page for supplement makers and sellers." });
  add("fdaImport", { name: "FDA import program", by: "FDA", url: "https://www.fda.gov/industry/import-program-food-and-drug-administration-fda", what: "How FDA reviews food, drug and other imports at the border." });
  add("drugReg", { name: "21 CFR Part 207: Drug registration and listing", by: "eCFR", url: "https://www.ecfr.gov/current/title-21/chapter-I/subchapter-C/part-207", what: "Drug makers must register with FDA and list each product." });
  add("drugFacts", { name: "21 CFR 201.66: Drug Facts label", by: "eCFR", url: "https://www.ecfr.gov/current/title-21/chapter-I/subchapter-C/part-201/subpart-C/section-201.66", what: "The required label layout for over-the-counter medicines." });
  add("cgmp211", { name: "21 CFR Part 211: Drug manufacturing quality", by: "eCFR", url: "https://www.ecfr.gov/current/title-21/chapter-I/subchapter-C/part-211", what: "Good manufacturing practice rules for finished medicines." });
  add("fdaOtc", { name: "Over-the-counter medicines", by: "FDA", url: "https://www.fda.gov/drugs/how-drugs-are-developed-and-approved/over-counter-otc-nonprescription-drugs", what: "How FDA regulates medicines sold without a prescription." });
  add("li173", { name: "49 CFR 173.185: Shipping lithium batteries", by: "eCFR", url: "https://www.ecfr.gov/current/title-49/subtitle-B/chapter-I/subchapter-C/part-173/subpart-E/section-173.185", what: "Hazmat rules for shipping lithium batteries, including testing." });
  add("toy1250", { name: "16 CFR Part 1250: Toy safety", by: "eCFR", url: "https://www.ecfr.gov/current/title-16/chapter-II/subchapter-B/part-1250", what: "Makes the ASTM F963 toy safety standard mandatory." });
  add("cpc1110", { name: "16 CFR Part 1110: Product certificates", by: "eCFR", url: "https://www.ecfr.gov/current/title-16/chapter-II/subchapter-B/part-1110", what: "Certificates importers must issue for regulated products." });
  add("lead1303", { name: "16 CFR Part 1303: Lead in paint", by: "eCFR", url: "https://www.ecfr.gov/current/title-16/chapter-II/subchapter-B/part-1303", what: "Bans lead paint on toys and children's products." });

  function earlyPlan(cash, rise, months, extra) {
    return {
      name: "Order early, before the new rate starts",
      what: "Bring in " + months + " of stock while the current rate applies.",
      cost: cash + " more cash up front",
      kind: "early",
      links: ["entryTime", "fedReg"].concat(extra || []),
      why: {
        reason: "Duty uses the rate on the day goods enter the US. Stock that lands before the new rate starts pays the current rate.",
        math: "Paying for " + months + " of stock sooner costs about " + cash + " in cash now. Those units skip the " + rise + " point rise.",
        goodIf: "Sales are steady and you have cash and space to hold extra stock.",
        watchOut: "Storage costs, cash tied up, and stock that ages or goes unsold."
      }
    };
  }
  function dollars(n) { return "$" + (n % 1 ? n.toFixed(2) : String(n)); }
  function pricePlan(unit, rise, drop, goodIf, watchOut, links) {
    return {
      name: "Raise your retail price",
      what: "Pass part of the rise to customers.",
      cost: dollars(rise) + " more per " + unit + ", about " + drop + "% fewer sales",
      kind: "price", priceRise: rise,
      links: links || ["fedReg", "dutyRates"],
      why: {
        reason: "You share the cost with buyers instead of taking all of it from your margin.",
        math: dollars(rise) + " covers most of the extra duty per " + unit + ". The " + drop + "% drop in sales is a sample guess at how buyers react.",
        goodIf: goodIf,
        watchOut: watchOut
      }
    };
  }

  var more = [
    // ---------------- Consumer electronics ----------------
    {
      id: "earbuds", category: "Consumer electronics",
      searchTerm: "wireless earbuds",
      name: "Wireless earbuds", brand: "Pulsewave", brandNote: " (sample brand)",
      keywords: ["earbuds", "earphones", "headphones", "bluetooth", "wireless", "audio", "tws", "electronics"],
      hts: "8518.30", madeIn: "China",
      blurb: "Bluetooth earbuds with a charging case.",
      economics: { price: 79, unitCost: 14, sensitivity: 1.3, baseUnits: 2200 },
      compliance: [
        { title: "Radio rules (FCC)", text: "Bluetooth is a radio, so the earbuds need FCC equipment authorization before sale.", source: "fcc15" },
        { title: "Lithium battery shipping", text: "The case battery must pass UN 38.3 tests and ship under hazmat rules.", source: "li173" },
        { title: "Extra China tariffs", text: "Goods from China may carry Section 301 tariffs on top of the base rate.", source: "ustr301" }
      ],
      sources: ["fcc15", "li173", "ustr301", "origin"],
      notice: { title: "Proposed tariff rise on earphones from China", rateFrom: "7.5%", rateTo: "25%", fromPct: 7.5, toPct: 25,
        published: "Nov 24, 2026", commentsDue: "Jan 8, 2027", startsOn: "Mar 1, 2027",
        summary: "A proposed rule would raise the extra duty on earphones and headphones from China." },
      plan: [
        earlyPlan("$31,000", 17.5, "2 months", ["ustr301"]),
        { name: "Assemble in a second country", what: "Ask your supplier about final assembly outside China.",
          cost: "$8,000 to qualify a factory, then $0.90 more per unit",
          links: ["origin", "rulings", "binding"],
          why: { reason: "The extra tariff applies by country of origin. Earbuds made elsewhere would not face it.",
            math: "$8,000 covers samples, tests and a factory audit. After that, each unit costs $0.90 more but avoids 17.5% of its value in extra duty.",
            goodIf: "Your supplier already has a plant in Vietnam, Thailand or Malaysia.",
            watchOut: "Origin is where the product is mainly made. CBP has issued many origin rulings on earbuds, so check one before you move." } },
        pricePlan("pair", 5, 8, "Your brand or features stand out, so buyers will not switch over $5.", "Earbuds are easy to compare online, so cheaper rivals may win sales.", ["fedReg", "ustr301"])
      ]
    },
    {
      id: "powerbank", category: "Consumer electronics",
      searchTerm: "power banks",
      name: "Portable power bank", brand: "Voltera", brandNote: " (sample brand)",
      keywords: ["power", "bank", "powerbank", "charger", "battery", "portable", "lithium", "usb", "electronics", "mah"],
      hts: "8507.60", madeIn: "China",
      blurb: "A 10,000 mAh lithium-ion battery pack for charging phones.",
      economics: { price: 39, unitCost: 9, sensitivity: 1.4, baseUnits: 3000 },
      compliance: [
        { title: "Lithium battery shipping", text: "Each design must pass UN 38.3 tests. Shipments follow hazmat packing and label rules.", source: "li173" },
        { title: "Where it counts as made", text: "Origin can depend on where the cells and pack are made. CBP has many rulings on power banks.", source: "rulings" },
        { title: "Extra China tariffs", text: "Lithium-ion batteries from China may carry Section 301 tariffs.", source: "ustr301" }
      ],
      sources: ["li173", "ustr301", "origin", "rulings"],
      notice: { title: "Proposed tariff rise on lithium-ion batteries from China", rateFrom: "7.5%", rateTo: "25%", fromPct: 7.5, toPct: 25,
        published: "Dec 1, 2026", commentsDue: "Jan 15, 2027", startsOn: "Mar 15, 2027",
        summary: "A proposed rule would raise the extra duty on lithium-ion battery packs from China." },
      plan: [
        earlyPlan("$27,000", 17.5, "3 months", ["ustr301"]),
        { name: "Build packs outside China", what: "Ask about a pack assembly line in another country.",
          cost: "$5,000 to requalify, then $0.70 more per unit",
          links: ["origin", "rulings", "binding", "li173"],
          why: { reason: "The extra tariff applies by country of origin. Packs that count as made elsewhere would not face it.",
            math: "$5,000 covers new UN 38.3 tests and samples. After that, each unit costs $0.70 more but avoids 17.5% of its value in extra duty.",
            goodIf: "You sell high volumes, so savings per unit add up fast.",
            watchOut: "Simple assembly of Chinese cells may not change origin. Ask CBP for a binding ruling first." } },
        pricePlan("pack", 3, 11, "Buyers trust your brand on safety, which matters for batteries.", "Power banks are price sensitive, so the drop could be bigger.", ["fedReg", "ustr301"])
      ]
    },
    {
      id: "smartwatch", category: "Consumer electronics",
      searchTerm: "smartwatches",
      name: "Fitness smartwatch", brand: "Tempo Fit", brandNote: " (sample brand)",
      keywords: ["smartwatch", "smart", "watch", "fitness", "tracker", "wearable", "bluetooth", "electronics"],
      hts: "8517.62", madeIn: "China",
      blurb: "A wrist-worn fitness tracker that syncs with your phone.",
      economics: { price: 129, unitCost: 38, sensitivity: 1.1, baseUnits: 900 },
      compliance: [
        { title: "Radio rules (FCC)", text: "Bluetooth and Wi-Fi need FCC equipment authorization before sale.", source: "fcc15" },
        { title: "Lithium battery shipping", text: "The built-in battery must meet UN 38.3 tests and hazmat shipping rules.", source: "li173" },
        { title: "Extra China tariffs", text: "Goods from China may carry Section 301 tariffs.", source: "ustr301" }
      ],
      sources: ["fcc15", "li173", "ustr301", "origin"],
      notice: { title: "Proposed tariff rise on smartwatches from China", rateFrom: "7.5%", rateTo: "20%", fromPct: 7.5, toPct: 20,
        published: "Nov 18, 2026", commentsDue: "Dec 30, 2026", startsOn: "Feb 20, 2027",
        summary: "A proposed rule would raise the extra duty on smartwatches and wearables from China." },
      plan: [
        earlyPlan("$24,000", 12.5, "2 months", ["ustr301"]),
        { name: "Move final assembly to Vietnam", what: "Ask your maker about its Vietnam line for some models.",
          cost: "$12,000 to set up, then $2.50 more per unit",
          links: ["origin", "rulings", "binding"],
          why: { reason: "The extra tariff applies by country of origin. Watches made in Vietnam would not face the China rate.",
            math: "$12,000 covers tooling and FCC retesting. After that, each unit costs $2.50 more but avoids 12.5% of $38, about $4.75.",
            goodIf: "You plan to sell this model for at least a year.",
            watchOut: "Origin is where the product is mainly made. Moving only final assembly may not be enough." } },
        pricePlan("watch", 9, 8, "Your watch has features rivals at the same price lack.", "Big brands may hold prices and win sales.", ["fedReg", "ustr301"])
      ]
    },

    // ---------------- Food ----------------
    {
      id: "greentea", category: "Food",
      searchTerm: "green tea",
      name: "Loose-leaf green tea", brand: "Mistpeak Tea", brandNote: " (sample brand)",
      keywords: ["tea", "green", "matcha", "sencha", "leaf", "loose", "drink", "beverage", "food"],
      hts: "0902.10", madeIn: "Japan",
      blurb: "Sencha green tea in 100 g retail pouches.",
      economics: { price: 18, unitCost: 4.5, sensitivity: 0.7, baseUnits: 2500 },
      compliance: [
        { title: "Factory registered with FDA", text: "The overseas factory that makes or packs the tea must be registered with FDA.", source: "fdaReg" },
        { title: "Prior notice for each shipment", text: "FDA must get notice before every food shipment arrives in the US.", source: "priorNotice" },
        { title: "Supplier checks (FSVP)", text: "As the importer, you must verify your supplier makes food safely.", source: "fsvp" },
        { title: "Food label", text: "English label with name, net weight, ingredients and who it is made for.", source: "label101" }
      ],
      sources: ["fdaReg", "priorNotice", "fsvp", "label101", "fdaImport"],
      notice: { title: "Proposed duty on tea from Japan", rateFrom: "0%", rateTo: "10%", fromPct: 0, toPct: 10,
        published: "Dec 2, 2026", commentsDue: "Jan 18, 2027", startsOn: "Apr 1, 2027",
        summary: "A proposed rule would add a 10% duty on green tea from Japan." },
      plan: [
        earlyPlan("$11,000", 10, "4 months"),
        { name: "Import in bulk and pack in the US", what: "Bring tea in large sacks and pack pouches here.",
          cost: "$15,000 for packing equipment, then $0.40 per pouch",
          links: ["hts", "rulings", "label101", "fdaReg"],
          why: { reason: "Tea in small retail packs and tea in bulk have separate HTS lines, which can carry different rates.",
            math: "$15,000 buys a pouch filler. Packing costs $0.40 a pouch, against duty on the higher-value retail packs.",
            goodIf: "You sell enough pouches to keep a packing line busy.",
            watchOut: "If you pack here, you must register your own facility with FDA and own the label." } },
        pricePlan("pouch", 1, 4, "Your buyers are loyal and care about origin and quality.", "Some buyers may trade down to cheaper teas.")
      ]
    },
    {
      id: "oliveoil", category: "Food",
      searchTerm: "olive oil",
      name: "Extra virgin olive oil", brand: "Casa Oliva", brandNote: " (sample brand)",
      keywords: ["olive", "oil", "evoo", "extra", "virgin", "cooking", "italian", "food"],
      hts: "1509.20", madeIn: "Italy",
      blurb: "Cold-pressed extra virgin olive oil in 500 ml glass bottles.",
      economics: { price: 16, unitCost: 6, sensitivity: 0.9, baseUnits: 3200 },
      compliance: [
        { title: "Factory registered with FDA", text: "The mill or bottler must be registered with FDA.", source: "fdaReg" },
        { title: "Prior notice for each shipment", text: "FDA must get notice before every shipment arrives.", source: "priorNotice" },
        { title: "Supplier checks (FSVP)", text: "You must verify your supplier makes the oil safely.", source: "fsvp" },
        { title: "Food label", text: "English label with name, net quantity, nutrition facts and origin.", source: "label101" }
      ],
      sources: ["fdaReg", "priorNotice", "fsvp", "label101", "origin"],
      notice: { title: "Proposed tariff on olive oil from the EU", rateFrom: "0%", rateTo: "15%", fromPct: 0, toPct: 15,
        published: "Nov 26, 2026", commentsDue: "Jan 11, 2027", startsOn: "Mar 10, 2027",
        summary: "A proposed rule would add a 15% duty on bottled olive oil from EU countries." },
      plan: [
        earlyPlan("$19,000", 15, "3 months"),
        { name: "Add a supplier outside the EU", what: "Add oil from Tunisia or Turkey for part of your range.",
          cost: "$3,000 for samples and lab tests, then $0.30 more per bottle",
          links: ["origin", "fsvp", "rulings"],
          why: { reason: "The proposed tariff covers EU oil. Oil from other countries would keep the current rate.",
            math: "$3,000 covers samples and lab tests. After that, each bottle costs $0.30 more but avoids 15% of $6, about $0.90.",
            goodIf: "Your buyers care more about quality than about the country on the label.",
            watchOut: "A new supplier needs its own FSVP checks, and your label must show the new origin." } },
        pricePlan("bottle", 1.5, 8, "Your oil is sold as premium, where buyers expect higher prices.", "Shoppers compare olive oil prices closely on the shelf.")
      ]
    },

    // ---------------- Drugs and supplements ----------------
    {
      id: "ibuprofen", category: "Drugs and supplements",
      searchTerm: "ibuprofen",
      name: "Ibuprofen tablets 200 mg", brand: "Clearday", brandNote: " (sample brand)",
      keywords: ["ibuprofen", "pain", "reliever", "tablets", "otc", "medicine", "drug", "nsaid", "pharmacy"],
      hts: "3004.90", madeIn: "India",
      blurb: "Over-the-counter pain reliever, bottles of 100 tablets.",
      economics: { price: 9, unitCost: 1.8, sensitivity: 0.5, baseUnits: 9000 },
      compliance: [
        { title: "Registered maker and listed product", text: "The factory must be registered with FDA and the product listed before import.", source: "drugReg" },
        { title: "Drug Facts label", text: "The bottle must carry the standard Drug Facts panel.", source: "drugFacts" },
        { title: "Manufacturing quality (cGMP)", text: "The factory must follow FDA's good manufacturing practice rules.", source: "cgmp211" },
        { title: "Over-the-counter rules", text: "The product must meet FDA's rules for medicines sold without a prescription.", source: "fdaOtc" }
      ],
      sources: ["drugReg", "drugFacts", "cgmp211", "fdaOtc", "fdaImport"],
      notice: { title: "Proposed tariff on finished medicines from India", rateFrom: "0%", rateTo: "10%", fromPct: 0, toPct: 10,
        published: "Dec 3, 2026", commentsDue: "Jan 20, 2027", startsOn: "Apr 1, 2027",
        summary: "A proposed rule would add a 10% duty on finished, packaged medicines from India." },
      plan: [
        earlyPlan("$16,000", 10, "3 months"),
        { name: "Qualify a second registered maker", what: "Add a maker in another country for part of your supply.",
          cost: "$25,000 for testing and filings, then $0.10 more per bottle",
          links: ["drugReg", "cgmp211", "rulings"],
          why: { reason: "The proposed tariff covers medicines from India. A maker elsewhere would keep the current rate.",
            math: "$25,000 covers stability tests, audits and FDA listing. After that, each bottle costs $0.10 more but avoids 10% of $1.80, about $0.18.",
            goodIf: "You sell high volumes and want a backup supplier anyway.",
            watchOut: "Origin of tablets can depend on where they are made from the active ingredient. CBP has rulings on ibuprofen tablets." } },
        pricePlan("bottle", 0.5, 3, "Shoppers buy by habit and trust, not just price.", "Store brands may undercut you.")
      ]
    },
    {
      id: "vitamind", category: "Drugs and supplements",
      searchTerm: "dietary supplements",
      name: "Vitamin D gummies", brand: "Sunnybear", brandNote: " (sample brand)",
      keywords: ["vitamin", "vitamins", "gummies", "gummy", "supplement", "supplements", "d3", "health", "wellness"],
      hts: "2106.90", madeIn: "Canada",
      blurb: "Vitamin D3 gummies, bottles of 90.",
      economics: { price: 15, unitCost: 3.5, sensitivity: 0.8, baseUnits: 4000 },
      compliance: [
        { title: "Supplement manufacturing (cGMP)", text: "The maker must follow FDA's quality rules for supplements.", source: "gmp111" },
        { title: "Supplement Facts label", text: "The label needs a Supplement Facts panel and the right claims wording.", source: "label101" },
        { title: "Prior notice for each shipment", text: "Supplements count as food, so FDA must get notice before each shipment.", source: "priorNotice" },
        { title: "Factory registered with FDA", text: "The factory must be registered as a food facility.", source: "fdaReg" }
      ],
      sources: ["gmp111", "label101", "priorNotice", "fdaReg", "fdaSupp"],
      notice: { title: "Proposed duty on food preparations from Canada", rateFrom: "0%", rateTo: "10%", fromPct: 0, toPct: 10,
        published: "Nov 30, 2026", commentsDue: "Jan 14, 2027", startsOn: "Mar 20, 2027",
        summary: "A proposed rule would add a 10% duty on some food preparations from Canada, including supplements." },
      plan: [
        earlyPlan("$14,000", 10, "3 months"),
        { name: "Switch to a US contract maker", what: "Have a US maker produce part of your supply.",
          cost: "$20,000 to switch, then $0.60 more per bottle",
          links: ["gmp111", "fdaSupp", "label101"],
          why: { reason: "Goods made in the US pay no import duty at all.",
            math: "$20,000 covers formula transfer and first-batch tests. After that, each bottle costs $0.60 more but avoids 10% of $3.50, about $0.35, and shortens shipping.",
            goodIf: "You also want faster restocks and less border risk.",
            watchOut: "The math only works if duty rises further or shipping costs drop. Check the US maker follows 21 CFR 111." } },
        pricePlan("bottle", 1, 5, "Buyers subscribe or reorder, so small price changes matter less.", "Supplement shoppers often compare prices online.")
      ]
    },

    // ---------------- Consumer products ----------------
    {
      id: "toyblocks", category: "Consumer products",
      searchTerm: "toys",
      name: "Wooden toy block set", brand: "Little Maple", brandNote: " (sample brand)",
      keywords: ["toy", "toys", "blocks", "wooden", "kids", "children", "baby", "building", "game"],
      hts: "9503.00", madeIn: "Vietnam",
      blurb: "A 40-piece painted wooden block set for ages 2 and up.",
      economics: { price: 34, unitCost: 8, sensitivity: 0.9, baseUnits: 1200 },
      compliance: [
        { title: "Toy safety standard", text: "Toys must meet ASTM F963, made mandatory by CPSC.", source: "toy1250" },
        { title: "Children's product certificate", text: "You must issue a certificate based on tests by a CPSC-accepted lab.", source: "cpc1110" },
        { title: "No lead paint", text: "Paint on children's toys must meet strict lead limits.", source: "lead1303" },
        { title: "Country of origin label", text: "The set or its box must show where it was made.", source: "origin" }
      ],
      sources: ["toy1250", "cpc1110", "lead1303", "origin"],
      notice: { title: "Proposed tariff on toys from Vietnam", rateFrom: "0%", rateTo: "10%", fromPct: 0, toPct: 10,
        published: "Nov 21, 2026", commentsDue: "Jan 5, 2027", startsOn: "Mar 1, 2027",
        summary: "A proposed rule would add a 10% duty on toys from Vietnam." },
      plan: [
        earlyPlan("$12,000", 10, "3 months"),
        { name: "Split production with a second country", what: "Make part of your sets in another country.",
          cost: "$6,000 for samples and lab tests, then $0.80 more per set",
          links: ["origin", "cpc1110", "toy1250"],
          why: { reason: "The proposed tariff covers toys from the EU. Sets made outside the EU would keep the current rate.",
            math: "$6,000 covers samples and new third-party lab tests. After that, each set costs $0.80 more but avoids 10% of $8, about $0.80.",
            goodIf: "You expect the rate to stay, or rise further.",
            watchOut: "A new factory needs its own lab tests and certificate before you sell." } },
        pricePlan("set", 3, 8, "Parents buy for safety and quality, and you sell as gifts.", "Toy prices are compared closely before holidays.")
      ]
    },
    {
      id: "bottle", category: "Consumer products",
      searchTerm: "vacuum bottles",
      name: "Insulated steel water bottle", brand: "Trailtide", brandNote: " (sample brand)",
      keywords: ["bottle", "water", "flask", "thermos", "vacuum", "insulated", "stainless", "steel", "tumbler", "drinkware"],
      hts: "9617.00", madeIn: "China",
      blurb: "A 750 ml vacuum-insulated stainless steel bottle.",
      economics: { price: 32, unitCost: 6.5, sensitivity: 1.0, baseUnits: 2600 },
      compliance: [
        { title: "Safe for food and drink (FDA)", text: "Parts that touch drinks must be safe for food contact.", source: "fdaPack" },
        { title: "California warning (Prop 65)", text: "Selling in California may need a warning if coatings contain listed chemicals.", source: "prop65" },
        { title: "Country of origin label", text: "Each bottle must show where it was made.", source: "origin" },
        { title: "Extra China tariffs", text: "Goods from China may carry Section 301 tariffs.", source: "ustr301" }
      ],
      sources: ["fdaPack", "prop65", "origin", "ustr301"],
      notice: { title: "Proposed tariff rise on vacuum bottles from China", rateFrom: "25%", rateTo: "40%", fromPct: 25, toPct: 40,
        published: "Nov 19, 2026", commentsDue: "Jan 4, 2027", startsOn: "Feb 25, 2027",
        summary: "A proposed rule would raise the extra duty on vacuum flasks and bottles from China." },
      plan: [
        earlyPlan("$21,000", 15, "3 months", ["ustr301"]),
        { name: "Move part of production to Vietnam", what: "Ask your supplier about its Vietnam factory.",
          cost: "$5,000 for samples and tests, then $0.75 more per bottle",
          links: ["origin", "rulings", "binding"],
          why: { reason: "The extra tariff applies by country of origin. Bottles made in Vietnam would not face the China rate.",
            math: "$5,000 covers samples and food-contact tests. After that, each bottle costs $0.75 more but avoids 15% of $6.50, about $0.98.",
            goodIf: "Your supplier already makes bottles in Vietnam.",
            watchOut: "Origin is where the bottle is mainly made, not just finished or packed." } },
        pricePlan("bottle", 2.5, 8, "Your design or colours set you apart.", "Many similar bottles sell online at lower prices.", ["fedReg", "ustr301"])
      ]
    }
  ];

  var list = window.SAMPLE_DATA.products;
  var cats = { clock: "Consumer electronics", mug: "Consumer products", tshirt: "Consumer products" };
  list.forEach(function (p) { if (!p.category) p.category = cats[p.id] || "Consumer products"; });
  more.forEach(function (p) { list.push(p); });

  window.CATEGORIES = [
    { name: "Consumer electronics", blurb: "Earbuds, power banks, watches, clocks" },
    { name: "Food", blurb: "Tea, olive oil" },
    { name: "Drugs and supplements", blurb: "Pain reliever ingredients, vitamins" },
    { name: "Consumer products", blurb: "Toys, bottles, mugs, clothing" }
  ];
})();
