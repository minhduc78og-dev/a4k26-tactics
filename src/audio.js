// Multi-layer Web Audio SFX Engine (Noise bursts + Filters + FM + Sub-bass)
// Gives every UI action & champion skill a genuinely distinct, game-grade sound offline!
const AudioSFX = (() => {
  let ctx = null;
  let noiseBuf = null;
  let enabled = true;
  const sfxBuffers = {};
  const SFX_FILES = {
    coin: 'assets/sfx/coin.mp3',
    craft: 'assets/sfx/craft.mp3',
    fire: 'assets/sfx/fire.mp3',
    heal: 'assets/sfx/heal.mp3',
    hit: 'assets/sfx/hit.mp3',
    laser: 'assets/sfx/laser.mp3',
    slam: 'assets/sfx/slam.mp3',
    slash: 'assets/sfx/slash.mp3'
  };

  function preloadSamples() {
    if (!ctx) return;
    Object.entries(SFX_FILES).forEach(([key, url]) => {
      if (sfxBuffers[key] !== undefined) return;
      sfxBuffers[key] = null; // mark loading
      fetch(url)
        .then(r => r.ok ? r.arrayBuffer() : null)
        .then(buf => buf ? ctx.decodeAudioData(buf) : null)
        .then(decoded => { if (decoded) sfxBuffers[key] = decoded; })
        .catch(() => { /* file:// or offline fallback keeps synth */ });
    });
  }

  function playSample(key, vol = 0.42, jitter = 0.06) {
    if (!enabled) return false;
    init();
    if (!ctx || !sfxBuffers[key]) return false;
    const src = ctx.createBufferSource();
    src.buffer = sfxBuffers[key];
    src.playbackRate.value = 1 + (Math.random() * 2 - 1) * jitter;
    const g = ctx.createGain();
    g.gain.value = vol;
    src.connect(g);
    g.connect(ctx.destination);
    src.start(0);
    return true;
  }

  function init() {
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) ctx = new AudioCtx();
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    if (ctx && !noiseBuf) {
      const len = ctx.sampleRate * 1.0;
      noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      preloadSamples();
    }
  }

  ['pointerdown', 'keydown'].forEach(ev => {
    window.addEventListener(ev, () => init(), { once: false, passive: true });
  });

  function tone(freq, dur, type = 'sine', vol = 0.16, slideTo = null, delay = 0) {
    if (!enabled) return;
    init();
    if (!ctx) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  function noise(dur, filterType = 'bandpass', freq = 1200, q = 1.5, vol = 0.14, delay = 0, slideFreq = null) {
    if (!enabled) return;
    init();
    if (!ctx || !noiseBuf) return;
    const t = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const f = ctx.createBiquadFilter();
    f.type = filterType;
    f.frequency.setValueAtTime(freq, t);
    f.Q.value = q;
    if (slideFreq) f.frequency.exponentialRampToValueAtTime(Math.max(60, slideFreq), t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
    src.connect(f);
    f.connect(g);
    g.connect(ctx.destination);
    src.start(t);
    src.stop(t + dur + 0.03);
  }

  // Gentle ambient BGM loop
  let bgmTimer = null;
  let bgmOn = false;
  const bgmChords = [
    [220, 261.6, 329.6],
    [174.6, 220, 261.6],
    [196, 246.9, 293.7],
    [164.8, 196, 246.9]
  ];
  let chordIdx = 0;
  function playBgmStep() {
    if (!bgmOn || !enabled) return;
    const chord = bgmChords[chordIdx++ % bgmChords.length];
    chord.forEach(f => tone(f, 1.55, 'sine', 0.025, null, 0));
  }

  return {
    toggleBgm() {
      bgmOn = !bgmOn;
      if (bgmOn) { playBgmStep(); bgmTimer = setInterval(playBgmStep, 1650); }
      else if (bgmTimer) { clearInterval(bgmTimer); bgmTimer = null; }
      return bgmOn;
    },
    isBgmOn() { return bgmOn; },
    toggle() { enabled = !enabled; return enabled; },
    isEnabled() { return enabled; },

    // Tactile wooden UI click
    click() {
      tone(280, 0.035, 'triangle', 0.14, 140, 0);
      noise(0.025, 'highpass', 2400, 1, 0.05, 0);
    },

    // Crisp metallic coin clink (Freesound CC0 + synth fallback)
    coin() {
      if (playSample('coin', 0.45, 0.04)) return;
      tone(1976, 0.06, 'sine', 0.14, null, 0);
      tone(2637, 0.22, 'sine', 0.12, null, 0.045);
      tone(3951, 0.14, 'sine', 0.05, null, 0.045);
    },

    // Buying a champion (card slap + coin clink)
    buy() {
      noise(0.06, 'bandpass', 900, 1.2, 0.16, 0, 1600);
      tone(1480, 0.09, 'sine', 0.13, 1976, 0.02);
      tone(1976, 0.16, 'sine', 0.1, null, 0.06);
    },

    // Rolling shop (real card shuffle swipe!)
    roll() {
      noise(0.07, 'bandpass', 1400, 1.0, 0.16, 0, 3200);
      noise(0.07, 'bandpass', 1800, 1.2, 0.14, 0.06, 800);
      tone(320, 0.05, 'triangle', 0.08, 480, 0.02);
    },

    // Level up (bright harp glissando)
    levelUp() {
      [523, 659, 784, 988, 1046, 1319].forEach((f, i) => {
        tone(f, 0.26, 'triangle', 0.13, null, i * 0.048);
      });
      noise(0.28, 'highpass', 4500, 1, 0.05, 0.18);
    },

    // Star up (epic metallic fanfare + sparkle shimmer)
    starUp() {
      tone(262, 0.22, 'triangle', 0.16, null, 0);
      tone(523, 0.22, 'triangle', 0.17, null, 0.07);
      tone(659, 0.25, 'triangle', 0.17, null, 0.14);
      tone(784, 0.35, 'sine', 0.18, null, 0.21);
      tone(1046, 0.45, 'sine', 0.2, null, 0.28);
      noise(0.35, 'highpass', 5200, 1.5, 0.07, 0.2);
    },

    // Loot pickup sparkle
    pickup() {
      tone(880, 0.08, 'sine', 0.14, null, 0);
      tone(1175, 0.09, 'sine', 0.14, null, 0.055);
      tone(1760, 0.2, 'sine', 0.13, null, 0.11);
    },

    // Blacksmith anvil craft! (Freesound CC0 + synth fallback)
    craft() {
      if (playSample('craft', 0.5, 0.03)) return;
      noise(0.05, 'bandpass', 2200, 2.5, 0.2, 0);
      tone(880, 0.32, 'triangle', 0.18, 660, 0);
      tone(1760, 0.42, 'sine', 0.14, null, 0.02);
      tone(1319, 0.35, 'sine', 0.13, null, 0.14);
    },

    // Armor metallic snap
    itemEquip() {
      noise(0.045, 'bandpass', 1800, 2, 0.16, 0, 700);
      tone(380, 0.08, 'square', 0.06, 620, 0);
      tone(980, 0.14, 'sine', 0.1, null, 0.04);
    },

    // Heavy hollow HP loss thud
    hpLoss() {
      tone(145, 0.28, 'sine', 0.24, 42, 0);
      noise(0.14, 'lowpass', 380, 1, 0.18, 0, 120);
    },

    // 5-gold 3-star anime cutscene
    cutscene() {
      noise(0.38, 'bandpass', 400, 1.2, 0.2, 0, 2600);
      tone(131, 0.55, 'sawtooth', 0.09, 262, 0);
      tone(523, 0.55, 'triangle', 0.17, null, 0.2);
      tone(659, 0.55, 'triangle', 0.17, null, 0.28);
      tone(784, 0.6, 'sine', 0.19, null, 0.36);
      tone(1046, 0.85, 'sine', 0.21, null, 0.46);
    },

    // Distinct combat skill SFX (Real Freesound CC0 samples + synth fallback!)
    hit() {
      if (playSample('hit', 0.16, 0.1)) return;
      noise(0.03, 'lowpass', 700, 1, 0.045, 0);
    },
    skill() {
      noise(0.12, 'bandpass', 1000, 2, 0.1, 0, 2400);
      tone(440, 0.16, 'triangle', 0.12, 660, 0);
    },
    laser() {
      if (playSample('laser', 0.45, 0.05)) return;
      tone(1400, 0.32, 'sawtooth', 0.08, 160, 0);
      tone(980, 0.28, 'sine', 0.13, 240, 0.02);
      noise(0.24, 'bandpass', 2800, 2.5, 0.12, 0, 600);
    },
    poison() {
      tone(190, 0.1, 'sine', 0.14, 340, 0);
      tone(240, 0.09, 'sine', 0.13, 420, 0.09);
      tone(170, 0.12, 'sine', 0.14, 300, 0.18);
      noise(0.22, 'bandpass', 650, 3, 0.1, 0, 1100);
    },
    healZone() {
      if (playSample('heal', 0.45, 0.03)) return;
      [523, 659, 784, 1046].forEach((f, i) => {
        tone(f, 0.32, 'sine', 0.11, null, i * 0.06);
      });
    },
    jump() {
      noise(0.2, 'bandpass', 500, 1.5, 0.14, 0, 2400);
      tone(200, 0.16, 'sine', 0.08, 540, 0);
    },
    slam() {
      if (playSample('slam', 0.52, 0.05)) return;
      tone(120, 0.32, 'sine', 0.26, 32, 0);
      noise(0.25, 'lowpass', 520, 0.9, 0.24, 0, 90);
    },
    slash() {
      if (playSample('slash', 0.45, 0.08)) return;
      noise(0.11, 'highpass', 1800, 1.4, 0.2, 0, 650);
      tone(820, 0.09, 'sawtooth', 0.055, 190, 0);
    },
    kick() {
      if (playSample('hit', 0.38, 0.08)) return;
      tone(190, 0.1, 'sine', 0.2, 58, 0);
      noise(0.06, 'bandpass', 950, 1.2, 0.18, 0);
    },
    fire() {
      if (playSample('fire', 0.48, 0.06)) return;
      noise(0.38, 'lowpass', 900, 0.8, 0.24, 0, 260);
      tone(110, 0.28, 'sawtooth', 0.06, 65, 0);
    },
    rap() {
      // 808 beat drop (Flow Đánh Đổi / Hoảng Hốt)
      tone(140, 0.14, 'sine', 0.22, 48, 0);
      noise(0.06, 'bandpass', 2000, 1.5, 0.15, 0.11);
      tone(130, 0.14, 'sine', 0.22, 46, 0.22);
      noise(0.04, 'highpass', 6000, 1, 0.1, 0.16);
    },
    crit() {
      noise(0.05, 'highpass', 2600, 1.5, 0.12, 0);
      tone(920, 0.08, 'triangle', 0.12, 340, 0);
    },
    heal() {
      tone(587, 0.14, 'sine', 0.1, 880, 0);
    },
    win() {
      tone(523, 0.2, 'triangle', 0.15, null, 0);
      tone(659, 0.2, 'triangle', 0.15, null, 0.1);
      tone(784, 0.25, 'triangle', 0.16, null, 0.2);
      tone(1046, 0.4, 'sine', 0.18, null, 0.3);
    },
    lose() {
      tone(311, 0.26, 'triangle', 0.14, 233, 0);
      tone(233, 0.38, 'sine', 0.14, 175, 0.18);
    }
  };
})();
