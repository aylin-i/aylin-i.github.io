(() => {
  const categories = window.CATEGORIES;
  const films = window.FILMS;
  if (!Array.isArray(categories) || !Array.isArray(films)) {
    throw new Error("Cinema categories and films must load before the Cinema controller.");
  }

  const categoryById = new Map(categories.map((category) => [category.id, category]));
  const experience = document.querySelector("#cinema-experience");
  const cinemaZone = document.querySelector("#interest-cinema");
  const screen = document.querySelector("#cinema-screen");
  const screenTopline = document.querySelector("#cinema-screen-topline");
  const screenContent = document.querySelector("#cinema-screen-content");
  const categoryTabs = document.querySelector("#cinema-tabs");
  const seatRows = document.querySelector("#cinema-seat-rows");
  const infoLayer = document.querySelector("#cinema-info-layer");
  const infoPanel = document.querySelector("#cinema-info-panel");
  const infoCopy = document.querySelector("#cinema-info-copy");
  const infoClose = document.querySelector("#cinema-info-close");
  const infoBackdrop = document.querySelector("#cinema-info-backdrop");
  const infoPosition = document.querySelector("#cinema-info-position");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const motifCache = new Map();
  const motifImageCache = new Map();
  const infoDim = document.createElement("div");
  infoDim.className = "cinema-info-dim";
  infoDim.setAttribute("aria-hidden", "true");
  screen.insertBefore(infoDim, infoLayer);

  let selectedCategoryId = categories[0].id;
  let currentView = "screening";
  let currentFilm = null;
  let infoOpener = null;
  let viewTransitionTimer = 0;
  let archiveScrollTimer = 0;
  let screeningView = null;
  let archiveView = null;

  function updateBackgroundAnimations() {
    const active = cinemaZone.classList.contains("is-cinema-active");
    document.body.classList.toggle("cinema-archive-open", active && (currentView === "archive" || !!currentFilm));
  }

  // Keep each title's visual variation stable between renders.
  function hashTitle(title) {
    let hash = 2166136261;
    for (const character of title) {
      hash = Math.imul(hash ^ character.charCodeAt(0), 16777619);
    }
    return hash >>> 0;
  }

  function svgElement(tag, attributes = {}) {
    const element = document.createElementNS("http://www.w3.org/2000/svg", tag);
    Object.entries(attributes).forEach(([name, value]) => {
      element.setAttribute(name, String(value));
    });
    return element;
  }

  function addSvgElement(parent, tag, attributes = {}) {
    const element = svgElement(tag, attributes);
    parent.append(element);
    return element;
  }

  // Draw an original, deterministic abstract motif for the film's category.
  function createMotifSVG(film, category) {
    let seed = hashTitle(film.title);
    const random = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    const palette = category.palette;
    const titleHash = hashTitle(film.title);
    const accent = palette[1 + (titleHash % (palette.length - 1))];
    const highlight = category.motif === "unknown"
      ? palette[palette.length - 1]
      : palette[1 + ((titleHash >>> 5) % (palette.length - 1))];
    const svg = svgElement("svg", {
      xmlns: "http://www.w3.org/2000/svg",
      class: "cinema-motif-svg",
      viewBox: "0 0 320 240",
      preserveAspectRatio: "xMidYMid slice",
      "aria-hidden": "true",
      focusable: "false"
    });

    addSvgElement(svg, "rect", {
      width: 320,
      height: 240,
      fill: palette[0],
      opacity: 0.62
    });

    const composition = addSvgElement(svg, "g", {
      transform: `rotate(${Math.round(random() * 36 - 18)} 160 120)`
    });

    if (category.motif === "orbits") {
      for (let index = 0; index < 24; index += 1) {
        addSvgElement(composition, "circle", {
          class: "motif-star",
          cx: Math.round(random() * 320),
          cy: Math.round(random() * 240),
          r: (0.7 + random() * 2.2).toFixed(1),
          fill: index % 4 === 0 ? highlight : accent,
          opacity: (0.3 + random() * 0.65).toFixed(2)
        });
      }
      const centerX = 120 + Math.round(random() * 80);
      const centerY = 80 + Math.round(random() * 80);
      [54, 76, 99].forEach((radius, index) => {
        addSvgElement(composition, "ellipse", {
          cx: centerX,
          cy: centerY,
          rx: radius + Math.round(random() * 15),
          ry: Math.round(radius * (0.27 + random() * 0.16)),
          transform: `rotate(${Math.round(random() * 50 - 25)} ${centerX} ${centerY})`,
          fill: "none",
          stroke: index === 1 ? highlight : accent,
          "stroke-width": index === 1 ? 2 : 1,
          opacity: 0.78 - index * 0.13
        });
      });
      addSvgElement(composition, "path", {
        d: `M${centerX - 115} ${centerY + 36} Q${centerX} ${centerY - 5} ${centerX + 122} ${centerY + 30}`,
        fill: "none",
        stroke: highlight,
        "stroke-width": 2,
        opacity: 0.62
      });
      addSvgElement(composition, "circle", {
        cx: centerX + Math.round(random() * 126 - 63),
        cy: centerY + Math.round(random() * 56 - 28),
        r: 10 + Math.round(random() * 14),
        fill: palette[0],
        stroke: highlight,
        "stroke-width": 2
      });
    } else if (category.motif === "time") {
      const centerX = 138 + Math.round(random() * 45);
      const centerY = 94 + Math.round(random() * 50);
      [31, 52, 74, 96].forEach((radius, index) => {
        addSvgElement(composition, "circle", {
          cx: centerX,
          cy: centerY,
          r: radius + Math.round(random() * 9),
          fill: "none",
          stroke: index % 2 ? highlight : accent,
          "stroke-width": index === 2 ? 2 : 1,
          "stroke-dasharray": `${70 + Math.round(random() * 90)} ${12 + Math.round(random() * 46)}`,
          opacity: 0.82 - index * 0.12
        });
      });
      for (let index = 0; index < 10; index += 1) {
        const angle = (index / 10) * Math.PI * 2 + random() * 0.12;
        const inner = 38 + random() * 25;
        const outer = 76 + random() * 37;
        addSvgElement(composition, "line", {
          x1: centerX + Math.cos(angle) * inner,
          y1: centerY + Math.sin(angle) * inner,
          x2: centerX + Math.cos(angle) * outer,
          y2: centerY + Math.sin(angle) * outer,
          stroke: index % 3 === 0 ? highlight : accent,
          "stroke-width": index % 3 === 0 ? 2 : 1,
          opacity: 0.58
        });
      }
      for (let index = 0; index < 5; index += 1) {
        const x = Math.round(random() * 270);
        const y = Math.round(random() * 190);
        addSvgElement(composition, "polygon", {
          points: `${x},${y} ${x + 18 + random() * 30},${y + 3} ${x + random() * 20},${y + 38 + random() * 28}`,
          fill: index % 2 ? highlight : accent,
          "fill-opacity": 0.09,
          stroke: index % 2 ? highlight : accent,
          "stroke-width": 1,
          opacity: 0.68
        });
      }
    } else if (category.motif === "circuit") {
      for (let x = 14; x < 320; x += 28) {
        addSvgElement(composition, "line", {
          x1: x,
          y1: 0,
          x2: x,
          y2: 240,
          stroke: accent,
          "stroke-width": 0.7,
          opacity: 0.18
        });
      }
      for (let y = 12; y < 240; y += 28) {
        addSvgElement(composition, "line", {
          x1: 0,
          y1: y,
          x2: 320,
          y2: y,
          stroke: highlight,
          "stroke-width": 0.7,
          opacity: 0.16
        });
      }
      for (let index = 0; index < 9; index += 1) {
        const x = Math.round(random() * 300);
        const y = Math.round(random() * 210);
        const turn = Math.round(random() * 60 - 30);
        addSvgElement(composition, "path", {
          d: `M${x} 0V${y}h${turn}v${Math.round(random() * 90 + 28)}H${Math.round(random() * 320)}`,
          fill: "none",
          stroke: index % 3 === 0 ? highlight : accent,
          "stroke-width": index % 3 === 0 ? 2 : 1,
          opacity: 0.65
        });
        addSvgElement(composition, "circle", {
          cx: x + turn,
          cy: y + 22,
          r: 3 + random() * 2,
          fill: palette[0],
          stroke: highlight,
          "stroke-width": 1.5
        });
      }
      const phase = Math.round(random() * 36);
      addSvgElement(composition, "path", {
        d: `M${phase} 12 C${phase + 120} 42 ${phase - 30} 78 ${phase + 95} 112 S${phase - 10} 178 ${phase + 135} 228`,
        fill: "none",
        stroke: highlight,
        "stroke-width": 2,
        opacity: 0.72
      });
      addSvgElement(composition, "path", {
        d: `M${phase + 82} 12 C${phase - 38} 42 ${phase + 112} 78 ${phase - 13} 112 S${phase + 112} 178 ${phase - 33} 228`,
        fill: "none",
        stroke: accent,
        "stroke-width": 2,
        opacity: 0.6
      });
    } else {
      const gradientId = `unknown-glow-${hashTitle(film.title)}`;
      const defs = addSvgElement(svg, "defs");
      const gradient = addSvgElement(defs, "radialGradient", { id: gradientId });
      addSvgElement(gradient, "stop", { offset: "0%", "stop-color": highlight, "stop-opacity": 0.94 });
      addSvgElement(gradient, "stop", { offset: "46%", "stop-color": accent, "stop-opacity": 0.42 });
      addSvgElement(gradient, "stop", { offset: "100%", "stop-color": palette[0], "stop-opacity": 0 });

      const centerX = 126 + Math.round(random() * 68);
      const centerY = 86 + Math.round(random() * 66);
      addSvgElement(composition, "ellipse", {
        cx: centerX,
        cy: centerY,
        rx: 100 + Math.round(random() * 30),
        ry: 74 + Math.round(random() * 24),
        fill: `url(#${gradientId})`
      });
      [38, 57, 78].forEach((radius, index) => {
        addSvgElement(composition, "ellipse", {
          cx: centerX,
          cy: centerY,
          rx: radius + Math.round(random() * 10),
          ry: Math.round(radius * (0.58 + random() * 0.3)),
          transform: `rotate(${Math.round(random() * 50 - 25)} ${centerX} ${centerY})`,
          fill: "none",
          stroke: index === 1 ? highlight : accent,
          "stroke-width": index === 1 ? 2 : 1,
          opacity: 0.9 - index * 0.1
        });
      });
      addSvgElement(composition, "path", {
        d: `M${centerX - 92} ${centerY} Q${centerX} ${centerY - 42 - random() * 20} ${centerX + 92} ${centerY} Q${centerX} ${centerY + 42 + random() * 20} ${centerX - 92} ${centerY}`,
        fill: "none",
        stroke: highlight,
        "stroke-width": 1.5,
        opacity: 0.9
      });
      for (let index = 0; index < 10; index += 1) {
        addSvgElement(composition, "circle", {
          cx: Math.round(random() * 320),
          cy: Math.round(random() * 240),
          r: 1 + random() * 2,
          fill: index % 3 ? accent : highlight,
          opacity: 0.72 + random() * 0.28
        });
      }
    }

    return svg;
  }

  // Build an accessible tile and connect it to the in-screen details panel.
  function createTile(film, isArchive = false) {
    const category = categoryById.get(film.category);
    if (!category) throw new Error(`Unknown Cinema category: ${film.category}`);

    const tile = document.createElement("button");
    tile.type = "button";
    tile.className = "cinema-film-tile";
    tile.dataset.category = film.category;
    tile.setAttribute("aria-label", `${film.title} (${film.year})`);
    tile.style.setProperty("--tile-base", category.palette[0]);
    tile.style.setProperty("--tile-accent", category.palette[1]);
    tile.style.setProperty("--tile-highlight", category.palette[category.palette.length - 1]);
    if (!motifCache.has(film.title)) {
      motifCache.set(film.title, createMotifSVG(film, category).outerHTML);
    }
    if (isArchive) {
      if (!motifImageCache.has(film)) {
        motifImageCache.set(film, `data:image/svg+xml;charset=utf-8,${encodeURIComponent(motifCache.get(film.title))}`);
      }
      const motif = document.createElement("img");
      motif.className = "cinema-motif-svg";
      motif.alt = "";
      motif.decoding = "async";
      motif.src = motifImageCache.get(film);
      tile.append(motif);
    } else {
      tile.insertAdjacentHTML("beforeend", motifCache.get(film.title));
    }

    const copy = document.createElement("span");
    copy.className = "cinema-film-tile-copy";
    const title = document.createElement("span");
    title.className = "cinema-film-tile-title";
    title.textContent = film.title;
    const year = document.createElement("span");
    year.className = "cinema-film-tile-year";
    year.textContent = String(film.year);
    copy.append(title, year);
    if (film.type === "tv") {
      const badge = document.createElement("span");
      badge.className = "cinema-film-type";
      badge.textContent = "TV SERIES";
      copy.append(badge);
    }
    tile.append(copy);
    tile.addEventListener("click", () => {
      infoOpener = tile;
      openInfo(film);
    });
    return tile;
  }

  function createCategoryIntro(category, suffix) {
    const intro = document.createElement("header");
    intro.className = "cinema-category-intro";
    const title = document.createElement("h3");
    title.id = `cinema-category-${category.id}-${suffix}`;
    title.textContent = category.title;
    const subtitle = document.createElement("p");
    subtitle.className = "cinema-category-subtitle";
    subtitle.textContent = category.subtitle;
    intro.append(title, subtitle);
    if (category.note.trim()) {
      const note = document.createElement("p");
      note.className = "cinema-category-note";
      note.textContent = category.note;
      intro.append(note);
    }
    return intro;
  }

  function createFeaturedColumn(category, suffix) {
    const column = document.createElement("section");
    column.className = "cinema-featured-column";
    column.setAttribute("aria-labelledby", `cinema-category-${category.id}-${suffix}`);
    column.append(createCategoryIntro(category, suffix));

    const tileGrid = document.createElement("div");
    tileGrid.className = "cinema-featured-tiles";
    films
      .filter((film) => film.category === category.id && film.featured)
      .slice(0, 3)
      .forEach((film) => {
        const tile = createTile(film);
        tile.classList.add("cinema-featured-tile");
        tileGrid.append(tile);
      });
    column.append(tileGrid);
    return column;
  }

  // Build accessible category tabs with roving keyboard focus.
  function renderMobileTabs() {
    categoryTabs.replaceChildren();
    categories.forEach((category) => {
      const tab = document.createElement("button");
      tab.type = "button";
      tab.className = "cinema-category-tab";
      tab.id = `cinema-tab-${category.id}`;
      tab.setAttribute("role", "tab");
      tab.setAttribute("aria-controls", "cinema-mobile-panel");
      tab.setAttribute("aria-selected", String(category.id === selectedCategoryId));
      tab.tabIndex = category.id === selectedCategoryId ? 0 : -1;
      tab.textContent = category.title;
      tab.addEventListener("click", () => {
        selectedCategoryId = category.id;
        categoryTabs.querySelectorAll('[role="tab"]').forEach((candidate) => {
          const isSelected = candidate === tab;
          candidate.setAttribute("aria-selected", String(isSelected));
          candidate.tabIndex = isSelected ? 0 : -1;
        });
        if (currentView === "screening") renderScreen();
      });
      categoryTabs.append(tab);
    });

    categoryTabs.addEventListener("keydown", (event) => {
      if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
      const tabs = Array.from(categoryTabs.querySelectorAll('[role="tab"]'));
      const activeIndex = tabs.indexOf(document.activeElement);
      if (activeIndex < 0) return;
      event.preventDefault();
      let nextIndex = activeIndex;
      if (event.key === "ArrowRight") nextIndex = (activeIndex + 1) % tabs.length;
      if (event.key === "ArrowLeft") nextIndex = (activeIndex - 1 + tabs.length) % tabs.length;
      if (event.key === "Home") nextIndex = 0;
      if (event.key === "End") nextIndex = tabs.length - 1;
      tabs[nextIndex].focus();
      tabs[nextIndex].click();
    });
  }

  // Render featured titles from the shared data for both responsive layouts.
  function renderScreen() {
    currentView = "screening";
    updateBackgroundAnimations();
    experience.classList.remove("is-archive");
    categoryTabs.hidden = false;
    const view = document.createElement("div");
    view.className = "cinema-screening-view";

    const columns = document.createElement("div");
    columns.className = "cinema-desktop-columns";
    categories.forEach((category) => {
      columns.append(createFeaturedColumn(category, "desktop"));
    });

    const selectedCategory = categoryById.get(selectedCategoryId) || categories[0];
    const mobilePanel = document.createElement("section");
    mobilePanel.className = "cinema-mobile-category";
    mobilePanel.id = "cinema-mobile-panel";
    mobilePanel.setAttribute("role", "tabpanel");
    mobilePanel.setAttribute("aria-labelledby", `cinema-tab-${selectedCategory.id}`);
    mobilePanel.append(createCategoryIntro(selectedCategory, "mobile"));
    const mobileTiles = document.createElement("div");
    mobileTiles.className = "cinema-mobile-tiles";
    films
      .filter((film) => film.category === selectedCategory.id && film.featured)
      .slice(0, 3)
      .forEach((film) => {
        const tile = createTile(film);
        tile.classList.add("cinema-featured-tile");
        mobileTiles.append(tile);
      });
    mobilePanel.append(mobileTiles);

    const archiveButton = document.createElement("button");
    archiveButton.type = "button";
    archiveButton.className = "cinema-archive-open";
    archiveButton.dataset.openArchive = "";
    archiveButton.textContent = `VIEW FULL ARCHIVE (${films.length})`;
    archiveButton.addEventListener("click", () => {
      switchView("archive", "[data-screening-return]");
    });

    view.append(columns, mobilePanel, archiveButton);
    if (archiveView) archiveView.hidden = true;
    if (screeningView) screeningView.replaceWith(view);
    else screenContent.prepend(view);
    screeningView = view;
  }

  // Group every title by category for the scrollable archive view.
  function renderArchive() {
    currentView = "archive";
    updateBackgroundAnimations();
    experience.classList.add("is-archive");
    categoryTabs.hidden = true;
    screeningView.hidden = true;
    if (archiveView) {
      archiveView.hidden = false;
      archiveView.scrollTop = 0;
      return;
    }
    const archive = document.createElement("div");
    archive.className = "cinema-archive-view";
    archive.addEventListener("scroll", () => {
      archive.classList.add("is-scrolling");
      window.clearTimeout(archiveScrollTimer);
      archiveScrollTimer = window.setTimeout(() => {
        archive.classList.remove("is-scrolling");
      }, 150);
    }, { passive: true });

    const header = document.createElement("header");
    header.className = "cinema-archive-header";
    const title = document.createElement("h3");
    title.textContent = `FULL ARCHIVE · ${films.length} TITLES`;
    const returnButton = document.createElement("button");
    returnButton.type = "button";
    returnButton.className = "cinema-screening-return";
    returnButton.dataset.screeningReturn = "";
    returnButton.textContent = "← RETURN TO SCREENING";
    returnButton.addEventListener("click", () => {
      switchView("screening", "[data-open-archive]");
    });
    header.append(title, returnButton);
    archive.append(header);

    categories.forEach((category) => {
      const categoryFilms = films.filter((film) => film.category === category.id);
      const group = document.createElement("section");
      group.className = "cinema-archive-group";
      const groupHeader = document.createElement("header");
      groupHeader.className = "cinema-archive-group-header";
      const groupTitle = document.createElement("h4");
      groupTitle.textContent = category.title;
      const count = document.createElement("span");
      count.className = "cinema-archive-count";
      count.textContent = String(categoryFilms.length);
      groupHeader.append(groupTitle, count);

      const tiles = document.createElement("div");
      tiles.className = "cinema-archive-tiles";
      categoryFilms.forEach((film) => {
        const tile = createTile(film, true);
        tile.classList.add("cinema-archive-tile");
        tiles.append(tile);
      });
      group.append(groupHeader, tiles);
      archive.append(group);
    });

    archiveView = archive;
    screenContent.append(archiveView);
  }

  function switchView(viewName, focusSelector) {
    if (viewTransitionTimer || viewName === currentView) return;
    const render = viewName === "archive" ? renderArchive : renderScreen;
    const finish = () => {
      viewTransitionTimer = 0;
      render();
      screenContent.classList.remove("is-transitioning");
      if (focusSelector) screenContent.querySelector(focusSelector)?.focus({ preventScroll: true });
    };

    if (reducedMotion.matches) {
      finish();
      return;
    }
    screenContent.classList.add("is-transitioning");
    viewTransitionTimer = window.setTimeout(finish, 200);
  }

  // Populate the details panel, omitting empty personal notes.
  function renderInfo(film) {
    const category = categoryById.get(film.category);
    const categoryFilms = films.filter((entry) => entry.category === film.category);
    const filmIndex = categoryFilms.indexOf(film);
    infoCopy.replaceChildren();

    const title = document.createElement("h3");
    title.className = "cinema-info-title";
    title.id = "cinema-info-title";
    title.textContent = film.title;
    const year = document.createElement("p");
    year.className = "cinema-info-year";
    year.textContent = String(film.year);
    const categoryLabel = document.createElement("p");
    categoryLabel.className = "cinema-info-category";
    categoryLabel.textContent = category.title;
    const themeLine = document.createElement("p");
    themeLine.className = "cinema-info-theme";
    themeLine.textContent = film.line;
    infoCopy.append(title, year, categoryLabel);
    if (film.type === "tv") {
      const type = document.createElement("span");
      type.className = "cinema-info-type";
      type.textContent = "TV SERIES";
      infoCopy.append(type);
    }
    infoCopy.append(themeLine);
    if (film.note.trim()) {
      const note = document.createElement("p");
      note.className = "cinema-info-note";
      note.textContent = film.note;
      infoCopy.append(note);
    }
    infoPosition.textContent = `${filmIndex + 1} / ${categoryFilms.length}`;
    window.CinemaSound.setFilm(film, hashTitle(film.title));
  }

  // Open the modal-like panel and move focus into it.
  function openInfo(film) {
    currentFilm = film;
    updateBackgroundAnimations();
    screenContent.inert = true;
    categoryTabs.inert = true;
    infoLayer.hidden = false;
    renderInfo(film);
    const revealPanel = () => {
      if (currentFilm !== film) return;
      screen.classList.add("has-info");
      infoClose.focus({ preventScroll: true });
    };
    if (reducedMotion.matches) {
      revealPanel();
    } else {
      window.requestAnimationFrame(revealPanel);
    }
  }

  // Close the panel and return focus to the tile that opened it.
  function closeInfo() {
    if (!currentFilm) return;
    currentFilm = null;
    updateBackgroundAnimations();
    window.CinemaSound.setFilm(null);
    infoLayer.hidden = true;
    screen.classList.remove("has-info");
    screenContent.inert = false;
    categoryTabs.inert = false;
    if (infoOpener?.isConnected) infoOpener.focus({ preventScroll: true });
    infoOpener = null;
  }

  function moveInfo(step) {
    if (!currentFilm) return;
    const categoryFilms = films.filter((film) => film.category === currentFilm.category);
    const currentIndex = categoryFilms.indexOf(currentFilm);
    const nextIndex = (currentIndex + step + categoryFilms.length) % categoryFilms.length;
    currentFilm = categoryFilms[nextIndex];
    renderInfo(currentFilm);
  }

  function trapInfoFocus(event) {
    const controls = Array.from(infoPanel.querySelectorAll("button:not([disabled])"));
    const first = controls[0];
    const last = controls[controls.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  function renderSeatRows() {
    seatRows.replaceChildren();
    [5, 7, 9].forEach((count, rowIndex) => {
      const row = document.createElement("div");
      row.className = "cinema-seat-row";
      row.style.setProperty("--row-width", `${61 + rowIndex * 12}%`);
      for (let index = 0; index < count; index += 1) {
        const seat = document.createElement("span");
        seat.className = "cinema-seat";
        row.append(seat);
      }
      seatRows.append(row);
    });
  }

  infoClose.addEventListener("click", closeInfo);
  infoBackdrop.addEventListener("click", closeInfo);
  infoPanel.querySelector("[data-info-previous]").addEventListener("click", () => moveInfo(-1));
  infoPanel.querySelector("[data-info-next]").addEventListener("click", () => moveInfo(1));
  document.addEventListener("keydown", (event) => {
    if (!currentFilm) return;
    if (event.key === "Escape") {
      event.preventDefault();
      closeInfo();
    } else if (event.key === "Tab") {
      trapInfoFocus(event);
    }
  });

  function setActive(isActive) {
    cinemaZone.classList.toggle("is-cinema-active", isActive);
    window.CinemaSound.setSceneActive(isActive);
    if (!isActive && currentFilm) closeInfo();
    updateBackgroundAnimations();
  }

  new IntersectionObserver((entries) => {
    cinemaZone.classList.toggle("is-cinema-visible", entries[0].isIntersecting);
  }).observe(cinemaZone);

  screenTopline.textContent = `THE TIME ARCHIVE · CINEMA DATABASE · ${films.length} TITLES`;
  renderSeatRows();
  renderMobileTabs();
  renderScreen();
  window.Cinema = { setActive };
})();
