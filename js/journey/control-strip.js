(() => {
  const strip = document.querySelector(".journey-control-strip");
  if (!strip) return;

  const menuButton = strip.querySelector(".menu-toggle");
  const navigation = strip.querySelector(".site-nav");
  let previousScrollY = window.scrollY;
  let scrollFrame = 0;
  let inTransit = false;

  function isJourneyMode() {
    return document.documentElement.dataset.mode === "journey";
  }

  function setVisible(visible) {
    if (!isJourneyMode()) {
      strip.classList.remove("is-hidden", "is-transitioning", "is-menu-open");
      return;
    }
    strip.classList.toggle("is-hidden", !visible);
  }

  function syncMenuState() {
    const isOpen = menuButton?.getAttribute("aria-expanded") === "true"
      && navigation?.classList.contains("is-open");
    strip.classList.toggle("is-menu-open", isOpen);
    if (isOpen) setVisible(true);
  }

  function syncTransitState() {
    inTransit = Boolean(document.querySelector(".time-machine-overlay"));
    strip.classList.toggle("is-transitioning", inTransit);
    if (inTransit) {
      setVisible(true);
      previousScrollY = window.scrollY;
    }
  }

  function updateScrollVisibility() {
    scrollFrame = 0;
    const currentScrollY = window.scrollY;
    const menuIsOpen = strip.classList.contains("is-menu-open");

    if (currentScrollY <= 18 || menuIsOpen || inTransit) {
      setVisible(true);
      previousScrollY = currentScrollY;
    } else if (currentScrollY > previousScrollY + 5) {
      setVisible(false);
      previousScrollY = currentScrollY;
    } else if (currentScrollY < previousScrollY - 5) {
      setVisible(true);
      previousScrollY = currentScrollY;
    }
  }

  function scheduleScrollUpdate() {
    if (scrollFrame) return;
    scrollFrame = window.requestAnimationFrame(updateScrollVisibility);
  }

  menuButton?.addEventListener("click", () => {
    window.requestAnimationFrame(syncMenuState);
  });
  navigation?.addEventListener("click", syncMenuState);
  document.addEventListener("click", (event) => {
    if (!(event.target instanceof Element) || !strip.classList.contains("is-menu-open")) return;
    if (!event.target.closest(".journey-index")) return;
    menuButton?.setAttribute("aria-expanded", "false");
    navigation?.classList.remove("is-open");
    strip.classList.remove("is-menu-open");
  });

  window.addEventListener("scroll", scheduleScrollUpdate, { passive: true });
  strip.addEventListener("focusin", () => setVisible(true));
  document.addEventListener("journey:scenechange", () => {
    previousScrollY = window.scrollY;
    setVisible(true);
  });

  if (navigation && "MutationObserver" in window) {
    new MutationObserver(syncMenuState).observe(navigation, {
      attributes: true,
      attributeFilter: ["class"]
    });
  }
  if ("MutationObserver" in window) {
    new MutationObserver(syncTransitState).observe(document.body, { childList: true });
    new MutationObserver(() => {
      previousScrollY = window.scrollY;
      if (isJourneyMode()) {
        setVisible(true);
        syncMenuState();
        syncTransitState();
      } else {
        setVisible(false);
      }
    }).observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-mode"]
    });
  }

  syncMenuState();
  syncTransitState();
})();
