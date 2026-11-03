import test from 'node:test';
import assert from 'node:assert/strict';
import { centreCharacter, limitPersonalisationText, personalisationLength, personalisationLimit } from '../src/lib/personalisation-text.js';

test('names, years and punctuation are preserved rather than filtered to letters',()=>{
  for(const text of ['2027','!#','Maya 2027!','A & B / #1','සිංහල','தமிழ்','❤️','👩🏽‍🎨']) assert.equal(limitPersonalisationText(text,24),text.normalize('NFC'));
  assert.equal(limitPersonalisationText('2027',20),'2027');
});
test('length limits do not split accented letters or emoji characters',()=>{
  assert.equal(personalisationLength('👩🏽‍🎨!#'),3);
  assert.equal(limitPersonalisationText('👩🏽‍🎨!#',1),'👩🏽‍🎨');
  assert.equal(limitPersonalisationText('e\u0301!',1),'é');
});
test('centre covers accept one letter, number or symbol while keeping their single-character design',()=>{
  assert.equal(centreCharacter('a'),'A');
  for(const text of ['7','!','#','❤️','ß']) assert.equal(centreCharacter(text),text);
  assert.equal(centreCharacter('2027'),'2');
});
test('control characters are removed but printable symbols remain',()=>{
  assert.equal(limitPersonalisationText('20\u000027!#',20),'2027!#');
});
test('the same catalogue length limit is available for server products and browser snapshots',()=>{
  assert.equal(personalisationLimit({customisation:{maxNameLength:24}}),24);
  assert.equal(personalisationLimit({maxNameLength:24}),24);
  assert.equal(personalisationLimit({}),20);
});
