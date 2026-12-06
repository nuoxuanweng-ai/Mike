// Thin-line SVG charts in the Mike theme. Every chart ships with a text summary,
// a legend when it has 2+ series, a crosshair tooltip (mouse and arrow keys), and a data table.
(function () {
  var SVGNS = "http://www.w3.org/2000/svg";
  var uid = 0;

  function el(tag, attrs, text) {
    var n = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    if (text != null) n.textContent = text;
    return n;
  }
  function svg(tag, attrs) {
    var n = document.createElementNS(SVGNS, tag);
    Object.keys(attrs || {}).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    return n;
  }
  function cssVar(name, fallback) {
    var v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    return v || fallback;
  }
  function niceTicks(min, max, count) {
    if (min === max) { max = min + 1; }
    var span = max - min, step = Math.pow(10, Math.floor(Math.log10(span / count)));
    var err = span / count / step;
    step *= err >= 7.5 ? 10 : err >= 3.5 ? 5 : err >= 1.5 ? 2 : 1;
    var lo = Math.floor(min / step) * step, hi = Math.ceil(max / step) * step, out = [];
    for (var v = lo; v <= hi + step / 2; v += step) out.push(+v.toFixed(10));
    return out;
  }
  function compact(n) {
    var a = Math.abs(n);
    if (a >= 1e6) return (n / 1e6).toFixed(a >= 1e7 ? 0 : 1).replace(/\.0$/, "") + "M";
    if (a >= 1e4) return Math.round(n / 1e3) + "K";
    return Math.round(n).toLocaleString("en-US");
  }

  // opts: { title, summary, months: ["2026-01", ...], series: [{ name, color, values, dashFrom }],
  //         format: fn(value) -> string, axisFormat: fn, forecastFrom: index, labelFor: fn(month), zero: false,
  //         width / height: drawing size, so a chart in a narrow card keeps readable text }
  function line(opts) {
    var id = "chart-" + (++uid);
    var fig = el("figure", { class: "chart" + (opts.wide ? " chart-wide" : ""), "aria-labelledby": id + "-t" });
    fig.appendChild(el("figcaption", { class: "chart-title", id: id + "-t" }, opts.title));
    if (opts.summary) fig.appendChild(el("p", { class: "chart-summary", id: id + "-s" }, opts.summary));

    var series = opts.series;
    if (series.length > 1) {
      var legend = el("ul", { class: "chart-legend", "aria-label": "Key" });
      series.forEach(function (s) {
        var li = el("li");
        var key = el("span", { class: "chart-key" + (s.dash ? " is-dashed" : ""), "aria-hidden": "true" });
        key.style.setProperty("--key", s.color);
        li.appendChild(key);
        li.appendChild(document.createTextNode(s.name));
        legend.appendChild(li);
      });
      fig.appendChild(legend);
    }

    var W = opts.width || (opts.wide ? 900 : 640), H = opts.height || 220, L = 52, R = 64, T = 12, B = 26;
    var n = opts.months.length;
    var all = [];
    series.forEach(function (s) { s.values.forEach(function (v) { if (v != null && isFinite(v)) all.push(v); }); });
    // opts.zero === false lets the axis start near the data (for margins and unit costs).
    var lo = Math.min.apply(null, all), max = Math.max.apply(null, all);
    var min = opts.zero === false ? lo - (max - lo) * 0.15 : Math.min(0, lo);
    var ticks = niceTicks(min, max, 4);
    var y0 = ticks[0], y1 = ticks[ticks.length - 1];
    function x(i) { return L + (n === 1 ? 0 : i * (W - L - R) / (n - 1)); }
    function y(v) { return T + (H - T - B) * (1 - (v - y0) / (y1 - y0 || 1)); }
    var fmt = opts.format || compact;
    var axisFmt = opts.axisFormat || compact;
    var labelFor = opts.labelFor || function (m) { return m; };

    var stage = el("div", { class: "chart-stage" });
    var root = svg("svg", { viewBox: "0 0 " + W + " " + H, class: "chart-svg", role: "img", tabindex: "0",
      "aria-labelledby": id + "-t", "aria-describedby": opts.summary ? id + "-s" : id + "-t" });

    if (opts.forecastFrom != null && opts.forecastFrom < n) {
      var zx = x(Math.max(0, opts.forecastFrom - 1));
      root.appendChild(svg("rect", { x: zx, y: T, width: x(n - 1) - zx, height: H - T - B, class: "chart-zone" }));
      var zt = svg("text", { x: zx + 6, y: T + 12, class: "chart-axis" });
      zt.textContent = "Forecast";
      root.appendChild(zt);
    }
    ticks.forEach(function (v) {
      root.appendChild(svg("line", { x1: L, x2: W - R, y1: y(v), y2: y(v), class: v === 0 ? "chart-zero" : "chart-grid" }));
      var t = svg("text", { x: L - 8, y: y(v) + 4, class: "chart-axis", "text-anchor": "end" });
      t.textContent = axisFmt(v);
      root.appendChild(t);
    });
    var every = opts.every || (n > 24 ? 6 : n > 12 ? 3 : n > 6 ? 2 : 1);
    var lastTick = Math.floor((n - 1) / every) * every;
    // Always label the last month. If it sits close to the previous tick, drop that tick so the two don't collide.
    var dropTick = lastTick !== n - 1 && (n - 1) - lastTick < every ? lastTick : -1;
    opts.months.forEach(function (m, i) {
      if ((i % every !== 0 && i !== n - 1) || i === dropTick) return;
      var t = svg("text", { x: x(i), y: H - 6, class: "chart-axis", "text-anchor": i === 0 ? "start" : i === n - 1 ? "end" : "middle" });
      t.textContent = labelFor(m, true);
      root.appendChild(t);
    });

    var ends = [];
    series.forEach(function (s) {
      var segs = [[]], dashSegs = [[]];
      s.values.forEach(function (v, i) {
        var target = s.dashFrom != null && i >= s.dashFrom ? dashSegs : segs;
        if (v == null || !isFinite(v)) { target.push([]); return; }
        target[target.length - 1].push([x(i), y(v)]);
        // keep the solid and dashed parts joined
        if (s.dashFrom != null && i === s.dashFrom - 1) dashSegs[dashSegs.length - 1].push([x(i), y(v)]);
      });
      function draw(list, dashed) {
        list.forEach(function (pts) {
          if (pts.length < 2) return;
          root.appendChild(svg("path", { d: "M" + pts.map(function (p) { return p[0].toFixed(1) + "," + p[1].toFixed(1); }).join("L"),
            fill: "none", stroke: s.color, "stroke-width": 2, "stroke-linejoin": "round", "stroke-linecap": "round",
            "stroke-dasharray": dashed ? "5 4" : "none" }));
        });
      }
      draw(segs, false); draw(dashSegs, true);
      var lastI = -1;
      for (var i = s.values.length - 1; i >= 0; i--) if (s.values[i] != null && isFinite(s.values[i])) { lastI = i; break; }
      if (lastI >= 0) {
        root.appendChild(svg("circle", { cx: x(lastI), cy: y(s.values[lastI]), r: 4, fill: s.color, stroke: cssVar("--bg", "#F6F4EE"), "stroke-width": 2 }));
        if (lastI === n - 1) ends.push({ y: y(s.values[lastI]), text: fmt(s.values[lastI]) });
      }
    });
    // End labels: values only, in text ink. If two would collide, keep the legend + tooltip instead.
    ends.sort(function (a, b) { return a.y - b.y; });
    var collide = ends.some(function (e, i) { return i && e.y - ends[i - 1].y < 14; });
    if (!collide) ends.forEach(function (e) {
      var t = svg("text", { x: W - R + 8, y: e.y + 4, class: "chart-label" });
      t.textContent = e.text;
      root.appendChild(t);
    });

    // Crosshair + tooltip
    var hair = svg("line", { y1: T, y2: H - B, class: "chart-hair", visibility: "hidden" });
    root.appendChild(hair);
    var dots = series.map(function (s) {
      var d = svg("circle", { r: 4.5, fill: s.color, stroke: cssVar("--bg", "#F6F4EE"), "stroke-width": 2, visibility: "hidden" });
      root.appendChild(d);
      return d;
    });
    var hit = svg("rect", { x: L, y: T, width: W - L - R, height: H - T - B, fill: "transparent" });
    root.appendChild(hit);
    stage.appendChild(root);
    var tip = el("div", { class: "chart-tip", role: "status" });
    tip.hidden = true;
    stage.appendChild(tip);

    var current = -1;
    function show(i) {
      current = i;
      hair.setAttribute("x1", x(i)); hair.setAttribute("x2", x(i)); hair.setAttribute("visibility", "visible");
      tip.textContent = "";
      tip.appendChild(el("p", { class: "chart-tip-head" }, labelFor(opts.months[i], false) + (opts.forecastFrom != null && i >= opts.forecastFrom ? " (forecast)" : "")));
      series.forEach(function (s, k) {
        var v = s.values[i];
        if (v == null || !isFinite(v)) { dots[k].setAttribute("visibility", "hidden"); return; }
        dots[k].setAttribute("cx", x(i)); dots[k].setAttribute("cy", y(v)); dots[k].setAttribute("visibility", "visible");
        var row = el("p", { class: "chart-tip-row" });
        var key = el("span", { class: "chart-key", "aria-hidden": "true" });
        key.style.setProperty("--key", s.color);
        row.appendChild(key);
        row.appendChild(el("strong", {}, fmt(v)));
        if (series.length > 1) row.appendChild(el("span", {}, s.name));
        tip.appendChild(row);
      });
      tip.hidden = false;
      var px = x(i) / W * 100;
      tip.style.left = px > 60 ? "auto" : "calc(" + px + "% + 12px)";
      tip.style.right = px > 60 ? "calc(" + (100 - px) + "% + 12px)" : "auto";
    }
    function hide() { current = -1; tip.hidden = true; hair.setAttribute("visibility", "hidden"); dots.forEach(function (d) { d.setAttribute("visibility", "hidden"); }); }
    function indexAt(evt) {
      var r = root.getBoundingClientRect();
      var px = (evt.clientX - r.left) / r.width * W;
      return Math.max(0, Math.min(n - 1, Math.round((px - L) / ((W - L - R) / Math.max(1, n - 1)))));
    }
    hit.addEventListener("pointermove", function (e) { show(indexAt(e)); });
    hit.addEventListener("pointerleave", hide);
    root.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        show(current === -1 ? (e.key === "ArrowRight" ? 0 : n - 1) : Math.max(0, Math.min(n - 1, current + (e.key === "ArrowRight" ? 1 : -1))));
      } else if (e.key === "Escape") hide();
    });
    root.addEventListener("blur", hide);
    fig.appendChild(stage);
    if (n > 1) fig.appendChild(el("p", { class: "chart-hint" }, "Hover, or focus the chart and use the arrow keys, to read each month."));

    // Data table
    var det = el("details", { class: "chart-table" });
    det.appendChild(el("summary", {}, "Show the data"));
    var table = el("table");
    var thead = el("thead"), hr = el("tr");
    hr.appendChild(el("th", { scope: "col" }, "Month"));
    series.forEach(function (s) { hr.appendChild(el("th", { scope: "col" }, s.name)); });
    thead.appendChild(hr); table.appendChild(thead);
    var tbody = el("tbody");
    opts.months.forEach(function (m, i) {
      var tr = el("tr");
      tr.appendChild(el("th", { scope: "row" }, labelFor(m, false) + (opts.forecastFrom != null && i >= opts.forecastFrom ? " (forecast)" : "")));
      series.forEach(function (s) { var v = s.values[i]; tr.appendChild(el("td", {}, v == null || !isFinite(v) ? "–" : fmt(v))); });
      tbody.appendChild(tr);
    });
    table.appendChild(tbody);
    det.appendChild(table);
    fig.appendChild(det);
    return fig;
  }

  // Ranked horizontal bars (one series, one colour), value at the tip.
  function bars(opts) {
    var id = "bars-" + (++uid);
    var fig = el("figure", { class: "chart", "aria-labelledby": id + "-t" });
    fig.appendChild(el("figcaption", { class: "chart-title", id: id + "-t" }, opts.title));
    if (opts.summary) fig.appendChild(el("p", { class: "chart-summary" }, opts.summary));
    var max = Math.max.apply(null, opts.items.map(function (d) { return d.value; })) || 1;
    var ul = el("ul", { class: "bar-list" });
    opts.items.forEach(function (d) {
      var li = el("li");
      var name = el("span", { class: "bar-name" });
      if (d.href) name.appendChild(el("a", { href: d.href }, d.label)); else name.textContent = d.label;
      if (d.sub) name.appendChild(el("span", { class: "bar-sub" }, d.sub));
      li.appendChild(name);
      var track = el("span", { class: "bar-track", "aria-hidden": "true" });
      var fill = el("span", { class: "bar-fill" });
      fill.style.width = Math.max(1, d.value / max * 100) + "%";
      track.appendChild(fill);
      li.appendChild(track);
      li.appendChild(el("span", { class: "bar-value" }, opts.format(d.value)));
      ul.appendChild(li);
    });
    fig.appendChild(ul);
    return fig;
  }

  window.MikeCharts = { line: line, bars: bars, compact: compact, cssVar: cssVar };
})();
