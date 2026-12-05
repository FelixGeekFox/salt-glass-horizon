(() => {
  "use strict";

  const scope = document.body.dataset.realm || "all";
  const realmOrder = ["ardessa", "ternovya", "irdain", "forest-court", "urban"];
  const realmNames = { ardessa: "Ardessa", ternovya: "Ternovya", irdain: "Irdain", "forest-court": "The Forest Court", urban: "Towns & Cities" };
  const state = { data: null, filter: scope, search: "", currentId: "" };

  const els = {
    eyebrow: document.querySelector("[data-bestiary-eyebrow]"),
    title: document.querySelector("[data-bestiary-title]"),
    intro: document.querySelector("[data-bestiary-intro]"),
    count: document.querySelector("[data-bestiary-count]"),
    filters: document.querySelector("[data-bestiary-filters]"),
    search: document.querySelector("[data-bestiary-search]"),
    directory: document.querySelector("[data-bestiary-directory]"),
    empty: document.querySelector("[data-bestiary-empty]"),
    profile: document.querySelector("[data-creature-profile]"),
    realmLink: document.querySelector("[data-realm-bestiary-link]"),
  };

  const el = (tag, className = "", text = "") => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  };

  function searchable(creature) {
    return [
      creature.name,
      creature.epithet,
      creature.habitat,
      creature.range,
      creature.group,
      creature.identification,
      creature.fieldNote,
      creature.favouriteThing,
      realmNames[creature.realm],
    ].join(" ").toLocaleLowerCase();
  }

  function visibleCreatures() {
    const query = state.search.trim().toLocaleLowerCase();
    return state.data.creatures.filter(creature => {
      const realmMatch = state.filter === "all" || creature.realm === state.filter;
      return realmMatch && (!query || searchable(creature).includes(query));
    });
  }

  function renderHeader() {
    if (scope === "all") {
      els.eyebrow.textContent = "Illustrated field guide";
      els.title.textContent = "The Bestiary";
      els.intro.textContent = "Twenty-nine documented creatures from the rivers, ridges, reefs, rooftops, deep forests, and shared city streets of Salt Glass Horizon.";
      els.realmLink.hidden = true;
      return;
    }
    const realm = state.data.realms[scope];
    els.eyebrow.textContent = `${realm.name} creature codex`;
    els.title.textContent = `${realm.name} Bestiary`;
    els.intro.textContent = realm.description;
    els.realmLink.href = "bestiary.html";
    els.realmLink.textContent = "View the full Bestiary →";
  }

  function setFilter(realm) {
    state.filter = realm;
    state.currentId = "";
    renderFilters();
    renderDirectory();
    chooseInitialCreature();
  }

  function renderFilters() {
    if (scope !== "all") {
      els.filters.hidden = true;
      return;
    }
    els.filters.hidden = false;
    const options = ["all", ...realmOrder];
    els.filters.replaceChildren(...options.map(realm => {
      const count = realm === "all"
        ? state.data.creatures.length
        : state.data.creatures.filter(creature => creature.realm === realm).length;
      const button = el("button", "bestiary-filter");
      button.type = "button";
      button.classList.toggle("is-active", state.filter === realm);
      button.setAttribute("aria-pressed", String(state.filter === realm));
      button.append(
        el("span", "", realm === "all" ? "All realms" : realmNames[realm]),
        el("small", "", String(count))
      );
      button.addEventListener("click", () => setFilter(realm));
      return button;
    }));
  }

  function renderDirectory() {
    const creatures = visibleCreatures();
    els.count.textContent = `${creatures.length} ${creatures.length === 1 ? "creature" : "creatures"} in view`;
    els.empty.hidden = creatures.length !== 0;
    els.directory.hidden = creatures.length === 0;
    els.directory.replaceChildren(...creatures.map(creature => {
      const card = el("a", "creature-directory-card");
      card.href = `#${creature.id}`;
      card.dataset.creatureId = creature.id;
      card.classList.toggle("is-active", creature.id === state.currentId);
      if (creature.id === state.currentId) card.setAttribute("aria-current", "page");
      const image = document.createElement("img");
      image.src = creature.preview;
      image.alt = "";
      image.loading = "lazy";
      image.width = 675;
      image.height = 900;
      const copy = el("span", "creature-directory-copy");
      copy.append(
        el("small", "", `${realmNames[creature.realm]} · ${creature.number}`),
        el("strong", "", creature.name),
        el("em", "", creature.epithet)
      );
      card.append(image, copy);
      card.addEventListener("click", event => {
        event.preventDefault();
        selectCreature(creature.id, true);
      });
      return card;
    }));
  }

  function profileSection(label, text) {
    const section = el("section", "creature-detail-section");
    section.append(el("h2", "", label), el("p", "", text));
    return section;
  }

  function renderProfile(creature) {
    const fragment = document.createDocumentFragment();
    const breadcrumbs = el("nav", "bestiary-breadcrumbs");
    breadcrumbs.setAttribute("aria-label", "Breadcrumb");
    const wikiLink = el("a", "", "Wiki");
    wikiLink.href = "wiki.html";
    const fieldGuidesLink = el("a", "", "Field Guides");
    fieldGuidesLink.href = "wiki.html#field-guides";
    const allLink = el("a", "", "Bestiary");
    allLink.href = "bestiary.html";
    const realmCrumb = creature.realm === "urban"
      ? el("span", "", realmNames[creature.realm])
      : el("a", "", realmNames[creature.realm]);
    if (creature.realm !== "urban") realmCrumb.href = `${creature.realm}-bestiary.html`;
    breadcrumbs.append(wikiLink, el("span", "", "›"), fieldGuidesLink, el("span", "", "›"), allLink, el("span", "", "›"), realmCrumb, el("span", "", "›"), el("span", "", creature.name));

    const layout = el("div", "creature-profile-layout");
    const figure = el("figure", "creature-profile-image");
    const imageLink = el("a");
    imageLink.href = creature.image;
    imageLink.target = "_blank";
    imageLink.rel = "noreferrer";
    imageLink.setAttribute("aria-label", `Open the full-resolution ${creature.name} plate`);
    const image = document.createElement("img");
    image.src = creature.preview;
    image.alt = `${creature.name}, ${creature.epithet.toLocaleLowerCase()}, from ${realmNames[creature.realm]} creature codex`;
    image.width = 675;
    image.height = 900;
    imageLink.append(image);
    const imageActions = el("figcaption", "creature-image-actions");
    const full = el("a", "", "Open full plate ↗");
    full.href = creature.image;
    full.target = "_blank";
    full.rel = "noreferrer";
    const download = el("a", "", "Download PNG ↓");
    download.href = creature.image;
    download.download = "";
    imageActions.append(full, download);
    figure.append(imageLink, imageActions);

    const copy = el("div", "creature-profile-copy");
    const heading = el("header", "creature-profile-heading");
    heading.append(
      el("p", "creature-number", `${realmNames[creature.realm]} field record ${creature.number}`),
      el("h1", "", creature.name),
      el("p", "creature-epithet", creature.epithet)
    );
    const habitat = el("dl", "creature-facts");
    const habitatGroup = el("div");
    habitatGroup.append(el("dt", "", "Habitat"), el("dd", "", creature.habitat));
    const group = el("div");
    group.append(el("dt", "", "Codex shelf"), el("dd", "", creature.group));
    habitat.append(habitatGroup, group);
    if (creature.range) {
      const range = el("div");
      range.append(el("dt", "", "Known range"), el("dd", "", creature.range));
      habitat.append(range);
    }
    copy.append(
      heading,
      habitat,
      profileSection("Identification and behaviour", creature.identification),
      profileSection("Field note", creature.fieldNote)
    );
    const favourite = el("blockquote", "creature-favourite");
    favourite.append(el("small", "", "Favourite thing"), el("p", "", creature.favouriteThing));
    copy.append(favourite);

    const source = el("div", "creature-source");
    source.append(el("p", "", "Source: approved illustrated creature codex and field-guide plate."));
    if (creature.source.driveFolderId) {
      const sourceLink = el("a", "", "View approved source folder ↗");
      sourceLink.href = `https://drive.google.com/drive/folders/${creature.source.driveFolderId}`;
      sourceLink.target = "_blank";
      sourceLink.rel = "noreferrer";
      source.append(sourceLink);
    } else {
      source.append(el("span", "creature-local-source", "Approved local source"));
    }
    copy.append(source);
    layout.append(figure, copy);
    fragment.append(breadcrumbs, layout);
    els.profile.replaceChildren(fragment);
    document.title = `${creature.name} | ${scope === "all" ? "Bestiary" : `${realmNames[scope]} Bestiary`} | Salt Glass Horizon`;
  }

  function selectCreature(id, updateHash = false) {
    const allowed = scope === "all"
      ? state.data.creatures
      : state.data.creatures.filter(creature => creature.realm === scope);
    const creature = allowed.find(item => item.id === id) || allowed[0];
    if (!creature) return;
    state.currentId = creature.id;
    renderDirectory();
    renderProfile(creature);
    if (updateHash) {
      history.pushState(null, "", `#${creature.id}`);
      els.profile.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  function chooseInitialCreature() {
    const requested = decodeURIComponent(location.hash.slice(1));
    const visible = visibleCreatures();
    if (visible.length === 0) {
      els.profile.hidden = true;
      return;
    }
    els.profile.hidden = false;
    const match = visible.find(creature => creature.id === requested);
    selectCreature(match?.id || visible[0]?.id || "");
  }

  async function loadBestiary() {
    try {
      const response = await fetch("assets/bestiary.json?v=4");
      if (!response.ok) throw new Error(`Bestiary returned ${response.status}`);
      state.data = await response.json();
      renderHeader();
      renderFilters();
      renderDirectory();
      chooseInitialCreature();
    } catch (error) {
      console.error(error);
      els.count.textContent = "The Bestiary could not be opened.";
      els.empty.hidden = false;
      els.empty.querySelector("p").textContent = "Please try again shortly.";
      els.directory.hidden = true;
      els.profile.hidden = true;
    }
  }

  els.search.addEventListener("input", event => {
    state.search = event.target.value;
    state.currentId = "";
    renderDirectory();
    chooseInitialCreature();
  });
  window.addEventListener("hashchange", chooseInitialCreature);
  loadBestiary();
})();
