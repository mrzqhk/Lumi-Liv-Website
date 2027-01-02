/* landing.js: header menu (home + machines pages) and the homepage hero photos. */
(function () {
  /* ---------- header menu ---------- */
  const nav = document.querySelector(".site-nav");
  const btn = nav && nav.querySelector(".menu-btn");
  if (btn) {
    const setOpen = (open) => {
      nav.classList.toggle("menu-open", open);
      btn.setAttribute("aria-expanded", String(open));
      btn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    };
    btn.addEventListener("click", () => setOpen(!nav.classList.contains("menu-open")));
    nav.querySelectorAll(".menu-panel a").forEach((a) => a.addEventListener("click", () => setOpen(false)));
    document.addEventListener("click", (e) => { if (!nav.contains(e.target)) setOpen(false); });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && nav.classList.contains("menu-open")) { setOpen(false); btn.focus(); }
    });
  }

  /* ---------- hero photos ----------
     A normal scrolling row, so swipe and trackpad work as people expect. The
     photos are laid out three times over and the row quietly jumps back to the
     middle set when it rests, so it never runs out on either side.
     It moves on by one photo every 5 seconds unless someone is using it. */
  const EVERY = 5000;
  const HEIGHTS = [100, 87, 71, 60]; // % height at 0, 1, 2, 3+ cards from the middle
  function initRow() {
    const row = document.getElementById("hero-cards");
    const first = [...row.children], n = first.length;
    if (!n) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const copy = () => first.map((c) => { const k = c.cloneNode(true); k.setAttribute("aria-hidden", "true"); return k; });
    row.prepend(...copy()); row.append(...copy());
    const cards = [...row.children];
    let step = 1, origin = 0; // px between cards; scrollLeft that centres card 0
    const pos = () => (row.scrollLeft - origin) / step; // which card is in the middle
    const leftOf = (k) => origin + k * step;

    function measure() {
      step = cards[1].offsetLeft - cards[0].offsetLeft;
      origin = cards[0].offsetLeft + cards[0].offsetWidth / 2 - row.clientWidth / 2;
    }
    function paint() {
      const p = pos();
      cards.forEach((c, k) => {
        const d = Math.min(Math.abs(k - p), 3), i = Math.min(Math.floor(d), 2);
        c.style.height = HEIGHTS[i] + (HEIGHTS[i + 1] - HEIGHTS[i]) * (d - i) + "%";
        const im = c.firstElementChild;
        if (im.dataset.src && Math.abs(k - p) < 5) { im.src = im.dataset.src; delete im.dataset.src; }
      });
    }
    // jump by a whole set so the middle set is always the one on screen
    function recentre() {
      const p = pos(), shift = p < n - 0.5 ? n : p >= 2 * n - 0.5 ? -n : 0;
      if (shift) { row.scrollLeft += shift * step; paint(); }
      return shift * step;
    }

    /* smooth move to a card */
    let raf = 0;
    function stop() { cancelAnimationFrame(raf); raf = 0; }
    function glide(k, ms) {
      stop();
      const from = row.scrollLeft, to = leftOf(k), t0 = performance.now();
      row.classList.add("is-free");
      if (reduced) ms = 1;
      const tick = (now) => {
        const t = Math.min(Math.max((now - t0) / ms, 0), 1), e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
        row.scrollLeft = from + (to - from) * e;
        if (t < 1) { raf = requestAnimationFrame(tick); return; }
        raf = 0;
        recentre();
        row.classList.remove("is-free");
      };
      raf = requestAnimationFrame(tick);
    }

    /* every 5 seconds, counted again from the last time someone touched the row */
    let timer = 0, touching = false, held = null;
    function arm() {
      clearTimeout(timer);
      timer = setTimeout(() => {
        const seen = row.getBoundingClientRect().bottom > 0;
        if (!reduced && !document.hidden && !touching && !held && seen) glide(Math.round(pos()) + 1, 1100);
        arm();
      }, EVERY);
    }

    let idle = 0, painting = false;
    row.addEventListener("scroll", () => {
      if (!painting) { painting = true; requestAnimationFrame(() => { painting = false; paint(); }); }
      if (raf || held) return;
      arm();
      clearTimeout(idle);
      idle = setTimeout(() => { if (!touching && !raf && !held) recentre(); }, 160);
    }, { passive: true });
    const takeOver = () => { if (raf) { stop(); row.classList.remove("is-free"); } arm(); };
    row.addEventListener("wheel", (e) => { if (Math.abs(e.deltaX) > Math.abs(e.deltaY) || e.shiftKey) takeOver(); }, { passive: true });
    row.addEventListener("touchstart", () => { touching = true; takeOver(); }, { passive: true });
    ["touchend", "touchcancel"].forEach((ev) => row.addEventListener(ev, () => { touching = false; arm(); }, { passive: true }));
    row.addEventListener("keydown", (e) => {
      const dir = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
      if (dir) { e.preventDefault(); move(dir); }
    });

    /* arrow buttons: quick clicks add up */
    let goal = null, goalAt = 0;
    function move(dir) {
      const now = performance.now();
      if (raf && goal !== null && now - goalAt < 600) goal += dir; else goal = Math.round(pos()) + dir;
      goal = Math.max(2, Math.min(cards.length - 3, goal));
      goalAt = now;
      glide(goal, 600); arm();
    }
    document.querySelectorAll(".hero-arrow").forEach((b) => b.addEventListener("click", () => move(b.classList.contains("prev") ? -1 : 1)));

    /* drag with a mouse */
    let dragged = false;
    row.addEventListener("pointerdown", (e) => {
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      takeOver();
      dragged = false;
      held = { x: e.clientX, left: row.scrollLeft, lastX: e.clientX, lastT: e.timeStamp, v: 0 };
      row.classList.add("is-free");
    });
    window.addEventListener("pointermove", (e) => {
      if (!held) return;
      const dx = e.clientX - held.x;
      if (Math.abs(dx) > 5) { dragged = true; row.classList.add("is-held"); }
      row.scrollLeft = held.left - dx;
      held.left += recentre();
      const dt = e.timeStamp - held.lastT;
      if (dt > 0) { held.v = 0.6 * held.v + 0.4 * (held.lastX - e.clientX) / dt; held.lastX = e.clientX; held.lastT = e.timeStamp; }
    });
    function release(e) {
      if (!held) return;
      const v = e.timeStamp - held.lastT > 80 ? 0 : held.v; // px per ms, a flick carries on
      held = null;
      row.classList.remove("is-held");
      if (dragged) glide(Math.round(pos() + Math.max(-3, Math.min(3, v * 260 / step))), 550);
      else row.classList.remove("is-free");
      arm();
    }
    window.addEventListener("pointerup", release);
    window.addEventListener("pointercancel", release);
    row.addEventListener("dragstart", (e) => e.preventDefault());
    row.addEventListener("click", (e) => { if (dragged) { e.preventDefault(); dragged = false; } }, true);

    let width = 0;
    function resize() {
      if (row.clientWidth === width) return;
      const k = width ? Math.round(pos()) : n; // start on the first photo of the middle set
      width = row.clientWidth;
      stop(); row.classList.add("is-free");
      measure(); row.scrollLeft = leftOf(k); recentre(); paint();
      row.classList.remove("is-free");
    }
    window.addEventListener("resize", resize);
    resize();
    row.classList.add("is-ready");
    arm();
  }
  if (document.getElementById("hero-cards")) {
    if (window.LUMI_CONTENT) initRow();
    else document.addEventListener("lumiliv:content-ready", initRow, { once: true });
  }
})();
