import test from "node:test";
import assert from "node:assert/strict";
import { mockupSnapshot, orderMockup } from "../src/lib/order-mockup.js";
import Order from "../src/models/Order.js";

const item = extra => ({ cover: {name:"Botanical",thumbnail:"https://example.com/original.png"}, binding:"hardbound",
  personalisation:{text:"Maya 2027 !#",font:"Plain",fontId:"plain",placement:"Bottom",foil:"Gold"}, ...extra });
test("old collection orders reproduce saved text, cover, placement and lettering without modifying them", () => {
  const old = item(); const before = structuredClone(old);
  const preview = orderMockup(old);
  assert.equal(preview.historical,true); assert.equal(preview.available,true);
  assert.equal(preview.image,old.cover.thumbnail); assert.equal(preview.name,"Maya 2027 !#");
  assert.equal(preview.place,"bottom"); assert.equal(preview.foil,"gold");
  assert.deepEqual(old,before);
});
test("new solid previews use saved hex values instead of future catalogue values", () => {
  const mockup = mockupSnapshot({colourHex:"#123456"});
  const preview = orderMockup(item({cover:{name:"Solid colour"},colour:{name:"Navy"},mockup}));
  assert.equal(preview.colour,"#123456"); assert.equal(preview.historical,false);
  assert.equal(preview.available,true); assert.equal(preview.image,"");
});
test("older solid colours can be resolved by name; unknown colours never use a made-up default", () => {
  assert.equal(orderMockup(item({cover:{name:"Solid colour"},colour:{name:"Navy"}})).colour,"#0B2247");
  assert.equal(orderMockup(item({cover:{name:"Solid colour"},colour:{name:"Missing colour"}})).available,false);
});
test("centre characters use blank artwork instead of the sample D", () => {
  const preview = orderMockup(item({cover:{name:"The Triumph Card",thumbnail:"https://example.com/sample-D.png"},personalisation:{text:"A",placement:"Centre"}}));
  assert.equal(preview.image,"/images/covers/triumph-card-blank.png");
  assert.equal(preview.monogram,"A"); assert.equal(preview.name,"");
  const saved = mockupSnapshot({designImage:"https://example.com/blank-custom.png",centre:true});
  assert.equal(orderMockup(item({mockup:saved})).image,saved.designImage);
  assert.equal(orderMockup(item({cover:{name:"Another monogram",thumbnail:"https://example.com/sample.png"},personalisation:{text:"B",placement:"Centre"}})).available,false);
});
test("missing or unsafe artwork and customer uploads do not masquerade as a collection preview", () => {
  assert.equal(orderMockup(item({cover:{name:"Missing"}})).available,false);
  assert.equal(orderMockup(item({ownDesignUrl:"https://example.com/private.pdf"})).available,false);
  assert.equal(mockupSnapshot({designImage:"javascript:alert(1)",colourHex:"red"}).designImage,"");
  assert.equal(mockupSnapshot({colourHex:"red"}).colourHex,"");
});
test("accessory choices preserve their colours and never show a spiral ribbon", () => {
  const mockup = mockupSnapshot({designImage:"/images/covers/test.png",accessorySlugs:["book-band","book-ribbon"],note:"Book band colour: Velvet Plum · Book ribbon colour: Navy"});
  const preview = orderMockup(item({mockup,binding:"spiral",spiralColour:"white"}));
  assert.deepEqual(preview.addons,["band"]); assert.equal(preview.bandColour,"#48152F");
  assert.equal(preview.ribbonColour,"#182B49"); assert.equal(preview.spiralColour,"white");
});
test("Mongoose preserves preview metadata and leaves old items without a snapshot", () => {
  const fields = { name:"Notebook",quantity:1,unitPrice:3000,lineTotal:3000 };
  const document = new Order({items:[{...fields,mockup:mockupSnapshot({colourHex:"#123456"})},fields]});
  assert.equal(document.items[0].mockup.version,1);
  assert.equal(document.items[0].mockup.colourHex,"#123456");
  assert.equal(document.items[1].mockup,undefined);
});
