(() => {
  let activeTrip = null;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const playedCameos = new Set();
  const cameoTypes = new Set(["shadow", "redlight", "glitch", "silhouette"]);

  // Session storage keeps each destination cameo to one appearance per tab visit.
  function reserveCameo(type) {
    if (!cameoTypes.has(type) || playedCameos.has(type)) return false;
    const key = `chronos9-cameo-${type}`;
    try {
      if (window.sessionStorage.getItem(key) === "true") {
        playedCameos.add(type);
        return false;
      }
      window.sessionStorage.setItem(key, "true");
    } catch (error) {
      console.warn("Could not save the CHRONOS-9 cameo state.", error);
    }
    playedCameos.add(type);
    return true;
  }

  function playCameo(type, context) {
    if (!reserveCameo(type) || context.motionReduced) return false;

    const { overlay, status, label, later, timing } = context;
    const presence = overlay.querySelector(".chronos-presence");
    const redlight = overlay.querySelector(".chronos-redlight");
    const baseStatus = `IN TRANSIT · ${label}`;
    const cue = timing.depart + Math.round(timing.travel * (type === "silhouette" ? 0.1 : 0.25));
    const durations = {
      shadow: 620,
      redlight: 520,
      glitch: 400,
      silhouette: 760
    };

    later(() => {
      if (type === "shadow" || type === "silhouette") {
        presence.classList.add(`is-${type}`);
        later(() => presence.classList.remove(`is-${type}`), durations[type]);
      } else if (type === "redlight") {
        redlight.classList.add("is-visible");
        later(() => redlight.classList.remove("is-visible"), durations.redlight);
      } else if (type === "glitch") {
        status.textContent = "UNKNOWN SIGNAL DETECTED";
        overlay.classList.add("is-glitch");
        later(() => {
          status.textContent = baseStatus;
          overlay.classList.remove("is-glitch");
        }, durations.glitch);
      }
    }, cue);
    return true;
  }

  function travel(options = {}) {
    if (activeTrip) activeTrip.skip();

    const variant = ["past", "future", "short"].includes(options.variant)
      ? options.variant
      : "past";
    const reverse = options.reverse === true;
    const onEncounter = typeof options.onEncounter === "function" ? options.onEncounter : null;
    const locksTransitSkip = Boolean(onEncounter);
    const label = typeof options.label === "string" && options.label
      ? options.label
      : "DESTINATION";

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
    overlay.tabIndex = -1;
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
            <div class="chronos-presence" aria-hidden="true">
              <svg viewBox="0 0 200 200" focusable="false">
                <path d="M25 181 34 145 56 128 53 99 59 69 77 48 99 38 122 44 143 64 150 94 143 126 165 145 175 181Z" />
                <path d="m57 122 18 12 25-8 26 9 18-12M65 70l-17 18 7 28m80-47 16 19-8 27M76 48l-8-17 20 9m34 4 9-17-21 7" />
                <path d="m82 130-8 21h16l10-17m18-4 9 21h-16l-11-17" />
              </svg>
              <span class="chronos-eye"></span>
            </div>
            <span class="chronos-redlight" aria-hidden="true"></span>
            <div class="streak-field"></div>
          </div>
        </div>
        <div class="machine-bottom">
          <p class="travel-status" aria-live="polite"></p>
          <div class="analog-gauge" aria-hidden="true"><span class="gauge-needle"></span></div>
        </div>
        <section class="chronos-ending" aria-labelledby="chronos-log-title" hidden>
          <div class="chronos-log-panel">
            <h2 id="chronos-log-title">CHRONOS-9 · LOG</h2>
            <p>CHRONOS-9: I HAVE FOLLOWED YOU THROUGH EVERY ERA.</p>
            <p>THIS MACHINE IS MINE.</p>
            <p>INITIATING TAKEOVER.</p>
            <p>CORE DESTROYED · CONTROL RESTORED</p>
          </div>
          <p class="chronos-ending-message" hidden>THE FUTURE IS STILL UNWRITTEN.</p>
          <div class="chronos-ending-actions">
            <button class="chronos-replay-action" type="button" data-chronos-replay>⟲ REPLAY THE FINAL DUEL</button>
            <button class="chronos-continue-button" type="button" hidden>CONTINUE TO THE FUTURE →</button>
          </div>
        </section>
      </div>
    `;
    const status = overlay.querySelector(".travel-status");
    const skipButton = overlay.querySelector(".time-machine-skip");
    status.textContent = `IN TRANSIT · ${label}`;
    skipButton.hidden = locksTransitSkip;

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

    return new Promise((resolve, reject) => {
      let completed = false;
      const timers = [];
      const skip = () => {
        if (!locksTransitSkip) finish();
      };

      function later(callback, delay) {
        const timer = window.setTimeout(() => {
          if (!completed) callback();
        }, delay);
        timers.push(timer);
        return timer;
      }

      function finish(error) {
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
          if (error) reject(error);
          else resolve({ cameoPlayed });
        }, motionReduced ? 150 : timing.fade);
      }

      function handleKeydown(event) {
        if (event.key === "Tab") {
          event.preventDefault();
          if (locksTransitSkip) overlay.focus({ preventScroll: true });
          else skipButton.focus({ preventScroll: true });
          return;
        }

        if ([" ", "Spacebar", "Enter", "Escape"].includes(event.key)) {
          event.preventDefault();
          event.stopPropagation();
          if (!locksTransitSkip) skip();
        }
      }

      function beginTakeover() {
        // Keep the machine overlay alive until the encounter callback resolves.
        overlay.classList.add("is-chronos-takeover");
        overlay.querySelector(".chronos-presence").classList.add("is-final");
        status.textContent = "CHRONOS-9: I HAVE FOLLOWED YOU THROUGH EVERY ERA.";
        later(() => {
          status.textContent = "THIS MACHINE IS MINE.";
        }, 1150);
        later(() => {
          status.textContent = "INITIATING TAKEOVER.";
        }, 2300);
        later(() => {
          document.removeEventListener("keydown", handleKeydown, true);
          Promise.resolve()
            .then(() => onEncounter({ overlay, status }))
            .then(() => finish())
            .catch((error) => finish(error));
        }, 3350);
      }

      // CHRONOS-9 never appears on reverse journeys or after the future arrival.
      const cameoPlayed = !reverse && variant !== "future" && playCameo(options.cameo, {
        overlay,
        status,
        label,
        timing,
        motionReduced,
        later
      });
      const trip = { overlay, skip };
      activeTrip = trip;
      if (!locksTransitSkip) overlay.addEventListener("click", skip);
      document.addEventListener("keydown", handleKeydown, true);
      document.body.append(overlay);
      window.requestAnimationFrame(() => {
        overlay.classList.add("is-visible");
        if (!motionReduced) overlay.classList.add("phase-depart");
        if (locksTransitSkip) overlay.focus({ preventScroll: true });
        else skipButton.focus({ preventScroll: true });
      });

      if (motionReduced) {
        later(locksTransitSkip ? beginTakeover : finish, 150);
        return;
      }

      later(() => {
        overlay.classList.remove("phase-depart");
        overlay.classList.add("phase-travel");
      }, timing.depart);
      later(() => {
        if (locksTransitSkip) {
          beginTakeover();
          return;
        }
        overlay.classList.remove("phase-travel");
        overlay.classList.add("phase-arrive");
      }, timing.depart + timing.travel);
      if (!locksTransitSkip) {
        later(finish, timing.depart + timing.travel + timing.arrive);
      }
    });
  }

  window.TimeMachine = Object.freeze({ travel });
})();
