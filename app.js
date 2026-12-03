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
    var cat = (p.category || "").toLowerCase();
    if (q === cat) s += 5;
    q.split(/[^a-z0-9-]+/).forEach(function (word) {
      if (word.length < 2 || /^[0-9]+$/.test(word)) return;
      if (p.keywords.indexOf(word) !== -1) s += 3;
      else if (hay.indexOf(word) !== -1) s += 1;
      else if (word.length > 3 && cat.indexOf(word) !== -1) s += 1;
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
    var exactCat = products.filter(function (p) { return p.category.toLowerCase() === query.trim().toLowerCase(); });
    if (exactCat.length) {
      listProducts(box, exactCat, exactCat[0].category + ": " + exactCat.length + " sample products");
      return;
    }
    var found = search(query);
    if (found.length === 1) {
      location.hash = "#/p/" + found[0].id + "/overview";
      return;
    }
    if (!found.length) {
      box.appendChild(el("p", { class: "message" }, "No sample product matches \"" + query + "\" yet. This demo has " + products.length + " sample products. Try earbuds, olive oil, ibuprofen or toys, or browse by category below."));
      return;
    }
    listProducts(box, found, found.length + " sample products match");
  }

  function listProducts(box, found, heading) {
    box.appendChild(el("p", { class: "result-count" }, heading));
    var list = el("ul", { class: "result-list" });
    found.forEach(function (p) {
      var li = el("li");
      var a = el("a", { href: "#/p/" + p.id + "/overview" });
      var top = el("span", { class: "result-top" });
      top.appendChild(el("strong", {}, p.name));
      top.appendChild(el("span", { class: "cat-tag" }, p.category));
      a.appendChild(top);
      a.appendChild(el("span", {}, p.brand + (p.realLink ? "" : " (sample)") + " · HTS " + p.hts + " · made in " + p.madeIn));
      li.appendChild(a);
      list.appendChild(li);
    });
    box.appendChild(list);
  }

  // Browse by category
  var catGrid = document.getElementById("category-grid");
  if (catGrid && window.CATEGORIES) {
    window.CATEGORIES.forEach(function (c) {
      var count = products.filter(function (p) { return p.category === c.name; }).length;
      var b = el("button", { type: "button", class: "cat-tile" });
      b.appendChild(el("strong", {}, c.name));
      b.appendChild(el("span", {}, c.blurb));
      b.appendChild(el("span", { class: "cat-count" }, count + " sample products"));
      b.addEventListener("click", function () {
        var box = document.getElementById("results");
        box.textContent = "";
        listProducts(box, products.filter(function (p) { return p.category === c.name; }), c.name + ": " + count + " sample products");
        box.scrollIntoView({ behavior: "smooth", block: "center" });
      });
      catGrid.appendChild(b);
    });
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
      var img = el("img", { src: p.image, alt: p.imageAlt, width: "800", height: "800", referrerpolicy: "no-referrer" });
      // If the brand moves or blocks the photo, drop it and show the text-only layout.
      img.addEventListener("error", function () {
        figure.remove();
        head.classList.add("no-image");
      });
      figure.appendChild(img);
      figure.appendChild(el("figcaption", {}, p.imageCaption));
      head.appendChild(figure);
    }
    var info = el("div", { class: "product-info" });
    var tags = el("div", { class: "tag-row" });
    tags.appendChild(el("span", { class: "sample-tag" }, p.realLink ? "Real brand, sample data" : "Sample product"));
    tags.appendChild(el("span", { class: "cat-tag" }, p.category));
    info.appendChild(tags);
    var brand = el("p", { class: "brand" });
    brand.appendChild(el("span", {}, p.brand));
    brand.appendChild(el("span", { class: "sample-word" }, p.brandNote));
    info.appendChild(brand);
    if (p.company) info.appendChild(el("p", { class: "company" }, p.company));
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
    htsDd.appendChild(sampleWord(p.htsNote ? " (sample, " + p.htsNote + ")" : " (sample)"));
    facts.appendChild(htsDd);
    facts.appendChild(el("dt", {}, "Made in"));
    var madeDd = el("dd", {}, p.madeIn);
    var status = p.origin ? p.origin.status : "sample";
    madeDd.appendChild(sampleWord(status === "brand" ? " (from the brand)" : status === "reported" ? " (reported)" : status === "unconfirmed" ? " (sample, not confirmed)" : " (sample)"));
    facts.appendChild(madeDd);
    if (p.importedPart) {
      facts.appendChild(el("dt", {}, "Imported part"));
      var impDd = el("dd", {}, p.importedPart + " from " + p.importedFrom);
      impDd.appendChild(sampleWord());
      facts.appendChild(impDd);
    }
    info.appendChild(facts);
    if (p.origin) {
      var note = el("p", { class: "origin-note" }, p.origin.text + " ");
      if (p.origin.url) note.appendChild(el("a", { href: p.origin.url, target: "_blank", rel: "noopener noreferrer" }, "Source: " + p.origin.source));
      info.appendChild(note);
    }
    if (p.realLink) {
      info.appendChild(el("p", { class: "real-note" }, "Real brand and product. Landit is not affiliated with " + p.brand + ". Tariff notices, rates, costs, sales and plans on this page are sample data."));
    }
    head.appendChild(info);
  }

  // ---------- Your business: details the user types in ----------

  var COUNTRIES = ["Bangladesh", "Canada", "China", "Germany", "Greece", "India", "Italy", "Japan", "Malaysia", "Mexico", "Portugal", "South Korea", "Spain", "Taiwan", "Thailand", "Tunisia", "Turkey", "United States", "Vietnam", "Other"];
  var FREQUENCIES = [
    { label: "Every month", perYear: 12 },
    { label: "Every 2 to 3 months", perYear: 5 },
    { label: "Twice a year", perYear: 2 },
    { label: "Once a year", perYear: 1 }
  ];
  var SIZES = ["Just me", "2 to 10 people", "11 to 50 people", "51 or more people"];
  var SHARES = ["Under 25%", "25% to 50%", "Over 50%"];
  var profiles = {};   // kept per product while the page is open
  var editing = {};

  function money(n) {
    return "$" + Math.round(n).toLocaleString("en-US");
  }

  function field(id, labelText, control, hint) {
    var wrap = el("div", { class: "field" });
    wrap.appendChild(el("label", { for: id }, labelText));
    if (hint) wrap.appendChild(el("span", { class: "hint", id: id + "-hint" }, hint));
    control.id = id;
    if (hint) control.setAttribute("aria-describedby", id + "-hint");
    wrap.appendChild(control);
    wrap.appendChild(el("span", { class: "field-error", id: id + "-error" }));
    return wrap;
  }

  function selectOf(options, value) {
    var s = el("select");
    options.forEach(function (o) {
      var label = typeof o === "string" ? o : o.label;
      var opt = el("option", { value: label }, label);
      if (label === value) opt.selected = true;
      s.appendChild(opt);
    });
    return s;
  }

  function numberInput(value, placeholder) {
    var i = el("input", { type: "text", inputmode: "decimal", autocomplete: "off", placeholder: placeholder });
    if (value !== undefined && value !== null) i.value = value;
    return i;
  }

  function readNumber(form, id) {
    var raw = form.querySelector("#" + id).value.replace(/[$,\s]/g, "");
    if (raw === "") return { empty: true };
    var n = Number(raw);
    return (isFinite(n) && n >= 0) ? { value: n } : { bad: true };
  }

  function profileFigures(p, prof) {
    var freq = FREQUENCIES.filter(function (f) { return f.label === prof.frequency; })[0];
    var unitsYear = prof.units * freq.perYear;
    var valueYear = unitsYear * prof.unitCost;
    var extraDuty = valueYear * (p.notice.toPct - p.notice.fromPct) / 100;
    var salesYear = prof.monthlySales * 12;
    return {
      unitsYear: unitsYear,
      valueYear: valueYear,
      extraDuty: extraDuty,
      salesYear: salesYear,
      shareOfSales: salesYear > 0 ? extraDuty / salesYear * 100 : null
    };
  }

  function renderProfile(p) {
    var box = document.getElementById("profile");
    box.textContent = "";
    var prof = profiles[p.id];

    if (prof && !editing[p.id]) {
      var top = el("div", { class: "profile-top" });
      top.appendChild(el("h2", { id: "profile-heading" }, "Your import at a glance"));
      var edit = el("button", { type: "button", class: "link-button" }, "Edit details");
      edit.addEventListener("click", function () { editing[p.id] = true; renderProfile(p); document.getElementById("pf-what").focus(); });
      top.appendChild(edit);
      box.appendChild(top);

      var f = profileFigures(p, prof);
      var grid = el("dl", { class: "glance" });
      [
        ["Product", prof.what],
        ["Made in", prof.origin],
        ["How often you import", prof.frequency],
        ["Units a year", f.unitsYear.toLocaleString("en-US")],
        ["Import value a year", money(f.valueYear)],
        ["Sales of this product a year", money(f.salesYear)],
        ["Team size", prof.size],
        ["Share of your sales", prof.share]
      ].forEach(function (pair) {
        var item = el("div");
        item.appendChild(el("dt", {}, pair[0]));
        item.appendChild(el("dd", {}, pair[1]));
        grid.appendChild(item);
      });
      box.appendChild(grid);
      box.appendChild(el("p", { class: "hub-note" }, "From the numbers you typed. Kept on this page only, never sent anywhere."));
      return;
    }

    box.appendChild(el("h2", { id: "profile-heading" }, "Tell us about your import"));
    box.appendChild(el("p", { class: "profile-intro" }, "Add a few details to see what the tariff change could cost your business. All fields help, none are sent anywhere."));

    var form = el("form", { novalidate: "", class: "profile-form" });
    var v = prof || {};
    var grid2 = el("div", { class: "field-grid" });
    var what = el("input", { type: "text", autocomplete: "off" });
    what.value = v.what || p.name;
    grid2.appendChild(field("pf-what", "What you import", what));
    grid2.appendChild(field("pf-origin", "Made in (country of origin)", selectOf(COUNTRIES, v.origin || p.importedFrom || p.madeIn)));
    grid2.appendChild(field("pf-frequency", "How often you import", selectOf(FREQUENCIES, v.frequency || "Every 2 to 3 months")));
    grid2.appendChild(field("pf-units", "Units per order", numberInput(v.units, "e.g. 2000")));
    grid2.appendChild(field("pf-cost", "Cost per unit from your supplier ($)", numberInput(v.unitCost, "e.g. 32")));
    grid2.appendChild(field("pf-sales", "Average monthly sales of this product ($)", numberInput(v.monthlySales, "e.g. 40000")));
    grid2.appendChild(field("pf-size", "Team size", selectOf(SIZES, v.size || "2 to 10 people")));
    grid2.appendChild(field("pf-share", "Share of your total sales from this product", selectOf(SHARES, v.share || "25% to 50%")));
    form.appendChild(grid2);

    var actions = el("div", { class: "form-actions" });
    actions.appendChild(el("button", { type: "submit", class: "primary" }, "Save my details"));
    var fill = el("button", { type: "button", class: "link-button" }, "Fill with sample numbers");
    fill.addEventListener("click", function () {
      form.querySelector("#pf-units").value = "2000";
      form.querySelector("#pf-cost").value = "32";
      form.querySelector("#pf-sales").value = "40000";
    });
    actions.appendChild(fill);
    form.appendChild(actions);
    var formMsg = el("p", { class: "form-message", role: "status" });
    form.appendChild(formMsg);

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var ok = true;
      var nums = {};
      [["pf-units", "units", "Enter how many units are in each order, like 2000."],
       ["pf-cost", "unitCost", "Enter what one unit costs you, like 32."],
       ["pf-sales", "monthlySales", "Enter your average monthly sales, like 40000."]].forEach(function (r) {
        var res = readNumber(form, r[0]);
        var err = form.querySelector("#" + r[0] + "-error");
        var input = form.querySelector("#" + r[0]);
        if (res.empty || res.bad) {
          err.textContent = res.bad ? "Use a number with no letters." : r[2];
          input.setAttribute("aria-invalid", "true");
          ok = false;
        } else {
          err.textContent = "";
          input.removeAttribute("aria-invalid");
          nums[r[1]] = res.value;
        }
      });
      if (!ok) {
        formMsg.textContent = "Some details need fixing. See the notes above.";
        return;
      }
      profiles[p.id] = {
        what: form.querySelector("#pf-what").value.trim() || p.name,
        origin: form.querySelector("#pf-origin").value,
        frequency: form.querySelector("#pf-frequency").value,
        size: form.querySelector("#pf-size").value,
        share: form.querySelector("#pf-share").value,
        units: nums.units,
        unitCost: nums.unitCost,
        monthlySales: nums.monthlySales
      };
      editing[p.id] = false;
      route();
      document.getElementById("profile").focus();
    });

    box.appendChild(form);
  }

  function renderImpact(p, panel) {
    var prof = profiles[p.id];
    var block = el("div", { class: "impact" });
    block.appendChild(el("h3", {}, "What this could cost you"));
    if (!prof) {
      block.appendChild(el("p", {}, "Add your import details above to see the extra duty for your business."));
      panel.appendChild(block);
      return;
    }
    var f = profileFigures(p, prof);
    var big = el("p", { class: "impact-number" });
    big.appendChild(el("strong", {}, money(f.extraDuty)));
    big.appendChild(document.createTextNode(" more duty a year"));
    block.appendChild(big);
    block.appendChild(el("p", {}, f.unitsYear.toLocaleString("en-US") + " units a year × " + money(prof.unitCost) +
      " each = " + money(f.valueYear) + " imported. The rate rise adds " +
      (p.notice.toPct - p.notice.fromPct) + " points on that."));
    if (f.shareOfSales !== null) {
      block.appendChild(el("p", {}, "That is about " + f.shareOfSales.toFixed(1) + "% of your yearly sales of this product (" + money(f.salesYear) + ")."));
    }
    var noticeFrom = p.importedFrom || p.madeIn;
    if (prof.origin !== noticeFrom) {
      block.appendChild(el("p", { class: "impact-warn" }, "This sample notice is for goods from " + noticeFrom + ". Yours come from " + prof.origin + ", so a different rate may apply."));
    }
    block.appendChild(el("p", { class: "hub-note" }, "Estimate from your numbers and sample rates. Not a duty quote."));
    panel.appendChild(block);
  }

  // Official sites that open with the product already searched.
  // Only the product's search words or HTS code go in the link, never business details.
  var PREFILL = {
    fedReg: function (p) { return { url: "https://www.federalregister.gov/documents/search?conditions%5Bterm%5D=" + encodeURIComponent(p.searchTerm), term: p.searchTerm }; },
    rulings: function (p) { return { url: "https://rulings.cbp.gov/search?term=" + encodeURIComponent(p.hts), term: p.hts }; }
    // hts.usitc.gov was down when tested, so it stays a plain link until its search link is confirmed.
  };

  function linkFor(id, p) {
    var s = SOURCES[id];
    var pre = p && PREFILL[id] ? PREFILL[id](p) : null;
    return { url: pre ? pre.url : s.url, term: pre ? pre.term : null };
  }

  function sourceList(ids, p) {
    var ul = el("ul", { class: "source-list" });
    ids.forEach(function (id) {
      var s = SOURCES[id];
      var link = linkFor(id, p);
      var li = el("li");
      var a = el("a", { href: link.url, target: "_blank", rel: "noopener noreferrer" }, s.name);
      li.appendChild(a);
      li.appendChild(el("span", {}, s.by + ". " + s.what));
      if (link.term) {
        var pill = el("span", { class: "prefill" });
        pill.appendChild(el("span", { class: "prefill-icon", "aria-hidden": "true" }, "⌕"));
        pill.appendChild(document.createTextNode("Opens with \u201c" + link.term + "\u201d already searched"));
        li.appendChild(pill);
      }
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
    panel.appendChild(sourceList(p.sources, p));
    panel.appendChild(el("h3", { class: "sub" }, "Where to stay updated: for every importer"));
    var general = window.GENERAL_SOURCES.filter(function (id) { return p.sources.indexOf(id) === -1; });
    panel.appendChild(sourceList(general, p));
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

    renderImpact(p, panel);

    var watch = el("p", { class: "hub-note" });
    watch.appendChild(document.createTextNode("Real notices like this appear in the "));
    watch.appendChild(el("a", { href: linkFor("fedReg", p).url, target: "_blank", rel: "noopener noreferrer" }, "Federal Register (search for \u201c" + p.searchTerm + "\u201d)"));
    watch.appendChild(document.createTextNode(". You can comment on them at "));
    watch.appendChild(el("a", { href: SOURCES.regs.url, target: "_blank", rel: "noopener noreferrer" }, "Regulations.gov"));
    watch.appendChild(document.createTextNode("."));
    panel.appendChild(watch);

    var next = el("a", { href: "#/p/" + p.id + "/plan", class: "primary button-link" }, "See sample plans");
    panel.appendChild(next);
  }

  function renderWhy(p, way, id) {
    var box = el("div", { class: "why-box", id: id });
    box.hidden = true;
    var w = way.why;
    var rows = el("dl", { class: "why-rows" });
    [["Why it works", w.reason], ["How the cost was worked out", w.math], ["A good fit if", w.goodIf], ["Watch out for", w.watchOut]]
      .forEach(function (r) {
        var d = el("div");
        d.appendChild(el("dt", {}, r[0]));
        d.appendChild(el("dd", {}, r[1]));
        rows.appendChild(d);
      });
    box.appendChild(rows);

    if (way.links && way.links.length) {
      var refs = el("div", { class: "why-refs" });
      refs.appendChild(el("h4", {}, "Legal references"));
      refs.appendChild(sourceList(way.links, p));
      box.appendChild(refs);
    }

    // With the user's own numbers, show what ordering early could save.
    var prof = profiles[p.id];
    if (way.kind === "early" && prof) {
      var f = profileFigures(p, prof);
      var units = Math.round(f.unitsYear / 4);
      var saved = units * prof.unitCost * (p.notice.toPct - p.notice.fromPct) / 100;
      box.appendChild(el("p", { class: "why-yours" }, "With your numbers: 3 months is about " + units.toLocaleString("en-US") +
        " units, so ordering early could avoid about " + money(saved) + " in extra duty."));
    }
    box.appendChild(el("p", { class: "hub-note" }, "Sample reasoning for the demo. Check your own case with a licensed customs broker."));
    return box;
  }

  function renderPlan(p, panel) {
    panel.appendChild(el("h2", {}, "Sample plans: ways to respond"));
    var list = el("ol", { id: "plan-list" });
    p.plan.forEach(function (way, i) {
      var item = el("li", { class: "way" });
      var top = el("div", { class: "way-top" });
      top.appendChild(el("h3", {}, way.name));
      item.appendChild(top);
      item.appendChild(el("p", {}, way.what));
      var cost = el("p", { class: "cost" });
      cost.appendChild(el("span", { class: "fact-label" }, "Cost: "));
      cost.appendChild(el("strong", {}, way.cost));
      cost.appendChild(sampleWord());
      item.appendChild(cost);

      var actions = el("div", { class: "way-actions" });
      top.appendChild(actions);

      function toggle(btn, box, openText, closedText) {
        btn.addEventListener("click", function () {
          var open = box.hidden;
          box.hidden = !open;
          btn.setAttribute("aria-expanded", String(open));
          btn.textContent = open ? openText : closedText;
        });
      }

      if (way.why) {
        var whyId = "why-" + p.id + "-" + i;
        var btn = el("button", { type: "button", class: "why-button", "aria-expanded": "false", "aria-controls": whyId }, "Why this plan?");
        actions.appendChild(btn);
        var box = renderWhy(p, way, whyId);
        item.appendChild(box);
        toggle(btn, box, "Hide the logic", "Why this plan?");
      }

      // Pricing plans: forecast the effect with the user's own sales history.
      if (way.kind === "price" && window.LanditForecast) {
        var fcId = "fc-" + p.id + "-" + i;
        var fcBtn = el("button", { type: "button", class: "why-button fc-button", "aria-expanded": "false", "aria-controls": fcId }, "Forecast with my sales");
        actions.appendChild(fcBtn);
        var fcBox = el("div", { class: "fc-box", id: fcId });
        fcBox.hidden = true;
        fcBox.appendChild(window.LanditForecast.render(p, way, profiles[p.id]));
        item.appendChild(fcBox);
        toggle(fcBtn, fcBox, "Hide the forecast", "Forecast with my sales");
      }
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
    renderProfile(p);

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
    document.title = p.name + " · Landit";
  }

  function showSearch() {
    document.getElementById("product-view").hidden = true;
    document.getElementById("search-view").hidden = false;
    document.title = "Landit";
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
