(() => {
  const segments = 240;
  const step = 1 / 60;
  const speed = 100;
  const points = Array.from({ length: segments + 1 }, (_, index) => {
    const angle = index * 2 * Math.PI / segments;
    return {
      x: 320 + 220 * Math.cos(angle),
      y: 180 + 85 * Math.sin(angle) + 45 * Math.sin(Math.PI * Math.cos(angle))
    };
  });
  let container;
  let canvas;
  let context;
  let frame = 0;
  let running;
  let robot;
  let previousTime;
  let accumulator;

  // Find the closest point on the track and its signed perpendicular error.
  function nearestPoint(x, y) {
    let bestDistance = Infinity;
    let result;
    for (let index = 0; index < segments; index += 1) {
      const start = points[index];
      const end = points[index + 1];
      const dx = end.x - start.x;
      const dy = end.y - start.y;
      const lengthSquared = dx * dx + dy * dy;
      const fraction = Math.max(0, Math.min(1,
        ((x - start.x) * dx + (y - start.y) * dy) / lengthSquared));
      const offsetX = x - start.x - fraction * dx;
      const offsetY = y - start.y - fraction * dy;
      const distanceSquared = offsetX * offsetX + offsetY * offsetY;
      if (distanceSquared < bestDistance) {
        bestDistance = distanceSquared;
        result = {
          error: (dx * offsetY - dy * offsetX) / Math.sqrt(lengthSquared),
          distance: Math.sqrt(distanceSquared),
          position: index + fraction
        };
      }
    }
    return result;
  }

  function draw() {
    const ctx = context;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#e9e9df";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = "rgb(80 95 92 / 10%)";
    ctx.lineWidth = 1;
    for (let x = 0; x < canvas.width; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, canvas.height);
      ctx.stroke();
    }
    for (let y = 0; y < canvas.height; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(canvas.width, y);
      ctx.stroke();
    }
    ctx.beginPath();
    points.forEach((point, index) => {
      if (index === 0) ctx.moveTo(point.x, point.y);
      else ctx.lineTo(point.x, point.y);
    });
    ctx.closePath();
    ctx.strokeStyle = "#15191b";
    ctx.lineWidth = 14;
    ctx.lineJoin = "round";
    ctx.stroke();

    if (robot.trail.length > 1) {
      ctx.beginPath();
      robot.trail.forEach((point, index) => {
        if (index === 0) ctx.moveTo(point.x, point.y);
        else ctx.lineTo(point.x, point.y);
      });
      ctx.strokeStyle = "rgb(69 150 151 / 55%)";
      ctx.lineWidth = 3;
      ctx.stroke();
    }

    // The local positive x-axis points toward the robot's forward sensor.
    ctx.save();
    ctx.translate(robot.x, robot.y);
    ctx.rotate(robot.angle);
    ctx.fillStyle = "#223640";
    ctx.fillRect(-13, -12, 26, 24);
    ctx.fillStyle = "#102028";
    ctx.fillRect(-10, -16, 15, 5);
    ctx.fillRect(-10, 11, 15, 5);
    ctx.fillStyle = "#d8d0a6";
    ctx.fillRect(-7, -7, 13, 14);
    ctx.fillStyle = "#608d8e";
    ctx.fillRect(-4, -4, 7, 8);
    ctx.fillStyle = "#3b4e51";
    ctx.fillRect(10, -2, 10, 4);
    ctx.fillStyle = "#ffb95a";
    ctx.fillRect(18, -4, 6, 8);
    ctx.restore();
  }

  function reset() {
    cancelAnimationFrame(frame);
    frame = 0;
    running = false;
    robot = {
      x: points[0].x,
      y: points[0].y,
      angle: Math.PI / 2,
      turn: 0,
      previousPosition: 0,
      progress: 0,
      turnSign: 0,
      reversals: 0,
      sensorHistory: Array(6).fill(0),
      trail: []
    };
    container.querySelector(".line-status").textContent = "READY TO RUN";
    container.querySelector("[data-line-run]").disabled = false;
    container.querySelector("#line-steering").disabled = false;
    draw();
  }

  function finish(message) {
    running = false;
    container.querySelector(".line-status").textContent = message;
    container.querySelector("[data-line-run]").disabled = false;
    container.querySelector("#line-steering").disabled = false;
  }

  function update() {
    const strength = Number(container.querySelector("#line-steering").value);
    const sensorX = robot.x + 20 * Math.cos(robot.angle);
    const sensorY = robot.y + 20 * Math.sin(robot.angle);
    const sensor = nearestPoint(sensorX, sensorY);
    // A short sensor/motor response delay makes overcorrection visible.
    robot.sensorHistory.push(sensor.error);
    const error = robot.sensorHistory.shift();
    const desiredTurn = Math.max(-4, Math.min(4, -0.03 * strength * error));
    robot.turn += (desiredTurn - robot.turn) * 40 * step;
    robot.angle += robot.turn * step;
    robot.x += speed * Math.cos(robot.angle) * step;
    robot.y += speed * Math.sin(robot.angle) * step;

    const position = nearestPoint(robot.x, robot.y);
    let progress = position.position - robot.previousPosition;
    if (progress < -segments / 2) progress += segments;
    if (progress > segments / 2) progress -= segments;
    robot.progress += progress;
    robot.previousPosition = position.position;
    if (Math.abs(robot.turn) > 0.3 && Math.sign(robot.turn) !== robot.turnSign) {
      robot.turnSign = Math.sign(robot.turn);
      robot.reversals += 1;
    }
    robot.trail.push({ x: robot.x, y: robot.y });
    if (robot.trail.length > 720) robot.trail.shift();

    if (position.distance > 45) {
      finish(robot.reversals > 10 ? "TOO JUMPY — steer softer" : "LOST THE LINE — steer harder");
    } else if (robot.progress >= segments) {
      finish(robot.reversals > 10 ? "TOO JUMPY — steer softer" : "SMOOTH RIDE ✓");
    }
  }

  function tick(now) {
    frame = 0;
    accumulator += Math.min((now - previousTime) / 1000, 0.1);
    previousTime = now;
    while (accumulator >= step && running) {
      update();
      accumulator -= step;
    }
    draw();
    if (running) frame = requestAnimationFrame(tick);
  }

  function start() {
    reset();
    running = true;
    accumulator = 0;
    previousTime = performance.now();
    container.querySelector(".line-status").textContent = "FOLLOWING THE LINE…";
    container.querySelector("[data-line-run]").disabled = true;
    container.querySelector("#line-steering").disabled = true;
    frame = requestAnimationFrame(tick);
  }

  function handleClick(event) {
    if (event.target.closest("[data-line-run]")) start();
    else if (event.target.closest("[data-line-reset]")) reset();
  }

  function handleInput(event) {
    if (event.target.id === "line-steering") {
      container.querySelector(".line-steering-value").textContent = event.target.value;
    }
  }

  function init(target) {
    if (container) destroy();
    container = target;
    container.innerHTML = `
      <section class="lab-game line-game" aria-label="Line-follower simulator">
        <h3>EXP-03 · LINE-FOLLOWER SIMULATOR</h3>
        <canvas class="lab-game-canvas" width="640" height="360" role="img" aria-label="A robot with a front sensor on a looping black line"></canvas>
        <div class="line-controls">
          <label for="line-steering">STEERING STRENGTH <output class="line-steering-value" for="line-steering">2</output></label>
          <input id="line-steering" type="range" min="1" max="10" value="2">
          <div class="lab-game-actions">
            <button type="button" class="lab-action" data-line-run>RUN</button>
            <button type="button" class="lab-action" data-line-reset>RESET</button>
          </div>
        </div>
        <p class="line-status" role="status" aria-live="polite"></p>
        <p class="lab-game-footer">Our real robot used a light sensor to see the edge of the line and a PID-style correction to steer. Here you can tune the steering strength yourself.</p>
      </section>`;
    canvas = container.querySelector("canvas");
    context = canvas.getContext("2d");
    container.addEventListener("click", handleClick);
    container.addEventListener("input", handleInput);
    reset();
  }

  function destroy() {
    cancelAnimationFrame(frame);
    if (container) {
      container.removeEventListener("click", handleClick);
      container.removeEventListener("input", handleInput);
    }
    container = null;
    frame = 0;
  }

  window.LineFollower = { init, destroy };
})();
