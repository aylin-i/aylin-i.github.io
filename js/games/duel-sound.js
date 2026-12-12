(() => {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  const storageKey = "timeArchiveCinemaSound";
  const preferenceEvent = "time-archive-sound-change";
  const effectNames = new Set(["player-shot", "enemy-shot", "core-hit", "player-hit", "core-destroyed", "victory", "ui"]);
  let muted = true;
  try {
    let preference = localStorage.getItem(storageKey);
    if (preference === null) {
      preference = sessionStorage.getItem(storageKey);
      if (preference !== null) localStorage.setItem(storageKey, preference);
    }
    muted = preference !== "on";
  } catch (error) {
    console.warn("Could not read the sound preference.", error);
  }

  let context = null;
  let master = null;
  let noise = null;
  let music = null;
  let effects = null;
  let wanted = false;
  let outro = false;
  let scheduler = 0;
  let nextTime = 0;
  let step = 0;
  let resumeAttempt = 0;
  const lastPlayed = new Map();
  const retired = new Set();

  function createContext() {
    context = new AudioContextClass();
    master = context.createGain();
    master.gain.value = 0.18;
    master.connect(context.destination);
    noise = context.createBuffer(1, context.sampleRate, context.sampleRate);
    const samples = noise.getChannelData(0);
    for (let i = 0; i < samples.length; i += 1) samples[i] = Math.random() * 2 - 1;
    context.addEventListener("statechange", () => {
      if (context.state === "running") refresh();
    });
  }

  function layer() {
    const bus = context.createGain();
    bus.gain.setValueAtTime(0, context.currentTime);
    bus.gain.linearRampToValueAtTime(1, context.currentTime + 0.2);
    bus.connect(master);
    return { bus, sources: new Set(), cleanup: 0 };
  }

  function stopLayer(group, fade) {
    if (!group || retired.has(group)) return;
    retired.add(group);
    const now = context.currentTime;
    const gain = group.bus.gain;
    if (typeof gain.cancelAndHoldAtTime === "function") gain.cancelAndHoldAtTime(now);
    else {
      gain.cancelScheduledValues(now);
      gain.setValueAtTime(gain.value, now);
    }
    gain.linearRampToValueAtTime(0, now + fade);
    group.sources.forEach((source) => source.stop(now + fade + 0.01));
    group.cleanup = window.setTimeout(() => {
      group.bus.disconnect();
      retired.delete(group);
    }, (fade + 0.1) * 1000);
  }

  function voice(group, source, nodes, when, duration) {
    group.sources.add(source);
    source.onended = () => {
      group.sources.delete(source);
      source.disconnect();
      nodes.forEach((node) => node.disconnect());
    };
    source.start(when);
    source.stop(when + duration + 0.02);
  }

  function tone(group, when, frequency, endFrequency, duration, level, wave = "triangle") {
    const oscillator = context.createOscillator();
    const envelope = context.createGain();
    oscillator.type = wave;
    oscillator.frequency.setValueAtTime(frequency, when);
    oscillator.frequency.exponentialRampToValueAtTime(endFrequency, when + duration);
    envelope.gain.setValueAtTime(0.0001, when);
    envelope.gain.linearRampToValueAtTime(level, when + 0.01);
    envelope.gain.exponentialRampToValueAtTime(0.0001, when + duration);
    oscillator.connect(envelope);
    envelope.connect(group.bus);
    voice(group, oscillator, [envelope], when, duration);
  }

  function noiseHit(group, when, duration, level, frequency, filterType) {
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const envelope = context.createGain();
    source.buffer = noise;
    filter.type = filterType;
    filter.frequency.value = frequency;
    envelope.gain.setValueAtTime(level, when);
    envelope.gain.exponentialRampToValueAtTime(0.0001, when + duration);
    source.connect(filter);
    filter.connect(envelope);
    envelope.connect(group.bus);
    voice(group, source, [filter, envelope], when, duration);
  }

  // Eight bars of original, clock-scheduled notes and percussion.
  function schedule() {
    scheduler = 0;
    if (!music || !wanted || muted || document.hidden) return;
    const roots = [0, 5, 1, 3, 0, 8, 5, 1];
    const degrees = [0, 3, 7, 1, 5, 3, 10, 7];
    if (nextTime < context.currentTime - 0.2) nextTime = context.currentTime + 0.05;
    while (nextTime < context.currentTime + 0.25) {
      const bar = Math.floor(step / 16) % roots.length;
      const pulse = step % 16;
      const root = 55 * Math.pow(2, roots[bar] / 12);
      if (pulse % 4 === 0) tone(music, nextTime, root, root, 0.22, 0.15, "sawtooth");
      if (pulse % 2 === 0) {
        const note = root * Math.pow(2, (12 + degrees[(pulse / 2 + bar) % degrees.length]) / 12);
        tone(music, nextTime, note, note, 0.14, 0.045, "triangle");
        noiseHit(music, nextTime, 0.035, 0.035, 6500, "highpass");
      }
      if (pulse % 8 === 0) tone(music, nextTime, 95, 42, 0.15, 0.16, "sine");
      step = (step + 1) % 128;
      nextTime += 60 / 112 / 4;
    }
    scheduler = window.setTimeout(schedule, 80);
  }

  function stopMusic() {
    window.clearTimeout(scheduler);
    scheduler = 0;
    stopLayer(music, 0.2);
    music = null;
  }

  function silence() {
    stopMusic();
    stopLayer(effects, 0.12);
    effects = null;
    outro = false;
  }

  function refresh() {
    if (!wanted || muted || document.hidden) {
      silence();
      return;
    }
    if (!context || context.state !== "running" || music) return;
    music = layer();
    effects = layer();
    step = 0;
    nextTime = context.currentTime + 0.05;
    schedule();
  }

  function unlock() {
    if (!wanted || muted || document.hidden || !AudioContextClass) return;
    try {
      if (!context) createContext();
      if (context.state === "running") {
        refresh();
        return;
      }
      const attempt = ++resumeAttempt;
      context.resume().then(() => {
        if (attempt !== resumeAttempt) return;
        refresh();
      }).catch((error) => {
        if (attempt !== resumeAttempt) return;
        console.error("Could not start duel audio.", error);
      });
    } catch (error) {
      console.error("Could not start duel audio.", error);
    }
  }

  function start() {
    wanted = true;
    outro = false;
    unlock();
  }

  function stop() {
    wanted = false;
    resumeAttempt += 1;
    silence();
  }

  function applyMuted(value) {
    if (muted === value) return;
    muted = value;
    if (muted) {
      resumeAttempt += 1;
      silence();
    } else if (wanted && context) {
      unlock();
    }
  }

  function setMuted(value) {
    applyMuted(Boolean(value));
    const preference = muted ? "off" : "on";
    try {
      localStorage.setItem(storageKey, preference);
    } catch (error) {
      console.warn("Could not save the sound preference.", error);
    }
    window.dispatchEvent(new CustomEvent(preferenceEvent, { detail: { enabled: !muted } }));
  }

  // Small effects share the same quiet master and are rate-limited per kind.
  function play(name) {
    if (!effectNames.has(name)) throw new RangeError(`Unknown duel sound: ${name}`);
    if (name === "core-destroyed") {
      wanted = false;
      stopMusic();
      outro = Boolean(effects && !muted && !document.hidden && context.state === "running");
    }
    if ((!wanted && !outro) || muted || document.hidden || !effects || context.state !== "running") return;
    const now = context.currentTime;
    const previous = lastPlayed.get(name);
    if (previous !== undefined && now - previous < 0.06) return;
    lastPlayed.set(name, now);
    if (name === "player-shot") tone(effects, now, 720, 420, 0.09, 0.09, "square");
    else if (name === "enemy-shot") tone(effects, now, 390, 180, 0.12, 0.065, "triangle");
    else if (name === "core-hit") tone(effects, now, 210, 115, 0.1, 0.09, "sine");
    else if (name === "player-hit") {
      tone(effects, now, 180, 75, 0.2, 0.1, "triangle");
      noiseHit(effects, now, 0.12, 0.045, 1200, "lowpass");
    } else if (name === "core-destroyed") {
      tone(effects, now, 160, 38, 0.65, 0.14, "sine");
      noiseHit(effects, now, 0.55, 0.11, 900, "lowpass");
    } else if (name === "victory") {
      [392, 466.16, 587.33].forEach((frequency, index) => {
        tone(effects, now + 0.38 + index * 0.12, frequency, frequency, 0.28, 0.075, "sine");
      });
    } else if (name === "ui") {
      tone(effects, now, 520, 620, 0.07, 0.045, "sine");
    }
  }

  window.addEventListener(preferenceEvent, (event) => {
    if (typeof event.detail?.enabled === "boolean") applyMuted(!event.detail.enabled);
  });
  window.addEventListener("storage", (event) => {
    if (event.key === storageKey) applyMuted(event.newValue !== "on");
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      resumeAttempt += 1;
      silence();
    } else if (wanted && !muted && context) {
      unlock();
    }
  });
  const retryOnGesture = () => {
    if (wanted && !muted && (!context || context.state !== "running")) unlock();
  };
  document.addEventListener("click", retryOnGesture);
  document.addEventListener("keydown", (event) => {
    if (!event.repeat) retryOnGesture();
  });

  window.DuelSound = {
    start,
    stop,
    setMuted,
    play,
    isMuted: () => muted,
    available: typeof AudioContextClass === "function"
  };
})();
