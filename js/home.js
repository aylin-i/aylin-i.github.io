const controlPanel = document.querySelector("#control-panel");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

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
    if (mode !== "journey" || reducedMotion.matches) return;

    event.preventDefault();
    controlPanel.classList.add("is-jumping");

    // Let the CRT transition finish before opening the first journey scene.
    window.setTimeout(() => window.location.assign(choice.href), 600);
  });
});
