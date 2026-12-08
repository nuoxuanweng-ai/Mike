// Landing page, filters, search results, sample-product lists and simple pages.
// Content comes from content/*.json. Product pages (#/p/...) are drawn by app.js.
(function () {
  var CATS = [];          // from content/categories.json
  var ENTRIES = [];       // from content/entries.json
  var SOURCES = {};
  var FUNNEL = null;      // from content/funnel.json: step-by-step layout of the results
  var homeSelected = [];  // filters picked on the landing page before searching
  var lastListHash = "#/";     // where "Back" on a product page goes
  var lastResultsHash = "#/";  // where "Back" on a sample list goes

  var views = ["home-view", "results-view", "hts-view", "samples-view", "page-view", "dashboard-view", "demo-view"];

  // ---------- small helpers ----------

  function el(tag, attrs, text) {
    var node = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (attrs[k] === false || attrs[k] == null) return;
      node.setAttribute(k, attrs[k] === true ? "" : attrs[k]);
    });
    if (text != null) node.textContent = text;
    return node;
  }
  function svgIcon(markup, size) {
    var span = el("span", { class: "icon", "aria-hidden": "true" });
    span.innerHTML = '<svg width="' + size + '" height="' + size + '" viewBox="0 0 16 16">' + markup + "</svg>";
    return span;
  }
  var CHECK = '<path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" stroke-width="1.4"/>';
  var CHEVRON = '<path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.2"/>';

  function cat(id) { return CATS.filter(function (c) { return c.id === id; })[0]; }
  function accentStyle(id) {
    return "--accent: var(--accent-" + id + "); --accent-ink: var(--accent-" + id + "-ink); --accent-fill: var(--accent-" + id + "-fill);";
  }
  function niceDate(iso) {
    var d = new Date(iso + "T12:00:00");
    return isNaN(d) ? iso : d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  }
  function listText(labels) {
    if (labels.length < 2) return labels.join("");
    return labels.slice(0, -1).join(", ") + " and " + labels[labels.length - 1];
  }

  // ---------- routes ----------
  // #/                         landing
  // #/search?q=...&f=a,b       results
  // #/samples/<categoryId>     sample products in a category
  // #/about, #/how-it-works, #/contact
  // #/p/<id>/<tab>             sample product page (app.js)

  function parseHash() {
    var h = location.hash || "#/";
    var path = h.replace(/^#/, "").split("?")[0] || "/";
    var params = new URLSearchParams(h.split("?")[1] || "");
    return { path: path, params: params };
  }

  function searchHash(q, filters) {
    var p = new URLSearchParams();
    if (q) p.set("q", q);
    if (filters && filters.length) p.set("f", filters.join(","));
    return "#/search?" + p.toString();
  }

  function show(id) {
    views.forEach(function (v) { document.getElementById(v).hidden = v !== id; });
    document.body.classList.toggle("is-home", id === "home-view");
    document.getElementById("header-mark").hidden = id === "home-view";
    document.body.classList.remove("is-demo");
  }

  function route() {
    var r = parseHash();
    if (/^\/p\//.test(r.path)) {           // product pages belong to app.js
      views.forEach(function (v) { document.getElementById(v).hidden = true; });
      document.body.classList.remove("is-home");
      document.getElementById("header-mark").hidden = false;
      document.getElementById("product-back").setAttribute("href", lastListHash);
      return;
    }
    document.getElementById("product-view").hidden = true;

    if (/^\/hts\//.test(r.path)) {
      lastListHash = lastResultsHash = location.hash;
      renderHTS(decodeURIComponent(r.path.split("/")[2] || ""));
      show("hts-view");
    } else if (r.path === "/dashboard") {
      lastListHash = location.hash;
      show("dashboard-view");
      document.title = "Dashboard · Mike";
      if (window.MikeDashboard) window.MikeDashboard.render(document.getElementById("dashboard-view"), r.params);
    } else if (/^\/demo(\/|$)/.test(r.path)) {   // the 4-screen live demo (demo-flow.js)
      show("demo-view");
      document.body.classList.add("is-demo");
      window.MikeDemoFlow.render(document.getElementById("demo-view"), r.path.split("/")[2] || "alert");
    } else if (r.path === "/search") {
      lastListHash = lastResultsHash = location.hash;
      var f = (r.params.get("f") || "").split(",").filter(function (id) { return cat(id); });
      renderResults(r.params.get("q") || "", f);
      show("results-view");
      document.title = (r.params.get("q") || "Browse") + " · Mike";
    } else if (/^\/samples\//.test(r.path)) {
      lastListHash = location.hash;
      renderSamples(r.path.split("/")[2]);
      show("samples-view");
    } else if (PAGES[r.path]) {
      renderPage(r.path);
      show("page-view");
      document.title = PAGES[r.path].title + " · Mike";
    } else {
      show("home-view");
      document.title = "Mike";
      renderFilters(document.getElementById("home-filters"), homeSelected, function (next) {
        homeSelected = next;
        updateHomeHint();
      }, { startOpen: homeSelected.length > 0, idPrefix: "home" });
    }
    window.scrollTo(0, 0);
  }

  // ---------- filters ----------
  // A row like "Filter ▾  ·  Clear". Chips are grey at rest and take their category colour on hover,
  // keyboard focus and selection. Selected chips also show a check mark.

  function renderFilters(slot, selected, onChange, opts) {
    opts = opts || {};
    slot.textContent = "";
    var panelId = (opts.idPrefix || "f") + "-filter-panel";
    var wrap = el("div", { class: "filters" });

    var bar = el("div", { class: "filter-bar" });
    var toggle = el("button", { type: "button", class: "filter-toggle", "aria-expanded": String(!!opts.startOpen), "aria-controls": panelId });
    toggle.appendChild(el("span", {}, "Filter"));
    toggle.appendChild(svgIcon(CHEVRON, 12));
    bar.appendChild(toggle);

    var summary = el("span", { class: "filter-summary", "aria-live": "polite" });
    bar.appendChild(summary);
    var clear = el("button", { type: "button", class: "filter-clear" }, "Clear");
    bar.appendChild(clear);
    wrap.appendChild(bar);

    var panel = el("div", { class: "filter-panel", id: panelId });
    panel.hidden = !opts.startOpen;
    var groups = [];
    CATS.forEach(function (c) { if (groups.indexOf(c.group) === -1) groups.push(c.group); });
    groups.forEach(function (g) {
      var groupEl = el("div", { class: "filter-group", role: "group", "aria-label": g });
      groupEl.appendChild(el("p", { class: "filter-group-label", "aria-hidden": "true" }, g));
      var ul = el("ul", { class: "chips" });
      CATS.filter(function (c) { return c.group === g; }).forEach(function (c) {
        var li = el("li");
        var on = selected.indexOf(c.id) !== -1;
        var b = el("button", { type: "button", class: "chip", "aria-pressed": String(on), "data-cat": c.id, style: accentStyle(c.id), title: c.blurb });
        b.appendChild(svgIcon(CHECK, 12));
        b.appendChild(el("span", {}, c.label));
        b.addEventListener("click", function () {
          var i = selected.indexOf(c.id);
          var next = selected.slice();
          if (i === -1) next.push(c.id); else next.splice(i, 1);
          selected = next;
          b.setAttribute("aria-pressed", String(i === -1));
          sync();
          onChange(next);
        });
        li.appendChild(b);
        ul.appendChild(li);
      });
      groupEl.appendChild(ul);
      panel.appendChild(groupEl);
    });
    wrap.appendChild(panel);

    function sync() {
      clear.hidden = selected.length === 0;
      summary.textContent = selected.length ? selected.length + " selected" : "";
    }
    toggle.addEventListener("click", function () {
      var open = panel.hidden;
      panel.hidden = !open;
      toggle.setAttribute("aria-expanded", String(open));
    });
    clear.addEventListener("click", function () {
      selected = [];
      panel.querySelectorAll(".chip").forEach(function (b) { b.setAttribute("aria-pressed", "false"); });
      sync();
      onChange([]);
      toggle.focus();
    });
    sync();
    slot.appendChild(wrap);
  }

  function updateHomeHint() {
    var hint = document.getElementById("home-hint");
    hint.textContent = homeSelected.length
      ? "Filtering by " + listText(homeSelected.map(function (id) { return cat(id).label; })) + "."
      : "";
  }

  // ---------- search ----------

  document.getElementById("home-search").addEventListener("submit", function (e) {
    e.preventDefault();
    var q = document.getElementById("home-q").value.trim();
    if (!q && !homeSelected.length) {
      document.getElementById("home-hint").textContent = "Type a product, or open Filter to browse a category.";
      document.getElementById("home-q").focus();
      return;
    }
    location.hash = searchTarget(q, homeSelected);
  });

  // A code goes to its HTS page; anything else is a product search.
  function searchTarget(q, filters) {
    var code = q && window.MikeHTS.detect(q);
    if (code) return "#/hts/" + (code.code || code.digits);
    return searchHash(q, filters);
  }

  function compactSearch(q, filters) {
    var form = el("form", { class: "search search-compact", role: "search", novalidate: true });
    form.appendChild(el("label", { for: "results-q", class: "visually-hidden" }, "Product name or HTS code"));
    var field = el("div", { class: "search-field" });
    var input = el("input", { id: "results-q", type: "search", autocomplete: "off", spellcheck: "false", placeholder: "Product name or HTS code" });
    input.value = q;
    field.appendChild(input);
    var submit = el("button", { type: "submit", class: "search-submit", "aria-label": "Search" });
    submit.innerHTML = '<svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true"><circle cx="8.5" cy="8.5" r="5.8" stroke="currentColor" stroke-width="1.2" fill="none"/><path d="M13 13l4.5 4.5" stroke="currentColor" stroke-width="1.2"/></svg>';
    field.appendChild(submit);
    form.appendChild(field);
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!input.value.trim()) return;
      location.hash = searchTarget(input.value.trim(), filters);
    });
    return form;
  }

  function renderResults(q, filters) {
    var view = document.getElementById("results-view");
    view.textContent = "";
    var wrap = el("div", { class: "results" });
    view.appendChild(wrap);

    wrap.appendChild(compactSearch(q, filters));

    wrap.appendChild(el("p", { class: "eyebrow" }, q ? "Results for" : "Browsing"));
    var heading = el("h1", { class: "query", id: "results-heading", tabindex: "-1" },
      q || listText(filters.map(function (id) { return cat(id).label; })) || "All topics");
    wrap.appendChild(heading);

    var matchLine = el("p", { class: "match-line", role: "status" });
    wrap.appendChild(matchLine);

    var filterSlot = el("div", { class: "filters-slot filters-left" });
    wrap.appendChild(filterSlot);
    renderFilters(filterSlot, filters, function (next) {
      history.replaceState(null, "", searchHash(q, next));
      lastListHash = lastResultsHash = location.hash;
      draw(next);
    }, { startOpen: true, idPrefix: "results" });

    wrap.appendChild(el("p", { class: "disclaimer" }, "General information, not legal advice. Confirm requirements with a licensed customs broker or the relevant agency."));

    if (q) {
      var suggestions = window.MikeHTS.suggest(q);
      if (suggestions.length) wrap.appendChild(renderClassifications(suggestions));
    }

    // Searched one of the demo company's products (e.g. "Loftie lamp")? Show its worked example first.
    var exampleSku = q && window.MikeHomeSample && window.MikeHomeSample.match(q);
    if (exampleSku) {
      var ex = el("section", { class: "home-sample results-example", "aria-labelledby": "sample-heading" });
      wrap.appendChild(ex);
      if (!window.MikeHomeSample.render(ex, exampleSku)) ex.remove();
    }

    var body = el("div", { class: "results-body" });
    wrap.appendChild(body);

    var matched = [];
    var classifying = q
      ? window.MikeClassify.classify(q, CATS).then(function (r) { matched = r.map(function (m) { return m.id; }); })
      : Promise.resolve();

    classifying.then(function () { draw(filters); });

    function draw(active) {
      body.textContent = "";
      var regulatedMatch = matched.filter(function (id) { return cat(id).group !== "Guides"; });

      // What to show: the user's filters if any, otherwise what the query matched,
      // plus Import & Export Basics as supporting context.
      var shown;
      if (active.length) shown = active.slice();
      else if (q && matched.length) {
        shown = matched.slice();
        if (shown.indexOf("import-basics") === -1) shown.push("import-basics");
      } else shown = [];
      shown.sort(function (a, b) { return CATS.indexOf(cat(a)) - CATS.indexOf(cat(b)); });
      // Regulated categories first, then guides.
      shown.sort(function (a, b) { return (cat(a).group === "Guides") - (cat(b).group === "Guides"); });

      if (q && !matched.length && !active.length) {
        matchLine.textContent = "";
        renderNoMatch(body, q);
        return;
      }

      if (q && regulatedMatch.length) {
        matchLine.textContent = "Matched to " + listText(regulatedMatch.map(function (id) { return cat(id).label; })) + ".";
      } else if (q && matched.length) {
        matchLine.textContent = "Matched to " + listText(matched.map(function (id) { return cat(id).label; })) + ".";
      } else if (q) {
        matchLine.textContent = "No category matched your words, so you're seeing your selected filters.";
      } else {
        matchLine.textContent = "";
      }

      // Regulated categories (and Import & Export Basics) become one step-by-step funnel.
      var regulated = shown.filter(function (id) { return cat(id).group !== "Guides"; });
      if (regulated.length && FUNNEL && window.MikeFunnel) {
        if (regulated.indexOf("import-basics") === -1) regulated.push("import-basics");
        window.MikeFunnel.render(body, {
          funnel: FUNNEL, entries: ENTRIES, categoryIds: regulated,
          productKey: q || regulated.join(","),
          helpers: { el: el, sourceLink: sourceLink, niceDate: niceDate }
        });
        body.appendChild(funnelFooter(regulated));
        shown = shown.filter(function (id) { return regulated.indexOf(id) === -1; });
      }

      shown.forEach(function (id) {
        var supporting = q && matched.indexOf(id) === -1 && !active.length;
        var notMatched = q && matched.length && matched.indexOf(id) === -1 && active.length;
        body.appendChild(renderCategory(cat(id), { supporting: supporting, notMatched: notMatched }));
      });
    }
  }

  // ---------- HTS codes ----------

  var CLASSIFY_NOTE = "Suggestions only. Final classification should be confirmed with a licensed customs broker or a CBP binding ruling.";

  function htsSourceLine() {
    var src = window.MikeHTS.source();
    var p = el("p", { class: "hts-source" });
    p.appendChild(document.createTextNode("Official data: "));
    var a = el("a", { href: src.url, target: "_blank", rel: "noopener noreferrer" }, src.label);
    a.appendChild(el("span", { class: "visually-hidden" }, " (opens in a new tab)"));
    p.appendChild(a);
    p.appendChild(document.createTextNode(", " + (src.releaseTitle || src.release) + ". Copied " + niceDate(src.fetched) + "."));
    return p;
  }

  function rateText(row) {
    var r = window.MikeHTS.generalRate(row);
    var wrap = el("span", { class: "rate" });
    if (!r.verified) {
      wrap.appendChild(el("span", { class: "rate-missing" }, "Rate not verified"));
      wrap.appendChild(el("span", { class: "todo", title: "TODO: verify. No general rate found for this line in the local HTS data." }, "TODO: verify"));
      return wrap;
    }
    wrap.appendChild(el("span", { class: "rate-value" }, r.text));
    if (r.inherited) wrap.appendChild(el("span", { class: "rate-note" }, " (set at " + r.from + ")"));
    return wrap;
  }

  function renderClassifications(rows) {
    var sec = el("section", { class: "classifications", "aria-labelledby": "classif-heading" });
    sec.appendChild(el("h2", { class: "label", id: "classif-heading" }, "Possible classifications"));
    var ul = el("ul", { class: "code-list" });
    rows.forEach(function (row) {
      ul.appendChild(codeItem(row));
    });
    sec.appendChild(ul);
    var note = el("p", { class: "classify-note" }, CLASSIFY_NOTE + " ");
    note.appendChild(sourceLink("19cfr177"));
    sec.appendChild(note);
    sec.appendChild(htsSourceLine());
    return sec;
  }

  function codeItem(row) {
    var li = el("li");
    var a = el("a", { href: "#/hts/" + row.code, class: "code-link" });
    a.appendChild(el("span", { class: "code" }, row.code));
    var path = window.MikeHTS.descriptionPath(row);
    var desc = path.length > 1 && /^other/i.test(row.description) ? path[path.length - 2].text.replace(/:$/, "") + ": " + row.description : row.description;
    a.appendChild(el("span", { class: "code-desc" }, desc));
    var rate = el("span", { class: "code-rate" });
    rate.appendChild(el("span", { class: "code-rate-label" }, "General duty "));
    if (!window.MikeHTS.generalRate(row).verified && row.children && row.children.length) {
      rate.appendChild(el("span", { class: "rate-note" }, "set at the more specific codes"));
    } else rate.appendChild(rateText(row));
    a.appendChild(rate);
    a.appendChild(el("span", { class: "code-arrow", "aria-hidden": "true" }, "⟶"));
    li.appendChild(a);
    return li;
  }

  // ---------- Section 301 (China) ----------

  function niceIso(iso) {
    if (!iso) return "";
    var d = new Date(iso + "T12:00:00");
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  }
  function usDate(mdy) { // "11/10/2026" -> "Nov 10, 2026"
    var m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(mdy || "");
    return m ? niceIso(m[3] + "-" + ("0" + m[1]).slice(-2) + "-" + ("0" + m[2]).slice(-2)) : (mdy || "");
  }
  function extLink(href, text) {
    var a = el("a", { href: href, target: "_blank", rel: "noopener noreferrer" }, text);
    a.appendChild(el("span", { class: "visually-hidden" }, " (opens in a new tab)"));
    return a;
  }

  // How fresh the lists are: the HTS release they come from and the day Mike copied them.
  function section301Freshness(src) {
    var p = el("p", { class: "s301-fresh" });
    p.appendChild(document.createTextNode("Lists last updated: "));
    p.appendChild(extLink(src.url, "HTS Chapter 99, " + (src.releaseTitle || src.release)));
    p.appendChild(document.createTextNode(", in effect from " + usDate(src.releaseStart) + ". Copied by Mike " + niceIso(src.fetched) + ". "));
    p.appendChild(extLink(src.ustr, "USTR tariff actions"));
    return p;
  }

  function otherDutiesLine() {
    var p = el("p", { class: "s301-other" });
    p.appendChild(document.createTextNode("Other extra duties may also apply. Confirm with your customs broker. "));
    p.appendChild(sourceLink("cbp-trade-remedies"));
    return p;
  }

  function renderSection301(row) {
    var H = window.MikeHTS;
    var box = el("div", { class: "s301" });
    box.appendChild(el("h3", { class: "s301-title" }, "If made in China: Section 301 tariffs"));
    var info = H.section301(row);
    if (!info) {
      box.appendChild(el("p", { class: "extra-note" }, "Mike couldn't load its Section 301 data."));
      box.appendChild(otherDutiesLine());
      return box;
    }
    var today = new Date().toISOString().slice(0, 10);
    if (!info.lists.length) {
      box.appendChild(el("p", { class: "extra-note" }, "Not on a Section 301 list in this copy of the schedule."));
    } else {
      var ul = el("ul", { class: "doclist s301-list" });
      info.lists.forEach(function (a) {
        var li = el("li");
        var head = el("span", { class: "doc-text" });
        var rate = el("strong", {}, a.name + ": " + (a.rate || "rate not stated") + " on top of the general rate");
        if (a.scope === "some") {
          head.appendChild(document.createTextNode("Some codes under this one are on "));
          head.appendChild(el("strong", {}, a.name + " (" + (a.rate || "rate not stated") + ")"));
          head.appendChild(document.createTextNode(". Pick a more specific code to check yours."));
        } else head.appendChild(rate);
        if (a.effective && a.effective > today) head.appendChild(document.createTextNode(" From " + niceIso(a.effective) + "."));
        else if (a.effective && a.name.indexOf("2024") === 0) head.appendChild(document.createTextNode(" Since " + niceIso(a.effective) + "."));
        if (a.scope === "some" && a.except && a.except.length) head.appendChild(el("span", { class: "cell-sub" }, "Doesn't cover " + a.except.join(", ") + "."));
        li.appendChild(head);
        var meta = el("span", { class: "source" });
        meta.appendChild(document.createTextNode("Heading " + a.heading + " · " + a.note + (a.notice ? " · " : "")));
        if (a.notice) meta.appendChild(extLink(a.notice.url, "Notice: " + a.notice.label));
        li.appendChild(meta);
        ul.appendChild(li);
      });
      box.appendChild(ul);
      if (info.lists.filter(function (a) { return a.scope === "all"; }).length > 1) {
        box.appendChild(el("p", { class: "extra-note" }, "This code is on more than one list. Mike doesn't add them together: your customs broker will confirm how they apply."));
      }
    }
    if (info.exclusions.length) {
      var ex = el("div", { class: "s301-excl" });
      ex.appendChild(el("p", { class: "extra-note" }, "USTR has excluded some specific products under this code from Section 301 duties. Only goods that match the exact wording qualify:"));
      var xl = el("ul", { class: "doclist" });
      info.exclusions.slice(0, 8).forEach(function (x) {
        var li = el("li");
        li.appendChild(el("span", { class: "doc-text" }, (x.text || "All goods under " + x.codes.map(H.format).join(", ")) + " (" + x.codes.map(H.format).join(", ") + ")"));
        li.appendChild(el("span", { class: "source" }, "Excluded until " + niceIso(x.until) + " · heading " + x.heading));
        xl.appendChild(li);
      });
      ex.appendChild(xl);
      if (info.exclusions.length > 8) ex.appendChild(el("p", { class: "classify-note" }, info.exclusions.length - 8 + " more exclusions in the official schedule."));
      box.appendChild(ex);
    }
    box.appendChild(section301Freshness(info.source));
    box.appendChild(otherDutiesLine());
    return box;
  }

  function renderHTS(raw) {
    var H = window.MikeHTS;
    var view = document.getElementById("hts-view");
    view.textContent = "";
    var wrap = el("div", { class: "results" });
    view.appendChild(wrap);
    wrap.appendChild(compactSearch(raw, []));
    wrap.appendChild(el("p", { class: "eyebrow" }, "HTS code"));
    var detected = H.detect(raw);
    var heading = el("h1", { class: "query code-heading", id: "hts-heading", tabindex: "-1" }, detected && detected.code ? detected.code : raw);
    wrap.appendChild(heading);
    document.title = "HTS " + (detected && detected.code ? detected.code : raw) + " · Mike";

    function friendly(title, text) {
      var box = el("div", { class: "no-match" });
      box.appendChild(el("h2", {}, title));
      box.appendChild(el("p", {}, text));
      var p = el("p", {});
      var a = el("a", { href: "https://hts.usitc.gov/", target: "_blank", rel: "noopener noreferrer", class: "arrow-link" });
      a.appendChild(document.createTextNode("Search the official HTS at hts.usitc.gov "));
      a.appendChild(el("span", { "aria-hidden": "true" }, "⟶"));
      p.appendChild(a);
      box.appendChild(p);
      wrap.appendChild(box);
    }

    if (!detected || detected.invalid) {
      friendly("That doesn't look like an HTS code.", "HTS codes have 4, 6, 8 or 10 digits, with or without dots, like 8518.22 or 6401.92.90.00. To search by name, type the product instead.");
      return;
    }
    var row = H.lookup(detected.digits);
    if (!row) {
      if (H.covered(detected.digits)) {
        friendly("We couldn't find " + detected.code + " in the current schedule.", "Check the digits: this code isn't in " + (H.source().releaseTitle || "the current HTS") + " for this heading. Codes change between revisions.");
      } else {
        friendly("Mike doesn't hold " + detected.code + " yet.", "Our local copy of the HTS covers consumer electronics and children's products so far. The official schedule has every code.");
      }
      return;
    }

    if (row.digits !== detected.digits) {
      wrap.appendChild(el("p", { class: "match-line" }, "Showing " + (row.code || H.format(row.digits)) + ", the closest line in the schedule."));
    }

    // Official description, broad to narrow
    var path = H.descriptionPath(row);
    var ol = el("ol", { class: "hts-path" });
    path.forEach(function (p, i) {
      var li = el("li", { class: i === path.length - 1 ? "is-current" : "" });
      if (p.code) li.appendChild(el("span", { class: "code" }, p.code));
      li.appendChild(el("span", { class: "hts-text" }, p.text));
      ol.appendChild(li);
    });
    wrap.appendChild(el("h2", { class: "label" }, "Official description"));
    wrap.appendChild(ol);

    // Rates
    var dl = el("dl", { class: "hts-facts" });
    function fact(label, node) {
      var d = el("div");
      d.appendChild(el("dt", {}, label));
      var dd = el("dd");
      if (typeof node === "string") dd.textContent = node; else dd.appendChild(node);
      d.appendChild(dd);
      dl.appendChild(d);
    }
    if (row.partial || (row.children.length && !H.generalRate(row).verified)) {
      fact("General duty rate", el("span", { class: "rate-note" }, "Set at a more specific code below."));
    } else {
      fact("General duty rate", rateText(row));
    }
    var special = H.specialRate(row);
    if (special) fact("Special rate (trade programs)", special);
    var other = H.otherRate(row);
    if (other) fact("Column 2 rate (a few countries)", other);
    if (row.units && row.units.length) fact("Unit of quantity", row.units.join(", "));
    wrap.appendChild(dl);
    wrap.appendChild(htsSourceLine());

    // Additional duties
    var add = el("section", { class: "hts-extra", "aria-labelledby": "extra-heading" });
    add.appendChild(el("h2", { class: "label", id: "extra-heading" }, "Additional duties"));
    var ch = H.chapter99(row);
    if (ch.refs.length) {
      var ul = el("ul", { class: "doclist" });
      ch.refs.forEach(function (ref) {
        var li = el("li");
        li.appendChild(el("span", { class: "doc-text" }, "The schedule's footnote points to " + ref.code + (ref.line ? ": " + ref.line.description : "") + (ref.line && ref.line.general ? " (" + ref.line.general + ")" : "")));
        li.appendChild(el("span", { class: "source" }, "Footnote: " + ref.note));
        ul.appendChild(li);
      });
      add.appendChild(ul);
    }
    add.appendChild(renderSection301(row));
    wrap.appendChild(add);

    // More specific codes
    if (row.children && row.children.length) {
      var kids = row.children.filter(function (c) { return c.code; });
      var uncoded = row.children.filter(function (c) { return !c.code; });
      uncoded.forEach(function (u) { u.children.forEach(function (c) { if (c.code) kids.push(c); }); });
      if (kids.length) {
        var more = el("section", { class: "classifications", "aria-labelledby": "kids-heading" });
        more.appendChild(el("h2", { class: "label", id: "kids-heading" }, "More specific codes"));
        var kl = el("ul", { class: "code-list" });
        kids.slice(0, 40).forEach(function (k) { kl.appendChild(codeItem(k)); });
        more.appendChild(kl);
        if (kids.length > 40) more.appendChild(el("p", { class: "classify-note" }, kids.length - 40 + " more in the official schedule."));
        wrap.appendChild(more);
      }
    }

    wrap.appendChild(el("p", { class: "disclaimer" }, "General information, not legal advice. " + CLASSIFY_NOTE));

    // Rules for the category this code falls in
    var cats = H.categoriesFor(row.digits);
    var body = el("div", { class: "results-body" });
    cats.forEach(function (c) {
      var block = renderCategory(cat(c.id), { condition: c.condition });
      body.appendChild(block);
    });
    body.appendChild(renderCategory(cat("import-basics"), { supporting: true }));
    wrap.appendChild(body);
  }

  function renderNoMatch(body, q) {
    var box = el("div", { class: "no-match" });
    box.appendChild(el("h2", {}, "We couldn't match “" + q + "” to a category yet."));
    box.appendChild(el("p", {}, "Mike covers consumer electronics and children's products so far. Every import still follows the same basics: an HTS code, duties, customs entry and an origin mark."));
    var a = el("a", { href: searchHash("", ["import-basics"]), class: "arrow-link" });
    a.appendChild(document.createTextNode("Start with Import & Export Basics "));
    a.appendChild(el("span", { "aria-hidden": "true" }, "⟶"));
    box.appendChild(el("p", {})).appendChild(a);
    body.appendChild(box);
  }

  // Under the funnel: when the rules were last reviewed, and links to sample products.
  function funnelFooter(ids) {
    var foot = el("div", { class: "fn-footer" });
    var dates = ENTRIES.filter(function (e) { return ids.indexOf(e.category) !== -1 && e.lastReviewed; })
      .map(function (e) { return e.lastReviewed; }).sort();
    if (dates.length) foot.appendChild(el("p", { class: "reviewed" }, "Rules last reviewed " + niceDate(dates[dates.length - 1]) + ". Every item links to its official source."));
    ids.forEach(function (id) {
      var c = cat(id);
      if (!c || !c.sampleProducts || !c.sampleProducts.length) return;
      var a = el("a", { href: "#/samples/" + c.id, class: "arrow-link" });
      a.appendChild(document.createTextNode("Sample products: " + c.label + " "));
      a.appendChild(el("span", { "aria-hidden": "true" }, "⟶"));
      foot.appendChild(el("p", { class: "samples-link" })).appendChild(a);
    });
    return foot;
  }

  function renderCategory(c, opts) {
    var section = el("section", { class: "cat-block" + (opts.supporting ? " is-supporting" : ""), style: accentStyle(c.id), "aria-labelledby": "cat-" + c.id });
    var head = el("div", { class: "cat-head" });
    var label = el("h2", { class: "cat-label", id: "cat-" + c.id });
    label.appendChild(el("span", { class: "cat-dot", "aria-hidden": "true" }));
    label.appendChild(document.createTextNode(c.label));
    head.appendChild(label);
    if (opts.supporting) head.appendChild(el("p", { class: "cat-note" }, "Applies to every import."));
    if (opts.condition) head.appendChild(el("p", { class: "cat-note" }, opts.condition));
    if (opts.notMatched) head.appendChild(el("p", { class: "cat-note" }, "Shown because you selected it. Your search didn't match this category."));
    section.appendChild(head);

    var entries = ENTRIES.filter(function (e) { return e.category === c.id; });
    entries.forEach(function (e) {
      section.appendChild(opts.supporting || entries.length > 1 ? renderEntryCollapsible(e) : renderEntry(e));
    });

    if (c.sampleProducts && c.sampleProducts.length) {
      var more = el("p", { class: "samples-link" });
      var a = el("a", { href: "#/samples/" + c.id, class: "arrow-link" });
      a.appendChild(document.createTextNode("Sample products in this category "));
      a.appendChild(el("span", { "aria-hidden": "true" }, "⟶"));
      more.appendChild(a);
      section.appendChild(more);
    }
    return section;
  }

  function renderEntryCollapsible(e) {
    var d = el("details", { class: "entry entry-fold" });
    var s = el("summary");
    s.appendChild(el("span", { class: "entry-title" }, e.title));
    s.appendChild(svgIcon(CHEVRON, 14));
    d.appendChild(s);
    d.appendChild(renderEntryBody(e));
    return d;
  }

  function renderEntry(e) {
    var art = el("article", { class: "entry" });
    art.appendChild(el("h3", { class: "entry-title" }, e.title));
    art.appendChild(renderEntryBody(e));
    return art;
  }

  function sourceLink(id) {
    var s = SOURCES[id];
    if (!s) return el("span", { class: "todo" }, "TODO: verify (source missing)");
    var wrap = el("span", { class: "source" });
    var a = el("a", { href: s.url, target: "_blank", rel: "noopener noreferrer" }, s.label);
    a.appendChild(el("span", { class: "visually-hidden" }, " (opens in a new tab)"));
    wrap.appendChild(a);
    wrap.appendChild(el("span", { class: "source-agency" }, " · " + s.agency));
    if (!s.verified) wrap.appendChild(el("span", { class: "todo", title: s.note || "" }, "TODO: verify"));
    return wrap;
  }

  function renderEntryBody(e) {
    var body = el("div", { class: "entry-body" });
    body.appendChild(el("p", { class: "entry-summary" }, e.summary));

    if (e.agencies && e.agencies.length) {
      var dl = el("dl", { class: "meta" });
      dl.appendChild(el("dt", {}, "Agencies likely involved"));
      dl.appendChild(el("dd", {}, e.agencies.join("  ·  ")));
      body.appendChild(dl);
    }

    if (e.requirements && e.requirements.length) {
      body.appendChild(el("h4", { class: "label" }, "Requirements that may apply"));
      var ul = el("ul", { class: "checklist" });
      e.requirements.forEach(function (r, i) {
        var li = el("li");
        var id = "req-" + e.id + "-" + i;
        var box = el("input", { type: "checkbox", id: id });
        li.appendChild(box);
        var text = el("div", { class: "check-text" });
        text.appendChild(el("label", { for: id }, r.text));
        if (r.todo) text.appendChild(el("span", { class: "todo", title: r.todo }, "TODO: verify"));
        else text.appendChild(sourceLink(r.source));
        li.appendChild(text);
        ul.appendChild(li);
      });
      body.appendChild(ul);
    }

    if (e.documents && e.documents.length) {
      body.appendChild(el("h4", { class: "label" }, "Documents typically needed"));
      var dul = el("ul", { class: "doclist" });
      e.documents.forEach(function (d) {
        var li = el("li");
        li.appendChild(el("span", { class: "doc-text" }, d.text));
        if (d.todo) li.appendChild(el("span", { class: "todo", title: d.todo }, "TODO: verify"));
        else li.appendChild(sourceLink(d.source));
        dul.appendChild(li);
      });
      body.appendChild(dul);
    }

    if (e.sources && e.sources.length) {
      var det = el("details", { class: "sources" });
      det.appendChild(el("summary", {}, "Official sources (" + e.sources.length + ")"));
      var sul = el("ul");
      e.sources.forEach(function (id) { var li = el("li"); li.appendChild(sourceLink(id)); sul.appendChild(li); });
      det.appendChild(sul);
      body.appendChild(det);
    }

    body.appendChild(el("p", { class: "reviewed" }, "Last reviewed " + niceDate(e.lastReviewed)));
    return body;
  }

  // ---------- sample products in a category ----------

  function renderSamples(id) {
    var view = document.getElementById("samples-view");
    view.textContent = "";
    var c = cat(id);
    var products = window.SAMPLE_DATA ? window.SAMPLE_DATA.products : [];
    var list = c ? c.sampleProducts.map(function (pid) { return products.filter(function (p) { return p.id === pid; })[0]; }).filter(Boolean) : [];

    var wrap = el("div", { class: "results" });
    var back = el("p", { class: "back" });
    back.appendChild(el("a", { href: lastResultsHash }, "← Back to results"));
    wrap.appendChild(back);
    wrap.appendChild(el("span", { class: "sample-tag" }, "Sample / illustrative data"));
    wrap.appendChild(el("h1", { class: "query" }, "Sample products" + (c ? ": " + c.label : "")));
    wrap.appendChild(el("p", { class: "lead" }, "These made-up products show how Mike could alert you to a tariff or rule change and help you plan a response. Brands, HTS codes, rates, notices, costs and plans are illustrative, not real or verified."));
    if (!list.length) {
      wrap.appendChild(el("p", {}, "No sample products for this category yet."));
    } else {
      var ul = el("ul", { class: "sample-list" });
      list.forEach(function (p) {
        var li = el("li");
        var a = el("a", { href: "#/p/" + p.id + "/overview" });
        a.appendChild(el("span", { class: "sample-name" }, p.name));
        a.appendChild(el("span", { class: "sample-meta" }, p.brand + " (sample brand) · " + p.category));
        a.appendChild(el("span", { class: "sample-arrow", "aria-hidden": "true" }, "⟶"));
        li.appendChild(a);
        ul.appendChild(li);
      });
      wrap.appendChild(ul);
    }
    view.appendChild(wrap);
    document.title = "Sample products · Mike";
  }

  // ---------- simple pages ----------

  var PAGES = {
    "/about": {
      title: "About",
      body: [
        "When tariffs or import rules change, importers usually hear about it from their customs broker or freight forwarder, and there's often a grace period before the change takes effect. What's hard is using that window well: knowing early enough, understanding what it means for your business, and deciding what to do.",
        "Mike helps small and mid-size US businesses that import from China and Asia turn regulatory changes into clear, timely decisions. We start with consumer electronics, one of the most heavily regulated and fastest-changing categories."
      ],
      // Each step wears one of the theme's section accents (see theme.css).
      steps: {
        title: "How Mike works",
        items: [
          { accent: "using-mike", title: "Know your rules", text: "See which federal requirements apply to each of your products today, in plain English, with a link to the official source for every requirement." },
          { accent: "import-basics", title: "See changes coming", text: "Track new and proposed tariffs, rules, and deadlines that affect your products, with key dates such as when a change takes effect and how much time you have to act." },
          { accent: "childrens-products", title: "Act at the right time", text: "Mike uses your own sales and cost data to show what each change will cost you, and lays out your options side by side: adjust order timing and volume, review pricing, explore other manufacturing locations, or rethink the product's design. Every number shows its math, and every plan shows what to do and by when." }
        ]
      },
      after: [
        "Mike works alongside your customs broker: they handle the filing, and we help you make the business decisions around it.",
        "Coming later: planning for new product lines, including expected import costs and manufacturer options."
      ],
      note: "Mike provides general information and decision support, not legal or customs advice. Confirm requirements with a licensed customs broker or the relevant agency."
    },
    "/how-it-works": {
      title: "How it works",
      body: [
        "Describe your product in your own words. Mike matches it to one or more product categories. Today that's simple keyword matching; a smarter classifier will replace it later.",
        "For each matched category you'll see a plain-English overview, the federal agencies likely involved, a checklist of requirements that may apply, and the documents you'll typically need.",
        "Every requirement links to an official government page. Anything we haven't confirmed yet is marked “TODO: verify” so you know not to rely on it.",
        "Use the filters to narrow or widen what you see. Import & Export Basics covers what applies to every shipment: HTS codes, duties, customs entry, brokers, the importer of record and origin marking."
      ],
      link: { href: "#/search?f=using-mike", text: "Read the Using Mike guides" }
    },
    "/contact": {
      title: "Contact",
      // TODO: add a real contact email or form before launch.
      body: [
        "Contact details are coming soon.",
        "For questions about your own shipment, a licensed customs broker or the relevant agency (CBP, CPSC, FCC) is the right first call."
      ]
    }
  };

  function renderPage(path) {
    var page = PAGES[path];
    var view = document.getElementById("page-view");
    view.textContent = "";
    var wrap = el("article", { class: "page" });
    wrap.appendChild(el("h1", { class: "query" }, page.title));
    page.body.forEach(function (t, i) { wrap.appendChild(el("p", { class: i === 0 ? "lead" : "" }, t)); });
    if (page.steps) {
      var sec = el("section", { class: "page-steps", "aria-labelledby": "page-steps-title" });
      sec.appendChild(el("h2", { class: "page-steps-title", id: "page-steps-title" }, page.steps.title));
      var ol = el("ol", { class: "accent-steps" });
      page.steps.items.forEach(function (st, i) {
        var li = el("li", { style: "--accent: var(--accent-" + st.accent + "); --accent-ink: var(--accent-" + st.accent + "-ink)" });
        li.appendChild(el("span", { class: "step-num", "aria-hidden": "true" }, "0" + (i + 1)));
        li.appendChild(el("h3", {}, st.title));
        li.appendChild(el("p", {}, st.text));
        ol.appendChild(li);
      });
      sec.appendChild(ol);
      wrap.appendChild(sec);
    }
    (page.after || []).forEach(function (t) { wrap.appendChild(el("p", {}, t)); });
    if (page.note) wrap.appendChild(el("p", { class: "disclaimer" }, page.note));
    if (page.link) {
      var a = el("a", { href: page.link.href, class: "arrow-link" });
      a.appendChild(document.createTextNode(page.link.text + " "));
      a.appendChild(el("span", { "aria-hidden": "true" }, "⟶"));
      wrap.appendChild(el("p", {})).appendChild(a);
    }
    view.appendChild(wrap);
  }

  // ---------- header: menu and search icon ----------

  var menu = document.getElementById("menu");
  var opener = document.getElementById("menu-open");
  opener.addEventListener("click", function () { menu.showModal(); });
  document.getElementById("menu-close").addEventListener("click", function () { menu.close(); });
  menu.addEventListener("click", function (e) {
    if (e.target === menu) menu.close();                 // click on the backdrop
    if (e.target.closest && e.target.closest(".menu-list a")) menu.close();
  });
  menu.addEventListener("close", function () { opener.focus(); });

  document.getElementById("header-search").addEventListener("click", function () {
    if (parseHash().path !== "/" ) location.hash = "#/";
    setTimeout(function () { document.getElementById("home-q").focus(); }, 0);
  });

  document.getElementById("year").textContent = new Date().getFullYear();

  // ---------- start ----------

  function load(url) {
    return fetch(url).then(function (r) { if (!r.ok) throw new Error(url); return r.json(); });
  }
  Promise.all([load("content/categories.json"), load("content/entries.json"), load("content/hts.json"), load("content/hts-suggestions.json"), load("content/section301.json"), load("content/funnel.json")])
    .then(function (res) {
      CATS = res[0].categories;
      window.MikeHTS.load(res[2], res[3], CATS);
      window.MikeHTS.loadSection301(res[4]);
      window.MikeContent = { categories: CATS, entries: res[1].entries, sources: res[1].sources, hts: res[2] };
      ENTRIES = res[1].entries;
      SOURCES = res[1].sources;
      FUNNEL = res[5];
      window.addEventListener("hashchange", route);
      route();
    })
    .catch(function () {
      document.getElementById("home-hint").textContent = "Mike couldn't load its content. Open it from a local server (see README), not as a file.";
    });
})();
