import test from "node:test";
import assert from "node:assert/strict";
import { initialMagnifierState, magnifierState, magnifierGeometry } from "../src/lib/mockup-magnifier.js";

test("turning off magnification prevents hover, touch and keyboard from silently re-enabling it", () => {
  const hovering = magnifierState(initialMagnifierState,"hover");
  const off = magnifierState(hovering,"toggle");
  assert.deepEqual(off,{enabled:false,hovering:false,manual:false});
  assert.equal(magnifierState(off,"hover"),off);
  assert.equal(magnifierState(off,"manual"),off);
  const on = magnifierState(off,"toggle");
  assert.equal(on.enabled,true); assert.equal(on.manual,true);
  assert.deepEqual(magnifierState(on,"toggle"),off);
});
test("desktop lens disappears on mouse leave while a touch selection remains visible", () => {
  const on = magnifierState(initialMagnifierState,"manual");
  assert.deepEqual(magnifierState(on,"mouse-leave"),initialMagnifierState);
  assert.equal(magnifierState(on,"leave").manual,true);
  assert.deepEqual(magnifierState(on,"disable"),{enabled:false,hovering:false,manual:false});
});
test("the selected point appears exactly in the centre of the lens, accounting for its border", () => {
  const geometry = magnifierGeometry({width:800,height:600,lensSize:192,x:400,y:300});
  assert.equal(geometry.artX + 400 * 2.5 + 2,96);
  assert.equal(geometry.artY + 300 * 2.5 + 2,96);
  assert.equal(geometry.left,400); assert.equal(geometry.top,300);
});
test("lens stays inside the preview at corners and out-of-range pointer locations", () => {
  const top = magnifierGeometry({width:320,height:500,lensSize:160,x:-10,y:-20});
  assert.equal(top.left,80); assert.equal(top.top,80); assert.equal(top.x,0); assert.equal(top.y,0);
  const bottom = magnifierGeometry({width:320,height:500,lensSize:160,x:1000,y:1000});
  assert.equal(bottom.left,240); assert.equal(bottom.top,420); assert.equal(bottom.x,1); assert.equal(bottom.y,1);
});
test("a resized preview keeps the same relative detail selected and avoids zero-size calculations", () => {
  const initial = magnifierGeometry({width:800,height:600,lensSize:192,x:600,y:300});
  const resized = magnifierGeometry({width:320,height:400,lensSize:160,x:initial.x*320,y:initial.y*400});
  assert.equal(resized.x,0.75); assert.equal(resized.y,0.5);
  assert.equal(resized.artX + 240*2.5 + 2,80);
  assert.equal(magnifierGeometry({width:0,height:0,lensSize:160,x:0,y:0}),null);
});
