// Real small and mid-size brands for each sample product, found and checked on the web (Dec 2026).
// Brand, product name, product link and, where stated, origin are real.
// Everything else (rates, notices, costs, sales, plans) stays sample data.
// Landit is not affiliated with any of these brands.
(function () {
  var NOT_CONFIRMED = { status: "unconfirmed", text: "The brand does not publish where this is made. Shown as a sample." };

  var REAL = {
    clock: {
      brand: "Loftie", company: "Sleep and wellness brand.",
      origin: NOT_CONFIRMED
    },
    earbuds: {
      image: "https://www.status.co/cdn/shop/files/status-between-3anc-onyx_featured-seo-img.jpg", imageAlt: "Status Between 3ANC earbuds in black with their charging case", imageCaption: "Photo: status.co",
      priceRise: 6,
      brand: "Status Audio", company: "Brooklyn, NY. Founded 2014.",
      name: "Between 3ANC wireless earbuds",
      realLink: "https://www.status.co/products/between-3anc", realLinkText: "See the real product on status.co",
      blurb: "Noise-cancelling true wireless earbuds with a charging case.",
      keywords: ["status", "between", "3anc", "anc"],
      origin: NOT_CONFIRMED,
      economics: { price: 99, unitCost: 22 }
    },
    powerbank: {
      image: "https://www.gonimble.com/cdn/shop/files/01_HeroImage_10kChampGen2_GlacierLavender_00b407ad-54f0-4a2f-a85d-c908c157ff9d.jpg?v=1790191295&width=1000", imageAlt: "Nimble CHAMP portable charger", imageCaption: "Photo: gonimble.com",
      priceRise: 4.5,
      brand: "Nimble", company: "Costa Mesa, CA. Founded 2018. Certified B Corp.",
      name: "CHAMP portable charger, 10,000 mAh",
      realLink: "https://www.gonimble.com/products/champ-portable-charger-1", realLinkText: "See the real product on gonimble.com",
      blurb: "A 10,000 mAh, 20 W charger with a housing made from recycled plastic and aluminum.",
      keywords: ["nimble", "champ"],
      origin: NOT_CONFIRMED,
      economics: { price: 59.95, unitCost: 15 }
    },
    smartwatch: {
      image: "https://cdn.shopify.com/s/files/1/1672/6075/files/PACE_3_Black_with_Silicone_Band2.png?v=1752048404&width=1000", imageAlt: "Front view of the COROS PACE 3 watch in black with a black silicone band", imageCaption: "Photo: coros.com",
      priceRise: 15,
      brand: "COROS", company: "Irvine, CA, with operations in Dongguan, China. A few hundred staff.",
      name: "PACE 3 GPS sport watch",
      realLink: "https://coros.com/pace3", realLinkText: "See the real product on coros.com",
      blurb: "A lightweight GPS watch for runners and multi-sport athletes.",
      keywords: ["coros", "pace", "gps", "running"],
      origin: { status: "reported", text: "Reported: the company's operations base is in Dongguan, China.", url: "https://en.wikipedia.org/wiki/COROS_Wearables_Inc", source: "Wikipedia" },
      economics: { price: 229, unitCost: 70 }
    },
    greentea: {
      image: "https://kettl.co/cdn/shop/collections/Yame_Sencha_No_5.jpg?v=1563928213&width=1000", imageAlt: "Loose sencha green tea leaves", imageCaption: "Photo: kettl.co",
      priceRise: 2,
      brand: "Kettl", company: "Brooklyn, NY. Founded 2010. Imports from its team in Fukuoka, Japan.",
      name: "Japanese sencha green tea",
      realLink: "https://kettl.co/collections/sencha-green-tea", realLinkText: "See the real teas on kettl.co",
      blurb: "Single-origin Japanese sencha, packed in Fukuoka and shipped to Brooklyn.",
      keywords: ["kettl", "sencha", "japanese"],
      origin: { status: "brand", text: "Brand says: its Fukuoka team packs the tea and ships it to Brooklyn.", url: "https://kettl.co/pages/our-story", source: "kettl.co" },
      economics: { price: 32, unitCost: 8 }
    },
    oliveoil: {
      image: "https://cdn.shopify.com/s/files/1/0550/0003/9638/files/30_product_sizzle750ml_0002_fe965569-a5c7-45ca-8809-47da9aba1e32.jpg?v=1762198144&width=1000", imageAlt: "Graza Sizzle olive oil in its squeeze bottle", imageCaption: "Photo: graza.co",
      priceRise: 1.5,
      brand: "Graza", company: "Brooklyn, NY. Founded 2021.",
      name: "“Sizzle” extra virgin olive oil",
      realLink: "https://www.graza.co/products/sizzle", realLinkText: "See the real product on graza.co",
      blurb: "Single-origin Picual olive oil from Jaén, Spain, in a squeeze bottle.",
      keywords: ["graza", "sizzle", "drizzle", "picual", "spanish", "squeeze"],
      madeIn: "Spain",
      origin: { status: "reported", text: "Reported: made from Picual olives grown in Jaén, Spain.", url: "https://en.wikipedia.org/wiki/Graza", source: "Wikipedia" },
      economics: { price: 16, unitCost: 6 },
      notice: { title: "Proposed tariff on olive oil from the EU", summary: "A proposed rule would add a 15% duty on bottled olive oil from EU countries, including Spain." }
    },
    ibuprofen: {
      image: "https://www.genexa.com/cdn/shop/files/PDPTILES_01_10002-GNX-APAPXS-100CT_850015736124_Hero-Medium.png?v=1781014960&width=1000", imageAlt: "Genexa Acetaminophen Extra Strength, 100 count", imageCaption: "Photo: genexa.com",
      priceRise: 1,
      brand: "Genexa", company: "Atlanta, GA. Clean-label over-the-counter medicines.",
      name: "Acetaminophen Extra Strength",
      realLink: "https://www.genexa.com/products/acetaminophen-extra-strength-100ct", realLinkText: "See the real product on genexa.com",
      blurb: "Pain reliever made in the USA. The import here is the active ingredient, acetaminophen.",
      keywords: ["genexa", "acetaminophen", "paracetamol", "tylenol", "pain", "reliever", "headache", "fever"],
      madeIn: "United States",
      importedPart: "Acetaminophen ingredient, in bulk",
      importedFrom: "India",
      hts: "2924.29",
      htsNote: "for the imported ingredient",
      searchTerm: "acetaminophen",
      origin: { status: "reported", text: "Label copy says: made in the USA with globally sourced ingredients. Where the ingredient comes from is a sample.", url: "https://www.haggen.com/shop/product-details.971044234.html", source: "retailer label copy" },
      economics: { price: 14.99, unitCost: 1.2 },
      compliance: [
        { title: "Ingredient maker registered with FDA", text: "Overseas makers of active ingredients must register with FDA and list what they make.", source: "drugReg" },
        { title: "Manufacturing quality (cGMP)", text: "Finished tablets must be made under FDA's good manufacturing practice rules.", source: "cgmp211" },
        { title: "Drug Facts label", text: "The bottle must carry the standard Drug Facts panel.", source: "drugFacts" },
        { title: "Over-the-counter rules", text: "The product must meet FDA's rules for medicines sold without a prescription.", source: "fdaOtc" }
      ],
      notice: { title: "Proposed tariff on acetaminophen ingredient from India", summary: "A proposed rule would add a 10% duty on bulk acetaminophen imported from India." },
      planEdits: {
        1: {
          name: "Qualify a second ingredient supplier",
          what: "Add an FDA-registered acetaminophen maker in another country.",
          cost: "$25,000 for testing and filings, then $0.05 more per bottle",
          why: {
            reason: "The proposed tariff covers the ingredient from India. Ingredient from elsewhere would keep the current rate.",
            math: "$25,000 covers stability tests and FDA filings. After that, ingredient for each bottle costs $0.05 more but avoids 10% of $1.20, about $0.12.",
            goodIf: "You want a backup supplier anyway, since one source is a supply risk.",
            watchOut: "A new ingredient source can need new stability data before you switch."
          }
        }
      }
    },
    vitamind: {
      image: "https://www.llamanaturals.com/cdn/shop/files/organic-vitamin-d3-llama-land-2026-11.png?v=1793659494&width=1000", imageAlt: "Llama Naturals organic vitamin D3 gummies", imageCaption: "Photo: llamanaturals.com",
      priceRise: 1.5,
      brand: "Llama Naturals", company: "Plant-based gummy vitamin brand.",
      name: "Real Fruit Vitamin D3 gummies",
      realLink: "https://www.llamanaturals.com/products/organic-vitamin-d3", realLinkText: "See the real product on llamanaturals.com",
      blurb: "Organic real-fruit gummies with plant-based vitamin D3 from lichen.",
      keywords: ["llama", "naturals", "fruit", "organic", "kids"],
      origin: NOT_CONFIRMED,
      economics: { price: 23.4, unitCost: 5.5 }
    },
    toyblocks: {
      image: "https://www.grimms.eu/cdn/shop/files/art102002c251523911c4a29a0899ab159d4c2a6.jpg?v=1733773450&width=1000", imageAlt: "GRIMM'S basic wooden building kit", imageCaption: "Photo: grimms.eu",
      priceRise: 5,
      brand: "GRIMM'S", company: "Hochdorf, Germany. Family-run toy maker.",
      name: "Basic wooden building kit",
      realLink: "https://www.grimms.eu/en/products/basic-building-set-1", realLinkText: "See the real product on grimms.eu",
      blurb: "Wooden blocks oiled and painted at GRIMM'S in Germany.",
      keywords: ["grimms", "grimm", "rainbow", "waldorf", "german"],
      madeIn: "Germany",
      origin: { status: "brand", text: "Brand says: all products are made in Germany and Europe.", url: "https://www.grimms.eu/en/pages/we-are-grimms", source: "grimms.eu" },
      economics: { price: 64, unitCost: 20 },
      notice: { title: "Proposed tariff on toys from the EU", summary: "A proposed rule would add a 10% duty on toys from EU countries, including Germany." }
    },
    bottle: {
      image: "https://www.kleankanteen.com/cdn/shop/products/TKWide_32oz_Straw_Up_SeaSpray.jpg?v=1751316062&width=1000", imageAlt: "Klean Kanteen TKWide 32 oz insulated bottle with straw cap", imageCaption: "Photo: kleankanteen.com",
      priceRise: 3.5,
      brand: "Klean Kanteen", company: "Chico, CA. Certified B Corp since 2012.",
      name: "TKWide insulated water bottle",
      realLink: "https://www.kleankanteen.com/products/insulated-water-bottle-tkwide-32-oz-twist-straw-cap", realLinkText: "See the real product on kleankanteen.com",
      blurb: "A vacuum-insulated stainless steel bottle with a wide mouth.",
      keywords: ["klean", "kanteen", "tkwide"],
      origin: { status: "reported", text: "Reported: the company uses supplier plants in China.", url: "https://trellis.net/article/klean-kanteen-steel-water-bottles/", source: "Trellis" },
      economics: { price: 46.95, unitCost: 11 }
    },
    mug: {
      image: "https://us.costanova.com/cdn/shop/files/560673996496.jpg?v=1780507637&width=1000", imageAlt: "Costa Nova Brisa stoneware mug", imageCaption: "Photo: costanova.com",
      priceRise: 2,
      brand: "Costa Nova", company: "Portuguese stoneware maker.",
      name: "Brisa stoneware mug",
      realLink: "https://us.costanova.com/products/mug-brisa-ria-blue", realLinkText: "See the real product on costanova.com",
      blurb: "A fine stoneware mug, handcrafted in Portugal.",
      keywords: ["costa", "nova", "brisa", "portuguese"],
      madeIn: "Portugal",
      origin: { status: "brand", text: "Brand says: handcrafted in Portugal from fine stoneware.", url: "https://us.costanova.com/products/mug-brisa-ria-blue", source: "costanova.com" },
      economics: { price: 28.5, unitCost: 8 },
      notice: { title: "Proposed duty change on ceramic tableware from the EU", summary: "A proposed rule would double the duty on stoneware mugs from EU countries, including Portugal." },
      unitWord: "mug",
      planEdits: { 0: { what: "Bring in your spring mugs before March." } }
    },
    tshirt: {
      image: "https://static.wearpact.com/img/product/men/mcn-sou-1-1790970185_thumb.jpg", imageAlt: "Pact Softspun Essential crewneck tee", imageCaption: "Photo: wearpact.com",
      priceRise: 2,
      brand: "Pact", company: "Boulder, CO. Founded 2009. Organic cotton clothing.",
      name: "Softspun Essential crewneck tee",
      realLink: "https://wearpact.com/men/apparel/all%20tops/softspun%20essential%20crewneck%20tee/wc1-mcn-sou", realLinkText: "See the real product on wearpact.com",
      blurb: "Organic cotton tees made in Fair Trade Certified factories.",
      keywords: ["pact", "organic", "fair", "trade"],
      madeIn: "India",
      origin: { status: "reported", text: "Brand says its tops are made in a Fair Trade factory. Reviews say the factories are in India.", url: "https://www.sustainablejungle.com/organic-cotton-t-shirts/", source: "Sustainable Jungle" },
      economics: { price: 30, unitCost: 8 },
      notice: { title: "Proposed tariff rise on cotton knit shirts from India", summary: "A proposed rule would add 10 points to the duty on this kind of shirt from India." }
    }
  };

  window.SAMPLE_DATA.products.forEach(function (p) {
    var r = REAL[p.id];
    if (!r) return;
    ["brand", "company", "name", "realLink", "realLinkText", "blurb", "madeIn", "origin", "hts", "htsNote",
     "searchTerm", "importedPart", "importedFrom", "compliance", "image", "imageAlt", "imageCaption"].forEach(function (k) {
      if (r[k] !== undefined) p[k] = r[k];
    });
    if (r.brand) p.brandNote = " (real brand, not affiliated with Landit)";
    if (r.keywords) p.keywords = p.keywords.concat(r.keywords);
    if (p.id === "ibuprofen") p.keywords = p.keywords.filter(function (k) { return k !== "ibuprofen" && k !== "nsaid"; });
    if (r.economics) Object.keys(r.economics).forEach(function (k) { p.economics[k] = r.economics[k]; });
    if (r.notice) Object.keys(r.notice).forEach(function (k) { p.notice[k] = r.notice[k]; });
    if (r.planEdits) Object.keys(r.planEdits).forEach(function (i) {
      var edit = r.planEdits[i], way = p.plan[i];
      Object.keys(edit).forEach(function (k) { way[k] = edit[k]; });
    });
    // Pricing plan: recompute from the real retail price, so cost and drop always agree.
    var pricing = p.plan.filter(function (w) { return w.kind === "price"; })[0];
    if (pricing) {
      var rise = r.priceRise || pricing.priceRise;
      var unit = r.unitWord || (pricing.cost.match(/per (\w+)/) || [])[1] || "unit";
      var e = p.economics;
      var drop = Math.max(1, Math.round(e.sensitivity * rise / e.price * 100));
      var duty = e.unitCost * (p.notice.toPct - p.notice.fromPct) / 100;
      function d(n) { return "$" + (Math.round(n * 100) % 100 ? n.toFixed(2) : String(Math.round(n))); }
      pricing.priceRise = rise;
      pricing.cost = d(rise) + " more per " + unit + ", about " + drop + "% fewer sales";
      pricing.why.math = "The new rate adds about " + d(duty) + " in duty per " + unit + ". A " + d(rise) + " rise " +
        (rise >= duty ? "covers it" : "covers part of it") + " on a " + d(e.price) + " retail price. The " + drop +
        "% drop in sales is a sample guess at how buyers react.";
    }
    // Product photos load from each brand's own site (not copied here), with a "Photo:" credit.
  });
})();
