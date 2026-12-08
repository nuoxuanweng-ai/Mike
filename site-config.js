// Site settings you fill in once. Leave a value as "" to keep its placeholder.
window.MikeConfig = {
  // The "Join the pilot" buttons open this link in a new tab (your Google Form).
  // Until it's set, the buttons show a short "link not added yet" note instead.
  PILOT_FORM_URL: "",

  // Shown on the Contact page.
  CONTACT_EMAIL: ""
};

// Wire every "Join the pilot" button on the page.
(function () {
  function wire() {
    var url = window.MikeConfig.PILOT_FORM_URL;
    document.querySelectorAll("[data-pilot]").forEach(function (a) {
      if (a.dataset.wired) return;
      a.dataset.wired = "1";
      if (url) { a.href = url; a.target = "_blank"; a.rel = "noopener noreferrer"; return; }
      a.href = "#";
      a.addEventListener("click", function (e) {
        e.preventDefault();
        var note = a.parentNode.querySelector(".pilot-note");
        if (!note) { note = document.createElement("p"); note.className = "pilot-note"; note.setAttribute("role", "status"); a.parentNode.appendChild(note); }
        note.textContent = "Placeholder: the pilot sign-up form isn't linked yet.";
      });
    });
  }
  window.MikePilot = { wire: wire };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", wire); else wire();
})();
