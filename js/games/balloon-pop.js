(() => {
  const duration = 10000;
  const finishY = 76;
  const balloonBottom = 238;
  const startingSize = 25;
  const winningSize = (balloonBottom - finishY) / 2;
  let container;
  let canvas;
  let context;
  let frame = 0;
  let players = 1;
  let sizes;
  let running;
  let startedAt;
  let previousTime;
  let particles;
  let popTime;
  let reducedMotion;

  function draw() {
    const ctx = context;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#f4e3bf";
    ctx.fillRect(0, 0, 640, 300);
    ctx.fillStyle = "#c8e1de";
    ctx.fillRect(24, 35, 592, 222);
    for (let x = 24; x < 616; x += 37) {
      ctx.fillStyle = Math.floor((x - 24) / 37) % 2 ? "#f8e9c9" : "#b94c4c";
      ctx.fillRect(x, 12, 37, 38);
      ctx.beginPath();
      ctx.arc(x + 18.5, 50, 18.5, 0, Math.PI);
      ctx.fill();
    }
    ctx.strokeStyle = "#997141";
    ctx.lineWidth = 5;
    ctx.strokeRect(26, 50, 588, 203);
    ctx.setLineDash([8, 7]);
    ctx.strokeStyle = "#8c5a45";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(48, finishY);
    ctx.lineTo(592, finishY);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = "#765238";
    ctx.fillRect(16, 246, 608, 18);
    ctx.fillStyle = "#543a2d";
    ctx.fillRect(35, 264, 570, 25);

    sizes.forEach((size, index) => {
      if (size === 0) return;
      const x = players === 1 ? 320 : index === 0 ? 205 : 435;
      ctx.fillStyle = index === 0 ? "#da6570" : "#719ad3";
      ctx.beginPath();
      ctx.ellipse(x, balloonBottom - size, size * 0.75, size, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgb(255 255 255 / 45%)";
      ctx.beginPath();
      ctx.ellipse(x - size * 0.24, balloonBottom - size * 1.3, size * 0.12, size * 0.25, 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#805943";
      ctx.fillRect(x - 1, balloonBottom, 2, 8);
    });

    particles.forEach((particle) => {
      ctx.fillStyle = particle.color;
      ctx.fillRect(particle.x, particle.y, 6, 6);
    });
  }

  function setStatus(message) {
    container.querySelector(".balloon-status").textContent = message;
  }

  function updateControls() {
    container.querySelectorAll("[data-balloon-mode]").forEach((button) => {
      button.setAttribute("aria-pressed", String(Number(button.dataset.balloonMode) === players));
    });
    container.querySelector("[data-balloon-player='1']").hidden = players === 1;
    container.querySelectorAll("[data-balloon-player]").forEach((button) => {
      button.disabled = !running;
    });
    container.querySelector(".balloon-instructions").textContent = players === 1
      ? "Press Space or the A button to inflate."
      : "Player 1: A · Player 2: L — first to pop wins.";
    container.querySelector("[data-balloon-start]").textContent = running ? "RUNNING" : "START";
    container.querySelector("[data-balloon-start]").disabled = running;
  }

  function reset() {
    cancelAnimationFrame(frame);
    frame = 0;
    running = false;
    sizes = [startingSize, startingSize];
    particles = [];
    popTime = 0;
    container.querySelector(".balloon-timer").textContent = "10.0";
    container.querySelector("[data-balloon-again]").hidden = true;
    container.querySelector("[data-balloon-start]").hidden = false;
    setStatus("READY TO PLAY");
    updateControls();
    draw();
  }

  function finish(message, winner, now) {
    running = false;
    setStatus(message);
    container.querySelector("[data-balloon-again]").hidden = false;
    container.querySelector("[data-balloon-start]").hidden = true;
    updateControls();
    if (winner !== null) {
      const x = players === 1 ? 320 : winner === 0 ? 205 : 435;
      sizes[winner] = 0;
      if (!reducedMotion.matches) {
        const colors = ["#d45a67", "#e7ae56", "#69a8a2", "#f7e5a8"];
        particles = Array.from({ length: 28 }, (_, index) => ({
          x, y: finishY + 36,
          vx: Math.cos(index * 2.4) * (45 + (index % 5) * 12),
          vy: Math.sin(index * 2.4) * (45 + (index % 5) * 12) - 25,
          color: colors[index % colors.length]
        }));
        popTime = now;
      }
    }
    draw();
  }

  function tick(now) {
    frame = 0;
    // The countdown uses elapsed time even if a browser throttles animation.
    const elapsed = now - startedAt;
    const delta = Math.min((now - previousTime) / 1000, 0.1);
    previousTime = now;
    if (running) {
      if (elapsed >= duration) {
        container.querySelector(".balloon-timer").textContent = "0.0";
        finish("TIME'S UP!", null, now);
      } else {
        sizes = sizes.map((size) => Math.max(startingSize, size - delta * 1.8));
        container.querySelector(".balloon-timer").textContent = ((duration - elapsed) / 1000).toFixed(1);
      }
    } else if (particles.length) {
      particles.forEach((particle) => {
        particle.x += particle.vx * delta;
        particle.y += particle.vy * delta;
        particle.vy += 100 * delta;
      });
      if (now - popTime >= 900) particles = [];
    }
    draw();
    if (running || particles.length) frame = requestAnimationFrame(tick);
  }

  function start() {
    reset();
    running = true;
    startedAt = performance.now();
    previousTime = startedAt;
    setStatus("GO!");
    updateControls();
    frame = requestAnimationFrame(tick);
  }

  function inflate(player) {
    if (!running || player >= players) return;
    const now = performance.now();
    if (now - startedAt >= duration) {
      container.querySelector(".balloon-timer").textContent = "0.0";
      finish("TIME'S UP!", null, now);
      return;
    }
    sizes[player] += 5;
    if (sizes[player] >= winningSize) {
      const elapsed = ((now - startedAt) / 1000).toFixed(1);
      const message = players === 1 ? "YOU WIN!" : `PLAYER ${player + 1} WINS!`;
      container.querySelector(".balloon-timer").textContent = ((duration - (now - startedAt)) / 1000).toFixed(1);
      finish(`${message} ${elapsed} seconds`, player, now);
    }
    draw();
  }

  function handleClick(event) {
    const mode = event.target.closest("[data-balloon-mode]");
    const player = event.target.closest("[data-balloon-player]");
    if (mode) {
      players = Number(mode.dataset.balloonMode);
      reset();
    } else if (player) {
      inflate(Number(player.dataset.balloonPlayer));
    } else if (event.target.closest("[data-balloon-start], [data-balloon-again]")) {
      start();
    }
  }

  function handleKeydown(event) {
    if (!running || event.repeat || event.altKey || event.ctrlKey || event.metaKey) return;
    const target = event.target;
    if (target instanceof Element && target.closest("input, textarea, select, [contenteditable='true']")) return;
    if (players === 1 && event.code === "Space" && !(target instanceof Element && target.closest("button, a"))) {
      event.preventDefault();
      inflate(0);
    } else if (players === 2 && event.key.toLowerCase() === "a") {
      event.preventDefault();
      inflate(0);
    } else if (players === 2 && event.key.toLowerCase() === "l") {
      event.preventDefault();
      inflate(1);
    }
  }

  function init(target) {
    if (container) destroy();
    container = target;
    players = 1;
    reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    container.innerHTML = `
      <section class="lab-game balloon-game" aria-label="Balloon Pop game">
        <div class="lab-game-heading">
          <h3>EXP-02 · BALLOON POP</h3>
          <div class="lab-mode-selector" role="group" aria-label="Number of players">
            <button type="button" data-balloon-mode="1" aria-pressed="true">1 PLAYER</button>
            <button type="button" data-balloon-mode="2" aria-pressed="false">2 PLAYERS</button>
          </div>
        </div>
        <canvas class="lab-game-canvas" width="640" height="300" role="img" aria-label="Carnival stand with balloons and a finish line"></canvas>
        <div class="lab-game-readout"><span>TIME: <strong class="balloon-timer">10.0</strong>s</span><strong class="balloon-status" role="status" aria-live="polite"></strong></div>
        <p class="balloon-instructions"></p>
        <div class="lab-game-actions">
          <button type="button" class="lab-action" data-balloon-start>START</button>
          <button type="button" class="lab-action" data-balloon-again hidden>PLAY AGAIN</button>
          <button type="button" class="balloon-player-button" data-balloon-player="0" aria-label="Inflate player 1 balloon">A</button>
          <button type="button" class="balloon-player-button" data-balloon-player="1" aria-label="Inflate player 2 balloon" hidden>L</button>
        </div>
        <details class="balloon-code">
          <summary>SEE THE CODE</summary>
          <div class="balloon-blocks" aria-label="Simplified MakeCode game logic">
            <p>on start → set countdown to 10</p>
            <p>on A button pressed → change balloon size by +5</p>
            <p>if balloon touches line → game over: WIN</p>
            <p>on countdown end → game over: LOSE</p>
          </div>
        </details>
        <p class="lab-game-footer">The game our team taught 26 seventh-graders in MakeCode Arcade. <a href="https://arcade.makecode.com/--skillmap#balloon" target="_blank" rel="noopener">Try the original skill map ↗</a></p>
      </section>`;
    canvas = container.querySelector("canvas");
    context = canvas.getContext("2d");
    container.addEventListener("click", handleClick);
    document.addEventListener("keydown", handleKeydown);
    reset();
  }

  function destroy() {
    cancelAnimationFrame(frame);
    document.removeEventListener("keydown", handleKeydown);
    if (container) container.removeEventListener("click", handleClick);
    container = null;
    frame = 0;
  }

  window.BalloonPop = { init, destroy };
})();
