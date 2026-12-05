const realmPages = {
  ardessa: {
    name: "Ardessa",
    tagline: "Oak, riverstone and old gold",
    summary: "Approved visual references from Ardessa and Vessara, arranged by place, clothing and style, and peoples.",
    hero: "assets/wiki/realm-ardessa.webp",
  },
  ternovya: {
    name: "Ternovya",
    tagline: "Frost, forged silver and aurora",
    summary: "Approved visual references from Ternovya, arranged by place, clothing and style, and peoples.",
    hero: "assets/wiki/realm-ternovya.webp",
  },
  irdain: {
    name: "Irdain",
    tagline: "Pearl, deepwater and sea glass",
    summary: "Approved visual references from Irdain, arranged by place, clothing and style, and peoples.",
    hero: "assets/wiki/realm-irdain.webp",
  },
  "forest-court": {
    name: "The Forest Court",
    sentenceName: "the Forest Court",
    manifestName: "Forest Court",
    tagline: "Oakleaf, moss and amber",
    summary: "Approved visual references from the woodland Court, arranged by place, clothing and style, and peoples.",
    hero: "assets/wiki/realm-forest-court-town-centre.webp",
  },
};

const categoryPages = {
  places: { label: "Places", singular: "place reference", manifestCategory: "locations" },
  clothing: { label: "Clothing and Style", singular: "style guide" },
  races: { label: "Peoples", singular: "peoples guide" },
};

const realmId = document.body.dataset.realm;
const categoryId = document.body.dataset.resourceCategory;
const realm = realmPages[realmId];
const category = categoryPages[categoryId];

function setText(selector, value) {
  document.querySelectorAll(selector).forEach(node => { node.textContent = value; });
}

function resourcePath(type) {
  return `${realmId}-${type === "clothing" ? "clothing-style" : type}.html`;
}

function preparePage() {
  if (!realm || !category) return;
  document.documentElement.style.setProperty("--realm-hero", `url(\"${realm.hero}\")`);
  setText("[data-realm-name]", realm.name);
  setText("[data-realm-tagline]", realm.tagline);
  setText("[data-category-name]", category.label);
  setText("[data-resource-summary]", `${category.label} references from the approved ${realm.sentenceName || realm.name} archive.`);
  document.title = `${category.label} of ${realm.sentenceName || realm.name} | Salt Glass Horizon`;
  const hub = document.querySelector("[data-realm-hub-link]");
  if (hub) hub.href = `${realmId}.html`;
  document.querySelectorAll("[data-sibling]").forEach(link => {
    const type = link.dataset.sibling;
    link.href = resourcePath(type);
    if (type === categoryId) link.setAttribute("aria-current", "page");
  });
}

function normalizePlace(asset) {
  return {
    id: asset.id,
    title: asset.title,
    description: asset.description,
    src: asset.src,
    preview: asset.preview || asset.src,
    width: asset.width,
    height: asset.height,
    category: "Places",
  };
}

function createCard(asset) {
  const card = document.createElement("article");
  card.className = "resource-card";
  if (asset.height > asset.width) card.classList.add("is-portrait");

  const preview = document.createElement("a");
  preview.className = "resource-card-preview";
  preview.href = asset.src;
  preview.target = "_blank";
  preview.rel = "noreferrer";
  preview.setAttribute("aria-label", `Open full-resolution ${asset.title}`);
  const image = document.createElement("img");
  image.src = asset.preview;
  image.alt = asset.alt || asset.title;
  image.loading = "lazy";
  image.width = asset.width;
  image.height = asset.height;
  preview.append(image);

  const body = document.createElement("div");
  body.className = "resource-card-body";
  const type = document.createElement("small");
  type.textContent = asset.category;
  const title = document.createElement("h3");
  title.textContent = asset.title;
  const description = document.createElement("p");
  description.textContent = asset.description;
  const actions = document.createElement("div");
  actions.className = "resource-card-actions";
  const full = document.createElement("a");
  full.href = asset.src;
  full.target = "_blank";
  full.rel = "noreferrer";
  full.textContent = "Open full image ↗";
  const download = document.createElement("a");
  download.href = asset.src;
  download.download = "";
  download.textContent = "Download ↓";
  actions.append(full, download);
  body.append(type, title, description, actions);
  card.append(preview, body);
  return card;
}

async function loadResources() {
  const grid = document.querySelector("[data-resource-grid]");
  const empty = document.querySelector("[data-resource-empty]");
  if (!grid || !realm || !category) return;
  try {
    let assets;
    if (categoryId === "places") {
      const response = await fetch("assets/manifest.json?v=12");
      if (!response.ok) throw new Error(`Places manifest returned ${response.status}`);
      const manifest = await response.json();
      assets = manifest
        .filter(asset => asset.category === `${realm.manifestName || realm.name} locations`)
        .map(normalizePlace);
    } else {
      const response = await fetch("assets/realm-guides.json?v=5");
      if (!response.ok) throw new Error(`Guide manifest returned ${response.status}`);
      assets = (await response.json())
        .filter(asset => asset.realm === realmId && asset.category === categoryId)
        .map(asset => ({ ...asset, category: category.label }));
    }
    grid.replaceChildren(...assets.map(createCard));
    grid.hidden = assets.length === 0;
    empty.hidden = assets.length !== 0;
    setText("[data-resource-count]", String(assets.length));
  } catch (error) {
    console.error(error);
    grid.hidden = true;
    empty.hidden = false;
    empty.querySelector("p").textContent = "The archive could not be opened. Please try again shortly.";
  }
}

preparePage();
loadResources();
