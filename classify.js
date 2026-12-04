// Matches a product description to Landit categories.
//
// This MVP uses keyword matching. To swap in a smarter classifier or an AI call,
// replace window.LanditClassify.classify with a function that has the same shape:
//   classify(query, categories) -> Promise<[{ id, score, matched: [words] }]>
// The rest of the app only calls it through LanditClassify.classify and awaits the result.
(function () {
  function normalise(text) {
    return " " + String(text || "")
      .toLowerCase()
      .replace(/[’']/g, "")          // kids' -> kids
      .replace(/[^a-z0-9\s-]/g, " ")
      .replace(/\s+/g, " ")
      .trim() + " ";
  }

  // "chargers" should match "charger", "boots" should not need a rule of its own.
  function variants(word) {
    var out = [word];
    if (word.length > 3 && /s$/.test(word)) out.push(word.slice(0, -1));
    if (word.length > 4 && /es$/.test(word)) out.push(word.slice(0, -2));
    if (word.length > 4 && /ies$/.test(word)) out.push(word.slice(0, -3) + "y");
    return out;
  }

  function keywordClassify(query, categories) {
    var text = normalise(query);
    var words = text.trim().split(" ");
    var expanded = " " + words.map(function (w) { return variants(w).join(" "); }).join(" ") + " ";

    var results = [];
    categories.forEach(function (cat) {
      var matched = [];
      (cat.keywords || []).forEach(function (kw) {
        var k = normalise(kw);
        if (text.indexOf(k) !== -1 || expanded.indexOf(k) !== -1) matched.push(kw);
      });
      if (matched.length) {
        // Longer phrases are stronger signals than single short words.
        var score = matched.reduce(function (s, kw) { return s + kw.split(" ").length; }, 0);
        results.push({ id: cat.id, score: score, matched: matched });
      }
    });
    results.sort(function (a, b) { return b.score - a.score; });
    return Promise.resolve(results);
  }

  window.LanditClassify = { classify: keywordClassify, normalise: normalise };
})();
