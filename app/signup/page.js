'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useFitStore, BASE_BODY } from '../../lib/store';
import { autoFitMeasurements } from '../../lib/fitLogic';
import { playSuccess } from '../../lib/sound';
import MeasurementForm from '../../components/MeasurementForm';
import Shell from '../../components/showroom/Shell';

export default function MeasurementsPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mode, setMode] = useState('signup');
  const [accountError, setAccountError] = useState('');
  const [busy, setBusy] = useState(false);
  const [view, setView] = useState('full');
  const { profiles, activeProfileId, userEmail, isHydrated, isSaving, error, updateProfile, setActiveProfile, addProfile, removeProfile, hydrateProfiles, signUp, login } = useFitStore();
  const profile = profiles.find((p) => p.id === activeProfileId);
  const wasSaving = useRef(false);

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
    setBusy(true);
    try {
      if (mode === 'signup') await signUp(email, password, profile);
      else await login(email, password);
      router.push('/fit-check');
    } catch (saveError) {
      setAccountError(saveError.message);
    } finally {
      setBusy(false);
    }
  }

  if (!isHydrated || !profile) return <main className="min-h-screen" />;

  const gender = profile.gender || 'male';
  const stage = { profile, pieces: ['shirt', 'trousers', 'shoes'], color: '#A6432D', colorTarget: 'shirt', accent: '#FF6A2A', view };

  return (
    <Shell side="right" stage={stage} hint="drag to turn · scroll to zoom">
      <div className="flex items-center justify-between gap-3 mb-5">
        <h1 className="sr-only">Shape your profile</h1>
        <input value={profile.name} maxLength={60} onChange={(e) => updateProfile(profile.id, { name: e.target.value })} aria-label="Profile name"
          className="font-display text-2xl bg-transparent border-b border-canvas/20 w-full focus:outline-none focus:border-gold" />
        {userEmail && <span role="status" className="font-mono text-xs text-canvas/55">{isSaving ? 'saving…' : error ? 'not saved' : 'saved'}</span>}
      </div>

      <div className="flex gap-2 mb-5" role="group" aria-label="Body type">
        {['male', 'female'].map((g) => (
          <button key={g} type="button" aria-pressed={gender === g} onClick={() => updateProfile(profile.id, { gender: g })}
            className={`flex-1 capitalize text-sm ${gender === g ? 'pill-gold' : 'pill-ghost'}`}>
            {g}
          </button>
        ))}
      </div>

      {userEmail && (
        <div className="flex flex-wrap gap-2 mb-5">
          {profiles.map((item) => (
            <button key={item.id} type="button" aria-pressed={item.id === activeProfileId} onClick={() => setActiveProfile(item.id)}
              className={`font-mono text-xs px-3 py-2 rounded-full border focus-ring ${item.id === activeProfileId ? 'border-gold text-gold' : 'border-canvas/20 text-canvas/70'}`}>
              {item.name}
            </button>
          ))}
          {profiles.length < 3 && <button type="button" onClick={addProfile} aria-label="Add another body profile" className="px-3 rounded-full border border-dashed border-canvas/30 focus-ring">+</button>}
          {profiles.length > 1 && <button type="button" onClick={() => removeProfile(profile.id)} className="font-mono text-xs text-canvas/60 underline focus-ring">Remove</button>}
        </div>
      )}

      <MeasurementForm profile={profile} gender={gender} onFocusView={setView} onChange={(key, value) => updateProfile(profile.id, { [key]: value })} />

      <div className="flex gap-2 mt-6">
        <button type="button" onClick={() => setView('full')} className="pill-ghost flex-1 text-sm">Whole body</button>
        <button type="button" onClick={() => { setView('full'); updateProfile(profile.id, autoFitMeasurements(profile.height, BASE_BODY)); }} className="pill-ghost flex-1 text-sm">↺ Auto fit</button>
      </div>

      <Link href="/fit-check" className="pill-gold block text-center mt-3">Check a garment →</Link>

      {userEmail ? (
        <>
          {error && <p role="alert" className="font-body text-sm text-tight mt-3">{error}</p>}
          <p className="font-mono text-xs text-canvas/50 mt-3 break-all">{userEmail}</p>
        </>
      ) : (
        <form id="account" onSubmit={saveAccount} className="mt-7 border-t border-canvas/15 pt-6 scroll-mt-28">
          <div className="flex gap-5 mb-4">
            {[['signup', 'Create account'], ['login', 'Log in']].map(([key, label]) => (
              <button key={key} type="button" aria-pressed={mode === key} onClick={() => setMode(key)}
                className={`font-display text-lg border-b-2 pb-1 focus-ring ${mode === key ? 'border-gold' : 'border-transparent text-canvas/45'}`}>{label}</button>
            ))}
          </div>
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email address" aria-label="Email address" autoComplete="email" className="field" />
          <input type="password" required minLength={8} maxLength={72} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password (8+ characters)" aria-label="Password" autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} className="field mt-3" />
          {(accountError || error) && <p role="alert" className="font-body text-sm text-tight mt-3">{accountError || error}</p>}
          <button type="submit" disabled={busy} className="pill-gold w-full mt-4 disabled:opacity-60">{mode === 'signup' ? 'Save my avatar' : 'Open my fitting room'} →</button>
        </form>
      )}
    </Shell>
  );
}
