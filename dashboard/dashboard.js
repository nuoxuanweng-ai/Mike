// Business dashboard: #/dashboard?view=overview|products|alerts|plans|upload|settings (and forecast, from Overview)
// Uses: MikeData (CSV + storage), MikeSampleCompany, MikeForecastModel, MikePlans,
// MikeCharts, MikeHTS. Everything stays in this browser.
(function () {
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
    var s = window.MikeContent && window.MikeContent.sources[id];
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
    if (!info) { td.appendChild(el("span", { class: "cell-sub" }, "Code not in Mike's data")); return td; }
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

  // Sidebar sections. Each wears one of the theme's section accents (theme.css).
  var NAV = [
    { id: "overview", label: "Overview", icon: "overview", accent: "using-mike", sub: "How tariff and rule changes affect your products" },
    { id: "products", label: "Products", icon: "products", accent: "consumer-electronics", sub: "Every product with its HTS code, duty and the rules that apply" },
    { id: "alerts", label: "Alerts", icon: "alerts", accent: "import-basics", sub: "Tariff changes that touch your products, and what they could cost" },
    { id: "plans", label: "Plans", icon: "plans", accent: "childrens-products", sub: "What you could do about each change, and by when" },
    { id: "upload", label: "Upload data", icon: "upload", accent: "brand", sub: "Bring in your monthly sales so every number is yours" },
    { id: "settings", label: "Settings", icon: "settings", accent: "brand", sub: "What's saved in this browser, and how to remove it" }
  ];
  // Pages reached from inside another section (no sidebar entry of their own).
  var EXTRA = { forecast: { label: "Forecast", parent: "overview", sub: "A baseline forecast of your sales, with and without the changes" } };

  // Thin line icons, 24×24, drawn with the current text colour.
  var ICONS = {
    overview: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
    products: '<path d="M3.5 7.5 12 3.5l8.5 4v9L12 20.5l-8.5-4z"/><path d="M3.5 7.5 12 11.5l8.5-4M12 11.5v9"/>',
    alerts: '<path d="M6.5 16v-5a5.5 5.5 0 0 1 11 0v5l1.5 2h-14z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
    plans: '<rect x="5.5" y="5" width="13" height="15.5" rx="1.5"/><path d="M9.5 3.5h5v3h-5zM8.5 11h7M8.5 14.5h7M8.5 18h4"/>',
    upload: '<path d="M12 15.5V4M7.5 8.5 12 4l4.5 4.5M4.5 15v5h15v-5"/>',
    settings: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
    dollar: '<circle cx="12" cy="12" r="8.5"/><path d="M14.8 9.2c-.4-1-1.5-1.6-2.8-1.6-1.6 0-2.8.8-2.8 2s1.2 1.7 2.8 2.1 2.8.9 2.8 2.2-1.2 2-2.8 2-2.5-.6-2.9-1.6M12 6v1.6M12 16.4V18"/>',
    calendar: '<rect x="4" y="5.5" width="16" height="14.5" rx="1.5"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/>',
    tariff: '<path d="M6 18 18 6"/><circle cx="7.5" cy="7.5" r="2"/><circle cx="16.5" cy="16.5" r="2"/>',
    chevron: '<path d="m7 10 5 5 5-5"/>'
  };
  function icon(name, cls) {
    var s = el("span", { class: "icon" + (cls ? " " + cls : ""), "aria-hidden": "true" });
    s.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">' + ICONS[name] + "</svg>";
    return s;
  }
  function accentStyle(a) {
    if (a === "brand") return "--accent: var(--brand); --accent-ink: var(--brand)";
    if (a === "date") return "--accent: var(--date); --accent-ink: var(--date)";
    return "--accent: var(--accent-" + a + "); --accent-ink: var(--accent-" + a + "-ink)";
  }
  function arrowLink(href, text) {
    var a = el("a", { href: href, class: "arrow-link" });
    a.appendChild(document.createTextNode(text + " "));
    a.appendChild(el("span", { "aria-hidden": "true" }, "⟶"));
    return a;
  }
  function card(cls) { return el("div", { class: "card" + (cls ? " " + cls : "") }); }
  function cardHead(c, title, sub) {
    c.appendChild(el("h2", { class: "card-title" }, title));
    if (sub) c.appendChild(el("p", { class: "card-sub" }, sub));
  }
  function cardFoot(c, updated, link) {
    var f = el("div", { class: "card-foot" });
    f.appendChild(el("span", {}, updated));
    if (link) f.appendChild(link);
    c.appendChild(f);
  }
  function whenText(isoTime) {
    var d = isoTime ? new Date(isoTime) : new Date();
    if (isNaN(d)) d = new Date();
    return d.toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
  }
  function wholeMoney(n) { return (n < 0 ? "−$" : "$") + Math.round(Math.abs(n)).toLocaleString("en-US"); }

  // Your own status per SKU (not started / in progress / done), kept in this browser.
  var STATUS_KEY = "landit.status.v1";
  var STATUSES = [["not-started", "Not started"], ["in-progress", "In progress"], ["done", "Done"]];
  function loadStatus() { try { return JSON.parse(localStorage.getItem(STATUS_KEY) || "{}"); } catch (e) { return {}; } }
  function saveStatus(o) { try { localStorage.setItem(STATUS_KEY, JSON.stringify(o)); } catch (e) { /* ignore */ } }

  // Official general rate as a fraction, when it's a plain percentage or "Free"; otherwise null.
  function rateOf(sku) {
    var row = H.lookup(digits(sku.hts));
    if (!row) return null;
    var r = H.generalRate(row);
    if (!r.verified) return null;
    if (/^free$/i.test(r.text)) return 0;
    var m = r.text.match(/^([\d.]+)%$/);
    return m ? +m[1] / 100 : null;
  }

  function render(container, params) {
    D = window.MikeData; P = window.MikePlans; F = window.MikeForecastModel; C = window.MikeCharts; H = window.MikeHTS;
    var view = (params && params.get("view")) || "overview";
    if (view === "exposure") view = "alerts";        // old links
    var item = NAV.filter(function (v) { return v.id === view; })[0];
    if (!item && EXTRA[view]) { item = EXTRA[view]; item.id = view; }
    if (!item) { view = "overview"; item = NAV[0]; }
    var parent = item.parent ? NAV.filter(function (v) { return v.id === item.parent; })[0] : null;

    container.textContent = "";
    var wrap = el("div", { class: "dash" });
    container.appendChild(wrap);
    var shell = el("div", { class: "dash-shell" });
    wrap.appendChild(shell);
    shell.appendChild(sidebar(parent ? parent.id : view));
    var main = el("div", { class: "dash-main" });
    shell.appendChild(main);

    var crumbs = el("nav", { class: "crumbs", "aria-label": "Breadcrumb" });
    var ol = el("ol");
    function crumb(label, href) {
      var li = el("li");
      li.appendChild(href ? el("a", { href: href }, label) : el("span", { "aria-current": "page" }, label));
      ol.appendChild(li);
    }
    crumb("Home", "#/");
    if (view === "overview") crumb("Dashboard");
    else {
      crumb("Dashboard", "#/dashboard");
      if (parent) crumb(parent.label, "#/dashboard?view=" + parent.id);
      crumb(item.label);
    }
    crumbs.appendChild(ol);
    main.appendChild(crumbs);

    var saved = D.load();
    var hasData = !!(saved && saved.rows && saved.rows.length);
    // No data yet: show the fictional sample company so every card has something in it.
    var dataset = hasData ? saved : window.MikeSampleCompany.generate();

    var head = el("header", { class: "dash-head" });
    head.appendChild(el("h1", { class: "dash-title", id: "dash-heading", tabindex: "-1" }, view === "overview" ? "Dashboard" : item.label));
    head.appendChild(el("p", { class: "dash-sub" }, item.sub));
    if (view !== "upload" && view !== "settings") {
      var src = el("p", { class: "dash-source" });
      if (dataset.source === "sample") src.appendChild(el("span", { class: "sample-tag tag-inline" }, "Sample / illustrative data"));
      src.appendChild(el("span", {}, dataset.name || dataset.fileName || "Your upload"));
      if (!hasData) src.appendChild(arrowLink("#/dashboard?view=upload", "Use your own data"));
      head.appendChild(src);
    }
    main.appendChild(head);

    var panel = el("section", { class: "dash-panel", "aria-labelledby": "dash-heading" });
    main.appendChild(panel);
    if (view === "upload") { var u = card("card-pad"); u.appendChild(dataBar(hasData ? saved : null)); panel.appendChild(u); return; }
    if (view === "settings") { settings(panel, saved, hasData); return; }

    var rows = dataset.rows;
    var skus = P.summarise(rows);
    var exp = exposures(skus, allScenarios());
    var box;
    if (view === "overview") overview(panel, rows, skus, exp, dataset);
    if (view === "products") { box = card("card-pad"); products(box, skus, exp); panel.appendChild(box); }
    if (view === "alerts") { box = card("card-pad"); exposure(box, skus, exp, container, params); panel.appendChild(box); }
    if (view === "forecast") { box = card("card-pad"); forecast(box, rows, skus, exp, container, params); panel.appendChild(box); }
    if (view === "plans") plans(panel, skus, exp);
  }

  function sidebar(current) {
    var nav = el("nav", { class: "dash-side", "aria-label": "Dashboard" });
    var cur = NAV.filter(function (v) { return v.id === current; })[0];
    var btn = el("button", { type: "button", class: "dash-side-toggle", "aria-expanded": "false", "aria-controls": "dash-side-list", style: accentStyle(cur.accent) });
    btn.appendChild(icon(cur.icon));
    btn.appendChild(el("span", { class: "dash-side-toggle-label" }, cur.label));
    btn.appendChild(el("span", { class: "visually-hidden" }, " (dashboard menu)"));
    btn.appendChild(icon("chevron", "chev"));
    btn.addEventListener("click", function () {
      var open = nav.classList.toggle("is-open");
      btn.setAttribute("aria-expanded", open ? "true" : "false");
    });
    nav.appendChild(btn);
    var ul = el("ul", { class: "dash-side-list", id: "dash-side-list" });
    NAV.forEach(function (v) {
      var li = el("li");
      var a = el("a", { href: "#/dashboard?view=" + v.id, style: accentStyle(v.accent) });
      if (v.id === current) a.setAttribute("aria-current", "page");
      a.appendChild(icon(v.icon));
      a.appendChild(el("span", {}, v.label));
      li.appendChild(a);
      ul.appendChild(li);
    });
    nav.appendChild(ul);
    return nav;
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
      dl.addEventListener("click", function () { D.download("mike-data.csv", D.toCSV(dataset.rows)); });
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

    box.appendChild(el("p", { class: "privacy-note" }, "Your data stays in this browser. It's saved in this device's local storage so it's here next time, and it's never uploaded to Mike or anyone else. Remove it any time."));

    tpl.addEventListener("click", function () { D.download("mike-sales-template.csv", D.templateCSV()); });
    sample.addEventListener("click", function () {
      state.uploadNotes = null;
      D.save(window.MikeSampleCompany.generate());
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

  function overview(panel, rows, skus, exp, dataset) {
    var today = new Date(); today.setHours(0, 0, 0, 0);
    var updated = "Updated " + whenText(dataset.savedAt);
    var c1 = C.cssVar("--chart-1", "#2563A8"), c2 = C.cssVar("--chart-2", "#2F8F5B");

    // One entry per change, with the products it touches.
    var byScen = {};
    exp.forEach(function (e) {
      var k = e.scenario.id;
      (byScen[k] = byScen[k] || { scenario: e.scenario, hits: [] }).hits.push(e);
    });
    var changes = Object.keys(byScen).map(function (k) {
      var c = byScen[k];
      c.date = P.parseDate(c.scenario.effective);
      c.monthly = F.sum(c.hits.map(function (h) { return h.impact.monthly; }));
      return c;
    }).filter(function (c) { return c.date; }).sort(function (a, b) { return a.date - b.date; });
    var upcoming = changes.filter(function (c) { return c.date >= today; });
    var affected = {};
    upcoming.forEach(function (c) { c.hits.forEach(function (h) { affected[h.sku.sku] = 1; }); });
    var affectedN = Object.keys(affected).length;
    var anySample = upcoming.some(function (c) { return c.scenario.kind === "sample"; });

    // Duty paid each month: FOB cost × each code's official general rate.
    var dutyByMonth = {}, unrated = [];
    skus.forEach(function (s) {
      var r = rateOf(s);
      if (r == null) { unrated.push(s); return; }
      s.series.forEach(function (p) { dutyByMonth[p.month] = (dutyByMonth[p.month] || 0) + p.fobTotal * r; });
    });
    var dm = Object.keys(dutyByMonth).sort();
    function avg(list) { return list.length ? F.sum(list.map(function (m) { return dutyByMonth[m]; })) / list.length : 0; }
    var dNow = avg(dm.slice(-3)), dPrev = avg(dm.slice(-6, -3));

    // ---- Summary cards ----
    var row = el("div", { class: "kpi-row" });
    function kpi(o) {
      var c = card("kpi");
      c.setAttribute("style", o.style);
      var top = el("div", { class: "kpi-top" });
      top.appendChild(el("p", { class: "kpi-label" }, o.label));
      top.appendChild(icon(o.icon, "kpi-icon"));
      c.appendChild(top);
      c.appendChild(el("p", { class: "kpi-value" }, o.value));
      var line = el("p", { class: "kpi-line" + (o.tone ? " hl-" + o.tone : "") });
      if (o.arrow) line.appendChild(el("span", { class: "hl-arrow", "aria-hidden": "true" }, o.arrow));
      line.appendChild(el("span", {}, o.line));
      c.appendChild(line);
      if (o.sample) c.appendChild(el("span", { class: "sample-tag tag-inline kpi-sample" }, "Sample"));
      row.appendChild(c);
    }
    kpi({ label: "Products tracked", value: String(skus.length), icon: "products", style: accentStyle("consumer-electronics"),
      line: affectedN ? affectedN + " affected by upcoming changes" : "None affected by upcoming changes", tone: affectedN ? "up" : "" });
    var thisMonth = upcoming.filter(function (c) { return c.date.getFullYear() === today.getFullYear() && c.date.getMonth() === today.getMonth(); }).length;
    var next = upcoming[0];
    var days = next ? Math.round((next.date - today) / 86400000) : 0;
    kpi({ label: "Active alerts", value: String(upcoming.length), icon: "alerts", style: accentStyle("import-basics"), tone: "date", sample: anySample,
      line: thisMonth ? thisMonth + (thisMonth === 1 ? " takes" : " take") + " effect this month" : next ? "Next one takes effect in " + days + " days" : "Nothing coming up" });
    var change = dPrev ? (dNow - dPrev) / dPrev * 100 : 0;
    kpi({ label: "Monthly duty exposure", value: wholeMoney(dNow), icon: "dollar", style: accentStyle("using-mike"),
      tone: !dPrev || Math.abs(change) < 0.05 ? "" : change > 0 ? "up" : "down", arrow: !dPrev || Math.abs(change) < 0.05 ? "" : change > 0 ? "▲" : "▼",
      line: dPrev ? (change >= 0 ? "+" : "−") + Math.abs(change).toFixed(0) + "% vs. last quarter" : "Not enough history to compare" });
    kpi({ label: "Next deadline", value: next ? next.date.toLocaleDateString("en-US", { month: "short", day: "numeric" }) : "None", icon: "calendar", style: accentStyle("date"),
      tone: "date", sample: next && next.scenario.kind === "sample", line: next ? next.scenario.title : "No change touches your products" });
    panel.appendChild(row);
    panel.appendChild(el("p", { class: "kpi-note" }, "Duty is your FOB cost × each code's official general rate (HTS column 1), averaged over the last 3 months" +
      (unrated.length ? ", leaving out " + unrated.length + " product" + (unrated.length > 1 ? "s" : "") + " whose rate isn't a plain percentage" : "") +
      ". Section 301 and other extra duties aren't included. Alerts and deadlines come from sample scenarios unless you add your own what-if."));

    // ---- Landed cost and duty by product ----
    var series = F.monthlySeries(rows);
    var months = series.map(function (p) { return p.month; });
    var grid = el("div", { class: "card-grid card-grid-2" });
    var landed = series.map(function (p) { return p.units ? p.landedTotal / p.units : null; });
    var lc = card("card-pad");
    lc.appendChild(C.line({ title: "Landed cost per unit", months: months, labelFor: monthLabel, format: money, zero: false, width: 460, height: 300, every: 12,
      axisFormat: function (v) { return "$" + v.toFixed(2); },
      series: [{ name: "Landed cost per unit", color: c1, values: landed }],
      summary: "What one unit costs you once it's here, across all products. Last month: " + money(landed[landed.length - 1]) + "." }));
    cardFoot(lc, updated);
    grid.appendChild(lc);

    var dutyItems = skus.map(function (s) {
      var r = rateOf(s);
      if (r == null) return null;
      var d = F.sum(s.series.slice(-12).map(function (p) { return p.fobTotal; })) * r;
      return { label: s.product, sub: s.sku + " · " + (r ? (r * 100).toFixed(1).replace(/\.0$/, "") + "%" : "Free"), value: d };
    }).filter(Boolean).sort(function (a, b) { return b.value - a.value; });
    var dc = card("card-pad");
    var top = dutyItems[0];
    dc.appendChild(C.bars({ title: "Duty cost by product", format: wholeMoney, items: dutyItems,
      summary: "Duty paid over the last 12 months at each code's general rate." + (top && top.value ? " Highest: " + top.label + "." : "") }));
    cardFoot(dc, updated, arrowLink("#/dashboard?view=products", "All products"));
    grid.appendChild(dc);
    panel.appendChild(grid);

    // ---- Margin forecast and upcoming changes ----
    var grid2 = el("div", { class: "card-grid card-grid-21" });
    var f = forecastFor(rows, skus, exp, "all", 12);
    function marginOf(g) { return f.months.map(function (m, i) { return f.revenue[i] ? g[i] / f.revenue[i] * 100 : null; }); }
    var mNow = marginOf(f.gross), mAfter = marginOf(f.grossAfter);
    var hit = f.extra.some(function (v) { return v > 0; });
    var last = f.months.length - 1;
    var mc = card("card-pad");
    mc.appendChild(C.line({ title: "Margin forecast", months: f.months, labelFor: monthLabel, zero: false, width: 600, height: 340,
      format: function (v) { return v.toFixed(1) + "%"; }, axisFormat: function (v) { return v.toFixed(0) + "%"; },
      series: [
        { name: "Current", color: c1, values: mNow },
        { name: "After the changes", color: c2, values: mAfter, dashFrom: 0, dash: true }
      ],
      summary: hit
        ? "Gross margin over the next 12 months: " + mNow[last].toFixed(1) + "% as things are, " + mAfter[last].toFixed(1) + "% by " + monthLabel(f.months[last]) + " if the changes go ahead."
        : "No change touches your products in the next 12 months, so both lines are the same." }));
    cardFoot(mc, updated, arrowLink("#/dashboard?view=forecast", "Full forecast"));
    grid2.appendChild(mc);

    var tl = card("card-pad timeline-card");
    cardHead(tl, "Upcoming changes", "Tariff and rule changes that touch your products, soonest first.");
    if (!changes.length) tl.appendChild(el("p", { class: "dash-empty" }, "No change touches your products yet. Add a what-if under Alerts."));
    var list = el("ol", { class: "timeline" });
    changes.forEach(function (c) {
      var past = c.date < today;
      var li = el("li", { class: "tl-item" + (past ? " is-past" : "") });
      li.appendChild(icon("tariff", "tl-icon"));
      var body = el("div", { class: "tl-body" });
      var t = el("p", { class: "tl-title" });
      if (c.scenario.link) t.appendChild(el("a", { href: c.scenario.link }, c.scenario.title)); else t.textContent = c.scenario.title;
      body.appendChild(t);
      body.appendChild(el("p", { class: "tl-date hl-date" }, (past ? "In effect since " : "Takes effect ") + P.niceDate(c.date)));
      body.appendChild(el("p", { class: "tl-products" }, c.hits.map(function (h) { return h.sku.product; }).join(", ")));
      var meta = el("p", { class: "tl-meta" });
      meta.appendChild(tag(c.scenario.kind));
      var cost = el("span", { class: "hl hl-up" });
      cost.appendChild(el("span", { class: "hl-arrow", "aria-hidden": "true" }, "▲"));
      cost.appendChild(document.createTextNode("+" + wholeMoney(c.monthly) + "/mo"));
      meta.appendChild(cost);
      body.appendChild(meta);
      li.appendChild(body);
      list.appendChild(li);
    });
    tl.appendChild(list);
    cardFoot(tl, updated, arrowLink("#/dashboard?view=alerts", "All alerts"));
    grid2.appendChild(tl);
    panel.appendChild(grid2);

    // ---- Products table ----
    var pc = card("card-pad");
    cardHead(pc, "Products", "Each product's official duty rate, your own progress on it, and what the upcoming changes could cost a month.");
    var wrapT = el("div", { class: "table-wrap" });
    var table = el("table", { class: "dash-table product-table" });
    var hr = el("tr");
    ["Product", "HTS code", "Duty rate", "Status", "Impact"].forEach(function (h) { hr.appendChild(el("th", { scope: "col" }, h)); });
    var thead = el("thead"); thead.appendChild(hr); table.appendChild(thead);
    var tbody = el("tbody");
    var status = loadStatus();
    skus.forEach(function (s) {
      var tr = el("tr");
      var name = el("th", { scope: "row" });
      name.appendChild(el("span", { class: "cell-main" }, s.product));
      name.appendChild(el("span", { class: "cell-sub" }, s.sku + " · " + s.origin));
      tr.appendChild(name);
      var htsTd = el("td", { class: "num" });
      htsTd.appendChild(el("a", { href: "#/hts/" + s.hts }, s.hts));
      tr.appendChild(htsTd);
      var duty = dutyOf(s);
      var dTd = el("td", { class: "num" });
      if (duty.text) dTd.textContent = duty.text;
      else { dTd.appendChild(el("span", { class: "rate-missing" }, "Not verified")); dTd.appendChild(el("span", { class: "todo" }, "TODO: verify")); }
      tr.appendChild(dTd);
      var stTd = el("td");
      var selId = "status-" + s.sku;
      stTd.appendChild(el("label", { for: selId, class: "visually-hidden" }, "Status for " + s.product));
      var sel = el("select", { id: selId, class: "status-select" });
      STATUSES.forEach(function (o) { sel.appendChild(el("option", { value: o[0] }, o[1])); });
      sel.value = status[s.sku] || "not-started";
      sel.setAttribute("data-status", sel.value);
      sel.addEventListener("change", function () {
        var all = loadStatus(); all[s.sku] = sel.value; saveStatus(all);
        sel.setAttribute("data-status", sel.value);
      });
      stTd.appendChild(sel);
      tr.appendChild(stTd);
      var hits = upcoming.reduce(function (list, c) { return list.concat(c.hits.filter(function (h) { return h.sku.sku === s.sku; })); }, []);
      var iTd = el("td", { class: "num" });
      if (hits.length) {
        var m = F.sum(hits.map(function (h) { return h.impact.monthly; }));
        var pill = el("span", { class: "hl hl-up" });
        pill.appendChild(el("span", { class: "hl-arrow", "aria-hidden": "true" }, "▲"));
        pill.appendChild(document.createTextNode("+" + wholeMoney(m) + "/mo"));
        iTd.appendChild(pill);
        var first = hits.map(function (h) { return P.parseDate(h.scenario.effective); }).sort(function (a, b) { return a - b; })[0];
        iTd.appendChild(el("span", { class: "cell-sub hl-date" }, "from " + P.niceDate(first)));
      } else iTd.appendChild(el("span", { class: "cell-sub" }, "No change"));
      tr.appendChild(iTd);
      tbody.appendChild(tr);
    });
    table.appendChild(tbody);
    wrapT.appendChild(table);
    pc.appendChild(wrapT);
    pc.appendChild(el("p", { class: "hub-note" }, "Status is your own tracking, saved in this browser. Duty rate is the official general rate; China goods may also carry Section 301 tariffs (see Products)."));
    cardFoot(pc, updated, arrowLink("#/dashboard?view=products", "Product details"));
    panel.appendChild(pc);
  }

  // ---------- Settings ----------

  function settings(panel, saved, hasData) {
    var c = card("card-pad");
    cardHead(c, "Your data", hasData
      ? (saved.name || saved.fileName || "Your upload") + " · " + saved.rows.length.toLocaleString("en-US") + " rows, saved " + whenText(saved.savedAt) + "."
      : "Nothing saved. The dashboard is showing the fictional sample company.");
    var actions = el("div", { class: "dash-actions" });
    if (hasData) {
      var dl = el("button", { type: "button", class: "ghost-button" }, "Download my data");
      dl.addEventListener("click", function () { D.download("mike-data.csv", D.toCSV(saved.rows)); });
      actions.appendChild(dl);
    }
    var whatifs = D.loadScenarios().length, statuses = Object.keys(loadStatus()).length;
    if (hasData || whatifs || statuses) {
      var rm = el("button", { type: "button", class: "link-button danger-link" }, "Remove everything Mike saved here");
      rm.addEventListener("click", function () {
        if (!confirm("Remove your data, what-if scenarios and product statuses from this browser?")) return;
        D.clear();
        try { localStorage.removeItem(STATUS_KEY); } catch (e) { /* ignore */ }
        go("overview");
      });
      actions.appendChild(rm);
    } else actions.appendChild(arrowLink("#/dashboard?view=upload", "Upload data"));
    c.appendChild(actions);
    var ul = el("ul", { class: "settings-list" });
    [["Sales data", hasData ? "Saved" : "None"], ["What-if scenarios", String(whatifs)], ["Product statuses set", String(statuses)]].forEach(function (r) {
      var li = el("li"); li.appendChild(el("span", {}, r[0])); li.appendChild(el("strong", {}, r[1])); ul.appendChild(li);
    });
    c.appendChild(ul);
    c.appendChild(el("p", { class: "privacy-note" }, "Everything stays in this browser's local storage. Nothing is uploaded to Mike or anyone else."));
    panel.appendChild(c);
  }

  // ---------- Products ----------

  function products(panel, skus, exp) {
    panel.appendChild(el("p", { class: "dash-intro" }, "Each SKU with its official general duty rate from the HTS, the Mike category whose rules apply, and any tariff scenario that touches it."));
    var wrapT = el("div", { class: "table-wrap" });
    var table = el("table", { class: "dash-table" });
    var head = el("tr");
    ["SKU", "Product", "HTS code", "Origin", "General duty", "Section 301 (China)", "Rules to review", "Exposure", ""].forEach(function (h) { head.appendChild(el("th", { scope: "col" }, h)); });
    var thead = el("thead"); thead.appendChild(head); table.appendChild(thead);
    var tbody = el("tbody");
    var entries = (window.MikeContent && window.MikeContent.entries) || [];
    var cats = (window.MikeContent && window.MikeContent.categories) || [];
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
      } else cTd.appendChild(el("span", { class: "cell-sub" }, "Not in a Mike category yet"));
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
    panel.appendChild(el("p", { class: "hub-note" }, "General duty is the official HTS column 1 general rate (" + (H.source().releaseTitle || "") + "). Section 301 is the extra China tariff on top of it, from the same schedule's Chapter 99; open a code for the list, heading and notice. Your landed costs come from your own file, so check they include it. Mike doesn't track whether each requirement is met yet."));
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
    note.appendChild(document.createTextNode(" Sample scenarios come from Mike's illustrative tariff notices. They are not real rule changes: rates and dates are made up. Add your own what-if below to model a real change you've heard about."));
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
      panel.appendChild(el("p", { class: "dash-empty" }, "No SKU is touched by a scenario yet. Add a what-if under Alerts."));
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

  window.MikeDashboard = { render: rerender };
})();
