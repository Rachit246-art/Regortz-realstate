/* ==========================================================================
   PROPERTY FILTER
   ========================================================================== */
function initPropertyFilter() {
  const form = document.getElementById('propertyFilterForm');
  const grid = document.getElementById('propertyGrid');
  if (!form || !grid) return;

  const cards = Array.from(grid.querySelectorAll('.property-card'));

  const filterProperties = (e) => {
    if (e) e.preventDefault();

    const intent = document.getElementById('filterIntent').value;
    const city = document.getElementById('filterCity').value;
    const type = document.getElementById('filterType').value;
    const budget = document.getElementById('filterBudget').value;

    let visibleCount = 0;

    cards.forEach((card) => {
      const matchIntent = intent === 'all' || card.dataset.intent === intent;
      const matchCity = city === 'all' || card.dataset.city === city;
      const matchType = type === 'all' || card.dataset.type === type;
      const matchBudget = budget === 'all' || card.dataset.budget === budget;

      const isVisible = matchIntent && matchCity && matchType && matchBudget;
      card.style.display = isVisible ? '' : 'none';
      if (isVisible) visibleCount++;
    });

    let emptyMsg = grid.querySelector('.property-empty');
    if (visibleCount === 0) {
      if (!emptyMsg) {
        emptyMsg = document.createElement('div');
        emptyMsg.className = 'property-empty';
        emptyMsg.innerHTML = '<p>No residences match this exact criteria. Reset filters to view all curated estates.</p>';
        grid.appendChild(emptyMsg);
      }
    } else if (emptyMsg) {
      emptyMsg.remove();
    }
  };

  form.addEventListener('submit', filterProperties);
}
