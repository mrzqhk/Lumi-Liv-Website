/* christmas.js — seasonal layer shared by every page:
   snowfall (with an on/off toggle), scroll progress, floating WhatsApp,
   baubles, gallery filters + lightbox, card tilt and extra scroll motion.
   Every block is guarded so a missing element never breaks the page. */
(function () {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* storage blocked */ } }
  };

  /* ---------- scroll progress ---------- */
  const bar = document.createElement("div");
  bar.className = "scroll-progress";
  document.body.appendChild(bar);
  let ticking = false;
  window.addEventListener("scroll", () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      const max = document.documentElement.scrollHeight - innerHeight;
      bar.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
      ticking = false;
    });
  }, { passive: true });

  /* ---------- snowfall ---------- */
  const canvas = document.createElement("canvas");
  canvas.className = "snow-canvas";
  canvas.setAttribute("aria-hidden", "true");
  document.body.appendChild(canvas);
  const ctx = canvas.getContext("2d");
  let flakes = [], running = false, raf = 0, W = 0, H = 0, dpr = 1;

  function size() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const target = Math.min(W < 700 ? 55 : 130, Math.round(W * H / 11000));
    while (flakes.length < target) flakes.push(makeFlake(true));
    flakes.length = target;
  }
  function makeFlake(anywhere) {
    const r = Math.random() * 2.4 + 0.8;
    return { x: Math.random() * W, y: anywhere ? Math.random() * H : -6, r,
      vy: 0.35 + r * 0.32, vx: (Math.random() - 0.5) * 0.3,
      sway: Math.random() * Math.PI * 2, o: 0.45 + Math.random() * 0.5 };
  }
  function frame() {
    ctx.clearRect(0, 0, W, H);
    for (const f of flakes) {
      f.sway += 0.012;
      f.y += f.vy; f.x += f.vx + Math.sin(f.sway) * 0.35;
      if (f.y > H + 6) Object.assign(f, makeFlake(false));
      if (f.x > W + 6) f.x = -6; else if (f.x < -6) f.x = W + 6;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255,255,255,${f.o})`;
      ctx.shadowColor = "rgba(120,140,160,0.45)"; ctx.shadowBlur = 3;
      ctx.fill();
    }
    raf = requestAnimationFrame(frame);
  }
  function startSnow() { if (running) return; running = true; canvas.style.display = ""; size(); frame(); }
  function stopSnow() { running = false; cancelAnimationFrame(raf); ctx.clearRect(0, 0, W, H); canvas.style.display = "none"; }

  const toggle = document.createElement("button");
  toggle.type = "button";
  toggle.className = "snow-toggle";
  toggle.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M12 2v20M4.9 6.5l14.2 11M19.1 6.5l-14.2 11M9.5 3.5 12 6l2.5-2.5M9.5 20.5 12 18l2.5 2.5"/></svg><span></span>';
  document.body.appendChild(toggle);
  function setSnow(on) {
    toggle.setAttribute("aria-pressed", String(on));
    toggle.querySelector("span").textContent = on ? "Snow on" : "Snow off";
    store.set("lumiliv_snow", on ? "on" : "off");
    on ? startSnow() : stopSnow();
  }
  toggle.addEventListener("click", () => setSnow(toggle.getAttribute("aria-pressed") !== "true"));
  const pref = store.get("lumiliv_snow");
  setSnow(pref ? pref === "on" : !reduced);
  window.addEventListener("resize", () => { if (running) size(); });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) { cancelAnimationFrame(raf); }
    else if (running) { cancelAnimationFrame(raf); frame(); }
  });

  /* ---------- header: highlight the section in view ---------- */
  const navLinks = [...document.querySelectorAll('.nav-links a[href^="#"]')];
  if (navLinks.length && "IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        navLinks.forEach((a) => a.classList.toggle("nav-pill--active", a.getAttribute("href") === "#" + en.target.id));
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    navLinks.forEach((a) => { const t = document.querySelector(a.getAttribute("href")); if (t) io.observe(t); });
  }

  /* ---------- button press: ripple from the tap point ---------- */
  const pressSel = ".btn-primary, .nav-cta, .nav-pill, .btn-outline, .btn-fill, .xmas-ask, .bento-pill, .bento-badge, .gallery-filters button, .snow-toggle, .lb-btn, .newsletter-form button";
  document.addEventListener("pointerdown", (e) => {
    const btn = e.target.closest(pressSel);
    if (!btn || reduced) return;
    const r = btn.getBoundingClientRect();
    const dot = document.createElement("span");
    dot.className = "press-ripple";
    dot.style.left = (e.clientX - r.left) + "px";
    dot.style.top = (e.clientY - r.top) + "px";
    btn.appendChild(dot);
    setTimeout(() => dot.remove(), 650);
  });

  /* ---------- hero collage: each card swaps its photo every 3s ---------- */
  function initHeroCollage() {
    const slots = ["hero-slides-main", "hero-slides-a", "hero-slides-b"]
      .map((id) => document.getElementById(id)).filter(Boolean);
    if (!slots.length) return;
    const dots = document.getElementById("hero-dots");
    const main = document.getElementById("hero-slides-main");
    function paintDots(i, n) {
      if (!dots) return;
      if (dots.children.length !== n) dots.innerHTML = "<i></i>".repeat(n);
      [...dots.children].forEach((d, k) => { d.classList.remove("on"); if (k === i) { void d.offsetWidth; d.classList.add("on"); } });
    }
    slots.forEach((slot, n) => {
      const imgs = [...slot.querySelectorAll(".bento-img")];
      if (imgs.length < 2) return;
      let i = 0;
      if (slot === main) paintDots(0, imgs.length);
      if (reduced) return;
      function next() {
        if (document.hidden) return;
        imgs.forEach((im) => im.classList.remove("was-active"));
        imgs[i].classList.remove("is-active"); imgs[i].classList.add("was-active");
        i = (i + 1) % imgs.length;
        imgs[i].classList.add("is-active");
        if (slot === main) paintDots(i, imgs.length);
      }
      // stagger the three cards so they never change at the same moment
      setTimeout(() => { next(); setInterval(next, 3000); }, 3000 + n * 1000);
    });
    // the #Leather / #Acrylic tiles also filter the gallery
    document.querySelectorAll("[data-filter-link]").forEach((a) => {
      a.addEventListener("click", () => {
        const b = document.querySelector(`#gallery-filters button[data-filter="${a.dataset.filterLink}"]`);
        if (b) setTimeout(() => b.click(), 350);
      });
    });
  }

  /* ---------- baubles: click/tap to swing ---------- */
  document.querySelectorAll(".bauble").forEach((b) => {
    b.addEventListener("pointerenter", swing);
    b.addEventListener("click", swing);
    function swing() {
      b.classList.remove("is-swung"); void b.offsetWidth; b.classList.add("is-swung");
    }
  });

  /* ---------- everything that needs rendered content ---------- */
  function onContent() {
    const data = window.LUMI_CONTENT || {};
    const waNum = (data.contact && data.contact.whatsappNumber) || "919292623331";
    const waLink = (text) => `https://wa.me/${waNum}?text=${encodeURIComponent(text)}`;

    // floating WhatsApp button
    if (!document.querySelector(".wa-float")) {
      const wa = document.createElement("a");
      wa.className = "wa-float";
      wa.href = waLink("Hi Lumi Liv! I'd like to ask about a custom piece.");
      wa.target = "_blank"; wa.rel = "noopener";
      wa.setAttribute("aria-label", "Chat with Lumi Liv on WhatsApp");
      wa.innerHTML = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2c-1.5 0-3-.4-4.3-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.9c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.4.1-.7.3-.2.3-.9.9-.9 2.2s.9 2.5 1 2.7c.1.2 1.8 2.8 4.4 3.9 1.6.7 2.3.8 3.1.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.3-.3-.4-.5-.5z"/></svg>';
      document.body.appendChild(wa);
    }

    // "Ask about this" links on the Christmas Edit
    document.querySelectorAll("[data-ask]").forEach((a) => {
      a.href = waLink(`Hi Lumi Liv! I'm interested in the ${a.dataset.ask}. Could you tell me more?`);
    });

    initHeroCollage();
    initGallery(waLink);
    initTilt();
    initMotion();
  }

  /* ---------- gallery filters + lightbox ---------- */
  function initGallery(waLink) {
    const grid = document.getElementById("gallery-grid");
    if (!grid) return;
    const tiles = () => [...grid.querySelectorAll(".gallery-tile")].filter((t) => !t.classList.contains("is-hidden") && t.querySelector("img"));

    const filters = document.getElementById("gallery-filters");
    if (filters) {
      const cats = new Set([...grid.querySelectorAll(".gallery-tile")].map((t) => t.dataset.cat).filter(Boolean));
      filters.querySelectorAll("button[data-filter]").forEach((btn) => {
        if (btn.dataset.filter !== "all" && !cats.has(btn.dataset.filter)) btn.remove();
      });
      if (cats.size < 2) filters.style.display = "none";
      filters.addEventListener("click", (e) => {
        const btn = e.target.closest("button[data-filter]");
        if (!btn) return;
        filters.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
        const f = btn.dataset.filter;
        grid.querySelectorAll(".gallery-tile").forEach((t) => {
          t.classList.toggle("is-hidden", f !== "all" && t.dataset.cat !== f);
        });
        if (window.gsap) gsap.fromTo(tiles(), { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: .5, stagger: .04, ease: "power2.out", overwrite: true });
        if (window.ScrollTrigger) ScrollTrigger.refresh();
      });
    }

    const lb = document.createElement("div");
    lb.className = "lightbox";
    lb.setAttribute("role", "dialog");
    lb.setAttribute("aria-modal", "true");
    lb.setAttribute("aria-label", "Product photo");
    lb.innerHTML = `<button class="lb-btn lb-close" aria-label="Close">&times;</button>
      <button class="lb-btn lb-prev" aria-label="Previous photo">&#8249;</button>
      <button class="lb-btn lb-next" aria-label="Next photo">&#8250;</button>
      <figure><img alt=""><figcaption><strong></strong><a class="xmas-ask" target="_blank" rel="noopener">Ask about this <span>&rarr;</span></a></figcaption></figure>`;
    document.body.appendChild(lb);
    const lbImg = lb.querySelector("img"), lbTitle = lb.querySelector("strong"), lbAsk = lb.querySelector(".xmas-ask");
    let idx = 0, lastFocus = null;

    function show(i) {
      const list = tiles(); if (!list.length) return;
      idx = (i + list.length) % list.length;
      const img = list[idx].querySelector("img");
      lbImg.src = img.src; lbImg.alt = img.alt;
      lbTitle.textContent = img.alt;
      lbAsk.href = waLink(`Hi Lumi Liv! I saw the ${img.alt} on your website. Could you tell me more?`);
    }
    function open(tile) {
      lastFocus = document.activeElement;
      show(tiles().indexOf(tile));
      lb.classList.add("is-open");
      document.body.style.overflow = "hidden";
      lb.querySelector(".lb-close").focus();
    }
    function close() {
      lb.classList.remove("is-open");
      document.body.style.overflow = "";
      if (lastFocus) lastFocus.focus();
    }
    grid.addEventListener("click", (e) => { const t = e.target.closest(".gallery-tile"); if (t && t.querySelector("img")) open(t); });
    grid.addEventListener("keydown", (e) => {
      const t = e.target.closest(".gallery-tile");
      if (t && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); open(t); }
    });
    lb.querySelector(".lb-close").addEventListener("click", close);
    lb.querySelector(".lb-prev").addEventListener("click", () => show(idx - 1));
    lb.querySelector(".lb-next").addEventListener("click", () => show(idx + 1));
    lb.addEventListener("click", (e) => { if (e.target === lb) close(); });
    document.addEventListener("keydown", (e) => {
      if (!lb.classList.contains("is-open")) return;
      if (e.key === "Escape") close();
      if (e.key === "ArrowLeft") show(idx - 1);
      if (e.key === "ArrowRight") show(idx + 1);
    });
    let sx = null;
    lb.addEventListener("touchstart", (e) => { sx = e.touches[0].clientX; }, { passive: true });
    lb.addEventListener("touchend", (e) => {
      if (sx === null) return;
      const dx = e.changedTouches[0].clientX - sx;
      if (Math.abs(dx) > 50) show(idx + (dx < 0 ? 1 : -1));
      sx = null;
    });
  }

  /* ---------- 3D tilt on the wavy cutouts (mouse only) ---------- */
  function initTilt() {
    if (reduced || !window.matchMedia("(hover: hover)").matches) return;
    document.querySelectorAll(".xmas-cut-wrap").forEach((el) => {
      el.addEventListener("pointermove", (e) => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        el.style.transform = `rotateY(${x * 14}deg) rotateX(${-y * 14}deg) translateY(-6px)`;
      });
      el.addEventListener("pointerleave", () => { el.style.transform = ""; });
    });
  }

  /* ---------- extra scroll motion ---------- */
  function initMotion() {
    if (reduced || !window.gsap || !window.ScrollTrigger) return;
    try {
      gsap.registerPlugin(ScrollTrigger);
      const cards = gsap.utils.toArray(".xmas-card");
      if (cards.length) {
        gsap.fromTo(cards, { opacity: 0, y: 60, scale: .9 }, {
          opacity: 1, y: 0, scale: 1, duration: 1, ease: "back.out(1.4)", stagger: .1,
          scrollTrigger: { trigger: ".xmas-grid", start: "top 80%" }
        });
        cards.forEach((c, i) => {
          gsap.to(c.querySelector(".xmas-cut img"), {
            yPercent: i % 2 ? -6 : 6, ease: "none",
            scrollTrigger: { trigger: c, start: "top bottom", end: "bottom top", scrub: true }
          });
        });
      }
      gsap.utils.toArray(".xmas-sprig").forEach((s) => {
        gsap.fromTo(s, { rotate: "-=25", opacity: 0 }, { rotate: "+=25", opacity: .9, duration: 1.2, ease: "power2.out",
          scrollTrigger: { trigger: s, start: "top 90%" } });
      });
      const occ = gsap.utils.toArray(".occasion-item");
      if (occ.length) gsap.fromTo(occ, { opacity: 0, y: 40, rotate: -6 }, {
        opacity: 1, y: 0, rotate: 0, duration: .8, ease: "back.out(1.6)", stagger: .08,
        scrollTrigger: { trigger: ".occasions-row", start: "top 85%" }
      });
      gsap.utils.toArray(".section-heading, .xmas-edit h2").forEach((h) => {
        gsap.fromTo(h, { letterSpacing: "0.06em" }, { letterSpacing: "-0.01em", ease: "none",
          scrollTrigger: { trigger: h, start: "top 95%", end: "top 55%", scrub: true } });
      });
      ScrollTrigger.refresh();
    } catch (err) { console.error("Christmas motion skipped:", err); }
  }

  if (document.getElementById("gallery-grid") || document.querySelector(".xmas-edit")) {
    if (window.LUMI_CONTENT) onContent();
    else document.addEventListener("lumiliv:content-ready", onContent, { once: true });
  } else {
    window.addEventListener("load", onContent, { once: true });
  }
})();
