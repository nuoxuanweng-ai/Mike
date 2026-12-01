(function () {
  var data = window.SAMPLE_DATA;
  var order = ["product", "notice", "plan"];

  function el(tag, attrs, text) {
    var node = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) { node.setAttribute(k, attrs[k]); });
    if (text) node.textContent = text;
    return node;
  }

  // Show one section at a time and mark it in the progress bar.
  function showSection(name) {
    order.forEach(function (key, i) {
      document.getElementById(key + "-section").hidden = key !== name;
      var tab = document.querySelector('.progress [data-go="' + key + '"]');
      if (key === name) {
        tab.disabled = false;
        tab.classList.add("reached");
        tab.setAttribute("aria-current", "step");
      } else {
        tab.removeAttribute("aria-current");
      }
    });
    var heading = document.getElementById(name + "-heading");
    heading.setAttribute("tabindex", "-1");
    heading.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }

  document.querySelectorAll(".progress button").forEach(function (tab) {
    tab.addEventListener("click", function () { showSection(tab.getAttribute("data-go")); });
  });

  function renderProduct() {
    var p = data.product;
    var card = el("article", { class: "product-card", id: "product-" + p.id });

    var figure = el("figure", { class: "product-image" });
    figure.appendChild(el("img", { src: p.image, alt: p.imageAlt, width: "800", height: "800" }));
    figure.appendChild(el("figcaption", {}, p.imageCaption));
    card.appendChild(figure);

    var info = el("div", { class: "product-info" });
    info.appendChild(el("span", { class: "sample-tag" }, "Sample product"));
    var brand = el("p", { class: "brand" });
    brand.appendChild(el("span", {}, p.brand));
    brand.appendChild(el("span", { class: "sample-word" }, p.brandNote));
    info.appendChild(brand);
    info.appendChild(el("h3", {}, p.name));
    info.appendChild(el("p", {}, p.blurb));
    var real = el("p", { class: "real-link" });
    real.appendChild(el("a", { href: p.realLink, target: "_blank", rel: "noopener noreferrer" }, p.realLinkText));
    info.appendChild(real);
    var facts = el("dl", { class: "facts" });
    facts.appendChild(el("dt", {}, "Made in"));
    facts.appendChild(el("dd", {}, p.madeIn));
    info.appendChild(facts);
    var pick = el("button", { type: "button", id: "pick-product", class: "primary" }, "Pick this product");
    pick.addEventListener("click", showNotice);
    info.appendChild(pick);
    card.appendChild(info);
    document.getElementById("product-list").appendChild(card);
  }

  function sampleLine(label, value) {
    var row = el("p", { class: "fact-line" });
    row.appendChild(el("span", { class: "fact-label" }, label + ": "));
    row.appendChild(el("strong", {}, value));
    row.appendChild(el("span", { class: "sample-word" }, " (sample)"));
    return row;
  }

  function showNotice() {
    var n = data.notice;
    var box = document.getElementById("notice");
    box.textContent = "";
    box.appendChild(el("span", { class: "sample-tag" }, "Sample notice"));
    box.appendChild(el("h3", {}, n.title));
    box.appendChild(el("p", {}, n.summary));

    var rate = el("p", { class: "rate-jump", id: "rate-jump" });
    rate.appendChild(el("span", { class: "rate-from" }, n.rateFrom));
    rate.appendChild(document.createTextNode(" to "));
    rate.appendChild(el("span", { class: "rate-to" }, n.rateTo));
    rate.appendChild(el("span", { class: "sample-word" }, " (sample rates)"));
    box.appendChild(rate);

    var bar = el("div", { class: "rate-bar", "aria-hidden": "true" });
    bar.appendChild(el("span", { class: "bar-to" }));
    bar.appendChild(el("span", { class: "bar-from" }));
    box.appendChild(bar);

    var dates = el("div", { class: "dates" });
    dates.appendChild(sampleLine("Published", n.published));
    dates.appendChild(sampleLine("Comments due", n.commentsDue));
    dates.appendChild(sampleLine("New rate starts", n.startsOn));
    box.appendChild(dates);

    showSection("notice");
  }

  function showPlan() {
    var list = document.getElementById("plan-list");
    list.textContent = "";
    data.plan.forEach(function (way) {
      var item = el("li", { class: "way" });
      item.appendChild(el("h3", {}, way.name));
      item.appendChild(el("p", {}, way.what));
      var cost = el("p", { class: "cost" });
      cost.appendChild(el("span", { class: "fact-label" }, "Cost: "));
      cost.appendChild(el("strong", {}, way.cost));
      cost.appendChild(el("span", { class: "sample-word" }, " (sample)"));
      item.appendChild(cost);
      list.appendChild(item);
    });
    showSection("plan");
  }

  document.getElementById("see-plan").addEventListener("click", showPlan);

  document.getElementById("get-notices").addEventListener("click", function () {
    document.getElementById("ask-message").textContent = "Notices for your own products aren't built yet.";
  });

  renderProduct();
})();
