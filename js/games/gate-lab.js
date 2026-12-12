(() => {
  const explanations = {
    NOT: "The output is the opposite of the input.",
    AND: "The LED turns on only when A AND B are both ON.",
    OR: "The LED turns on when A OR B (or both) are ON — the gate I built in this project.",
    NOR: "The opposite of OR — the gate our team built by accident and kept."
  };
  const videoUrl = "https://youtu.be/0tbhwVWxGx4";
  let container = null;
  let gate = "AND";
  let inputA = false;
  let inputB = false;

  function getOutput() {
    if (gate === "NOT") return !inputA;
    if (gate === "AND") return inputA && inputB;
    if (gate === "OR") return inputA || inputB;
    return !(inputA || inputB);
  }

  function makeDiagram(output) {
    const notGate = gate === "NOT";
    const inverted = gate === "NOT" || gate === "NOR";
    const symbol = notGate
      ? '<path class="gate-symbol" d="M190 48 L280 95 L190 142 Z"></path>'
      : gate === "AND"
        ? '<path class="gate-symbol" d="M190 48 H230 A47 47 0 0 1 230 142 H190 Z"></path>'
        : '<path class="gate-symbol" d="M190 48 C220 69 220 121 190 142 C232 136 269 115 295 95 C269 75 232 54 190 48 Z"></path>';
    const aY = notGate ? 95 : 65;
    const bY = 125;
    const outputStart = gate === "NOT" ? 297 : gate === "AND" ? 277 : gate === "NOR" ? 312 : 295;
    const bubbleX = gate === "NOT" ? 290 : 305;

    return `
      <svg viewBox="0 0 500 190" role="img" aria-label="${gate} gate circuit with inputs A${notGate ? "" : " and B"} connected to an LED">
        <path class="wire ${inputA ? "is-on" : ""}" d="M65 ${aY} H190"></path>
        ${notGate
          ? '<path class="wire disabled-wire" d="M65 145 H170"></path>'
          : `<path class="wire ${inputB ? "is-on" : ""}" d="M65 ${bY} H190"></path>`}
        ${symbol}
        ${inverted ? `<circle class="gate-bubble" cx="${bubbleX}" cy="95" r="7"></circle>` : ""}
        <path class="wire ${output ? "is-on" : ""}" d="M${outputStart} 95 H441"></path>
        <circle class="led ${output ? "is-on" : ""}" cx="458" cy="95" r="17"></circle>
        <text x="34" y="${aY + 6}">A</text>
        ${notGate ? '<text x="34" y="151">B · N/A</text>' : `<text x="34" y="${bY + 6}">B</text>`}
        <text x="238" y="174">${gate}</text>
        <text class="led-label" x="458" y="132">LED</text>
      </svg>`;
  }

  function makeTruthTable(output) {
    const rows = gate === "NOT"
      ? [[false], [true]]
      : [[false, false], [false, true], [true, false], [true, true]];
    const inputHeaders = gate === "NOT" ? "<th scope=\"col\">A</th>" : "<th scope=\"col\">A</th><th scope=\"col\">B</th>";
    const body = rows.map((row) => {
      const a = row[0];
      const b = gate === "NOT" ? false : row[1];
      const rowOutput = gate === "NOT" ? !a : gate === "AND" ? a && b : gate === "OR" ? a || b : !(a || b);
      const current = a === inputA && (gate === "NOT" || b === inputB);
      const cells = gate === "NOT"
        ? `<td>${Number(a)}</td>`
        : `<td>${Number(a)}</td><td>${Number(b)}</td>`;
      return `<tr class="${current ? "is-current" : ""}"${current ? ' aria-label="Current input combination"' : ""}>${cells}<td>${Number(rowOutput)}${current ? '<span class="visually-hidden"> — current inputs</span>' : ""}</td></tr>`;
    }).join("");

    return `
      <table class="gate-truth-table">
        <caption>TRUTH TABLE · OUTPUT ${Number(output)}</caption>
        <thead><tr>${inputHeaders}<th scope="col">OUTPUT</th></tr></thead>
        <tbody>${body}</tbody>
      </table>`;
  }

  // Rebuild every view from the same gate and input state.
  function render() {
    if (!container) return;
    const output = getOutput();
    container.querySelectorAll("[data-gate]").forEach((button) => {
      button.setAttribute("aria-pressed", String(button.dataset.gate === gate));
    });
    const buttonA = container.querySelector('[data-input="A"]');
    const buttonB = container.querySelector('[data-input="B"]');
    buttonA.setAttribute("aria-pressed", String(inputA));
    buttonA.querySelector("strong").textContent = inputA ? "ON" : "OFF";
    buttonB.disabled = gate === "NOT";
    buttonB.setAttribute("aria-pressed", String(inputB));
    buttonB.querySelector("strong").textContent = inputB ? "ON" : "OFF";
    container.querySelector(".gate-diagram").innerHTML = makeDiagram(output);
    container.querySelector(".gate-explanation").textContent = explanations[gate];
    container.querySelector(".gate-truth-table-wrap").innerHTML = makeTruthTable(output);
    container.querySelector(".gate-output").textContent = `LED: ${output ? "ON" : "OFF"}`;
  }

  function handleClick(event) {
    const gateButton = event.target.closest("[data-gate]");
    const inputButton = event.target.closest("[data-input]");
    if (gateButton) {
      gate = gateButton.dataset.gate;
      if (gate === "NOT") inputB = false;
    } else if (inputButton && !inputButton.disabled) {
      if (inputButton.dataset.input === "A") inputA = !inputA;
      if (inputButton.dataset.input === "B") inputB = !inputB;
    }
    render();
  }

  function init(target) {
    if (container) destroy();
    container = target;
    gate = "AND";
    inputA = false;
    inputB = false;
    container.innerHTML = `
      <section class="gate-lab" aria-label="Interactive logic gate laboratory">
        <div class="gate-selector" role="group" aria-label="Select a logic gate">
          <button type="button" data-gate="NOT" aria-pressed="false">NOT</button>
          <button type="button" data-gate="AND" aria-pressed="true">AND</button>
          <button type="button" data-gate="OR" aria-pressed="false">OR</button>
          <button type="button" data-gate="NOR" aria-pressed="false">NOR</button>
        </div>
        <div class="gate-inputs" role="group" aria-label="Gate inputs">
          <button class="gate-input" type="button" data-input="A" aria-pressed="false">INPUT A <strong>OFF</strong></button>
          <button class="gate-input" type="button" data-input="B" aria-pressed="false">INPUT B <strong>OFF</strong></button>
        </div>
        <div class="gate-diagram"></div>
        <p class="gate-output" role="status" aria-live="polite"></p>
        <p class="gate-explanation"></p>
        <div class="gate-truth-table-wrap"></div>
        <p class="gate-lab-footer">Built for real on a breadboard with NPN transistors — <a href="${videoUrl}" target="_blank" rel="noopener">see the video.</a></p>
      </section>`;
    container.addEventListener("click", handleClick);
    render();
  }

  function destroy() {
    if (container) {
      container.removeEventListener("click", handleClick);
      container = null;
    }
  }

  window.GateLab = { init, destroy };
})();
