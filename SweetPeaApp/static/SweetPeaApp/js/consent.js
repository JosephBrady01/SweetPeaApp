// consent.js - shared cookie consent logic for every page (homepage, cookies page, etc.)
// Load in each template's <head>: <script src="{% static 'SweetPeaApp/js/consent.js' %}"></script>
(function () {
  // ---- Settings ----
  const CONSENT_KEY = "cookie_consent"; // "accepted" | "rejected"
  const GA_ID = "G-3TVNTPGJME";

  // ---- Helpers ----

  // Save the visitor's choice
  function setConsent(value) {
    localStorage.setItem(CONSENT_KEY, value);
  }

  // Remove GA cookies (GA sets them on the root domain, so clear both forms)
  function clearGACookies() {
    const rootDomain = location.hostname.replace(/^www\./, "");
    document.cookie.split(";").forEach(function (c) {
      const name = c.split("=")[0].trim();
      if (name.startsWith("_ga")) {
        document.cookie = name + "=; Max-Age=0; path=/";
        document.cookie = name + "=; Max-Age=0; path=/; domain=." + rootDomain;
      }
    });
  }

  // Load Google Analytics once, only after consent
  function loadGA() {
    if (window.__gaLoaded) return;
    window.__gaLoaded = true;

    // The gtag library itself
    const s1 = document.createElement("script");
    s1.async = true;
    s1.src = "https://www.googletagmanager.com/gtag/js?id=" + GA_ID;
    document.head.appendChild(s1);

    // Define gtag() globally and configure GA
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag("js", new Date());
    window.gtag("config", GA_ID);
  }

  document.addEventListener("DOMContentLoaded", function () {
    const existing = localStorage.getItem(CONSENT_KEY);

    // Returning visitor who already accepted: load GA straight away
    if (existing === "accepted") {
      loadGA();
    }

    // ---- Cookie banner (only on pages that include it) ----
    const banner = document.getElementById("cookie-banner");
    const acceptBtn = document.getElementById("cookie-accept");
    const rejectBtn = document.getElementById("cookie-reject");

    // Hide the banner if this page has one
    function hideBanner() {
      if (banner) banner.style.display = "none";
    }

    if (banner && acceptBtn && rejectBtn) {
      // First visit: show the banner
      if (!existing) {
        banner.style.display = "block";
      }

      acceptBtn.addEventListener("click", function () {
        setConsent("accepted");
        hideBanner();
        loadGA();
      });

      rejectBtn.addEventListener("click", function () {
        setConsent("rejected");
        hideBanner();
      });
    }

    // ---- Cookie preferences form (only on the cookies page) ----
    const prefsForm = document.getElementById("cookie-prefs-form");
    if (prefsForm) {
      const status = document.getElementById("cookie-prefs-status");

      // Pre-select the visitor's saved choice, if there is one
      const savedRadio = prefsForm.querySelector('input[value="' + existing + '"]');
      if (savedRadio) savedRadio.checked = true;

      prefsForm.addEventListener("submit", function (e) {
        // Stop the browser submitting the form as a page reload
        e.preventDefault();

        // Make sure an option has been picked
        const choice = prefsForm.querySelector('input[name="analytics"]:checked');
        if (!choice) {
          status.textContent = "Please choose Yes or No.";
          return;
        }

        // Save the choice and hide the banner if it's showing
        setConsent(choice.value);
        hideBanner();

        if (choice.value === "accepted") {
          // Lift any opt-out set earlier on this page, then load GA
          window["ga-disable-" + GA_ID] = false;
          loadGA();
          status.textContent = "Saved. Analytics cookies are switched on.";
        } else {
          // Google's opt-out flag stops a GA script that's already running from sending data
          window["ga-disable-" + GA_ID] = true;
          clearGACookies();
          status.textContent = "Saved. Analytics cookies are switched off.";
        }
      });
    }
  });
})();