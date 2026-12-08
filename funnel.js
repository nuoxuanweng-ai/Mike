// Results page as a step-by-step funnel: what applies to a product, in the order you'll need it.
// Layout, short titles and step order come from content/funnel.json; the full wording and
// official sources come from content/entries.json. Answers and statuses are saved in this browser.
(function () {
  var ANSWERS_KEY = "landit.funnel.v1";
  var TRACK_KEY = "landit.tracker.v1";
  var MOBILE = "(max-width: 760px)";

  var STATUSES = [
    { id: "not-started", label: "Not started" },
    { id: "requested", label: "Requested" },
    { id: "obtained", label: "Obtained" },
    { id: "na", label: "Not applicable" }
  ];
  var ORIGINS = ["China", "Vietnam", "India", "Mexico", "Taiwan", "Thailand", "Other"];

  // Thin line icons, 16x16.
  var P = 'fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"';
  var ICONS = {
    shield: '<path ' + P + ' d="M8 1.8l5 1.8v4.1c0 3.1-2.1 5.4-5 6.5-2.9-1.1-5-3.4-5-6.5V3.6z"/>',
    book: '<path ' + P + ' d="M2.5 3.2C4.3 2.6 6.3 2.8 8 4v9.5c-1.7-1.2-3.7-1.4-5.5-.8zM13.5 3.2C11.7 2.6 9.7 2.8 8 4v9.5c1.7-1.2 3.7-1.4 5.5-.8z"/>',
    scale: '<path ' + P + ' d="M8 2v12M5 14h6M3 4.5h10M3 4.5L1.5 8.5a1.6 1.6 0 003 0zM13 4.5l-1.5 4a1.6 1.6 0 003 0z"/>',
    signal: '<path ' + P + ' d="M8 9.5v4.5M6.6 8.1a2 2 0 102.8 0M4.5 6a5 5 0 017 0M2.6 4.1a7.6 7.6 0 0110.8 0"/>',
    bolt: '<path ' + P + ' d="M9 1.5L3.5 9H8l-1 5.5L12.5 7H8z"/>',
    truck: '<path ' + P + ' d="M1.5 4h8v7h-8zM9.5 6.5h3l2 2.5V11h-5M4 13.2a1.2 1.2 0 100-2.4 1.2 1.2 0 000 2.4zM11.5 13.2a1.2 1.2 0 100-2.4 1.2 1.2 0 000 2.4z"/>',
    check: '<path ' + P + ' d="M8 1.8l5 1.8v4.1c0 3.1-2.1 5.4-5 6.5-2.9-1.1-5-3.4-5-6.5V3.6zM5.6 8l1.7 1.7L10.6 6.4"/>',
    wifi: '<path ' + P + ' d="M1.8 6a8.8 8.8 0 0112.4 0M4 8.3a5.6 5.6 0 018 0M6.2 10.5a2.5 2.5 0 013.6 0"/><circle cx="8" cy="12.8" r=".8" fill="currentColor"/>',
    battery: '<path ' + P + ' d="M2 5h10.5v6H2zM14 7v2M4 7.2v1.6M6 7.2v1.6"/>',
    plug: '<path ' + P + ' d="M5.5 1.5v3M10.5 1.5v3M3.8 4.5h8.4v2.5a4.2 4.2 0 01-8.4 0zM8 11.2v3.3"/>',
    child: '<circle ' + P + ' cx="8" cy="4" r="2"/><path ' + P + ' d="M4 8l4-1.5L12 8M8 6.5v3.5M8 10l-2.2 4M8 10l2.2 4"/>',
    globe: '<circle ' + P + ' cx="8" cy="8" r="6.2"/><path ' + P + ' d="M1.8 8h12.4M8 1.8c1.8 1.8 2.6 3.9 2.6 6.2S9.8 12.4 8 14.2C6.2 12.4 5.4 10.3 5.4 8S6.2 3.6 8 1.8z"/>',
    flag: '<path ' + P + ' d="M3.5 14.5V2M3.5 2.5h8l-1.8 3 1.8 3h-8"/>',
    tick: '<path ' + P + ' d="M3.5 8.5l3 3 6-7"/>',
    doc: '<path ' + P + ' d="M4 1.8h5.2L12 4.6v9.6H4zM9 1.8v3h3M6 8h4M6 10.5h4"/>',
    bell: '<path ' + P + ' d="M4 11V7a4 4 0 018 0v4l1.3 1.5H2.7zM6.6 14a1.5 1.5 0 002.8 0"/>',
    chevron: '<path ' + P + ' d="M4 6l4 4 4-4"/>'
  };

  var H; // helpers from landing.js: { el, sourceLink, niceDate }

  function icon(name, size) {
    var span = H.el("span", { class: "fn-icon", "aria-hidden": "true" });
    span.innerHTML = '<svg width="' + (size || 16) + '" height="' + (size || 16) + '" viewBox="0 0 16 16">' + (ICONS[name] || "") + "</svg>";
    return span;
  }

  function readStore(key) {
    try { return JSON.parse(localStorage.getItem(key)) || {}; } catch (e) { return {}; }
  }
  function writeStore(key, all) {
    try { localStorage.setItem(key, JSON.stringify(all)); } catch (e) { /* storage full or blocked */ }
  }

  // ---------- which items apply ----------

  // Turns entries + funnel.json into one list of items, with duplicates (same type and source) merged.
  function buildItems(cfg, entries, categoryIds, answers) {
    var raw = [];
    entries.forEach(function (e) {
      if (categoryIds.indexOf(e.category) === -1) return;
      [["R", "requirements"], ["D", "documents"]].forEach(function (pair) {
        (e[pair[1]] || []).forEach(function (r) {
          var key = e.id + "|" + pair[0] + "|" + r.source;
          var m = cfg.items[key];
          if (!m) {
            // Not laid out yet: still shown, in step 1, with its full wording, so no source is dropped.
            m = { step: 1, title: r.text.split(/[.:(]/)[0].slice(0, 48), line: "", agency: null };
          }
          raw.push({ key: key, type: pair[0], map: m, text: r.text, todo: r.todo, source: r.source, entry: e });
        });
      });
    });
    cfg.extra.forEach(function (x) {
      if (x.category && categoryIds.indexOf(x.category) === -1) return;
      raw.push({ key: x.key, type: "R", map: x, text: x.more || "", source: x.source, extra: true });
    });

    // Folded documents become part of another item's "More".
    var folds = {};
    raw.forEach(function (r) {
      if (r.map.fold) (folds[r.map.fold] = folds[r.map.fold] || []).push(r);
    });

    var byId = {};
    var list = [];
    raw.forEach(function (r) {
      if (r.map.fold) return;
      var id = r.source ? r.type + "|" + r.source : r.key;
      if (r.map.doc) id = "D|" + r.source; // a requirement that is really a document
      var item = byId[id];
      var specific = (r.map.when || []).length && (r.map.when || []).every(function (w) { return answerFor(answers, w) === "yes"; });
      if (item) {
        // Same rule listed in two categories: keep one, preferring the version that matches the answers.
        if (specific && !item.specific) { item.map = r.map; item.text = r.text; item.specific = true; }
        if (!(r.map.when || []).length) item.alwaysWhen = true;
        item.more.push.apply(item.more, folds[r.key] || []);
        return;
      }
      item = byId[id] = {
        id: id, map: r.map, text: r.text, todo: r.todo, source: r.source, extra: r.extra, entry: r.entry,
        more: (folds[r.key] || []).slice(), specific: specific, alwaysWhen: !(r.map.when || []).length,
        isDoc: r.type === "D" || !!r.map.doc
      };
      list.push(item);
    });
    list.forEach(function (it) { it.applies = it.alwaysWhen || appliesTo(it.map.when, answers); });
    return list;
  }

  function answerFor(answers, w) {
    if (w === "china") return (answers.origin || "China") === "China" ? "yes" : "no";
    return answers[w];
  }
  // Unanswered counts as "may apply": only a clear "no" hides an item.
  function appliesTo(when, answers) {
    return (when || []).every(function (w) { return answerFor(answers, w) !== "no"; });
  }

  // ---------- rendering ----------

  function render(container, opts) {
    H = opts.helpers;
    var cfg = opts.funnel;
    var productKey = (opts.productKey || "all").toLowerCase().trim();
    var allAnswers = readStore(ANSWERS_KEY);
    var answers = allAnswers[productKey] || {};
    var allTrack = readStore(TRACK_KEY);
    var track = allTrack[productKey] || {};
    var state = { agency: null, showHidden: false, open: {} };
    var mq = window.matchMedia ? window.matchMedia(MOBILE) : { matches: false };

    var root = H.el("section", { class: "funnel", "aria-labelledby": "funnel-heading" });
    container.appendChild(root);

    function save() {
      allAnswers[productKey] = answers; writeStore(ANSWERS_KEY, allAnswers);
      allTrack[productKey] = track; writeStore(TRACK_KEY, allTrack);
    }

    function categories() {
      var ids = opts.categoryIds.slice();
      // Said it's for children: add the children's rules even if the search didn't match them.
      if (answers.kids === "yes" && ids.indexOf("childrens-products") === -1) ids.push("childrens-products");
      return ids;
    }

    function statusOf(item) { return (track[item.id] && track[item.id].status) || "not-started"; }
    function isDone(item) { var s = statusOf(item); return s === "obtained" || s === "na"; }

    function draw() {
      var focusId = document.activeElement && document.activeElement.id;
      root.textContent = "";
      var items = buildItems(cfg, opts.entries, categories(), answers);
      var tracked = items.filter(function (it) { return it.applies && !it.map.link; });
      var hidden = items.filter(function (it) { return !it.applies; });

      root.appendChild(H.el("h2", { class: "fn-heading", id: "funnel-heading" }, "Here's what applies to your product, in the order you'll need it."));

      // Progress summary
      var done = tracked.filter(function (it) { return statusOf(it) === "obtained"; }).length;
      var settled = tracked.filter(isDone).length;
      var prog = H.el("div", { class: "fn-progress" });
      var ptext = H.el("p", { class: "fn-progress-text" });
      ptext.appendChild(H.el("strong", {}, done + " of " + tracked.length));
      ptext.appendChild(document.createTextNode(" items obtained"));
      var na = tracked.filter(function (it) { return statusOf(it) === "na"; }).length;
      if (na) ptext.appendChild(document.createTextNode(" · " + na + " not applicable"));
      prog.appendChild(ptext);
      var bar = H.el("div", { class: "fn-bar", role: "progressbar", "aria-label": "Items settled", "aria-valuemin": "0", "aria-valuemax": String(tracked.length), "aria-valuenow": String(settled) });
      var fill = H.el("span", { class: "fn-bar-fill" });
      fill.style.width = (tracked.length ? Math.round(settled / tracked.length * 100) : 0) + "%";
      bar.appendChild(fill);
      prog.appendChild(bar);
      prog.appendChild(H.el("p", { class: "fn-saved" }, "Your progress is saved on this device. Accounts coming soon."));
      root.appendChild(prog);

      // Stepper
      var stepper = H.el("ol", { class: "fn-stepper", "aria-label": "Steps" });
      cfg.steps.forEach(function (s) {
        var inStep = tracked.filter(function (it) { return it.map.step === s.id && matchesAgency(it); });
        var complete = inStep.length > 0 && inStep.every(isDone);
        var li = H.el("li", { class: "fn-stepper-item" + (complete ? " is-complete" : "") });
        var b = H.el("button", { type: "button", class: "fn-stepper-btn", id: "fn-jump-" + s.id });
        var num = H.el("span", { class: "fn-num" });
        if (complete) num.appendChild(icon("tick", 14)); else num.textContent = s.id;
        b.appendChild(num);
        var txt = H.el("span", { class: "fn-stepper-text" });
        txt.appendChild(H.el("span", { class: "fn-stepper-title" }, s.title));
        txt.appendChild(H.el("span", { class: "fn-stepper-count" }, complete ? "All done" : countText(inStep.length)));
        b.appendChild(txt);
        b.addEventListener("click", function () { jumpTo(s.id); });
        li.appendChild(b);
        stepper.appendChild(li);
      });
      root.appendChild(stepper);

      root.appendChild(renderQuestions(hidden.length));

      if (state.agency) root.appendChild(renderAgencyFilter());

      cfg.steps.forEach(function (s) {
        var list = items.filter(function (it) { return it.map.step === s.id && (it.applies || state.showHidden) && matchesAgency(it); });
        root.appendChild(renderStep(s, list));
      });

      if (focusId && document.getElementById(focusId)) document.getElementById(focusId).focus({ preventScroll: true });
    }

    function countText(n) { return n === 1 ? "1 item" : n + " items"; }
    function matchesAgency(it) { return !state.agency || it.map.agency === state.agency; }

    function jumpTo(stepId) {
      var d = document.getElementById("fn-step-" + stepId);
      if (!d) return;
      if (!d.open) { d.open = true; onToggle(d); }
      d.scrollIntoView({ behavior: "smooth", block: "start" });
      var s = d.querySelector("summary");
      if (s) s.focus({ preventScroll: true });
    }

    // ---- Step 0: tell us about your product ----
    function renderQuestions(hiddenCount) {
      var card = H.el("div", { class: "fn-card fn-about" });
      var head = H.el("div", { class: "fn-card-head" });
      head.appendChild(H.el("span", { class: "fn-num fn-num-soft" }, "0"));
      var ht = H.el("div");
      ht.appendChild(H.el("h3", { class: "fn-step-title" }, "Tell us about your product"));
      ht.appendChild(H.el("p", { class: "fn-why" }, "Your answers hide rules that don't apply. Skip any you're unsure of."));
      head.appendChild(ht);
      card.appendChild(head);

      var qs = H.el("div", { class: "fn-questions" });
      cfg.questions.forEach(function (q) {
        var row = H.el("div", { class: "fn-q", role: "group", "aria-labelledby": "fn-q-" + q.id });
        var label = H.el("p", { class: "fn-q-text", id: "fn-q-" + q.id });
        label.appendChild(icon(q.icon, 16));
        label.appendChild(H.el("span", {}, q.text));
        row.appendChild(label);
        var seg = H.el("div", { class: "fn-seg" });
        ["yes", "no"].forEach(function (v) {
          var b = H.el("button", { type: "button", class: "fn-seg-btn", id: "fn-a-" + q.id + "-" + v, "aria-pressed": answers[q.id] === v ? "true" : "false" }, v === "yes" ? "Yes" : "No");
          b.addEventListener("click", function () {
            if (answers[q.id] === v) delete answers[q.id]; else answers[q.id] = v; // click again to clear
            save(); draw();
          });
          seg.appendChild(b);
        });
        row.appendChild(seg);
        qs.appendChild(row);
      });

      var orow = H.el("div", { class: "fn-q" });
      var olabel = H.el("label", { class: "fn-q-text", for: "fn-origin" });
      olabel.appendChild(icon("globe", 16));
      olabel.appendChild(H.el("span", {}, "Where is it made?"));
      orow.appendChild(olabel);
      var sel = H.el("select", { id: "fn-origin", class: "fn-select" });
      ORIGINS.forEach(function (o) {
        var opt = H.el("option", { value: o }, o);
        if ((answers.origin || "China") === o) opt.selected = true;
        sel.appendChild(opt);
      });
      sel.addEventListener("change", function () { answers.origin = sel.value; save(); draw(); });
      orow.appendChild(sel);
      qs.appendChild(orow);
      card.appendChild(qs);

      var foot = H.el("div", { class: "fn-about-foot" });
      if (hiddenCount) {
        var t = H.el("button", { type: "button", class: "fn-linkbtn", id: "fn-toggle-hidden", "aria-pressed": state.showHidden ? "true" : "false" },
          state.showHidden
            ? (hiddenCount === 1 ? "Hide the item that doesn't apply" : "Hide the " + hiddenCount + " items that don't apply")
            : (hiddenCount === 1 ? "Show 1 hidden item that doesn't apply" : "Show " + hiddenCount + " hidden items that don't apply"));
        t.addEventListener("click", function () { state.showHidden = !state.showHidden; draw(); });
        foot.appendChild(t);
      } else {
        foot.appendChild(H.el("p", { class: "fn-muted" }, Object.keys(answers).length ? "Nothing hidden by your answers." : "Showing everything until you answer."));
      }
      card.appendChild(foot);
      return card;
    }

    function renderAgencyFilter() {
      var a = cfg.agencies[state.agency];
      var bar = H.el("div", { class: "fn-filter", role: "status" });
      bar.appendChild(H.el("span", {}, "Showing " + a.label + " items only. "));
      bar.appendChild(H.el("span", { class: "fn-muted" }, a.label + ": " + a.explain + " "));
      var clear = H.el("button", { type: "button", class: "fn-linkbtn", id: "fn-clear-agency" }, "Show all agencies");
      clear.addEventListener("click", function () { state.agency = null; draw(); });
      bar.appendChild(clear);
      return bar;
    }

    // ---- Steps 1 to 5 ----
    function renderStep(s, list) {
      var countable = list.filter(function (it) { return it.applies && !it.map.link; });
      var complete = countable.length > 0 && countable.every(isDone);
      var isOpen = state.open[s.id] != null ? state.open[s.id] : (mq.matches ? s.id === firstOpenStep() : true);
      var d = H.el("details", { class: "fn-card fn-step" + (complete ? " is-complete" : ""), id: "fn-step-" + s.id });
      if (isOpen) d.open = true;
      var sum = H.el("summary", { class: "fn-card-head", id: "fn-sum-" + s.id });
      var num = H.el("span", { class: "fn-num" });
      if (complete) num.appendChild(icon("tick", 14)); else num.textContent = s.id;
      sum.appendChild(num);
      var ht = H.el("div", { class: "fn-head-text" });
      ht.appendChild(H.el("h3", { class: "fn-step-title" }, s.title));
      ht.appendChild(H.el("p", { class: "fn-why" }, s.why));
      sum.appendChild(ht);
      sum.appendChild(H.el("span", { class: "fn-count" }, complete ? "All done" : countText(countable.length)));
      sum.appendChild(icon("chevron", 16));
      d.appendChild(sum);
      d.addEventListener("toggle", function () { onToggle(d); });

      var ul = H.el("ul", { class: "fn-items" });
      if (!list.length) ul.appendChild(H.el("li", { class: "fn-empty" }, state.agency ? "No " + cfg.agencies[state.agency].label + " items in this step." : "Nothing in this step for your product."));
      list.forEach(function (it) { ul.appendChild(renderItem(it)); });
      d.appendChild(ul);
      return d;
    }

    function firstOpenStep() {
      var items = buildItems(cfg, opts.entries, categories(), answers).filter(function (it) { return it.applies && !it.map.link; });
      for (var i = 0; i < cfg.steps.length; i++) {
        var inStep = items.filter(function (it) { return it.map.step === cfg.steps[i].id; });
        if (inStep.length && !inStep.every(isDone)) return cfg.steps[i].id;
      }
      return 1;
    }

    // On a phone, one step open at a time.
    function onToggle(d) {
      var id = Number(d.id.replace("fn-step-", ""));
      state.open[id] = d.open;
      if (d.open && mq.matches) {
        root.querySelectorAll("details.fn-step").forEach(function (o) {
          if (o !== d && o.open) { o.open = false; state.open[Number(o.id.replace("fn-step-", ""))] = false; }
        });
      }
    }

    function agencyChip(code) {
      var a = cfg.agencies[code];
      if (!a) return null;
      var b = H.el("button", {
        type: "button", class: "fn-agency", "data-agency": code, style: "--ag: var(" + a.color + ");",
        "aria-pressed": state.agency === code ? "true" : "false",
        "aria-label": a.label + ": " + a.explain + " Show only " + a.label + " items.",
        "data-explain": a.explain
      });
      b.appendChild(icon(a.icon, 13));
      b.appendChild(H.el("span", {}, a.label));
      b.addEventListener("click", function () {
        state.agency = state.agency === code ? null : code; // click again to clear
        draw();
        var f = document.getElementById("fn-clear-agency") || document.getElementById("funnel-heading");
        if (f && state.agency) f.focus({ preventScroll: true });
      });
      return b;
    }

    function renderItem(it) {
      var m = it.map;
      var status = statusOf(it);
      var review = !!(track[it.id] && track[it.id].review);
      var li = H.el("li", { class: "fn-item" + (it.applies ? "" : " is-hidden-item") + (m.link ? " is-link" : ""), "data-status": status });

      var main = H.el("div", { class: "fn-item-main" });
      var title = H.el("p", { class: "fn-item-title" });
      if (it.isDoc) title.appendChild(icon("doc", 14));
      if (m.link) title.appendChild(icon("bell", 14));
      title.appendChild(H.el("strong", {}, m.title));
      main.appendChild(title);
      if (m.line) main.appendChild(H.el("p", { class: "fn-item-line" }, m.line));
      if (!it.applies) main.appendChild(H.el("p", { class: "fn-item-why" }, "Hidden by your answers. Shown for reference."));

      var meta = H.el("div", { class: "fn-item-meta" });
      var chip = agencyChip(m.agency);
      if (chip) meta.appendChild(chip);
      if (m.date) meta.appendChild(H.el("span", { class: "hl-date fn-date" }, "From " + H.niceDate(m.date)));
      if (it.isDoc) meta.appendChild(H.el("span", { class: "fn-tag" }, "Document"));
      if (it.todo) meta.appendChild(H.el("span", { class: "todo", title: it.todo }, "TODO: verify"));
      else if (it.source) meta.appendChild(H.sourceLink(it.source));
      if (m.link) {
        var a = H.el("a", { href: m.link, class: "arrow-link" });
        a.appendChild(document.createTextNode(m.linkText + " "));
        a.appendChild(H.el("span", { "aria-hidden": "true" }, "⟶"));
        meta.appendChild(a);
      }
      main.appendChild(meta);

      // Longer detail behind "More": the full wording and any folded documents with their sources.
      var moreBits = [];
      if (it.text && it.text !== m.line) moreBits.push({ text: it.text });
      it.more.forEach(function (f) { moreBits.push({ text: (f.type === "D" ? "Document: " : "") + f.text, source: f.source, todo: f.todo }); });
      if (moreBits.length) {
        var det = H.el("details", { class: "fn-more" });
        det.appendChild(H.el("summary", {}, "More"));
        moreBits.forEach(function (b) {
          var p = H.el("p", {}, b.text + " ");
          if (b.todo) p.appendChild(H.el("span", { class: "todo", title: b.todo }, "TODO: verify"));
          else if (b.source) p.appendChild(H.sourceLink(b.source));
          det.appendChild(p);
        });
        main.appendChild(det);
      }
      li.appendChild(main);

      if (!m.link) {
        var ctl = H.el("div", { class: "fn-item-ctl" });
        var selId = "fn-st-" + it.id.replace(/[^a-z0-9]+/gi, "-");
        ctl.appendChild(H.el("label", { class: "visually-hidden", for: selId }, "Status for " + m.title));
        var sel = H.el("select", { id: selId, class: "status-select fn-status", "data-status": status });
        STATUSES.forEach(function (s) {
          var o = H.el("option", { value: s.id }, s.label);
          if (s.id === status) o.selected = true;
          sel.appendChild(o);
        });
        sel.addEventListener("change", function () {
          track[it.id] = track[it.id] || {};
          track[it.id].status = sel.value;
          save(); draw();
        });
        ctl.appendChild(sel);
        var flag = H.el("button", { type: "button", class: "fn-review", id: "fn-rv-" + it.id.replace(/[^a-z0-9]+/gi, "-"), "aria-pressed": review ? "true" : "false" });
        flag.appendChild(icon("flag", 13));
        flag.appendChild(H.el("span", {}, "Needs review"));
        flag.addEventListener("click", function () {
          track[it.id] = track[it.id] || {};
          track[it.id].review = !review;
          save(); draw();
        });
        ctl.appendChild(flag);
        li.appendChild(ctl);
      }
      return li;
    }

    if (mq.addEventListener) mq.addEventListener("change", function () { state.open = {}; if (root.isConnected) draw(); });
    draw();
  }

  window.MikeFunnel = { render: render, buildItems: buildItems };
})();
