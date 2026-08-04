// Core fit-comparison logic.
// Compares a garment's flat measurements (cm) against a body profile
// and returns a per-area verdict: 'tight' | 'good' | 'loose', plus an
// overall summary. This is the "brain" of the app — the 3D avatar is
// just the visualization layer on top of these numbers.

export const GARMENT_TYPES = {
  fitted_shirt: { label: 'Fitted shirt', ease: { chest: 4, waist: 3, hip: 4 } },
  regular_shirt: { label: 'Regular shirt', ease: { chest: 8, waist: 6, hip: 6 } },
  oversized: { label: 'Loose / oversized', ease: { chest: 14, waist: 12, hip: 12 } },
  trousers: { label: 'Trousers', ease: { chest: 0, waist: 3, hip: 6 } },
  dress: { label: 'Dress', ease: { chest: 6, waist: 4, hip: 7 } },
};

const SLIGHT_DIFFERENCE_CM = 2;
const LARGE_DIFFERENCE_CM = 6;

function verdictFor(garmentValue, bodyValue, area, garmentType) {
  if (!garmentValue || !bodyValue) return null;

  const ease = garmentValue - bodyValue;
  const ideal = GARMENT_TYPES[garmentType]?.ease[area] ?? GARMENT_TYPES.regular_shirt.ease[area];
  const difference = ease - ideal;

  if (difference <= -LARGE_DIFFERENCE_CM) return 'very-tight';
  if (difference < -SLIGHT_DIFFERENCE_CM) return 'slightly-tight';
  if (difference >= LARGE_DIFFERENCE_CM) return 'very-loose';
  if (difference > SLIGHT_DIFFERENCE_CM) return 'slightly-loose';
  return 'good';
}

export function calculateFit(profile, garment, garmentType = garment.type || 'regular_shirt') {
  const areas = ['chest', 'waist', 'hip'];
  const results = {};

  areas.forEach((area) => {
    const bodyValue = Number(profile[area]);
    const garmentValue = Number(garment[area]);
    results[area] = {
      bodyValue,
      garmentValue,
      verdict: verdictFor(garmentValue, bodyValue, area, garmentType),
      easeCm: garmentValue && bodyValue ? +(garmentValue - bodyValue).toFixed(1) : null,
      targetEaseCm: GARMENT_TYPES[garmentType]?.ease[area] ?? GARMENT_TYPES.regular_shirt.ease[area],
    };
  });

  const verdicts = Object.values(results)
    .map((r) => r.verdict)
    .filter(Boolean);

  let overall = 'unknown';
  if (verdicts.length) {
    if (verdicts.includes('very-tight')) overall = 'very-tight';
    else if (verdicts.includes('slightly-tight')) overall = 'slightly-tight';
    else if (verdicts.includes('very-loose')) overall = 'very-loose';
    else if (verdicts.includes('slightly-loose')) overall = 'slightly-loose';
    else overall = 'good';
  }

  return { areas: results, overall, garmentType };
}

// Returns per body-part scale multipliers to drive the 3D avatar mesh,
// relative to the base reference body (see BASE_BODY in lib/store.js).
export function measurementsToScale(profile, baseBody) {
  return {
    chest: profile.chest / baseBody.chest,
    waist: profile.waist / baseBody.waist,
    hip: profile.hip / baseBody.hip,
    shoulder: profile.shoulder / baseBody.shoulder,
    height: profile.height / baseBody.height,
    // Only meaningful for female profiles — falls back to 1 (no extra bulge)
    // when a profile has no bust value set yet.
    bust: profile.bust ? profile.bust / baseBody.bust : 1,
  };
}

// "Auto Fit" — resets chest/waist/hip/shoulder to sensible proportions for
// the profile's current height, using the base reference body's own ratios.
// Keeps height untouched; use this to recover from an exaggerated/knocked-
// out-of-proportion avatar after dragging sliders to their extremes.
export function autoFitMeasurements(height, baseBody) {
  const ratio = height / baseBody.height;
  return {
    chest: Math.round(baseBody.chest * ratio),
    waist: Math.round(baseBody.waist * ratio),
    hip: Math.round(baseBody.hip * ratio),
    shoulder: Math.round(baseBody.shoulder * ratio),
    bust: Math.round(baseBody.bust * ratio),
  };
}
