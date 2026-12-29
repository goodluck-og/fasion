'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import AdminLogin from '../../components/AdminLogin';

export default function AdminHome() {
  const [me, setMe] = useState(undefined); // undefined = loading

  const load = useCallback(() => {
    fetch('/api/admin/me').then((r) => (r.ok ? r.json() : null)).then(setMe).catch(() => setMe(null));
  }, []);
  useEffect(load, [load]);

  if (me === undefined) return <main className="min-h-screen" />;

  if (!me?.isAdmin) {
    return (
      <main className="min-h-screen grid place-items-center px-6 pt-24">
        <div className="glass p-8 max-w-md text-center">
          <h1 className="font-display text-3xl">Admins only</h1>
          <p className="font-body text-canvas/70 mt-3">
            {me?.email ? `Signed in as ${me.email}, which isn't an admin account.` : 'Sign in with an admin account to continue.'}
          </p>
          <AdminLogin onDone={load} />
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen px-6 pt-28 pb-16 max-w-3xl mx-auto">
      <h1 className="font-display text-4xl">Admin</h1>
      <p className="font-body text-canvas/70 mt-2">Signed in as {me.email}.</p>
      <div className="grid sm:grid-cols-2 gap-4 mt-8">
        <Link href="/admin/acquisition" className="glass p-6 block hover:border-gold/40">
          <h2 className="font-display text-2xl">Brand acquisition</h2>
          <p className="font-body text-sm text-canvas/65 mt-2">Find fashion businesses, research them, draft outreach, track replies.</p>
          <p className="font-mono text-xs mt-3 text-canvas/50">
            AI {me.aiConnected ? '· connected' : '· not connected'} · Places {me.placesConnected ? 'connected' : 'not connected'}
          </p>
        </Link>
        <div className="glass p-6 opacity-60">
          <h2 className="font-display text-2xl">Sellers &amp; orders</h2>
          <p className="font-body text-sm text-canvas/65 mt-2">Seller approvals, products and commerce — later phase.</p>
        </div>
      </div>
    </main>
  );
}
