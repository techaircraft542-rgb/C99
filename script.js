// Replicated Arena365 interactions: reveal animations and attribution query forwarding.
document.addEventListener("DOMContentLoaded", () => {
  document.body.classList.remove("no-js");

  const BASE_SIGNUP_URL = "https://chaska99.com/?action=joinnow&utm_source=meta&utm_medium=cpc&utm_campaign=bmc";
  const TRACKED_PARAMS = [
    "provider",
    "parentProvider",
    "campaignTag",
    "utm_source",
    "utm_medium",
    "utm_campaign",
    "utm_content",
    "click_id",
    "asc_click",
    "ref",
  ];
  const DEFAULT_PARAMS = {
    provider: "ryan-dc",
    utm_source: "ryan-dc",
    utm_medium: "meta",
    utm_campaign: "sports-acq",
  };

  function buildSignupUrl(search) {
    const incoming = new URLSearchParams(search);
    const target = new URL(BASE_SIGNUP_URL);
    const hasTrackedParam = TRACKED_PARAMS.some((key) => incoming.has(key)) || incoming.has("clickid");
    const fallback = hasTrackedParam ? {} : DEFAULT_PARAMS;

    TRACKED_PARAMS.forEach((key) => {
      const val = incoming.get(key) || fallback[key];
      if (val) {
        target.searchParams.set(key, val);
      } else if (key === "click_id") {
        const altClickId = incoming.get("clickid");
        if (altClickId) target.searchParams.set("click_id", altClickId);
      }
    });

    return target.toString();
  }

  // Scroll-in reveal animation
  const reveals = Array.from(document.querySelectorAll(".reveal"));
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-in");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.05 }
    );

    reveals.forEach((el, i) => {
      el.style.transitionDelay = `${(i % 4) * 80}ms`;
      observer.observe(el);
    });
  } else {
    reveals.forEach((el) => el.classList.add("is-in"));
  }

  // CTA link attribution & slow-navigation feedback
  const ctaLink = document.querySelector('[data-cta="hero"]');
  const ctaStatus = document.querySelector(".cta-status");
  if (!ctaLink) return;

  ctaLink.href = buildSignupUrl(window.location.search);

  let isNavigating = false;
  let retryTimer = null;

  ctaLink.addEventListener("click", (e) => {
    if (isNavigating) {
      e.preventDefault();
      return;
    }

    ctaLink.href = buildSignupUrl(window.location.search);

    if (typeof window.fbq === "function") {
      window.fbq("track", "Lead");
    }
    if (typeof window.gtag === "function") {
      window.gtag("event", "cta_click", { location: "hero", destination: ctaLink.href });
    }

    if (e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
      isNavigating = true;
      ctaLink.setAttribute("aria-disabled", "true");
      if (ctaStatus) ctaStatus.textContent = "";

      retryTimer = window.setTimeout(() => {
        if (document.visibilityState === "visible") {
          isNavigating = false;
          ctaLink.removeAttribute("aria-disabled");
          if (ctaStatus) {
            ctaStatus.textContent = "Still here? The page may be slow. Tap again to retry.";
          }
        }
      }, 6000);
    }
  });

  window.addEventListener("pageshow", (e) => {
    if (e.persisted) {
      isNavigating = false;
      ctaLink.removeAttribute("aria-disabled");
      if (retryTimer) window.clearTimeout(retryTimer);
    }
  });
});
