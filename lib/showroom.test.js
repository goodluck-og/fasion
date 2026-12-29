import test from 'node:test';
import assert from 'node:assert/strict';
import { morphWeights, zoneColors, outfitFor, ZONE_COLORS } from './showroom.js';

const base = { chest: 90, waist: 80, hip: 95, shoulder: 42, bust: 90 };

test('base measurements leave the body unchanged', () => {
  assert.deepEqual(morphWeights({ ...base, gender: 'female' }, base, 0.25), { chest: 0, waist: 0, hip: 0, shoulder: 0, bust: 0 });
});

test('+25% is influence 1, extremes are clamped, men get no bust', () => {
  const w = morphWeights({ ...base, gender: 'male', chest: 112.5, waist: 400, hip: 1, bust: 150 }, base, 0.25);
  assert.equal(w.chest, 1);
  assert.equal(w.waist, 1.6);
  assert.equal(w.hip, -1.6);
  assert.equal(w.bust, 0);
});

test('an old profile without bust or gender still works', () => {
  const { bust, ...old } = base;
  assert.equal(morphWeights(old, base, 0.25).bust, 0);
});

test('zones are neutral until there is a verdict', () => {
  assert.deepEqual(zoneColors({ areas: { chest: { verdict: null }, waist: { verdict: null }, hip: { verdict: null } } }),
    { chest: ZONE_COLORS.neutral, waist: ZONE_COLORS.neutral, hip: ZONE_COLORS.neutral });
  assert.deepEqual(zoneColors({ areas: { chest: { verdict: 'very-tight' }, waist: { verdict: 'good' }, hip: { verdict: 'slightly-loose' } } }),
    { chest: ZONE_COLORS.tight, waist: ZONE_COLORS.good, hip: ZONE_COLORS.loose });
});

test('every garment type has a mesh to wear and to colour', () => {
  for (const type of ['fitted_shirt', 'regular_shirt', 'oversized', 'trousers', 'dress', 'unknown']) {
    const outfit = outfitFor(type);
    assert.ok(outfit.pieces.includes(outfit.target), type);
  }
});
