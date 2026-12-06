/* ==========================================================================
   MAIN ENTRY POINT
   ========================================================================== */
document.addEventListener('DOMContentLoaded', () => {
  initNavigation();
  initHeroSlider();
  initPropertyFilter();
  initVideoPlayer();
  initAnimations();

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
