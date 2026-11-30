const readerEls = {
  root: document.querySelector("[data-comic-reader]"),
  image: document.querySelector("[data-comic-page]"),
  stage: document.querySelector("[data-page-stage]"),
  volumeNumber: document.querySelector("[data-volume-number]"),
  title: document.querySelector("[data-volume-title]"),
  label: document.querySelector("[data-page-label]"),
  count: document.querySelector("[data-page-count]"),
  select: document.querySelector("[data-page-select]"),
  full: document.querySelector("[data-full-resolution]"),
  fit: document.querySelector("[data-fit-toggle]"),
  previous: [...document.querySelectorAll("[data-previous]")],
  next: [...document.querySelectorAll("[data-next]")],
  end: document.querySelector("[data-reader-end]"),
  endTitle: document.querySelector("[data-end-title]"),
  error: document.querySelector("[data-reader-error]"),
};

const readerState = { volume: null, page: 0, touchStart: null };

function requestedPage(total) {
  const value = Number.parseInt(new URLSearchParams(location.search).get("page"), 10);
  return Number.isInteger(value) ? Math.min(Math.max(value, 0), total - 1) : 0;
}

function updateUrl(push = true) {
  const url = new URL(location.href);
  url.searchParams.set("volume", readerState.volume.id);
  url.searchParams.set("page", String(readerState.page));
  history[push ? "pushState" : "replaceState"]({}, "", url);
}

function preload(index) {
  const page = readerState.volume.pages[index];
  if (!page) return;
  const image = new Image();
  image.src = page.src;
}

function showPage(index, { push = true, focus = false } = {}) {
  const pages = readerState.volume.pages;
  readerState.page = Math.min(Math.max(index, 0), pages.length - 1);
  const page = pages[readerState.page];
  readerEls.image.src = page.src;
  readerEls.image.width = page.width;
  readerEls.image.height = page.height;
  readerEls.image.alt = `${readerState.volume.series} Volume ${readerState.volume.number}: ${readerState.volume.title}, ${page.label}`;
  readerEls.label.textContent = page.label;
  readerEls.count.textContent = `${readerState.page + 1} / ${pages.length}`;
  readerEls.select.value = String(readerState.page);
  readerEls.full.href = page.src;
  readerEls.previous.forEach(button => { button.disabled = readerState.page === 0; });
  readerEls.next.forEach(button => { button.disabled = readerState.page === pages.length - 1; });
  readerEls.end.hidden = readerState.page !== pages.length - 1;
  updateUrl(push);
  preload(readerState.page - 1);
  preload(readerState.page + 1);
  if (focus) readerEls.image.scrollIntoView({ behavior: "smooth", block: "start" });
}

function move(amount) {
  const next = readerState.page + amount;
  if (next < 0 || next >= readerState.volume.pages.length) return;
  showPage(next, { focus: true });
}

async function openReader() {
  try {
    const response = await fetch("assets/comics/manifest.json?v=1");
    if (!response.ok) throw new Error(`Comic library returned ${response.status}`);
    const data = await response.json();
    const requestedVolume = new URLSearchParams(location.search).get("volume") || data.volumes[0]?.id;
    const volume = data.volumes.find(item => item.id === requestedVolume);
    if (!volume) throw new Error("Unknown volume");
    readerState.volume = volume;
    readerEls.volumeNumber.textContent = `Volume ${volume.number}`;
    readerEls.title.textContent = volume.title;
    readerEls.endTitle.textContent = `${volume.series}: ${volume.title}`;
    document.title = `Volume ${volume.number}: ${volume.title} | ${volume.series}`;
    readerEls.select.replaceChildren(...volume.pages.map((page, index) => new Option(page.label, String(index))));
    showPage(requestedPage(volume.pages.length), { push: false });
  } catch (error) {
    readerEls.stage.hidden = true;
    document.querySelector(".reader-controls").hidden = true;
    readerEls.error.hidden = false;
    console.error(error);
  }
}

readerEls.previous.forEach(button => button.addEventListener("click", () => move(-1)));
readerEls.next.forEach(button => button.addEventListener("click", () => move(1)));
readerEls.select.addEventListener("change", event => showPage(Number(event.target.value), { focus: true }));
readerEls.fit.addEventListener("click", () => {
  const zoomed = readerEls.stage.classList.toggle("is-actual-size");
  readerEls.fit.setAttribute("aria-pressed", String(zoomed));
  readerEls.fit.textContent = zoomed ? "Fit page" : "Actual size";
});
document.addEventListener("keydown", event => {
  if (event.target.matches("input,select,textarea,button")) return;
  if (event.key === "ArrowLeft") move(-1);
  if (event.key === "ArrowRight") move(1);
  if (event.key === "Home") showPage(0, { focus: true });
  if (event.key === "End" && readerState.volume) showPage(readerState.volume.pages.length - 1, { focus: true });
});
readerEls.stage.addEventListener("touchstart", event => { readerState.touchStart = event.changedTouches[0].clientX; }, { passive: true });
readerEls.stage.addEventListener("touchend", event => {
  if (readerState.touchStart === null) return;
  const distance = event.changedTouches[0].clientX - readerState.touchStart;
  readerState.touchStart = null;
  if (Math.abs(distance) > 55) move(distance > 0 ? -1 : 1);
}, { passive: true });
window.addEventListener("popstate", () => {
  if (!readerState.volume) return;
  showPage(requestedPage(readerState.volume.pages.length), { push: false });
});

openReader();
