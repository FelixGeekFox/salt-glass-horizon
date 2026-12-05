(() => {
  "use strict";

  const realmOrder = ["ardessa", "forest-court", "irdain", "ternovya"];
  const realmNames = { ardessa: "Ardessa", "forest-court": "The Forest Court", irdain: "Irdain", ternovya: "Ternovya" };
  const requestedRealm = new URLSearchParams(location.search).get("realm");
  const state = { species: [], filter: realmOrder.includes(requestedRealm) ? requestedRealm : "all", search: "", currentId: "" };

  const els = {
    eyebrow: document.querySelector("[data-flora-eyebrow]"),
    title: document.querySelector("[data-flora-title]"),
    intro: document.querySelector("[data-flora-intro]"),
    count: document.querySelector("[data-flora-count]"),
    filters: document.querySelector("[data-flora-filters]"),
    search: document.querySelector("[data-flora-search]"),
    directory: document.querySelector("[data-flora-directory]"),
    empty: document.querySelector("[data-flora-empty]"),
    profile: document.querySelector("[data-flora-profile]"),
  };

  const el = (tag, className = "", text = "") => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  };

  const slug = value => value.toLocaleLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

  function extractSpecies(data) {
    return data.entries
      .filter(entry => /^flora-(ardessa|forest-court|irdain|ternovya)$/.test(entry.id))
      .flatMap(entry => {
        const realm = entry.id.replace("flora-", "");
        const gallery = new Map((entry.gallery || []).map(item => [item.title, item]));
        return entry.sections.flatMap(section => {
          const match = section.title.match(/^(\d{3}) · (.+)$/);
          if (!match) return [];
          const [, number, name] = match;
          const plate = gallery.get(section.title);
          return [{
            id: `${realm}-${slug(name)}`,
            realm,
            realmEntryId: entry.id,
            realmSummary: entry.summary,
            number,
            name,
            description: section.paragraphs[0] || "",
            fieldNote: section.paragraphs[1] || "",
            preview: plate?.src || "",
            image: plate?.full || "",
            source: plate?.source || {},
            sourceFolderId: entry.source?.imageFolder?.fileId || "",
            sourceDocumentId: entry.source?.dataDocument?.fileId || "",
          }];
        });
      });
  }

  function searchable(species) {
    return [species.name, species.number, species.description, species.fieldNote, realmNames[species.realm]].join(" ").toLocaleLowerCase();
  }

  function visibleSpecies() {
    const query = state.search.trim().toLocaleLowerCase();
    return state.species.filter(species => {
      const realmMatch = state.filter === "all" || species.realm === state.filter;
      return realmMatch && (!query || searchable(species).includes(query));
    });
  }

  function renderFilters() {
    const options = ["all", ...realmOrder];
    els.filters.replaceChildren(...options.map(realm => {
      const count = realm === "all" ? state.species.length : state.species.filter(species => species.realm === realm).length;
      const button = el("button", "bestiary-filter");
      button.type = "button";
      button.classList.toggle("is-active", state.filter === realm);
      button.setAttribute("aria-pressed", String(state.filter === realm));
      button.append(el("span", "", realm === "all" ? "All regions" : realmNames[realm]), el("small", "", String(count)));
      button.addEventListener("click", () => {
        state.filter = realm;
        state.currentId = "";
        renderFilters();
        renderDirectory();
        chooseInitialSpecies();
      });
      return button;
    }));
  }

  function speciesCard(species) {
    const card = el("a", "creature-directory-card");
    card.href = `#${species.id}`;
    card.dataset.speciesId = species.id;
    card.classList.toggle("is-active", species.id === state.currentId);
    if (species.id === state.currentId) card.setAttribute("aria-current", "page");
    if (species.preview) {
      const image = document.createElement("img");
      image.src = species.preview;
      image.alt = "";
      image.loading = "lazy";
      image.width = 800;
      image.height = 1067;
      card.append(image);
    } else {
      const placeholder = el("span", "flora-directory-placeholder");
      placeholder.append(el("span", "", "❧"), el("small", "", "Plate not supplied"));
      card.append(placeholder);
    }
    const copy = el("span", "creature-directory-copy");
    copy.append(el("small", "", `${realmNames[species.realm]} · ${species.number}`), el("strong", "", species.name), el("em", "", species.fieldNote));
    card.append(copy);
    card.addEventListener("click", event => {
      event.preventDefault();
      selectSpecies(species.id, true);
    });
    return card;
  }

  function renderDirectory() {
    const species = visibleSpecies();
    const distinct = new Set(species.map(item => item.name.toLocaleLowerCase())).size;
    els.count.textContent = state.filter === "all" && !state.search
      ? `${distinct} distinct species · ${species.length} regional records`
      : `${species.length} ${species.length === 1 ? "record" : "records"} in view`;
    els.empty.hidden = species.length !== 0;
    els.directory.hidden = species.length === 0;
    const groups = realmOrder.flatMap(realm => {
      const records = species.filter(item => item.realm === realm);
      if (!records.length) return [];
      const section = el("section", "flora-realm-group");
      const heading = el("header", "flora-realm-heading");
      heading.append(el("h3", "", realmNames[realm]), el("p", "", `${records.length} ${records.length === 1 ? "field record" : "field records"}`));
      const grid = el("nav", "creature-directory");
      grid.setAttribute("aria-label", `${realmNames[realm]} flora`);
      grid.append(...records.map(speciesCard));
      section.append(heading, grid);
      return [section];
    });
    els.directory.replaceChildren(...groups);
  }

  function profileSection(label, text) {
    const section = el("section", "creature-detail-section");
    section.append(el("h2", "", label), el("p", "", text));
    return section;
  }

  function renderProfile(species) {
    const fragment = document.createDocumentFragment();
    const breadcrumbs = el("nav", "bestiary-breadcrumbs");
    breadcrumbs.setAttribute("aria-label", "Breadcrumb");
    const wikiLink = el("a", "", "Wiki");
    wikiLink.href = "wiki.html";
    const fieldGuidesLink = el("a", "", "Field Guides");
    fieldGuidesLink.href = "wiki.html#field-guides";
    const allLink = el("a", "", "Flora");
    allLink.href = "flora.html";
    const realmLink = el("a", "", realmNames[species.realm]);
    realmLink.href = `lore.html#${species.realmEntryId}`;
    breadcrumbs.append(wikiLink, el("span", "", "›"), fieldGuidesLink, el("span", "", "›"), allLink, el("span", "", "›"), realmLink, el("span", "", "›"), el("span", "", species.name));

    const layout = el("div", "creature-profile-layout");
    const figure = el("figure", "creature-profile-image");
    if (species.image) {
      const imageLink = el("a");
      imageLink.href = species.image;
      imageLink.target = "_blank";
      imageLink.rel = "noreferrer";
      imageLink.setAttribute("aria-label", `Open the full-resolution ${species.name} plate`);
      const image = document.createElement("img");
      image.src = species.preview;
      image.alt = `${species.name} botanical field-guide plate from ${realmNames[species.realm]}`;
      image.width = 800;
      image.height = 1067;
      imageLink.append(image);
      const actions = el("figcaption", "creature-image-actions");
      const full = el("a", "", "Open full plate ↗");
      full.href = species.image;
      full.target = "_blank";
      full.rel = "noreferrer";
      const download = el("a", "", "Download PNG ↓");
      download.href = species.image;
      download.download = "";
      actions.append(full, download);
      figure.append(imageLink, actions);
    } else {
      const placeholder = el("div", "flora-profile-placeholder");
      placeholder.append(el("span", "", "❧"), el("strong", "", species.name), el("small", "", "Illustration not supplied"));
      figure.append(placeholder);
    }

    const copy = el("div", "creature-profile-copy");
    const heading = el("header", "creature-profile-heading");
    heading.append(el("p", "creature-number", `${realmNames[species.realm]} field record ${species.number}`), el("h1", "", species.name), el("p", "creature-epithet", "Botanical field record"));
    const facts = el("dl", "creature-facts");
    const region = el("div");
    region.append(el("dt", "", "Regional guide"), el("dd", "", realmNames[species.realm]));
    const plate = el("div");
    plate.append(el("dt", "", "Plate"), el("dd", "", species.image ? species.number : `${species.number} · illustration not supplied`));
    const status = el("div");
    status.append(el("dt", "", "Archive status"), el("dd", "", "Confirmed reference"));
    facts.append(region, plate, status);
    copy.append(heading, facts, profileSection("Identification and habitat", species.description), profileSection("Field note", species.fieldNote));

    const context = el("blockquote", "creature-favourite");
    context.append(el("small", "", "Regional context"), el("p", "", species.realmSummary));
    copy.append(context);
    const source = el("div", "creature-source");
    source.append(el("p", "", "Source: approved Flora of the Four Realms data document and regional botanical plate collection."));
    const links = el("div", "flora-source-links");
    const details = el("a", "", "Open regional record →");
    details.href = `lore.html#${species.realmEntryId}`;
    links.append(details);
    if (species.source?.fileId) {
      const sourcePlate = el("a", "", "Source plate ↗");
      sourcePlate.href = `https://drive.google.com/file/d/${species.source.fileId}/view`;
      sourcePlate.target = "_blank";
      sourcePlate.rel = "noreferrer";
      links.append(sourcePlate);
    }
    if (species.sourceFolderId) {
      const folder = el("a", "", "Source folder ↗");
      folder.href = `https://drive.google.com/drive/folders/${species.sourceFolderId}`;
      folder.target = "_blank";
      folder.rel = "noreferrer";
      links.append(folder);
    }
    if (species.sourceDocumentId) {
      const documentLink = el("a", "", "Data document ↗");
      documentLink.href = `https://docs.google.com/document/d/${species.sourceDocumentId}/edit`;
      documentLink.target = "_blank";
      documentLink.rel = "noreferrer";
      links.append(documentLink);
    }
    source.append(links);
    copy.append(source);
    layout.append(figure, copy);
    fragment.append(breadcrumbs, layout);
    els.profile.replaceChildren(fragment);
    document.title = `${species.name} | Flora Archive | Salt Glass Horizon`;
  }

  function selectSpecies(id, updateHash = false) {
    const allowed = visibleSpecies();
    const species = allowed.find(item => item.id === id) || allowed[0];
    if (!species) return;
    state.currentId = species.id;
    renderDirectory();
    renderProfile(species);
    if (updateHash) {
      history.pushState(null, "", `#${species.id}`);
      els.profile.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  function chooseInitialSpecies() {
    const visible = visibleSpecies();
    if (!visible.length) {
      els.profile.hidden = true;
      return;
    }
    els.profile.hidden = false;
    const requested = decodeURIComponent(location.hash.slice(1));
    selectSpecies(visible.some(item => item.id === requested) ? requested : visible[0].id);
  }

  async function loadFlora() {
    try {
      const response = await fetch("wiki/maps-flora.json?v=2");
      if (!response.ok) throw new Error(`Flora archive returned ${response.status}`);
      const data = await response.json();
      state.species = extractSpecies(data);
      if (state.filter !== "all") {
        const region = data.entries.find(entry => entry.id === `flora-${state.filter}`);
        els.eyebrow.textContent = `${realmNames[state.filter]} botanical field guide`;
        els.title.textContent = `${realmNames[state.filter]} Flora`;
        els.intro.textContent = region?.summary || els.intro.textContent;
      }
      renderFilters();
      renderDirectory();
      chooseInitialSpecies();
    } catch (error) {
      console.error(error);
      els.count.textContent = "The Flora Archive could not be opened.";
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
    chooseInitialSpecies();
  });
  window.addEventListener("hashchange", chooseInitialSpecies);
  loadFlora();
})();
