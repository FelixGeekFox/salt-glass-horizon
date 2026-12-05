const wikiState = {
  entries: [],
  category: "All",
  search: "",
  currentId: "world-overview",
};

const wikiEls = {
  search: document.querySelector("[data-wiki-search]"),
  categories: document.querySelector("[data-wiki-categories]"),
  list: document.querySelector("[data-wiki-list]"),
  reader: document.querySelector("[data-wiki-reader]"),
  empty: document.querySelector("[data-wiki-empty]"),
  count: document.querySelector("[data-entry-count]"),
  updated: document.querySelector("[data-wiki-updated]"),
  toast: document.querySelector("[data-wiki-toast]"),
};

const statusClass = {
  "Confirmed": "confirmed",
  "Official Event": "event",
  "Visual Reference": "visual",
  "Open Canon": "open",
};

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function absoluteUrl(path) {
  return new URL(path, document.baseURI).href;
}

function searchText(entry) {
  return [
    entry.title,
    entry.category,
    entry.status,
    entry.kicker,
    entry.summary,
    ...entry.facts.flatMap(fact => [fact.label, fact.value]),
    ...entry.sections.flatMap(section => [section.title, ...section.paragraphs, ...(section.bullets || [])]),
  ].join(" ").toLocaleLowerCase();
}

function visibleEntries() {
  const query = wikiState.search.toLocaleLowerCase().trim();
  return wikiState.entries.filter(entry => {
    const inCategory = wikiState.category === "All" || entry.category === wikiState.category;
    return inCategory && (!query || searchText(entry).includes(query));
  });
}

function setCategory(category) {
  wikiState.category = category;
  renderCategories();
  renderList();
}

function renderCategories() {
  const categories = ["All", ...new Set(wikiState.entries.map(entry => entry.category))];
  wikiEls.categories.replaceChildren(...categories.map(category => {
    const count = category === "All" ? wikiState.entries.length : wikiState.entries.filter(entry => entry.category === category).length;
    const button = el("button", "category-button");
    button.type = "button";
    button.classList.toggle("is-active", category === wikiState.category);
    button.setAttribute("aria-pressed", String(category === wikiState.category));
    button.append(document.createTextNode(category), el("span", "", String(count)));
    button.addEventListener("click", () => setCategory(category));
    return button;
  }));
}

function navigateTo(id, { push = true, focus = true } = {}) {
  if (id === "flora") {
    location.href = "flora.html";
    return;
  }
  const entry = wikiState.entries.find(item => item.id === id);
  if (!entry) return;
  wikiState.currentId = id;
  if (push) history.pushState({ id }, "", `#${id}`);
  renderList();
  renderEntry(entry);
  if (focus) {
    wikiEls.reader.focus({ preventScroll: true });
    const top = wikiEls.reader.getBoundingClientRect().top + window.scrollY - 22;
    window.scrollTo({ top, behavior: "smooth" });
  }
}

function renderList() {
  const entries = visibleEntries();
  wikiEls.empty.hidden = entries.length !== 0;
  wikiEls.list.hidden = entries.length === 0;
  wikiEls.list.replaceChildren(...entries.map(entry => {
    const button = el("button", "entry-button");
    button.type = "button";
    button.dataset.status = entry.status;
    button.classList.toggle("is-active", entry.id === wikiState.currentId);
    button.setAttribute("aria-current", entry.id === wikiState.currentId ? "page" : "false");
    button.append(el("strong", "", entry.title), el("small", "", `${entry.category} · ${entry.status}`));
    button.addEventListener("click", () => navigateTo(entry.id));
    return button;
  }));
}

function buildCharacterDirectory(currentId) {
  const section = el("section", "character-directory");
  section.append(el("h2", "", "Character directory"));
  const grid = el("nav", "character-directory-grid");
  grid.setAttribute("aria-label", "Choose a character");

  wikiState.entries.filter(item => item.category === "Characters" && item.image).forEach(item => {
    const link = el("a", "character-directory-card");
    link.href = `#${item.id}`;
    if (item.id === currentId) link.setAttribute("aria-current", "page");
    const image = document.createElement("img");
    image.src = item.image.replace("/headshots/", "/headshots/thumbs/");
    image.alt = "";
    image.loading = "lazy";
    link.append(image, el("span", "", item.title));
    grid.append(link);
  });

  section.append(grid);
  return section;
}

function renderEntry(entry) {
  const fragment = document.createDocumentFragment();
  const breadcrumb = el("div", "reader-breadcrumb");
  breadcrumb.append(el("span", "", "Wiki"), el("span", "", "/"), el("span", "", entry.category));
  fragment.append(breadcrumb);

  const header = el("header", "reader-header");
  const heading = el("div");
  heading.append(el("p", "reader-kicker", entry.kicker), el("h1", "", entry.title), el("p", "reader-summary", entry.summary));
  const badge = el("span", "status-badge");
  badge.dataset.status = entry.status;
  badge.append(el("span", `status-dot ${statusClass[entry.status]}`), document.createTextNode(entry.status));
  header.append(heading, badge);
  if (entry.category === "Characters") fragment.append(buildCharacterDirectory(entry.id));
  fragment.append(header);

  let imageFigure = null;
  if (entry.image) {
    imageFigure = el("figure", "reader-hero-image");
    const imageLink = el("a", "reader-image-link");
    imageLink.href = entry.image;
    imageLink.target = "_blank";
    imageLink.rel = "noreferrer";
    imageLink.setAttribute("aria-label", `Open ${entry.title} image at full resolution`);
    const image = document.createElement("img");
    image.src = entry.image;
    image.alt = entry.imageAlt || "";
    image.loading = "eager";
    imageLink.append(image);
    imageFigure.append(imageLink);
    if (entry.imageNote) imageFigure.append(el("figcaption", "image-note", entry.imageNote));
  }

  let factGrid = null;
  if (entry.facts.length) {
    factGrid = el("dl", "fact-grid");
    entry.facts.forEach(fact => {
      const group = el("div");
      group.append(el("dt", "", fact.label), el("dd", "", fact.value));
      factGrid.append(group);
    });
  }

  if (entry.category === "Characters" && imageFigure && factGrid) {
    imageFigure.classList.add("character-headshot");
    const profile = el("div", "character-profile");
    profile.append(imageFigure, factGrid);
    fragment.append(profile);
  } else {
    if (imageFigure) fragment.append(imageFigure);
    if (factGrid) fragment.append(factGrid);
  }

  if (entry.gallery?.length) {
    const gallery = el("section", "reader-gallery");
    gallery.append(el("h2", "", entry.galleryTitle || "Visual references"));
    const grid = el("div", `reader-gallery-grid${entry.galleryLayout ? ` is-${entry.galleryLayout}` : ""}`);
    entry.gallery.forEach(item => {
      const figure = el("figure", item.layout ? `is-${item.layout}` : "");
      const link = el("a");
      link.href = item.full || item.src;
      link.target = "_blank";
      link.rel = "noreferrer";
      const image = document.createElement("img");
      image.src = item.src;
      image.alt = item.alt || "";
      image.loading = "lazy";
      link.append(image);
      figure.append(link, el("figcaption", "", item.title));
      grid.append(figure);
    });
    gallery.append(grid);
    fragment.append(gallery);
  }

  entry.sections.forEach(section => {
    const sectionEl = el("section", "reader-section");
    sectionEl.append(el("h2", "", section.title));
    section.paragraphs.forEach(paragraph => sectionEl.append(el("p", "", paragraph)));
    if (section.bullets?.length) {
      const list = el("ul", "reader-section-list");
      section.bullets.forEach(item => list.append(el("li", "", item)));
      sectionEl.append(list);
    }
    fragment.append(sectionEl);
  });

  if (entry.id === "reference-gallery") {
    const link = el("a", "reference-cta", "Open the Reference Gallery →");
    link.href = "reference.html";
    fragment.append(link);
  }

  if (entry.id === "bloom-and-thorn") {
    const link = el("a", "reference-cta", "Read SGH Comic →");
    link.href = "comics.html";
    fragment.append(link);
  }

  if (entry.externalLink?.href) {
    const link = el("a", "reference-cta", entry.externalLink.label || "Open related archive →");
    link.href = entry.externalLink.href;
    fragment.append(link);
  }

  if (entry.related?.length) {
    const relatedSection = el("section", "related-section");
    relatedSection.append(el("h2", "", "Related archive entries"));
    const list = el("div", "related-list");
    entry.related.forEach(id => {
      const related = wikiState.entries.find(item => item.id === id);
      if (!related) return;
      const button = el("button", "related-button", related.title);
      button.type = "button";
      button.addEventListener("click", () => navigateTo(id));
      list.append(button);
    });
    relatedSection.append(list);
    fragment.append(relatedSection);
  }

  fragment.append(el("p", "entry-source-note", `Archive status: ${entry.status}. This entry records only confirmed text, approved event material, or explicitly labelled visual-reference evidence. Unwritten details remain open.`));
  wikiEls.reader.replaceChildren(fragment);
  document.title = entry.id === "world-overview"
    ? "Wiki | Salt Glass Horizon"
    : `${entry.title} | Salt Glass Horizon Wiki`;
}

function resetWiki() {
  wikiState.category = "All";
  wikiState.search = "";
  wikiEls.search.value = "";
  renderCategories();
  renderList();
}

async function loadWiki() {
  try {
    const [archiveResponse, additionsResponse] = await Promise.all([
      fetch("wiki/entries.json?v=17"),
      fetch("wiki/maps-flora.json?v=2"),
    ]);
    if (!archiveResponse.ok) throw new Error(`Archive returned ${archiveResponse.status}`);
    if (!additionsResponse.ok) throw new Error(`Maps and flora archive returned ${additionsResponse.status}`);
    const [data, additions] = await Promise.all([archiveResponse.json(), additionsResponse.json()]);
    const entries = [...data.entries, ...additions.entries];
    wikiState.entries = entries;
    wikiEls.count.textContent = String(entries.length);
    if (wikiEls.updated && data.updated) {
      const date = new Date(`${data.updated}T00:00:00`);
      wikiEls.updated.dateTime = data.updated;
      wikiEls.updated.textContent = new Intl.DateTimeFormat("en-AU", { day: "numeric", month: "long", year: "numeric" }).format(date);
    }
    renderCategories();
    const requested = decodeURIComponent(location.hash.slice(1));
    const initial = entries.some(entry => entry.id === requested) ? requested : "world-overview";
    wikiState.currentId = initial;
    renderList();
    renderEntry(entries.find(entry => entry.id === initial));
  } catch (error) {
    console.error(error);
    const box = el("div", "reader-loading");
    box.append(el("span", "", "◇"), el("p", "", "The archive could not be opened. Please refresh or read entries.json directly."));
    wikiEls.reader.replaceChildren(box);
  }
}

wikiEls.search.addEventListener("input", event => {
  wikiState.search = event.target.value;
  renderList();
});
document.querySelector("[data-clear-wiki]").addEventListener("click", resetWiki);
document.querySelector("[data-reset-wiki]").addEventListener("click", resetWiki);
document.addEventListener("click", event => {
  const link = event.target.closest("[data-wiki-entry]");
  if (!link) return;
  event.preventDefault();
  navigateTo(link.dataset.wikiEntry);
});
document.addEventListener("keydown", event => {
  if ((event.ctrlKey || event.metaKey) && event.key.toLocaleLowerCase() === "k") {
    event.preventDefault();
    wikiEls.search.focus();
  }
});
window.addEventListener("popstate", () => {
  const id = decodeURIComponent(location.hash.slice(1)) || "world-overview";
  navigateTo(id, { push: false, focus: false });
});

loadWiki();
