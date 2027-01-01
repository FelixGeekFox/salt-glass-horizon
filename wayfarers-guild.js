(() => {
  'use strict';
  const root = document.querySelector('[data-guild]');
  if (!root) return;
  const make = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  };
  const safeURL = value => {
    if (typeof value !== 'string' || !value.trim()) return null;
    try {
      const url = new URL(value, document.baseURI);
      return ['https:', 'http:'].includes(url.protocol) ? url.href : null;
    } catch { return null; }
  };
  const paragraphs = (parent, values = []) => values.forEach(value => parent.append(make('p', '', value)));
  let data;
  let lastQuest = -1;
  let lastAdvice = -1;
  const randomIndex = (length, previous) => {
    if (length < 2) return 0;
    if (previous < 0) return Math.floor(Math.random() * length);
    const selected = Math.floor(Math.random() * (length - 1));
    return selected >= previous && previous >= 0 ? selected + 1 : selected;
  };
  function link(label, href, className = 'guild-button') {
    const url = safeURL(href);
    if (!url) return null;
    const node = make('a', className, label);
    node.href = url;
    return node;
  }
  function artwork(key, { expandable = false, decorative = false } = {}) {
    const art = typeof key === 'object' ? key : data.art[key];
    const figure = make('figure', 'guild-art');
    const url = safeURL(art?.src);
    if (!url) {
      figure.classList.add('guild-art-pending');
      figure.append(make('span', 'guild-art-mark', '✦'), make('figcaption', '', 'Illustration to come'));
      return figure;
    }
    const img = make('img');
    img.src = url;
    img.alt = decorative ? '' : art.alt || '';
    img.loading = 'lazy';
    if (art.width && art.height) { img.width = art.width; img.height = art.height; }
    const fallback = () => {
      figure.replaceChildren(make('figcaption', 'guild-note', 'Illustration unavailable'));
      figure.classList.add('guild-art-pending');
    };
    img.addEventListener('error', fallback, { once: true });
    if (expandable) {
      const button = make('button', 'guild-image-button');
      button.type = 'button';
      button.setAttribute('aria-label', `Enlarge ${art.alt || 'illustration'}`);
      button.append(img);
      button.addEventListener('click', () => openArtwork(art));
      figure.append(button);
    } else figure.append(img);
    if (art.credit && !decorative) figure.append(make('figcaption', 'guild-credit', art.credit));
    return figure;
  }
  let viewer;
  function openArtwork(art) {
    if (!viewer) {
      viewer = make('dialog', 'guild-viewer');
      viewer.setAttribute('aria-label', 'Expanded illustration');
      const close = make('button', 'guild-button guild-viewer-close', 'Close illustration');
      close.type = 'button';
      close.addEventListener('click', () => viewer.close());
      viewer.append(close, make('div', 'guild-viewer-content'));
      // Keep the global navigation's Escape handler from moving modal focus.
      viewer.addEventListener('keydown', event => { if (event.key === 'Escape') event.stopPropagation(); });
      viewer.addEventListener('click', event => { if (event.target === viewer) viewer.close(); });
      document.body.append(viewer);
    }
    const image = make('img');
    image.src = safeURL(art.full || art.src);
    image.alt = art.alt || '';
    const content = viewer.querySelector('.guild-viewer-content');
    content.replaceChildren(image);
    if (art.credit) content.append(make('p', 'guild-credit', art.credit));
    viewer.showModal();
  }
  function expandable(item, kind) {
    const details = make('details', `guild-card guild-${kind}`);
    details.id = item.id;
    const summary = make('summary');
    const pendingArchive = kind === 'archive' && !data.art[item.art || item.id];
    if (!pendingArchive) summary.append(artwork(item.art || item.id, { decorative: true }));
    const heading = make('span', 'guild-card-heading');
    if (item.symbol) heading.append(make('span', 'guild-symbol', item.symbol));
    heading.append(make('span', 'guild-card-title', item.title));
    if (item.role || item.label) heading.append(make('span', 'guild-eyebrow', item.role || item.label));
    if (pendingArchive) heading.append(make('span', 'guild-note', 'Archive material to come'));
    heading.append(make('span', 'guild-expand-label', 'Open +'));
    summary.append(heading);
    details.append(summary);
    const body = make('div', 'guild-card-body');
    if (item.summary) body.append(make('p', '', item.summary));
    if (item.prompt) body.append(make('p', 'guild-prompt', item.prompt));
    paragraphs(body, item.paragraphs);
    if (item.scenario) body.append(make('p', '', item.scenario));
    if (data.art[item.art || item.id]) {
      if (kind === 'location') {
        const view = make('button', 'guild-button guild-location-view', `View full illustration: ${item.title}`);
        view.type = 'button';
        view.addEventListener('click', () => openArtwork(data.art[item.art || item.id]));
        body.append(view);
      } else if (kind !== 'profile') body.append(artwork(item.art || item.id, { expandable: true }));
    }
    if (item.notice) { body.append(make('h3', '', 'Library Notice'), make('blockquote', '', item.notice)); }
    for (const section of item.sections || []) {
      body.append(make('h3', '', section.title));
      paragraphs(body, section.paragraphs);
    }
    for (const art of item.gallery || []) body.append(artwork(art, { expandable: true }));
    if (item.note) body.append(make('p', 'guild-note', item.note));
    for (const reference of item.links || []) {
      const anchor = link(reference.label, reference.href);
      if (anchor) { if (reference.download) anchor.download = ''; body.append(anchor); }
    }
    if (item.communityPost) {
      const anchor = link('Open this community challenge', item.communityPost);
      if (anchor) body.append(anchor);
    }
    if (item.reader) {
      const anchor = link('Read the comic', item.reader);
      if (anchor) body.append(anchor);
    }
    if (item.download) {
      const anchor = link('Download resource', item.download);
      if (anchor) { anchor.download = ''; body.append(anchor); }
    }
    if (kind === 'archive' && !item.reader && !item.download && !data.art[item.art || item.id] && !item.gallery?.length) {
      body.append(make('p', 'guild-note', 'This archive item is still to be added.'));
    }
    details.append(body);
    details.addEventListener('toggle', () => {
      heading.querySelector('.guild-expand-label').textContent = details.open ? 'Close −' : 'Open +';
    });
    return details;
  }
  function revealHash() {
    if (!location.hash) return;
    let target;
    try { target = document.getElementById(decodeURIComponent(location.hash.slice(1))); } catch { return; }
    if (target?.matches('details')) {
      target.open = true;
      target.scrollIntoView({ block: 'start' });
    }
  }
  function render() {
    root.querySelector('[data-guild-banner]').replaceChildren(artwork('banner'));
    root.querySelector('[data-guild-navigation]').replaceChildren(...data.navigation.map(item => {
      const anchor = link('', `#${item.id}`, 'guild-nav-card');
      anchor.append(artwork(item.art, { decorative: true }), make('span', '', item.title));
      return anchor;
    }));
    for (const [key, kind] of [['locations', 'location'], ['profiles', 'profile'], ['quests', 'quest'], ['destinations', 'destination'], ['archives', 'archive']]) {
      root.querySelector(`[data-guild-${key}]`).replaceChildren(...data[key].map(item => expandable(item, kind)));
    }
    root.querySelector('[data-guild-portal]').replaceChildren(artwork('portal', { expandable: true }));
    const random = root.querySelector('[data-guild-random]');
    random.disabled = !data.quests.length;
    random.addEventListener('click', () => {
      lastQuest = randomIndex(data.quests.length, lastQuest);
      const item = data.quests[lastQuest];
      const selected = document.getElementById(item.id);
      selected.open = true;
      selected.querySelector('summary').focus({ preventScroll: true });
      selected.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
      root.querySelector('[data-guild-quest-status]').textContent = `Your quest: ${item.title}. ${item.prompt}`;
    });
    const advice = root.querySelector('[data-guild-advice]');
    advice.disabled = !data.advice.length;
    if (data.art['chibi-ygarr']) advice.prepend(artwork('chibi-ygarr', { decorative: true }));
    advice.addEventListener('click', () => {
      lastAdvice = randomIndex(data.advice.length, lastAdvice);
      const selected = data.advice[lastAdvice];
      root.querySelector('[data-guild-advice-output]').textContent = `“${selected.text}”`;
      root.querySelector('[data-guild-advice-credit]').textContent = selected.label;
    });
    root.querySelector('[data-guild-loading]').hidden = true;
    revealHash();
    window.addEventListener('hashchange', revealHash);
  }
  fetch('wayfarers-guild-data.json?v=3')
    .then(response => { if (!response.ok) throw new Error('Guild data unavailable'); return response.json(); })
    .then(value => { data = value; render(); })
    .catch(() => {
      root.querySelector('[data-guild-loading]').textContent = 'The Guild collections could not be loaded. Please refresh to try again. You can still visit the community using the links below.';
    });
})();
