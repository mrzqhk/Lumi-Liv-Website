/* extras.js: small features shared by the home and machines pages:
   scroll progress, floating WhatsApp, gallery filters + lightbox, button press
   feedback and extra scroll motion.
   Every block is guarded so a missing element never breaks the page. */
(function () {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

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
  const pressSel = ".btn-primary, .nav-cta, .nav-pill, .btn-outline, .btn-fill, .ask-link, .gallery-filters button, .newsletter-form button";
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

    initGallery(waLink);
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
      <figure><img alt=""><figcaption><strong></strong><a class="ask-link" target="_blank" rel="noopener">Ask about this <span>&rarr;</span></a></figcaption></figure>`;
    document.body.appendChild(lb);
    const lbImg = lb.querySelector("img"), lbTitle = lb.querySelector("strong"), lbAsk = lb.querySelector(".ask-link");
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

  /* ---------- extra scroll motion ---------- */
  function initMotion() {
    if (reduced || !window.gsap || !window.ScrollTrigger) return;
    try {
      gsap.registerPlugin(ScrollTrigger);
      const occ = gsap.utils.toArray(".occasion-item");
      if (occ.length) gsap.fromTo(occ, { opacity: 0, y: 40, rotate: -6 }, {
        opacity: 1, y: 0, rotate: 0, duration: .8, ease: "back.out(1.6)", stagger: .08,
        scrollTrigger: { trigger: ".occasions-row", start: "top 85%" }
      });
      gsap.utils.toArray(".section-heading").forEach((h) => {
        gsap.fromTo(h, { letterSpacing: "0.06em" }, { letterSpacing: "-0.01em", ease: "none",
          scrollTrigger: { trigger: h, start: "top 95%", end: "top 55%", scrub: true } });
      });
      ScrollTrigger.refresh();
    } catch (err) { console.error("Scroll motion skipped:", err); }
  }

  if (document.getElementById("gallery-grid")) {
    if (window.LUMI_CONTENT) onContent();
    else document.addEventListener("lumiliv:content-ready", onContent, { once: true });
  } else {
    window.addEventListener("load", onContent, { once: true });
  }
})();
