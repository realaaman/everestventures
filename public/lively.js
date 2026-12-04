/* Lively layer: parallax for floating 3D objects, tilt on cards, scroll reveals. */
(function () {
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches;
  var layers = [].slice.call(document.querySelectorAll('.float3d'));
  if (!reduce) {
    var mx = 0, my = 0, ticking = false;
    function apply() {
      ticking = false;
      layers.forEach(function (l) {
        var r = l.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return;
        var sy = (r.top + r.height / 2 - innerHeight / 2) / innerHeight;
        l.style.setProperty('--mx', mx.toFixed(3)); l.style.setProperty('--my', my.toFixed(3)); l.style.setProperty('--sy', sy.toFixed(3));
      });
    }
    function req() { if (!ticking) { ticking = true; requestAnimationFrame(apply); } }
    if (fine) window.addEventListener('pointermove', function (e) { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; req(); }, { passive: true });
    window.addEventListener('scroll', req, { passive: true }); apply();
  }

  if (fine && !reduce) {
    document.querySelectorAll('.feature,.plan,.quote,.stat,.step').forEach(function (c) {
      if (getComputedStyle(c).position === 'static') c.style.position = 'relative';
      c.classList.add('lv-tilt');
      c.addEventListener('pointermove', function (e) {
        var r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        c.style.setProperty('--ry', ((x - 0.5) * 10).toFixed(2) + 'deg'); c.style.setProperty('--rx', ((0.5 - y) * 8).toFixed(2) + 'deg');
        c.style.setProperty('--gx', (x * 100).toFixed(1) + '%'); c.style.setProperty('--gy', (y * 100).toFixed(1) + '%');
      });
      c.addEventListener('pointerleave', function () { c.style.setProperty('--rx', '0deg'); c.style.setProperty('--ry', '0deg'); });
    });
  }

  if (!reduce && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('lv-seen'); io.unobserve(e.target); } }); }, { threshold: 0.12 });
    document.querySelectorAll('.sec-head,.film').forEach(function (el) {
      var r = el.getBoundingClientRect(); if (r.top < innerHeight) return; /* already on screen: leave it */
      el.classList.add('lv-in'); io.observe(el);
    });
  }
})();
