(() => {
  // Setup: no audio nodes or AudioContext are created before a user gesture.
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  const controls = document.querySelector("#cinema-sound-controls");
  const toggle = document.querySelector("#cinema-sound-toggle");
  const volume = document.querySelector("#cinema-sound-volume");
  const status = document.querySelector("#cinema-sound-status");
  const zone = document.querySelector("#interest-cinema");
  const experience = document.querySelector("#journey-experience");
  const duel = document.querySelector("#chronos-duel-dialog");
  const storageKey = "timeArchiveCinemaSound";

  if (typeof AudioContextClass !== "function") {
    window.CinemaSound = { setFilm() {}, setSceneActive() {} };
    return;
  }

  let enabled = false;
  try {
    let preference = localStorage.getItem(storageKey);
    if (preference === null) {
      preference = sessionStorage.getItem(storageKey);
      if (preference !== null) localStorage.setItem(storageKey, preference);
    }
    enabled = preference === "on";
  } catch (error) {
    console.warn("Could not read the cinema sound preference.", error);
  }

  let context = null;
  let master = null;
  let noiseBuffer = null;
  let impulseBuffer = null;
  let currentFilm = null;
  let sceneActive = false;
  let zoneVisible = false;
  let pageAvailable = true;
  let resumePending = false;
  let resumeAttempt = 0;
  let schedulerTimer = 0;
  let currentLayer = null;
  let errorMessage = "";
  const layers = new Set();

  function savePreference() {
    try {
      localStorage.setItem(storageKey, enabled ? "on" : "off");
    } catch (error) {
      console.warn("Could not save the cinema sound preference.", error);
    }
    window.dispatchEvent(new CustomEvent("time-archive-sound-change", { detail: { enabled } }));
  }

  function updateControls() {
    toggle.textContent = `🔊 SOUND: ${enabled ? "ON" : "OFF"}`;
    toggle.setAttribute("aria-pressed", String(enabled));
    status.textContent = errorMessage || (enabled && (!context || context.state !== "running") ? "INTERACT TO START SOUND" : "");
  }

  function isEligible() {
    return enabled && sceneActive && zoneVisible && pageAvailable && !document.hidden
      && !experience.hasAttribute("aria-busy") && !duel.open
      && !document.querySelector(".time-machine-overlay");
  }

  function randomGenerator(seed) {
    let value = seed >>> 0;
    return () => {
      value = (Math.imul(value, 1664525) + 1013904223) >>> 0;
      return value / 4294967296;
    };
  }

  function midi(note) {
    return 440 * Math.pow(2, (note - 69) / 12);
  }

  function remember(layer, node) {
    layer.nodes.add(node);
    return node;
  }

  function startSource(layer, source, time) {
    layer.sources.add(source);
    source.start(time);
    return source;
  }

  function setVolume() {
    if (!master) return;
    master.gain.setTargetAtTime(Number(volume.value) / 100 * 0.4, context.currentTime, 0.05);
  }

  function createBuffers() {
    const random = randomGenerator(2478103);
    noiseBuffer = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
    const noise = noiseBuffer.getChannelData(0);
    for (let index = 0; index < noise.length; index += 1) {
      noise[index] = random() * 2 - 1;
    }
  }

  function getImpulse() {
    if (impulseBuffer) return impulseBuffer;
    const length = Math.floor(context.sampleRate * 2.5);
    const random = randomGenerator(736591);
    impulseBuffer = context.createBuffer(2, length, context.sampleRate);
    for (let channel = 0; channel < 2; channel += 1) {
      const samples = impulseBuffer.getChannelData(channel);
      for (let index = 0; index < length; index += 1) {
        samples[index] = (random() * 2 - 1) * Math.pow(1 - index / length, 2.7);
      }
    }
    return impulseBuffer;
  }

  function createContext() {
    context = new AudioContextClass();
    context.addEventListener("statechange", () => {
      updateControls();
      if (context.state === "running") refresh();
    });
    master = context.createGain();
    master.gain.value = Number(volume.value) / 100 * 0.4;
    master.connect(context.destination);
    createBuffers();
  }

  // Ambience: a filtered projector and a slowly breathing chord.
  function addPad(layer, notes, options = {}) {
    const amp = remember(layer, context.createGain());
    amp.gain.value = options.level || 0.012;
    amp.connect(layer.bus);
    const lfo = remember(layer, context.createOscillator());
    const depth = remember(layer, context.createGain());
    lfo.frequency.value = options.lfo || 0.045;
    depth.gain.value = amp.gain.value * 0.45;
    lfo.connect(depth);
    depth.connect(amp.gain);
    startSource(layer, lfo, context.currentTime);

    notes.forEach((note, index) => {
      const oscillator = remember(layer, context.createOscillator());
      const filter = remember(layer, context.createBiquadFilter());
      oscillator.type = options.wave || "sine";
      oscillator.frequency.value = midi(note);
      oscillator.detune.value = options.detuned ? (index % 2 ? 9 : -9) : 0;
      filter.type = "lowpass";
      filter.frequency.value = options.cutoff || 1100;
      oscillator.connect(filter);
      if (options.wide && typeof context.createStereoPanner === "function") {
        const pan = remember(layer, context.createStereoPanner());
        pan.pan.value = index % 2 ? 0.55 : -0.55;
        filter.connect(pan);
        pan.connect(amp);
      } else {
        filter.connect(amp);
      }
      startSource(layer, oscillator, context.currentTime);
    });
  }

  function addAmbience(layer) {
    const hum = remember(layer, context.createOscillator());
    const humGain = remember(layer, context.createGain());
    hum.frequency.value = 60;
    humGain.gain.value = 0.018;
    hum.connect(humGain);
    humGain.connect(layer.bus);
    startSource(layer, hum, context.currentTime);

    const noise = remember(layer, context.createBufferSource());
    const filter = remember(layer, context.createBiquadFilter());
    const noiseGain = remember(layer, context.createGain());
    noise.buffer = noiseBuffer;
    noise.loop = true;
    filter.type = "lowpass";
    filter.frequency.value = 350;
    noiseGain.gain.value = 0.012;
    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(layer.bus);
    startSource(layer, noise, context.currentTime);
    addPad(layer, [48, 55, 60], { level: 0.009, lfo: 0.035 });
  }

  // Themes: every pattern and timbre is derived from the title hash.
  function addReverb(layer) {
    const convolver = remember(layer, context.createConvolver());
    const wet = remember(layer, context.createGain());
    convolver.buffer = getImpulse();
    wet.gain.value = 0.5;
    convolver.connect(wet);
    wet.connect(layer.bus);
    layer.effect = convolver;
  }

  function addEcho(layer) {
    const delay = remember(layer, context.createDelay(1));
    const feedback = remember(layer, context.createGain());
    const wet = remember(layer, context.createGain());
    delay.delayTime.value = 0.48;
    feedback.gain.value = 0.25;
    wet.gain.value = 0.35;
    delay.connect(feedback);
    feedback.connect(delay);
    delay.connect(wet);
    wet.connect(layer.bus);
    layer.effect = delay;
  }

  function makeTheme(layer, film) {
    const hash = film.hash;
    const random = randomGenerator(hash);
    const root = 45 + hash % 8;
    const brightness = 700 + ((hash >>> 8) % 1200);
    const mode = film.category;
    const major = hash & 1 ? [0, 2, 4, 6, 7, 9, 11] : [0, 2, 4, 5, 7, 9, 11];
    const minor = [0, 2, 3, 5, 7, 8, 10];
    const scale = mode === "beyond-stars" ? major : minor;
    layer.mode = mode;
    layer.root = root;
    layer.brightness = brightness;
    layer.pattern = Array.from({ length: 8 }, () => scale[Math.floor(random() * scale.length)]);
    layer.random = random;
    layer.step = 0;
    layer.nextTime = context.currentTime + 0.05;

    if (mode === "beyond-stars") {
      layer.tempo = 60 + ((hash >>> 4) % 13);
      addReverb(layer);
      addPad(layer, [root, root, root + 4, root + 4, root + 7, root + 7], {
        level: 0.009, detuned: true, wide: true, cutoff: brightness, lfo: 0.035
      });
    } else if (mode === "time-reality") {
      layer.tempo = 90 + ((hash >>> 4) % 21);
      addPad(layer, [root, root + 3, root + 7], { level: 0.008, cutoff: brightness });
    } else if (mode === "future-humanity") {
      layer.tempo = 100 + ((hash >>> 4) % 21);
    } else if (mode === "unknown") {
      addEcho(layer);
      addPad(layer, [root - 12, root - 12, root - 11, root - 6], {
        level: 0.01, detuned: true, cutoff: brightness * 0.7, lfo: 0.025
      });
    }
  }

  function releaseVoice(layer, source, nodes) {
    source.onended = () => {
      layer.sources.delete(source);
      nodes.forEach((node) => {
        node.disconnect();
        layer.nodes.delete(node);
      });
    };
  }

  function playTone(layer, when, note, options) {
    const oscillator = remember(layer, context.createOscillator());
    const filter = remember(layer, context.createBiquadFilter());
    const envelope = remember(layer, context.createGain());
    oscillator.type = options.wave;
    oscillator.frequency.value = midi(note);
    filter.type = "lowpass";
    filter.frequency.value = options.cutoff;
    envelope.gain.setValueAtTime(0.0001, when);
    envelope.gain.linearRampToValueAtTime(options.level, when + options.attack);
    envelope.gain.exponentialRampToValueAtTime(0.0001, when + options.duration);
    oscillator.connect(filter);
    filter.connect(envelope);
    envelope.connect(layer.bus);
    if (layer.effect && options.effect) envelope.connect(layer.effect);
    startSource(layer, oscillator, when);
    oscillator.stop(when + options.duration + 0.02);
    releaseVoice(layer, oscillator, [oscillator, filter, envelope]);
  }

  function playClick(layer, when) {
    const noise = remember(layer, context.createBufferSource());
    const filter = remember(layer, context.createBiquadFilter());
    const envelope = remember(layer, context.createGain());
    noise.buffer = noiseBuffer;
    filter.type = "bandpass";
    filter.frequency.value = layer.brightness + 900;
    envelope.gain.setValueAtTime(0.018, when);
    envelope.gain.exponentialRampToValueAtTime(0.0001, when + 0.035);
    noise.connect(filter);
    filter.connect(envelope);
    envelope.connect(layer.bus);
    startSource(layer, noise, when);
    noise.stop(when + 0.04);
    releaseVoice(layer, noise, [noise, filter, envelope]);
  }

  function scheduleNote(layer, when) {
    const degree = layer.pattern[layer.step % layer.pattern.length];
    if (layer.mode === "beyond-stars") {
      playTone(layer, when, layer.root + 24 + degree, {
        wave: "sine", cutoff: layer.brightness * 2, level: 0.028, attack: 0.12, duration: 1.8, effect: true
      });
      layer.nextTime += 60 / layer.tempo;
    } else if (layer.mode === "time-reality") {
      playClick(layer, when);
      playTone(layer, when, layer.root + 12 + degree, {
        wave: "triangle", cutoff: layer.brightness, level: 0.026, attack: 0.025, duration: 0.32
      });
      layer.nextTime += 30 / layer.tempo;
    } else if (layer.mode === "future-humanity") {
      if (layer.step % 2 === 0) {
        playTone(layer, when, layer.root - 12 + (degree % 2 ? 3 : 0), {
          wave: "sawtooth", cutoff: layer.brightness * 0.55, level: 0.035, attack: 0.025, duration: 0.35
        });
      }
      playTone(layer, when, layer.root + 12 + degree, {
        wave: "square", cutoff: layer.brightness, level: 0.016, attack: 0.015, duration: 0.18
      });
      layer.nextTime += 30 / layer.tempo;
    } else {
      playTone(layer, when, layer.root + 25 + degree, {
        wave: "sine", cutoff: layer.brightness * 2, level: 0.022, attack: 0.14, duration: 1.4, effect: true
      });
      layer.nextTime += 2.4 + layer.random() * 3.2;
    }
    layer.step += 1;
  }

  // Scheduler: timers only fill a short lookahead; the audio clock places notes.
  function schedule() {
    schedulerTimer = 0;
    if (!currentLayer || !currentLayer.mode || !isEligible()) return;
    const now = context.currentTime;
    if (currentLayer.nextTime < now - 0.2) currentLayer.nextTime = now + 0.05;
    while (currentLayer.nextTime < now + 0.25) {
      scheduleNote(currentLayer, currentLayer.nextTime);
    }
    schedulerTimer = window.setTimeout(schedule, 80);
  }

  function disposeLayer(layer) {
    layer.nodes.forEach((node) => node.disconnect());
    layer.nodes.clear();
    layer.sources.clear();
    layers.delete(layer);
  }

  function fadeOut(layer, duration) {
    const now = context.currentTime;
    if (layer.fadeUntil && layer.fadeUntil <= now + duration) return;
    layer.fadeUntil = now + duration;
    window.clearTimeout(layer.cleanupTimer);
    const gain = layer.bus.gain;
    if (typeof gain.cancelAndHoldAtTime === "function") gain.cancelAndHoldAtTime(now);
    else {
      gain.cancelScheduledValues(now);
      gain.setValueAtTime(gain.value, now);
    }
    gain.linearRampToValueAtTime(0, now + duration);
    layer.sources.forEach((source) => source.stop(now + duration + 0.02));
    layer.cleanupTimer = window.setTimeout(() => disposeLayer(layer), (duration + 0.1) * 1000);
  }

  function stopAll() {
    window.clearTimeout(schedulerTimer);
    schedulerTimer = 0;
    currentLayer = null;
    layers.forEach((layer) => fadeOut(layer, 1));
  }

  function changeLayer() {
    const key = currentFilm ? `${currentFilm.category}:${currentFilm.hash}` : "hall";
    if (currentLayer?.key === key) return;
    window.clearTimeout(schedulerTimer);
    schedulerTimer = 0;
    if (currentLayer) fadeOut(currentLayer, 1.5);
    const bus = context.createGain();
    const layer = { key, bus, nodes: new Set([bus]), sources: new Set(), cleanupTimer: 0 };
    layers.add(layer);
    bus.gain.setValueAtTime(0, context.currentTime);
    bus.gain.linearRampToValueAtTime(currentFilm ? 3 : 1, context.currentTime + 1.5);
    bus.connect(master);
    if (currentFilm) makeTheme(layer, currentFilm);
    else addAmbience(layer);
    currentLayer = layer;
    if (layer.mode) schedule();
  }

  function reportAudioError(error) {
    console.error("Could not start cinema audio.", error);
    enabled = false;
    savePreference();
    if (context) stopAll();
    errorMessage = "AUDIO COULD NOT START";
    updateControls();
  }

  function resumeContext(fromGesture = false) {
    if (resumePending && !fromGesture) return;
    resumePending = true;
    const attempt = ++resumeAttempt;
    context.resume().then(() => {
      if (attempt !== resumeAttempt) return;
      resumePending = false;
      refresh();
    }).catch((error) => {
      if (attempt !== resumeAttempt) return;
      resumePending = false;
      reportAudioError(error);
    });
  }

  function refresh() {
    if (!isEligible()) {
      if (currentLayer || layers.size) stopAll();
      return;
    }
    if (!context) {
      updateControls();
      return;
    }
    if (context.state !== "running") {
      resumeContext();
      return;
    }
    errorMessage = "";
    updateControls();
    changeLayer();
  }

  // Controls: a saved ON choice waits for a new gesture before unlocking audio.
  function unlockAudio(fromToggle = false) {
    if (!enabled || !pageAvailable || document.hidden || (!fromToggle && !isEligible())) return;
    try {
      if (!context) createContext();
      if (context.state === "running") refresh();
      else resumeContext(true);
    } catch (error) {
      reportAudioError(error);
    }
  }

  toggle.addEventListener("click", () => {
    enabled = !enabled;
    errorMessage = "";
    savePreference();
    updateControls();
    if (enabled) unlockAudio(true);
    else {
      resumeAttempt += 1;
      resumePending = false;
      refresh();
    }
  });
  volume.addEventListener("input", setVolume);
  document.addEventListener("click", (event) => {
    if (enabled && !toggle.contains(event.target) && (!context || context.state !== "running")) unlockAudio();
  });
  document.addEventListener("keydown", (event) => {
    if (enabled && !toggle.contains(event.target) && (!context || context.state !== "running") && !event.repeat) unlockAudio();
  });
  document.addEventListener("visibilitychange", refresh);
  function applySharedPreference(value) {
    if (enabled === value) return;
    enabled = value;
    errorMessage = "";
    if (!enabled) {
      resumeAttempt += 1;
      resumePending = false;
    }
    updateControls();
    refresh();
  }
  window.addEventListener("time-archive-sound-change", (event) => {
    if (typeof event.detail?.enabled === "boolean") applySharedPreference(event.detail.enabled);
  });
  window.addEventListener("storage", (event) => {
    if (event.key === storageKey) applySharedPreference(event.newValue === "on");
  });
  window.addEventListener("pagehide", () => {
    pageAvailable = false;
    refresh();
  });
  window.addEventListener("pageshow", () => {
    pageAvailable = true;
    refresh();
  });

  new IntersectionObserver((entries) => {
    zoneVisible = entries[0].isIntersecting && entries[0].intersectionRatio > 0;
    refresh();
  }).observe(zone);
  new MutationObserver(refresh).observe(experience, {
    attributes: true,
    attributeFilter: ["aria-busy"]
  });
  new MutationObserver(refresh).observe(duel, {
    attributes: true,
    attributeFilter: ["open"]
  });
  new MutationObserver(refresh).observe(document.body, { childList: true });

  controls.hidden = false;
  updateControls();
  window.CinemaSound = {
    setFilm(film, hash) {
      currentFilm = film ? { category: film.category, hash } : null;
      refresh();
    },
    setSceneActive(active) {
      sceneActive = active;
      refresh();
    }
  };
})();
