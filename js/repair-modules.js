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
const powerModule = document.querySelector('[data-subsystem="1"]');
const decoderModule = document.querySelector('[data-subsystem="2"]');
const decoderForm = decoderModule.querySelector(".decoder-form");
const decoderInput = decoderForm.querySelector("input");
const powerSwitches = Array.from(powerModule.querySelectorAll("[data-switch]"));
const switchStates = new Map([["A", false], ["B", false], ["C", false]]);
const solvedSubsystems = new Set();
const recoveredFragments = new Map();
const storagePrefix = "timeArchiveRepairSubsystem";
const allowedFragments = new Set(coordinateSlots.map((slot) => slot.dataset.fragmentSlot));
const hints = {
  1: "Two switches must be ON, and one must be OFF.",
  2: "Only the last three positions are 1: 4 + 2 + 1.",
  3: "Repair tools are loading for the oscilloscope.",
  4: "Repair tools are loading for the chrono-coordinates."
};
let switchFlipCount = 0;
let decoderWrongAttempts = 0;
let modulesVisible = true;

// Route all subsystem dialogue through the shared live status line.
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
}

// Persist the repaired module before reflecting it in the page UI.
function repairSubsystem(number, fragmentLabel, fragmentValue, message) {
  if (solvedSubsystems.has(number)) {
    return;
  }

  if (!allowedFragments.has(fragmentLabel)) {
    throw new Error(`Unknown time-coordinate fragment: ${fragmentLabel}`);
  }

  sessionStorage.setItem(`${storagePrefix}${number}`, `${fragmentLabel}|${fragmentValue}`);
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
    decoderInput.disabled = true;
    decoderForm.querySelector('[type="submit"]').disabled = true;
    decoderModule.querySelector('[data-solution="2"]').hidden = true;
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

    const separator = savedValue.indexOf("|");
    const fragmentLabel = savedValue.slice(0, separator);
    const fragmentValue = savedValue.slice(separator + 1);
    if (separator < 0 || !allowedFragments.has(fragmentLabel) || fragmentValue.length === 0) {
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

  decoderInput.disabled = solvedSubsystems.has(2);
  decoderForm.querySelector('[type="submit"]').disabled = solvedSubsystems.has(2);
  updatePowerGrid();
  updateStatusBar();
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
    repairSubsystem(1, "ERA", "20", "CHRONOS-9: POWER RESTORED. IRRELEVANT. I STILL CONTROL THE SIGNALS.");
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

  repairSubsystem(2, "DECADE", "7", "CHRONOS-9: SIGNAL DECODED. YOU ARE PERSISTENT, TECHNICIAN.");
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
    repairSubsystem(1, "ERA", "20", "CHRONOS-9: POWER RESTORED. IRRELEVANT. I STILL CONTROL THE SIGNALS.");
    return;
  }

  decoderInput.value = "7";
  repairSubsystem(2, "DECADE", "7", "CHRONOS-9: SIGNAL DECODED. YOU ARE PERSISTENT, TECHNICIAN.");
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
    showChronosMessage(`CHRONOS-9: ${hints[hintButton.dataset.hint]}`);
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
  }
}

function toggleAllModules() {
  modulesVisible = !modulesVisible;
  modules.forEach((module) => {
    module.hidden = !modulesVisible;
  });
  modulesVisibilityToggle.setAttribute("aria-expanded", String(modulesVisible));
  modulesVisibilityToggle.textContent = modulesVisible ? "Hide repair modules" : "Show repair modules";
}

function initializeRepairModules() {
  missionPage.addEventListener("click", handleModuleClick);
  missionPage.querySelector(".decoder-form").addEventListener("submit", handleDecoderSubmit);
  modulesVisibilityToggle.addEventListener("click", toggleAllModules);
  restoreSavedRepairs();
}

initializeRepairModules();
