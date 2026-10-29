# Client catalogue review — 29 October 2026

## Implemented customer journey

Shop → inside layout → Signature Collection / Game Plan Edit / Create your own → named cover → product options → personalisation.

The five layouts appear in the requested order: Daily Planner, Weekly Planner, Notebook Planner, full-page dated diary, half-page dated diary. Each layout has its supplied overview image first and annotated inside-page guide second. All 23 active client covers are available with every layout; products retain their existing IDs and URLs.

Collection customers personalise their chosen cover. The separate Create your own route offers a solid colour with lettering or an uploaded PDF. The Trump Card supports changing its centre initial. Product options include paper, laminate finish, appropriate binding, and the Notebook Planner's ruled/dotted/mixed/blank pages.

## Sources reviewed

- `2027 with names/2027`: original flat artwork for 18 Signature and five Game Plan covers.
- `2027 - Product Names and Descriptions.docx`: five approved Game Plan names and descriptions, saved through the admin panel.
- `The Game Plan Edit - Mockups.zip`: five clean individual product images, excluding decorative social-media backgrounds.
- `Signature Collection- Mockups.zip`: 18 named individual product images; authoritative spellings Rosé and Solstice.
- Supplied Daily, Weekly and Notebook Planner overview images and the two diary overview images.
- `Inner page descriptions.zip`: five annotated inside-page guides.
- Six voice notes: 28 October 22:12 and 22:16; 29 October 00:03, 00:23, 10:27 and 15:02. These cover the customer journey, early mobile customisation, product copy, hero brightness, layout galleries/order and workshop order sheet.
- Supplied product specifications and descriptions in the conversation.

Existing Our Story and founder videos remain as requested. The hero keeps the client's flat-lay video, with a bottom-only gradient behind white content, no full-video dark filter, and the “Shop now” CTA.

## Data preservation

A catalogue export was saved locally before the import in `.catalogue-backups/catalogue-2026-10-28T20-06-53-931Z.json`. Nine unrelated placeholder products were deactivated, not deleted. Existing customer orders and their saved product details were preserved. Flat cover artwork and individual product display images are stored separately.

## Review before opening orders

Existing selling prices were retained for review by explicit user instruction. The five products have `pricing-review` tags and `acceptingOrders: false`. Personalisation previews work; payment is blocked both in the interface and server pricing. Product SEO excludes unconfirmed offer prices. WhatsApp enquiries identify the displayed total as provisional.

Confirm layout/cover-type prices, paper and laminate surcharges, and personalisation/add-on prices. Paper and laminate choices currently carry no additional surcharge; the old separate off-white-paper checkbox is hidden when paper is already a product option. After confirmation, update prices, remove the `pricing-review` tag and enable accepting orders for each approved product.

The supplied Notebook Planner and half-page diary text repeated weekly-planner contents. These repeated weekly claims were not published for those layouts. The annotated guides were used for their page descriptions. The Daily guide explicitly says its schedule is undated, so its introduction was corrected accordingly.

## Workshop coordination

Admin → Orders → Workshop order log provides a sheet view, date filters and an Excel-compatible CSV. Online orders appear automatically, one row per item. Agreed WhatsApp orders can be recorded manually; chat clicks do not create orders. Offline payment notes do not verify gateway payment. Sandbox payment rows remain identified as tests.

The export includes customer/delivery details, layout, cover, cover colour, binding, paper, finish, inner pages, lettering, font name/file URL, foil, quantity, totals, add-ons/gift notes and uploaded artwork URL. It is restricted to signed-in active admins.

## Import maintenance

The completed import does not need to be rerun. For a future controlled re-import, extract the cover ZIPs into `.catalogue-backups/catalogue-assets/signature` and `game`, run `scripts/import-client-2027.mjs` with configured MongoDB/Cloudinary credentials, then run `scripts/import-layout-guides.mjs` against the extracted five-guide folder. The second import preserves the layout overview as the first image and adds the guide second. Both scripts refresh storefront caches. Backups and local speech tooling are ignored by Git.
