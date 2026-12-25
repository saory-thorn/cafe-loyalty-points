(() => {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const revealSelector = [
    "main > section", ".section-heading", ".hero-copy > *", ".hero-visual",
    ".product-card", ".step-card", ".testimonial-grid blockquote", ".membership-panel",
    ".page-intro", ".about-hero > *", ".mission-layout > *", ".lookup-card",
    ".member-card", ".rewards-member-card", ".reward-card", ".login-card",
    ".confirmation-card", ".dashboard-welcome", ".stats-grid", ".dashboard-grid > *",
    ".dashboard-toolbar", ".dash-card"
  ].join(",");
  const pointsSelector = "#member-balance, .member-balance strong > b, .reward-balance strong, .point-balance strong, .customer-points-banner > strong";

  const animatePoints = (element) => {
    if (reducedMotion || element.dataset.counted) return;
    const match = element.textContent.trim().match(/^([+-]?[\d,]+)([\s\S]*)$/);
    if (!match) return;
    const target = Number(match[1].replace(/,/g, ""));
    if (!Number.isFinite(target) || target <= 0) return;
    element.dataset.counted = "true";
    const suffix = match[2];
    const separateSuffix = element.querySelector(":scope > small");
    const startedAt = performance.now();
    const duration = 650;
    const update = (now) => {
      const progress = Math.min((now - startedAt) / duration, 1);
      const eased = 1 - (1 - progress) ** 3;
      const value = Math.round(target * eased).toLocaleString();
      if (separateSuffix && element.firstChild?.nodeType === Node.TEXT_NODE) {
        element.firstChild.nodeValue = value;
      } else {
        element.textContent = `${value}${suffix}`;
      }
      if (progress < 1) requestAnimationFrame(update);
    };
    requestAnimationFrame(update);
  };

  const initialize = () => {
    const header = document.querySelector(".site-header");
    const updateHeader = () => header?.classList.toggle("is-scrolled", window.scrollY > 8);
    updateHeader();
    window.addEventListener("scroll", updateHeader, { passive: true });

    if (reducedMotion) return;
    document.body.classList.add("page-enter");
    if (!("IntersectionObserver" in window)) return;

    const revealed = new WeakSet();
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        entry.target.querySelectorAll(pointsSelector).forEach(animatePoints);
        if (entry.target.matches(pointsSelector)) animatePoints(entry.target);
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -35px 0px" });

    const scan = (root) => {
      if (root instanceof Element && root.matches(revealSelector) && !revealed.has(root)) {
        revealed.add(root);
        root.classList.add("reveal-item");
        root.style.setProperty("--reveal-delay", `${(document.querySelectorAll(".reveal-item").length % 5) * 55}ms`);
        observer.observe(root);
      }
      if (root.querySelectorAll) {
        root.querySelectorAll(revealSelector).forEach((element) => {
          if (revealed.has(element)) return;
          revealed.add(element);
          element.classList.add("reveal-item");
          element.style.setProperty("--reveal-delay", `${(document.querySelectorAll(".reveal-item").length % 5) * 55}ms`);
          observer.observe(element);
        });
      }
    };

    scan(document.body);
    const mutations = new MutationObserver((records) => {
      records.forEach((record) => record.addedNodes.forEach((node) => {
        if (node instanceof Element) scan(node);
      }));
    });
    mutations.observe(document.body, { childList: true, subtree: true });
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initialize, { once: true });
  } else {
    initialize();
  }
})();
