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

const realmNames = {
  ardessa: "Ardessa",
  ternovya: "Ternovya",
  irdain: "Irdain",
  "forest-court": "The Forest Court",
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

function focusReader() {
  wikiEls.reader.focus({ preventScroll: true });
  const top = wikiEls.reader.getBoundingClientRect().top + window.scrollY - 22;
  window.scrollTo({ top, behavior: "smooth" });
}

function breadcrumbLink(label, href, entryId = "") {
  const link = el("a", "", label);
  link.href = href;
  if (entryId) link.dataset.wikiEntry = entryId;
  return link;
}

function entryBreadcrumb(entry) {
  const breadcrumb = el("nav", "reader-breadcrumb");
  breadcrumb.setAttribute("aria-label", "Breadcrumb");
  const parts = [breadcrumbLink("Wiki", "wiki.html")];
  const realmId = entry.id in realmNames
    ? entry.id
    : entry.related?.find(id => id in realmNames);

  if (entry.category === "Characters") {
    parts.push(breadcrumbLink("Characters", "#characters", "characters"));
  } else if (entry.id === "maps-geography" || entry.category === "Places") {
    parts.push(breadcrumbLink("Realms & Places", "realms.html#realms-places"));
    if (realmId && entry.id !== realmId) parts.push(breadcrumbLink(realmNames[realmId], `#${realmId}`, realmId));
  } else if (entry.id === "peoples" || entry.id === "bestiary" || entry.id.startsWith("flora-")) {
    parts.push(breadcrumbLink("Field Guides", "realms.html#field-guides"));
    if (entry.id.startsWith("flora-")) parts.push(breadcrumbLink("Flora", "flora.html"));
  } else {
    parts.push(breadcrumbLink("World Lore", "realms.html#world-lore"));
  }
  parts.push(el("span", "", entry.title));
  parts.forEach((part, index) => {
    if (index) breadcrumb.append(el("span", "reader-breadcrumb-separator", "›"));
    breadcrumb.append(part);
  });
  return breadcrumb;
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
  if (id === "characters") {
    wikiState.currentId = id;
    if (push) history.pushState({ id }, "", "#characters");
    renderList();
    renderCharacterHome();
    if (focus) focusReader();
    return;
  }
  const entry = wikiState.entries.find(item => item.id === id);
  if (!entry) return;
  wikiState.currentId = id;
  if (push) history.pushState({ id }, "", `#${id}`);
  renderList();
  renderEntry(entry);
  if (focus) {
    focusReader();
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

  wikiState.entries.filter(item => item.category === "Characters").forEach(item => {
    const link = el("a", "character-directory-card");
    link.href = `#${item.id}`;
    link.dataset.wikiEntry = item.id;
    if (item.id === currentId) link.setAttribute("aria-current", "page");
    if (item.image) {
      const image = document.createElement("img");
      image.src = item.image.replace("/headshots/", "/headshots/thumbs/");
      image.alt = "";
      image.loading = "lazy";
      link.append(image);
    } else {
      link.append(el("span", "character-directory-placeholder", "◇"));
    }
    link.append(el("span", "", item.title));
    grid.append(link);
  });

  section.append(grid);
  return section;
}

function renderCharacterHome() {
  const characters = wikiState.entries.filter(item => item.category === "Characters");
  const fragment = document.createDocumentFragment();
  const breadcrumb = el("nav", "reader-breadcrumb");
  breadcrumb.setAttribute("aria-label", "Breadcrumb");
  breadcrumb.append(breadcrumbLink("Wiki", "wiki.html"), el("span", "reader-breadcrumb-separator", "›"), el("span", "", "Characters"));
  fragment.append(breadcrumb);

  const header = el("header", "reader-header character-home-header");
  const heading = el("div");
  heading.append(
    el("p", "reader-kicker", "Published cast directory"),
    el("h1", "", "Characters"),
    el("p", "reader-summary", "Browse every published character by name or narrow the directory by their primary realm connection.")
  );
  header.append(heading);
  fragment.append(header);

  const controls = el("div", "character-home-controls");
  const searchLabel = el("label", "character-home-search");
  searchLabel.append(el("span", "sr-only", "Search characters by name"));
  const search = document.createElement("input");
  search.type = "search";
  search.placeholder = "Search characters by name…";
  search.autocomplete = "off";
  searchLabel.append(search);
  const filters = el("div", "character-home-filters");
  filters.setAttribute("aria-label", "Filter characters by realm");
  const grid = el("div", "character-home-grid");
  let activeRealm = "";

  function characterRealm(character) {
    return character.related?.find(id => id in realmNames) || "";
  }
  function renderCards() {
    const query = search.value.trim().toLocaleLowerCase();
    const visible = characters.filter(character => (!activeRealm || characterRealm(character) === activeRealm)
      && (!query || character.title.toLocaleLowerCase().includes(query)));
    if (!visible.length) {
      grid.replaceChildren(el("p", "character-home-empty", "No published characters match that name and realm."));
      return;
    }
    grid.replaceChildren(...visible.map(character => {
      const link = el("a", "character-home-card");
      link.href = `#${character.id}`;
      link.dataset.wikiEntry = character.id;
      let image;
      if (character.image) {
        image = document.createElement("img");
        image.src = character.image.replace("/headshots/", "/headshots/thumbs/");
        image.alt = "";
        image.loading = "lazy";
      } else {
        image = el("span", "character-home-placeholder", "◇");
        image.setAttribute("aria-hidden", "true");
      }
      const copy = el("span", "");
      copy.append(el("strong", "", character.title), el("small", "", realmNames[characterRealm(character)] || "Across the setting"));
      link.append(image, copy);
      return link;
    }));
  }
  const availableRealms = [...new Set(characters.map(characterRealm).filter(Boolean))];
  [{ id: "", label: "All characters" }, ...availableRealms.map(id => ({ id, label: realmNames[id] }))].forEach((option, index) => {
    const button = el("button", "character-home-filter", option.label);
    button.type = "button";
    button.setAttribute("aria-pressed", String(index === 0));
    button.classList.toggle("is-active", index === 0);
    button.addEventListener("click", () => {
      filters.querySelectorAll("button").forEach(item => {
        const active = item === button;
        item.classList.toggle("is-active", active);
        item.setAttribute("aria-pressed", String(active));
      });
      activeRealm = option.id;
      renderCards();
    });
    filters.append(button);
  });
  search.addEventListener("input", renderCards);
  renderCards();
  controls.append(searchLabel, filters);
  fragment.append(controls, grid);
  wikiEls.reader.replaceChildren(fragment);
  document.title = "Characters | Salt Glass Horizon Wiki";
}

function renderEntry(entry) {
  const fragment = document.createDocumentFragment();
  fragment.append(entryBreadcrumb(entry));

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
    imageLink.href = entry.imageFull || entry.image;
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
      fetch("wiki/entries.json?v=20"),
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
    const initial = requested === "characters" || entries.some(entry => entry.id === requested) ? requested : "world-overview";
    wikiState.currentId = initial;
    renderList();
    if (initial === "characters") renderCharacterHome();
    else renderEntry(entries.find(entry => entry.id === initial));
    if (new URLSearchParams(location.search).get("focus") === "search") {
      requestAnimationFrame(() => {
        wikiEls.search.scrollIntoView({ behavior: "smooth", block: "center" });
        wikiEls.search.focus({ preventScroll: true });
      });
    }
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
