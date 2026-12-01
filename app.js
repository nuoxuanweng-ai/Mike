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
    document.getElementById("product-list").appendChild(card);
  }

  renderProduct();
})();
