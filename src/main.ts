import './style.css';

const EMOTIONS = [
  'Radość','Spokój','Ciekawość',
  'Smutek','Strach','Złość',
  'Zaskoczenie','Nostalgia','Odraza',
] as const;

type Emotion = typeof EMOTIONS[number];

const TRACK_COUNT = 10;

interface TrackResult {
  selected: Set<Emotion>;
}

const state = {
  screen: 'welcome' as 'welcome' | 'player' | 'stats',
  currentTrack: 0,
  results: Array.from({ length: TRACK_COUNT }, (): TrackResult => ({ selected: new Set<Emotion>() })),
  audio: null as HTMLAudioElement | null,
  playing: false,
};

const COLORS: Record<Emotion, string> = {
  'Radość':      '#facc15',
  'Spokój':      '#34d399',
  'Ciekawość':   '#60a5fa',
  'Smutek':      '#818cf8',
  'Strach':      '#f87171',
  'Złość':       '#fb923c',
  'Zaskoczenie': '#e879f9',
  'Nostalgia':   '#c084fc',
  'Odraza':      '#a3a3a3',
};

const app = document.getElementById('app')!;

function render() {
  switch (state.screen) {
    case 'welcome': renderWelcome(); break;
    case 'player':  renderPlayer();  break;
    case 'stats':   renderStats();   break;
  }
}

/* ════════════ WELCOME ════════════ */
function renderWelcome() {
  app.innerHTML = `
    <div class="screen active">
      <h1 class="welcome-title">Mood Audio</h1>
      <p class="welcome-sub">Słuchaj utworów i zaznacz emocje, które odczuwasz</p>
      <button class="btn btn-primary" id="start-btn">Rozpocznij</button>
    </div>`;
  document.getElementById('start-btn')!.onclick = () => {
    state.currentTrack = 0;
    state.results = Array.from({ length: TRACK_COUNT }, () => ({ selected: new Set<Emotion>() }));
    state.screen = 'player';
    render();
  };
}

/* ════════════ PLAYER ════════════ */
function renderPlayer() {
  const idx = state.currentTrack;
  const result = state.results[idx];

  app.innerHTML = `
    <div class="screen active">
      <div class="player-header">
        <h2>Utwór ${idx + 1} / ${TRACK_COUNT}</h2>
      </div>

      <div class="track-info">
        <h2>Utwór ${idx + 1}</h2>
        <span>${result.selected.size} emocji zaznaczono</span>
      </div>

      <div class="player-controls">
        <div class="progress-bar" id="progress-bar">
          <div class="progress-fill" id="progress-fill"></div>
        </div>
        <div class="time-info">
          <span id="time-current">0:00</span> / <span id="time-duration">0:00</span>
        </div>
        <button class="play-btn" id="play-btn">▶</button>
      </div>

      <p class="emotions-label">Wybierz emocje:</p>
      <div class="emotions-grid">
        ${EMOTIONS.map(e => `
          <button class="emotion-chip ${result.selected.has(e) ? 'selected' : ''}" data-emotion="${e}">
            ${e}
          </button>`).join('')}
      </div>

      <button class="btn btn-primary next-btn" id="next-btn">
        ${idx < TRACK_COUNT - 1 ? 'Następny utwór' : 'Pokaż statystyki'}
      </button>
    </div>`;

  setupAudio(idx);
  setupEmotionChips(result);
  setupNextButton();
}

function setupAudio(idx: number) {
  if (state.audio) {
    state.audio.pause();
    state.audio.removeAttribute('src');
  }

  const audio = new Audio(`/music/audio_${idx + 1}.mp3`);
  state.audio = audio;
  state.playing = false;

  const playBtn = document.getElementById('play-btn')!;
  const progressFill = document.getElementById('progress-fill')!;
  const progressBar = document.getElementById('progress-bar')!;
  const timeCurrent = document.getElementById('time-current')!;
  const timeDuration = document.getElementById('time-duration')!;

  const fmt = (s: number) => {
    const m = Math.floor(s / 60);
    const sec = Math.floor(s % 60);
    return `${m}:${sec.toString().padStart(2, '0')}`;
  };

  audio.addEventListener('loadedmetadata', () => {
    timeDuration.textContent = fmt(audio.duration);
  });

  audio.addEventListener('timeupdate', () => {
    progressFill.style.width = `${(audio.currentTime / audio.duration) * 100 || 0}%`;
    timeCurrent.textContent = fmt(audio.currentTime);
  });

  audio.addEventListener('ended', () => {
    state.playing = false;
    playBtn.textContent = '▶';
  });

  playBtn.onclick = () => {
    if (state.playing) {
      audio.pause();
      playBtn.textContent = '▶';
    } else {
      audio.play();
      playBtn.textContent = '⏸';
    }
    state.playing = !state.playing;
  };

  progressBar.onclick = (e: MouseEvent) => {
    const rect = progressBar.getBoundingClientRect();
    const pct = (e.clientX - rect.left) / rect.width;
    audio.currentTime = pct * audio.duration;
  };
}

function setupEmotionChips(result: TrackResult) {
  document.querySelectorAll('.emotion-chip').forEach(chip => {
    chip.addEventListener('click', () => {
      const emotion = chip.getAttribute('data-emotion') as Emotion;
      if (result.selected.has(emotion)) {
        result.selected.delete(emotion);
        chip.classList.remove('selected');
      } else {
        result.selected.add(emotion);
        chip.classList.add('selected');
      }
      const span = document.querySelector('.track-info span');
      if (span) span.textContent = `${result.selected.size} emocji zaznaczono`;
    });
  });
}

function setupNextButton() {
  const btn = document.getElementById('next-btn')!;
  btn.addEventListener('click', () => {
    if (state.audio) { state.audio.pause(); }
    if (state.currentTrack < TRACK_COUNT - 1) {
      state.currentTrack++;
      state.screen = 'player';
    } else {
      state.screen = 'stats';
    }
    render();
  });
}

/* ════════════ STATS ════════════ */
function renderStats() {
  const counts: Record<Emotion, number> = {} as Record<Emotion, number>;
  EMOTIONS.forEach(e => counts[e] = 0);
  state.results.forEach(r => r.selected.forEach(e => counts[e]++));

  const maxCount = Math.max(...Object.values(counts), 1);
  const totalTracks = TRACK_COUNT;

  app.innerHTML = `
    <div class="screen active">
      <div class="stats-container">
        <h1 class="stats-title">Statystyki</h1>

        <div class="spider-wrapper">
          <canvas id="spider-canvas" width="700" height="700"></canvas>
        </div>

        <div class="bar-list">
          ${EMOTIONS.map(e => {
            const pct = Math.round((counts[e] / totalTracks) * 100);
            return `
            <div class="bar-item">
              <div class="bar-label">
                <span>${e}</span>
                <span>${counts[e]} / ${totalTracks} (${pct}%)</span>
              </div>
              <div class="bar-track">
                <div class="bar-fill" style="width:0%;background:${COLORS[e]}" data-target="${pct}"></div>
              </div>
            </div>`;
          }).join('')}
        </div>

        <div class="stat-buttons">
          <button class="btn btn-outline" id="restart-btn">Wróć</button>
        </div>
      </div>
    </div>`;

  drawSpider(counts);
  animateBars();

  document.getElementById('restart-btn')!.onclick = () => {
    if (state.audio) { state.audio.pause(); }
    state.screen = 'welcome';
    render();
  };
}

/* ════════════ SPIDER CHART ════════════ */
function drawSpider(counts: Record<Emotion, number>) {
  const canvas = document.getElementById('spider-canvas') as HTMLCanvasElement;
  const ctx = canvas.getContext('2d')!;
  const W = canvas.width;
  const H = canvas.height;
  const cx = W / 2;
  const cy = H / 2;
  const R = Math.min(W, H) / 2 - 60;
  const n = EMOTIONS.length;
  const maxVal = Math.max(...Object.values(counts), 1);

  ctx.clearRect(0, 0, W, H);

  // grid rings
  for (let ring = 1; ring <= 5; ring++) {
    const r = (R / 5) * ring;
    ctx.beginPath();
    for (let i = 0; i <= n; i++) {
      const angle = (Math.PI * 2 / n) * i - Math.PI / 2;
      const x = cx + r * Math.cos(angle);
      const y = cy + r * Math.sin(angle);
      i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.strokeStyle = 'rgba(148,163,184,0.12)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  // axes
  for (let i = 0; i < n; i++) {
    const angle = (Math.PI * 2 / n) * i - Math.PI / 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + R * Math.cos(angle), cy + R * Math.sin(angle));
    ctx.strokeStyle = 'rgba(148,163,184,0.15)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  // data polygon
  ctx.beginPath();
  EMOTIONS.forEach((e, i) => {
    const angle = (Math.PI * 2 / n) * i - Math.PI / 2;
    const r = (counts[e] / maxVal) * R;
    const x = cx + r * Math.cos(angle);
    const y = cy + r * Math.sin(angle);
    i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
  });
  ctx.closePath();
  ctx.fillStyle = 'rgba(124,58,237,0.25)';
  ctx.fill();
  ctx.strokeStyle = '#7c3aed';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // dots + labels
  EMOTIONS.forEach((e, i) => {
    const angle = (Math.PI * 2 / n) * i - Math.PI / 2;
    const r = (counts[e] / maxVal) * R;
    const x = cx + r * Math.cos(angle);
    const y = cy + r * Math.sin(angle);

    ctx.beginPath();
    ctx.arc(x, y, 5, 0, Math.PI * 2);
    ctx.fillStyle = COLORS[e];
    ctx.fill();

    // label
    const lx = cx + (R + 36) * Math.cos(angle);
    const ly = cy + (R + 36) * Math.sin(angle);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '600 22px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(e, lx, ly);
  });
}

function animateBars() {
  requestAnimationFrame(() => {
    document.querySelectorAll<HTMLElement>('.bar-fill').forEach(el => {
      const target = el.dataset.target || '0';
      setTimeout(() => { el.style.width = target + '%'; }, 100);
    });
  });
}

/* ════════════ INIT ════════════ */
render();
