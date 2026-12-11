const controlPanel = document.querySelector("#control-panel");
const crtScreen = document.querySelector("#crt-screen");
const warningMessage = document.querySelector("#antagonist-message");
const needle = document.querySelector("#gauge-needle");
const readout = document.querySelector("#destination-readout");
const destinations = Array.from(document.querySelectorAll(".destination-switch"));
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

const setDestination = (destination) => {
  needle.style.setProperty("--needle-angle", `${destination.dataset.angle}deg`);
  readout.textContent = `DEST: ${destination.dataset.destination} · COORD ${destination.dataset.coordinate}`;
};

const origin = destinations.find((destination) => destination.dataset.destination === "ORIGIN");
setDestination(origin);

destinations.forEach((destination) => {
  destination.addEventListener("mouseenter", () => setDestination(destination));
  destination.addEventListener("focus", () => setDestination(destination));

  destination.addEventListener("mouseleave", () => {
    const focusedDestination = destinations.find((item) => item === document.activeElement);
    setDestination(focusedDestination || origin);
  });

  destination.addEventListener("blur", () => {
    const hoveredDestination = destinations.find((item) => item.matches(":hover"));
    setDestination(hoveredDestination || origin);
  });

  destination.addEventListener("click", (event) => {
    const keepsCurrentTab = event.button === 0
      && !event.metaKey
      && !event.ctrlKey
      && !event.shiftKey
      && !event.altKey;

    if (!keepsCurrentTab || reducedMotion.matches) {
      return;
    }

    event.preventDefault();
    controlPanel.classList.add("is-jumping");

    // Let the CRT flicker finish before following the selected destination.
    window.setTimeout(() => {
      window.location.assign(destination.href);
    }, 600);
  });
});

const warningText = "⚠ CHRONOS-9: UNAUTHORIZED ACCESS DETECTED… TAKING CONTROL OF THE MACHINE";
const warningHasPlayed = sessionStorage.getItem("timeArchiveAyl1nWarning") === "true";

const showAntagonistWarning = () => {
  controlPanel.classList.add("ai-detected");

  if (warningHasPlayed || reducedMotion.matches) {
    warningMessage.textContent = warningText;
    return;
  }

  // Store the visit marker so returning to Home does not replay the typing.
  sessionStorage.setItem("timeArchiveAyl1nWarning", "true");

  let character = 0;
  const typeNextCharacter = () => {
    character += 1;
    warningMessage.textContent = warningText.slice(0, character);

    if (character < warningText.length) {
      window.setTimeout(typeNextCharacter, 32);
    }
  };

  typeNextCharacter();
};

window.setTimeout(showAntagonistWarning, 3000);
