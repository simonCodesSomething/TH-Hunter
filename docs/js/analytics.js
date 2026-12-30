(() => {
  const MEASUREMENT_ID = "G-V116B91T0X";
  const PREFERENCE_KEY = "th_hunter_website_analytics_v1";
  const COOKIE_PREFIX = "th_hunter";
  const COOKIE_PATH = new URL(".", window.location.href).pathname;
  const disableKey = "ga-disable-" + MEASUREMENT_ID;
  const panel = document.getElementById("analytics-preferences");
  const accept = document.getElementById("analytics-accept");
  const decline = document.getElementById("analytics-decline");
  const settings = document.getElementById("analytics-settings");
  if (!panel || !accept || !decline || !settings) return;

  let active = false;
  let preference = null;
  try { preference = localStorage.getItem(PREFERENCE_KEY); } catch {}
  const save = value => {
    preference = value;
    try { localStorage.setItem(PREFERENCE_KEY, value); } catch {}
  };
  window[disableKey] = preference !== "accepted";

  function startAnalytics() {
    if (active || preference !== "accepted") return;
    active = true;
    window[disableKey] = false;
    window.dataLayer = window.dataLayer || [];
    function gtag(){ window.dataLayer.push(arguments); }
    window.gtag = gtag;
    // Basic consent mode: the tag is loaded only after affirmative consent.
    gtag("consent", "default", {
      analytics_storage: "denied", ad_storage: "denied",
      ad_user_data: "denied", ad_personalization: "denied"
    });
    gtag("consent", "update", {analytics_storage: "granted"});
    gtag("js", new Date());
    gtag("config", MEASUREMENT_ID, {
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      cookie_prefix: COOKIE_PREFIX,
      cookie_path: COOKIE_PATH,
      cookie_domain: "none"
    });
    const script = document.createElement("script");
    script.async = true;
    script.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(MEASUREMENT_ID);
    document.head.appendChild(script);
  }
  function clearAnalyticsCookies() {
    // Delete only TH Hunter's prefixed analytics cookies, never other sites' cookies.
    document.cookie.split(";").forEach(item => {
      const name = item.split("=")[0].trim();
      if (name.startsWith(COOKIE_PREFIX + "_ga")) {
        document.cookie = name + "=; Max-Age=0; Path=" + COOKIE_PATH;
      }
    });
  }

  let openedFromSettings = false;
  const show = () => { panel.hidden = false; };
  const hide = () => { panel.hidden = true; };
  accept.addEventListener("click", () => { save("accepted"); hide(); startAnalytics(); if (openedFromSettings) settings.focus({preventScroll:true}); });
  decline.addEventListener("click", () => {
    const wasActive = active;
    save("declined");
    window[disableKey] = true;
    clearAnalyticsCookies();
    hide();
    // Discard the running tag on withdrawal, while preserving the saved choice.
    if (wasActive) window.location.reload();
    else if (openedFromSettings) settings.focus({preventScroll:true});
  });
  settings.addEventListener("click", () => { openedFromSettings = true; show(); accept.focus(); });

  document.querySelectorAll(".play-link").forEach(link => {
    link.addEventListener("click", () => {
      if (preference !== "accepted" || !active || typeof window.gtag !== "function") return;
      window.gtag("event", "google_play_click", {
        cta_location: link.dataset.cta || "unknown",
        transport_type: "beacon"
      });
    });
  });

  const url = new URL(window.location.href);
  const openSettings = url.searchParams.get("analytics") === "preferences";
  if (openSettings) {
    url.searchParams.delete("analytics");
    history.replaceState(null, "", url.pathname + url.search + url.hash);
  }
  if (preference === "accepted") startAnalytics();
  if (openSettings || (preference !== "accepted" && preference !== "declined")) show();
})();
