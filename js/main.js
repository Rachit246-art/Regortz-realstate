/* ==========================================================================
   MAIN ENTRY POINT
   ========================================================================== */
document.addEventListener('DOMContentLoaded', () => {
  initNavigation();
  initHeroSlider();
  initRegoratedSlider();
  initLocalityFilter();
  initGalleryLightbox();
  initPropertyFilter();
  initVideoPlayer();
  initAnimations();

  const fibersEl = document.getElementById('ghostFibersContainer');
  if (fibersEl && typeof initGhostFibers === 'function') {
    initGhostFibers(fibersEl, {
      glowColor: '#C6A15B',
      lineColor: '#FFF3D6',
      secondaryColor: '#192A45',
      layers: 3,
      twist: 1.2,
      threads: 72,
      fiberStyle: 'dots',
      depthOfField: 0.85,
      hoverEffect: 'focus',
      mouseInteraction: true
    });
  }

  // Newsletter form feedback
  const newsletterForm = document.getElementById('newsletterForm');
  if (newsletterForm) {
    newsletterForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const input = newsletterForm.querySelector('input');
      const btn = newsletterForm.querySelector('button');
      if (input && btn) {
        input.value = '';
        btn.textContent = 'Joined';
        setTimeout(() => {
          btn.textContent = 'Join';
        }, 3000);
      }
    });
  }
});

function initRegoratedSlider() {
  const stepEl = document.getElementById('regoratedStep');
  const nameEl = document.getElementById('regoratedName');
  const descEl = document.getElementById('regoratedDesc');
  const scoreEl = document.getElementById('regoratedScore');
  const barEl = document.getElementById('regoratedBar');
  const cardEl = document.getElementById('regoratedVideoCard');
  const imgEl = document.getElementById('regoratedCardImg');
  const bgEl = document.getElementById('regoratedBg');
  const dots = document.querySelectorAll('#regoratedDots .regorated-dot');
  if (!stepEl || !dots.length) return;

  const slides = [
    {
      step: '01',
      name: 'The Canopy Villa — North Bengaluru',
      desc: 'Scored 92/100 for double-height natural light, build quality, and serene green frontage.',
      score: '92',
      img: 'assets/images/hero-estate.jpg',
      video: 'https://assets.mixkit.co/videos/preview/mixkit-real-estate-agent-showing-a-luxury-house-43063-large.mp4'
    },
    {
      step: '02',
      name: 'Skyline Terrace — Whitefield',
      desc: 'Scored 88/100 for panoramic terrace views, acoustic privacy, and modern amenities.',
      score: '88',
      img: 'assets/images/prop-noida.jpg',
      video: 'https://assets.mixkit.co/videos/preview/mixkit-woman-showing-a-modern-apartment-living-room-43059-large.mp4'
    },
    {
      step: '03',
      name: 'Heritage Courtyard — Jayanagar',
      desc: 'Scored 85/100 for timeless stone craftsmanship, cross-ventilation, and prime connectivity.',
      score: '85',
      img: 'assets/images/prop-delhi.jpg',
      video: 'https://assets.mixkit.co/videos/preview/mixkit-man-walking-through-a-modern-house-43060-large.mp4'
    }
  ];

  let current = 0;
  const show = (i) => {
    current = (i + slides.length) % slides.length;
    const s = slides[current];
    stepEl.textContent = s.step;
    nameEl.textContent = s.name;
    descEl.textContent = s.desc;
    scoreEl.innerHTML = `${s.score}<span>/100</span>`;
    if (barEl) barEl.style.width = `${s.score}%`;
    if (imgEl) imgEl.src = s.img;
    if (cardEl) {
      const vids = ['8B9OaGMvxaU', 'M7lc1UVf-VE', 'ysz5S6PUM-U'];
      cardEl.dataset.videoId = vids[current];
    }
    if (bgEl) bgEl.style.backgroundImage = `url('${s.img}')`;
    dots.forEach((d, idx) => d.classList.toggle('is-active', idx === current));
  };

  dots.forEach((dot) => dot.addEventListener('click', () => show(Number(dot.dataset.idx))));
  setInterval(() => show(current + 1), 4500);
}

function initGalleryLightbox() {
  const items = Array.from(document.querySelectorAll('#galleryGrid .gallery-item'));
  const modal = document.getElementById('lightboxModal');
  const img = document.getElementById('lightboxImg');
  const caption = document.getElementById('lightboxCaption');
  const counter = document.getElementById('lightboxCounter');
  const closeBtn = document.getElementById('lightboxClose');
  const prevBtn = document.getElementById('lightboxPrev');
  const nextBtn = document.getElementById('lightboxNext');
  if (!items.length || !modal || !img) return;

  let index = 0;

  const show = (i) => {
    index = (i + items.length) % items.length;
    const item = items[index];
    const sourceImg = item.querySelector('img');
    img.src = sourceImg.src;
    img.alt = sourceImg.alt;
    caption.textContent = item.dataset.caption || sourceImg.alt;
    counter.textContent = `${index + 1} / ${items.length}`;
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  };

  const close = () => {
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  };

  items.forEach((item, i) => item.addEventListener('click', () => show(i)));
  closeBtn.addEventListener('click', close);
  prevBtn.addEventListener('click', () => show(index - 1));
  nextBtn.addEventListener('click', () => show(index + 1));
  modal.addEventListener('click', (e) => { if (e.target === modal) close(); });

  document.addEventListener('keydown', (e) => {
    if (!modal.classList.contains('is-open')) return;
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowLeft') show(index - 1);
    if (e.key === 'ArrowRight') show(index + 1);
  });
}

function initLocalityFilter() {
  const tabs = document.querySelectorAll('#localityTabs .locality-tab');
  const cards = document.querySelectorAll('#localityVideoGrid .video-card');
  if (!tabs.length || !cards.length) return;

  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const target = tab.dataset.locality;
      tabs.forEach((t) => t.classList.remove('is-active'));
      tab.classList.add('is-active');

      cards.forEach((card) => {
        const show = target === 'all' || card.dataset.locality === target;
        card.style.display = show ? '' : 'none';
      });
    });
  });
}

function initHeroSlider() {
  const slider = document.getElementById('heroSlider');
  if (!slider) return;

  const slides = Array.from(slider.querySelectorAll('.hero__slide'));
  const dots = Array.from(slider.querySelectorAll('.hero__dot'));
  const prevBtn = document.getElementById('heroPrev');
  const nextBtn = document.getElementById('heroNext');
  let current = 0;
  let timer = null;

  const goTo = (index) => {
    current = (index + slides.length) % slides.length;
    slides.forEach((s, i) => s.classList.toggle('is-active', i === current));
    dots.forEach((d, i) => d.classList.toggle('is-active', i === current));
  };

  const startAuto = () => {
    stopAuto();
    timer = setInterval(() => goTo(current + 1), 6500);
  };

  const stopAuto = () => {
    if (timer) clearInterval(timer);
  };

  if (prevBtn) prevBtn.addEventListener('click', () => { goTo(current - 1); startAuto(); });
  if (nextBtn) nextBtn.addEventListener('click', () => { goTo(current + 1); startAuto(); });
  dots.forEach((dot) => {
    dot.addEventListener('click', () => {
      goTo(Number(dot.dataset.slide));
      startAuto();
    });
  });

  slider.addEventListener('mouseenter', stopAuto);
  slider.addEventListener('mouseleave', startAuto);
  startAuto();
}
