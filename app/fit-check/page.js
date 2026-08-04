'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { useFitStore } from '../../lib/store';
import { calculateFit, GARMENT_TYPES } from '../../lib/fitLogic';
import Avatar3D from '../../components/Avatar3D';
import FitResult, { verdictToColorHex } from '../../components/FitResult';
import TapeDivider from '../../components/TapeDivider';

const GARMENT_FIELDS = ['chest', 'waist', 'hip'];

export default function FitCheckPage() {
  const { profiles, activeProfileId, garment, setGarment, userEmail, isHydrated, hydrateProfiles } = useFitStore();
  const profile = profiles.find((p) => p.id === activeProfileId);

  useEffect(() => {
    hydrateProfiles();
  }, [hydrateProfiles]);

  if (!isHydrated) return <main className="min-h-screen bg-canvas" />;

  if (!userEmail) {
    return (
      <main className="min-h-screen bg-canvas px-6 py-10 md:px-16">
        <p className="font-mono text-xs tracking-widest uppercase text-indigo/70 mb-3">FitCheck</p>
        <h1 className="font-display text-3xl text-ink">Start with your body profile</h1>
        <p className="font-body text-ink/65 mt-3 max-w-md">Your saved measurements make the garment result personal to you.</p>
        <Link href="/signup" className="inline-block font-body bg-indigo text-canvas px-6 py-3 mt-7 rounded-seam hover:bg-indigo/90 focus-ring">Build your avatar →</Link>
      </main>
    );
  }

  const fit = calculateFit(profile, garment, garment.type);

  if (!profile) {
    return <main className="min-h-screen bg-canvas px-6 py-10"><p className="font-body text-ink/70">Create or select a body profile before checking a garment.</p></main>;
  }

  return (
    <main className="min-h-screen bg-canvas px-6 py-10 md:px-16">
      <h1 className="font-display text-3xl text-ink mb-1">Check the fit</h1>
      <p className="font-body text-ink/60 mb-6">
        Paste the garment's measurements from the product page (or its size chart).
      </p>
      <TapeDivider className="mb-8" />

      <div className="grid md:grid-cols-2 gap-10">
        <div className="bg-card rounded-seam p-6 space-y-4">
          <div>
            <label className="font-body text-sm text-ink/80 block mb-1">Garment type</label>
            <select value={garment.type || 'regular_shirt'} onChange={(event) => setGarment({ type: event.target.value })} className="w-full font-body border border-ink/20 rounded-seam px-3 py-2 bg-canvas focus-ring">
              {Object.entries(GARMENT_TYPES).map(([key, type]) => <option key={key} value={key}>{type.label}</option>)}
            </select>
          </div>

          <div>
            <label className="font-body text-sm text-ink/80 block mb-1">
              Garment name (optional)
            </label>
            <input
              type="text"
              value={garment.name}
              onChange={(e) => setGarment({ name: e.target.value })}
              placeholder="e.g. Jumia — Ankara fitted shirt"
              className="w-full font-body border border-ink/20 rounded-seam px-3 py-2 bg-canvas focus-ring"
            />
          </div>

          {GARMENT_FIELDS.map((field) => (
            <div key={field}>
              <label className="font-body text-sm text-ink/80 block mb-1 capitalize">
                Garment {field} (cm)
              </label>
              <input
                type="number"
                value={garment[field]}
                onChange={(e) => setGarment({ [field]: e.target.value })}
                placeholder={`e.g. ${profile[field] + 6}`}
                className="w-full font-mono border border-ink/20 rounded-seam px-3 py-2 bg-canvas focus-ring"
              />
            </div>
          ))}

          <div className="pt-2">
            <FitResult fit={fit} />
          </div>
        </div>

        <div>
          <Avatar3D profile={profile} useRealModel fitColor={fit.overall !== 'unknown' ? verdictToColorHex(fit.overall) : null} />
          <p className="font-mono text-xs text-ink/50 mt-2 text-center">
            the avatar tints to match the verdict above
          </p>
        </div>
      </div>
    </main>
  );
}
