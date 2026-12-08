// Product example: one product from the demo company, in three steps (what changed, what it costs,
// your options). Shown on the results page when a search names one of the demo company's products
// (for example "Loftie lamp"); see match().
// What changed comes from the tracked rule (or the sample notice); costs use the demo company's
// illustrative numbers, so the whole block is tagged as a sample.
(function () {
  function el(tag, attrs, text) {
    var n = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) { if (attrs[k] != null) n.setAttribute(k, attrs[k]); });
    if (text != null) n.textContent = text;
    return n;
  }
  function money(n) { return window.MikePlans.money(n); }
  function whole(n) { return "$" + Math.round(n).toLocaleString("en-US"); }
  function round(n) { return Math.round(n).toLocaleString("en-US"); }
  function cost(text) {
    var s = el("strong", { class: "hl hl-up hl-big" });
    s.appendChild(el("span", { class: "hl-arrow", "aria-hidden": "true" }, "▲"));
    s.appendChild(document.createTextNode(text));
    return s;
  }

  // Which demo product a search names: by its distinctive name ("lamp", "night light", "sleep mask")
  // or by the start of its HTS code. Returns the SKU id, or null.
  function match(q) {
    var M = window.MikeDemo;
    var co = M && M.current();
    if (!co || !co.skus || !q) return null;
    var text = " " + q.toLowerCase().replace(/[^a-z0-9. ]+/g, " ").replace(/\s+/g, " ") + " ";
    var digits = q.replace(/\D/g, "");
    var hit = co.skus.filter(function (s) {
      var name = s.product.toLowerCase().replace(/^loftie\s+/, "").replace(/\s*\(.*\)$/, "");
      var single = name.replace(/s$/, "");
      if (text.indexOf(" " + name + " ") !== -1 || text.indexOf(" " + single + " ") !== -1) return true;
      return digits.length >= 6 && s.hts.replace(/\D/g, "").indexOf(digits) === 0;
    })[0];
    return hit ? hit.sku : null;
  }

  function render(box, skuId) {
    box = box || document.getElementById("home-sample");
    var M = window.MikeDemo, P = window.MikePlans, F = window.MikeForecastModel;
    if (!box || !M || !P || !F) return false;
    var co = M.current();
    var rows = co.generate().rows;
    var want = skuId || co.featured;
    var sku = P.summarise(rows).filter(function (s) { return s.sku === want; })[0];
    var scenarios = co.scenarios ? co.scenarios() : P.sampleScenarios();
    var sc = sku && scenarios.filter(function (s) {
      if (!s.points) return false;
      return s.skus ? s.skus.indexOf(sku.sku) !== -1 : P.matches(s, sku);
    })[0];
    box.textContent = "";
    if (!sc) { box.hidden = true; return false; }
    box.hidden = false;
    var imp = P.impact(sku, sc);
    var meta = (co.skus || []).filter(function (x) { return x.sku === sku.sku; })[0] || {};
    var listPrice = meta.price || sku.price;     // the real list price when the company has one

    var head = el("div", { class: "home-sample-head" });
    head.appendChild(el("p", { class: "eyebrow" }, skuId ? "Example for this product" : "See how it works"));
    head.appendChild(el("h2", { class: "home-title", id: "sample-heading" }, "One change, what it costs, what you can do"));
    var tags = el("p", { class: "tag-row" });
    tags.appendChild(el("span", { class: "sample-tag" }, "Sample: illustrative data"));
    if (co.realBrand) tags.appendChild(el("span", { class: "sample-tag" }, co.tag));
    head.appendChild(tags);
    box.appendChild(head);

    var prod = el("div", { class: "home-sample-product" });
    if (meta.image) prod.appendChild(el("img", { src: meta.image, alt: sku.product, class: "home-sample-img" }));
    var pt = el("div");
    pt.appendChild(el("p", { class: "home-sample-name" }, sku.product));
    pt.appendChild(el("p", { class: "cell-sub" }, "HTS " + sku.hts + " · made in " + sku.origin + " · " + (meta.price ? "list price " : "sells for about ") + ("$" + listPrice.toFixed(2))));
    prod.appendChild(pt);
    box.appendChild(prod);

    var ol = el("ol", { class: "sample-steps" });
    function step(n, title, body) {
      var li = el("li");
      li.appendChild(el("span", { class: "step-num", "aria-hidden": "true" }, "0" + n));
      li.appendChild(el("h3", {}, title));
      li.appendChild(body);
      ol.appendChild(li);
    }

    // 1. What changed
    var b1 = el("div");
    var started = sc.inEffect ? sc.startedOn : sc.effective;
    b1.appendChild(el("p", {}, sc.inEffect
      ? "Section 301 adds " + sc.points + "% to the duty on this product because it's made in China."
      : sc.title + ": duty rises " + sc.points + " points."));
    if (started) b1.appendChild(el("p", { class: "hl hl-date" }, (sc.inEffect ? "In effect since " : "Takes effect ") + P.niceDate(P.parseDate(started))));
    else if (sc.inEffect) b1.appendChild(el("p", { class: "hl hl-date" }, "In effect now"));
    if (sc.link) {
      var a = el("a", { href: sc.link, target: sc.kind === "tracked" ? "_blank" : null, rel: sc.kind === "tracked" ? "noopener noreferrer" : null, class: "cell-sub" },
        sc.kind === "tracked" ? "Official notice: " + (sc.linkLabel || "open") : "See the sample notice");
      b1.appendChild(a);
    }
    step(1, "What changed", b1);

    // 2. What it costs you
    var b2 = el("div", { class: "sample-costs" });
    var r1 = el("p"); r1.appendChild(cost(money(imp.extraPerUnit))); r1.appendChild(document.createTextNode(" per unit")); b2.appendChild(r1);
    var r2 = el("p"); r2.appendChild(cost(whole(imp.monthly))); r2.appendChild(document.createTextNode(" a month")); b2.appendChild(r2);
    b2.appendChild(el("p", { class: "cell-sub" }, "At a " + money(sku.fob) + " factory cost (FOB) and about " + round(sku.avgMonthlyUnits) + " units a month."));
    step(2, sc.inEffect ? "What it costs you" : "What it would cost you", b2);

    // 3. Your options, each with a one-line estimated impact
    var b3 = el("ul", { class: "sample-options" });
    function option(title, impact) {
      var li = el("li");
      li.appendChild(el("strong", {}, title));
      li.appendChild(el("span", {}, impact));
      b3.appendChild(li);
    }
    if (sc.inEffect) {
      option("Adjust order timing and volume", "Timing can't avoid a duty already in force. Each 1,000 units ordered carries about " + whole(imp.extraPerUnit * 1000) + " in this duty, so match orders to demand.");
    } else {
      var plan = P.plan(sku, sc, F.forecastSeries(sku.series, 18));
      option("Adjust order timing and volume", plan.passed
        ? "The order-by date has passed for your lead time, so only stock already shipping can arrive first."
        : "Order about " + round(plan.orderUnits) + " units by " + P.niceDate(plan.orderBy) + " to avoid about " + whole(plan.orderUnits * imp.extraPerUnit) + ".");
    }
    var rise = sc.inEffect ? imp.extraPerUnit : imp.priceRise;
    option("Review pricing", (sc.inEffect ? "Passing the full duty on" : "Holding your margin") + " means about +" + money(rise) + " a unit (" + (rise / listPrice * 100).toFixed(1) + "% on " + ("$" + listPrice.toFixed(2)) + ").");
    option("Explore other manufacturing locations", "Made outside " + sku.origin + ", this " + (sc.inEffect ? "duty" : "change") + " wouldn't apply: about " + whole(imp.monthly) + " a month saved, before any change in unit cost or freight.");
    step(3, "Your options", b3);
    box.appendChild(ol);

    var foot = el("p", { class: "home-sample-foot" });
    foot.appendChild(document.createTextNode("Estimates only. "));
    if (co.credit && meta.image) foot.appendChild(document.createTextNode(co.credit + " "));
    var more = el("a", { href: "#/dashboard", class: "arrow-link" });
    more.appendChild(document.createTextNode("Explore the full dashboard "));
    more.appendChild(el("span", { "aria-hidden": "true" }, "⟶"));
    foot.appendChild(more);
    box.appendChild(foot);
    return true;
  }

  window.MikeHomeSample = { render: render, match: match };
})();
