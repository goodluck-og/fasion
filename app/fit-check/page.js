'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { useFitStore } from '../../lib/store';
import { calculateFit, GARMENT_TYPES } from '../../lib/fitLogic';
import { outfitFor, zoneColors } from '../../lib/showroom';
import FitResult from '../../components/FitResult';
import Shell from '../../components/showroom/Shell';

const GARMENT_FIELDS = ['chest', 'waist', 'hip'];

export default function FitCheckPage() {
  const { profiles, activeProfileId, garment, setGarment, userEmail, isHydrated, hydrateProfiles } = useFitStore();
  const profile = profiles.find((p) => p.id === activeProfileId);

  useEffect(() => {
    hydrateProfiles();
  }, [hydrateProfiles]);

  if (!isHydrated || !profile) return <main className="min-h-screen" />;

  const type = garment.type || 'regular_shirt';
  const fit = calculateFit(profile, garment, type);
  const outfit = outfitFor(type);
  const stage = {
    profile,
    pieces: outfit.pieces,
    colorTarget: outfit.target,
    zones: fit.overall === 'unknown' ? null : zoneColors(fit),
    accent: '#4F86C6',
  };

  return (
    <Shell side="left" stage={stage} hint="drag to turn · scroll to zoom">
      <h1 className="font-display text-3xl">Check the fit</h1>
      <p className="font-body text-sm text-canvas/60 mt-2 mb-5">Type the garment&apos;s measurements from its size chart. Wearing: {profile.name}.</p>
      {!userEmail && (
        <p className="font-body text-sm text-canvas/60 mb-5">
          No account needed. <Link href="/signup" className="text-gold underline focus-ring">Set your measurements</Link> for a personal result.
        </p>
      )}
      <div className="space-y-4">
        <label className="block font-body text-sm text-canvas/70">Garment type
          <select value={type} onChange={(e) => setGarment({ type: e.target.value })} className="field mt-1">
            {Object.entries(GARMENT_TYPES).map(([key, item]) => <option key={key} value={key}>{item.label}</option>)}
          </select>
        </label>
        <label className="block font-body text-sm text-canvas/70">Garment name (optional)
          <input type="text" value={garment.name} onChange={(e) => setGarment({ name: e.target.value })} placeholder="e.g. Jumia — Ankara fitted shirt" className="field mt-1" />
        </label>
        <div className="grid grid-cols-3 gap-3">
          {GARMENT_FIELDS.map((key) => (
            <label key={key} className="block font-body text-sm text-canvas/70">{key[0].toUpperCase() + key.slice(1)} (cm)
              <input type="number" inputMode="decimal" min="0" max="250" value={garment[key]} onChange={(e) => setGarment({ [key]: e.target.value })} placeholder={`${profile[key] + 6}`} className="field mt-1 font-mono" />
            </label>
          ))}
        </div>
        <FitResult fit={fit} />
      </div>
    </Shell>
  );
}
