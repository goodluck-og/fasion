import assert from 'node:assert/strict';
import test from 'node:test';
import { calculateFit } from './fitLogic.js';

const profile = { chest: 90, waist: 80, hip: 95 };

test('flags a fitted shirt with too little chest room as very tight', () => {
  const fit = calculateFit(profile, { chest: 87, waist: 83, hip: 99 }, 'fitted_shirt');
  assert.equal(fit.areas.chest.verdict, 'very-tight');
  assert.equal(fit.overall, 'very-tight');
});

test('uses a different target ease for oversized garments', () => {
  const fit = calculateFit(profile, { chest: 102, waist: 92, hip: 107 }, 'oversized');
  assert.equal(fit.overall, 'good');
  assert.equal(fit.areas.chest.targetEaseCm, 14);
});

test('reports an overly roomy regular shirt as very loose', () => {
  const fit = calculateFit(profile, { chest: 108, waist: 86, hip: 101 }, 'regular_shirt');
  assert.equal(fit.areas.chest.verdict, 'very-loose');
  assert.equal(fit.overall, 'very-loose');
});