'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Stage from '../components/showroom/Stage';
import { LOOKS } from '../lib/showroom';
import { BASE_BODY } from '../lib/store';

// The dress is shown on the female body, everything else on the male one.
const bodyFor = (look) => ({ ...BASE_BODY, gender: look.id === 'dress' ? 'female' : 'male' });

const STEPS = [
  { id: 'shape', view: 'chest', number: '01', title: 'Shape your profile', text: 'Height, chest, waist, hip and shoulders reshape the body as you drag.', href: '/signup', action: 'Set my measurements' },
  { id: 'save', view: 'waist', number: '02', title: 'Keep up to three', text: 'Save a profile for yourself, and two more as your body changes.', href: '/signup#account', action: 'Create an account' },
  { id: 'check', view: 'hip', number: '03', title: 'Read the garment', text: 'Type the size chart and see where it is tight, good or loose.', href: '/fit-check', action: 'Check a garment' },
];

export default function Home() {
  const [index, setIndex] = useState(0);
  const [step, setStep] = useState(null);
  const look = LOOKS[index];
  const next = LOOKS[(index + 1) % LOOKS.length];
  const change = (delta) => setIndex((i) => (i + delta + LOOKS.length) % LOOKS.length);

  // The camera follows whichever step is in the middle of the screen.
  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      entries.filter((entry) => entry.isIntersecting).forEach((entry) => setStep(STEPS.find((s) => s.id === entry.target.id) || null));
    }, { rootMargin: '-45% 0px -45% 0px' });
    document.querySelectorAll('[data-step]').forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, []);

  return (
    <main>
      {/* Narrow screens: the figure gets the space between the top bar and the headline. */}
      <div className="fixed inset-x-0 top-24 bottom-[15rem] sm:top-16 short:bottom-[12rem] lg:inset-0">
        <Stage profile={bodyFor(look)} pieces={look.pieces} color={look.color} colorTarget={look.id} accent={look.accent}
          word={step ? '' : look.word} view={step?.view || 'full'} shift={step ? -0.2 : 0} />
      </div>

      <section id="top" data-step className="relative h-[100svh] pointer-events-none">
        <div className="absolute left-4 sm:left-12 bottom-16 sm:bottom-14 max-w-[30rem] pointer-events-auto">
          <p className="font-mono text-xs tracking-widest uppercase text-gold mb-3 short:hidden">Personal fit, made visible</p>
          <h1 className="font-display text-4xl sm:text-5xl short:text-3xl leading-[1.04]">See the fit before the buy.</h1>
          <div className="mt-6 short:mt-3 flex flex-wrap gap-3">
            <Link href="/signup" className="pill-gold">Build my avatar</Link>
            <Link href="/fit-check" className="pill-ghost">Check a garment</Link>
          </div>
        </div>

        <button type="button" onClick={() => change(-1)} aria-label="Previous outfit" className="arrow left-3 lg:left-[26%] pointer-events-auto">‹</button>
        <button type="button" onClick={() => change(1)} aria-label="Next outfit" className="arrow right-3 lg:right-[26%] pointer-events-auto">›</button>

        <aside className="hidden lg:block absolute right-12 bottom-24 w-64 glass p-5 pointer-events-auto">
          <p className="font-mono text-[11px] tracking-widest text-canvas/55">NEXT LOOK</p>
          <p className="font-display text-2xl mt-1">{next.label}</p>
          <button type="button" onClick={() => change(1)} className="pill-ghost mt-4 text-sm">Try it on →</button>
        </aside>

        <div role="group" aria-label="Outfit" className="absolute bottom-6 right-4 sm:right-12 flex gap-4 pointer-events-auto">
          {LOOKS.map((item, i) => (
            <button key={item.id} type="button" onClick={() => setIndex(i)} aria-pressed={i === index}
              className={`font-body text-sm focus-ring ${i === index ? 'text-gold font-semibold' : 'text-canvas/60'}`}>
              {item.label}
            </button>
          ))}
        </div>
      </section>

      {STEPS.map((item) => (
        <section key={item.id} id={item.id} data-step className="relative min-h-[90svh] flex items-end lg:items-center px-4 sm:px-12 pb-10 pointer-events-none">
          <div className="glass p-7 w-full max-w-sm lg:ml-[4%] pointer-events-auto">
            <p className="font-mono text-xs text-gold">{item.number}</p>
            <h2 className="font-display text-3xl mt-3">{item.title}</h2>
            <p className="font-body text-sm leading-relaxed text-canvas/70 mt-3">{item.text}</p>
            <Link href={item.href} className="pill-ghost mt-5 inline-block text-sm">{item.action} →</Link>
          </div>
        </section>
      ))}
    </main>
  );
}
