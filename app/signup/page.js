'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { useFitStore, BASE_BODY } from '../../lib/store';
import { autoFitMeasurements } from '../../lib/fitLogic';
import { playSuccess } from '../../lib/sound';
import MeasurementForm from '../../components/MeasurementForm';
import Avatar3D, { MODEL_LABELS } from '../../components/Avatar3D';
import TapeDivider from '../../components/TapeDivider';
import Link from 'next/link';

export default function SignupPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mode, setMode] = useState('signup');
  const [accountError, setAccountError] = useState('');
  const { profiles, activeProfileId, userEmail, isHydrated, isSaving, error, updateProfile, addProfile, removeProfile, hydrateProfiles, signUp, login } = useFitStore();
  const profile = profiles.find((p) => p.id === activeProfileId);
  const wasSaving = useRef(false);

  // A little chime once an autosave finishes successfully — turns the
  // "saving..." → "saved" text change into something you can feel too.
  useEffect(() => {
    if (wasSaving.current && !isSaving && !error) playSuccess();
    wasSaving.current = isSaving;
  }, [isSaving, error]);

  useEffect(() => {
    hydrateProfiles();
  }, [hydrateProfiles]);

  async function saveAccount(event) {
    event.preventDefault();
    setAccountError('');
    try {
      if (mode === 'signup') await signUp(email, password, profile);
      else await login(email, password);
      router.push('/fit-check');
    } catch (saveError) {
      setAccountError(saveError.message);
    }
  }

  if (!isHydrated || !profile) return <main className="min-h-screen bg-canvas" />;

  return (
    <main className="min-h-screen bg-canvas px-6 py-10 md:px-16">
      <p className="font-mono text-xs tracking-widest uppercase text-indigo/70 mb-3">Your digital fitting room</p>
      <h1 className="font-display text-3xl text-ink mb-1">Build your avatar</h1>
      <p className="font-body text-ink/60 mb-6">
        Drag the sliders — your avatar updates live as you go.
      </p>
      <TapeDivider className="mb-8" />

      <div className="grid lg:grid-cols-[minmax(0,1fr)_minmax(340px,0.9fr)] gap-10">
        <div className="bg-card rounded-seam p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <input
              value={profile.name}
              onChange={(event) => updateProfile(profile.id, { name: event.target.value })}
              aria-label="Profile name"
              className="font-display text-xl bg-transparent border-b border-ink/20 focus:outline-none focus:border-gold"
            />
            {userEmail && <span className="font-mono text-xs text-ink/50">{isSaving ? 'saving...' : 'saved'}</span>}
          </div>

          {/* ── GENDER TOGGLE ──────────────────────────────────────────────────
               EDIT HERE: to add more body types, add buttons to this row and
               add a matching key to GENDER_SHAPE in components/Avatar3D.jsx  */}
          <div className="flex gap-2 mb-6" role="group" aria-label="Body type">
            {['male', 'female'].map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => updateProfile(profile.id, { gender: g, modelVariant: 'base' })}
                className={`flex-1 py-3 rounded-seam border font-body text-sm capitalize transition-colors focus-ring
                  ${
                    (profile.gender || 'male') === g
                      ? 'bg-indigo text-canvas border-indigo'
                      : 'border-ink/20 text-ink/60 hover:border-indigo/50'
                  }`}
              >
                {g === 'male' ? '♂ Male' : '♀ Female'}
              </button>
            ))}
          </div>

          {/* ── MODEL VARIANT PICKER ────────────────────────────────────────────
               EDIT HERE: add more variants by adding a key to MODEL_PATH +
               MODEL_LABELS in components/Avatar3D.jsx — they show up here
               automatically. */}
          {Object.keys(MODEL_LABELS[profile.gender || 'male']).length > 1 && (
            <div className="flex gap-2 mb-6" role="group" aria-label="Body model">
              {Object.entries(MODEL_LABELS[profile.gender || 'male']).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => updateProfile(profile.id, { modelVariant: key })}
                  className={`flex-1 py-2 rounded-seam border font-mono text-xs transition-colors focus-ring
                    ${
                      (profile.modelVariant || 'base') === key
                        ? 'bg-gold/20 border-gold text-ink'
                        : 'border-ink/20 text-ink/60 hover:border-gold/50'
                    }`}
                >
                  {label}
                </button>
              ))}
            </div>
          )}
          {userEmail && (
            <div className="flex flex-wrap gap-2 mb-6">
              {profiles.map((item) => (
                <button key={item.id} type="button" onClick={() => useFitStore.getState().setActiveProfile(item.id)} className={`font-mono text-xs px-3 py-2 border rounded-seam ${item.id === activeProfileId ? 'border-indigo bg-indigo text-canvas' : 'border-ink/20 text-ink/70'}`}>
                  {item.name}
                </button>
              ))}
              {profiles.length < 3 && <button type="button" onClick={addProfile} aria-label="Add another body profile" className="font-mono text-lg leading-none px-3 py-1 border border-dashed border-ink/30 rounded-seam hover:border-gold">+</button>}
              {profiles.length > 1 && <button type="button" onClick={() => removeProfile(profile.id)} className="font-mono text-xs text-rust underline">Remove</button>}
            </div>
          )}
          {/* ── AUTO FIT ────────────────────────────────────────────────────────
               Resets chest/waist/hip/shoulder to proportions that match the
               current height, so extreme slider drags never leave the avatar
               looking distorted. EDIT HERE: tweak autoFitMeasurements() in
               lib/fitLogic.js to change what "proportional" means. */}
          <div className="flex items-center justify-between mb-4">
            <p className="font-mono text-xs text-ink/50">Sliders can exaggerate the shape — reset any time.</p>
            <motion.button
              type="button"
              whileTap={{ scale: 0.92, rotate: -8 }}
              onClick={() => updateProfile(profile.id, autoFitMeasurements(profile.height, BASE_BODY))}
              className="font-mono text-xs px-3 py-2 border border-gold text-ink/80 rounded-seam hover:bg-gold/10 focus-ring"
            >
              ↺ Auto Fit
            </motion.button>
          </div>
          <MeasurementForm
            profile={profile}
            gender={profile.gender}
            onChange={(key, value) => updateProfile(profile.id, { [key]: value })}
          />
        </div>

        <div className="lg:sticky lg:top-8 self-start">
          <Avatar3D profile={profile} useRealModel />
          <p className="font-mono text-xs text-ink/50 mt-2 text-center">
            drag to rotate · scroll to zoom
          </p>
        </div>
      </div>

      {userEmail ? (
        <div className="mt-10 flex items-center gap-4">
          <Link href="/fit-check" className="font-body bg-gold text-ink px-6 py-3 rounded-seam hover:bg-gold/90 transition-colors focus-ring">Check a garment →</Link>
          <span className="font-mono text-xs text-ink/50">{userEmail}</span>
        </div>
      ) : (
        <form onSubmit={saveAccount} className="mt-10 max-w-xl border-t border-ink/15 pt-8">
          <div className="flex gap-5 mb-5">
            <button type="button" onClick={() => setMode('signup')} className={`font-display text-lg border-b-2 pb-1 ${mode === 'signup' ? 'border-gold' : 'border-transparent text-ink/45'}`}>Create account</button>
            <button type="button" onClick={() => setMode('login')} className={`font-display text-lg border-b-2 pb-1 ${mode === 'login' ? 'border-gold' : 'border-transparent text-ink/45'}`}>Log in</button>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <input type="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="Email address" className="font-body border border-ink/20 rounded-seam px-3 py-3 bg-card focus-ring" />
            <input type="password" required minLength="8" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Password (8+ characters)" className="font-body border border-ink/20 rounded-seam px-3 py-3 bg-card focus-ring" />
          </div>
          {(accountError || error) && <p role="alert" className="font-body text-sm text-rust mt-3">{accountError || error}</p>}
          <button type="submit" className="font-body bg-indigo text-canvas px-6 py-3 mt-5 rounded-seam hover:bg-indigo/90 transition-colors focus-ring">{mode === 'signup' ? 'Save my avatar' : 'Open my fitting room'} →</button>
        </form>
      )}
    </main>
  );
}
