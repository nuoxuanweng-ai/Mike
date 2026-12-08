// The 4-screen live demo: ① alert → ② exposure → ③ decide → ④ sign up.
// Routes: #/demo/alert, #/demo/exposure, #/demo/decide, #/demo/signup, and #/demo/signups (count of saved sign-ups).
// Example company: Loftie (class demo). The rule change is a SAMPLE SCENARIO, not a real announcement.
// Order sizes, costs and option estimates are illustrative. Current duty rates come from the official
// HTS and Section 301 data in content/ (via MikeDemo.dutyParts).
(function () {
  var SIGNUPS_KEY = "mike.signups.v1";
  var TYPE_LABEL = { demo: "Demo request", alerts: "Alerts", "sample-report": "Sample report" };

  // ---- The sample scenario ----
  var SCENARIO = {
    sent: "Dec 8, 2026",
    effective: "Feb 1, 2027",
    from: 0.25, to: 0.50,
    what: "The extra tariff on lamps and LED lights made in China (Section 301) rises from 25% to 50%.",
    hit: ["LF-LAMP", "LF-NIGHT"]
  };
  // Units per purchase order (illustrative).
  var ORDER_UNITS = { "LF-CLOCK": 2400, "LF-LAMP": 1000, "LF-NIGHT": 3000, "LF-MASK": 2000 };

  var STEPS = [
    { slug: "alert", num: "1", title: "Know before it hits" },
    { slug: "exposure", num: "2", title: "See your exposure" },
    { slug: "decide", num: "3", title: "Decide with confidence" },
    { slug: "signup", num: "4", title: "Book a demo" }
  ];

  function el(tag, attrs, text) {
    var n = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (attrs[k] === false || attrs[k] == null) return;
      n.setAttribute(k, attrs[k] === true ? "" : attrs[k]);
    });
    if (text != null) n.textContent = text;
    return n;
  }
  function add(parent, child) { parent.appendChild(child); return child; }
  function money(n) { return "$" + Math.round(n).toLocaleString("en-US"); }
  function pct(r) { var p = r * 100; return (Math.round(p * 10) / 10) + "%"; }

  function company() { return window.MikeDemo.companies.loftie; }

  // One row per product: current rate (official data) and the sample new rate.
  function rows() {
    return company().skus.map(function (s) {
      var d = window.MikeDemo.dutyParts(s.hts, s.origin);
      var oldRate = d.general + d.s301;
      var isHit = SCENARIO.hit.indexOf(s.sku) !== -1;
      var newRate = isHit ? d.general + SCENARIO.to : oldRate;
      var units = ORDER_UNITS[s.sku] || 1000;
      var extra = s.fob * units * (newRate - oldRate);
      return { sku: s, units: units, oldRate: oldRate, newRate: newRate, hit: isHit, extra: extra, todo: !!s.htsTodo,
        general: d.general, s301: d.s301, s301Name: d.s301Name, change: newRate - oldRate };
    });
  }
  function totals(list) {
    var hit = list.filter(function (r) { return r.hit; });
    return { hit: hit, extra: hit.reduce(function (a, r) { return a + r.extra; }, 0) };
  }

  function tags(parent, scenario) {
    var p = add(parent, el("p", { class: "dm-tags" }));
    add(p, el("span", { class: "sample-tag" }, "Sample data"));
    if (scenario) add(p, el("span", { class: "sample-tag" }, "Sample scenario: illustrative"));
    add(p, el("span", { class: "dm-tag-note" }, company().tag + "."));
  }

  function nav(wrap, active) {
    var ol = add(wrap, el("ol", { class: "dm-nav", "aria-label": "Demo steps" }));
    STEPS.forEach(function (s) {
      var li = add(ol, el("li"));
      var a = add(li, el("a", { href: "#/demo/" + s.slug, class: "dm-nav-link", "aria-current": s.slug === active ? "step" : null }));
      add(a, el("span", { class: "dm-nav-num", "aria-hidden": "true" }, s.num));
      add(a, el("span", {}, s.title));
    });
  }

  function head(wrap, step, lead) {
    var s = STEPS.filter(function (x) { return x.slug === step; })[0];
    add(wrap, el("h1", { class: "dm-title", id: "dm-heading", tabindex: "-1" }, s.title));
    if (lead) add(wrap, el("p", { class: "dm-lead" }, lead));
  }

  function nextLink(parent, href, text, mint) {
    var a = add(parent, el("a", { href: href, class: mint ? "dm-btn dm-btn-mint" : "dm-btn" }));
    a.appendChild(document.createTextNode(text + " "));
    add(a, el("span", { "aria-hidden": "true" }, "⟶"));
    return a;
  }

  // ---------- ① Know before it hits ----------
  function alertScreen(wrap) {
    head(wrap, "alert", "Mike watches the rules for your products and emails you the moment one changes.");
    var t = totals(rows());
    var mail = add(wrap, el("article", { class: "dm-mail", "aria-label": "Example alert email" }));
    var top = add(mail, el("div", { class: "dm-mail-head" }));
    var meta = add(top, el("dl", { class: "dm-mail-meta" }));
    [["From", "Mike Alerts"], ["To", "Loftie operations team"], ["Date", SCENARIO.sent]].forEach(function (p) {
      add(meta, el("dt", {}, p[0])); add(meta, el("dd", {}, p[1]));
    });
    add(mail, el("h2", { class: "dm-mail-subject" }, "A trade rule changed that affects " + t.hit.length + " of your products."));
    var body = add(mail, el("div", { class: "dm-mail-body" }));
    var rows1 = add(body, el("dl", { class: "dm-facts" }));
    add(rows1, el("dt", {}, "What changed"));
    var dd = add(rows1, el("dd"));
    dd.appendChild(document.createTextNode(SCENARIO.what + " "));
    add(dd, el("span", { class: "hl-date" }, "Starts " + SCENARIO.effective));
    add(rows1, el("dt", {}, "Your products hit"));
    add(rows1, el("dd", {}, t.hit.map(function (r) { return r.sku.product; }).join(" and ")));
    add(rows1, el("dt", {}, "Extra cost"));
    var cost = add(rows1, el("dd"));
    add(cost, el("span", { class: "hl-up" }, "▲ about " + money(t.extra) + " per order"));
    var cta = add(body, el("p", { class: "dm-actions" }));
    nextLink(cta, "#/demo/exposure", "See my exposure", true);
    tags(wrap, true);
  }

  // ---------- ② See your exposure ----------
  var REQ_LINKS = { "LF-CLOCK": "#/search?q=Loftie%20alarm%20clock", "LF-LAMP": "#/search?q=Loftie%20lamp", "LF-NIGHT": "#/search?q=Loftie%20night%20lights" };
  var PLACEHOLDER = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M21 8l-9-5-9 5 9 5 9-5z"/><path d="M3 8v8l9 5 9-5V8"/><path d="M12 13v8"/></svg>';
  var INFO = '<svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4"><circle cx="8" cy="8" r="6.3"/><path d="M8 7.2v4M8 4.8v.1" stroke-linecap="round"/></svg>';

  function thumb(sku, size) {
    if (sku.image) return el("img", { src: sku.image, alt: "", width: String(size), height: String(size), class: "dm-thumb" });
    var ph = el("span", { class: "dm-thumb dm-thumb-empty", "aria-hidden": "true", title: "No image saved for this product" });
    ph.style.width = ph.style.height = size + "px";
    ph.innerHTML = PLACEHOLDER;
    return ph;
  }
  function reqLink(sku) { return REQ_LINKS[sku.sku] || "#/hts/" + sku.hts; }

  function exposureScreen(wrap) {
    var list = rows();
    var t = totals(list);
    var top = add(wrap, el("div", { class: "dm-top" }));
    var left = add(top, el("div"));
    head(left, "exposure", "Every Loftie product, by HTS code. Click one for details.");
    var stags = add(left, el("p", { class: "dm-tags dm-tags-top" }));
    add(stags, el("span", { class: "sample-tag" }, "Sample scenario: illustrative"));
    add(stags, el("span", { class: "dm-tag-note" }, company().tag + "."));

    // Summary card: an added cost, so red with a warning tag, never green.
    var key = add(top, el("section", { class: "dm-cost", "aria-labelledby": "dm-cost-label" }));
    var tag = add(key, el("p", { class: "dm-cost-tag", id: "dm-cost-label" }));
    add(tag, el("span", { "aria-hidden": "true" }, "⚠"));
    tag.appendChild(document.createTextNode(" Extra duty"));
    var num = add(key, el("p", { class: "dm-cost-number" }));
    add(num, el("span", { class: "dm-cost-arrow", "aria-hidden": "true" }, "▲"));
    num.appendChild(document.createTextNode("+" + money(t.extra)));
    var sub = add(key, el("p", { class: "dm-cost-sub" }));
    sub.appendChild(document.createTextNode("per order, if nothing changes · " + t.hit.length + " of " + list.length + " products affected · "));
    add(sub, el("span", { class: "hl-date" }, "starts " + SCENARIO.effective));

    var tableWrap = add(wrap, el("div", { class: "dm-rows-wrap" }));
    var table = add(tableWrap, el("table", { class: "dm-rows" }));
    add(table, el("caption", { class: "visually-hidden" }, "Loftie products: duty change and extra cost per order"));
    var hr = add(add(table, el("thead")), el("tr"));
    [["Product", ""], ["HTS code", ""], ["Duty change", "num"], ["Extra cost per order", "num"]].forEach(function (h) {
      add(hr, el("th", { scope: "col", class: h[1] || null }, h[0]));
    });
    var tb = add(table, el("tbody"));
    list.slice().sort(function (a, b) { return b.hit - a.hit; }).forEach(function (r) {
      var tr = add(tb, el("tr", { class: r.hit ? "is-hit" : "is-ok" }));
      var th = add(tr, el("th", { scope: "row" }));
      var btn = add(th, el("button", { type: "button", class: "dm-prod-btn", "aria-haspopup": "dialog", "aria-label": r.sku.product + ": show details" }));
      btn.appendChild(thumb(r.sku, 46));
      var pt = add(btn, el("span", { class: "dm-prod-text" }));
      var nm = add(pt, el("span", { class: "dm-prod-line" }));
      add(nm, el("span", { class: "dm-prod-name" }, r.sku.product));
      add(nm, el("span", { class: r.hit ? "dm-status dm-status-hit" : "dm-status dm-status-ok" }, r.hit ? "⚠ Affected" : "✓ No change"));
      add(pt, el("span", { class: "dm-prod-sub" }, r.units.toLocaleString("en-US") + " units per order"));
      btn.addEventListener("click", function () { openPanel(r); });

      var code = add(tr, el("td", { class: "dm-code" }));
      add(code, el("span", {}, r.sku.hts));
      if (r.todo) {
        var info = add(code, el("button", { type: "button", class: "dm-info", "aria-label": "About this code", "data-tip": "Our best reading of the code. To confirm with a customs broker." }));
        info.innerHTML = INFO;
      }
      var dc = add(tr, el("td", { class: "num dm-duty" }));
      if (r.hit) {
        dc.appendChild(document.createTextNode(pct(r.oldRate) + " → "));
        add(dc, el("strong", { class: "dm-up" }, "▲ " + pct(r.newRate)));
      } else {
        dc.appendChild(document.createTextNode(pct(r.oldRate)));
        add(dc, el("span", { class: "dm-same" }, " unchanged"));
      }
      var ex = add(tr, el("td", { class: "num" }));
      if (r.hit) add(ex, el("strong", { class: "dm-up" }, "+" + money(r.extra)));
      else add(ex, el("span", { class: "dm-ok-text" }, "No change"));
    });

    var legend = add(wrap, el("p", { class: "dm-legend" }));
    var li = add(legend, el("span", { class: "dm-legend-icon", "aria-hidden": "true" })); li.innerHTML = INFO;
    legend.appendChild(document.createTextNode(" Our best reading of the code; confirm with your broker.  ·  Duty = general rate + Section 301, from the official HTS.  ·  Extra cost = unit value × units × rate change."));
    var cta = add(wrap, el("p", { class: "dm-actions" }));
    nextLink(cta, "#/demo/decide", "Decide what to do");
    if (company().credit) add(wrap, el("p", { class: "dm-credit" }, company().credit));
  }

  // ---------- Product side panel ----------
  function htsDescription(code) {
    var H = window.MikeHTS;
    var row = H && H.lookup(code.replace(/\D/g, ""));
    if (!row) return null;
    // Narrow levels only: skip the long 4-digit heading and the "Other" steps.
    var path = H.descriptionPath(row);
    var parts = path.slice(path.length > 1 ? 1 : 0).map(function (p) { return p.text.replace(/:$/, ""); })
      .filter(function (t) { return !/^other$/i.test(t); });
    return parts.length ? parts.join(" › ") : path[0].text.replace(/:$/, "") + " › Other";
  }

  function openPanel(r) {
    var opener = document.activeElement;
    var old = document.getElementById("dm-panel");
    if (old) old.remove();
    var dlg = el("dialog", { id: "dm-panel", class: "dm-panel", "aria-labelledby": "dm-panel-title" });
    var inner = add(dlg, el("div", { class: "dm-panel-inner" }));
    var close = add(inner, el("button", { type: "button", class: "dm-panel-close", "aria-label": "Close" }, "✕"));
    close.addEventListener("click", function () { dlg.close(); });

    var pic = add(inner, el("div", { class: "dm-panel-pic" }));
    if (r.sku.image) add(pic, el("img", { src: r.sku.image, alt: r.sku.product }));
    else { var ph = add(pic, el("span", { class: "dm-thumb-empty dm-panel-ph", "aria-hidden": "true" })); ph.innerHTML = PLACEHOLDER; add(pic, el("span", { class: "dm-muted" }, "No image saved for this product")); }

    add(inner, el("p", { class: r.hit ? "dm-status dm-status-hit" : "dm-status dm-status-ok" }, r.hit ? "⚠ Affected" : "✓ No change"));
    add(inner, el("h2", { class: "dm-panel-title", id: "dm-panel-title" }, r.sku.product));
    if (r.sku.desc) add(inner, el("p", { class: "dm-panel-desc" }, r.sku.desc));
    add(inner, el("p", { class: "dm-panel-price" }, "$" + r.sku.price.toFixed(2) + " retail"));
    add(inner, el("p", { class: "dm-panel-src" }, "Description and price: " + (company().descriptionsFrom || "loftie.com") + "."));

    var dl = add(inner, el("dl", { class: "dm-panel-facts" }));
    function fact(k, v) { add(dl, el("dt", {}, k)); var dd = add(dl, el("dd")); if (typeof v === "string") dd.textContent = v; else dd.appendChild(v); return dd; }
    var codeBox = el("span");
    add(codeBox, el("strong", {}, r.sku.hts));
    var desc = htsDescription(r.sku.hts);
    if (desc) add(codeBox, el("span", { class: "dm-panel-hts" }, desc));
    var hd = fact("HTS code", codeBox);
    if (r.sku.htsTodo) add(hd, el("span", { class: "todo", title: r.sku.htsTodo }, "TODO: verify"));
    fact("Made in", r.sku.origin);
    fact("Units per order", r.units.toLocaleString("en-US"));
    fact("Unit value", "$" + r.sku.fob.toFixed(2));

    add(inner, el("h3", { class: "dm-panel-h" }, "Duty breakdown"));
    var bt = add(inner, el("table", { class: "dm-break" }));
    var tbd = add(bt, el("tbody"));
    function brow(label, val, cls) { var tr = add(tbd, el("tr", { class: cls || null })); add(tr, el("th", { scope: "row" }, label)); add(tr, el("td", {}, val)); }
    brow("Regular rate (HTS general)", pct(r.general));
    brow("Section 301 (China)" + (r.s301Name ? ", " + r.s301Name : ""), r.s301 ? "+" + pct(r.s301) : "None");
    brow("Sample change from " + SCENARIO.effective, r.change ? "+" + pct(r.change) : "None", r.change ? "is-up" : null);
    brow("Total", pct(r.newRate), "is-total");
    var cost = add(inner, el("p", { class: "dm-panel-cost" }));
    if (r.hit) {
      cost.appendChild(document.createTextNode("Extra cost per order "));
      add(cost, el("strong", { class: "dm-up" }, "▲ +" + money(r.extra)));
    } else add(cost, el("span", { class: "dm-ok-text" }, "No extra cost from this change"));
    var a = (company().dutyAssumptions || {})[r.sku.hts];
    if (a) add(inner, el("p", { class: "dm-panel-src" }, a.note));
    add(inner, el("p", { class: "dm-panel-src" }, "Rates from the official HTS. Units, unit value and costs: " + company().tag + ". The change is a sample scenario."));

    var go = add(inner, el("a", { href: reqLink(r.sku), class: "dm-btn dm-panel-go" }, "View full requirements "));
    add(go, el("span", { "aria-hidden": "true" }, "⟶"));
    go.addEventListener("click", function () { dlg.close(); });

    dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); }); // click outside
    dlg.addEventListener("close", function () { dlg.remove(); if (opener && opener.focus) opener.focus(); });
    document.body.appendChild(dlg);
    dlg.showModal();
    close.focus();
  }

  // ---------- ③ Decide with confidence ----------
  function decideScreen(wrap) {
    var list = rows();
    var t = totals(list);
    head(wrap, "decide", "Three ways to respond, with cost and timing.");

    // Absorb: margin on the hit products before and after (illustrative unit costs).
    function margin(rate) {
      var rev = 0, cost = 0;
      t.hit.forEach(function (r) {
        rev += r.sku.price * r.units;
        cost += (r.sku.fob * (1 + rate(r)) + r.sku.freight) * r.units;
      });
      return (rev - cost) / rev;
    }
    var mOld = margin(function (r) { return r.oldRate; });
    var mNew = margin(function (r) { return r.newRate; });
    var raises = t.hit.map(function (r) {
      var up = Math.ceil(r.sku.fob * (r.newRate - r.oldRate));
      return r.sku.product.replace(/^Loftie /, "").replace(/ \(.*\)$/, "") + " +$" + up;
    });

    var options = [
      { title: "Absorb the cost", cost: money(t.extra) + " per order", costNote: "Margin " + Math.round(mOld * 100) + "% → " + Math.round(mNew * 100) + "%",
        timing: "Now", timingNote: "Nothing to change", risk: "Lower profit on every order." },
      { title: "Raise the price", cost: "$0 per order", costNote: raises.join(", ") + " a unit",
        timing: "1–2 weeks", timingNote: "Update store prices", risk: "Some shoppers may buy less." },
      { title: "Switch supplier", cost: "$10k–$15k once", costNote: "Then saves " + money(t.extra) + " an order",
        timing: "3–6 months", timingNote: "Make it in Vietnam", risk: "Must truly be made there, not just shipped from there." }
    ];
    var grid = add(wrap, el("div", { class: "dm-options" }));
    options.forEach(function (o, i) {
      var c = add(grid, el("article", { class: "dm-option", "aria-labelledby": "dm-opt-" + i }));
      add(c, el("h2", { class: "dm-opt-title", id: "dm-opt-" + i }, o.title));
      var dl = add(c, el("dl", { class: "dm-opt-facts" }));
      add(dl, el("dt", {}, "Estimated cost"));
      var dd1 = add(dl, el("dd"));
      add(dd1, el("strong", {}, o.cost));
      add(dd1, el("span", {}, o.costNote));
      add(dl, el("dt", {}, "Timing"));
      var dd2 = add(dl, el("dd"));
      add(dd2, el("strong", {}, o.timing));
      add(dd2, el("span", {}, o.timingNote));
      add(c, el("p", { class: "dm-opt-risk" }, o.risk));
    });

    var acts = add(wrap, el("div", { class: "dm-decide-actions" }));
    var connect = add(acts, el("button", { type: "button", class: "dm-btn dm-btn-mint", id: "dm-connect" }, "Connect me with suppliers or buyers"));
    var broker = add(acts, el("button", { type: "button", class: "dm-btn dm-btn-outline", id: "dm-broker" }, "Send this summary to my broker"));
    var note = add(wrap, el("div", { class: "dm-note", role: "status" }));

    connect.addEventListener("click", function () {
      note.textContent = "";
      add(note, el("p", { class: "dm-note-title" }, "We'll find the right partners and make the intro."));
      add(note, el("p", {}, "Suppliers outside China for the Lamp and Night Lights, or buyers in other markets. You close the deal."));
      var p = add(note, el("p", {}));
      nextLink(p, "#/demo/signup", "Book a demo to get introductions");
      note.scrollIntoView({ behavior: "smooth", block: "nearest" });
    });
    broker.addEventListener("click", function () {
      note.textContent = "";
      add(note, el("p", { class: "dm-note-title" }, "Summary ready for your customs broker"));
      var pre = add(note, el("ul", { class: "dm-summary" }));
      add(pre, el("li", {}, "Change: " + SCENARIO.what + " Starts " + SCENARIO.effective + "."));
      t.hit.forEach(function (r) {
        add(pre, el("li", {}, r.sku.product + " (HTS " + r.sku.hts + "): " + pct(r.oldRate) + " → " + pct(r.newRate) + ", about +" + money(r.extra) + " per order."));
      });
      add(pre, el("li", {}, "Please confirm the codes and rates, and whether any exclusion applies."));
      add(note, el("p", { class: "dm-muted" }, "Mike works alongside your customs broker, not instead of them. Demo: no email is sent."));
      note.scrollIntoView({ behavior: "smooth", block: "nearest" });
    });

    var nx = add(acts, el("a", { href: "#/demo/signup", class: "arrow-link dm-next-quiet" }, "Next: book a demo "));
    add(nx, el("span", { "aria-hidden": "true" }, "⟶"));
    tags(wrap, true);
  }

  // ---------- ④ Sign up ----------
  function readSignups() { try { return JSON.parse(localStorage.getItem(SIGNUPS_KEY)) || []; } catch (e) { return []; } }
  function saveSignup(entry) {
    var all = readSignups();
    entry.at = new Date().toISOString();
    all.push(entry);
    try { localStorage.setItem(SIGNUPS_KEY, JSON.stringify(all)); } catch (e) { /* storage blocked */ }
    return all.length;
  }
  function validEmail(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v); }

  function field(form, id, label, opts) {
    var w = add(form, el("div", { class: "dm-field" + (opts.half ? " dm-half" : "") }));
    var l = add(w, el("label", { for: id }, label));
    if (opts.optional) add(l, el("span", { class: "dm-optional" }, " (optional)"));
    var input;
    if (opts.options) {
      input = add(w, el("select", { id: id, name: id }));
      opts.options.forEach(function (o) { add(input, el("option", { value: o }, o)); });
    } else {
      input = add(w, el("input", { id: id, name: id, type: opts.type || "text", autocomplete: opts.autocomplete || "off", placeholder: opts.placeholder || null, required: opts.optional ? null : true }));
    }
    add(w, el("p", { class: "dm-error", id: id + "-err", role: "alert" }));
    input.setAttribute("aria-describedby", id + "-err");
    return input;
  }

  // A form that checks its fields, saves the entry in this browser and says thank you.
  function makeForm(parent, cfg) {
    var form = add(parent, el("form", { novalidate: true, id: cfg.id, class: "dm-form" + (cfg.grid ? " dm-form-grid" : "") }));
    var inputs = cfg.fields.map(function (f) { return field(form, cfg.id + "-" + f.name, f.label, f); });
    var row = add(form, el("div", { class: "dm-form-submit" }));
    add(row, el("button", { type: "submit", class: cfg.mint ? "dm-btn dm-btn-mint" : "dm-btn" }, cfg.button));
    if (cfg.small) add(row, el("p", { class: "dm-form-small" }, cfg.small));
    var done = add(parent, el("p", { class: "dm-done", role: "status" }));
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var ok = true, entry = { type: cfg.type };
      cfg.fields.forEach(function (f, i) {
        var v = inputs[i].value.trim();
        var err = document.getElementById(inputs[i].id + "-err");
        var msg = "";
        if (!f.optional && !f.options && !v) msg = "Please fill this in.";
        else if (f.type === "email" && v && !validEmail(v)) msg = "Please enter an email like name@company.com.";
        err.textContent = msg;
        inputs[i].setAttribute("aria-invalid", msg ? "true" : "false");
        if (msg && ok) { inputs[i].focus(); ok = false; }
        entry[f.name] = v;
      });
      if (!ok) return;
      saveSignup(entry);
      form.reset();
      done.textContent = typeof cfg.thanks === "function" ? cfg.thanks(entry) : cfg.thanks;
    });
  }

  function signupScreen(wrap) {
    add(wrap, el("h1", { class: "dm-title", id: "dm-heading", tabindex: "-1" }, "Book a demo"));
    add(wrap, el("p", { class: "dm-lead" }, "20 minutes on your own products. Free during our pilot."));

    var grid = add(wrap, el("div", { class: "dm-book" }));

    var card = add(grid, el("section", { class: "dm-form-card", "aria-label": "Book a demo" }));
    makeForm(card, {
      id: "dm-demo", type: "demo", grid: true, button: "Book my demo",
      small: "No payment. We reply within 1 business day.",
      thanks: function (e) { return "Thanks" + (e.name ? ", " + e.name.split(" ")[0] : "") + ". We'll email you within 1 business day to pick a time."; },
      fields: [
        { name: "name", label: "Your name", autocomplete: "name", half: true },
        { name: "email", label: "Work email", type: "email", autocomplete: "email", placeholder: "name@company.com", half: true },
        { name: "company", label: "Company", autocomplete: "organization", half: true },
        { name: "products", label: "How many products do you import?", options: ["1–10", "11–50", "51–200", "More than 200"], half: true },
        { name: "imports", label: "What do you import?", optional: true, placeholder: "e.g. alarm clocks", half: true },
        { name: "when", label: "When works for you?", options: ["This week", "Next week", "In 2–4 weeks"], half: true }
      ]
    });

    var side = add(grid, el("aside", { class: "dm-book-side", "aria-label": "What you'll see in the demo" }));
    add(side, el("h2", { class: "dm-side-title" }, "In your demo"));
    var ul = add(side, el("ol", { class: "dm-side-steps" }));
    [["Add your products", "We set up alerts for them"],
     ["See your exposure", "By HTS code, in dollars"],
     ["Compare your options", "With cost and timing"],
     ["Keep a sample report", "Free, on one product"],
     ["Loop in your broker", "Mike works alongside them"]].forEach(function (t, i) {
      var li = add(ul, el("li"));
      add(li, el("span", { class: "dm-side-num", "aria-hidden": "true" }, String(i + 1)));
      var tx = add(li, el("span"));
      add(tx, el("strong", {}, t[0]));
      add(tx, el("span", {}, t[1]));
    });

    // Not ready for a demo: the two lighter options from before.
    var more = add(wrap, el("div", { class: "dm-lighter" }));
    add(more, el("h2", { class: "dm-lighter-title" }, "Not ready for a demo?"));
    var opts = add(more, el("div", { class: "dm-lighter-grid" }));
    function lighter(cfg) {
      var d = add(opts, el("details", { class: "dm-lighter-item" }));
      var sm = add(d, el("summary"));
      add(sm, el("span", { class: "dm-lighter-name" }, cfg.title));
      add(sm, el("span", { class: "dm-lighter-sub" }, cfg.sub));
      makeForm(d, cfg);
    }
    lighter({ id: "dm-alerts", type: "alerts", title: "Sign up for alerts", button: "Sign up for alerts",
      sub: "An email when a rule or tariff changes for your products.",
      thanks: "You're on the list. We'll email you when a change touches your products.",
      fields: [{ name: "email", label: "Work email", type: "email", autocomplete: "email", placeholder: "name@company.com" },
               { name: "company", label: "Company", optional: true, autocomplete: "organization" }] });
    lighter({ id: "dm-report", type: "sample-report", title: "Get a free sample report", button: "Get my free report",
      sub: "On one product: its rules, duty and exposure.",
      thanks: "Thanks. We'll send your sample report within 2 business days.",
      fields: [{ name: "product", label: "Product name", placeholder: "e.g. Sunrise alarm clock" },
               { name: "hts", label: "HTS code, if you know it", optional: true, placeholder: "e.g. 9105.11.40" },
               { name: "email", label: "Work email", type: "email", autocomplete: "email", placeholder: "name@company.com" }] });

    var foot = add(wrap, el("p", { class: "dm-foot dm-foot-links" }));
    add(foot, el("a", { href: "#/demo/alert", class: "arrow-link" }, "↺ Start the demo again"));
    foot.appendChild(document.createTextNode("  ·  "));
    add(foot, el("a", { href: "#/demo/signups", class: "dm-quiet" }, "Sign-ups saved on this device"));
  }

  // ---------- Saved sign-ups (for counting) ----------
  function signupsScreen(wrap) {
    var all = readSignups();
    add(wrap, el("p", { class: "dm-eyebrow" }, "For the team"));
    add(wrap, el("h1", { class: "dm-title", id: "dm-heading", tabindex: "-1" }, "Sign-ups"));
    var demos = all.filter(function (s) { return s.type === "demo"; }).length;
    var alerts = all.filter(function (s) { return s.type === "alerts"; }).length;
    var reports = all.filter(function (s) { return s.type === "sample-report"; }).length;
    var stats = add(wrap, el("div", { class: "dm-stats" }));
    [["Demo requests", demos], ["Alert sign-ups", alerts], ["Sample report requests", reports], ["Total", all.length]].forEach(function (s) {
      var d = add(stats, el("div", { class: "dm-stat" }));
      add(d, el("p", { class: "dm-stat-n" }, String(s[1])));
      add(d, el("p", { class: "dm-stat-l" }, s[0]));
    });
    add(wrap, el("p", { class: "dm-foot" }, "Saved in this browser only, on this device. Download them before clearing your browser data."));
    if (all.length) {
      var scroll = add(wrap, el("div", { class: "dm-table-wrap" }));
      var table = add(scroll, el("table", { class: "dm-table dm-table-small" }));
      var hr = add(add(table, el("thead")), el("tr"));
      ["When", "Type", "Name", "Email", "Company", "Products", "Imports / product", "HTS code", "Demo timing"].forEach(function (h) { add(hr, el("th", { scope: "col" }, h)); });
      var tb = add(table, el("tbody"));
      all.slice().reverse().forEach(function (s) {
        var tr = add(tb, el("tr"));
        [new Date(s.at).toLocaleString("en-US"), TYPE_LABEL[s.type] || s.type, s.name, s.email, s.company, s.products, s.imports || s.product, s.hts, s.when].forEach(function (v) { add(tr, el("td", {}, v || "")); });
      });
    }
    var acts = add(wrap, el("p", { class: "dm-actions" }));
    var dl = add(acts, el("button", { type: "button", class: "dm-btn", disabled: all.length ? null : true }, "Download as a spreadsheet (CSV)"));
    dl.addEventListener("click", function () {
      var cols = ["at", "type", "name", "email", "company", "products", "imports", "product", "hts", "when"];
      var csv = [cols.join(",")].concat(all.map(function (s) {
        return cols.map(function (c) { return '"' + String(s[c] || "").replace(/"/g, '""') + '"'; }).join(",");
      })).join("\n");
      var a = el("a", { href: URL.createObjectURL(new Blob([csv], { type: "text/csv" })), download: "mike-signups.csv" });
      document.body.appendChild(a); a.click(); a.remove();
    });
    var clear = add(acts, el("button", { type: "button", class: "link-button", disabled: all.length ? null : true }, "Clear all"));
    clear.addEventListener("click", function () {
      if (!confirm("Delete all " + all.length + " sign-ups saved on this device? Download them first if you need them.")) return;
      localStorage.removeItem(SIGNUPS_KEY);
      render(document.getElementById("demo-view"), "signups");
    });
    var back = add(wrap, el("p", {}));
    add(back, el("a", { href: "#/demo/signup", class: "arrow-link" }, "← Back to the sign-up screen"));
  }

  var SCREENS = { alert: alertScreen, exposure: exposureScreen, decide: decideScreen, signup: signupScreen, signups: signupsScreen };

  function render(view, slug) {
    if (!SCREENS[slug]) slug = "alert";
    view.textContent = "";
    var wrap = add(view, el("div", { class: "demo dm-" + slug }));
    if (slug !== "signups") nav(wrap, slug);
    SCREENS[slug](wrap);
    var h = document.getElementById("dm-heading");
    if (h) h.focus({ preventScroll: true });
    var s = STEPS.filter(function (x) { return x.slug === slug; })[0];
    document.title = (s ? s.title : "Sign-ups") + " · Mike";
  }

  // Leaving the page (Back, a link) closes the product panel.
  window.addEventListener("hashchange", function () { var d = document.getElementById("dm-panel"); if (d && d.open) d.close(); });

  window.MikeDemoFlow = { render: render, count: function () { return readSignups().length; } };
})();
