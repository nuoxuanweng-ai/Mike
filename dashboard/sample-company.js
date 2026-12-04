// A FICTIONAL sample company for demos: "Brightpath Goods Co.", 8 SKUs, 30 months of sales.
// Names, suppliers, units, prices and costs are made up. HTS codes are real lines from
// content/hts.json, and the duty part of landed cost uses each code's official general rate.
// Landed cost here = FOB + general duty + sample freight. It leaves out other duties (e.g. Section 301).
(function () {
  var COMPANY = "Brightpath Goods Co. (fictional)";
  var START = { y: 2024, m: 6 };   // first month of history
  var MONTHS = 30;                 // through 2026-11

  // Seasonal shape by month (Jan..Dec). Normalised to average 1 below.
  var SEASON = {
    electronics: [0.85, 0.8, 0.9, 0.9, 0.95, 0.95, 1.0, 1.05, 0.95, 1.0, 1.35, 1.6],
    toys: [0.7, 0.7, 0.8, 0.8, 0.85, 0.85, 0.9, 0.95, 0.95, 1.1, 1.5, 1.9],
    rain: [0.8, 1.0, 1.4, 1.5, 1.1, 0.7, 0.6, 0.7, 1.2, 1.4, 1.0, 0.7],
    stroller: [0.9, 0.9, 1.1, 1.2, 1.2, 1.1, 1.0, 1.0, 0.95, 0.95, 1.0, 0.9]
  };

  var SKUS = [
    { sku: "BP-SPK-01", product: "Portable Bluetooth speaker", hts: "8518.22.00.00", origin: "China", supplier: "Lianhua Audio Co. (sample)", fob: 14.0, freight: 1.1, price: 49, base: 820, growth: 0.012, season: "electronics", lead: 50 },
    { sku: "BP-EAR-02", product: "Wireless earbuds", hts: "8518.30.20.00", origin: "China", supplier: "Lianhua Audio Co. (sample)", fob: 11.5, freight: 0.6, price: 39, base: 1300, growth: 0.015, season: "electronics", lead: 50 },
    { sku: "BP-CHG-03", product: "USB-C wall charger, 30 W", hts: "8504.40.95.10", origin: "Vietnam", supplier: "Hai Phong Power (sample)", fob: 4.2, freight: 0.35, price: 19, base: 1600, growth: 0.009, season: "electronics", lead: 40 },
    { sku: "BP-PWR-04", product: "Power bank, 10,000 mAh", hts: "8507.60.00.90", origin: "China", supplier: "Dongguan Cell Tech (sample)", fob: 9.8, freight: 0.9, price: 34, base: 950, growth: 0.011, season: "electronics", lead: 55 },
    { sku: "BP-TOY-05", product: "Wooden stacking blocks (ages 3+)", hts: "9503.00.00.73", origin: "Vietnam", supplier: "Binh Duong Woodcraft (sample)", fob: 7.5, freight: 1.4, price: 32, base: 600, growth: 0.01, season: "toys", lead: 60 },
    { sku: "BP-TOY-06", product: "Plush bear (under 3)", hts: "9503.00.00.71", origin: "China", supplier: "Yangzhou Soft Toys (sample)", fob: 5.2, freight: 0.9, price: 24, base: 700, growth: 0.008, season: "toys", lead: 55 },
    { sku: "BP-BOOT-07", product: "Kids' rain boots", hts: "6401.92.90.60", origin: "China", supplier: "Fujian Footwear (sample)", fob: 6.8, freight: 1.2, price: 29, base: 520, growth: 0.006, season: "rain", lead: 65 },
    { sku: "BP-STR-08", product: "Lightweight stroller", hts: "8715.00.00.20", origin: "China", supplier: "Ningbo Baby Gear (sample)", fob: 48, freight: 6.5, price: 179, base: 160, growth: 0.007, season: "stroller", lead: 75 }
  ];

  // Small seeded random generator so the sample is the same every time.
  function rng(seed) {
    return function () {
      seed |= 0; seed = seed + 0x6D2B79F5 | 0;
      var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  // Official general rate as a fraction, when it's a plain percentage or "Free".
  function dutyFraction(code) {
    var H = window.LanditHTS;
    var row = H && H.lookup(H.digits(code));
    if (!row) return { rate: 0, text: null };
    var r = H.generalRate(row);
    if (!r.verified) return { rate: 0, text: null };
    if (/^free$/i.test(r.text)) return { rate: 0, text: r.text };
    var m = r.text.match(/^([\d.]+)%$/);
    return m ? { rate: +m[1] / 100, text: r.text } : { rate: 0, text: r.text, complex: true };
  }

  function generate() {
    var rand = rng(20261203);
    var rows = [];
    SKUS.forEach(function (s) {
      var shape = SEASON[s.season];
      var mean = shape.reduce(function (a, b) { return a + b; }, 0) / 12;
      var duty = dutyFraction(s.hts);
      for (var i = 0; i < MONTHS; i++) {
        var y = START.y + Math.floor((START.m - 1 + i) / 12);
        var mo = (START.m - 1 + i) % 12;
        var noise = 1 + (rand() - 0.5) * 0.16;
        var units = Math.max(0, Math.round(s.base * Math.pow(1 + s.growth, i) * (shape[mo] / mean) * noise));
        var price = s.price * Math.pow(1.03, Math.floor(i / 12));          // small yearly price rise
        var discount = mo === 10 || mo === 11 ? 0.92 : 1 - rand() * 0.03;   // holiday promotions
        var fob = +(s.fob * (1 + 0.002 * i)).toFixed(2);
        var landed = +(fob * (1 + duty.rate) + s.freight).toFixed(2);
        rows.push({
          month: y + "-" + ("0" + (mo + 1)).slice(-2),
          sku: s.sku, product: s.product, hts: s.hts, origin: s.origin, supplier: s.supplier,
          units: units, revenue: +(units * price * discount).toFixed(2),
          fob: fob, landed: landed, leadTime: s.lead
        });
      }
    });
    return { source: "sample", name: COMPANY, rows: rows, savedAt: new Date().toISOString() };
  }

  window.LanditSampleCompany = { generate: generate, name: COMPANY };
})();
