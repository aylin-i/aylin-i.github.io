const sectors = Array.from(document.querySelectorAll(".mission-page .sector"));
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

if (reducedMotion.matches || !("IntersectionObserver" in window)) {
  sectors.forEach((sector) => sector.classList.add("is-visible"));
} else {
  // Reveal each archive panel once as it enters the viewport.
  document.documentElement.classList.add("about-reveal-ready");

  const observer = new IntersectionObserver((entries, currentObserver) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        currentObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.08 });

  sectors.forEach((sector) => observer.observe(sector));
}
