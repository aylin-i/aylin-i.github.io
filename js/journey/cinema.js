(() => {
  const films = window.FILMS;
  const tvSeries = window.TV_SERIES;
  if (!Array.isArray(films) || !tvSeries) {
    throw new Error("Cinema data must load before the Cinema controller.");
  }

  const entries = [...films, tvSeries];
  const experience = document.querySelector("#cinema-experience");
  const screen = document.querySelector("#cinema-screen");
  const cinemaZone = document.querySelector("#interest-cinema");
  const sectorScene = document.querySelector("#sector-4");
  const filmStack = document.querySelector("#cinema-film-stack");
  const seatRows = document.querySelector("#cinema-seat-rows");
  const counter = document.querySelector("#cinema-counter");
  const progressFill = document.querySelector("#cinema-progress-fill");
  const announcement = document.querySelector("#cinema-announcement");
  const trailerLink = document.querySelector("[data-cinema-trailer]");
  const playButton = document.querySelector("[data-cinema-play]");
  const programme = document.querySelector("#cinema-programme");
  const programmeTitle = document.querySelector("#cinema-programme-title");
  const programmeList = document.querySelector("#cinema-programme-list");
  const sortSelect = document.querySelector("#cinema-sort");
  const filterButtons = Array.from(document.querySelectorAll("[data-cinema-filter]"));
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const duration = 6000;
  const focusableControls = ".cinema-screen, .cinema-control, .cinema-trailer, .cinema-programme-open, .cinema-filters button, .cinema-sort, .cinema-programme-close, .cinema-programme-entry";

  let currentIndex = 0;
  let sceneEnabled = false;
  let zoneVisible = false;
  let active = false;
  let userPaused = reducedMotion.matches;
  let pointerPaused = false;
  let controlFocused = false;
  let elapsed = 0;
  let lastFrame = 0;
  let animationFrame = 0;
  let currentFilter = "ALL";
  let displayedCard = null;

  function svgElement(tag, attributes = {}) {
    const element = document.createElementNS("http://www.w3.org/2000/svg", tag);
    Object.entries(attributes).forEach(([name, value]) => element.setAttribute(name, value));
    return element;
  }

  function appendMotifShape(svg, tag, attributes) {
    svg.append(svgElement(tag, attributes));
  }

  function createMotif(category) {
    const svg = svgElement("svg", {
      class: "cinema-film-motif",
      viewBox: "0 0 100 100",
      "aria-hidden": "true",
      focusable: "false"
    });

    if (category === "TIME TRAVEL") {
      [18, 30, 42].forEach((radius, index) => {
        appendMotifShape(svg, "circle", {
          cx: "50", cy: "50", r: String(radius), fill: "none",
          stroke: "currentColor", "stroke-width": index === 1 ? "0.8" : "0.45",
          "stroke-dasharray": index === 1 ? "72 18" : "108 22",
          opacity: String(0.9 - index * 0.2)
        });
      });
    } else if (category === "AI & MACHINES") {
      [20, 35, 50, 65, 80].forEach((position) => {
        appendMotifShape(svg, "path", {
          d: `M${position} 0V${position === 50 ? 27 : 39}h${position % 2 ? 12 : -12}v22h${position % 2 ? -12 : 12}V100`,
          fill: "none", stroke: "currentColor", "stroke-width": "0.45", opacity: "0.72"
        });
        appendMotifShape(svg, "circle", {
          cx: String(position), cy: position % 2 ? "39" : "61", r: "1.5",
          fill: "currentColor", opacity: "0.85"
        });
      });
      [28, 50, 72].forEach((y) => appendMotifShape(svg, "path", {
        d: `M0 ${y}H100`, fill: "none", stroke: "currentColor", "stroke-width": "0.35", opacity: "0.45"
      }));
    } else if (category === "SPACE") {
      const stars = svgElement("g", { class: "space-stars" });
      const horizon = svgElement("g", { class: "space-planet-arc" });
      for (let index = 0; index < 38; index += 1) {
        const x = (index * 37 + 13) % 100;
        const y = (index * 53 + 7) % 100;
        const radius = index % 7 === 0 ? 1 : 0.42;
        appendMotifShape(stars, "circle", {
          cx: String(x), cy: String(y), r: String(radius),
          fill: "currentColor", opacity: index % 3 === 0 ? "0.9" : "0.52"
        });
      }
      appendMotifShape(horizon, "path", {
        d: "M-8 70C17 35 45 34 71 59S106 86 110 37",
        fill: "none", stroke: "currentColor", "stroke-width": "0.9", opacity: "0.72"
      });
      appendMotifShape(horizon, "path", {
        d: "M8 83a42 42 0 0 0 84 0",
        fill: "none", stroke: "currentColor", "stroke-width": "0.5", opacity: "0.48"
      });
      svg.append(stars, horizon);
    } else if (category === "MIND & REALITY") {
      [
        "5,8 45,18 31,48", "95,8 57,20 68,47", "4,91 33,55 47,97",
        "96,92 69,54 53,98", "44,18 55,20 68,47 50,56 31,48",
        "31,48 50,56 33,55", "68,47 50,56 69,54"
      ].forEach((points, index) => appendMotifShape(svg, "polygon", {
        points, fill: index % 2 ? "currentColor" : "none",
        "fill-opacity": "0.08", stroke: "currentColor", "stroke-width": "0.55",
        opacity: String(0.45 + (index % 3) * 0.15)
      }));
    } else if (category === "DYSTOPIA") {
      appendMotifShape(svg, "path", {
        d: "M0 78H100M0 88H100", fill: "none", stroke: "currentColor",
        "stroke-width": "0.5", opacity: "0.5"
      });
      for (let index = 0; index < 23; index += 1) {
        const x = index * 5 - 4;
        const height = 13 + ((index * 17) % 43);
        appendMotifShape(svg, "path", {
          d: `M${x} 78V${78 - height}${index % 4 === 0 ? `h3v${height}` : ""}`,
          fill: "none", stroke: "currentColor",
          "stroke-width": index % 5 === 0 ? "0.8" : "0.42",
          opacity: index % 3 === 0 ? "0.75" : "0.42"
        });
        if (index % 3 === 0) {
          [0, 1].forEach((windowIndex) => appendMotifShape(svg, "rect", {
            class: "skyline-window",
            x: String(x + 1.1 + windowIndex * 1.3),
            y: String(76 - windowIndex * 7),
            width: "0.9",
            height: "2.2",
            fill: "currentColor",
            opacity: "0.3",
            style: `animation-delay:${(index * 137 + windowIndex * 420) % 2800}ms`
          }));
        }
      }
    } else if (category === "ALIENS") {
      appendMotifShape(svg, "path", {
        class: "alien-glow",
        d: "M50 14C69 12 84 25 82 43c-2 14-13 13-12 25 1 11-8 19-20 18-13-1-17-10-17-22 0-10-13-14-12-28 1-13 14-23 29-22Z",
        fill: "none", stroke: "currentColor", "stroke-width": "1.1", opacity: "0.82"
      });
      appendMotifShape(svg, "ellipse", {
        class: "alien-glow",
        cx: "50", cy: "50", rx: "22", ry: "34",
        fill: "none", stroke: "currentColor", "stroke-width": "0.5",
        "stroke-dasharray": "2 4", opacity: "0.6"
      });
      appendMotifShape(svg, "circle", {
        class: "alien-glow",
        cx: "50", cy: "50", r: "6",
        fill: "currentColor", "fill-opacity": "0.08",
        stroke: "currentColor", "stroke-width": "0.45", opacity: "0.6"
      });
    } else {
      const bands = svgElement("g", { class: "storm-bands" });
      [18, 34, 52, 70, 88].forEach((y, index) => appendMotifShape(bands, "path", {
        d: `M0 ${y}C18 ${y - 9 + index * 2} 31 ${y + 10} 50 ${y}S82 ${y - 8} 100 ${y + 2}`,
        fill: "none", stroke: "currentColor", "stroke-width": index === 2 ? "1" : "0.5",
        opacity: index === 2 ? "0.8" : "0.45"
      }));
      svg.append(bands);
    }

    return svg;
  }

  function categoryClass(category) {
    return category
      .toLowerCase()
      .replace(/\s*&\s*/g, "-")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
  }

  function createFilmCard(entry) {
    const card = document.createElement("article");
    card.className = `cinema-film-card theme-${categoryClass(entry.category)}`;
    // Keep auto-rotation silent to assistive technology; manual changes use the live region.
    card.setAttribute("aria-hidden", "true");
    card.append(createMotif(entry.category));

    const copy = document.createElement("div");
    copy.className = "film-card-copy";
    if (entry.type) {
      const type = document.createElement("p");
      type.className = "film-type";
      type.textContent = entry.type;
      copy.append(type);
    }

    const title = document.createElement("h2");
    title.className = "film-title";
    title.textContent = entry.title;
    const year = document.createElement("p");
    year.className = "film-year";
    year.textContent = entry.year;
    const category = document.createElement("p");
    category.className = "film-category";
    category.textContent = entry.category;
    copy.append(title, year, category);
    card.append(copy);
    return card;
  }

  function renderSeatRows() {
    seatRows.replaceChildren();
    [6, 8, 10, 12].forEach((count, rowIndex) => {
      const row = document.createElement("div");
      row.className = "cinema-seat-row";
      row.style.setProperty("--row-width", `${56 + rowIndex * 14}%`);
      for (let index = 0; index < count; index += 1) {
        const seat = document.createElement("span");
        seat.className = "cinema-seat";
        row.append(seat);
      }
      seatRows.append(row);
    });
  }

  function updateTrailerLink(entry) {
    const query = encodeURIComponent(`${entry.title} ${entry.year} official trailer`);
    trailerLink.href = `https://www.youtube.com/results?search_query=${query}`;
  }

  function updateCounter() {
    counter.textContent = `${String(currentIndex + 1).padStart(2, "0")} / ${String(entries.length).padStart(2, "0")}`;
  }

  function showFilm(index, isManual = false) {
    currentIndex = (index + entries.length) % entries.length;
    const entry = entries[currentIndex];
    const nextCard = createFilmCard(entry);
    filmStack.append(nextCard);

    if (displayedCard) {
      displayedCard.classList.remove("is-visible");
      displayedCard.classList.add("is-leaving");
      const oldCard = displayedCard;
      window.setTimeout(() => oldCard.remove(), reducedMotion.matches ? 0 : 850);
    }

    if (reducedMotion.matches) {
      nextCard.classList.add("is-visible");
    } else {
      window.requestAnimationFrame(() => nextCard.classList.add("is-visible"));
    }

    displayedCard = nextCard;
    updateCounter();
    updateTrailerLink(entry);
    elapsed = 0;
    progressFill.style.transform = "scaleX(0)";
    if (isManual) {
      announcement.textContent = `${entry.title} · ${entry.year} · ${entry.category}${entry.type ? ` · ${entry.type}` : ""}`;
    }
    syncPlayback();
  }

  function currentEntryIsSeries(entry) {
    return entry.type === "TV SERIES";
  }

  function renderProgramme() {
    const sortBy = sortSelect.value;
    const visibleEntries = entries
      .map((entry, index) => ({ entry, index }))
      .filter(({ entry }) => currentFilter === "ALL"
        || (currentFilter === "TV SERIES"
          ? currentEntryIsSeries(entry)
          : !currentEntryIsSeries(entry) && entry.category === currentFilter))
      .sort((left, right) => {
        if (sortBy === "year") {
          const yearDifference = Number.parseInt(left.entry.year, 10) - Number.parseInt(right.entry.year, 10);
          if (yearDifference) return yearDifference;
        }
        return left.entry.title.localeCompare(right.entry.title);
      });

    programmeList.replaceChildren();
    visibleEntries.forEach(({ entry, index }) => {
      const item = document.createElement("li");
      const button = document.createElement("button");
      button.type = "button";
      button.className = "cinema-programme-entry";
      button.setAttribute("aria-label", `${entry.title}, ${entry.year}, ${entry.category}${entry.type ? `, ${entry.type}` : ""}`);

      const title = document.createElement("span");
      title.className = "programme-title";
      title.textContent = entry.title;
      const year = document.createElement("span");
      year.className = "programme-year";
      year.textContent = entry.year;
      const category = document.createElement("span");
      category.className = "programme-category";
      category.textContent = entry.category;
      if (entry.type) {
        const type = document.createElement("span");
        type.className = "programme-type";
        type.textContent = entry.type;
        category.append(type);
      }

      button.append(title, year, category);
      button.addEventListener("click", () => {
        programme.close();
        showFilm(index, true);
      });
      item.append(button);
      programmeList.append(item);
    });
  }

  function updateProgrammeCount() {
    const label = `FULL PROGRAMME (${entries.length})`;
    document.querySelector(".cinema-programme-open").textContent = label;
    programmeTitle.textContent = label;
    renderProgramme();
  }

  function updatePlaybackButton() {
    playButton.textContent = userPaused ? "▶" : "⏸";
    playButton.setAttribute("aria-label", userPaused ? "Play playback" : "Pause playback");
    playButton.setAttribute("aria-pressed", String(!userPaused));
  }

  function canAutoPlay() {
    return active
      && !userPaused
      && !pointerPaused
      && !controlFocused
      && document.visibilityState === "visible";
  }

  function stopPlaybackLoop() {
    if (animationFrame) window.cancelAnimationFrame(animationFrame);
    animationFrame = 0;
    lastFrame = 0;
  }

  function playbackFrame(timestamp) {
    if (!canAutoPlay()) {
      stopPlaybackLoop();
      return;
    }

    if (!lastFrame) lastFrame = timestamp;
    elapsed += timestamp - lastFrame;
    lastFrame = timestamp;
    if (elapsed >= duration) {
      showFilm(currentIndex + 1);
    }
    progressFill.style.transform = `scaleX(${Math.min(elapsed / duration, 1)})`;
    animationFrame = window.requestAnimationFrame(playbackFrame);
  }

  function syncPlayback() {
    updatePlaybackButton();
    if (canAutoPlay()) {
      if (!animationFrame) animationFrame = window.requestAnimationFrame(playbackFrame);
    } else {
      stopPlaybackLoop();
    }
  }

  function isPauseSurface(target) {
    return target instanceof Element
      && Boolean(target.closest(".cinema-screen, .cinema-control, .cinema-trailer, .cinema-programme-open"));
  }

  function updateControlFocus() {
    window.requestAnimationFrame(() => {
      const focused = document.activeElement;
      controlFocused = focused instanceof HTMLElement
        && focused.matches(focusableControls);
      syncPlayback();
    });
  }

  experience.addEventListener("pointerover", (event) => {
    if (isPauseSurface(event.target)) {
      pointerPaused = true;
      syncPlayback();
    }
  });
  experience.addEventListener("pointerout", (event) => {
    if (isPauseSurface(event.target) && !isPauseSurface(event.relatedTarget)) {
      pointerPaused = false;
      syncPlayback();
    }
  });
  experience.addEventListener("focusin", updateControlFocus);
  experience.addEventListener("focusout", updateControlFocus);
  document.addEventListener("visibilitychange", syncPlayback);

  playButton.addEventListener("click", () => {
    userPaused = !userPaused;
    syncPlayback();
  });
  document.querySelector("[data-cinema-previous]").addEventListener("click", () => showFilm(currentIndex - 1, true));
  document.querySelector("[data-cinema-next]").addEventListener("click", () => showFilm(currentIndex + 1, true));
  screen.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      showFilm(currentIndex + (event.key === "ArrowLeft" ? -1 : 1), true);
    }
  });

  filterButtons.forEach((button) => {
    button.addEventListener("click", () => {
      currentFilter = button.dataset.cinemaFilter;
      filterButtons.forEach((filterButton) => {
        filterButton.setAttribute("aria-pressed", String(filterButton === button));
      });
      renderProgramme();
    });
  });
  sortSelect.addEventListener("change", renderProgramme);

  document.querySelector(".cinema-programme-open").addEventListener("click", () => {
    programme.showModal();
  });
  document.querySelector(".cinema-programme-close").addEventListener("click", () => programme.close());

  function syncZoneActivity() {
    active = sceneEnabled && zoneVisible;
    screen.classList.toggle("is-powered", active);
    syncPlayback();
  }

  function setActive(isActive) {
    sceneEnabled = isActive;
    syncZoneActivity();
  }

  const cinemaVisibility = new IntersectionObserver((observations) => {
    const observation = observations.find((entry) => entry.target === cinemaZone);
    if (!observation) return;
    zoneVisible = observation.isIntersecting && observation.intersectionRatio > 0;
    syncZoneActivity();
  }, { root: sectorScene, threshold: 0 });

  cinemaVisibility.observe(cinemaZone);

  reducedMotion.addEventListener?.("change", (event) => {
    if (event.matches) userPaused = true;
    syncPlayback();
  });

  updateProgrammeCount();
  renderSeatRows();
  showFilm(0);

  window.Cinema = { setActive };
})();
