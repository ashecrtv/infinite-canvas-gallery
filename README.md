# Infinite Canvas gallery

A drag-anywhere wall of artwork that loops forever, with an Explore / List switch. Plain HTML, CSS and
JavaScript: no build step and nothing to install. It is hosted free on GitHub Pages and shown on the
website with an embed, so the site's own header and footer stay around it.

## Files
- `index.html`: the gallery page (loads the fonts, the CSS, your pieces and the script)
- `pieces.js`: **your artwork**: one entry per card (picture, size, project name, services)
- `images/`: your pictures
- `infinite-canvas.css`, `infinite-canvas.js`: the gallery itself

## Add your own work
1. Put your pictures in `images/` (JPG or WebP, about 1,000px on the long side).
2. In `pieces.js`, change each entry's `src`, `alt`, `project` and `services`, and set `width` / `height`
   to the card's size in px (keep the picture's proportions; 160 to 290 wide looks like the demo).
3. The grid has 48 spots (8 × 6); with more pieces than that, raise `COLUMNS` (keep it even) or `ROWS` in `infinite-canvas.js`. Commit, and GitHub Pages updates within a minute or two.

## Turn on GitHub Pages
Repo → Settings → Pages → Source: "Deploy from a branch" → Branch: `main`, folder `/ (root)` → Save.
The address will be `https://<your-username>.github.io/<repo-name>/`.

## Embed it on your site
Add a custom HTML / embed block where the gallery should go, and paste:

```html
<iframe
  src="https://<your-username>.github.io/<repo-name>/"
  title="Gallery"
  style="display:block;width:100%;height:85vh;border:0"
  loading="lazy"
></iframe>
```

Change `85vh` to make it taller or shorter. The gallery fills whatever height the iframe has.
While the pointer is over the gallery, the wheel, trackpad and touch-drag move the gallery, not the page.
