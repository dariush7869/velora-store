# VELORA — Furniture store concept

An independent editorial e-commerce portfolio project for Dariush Manouchehri. VELORA is a fictional furniture brand, with a warm material palette, generous typography and a curated collection.

## Live demo

[Open VELORA](https://dariush7869.github.io/velora-store/)

## Experience

- Responsive editorial landing page, collection, and brand philosophy
- Category and budget filters, multi-word search (including materials and finishes), price/name sorting, and saved pieces
- Product galleries with selected-finish previews, an alternate angle and material detail
- Deep-linkable product detail views and comparison of up to three products
- Room Studio: a scale-aware 2D planner with furniture placement, pointer and keyboard movement, rotation, floor materials, editable finishes, presets, local layout saving and room-to-bag interaction
- Shopping bag with quantities, removal, and subtotal updates
- Device-local cart and wishlist persistence, validated legacy data and synchronization between open tabs
- Itemized simulated checkout with downloadable selection summary and **no** payment, personal data collection, or actual delivery
- Keyboard-accessible controls, focus styling, reduced-motion support

## Run

Open `index.html` in a recent browser or use `python3 -m http.server 8000` from the folder. No frameworks, build process, or external dependencies.

## Quality checks

The site intentionally has no bundler or production build step. GitHub Actions checks JavaScript syntax, links, asset budgets, comparison logic, and real-browser shopping flows. Run the browser suite locally with:

```sh
python3 -m pip install playwright==1.62.0
python3 -m playwright install chromium
python3 browser_test.py
```

The suite covers desktop, mobile and small-mobile widths, search and budget filters, saved pieces, comparison, gallery, checkout receipt, room-to-bag, and storage recovery. Set `CHROMIUM_PATH` to use an existing compatible Chromium installation.

## Files

- `index.html`: page structure
- `styles.css`: custom responsive design
- `app.js`: product catalog, galleries, comparison, storefront and room planner behavior
- `*.webp`: optimized, original generated concept imagery; not photographs of manufactured inventory
- `favicon.svg`: typographic project icon
- `browser_test.py`: dependency-light Playwright regression suite

All products, specifications, finish options and prices are invented for this demonstration. Gallery angles and material close-ups illustrate the default finish; selected-finish previews are concept images, not exact color samples. The floor plan uses approximate footprint dimensions and permits overlapping objects; it is not an architectural or installation tool. Gallery views are not a continuous 360° scan. The original visual direction and interactive implementation were created with AI assistance, and the imagery was generated for this portfolio concept. VELORA does not represent a functioning retailer.
