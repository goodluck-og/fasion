'use client';

import { useEffect, useState } from 'react';
import { isSoundEnabled, setSoundEnabled, playClick } from '../lib/sound';

// Mute button for the click and hover sounds, shown in the top bar.
export default function SoundToggle() {
  const [on, setOn] = useState(true);

  // Sync with the persisted preference after mount (avoids SSR mismatch).
  useEffect(() => {
    setOn(isSoundEnabled());
  }, []);

  function toggle() {
    const next = !on;
    setSoundEnabled(next);
    setOn(next);
    if (next) playClick();
  }

  return (
    <button type="button" onClick={toggle} aria-label={on ? 'Mute interface sounds' : 'Unmute interface sounds'} aria-pressed={!on}
      className="w-10 h-10 rounded-full border border-canvas/25 grid place-items-center focus-ring">
      {on ? '🔊' : '🔇'}
    </button>
  );
}
