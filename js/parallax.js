(function () {
  'use strict';

  var prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReduced) return;

  var sections = Array.prototype.slice.call(
    document.querySelectorAll('.hero, .faq-hero, .report-hero, .track-hero, .volunteer-section')
  );
  if (!sections.length) return;

  var ticking = false;

  function updateParallax() {
    ticking = false;
    var vh = window.innerHeight || document.documentElement.clientHeight || 800;

    sections.forEach(function (section) {
      var rect = section.getBoundingClientRect();
      if (rect.bottom < -260 || rect.top > vh + 260) return;

      var totalTravel = vh + rect.height;
      var progress = (vh - rect.top) / (totalTravel || 1);
      var centered = Math.max(-1, Math.min(1, (progress - 0.5) * 2));

      var bgShift = (-centered * 150).toFixed(1);
      var midShift = (-centered * 95).toFixed(1);
      var textShift = (centered * 46).toFixed(1);

      section.style.setProperty('--fw-parallax-y', bgShift + 'px');
      section.style.setProperty('--fw-parallax-mid', midShift + 'px');
      section.style.setProperty('--fw-parallax-slow', textShift + 'px');
    });
  }

  function onScroll() {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(updateParallax);
    }
  }

  updateParallax();
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
})();