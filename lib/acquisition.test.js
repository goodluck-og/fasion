import test from 'node:test';
import assert from 'node:assert/strict';
import {
  sanitizeLead, scoreLead, buildResearchMessages, buildMessageMessages, splitEmail,
  LEAD_CATEGORIES, LEAD_STATUSES, CHANNELS,
} from './acquisition.js';

test('sanitizeLead requires a business name', () => {
  assert.throws(() => sanitizeLead({ businessName: '  ' }), /Business name/);
  assert.throws(() => sanitizeLead(null), /Invalid lead/);
});

test('sanitizeLead keeps known fields, defaults category, clamps length', () => {
  const lead = sanitizeLead({ businessName: 'Lagos Menswear Co', category: 'nonsense', instagram: '@lagosmens', notes: 'x'.repeat(5000) });
  assert.equal(lead.businessName, 'Lagos Menswear Co');
  assert.equal(lead.category, 'other');
  assert.equal(lead.instagram, '@lagosmens');
  assert.equal(lead.notes.length, 4000);
});

test('scoreLead is 0 for a bare name and rises with reachability', () => {
  assert.equal(scoreLead({ businessName: 'X', category: 'other' }), 0);
  const reachable = scoreLead({ email: 'a@b.com', whatsapp: '+234', instagram: '@x', website: 'x.com', location: 'Lagos', category: 'designer', research: 'y'.repeat(50) });
  assert.equal(reachable, 100);
  assert.ok(scoreLead({ email: 'a@b.com' }) > scoreLead({ instagram: '@x' }));
});

test('research prompt carries the business name and the no-invention guardrail', () => {
  const messages = buildResearchMessages({ businessName: 'Ankara Kings', category: 'brand' });
  const all = JSON.stringify(messages);
  assert.match(all, /Ankara Kings/);
  assert.match(all, /Never invent contact details/);
});

test('message prompts are channel-specific and reject unknown channels', () => {
  assert.throws(() => buildMessageMessages({ businessName: 'A' }, 'tiktok'), /Unknown channel/);
  assert.match(JSON.stringify(buildMessageMessages({ businessName: 'A' }, 'email')), /Subject/);
  assert.match(JSON.stringify(buildMessageMessages({ businessName: 'A' }, 'call')), /objections/i);
});

test('splitEmail separates the subject line', () => {
  assert.deepEqual(splitEmail('Subject: Hello there\n\nHi friend'), { subject: 'Hello there', body: 'Hi friend' });
  assert.deepEqual(splitEmail('No subject here').subject, '');
});

test('the lead vocabularies are complete', () => {
  assert.ok(LEAD_CATEGORIES.includes('designer') && LEAD_CATEGORIES.includes('tailor'));
  assert.ok(LEAD_STATUSES.includes('contacted') && LEAD_STATUSES.includes('registered'));
  assert.deepEqual(CHANNELS, ['email', 'whatsapp', 'instagram', 'call']);
});
