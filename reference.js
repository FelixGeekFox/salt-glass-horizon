(() => {
  "use strict";

  const galleries = new Map(
    [...document.querySelectorAll("[data-gallery]")].map((element) => [element.dataset.gallery, element])
  );
  const status = document.querySelector("[data-status]");
  const lightbox = document.querySelector("[data-lightbox]");
  const lightboxImage = document.querySelector("[data-lightbox-image]");
  const lightboxTitle = document.querySelector("[data-lightbox-title]");
  const toast = document.querySelector("[data-toast]");
  let toastTimer;

  const assetUrl = (path) => new URL(path, document.baseURI).href;

  function showToast(message) {
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 2200);
  }

  async function copyText(text, confirmation) {
    try {
      await navigator.clipboard.writeText(text);
    } catch (_) {
      const field = document.createElement("textarea");
      field.value = text;
      field.setAttribute("readonly", "");
      field.style.position = "fixed";
      field.style.opacity = "0";
      document.body.append(field);
      field.select();
      document.execCommand("copy");
      field.remove();
    }
    showToast(confirmation);
  }

  function openLightbox(asset) {
    lightboxImage.src = assetUrl(asset.src);
    lightboxImage.alt = asset.title;
    lightboxTitle.textContent = asset.title;
    lightbox.showModal();
  }

  function createCard(asset) {
    const article = document.createElement("article");
    article.className = "card";

    const imageButton = document.createElement("button");
    imageButton.className = "image-button";
    imageButton.type = "button";
    imageButton.setAttribute("aria-label", `View ${asset.title} full screen`);
    imageButton.addEventListener("click", () => openLightbox(asset));

    const image = document.createElement("img");
    image.src = assetUrl(asset.preview);
    image.alt = asset.title;
    image.loading = "lazy";
    image.decoding = "async";
    image.width = asset.width;
    image.height = asset.height;
    imageButton.append(image);

    const body = document.createElement("div");
    body.className = "card-body";
    const title = document.createElement("h3");
    title.textContent = asset.title;
    const description = document.createElement("p");
    description.textContent = asset.description;
    const actions = document.createElement("div");
    actions.className = "actions";

    const view = document.createElement("button");
    view.type = "button";
    view.textContent = "Full screen";
    view.addEventListener("click", () => openLightbox(asset));

    const copyLink = document.createElement("button");
    copyLink.type = "button";
    copyLink.textContent = "Copy link";
    copyLink.addEventListener("click", () => copyText(assetUrl(asset.src), "Direct link copied"));

    const copyMarkdown = document.createElement("button");
    copyMarkdown.type = "button";
    copyMarkdown.textContent = "Copy Reddit Markdown";
    copyMarkdown.addEventListener("click", () => {
      copyText(`![${asset.title}](${assetUrl(asset.src)})`, "Reddit Markdown copied");
    });

    const download = document.createElement("a");
    download.textContent = "Download PNG";
    download.href = assetUrl(asset.src);
    download.download = asset.src.split("/").pop();
    download.setAttribute("aria-label", `Download original PNG of ${asset.title}`);

    actions.append(view, copyLink, copyMarkdown, download);
    body.append(title, description, actions);
    article.append(imageButton, body);
    return article;
  }

  async function loadGallery() {
    try {
      const response = await fetch(new URL("assets/manifest.json?v=11", document.baseURI));
      if (!response.ok) throw new Error(`Archive request failed (${response.status})`);
      const manifest = await response.json();
      const assets = manifest.filter((asset) =>
        galleries.has(asset.category) &&
        asset.format === "PNG" &&
        typeof asset.src === "string" &&
        asset.src.toLowerCase().endsWith(".png") &&
        typeof asset.preview === "string"
      );

      for (const [category, gallery] of galleries) {
        const categoryAssets = assets.filter((asset) => asset.category === category);
        categoryAssets.forEach((asset) => gallery.append(createCard(asset)));
      }
      status.textContent = `${assets.length} confirmed location images in the archive.`;
    } catch (error) {
      status.classList.add("error");
      status.textContent = "The reference archive could not be opened. Try refreshing the page.";
      console.error(error);
    }
  }

  document.querySelector("[data-close]").addEventListener("click", () => lightbox.close());
  lightbox.addEventListener("click", (event) => {
    if (event.target === lightbox) lightbox.close();
  });
  lightbox.addEventListener("close", () => {
    lightboxImage.src = "";
  });

  loadGallery();
})();
