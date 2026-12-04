/* Visibloom demo film: a playhead drives the scenes' CSS animations (so pause,
   seek and chapters stay exact) and a small synth plays the sound design.
   Music: /audio/ambient.mp3 and /audio/win.mp3 (original, scripts/gen_audio.py). */
(function () {
  var film = document.getElementById('film');
  if (!film) return;
  var stage = document.getElementById('filmStage'), canvas = document.getElementById('filmCanvas');
  var scenes = [].slice.call(film.querySelectorAll('.sc'));
  var chapters = [].slice.call(document.querySelectorAll('#filmChapters button'));
  var playBtn = document.getElementById('filmPlay'), muteBtn = document.getElementById('filmMute');
  var poster = document.getElementById('filmPoster'), timeEl = document.getElementById('filmTime');
  var END = 55, t = 0, playing = false, last = 0, cur = -1, muted = false, raf = 0, cueAt = 0;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  var ICON = {
    play: '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l10.5-6.5z"/></svg>',
    pause: '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>',
    replay: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4h4"/></svg>',
    on: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/></svg>',
    off: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path d="M17 9l5 6M22 9l-5 6"/></svg>'
  };

  /* ---------- fit the 1280×720 canvas to the stage ---------- */
  function fit() { canvas.style.setProperty('--k', String(stage.clientWidth / 1280)); }
  fit();
  if ('ResizeObserver' in window) new ResizeObserver(fit).observe(stage); else window.addEventListener('resize', fit);

  scenes.forEach(function (s) { s.start = parseFloat(s.dataset.start); s.end = parseFloat(s.dataset.end); });
  chapters.forEach(function (c, i) { c.style.setProperty('--w', String(scenes[i].end - scenes[i].start)); });

  /* ---------- sound ---------- */
  var AC = null, out = null, bus = null, music = null, musicGain = null, bufs = {};
  function audio() {
    if (AC) return;
    try {
      AC = new (window.AudioContext || window.webkitAudioContext)();
      out = AC.createDynamicsCompressor(); out.threshold.value = -14; out.ratio.value = 4; out.connect(AC.destination);
      bus = AC.createGain(); bus.gain.value = muted ? 0 : 1; bus.connect(out);
      musicGain = AC.createGain(); musicGain.gain.value = 0.32; musicGain.connect(bus);
      load('ambient', '/audio/ambient.mp3'); load('win', '/audio/win.mp3');
    } catch (e) { AC = null; }
  }
  function load(n, url) {
    fetch(url).then(function (r) { return r.arrayBuffer(); })
      .then(function (ab) { return new Promise(function (ok, no) { AC.decodeAudioData(ab, ok, no); }); })
      .then(function (b) { bufs[n] = b; if (n === 'ambient' && playing) startMusic(); }).catch(function () {});
  }
  function startMusic() {
    if (!AC || !bufs.ambient || music) return;
    music = AC.createBufferSource(); music.buffer = bufs.ambient; music.loop = true; music.connect(musicGain);
    music.start(0, (t % bufs.ambient.duration));
  }
  function stopMusic() { if (music) { try { music.stop(); } catch (e) {} music = null; } }
  var noiseBuf = null;
  function noise() {
    if (noiseBuf) return noiseBuf;
    noiseBuf = AC.createBuffer(1, AC.sampleRate, AC.sampleRate);
    var d = noiseBuf.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return noiseBuf;
  }
  function env(g, at, peak, a, d) { g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(peak, at + a); g.gain.exponentialRampToValueAtTime(0.0001, at + a + d); }
  function tone(type, f, at, peak, a, d, f2) {
    var o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.setValueAtTime(f, at);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, at + a + d);
    env(g, at, peak, a, d); o.connect(g); g.connect(bus); o.start(at); o.stop(at + a + d + 0.05);
  }
  function hiss(at, dur, peak, from, to, q) {
    var s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain();
    s.buffer = noise(); f.type = 'bandpass'; f.Q.value = q || 1.2;
    f.frequency.setValueAtTime(from, at); f.frequency.exponentialRampToValueAtTime(to, at + dur);
    g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(peak, at + dur * 0.45); g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    s.connect(f); f.connect(g); g.connect(bus); s.start(at, Math.random() * 0.5); s.stop(at + dur + 0.05);
  }
  var SFX = {
    key: function (at) { hiss(at, 0.035, 0.16, 3800 + Math.random() * 1500, 2600, 3); tone('square', 1400 + Math.random() * 300, at, 0.012, 0.002, 0.02); },
    whoosh: function (at) { hiss(at, 0.55, 0.35, 300, 4200, 0.8); },
    swoosh: function (at) { hiss(at, 0.3, 0.22, 2400, 500, 1); },
    pop: function (at, f) { tone('sine', f || 660, at, 0.3, 0.005, 0.16, (f || 660) * 1.6); },
    blip: function (at, f) { tone('triangle', f || 880, at, 0.12, 0.004, 0.08); },
    click: function (at) { tone('square', 220, at, 0.12, 0.002, 0.04, 90); hiss(at, 0.04, 0.2, 2000, 1200, 2); },
    impact: function (at) { tone('sine', 120, at, 0.9, 0.005, 0.5, 38); hiss(at, 0.35, 0.4, 1800, 120, 0.7); },
    flip: function (at) { hiss(at, 0.22, 0.2, 900, 5000, 2); tone('triangle', 520, at + 0.05, 0.06, 0.005, 0.1, 780); },
    riser: function (at, dur) {
      var o = AC.createOscillator(), f = AC.createBiquadFilter(), g = AC.createGain(); o.type = 'sawtooth';
      o.frequency.setValueAtTime(110, at); o.frequency.exponentialRampToValueAtTime(440, at + dur);
      f.type = 'lowpass'; f.frequency.setValueAtTime(300, at); f.frequency.exponentialRampToValueAtTime(5200, at + dur);
      g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(0.12, at + dur * 0.9); g.gain.exponentialRampToValueAtTime(0.0001, at + dur + 0.08);
      o.connect(f); f.connect(g); g.connect(bus); o.start(at); o.stop(at + dur + 0.1);
      hiss(at, dur + 0.05, 0.16, 400, 9000, 0.6);
    },
    chime: function (at) { [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach(function (f, i) { tone('triangle', f, at + i * 0.075, 0.18, 0.006, 0.9); tone('sine', f * 2, at + i * 0.075, 0.05, 0.006, 0.6); }); },
    ding: function (at) { tone('sine', 1318.5, at, 0.22, 0.004, 0.5); tone('sine', 1760, at + 0.11, 0.18, 0.004, 0.7); },
    sweep: function (at) { tone('sine', 300, at, 0.12, 0.05, 1.4, 1200); },
    kick: function (at) { tone('sine', 150, at, 0.55, 0.003, 0.28, 45); },
    hat: function (at) { hiss(at, 0.05, 0.07, 9000, 7000, 1.5); },
    chord: function (at) { [261.63, 329.63, 392, 523.25].forEach(function (f) { tone('triangle', f, at, 0.12, 0.02, 2.2); tone('sine', f / 2, at, 0.1, 0.02, 2.2); }); },
    win: function (at) { if (!bufs.win) return SFX.chime(at); var s = AC.createBufferSource(); s.buffer = bufs.win; var g = AC.createGain(); g.gain.value = 0.9; s.connect(g); g.connect(bus); s.start(at); }
  };

  /* the cue sheet: [time, sound, arg] */
  var CUES = [];
  function cue(at, name, arg) { CUES.push([at, name, arg]); }
  function typing(from, dur, chars) { for (var i = 0; i < chars; i++) cue(from + (dur * i) / chars, 'key'); }
  cue(0.15, 'whoosh'); typing(0.6, 2.4, 44); [3.1, 3.35, 3.6].forEach(function (x, i) { cue(x, 'blip', 520 + i * 90); });
  cue(3.9, 'swoosh'); [4.3, 4.7, 5.1].forEach(function (x, i) { cue(x, 'pop', 520 + i * 70); }); cue(6.1, 'impact');
  cue(7.5, 'whoosh'); [7.9, 8.3, 8.7].forEach(function (x) { cue(x, 'flip'); }); cue(9.7, 'sweep');
  cue(14, 'whoosh'); cue(14.2, 'pop', 880); typing(14.5, 1.7, 38); cue(16.3, 'click'); cue(16.6, 'sweep');
  [17, 17.5, 18, 18.5].forEach(function (x, i) { cue(x, 'pop', 600 + i * 80); }); cue(19, 'riser', 1.6);
  cue(23, 'whoosh'); [23.4, 24.1, 24.8, 25.5].forEach(function (x) { cue(x, 'swoosh'); });
  [26.4, 27, 27.6, 28.2].forEach(function (x, i) { cue(x, 'pop', 660 * Math.pow(1.122, i * 2)); }); cue(28.8, 'chime');
  cue(31, 'whoosh'); [31.4, 31.8, 32.1, 32.8, 33.1, 33.4].forEach(function (x, i) { cue(x, 'swoosh'); cue(x + 0.05, 'blip', 700 + i * 60); }); cue(34.6, 'riser', 1.4); cue(36.1, 'impact'); cue(35.2, 'pop', 990);
  cue(40, 'whoosh'); typing(40.4, 1.6, 44); cue(41.2, 'riser', 1.8); cue(43, 'chime'); cue(43.2, 'impact');
  cue(45.2, 'win'); cue(46, 'ding'); cue(46.6, 'ding');
  cue(49, 'whoosh'); cue(49.1, 'chord'); cue(49.5, 'pop', 520); cue(50, 'pop', 780);
  /* a light beat under the middle of the film, 104 bpm */
  for (var b = 7.5; b < 48.5; b += 60 / 104) { cue(b, 'kick'); cue(b + 30 / 104, 'hat'); }
  CUES.sort(function (a, b) { return a[0] - b[0]; });

  function fire(from, to) {
    if (!AC || muted) return;
    var now = AC.currentTime;
    for (var i = 0; i < CUES.length; i++) {
      var c = CUES[i]; if (c[0] < from) continue; if (c[0] >= to) break;
      SFX[c[1]](now + (c[0] - from) + 0.02, c[2]);
    }
  }

  /* ---------- scenes ---------- */
  function sceneAt(x) { for (var i = scenes.length - 1; i >= 0; i--) if (x >= scenes[i].start) return i; return 0; }
  function anims(s) { return s.getAnimations ? s.getAnimations({ subtree: true }) : []; }
  function enter(i, offset) {
    scenes.forEach(function (s, k) { s.classList.toggle('on', k === i); });
    cur = i; void scenes[i].offsetWidth;
    sync(offset);
  }
  function sync(offset) {
    anims(scenes[cur]).forEach(function (a) {
      var infinite = a.effect && a.effect.getTiming && a.effect.getTiming().iterations === Infinity;
      if (!infinite) a.currentTime = offset * 1000;
      if (playing || infinite) a.play(); else a.pause();
    });
  }

  /* numbers that follow the playhead */
  function lerp(x, a, b, v0, v1) { var p = Math.max(0, Math.min(1, (x - a) / (b - a))); p = 1 - Math.pow(1 - p, 3); return v0 + (v1 - v0) * p; }
  var scoreEls = {};
  ['s2', 's3', 's6'].forEach(function (k) { scoreEls[k] = [].slice.call(film.querySelectorAll('[data-score="' + k + '"]')); });
  function score(k, v) { scoreEls[k].forEach(function (el) { if (el.tagName === 'circle') el.style.strokeDashoffset = String(314 - (v / 100) * 314); else el.textContent = String(Math.round(v)); }); }
  var confettiDone = false;
  function numbers(x) {
    score('s2', lerp(x, 9.7, 11.4, 0, 18));
    score('s3', lerp(x, 19, 21.6, 0, 42));
    score('s6', lerp(x, 43.2, 45.6, 42, 87));
    if (x >= 45.2 && x < 49 && !confettiDone && playing) { confettiDone = true; confetti(); }
    if (x < 45.2) confettiDone = false;
  }
  function confetti() {
    if (reduce) return;
    var cv = film.querySelector('.film-confetti'); if (!cv) return;
    cv.width = 1280; cv.height = 720; var ctx = cv.getContext('2d'), ps = [], cols = ['#F2641E', '#FF9A5C', '#2E9E6B', '#7C5CFF', '#FFC24B', '#15130F'];
    for (var i = 0; i < 160; i++) ps.push({ x: 880, y: 330, vx: (Math.random() - 0.5) * 22, vy: -Math.random() * 16 - 4, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4, s: 7 + Math.random() * 8, c: cols[i % cols.length] });
    var t0 = performance.now();
    (function tick(now) {
      var el = now - t0; ctx.clearRect(0, 0, 1280, 720); ctx.globalAlpha = Math.max(0, 1 - el / 3000);
      ps.forEach(function (p) { p.vy += 0.42; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.r += p.vr; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.c; ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); ctx.restore(); });
      if (el < 3000) requestAnimationFrame(tick); else ctx.clearRect(0, 0, 1280, 720);
    })(t0);
  }

  /* ---------- transport ---------- */
  function fmt(x) { x = Math.floor(x); return Math.floor(x / 60) + ':' + ('0' + (x % 60)).slice(-2); }
  function ui() {
    chapters.forEach(function (c, i) {
      var s = scenes[i], p = Math.max(0, Math.min(1, (t - s.start) / (s.end - s.start)));
      c.style.setProperty('--p', String(p)); c.classList.toggle('on', i === cur);
    });
    timeEl.textContent = fmt(t);
    playBtn.innerHTML = playing ? ICON.pause : t >= END ? ICON.replay : ICON.play;
  }
  function frame(now) {
    if (!playing) return;
    var dt = Math.min(0.1, (now - last) / 1000); last = now;
    var prev = t; t = Math.min(END, t + dt);
    fire(prev, t);
    var i = sceneAt(t);
    if (i !== cur) enter(i, t - scenes[i].start);
    numbers(t); ui();
    if (t >= END) { pause(); return; }
    raf = requestAnimationFrame(frame);
  }
  function play() {
    audio(); if (AC && AC.state === 'suspended') AC.resume();
    if (t >= END) seek(0);
    playing = true; poster.classList.add('gone'); last = performance.now();
    sync(t - scenes[cur].start); startMusic(); duckSite(true);
    if (AC && musicGain) musicGain.gain.setTargetAtTime(0.32, AC.currentTime, 0.3);
    raf = requestAnimationFrame(frame); ui();
  }
  function pause() {
    playing = false; cancelAnimationFrame(raf); sync(t - scenes[cur].start);
    if (AC && musicGain) { musicGain.gain.setTargetAtTime(0.0001, AC.currentTime, 0.2); setTimeout(function () { if (!playing) stopMusic(); }, 600); }
    duckSite(false); ui();
  }
  function seek(x) {
    t = Math.max(0, Math.min(END, x)); var i = sceneAt(t);
    enter(i, t - scenes[i].start); numbers(t); ui();
    if (music) { stopMusic(); if (playing) startMusic(); }
  }
  /* the page's own background music steps aside while the film plays */
  function duckSite(on) { var b = document.getElementById('sound'); if (b && b.classList.contains('on') && on) b.click(); }

  playBtn.addEventListener('click', function () { playing ? pause() : play(); });
  poster.addEventListener('click', play);
  stage.addEventListener('click', function (e) { if (e.target.closest('a,button')) return; if (poster.classList.contains('gone')) playing ? pause() : play(); });
  chapters.forEach(function (c) { c.addEventListener('click', function () { seek(parseFloat(c.dataset.t)); if (!playing) play(); }); });
  function setMute(m) { muted = m; muteBtn.innerHTML = m ? ICON.off : ICON.on; muteBtn.setAttribute('aria-label', m ? 'Unmute' : 'Mute'); if (AC && bus) bus.gain.setTargetAtTime(m ? 0 : 1, AC.currentTime, 0.05); }
  muteBtn.addEventListener('click', function () { setMute(!muted); });
  document.getElementById('filmFull').addEventListener('click', function () {
    if (document.fullscreenElement) document.exitFullscreen(); else if (film.requestFullscreen) film.requestFullscreen();
  });
  document.addEventListener('fullscreenchange', fit);
  /* stop when scrolled away */
  if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { es.forEach(function (e) { if (!e.isIntersecting && playing) pause(); }); }, { threshold: 0.15 }).observe(film);
  /* hero "watch the demo" links */
  document.querySelectorAll('[data-play-demo]').forEach(function (a) { a.addEventListener('click', function (e) { e.preventDefault(); film.scrollIntoView({ behavior: 'smooth', block: 'center' }); setTimeout(play, 650); }); });

  setMute(false); enter(0, 2.2); numbers(0); ui();
})();
