const missionPage = document.querySelector(".mission-page");
const modules = Array.from(document.querySelectorAll(".repair-module"));
const chronoKeys = Array.from(document.querySelectorAll(".chrono-key"));
const chronoCount = document.querySelector("#chrono-count");
const controlPercent = document.querySelector("#control-percent");
const controlTrack = document.querySelector(".control-track");
const controlFill = document.querySelector("#control-fill");
const chronosMessage = document.querySelector("#chronos-message");
const modulesVisibilityToggle = document.querySelector("#modules-visibility-toggle");
const coordinateSlots = Array.from(document.querySelectorAll("[data-fragment-slot]"));
const coordinateCards = Array.from(document.querySelectorAll("[data-coordinate-card]"));
const powerModule = document.querySelector('[data-subsystem="1"]');
const decoderModule = document.querySelector('[data-subsystem="2"]');
const scopeModule = document.querySelector('[data-subsystem="3"]');
const coordinateModule = document.querySelector('[data-subsystem="4"]');
const decoderForm = decoderModule.querySelector(".decoder-form");
const decoderInput = decoderForm.querySelector("input");
const powerSwitches = Array.from(powerModule.querySelectorAll("[data-switch]"));
const frequencyControl = document.querySelector("#frequency-control");
const amplitudeControl = document.querySelector("#amplitude-control");
const digitWheels = Array.from(document.querySelectorAll(".digit-wheel"));
const engageButton = document.querySelector("#engage-coordinate");
const endingPanel = document.querySelector("#ending-panel");
const corruptionLog = document.querySelector("#corruption-log");
const endingReveal = document.querySelector("#ending-reveal");
const resetMachine = document.querySelector("#reset-machine");
const switchStates = new Map([["A", false], ["B", false], ["C", false]]);
const solvedSubsystems = new Set();
const recoveredFragments = new Map();
const storagePrefix = "timeArchiveRepairSubsystem";
const lastMessageKey = "timeArchiveLastChronosMessage";
const duelCompletionKey = "timeArchiveDuelCompleted";
const allowedFragments = new Set(coordinateSlots.map((slot) => slot.dataset.fragmentSlot));
const hints = {
  1: "Two switches must be ON, and one must be OFF.",
  2: "Only the last three positions are 1: 4 + 2 + 1.",
  3: "Count the peaks of the dashed wave first, then match its height using the grid.",
  4: "Write ERA, then DECADE, then YEAR, side by side."
};
const repairedMessages = {
  1: "CHRONOS-9: POWER RESTORED. IRRELEVANT. I STILL CONTROL THE SIGNALS.",
  2: "CHRONOS-9: SIGNAL DECODED. YOU ARE PERSISTENT, TECHNICIAN.",
  3: "CHRONOS-9: SIGNAL STABILISED. IT CHANGES NOTHING. THE JUMP IS MINE.",
  4: "CHRONOS-9: COORDINATES LOCKED. THE JUMP IS MINE."
};
const digitValues = [0, 0, 0, 0];
let switchFlipCount = 0;
let decoderWrongAttempts = 0;
let scopeControlChanges = 0;
let coordinateWrongAttempts = 0;
let modulesVisible = true;
let endingStarted = false;
let arcadeDuelLaunched = false;

function showChronosMessage(text) {
  chronosMessage.textContent = text;
}

function updateModuleState(number, repaired) {
  const module = document.querySelector(`[data-subsystem="${number}"]`);
  const sector = module.closest(".sector");
  const statusLabel = module.querySelector("[data-status-label]");
  module.classList.toggle("is-corrupted", !repaired);
  module.classList.toggle("is-repaired", repaired);
  sector.classList.toggle("is-system-corrupted", !repaired);
  sector.classList.toggle("is-system-repaired", repaired);
  statusLabel.textContent = repaired ? "ONLINE" : "OFFLINE";
}

// Keep progress, recovered coordinate parts, and the control meter in sync.
function updateStatusBar() {
  const repairedCount = solvedSubsystems.size;
  const remainingControl = Math.max(0, 100 - repairedCount * 25);

  chronoCount.textContent = `${repairedCount}/4`;
  chronoKeys.forEach((key) => {
    key.classList.toggle("is-lit", solvedSubsystems.has(Number(key.dataset.key)));
  });

  controlPercent.textContent = `${remainingControl}%`;
  controlTrack.setAttribute("aria-valuenow", String(remainingControl));
  controlFill.style.width = `${remainingControl}%`;

  coordinateSlots.forEach((slot) => {
    const fragment = recoveredFragments.get(slot.dataset.fragmentSlot);
    const output = slot.querySelector("output");
    output.textContent = fragment || slot.dataset.placeholder;
    slot.classList.toggle("is-recovered", Boolean(fragment));
  });

  coordinateCards.forEach((card) => {
    const fragment = recoveredFragments.get(card.dataset.coordinateCard);
    card.querySelector("[data-coordinate-value]").textContent = fragment || "—";
    card.classList.toggle("is-recovered", Boolean(fragment));
  });

  updateCoordinatePrerequisite();
}

function updateCoordinatePrerequisite() {
  const fragmentsReady = [1, 2, 3].every((number) => solvedSubsystems.has(number));
  engageButton.disabled = !fragmentsReady || solvedSubsystems.has(4);
  coordinateModule.querySelector("#coordinate-requirement").hidden = fragmentsReady;
}

// Persist a repair before updating its visible state.
function repairSubsystem(number, fragmentLabel, fragmentValue, message) {
  if (solvedSubsystems.has(number)) {
    return;
  }

  if (!allowedFragments.has(fragmentLabel)) {
    throw new Error(`Unknown time-coordinate fragment: ${fragmentLabel}`);
  }

  sessionStorage.setItem(
    `${storagePrefix}${number}`,
    `${fragmentLabel}|${fragmentValue}|${encodeURIComponent(message)}`
  );
  sessionStorage.setItem(lastMessageKey, message);
  solvedSubsystems.add(number);
  recoveredFragments.set(fragmentLabel, fragmentValue);
  updateModuleState(number, true);
  updateStatusBar();
  showChronosMessage(message);

  if (number === 1) {
    powerSwitches.forEach((button) => {
      button.disabled = true;
    });
    powerModule.querySelector('[data-solution="1"]').hidden = true;
  }

  if (number === 2) {
    decoderInput.value = "7";
    decoderInput.disabled = true;
    decoderForm.querySelector('[type="submit"]').disabled = true;
    decoderModule.querySelector('[data-solution="2"]').hidden = true;
  }

  if (number === 3) {
    frequencyControl.disabled = true;
    amplitudeControl.disabled = true;
    scopeModule.querySelector('[data-solution="3"]').hidden = true;
    scopeModule.querySelector("#signal-result").hidden = false;
  }

  if (number === 4) {
    digitWheels.forEach((wheel) => {
      wheel.querySelectorAll("button").forEach((button) => {
        button.disabled = true;
      });
    });
    coordinateModule.querySelector('[data-solution="4"]').hidden = true;
    launchArcadeDuel();
  }
}

function restoreSavedRepairs() {
  modules.forEach((module) => {
    updateModuleState(Number(module.dataset.subsystem), false);
  });

  for (let number = 1; number <= modules.length; number += 1) {
    const savedValue = sessionStorage.getItem(`${storagePrefix}${number}`);
    if (savedValue === null) {
      continue;
    }

    const parts = savedValue.split("|");
    const fragmentLabel = parts[0];
    const fragmentValue = parts[1];
    if (parts.length < 2 || !allowedFragments.has(fragmentLabel) || !fragmentValue) {
      throw new Error(`Invalid saved repair data for subsystem ${number}`);
    }

    solvedSubsystems.add(number);
    recoveredFragments.set(fragmentLabel, fragmentValue);
    updateModuleState(number, true);
  }

  if (solvedSubsystems.has(1)) {
    switchStates.set("A", true);
    switchStates.set("B", true);
    switchStates.set("C", false);
  }

  powerSwitches.forEach((button) => {
    const isOn = switchStates.get(button.dataset.switch);
    button.setAttribute("aria-pressed", String(isOn));
    button.querySelector("output").textContent = isOn ? "ON" : "OFF";
    renderCircuitSwitch(button.dataset.switch, isOn);
    button.disabled = solvedSubsystems.has(1);
  });

  decoderInput.value = solvedSubsystems.has(2) ? "7" : "";
  decoderInput.disabled = solvedSubsystems.has(2);
  decoderForm.querySelector('[type="submit"]').disabled = solvedSubsystems.has(2);

  updatePowerGrid();
  initializeOscilloscope();
  restoreCoordinateWheels();
  updateStatusBar();

  const storedMessage = sessionStorage.getItem(lastMessageKey);
  if (storedMessage) {
    showChronosMessage(storedMessage);
  } else {
    const lastRepairedNumber = Math.max(0, ...solvedSubsystems);
    showChronosMessage(
      lastRepairedNumber ? repairedMessages[lastRepairedNumber] : "CHRONOS-9: MACHINE CONTROL ACQUIRED. ARCHIVE SYSTEMS CORRUPTED."
    );
    if (lastRepairedNumber) {
      sessionStorage.setItem(lastMessageKey, repairedMessages[lastRepairedNumber]);
    }
  }

  if (solvedSubsystems.has(4)) {
    if (sessionStorage.getItem(duelCompletionKey) === "true") {
      showFinishedEnding();
      showChronosMessage("CHRONOS-9: CONTROL LOST.");
    } else {
      launchArcadeDuel();
    }
  }
}

function setWirePower(name, powered) {
  document.querySelector(`[data-wire="${name}"]`).classList.toggle("is-powered", powered);
}

function renderCircuitSwitch(name, isOn) {
  document.querySelector(`[data-switch-symbol="${name}"]`).classList.toggle("is-closed", isOn);
}

function updatePowerGrid() {
  const aOn = switchStates.get("A");
  const bOn = switchStates.get("B");
  const cOn = switchStates.get("C");
  const bothInputsOn = aOn && bOn;
  const invertedC = !cOn;
  const lampIsOn = bothInputsOn && invertedC;

  setWirePower("switch-a", aOn);
  setWirePower("switch-b", bOn);
  setWirePower("and-one", bothInputsOn);
  setWirePower("switch-c", cOn);
  setWirePower("not-gate", invertedC);
  setWirePower("lamp", lampIsOn);
  document.querySelector('[data-gate="and-one"]').classList.toggle("is-powered", bothInputsOn);
  document.querySelector('[data-gate="not"]').classList.toggle("is-powered", invertedC);
  document.querySelector('[data-gate="and-two"]').classList.toggle("is-powered", lampIsOn);
  document.querySelector("[data-lamp]").classList.toggle("is-lit", lampIsOn);

  const lampStatus = powerModule.querySelector("#lamp-status");
  lampStatus.textContent = `ARCHIVE LAMP: ${lampIsOn ? "ON" : "OFF"}`;
  lampStatus.classList.toggle("is-lit", lampIsOn);
  return lampIsOn;
}

function handleSwitch(button) {
  if (solvedSubsystems.has(1)) {
    return;
  }

  const switchName = button.dataset.switch;
  const isOn = !switchStates.get(switchName);
  switchStates.set(switchName, isOn);
  button.setAttribute("aria-pressed", String(isOn));
  button.querySelector("output").textContent = isOn ? "ON" : "OFF";
  renderCircuitSwitch(switchName, isOn);
  switchFlipCount += 1;

  if (updatePowerGrid()) {
    repairSubsystem(1, "ERA", "20", repairedMessages[1]);
    return;
  }

  if (switchFlipCount >= 8) {
    powerModule.querySelector('[data-solution="1"]').hidden = false;
  }
}

function handleDecoderSubmit(event) {
  event.preventDefault();
  if (solvedSubsystems.has(2)) {
    return;
  }

  const rawValue = decoderInput.value.trim();
  const value = Number(rawValue);
  if (!rawValue || !Number.isInteger(value) || value !== 7) {
    decoderWrongAttempts += 1;
    showChronosMessage("CHRONOS-9: INCORRECT. HUMANS CALCULATE SO SLOWLY.");
    if (decoderWrongAttempts >= 3) {
      decoderModule.querySelector('[data-solution="2"]').hidden = false;
    }
    return;
  }

  repairSubsystem(2, "DECADE", "7", repairedMessages[2]);
}

function renderOscilloscopeWave(path, frequency, amplitude) {
  const points = [];
  const centerY = 100;
  const heightPerSquare = 20;

  for (let x = 0; x <= 600; x += 3) {
    const angle = (2 * Math.PI * frequency * x) / 600;
    const y = centerY - amplitude * heightPerSquare * Math.sin(angle);
    points.push(`${x === 0 ? "M" : "L"}${x} ${y.toFixed(2)}`);
  }

  path.setAttribute("d", points.join(" "));
}

function updateOscilloscope(allowRepair) {
  const frequency = Number(frequencyControl.value);
  const amplitude = Number(amplitudeControl.value);
  const match = Math.max(0, 100 - 15 * (Math.abs(frequency - 4) + Math.abs(amplitude - 3)));

  document.querySelector("#frequency-value").textContent = String(frequency);
  document.querySelector("#amplitude-value").textContent = String(amplitude);
  document.querySelector("#signal-match").textContent = `SIGNAL MATCH: ${match}%`;
  renderOscilloscopeWave(document.querySelector("#signal-wave"), frequency, amplitude);
  renderOscilloscopeWave(document.querySelector("#target-wave"), 4, 3);

  if (match === 100) {
    scopeModule.querySelector("#signal-result").hidden = false;
    if (allowRepair && !solvedSubsystems.has(3)) {
      repairSubsystem(3, "YEAR", "7", repairedMessages[3]);
    }
  } else {
    scopeModule.querySelector("#signal-result").hidden = true;
  }
}

function handleScopeChange() {
  if (solvedSubsystems.has(3)) {
    return;
  }

  scopeControlChanges += 1;
  updateOscilloscope(true);
  if (!solvedSubsystems.has(3) && scopeControlChanges >= 12) {
    scopeModule.querySelector('[data-solution="3"]').hidden = false;
  }
}

function initializeOscilloscope() {
  if (solvedSubsystems.has(3)) {
    frequencyControl.value = "4";
    amplitudeControl.value = "3";
    frequencyControl.disabled = true;
    amplitudeControl.disabled = true;
  }

  frequencyControl.addEventListener("input", handleScopeChange);
  amplitudeControl.addEventListener("input", handleScopeChange);
  updateOscilloscope(false);
}

function renderDigitWheel(index) {
  const output = digitWheels[index].querySelector(".wheel-value");
  output.textContent = String(digitValues[index]);
  output.setAttribute("aria-label", `Digit ${index + 1}: ${digitValues[index]}`);
}

function changeDigit(index, amount) {
  if (solvedSubsystems.has(4)) {
    return;
  }
  digitValues[index] = (digitValues[index] + amount + 10) % 10;
  renderDigitWheel(index);
}

function restoreCoordinateWheels() {
  if (solvedSubsystems.has(4)) {
    [2, 0, 7, 7].forEach((value, index) => {
      digitValues[index] = value;
      digitWheels[index].querySelectorAll("button").forEach((button) => {
        button.disabled = true;
      });
    });
  }
  digitValues.forEach((value, index) => {
    digitValues[index] = value;
    renderDigitWheel(index);
  });
}

function handleCoordinateSubmit() {
  if (engageButton.disabled || solvedSubsystems.has(4)) {
    return;
  }

  if (digitValues.join("") !== "2077") {
    coordinateWrongAttempts += 1;
    showChronosMessage("CHRONOS-9: COORDINATES INVALID. TRY AGAIN, TECHNICIAN.");
    if (coordinateWrongAttempts >= 3) {
      coordinateModule.querySelector('[data-solution="4"]').hidden = false;
    }
    return;
  }

  repairSubsystem(4, "YEAR", "7", repairedMessages[4]);
}

function showSolution(number) {
  if (number === 1) {
    switchStates.set("A", true);
    switchStates.set("B", true);
    switchStates.set("C", false);
    powerSwitches.forEach((button) => {
      const isOn = switchStates.get(button.dataset.switch);
      button.setAttribute("aria-pressed", String(isOn));
      button.querySelector("output").textContent = isOn ? "ON" : "OFF";
      renderCircuitSwitch(button.dataset.switch, isOn);
    });
    updatePowerGrid();
    repairSubsystem(1, "ERA", "20", repairedMessages[1]);
    return;
  }

  if (number === 2) {
    decoderInput.value = "7";
    repairSubsystem(2, "DECADE", "7", repairedMessages[2]);
    return;
  }

  if (number === 3) {
    frequencyControl.value = "4";
    amplitudeControl.value = "3";
    updateOscilloscope(true);
    return;
  }

  [2, 0, 7, 7].forEach((value, index) => {
    digitValues[index] = value;
    renderDigitWheel(index);
  });
  handleCoordinateSubmit();
}

function showHint(number) {
  const note = document.querySelector(`[data-hint-note="${number}"]`);
  note.querySelector("[data-hint-text]").textContent = hints[number];
  note.hidden = false;
}

function handleModuleClick(event) {
  const toggleButton = event.target.closest(".module-toggle");
  if (toggleButton) {
    const body = document.querySelector(`#${toggleButton.getAttribute("aria-controls")}`);
    const expanded = toggleButton.getAttribute("aria-expanded") === "true";
    body.hidden = expanded;
    toggleButton.setAttribute("aria-expanded", String(!expanded));
    toggleButton.textContent = expanded ? "EXPAND" : "COLLAPSE";
    return;
  }

  const hintButton = event.target.closest("[data-hint]");
  if (hintButton) {
    showHint(Number(hintButton.dataset.hint));
    return;
  }

  const solutionButton = event.target.closest("[data-solution]");
  if (solutionButton) {
    showSolution(Number(solutionButton.dataset.solution));
    return;
  }

  const switchButton = event.target.closest("[data-switch]");
  if (switchButton) {
    handleSwitch(switchButton);
    return;
  }

  const wheelButton = event.target.closest(".wheel-step");
  if (wheelButton) {
    const wheel = wheelButton.closest(".digit-wheel");
    changeDigit(Number(wheel.dataset.wheel), Number(wheelButton.dataset.step));
  }
}

function handleWheelKeydown(event) {
  const wheelButton = event.target.closest(".wheel-step");
  if (!wheelButton || (event.key !== "ArrowUp" && event.key !== "ArrowDown")) {
    return;
  }

  event.preventDefault();
  const wheel = wheelButton.closest(".digit-wheel");
  changeDigit(Number(wheel.dataset.wheel), event.key === "ArrowUp" ? 1 : -1);
}

function toggleAllModules() {
  modulesVisible = !modulesVisible;
  modules.forEach((module) => {
    module.hidden = !modulesVisible;
  });
  modulesVisibilityToggle.setAttribute("aria-expanded", String(modulesVisible));
  modulesVisibilityToggle.textContent = modulesVisible ? "Hide repair modules" : "Show repair modules";
}

function finishEnding() {
  corruptionLog.hidden = true;
  endingReveal.hidden = false;
}

function showFinishedEnding() {
  endingPanel.hidden = false;
  corruptionLog.hidden = true;
  endingReveal.hidden = false;
  endingStarted = true;
}

function launchArcadeDuel() {
  if (sessionStorage.getItem(duelCompletionKey) === "true") {
    showFinishedEnding();
    showChronosMessage("CHRONOS-9: CONTROL LOST.");
    return;
  }
  if (arcadeDuelLaunched) {
    return;
  }

  arcadeDuelLaunched = true;
  showChronosMessage("CHRONOS-9: IF I CANNOT CONTROL THE MACHINE… I WILL DESTROY ITS LAST DEFENCE.");
  window.setTimeout(() => {
    showChronosMessage("INITIATING FINAL SYSTEM OVERRIDE.");
    window.setTimeout(() => {
      window.ArcadeDuel.start({
        onWin: startEnding,
        onSkip: startEnding
      });
    }, 1100);
  }, 1700);
}

function startEnding() {
  if (endingStarted) {
    return;
  }

  endingStarted = true;
  endingPanel.hidden = false;
  corruptionLog.hidden = false;
  endingReveal.hidden = true;
  showChronosMessage("CALCULATING JUMP TO 2077…");

  window.setTimeout(() => {
    showChronosMessage("ERROR: FUTURE NOT YET WRITTEN.");
  }, 1900);

  window.setTimeout(() => {
    showChronosMessage("CONTROL LOST.");
    corruptionLog.classList.add("is-burning");

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      corruptionLog.classList.add("is-ash");
      window.setTimeout(finishEnding, 600);
    } else {
      window.setTimeout(finishEnding, 2400);
    }
  }, 3800);
}

function resetProgress(event) {
  event.preventDefault();
  for (let number = 1; number <= 4; number += 1) {
    sessionStorage.removeItem(`${storagePrefix}${number}`);
  }
  sessionStorage.removeItem(lastMessageKey);
  sessionStorage.removeItem(duelCompletionKey);
  window.location.reload();
}

function initializeRepairModules() {
  missionPage.addEventListener("click", handleModuleClick);
  missionPage.querySelector(".decoder-form").addEventListener("submit", handleDecoderSubmit);
  missionPage.querySelector(".digit-wheels").addEventListener("keydown", handleWheelKeydown);
  engageButton.addEventListener("click", handleCoordinateSubmit);
  modulesVisibilityToggle.addEventListener("click", toggleAllModules);
  resetMachine.addEventListener("click", resetProgress);
  restoreSavedRepairs();
}

initializeRepairModules();
