const readerEls = {
  root: document.querySelector("[data-comic-reader]"),
  stage: document.querySelector("[data-page-stage]"),
  book: document.querySelector("[data-comic-book]"),
  volumeNumber: document.querySelector("[data-volume-number]"),
  title: document.querySelector("[data-volume-title]"),
  select: document.querySelector("[data-page-select]"),
  full: document.querySelector("[data-full-resolution]"),
  fit: document.querySelector("[data-fit-toggle]"),
  fullscreen: document.querySelector("[data-fullscreen-toggle]"),
  fullscreenExit: document.querySelector("[data-fullscreen-exit]"),
  status: document.querySelector("[data-spread-status]"),
  previous: [...document.querySelectorAll("[data-previous]")],
  next: [...document.querySelectorAll("[data-next]")],
  end: document.querySelector("[data-reader-end]"),
  endTitle: document.querySelector("[data-end-title]"),
  error: document.querySelector("[data-reader-error]"),
  frames: [...document.querySelectorAll(".comic-page-frame")].map(figure => ({
    figure,
    link: figure.querySelector("[data-page-link]"),
    image: figure.querySelector("[data-comic-page]"),
    label: figure.querySelector("[data-page-label]"),
    count: figure.querySelector("[data-page-count]"),
  })),
};

const spreadMedia = matchMedia("(max-width: 760px)");
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
const readerState = {
  volume: null,
  page: 0,
  mobile: spreadMedia.matches,
  touchStart: null,
  animating: false,
};

function clampPage(index, total) {
  return Math.min(Math.max(index, 0), total - 1);
}

function normalizePage(index, total) {
  const page = clampPage(index, total);
  if (readerState.mobile || page === 0) return page;
  return page % 2 === 0 ? page - 1 : page;
}

function requestedPage(total) {
  const value = Number.parseInt(new URLSearchParams(location.search).get("page"), 10);
  return normalizePage(Number.isInteger(value) ? value : 0, total);
}

function visibleIndexes(start = readerState.page) {
  if (readerState.mobile || start === 0) return [start];
  return [start, start + 1].filter(index => index < readerState.volume.pages.length);
}

function viewStarts() {
  const total = readerState.volume.pages.length;
  if (readerState.mobile) return Array.from({ length: total }, (_, index) => index);
  const starts = [0];
  for (let index = 1; index < total; index += 2) starts.push(index);
  return starts;
}

function viewLabel(start) {
  const pages = readerState.volume.pages;
  const indexes = readerState.mobile || start === 0 ? [start] : [start, start + 1].filter(index => index < pages.length);
  return indexes.map(index => pages[index].label).join(" + ");
}

function rebuildSelect() {
  readerEls.select.replaceChildren(...viewStarts().map(start => new Option(viewLabel(start), String(start))));
  readerEls.select.value = String(readerState.page);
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
  image.src = page.previewSrc || page.src;
}

function setFrame(frame, pageIndex) {
  if (pageIndex === undefined) {
    frame.figure.hidden = true;
    frame.figure.removeAttribute("data-page-index");
    return;
  }
  const page = readerState.volume.pages[pageIndex];
  frame.figure.hidden = false;
  frame.figure.dataset.pageIndex = String(pageIndex);
  frame.link.href = page.src;
  frame.link.setAttribute("aria-label", `Open ${page.label} at full resolution`);
  frame.image.src = readerEls.stage.classList.contains("is-actual-size") ? page.src : (page.previewSrc || page.src);
  frame.image.width = page.width;
  frame.image.height = page.height;
  frame.image.alt = `${readerState.volume.series} Volume ${readerState.volume.number}: ${readerState.volume.title}, ${page.label}`;
  frame.label.textContent = page.label;
  frame.count.textContent = `${pageIndex + 1} / ${readerState.volume.pages.length}`;
}

function targetFor(direction) {
  const total = readerState.volume.pages.length;
  if (readerState.mobile) {
    const target = readerState.page + direction;
    return target >= 0 && target < total ? target : null;
  }
  if (direction > 0) {
    const target = readerState.page === 0 ? 1 : readerState.page + 2;
    return target < total ? target : null;
  }
  if (readerState.page === 0) return null;
  return readerState.page === 1 ? 0 : Math.max(1, readerState.page - 2);
}

function updateControls() {
  const previous = targetFor(-1);
  const next = targetFor(1);
  readerEls.previous.forEach(button => { button.disabled = readerState.animating || previous === null; });
  readerEls.next.forEach(button => { button.disabled = readerState.animating || next === null; });
  readerEls.select.disabled = readerState.animating;
}

function renderView(index, { push = true, focus = false } = {}) {
  const pages = readerState.volume.pages;
  readerState.page = normalizePage(index, pages.length);
  const indexes = visibleIndexes();
  setFrame(readerEls.frames[0], indexes[0]);
  setFrame(readerEls.frames[1], indexes[1]);
  readerEls.book.classList.toggle("is-cover", !readerState.mobile && readerState.page === 0);
  readerEls.book.classList.toggle("is-single-page", indexes.length === 1);
  readerEls.select.value = String(readerState.page);
  const firstPage = pages[indexes[0]];
  readerEls.full.href = firstPage.src;
  readerEls.full.textContent = `${firstPage.label} full resolution ↗`;
  readerEls.end.hidden = !indexes.includes(pages.length - 1);
  readerEls.status.textContent = indexes.length === 1
    ? `Showing ${firstPage.label}, page ${indexes[0] + 1} of ${pages.length}.`
    : `Showing ${pages[indexes[0]].label} and ${pages[indexes[1]].label}, pages ${indexes[0] + 1} and ${indexes[1] + 1} of ${pages.length}.`;
  updateControls();
  updateUrl(push);
  const previous = targetFor(-1);
  const next = targetFor(1);
  [previous, next].filter(value => value !== null).forEach(start => {
    const preloadIndexes = readerState.mobile || start === 0 ? [start] : [start, start + 1];
    preloadIndexes.forEach(preload);
  });
  if (focus) readerEls.book.scrollIntoView({ behavior: reduceMotion.matches ? "auto" : "smooth", block: "start" });
}

function relativeFrameBox(frame) {
  const bookBox = readerEls.book.getBoundingClientRect();
  const frameBox = frame.getBoundingClientRect();
  return {
    left: frameBox.left - bookBox.left,
    top: frameBox.top - bookBox.top,
    width: frameBox.width,
    height: frameBox.height,
  };
}

function clonePageFrame(frame) {
  const clone = frame.cloneNode(true);
  clone.hidden = false;
  clone.removeAttribute("data-page-index");
  clone.setAttribute("aria-hidden", "true");
  clone.querySelectorAll("a,button,select").forEach(control => {
    control.removeAttribute("href");
    control.tabIndex = -1;
  });
  return clone;
}

function positionLayer(layer, box) {
  Object.assign(layer.style, {
    left: `${box.left}px`,
    top: `${box.top}px`,
    width: `${box.width}px`,
    height: `${box.height}px`,
  });
}

function turningFrames(direction) {
  const indexes = visibleIndexes();
  if (readerState.mobile || indexes.length === 1) {
    return { turning: readerEls.frames[0].figure, stationary: null };
  }
  return direction > 0
    ? { turning: readerEls.frames[1].figure, stationary: readerEls.frames[0].figure }
    : { turning: readerEls.frames[0].figure, stationary: readerEls.frames[1].figure };
}

function incomingFrame(direction) {
  const indexes = visibleIndexes();
  if (readerState.mobile || indexes.length === 1) return readerEls.frames[0].figure;
  return direction > 0 ? readerEls.frames[0].figure : readerEls.frames[1].figure;
}

async function animatePageSheet(direction, target, push) {
  const oldFrames = turningFrames(direction);
  const turnBox = relativeFrameBox(oldFrames.turning);
  const frontClone = clonePageFrame(oldFrames.turning);
  const stationaryBox = oldFrames.stationary ? relativeFrameBox(oldFrames.stationary) : null;
  const stationaryClone = oldFrames.stationary ? clonePageFrame(oldFrames.stationary) : null;

  renderView(target, { push, focus: false });

  let stationaryLayer = null;
  if (stationaryClone && stationaryBox) {
    stationaryLayer = document.createElement("div");
    stationaryLayer.className = "page-turn-stationary";
    stationaryLayer.append(stationaryClone);
    positionLayer(stationaryLayer, stationaryBox);
    readerEls.book.append(stationaryLayer);
  }

  const sheet = document.createElement("div");
  sheet.className = `page-turn-sheet is-${direction > 0 ? "forward" : "backward"}`;
  positionLayer(sheet, turnBox);
  const front = document.createElement("div");
  front.className = "page-turn-face is-front";
  front.append(frontClone);
  const back = document.createElement("div");
  back.className = "page-turn-face is-back";
  back.append(clonePageFrame(incomingFrame(direction)));
  sheet.append(front, back);
  readerEls.book.append(sheet);

  const animation = sheet.animate(direction > 0
    ? [
        { transform: "rotateY(0deg) translateZ(0)", offset: 0 },
        { transform: "rotateY(-48deg) translateZ(12px)", offset: .28 },
        { transform: "rotateY(-112deg) translateZ(12px)", offset: .66 },
        { transform: "rotateY(-180deg) translateZ(0)", offset: 1 },
      ]
    : [
        { transform: "rotateY(0deg) translateZ(0)", offset: 0 },
        { transform: "rotateY(48deg) translateZ(12px)", offset: .28 },
        { transform: "rotateY(112deg) translateZ(12px)", offset: .66 },
        { transform: "rotateY(180deg) translateZ(0)", offset: 1 },
      ],
  { duration: 680, easing: "cubic-bezier(.42,.02,.14,1)", fill: "forwards" });
  try { await animation.finished; } catch {}
  animation.cancel();
  sheet.remove();
  stationaryLayer?.remove();
}

async function turnTo(index, { push = true, focus = true } = {}) {
  if (!readerState.volume || readerState.animating) return;
  const target = normalizePage(index, readerState.volume.pages.length);
  if (target === readerState.page) return;
  const direction = target > readerState.page ? 1 : -1;
  if (reduceMotion.matches || typeof Element.prototype.animate !== "function") {
    renderView(target, { push, focus });
    return;
  }
  readerState.animating = true;
  readerEls.book.classList.add("is-animating");
  updateControls();
  await animatePageSheet(direction, target, push);
  readerState.animating = false;
  readerEls.book.classList.remove("is-animating");
  updateControls();
  if (focus) readerEls.book.scrollIntoView({ behavior: reduceMotion.matches ? "auto" : "smooth", block: "start" });
}

function move(direction) {
  const target = targetFor(direction);
  if (target !== null) turnTo(target);
}

async function openReader() {
  try {
    const response = await fetch("assets/comics/manifest.json?v=12");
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
    readerState.page = requestedPage(volume.pages.length);
    rebuildSelect();
    renderView(readerState.page, { push: false });
  } catch (error) {
    readerEls.stage.hidden = true;
    document.querySelector(".reader-controls").hidden = true;
    readerEls.error.hidden = false;
    console.error(error);
  }
}

readerEls.previous.forEach(button => button.addEventListener("click", () => move(-1)));
readerEls.next.forEach(button => button.addEventListener("click", () => move(1)));
readerEls.select.addEventListener("change", event => turnTo(Number(event.target.value)));
readerEls.fit.addEventListener("click", () => {
  const zoomed = readerEls.stage.classList.toggle("is-actual-size");
  if (readerState.volume) visibleIndexes().forEach((page, i) => setFrame(readerEls.frames[i], page));
  readerEls.fit.setAttribute("aria-pressed", String(zoomed));
  readerEls.fit.textContent = zoomed ? "Fit book" : "Actual size";
});
function updateFullscreenControl() {
  const active = document.fullscreenElement === readerEls.stage;
  readerEls.fullscreen.setAttribute("aria-pressed", String(active));
  readerEls.fullscreen.textContent = active ? "Exit full screen" : "Full screen";
  readerEls.fullscreenExit.hidden = !active;
}
readerEls.fullscreen.hidden = typeof readerEls.stage.requestFullscreen !== "function";
readerEls.fullscreen.addEventListener("click", async () => {
  try {
    if (document.fullscreenElement === readerEls.stage) await document.exitFullscreen();
    else await readerEls.stage.requestFullscreen({ navigationUI: "hide" });
  } catch (error) {
    console.warn("Fullscreen could not be changed.", error);
  }
});
readerEls.fullscreenExit.addEventListener("click", () => {
  if (document.fullscreenElement) document.exitFullscreen();
});
document.addEventListener("fullscreenchange", updateFullscreenControl);
updateFullscreenControl();
document.addEventListener("keydown", event => {
  if (event.target.matches("input,select,textarea,button") || !readerState.volume) return;
  if (event.key === "ArrowLeft") move(-1);
  if (event.key === "ArrowRight") move(1);
  if (event.key === "Home") turnTo(0);
  if (event.key === "End") turnTo(readerState.volume.pages.length - 1);
});
readerEls.stage.addEventListener("touchstart", event => { readerState.touchStart = event.changedTouches[0].clientX; }, { passive: true });
readerEls.stage.addEventListener("touchend", event => {
  if (readerState.touchStart === null) return;
  const distance = event.changedTouches[0].clientX - readerState.touchStart;
  readerState.touchStart = null;
  if (Math.abs(distance) > 55) move(distance > 0 ? -1 : 1);
}, { passive: true });
spreadMedia.addEventListener("change", event => {
  if (!readerState.volume) return;
  readerState.mobile = event.matches;
  readerState.page = normalizePage(readerState.page, readerState.volume.pages.length);
  rebuildSelect();
  renderView(readerState.page, { push: false });
});
window.addEventListener("popstate", () => {
  if (!readerState.volume) return;
  renderView(requestedPage(readerState.volume.pages.length), { push: false });
});

openReader();
