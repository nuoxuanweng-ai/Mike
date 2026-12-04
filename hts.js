// HTS codes: detect a code in a search, look it up in the local copy of the official
// USITC data (content/hts.json), and suggest likely codes for a product name.
// Rates and descriptions are shown exactly as published. Nothing here computes or guesses a rate.
(function () {
  var DATA = null;        // content/hts.json
  var HINTS = [];         // content/hts-suggestions.json
  var CATS = [];          // categories, for heading -> category links
  var rows = [];          // flattened rows with parents
  var byDigits = {};      // "8518220000" -> row

  function digits(s) { return String(s || "").replace(/\D/g, ""); }

  // "8518.22", "851822", "8518.22.00.00", "8518 22 00 00" -> code; anything else -> null
  function detect(query) {
    var q = String(query || "").trim();
    if (!/^[\d.\s-]+$/.test(q)) return null;
    var d = digits(q);
    if ([4, 6, 8, 10].indexOf(d.length) === -1) return { invalid: true, digits: d };
    return { digits: d, code: format(d) };
  }

  function format(d) {
    var parts = [d.slice(0, 4), d.slice(4, 6), d.slice(6, 8), d.slice(8, 10)].filter(Boolean);
    return parts.join(".");
  }

  function load(hts, hints, cats) {
    DATA = hts; HINTS = hints.hints || []; CATS = cats || [];
    rows = []; byDigits = {};
    hts.headings.forEach(function (block) {
      var stack = [];
      block.rows.forEach(function (r) {
        while (stack.length && stack[stack.length - 1].indent >= r.indent) stack.pop();
        var row = Object.assign({}, r, { digits: digits(r.code), parents: stack.slice(), heading: block.heading });
        row.children = [];
        if (stack.length) stack[stack.length - 1].children.push(row);
        stack.push(row);
        rows.push(row);
        if (row.digits && !byDigits[row.digits]) byDigits[row.digits] = row;
      });
    });
  }

  // Find a row for typed digits. "6401.92.90.00" also finds "6401.92.90" when the
  // schedule has no separate 10-digit line ending in 00.
  function lookup(d) {
    if (byDigits[d]) return byDigits[d];
    var t = d;
    while (t.length > 4 && /00$/.test(t)) { t = t.slice(0, -2); if (byDigits[t]) return byDigits[t]; }
    // A 4-digit heading we only hold through its sub-headings (e.g. 8504 via 8504.40)
    if (d.length === 4 && DATA.heading4[d]) {
      var h = DATA.heading4[d];
      var kids = rows.filter(function (r) { return r.digits && r.digits.indexOf(d) === 0 && r.parents.length === 0; });
      return Object.assign({}, h, { digits: d, parents: [], children: kids, heading: d, partial: true });
    }
    // "8518.22" is published only as "8518.22.00.00": take the shortest line that starts with the digits.
    var starts = rows.filter(function (r) { return r.digits && r.digits.indexOf(d) === 0; });
    if (starts.length) {
      var shortest = starts.reduce(function (a, b) { return b.digits.length < a.digits.length ? b : a; });
      var sameLevel = starts.filter(function (r) { return r.digits.length === shortest.digits.length; });
      if (sameLevel.length === 1) return shortest;
    }
    return null;
  }

  // Is this code inside a heading Landit holds data for?
  function covered(d) {
    return DATA.headings.some(function (b) { var h = digits(b.heading); return d.indexOf(h) === 0 || h.indexOf(d) === 0; });
  }

  // The general duty rate: from the line itself, or the nearest line above it that states one.
  function generalRate(row) {
    var chain = [row].concat(row.parents.slice().reverse());
    for (var i = 0; i < chain.length; i++) {
      if (chain[i].general) return { text: chain[i].general, from: chain[i].code, inherited: i > 0, verified: true };
    }
    return { text: null, verified: false };
  }
  function otherRate(row) {
    var chain = [row].concat(row.parents.slice().reverse());
    for (var i = 0; i < chain.length; i++) if (chain[i].other) return chain[i].other;
    return null;
  }
  function specialRate(row) {
    var chain = [row].concat(row.parents.slice().reverse());
    for (var i = 0; i < chain.length; i++) if (chain[i].special) return chain[i].special;
    return null;
  }

  // Full official description, broad to narrow, including the 4-digit heading.
  function descriptionPath(row) {
    var out = [];
    var h4 = DATA.heading4[row.digits.slice(0, 4)];
    if (h4 && row.digits.length > 4 && !(row.parents[0] && row.parents[0].digits === h4.code.replace(/\D/g, ""))) {
      out.push({ code: h4.code, text: h4.description });
    }
    row.parents.forEach(function (p) { out.push({ code: p.code, text: p.description }); });
    out.push({ code: row.code, text: row.description });
    return out;
  }

  // Chapter 99 lines this row (or its parents) points to in footnotes, e.g. "See 9903.90.08."
  function chapter99(row) {
    var notes = [];
    [row].concat(row.parents).forEach(function (r) { (r.footnotes || []).forEach(function (f) { if (notes.indexOf(f) === -1) notes.push(f); }); });
    var refs = [];
    notes.forEach(function (n) {
      (n.match(/99\d\d\.\d\d\.\d\d/g) || []).forEach(function (code) {
        var line = DATA.chapter99.filter(function (c) { return c.code === code; })[0];
        refs.push({ code: code, line: line || null, note: n });
      });
    });
    return { notes: notes, refs: refs };
  }

  // Which Landit categories cover this code, with any condition.
  function categoriesFor(d) {
    var out = [];
    CATS.forEach(function (c) {
      (c.htsHeadings || []).forEach(function (h) {
        var hd = digits(h.heading);
        if (d.indexOf(hd) === 0 || (hd.indexOf(d) === 0 && d.length >= 4)) {
          if (!out.some(function (o) { return o.id === c.id; })) out.push({ id: c.id, condition: h.condition || null });
        }
      });
    });
    return out;
  }

  // Product name -> likely codes, from Landit's hint list (suggestions, not classifications).
  function suggest(query) {
    var norm = window.LanditClassify.normalise(query);
    var found = [];
    HINTS.forEach(function (h) {
      var hit = h.keywords.some(function (k) {
        var kn = window.LanditClassify.normalise(k);
        return norm.indexOf(kn) !== -1 || norm.indexOf(kn.replace(/ $/, "s ")) !== -1;
      });
      if (!hit) return;
      h.codes.forEach(function (c) {
        var row = lookup(digits(c));
        if (row && !found.some(function (f) { return f.digits === row.digits; })) found.push(row);
      });
    });
    return found;
  }

  // ---- Section 301 (China) ----
  // From content/section301.json, read out of the official HTS Chapter 99 by scripts/fetch-section301.py.
  var S301 = null;
  function loadSection301(d) { S301 = d; }

  // Which China tariff lists cover this row. A broad row with no entry of its own gets
  // "some" for any list that covers one of the codes under it.
  function section301(row) {
    if (!S301 || !row || !row.digits) return null;
    var d = row.digits, own = S301.matches[d], byAction = {};
    var keys = own ? [d] : Object.keys(S301.matches).filter(function (k) { return k.length > d.length && k.indexOf(d) === 0; });
    keys.forEach(function (k) {
      S301.matches[k].forEach(function (m) {
        var scope = own ? m.s : "some";
        var hit = byAction[m.a];
        if (!hit) byAction[m.a] = hit = Object.assign({}, S301.actions[m.a], { scope: scope, except: [] });
        else if (scope === "all") hit.scope = "all";
        (m.except || []).forEach(function (x) { var f = format(x); if (hit.except.indexOf(f) === -1) hit.except.push(f); });
      });
    });
    var exIdx = {};
    var exKeys = S301.excluded[d] ? [d] : Object.keys(S301.excluded).filter(function (k) { return k.length > d.length && k.indexOf(d) === 0; });
    exKeys.forEach(function (k) { S301.excluded[k].forEach(function (i) { exIdx[i] = 1; }); });
    var lists = Object.keys(byAction).map(function (k) { return byAction[k]; });
    lists.sort(function (a, b) { return a.heading < b.heading ? -1 : 1; });
    return {
      lists: lists,
      exclusions: Object.keys(exIdx).map(function (i) { return S301.exclusions[i]; }),
      source: S301.source
    };
  }

  window.LanditHTS = {
    loadSection301: loadSection301, section301: section301,
    load: load, detect: detect, format: format, lookup: lookup, covered: covered,
    generalRate: generalRate, otherRate: otherRate, specialRate: specialRate,
    descriptionPath: descriptionPath, chapter99: chapter99, categoriesFor: categoriesFor,
    suggest: suggest, digits: digits,
    source: function () { return DATA && DATA.source; }
  };
})();
