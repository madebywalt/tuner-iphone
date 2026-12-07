(() => {
'use strict';
const $ = (s) => document.querySelector(s);
const body = document.body;
const store = {
  // storage key kept from the app's first name so saved settings survive
  get(k, d) { try { const v = localStorage.getItem('insonified-tuner.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('insonified-tuner.' + k, JSON.stringify(v)); } catch (e) {} },
};
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
// inside the iPhone app (Capacitor): native haptics, app-specific settings path
const NATIVE = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
function tick(style) { try { if (NATIVE) window.Capacitor.Plugins.Haptics.impact({ style: style || 'MEDIUM' }); } catch (e) {} }

/* ---------------- notes & tunings ---------------- */
const SHARP = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
const FLAT = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];
const TUNINGS = [
  { id: 'standard', name: 'Standard', group: 'Guitar', notes: [40, 45, 50, 55, 59, 64] },
  { id: 'eb', name: 'E♭ Standard', sub: 'Half step down', group: 'Guitar', notes: [39, 44, 49, 54, 58, 63], flat: true },
  { id: 'dstd', name: 'D Standard', sub: 'Whole step down', group: 'Guitar', notes: [38, 43, 48, 53, 57, 62] },
  { id: 'up1', name: 'Half step up', sub: '+1', group: 'Guitar', notes: [41, 46, 51, 56, 60, 65] },
  { id: 'up2', name: 'Whole step up', sub: '+2', group: 'Guitar', notes: [42, 47, 52, 57, 61, 66] },
  { id: 'fourths', name: 'All Fourths', group: 'Guitar', notes: [40, 45, 50, 55, 60, 65] },
  { id: 'nst', name: 'New Standard', sub: 'NST', group: 'Guitar', notes: [36, 43, 50, 57, 64, 67] },
  { id: 'dropd', name: 'Drop D', group: 'Drop', notes: [38, 45, 50, 55, 59, 64] },
  { id: 'ddropd', name: 'Double Drop D', group: 'Drop', notes: [38, 45, 50, 55, 59, 62] },
  { id: 'dropcs', name: 'Drop C♯', group: 'Drop', notes: [37, 44, 49, 54, 58, 63] },
  { id: 'dropc', name: 'Drop C', group: 'Drop', notes: [36, 43, 48, 53, 57, 62] },
  { id: 'dropb', name: 'Drop B', group: 'Drop', notes: [35, 42, 47, 52, 56, 61] },
  { id: 'dropa', name: 'Drop A', group: 'Drop', notes: [33, 40, 45, 50, 54, 59] },
  { id: 'opene', name: 'Open E', group: 'Open', notes: [40, 47, 52, 56, 59, 64] },
  { id: 'opend', name: 'Open D', group: 'Open', notes: [38, 45, 50, 54, 57, 62] },
  { id: 'openg', name: 'Open G', group: 'Open', notes: [38, 43, 50, 55, 59, 62] },
  { id: 'openc', name: 'Open C', group: 'Open', notes: [36, 43, 48, 55, 60, 64] },
  { id: 'openf', name: 'Open F', group: 'Open', notes: [36, 41, 48, 53, 57, 65] },
  { id: 'opena', name: 'Open A', group: 'Open', notes: [40, 45, 49, 52, 57, 64] },
  { id: 'opena2', name: 'Open A 2', group: 'Open', notes: [40, 45, 52, 57, 61, 64] },
  { id: 'openam', name: 'Open A Minor', group: 'Open', notes: [40, 45, 52, 57, 60, 64] },
  { id: 'openem', name: 'Open E Minor', group: 'Open', notes: [40, 47, 52, 55, 59, 64] },
  { id: 'dadgad', name: 'DADGAD', sub: 'D modal', group: 'Modal', notes: [38, 45, 50, 55, 57, 62] },
  { id: 'gmodal', name: 'G Modal', group: 'Modal', notes: [38, 43, 50, 55, 60, 62] },
  { id: 'ddaddy', name: 'Double Daddy', group: 'Modal', notes: [38, 45, 50, 50, 57, 62] },
  { id: 'seven', name: '7-String Standard', group: '7-String', notes: [35, 40, 45, 50, 55, 59, 64] },
  { id: 'sevendropa', name: '7-String Drop A', group: '7-String', notes: [33, 40, 45, 50, 55, 59, 64] },
  { id: 'bass', name: 'Bass Standard', group: 'Bass', notes: [28, 33, 38, 43], bass: true },
  { id: 'bassdropd', name: 'Bass Drop D', group: 'Bass', notes: [26, 33, 38, 43], bass: true },
  { id: 'bass5', name: '5-String Bass', group: 'Bass', notes: [23, 28, 33, 38, 43], bass: true },
  { id: 'uke', name: 'Ukulele', group: 'Other', notes: [67, 60, 64, 69] },
  { id: 'chromatic', name: 'Chromatic', group: 'Other', notes: [] },
];
let tuning = TUNINGS.find((t) => t.id === store.get('tuning', 'standard')) || TUNINGS[0];
let A4 = store.get('a4', 440);
const nameOf = (m, flat) => (flat ? FLAT : SHARP)[((m % 12) + 12) % 12];
const octOf = (m) => Math.floor(m / 12) - 1;
const midiOf = (f) => 69 + 12 * Math.log2(f / A4);
const freqOf = (m) => A4 * Math.pow(2, (m - 69) / 12);
// the brand fonts have no ♭/♯, so accidentals are drawn
const GLYPH = {
  '♯': '<svg class="g" viewBox="0 0 10 16" aria-hidden="true"><path d="M3.6 2v13.4M6.6.8v13.4" stroke-width="1.5"/><path d="M1 6.6l8-1.8M1 11.2l8-1.8" stroke-width="2.3"/></svg>',
  '♭': '<svg class="g" viewBox="0 0 10 16" aria-hidden="true"><path d="M2.4 .4V15c3.4-1.6 6.4-3.6 6-6.2-.4-2.4-3.6-2.2-6-.2" stroke-width="1.9"/></svg>',
};
const glyphs = (str) => str.replace(/[♯♭]/g, (c) => GLYPH[c]);
function noteHTML(m, flat, withOct) {
  const n = nameOf(m, flat);
  const base = n[0], acc = n.slice(1);
  return base + (acc ? '<span class="acc">' + GLYPH[acc] + '</span>' : '') + (withOct ? '<sup>' + octOf(m) + '</sup>' : '');
}

/* ---------------- audio context ---------------- */
let ctx = null, master = null;
function audio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    ctx = new AC({ latencyHint: 'interactive' });
    master = ctx.createGain(); master.gain.value = 0.9; master.connect(ctx.destination);
    // iOS 'interrupted' (calls, Siri): try to come back when it ends
    ctx.onstatechange = () => { if (ctx.state === 'interrupted' && (listening || playing)) ctx.resume().catch(() => {}); };
  }
  if (ctx.state !== 'running') ctx.resume().catch(() => {});
  return ctx;
}
function session(type) { try { if (navigator.audioSession) navigator.audioSession.type = type; } catch (e) {} }

/* keep the screen awake while working */
let wake = null;
async function wakeUpdate() {
  const want = listening || playing;
  try {
    if (want && !wake && 'wakeLock' in navigator && document.visibilityState === 'visible') {
      wake = await navigator.wakeLock.request('screen');
      wake.addEventListener('release', () => { wake = null; });
    } else if (!want && wake) { await wake.release(); wake = null; }
  } catch (e) { wake = null; }
}

/* ---------------- the seam ---------------- */
const light = $('#light');
let seam = 0, seamTarget = 0, W = innerWidth;
const seamRange = () => Math.min(W * 0.44, 420);   // ±50¢ maps to ± this many px
function drawScale() {
  const svg = $('#scale'); if (!svg) return;
  const R = seamRange(), cx = W / 2; let out = '';
  for (let c = -50; c <= 50; c += 5) {
    const x = (cx + (c / 50) * R).toFixed(1), major = c % 25 === 0, mid = c % 10 === 0;
    if (c === 0) continue;                      // the red mark is the zero
    out += '<line x1="' + x + '" x2="' + x + '" y1="' + (major ? 14 : mid ? 18 : 21) + '" y2="30"' + (major ? ' class="mj"' : '') + '/>';
    if (major) out += '<text x="' + x + '" y="9">' + Math.abs(c) + '</text>';
  }
  out += '<text x="' + cx + '" y="9">0</text>';
  svg.innerHTML = out;
}
// cents grid behind the disc: columns 5¢ apart, aligned to the dial; fades out at the top and bottom
// the band (a normal layer, so the red stays red) fills the cells from 0 to the seam
let band = null, bedge = null, rfill = null, gridTop = 0, gridBot = 0;
function drawGrid() {
  const svg = $('#grid'), bl = $('#bandl'); if (!svg || !bl) return;
  const R = seamRange(), cx = W / 2, s = R / 10;
  const sc = $('#scale').getBoundingClientRect(), disc = $('#disc').getBoundingClientRect();
  const ctl = document.querySelector('.controls').getBoundingClientRect(), st = $('#strobe').getBoundingClientRect();
  gridTop = sc.bottom + 6; gridBot = Math.max(disc.bottom + s, ctl.top - 10);
  const H = gridBot - gridTop, f = Math.min(56, H * 0.12) / H;
  const fade = (id) => '<linearGradient id="' + id + '" x1="0" y1="' + gridTop.toFixed(1) + '" x2="0" y2="' + gridBot.toFixed(1) + '" gradientUnits="userSpaceOnUse">' +
    '<stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="' + f.toFixed(3) + '" stop-color="#fff"/><stop offset="' + (1 - f * 1.6).toFixed(3) + '" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>';
  const r = disc.width / 2 + 3, dcx = disc.left + disc.width / 2, dcy = disc.top + disc.height / 2;
  let out = '<defs>' + fade('gf') + '<mask id="gm" maskUnits="userSpaceOnUse" x="0" y="0" width="' + W + '" height="' + innerHeight + '"><rect x="0" y="' + gridTop.toFixed(1) + '" width="' + W + '" height="' + H.toFixed(1) + '" fill="url(#gf)"/>' +
    '<circle cx="' + dcx.toFixed(1) + '" cy="' + dcy.toFixed(1) + '" r="' + r.toFixed(1) + '" fill="#000"/>' + '</mask></defs><g mask="url(#gm)">';
  for (let c = -50; c <= 50; c += 5) {
    if (c === 0) continue;
    const x = (cx + (c / 50) * R).toFixed(1), cls = c % 25 === 0 ? 'gl mj' : c % 10 === 0 ? 'gl m' : 'gl';
    out += '<line class="' + cls + '" x1="' + x + '" x2="' + x + '" y1="' + gridTop.toFixed(1) + '" y2="' + gridBot.toFixed(1) + '"/>';
  }
  svg.innerHTML = out + '</g>';
  // band layer: full grid height (behind nothing, over the disc), red edge at the seam, red fill on the top ruler
  bl.innerHTML = '<defs>' + fade('bf') + '<mask id="bm" maskUnits="userSpaceOnUse" x="0" y="0" width="' + W + '" height="' + innerHeight + '"><rect x="0" y="' + gridTop.toFixed(1) + '" width="' + W + '" height="' + H.toFixed(1) + '" fill="url(#bf)"/></mask></defs>' +
    '<g mask="url(#bm)"><rect id="band" x="' + cx + '" y="' + gridTop.toFixed(1) + '" width="0" height="' + H.toFixed(1) + '"/>' +
    '<rect id="bedge" x="' + cx + '" y="' + gridTop.toFixed(1) + '" width="1" height="' + H.toFixed(1) + '"/></g>' ;
  $('#rfl').innerHTML = '<rect id="rfill" x="' + cx + '" y="' + st.top.toFixed(1) + '" width="0" height="' + Math.max(3, st.height).toFixed(1) + '"/>';
  band = $('#band'); bedge = $('#bedge'); rfill = $('#rfill');
}
function drawBand(x, on) {
  if (!band) return;
  const cx = W / 2, l = Math.min(cx, cx + x).toFixed(1), w = Math.abs(x).toFixed(1);
  band.setAttribute('x', l); band.setAttribute('width', w);
  rfill.setAttribute('x', l); rfill.setAttribute('width', w);
  bedge.setAttribute('x', (cx + x - (x < 0 ? 0 : 1)).toFixed(1));
  $('#bandl').classList.toggle('sharp', x > 0); $('#bandl').classList.toggle('on', on); $('#rfl').classList.toggle('on', on);
}
addEventListener('resize', () => { W = innerWidth; drawScale(); drawGrid(); });
function drawSeam(x) { light.style.transform = 'translate3d(' + x.toFixed(2) + 'px,0,0)'; }

/* ---------------- message ---------------- */
const msg = $('#msg');
let msgT;
function say(text, ms) { msg.textContent = text; msg.classList.add('on'); clearTimeout(msgT); if (ms) msgT = setTimeout(() => msg.classList.remove('on'), ms); }
msg.addEventListener('click', () => msg.classList.remove('on'));

/* ================= TUNER ================= */
let listening = false, everListened = false, stream = null, srcNode = null, analyser = null, buf = null;
let locked = -1;                  // index of a string the player picked, -1 = auto
let hist = [], lastHeard = 0, shownCents = 0, curTarget = null, heardMidi = null, heardFreq = 0;
let inTune = false, nearSince = 0, lastAnalyse = 0;
// ?demo plays a guitar being tuned, string by string, so the screen can be seen without an instrument
const DEMO = /[?&]demo\b/.test(location.search);
let demoT0 = 0, lastRms = 0;
// ?demo=-15 holds the D string at -15¢ so a screen can be read still
const DEMO_HOLD = (location.search.match(/[?&]demo=(-?\d+(?:\.\d+)?)/) || [])[1];
function demoSignal(now) {
  const notes = tuning.notes.length ? tuning.notes : [40, 45, 50, 55, 59, 64];
  if (DEMO_HOLD !== undefined) return { freq: freqOf(notes[Math.min(2, notes.length - 1)]) * Math.pow(2, +DEMO_HOLD / 1200), clarity: 1, rms: 0.05 };
  const starts = [-38, 27, -18, 44, -11, 22];
  const PH = 4600, t = Math.max(0, now - demoT0) % (PH * notes.length), i = Math.floor(t / PH), p = (t % PH) / 1000;
  if (p > 4.1) return null;                                  // a breath between strings
  const c = starts[i % starts.length] * Math.exp(-p / 0.75) + Math.sin(p * 9) * 0.35 * Math.exp(-p / 2);
  return { freq: freqOf(notes[i]) * Math.pow(2, c / 1200), clarity: 1, rms: 0.09 * Math.exp(-p / 2.2) };
}
const noteEl = $('#note'), tsub = $('#tsub');

let starting = 0;
async function startListening() {
  if (listening || starting) return;
  const token = starting = Date.now();
  stopMetronome();
  session('play-and-record');
  audio();
  if (DEMO) {
    starting = 0; listening = true; everListened = true; demoT0 = performance.now();
    hist = []; lastHeard = 0; curTarget = null;
    body.classList.remove('idle'); body.classList.add('listening');
    tsub.innerHTML = '<span class="hint">Demo · play a string</span>';
    return;
  }
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    starting = 0;
    say(location.protocol === 'https:' || location.hostname === 'localhost'
      ? 'This browser can’t use the microphone. Try Safari or Chrome.'
      : 'The tuner needs a secure (https) link to use the microphone.');
    return;
  }
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
  } catch (e) {
    starting = 0;
    const denied = e && (e.name === 'NotAllowedError' || e.name === 'SecurityError');
    say(denied ? (NATIVE ? 'Microphone is off for Tuner. Turn it on in Settings › Apps › Tuner › Microphone.' : 'Microphone is blocked. On iPhone: Settings › Apps › Safari › Microphone › Allow, then reload.') : 'Couldn’t open the microphone (' + (e && e.name || 'error') + ').');
    return;
  }
  if (starting !== token || mode !== 'tune' || document.visibilityState !== 'visible') {
    stream.getTracks().forEach((t) => t.stop()); stream = null;
    if (starting === token) starting = 0;
    return;
  }
  starting = 0;
  await ctx.resume().catch(() => {});
  stream.getAudioTracks().forEach((t) => { t.onended = () => stopListening(); });
  srcNode = ctx.createMediaStreamSource(stream);
  analyser = ctx.createAnalyser();
  setBufferSize();
  srcNode.connect(analyser);
  listening = true; everListened = true;
  hist = []; lastHeard = 0; curTarget = null;
  body.classList.remove('idle'); body.classList.add('listening');
  $('#dot').setAttribute('aria-label', 'Stop listening');
  tsub.innerHTML = '<span class="hint">Play a string</span>';
  wakeUpdate();
}
function setBufferSize() {
  if (!analyser) return;
  analyser.fftSize = 8192; // a longer window holds low strings steady in a noisy room
  buf = new Float32Array(analyser.fftSize);
}
function stopListening() {
  starting = 0;
  if (!listening) return;
  listening = false;
  try { stream.getTracks().forEach((t) => t.stop()); } catch (e) {}
  try { srcNode.disconnect(); } catch (e) {}
  stream = srcNode = analyser = null;
  body.classList.remove('listening', 'locked'); body.classList.add('idle');
  inTune = false;
  $('#dot').setAttribute('aria-label', 'Start listening');
  noteEl.innerHTML = '';
  tsub.innerHTML = '<span class="hint">Tap to listen</span>';
  seamTarget = 0;
  markString(-1);
  wakeUpdate();
}

function nearestString(m) {
  let best = -1, bd = Infinity;
  tuning.notes.forEach((n, i) => { const d = Math.abs(m - n); if (d < bd) { bd = d; best = i; } });
  return best;
}

function analyse(now) {
  if (!listening || (!analyser && !DEMO)) return;
  if (now - lastAnalyse < 30) return;
  lastAnalyse = now;
  let r;
  if (DEMO) r = demoSignal(now);
  else { analyser.getFloatTimeDomainData(buf); r = window.detectPitch(buf, ctx.sampleRate, tuning.bass ? 28 : 45, 1400); }
  lastRms = r ? r.rms : lastRms * 0.9;
  if (r && r.clarity > 0.9) {
    hist.push(r.freq); if (hist.length > 5) hist.shift();
    const sorted = hist.slice().sort((a, b) => a - b);
    const med = sorted[sorted.length >> 1];
    if (Math.abs(1200 * Math.log2(r.freq / med)) > 40 && hist.length > 2) return; // a glitch, not a note
    const f = hist.length >= 3 ? med : r.freq;
    heardFreq = f;
    const m = midiOf(f);
    heardMidi = Math.round(m);
    let target, sIdx = -1;
    if (locked >= 0 && tuning.notes.length) { sIdx = locked; target = tuning.notes[locked]; }
    else if (tuning.notes.length) { sIdx = nearestString(m); target = tuning.notes[sIdx]; }
    else target = Math.round(m);
    const cents = (m - target) * 100;
    if (target !== curTarget) {
      curTarget = target; shownCents = cents; nearSince = 0; inTune = false;
      noteEl.classList.remove('swap'); void noteEl.offsetWidth; noteEl.classList.add('swap');
    }
    else shownCents += (cents - shownCents) * 0.45;
    lastHeard = now;
    markString(sIdx);
    render(now);
  } else if (lastHeard && now - lastHeard > 3000) {   // keep the last reading while the string rings out
    lastHeard = 0; curTarget = null; inTune = false;
    body.classList.remove('locked');
    noteEl.innerHTML = '';
    noteEl.style.opacity = '';
    tsub.innerHTML = '<span class="hint">Play a string</span>';
    seamTarget = 0;
    markString(locked);
  }
}

// the moment it locks: the disc settles into the mark, a red bloom, a firm tap
function lockMoment() {
  tick('HEAVY');
  for (const el of [$('#bloom'), $('#disc')]) { el.classList.remove('go'); void el.offsetWidth; el.classList.add('go'); }
  spawnRing(1, true);   // the one full-screen ring; spawnRing skips it under reduced motion
}
function render(now) {
  const flat = !!tuning.flat;
  const c = shownCents;
  const a = Math.abs(c);
  // in tune: inside ±3¢ for a moment, stays until it drifts past ±5¢
  if (a < 3) { if (!nearSince) nearSince = now; if (!inTune && now - nearSince > 220) { inTune = true; lockMoment(); } }
  else { nearSince = 0; if (a > 5) inTune = false; }
  if (inTune !== body.classList.contains('locked')) $('#say').textContent = inTune ? 'In tune: ' + nameOf(curTarget, flat) + octOf(curTarget) : '';
  body.classList.toggle('locked', inTune);

  noteEl.innerHTML = noteHTML(curTarget, flat, true);
  noteEl.setAttribute('aria-label', nameOf(curTarget, flat) + octOf(curTarget));
  let line;
  if (a > 50) {
    line = '<span>' + (c > 0 ? 'Tune down' : 'Tune up') + '</span><span class="dim">&nbsp;·&nbsp;hearing ' + glyphs(nameOf(heardMidi, flat)) + octOf(heardMidi) + '</span>';
  } else if (inTune) {
    line = '<span>In tune</span><span class="dim">&nbsp;·&nbsp;' + heardFreq.toFixed(1) + ' Hz</span>';
  } else {
    const r = Math.round(c);
    line = '<span>' + (r > 0 ? '+' : r < 0 ? '−' : '±') + Math.abs(r) + '¢ ' + (r > 0 ? 'sharp' : r < 0 ? 'flat' : '') + '</span><span class="dim">&nbsp;·&nbsp;' + heardFreq.toFixed(1) + ' Hz</span>';
  }
  tsub.innerHTML = line;
  const clamped = Math.max(-50, Math.min(50, c));
  seamTarget = (inTune ? 0 : clamped / 50) * seamRange();
}

/* strings row */
const stringsEl = $('#strings');
function buildStrings() {
  stringsEl.innerHTML = '';
  if (!tuning.notes.length) {
    stringsEl.style.setProperty('--n', 1);
    stringsEl.innerHTML = '<div class="chrom mono">Any note · Chromatic</div>';
    return;
  }
  stringsEl.style.setProperty('--n', tuning.notes.length);
  tuning.notes.forEach((m, i) => {
    const b = document.createElement('button');
    b.className = 'str';
    b.innerHTML = '<span class="nt">' + noteHTML(m, tuning.flat, false) + '<sup>' + octOf(m) + '</sup></span><i class="lk"></i>';
    // wound low strings draw heavier: gauge by pitch
    const lo = Math.min.apply(null, tuning.notes), hi = Math.max.apply(null, tuning.notes);
    b.style.setProperty('--g', (1.2 + 2.6 * (hi === lo ? 0.5 : (hi - m) / (hi - lo))).toFixed(2) + 'px');
    b.setAttribute('aria-label', 'String ' + (tuning.notes.length - i) + ', ' + nameOf(m, tuning.flat) + octOf(m) + '. Tap to lock and hear it.');
    b.addEventListener('click', () => {
      if (locked === i) { locked = -1; }
      else { locked = i; pluck(m); }
      curTarget = null;
      updateLockMarks();
      markString(locked);
    });
    stringsEl.appendChild(b);
  });
  updateLockMarks();
}
function updateLockMarks() {
  [...stringsEl.children].forEach((el, i) => { el.classList.toggle('lock', i === locked); el.setAttribute('aria-pressed', i === locked ? 'true' : 'false'); });
}
let marked = -2;
function markString(i) {
  if (i === marked) return; marked = i;
  [...stringsEl.children].forEach((el, k) => el.classList.toggle('on', k === i));
}

/* reference tone: a plucked-string voice, tuned exactly */
let pluckWave = null;
function pluck(m) {
  if (!listening) session('playback');
  const c = audio();
  if (!pluckWave) {
    const N = 12, re = new Float32Array(N + 1), im = new Float32Array(N + 1);
    for (let h = 1; h <= N; h++) im[h] = Math.sin(h * Math.PI * 0.18) / (h * 0.9);
    pluckWave = c.createPeriodicWave(re, im);
  }
  const t = c.currentTime + 0.01, f = freqOf(m);
  const o = c.createOscillator(), lp = c.createBiquadFilter(), g = c.createGain();
  o.setPeriodicWave(pluckWave); o.frequency.value = f;
  lp.type = 'lowpass'; lp.Q.value = 0.7;
  lp.frequency.setValueAtTime(Math.min(f * 14, 9000), t);
  lp.frequency.exponentialRampToValueAtTime(Math.max(f * 1.5, 200), t + 2.2);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.5, t + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 2.6);
  o.connect(lp).connect(g).connect(master);
  o.start(t); o.stop(t + 2.7);
}

/* tuning sheet */
const sheet = $('#sheet'), opts = $('#opts');
function setTuning(t) {
  tuning = t; store.set('tuning', t.id);
  locked = -1; curTarget = null;
  $('#tuning-name').innerHTML = glyphs(t.name);
  $('#tuning-notes').innerHTML = t.notes.length ? glyphs(t.notes.map((m) => nameOf(m, t.flat)).join(' ')) : 'Any note';
  buildStrings(); marked = -2; markString(-1);
  setBufferSize();
}
function buildOpts() {
  opts.innerHTML = '';
  let g = '';
  TUNINGS.forEach((t) => {
    if (t.group !== g) { g = t.group; const h = document.createElement('div'); h.className = 'grp mono'; h.textContent = g; opts.appendChild(h); }
    const b = document.createElement('button');
    b.className = 'opt' + (t === tuning ? ' sel' : '');
    b.innerHTML = '<b>' + glyphs(t.name) + (t.sub ? ' <small class="mono">' + t.sub + '</small>' : '') + '</b><span class="mono">' + (t.notes.length ? glyphs(t.notes.map((m) => nameOf(m, t.flat)).join(' ')) : 'Any note') + '</span>';
    b.setAttribute('aria-label', t.name.replace('♯', ' sharp').replace('♭', ' flat'));
    b.addEventListener('click', () => { setTuning(t); closeSheet(); });
    opts.appendChild(b);
  });
}
let lastFocus = null;
function openSheet() {
  buildOpts(); lastFocus = document.activeElement;
  body.classList.add('open'); sheet.setAttribute('aria-hidden', 'false'); sheet.inert = false; $('.ui').inert = true;
  setTimeout(() => (opts.querySelector('.sel') || opts.querySelector('.opt')).focus({ preventScroll: true }), 60);
}
function closeSheet() {
  body.classList.remove('open'); sheet.setAttribute('aria-hidden', 'true'); sheet.inert = true; $('.ui').inert = false;
  if (lastFocus) lastFocus.focus({ preventScroll: true });
}
$('#tuning-btn').addEventListener('click', openSheet);
$('#scrim').addEventListener('click', closeSheet);
$('#done').addEventListener('click', closeSheet);
function setA4(v) { A4 = Math.max(415, Math.min(466, v)); store.set('a4', A4); $('#a4').textContent = A4 + ' Hz'; curTarget = null;
  const tag = $('#a4tag'); tag.hidden = A4 === 440; tag.textContent = 'A = ' + A4; }
/* hold the A = 441 tag to snap back to 440 */
{ let t = 0, fired = false; const tag = $('#a4tag');
  tag.addEventListener('pointerdown', (e) => { fired = false; t = setTimeout(() => { fired = true; setA4(440); tick('MEDIUM'); }, 600); });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => tag.addEventListener(ev, () => clearTimeout(t)));
  $('#tuning-btn').addEventListener('click', (e) => { if (fired) { fired = false; e.stopImmediatePropagation(); e.preventDefault(); } }, true); }
$('#a-minus').addEventListener('click', () => setA4(A4 - 1));
$('#a-plus').addEventListener('click', () => setA4(A4 + 1));
// swipe the sheet down to close
(() => {
  let y0 = null;
  sheet.addEventListener('touchstart', (e) => { y0 = sheet.scrollTop <= 0 ? e.touches[0].clientY : null; }, { passive: true });
  sheet.addEventListener('touchmove', (e) => { if (y0 == null) return; const dy = e.touches[0].clientY - y0; if (dy > 0) sheet.style.transform = 'translateY(' + dy + 'px)'; }, { passive: true });
  sheet.addEventListener('touchend', (e) => {
    if (y0 == null) return; const dy = e.changedTouches[0].clientY - y0; y0 = null; sheet.style.transform = '';
    if (dy > 90) closeSheet();
  });
})();

/* ================= METRONOME ================= */
let bpm = store.get('bpm', 120), beats = store.get('beats', 4);
let playing = false, nextTime = 0, beatNo = 0, schedTimer = null, log = [];
const bpmEl = $('#bpm');

function word(b) {
  return b < 40 ? 'Grave' : b < 60 ? 'Largo' : b < 66 ? 'Larghetto' : b < 76 ? 'Adagio' : b < 108 ? 'Andante'
    : b < 120 ? 'Moderato' : b < 168 ? 'Allegro' : b < 200 ? 'Presto' : 'Prestissimo';
}
function setBpm(v) {
  bpm = Math.max(30, Math.min(300, Math.round(v)));
  bpmEl.textContent = bpm; bpmEl.setAttribute('aria-valuenow', bpm);
  $('#bpmword').textContent = word(bpm);
  store.set('bpm', bpm);
}
function setBeats(n) {
  beats = n; store.set('beats', n);
  $('#meter-n').textContent = n;
  const d = $('#bdots'); d.innerHTML = '';
  for (let i = 0; i < n; i++) { const e = document.createElement('i'); if (i === 0 && n > 1) e.className = 'a'; d.appendChild(e); }
}

function click(time, accent) {
  const o = ctx.createOscillator(), g = ctx.createGain(), hp = ctx.createBiquadFilter();
  o.type = 'triangle';
  o.frequency.setValueAtTime(accent ? 2000 : 1350, time);
  o.frequency.exponentialRampToValueAtTime(accent ? 1500 : 1000, time + 0.03);
  hp.type = 'highpass'; hp.frequency.value = 500;
  g.gain.setValueAtTime(0.0001, time);
  g.gain.exponentialRampToValueAtTime(accent ? 1 : 0.62, time + 0.0015);
  g.gain.exponentialRampToValueAtTime(0.0001, time + (accent ? 0.075 : 0.05));
  o.connect(hp).connect(g).connect(master);
  o.start(time); o.stop(time + 0.09);
}
function schedule() {
  while (nextTime < ctx.currentTime + 0.12) {
    const i = beatNo % beats;
    click(nextTime, i === 0 && beats > 1);
    const dur = 60 / bpm;
    log.push({ t: nextTime, n: beatNo, i: i, dur: dur });
    if (log.length > 16) log.shift();
    nextTime += dur; beatNo++;
  }
}
function startMetronome() {
  if (playing) return;
  stopListening();
  session('playback');           // lets the click play with the ringer switch on silent
  audio();
  playing = true; beatNo = 0; log = [];
  nextTime = ctx.currentTime + 0.08;
  schedule();
  schedTimer = setInterval(schedule, 25);
  body.classList.add('playing');
  $('#dot').setAttribute('aria-label', 'Stop metronome');
  wakeUpdate();
}
function stopMetronome() {
  if (!playing) return;
  playing = false; clearInterval(schedTimer);
  body.classList.remove('playing');
  $('#dot').setAttribute('aria-label', 'Start metronome');
  [...$('#bdots').children].forEach((e) => e.classList.remove('on'));
  seamTarget = 0;
  wakeUpdate();
}
let shownBeat = -1;
function animateBeat() {
  if (!playing || !log.length) return;
  const now = ctx.currentTime - (ctx.outputLatency || ctx.baseLatency || 0);
  let e = null;
  for (let k = log.length - 1; k >= 0; k--) if (log[k].t <= now) { e = log[k]; break; }
  if (!e) return;
  const since = now - e.t;
  const s = e.n + Math.min(1.5, since / e.dur);
  if (!reduced.matches) { seamTarget = seam = -Math.cos(Math.PI * s) * Math.min(W * 0.36, 340); }
  const fl = Math.max(0, 1 - since / 0.16);
  const big = e.i === 0 && beats > 1;
  body.style.setProperty('--pulse', (0.22 + fl * (big ? 0.78 : 0.42)).toFixed(3));
  if (e.n !== shownBeat) {
    shownBeat = e.n;
    spawnRing(big ? 0.9 : 0.45, false);
    [...$('#bdots').children].forEach((d, k) => d.classList.toggle('on', k === e.i));
  }
}

/* tap tempo */
let taps = [];
function tapTempo() {
  const t = performance.now();
  if (taps.length && t - taps[taps.length - 1] > 2000) taps = [];
  taps.push(t); if (taps.length > 6) taps.shift();
  if (taps.length >= 2) {
    let sum = 0; for (let i = 1; i < taps.length; i++) sum += taps[i] - taps[i - 1];
    setBpm(60000 / (sum / (taps.length - 1)));
  }
  const b = $('#tap'); b.classList.add('on'); setTimeout(() => b.classList.remove('on'), 90);
}
$('#tap').addEventListener('pointerdown', (ev) => { ev.preventDefault(); tapTempo(); });
$('#tap').addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tapTempo(); } });
$('#tap').addEventListener('click', (e) => e.preventDefault());

/* hold to repeat − / + */
function holdRepeat(el, fn) {
  let t1, t2;
  const stop = () => { clearTimeout(t1); clearInterval(t2); };
  el.addEventListener('pointerdown', (e) => { e.preventDefault(); fn(); t1 = setTimeout(() => { t2 = setInterval(fn, 70); }, 380); });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach((n) => el.addEventListener(n, stop));
  el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fn(); } });
}
holdRepeat($('#minus'), () => setBpm(bpm - 1));
holdRepeat($('#plus'), () => setBpm(bpm + 1));
$('#meter').addEventListener('click', () => setBeats(beats >= 7 ? 1 : beats + 1));

/* drag the big number */
(() => {
  let x0 = 0, y0 = 0, b0 = 0, id = null;
  bpmEl.addEventListener('pointerdown', (e) => { id = e.pointerId; x0 = e.clientX; y0 = e.clientY; b0 = bpm; bpmEl.setPointerCapture(id); });
  bpmEl.addEventListener('pointermove', (e) => { if (e.pointerId !== id) return; setBpm(b0 + ((e.clientX - x0) - (e.clientY - y0)) / 5); });
  const end = (e) => { if (e.pointerId === id) id = null; };
  bpmEl.addEventListener('pointerup', end); bpmEl.addEventListener('pointercancel', end);
  bpmEl.addEventListener('wheel', (e) => { e.preventDefault(); setBpm(bpm - Math.sign(e.deltaY)); }, { passive: false });
  bpmEl.addEventListener('keydown', (e) => {
    const k = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 10, PageDown: -10 }[e.key];
    if (k) { e.preventDefault(); setBpm(bpm + k); }
  });
})();

/* ================= modes & the dot ================= */
let mode = 'tune';
function setMode(m) {
  if (m === mode) return;
  mode = m;
  $('#m-tune').setAttribute('aria-pressed', m === 'tune');
  $('#m-time').setAttribute('aria-pressed', m === 'time');
  $('#p-tune').hidden = $('#display').hidden = m !== 'tune';
  $('#p-time').hidden = $('#time-read').hidden = m !== 'time';
  body.classList.toggle('tune', m === 'tune'); body.classList.toggle('time', m === 'time');
  seamTarget = 0;
  if (m === 'tune') requestAnimationFrame(drawGrid);
  if (m === 'time') {
    stopListening();
    body.classList.remove('idle');
    $('#dot').setAttribute('aria-label', 'Start metronome');
  } else {
    stopMetronome();
    body.classList.add('idle');
    $('#dot').setAttribute('aria-label', 'Start listening');
    if (everListened) startListening();   // the tap on "Tune" counts as the gesture
  }
  store.set('mode', m);
}
$('#m-tune').addEventListener('click', () => setMode('tune'));
$('#m-time').addEventListener('click', () => setMode('time'));
$('#dot').addEventListener('click', () => {
  msg.classList.remove('on');
  if (mode === 'tune') listening ? stopListening() : startListening();
  else playing ? stopMetronome() : startMetronome();
});
addEventListener('keydown', (e) => {
  if (body.classList.contains('open')) { if (e.key === 'Escape') closeSheet(); return; }
  if (e.key === ' ' && e.target === document.body) { e.preventDefault(); $('#dot').click(); }
});

/* phone locked or app switched: let go of the mic, stop the click */
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') { stopListening(); stopMetronome(); }
  else { wakeUpdate(); if (NATIVE && mode === 'tune') startListening(); }
});

/* ================= frame loop ================= */
/* needle physics: a sprung, slightly damped line, like a VU meter needle */
let vel = 0, lastFrame = 0;
/* strobe: stripes drift with the error and stand still in tune */
const strobe = $('#strobe'); let strobeX = 0;
/* sound rings: record grooves spreading from the disc while a note rings */
const rc = $('#rings'), rctx = rc.getContext('2d'); let rings = [], lastSpawn = 0, discC = { x: 0, y: 0, r: 0 };
function sizeRings() {
  const dpr = Math.min(2, devicePixelRatio || 1);
  rc.width = innerWidth * dpr; rc.height = innerHeight * dpr; rctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const b = $('#disc').getBoundingClientRect(); discC = { x: b.left + b.width / 2, y: b.top + b.height / 2, r: b.width / 2 };
}
addEventListener('resize', sizeRings);
// at most 3 quiet rings, fading out by 2x the disc radius; only the in-tune moment gets a full-screen ring
function spawnRing(amp, full) {
  if (reduced.matches) return;
  if (!full) { const quiet = rings.filter((g) => !g.full); if (quiet.length >= 3) rings.splice(rings.indexOf(quiet[0]), 1); }
  rings.push({ t: performance.now(), a: Math.min(1, amp), w: full ? 2 : 1.2, full: !!full });
}
function drawRings(now) {
  rctx.clearRect(0, 0, rc.width, rc.height);
  rings = rings.filter((g) => now - g.t < (g.full ? 2400 : 1800));
  rctx.strokeStyle = '#F4F1EA';
  for (const g of rings) {
    const age = (now - g.t) / (g.full ? 2400 : 1800);
    rctx.globalAlpha = g.a * (1 - age) * (1 - age) * 0.6;
    rctx.lineWidth = g.w;
    rctx.beginPath(); rctx.arc(discC.x, discC.y, discC.r + 6 + age * (g.full ? Math.max(innerWidth, innerHeight) * 0.55 : discC.r - 6), 0, Math.PI * 2); rctx.stroke();
  }
  rctx.globalAlpha = 1;
}
function frame(now) {
  const dt = Math.min(0.05, (now - (lastFrame || now)) / 1000); lastFrame = now;
  analyse(now);
  animateBeat();
  if (!playing || reduced.matches) {
    if (listening && !reduced.matches) {
      vel += (seamTarget - seam) * 0.085; vel *= 0.76; seam += vel;
    } else {
      vel = 0; seam += (seamTarget - seam) * 0.12;
      if (Math.abs(seamTarget - seam) < 0.05) seam = seamTarget;
    }
  }
  drawSeam(seam);
  const heard = listening && lastHeard && now - lastHeard < 600;
  drawBand(seam, !!heard && !inTune && Math.abs(seam) > 1);
  body.classList.toggle('hearing', !!heard);
  strobe.classList.toggle('on', !!heard);
  strobe.classList.toggle('near', !!heard && Math.abs(shownCents) <= 5);
  if (heard && !reduced.matches) { strobeX += shownCents * 3.2 * dt; strobe.style.backgroundPositionX = strobeX.toFixed(1) + 'px'; }
  if (heard && now - lastSpawn > 620 && lastRms > 0.004) { lastSpawn = now; spawnRing(Math.min(1, lastRms * 14), false); }
  drawRings(now);
  requestAnimationFrame(frame);
}

/* ================= boot ================= */
sheet.inert = true;
drawScale();
requestAnimationFrame(() => requestAnimationFrame(drawGrid));
sizeRings();
setTuning(tuning);
setA4(A4);
setBpm(bpm);
setBeats(beats);
if (store.get('mode', 'tune') === 'time') setMode('time');
requestAnimationFrame(frame);
if (NATIVE) {
  body.classList.add('native');
  document.addEventListener('pointerdown', (e) => { if (e.target.closest('button, .opt')) tick('LIGHT'); }, { passive: true });
  if (mode === 'tune') startListening();   // the app opens listening; no tap needed
}
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
}
})();
