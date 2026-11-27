import assert from 'node:assert/strict';
import test from 'node:test';
import { drawEnvelope, envelopePresentation } from '../../assets/envelope-art-preview.js';

const art = { width: 1000, height: 640, back: {}, inner: { width: 1000, height: 640 }, pocket: {} };
const image = { width: 600, height: 900 };
const gift = { certificateImage: image, file: {} };

test('the portrait certificate keeps its aspect ratio through the pocket handoff', () => {
  const target = { x: 28, y: -50, w: 320, h: 480 };
  const before = envelopePresentation(390, 480, art, gift, .65, target).image;
  const after = envelopePresentation(390, 480, art, gift, .650001, target).image;
  for (const key of ['x', 'y', 'w', 'h']) assert.ok(Math.abs(before[key] - after[key]) < .01);
  for (let frame = 0; frame <= 100; frame++) {
    const { image: rect } = envelopePresentation(390, 480, art, gift, frame / 100, target);
    assert.ok(Math.abs(rect.w / rect.h - image.width / image.height) < 1e-9);
  }
  assert.deepEqual(envelopePresentation(390, 480, art, gift, 1, target).image, target);
});

test('only the submitted image is drawn inside and then outside the envelope', () => {
  const draws = [], fills = [];
  const context = {
    canvas: {}, clearRect() {}, save() {}, translate() {}, scale() {}, restore() {},
    drawImage: source => draws.push(source), fillRect: () => fills.push(context.fillStyle),
  };
  drawEnvelope(context, 390, 480, art, gift, .55, { transparent: true });
  assert.deepEqual(fills, []);
  assert.equal(draws.filter(source => source === image).length, 1);
  assert.ok(draws.indexOf(image) < draws.indexOf(art.pocket));

  draws.length = 0;
  drawEnvelope(context, 390, 480, art, gift, 1, { transparent: true });
  assert.deepEqual(draws, [image]);
  assert.deepEqual(fills, []);
});
