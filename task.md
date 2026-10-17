Here's how the site measures up against the client's category structure.

**What already matches**
- **Planner layouts and prices:** all 5 layouts (daily, weekly, dated full page, dated half page, notebook planner) plus Notebook are in `src/config/pricing.js`, each with hardcover and softcover base prices.
- **Covers, bindings and add-ons:** cover types (hardcover, softcover), bindings (spiral, hardbound), foil colours, add-ons (gift wrap, band, ribbon, premium pages, express) and delivery/pickup are all defined.
- **Product data:** there's one product per planner layout, with the cover design as a single field on each. That's close to the client's idea of variants under one product.
- **Category cards:** the homepage shows Notebooks, Personalised Stationery and Gift Sets, which match three of their categories.
- **Corporate:** there's a homepage section with an enquiry button.
- **Customiser preview:** it walks through layout, cover, design, colour, name, placement, foil and inner pages.

**Homepage and menu problems**
1. **Planners aren't the hero.** The client wants 2027 Year Planners to be the first thing people see. Our hero says "Personalised planners, journals and notebooks" with a generic "Shop the collection" button.
2. **The menu shows the wrong categories.** It has Gratitude journals and Wedding planners, which the client never listed. Personalised Stationery, Gift Sets and Corporate Gifting are missing. The footer reuses the same menu.
3. **Corporate has no page of its own.** It's only a homepage section that nothing links to. `/corporate` is in the sitemap, but the page doesn't exist. The client wants Request a Quote by email as the main action, and ours leads with WhatsApp.
4. **The Collection cards show the wrong products.** The section is called "2027 planners", but the cards show "Hold Gratitude Journal", "Aurea Dated Diary" and "Verdure Notebook", which aren't the real planner products.
5. **Planners are missing from the category cards,** even though they're the main category.
6. **Search** suggests the gratitude and wedding categories, and its links to Personalised Stationery and Gift Sets lead nowhere.

**Product and data problems**
7. **Only two categories exist in the code,** planners and notebooks. There are no Personalised Stationery, Gift Sets or Corporate products, and no "By layout" or "Customised planners" subcategories.
8. **The shop category pages are placeholders.** There's also an extra "gifts" category the client didn't list, and no corporate, contact or customised-planner pages.
9. **There's no way to upload your own design.** The client wants customers to be able to send an HD PDF of their own design, but the customiser only mentions "or upload your own" and has no actual upload.
10. **Binding can't be chosen.** The product page only offers hardcover or softcover, so the client's 4 combinations (hardcover or softcover, each hardbound or spiral bound) can't be picked.
11. **Notebook inner pages are missing.** The client wants ruled, blank or dotted. The product data has no inner-pages field, and the customiser uses different options (Dotted, Lined, Plain, Grid).
12. **Gift sets can't be put together.** There's no planner or notebook with a pen, no gift box option (only gift wrap) and no build-your-own set.
13. **Cover designs aren't real choices.** Each product has one fixed cover, rather than the 2027 cover collection as options under each layout.

**Suggested order of fixes**

*Homepage and menu (quick, no client input needed):*
1. Change the menu to 2027 Year Planners (All, By layout, Customised), Notebooks, Personalised Stationery, Gift Sets and Corporate Gifting.
2. Make the hero about 2027 Year Planners, with a "Choose your planner" button and a second "Upload your own design" button.
3. Use the real planner products in the Collection cards, and add Planners to the category cards.
4. Update the search suggestions and footer links to match the new menu.

*Product structure (bigger, better after the client's PDF arrives):*
5. Build a corporate page with Request a Quote and their list of corporate products, and link it from the menu, footer and homepage section.
6. Add binding and inner-page choices to the product page, with prices confirmed by the client.
7. Add a customised-planner path with HD PDF upload.
8. Make the 2027 cover designs selectable under each layout.
9. Add gift set and personalised stationery products, gift box options and a simple build-your-own set.


