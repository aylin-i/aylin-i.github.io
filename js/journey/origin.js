(() => {
  const scenes = Array.from(document.querySelectorAll(".journey-experience .scene"));
  const interestZones = Array.from(document.querySelectorAll("#sector-4 [data-interest-zone]"));
  const sectorButtons = Array.from(document.querySelectorAll("[data-sector-target]"));
  const journeyExperience = document.querySelector("#journey-experience");
  const locationLabel = document.querySelector("#journey-location");
  const siteHeader = document.querySelector(".site-header");
  const sectorReplayButton = document.querySelector("[data-replay-duel-sector]");
  const recordList = document.querySelector("#academic-record-list");
  const recordViewer = document.querySelector("#record-viewer");
  const viewerCode = document.querySelector("#record-viewer-code");
  const viewerTitle = document.querySelector("#record-viewer-title");
  const viewerSubtitle = document.querySelector("#record-viewer-subtitle");
  const viewerGallery = document.querySelector("#record-gallery");
  const viewerCopy = document.querySelector("#record-viewer-copy");
  const viewerClose = recordViewer.querySelector(".record-viewer-close");
  const chronosDuelDialog = document.querySelector("#chronos-duel-dialog");
  const chronosDuelStart = document.querySelector("#arcade-start");
  const skillsStatus = document.querySelector("#skills-status");
  const artStudioImage = document.querySelector("#art-studio-image");
  const artStudioPlaceholder = document.querySelector("#art-studio-placeholder");
  const sectorNames = ["ORIGINS", "ACADEMIC DATABASE", "SKILLS", "INTERESTS"];
  const interestNames = ["CINEMA", "ART", "SPACE"];
  // Academic records are kept separate from their accessible DOM rendering.
  const records = [
    {
      code: "REC-01",
      title: "GRADE 5: NEW SCHOOL",
      summary: "Joined the Young Talents Lyceum under Baku State University.",
      viewerText: "Joined the Young Talents Lyceum under Baku State University.",
      images: [
        { file: "grade5.png", fit: "contain", background: "dark", caption: "Young Talents Lyceum under Baku State University", alt: "Young Talents Lyceum under Baku State University" }
      ]
    },
    {
      code: "REC-02 · GRADE 9: SABAHIN ALİMLƏRİ",
      title: "Hidden Laser Information Transmission System",
      summary: "Republic final stage · Engineering nomination.",
      viewerSubtitle: "Sabahın Alimləri 2024 · team of two",
      viewerText: "A wireless system that transmits sound with a laser beam instead of radio. The transmitter used an audio amplifier and a laser diode; the receiver used a solar panel, an LM386 amplifier and a speaker. We modelled the circuits in Multisim, then built and tested a prototype that transmitted audio over up to 10 metres.",
      contribution: "My part: research, building and assembling the circuits, testing and presenting.",
      images: [
        { file: "certificate-grade9.jpg", focus: "30% 40%", caption: "Certificates at the Republic final", alt: "Certificates at the Republic final" },
        { file: "laser.jpg", focus: "60% 65%", caption: "The prototype in the lab", alt: "The prototype in the lab" },
        { file: "laser-2.jpg", focus: "50% 50%", caption: "Transmitter and receiver", alt: "Transmitter and receiver" },
        { file: "laser-simulation.png", fit: "contain", caption: "Circuit simulation in Multisim", alt: "Circuit simulation in Multisim" }
      ]
    },
    {
      code: "REC-03",
      title: "GRADE 10: IELTS ACADEMIC",
      summary: "Overall band score: 8.0 (C1)",
      viewerText: "Overall band score: 8.0 (C1)",
      decryptIelts: true
    },
    {
      code: "REC-04 · GRADE 11: SABAHIN ALİMLƏRİ",
      title: "Smart City / Smart University",
      summary: "A sustainable campus concept, built as a physical model.",
      viewerText: "A sustainable Smart University campus concept: solar panels, piezoelectric floors and staircases and thermoelectric generators for clean energy; silicon carbide (SiC) and barium titanate (BaTiO₃) for durability and efficiency; mesh Wi-Fi, fibre-optic connectivity and drones for smart infrastructure; vertical planting for sustainability. Our calculations estimated that the hybrid system could reduce the campus's energy consumption by up to 35–40%.",
      contribution: "Developed with a teammate. My part: planning the Smart University concept, researching the technologies, preparing our presentation, helping build the model and presenting.",
      images: [
        { file: "smart-city-prototype.jpg", focus: "50% 55%", caption: "First prototype", alt: "First prototype" },
        { file: "smart-city-final.jpg", focus: "50% 45%", caption: "Second model", alt: "Second model" },
        { file: "smart-city-concept.jpg", focus: "50% 45%", caption: "Concept visualisation (AI-generated)", alt: "Concept visualisation (AI-generated)" }
      ]
    },
    {
      code: "REC-05",
      title: "GRADUATION",
      summary: "Graduated with a red attestat (distinction).",
      viewerText: "Graduated with a red attestat (distinction).",
      images: [
        {
          file: "attestat.jpg",
          fit: "contain",
          caption: "Attestat with distinction (personal data removed)",
          alt: "Attestat with distinction (personal data removed)"
        }
      ]
    },
    {
      code: "REC-06",
      title: "SCHOOL-LEAVING EXAMINATION",
      decryptResult: true
    },
    {
      code: "REC-07",
      title: "ADMISSION: ADA UNIVERSITY",
      summary: "Bachelor of Science in Electrical and Electronics Engineering, Fall 2026. Admission score: 602 / 700.",
      viewerText: "Bachelor of Science in Electrical and Electronics Engineering, Fall 2026. Admission score: 602 / 700.",
      archiveStamp: "ARCHIVED ADMISSION RECORD",
      images: [
        {
          file: "ada-admission.jpg",
          focus: "50% 35%",
          caption: "ARCHIVED ADMISSION RECORD",
          alt: "ARCHIVED ADMISSION RECORD"
        }
      ]
    }
  ];
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const decryptWidgets = new Set();
  const finalDigits = ["2", "9", "3"];
  const ieltsBands = [
    { name: "Reading", score: "9.0" },
    { name: "Listening", score: "8.5" },
    { name: "Speaking", score: "7.0" },
    { name: "Writing", score: "6.5" }
  ];
  let currentSector = 0;
  let currentInterest = 0;
  let transitionActive = false;
  let pendingPopstate = null;
  let recordOpener = null;
  let decryptStarted = false;
  let decryptFinished = false;
  let settledDigits = 0;
  let currentDigits = ["—", "—", "—"];
  let decryptInterval = 0;
  let ieltsStarted = false;
  let ieltsSettled = 0;
  let ieltsRolling = "0.0";
  let ieltsInterval = 0;
  let skillsScanTimer = 0;
  const interestRatios = new Map(interestZones.map((zone) => [zone, 0]));

  function updateStickyOffsets() {
    const headerStyle = window.getComputedStyle(siteHeader);
    const headerMargin = Number.parseFloat(headerStyle.marginTop) || 0;
    const headerSpace = siteHeader.getBoundingClientRect().height + headerMargin;
    document.body.style.setProperty("--journey-header-space", `${headerSpace}px`);
    document.body.style.setProperty("--journey-hud-space", "0px");
  }

  updateStickyOffsets();
  if ("ResizeObserver" in window) {
    const stickyLayoutObserver = new ResizeObserver(updateStickyOffsets);
    stickyLayoutObserver.observe(siteHeader);
  } else {
    window.addEventListener("resize", updateStickyOffsets);
  }

  function scrollSceneToTop(scene) {
    updateStickyOffsets();
    const headerSpace = siteHeader.getBoundingClientRect().height
      + (Number.parseFloat(window.getComputedStyle(siteHeader).marginTop) || 0);
    const top = window.scrollY + scene.getBoundingClientRect().top - headerSpace;
    window.scrollTo(0, Math.max(0, top));
  }

  function updateHud() {
    const sectorNumber = String(currentSector + 1).padStart(2, "0");
    const sectorName = currentSector === 3 ? interestNames[currentInterest] : sectorNames[currentSector];
    locationLabel.textContent = `ORIGIN · ${sectorNumber} / 04 · ${sectorName}`;

    sectorButtons.forEach((button, index) => {
      if (index === currentSector) {
        button.setAttribute("aria-current", "step");
      } else {
        button.removeAttribute("aria-current");
      }
    });
  }

  artStudioImage.addEventListener("error", () => {
    artStudioImage.hidden = true;
    artStudioPlaceholder.hidden = false;
  });

  const interestObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      const ratio = entry.isIntersecting ? entry.intersectionRatio : 0;
      interestRatios.set(entry.target, ratio);
      if (ratio > 0) entry.target.classList.add("has-entered");
    });

    if (currentSector !== 3) return;

    const activeZone = interestZones.reduce((best, zone, index) => (
      interestRatios.get(zone) > best.ratio
        ? { index, ratio: interestRatios.get(zone) }
        : best
    ), { index: currentInterest, ratio: 0 });

    if (activeZone.ratio > 0 && activeZone.index !== currentInterest) {
      currentInterest = activeZone.index;
      updateHud();
    }
  }, {
    threshold: [0, 0.1, 0.25, 0.5, 0.75]
  });
  interestZones.forEach((zone) => interestObserver.observe(zone));

  function createImageSlot(image, className, loading = "lazy", viewerImage = false) {
    const slot = document.createElement("div");
    slot.className = `record-image-slot ${className}`;
    slot.classList.toggle("is-contained", image.fit === "contain");
    slot.classList.toggle("is-dark", image.background === "dark");
    slot.setAttribute("aria-busy", "true");

    const img = document.createElement("img");
    img.alt = image.alt;
    img.loading = loading;
    img.style.objectFit = viewerImage ? "contain" : image.fit || "cover";
    img.style.objectPosition = viewerImage ? "50% 50%" : image.focus || "50% 50%";
    img.onerror = () => {
      const pending = document.createElement("span");
      pending.className = "document-pending";
      pending.setAttribute("role", "img");
      pending.setAttribute("aria-label", "DOCUMENT PENDING");
      pending.textContent = "DOCUMENT PENDING";
      slot.replaceChildren(pending);
      slot.removeAttribute("aria-busy");
    };
    img.addEventListener("load", () => slot.removeAttribute("aria-busy"), { once: true });
    slot.append(img);
    img.src = `../images/records/${image.file}`;
    return slot;
  }

  function updateDecryptWidgets() {
    decryptWidgets.forEach((widget) => {
      widget.button.disabled = decryptStarted && !decryptFinished;
      widget.button.hidden = decryptFinished;
      widget.score.hidden = !decryptStarted && !decryptFinished;
      widget.score.textContent = decryptStarted || decryptFinished
        ? `${currentDigits.join("")} / 300`
        : "";
      widget.lines.hidden = !decryptFinished;
      widget.lines.classList.toggle("is-visible", decryptFinished);
      widget.announcement.textContent = decryptFinished
        ? "293 / 300. The highest result in my school. Mathematics 100 · English 100 · Russian 93"
        : "";
    });
  }

  function finishDecryption() {
    window.clearInterval(decryptInterval);
    currentDigits = finalDigits.slice();
    settledDigits = finalDigits.length;
    decryptStarted = true;
    decryptFinished = true;
    updateDecryptWidgets();
  }

  function startDecryption() {
    if (decryptStarted) return;

    decryptStarted = true;
    settledDigits = 0;
    currentDigits = ["0", "0", "0"];
    updateDecryptWidgets();

    if (reducedMotion.matches) {
      finishDecryption();
      return;
    }

    decryptInterval = window.setInterval(() => {
      currentDigits = currentDigits.map((digit, index) => (
        index < settledDigits ? digit : String(Math.floor(Math.random() * 10))
      ));
      updateDecryptWidgets();
    }, 48);

    [620, 1240, 1860].forEach((delay, index) => {
      window.setTimeout(() => {
        currentDigits[index] = finalDigits[index];
        settledDigits = index + 1;
        if (index === finalDigits.length - 1) {
          finishDecryption();
        } else {
          updateDecryptWidgets();
        }
      }, delay);
    });
  }

  function createDecryptWidget() {
    const widget = {
      button: document.createElement("button"),
      score: document.createElement("span"),
      lines: document.createElement("div"),
      announcement: document.createElement("span")
    };
    const container = document.createElement("div");
    container.className = "record-decrypt-widget";
    widget.button.type = "button";
    widget.button.className = "record-decrypt-button";
    widget.button.textContent = "DECRYPT RESULT";
    widget.button.addEventListener("click", startDecryption);

    widget.score.className = "record-score";
    widget.score.setAttribute("aria-hidden", "true");

    widget.lines.className = "record-result-lines";
    const firstLine = document.createElement("p");
    firstLine.textContent = "The highest result in my school.";
    const secondLine = document.createElement("p");
    secondLine.textContent = "Mathematics 100 · English 100 · Russian 93";
    widget.lines.append(firstLine, secondLine);

    widget.announcement.className = "record-screen-reader";
    widget.announcement.setAttribute("aria-live", "polite");
    container.append(widget.button, widget.score, widget.lines, widget.announcement);
    decryptWidgets.add(widget);
    updateDecryptWidgets();
    return container;
  }

  function updateIeltsWidget(widget) {
    const finished = ieltsSettled === ieltsBands.length;
    const button = widget.querySelector(".record-decrypt-button");
    button.disabled = ieltsStarted && !finished;
    button.hidden = finished;
    widget.querySelectorAll(".record-ielts-line").forEach((line, index) => {
      line.hidden = !ieltsStarted || index > ieltsSettled;
      line.querySelector(".record-score").textContent = index < ieltsSettled
        ? ieltsBands[index].score
        : ieltsRolling;
    });
    widget.querySelector(".record-screen-reader").textContent = finished
      ? ieltsBands.map((band) => `${band.name} ${band.score}`).join(" · ")
      : "";
  }

  function updateIeltsWidgets() {
    document.querySelectorAll(".record-ielts-widget").forEach(updateIeltsWidget);
  }

  function startIeltsDecryption() {
    if (ieltsStarted) return;
    ieltsStarted = true;
    if (reducedMotion.matches) {
      ieltsSettled = ieltsBands.length;
      updateIeltsWidgets();
      return;
    }

    updateIeltsWidgets();
    ieltsInterval = window.setInterval(() => {
      ieltsRolling = `${Math.floor(Math.random() * 10)}.${Math.floor(Math.random() * 10)}`;
      updateIeltsWidgets();
    }, 48);
    ieltsBands.forEach((band, index) => {
      window.setTimeout(() => {
        ieltsSettled = index + 1;
        if (ieltsSettled === ieltsBands.length) window.clearInterval(ieltsInterval);
        updateIeltsWidgets();
      }, (index + 1) * 620);
    });
  }

  function createIeltsWidget() {
    const widget = document.createElement("div");
    widget.className = "record-decrypt-widget record-ielts-widget";
    const button = document.createElement("button");
    button.type = "button";
    button.className = "record-decrypt-button";
    button.textContent = "DECRYPT RESULT";
    button.addEventListener("click", startIeltsDecryption);

    const lines = document.createElement("div");
    lines.className = "record-ielts-lines";
    lines.setAttribute("aria-hidden", "true");
    ieltsBands.forEach((band) => {
      const line = document.createElement("p");
      line.className = "record-ielts-line";
      const label = document.createElement("span");
      label.textContent = band.name;
      const score = document.createElement("span");
      score.className = "record-score";
      line.append(label, score);
      lines.append(line);
    });
    const announcement = document.createElement("span");
    announcement.className = "record-screen-reader";
    announcement.setAttribute("aria-live", "polite");
    widget.append(button, lines, announcement);
    updateIeltsWidget(widget);
    return widget;
  }

  function renderTimeline() {
    records.forEach((record, index) => {
      const entry = document.createElement("li");
      entry.className = "record-entry";
      entry.style.setProperty("--record-delay", `${index * 120}ms`);

      const card = document.createElement("article");
      card.className = "record-card";
      const openButton = document.createElement("button");
      openButton.type = "button";
      openButton.className = "record-open";
      openButton.setAttribute("aria-label", `${record.code} · ${record.title}${record.summary ? ` · ${record.summary}` : ""}`);
      openButton.addEventListener("click", () => openRecord(record, openButton));

      const code = document.createElement("span");
      code.className = "record-code";
      code.textContent = record.code;
      const title = document.createElement("span");
      title.className = "record-title";
      title.textContent = record.title;
      openButton.append(code, title);

      if (record.summary) {
        const summary = document.createElement("span");
        summary.className = "record-summary";
        summary.textContent = record.summary;
        openButton.append(summary);
      }

      if (record.images?.length) {
        openButton.append(createImageSlot(record.images[0], "record-thumbnail"));
      }

      card.append(openButton);
      if (record.decryptResult) card.append(createDecryptWidget());
      if (record.decryptIelts) card.append(createIeltsWidget());
      entry.append(card);
      recordList.append(entry);
    });
  }

  function renderGallery(record) {
    viewerGallery.replaceChildren();
    viewerGallery.hidden = !record.images?.length;
    viewerGallery.classList.toggle("is-archived", Boolean(record.archiveStamp));
    if (!record.images?.length) return;

    const selectedImage = document.createElement("figure");
    selectedImage.className = "record-selected-image";
    const thumbnails = document.createElement("div");
    thumbnails.className = "record-thumbnails";
    thumbnails.setAttribute("role", "group");
    thumbnails.setAttribute("aria-label", "Record images");

    function selectImage(index) {
      const image = record.images[index];
      selectedImage.replaceChildren(createImageSlot(image, "record-viewer-image", "eager", true));
      if (record.archiveStamp) {
        const stamp = document.createElement("span");
        stamp.className = "record-archive-stamp";
        stamp.textContent = record.archiveStamp;
        selectedImage.append(stamp);
      }
      const caption = document.createElement("figcaption");
      caption.textContent = image.caption;
      selectedImage.append(caption);

      Array.from(thumbnails.children).forEach((button, buttonIndex) => {
        button.setAttribute("aria-pressed", String(buttonIndex === index));
      });
    }

    record.images.forEach((image, index) => {
      const thumbnail = document.createElement("button");
      thumbnail.type = "button";
      thumbnail.className = "record-thumbnail-button";
      thumbnail.setAttribute("aria-label", image.caption);
      thumbnail.setAttribute("aria-pressed", "false");
      thumbnail.append(createImageSlot(image, "record-thumbnail-image"));
      thumbnail.addEventListener("click", () => selectImage(index));
      thumbnails.append(thumbnail);
    });

    viewerGallery.append(selectedImage, thumbnails);
    selectImage(0);
  }

  function openRecord(record, opener) {
    recordOpener = opener;
    viewerCode.textContent = record.code;
    viewerTitle.textContent = record.viewerTitle || record.title;
    viewerSubtitle.textContent = record.viewerSubtitle || "";
    viewerSubtitle.hidden = !record.viewerSubtitle;
    viewerCopy.replaceChildren();
    renderGallery(record);

    if (record.viewerText) {
      const text = document.createElement("p");
      text.className = "record-full-text";
      text.textContent = record.viewerText;
      viewerCopy.append(text);
    }
    if (record.contribution) {
      const contribution = document.createElement("p");
      contribution.className = "record-contribution";
      contribution.textContent = record.contribution;
      viewerCopy.append(contribution);
    }
    if (record.decryptResult) viewerCopy.append(createDecryptWidget());
    if (record.decryptIelts) viewerCopy.append(createIeltsWidget());

    recordViewer.showModal();
    viewerClose.focus();
  }

  function startSkillsScan(scene, interrupted = false) {
    if (skillsScanTimer) window.clearTimeout(skillsScanTimer);
    scene.classList.remove("is-scanning", "modules-revealing");

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      skillsStatus.textContent = "CAPABILITIES IDENTIFIED: 6";
      scene.classList.add("modules-revealing");
      return;
    }

    skillsStatus.textContent = "SCANNING OPERATOR…";
    scene.style.setProperty("--scan-distance", `${scene.clientHeight}px`);
    scene.classList.add("is-scanning");
    skillsScanTimer = window.setTimeout(() => {
      scene.classList.remove("is-scanning");
      if (interrupted) {
        skillsStatus.textContent = "SCAN INTERRUPTED… RESUMING";
        skillsScanTimer = window.setTimeout(() => {
          skillsStatus.textContent = "CAPABILITIES IDENTIFIED: 6";
          scene.classList.add("modules-revealing");
          skillsScanTimer = 0;
        }, 500);
        return;
      }
      skillsStatus.textContent = "CAPABILITIES IDENTIFIED: 6";
      scene.classList.add("modules-revealing");
      skillsScanTimer = 0;
    }, 1200);
  }

  function isDuelCompleted() {
    try {
      return window.sessionStorage.getItem("timeArchiveDuelCompleted") === "true";
    } catch (error) {
      console.warn("Could not read the CHRONOS-9 duel state.", error);
      return false;
    }
  }

  function updateReplayAvailability() {
    sectorReplayButton.hidden = !isDuelCompleted();
  }

  updateReplayAvailability();

  async function runChronosFinale({ overlay, status }) {
    // The arcade module owns the duel; this callback advances the Journey ending.
    const ending = overlay.querySelector(".chronos-ending");
    const endingMessage = ending.querySelector(".chronos-ending-message");
    const continueButton = ending.querySelector(".chronos-continue-button");
    let completed = false;

    await new Promise((resolve, reject) => {
      const onCancel = (event) => event.preventDefault();
      const completeDuel = () => {
        if (completed) return;
        completed = true;
        try {
          window.sessionStorage.setItem("timeArchiveDuelCompleted", "true");
        } catch (error) {
          console.warn("Could not save the CHRONOS-9 duel state.", error);
        }
        updateReplayAvailability();
        chronosDuelDialog.removeEventListener("cancel", onCancel);
        if (chronosDuelDialog.open) chronosDuelDialog.close();
        status.textContent = "CORE DESTROYED · CONTROL RESTORED";
        ending.hidden = false;
        overlay.classList.add("is-chronos-ending");
        if (!reducedMotion.matches) ending.classList.add("is-dissolving");
        continueButton.addEventListener("click", resolve, { once: true });

        window.setTimeout(() => {
          endingMessage.hidden = false;
          continueButton.hidden = false;
          continueButton.focus({ preventScroll: true });
        }, reducedMotion.matches ? 0 : 2000);
      };

      chronosDuelDialog.addEventListener("cancel", onCancel);
      try {
        chronosDuelDialog.showModal();
        window.ArcadeDuel.start({
          onWin: completeDuel,
          onSkip: completeDuel
        });
        chronosDuelStart.focus({ preventScroll: true });
      } catch (error) {
        chronosDuelDialog.removeEventListener("cancel", onCancel);
        if (chronosDuelDialog.open) chronosDuelDialog.close();
        reject(error);
      }
    });
  }

  function sectorIndexFromHash(hash = window.location.hash) {
    if (hash === "#depart") return 0;
    const match = /^#sector-([1-4])$/.exec(hash);
    return match ? Number(match[1]) - 1 : null;
  }

  function replaceSectorHistory(index) {
    window.history.replaceState(
      { journeySector: index },
      "",
      `#sector-${index + 1}`
    );
  }

  async function openAcademicRecord(index) {
    if (transitionActive || !records[index]) return;
    if (currentSector !== 1) await goToSector(1);

    const opener = recordList.querySelectorAll(".record-open")[index];
    if (opener) openRecord(records[index], opener);
  }

  function showScene(index, focusHeading = true, scanInterrupted = false) {
    if (currentSector === 2 && index !== 2 && skillsScanTimer) {
      window.clearTimeout(skillsScanTimer);
      skillsScanTimer = 0;
      scenes[2].classList.remove("is-scanning", "modules-revealing");
    }

    if (currentSector === 0 && index !== 0) {
      scenes[0].classList.remove("has-developed");
    }

    scenes.forEach((scene, sceneIndex) => {
      const isActive = sceneIndex === index;
      scene.hidden = !isActive;
      scene.classList.toggle("is-active", isActive);
      scene.setAttribute("aria-hidden", String(!isActive));
    });

    currentSector = index;
    if (index === 3) {
      currentInterest = 0;
    }
    updateHud();
    window.Cinema.setActive(index === 3);

    const scene = scenes[index];
    if (index === 0) {
      scene.classList.remove("has-developed");
      window.requestAnimationFrame(() => {
        if (scene.classList.contains("is-active")) scene.classList.add("has-developed");
      });
    } else if (index === 1) {
      scene.classList.remove("has-records");
      window.requestAnimationFrame(() => {
        if (scene.classList.contains("is-active")) scene.classList.add("has-records");
      });
    } else if (index === 2) {
      startSkillsScan(scene, scanInterrupted);
    }

    if (focusHeading) {
      scene.querySelector(".scene-label").focus({ preventScroll: true });
    }
    scrollSceneToTop(scene);
    document.dispatchEvent(new Event("journey:scenechange"));
  }

  async function goToSector(index, options = {}) {
    if (
      !Number.isInteger(index)
      || transitionActive
      || index === currentSector
      || index < 0
      || index >= scenes.length
    ) return;

    const reverse = typeof options.reverse === "boolean"
      ? options.reverse
      : index < currentSector;
    const cameoBySector = ["shadow", "redlight", "glitch", "silhouette"];
    const cameo = index > currentSector ? cameoBySector[index] : undefined;
    const shouldPushHistory = options.pushHistory !== false;
    transitionActive = true;
    journeyExperience.setAttribute("aria-busy", "true");
    if (currentSector === 3) window.Cinema.setActive(false);
    try {
      const tripResult = await window.TimeMachine.travel({
        variant: "short",
        label: `SECTOR ${String(index + 1).padStart(2, "0")}`,
        reverse,
        cameo
      });
      showScene(index, true, index === 2 && tripResult?.cameoPlayed === true);
      if (shouldPushHistory && pendingPopstate === null) {
        window.history.pushState(
          { journeySector: index },
          "",
          `#sector-${index + 1}`
        );
      }
    } finally {
      if (currentSector === 3) window.Cinema.setActive(true);
      transitionActive = false;
      journeyExperience.removeAttribute("aria-busy");

      if (pendingPopstate !== null) {
        const target = pendingPopstate;
        pendingPopstate = null;
        if (target !== currentSector) {
          goToSector(target, {
            pushHistory: false,
            reverse: target < currentSector
          });
        }
      }
    }
  }

  async function travelToFuture() {
    if (transitionActive) return;

    transitionActive = true;
    journeyExperience.setAttribute("aria-busy", "true");
    try {
      const travelOptions = { variant: "future", label: "FUTURE" };
      if (!isDuelCompleted()) travelOptions.onEncounter = runChronosFinale;
      await window.TimeMachine.travel(travelOptions);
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
  document.querySelectorAll("[data-back-sector]").forEach((button) => {
    button.addEventListener("click", () => {
      goToSector(Number(button.dataset.backSector), { reverse: true });
    });
  });
  document.querySelector("[data-back-mission]").addEventListener("click", () => {
    try {
      localStorage.setItem("ta-mode", "journey");
    } catch (error) {
      console.warn("Could not save Journey Mode before returning to the mission.", error);
    }
    window.location.assign("../index.html");
  });
  document.querySelector("[data-travel-future]").addEventListener("click", () => {
    travelToFuture().catch((error) => {
      console.error("Could not complete the Future transition.", error);
    });
  });
  document.querySelectorAll("[data-open-record]").forEach((link) => {
    link.addEventListener("click", (event) => {
      event.preventDefault();
      openAcademicRecord(Number(link.dataset.openRecord));
    });
  });
  viewerClose.addEventListener("click", () => recordViewer.close());
  recordViewer.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      recordViewer.close();
    }
  });
  recordViewer.addEventListener("close", () => {
    if (recordOpener?.isConnected) recordOpener.focus({ preventScroll: true });
  });

  renderTimeline();

  window.addEventListener("popstate", () => {
    const target = sectorIndexFromHash();
    if (target === null) return;
    if (transitionActive) {
      pendingPopstate = target;
      return;
    }
    if (target !== currentSector) {
      goToSector(target, {
        pushHistory: false,
        reverse: target < currentSector
      });
    }
  });

  async function initializeJourney() {
    const isDeparture = window.location.hash === "#depart";
    let initialSector = sectorIndexFromHash();
    if (isDeparture) {
      transitionActive = true;
      journeyExperience.setAttribute("aria-busy", "true");
      await window.TimeMachine.travel({ variant: "past", label: "ORIGIN", cameo: "shadow" });
      transitionActive = false;
      journeyExperience.removeAttribute("aria-busy");
      initialSector = 0;
    }

    if (initialSector === null) initialSector = 0;
    replaceSectorHistory(initialSector);
    document.documentElement.classList.remove("is-departing");
    showScene(initialSector, isDeparture);
  }

  initializeJourney();
})();
