(() => {
  const scenes = Array.from(document.querySelectorAll(".journey-experience .scene"));
  const sectorButtons = Array.from(document.querySelectorAll("[data-sector-target]"));
  const journeyExperience = document.querySelector("#journey-experience");
  const locationLabel = document.querySelector("#journey-location");
  const sectorNames = ["ORIGINS", "ACADEMIC DATABASE", "SKILLS", "INTERESTS"];
  let currentSector = 0;
  let transitionActive = false;

  function updateHud() {
    const sectorNumber = String(currentSector + 1).padStart(2, "0");
    locationLabel.textContent = `DESTINATION: ORIGIN · SECTOR ${sectorNumber} / 04 · ${sectorNames[currentSector]}`;

    sectorButtons.forEach((button, index) => {
      if (index === currentSector) {
        button.setAttribute("aria-current", "step");
      } else {
        button.removeAttribute("aria-current");
      }
    });
  }

  function showScene(index, focusHeading = true) {
    if (currentSector === 0 && index !== 0) {
      scenes[0].classList.remove("has-developed");
    }

    scenes.forEach((scene, sceneIndex) => {
      const isActive = sceneIndex === index;
      scene.classList.toggle("is-active", isActive);
      scene.setAttribute("aria-hidden", String(!isActive));
    });

    currentSector = index;
    updateHud();

    const scene = scenes[index];
    if (index === 0) {
      scene.classList.remove("has-developed");
      window.requestAnimationFrame(() => {
        if (scene.classList.contains("is-active")) scene.classList.add("has-developed");
      });
    }

    if (focusHeading) {
      scene.querySelector(".scene-label").focus({ preventScroll: true });
    }
  }

  async function goToSector(index) {
    if (
      !Number.isInteger(index)
      || transitionActive
      || index === currentSector
      || index < 0
      || index >= scenes.length
    ) return;

    transitionActive = true;
    journeyExperience.setAttribute("aria-busy", "true");
    try {
      await window.TimeMachine.travel({
        variant: "short",
        label: `SECTOR ${String(index + 1).padStart(2, "0")}`
      });
      showScene(index);
    } finally {
      transitionActive = false;
      journeyExperience.removeAttribute("aria-busy");
    }
  }

  async function travelToFuture() {
    if (transitionActive) return;

    transitionActive = true;
    journeyExperience.setAttribute("aria-busy", "true");
    try {
      await window.TimeMachine.travel({ variant: "future", label: "FUTURE" });
      window.location.assign("../pages/future.html");
    } finally {
      transitionActive = false;
      journeyExperience.removeAttribute("aria-busy");
    }
  }

  sectorButtons.forEach((button) => {
    button.addEventListener("click", () => {
      goToSector(Number(button.dataset.sectorTarget));
    });
  });

  document.querySelectorAll("[data-next-sector]").forEach((button) => {
    button.addEventListener("click", () => {
      goToSector(Number(button.dataset.nextSector));
    });
  });

  document.querySelector("[data-travel-future]").addEventListener("click", travelToFuture);

  async function initializeJourney() {
    if (window.location.hash === "#depart") {
      transitionActive = true;
      journeyExperience.setAttribute("aria-busy", "true");
      await window.TimeMachine.travel({ variant: "past", label: "ORIGIN" });
      transitionActive = false;
      journeyExperience.removeAttribute("aria-busy");
    }

    document.documentElement.classList.remove("is-departing");
    showScene(0, window.location.hash === "#depart");
  }

  initializeJourney();
})();
