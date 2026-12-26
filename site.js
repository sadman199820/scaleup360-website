(() => {
  'use strict';
  const id = name => document.getElementById(name);
  const menu = id('menu');
  const nav = id('navigation');
  const root = document.documentElement;
  const theme = id('theme');
  const mobile = matchMedia('(max-width:850px)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  function setMenu(open) {
    nav.classList.toggle('open', open);
    menu.setAttribute('aria-expanded', String(open));
  }
  menu.addEventListener('click', () => {
    const open = !nav.classList.contains('open');
    setMenu(open);
    if (open) nav.querySelector('a').focus();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && nav.classList.contains('open')) {
      setMenu(false);
      menu.focus();
    }
  });
  document.addEventListener('click', event => {
    if (!menu.contains(event.target)) setMenu(false);
  });
  document.addEventListener('focusin', event => {
    if (!nav.contains(event.target) && !menu.contains(event.target)) setMenu(false);
  });
  mobile.addEventListener('change', () => setMenu(false));

  function labelTheme() {
    theme.textContent = root.classList.contains('dark') ? 'Light mode' : 'Dark mode';
  }
  theme.addEventListener('click', () => {
    const dark = root.classList.toggle('dark');
    labelTheme();
    try { localStorage.setItem('su360-theme', dark ? 'dark' : 'light'); } catch {}
  });
  labelTheme();

  const rail = id('projects');
  function visitAnchor() {
    const name = location.hash.slice(1);
    // Bookmarks from the previous portfolio overlays should still open the project.
    if (rail && name) {
      const project = [...rail.children].find(item => item.pathname === '/case-studies/' + name);
      if (project) {
        location.replace(project.href);
        return;
      }
    }
    const target = id(name);
    if (target instanceof HTMLDetailsElement) {
      target.open = true;
      requestAnimationFrame(() => target.scrollIntoView());
    }
    for (const link of nav.querySelectorAll('a')) {
      if (link.pathname === location.pathname && link.hash === location.hash) {
        link.setAttribute('aria-current', name ? 'location' : 'page');
      } else link.removeAttribute('aria-current');
    }
  }
  visitAnchor();
  window.addEventListener('hashchange', visitAnchor);
  document.addEventListener('click', event => {
    const a = event.target.closest('a[href^="#"]');
    if (a && a.hash === location.hash) visitAnchor();
  });

  if (!rail) return;
  if ('IntersectionObserver' in window) {
    const visible = new IntersectionObserver(entries => {
      for (const entry of entries) {
        entry.target.classList.toggle('offscreen', entry.intersectionRatio < 0.45);
      }
    }, {root:rail, threshold:[0, 0.45]});
    for (const project of rail.children) visible.observe(project);
  }
  function step(direction) {
    const stride = rail.children[1].offsetLeft - rail.children[0].offsetLeft;
    const max = rail.scrollWidth - rail.clientWidth;
    const current = Math.round(rail.scrollLeft / stride);
    let left = (current + direction) * stride;
    if (direction > 0 && rail.scrollLeft >= max - 2) left = 0;
    if (direction < 0 && rail.scrollLeft < 2) left = max;
    rail.scrollTo({left, behavior: reduced.matches ? 'instant' : 'smooth'});
  }
  id('prev').addEventListener('click', () => step(-1));
  id('next').addEventListener('click', () => step(1));
})();
