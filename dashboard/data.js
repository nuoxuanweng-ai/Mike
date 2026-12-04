// Dashboard data: CSV template, parsing and checking, and saving in this browser only.
(function () {
  var STORE_KEY = "landit.dashboard.v1";
  var SCENARIO_KEY = "landit.scenarios.v1";

  // Column key, CSV header, what it means, and how to read it.
  var COLUMNS = [
    { key: "month", header: "month", label: "Month (YYYY-MM)", type: "month" },
    { key: "sku", header: "sku", label: "SKU", type: "text" },
    { key: "product", header: "product_name", label: "Product name", type: "text" },
    { key: "hts", header: "hts_code", label: "HTS code", type: "text" },
    { key: "origin", header: "country_of_origin", label: "Country of origin", type: "text" },
    { key: "supplier", header: "supplier", label: "Supplier", type: "text", optional: true },
    { key: "units", header: "units_sold", label: "Units sold", type: "number" },
    { key: "revenue", header: "revenue", label: "Revenue ($)", type: "number" },
    { key: "fob", header: "unit_cost_fob", label: "Unit cost, FOB ($)", type: "number" },
    { key: "landed", header: "landed_cost_per_unit", label: "Landed cost per unit ($)", type: "number" },
    { key: "leadTime", header: "lead_time_days", label: "Lead time (days)", type: "number" }
  ];

  function normHeader(h) { return String(h || "").trim().toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, ""); }
  var ALIASES = { product: ["product", "product_name", "name"], hts: ["hts", "hts_code", "htsus"], origin: ["origin", "country_of_origin", "country"],
    units: ["units", "units_sold", "qty", "quantity"], fob: ["fob", "unit_cost_fob", "unit_cost"], landed: ["landed", "landed_cost", "landed_cost_per_unit"],
    leadTime: ["lead_time", "lead_time_days", "leadtime"] };

  // Minimal RFC 4180 CSV reader: quoted fields, commas and new lines inside quotes.
  function readCSV(text) {
    var rows = [], row = [], field = "", i = 0, q = false;
    text = String(text).replace(/^﻿/, "");
    while (i < text.length) {
      var c = text[i];
      if (q) {
        if (c === '"' && text[i + 1] === '"') { field += '"'; i += 2; continue; }
        if (c === '"') { q = false; i++; continue; }
        field += c; i++; continue;
      }
      if (c === '"') { q = true; i++; continue; }
      if (c === ",") { row.push(field); field = ""; i++; continue; }
      if (c === "\r") { i++; continue; }
      if (c === "\n") { row.push(field); rows.push(row); row = []; field = ""; i++; continue; }
      field += c; i++;
    }
    if (field !== "" || row.length) { row.push(field); rows.push(row); }
    return rows.filter(function (r) { return r.some(function (f) { return String(f).trim() !== ""; }); });
  }

  function parse(text) {
    var table = readCSV(text);
    var errors = [];
    if (table.length < 2) return { rows: [], errors: ["The file has no data rows. Use the template to see the expected layout."] };
    var header = table[0].map(normHeader);
    var index = {};
    COLUMNS.forEach(function (col) {
      var names = [col.header, col.key.toLowerCase()].concat(ALIASES[col.key] || []);
      var at = header.findIndex(function (h) { return names.indexOf(h) !== -1; });
      if (at === -1 && !col.optional) errors.push("Missing column “" + col.header + "”.");
      index[col.key] = at;
    });
    if (errors.length) return { rows: [], errors: errors };

    var rows = [];
    table.slice(1).forEach(function (cells, n) {
      var line = n + 2, rec = {}, bad = [];
      COLUMNS.forEach(function (col) {
        var raw = index[col.key] === -1 ? "" : String(cells[index[col.key]] == null ? "" : cells[index[col.key]]).trim();
        if (col.type === "number") {
          var v = Number(raw.replace(/[$,\s]/g, ""));
          if (raw === "" || !isFinite(v) || v < 0) bad.push(col.header);
          rec[col.key] = v;
        } else if (col.type === "month") {
          var m = raw.match(/^(\d{4})-(\d{1,2})(?:-\d{1,2})?$/) || raw.match(/^(\d{1,2})\/(\d{4})$/);
          if (!m) { bad.push(col.header); rec.month = raw; }
          else {
            var y = m[1].length === 4 ? m[1] : m[2], mo = m[1].length === 4 ? m[2] : m[1];
            if (+mo < 1 || +mo > 12) bad.push(col.header);
            rec.month = y + "-" + ("0" + mo).slice(-2);
          }
        } else {
          if (!raw && !col.optional) bad.push(col.header);
          rec[col.key] = raw;
        }
      });
      if (bad.length) { if (errors.length < 12) errors.push("Row " + line + ": check " + bad.join(", ") + "."); }
      else rows.push(rec);
    });
    if (errors.length >= 12) errors.push("More rows have problems. Fix the ones above and upload again.");
    return { rows: rows, errors: errors };
  }

  function templateCSV() {
    var head = COLUMNS.map(function (c) { return c.header; }).join(",");
    var example = [
      "2026-01,SKU-001,Example product,8518.22.00.00,China,Example supplier,120,4680.00,14.00,16.40,45",
      "2026-02,SKU-001,Example product,8518.22.00.00,China,Example supplier,105,4095.00,14.00,16.40,45"
    ];
    return head + "\n" + example.join("\n") + "\n";
  }

  function toCSV(rows) {
    var head = COLUMNS.map(function (c) { return c.header; }).join(",");
    return head + "\n" + rows.map(function (r) {
      return COLUMNS.map(function (c) {
        var v = r[c.key] == null ? "" : String(r[c.key]);
        return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
      }).join(",");
    }).join("\n") + "\n";
  }

  function download(name, text) {
    var blob = new Blob([text], { type: "text/csv" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 0);
  }

  // ---- Browser storage (localStorage). Nothing is sent anywhere. ----
  function save(dataset) {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(dataset)); return true; }
    catch (e) { return false; }   // storage full or blocked: data still works for this visit
  }
  function load() {
    try { return JSON.parse(localStorage.getItem(STORE_KEY) || "null"); } catch (e) { return null; }
  }
  function clear() {
    try { localStorage.removeItem(STORE_KEY); localStorage.removeItem(SCENARIO_KEY); } catch (e) { /* ignore */ }
  }
  function loadScenarios() {
    try { return JSON.parse(localStorage.getItem(SCENARIO_KEY) || "[]"); } catch (e) { return []; }
  }
  function saveScenarios(list) {
    try { localStorage.setItem(SCENARIO_KEY, JSON.stringify(list)); } catch (e) { /* ignore */ }
  }

  window.LanditData = {
    COLUMNS: COLUMNS, parse: parse, templateCSV: templateCSV, toCSV: toCSV, download: download,
    save: save, load: load, clear: clear, loadScenarios: loadScenarios, saveScenarios: saveScenarios
  };
})();
