const controlPanel = document.querySelector("#control-panel");
const homePage = document.querySelector(".home-modes");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

function showModeTransition() {
  homePage.classList.remove("is-mode-transitioning");
  void homePage.offsetWidth;
  homePage.classList.add("is-mode-transitioning");
  window.setTimeout(() => homePage.classList.remove("is-mode-transitioning"), 450);
}

document.querySelectorAll("[data-mode-choice]").forEach((choice) => {
  choice.addEventListener("click", (event) => {
    const isPrimaryClick = event.button === 0
      && !event.metaKey
      && !event.ctrlKey
      && !event.shiftKey
      && !event.altKey;
    if (!isPrimaryClick) return;

    const mode = choice.dataset.modeChoice;
    window.setTimeArchiveMode(mode);

    if (choice.dataset.modeAction === "switch-layout") {
      event.preventDefault();
      showModeTransition();
      return;
    }

    if (choice.dataset.modeAction === "depart" && !reducedMotion.matches) {
      event.preventDefault();
      controlPanel.classList.add("is-jumping");

      // Let the CRT transition finish before opening the first journey scene.
      window.setTimeout(() => window.location.assign(choice.href), 600);
    }
  });
});
