const state = {
  assets: [],
  category: "All",
  search: "",
  activeAsset: null,
};

const prompts = [
  {
    icon: "◈",
    tag: "Character portrait",
    title: "The Irdain Court Portrait",
    text: "[character], waist-up fantasy portrait, standing before tall panes of luminous salt glass, courtly clothing shaped by [region or faction], sea-green refracted light, antique gold details, restrained expression carrying political tension, painterly realism, intricate materials, midnight navy and moonlit ivory palette, no modern objects",
    note: "Best for 3:4 portraits",
  },
  {
    icon: "⌁",
    tag: "Location plate",
    title: "At the Glass-Bright Edge",
    text: "wide establishing view of [location] in Salt Glass Horizon, [time and weather], crystalline salt-glass formations catching magical cyan light, signs of a kingdom preparing for war, maritime fantasy architecture, tiny figures for scale, atmospheric depth, elegant painterly concept art, navy teal ivory and antique gold",
    note: "Best for 16:9 scenes",
  },
  {
    icon: "✦",
    tag: "Event key art",
    title: "An Invitation with Teeth",
    text: "editorial fantasy key art for [event name], [central symbol or object] framed by fractured salt glass, beautiful ceremony with an undercurrent of danger, layered silhouettes of [factions or attendees], dramatic moonlight, luxurious negative space for a title, sophisticated book-cover composition, no text",
    note: "Leave space for typography",
  },
  {
    icon: "◇",
    tag: "Object study",
    title: "Relic of Salt and Memory",
    text: "museum-style study of [magical object or sigil] from Irdain, centred on dark velvet, translucent salt-glass material with internal light and tiny imperfections, fine engraved metalwork, three-quarter view plus small detail sketches, archival fantasy illustration, precise craftsmanship, subtle handwritten-style annotation spaces, no readable text",
    note: "Best for lore cards",
  },
];

const els = {
  grid: document.querySelector("[data-asset-grid]"),
  filters: document.querySelector("[data-filters]"),
  search: document.querySelector("[data-asset-search]"),
  count: document.querySelector("[data-result-count]"),
  empty: document.querySelector("[data-empty-state]"),
  clear: document.querySelector("[data-clear-filters]"),
  assetCount: document.querySelector("[data-asset-count]"),
  modal: document.querySelector("[data-asset-modal]"),
  toast: document.querySelector("[data-toast]"),
  form: document.querySelector("[data-thread-form]"),
  threadPreview: document.querySelector("[data-thread-preview]"),
  previewStatus: document.querySelector("[data-preview-status]"),
  promptGrid: document.querySelector("[data-prompt-grid]"),
};

function absoluteUrl(path) {
  return new URL(path, document.baseURI).href;
}

function normalized(value) {
  return String(value || "").toLocaleLowerCase().trim();
}

function showToast(message) {
  if (!els.toast) return;
  window.clearTimeout(showToast.timer);
  els.toast.textContent = message;
  els.toast.classList.add("is-visible");
  showToast.timer = window.setTimeout(() => els.toast.classList.remove("is-visible"), 2600);
}

async function copyText(text, successMessage = "Copied to your clipboard") {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.append(area);
    area.select();
    document.execCommand("copy");
    area.remove();
  }
  showToast(successMessage);
}

function makeButton(text, className, onClick) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = className;
  button.textContent = text;
  button.addEventListener("click", onClick);
  return button;
}

function createAssetCard(asset) {
  const card = document.createElement("article");
  card.className = "asset-card";
  if (asset.preview) card.classList.add("photo-asset");
  card.dataset.assetId = asset.id;

  const preview = document.createElement("button");
  preview.type = "button";
  preview.className = "asset-preview-button";
  preview.setAttribute("aria-label", `View ${asset.title}`);
  preview.addEventListener("click", () => openAsset(asset));

  const image = document.createElement("img");
  image.src = asset.preview || asset.src;
  image.alt = `${asset.title} preview`;
  image.loading = "lazy";
  image.decoding = "async";
  preview.append(image);

  const content = document.createElement("div");
  content.className = "asset-card-content";
  const top = document.createElement("div");
  top.className = "asset-card-top";
  const titleWrap = document.createElement("div");
  const category = document.createElement("p");
  category.className = "asset-category";
  category.textContent = asset.category;
  const title = document.createElement("h3");
  title.textContent = asset.title;
  titleWrap.append(category, title);
  const format = document.createElement("span");
  format.className = "asset-format";
  format.textContent = asset.format;
  top.append(titleWrap, format);

  const description = document.createElement("p");
  description.textContent = asset.description;
  const actions = document.createElement("div");
  actions.className = "asset-card-actions";
  const details = makeButton("Details", "text-button", () => openAsset(asset));
  const link = makeButton("Copy link", "text-button", () => copyText(absoluteUrl(asset.src), `${asset.title} link copied`));
  actions.append(details, link);
  content.append(top, description, actions);
  card.append(preview, content);
  return card;
}

function filteredAssets() {
  const query = normalized(state.search);
  return state.assets.filter((asset) => {
    const categoryMatch = state.category === "All" || asset.category === state.category;
    const haystack = normalized([asset.title, asset.category, asset.description, ...asset.tags].join(" "));
    return categoryMatch && (!query || haystack.includes(query));
  });
}

function renderAssets() {
  const assets = filteredAssets();
  els.grid.replaceChildren(...assets.map(createAssetCard));
  els.count.textContent = `${assets.length} ${assets.length === 1 ? "asset" : "assets"} in view`;
  els.empty.hidden = assets.length !== 0;
  els.grid.hidden = assets.length === 0;
}

function renderFilters() {
  const categories = ["All", ...new Set(state.assets.map((asset) => asset.category))];
  els.filters.replaceChildren(...categories.map((category) => {
    const button = makeButton(category, "filter-button", () => {
      state.category = category;
      document.querySelectorAll(".filter-button").forEach((item) => {
        const active = item.textContent === category;
        item.classList.toggle("is-active", active);
        item.setAttribute("aria-pressed", String(active));
      });
      renderAssets();
    });
    button.classList.toggle("is-active", category === state.category);
    button.setAttribute("aria-pressed", String(category === state.category));
    return button;
  }));
}

function openAsset(asset) {
  state.activeAsset = asset;
  const image = els.modal.querySelector("[data-modal-image]");
  image.src = asset.preview || asset.src;
  image.alt = `${asset.title} full preview`;
  els.modal.querySelector("[data-modal-category]").textContent = asset.category;
  els.modal.querySelector("[data-modal-title]").textContent = asset.title;
  els.modal.querySelector("[data-modal-description]").textContent = asset.description;
  els.modal.querySelector("[data-modal-dimensions]").textContent = `${asset.width} × ${asset.height} px`;
  els.modal.querySelector("[data-modal-format]").textContent = `${asset.format}${asset.format === "SVG" ? " · scalable vector" : " · original quality"}`;
  els.modal.querySelector("[data-modal-credit]").textContent = asset.credit;
  els.modal.querySelector("[data-modal-usage]").textContent = asset.usage;
  const download = els.modal.querySelector("[data-modal-download]");
  download.href = asset.src;
  download.download = asset.src.split("/").at(-1);
  els.modal.showModal();
}

function closeModal() {
  if (els.modal.open) els.modal.close();
}

async function loadAssets() {
  try {
    const response = await fetch("assets/manifest.json");
    if (!response.ok) throw new Error(`Manifest returned ${response.status}`);
    const manifest = await response.json();
    state.assets = document.body.dataset.assetScope === "roleplay"
      ? manifest.filter((asset) => asset.category !== "Templates")
      : manifest;
    if (els.assetCount) els.assetCount.textContent = state.assets.length;
    renderFilters();
    renderAssets();
  } catch (error) {
    console.error(error);
    els.count.textContent = "The archive could not be opened.";
    els.grid.hidden = true;
    els.empty.hidden = false;
    els.empty.querySelector("h3").textContent = "The archive doors are stuck.";
    els.empty.querySelector("p").textContent = "Refresh the page, or visit the GitHub repository to browse the files directly.";
    els.clear.hidden = true;
  }
}

function renderPrompts() {
  if (!els.promptGrid) return;
  els.promptGrid.replaceChildren(...prompts.map((prompt, index) => {
    const card = document.createElement("article");
    card.className = "prompt-card";
    card.dataset.number = String(index + 1).padStart(2, "0");
    card.innerHTML = `
      <div class="prompt-card-top"><span class="prompt-icon" aria-hidden="true">${prompt.icon}</span><span class="prompt-tag">${prompt.tag}</span></div>
      <h3>${prompt.title}</h3>
      <p class="prompt-text">${prompt.text}</p>
      <footer><span>${prompt.note}</span></footer>`;
    const button = makeButton("Copy prompt", "text-button", () => copyText(prompt.text, `${prompt.title} copied`));
    card.querySelector("footer").append(button);
    return card;
  }));
}

function formValues() {
  const data = new FormData(els.form);
  return Object.fromEntries(data.entries());
}

const defaults = {
  title: "The Bells Beneath Low Tide",
  type: "⚔️ Open RP",
  location: "The drowned arcade, Lysmar",
  time: "Blue hour, just before the storm",
  cast: "Open to anyone · tag before joining combat",
  notes: "CW: tense negotiation · no character death",
  hook: "The third bell was not supposed to ring underwater…",
};

function valueOrDefault(value, key) {
  return String(value || "").trim() || defaults[key];
}

function updateThreadPreview() {
  if (!els.form || !els.threadPreview) return;
  const values = formValues();
  const resolved = Object.fromEntries(Object.keys(defaults).map((key) => [key, valueOrDefault(values[key], key)]));
  els.threadPreview.querySelector(".preview-type").textContent = resolved.type;
  els.threadPreview.querySelector("h3").textContent = resolved.title;
  const details = els.threadPreview.querySelectorAll("dd");
  [resolved.location, resolved.time, resolved.cast, resolved.notes].forEach((value, index) => { details[index].textContent = value; });
  els.threadPreview.querySelector(".preview-hook").textContent = resolved.hook;
  els.previewStatus.textContent = "Updated";
  window.clearTimeout(updateThreadPreview.timer);
  updateThreadPreview.timer = window.setTimeout(() => { els.previewStatus.textContent = "Ready"; }, 900);
}

function threadMarkdown() {
  const values = formValues();
  const v = Object.fromEntries(Object.keys(defaults).map((key) => [key, valueOrDefault(values[key], key)]));
  return `# ${v.title}\n\n**${v.type}**\n\n> **Location:** ${v.location}  \n> **When:** ${v.time}  \n> **Joining:** ${v.cast}  \n> **Boundaries / content notes:** ${v.notes}\n\n---\n\n*${v.hook}*`;
}

function setupNavigation() {
  const header = document.querySelector("[data-header]");
  const toggle = document.querySelector("[data-nav-toggle]");
  const nav = document.querySelector("[data-nav]");
  if (!header || !toggle || !nav) return;
  const updateHeader = () => header.classList.toggle("is-stuck", window.scrollY > 520);
  updateHeader();
  window.addEventListener("scroll", updateHeader, { passive: true });
  toggle.addEventListener("click", () => {
    const open = toggle.getAttribute("aria-expanded") !== "true";
    toggle.setAttribute("aria-expanded", String(open));
    nav.classList.toggle("is-open", open);
  });
  nav.addEventListener("click", (event) => {
    if (event.target.closest("a")) {
      toggle.setAttribute("aria-expanded", "false");
      nav.classList.remove("is-open");
    }
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      toggle.setAttribute("aria-expanded", "false");
      nav.classList.remove("is-open");
    }
  });
}

els.search?.addEventListener("input", (event) => {
  state.search = event.target.value;
  renderAssets();
});
els.clear?.addEventListener("click", () => {
  state.search = "";
  state.category = "All";
  els.search.value = "";
  renderFilters();
  renderAssets();
});
els.modal?.querySelector("[data-modal-close]")?.addEventListener("click", closeModal);
els.modal?.addEventListener("click", (event) => {
  const bounds = els.modal.getBoundingClientRect();
  if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) closeModal();
});
els.modal?.querySelector("[data-copy-link]")?.addEventListener("click", () => {
  if (state.activeAsset) copyText(absoluteUrl(state.activeAsset.src), `${state.activeAsset.title} link copied`);
});
els.modal?.querySelector("[data-copy-markdown]")?.addEventListener("click", () => {
  if (!state.activeAsset) return;
  const url = absoluteUrl(state.activeAsset.src);
  copyText(`![${state.activeAsset.title}](${url})`, "Reddit Markdown copied");
});
els.form?.addEventListener("input", updateThreadPreview);
els.form?.addEventListener("change", updateThreadPreview);
document.querySelector("[data-copy-thread]")?.addEventListener("click", () => copyText(threadMarkdown(), "Thread Markdown copied"));
const templatePath = "assets/templates/character-introduction-template.png";
document.querySelector("[data-copy-template-link]")?.addEventListener("click", () => copyText(absoluteUrl(templatePath), "Template link copied"));
document.querySelector("[data-copy-template-markdown]")?.addEventListener("click", () => copyText(`![Salt Glass Horizon Character Introduction Template](${absoluteUrl(templatePath)})`, "Template Markdown copied"));

setupNavigation();
renderPrompts();
updateThreadPreview();
if (els.grid) loadAssets();
