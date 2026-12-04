// Business dashboard: #/dashboard?view=overview|products|exposure|forecast|plans
// Uses: LanditData (CSV + storage), LanditSampleCompany, LanditForecastModel, LanditPlans,
// LanditCharts, LanditHTS. Everything stays in this browser.
(function () {
  var VIEWS = [
    { id: "overview", label: "Overview" },
    { id: "products", label: "Products" },
    { id: "exposure", label: "Regulatory exposure" },
    { id: "forecast", label: "Forecast" },
    { id: "plans", label: "Plans" }
  ];
  var state = { forecastSku: "all", horizon: 12, uploadNotes: null };
  var D, P, F, C, H;

  function el(tag, attrs, text) {
    var n = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (attrs[k] === false || attrs[k] == null) return;
      n.setAttribute(k, attrs[k] === true ? "" : attrs[k]);
    });
    if (text != null) n.textContent = text;
    return n;
  }
  function digits(s) { return String(s || "").replace(/\D/g, ""); }
  function money(n) { return P.money(n); }
  function moneyAxis(n) { return "$" + C.compact(n); }
  function monthLabel(m, short) { return F.monthLabel(m, true); }

  function sourceLink(id) {
    var s = window.LanditContent && window.LanditContent.sources[id];
    var wrap = el("span", { class: "source" });
    if (!s) { wrap.appendChild(el("span", { class: "todo" }, "TODO: verify (source missing)")); return wrap; }
    var a = el("a", { href: s.url, target: "_blank", rel: "noopener noreferrer" }, s.label);
    a.appendChild(el("span", { class: "visually-hidden" }, " (opens in a new tab)"));
    wrap.appendChild(a);
    wrap.appendChild(el("span", { class: "source-agency" }, " · " + s.agency));
    if (!s.verified) wrap.appendChild(el("span", { class: "todo" }, "TODO: verify"));
    return wrap;
  }
  function tag(kind) {
    return kind === "sample"
      ? el("span", { class: "sample-tag tag-inline" }, "Sample scenario")
      : el("span", { class: "whatif-tag" }, "Your what-if");
  }

  // ---------- data ----------

  function allScenarios() {
    return P.sampleScenarios().concat(D.loadScenarios().map(function (s) { s.kind = "whatif"; return s; }));
  }
  function categoryOf(sku) {
    var c = H.categoriesFor(digits(sku.hts));
    return c.length ? c[0] : null;
  }
  function dutyOf(sku) {
    var row = H.lookup(digits(sku.hts));
    if (!row) return { text: null, row: null };
    var r = H.generalRate(row);
    return { text: r.verified ? r.text : null, row: row };
  }
  // Section 301 (China) for one SKU, only when its origin is China.
  function s301Cell(sku) {
    var td = el("td");
    if (String(sku.origin).trim().toLowerCase() !== "china") { td.appendChild(el("span", { class: "cell-sub" }, "Only applies to goods from China")); return td; }
    var row = H.lookup(digits(sku.hts));
    var info = row && H.section301(row);
    if (!info) { td.appendChild(el("span", { class: "cell-sub" }, "Code not in Landit's data")); return td; }
    if (!info.lists.length) td.appendChild(el("span", { class: "cell-sub" }, "Not on a list"));
    info.lists.forEach(function (a) {
      td.appendChild(el("span", { class: "cell-line" }, (a.scope === "some" ? "Maybe: " : "") + a.name + " " + (a.rate || "")));
    });
    if (info.exclusions.length) td.appendChild(el("span", { class: "cell-sub" }, "Some products excluded until " + P.niceDate(P.parseDate(info.exclusions[0].until))));
    return td;
  }
  function exposures(skus, scenarios) {
    var out = [];
    skus.forEach(function (sku) {
      scenarios.forEach(function (s) {
        if (P.matches(s, sku)) out.push({ sku: sku, scenario: s, impact: P.impact(sku, s) });
      });
    });
    return out;
  }

  // ---------- page ----------

  function render(container, params) {
    D = window.LanditData; P = window.LanditPlans; F = window.LanditForecastModel; C = window.LanditCharts; H = window.LanditHTS;
    var view = (params && params.get("view")) || "overview";
    if (!VIEWS.some(function (v) { return v.id === view; })) view = "overview";
    container.textContent = "";
    var wrap = el("div", { class: "dash" });
    container.appendChild(wrap);

    wrap.appendChild(el("p", { class: "eyebrow" }, "Dashboard"));
    wrap.appendChild(el("h1", { class: "query", id: "dash-heading", tabindex: "-1" }, "How tariff changes hit your business"));
    wrap.appendChild(el("p", { class: "lead dash-lead" }, "Upload your sales history to see which products a tariff or rule change touches, what it could cost you, and what you could do about it."));

    var dataset = D.load();
    wrap.appendChild(dataBar(dataset));
    if (!dataset || !dataset.rows || !dataset.rows.length) return;

    var nav = el("nav", { class: "tabs dash-tabs", "aria-label": "Dashboard sections" });
    VIEWS.forEach(function (v) {
      var a = el("a", { href: "#/dashboard?view=" + v.id }, v.label);
      if (v.id === view) a.setAttribute("aria-current", "page");
      nav.appendChild(a);
    });
    wrap.appendChild(nav);

    var rows = dataset.rows;
    var skus = P.summarise(rows);
    var scenarios = allScenarios();
    var exp = exposures(skus, scenarios);
    var panel = el("section", { class: "dash-panel", "aria-label": VIEWS.filter(function (v) { return v.id === view; })[0].label });
    wrap.appendChild(panel);
    if (view === "overview") overview(panel, rows, skus, exp);
    if (view === "products") products(panel, skus, exp);
    if (view === "exposure") exposure(panel, skus, exp, container, params);
    if (view === "forecast") forecast(panel, rows, skus, exp, container, params);
    if (view === "plans") plans(panel, skus, exp);
  }

  function rerender(container, params) { render(container, params); }

  // ---------- data bar: upload, template, sample, remove ----------

  function dataBar(dataset) {
    var box = el("section", { class: "dash-data", "aria-labelledby": "data-heading" });
    box.appendChild(el("h2", { class: "label", id: "data-heading" }, "Your data"));
    var status = el("p", { class: "dash-status" });
    if (dataset && dataset.rows && dataset.rows.length) {
      var months = dataset.rows.map(function (r) { return r.month; }).sort();
      var skuCount = Object.keys(dataset.rows.reduce(function (o, r) { o[r.sku] = 1; return o; }, {})).length;
      if (dataset.source === "sample") status.appendChild(el("span", { class: "sample-tag tag-inline" }, "Sample / illustrative data"));
      status.appendChild(document.createTextNode((dataset.name || dataset.fileName || "Your upload") + " · " + skuCount + " SKUs · " +
        dataset.rows.length.toLocaleString("en-US") + " rows · " + monthLabel(months[0]) + " to " + monthLabel(months[months.length - 1])));
    } else {
      status.textContent = "No data yet. Upload a CSV of your monthly sales by SKU, or load the sample company to try it.";
    }
    box.appendChild(status);

    var actions = el("div", { class: "dash-actions" });
    var fileId = "dash-file";
    var file = el("input", { type: "file", id: fileId, accept: ".csv,text/csv", class: "visually-hidden" });
    var upload = el("label", { for: fileId, class: "primary" }, dataset ? "Upload a new CSV" : "Upload CSV");
    upload.setAttribute("tabindex", "0");
    upload.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); file.click(); } });
    actions.appendChild(file);
    actions.appendChild(upload);
    var sample = el("button", { type: "button", class: "ghost-button" }, "Load sample company");
    actions.appendChild(sample);
    var tpl = el("button", { type: "button", class: "link-button" }, "Download the CSV template");
    actions.appendChild(tpl);
    if (dataset) {
      var dl = el("button", { type: "button", class: "link-button" }, "Download my data");
      actions.appendChild(dl);
      dl.addEventListener("click", function () { D.download("landit-data.csv", D.toCSV(dataset.rows)); });
      var rm = el("button", { type: "button", class: "link-button danger-link" }, "Remove my data");
      actions.appendChild(rm);
      rm.addEventListener("click", function () {
        if (!confirm("Remove your data and what-if scenarios from this browser?")) return;
        D.clear(); go("overview");
      });
    }
    box.appendChild(actions);

    var msg = el("div", { class: "dash-errors", role: "alert" });
    box.appendChild(msg);
    if (state.uploadNotes) {     // problems from the last upload, kept after the page redraws
      msg.appendChild(el("p", { class: "dash-error-title" }, "Some rows were skipped:"));
      var nl = el("ul");
      state.uploadNotes.forEach(function (e) { nl.appendChild(el("li", {}, e)); });
      msg.appendChild(nl);
      state.uploadNotes = null;
    }

    var columns = el("details", { class: "sources dash-columns" });
    columns.appendChild(el("summary", {}, "CSV columns"));
    var ul = el("ul");
    D.COLUMNS.forEach(function (c) { var li = el("li"); li.appendChild(el("code", {}, c.header)); li.appendChild(document.createTextNode(" · " + c.label + (c.optional ? " (optional)" : ""))); ul.appendChild(li); });
    columns.appendChild(ul);
    columns.appendChild(el("p", { class: "hub-note" }, "One row per SKU per month. Duty changes are applied to the FOB cost."));
    box.appendChild(columns);

    box.appendChild(el("p", { class: "privacy-note" }, "Your data stays in this browser. It's saved in this device's local storage so it's here next time, and it's never uploaded to Landit or anyone else. Remove it any time."));

    tpl.addEventListener("click", function () { D.download("landit-sales-template.csv", D.templateCSV()); });
    sample.addEventListener("click", function () {
      state.uploadNotes = null;
      D.save(window.LanditSampleCompany.generate());
      go("overview");
    });
    file.addEventListener("change", function () {
      var f = file.files[0];
      if (!f) return;
      msg.textContent = "";
      if (f.size > 5 * 1024 * 1024) { msg.appendChild(el("p", {}, "That file is over 5 MB. Upload monthly totals per SKU.")); return; }
      var reader = new FileReader();
      reader.onload = function () {
        var res = D.parse(reader.result);
        if (res.errors.length) {
          msg.appendChild(el("p", { class: "dash-error-title" }, res.rows.length ? "Some rows were skipped:" : "We couldn't read that file:"));
          var list = el("ul");
          res.errors.forEach(function (e) { list.appendChild(el("li", {}, e)); });
          msg.appendChild(list);
        }
        if (!res.rows.length) return;
        var ok = D.save({ source: "upload", fileName: f.name, rows: res.rows, savedAt: new Date().toISOString() });
        if (!ok) msg.appendChild(el("p", {}, "Your browser wouldn't save the file, so it will be gone when you close the page."));
        state.uploadNotes = res.errors.length ? res.errors : null;
        go("overview");
      };
      reader.onerror = function () { msg.appendChild(el("p", {}, "That file couldn't be read. Try saving it again as CSV.")); };
      reader.readAsText(f);
    });
    return box;
  }

  function go(view) {
    var target = "#/dashboard?view=" + view;
    if (location.hash === target) render(document.getElementById("dashboard-view"), new URLSearchParams("view=" + view));
    else location.hash = target;
  }

  // ---------- Overview ----------

  function overview(panel, rows, skus, exp) {
    var series = F.monthlySeries(rows);
    var last12 = series.slice(-12), prev12 = series.length >= 24 ? series.slice(-24, -12) : null;
    function totals(s) {
      var u = F.sum(s.map(function (p) { return p.units; })), r = F.sum(s.map(function (p) { return p.revenue; })), l = F.sum(s.map(function (p) { return p.landedTotal; }));
      return { units: u, revenue: r, landed: u ? l / u : 0, margin: r ? (r - l) / r : 0 };
    }
    var now = totals(last12), before = prev12 ? totals(prev12) : null;

    var tiles = el("div", { class: "stat-row" });
    function tile(label, value, delta) {
      var t = el("div", { class: "stat" });
      t.appendChild(el("p", { class: "stat-label" }, label));
      t.appendChild(el("p", { class: "stat-value" }, value));
      if (delta) t.appendChild(el("p", { class: "stat-delta" }, delta));
      tiles.appendChild(t);
    }
    function change(a, b, isPct) {
      if (!before) return null;
      if (isPct) { var d = (a - b) * 100; return (d >= 0 ? "+" : "−") + Math.abs(d).toFixed(1) + " pts vs the 12 months before"; }
      var c = b ? (a - b) / b * 100 : 0;
      return (c >= 0 ? "+" : "−") + Math.abs(c).toFixed(1) + "% vs the 12 months before";
    }
    tile("Revenue, last 12 months", money(now.revenue), change(now.revenue, before && before.revenue));
    tile("Units, last 12 months", P.round(now.units), change(now.units, before && before.units));
    tile("Average landed cost per unit", money(now.landed), change(now.landed, before && before.landed));
    tile("Gross margin", P.pct(now.margin), change(now.margin, before && before.margin, true));
    panel.appendChild(tiles);

    var months = series.map(function (p) { return p.month; });
    var c1 = C.cssVar("--chart-1", "#2563A8");
    var grid = el("div", { class: "chart-grid-2" });
    function peak(vals, fmt) { var i = vals.indexOf(Math.max.apply(null, vals)); return monthLabel(months[i]) + " (" + fmt(vals[i]) + ")"; }
    var rev = series.map(function (p) { return p.revenue; });
    grid.appendChild(C.line({ title: "Revenue each month", months: months, labelFor: monthLabel, format: money, axisFormat: moneyAxis,
      series: [{ name: "Revenue", color: c1, values: rev }],
      summary: "From " + money(rev[0]) + " in " + monthLabel(months[0]) + " to " + money(rev[rev.length - 1]) + " in " + monthLabel(months[months.length - 1]) + ". Highest: " + peak(rev, money) + "." }));
    var units = series.map(function (p) { return p.units; });
    grid.appendChild(C.line({ title: "Units sold each month", months: months, labelFor: monthLabel,
      series: [{ name: "Units", color: c1, values: units }],
      summary: "Highest: " + peak(units, P.round) + ". Last month: " + P.round(units[units.length - 1]) + " units." }));
    var landed = series.map(function (p) { return p.units ? p.landedTotal / p.units : null; });
    grid.appendChild(C.line({ title: "Average landed cost per unit", months: months, labelFor: monthLabel, format: money, axisFormat: function (v) { return "$" + v.toFixed(v < 10 ? 1 : 0); },
      series: [{ name: "Landed cost per unit", color: c1, values: landed }],
      summary: "A mix of all SKUs, weighted by units sold. Last month: " + money(landed[landed.length - 1]) + "." }));
    var margin = series.map(function (p) { return p.revenue ? (p.revenue - p.landedTotal) / p.revenue * 100 : null; });
    grid.appendChild(C.line({ title: "Gross margin each month", months: months, labelFor: monthLabel,
      format: function (v) { return v.toFixed(1) + "%"; }, axisFormat: function (v) { return v.toFixed(0) + "%"; },
      series: [{ name: "Gross margin", color: c1, values: margin }],
      summary: "Revenue minus landed cost, as a share of revenue. Last month: " + margin[margin.length - 1].toFixed(1) + "%." }));
    panel.appendChild(grid);

    var top = skus.slice().sort(function (a, b) { return b.revenue12 - a.revenue12; });
    panel.appendChild(C.bars({ title: "Top SKUs by revenue, last 12 months", format: money,
      items: top.map(function (s) { return { label: s.product, sub: s.sku + " · margin " + P.pct(s.margin), value: s.revenue12 }; }) }));

    if (exp.length) {
      var note = el("p", { class: "dash-callout" });
      var skusHit = {}; exp.forEach(function (e) { skusHit[e.sku.sku] = 1; });
      note.appendChild(document.createTextNode(Object.keys(skusHit).length + " of your " + skus.length + " SKUs are touched by a tariff scenario. "));
      var a = el("a", { href: "#/dashboard?view=exposure", class: "arrow-link" });
      a.appendChild(document.createTextNode("See regulatory exposure "));
      a.appendChild(el("span", { "aria-hidden": "true" }, "⟶"));
      note.appendChild(a);
      panel.appendChild(note);
    }
  }

  // ---------- Products ----------

  function products(panel, skus, exp) {
    panel.appendChild(el("p", { class: "dash-intro" }, "Each SKU with its official general duty rate from the HTS, the Landit category whose rules apply, and any tariff scenario that touches it."));
    var wrapT = el("div", { class: "table-wrap" });
    var table = el("table", { class: "dash-table" });
    var head = el("tr");
    ["SKU", "Product", "HTS code", "Origin", "General duty", "Section 301 (China)", "Rules to review", "Exposure", ""].forEach(function (h) { head.appendChild(el("th", { scope: "col" }, h)); });
    var thead = el("thead"); thead.appendChild(head); table.appendChild(thead);
    var tbody = el("tbody");
    var entries = (window.LanditContent && window.LanditContent.entries) || [];
    var cats = (window.LanditContent && window.LanditContent.categories) || [];
    skus.forEach(function (s) {
      var tr = el("tr");
      tr.appendChild(el("th", { scope: "row" }, s.sku));
      tr.appendChild(el("td", {}, s.product));
      var htsTd = el("td", { class: "num" });
      htsTd.appendChild(el("a", { href: "#/hts/" + s.hts }, s.hts));
      tr.appendChild(htsTd);
      tr.appendChild(el("td", {}, s.origin));
      var duty = dutyOf(s);
      var dTd = el("td");
      if (duty.text) dTd.textContent = duty.text;
      else { dTd.appendChild(el("span", { class: "rate-missing" }, "Rate not verified")); dTd.appendChild(el("span", { class: "todo" }, "TODO: verify")); }
      tr.appendChild(dTd);
      tr.appendChild(s301Cell(s));
      var cat = categoryOf(s);
      var cTd = el("td");
      if (cat) {
        var c = cats.filter(function (x) { return x.id === cat.id; })[0];
        var reqs = entries.filter(function (e) { return e.category === cat.id; }).reduce(function (n, e) { return n + e.requirements.length; }, 0);
        cTd.appendChild(el("span", { class: "cat-chip", style: "--accent: var(--accent-" + cat.id + ")" }, c ? c.label : cat.id));
        cTd.appendChild(el("span", { class: "cell-sub" }, reqs + " requirements, status not tracked"));
      } else cTd.appendChild(el("span", { class: "cell-sub" }, "Not in a Landit category yet"));
      tr.appendChild(cTd);
      var hits = exp.filter(function (e) { return e.sku.sku === s.sku; });
      var eTd = el("td");
      if (hits.length) hits.forEach(function (h) {
        var line = el("span", { class: "cell-line" });
        line.appendChild(tag(h.scenario.kind));
        line.appendChild(document.createTextNode(" +" + h.scenario.points + " pts, " + money(h.impact.monthly) + "/mo"));
        eTd.appendChild(line);
      });
      else eTd.appendChild(el("span", { class: "cell-sub" }, "None found"));
      tr.appendChild(eTd);
      var lTd = el("td");
      var a = el("a", { href: "#/hts/" + s.hts, class: "arrow-link" });
      a.appendChild(document.createTextNode("Rules "));
      a.appendChild(el("span", { "aria-hidden": "true" }, "⟶"));
      lTd.appendChild(a);
      tr.appendChild(lTd);
      tbody.appendChild(tr);
    });
    table.appendChild(tbody);
    wrapT.appendChild(table);
    panel.appendChild(wrapT);
    panel.appendChild(el("p", { class: "hub-note" }, "General duty is the official HTS column 1 general rate (" + (H.source().releaseTitle || "") + "). Section 301 is the extra China tariff on top of it, from the same schedule's Chapter 99; open a code for the list, heading and notice. Your landed costs come from your own file, so check they include it. Landit doesn't track whether each requirement is met yet."));
    var s301src = H.section301(H.lookup("8518") || {});
    var fresh = el("p", { class: "hub-note" });
    if (s301src) {
      fresh.appendChild(document.createTextNode("Section 301 lists last updated: " + (s301src.source.releaseTitle || s301src.source.release) + ", in effect from " + P.niceDate(P.parseDate(s301src.source.releaseStart)) + ". Copied " + P.niceDate(P.parseDate(s301src.source.fetched)) + ". "));
    }
    fresh.appendChild(document.createTextNode("Other extra duties may also apply. Confirm with your customs broker. "));
    fresh.appendChild(sourceLink("cbp-trade-remedies"));
    panel.appendChild(fresh);
  }

  // ---------- Regulatory exposure ----------

  function exposure(panel, skus, exp, container, params) {
    var note = el("p", { class: "dash-intro" });
    note.appendChild(el("span", { class: "sample-tag tag-inline" }, "Sample scenario"));
    note.appendChild(document.createTextNode(" Sample scenarios come from Landit's illustrative tariff notices. They are not real rule changes: rates and dates are made up. Add your own what-if below to model a real change you've heard about."));
    panel.appendChild(note);

    if (!exp.length) {
      panel.appendChild(el("p", { class: "dash-empty" }, "None of your SKUs match a scenario yet. Add a what-if below."));
    } else {
      var total = F.sum(exp.map(function (e) { return e.impact.monthly; }));
      var tiles = el("div", { class: "stat-row" });
      [["Estimated extra landed cost a month", money(total)], ["SKUs touched", String(Object.keys(exp.reduce(function (o, e) { o[e.sku.sku] = 1; return o; }, {})).length) + " of " + skus.length], ["Scenarios matched", String(exp.length)]]
        .forEach(function (t) { var d = el("div", { class: "stat" }); d.appendChild(el("p", { class: "stat-label" }, t[0])); d.appendChild(el("p", { class: "stat-value" }, t[1])); tiles.appendChild(d); });
      panel.appendChild(tiles);

      var wrapT = el("div", { class: "table-wrap" });
      var table = el("table", { class: "dash-table" });
      var hr = el("tr");
      ["SKU", "Scenario", "Starts", "Change", "Extra duty / unit", "Monthly impact", "Gross margin"].forEach(function (h) { hr.appendChild(el("th", { scope: "col" }, h)); });
      var th = el("thead"); th.appendChild(hr); table.appendChild(th);
      var tb = el("tbody");
      exp.sort(function (a, b) { return b.impact.monthly - a.impact.monthly; }).forEach(function (e) {
        var tr = el("tr");
        var sk = el("th", { scope: "row" }); sk.appendChild(document.createTextNode(e.sku.sku)); sk.appendChild(el("span", { class: "cell-sub" }, e.sku.product)); tr.appendChild(sk);
        var sc = el("td"); sc.appendChild(tag(e.scenario.kind)); sc.appendChild(el("span", { class: "cell-sub" }, e.scenario.title));
        if (e.scenario.link) { var l = el("a", { href: e.scenario.link, class: "cell-sub" }, "See the sample notice"); sc.appendChild(l); }
        tr.appendChild(sc);
        tr.appendChild(el("td", {}, P.niceDate(P.parseDate(e.scenario.effective))));
        tr.appendChild(el("td", { class: "num" }, "+" + e.scenario.points + " pts"));
        tr.appendChild(el("td", { class: "num" }, money(e.impact.extraPerUnit)));
        tr.appendChild(el("td", { class: "num" }, money(e.impact.monthly)));
        tr.appendChild(el("td", { class: "num" }, P.pct(e.impact.marginBefore) + " → " + P.pct(e.impact.marginAfter)));
        tb.appendChild(tr);
      });
      table.appendChild(tb);
      wrapT.appendChild(table);
      panel.appendChild(wrapT);
      var how = el("details", { class: "sources" });
      how.appendChild(el("summary", {}, "How these numbers are worked out"));
      var ul = el("ul");
      ["Extra duty per unit = your FOB cost × the change in percentage points ÷ 100. We assume duty is charged on the FOB value.",
       "Monthly impact = your average units a month over the last 12 months × extra duty per unit.",
       "Gross margin uses your average price over the last 12 months and your average landed cost over the last 3 months."]
        .forEach(function (t) { ul.appendChild(el("li", {}, t)); });
      how.appendChild(ul);
      panel.appendChild(how);
      var go2 = el("p", { class: "more" });
      var a = el("a", { href: "#/dashboard?view=plans", class: "arrow-link" });
      a.appendChild(document.createTextNode("See action plans "));
      a.appendChild(el("span", { "aria-hidden": "true" }, "⟶"));
      go2.appendChild(a);
      panel.appendChild(go2);
    }

    panel.appendChild(whatIfForm(skus, container, params));
  }

  function whatIfForm(skus, container, params) {
    var sec = el("section", { class: "whatif", "aria-labelledby": "whatif-heading" });
    sec.appendChild(el("h2", { class: "section-heading", id: "whatif-heading" }, "Add a what-if"));
    sec.appendChild(el("p", { class: "dash-intro" }, "Model a change you've read about, for example in the Federal Register. Enter it as an increase in percentage points on top of today's rate."));
    var form = el("form", { class: "whatif-form", novalidate: true });
    var grid = el("div", { class: "field-grid" });
    function field(id, label, control, hint) {
      var f = el("div", { class: "field" });
      f.appendChild(el("label", { for: id }, label));
      if (hint) { f.appendChild(el("span", { class: "hint", id: id + "-hint" }, hint)); control.setAttribute("aria-describedby", id + "-hint"); }
      control.id = id;
      f.appendChild(control);
      grid.appendChild(f);
      return control;
    }
    var target = el("select");
    target.appendChild(el("option", { value: "hts" }, "HTS code starting with…"));
    skus.forEach(function (s) { target.appendChild(el("option", { value: "sku:" + s.sku }, s.sku + " · " + s.product)); });
    field("wi-target", "Applies to", target);
    var prefix = field("wi-hts", "HTS code starts with", el("input", { type: "text", inputmode: "numeric", autocomplete: "off", placeholder: "e.g. 6401.92" }), "4 to 10 digits. Leave as is if you picked a SKU.");
    var origin = el("select");
    origin.appendChild(el("option", { value: "" }, "Any country"));
    Object.keys(skus.reduce(function (o, s) { o[s.origin] = 1; return o; }, {})).sort().forEach(function (o) { origin.appendChild(el("option", { value: o }, o)); });
    field("wi-origin", "Country of origin", origin);
    var points = field("wi-points", "Duty change (percentage points)", el("input", { type: "text", inputmode: "decimal", autocomplete: "off", placeholder: "e.g. 10" }), "Use a negative number for a cut.");
    var date = field("wi-date", "Starts on", el("input", { type: "date" }));
    var name = field("wi-name", "Name (optional)", el("input", { type: "text", autocomplete: "off", placeholder: "e.g. Footwear tariff rise" }));
    form.appendChild(grid);
    var actions = el("div", { class: "form-actions" });
    actions.appendChild(el("button", { type: "submit", class: "primary" }, "Add what-if"));
    form.appendChild(actions);
    var msg = el("p", { class: "form-message", role: "status" });
    form.appendChild(msg);
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var t = target.value, pts = Number(points.value.replace(/[%\s]/g, "")), hts = digits(prefix.value);
      var problems = [];
      if (t === "hts" && (hts.length < 4 || hts.length > 10)) problems.push("Enter an HTS code of 4 to 10 digits, or pick a SKU.");
      if (!points.value.trim() || !isFinite(pts) || pts === 0) problems.push("Enter the duty change in percentage points, like 10.");
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date.value)) problems.push("Pick the date the change starts.");
      if (problems.length) { msg.textContent = problems.join(" "); return; }
      var list = D.loadScenarios();
      list.push({
        id: "wi-" + Date.now(), kind: "whatif",
        title: name.value.trim() || ("Duty " + (pts > 0 ? "+" : "") + pts + " pts on " + (t === "hts" ? H.format(hts) : t.slice(4)) + (origin.value ? " from " + origin.value : "")),
        sku: t === "hts" ? null : t.slice(4), htsPrefix: t === "hts" ? hts : null, origin: origin.value || null,
        points: pts, effective: date.value
      });
      D.saveScenarios(list);
      render(container, params);
    });
    sec.appendChild(form);

    var mine = D.loadScenarios();
    if (mine.length) {
      sec.appendChild(el("h3", { class: "label" }, "Your what-ifs"));
      var ul = el("ul", { class: "doclist" });
      mine.forEach(function (s) {
        var li = el("li", { class: "whatif-item" });
        li.appendChild(el("span", { class: "doc-text" }, s.title + " · starts " + P.niceDate(P.parseDate(s.effective))));
        var rm = el("button", { type: "button", class: "link-button" }, "Remove");
        rm.setAttribute("aria-label", "Remove " + s.title);
        rm.addEventListener("click", function () { D.saveScenarios(D.loadScenarios().filter(function (x) { return x.id !== s.id; })); render(container, params); });
        li.appendChild(rm);
        ul.appendChild(li);
      });
      sec.appendChild(ul);
    }
    return sec;
  }

  // ---------- Forecast ----------

  function forecastFor(rows, skus, exp, skuId, horizon) {
    var list = skuId === "all" ? skus : skus.filter(function (s) { return s.sku === skuId; });
    var parts = list.map(function (s) {
      var fc = F.forecastSeries(s.series, horizon);
      var changes = exp.filter(function (e) { return e.sku.sku === s.sku; }).map(function (e) { return { effectiveMonth: e.scenario.effective.slice(0, 7), points: e.scenario.points }; });
      return { sku: s, fc: fc, after: F.applyChanges(fc, changes), changes: changes };
    });
    var months = parts[0].fc.months;
    function add(get) { return months.map(function (_, i) { return F.sum(parts.map(function (p) { return get(p)[i]; })); }); }
    return {
      parts: parts, months: months,
      units: add(function (p) { return p.fc.units; }),
      revenue: add(function (p) { return p.fc.revenue; }),
      gross: add(function (p) { return p.fc.grossProfit; }),
      grossAfter: add(function (p) { return p.after.grossProfit; }),
      extra: add(function (p) { return p.after.extraDuty; })
    };
  }

  function forecast(panel, rows, skus, exp, container, params) {
    var controls = el("form", { class: "dash-controls", "aria-label": "Forecast options" });
    var sel = el("select", { id: "fc-sku" });
    sel.appendChild(el("option", { value: "all" }, "All SKUs"));
    skus.forEach(function (s) { sel.appendChild(el("option", { value: s.sku }, s.sku + " · " + s.product)); });
    sel.value = state.forecastSku;
    var f1 = el("div", { class: "field" }); f1.appendChild(el("label", { for: "fc-sku" }, "Show")); f1.appendChild(sel); controls.appendChild(f1);
    var hz = el("fieldset", { class: "segmented" });
    hz.appendChild(el("legend", {}, "Months ahead"));
    [6, 12].forEach(function (h) {
      var id = "hz-" + h;
      var r = el("input", { type: "radio", name: "horizon", id: id, value: String(h) });
      if (state.horizon === h) r.checked = true;
      hz.appendChild(r); hz.appendChild(el("label", { for: id }, String(h)));
      r.addEventListener("change", function () { state.horizon = h; render(container, params); });
    });
    controls.appendChild(hz);
    sel.addEventListener("change", function () { state.forecastSku = sel.value; render(container, params); });
    panel.appendChild(controls);

    var hist = state.forecastSku === "all" ? F.monthlySeries(rows) : skus.filter(function (s) { return s.sku === state.forecastSku; })[0].series;
    var f = forecastFor(rows, skus, exp, state.forecastSku, state.horizon);
    var shown = hist.slice(-24);
    var months = shown.map(function (p) { return p.month; }).concat(f.months);
    var from = shown.length;
    var c1 = C.cssVar("--chart-1", "#2563A8"), c2 = C.cssVar("--chart-2", "#2F8F5B");
    function joined(histVals, fcVals) { return histVals.concat(fcVals); }

    var grid = el("div", { class: "chart-grid-2" });
    var uTotal = F.sum(f.units), rTotal = F.sum(f.revenue);
    var lastYearUnits = F.sum(hist.slice(-12).map(function (p) { return p.units; }));
    grid.appendChild(C.line({ title: "Units: history and baseline forecast", months: months, labelFor: monthLabel, forecastFrom: from,
      series: [{ name: "Units", color: c1, values: joined(shown.map(function (p) { return p.units; }), f.units), dashFrom: from }],
      summary: "About " + P.round(uTotal) + " units forecast over the next " + state.horizon + " months, against " + P.round(lastYearUnits) + " in the last 12. The dashed part is the forecast." }));
    grid.appendChild(C.line({ title: "Revenue: history and baseline forecast", months: months, labelFor: monthLabel, forecastFrom: from, format: money, axisFormat: moneyAxis,
      series: [{ name: "Revenue", color: c1, values: joined(shown.map(function (p) { return p.revenue; }), f.revenue), dashFrom: from }],
      summary: "About " + money(rTotal) + " of revenue forecast over the next " + state.horizon + " months, at your recent average prices." }));
    panel.appendChild(grid);

    var gBase = F.sum(f.gross), gAfter = F.sum(f.grossAfter);
    var gHist = shown.map(function (p) { return p.revenue - p.landedTotal; });
    var gp = C.line({ wide: true, title: "Gross profit: baseline vs with tariff changes", months: months, labelFor: monthLabel, forecastFrom: from, format: money, axisFormat: moneyAxis, height: 240,
      series: [
        { name: "Baseline", color: c1, values: joined(gHist, f.gross), dashFrom: from },
        { name: "With changes", color: c2, values: joined(gHist.map(function () { return null; }), f.grossAfter) }
      ],
      summary: f.parts.some(function (p) { return p.changes.length; })
        ? "Over the next " + state.horizon + " months: " + money(gBase) + " baseline, " + money(gAfter) + " with the scenarios applied, a difference of " + money(gBase - gAfter) + " in extra duty. Units and prices are held the same in both."
        : "No scenario touches " + (state.forecastSku === "all" ? "your SKUs" : "this SKU") + " in this period, so both lines are the same." });
    panel.appendChild(gp);

    if (f.parts.some(function (p) { return p.changes.length; })) {
      var applied = el("ul", { class: "doclist applied" });
      f.parts.forEach(function (p) {
        exp.filter(function (e) { return e.sku.sku === p.sku.sku; }).forEach(function (e) {
          var li = el("li");
          li.appendChild(tag(e.scenario.kind));
          li.appendChild(document.createTextNode(" " + p.sku.sku + ": +" + e.scenario.points + " pts from " + P.niceDate(P.parseDate(e.scenario.effective)) + " (" + e.scenario.title + ")"));
          applied.appendChild(li);
        });
      });
      panel.appendChild(el("h2", { class: "label" }, "Changes applied in the “with changes” line"));
      panel.appendChild(applied);
    }

    // Method, in plain English
    var method = el("section", { class: "method", "aria-labelledby": "method-heading" });
    method.appendChild(el("h2", { class: "section-heading", id: "method-heading" }, "How this forecast works"));
    var one = f.parts.length === 1 ? f.parts[0].fc.method : null;
    var steps = (one || f.parts[0].fc.method).text.slice();
    if (!one) steps.unshift("Each SKU is forecast on its own, then the forecasts are added up.");
    steps.push("“With changes” keeps the same units and prices and adds each scenario's extra duty to landed cost from its start month.");
    var ol = el("ol", { class: "method-steps" });
    steps.forEach(function (t) { ol.appendChild(el("li", {}, t)); });
    method.appendChild(ol);
    if (one && one.factors) {
      var det = el("details", { class: "chart-table" });
      det.appendChild(el("summary", {}, "Seasonal factors for " + f.parts[0].sku.sku));
      var t = el("table"), hr = el("tr"), vr = el("tr");
      ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"].forEach(function (m, i) {
        hr.appendChild(el("th", { scope: "col" }, m)); vr.appendChild(el("td", {}, one.factors[i].toFixed(2)));
      });
      var th = el("thead"); th.appendChild(hr); t.appendChild(th);
      var tb = el("tbody"); tb.appendChild(vr); t.appendChild(tb);
      det.appendChild(t);
      method.appendChild(det);
      method.appendChild(el("p", { class: "hub-note" }, "Trend: " + (one.trendPerMonth >= 0 ? "+" : "−") + Math.abs(one.trendPerMonth).toFixed(1) + " units a month, fitted on the last " + one.trendMonths + " months."));
    }
    method.appendChild(el("p", { class: "hub-note" }, "A baseline from your own history, not a promise. Swap in a better model later: the method lives in its own module."));
    panel.appendChild(method);
  }

  // ---------- Plans ----------

  function plans(panel, skus, exp) {
    panel.appendChild(el("p", { class: "plans-label" }, "Suggestions based on your data, not legal or financial advice."));
    if (!exp.length) {
      panel.appendChild(el("p", { class: "dash-empty" }, "No SKU is touched by a scenario yet. Add a what-if under Regulatory exposure."));
      return;
    }
    exp.forEach(function (e) {
      var fc = F.forecastSeries(e.sku.series, 18);
      var plan = P.plan(e.sku, e.scenario, fc, (categoryOf(e.sku) || {}).id);
      var card = el("article", { class: "plan", "aria-labelledby": "plan-" + e.sku.sku + "-" + e.scenario.id });
      var head = el("div", { class: "plan-head" });
      head.appendChild(tag(e.scenario.kind));
      head.appendChild(el("h2", { class: "plan-title", id: "plan-" + e.sku.sku + "-" + e.scenario.id }, e.sku.product + " · " + e.sku.sku));
      card.appendChild(head);
      card.appendChild(el("p", { class: "plan-headline" }, plan.headline));
      if (e.scenario.kind === "sample") card.appendChild(el("p", { class: "cell-sub" }, "Based on a sample scenario (“" + e.scenario.title + "”). The change and its date are made up."));

      var ol = el("ol", { class: "plan-steps" });
      plan.steps.forEach(function (s) {
        var li = el("li");
        li.appendChild(el("h3", {}, s.title));
        li.appendChild(el("p", {}, s.text));
        var det = el("details", { class: "sources" });
        det.appendChild(el("summary", {}, "Show the math"));
        var ul = el("ul", { class: "math" });
        s.math.forEach(function (m) { ul.appendChild(el("li", {}, m)); });
        det.appendChild(ul);
        li.appendChild(det);
        if (s.source) li.appendChild(sourceLink(s.source));
        ol.appendChild(li);
      });
      card.appendChild(ol);

      card.appendChild(el("h3", { class: "label" }, "Alternatives to look into"));
      var alt = el("ul", { class: "doclist" });
      plan.alternatives.forEach(function (a) {
        var li = el("li");
        li.appendChild(el("span", { class: "doc-text alt-title" }, a.title));
        li.appendChild(el("span", { class: "alt-text" }, a.text));
        if (a.todo) li.appendChild(el("span", { class: "todo", title: a.todo }, "TODO: verify"));
        else if (a.source) li.appendChild(sourceLink(a.source));
        alt.appendChild(li);
      });
      card.appendChild(alt);
      panel.appendChild(card);
    });
    panel.appendChild(el("p", { class: "hub-note" }, "Assumptions: duty is charged on FOB value; early orders cover " + P.COVER_MONTHS + " months of forecast sales; order-by dates leave a " + P.BUFFER_DAYS + "-day buffer after your lead time."));
  }

  window.LanditDashboard = { render: rerender };
})();
