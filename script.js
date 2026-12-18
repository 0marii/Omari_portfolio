/**
 * Mohammed Al-Omari — Portfolio
 * Mobile nav · smooth anchors · header scroll · reveal
 */
(function () {
  'use strict';

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const reveals = document.querySelectorAll('.reveal');
  if (reducedMotion) {
    reveals.forEach((el) => el.classList.add('is-visible'));
  } else if ('IntersectionObserver' in window) {
    const revealObs = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-visible');
          obs.unobserve(entry.target);
        });
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.08 }
    );
    reveals.forEach((el) => revealObs.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add('is-visible'));
  }

  function followPreviousProjectLink() {
    if (location.hash === '#work') location.replace('/projects');
    if (location.hash === '#syncflow') location.replace('/projects#syncflow');
  }
  followPreviousProjectLink();
  window.addEventListener('hashchange', followPreviousProjectLink);

})();
