export const ZONE_COLORS = { tight: '#D9871F', good: '#4A9A62', loose: '#4F86C6', neutral: '#8B8478' };

export const LOOKS = [
  { id: 'jacket', label: 'Jacket', word: 'RUST', accent: '#FF6A2A', color: '#A6432D', pieces: ['jacket', 'trousers', 'shoes'] },
  { id: 'dress', label: 'Dress', word: 'ADIRE', accent: '#6C7BFF', color: '#2B3A67', pieces: ['dress', 'shoes'] },
  { id: 'shirt', label: 'Shirt', word: 'SAGE', accent: '#5CC98A', color: '#3F7A55', pieces: ['shirt', 'trousers', 'shoes'] },
  { id: 'trousers', label: 'Trousers', word: 'GOLD', accent: '#E5B93C', color: '#B8923A', pieces: ['shirt', 'trousers', 'shoes'] },
];

const LIMIT = 1.6;

export function morphWeights(profile, base, step) {
  const weight = (key) => {
    if (!profile[key] || !base[key]) return 0;
    const value = (profile[key] / base[key] - 1) / step;
    return Math.round(Math.max(-LIMIT, Math.min(LIMIT, value)) * 1000) / 1000;
  };
  return {
    chest: weight('chest'),
    waist: weight('waist'),
    hip: weight('hip'),
    shoulder: weight('shoulder'),
    bust: profile.gender === 'female' ? weight('bust') : 0,
  };
}

export function zoneColors(fit) {
  const color = (verdict) => {
    if (!verdict) return ZONE_COLORS.neutral;
    if (verdict.includes('tight')) return ZONE_COLORS.tight;
    if (verdict.includes('loose')) return ZONE_COLORS.loose;
    return ZONE_COLORS.good;
  };
  return Object.fromEntries(['chest', 'waist', 'hip'].map((area) => [area, color(fit.areas[area].verdict)]));
}

export function outfitFor(garmentType) {
  if (garmentType === 'dress') return { pieces: ['dress', 'shoes'], target: 'dress' };
  if (garmentType === 'trousers') return { pieces: ['shirt', 'trousers', 'shoes'], target: 'trousers' };
  const top = garmentType === 'oversized' ? 'jacket' : 'shirt';
  return { pieces: [top, 'trousers', 'shoes'], target: top };
}
