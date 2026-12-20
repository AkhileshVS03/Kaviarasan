/* ==========================================================================
   BIRTHDAY SURPRISE FOR KAVIARASAN M
   ========================================================================== */
const CARD_CONFIG = {
  friendName: 'Kaviarasan M',
  passcode: '2112', // DDMM for December 21
  passcodeHint: "Hint: Your special day in DDMM format (e.g. 0509 for Sept 5) ✨",
  balloonWords: ['Wishing', 'you', 'an epic', 'year!'],
  moments: [
    { caption: 'Cheers to your day!', photo: 'assets/moment-1.jpg' },
    { caption: 'Good vibes & great talks', photo: 'assets/moment-2.jpg' },
    { caption: 'Always up for an adventure', photo: 'assets/moment-3.jpg' },
    { caption: "Here's to a bright year ahead!", photo: 'assets/moment-4.jpg' }
  ],
  letter:
    "Dear Kaviarasan M,\n\n" +
    "Happy Birthday to an awesome friend! 🎂\n\n" +
    "Thank you for always bringing great energy, real laughs, and good vibes wherever you go. " +
    "I'm genuinely glad to have a friend like you in my corner.\n\n" +
    "Wishing you a year full of big wins, unforgettable trips, good health, and everything you've been working towards.\n\n" +
    "Have the best birthday ever,\nYour friend ✨"
};

const SCREENS = [
  'screen-lock',
  'screen-greet',
  'screen-balloons',
  'screen-candle',
  'screen-wishes',
  'screen-moments',
  'screen-letter',
  'screen-gift',
  'screen-finale'
];

let currentScreenIdx = 0;
let enteredPin = '';
let soundEnabled = true;
let audioCtx = null;

// Interactive state
let noClicks = 0;
let poppedCount = 0;
let candleBlown = false;
let micStream = null;
let micRaf = null;
let flippedWishes = 0;
let deckIndex = 0;
let typeTimer = null;
let letterTypingDone = false;
let finaleConfettiTimer = null;

/* ==========================================================================
   WEB AUDIO SYNTH (NO EXTERNAL SOUND FILES NEEDED)
   ========================================================================== */
function getAudio() {
  if (!soundEnabled) return null;
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) audioCtx = new Ctx();
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(freq, duration = 0.08, type = 'sine', gainVal = 0.065, delay = 0) {
  const ctx = getAudio();
  if (!ctx) return;
  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

function sfxClick() { playTone(580, 0.06, 'sine', 0.048); }
function sfxError() {
  playTone(210, 0.14, 'triangle', 0.07);
  playTone(170, 0.18, 'triangle', 0.06, 0.1);
}
function sfxChime() {
  [523.25, 659.25, 783.99, 1046.5].forEach((n, i) => playTone(n, 0.3, 'sine', 0.06, i * 0.07));
}
function sfxPop() {
  const ctx = getAudio();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(420, now);
  osc.frequency.exponentialRampToValueAtTime(92, now + 0.09);
  gain.gain.setValueAtTime(0.16, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.12);
}
function sfxBlow() {
  const ctx = getAudio();
  if (!ctx) return;
  const bufSize = Math.floor(ctx.sampleRate * 0.45);
  const buffer = ctx.createBuffer(1, bufSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufSize; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / bufSize);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 600;
  filter.Q.value = 0.9;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.18, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);
  src.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  src.start();
}
function sfxCelebration() {
  [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.5].forEach((n, i) =>
    playTone(n, 0.42, 'triangle', 0.058, i * 0.06)
  );
}

/* ==========================================================================
   WARM GOLDEN CONFETTI CANVAS
   ========================================================================== */
const canvas = document.getElementById('fx-canvas');
const ctx2d = canvas.getContext('2d');
let particles = [];
let animFrameId = null;

function resizeCanvas() {
  canvas.width = window.innerWidth * window.devicePixelRatio;
  canvas.height = window.innerHeight * window.devicePixelRatio;
  canvas.style.width = `${window.innerWidth}px`;
  canvas.style.height = `${window.innerHeight}px`;
  ctx2d.setTransform(window.devicePixelRatio, 0, 0, window.devicePixelRatio, 0, 0);
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

const PALETTE = ['#e66e51', '#f2b157', '#5ea39b', '#1e2942', '#ffd98e', '#f69c84', '#ffffff'];

function spawnBurst(x, y, count = 42) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 3 + Math.random() * 7.5;
    particles.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 3.6,
      size: 6 + Math.random() * 6,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 0.22,
      color: PALETTE[Math.floor(Math.random() * PALETTE.length)],
      shape: Math.random() < 0.25 ? 'star' : Math.random() < 0.65 ? 'rect' : 'circle',
      gravity: 0.14,
      drag: 0.985,
      alpha: 1,
      life: 0,
      maxLife: 90 + Math.random() * 70
    });
  }
  startParticleLoop();
}

function spawnRain(count = 22) {
  for (let i = 0; i < count; i++) {
    particles.push({
      x: Math.random() * window.innerWidth,
      y: -15 - Math.random() * 80,
      vx: (Math.random() - 0.5) * 2,
      vy: 2 + Math.random() * 2.8,
      size: 6 + Math.random() * 6,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 0.12,
      color: PALETTE[Math.floor(Math.random() * PALETTE.length)],
      shape: Math.random() < 0.25 ? 'star' : Math.random() < 0.65 ? 'rect' : 'circle',
      gravity: 0.015,
      drag: 0.995,
      alpha: 1,
      life: 0,
      maxLife: 190 + Math.random() * 90
    });
  }
  startParticleLoop();
}

function drawStar(c, r) {
  c.beginPath();
  for (let i = 0; i < 8; i++) {
    const rad = i % 2 === 0 ? r : r * 0.42;
    const a = (i * Math.PI) / 4;
    if (i === 0) c.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
    else c.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
  }
  c.closePath();
  c.fill();
}

function startParticleLoop() {
  if (animFrameId) return;
  const tick = () => {
    ctx2d.clearRect(0, 0, window.innerWidth, window.innerHeight);
    particles = particles.filter((p) => {
      p.life++;
      p.vx *= p.drag;
      p.vy += p.gravity;
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.vrot;
      if (p.life > p.maxLife * 0.65) {
        p.alpha = Math.max(0, 1 - (p.life - p.maxLife * 0.65) / (p.maxLife * 0.35));
      }
      ctx2d.save();
      ctx2d.globalAlpha = p.alpha;
      ctx2d.translate(p.x, p.y);
      ctx2d.rotate(p.rot);
      ctx2d.fillStyle = p.color;
      if (p.shape === 'rect') ctx2d.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.62);
      else if (p.shape === 'circle') {
        ctx2d.beginPath();
        ctx2d.arc(0, 0, p.size * 0.42, 0, Math.PI * 2);
        ctx2d.fill();
      } else drawStar(ctx2d, p.size * 0.68);
      ctx2d.restore();
      return p.life < p.maxLife && p.y < window.innerHeight + 60;
    });
    if (particles.length > 0) animFrameId = requestAnimationFrame(tick);
    else {
      animFrameId = null;
      ctx2d.clearRect(0, 0, window.innerWidth, window.innerHeight);
    }
  };
  animFrameId = requestAnimationFrame(tick);
}

function initAmbientSparks() {
  const wrap = document.getElementById('ambient-sparks');
  const glyphs = ['✦', '✧', '·', '✦', '•'];
  for (let i = 0; i < 18; i++) {
    const el = document.createElement('span');
    el.className = 'spark';
    el.textContent = glyphs[i % glyphs.length];
    el.style.left = `${Math.random() * 100}%`;
    el.style.fontSize = `${10 + Math.random() * 16}px`;
    el.style.animationDuration = `${12 + Math.random() * 12}s`;
    el.style.animationDelay = `${-Math.random() * 20}s`;
    wrap.appendChild(el);
  }
}

/* ==========================================================================
   NAVIGATION & PROGRESS BAR
   ========================================================================== */
function goToScreen(idx) {
  stopMic();
  clearInterval(typeTimer);
  if (finaleConfettiTimer) {
    clearInterval(finaleConfettiTimer);
    finaleConfettiTimer = null;
  }

  SCREENS.forEach((id, i) => {
    const el = document.getElementById(id);
    if (el) el.classList.toggle('active', i === idx);
  });
  currentScreenIdx = idx;

  const track = document.getElementById('progress-track');
  const fill = document.getElementById('progress-fill');
  track.classList.toggle('hidden', idx === 0);
  fill.style.width = `${Math.round((idx / (SCREENS.length - 1)) * 100)}%`;

  if (idx === 1) {
    spawnRain(32);
    sfxChime();
  } else if (idx === 2) {
    initBalloons();
  } else if (idx === 3) {
    resetCandle();
  } else if (idx === 4) {
    resetWishCards();
  } else if (idx === 5) {
    renderMomentsDeck();
  } else if (idx === 6) {
    startLetterTyping();
  } else if (idx === 7) {
    document.getElementById('gift-box').classList.remove('opened');
  } else if (idx === 8) {
    sfxCelebration();
    spawnBurst(window.innerWidth / 2, window.innerHeight * 0.36, 72);
    finaleConfettiTimer = setInterval(() => spawnRain(12), 1700);
  }
}

/* ==========================================================================
   SCREEN 1: PASSCODE GATE (2112)
   ========================================================================== */
function updatePinDisplay() {
  document.querySelectorAll('#pin-display .pin-slot').forEach((slot, i) => {
    const ch = enteredPin[i] || '';
    slot.textContent = ch;
    slot.classList.toggle('filled', Boolean(ch));
  });
}

function handlePinInput(key) {
  if (currentScreenIdx !== 0) return;
  if (key === 'del') {
    if (enteredPin.length > 0) {
      enteredPin = enteredPin.slice(0, -1);
      sfxClick();
      updatePinDisplay();
    }
    return;
  }
  if (!/^\d$/.test(key) || enteredPin.length >= 4) return;
  enteredPin += key;
  sfxClick();
  updatePinDisplay();

  if (enteredPin.length === 4) {
    if (enteredPin === CARD_CONFIG.passcode) {
      document.getElementById('lock-hint').textContent = 'Unlocked! Happy Birthday! 🎉';
      setTimeout(() => goToScreen(1), 350);
    } else {
      sfxError();
      const disp = document.getElementById('pin-display');
      disp.classList.remove('shake');
      void disp.offsetWidth;
      disp.classList.add('shake');
      document.getElementById('lock-hint').textContent = 'Not quite — try again! 💭';
      setTimeout(() => {
        enteredPin = '';
        updatePinDisplay();
      }, 480);
    }
  }
}

document.querySelectorAll('.keypad .key[data-key]').forEach((btn) => {
  btn.addEventListener('click', () => handlePinInput(btn.dataset.key));
});

document.addEventListener('keydown', (e) => {
  if (currentScreenIdx !== 0) return;
  if (/^\d$/.test(e.key)) handlePinInput(e.key);
  if (e.key === 'Backspace') handlePinInput('del');
});

document.getElementById('btn-hint-toggle').addEventListener('click', () => {
  document.getElementById('lock-hint').textContent = CARD_CONFIG.passcodeHint;
});

/* ==========================================================================
   SCREEN 2: GREETING & PLAYFUL "MAYBE LATER"
   ========================================================================== */
const NO_TEASE = [
  "Too late, it's already unlocked! Tap Let's Go 😄",
  'Come on Kaviarasan, you gotta see this! 🎉',
  'I promise it takes 30 seconds — click Let\'s Go!',
  'Okay okay, the Maybe Later button is retiring 😂'
];

document.getElementById('btn-yes').addEventListener('click', () => {
  sfxClick();
  spawnBurst(window.innerWidth / 2, window.innerHeight * 0.55, 28);
  setTimeout(() => goToScreen(2), 250);
});

const btnNo = document.getElementById('btn-no');
function dodgeNo() {
  noClicks++;
  sfxError();
  document.getElementById('no-tease').textContent = NO_TEASE[Math.min(noClicks - 1, NO_TEASE.length - 1)];
  const dx = (Math.random() - 0.5) * 140;
  const dy = (Math.random() - 0.5) * 52;
  const scale = Math.max(0.7, 1 - noClicks * 0.08);
  btnNo.style.transform = `translate(${dx}px, ${dy}px) scale(${scale})`;
  if (noClicks >= 4) btnNo.style.opacity = '0.45';
}
btnNo.addEventListener('click', dodgeNo);
btnNo.addEventListener('pointerenter', () => {
  if (noClicks >= 1 && noClicks < 5) dodgeNo();
});

/* ==========================================================================
   SCREEN 3: POP 4 BALLOONS
   ========================================================================== */
const BALLOON_COLORS = [
  { fill: '#e66e51', light: '#ffad96', dark: '#bd4a30' },
  { fill: '#f2b157', light: '#ffe0a3', dark: '#c98a30' },
  { fill: '#5ea39b', light: '#9dd5ce', dark: '#3d7c75' },
  { fill: '#3f537a', light: '#7a8fb8', dark: '#243250' }
];

function createBalloonSVG(c) {
  return `
    <svg class="balloon-svg" viewBox="0 0 110 155" fill="none" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <radialGradient id="b-${c.fill.slice(1)}" cx="35%" cy="28%" r="70%">
          <stop offset="0%" stop-color="${c.light}" />
          <stop offset="56%" stop-color="${c.fill}" />
          <stop offset="100%" stop-color="${c.dark}" />
        </radialGradient>
      </defs>
      <path d="M55 104 C50 120, 62 132, 54 150" stroke="rgba(30,41,66,0.38)" stroke-width="2" stroke-linecap="round" />
      <path d="M55 12 C28 12, 14 34, 14 58 C14 82, 36 96, 51 102 L59 102 C74 96, 96 82, 96 58 C96 34, 82 12, 55 12 Z" fill="url(#b-${c.fill.slice(1)})" />
      <ellipse cx="36" cy="40" rx="8" ry="15" transform="rotate(24 36 40)" fill="rgba(255,255,255,0.44)" />
      <path d="M49 101 L61 101 L58 107 L52 107 Z" fill="${c.dark}" />
    </svg>
  `;
}

function initBalloons() {
  const grid = document.getElementById('balloon-grid');
  const nextBtn = document.getElementById('btn-balloons-next');
  grid.innerHTML = '';
  nextBtn.classList.add('hidden');
  poppedCount = 0;

  CARD_CONFIG.balloonWords.forEach((word, i) => {
    const slot = document.createElement('div');
    slot.className = 'balloon-slot';

    const wordEl = document.createElement('span');
    wordEl.className = 'balloon-word';
    wordEl.textContent = word;

    const btn = document.createElement('button');
    btn.className = 'balloon-btn';
    btn.setAttribute('aria-label', `Pop balloon ${i + 1}`);
    btn.innerHTML = createBalloonSVG(BALLOON_COLORS[i % BALLOON_COLORS.length]);

    btn.addEventListener('click', () => {
      if (btn.classList.contains('popping')) return;
      const rect = btn.getBoundingClientRect();
      btn.classList.add('popping');
      sfxPop();
      spawnBurst(rect.left + rect.width / 2, rect.top + rect.height / 2.5, 24);
      setTimeout(() => wordEl.classList.add('revealed'), 110);
      poppedCount++;
      if (poppedCount === 4) {
        setTimeout(() => {
          sfxChime();
          spawnRain(20);
          nextBtn.classList.remove('hidden');
        }, 420);
      }
    });

    slot.appendChild(wordEl);
    slot.appendChild(btn);
    grid.appendChild(slot);
  });
}

document.getElementById('btn-balloons-next').addEventListener('click', () => {
  sfxClick();
  goToScreen(3);
});

/* ==========================================================================
   SCREEN 4: BLOW THE CANDLE
   ========================================================================== */
function resetCandle() {
  candleBlown = false;
  document.getElementById('flame-wrap').classList.remove('extinguished');
  document.getElementById('smoke-group').classList.remove('active');
  document.getElementById('blow-controls').classList.remove('hidden');
  document.getElementById('wish-reveal').classList.add('hidden');
  document.getElementById('btn-mic').classList.remove('listening');
  document.getElementById('mic-label').textContent = 'Blow into the mic';
  document.getElementById('mic-meter-wrap').classList.add('hidden');
  document.getElementById('mic-meter').style.width = '0%';
}

function extinguishCandle() {
  if (candleBlown) return;
  candleBlown = true;
  stopMic();
  sfxBlow();
  document.getElementById('flame-wrap').classList.add('extinguished');
  document.getElementById('smoke-group').classList.add('active');
  document.getElementById('blow-controls').classList.add('hidden');
  const rect = document.getElementById('cake-stage').getBoundingClientRect();
  spawnBurst(rect.left + rect.width / 2, rect.top + 38, 52);
  setTimeout(() => {
    sfxChime();
    document.getElementById('wish-reveal').classList.remove('hidden');
  }, 450);
}

function stopMic() {
  if (micRaf) { cancelAnimationFrame(micRaf); micRaf = null; }
  if (micStream) { micStream.getTracks().forEach((t) => t.stop()); micStream = null; }
}

async function startMicListening() {
  if (candleBlown) return;
  const btn = document.getElementById('btn-mic');
  const label = document.getElementById('mic-label');
  const meterWrap = document.getElementById('mic-meter-wrap');
  const meter = document.getElementById('mic-meter');

  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    label.textContent = 'Mic unavailable — tap cake!';
    return;
  }
  try {
    micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const ctx = getAudio() || new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') await ctx.resume();
    const source = ctx.createMediaStreamSource(micStream);
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 256;
    source.connect(analyser);
    const data = new Uint8Array(analyser.frequencyBinCount);
    btn.classList.add('listening');
    label.textContent = 'Listening... blow softly! 💨';
    meterWrap.classList.remove('hidden');

    let loudFrames = 0;
    const poll = () => {
      if (candleBlown || !micStream) return;
      analyser.getByteFrequencyData(data);
      let sum = 0;
      for (let i = 0; i < data.length; i++) sum += data[i];
      const avg = sum / data.length;
      meter.style.width = `${Math.min(100, Math.round((avg / 75) * 100))}%`;
      if (avg > 38) {
        if (++loudFrames >= 5) { extinguishCandle(); return; }
      } else {
        loudFrames = Math.max(0, loudFrames - 1);
      }
      micRaf = requestAnimationFrame(poll);
    };
    poll();
  } catch (_) {
    label.textContent = 'No mic access — tap cake!';
  }
}

document.getElementById('btn-mic').addEventListener('click', startMicListening);
document.getElementById('btn-tap-blow').addEventListener('click', extinguishCandle);
document.getElementById('cake-stage').addEventListener('click', extinguishCandle);
document.getElementById('cake-stage').addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') extinguishCandle();
});
document.getElementById('btn-candle-next').addEventListener('click', () => {
  sfxClick();
  goToScreen(4);
});

/* ==========================================================================
   SCREEN 5: 3 WISHES FLIP CARDS
   ========================================================================== */
function resetWishCards() {
  flippedWishes = 0;
  document.getElementById('btn-wishes-next').classList.add('hidden');
  document.querySelectorAll('#wish-cards-grid .flip-card').forEach((card) => {
    card.classList.remove('flipped');
  });
}

document.querySelectorAll('#wish-cards-grid .flip-card').forEach((card) => {
  card.addEventListener('click', () => {
    const wasFlipped = card.classList.contains('flipped');
    card.classList.toggle('flipped');
    sfxClick();
    if (!wasFlipped) {
      const rect = card.getBoundingClientRect();
      spawnBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, 16);
      flippedWishes = document.querySelectorAll('#wish-cards-grid .flip-card.flipped').length;
      if (flippedWishes >= 1) {
        document.getElementById('btn-wishes-next').classList.remove('hidden');
      }
    }
  });
});

document.getElementById('btn-wishes-next').addEventListener('click', () => {
  sfxClick();
  goToScreen(5);
});

/* ==========================================================================
   SCREEN 6: GOOD VIBES SWIPE DECK
   ========================================================================== */
function renderMomentsDeck() {
  const deck = document.getElementById('card-deck');
  const dots = document.getElementById('deck-dots');
  if (!deck || !dots) return;

  const items = CARD_CONFIG.moments;
  if (deckIndex >= items.length) deckIndex = 0;

  deck.innerHTML = '';
  dots.innerHTML = '';

  items.forEach((_, i) => {
    const dot = document.createElement('span');
    dot.className = 'deck-dot' + (i === deckIndex ? ' active' : '');
    dot.addEventListener('click', () => {
      deckIndex = i;
      sfxClick();
      updateDeckPositions();
    });
    dots.appendChild(dot);
  });

  items.forEach((m, i) => {
    const card = document.createElement('div');
    card.className = 'moment-card';
    card.dataset.index = String(i);
    card.innerHTML = `
      <div class="moment-photo"><img src="${m.photo}" alt="${m.caption}" /></div>
      <p class="moment-caption">${m.caption}</p>
    `;
    attachCardSwipe(card, i);
    deck.appendChild(card);
  });

  updateDeckPositions();
}

function updateDeckPositions() {
  const cards = Array.from(document.querySelectorAll('#card-deck .moment-card'));
  const total = cards.length;
  cards.forEach((card) => {
    const i = Number(card.dataset.index);
    const rel = (i - deckIndex + total) % total;
    if (rel === 0) {
      card.style.zIndex = String(total + 2);
      card.style.transform = 'translateX(0) translateY(0) scale(1) rotate(-1deg)';
      card.style.opacity = '1';
      card.style.pointerEvents = 'auto';
    } else if (rel === 1) {
      card.style.zIndex = String(total + 1);
      card.style.transform = 'translateX(9px) translateY(8px) scale(0.95) rotate(3deg)';
      card.style.opacity = '0.94';
      card.style.pointerEvents = 'none';
    } else if (rel === 2) {
      card.style.zIndex = String(total);
      card.style.transform = 'translateX(-8px) translateY(14px) scale(0.9) rotate(-4deg)';
      card.style.opacity = '0.82';
      card.style.pointerEvents = 'none';
    } else {
      card.style.zIndex = '1';
      card.style.transform = 'translateY(18px) scale(0.86) rotate(2deg)';
      card.style.opacity = '0';
      card.style.pointerEvents = 'none';
    }
  });

  document.querySelectorAll('#deck-dots .deck-dot').forEach((d, i) => {
    d.classList.toggle('active', i === deckIndex);
  });
}

function attachCardSwipe(card, idx) {
  let startX = 0;
  let deltaX = 0;
  let dragging = false;

  card.addEventListener('pointerdown', (e) => {
    if (idx !== deckIndex) return;
    dragging = true;
    startX = e.clientX;
    deltaX = 0;
    card.classList.add('dragging');
    card.setPointerCapture(e.pointerId);
  });
  card.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    deltaX = e.clientX - startX;
    card.style.transform = `translateX(${deltaX}px) rotate(${deltaX * 0.06}deg)`;
  });
  const endDrag = (e) => {
    if (!dragging) return;
    dragging = false;
    card.classList.remove('dragging');
    try { card.releasePointerCapture(e.pointerId); } catch (_) {}
    if (Math.abs(deltaX) > 68) {
      const dir = deltaX > 0 ? 1 : -1;
      card.style.transform = `translateX(${dir * 320}px) rotate(${dir * 18}deg)`;
      card.style.opacity = '0';
      sfxClick();
      setTimeout(() => {
        deckIndex =
          dir < 0
            ? (deckIndex + 1) % CARD_CONFIG.moments.length
            : (deckIndex - 1 + CARD_CONFIG.moments.length) % CARD_CONFIG.moments.length;
        updateDeckPositions();
      }, 170);
    } else {
      updateDeckPositions();
    }
  };
  card.addEventListener('pointerup', endDrag);
  card.addEventListener('pointercancel', endDrag);
}

document.getElementById('btn-prev-card').addEventListener('click', () => {
  deckIndex = (deckIndex - 1 + CARD_CONFIG.moments.length) % CARD_CONFIG.moments.length;
  sfxClick();
  updateDeckPositions();
});
document.getElementById('btn-next-card').addEventListener('click', () => {
  deckIndex = (deckIndex + 1) % CARD_CONFIG.moments.length;
  sfxClick();
  updateDeckPositions();
});
document.getElementById('btn-moments-next').addEventListener('click', () => {
  sfxClick();
  goToScreen(6);
});

/* ==========================================================================
   SCREEN 7: TYPEWRITER NOTE
   ========================================================================== */
function startLetterTyping() {
  clearInterval(typeTimer);
  const target = document.getElementById('letter-text');
  const cursor = document.getElementById('letter-cursor');
  const nextBtn = document.getElementById('btn-letter-next');
  const skipHint = document.getElementById('letter-skip-hint');

  target.textContent = '';
  cursor.classList.remove('hidden');
  nextBtn.classList.add('hidden');
  skipHint.classList.remove('hidden');
  letterTypingDone = false;

  const chars = Array.from(CARD_CONFIG.letter);
  let i = 0;
  typeTimer = setInterval(() => {
    if (i >= chars.length) {
      finishLetterTyping();
      return;
    }
    target.textContent += chars[i++];
  }, 30);
}

function finishLetterTyping() {
  clearInterval(typeTimer);
  letterTypingDone = true;
  document.getElementById('letter-text').textContent = CARD_CONFIG.letter;
  document.getElementById('letter-cursor').classList.add('hidden');
  document.getElementById('letter-skip-hint').classList.add('hidden');
  document.getElementById('btn-letter-next').classList.remove('hidden');
}

document.getElementById('letter-card').addEventListener('click', () => {
  if (!letterTypingDone) finishLetterTyping();
});
document.getElementById('btn-letter-next').addEventListener('click', () => {
  sfxClick();
  goToScreen(7);
});

/* ==========================================================================
   SCREEN 8: GIFT BOX -> SCREEN 9: FINALE
   ========================================================================== */
document.getElementById('gift-box').addEventListener('click', (e) => {
  const gift = e.currentTarget;
  if (gift.classList.contains('opened')) return;
  gift.classList.add('opened');
  const rect = gift.getBoundingClientRect();
  sfxChime();
  spawnBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, 60);
  setTimeout(() => goToScreen(8), 720);
});

document.getElementById('btn-replay').addEventListener('click', () => {
  sfxClick();
  enteredPin = '';
  noClicks = 0;
  btnNo.style.transform = '';
  btnNo.style.opacity = '1';
  document.getElementById('no-tease').textContent = '';
  document.getElementById('lock-hint').textContent = 'Enter the 4-digit passcode to unlock';
  updatePinDisplay();
  goToScreen(0);
});

/* ==========================================================================
   SOUND TOGGLE
   ========================================================================== */
document.getElementById('btn-sound').addEventListener('click', () => {
  soundEnabled = !soundEnabled;
  document.getElementById('icon-sound-on').classList.toggle('hidden', !soundEnabled);
  document.getElementById('icon-sound-off').classList.toggle('hidden', soundEnabled);
  if (soundEnabled) sfxClick();
});

/* ==========================================================================
   BOOT
   ========================================================================== */
initAmbientSparks();
updatePinDisplay();
renderMomentsDeck();
