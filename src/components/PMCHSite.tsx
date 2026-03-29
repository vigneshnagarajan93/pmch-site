"use client";

import { useEffect } from "react";
import type * as THREE from "three";

export default function PMCHSite() {
  useEffect(() => {
    /* Dynamically import browser-only libs */
    Promise.all([
      import("gsap"),
      import("gsap/ScrollTrigger"),
      import("gsap/ScrollToPlugin"),
      import("three"),
      import("lenis"),
    ]).then(([gsapMod, { ScrollTrigger }, { ScrollToPlugin }, THREE, lenisMod]) => {
      const gsap = gsapMod.gsap ?? gsapMod.default;
      const Lenis = lenisMod.default;

      gsap.registerPlugin(ScrollTrigger, ScrollToPlugin);

      /* ── Loader ── */
      const loader = document.getElementById("page-loader")!;
      const fill = document.getElementById("loader-fill")! as HTMLElement;
      const pct = document.getElementById("loader-percent")!;
      const logo = loader.querySelector(".loader-logo")!;

      gsap.to(logo, { opacity: 1, y: 0, duration: 0.6, delay: 0.1, ease: "power3.out" });

      let progress = 0;
      const interval = setInterval(() => {
        progress += Math.random() * 14;
        if (progress >= 100) { progress = 100; clearInterval(interval); }
        fill.style.width = progress + "%";
        pct.textContent = Math.round(progress) + "%";
        if (progress === 100) {
          setTimeout(() => {
            gsap.to(loader, {
              yPercent: -100, duration: 0.9, ease: "power4.inOut",
              onComplete: () => { loader.style.display = "none"; initSite(); }
            });
          }, 300);
        }
      }, 60);

      /* ── Lenis smooth scroll ── */
      function initSite() {
        const lenis = new Lenis({ lerp: 0.1 });
        lenis.on("scroll", ScrollTrigger.update);
        function raf(t: number) { lenis.raf(t); requestAnimationFrame(raf); }
        requestAnimationFrame(raf);

        /* Custom cursor */
        const dot = document.getElementById("cursor-dot")!;
        const ring = document.getElementById("cursor-ring")!;
        let mx = 0, my = 0, rx = 0, ry = 0;
        window.addEventListener("mousemove", (e) => { mx = e.clientX; my = e.clientY; });
        gsap.ticker.add(() => {
          rx += (mx - rx) * 0.15; ry += (my - ry) * 0.15;
          dot.style.left = mx + "px"; dot.style.top = my + "px";
          ring.style.left = rx + "px"; ring.style.top = ry + "px";
        });
        document.querySelectorAll("a,button,.highlight-card,.service-card,.faq-q").forEach(el => {
          el.addEventListener("mouseenter", () => document.body.classList.add("cursor-hover"));
          el.addEventListener("mouseleave", () => document.body.classList.remove("cursor-hover"));
        });

        /* Nav scroll */
        const nav = document.getElementById("main-nav")!;
        ScrollTrigger.create({
          start: "80px top",
          onEnter: () => nav.classList.add("scrolled"),
          onLeaveBack: () => nav.classList.remove("scrolled"),
        });

        /* Smooth anchor scroll */
        document.querySelectorAll<HTMLAnchorElement>("a[href^='#']").forEach(a => {
          a.addEventListener("click", e => {
            const target = document.querySelector(a.getAttribute("href")!);
            if (target) { e.preventDefault(); lenis.scrollTo(target as HTMLElement, { offset: -80 }); }
          });
        });

        /* Hero parallax */
        window.addEventListener("scroll", () => {
          const y = window.scrollY;
          const content = document.querySelector<HTMLElement>(".hero-content");
          if (content) content.style.transform = `translateY(${y * 0.25}px)`;
          const hint = document.getElementById("scroll-hint");
          if (hint) hint.style.opacity = String(Math.max(0, 1 - y / 200));
        });

        /* ── Hero Three.js ── */
        (() => {
          const canvas = document.getElementById("hero-canvas") as HTMLCanvasElement;
          const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
          renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
          renderer.setSize(innerWidth, innerHeight);
          const scene = new THREE.Scene();
          const camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.1, 100);
          camera.position.z = 5;

          scene.add(new THREE.AmbientLight(0xffffff, 0.4));
          const pt1 = new THREE.PointLight(0x0d7377, 3, 20); pt1.position.set(4, 4, 3); scene.add(pt1);
          const pt2 = new THREE.PointLight(0xc8a96e, 2, 15); pt2.position.set(-5, 2, 2); scene.add(pt2);

          const group = new THREE.Group(); scene.add(group);
          const tealMat = new THREE.MeshPhongMaterial({ color: 0x0d7377, specular: 0x14a0a5, shininess: 140, transparent: true, opacity: 0.9 });
          const goldMat = new THREE.MeshPhongMaterial({ color: 0xc8a96e, specular: 0xfff0d0, shininess: 180, transparent: true, opacity: 0.85 });
          const whiteMat = new THREE.MeshPhongMaterial({ color: 0xffffff, transparent: true, opacity: 0.08, wireframe: true });

          /* Medical cross helper — two overlapping boxes */
          const makeCross = (mat: THREE.Material, size: number) => {
            const g = new THREE.Group();
            const h = new THREE.Mesh(new THREE.BoxGeometry(size * 3, size, size * 0.6), mat);
            const v = new THREE.Mesh(new THREE.BoxGeometry(size, size * 3, size * 0.6), mat);
            g.add(h, v); return g;
          };
          /* Pill / capsule helper — cylinder + two half-spheres */
          const makePill = (mat: THREE.Material, r: number, len: number) => {
            const g = new THREE.Group();
            g.add(new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 32), mat));
            const capGeo = new THREE.SphereGeometry(r, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2);
            const capT = new THREE.Mesh(capGeo, mat); capT.position.y = len / 2;
            const capB = new THREE.Mesh(capGeo, mat); capB.position.y = -len / 2; capB.rotation.x = Math.PI;
            g.add(capT, capB); return g;
          };

          const orbData: { mesh: THREE.Group | THREE.Mesh; speed: number; t: number; baseY: number }[] = [];

          const medObjects: [THREE.Group | THREE.Mesh, [number,number,number], number][] = [
            [makeCross(tealMat, 0.18),        [ 2.8,  0.6,  0.2],  0.0006],
            [makeCross(goldMat, 0.12),        [-2.6,  1.4, -0.4],  0.0009],
            [makePill(tealMat, 0.14, 0.55),   [ 1.2, -1.8,  0.6],  0.0011],
            [makePill(goldMat, 0.10, 0.42),   [-1.4, -0.8,  1.2],  0.0014],
            [makeCross(whiteMat, 0.35),       [ 0.2,  0.1, -1.8],  0.0004],
            [makePill(tealMat, 0.08, 0.32),   [ 3.2, -1.2,  0.0],  0.0018],
          ];
          medObjects.forEach(([obj, pos, speed]) => {
            obj.position.set(...pos); group.add(obj);
            orbData.push({ mesh: obj, speed, t: Math.random() * Math.PI * 2, baseY: pos[1] });
          });

          /* DNA helix */
          const dnaGroup = new THREE.Group(); scene.add(dnaGroup); dnaGroup.position.set(-1, 0, -1);
          const makeTube = (offset: number, color: number, opacity: number) => {
            const curve = new THREE.CatmullRomCurve3(Array.from({ length: 40 }, (_, i) => {
              const t = i / 39; const a = t * Math.PI * 6 + offset;
              return new THREE.Vector3(Math.cos(a) * 0.4, t * 3 - 1.5, Math.sin(a) * 0.4);
            }));
            const g = new THREE.TubeGeometry(curve, 120, 0.018, 8, false);
            return new THREE.Mesh(g, new THREE.MeshPhongMaterial({ color, transparent: true, opacity }));
          };
          dnaGroup.add(makeTube(0, 0x14a0a5, 0.6), makeTube(Math.PI, 0xc8a96e, 0.5));
          const barGeo = new THREE.CylinderGeometry(0.006, 0.006, 0.8, 6);
          const barMat = new THREE.MeshPhongMaterial({ color: 0xffffff, transparent: true, opacity: 0.3 });
          for (let i = 0; i < 12; i++) {
            const t = i / 11; const bar = new THREE.Mesh(barGeo, barMat);
            bar.position.y = t * 3 - 1.5; bar.rotation.z = Math.PI / 2; bar.rotation.y = t * Math.PI * 6;
            dnaGroup.add(bar);
          }

          let mouseX = 0, mouseY = 0;
          window.addEventListener("mousemove", e => { mouseX = (e.clientX / innerWidth - 0.5) * 2; mouseY = (e.clientY / innerHeight - 0.5) * 2; });
          window.addEventListener("resize", () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });

          const animate = () => {
            requestAnimationFrame(animate);
            orbData.forEach(o => {
              o.t += o.speed * 60;
              o.mesh.position.y = o.baseY + Math.sin(o.t) * 0.12;
              o.mesh.rotation.x += o.speed * 18;
              o.mesh.rotation.y += o.speed * 25;
            });
            group.rotation.y += 0.001; dnaGroup.rotation.y += 0.005;
            dnaGroup.position.x = -1 + mouseX * 0.15; dnaGroup.position.y = mouseY * -0.1;
            camera.position.x += (mouseX * 0.3 - camera.position.x) * 0.05;
            camera.position.y += (-mouseY * 0.2 - camera.position.y) * 0.05;
            camera.lookAt(0, 0, 0);
            renderer.render(scene, camera);
          };
          animate();
        })();

        /* ── About Three.js ── */
        (() => {
          const canvas = document.getElementById("about-canvas") as HTMLCanvasElement;
          const parent = canvas.parentElement!;
          const w = parent.offsetWidth, h = parent.offsetHeight || 520;
          const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
          renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
          renderer.setSize(w, h);
          const scene = new THREE.Scene();
          const camera = new THREE.PerspectiveCamera(55, w / h, 0.1, 50);
          camera.position.z = 4;
          scene.add(new THREE.AmbientLight(0xffffff, 0.5));
          const dl1 = new THREE.DirectionalLight(0x0d7377, 2); dl1.position.set(3, 5, 3); scene.add(dl1);
          const dl2 = new THREE.DirectionalLight(0xc8a96e, 1.5); dl2.position.set(-3, -2, 2); scene.add(dl2);

          /* ── ECG / heartbeat line ── */
          const ecgPoints: THREE.Vector3[] = [];
          const ecgSegs = 200;
          const ecgFunc = (x: number) => {
            const t = ((x + 3) / 6) % 1;
            if (t < 0.30) return 0;
            if (t < 0.35) return (t - 0.30) / 0.05 * 0.15;
            if (t < 0.40) return 0.15 - (t - 0.35) / 0.05 * 0.15;
            if (t < 0.44) return -(t - 0.40) / 0.04 * 0.35;
            if (t < 0.47) return -0.35 + (t - 0.44) / 0.03 * 1.6;
            if (t < 0.50) return 1.25 - (t - 0.47) / 0.03 * 1.8;
            if (t < 0.54) return -0.55 + (t - 0.50) / 0.04 * 0.75;
            if (t < 0.60) return 0.20 - (t - 0.54) / 0.06 * 0.20;
            return 0;
          };
          for (let i = 0; i <= ecgSegs; i++) {
            const x = -3 + (i / ecgSegs) * 6;
            ecgPoints.push(new THREE.Vector3(x, ecgFunc(x) * 0.85, 0));
          }
          const ecgCurve = new THREE.CatmullRomCurve3(ecgPoints);
          const ecgTube = new THREE.Mesh(
            new THREE.TubeGeometry(ecgCurve, 400, 0.025, 8, false),
            new THREE.MeshPhongMaterial({ color: 0x0d7377, specular: 0x14a0a5, shininess: 180, transparent: true, opacity: 0.9 })
          );
          scene.add(ecgTube);

          /* Glowing pulse dot that travels along the ECG */
          const pulseDot = new THREE.Mesh(
            new THREE.SphereGeometry(0.07, 16, 16),
            new THREE.MeshPhongMaterial({ color: 0xc8a96e, emissive: 0xc8a96e, emissiveIntensity: 0.6 })
          );
          scene.add(pulseDot);

          /* Background particle cloud */
          const pts: number[] = [];
          for (let i = 0; i < 600; i++) {
            pts.push((Math.random() - 0.5) * 8, (Math.random() - 0.5) * 5, (Math.random() - 0.5) * 3 - 1);
          }
          const pGeo = new THREE.BufferGeometry(); pGeo.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
          scene.add(new THREE.Points(pGeo, new THREE.PointsMaterial({ color: 0x14a0a5, size: 0.018, transparent: true, opacity: 0.35 })));

          /* Floating medical cross in background */
          const crossArm = new THREE.BoxGeometry(0.55, 0.18, 0.08);
          const crossMat = new THREE.MeshPhongMaterial({ color: 0x14a0a5, transparent: true, opacity: 0.18 });
          const crossGroup = new THREE.Group();
          crossGroup.add(new THREE.Mesh(crossArm, crossMat));
          const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.55, 0.08), crossMat);
          crossGroup.add(crossV);
          crossGroup.position.set(2.5, 1.2, -1); scene.add(crossGroup);

          let pulseT = 0;
          window.addEventListener("resize", () => { const w2 = parent.offsetWidth; const h2 = parent.offsetHeight || 520; camera.aspect = w2 / h2; camera.updateProjectionMatrix(); renderer.setSize(w2, h2); });
          const animate = () => {
            requestAnimationFrame(animate);
            pulseT = (pulseT + 0.004) % 1;
            const pt = ecgCurve.getPoint(pulseT);
            pulseDot.position.copy(pt);
            crossGroup.rotation.z += 0.004;
            ecgTube.position.x = Math.sin(Date.now() * 0.0003) * 0.05;
            renderer.render(scene, camera);
          };
          animate();
        })();

        /* ── GSAP Scroll Animations ── */
        // Hero
        gsap.timeline()
          .to(".hero-tag",     { opacity: 1, y: 0, duration: 0.7, ease: "power3.out" }, 0.1)
          .to(".hero-h1",      { opacity: 1, y: 0, duration: 0.85, ease: "power3.out" }, 0.25)
          .to(".hero-sub",     { opacity: 1, y: 0, duration: 0.7, ease: "power3.out" }, 0.45)
          .to(".hero-actions", { opacity: 1, y: 0, duration: 0.65, ease: "power3.out" }, 0.6)
          .to("#scroll-hint",  { opacity: 1, duration: 0.6 }, 0.9);

        // Stats
        gsap.utils.toArray<HTMLElement>(".stat-item").forEach((el, i) => {
          gsap.to(el, { opacity: 1, y: 0, duration: 0.7, delay: i * 0.1, ease: "power3.out", scrollTrigger: { trigger: "#stats", start: "top 85%" } });
          const numEl = el.querySelector<HTMLElement>("[data-count]");
          if (numEl) {
            const target = +(numEl.dataset.count ?? 0);
            ScrollTrigger.create({ trigger: "#stats", start: "top 85%", once: true, onEnter: () => { gsap.to({ v: 0 }, { v: target, duration: 1.8, ease: "power2.out", onUpdate: function (this: gsap.core.Tween) { (numEl as HTMLElement).textContent = String(Math.round((this.targets()[0] as { v: number }).v)); } }); } });
          }
        });

        // Highlight cards
        gsap.utils.toArray<HTMLElement>(".highlight-card").forEach((el, i) => gsap.to(el, { opacity: 1, y: 0, duration: 0.75, delay: i * 0.1, ease: "power3.out", scrollTrigger: { trigger: el, start: "top 88%" } }));

        // About
        gsap.to(".about-visual", { opacity: 1, x: 0, duration: 1, ease: "power3.out", scrollTrigger: { trigger: "#about", start: "top 70%" } });
        gsap.to(".about-text",   { opacity: 1, x: 0, duration: 1, delay: 0.15, ease: "power3.out", scrollTrigger: { trigger: "#about", start: "top 70%" } });

        // Service cards
        gsap.utils.toArray<HTMLElement>(".service-card").forEach((el, i) => gsap.to(el, { opacity: 1, y: 0, duration: 0.75, delay: (i % 3) * 0.12, ease: "power3.out", scrollTrigger: { trigger: el, start: "top 88%" } }));

        // Insurance logos
        gsap.utils.toArray<HTMLElement>(".ins-logo").forEach((el, i) => gsap.to(el, { opacity: 1, y: 0, duration: 0.6, delay: i * 0.08, ease: "power3.out", scrollTrigger: { trigger: el, start: "top 90%" } }));

        // Contact
        gsap.to(".contact-info", { opacity: 1, x: 0, duration: 0.9, ease: "power3.out", scrollTrigger: { trigger: "#contact", start: "top 75%" } });
        gsap.to(".map-wrap",     { opacity: 1, x: 0, duration: 0.9, delay: 0.15, ease: "power3.out", scrollTrigger: { trigger: "#contact", start: "top 75%" } });

        // FAQ
        gsap.utils.toArray<HTMLElement>(".faq-item").forEach((el, i) => gsap.to(el, { opacity: 1, y: 0, duration: 0.65, delay: i * 0.07, ease: "power3.out", scrollTrigger: { trigger: el, start: "top 90%" } }));

        // Section headings
        document.querySelectorAll<HTMLElement>(".section-h2").forEach(h => gsap.fromTo(h, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.9, ease: "power3.out", scrollTrigger: { trigger: h, start: "top 85%" } }));

        // ── Deep parallax on sections ──
        // Highlights bg shifts up slowly
        gsap.to("#highlights", {
          backgroundPositionY: "30%",
          ease: "none",
          scrollTrigger: { trigger: "#highlights", start: "top bottom", end: "bottom top", scrub: true },
        });
        // Services section — stars/particles drift
        gsap.to("#services .section-inner", {
          y: -40,
          ease: "none",
          scrollTrigger: { trigger: "#services", start: "top bottom", end: "bottom top", scrub: 1.5 },
        });
        // Section labels slide in from left with parallax
        document.querySelectorAll<HTMLElement>(".section-label").forEach(el => {
          gsap.fromTo(el, { x: -30, opacity: 0 }, { x: 0, opacity: 1, duration: 0.7, ease: "power3.out", scrollTrigger: { trigger: el, start: "top 88%" } });
        });
        // About visual deeper parallax
        gsap.to(".about-visual", {
          y: -30,
          ease: "none",
          scrollTrigger: { trigger: "#about", start: "top bottom", end: "bottom top", scrub: 2 },
        });
        // Insurance logos stagger + drift
        gsap.fromTo(".insurance-logos", { y: 40 }, { y: 0, ease: "none", scrollTrigger: { trigger: ".insurance-logos", start: "top bottom", end: "top center", scrub: 1 } });
        // Testimonials cards stagger in with y parallax
        gsap.utils.toArray<HTMLElement>(".testimonial-card").forEach((el, i) => {
          gsap.fromTo(el,
            { opacity: 0, y: 60 },
            { opacity: 1, y: 0, duration: 0.8, delay: i * 0.12, ease: "power3.out",
              scrollTrigger: { trigger: el, start: "top 88%" } }
          );
        });

        /* FAQ accordion */
        document.querySelectorAll<HTMLButtonElement>(".faq-q").forEach(btn => {
          btn.addEventListener("click", () => {
            const item = btn.parentElement!;
            const isOpen = item.classList.contains("open");
            document.querySelectorAll(".faq-item.open").forEach(el => el.classList.remove("open"));
            if (!isOpen) item.classList.add("open");
          });
        });
      }
    });
  }, []);

  return (
    <>
      {/* Loader */}
      <div id="page-loader">
        <div className="loader-logo">PMCH</div>
        <div className="loader-bar"><div className="loader-fill" id="loader-fill" /></div>
        <div className="loader-percent" id="loader-percent">0%</div>
      </div>

      {/* Cursor */}
      <div id="cursor"><div id="cursor-dot" /><div id="cursor-ring" /></div>
      <div id="noise" />

      {/* Navigation */}
      <nav id="main-nav">
        <a className="nav-logo" href="#">
          <div className="nav-logo-mark">PM</div>
          <div className="nav-logo-text">Prime Medical Center &amp; Hospital</div>
        </a>
        <ul className="nav-links">
          <li><a href="#about">About</a></li>
          <li><a href="#services">Services</a></li>
          <li><a href="#insurance">Insurance</a></li>
          <li><a href="#testimonials">Reviews</a></li>
          <li><a href="#contact">Contact</a></li>
          <li><a href="#contact" className="nav-cta">Book Visit →</a></li>
        </ul>
      </nav>

      {/* Hero */}
      <section id="hero">
        <canvas id="hero-canvas" />
        <div className="hero-bg-grad" />
        <div className="hero-content">
          <div className="hero-tag">
            <span className="hero-tag-dot" />
            Open 24 / 7 — Palladam, Tamil Nadu
          </div>
          <h1 className="hero-h1">
            Healthcare that<br /><em>never sleeps.</em>
          </h1>
          <p className="hero-sub">
            At Prime Medical Center &amp; Hospital, your health is our priority.
            Compassionate, accessible, round-the-clock care in the heart of Palladam.
          </p>
          <div className="hero-actions">
            <a href="#contact" className="btn-primary">
              <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M17.657 16.657L13.414 20.9a2 2 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><circle cx="12" cy="11" r="3" /></svg>
              Get Directions
            </a>
            <a href="#services" className="btn-outline">
              View Our Services
              <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M5 12h14M12 5l7 7-7 7" /></svg>
            </a>
          </div>
        </div>
        <div className="hero-scroll-hint" id="scroll-hint">
          <div className="scroll-line" />
          Scroll to explore
        </div>
      </section>

      {/* Stats */}
      <div id="stats">
        {[
          { count: 24,   label: "Hours Open Daily" },
          { count: 5,    label: "Insurance Partners" },
          { count: 1000, label: "Patients Per Week", suffix: "+" },
          { count: 7,    label: "Days a Week" },
        ].map(({ count, label, suffix }) => (
          <div className="stat-item" key={label}>
            <div className="stat-num">
              <span data-count={count}>0</span>{suffix}
            </div>
            <div className="stat-label">{label}</div>
          </div>
        ))}
      </div>

      {/* Highlights */}
      <section id="highlights">
        <div className="section-inner">
          <div className="section-label">Why Choose Us</div>
          <h2 className="section-h2">Care that <em>goes beyond</em> the ordinary</h2>
          <p className="section-body">We combine clinical excellence with genuine human empathy — because great healthcare is about more than just medicine.</p>
          <div className="highlights-grid">
            {[
              {
                title: "24 / 7 Care",
                body: "Our doors never close. We are open all day, every day for emergencies and walk-ins — no appointment needed.",
                icon: <svg width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" /></svg>,
              },
              {
                title: "In-House Pharmacy",
                body: "A comprehensive, fully-stocked chemist open 24 hours — prescription medications, OTC drugs, and healthcare essentials.",
                icon: <svg width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24"><path d="M19 3H5a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2V5a2 2 0 00-2-2z" /><path d="M9 12h6M12 9v6" /></svg>,
              },
              {
                title: "Cashless Insurance",
                body: "Empanelled with major health insurance providers. Focus on your recovery — not the paperwork.",
                icon: <svg width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24"><rect x="1" y="4" width="22" height="16" rx="2" /><path d="M1 10h22" /></svg>,
              },
              {
                title: "Expert Medical Staff",
                body: "Led by experienced professionals including Dr. S. Prasad Xavier — dedicated to clear communication and effective treatment.",
                icon: <svg width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" /><circle cx="12" cy="7" r="4" /></svg>,
              },
            ].map(({ title, body, icon }) => (
              <div className="highlight-card" key={title}>
                <div className="hc-icon">{icon}</div>
                <div className="hc-title">{title}</div>
                <div className="hc-body">{body}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* About */}
      <section id="about">
        <div className="section-inner">
          <div className="about-grid">
            <div className="about-visual">
              <canvas id="about-canvas" />
              <div className="about-card-float b">
                <div className="acf-icon gold">🏥</div>
                <div><div className="acf-label">Location</div><div className="acf-val">Palladam, TN</div></div>
              </div>
              <div className="about-card-float a">
                <div className="acf-icon teal">
                  <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M22 11.08V12a10 10 0 11-5.93-9.14" /><polyline points="22 4 12 14.01 9 11.01" /></svg>
                </div>
                <div><div className="acf-label">Status</div><div className="acf-val">Open Now · 24 hrs</div></div>
              </div>
            </div>
            <div className="about-text">
              <div className="section-label">About PMCH</div>
              <h2 className="section-h2">A <em>trusted pillar</em> of health in our community</h2>
              <blockquote className="about-mission">
                "To deliver timely, affordable, and high-quality healthcare to the residents of Palladam and surrounding communities."
              </blockquote>
              <ul className="about-list">
                <li>Conveniently located on Trichy Road, Palladam — easily accessible from all areas</li>
                <li>Clean, welcoming environment where patients feel genuinely heard and cared for</li>
                <li>Routine consultations, emergency attention, and late-night prescriptions — all under one roof</li>
                <li>Transparent communication about health parameters and treatment procedures</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Services */}
      <section id="services">
        <div className="section-inner">
          <div className="section-label">What We Offer</div>
          <h2 className="section-h2">Our services &amp; <em>departments</em></h2>
          <p className="section-body">Comprehensive care under one roof — from routine check-ups to emergency response and everything in between.</p>
          <div className="services-grid">
            {[
              { num: "01", title: "General Consultations & Treatments", body: "Thorough diagnostics and treatments for routine and complex ailments. We take time to clearly explain your health parameters and treatment plan.", tags: ["Walk-in", "Appointments"], icon: <svg width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24"><path d="M22 12h-4l-3 9L9 3l-3 9H2" /></svg> },
              { num: "02", title: "24-Hour Pharmacy & Chemist", body: "Never worry about finding medications after hours. Our on-site pharmacy offers prescription meds, OTC drugs, and essential healthcare products — always open.", tags: ["24 / 7", "Prescription", "OTC"], icon: <svg width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24"><path d="M19 3H5a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2V5a2 2 0 00-2-2z" /><path d="M9 12h6M12 9v6" /></svg> },
              { num: "03", title: "Emergency Response", body: "Rapid assessment and treatment for emergencies. Our team is trained to respond swiftly so you receive critical care exactly when you need it most.", tags: ["Immediate", "No Appointment"], icon: <svg width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24"><path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z" /></svg> },
              { num: "04", title: "Cashless Insurance Facility", body: "We are a recognized network hospital for major insurers. Cashless hospitalization means you can focus on getting better — not on billing.", tags: ["Network Hospital", "Cashless"], icon: <svg width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24"><rect x="1" y="4" width="22" height="16" rx="2" /><path d="M1 10h22" /></svg> },
              { num: "05", title: "Diagnostics & Lab Work", body: "Supporting investigations to aid accurate diagnosis. Results communicated promptly and explained clearly by your consulting doctor.", tags: ["In-House", "Quick Results"], icon: <svg width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24"><path d="M9 11l3 3L22 4" /><path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11" /></svg> },
              { num: "06", title: "Specialist Consultations", body: "Access to experienced specialists including Dr. S. Prasad Xavier, ensuring your care is guided by deep clinical expertise at every step.", tags: ["Expert Doctors", "Patient-First"], icon: <svg width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" /><circle cx="12" cy="7" r="4" /></svg> },
            ].map(({ num, title, body, tags, icon }) => (
              <div className="service-card" key={num}>
                <div className="sc-num">{num}</div>
                <div className="sc-icon">{icon}</div>
                <div className="sc-title">{title}</div>
                <div className="sc-body">{body}</div>
                <div className="sc-tags">{tags.map(t => <span className="sc-tag" key={t}>{t}</span>)}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Insurance */}
      <section id="insurance">
        <div className="section-inner">
          <div className="section-label">Empanelled Partners</div>
          <h2 className="section-h2">Accepted <em>insurance</em> providers</h2>
          <p className="section-body">We are a cashless network hospital for the following major insurance providers. Bring your health card and ID for verification.</p>
          <div className="insurance-logos">
            {["ManipalCigna Health Insurance", "Royal Sundaram General Insurance", "Star Health Insurance", "Care Health Insurance", "HDFC ERGO"].map(name => (
              <div className="ins-logo" key={name}>{name}</div>
            ))}
          </div>
          <p className="insurance-note">* Patients are advised to contact our billing desk to confirm current policy coverage.</p>
        </div>
      </section>

      {/* Testimonials */}
      <section id="testimonials" style={{ background: "var(--navy)", overflow: "hidden", position: "relative" }}>
        {/* Subtle ECG line watermark */}
        <div style={{ position: "absolute", inset: 0, opacity: 0.04, backgroundImage: "repeating-linear-gradient(90deg, transparent, transparent 40px, var(--teal-lt) 40px, var(--teal-lt) 41px)", pointerEvents: "none" }} />
        <div className="section-inner">
          <div className="section-label" style={{ color: "var(--teal-lt)" }}>
            <span style={{ background: "var(--teal-lt)", display: "inline-block", width: 28, height: 1.5 }} />
            Patient Reviews
          </div>
          <h2 className="section-h2" style={{ color: "white" }}>
            What our <em>patients say</em>
          </h2>
          {/* Google rating badge */}
          <div style={{ display: "flex", alignItems: "center", gap: "1rem", marginTop: "1rem", marginBottom: "3rem", flexWrap: "wrap" }}>
            <div style={{ display: "flex", alignItems: "center", gap: ".5rem", background: "rgba(255,255,255,.06)", border: "1px solid rgba(255,255,255,.1)", borderRadius: 100, padding: ".5rem 1.1rem" }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="#fbbc05"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>
              <span style={{ color: "white", fontWeight: 700, fontSize: ".95rem" }}>3.6</span>
              <span style={{ color: "rgba(255,255,255,.45)", fontSize: ".8rem" }}>41 reviews on Google</span>
            </div>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "1.5rem" }}>
            {[
              { name: "mg Sankar", date: "4 weeks ago", stars: 5, text: "I think this is the best hospital for Palladam. Dr. Prasath sir is a good and calm person — treatment is also very good." },
              { name: "Baggio Raj", date: "7 months ago", stars: 5, text: "Affordable and experienced surgeon. He saved my mother's finger without cutting it. For diabetic wounds, please consult — highly recommend." },
              { name: "Dream Solution", date: "1 month ago", stars: 5, text: "Good treatment from Prasath sir. Very professional, patient-first approach. Grateful for the care provided to our family." },
            ].map(({ name, date, stars, text }) => (
              <div className="testimonial-card" key={name} style={{ background: "rgba(255,255,255,.04)", border: "1px solid rgba(255,255,255,.07)", borderRadius: 20, padding: "2rem", display: "flex", flexDirection: "column", gap: "1rem", opacity: 0, transform: "translateY(60px)" }}>
                {/* Stars */}
                <div style={{ display: "flex", gap: 3 }}>
                  {Array.from({ length: stars }).map((_, i) => (
                    <svg key={i} width="16" height="16" viewBox="0 0 24 24" fill="#c8a96e"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>
                  ))}
                </div>
                {/* Text */}
                <p style={{ fontSize: ".9rem", lineHeight: 1.75, color: "rgba(255,255,255,.7)", fontStyle: "italic", flex: 1 }}>"{text}"</p>
                {/* Author */}
                <div style={{ display: "flex", alignItems: "center", gap: ".75rem", borderTop: "1px solid rgba(255,255,255,.06)", paddingTop: "1rem" }}>
                  <div style={{ width: 38, height: 38, borderRadius: "50%", background: "linear-gradient(135deg, var(--teal), var(--teal-lt))", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, color: "white", fontSize: ".85rem", flexShrink: 0 }}>
                    {name.charAt(0)}
                  </div>
                  <div>
                    <div style={{ color: "white", fontWeight: 600, fontSize: ".88rem" }}>{name}</div>
                    <div style={{ color: "rgba(255,255,255,.35)", fontSize: ".75rem", marginTop: ".1rem" }}>{date} · Google Maps</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <p style={{ marginTop: "2rem", fontSize: ".82rem", color: "rgba(255,255,255,.3)", fontStyle: "italic" }}>
            Reviews sourced from Google Maps. Verified patient experiences.
          </p>
        </div>
      </section>

      {/* Contact */}
      <section id="contact">
        <div className="section-inner">
          <div className="section-label">Find Us</div>
          <h2 className="section-h2">Get in <em>touch</em></h2>
          <div className="contact-grid" style={{ marginTop: "3.5rem" }}>
            <div className="contact-info">
              {[
                { label: "Address", val: <>#93-G3, Trichy Road, Anna Nagar<br />(Arul Jothi Nagar–Mullai Nagar)<br />Palladam, Tamil Nadu – 641664</>, icon: <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M17.657 16.657L13.414 20.9a2 2 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><circle cx="12" cy="11" r="3" /></svg> },
                { label: "Hours", val: "Monday – Sunday: Open 24 Hours", icon: <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" /></svg> },
                { label: "Phone", val: "Contact number to be added", icon: <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07A19.5 19.5 0 013.89 9.1a19.79 19.79 0 01-3.07-8.67A2 2 0 012.81 2h3a2 2 0 012 1.72c.127.96.361 1.903.7 2.81a2 2 0 01-.45 2.11L7.09 9.91a16 16 0 006 6l.97-.97a2 2 0 012.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0122 16.92z" /></svg> },
                { label: "Email", val: "Email to be added", icon: <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" /><polyline points="22,6 12,13 2,6" /></svg> },
              ].map(({ label, val, icon }) => (
                <div className="contact-detail" key={label}>
                  <div className="cd-icon">{icon}</div>
                  <div><div className="cd-label">{label}</div><div className="cd-val">{val}</div></div>
                </div>
              ))}
            </div>
            <div className="map-wrap">
              <iframe
                src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3928.5!2d77.4897!3d10.9896!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x0%3A0x0!2sTrichy+Road+Palladam!5e0!3m2!1sen!2sin!4v1"
                allowFullScreen
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                title="Prime Medical Center & Hospital Location"
              />
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq">
        <div className="section-inner">
          <div className="section-label">Common Questions</div>
          <h2 className="section-h2">Frequently asked <em>questions</em></h2>
          <div className="faq-list">
            {[
              { q: "Do you have a 24-hour pharmacy?", a: "Yes, our pharmacy is open 24 hours a day, 7 days a week — including holidays. We stock a comprehensive range of prescription medications, OTC products, and healthcare essentials." },
              { q: "Do you accept health insurance?", a: "Yes, we are a cashless network hospital for many major private insurers including ManipalCigna, Royal Sundaram, Star Health, Care Health, and HDFC ERGO. Please bring your health card and a valid photo ID for verification." },
              { q: "Do I need an appointment?", a: "Walk-ins and emergencies are accepted 24/7 — no appointment needed. You can call ahead to confirm the availability of specific consulting doctors for non-emergency visits." },
              { q: "Where are you located?", a: "#93-G3, Trichy Road, Anna Nagar (Arul Jothi Nagar–Mullai Nagar), Palladam, Tamil Nadu – 641664. Conveniently situated on the main Trichy Road for easy access." },
            ].map(({ q, a }) => (
              <div className="faq-item" key={q}>
                <button className="faq-q">
                  {q}
                  <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>
                </button>
                <div className="faq-a">{a}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer>
        <div className="footer-logo">Prime Medical Center &amp; Hospital</div>
        <div>© 2025 PMCH. All rights reserved.</div>
        <div className="footer-links">
          <a href="#about">About</a>
          <a href="#services">Services</a>
          <a href="#contact">Contact</a>
        </div>
      </footer>
    </>
  );
}
