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

  /* ---------- hero photos: every card changes every 5 seconds ---------- */
  const EVERY = 5000, RIPPLE = 140; // the change runs across the row, left to right
  function initCards() {
    const stacks = [...document.querySelectorAll(".hero-card")]
      .map((c) => ({ imgs: [...c.querySelectorAll("img")], i: 0 }))
      .filter((s) => s.imgs.length > 1);
    if (!stacks.length) return;
    // photos load one step ahead, so the first view stays light
    const load = (im) => { if (im.dataset.src) { im.src = im.dataset.src; delete im.dataset.src; } };
    const preload = () => stacks.forEach((s) => load(s.imgs[(s.i + 1) % s.imgs.length]));
    if (document.readyState === "complete") preload();
    else window.addEventListener("load", preload, { once: true });
    setInterval(() => {
      if (document.hidden) return;
      stacks.forEach((s, n) => setTimeout(() => {
        const next = s.imgs[(s.i + 1) % s.imgs.length];
        load(next);
        if (!next.complete || !next.naturalWidth) { if (next.complete) s.i = (s.i + 1) % s.imgs.length; return; }
        s.imgs.forEach((im) => {
          im.classList.toggle("was-on", im.classList.contains("is-on"));
          im.classList.toggle("is-on", im === next);
        });
        s.i = (s.i + 1) % s.imgs.length;
        load(s.imgs[(s.i + 1) % s.imgs.length]);
      }, n * RIPPLE));
    }, EVERY);
  }
  if (document.getElementById("hero-cards")) {
    if (window.LUMI_CONTENT) initCards();
    else document.addEventListener("lumiliv:content-ready", initCards, { once: true });
  }
})();
