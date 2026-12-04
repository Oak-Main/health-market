(() => {
  const id = "G-J0DNS1H8NK";
  const disabled = "ga-disable-" + id;
  const key = "subsidydropoff:analytics-consent:v1";
  // Proposed preference lifetime, in milliseconds.
  const lifetime = 180 * 24 * 60 * 60 * 1000;
  const panel = document.getElementById("analytics-consent");
  const settings = document.getElementById("cookie-settings");
  if (!panel || !settings || settings.hasAttribute("aria-expanded")) return;

  window[disabled] = true;
  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  gtag("consent", "default", {
    analytics_storage: "denied",
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
  });

  let temporaryChoice = null;
  let requested = false;
  let loaded = false;
  let configured = false;
  let openedFromSettings = false;
  let dismissed = false;

  function valid(record) {
    const now = Date.now();
    return record?.version === 1 &&
      Object.keys(record).length === 3 &&
      (record.analytics === "granted" || record.analytics === "denied") &&
      Number.isSafeInteger(record.updatedAt) && record.updatedAt > 0 &&
      record.updatedAt <= now && now - record.updatedAt < lifetime;
  }

  function currentChoice() {
    if (valid(temporaryChoice)) return temporaryChoice;
    temporaryChoice = null;
    try {
      const record = JSON.parse(localStorage.getItem(key));
      return valid(record) ? record : null;
    } catch {
      return null;
    }
  }

  function clearGaCookies() {
    const paths = new Set(["/"]);
    const path = location.pathname;
    for (let i = path.indexOf("/", 1); i !== -1; i = path.indexOf("/", i + 1)) {
      paths.add(path.slice(0, i));
      paths.add(path.slice(0, i + 1));
    }
    paths.add(path);
    const hostname = location.hostname;
    const domains = new Set(["", "; Domain=" + hostname]);
    for (const site of ["subsidydropoff.com", "subsidy-dropoff.pages.dev"]) {
      if (hostname.endsWith("." + site)) domains.add("; Domain=" + site);
    }
    for (const cookie of document.cookie.split(";")) {
      const name = cookie.split("=", 1)[0].trim();
      if (name !== "_ga" && !name.startsWith("_ga_")) continue;
      for (const cookiePath of paths) {
        for (const domain of domains) {
          document.cookie = name + "=; Max-Age=0; Path=" + cookiePath + domain;
        }
      }
    }
  }

  function showPanel(visible) {
    const restoreFocus = !visible && panel.contains(document.activeElement);
    panel.hidden = !visible;
    settings.setAttribute("aria-expanded", String(visible));
    if (restoreFocus) {
      const target = openedFromSettings ? settings : document.querySelector("main");
      target.focus({ preventScroll: !openedFromSettings });
    }
    if (!visible) openedFromSettings = false;
  }

  function apply(record) {
    if (record?.analytics !== "granted") {
      const wasEnabled = !window[disabled];
      window[disabled] = true;
      if (wasEnabled) gtag("consent", "update", { analytics_storage: "denied" });
      clearGaCookies();
    } else if (!requested) {
      requested = true;
      const loader = document.createElement("script");
      loader.async = true;
      loader.src = "https://www.googletagmanager.com/gtag/js?id=" + id;
      loader.addEventListener("load", () => {
        loaded = true;
        refresh();
      }, { once: true });
      document.head.append(loader);
    } else if (loaded && window[disabled]) {
      gtag("consent", "update", { analytics_storage: "granted" });
      window[disabled] = false;
      if (!configured) {
        configured = true;
        gtag("js", new Date());
        gtag("config", id);
      }
    }
    showPanel(openedFromSettings || (!record && !dismissed));
  }

  function refresh() {
    apply(currentChoice());
  }

  function choose(analytics) {
    const record = { version: 1, analytics, updatedAt: Date.now() };
    // Withdraw in this document before attempting storage.
    apply(record);
    showPanel(false);
    try {
      // A choice is persistent only if this document can use the storage channel.
      localStorage.getItem(key);
      localStorage.setItem(key, JSON.stringify(record));
      temporaryChoice = null;
    } catch {
      temporaryChoice = record;
      // If an old choice can still be removed, it must not win on navigation.
      try { localStorage.removeItem(key); } catch {}
    }
  }

  settings.addEventListener("click", () => {
    openedFromSettings = true;
    showPanel(true);
    document.getElementById("analytics-consent-title").focus();
  });
  panel.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    dismissed = true;
    showPanel(false);
  });
  document.getElementById("accept-analytics").addEventListener("click", () => choose("granted"));
  document.getElementById("reject-analytics").addEventListener("click", () => choose("denied"));
  window.addEventListener("storage", (event) => {
    if (event.key !== key && event.key !== null) return;
    try {
      if (event.storageArea !== localStorage) return;
    } catch {
      return;
    }
    temporaryChoice = null;
    refresh();
  });
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) refresh();
  });
  window.addEventListener("pageshow", refresh);
  refresh();
})();
