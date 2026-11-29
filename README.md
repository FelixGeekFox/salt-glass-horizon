# Salt Glass Horizon Creator Kit

A public library of thread graphics, portrait overlays, prompt fragments, and roleplay tools for [`r/SaltGlassHorizon`](https://www.reddit.com/r/SaltGlassHorizon/), a shared fantasy world where salt holds magic and two princes seek peace on the brink of war.

## Live site

**[felixgeekfox.github.io/salt-glass-horizon](https://felixgeekfox.github.io/salt-glass-horizon/)**

## What is included

- A filterable, searchable asset gallery
- Direct-link and Reddit Markdown copy tools
- Downloadable, editable SVG starter assets
- A live roleplay-thread Markdown builder
- Modular image-generation prompt fragments
- Responsive, dependency-free static hosting through GitHub Pages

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
