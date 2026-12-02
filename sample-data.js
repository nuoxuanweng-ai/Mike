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
  cpsc1610: { name: "16 CFR Part 1610: Flammability of clothing", by: "eCFR", url: "https://www.ecfr.gov/current/title-16/chapter-II/subchapter-D/part-1610", what: "Burn test rules for clothing textiles." }
};

window.GENERAL_SOURCES = ["hts", "rulings", "fedReg", "regs", "cfr19", "importBasics"];

window.SAMPLE_DATA = {
  products: [
    {
      id: "clock",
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
        { name: "Order early, before the new rate starts", what: "Bring in 3 months of stock while the current rate applies.", cost: "$18,000 more cash up front" },
        { name: "Move part of production to Vietnam", what: "Ask your supplier about its Vietnam factory for some units.", cost: "$6,500 to set up, then $1.10 more per unit" },
        { name: "Raise your retail price", what: "Pass part of the rise to customers.", cost: "$12 more per clock, about 8% fewer sales" }
      ]
    },
    {
      id: "mug",
      name: "Ceramic coffee mug",
      brand: "Harbor Home",
      brandNote: " (sample brand)",
      keywords: ["mug", "cup", "coffee", "tea", "ceramic", "stoneware", "kitchen", "drinkware"],
      hts: "6912.00",
      madeIn: "Vietnam",
      blurb: "A glazed stoneware mug sold in sets of four.",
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
        { name: "Order early, before the new rate starts", what: "Bring in your spring stock before March.", cost: "$9,000 more cash up front" },
        { name: "Check if a cheaper code fits", what: "Ask a broker whether your mug fits a different HTS code.", cost: "About $400 for a broker review" },
        { name: "Raise your set price", what: "Pass part of the rise to customers.", cost: "$3 more per set, about 5% fewer sales" }
      ]
    },
    {
      id: "tshirt",
      name: "Cotton t-shirt",
      brand: "Northline",
      brandNote: " (sample brand)",
      keywords: ["shirt", "t-shirt", "tshirt", "tee", "cotton", "apparel", "clothing", "knit"],
      hts: "6109.10",
      madeIn: "Bangladesh",
      blurb: "A plain crew-neck t-shirt, 100% cotton knit.",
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
        { name: "Order early, before the new rate starts", what: "Bring in your spring line before mid February.", cost: "$22,000 more cash up front" },
        { name: "Split orders with a second country", what: "Ask about a factory in a country the rule does not cover.", cost: "$4,000 to sample, then $0.60 more per shirt" },
        { name: "Raise your retail price", what: "Pass part of the rise to customers.", cost: "$2 more per shirt, about 6% fewer sales" }
      ]
    }
  ]
};
