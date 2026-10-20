import { createHash } from "crypto";
import fs from "fs/promises";
import path from "path";
import sharp from "sharp";
import connectDB from "../src/lib/mongodb.js";
import AddOn from "../src/models/AddOn.js";
import Category from "../src/models/Category.js";
import CoverDesign from "../src/models/CoverDesign.js";
import Product from "../src/models/Product.js";
import { invalidateStorefrontProducts } from "../src/lib/redis-cache.js";

const arg = (name) => process.argv[process.argv.indexOf(name) + 1];
const photosDir = arg("--photos");
const coversDir = arg("--covers");
if (!photosDir || !coversDir) throw new Error("Pass --photos and --covers directories.");

function cloudinaryConfig() {
  const raw = process.env.CLOUDINARY_URI?.trim().replace(/^CLOUDINARY_URL=/, "");
  const uri = new URL(raw);
  if (uri.protocol !== "cloudinary:" || !uri.hostname || !uri.username || !uri.password) throw new Error("CLOUDINARY_URI is invalid.");
  return { cloudName: uri.hostname, apiKey: decodeURIComponent(uri.username), apiSecret: decodeURIComponent(uri.password) };
}

const cloudinary = cloudinaryConfig();
const slugify = (value) => value.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const transformed = (url, transform) => url.replace("/image/upload/", `/image/upload/${transform}/`);

async function upload(buffer, { fileName, folder, publicId, type, allowedFormats }) {
  const timestamp = Math.floor(Date.now() / 1000).toString();
  const params = { allowed_formats: allowedFormats, folder, public_id: publicId, timestamp };
  const signatureText = Object.entries(params).sort(([a], [b]) => a.localeCompare(b)).map(([key, value]) => `${key}=${value}`).join("&");
  const signature = createHash("sha1").update(`${signatureText}${cloudinary.apiSecret}`).digest("hex");
  const form = new FormData();
  form.set("file", new Blob([buffer], { type }), fileName);
  form.set("api_key", cloudinary.apiKey);
  form.set("signature", signature);
  Object.entries(params).forEach(([key, value]) => form.set(key, value));
  const response = await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudinary.cloudName)}/image/upload`, { method: "POST", body: form });
  const result = await response.json().catch(() => ({}));
  if (!response.ok || !result.secure_url || !result.public_id) throw new Error(`Cloudinary upload failed for ${fileName}: ${result.error?.message || response.status}`);
  return result;
}

const coverFiles = [
  ["NOMAD", "Nomad", "A restrained typographic cover for plans that are always moving."],
  ["FAU03", "Zebra Tales", "A lively monochrome zebra pattern with a graphic editorial rhythm."],
  ["SLE01", "Sleek Green", "Deep green, minimal and calm for an understated everyday planner."],
  ["ABS02", "Summer Strokes", "Loose painted strokes in warm seasonal colour."],
  ["VIN02", "Secret Garden", "Layered botanical details inspired by a hidden garden."],
  ["FLO03", "Midnight Blooms", "Dark florals with rich contrast for a dramatic finish."],
  ["ABS03", "Coal to Ashes", "A tonal abstract composition moving from charcoal to soft grey."],
  ["VIN01", "Vintage Floral", "A softly aged floral print with a timeless stationery feel."],
  ["FLO02", "Hello Croton", "Graphic tropical foliage with confident colour and movement."],
  ["DRE02", "Pastel Tiles", "A quiet geometric tile pattern in soft pastel tones."],
  ["ABS01", "Sky Canvas", "An airy abstract cover inspired by an open, shifting sky."],
  ["FAU01", "Paw Punch", "A playful paw pattern made for animal lovers."],
  ["SLE02", "Yellow Fellow", "A bright yellow cover with a clean, optimistic character."],
  ["VIN03", "Golden", "A warm vintage-inspired design with a softly golden finish."],
  ["SLE03", "Dark Knight", "A deep near-black cover for a sharp, minimal look."],
  ["DRE03", "Pink Marble", "Flowing blush marble with a soft polished finish."],
  ["FLO01", "Blue Lotus", "A graceful blue botanical design built around lotus forms."],
  ["FAU02", "Deer Diary", "A delicate woodland illustration with a gentle storybook quality."],
  ["SGBP", "Small Girl Big Plans", "An encouraging statement cover for ambitious plans and growing ideas."],
  ["DRE01", "Powder Mist", "A hazy pastel composition with a light, dreamy finish."],
];

function matchCoverFile(files, code, name) {
  const normal = (value) => value.toLowerCase().replace(/[^a-z0-9]/g, "");
  return files.find((file) => normal(file).includes(normal(code))) || files.find((file) => normal(file).includes(normal(name)));
}

const photoFiles = {
  "ivory-maroon-planners": "IMG_8947.JPG",
  "green-notebook-pair": "IMG_8953.JPG",
  "green-hardbound-front": "IMG_8955.JPG",
  "mustard-patterned-diary": "IMG_8958.JPG",
  "mustard-patterned-close": "IMG_8961.JPG",
  "ivory-spiral-soft-styling": "IMG_8964.JPG",
  "maroon-spiral-soft-styling": "IMG_8968.JPG",
  "maroon-spiral-close": "IMG_8970.JPG",
  "ivory-spiral-overhead": "IMG_8972.JPG",
  "navy-spiral-overhead": "IMG_8974.JPG",
  "green-hardbound-soft-styling": "IMG_8975.JPG",
  "green-hardbound-ribbon": "IMG_8977.JPG",
  "planner-colour-trio": "IMG_8944.JPG",
  "planner-colour-trio-linen": "IMG_8945.JPG",
  "navy-ivory-spiral-pair": "IMG_8951.JPG",
};

const products = [
  { name: "2027 Weekly Planner", slug: "2027-weekly-planner", category: "2027-year-planners", type: "planner", photo: "ivory-maroon-planners", layout: ["Weekly planner", "weekly", 2900, 2600], short: "See the whole week at a glance, with room for priorities, appointments and notes.", description: "A practical 2027 planner for people who like to see the week clearly before it begins. Each spread keeps Monday to Sunday together, with considered space for priorities, appointments and the notes that gather around them. Choose your cover, binding and spiral colour, then finish it with your name in foil.", featured: true },
  { name: "2027 Daily Planner", slug: "2027-daily-planner", category: "2027-year-planners", type: "planner", photo: "navy-spiral-overhead", layout: ["Daily planner", "daily", 3100, 2700], short: "A full page for every day, designed for detailed schedules and generous notes.", description: "Give every day of 2027 its own page. The daily layout has room for appointments, tasks, notes and the unplanned details that never fit inside a small diary box. Made to order with your chosen cover, hardbound or spiral finish, and optional personalised foil name.", featured: true },
  { name: "2027 Dated Diary — One Day per Page", slug: "2027-dated-diary-one-day-per-page", category: "2027-year-planners", type: "planner", photo: "mustard-patterned-diary", layout: ["Dated diary, one day per page", "dated-full", 3200, 2800], short: "A dated page for every day of 2027, with space to plan, write and remember.", description: "A substantial dated diary for full schedules and thoughtful records. Every day of 2027 has a dedicated page, giving work plans, appointments and personal notes room to breathe. Select the cover and binding that suit your desk, then personalise the front in your preferred foil finish." },
  { name: "2027 Dated Diary — Two Days per Page", slug: "2027-dated-diary-two-days-per-page", category: "2027-year-planners", type: "planner", photo: "maroon-spiral-close", layout: ["Dated diary, two days per page", "dated-half", 2500, 2300], short: "A slimmer dated diary that balances useful writing space with easy portability.", description: "Two dated days share each page, creating a lighter 2027 diary that still leaves comfortable room for appointments and short notes. It slips easily into a work bag and can be made with your preferred cover, binding, spiral colour and foil personalisation." },
  { name: "Undated Weekly Planner", slug: "undated-weekly-planner", category: "2027-year-planners", type: "planner", photo: "ivory-spiral-overhead", layout: ["Undated weekly planner", "undated-weekly", 2800, 2500], short: "Flexible weekly planning pages that let you begin whenever you are ready.", description: "A weekly planner without printed dates, made for projects, changing routines and fresh starts that do not wait for January. Begin on any week and use every page. Choose a hardcover or softcover, hardbound or spiral finish, and a cover design that feels like yours." },
  { name: "Planner & Notebook", slug: "planner-and-notebook", category: "2027-year-planners", type: "planner", photo: "green-notebook-pair", layout: ["Planner and notebook", "notebook-planner", 3000, 2700], short: "Structured planning at the front, open notebook pages at the back.", description: "A useful hybrid for keeping plans and working notes in one place. The opening section provides clear planning pages, while the remaining pages are reserved for ideas, meeting notes and lists. Made to order in your selected cover and binding with optional name foiling." },
  { name: "Ruled Everyday Notebook", slug: "ruled-everyday-notebook", category: "notebooks", type: "notebook", photo: "green-hardbound-front", layout: ["Ruled notebook", "notebook", 2900, 2600], short: "A made-to-order ruled notebook for work, study and everyday writing.", description: "Smooth ruled pages, a durable made-to-order cover and a format that feels equally at home in meetings or beside the bed. Choose your binding and cover design, then add a name or initials to create a notebook that is unmistakably yours.", pages: true },
  { name: "Dotted Ideas Notebook", slug: "dotted-ideas-notebook", category: "notebooks", type: "notebook", photo: "green-hardbound-ribbon", layout: ["Dotted notebook", "notebook", 2900, 2600], short: "A subtle dot grid for notes, lists, diagrams and flexible page layouts.", description: "The light dot grid gives structure without getting in the way. Use it for notes, trackers, diagrams, sketches or a planning system of your own. Available with the complete Colour Press cover collection, two binding styles and personalised foil lettering.", pages: true },
  { name: "Blank Paper Notebook", slug: "blank-paper-notebook", category: "notebooks", type: "notebook", photo: "ivory-spiral-soft-styling", layout: ["Blank notebook", "notebook", 2900, 2600], short: "Unruled pages for sketches, visual notes and ideas that need more freedom.", description: "A clean blank-page notebook for drawing, brainstorming and visual thinking. The understated interior leaves each spread completely open, while the cover, binding and optional foil name let you make the outside personal.", pages: true },
  { name: "Personalised Name Notebook", slug: "personalised-name-notebook", category: "personalised-stationery", type: "stationery", photo: "maroon-spiral-soft-styling", layout: ["Personalised notebook", "notebook", 3400, 3100], short: "A notebook finished with your name in metallic foil and made especially for you.", description: "Choose a cover design, page style and binding, then add a name in gold, rose gold or silver foil. Every notebook is assembled after you order, creating a considered personal piece for work, study or gifting." },
  { name: "Personalised Initials Planner", slug: "personalised-initials-planner", category: "personalised-stationery", type: "stationery", photo: "green-hardbound-soft-styling", layout: ["Personalised planner", "weekly", 3400, 3100], short: "A weekly planner completed with your initials in a restrained foil finish.", description: "A clean weekly planner with a discreet monogram or initials applied by hand. Select the cover, binding and foil colour, position the personalisation in the preview and create a planner that feels quietly individual." },
  { name: "Custom Cover Notebook", slug: "custom-cover-notebook", category: "personalised-stationery", type: "stationery", photo: "planner-colour-trio", layout: ["Custom cover notebook", "notebook", 3900, 3600], short: "Turn your artwork, photograph or brand design into a made-to-order notebook cover.", description: "Upload a print-ready cover design and we will turn it into a finished notebook. Choose ruled, dotted or blank pages, select the binding and add optional foil details. Ideal for personal artwork, event stationery and one-off branded pieces.", ownDesign: true },
  { name: "2027 Planner & Pen Gift Set", slug: "2027-planner-and-pen-gift-set", category: "gift-sets", type: "gift-set", photo: "mustard-patterned-close", layout: ["Planner gift set", "weekly", 4500, 4200], short: "A personalised 2027 planner and matching pen, prepared as a ready-to-give set.", description: "A useful gift with a personal finish. The set includes a 2027 weekly planner, coordinating pen and presentation packaging. Choose the cover and binding, add the recipient’s name in foil and include gift wrap for a complete ready-to-give order.", gift: true },
  { name: "Personalised Notebook Gift Set", slug: "personalised-notebook-gift-set", category: "gift-sets", type: "gift-set", photo: "planner-colour-trio-linen", layout: ["Notebook gift set", "notebook", 4200, 3900], short: "A personalised notebook presented with thoughtful stationery extras.", description: "A made-to-order notebook paired with a pen and presented for gifting. Select the page style, cover and binding, then add the recipient’s name or initials in foil. Gift wrapping and a handwritten greeting card can be included at checkout.", gift: true },
  { name: "Corporate Branded Planner Collection", slug: "corporate-branded-planner-collection", category: "corporate-gifting", type: "corporate", photo: "navy-ivory-spiral-pair", layout: ["Corporate planner", "weekly", 0, 0], short: "Made-to-order planners for teams, client gifts, events and branded programmes.", description: "Create a coordinated planner order for your organisation with custom cover artwork, logo foiling, selected binding colours and optional presentation packaging. We will confirm quantities, production timing and pricing after reviewing your brief.", corporate: true },
];

await connectDB();
const [categories, addOns] = await Promise.all([Category.find().lean(), AddOn.find({ isActive: true }).lean()]);
const categoryBySlug = new Map(categories.map((item) => [item.slug, item]));
const addOnBySlug = new Map(addOns.map((item) => [item.slug, item]));
for (const product of products) if (!categoryBySlug.has(product.category)) throw new Error(`Missing category ${product.category}`);

const pdfFiles = (await fs.readdir(coversDir)).filter((file) => file.toLowerCase().endsWith(".pdf"));
const coverIds = [];
for (let index = 0; index < coverFiles.length; index += 1) {
  const [code, name, description] = coverFiles[index];
  const fileName = matchCoverFile(pdfFiles, code, name);
  if (!fileName) throw new Error(`Could not find the PDF for ${name}.`);
  const result = await upload(await fs.readFile(path.join(coversDir, fileName)), { fileName, folder: "colourpress/files/cover-designs", publicId: `${code.toLowerCase()}-${slugify(name)}`, type: "application/pdf", allowedFormats: "pdf" });
  const previewUrl = transformed(result.secure_url, "f_webp,pg_1,q_auto,w_1200");
  const cover = await CoverDesign.findOneAndUpdate(
    { $or: [{ code }, { name }] },
    { $set: { name, code, description, image: { url: previewUrl, publicId: result.public_id }, sourceFile: { url: result.secure_url, publicId: result.public_id, format: "pdf" }, thumbnail: previewUrl, priceAdd: 0, order: index, allowsColour: false, colours: [], isActive: true } },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true },
  );
  coverIds.push(cover._id);
  console.log(`Cover ${index + 1}/${coverFiles.length}: ${name}`);
}

const photoAssets = new Map();
let photoIndex = 0;
for (const [key, fileName] of Object.entries(photoFiles)) {
  const buffer = await sharp(path.join(photosDir, fileName)).rotate().resize({ width: 1800, height: 1800, fit: "inside", withoutEnlargement: true }).webp({ quality: 84 }).toBuffer();
  const result = await upload(buffer, { fileName: `${key}.webp`, folder: "colourpress/images/products", publicId: key, type: "image/webp", allowedFormats: "webp" });
  photoAssets.set(key, transformed(result.secure_url, "f_auto,q_auto,w_1600,c_limit"));
  photoIndex += 1;
  console.log(`Photo ${photoIndex}/${Object.keys(photoFiles).length}: ${key}`);
}

const placements = ["top-centre", "bottom-centre", "bottom-right"];
for (let index = 0; index < products.length; index += 1) {
  const item = products[index];
  const [layoutLabel, layoutValue, hardcoverPrice, softcoverPrice] = item.layout;
  const relatedKeys = Object.keys(photoFiles);
  const currentPhotoIndex = relatedKeys.indexOf(item.photo);
  const galleryKeys = [item.photo, relatedKeys[(currentPhotoIndex + 1) % relatedKeys.length], relatedKeys[(currentPhotoIndex + 2) % relatedKeys.length]];
  const imageAlt = `${item.name} photographed on softly styled fabric`;
  const selectedAddOns = ["custom-foiling", "book-band", "book-ribbon", "off-white-pages", ...(item.gift ? ["gift-wrap"] : []), ...(item.corporate ? [] : [])]
    .map((slug) => addOnBySlug.get(slug)?._id).filter(Boolean);
  const innerPages = (item.pages || item.slug.includes("notebook"))
    ? [
        { label: "Ruled pages", value: "ruled", priceAdd: 0, image: "" },
        { label: "Dotted pages", value: "dotted", priceAdd: 0, image: "" },
        { label: "Blank pages", value: "blank", priceAdd: 0, image: "" },
      ]
    : [];
  await Product.findOneAndUpdate(
    { slug: item.slug },
    { $set: {
      name: item.name, slug: item.slug, type: item.type, category: categoryBySlug.get(item.category)._id,
      shortDescription: item.short, description: item.description,
      images: galleryKeys.map((key, galleryIndex) => ({ url: photoAssets.get(key), alt: galleryIndex ? `${item.name}, additional product view ${galleryIndex + 1}` : imageAlt })),
      basePrice: Math.min(hardcoverPrice, softcoverPrice), quoteOnly: Boolean(item.corporate),
      layouts: [{ label: layoutLabel, value: layoutValue, hardcoverPrice, softcoverPrice }],
      coverTypes: ["hardcover", "softcover"], bindings: ["spiral", "hardbound"], spiralColours: ["black", "white"], innerPages,
      customisation: { coverDesigns: coverIds, allowOwnDesign: ["planner", "notebook"].includes(item.type) || Boolean(item.ownDesign || item.corporate), ownDesignPrice: item.ownDesign ? 500 : 0, allowPersonalisation: !item.corporate, personalisationPrice: 500, maxNameLength: 24, placements },
      addOns: selectedAddOns,
      specs: [
        { label: "Made", value: "Made to order in Sri Lanka" },
        { label: "Cover", value: "Hardcover or softcover" },
        { label: "Binding", value: "Hardbound or spiral bound" },
        { label: "Personalisation", value: item.corporate ? "Logo and brand artwork by quotation" : "Optional metallic foil name or initials" },
      ],
      included: item.gift ? [item.name, "Coordinating pen", "Presentation packaging"] : [item.name, "Selected cover and binding", "Quality checked before dispatch"],
      processingDays: item.corporate ? 7 : 3, isActive: true, isFeatured: Boolean(item.featured), isNewArrival: index < 6,
      tags: [item.category, layoutValue, item.type, "made-to-order", ...(item.corporate ? ["bulk", "branded"] : ["personalised"])],
    } },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true },
  );
  console.log(`Product ${index + 1}/${products.length}: ${item.name}`);
}

console.log(`Imported ${coverFiles.length} covers and ${products.length} products.`);
await invalidateStorefrontProducts();
process.exitCode = 0;
