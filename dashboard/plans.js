// Exposure and action plans: which SKUs a tariff change touches, what it costs,
// and concrete suggestions with the math behind every number.
// Suggestions based on the user's data, not legal or financial advice.
(function () {
  var M = function () { return window.LanditForecastModel; };
  var COVER_MONTHS = 3;      // stock to bring in early: 3 months of forecast sales
  var BUFFER_DAYS = 14;      // slack for customs clearance and delays

  function digits(s) { return String(s || "").replace(/\D/g, ""); }
  function parseDate(s) {
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return new Date(s + "T12:00:00");
    var d = new Date(s + " 12:00:00");
    return isNaN(d) ? null : d;
  }
  function iso(d) { return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  function niceDate(d) { return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }); }
  function money(n) {
    var abs = Math.abs(n);
    var v = abs < 100 ? abs.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : Math.round(abs).toLocaleString("en-US");
    return (n < 0 ? "\u2212$" : "$") + v;
  }
  function pct(n) { return (n * 100).toFixed(1) + "%"; }
  function round(n) { return Math.round(n).toLocaleString("en-US"); }

  // ---- Scenarios ----
  // Sample notices come from the illustrative product pages: they are NOT real rule changes.
  function sampleScenarios() {
    var products = (window.SAMPLE_DATA && window.SAMPLE_DATA.products) || [];
    return products.map(function (p) {
      var d = parseDate(p.notice.startsOn);
      return {
        id: "sample-" + p.id, kind: "sample",
        title: p.notice.title,
        htsPrefix: digits(p.hts), origin: p.importedFrom || p.madeIn,
        points: p.notice.toPct - p.notice.fromPct,
        fromText: p.notice.rateFrom, toText: p.notice.rateTo,
        effective: d ? iso(d) : null,
        link: "#/p/" + p.id + "/notice"
      };
    }).filter(function (s) { return s.effective; });
  }

  function matches(s, sku) {
    if (s.sku) return s.sku === sku.sku;
    if (s.htsPrefix && digits(sku.hts).indexOf(s.htsPrefix) !== 0) return false;
    if (s.origin && s.origin.toLowerCase() !== String(sku.origin).toLowerCase()) return false;
    return !!(s.htsPrefix || s.origin);
  }

  // ---- Per-SKU summary from the history ----
  function summarise(rows) {
    var by = {};
    rows.forEach(function (r) { (by[r.sku] = by[r.sku] || []).push(r); });
    return Object.keys(by).sort().map(function (sku) {
      var list = by[sku].sort(function (a, b) { return a.month < b.month ? -1 : 1; });
      var last = list[list.length - 1];
      var series = M().monthlySeries(list);
      var last12 = series.slice(-12);
      var units12 = M().sum(last12.map(function (p) { return p.units; }));
      var rev12 = M().sum(last12.map(function (p) { return p.revenue; }));
      var last3 = series.slice(-3);
      var u3 = M().sum(last3.map(function (p) { return p.units; }));
      var landed = u3 ? M().sum(last3.map(function (p) { return p.landedTotal; })) / u3 : last.landed;
      var fob = u3 ? M().sum(last3.map(function (p) { return p.fobTotal; })) / u3 : last.fob;
      var price = units12 ? rev12 / units12 : 0;
      return {
        sku: sku, product: last.product, hts: last.hts, origin: last.origin, supplier: last.supplier,
        leadTime: last.leadTime, series: series, months12: last12.length,
        units12: units12, revenue12: rev12, avgMonthlyUnits: last12.length ? units12 / last12.length : 0,
        price: price, landed: landed, fob: fob,
        margin: price ? (price - landed) / price : 0,
        grossProfit12: rev12 - M().sum(last12.map(function (p) { return p.landedTotal; }))
      };
    });
  }

  // ---- Impact of one scenario on one SKU ----
  function impact(sku, s) {
    var extra = sku.fob * s.points / 100;
    var marginAfter = sku.price ? (sku.price - sku.landed - extra) / sku.price : 0;
    var priceToHold = sku.margin < 1 ? (sku.landed + extra) / (1 - sku.margin) : sku.price;
    return {
      extraPerUnit: extra,
      monthly: sku.avgMonthlyUnits * extra,
      landedAfter: sku.landed + extra,
      marginBefore: sku.margin, marginAfter: marginAfter,
      priceToHold: priceToHold, priceRise: priceToHold - sku.price,
      math: [
        "Extra duty per unit = FOB cost " + money(sku.fob) + " × " + s.points + " points ÷ 100 = " + money(extra) + ". (Assumes duty is charged on the FOB value.)",
        "Monthly impact = average " + round(sku.avgMonthlyUnits) + " units a month over the last " + sku.months12 + " months × " + money(extra) + " = " + money(sku.avgMonthlyUnits * extra) + ".",
        "Landed cost per unit goes from " + money(sku.landed) + " (your last 3 months) to " + money(sku.landed + extra) + ".",
        "Gross margin = (price − landed cost) ÷ price: " + pct(sku.margin) + " now, " + pct(marginAfter) + " after, at your average price of " + money(sku.price) + ".",
        "Price to hold a " + pct(sku.margin) + " margin = new landed cost " + money(sku.landed + extra) + " ÷ (1 − " + pct(sku.margin) + ") = " + money(priceToHold) + ", a rise of " + money(priceToHold - sku.price) + "."
      ]
    };
  }

  // ---- Action plan ----
  function plan(sku, s, forecast, category, today) {
    today = today || new Date();
    var imp = impact(sku, s);
    var eff = parseDate(s.effective);
    var effMonth = s.effective.slice(0, 7);
    var orderBy = new Date(eff.getTime() - (sku.leadTime + BUFFER_DAYS) * 86400000);
    var passed = orderBy < today;
    var start = forecast.months.indexOf(effMonth);
    var cover = start === -1 ? [] : forecast.units.slice(start, start + COVER_MONTHS);
    var coverMonths = start === -1 ? [] : forecast.months.slice(start, start + COVER_MONTHS);
    var orderUnits = M().sum(cover);
    var saved = orderUnits * imp.extraPerUnit;
    var cash = orderUnits * sku.fob;

    var headline = "Duty on " + sku.hts + " from " + sku.origin + " rises " + s.points + " points on " + niceDate(eff) +
      ". You sold ~" + round(sku.avgMonthlyUnits) + " units a month over the last year; " +
      (passed
        ? "with your " + sku.leadTime + "-day lead time, the order-by date (" + niceDate(orderBy) + ") has passed, so only stock already on its way can arrive first."
        : "consider ordering ~" + round(orderUnits) + " units by " + niceDate(orderBy) + " given your " + sku.leadTime + "-day lead time.");

    var steps = [];
    if (!passed && orderUnits > 0) {
      steps.push({
        title: "Bring stock in before " + niceDate(eff),
        text: "Order ~" + round(orderUnits) + " units by " + niceDate(orderBy) + ". That's your forecast for " + coverMonths.map(function (m) { return M().monthLabel(m); }).join(", ") +
          ". It could avoid about " + money(saved) + " in extra duty, for about " + money(cash) + " of cash paid sooner.",
        math: [
          "Order-by date = " + niceDate(eff) + " − " + sku.leadTime + " days lead time − " + BUFFER_DAYS + " days buffer = " + niceDate(orderBy) + ".",
          "Units = baseline forecast for the " + COVER_MONTHS + " months from the change: " + cover.map(round).join(" + ") + " = " + round(orderUnits) + ".",
          "Duty avoided ≈ " + round(orderUnits) + " × " + money(imp.extraPerUnit) + " = " + money(saved) + ". Cash sooner ≈ " + round(orderUnits) + " × FOB " + money(sku.fob) + " = " + money(cash) + ".",
          "Assumes the rate that applies is the one in force when goods are entered, and that this change has no exemption for goods already in transit. Check both for the real rule."
        ],
        source: "19cfr141-69"
      });
    }
    steps.push({
      title: "Price to hold your margin",
      text: "Your margin on this SKU would fall from " + pct(imp.marginBefore) + " to " + pct(imp.marginAfter) + ". Holding it would take a price of about " + money(imp.priceToHold) + " (" + (imp.priceRise >= 0 ? "+" : "") + money(imp.priceRise) + " a unit).",
      math: imp.math
    });

    var alternatives = [
      { title: "Look at other countries of origin", text: "This change applies to goods from " + sku.origin + ". Origin is generally where the product is made or substantially transformed, not where it's only packed or assembled. Confirm before you move production.", source: "19cfr134-11" },
      { title: "Review the classification with a broker", text: "Ask a licensed customs broker whether " + sku.hts + " is right for this product. If it's unclear, you can request a CBP binding ruling.", source: "19cfr177" }
    ];
    if (category === "childrens-products") {
      alternatives.push({ title: "Schedule testing and certificates", text: "A new factory or origin means new third-party tests at an accepted lab and an updated Children's Product Certificate before goods ship.", source: "16cfr1107-20" });
    } else if (category === "consumer-electronics") {
      alternatives.push({ title: "Check FCC authorization before switching", text: "If you change the factory or the device, check whether its FCC equipment authorization still covers it.", todo: "TODO: verify. When a new manufacturer or a changed device needs a new or modified FCC authorization is not yet cited." });
    }

    return { sku: sku, scenario: s, impact: imp, headline: headline, steps: steps, alternatives: alternatives, orderBy: orderBy, orderUnits: orderUnits, passed: passed };
  }

  window.LanditPlans = {
    sampleScenarios: sampleScenarios, matches: matches, summarise: summarise, impact: impact, plan: plan,
    money: money, pct: pct, round: round, niceDate: niceDate, parseDate: parseDate,
    COVER_MONTHS: COVER_MONTHS, BUFFER_DAYS: BUFFER_DAYS
  };
})();
