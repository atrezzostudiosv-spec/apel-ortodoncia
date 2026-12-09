const modules = {
  'ATZ-SEC-004': './library/secciones/ATZ-SEC-004.js',
  'ATZ-SEC-007': './library/secciones/ATZ-SEC-007.js',
};

for (const [id, file] of Object.entries(modules)) {
  const element = document.querySelector(`[data-atz-id="${id}"]`);
  if (!element) continue;
  import(file).then(({ mount }) => {
    if (id !== 'ATZ-SEC-004') return mount(element);
    const narrow = matchMedia('(max-width: 760px)');
    const scene = mount(element, { reduced: narrow.matches });
    narrow.addEventListener('change', event => scene.setReduced(event.matches));
    return scene;
  }).catch(error => {
    console.error(`APEL: ${id}`, error);
  });
}

// Mark only navigable HTML routes within this deployment. The original engine
// retains its own same-document, modifier-key, download and reduced-motion guards.
const siteRoot = new URL('../', import.meta.url);
for (const link of document.querySelectorAll('a[href]')) {
  let url;
  try { url = new URL(link.href, location.href); } catch { continue; }
  if (url.origin === siteRoot.origin &&
      url.pathname.startsWith(siteRoot.pathname) &&
      !url.pathname.startsWith(siteRoot.pathname + 'assets/') &&
      (url.pathname.endsWith('/') || url.pathname.endsWith('/index.html'))) {
    link.dataset.atzLink = '';
    link.dataset.atzEffect = 'split';
  }
}

if (window.AtrezzoTransitions) {
  new window.AtrezzoTransitions({
    defaultEffect: 'split',
    coverColor: '#643608',
    coverMs: 480,
    revealMs: 560,
    showLabel: false,
  });
}

const gallery = document.querySelector('[data-gallery]');
if (gallery) {
  const dialog = gallery.querySelector('dialog');
  const photo = dialog.querySelector('img');
  let trigger = null;
  gallery.addEventListener('click', event => {
    const anchor = event.target.closest('[data-gallery-photo]');
    if (!anchor || event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    trigger = anchor;
    photo.src = anchor.href;
    photo.alt = anchor.querySelector('img').alt;
    dialog.showModal();
  });
  dialog.addEventListener('close', () => trigger?.focus());
}

const studio = document.querySelector('[data-studio]');
if (studio) {
  const pieces = Array.from(studio.querySelectorAll('[data-piece]'));
  const choose = studio.querySelector('[data-piece-select]');
  const palette = studio.querySelector('[data-colour-select]');
  const diagram = studio.querySelector('svg');

  function setColour(piece) {
    piece.setAttribute('fill', palette.value);
  }

  choose.addEventListener('change', () => {
    palette.value = pieces[Number(choose.value)].getAttribute('fill');
  });
  palette.addEventListener('change', () => setColour(pieces[Number(choose.value)]));
  studio.querySelector('[data-apply-all]').addEventListener('click', () => pieces.forEach(setColour));
  studio.querySelector('[data-reset]').addEventListener('click', () => {
    palette.selectedIndex = 0;
    choose.selectedIndex = 0;
    pieces.forEach(setColour);
  });
  studio.querySelector('[data-export]').addEventListener('click', () => {
    const blob = new Blob([new XMLSerializer().serializeToString(diagram)], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'apel-ligas.svg';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  });
}

// CareWell Navbar adaptation: compact sticky header, responsive disclosure,
// native submenu keyboard/touch controls, and fine-pointer desktop hover.
const nav = document.querySelector('.primary-navigation');
if (nav) {
  const header = nav.closest('.unit-header');
  const row = nav.closest('.header-row');
  const desktop = matchMedia('(min-width: 1280px)');
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const groups = [...nav.querySelectorAll('.header-disclosure')];
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'carewell-menu-toggle';
  toggle.setAttribute('aria-label', nav.getAttribute('aria-label'));
  toggle.setAttribute('aria-controls', 'apel-primary-navigation');
  toggle.setAttribute('aria-expanded', 'false');
  toggle.innerHTML = '<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M3 6h18M3 12h18M3 18h18"/></svg>';
  nav.id = 'apel-primary-navigation';
  row.insertBefore(toggle, nav);
  header.dataset.carewellNav = '';
  const closeGroups = () => groups.forEach(group => { group.open = false; });
  const setMenu = open => {
    toggle.setAttribute('aria-expanded', String(open));
    header.dataset.menuOpen = String(open);
    if (!open) closeGroups();
  };
  setMenu(false);
  toggle.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));
  toggle.addEventListener('keydown', event => {
    if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
      event.preventDefault();
      setMenu(false);
    }
  });
  desktop.addEventListener('change', () => setMenu(false));
  for (const group of groups) {
    group.addEventListener('pointerenter', event => {
      if (!fine.matches || !desktop.matches || event.pointerType !== 'mouse') return;
      groups.forEach(other => { if (other !== group) other.open = false; });
      group.open = true;
    });
    group.addEventListener('pointerleave', event => {
      if (!fine.matches || !desktop.matches || event.pointerType !== 'mouse') return;
      if (!group.contains(document.activeElement)) group.open = false;
    });
    group.addEventListener('focusout', event => {
      if (!group.contains(event.relatedTarget) && !group.matches(':hover')) group.open = false;
    });
  }
  nav.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    const open = event.target.closest('.header-disclosure[open]');
    if (open) {
      event.preventDefault();
      open.open = false;
      open.querySelector('summary').focus();
    } else if (!desktop.matches && toggle.getAttribute('aria-expanded') === 'true') {
      event.preventDefault();
      setMenu(false);
      toggle.focus();
    }
  });
  document.addEventListener('pointerdown', event => {
    if (!header.contains(event.target)) setMenu(false);
  });
  const onScroll = () => header.classList.toggle('carewell-scrolled', window.scrollY > 8);
  onScroll();
  window.addEventListener('scroll', onScroll, {passive:true});
}

// CareWell PageHero: contextual breadcrumb sourced from the current unit's
// existing navigation and the real page title, never from demo content.
const main = document.querySelector('main');
if (main && nav) {
  const title = main.querySelector('.interior-title h1, .treatment-cover h1, .profile-cover h1');
  const home = nav.querySelector(':scope > ul > li:first-child > a');
  if (title && home) {
    const labels = { es:'Ruta de navegación', en:'Breadcrumb', de:'Brotkrumennavigation' };
    const crumb = document.createElement('nav');
    crumb.className = 'carewell-breadcrumb';
    crumb.setAttribute('aria-label', labels[document.documentElement.lang] || labels.es);
    const link = home.cloneNode(true);
    link.removeAttribute('aria-current');
    const separator = document.createElement('span');
    separator.setAttribute('aria-hidden', 'true');
    separator.textContent = '›';
    const current = document.createElement('span');
    current.setAttribute('aria-current', 'page');
    current.textContent = title.textContent;
    crumb.append(link, separator, current);
    title.before(crumb);
  }
  // CareWell ServiceDetail: article first, related navigation card second.
  // Existing content, anchors and accessibility remain intact.
  for (const section of main.querySelectorAll('.treatment-reading, .profile-history')) {
    const article = section.querySelector(':scope > article');
    if (article) section.prepend(article);
  }
  // CareWell ServiceCard: preserve the original list/anchors and turn each
  // service item into a navigable card, no fabricated descriptions or icons.
  for (const list of main.querySelectorAll('.care-columns .link-list, .method-links .link-list')) {
    list.classList.add('carewell-services-grid');
  }
  // CareWell InfoBar: four actual APEL destinations (not fictional hours,
  // emergency availability, or contact details). Reuses marked Split links.
  const hero = main.querySelector('.carewell-hero');
  if (hero) {
    const items = [...nav.querySelectorAll(':scope > ul > li')];
    const dental = nav.closest('.unit-header').classList.contains('unit-header-d');
    const indexes = dental ? [1,2,3,5] : [1,2,3,9];
    const labels = {es:'Accesos rápidos',en:'Quick links',de:'Schnellzugriff'};
    const bar = document.createElement('nav');
    bar.className = 'carewell-info-bar';
    bar.setAttribute('aria-label', labels[document.documentElement.lang] || labels.es);
    for (const index of indexes) {
      const item = items[index];
      if (!item) continue;
      const candidates = [...item.querySelectorAll('a[href]')];
      const first = candidates.reduce((shortest, candidate) =>
        !shortest || candidate.pathname.length < shortest.pathname.length ? candidate : shortest, null);
      if (!first) continue;
      const link = first.cloneNode(true);
      link.removeAttribute('aria-current');
      const arrow = document.createElement('span');
      arrow.textContent = '→';
      arrow.setAttribute('aria-hidden', 'true');
      link.append(arrow);
      bar.append(link);
    }
    if (bar.childElementCount === 4) hero.after(bar);
  }
}
