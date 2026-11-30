(() => {
  "use strict";

  const root = document.documentElement;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (selector, context = document) => context.querySelector(selector);
  const $$ = (selector, context = document) => Array.from(context.querySelectorAll(selector));
  let activeProjectTransition = null;
  let activeThemeTransition = null;
  let requestedProject = null;
  let requestedTheme = root.dataset.theme === "dark" ? "dark" : "light";
  window.__SATYA_PORTFOLIO_BUILD__ = "20260715.14";
  document.body.classList.add("ready");

  const header = $("#siteHeader");
  const progress = $("#scrollProgress");
  const megaName = $(".mega-name");

  function updateScroll() {
    const scrollable = document.documentElement.scrollHeight - window.innerHeight;
    const ratio = scrollable > 0 ? window.scrollY / scrollable : 0;
    if (progress) progress.style.width = `${ratio * 100}%`;
    if (header) header.classList.toggle("scrolled", window.scrollY > 20);
    if (megaName && !reduceMotion) {
      const r = megaName.getBoundingClientRect();
      if (r.top < window.innerHeight && r.bottom > 0) {
        megaName.style.translate = `${(0.5 - (window.innerHeight - r.top) / (window.innerHeight + r.height)) * 16}%`;
      }
    }
  }

  window.addEventListener("scroll", updateScroll, { passive: true });
  updateScroll();

  const themeToggle = $("#themeToggle");
  let themeIconTimeout = 0;

  function setTheme(nextTheme) {
    requestedTheme = nextTheme;
    root.dataset.theme = nextTheme;
    try { localStorage.setItem("theme", nextTheme); } catch (e) {}

    if (themeToggle) {
      const opposite = nextTheme === "dark" ? "light" : "dark";
      themeToggle.setAttribute("aria-label", `Switch to ${opposite} theme`);
      if (!reduceMotion) {
        window.clearTimeout(themeIconTimeout);
        themeToggle.classList.add("is-calibrating");
        themeIconTimeout = window.setTimeout(() => {
          themeToggle.classList.remove("is-calibrating");
        }, 240);
      }
    }
  }

  if (themeToggle) {
    const currentTheme = root.dataset.theme === "dark" ? "dark" : "light";
    themeToggle.setAttribute(
      "aria-label",
      `Switch to ${currentTheme === "dark" ? "light" : "dark"} theme`
    );

    themeToggle.addEventListener("click", () => {
      const nextTheme = requestedTheme === "dark" ? "light" : "dark";
      requestedTheme = nextTheme;
      const bounds = themeToggle.getBoundingClientRect();

      root.style.setProperty("--theme-x", `${bounds.left + bounds.width / 2}px`);
      root.style.setProperty("--theme-y", `${bounds.top + bounds.height / 2}px`);

      if (reduceMotion || !document.startViewTransition) {
        setTheme(requestedTheme);
        return;
      }

      activeProjectTransition?.skipTransition();
      clearProjectSnapshotNames();
      root.classList.remove(
        "project-view-transition",
        "project-view-transition--closing"
      );

      activeThemeTransition?.skipTransition();
      root.classList.add("theme-view-transition");
      const transition = document.startViewTransition(() => setTheme(requestedTheme));
      activeThemeTransition = transition;
      transition.finished
        .catch(() => {})
        .finally(() => {
          if (activeThemeTransition === transition) {
            activeThemeTransition = null;
            root.classList.remove("theme-view-transition");
          }
        });
    });
  }

  const menuButton = $("#menuButton");
  const mobileNav = $("#mobileNav");
  const trustStrip = $(".trust-strip");
  const trustPause = $("#trustPause");

  trustPause?.addEventListener("click", () => {
    const paused = trustPause.getAttribute("aria-pressed") !== "true";
    trustPause.setAttribute("aria-pressed", String(paused));
    trustPause.setAttribute("aria-label", `${paused ? "Resume" : "Pause"} affiliation strip`);
    const label = $(".trust-pause__label", trustPause);
    const icon = $(":scope > span:first-child", trustPause);
    if (label) label.textContent = paused ? "Resume" : "Pause";
    if (icon) icon.textContent = paused ? "▶" : "Ⅱ";
    trustStrip?.classList.toggle("is-user-paused", paused);
  });

  function closeMenu() {
    if (!menuButton || !mobileNav) return;
    mobileNav.hidden = true;
    menuButton.setAttribute("aria-expanded", "false");
    document.body.classList.remove("menu-open");
  }

  if (menuButton && mobileNav) {
    menuButton.addEventListener("click", () => {
      const shouldOpen = mobileNav.hidden;
      mobileNav.hidden = !shouldOpen;
      menuButton.setAttribute("aria-expanded", String(shouldOpen));
      document.body.classList.toggle("menu-open", shouldOpen);
    });
    $$("a", mobileNav).forEach(link => link.addEventListener("click", closeMenu));
  }

  const reveals = $$(".reveal");
  if (reduceMotion) {
    reveals.forEach(item => item.classList.add("visible"));
  } else {
    const revealObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("visible");
        revealObserver.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -7% 0px" });
    reveals.forEach(item => revealObserver.observe(item));
  }

  const riseItems = [];
  [".project-item", ".expertise-grid > div", ".timeline article", ".approach-grid > div"].forEach(sel => {
    $$(sel).forEach((el, i) => { el.dataset.rise = String(Math.min(i, 6)); riseItems.push(el); });
  });
  if (reduceMotion) {
    riseItems.forEach(el => el.classList.add("rise-in"));
  } else {
    const riseObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        el.style.transitionDelay = `${Number(el.dataset.rise || 0) * 75}ms`;
        el.classList.add("rise-in");
        riseObserver.unobserve(el);
      });
    }, { threshold: 0.15, rootMargin: "0px 0px -8% 0px" });
    riseItems.forEach(el => riseObserver.observe(el));
  }

  const counters = $$(".counter");
  const counterObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      const node = entry.target;
      const target = Number(node.dataset.target || 0);
      const duration = reduceMotion ? 1 : 900;
      const start = performance.now();

      function draw(now) {
        const amount = Math.min(1, (now - start) / duration);
        node.textContent = String(Math.round(target * (1 - Math.pow(1 - amount, 3))));
        if (amount < 1) requestAnimationFrame(draw);
      }

      requestAnimationFrame(draw);
      counterObserver.unobserve(node);
    });
  }, { threshold: 0.6 });
  counters.forEach(counter => counterObserver.observe(counter));

  const hero = $("#top");
  const heroSignal = $(".hero-signal");
  let heroFrame = 0;
  let heroPointer = { x: 0, y: 0 };

  if (hero && !reduceMotion && window.matchMedia("(pointer: fine)").matches) {
    hero.addEventListener("pointermove", event => {
      heroPointer = { x: event.clientX, y: event.clientY };
      if (heroFrame) return;
      heroFrame = requestAnimationFrame(() => {
        heroFrame = 0;
        const bounds = hero.getBoundingClientRect();
        const x = (heroPointer.x - bounds.left) / bounds.width - 0.5;
        const y = (heroPointer.y - bounds.top) / bounds.height - 0.5;
        hero.style.setProperty("--signal-x", `${x * 18}px`);
        hero.style.setProperty("--signal-y", `${y * 12}px`);
      });
    }, { passive: true });

    hero.addEventListener("pointerleave", () => {
      if (heroFrame) cancelAnimationFrame(heroFrame);
      heroFrame = 0;
      hero.style.setProperty("--signal-x", "0px");
      hero.style.setProperty("--signal-y", "0px");
    });
  }

  if (heroSignal && !reduceMotion) {
    const heroSignalObserver = new IntersectionObserver(([entry]) => {
      heroSignal.classList.toggle("is-paused", !entry.isIntersecting);
      hero?.classList.toggle("is-motion-paused", !entry.isIntersecting);
    }, { rootMargin: "120px 0px" });
    heroSignalObserver.observe(heroSignal);
  }

  if (!reduceMotion) {
    const ambientRegions = [$(".trust-strip"), $(".contact-section")].filter(Boolean);
    const ambientObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        entry.target.classList.toggle("is-motion-paused", !entry.isIntersecting);
      });
    }, { rootMargin: "100px 0px" });
    ambientRegions.forEach(region => ambientObserver.observe(region));
  }

  const projects = $$(".project-item");
  requestedProject = projects.find(project => project.classList.contains("open")) || null;

  function nameProjectSnapshots() {
    projects.forEach((project, index) => {
      project.style.viewTransitionName = `project-${index + 1}`;
    });
  }

  function clearProjectSnapshotNames() {
    projects.forEach(project => {
      project.style.viewTransitionName = "";
    });
  }

  function setProjectState(project, open) {
    const trigger = $(".project-trigger", project);
    const detail = $(".project-detail", project);
    const toggle = $(".project-toggle", project);
    if (!trigger || !detail || !toggle) return;

    project.getAnimations({ subtree: true }).forEach(animation => animation.cancel());
    project.classList.toggle("open", open);
    project.classList.toggle("is-entering", open);
    trigger.setAttribute("aria-expanded", String(open));
    toggle.textContent = open ? "−" : "+";
    detail.hidden = !open;
  }

  function revealProjectDetail(project) {
    const detail = $(".project-detail", project);
    if (!detail) return;

    const detailParts = $$(".project-story > div", detail);
    const architecture = $(".architecture-mini", detail);
    const architectureParts = architecture
      ? $$(":scope > span, :scope > strong, :scope > i", architecture)
      : [];
    const stack = $(".project-stack", detail);
    const targets = [
      ...detailParts,
      stack
    ].filter(Boolean);

    targets.forEach((target, index) => {
      target.animate([
        { opacity: 0, transform: "translateY(14px)" },
        { opacity: 1, transform: "translateY(0)" }
      ], {
        duration: 300,
        delay: 100 + index * 55,
        easing: "cubic-bezier(0.16, 1, 0.3, 1)",
        fill: "both"
      });
    });

    architectureParts.forEach((part, index) => {
      const isConnector = part.tagName === "I";
      part.animate([
        isConnector
          ? { opacity: 0.2, transform: "scaleX(0)" }
          : { opacity: 0, transform: "translateY(8px) scale(0.97)" },
        isConnector
          ? { opacity: 1, transform: "scaleX(1)" }
          : { opacity: 1, transform: "translateY(0) scale(1)" }
      ], {
        duration: isConnector ? 220 : 300,
        delay: 160 + index * 45,
        easing: "cubic-bezier(0.16, 1, 0.3, 1)",
        fill: "both"
      });
    });
  }

  function applyRequestedProjectState() {
    projects.forEach(project => {
      setProjectState(project, project === requestedProject);
    });
  }

  function transitionProject(project, shouldOpen) {
    activeThemeTransition?.skipTransition();
    root.classList.remove("theme-view-transition");
    activeProjectTransition?.skipTransition();

    const update = () => applyRequestedProjectState();

    if (reduceMotion) {
      update();
      project.classList.remove("is-entering");
      return;
    }

    if (!document.startViewTransition) {
      update();
      if (shouldOpen && requestedProject === project) revealProjectDetail(project);
      project.classList.remove("is-entering");
      return;
    }

    nameProjectSnapshots();
    root.classList.add("project-view-transition");
    root.classList.toggle("project-view-transition--closing", !shouldOpen);
    const transition = document.startViewTransition(update);
    activeProjectTransition = transition;

    if (shouldOpen) {
      transition.ready
        .then(() => {
          if (requestedProject === project) revealProjectDetail(project);
        })
        .catch(() => {});
    }

    transition.finished
      .catch(() => {})
      .finally(() => {
        if (activeProjectTransition !== transition) return;
        activeProjectTransition = null;
        project.classList.remove("is-entering");
        root.classList.remove(
          "project-view-transition",
          "project-view-transition--closing"
        );
        clearProjectSnapshotNames();
      });
  }

  projects.forEach(project => {
    const trigger = $(".project-trigger", project);
    if (!trigger) return;
    trigger.addEventListener("click", () => {
      const shouldOpen = requestedProject !== project;
      requestedProject = shouldOpen ? project : null;
      transitionProject(project, shouldOpen);
    });
  });

  const impact = $(".impact-section");
  const supportsScrollTimeline = CSS.supports("animation-timeline", "view()");

  if (impact && !reduceMotion && !supportsScrollTimeline) {
    const impactObserver = new IntersectionObserver(([entry], observer) => {
      if (!entry.isIntersecting) return;
      impact.classList.add("is-visible");
      observer.unobserve(impact);
    }, { threshold: 0.28 });
    impactObserver.observe(impact);
  }

  if (!reduceMotion && window.matchMedia("(pointer: fine)").matches) {
    $$(".button, .header-contact").forEach(button => {
      button.addEventListener("pointermove", event => {
        const bounds = button.getBoundingClientRect();
        const x = (event.clientX - bounds.left - bounds.width / 2) * 0.14;
        const y = (event.clientY - bounds.top - bounds.height / 2) * 0.14;
        button.style.transform = `translate(${x}px, ${y}px)`;
      });
      button.addEventListener("pointerleave", () => { button.style.transform = ""; });
    });
  }

  const portrait = $("#profileImage");
  if (portrait) {
    portrait.addEventListener("error", () => portrait.closest(".hero-portrait")?.classList.add("image-error"));
  }

  const credentialsToggle = $("#credentialsToggle");
  const secondaryCredentials = $$(".credential-secondary");
  credentialsToggle?.addEventListener("click", () => {
    const willOpen = credentialsToggle.getAttribute("aria-expanded") !== "true";
    credentialsToggle.setAttribute("aria-expanded", String(willOpen));
    secondaryCredentials.forEach(credential => { credential.hidden = !willOpen; });
    credentialsToggle.innerHTML = willOpen
      ? 'Show selected credentials <span aria-hidden="true">&minus;</span>'
      : 'Show all 9 credentials <span aria-hidden="true">+</span>';
  });

  const navLinks = $$(".desktop-nav a");
  const sections = $$("main section[id]");
  const sectionObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      navLinks.forEach(link => link.classList.toggle("active", link.hash === `#${entry.target.id}`));
    });
  }, { rootMargin: "-44% 0px -50% 0px" });
  sections.forEach(section => sectionObserver.observe(section));

  const year = $("#year");
  if (year) year.textContent = String(new Date().getFullYear());

})();
