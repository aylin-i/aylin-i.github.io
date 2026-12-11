const room = document.querySelector("#library-room");
const panel = document.querySelector("#puzzle-panel");
const puzzleContent = document.querySelector("#puzzle-content");
const welcome = panel.querySelector(".puzzle-welcome");
const keyCount = document.querySelector("#key-count");
const skipButton = document.querySelector("#skip-game");
const openSecretButton = document.querySelector("#open-secret-shelf");
const goldenBook = document.querySelector("#golden-book");
const galleryInstructions = document.querySelector("#gallery-instructions");
const shelves = Array.from(room.querySelectorAll("[data-shelf]"));
const hiddenObjects = Array.from(room.querySelectorAll("[data-object]"));
const collectionCards = Array.from(document.querySelectorAll("[data-collection]"));
const totalKeys = 4;
const correctPlaces = ["izmir", "baku", "lyceum", "ada"];
const greetings = {
  privet: "Russian",
  salam: "Azerbaijani",
  merhaba: "Turkish",
  hello: "English"
};
const hints = {
  biography: "The journey begins in Izmir and ends at ADA University.",
  atlas: "Привет is Russian; Salam is Azerbaijani.",
  gallery: "Look near the floor at the far left, the far right, and the center.",
  laboratory: "Shift every letter one place backward. D becomes C."
};
const unlocked = new Set();
let activeShelf = "";
let selectedBook = null;
let draggedItem = null;

const clearBookSelection = () => {
  selectedBook = null;
  puzzleContent.querySelectorAll(".timeline-book").forEach((book) => book.setAttribute("aria-pressed", "false"));
};

const setFeedback = (message) => {
  const feedback = puzzleContent.querySelector("[data-feedback]");
  if (feedback) {
    feedback.textContent = message;
  }
};

const updateKeys = () => {
  keyCount.textContent = String(unlocked.size);
  if (unlocked.size === totalKeys) {
    document.querySelector("#secret-shelf").hidden = false;
  }
};

const setGalleryMode = (enabled) => {
  room.classList.toggle("gallery-active", enabled);
  galleryInstructions.hidden = !enabled;
  hiddenObjects.forEach((object) => {
    object.setAttribute("tabindex", enabled ? "0" : "-1");
  });
};

const unlockShelf = (shelfId) => {
  if (unlocked.has(shelfId)) {
    setFeedback("This collection is already open. Its golden key is yours.");
    return;
  }

  unlocked.add(shelfId);
  document.querySelector(`[data-collection="${shelfId}"]`).hidden = false;
  room.querySelector(`[data-shelf="${shelfId}"]`).classList.add("is-unlocked");
  setFeedback("Solved! The collection is revealed, and you found a golden key.");
  updateKeys();
};

const activateShelf = (shelfId) => {
  setGalleryMode(false);
  clearBookSelection();
  shelves.forEach((shelf) => shelf.classList.toggle("is-active", shelf.dataset.shelf === shelfId));
  activeShelf = shelfId;
  puzzleContent.replaceChildren(document.querySelector(`#${shelfId}-puzzle`).content.cloneNode(true));
  puzzleContent.hidden = false;
  welcome.hidden = true;

  const heading = puzzleContent.querySelector("h2");
  if (heading) {
    heading.focus({ preventScroll: true });
  }

  if (shelfId === "gallery") {
    hiddenObjects.forEach((object) => {
      const status = puzzleContent.querySelector(`[data-object-status="${object.dataset.object}"]`);
      if (status && object.classList.contains("is-found")) {
        status.classList.add("is-found");
        status.querySelector("span").textContent = "Found!";
      }
    });
  }

  if (shelfId === "gallery" && !unlocked.has(shelfId)) {
    setGalleryMode(true);
  } else if (unlocked.has(shelfId)) {
    setFeedback("This collection is already open. Its golden key is yours.");
  }
};

const openShelf = (shelfId) => {
  if (activeShelf === shelfId && !puzzleContent.hidden) {
    clearBookSelection();
    puzzleContent.hidden = true;
    welcome.hidden = false;
    activeShelf = "";
    setGalleryMode(false);
    shelves.forEach((shelf) => shelf.classList.remove("is-active"));
    return;
  }
  activateShelf(shelfId);
};

const checkTimeline = () => {
  const list = puzzleContent.querySelector(".timeline-list");
  const order = Array.from(list.querySelectorAll(".timeline-item"), (item) => item.dataset.place);
  if (order.every((place, index) => place === correctPlaces[index])) {
    unlockShelf("biography");
  } else {
    setFeedback("Not quite yet. Try another order, then check again.");
  }
};

const checkMatches = (form) => {
  const entries = new FormData(form);
  const hasAllMatches = Object.entries(greetings).every(([greeting, language]) => entries.get(greeting) === language);
  if (hasAllMatches) {
    unlockShelf("atlas");
  } else {
    setFeedback("Some matches need another look. Try again.");
  }
};

const checkDecode = (form) => {
  const answer = new FormData(form).get("answer");
  if (typeof answer === "string" && answer.trim().toUpperCase() === "CODE") {
    unlockShelf("laboratory");
  } else {
    setFeedback("That word does not fit the inscription. Give it another try.");
  }
};

const reorderTimeline = (list, source, target) => {
  if (!source || !target || source === target) {
    return;
  }
  const items = Array.from(list.children);
  const from = items.indexOf(source);
  const to = items.indexOf(target);
  items.splice(to, 0, items.splice(from, 1)[0]);
  list.replaceChildren(...items);
  clearBookSelection();
};

const findObject = (object) => {
  if (!room.classList.contains("gallery-active") || object.classList.contains("is-found")) {
    return;
  }

  object.classList.add("is-found");
  const status = puzzleContent.querySelector(`[data-object-status="${object.dataset.object}"]`);
  if (status) {
    status.classList.add("is-found");
    status.querySelector("span").textContent = "Found!";
  }

  const found = hiddenObjects.filter((item) => item.classList.contains("is-found")).length;
  if (found === hiddenObjects.length) {
    unlockShelf("gallery");
    setGalleryMode(false);
  } else {
    setFeedback(`${found} of ${hiddenObjects.length} objects found. Keep looking!`);
  }
};

const skipGame = () => {
  ["biography", "atlas", "gallery", "laboratory"].forEach((shelfId) => {
    unlocked.add(shelfId);
    document.querySelector(`[data-collection="${shelfId}"]`).hidden = false;
    room.querySelector(`[data-shelf="${shelfId}"]`).classList.add("is-unlocked");
  });
  document.querySelector("#secret-shelf").hidden = false;
  clearBookSelection();
  puzzleContent.hidden = true;
  welcome.hidden = false;
  activeShelf = "";
  shelves.forEach((shelf) => shelf.classList.remove("is-active"));
  setGalleryMode(false);
  updateKeys();
  skipButton.textContent = "All shelves revealed";
  skipButton.disabled = true;
  skipButton.classList.add("skip-complete");
  skipButton.setAttribute("aria-label", "All library collections revealed");
};

shelves.forEach((shelf) => {
  shelf.addEventListener("click", () => openShelf(shelf.dataset.shelf));
  shelf.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      openShelf(shelf.dataset.shelf);
    }
  });
});

room.addEventListener("click", (event) => {
  const object = event.target.closest("[data-object]");
  if (object) {
    findObject(object);
  }
});

room.addEventListener("keydown", (event) => {
  const object = event.target.closest("[data-object]");
  if (object && (event.key === "Enter" || event.key === " ")) {
    event.preventDefault();
    findObject(object);
  }
});

puzzleContent.addEventListener("click", (event) => {
  const hintButton = event.target.closest('[data-action="hint"]');
  if (hintButton) {
    setFeedback(hints[activeShelf]);
    if (activeShelf === "gallery") {
      hiddenObjects.filter((object) => !object.classList.contains("is-found")).forEach((object) => object.classList.add("is-hinted"));
    }
    return;
  }

  if (event.target.closest('[data-action="check-timeline"]')) {
    checkTimeline();
    return;
  }

  const book = event.target.closest(".timeline-book");
  if (book) {
    const item = book.closest(".timeline-item");
    const list = item.parentElement;
    if (selectedBook && selectedBook !== item) {
      const items = Array.from(list.children);
      const firstIndex = items.indexOf(selectedBook);
      const secondIndex = items.indexOf(item);
      items[firstIndex] = item;
      items[secondIndex] = selectedBook;
      list.replaceChildren(...items);
      clearBookSelection();
    } else if (selectedBook === item) {
      clearBookSelection();
    } else {
      selectedBook = item;
      list.querySelectorAll(".timeline-book").forEach((button) => {
        button.setAttribute("aria-pressed", String(button.closest(".timeline-item") === item));
      });
    }
  }
});

puzzleContent.addEventListener("dragstart", (event) => {
  const item = event.target.closest(".timeline-item");
  if (item) {
    clearBookSelection();
    draggedItem = item;
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", item.dataset.place);
  }
});

puzzleContent.addEventListener("dragover", (event) => {
  if (event.target.closest(".timeline-item")) {
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
  }
});

puzzleContent.addEventListener("drop", (event) => {
  const target = event.target.closest(".timeline-item");
  if (target) {
    event.preventDefault();
    reorderTimeline(target.parentElement, draggedItem, target);
    draggedItem = null;
  }
});

puzzleContent.addEventListener("dragend", () => {
  draggedItem = null;
});

puzzleContent.addEventListener("submit", (event) => {
  event.preventDefault();
  const form = event.target;
  if (form.matches('[data-form="atlas"]')) {
    checkMatches(form);
  } else if (form.matches('[data-form="laboratory"]')) {
    checkDecode(form);
  }
});

skipButton.addEventListener("click", skipGame);

openSecretButton.addEventListener("click", () => {
  goldenBook.hidden = false;
  openSecretButton.setAttribute("aria-expanded", "true");
  goldenBook.querySelector("#golden-book-title").focus();
  goldenBook.classList.remove("is-celebrating");
  requestAnimationFrame(() => goldenBook.classList.add("is-celebrating"));
});
