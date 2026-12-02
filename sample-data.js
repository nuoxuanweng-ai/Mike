// Sample data only. Every product, code, rate, date and cost here is made up for the demo.
// The links in SOURCES are real official pages.
window.SOURCES = {
  hts: { name: "Harmonized Tariff Schedule search", by: "USITC", url: "https://hts.usitc.gov/", what: "Look up an HTS code and its base duty rate." },
  dutyRates: { name: "Determining duty rates", by: "CBP", url: "https://www.cbp.gov/trade/programs-administration/determining-duty-rates", what: "How the duty on an import is worked out." },
  rulings: { name: "CBP rulings search (CROSS)", by: "CBP", url: "https://rulings.cbp.gov/", what: "Past decisions on how similar products were classified." },
  fedReg: { name: "Federal Register", by: "National Archives", url: "https://www.federalregister.gov/", what: "Where proposed and final tariff rules are published." },
  ustr301: { name: "Section 301 investigations", by: "USTR", url: "https://ustr.gov/issue-areas/enforcement/section-301-investigations", what: "Extra tariffs on goods from certain countries, including China." },
  regs: { name: "Regulations.gov", by: "US government", url: "https://www.regulations.gov/", what: "Read proposed rules and send a comment before the deadline." },
  cfr19: { name: "19 CFR: Customs duties", by: "eCFR", url: "https://www.ecfr.gov/current/title-19", what: "The customs regulations in full." },
  origin: { name: "19 CFR Part 134: Country of origin marking", by: "eCFR", url: "https://www.ecfr.gov/current/title-19/chapter-I/part-134", what: "Rules for showing where an import was made." },
  importBasics: { name: "Basic import and export", by: "CBP", url: "https://www.cbp.gov/trade/basic-import-export", what: "A starting guide for importers." },
  fcc15: { name: "47 CFR Part 15: Radio frequency devices", by: "eCFR", url: "https://www.ecfr.gov/current/title-47/chapter-I/subchapter-A/part-15", what: "FCC rules for electronics that use Wi-Fi, Bluetooth or radio." },
  fdaWare: { name: "Lead in food and foodwares", by: "FDA", url: "https://www.fda.gov/food/environmental-contaminants-food/lead-food-and-foodwares", what: "Lead limits for ceramic dishes and mugs." },
  fdaPack: { name: "Food ingredients and packaging", by: "FDA", url: "https://www.fda.gov/food/food-ingredients-packaging", what: "Rules for things that touch food." },
  prop65: { name: "Proposition 65 warnings", by: "State of California", url: "https://www.p65warnings.ca.gov/", what: "Warning labels for products sold in California." },
  ftc303: { name: "16 CFR Part 303: Textile labeling", by: "eCFR", url: "https://www.ecfr.gov/current/title-16/chapter-I/subchapter-C/part-303", what: "Fiber content and origin labels on clothing." },
  ftc423: { name: "16 CFR Part 423: Care labeling", by: "eCFR", url: "https://www.ecfr.gov/current/title-16/chapter-I/subchapter-C/part-423", what: "Washing and care instructions on clothing." },
  entryTime: { name: "19 CFR 141.69: Time of entry", by: "eCFR", url: "https://www.ecfr.gov/current/title-19/chapter-I/part-141/subpart-D/section-141.69", what: "When goods count as entered, which sets the rate they pay." },
  textileOrigin: { name: "19 CFR 102.21: Origin of textiles and clothing", by: "eCFR", url: "https://www.ecfr.gov/current/title-19/chapter-I/part-102/section-102.21", what: "How the country of origin is decided for clothing." },
  binding: { name: "19 CFR Part 177: Binding rulings", by: "eCFR", url: "https://www.ecfr.gov/current/title-19/chapter-I/part-177", what: "How to ask CBP for an official ruling on your code or origin." },
  penalties: { name: "19 CFR Part 162, Subpart G: Penalties", by: "eCFR", url: "https://www.ecfr.gov/current/title-19/chapter-I/part-162/subpart-G", what: "Penalties for false or careless import entries." },
  tradeRemedies: { name: "Trade remedies", by: "CBP", url: "https://www.cbp.gov/trade/programs-administration/trade-remedies", what: "How extra duties like Section 301 are collected." },
  cpsc1610: { name: "16 CFR Part 1610: Flammability of clothing", by: "eCFR", url: "https://www.ecfr.gov/current/title-16/chapter-II/subchapter-D/part-1610", what: "Burn test rules for clothing textiles." }
};

window.GENERAL_SOURCES = ["hts", "rulings", "fedReg", "regs", "cfr19", "importBasics"];

window.SAMPLE_DATA = {
  products: [
    {
      id: "clock",
      searchTerm: "alarm clocks",
      name: "Smart alarm clock",
      brand: "Loftie",
      brandNote: " (sample, not affiliated with Loftie)",
      keywords: ["alarm", "clock", "bedside", "sunrise", "sleep", "electronics", "speaker"],
      hts: "9105.11",
      realLink: "https://loftie.com/products/loftie",
      realLinkText: "See the real product on loftie.com",
      image: "https://loftie.com/cdn/shop/files/Midnight_1.jpg?v=1774903752&width=800",
      imageAlt: "The Loftie alarm clock, black, showing 7:35, with a warm glow at its base",
      imageCaption: "Photo: loftie.com",
      madeIn: "China",
      blurb: "A bedside alarm clock that wakes you with light and sound.",
      economics: { price: 149, unitCost: 32, sensitivity: 1.0, baseUnits: 780 },
      compliance: [
        { title: "Radio rules (FCC)", text: "It has Wi-Fi and Bluetooth, so it needs FCC equipment authorization before sale.", source: "fcc15" },
        { title: "Extra China tariffs", text: "Goods from China may carry Section 301 tariffs on top of the base rate.", source: "ustr301" },
        { title: "Country of origin label", text: "The clock or its box must say where it was made.", source: "origin" }
      ],
      sources: ["fcc15", "ustr301", "origin", "dutyRates"],
      notice: {
        title: "Proposed tariff rise on alarm clocks from China",
        rateFrom: "37.5%", rateTo: "45%", fromPct: 37.5, toPct: 45,
        published: "Nov 20, 2026", commentsDue: "Dec 20, 2026", startsOn: "Feb 1, 2027",
        summary: "A proposed rule would raise the import duty on this kind of clock."
      },
      plan: [
        { name: "Order early, before the new rate starts", what: "Bring in 3 months of stock while the current rate applies.", cost: "$18,000 more cash up front",
          links: ["entryTime","fedReg","ustr301"],
          kind: "early",
          why: {
            reason: "Duty uses the rate on the day goods enter the US. Stock that lands before the new rate starts pays the current rate.",
            math: "3 months of extra stock means paying about $18,000 sooner than usual. In return, those units skip the 7.5 point rise.",
            goodIf: "You have cash or credit to spare, space to store stock, and steady sales.",
            watchOut: "Storage costs, cash tied up, and unsold stock if demand drops."
          } },
        { name: "Move part of production to Vietnam", what: "Ask your supplier about its Vietnam factory for some units.", cost: "$6,500 to set up, then $1.10 more per unit",
          links: ["origin","rulings","binding"],
          why: {
            reason: "This tariff applies by country of origin. Clocks made in Vietnam would not face the China rate.",
            math: "$6,500 covers samples, testing and a factory check. After that, each unit costs $1.10 more but avoids 7.5% of its value in extra duty.",
            goodIf: "Your supplier already runs a Vietnam factory, and each unit costs you more than about $15, so the duty saved beats the $1.10.",
            watchOut: "Origin is where the product is mainly made. Final assembly alone may not change it. Check quality and lead times too."
          } },
        { name: "Raise your retail price", what: "Pass part of the rise to customers.", cost: "$12 more per clock, about 8% fewer sales",
          kind: "price", priceRise: 12,
          links: ["fedReg","ustr301","tradeRemedies"],
          why: {
            reason: "You share the cost with buyers instead of taking all of it from your margin.",
            math: "$12 covers most of the extra duty per clock. The 8% drop in sales is a sample guess at how buyers react to a higher price.",
            goodIf: "Your brand is strong, or rivals face the same tariff and will raise prices too.",
            watchOut: "Lost sales, and rivals who make elsewhere may undercut you."
          } }
      ]
    },
    {
      id: "mug",
      searchTerm: "ceramic mugs",
      name: "Ceramic coffee mug",
      brand: "Harbor Home",
      brandNote: " (sample brand)",
      keywords: ["mug", "cup", "coffee", "tea", "ceramic", "stoneware", "kitchen", "drinkware"],
      hts: "6912.00",
      madeIn: "Vietnam",
      blurb: "A glazed stoneware mug sold in sets of four.",
      economics: { price: 48, unitCost: 14, sensitivity: 0.8, baseUnits: 560 },
      compliance: [
        { title: "Lead in glazes (FDA)", text: "Ceramics that touch food must meet FDA lead limits. Test each glaze.", source: "fdaWare" },
        { title: "California warning (Prop 65)", text: "Selling in California may need a warning if the glaze has lead or cadmium.", source: "prop65" },
        { title: "Country of origin label", text: "Each mug must be marked with where it was made.", source: "origin" }
      ],
      sources: ["fdaWare", "fdaPack", "prop65", "origin"],
      notice: {
        title: "Proposed duty change on ceramic tableware from Vietnam",
        rateFrom: "6%", rateTo: "12%", fromPct: 6, toPct: 12,
        published: "Nov 12, 2026", commentsDue: "Jan 10, 2027", startsOn: "Mar 1, 2027",
        summary: "A proposed rule would double the duty on this kind of mug."
      },
      plan: [
        { name: "Order early, before the new rate starts", what: "Bring in your spring stock before March.", cost: "$9,000 more cash up front",
          links: ["entryTime","fedReg"],
          kind: "early",
          why: {
            reason: "Duty uses the rate on the day goods enter the US. Mugs that land before March pay the current rate.",
            math: "Bringing spring stock in early means paying about $9,000 sooner. Those mugs skip the 6 point rise.",
            goodIf: "Spring stock is predictable and you have space to store it.",
            watchOut: "Breakage and storage costs, and cash tied up for longer."
          } },
        { name: "Check if a cheaper code fits", what: "Ask a broker whether your mug fits a different HTS code.", cost: "About $400 for a broker review",
          links: ["hts","rulings","binding","penalties"],
          why: {
            reason: "Your rate depends on your HTS code. Details like the clay type or what the item is used for can change the code.",
            math: "A broker review costs about $400. If a different code truly fits, the rate could be lower on every order.",
            goodIf: "You are not sure your current code is right, or you have never had it checked.",
            watchOut: "Only use a code that truly fits. A wrong code can bring back duties and penalties. You can ask CBP for a binding ruling."
          } },
        { name: "Raise your set price", what: "Pass part of the rise to customers.", cost: "$3 more per set, about 5% fewer sales",
          kind: "price", priceRise: 3,
          links: ["fedReg","dutyRates"],
          why: {
            reason: "You share the cost with buyers instead of taking all of it from your margin.",
            math: "$3 covers most of the extra duty per set. The 5% drop in sales is a sample guess at how buyers react.",
            goodIf: "Buyers choose you for design or quality more than price.",
            watchOut: "Mugs are easy to compare on price, so some buyers may switch."
          } }
      ]
    },
    {
      id: "tshirt",
      searchTerm: "cotton t-shirts",
      name: "Cotton t-shirt",
      brand: "Northline",
      brandNote: " (sample brand)",
      keywords: ["shirt", "t-shirt", "tshirt", "tee", "cotton", "apparel", "clothing", "knit"],
      hts: "6109.10",
      madeIn: "Bangladesh",
      blurb: "A plain crew-neck t-shirt, 100% cotton knit.",
      economics: { price: 28, unitCost: 6, sensitivity: 0.85, baseUnits: 1450 },
      compliance: [
        { title: "Fiber and origin label (FTC)", text: "The label must show fiber content, country of origin and who made or sold it.", source: "ftc303" },
        { title: "Care label (FTC)", text: "A permanent label must give washing and care instructions.", source: "ftc423" },
        { title: "Flammability (CPSC)", text: "Clothing fabric must pass the federal burn test.", source: "cpsc1610" }
      ],
      sources: ["ftc303", "ftc423", "cpsc1610", "origin"],
      notice: {
        title: "Proposed tariff rise on cotton knit shirts from Bangladesh",
        rateFrom: "16.5%", rateTo: "26.5%", fromPct: 16.5, toPct: 26.5,
        published: "Nov 28, 2026", commentsDue: "Dec 29, 2026", startsOn: "Feb 15, 2027",
        summary: "A proposed rule would add 10 points to the duty on this kind of shirt."
      },
      plan: [
        { name: "Order early, before the new rate starts", what: "Bring in your spring line before mid February.", cost: "$22,000 more cash up front",
          links: ["entryTime","fedReg"],
          kind: "early",
          why: {
            reason: "Duty uses the rate on the day goods enter the US. Shirts that land before mid February pay the current rate.",
            math: "Bringing the spring line in early means paying about $22,000 sooner. Those shirts skip the 10 point rise.",
            goodIf: "Your spring styles and sizes are already set.",
            watchOut: "Clothing goes out of style, so unsold stock can lose value fast."
          } },
        { name: "Split orders with a second country", what: "Ask about a factory in a country the rule does not cover.", cost: "$4,000 to sample, then $0.60 more per shirt",
          links: ["textileOrigin","origin","rulings"],
          why: {
            reason: "This tariff applies by country of origin. Shirts made in a country the rule does not cover keep a lower rate.",
            math: "$4,000 covers samples and fit tests. After that, each shirt costs $0.60 more but avoids 10% of its value in extra duty.",
            goodIf: "You order in volume, so the savings add up quickly.",
            watchOut: "Clothing has its own origin rules, based on where it is made, not where the fabric is from. Check them first."
          } },
        { name: "Raise your retail price", what: "Pass part of the rise to customers.", cost: "$2 more per shirt, about 6% fewer sales",
          kind: "price", priceRise: 2,
          links: ["fedReg","dutyRates"],
          why: {
            reason: "You share the cost with buyers instead of taking all of it from your margin.",
            math: "$2 covers most of the extra duty per shirt. The 6% drop in sales is a sample guess at how buyers react.",
            goodIf: "Rivals import from the same country and will raise prices too.",
            watchOut: "Basic t-shirts are price sensitive, so the drop could be larger."
          } }
      ]
    }
  ]
};
