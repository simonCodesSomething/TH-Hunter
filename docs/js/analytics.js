// Set the TH Hunter WEBSITE measurement ID only after configuring analytics
// consent/privacy for the website. No Google requests are made while blank.
(() => {
  const MEASUREMENT_ID = "";
  if (!/^G-[A-Z0-9]+$/.test(MEASUREMENT_ID)) return;
  // Tracking remains opt-in: the site must set this only after valid consent.
  // Do not hardcode an affirmative consent value or reuse an Android app ID.
  if (window.TH_HUNTER_ANALYTICS_CONSENT !== true) return;
  window.dataLayer = window.dataLayer || [];
  function gtag(){window.dataLayer.push(arguments);}
  window.gtag = gtag;
  gtag("js", new Date());
  gtag("config", MEASUREMENT_ID);
  const script = document.createElement("script");
  script.async = true;
  script.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(MEASUREMENT_ID);
  document.head.appendChild(script);
  document.querySelectorAll(".play-link").forEach(link => {
    link.addEventListener("click", () => {
      gtag("event", "google_play_click", {source: link.dataset.cta || "unknown", transport_type: "beacon"});
    });
  });
})();
