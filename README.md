# Salt Glass Horizon Creator Kit

A public library of thread graphics, portrait overlays, prompt fragments, and roleplay tools for [`r/SaltGlassHorizon`](https://www.reddit.com/r/SaltGlassHorizon/), a shared fantasy world where salt holds magic and two princes seek peace on the brink of war.

## Live site

**[felixgeekfox.github.io/salt-glass-horizon](https://felixgeekfox.github.io/salt-glass-horizon/)**

## What is included

- A filterable, searchable asset gallery with 21 initial resources
- A searchable World Archive for lore, history, magic, places, culture, and text-only character profiles
- A dedicated background/reference gallery grouped under Ardessa, the Forest Court, Irdain, and Ternovya
- A searchable illustrated Bestiary with 29 sourced creature field records, realm-specific directories, and a shared Towns & Cities collection
- A Templates section with the full-resolution Character Introduction Template
- Direct-link and Reddit Markdown copy tools
- Downloadable, editable SVG starter assets
- A live roleplay-thread Markdown builder
- Modular image-generation prompt fragments
- Responsive, dependency-free static hosting through GitHub Pages

## Site map

- [`index.html`](index.html) — Three-card landing page for the primary archive areas
- [`roleplay-assets.html`](roleplay-assets.html) — Regional gateway to the Ardessa, Forest Court, Ternovya, and Irdain visual-resource archives
- [`ardessa.html`](ardessa.html), [`forest-court.html`](forest-court.html), [`ternovya.html`](ternovya.html), [`irdain.html`](irdain.html) — Realm hubs for Places, Clothing and Style, Races, and Bestiary records
- `*-places.html`, `*-clothing-style.html`, `*-races.html`, `*-bestiary.html` — Dedicated approved visual-reference collections for each realm
- [`bestiary.html`](bestiary.html) — Complete filterable creature directory with selected field-record profiles
- [`templates.html`](templates.html) — Official reusable layouts and download tools
- [`wiki.html`](wiki.html) — Illustrated Wiki gateway for realms and world resources
- [`lore.html`](lore.html) — Searchable lore archive with canon-status labels and hash-linked entries; legacy `wiki.html#entry` links redirect here
- [`comics.html`](comics.html) — Chronological comic-volume shelf
- [`comic.html`](comic.html) — Full-resolution, keyboard- and swipe-enabled comic reader driven by `assets/comics/manifest.json`
- [`events.html`](events.html) — Official community event calendar and archive
- [`reference.html`](reference.html) — Background and location art grouped by region

The World Archive deliberately distinguishes **Confirmed**, **Official Event**, **Visual Reference**, and **Open Canon** material. An unfinished biography or history remains visibly unfinished instead of being padded with inference.

The Wiki and realm-resource pages use a shared midnight-indigo, ivory, and antique-gold design system. Existing Wiki hashes and legacy gallery URLs remain stable.

Approved character introduction sheets live under `assets/wiki/characters/` and are attached to their matching Lore Archive entries. New comic volumes should be added to `assets/comics/` and then registered in the comic manifest.

## Adding an asset

1. Place the image in an appropriate folder under `assets/`.
2. Add its metadata to [`assets/manifest.json`](assets/manifest.json).
3. Commit and push. GitHub Pages will serve the new asset from the same stable URL structure.

Each manifest entry supports:

```json
{
  "id": "unique-id",
  "title": "Display title",
  "category": "Collection name",
  "description": "Short gallery description",
  "src": "assets/path/to/file.svg",
  "width": 1600,
  "height": 500,
  "format": "SVG",
  "tags": ["searchable", "terms"],
  "usage": "Practical usage guidance",
  "credit": "Creator name"
}
```

## Adding a wiki entry

Add an entry to [`wiki/entries.json`](wiki/entries.json). Every entry records its category and canon status alongside facts, sections, and related links. Character art should not be added unless it has been explicitly approved for publication.

## Brand standards

The site follows Salt Glass Horizon visual identity v1.0:

- **Palette:** Midnight `#071B43`, Royal Blue `#092E83`, Glacial Blue `#77B9F0`, Saltglass `#35D6F1`, Aurora `#7861CF`, Starlight `#F2CC81`, and Pearl `#FFF3DA`
- **Typography:** Cinzel for display, Cormorant Garamond for editorial text, and Inter for body copy
- **Regional expression:** Ardessa uses warm stone, greenery, and lantern gold; the Forest Court uses old oak, moss, bronze, and amber; Irdain uses deep ocean and luminous cyan; Ternovya uses glacial blue, steel, and warm metal
- **Voice:** warm, curious, immersive, inclusive, collaborative, and protective of character autonomy

## Usage and credit

The starter graphics are community resources created for Salt Glass Horizon roleplay and creative work. You may download, resize, recolour, layer, and remix them for SGH posts and character material. Credit **Salt Glass Horizon Creator Kit** where practical.

Contributor-supplied assets may carry their own credit or usage note. Those individual notes take priority. Do not redistribute the collection as a standalone commercial asset pack.

## Development

The site uses plain HTML, CSS, and JavaScript. No build step or package installation is required.

Serve the repository locally rather than opening `index.html` directly, because the gallery loads its manifest with `fetch`:

```powershell
python -m http.server 4173
```

Then open `http://localhost:4173/`.
