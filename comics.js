const comicGrid = document.querySelector("[data-volume-grid]");

function volumeCard(volume) {
  const article = document.createElement("article");
  article.className = "volume-card";
  article.innerHTML = `
    <a class="volume-cover" href="${volume.readerUrl}">
      <img src="${volume.cover}" alt="Cover of ${volume.series} Volume ${volume.number}: ${volume.title}">
      <span class="volume-open">Read volume <b aria-hidden="true">→</b></span>
    </a>
    <div class="volume-copy">
      <p>Volume ${volume.number}</p>
      <h3>${volume.title}</h3>
      <span>${volume.description}</span>
      <small>${volume.storyPageCount} story pages · Complete</small>
    </div>`;
  return article;
}

async function loadComics() {
  try {
    const response = await fetch("assets/comics/manifest.json?v=10");
    if (!response.ok) throw new Error(`Comic library returned ${response.status}`);
    const data = await response.json();
    const volumes = [...data.volumes].sort((a, b) => a.number - b.number);
    comicGrid.replaceChildren(...volumes.map(volumeCard));
  } catch (error) {
    comicGrid.innerHTML = `<div class="comic-load-error"><strong>The shelf would not open.</strong><p>${error.message}</p></div>`;
  }
}

loadComics();
