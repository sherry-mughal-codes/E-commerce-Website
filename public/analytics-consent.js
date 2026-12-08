(() => {
  if (window.location.pathname.startsWith("/admin")) return;
  const apiBase = document.querySelector('meta[name="store-api-base"]')?.content || "/api";
  let measurementId = "";
  let started = false;
  function installAnalytics() {
    if (started || !measurementId || localStorage.getItem("analytics-consent") !== "accepted") return;
    started = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    const script = document.createElement("script");
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`;
    document.head.appendChild(script);
    window.gtag("js", new Date());
    window.gtag("config", measurementId);
  }
  function showConsent() {
    if (localStorage.getItem("analytics-consent")) return;
    const banner = document.createElement("aside");
    banner.className = "analytics-consent";
    banner.setAttribute("aria-label", "Analytics cookie settings");
    banner.innerHTML = '<div><strong>Cookie preferences</strong><p>Accept analytics cookies to help us understand store visits and improve your experience. Analytics starts only when configured by the store.</p></div><div class="analytics-consent-actions"><button type="button" data-consent="off">Essential only</button><button type="button" data-consent="on">Accept cookies</button></div>';
    banner.addEventListener("click", (event) => {
      const button = event.target.closest("button[data-consent]");
      if (!button) return;
      localStorage.setItem("analytics-consent", button.dataset.consent === "on" ? "accepted" : "rejected");
      banner.remove();
      installAnalytics();
    });
    document.body.appendChild(banner);
  }
  fetch(`${apiBase.replace(/\/+$/, "")}/site-settings/`, { credentials: "include" })
    .then((response) => response.ok ? response.json() : null)
    .then((result) => { measurementId = result?.data?.ga_measurement_id || ""; installAnalytics(); showConsent(); })
    .catch(() => {});
})();
