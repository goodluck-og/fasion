'use client';

import { useEffect, useState } from 'react';

// Slim countdown chip while the temporary demo is live. After the end date the
// middleware has already redirected public pages, so this never shows then.
export default function DemoBanner() {
  const [days, setDays] = useState(null);

  useEffect(() => {
    const end = process.env.NEXT_PUBLIC_DEMO_END_DATE;
    if (!end) return;
    const ms = new Date(`${end}T23:59:59`).getTime() - Date.now();
    if (ms > 0) setDays(Math.ceil(ms / 86_400_000));
  }, []);

  if (days == null) return null;
  return (
    <div className="fixed bottom-3 left-1/2 -translate-x-1/2 z-40 hidden sm:flex items-center gap-2 px-4 py-1.5 rounded-full bg-night/80 border border-canvas/15 backdrop-blur text-xs font-mono text-canvas/70 pointer-events-none">
      <span className="text-gold">●</span> Early-access demo · {days} day{days === 1 ? '' : 's'} left
    </div>
  );
}
