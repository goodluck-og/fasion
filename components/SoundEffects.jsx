'use client';

import { useEffect } from 'react';
import { playClick, playHover } from '../lib/sound';

// ─── GLOBAL "EVERYTHING FEELS ANIMATED" SOUND LAYER ──────────────────────────
// EDIT HERE: Mounted once in app/layout.js. Uses event delegation on the
// whole document so every button/link/select/slider gets a click + hover
// sound automatically — no need to wire sound into each component by hand.
// `INTERACTIVE_SELECTOR` controls which elements count as "pressable".
const INTERACTIVE_SELECTOR = 'button, a, [role="button"], select, input[type="range"]';

export default function SoundEffects() {
  useEffect(() => {
    let lastHovered = null;

    function handleClick(event) {
      if (event.target.closest(INTERACTIVE_SELECTOR)) playClick();
    }

    function handlePointerMove(event) {
      const target = event.target.closest(INTERACTIVE_SELECTOR);
      if (target && target !== lastHovered) playHover();
      lastHovered = target;
    }

    document.addEventListener('click', handleClick, true);
    document.addEventListener('pointerover', handlePointerMove, true);
    return () => {
      document.removeEventListener('click', handleClick, true);
      document.removeEventListener('pointerover', handlePointerMove, true);
    };
  }, []);

  return null;
}
