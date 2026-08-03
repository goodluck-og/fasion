'use client';

import { useEffect, useState } from 'react';
import { isSoundEnabled, setSoundEnabled, playClick } from '../lib/sound';

// Small floating toggle so sound-shy users/interviewers can mute the new
// click/hover effects — present on every page via app/layout.js.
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
    <button
      type="button"
      onClick={toggle}
      aria-label={on ? 'Mute interface sounds' : 'Unmute interface sounds'}
      aria-pressed={on}
      className="fixed bottom-5 right-5 z-50 w-11 h-11 rounded-full bg-ink text-canvas shadow-lg flex items-center justify-center text-lg hover:bg-ink/85 focus-ring"
    >
      {on ? '🔊' : '🔇'}
    </button>
  );
}
