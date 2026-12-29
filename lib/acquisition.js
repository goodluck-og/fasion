import { HttpError } from './security.js';

export const LEAD_CATEGORIES = ['designer', 'brand', 'tailor', 'boutique', 'retailer', 'other'];
export const LEAD_STATUSES = ['new', 'researching', 'qualified', 'contacted', 'interested', 'follow_up', 'registered', 'rejected'];
export const CHANNELS = ['email', 'whatsapp', 'instagram', 'call'];
export const APPROVAL_STATUSES = ['draft', 'approved', 'sent'];
export const RESPONSE_STATUSES = ['none', 'replied', 'no_response'];

const CATEGORY_LABEL = {
  designer: 'independent fashion designer',
  brand: 'clothing brand',
  tailor: 'tailor',
  boutique: 'boutique',
  retailer: 'fashion retailer',
  other: 'fashion business',
};

const str = (value, max) => (typeof value === 'string' ? value.trim().slice(0, max) : '');

export function sanitizeLead(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new HttpError(400, 'Invalid lead.');
  const businessName = str(input.businessName, 120);
  if (!businessName) throw new HttpError(400, 'Business name is required.');
  const out = {
    businessName,
    category: LEAD_CATEGORIES.includes(input.category) ? input.category : 'other',
    location: str(input.location, 120),
    website: str(input.website, 300),
    email: str(input.email, 254),
    phone: str(input.phone, 40),
    instagram: str(input.instagram, 120),
    whatsapp: str(input.whatsapp, 40),
    notes: str(input.notes, 4000),
    source: str(input.source, 120),
  };
  if (input.status && LEAD_STATUSES.includes(input.status)) out.status = input.status;
  if (typeof input.followUpDate === 'string' && input.followUpDate) out.followUpDate = input.followUpDate.slice(0, 10);
  return out;
}

// Deterministic 0–100 qualification score: reachable, categorised, researched.
// Never let an LLM decide this — it must be reproducible.
export function scoreLead(lead) {
  let score = 0;
  if (lead.email) score += 25;
  if (lead.whatsapp || lead.phone) score += 20;
  if (lead.instagram) score += 15;
  if (lead.website) score += 10;
  if (lead.location) score += 10;
  if (lead.category && lead.category !== 'other') score += 10;
  if (typeof lead.research === 'string' && lead.research.length > 40) score += 10;
  return Math.min(100, score);
}

function leadFacts(lead) {
  const lines = [`Business name: ${lead.businessName}`, `Type: ${CATEGORY_LABEL[lead.category] || 'fashion business'}`];
  if (lead.location) lines.push(`Location: ${lead.location}`);
  if (lead.website) lines.push(`Website: ${lead.website}`);
  if (lead.instagram) lines.push(`Instagram: ${lead.instagram}`);
  if (lead.email) lines.push(`Email: ${lead.email}`);
  if (lead.whatsapp) lines.push(`WhatsApp: ${lead.whatsapp}`);
  if (lead.phone) lines.push(`Phone: ${lead.phone}`);
  if (lead.notes) lines.push(`Notes from the FitCheck team: ${lead.notes}`);
  return lines.join('\n');
}

const GUARDRAIL =
  'Only use the facts given. Never invent contact details, follower counts, prices, awards or specifics. If something is not provided, treat it as unknown and say so. Do not make promises on the business\u2019s behalf or fabricate results.';

const PITCH =
  'FitCheck is a Nigerian fashion marketplace where shoppers enter their body measurements and see how each garment will fit them before buying. It reduces returns and "wrong size" complaints and helps fashion brands sell online with confidence \u2014 a strong fit for brands with a weak or no website.';

export function buildResearchMessages(lead) {
  return [
    {
      role: 'system',
      content: `You are a careful B2B research assistant for FitCheck, helping recruit fashion businesses in Nigeria. ${GUARDRAIL}`,
    },
    {
      role: 'user',
      content: `Potential partner business:\n\n${leadFacts(lead)}\n\nContext about FitCheck: ${PITCH}\n\nWrite a short brief, under 180 words, with these headings:\n1. Summary \u2014 what this business appears to be, from the facts only.\n2. Likely clothing categories.\n3. Why FitCheck could help them specifically.\n4. Open questions \u2014 what we still need to find out (best contact channel, product range, online presence).\nMark anything not given as "unknown".`,
    },
  ];
}

export function buildMessageMessages(lead, channel, research) {
  if (!CHANNELS.includes(channel)) throw new HttpError(400, 'Unknown channel.');
  const base = `Business:\n${leadFacts(lead)}\n\n${research ? `Research notes:\n${research}\n\n` : ''}About FitCheck: ${PITCH}`;
  const common =
    'Be specific to THIS business \u2014 warm, human and professional, never a generic mass blast. Sign off as "the FitCheck team" and leave a [your name] placeholder rather than inventing a sender. ' +
    GUARDRAIL;
  const byChannel = {
    email:
      'Write a cold outreach EMAIL. Line 1 must be the subject, prefixed exactly with "Subject: ". Then 90\u2013140 words: a personal hook about them, the fit problem FitCheck solves for a brand like theirs, and one concrete next step (a 10-minute call, or a free early listing).',
    whatsapp:
      'Write a short WhatsApp message under 70 words: friendly, direct, no subject line, ending with one easy question.',
    instagram:
      'Write a brief Instagram DM under 60 words: casual but professional, referencing that they sell fashion, ending with a soft ask to chat.',
    call:
      'Write a COLD-CALL SCRIPT with labelled sections: Opening (about 15 seconds), Reason for the call, Value in one sentence, Two likely objections each with a short response, and a Close that books a follow-up. Keep it natural to say out loud.',
  };
  return [
    { role: 'system', content: `You write high-converting, respectful fashion-industry outreach for FitCheck. ${common}` },
    { role: 'user', content: `${base}\n\n${byChannel[channel]}` },
  ];
}

// Email drafts start with "Subject: ...". Split that off so it can be stored separately.
export function splitEmail(text) {
  const match = /^subject:\s*(.+)\n+([\s\S]*)$/i.exec(text.trim());
  if (match) return { subject: match[1].trim().slice(0, 200), body: match[2].trim() };
  return { subject: '', body: text.trim() };
}
