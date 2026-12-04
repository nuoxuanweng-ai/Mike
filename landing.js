// Landing page, filters, search results, sample-product lists and simple pages.
// Content comes from content/*.json. Product pages (#/p/...) are drawn by app.js.
(function () {
  var CATS = [];          // from content/categories.json
  var ENTRIES = [];       // from content/entries.json
  var SOURCES = {};
  var homeSelected = [];  // filters picked on the landing page before searching
  var lastListHash = "#/";     // where "Back" on a product page goes
  var lastResultsHash = "#/";  // where "Back" on a sample list goes

  var views = ["home-view", "results-view", "samples-view", "page-view"];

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

    if (r.path === "/search") {
      lastListHash = lastResultsHash = location.hash;
      var f = (r.params.get("f") || "").split(",").filter(function (id) { return cat(id); });
      renderResults(r.params.get("q") || "", f);
      show("results-view");
      document.title = (r.params.get("q") || "Browse") + " · Landit";
    } else if (/^\/samples\//.test(r.path)) {
      lastListHash = location.hash;
      renderSamples(r.path.split("/")[2]);
      show("samples-view");
    } else if (PAGES[r.path]) {
      renderPage(r.path);
      show("page-view");
      document.title = PAGES[r.path].title + " · Landit";
    } else {
      show("home-view");
      document.title = "Landit";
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
    location.hash = searchHash(q, homeSelected);
  });

  function renderResults(q, filters) {
    var view = document.getElementById("results-view");
    view.textContent = "";
    var wrap = el("div", { class: "results" });
    view.appendChild(wrap);

    // Compact search bar to refine the query
    var form = el("form", { class: "search search-compact", role: "search", novalidate: true });
    form.appendChild(el("label", { for: "results-q", class: "visually-hidden" }, "What are you importing?"));
    var field = el("div", { class: "search-field" });
    var input = el("input", { id: "results-q", type: "search", autocomplete: "off", spellcheck: "false", placeholder: "Search another product" });
    input.value = q;
    field.appendChild(input);
    var submit = el("button", { type: "submit", class: "search-submit", "aria-label": "Search" });
    submit.innerHTML = '<svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true"><circle cx="8.5" cy="8.5" r="5.8" stroke="currentColor" stroke-width="1.2" fill="none"/><path d="M13 13l4.5 4.5" stroke="currentColor" stroke-width="1.2"/></svg>';
    field.appendChild(submit);
    form.appendChild(field);
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      location.hash = searchHash(input.value.trim(), filters);
    });
    wrap.appendChild(form);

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

    var body = el("div", { class: "results-body" });
    wrap.appendChild(body);

    var matched = [];
    var classifying = q
      ? window.LanditClassify.classify(q, CATS).then(function (r) { matched = r.map(function (m) { return m.id; }); })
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

      shown.forEach(function (id) {
        var supporting = q && matched.indexOf(id) === -1 && !active.length;
        var notMatched = q && matched.length && matched.indexOf(id) === -1 && active.length;
        body.appendChild(renderCategory(cat(id), { supporting: supporting, notMatched: notMatched }));
      });
    }
  }

  function renderNoMatch(body, q) {
    var box = el("div", { class: "no-match" });
    box.appendChild(el("h2", {}, "We couldn't match “" + q + "” to a category yet."));
    box.appendChild(el("p", {}, "Landit covers consumer electronics and children's products so far. Every import still follows the same basics: an HTS code, duties, customs entry and an origin mark."));
    var a = el("a", { href: searchHash("", ["import-basics"]), class: "arrow-link" });
    a.appendChild(document.createTextNode("Start with Import & Export Basics "));
    a.appendChild(el("span", { "aria-hidden": "true" }, "⟶"));
    box.appendChild(el("p", {})).appendChild(a);
    body.appendChild(box);
  }

  function renderCategory(c, opts) {
    var section = el("section", { class: "cat-block" + (opts.supporting ? " is-supporting" : ""), style: accentStyle(c.id), "aria-labelledby": "cat-" + c.id });
    var head = el("div", { class: "cat-head" });
    var label = el("h2", { class: "cat-label", id: "cat-" + c.id });
    label.appendChild(el("span", { class: "cat-dot", "aria-hidden": "true" }));
    label.appendChild(document.createTextNode(c.label));
    head.appendChild(label);
    if (opts.supporting) head.appendChild(el("p", { class: "cat-note" }, "Applies to every import."));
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
    wrap.appendChild(el("p", { class: "lead" }, "These made-up products show how Landit could alert you to a tariff or rule change and help you plan a response. Brands, HTS codes, rates, notices, costs and plans are illustrative, not real or verified."));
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
    document.title = "Sample products · Landit";
  }

  // ---------- simple pages ----------

  var PAGES = {
    "/about": {
      title: "About",
      body: [
        "Landit helps small and mid-size US importers understand which federal rules may apply to a product before they import it, without an in-house compliance team.",
        "We start with heavily regulated categories, consumer electronics and children's products, and explain them in plain English with a link to the official source for every requirement.",
        "Landit is general information, not legal advice. Confirm requirements with a licensed customs broker or the relevant agency."
      ]
    },
    "/how-it-works": {
      title: "How it works",
      body: [
        "Describe your product in your own words. Landit matches it to one or more product categories. Today that's simple keyword matching; a smarter classifier will replace it later.",
        "For each matched category you'll see a plain-English overview, the federal agencies likely involved, a checklist of requirements that may apply, and the documents you'll typically need.",
        "Every requirement links to an official government page. Anything we haven't confirmed yet is marked “TODO: verify” so you know not to rely on it.",
        "Use the filters to narrow or widen what you see. Import & Export Basics covers what applies to every shipment: HTS codes, duties, customs entry, brokers, the importer of record and origin marking."
      ],
      link: { href: "#/search?f=using-landit", text: "Read the Using Landit guides" }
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
  Promise.all([load("content/categories.json"), load("content/entries.json")])
    .then(function (res) {
      CATS = res[0].categories;
      ENTRIES = res[1].entries;
      SOURCES = res[1].sources;
      window.addEventListener("hashchange", route);
      route();
    })
    .catch(function () {
      document.getElementById("home-hint").textContent = "Landit couldn't load its content. Open it from a local server (see README), not as a file.";
    });
})();
