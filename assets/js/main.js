(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = matchMedia("(hover: hover) and (pointer: fine)").matches;

  /* ---------- smooth scroll (Lenis) ---------- */
  let lenis = null;
  if (window.Lenis && !reduce) {
    lenis = new Lenis({
      duration: 1.6, // longer = slower, silkier glide
      easing: (t) => 1 - Math.pow(1 - t, 4),
      wheelMultiplier: 0.7, // each wheel notch travels less → slower scroll
      touchMultiplier: 1.2,
      smoothWheel: true,
    });
    const raf = (time) => {
      lenis.raf(time);
      requestAnimationFrame(raf);
    };
    requestAnimationFrame(raf);
  }
  // anchor links glide instead of jumping
  $$('a[href^="#"]').forEach((a) =>
    a.addEventListener("click", (e) => {
      const id = a.getAttribute("href");
      const target = id === "#" ? null : $(id);
      if (!target) return;
      e.preventDefault();
      if (lenis) lenis.scrollTo(target, { offset: id === "#top" ? 0 : -60, duration: 2.2, force: true });
      else target.scrollIntoView({ behavior: "smooth" });
    })
  );

  /* ---------- header on scroll ---------- */
  const header = $("#header");
  const onScroll = () => header.classList.toggle("scrolled", window.scrollY > window.innerHeight * 0.6);
  onScroll();

  /* ---------- menu ---------- */
  const burger = $("#burger");
  const menu = $("#menu");
  const setMenu = (open) => {
    document.body.classList.toggle("menu-open", open);
    burger.setAttribute("aria-expanded", String(open));
    menu.setAttribute("aria-hidden", String(!open));
    if (lenis) open ? lenis.stop() : lenis.start();
    else document.body.style.overflow = open ? "hidden" : "";
  };
  burger.addEventListener("click", () => setMenu(!document.body.classList.contains("menu-open")));
  $$(".menu-links a").forEach((a) => a.addEventListener("click", () => setMenu(false)));
  document.addEventListener("keydown", (e) => e.key === "Escape" && setMenu(false));

  /* ---------- reveal on scroll ---------- */
  const io = new IntersectionObserver(
    (entries) =>
      entries.forEach((en) => {
        if (en.isIntersecting) {
          en.target.classList.add("in");
          io.unobserve(en.target);
        }
      }),
    { threshold: 0.15, rootMargin: "0px 0px -6% 0px" }
  );
  $$(".reveal").forEach((el, i) => {
    el.style.transitionDelay = `${(i % 4) * 0.08}s`;
    io.observe(el);
  });

  /* ---------- parallax (eased every frame) ---------- */
  const para = $$("[data-parallax]").map((el) => ({ el, speed: parseFloat(el.dataset.parallax), cur: 0 }));
  const runParallax = () => {
    const vh = window.innerHeight;
    para.forEach((p) => {
      const r = p.el.parentElement.getBoundingClientRect();
      if (r.bottom < -300 || r.top > vh + 300) return;
      const target = (r.top + r.height / 2 - vh / 2) * p.speed;
      p.cur += (target - p.cur) * 0.12; // lerp → buttery follow
      p.el.style.transform = `translate3d(0, ${p.cur.toFixed(2)}px, 0)`;
    });
    requestAnimationFrame(runParallax);
  };
  if (!reduce) requestAnimationFrame(runParallax);
  if (lenis) lenis.on("scroll", onScroll);
  else window.addEventListener("scroll", onScroll, { passive: true });

  /* ---------- hero title follows the mouse a little ---------- */
  const hero = $(".hero");
  const heroTitle = $(".hero-title");
  if (finePointer && !reduce && hero && heroTitle) {
    let mx = 0, my = 0, cx = 0, cy = 0;
    hero.addEventListener("mousemove", (e) => {
      const r = hero.getBoundingClientRect();
      mx = (e.clientX / r.width - 0.5) * 2; // -1 … 1
      my = ((e.clientY - r.top) / r.height - 0.5) * 2;
    });
    hero.addEventListener("mouseleave", () => (mx = my = 0));
    const follow = () => {
      cx += (mx - cx) * 0.05;
      cy += (my - cy) * 0.05;
      heroTitle.style.setProperty("--mx", `${(cx * 18).toFixed(2)}px`);
      heroTitle.style.setProperty("--my", `${(cy * 10).toFixed(2)}px`);
      heroTitle.style.setProperty("--mr", `${(cx * 1.2).toFixed(3)}deg`);
      requestAnimationFrame(follow);
    };
    requestAnimationFrame(follow);
  }

  /* ---------- gentle sway on every image card ---------- */
  const swayEls = $$(".card, .m, .fac, .float, .slider, .sd-img, .sd-left, .sd-right, .exp-img");
  swayEls.forEach((el, i) => {
    el.classList.add("sway");
    el.style.setProperty("--sway-dur", `${7 + (i % 5) * 0.9}s`);
    el.style.setProperty("--sway-delay", `${-(i * 1.7) % 9}s`); // negative → each starts mid-cycle, not in sync
  });

  /* ---------- soft 3D tilt toward the cursor ---------- */
  if (finePointer && !reduce) {
    $$(".card, .m, .fac, .exp-img").forEach((el) => {
      el.classList.add("tilt");
      let tx = 0, ty = 0, cx = 0, cy = 0, running = false, hovering = false;
      const loop = () => {
        cx += (tx - cx) * 0.08;
        cy += (ty - cy) * 0.08;
        el.style.transform = `perspective(1000px) rotateX(${cy.toFixed(3)}deg) rotateY(${cx.toFixed(3)}deg)`;
        if (hovering || Math.abs(cx) > 0.01 || Math.abs(cy) > 0.01) requestAnimationFrame(loop);
        else { el.style.transform = ""; running = false; }
      };
      const start = () => { if (!running) { running = true; requestAnimationFrame(loop); } };
      el.addEventListener("mousemove", (e) => {
        const r = el.getBoundingClientRect();
        tx = ((e.clientX - r.left) / r.width - 0.5) * 6;   // max ±3deg
        ty = -((e.clientY - r.top) / r.height - 0.5) * 6;
        start();
      });
      el.addEventListener("mouseenter", () => { hovering = true; el.classList.add("is-hover"); start(); });
      el.addEventListener("mouseleave", () => { hovering = false; tx = ty = 0; el.classList.remove("is-hover"); });
    });
  }

  /* ---------- fade slider (breakfast) ---------- */
  $$("[data-slider]").forEach((slider) => {
    const key = slider.dataset.slider;
    const slides = $$(".slide", slider);
    const count = $(`[data-count="${key}"]`);
    let i = 0;
    const go = (n) => {
      slides[i].classList.remove("is-active");
      i = (n + slides.length) % slides.length;
      slides[i].classList.add("is-active");
      if (count) count.textContent = String(i + 1).padStart(2, "0");
    };
    $(`[data-slider-next="${key}"]`)?.addEventListener("click", () => go(i + 1));
    slider.addEventListener("click", () => go(i + 1));
    setInterval(() => go(i + 1), 5000);
  });

  /* ---------- stays carousel ---------- */
  const track = $("#staysTrack");
  const cards = $$(".card", track);
  const counter = $("#staysCounter b");
  let idx = 0;
  const visible = () => {
    const w = track.parentElement.clientWidth;
    const step = cards[0].offsetWidth + 24;
    return Math.max(1, Math.floor(w / step));
  };
  const maxIdx = () => Math.max(0, cards.length - visible());
  const moveTo = (n) => {
    const max = maxIdx();
    idx = n > max ? 0 : n < 0 ? max : n;
    const step = cards[0].offsetWidth + 24;
    track.style.transform = `translateX(${-idx * step}px)`;
    counter.textContent = String(idx + 1).padStart(2, "0");
  };
  $("#staysNext").addEventListener("click", () => moveTo(idx + 1));
  $("#staysPrev").addEventListener("click", () => moveTo(idx - 1));
  $("#staysCounter").addEventListener("click", () => moveTo(idx + 1));
  window.addEventListener("resize", () => moveTo(Math.min(idx, maxIdx())));
  // drag / swipe
  let startX = null;
  track.addEventListener("pointerdown", (e) => (startX = e.clientX));
  window.addEventListener("pointerup", (e) => {
    if (startX === null) return;
    const dx = e.clientX - startX;
    if (Math.abs(dx) > 50) moveTo(idx + (dx < 0 ? 1 : -1));
    startX = null;
  });

  /* ---------- experiences ---------- */
  const EXP = [
    { img: "sailboat", t: "Sunrise <br/>Sail", s: "set out at first light", c: "Daily, 05:30. A wooden sailboat, warm coffee in a flask and the bay all to yourself as the sky turns from violet to gold.", m: "Daily / Sunrise / Two Hours" },
    { img: "turtle", t: "Reef &amp; <br/>Turtles", s: "swim with the locals", c: "A short boat ride to the house reef, where green turtles graze over coral gardens in water clear enough to count the fish.", m: "Morning / Snorkel / Guided" },
    { img: "spa-steam", t: "Ocean Spa <br/>Ritual", s: "salt, steam and stillness", c: "Ninety minutes of sea-salt scrub, warm coconut oil and a steam ritual that ends with tea on the spa terrace.", m: "Spa / Ritual / 90 Minutes" },
    { img: "beach-dusk-tables", t: "Long Table <br/>Dinner", s: "the catch of the day", c: "Lanterns on the sand, a single long table and a chef's menu built around what the fishermen brought in that afternoon.", m: "Friday / Dinner / Shared" },
    { img: "bonfire", t: "Bonfire <br/>Nights", s: "stories by the fire", c: "Driftwood fire, acoustic music and grilled corn on the beach, under more stars than you knew existed.", m: "Saturday / Fire / Music" },
    { img: "dock", t: "Private Jetty <br/>Picnic", s: "a table for two", c: "A basket of chilled wine, fresh fruit and small plates, set at the end of our jetty for an afternoon above the water.", m: "Private / Couples / Afternoon" },
  ];
  const stage = $("#expStage");
  const items = $$("#expList li");
  const setExp = (n) => {
    items.forEach((li) => li.classList.toggle("is-active", +li.dataset.i === n));
    stage.classList.add("swap");
    setTimeout(() => {
      const d = EXP[n];
      $("#expImg").src = `assets/img/${d.img}.jpg`;
      $("#expTitle").innerHTML = d.t;
      $("#expScript").textContent = d.s;
      $("#expCopy").textContent = d.c;
      $("#expMeta").textContent = d.m;
      stage.classList.remove("swap");
    }, 380);
  };
  items.forEach((li) => {
    li.addEventListener("click", () => setExp(+li.dataset.i));
    li.addEventListener("mouseenter", () => !li.classList.contains("is-active") && setExp(+li.dataset.i));
  });
  // preload images
  EXP.forEach((d) => (new Image().src = `assets/img/${d.img}.jpg`));

  /* ---------- booking form ---------- */
  const form = $("#booking");
  const msg = $("#bookingMsg");
  const today = new Date().toISOString().slice(0, 10);
  form.in.min = today;
  form.out.min = today;
  form.in.addEventListener("change", () => (form.out.min = form.in.value));
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const a = new Date(form.in.value), b = new Date(form.out.value);
    const nights = Math.round((b - a) / 864e5);
    if (!(nights > 0)) {
      msg.textContent = "Please choose a check-out date after your check-in.";
      return;
    }
    msg.textContent = `Thank you — ${nights} night${nights > 1 ? "s" : ""} for ${form.guests.value} requested. Our team will be in touch shortly.`;
    form.reset();
  });
})();
