'use client';

import { useEffect, useRef } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { playSuccess } from '../lib/sound';
import { zoneColors } from '../lib/showroom';

const LABELS = {
  'very-tight': 'Much too tight',
  'slightly-tight': 'Slightly tight',
  'very-loose': 'Much too loose',
  'slightly-loose': 'Slightly loose',
  good: 'Good fit',
};

export default function FitResult({ fit }) {
  const reduceMotion = useReducedMotion();
  const lastVerdict = useRef(null);

  useEffect(() => {
    if (fit.overall === 'good' && lastVerdict.current !== 'good') playSuccess();
    lastVerdict.current = fit.overall;
  }, [fit.overall]);

  if (fit.overall === 'unknown') {
    return <p className="font-body text-sm text-canvas/60">Enter the garment&apos;s measurements to see how it will fit you.</p>;
  }

  const colors = zoneColors(fit);
  return (
    <motion.div initial={reduceMotion ? false : { opacity: 0, transform: 'translateY(8px)' }} animate={{ opacity: 1, transform: 'translateY(0px)' }} transition={{ duration: 0.2 }} role="status" className="space-y-2">
      <p className="font-display text-2xl">{LABELS[fit.overall]}</p>
      {Object.entries(fit.areas).map(([area, result]) => result.verdict && (
        <div key={area} className="rounded-xl px-4 py-3" style={{ background: `${colors[area]}2E` }}>
          <p className="flex items-center gap-3 font-body text-sm">
            <span aria-hidden="true" className="w-3 h-3 rounded-full" style={{ background: colors[area] }} />
            <span className="font-semibold capitalize w-14">{area}</span>
            <span>{LABELS[result.verdict]}</span>
          </p>
          <p className="font-mono text-xs text-canvas/65 mt-1 pl-6">{result.easeCm > 0 ? '+' : ''}{result.easeCm} cm ease · target {result.targetEaseCm} cm</p>
        </div>
      ))}
    </motion.div>
  );
}
