(() => {
  const panel = document.querySelector("#arcade-panel");
  const canvas = document.querySelector("#arcade-canvas");
  const context = canvas.getContext("2d");
  const overlay = document.querySelector("#arcade-overlay");
  const overlayMessage = document.querySelector("#arcade-overlay-message");
  const startButton = document.querySelector("#arcade-start");
  const retryButton = document.querySelector("#arcade-retry");
  const skipButton = document.querySelector("#arcade-skip");
  const soundToggle = document.querySelector("#duel-sound-toggle");
  const dialog = document.querySelector("#chronos-duel-dialog");
  const sound = window.DuelSound;
  const touchButtons = Array.from(document.querySelectorAll(".arcade-touch-controls button"));
  const coreValue = document.querySelector("#duel-core-value");
  const coreFill = document.querySelector("#duel-core-fill");
  const coreTrack = document.querySelector("#duel-core-track");
  const corruptionValue = document.querySelector("#duel-corruption-value");
  const corruptionFill = document.querySelector("#duel-corruption-fill");
  const corruptionTrack = document.querySelector("#duel-corruption-track");
  const completionKey = "timeArchiveDuelCompleted";
  const scale = 4;
  const canvasWidth = canvas.width;
  const canvasHeight = canvas.height;
  const playerWidth = 13 * scale;
  const playerHeight = 8 * scale;
  const coreWidth = 24 * scale;
  const coreHeight = 16 * scale;
  const playerY = canvasHeight - playerHeight - 14;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (!context) {
    throw new Error("The arcade duel requires a 2D canvas context.");
  }
  if (!sound) {
    throw new Error("Duel sound must load before the arcade duel.");
  }

  function updateSoundToggle() {
    const enabled = !sound.isMuted();
    soundToggle.textContent = `${enabled ? "🔊" : "🔇"} SOUND: ${enabled ? "ON" : "OFF"}`;
    soundToggle.setAttribute("aria-pressed", String(enabled));
    soundToggle.disabled = !sound.available;
    if (!sound.available) soundToggle.title = "Web Audio is unavailable in this browser.";
  }

  soundToggle.addEventListener("click", () => {
    sound.setMuted(!sound.isMuted());
    updateSoundToggle();
    sound.play("ui");
  });
  function focusGameArea() {
    canvas.focus({ preventScroll: true });
  }

  // Mouse/touch clicks report detail > 0; keyboard activation keeps focus on the button.
  soundToggle.addEventListener("click", (event) => {
    if (event.detail > 0) focusGameArea();
  });
  window.addEventListener("time-archive-sound-change", updateSoundToggle);
  window.addEventListener("storage", (event) => {
    if (event.key === "timeArchiveCinemaSound") updateSoundToggle();
  });
  panel.addEventListener("click", (event) => {
    if (event.target instanceof Element && event.target.closest("button") !== soundToggle) sound.play("ui");
  }, true);
  dialog.addEventListener("close", () => sound.stop());
  updateSoundToggle();

  // Sprites are compact pixel maps, expanded four times on the game canvas.
  function centerRows(rows, width) {
    return rows.map((row) => {
      const leftPadding = Math.floor((width - row.length) / 2);
      return `${"0".repeat(leftPadding)}${row}${"0".repeat(width - leftPadding - row.length)}`
        .split("")
        .map(Number);
    });
  }

  const playerSprite = centerRows([
    "0001000",
    "0011100",
    "0111110",
    "1111111",
    "1121211",
    "1111111",
    "0011100",
    "0010100"
  ], 13);
  const coreSprite = centerRows([
    "0011111111111100",
    "0112222222222110",
    "11222233333222211",
    "122233333333322221",
    "122333344443333221",
    "123333444444333321",
    "123334445544433321",
    "123334455554433321",
    "123334455554433321",
    "123334445544433321",
    "123333444444333321",
    "122333344443333221",
    "122233333333322221",
    "11222233333222211",
    "0112222222222110",
    "0011111111111100"
  ], 24);
  const playerPalette = ["transparent", "#946026", "#ffbd59", "#f0e5ce"];
  const corePalette = ["transparent", "#571d2a", "#8e2937", "#b83c3c", "#260d18", "#ed5a55"];
  const stars = Array.from({ length: 42 }, (_, index) => ({
    x: (index * 97 + 31) % canvasWidth,
    y: (index * 53 + 17) % canvasHeight,
    size: index % 7 === 0 ? 2 : 1
  }));
  const input = { left: false, right: false, fire: false };
  const playerBolts = [];
  const corruptionBeams = [];
  let fragments = [];
  let playerX = (canvasWidth - playerWidth) / 2;
  let coreX = (canvasWidth - coreWidth) / 2;
  let coreDirection = 1;
  let coreHealth = 100;
  let archiveCorruption = 0;
  let playerInvulnerable = 0;
  let coreFlash = 0;
  let fireCooldown = 0;
  let enemyFireTimer = 0.8;
  let enemyVolleyCount = 0;
  let countdownRemaining = 3;
  let displayedCountdown = 3;
  let winElapsed = 0;
  let gameTime = 0;
  let lastFrameTime = 0;
  let frameRequest = 0;
  let state = "idle";
  let onWinCallback;
  let onSkipCallback;

  function setMeters() {
    coreValue.textContent = `${coreHealth}%`;
    coreFill.style.width = `${coreHealth}%`;
    coreTrack.setAttribute("aria-valuenow", String(coreHealth));
    corruptionValue.textContent = `${archiveCorruption}%`;
    corruptionFill.style.width = `${archiveCorruption}%`;
    corruptionTrack.setAttribute("aria-valuenow", String(archiveCorruption));
    corruptionTrack.classList.toggle("is-danger", archiveCorruption >= 60);
  }

  function setOverlay(message, showStart, showRetry) {
    overlayMessage.textContent = message;
    overlay.hidden = false;
    startButton.hidden = !showStart;
    retryButton.hidden = !showRetry;
  }

  function resetGame() {
    playerX = (canvasWidth - playerWidth) / 2;
    coreX = (canvasWidth - coreWidth) / 2;
    coreDirection = 1;
    coreHealth = 100;
    archiveCorruption = 0;
    playerInvulnerable = 0;
    coreFlash = 0;
    fireCooldown = 0;
    enemyFireTimer = 0.8;
    enemyVolleyCount = 0;
    countdownRemaining = 3;
    displayedCountdown = 3;
    winElapsed = 0;
    gameTime = 0;
    playerBolts.length = 0;
    corruptionBeams.length = 0;
    fragments = [];
    clearInput();
    setMeters();
  }

  function clearInput() {
    input.left = false;
    input.right = false;
    input.fire = false;
    touchButtons.forEach((button) => button.classList.remove("is-pressed"));
  }

  // Input: keyboard, touch and visibility handling.
  function handleKeyDown(event) {
    const key = event.key.toLowerCase();
    const isSpace = event.code === "Space";
    const isMovementKey = key === "arrowleft" || key === "arrowright" || key === "a" || key === "d";
    if (panel.hidden || state === "idle" || state === "done") {
      return;
    }

    // While the duel runs, Space and movement keys always control the game, even on a focused button.
    // Outside a run, Space keeps activating focused buttons.
    if (isSpace && !isRunning() && event.target instanceof HTMLButtonElement) return;

    if (isSpace || isMovementKey) {
      event.preventDefault();
    }

    if (state === "ready" && isSpace) {
      beginCountdown();
      return;
    }

    if (state !== "playing") {
      return;
    }

    if (key === "arrowleft" || key === "a") input.left = true;
    if (key === "arrowright" || key === "d") input.right = true;
    if (isSpace) input.fire = true;
  }

  function isRunning() {
    return state === "countdown" || state === "playing";
  }

  function handleKeyUp(event) {
    const key = event.key.toLowerCase();
    // Buttons activate on Space keyup, so block that too while the duel runs.
    if (event.code === "Space" && isRunning() && event.target instanceof HTMLButtonElement) event.preventDefault();
    if (event.code === "Space") input.fire = false;
    if (key === "arrowleft" || key === "a") input.left = false;
    if (key === "arrowright" || key === "d") input.right = false;
  }

  function handleTouchDown(event) {
    event.preventDefault();
    const button = event.currentTarget;
    const control = button.dataset.control;
    button.classList.add("is-pressed");
    if (control === "left") input.left = true;
    if (control === "right") input.right = true;
    if (control === "fire") input.fire = true;
    if (button.setPointerCapture) {
      button.setPointerCapture(event.pointerId);
    }
  }

  function handleTouchUp(event) {
    const button = event.currentTarget;
    const control = button.dataset.control;
    button.classList.remove("is-pressed");
    if (control === "left") input.left = false;
    if (control === "right") input.right = false;
    if (control === "fire") input.fire = false;
  }

  function handleVisibilityChange() {
    lastFrameTime = 0;
    if (document.hidden) clearInput();
  }

  function bindInput() {
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    window.addEventListener("blur", clearInput);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    touchButtons.forEach((button) => {
      button.addEventListener("pointerdown", handleTouchDown);
      button.addEventListener("pointerup", handleTouchUp);
      button.addEventListener("pointercancel", handleTouchUp);
      button.addEventListener("lostpointercapture", handleTouchUp);
    });
  }

  function unbindInput() {
    window.removeEventListener("keydown", handleKeyDown);
    window.removeEventListener("keyup", handleKeyUp);
    window.removeEventListener("blur", clearInput);
    document.removeEventListener("visibilitychange", handleVisibilityChange);
    touchButtons.forEach((button) => {
      button.removeEventListener("pointerdown", handleTouchDown);
      button.removeEventListener("pointerup", handleTouchUp);
      button.removeEventListener("pointercancel", handleTouchUp);
      button.removeEventListener("lostpointercapture", handleTouchUp);
    });
  }

  function beginCountdown() {
    if (state !== "ready") return;
    sound.start();
    state = "countdown";
    countdownRemaining = 3;
    displayedCountdown = 3;
    setOverlay("3", false, false);
    scheduleFrame();
  }

  function retryDuel() {
    resetGame();
    state = "ready";
    beginCountdown();
  }

  function skipDuel() {
    completeDuel("skip");
  }

  function firePlayerBolt() {
    if (fireCooldown > 0 || playerBolts.length >= 3) return;
    playerBolts.push({
      x: playerX + playerWidth / 2 - 2,
      y: playerY - 5,
      speed: 350
    });
    sound.play("player-shot");
    fireCooldown = 0.38;
  }

  function fireCorruptionBeam(aimed, offset) {
    const originX = coreX + coreWidth / 2 + offset;
    const originY = 48 + coreHeight;
    let velocityX = 0;
    let velocityY = 245;

    if (aimed) {
      const targetX = playerX + playerWidth / 2;
      const targetY = playerY + playerHeight / 2;
      const deltaX = targetX - originX;
      const deltaY = targetY - originY;
      const distance = Math.hypot(deltaX, deltaY);
      velocityX = (deltaX / distance) * 245;
      velocityY = (deltaY / distance) * 245;
    }

    corruptionBeams.push({ x: originX, y: originY, velocityX, velocityY });
    sound.play("enemy-shot");
  }

  function fireEnemyVolley() {
    enemyVolleyCount += 1;
    const aimed = enemyVolleyCount % 3 === 0;
    fireCorruptionBeam(aimed, 0);

    if (coreHealth <= 50) {
      fireCorruptionBeam(enemyVolleyCount % 2 === 0, enemyVolleyCount % 2 === 0 ? -25 : 25);
    }
  }

  function registerPlayerHit() {
    if (playerInvulnerable > 0) return;
    sound.play("player-hit");
    archiveCorruption = Math.min(100, archiveCorruption + 10);
    playerInvulnerable = 0.8;
    setMeters();

    if (archiveCorruption >= 100) {
      state = "lost";
      sound.stop();
      clearInput();
      setOverlay("ARCHIVE CORRUPTION 100% — OVERRIDE SUCCESSFUL", false, true);
    }
  }

  function makeFragments() {
    if (reduceMotion) {
      fragments = [];
      return;
    }

    const colors = ["#b83c3c", "#ed5a55", "#8e2937"];
    fragments = Array.from({ length: 8 }, (_, index) => ({
      x: coreX + coreWidth / 2,
      y: 48 + coreHeight / 2,
      velocityX: ((index % 4) - 1.5) * 58,
      velocityY: (Math.floor(index / 4) - 0.5) * 52 - 22,
      color: colors[index % colors.length],
      size: index % 3 === 0 ? 8 : 6,
      life: 1.1
    }));
  }

  function winDuel() {
    if (state !== "playing") return;
    coreHealth = 0;
    sound.play("core-destroyed");
    sound.play("victory");
    setMeters();
    state = "won";
    winElapsed = 0;
    makeFragments();
    clearInput();
    setOverlay("CORE DESTROYED", false, false);
  }

  function completeDuel(result) {
    if (state === "done") return;
    state = "done";
    sound.stop();
    if (frameRequest) {
      cancelAnimationFrame(frameRequest);
      frameRequest = 0;
    }
    if (result === "win" || result === "skip") {
      sessionStorage.setItem(completionKey, "true");
    }
    clearInput();
    unbindInput();
    panel.hidden = true;
    const callback = result === "skip" ? onSkipCallback : onWinCallback;
    callback();
  }

  // Update: advance the countdown, ship, core, bolts, beams and collisions.
  function updateCountdown(deltaTime) {
    countdownRemaining -= deltaTime;
    const newCount = Math.max(1, Math.ceil(countdownRemaining));
    if (newCount !== displayedCountdown && countdownRemaining > 0) {
      displayedCountdown = newCount;
      overlayMessage.textContent = String(newCount);
    }
    if (countdownRemaining <= 0) {
      state = "playing";
      overlay.hidden = true;
    }
  }

  function updatePlayer(deltaTime) {
    const direction = Number(input.right) - Number(input.left);
    playerX = Math.max(8, Math.min(canvasWidth - playerWidth - 8, playerX + direction * 300 * deltaTime));
    fireCooldown = Math.max(0, fireCooldown - deltaTime);
    playerInvulnerable = Math.max(0, playerInvulnerable - deltaTime);
    if (input.fire) firePlayerBolt();
  }

  function updateCore(deltaTime) {
    const speed = coreHealth <= 50 ? 96 : 72;
    coreX += coreDirection * speed * deltaTime;
    if (coreX < 16) {
      coreX = 16;
      coreDirection = 1;
    } else if (coreX > canvasWidth - coreWidth - 16) {
      coreX = canvasWidth - coreWidth - 16;
      coreDirection = -1;
    }
  }

  function updatePlayerBolts(deltaTime) {
    for (let index = playerBolts.length - 1; index >= 0; index -= 1) {
      const bolt = playerBolts[index];
      bolt.y -= bolt.speed * deltaTime;
      const hitCore = bolt.x + 4 >= coreX &&
        bolt.x <= coreX + coreWidth &&
        bolt.y <= 48 + coreHeight &&
        bolt.y + 10 >= 48;

      if (hitCore) {
        playerBolts.splice(index, 1);
        coreHealth = Math.max(0, coreHealth - 5);
        if (coreHealth > 0) sound.play("core-hit");
        coreFlash = reduceMotion ? 0 : 0.12;
        setMeters();
        if (coreHealth === 0) {
          winDuel();
          return;
        }
      } else if (bolt.y < -12) {
        playerBolts.splice(index, 1);
      }
    }
  }

  function updateCorruptionBeams(deltaTime) {
    for (let index = corruptionBeams.length - 1; index >= 0; index -= 1) {
      const beam = corruptionBeams[index];
      beam.x += beam.velocityX * deltaTime;
      beam.y += beam.velocityY * deltaTime;
      const hitPlayer = beam.x + 4 >= playerX &&
        beam.x - 4 <= playerX + playerWidth &&
        beam.y + 10 >= playerY &&
        beam.y - 10 <= playerY + playerHeight;

      if (hitPlayer) {
        corruptionBeams.splice(index, 1);
        registerPlayerHit();
        if (state === "lost") return;
      } else if (beam.y > canvasHeight + 20 || beam.x < -20 || beam.x > canvasWidth + 20) {
        corruptionBeams.splice(index, 1);
      }
    }
  }

  function updatePlaying(deltaTime) {
    gameTime += deltaTime;
    coreFlash = Math.max(0, coreFlash - deltaTime);
    updatePlayer(deltaTime);
    updateCore(deltaTime);
    updatePlayerBolts(deltaTime);
    if (state !== "playing") return;
    enemyFireTimer -= deltaTime;
    if (enemyFireTimer <= 0) {
      fireEnemyVolley();
      enemyFireTimer = 0.9;
    }
    updateCorruptionBeams(deltaTime);
  }

  function updateFragments(deltaTime) {
    fragments.forEach((fragment) => {
      fragment.x += fragment.velocityX * deltaTime;
      fragment.y += fragment.velocityY * deltaTime;
      fragment.velocityY += 100 * deltaTime;
      fragment.life -= deltaTime;
    });
    fragments = fragments.filter((fragment) => fragment.life > 0);
  }

  function updateWin(deltaTime) {
    winElapsed += deltaTime;
    updateFragments(deltaTime);
    if (winElapsed >= 1.5) completeDuel("win");
  }

  // Draw: render a quiet pixel field, original sprites and simple projectiles.
  function drawBackground() {
    context.fillStyle = "#07131d";
    context.fillRect(0, 0, canvasWidth, canvasHeight);
    context.strokeStyle = "rgba(82, 110, 128, 0.12)";
    context.lineWidth = 1;
    for (let x = 0; x <= canvasWidth; x += 40) {
      context.beginPath();
      context.moveTo(x, 0);
      context.lineTo(x, canvasHeight);
      context.stroke();
    }
    for (let y = 0; y <= canvasHeight; y += 40) {
      context.beginPath();
      context.moveTo(0, y);
      context.lineTo(canvasWidth, y);
      context.stroke();
    }
    context.fillStyle = "rgba(240, 229, 206, 0.45)";
    stars.forEach((star) => context.fillRect(star.x, star.y, star.size, star.size));
  }

  function drawSprite(sprite, x, y, palette, flash) {
    sprite.forEach((row, rowIndex) => {
      row.forEach((colorIndex, columnIndex) => {
        if (colorIndex === 0) return;
        context.fillStyle = flash ? "#f0e5ce" : palette[colorIndex];
        context.fillRect(x + columnIndex * scale, y + rowIndex * scale, scale, scale);
      });
    });
  }

  function drawCore() {
    if (coreHealth <= 0) return;
    const coreY = 48;
    drawSprite(coreSprite, Math.round(coreX), coreY, corePalette, coreFlash > 0);

    const irisShift = reduceMotion ? 0 : Math.round(Math.sin(gameTime * 2.4) * 3);
    context.fillStyle = "#ed5a55";
    context.fillRect(Math.round(coreX + coreWidth / 2 - 9 + irisShift), coreY + 27, 18, 12);
    context.fillStyle = "#571d2a";
    context.fillRect(Math.round(coreX + coreWidth / 2 - 4 + irisShift), coreY + 28, 8, 10);
    context.fillStyle = "#ff8b7c";
    context.fillRect(Math.round(coreX + coreWidth / 2 - 2 + irisShift), coreY + 30, 4, 6);
  }

  function drawProjectiles() {
    playerBolts.forEach((bolt) => {
      context.fillStyle = "#ffbd59";
      context.fillRect(Math.round(bolt.x), Math.round(bolt.y), 4, 12);
      context.fillStyle = "#f0e5ce";
      context.fillRect(Math.round(bolt.x + 1), Math.round(bolt.y + 2), 2, 6);
    });

    corruptionBeams.forEach((beam) => {
      context.strokeStyle = "#b83c3c";
      context.lineWidth = 4;
      context.beginPath();
      context.moveTo(beam.x, beam.y);
      context.lineTo(beam.x - beam.velocityX * 0.045, beam.y - beam.velocityY * 0.045);
      context.stroke();
    });

    fragments.forEach((fragment) => {
      context.globalAlpha = Math.max(0, fragment.life / 1.1);
      context.fillStyle = fragment.color;
      context.fillRect(fragment.x, fragment.y, fragment.size, fragment.size);
    });
    context.globalAlpha = 1;
  }

  function drawPlayer() {
    const blinking = playerInvulnerable > 0 && !reduceMotion && Math.floor(gameTime * 12) % 2 === 0;
    if (!blinking) {
      drawSprite(playerSprite, Math.round(playerX), playerY, playerPalette, false);
    }
  }

  function draw() {
    context.imageSmoothingEnabled = false;
    drawBackground();
    drawCore();
    drawProjectiles();
    drawPlayer();
  }

  // Game states: ready, countdown, playing, lost, won and done.
  function frame(timestamp) {
    frameRequest = 0;
    if (state === "idle" || state === "done" || state === "lost") return;
    if (document.hidden) {
      lastFrameTime = 0;
      scheduleFrame();
      return;
    }

    const deltaTime = lastFrameTime
      ? Math.min((timestamp - lastFrameTime) / 1000, 0.05)
      : 0;
    lastFrameTime = timestamp;

    if (state === "countdown") updateCountdown(deltaTime);
    if (state === "playing") updatePlaying(deltaTime);
    if (state === "won") updateWin(deltaTime);
    draw();

    if (state !== "lost" && state !== "done") scheduleFrame();
  }

  function scheduleFrame() {
    if (!frameRequest) frameRequest = requestAnimationFrame(frame);
  }

  // Public entry point used after the chrono-coordinate lock is solved.
  function start(options) {
    if (state !== "idle" && state !== "done") return;
    if (!options || typeof options.onWin !== "function" || typeof options.onSkip !== "function") {
      throw new TypeError("ArcadeDuel.start requires onWin and onSkip callbacks.");
    }

    onWinCallback = options.onWin;
    onSkipCallback = options.onSkip;
    state = "ready";
    resetGame();
    panel.hidden = false;
    setOverlay("FINAL SYSTEM OVERRIDE — PRESS SPACE OR TAP START", true, false);
    bindInput();
    startButton.addEventListener("click", () => {
      beginCountdown();
      focusGameArea();
    });
    retryButton.addEventListener("click", retryDuel);
    skipButton.addEventListener("click", skipDuel);
    draw();
  }

  window.ArcadeDuel = { start };
})();
