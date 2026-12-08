// Homepage "How Mike works": three tabs (01, 02, 03), each showing a framed picture of that step.
// Arrow keys move between tabs; "Try it" on step 01 runs an example search.
(function () {
  function init() {
    var tabs = [].slice.call(document.querySelectorAll(".guide-tab"));
    if (!tabs.length) return;
    function select(i, focus) {
      tabs.forEach(function (t, j) {
        var on = i === j;
        t.setAttribute("aria-selected", on ? "true" : "false");
        t.tabIndex = on ? 0 : -1;
        document.getElementById(t.getAttribute("aria-controls")).hidden = !on;
      });
      if (focus) tabs[i].focus();
    }
    tabs.forEach(function (t, i) {
      t.addEventListener("click", function () { select(i); });
      t.addEventListener("keydown", function (e) {
        var n = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
        if (e.key === "Home") n = -i; else if (e.key === "End") n = tabs.length - 1 - i;
        if (n == null) return;
        e.preventDefault();
        select((i + n + tabs.length) % tabs.length, true);
      });
    });
    document.querySelectorAll(".guide-try[data-example]").forEach(function (b) {
      b.addEventListener("click", function () {
        location.hash = "#/search?q=" + encodeURIComponent(b.getAttribute("data-example"));
      });
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
