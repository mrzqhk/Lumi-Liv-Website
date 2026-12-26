/* Lumi Liv: behaviour for the QR page (/connect) */
(function () {
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---- Laser cuts the name out, one letter at a time ---- */
  var letters = [].slice.call(document.querySelectorAll('.letter'));
  var laser = document.getElementById('laser');
  var cutting = false;

  function cut(letter, ms, done) {
    var path = letter.querySelector('.trace');
    var total = path.getTotalLength();
    var start = null;
    letter.classList.remove('cut');
    path.style.strokeDasharray = total;
    path.style.strokeDashoffset = total;
    path.style.opacity = 1;
    laser.style.opacity = 1;
    requestAnimationFrame(function step(now) {
      if (start === null) start = now;
      var t = Math.min((now - start) / ms, 1);
      var p = path.getPointAtLength(total * t);
      path.style.strokeDashoffset = total * (1 - t);
      laser.setAttribute('transform', 'translate(' + p.x + ' ' + p.y + ')');
      if (t < 1) return requestAnimationFrame(step);
      letter.classList.add('cut');
      path.style.opacity = 0;
      done();
    });
  }

  function park() { laser.style.opacity = 0; cutting = false; }

  if (still) {
    letters.forEach(function (l) { l.classList.add('cut'); });
  } else {
    cutting = true;
    (function next(i) {
      if (i === letters.length) return park();
      cut(letters[i], 380, function () { next(i + 1); });
    })(0);
    letters.forEach(function (l) {
      l.addEventListener('click', function () {
        if (cutting) return;
        cutting = true;
        cut(l, 900, park);
      });
    });
  }

  /* ---- Hold a photo to expand it, tap to keep it open ---- */
  var HOLD_MS = 240;
  var grid = document.querySelector('.tiles');
  var tiles = [].slice.call(document.querySelectorAll('.tile'));
  var peek = document.getElementById('peek');
  var card = peek.querySelector('.peek-card');
  var pic = peek.querySelector('.peek-pic');
  var ask = peek.querySelector('.peek-ask');
  var timer = null, held = false, skipClick = false, startX = 0, startY = 0, pressed = null, origin = null;

  function open(tile, isHeld) {
    if (peek.open) return;
    var name = tile.querySelector('.tile-name').textContent;
    var img = tile.querySelector('img');
    var colour = getComputedStyle(tile).getPropertyValue('--bg');
    origin = tile;
    stopHint();
    pic.className = 'peek-pic' + (tile.classList.contains('cut') ? ' cut' : '') + (tile.classList.contains('sit') ? ' sit' : '');
    pic.style.setProperty('--bg', colour || 'var(--mint)');
    pic.firstElementChild.src = img.currentSrc || img.src;
    pic.firstElementChild.alt = name;
    document.getElementById('peek-name').textContent = name;
    peek.querySelector('.peek-facts').replaceChildren(tile.nextElementSibling.content.cloneNode(true));
    ask.href = 'https://wa.me/919292623331?text=' + encodeURIComponent('Hi Lumi Liv, I would like to know more about the ' + name + '.');
    peek.classList.toggle('held', isHeld);
    peek.showModal();
    if (!isHeld) history.pushState({ peek: true }, '');
    if (!still) card.animate([{ transform: from(tile), opacity: .4 }, { transform: 'none', opacity: 1 }], { duration: 420, easing: 'cubic-bezier(.2,.9,.25,1)' });
  }

  function from(tile) {
    var a = tile.getBoundingClientRect(), b = card.getBoundingClientRect();
    return 'translate(' + (a.left + a.width / 2 - b.left - b.width / 2) + 'px,' + (a.top + a.height / 2 - b.top - b.height / 2) + 'px) scale(' + a.width / b.width + ')';
  }

  function close() {
    if (!peek.open) return;
    if (still || !origin) return peek.close();
    card.animate([{ transform: 'none', opacity: 1 }, { transform: from(origin), opacity: 0 }], { duration: 200, easing: 'ease-in' }).onfinish = function () { peek.close(); };
  }

  /* Pinned photos add a history step, so the phone's Back button closes them */
  function dismiss() { if (history.state && history.state.peek) history.back(); else close(); }
  addEventListener('popstate', close);

  function release() {
    clearTimeout(timer);
    if (pressed) pressed.classList.remove('pressing');
    pressed = null;
    if (held) { held = false; close(); }
  }

  tiles.forEach(function (tile) {
    tile.addEventListener('pointerdown', function (e) {
      if (e.button || !e.isPrimary) return;
      skipClick = false;
      pressed = tile;
      startX = e.clientX; startY = e.clientY;
      tile.classList.add('pressing');
      timer = setTimeout(function () {
        held = skipClick = true;
        if (navigator.vibrate) navigator.vibrate(12);
        open(tile, true);
      }, HOLD_MS);
    });
    tile.addEventListener('click', function () {
      if (skipClick) { skipClick = false; return; }
      open(tile, false);
    });
    tile.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  });
  addEventListener('pointermove', function (e) {
    if (pressed && !held && Math.hypot(e.clientX - startX, e.clientY - startY) > 10) release();
  });
  addEventListener('pointerup', release);
  addEventListener('pointercancel', release);
  addEventListener('blur', release);
  /* While a photo is held open, a small finger movement must not scroll the page */
  grid.addEventListener('touchmove', function (e) { if (held && e.cancelable) e.preventDefault(); }, { passive: false });

  peek.querySelector('.peek-close').addEventListener('click', dismiss);
  peek.addEventListener('click', function (e) { if (e.target === peek && !peek.classList.contains('held')) dismiss(); });
  peek.addEventListener('cancel', function (e) { e.preventDefault(); dismiss(); });

  /* ---- Things that react to scrolling ---- */
  function stopHint() { tiles[0].classList.remove('hinting'); hint.disconnect(); }
  var hint = new IntersectionObserver(function (es) {
    tiles[0].classList.toggle('hinting', es[0].isIntersecting);
  }, { threshold: .6 });
  hint.observe(tiles[0]);

  var draw = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('on'); draw.unobserve(e.target); } });
  }, { threshold: .7 });
  document.querySelectorAll('.svc li').forEach(function (li) { draw.observe(li); });

  var dock = document.querySelectorAll('.dock a');
  var where = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      dock.forEach(function (a) {
        if (a.hash === '#' + e.target.id) {
          a.classList.toggle('on', e.isIntersecting);
          if (e.isIntersecting) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
        }
      });
    });
  }, { rootMargin: '-50% 0px -50% 0px' });
  document.querySelectorAll('section[id]').forEach(function (s) { where.observe(s); });
})();
