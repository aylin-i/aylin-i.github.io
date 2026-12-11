const projectGrid = document.querySelector(".project-grid");
const projectCards = Array.from(document.querySelectorAll(".project-card"));
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function revealCardsOnScroll() {
  if (reduceMotion || typeof IntersectionObserver === "undefined") {
    projectCards.forEach((card) => card.classList.add("is-visible"));
    return;
  }

  document.documentElement.classList.add("projects-reveal-ready");
  const observer = new IntersectionObserver((entries, currentObserver) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        currentObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });

  projectCards.forEach((card) => observer.observe(card));
}

// Keep the two details in each card mutually exclusive and expose their state to assistive technology.
function toggleProjectDetail(event) {
  const clickedButton = event.target.closest(".project-toggle");
  if (!clickedButton) {
    return;
  }

  const card = clickedButton.closest(".project-card");
  const shouldOpen = clickedButton.getAttribute("aria-expanded") !== "true";

  card.querySelectorAll(".project-toggle").forEach((button) => {
    const isOpen = button === clickedButton && shouldOpen;
    const panel = document.getElementById(button.getAttribute("aria-controls"));
    button.setAttribute("aria-expanded", String(isOpen));
    panel.setAttribute("aria-hidden", String(!isOpen));
    panel.classList.toggle("is-open", isOpen);
  });
}

projectGrid.addEventListener("click", toggleProjectDetail);
revealCardsOnScroll();
