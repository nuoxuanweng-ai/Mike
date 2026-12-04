// Sales history upload and pricing forecast.
// Files are read in the browser only. Nothing is uploaded or sent anywhere.
(function () {
  var SVGNS = "http://www.w3.org/2000/svg";
  var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  var HORIZON = 6;
  var histories = {}; // per product, kept while the page is open

  function el(tag, attrs, text) {
    var node = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) { node.setAttribute(k, attrs[k]); });
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }
  function svg(tag, attrs) {
    var node = document.createElementNS(SVGNS, tag);
    Object.keys(attrs || {}).forEach(function (k) { node.setAttribute(k, attrs[k]); });
    return node;
  }
  function money(n) {
    var sign = n < 0 ? "-" : "";
    return sign + "$" + Math.round(Math.abs(n)).toLocaleString("en-US");
  }
  // Prices and price rises keep their cents, like $0.50 or $16.50.
  function price(n) {
    return "$" + (Math.round(n * 100) % 100 ? n.toFixed(2) : Math.round(n).toLocaleString("en-US"));
  }
  function moneyShort(n) {
    var a = Math.abs(n), sign = n < 0 ? "-" : "";
    if (a >= 1000000) return sign + "$" + (a / 1000000).toFixed(1) + "M";
    if (a >= 1000) return sign + "$" + Math.round(a / 1000) + "k";
    return sign + "$" + Math.round(a);
  }
  function monthLabel(key) {
    var parts = key.split("-");
    return MONTHS[Number(parts[1]) - 1] + " " + parts[0].slice(2);
  }
  function addMonths(key, n) {
    var parts = key.split("-");
    var d = Number(parts[0]) * 12 + (Number(parts[1]) - 1) + n;
    var y = Math.floor(d / 12), m = d % 12 + 1;
    return y + "-" + (m < 10 ? "0" : "") + m;
  }

  // ---------- Sample history: 18 months ending last month (sample data) ----------
  function sampleHistory(p) {
    var e = p.economics;
    var now = new Date();
    var lastKey = now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, "0");
    lastKey = addMonths(lastKey, -1);
    var rows = [];
    for (var i = 0; i < 18; i++) {
      var key = addMonths(lastKey, i - 17);
      var month = Number(key.split("-")[1]);
      var season = 1 + 0.18 * Math.cos((month - 12) / 12 * 2 * Math.PI); // busier near the holidays
      var wobble = 1 + 0.05 * Math.sin(i * 2.3);
      var units = Math.round(e.baseUnits * (1 + 0.012 * i) * season * wobble);
      var price = i < 10 ? e.price - 5 : e.price;
      rows.push({ month: key, units: units, price: price });
    }
    return rows;
  }

  function toCsv(rows) {
    return "month,units,price\n" + rows.map(function (r) { return r.month + "," + r.units + "," + r.price; }).join("\n") + "\n";
  }

  // ---------- Reading a CSV the user picks ----------
  function parseCsv(text) {
    var lines = text.replace(/\r/g, "").split("\n").filter(function (l) { return l.trim() !== ""; });
    if (lines.length < 2) return { error: "The file needs a header row and at least 3 months of sales." };
    var head = lines[0].toLowerCase().split(",").map(function (h) { return h.replace(/"/g, "").trim(); });
    var iMonth = head.indexOf("month"), iUnits = head.indexOf("units"), iPrice = head.indexOf("price");
    if (iMonth < 0 || iUnits < 0 || iPrice < 0) {
      return { error: "The first row must have these columns: month, units, price. Download the template to see the layout." };
    }
    var rows = [];
    for (var i = 1; i < lines.length; i++) {
      var cells = lines[i].split(",").map(function (c) { return c.replace(/["$\s]/g, ""); });
      var m = (cells[iMonth] || "").match(/^(\d{4})-(\d{1,2})(?:-\d{1,2})?$/);
      var units = Number(cells[iUnits]), price = Number(cells[iPrice]);
      if (!m || Number(m[2]) < 1 || Number(m[2]) > 12) return { error: "Row " + (i + 1) + ": write the month like 2026-03." };
      if (!isFinite(units) || units < 0 || cells[iUnits] === "") return { error: "Row " + (i + 1) + ": units must be a number." };
      if (!isFinite(price) || price <= 0 || cells[iPrice] === "") return { error: "Row " + (i + 1) + ": price must be a number above 0." };
      rows.push({ month: m[1] + "-" + String(Number(m[2])).padStart(2, "0"), units: units, price: price });
    }
    rows.sort(function (a, b) { return a.month < b.month ? -1 : 1; });
    if (rows.length < 3) return { error: "Add at least 3 months of sales so there is a trend to follow." };
    if (rows.length > 60) rows = rows.slice(-60);
    return { rows: rows };
  }

  // ---------- The forecast ----------
  // Trend: a straight line through the last 12 months of units, continued 6 months.
  function trend(rows) {
    var recent = rows.slice(-12), n = recent.length;
    var sx = 0, sy = 0, sxy = 0, sxx = 0;
    recent.forEach(function (r, i) { sx += i; sy += r.units; sxy += i * r.units; sxx += i * i; });
    var slope = n > 1 ? (n * sxy - sx * sy) / (n * sxx - sx * sx) : 0;
    var start = sy / n - slope * sx / n;
    // Seasons: with 12+ months, repeat last year's ups and downs around the trend.
    var avg = sy / n;
    var byMonth = {};
    rows.forEach(function (r) { byMonth[r.month] = r.units; });
    var last = rows[rows.length - 1].month;
    var out = [];
    for (var k = 1; k <= HORIZON; k++) {
      var base = start + slope * (n - 1 + k);
      var lastYear = byMonth[addMonths(last, k - 12)];
      var season = (rows.length >= 12 && lastYear !== undefined && avg > 0) ? lastYear / avg : 1;
      out.push(Math.max(0, base * season));
    }
    return out;
  }

  function forecast(p, rows, inputs) {
    var oldRate = p.notice.fromPct / 100, newRate = p.notice.toPct / 100;
    var landedOld = inputs.unitCost * (1 + oldRate);
    var landedNew = inputs.unitCost * (1 + newRate);
    var lastPrice = rows[rows.length - 1].price;
    var newPrice = lastPrice + inputs.rise;
    var drop = Math.min(1, inputs.sensitivity * inputs.rise / lastPrice);
    var base = trend(rows);
    var lastMonth = rows[rows.length - 1].month;

    var history = rows.map(function (r) {
      return { month: r.month, units: r.units, revenue: r.units * r.price, profit: r.units * (r.price - landedOld) };
    });
    var keep = [], raise = [];
    base.forEach(function (u, i) {
      var month = addMonths(lastMonth, i + 1);
      keep.push({ month: month, units: u, revenue: u * lastPrice, profit: u * (lastPrice - landedNew) });
      var ur = u * (1 - drop);
      raise.push({ month: month, units: ur, revenue: ur * newPrice, profit: ur * (newPrice - landedNew) });
    });
    function sum(list, key) { return list.reduce(function (t, r) { return t + r[key]; }, 0); }
    return {
      history: history, keep: keep, raise: raise,
      lastPrice: lastPrice, newPrice: newPrice, drop: drop,
      tariffHit: sum(keep, "units") * (landedNew - landedOld),
      totals: {
        keep: { units: sum(keep, "units"), revenue: sum(keep, "revenue"), profit: sum(keep, "profit") },
        raise: { units: sum(raise, "units"), revenue: sum(raise, "revenue"), profit: sum(raise, "profit") }
      }
    };
  }

  // ---------- Chart: monthly gross profit, past and 6 months ahead ----------
  // Colours come from theme.css (--chart-history, --chart-keep, --chart-raise).
  function themeColor(name, fallback) {
    var v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    return v || fallback;
  }
  var SERIES = [
    { key: "history", name: "Past sales", color: themeColor("--chart-history", "#8A9199"), dash: "" },
    { key: "keep", name: "Keep your price", color: themeColor("--chart-keep", "#2F4B6E"), dash: "" },
    { key: "raise", name: "Raise your price", color: themeColor("--chart-raise", "#1F5E5B"), dash: "" }
  ];

  function drawChart(f) {
    var wrap = el("div", { class: "fc-chart" });

    var legend = el("ul", { class: "fc-legend", "aria-label": "Chart key" });
    SERIES.forEach(function (s) {
      var li = el("li");
      var key = el("span", { class: "fc-key" });
      key.style.background = s.color;
      li.appendChild(key);
      li.appendChild(document.createTextNode(s.name));
      legend.appendChild(li);
    });
    wrap.appendChild(legend);

    var months = f.history.map(function (r) { return r.month; }).concat(f.keep.map(function (r) { return r.month; }));
    var nH = f.history.length, n = months.length;
    var W = 640, H = 260, L = 52, R = 112, T = 14, B = 30;
    var all = f.history.concat(f.keep, f.raise).map(function (r) { return r.profit; });
    var max = Math.max.apply(null, all), min = Math.min(0, Math.min.apply(null, all));
    var stepRaw = (max - min) / 4, mag = Math.pow(10, Math.floor(Math.log10(stepRaw || 1)));
    var step = [1, 2, 2.5, 5, 10].map(function (m) { return m * mag; }).filter(function (s) { return s >= stepRaw; })[0];
    max = Math.ceil(max / step) * step; min = Math.floor(min / step) * step;
    function x(i) { return L + (W - L - R) * (n > 1 ? i / (n - 1) : 0); }
    function y(v) { return T + (H - T - B) * (1 - (v - min) / (max - min || 1)); }

    var chart = svg("svg", { viewBox: "0 0 " + W + " " + H, class: "fc-svg", role: "img", tabindex: "0",
      "aria-label": "Monthly gross profit. Past sales, then 6 months ahead if you keep your price or raise it. Use left and right arrows to read each month." });

    // grid and y labels
    for (var v = min; v <= max + step / 2; v += step) {
      chart.appendChild(svg("line", { x1: L, x2: W - R, y1: y(v), y2: y(v), class: v === 0 ? "fc-zero" : "fc-grid" }));
      var t = svg("text", { x: L - 8, y: y(v) + 4, class: "fc-axis", "text-anchor": "end" });
      t.textContent = moneyShort(v);
      chart.appendChild(t);
    }
    // forecast zone
    chart.appendChild(svg("rect", { x: x(nH - 1), y: T, width: x(n - 1) - x(nH - 1), height: H - T - B, class: "fc-zone" }));
    var zl = svg("text", { x: x(nH - 1) + 6, y: T + 12, class: "fc-axis" });
    zl.textContent = "Forecast";
    chart.appendChild(zl);
    // x labels: every 3rd month plus the last
    months.forEach(function (m, i) {
      if (i % 3 !== 0 && i !== n - 1) return;
      var tx = svg("text", { x: x(i), y: H - 8, class: "fc-axis", "text-anchor": "middle" });
      tx.textContent = monthLabel(m);
      chart.appendChild(tx);
    });

    function path(points) {
      return points.map(function (pt, i) { return (i ? "L" : "M") + pt[0].toFixed(1) + " " + pt[1].toFixed(1); }).join(" ");
    }
    var lastH = [x(nH - 1), y(f.history[nH - 1].profit)];
    var lines = {
      history: f.history.map(function (r, i) { return [x(i), y(r.profit)]; }),
      keep: [lastH].concat(f.keep.map(function (r, i) { return [x(nH + i), y(r.profit)]; })),
      raise: [lastH].concat(f.raise.map(function (r, i) { return [x(nH + i), y(r.profit)]; }))
    };
    SERIES.forEach(function (s) {
      chart.appendChild(svg("path", { d: path(lines[s.key]), fill: "none", stroke: s.color, "stroke-width": 2,
        "stroke-linejoin": "round", "stroke-linecap": "round" }));
    });
    // direct end labels for the two forecasts, nudged apart if they collide
    var ky = lines.keep[lines.keep.length - 1][1], ry = lines.raise[lines.raise.length - 1][1];
    if (Math.abs(ky - ry) < 14) { var mid = (ky + ry) / 2; ky = mid + (ky <= ry ? -7 : 7); ry = mid + (ry < ky ? -7 : 7); }
    [["keep", ky], ["raise", ry]].forEach(function (pair) {
      var s = SERIES.filter(function (q) { return q.key === pair[0]; })[0];
      var lbl = svg("text", { x: W - R + 8, y: pair[1] + 4, class: "fc-label" });
      lbl.textContent = s.name.replace("your ", "");
      chart.appendChild(lbl);
    });

    // hover: crosshair + one tooltip for every series at that month
    var hair = svg("line", { y1: T, y2: H - B, class: "fc-hair", visibility: "hidden" });
    chart.appendChild(hair);
    var dots = SERIES.map(function (s) {
      var d = svg("circle", { r: 4.5, fill: s.color, stroke: "#fff", "stroke-width": 2, visibility: "hidden" });
      chart.appendChild(d);
      return d;
    });
    var hit = svg("rect", { x: L, y: T, width: W - L - R, height: H - T - B, fill: "transparent" });
    chart.appendChild(hit);

    var tip = el("div", { class: "fc-tip", role: "status" });
    tip.hidden = true;
    var current = -1;

    function show(i) {
      current = i;
      var px = x(i);
      hair.setAttribute("x1", px); hair.setAttribute("x2", px); hair.setAttribute("visibility", "visible");
      tip.textContent = "";
      tip.appendChild(el("p", { class: "fc-tip-month" }, monthLabel(months[i]) + (i >= nH ? " (forecast)" : "")));
      SERIES.forEach(function (s, si) {
        var row = null;
        if (s.key === "history" && i < nH) row = f.history[i];
        if (s.key !== "history" && i >= nH) row = f[s.key][i - nH];
        if (!row) { dots[si].setAttribute("visibility", "hidden"); return; }
        dots[si].setAttribute("cx", px); dots[si].setAttribute("cy", y(row.profit)); dots[si].setAttribute("visibility", "visible");
        var line = el("p", { class: "fc-tip-row" });
        var k = el("span", { class: "fc-tip-key" }); k.style.background = s.color;
        line.appendChild(k);
        line.appendChild(el("strong", {}, money(row.profit)));
        line.appendChild(el("span", {}, " " + s.name + " · " + Math.round(row.units).toLocaleString("en-US") + " units"));
        tip.appendChild(line);
      });
      tip.hidden = false;
      var box = chart.getBoundingClientRect();
      var left = px / W * box.width;
      // sit beside the crosshair, on the side with more room
      var tipW = 200;
      tip.style.left = (left > box.width / 2 ? Math.max(0, left - tipW - 12) : Math.min(box.width - tipW, left + 12)) + "px";
    }
    function hide() {
      hair.setAttribute("visibility", "hidden");
      dots.forEach(function (d) { d.setAttribute("visibility", "hidden"); });
      tip.hidden = true;
    }
    hit.addEventListener("pointermove", function (e) {
      var box = chart.getBoundingClientRect();
      var vx = (e.clientX - box.left) / box.width * W;
      show(Math.max(0, Math.min(n - 1, Math.round((vx - L) / (W - L - R) * (n - 1)))));
    });
    hit.addEventListener("pointerleave", hide);
    chart.addEventListener("focus", function () { show(current < 0 ? nH - 1 : current); });
    chart.addEventListener("blur", hide);
    chart.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight") { e.preventDefault(); show(Math.min(n - 1, current + 1)); }
      if (e.key === "ArrowLeft") { e.preventDefault(); show(Math.max(0, current - 1)); }
    });

    var stage = el("div", { class: "fc-stage" });
    stage.appendChild(chart);
    stage.appendChild(tip);
    wrap.appendChild(el("p", { class: "fc-chart-title" }, "Gross profit each month (sales minus product cost and duty)"));
    wrap.appendChild(stage);

    // table view: every number without hovering
    var details = el("details", { class: "fc-table" });
    details.appendChild(el("summary", {}, "See the numbers as a table"));
    var table = el("table");
    var thead = el("thead"), hr = el("tr");
    ["Month", "Past: units", "Past: gross profit", "Keep price: units", "Keep price: gross profit", "Raise price: units", "Raise price: gross profit"]
      .forEach(function (h) { hr.appendChild(el("th", { scope: "col" }, h)); });
    thead.appendChild(hr); table.appendChild(thead);
    var tbody = el("tbody");
    months.forEach(function (m, i) {
      var tr = el("tr");
      tr.appendChild(el("th", { scope: "row" }, monthLabel(m)));
      var hRow = i < nH ? f.history[i] : null, k = i >= nH ? f.keep[i - nH] : null, r = i >= nH ? f.raise[i - nH] : null;
      [hRow && Math.round(hRow.units).toLocaleString("en-US"), hRow && money(hRow.profit),
       k && Math.round(k.units).toLocaleString("en-US"), k && money(k.profit),
       r && Math.round(r.units).toLocaleString("en-US"), r && money(r.profit)]
        .forEach(function (c) { tr.appendChild(el("td", {}, c || "–")); });
      tbody.appendChild(tr);
    });
    table.appendChild(tbody);
    details.appendChild(table);
    wrap.appendChild(details);
    return wrap;
  }

  // ---------- The panel inside the pricing plan ----------
  function render(p, way, profile) {
    var root = el("div", { class: "fc" });
    root.appendChild(el("h4", { class: "fc-title" }, "Forecast this plan with your sales history"));
    root.appendChild(el("p", { class: "fc-intro" }, "Add your past monthly sales. Landit follows your trend and seasons, then shows the next 6 months two ways: keep your price, or raise it."));

    // Step 1: data
    var data = el("div", { class: "fc-data" });
    var fileId = "fc-file-" + p.id;
    var fileLabel = el("label", { for: fileId, class: "fc-file-label" }, "Upload sales history (CSV)");
    var file = el("input", { type: "file", id: fileId, accept: ".csv,text/csv", class: "fc-file" });
    data.appendChild(fileLabel);
    data.appendChild(file);
    var useSample = el("button", { type: "button", class: "fc-sample" }, "Use sample sales history");
    data.appendChild(useSample);
    var template = el("a", { class: "fc-template", download: "landit-sales-template.csv" }, "Download the template");
    template.href = URL.createObjectURL(new Blob([toCsv(sampleHistory(p))], { type: "text/csv" }));
    data.appendChild(template);
    root.appendChild(data);
    root.appendChild(el("p", { class: "fc-hint" }, "Columns: month (like 2026-03), units sold, average price per unit. Your file stays in this browser and is never uploaded."));
    var status = el("p", { class: "fc-status", role: "status" });
    root.appendChild(status);

    // Step 2: assumptions
    var form = el("form", { class: "fc-inputs", novalidate: "" });
    function numField(id, label, value, hint) {
      var f = el("div", { class: "field" });
      f.appendChild(el("label", { for: id }, label));
      var i = el("input", { type: "text", inputmode: "decimal", id: id, autocomplete: "off" });
      i.value = value;
      if (hint) { i.setAttribute("aria-describedby", id + "-hint"); }
      f.appendChild(i);
      if (hint) f.appendChild(el("span", { class: "hint", id: id + "-hint" }, hint));
      f.appendChild(el("span", { class: "field-error", id: id + "-error" }));
      return f;
    }
    var unitCost = profile ? profile.unitCost : p.economics.unitCost;
    form.appendChild(numField("fc-rise-" + p.id, "Price rise per unit ($)", way.priceRise, "From this plan. Change it to test other prices."));
    form.appendChild(numField("fc-cost-" + p.id, "Your cost per unit ($)", unitCost, profile ? "From your import details." : "Sample cost. Add your import details above to use yours."));
    form.appendChild(numField("fc-sens-" + p.id, "Price sensitivity", p.economics.sensitivity,
      "1 means a 1% price rise loses 1% of sales. Sample guess."));
    form.addEventListener("submit", function (e) { e.preventDefault(); });
    root.appendChild(form);

    var out = el("div", { class: "fc-out" });
    root.appendChild(out);

    function readInputs() {
      var ok = true, vals = {};
      [["fc-rise-", "rise", 0, "Enter a price rise of 0 or more."],
       ["fc-cost-", "unitCost", 0.01, "Enter a cost above 0."],
       ["fc-sens-", "sensitivity", 0, "Enter 0 or more, like 1."]].forEach(function (r) {
        var input = form.querySelector("#" + r[0] + p.id);
        var err = form.querySelector("#" + r[0] + p.id + "-error");
        var v = Number(input.value.replace(/[$,\s]/g, ""));
        if (input.value.trim() === "" || !isFinite(v) || v < r[2]) {
          err.textContent = r[3]; input.setAttribute("aria-invalid", "true"); ok = false;
        } else {
          err.textContent = ""; input.removeAttribute("aria-invalid"); vals[r[1]] = v;
        }
      });
      return ok ? vals : null;
    }

    function update() {
      out.textContent = "";
      var rows = histories[p.id];
      if (!rows) return;
      var inputs = readInputs();
      if (!inputs) { out.appendChild(el("p", { class: "fc-status fc-error" }, "Fix the numbers above to see the forecast.")); return; }
      var f = forecast(p, rows, inputs);
      var t = f.totals;
      var diff = t.raise.profit - t.keep.profit;

      var tiles = el("div", { class: "fc-tiles" });
      [["keep", "Keep your price", price(f.lastPrice)], ["raise", "Raise your price", price(f.newPrice)]].forEach(function (c) {
        var tile = el("div", { class: "fc-tile fc-tile-" + c[0] });
        tile.appendChild(el("p", { class: "fc-tile-name" }, c[1] + " (" + c[2] + ")"));
        tile.appendChild(el("p", { class: "fc-tile-big" }, money(t[c[0]].profit)));
        tile.appendChild(el("p", { class: "fc-tile-sub" }, "gross profit, next 6 months"));
        tile.appendChild(el("p", { class: "fc-tile-sub" }, Math.round(t[c[0]].units).toLocaleString("en-US") + " units · " + money(t[c[0]].revenue) + " sales"));
        tiles.appendChild(tile);
      });
      out.appendChild(tiles);

      var verdict = el("p", { class: "fc-verdict" });
      verdict.textContent = (diff >= 0
        ? "Raising your price by " + price(inputs.rise) + " keeps about " + money(diff) + " more gross profit over 6 months"
        : "Raising your price by " + price(inputs.rise) + " keeps about " + money(-diff) + " less gross profit over 6 months") +
        ", with about " + Math.round(f.drop * 100) + "% fewer units sold.";
      out.appendChild(verdict);
      out.appendChild(el("p", { class: "fc-note" }, "At your current volume, the new rate alone adds about " + money(f.tariffHit) + " in duty over 6 months."));

      out.appendChild(drawChart(f));
      out.appendChild(el("p", { class: "hub-note" }, "Forecast follows the trend of your last 12 months and, with 12 or more months, repeats last year\u2019s seasonal ups and downs. It assumes the new rate applies from the first forecast month. Sample rates and sensitivity: a guide, not a promise."));
    }

    form.addEventListener("input", update);

    useSample.addEventListener("click", function () {
      histories[p.id] = sampleHistory(p);
      status.className = "fc-status";
      status.textContent = "Using 18 months of sample sales history.";
      file.value = "";
      update();
    });

    file.addEventListener("change", function () {
      var chosen = file.files && file.files[0];
      if (!chosen) return;
      if (chosen.size > 1024 * 1024) { status.className = "fc-status fc-error"; status.textContent = "That file is over 1 MB. Use a CSV of monthly totals."; return; }
      var reader = new FileReader();
      reader.onload = function () {
        var res = parseCsv(String(reader.result));
        if (res.error) {
          status.className = "fc-status fc-error";
          status.textContent = res.error;
          return;
        }
        histories[p.id] = res.rows;
        status.className = "fc-status";
        status.textContent = "Read " + res.rows.length + " months from " + chosen.name + ", " +
          monthLabel(res.rows[0].month) + " to " + monthLabel(res.rows[res.rows.length - 1].month) + ".";
        update();
      };
      reader.onerror = function () { status.className = "fc-status fc-error"; status.textContent = "That file could not be read. Try saving it again as CSV."; };
      reader.readAsText(chosen);
    });

    if (histories[p.id]) {
      status.textContent = "Using the sales history you added earlier.";
      update();
    }
    return root;
  }

  window.LanditForecast = { render: render };
})();
