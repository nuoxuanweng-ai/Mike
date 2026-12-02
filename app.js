(function () {
  var products = window.SAMPLE_DATA.products;
  var SOURCES = window.SOURCES;
  var TABS = ["overview", "notice", "plan"];

  function el(tag, attrs, text) {
    var node = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) { node.setAttribute(k, attrs[k]); });
    if (text) node.textContent = text;
    return node;
  }

  function sampleWord(text) {
    return el("span", { class: "sample-word" }, text || " (sample)");
  }

  function factLine(label, value, sample) {
    var row = el("p", { class: "fact-line" });
    row.appendChild(el("span", { class: "fact-label" }, label + ": "));
    row.appendChild(el("strong", {}, value));
    if (sample !== false) row.appendChild(sampleWord());
    return row;
  }

  function digits(s) { return String(s).replace(/[^0-9]/g, ""); }

  // ---------- Search ----------

  function score(p, query) {
    var q = query.toLowerCase().trim();
    if (!q) return 0;
    var qd = digits(q);
    var s = 0;
    if (qd.length >= 2 && digits(p.hts).indexOf(qd) === 0) s += 10;
    if (p.brand.toLowerCase().indexOf(q) !== -1 || q.indexOf(p.brand.toLowerCase()) !== -1) s += 8;
    var hay = [p.name, p.brand, p.blurb, p.madeIn].concat(p.keywords).join(" ").toLowerCase();
    q.split(/[^a-z0-9-]+/).forEach(function (word) {
      if (word.length < 2 || /^[0-9]+$/.test(word)) return;
      if (p.keywords.indexOf(word) !== -1) s += 3;
      else if (hay.indexOf(word) !== -1) s += 1;
    });
    return s;
  }

  function search(query) {
    return products
      .map(function (p) { return { p: p, s: score(p, query) }; })
      .filter(function (r) { return r.s > 0; })
      .sort(function (a, b) { return b.s - a.s; })
      .map(function (r) { return r.p; });
  }

  function showResults(query) {
    var box = document.getElementById("results");
    box.textContent = "";
    if (!query.trim()) {
      box.appendChild(el("p", { class: "message" }, "Type a product, brand or HTS code to search."));
      return;
    }
    var found = search(query);
    if (found.length === 1) {
      location.hash = "#/p/" + found[0].id + "/overview";
      return;
    }
    if (!found.length) {
      box.appendChild(el("p", { class: "message" }, "No sample product matches \"" + query + "\" yet. This demo has 3 sample products: try alarm clock, mug or t-shirt."));
      return;
    }
    box.appendChild(el("p", { class: "result-count" }, found.length + " sample products match"));
    var list = el("ul", { class: "result-list" });
    found.forEach(function (p) {
      var li = el("li");
      var a = el("a", { href: "#/p/" + p.id + "/overview" });
      a.appendChild(el("strong", {}, p.name));
      a.appendChild(el("span", {}, p.brand + " · HTS " + p.hts + " · made in " + p.madeIn));
      li.appendChild(a);
      list.appendChild(li);
    });
    box.appendChild(list);
  }

  document.getElementById("search-form").addEventListener("submit", function (e) {
    e.preventDefault();
    showResults(document.getElementById("search-input").value);
  });
  document.querySelectorAll(".chip").forEach(function (chip) {
    chip.addEventListener("click", function () {
      document.getElementById("search-input").value = chip.getAttribute("data-q");
      showResults(chip.getAttribute("data-q"));
    });
  });

  // ---------- Product page ----------

  function renderHead(p) {
    var head = document.getElementById("product-head");
    head.textContent = "";
    head.className = "panel product-card" + (p.image ? "" : " no-image");
    if (p.image) {
      var figure = el("figure", { class: "product-image" });
      figure.appendChild(el("img", { src: p.image, alt: p.imageAlt, width: "800", height: "800" }));
      figure.appendChild(el("figcaption", {}, p.imageCaption));
      head.appendChild(figure);
    }
    var info = el("div", { class: "product-info" });
    info.appendChild(el("span", { class: "sample-tag" }, "Sample product"));
    var brand = el("p", { class: "brand" });
    brand.appendChild(el("span", {}, p.brand));
    brand.appendChild(el("span", { class: "sample-word" }, p.brandNote));
    info.appendChild(brand);
    info.appendChild(el("h1", { class: "product-name" }, p.name));
    info.appendChild(el("p", {}, p.blurb));
    if (p.realLink) {
      var real = el("p", { class: "real-link" });
      real.appendChild(el("a", { href: p.realLink, target: "_blank", rel: "noopener noreferrer" }, p.realLinkText));
      info.appendChild(real);
    }
    var facts = el("dl", { class: "facts" });
    facts.appendChild(el("dt", {}, "HTS code"));
    var htsDd = el("dd", {}, p.hts);
    htsDd.appendChild(sampleWord());
    facts.appendChild(htsDd);
    facts.appendChild(el("dt", {}, "Made in"));
    var madeDd = el("dd", {}, p.madeIn);
    madeDd.appendChild(sampleWord());
    facts.appendChild(madeDd);
    info.appendChild(facts);
    head.appendChild(info);
  }

  function sourceList(ids) {
    var ul = el("ul", { class: "source-list" });
    ids.forEach(function (id) {
      var s = SOURCES[id];
      var li = el("li");
      li.appendChild(el("a", { href: s.url, target: "_blank", rel: "noopener noreferrer" }, s.name));
      li.appendChild(el("span", {}, s.by + ". " + s.what));
      ul.appendChild(li);
    });
    return ul;
  }

  function renderOverview(p, panel) {
    panel.appendChild(el("h2", {}, "General overview"));
    panel.appendChild(el("h3", { class: "sub" }, "Rules this product likely has to meet"));
    var list = el("ul", { class: "compliance" });
    p.compliance.forEach(function (c) {
      var li = el("li");
      li.appendChild(el("strong", {}, c.title));
      li.appendChild(el("p", {}, c.text));
      var a = el("a", { href: SOURCES[c.source].url, target: "_blank", rel: "noopener noreferrer" }, "Read the rule: " + SOURCES[c.source].name);
      li.appendChild(a);
      list.appendChild(li);
    });
    panel.appendChild(list);
    panel.appendChild(el("p", { class: "hub-note" }, "Sample guidance for the demo. Check your own product with a licensed customs broker."));

    panel.appendChild(el("h3", { class: "sub" }, "Where to stay updated: for this product"));
    panel.appendChild(sourceList(p.sources));
    panel.appendChild(el("h3", { class: "sub" }, "Where to stay updated: for every importer"));
    var general = window.GENERAL_SOURCES.filter(function (id) { return p.sources.indexOf(id) === -1; });
    panel.appendChild(sourceList(general));
    panel.appendChild(el("p", { class: "hub-note" }, "Links go to real official pages. They are references, not legal advice."));
  }

  function renderNotice(p, panel) {
    var n = p.notice;
    panel.appendChild(el("h2", {}, "A rule change hits this product"));
    panel.appendChild(el("span", { class: "sample-tag" }, "Sample notice"));
    panel.appendChild(el("h3", {}, n.title));
    panel.appendChild(el("p", {}, n.summary));

    var rate = el("p", { class: "rate-jump", id: "rate-jump" });
    rate.appendChild(el("span", { class: "rate-from" }, n.rateFrom));
    rate.appendChild(document.createTextNode(" to "));
    rate.appendChild(el("span", { class: "rate-to" }, n.rateTo));
    rate.appendChild(el("span", { class: "sample-word" }, " (sample rates)"));
    panel.appendChild(rate);

    var max = Math.max(50, n.toPct * 1.2);
    var bar = el("div", { class: "rate-bar", "aria-hidden": "true" });
    var to = el("span", { class: "bar-to" });
    to.style.width = (n.toPct / max * 100) + "%";
    var from = el("span", { class: "bar-from" });
    from.style.width = (n.fromPct / max * 100) + "%";
    bar.appendChild(to);
    bar.appendChild(from);
    panel.appendChild(bar);

    var dates = el("div", { class: "dates" });
    dates.appendChild(factLine("Published", n.published));
    dates.appendChild(factLine("Comments due", n.commentsDue));
    dates.appendChild(factLine("New rate starts", n.startsOn));
    panel.appendChild(dates);

    var watch = el("p", { class: "hub-note" });
    watch.appendChild(document.createTextNode("Real notices like this appear in the "));
    watch.appendChild(el("a", { href: SOURCES.fedReg.url, target: "_blank", rel: "noopener noreferrer" }, "Federal Register"));
    watch.appendChild(document.createTextNode(". You can comment on them at "));
    watch.appendChild(el("a", { href: SOURCES.regs.url, target: "_blank", rel: "noopener noreferrer" }, "Regulations.gov"));
    watch.appendChild(document.createTextNode("."));
    panel.appendChild(watch);

    var next = el("a", { href: "#/p/" + p.id + "/plan", class: "primary button-link" }, "See sample plans");
    panel.appendChild(next);
  }

  function renderPlan(p, panel) {
    panel.appendChild(el("h2", {}, "Sample plans: ways to respond"));
    var list = el("ol", { id: "plan-list" });
    p.plan.forEach(function (way) {
      var item = el("li", { class: "way" });
      item.appendChild(el("h3", {}, way.name));
      item.appendChild(el("p", {}, way.what));
      var cost = el("p", { class: "cost" });
      cost.appendChild(el("span", { class: "fact-label" }, "Cost: "));
      cost.appendChild(el("strong", {}, way.cost));
      cost.appendChild(sampleWord());
      item.appendChild(cost);
      list.appendChild(item);
    });
    panel.appendChild(list);

    var ask = el("div", { class: "ask" });
    ask.appendChild(el("p", {}, "Want notices like this for the products you import?"));
    var btn = el("button", { type: "button", id: "get-notices", class: "primary" }, "Get notices for my products");
    var msg = el("p", { id: "ask-message", role: "status" });
    btn.addEventListener("click", function () {
      msg.textContent = "Notices for your own products aren't built yet.";
    });
    ask.appendChild(btn);
    ask.appendChild(msg);
    panel.appendChild(ask);
  }

  function showProduct(p, tab) {
    document.getElementById("search-view").hidden = true;
    document.getElementById("product-view").hidden = false;
    renderHead(p);

    document.querySelectorAll(".tabs a").forEach(function (a) {
      var key = a.getAttribute("data-tab");
      a.setAttribute("href", "#/p/" + p.id + "/" + key);
      a.className = "tab-" + key;
      if (key === tab) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });

    var panel = document.getElementById("tab-panel");
    panel.textContent = "";
    panel.className = "panel panel-" + tab;
    if (tab === "overview") renderOverview(p, panel);
    if (tab === "notice") renderNotice(p, panel);
    if (tab === "plan") renderPlan(p, panel);
    document.title = p.name + " · Tariff notices";
  }

  function showSearch() {
    document.getElementById("product-view").hidden = true;
    document.getElementById("search-view").hidden = false;
    document.title = "Tariff notices";
  }

  // ---------- Routes: #/p/<id>/<tab> ----------

  var lastId = null;
  function route() {
    var m = location.hash.match(/^#\/p\/([a-z0-9-]+)(?:\/([a-z]+))?/);
    var p = m && products.filter(function (x) { return x.id === m[1]; })[0];
    if (!p) { lastId = null; showSearch(); return; }
    var tab = TABS.indexOf(m[2]) !== -1 ? m[2] : "overview";
    var sameProduct = lastId === p.id;
    showProduct(p, tab);
    lastId = p.id;
    if (sameProduct) document.getElementById("tab-panel").focus({ preventScroll: true });
    else window.scrollTo(0, 0);
  }

  window.addEventListener("hashchange", route);
  route();
})();
