// Forecast model: a simple, explainable baseline (trend + seasonality) and a "with change"
// scenario that adds duty changes to landed cost.
//
// To swap in a better model or an AI call, replace window.LanditForecastModel with an object
// that has the same functions and return shapes. The dashboard only uses this interface:
//   monthlySeries(rows)                     -> [{ month, units, revenue, landedTotal, fobTotal }]
//   forecastSeries(series, horizon)         -> { months, units, revenue, landed, fob, grossProfit, method }
//   applyChanges(forecast, changes)         -> { extraDuty: [], grossProfit: [], landed: [] }
//   addMonths(month, n), monthLabel(month)
(function () {
  function addMonths(month, n) {
    var y = +month.slice(0, 4), m = +month.slice(5, 7) - 1 + n;
    y += Math.floor(m / 12); m = ((m % 12) + 12) % 12;
    return y + "-" + ("0" + (m + 1)).slice(-2);
  }
  function monthIndex(month) { return +month.slice(5, 7) - 1; }
  function monthLabel(month, long) {
    var names = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    return names[monthIndex(month)] + (long === false ? "" : " " + month.slice(0, 4));
  }
  function sum(a) { return a.reduce(function (s, v) { return s + v; }, 0); }
  function mean(a) { return a.length ? sum(a) / a.length : 0; }

  // Group rows (any number of SKUs) into one row per month, filling gaps with zeros.
  function monthlySeries(rows) {
    if (!rows.length) return [];
    var by = {};
    rows.forEach(function (r) {
      var b = by[r.month] || (by[r.month] = { month: r.month, units: 0, revenue: 0, landedTotal: 0, fobTotal: 0 });
      b.units += r.units; b.revenue += r.revenue; b.landedTotal += r.units * r.landed; b.fobTotal += r.units * r.fob;
    });
    var months = Object.keys(by).sort();
    var out = [], m = months[0];
    while (m <= months[months.length - 1]) {
      out.push(by[m] || { month: m, units: 0, revenue: 0, landedTotal: 0, fobTotal: 0 });
      m = addMonths(m, 1);
    }
    return out;
  }

  // Seasonal factors: for each calendar month, its sales divided by the average month of the same
  // 12-month block, averaged over the last two blocks. Needs 12+ months; otherwise all 1.
  function seasonalFactors(series) {
    var n = series.length;
    if (n < 12) return { factors: null, blocks: 0 };
    var blocks = n >= 24 ? 2 : 1;
    var sums = new Array(12).fill(0), counts = new Array(12).fill(0);
    for (var b = 0; b < blocks; b++) {
      var block = series.slice(n - 12 * (b + 1), n - 12 * b);
      var avg = mean(block.map(function (p) { return p.units; }));
      if (avg <= 0) continue;
      block.forEach(function (p) { var i = monthIndex(p.month); sums[i] += p.units / avg; counts[i]++; });
    }
    var f = sums.map(function (s, i) { return counts[i] ? s / counts[i] : 1; });
    var norm = mean(f) || 1;
    return { factors: f.map(function (v) { return v / norm; }), blocks: blocks };
  }

  // Least-squares straight line through the points.
  function fitLine(ys) {
    var n = ys.length, xs = ys.map(function (_, i) { return i; });
    var mx = mean(xs), my = mean(ys), num = 0, den = 0;
    for (var i = 0; i < n; i++) { num += (xs[i] - mx) * (ys[i] - my); den += (xs[i] - mx) * (xs[i] - mx); }
    var slope = den ? num / den : 0;
    return { slope: slope, intercept: my - slope * mx };
  }

  function forecastSeries(series, horizon) {
    horizon = horizon || 12;
    var n = series.length;
    var last = series[n - 1].month;
    var season = seasonalFactors(series);
    var f = season.factors || new Array(12).fill(1);
    var window = series.slice(-Math.min(n, 24));
    var deseason = window.map(function (p) { return p.units / f[monthIndex(p.month)]; });
    var line = fitLine(deseason);

    var recent = series.slice(-12);
    var recentUnits = sum(recent.map(function (p) { return p.units; }));
    var price = recentUnits ? sum(recent.map(function (p) { return p.revenue; })) / recentUnits : 0;
    var last3 = series.slice(-3);
    var last3Units = sum(last3.map(function (p) { return p.units; }));
    var landed = last3Units ? sum(last3.map(function (p) { return p.landedTotal; })) / last3Units : 0;
    var fob = last3Units ? sum(last3.map(function (p) { return p.fobTotal; })) / last3Units : 0;

    var months = [], units = [], revenue = [], gross = [];
    for (var h = 1; h <= horizon; h++) {
      var m = addMonths(last, h);
      var u = Math.max(0, (line.intercept + line.slope * (window.length - 1 + h)) * f[monthIndex(m)]);
      months.push(m); units.push(u); revenue.push(u * price); gross.push(u * (price - landed));
    }
    var trendPct = line.intercept > 0 ? line.slope / mean(deseason) * 100 : 0;
    return {
      months: months, units: units, revenue: revenue, grossProfit: gross,
      price: price, landed: landed, fob: fob,
      method: {
        historyMonths: n, trendMonths: window.length, seasonBlocks: season.blocks,
        trendPerMonth: line.slope, trendPct: trendPct, factors: season.factors,
        text: methodText(n, window.length, season.blocks, trendPct)
      }
    };
  }

  function methodText(n, used, blocks, trendPct) {
    var parts = [];
    parts.push("We start from your " + n + " months of sales.");
    if (blocks) {
      parts.push("Seasonality: for each calendar month we divide its units by the average month of the same year" +
        (blocks === 2 ? ", using your last two years, and average the two." : ", using your last 12 months.") +
        " A factor above 1 means that month usually sells more than average.");
      parts.push("Trend: we remove that seasonal pattern, then draw a straight line through the last " + used +
        " months. The line rises about " + Math.abs(trendPct).toFixed(1) + "% of an average month each month" +
        (trendPct < 0 ? " (falling)." : "."));
      parts.push("Forecast: we extend the line forward and put the seasonal pattern back on.");
    } else {
      parts.push("With under 12 months of history there isn't enough data for seasonality, so the forecast is a straight trend line only.");
    }
    parts.push("Revenue uses your average selling price over the last 12 months. Gross profit uses your average landed cost over the last 3 months.");
    parts.push("It's a baseline: it assumes the future looks like the recent past, and it can't see one-off events.");
    return parts;
  }

  // Duty changes raise landed cost from their effective month. A change of P points adds
  // FOB × P / 100 per unit (duty assessed on FOB value: a simplifying assumption).
  function applyChanges(fc, changes) {
    var extraPerUnit = fc.months.map(function (m) {
      return (changes || []).reduce(function (s, c) { return m >= c.effectiveMonth ? s + fc.fob * c.points / 100 : s; }, 0);
    });
    return {
      extraPerUnit: extraPerUnit,
      extraDuty: fc.units.map(function (u, i) { return u * extraPerUnit[i]; }),
      landed: extraPerUnit.map(function (x) { return fc.landed + x; }),
      grossProfit: fc.units.map(function (u, i) { return u * (fc.price - fc.landed - extraPerUnit[i]); })
    };
  }

  window.LanditForecastModel = {
    monthlySeries: monthlySeries, forecastSeries: forecastSeries, applyChanges: applyChanges,
    addMonths: addMonths, monthLabel: monthLabel, sum: sum, mean: mean
  };
})();
