/* ==========================================================================
   CINEMATIC VIDEO MODAL PLAYER
   ========================================================================== */
function initVideoPlayer() {
  const modal = document.getElementById('videoModal');
  const frame = document.getElementById('videoModalFrame');
  const closeBtn = document.getElementById('videoModalClose');
  const triggers = document.querySelectorAll('.video-card[data-video-id]');

  if (!modal || !frame || !closeBtn) return;

  const openModal = (videoId) => {
    frame.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}?autoplay=1&rel=0" title="Regortz Property Film" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>`;
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    closeBtn.focus();
  };

  const closeModal = () => {
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    frame.innerHTML = '';
    document.body.style.overflow = '';
  };

  triggers.forEach((card) => {
    const videoId = card.dataset.videoId;
    card.addEventListener('click', () => openModal(videoId));
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openModal(videoId);
      }
    });
  });

  closeBtn.addEventListener('click', closeModal);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal.classList.contains('is-open')) {
      closeModal();
    }
  });
}
