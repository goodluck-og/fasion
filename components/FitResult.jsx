'use client';

import { useEffect, useRef } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { playSuccess } from '../lib/sound';

const VERDICT_STYLES = {
  'very-tight': { label: 'Much too tight', color: 'bg-rust/15 text-rust border-rust/40' },
  'slightly-tight': { label: 'Slightly tight', color: 'bg-rust/10 text-rust border-rust/30' },
  'very-loose': { label: 'Much too loose', color: 'bg-blueFit/15 text-blueFit border-blueFit/40' },
  'slightly-loose': { label: 'Slightly loose', color: 'bg-blueFit/10 text-blueFit border-blueFit/30' },
  good: { label: 'Good fit', color: 'bg-greenFit/10 text-greenFit border-greenFit/30' },
};

export function verdictToColorHex(overall) {
  if (overall.includes('tight')) return '#A6432D';
  if (overall.includes('loose')) return '#3E6B8A';
  if (overall === 'good') return '#4A7A56';
  return '#2B3A67';
}

export default function FitResult({ fit }) {
  const reduceMotion = useReducedMotion();
  const lastVerdict = useRef(null);

  // Celebrate landing on "Good fit" with a little chime — but only once
  // per new result, not on every re-render while it stays "good".
  useEffect(() => {
    const overall = fit?.overall;
    if (overall === 'good' && lastVerdict.current !== 'good') playSuccess();
    lastVerdict.current = overall;
  }, [fit?.overall]);

  if (!fit || fit.overall === 'unknown') {
    return (
      <p className="font-body text-sm text-ink/60">
        Enter the garment's measurements to see how it will look on you.
      </p>
    );
  }

  return (
    <motion.div initial={reduceMotion ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }} className="space-y-3">
      <motion.div layout
        className={`font-display text-xl px-4 py-2 border rounded-seam inline-block ${VERDICT_STYLES[fit.overall].color}`}
      >
        {VERDICT_STYLES[fit.overall].label}
      </motion.div>

      <div className="grid grid-cols-3 gap-3 pt-2">
        {Object.entries(fit.areas).map(([area, result]) => {
          if (!result.verdict) return null;
          const style = VERDICT_STYLES[result.verdict];
          return (
            <motion.div layout key={area} className={`border rounded-seam p-3 ${style.color}`}>
              <p className="font-body text-xs uppercase tracking-wide opacity-70">{area}</p>
              <p className="font-mono text-sm mt-1">{style.label}</p>
              <p className="font-mono text-xs opacity-70 mt-1">
                {result.easeCm > 0 ? '+' : ''}
                {result.easeCm} cm ease · target {result.targetEaseCm} cm
              </p>
            </motion.div>
          );
        })}
      </div>
    </motion.div>
  );
}
