import test from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { pathToFileURL } from "node:url";
import path from "node:path";
import { paperUpgradePrice, textPersonalisationPrice } from "../src/lib/customisation-pricing.js";
import { SOLID_COVER_ID, SOLID_COVERS } from "../src/config/solid-covers.js";

// Exercise the real server pricing function with in-memory catalogue records.
// No database, customer orders, uploads, gateway or email services are used.
const root = process.cwd();
const mocks = {
  "@/models/Product": "export default { find() { return { populate() {return this}, async lean() {return globalThis.pricingProducts} } } }",
  "@/models/AddOn": "export default { findOne() { return { async lean() { return globalThis.pricingGiftWrap || null } } }, find() { return { async lean() {return globalThis.pricingGiftWrap?.showAtCheckout ? [globalThis.pricingGiftWrap] : []} } } }",
  "@/models/BindingPricingSettings": "export default { findOne() { return { async lean() { return globalThis.pricingBindingSettings || null } } } }",
  "@/models/Category": "export default {}",
  "@/models/CoverDesign": "export default { find() { return { async lean() {return []} } } }",
  "@/lib/font-catalogue": 'export async function getPersonalisationFonts() { return [{id:"plain",name:"Plain",fileUrl:"",isActive:true},{id:"clarendon",name:"Clarendon BT",fileUrl:"",isActive:true}] }',
};
const hooks = registerHooks({ resolve(specifier, context, next) {
  if (mocks[specifier]) return { url: `data:text/javascript,${encodeURIComponent(mocks[specifier])}`, shortCircuit: true };
  if (specifier.startsWith("@/")) return next(pathToFileURL(path.join(root, "src", `${specifier.slice(2)}.js`)).href, context);
  return next(specifier, context);
} });
const { priceCheckout } = await import("../src/lib/checkout-pricing.js");
hooks.deregister();

function product(type = "notebook", extra = {}) {
  return { _id: "product1", slug: "notebook", name: "Notebook", type, category: {isActive:true}, tags: ["client-2027"],
    basePrice: 3000, layouts: [{ value: "ruled", label: "Ruled", hardcoverPrice: 3000, softcoverPrice: 2700 }],
    coverTypes: ["hardcover", "softcover"], bindings: ["hardbound"], spiralColours: [], paperOptions: ["80 gsm Brilliant White", "Premium Off-White"], finishOptions: ["Matte"], innerPages: [],
    customisation: {allowPersonalisation:true,personalisationPrice:500,maxNameLength:24,placements:["top-centre"]},
    addOns: [{slug:"custom-foiling",name:"Custom foiling",price:500},{slug:"off-white-pages",name:"Premium off-white pages",price:500},{slug:"book-band",name:"Book band",price:250}], ...extra };
}
function body({name="Simone",foil="Teal",paper="80 gsm Brilliant White",quantity=1,addOnSlugs=[],initials=""} = {}) {
  return {paymentMethod:"whatsapp",fulfilment:{method:"pickup"},orderAddOnSlugs:[],items:[{
    productSlug:"notebook",quantity,selection:{optionsConfirmed:true,layout:"ruled",coverType:"hardcover",binding:"hardbound",spiralColour:"",paper,finish:"Matte",cover:SOLID_COVER_ID,colour:SOLID_COVERS[0].name,pages:""},
    personalisation:{name,initials,foil,fontId:"plain",placement:"Top"}, addOnSlugs,designFileUrl:"",note:"",
  }]};
}
async function quote(options = {}, fixture = product()) {
  globalThis.pricingProducts = [fixture];
  return priceCheckout(body(options), "owner");
}

test("gift wrap is priced per customised book from the active catalogue and not charged again at checkout", async () => {
  globalThis.pricingGiftWrap = {slug:"gift-wrap", name:"Gift wrap", price:650, isActive:true, showAtCheckout:true};
  try {
    for (const type of ["notebook", "planner"]) {
      globalThis.pricingProducts = [product(type)];
      const request = body({name:"",foil:"",quantity:2,addOnSlugs:["gift-wrap"]});
      request.orderAddOnSlugs = ["gift-wrap"];
      const result = await priceCheckout(request,"owner");
      assert.equal(result.items[0].unitPrice,3650);
      assert.equal(result.totalMinor,730000);
      assert.deepEqual(result.orderAddOns,[]);
    }
    globalThis.pricingGiftWrap.showAtCheckout = false;
    assert.equal((await quote({name:"",foil:"",addOnSlugs:["gift-wrap"]})).totalMinor,365000);
    globalThis.pricingGiftWrap = null;
    await assert.rejects(quote({name:"",foil:"",addOnSlugs:["gift-wrap"]}), /add-on/i);
  } finally { globalThis.pricingGiftWrap = null; }
});

test("spiral ribbons are rejected at checkout, while bands work for every binding", async () => {
  for (const binding of ["spiral", "hardbound", "perfectbound"]) {
    const fixture = product();
    fixture.bindings = [binding];
    fixture.spiralColours = ["black"];
    fixture.addOns.push({slug:"book-ribbon",name:"Book ribbon",price:200});
    globalThis.pricingProducts = [fixture];
    const request = body({name:"",foil:"",addOnSlugs:["book-ribbon"]});
    request.items[0].selection.ribbonColour = "navy";
    request.items[0].selection.binding = binding;
    request.items[0].selection.spiralColour = binding === "spiral" ? "black" : "";
    if (binding === "spiral") await assert.rejects(priceCheckout(request,"owner"),/Book ribbons are only available/);
    else assert.equal((await priceCheckout(request,"owner")).totalMinor,320000);
    request.items[0].addOnSlugs = ["book-band"];
    request.items[0].selection.bandColour = "velvet-plum";
    assert.equal((await priceCheckout(request,"owner")).totalMinor,binding === "spiral" ? 355000 : 325000);
  }
});

test("spiral binding adds the configured global surcharge and other bindings do not", async () => {
  const fixture = product();
  fixture.bindings = ["spiral", "hardbound"];
  fixture.spiralColours = ["black", "white"];
  globalThis.pricingProducts = [fixture];
  const request = body({name:"",foil:""});
  request.items[0].selection.binding = "spiral";
  request.items[0].selection.spiralColour = "black";

  globalThis.pricingBindingSettings = null;
  assert.equal((await priceCheckout(request, "owner")).items[0].unitPrice, 3300);
  globalThis.pricingBindingSettings = { spiralSurcharge: 450 };
  const spiral = await priceCheckout(request, "owner");
  assert.equal(spiral.items[0].unitPrice, 3450);
  assert.deepEqual(spiral.items[0].addOns, [{ name: "Spiral binding surcharge", price: 450 }]);

  request.items[0].selection.binding = "hardbound";
  request.items[0].selection.spiralColour = "";
  assert.equal((await priceCheckout(request, "owner")).items[0].unitPrice, 3000);
  globalThis.pricingBindingSettings = null;
});

test("printed names and initials are free for notebooks and planners despite old catalogue fees", async () => {
  for (const type of ["notebook", "planner"]) {
    for (const foil of ["Teal", "Navy", "Black", "White", "Designer’s Choice (Best Match)"]) {
      const result = await quote({foil}, product(type));
      assert.equal(result.items[0].unitPrice, 3000);
      assert.equal(result.items[0].personalisation.price, 0);
      assert.equal(result.items[0].personalisation.foil, foil);
    }
    assert.equal((await quote({name:"",initials:"AJ"},product(type))).totalMinor,300000);
  }
});

test("checkout saves authoritative solid mockup data while keeping prices unchanged", async () => {
  const result = await quote({name:"Maya 2027",foil:"Teal"});
  assert.equal(result.totalMinor,300000);
  assert.equal(result.items[0].mockup.version,1);
  assert.equal(result.items[0].mockup.colourHex,SOLID_COVERS[0].hex);
  assert.equal(result.items[0].mockup.designImage,"");
  assert.equal(result.items[0].personalisation.text,"Maya 2027");
});

test("checkout validates admin-managed band colours and snapshots the current swatch", async () => {
  globalThis.pricingProducts = [product()];
  globalThis.pricingBindingSettings = {
    bandColours: [{ value: "sage", label: "Sage green", hex: "#778877", active: true }],
  };
  const request = body({name:"",foil:"",addOnSlugs:["book-band"]});
  request.items[0].selection.bandColour = "sage";
  const result = await priceCheckout(request, "owner");
  assert.equal(result.items[0].mockup.bandColour, "#778877");
  request.items[0].selection.bandColour = "not-a-saved-option";
  await assert.rejects(priceCheckout(request, "owner"), /colour is no longer available/);
  globalThis.pricingBindingSettings = null;
});

test("checkout validates managed solid covers and printed lettering colours", async () => {
  globalThis.pricingProducts = [product()];
  globalThis.pricingBindingSettings = {
    solidCoverColours: [{ value: "green-sage", label: "Sage", hex: "#778877", group: "Greens", active: true }],
    printedLetteringColours: [{ value: "clay-print", label: "Clay print", hex: "#A05E4D", active: true }],
  };
  const request = body({name:"Simone",foil:"Clay print"});
  request.items[0].selection.solidColour = "green-sage";
  request.items[0].selection.colour = "Sage";
  const result = await priceCheckout(request, "owner");
  assert.equal(result.items[0].mockup.colourHex, "#778877");
  assert.deepEqual(result.items[0].colour, { name: "Sage", hex: "#778877" });
  assert.equal(result.items[0].personalisation.foil, "Clay print");
  assert.equal(result.items[0].personalisation.foilHex, "#A05E4D");
  request.items[0].selection.solidColour = "removed-cover";
  await assert.rejects(priceCheckout(request, "owner"), /solid cover colour/);
  globalThis.pricingBindingSettings = null;
});

test("metallic foiling costs 500 exactly once and never adds the old name fee", async () => {
  for (const type of ["notebook", "planner"]) {
    for (const foil of ["Gold", "Silver", "Rose", "Rose gold", "Rose Gold"]) {
      const result = await quote({foil,addOnSlugs:["custom-foiling"]},product(type));
      assert.equal(result.totalMinor,350000);
      assert.equal(result.items[0].personalisation.price,0);
      assert.equal(result.items[0].addOns.filter(a=>a.name === "Custom foiling").length,1);
    }
  }
});

test("premium off-white adds 500 per notebook, even without any lettering", async () => {
  const result = await quote({name:"",foil:"",paper:"Premium Off-White",quantity:2});
  assert.equal(result.items[0].unitPrice,3500);
  assert.equal(result.totalMinor,700000);
  assert.deepEqual(result.items[0].addOns,[{name:"Premium off-white pages",price:500}]);
});

test("white paper remains included and changing back removes a stale paper add-on", async () => {
  const result = await quote({addOnSlugs:["off-white-pages"]});
  assert.equal(result.totalMinor,300000);
  assert.equal(result.items[0].addOns.length,0);
});

test("paper and foil upgrades combine once each alongside other paid extras", async () => {
  const request = body({foil:"Gold",paper:"Premium Off-White",addOnSlugs:["off-white-pages","custom-foiling","book-band"],quantity:2});
  request.items[0].selection.bandColour = "velvet-plum";
  globalThis.pricingProducts = [product()];
  const result = await priceCheckout(request, "owner");
  assert.equal(result.items[0].unitPrice,4250);
  assert.equal(result.items[0].lineTotal,8500);
  assert.deepEqual(Object.fromEntries(result.items[0].addOns.map(a=>[a.name,a.price])),{
    "Premium off-white pages":500,"Custom foiling":500,"Book band":250,
  });
});

test("printed lettering does not retain a stale metallic foil charge", async () => {
  assert.equal((await quote({foil:"Teal",addOnSlugs:["custom-foiling"]})).totalMinor,300000);
});

test("unsupported paper cannot be used to bypass a premium paper charge", async () => {
  await assert.rejects(quote({paper:"Off-white but free"}),/available paper/);
});

test("colour-only products do not require hidden catalogue paper or finish choices", async () => {
  const fixture = product("planner", {
    slug: "premium-planner",
    name: "Premium Planner",
    category: { isActive: true, slug: "premium-collection-2027-year-planners" },
    layouts: [],
    coverTypes: [],
    bindings: [],
    spiralColours: [],
    innerPages: [{ label: "Daily Planner pages", value: "Ruled", priceAdd: 0 }],
    paperOptions: ["80 GSM, Off- White Paper"],
    finishOptions: ["Velvet-Suede cover"],
    customisation: {
      coverDesigns: [{ name: "Legacy cover", priceAdd: 0 }],
      allowPersonalisation: true,
      personalisationPrice: 0,
      maxNameLength: 20,
      letteringMethods: ["debossing"],
      placements: ["bottom-centre"],
      fontIds: [],
    },
  });
  const request = body({ name: "", foil: "", paper: "" });
  request.items[0].productSlug = "premium-planner";
  request.items[0].selection = {
    optionsConfirmed: true,
    layout: "",
    coverType: "",
    cover: "",
    colour: "",
    solidColour: "",
    binding: "",
    spiralColour: "",
    bandColour: "",
    ribbonColour: "",
    pages: "",
    paper: "",
    finish: "",
    optionSelections: {},
  };
  request.items[0].personalisation = { name: "", initials: "", font: "", fontId: "", placement: "", foil: "" };
  globalThis.pricingProducts = [fixture];
  const result = await priceCheckout(request, "owner");
  assert.equal(result.items[0].unitPrice, 3000);
  assert.equal(result.items[0].paper, undefined);
  assert.equal(result.items[0].finish, undefined);
});

test("premium products accept three-letter initials and their configured debossing method", async () => {
  const fixture = product("planner", {
    slug: "premium-planner",
    name: "Premium Planner",
    category: { isActive: true, slug: "premium-collection-2027-year-planners" },
    layouts: [],
    coverTypes: [],
    bindings: [],
    spiralColours: [],
    innerPages: [{ label: "Daily Planner pages", value: "Ruled", priceAdd: 0 }],
    paperOptions: ["80 GSM, Off- White Paper"],
    finishOptions: ["Velvet-Suede cover"],
    optionGroups: [{ key: "sartor", name: "Sartor", required: true, selectionMode: "single", options: [{ key: "navy-blue", name: "Navy Blue", priceAdd: 0, isActive: true, tracksStock: true, stockQuantity: 10 }] }],
    customisation: {
      coverDesigns: [{ name: "Legacy cover", priceAdd: 0 }],
      allowPersonalisation: true,
      personalisationPrice: 0,
      maxNameLength: 3,
      initialsOnly: true,
      letteringMethods: ["debossing"],
      placements: ["bottom-right"],
      fontIds: ["clarendon"],
    },
  });
  const request = body({ name: "", foil: "", paper: "" });
  request.items[0].productSlug = "premium-planner";
  request.items[0].selection = {
    optionsConfirmed: true, layout: "", coverType: "", cover: "", colour: "", solidColour: "",
    binding: "", spiralColour: "", bandColour: "", ribbonColour: "", pages: "", paper: "", finish: "", optionSelections: { sartor: ["navy-blue"] },
  };
  request.items[0].personalisation = {
    name: "", initials: "ABC", font: "Clarendon BT", fontId: "clarendon", placement: "Right", foil: "Debossing", letteringMethod: "debossing",
  };
  globalThis.pricingProducts = [fixture];
  const result = await priceCheckout(request, "owner");
  assert.equal(result.items[0].personalisation.text, "ABC");
  assert.equal(result.items[0].personalisation.letteringMethod, "debossing");
  assert.equal(result.items[0].personalisation.foil, "Debossing");
  assert.equal(result.items[0].unitPrice, 3500);
});

test("premium debossing uses the shared lettering fee when the product has no foiling add-on", async () => {
  const fixture = product("planner", {
    isActive: true,
    slug: "premium-without-foiling-addon",
    category: { isActive: true, slug: "premium-collection-2027-year-planners" },
    layouts: [], coverTypes: [], bindings: [], spiralColours: [], innerPages: [], paperOptions: [], finishOptions: [],
    addOns: [{ slug: "book-band", name: "Book band", price: 250 }],
    customisation: {
      allowPersonalisation: true, personalisationPrice: 0, maxNameLength: 3, initialsOnly: true,
      letteringMethods: ["debossing"], placements: ["bottom-right"], fontIds: ["clarendon"],
    },
  });
  const request = body({ name: "", foil: "", paper: "" });
  request.items[0].productSlug = fixture.slug;
  request.items[0].selection = {
    optionsConfirmed: true, layout: "", coverType: "", cover: "", colour: "", solidColour: "",
    binding: "", spiralColour: "", bandColour: "", ribbonColour: "", pages: "", paper: "", finish: "",
  };
  request.items[0].personalisation = {
    name: "", initials: "YH", font: "Clarendon BT", fontId: "clarendon", placement: "Right", foil: "Debossing", letteringMethod: "debossing",
  };

  globalThis.pricingProducts = [fixture];
  const result = await priceCheckout(request, "owner");
  assert.equal(result.items[0].personalisation.price, 500);
  assert.equal(result.items[0].unitPrice, 3500);
  assert.equal(result.items[0].lineTotal, 3500);
  assert.equal(result.totalMinor, 350000);
});

test("premium font validation accepts a stale saved ID when the configured font name still matches", async () => {
  const fixture = product("planner", {
    slug: "premium-font-name-fallback",
    category: { isActive: true, slug: "premium-collection-2027-year-planners" },
    layouts: [], coverTypes: [], bindings: [], spiralColours: [], innerPages: [],
    customisation: { allowPersonalisation: true, personalisationPrice: 0, maxNameLength: 3, initialsOnly: true, letteringMethods: ["debossing"], placements: ["bottom-right"], fontIds: ["clarendon"] },
  });
  const request = body({ name: "", initials: "PS", paper: "" });
  request.items[0].productSlug = fixture.slug;
  request.items[0].selection = { optionsConfirmed: true, layout: "", coverType: "", cover: "", colour: "", solidColour: "", binding: "", spiralColour: "", pages: "", paper: "", finish: "", optionSelections: {} };
  request.items[0].personalisation = { name: "", initials: "PS", font: "Clarendon BT", fontId: "old-clarendon-id", placement: "Right", foil: "Debossing", letteringMethod: "debossing" };
  globalThis.pricingProducts = [fixture];
  const result = await priceCheckout(request, "owner");
  assert.equal(result.items[0].personalisation.fontId, "clarendon");
});

test("premium font validation follows product configuration instead of a hard-coded font name", async () => {
  const fixture = product("planner", {
    slug: "premium-configured-font",
    category: { isActive: true, slug: "premium-collection-2027-year-planners" },
    layouts: [], coverTypes: [], bindings: [], spiralColours: [], innerPages: [],
    customisation: { allowPersonalisation: true, personalisationPrice: 0, maxNameLength: 3, initialsOnly: true, letteringMethods: ["debossing"], placements: ["bottom-right"], fontIds: ["plain"] },
  });
  const request = body({ name: "", initials: "PS", paper: "" });
  request.items[0].productSlug = fixture.slug;
  request.items[0].selection = { optionsConfirmed: true, layout: "", coverType: "", cover: "", colour: "", solidColour: "", binding: "", spiralColour: "", pages: "", paper: "", finish: "", optionSelections: {} };
  request.items[0].personalisation = { name: "", initials: "PS", font: "Plain", fontId: "plain", placement: "Right", foil: "Debossing", letteringMethod: "debossing" };
  globalThis.pricingProducts = [fixture];
  const result = await priceCheckout(request, "owner");
  assert.equal(result.items[0].personalisation.font, "Plain");
});

test("paper surcharge works if an older product omitted the separate paper add-on", async () => {
  const fixture=product(); fixture.addOns=fixture.addOns.filter(a=>a.slug!=="off-white-pages");
  assert.equal((await quote({paper:"Premium Off-White"},fixture)).totalMinor,350000);
});

test("client pricing uses the same paper amounts and preserves unrelated product fees", () => {
  assert.equal(paperUpgradePrice("Premium Off-White"),500);
  assert.equal(paperUpgradePrice("Premium off white"),500);
  assert.equal(paperUpgradePrice("80 gsm Brilliant White"),0);
  assert.equal(paperUpgradePrice(""),0);
  assert.equal(textPersonalisationPrice({type:"notebook",personalisationPrice:500},"Simone"),0);
  assert.equal(textPersonalisationPrice({type:"gift-set",personalisationPrice:250},"Simone"),250);
  assert.equal(textPersonalisationPrice({type:"gift-set",personalisationPrice:250},""),0);
});

test("the original catalogue record is not rewritten during pricing", async () => {
  const fixture=product();
  await quote({},fixture);
  assert.equal(fixture.customisation.personalisationPrice,500);
  assert.equal(fixture.addOns.find(a=>a.slug==="off-white-pages").price,500);
});

test("years and punctuation pass actual checkout pricing in either text field", async () => {
  for (const text of ["2027", "!#", "Maya & AJ / 2027", "👩🏽‍🎨!#"]) {
    assert.equal((await quote({name:text})).items[0].personalisation.text,text);
    assert.equal((await quote({name:"",initials:text})).items[0].personalisation.text,text);
  }
});

test("checkout keeps the product text limit while counting complete Unicode characters", async () => {
  assert.equal((await quote({name:"❤️".repeat(24)})).items[0].personalisation.text,"❤️".repeat(24));
  await assert.rejects(quote({name:"x".repeat(25)}),/personalisation is not available/);
});
