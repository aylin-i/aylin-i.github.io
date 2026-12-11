const missionPage = document.querySelector(".mission-page");
const modeInputs = Array.from(document.querySelectorAll('input[name="page-mode"]'));
const progressPanel = document.querySelector("#mission-progress");
const chronoCount = document.querySelector("#chrono-count");
const chronoKeys = Array.from(document.querySelectorAll(".chrono-key"));
const aiPercent = document.querySelector("#ai-percent");
const aiProgressTrack = document.querySelector(".ai-progress-track");
const aiProgressFill = document.querySelector("#ai-progress-fill");
const aiMessage = document.querySelector("#ai-message");
const personalSector = document.querySelector("#personal-records");
const academicSector = document.querySelector("#academic-database");
const personalGame = personalSector.querySelector('.sector-game[data-game="personal"]');
const academicGame = academicSector.querySelector('.sector-game[data-game="academic"]');
const interactedGames = new Set();
const correctAcademicOrder = ["GRADE 5", "GRADE 9", "GRADE 10", "GRADE 11", "GRADUATION", "ADMISSION", "NOW"];
let chronoKeyCount = 0;
let reconstruction = 0;

const hints = {
  personal: "Check the languages table in the original archive.",
  academic: "School comes before university."
};

function setMode(mode) {
  const missionMode = mode === "mission";
  missionPage.classList.toggle("mission-mode", missionMode);
  missionPage.classList.toggle("manual-mode", !missionMode);
  progressPanel.hidden = !missionMode;

  document.querySelectorAll(".sector-game").forEach((game) => {
    const solved = game.closest(".sector").classList.contains("is-solved");
    game.hidden = !missionMode || (solved && game.dataset.game !== "locked");
  });
}

function addKey() {
  if (chronoKeyCount >= chronoKeys.length) {
    return;
  }

  chronoKeys[chronoKeyCount].classList.add("is-lit");
  chronoKeyCount += 1;
  chronoCount.textContent = `${chronoKeyCount}/4`;
}

function raiseAI(amount) {
  reconstruction = Math.min(100, reconstruction + amount);
  aiPercent.textContent = `${reconstruction}%`;
  aiProgressTrack.setAttribute("aria-valuenow", String(reconstruction));
  aiProgressFill.style.width = `${reconstruction}%`;
}

function showAIMessage(text) {
  aiMessage.textContent = text;
}

function registerGameInteraction(gameName) {
  if (interactedGames.has(gameName)) {
    return;
  }

  interactedGames.add(gameName);
  raiseAI(10);
  showAIMessage("RECONSTRUCTION ADVANCING.");
}

function setFeedback(game, text) {
  const feedback = game.querySelector(".game-feedback");
  if (feedback) {
    feedback.textContent = text;
  }
}

function createMoveButton(direction, grade) {
  const button = document.createElement("button");
  button.className = "move-record";
  button.type = "button";
  button.dataset.move = direction;
  button.setAttribute("aria-label", `Move ${grade} ${direction === "up" ? "earlier" : "later"}`);
  button.textContent = direction === "up" ? "▲" : "▼";
  return button;
}

function updateMoveButtons(list) {
  const cards = Array.from(list.children);
  cards.forEach((card, index) => {
    card.querySelector('[data-move="up"]').disabled = index === 0;
    card.querySelector('[data-move="down"]').disabled = index === cards.length - 1;
    card.setAttribute("aria-posinset", String(index + 1));
    card.setAttribute("aria-setsize", String(cards.length));
  });
}

function buildAcademicGame() {
  // Clone the original timeline so Manual Mode and the puzzle share the same record text.
  const sourceRecords = Array.from(academicSector.querySelectorAll(".academic-records > li"));
  const list = academicGame.querySelector(".repair-order");
  const shuffledIndexes = [2, 5, 1, 6, 0, 4, 3];

  shuffledIndexes.forEach((index) => {
    const card = sourceRecords[index].cloneNode(true);
    const grade = card.querySelector(".academic-grade").textContent.trim();
    const controls = document.createElement("div");
    controls.className = "record-move-controls";
    controls.append(createMoveButton("up", grade), createMoveButton("down", grade));
    card.classList.add("repair-card");
    card.dataset.grade = grade;
    card.append(controls);
    list.append(card);
  });

  updateMoveButtons(list);
}

function moveAcademicCard(button) {
  const card = button.closest(".repair-card");
  const list = card.parentElement;

  if (button.dataset.move === "up" && card.previousElementSibling) {
    list.insertBefore(card, card.previousElementSibling);
  } else if (button.dataset.move === "down" && card.nextElementSibling) {
    list.insertBefore(card.nextElementSibling, card);
  }

  updateMoveButtons(list);
}

function revealSector(sector, game, message) {
  if (sector.classList.contains("is-solved")) {
    return;
  }

  sector.classList.add("is-solved");
  game.hidden = true;
  game.removeAttribute("aria-busy");
  addKey();
  raiseAI(10);
  showAIMessage(message);
}

function finishPersonalRepair() {
  revealSector(personalSector, personalGame, "PERSONAL MEMORIES ACQUIRED.");
}

function restorePersonalMemory() {
  if (personalGame.dataset.restoring === "true") {
    return;
  }

  personalGame.dataset.restoring = "true";
  personalGame.setAttribute("aria-busy", "true");
  personalGame.querySelectorAll(".field-trigger, .answer-option, .hint-button").forEach((button) => {
    button.disabled = true;
  });
  personalGame.querySelector(".game-memory").classList.add("is-clearing");
  showAIMessage("MEMORY RESTORATION IN PROGRESS.");

  // Give the photographs time to clear, unless reduced motion is preferred.
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    finishPersonalRepair();
    return;
  }

  window.setTimeout(finishPersonalRepair, 3000);
}

function verifyPersonalField(option) {
  const field = option.closest(".corrupted-field");
  const selectedAnswer = option.textContent.trim().replace(/^Born: /, "");

  if (selectedAnswer !== field.dataset.correct) {
    field.classList.remove("is-rejected");
    void field.offsetWidth;
    field.classList.add("is-rejected");
    showAIMessage("CORRECTION REJECTED.");
    window.setTimeout(() => field.classList.remove("is-rejected"), 450);
    return;
  }

  field.classList.remove("is-rejected");
  field.classList.add("is-verified");
  field.querySelector(".field-trigger").setAttribute("aria-expanded", "false");
  field.querySelector(".field-trigger").disabled = true;
  field.querySelector(".field-status").textContent = "✓ VERIFIED";
  field.querySelector(".answer-options").hidden = true;

  const verifiedCount = personalGame.querySelectorAll(".corrupted-field.is-verified").length;
  if (verifiedCount === personalGame.querySelectorAll(".corrupted-field").length) {
    restorePersonalMemory();
  } else {
    showAIMessage("FIELD VERIFIED.");
  }
}

function verifyAcademicOrder() {
  const list = academicGame.querySelector(".repair-order");
  const currentOrder = Array.from(list.children, (card) => card.dataset.grade);
  const correctPositions = currentOrder.filter((grade, index) => grade === correctAcademicOrder[index]).length;

  if (correctPositions === correctAcademicOrder.length) {
    revealSector(academicSector, academicGame, "KNOWLEDGE ACQUISITION COMPLETE.");
    return;
  }

  const feedback = `${correctPositions} of 7 cards are in the correct position.`;
  setFeedback(academicGame, feedback);
  showAIMessage(`ORDER REJECTED · ${correctPositions} OF 7 CARDS IN THE CORRECT POSITION.`);
}

function handleGameClick(event) {
  const game = event.target.closest(".sector-game[data-game]");
  if (!game || game.hidden || game.dataset.game === "locked") {
    return;
  }

  registerGameInteraction(game.dataset.game);

  const hintButton = event.target.closest("[data-hint]");
  if (hintButton) {
    const hint = hints[hintButton.dataset.hint];
    setFeedback(game, hint);
    showAIMessage(hint.toUpperCase());
    return;
  }

  if (event.target.closest('[data-action="verify-academic"]')) {
    verifyAcademicOrder();
    return;
  }

  const moveButton = event.target.closest("[data-move]");
  if (moveButton && !moveButton.disabled) {
    moveAcademicCard(moveButton);
    return;
  }

  const fieldTrigger = event.target.closest(".field-trigger");
  if (fieldTrigger && !fieldTrigger.disabled) {
    const field = fieldTrigger.closest(".corrupted-field");
    const options = field.querySelector(".answer-options");
    options.hidden = !options.hidden;
    fieldTrigger.setAttribute("aria-expanded", String(!options.hidden));
    return;
  }

  const answerOption = event.target.closest(".answer-option");
  if (answerOption) {
    verifyPersonalField(answerOption);
  }
}

function initializeMissionMode() {
  buildAcademicGame();
  modeInputs.forEach((input) => {
    input.addEventListener("change", () => {
      if (input.checked) {
        setMode(input.value);
      }
    });
  });
  missionPage.addEventListener("click", handleGameClick);
  setMode("mission");
}

initializeMissionMode();
