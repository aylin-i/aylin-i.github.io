const menuButton = document.querySelector(".menu-toggle");
const navigation = document.querySelector("#primary-navigation");
const modeButton = document.querySelector(".mode-switch");
const originLink = document.querySelector("[data-origin-link]");
const modeStorageKey = "ta-mode";
const currentPath = window.location.pathname.replace(/\\/g, "/").toLowerCase();
const isJourneyPage = /\/journey\//.test(currentPath);

function readMode() {
  try {
    return localStorage.getItem(modeStorageKey) === "journey" ? "journey" : "reading";
  } catch (error) {
    console.warn("Could not read the saved archive mode; using Reading Mode.", error);
    return "reading";
  }
}

function syncModeControls() {
  if (!modeButton || !originLink) return;
  const isJourney = currentMode === "journey";
  originLink.href = isJourney ? originLink.dataset.journeyHref : originLink.dataset.readingHref;
  modeButton.textContent = isJourney ? "◑ JOURNEY" : "◐ READING";
  modeButton.setAttribute("aria-pressed", String(isJourney));
}

let currentMode = isJourneyPage ? "journey" : readMode();
document.documentElement.dataset.mode = currentMode;

function setTimeArchiveMode(mode) {
  currentMode = mode === "journey" ? "journey" : "reading";
  document.documentElement.dataset.mode = currentMode;
  try {
    localStorage.setItem(modeStorageKey, currentMode);
  } catch (error) {
    console.warn("Could not save the selected archive mode.", error);
  }
  syncModeControls();
}

syncModeControls();
window.setTimeArchiveMode = setTimeArchiveMode;

if (menuButton && navigation) {
  document.documentElement.classList.add("js-enabled");

  const setMenuOpen = (isOpen) => {
    menuButton.setAttribute("aria-expanded", String(isOpen));
    navigation.classList.toggle("is-open", isOpen);
  };

  menuButton.addEventListener("click", () => {
    const isOpen = menuButton.getAttribute("aria-expanded") === "true";
    setMenuOpen(!isOpen);
  });

  navigation.addEventListener("click", (event) => {
    if (event.target instanceof HTMLAnchorElement || event.target.closest(".mode-switch")) {
      setMenuOpen(false);
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      setMenuOpen(false);
      menuButton.focus();
    }
  });
}

if (modeButton && originLink) {
  modeButton.addEventListener("click", () => {
    const nextMode = currentMode === "reading" ? "journey" : "reading";
    setTimeArchiveMode(nextMode);

    const isReadingOrigin = /\/pages\/about\.html$/.test(currentPath);
    if (isReadingOrigin || isJourneyPage) {
      window.location.assign(originLink.href);
    }
  });
}
