(function () {
  'use strict';

  var toggler = document.querySelector('.navbar-toggler');
  var nav = document.getElementById('site-navigation');

  if (!toggler || !nav) return;

  function isDesktop() {
    return window.innerWidth >= 768;
  }

  function setMenuState(open) {
    nav.classList.toggle('show', open);
    nav.classList.toggle('collapse', !open || isDesktop());
    toggler.setAttribute('aria-expanded', String(open));
  }

  setMenuState(false);

  toggler.addEventListener('click', function () {
    var expanded = toggler.getAttribute('aria-expanded') === 'true';
    setMenuState(!expanded);
  });

  nav.addEventListener('click', function (event) {
    var link = event.target.closest('a.nav-link, a.btn');
    if (link && !isDesktop()) {
      setMenuState(false);
    }
  });

  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && toggler.getAttribute('aria-expanded') === 'true') {
      setMenuState(false);
      toggler.focus();
    }
  });

  window.addEventListener('resize', function () {
    if (isDesktop()) {
      nav.classList.remove('show');
      nav.classList.add('collapse');
      toggler.setAttribute('aria-expanded', 'false');
    } else if (toggler.getAttribute('aria-expanded') === 'true') {
      nav.classList.remove('collapse');
      nav.classList.add('show');
    }
  }, { passive: true });
})();