(() => {
  const system = matchMedia('(prefers-color-scheme: dark)');
  const key = 'portfolio-theme';
  let choice;
  try { choice = localStorage.getItem(key); } catch {}
  function apply() {
    const theme = choice === 'dark' || choice === 'light' ? choice : system.matches ? 'dark' : 'light';
    document.documentElement.dataset.theme = theme;
    const dark = theme === 'dark';
    const button = document.querySelector('.theme-switch');
    if (button) {
      button.firstElementChild.textContent = dark ? '☀' : '☾';
      button.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
      button.title = button.getAttribute('aria-label');
    }
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#0e0e10' : '#faf9f7');
  }
  apply();
  system.addEventListener('change', apply);
  window.addEventListener('storage', event => {
    if (event.key === key || event.key === null) { choice = event.newValue; apply(); }
  });
  document.addEventListener('DOMContentLoaded', () => {
    const nav = document.querySelector('.site-nav');
    const theme = nav.querySelector('.theme-switch');
    const menu = nav.querySelector('.site-menu-toggle');
    theme.hidden = menu.hidden = false;
    apply();
    theme.onclick = () => {
      choice = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem(key, choice); } catch {}
      apply();
    };
    const close = () => menu.setAttribute('aria-expanded', 'false');
    menu.onclick = () => {
      const opening = menu.getAttribute('aria-expanded') !== 'true';
      menu.setAttribute('aria-expanded', String(opening));
      if (opening) nav.querySelector('.site-links a').focus();
    };
    for (const link of nav.querySelectorAll('.site-links a')) {
      if (link.origin === location.origin && link.pathname === location.pathname && !link.hash)
        link.setAttribute('aria-current', 'page');
    }
    nav.addEventListener('keydown', event => {
      event.stopPropagation();
      if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') { close(); menu.focus(); }
    });
    document.addEventListener('click', event => {
      if (!nav.contains(event.target) || event.target.closest('a')) close();
    });
    nav.addEventListener('focusout', event => { if (!nav.contains(event.relatedTarget)) close(); });
  });
})();
