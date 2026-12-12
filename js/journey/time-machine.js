(() => {
  let activeTrip = null;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  // Hook for future CHRONOS-9 cameos; intentionally inert for now.
  function playCameo(type) {
    void type;
  }

  function travel(options = {}) {
    if (activeTrip) activeTrip.skip();

    const variant = ["past", "future", "short"].includes(options.variant)
      ? options.variant
      : "past";
    const reverse = options.reverse === true;
    const label = typeof options.label === "string" && options.label
      ? options.label
      : "DESTINATION";
    const cameo = options.cameo;
    if (cameo) playCameo(cameo);

    const timing = variant === "short"
      ? { depart: 200, travel: 620, arrive: 200, fade: 80 }
      : { depart: 300, travel: 900, arrive: 300, fade: 100 };
    const motionReduced = reducedMotion.matches;
    const previousFocus = document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null;

    const overlay = document.createElement("div");
    overlay.className = `time-machine-overlay variant-${variant}${reverse ? " is-reverse" : ""}`;
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("aria-label", "Time travel in progress");
    overlay.innerHTML = `
      <div class="time-machine-wall">
        <div class="time-machine-header">
          <span>TIME ARCHIVE · TRANSIT SYSTEM</span>
          <button class="time-machine-skip" type="button">SKIP · ✕</button>
        </div>
        <div class="porthole-rim" aria-hidden="true">
          <i class="porthole-rivet"></i>
          <i class="porthole-rivet"></i>
          <i class="porthole-rivet"></i>
          <i class="porthole-rivet"></i>
          <div class="porthole-glass">
            <div class="streak-field"></div>
          </div>
        </div>
        <div class="machine-bottom">
          <p class="travel-status" aria-live="polite"></p>
          <div class="analog-gauge" aria-hidden="true"><span class="gauge-needle"></span></div>
        </div>
      </div>
    `;
    overlay.querySelector(".travel-status").textContent = `IN TRANSIT · ${label}`;

    // Keep a lightweight pool of independently animated streaks in either direction.
    if (!motionReduced) {
      const streakField = overlay.querySelector(".streak-field");
      const travelDuration = timing.travel;
      const radialDistance = `${Math.ceil(Math.hypot(window.innerWidth, window.innerHeight) * 0.7)}px`;
      for (let index = 0; index < 50; index += 1) {
        const streak = document.createElement("span");
        const near = index < 14 || Math.random() < 0.12;
        const duration = travelDuration * (near ? 0.55 + Math.random() * 0.65 : 0.7 + Math.random() * 1.1);
        streak.className = variant === "future"
          ? "light-streak light-streak-outward"
          : "light-streak";
        streak.style.setProperty("--streak-top", `${Math.random() * 100}%`);
        streak.style.setProperty("--streak-length", variant === "future"
          ? `${near ? 24 + Math.random() * 48 : 10 + Math.random() * 28}px`
          : `${near ? 30 + Math.random() * 45 : 10 + Math.random() * 32}%`);
        streak.style.setProperty("--streak-duration", `${duration}ms`);
        streak.style.setProperty("--streak-delay", `${-Math.random() * duration}ms`);
        streak.style.setProperty("--streak-brightness", `${near ? 0.72 + Math.random() * 0.28 : 0.22 + Math.random() * 0.45}`);
        streak.style.setProperty("--streak-thickness", `${near ? 1.5 + Math.random() * 1.3 : 0.7 + Math.random() * 0.8}px`);
        streak.style.setProperty("--streak-glow", `${near ? 7 + Math.random() * 6 : 2 + Math.random() * 4}px`);
        streak.style.setProperty("--streak-travel", `${window.innerWidth + 160}px`);
        streak.style.setProperty("--streak-angle", `${Math.random() * 360}deg`);
        streak.style.setProperty("--streak-distance", radialDistance);
        streakField.append(streak);
      }
    }

    return new Promise((resolve) => {
      let completed = false;
      const timers = [];
      const skip = () => finish();

      function finish() {
        if (completed) return;
        completed = true;
        timers.forEach((timer) => window.clearTimeout(timer));
        document.removeEventListener("keydown", handleKeydown, true);
        overlay.classList.add("is-fading");

        window.setTimeout(() => {
          overlay.remove();
          if (activeTrip?.overlay === overlay) {
            activeTrip = null;
            if (previousFocus?.isConnected) previousFocus.focus({ preventScroll: true });
          }
          resolve();
        }, motionReduced ? 150 : timing.fade);
      }

      function handleKeydown(event) {
        if (event.key === "Tab") {
          event.preventDefault();
          overlay.querySelector(".time-machine-skip").focus({ preventScroll: true });
          return;
        }

        if ([" ", "Spacebar", "Enter", "Escape"].includes(event.key)) {
          event.preventDefault();
          event.stopPropagation();
          skip();
        }
      }

      const trip = { overlay, skip };
      activeTrip = trip;
      overlay.addEventListener("click", skip);
      document.addEventListener("keydown", handleKeydown, true);
      document.body.append(overlay);
      window.requestAnimationFrame(() => {
        overlay.classList.add("is-visible");
        if (!motionReduced) overlay.classList.add("phase-depart");
        overlay.querySelector(".time-machine-skip").focus({ preventScroll: true });
      });

      if (motionReduced) {
        timers.push(window.setTimeout(finish, 150));
        return;
      }

      timers.push(window.setTimeout(() => {
        overlay.classList.remove("phase-depart");
        overlay.classList.add("phase-travel");
      }, timing.depart));
      timers.push(window.setTimeout(() => {
        overlay.classList.remove("phase-travel");
        overlay.classList.add("phase-arrive");
      }, timing.depart + timing.travel));
      timers.push(window.setTimeout(finish, timing.depart + timing.travel + timing.arrive));
    });
  }

  window.TimeMachine = Object.freeze({ travel });
})();
