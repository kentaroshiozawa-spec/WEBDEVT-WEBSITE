(function () {
  'use strict';

  var searchInput = document.getElementById('faq-search');
  var filterButtons = Array.prototype.slice.call(document.querySelectorAll('[data-faq-filter]'));
  var items = Array.prototype.slice.call(document.querySelectorAll('.faq-item'));
  var count = document.getElementById('faq-result-count');
  var emptyState = document.getElementById('faq-no-results');
  var clearButton = document.getElementById('faq-clear');

  if (!searchInput || !items.length) return;

  var activeCategory = 'all';

  function normalize(value) {
    return String(value || '').toLowerCase().replace(/\s+/g, ' ').trim();
  }

  function updateFilters() {
    var query = normalize(searchInput.value);
    var visible = 0;

    items.forEach(function (item) {
      var categoryMatches = activeCategory === 'all' || item.getAttribute('data-category') === activeCategory;
      var textMatches = !query || normalize(item.textContent).indexOf(query) !== -1;
      var matches = categoryMatches && textMatches;
      item.hidden = !matches;
      if (!matches) item.open = false;
      if (matches) visible++;
    });

    if (count) {
      count.textContent = visible + (visible === 1 ? ' question found' : ' questions found');
    }
    if (emptyState) emptyState.hidden = visible !== 0;
  }

  filterButtons.forEach(function (button) {
    button.addEventListener('click', function () {
      activeCategory = button.getAttribute('data-faq-filter') || 'all';
      filterButtons.forEach(function (other) {
        var selected = other === button;
        other.classList.toggle('active', selected);
        other.classList.toggle('btn-primary', selected);
        other.classList.toggle('btn-outline-primary', !selected);
        other.setAttribute('aria-pressed', String(selected));
      });
      updateFilters();
    });
  });

  searchInput.addEventListener('input', updateFilters);

  if (clearButton) {
    clearButton.addEventListener('click', function () {
      searchInput.value = '';
      activeCategory = 'all';
      filterButtons.forEach(function (button) {
        var selected = button.getAttribute('data-faq-filter') === 'all';
        button.classList.toggle('active', selected);
        button.classList.toggle('btn-primary', selected);
        button.classList.toggle('btn-outline-primary', !selected);
        button.setAttribute('aria-pressed', String(selected));
      });
      updateFilters();
      searchInput.focus();
    });
  }

  // Keep the accordion tidy: opening one answer closes the others.
  items.forEach(function (item) {
    item.addEventListener('toggle', function () {
      if (!item.open) return;
      items.forEach(function (other) {
        if (other !== item) other.open = false;
      });
    });
  });

  updateFilters();
})();
