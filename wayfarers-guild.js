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
  let viewer, viewerOpener;
  function openArtwork(art, opener = document.activeElement) {
    if (!viewer) {
      viewer = make('dialog', 'guild-viewer');
      viewer.setAttribute('aria-label', 'Expanded illustration');
      const close = make('button', 'guild-button guild-viewer-close', '×');
      close.type = 'button';
      close.setAttribute('aria-label', 'Close illustration');
      close.addEventListener('click', () => viewer.close());
      viewer.append(close, make('div', 'guild-viewer-content'));
      viewer.addEventListener('close', () => {
        if (viewerOpener?.isConnected) viewerOpener.focus({ preventScroll: true });
      });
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
    viewer.setAttribute('aria-label', art.title || 'Expanded illustration');
    viewer.classList.toggle('guild-invitation-viewer', Boolean(art.invitation));
    if (art.invitation) content.append(document.querySelector('[data-guild-invitation-text]').content.cloneNode(true));
    if (art.credit) content.append(make('p', 'guild-credit', art.credit));
    viewerOpener = opener;
    viewer.showModal();
  }
  const invitation = root.querySelector('[data-guild-invitation]');
  invitation?.addEventListener('click', event => {
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    if (typeof HTMLDialogElement === 'undefined' || !HTMLDialogElement.prototype.showModal) return;
    event.preventDefault();
    openArtwork({
      src: invitation.href,
      title: 'Invitation to the Wayfarer’s Guild',
      alt: 'A parchment invitation decorated with gold compass stars, a red wax seal, and a glowing portal above Ardessa’s harbour. The complete letter is available under Read the invitation text.',
      invitation: true
    }, invitation);
  });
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
    for (const [key, kind] of [['locations', 'location'], ['profiles', 'profile']]) {
      root.querySelector(`[data-guild-${key}]`).replaceChildren(...data[key].map(item => expandable(item, kind)));
    }
    const button = root.querySelector('[data-scene-next]');
    const sprite = root.querySelector('[data-scene-sprite]');
    const quote = root.querySelector('[data-scene-quote]');
    const shuffle = values => {
      const result = [...values];
      for (let i = result.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [result[i], result[j]] = [result[j], result[i]];
      }
      return result;
    };
    let queue = [], previousSprite, previousQuotes = {};
    function refill() {
      const lines = data.scene.map(group => {
        const choices = shuffle(group.quotes);
        if (choices[0] === previousQuotes[group.sprite]) [choices[0], choices[1]] = [choices[1], choices[0]];
        return choices;
      });
      let last = previousSprite;
      for (let round = 0; round < 5; round++) {
        const order = shuffle(data.scene.map((_, index) => index));
        if (data.scene[order[0]].sprite === last) [order[0], order[1]] = [order[1], order[0]];
        for (const index of order) queue.push({ sprite: data.scene[index].sprite, text: lines[index][round] });
        last = data.scene[order.at(-1)].sprite;
      }
    }
    // Preload the eight small transparent sprites; retain the same button/focus.
    data.scene.forEach(group => { const image = new Image(); image.src = 'assets/wayfarers-guild/scene/' + group.sprite; });
    function nextScene() {
      if (!queue.length) refill();
      const selected = queue.shift();
      previousSprite = selected.sprite;
      previousQuotes[selected.sprite] = selected.text;
      sprite.src = 'assets/wayfarers-guild/scene/' + selected.sprite;
      quote.textContent = selected.text;
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
        sprite.getAnimations().forEach(animation => animation.cancel());
        sprite.animate([{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'translateY(0)' }], { duration: 260, easing: 'ease-out' });
      }
    }
    nextScene();
    button.disabled = false;
    button.addEventListener('click', nextScene);
    root.querySelector('[data-guild-loading]').hidden = true;
    revealHash();
    window.addEventListener('hashchange', revealHash);
  }
  fetch('wayfarers-guild-data.json?v=7')
    .then(response => { if (!response.ok) throw new Error('Guild data unavailable'); return response.json(); })
    .then(value => { data = value; render(); })
    .catch(() => {
      root.querySelector('[data-guild-loading]').textContent = 'The Guild collections could not be loaded. Please refresh to try again. You can still visit the community using the links below.';
    });
})();
