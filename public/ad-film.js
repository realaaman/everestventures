/* Demo video player: play/pause, chapters with progress, mute and full screen. */
(function () {
  var box = document.getElementById('adFilm');
  if (!box) return;
  var v = document.getElementById('adVideo'), poster = document.getElementById('adPoster');
  var play = document.getElementById('adPlay'), mute = document.getElementById('adMute'), full = document.getElementById('adFull');
  var time = document.getElementById('adTime');
  var chaps = [].slice.call(document.querySelectorAll('#adChapters button'));
  var starts = chaps.map(function (b) { return +b.dataset.t; });
  var PLAY = '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l10.5-6.5z"/></svg>';
  var PAUSE = '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>';
  var ON = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16 9a4 4 0 0 1 0 6M19 6a8 8 0 0 1 0 12"/></svg>';
  var OFF = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M17 9l5 6M22 9l-5 6"/></svg>';
  function fmt(s) { s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); }
  function dur() { return isFinite(v.duration) && v.duration ? v.duration : 113.4; }
  function sizes() { var d = dur(); chaps.forEach(function (b, i) { b.style.setProperty('--w', ((starts[i + 1] || d) - starts[i]).toFixed(2)); }); }
  function draw() {
    var t = v.currentTime, d = dur();
    chaps.forEach(function (b, i) {
      var a = starts[i], z = starts[i + 1] || d;
      b.querySelector('i').style.setProperty('--p', Math.min(1, Math.max(0, (t - a) / (z - a))));
      b.classList.toggle('on', t >= a && t < z);
    });
    time.textContent = fmt(t);
    play.innerHTML = v.paused ? PLAY : PAUSE;
    mute.innerHTML = v.muted ? OFF : ON;
  }
  function start() { poster.classList.add('gone'); v.play().catch(function () { v.muted = true; v.play(); }); }
  poster.addEventListener('click', start);
  v.addEventListener('click', function () { v.paused ? start() : v.pause(); });
  play.addEventListener('click', function () { v.paused ? start() : v.pause(); });
  mute.addEventListener('click', function () { v.muted = !v.muted; draw(); });
  full.addEventListener('click', function () { if (document.fullscreenElement) document.exitFullscreen(); else if (box.requestFullscreen) box.requestFullscreen(); else if (v.webkitEnterFullscreen) v.webkitEnterFullscreen(); });
  chaps.forEach(function (b, i) { b.addEventListener('click', function () { v.currentTime = starts[i]; start(); }); });
  ['timeupdate', 'play', 'pause', 'volumechange', 'seeked'].forEach(function (e) { v.addEventListener(e, draw); });
  v.addEventListener('loadedmetadata', function () { sizes(); draw(); });
  v.addEventListener('ended', function () { poster.classList.remove('gone'); });
  var modal = document.getElementById('demoModal');
  function openDemo() { if (!modal) return; var hv = document.getElementById('hxVideo'); if (hv) hv.pause(); modal.hidden = false; document.body.style.overflow = 'hidden'; sizes(); draw(); start(); }
  function closeDemo() { if (!modal) return; v.pause(); if (document.fullscreenElement) document.exitFullscreen(); modal.hidden = true; document.body.style.overflow = ''; }
  document.querySelectorAll('[data-open-demo]').forEach(function (a) { a.addEventListener('click', function (e) { e.preventDefault(); openDemo(); }); });
  document.querySelectorAll('[data-close-demo]').forEach(function (a) { a.addEventListener('click', closeDemo); });
  if (modal) modal.addEventListener('click', function (e) { if (e.target === modal) closeDemo(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && modal && !modal.hidden) closeDemo(); });
  sizes(); draw();
})();
