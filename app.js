(function () {
  var data = window.SAMPLE_DATA;

  function el(tag, attrs, text) {
    var node = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) { node.setAttribute(k, attrs[k]); });
    if (text) node.textContent = text;
    return node;
  }

  function renderProduct() {
    var p = data.product;
    var card = el("article", { class: "product-card", id: "product-" + p.id });
    card.appendChild(el("span", { class: "sample-tag" }, "Sample product"));
    card.appendChild(el("h3", {}, p.name));
    card.appendChild(el("p", {}, p.blurb));
    var facts = el("dl", { class: "facts" });
    facts.appendChild(el("dt", {}, "Made by"));
    facts.appendChild(el("dd", {}, p.maker));
    facts.appendChild(el("dt", {}, "Made in"));
    facts.appendChild(el("dd", {}, p.madeIn));
    card.appendChild(facts);
    var pick = el("button", { type: "button", id: "pick-product" }, "Pick this product");
    pick.addEventListener("click", showNotice);
    card.appendChild(pick);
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

    var dates = el("div", { class: "dates" });
    dates.appendChild(sampleLine("Published", n.published));
    dates.appendChild(sampleLine("Comments due", n.commentsDue));
    dates.appendChild(sampleLine("New rate starts", n.startsOn));
    box.appendChild(dates);

    var section = document.getElementById("notice-section");
    section.hidden = false;
    section.scrollIntoView({ block: "start" });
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
    var section = document.getElementById("plan-section");
    section.hidden = false;
    section.scrollIntoView({ block: "start" });
  }

  document.getElementById("see-plan").addEventListener("click", showPlan);

  document.getElementById("get-notices").addEventListener("click", function () {
    document.getElementById("ask-message").textContent = "Notices for your own products aren't built yet.";
  });

  renderProduct();
})();
