const globalMenuToggle = document.querySelector("[data-global-menu-toggle]");
const globalMenu = document.querySelector("[data-global-menu]");

if (globalMenu && !globalMenu.querySelector('a[href="comics.html"]')) {
  const comicsLink = document.createElement("a");
  comicsLink.href = "comics.html";
  comicsLink.textContent = "Comics";
  const templatesLink = globalMenu.querySelector('a[href="templates.html"]');
  globalMenu.insertBefore(comicsLink, templatesLink);
}

if (!document.querySelector(".site-credit")) {
  const credit = document.createElement("div");
  credit.className = "site-credit";
  credit.textContent = "Website designed and created by Felix Greyson and Ryuu Kurogane";
  document.body.append(credit);
}

function setGlobalMenu(open) {
  if (!globalMenuToggle || !globalMenu) return;
  globalMenuToggle.setAttribute("aria-expanded", String(open));
  globalMenu.classList.toggle("is-open", open);
  document.body.classList.toggle("menu-open", open);
}

if (globalMenuToggle && globalMenu) {
  globalMenuToggle.addEventListener("click", () => {
    setGlobalMenu(globalMenuToggle.getAttribute("aria-expanded") !== "true");
  });
  globalMenu.addEventListener("click", event => {
    if (event.target.closest("a")) setGlobalMenu(false);
  });
  document.addEventListener("click", event => {
    if (globalMenuToggle.getAttribute("aria-expanded") === "true" && !event.target.closest(".global-header")) setGlobalMenu(false);
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape") setGlobalMenu(false);
  });
  window.addEventListener("resize", () => {
    if (window.innerWidth > 900) setGlobalMenu(false);
  });
}
