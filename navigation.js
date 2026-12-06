const globalMenuToggle = document.querySelector("[data-global-menu-toggle]");
const globalMenu = document.querySelector("[data-global-menu], .global-menu");

const communityLinks = [
  { href: "community.html", label: "Community Home" },
  { href: "events.html", label: "Events" },
  { href: "roleplay-assets.html", label: "Roleplay Assets" },
  { href: "templates.html", label: "Templates" },
  { href: "reference.html", label: "Reference Gallery" },
  { href: "https://www.reddit.com/r/SaltGlassHorizon/", label: "Subreddit ↗", external: true },
];

const wikiRoutes = new Set([
  "wiki.html", "realms.html", "lore.html", "bestiary.html", "flora.html",
  "ardessa-bestiary.html", "ternovya-bestiary.html", "irdain-bestiary.html", "forest-court-bestiary.html",
]);
const comicRoutes = new Set(["comics.html", "comic.html"]);
const homeRoutes = new Set(["index.html", "explore.html"]);
const currentFile = location.pathname.split("/").pop() || "index.html";

function navLink(href, label, active = false) {
  const link = document.createElement("a");
  link.href = href;
  link.textContent = label;
  if (active) link.setAttribute("aria-current", "page");
  return link;
}

let communityToggle = null;
let communityMenu = null;

function setCommunityMenu(open, { focusFirst = false } = {}) {
  if (!communityToggle || !communityMenu) return;
  communityToggle.setAttribute("aria-expanded", String(open));
  communityMenu.classList.toggle("is-open", open);
  if (open && focusFirst) communityMenu.querySelector("a")?.focus();
}

if (globalMenu) {
  globalMenu.dataset.globalMenu = "";
  globalMenu.setAttribute("aria-label", "Primary navigation");

  const home = navLink("index.html", "Home", homeRoutes.has(currentFile));
  const wiki = navLink("wiki.html", "Wiki", wikiRoutes.has(currentFile));
  const comics = navLink("comics.html", "Comics", comicRoutes.has(currentFile));
  const community = document.createElement("div");
  community.className = "global-community";
  communityToggle = document.createElement("button");
  communityToggle.type = "button";
  communityToggle.className = "global-community-toggle";
  communityToggle.setAttribute("aria-expanded", "false");
  communityToggle.setAttribute("aria-haspopup", "true");
  communityToggle.setAttribute("aria-controls", "community-menu");
  communityToggle.append(document.createTextNode("Community"), Object.assign(document.createElement("span"), { textContent: "⌄" }));
  communityMenu = document.createElement("div");
  communityMenu.id = "community-menu";
  communityMenu.className = "global-community-menu";
  communityMenu.setAttribute("aria-label", "Community links");

  const localCommunityRoutes = new Set(communityLinks.filter(item => !item.external).map(item => item.href));
  const realmCommunityRoutes = ["ardessa", "ternovya", "irdain", "forest-court"].flatMap(realm => [
    `${realm}.html`,
    `${realm}-places.html`,
    `${realm}-clothing-style.html`,
    `${realm}-races.html`,
  ]);
  const communityIsActive = localCommunityRoutes.has(currentFile) || realmCommunityRoutes.includes(currentFile);
  community.classList.toggle("is-active", communityIsActive);
  if (communityIsActive) communityToggle.setAttribute("aria-current", "page");

  communityLinks.forEach(item => {
    const link = navLink(item.href, item.label, item.href === currentFile);
    if (item.external) {
      link.target = "_blank";
      link.rel = "noreferrer";
      link.className = "global-menu-cta";
    }
    communityMenu.append(link);
  });
  community.append(communityToggle, communityMenu);
  globalMenu.replaceChildren(home, wiki, comics, community);

  communityToggle.addEventListener("click", () => {
    setCommunityMenu(communityToggle.getAttribute("aria-expanded") !== "true");
  });
  communityToggle.addEventListener("keydown", event => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setCommunityMenu(true, { focusFirst: true });
    }
  });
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
  if (!open) setCommunityMenu(false);
}

if (globalMenuToggle && globalMenu) {
  globalMenuToggle.addEventListener("click", () => {
    setGlobalMenu(globalMenuToggle.getAttribute("aria-expanded") !== "true");
  });
  globalMenu.addEventListener("click", event => {
    if (event.target.closest("a")) setGlobalMenu(false);
  });
  document.addEventListener("click", event => {
    if (!event.target.closest(".global-community")) setCommunityMenu(false);
    if (globalMenuToggle.getAttribute("aria-expanded") === "true" && !event.target.closest(".global-header")) setGlobalMenu(false);
  });
  document.addEventListener("keydown", event => {
    if (event.key !== "Escape") return;
    if (communityToggle?.getAttribute("aria-expanded") === "true") {
      setCommunityMenu(false);
      communityToggle.focus();
      return;
    }
    setGlobalMenu(false);
    if (globalMenuToggle.getAttribute("aria-expanded") === "false" && window.innerWidth <= 900) globalMenuToggle.focus();
  });
  window.addEventListener("resize", () => {
    if (window.innerWidth > 900) setGlobalMenu(false);
  });
}
