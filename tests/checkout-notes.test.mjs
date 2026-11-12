import test from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { pathToFileURL } from "node:url";
import path from "node:path";
import { buildCheckoutPayload } from "../src/lib/checkout-inputs.js";
import { checkoutFormWithBagNote, clearSubmittedNotes } from "../src/lib/order-notes.js";

// Run the real create-order route using memory-only storage and no email sends.
const root = process.cwd();
const mocks = {
  "@/lib/mongodb": "export default async function() {}",
  "@/models/Order": `export default {
    async init(){}, collection:{async indexes(){return [
      {unique:true,key:{idempotencyHash:1}}, {unique:true,key:{paymentMode:1,paymentId:1}},
      {unique:true,key:{activeCheckoutKey:1}}, {unique:true,key:{paymentMode:1,'paymentTransactions.paymentId':1}}
    ]}}, findOne(){return {select(){return this},async lean(){return null}}},
    async create(data){globalThis.notesSavedOrder=data; return data}
  }`,
  "@/lib/checkout-security": `export function requireBrowserOrigin(){}; export const requireOwner=()=> 'test-owner';
    export const readCheckoutJson=req=>req.json(); export async function limitCheckout(){}; export const requestNetwork=()=> 'test-network';`,
  "@/lib/checkout-pricing": `export async function priceCheckout(body){return {
    subtotalMinor:300000, feeMinor:0,totalMinor:300000, orderAddOns:[],
    items:body.items.map(item=>({name:'Notebook', quantity:item.quantity, lineMinor:300000, note:item.note,
      personalisation:{text:[item.personalisation.name,item.personalisation.initials].filter(Boolean).join(' ')}}))
  }}`,
  "@/lib/order-reference": "export const nextOrderReference=async()=> 'CP-NOTES-TEST'",
  "@/lib/delivery-estimate": "export const currentDeliveryEstimate=async()=> null",
  "@/lib/email/after-response": "export function scheduleOrderEmails(){}",
};
const hooks=registerHooks({ resolve(specifier, context, next){
  if(mocks[specifier]) return {url:`data:text/javascript,${encodeURIComponent(mocks[specifier])}`,shortCircuit:true};
  if(specifier==='next/server') return next(pathToFileURL(path.join(root,'node_modules/next/server.js')).href,context);
  if(specifier.startsWith('@/')) return next(pathToFileURL(path.join(root,'src',`${specifier.slice(2)}.js`)).href,context);
  return next(specifier,context);
}});
const {POST}=await import('../src/app/api/orders/create/route.js');
const {receiptFor}=await import('../src/lib/order-access.js');
hooks.deregister();

const customer={firstName:'Test',lastName:'Buyer',phone:'+94771234567',email:'test@example.invalid',area:'pickup'};
const line={key:'notebook',qty:1,price:3000,config:{optionsConfirmed:true,name:'2027 !#',initials:'AJ',font:'Plain',fontId:'plain',place:'Top',foil:'Teal',note:'Print !# exactly\nNo spelling changes',addons:[]}};
async function create(form, item=line){
  const {payload,errors}=buildCheckoutPayload({items:[item],form});
  assert.deepEqual(errors,{});
  payload.paymentMethod='whatsapp'; payload.acceptedTotalMinor=300000;
  const response=await POST(new Request('http://localhost:3001/api/orders/create',{
    method:'POST',headers:{'content-type':'application/json','idempotency-key':'00000000-0000-4000-8000-000000000000'},body:JSON.stringify(payload),
  }));
  const data=await response.json();
  assert.equal(response.status,200,JSON.stringify(data));
  return {saved:globalThis.notesSavedOrder,message:new URL(data.whatsappUrl).searchParams.get('text')};
}

test('bag notes, delivery instructions, gift and item messages all reach the saved order and WhatsApp',async()=>{
  const form=checkoutFormWithBagNote({...customer,showNotes:true,notes:'Call before collection\nUse entrance #2',gift:true,giftMessage:'Happy 2027! #1\nLove, Mum & Dad'},'Please add a blue band!\nKeep the price off the parcel.');
  const {saved,message}=await create(form);
  for(const value of ['Please add a blue band!\nKeep the price off the parcel.','Call before collection\nUse entrance #2','Happy 2027! #1\nLove, Mum & Dad','Print !# exactly\nNo spelling changes','2027 !# AJ']) assert.ok(message.includes(value),value);
  assert.match(saved.customer.note,/Order note:/);
  assert.match(saved.customer.note,/Delivery note:/);
  assert.equal(saved.giftMessage,form.giftMessage);
  assert.equal(saved.items[0].note,line.config.note);
});

test('a bag note reaches WhatsApp without opening the separate checkout delivery-note field',async()=>{
  const {saved,message}=await create(checkoutFormWithBagNote(customer,'Wrap separately! #2027'));
  assert.equal(saved.customer.note,'Order note:\nWrap separately! #2027');
  assert.ok(message.includes('Wrap separately! #2027'));
});

test('admin mockup metadata and private uploaded assets stay out of the customer receipt',async()=>{
  const {saved}=await create(customer);
  saved.items[0].mockup={version:1,designImage:'/images/covers/private-preview.png'};
  saved.items[0].ownDesignUrl='https://example.invalid/private.pdf';
  const receipt=receiptFor(saved);
  assert.equal(receipt.items[0].mockup,undefined);
  assert.equal(receipt.items[0].ownDesignUrl,undefined);
  assert.equal(saved.items[0].mockup.version,1);
});

test('both note fields can use their full 500-character allowances without blocking checkout',async()=>{
  const {saved,message}=await create({...customer,bagNotes:'A'.repeat(500),showNotes:true,notes:'B'.repeat(500)});
  assert.ok(saved.customer.note.includes('A'.repeat(500)));
  assert.ok(message.includes('B'.repeat(500)));
});

test('disabled gift and delivery-note fields do not leak drafts into the order',async()=>{
  const {saved,message}=await create({...customer,gift:false,giftMessage:'Old gift draft',showNotes:false,notes:'Old hidden delivery draft'});
  assert.equal(saved.giftMessage,''); assert.equal(saved.customer.note,'');
  assert.ok(!message.includes('Old gift draft')); assert.ok(!message.includes('Old hidden delivery draft'));
});

test('repeated bag-to-checkout handoffs replace the bag note without changing gift or delivery details',()=>{
  const form={...customer,notes:'Call first',gift:true,giftMessage:'Happy birthday!'};
  const once=checkoutFormWithBagNote(form,'Blue band');
  assert.deepEqual(checkoutFormWithBagNote(once,'Blue band'),once);
  const changed=checkoutFormWithBagNote(once,'Red band');
  assert.equal(changed.notes,'Call first'); assert.equal(changed.giftMessage,'Happy birthday!'); assert.equal(changed.bagNotes,'Red band');
  assert.equal(checkoutFormWithBagNote(changed,'').bagNotes,'');
});

test('completed-order cleanup clears only matching notes and keeps newer customer drafts',()=>{
  const submitted={bagNotes:'Blue band',notes:'Call first',gift:true,giftMessage:'Happy birthday!'};
  assert.deepEqual(clearSubmittedNotes({...customer,...submitted},submitted),{...customer,bagNotes:'',notes:'',gift:false,giftMessage:''});
  const newer={...submitted,bagNotes:'New note',notes:'A different instruction',giftMessage:'New gift'};
  assert.deepEqual(clearSubmittedNotes(newer,submitted),newer);
});
