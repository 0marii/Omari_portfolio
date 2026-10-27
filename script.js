/**
 * Mohammed Al-Omari — Portfolio
 * Mobile nav · smooth anchors · header scroll · reveal · project modal
 */
(function () {
  'use strict';

  const header = document.querySelector('.site-header');
  const toggle = document.querySelector('.nav__toggle');
  const drawer = document.getElementById('nav-drawer');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function closeMenu() {
    if (!toggle || !drawer) return;
    toggle.setAttribute('aria-expanded', 'false');
    drawer.classList.remove('is-open');
    drawer.hidden = true;
    document.body.classList.remove('nav-open');
  }

  function openMenu() {
    if (!toggle || !drawer) return;
    toggle.setAttribute('aria-expanded', 'true');
    drawer.hidden = false;
    drawer.classList.add('is-open');
    document.body.classList.add('nav-open');
  }

  if (toggle && drawer) {
    toggle.addEventListener('click', () => {
      const open = toggle.getAttribute('aria-expanded') === 'true';
      if (open) closeMenu();
      else openMenu();
    });

    drawer.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', closeMenu);
    });
  }

  const navLinks = document.querySelectorAll('.nav__menu a[href^="#"]');

  document.querySelectorAll('a[href^="#"]').forEach((link) => {
    link.addEventListener('click', (e) => {
      const id = link.getAttribute('href').slice(1);
      if (!id) return;
      const target = document.getElementById(id);
      if (!target) return;
      e.preventDefault();
      target.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
    });
  });

  if (header) {
    const onScroll = () => {
      header.classList.toggle('is-scrolled', window.scrollY > 8);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  const sections = document.querySelectorAll('section[id]');

  if (sections.length && navLinks.length && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const id = entry.target.id;
          navLinks.forEach((link) => {
            link.classList.toggle('active', link.getAttribute('href') === `#${id}`);
          });
        });
      },
      { rootMargin: '-40% 0px -50% 0px', threshold: 0 }
    );
    sections.forEach((section) => observer.observe(section));
  }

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

  /* —— Project modal —— */
  const modal = document.getElementById('project-modal');
  const modalMeta = document.getElementById('project-modal-meta');
  const modalTitle = document.getElementById('project-modal-title');
  const modalTeaser = document.getElementById('project-modal-teaser');
  const modalBody = document.getElementById('project-modal-body');
  const modalDialog = modal && modal.querySelector('.project-modal__dialog');
  let lastFocus = null;

  function getFocusable(root) {
    return Array.from(
      root.querySelectorAll(
        'a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])'
      )
    ).filter((el) => !el.hasAttribute('disabled') && el.offsetParent !== null);
  }

  function openProjectModal(item) {
    if (!modal || !modalDialog) return;
    closeMenu();

    const trigger = item.querySelector('.work-item__trigger');
    const detail = item.querySelector('.work-item__detail');
    if (!trigger || !detail) return;

    lastFocus = document.activeElement;

    modalMeta.textContent = trigger.querySelector('.work-item__meta')?.textContent?.trim() || '';
    modalTitle.textContent = trigger.querySelector('.work-item__title')?.textContent?.trim() || '';
    modalTeaser.textContent = trigger.querySelector('.work-item__teaser')?.textContent?.trim() || '';
    modalBody.innerHTML = detail.innerHTML;

    modal.hidden = false;
    document.body.classList.add('modal-open');

    const closeBtn = modal.querySelector('.project-modal__close');
    (closeBtn || modalDialog).focus();
  }

  function closeProjectModal() {
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    document.body.classList.remove('modal-open');
    if (modalBody) modalBody.innerHTML = '';
    if (lastFocus && typeof lastFocus.focus === 'function') {
      lastFocus.focus();
    }
    lastFocus = null;
  }

  document.querySelectorAll('[data-project]').forEach((item) => {
    const trigger = item.querySelector('.work-item__trigger');
    if (!trigger) return;
    trigger.addEventListener('click', () => openProjectModal(item));
  });

  if (modal) {
    modal.addEventListener('click', (e) => {
      if (e.target.closest('[data-modal-close]')) closeProjectModal();
    });

    modal.addEventListener('keydown', (e) => {
      if (e.key !== 'Tab' || modal.hidden || !modalDialog) return;
      const focusable = getFocusable(modalDialog);
      if (!focusable.length) {
        e.preventDefault();
        modalDialog.focus();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    });
  }

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (modal && !modal.hidden) {
      closeProjectModal();
      return;
    }
    closeMenu();
  });
})();
