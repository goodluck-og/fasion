'use client';

import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import Avatar3D from './Avatar3D';
import TapeDivider from './TapeDivider';

const previewProfile = { height: 170, chest: 90, waist: 78, hip: 98, shoulder: 42 };

export default function HomeExperience() {
  const reduceMotion = useReducedMotion();
  const reveal = reduceMotion ? {} : { initial: { opacity: 0, y: 18 }, animate: { opacity: 1, y: 0 } };

  return (
    <main className="min-h-screen bg-canvas overflow-hidden">
      <header className="relative z-10 max-w-7xl mx-auto px-6 py-6 flex items-center justify-between">
        <Link href="/" className="font-display text-2xl text-ink">Fit<span className="italic text-rust">Check</span></Link>
        <Link href="/signup" className="font-mono text-xs tracking-wide uppercase text-ink/70 hover:text-ink focus-ring">Your fitting room</Link>
      </header>

      <section className="relative max-w-7xl mx-auto px-6 pt-10 pb-16 lg:pt-20 lg:pb-24 grid lg:grid-cols-[1.05fr_0.95fr] gap-10 items-center">
        <div className="absolute hero-weave inset-x-0 top-0 h-full -z-0" />
        <motion.div {...reveal} transition={{ duration: 0.45 }} className="relative z-10">
          <p className="font-mono text-xs tracking-widest uppercase text-indigo/75 mb-5">Personal fit, made visible</p>
          <h1 className="font-display text-5xl md:text-6xl lg:text-7xl leading-[0.98] text-ink max-w-2xl">
            See the fit <span className="italic text-rust">before</span> the buy.
          </h1>
          <p className="font-body text-lg leading-relaxed text-ink/70 max-w-lg mt-6">
            Build a body profile from your measurements, then bring in any garment dimensions to understand the fit on your own silhouette.
          </p>
          <div className="mt-8 max-w-xs"><TapeDivider /></div>
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <motion.div whileHover={reduceMotion ? {} : { scale: 1.04 }} whileTap={reduceMotion ? {} : { scale: 0.94 }} className="inline-block">
              <Link href="/signup" className="font-body bg-indigo text-canvas px-6 py-3 rounded-seam hover:bg-indigo/90 transition-colors focus-ring inline-block">Create your body profile →</Link>
            </motion.div>
            <motion.div whileHover={reduceMotion ? {} : { scale: 1.04 }} whileTap={reduceMotion ? {} : { scale: 0.94 }} className="inline-block">
              <Link href="/fit-check" className="font-body border-b border-ink/60 pb-1 text-ink hover:text-rust hover:border-rust focus-ring inline-block">Check a garment</Link>
            </motion.div>
          </div>
        </motion.div>

        <motion.div {...reveal} transition={{ duration: 0.55, delay: reduceMotion ? 0 : 0.12 }} className="relative z-10 min-h-[460px] lg:min-h-[560px] flex items-center">
          <div className="absolute inset-4 md:inset-8 border border-indigo/20 rounded-full avatar-halo" />
          <div className="relative w-full">
            <Avatar3D profile={previewProfile} fitColor="#2B3A67" />
          </div>
          <div className="absolute bottom-3 left-4 md:left-10 bg-card/90 border border-ink/10 px-4 py-3 rounded-seam">
            <p className="font-mono text-[10px] uppercase tracking-widest text-ink/55">Live body preview</p>
            <p className="font-display text-lg text-ink">Your measurements, in motion</p>
          </div>
        </motion.div>
      </section>

      <section className="bg-indigo text-canvas">
        <div className="max-w-7xl mx-auto px-6 py-10 grid md:grid-cols-3 gap-7">
          {[
            ['01', 'Shape your profile', 'Height, chest, waist, hip, and shoulders respond live.'],
            ['02', 'Keep up to three', 'Save profiles as your body changes over time.'],
            ['03', 'Read the garment', 'See the room at each measurement before you order.'],
          ].map(([number, title, text]) => (
            <div key={number} className="border-t border-canvas/30 pt-4">
              <p className="font-mono text-xs text-gold mb-5">{number}</p>
              <h2 className="font-display text-2xl">{title}</h2>
              <p className="font-body text-sm leading-relaxed text-canvas/70 mt-2 max-w-xs">{text}</p>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}