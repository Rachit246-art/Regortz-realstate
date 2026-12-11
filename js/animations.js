/* ==========================================================================
   SLOW LUXURY PRELOADER, SCROLL REVEALS, 3D TILT & GSAP (ALL PAGES)
   ========================================================================== */
function initAnimations() {
  if (document.body.dataset.animInit) return;
  document.body.dataset.animInit = '1';

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 1. Luxury Preloader Curtain
  if (!prefersReducedMotion) {
    const loader = document.createElement('div');
    loader.className = 'rego-preloader';
    loader.innerHTML = '<img src="assets/logo.png" alt="REGOLANDZ." class="rego-preloader__logo"><div class="rego-preloader__line"></div>';
    document.body.appendChild(loader);

    const hideLoader = () => {
      setTimeout(() => loader.classList.add('is-done'), 1500);
    };
    if (document.readyState === 'complete') hideLoader();
    else window.addEventListener('load', hideLoader);
    setTimeout(() => loader.classList.add('is-done'), 2400);

    // Smooth Page Exit Transition on Internal .html Links
    document.querySelectorAll('a[href$=".html"]').forEach((link) => {
      link.addEventListener('click', (e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || link.target === '_blank') return;
        const href = link.getAttribute('href');
        if (!href) return;
        e.preventDefault();
        document.body.classList.add('is-leaving');
        setTimeout(() => { window.location.href = href; }, 380);
      });
    });
  }

  // 2. Slow Staggered Scroll Reveals Across All Pages
  const revealSelectors = [
    'section',
    '.video-card',
    '.regorated-card',
    '.offer-card',
    '.lifestyle-card',
    '.gallery-item',
    '.testimonial-card',
    '.method-card',
    '.detail-card',
    '.about-stat-card',
    '.faq-item',
    '.journal-item',
    '.journal-featured',
    '.contact-info-card',
    '.contact-form-card'
  ].join(', ');

  const targets = Array.from(document.querySelectorAll(revealSelectors));
  if (!prefersReducedMotion && 'IntersectionObserver' in window) {
    targets.forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.top > window.innerHeight * 0.92) {
        el.classList.add('smooth-reveal');
      }
    });

    const observer = new IntersectionObserver(
      (entries, obs) => {
        let batchIdx = 0;
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const el = entry.target;
            el.style.transitionDelay = `${Math.min(batchIdx * 90, 360)}ms`;
            el.classList.add('is-shown');
            batchIdx++;
            obs.unobserve(el);
          }
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -30px 0px' }
    );

    targets.forEach((el) => {
      if (el.classList.contains('smooth-reveal')) observer.observe(el);
    });
  }

  // Legacy reveal-up / reveal-mask support
  document.querySelectorAll('.reveal-up, .reveal-mask').forEach((el) => el.classList.add('is-visible'));

  // 3. Hero Stats Count-Up Transition
  const statsSection = document.querySelector('.hero-stats');
  if (statsSection && 'IntersectionObserver' in window) {
    const statNums = statsSection.querySelectorAll('.hero-stat__num');
    const animateCount = (el) => {
      const raw = el.textContent.trim();
      const match = raw.match(/^([^\d]*)([\d,]+)(.*)$/);
      if (!match) return;
      const [, prefix, numStr, suffix] = match;
      const target = parseInt(numStr.replace(/,/g, ''), 10);
      const duration = 1800;
      const start = performance.now();
      const step = (now) => {
        const progress = Math.min((now - start) / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        el.textContent = `${prefix}${Math.floor(eased * target).toLocaleString('en-IN')}${suffix}`;
        if (progress < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };

    const statsObs = new IntersectionObserver((entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          statNums.forEach((numEl, idx) => setTimeout(() => animateCount(numEl), idx * 140));
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.25 });
    statsObs.observe(statsSection);
  }

  if (prefersReducedMotion) return;

  // 4. Magnetic CTAs & 3D Spotlight Tilt on Desktop
  if (window.matchMedia('(pointer: fine)').matches) {
    document.querySelectorAll('.magnetic-btn').forEach((btn) => {
      btn.addEventListener('mousemove', (e) => {
        const rect = btn.getBoundingClientRect();
        const x = (e.clientX - rect.left - rect.width / 2) * 0.18;
        const y = (e.clientY - rect.top - rect.height / 2) * 0.18;
        btn.style.transform = `translate(${x}px, ${y}px)`;
      });
      btn.addEventListener('mouseleave', () => { btn.style.transform = ''; });
    });

    const attach3DTilt = (selector, maxTilt = 5) => {
      document.querySelectorAll(selector).forEach((el) => {
        el.addEventListener('mousemove', (e) => {
          const rect = el.getBoundingClientRect();
          const x = e.clientX - rect.left;
          const y = e.clientY - rect.top;
          el.style.setProperty('--spot-x', `${x}px`);
          el.style.setProperty('--spot-y', `${y}px`);
          const px = x / rect.width - 0.5;
          const py = y / rect.height - 0.5;
          el.style.transform = `perspective(1200px) rotateX(${(-py * maxTilt * 2).toFixed(2)}deg) rotateY(${(px * maxTilt * 2).toFixed(2)}deg) translateZ(6px)`;
        });
        el.addEventListener('mouseleave', () => { el.style.transform = ''; });
      });
    };

    attach3DTilt('.offer-card, .video-card, .regorated-card, .lifestyle-card, .testimonial-card, .journal-featured, .about-editorial__media', 4);
    attach3DTilt('.hero__frame', 1.8);
  }
}

document.addEventListener('DOMContentLoaded', initAnimations);
