/* newyear.js: seasonal layer shared by every page:
   gold confetti (with an on/off toggle), fireworks, midnight clock, countdown,
   wish engraver, hidden stars, scroll progress, floating WhatsApp,
   gallery filters + lightbox, card tilt and extra scroll motion.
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

  /* ---------- the sky: gold confetti + fireworks on one canvas ---------- */
  const canvas = document.createElement("canvas");
  canvas.className = "spark-canvas";
  canvas.setAttribute("aria-hidden", "true");
  document.body.appendChild(canvas);
  const ctx = canvas.getContext("2d");
  const FOIL = ["#C9A23F", "#E6CB82", "#B58F32", "#D9603F", "#17213F"];
  const BURST = ["#E6B93A", "#D9603F", "#4C66B8", "#C9A23F", "#F0D48A"];
  let foil = [], sparks = [], sparkleOn = false, raf = 0, last = 0, W = 0, H = 0;

  function size() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const target = sparkleOn ? Math.min(W < 700 ? 22 : 52, Math.round(W * H / 22000)) : 0;
    while (foil.length < target) foil.push(makeFoil(true));
    foil.length = target;
  }
  function makeFoil(anywhere) {
    return { x: Math.random() * W, y: anywhere ? Math.random() * H : -10,
      w: 3 + Math.random() * 4, h: 5 + Math.random() * 6, vy: 0.35 + Math.random() * 0.6,
      sway: Math.random() * 6.28, a: Math.random() * 6.28, va: (Math.random() - 0.5) * 0.05,
      flip: Math.random() * 6.28, c: FOIL[Math.floor(Math.random() * FOIL.length)] };
  }
  function frame(now) {
    const dt = Math.min((now - last) / 16.7, 3) || 1; last = now;
    ctx.clearRect(0, 0, W, H);
    for (const f of foil) {
      f.sway += 0.012 * dt; f.flip += 0.045 * dt; f.a += f.va * dt;
      f.y += f.vy * dt; f.x += Math.sin(f.sway) * 0.4 * dt;
      if (f.y > H + 12) Object.assign(f, makeFoil(false));
      ctx.save();
      ctx.translate(f.x, f.y); ctx.rotate(f.a); ctx.scale(1, Math.cos(f.flip));
      ctx.globalAlpha = 0.8; ctx.fillStyle = f.c;
      ctx.fillRect(-f.w / 2, -f.h / 2, f.w, f.h);
      ctx.restore();
    }
    for (const s of sparks) {
      s.delay -= dt; if (s.delay > 0) continue;
      s.life -= s.fade * dt;
      const drag = Math.pow(s.text ? 0.99 : 0.965, dt);
      s.vx *= drag; s.vy = s.vy * drag + (s.text ? 0.09 : 0.05) * dt;
      const px = s.x, py = s.y;
      s.x += s.vx * dt; s.y += s.vy * dt;
      ctx.globalAlpha = Math.max(0, Math.min(1, s.life * 1.6));
      if (s.text) {
        ctx.fillStyle = s.c; ctx.font = `700 ${s.r}px Merriweather, serif`; ctx.fillText(s.text, s.x, s.y);
      } else {
        ctx.strokeStyle = s.c; ctx.lineWidth = s.r; ctx.lineCap = "round";
        ctx.beginPath(); ctx.moveTo(px - s.vx * 1.5, py - s.vy * 1.5); ctx.lineTo(s.x, s.y); ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
    sparks = sparks.filter((s) => s.life > 0 && s.y < H + 60);
    if (sparkleOn || sparks.length) raf = requestAnimationFrame(frame);
    else { raf = 0; ctx.clearRect(0, 0, W, H); }
  }
  function wake() { if (!raf && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); } }

  // one firework, bursting at x,y (in screen pixels)
  function burst(x, y, delay, n) {
    if (reduced) return;
    const c1 = BURST[Math.floor(Math.random() * BURST.length)], c2 = BURST[Math.floor(Math.random() * BURST.length)];
    const count = n || (W < 700 ? 46 : 74), power = W < 700 ? 5 : 7;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * 6.283, v = power * (0.45 + Math.random() * 0.75);
      sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, delay: delay || 0,
        life: 1, fade: 0.011 + Math.random() * 0.008, r: 1.6 + Math.random() * 1.6, c: i % 3 ? c1 : c2 });
    }
    wake();
  }
  function fireworks(n) {
    for (let i = 0; i < n; i++) burst(W * (0.12 + Math.random() * 0.76), H * (0.14 + Math.random() * 0.42), i * 20);
  }
  // a shower of 2027s
  function show2027(waves) {
    if (reduced) return;
    const n = (W < 700 ? 9 : 18) * waves;
    for (let i = 0; i < n; i++) {
      sparks.push({ text: "2027", x: Math.random() * W - 30, y: -20, vx: (Math.random() - 0.5) * 1.5, vy: 1 + Math.random() * 3,
        delay: Math.random() * 60, life: 2.4, fade: 0.012, r: 18 + Math.random() * 30, c: BURST[i % BURST.length] });
    }
    wake();
  }

  const toggle = document.createElement("button");
  toggle.type = "button";
  toggle.className = "spark-toggle";
  toggle.setAttribute("aria-label", "Falling confetti");
  toggle.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 3l1.9 5.6L18.500 10.500l-5.600 1.900L11 18l-1.900-5.600L3.500 10.500l5.600-1.900zM19 15.500v5M16.500 18h5"/></svg><span></span>';
  document.body.appendChild(toggle);
  function setSparkle(on) {
    sparkleOn = on;
    toggle.setAttribute("aria-pressed", String(on));
    toggle.querySelector("span").textContent = on ? "Confetti on" : "Confetti off";
    size(); wake();
  }
  toggle.addEventListener("click", () => {
    setSparkle(!sparkleOn);
    store.set("lumiliv_confetti", sparkleOn ? "on" : "off");
  });
  const pref = store.get("lumiliv_confetti");
  setSparkle(pref ? pref === "on" : !reduced);
  window.addEventListener("resize", size);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) { cancelAnimationFrame(raf); raf = 0; }
    else if (sparkleOn || sparks.length) wake();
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
  const pressSel = ".btn-primary, .nav-cta, .nav-pill, .btn-outline, .btn-fill, .ny-ask, .bento-pill, .gallery-filters button, .newsletter-form button";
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
      setTimeout(() => { next(); setInterval(next, 5000); }, 5000 + n * 1600);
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

  /* ---------- toast ---------- */
  const toastEl = document.createElement("div");
  toastEl.className = "ny-toast";
  toastEl.setAttribute("role", "status");
  document.body.appendChild(toastEl);
  let toastTimer = 0;
  function toast(title, text) {
    toastEl.innerHTML = "<strong></strong><span></span>";
    toastEl.firstChild.textContent = title;
    toastEl.lastChild.textContent = text;
    toastEl.classList.add("is-on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("is-on"), 5000);
  }

  /* ---------- midnight clock: shows the real time, tap to spin it to 12 ---------- */
  const NEW_YEAR = new Date(2027, 0, 1).getTime(); // midnight on the visitor's own clock
  const clocks = [...document.querySelectorAll("[data-ny-clock]")].map((host) => {
    let ticks = "";
    for (let i = 0; i < 12; i++) {
      ticks += `<line x1="50" y1="${i % 3 ? 11 : 9}" x2="50" y2="${i % 3 ? 14 : 17}" stroke="#E6CB82" stroke-width="${i % 3 ? 1.2 : 2.4}" transform="rotate(${i * 30} 50 50)"/>`;
    }
    host.innerHTML = `<svg class="ny-clock-svg" viewBox="0 0 100 100" aria-hidden="true">
      <circle cx="50" cy="50" r="48" fill="#C9A23F"/><circle cx="50" cy="50" r="44.500" fill="#0E152B"/>${ticks}
      <line class="hand" data-h x1="50" y1="54" x2="50" y2="29" stroke="#FFFDF8" stroke-width="4" stroke-linecap="round"/>
      <line class="hand" data-m x1="50" y1="56" x2="50" y2="17" stroke="#FFFDF8" stroke-width="2.400" stroke-linecap="round"/>
      <circle cx="50" cy="50" r="3.600" fill="#D9603F"/></svg>`;
    const svg = host.firstElementChild, hh = svg.querySelector("[data-h]"), mh = svg.querySelector("[data-m]");
    const clock = { busy: false, set() {
      if (clock.busy) return;
      const d = new Date(), m = d.getMinutes();
      hh.style.transform = `rotate(${(d.getHours() % 12) * 30 + m / 2}deg)`;
      mh.style.transform = `rotate(${m * 6}deg)`;
    } };
    host.addEventListener("click", () => {
      if (clock.busy) return;
      clock.busy = true;
      svg.classList.add("is-spinning");
      hh.style.transform = "rotate(360deg)";
      mh.style.transform = "rotate(1440deg)";
      setTimeout(() => {
        fireworks(5);
        toast("It's midnight somewhere!", "Happy New Year from all of us at Lumi Liv.");
      }, reduced ? 0 : 2250);
      setTimeout(() => { clock.busy = false; clock.set(); }, 5000);
      setTimeout(() => svg.classList.remove("is-spinning"), 7300);
    });
    clock.set();
    return clock;
  });

  /* ---------- easter egg: type 2027 anywhere ---------- */
  let typed = "";
  document.addEventListener("keydown", (e) => {
    if (e.target.closest && e.target.closest("input, textarea")) return;
    typed = (typed + e.key).slice(-4);
    if (typed === "2027") { typed = ""; show2027(3); fireworks(3); toast("You typed the magic number.", "2027 of them, roughly."); }
  });

  function initNewYear(data) {
    const ny = data.newYear || {};

    /* countdown, then the wish once it is 2027 */
    const eyebrow = document.getElementById("hero-eyebrow");
    const heading = document.getElementById("ny-heading");
    const count = document.getElementById("ny-count");
    const pad = (n) => String(n).padStart(2, "0");
    let was = null, timer = 0;
    function tick() {
      const left = Math.max(0, Math.ceil((NEW_YEAR - Date.now()) / 1000));
      const before = left > 0;
      const h = Math.floor(left / 3600), m = Math.floor(left / 60) % 60, s = left % 60;
      if (before && count) {
        count.querySelector('[data-u="h"]').textContent = pad(h);
        count.querySelector('[data-u="m"]').textContent = pad(m);
        count.querySelector('[data-u="s"]').textContent = pad(s);
      }
      if (eyebrow) {
        const text = before ? `2027 in ${pad(h)}:${pad(m)}:${pad(s)}` : "Happy New Year 2027";
        if (eyebrow.textContent !== text) eyebrow.textContent = text;
      }
      if (before !== was) {
        if (count) count.hidden = !before;
        if (heading) { heading.style.whiteSpace = "pre-line"; heading.textContent = (before && ny.headingBefore) || ny.heading || "Happy New Year 2027."; }
        if (was === true) { // the page was open at midnight
          fireworks(14); show2027(2);
          toast("Happy New Year 2027!", "You were here at midnight. That's lucky.");
        }
        was = before;
        if (!before) clearInterval(timer);
      }
    }
    timer = setInterval(tick, 1000);
    tick();
    setInterval(() => clocks.forEach((c) => c.set()), 5000);

    initWishes(ny);
    initStars(data);
  }

  /* ---------- wish engraver ---------- */
  function initWishes(ny) {
    const form = document.getElementById("ny-wish-form");
    const plate = document.getElementById("ny-plate");
    if (!form || !plate) return;
    const GREET = {
      en: "Happy New Year", ml: "പുതുവത്സരാശംസകൾ",
      hi: "नव वर्ष की शुभकामनाएँ", ar: "سنة جديدة سعيدة"
    };
    const wishes = ny.wishes && ny.wishes.length ? ny.wishes : ["May this year fit you perfectly, as if it were made to order."];
    const input = document.getElementById("ny-name"), send = document.getElementById("ny-send");
    const langBtns = [...document.querySelectorAll("#ny-langs button")];
    const lines = ["greet", "name", "wish"].map((k) => plate.querySelector(".ny-line-" + k));
    // names only: letters, marks, spaces and . ' - in any script
    const clean = (s) => String(s || "").replace(/[^\p{L}\p{M}\s.'\-\u200c\u200d]/gu, "").replace(/\s+/g, " ").trim().slice(0, 24);

    const q = new URLSearchParams(location.search);
    const shared = clean(q.get("wish"));
    let lang = GREET[q.get("l")] ? q.get("l") : "en";
    let n = Math.abs(parseInt(q.get("w"), 10) || 0) % wishes.length;
    let run = 0;

    function updateSend() {
      const name = clean(input.value);
      const link = `https://lumiliv.co.in/?wish=${encodeURIComponent(name)}&l=${lang}&w=${n}#wishes`;
      const text = `${GREET[lang]}${name ? ", " + name : ""}! ${wishes[n]}\n\nSee it engraved: ${link}`;
      send.href = "https://wa.me/?text=" + encodeURIComponent(text);
    }
    async function engrave() {
      const id = ++run, name = clean(input.value);
      const texts = [GREET[lang], name, wishes[n]];
      updateSend();
      const spans = lines.map((line, i) => {
        line.textContent = "";
        if (!texts[i]) return null;
        const sp = document.createElement("span");
        sp.textContent = texts[i];
        if (i === 0) { sp.lang = lang; sp.dir = lang === "ar" ? "rtl" : "ltr"; } else sp.dir = "auto";
        line.appendChild(sp);
        return sp;
      });
      if (reduced || !plate.animate) return;
      spans.forEach((sp) => { if (sp) sp.style.clipPath = "inset(-10% 100% -10% 0)"; });
      for (let i = 0; i < spans.length; i++) {
        const sp = spans[i];
        if (!sp) continue;
        const rtl = sp.dir === "rtl";
        const opts = { duration: i === 2 ? 1500 : 1000, easing: "linear" };
        const laser = document.createElement("i");
        laser.className = "ny-laser";
        lines[i].appendChild(laser);
        const w = sp.offsetWidth, from = sp.offsetLeft;
        laser.animate([{ transform: `translateX(${from + (rtl ? w : 0)}px)` }, { transform: `translateX(${from + (rtl ? 0 : w)}px)` }], { ...opts, fill: "forwards" });
        const a = sp.animate([{ clipPath: rtl ? "inset(-10% 0 -10% 100%)" : "inset(-10% 100% -10% 0)" }, { clipPath: "inset(-10% 0 -10% 0)" }], opts);
        try { await a.finished; } catch (e) { return; }
        if (id !== run) return;
        sp.style.clipPath = "";
        laser.remove();
      }
      const r = plate.getBoundingClientRect();
      if (r.top < innerHeight && r.bottom > 0) burst(r.left + r.width / 2, Math.max(60, r.top), 0, 40);
    }

    input.value = shared;
    langBtns.forEach((b) => {
      b.setAttribute("aria-pressed", String(b.dataset.lang === lang));
      b.addEventListener("click", () => {
        lang = b.dataset.lang;
        langBtns.forEach((o) => o.setAttribute("aria-pressed", String(o === b)));
        engrave();
      });
    });
    input.addEventListener("input", updateSend);
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      n = (n + 1) % wishes.length;
      input.blur(); // closes the phone keyboard so the plate is visible
      engrave();
      const r = plate.getBoundingClientRect();
      if (r.top < 70 || r.bottom > innerHeight) plate.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "center" });
    });
    updateSend();

    if (shared) { // opened from a wish someone sent
      setTimeout(() => {
        plate.scrollIntoView({ behavior: "auto", block: "center" });
        engrave();
        fireworks(3);
      }, 900);
    } else if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver((en) => {
        if (en.some((x) => x.isIntersecting)) { io.disconnect(); if (!run) engrave(); }
      }, { threshold: 0.4 });
      io.observe(plate);
    } else engrave();
  }

  /* ---------- easter egg: five hidden stars ---------- */
  function initStars(data) {
    const stars = [...document.querySelectorAll(".ny-star")];
    if (!stars.length) return;
    const KEY = "lumiliv_stars_2027";
    const found = new Set((store.get(KEY) || "").split(",").filter((id) => stars.some((s) => s.dataset.star === id)));
    const notes = [
      "May your tea always be the right temperature.",
      "May you find a parking spot on the first try.",
      "May your phone never sit at 1% again.",
      "May every parcel arrive a day early.",
      "May your resolutions last past February."
    ];
    const paint = (s) => { s.classList.add("is-found"); s.setAttribute("aria-label", "Star found"); };
    stars.forEach((s) => {
      if (found.has(s.dataset.star)) paint(s);
      s.addEventListener("click", () => {
        const isNew = !found.has(s.dataset.star);
        found.add(s.dataset.star);
        store.set(KEY, [...found].join(","));
        paint(s);
        const r = s.getBoundingClientRect();
        burst(r.left + r.width / 2, r.top + r.height / 2, 0, 30);
        if (found.size === stars.length) { finale(); return; }
        toast(isNew ? `Star ${found.size} of ${stars.length}` : "You already have this one",
          isNew ? notes[(+s.dataset.star - 1) % notes.length] : `${stars.length - found.size} still hiding.`);
      });
    });

    let dlg = null;
    function finale() {
      fireworks(8);
      if (!dlg) {
        const num = (data.contact && data.contact.whatsappNumber) || "919292623331";
        dlg = document.createElement("dialog");
        dlg.className = "ny-finale";
        dlg.setAttribute("aria-labelledby", "ny-finale-h");
        dlg.innerHTML = `<div class="stars">${stars[0].innerHTML.repeat(stars.length)}</div>
          <h2 id="ny-finale-h">You found all five!</h2>
          <p>That takes a sharp eye and a steady hand. You'd do well in our workshop. We hope 2027 is just as good at finding you.</p>
          <div class="ny-actions"><a class="ny-go" target="_blank" rel="noopener">Tell us on WhatsApp</a><button type="button" class="ny-send" style="background:none">Close</button></div>`;
        dlg.querySelector("a").href = `https://wa.me/${num}?text=${encodeURIComponent("Happy New Year, Lumi Liv! I found all five hidden stars on your website.")}`;
        dlg.querySelector("button").addEventListener("click", () => dlg.close());
        dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });
        document.body.appendChild(dlg);
      }
      if (dlg.showModal && !dlg.open) dlg.showModal();
    }
  }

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

    // "Ask about this" links on the New Year gifts
    document.querySelectorAll("[data-ask]").forEach((a) => {
      a.href = waLink(`Hi Lumi Liv! I'm interested in the ${a.dataset.ask}. Could you tell me more?`);
    });

    initNewYear(data);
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
      <figure><img alt=""><figcaption><strong></strong><a class="ny-ask" target="_blank" rel="noopener">Ask about this <span>&rarr;</span></a></figcaption></figure>`;
    document.body.appendChild(lb);
    const lbImg = lb.querySelector("img"), lbTitle = lb.querySelector("strong"), lbAsk = lb.querySelector(".ny-ask");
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
      if (/2027/.test(lbImg.alt)) setTimeout(() => show2027(2), 350); // easter egg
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
    document.querySelectorAll(".ny-cut-wrap").forEach((el) => {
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
      const cards = gsap.utils.toArray(".ny-card");
      if (cards.length) {
        gsap.fromTo(cards, { opacity: 0, y: 60, scale: .9 }, {
          opacity: 1, y: 0, scale: 1, duration: 1, ease: "back.out(1.4)", stagger: .1,
          scrollTrigger: { trigger: ".ny-grid", start: "top 80%" }
        });
        cards.forEach((c, i) => {
          gsap.to(c.querySelector(".ny-cut img"), {
            yPercent: i % 2 ? -6 : 6, ease: "none",
            scrollTrigger: { trigger: c, start: "top bottom", end: "bottom top", scrub: true }
          });
        });
      }
      const occ = gsap.utils.toArray(".occasion-item");
      if (occ.length) gsap.fromTo(occ, { opacity: 0, y: 40, rotate: -6 }, {
        opacity: 1, y: 0, rotate: 0, duration: .8, ease: "back.out(1.6)", stagger: .08,
        scrollTrigger: { trigger: ".occasions-row", start: "top 85%" }
      });
      gsap.utils.toArray(".section-heading, .ny-season h2").forEach((h) => {
        gsap.fromTo(h, { letterSpacing: "0.06em" }, { letterSpacing: "-0.01em", ease: "none",
          scrollTrigger: { trigger: h, start: "top 95%", end: "top 55%", scrub: true } });
      });
      ScrollTrigger.refresh();
    } catch (err) { console.error("New Year motion skipped:", err); }
  }

  if (document.getElementById("gallery-grid") || document.querySelector(".ny-season")) {
    if (window.LUMI_CONTENT) onContent();
    else document.addEventListener("lumiliv:content-ready", onContent, { once: true });
  } else {
    window.addEventListener("load", onContent, { once: true });
  }
})();
