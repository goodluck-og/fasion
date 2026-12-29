'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useFitStore } from '../../lib/store';
import SoundToggle from '../SoundToggle';

const LINKS = [['/', 'Showroom'], ['/signup', 'Measurements'], ['/fit-check', 'Fit check']];

export default function Nav() {
  const path = usePathname();
  const userEmail = useFitStore((state) => state.userEmail);
  const isAdmin = useFitStore((state) => state.isAdmin);
  const logout = useFitStore((state) => state.logout);

  return (
    <header className="fixed inset-x-0 top-0 z-30 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 sm:px-10 py-4 bg-gradient-to-b from-night/90 to-transparent">
      <Link href="/" className="font-display text-2xl focus-ring">Fit<span className="italic text-gold">Check</span></Link>
      <nav aria-label="Main" className="order-3 w-full sm:order-none sm:w-auto flex gap-6 sm:gap-8">
        {LINKS.map(([href, label]) => (
          <Link key={href} href={href} aria-current={path === href ? 'page' : undefined}
            className={`font-body font-semibold text-sm focus-ring ${path === href ? 'text-gold' : 'text-canvas/65 hover:text-canvas'}`}>
            {label}
          </Link>
        ))}
        {isAdmin && (
          <Link href="/admin/acquisition" aria-current={path.startsWith('/admin') ? 'page' : undefined}
            className={`font-body font-semibold text-sm focus-ring ${path.startsWith('/admin') ? 'text-gold' : 'text-canvas/65 hover:text-canvas'}`}>
            Admin
          </Link>
        )}
      </nav>
      <div className="flex items-center gap-2">
        <SoundToggle />
        {userEmail
          ? <button type="button" onClick={logout} className="pill-ghost !py-2 text-sm">Sign out</button>
          : <Link href="/signup#account" className="pill-ghost !py-2 text-sm">Sign in</Link>}
      </div>
    </header>
  );
}
